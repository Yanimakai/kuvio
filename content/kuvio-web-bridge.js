// Kuvio Extension - Read-Only Web Hub Sync Bridge
// Runs strictly on the official Kuvio Web Hub (yanimakai.github.io/kuvio & localhost).
// Only exports sanitized bookmark progress when explicitly requested by a user click.
(() => {
  const ALLOWED_ORIGINS = new Set([
    'https://yanimakai.github.io',
    'http://localhost',
    'http://127.0.0.1'
  ]);

  function isAllowedOrigin(origin) {
    if (!origin) return false;
    if (ALLOWED_ORIGINS.has(origin)) return true;
    return /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  }

  if (!isAllowedOrigin(window.location.origin)) return;

  const getExtVersion = () => {
    try { return chrome.runtime?.getManifest?.()?.version || '1.0.1'; } catch { return '1.0.1'; }
  };

  const reply = (payload) => {
    try { window.postMessage(payload, window.location.origin); } catch {}
  };

  // Announce presence cleanly to the Kuvio Web Hub
  reply({ type: 'KUVIO_EXT_READY', version: getExtVersion() });

  window.addEventListener('message', async (event) => {
    if (event.source !== window || !isAllowedOrigin(event.origin)) return;
    const msg = event.data;
    if (!msg || typeof msg !== 'object') return;

    if (msg.type === 'KUVIO_WEB_PING') {
      reply({ type: 'KUVIO_EXT_PONG', version: getExtVersion() });
      return;
    }

    if (msg.type === 'KUVIO_WEB_GET_LIBRARY' && msg.requestId) {
      try {
        const res = await chrome.storage.local.get(['bookmarks_v1']);
        const raw = res?.bookmarks_v1;
        const list = Array.isArray(raw) ? raw : raw && typeof raw === 'object' ? Object.values(raw) : [];
        // Strip internal/sensitive fields; share only public media metadata & progress
        const bookmarks = list
          .filter((b) => b && (b.title || b.name))
          .map((b) => ({
            id: b.id || '',
            title: b.title || b.name,
            category: b.category || b.type || 'manga',
            status: b.status || '',
            chapter: Number(b.chapter) || 0,
            episode: Number(b.episode) || 0,
            progress: Number(b.progress) || 0,
            rating: Number(b.rating || b.score) || 0,
            year: Number(b.year) || 0,
            cover: b.cover || b.coverUrl || b.image || '',
            genres: Array.isArray(b.genres) ? b.genres.slice(0, 4) : [],
            studio: b.studio || '',
            site: b.site || '',
            anilistId: b.anilistId || null,
            malId: b.malId || null,
            updatedAt: b.updatedAt || b.lastRead || 0,
            completedAt: b.completedAt || 0
          }));
        reply({ type: 'KUVIO_EXT_LIBRARY', requestId: msg.requestId, bookmarks, username: 'Kuvio' });
      } catch {
        reply({ type: 'KUVIO_EXT_LIBRARY', requestId: msg.requestId, error: 'READ_FAILED' });
      }
    }
  });
})();
