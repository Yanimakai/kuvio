// Kuvio Studio Web - 1-Click Site <-> Extension Sync Bridge (Zero Backend, Read-Only)
// Communicates safely with content/kuvio-web-bridge.js via window.postMessage.

let connected = false;
let extVersion = '';
let initialized = false;
let reqCounter = 0;
const pending = new Map();
const listeners = new Set();

function notify() {
  listeners.forEach((cb) => {
    try { cb(connected, extVersion); } catch {}
  });
}

export function isExtensionConnected() {
  return connected;
}

export function getExtensionVersion() {
  return extVersion;
}

export function onExtensionStatusChange(cb) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function initExtensionBridge() {
  if (initialized) return;
  initialized = true;

  window.addEventListener('message', (event) => {
    if (event.source !== window || !event.data || typeof event.data !== 'object') return;
    if (
      event.origin &&
      event.origin !== 'null' &&
      window.location.origin &&
      window.location.origin !== 'null' &&
      event.origin !== window.location.origin
    ) {
      return;
    }
    const msg = event.data;

    if (msg.type === 'KUVIO_EXT_READY' || msg.type === 'KUVIO_EXT_PONG') {
      const nextVer = String(msg.version || '1.0');
      const changed = !connected || extVersion !== nextVer;
      connected = true;
      extVersion = nextVer;
      if (changed) notify();
      return;
    }

    if (msg.type === 'KUVIO_EXT_LIBRARY' && msg.requestId) {
      const entry = pending.get(msg.requestId);
      if (!entry) return;
      clearTimeout(entry.timer);
      pending.delete(msg.requestId);
      if (msg.error) {
        entry.reject(new Error(msg.error));
      } else {
        entry.resolve({
          bookmarks: Array.isArray(msg.bookmarks) ? msg.bookmarks : [],
          username: String(msg.username || 'Kuvio')
        });
      }
      return;
    }

    if (msg.type === 'KUVIO_EXT_ADD_RESULT' && msg.requestId) {
      const entry = pending.get(msg.requestId);
      if (!entry) return;
      clearTimeout(entry.timer);
      pending.delete(msg.requestId);
      if (!msg.ok) {
        entry.reject(new Error(msg.error || 'ADD_FAILED'));
      } else {
        entry.resolve({ ok: true, status: String(msg.status || 'added') });
      }
    }
  });

  // Probe immediately + short retry in case content script loads at document_idle
  const ping = () => {
    try { window.postMessage({ type: 'KUVIO_WEB_PING' }, window.location.origin || '*'); } catch {}
  };
  ping();
  setTimeout(ping, 450);
  setTimeout(ping, 1400);
}

export function requestExtensionLibrary(timeoutMs = 2400) {
  initExtensionBridge();
  return new Promise((resolve, reject) => {
    const requestId = `kv_${Date.now()}_${++reqCounter}`;
    const timer = setTimeout(() => {
      pending.delete(requestId);
      reject(new Error('EXT_NOT_INSTALLED'));
    }, timeoutMs);

    pending.set(requestId, { resolve, reject, timer });
    try {
      window.postMessage({ type: 'KUVIO_WEB_GET_LIBRARY', requestId }, window.location.origin || '*');
    } catch {
      clearTimeout(timer);
      pending.delete(requestId);
      reject(new Error('EXT_NOT_INSTALLED'));
    }
  });
}

export function addBookmarkToExtension(item, timeoutMs = 2500) {
  initExtensionBridge();
  return new Promise((resolve, reject) => {
    const requestId = `kv_add_${Date.now()}_${++reqCounter}`;
    const timer = setTimeout(() => {
      pending.delete(requestId);
      reject(new Error('EXT_NOT_INSTALLED'));
    }, timeoutMs);

    pending.set(requestId, { resolve, reject, timer });
    try {
      window.postMessage(
        { type: 'KUVIO_WEB_ADD_BOOKMARK', requestId, item },
        window.location.origin || '*'
      );
    } catch {
      clearTimeout(timer);
      pending.delete(requestId);
      reject(new Error('EXT_NOT_INSTALLED'));
    }
  });
}

export function toKuvioBackupJson(bookmarks, username = 'Kuvio') {
  return JSON.stringify({ username, bookmarks: Array.isArray(bookmarks) ? bookmarks : [] });
}
