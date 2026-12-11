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

async function gqlRequest(query, variables = {}, token = null) {
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(ANILIST_GQL_URL, {
    method: 'POST',
    headers,
    body: JSON.stringify({ query, variables }),
  });

  const json = await res.json().catch(() => null);
  if (!res.ok || json?.errors?.length) {
    const msg = json?.errors?.[0]?.message || `AniList HTTP ${res.status}`;
    throw new Error(msg);
  }
  return json.data;
}

/**
 * Lance la connexion OAuth AniList (Implicit Grant) et récupère le profil Viewer.
 */
export async function connectAniList() {
  if (!ANILIST_CLIENT_ID || ANILIST_CLIENT_ID === 'TON_CLIENT_ID') {
    throw new Error('ANILIST_CLIENT_ID manquant dans shared/trackers/anilist.js');
  }

  const redirectUri = chrome.identity.getRedirectURL('anilist');
  const authUrl =
    `https://anilist.co/api/v2/oauth/authorize` +
    `?client_id=${encodeURIComponent(ANILIST_CLIENT_ID)}` +
    `&response_type=token`;

  const responseUrl = await chrome.identity.launchWebAuthFlow({
    url: authUrl,
    interactive: true,
  });

  if (!responseUrl) throw new Error('Connexion AniList annulée.');

  const hash = new URL(responseUrl).hash.replace(/^#/, '');
  const params = new URLSearchParams(hash);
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

function mapBookmarkToAniListType(type) {
  const t = String(type || '').toLowerCase();
  if (t === 'anime') return 'ANIME';
  if (['manga', 'manhwa', 'manhua', 'ln'].includes(t)) return 'MANGA';
  return null; // Les séries TV / films ne sont pas sur AniList
}

async function resolveAniListMediaId(title, mediaType, token) {
  const data = await gqlRequest(
    `query ($search: String, $type: MediaType) {
      Media(search: $search, type: $type) {
        id
        episodes
        chapters
      }
    }`,
    { search: title, type: mediaType },
    token
  );
  return data?.Media || null;
}

/**
 * Envoie la progression d'un favori vers AniList (création ou mise à jour).
 */
export async function syncBookmarkToAniList(bookmark) {
  const auth = await getStoredAuth();
  if (!auth?.accessToken) return { skipped: true, reason: 'not_connected' };

  const mediaType = mapBookmarkToAniListType(bookmark?.type);
  if (!mediaType) return { skipped: true, reason: 'unsupported_type' };

  const progress = Math.floor(Number(bookmark?.chapter) || 0);
  if (progress <= 0) return { skipped: true, reason: 'no_progress' };

  let mediaId = bookmark.anilistId || null;
  let totalCount = null;

  if (!mediaId) {
    const cleanTitle = String(bookmark.title || '').replace(/\s*[·•].*$/, '').trim();
    if (!cleanTitle) return { skipped: true, reason: 'empty_title' };

    const media = await resolveAniListMediaId(cleanTitle, mediaType, auth.accessToken);
    if (!media?.id) return { skipped: true, reason: 'not_found' };

    mediaId = media.id;
    totalCount = mediaType === 'ANIME' ? media.episodes : media.chapters;
  }

  const status = totalCount && progress >= totalCount ? 'COMPLETED' : 'CURRENT';

  const result = await gqlRequest(
    `mutation ($mediaId: Int, $progress: Int, $status: MediaListStatus) {
      SaveMediaListEntry(mediaId: $mediaId, progress: $progress, status: $status) {
        id
        mediaId
        progress
        status
      }
    }`,
    { mediaId, progress, status },
    auth.accessToken
  );

  return {
    ok: true,
    mediaId,
    entry: result?.SaveMediaListEntry || null,
  };
}