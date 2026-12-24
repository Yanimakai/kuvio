import { DEFAULT_SETTINGS, LIMITS, STORAGE_KEYS, VALID_MEDIA_TYPES } from './constants.js';
import {
  clearBookmarkTombstone,
  clearBookmarkTombstones,
  recordBookmarkTombstone,
  recordBookmarkTombstones,
} from './sync.js';
import {
  extractDomain,
  normalizeTitleKey,
  sanitizeChapter,
  sanitizeCoverUrl,
  sanitizeFolders,
  sanitizeMediaType,
  sanitizeText,
  sanitizeUrl,
  sanitizeRating,
  sanitizeReview,
} from './sanitizer.js';

const FALLBACK_ENABLED_CATEGORIES = ['manga', 'manhwa', 'manhua', 'anime', 'series', 'movie', 'ln'];

let bookmarksQueue = Promise.resolve();
let settingsQueue = Promise.resolve();

function withBookmarksLock(fn) {
  const task = bookmarksQueue.then(() => fn());
  bookmarksQueue = task.catch(() => {});
  return task;
}

function withSettingsLock(fn) {
  const task = settingsQueue.then(() => fn());
  settingsQueue = task.catch(() => {});
  return task;
}

/**
 * Récupère tous les bookmarks enregistrés (dictionnaire indexé par ID).
 * @returns {Promise<Record<string, Object>>}
 */
export async function getAllBookmarks() {
  const result = await chrome.storage.local.get(STORAGE_KEYS.BOOKMARKS);
  const bookmarks = result[STORAGE_KEYS.BOOKMARKS];
  return bookmarks && typeof bookmarks === 'object' ? bookmarks : {};
}

function parseOptionalPositiveInt(val) {
  if (val === null || val === undefined || val === '') return null;
  const num = Number(val);
  return Number.isFinite(num) && num > 0 ? Math.floor(num) : null;
}

const FORBIDDEN_BOOKMARK_IDS = new Set(['__proto__', 'constructor', 'prototype']);

function isUrlForHigherChapter(rawUrl, expectedChapter) {
  if (!rawUrl || !Number.isFinite(Number(expectedChapter))) return false;
  const exp = Number(expectedChapter);
  try {
    const u = new URL(rawUrl);
    const epParam = u.searchParams.get('episode_no');
    if (epParam && /^\d+(?:\.\d+)?$/.test(epParam)) {
      if (Number(epParam) > exp + 0.5) return true;
    }
    const m = u.pathname.match(
      /(?:chapter|chapitre|cap[íi]tulo|kapitel|capitolo|episode|ep|ch)[-_/.=]?0*(\d+(?:[.,]\d{1,2})?)\b/i
    );
    if (m?.[1]) {
      const urlCh = Number.parseFloat(m[1].replace(',', '.'));
      if (Number.isFinite(urlCh) && urlCh > exp + 0.5) return true;
    }
  } catch {
    return false;
  }
  return false;
}

/**
 * Construit et valide un objet bookmark normalisé sans écrire en storage.
 */
export function prepareBookmark(input, existing = null) {
  const title = sanitizeText(input?.title);
  const chapter = sanitizeChapter(input?.chapter);
  const url = sanitizeUrl(input?.url);

  if (!title) throw new Error('Titre invalide ou vide.');
  if (chapter === null) throw new Error('Numéro de chapitre invalide.');
  if (!url) throw new Error('URL invalide ou non sécurisée.');

  const rawId = sanitizeText(input?.id, 100);
  const safeInputId = rawId && !FORBIDDEN_BOOKMARK_IDS.has(rawId) ? rawId : '';
  const id = safeInputId || existing?.id || `local_${crypto.randomUUID()}`;

  const type = VALID_MEDIA_TYPES.has(input?.type)
    ? input.type
    : existing?.type || sanitizeMediaType(input?.type) || 'other';

  // Fusionne, dédoublonne et plafonne les alias
  const aliasSet = new Set(existing?.aliases ?? []);
  aliasSet.add(title);
  if (Array.isArray(input?.aliases)) {
    for (const rawAlias of input.aliases) {
      const cleanAlias = sanitizeText(rawAlias);
      if (cleanAlias) aliasSet.add(cleanAlias);
      if (aliasSet.size >= LIMITS.MAX_ALIASES_PER_BOOKMARK) break;
    }
  }

  // Progression dans le chapitre (0 à 100 %, remise à 0 si changement de chapitre)
  const hasExplicitProgress =
    input?.chapterProgress !== undefined &&
    input?.chapterProgress !== null &&
    Number.isFinite(Number(input.chapterProgress));

  const isSameChapter = existing && Number(existing.chapter) === Number(chapter);
  let chapterProgress = isSameChapter ? (existing?.chapterProgress ?? 0) : 0;

  if (hasExplicitProgress) {
    const rawPct = Math.max(0, Math.min(100, Math.round(Number(input.chapterProgress))));
    chapterProgress = rawPct >= 95 ? 100 : rawPct;
  }

  const anilistId = parseOptionalPositiveInt(input?.anilistId) ?? parseOptionalPositiveInt(existing?.anilistId);
  const malId = parseOptionalPositiveInt(input?.malId) ?? parseOptionalPositiveInt(existing?.malId);
  const traktId = parseOptionalPositiveInt(input?.traktId) ?? parseOptionalPositiveInt(existing?.traktId);

  const hasExplicitCover = Boolean(input && Object.prototype.hasOwnProperty.call(input, 'coverUrl'));
  const coverUrl = hasExplicitCover
    ? (input.coverUrl === null || input.coverUrl === '' ? null : sanitizeCoverUrl(input.coverUrl) || existing?.coverUrl || null)
    : (existing?.coverUrl ? sanitizeCoverUrl(existing.coverUrl) : null);

  const customCover =
    typeof input?.customCover === 'boolean'
      ? input.customCover
      : Boolean(existing?.customCover);

  const pinned =
    typeof input?.pinned === 'boolean'
      ? input.pinned
      : Boolean(existing?.pinned);

  const rawFolderIds = Array.isArray(input?.folders)
    ? input.folders
    : (Array.isArray(existing?.folders) ? existing.folders : []);
  const folders = Array.from(
    new Set(rawFolderIds.map((fid) => sanitizeText(fid, 64)).filter(Boolean))
  ).slice(0, 20);

  const hasExplicitSeason = Boolean(input && Object.prototype.hasOwnProperty.call(input, 'season'));
  const season = hasExplicitSeason
    ? parseOptionalPositiveInt(input.season)
    : (existing?.season ?? null);

  const rawRewatchCount =
    input && Object.prototype.hasOwnProperty.call(input, 'rewatchCount')
      ? input.rewatchCount
      : existing?.rewatchCount;
  const rewatchNum = Number(rawRewatchCount);
  const rewatchCount = Number.isFinite(rewatchNum)
    ? Math.max(0, Math.min(999, Math.floor(rewatchNum)))
    : 0;

  const rawResetAt =
    input && Object.prototype.hasOwnProperty.call(input, 'resetAt')
      ? input.resetAt
      : existing?.resetAt;
  const resetNum = Number(rawResetAt);
  const resetAt = Number.isFinite(resetNum) && resetNum > 0 ? Math.floor(resetNum) : null;

  const rawPrevCh =
    input && Object.prototype.hasOwnProperty.call(input, 'previousChapter')
      ? input.previousChapter
      : existing?.previousChapter;
  const prevChSan = rawPrevCh !== null && rawPrevCh !== undefined && rawPrevCh !== '' ? sanitizeChapter(rawPrevCh) : null;
  const previousChapter = prevChSan !== null && prevChSan > 0 ? prevChSan : null;

  const rawPrevSeason =
    input && Object.prototype.hasOwnProperty.call(input, 'previousSeason')
      ? input.previousSeason
      : existing?.previousSeason;
  const previousSeason = parseOptionalPositiveInt(rawPrevSeason);

  const rawPrevUrl =
    input && Object.prototype.hasOwnProperty.call(input, 'previousUrl')
      ? input.previousUrl
      : existing?.previousUrl;
  const previousUrl = rawPrevUrl ? sanitizeUrl(rawPrevUrl) : null;

  const rawPrevTs =
    input && Object.prototype.hasOwnProperty.call(input, 'previousTimestamp')
      ? input.previousTimestamp
      : existing?.previousTimestamp;
  const prevTsNum = Number(rawPrevTs);
  const previousTimestamp = Number.isFinite(prevTsNum) && prevTsNum > 0 ? Math.floor(prevTsNum) : null;

  const existingFirstChRaw = parseOptionalPositiveInt(existing?.firstChapter) ?? (Number(existing?.firstChapter) > 0 ? Number(existing.firstChapter) : null);
  const existingFirstUrlRaw = existing?.firstUrl ? sanitizeUrl(existing.firstUrl) : null;
  const existingFirstPoisoned =
    existingFirstUrlRaw &&
    existingFirstChRaw !== null &&
    isUrlForHigherChapter(existingFirstUrlRaw, existingFirstChRaw);

  const existingFirstCh = existingFirstPoisoned ? null : existingFirstChRaw;
  const existingFirstUrl = existingFirstPoisoned ? null : existingFirstUrlRaw;

  const incomingFirstCh = input?.firstChapter !== undefined && input?.firstChapter !== null ? sanitizeChapter(input.firstChapter) : null;
  const incomingFirstUrl = input?.firstUrl ? sanitizeUrl(input.firstUrl) : null;

  let firstChapter = existingFirstCh;
  let firstUrl = existingFirstUrl;

  if (
    Object.prototype.hasOwnProperty.call(input || {}, 'firstUrl') &&
    input.firstUrl === null &&
    Object.prototype.hasOwnProperty.call(input || {}, 'firstChapter') &&
    input.firstChapter === null
  ) {
    firstChapter = null;
    firstUrl = null;
  } else if (
    incomingFirstUrl &&
    incomingFirstCh !== null &&
    incomingFirstCh >= 0 &&
    !isUrlForHigherChapter(incomingFirstUrl, incomingFirstCh)
  ) {
    if (!firstUrl || firstChapter === null || incomingFirstCh <= firstChapter) {
      firstChapter = incomingFirstCh;
      firstUrl = incomingFirstUrl;
    }
  } else if (chapter > 0 && url && !input?.resetAt && !isUrlForHigherChapter(url, chapter)) {
    if (!firstUrl || firstChapter === null || chapter <= firstChapter) {
      firstChapter = chapter;
      firstUrl = url;
    }
  }

  const rawSeriesUrl =
    input && Object.prototype.hasOwnProperty.call(input, 'seriesUrl') && input.seriesUrl
      ? input.seriesUrl
      : existing?.seriesUrl;
  const seriesUrl = rawSeriesUrl ? sanitizeUrl(rawSeriesUrl) : null;

  const now = Date.now();
  return {
    id,
    title,
    chapter,
    url,
    domain: extractDomain(url),
    type,
    aliases: Array.from(aliasSet).slice(0, LIMITS.MAX_ALIASES_PER_BOOKMARK),
    coverUrl,
    ...(customCover ? { customCover: true } : {}),
    ...(pinned ? { pinned: true } : {}),
    ...(folders.length > 0 ? { folders } : {}),
    ...(rewatchCount > 0 ? { rewatchCount } : {}),
    ...(resetAt ? { resetAt } : {}),
    ...(previousChapter ? { previousChapter } : {}),
    ...(previousSeason ? { previousSeason } : {}),
    ...(previousUrl ? { previousUrl } : {}),
    ...(previousTimestamp ? { previousTimestamp } : {}),
    ...(firstChapter ? { firstChapter } : {}),
    ...(firstUrl ? { firstUrl } : {}),
    ...(seriesUrl ? { seriesUrl } : {}),
    rating: input?.rating !== undefined ? sanitizeRating(input.rating) : (existing?.rating ?? null),
    review: input?.review !== undefined ? sanitizeReview(input.review) : (existing?.review ?? ''),
    season,
    timestamp: Number.isFinite(Number(input?.timestamp))
      ? Math.floor(Number(input.timestamp))
      : (existing?.timestamp ?? 0),
    duration: Number.isFinite(Number(input?.duration))
      ? Math.floor(Number(input.duration))
      : (existing?.duration ?? 0),
    episodeDuration:
      Number.isFinite(Number(input?.episodeDuration)) && Number(input?.episodeDuration) > 0
        ? Math.round(Number(input.episodeDuration))
        : (existing?.episodeDuration ?? null),  
    chapterProgress,
    status: input?.status ?? existing?.status ?? null,
    episodeCompleted:
      typeof input?.episodeCompleted === 'boolean'
        ? input.episodeCompleted
        : (existing?.episodeCompleted ?? false),
    ...(anilistId ? { anilistId } : {}),
    ...(malId ? { malId } : {}),
    ...(traktId ? { traktId } : {}),
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
}

/**
 * Enregistre un dictionnaire complet de bookmarks en une seule écriture atomique.
 */
export async function saveBookmarksMap(bookmarksMap, clearedTombstoneIds = []) {
  return withBookmarksLock(async () => {
    await chrome.storage.local.set({ [STORAGE_KEYS.BOOKMARKS]: bookmarksMap });
    if (clearedTombstoneIds.length > 0) {
      await clearBookmarkTombstones(clearedTombstoneIds);
    }
  });
}

/**
 * Crée ou met à jour un bookmark après validation stricte de tous les champs.
 */
export async function upsertBookmark(input) {
  return withBookmarksLock(async () => {
    const bookmarks = await getAllBookmarks();
    const cleanId = sanitizeText(input?.id, 100);
    const existing = cleanId ? bookmarks[cleanId] : null;
    const bookmark = prepareBookmark(input, existing);

    bookmarks[bookmark.id] = bookmark;
    await chrome.storage.local.set({ [STORAGE_KEYS.BOOKMARKS]: bookmarks });

    await clearBookmarkTombstone(bookmark.id);

    return bookmark;
  });
}

/**
 * Supprime un bookmark par son ID.
 */
export async function deleteBookmark(id) {
  const cleanId = sanitizeText(id, 100);
  if (!cleanId) return false;

  return withBookmarksLock(async () => {
    const bookmarks = await getAllBookmarks();
    if (!bookmarks[cleanId]) return false;

    delete bookmarks[cleanId];
    await chrome.storage.local.set({ [STORAGE_KEYS.BOOKMARKS]: bookmarks });
    await recordBookmarkTombstone(cleanId);
    return true;
  });
}

export async function findBookmarkByTitle(rawTitle, allowedTypes = null) {
  const targetKey = normalizeTitleKey(rawTitle);
  if (!targetKey) return null;

  const bookmarks = await getAllBookmarks();
  for (const bookmark of Object.values(bookmarks)) {
    if (Array.isArray(allowedTypes) && !allowedTypes.includes(bookmark.type)) {
      continue;
    }
    const keys = [bookmark.title, ...(bookmark.aliases ?? [])].map(normalizeTitleKey);
    if (keys.includes(targetKey)) {
      return bookmark;
    }
  }
  return null;
}

function normalizeVideoBaseUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();
    // Sur les grandes plateformes SPA (/watch/<id>, /play/<id>), chaque épisode a un ID opaque :
    // on laisse le matching par titre éviter toute collision entre séries.
    if (/(netflix|disneyplus|primevideo|crunchyroll|amazon)\./i.test(host)) {
      return '';
    }
    const cleanPath = parsed.pathname
      .toLowerCase()
      .replace(/\/?(?:episode|ep)[-_]?\d+\/?$/i, '')
      .replace(/\/+$/, '');
    return `${parsed.origin.toLowerCase()}${cleanPath}`;
  } catch {
    return '';
  }
}

/**
 * Recherche un bookmark vidéo existant par son URL de base (filet de sécurité anti-doublon).
 */
export async function findBookmarkByVideoUrl(rawUrl, rawTitle, allowedTypes = null) {
  const targetBase = normalizeVideoBaseUrl(rawUrl);
  if (!targetBase) return null;

  const targetKey = normalizeTitleKey(rawTitle);
  const bookmarks = await getAllBookmarks();

  for (const bookmark of Object.values(bookmarks)) {
    if (Array.isArray(allowedTypes) && !allowedTypes.includes(bookmark.type)) {
      continue;
    }

    const bmBase = normalizeVideoBaseUrl(bookmark.url);
    if (!bmBase || bmBase !== targetBase) continue;

    // Évite toute collision sur une URL générique (ex: /watch)
    const bmKey = normalizeTitleKey(bookmark.title);
    if (!targetKey || !bmKey || bmKey.includes(targetKey) || targetKey.includes(bmKey)) {
      return bookmark;
    }
  }
  return null;
}

/**
 * Met à jour uniquement la note et l'avis d'un bookmark existant.
 */
export async function updateBookmarkReview(id, { rating, review }) {
  return withBookmarksLock(async () => {
    const bookmarks = await getAllBookmarks();
    const existing = bookmarks[id];
    if (!existing) throw new Error('Bookmark introuvable.');

    bookmarks[id] = {
      ...existing,
      rating: sanitizeRating(rating),
      review: sanitizeReview(review),
      updatedAt: Date.now(),
    };

    await chrome.storage.local.set({ [STORAGE_KEYS.BOOKMARKS]: bookmarks });
    return bookmarks[id];
  });
}

/**
 * Récupère les paramètres utilisateur fusionnés avec les valeurs par défaut.
 */
export async function getSettings() {
  const result = await chrome.storage.local.get(STORAGE_KEYS.SETTINGS);
  const saved = result[STORAGE_KEYS.SETTINGS];
  const merged = {
    ...DEFAULT_SETTINGS,
    ...(saved && typeof saved === 'object' ? saved : {}),
    minReadTimeSeconds: DEFAULT_SETTINGS.minReadTimeSeconds,
    minScrollPercent: DEFAULT_SETTINGS.minScrollPercent,
  };

  const enabledCategories =
    Array.isArray(merged.enabledCategories) && merged.enabledCategories.length > 0
      ? merged.enabledCategories
      : [...FALLBACK_ENABLED_CATEGORIES];

  // Ne garde que les fusions valides contenant au moins 2 catégories actuellement cochées
  const usedInMerge = new Set();
  const mergedCategories = [];
  if (Array.isArray(merged.mergedCategories)) {
    for (const group of merged.mergedCategories) {
      if (!Array.isArray(group)) continue;
      const cleanGroup = [];
      for (const cat of group) {
        if (enabledCategories.includes(cat) && !usedInMerge.has(cat)) {
          usedInMerge.add(cat);
          cleanGroup.push(cat);
        }
      }
      if (cleanGroup.length >= 2) {
        mergedCategories.push(cleanGroup);
      }
    }
  }

  return {
    ...merged,
    enabledCategories,
    mergedCategories,
    folders: sanitizeFolders(merged.folders),
    resumeScrollEnabled:
      typeof merged.resumeScrollEnabled === 'boolean' ? merged.resumeScrollEnabled : true,
    autoScrollEnabled:
      typeof merged.autoScrollEnabled === 'boolean' ? merged.autoScrollEnabled : true,
    cinemaModeEnabled:
      typeof merged.cinemaModeEnabled === 'boolean' ? merged.cinemaModeEnabled : true,
    youtubeLongVideosEnabled: Boolean(merged.youtubeLongVideosEnabled),
    misclickGuardEnabled:
      typeof merged.misclickGuardEnabled === 'boolean' ? merged.misclickGuardEnabled : true,
    videoSpeedEnabled:
      typeof merged.videoSpeedEnabled === 'boolean' ? merged.videoSpeedEnabled : true,
    skipIntroEnabled:
      typeof merged.skipIntroEnabled === 'boolean' ? merged.skipIntroEnabled : true,
    skipIntroSeconds: (() => {
      const n = Number(merged.skipIntroSeconds);
      if (!Number.isFinite(n)) return 85;
      return Math.max(5, Math.min(300, Math.round(n)));
    })(),
    bingeFlowEnabled:
      typeof merged.bingeFlowEnabled === 'boolean' ? merged.bingeFlowEnabled : true,
    spoilerShieldEnabled: Boolean(merged.spoilerShieldEnabled),
    spoilerExcludedIds: Array.from(
      new Set(
        (Array.isArray(merged.spoilerExcludedIds) ? merged.spoilerExcludedIds : [])
          .map((x) => String(x || '').trim())
          .filter(Boolean)
      )
    ).slice(0, 300),
    ignoredDomains: Array.from(
      new Set(
        (Array.isArray(merged.ignoredDomains) ? merged.ignoredDomains : [])
          .map((d) => String(d || '').trim().toLowerCase().replace(/^www\./, ''))
          .filter((d) => /^[a-z0-9.-]+\.[a-z]{2,}$/.test(d))
      )
    ).slice(0, 100),
    language: typeof merged.language === 'string' ? merged.language : 'en',
    theme: ['light', 'dark', 'auto', 'system'].includes(merged.theme) ? merged.theme : 'dark',
    traktClientId: typeof merged.traktClientId === 'string' ? merged.traktClientId.trim() : '',
    profileName: typeof merged.profileName === 'string' ? sanitizeText(merged.profileName, 28) : '',
    userProfile: typeof merged.userProfile === 'string' ? merged.userProfile : '',
    onboardingDone: Boolean(merged.onboardingDone),
    openInSidePanel: Boolean(merged.openInSidePanel),
  };
}

/**
 * Enregistre partiellement ou totalement les paramètres utilisateur.
 */
export async function saveSettings(partial) {
  return withSettingsLock(async () => {
    const current = await getSettings();
    const next = { ...current, ...partial, updatedAt: Date.now() };
    await chrome.storage.local.set({ [STORAGE_KEYS.SETTINGS]: next });
    return next;
  });
}

export async function clearAllBookmarks() {
  return withBookmarksLock(async () => {
    const existing = await getAllBookmarks();
    const ids = Object.keys(existing);
    await chrome.storage.local.set({ [STORAGE_KEYS.BOOKMARKS]: {} });
    if (ids.length > 0) {
      await recordBookmarkTombstones(ids);
    }
  });
}

export async function restoreBookmark(bookmark) {
  if (!bookmark || !bookmark.id) return null;
  return withBookmarksLock(async () => {
    const all = await getAllBookmarks();
    all[bookmark.id] = bookmark;
    await chrome.storage.local.set({ [STORAGE_KEYS.BOOKMARKS]: all });
    await clearBookmarkTombstone(bookmark.id);
    return bookmark;
  });
}

/**
 * Retire un dossier supprimé de tous les bookmarks qui le référençaient.
 */
export async function removeFolderFromAllBookmarks(folderId) {
  const cleanId = sanitizeText(folderId, 64);
  if (!cleanId) return;
  return withBookmarksLock(async () => {
    const all = await getAllBookmarks();
    const now = Date.now();
    let changed = false;
    for (const bm of Object.values(all)) {
      if (Array.isArray(bm.folders) && bm.folders.includes(cleanId)) {
        const next = bm.folders.filter((f) => f !== cleanId);
        if (next.length > 0) {
          bm.folders = next;
        } else {
          delete bm.folders;
        }
        bm.updatedAt = now;
        changed = true;
      }
    }
    if (changed) {
      await chrome.storage.local.set({ [STORAGE_KEYS.BOOKMARKS]: all });
    }
  });
}