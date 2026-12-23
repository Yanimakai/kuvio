import { MEDIA_TYPES, STORAGE_KEYS } from '../shared/constants.js';
import { normalizeTitleKey, sanitizeText, sanitizeUrl } from '../shared/sanitizer.js';

const ANILIST_ENDPOINT = 'https://graphql.anilist.co';
const REQUEST_TIMEOUT_MS = 5000;
const MAX_CACHE_ENTRIES = 500;

const SEARCH_QUERY = `
  query ($search: String, $type: MediaType) {
    Media(search: $search, type: $type) {
      id
      type
      format
      countryOfOrigin
      title {
        romaji
        english
        native
      }
      synonyms
      coverImage {
        medium
      }
    }
  }
`;

/**
 * Déduit la catégorie exacte (Manga / Manhwa / Manhua) depuis le pays d'origine AniList.
 * @param {string|null|undefined} countryCode
 * @returns {string}
 */
function mapCountryToMediaType(countryCode) {
  switch (countryCode) {
    case 'KR':
      return MEDIA_TYPES.MANHWA;
    case 'CN':
    case 'TW':
      return MEDIA_TYPES.MANHUA;
    case 'JP':
    default:
      return MEDIA_TYPES.MANGA;
  }
}

async function getAliasCache() {
  const result = await chrome.storage.local.get(STORAGE_KEYS.ALIAS_CACHE);
  const cache = result[STORAGE_KEYS.ALIAS_CACHE];
  return cache && typeof cache === 'object' ? cache : {};
}

async function saveToAliasCache(key, value) {
  const cache = await getAliasCache();
  cache[key] = { ...value, cachedAt: Date.now() };

  const keys = Object.keys(cache);
  if (keys.length > MAX_CACHE_ENTRIES) {
    keys
      .sort((a, b) => (cache[a].cachedAt || 0) - (cache[b].cachedAt || 0))
      .slice(0, keys.length - MAX_CACHE_ENTRIES)
      .forEach((oldKey) => delete cache[oldKey]);
  }

  await chrome.storage.local.set({ [STORAGE_KEYS.ALIAS_CACHE]: cache });
}

function isCloseMangaTitleMatch(queryTitle, candidates) {
  const qKey = normalizeTitleKey(queryTitle);
  if (!qKey) return false;
  const qWords = qKey.split(' ').filter((w) => w.length >= 2);
  if (qWords.length === 0) return false;

  for (const raw of candidates) {
    const cKey = normalizeTitleKey(raw);
    if (!cKey) continue;
    if (cKey === qKey) return true;
    if (qKey.length >= 4 && (cKey.includes(qKey) || qKey.includes(cKey))) return true;

    const cWords = new Set(cKey.split(' ').filter((w) => w.length >= 2));
    if (cWords.size === 0) continue;
    const overlap = qWords.filter((w) => cWords.has(w)).length;
    if (overlap / qWords.length >= 0.6 && overlap / cWords.size >= 0.4) {
      return true;
    }
  }
  return false;
}

/**
 * Interroge AniList pour unifier le titre, récupérer la couverture et le type exact (Manga/Manhwa/Manhua).
 */
export async function resolveMediaWithAniList(rawTitle) {
  const cleanTitle = sanitizeText(rawTitle);
  const normalizedKey = normalizeTitleKey(cleanTitle);
  if (!cleanTitle || !normalizedKey) return null;
  const cacheKey = `MANGA:${normalizedKey}`;

  // 1. Vérifie le cache local (rafraîchit si l'ancienne entrée n'a pas encore coverUrl ou mediaType)
  const cache = await getAliasCache();
  if (
    cache[cacheKey] &&
    (cache[cacheKey].notFound || (cache[cacheKey].coverUrl && cache[cacheKey].mediaType))
  ) {
    return cache[cacheKey].notFound ? null : cache[cacheKey];
  }

  // 2. Appel réseau sécurisé avec timeout strict
  const postAniList = async (retry429 = true) => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const response = await fetch(ANILIST_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          query: SEARCH_QUERY,
          variables: {
            search: cleanTitle,
            type: 'MANGA',
          },
        }),
        signal: controller.signal,
      });
      if (retry429 && response.status === 429) {
        const retryAfterSec = Number(response.headers?.get('Retry-After'));
        const delayMs = Number.isFinite(retryAfterSec) && retryAfterSec > 0
          ? Math.min(3000, Math.round(retryAfterSec * 1000))
          : 1000;
        clearTimeout(timeoutId);
        await new Promise((r) => setTimeout(r, delayMs));
        return postAniList(false);
      }
      return response;
    } finally {
      clearTimeout(timeoutId);
    }
  };

  try {
    const response = await postAniList(true);

    if (!response.ok) return null;

    const json = await response.json();
    const media = json?.data?.Media;

    if (!media || typeof media.id !== 'number') {
      await saveToAliasCache(cacheKey, { notFound: true });
      return null;
    }

    const officialTitles = [
      media.title?.english,
      media.title?.romaji,
      media.title?.native,
      ...(Array.isArray(media.synonyms) ? media.synonyms : []),
    ].filter(Boolean);

    if (!isCloseMangaTitleMatch(cleanTitle, officialTitles)) {
      await saveToAliasCache(cacheKey, { notFound: true });
      return null;
    }

    const rawAliases = [...officialTitles, cleanTitle];

    const aliases = Array.from(
      new Set(rawAliases.map((t) => sanitizeText(t)).filter(Boolean))
    );

    const canonicalTitle =
      sanitizeText(media.title?.english) ||
      sanitizeText(media.title?.romaji) ||
      cleanTitle;

    const resolved = {
      id: `anilist_${media.id}`,
      canonicalTitle,
      aliases,
      coverUrl: sanitizeUrl(media.coverImage?.medium) || null,
      mediaType: mapCountryToMediaType(media.countryOfOrigin),
    };

    await saveToAliasCache(cacheKey, resolved);
    return resolved;
  } catch {
    return null;
  }
}