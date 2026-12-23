/**
 * Suivi d'engagement (temps de lecture / scroll) et coordination anti-missclick (Phase 4 & 6).
 */
(() => {
  'use strict';

  const DEBUG = false;
  const log = (...args) => {
    if (DEBUG) console.info('[Manga Tracker]', ...args);
  };

  let activeCleanup = null;

  function cleanupActiveTracker() {
    if (typeof activeCleanup === 'function') {
      activeCleanup();
      activeCleanup = null;
    }
    globalThis.__MANGA_TRACKER__?.removeToast?.();
  }

  function findInnerScrollContainer() {
    const minHeight = window.innerHeight * 0.4;
    let best = null;
    let bestArea = 0;
    const candidates = document.querySelectorAll('main, article, section, div');
    for (let i = 0; i < candidates.length && i < 800; i++) {
      const el = candidates[i];
      const scrollable = el.scrollHeight - el.clientHeight;
      if (scrollable <= 80) continue;
      const rect = el.getBoundingClientRect();
      if (rect.height < minHeight || rect.width < 220) continue;
      const style = window.getComputedStyle(el);
      if (style.overflowY !== 'auto' && style.overflowY !== 'scroll') continue;
      const area = rect.width * rect.height;
      if (area > bestArea) {
        bestArea = area;
        best = el;
      }
    }
    return best;
  }

  function getScrollPercent() {
    const doc = document.documentElement;
    const maxScroll = doc.scrollHeight - window.innerHeight;
    if (maxScroll > 80) {
      const scrollTop = window.scrollY || doc.scrollTop || 0;
      return Math.min(100, Math.round((scrollTop / maxScroll) * 100));
    }
    const inner = findInnerScrollContainer();
    if (!inner) return 0;
    const innerMax = inner.scrollHeight - inner.clientHeight;
    if (innerMax <= 50) return 0;
    return Math.min(100, Math.round((inner.scrollTop / innerMax) * 100));
  }

  function sendForceUpdate(bookmarkId, detection) {
    try {
      chrome.runtime?.sendMessage?.(
        {
          action: 'CONFIRM_UPDATE',
          payload: {
            id: bookmarkId,
            chapter: detection.chapter,
            url: detection.url,
            title: detection.title,
            type: detection.type,
            ...(detection.firstChapter ? { firstChapter: detection.firstChapter } : {}),
            ...(detection.firstUrl ? { firstUrl: detection.firstUrl } : {}),
            ...(detection.seriesUrl ? { seriesUrl: detection.seriesUrl } : {}),
          },
        },
        (response) => {
          if (chrome.runtime?.lastError) return;
          if (response?.ok) {
            log('Mise à jour confirmée :', response.bookmark);
          }
        }
      );
    } catch {
      // Silencieux si le contexte d'extension est invalidé
    }
  }

  function submitDetection(detection) {
    try {
      chrome.runtime?.sendMessage?.(
        { action: 'PAGE_DETECTED', payload: detection },
        (response) => {
          if (chrome.runtime?.lastError) {
            log('Erreur de communication :', chrome.runtime.lastError.message);
            return;
          }
          if (!response?.ok) {
            log('Échec sauvegarde :', response?.error);
            return;
          }

          if (response.status === 'needs_confirmation') {
            log(
              `Missclick potentiel (${response.bookmark.chapter} → ${detection.chapter}), attente de confirmation.`
            );
            globalThis.__MANGA_TRACKER__?.showMissclickToast?.({
              title: response.bookmark.title,
              currentChapter: response.bookmark.chapter,
              newChapter: detection.chapter,
              onConfirm: () => sendForceUpdate(response.bookmark.id, detection),
              onIgnore: () => log('Saut de chapitre ignoré.'),
            });
            return;
          }

          log(`Sauvegardé (${response.status}) :`, response.bookmark);
        }
      );
    } catch {
      // Silencieux si le contexte d'extension est invalidé
    }
  }

  /**
   * Attend que l'utilisateur soit réellement engagé (temps ou scroll) avant de sauvegarder.
   */
  function trackDetection(detection) {
    cleanupActiveTracker();

    try {
      chrome.runtime?.sendMessage?.({ action: 'GET_SETTINGS' }, (response) => {
        if (chrome.runtime?.lastError) return;

        const settings = response?.settings || {
          minReadTimeSeconds: 10,
          minScrollPercent: 15,
        };

        let committed = false;

        const commit = () => {
          if (committed) return;
          if (globalThis.__KUVIO_VIDEO_ACTIVE__ === window.location.href) {
            committed = true;
            cleanupActiveTracker();
            return;
          }
          committed = true;
          cleanupActiveTracker();
          submitDetection(detection);
        };

        // Vérifie immédiatement si l'utilisateur a déjà scrollé au-delà du seuil pendant le chargement
        if (getScrollPercent() >= settings.minScrollPercent) {
          commit();
          return;
        }

        // Déclencheur 1 : Temps cumulé sur l'onglet actif (mis en pause au lieu de repartir à 0)
        const targetMs = Math.max(1000, (Number(settings.minReadTimeSeconds) || 10) * 1000);
        let elapsedMs = 0;
        let visibleSince = null;
        let timerId = null;

        const startReadTimer = () => {
          if (timerId !== null || committed) return;
          if (document.visibilityState !== 'visible') return;
          const remaining = Math.max(0, targetMs - elapsedMs);
          if (remaining === 0) {
            commit();
            return;
          }
          visibleSince = Date.now();
          timerId = setTimeout(() => {
            timerId = null;
            visibleSince = null;
            if (document.visibilityState === 'visible') {
              commit();
            }
          }, remaining);
        };

        const pauseReadTimer = () => {
          if (visibleSince !== null) {
            elapsedMs += Math.max(0, Date.now() - visibleSince);
            visibleSince = null;
          }
          if (timerId !== null) {
            clearTimeout(timerId);
            timerId = null;
          }
        };

        const onVisibilityChange = () => {
          if (document.visibilityState === 'visible') {
            startReadTimer();
          } else {
            pauseReadTimer();
          }
        };

        startReadTimer();
        document.addEventListener('visibilitychange', onVisibilityChange);

        // Déclencheur 2 : Scroll suffisant sur la page (fenêtre ou conteneur interne)
        const onScroll = () => {
          if (getScrollPercent() >= settings.minScrollPercent) {
            commit();
          }
        };

        document.addEventListener('scroll', onScroll, { passive: true, capture: true });

        activeCleanup = () => {
          pauseReadTimer();
          document.removeEventListener('visibilitychange', onVisibilityChange);
          document.removeEventListener('scroll', onScroll, { capture: true });
        };
      });
    } catch {
      // Silencieux si le contexte d'extension est invalidé
    }
  }

  globalThis.__MANGA_TRACKER__ = globalThis.__MANGA_TRACKER__ || {};
  globalThis.__MANGA_TRACKER__.trackDetection = trackDetection;
  globalThis.__MANGA_TRACKER__.cleanupActiveTracker = cleanupActiveTracker;
})();