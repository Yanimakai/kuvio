const ANILIST_CLIENT_ID = '59772';
const ANILIST_GQL_URL = 'https://graphql.anilist.co';
const ANILIST_STORAGE_KEY = 'tracker_anilist_v1';

async function getStoredAuth() {
  const res = await chrome.storage.local.get(ANILIST_STORAGE_KEY);
  return res[ANILIST_STORAGE_KEY] || null;
}

async function setStoredAuth(data) {
  if (!data) {
    await chrome.storage.local.remove(ANILIST_STORAGE_KEY);
    return;
  }
  await chrome.storage.local.set({ [ANILIST_STORAGE_KEY]: data });
}

async function gqlRequest(query, variables = {}, token = null, timeoutMs = 12000) {
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  let res;
  try {
    res = await fetch(ANILIST_GQL_URL, {
      method: 'POST',
      headers,
      body: JSON.stringify({ query, variables }),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeoutId);
  }

  const json = await res.json().catch(() => null);
  if (!res.ok || json?.errors?.length) {
    const msg = json?.errors?.[0]?.message || `AniList HTTP ${res.status}`;
    throw new Error(msg);
  }
  return json.data;
}

function generateOAuthState(length = 32) {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Lance la connexion OAuth AniList (Implicit Grant) et récupère le profil Viewer.
 */
export async function connectAniList() {
  if (!ANILIST_CLIENT_ID || ANILIST_CLIENT_ID === 'TON_CLIENT_ID') {
    throw new Error('ANILIST_CLIENT_ID manquant dans shared/trackers/anilist.js');
  }

  const redirectUri = chrome.identity.getRedirectURL('anilist');
  const state = generateOAuthState();
  const authUrl =
    `https://anilist.co/api/v2/oauth/authorize` +
    `?client_id=${encodeURIComponent(ANILIST_CLIENT_ID)}` +
    `&response_type=token` +
    `&state=${encodeURIComponent(state)}`;

  const responseUrl = await chrome.identity.launchWebAuthFlow({
    url: authUrl,
    interactive: true,
  });

  if (!responseUrl) throw new Error('Connexion AniList annulée.');

  const hash = new URL(responseUrl).hash.replace(/^#/, '');
  const params = new URLSearchParams(hash);
  const returnedState = params.get('state');
  if (returnedState !== state) {
    throw new Error('Validation OAuth AniList échouée (state invalide).');
  }
  const accessToken = params.get('access_token');
  const expiresIn = Number(params.get('expires_in')) || 31536000;

  if (!accessToken) throw new Error('Token AniList introuvable dans la réponse.');

  // Récupère le pseudo et l'ID du compte connecté
  const viewerData = await gqlRequest(
    `query { Viewer { id name avatar { medium } } }`,
    {},
    accessToken
  );

  const auth = {
    accessToken,
    expiresAt: Date.now() + expiresIn * 1000,
    userId: viewerData?.Viewer?.id || null,
    username: viewerData?.Viewer?.name || 'AniList',
    avatar: viewerData?.Viewer?.avatar?.medium || null,
    redirectUri,
  };

  await setStoredAuth(auth);
  return auth;
}

export async function disconnectAniList() {
  await setStoredAuth(null);
}

export async function getAniListStatus() {
  const auth = await getStoredAuth();
  if (!auth?.accessToken) return { connected: false };
  if (auth.expiresAt && Date.now() >= auth.expiresAt) {
    return { connected: false, expired: true };
  }
  return {
    connected: true,
    username: auth.username,
    userId: auth.userId,
    avatar: auth.avatar,
  };
}

export async function getValidAniListAuth() {
  const auth = await getStoredAuth();
  if (!auth?.accessToken) return null;
  if (auth.expiresAt && Date.now() >= auth.expiresAt) return null;
  return auth;
}

function mapBookmarkToAniListType(type) {
  const t = String(type || '').toLowerCase();
  if (t === 'anime') return 'ANIME';
  if (['manga', 'manhwa', 'manhua', 'ln'].includes(t)) return 'MANGA';
  return null; // Les séries TV / films ne sont pas sur AniList
}

async function fetchAniListMediaMeta({ id = null, title = null, mediaType }, token) {
  const query = id
    ? `query ($id: Int, $type: MediaType) {
        Media(id: $id, type: $type) { id status episodes chapters }
      }`
    : `query ($search: String, $type: MediaType) {
        Media(search: $search, type: $type) { id status episodes chapters }
      }`;

  const variables = id ? { id: Number(id), type: mediaType } : { search: title, type: mediaType };
  const data = await gqlRequest(query, variables, token);
  return data?.Media || null;
}

function extractScoreRaw(bookmark) {
  const raw = Number(bookmark?.score ?? bookmark?.rating ?? 0);
  if (!Number.isFinite(raw) || raw <= 0) return undefined;
  // Si ta note locale est sur 10 (ex: 8.5), on convertit en /100 (85) pour AniList
  return raw <= 10 ? Math.round(raw * 10) : Math.min(100, Math.round(raw));
}

export async function syncBookmarkToAniList(bookmark, { allowAutoComplete = true } = {}) {
  const auth = await getStoredAuth();
  if (!auth?.accessToken) return { skipped: true, reason: 'not_connected' };
  if (auth.expiresAt && Date.now() >= auth.expiresAt) return { skipped: true, reason: 'token_expired' };

  const mediaType = mapBookmarkToAniListType(bookmark?.type);
  if (!mediaType) return { skipped: true, reason: 'unsupported_type' };

  

  const progress = Math.floor(Number(bookmark?.chapter) || 0);
  const hasExplicitStatus = ['completed', 'on_hold', 'dropped', 'planning', 'watching', 'reading',].includes(bookmark?.status);
  if (progress <= 0 && !hasExplicitStatus) return { skipped: true, reason: 'no_progress' };

  const cleanTitle = String(bookmark.title || '').replace(/\s*[·•].*$/, '').trim();
  const media = await fetchAniListMediaMeta(
    { id: bookmark.anilistId || null, title: cleanTitle, mediaType },
    auth.accessToken
  );

  if (!media?.id) return { skipped: true, reason: 'not_found' };

  const totalCount = mediaType === 'ANIME' ? media.episodes : media.chapters;
  const isFinishedOnAniList = media.status === 'FINISHED';
  const isEpisodeDone =
    !bookmark.timestamp ||
    Boolean(bookmark.episodeCompleted) ||
    (bookmark.duration > 0 && bookmark.timestamp / bookmark.duration >= 0.9);

  const isAutoCompleted =
    allowAutoComplete &&
    !['on_hold', 'dropped', 'planning'].includes(bookmark.status) &&
    isFinishedOnAniList &&
    totalCount > 0 &&
    progress >= totalCount &&
    isEpisodeDone;

  let status;
  if (bookmark.status === 'completed' || isAutoCompleted) {
    status = 'COMPLETED';
  } else if (bookmark.status === 'on_hold') {
    status = 'PAUSED';
  } else if (bookmark.status === 'dropped') {
    status = 'DROPPED';
  } else if (bookmark.status === 'planning') {
    status = 'PLANNING';
  } else {
    status = 'CURRENT';
  }




  const scoreRaw = extractScoreRaw(bookmark);

  const wouldServerAutoComplete =
    !allowAutoComplete && status === 'CURRENT' && totalCount > 0 && progress >= totalCount;

  const variables = {
    mediaId: media.id,
    status,
    ...(progress > 0 && !wouldServerAutoComplete ? { progress } : {}),
    ...(scoreRaw !== undefined ? { scoreRaw } : {}),
  };


  const result = await gqlRequest(
    `mutation ($mediaId: Int, $progress: Int, $status: MediaListStatus, $scoreRaw: Int) {
      SaveMediaListEntry(mediaId: $mediaId, progress: $progress, status: $status, scoreRaw: $scoreRaw) {
        id
        mediaId
        progress
        status
        score
      }
    }`,
    variables,
    auth.accessToken
  );

  return {
    ok: true,
    mediaId: media.id,
    status,
    mediaStatus: media.status,
    totalCount,
    entry: result?.SaveMediaListEntry || null,
  };
}

function extractAniListIdFromBookmark(bm) {
  if (bm?.anilistId) return Number(bm.anilistId);
  const match = String(bm?.id || '').match(/anilist(?:_anime)?[_:](\d+)/i);
  return match ? Number(match[1]) : null;
}

/**
 * Exporte tous les favoris compatibles (anime, manga, manhwa, manhua, ln) vers AniList.
 * Respecte le rate-limit AniList avec une pause entre chaque requête.
 */
export const ANILIST_EXPORT_STATE_KEY = 'anilist_export_state_v1';

async function setExportState(state) {
  await chrome.storage.local.set({ [ANILIST_EXPORT_STATE_KEY]: state });
}

export async function exportAllBookmarksToAniList(bookmarksMap) {
  const auth = await getStoredAuth();
  if (!auth?.accessToken) {
    throw new Error('Connecte-toi d’abord à AniList.');
  }

  const list = Object.values(bookmarksMap || {}).filter((bm) => {
    const type = mapBookmarkToAniListType(bm?.type);
    const progress = Math.floor(Number(bm?.chapter) || 0);
    const hasExplicitStatus = ['completed', 'on_hold', 'dropped', 'planning'].includes(bm?.status);
    return Boolean(type && (progress > 0 || hasExplicitStatus));
  });

  // Reprend là où un export interrompu s'était arrêté (si < 30 min)
  const prevRes = await chrome.storage.local.get(ANILIST_EXPORT_STATE_KEY);
  const prev = prevRes?.[ANILIST_EXPORT_STATE_KEY];
  const isResuming =
    prev?.running &&
    Array.isArray(prev.doneIds) &&
    Date.now() - (prev.updatedAt || 0) < 30 * 60 * 1000;

  const doneSet = new Set(isResuming ? prev.doneIds : []);
  let done = doneSet.size;
  let exported = isResuming ? (prev.exported || 0) : 0;
  let skipped = isResuming ? (prev.skipped || 0) : 0;
  let failed = isResuming ? (prev.failed || 0) : 0;

  await setExportState({
    running: true,
    done,
    total: list.length,
    exported,
    skipped,
    failed,
    doneIds: Array.from(doneSet),
    currentTitle: '',
    updatedAt: Date.now(),
  });

  for (const bm of list) {
    if (doneSet.has(bm.id)) continue;

    const payload = {
      ...bm,
      anilistId: extractAniListIdFromBookmark(bm),
    };

    try {
      const res = await syncBookmarkToAniList(payload);
      if (res?.ok) exported++;
      else skipped++;
    } catch (err) {
      if (/429|rate limit|too many/i.test(err?.message || '')) {
        // AniList limite à ~30 req/min : on laisse souffler 20s puis on réessaie
        await setExportState({
          running: true,
          done,
          total: list.length,
          exported,
          skipped,
          failed,
          doneIds: Array.from(doneSet),
          currentTitle: 'Pause anti-spam AniList (20s)...',
          updatedAt: Date.now(),
        });
        await new Promise((r) => setTimeout(r, 20000));
        try {
          const retry = await syncBookmarkToAniList(payload);
          if (retry?.ok) exported++;
          else skipped++;
        } catch {
          failed++;
        }
      } else {
        failed++;
      }
    }

    doneSet.add(bm.id);
    done = doneSet.size;
    await setExportState({
      running: true,
      done,
      total: list.length,
      exported,
      skipped,
      failed,
      doneIds: Array.from(doneSet),
      currentTitle: bm.title || '',
      updatedAt: Date.now(),
    });

    // ~2.1s entre chaque œuvre pour rester sous la limite de 30 req/min
    await new Promise((r) => setTimeout(r, 2100));
  }

  const finalState = {
    running: false,
    done,
    total: list.length,
    exported,
    skipped,
    failed,
    finishedAt: Date.now(),
    updatedAt: Date.now(),
  };
  await setExportState(finalState);
  return { ok: true, ...finalState };
}