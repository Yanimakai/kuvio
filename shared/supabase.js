// shared/supabase.js
const SUPABASE_URL = 'https://uhbznqglzxlhladzzzzl.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_iIaFaJNq7pV7Upu8GvYR2g_kfDEBPZN';

export const AUTH_STORAGE_KEY = 'auth_session_v1';
export const SYNC_META_KEY = 'sync_meta_v1';

export function isSupabaseConfigured() {
  return (
    SUPABASE_URL.startsWith('https://') &&
    !SUPABASE_URL.includes('TON_PROJECT_URL') &&
    SUPABASE_ANON_KEY.length > 20 &&
    !SUPABASE_ANON_KEY.includes('TA_CLE_ANON')
  );
}

// --- Gestion de la session locale ---

export async function getStoredSession() {
  const res = await chrome.storage.local.get(AUTH_STORAGE_KEY);
  return res?.[AUTH_STORAGE_KEY] || null;
}

export async function saveSession(session) {
  await chrome.storage.local.set({ [AUTH_STORAGE_KEY]: session });
}

export async function clearSession() {
  await chrome.storage.local.remove([AUTH_STORAGE_KEY, SYNC_META_KEY]);
}

function normalizeAuthPayload(data) {
  const expiresIn = Number(data.expires_in) || 3600;
  return {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: Date.now() + expiresIn * 1000,
    user: {
      id: data.user?.id,
      email: data.user?.email || '',
    },
  };
}

// --- Helpers HTTP ---

const REQUEST_TIMEOUT_MS = 12000;

async function fetchWithTimeout(url, options = {}, timeoutMs = REQUEST_TIMEOUT_MS, retry429 = true) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  let res;
  try {
    res = await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timeoutId);
  }
  if (retry429 && res.status === 429) {
    const retryAfterSec = Number(res.headers?.get('Retry-After'));
    const delayMs = Number.isFinite(retryAfterSec) && retryAfterSec > 0
      ? Math.min(3000, Math.round(retryAfterSec * 1000))
      : 800;
    await new Promise((r) => setTimeout(r, delayMs));
    return fetchWithTimeout(url, options, timeoutMs, false);
  }
  return res;
}

function buildHeaders(accessToken = null, extra = {}) {
  const headers = {
    apikey: SUPABASE_ANON_KEY,
    'Content-Type': 'application/json',
    ...extra,
  };
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }
  return headers;
}

async function parseJsonSafe(res) {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function extractErrorMessage(data, fallback) {
  return (
    data?.error_description ||
    data?.msg ||
    data?.message ||
    data?.error ||
    fallback
  );
}

// --- Authentification (Email / Mot de passe) ---

export async function signUp(email, password) {
  const res = await fetchWithTimeout(`${SUPABASE_URL}/auth/v1/signup`, {
    method: 'POST',
    headers: buildHeaders(),
    body: JSON.stringify({
      email: String(email || '').trim(),
      password: String(password || ''),
    }),
  });

  const data = await parseJsonSafe(res);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${extractErrorMessage(data, 'Sign up failed.')}`);
  }

  // Si la confirmation d'email est désactivée, Supabase renvoie directement une session
  if (data?.access_token && data?.user) {
    const session = normalizeAuthPayload(data);
    await saveSession(session);
    return { session, needsEmailConfirm: false };
  }

  return { session: null, needsEmailConfirm: true };
}

export async function signIn(email, password) {
  const res = await fetchWithTimeout(
    `${SUPABASE_URL}/auth/v1/token?grant_type=password`,
    {
      method: 'POST',
      headers: buildHeaders(),
      body: JSON.stringify({
        email: String(email || '').trim(),
        password: String(password || ''),
      }),
    }
  );

  const data = await parseJsonSafe(res);
  if (!res.ok || !data?.access_token) {
    throw new Error(extractErrorMessage(data, 'Invalid email or password.'));
  }

  const session = normalizeAuthPayload(data);
  await saveSession(session);
  return session;
}

export async function refreshSession(currentSession) {
  if (!currentSession?.refresh_token) return null;

  const res = await fetchWithTimeout(
    `${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`,
    {
      method: 'POST',
      headers: buildHeaders(),
      body: JSON.stringify({ refresh_token: currentSession.refresh_token }),
    }
  );

  const data = await parseJsonSafe(res);
  if (!res.ok || !data?.access_token) {
    // Refresh token expiré ou révoqué : on nettoie la session locale
    await clearSession();
    return null;
  }

  const refreshed = normalizeAuthPayload(data);
  await saveSession(refreshed);
  return refreshed;
}

export async function getValidSession() {
  const session = await getStoredSession();
  if (!session?.access_token || !session?.user?.id) return null;

  // Renouvelle automatiquement si le token expire dans moins de 60 secondes
  if (Date.now() >= (session.expires_at || 0) - 60_000) {
    return refreshSession(session);
  }
  return session;
}

export async function signOut() {
  const session = await getStoredSession();
  if (session?.access_token) {
    try {
      await fetchWithTimeout(`${SUPABASE_URL}/auth/v1/logout`, {
        method: 'POST',
        headers: buildHeaders(session.access_token),
      }, 6000, false);
    } catch {
      // On déconnecte localement même hors-ligne
    }
  }
  await clearSession();
}

// --- Profil (plan free / pro) ---

export async function fetchUserProfile(session) {
  const s = session || (await getValidSession());
  if (!s) return null;

  const url = `${SUPABASE_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(s.user.id)}&select=id,plan,updated_at`;
  const res = await fetchWithTimeout(url, {
    method: 'GET',
    headers: buildHeaders(s.access_token),
  });

  if (!res.ok) return null;
  const rows = await parseJsonSafe(res);
  return Array.isArray(rows) ? rows[0] || null : null;
}

// --- Synchro Bookmarks (REST API) ---

export async function pullBookmarksSince(sinceMs = 0, session = null) {
  const s = session || (await getValidSession());
  if (!s) throw new Error('Not authenticated.');

  const filter = sinceMs > 0 ? `&updated_at=gt.${Math.floor(sinceMs)}` : '';
  const url =
    `${SUPABASE_URL}/rest/v1/bookmarks` +
    `?user_id=eq.${encodeURIComponent(s.user.id)}` +
    `${filter}&select=bookmark_id,data,updated_at,deleted_at&order=updated_at.asc`;

  const res = await fetchWithTimeout(url, {
    method: 'GET',
    headers: buildHeaders(s.access_token),
  });

  const data = await parseJsonSafe(res);
  if (!res.ok) {
    throw new Error(extractErrorMessage(data, 'Failed to fetch cloud bookmarks.'));
  }
  return Array.isArray(data) ? data : [];
}

export async function pushBookmarksBatch(rows, session = null) {
  if (!Array.isArray(rows) || rows.length === 0) return;
  const s = session || (await getValidSession());
  if (!s) throw new Error('Not authenticated.');

  const payload = rows.map((row) => ({
    user_id: s.user.id,
    bookmark_id: String(row.bookmark_id),
    data: row.data || {},
    updated_at: Number(row.updated_at) || Date.now(),
    deleted_at: row.deleted_at ? Number(row.deleted_at) : null,
  }));

  const url = `${SUPABASE_URL}/rest/v1/bookmarks?on_conflict=user_id,bookmark_id`;
  const res = await fetchWithTimeout(url, {
    method: 'POST',
    headers: buildHeaders(s.access_token, {
      Prefer: 'resolution=merge-duplicates,return=minimal',
    }),
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const data = await parseJsonSafe(res);
    throw new Error(extractErrorMessage(data, 'Failed to push cloud bookmarks.'));
  }
}

// --- Synchro Paramètres ---

export async function pullUserSettings(session = null) {
  const s = session || (await getValidSession());
  if (!s) return null;

  const url =
    `${SUPABASE_URL}/rest/v1/user_settings` +
    `?user_id=eq.${encodeURIComponent(s.user.id)}&select=data,updated_at`;

  const res = await fetchWithTimeout(url, {
    method: 'GET',
    headers: buildHeaders(s.access_token),
  });

  if (!res.ok) return null;
  const rows = await parseJsonSafe(res);
  return Array.isArray(rows) ? rows[0] || null : null;
}

export async function pushUserSettings(settingsData, updatedAt = Date.now(), session = null) {
  const s = session || (await getValidSession());
  if (!s) throw new Error('Not authenticated.');

  const url = `${SUPABASE_URL}/rest/v1/user_settings?on_conflict=user_id`;
  const res = await fetchWithTimeout(url, {
    method: 'POST',
    headers: buildHeaders(s.access_token, {
      Prefer: 'resolution=merge-duplicates,return=minimal',
    }),
    body: JSON.stringify([
      {
        user_id: s.user.id,
        data: settingsData,
        updated_at: Number(updatedAt) || Date.now(),
      },
    ]),
  });

  if (!res.ok) {
    const data = await parseJsonSafe(res);
    throw new Error(extractErrorMessage(data, 'Failed to push cloud settings.'));
  }
}