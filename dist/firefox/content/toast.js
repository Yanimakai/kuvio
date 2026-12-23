/**
 * Notification discrète isolée dans un Shadow DOM fermé (Phase 4).
 * Aucun innerHTML : tout est construit via DOM natif et textContent.
 */
(() => {
  'use strict';

  const ROOT_ID = 'manga-tracker-toast-host';
  const AUTO_DISMISS_MS = 20000;

  const TOAST_I18N = {
    en: { header: 'Chapter jump detected', body: '{title}: jump from ch. {cur} to ch. {next}?', ignore: 'Ignore', confirm: 'Update' },
    fr: { header: 'Saut de chapitre détecté', body: '{title} : passer du ch. {cur} au ch. {next} ?', ignore: 'Ignorer', confirm: 'Mettre à jour' },
    zh: { header: '检测到章节跳转', body: '{title}：要从第 {cur} 话跳转到第 {next} 话吗？', ignore: '忽略', confirm: '更新' },
    es: { header: 'Salto de capítulo detectado', body: '{title}: ¿pasar del cap. {cur} al cap. {next}?', ignore: 'Ignorar', confirm: 'Actualizar' },
    ar: { header: 'تم اكتشاف قفزة في الفصول', body: '{title}: هل تريد الانتقال من الفصل {cur} إلى الفصل {next}؟', ignore: 'تجاهل', confirm: 'تحديث' },
    pt: { header: 'Salto de capítulo detectado', body: '{title}: ir do cap. {cur} para o cap. {next}?', ignore: 'Ignorar', confirm: 'Atualizar' },
    id: { header: 'Lompatan bab terdeteksi', body: '{title}: pindah dari bab {cur} ke bab {next}?', ignore: 'Abaikan', confirm: 'Perbarui' },
    ja: { header: 'チャプターの飛びを検出', body: '{title}：第{cur}話から第{next}話に更新しますか？', ignore: '無視', confirm: '更新する' },
    ru: { header: 'Обнаружен скачок глав', body: '{title}: перейти с гл. {cur} на гл. {next}?', ignore: 'Пропустить', confirm: 'Обновить' },
    de: { header: 'Kapitelsprung erkannt', body: '{title}: von Kap. {cur} zu Kap. {next} wechseln?', ignore: 'Ignorieren', confirm: 'Aktualisieren' },
    it: { header: 'Salto di capitolo rilevato', body: '{title}: passare dal cap. {cur} al cap. {next}?', ignore: 'Ignora', confirm: 'Aggiorna' },
  };

  let currentLang = 'en';
  try {
    chrome.storage?.local?.get('settings_v1')?.then((res) => {
      const lang = res?.settings_v1?.language;
      if (lang && TOAST_I18N[lang]) currentLang = lang;
    }).catch(() => {});
  } catch {
    // Extension context invalidated
  }

  try {
    chrome.storage?.onChanged?.addListener((changes, area) => {
      if (area === 'local' && changes.settings_v1?.newValue?.language) {
        const lang = changes.settings_v1.newValue.language;
        if (TOAST_I18N[lang]) currentLang = lang;
      }
    });
  } catch {
    // Extension context invalidated
  }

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
        background: rgba(11, 12, 16, 0.96);
        color: #f4f4f5;
        border: 1px solid rgba(245, 184, 65, 0.45);
        border-radius: 12px;
        padding: 14px 16px;
        box-shadow: 0 10px 25px rgba(0, 0, 0, 0.5);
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
        color: #f5b841;
        margin-bottom: 6px;
      }
      .body {
        color: #d4d4d8;
        margin-bottom: 12px;
        word-break: break-word;
        font-variant-numeric: tabular-nums;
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
      button:focus-visible {
        outline: 2px solid #f5b841;
        outline-offset: 2px;
      }
      .btn-ignore {
        background: #27272a;
        color: #e4e4e7;
      }
      .btn-confirm {
        background: #f5b841;
        color: #0b0c10;
      }
      @media (prefers-reduced-motion: reduce) {
        .card {
          animation: none;
        }
        button {
          transition: none;
        }
      }
    `;

    const copy = TOAST_I18N[currentLang] || TOAST_I18N.en;

    const card = document.createElement('div');
    card.className = 'card';
    card.setAttribute('role', 'status');
    card.setAttribute('aria-live', 'polite');
    if (currentLang === 'ar') card.dir = 'rtl';

    const header = document.createElement('div');
    header.className = 'header';
    header.textContent = copy.header;

    const body = document.createElement('div');
    body.className = 'body';
    body.textContent = copy.body
      .replace('{title}', title)
      .replace('{cur}', String(currentChapter))
      .replace('{next}', String(newChapter));

    const actions = document.createElement('div');
    actions.className = 'actions';

    const btnIgnore = document.createElement('button');
    btnIgnore.type = 'button';
    btnIgnore.className = 'btn-ignore';
    btnIgnore.textContent = copy.ignore;
    btnIgnore.addEventListener('click', () => {
      removeToast();
      if (typeof onIgnore === 'function') onIgnore();
    });

    const btnConfirm = document.createElement('button');
    btnConfirm.type = 'button';
    btnConfirm.className = 'btn-confirm';
    btnConfirm.textContent = copy.confirm;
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