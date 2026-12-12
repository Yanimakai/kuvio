import { DEFAULT_SETTINGS, LIMITS, STORAGE_KEYS } from './constants.js';
import { clearBookmarkTombstone, recordBookmarkTombstone } from './sync.js';
import {
  extractDomain,
  normalizeTitleKey,
  sanitizeChapter,
  sanitizeMediaType,
  sanitizeText,
  sanitizeUrl,
  sanitizeRating,
  sanitizeReview,
} from './sanitizer.js';

const FALLBACK_ENABLED_CATEGORIES = ['manga', 'manhwa', 'manhua', 'anime', 'series', 'ln', 'other',];

/**
 * Récupère tous les bookmarks enregistrés (dictionnaire indexé par ID).
 * @returns {Promise<Record<string, Object>>}
 */
export async function getAllBookmarks() {
  const result = await chrome.storage.local.get(STORAGE_KEYS.BOOKMARKS);
  const bookmarks = result[STORAGE_KEYS.BOOKMARKS];
  return bookmarks && typeof bookmarks === 'object' ? bookmarks : {};
}

/**
 * Crée ou met à jour un bookmark après validation stricte de tous les champs.
 */
export async function upsertBookmark(input) {
  const title = sanitizeText(input?.title);
  const chapter = sanitizeChapter(input?.chapter);
  const url = sanitizeUrl(input?.url);

  if (!title) throw new Error('Titre invalide ou vide.');
  if (chapter === null) throw new Error('Numéro de chapitre invalide.');
  if (!url) throw new Error('URL invalide ou non sécurisée.');

  const bookmarks = await getAllBookmarks();
  const id = sanitizeText(input?.id, 100) || `local_${crypto.randomUUID()}`;
  const existing = bookmarks[id];

  // Valide le type en autorisant aussi anime et series
  const ALLOWED_TYPES = ['manga', 'manhwa', 'manhua', 'anime', 'ln', 'series', 'other'];
  const type = ALLOWED_TYPES.includes(input?.type)
    ? input.type
    : existing?.type || sanitizeMediaType(input?.type) || 'other';

  // Fusionne et dédoublonne les alias existants et nouveaux
  const aliasSet = new Set(existing?.aliases ?? []);
  aliasSet.add(title);
  if (Array.isArray(input?.aliases)) {
    for (const rawAlias of input.aliases) {
      const cleanAlias = sanitizeText(rawAlias);
      if (cleanAlias) aliasSet.add(cleanAlias);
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

  const now = Date.now();
  const bookmark = {
    id,
    title,
    chapter,
    url,
    domain: extractDomain(url),
    type,
    aliases: Array.from(aliasSet),
    coverUrl: sanitizeUrl(input?.coverUrl) || existing?.coverUrl || null,
    rating: input?.rating !== undefined ? input.rating : (existing?.rating ?? null),
    review: input?.review !== undefined ? input.review : (existing?.review ?? ''),
    season: input?.season ?? existing?.season ?? null,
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
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };

  bookmarks[id] = bookmark;
  await chrome.storage.local.set({ [STORAGE_KEYS.BOOKMARKS]: bookmarks });

  await clearBookmarkTombstone(bookmark.id);

  return bookmark;
}

/**
 * Supprime un bookmark par son ID.
 */
export async function deleteBookmark(id) {
  const cleanId = sanitizeText(id, 100);
  if (!cleanId) return false;

  const bookmarks = await getAllBookmarks();
  if (!bookmarks[cleanId]) return false;

  delete bookmarks[cleanId];
  await chrome.storage.local.set({ [STORAGE_KEYS.BOOKMARKS]: bookmarks });
  await recordBookmarkTombstone(id);
  return true;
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
  const bookmarks = await getAllBookmarks();
  const existing = bookmarks[id];
  if (!existing) throw new Error('Bookmark introuvable.');

  bookmarks[id] = {
    ...existing,
    rating: sanitizeRating(rating),
    review: sanitizeReview(review),
  };

  await chrome.storage.local.set({ [STORAGE_KEYS.BOOKMARKS]: bookmarks });
  return bookmarks[id];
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
    resumeScrollEnabled:
      typeof merged.resumeScrollEnabled === 'boolean' ? merged.resumeScrollEnabled : true,
    autoScrollEnabled:
      typeof merged.autoScrollEnabled === 'boolean' ? merged.autoScrollEnabled : true,
    language: typeof merged.language === 'string' ? merged.language : 'en',
    language: typeof merged.language === 'string' ? merged.language : 'en',
    theme: merged.theme === 'light' ? 'light' : 'dark',
    traktClientId: typeof merged.traktClientId === 'string' ? merged.traktClientId.trim() : '',
    openInSidePanel: Boolean(merged.openInSidePanel),
  };
}

/**
 * Enregistre partiellement ou totalement les paramètres utilisateur.
 */
export async function saveSettings(partial) {
  const current = await getSettings();
  const next = { ...current, ...partial, updatedAt: Date.now() };
  await chrome.storage.local.set({ [STORAGE_KEYS.SETTINGS]: next });
  return next;
}

export async function clearAllBookmarks() {
  await chrome.storage.local.set({ [STORAGE_KEYS.BOOKMARKS]: {} });
}

export async function restoreBookmark(bookmark) {
  if (!bookmark || !bookmark.id) return null;
  const all = await getAllBookmarks();
  all[bookmark.id] = bookmark;
  await chrome.storage.local.set({ [STORAGE_KEYS.BOOKMARKS]: all });
  await clearBookmarkTombstone(bookmark.id);
  return bookmark;
}