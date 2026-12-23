// Kuvio Extension - Read-Only Web Hub Sync Bridge
// Runs strictly on the official Kuvio Web Hub (https://yanimakai.github.io).
// Only exports sanitized bookmark progress when explicitly requested by a user click.
(() => {
  const ALLOWED_ORIGIN = 'https://yanimakai.github.io';
  const MAX_MESSAGE_BYTES = 4096;
  const MAX_EXPORT_ITEMS = 2000;
  const ALLOWED_TYPES = new Set(['KUVIO_WEB_PING', 'KUVIO_WEB_GET_LIBRARY', 'KUVIO_WEB_ADD_BOOKMARK']);

  function isAllowedOrigin(origin) {
    return typeof origin === 'string' && origin === ALLOWED_ORIGIN;
  }

  function sanitizeHttpUrl(value) {
    const raw = typeof value === 'string' ? value.trim() : '';
    if (!raw) return '';
    try {
      const parsed = new URL(raw);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : '';
    } catch {
      return '';
    }
  }

  if (!isAllowedOrigin(window.location.origin)) return;

  const getExtVersion = () => {
    try { return chrome.runtime?.getManifest?.()?.version || '1.0.0'; } catch { return '1.0.0'; }
  };

  const reply = (payload) => {
    try { window.postMessage(payload, ALLOWED_ORIGIN); } catch {}
  };

  // Announce presence cleanly to the Kuvio Web Hub
  reply({ type: 'KUVIO_EXT_READY', version: getExtVersion() });

  window.addEventListener('message', async (event) => {
    if (event.source !== window || !isAllowedOrigin(event.origin)) return;
    const msg = event.data;
    if (!msg || typeof msg !== 'object' || Array.isArray(msg)) return;
    if (typeof msg.type !== 'string' || !ALLOWED_TYPES.has(msg.type)) return;

    try {
      const serialized = JSON.stringify(msg);
      if (serialized.length > MAX_MESSAGE_BYTES) return;
    } catch {
      return;
    }

    if (msg.type === 'KUVIO_WEB_PING') {
      reply({ type: 'KUVIO_EXT_PONG', version: getExtVersion() });
      return;
    }

    if (msg.type === 'KUVIO_WEB_GET_LIBRARY') {
      const rawReqId = msg.requestId;
      const validReqId =
        (typeof rawReqId === 'string' && rawReqId.length > 0 && rawReqId.length <= 128) ||
        (typeof rawReqId === 'number' && Number.isFinite(rawReqId));
      if (!validReqId) return;

      try {
        if (!chrome.storage?.local?.get) {
          reply({ type: 'KUVIO_EXT_LIBRARY', requestId: rawReqId, error: 'READ_FAILED' });
          return;
        }
        const res = await chrome.storage.local.get(['bookmarks_v1', 'settings_v1']);
        const raw = res?.bookmarks_v1;
        const username = String(res?.settings_v1?.profileName || '').trim().slice(0, 28) || 'Kuvio';
        const list = Array.isArray(raw) ? raw : raw && typeof raw === 'object' ? Object.values(raw) : [];
        // Strip internal/sensitive fields; share only public media metadata & progress
        const bookmarks = list
          .filter((b) => b && typeof b === 'object' && (b.title || b.name))
          .slice(0, MAX_EXPORT_ITEMS)
          .map((b) => ({
            id: String(b.id || '').slice(0, 160),
            title: String(b.title || b.name).slice(0, 300),
            category: String(b.category || b.type || 'manga').slice(0, 32),
            status: String(b.status || '').slice(0, 32),
            chapter: Number(b.chapter) || 0,
            episode: Number(b.episode) || 0,
            progress: Number(b.progress) || 0,
            rating: Number(b.rating || b.score) || 0,
            year: Number(b.year) || 0,
            cover: sanitizeHttpUrl(b.cover || b.coverUrl || b.image),
            genres: Array.isArray(b.genres)
              ? b.genres.filter((g) => typeof g === 'string').slice(0, 4).map((g) => g.slice(0, 40))
              : [],
            studio: String(b.studio || '').slice(0, 120),
            site: String(b.site || '').slice(0, 120),
            anilistId: b.anilistId ? Number(b.anilistId) || null : null,
            malId: b.malId ? Number(b.malId) || null : null,
            rewatchCount: Number(b.rewatchCount) || 0,
            updatedAt: Number(b.updatedAt || b.lastRead) || 0,
            completedAt: Number(b.completedAt) || 0
          }));
        reply({ type: 'KUVIO_EXT_LIBRARY', requestId: rawReqId, bookmarks, username });
      } catch {
        reply({ type: 'KUVIO_EXT_LIBRARY', requestId: rawReqId, error: 'READ_FAILED' });
      }
      return;
    }

    if (msg.type === 'KUVIO_WEB_ADD_BOOKMARK') {
      const rawReqId = msg.requestId;
      const validReqId =
        (typeof rawReqId === 'string' && rawReqId.length > 0 && rawReqId.length <= 128) ||
        (typeof rawReqId === 'number' && Number.isFinite(rawReqId));
      if (!validReqId) return;

      const item = msg.item;
      if (!item || typeof item !== 'object' || typeof item.title !== 'string' || !item.title.trim()) {
        reply({ type: 'KUVIO_EXT_ADD_RESULT', requestId: rawReqId, ok: false, error: 'INVALID_ITEM' });
        return;
      }

      try {
        chrome.runtime.sendMessage(
          { action: 'WEB_HUB_ADD_BOOKMARK', payload: item },
          (res) => {
            if (chrome.runtime?.lastError) {
              reply({ type: 'KUVIO_EXT_ADD_RESULT', requestId: rawReqId, ok: false, error: 'EXT_ERROR' });
              return;
            }
            reply({
              type: 'KUVIO_EXT_ADD_RESULT',
              requestId: rawReqId,
              ok: Boolean(res?.ok),
              status: res?.status || '',
              error: res?.error || null,
            });
          }
        );
      } catch {
        reply({ type: 'KUVIO_EXT_ADD_RESULT', requestId: rawReqId, ok: false, error: 'EXT_ERROR' });
      }
    }
  });
})();
