const MAL_CLIENT_ID = '8dfdfb7e4457d0d625d37fdbcb2d2780';
const MAL_AUTH_STORAGE_KEY = 'mal_auth_v1';
export const MAL_EXPORT_STATE_KEY = 'mal_export_state_v1';

const MAL_AUTH_URL = 'https://myanimelist.net/v1/oauth2/authorize';
const MAL_TOKEN_URL = 'https://myanimelist.net/v1/oauth2/token';
const MAL_API_BASE = 'https://api.myanimelist.net/v2';

function generateCodeVerifier(length = 64) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => chars[b % chars.length]).join('');
}

async function getStoredAuth() {
  const res = await chrome.storage.local.get(MAL_AUTH_STORAGE_KEY);
  return res?.[MAL_AUTH_STORAGE_KEY] || null;
}

async function saveStoredAuth(auth) {
  await chrome.storage.local.set({ [MAL_AUTH_STORAGE_KEY]: auth });
}

export async function disconnectMal() {
  await chrome.storage.local.remove(MAL_AUTH_STORAGE_KEY);
}

export async function getMalStatus() {
  const auth = await getStoredAuth();
  if (!auth?.accessToken) return { connected: false, username: null };
  return { connected: true, username: auth.username || 'Connecté' };
}

export async function refreshMalTokenIfNeeded() {
  const auth = await getStoredAuth();
  if (!auth?.accessToken) return null;

  // Rafraîchit si le token expire dans moins de 5 minutes
  const expiresAt = Number(auth.expiresAt) || 0;
  if (expiresAt > Date.now() + 5 * 60 * 1000) {
    return auth.accessToken;
  }

  if (!auth.refreshToken) return auth.accessToken;

  const body = new URLSearchParams({
    client_id: MAL_CLIENT_ID,
    grant_type: 'refresh_token',
    refresh_token: auth.refreshToken,
  });

  const res = await fetchWithTimeout(MAL_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });

  if (!res.ok) {
    throw new Error('Session MAL expirée. Reconnecte-toi.');
  }

  const data = await res.json();
  const updated = {
    ...auth,
    accessToken: data.access_token,
    refreshToken: data.refresh_token || auth.refreshToken,
    expiresAt: Date.now() + (Number(data.expires_in) || 3600) * 1000,
  };
  await saveStoredAuth(updated);
  return updated.accessToken;
}

export async function connectMal() {
  if (!MAL_CLIENT_ID || MAL_CLIENT_ID === 'TON_MAL_CLIENT_ID') {
    throw new Error('Configure MAL_CLIENT_ID dans shared/trackers/mal.js.');
  }

  const redirectUri = chrome.identity.getRedirectURL();
  const codeVerifier = generateCodeVerifier(64);
  const state = generateCodeVerifier(32);

  const authParams = new URLSearchParams({
    response_type: 'code',
    client_id: MAL_CLIENT_ID,
    code_challenge: codeVerifier,
    code_challenge_method: 'plain', // MAL v2 ne supporte que "plain"
    redirect_uri: redirectUri,
    state,
  });

  const redirectResponse = await chrome.identity.launchWebAuthFlow({
    url: `${MAL_AUTH_URL}?${authParams.toString()}`,
    interactive: true,
  });

  if (!redirectResponse) {
    throw new Error('Autorisation MyAnimeList annulée.');
  }

  const callbackUrl = new URL(redirectResponse);
  if (callbackUrl.searchParams.get('state') !== state) {
    throw new Error('Validation OAuth MyAnimeList échouée (state invalide).');
  }
  const code = callbackUrl.searchParams.get('code');
  if (!code) {
    throw new Error('Autorisation MyAnimeList annulée ou refusée.');
  }

  const tokenBody = new URLSearchParams({
    client_id: MAL_CLIENT_ID,
    grant_type: 'authorization_code',
    code,
    code_verifier: codeVerifier,
    redirect_uri: redirectUri,
  });

  const tokenRes = await fetchWithTimeout(MAL_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: tokenBody,
  });

  if (!tokenRes.ok) {
    const errText = await tokenRes.text().catch(() => '');
    throw new Error(`Erreur token MAL (${tokenRes.status}) ${errText}`);
  }

  const tokenData = await tokenRes.json();
  const accessToken = tokenData.access_token;

  // Récupère le pseudo MAL
  const meRes = await fetchWithTimeout(`${MAL_API_BASE}/users/@me`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const me = meRes.ok ? await meRes.json() : null;

  const auth = {
    accessToken,
    refreshToken: tokenData.refresh_token || null,
    expiresAt: Date.now() + (Number(tokenData.expires_in) || 3600) * 1000,
    username: me?.name || 'Connecté',
  };

  await saveStoredAuth(auth);
  return auth;
}

function mapBookmarkToMalKind(type) {
  if (type === 'anime') return 'anime';
  if (['manga', 'manhwa', 'manhua', 'ln'].includes(type)) return 'manga';
  return null;
}

function extractMalScore(bookmark) {
  const raw = Number(bookmark?.score ?? bookmark?.rating ?? 0);
  if (!Number.isFinite(raw) || raw <= 0) return null;
  // MAL n'accepte que des entiers de 1 à 10
  const scaled = raw > 10 ? raw / 10 : raw;
  return Math.max(1, Math.min(10, Math.round(scaled)));
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 12000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(id);
  }
}

function extractMalIdFromBookmark(bm) {
  if (bm?.malId && Number.isFinite(Number(bm.malId))) return Number(bm.malId);
  const match = String(bm?.id || '').match(/^mal_(?:anime|manga)_(\d+)$/i);
  return match ? Number(match[1]) : null;
}

async function fetchMalMediaById(id, kind, token) {
  const fields = kind === 'anime' ? 'id,title,num_episodes,status' : 'id,title,num_chapters,status';
  const url = `${MAL_API_BASE}/${kind}/${id}?fields=${fields}`;
  const res = await fetchWithTimeout(url, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (res.status === 429) throw new Error('MAL rate limit (429)');
  if (!res.ok) return null;
  return res.json();
}

async function searchMalMedia(title, kind, token) {
  const fields = kind === 'anime' ? 'id,title,num_episodes,status' : 'id,title,num_chapters,status';
  const url = `${MAL_API_BASE}/${kind}?q=${encodeURIComponent(title.slice(0, 64))}&limit=3&fields=${fields}`;
  const res = await fetchWithTimeout(url, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (res.status === 429) throw new Error('MAL rate limit (429)');
  if (!res.ok) return null;

  const json = await res.json();
  return json?.data?.[0]?.node || null;
}

export async function syncBookmarkToMal(bookmark, { allowAutoComplete = true } = {}) {
  const token = await refreshMalTokenIfNeeded();
  if (!token) return { skipped: true, reason: 'not_connected' };

  const kind = mapBookmarkToMalKind(bookmark?.type);
  if (!kind) return { skipped: true, reason: 'unsupported_type' };

  const progress = Math.floor(Number(bookmark?.chapter) || 0);
  const hasExplicitStatus = ['completed', 'on_hold', 'dropped', 'planning', 'watching', 'reading'].includes(bookmark?.status);
  if (progress <= 0 && !hasExplicitStatus) return { skipped: true, reason: 'no_progress' };

  const cleanTitle = String(bookmark.title || '').replace(/\s*[·•].*$/, '').trim();
  const knownMalId = extractMalIdFromBookmark(bookmark);
  const media =
    (knownMalId ? await fetchMalMediaById(knownMalId, kind, token) : null) ||
    (await searchMalMedia(cleanTitle, kind, token));
  if (!media?.id) return { skipped: true, reason: 'not_found' };

  const totalCount = kind === 'anime' ? Number(media.num_episodes) || 0 : Number(media.num_chapters) || 0;
  const isFinishedOnMal = media.status === 'finished_airing' || media.status === 'finished';
  const isEpisodeDone =
    !bookmark.timestamp ||
    Boolean(bookmark.episodeCompleted) ||
    (bookmark.duration > 0 && bookmark.timestamp / bookmark.duration >= 0.9);

  const isAutoCompleted =
    allowAutoComplete &&
    !['on_hold', 'dropped', 'planning'].includes(bookmark.status) &&
    isFinishedOnMal &&
    totalCount > 0 &&
    progress >= totalCount &&
    isEpisodeDone;

  let malStatus;
  let normalizedStatus;
  if (bookmark.status === 'completed' || isAutoCompleted) {
    malStatus = 'completed';
    normalizedStatus = 'COMPLETED';
  } else if (bookmark.status === 'on_hold') {
    malStatus = 'on_hold';
    normalizedStatus = 'PAUSED';
  } else if (bookmark.status === 'dropped') {
    malStatus = 'dropped';
    normalizedStatus = 'DROPPED';
  } else if (bookmark.status === 'planning') {
    malStatus = kind === 'anime' ? 'plan_to_watch' : 'plan_to_read';
    normalizedStatus = 'PLANNING';
  } else {
    malStatus = kind === 'anime' ? 'watching' : 'reading';
    normalizedStatus = 'CURRENT';
  }

  const score = extractMalScore(bookmark);

  const body = new URLSearchParams({ status: malStatus });
  const wouldServerAutoComplete =
    !allowAutoComplete &&
    (malStatus === 'watching' || malStatus === 'reading') &&
    totalCount > 0 &&
    progress >= totalCount;

  if (progress > 0 && !wouldServerAutoComplete) {
    if (kind === 'anime') {
      body.set('num_watched_episodes', String(progress));
    } else {
      body.set('num_chapters_read', String(progress));
    }
  }
  if (score !== null) {
    body.set('score', String(score));
  }

  const patchRes = await fetchWithTimeout(`${MAL_API_BASE}/${kind}/${media.id}/my_list_status`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body,
  });

  if (patchRes.status === 429) throw new Error('MAL rate limit (429)');
  if (!patchRes.ok) {
    const errText = await patchRes.text().catch(() => '');
    throw new Error(`MAL PATCH ${patchRes.status}: ${errText}`);
  }

  const entry = await patchRes.json();
  return {
    ok: true,
    malId: media.id,
    status: normalizedStatus,
    entry,
  };
}

export async function exportAllBookmarksToMal(bookmarksMap) {
  const token = await refreshMalTokenIfNeeded();
  if (!token) throw new Error('Connecte-toi d’abord à MyAnimeList.');

  const list = Object.values(bookmarksMap || {}).filter((bm) => {
    const kind = mapBookmarkToMalKind(bm?.type);
    const progress = Math.floor(Number(bm?.chapter) || 0);
    const hasExplicitStatus = ['completed', 'on_hold', 'dropped', 'planning'].includes(bm?.status);
    return Boolean(kind && (progress > 0 || hasExplicitStatus));
  });

  // Reprend là où un export interrompu s'était arrêté (si < 30 min)
  const prevRes = await chrome.storage.local.get(MAL_EXPORT_STATE_KEY);
  const prev = prevRes?.[MAL_EXPORT_STATE_KEY];
  const isResuming =
    prev?.running &&
    Array.isArray(prev.doneIds) &&
    Date.now() - (prev.updatedAt || 0) < 30 * 60 * 1000;

  const doneSet = new Set(isResuming ? prev.doneIds : []);
  let done = doneSet.size;
  let exported = isResuming ? (prev.exported || 0) : 0;
  let skipped = isResuming ? (prev.skipped || 0) : 0;
  let failed = isResuming ? (prev.failed || 0) : 0;

  await chrome.storage.local.set({
    [MAL_EXPORT_STATE_KEY]: {
      running: true,
      done,
      total: list.length,
      exported,
      skipped,
      failed,
      doneIds: Array.from(doneSet),
      updatedAt: Date.now(),
    },
  });

  for (const bm of list) {
    if (doneSet.has(bm.id)) continue;

    try {
      const res = await syncBookmarkToMal(bm);
      if (res?.ok) exported++;
      else skipped++;
    } catch (err) {
      if (/429|rate limit/i.test(err?.message || '')) {
        await new Promise((r) => setTimeout(r, 8000));
        try {
          const retry = await syncBookmarkToMal(bm);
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
    await chrome.storage.local.set({
      [MAL_EXPORT_STATE_KEY]: {
        running: true,
        done,
        total: list.length,
        exported,
        skipped,
        failed,
        doneIds: Array.from(doneSet),
        updatedAt: Date.now(),
      },
    });

    await new Promise((r) => setTimeout(r, 700));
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
  await chrome.storage.local.set({ [MAL_EXPORT_STATE_KEY]: finalState });
  return { ok: true, ...finalState };
}