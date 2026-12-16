import { STORAGE_KEYS } from './constants.js';

const MAX_LOG_DAYS = 400;
const MAX_STATE_ENTRIES = 600;

// Mémoire volatile (session SW) pour borner les sauts de barre de lecture vidéo
const liveVideoTickMap = new Map();
let activityWriteQueue = Promise.resolve();

/**
 * Retourne la date locale au format YYYY-MM-DD (fuseau horaire de l'utilisateur).
 */
export function getLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function createEmptyLog() {
  return {
    version: 1,
    days: {},
    episodeState: {},
    readingState: {},
  };
}

function normalizeLog(raw) {
  if (!raw || typeof raw !== 'object') return createEmptyLog();
  return {
    version: 1,
    days: raw.days && typeof raw.days === 'object' ? { ...raw.days } : {},
    episodeState: raw.episodeState && typeof raw.episodeState === 'object' ? { ...raw.episodeState } : {},
    readingState: raw.readingState && typeof raw.readingState === 'object' ? { ...raw.readingState } : {},
  };
}

function ensureDayBucket(log, dateKey) {
  const existing = log.days[dateKey];
  if (existing && typeof existing === 'object') {
    if (!existing.byType || typeof existing.byType !== 'object') existing.byType = {};
    if (!existing.watchByType || typeof existing.watchByType !== 'object') existing.watchByType = {};
    existing.chapters = Number(existing.chapters) || 0;
    existing.episodes = Number(existing.episodes) || 0;
    existing.watchSeconds = Number(existing.watchSeconds) || 0;
    return existing;
  }
  const bucket = {
    chapters: 0,
    episodes: 0,
    watchSeconds: 0,
    byType: {},
    watchByType: {},
  };
  log.days[dateKey] = bucket;
  return bucket;
}

function pruneLog(log) {
  const dayKeys = Object.keys(log.days).sort();
  if (dayKeys.length > MAX_LOG_DAYS) {
    for (const oldKey of dayKeys.slice(0, dayKeys.length - MAX_LOG_DAYS)) {
      delete log.days[oldKey];
    }
  }

  for (const stateKey of ['episodeState', 'readingState']) {
    const map = log[stateKey];
    const entries = Object.entries(map);
    if (entries.length > MAX_STATE_ENTRIES) {
      entries
        .sort((a, b) => (a[1]?.updatedAt || 0) - (b[1]?.updatedAt || 0))
        .slice(0, entries.length - MAX_STATE_ENTRIES)
        .forEach(([k]) => delete map[k]);
    }
  }
}

export async function getActivityLog() {
  const res = await chrome.storage.local.get(STORAGE_KEYS.ACTIVITY_LOG);
  return normalizeLog(res?.[STORAGE_KEYS.ACTIVITY_LOG]);
}

function enqueueActivityWrite(fn) {
  const job = activityWriteQueue.then(fn);
  activityWriteQueue = job.catch(() => {});
  return job;
}

/**
 * Enregistre un delta exact de chapitres lus (sans gonfler sur les imports ou créations initiales).
 *
 * @param {Object} params
 * @param {string} params.bookmarkId
 * @param {string} params.type - manga | manhwa | manhua | ln | other
 * @param {number|null} params.previousChapter - chapitre avant mise à jour (null si nouveau bookmark)
 * @param {number} params.newChapter - nouveau chapitre lu
 */
export function recordReadingActivity({ bookmarkId, type, previousChapter, newChapter }) {
  const nextCh = Number(newChapter);
  if (!bookmarkId || !Number.isFinite(nextCh)) return Promise.resolve(0);

  return enqueueActivityWrite(async () => {
    const log = await getActivityLog();
    const state = log.readingState[bookmarkId];
    const baseline =
      state && Number.isFinite(Number(state.lastChapter))
        ? Number(state.lastChapter)
        : (previousChapter !== null && previousChapter !== undefined && Number.isFinite(Number(previousChapter))
            ? Number(previousChapter)
            : null);

    let delta = 0;
    if (baseline === null) {
      // Première lecture détectée pour cette œuvre : 1 chapitre lu aujourd'hui (jamais 355 !)
      delta = nextCh > 0 ? 1 : 0;
    } else if (nextCh > baseline) {
      const diff = nextCh - baseline;
      // Chapitres décimaux (ex: 12 -> 12.5) = 1 chapitre ; petit rattrapage (<= 10) = diff ; grand saut manuel (> 10) = 1
      if (diff < 1) {
        delta = 1;
      } else if (diff <= 10) {
        delta = Math.round(diff);
      } else {
        delta = 1;
      }
    }

    const now = Date.now();
    log.readingState[bookmarkId] = {
      lastChapter: baseline !== null ? Math.max(baseline, nextCh) : nextCh,
      updatedAt: now,
    };

    if (delta > 0) {
      const dateKey = getLocalDateKey();
      const bucket = ensureDayBucket(log, dateKey);
      const safeType = type || 'other';
      bucket.chapters += delta;
      bucket.byType[safeType] = (Number(bucket.byType[safeType]) || 0) + delta;
    }

    pruneLog(log);
    await chrome.storage.local.set({ [STORAGE_KEYS.ACTIVITY_LOG]: log });
    return delta;
  });
}

/**
 * Enregistre le delta EXACT de temps vidéo regardé aujourd'hui.
 * Exemple : si un épisode était à 6 min hier et passe à 23 min aujourd'hui,
 * ajoute exactement +17 min (1020 s) à la journée d'aujourd'hui.
 *
 * @param {Object} params
 * @param {string} params.bookmarkId
 * @param {string} params.type - anime | series
 * @param {number|null} params.season
 * @param {number} params.episode
 * @param {number} params.timestamp - position actuelle en secondes
 * @param {number} params.duration - durée totale en secondes
 * @param {boolean} params.episodeCompleted - true si >= 90%
 */
export function recordVideoActivity({
  bookmarkId,
  type,
  season,
  episode,
  timestamp,
  duration,
  episodeCompleted,
}) {
  const curSec = Math.max(0, Math.floor(Number(timestamp) || 0));
  const durSec = Math.max(0, Math.floor(Number(duration) || 0));
  const epNum = Number(episode);
  if (!bookmarkId || !Number.isFinite(epNum) || curSec <= 0) return Promise.resolve(0);

  const epKey = `${bookmarkId}::s${Number(season) || 0}::e${epNum}`;
  const now = Date.now();

  return enqueueActivityWrite(async () => {
    const log = await getActivityLog();
    const prev = log.episodeState[epKey] || {
      maxSec: 0,
      watchedSec: 0,
      countedEpisode: false,
      updatedAt: 0,
    };

    const live = liveVideoTickMap.get(epKey);
    let deltaSec = 0;

    if (curSec > prev.maxSec) {
      const rawDelta = curSec - prev.maxSec;

      if (prev.maxSec === 0 && !live) {
        // Premier tick jamais vu pour cet épisode : évite de compter un saut direct à 20:00
        deltaSec = Math.min(rawDelta, 15);
      } else if (live) {
        const wallElapsedSec = Math.max(1, (now - live.wallMs) / 1000);
        // Autorise jusqu'à x2.5 vitesse de lecture + petite marge réseau/tick, bloque les gros sauts de barre
        const maxPlausible = Math.max(15, Math.ceil(wallElapsedSec * 2.5) + 5);
        deltaSec = Math.min(rawDelta, maxPlausible);
      } else {
        // Reprise après réveil du service worker ou nouveau jour :
        // si petit écart (<= 30s) on le prend entier, sinon on borne à 15s sur ce premier tick
        deltaSec = rawDelta <= 30 ? rawDelta : 15;
      }
    }

    liveVideoTickMap.set(epKey, { sec: curSec, wallMs: now });
    if (liveVideoTickMap.size > 200) {
      const oldest = liveVideoTickMap.keys().next().value;
      if (oldest !== undefined) liveVideoTickMap.delete(oldest);
    }

    const nextMaxSec = Math.max(prev.maxSec, curSec);
    const nextWatchedSec = (Number(prev.watchedSec) || 0) + deltaSec;
    const reachedCompletion =
      Boolean(episodeCompleted) ||
      (durSec > 0 && nextMaxSec / durSec >= 0.85) ||
      (durSec === 0 && nextWatchedSec >= 600);
    const shouldCountEpisode = !prev.countedEpisode && reachedCompletion;

    log.episodeState[epKey] = {
      maxSec: nextMaxSec,
      watchedSec: nextWatchedSec,
      countedEpisode: prev.countedEpisode || shouldCountEpisode,
      updatedAt: now,
    };

    if (deltaSec > 0 || shouldCountEpisode) {
      const dateKey = getLocalDateKey();
      const bucket = ensureDayBucket(log, dateKey);
      const safeType = ['anime', 'series', 'movie', 'youtube'].includes(type) ? type : 'series';

      if (deltaSec > 0) {
        bucket.watchSeconds += deltaSec;
        bucket.watchByType[safeType] = (Number(bucket.watchByType[safeType]) || 0) + deltaSec;
      }
      if (shouldCountEpisode) {
        bucket.episodes += 1;
        bucket.byType[safeType] = (Number(bucket.byType[safeType]) || 0) + 1;
      }
    }

    pruneLog(log);
    await chrome.storage.local.set({ [STORAGE_KEYS.ACTIVITY_LOG]: log });
    return deltaSec;
  });
}

/**
 * Fusionne un journal d'activité importé depuis une sauvegarde JSON sans jamais doubler les chiffres.
 */
export function mergeImportedActivityLog(importedLog) {
  if (!importedLog || typeof importedLog !== 'object' || !importedLog.days) {
    return Promise.resolve();
  }
  return enqueueActivityWrite(async () => {
    const current = await getActivityLog();
    for (const [dateKey, rawDay] of Object.entries(importedLog.days)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey) || !rawDay || typeof rawDay !== 'object') continue;
      const bucket = ensureDayBucket(current, dateKey);
      bucket.chapters = Math.max(bucket.chapters, Math.max(0, Math.floor(Number(rawDay.chapters) || 0)));
      bucket.episodes = Math.max(bucket.episodes, Math.max(0, Math.floor(Number(rawDay.episodes) || 0)));
      bucket.watchSeconds = Math.max(
        bucket.watchSeconds,
        Math.max(0, Math.floor(Number(rawDay.watchSeconds) || 0))
      );

      if (rawDay.byType && typeof rawDay.byType === 'object') {
        for (const [k, v] of Object.entries(rawDay.byType)) {
          bucket.byType[k] = Math.max(Number(bucket.byType[k]) || 0, Math.max(0, Math.floor(Number(v) || 0)));
        }
      }
      if (rawDay.watchByType && typeof rawDay.watchByType === 'object') {
        for (const [k, v] of Object.entries(rawDay.watchByType)) {
          bucket.watchByType[k] = Math.max(
            Number(bucket.watchByType[k]) || 0,
            Math.max(0, Math.floor(Number(v) || 0))
          );
        }
      }
    }
    pruneLog(current);
    await chrome.storage.local.set({ [STORAGE_KEYS.ACTIVITY_LOG]: current });
  });
}

function getReadingDayValue(day, activeCats) {
  if (!day) return 0;
  if (!Array.isArray(activeCats) || activeCats.length === 0) return Number(day.chapters) || 0;
  const byType = day.byType && typeof day.byType === 'object' ? day.byType : null;
  if (!byType || Object.keys(byType).length === 0) return Number(day.chapters) || 0;

  let sum = 0;
  let hasAnyReadingKey = false;
  for (const cat of activeCats) {
    if (cat in byType) {
      hasAnyReadingKey = true;
      sum += Number(byType[cat]) || 0;
    }
  }
  return hasAnyReadingKey ? sum : 0;
}

function getVideoDaySeconds(day, activeCats) {
  if (!day) return 0;
  if (!Array.isArray(activeCats) || activeCats.length === 0) return Number(day.watchSeconds) || 0;
  const watchByType = day.watchByType && typeof day.watchByType === 'object' ? day.watchByType : null;
  if (!watchByType || Object.keys(watchByType).length === 0) return Number(day.watchSeconds) || 0;

  let sum = 0;
  for (const cat of activeCats) {
    sum += Number(watchByType[cat]) || 0;
  }
  return sum;
}

function isDayActiveGlobally(day) {
  if (!day) return false;
  return (Number(day.chapters) || 0) > 0 || (Number(day.watchSeconds) || 0) >= 60 || (Number(day.episodes) || 0) > 0;
}

function parseDateKeyLocal(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

/**
 * Calcule toutes les statistiques avancées (aujourd'hui, moyennes journalière & 30j,
 * journée record, streak actuel & record, série des 14 derniers jours) pour un mode donné.
 *
 * @param {Object} rawLog
 * @param {'reading'|'video'} mode
 * @param {string[]} activeCats
 */
export function computeActivityStats(rawLog, mode = 'reading', activeCats = []) {
  const log = normalizeLog(rawLog);
  const daysMap = log.days;
  const today = new Date();
  const todayKey = getLocalDateKey(today);

  const getValue = (day) =>
    mode === 'video' ? getVideoDaySeconds(day, activeCats) : getReadingDayValue(day, activeCats);

  // 1. Streak global (lecture OU vidéo)
  const activeDates = Object.keys(daysMap)
    .filter((k) => isDayActiveGlobally(daysMap[k]))
    .sort();

  let bestStreak = 0;
  let run = 0;
  let prevDate = null;
  for (const k of activeDates) {
    const cur = parseDateKeyLocal(k);
    if (prevDate) {
      const diffDays = Math.round((cur - prevDate) / 86400000);
      run = diffDays === 1 ? run + 1 : 1;
    } else {
      run = 1;
    }
    if (run > bestStreak) bestStreak = run;
    prevDate = cur;
  }

  let currentStreak = 0;
  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!isDayActiveGlobally(daysMap[getLocalDateKey(cursor)])) {
    // Si rien encore aujourd'hui, vérifie si la série d'hier est toujours en vie
    cursor.setDate(cursor.getDate() - 1);
  }
  while (isDayActiveGlobally(daysMap[getLocalDateKey(cursor)])) {
    currentStreak++;
    cursor.setDate(cursor.getDate() - 1);
  }

  // 2. Journée record pour le mode sélectionné
  let bestDay = null;
  let totalAllTime = 0;
  let firstActiveDate = null;

  for (const [dateKey, day] of Object.entries(daysMap)) {
    const val = getValue(day);
    if (val <= 0) continue;
    totalAllTime += val;
    if (!firstActiveDate || dateKey < firstActiveDate) firstActiveDate = dateKey;
    if (!bestDay || val > bestDay.value || (val === bestDay.value && dateKey > bestDay.date)) {
      bestDay = { date: dateKey, value: val };
    }
  }

  // 3. Aujourd'hui & fenêtre 30 derniers jours (moyenne journalière équitable dès le jour 1)
  const todayValue = getValue(daysMap[todayKey]);
  let last30Total = 0;
  for (let i = 0; i < 30; i++) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    last30Total += getValue(daysMap[getLocalDateKey(d)]);
  }

  let spanDays30 = 1;
  if (firstActiveDate) {
    const first = parseDateKeyLocal(firstActiveDate);
    const todayMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const elapsed = Math.floor((todayMidnight - first) / 86400000) + 1;
    spanDays30 = Math.max(1, Math.min(30, elapsed));
  }
  const dailyAvg = last30Total / spanDays30;

  // 4. Série des 14 derniers jours (chronologique)
  const last14Days = [];
  let max14 = 0;
  for (let i = 13; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    const key = getLocalDateKey(d);
    const value = getValue(daysMap[key]);
    if (value > max14) max14 = value;
    last14Days.push({
      date: key,
      dateObj: d,
      value,
      isToday: i === 0,
      isRecord: Boolean(bestDay && bestDay.date === key && value > 0),
    });
  }

  return {
    mode,
    hasActivity: totalAllTime > 0,
    todayValue,
    dailyAvg,
    last30Total,
    totalAllTime,
    bestDay,
    currentStreak,
    bestStreak,
    last14Days,
    max14,
  };
}
