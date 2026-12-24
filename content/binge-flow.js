/**
 * Kuvio Binge Flow (Reading Mode).
 * When reaching the end of a manga/webtoon/LN chapter, displays a sleek 5s countdown
 * pill to auto-open the next chapter while preserving Cinema Mode and Auto-Scroll.
 * Instant effortless cancel: scroll up, press Escape, or click Cancel.
 */
(() => {
  'use strict';

  if (window !== window.top) return;

  const CARRY_KEY = 'kuvio_binge_carry_v1';
  const COUNTDOWN_SEC = 5;

  const NON_READER_HOSTS =
    /(?:^|\.)(youtube\.com|youtu\.be|netflix\.com|disneyplus\.com|primevideo\.com|crunchyroll\.com|animationdigitalnetwork\.|hidive\.|max\.com|hbomax\.|tv\.apple\.com|paramountplus\.|canalplus\.|arte\.tv|france\.tv|stremio\.|plex\.tv|viki\.com|m6\.fr|6play\.fr|tf1\.fr|hulu\.com|peacocktv\.com|tubitv\.com|pluto\.tv|bilibili\.tv|wcostream\.|wcofun\.|wco\.tv|kickassanime\.|allanime\.|molotov\.tv|reanime\.|twitch\.tv|tiktok\.com|instagram\.com|facebook\.com|twitter\.com|x\.com|reddit\.com|discord\.com|github\.com|gitlab\.com|stackoverflow\.com|google\.|bing\.com|amazon\.|ebay\.|wikipedia\.org|deeplol\.gg|op\.gg|u\.gg|anime-sama\.|voiranime\.|hianime\.|aniwatch\.|miruro\.|animepahe\.|franime\.|kaido\.|movix\.|coflix\.|imdb\.com|anilist\.co|myanimelist\.net|allocine\.fr|senscritique\.com|letterboxd\.com|trakt\.tv|themoviedb\.org|novelupdates\.com|mangaupdates\.com|goodreads\.com|fandom\.com)$/i;

  const BINGE_I18N = {
    en: { next: 'Next chapter in {s}s', now: 'Now', cancel: 'Cancel', hint: '↑ / Esc' },
    fr: { next: 'Chapitre suivant dans {s}s', now: 'Maintenant', cancel: 'Annuler', hint: '↑ / Échap' },
    zh: { next: '{s}秒后跳转下一话', now: '立即跳转', cancel: '取消', hint: '↑ / Esc' },
    es: { next: 'Siguiente capítulo en {s}s', now: 'Ahora', cancel: 'Cancelar', hint: '↑ / Esc' },
    ar: { next: 'الفصل التالي خلال {s}ث', now: 'الآن', cancel: 'إلغاء', hint: '↑ / Esc' },
    pt: { next: 'Próximo capítulo em {s}s', now: 'Agora', cancel: 'Cancelar', hint: '↑ / Esc' },
    id: { next: 'Chapter berikutnya dalam {s}d', now: 'Sekarang', cancel: 'Batal', hint: '↑ / Esc' },
    ja: { next: '{s}秒後に次の話へ', now: '今すぐ', cancel: 'キャンセル', hint: '↑ / Esc' },
    ru: { next: 'Следующая глава через {s}с', now: 'Сейчас', cancel: 'Отмена', hint: '↑ / Esc' },
    de: { next: 'Nächstes Kapitel in {s}s', now: 'Jetzt', cancel: 'Abbrechen', hint: '↑ / Esc' },
    it: { next: 'Prossimo capitolo tra {s}s', now: 'Ora', cancel: 'Annulla', hint: '↑ / Esc' },
  };

  let enabled = true;
  let lang = 'en';
  let ignoredDomains = [];
  let triggeredForUrl = '';
  let pillHost = null;
  let countdownTimer = null;
  let remainingSec = COUNTDOWN_SEC;
  let triggerScrollY = 0;
  let activeNextTarget = null;
  let scrollDebounce = null;

  function bt(key) {
    return BINGE_I18N[lang]?.[key] || BINGE_I18N.en[key];
  }

  function isCurrentHostIgnored() {
    if (!ignoredDomains.length) return false;
    const host = window.location.hostname.toLowerCase().replace(/^www\./, '');
    return ignoredDomains.some((d) => host === d || host.endsWith(`.${d}`));
  }

  function isTypingInField(target) {
    if (!target || typeof target !== 'object') return false;
    const tag = String(target.tagName || '').toUpperCase();
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(target.isContentEditable);
  }

  function getScrollMetrics() {
    const maxDoc = document.documentElement.scrollHeight - window.innerHeight;
    if (maxDoc > 120) {
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      return { y, max: maxDoc, ratio: y / maxDoc, remaining: maxDoc - y };
    }
    return { y: 0, max: 0, ratio: 0, remaining: Infinity };
  }

  function isLikelyChapterPage() {
    if (isCurrentHostIgnored()) return false;
    if (globalThis.__KUVIO_VIDEO_ACTIVE__ === window.location.href) return false;
    if (NON_READER_HOSTS.test(window.location.hostname)) return false;
    const url = window.location.href.toLowerCase();
    if (/(chapter|chapitre|cap[íi]tulo|kapitel|capitolo|ch[-_/]?\d+|lecture|\/read\/|\/novel\/|\/volume[-_/]?\d+|\/tome[-_/]?\d+)/i.test(url)) {
      return true;
    }
    let bigImgs = 0;
    for (const img of document.querySelectorAll('img')) {
      const r = img.getBoundingClientRect();
      if (r.width >= 280 && r.height >= 180) {
        bigImgs++;
        if (bigImgs >= 3) return true;
      }
    }
    return false;
  }

  function isValidSameOriginUrl(rawHref) {
    if (!rawHref) return null;
    const trimmed = String(rawHref).trim();
    if (!trimmed || trimmed === '#' || /^javascript:/i.test(trimmed)) return null;
    try {
      const u = new URL(trimmed, window.location.href);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
      if (u.origin !== window.location.origin) return null;
      if (u.href.split('#')[0] === window.location.href.split('#')[0]) return null;
      return u.href;
    } catch {
      return null;
    }
  }

  function findNextChapterLink() {
    // 1. <link rel="next">
    const linkRel = document.querySelector('link[rel="next"]');
    if (linkRel?.href) {
      const safe = isValidSameOriginUrl(linkRel.href);
      if (safe) return { url: safe, el: null };
    }

    // 2. Known reader/CMS next-chapter selectors
    const selectors = [
      '.nav-next a.next_page',
      'a.btn.next_page',
      'a.ch-next-btn',
      '.nextprev a[rel="next"]',
      'a._nextEpisode',
      'a.pg_next',
      'a[rel="next"]',
      '.next-chap a',
      '.chap-next a',
    ];
    for (const sel of selectors) {
      for (const el of document.querySelectorAll(sel)) {
        if (el.closest('[class*="comment" i], [id*="comment" i], [class*="disqus" i]')) continue;
        if (el.classList.contains('disabled') || el.getAttribute('aria-disabled') === 'true') continue;
        const txt = String(el.textContent || '').trim().toLowerCase();
        if (/\bpage\s*(?:suivante|next)\b/.test(txt)) continue;
        const safe = isValidSameOriginUrl(el.getAttribute('href') || el.href);
        if (safe) return { url: safe, el };
      }
    }

    // 3. Visible text matching (strictly excluding pagination "next page")
    const NEXT_TEXT_RE =
      /^(?:next\s+chapter|chapitre\s+suivant|cap[íi]tulo\s+siguiente|pr[óo]ximo\s+cap[íi]tulo|n[äa]chstes\s+kapitel|capitolo\s+successivo|suivant|next|siguiente|pr[óo]ximo|次へ|次の話|下一章|下一話)\s*[→›»►▶]?$/i;
    const candidates = document.querySelectorAll('a, button');
    for (let i = 0; i < candidates.length && i < 300; i++) {
      const el = candidates[i];
      if (el.closest('header, [class*="comment" i], [id*="comment" i], [class*="disqus" i]')) continue;
      if (el.disabled || el.classList.contains('disabled') || el.getAttribute('aria-disabled') === 'true') continue;
      const txt = String(el.textContent || '').replace(/\s+/g, ' ').trim();
      if (!txt || txt.length > 32 || !NEXT_TEXT_RE.test(txt)) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) continue;
      if (el.tagName === 'A') {
        const safe = isValidSameOriginUrl(el.getAttribute('href') || el.href);
        if (safe) return { url: safe, el };
      } else {
        return { url: null, el };
      }
    }
    return null;
  }

  function clearBingePill() {
    if (countdownTimer) {
      clearInterval(countdownTimer);
      countdownTimer = null;
    }
    activeNextTarget = null;
    pillHost?.remove();
    pillHost = null;
  }

  function navigateToNext() {
    const target = activeNextTarget;
    clearBingePill();
    if (!target) return;

    try {
      sessionStorage.setItem(
        CARRY_KEY,
        JSON.stringify({
          ts: Date.now(),
          autoScroll: Boolean(globalThis.__KUVIO_AUTOSCROLL_ACTIVE__),
          cinema: Boolean(globalThis.__KUVIO_CINEMA_ACTIVE__),
        })
      );
    } catch {
      // Silencieux
    }

    if (target.url) {
      window.location.assign(target.url);
    } else if (target.el && typeof target.el.click === 'function') {
      target.el.click();
    }
  }

  function showBingePill(target) {
    if (pillHost || !enabled) return;
    activeNextTarget = target;
    remainingSec = COUNTDOWN_SEC;
    triggerScrollY = getScrollMetrics().y;

    pillHost = document.createElement('div');
    pillHost.id = 'kuvio-binge-flow-host';
    const shadow = pillHost.attachShadow({ mode: 'closed' });

    const style = document.createElement('style');
    style.textContent = `
      .kv-wrap {
        position: fixed;
        bottom: 24px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 2147483647;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        min-width: 280px;
        max-width: calc(100vw - 24px);
        background: rgba(11, 12, 16, 0.95);
        backdrop-filter: blur(10px);
        border: 1px solid rgba(245, 184, 65, 0.65);
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.55);
        border-radius: 14px;
        color: #f4f4f6;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      }
      .kv-row {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 10px 14px;
      }
      .kv-label {
        font-size: 13px;
        font-weight: 600;
        white-space: nowrap;
        font-variant-numeric: tabular-nums;
      }
      .kv-hint {
        font-size: 10px;
        color: #8b93a7;
        white-space: nowrap;
      }
      .kv-now, .kv-cancel {
        all: unset;
        cursor: pointer;
        padding: 5px 12px;
        border-radius: 999px;
        font-size: 12px;
        font-weight: 700;
        white-space: nowrap;
      }
      .kv-now {
        background: #f5b841;
        color: #0b0c10;
      }
      .kv-now:hover { filter: brightness(1.06); }
      .kv-cancel {
        background: rgba(255, 255, 255, 0.1);
        color: #e5e7eb;
        border: 1px solid rgba(255, 255, 255, 0.18);
      }
      .kv-cancel:hover { background: rgba(239, 68, 68, 0.25); }
      .kv-bar-track {
        height: 3px;
        width: 100%;
        background: rgba(255, 255, 255, 0.08);
      }
      .kv-bar-fill {
        height: 100%;
        width: 100%;
        background: linear-gradient(90deg, #f5b841, #fbbf24);
        transform-origin: left center;
        animation: kv-shrink ${COUNTDOWN_SEC}s linear forwards;
      }
      @keyframes kv-shrink {
        from { transform: scaleX(1); }
        to { transform: scaleX(0); }
      }
      @media (prefers-reduced-motion: reduce) {
        .kv-bar-fill { animation: none; }
      }
    `;

    const wrap = document.createElement('div');
    wrap.className = 'kv-wrap';
    const row = document.createElement('div');
    row.className = 'kv-row';

    const lbl = document.createElement('span');
    lbl.className = 'kv-label';
    lbl.textContent = bt('next').replace('{s}', String(remainingSec));

    const btnNow = document.createElement('button');
    btnNow.type = 'button';
    btnNow.className = 'kv-now';
    btnNow.textContent = bt('now');
    btnNow.addEventListener('click', (e) => {
      e.stopPropagation();
      navigateToNext();
    });

    const btnCancel = document.createElement('button');
    btnCancel.type = 'button';
    btnCancel.className = 'kv-cancel';
    btnCancel.textContent = bt('cancel');
    btnCancel.addEventListener('click', (e) => {
      e.stopPropagation();
      clearBingePill();
    });

    const hint = document.createElement('span');
    hint.className = 'kv-hint';
    hint.textContent = bt('hint');

    const track = document.createElement('div');
    track.className = 'kv-bar-track';
    const fill = document.createElement('div');
    fill.className = 'kv-bar-fill';
    track.appendChild(fill);

    row.append(lbl, btnNow, btnCancel, hint);
    wrap.append(row, track);
    shadow.append(style, wrap);
    (document.body || document.documentElement).appendChild(pillHost);

    countdownTimer = setInterval(() => {
      remainingSec--;
      if (remainingSec <= 0) {
        navigateToNext();
      } else {
        lbl.textContent = bt('next').replace('{s}', String(remainingSec));
      }
    }, 1000);
  }

  function tryTriggerBinge() {
    if (!enabled || pillHost) return;
    if (document.hidden || isTypingInField(document.activeElement)) return;
    if (triggeredForUrl === window.location.href) return;
    if (!isLikelyChapterPage()) return;

    const target = findNextChapterLink();
    if (!target) return;

    triggeredForUrl = window.location.href;
    showBingePill(target);
  }

  function applySettings(settings) {
    if (!settings || typeof settings !== 'object') return;
    enabled = settings.bingeFlowEnabled !== false;
    if (settings.language && BINGE_I18N[settings.language]) lang = settings.language;
    ignoredDomains = Array.isArray(settings.ignoredDomains)
      ? settings.ignoredDomains.map((d) => String(d || '').trim().toLowerCase().replace(/^www\./, '')).filter(Boolean)
      : [];
    if (!enabled || isCurrentHostIgnored()) clearBingePill();
  }

  async function init() {
    try {
      const data = await chrome.storage.local.get('settings_v1');
      applySettings(data?.settings_v1);
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area === 'local' && changes.settings_v1?.newValue) {
          applySettings(changes.settings_v1.newValue);
        }
      });
    } catch {
      // defaults
    }

    window.addEventListener('kuvio:chapter-end', tryTriggerBinge);

    document.addEventListener(
      'scroll',
      () => {
        const m = getScrollMetrics();
        if (pillHost && m.y < triggerScrollY - 40) {
          clearBingePill();
          return;
        }
        if (m.max < 280) return;
        if (m.ratio >= 0.97 || m.remaining <= 120) {
          if (scrollDebounce) clearTimeout(scrollDebounce);
          scrollDebounce = setTimeout(() => {
            scrollDebounce = null;
            const cur = getScrollMetrics();
            if (cur.max >= 280 && (cur.ratio >= 0.97 || cur.remaining <= 120)) {
              tryTriggerBinge();
            }
          }, 350);
        }
      },
      { passive: true, capture: true }
    );

    window.addEventListener(
      'wheel',
      (e) => {
        if (pillHost && e.deltaY < -15) clearBingePill();
      },
      { passive: true }
    );

    window.addEventListener('keydown', (e) => {
      if (pillHost && e.key === 'Escape') {
        clearBingePill();
      }
    });

    document.addEventListener('focusin', (e) => {
      if (pillHost && isTypingInField(e.target)) clearBingePill();
    });
  }

  if (document.readyState === 'complete') {
    setTimeout(init, 600);
  } else {
    window.addEventListener('load', () => setTimeout(init, 600), { once: true });
  }
})();
