import { normalizeTitleKey, sanitizeUrl } from './sanitizer.js';

const ANILIST_ENDPOINT = 'https://graphql.anilist.co';
const TASTE_CACHE_KEY = 'taste_profile_v1';
const SEASONAL_CACHE_KEY = 'seasonal_cache_v1';

const TASTE_CACHE_TTL_MS = 24 * 60 * 60 * 1000;   // 24 h
const SEASONAL_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 h

const SEASONS_ORDER = ['WINTER', 'SPRING', 'SUMMER', 'FALL'];

/**
 * Retourne { season, year } pour la saison animé courante et la suivante.
 */
export function getCurrentAndNextSeason(date = new Date()) {
  const month = date.getMonth(); // 0..11
  const year = date.getFullYear();
  const idx = Math.floor(month / 3); // 0: WINTER (Jan-Mar), 1: SPRING, 2: SUMMER, 3: FALL
  const current = { season: SEASONS_ORDER[idx], year };
  const nextIdx = (idx + 1) % 4;
  const next = { season: SEASONS_ORDER[nextIdx], year: nextIdx === 0 ? year + 1 : year };
  return { current, next };
}

async function queryAniList(query, variables = {}, timeoutMs = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(ANILIST_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ query, variables }),
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`AniList HTTP ${res.status}`);
    }
    const json = await res.json();
    if (json?.errors?.length && !json?.data) {
      throw new Error(json.errors[0]?.message || 'AniList GraphQL error');
    }
    return json?.data || null;
  } finally {
    clearTimeout(timer);
  }
}

function extractAniListIdFromBookmark(bm) {
  if (Number.isFinite(Number(bm?.anilistId)) && Number(bm.anilistId) > 0) {
    return Number(bm.anilistId);
  }
  const match = String(bm?.id || '').match(/anilist(?:_anime)?[_:](\d+)/i);
  return match ? Number(match[1]) : null;
}

/**
 * Calcule le poids personnel d'une œuvre d'après TA note (et jamais celle de la communauté).
 */
function getPersonalWeight(bm) {
  const hasRating = bm.rating !== null && bm.rating !== undefined && Number.isFinite(Number(bm.rating));
  if (hasRating) {
    const r = Number(bm.rating);
    if (r >= 9.5) return 4.2;
    if (r >= 8.5) return 3.2;
    if (r >= 7.5) return 2.2;
    if (r >= 6.5) return 1.1;
    if (r >= 5.0) return 0.1;
    return -1.8; // Tu n'as pas aimé -> pénalise ces genres/tags
  }
  if (bm.status === 'dropped') return -1.2;
  if (bm.status === 'completed') return 1.0;
  if (bm.status === 'watching') return 0.8;
  return 0.35;
}

function buildLibrarySignature(bookmarks) {
  const relevant = bookmarks.filter((bm) => bm.type !== 'series');
  const ratedSum = relevant.reduce((acc, bm) => acc + (Number(bm.rating) || 0), 0);
  return `${relevant.length}:${Math.round(ratedSum * 10)}`;
}

const BATCH_MEDIA_META_QUERY = `
  query ($ids: [Int]) {
    Page(page: 1, perPage: 50) {
      media(id_in: $ids) {
        id
        genres
        tags { name rank isMediaSpoiler }
        studios(isMain: true) { nodes { name } }
      }
    }
  }
`;

const SINGLE_SEARCH_META_QUERY = `
  query ($search: String, $type: MediaType) {
    Media(search: $search, type: $type) {
      id
      genres
      tags { name rank isMediaSpoiler }
      studios(isMain: true) { nodes { name } }
    }
  }
`;

/**
 * Construit (ou lit depuis le cache) ton profil personnel de goûts (genres, tags, studios)
 * uniquement à partir de tes œuvres et de tes propres notes.
 */
export async function getOrBuildTasteProfile(bookmarks, { force = false } = {}) {
  const sig = buildLibrarySignature(bookmarks);
  if (!force) {
    const res = await chrome.storage.local.get(TASTE_CACHE_KEY);
    const cached = res?.[TASTE_CACHE_KEY];
    if (
      cached &&
      cached.signature === sig &&
      Date.now() - (cached.builtAt || 0) < TASTE_CACHE_TTL_MS
    ) {
      return cached;
    }
  }

  // Sélectionne jusqu'à 45 œuvres les plus représentatives (notes extrêmes + actives)
  const candidates = bookmarks
    .filter((bm) => bm.type !== 'series' && bm.title)
    .map((bm) => ({
      bm,
      weight: getPersonalWeight(bm),
      anilistId: extractAniListIdFromBookmark(bm),
    }))
    .sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight) || (b.bm.updatedAt || 0) - (a.bm.updatedAt || 0))
    .slice(0, 45);

  const genreScores = {};
  const tagScores = {};
  const studioScores = {};
  let analyzedCount = 0;

  const accumulateMeta = (media, weight) => {
    if (!media) return;
    analyzedCount++;
    for (const g of media.genres || []) {
      genreScores[g] = (genreScores[g] || 0) + weight;
    }
    for (const tag of media.tags || []) {
      if (tag.isMediaSpoiler || (Number(tag.rank) || 0) < 60) continue;
      const factor = Math.min(1, (Number(tag.rank) || 60) / 100) * 0.65;
      tagScores[tag.name] = (tagScores[tag.name] || 0) + weight * factor;
    }
    for (const st of media.studios?.nodes || []) {
      if (!st?.name) continue;
      studioScores[st.name] = (studioScores[st.name] || 0) + weight * 0.85;
    }
  };

  // 1. Requête batch gratuite pour tous les bookmarks ayant un ID AniList
  const withIds = candidates.filter((c) => c.anilistId);
  if (withIds.length > 0) {
    const uniqueIds = Array.from(new Set(withIds.map((c) => c.anilistId))).slice(0, 50);
    try {
      const data = await queryAniList(BATCH_MEDIA_META_QUERY, { ids: uniqueIds });
      const byId = new Map((data?.Page?.media || []).map((m) => [m.id, m]));
      for (const c of withIds) {
        accumulateMeta(byId.get(c.anilistId), c.weight);
      }
    } catch {
      // Silencieux — on continue avec le reste
    }
  }

  // 2. Fallback léger (max 10 titres sans ID AniList, ex. import MAL ou suivis locaux)
  const withoutIds = candidates.filter((c) => !c.anilistId).slice(0, 10);
  for (const c of withoutIds) {
    try {
      const mediaType = c.bm.type === 'anime' ? 'ANIME' : 'MANGA';
      const data = await queryAniList(SINGLE_SEARCH_META_QUERY, {
        search: c.bm.title,
        type: mediaType,
      });
      if (data?.Media) {
        accumulateMeta(data.Media, c.weight);
      }
    } catch {
      // Ignore une erreur isolée
    }
  }

  const topGenres = Object.entries(genreScores)
    .filter(([, score]) => score > 0.4)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([name, score]) => ({ name, score: Math.round(score * 10) / 10 }));

  const topTags = Object.entries(tagScores)
    .filter(([, score]) => score > 0.5)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([name, score]) => ({ name, score: Math.round(score * 10) / 10 }));

  const topStudios = Object.entries(studioScores)
    .filter(([, score]) => score > 1.0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, score]) => ({ name, score: Math.round(score * 10) / 10 }));

  const profile = {
    signature: sig,
    builtAt: Date.now(),
    analyzedCount,
    hasRatings: bookmarks.some((bm) => bm.rating !== null && bm.rating !== undefined),
    genreScores,
    tagScores,
    studioScores,
    topGenres,
    topTags,
    topStudios,
  };

  await chrome.storage.local.set({ [TASTE_CACHE_KEY]: profile });
  return profile;
}

const SEASONAL_ANIME_QUERY = `
  query ($season: MediaSeason, $seasonYear: Int, $page: Int) {
    Page(page: $page, perPage: 50) {
      media(
        type: ANIME
        season: $season
        seasonYear: $seasonYear
        format_in: [TV, TV_SHORT, ONA]
        isAdult: false
        sort: POPULARITY_DESC
      ) {
        id
        siteUrl
        status
        episodes
        duration
        startDate { year month day }
        title { romaji english native }
        synonyms
        genres
        tags { name rank isMediaSpoiler }
        studios(isMain: true) { nodes { name } }
        coverImage { large medium }
        nextAiringEpisode { episode airingAt }
      }
    }
  }
`;

/**
 * Charge le catalogue d'une saison animé (avec cache local 6h).
 * Aucune note communautaire n'est demandée ni stockée.
 */
export async function fetchSeasonalAnime(season, year, { force = false } = {}) {
  const key = `${season}_${year}`;
  const res = await chrome.storage.local.get(SEASONAL_CACHE_KEY);
  const cache = res?.[SEASONAL_CACHE_KEY] && typeof res[SEASONAL_CACHE_KEY] === 'object'
    ? { ...res[SEASONAL_CACHE_KEY] }
    : {};

  if (!force && cache[key] && Date.now() - (cache[key].fetchedAt || 0) < SEASONAL_CACHE_TTL_MS) {
    return cache[key].items || [];
  }

  const data = await queryAniList(SEASONAL_ANIME_QUERY, {
    season,
    seasonYear: year,
    page: 1,
  });

  const rawList = data?.Page?.media || [];
  const items = rawList.map((m) => ({
    id: m.id,
    siteUrl: sanitizeUrl(m.siteUrl) || `https://anilist.co/anime/${m.id}`,
    status: m.status || 'NOT_YET_RELEASED',
    episodes: Number(m.episodes) || null,
    duration: Number(m.duration) || null,
    startDate: m.startDate || null,
    title: m.title?.english || m.title?.romaji || m.title?.native || 'Untitled',
    romaji: m.title?.romaji || '',
    allTitles: [m.title?.english, m.title?.romaji, m.title?.native, ...(m.synonyms || [])].filter(Boolean),
    genres: Array.isArray(m.genres) ? m.genres : [],
    tags: Array.isArray(m.tags)
      ? m.tags.filter((tg) => !tg.isMediaSpoiler && (Number(tg.rank) || 0) >= 60).map((tg) => tg.name)
      : [],
    studios: Array.isArray(m.studios?.nodes) ? m.studios.nodes.map((s) => s?.name).filter(Boolean) : [],
    coverUrl: sanitizeUrl(m.coverImage?.large || m.coverImage?.medium) || null,
    nextEpisode: Number(m.nextAiringEpisode?.episode) || null,
    nextAirDate: Number(m.nextAiringEpisode?.airingAt) ? Number(m.nextAiringEpisode.airingAt) * 1000 : null,
  }));

  cache[key] = { fetchedAt: Date.now(), items };
  // Garde au max 4 saisons en cache
  const keys = Object.keys(cache);
  if (keys.length > 4) {
    keys
      .sort((a, b) => (cache[a]?.fetchedAt || 0) - (cache[b]?.fetchedAt || 0))
      .slice(0, keys.length - 4)
      .forEach((old) => delete cache[old]);
  }
  await chrome.storage.local.set({ [SEASONAL_CACHE_KEY]: cache });
  return items;
}

/**
 * Classe les animés de la saison selon TA compatibilité personnelle (sans jamais utiliser
 * les notes de la communauté) et exclut ceux déjà dans ta bibliothèque.
 */
export function rankSeasonalForUser(seasonalItems, bookmarks, tasteProfile, { genreFilter = null, statusFilter = 'all' } = {}) {
  const knownIds = new Set();
  const knownTitleKeys = new Set();

  for (const bm of bookmarks) {
    const aid = extractAniListIdFromBookmark(bm);
    if (aid) knownIds.add(aid);
    for (const t of [bm.title, ...(bm.aliases || [])]) {
      const k = normalizeTitleKey(t);
      if (k) knownTitleKeys.add(k);
    }
  }

  const genreScores = tasteProfile?.genreScores || {};
  const tagScores = tasteProfile?.tagScores || {};
  const studioScores = tasteProfile?.studioScores || {};

  const maxGenre = Math.max(1, ...Object.values(genreScores).filter((v) => v > 0));
  const maxTag = Math.max(1, ...Object.values(tagScores).filter((v) => v > 0));
  const maxStudio = Math.max(1, ...Object.values(studioScores).filter((v) => v > 0));
  const hasProfile = (tasteProfile?.analyzedCount || 0) > 0 && Object.keys(genreScores).length > 0;

  const scored = [];

  for (const item of seasonalItems) {
    const alreadyInLib =
      knownIds.has(item.id) ||
      item.allTitles.some((t) => {
        const k = normalizeTitleKey(t);
        return k && knownTitleKeys.has(k);
      });

    if (genreFilter && !item.genres.includes(genreFilter)) continue;
    if (statusFilter === 'airing' && item.status !== 'RELEASING') continue;
    if (statusFilter === 'upcoming' && item.status !== 'NOT_YET_RELEASED') continue;

    let rawScore = 0;
    const reasons = [];

    if (hasProfile) {
      const matchedGenres = [];
      for (const g of item.genres) {
        const val = Number(genreScores[g]) || 0;
        if (val > 0) {
          rawScore += (val / maxGenre) * 32;
          matchedGenres.push({ name: g, val });
        } else if (val < 0) {
          rawScore += (val / maxGenre) * 26;
        }
      }
      matchedGenres
        .sort((a, b) => b.val - a.val)
        .slice(0, 2)
        .forEach((g) => reasons.push(g.name));

      const matchedTags = [];
      for (const tg of item.tags) {
        const val = Number(tagScores[tg]) || 0;
        if (val > 0) {
          rawScore += (val / maxTag) * 14;
          matchedTags.push({ name: tg, val });
        }
      }
      if (matchedTags.length > 0 && reasons.length < 3) {
        matchedTags.sort((a, b) => b.val - a.val);
        reasons.push(matchedTags[0].name);
      }

      for (const st of item.studios) {
        const val = Number(studioScores[st]) || 0;
        if (val > 0.8) {
          rawScore += (val / maxStudio) * 18;
          if (reasons.length < 3) reasons.push(st);
          break;
        }
      }
    }

    // Transforme en pourcentage lisible (45% -> 99%) si profil présent
    const matchPercent = hasProfile
      ? Math.max(20, Math.min(99, Math.round(48 + Math.min(51, rawScore * 0.72))))
      : null;

    scored.push({
      ...item,
      alreadyInLib,
      matchPercent,
      rawScore,
      reasons: reasons.length > 0 ? reasons : item.genres.slice(0, 2),
    });
  }

  // Place les œuvres inconnues en priorité, triées par affinité personnelle décroissante
  scored.sort((a, b) => {
    if (a.alreadyInLib !== b.alreadyInLib) return a.alreadyInLib ? 1 : -1;
    if (hasProfile && b.rawScore !== a.rawScore) return b.rawScore - a.rawScore;
    return 0;
  });

  return scored;
}
