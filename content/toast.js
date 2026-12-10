/**
 * Notification discrète isolée dans un Shadow DOM fermé (Phase 4).
 * Aucun innerHTML : tout est construit via DOM natif et textContent.
 */
(() => {
  'use strict';

  const ROOT_ID = 'manga-tracker-toast-host';
  const AUTO_DISMISS_MS = 20000;

  let currentHost = null;
  let dismissTimer = null;

  function removeToast() {
    if (dismissTimer) {
      clearTimeout(dismissTimer);
      dismissTimer = null;
    }
    if (currentHost && currentHost.parentNode) {
      currentHost.parentNode.removeChild(currentHost);
    }
    currentHost = null;
  }

  /**
   * Affiche une demande de confirmation lors d'un saut de chapitre suspect.
   */
  function showMissclickToast({ title, currentChapter, newChapter, onConfirm, onIgnore }) {
    removeToast();

    const host = document.createElement('div');
    host.id = ROOT_ID;
    host.style.cssText = 'position:fixed;bottom:20px;right:20px;z-index:2147483647;';

    // Shadow DOM fermé : totalement invisible pour les scripts du site visité
    const shadow = host.attachShadow({ mode: 'closed' });

    const style = document.createElement('style');
    style.textContent = `
      .card {
        width: 310px;
        background: #18181b;
        color: #f4f4f5;
        border: 1px solid #3f3f46;
        border-radius: 12px;
        padding: 14px 16px;
        box-shadow: 0 10px 25px rgba(0, 0, 0, 0.45);
        font-family: system-ui, -apple-system, sans-serif;
        font-size: 13px;
        line-height: 1.4;
        animation: slideIn 0.2s ease-out;
      }
      @keyframes slideIn {
        from { opacity: 0; transform: translateY(12px); }
        to { opacity: 1; transform: translateY(0); }
      }
      .header {
        font-weight: 600;
        font-size: 13px;
        color: #fbbf24;
        margin-bottom: 6px;
      }
      .body {
        color: #d4d4d8;
        margin-bottom: 12px;
        word-break: break-word;
      }
      .actions {
        display: flex;
        gap: 8px;
        justify-content: flex-end;
      }
      button {
        border: none;
        border-radius: 6px;
        padding: 6px 12px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        transition: opacity 0.15s ease;
      }
      button:hover { opacity: 0.85; }
      .btn-ignore {
        background: #27272a;
        color: #e4e4e7;
      }
      .btn-confirm {
        background: #3b82f6;
        color: #ffffff;
      }
    `;

    const card = document.createElement('div');
    card.className = 'card';

    const header = document.createElement('div');
    header.className = 'header';
    header.textContent = 'Saut de chapitre détecté';

    const body = document.createElement('div');
    body.className = 'body';
    body.textContent = `${title} : passer du ch. ${currentChapter} au ch. ${newChapter} ?`;

    const actions = document.createElement('div');
    actions.className = 'actions';

    const btnIgnore = document.createElement('button');
    btnIgnore.type = 'button';
    btnIgnore.className = 'btn-ignore';
    btnIgnore.textContent = 'Ignorer';
    btnIgnore.addEventListener('click', () => {
      removeToast();
      if (typeof onIgnore === 'function') onIgnore();
    });

    const btnConfirm = document.createElement('button');
    btnConfirm.type = 'button';
    btnConfirm.className = 'btn-confirm';
    btnConfirm.textContent = 'Mettre à jour';
    btnConfirm.addEventListener('click', () => {
      removeToast();
      if (typeof onConfirm === 'function') onConfirm();
    });

    actions.append(btnIgnore, btnConfirm);
    card.append(header, body, actions);
    shadow.append(style, card);

    (document.body || document.documentElement).appendChild(host);
    currentHost = host;

    dismissTimer = setTimeout(removeToast, AUTO_DISMISS_MS);
  }

  // Namespace interne (dans le monde isolé de Chrome, invisible pour la page)
  globalThis.__MANGA_TRACKER__ = globalThis.__MANGA_TRACKER__ || {};
  globalThis.__MANGA_TRACKER__.showMissclickToast = showMissclickToast;
  globalThis.__MANGA_TRACKER__.removeToast = removeToast;
})();