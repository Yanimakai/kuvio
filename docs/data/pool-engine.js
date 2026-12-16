// Kuvio Daily — Massive Dynamic Pool Engine (750+ Anime, 500+ Manga/Manhwa, 500+ TV & Movies)
// + Deterministic Daily 70-Work Shuffler + Multi-Tracker Personal Library Importers
import { DAILY_CATALOG } from './daily-catalog.js?v=3';

const TRAKT_CLIENT_ID = 'Za8A-9mIGjK3P-qAAhim4LxBQ73CZQqyu91TzBx5I1Q';
const POOL_CACHE_PREFIX = 'kuvio_master_pool_v1_';
const POOL_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const PERSONAL_META_KEY = 'kuvio_personal_meta_v1';
const PERSONAL_ITEMS_KEY = 'kuvio_personal_items_v1';

const TAG_EMOJI_MAP = [
  [/time|loop|rewind/i, '⏳'], [/mecha|robot|cyber/i, '🤖'], [/space|alien|galaxy/i, '🚀'],
  [/magic|witch|wizard|sorcer/i, '🪄'], [/vampire|blood|gore/i, '🩸'], [/demon|devil|hell/i, '👹'],
  [/ghost|spirit|youkai|supernatural/i, '👻'], [/sword|samurai|katana|martial/i, '⚔️'],
  [/school|student|club/i, '🏫'], [/music|band|idol|sing/i, '🎵'], [/sport|ball|box|cycl|volleyball|soccer/i, '🏅'],
  [/food|cook|gourmet/i, '🍳'], [/revenge|assassin|hitman|crime|mafia/i, '🗡️'],
  [/detective|mystery|conspiracy/i, '🔍'], [/horror|survival|zombie/i, '👁️'],
  [/isekai|reincarnation|dungeon|level/i, '🌀'], [/dragon|monster/i, '🐉'],
  [/pirate|sea|ocean|island/i, '⛵'], [/war|military|politics/i, '🏛️'],
  [/romance|love/i, '💘'], [/comedy|parody/i, '😂'], [/psychological|philosophy/i, '🧠'],
  [/historical|medieval/i, '🏯'], [/game|gambl|card|chess/i, '♟️'], [/cat|dog|animal/i, '🐾'], [/work|office/i, '💼']
];

const GENRE_EMOJI_FALLBACK = {
  Action: '⚡', Adventure: '🧭', Comedy: '🎭', Drama: '🎬', Fantasy: '✨',
  Horror: '🕯️', Mystery: '🔍', Psychological: '🧠', Romance: '💌', Crime: '🚔',
  'Sci-Fi': '🛰️', 'Science-Fiction': '🛰️', 'Slice of Life': '☕', Sports: '🏆',
  Supernatural: '🌙', Thriller: '⚠️', Mecha: '🤖', Music: '🎵', War: '🎖️', Historical: '🏯'
};

export function synthesizeEmojis(genres = [], tags = []) {
  const picked = [];
  const add = (e) => {
    if (e && !picked.includes(e) && picked.length < 4) picked.push(e);
  };
  for (const tag of tags) {
    for (const [rx, em] of TAG_EMOJI_MAP) {
      if (rx.test(tag)) {
        add(em);
        break;
      }
    }
  }
  for (const g of genres) add(GENRE_EMOJI_FALLBACK[g]);
  for (const d of ['✨', '📖', '🎬', '🔥']) add(d);
  return picked.join('');
}

// Seeded PRNG (Mulberry32) for identical worldwide daily 70-title shuffles
function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildDailySubset(fullPool, packKey, dateKey, size = 70) {
  if (!Array.isArray(fullPool) || fullPool.length <= size) return fullPool || [];
  // Sort deterministically by id first so cache ordering never changes today's 70-title deck
  const sorted = [...fullPool].sort((a, b) => String(a.id).localeCompare(String(b.id)));
  const rng = mulberry32(hashSeed(`kuvio:deck70:${packKey}:${dateKey}`));
  for (let i = sorted.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [sorted[i], sorted[j]] = [sorted[j], sorted[i]];
  }
  return sorted.slice(0, size);
}

// --- In-Memory Master Pools (initialized with curated base, expanded up to 750/500/540) ---
const masterPools = {
  anime: [...DAILY_CATALOG.anime],
  manga: [...DAILY_CATALOG.manga],
  screen: [...DAILY_CATALOG.screen]
};

const poolStatus = {
  anime: { loading: false, full: false, target: 750 },
  manga: { loading: false, full: false, target: 500 },
  screen: { loading: false, full: false, target: 540 }
};

function mergeIntoMaster(packKey, incoming) {
  const existing = masterPools[packKey];
  const byAniId = new Set(existing.filter((x) => x.anilistId).map((x) => x.anilistId));
  const byTvId = new Set(existing.filter((x) => x.tvmazeId).map((x) => x.tvmazeId));
  const byTitle = new Set(existing.map((x) => x.title.toLowerCase()));

  for (const item of incoming) {
    if (item.anilistId && byAniId.has(item.anilistId)) {
      // Hydrate coverUrl onto curated entry if missing
      const cur = existing.find((x) => x.anilistId === item.anilistId);
      if (cur && !cur.coverUrl && item.coverUrl) cur.coverUrl = item.coverUrl;
      continue;
    }
    if (item.tvmazeId && byTvId.has(item.tvmazeId)) {
      const cur = existing.find((x) => x.tvmazeId === item.tvmazeId);
      if (cur && !cur.coverUrl && item.coverUrl) cur.coverUrl = item.coverUrl;
      continue;
    }
    if (byTitle.has(item.title.toLowerCase())) continue;

    existing.push(item);
    if (item.anilistId) byAniId.add(item.anilistId);
    if (item.tvmazeId) byTvId.add(item.tvmazeId);
    byTitle.add(item.title.toLowerCase());
  }
}

function loadCachedPool(packKey) {
  try {
    const raw = localStorage.getItem(POOL_CACHE_PREFIX + packKey);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    if (!parsed || Date.now() - (parsed.savedAt || 0) > POOL_TTL_MS) return false;
    if (!Array.isArray(parsed.items) || parsed.items.length < 150) return false;
    mergeIntoMaster(packKey, parsed.items);
    poolStatus[packKey].full = true;
    return true;
  } catch {
    return false;
  }
}

function saveCachedPool(packKey) {
  try {
    // Store compact objects to stay well under localStorage quota
    const compact = masterPools[packKey].map((m) => ({
      id: m.id,
      title: m.title,
      aliases: (m.aliases || []).slice(0, 2),
      anilistId: m.anilistId || undefined,
      tvmazeId: m.tvmazeId || undefined,
      year: m.year,
      format: m.format,
      length: m.length,
      creator: m.creator,
      score: m.score,
      members: m.members,
      genres: (m.genres || []).slice(0, 3),
      color: m.color,
      coverUrl: m.coverUrl || '',
      emojis: m.emojis,
      clue: m.clue
    }));
    localStorage.setItem(POOL_CACHE_PREFIX + packKey, JSON.stringify({ savedAt: Date.now(), items: compact }));
  } catch {
    // Quota full — memory pool still works cleanly
  }
}

// Load any cached 750/500/540 pools synchronously at startup
loadCachedPool('anime');
loadCachedPool('manga');
loadCachedPool('screen');

export function getMasterPool(packKey) {
  if (packKey === 'all') {
    return [...masterPools.anime, ...masterPools.manga, ...masterPools.screen];
  }
  return masterPools[packKey] || masterPools.anime;
}

export function getPoolStatus(packKey) {
  if (packKey === 'all') {
    const loading = poolStatus.anime.loading || poolStatus.manga.loading || poolStatus.screen.loading;
    return { loading, full: poolStatus.anime.full && poolStatus.manga.full && poolStatus.screen.full, count: getMasterPool('all').length };
  }
  const st = poolStatus[packKey] || { loading: false, full: true, target: 100 };
  return { ...st, count: (masterPools[packKey] || []).length };
}

function mapAniListMedia(m, mediaType) {
  const title = m.title?.english || m.title?.romaji;
  if (!title) return null;
  const year = m.seasonYear || m.startDate?.year || 2015;
  const length = mediaType === 'ANIME' ? (m.episodes || 12) : (m.chapters || 50);
  const format = mediaType === 'MANGA'
    ? (m.countryOfOrigin === 'KR' ? 'South Korea' : m.countryOfOrigin === 'CN' ? 'China' : 'Japan')
    : (m.format || 'TV');
  const creator = mediaType === 'ANIME'
    ? (m.studios?.nodes?.[0]?.name || 'Unknown')
    : (m.staff?.nodes?.[0]?.name?.full || 'Unknown');
  const score = m.averageScore ? Number((m.averageScore / 10).toFixed(1)) : 7.5;
  const genres = (m.genres || []).slice(0, 3);
  const cleanTags = (m.tags || [])
    .filter((tg) => !tg.isMediaSpoiler && !tg.isGeneralSpoiler && tg.rank >= 60)
    .slice(0, 3)
    .map((tg) => tg.name);

  const aliases = [];
  if (m.title?.romaji && m.title.romaji !== title) aliases.push(m.title.romaji);
  const themeText = cleanTags.length ? cleanTags.join(' · ') : genres.join(' · ');

  return {
    id: `${mediaType === 'ANIME' ? 'an' : 'mg'}_${m.id}`,
    anilistId: m.id,
    title,
    aliases,
    year,
    format,
    length,
    creator,
    score,
    members: m.popularity || 15000,
    genres: genres.length ? genres : ['Drama'],
    color: m.coverImage?.color || '#1e293b',
    coverUrl: m.coverImage?.large || m.coverImage?.medium || '',
    emojis: synthesizeEmojis(genres, cleanTags),
    clue: {
      fr: `Thèmes : ${themeText} (années ${Math.floor(year / 10) * 10}).`,
      en: `Themes: ${themeText} (${Math.floor(year / 10) * 10}s).`
    }
  };
}

async function fetchAniListPage(page, mediaType) {
  const query = `
    query ($page: Int, $type: MediaType) {
      Page(page: $page, perPage: 50) {
        media(type: $type, sort: POPULARITY_DESC, isAdult: false) {
          id
          title { romaji english }
          format
          countryOfOrigin
          episodes
          chapters
          seasonYear
          startDate { year }
          averageScore
          popularity
          genres
          coverImage { large medium color }
          studios(isMain: true) { nodes { name } }
          staff(perPage: 1, sort: RELEVANCE) { nodes { name { full } } }
          tags { name rank isMediaSpoiler isGeneralSpoiler }
        }
      }
    }
  `;
  const res = await fetch('https://graphql.anilist.co', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ query, variables: { page, type: mediaType } })
  });
  if (!res.ok) return [];
  const json = await res.json();
  return (json?.data?.Page?.media || []).map((m) => mapAniListMedia(m, mediaType)).filter(Boolean);
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export async function ensureMasterPool(packKey, onProgress) {
  if (packKey === 'personal') return;
  if (packKey === 'all') {
    await Promise.all([
      ensureMasterPool('anime', onProgress),
      ensureMasterPool('manga', onProgress),
      ensureMasterPool('screen', onProgress)
    ]);
    return;
  }

  const st = poolStatus[packKey];
  if (!st || st.full || st.loading) return;
  st.loading = true;
  if (onProgress) onProgress();

  try {
    if (packKey === 'anime' || packKey === 'manga') {
      const mediaType = packKey === 'anime' ? 'ANIME' : 'MANGA';
      const totalPages = packKey === 'anime' ? 15 : 10; // 750 Anime / 500 Manga & Manhwa
      for (let p = 1; p <= totalPages; p += 3) {
        const batch = [];
        for (let k = p; k < p + 3 && k <= totalPages; k++) {
          batch.push(fetchAniListPage(k, mediaType).catch(() => []));
        }
        const results = await Promise.all(batch);
        results.forEach((items) => mergeIntoMaster(packKey, items));
        if (onProgress) onProgress();
        if (p + 3 <= totalPages) await wait(550);
      }
      st.full = masterPools[packKey].length >= 200;
      if (st.full) saveCachedPool(packKey);
    } else if (packKey === 'screen') {
      // TVMaze pages 0 & 1 => 500 top TV series (CORS *, zero API key!)
      const pages = await Promise.allSettled([
        fetch('https://api.tvmaze.com/shows?page=0').then((r) => (r.ok ? r.json() : [])),
        fetch('https://api.tvmaze.com/shows?page=1').then((r) => (r.ok ? r.json() : []))
      ]);
      const mapped = [];
      pages.forEach((res) => {
        if (res.status !== 'fulfilled' || !Array.isArray(res.value)) return;
        for (const s of res.value) {
          if (!s?.name || !s.image?.medium) continue;
          const year = s.premiered ? Number(s.premiered.slice(0, 4)) || 2015 : 2015;
          const genres = (s.genres || []).slice(0, 3);
          const score = s.rating?.average ? Number(s.rating.average.toFixed(1)) : 7.5;
          const weight = Number(s.weight) || 70;
          const members = Math.round(25000 + Math.pow(weight / 100, 3) * 850000);
          const creator = s.network?.name || s.webChannel?.name || 'TV';
          const runtime = Number(s.averageRuntime || s.runtime || 45);
          mapped.push({
            id: `tv_${s.id}`,
            tvmazeId: s.id,
            title: s.name,
            aliases: [],
            year,
            format: 'Series',
            length: runtime,
            creator,
            score,
            members,
            genres: genres.length ? genres : ['Drama'],
            color: '#1e293b',
            coverUrl: s.image.medium || s.image.original || '',
            emojis: synthesizeEmojis(genres, []),
            clue: {
              fr: `Diffusé sur ${creator} · ${genres.join(' · ') || 'Série'} (${Math.floor(year / 10) * 10}s).`,
              en: `Aired on ${creator} · ${genres.join(' · ') || 'Series'} (${Math.floor(year / 10) * 10}s).`
            }
          });
        }
      });
      mergeIntoMaster('screen', mapped);
      st.full = masterPools.screen.length >= 200;
      if (st.full) saveCachedPool('screen');
    }
  } finally {
    st.loading = false;
    if (onProgress) onProgress();
  }
}

// --- MULTI-TRACKER PERSONAL LIBRARY IMPORTERS (AniList, Trakt, MAL XML, IMDb CSV, Kuvio JSON) ---

export function getSavedPersonalLibrary() {
  try {
    const meta = JSON.parse(localStorage.getItem(PERSONAL_META_KEY) || 'null');
    const items = JSON.parse(localStorage.getItem(PERSONAL_ITEMS_KEY) || '[]');
    if (meta && Array.isArray(items) && items.length >= 4) return { meta, items };
  } catch {}
  return null;
}

export function savePersonalLibrary(meta, items) {
  try {
    localStorage.setItem(PERSONAL_META_KEY, JSON.stringify(meta));
    localStorage.setItem(PERSONAL_ITEMS_KEY, JSON.stringify(items));
  } catch {}
}

export function clearPersonalLibrary() {
  try {
    localStorage.removeItem(PERSONAL_META_KEY);
    localStorage.removeItem(PERSONAL_ITEMS_KEY);
  } catch {}
}

// 1. AniList Public Username
export async function importFromAniList(username, mediaType = 'ANIME') {
  const cleanName = String(username || '').trim();
  if (!cleanName) throw new Error('USERNAME_REQUIRED');

  const query = `
    query ($userName: String, $type: MediaType) {
      MediaListCollection(userName: $userName, type: $type, status_in: [COMPLETED, CURRENT, REPEATING, PAUSED]) {
        user { name }
        lists {
          entries {
            media {
              id
              title { romaji english }
              synonyms
              format
              countryOfOrigin
              episodes
              chapters
              seasonYear
              startDate { year }
              averageScore
              popularity
              genres
              coverImage { large medium color }
              studios(isMain: true) { nodes { name } }
              staff(perPage: 1, sort: RELEVANCE) { nodes { name { full } } }
              tags { name rank isMediaSpoiler isGeneralSpoiler }
            }
          }
        }
      }
    }
  `;

  const res = await fetch('https://graphql.anilist.co', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ query, variables: { userName: cleanName, type: mediaType } })
  });
  if (!res.ok) throw new Error('API_ERROR');
  const json = await res.json();
  if (json.errors?.length) throw new Error('USER_NOT_FOUND');

  const realUser = json?.data?.MediaListCollection?.user?.name || cleanName;
  const seen = new Set();
  const items = [];
  for (const list of json?.data?.MediaListCollection?.lists || []) {
    for (const entry of list.entries || []) {
      const m = entry.media;
      if (!m || seen.has(m.id)) continue;
      seen.add(m.id);
      const mapped = mapAniListMedia(m, mediaType);
      if (mapped) {
        if (Array.isArray(m.synonyms)) mapped.aliases.push(...m.synonyms.slice(0, 3));
        items.push(mapped);
      }
    }
  }
  if (items.length < 4) throw new Error('TOO_FEW_ITEMS');

  const meta = { source: 'AniList', label: `@${realUser}`, mediaType, count: items.length };
  savePersonalLibrary(meta, items);
  return { meta, items };
}

// 2. Trakt.tv Public Username (Shows or Movies)
export async function importFromTrakt(username, traktType = 'shows') {
  const cleanName = String(username || '').trim();
  if (!cleanName) throw new Error('USERNAME_REQUIRED');

  const endpoint = `https://api.trakt.tv/users/${encodeURIComponent(cleanName)}/watched/${traktType}?extended=full`;
  const res = await fetch(endpoint, {
    headers: {
      'Content-Type': 'application/json',
      'trakt-api-version': '2',
      'trakt-api-key': TRAKT_CLIENT_ID
    }
  });
  if (res.status === 404 || res.status === 401 || res.status === 403) throw new Error('USER_NOT_FOUND');
  if (!res.ok) throw new Error('API_ERROR');

  const list = await res.json();
  if (!Array.isArray(list) || list.length < 4) throw new Error('TOO_FEW_ITEMS');

  const isShows = traktType === 'shows';
  const items = [];
  for (const entry of list.slice(0, 220)) {
    const obj = isShows ? entry.show : entry.movie;
    if (!obj?.title) continue;
    const year = obj.year || 2015;
    const genres = (obj.genres || []).slice(0, 3).map((g) => g.charAt(0).toUpperCase() + g.slice(1));
    const score = obj.rating ? Number(obj.rating.toFixed(1)) : 7.5;
    const members = Math.max(1000, (obj.votes || 500) * 18);
    const creator = isShows ? (obj.network || 'TV') : (obj.certification || 'Movie');
    const length = isShows ? (obj.aired_episodes || 12) : (obj.runtime || 115);

    items.push({
      id: `trakt_${traktType}_${obj.ids?.trakt || items.length}`,
      imdbId: obj.ids?.imdb || '',
      title: obj.title,
      aliases: [],
      year,
      format: isShows ? 'Series' : 'Movie',
      length,
      creator,
      score,
      members,
      genres: genres.length ? genres : ['Drama'],
      color: '#1e293b',
      coverUrl: '',
      emojis: synthesizeEmojis(genres, []),
      clue: {
        fr: `${isShows ? 'Série' : 'Film'} (${year}) · ${genres.join(' · ') || 'Trakt'}.`,
        en: `${isShows ? 'Series' : 'Movie'} (${year}) · ${genres.join(' · ') || 'Trakt'}.`
      }
    });
  }

  // Hydrate posters for top Trakt shows via TVMaze lookup by IMDb ID (best-effort)
  if (isShows) {
    await Promise.allSettled(
      items.slice(0, 35).map(async (it) => {
        if (!it.imdbId) return;
        const r = await fetch(`https://api.tvmaze.com/lookup/shows?imdb=${encodeURIComponent(it.imdbId)}`);
        if (!r.ok) return;
        const d = await r.json();
        if (d?.image?.medium) it.coverUrl = d.image.medium;
      })
    );
  }

  const meta = { source: 'Trakt', label: `@${cleanName}`, mediaType: isShows ? 'SERIES' : 'MOVIES', count: items.length };
  savePersonalLibrary(meta, items);
  return { meta, items };
}

// 3. MyAnimeList XML File Import (enriched via AniList idMal_in!)
export async function importFromMalXml(xmlText) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'text/xml');
  const animeNodes = Array.from(doc.querySelectorAll('anime'));
  const mangaNodes = Array.from(doc.querySelectorAll('manga'));
  const isManga = mangaNodes.length > animeNodes.length;
  const nodes = isManga ? mangaNodes : animeNodes;
  if (nodes.length < 4) throw new Error('TOO_FEW_ITEMS');

  const mediaType = isManga ? 'MANGA' : 'ANIME';
  const rawEntries = [];
  for (const node of nodes) {
    const status = (node.querySelector('my_status')?.textContent || '').toLowerCase();
    if (status.includes('plan')) continue;
    const malId = Number(node.querySelector(isManga ? 'manga_mangadb_id' : 'series_animedb_id')?.textContent || 0);
    const title = (node.querySelector(isManga ? 'manga_title' : 'series_title')?.textContent || '').trim();
    const length = Number(node.querySelector(isManga ? 'manga_chapters' : 'series_episodes')?.textContent || 12);
    const score = Number(node.querySelector('my_score')?.textContent || 0);
    if (title) rawEntries.push({ malId, title, length, score });
  }
  if (rawEntries.length < 4) throw new Error('TOO_FEW_ITEMS');

  // Enrich with AniList metadata in batches of 45 via idMal_in
  const enrichedMap = new Map();
  const malIds = rawEntries.map((r) => r.malId).filter(Boolean).slice(0, 225);
  const query = `
    query ($ids: [Int], $type: MediaType) {
      Page(perPage: 50) {
        media(idMal_in: $ids, type: $type) {
          id idMal
          title { romaji english }
          format countryOfOrigin episodes chapters seasonYear startDate { year }
          averageScore popularity genres
          coverImage { large medium color }
          studios(isMain: true) { nodes { name } }
          staff(perPage: 1, sort: RELEVANCE) { nodes { name { full } } }
          tags { name rank isMediaSpoiler isGeneralSpoiler }
        }
      }
    }
  `;
  for (let i = 0; i < malIds.length; i += 45) {
    const chunk = malIds.slice(i, i + 45);
    try {
      const r = await fetch('https://graphql.anilist.co', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ query, variables: { ids: chunk, type: mediaType } })
      });
      if (r.ok) {
        const j = await r.json();
        for (const m of j?.data?.Page?.media || []) {
          const mapped = mapAniListMedia(m, mediaType);
          if (mapped && m.idMal) enrichedMap.set(m.idMal, mapped);
        }
      }
    } catch {}
  }

  const items = rawEntries.slice(0, 250).map((r, idx) => {
    if (r.malId && enrichedMap.has(r.malId)) return enrichedMap.get(r.malId);
    return {
      id: `mal_${r.malId || idx}`,
      title: r.title,
      aliases: [],
      year: 2015,
      format: isManga ? 'Japan' : 'TV',
      length: r.length || 12,
      creator: 'MAL',
      score: r.score || 7.5,
      members: 50000,
      genres: ['Action', 'Drama'],
      color: '#1e3a8a',
      coverUrl: '',
      emojis: '✨📖🎬🔥',
      clue: { fr: `Issu de ton export MyAnimeList.`, en: `Imported from your MyAnimeList export.` }
    };
  });

  const meta = { source: 'MAL XML', label: `${items.length} ${isManga ? 'mangas' : 'animés'}`, mediaType, count: items.length };
  savePersonalLibrary(meta, items);
  return { meta, items };
}

// 4. IMDb CSV Import
function parseCsvRow(line) {
  const out = [];
  let cur = '';
  let inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQ && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQ = !inQ;
      }
    } else if (ch === ',' && !inQ) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

export async function importFromImdbCsv(csvText) {
  const lines = String(csvText || '').split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 5) throw new Error('TOO_FEW_ITEMS');
  const headers = parseCsvRow(lines[0]).map((h) => h.toLowerCase());
  const idxTitle = headers.findIndex((h) => h === 'title');
  const idxYear = headers.findIndex((h) => h === 'year');
  const idxRating = headers.findIndex((h) => h.includes('imdb rating'));
  const idxVotes = headers.findIndex((h) => h.includes('num votes'));
  const idxGenres = headers.findIndex((h) => h === 'genres');
  const idxRuntime = headers.findIndex((h) => h.includes('runtime'));
  const idxType = headers.findIndex((h) => h.includes('title type'));
  const idxDir = headers.findIndex((h) => h.includes('director'));

  if (idxTitle < 0) throw new Error('INVALID_FILE');
  const items = [];
  for (let i = 1; i < lines.length && items.length < 250; i++) {
    const row = parseCsvRow(lines[i]);
    const title = row[idxTitle];
    if (!title) continue;
    const year = Number(row[idxYear]) || 2015;
    const score = Number(row[idxRating]) || 7.5;
    const members = Number(row[idxVotes]) || 50000;
    const genres = (row[idxGenres] || 'Drama').split(',').map((g) => g.trim()).filter(Boolean).slice(0, 3);
    const length = Number(row[idxRuntime]) || 110;
    const typeRaw = (row[idxType] || 'movie').toLowerCase();
    const format = typeRaw.includes('series') || typeRaw.includes('tv') ? 'Series' : 'Movie';
    const creator = (row[idxDir] || '').split(',')[0]?.trim() || 'IMDb';
    items.push({
      id: `imdb_${i}_${title.slice(0, 8)}`,
      title,
      aliases: [],
      year,
      format,
      length,
      creator,
      score,
      members,
      genres: genres.length ? genres : ['Drama'],
      color: '#1e293b',
      coverUrl: '',
      emojis: synthesizeEmojis(genres, []),
      clue: {
        fr: `${format === 'Series' ? 'Série' : 'Film'} (${Math.floor(year / 10) * 10}s) · ${genres.join(' · ')}.`,
        en: `${format} (${Math.floor(year / 10) * 10}s) · ${genres.join(' · ')}.`
      }
    });
  }
  if (items.length < 4) throw new Error('TOO_FEW_ITEMS');

  const meta = { source: 'IMDb CSV', label: `${items.length} titres`, mediaType: 'SCREEN', count: items.length };
  savePersonalLibrary(meta, items);
  return { meta, items };
}

// 5. Kuvio Extension JSON Backup Import
export async function importFromKuvioJson(jsonText) {
  let parsed;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('INVALID_FILE');
  }
  const rawList = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed?.bookmarks)
      ? parsed.bookmarks
      : Object.values(parsed?.bookmarks || {});

  const valid = rawList.filter((b) => b && b.title).slice(0, 250);
  if (valid.length < 4) throw new Error('TOO_FEW_ITEMS');

  const items = valid.map((b, idx) => {
    const cat = String(b.category || 'manga').toLowerCase();
    const format = cat === 'anime' ? 'TV' : cat === 'series' ? 'Series' : cat === 'movie' ? 'Movie' : cat === 'manhwa' ? 'South Korea' : 'Japan';
    const score = Number(b.rating) || 8.0;
    const length = Number(b.chapter || b.episode) || 24;
    const year = b.year || new Date(b.updatedAt || Date.now()).getFullYear();
    return {
      id: `kuvio_${idx}_${String(b.id || b.title).slice(0, 12)}`,
      title: b.title,
      aliases: [],
      year,
      format,
      length,
      creator: b.site || 'Kuvio',
      score,
      members: 80000,
      genres: [cat.charAt(0).toUpperCase() + cat.slice(1)],
      color: '#1e293b',
      coverUrl: b.cover || b.coverUrl || '',
      emojis: synthesizeEmojis([cat], []),
      clue: {
        fr: `Dans ta bibliothèque Kuvio (${format} · progression ${length}).`,
        en: `From your Kuvio library (${format} · progress ${length}).`
      }
    };
  });

  const meta = { source: 'Kuvio Backup', label: `${items.length} œuvres`, mediaType: 'MIX', count: items.length };
  savePersonalLibrary(meta, items);
  return { meta, items };
}
