import { CURATED_BRIDGES } from './bridge-data.js';
import { normalizeTitleKey, sanitizeUrl } from './sanitizer.js';

const ANILIST_ENDPOINT = 'https://graphql.anilist.co';
const BRIDGE_CACHE_KEY = 'bridge_cache_v2';
const CUSTOM_BRIDGES_KEY = 'custom_bridges_v1';
const BRIDGE_CACHE_TTL_MS = 14 * 24 * 60 * 60 * 1000; // 14 jours

const ANILIST_RELATIONS_QUERY = `
  query ($id: Int, $search: String) {
    Media(id: $id, search: $search, type: ANIME) {
      id
      siteUrl
      format
      episodes
      season
      seasonYear
      title { romaji english native }
      synonyms
      coverImage { large medium }
      relations {
        edges {
          relationType
          node {
            id
            type
            format
            status
            chapters
            volumes
            countryOfOrigin
            siteUrl
            startDate { year month }
            title { romaji english native }
            synonyms
            coverImage { large medium }
            relations {
              edges {
                relationType
                node {
                  id
                  type
                  format
                  status
                  title { romaji english }
                }
              }
            }
          }
        }
      }
    }
  }
`;

function mapSourceKind(node) {
  if (node?.format === 'NOVEL') return 'ln';
  switch (node?.countryOfOrigin) {
    case 'KR':
      return 'manhwa';
    case 'CN':
    case 'TW':
      return 'manhua';
    default:
      return 'manga';
  }
}

function extractAniListId(bm) {
  if (Number.isFinite(Number(bm?.anilistId)) && Number(bm.anilistId) > 0) {
    return Number(bm.anilistId);
  }
  const m = String(bm?.id || '').match(/anilist(?:_anime)?[_:](\d+)/i);
  return m ? Number(m[1]) : null;
}

/**
 * Déduit le numéro de saison depuis bm.season ou le titre (ex: "Jujutsu Kaisen Season 2", "3rd Season").
 */
export function inferAnimeSeasonNumber(bm, mediaTitles = []) {
  if (Number.isFinite(Number(bm?.season)) && Number(bm.season) > 0) {
    return Math.floor(Number(bm.season));
  }
  const combined = [bm?.title, ...mediaTitles].filter(Boolean).join(' ');
  let m = combined.match(/\b(?:season|saison|part|partie|cour)\s*(\d{1,2})\b/i);
  if (m) return Number(m[1]);

  m = combined.match(/\b(\d{1,2})(?:nd|rd|th|ème|e)\s*(?:season|saison)\b/i);
  if (m) return Number(m[1]);

  m = combined.match(/\bS(\d{1,2})\b/);
  if (m) return Number(m[1]);

  if (/\bII\b/.test(combined)) return 2;
  if (/\bIII\b/.test(combined)) return 3;
  if (/\bIV\b/.test(combined)) return 4;
  return 1;
}

function stripSeasonSuffix(titleKey) {
  return titleKey
    .replace(/\b(?:season|saison|part|partie|cour)\s*\d+\b/g, '')
    .replace(/\b\d+(?:nd|rd|th)\s*(?:season|saison)\b/g, '')
    .replace(/\b(?:ii|iii|iv|2nd|3rd|4th)\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function findCuratedBridge(titles, seasonNum) {
  const normalizedCandidates = titles
    .map((t) => stripSeasonSuffix(normalizeTitleKey(t)))
    .filter(Boolean);

  for (const entry of CURATED_BRIDGES) {
    const matched = entry.keys.some((k) => {
      const nk = normalizeTitleKey(k);
      return normalizedCandidates.some(
        (cand) => cand === nk || (nk.length >= 5 && cand.includes(nk)) || (cand.length >= 5 && nk.includes(cand))
      );
    });
    if (matched) {
      const availableSeasons = Object.keys(entry.seasons || {})
        .map(Number)
        .filter((n) => Number.isFinite(n) && n > 0)
        .sort((a, b) => a - b);
      const seasonData = entry.seasons[seasonNum] || entry.seasons[1] || null;
      return {
        matchedSeason: entry.seasons[seasonNum] ? seasonNum : 1,
        availableSeasons,
        data: seasonData,
      };
    }
  }
  return null;
}

async function getCustomBridges() {
  const res = await chrome.storage.local.get(CUSTOM_BRIDGES_KEY);
  return res?.[CUSTOM_BRIDGES_KEY] && typeof res[CUSTOM_BRIDGES_KEY] === 'object'
    ? res[CUSTOM_BRIDGES_KEY]
    : {};
}

/**
 * Retourne la map des points de reprise personnalisés (pour détection synchrone sur les cartes).
 */
export async function loadCustomBridgesMap() {
  return getCustomBridges();
}

/**
 * Vérifie de manière synchrone (0 requête réseau) si un animé possède un point de reprise
 * vérifié dans la base curatée ou enregistré par l'utilisateur.
 */
export function hasVerifiedBridgeSync(bm, customMap = {}) {
  if (!bm || bm.type !== 'anime') return false;

  // 1. Point personnalisé déjà sauvegardé pour cet animé
  const prefix = `${bm.id}::`;
  for (const [k, v] of Object.entries(customMap || {})) {
    if (k.startsWith(prefix) && (v?.chapter !== null && v?.chapter !== undefined || v?.volume !== null && v?.volume !== undefined)) {
      return true;
    }
  }

  // 2. Point vérifié dans la base curatée
  const titles = [bm.title, ...(bm.aliases || [])].filter(Boolean);
  const seasonNum = inferAnimeSeasonNumber(bm);
  const curated = findCuratedBridge(titles, seasonNum);
  return Boolean(curated?.data && (curated.data.manga || curated.data.ln));
}

/**
 * Enregistre un point de reprise personnalisé pour une paire (animeBookmarkId, sourceKey).
 */
export async function saveCustomBridgePoint(bookmarkId, sourceKey, { chapter, volume, arc } = {}) {
  if (!bookmarkId || !sourceKey) return;
  const map = await getCustomBridges();
  const key = `${bookmarkId}::${sourceKey}`;
  map[key] = {
    chapter: chapter !== null && chapter !== undefined && chapter !== '' ? Number(chapter) : null,
    volume: volume !== null && volume !== undefined && volume !== '' ? Number(volume) : null,
    arc: typeof arc === 'string' ? arc.trim().slice(0, 80) : '',
    updatedAt: Date.now(),
  };
  await chrome.storage.local.set({ [CUSTOM_BRIDGES_KEY]: map });
}

async function fetchAniListMediaRelations(bm, { force = false } = {}) {
  const anilistId = extractAniListId(bm);
  const cacheKey = anilistId ? `id:${anilistId}` : `q:${normalizeTitleKey(bm.title)}`;

  const res = await chrome.storage.local.get(BRIDGE_CACHE_KEY);
  const cache = res?.[BRIDGE_CACHE_KEY] && typeof res[BRIDGE_CACHE_KEY] === 'object'
    ? { ...res[BRIDGE_CACHE_KEY] }
    : {};

  if (!force && cache[cacheKey] && Date.now() - (cache[cacheKey].fetchedAt || 0) < BRIDGE_CACHE_TTL_MS) {
    return cache[cacheKey].media || null;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const resp = await fetch(ANILIST_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        query: ANILIST_RELATIONS_QUERY,
        variables: anilistId ? { id: anilistId } : { search: bm.title },
      }),
      signal: controller.signal,
    });
    if (!resp.ok) return null;
    const json = await resp.json();
    const media = json?.data?.Media || null;

    cache[cacheKey] = { fetchedAt: Date.now(), media };
    const keys = Object.keys(cache);
    if (keys.length > 150) {
      keys
        .sort((a, b) => (cache[a]?.fetchedAt || 0) - (cache[b]?.fetchedAt || 0))
        .slice(0, keys.length - 150)
        .forEach((old) => delete cache[old]);
    }
    await chrome.storage.local.set({ [BRIDGE_CACHE_KEY]: cache });
    return media;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Résout le pont complet « Fin de saison Animé -> Manga / Manhwa / Light Novel »
 * (relations officielles AniList + base curatée + overrides perso + lien MangaUpdates).
 */
export async function resolveAdaptationBridge(bm, { force = false } = {}) {
  const [media, customMap] = await Promise.all([
    fetchAniListMediaRelations(bm, { force }),
    getCustomBridges(),
  ]);

  const allTitles = [
    bm.title,
    ...(bm.aliases || []),
    media?.title?.english,
    media?.title?.romaji,
    media?.title?.native,
    ...(media?.synonyms || []),
  ].filter(Boolean);

  const seasonNum = inferAnimeSeasonNumber(bm, [media?.title?.english, media?.title?.romaji]);
  const curated = findCuratedBridge(allTitles, seasonNum);

  const isMainSeasonFormat = (fmt) => fmt === 'TV' || fmt === 'TV_SHORT' || fmt === 'ONA';
  const isAiredOrAiring = (st) => st === 'FINISHED' || st === 'RELEASING';

  let sequelAnime = null;
  let releasedSequelsCount = 0;
  let releasedPrequelsCount = 0;
  const sourceNodes = [];
  const seenNodeIds = new Set();

  for (const edge of media?.relations?.edges || []) {
    const node = edge?.node;
    if (!node || !node.id) continue;

    if (edge.relationType === 'SEQUEL' && node.type === 'ANIME') {
      if (!sequelAnime) {
        sequelAnime = {
          id: node.id,
          title: node.title?.english || node.title?.romaji || '',
          status: node.status || '',
          startYear: node.startDate?.year || null,
          siteUrl: sanitizeUrl(node.siteUrl) || `https://anilist.co/anime/${node.id}`,
          coverUrl: sanitizeUrl(node.coverImage?.large || node.coverImage?.medium) || null,
        };
      }
      if (isMainSeasonFormat(node.format) && isAiredOrAiring(node.status)) {
        let hops = 1;
        const nextSeq = (node.relations?.edges || []).find(
          (e2) =>
            e2?.relationType === 'SEQUEL' &&
            e2?.node?.type === 'ANIME' &&
            isMainSeasonFormat(e2?.node?.format) &&
            isAiredOrAiring(e2?.node?.status)
        );
        if (nextSeq) hops = 2;
        if (hops > releasedSequelsCount) releasedSequelsCount = hops;
      }
    }

    if (
      edge.relationType === 'PREQUEL' &&
      node.type === 'ANIME' &&
      isMainSeasonFormat(node.format) &&
      isAiredOrAiring(node.status)
    ) {
      let hops = 1;
      const prevPre = (node.relations?.edges || []).find(
        (e2) =>
          e2?.relationType === 'PREQUEL' &&
          e2?.node?.type === 'ANIME' &&
          isMainSeasonFormat(e2?.node?.format) &&
          isAiredOrAiring(e2?.node?.status)
      );
      if (prevPre) hops = 2;
      if (hops > releasedPrequelsCount) releasedPrequelsCount = hops;
    }

    if (
      node.type === 'MANGA' &&
      (edge.relationType === 'SOURCE' || edge.relationType === 'ADAPTATION') &&
      !seenNodeIds.has(node.id)
    ) {
      seenNodeIds.add(node.id);
      sourceNodes.push({
        relationType: edge.relationType,
        node,
      });
    }
  }

  // Calcule la liste exacte des saisons existantes pour cet animé (au lieu d'un 1..7 fixe)
  const baseMediaSeason = inferAnimeSeasonNumber(
    { title: media?.title?.english || media?.title?.romaji || bm.title },
    [media?.title?.english, media?.title?.romaji]
  );
  const curatedMax = curated?.availableSeasons?.length ? Math.max(...curated.availableSeasons) : 0;
  const aniListEstimatedMax = Math.max(
    1 + releasedPrequelsCount + releasedSequelsCount,
    baseMediaSeason + releasedSequelsCount
  );
  const maxSeason = curatedMax > 0
    ? Math.max(curatedMax, seasonNum, Math.min(aniListEstimatedMax, curatedMax + 1))
    : Math.max(seasonNum, Math.min(aniListEstimatedMax, 12));
  const availableSeasons = [];
  for (let s = 1; s <= maxSeason; s++) availableSeasons.push(s);

  // Si l'utilisateur regarde déjà une saison >= celle du sequel détecté pour S1, masque le doublon
  if (sequelAnime) {
    const seqInferred = inferAnimeSeasonNumber({ title: sequelAnime.title });
    if (seasonNum >= seqInferred && seqInferred > 1) {
      sequelAnime = null;
    }
  }

  // Priorité aux sources officielles (SOURCE avant ADAPTATION), puis Manga avant LN
  sourceNodes.sort((a, b) => {
    const relScore = (r) => (r === 'SOURCE' ? 0 : 1);
    if (relScore(a.relationType) !== relScore(b.relationType)) {
      return relScore(a.relationType) - relScore(b.relationType);
    }
    const fmtScore = (f) => (f === 'NOVEL' ? 1 : 0);
    return fmtScore(a.node.format) - fmtScore(b.node.format);
  });

  const baseSearchTitle = media?.title?.english || media?.title?.romaji || bm.title;
  const sources = [];

  for (const { relationType, node } of sourceNodes) {
    const kind = mapSourceKind(node);
    const isLn = kind === 'ln';
    const sourceKey = `anilist_${node.id}`;
    const userOverride = customMap[`${bm.id}::${sourceKey}`] || null;
    const curatedSlot = isLn ? curated?.data?.ln : curated?.data?.manga;

    let startChapter = null;
    let startVolume = null;
    let arcName = '';
    let confidence = 'none';

    if (userOverride && (userOverride.chapter !== null || userOverride.volume !== null)) {
      startChapter = userOverride.chapter;
      startVolume = userOverride.volume;
      arcName = userOverride.arc || '';
      confidence = 'user';
    } else if (curatedSlot) {
      startChapter = curatedSlot.chapter ?? null;
      startVolume = curatedSlot.volume ?? null;
      arcName = curatedSlot.arc || '';
      confidence = 'verified';
    }

    const srcTitle = node.title?.english || node.title?.romaji || baseSearchTitle;
    sources.push({
      sourceKey,
      relationType,
      kind,
      anilistId: node.id,
      title: srcTitle,
      allTitles: [node.title?.english, node.title?.romaji, node.title?.native, ...(node.synonyms || [])].filter(Boolean),
      coverUrl: sanitizeUrl(node.coverImage?.large || node.coverImage?.medium) || null,
      siteUrl: sanitizeUrl(node.siteUrl) || `https://anilist.co/manga/${node.id}`,
      status: node.status || '',
      totalChapters: Number(node.chapters) || null,
      totalVolumes: Number(node.volumes) || null,
      startChapter,
      startVolume,
      arcName,
      confidence,
      mangaUpdatesUrl: `https://www.mangaupdates.com/site/search/result?search=${encodeURIComponent(srcTitle)}`,
    });
  }

  // Fallback si AniList n'a pas retourné de relation mais que la base curatée connaît l'œuvre
  if (sources.length === 0 && curated?.data) {
    if (curated.data.manga) {
      const sourceKey = 'curated_manga';
      const ov = customMap[`${bm.id}::${sourceKey}`];
      sources.push({
        sourceKey,
        relationType: 'SOURCE',
        kind: 'manga',
        anilistId: null,
        title: bm.title,
        allTitles: [bm.title],
        coverUrl: bm.coverUrl || null,
        siteUrl: `https://anilist.co/search/manga?search=${encodeURIComponent(bm.title)}`,
        status: '',
        totalChapters: null,
        totalVolumes: null,
        startChapter: ov?.chapter ?? curated.data.manga.chapter ?? null,
        startVolume: ov?.volume ?? null,
        arcName: ov?.arc || curated.data.manga.arc || '',
        confidence: ov ? 'user' : 'verified',
        mangaUpdatesUrl: `https://www.mangaupdates.com/site/search/result?search=${encodeURIComponent(bm.title)}`,
      });
    }
    if (curated.data.ln) {
      const sourceKey = 'curated_ln';
      const ov = customMap[`${bm.id}::${sourceKey}`];
      sources.push({
        sourceKey,
        relationType: 'SOURCE',
        kind: 'ln',
        anilistId: null,
        title: bm.title,
        allTitles: [bm.title],
        coverUrl: bm.coverUrl || null,
        siteUrl: `https://anilist.co/search/manga?search=${encodeURIComponent(bm.title)}`,
        status: '',
        totalChapters: null,
        totalVolumes: null,
        startChapter: ov?.chapter ?? curated.data.ln.chapter ?? null,
        startVolume: ov?.volume ?? curated.data.ln.volume ?? null,
        arcName: ov?.arc || curated.data.ln.arc || '',
        confidence: ov ? 'user' : 'verified',
        mangaUpdatesUrl: `https://www.mangaupdates.com/site/search/result?search=${encodeURIComponent(bm.title)}`,
      });
    }
  }

  return {
    animeTitle: bm.title,
    animeSeason: seasonNum,
    availableSeasons,
    animeEpisodes: Number(media?.episodes) || null,
    sequelAnime,
    sources,
    mangaUpdatesUrl: `https://www.mangaupdates.com/site/search/result?search=${encodeURIComponent(baseSearchTitle)}`,
  };
}
