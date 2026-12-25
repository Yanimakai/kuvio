import { normalizeTitleKey, sanitizeCoverUrl, sanitizeUrl } from '../shared/sanitizer.js';
import { recordReadingActivity, recordVideoActivity } from '../shared/activity.js';
import { getStationById } from '../shared/radio-stations.js';
import {
  connectAniList,
  disconnectAniList,
  getAniListStatus,
  syncBookmarkToAniList,
  exportAllBookmarksToAniList,
} from '../shared/trackers/anilist.js';
import {
  connectMal,
  disconnectMal,
  exportAllBookmarksToMal,
  getMalStatus,
  syncBookmarkToMal,
} from '../shared/trackers/mal.js';
import {
  connectTrakt,
  disconnectTrakt,
  exportAllBookmarksToTrakt,
  getTraktStatus,
  syncBookmarkToTrakt,
} from '../shared/trackers/trakt.js';
import { getValidSession, signIn, signOut, signUp } from '../shared/supabase.js';
import { getSyncMeta, isApplyingRemoteSync, syncNow } from '../shared/sync.js';
import { resolveMediaWithAniList } from './anilist-api.js';
import {
  findBookmarkByTitle,
  getAllBookmarks,
  getSettings,
  saveSettings,
  upsertBookmark,
  findBookmarkByVideoUrl,
} from '../shared/storage.js';

function isUrlIgnoredBySettings(rawUrl, settings) {
  const list = Array.isArray(settings?.ignoredDomains) ? settings.ignoredDomains : [];
  if (!list.length || !rawUrl) return false;
  try {
    const host = new URL(rawUrl).hostname.toLowerCase().replace(/^www\./, '');
    return list.some((d) => host === d || host.endsWith(`.${d}`));
  } catch {
    return false;
  }
}

const COMIC_TYPES = ['manga', 'manhwa', 'manhua', 'other'];
const NOVEL_TYPES = ['ln'];
const BOOK_TYPES = ['book'];
const VIDEO_TYPES = ['anime', 'series', 'movie', 'youtube'];
const MAX_VIDEO_META_CACHE = 300;
const videoMetaCache = new Map();
let videoUpdateQueue = Promise.resolve();
const lastAniListSyncedChapter = new Map();
const lastMalSyncedChapter = new Map();
const lastTraktSyncedKey = new Map();

function setVideoMetaCache(key, value) {
  if (videoMetaCache.size >= MAX_VIDEO_META_CACHE && !videoMetaCache.has(key)) {
    const oldestKey = videoMetaCache.keys().next().value;
    if (oldestKey !== undefined) videoMetaCache.delete(oldestKey);
  }
  videoMetaCache.set(key, value);
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 10000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(id);
  }
}

async function markBookmarkCompletedIfFresh(bookmarkId) {
  const all = await getAllBookmarks();
  const latest = all[bookmarkId];
  if (!latest) return;
  if (['completed', 'on_hold', 'dropped', 'planning'].includes(latest.status)) return;
  await upsertBookmark({ ...latest, status: 'completed' });
}

function triggerAniListSync(bm, { allowAutoComplete = true } = {}) {
  if (!bm?.id) return Promise.resolve();

  const progress = Math.floor(Number(bm.chapter) || 0);
  const season = Math.max(1, Math.floor(Number(bm.season) || 1));
  const hasExplicitStatus = ['completed', 'on_hold', 'dropped', 'planning', 'watching', 'reading',].includes(bm.status);
  const hasRating = bm.rating !== null && bm.rating !== undefined && Number(bm.rating) > 0;

  if (progress <= 0 && !hasExplicitStatus && !hasRating) return Promise.resolve();

  const baseSig = `${season}|${progress}|${bm.status || ''}|${bm.rating ?? ''}`;
  const animeSig = `${baseSig}|${bm.episodeCompleted ? 1 : 0}|${allowAutoComplete ? 1 : 0}`;
  const tasks = [];

  // --- AniList ---
  if (lastAniListSyncedChapter.get(bm.id) !== animeSig) {
    lastAniListSyncedChapter.set(bm.id, animeSig);

    const payload = {
      ...bm,
      anilistId: bm.anilistId || extractAniListId(bm),
    };

    tasks.push(
      syncBookmarkToAniList(payload, { allowAutoComplete })
        .then(async (res) => {
          if (res?.ok && res.status === 'COMPLETED' && bm.status !== 'completed') {
            await markBookmarkCompletedIfFresh(bm.id);
          }
        })
        .catch((err) => {
          lastAniListSyncedChapter.delete(bm.id);
          console.warn('[AniList sync] erreur :', err?.message);
        })
    );
  }

  // --- MyAnimeList ---
  if (lastMalSyncedChapter.get(bm.id) !== animeSig) {
    lastMalSyncedChapter.set(bm.id, animeSig);

    tasks.push(
      syncBookmarkToMal(bm, { allowAutoComplete })
        .then(async (res) => {
          if (res?.ok && res.status === 'COMPLETED' && bm.status !== 'completed') {
            await markBookmarkCompletedIfFresh(bm.id);
          }
        })
        .catch((err) => {
          lastMalSyncedChapter.delete(bm.id);
          console.warn('[MAL sync] erreur :', err?.message);
        })
    );
  }

  // --- Trakt (séries uniquement) ---
  if (bm.type === 'series' && lastTraktSyncedKey.get(bm.id) !== baseSig) {
    lastTraktSyncedKey.set(bm.id, baseSig);

    tasks.push(
      syncBookmarkToTrakt(bm).catch((err) => {
        lastTraktSyncedKey.delete(bm.id);
        console.warn('[Trakt sync] erreur :', err?.message);
      })
    );
  }

  return Promise.allSettled(tasks);
}


async function syncSidePanelBehavior() {
  if (!chrome.sidePanel?.setPanelBehavior) return;
  try {
    const settings = await getSettings();
    await chrome.sidePanel.setPanelBehavior({
      openPanelOnActionClick: Boolean(settings.openInSidePanel),
    });
  } catch {
    // Ignoré sur les navigateurs sans chrome.sidePanel
  }
}

async function syncAndroidActionBehavior() {
  if (!chrome.runtime?.getPlatformInfo || !chrome.action?.setPopup) return;
  try {
    const info = await chrome.runtime.getPlatformInfo();
    if (info?.os === 'android') {
      await chrome.action.setPopup({ popup: '' });
    }
  } catch {
    // Ignoré si non supporté
  }
}

async function openKuvioInTab() {
  const targetUrl = chrome.runtime.getURL('popup/popup.html?tab=1');
  try {
    if (chrome.tabs?.query) {
      const existing = await chrome.tabs.query({
        url: chrome.runtime.getURL('popup/popup.html*'),
      });
      if (existing?.length > 0 && typeof existing[0].id === 'number') {
        await chrome.tabs.update(existing[0].id, { active: true });
        if (typeof existing[0].windowId === 'number' && chrome.windows?.update) {
          await chrome.windows.update(existing[0].windowId, { focused: true }).catch(() => {});
        }
        return;
      }
    }
  } catch {
    // Fallback ouverture d'un nouvel onglet
  }
  await chrome.tabs.create({ url: targetUrl });
}

chrome.action?.onClicked?.addListener(() => {
  openKuvioInTab().catch(() => {});
});

chrome.runtime.onStartup.addListener(() => {
  syncSidePanelBehavior();
  syncAndroidActionBehavior();
  syncNow().catch(() => {});
});

syncSidePanelBehavior();
syncAndroidActionBehavior();

chrome.runtime.onInstalled.addListener(async (details) => {
  await syncSidePanelBehavior();
  await syncAndroidActionBehavior();
  if (details.reason === 'install') {
    chrome.tabs.create({ url: chrome.runtime.getURL('welcome/welcome.html') });
  }
  const bookmarks = await getAllBookmarks();
  return Object.keys(bookmarks).length;
});

/**
 * Empêche le détecteur lecture d'enregistrer une page d'animé ou de série.
 * Autorise les sections /scan/ et /novel/.
 */
function isVideoStreamingUrl(url = '') {
  if (/\/(scan|scans|manga|manhwa|manhua|webtoon|novel|novels|chapter|chapitre)\b/i.test(url)) return false;
  return /(anime-sama\.|voiranime\.|hianime\.|aniwatch\.|crunchyroll\.|miruro\.|reanime\.|netflix\.|disneyplus\.|primevideo\.|animationdigitalnetwork\.|hidive\.|max\.com|hbomax\.|tv\.apple\.com|paramountplus\.|canalplus\.|arte\.tv|france\.tv|stremio\.|plex\.tv|viki\.com|m6\.fr|6play\.fr|tf1\.fr|hulu\.com|peacocktv\.com|tubitv\.com|pluto\.tv|bilibili\.tv|wcostream\.|wcofun\.|wco\.tv|kickassanime\.|allanime\.|molotov\.tv|animepahe\.|franime\.|kaido\.|anikai\.|movix\.|coflix\.|1waves\.|hydrahd\.|cineby\.|vidbinge\.|braflix\.|french-stream\.|vostfree\.|amazon\.[^/]+\/(?:gp\/video|dp)\/|\/watch(?:\/|$)|\/vostfr(?:\/|$)|\/serie(?:s)?\/|\/tv\/|\/saison[-_]?\d+|\/season[-_]?\d+|\/episode[-_]?\d+|\bS\d{1,2}E\d{1,4}\b)/i.test(
    url
  );
}

/**
 * Affiche ou masque une pastille verte sur l'icône de l'extension pour l'onglet courant
 * lorsque le suivi automatique est actif sur la page.
 */
async function setTabTrackingBadge(tabId, active, title = '') {
  if (typeof tabId !== 'number' || !chrome.action?.setBadgeText) return;
  try {
    if (active) {
      await chrome.action.setBadgeText({ tabId, text: '●' });
      await chrome.action.setBadgeBackgroundColor({ tabId, color: '#10b981' });
      if (chrome.action.setBadgeTextColor) {
        await chrome.action.setBadgeTextColor({ tabId, color: '#ffffff' });
      }
      if (chrome.action.setTitle) {
        const label = title ? `Kuvio · ${title}` : 'Kuvio';
        await chrome.action.setTitle({ tabId, title: label });
      }
    } else {
      await chrome.action.setBadgeText({ tabId, text: '' });
      if (chrome.action.setTitle) {
        await chrome.action.setTitle({ tabId, title: 'Manga & Webtoon Tracker' });
      }
    }
  } catch {
    // Onglet fermé ou API non disponible
  }
}

chrome.tabs?.onUpdated?.addListener((tabId, changeInfo) => {
  if (changeInfo.status === 'loading') {
    setTabTrackingBadge(tabId, false);
  }
});

chrome.storage?.onChanged?.addListener((changes, areaName) => {
  if (areaName !== 'local' || !changes.settings_v1?.newValue) return;
  const nextSettings = changes.settings_v1.newValue;
  const ignored = Array.isArray(nextSettings.ignoredDomains) ? nextSettings.ignoredDomains : [];
  if (!ignored.length || !chrome.tabs?.query) return;
  chrome.tabs.query({}, (tabs) => {
    if (chrome.runtime?.lastError || !Array.isArray(tabs)) return;
    for (const tab of tabs) {
      if (tab?.id !== undefined && tab.url && isUrlIgnoredBySettings(tab.url, nextSettings)) {
        setTabTrackingBadge(tab.id, false);
      }
    }
  });
});

/**
 * Recherche une couverture officielle (AniList ou TVMaze) à la demande depuis l'éditeur.
 */
async function lookupCoverForTitle(title, mediaType) {
  const cleanTitle = String(title || '').trim();
  if (!cleanTitle) return null;

  if (mediaType === 'anime') {
    const meta = await fetchAnimeFromAniList(cleanTitle);
    return meta?.coverUrl || null;
  }
  if (mediaType === 'series') {
    const meta = await fetchSeriesFromTVMaze(cleanTitle);
    if (meta?.coverUrl) return meta.coverUrl;
    const animeFallback = await fetchAnimeFromAniList(cleanTitle);
    return animeFallback?.coverUrl || null;
  }
  if (mediaType === 'ln') {
    const meta = await fetchLightNovelFromAniList(cleanTitle);
    return meta?.coverUrl || null;
  }
  if (mediaType === 'movie') {
    const meta = await fetchMovieFromImdb(cleanTitle);
    return meta?.coverUrl || null;
  }
  if (mediaType === 'book') {
    const meta = await fetchBookFromOpenLibrary(cleanTitle);
    return meta?.coverUrl || null;
  }
  const resolved = await resolveMediaWithAniList(cleanTitle);
  return resolved?.coverUrl || null;
}

/**
 * Résout un film via le CDN public IMDb (0€ / sans clé API) pour récupérer l'affiche HD officielle.
 */
async function fetchMovieFromImdb(rawTitle) {
  const cleanTitle = String(rawTitle || '').trim();
  if (!cleanTitle || cleanTitle.length > 100) return null;
  try {
    if (/\p{Extended_Pictographic}/u.test(cleanTitle)) return null;
  } catch {
    // Ignoré si non supporté
  }
  if (/\b(?:merci\b|ton\s+aide|votre\s+aide|thank\s+you|thanks\s+for|your\s+help|soutenir|donate|discord|cookies?|confidentialit[ée]|privacy\s+policy)\b/i.test(cleanTitle)) {
    return null;
  }

  const key = normalizeTitleKey(cleanTitle);
  if (!key) return null;

  const cacheKey = `movie:${key}`;
  if (videoMetaCache.has(cacheKey)) return videoMetaCache.get(cacheKey);

  try {
    const firstChar = /^[a-z0-9]/.test(key) ? key[0] : 'x';
    const q = encodeURIComponent(cleanTitle.toLowerCase().slice(0, 80));
    const res = await fetchWithTimeout(
      `https://v3.sg.media-imdb.com/suggestion/${firstChar}/${q}.json`
    );
    if (!res.ok) return null;

    const json = await res.json();
    const candidates = (json?.d || []).filter(
      (item) => /^tt\d+$/i.test(String(item?.id || '')) && item?.i?.imageUrl
    );
    if (candidates.length === 0) return null;

    const movieCandidates = candidates.filter(
      (c) => ['movie', 'tvMovie'].includes(c.qid) || c.q === 'feature'
    );
    const exactMovie = movieCandidates.find((c) => normalizeTitleKey(c.l || '') === key);
    const closeMovie = movieCandidates.find((c) => isTitleCloseMatch(cleanTitle, [c.l || '']));
    // Tolère les titres localisés (ex. "Le Parrain" -> "The Godfather") uniquement si très populaire
    const localizedMovie = movieCandidates.find(
      (c) => Number(c.rank) > 0 && Number(c.rank) <= 25000
    );
    const best = exactMovie || closeMovie || localizedMovie;
    if (!best) return null;

    // Redimensionne proprement via le CDN Amazon (rapide & net)
    const rawImg = String(best.i.imageUrl);
    const coverUrl = rawImg.replace(/\._V1_\.jpg$/i, '._V1_UX360_.jpg');

    const result = {
      id: `imdb_${best.id}`,
      title: best.l || cleanTitle,
      aliases: [cleanTitle],
      coverUrl,
    };
    setVideoMetaCache(cacheKey, result);
    return result;
  } catch {
    return null;
  }
}

/**
 * Résout directement un identifiant IMDb universel (ex: tt0470752) vers titre officiel + affiche HD.
 */
async function fetchByImdbId(rawImdbId) {
  const cleanId = String(rawImdbId || '').trim().toLowerCase();
  if (!/^tt\d{7,9}$/.test(cleanId)) return null;

  const cacheKey = `imdb_id:${cleanId}`;
  if (videoMetaCache.has(cacheKey)) return videoMetaCache.get(cacheKey);

  try {
    const res = await fetchWithTimeout(
      `https://v3.sg.media-imdb.com/suggestion/t/${cleanId}.json`
    );
    if (!res.ok) return null;

    const json = await res.json();
    const item = (json?.d || []).find((it) => String(it?.id || '').toLowerCase() === cleanId);
    if (!item || !item.l) return null;

    const rawImg = item?.i?.imageUrl ? String(item.i.imageUrl) : '';
    const coverUrl = rawImg ? rawImg.replace(/\._V1_\.jpg$/i, '._V1_UX360_.jpg') : null;
    const isMovie = ['movie', 'tvMovie'].includes(item.qid) || item.q === 'feature';

    const result = {
      id: `imdb_${cleanId}`,
      title: String(item.l).trim(),
      type: isMovie ? 'movie' : 'series',
      aliases: [String(item.l).trim()],
      coverUrl,
    };
    setVideoMetaCache(cacheKey, result);
    return result;
  } catch {
    return null;
  }
}

function stripSeasonSubtitle(rawTitle) {
  const t = String(rawTitle || '').trim();
  if (!t) return '';
  let base = t
    .replace(/\s+(?:season|saison|part|partie|cour)\s*\d+\s*(?::|[-–—]).*$/i, '')
    .replace(/\s+(?:final\s+season|saison\s+finale)\s*(?::|[-–—]).*$/i, '')
    .replace(/\s+\b\d+(?:st|nd|rd|th)\s+season\b.*$/i, '')
    .replace(/\s+\b(?:season|saison)\s*\d+\s*$/i, '')
    .trim();
  return base.length >= 2 && base.toLowerCase() !== t.toLowerCase() ? base : '';
}

/**
 * Résout la couverture d'un livre via Open Library (0€ / sans clé API).
 */
async function fetchBookFromOpenLibrary(rawTitle) {
  const cleanTitle = String(rawTitle || '').trim();
  const key = normalizeTitleKey(cleanTitle);
  if (!key) return null;

  const cacheKey = `book:${key}`;
  if (videoMetaCache.has(cacheKey)) return videoMetaCache.get(cacheKey);

  try {
    const res = await fetchWithTimeout(
      `https://openlibrary.org/search.json?title=${encodeURIComponent(cleanTitle)}&limit=5`
    );
    if (!res.ok) return null;
    const json = await res.json();
    const docs = Array.isArray(json?.docs) ? json.docs : [];
    const withCover = docs.find((d) => Number.isFinite(Number(d?.cover_i)) && Number(d.cover_i) > 0);
    if (!withCover) return null;

    const result = {
      title: withCover.title || cleanTitle,
      coverUrl: `https://covers.openlibrary.org/b/id/${withCover.cover_i}-M.jpg`,
    };
    setVideoMetaCache(cacheKey, result);
    return result;
  } catch {
    return null;
  }
}

/**
 * Résout un animé via AniList (type: ANIME) pour récupérer son titre officiel, ses alias et sa couverture.
 */
async function queryAniListAnimeOnce(searchTerm) {
  const query = `
    query ($search: String) {
      Page(page: 1, perPage: 1) {
        media(search: $search, type: ANIME, sort: SEARCH_MATCH) {
          id
          duration
          title { romaji english native }
          synonyms
          coverImage { large medium }
        }
      }
    }
  `;

  const res = await fetchWithTimeout('https://graphql.anilist.co', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ query, variables: { search: searchTerm } }),
  });

  if (!res.ok) {
    console.warn('[Manga Tracker] AniList HTTP', res.status, 'pour', searchTerm);
    return null;
  }

  const json = await res.json();
  return json?.data?.Page?.media?.[0] || null;
}

/**
 * Résout un Light Novel / Web Novel via AniList (priorité format NOVEL,
 * puis repli couverture MANGA/MANHWA uniquement si le titre correspond étroitement).
 */
async function queryAniListNovelOnce(searchTerm, novelOnly = true) {
  const query = novelOnly
    ? `
      query ($search: String) {
        Page(page: 1, perPage: 3) {
          media(search: $search, type: MANGA, format_in: [NOVEL], sort: SEARCH_MATCH) {
            id
            format
            title { romaji english native }
            synonyms
            coverImage { large medium }
          }
        }
      }
    `
    : `
      query ($search: String) {
        Page(page: 1, perPage: 3) {
          media(search: $search, type: MANGA, sort: SEARCH_MATCH) {
            id
            format
            title { romaji english native }
            synonyms
            coverImage { large medium }
          }
        }
      }
    `;

  const res = await fetchWithTimeout('https://graphql.anilist.co', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ query, variables: { search: searchTerm } }),
  });

  if (!res.ok) return null;
  const json = await res.json();
  return json?.data?.Page?.media || [];
}

function isTitleCloseMatch(rawTitle, officialTitles = []) {
  const target = normalizeTitleKey(rawTitle);
  if (!target) return false;
  return officialTitles.some((candidate) => {
    const key = normalizeTitleKey(candidate);
    if (!key) return false;
    if (key === target) return true;
    const minLen = Math.min(key.length, target.length);
    const maxLen = Math.max(key.length, target.length);
    return minLen >= 4 && (key.includes(target) || target.includes(key)) && minLen / maxLen >= 0.5;
  });
}

async function fetchLightNovelFromAniList(rawTitle) {
  const slug = normalizeTitleKey(rawTitle);
  if (!slug) return null;
  const cacheKey = `ln:${slug}`;
  if (videoMetaCache.has(cacheKey)) return videoMetaCache.get(cacheKey);

  try {
    // 1. Cherche d'abord une fiche officielle Light Novel (format: NOVEL)
    const novelCandidates = await queryAniListNovelOnce(rawTitle, true);
    let matched = null;
    let isNativeNovel = false;

    for (const media of novelCandidates) {
      const titles = [
        media.title?.english,
        media.title?.romaji,
        media.title?.native,
        ...(media.synonyms || []),
      ].filter(Boolean);
      if (isTitleCloseMatch(rawTitle, titles)) {
        matched = { media, titles };
        isNativeNovel = true;
        break;
      }
    }

    // 2. Fallback couverture depuis une adaptation Manga/Manhwa sur AniList (ex: Web Novels coréens)
    if (!matched) {
      const mangaCandidates = await queryAniListNovelOnce(rawTitle, false);
      for (const media of mangaCandidates) {
        const titles = [
          media.title?.english,
          media.title?.romaji,
          media.title?.native,
          ...(media.synonyms || []),
        ].filter(Boolean);
        if (isTitleCloseMatch(rawTitle, titles)) {
          matched = { media, titles };
          isNativeNovel = media.format === 'NOVEL';
          break;
        }
      }
    }

    if (!matched) {
      setVideoMetaCache(cacheKey, null);
      return null;
    }

    const { media, titles } = matched;
    const result = {
      // Garde anilist_<id> uniquement pour une vraie fiche NOVEL (sinon ID séparé pour ne pas écraser le manga)
      id: isNativeNovel ? `anilist_${media.id}` : `ln_${slug}`,
      canonicalTitle: media.title?.english || media.title?.romaji || rawTitle,
      aliases: [rawTitle, ...titles],
      coverUrl: media.coverImage?.large || media.coverImage?.medium || null,
    };

    setVideoMetaCache(cacheKey, result);
    return result;
  } catch (err) {
    console.warn('[Manga Tracker] Erreur AniList (LN) :', err);
    return null;
  }
}

async function fetchAnimeFromAniList(rawTitle) {
  const cacheKey = `anime:${normalizeTitleKey(rawTitle)}`;
  if (videoMetaCache.has(cacheKey)) return videoMetaCache.get(cacheKey);

  try {
    let media = await queryAniListAnimeOnce(rawTitle);

    if (!media && /\b[a-z]{3,}s\b/i.test(rawTitle)) {
      const withApostrophe = rawTitle.replace(/\b([a-z]{3,})s\b/gi, "$1's");
      media = await queryAniListAnimeOnce(withApostrophe);
    }

    if (!media) {
      console.warn('[Manga Tracker] Aucun résultat AniList (ANIME) pour :', rawTitle);
      return null;
    }

    const canonicalTitle = media.title?.english || media.title?.romaji || rawTitle;
    const officialTitles = [
      media.title?.romaji,
      media.title?.english,
      media.title?.native,
      ...(media.synonyms || []),
    ].filter(Boolean);

    const result = {
      id: `anilist_anime_${media.id}`,
      title: canonicalTitle,
      officialTitles,
      episodeDuration: Number(media.duration) > 0 ? Number(media.duration) : null,
      aliases: [rawTitle, ...officialTitles],
      coverUrl: media.coverImage?.large || media.coverImage?.medium || null,
    };

    setVideoMetaCache(cacheKey, result);
    return result;
  } catch (err) {
    console.warn('[Manga Tracker] Erreur AniList (ANIME) :', err);
    return null;
  }
}

async function fetchSeriesFromTVMaze(rawTitle) {
  const cacheKey = `series:${normalizeTitleKey(rawTitle)}`;
  if (videoMetaCache.has(cacheKey)) return videoMetaCache.get(cacheKey);

  try {
    const res = await fetchWithTimeout(
      `https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(rawTitle)}`
    );
    if (!res.ok) return null;

    const show = await res.json();
    const result = {
      id: show?.id ? `tvmaze_${show.id}` : undefined,
      title: show?.name || rawTitle,
      aliases: [rawTitle],
      episodeDuration: Number(show?.averageRuntime || show?.runtime) || null,
      coverUrl: show?.image?.medium || null,
      isJapaneseAnimation: show?.type === 'Animation' && show?.language === 'Japanese',
    };
    setVideoMetaCache(cacheKey, result);
    return result;
  } catch {
    return null;
  }
}

async function handlePageDetected(payload) {
  const { title, chapter, url, type, coverUrl: pageCoverUrl, firstChapter, firstUrl, seriesUrl } = payload;
  const restartMeta = {
    ...(firstChapter ? { firstChapter } : {}),
    ...(firstUrl ? { firstUrl } : {}),
    ...(seriesUrl ? { seriesUrl } : {}),
  };

  if (isVideoStreamingUrl(url)) {
    return { status: 'ignored_video_page' };
  }

  // Bloque tout doublon lecture sur une URL déjà suivie en vidéo (animé, série, film, YouTube)
  const normalizedTargetUrl = String(url || '').split('#')[0].replace(/\/+$/, '');
  if (normalizedTargetUrl) {
    const allMap = await getAllBookmarks();
    const videoMatchOnUrl = Object.values(allMap).some(
      (bm) =>
        bm &&
        VIDEO_TYPES.includes(bm.type) &&
        String(bm.url || '').split('#')[0].replace(/\/+$/, '') === normalizedTargetUrl
    );
    if (videoMatchOnUrl) {
      return { status: 'ignored_video_page' };
    }
  }

  const settings = await getSettings();
  if (isUrlIgnoredBySettings(url, settings)) {
    return { status: 'ignored_domain' };
  }
  const isLightNovel = type === 'ln';
  const isBook = type === 'book';
  const lookupTypes = isBook ? BOOK_TYPES : (isLightNovel ? NOVEL_TYPES : COMIC_TYPES);
  const existing = await findBookmarkByTitle(title, lookupTypes);

  if (existing) {
    const diff = chapter - existing.chapter;
    const isSuspiciousJump = diff > settings.missclickJumpThreshold || diff < 0;

    if (isSuspiciousJump) {
      return {
        status: 'needs_confirmation',
        bookmark: existing,
      };
    }

    if (isBook) {
      if (!settings.enabledCategories.includes('book')) {
        return { status: 'ignored_category' };
      }

      const resolvedBook =
        existing.coverUrl || existing.customCover || pageCoverUrl
          ? null
          : await fetchBookFromOpenLibrary(existing.title);

      const updated = await upsertBookmark({
        id: existing.id,
        title: existing.title,
        chapter,
        url,
        type: 'book',
        aliases: [title],
        ...(!existing.status || (existing.status === 'planning' && Number(chapter) > 0) ? { status: 'watching' } : {}),
        ...restartMeta,
        coverUrl: existing.customCover
          ? existing.coverUrl
          : (existing.coverUrl || pageCoverUrl || resolvedBook?.coverUrl || null),
      });
      await recordReadingActivity({
        bookmarkId: updated.id,
        type: 'book',
        previousChapter: existing.chapter,
        newChapter: updated.chapter,
      });
      return { status: 'updated', bookmark: updated };
    }

    if (isLightNovel) {
      if (!settings.enabledCategories.includes('ln')) {
        return { status: 'ignored_category' };
      }

      const resolvedLn = existing.coverUrl || existing.customCover
        ? null
        : await fetchLightNovelFromAniList(existing.title);

      const updated = await upsertBookmark({
        id: existing.id,
        title: existing.title,
        chapter,
        url,
        type: 'ln',
        aliases: [title, ...(resolvedLn?.aliases || [])],
        ...(!existing.status || (existing.status === 'planning' && Number(chapter) > 0) ? { status: 'watching' } : {}),
        ...restartMeta,
        coverUrl: existing.customCover
          ? existing.coverUrl
          : (existing.coverUrl || resolvedLn?.coverUrl || pageCoverUrl || null),
      });
      await recordReadingActivity({
        bookmarkId: updated.id,
        type: 'ln',
        previousChapter: existing.chapter,
        newChapter: updated.chapter,
      });
      return { status: 'updated', bookmark: updated };
    }
    

    const resolved = await resolveMediaWithAniList(existing.title);
    const finalType = resolved?.mediaType || existing.type || type;

    if (!settings.enabledCategories.includes(finalType)) {
      return { status: 'ignored_category' };
    }

    const updated = await upsertBookmark({
      id: existing.id,
      title: existing.title,
      chapter,
      url,
      type: finalType,
      aliases: [title],
      ...(!existing.status || (existing.status === 'planning' && Number(chapter) > 0) ? { status: 'watching' } : {}),
      ...restartMeta,
      coverUrl: existing.customCover
        ? existing.coverUrl
        : (existing.coverUrl || resolved?.coverUrl || pageCoverUrl || null),
    });
    await recordReadingActivity({
      bookmarkId: updated.id,
      type: updated.type,
      previousChapter: existing.chapter,
      newChapter: updated.chapter,
    });
    return { status: 'updated', bookmark: updated };
  }

  // Nouvelle entrée Livre / BD / Comics / Fanfiction (Wattpad, AO3, etc.)
  if (isBook) {
    if (!settings.enabledCategories.includes('book')) {
      return { status: 'ignored_category' };
    }

    const resolvedBook = pageCoverUrl ? null : await fetchBookFromOpenLibrary(title);
    const slug = normalizeTitleKey(title) || 'unknown';
    const bookmark = await upsertBookmark({
      id: `book_${slug}`,
      title,
      chapter,
      url,
      type: 'book',
      status: 'watching',
      aliases: [title],
      ...restartMeta,
      coverUrl: pageCoverUrl || resolvedBook?.coverUrl || null,
    });
    await recordReadingActivity({
      bookmarkId: bookmark.id,
      type: 'book',
      previousChapter: null,
      newChapter: bookmark.chapter,
    });

    return {
      status: 'created_local',
      bookmark,
    };
  }

  // Nouvelle entrée Light Novel / Web Novel
  if (isLightNovel) {
    if (!settings.enabledCategories.includes('ln')) {
      return { status: 'ignored_category' };
    }

    const resolvedLn = await fetchLightNovelFromAniList(title);
    const slug = normalizeTitleKey(title) || 'unknown';

    const bookmark = await upsertBookmark({
      id: resolvedLn?.id || `ln_${slug}`,
      title: resolvedLn?.canonicalTitle || title,
      chapter,
      url,
      type: 'ln',
      status: 'watching',
      aliases: resolvedLn?.aliases || [title],
      ...restartMeta,
      coverUrl: resolvedLn?.coverUrl || pageCoverUrl || null,
    });
    await recordReadingActivity({
      bookmarkId: bookmark.id,
      type: 'ln',
      previousChapter: null,
      newChapter: bookmark.chapter,
    });

    return {
      status: resolvedLn ? 'created_anilist' : 'created_local',
      bookmark,
    };
  }

  // Nouvelle entrée Manga / Manhwa / Manhua
  const resolved = await resolveMediaWithAniList(title);
  const finalType = resolved?.mediaType || type;

  if (!settings.enabledCategories.includes(finalType)) {
    return { status: 'ignored_category' };
  }

  const bookmark = await upsertBookmark({
    id: resolved?.id,
    title: resolved?.canonicalTitle || title,
    chapter,
    url,
    type: finalType,
    status: 'watching',
    aliases: resolved?.aliases || [title],
    ...restartMeta,
    coverUrl: resolved?.coverUrl || pageCoverUrl || null,
  });
  await recordReadingActivity({
    bookmarkId: bookmark.id,
    type: bookmark.type,
    previousChapter: null,
    newChapter: bookmark.chapter,
  });

  return {
    status: resolved ? 'created_anilist' : 'created_local',
    bookmark,
  };
}

async function handleConfirmUpdate(payload) {
  const { id, title, chapter, url, type, firstChapter, firstUrl, seriesUrl } = payload;
  const bookmarks = await getAllBookmarks();
  const existing = bookmarks[id];
  if (!existing) throw new Error('Bookmark introuvable.');

  const updated = await upsertBookmark({
    id: existing.id,
    title: existing.title,
    chapter,
    url,
    type: existing.type || type,
    aliases: [title],
    ...(!existing.status || (existing.status === 'planning' && Number(chapter) > 0) ? { status: 'watching' } : {}),
    ...(firstChapter ? { firstChapter } : {}),
    ...(firstUrl ? { firstUrl } : {}),
    ...(seriesUrl ? { seriesUrl } : {}),
  });
  await recordReadingActivity({
    bookmarkId: updated.id,
    type: updated.type,
    previousChapter: existing.chapter,
    newChapter: updated.chapter,
  });

  return { status: 'updated_confirmed', bookmark: updated };
}

async function processVideoProgress(payload) {
  const settings = await getSettings();
  if (isUrlIgnoredBySettings(payload?.url, settings)) {
    return null;
  }
  const data = { ...payload };
  const isFallbackVisit = Boolean(data.fallbackVisit);
  delete data.fallbackVisit;
  const rawImdbId = typeof data.imdbId === 'string' && /^tt\d{7,9}$/i.test(data.imdbId.trim())
    ? data.imdbId.trim().toLowerCase()
    : null;
  delete data.imdbId;

  if (rawImdbId) {
    const imdbMeta = await fetchByImdbId(rawImdbId);
    if (imdbMeta) {
      data.id = data.id || imdbMeta.id;
      data.title = imdbMeta.title;
      if (imdbMeta.coverUrl) data.coverUrl = data.coverUrl || imdbMeta.coverUrl;
      if (imdbMeta.type === 'movie' && Number(data.chapter) === 1 && !data.season) {
        data.type = 'movie';
      }
    } else if (/^tt\d{7,9}$/i.test(String(data.title || '').trim())) {
      return null;
    }
  }

  if (data.type && !settings.enabledCategories.includes(data.type)) {
    return null;
  }

  const allMap = data.id ? await getAllBookmarks() : null;
  const scopedTypes =
    data.type === 'youtube'
      ? ['youtube']
      : data.type === 'movie'
        ? ['movie']
        : ['anime', 'series'];

  const baseSeasonTitle = !rawImdbId ? stripSeasonSubtitle(data.title) : '';
  let existing =
    (data.id && allMap?.[data.id]) ||
    (await findBookmarkByTitle(data.title, scopedTypes)) ||
    (baseSeasonTitle ? await findBookmarkByTitle(baseSeasonTitle, scopedTypes) : null) ||
    (await findBookmarkByVideoUrl(data.url, data.title, scopedTypes));

  const isLegacyFallback = Boolean(existing && !existing.coverUrl && existing.type === 'series');

  if (existing) {
    data.id = existing.id;
    data.aliases = [payload.title, existing.title];
    if (!isLegacyFallback) {
      data.title = existing.title;
      data.type = existing.type;
      data.coverUrl = existing.customCover
        ? existing.coverUrl
        : (existing.coverUrl || payload.coverUrl || null);
    }
    if (isFallbackVisit) {
      const sameEpisode =
        data.type === 'movie' ||
        (Number(data.chapter) === Number(existing.chapter) &&
          Number(data.season || 0) === Number(existing.season || 0));
      const sameSeasonAhead =
        data.type !== 'movie' &&
        Number(existing.season || 1) === Number(data.season || 1) &&
        Number(existing.chapter) > Number(data.chapter);

      if (sameSeasonAhead) {
        return existing;
      }
      if (sameEpisode) {
        if (Number(existing.timestamp) > 0) {
          data.timestamp = existing.timestamp;
          data.duration = existing.duration || data.duration;
        }
        data.chapter = existing.chapter || data.chapter;
        data.episodeCompleted = Boolean(existing.episodeCompleted);
      }
    }
  }

  const skipExternalTvLookup = data.type === 'movie' || data.type === 'youtube';

  // Pour les films, privilégie systématiquement l'affiche HD officielle via IMDb
  const hasOfficialMoviePoster = /media-amazon\.com|image\.tmdb\.org/i.test(data.coverUrl || '');
  if (data.type === 'movie' && !existing?.customCover && (!hasOfficialMoviePoster || !existing)) {
    const movieMeta = await fetchMovieFromImdb(data.title);
    if (movieMeta) {
      if (!existing && movieMeta.id) data.id = movieMeta.id;
      if (movieMeta.coverUrl) data.coverUrl = movieMeta.coverUrl;
      data.aliases = [...(data.aliases || []), ...(movieMeta.aliases || [])];
    }
  }

  if (!skipExternalTvLookup && (!existing || (!data.coverUrl && !existing.customCover))) {
    let meta = null;

    if (data.type === 'anime') {
      meta = await fetchAnimeFromAniList(data.title);
    } else {
      const tvMeta = await fetchSeriesFromTVMaze(data.title);

      if (!tvMeta || tvMeta.isJapaneseAnimation) {
        const animeMeta = await fetchAnimeFromAniList(data.title);
        if (
          animeMeta &&
          (tvMeta?.isJapaneseAnimation || isTitleCloseMatch(data.title, animeMeta.officialTitles))
        ) {
          data.type = 'anime';
          meta = animeMeta;
        } else {
          meta = tvMeta;
        }
      } else {
        meta = tvMeta;
      }
    }

    if (meta) {
      if (!existing && meta.title) {
        const metaMatch = await findBookmarkByTitle(meta.title, scopedTypes);
        if (metaMatch) {
          existing = metaMatch;
          data.id = metaMatch.id;
          data.title = metaMatch.title;
          data.type = metaMatch.type;
        }
      }
      if (!existing && meta.id) data.id = meta.id;
      if ((!existing || isLegacyFallback) && meta.title) data.title = meta.title;
      data.aliases = [...(data.aliases || []), ...(meta.aliases || [])];
      if (meta.coverUrl) data.coverUrl = meta.coverUrl;
      if (meta.episodeDuration) data.episodeDuration = meta.episodeDuration;
    }
  }

  if (!data.id) {
    const slug = normalizeTitleKey(data.title) || 'unknown';
    data.id = `video_${data.type}_${slug}`;
  }

  const isVideoFinished = isFallbackVisit && existing
    ? Boolean(existing.episodeCompleted)
    : Number(data.duration) > 0 && Number(data.timestamp) / Number(data.duration) >= 0.90;

  data.episodeCompleted = isVideoFinished;

  // Passe automatiquement en "completed" pour un film terminé, sinon "watching" si nouveau
  if (data.type === 'movie' && isVideoFinished) {
    data.status = 'completed';
  } else if (!existing?.status) {
    data.status = 'watching';
  }

  const saved = await upsertBookmark(data);

  if (!(isFallbackVisit && existing)) {
    await recordVideoActivity({
      bookmarkId: saved.id,
      type: saved.type,
      season: saved.season,
      episode: saved.chapter,
      timestamp: saved.timestamp,
      duration: saved.duration,
      episodeCompleted: saved.episodeCompleted,
    });
  }

  triggerAniListSync(saved);
  return saved;
}

function handleVideoProgress(payload) {
  const job = videoUpdateQueue.then(() => processVideoProgress(payload));
  videoUpdateQueue = job.catch(() => {});
  return job;
}

function normalizeChapterUrlForMatch(rawUrl) {
  try {
    const u = new URL(rawUrl);
    u.hash = '';
    ['utm_source', 'utm_medium', 'utm_campaign', 'fbclid', 'ref'].forEach((p) =>
      u.searchParams.delete(p)
    );
    u.pathname = u.pathname.replace(/\/+$/, '') || '/';
    if (u.hostname.toLowerCase().includes('mangadex.org')) {
      u.pathname = u.pathname.replace(/(\/chapter\/[0-9a-f-]{36})\/\d+$/i, '$1');
    }
    return `${u.origin.toLowerCase()}${u.pathname}${u.search}`;
  } catch {
    return String(rawUrl || '').split('#')[0].replace(/\/+$/, '');
  }
}

async function handleChapterProgress({ url, progress }) {
  const num = Number(progress);
  if (!url || !Number.isFinite(num)) return { updated: false };

  const rawPct = Math.max(0, Math.min(100, Math.round(num)));
  const normalizedPct = rawPct >= 95 ? 100 : rawPct;

  const targetKey = normalizeChapterUrlForMatch(url);
  const all = await getAllBookmarks();

  const match = Object.values(all).find(
    (bm) =>
      bm.type !== 'anime' &&
      bm.type !== 'series' &&
      normalizeChapterUrlForMatch(bm.url) === targetKey
  );

  if (!match) return { updated: false };
  if (Number(match.chapterProgress || 0) === normalizedPct) return { updated: false };

  await upsertBookmark({
    ...match,
    chapterProgress: normalizedPct,
  });

  return { updated: true, progress: normalizedPct };
}


const RELEASE_CACHE_KEY = 'release_cache_v1';
const RELEASING_CACHE_TTL_MS = 6 * 60 * 60 * 1000;        // 6 h pour les œuvres en cours
const FINISHED_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;    // 7 jours pour les œuvres terminées
const MAX_REFRESH_PER_OPEN = 20;

const ANILIST_AIRING_QUERY = `
  query ($search: String, $id: Int) {
    Media(id: $id, search: $search, type: ANIME) {
      id
      status
      episodes
      nextAiringEpisode {
        episode
        airingAt
      }
    }
  }
`;

async function getReleaseCache() {
  const res = await chrome.storage.local.get(RELEASE_CACHE_KEY);
  const raw = res?.[RELEASE_CACHE_KEY];
  return raw && typeof raw === 'object' ? raw : {};
}

async function saveReleaseCache(cache) {
  await chrome.storage.local.set({ [RELEASE_CACHE_KEY]: cache });
}

function extractAniListId(bm) {
  const match = String(bm?.id || '').match(/anilist(?:_anime)?[_:](\d+)/i);
  return match ? Number(match[1]) : null;
}

async function fetchLastAiredEpisodeFromAniList(mediaId) {
  if (!mediaId) return 0;
  const query = `
    query ($id: Int) {
      Page(page: 1, perPage: 1) {
        airingSchedules(mediaId: $id, notYetAired: false, sort: EPISODE_DESC) {
          episode
        }
      }
    }
  `;
  try {
    const res = await fetchWithTimeout('https://graphql.anilist.co', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ query, variables: { id: mediaId } }),
    });
    if (!res.ok) return 0;
    const json = await res.json();
    return Number(json?.data?.Page?.airingSchedules?.[0]?.episode) || 0;
  } catch {
    return 0;
  }
}

async function fetchAniListReleaseInfo(bm) {
  const id = extractAniListId(bm);
  const variables = id ? { id } : { search: bm.title };

  const res = await fetchWithTimeout('https://graphql.anilist.co', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ query: ANILIST_AIRING_QUERY, variables }),
  });

  if (!res.ok) return null;

  const json = await res.json();
  const media = json?.data?.Media;
  if (!media) return null;

  const isReleasing = media.status === 'RELEASING';
  const nextEpNum = Number(media.nextAiringEpisode?.episode) || 0;
  const nextAirAt = Number(media.nextAiringEpisode?.airingAt)
    ? Number(media.nextAiringEpisode.airingAt) * 1000
    : null;

  let latestAiredEpisode = 0;
  if (isReleasing) {
    latestAiredEpisode =
      nextEpNum > 1 ? nextEpNum - 1 : await fetchLastAiredEpisodeFromAniList(media.id);
  }

  return {
    source: 'anilist',
    isReleasing,
    latestAiredEpisode,
    nextEpisode: isReleasing && nextEpNum > 0 ? nextEpNum : null,
    nextAirDate: isReleasing ? nextAirAt : null,
    checkedAt: Date.now(),
  };
}

async function fetchTVMazeReleaseInfo(bm) {
  let show = null;

  try {
    const imdbMatch = String(bm?.id || '').match(/(tt\d+)/i);
    if (imdbMatch) {
      const r = await fetchWithTimeout(
        `https://api.tvmaze.com/lookup/shows?imdb=${encodeURIComponent(imdbMatch[1])}`
      );
      if (r.ok) show = await r.json();
    }

    if (!show && bm?.title) {
      const r = await fetchWithTimeout(
        `https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(bm.title)}`
      );
      if (r.ok) show = await r.json();
    }
  } catch {
    return null;
  }

  if (!show) return null;

  let latestEpisode = 0;
  let nextEpisode = null;
  let nextAirDate = null;

  const prevHref = show?._links?.previousepisode?.href;
  const nextHref = show?._links?.nextepisode?.href;

  if (prevHref) {
    try {
      const safePrevUrl = sanitizeUrl(String(prevHref).replace(/^http:/i, 'https:'));
      if (safePrevUrl) {
        const prevRes = await fetchWithTimeout(safePrevUrl);
        if (prevRes.ok) {
          const prevEp = await prevRes.json();
          latestEpisode = Number(prevEp?.number) || 0;
        }
      }
    } catch {
      // Ignore
    }
  }

  if (nextHref) {
    try {
      const safeNextUrl = sanitizeUrl(String(nextHref).replace(/^http:/i, 'https:'));
      if (safeNextUrl) {
        const nextRes = await fetchWithTimeout(safeNextUrl);
        if (nextRes.ok) {
          const nextEp = await nextRes.json();
          nextEpisode = Number(nextEp?.number) || null;
          if (nextEp?.airstamp) {
            const ts = Date.parse(nextEp.airstamp);
            if (Number.isFinite(ts)) nextAirDate = ts;
          }
          if (!latestEpisode && nextEpisode && nextEpisode > 1) {
            latestEpisode = nextEpisode - 1;
          }
        }
      }
    } catch {
      // Ignore
    }
  }

  const isReleasing = show.status === 'Running';

  return {
    source: 'tvmaze',
    isReleasing,
    latestAiredEpisode: isReleasing ? latestEpisode : 0,
    nextEpisode: isReleasing ? nextEpisode : null,
    nextAirDate: isReleasing ? nextAirDate : null,
    checkedAt: Date.now(),
  };
}

export async function refreshReleaseBadges({ force = false } = {}) {
  const allDict = await getAllBookmarks();
  const candidates = Object.values(allDict)
    .filter(
      (bm) =>
        (bm.type === 'anime' || bm.type === 'series') &&
        bm.status !== 'completed' &&
        Boolean(bm.title)
    )
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

  

  const cache = await getReleaseCache();
  const now = Date.now();
  let refreshed = 0;

  for (const bm of candidates) {
    if (refreshed >= MAX_REFRESH_PER_OPEN) break;

    const cached = cache[bm.id];
    const hasNewSchema = cached && typeof cached.isReleasing === 'boolean';
    const ttl = cached?.isReleasing ? RELEASING_CACHE_TTL_MS : FINISHED_CACHE_TTL_MS;
    const isFresh = hasNewSchema && now - (cached.checkedAt || 0) < ttl;
    if (!force && isFresh) continue;

    const info =
      bm.type === 'anime'
        ? await fetchAniListReleaseInfo(bm)
        : await fetchTVMazeReleaseInfo(bm);

    if (info) {
      cache[bm.id] = info;
      refreshed++;
      // Petite pause pour ménager les APIs publiques
      await new Promise((r) => setTimeout(r, 250));
    }
  }

  if (refreshed > 0) {
    await saveReleaseCache(cache);
  }

  return cache;
}

// =========================================================
// RADAR NOUVELLES SAISONS & SUITES (sequel_radar_v1)
// =========================================================
const SEQUEL_RADAR_KEY = 'sequel_radar_v1';
const SEQUEL_RADAR_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_SEQUEL_REFRESH_PER_OPEN = 20;

const ANILIST_SEQUEL_QUERY = `
  query ($search: String, $id: Int) {
    Media(id: $id, search: $search, type: ANIME) {
      id
      relations {
        edges {
          relationType
          node {
            id
            type
            format
            status
            title { romaji english }
            coverImage { large medium }
            season
            seasonYear
            startDate { year month day }
            episodes
            siteUrl
          }
        }
      }
    }
  }
`;

async function getSequelRadarCache() {
  const res = await chrome.storage.local.get(SEQUEL_RADAR_KEY);
  const raw = res?.[SEQUEL_RADAR_KEY];
  if (raw && typeof raw === 'object' && raw.bySourceId && typeof raw.bySourceId === 'object') {
    return raw;
  }
  return { bySourceId: {}, items: [], checkedAt: 0 };
}

async function fetchAniListSequels(bm) {
  const id = extractAniListId(bm);
  const variables = id ? { id } : { search: bm.title };
  try {
    const res = await fetchWithTimeout('https://graphql.anilist.co', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ query: ANILIST_SEQUEL_QUERY, variables }),
    });
    if (!res.ok) return null;
    const json = await res.json();
    const edges = json?.data?.Media?.relations?.edges;
    if (!Array.isArray(edges)) return [];
    const allowedFormats = new Set(['TV', 'TV_SHORT', 'MOVIE', 'ONA', 'OVA']);
    const currentYear = new Date().getFullYear();
    const sequels = [];
    for (const edge of edges) {
      if (edge?.relationType !== 'SEQUEL') continue;
      const node = edge.node;
      if (!node || node.type !== 'ANIME' || !allowedFormats.has(node.format)) continue;
      const year = Number(node.startDate?.year || node.seasonYear || 0) || null;
      const keep =
        node.status === 'RELEASING' ||
        node.status === 'NOT_YET_RELEASED' ||
        (node.status === 'FINISHED' && year && year >= currentYear - 1);
      if (!keep) continue;
      const title = String(node.title?.english || node.title?.romaji || '').trim();
      if (!title) continue;
      sequels.push({
        id: Number(node.id),
        title,
        format: node.format,
        status: node.status,
        coverUrl: node.coverImage?.large || node.coverImage?.medium || null,
        season: node.season || null,
        year,
        episodes: Number(node.episodes) || null,
        siteUrl: node.siteUrl || `https://anilist.co/anime/${node.id}`,
      });
    }
    return sequels;
  } catch {
    return null;
  }
}

export async function refreshSequelRadar({ force = false } = {}) {
  const allDict = await getAllBookmarks();
  const allList = Object.values(allDict);
  const sources = allList
    .filter(
      (bm) =>
        bm.type === 'anime' &&
        (bm.status === 'completed' || bm.status === 'on_hold') &&
        Boolean(bm.title)
    )
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

  const cache = await getSequelRadarCache();
  const bySourceId = { ...(cache.bySourceId || {}) };
  const now = Date.now();
  let refreshed = 0;

  for (const bm of sources) {
    if (refreshed >= MAX_SEQUEL_REFRESH_PER_OPEN) break;
    const entry = bySourceId[bm.id];
    const isFresh = entry && now - (entry.checkedAt || 0) < SEQUEL_RADAR_TTL_MS;
    if (!force && isFresh) continue;
    const sequels = await fetchAniListSequels(bm);
    if (sequels !== null) {
      bySourceId[bm.id] = { sourceTitle: bm.title, sequels, checkedAt: now };
      refreshed++;
      await new Promise((r) => setTimeout(r, 250));
    }
  }

  // Filter out sequels already present in library & deduplicate by sequel AniList ID
  const existingAnimeIds = new Set();
  const existingAnimeTitles = new Set();
  for (const bm of allList) {
    if (bm.type !== 'anime') continue;
    const aid = extractAniListId(bm) || Number(bm.anilistId) || 0;
    if (aid > 0) existingAnimeIds.add(aid);
    for (const t of [bm.title, ...(bm.aliases || [])]) {
      const k = normalizeTitleKey(t);
      if (k) existingAnimeTitles.add(k);
    }
  }

  const seenSequelIds = new Set();
  const items = [];
  for (const bm of sources) {
    const entry = bySourceId[bm.id];
    if (!entry || !Array.isArray(entry.sequels)) continue;
    for (const seq of entry.sequels) {
      if (!seq?.id || seenSequelIds.has(seq.id)) continue;
      if (existingAnimeIds.has(seq.id)) continue;
      if (existingAnimeTitles.has(normalizeTitleKey(seq.title))) continue;
      seenSequelIds.add(seq.id);
      items.push({
        ...seq,
        sourceId: bm.id,
        sourceTitle: bm.title,
      });
    }
  }

  const statusRank = { RELEASING: 0, NOT_YET_RELEASED: 1, FINISHED: 2 };
  items.sort((a, b) => {
    const ra = statusRank[a.status] ?? 3;
    const rb = statusRank[b.status] ?? 3;
    if (ra !== rb) return ra - rb;
    if (a.status === 'NOT_YET_RELEASED') {
      return (a.year || 9999) - (b.year || 9999);
    }
    return (b.year || 0) - (a.year || 0);
  });

  const nextCache = { bySourceId, items: items.slice(0, 40), checkedAt: now };
  await chrome.storage.local.set({ [SEQUEL_RADAR_KEY]: nextCache });
  return nextCache;
}

// =========================================================
// BOUCLIER ANTI-SPOIL INTELLIGENT (spoiler_index_v1)
// =========================================================
const SPOILER_INDEX_KEY = 'spoiler_index_v1';
const SPOILER_INDEX_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_SPOILER_REFRESH_PER_PASS = 30;
const SPOILER_GENERIC_WORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'your', 'into', 'over',
  'after', 'before', 'life', 'love', 'world', 'time', 'girl', 'boy', 'king',
  'hero', 'dark', 'blue', 'black', 'white', 'red', 'zero', 'home', 'days',
  'story', 'tales', 'diary', 'quest', 'magic', 'blade', 'sword', 'star', 'moon',
  'anime', 'manga', 'novel', 'movie', 'series', 'season', 'chapter', 'episode',
]);
const SPOILER_COMMON_FIRST_NAMES = new Set([
  'light', 'power', 'max', 'claire', 'anna', 'alice', 'emma', 'luna', 'john',
  'jack', 'mark', 'alex', 'mike', 'sara', 'maya', 'mina', 'hana', 'yuki', 'sora',
  'kai', 'ren', 'rei', 'ryo', 'ken', 'jin', 'jun', 'mei', 'mio', 'yui', 'rin',
  'aoi', 'leo', 'eli', 'ace', 'roy', 'ray', 'eve', 'ada', 'noah', 'eric', 'luke',
]);

const ANILIST_SPOILER_META_QUERY = `
  query ($search: String, $id: Int, $type: MediaType) {
    Media(id: $id, search: $search, type: $type) {
      id
      title { romaji english native }
      synonyms
      characters(sort: FAVOURITES_DESC, perPage: 8) {
        nodes {
          name { full first last alternative }
        }
      }
    }
  }
`;

function normalizeSpoilerToken(raw) {
  return String(raw || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}\s'-]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function compactSpoilerTag(raw) {
  return normalizeSpoilerToken(raw).replace(/[^\p{L}\p{N}]+/gu, '');
}

function squeezeSpoilerRepeats(raw) {
  return String(raw || '').replace(/([a-z])\1+/g, '$1');
}

function buildAutoAcronym(title) {
  const words = normalizeSpoilerToken(title)
    .split(/\s+/)
    .filter((w) => w.length > 0);
  if (words.length < 3 || words.length > 7) return '';
  const ac = words.map((w) => w[0]).join('');
  if (ac.length >= 3 && ac.length <= 6 && !SPOILER_GENERIC_WORDS.has(ac)) {
    return ac;
  }
  return '';
}

function buildSpoilerRulesForBookmark(bm, anilistMedia = null) {
  const strictSet = new Set();
  const contextSet = new Set();
  const hashtagSet = new Set();

  const rawTitles = new Set([bm.title, ...(Array.isArray(bm.aliases) ? bm.aliases : [])]);
  if (anilistMedia?.title) {
    if (anilistMedia.title.english) rawTitles.add(anilistMedia.title.english);
    if (anilistMedia.title.romaji) rawTitles.add(anilistMedia.title.romaji);
    if (anilistMedia.title.native) rawTitles.add(anilistMedia.title.native);
  }
  if (Array.isArray(anilistMedia?.synonyms)) {
    for (const s of anilistMedia.synonyms.slice(0, 10)) rawTitles.add(s);
  }

  for (const rt of rawTitles) {
    const clean = String(rt || '').trim();
    if (!clean) continue;
    const norm = normalizeSpoilerToken(clean);
    if (!norm) continue;
    const hasNonLatin = /[^\u0000-\u007f]/.test(norm);

    // Colon prefix (e.g., "Orb: On the Movements of the Earth" -> "orb")
    const colonIdx = clean.indexOf(':');
    if (colonIdx > 0) {
      const prefix = normalizeSpoilerToken(clean.slice(0, colonIdx));
      if (prefix.length >= 3 && prefix.length <= 16 && !SPOILER_GENERIC_WORDS.has(prefix)) {
        if (prefix.length >= 6) strictSet.add(prefix);
        else contextSet.add(prefix);
        const tag = compactSpoilerTag(prefix);
        if (tag.length >= 3) hashtagSet.add(tag);
      }
    }

    if ((norm.length >= 5 || (hasNonLatin && norm.length >= 2)) && !SPOILER_GENERIC_WORDS.has(norm)) {
      strictSet.add(norm);
      if (norm.length >= 7 && !hasNonLatin) {
        const squeezed = squeezeSpoilerRepeats(norm);
        if (squeezed !== norm && squeezed.length >= 5) strictSet.add(squeezed);
      }
    } else if (norm.length >= 3 && norm.length <= 4 && !SPOILER_GENERIC_WORDS.has(norm)) {
      contextSet.add(norm);
    }

    const fullTag = compactSpoilerTag(norm);
    if ((fullTag.length >= 5 || (hasNonLatin && fullTag.length >= 2)) && fullTag.length <= 40) {
      hashtagSet.add(fullTag);
      if (fullTag.length >= 7 && !hasNonLatin) {
        const sqTag = squeezeSpoilerRepeats(fullTag);
        if (sqTag !== fullTag) hashtagSet.add(sqTag);
      }
    }

    // Article-stripped variant (e.g., "The Vermilion Mask" -> "vermilion mask" & #vermilionmask)
    const stripped = norm.replace(/^(?:the|a|an|le|la|les|l['’])\s+/i, '').trim();
    if (stripped && stripped !== norm && !SPOILER_GENERIC_WORDS.has(stripped)) {
      if (stripped.length >= 5) {
        strictSet.add(stripped);
        if (stripped.length >= 7 && !hasNonLatin) {
          const sqStripped = squeezeSpoilerRepeats(stripped);
          if (sqStripped !== stripped && sqStripped.length >= 5) strictSet.add(sqStripped);
        }
      }
      const strippedTag = compactSpoilerTag(stripped);
      if (strippedTag.length >= 5 && strippedTag.length <= 40) {
        hashtagSet.add(strippedTag);
        if (strippedTag.length >= 7 && !hasNonLatin) {
          const sqTag = squeezeSpoilerRepeats(strippedTag);
          if (sqTag !== strippedTag) hashtagSet.add(sqTag);
        }
      }
    }

    const ac = buildAutoAcronym(clean);
    if (ac) {
      contextSet.add(ac);
      hashtagSet.add(ac);
    }
  }

  // Characters from AniList (top 8 by favorites)
  const charNodes = anilistMedia?.characters?.nodes;
  if (Array.isArray(charNodes)) {
    for (const ch of charNodes.slice(0, 8)) {
      const nameObj = ch?.name;
      if (!nameObj) continue;
      const full = normalizeSpoilerToken(nameObj.full);
      if (full && full.includes(' ') && full.length >= 6) {
        strictSet.add(full);
        const cTag = compactSpoilerTag(full);
        if (cTag.length >= 6) hashtagSet.add(cTag);
      }
      const singleCandidates = [
        nameObj.first,
        ...(Array.isArray(nameObj.alternative) ? nameObj.alternative.slice(0, 2) : []),
      ];
      for (const sc of singleCandidates) {
        const sNorm = normalizeSpoilerToken(sc);
        if (!sNorm || sNorm.length < 3) continue;
        if (sNorm.includes(' ')) {
          if (sNorm.length >= 6) strictSet.add(sNorm);
          continue;
        }
        if (sNorm.length >= 6 && !SPOILER_COMMON_FIRST_NAMES.has(sNorm) && !SPOILER_GENERIC_WORDS.has(sNorm)) {
          strictSet.add(sNorm);
        } else if (sNorm.length >= 3 && !SPOILER_GENERIC_WORDS.has(sNorm)) {
          contextSet.add(sNorm);
        }
      }
    }
  }

  // Don't duplicate strict terms in context terms
  for (const s of strictSet) contextSet.delete(s);

  return {
    id: bm.id,
    title: bm.title,
    strictTerms: Array.from(strictSet).slice(0, 35),
    contextTerms: Array.from(contextSet).slice(0, 25),
    hashtags: Array.from(hashtagSet).slice(0, 25),
    enriched: Boolean(anilistMedia),
    updatedAt: Date.now(),
  };
}

async function fetchAniListSpoilerMeta(bm) {
  const mediaType = bm.type === 'anime' ? 'ANIME' : 'MANGA';
  const id = extractAniListId(bm) || Number(bm.anilistId) || 0;
  const variables = id > 0 ? { id, type: mediaType } : { search: bm.title, type: mediaType };
  try {
    const res = await fetchWithTimeout('https://graphql.anilist.co', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ query: ANILIST_SPOILER_META_QUERY, variables }),
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data?.Media || null;
  } catch {
    return null;
  }
}

export async function refreshSpoilerIndex({ force = false } = {}) {
  const [settings, allDict, stored] = await Promise.all([
    getSettings(),
    getAllBookmarks(),
    chrome.storage.local.get(SPOILER_INDEX_KEY),
  ]);
  const prev = stored?.[SPOILER_INDEX_KEY];
  const entries = prev?.entries && typeof prev.entries === 'object' ? { ...prev.entries } : {};
  if (!settings.spoilerShieldEnabled) {
    return prev || { entries, updatedAt: 0 };
  }

  const excluded = new Set(settings.spoilerExcludedIds || []);
  const activeTypes = new Set(['anime', 'manga', 'manhwa', 'manhua', 'ln', 'series', 'movie', 'book']);
  const enrichableTypes = new Set(['anime', 'manga', 'manhwa', 'manhua', 'ln']);
  const activeList = Object.values(allDict).filter(
    (bm) =>
      bm &&
      bm.id &&
      bm.title &&
      activeTypes.has(bm.type) &&
      bm.status !== 'completed' &&
      bm.status !== 'dropped' &&
      !excluded.has(bm.id)
  );

  const activeIds = new Set(activeList.map((bm) => bm.id));
  for (const key of Object.keys(entries)) {
    if (!activeIds.has(key)) delete entries[key];
  }

  const now = Date.now();
  let enrichedCount = 0;

  for (const bm of activeList) {
    const existing = entries[bm.id];
    const isFresh =
      existing &&
      existing.title === bm.title &&
      now - (existing.updatedAt || 0) < SPOILER_INDEX_TTL_MS &&
      (existing.enriched || !enrichableTypes.has(bm.type));

    if (!force && isFresh) continue;

    if (enrichableTypes.has(bm.type) && enrichedCount < MAX_SPOILER_REFRESH_PER_PASS) {
      const media = await fetchAniListSpoilerMeta(bm);
      entries[bm.id] = buildSpoilerRulesForBookmark(bm, media);
      enrichedCount++;
      await new Promise((r) => setTimeout(r, 250));
    } else if (!existing || existing.title !== bm.title) {
      entries[bm.id] = buildSpoilerRulesForBookmark(bm, null);
    }
  }

  const next = { entries, updatedAt: now };
  await chrome.storage.local.set({ [SPOILER_INDEX_KEY]: next });
  return next;
}

let autoSyncTimer = null;

function scheduleAutoSync() {
  if (isApplyingRemoteSync()) return;
  clearTimeout(autoSyncTimer);
  autoSyncTimer = setTimeout(() => {
    syncNow().catch(() => {});
  }, 2500);
}

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== 'local') return;
  if (changes.bookmarks_v1 || changes.settings_v1) {
    scheduleAutoSync();
  }
});

// ==========================================================================
// Moteur Audio Studio persistant (Chrome Offscreen + Firefox Background DOM)
// ==========================================================================
const CINEMA_AUDIO_STATE_KEY = 'cinema_audio_state_v1';
const OFFSCREEN_AUDIO_URL = 'offscreen/audio-player.html';

let audioState = {
  playing: false,
  loading: false,
  stationId: 'lofi',
  streamIndex: 0,
  streamCount: 3,
  streamLabel: 'SomaFM Fluid',
  volume: 55,
  error: null,
  ownerTabId: null,
  ownerHost: '',
};

let ffAudioEl = null;
let ffStreamIdx = 0;
let ffFailoverAttempts = 0;
let readerLeaveGraceTimer = null;

function getHostFromUrl(rawUrl) {
  try {
    return new URL(rawUrl).hostname.toLowerCase();
  } catch {
    return '';
  }
}

function cancelReaderLeaveTimer() {
  if (readerLeaveGraceTimer) {
    clearTimeout(readerLeaveGraceTimer);
    readerLeaveGraceTimer = null;
  }
}

async function getLiveAudioState() {
  if (audioState.playing || audioState.loading || audioState.ownerTabId !== null) {
    return audioState;
  }
  try {
    const res = await chrome.storage.local.get(CINEMA_AUDIO_STATE_KEY);
    if (res?.[CINEMA_AUDIO_STATE_KEY]) {
      audioState = { ...audioState, ...res[CINEMA_AUDIO_STATE_KEY] };
    }
  } catch {
    // Silencieux
  }
  return audioState;
}

async function persistAudioState(nextState) {
  audioState = { ...audioState, ...nextState };
  try {
    await chrome.storage.local.set({ [CINEMA_AUDIO_STATE_KEY]: audioState });
  } catch {
    // Silencieux
  }
}

async function stopCinemaAudioAndClearOwner() {
  cancelReaderLeaveTimer();
  audioState.ownerTabId = null;
  audioState.ownerHost = '';
  try {
    await dispatchCinemaAudioCommand('AUDIO_STOP');
  } catch {
    // Silencieux
  }
  await persistAudioState({
    playing: false,
    loading: false,
    error: null,
    ownerTabId: null,
    ownerHost: '',
  });
}

function scheduleReaderLeaveStop(delayMs = 6000) {
  cancelReaderLeaveTimer();
  readerLeaveGraceTimer = setTimeout(() => {
    readerLeaveGraceTimer = null;
    if (audioState.playing || audioState.loading) {
      stopCinemaAudioAndClearOwner();
    }
  }, delayMs);
}

chrome.tabs?.onRemoved?.addListener((tabId) => {
  getLiveAudioState().then((st) => {
    if (st.ownerTabId === tabId && (st.playing || st.loading)) {
      stopCinemaAudioAndClearOwner();
    }
  });
});

chrome.tabs?.onUpdated?.addListener((tabId, changeInfo) => {
  getLiveAudioState().then((st) => {
    if (st.ownerTabId !== tabId || (!st.playing && !st.loading)) return;
    if (changeInfo.url) {
      const nextHost = getHostFromUrl(changeInfo.url);
      if (!nextHost || (st.ownerHost && nextHost !== st.ownerHost)) {
        // L'utilisateur a quitté le site de lecture -> arrêt immédiat
        stopCinemaAudioAndClearOwner();
      } else {
        // Même site : on laisse 6s au chapitre suivant pour se monter
        scheduleReaderLeaveStop(6000);
      }
    } else if (changeInfo.status === 'loading') {
      scheduleReaderLeaveStop(6000);
    }
  });
});

async function hasOffscreenAudioDoc() {
  if (!chrome.offscreen?.createDocument) return false;
  if (!chrome.runtime.getContexts) return false;
  const fullUrl = chrome.runtime.getURL(OFFSCREEN_AUDIO_URL);
  const contexts = await chrome.runtime.getContexts({
    contextTypes: ['OFFSCREEN_DOCUMENT'],
    documentUrls: [fullUrl],
  });
  return contexts.length > 0;
}

async function ensureOffscreenAudioDoc() {
  if (!chrome.offscreen?.createDocument) return false;
  if (await hasOffscreenAudioDoc()) return true;
  try {
    await chrome.offscreen.createDocument({
      url: OFFSCREEN_AUDIO_URL,
      reasons: ['AUDIO_PLAYBACK'],
      justification: 'Play ad-free ambient reading radio in Cinema Mode across chapters.',
    });
  } catch (err) {
    if (!String(err?.message || '').includes('single offscreen')) {
      throw err;
    }
  }
  return true;
}

function ffTryFailover(errCode) {
  if (!audioState.playing && !audioState.loading) return;
  const st = getStationById(audioState.stationId);
  ffFailoverAttempts++;
  if (ffFailoverAttempts < st.streams.length) {
    ffStreamIdx = (ffStreamIdx + 1) % st.streams.length;
    ffPlayStream(st.id, ffStreamIdx);
  } else {
    persistAudioState({ playing: false, loading: false, error: errCode });
  }
}

function ffPlayStream(stationId, idx) {
  const station = getStationById(stationId);
  const entry = station.streams[idx] || station.streams[0];
  if (!ffAudioEl) {
    ffAudioEl = new Audio();
    ffAudioEl.preload = 'none';
    ffAudioEl.addEventListener('playing', () => {
      ffFailoverAttempts = 0;
      persistAudioState({ playing: true, loading: false, error: null });
    });
    ffAudioEl.addEventListener('error', () => {
      ffTryFailover('stream_unavailable');
    });
  }
  persistAudioState({
    stationId: station.id,
    streamIndex: idx,
    streamCount: station.streams.length,
    streamLabel: entry.label,
    loading: true,
    playing: false,
    error: null,
  });
  ffAudioEl.pause();
  ffAudioEl.src = entry.url;
  ffAudioEl.volume = Math.max(0, Math.min(1, (Number(audioState.volume) || 55) / 100));
  ffAudioEl.load();
  ffAudioEl.play().catch(() => {
    ffTryFailover('playback_failed');
  });
}

async function dispatchCinemaAudioCommand(type, payload = {}) {
  if (chrome.offscreen?.createDocument) {
    if (type === 'AUDIO_GET_STATE') {
      const exists = await hasOffscreenAudioDoc();
      if (!exists) return { ok: true, state: { ...audioState, playing: false, loading: false } };
    } else if (type === 'AUDIO_STOP') {
      const exists = await hasOffscreenAudioDoc();
      if (!exists) return { ok: true, state: { ...audioState, playing: false, loading: false } };
    } else {
      await ensureOffscreenAudioDoc();
    }
    return chrome.runtime.sendMessage({
      target: 'offscreen-audio',
      type,
      ...payload,
    });
  }

  if (typeof Audio === 'undefined') return { ok: false, error: 'Audio unavailable' };

  if (type === 'AUDIO_PLAY') {
    const stationId = payload.stationId || audioState.stationId || 'lofi';
    const station = getStationById(stationId);
    const volume = payload.volume !== undefined ? payload.volume : audioState.volume;
    ffStreamIdx = ((Number(payload.streamIndex) || 0) % station.streams.length + station.streams.length) % station.streams.length;
    ffFailoverAttempts = 0;
    audioState.volume = volume;
    ffPlayStream(stationId, ffStreamIdx);
    return { ok: true, state: audioState };
  }
  if (type === 'AUDIO_NEXT_STREAM') {
    const station = getStationById(audioState.stationId);
    ffStreamIdx = (ffStreamIdx + 1) % station.streams.length;
    ffFailoverAttempts = 0;
    ffPlayStream(station.id, ffStreamIdx);
    return { ok: true, state: audioState };
  }
  if (type === 'AUDIO_STOP') {
    ffFailoverAttempts = 0;
    if (ffAudioEl) {
      ffAudioEl.pause();
      ffAudioEl.removeAttribute('src');
      ffAudioEl.load();
    }
    await persistAudioState({ playing: false, loading: false, error: null });
    return { ok: true, state: audioState };
  }
  if (type === 'AUDIO_VOLUME') {
    const vol = Math.max(0, Math.min(100, Math.round(Number(payload.volume) || 55)));
    if (ffAudioEl) ffAudioEl.volume = vol / 100;
    await persistAudioState({ volume: vol });
    return { ok: true, state: audioState };
  }
  if (type === 'AUDIO_GET_STATE') {
    return { ok: true, state: audioState };
  }
  return { ok: false };
}

function isExtensionOriginSender(sender) {
  const extBase = chrome.runtime.getURL('');
  return typeof sender?.url === 'string' && sender.url.startsWith(extBase);
}

const PRIVILEGED_TYPES = new Set([
  'SET_SIDE_PANEL',
  'ANILIST_GET_STATUS',
  'ANILIST_CONNECT',
  'ANILIST_DISCONNECT',
  'ANILIST_EXPORT_ALL',
  'MAL_GET_STATUS',
  'MAL_CONNECT',
  'MAL_DISCONNECT',
  'MAL_EXPORT_ALL',
  'TRAKT_GET_STATUS',
  'TRAKT_CONNECT',
  'TRAKT_DISCONNECT',
  'TRAKT_EXPORT_ALL',
  'TRACKER_SYNC_BOOKMARK',
  'AUTH_GET_STATUS',
  'AUTH_SIGN_IN',
  'AUTH_SIGN_UP',
  'AUTH_SIGN_OUT',
  'SYNC_NOW',
  'REFRESH_RELEASE_CACHE',
  'REFRESH_SEQUEL_RADAR',
  'OFFSCREEN_AUDIO_STATE',
  'FETCH_COVER',
]);

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (sender?.id !== chrome.runtime.id) return false;
  if (message?.type && PRIVILEGED_TYPES.has(message.type) && !isExtensionOriginSender(sender)) {
    sendResponse({ ok: false, error: 'FORBIDDEN_SENDER' });
    return false;
  }

  if (message?.type === 'SET_SIDE_PANEL') {
    const enabled = Boolean(message.enabled);
    saveSettings({ openInSidePanel: enabled })
      .then(async () => {
        if (chrome.sidePanel?.setPanelBehavior) {
          await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: enabled });
        }
        sendResponse({ ok: true, enabled });
      })
      .catch((err) => sendResponse({ ok: false, error: err?.message }));
    return true;
    }

  if (message?.type === 'ANILIST_GET_STATUS') {
    getAniListStatus()
      .then((status) => sendResponse({ ok: true, ...status }))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  if (message?.type === 'ANILIST_CONNECT') {
    connectAniList()
      .then((auth) => sendResponse({ ok: true, connected: true, username: auth.username }))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  if (message?.type === 'ANILIST_DISCONNECT') {
    disconnectAniList()
      .then(() => sendResponse({ ok: true, connected: false }))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  if (message?.type === 'ANILIST_EXPORT_ALL') {
    getAllBookmarks()
      .then((bookmarks) => {
        exportAllBookmarksToAniList(bookmarks).catch((err) => {
          console.warn('[AniList export] erreur :', err?.message);
          chrome.storage.local.set({
            anilist_export_state_v1: { running: false, error: err?.message || 'Erreur export' },
          });
        });
        sendResponse({ ok: true, started: true });
      })
      .catch((err) => sendResponse({ ok: false, error: err?.message || 'Erreur export AniList' }));
    return true;
  }

  if (message?.type === 'MAL_GET_STATUS') {
    getMalStatus()
      .then((status) => sendResponse({ ok: true, ...status }))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  if (message?.type === 'MAL_CONNECT') {
    connectMal()
      .then((auth) => sendResponse({ ok: true, connected: true, username: auth.username }))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  if (message?.type === 'MAL_DISCONNECT') {
    disconnectMal()
      .then(() => sendResponse({ ok: true, connected: false }))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  if (message?.type === 'MAL_EXPORT_ALL') {
    getAllBookmarks()
      .then((bookmarks) => {
        exportAllBookmarksToMal(bookmarks).catch((err) => {
          console.warn('[MAL export] erreur :', err?.message);
          chrome.storage.local.set({
            mal_export_state_v1: { running: false, error: err?.message || 'Erreur export MAL' },
          });
        });
        sendResponse({ ok: true, started: true });
      })
      .catch((err) => sendResponse({ ok: false, error: err?.message || 'Erreur export MAL' }));
    return true;
  }

  if (message?.type === 'TRAKT_GET_STATUS') {
    getTraktStatus()
      .then((status) => sendResponse({ ok: true, ...status }))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  if (message?.type === 'TRAKT_CONNECT') {
    connectTrakt()
      .then((auth) => sendResponse({ ok: true, connected: true, username: auth.username }))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  if (message?.type === 'TRAKT_DISCONNECT') {
    disconnectTrakt()
      .then(() => sendResponse({ ok: true, connected: false }))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  if (message?.type === 'TRAKT_EXPORT_ALL') {
    getAllBookmarks()
      .then((bookmarks) => {
        exportAllBookmarksToTrakt(bookmarks).catch((err) => {
          console.warn('[Trakt export] erreur :', err?.message);
          chrome.storage.local.set({
            trakt_export_state_v1: { running: false, error: err?.message || 'Erreur export Trakt' },
          });
        });
        sendResponse({ ok: true, started: true });
      })
      .catch((err) => sendResponse({ ok: false, error: err?.message || 'Erreur export Trakt' }));
    return true;
  }

  if (message?.type === 'TRACKER_SYNC_BOOKMARK' && message.bookmark) {
    triggerAniListSync(message.bookmark, {
      allowAutoComplete: message.allowAutoComplete !== false,
    })
      .then(() => sendResponse({ ok: true }))
      .catch((err) => sendResponse({ ok: false, error: err?.message }));
    return true;
  }

  if (message?.type === 'AUTH_GET_STATUS') {
    Promise.all([getValidSession(), getSyncMeta()])
      .then(([session, meta]) =>
        sendResponse({
          ok: true,
          signedIn: Boolean(session),
          email: session?.user?.email || null,
          plan: meta?.plan || 'free',
          lastSyncAt: meta?.lastSyncAt || 0,
          lastError: meta?.lastError || null,
        })
      )
      .catch((err) => sendResponse({ ok: false, error: err?.message }));
    return true;
  }

  if (message?.type === 'AUTH_SIGN_IN') {
    signIn(message.email, message.password)
      .then(async (session) => {
        const sync = await syncNow({ full: true });
        sendResponse({ ok: true, email: session.user.email, sync });
      })
      .catch((err) => sendResponse({ ok: false, error: err?.message || 'Sign in failed.' }));
    return true;
  }

  if (message?.type === 'AUTH_SIGN_UP') {
    signUp(message.email, message.password)
      .then(async ({ session, needsEmailConfirm }) => {
        const sync = session ? await syncNow({ full: true }) : null;
        sendResponse({ ok: true, needsEmailConfirm, email: session?.user?.email || null, sync });
      })
      .catch((err) => sendResponse({ ok: false, error: err?.message || 'Sign up failed.' }));
    return true;
  }

  if (message?.type === 'AUTH_SIGN_OUT') {
    signOut()
      .then(() => sendResponse({ ok: true }))
      .catch((err) => sendResponse({ ok: false, error: err?.message }));
    return true;
  }

  if (message?.type === 'SYNC_NOW') {
    syncNow({ full: Boolean(message.full) })
      .then((res) => sendResponse(res))
      .catch((err) => sendResponse({ ok: false, error: err?.message }));
    return true;
  }
  
  if (message?.type === 'REFRESH_RELEASE_CACHE') {
    refreshReleaseBadges({ force: Boolean(message.force) })
      .then((cache) => sendResponse({ ok: true, cache }))
      .catch((err) => sendResponse({ ok: false, error: err?.message || 'Error' }));
    return true;
  }

  if (message?.type === 'REFRESH_SEQUEL_RADAR') {
    refreshSequelRadar({ force: Boolean(message.force) })
      .then((cache) => sendResponse({ ok: true, cache }))
      .catch((err) => sendResponse({ ok: false, error: err?.message || 'Error' }));
    return true;
  }

  if (message?.type === 'SPOILER_INDEX_REFRESH') {
    refreshSpoilerIndex({ force: Boolean(message.force) })
      .then((index) => sendResponse({ ok: true, count: Object.keys(index?.entries || {}).length }))
      .catch((err) => sendResponse({ ok: false, error: err?.message || 'Error' }));
    return true;
  }

  if (message?.type === 'SPOILER_EXCLUDE_BOOKMARK') {
    let allowedSender = isExtensionOriginSender(sender);
    if (!allowedSender && sender.tab?.url) {
      try {
        const host = new URL(sender.tab.url).hostname.toLowerCase();
        allowedSender = /(?:^|\.)(?:youtube\.com|reddit\.com|x\.com|twitter\.com|tiktok\.com)$/.test(host);
      } catch {
        allowedSender = false;
      }
    }
    if (!allowedSender) {
      sendResponse({ ok: false, error: 'FORBIDDEN_SENDER' });
      return false;
    }
    const bmId = typeof message.bookmarkId === 'string' ? message.bookmarkId.trim().slice(0, 120) : '';
    if (!bmId) {
      sendResponse({ ok: false, error: 'INVALID_ID' });
      return false;
    }
    getSettings()
      .then((settings) => {
        const next = Array.from(new Set([...(settings.spoilerExcludedIds || []), bmId])).slice(0, 300);
        return saveSettings({ spoilerExcludedIds: next });
      })
      .then(() => sendResponse({ ok: true }))
      .catch((err) => sendResponse({ ok: false, error: err?.message || 'Error' }));
    return true;
  }

  if (message?.action === 'TRACKING_STATUS_PING') {
    if (sender.tab?.id !== undefined) {
      getSettings()
        .then(async (settings) => {
          if (isUrlIgnoredBySettings(sender.tab?.url, settings)) {
            return setTabTrackingBadge(sender.tab.id, false);
          }
          await setTabTrackingBadge(sender.tab.id, Boolean(message.active), message.title || '');
          if (message.active && message.title && (message.firstUrl || message.seriesUrl)) {
            const existing = await findBookmarkByTitle(message.title);
            if (existing) {
              const existingFirstCh = Number(existing.firstChapter) || Infinity;
              const incomingFirstCh = Number(message.firstChapter);
              const needsFirst =
                message.firstUrl &&
                message.firstChapter !== undefined &&
                message.firstChapter !== null &&
                Number.isFinite(incomingFirstCh) &&
                (
                  !existing.firstUrl ||
                  incomingFirstCh < existingFirstCh ||
                  (incomingFirstCh <= existingFirstCh && existing.firstUrl !== message.firstUrl)
                );
              const needsSeries = message.seriesUrl && !existing.seriesUrl;
              if (needsFirst || needsSeries) {
                await upsertBookmark({
                  ...existing,
                  ...(needsFirst ? { firstChapter: message.firstChapter, firstUrl: message.firstUrl } : {}),
                  ...(needsSeries ? { seriesUrl: message.seriesUrl } : {}),
                });
              }
            }
          }
        })
        .catch(() => setTabTrackingBadge(sender.tab.id, Boolean(message.active), message.title || ''))
        .finally(() => sendResponse({ ok: true }));
      return true;
    }
    sendResponse({ ok: true });
    return false;
  }

  if (message?.type === 'OFFSCREEN_AUDIO_STATE' && message.state) {
    persistAudioState(message.state);
    sendResponse({ ok: true });
    return false;
  }

  if (message?.type === 'CINEMA_AUDIO_PLAY') {
    cancelReaderLeaveTimer();
    if (sender.tab?.id !== undefined) {
      audioState.ownerTabId = sender.tab.id;
      audioState.ownerHost = getHostFromUrl(sender.tab.url);
    }
    dispatchCinemaAudioCommand('AUDIO_PLAY', {
      stationId: message.stationId,
      volume: message.volume,
    })
      .then((res) => sendResponse({ ok: true, ...(res || {}) }))
      .catch((err) => sendResponse({ ok: false, error: err?.message }));
    return true;
  }

  if (message?.type === 'CINEMA_AUDIO_NEXT_STREAM') {
    cancelReaderLeaveTimer();
    dispatchCinemaAudioCommand('AUDIO_NEXT_STREAM')
      .then((res) => sendResponse({ ok: true, ...(res || {}) }))
      .catch((err) => sendResponse({ ok: false, error: err?.message }));
    return true;
  }

  if (message?.type === 'CINEMA_AUDIO_STOP') {
    stopCinemaAudioAndClearOwner()
      .then(() => sendResponse({ ok: true, state: audioState }))
      .catch((err) => sendResponse({ ok: false, error: err?.message }));
    return true;
  }

  if (message?.type === 'CINEMA_AUDIO_VOLUME') {
    dispatchCinemaAudioCommand('AUDIO_VOLUME', { volume: message.volume })
      .then((res) => sendResponse({ ok: true, ...(res || {}) }))
      .catch((err) => sendResponse({ ok: false, error: err?.message }));
    return true;
  }

  if (message?.type === 'CINEMA_AUDIO_GET_STATE') {
    dispatchCinemaAudioCommand('AUDIO_GET_STATE')
      .then((res) => sendResponse({ ok: true, state: res?.state || audioState }))
      .catch(() => sendResponse({ ok: true, state: audioState }));
    return true;
  }

  if (message?.type === 'CINEMA_READER_ACTIVE') {
    if (sender.tab?.id !== undefined) {
      getLiveAudioState().then((st) => {
        if (st.ownerTabId === sender.tab.id || (st.ownerTabId === null && (st.playing || st.loading))) {
          cancelReaderLeaveTimer();
          audioState.ownerTabId = sender.tab.id;
          audioState.ownerHost = getHostFromUrl(sender.tab.url) || audioState.ownerHost;
        }
      });
    }
    sendResponse({ ok: true });
    return false;
  }

  if (message?.type === 'CINEMA_READER_UNLOAD') {
    if (sender.tab?.id !== undefined) {
      getLiveAudioState().then((st) => {
        if (st.ownerTabId === sender.tab.id && (st.playing || st.loading)) {
          scheduleReaderLeaveStop(6000);
        }
      });
    }
    sendResponse({ ok: true });
    return false;
  }

  if (message?.type === 'CINEMA_READER_LEFT') {
    if (sender.tab?.id !== undefined) {
      getLiveAudioState().then((st) => {
        if (st.ownerTabId === sender.tab.id && (st.playing || st.loading)) {
          stopCinemaAudioAndClearOwner();
        }
      });
    }
    sendResponse({ ok: true });
    return false;
  }

  if (message?.type === 'FETCH_COVER') {
    lookupCoverForTitle(message.title, message.mediaType)
      .then((coverUrl) => sendResponse({ ok: true, coverUrl }))
      .catch((err) => sendResponse({ ok: false, error: err?.message }));
    return true;
  }

  if (message?.action === 'GET_SETTINGS') {
    getSettings()
      .then((settings) => sendResponse({ ok: true, settings }))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  if (message?.action === 'PAGE_DETECTED' && message.payload) {
    handlePageDetected(message.payload)
      .then((result) => {
        if (result?.bookmark && result.status !== 'needs_confirmation') {
          triggerAniListSync(result.bookmark);
          if (result.status === 'created') {
            refreshSpoilerIndex().catch(() => {});
          }
          if (sender.tab?.id !== undefined) {
            setTabTrackingBadge(sender.tab.id, true, result.bookmark.title);
          }
        }
        sendResponse({ ok: true, ...result });
      })
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  if (message?.action === 'CHAPTER_PROGRESS_UPDATE' && message.payload) {
    handleChapterProgress(message.payload)
      .then((result) => sendResponse({ ok: true, ...result }))
      .catch((err) => sendResponse({ ok: false, error: err?.message }));
    return true;
  }

  if (message?.type === 'VIDEO_PROGRESS_UPDATE' && message.payload) {
    handleVideoProgress(message.payload)
      .then((saved) => {
        if (sender.tab?.id !== undefined && saved?.title) {
          setTabTrackingBadge(sender.tab.id, true, saved.title);
        }
        sendResponse({ ok: true });
      })
      .catch((err) => {
        console.error('[Manga Tracker] Erreur vidéo :', err);
        sendResponse({ ok: false, error: err?.message });
      });
    return true;
  }

  if (message?.action === 'CONFIRM_UPDATE' && message.payload) {
    handleConfirmUpdate(message.payload)
      .then((result) => {
        if (result?.bookmark) triggerAniListSync(result.bookmark);
        sendResponse({ ok: true, ...result });
      })
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  if (message?.action === 'WEB_HUB_ADD_BOOKMARK' && message.payload) {
    const senderUrl = String(sender.tab?.url || '');
    const isKuvioWebHub =
      senderUrl === 'https://yanimakai.github.io/kuvio' ||
      senderUrl.startsWith('https://yanimakai.github.io/kuvio/') ||
      senderUrl.startsWith('https://yanimakai.github.io/kuvio?') ||
      senderUrl.startsWith('https://yanimakai.github.io/kuvio#');
    if (!isKuvioWebHub) {
      sendResponse({ ok: false, error: 'FORBIDDEN_ORIGIN' });
      return false;
    }

    (async () => {
      const p = message.payload;
      const title = String(p.title || '').trim().slice(0, 200);
      if (!title) return { ok: false, error: 'INVALID_TITLE' };

      const allowedTypes = new Set(['anime', 'movie', 'series', 'manga', 'manhwa', 'manhua', 'ln', 'book']);
      const rawType = String(p.type || p.category || 'anime').toLowerCase();
      const type = allowedTypes.has(rawType) ? rawType : 'anime';

      const existing = await findBookmarkByTitle(title, [type]);
      if (existing) {
        return { ok: true, status: 'exists', bookmark: existing };
      }

      const fallbackUrl = p.anilistId && Number(p.anilistId) > 0
        ? `https://anilist.co/${type === 'anime' ? 'anime' : 'manga'}/${Math.floor(Number(p.anilistId))}`
        : `https://anilist.co/search/${type === 'anime' ? 'anime' : 'manga'}?search=${encodeURIComponent(title)}`;
      const safeUrl = sanitizeUrl(p.url) || sanitizeUrl(fallbackUrl);
      const safeCover = p.coverUrl ? sanitizeCoverUrl(p.coverUrl) : null;

      const saved = await upsertBookmark({
        title,
        chapter: 0,
        type,
        status: 'planning',
        url: safeUrl,
        ...(safeCover ? { coverUrl: safeCover } : {}),
        ...(p.anilistId && Number(p.anilistId) > 0 ? { anilistId: Math.floor(Number(p.anilistId)) } : {}),
        ...(p.malId && Number(p.malId) > 0 ? { malId: Math.floor(Number(p.malId)) } : {}),
      });
      return { ok: true, status: 'added', bookmark: saved };
    })()
      .then((res) => sendResponse(res))
      .catch((err) => sendResponse({ ok: false, error: err?.message || 'ADD_FAILED' }));
    return true;
  }

  return false;
});