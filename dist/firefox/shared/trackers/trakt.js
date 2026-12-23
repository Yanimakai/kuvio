export const TRAKT_CLIENT_ID = 'Za8A-9mIGjK3P-qAAhim4LxBQ73CZQqyu91TzBx5I1Q';
const TRAKT_AUTH_STORAGE_KEY = 'trakt_auth_v1';
export const TRAKT_EXPORT_STATE_KEY = 'trakt_export_state_v1';

const TRAKT_AUTH_URL = 'https://trakt.tv/oauth/authorize';
const TRAKT_API_BASE = 'https://api.trakt.tv';

function generateCodeVerifier(length = 64) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => chars[b % chars.length]).join('');
}

async function generateCodeChallenge(verifier) {
  const data = new TextEncoder().encode(verifier);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

async function getStoredAuth() {
  const res = await chrome.storage.local.get(TRAKT_AUTH_STORAGE_KEY);
  return res?.[TRAKT_AUTH_STORAGE_KEY] || null;
}

async function saveStoredAuth(auth) {
  await chrome.storage.local.set({ [TRAKT_AUTH_STORAGE_KEY]: auth });
}

export async function disconnectTrakt() {
  await chrome.storage.local.remove(TRAKT_AUTH_STORAGE_KEY);
}

export async function getTraktStatus() {
  const auth = await getStoredAuth();
  if (!auth?.accessToken) return { connected: false, username: null };
  return { connected: true, username: auth.username || 'Connecté' };
}

function traktHeaders(token = null) {
  const headers = {
    'Content-Type': 'application/json',
    'trakt-api-version': '2',
    'trakt-api-key': TRAKT_CLIENT_ID,
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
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

export async function refreshTraktTokenIfNeeded() {
  const auth = await getStoredAuth();
  if (!auth?.accessToken) return null;

  const expiresAt = Number(auth.expiresAt) || 0;
  if (expiresAt > Date.now() + 5 * 60 * 1000) {
    return auth.accessToken;
  }

  if (!auth.refreshToken) return auth.accessToken;

  const res = await fetchWithTimeout(`${TRAKT_API_BASE}/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      refresh_token: auth.refreshToken,
      client_id: TRAKT_CLIENT_ID,
      redirect_uri: chrome.identity.getRedirectURL(),
      grant_type: 'refresh_token',
    }),
  });

  if (!res.ok) {
    throw new Error('Session Trakt expirée. Reconnecte-toi.');
  }

  const data = await res.json();
  const updated = {
    ...auth,
    accessToken: data.access_token,
    refreshToken: data.refresh_token || auth.refreshToken,
    expiresAt: Date.now() + (Number(data.expires_in) || 7776000) * 1000,
  };
  await saveStoredAuth(updated);
  return updated.accessToken;
}

function launchAuthInTab(authUrl, redirectUri) {
  return new Promise((resolve, reject) => {
    let authTabId = null;

    const cleanup = () => {
      chrome.tabs.onUpdated.removeListener(onUpdated);
      chrome.tabs.onRemoved.removeListener(onRemoved);
    };

    const onUpdated = (tabId, changeInfo, tab) => {
      if (authTabId === null || tabId !== authTabId) return;
      const url = changeInfo.url || tab?.url || '';
      if (url.startsWith(redirectUri)) {
        cleanup();
        chrome.tabs.remove(tabId).catch(() => {});
        resolve(url);
      }
    };

    const onRemoved = (tabId) => {
      if (authTabId === null || tabId !== authTabId) return;
      cleanup();
      reject(new Error('Connexion Trakt annulée.'));
    };

    chrome.tabs.onUpdated.addListener(onUpdated);
    chrome.tabs.onRemoved.addListener(onRemoved);

    chrome.tabs
      .create({ url: authUrl, active: true })
      .then((tab) => {
        authTabId = tab.id;
      })
      .catch((err) => {
        cleanup();
        reject(err);
      });
  });
}

export async function connectTrakt() {
  if (!TRAKT_CLIENT_ID || TRAKT_CLIENT_ID === 'TON_TRAKT_CLIENT_ID') {
    throw new Error('Configure TRAKT_CLIENT_ID dans shared/trackers/trakt.js.');
  }

  const redirectUri = chrome.identity.getRedirectURL();
  const codeVerifier = generateCodeVerifier(64);
  const codeChallenge = await generateCodeChallenge(codeVerifier);
  const state = generateCodeVerifier(32);

  const authParams = new URLSearchParams({
    response_type: 'code',
    client_id: TRAKT_CLIENT_ID,
    redirect_uri: redirectUri,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
    state,
  });

  const redirectResponse = await launchAuthInTab(
    `${TRAKT_AUTH_URL}?${authParams.toString()}`,
    redirectUri
  );

  const callbackUrl = new URL(redirectResponse);
  if (callbackUrl.searchParams.get('state') !== state) {
    throw new Error('Validation OAuth Trakt échouée (state invalide).');
  }
  const code = callbackUrl.searchParams.get('code');
  if (!code) {
    throw new Error('Autorisation Trakt annulée ou refusée.');
  }

  const tokenRes = await fetchWithTimeout(`${TRAKT_API_BASE}/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      code,
      client_id: TRAKT_CLIENT_ID,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
      code_verifier: codeVerifier,
    }),
  });

  if (!tokenRes.ok) {
    const errText = await tokenRes.text().catch(() => '');
    throw new Error(`Erreur token Trakt (${tokenRes.status}) ${errText}`);
  }

  const tokenData = await tokenRes.json();
  const accessToken = tokenData.access_token;

  // Récupère le pseudo Trakt
  const meRes = await fetchWithTimeout(`${TRAKT_API_BASE}/users/settings`, {
    headers: traktHeaders(accessToken),
  });
  const me = meRes.ok ? await meRes.json() : null;

  const auth = {
    accessToken,
    refreshToken: tokenData.refresh_token || null,
    expiresAt: Date.now() + (Number(tokenData.expires_in) || 7776000) * 1000,
    username: me?.user?.username || 'Connecté',
  };

  await saveStoredAuth(auth);
  return auth;
}

function extractTraktScore(bookmark) {
  const raw = Number(bookmark?.score ?? bookmark?.rating ?? 0);
  if (!Number.isFinite(raw) || raw <= 0) return null;
  const scaled = raw > 10 ? raw / 10 : raw;
  return Math.max(1, Math.min(10, Math.round(scaled)));
}

async function searchTraktShow(title, token) {
  const url = `${TRAKT_API_BASE}/search/show?query=${encodeURIComponent(title.slice(0, 80))}&limit=3`;
  const res = await fetchWithTimeout(url, { headers: traktHeaders(token) });
  if (res.status === 429) throw new Error('Trakt rate limit (429)');
  if (!res.ok) return null;
  const json = await res.json();
  return json?.[0]?.show || null;
}

async function isEpisodeAlreadyWatched(traktId, season, episode, token) {
  if (!Number.isFinite(Number(traktId))) return false;
  const url = `${TRAKT_API_BASE}/shows/${encodeURIComponent(String(traktId))}/progress/watched?hidden=false&specials=false`;
  const res = await fetchWithTimeout(url, { headers: traktHeaders(token) });
  if (!res.ok) return false;
  const data = await res.json();
  const seasonObj = data?.seasons?.find((s) => Number(s.number) === Number(season));
  const epObj = seasonObj?.episodes?.find((e) => Number(e.number) === Number(episode));
  return Boolean(epObj?.completed);
}

export async function syncBookmarkToTrakt(bookmark) {
  const token = await refreshTraktTokenIfNeeded();
  if (!token) return { skipped: true, reason: 'not_connected' };

  // Uniquement les séries TV (les animés passent par AniList / MAL)
  if (String(bookmark?.type || '').toLowerCase() !== 'series') {
    return { skipped: true, reason: 'unsupported_type' };
  }

  const progress = Math.floor(Number(bookmark?.chapter) || 0);
  const season = Math.max(1, Math.floor(Number(bookmark?.season) || 1));
  const score = extractTraktScore(bookmark);
  const isPlanning = bookmark?.status === 'planning';
  const isCompleted = bookmark?.status === 'completed';

  if (progress <= 0 && !isPlanning && !isCompleted && score === null) {
    return { skipped: true, reason: 'no_progress' };
  }

  const cleanTitle = String(bookmark.title || '').replace(/\s*[·•].*$/, '').trim();
  let traktId = bookmark?.traktId ? Number(bookmark.traktId) : null;

  if (!traktId) {
    const show = await searchTraktShow(cleanTitle, token);
    traktId = show?.ids?.trakt || null;
  }
  if (!traktId) return { skipped: true, reason: 'not_found' };

  let didPost = false;

  // 1. Statut "À voir" -> Watchlist
  if (isPlanning) {
    const res = await fetchWithTimeout(`${TRAKT_API_BASE}/sync/watchlist`, {
      method: 'POST',
      headers: traktHeaders(token),
      body: JSON.stringify({ shows: [{ ids: { trakt: traktId } }] }),
    });
    if (res.status === 429) throw new Error('Trakt rate limit (429)');
    if (!res.ok) throw new Error(`Trakt watchlist ${res.status}`);
    didPost = true;
  } else if (isCompleted) {
    // 2. Série complétée -> marque la série entière vue
    const res = await fetchWithTimeout(`${TRAKT_API_BASE}/sync/history`, {
      method: 'POST',
      headers: traktHeaders(token),
      body: JSON.stringify({ shows: [{ ids: { trakt: traktId } }] }),
    });
    if (res.status === 429) throw new Error('Trakt rate limit (429)');
    if (!res.ok) throw new Error(`Trakt history ${res.status}`);
    didPost = true;
  } else if (progress > 0) {
    // 3. Épisode en cours / vu -> ajoute l'épisode à l'historique s'il n'y est pas déjà
    const alreadyWatched = await isEpisodeAlreadyWatched(traktId, season, progress, token);
    if (!alreadyWatched) {
      const res = await fetchWithTimeout(`${TRAKT_API_BASE}/sync/history`, {
        method: 'POST',
        headers: traktHeaders(token),
        body: JSON.stringify({
          shows: [
            {
              ids: { trakt: traktId },
              seasons: [{ number: season, episodes: [{ number: progress }] }],
            },
          ],
        }),
      });
      if (res.status === 429) throw new Error('Trakt rate limit (429)');
      if (!res.ok) throw new Error(`Trakt history ${res.status}`);
      didPost = true;
    }
  }

  // 4. Note sur 10 (Trakt limite les POST à 1 req/sec)
  if (score !== null) {
    if (didPost) await new Promise((r) => setTimeout(r, 1100));
    const res = await fetchWithTimeout(`${TRAKT_API_BASE}/sync/ratings`, {
      method: 'POST',
      headers: traktHeaders(token),
      body: JSON.stringify({
        shows: [{ rating: score, ids: { trakt: traktId } }],
      }),
    });
    if (res.status === 429) throw new Error('Trakt rate limit (429)');
    if (!res.ok) throw new Error(`Trakt ratings ${res.status}`);
  }

  return { ok: true, traktId };
}

export async function exportAllBookmarksToTrakt(bookmarksMap) {
  const token = await refreshTraktTokenIfNeeded();
  if (!token) throw new Error('Connecte-toi d’abord à Trakt.');

  const list = Object.values(bookmarksMap || {}).filter((bm) => {
    if (String(bm?.type || '').toLowerCase() !== 'series') return false;
    const progress = Math.floor(Number(bm?.chapter) || 0);
    return progress > 0 || bm?.status === 'planning' || bm?.status === 'completed';
  });

  const prevRes = await chrome.storage.local.get(TRAKT_EXPORT_STATE_KEY);
  const prev = prevRes?.[TRAKT_EXPORT_STATE_KEY];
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
    [TRAKT_EXPORT_STATE_KEY]: {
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
      const res = await syncBookmarkToTrakt(bm);
      if (res?.ok) exported++;
      else skipped++;
    } catch (err) {
      if (/429|rate limit/i.test(err?.message || '')) {
        await new Promise((r) => setTimeout(r, 5000));
        try {
          const retry = await syncBookmarkToTrakt(bm);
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
      [TRAKT_EXPORT_STATE_KEY]: {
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

    // Respecte la limite Trakt de 1 POST / seconde
    await new Promise((r) => setTimeout(r, 1100));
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
  await chrome.storage.local.set({ [TRAKT_EXPORT_STATE_KEY]: finalState });
  return { ok: true, ...finalState };
}