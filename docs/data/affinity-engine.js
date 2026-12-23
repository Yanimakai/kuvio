// Kuvio Studio Web · Affinity Duel & Taste DNA Engine (Phase 4)
// Supports AniList username (Anime/Manga), MAL XML, IMDb CSV & Kuvio JSON backups.
// Computes exact Friend Compatibility %, Biggest Clashes, Perfect Agreements, Cross-Recs,
// Mainstream vs Underground index, Viewer Archetype & Top 3 Hot Takes.

const ANILIST_PROFILE_CACHE = new Map();
const FETCH_TIMEOUT_MS = 12000;

async function fetchWithTimeout(url, options = {}, timeoutMs = FETCH_TIMEOUT_MS) {
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    return await fetch(url, controller ? { ...options, signal: controller.signal } : options);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function normalizeWorkTitle(title) {
  return String(title || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function getBaseFranchiseKey(title) {
  const raw = String(title || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(':')[0]
    .replace(/\b(the\s+)?final\s+season\b.*$/i, '')
    .replace(/\bseason\s*\d+.*$/i, '')
    .replace(/\b\d+(st|nd|rd|th)\s+season.*$/i, '')
    .replace(/\bpart\s*\d+.*$/i, '')
    .replace(/\bcour\s*\d+.*$/i, '')
    .replace(/\b(movie|film|ova|ona|specials?|recap)\b.*$/i, '')
    .replace(/\b(ii|iii|iv|v|vi|2|3|4|5)\s*$/i, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  return raw.length >= 3 ? raw : normalizeWorkTitle(title);
}

function makeMatchKey(item) {
  if (item.anilistId) return `al:${item.anilistId}`;
  if (item.malId) return `mal:${item.malId}`;
  return `t:${normalizeWorkTitle(item.title)}`;
}

// Fetch complete rated + watched/read AniList profile with normalized 10-point scores
export async function fetchAniListProfile(username, mediaType = 'ANIME') {
  const cleanUser = String(username || '').trim();
  if (!cleanUser) throw new Error('USER_NOT_FOUND');
  const cacheKey = `${cleanUser.toLowerCase()}:${mediaType}`;
  if (ANILIST_PROFILE_CACHE.has(cacheKey)) return ANILIST_PROFILE_CACHE.get(cacheKey);

  const query = `query ($userName: String, $type: MediaType) {
    MediaListCollection(userName: $userName, type: $type) {
      user {
        id
        name
        avatar { large medium }
      }
      lists {
        status
        entries {
          status
          score(format: POINT_100)
          progress
          updatedAt
          completedAt { year month day }
          startedAt { year month day }
          media {
            id
            idMal
            type
            format
            episodes
            chapters
            duration
            seasonYear
            averageScore
            popularity
            genres
            title { english romaji }
            coverImage { extraLarge large color }
            studios(isMain: true) { nodes { name } }
          }
        }
      }
    }
  }`;

  const res = await fetchWithTimeout('https://graphql.anilist.co', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ query, variables: { userName: cleanUser, type: mediaType } })
  });

  if (res.status === 404) throw new Error('USER_NOT_FOUND');
  if (!res.ok) throw new Error('API_ERROR');
  const json = await res.json();
  if (json.errors && !json.data?.MediaListCollection) throw new Error('USER_NOT_FOUND');

  const coll = json?.data?.MediaListCollection;
  if (!coll) throw new Error('USER_NOT_FOUND');

  const byId = new Map();
  (coll.lists || []).forEach((list) => {
    (list.entries || []).forEach((e) => {
      const m = e.media;
      if (!m || !m.id) return;
      if (e.status === 'PLANNING') return; // Only watched/read/current/dropped/paused entries
      const userScore = e.score > 0 ? Number((e.score / 10).toFixed(1)) : 0;
      const commScore = m.averageScore > 0 ? Number((m.averageScore / 10).toFixed(1)) : 0;
      const existing = byId.get(m.id);
      if (existing && existing.userScore >= userScore) return;

      const prog = Number(e.progress) || (e.status === 'COMPLETED' ? (m.episodes || m.chapters || 12) : 0);
      const mins = mediaType === 'ANIME'
        ? prog * (m.duration || 24)
        : prog * 7;

      const compY = Number(e.completedAt?.year) || 0;
      const compM = Number(e.completedAt?.month) || 0;
      const updDate = e.updatedAt ? new Date(e.updatedAt * 1000) : null;
      const updY = updDate && !Number.isNaN(updDate.getTime()) ? updDate.getFullYear() : 0;
      const updM = updDate && !Number.isNaN(updDate.getTime()) ? updDate.getMonth() + 1 : 0;

      byId.set(m.id, {
        key: `al:${m.id}`,
        anilistId: m.id,
        malId: m.idMal || null,
        title: m.title?.english || m.title?.romaji || 'Unknown',
        romaji: m.title?.romaji || '',
        type: mediaType,
        format: m.format || (mediaType === 'ANIME' ? 'TV' : 'MANGA'),
        year: m.seasonYear || 0,
        status: e.status || 'COMPLETED',
        progress: prog,
        minutes: mins,
        userScore,
        commScore,
        popularity: m.popularity || 25000,
        genres: (m.genres || []).slice(0, 4),
        creator: m.studios?.nodes?.[0]?.name || '',
        coverUrl: m.coverImage?.extraLarge || m.coverImage?.large || '',
        color: m.coverImage?.color || '#1e293b',
        finishedYear: compY || updY || 0,
        finishedMonth: compY ? (compM || 1) : (updM || 0)
      });
    });
  });

  const items = [...byId.values()];
  if (items.length < 3) throw new Error('TOO_FEW_ITEMS');

  const profile = {
    source: 'AniList',
    name: coll.user?.name || cleanUser,
    avatar: coll.user?.avatar?.large || coll.user?.avatar?.medium || '',
    mediaType,
    items
  };
  ANILIST_PROFILE_CACHE.set(cacheKey, profile);
  return profile;
}

// Parse MyAnimeList XML export + batch enrich with AniList metadata (covers, genres, community score, popularity)
export async function parseMalXmlProfile(xmlText, fallbackName = 'MAL User') {
  const doc = new DOMParser().parseFromString(xmlText, 'text/xml');
  const userName = doc.querySelector('user_name')?.textContent?.trim() || fallbackName;
  const animeNodes = [...doc.querySelectorAll('anime')];
  const mangaNodes = [...doc.querySelectorAll('manga')];
  const isManga = mangaNodes.length > animeNodes.length;
  const nodes = isManga ? mangaNodes : animeNodes;
  if (!nodes.length) throw new Error('INVALID_FILE');

  const rawEntries = [];
  nodes.forEach((n) => {
    const status = (n.querySelector('my_status')?.textContent || '').trim();
    if (/plan to/i.test(status)) return;
    const malId = Number(n.querySelector(isManga ? 'manga_mangadb_id' : 'series_animedb_id')?.textContent) || 0;
    const title = (n.querySelector(isManga ? 'manga_title' : 'series_title')?.textContent || '').trim();
    const userScore = Number(n.querySelector('my_score')?.textContent) || 0;
    const progress = Number(n.querySelector(isManga ? 'my_read_chapters' : 'my_watched_episodes')?.textContent) || 0;
    const finishRaw = (n.querySelector('my_finish_date')?.textContent || '').trim();
    const fMatch = finishRaw.match(/^(\d{4})-(\d{2})/);
    const finishedYear = fMatch && Number(fMatch[1]) > 1990 ? Number(fMatch[1]) : 0;
    const finishedMonth = finishedYear && fMatch ? (Number(fMatch[2]) || 1) : 0;
    if (!title) return;
    rawEntries.push({ malId, title, userScore, progress, status, finishedYear, finishedMonth });
  });

  if (rawEntries.length < 3) throw new Error('TOO_FEW_ITEMS');

  // Enrich top 150 entries via AniList idMal_in (3 chunks of 50)
  const malIds = rawEntries.map((e) => e.malId).filter(Boolean).slice(0, 150);
  const alByMal = new Map();
  for (let i = 0; i < malIds.length; i += 50) {
    const chunk = malIds.slice(i, i + 50);
    try {
      const query = `query ($ids: [Int], $type: MediaType) {
        Page(perPage: 50) {
          media(idMal_in: $ids, type: $type) {
            id idMal format episodes chapters duration seasonYear averageScore popularity genres
            title { english romaji }
            coverImage { extraLarge large color }
            studios(isMain: true) { nodes { name } }
          }
        }
      }`;
      const res = await fetchWithTimeout('https://graphql.anilist.co', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ query, variables: { ids: chunk, type: isManga ? 'MANGA' : 'ANIME' } })
      });
      if (res.ok) {
        const json = await res.json();
        (json?.data?.Page?.media || []).forEach((m) => { if (m.idMal) alByMal.set(m.idMal, m); });
      }
    } catch {}
  }

  const items = rawEntries.map((e) => {
    const m = alByMal.get(e.malId);
    const prog = e.progress || (m?.episodes || m?.chapters || 12);
    return {
      key: m?.id ? `al:${m.id}` : e.malId ? `mal:${e.malId}` : `t:${normalizeWorkTitle(e.title)}`,
      anilistId: m?.id || null,
      malId: e.malId || null,
      title: m?.title?.english || m?.title?.romaji || e.title,
      romaji: m?.title?.romaji || '',
      type: isManga ? 'MANGA' : 'ANIME',
      format: m?.format || (isManga ? 'MANGA' : 'TV'),
      year: m?.seasonYear || 0,
      status: e.status,
      progress: prog,
      minutes: isManga ? prog * 7 : prog * (m?.duration || 24),
      userScore: e.userScore,
      commScore: m?.averageScore ? Number((m.averageScore / 10).toFixed(1)) : 0,
      popularity: m?.popularity || 35000,
      genres: (m?.genres || []).slice(0, 4),
      creator: m?.studios?.nodes?.[0]?.name || '',
      coverUrl: m?.coverImage?.extraLarge || m?.coverImage?.large || '',
      color: m?.coverImage?.color || '#1e293b',
      finishedYear: e.finishedYear || 0,
      finishedMonth: e.finishedMonth || 0
    };
  });

  return { source: 'MyAnimeList', name: userName, avatar: '', mediaType: isManga ? 'MANGA' : 'ANIME', items };
}

// Parse IMDb Ratings CSV export
export function parseImdbCsvProfile(csvText, fallbackName = 'IMDb User') {
  const lines = csvText.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 4) throw new Error('INVALID_FILE');
  const parseLine = (line) => {
    const out = [];
    let cur = '';
    let inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQ && line[i + 1] === '"') { cur += '"'; i += 1; }
        else inQ = !inQ;
      } else if (ch === ',' && !inQ) { out.push(cur.trim()); cur = ''; }
      else cur += ch;
    }
    out.push(cur.trim());
    return out;
  };
  const header = parseLine(lines[0]).map((h) => h.toLowerCase());
  const iTitle = header.findIndex((h) => h === 'title');
  const iYour = header.findIndex((h) => h === 'your rating');
  const iImdb = header.findIndex((h) => h === 'imdb rating');
  const iYear = header.findIndex((h) => h === 'year');
  const iGenres = header.findIndex((h) => h === 'genres');
  const iVotes = header.findIndex((h) => h === 'num votes');
  const iType = header.findIndex((h) => h === 'title type');
  const iRuntime = header.findIndex((h) => h.includes('runtime'));
  if (iTitle < 0) throw new Error('INVALID_FILE');

  const items = [];
  for (let r = 1; r < lines.length; r++) {
    const cols = parseLine(lines[r]);
    const title = cols[iTitle];
    if (!title) continue;
    const userScore = iYour >= 0 ? Number(cols[iYour]) || 0 : 0;
    const commScore = iImdb >= 0 ? Number(cols[iImdb]) || 0 : 0;
    const votes = iVotes >= 0 ? Number(String(cols[iVotes]).replace(/[^0-9]/g, '')) || 50000 : 50000;
    const genres = iGenres >= 0 && cols[iGenres] ? cols[iGenres].split(',').map((g) => g.trim()).filter(Boolean).slice(0, 4) : [];
    const mins = iRuntime >= 0 ? Number(cols[iRuntime]) || 105 : 105;
    items.push({
      key: `t:${normalizeWorkTitle(title)}`,
      anilistId: null,
      malId: null,
      title,
      romaji: '',
      type: 'SCREEN',
      format: iType >= 0 ? (cols[iType] || 'Movie') : 'Movie',
      year: iYear >= 0 ? Number(cols[iYear]) || 0 : 0,
      status: 'COMPLETED',
      progress: 1,
      minutes: mins,
      userScore,
      commScore,
      popularity: Math.round(votes * 0.45),
      genres,
      creator: '',
      coverUrl: '',
      color: '#1e293b'
    });
  }
  if (items.length < 3) throw new Error('TOO_FEW_ITEMS');
  return { source: 'IMDb', name: fallbackName, avatar: '', mediaType: 'SCREEN', items };
}

// Parse Kuvio Extension JSON Backup
export function parseKuvioJsonProfile(jsonText, fallbackName = 'Kuvio User') {
  let data;
  try { data = JSON.parse(jsonText); } catch { throw new Error('INVALID_FILE'); }
  const list = Array.isArray(data) ? data : (data.bookmarks || data.items || []);
  if (!Array.isArray(list) || list.length < 3) throw new Error('INVALID_FILE');

  const items = list
    .filter((b) => b && (b.title || b.name))
    .map((b) => {
      const title = b.title || b.name;
      const prog = Number(b.chapter || b.episode || b.progress || 1) || 1;
      const isAnime = b.category === 'anime' || b.type === 'anime';
      const isSeries = b.category === 'series' || b.category === 'movie';
      return {
        key: b.anilistId ? `al:${b.anilistId}` : `t:${normalizeWorkTitle(title)}`,
        anilistId: b.anilistId || null,
        malId: b.malId || null,
        title,
        romaji: '',
        type: isAnime ? 'ANIME' : isSeries ? 'SCREEN' : 'MANGA',
        format: (b.category || b.type || 'WORK').toUpperCase(),
        year: Number(b.year) || 0,
        status: b.status || 'COMPLETED',
        progress: prog,
        minutes: isAnime ? prog * 24 : isSeries ? prog * 45 : prog * 7,
        userScore: Number(b.rating || b.score || 0) || 0,
        commScore: Number(b.communityScore || 0) || 0,
        popularity: Number(b.popularity) || 50000,
        genres: Array.isArray(b.genres) ? b.genres.slice(0, 4) : [],
        creator: b.studio || '',
        coverUrl: b.cover || b.coverUrl || b.image || '',
        color: '#1e293b',
        finishedYear: (() => {
          const ts = b.completedAt || b.updatedAt;
          if (!ts) return 0;
          const dt = new Date(ts);
          return !Number.isNaN(dt.getTime()) && dt.getFullYear() > 1990 ? dt.getFullYear() : 0;
        })(),
        finishedMonth: (() => {
          const ts = b.completedAt || b.updatedAt;
          if (!ts) return 0;
          const dt = new Date(ts);
          return !Number.isNaN(dt.getTime()) ? dt.getMonth() + 1 : 0;
        })()
      };
    });

  if (items.length < 3) throw new Error('TOO_FEW_ITEMS');
  return { source: 'Kuvio', name: data.username || fallbackName, avatar: '', mediaType: 'MIX', items };
}

// --- TASTE DNA ANALYTICS ---
export function computeTasteDNA(profile) {
  const items = profile.items || [];
  const rated = items.filter((it) => it.userScore > 0);
  const avgScore = rated.length ? rated.reduce((s, x) => s + x.userScore, 0) / rated.length : 0;

  // Mean difference vs community
  const withComm = rated.filter((it) => it.commScore > 0);
  const meanDelta = withComm.length
    ? withComm.reduce((s, x) => s + (x.userScore - x.commScore), 0) / withComm.length
    : 0;

  // Genre breakdown weighted by frequency & rating
  const genreMap = new Map();
  items.forEach((it) => {
    (it.genres || []).forEach((g) => {
      const prev = genreMap.get(g) || { count: 0, scoreSum: 0, ratedCount: 0 };
      prev.count += 1;
      if (it.userScore > 0) {
        prev.scoreSum += it.userScore;
        prev.ratedCount += 1;
      }
      genreMap.set(g, prev);
    });
  });
  const topGenres = [...genreMap.entries()]
    .map(([name, v]) => ({
      name,
      count: v.count,
      pct: Math.round((v.count / Math.max(1, items.length)) * 100),
      avg: v.ratedCount ? Number((v.scoreSum / v.ratedCount).toFixed(1)) : 0
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  // Mainstream vs Underground index (0 = Ultra Mainstream, 100 = Deep Underground)
  // Using log-scale on median AniList/community popularity (range ~15k to ~450k)
  const pops = items.map((x) => Math.max(1000, x.popularity || 50000)).sort((a, b) => a - b);
  const medianPop = pops[Math.floor(pops.length / 2)] || 80000;
  // log10(450000) ≈ 5.65 (mainstream), log10(8000) ≈ 3.9 (underground)
  const normPop = (Math.log10(medianPop) - 3.85) / (5.65 - 3.85);
  const undergroundPct = Math.max(5, Math.min(96, Math.round((1 - Math.max(0, Math.min(1, normPop))) * 100)));

  // Top 3 Hot Takes (largest absolute divergence from community rating)
  const hotTakes = withComm
    .map((it) => ({
      item: it,
      delta: Number((it.userScore - it.commScore).toFixed(1)),
      absDelta: Math.abs(it.userScore - it.commScore)
    }))
    .filter((h) => h.absDelta >= 0.8)
    .sort((a, b) => b.absDelta - a.absDelta || b.item.popularity - a.item.popularity)
    .slice(0, 3);

  // Rating histogram (1 to 10)
  const histogram = Array.from({ length: 10 }, (_, idx) => {
    const bucket = idx + 1;
    const count = rated.filter((x) => Math.round(x.userScore) === bucket).length;
    return { score: bucket, count };
  });

  // Top Favorites
  const topWorks = [...rated]
    .sort((a, b) => b.userScore - a.userScore || b.commScore - a.commScore || b.popularity - a.popularity)
    .slice(0, 6);

  const totalMinutes = items.reduce((s, x) => s + (x.minutes || 0), 0);
  const totalHours = Math.round(totalMinutes / 60);
  const totalDays = Number((totalHours / 24).toFixed(1));

  // Top Studio + Highs & Lows (merged from Replay highlights)
  const studioMap = new Map();
  items.forEach((it) => {
    if (it.creator) studioMap.set(it.creator, (studioMap.get(it.creator) || 0) + 1);
  });
  const topStudioEntry = [...studioMap.entries()].sort((a, b) => b[1] - a[1])[0] || null;
  const topStudio = topStudioEntry
    ? { name: topStudioEntry[0], count: topStudioEntry[1], pct: Math.round((topStudioEntry[1] / Math.max(1, items.length)) * 100) }
    : null;

  const byBest = [...rated].sort((a, b) => b.userScore - a.userScore || (b.commScore || 0) - (a.commScore || 0));
  const byWorst = [...rated].sort((a, b) => a.userScore - b.userScore || (b.popularity || 0) - (a.popularity || 0));
  const byNiche = [...items].filter((x) => (x.popularity || 0) > 0).sort((a, b) => a.popularity - b.popularity);
  const bestDiscovery = byBest[0] || null;
  const biggestLetdown = byWorst.length >= 2 && byWorst[0].key !== bestDiscovery?.key ? byWorst[0] : null;
  const mostNiche = byNiche[0] || null;

  // Determine Viewer Archetype (10 distinct, sharp archetypes)
  const topG = topGenres[0]?.name || '';
  const secondG = topGenres[1]?.name || '';
  const hasDark = ['Psychological', 'Thriller', 'Horror', 'Mystery'].some((g) => topG === g || secondG === g);
  const hasRomance = ['Romance', 'Drama', 'Slice of Life'].some((g) => topG === g || secondG === g);
  const hasAction = ['Action', 'Adventure', 'Sci-Fi', 'Fantasy'].some((g) => topG === g || secondG === g);

  let archetypeKey = 'eclectic';
  if (undergroundPct >= 66) archetypeKey = 'underground';
  else if (meanDelta <= -0.85 && rated.length >= 10) archetypeKey = 'critic';
  else if (meanDelta >= 0.75 && rated.length >= 10) archetypeKey = 'enthusiast';
  else if (hasDark) archetypeKey = 'mindbender';
  else if (hasRomance && !hasAction) archetypeKey = 'storyteller';
  else if (items.length >= 160) archetypeKey = 'archivist';
  else if (hasAction && undergroundPct <= 35) archetypeKey = 'blockbuster';
  else if (hasAction) archetypeKey = 'adventurer';

  return {
    totalWorks: items.length,
    ratedCount: rated.length,
    avgScore: Number(avgScore.toFixed(2)),
    meanDelta: Number(meanDelta.toFixed(2)),
    totalHours,
    totalDays,
    undergroundPct,
    mainstreamPct: 100 - undergroundPct,
    topGenres,
    topStudio,
    bestDiscovery,
    biggestLetdown,
    mostNiche,
    hotTakes,
    histogram,
    topWorks,
    archetypeKey
  };
}

// --- FRIEND AFFINITY & CLASH ENGINE ---
// Guaranteed property: comparing a profile with ITSELF returns 100% affinity and ALL N items in common!
export function computeAffinityDuel(profileA, profileB) {
  const mapBByKey = new Map();
  const mapBByTitle = new Map();

  (profileB.items || []).forEach((it) => {
    mapBByKey.set(makeMatchKey(it), it);
    const norm = normalizeWorkTitle(it.title);
    if (norm && !mapBByTitle.has(norm)) mapBByTitle.set(norm, it);
    if (it.romaji) {
      const rNorm = normalizeWorkTitle(it.romaji);
      if (rNorm && !mapBByTitle.has(rNorm)) mapBByTitle.set(rNorm, it);
    }
  });

  const shared = [];
  const matchedBKeys = new Set();
  const onlyA = [];

  (profileA.items || []).forEach((a) => {
    const keyA = makeMatchKey(a);
    let b = mapBByKey.get(keyA);
    if (!b) {
      const nTitle = normalizeWorkTitle(a.title);
      const nRomaji = a.romaji ? normalizeWorkTitle(a.romaji) : '';
      b = (nTitle && mapBByTitle.get(nTitle)) || (nRomaji && mapBByTitle.get(nRomaji)) || null;
    }
    if (b) {
      const bKey = makeMatchKey(b);
      if (!matchedBKeys.has(bKey)) {
        matchedBKeys.add(bKey);
        const bothRated = a.userScore > 0 && b.userScore > 0;
        const diff = bothRated ? Number(Math.abs(a.userScore - b.userScore).toFixed(1)) : null;
        shared.push({
          title: a.title || b.title,
          coverUrl: a.coverUrl || b.coverUrl || '',
          color: a.color || b.color || '#1e293b',
          year: a.year || b.year || 0,
          format: a.format || b.format || '',
          scoreA: a.userScore,
          scoreB: b.userScore,
          bothRated,
          diff,
          popularity: Math.max(a.popularity || 0, b.popularity || 0)
        });
      }
    } else {
      onlyA.push(a);
    }
  });

  const onlyB = (profileB.items || []).filter((b) => !matchedBKeys.has(makeMatchKey(b)));
  const bothRatedShared = shared.filter((s) => s.bothRated);

  // Compute exact 0-100% affinity score:
  // If bothRatedShared exists: combine rating closeness (1 - MAE/4.2) + Pearson correlation when variance > 0.
  // Self-comparison has MAE = 0 and overlap = 1 -> mathematically guaranteed 100%!
  let affinityPct = 0;
  if (bothRatedShared.length >= 1) {
    const mae = bothRatedShared.reduce((s, x) => s + x.diff, 0) / bothRatedShared.length;
    const closeness = Math.max(0, Math.min(1, 1 - mae / 4.2));

    let corrScore = closeness;
    if (bothRatedShared.length >= 4) {
      const meanA = bothRatedShared.reduce((s, x) => s + x.scoreA, 0) / bothRatedShared.length;
      const meanB = bothRatedShared.reduce((s, x) => s + x.scoreB, 0) / bothRatedShared.length;
      let num = 0; let denA = 0; let denB = 0;
      bothRatedShared.forEach((x) => {
        const da = x.scoreA - meanA;
        const db = x.scoreB - meanB;
        num += da * db;
        denA += da * da;
        denB += db * db;
      });
      if (denA > 0 && denB > 0) {
        const r = num / Math.sqrt(denA * denB); // [-1, 1]
        corrScore = (r + 1) / 2; // [0, 1]
      }
    }
    affinityPct = Math.round((closeness * 0.68 + corrScore * 0.32) * 100);
  } else if (shared.length > 0) {
    const minLen = Math.max(1, Math.min(profileA.items.length, profileB.items.length));
    affinityPct = Math.min(100, Math.round((shared.length / minLen) * 100));
  }

  // Biggest Clashes (largest rating divergence, e.g. 10/10 vs 3/10)
  const clashes = [...bothRatedShared]
    .filter((s) => s.diff >= 1.5)
    .sort((a, b) => b.diff - a.diff || b.popularity - a.popularity)
    .slice(0, 6);

  // Perfect Agreements (both rated >= 8.0 and diff <= 1.0)
  const agreements = [...bothRatedShared]
    .filter((s) => s.scoreA >= 8 && s.scoreB >= 8 && s.diff <= 1)
    .sort((a, b) => (b.scoreA + b.scoreB) - (a.scoreA + a.scoreB) || a.diff - b.diff)
    .slice(0, 6);

  // Cross-recommendations (What A loves that B hasn't seen & vice versa)
  // Deduplicate by base franchise so sequels (e.g. "Attack on Titan Final Season") are skipped
  // when the recipient already watched/rated another entry of the same franchise.
  const franchisesA = new Set();
  (profileA.items || []).forEach((it) => {
    const f1 = getBaseFranchiseKey(it.title);
    if (f1) franchisesA.add(f1);
    if (it.romaji) {
      const f2 = getBaseFranchiseKey(it.romaji);
      if (f2) franchisesA.add(f2);
    }
  });
  const franchisesB = new Set();
  (profileB.items || []).forEach((it) => {
    const f1 = getBaseFranchiseKey(it.title);
    if (f1) franchisesB.add(f1);
    if (it.romaji) {
      const f2 = getBaseFranchiseKey(it.romaji);
      if (f2) franchisesB.add(f2);
    }
  });

  const pickDistinctRecs = (candidates, seenFranchises) => {
    const picked = [];
    const added = new Set(seenFranchises);
    const sorted = [...candidates]
      .filter((x) => x.userScore >= 8)
      .sort((a, b) => b.userScore - a.userScore || b.commScore - a.commScore);
    for (const item of sorted) {
      const fk = getBaseFranchiseKey(item.title);
      const rk = item.romaji ? getBaseFranchiseKey(item.romaji) : '';
      if ((fk && added.has(fk)) || (rk && added.has(rk))) continue;
      if (fk) added.add(fk);
      if (rk) added.add(rk);
      picked.push(item);
      if (picked.length >= 4) break;
    }
    return picked;
  };

  const recForB = pickDistinctRecs(onlyA, franchisesB);
  const recForA = pickDistinctRecs(onlyB, franchisesA);

  return {
    affinityPct: Math.max(0, Math.min(100, affinityPct)),
    sharedCount: shared.length,
    bothRatedCount: bothRatedShared.length,
    clashes,
    agreements,
    recForA,
    recForB
  };
}

// --- ANILIST WATCHLIST FETCHER (For Solo Pick / Tirage Solo) ---
// Fetches ALL lists for the user (PLANNING, CURRENT, PAUSED, COMPLETED, etc.) so users can pick any status!
export async function fetchAniListPlanning(username, mediaType = 'ANIME') {
  const cleanUser = String(username || '').trim();
  if (!cleanUser) throw new Error('USER_NOT_FOUND');

  const query = `query ($userName: String, $type: MediaType) {
    MediaListCollection(userName: $userName, type: $type) {
      user { name }
      lists {
        name
        status
        isCustomList
        entries {
          status
          media {
            id
            type
            format
            episodes
            chapters
            duration
            seasonYear
            averageScore
            genres
            siteUrl
            description(asHtml: false)
            title { english romaji }
            coverImage { extraLarge large color }
            studios(isMain: true) { nodes { name } }
          }
        }
      }
    }
  }`;

  const res = await fetchWithTimeout('https://graphql.anilist.co', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ query, variables: { userName: cleanUser, type: mediaType } })
  });
  if (res.status === 404) throw new Error('USER_NOT_FOUND');
  if (!res.ok) throw new Error('API_ERROR');
  const json = await res.json();
  if (json.errors && !json.data?.MediaListCollection) throw new Error('USER_NOT_FOUND');

  const coll = json?.data?.MediaListCollection;
  if (!coll) throw new Error('USER_NOT_FOUND');

  const seen = new Set();
  const items = [];
  const counts = { PLANNING: 0, CURRENT: 0, PAUSED: 0, COMPLETED: 0, DROPPED: 0, REPEATING: 0, ALL: 0 };

  (coll.lists || []).forEach((list) => {
    (list.entries || []).forEach((e) => {
      const m = e.media;
      if (!m || !m.id || seen.has(m.id)) return;
      seen.add(m.id);
      const st = String(e.status || list.status || 'PLANNING').toUpperCase();
      if (counts[st] !== undefined) counts[st] += 1;
      counts.ALL += 1;
      const rawDesc = String(m.description || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      const pitch = rawDesc.length > 180 ? rawDesc.slice(0, 175).replace(/\s+\S*$/, '') + '...' : rawDesc;
      items.push({
        id: `al_${m.id}`,
        anilistId: m.id,
        listStatus: st,
        title: m.title?.english || m.title?.romaji || 'Unknown',
        format: m.format || (mediaType === 'ANIME' ? 'TV' : 'MANGA'),
        length: mediaType === 'ANIME' ? (m.episodes || (m.format === 'MOVIE' ? 1 : 0)) : (m.chapters || 0),
        duration: m.duration || 24,
        year: m.seasonYear || 0,
        score: m.averageScore ? Number((m.averageScore / 10).toFixed(1)) : 0,
        genres: (m.genres || []).slice(0, 4),
        creator: m.studios?.nodes?.[0]?.name || '',
        coverUrl: m.coverImage?.extraLarge || m.coverImage?.large || '',
        color: m.coverImage?.color || '#1e293b',
        siteUrl: m.siteUrl || '',
        pitch
      });
    });
  });

  if (!items.length) throw new Error('TOO_FEW_ITEMS');
  return { name: coll.user?.name || cleanUser, items, counts };
}

// --- KUVIO REPLAY (YEARLY WRAPPED ENGINE) ---
export function computeYearlyReplay(profile, requestedYear = null) {
  const all = profile?.items || [];
  const yearCounts = new Map();
  all.forEach((it) => {
    if (it.finishedYear && it.finishedYear >= 2000 && it.finishedYear <= 2030) {
      yearCounts.set(it.finishedYear, (yearCounts.get(it.finishedYear) || 0) + 1);
    }
  });
  const availableYears = [...yearCounts.entries()]
    .filter(([, c]) => c >= 1)
    .sort((a, b) => b[0] - a[0])
    .map(([y]) => y);

  let activeYear = requestedYear;
  if (activeYear !== 'ALL') {
    const numY = Number(activeYear);
    if (!numY || !yearCounts.has(numY)) {
      const richYear = availableYears.find((y) => (yearCounts.get(y) || 0) >= 2);
      activeYear = richYear || availableYears[0] || 'ALL';
    } else {
      activeYear = numY;
    }
  }

  const subset = activeYear === 'ALL' ? all : all.filter((it) => it.finishedYear === activeYear);
  const rated = subset.filter((it) => it.userScore > 0);
  const avgScore = rated.length ? Number((rated.reduce((s, x) => s + x.userScore, 0) / rated.length).toFixed(2)) : 0;
  const totalMinutes = subset.reduce((s, x) => s + (x.minutes || 0), 0);
  const totalHours = Math.round(totalMinutes / 60);
  const totalDays = Number((totalHours / 24).toFixed(1));
  const totalProgress = subset.reduce((s, x) => s + (Number(x.progress) || 0), 0);
  const completedCount = subset.filter((x) => String(x.status || '').toUpperCase().includes('COMPLET')).length;

  const monthlyCounts = Array(12).fill(0);
  subset.forEach((it) => {
    if (it.finishedMonth >= 1 && it.finishedMonth <= 12) {
      monthlyCounts[it.finishedMonth - 1] += 1;
    }
  });
  let peakMonthIdx = 0;
  let peakMonthCount = 0;
  monthlyCounts.forEach((c, idx) => {
    if (c > peakMonthCount) { peakMonthCount = c; peakMonthIdx = idx; }
  });

  const genreMap = new Map();
  const studioMap = new Map();
  subset.forEach((it) => {
    (it.genres || []).forEach((g) => genreMap.set(g, (genreMap.get(g) || 0) + 1));
    if (it.creator) studioMap.set(it.creator, (studioMap.get(it.creator) || 0) + 1);
  });
  const topGenreEntry = [...genreMap.entries()].sort((a, b) => b[1] - a[1])[0] || null;
  const topStudioEntry = [...studioMap.entries()].sort((a, b) => b[1] - a[1])[0] || null;

  const byBest = [...rated].sort((a, b) => b.userScore - a.userScore || (b.commScore || 0) - (a.commScore || 0));
  const byWorst = [...rated].sort((a, b) => a.userScore - b.userScore || (b.popularity || 0) - (a.popularity || 0));
  const byNiche = [...subset].filter((x) => (x.popularity || 0) > 0).sort((a, b) => a.popularity - b.popularity);

  return {
    year: activeYear,
    availableYears,
    count: subset.length,
    completedCount,
    ratedCount: rated.length,
    totalProgress,
    totalHours,
    totalDays,
    avgScore,
    monthlyCounts,
    peakMonthIdx,
    peakMonthCount,
    topGenre: topGenreEntry ? { name: topGenreEntry[0], count: topGenreEntry[1], pct: Math.round((topGenreEntry[1] / Math.max(1, subset.length)) * 100) } : null,
    topStudio: topStudioEntry ? { name: topStudioEntry[0], count: topStudioEntry[1], pct: Math.round((topStudioEntry[1] / Math.max(1, subset.length)) * 100) } : null,
    bestDiscovery: byBest[0] || null,
    biggestLetdown: byWorst.length >= 2 && byWorst[0].key !== byBest[0]?.key ? byWorst[0] : null,
    mostNiche: byNiche[0] || null,
    top3: byBest.slice(0, 3)
  };
}
