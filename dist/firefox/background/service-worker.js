import { normalizeTitleKey } from '../shared/sanitizer.js';
import { resolveMediaWithAniList } from './anilist-api.js';
import {
  findBookmarkByTitle,
  getAllBookmarks,
  getSettings,
  upsertBookmark,
  findBookmarkByVideoUrl,
} from '../shared/storage.js';

const COMIC_TYPES = ['manga', 'manhwa', 'manhua', 'other'];
const NOVEL_TYPES = ['ln'];
const VIDEO_TYPES = ['anime', 'series'];
const videoMetaCache = new Map();
let videoUpdateQueue = Promise.resolve();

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

chrome.runtime.onStartup.addListener(() => {
  syncSidePanelBehavior();
});

syncSidePanelBehavior();

chrome.runtime.onInstalled.addListener(async (details) => {
  await syncSidePanelBehavior();
  if (details.reason === 'install') {
    chrome.tabs.create({ url: chrome.runtime.getURL('welcome/welcome.html') });
  }
  const bookmarks = await getAllBookmarks();
  console.info(
    `[Manga Tracker] Extension prête. ${Object.keys(bookmarks).length} bookmark(s) en mémoire.`
  );
});

/**
 * Empêche le détecteur lecture d'enregistrer une page d'animé ou de série.
 * Autorise les sections /scan/ et /novel/.
 */
function isVideoStreamingUrl(url = '') {
  if (/\/(scan|scans|manga|novel|novels|chapter|chapitre)\b/i.test(url)) return false;
  return /(anime-sama\.|voiranime\.|hianime\.|aniwatch\.|crunchyroll\.|miruro\.|\/vostfr(?:\/|$)|\/serie(?:s)?\/|\/tv\/|\/saison[-_]?\d+|\/season[-_]?\d+|\/episode[-_]?\d+|\bS\d{1,2}E\d{1,4}\b)/i.test(
    url
  );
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

  const res = await fetch('https://graphql.anilist.co', {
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

  const res = await fetch('https://graphql.anilist.co', {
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
      videoMetaCache.set(cacheKey, null);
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

    videoMetaCache.set(cacheKey, result);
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

    videoMetaCache.set(cacheKey, result);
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
    const res = await fetch(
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
    videoMetaCache.set(cacheKey, result);
    return result;
  } catch {
    return null;
  }
}

async function handlePageDetected(payload) {
  const { title, chapter, url, type, coverUrl: pageCoverUrl } = payload;

  if (isVideoStreamingUrl(url)) {
    return { status: 'ignored_video_page' };
  }

  const settings = await getSettings();
  const isLightNovel = type === 'ln';
  const lookupTypes = isLightNovel ? NOVEL_TYPES : COMIC_TYPES;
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

    if (isLightNovel) {
      if (!settings.enabledCategories.includes('ln')) {
        return { status: 'ignored_category' };
      }

      const resolvedLn = existing.coverUrl
        ? null
        : await fetchLightNovelFromAniList(existing.title);

      const updated = await upsertBookmark({
        id: existing.id,
        title: existing.title,
        chapter,
        url,
        type: 'ln',
        aliases: [title, ...(resolvedLn?.aliases || [])],
        coverUrl: existing.coverUrl || resolvedLn?.coverUrl || pageCoverUrl || null,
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
      coverUrl: existing.coverUrl || resolved?.coverUrl || null,
    });
    return { status: 'updated', bookmark: updated };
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
      aliases: resolvedLn?.aliases || [title],
      coverUrl: resolvedLn?.coverUrl || pageCoverUrl || null,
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
    aliases: resolved?.aliases || [title],
    coverUrl: resolved?.coverUrl,
  });

  return {
    status: resolved ? 'created_anilist' : 'created_local',
    bookmark,
  };
}

async function handleConfirmUpdate(payload) {
  const { id, title, chapter, url, type } = payload;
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
  });

  return { status: 'updated_confirmed', bookmark: updated };
}

async function processVideoProgress(payload) {
  const data = { ...payload };
  const existing =
    (await findBookmarkByTitle(data.title, VIDEO_TYPES)) ||
    (await findBookmarkByVideoUrl(data.url, data.title, VIDEO_TYPES));

  const isLegacyFallback = Boolean(existing && !existing.coverUrl && existing.type === 'series');

  if (existing) {
    data.id = existing.id;
    data.aliases = [payload.title, existing.title];
    if (!isLegacyFallback) {
      data.title = existing.title;
      data.type = existing.type;
      data.coverUrl = existing.coverUrl || null;
    }
  }

  if (!existing || !data.coverUrl) {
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

  const saved = await upsertBookmark(data);
  console.info(
    '[Manga Tracker] Vidéo enregistrée :',
    saved.title,
    `[${saved.type}]`,
    `Ep. ${saved.chapter}`,
    `${saved.timestamp}s`,
    saved.coverUrl ? '(affiche OK)' : '(sans affiche)'
  );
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

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (sender.id !== chrome.runtime.id) return false;

  if (message?.action === 'GET_SETTINGS') {
    getSettings()
      .then((settings) => sendResponse({ ok: true, settings }))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  if (message?.action === 'PAGE_DETECTED' && message.payload) {
    handlePageDetected(message.payload)
      .then((result) => sendResponse({ ok: true, ...result }))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  if (message?.action === 'CONFIRM_UPDATE' && message.payload) {
    handleConfirmUpdate(message.payload)
      .then((result) => sendResponse({ ok: true, ...result }))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  if (message?.type === 'VIDEO_PROGRESS_UPDATE' && message.payload) {
    handleVideoProgress(message.payload)
      .then(() => sendResponse({ ok: true }))
      .catch((err) => {
        console.error('[Manga Tracker] Erreur vidéo :', err);
        sendResponse({ ok: false, error: err?.message });
      });
    return true;
  }

  if (message?.action === 'CHAPTER_PROGRESS_UPDATE' && message.payload) {
    handleChapterProgress(message.payload)
      .then((result) => sendResponse({ ok: true, ...result }))
      .catch((err) => sendResponse({ ok: false, error: err?.message }));
    return true;
  }

  return false;
});