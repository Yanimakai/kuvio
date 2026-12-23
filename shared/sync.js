// shared/sync.js
import {
  fetchUserProfile,
  getValidSession,
  isSupabaseConfigured,
  pullBookmarksSince,
  pullUserSettings,
  pushBookmarksBatch,
  pushUserSettings,
  SYNC_META_KEY,
} from './supabase.js';

const BOOKMARKS_KEY = 'bookmarks_v1';
const SETTINGS_KEY = 'settings_v1';
const TOMBSTONES_KEY = 'sync_tombstones_v1';
const TOMBSTONE_TTL_MS = 90 * 24 * 60 * 60 * 1000;
const BATCH_SIZE = 100;

function pruneOldTombstones(map, now = Date.now()) {
  if (!map || typeof map !== 'object') return false;
  let pruned = false;
  for (const [id, ts] of Object.entries(map)) {
    const num = Number(ts) || 0;
    if (num <= 0 || now - num > TOMBSTONE_TTL_MS) {
      delete map[id];
      pruned = true;
    }
  }
  return pruned;
}

let syncRunning = false;
let applyingRemote = false;

export function isApplyingRemoteSync() {
  return applyingRemote;
}

// --- Gestion des suppressions (Tombstones) ---

export async function recordBookmarkTombstone(id) {
  if (!id) return;
  await recordBookmarkTombstones([id]);
}

export async function recordBookmarkTombstones(ids) {
  if (!Array.isArray(ids) || ids.length === 0) return;
  const res = await chrome.storage.local.get(TOMBSTONES_KEY);
  const map = res?.[TOMBSTONES_KEY] || {};
  const now = Date.now();
  let changed = pruneOldTombstones(map, now);
  for (const id of ids) {
    if (!id) continue;
    map[id] = now;
    changed = true;
  }
  if (changed) {
    await chrome.storage.local.set({ [TOMBSTONES_KEY]: map });
  }
}

export async function clearBookmarkTombstone(id) {
  if (!id) return;
  await clearBookmarkTombstones([id]);
}

export async function clearBookmarkTombstones(ids) {
  if (!Array.isArray(ids) || ids.length === 0) return;
  const res = await chrome.storage.local.get(TOMBSTONES_KEY);
  const map = res?.[TOMBSTONES_KEY];
  if (!map) return;
  let changed = false;
  for (const id of ids) {
    if (id && map[id]) {
      delete map[id];
      changed = true;
    }
  }
  if (changed) {
    await chrome.storage.local.set({ [TOMBSTONES_KEY]: map });
  }
}

export async function getSyncMeta() {
  const res = await chrome.storage.local.get(SYNC_META_KEY);
  return res?.[SYNC_META_KEY] || { lastSyncAt: 0, lastError: null, plan: 'free' };
}

async function saveSyncMeta(patch) {
  const current = await getSyncMeta();
  const next = { ...current, ...patch };
  await chrome.storage.local.set({ [SYNC_META_KEY]: next });
  return next;
}

function getBookmarkTimestamp(bm) {
  return Math.max(Number(bm?.updatedAt) || 0, Number(bm?.lastVisited) || 0);
}

function getCanonicalKey(bm) {
  const title = String(bm?.title || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '')
    .trim();
  const type = String(bm?.type || bm?.category || '').toLowerCase().trim();
  return title ? `${type}::${title}` : null;
}

// --- Fusion d'un bookmark local et distant ---

function mergeBookmark(local, remote) {
  const localTs = getBookmarkTimestamp(local);
  const remoteTs = getBookmarkTimestamp(remote);

  // Last-Write-Wins pour les métadonnées (note, avis, titre, couverture...)
  const winner = remoteTs > localTs ? { ...local, ...remote } : { ...remote, ...local };

  const rewatchCount = Math.max(Number(local?.rewatchCount) || 0, Number(remote?.rewatchCount) || 0);
  if (rewatchCount > 0) {
    winner.rewatchCount = rewatchCount;
  } else {
    delete winner.rewatchCount;
  }

  const localPrevCh = Number(local?.previousChapter) || 0;
  const remotePrevCh = Number(remote?.previousChapter) || 0;
  const localPrevTs = Number(local?.previousTimestamp) || 0;
  const remotePrevTs = Number(remote?.previousTimestamp) || 0;
  if (localPrevCh > 0 || remotePrevCh > 0) {
    const prevSource = remotePrevCh > localPrevCh ? remote : local;
    winner.previousChapter = prevSource.previousChapter;
    if (prevSource.previousSeason) winner.previousSeason = prevSource.previousSeason;
    else delete winner.previousSeason;
    if (prevSource.previousUrl) winner.previousUrl = prevSource.previousUrl;
    else delete winner.previousUrl;
    if (Number(prevSource.previousTimestamp) > 0) winner.previousTimestamp = Math.floor(Number(prevSource.previousTimestamp));
    else delete winner.previousTimestamp;
  } else if (localPrevTs > 0 || remotePrevTs > 0) {
    const prevSource = remotePrevTs > localPrevTs ? remote : local;
    winner.previousTimestamp = Math.floor(Number(prevSource.previousTimestamp));
    if (prevSource.previousUrl) winner.previousUrl = prevSource.previousUrl;
  }

  const localFirstCh = Number(local?.firstChapter) || 0;
  const remoteFirstCh = Number(remote?.firstChapter) || 0;
  if (localFirstCh > 0 && local?.firstUrl && remoteFirstCh > 0 && remote?.firstUrl) {
    const firstSource = remoteFirstCh < localFirstCh ? remote : local;
    winner.firstChapter = firstSource.firstChapter;
    winner.firstUrl = firstSource.firstUrl;
  } else if (localFirstCh > 0 && local?.firstUrl) {
    winner.firstChapter = local.firstChapter;
    winner.firstUrl = local.firstUrl;
  } else if (remoteFirstCh > 0 && remote?.firstUrl) {
    winner.firstChapter = remote.firstChapter;
    winner.firstUrl = remote.firstUrl;
  }

  const mergedSeriesUrl = winner.seriesUrl || local?.seriesUrl || remote?.seriesUrl || null;
  if (mergedSeriesUrl) winner.seriesUrl = mergedSeriesUrl;

  const localResetAt = Number(local?.resetAt) || 0;
  const remoteResetAt = Number(remote?.resetAt) || 0;
  const maxResetAt = Math.max(localResetAt, remoteResetAt);
  if (maxResetAt > 0) {
    winner.resetAt = maxResetAt;
  }

  const localResetWins = localResetAt > 0 && localResetAt > remoteTs && localResetAt >= remoteResetAt;
  const remoteResetWins = remoteResetAt > 0 && remoteResetAt > localTs && remoteResetAt > localResetAt;

  if (localResetWins) {
    winner.chapter = local.chapter;
    if (local.url) winner.url = local.url;
    if (local.timestamp !== undefined) winner.timestamp = local.timestamp;
    if (local.chapterProgress !== undefined) winner.chapterProgress = local.chapterProgress;
    if (local.status !== undefined) winner.status = local.status;
  } else if (remoteResetWins) {
    winner.chapter = remote.chapter;
    if (remote.url) winner.url = remote.url;
    if (remote.timestamp !== undefined) winner.timestamp = remote.timestamp;
    if (remote.chapterProgress !== undefined) winner.chapterProgress = remote.chapterProgress;
    if (remote.status !== undefined) winner.status = remote.status;
  } else {
    // Sécurité progression : on ne régresse jamais sur le chapitre/épisode
    const localCh = Number(local?.chapter) || 0;
    const remoteCh = Number(remote?.chapter) || 0;
    if (localCh > remoteCh) {
      winner.chapter = local.chapter;
      if (local.url) winner.url = local.url;
      if (local.timestamp !== undefined) winner.timestamp = local.timestamp;
      if (local.chapterProgress !== undefined) winner.chapterProgress = local.chapterProgress;
    }
    if (localCh === remoteCh) {
      const localVideoTs = Number(local?.timestamp) || 0;
      const remoteVideoTs = Number(remote?.timestamp) || 0;
      if (localVideoTs > remoteVideoTs) {
        winner.timestamp = local.timestamp;
      }
    }
  }

  winner.updatedAt = Math.max(localTs, remoteTs) || Date.now();
  return winner;
}

// --- Synchro complète bidirectionnelle ---

export async function syncNow({ full = false } = {}) {
  if (syncRunning) return { ok: true, skipped: true };
  if (!isSupabaseConfigured()) return { ok: false, error: 'Supabase not configured.' };

  const session = await getValidSession();
  if (!session) return { ok: false, error: 'Not signed in.' };

  syncRunning = true;

  try {
    const meta = await getSyncMeta();
    const sinceMs = full ? 0 : Number(meta.lastSyncAt) || 0;
    const syncStartedAt = Date.now();

    // 1. Charge l'état local + le profil (plan free/pro)
    const [storageRes, profile, remoteRows] = await Promise.all([
      chrome.storage.local.get([BOOKMARKS_KEY, SETTINGS_KEY, TOMBSTONES_KEY]),
      fetchUserProfile(session),
      pullBookmarksSince(sinceMs, session),
    ]);

    const localBookmarks = { ...(storageRes?.[BOOKMARKS_KEY] || {}) };
    const localSettings = storageRes?.[SETTINGS_KEY] || null;
    const tombstones = { ...(storageRes?.[TOMBSTONES_KEY] || {}) };
    const tombstonesPruned = pruneOldTombstones(tombstones, syncStartedAt);

    let localChanged = false;
    const remoteIndex = new Map();

    // Index des favoris locaux par clé canonique (type + titre) pour éviter les doublons
    const localByCanonical = new Map();
    for (const [id, bm] of Object.entries(localBookmarks)) {
      const key = getCanonicalKey(bm);
      if (key && !localByCanonical.has(key)) localByCanonical.set(key, id);
    }

    // 2. PULL : applique les changements distants en local
    for (const row of remoteRows) {
      const id = row.bookmark_id;
      remoteIndex.set(id, row);

      const localBm = localBookmarks[id];
      const localDeletedAt = Number(tombstones[id]) || 0;
      const remoteDeletedAt = Number(row.deleted_at) || 0;
      const remoteUpdatedAt = Number(row.updated_at) || 0;

      if (remoteDeletedAt > 0) {
        if (localBm && remoteDeletedAt >= getBookmarkTimestamp(localBm)) {
          delete localBookmarks[id];
          localChanged = true;
        }
        if (tombstones[id]) delete tombstones[id];
        continue;
      }

      if (localDeletedAt > remoteUpdatedAt) continue;

      const remoteBm = { ...(row.data || {}), id, updatedAt: remoteUpdatedAt };

      if (!localBm) {
        // Vérifie si le même titre existe déjà localement sous un autre ID
        const canonKey = getCanonicalKey(remoteBm);
        const dupLocalId = canonKey ? localByCanonical.get(canonKey) : null;

        if (dupLocalId && dupLocalId !== id && localBookmarks[dupLocalId]) {
          const merged = mergeBookmark(localBookmarks[dupLocalId], remoteBm);
          merged.id = id;
          delete localBookmarks[dupLocalId];
          localBookmarks[id] = merged;
          localByCanonical.set(canonKey, id);
          localChanged = true;
        } else {
          localBookmarks[id] = remoteBm;
          if (canonKey) localByCanonical.set(canonKey, id);
          if (tombstones[id]) delete tombstones[id];
          localChanged = true;
        }
      } else {
        const merged = mergeBookmark(localBm, remoteBm);
        if (JSON.stringify(merged) !== JSON.stringify(localBm)) {
          localBookmarks[id] = merged;
          localChanged = true;
        }
      }
    }
    // 3. PUSH : prépare les favoris locaux modifiés + tombstones à envoyer
    const toPush = [];

    for (const [id, bm] of Object.entries(localBookmarks)) {
      const bmUpdated = getBookmarkTimestamp(bm);
      const remoteRow = remoteIndex.get(id);
      const remoteUpdated = Number(remoteRow?.updated_at) || 0;

      const needsPush =
        sinceMs === 0
          ? !remoteRow || bmUpdated > remoteUpdated || Number(bm.chapter || 0) > Number(remoteRow?.data?.chapter || 0)
          : bmUpdated > sinceMs;

      if (needsPush) {
        toPush.push({
          bookmark_id: id,
          data: bm,
          updated_at: bmUpdated || syncStartedAt,
          deleted_at: null,
        });
      }
    }

    for (const [id, deletedAt] of Object.entries(tombstones)) {
      if (localBookmarks[id]) continue;
      toPush.push({
        bookmark_id: id,
        data: {},
        updated_at: Number(deletedAt) || syncStartedAt,
        deleted_at: Number(deletedAt) || syncStartedAt,
      });
    }

    // Envoie par lots de 100 pour rester léger
    for (let i = 0; i < toPush.length; i += BATCH_SIZE) {
      await pushBookmarksBatch(toPush.slice(i, i + BATCH_SIZE), session);
    }

    // 4. Synchro des paramètres (user_settings)
    const remoteSettingsRow = await pullUserSettings(session);
    const localSettingsTs = Number(localSettings?.updatedAt) || 0;
    const remoteSettingsTs = Number(remoteSettingsRow?.updated_at) || 0;
    let nextSettings = localSettings;
    let settingsChanged = false;

    if (remoteSettingsRow?.data && remoteSettingsTs > localSettingsTs) {
      nextSettings = { ...remoteSettingsRow.data, updatedAt: remoteSettingsTs };
      settingsChanged = true;
    } else if (localSettings && (localSettingsTs > remoteSettingsTs || !remoteSettingsRow)) {
      const ts = localSettingsTs || syncStartedAt;
      await pushUserSettings({ ...localSettings, updatedAt: ts }, ts, session);
    }

    // 5. Écrit les éventuels changements locaux sans redéclencher un push en boucle
    if (localChanged || settingsChanged || tombstonesPruned || Object.keys(tombstones).length > 0) {
      applyingRemote = true;
      try {
        const latestRes = await chrome.storage.local.get(TOMBSTONES_KEY);
        const remainingTombstones = { ...(latestRes?.[TOMBSTONES_KEY] || {}) };
        pruneOldTombstones(remainingTombstones, syncStartedAt);
        for (const [id, ts] of Object.entries(tombstones)) {
          if (Number(remainingTombstones[id]) <= Number(ts)) {
            delete remainingTombstones[id];
          }
        }
        const updates = { [TOMBSTONES_KEY]: remainingTombstones };
        if (localChanged) updates[BOOKMARKS_KEY] = localBookmarks;
        if (settingsChanged && nextSettings) updates[SETTINGS_KEY] = nextSettings;
        await chrome.storage.local.set(updates);
      } finally {
        setTimeout(() => {
          applyingRemote = false;
        }, 300);
      }
    }

    const updatedMeta = await saveSyncMeta({
      lastSyncAt: syncStartedAt,
      lastError: null,
      plan: profile?.plan || meta.plan || 'free',
    });

    return {
      ok: true,
      pulled: remoteRows.length,
      pushed: toPush.length,
      meta: updatedMeta,
    };
  } catch (err) {
    const message = err?.message || 'Sync failed.';
    await saveSyncMeta({ lastError: message });
    return { ok: false, error: message };
  } finally {
    syncRunning = false;
  }
}