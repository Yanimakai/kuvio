import { getAllBookmarks, prepareBookmark, saveBookmarksMap } from './storage.js';
import { normalizeTitleKey } from './sanitizer.js';
import { getValidAniListAuth } from './trackers/anilist.js';
import { refreshMalTokenIfNeeded } from './trackers/mal.js';
import { TRAKT_CLIENT_ID, refreshTraktTokenIfNeeded } from './trackers/trakt.js';


function normalizeImportedStatus(rawStatus) {
  const val = String(rawStatus ?? '').trim().toLowerCase();
  if (val === '2' || val === 'completed') return 'completed';
  if (val === '1' || val === 'watching' || val === 'reading' || val === 'current' || val === 'repeating') return 'watching';
  if (val === '3' || val === 'on-hold' || val === 'on_hold' || val === 'paused') return 'on_hold';
  if (val === '4' || val === 'dropped') return 'dropped';
  if (
    val === '6' ||
    val === 'plan to watch' ||
    val === 'plan to read' ||
    val === 'plan_to_watch' ||
    val === 'plan_to_read' ||
    val === 'planning'
  ) {
    return 'planning';
  }
  return null;
}

const ANILIST_API = 'https://graphql.anilist.co';
const VIDEO_TYPES = new Set(['anime', 'series', 'movie', 'youtube']);
const TRACKER_URL_RE = /^https?:\/\/(?:www\.)?(?:anilist\.co|myanimelist\.net|imdb\.com|trakt\.tv)\//i;
const TRAKT_API = 'https://api.trakt.tv';
const MAX_XML_BYTES = 25 * 1024 * 1024;
// Optionnel : si tu crées une app gratuite sur trakt.tv/oauth/applications et colles ton Client ID ici,
// tes utilisateurs n'auront même pas besoin de renseigner de clé API (juste leur pseudo).
const DEFAULT_TRAKT_CLIENT_ID = TRAKT_CLIENT_ID;

function sanitizeHttpUrl(raw, fallback = '') {
  const s = String(raw || '').trim();
  if (!s) return fallback;
  try {
    const parsed = new URL(s);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : fallback;
  } catch {
    return fallback;
  }
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 15000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(id);
  }
}

const DEFAULT_STATUSES = {
  current: true,
  completed: true,
  onHold: true,
  dropped: false,
  planning: false,
};

function mapAniListStatus(raw) {
  switch (String(raw || '').toUpperCase()) {
    case 'CURRENT':
    case 'REPEATING':
      return 'current';
    case 'COMPLETED':
      return 'completed';
    case 'PAUSED':
      return 'onHold';
    case 'DROPPED':
      return 'dropped';
    case 'PLANNING':
      return 'planning';
    default:
      return 'current';
  }
}

function mapMalJsonStatus(raw) {
  switch (Number(raw)) {
    case 1:
      return 'current';
    case 2:
      return 'completed';
    case 3:
      return 'onHold';
    case 4:
      return 'dropped';
    case 6:
      return 'planning';
    default:
      return 'current';
  }
}

function mapMalXmlStatus(raw) {
  const s = String(raw || '').toLowerCase();
  if (s.includes('plan')) return 'planning';
  if (s.includes('drop')) return 'dropped';
  if (s.includes('hold')) return 'onHold';
  if (s.includes('complet')) return 'completed';
  return 'current';
}

const ANILIST_LIST_QUERY = `
  query ($userId: Int, $userName: String, $type: MediaType) {
    MediaListCollection(userId: $userId, userName: $userName, type: $type) {
      lists {
        entries {
          status
          score(format: POINT_10_DECIMAL)
          progress
          notes
          media {
            id
            format
            duration
            countryOfOrigin
            siteUrl
            title {
              romaji
              english
              native
            }
            synonyms
            coverImage {
              large
              medium
            }
          }
        }
      }
    }
  }
`;

function mapAniListMediaType(listType, media) {
  if (listType === 'ANIME') return 'anime';
  if (media?.format === 'NOVEL') return 'ln';
  if (media?.countryOfOrigin === 'KR') return 'manhwa';
  if (media?.countryOfOrigin === 'CN' || media?.countryOfOrigin === 'TW') return 'manhua';
  return 'manga';
}

function mapMalMangaType(rawType) {
  const t = String(rawType || '').toLowerCase();
  if (t.includes('manhwa')) return 'manhwa';
  if (t.includes('manhua')) return 'manhua';
  if (t.includes('novel')) return 'ln';
  return 'manga';
}

function normalizeRating(rawScore) {
  const num = Number(rawScore);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.min(10, Math.round(num * 10) / 10);
}

// =========================================================
// 1. IMPORT ANILIST (par pseudo public)
// =========================================================
async function queryAniListCollection({ userName = null, userId = null, type, accessToken = null }) {
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const variables = userId ? { userId: Number(userId), type } : { userName: userName.trim(), type };
  const res = await fetchWithTimeout(ANILIST_API, {
    method: 'POST',
    headers,
    body: JSON.stringify({ query: ANILIST_LIST_QUERY, variables }),
  });

  const json = await res.json().catch(() => null);
  if (!res.ok || json?.errors?.length) {
    const msg = json?.errors?.[0]?.message || `AniList HTTP ${res.status}`;
    throw new Error(msg);
  }
  return json?.data?.MediaListCollection?.lists || [];
}

async function fetchAniListEntriesCore({
  userName = null,
  userId = null,
  accessToken = null,
  includeAnime = true,
  includeManga = true,
  statuses = DEFAULT_STATUSES,
  onStatus = () => {},
}) {
  const activeStatuses = { ...DEFAULT_STATUSES, ...statuses };
  const listTypes = [];
  if (includeAnime) listTypes.push('ANIME');
  if (includeManga) listTypes.push('MANGA');

  const collected = new Map();

  for (const listType of listTypes) {
    onStatus(`AniList (${listType.toLowerCase()})...`);
    const lists = await queryAniListCollection({
      userId,
      userName,
      type: listType,
      accessToken,
    });

    for (const list of lists) {
      for (const entry of list.entries || []) {
        const media = entry.media;
        if (!media?.id) continue;

        const statusKey = mapAniListStatus(entry.status);
        if (!activeStatuses[statusKey]) continue;

        const dedupeKey = `${listType}:${media.id}`;
        if (collected.has(dedupeKey)) continue;

        const title = media.title?.english || media.title?.romaji || media.title?.native || 'Untitled';
        const aliases = [
          media.title?.romaji,
          media.title?.english,
          media.title?.native,
          ...(media.synonyms || []),
        ].filter(Boolean);

        collected.set(dedupeKey, {
          id: listType === 'ANIME' ? `anilist_anime_${media.id}` : `anilist_${media.id}`,
          anilistId: media.id,
          title,
          chapter: Math.max(0, Number(entry.progress) || 0),
          episodeDuration: listType === 'ANIME' && Number(media.duration) > 0 ? Number(media.duration) : null,
          type: mapAniListMediaType(listType, media),
          url: sanitizeHttpUrl(media.siteUrl, `https://anilist.co/${listType.toLowerCase()}/${media.id}`),
          coverUrl: sanitizeHttpUrl(media.coverImage?.large || media.coverImage?.medium, '') || null,
          aliases,
          rating: normalizeRating(entry.score),
          review: String(entry.notes || '').trim().slice(0, 1000),
          status: normalizeImportedStatus(entry.status),
        });
      }
    }
  }

  return Array.from(collected.values());
}

export async function fetchAniListEntries(
  username,
  { includeAnime = true, includeManga = true, statuses = DEFAULT_STATUSES } = {},
  onStatus = () => {}
) {
  const cleanUser = String(username || '').trim();
  if (!cleanUser) throw new Error('Please enter an AniList username.');

  return fetchAniListEntriesCore({
    userName: cleanUser,
    includeAnime,
    includeManga,
    statuses,
    onStatus,
  });
}

export async function fetchConnectedAniListEntries(
  { includeAnime = true, includeManga = true, statuses = DEFAULT_STATUSES } = {},
  onStatus = () => {}
) {
  const auth = await getValidAniListAuth();
  if (!auth?.accessToken) throw new Error('Connecte-toi d’abord à AniList.');

  return fetchAniListEntriesCore({
    userId: auth.userId,
    userName: auth.username,
    accessToken: auth.accessToken,
    includeAnime,
    includeManga,
    statuses,
    onStatus,
  });
}

// =========================================================
// 2. IMPORT MYANIMELIST (par pseudo public)
// =========================================================
async function fetchMalListPaginated(username, kind, onStatus) {
  const all = [];
  let offset = 0;

  while (offset <= 6000) {
    onStatus(`MyAnimeList (${kind}, ${all.length}...)`);
    const endpoint = `https://myanimelist.net/${kind}list/${encodeURIComponent(
      username
    )}/load.json?offset=${offset}&status=7`;

    const res = await fetchWithTimeout(endpoint, { headers: { Accept: 'application/json' } });
    if (res.status === 400 || res.status === 403) {
      throw new Error('MAL list is private or unavailable. Use the "MAL (XML file)" option instead.');
    }
    if (res.status === 404) {
      throw new Error('MyAnimeList user not found.');
    }
    if (!res.ok) {
      throw new Error(`MyAnimeList error (HTTP ${res.status}). Try the XML export option.`);
    }

    const batch = await res.json().catch(() => null);
    if (!Array.isArray(batch)) {
      throw new Error('Unexpected response from MyAnimeList. Try the XML export option.');
    }

    all.push(...batch);
    if (batch.length < 300) break;
    offset += 300;
    await new Promise((r) => setTimeout(r, 250));
  }

  return all;
}

export async function fetchMalEntriesByUsername(
  username,
  { includeAnime = true, includeManga = true, statuses = DEFAULT_STATUSES } = {},
  onStatus = () => {}
) {
  const cleanUser = String(username || '').trim();
  if (!cleanUser) throw new Error('Please enter a MyAnimeList username.');

  const activeStatuses = { ...DEFAULT_STATUSES, ...statuses };
  const entries = [];

  if (includeAnime) {
    const rawAnime = await fetchMalListPaginated(cleanUser, 'anime', onStatus);
    for (const item of rawAnime) {
      const statusKey = mapMalJsonStatus(item.status);
      if (!activeStatuses[statusKey]) continue;

      const title = String(item.anime_title_eng || item.anime_title || '').trim();
      if (!title) continue;

      const relUrl = String(item.anime_url || `/anime/${item.anime_id}`);
      const fullUrl = relUrl.startsWith('/') && !relUrl.startsWith('//')
        ? `https://myanimelist.net${relUrl}`
        : sanitizeHttpUrl(relUrl, `https://myanimelist.net/anime/${encodeURIComponent(String(item.anime_id || ''))}`);

      entries.push({
        id: `mal_anime_${item.anime_id}`,
        title,
        chapter: Math.max(0, Number(item.num_watched_episodes) || 0),
        type: 'anime',
        url: fullUrl,
        coverUrl: sanitizeHttpUrl(item.anime_image_path, '') || null,
        aliases: [String(item.anime_title || '').trim(), String(item.anime_title_eng || '').trim()].filter(Boolean),
        rating: normalizeRating(item.score),
        review: '',
        status: normalizeImportedStatus(item.status),
      });
    }
  }

  if (includeManga) {
    const rawManga = await fetchMalListPaginated(cleanUser, 'manga', onStatus);
    for (const item of rawManga) {
      const statusKey = mapMalJsonStatus(item.status);
      if (!activeStatuses[statusKey]) continue;

      const title = String(item.manga_title_eng || item.manga_title || '').trim();
      if (!title) continue;

      const relUrl = String(item.manga_url || `/manga/${item.manga_id}`);
      const fullUrl = relUrl.startsWith('/') && !relUrl.startsWith('//')
        ? `https://myanimelist.net${relUrl}`
        : sanitizeHttpUrl(relUrl, `https://myanimelist.net/manga/${encodeURIComponent(String(item.manga_id || ''))}`);

      entries.push({
        id: `mal_manga_${item.manga_id}`,
        title,
        chapter: Math.max(0, Number(item.num_read_chapters) || 0),
        type: mapMalMangaType(item.manga_media_type_string),
        url: fullUrl,
        coverUrl: sanitizeHttpUrl(item.manga_image_path, '') || null,
        aliases: [String(item.manga_title || '').trim(), String(item.manga_title_eng || '').trim()].filter(Boolean),
        rating: normalizeRating(item.score),
        review: '',
        status: normalizeImportedStatus(item.status),
      });
    }
  }

  return entries;

}

function mapMalV2Status(raw) {
  switch (String(raw || '').toLowerCase()) {
    case 'watching':
    case 'reading':
      return 'current';
    case 'completed':
      return 'completed';
    case 'on_hold':
      return 'onHold';
    case 'dropped':
      return 'dropped';
    case 'plan_to_watch':
    case 'plan_to_read':
      return 'planning';
    default:
      return 'current';
  }
}

export async function fetchConnectedMalEntries(
  { includeAnime = true, includeManga = true, statuses = DEFAULT_STATUSES } = {},
  onStatus = () => {}
) {
  const token = await refreshMalTokenIfNeeded();
  if (!token) throw new Error('Connecte-toi d’abord à MyAnimeList.');

  const activeStatuses = { ...DEFAULT_STATUSES, ...statuses };
  const entries = [];

  const fetchKind = async (kind) => {
    const fields =
      kind === 'anime'
        ? 'list_status,media_type,alternative_titles,average_episode_duration'
        : 'list_status,media_type,alternative_titles';

    let nextUrl = `https://api.myanimelist.net/v2/users/@me/${kind}list?fields=${encodeURIComponent(fields)}&limit=1000`;
    let count = 0;

    while (nextUrl) {
      if (!nextUrl.startsWith('https://api.myanimelist.net/')) {
        break;
      }
      onStatus(`MyAnimeList (${kind}, ${count}...)`);
      const res = await fetchWithTimeout(nextUrl, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(`Erreur API MAL (${res.status}).`);

      const json = await res.json();
      for (const row of json?.data || []) {
        const node = row?.node;
        const ls = row?.list_status;
        if (!node?.id || !ls) continue;

        const statusKey = mapMalV2Status(ls.status);
        if (!activeStatuses[statusKey]) continue;

        const alt = node.alternative_titles || {};
        const title = String(alt.en || node.title || '').trim();
        if (!title) continue;

        const aliases = [node.title, alt.en, alt.ja, ...(alt.synonyms || [])].filter(Boolean);
        const progress =
          kind === 'anime'
            ? Math.max(0, Number(ls.num_episodes_watched) || 0)
            : Math.max(0, Number(ls.num_chapters_read) || 0);

        entries.push({
          id: `mal_${kind}_${node.id}`,
          malId: node.id,
          title,
          chapter: progress,
          episodeDuration:
            kind === 'anime' && Number(node.average_episode_duration) > 0
              ? Math.round(Number(node.average_episode_duration) / 60)
              : null,
          type: kind === 'anime' ? 'anime' : mapMalMangaType(node.media_type),
          url: `https://myanimelist.net/${kind}/${node.id}`,
          coverUrl: node.main_picture?.large || node.main_picture?.medium || null,
          aliases,
          rating: normalizeRating(ls.score),
          review: '',
          status: normalizeImportedStatus(ls.status),
        });
        count++;
      }

      nextUrl = json?.paging?.next || null;
      if (nextUrl) await new Promise((r) => setTimeout(r, 250));
    }
  };

  if (includeAnime) await fetchKind('anime');
  if (includeManga) await fetchKind('manga');
  return entries;
}

// =========================================================
// 3. IMPORT MYANIMELIST (fichier .xml ou .xml.gz)
// =========================================================
async function readXmlFileText(file) {
  if (/\.gz$/i.test(file.name) && typeof DecompressionStream !== 'undefined') {
    const decompressed = file.stream().pipeThrough(new DecompressionStream('gzip'));
    const text = await new Response(decompressed).text();
    if (text.length > MAX_XML_BYTES) {
      throw new Error('XML file is too large.');
    }
    return text;
  }
  if (Number(file.size) > MAX_XML_BYTES) {
    throw new Error('XML file is too large.');
  }
  return file.text();
}

function getXmlText(parent, tag) {
  return (parent.querySelector(tag)?.textContent || '').trim();
}

export async function parseMalXmlFile(
  file,
  { includeAnime = true, includeManga = true, statuses = DEFAULT_STATUSES } = {}
) {
  if (!file) throw new Error('Please select a MAL .xml or .xml.gz file.');

  const activeStatuses = { ...DEFAULT_STATUSES, ...statuses };
  const xmlText = await readXmlFileText(file);
  if (/<!(?:DOCTYPE|ENTITY)\b/i.test(xmlText)) {
    throw new Error('Unsafe XML declaration rejected. Export your list directly from MyAnimeList.');
  }
  const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
  if (doc.querySelector('parsererror')) {
    throw new Error('Invalid XML file. Export your list directly from MyAnimeList.');
  }

  const entries = [];

  if (includeAnime) {
    for (const node of doc.querySelectorAll('anime')) {
      const myStatus = getXmlText(node, 'my_status');
      const statusKey = mapMalXmlStatus(myStatus);
      if (!activeStatuses[statusKey]) continue;

      const rawId = getXmlText(node, 'series_animedb_id');
      const idNum = /^\d+$/.test(rawId) ? rawId : '';
      const title = getXmlText(node, 'series_title');
      if (!title) continue;

      entries.push({
        id: idNum ? `mal_anime_${idNum}` : undefined,
        malId: idNum ? Number(idNum) : undefined,
        title,
        chapter: Math.max(0, Number(getXmlText(node, 'my_watched_episodes')) || 0),
        type: 'anime',
        url: idNum ? `https://myanimelist.net/anime/${idNum}` : 'https://myanimelist.net',
        coverUrl: null,
        aliases: [title],
        rating: normalizeRating(getXmlText(node, 'my_score')),
        review: getXmlText(node, 'my_comments').slice(0, 1000),
        status: normalizeImportedStatus(myStatus),
      });
    }
  }

  if (includeManga) {
    for (const node of doc.querySelectorAll('manga')) {
      const myStatus = getXmlText(node, 'my_status');
      const statusKey = mapMalXmlStatus(myStatus);
      if (!activeStatuses[statusKey]) continue;

      const rawId = getXmlText(node, 'manga_mangadb_id');
      const idNum = /^\d+$/.test(rawId) ? rawId : '';
      const title = getXmlText(node, 'manga_title');
      if (!title) continue;
      const rawMangaType = getXmlText(node, 'manga_type');

      entries.push({
        id: idNum ? `mal_manga_${idNum}` : undefined,
        malId: idNum ? Number(idNum) : undefined,
        title,
        chapter: Math.max(0, Number(getXmlText(node, 'my_read_chapters')) || 0),
        type: rawMangaType ? mapMalMangaType(rawMangaType) : 'manga',
        url: idNum ? `https://myanimelist.net/manga/${idNum}` : 'https://myanimelist.net',
        coverUrl: null,
        aliases: [title],
        rating: normalizeRating(getXmlText(node, 'my_score')),
        review: getXmlText(node, 'my_comments').slice(0, 1000),
        status: normalizeImportedStatus(myStatus),
      });
    }
  }

  return entries;
}


// =========================================================
// ENRICHISSEMENT SÉRIES VIA TVMAZE (affiches + durées)
// =========================================================
const tvmazeImportCache = new Map();

async function lookupShowOnTVMaze(title, imdbId = '') {
  const cacheKey = imdbId ? `imdb:${imdbId}` : `q:${normalizeTitleKey(title)}`;
  if (tvmazeImportCache.has(cacheKey)) return tvmazeImportCache.get(cacheKey);

  let show = null;

  try {
    if (imdbId) {
      const res = await fetchWithTimeout(
        `https://api.tvmaze.com/lookup/shows?imdb=${encodeURIComponent(imdbId)}`
      );
      if (res.status === 429) return { rateLimited: true };
      if (res.ok) show = await res.json();
    }

    if (!show && title) {
      const res = await fetchWithTimeout(
        `https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(title)}`
      );
      if (res.status === 429) return { rateLimited: true };
      if (res.ok) show = await res.json();
    }
  } catch {
    return null;
  }

  const result = show
    ? {
        tvmazeId: show.id ? `tvmaze_${show.id}` : null,
        canonicalTitle: show.name || title,
        coverUrl: sanitizeHttpUrl(show.image?.medium || show.image?.original, '') || null,
        episodeDuration: Number(show.averageRuntime || show.runtime) || null,
        isJapaneseAnimation: show.type === 'Animation' && show.language === 'Japanese',
      }
    : null;

  tvmazeImportCache.set(cacheKey, result);
  return result;
}

async function enrichSeriesWithTVMaze(entries, onStatus = () => {}) {
  const existingDict = await getAllBookmarks();
  const existingWithCover = new Set();

  for (const bm of Object.values(existingDict)) {
    if (bm.coverUrl) {
      existingWithCover.add(bm.id);
      const key = normalizeTitleKey(bm.title);
      if (key) existingWithCover.add(key);
    }
  }

  let fetchedCount = 0;

  for (let i = 0; i < entries.length; i++) {
    const item = entries[i];
    const normTitle = normalizeTitleKey(item.title);
    if (existingWithCover.has(item.id) || (normTitle && existingWithCover.has(normTitle))) {
      continue;
    }

    fetchedCount++;
    if (fetchedCount === 1 || fetchedCount % 5 === 0) {
      onStatus(`TVMaze covers (${i + 1} / ${entries.length})...`);
    }

    const meta = await lookupShowOnTVMaze(item.title, item.imdbId);
    if (meta?.rateLimited) {
      // Stoppe la recherche d'affiches si TVMaze limite temporairement, mais garde tout l'import
      break;
    }

    if (meta) {
      if (meta.coverUrl) item.coverUrl = meta.coverUrl;
      if (!item.episodeDuration && meta.episodeDuration) {
        item.episodeDuration = meta.episodeDuration;
      }
      if (meta.canonicalTitle && meta.canonicalTitle !== item.title) {
        item.aliases = [...(item.aliases || []), meta.canonicalTitle];
      }
      if (meta.isJapaneseAnimation) {
        item.type = 'anime';
      }
    }

    await new Promise((r) => setTimeout(r, 260));
  }

  return entries;
}

// =========================================================
// 4. IMPORT IMDb (fichier CSV : Your Ratings ou Watchlist)
// =========================================================
function parseCsvRows(rawText) {
  const text = String(rawText || '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field.trim());
      rows.push(row);
      row = [];
      field = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field.trim());
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    rows.push(row);
  }

  return rows.filter((r) => r.some((cell) => cell !== ''));
}

export async function parseImdbCsvFile(
  file,
  { statuses = DEFAULT_STATUSES } = {},
  onStatus = () => {}
) {
  if (!file) throw new Error('Please select an IMDb .csv export file.');

  const activeStatuses = { ...DEFAULT_STATUSES, ...statuses };
  const csvText = await file.text();
  const rows = parseCsvRows(csvText);

  if (rows.length < 2) {
    throw new Error('Empty or invalid IMDb CSV file.');
  }

  const headers = rows[0].map((h) => h.toLowerCase().trim());
  const col = (name) => headers.indexOf(name);

  const idxConst = col('const');
  const idxRating = col('your rating');
  const idxTitle = col('title');
  const idxOrigTitle = col('original title');
  const idxUrl = col('url');
  const idxType = col('title type');
  const idxRuntime = col('runtime (mins)');

  if (idxTitle === -1) {
    throw new Error('Unrecognized IMDb CSV format (missing "Title" column).');
  }

  const entries = [];

  const seriesEntries = [];

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const rawType = (r[idxType] || '').toLowerCase().replace(/\s+/g, '');

    const isMovie = ['movie', 'tvmovie', 'video'].includes(rawType);
    const isSeries = !rawType || ['tvseries', 'tvminiseries'].includes(rawType);
    if (!isMovie && !isSeries) {
      continue;
    }

    const title = (r[idxTitle] || r[idxOrigTitle] || '').trim();
    if (!title) continue;

    const rating = idxRating >= 0 ? normalizeRating(r[idxRating]) : null;
    // Dans un export Watchlist IMDb, "Your Rating" est vide -> traité comme "Plan to Watch"
    if (rating === null && !activeStatuses.planning) {
      continue;
    }

    const rawImdbId = idxConst >= 0 ? (r[idxConst] || '').trim() : '';
    const imdbId = /^tt\d+$/i.test(rawImdbId) ? rawImdbId : '';
    const origTitle = idxOrigTitle >= 0 ? (r[idxOrigTitle] || '').trim() : '';
    const runtime = idxRuntime >= 0 ? Number(r[idxRuntime]) : 0;
    const rawUrl = idxUrl >= 0 ? (r[idxUrl] || '').trim() : '';
    const validRuntime = Number.isFinite(runtime) && runtime > 0 ? Math.round(runtime) : null;
    const safeUrl = sanitizeHttpUrl(
      rawUrl,
      imdbId ? `https://www.imdb.com/title/${imdbId}/` : 'https://www.imdb.com'
    );

    const entry = {
      id: imdbId ? `imdb_${imdbId}` : undefined,
      imdbId,
      title,
      chapter: isMovie ? (rating === null ? 0 : 1) : 0,
      type: isMovie ? 'movie' : 'series',
      url: safeUrl,
      coverUrl: null,
      aliases: [title, origTitle].filter(Boolean),
      rating,
      review: '',
      episodeDuration: validRuntime,
      duration: isMovie && validRuntime ? validRuntime * 60 : 0,
      status: rating === null ? 'planning' : 'completed',
    };
    entries.push(entry);
    if (!isMovie) seriesEntries.push(entry);
  }

  if (seriesEntries.length > 0) {
    await enrichSeriesWithTVMaze(seriesEntries, onStatus);
  }

  return entries;
}

async function fetchTraktEndpoint(path, clientId, accessToken = null) {
  const headers = {
    'Content-Type': 'application/json',
    'trakt-api-version': '2',
    'trakt-api-key': clientId,
  };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const res = await fetchWithTimeout(`${TRAKT_API}${path}`, { headers });

  if (res.status === 401 || res.status === 403) {
    throw new Error('Invalid Trakt Client ID or private Trakt profile.');
  }
  if (res.status === 404) {
    throw new Error('Trakt user not found.');
  }
  if (!res.ok) {
    throw new Error(`Trakt API error (HTTP ${res.status}).`);
  }
  return res.json();
}

async function fetchTraktEntriesCore({
  userSegment,
  clientId,
  accessToken = null,
  statuses = DEFAULT_STATUSES,
  onStatus = () => {},
}) {
  const activeStatuses = { ...DEFAULT_STATUSES, ...statuses };

  onStatus('Trakt (watched shows)...');
  const watchedList = await fetchTraktEndpoint(
    `/users/${userSegment}/watched/shows?extended=full`,
    clientId,
    accessToken
  );

  onStatus('Trakt (ratings)...');
  const ratingsList = await fetchTraktEndpoint(
    `/users/${userSegment}/ratings/shows`,
    clientId,
    accessToken
  ).catch(() => []);

  const ratingByTraktId = new Map();
  for (const r of Array.isArray(ratingsList) ? ratingsList : []) {
    const tid = r?.show?.ids?.trakt;
    const score = normalizeRating(r?.rating);
    if (tid && score !== null) ratingByTraktId.set(tid, score);
  }

  const collected = new Map();

  for (const item of Array.isArray(watchedList) ? watchedList : []) {
    const show = item?.show;
    const tid = show?.ids?.trakt;
    if (!show || !tid) continue;

    let totalWatched = 0;
    let latestSeason = null;
    let latestEpisode = 0;

    if (Array.isArray(item.seasons)) {
      for (const s of item.seasons) {
        const sNum = Number(s.number);
        if (sNum <= 0) continue; // Ignore les spéciaux (Saison 0)
        const eps = Array.isArray(s.episodes) ? s.episodes : [];
        if (eps.length > 0) {
          totalWatched += eps.length;
          if (latestSeason === null || sNum > latestSeason) {
            latestSeason = sNum;
            latestEpisode = Math.max(...eps.map((e) => Number(e.number) || 0));
          }
        }
      }
    }
    if (totalWatched === 0) {
      totalWatched = Math.max(0, Number(item.plays) || 0);
      latestEpisode = totalWatched;
    }

    const aired = Number(show.aired_episodes) || 0;
    const statusKey = aired > 0 && totalWatched >= aired ? 'completed' : 'current';
    if (!activeStatuses[statusKey]) continue;

    const imdbId = show.ids?.imdb || '';
    const slug = show.ids?.slug || String(tid);
    const runtime = Number(show.runtime) || 0;

    collected.set(tid, {
      id: imdbId ? `imdb_${imdbId}` : `trakt_${tid}`,
      imdbId,
      traktId: tid,
      title: show.title || 'Untitled',
      chapter: latestEpisode,
      season: latestSeason,
      type: 'series',
      url: `https://trakt.tv/shows/${slug}`,
      coverUrl: null,
      aliases: [show.title].filter(Boolean),
      rating: ratingByTraktId.get(tid) ?? null,
      review: '',
      episodeDuration: runtime > 0 ? Math.round(runtime) : null,
      status: statusKey === 'completed' ? 'completed' : 'watching',
    });
  }

  for (const r of Array.isArray(ratingsList) ? ratingsList : []) {
    const show = r?.show;
    const tid = show?.ids?.trakt;
    if (!show || !tid || collected.has(tid)) continue;
    if (!activeStatuses.completed && !activeStatuses.current) continue;

    const imdbId = show.ids?.imdb || '';
    const slug = show.ids?.slug || String(tid);

    collected.set(tid, {
      id: imdbId ? `imdb_${imdbId}` : `trakt_${tid}`,
      imdbId,
      traktId: tid,
      title: show.title || 'Untitled',
      chapter: 0,
      season: null,
      type: 'series',
      url: `https://trakt.tv/shows/${slug}`,
      coverUrl: null,
      aliases: [show.title].filter(Boolean),
      rating: normalizeRating(r?.rating),
      review: '',
      episodeDuration: null,
      status: 'completed',
    });
  }

  if (activeStatuses.planning) {
    onStatus('Trakt (watchlist)...');
    const watchlist = await fetchTraktEndpoint(
      `/users/${userSegment}/watchlist/shows?extended=full`,
      clientId,
      accessToken
    ).catch(() => []);

    for (const item of Array.isArray(watchlist) ? watchlist : []) {
      const show = item?.show;
      const tid = show?.ids?.trakt;
      if (!show || !tid || collected.has(tid)) continue;

      const imdbId = show.ids?.imdb || '';
      const slug = show.ids?.slug || String(tid);
      const runtime = Number(show.runtime) || 0;

      collected.set(tid, {
        id: imdbId ? `imdb_${imdbId}` : `trakt_${tid}`,
        imdbId,
        traktId: tid,
        title: show.title || 'Untitled',
        chapter: 0,
        season: null,
        type: 'series',
        url: `https://trakt.tv/shows/${slug}`,
        coverUrl: null,
        aliases: [show.title].filter(Boolean),
        rating: ratingByTraktId.get(tid) ?? null,
        review: '',
        episodeDuration: runtime > 0 ? Math.round(runtime) : null,
        status: 'planning',
      });
    }
  }

  const entries = Array.from(collected.values());
  if (entries.length > 0) {
    await enrichSeriesWithTVMaze(entries, onStatus);
  }
  return entries;
}

export async function fetchTraktEntriesByUsername(
  username,
  clientIdInput,
  { statuses = DEFAULT_STATUSES } = {},
  onStatus = () => {}
) {
  const cleanUser = String(username || '').trim();
  if (!cleanUser) throw new Error('Please enter a Trakt username.');

  const clientId = String(clientIdInput || DEFAULT_TRAKT_CLIENT_ID || '').trim();
  if (!clientId) {
    throw new Error('Missing Trakt Client ID.');
  }

  return fetchTraktEntriesCore({
    userSegment: encodeURIComponent(cleanUser),
    clientId,
    statuses,
    onStatus,
  });
}

export async function fetchConnectedTraktEntries(
  { statuses = DEFAULT_STATUSES } = {},
  onStatus = () => {}
) {
  const token = await refreshTraktTokenIfNeeded();
  if (!token) throw new Error('Connecte-toi d’abord à Trakt.');

  return fetchTraktEntriesCore({
    userSegment: 'me',
    clientId: DEFAULT_TRAKT_CLIENT_ID,
    accessToken: token,
    statuses,
    onStatus,
  });
}


// =========================================================
// 4. FUSION INTELLIGENTE DANS LE STOCKAGE LOCAL
// =========================================================
export async function importEntriesIntoStorage(entries, onStatus = () => {}) {
  const existingDict = await getAllBookmarks();
  const nextBookmarks = { ...existingDict };
  const touchedIds = [];
  const byId = new Map();
  const byScopeAndTitle = new Map();

  const getScope = (type) => (VIDEO_TYPES.has(type) ? 'video' : 'reading');

  const indexBookmark = (bm) => {
    byId.set(bm.id, bm);
    const scope = getScope(bm.type);
    const keys = [bm.title, ...(bm.aliases || [])].map(normalizeTitleKey).filter(Boolean);
    for (const key of keys) {
      byScopeAndTitle.set(`${scope}:${key}`, bm);
    }
  };

  Object.values(nextBookmarks).forEach(indexBookmark);

  let added = 0;
  let updated = 0;
  let skipped = 0;

  for (let i = 0; i < entries.length; i++) {
    const item = entries[i];
    if (i % 15 === 0) {
      onStatus(`${i + 1} / ${entries.length}...`);
    }

    const scope = getScope(item.type);
    let existing = (item.id && byId.get(item.id)) || null;

    if (!existing) {
      const candidateKeys = [item.title, ...(item.aliases || [])]
        .map(normalizeTitleKey)
        .filter(Boolean);
      for (const key of candidateKeys) {
        const match = byScopeAndTitle.get(`${scope}:${key}`);
        if (match) {
          existing = match;
          break;
        }
      }
    }

    try {
      const keepExistingUrl = Boolean(existing?.url && !TRACKER_URL_RE.test(existing.url));
      const mergedRating =
        existing?.rating !== null && existing?.rating !== undefined ? existing.rating : item.rating;
      const mergedReview = existing?.review || item.review || '';

      let mergedSeason = existing?.season ?? item.season ?? null;
      let mergedChapter = Math.max(Number(existing?.chapter) || 0, Number(item.chapter) || 0);
      if (item.type === 'series' && item.season != null && existing?.season != null) {
        if (Number(item.season) > Number(existing.season)) {
          mergedSeason = Number(item.season);
          mergedChapter = Number(item.chapter) || 0;
        } else if (Number(item.season) < Number(existing.season)) {
          mergedSeason = Number(existing.season);
          mergedChapter = Number(existing.chapter) || 0;
        }
      }

      const mergedStatus =
        existing?.status === 'completed' && item.status && item.status !== 'completed'
          ? existing.status
          : mergedChapter > 0 && item.status === 'planning' && existing?.status && existing.status !== 'planning'
            ? existing.status
            : (item.status ?? existing?.status ?? null);

      const payload = {
        ...(existing?.anilistId || item.anilistId ? { anilistId: existing?.anilistId || item.anilistId } : {}),
        ...(existing?.malId || item.malId ? { malId: existing?.malId || item.malId } : {}),
        ...(existing?.traktId || item.traktId ? { traktId: existing?.traktId || item.traktId } : {}),
        id: existing ? existing.id : item.id,
        title: existing ? existing.title : item.title,
        chapter: mergedChapter,
        type: existing ? existing.type : item.type,
        url: keepExistingUrl ? existing.url : item.url,
        coverUrl: existing?.coverUrl || item.coverUrl || null,
        aliases: [...(existing?.aliases || []), item.title, ...(item.aliases || [])],
        rating: mergedRating,
        review: mergedReview,
        season: mergedSeason,
        episodeDuration: existing?.episodeDuration || item.episodeDuration || null,
        status: mergedStatus,
      };

      const saved = prepareBookmark(payload, existing);
      nextBookmarks[saved.id] = saved;
      touchedIds.push(saved.id);

      indexBookmark(saved);
      if (existing) updated++;
      else added++;
    } catch {
      skipped++;
    }
  }

  if (touchedIds.length > 0) {
    await saveBookmarksMap(nextBookmarks, touchedIds);
  }

  return { added, updated, skipped, total: entries.length };
}