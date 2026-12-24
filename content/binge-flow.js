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
    en: { next: 'Next chapter in {s}s', now: 'Now', cancel: 'Cancel', hint: '↑ / Esc', prevCh: 'Previous chapter', nextCh: 'Next chapter' },
    fr: { next: 'Chapitre suivant dans {s}s', now: 'Maintenant', cancel: 'Annuler', hint: '↑ / Échap', prevCh: 'Chapitre précédent', nextCh: 'Chapitre suivant' },
    zh: { next: '{s}秒后跳转下一话', now: '立即跳转', cancel: '取消', hint: '↑ / Esc', prevCh: '上一话', nextCh: '下一话' },
    es: { next: 'Siguiente capítulo en {s}s', now: 'Ahora', cancel: 'Cancelar', hint: '↑ / Esc', prevCh: 'Capítulo anterior', nextCh: 'Siguiente capítulo' },
    ar: { next: 'الفصل التالي خلال {s}ث', now: 'الآن', cancel: 'إلغاء', hint: '↑ / Esc', prevCh: 'الفصل السابق', nextCh: 'الفصل التالي' },
    pt: { next: 'Próximo capítulo em {s}s', now: 'Agora', cancel: 'Cancelar', hint: '↑ / Esc', prevCh: 'Capítulo anterior', nextCh: 'Próximo capítulo' },
    id: { next: 'Chapter berikutnya dalam {s}d', now: 'Sekarang', cancel: 'Batal', hint: '↑ / Esc', prevCh: 'Chapter sebelumnya', nextCh: 'Chapter berikutnya' },
    ja: { next: '{s}秒後に次の話へ', now: '今すぐ', cancel: 'キャンセル', hint: '↑ / Esc', prevCh: '前の話', nextCh: '次の話' },
    ru: { next: 'Следующая глава через {s}с', now: 'Сейчас', cancel: 'Отмена', hint: '↑ / Esc', prevCh: 'Предыдущая глава', nextCh: 'Следующая глава' },
    de: { next: 'Nächstes Kapitel in {s}s', now: 'Jetzt', cancel: 'Abbrechen', hint: '↑ / Esc', prevCh: 'Vorheriges Kapitel', nextCh: 'Nächstes Kapitel' },
    it: { next: 'Prossimo capitolo tra {s}s', now: 'Ora', cancel: 'Annulla', hint: '↑ / Esc', prevCh: 'Capitolo precedente', nextCh: 'Prossimo capitolo' },
  };

  let enabled = true;
  let lang = 'en';
  let ignoredDomains = [];
  let triggeredForUrl = '';
  let lastUrl = window.location.href;
  let pillHost = null;
  let edgeHost = null;
  let edgeTimer = null;
  let edgeState = { prevUrl: '', nextUrl: '' };
  let countdownTimer = null;
  let remainingSec = COUNTDOWN_SEC;
  let triggerScrollY = 0;
  let activeNextTarget = null;
  let scrollDebounce = null;
  let edgeRefreshTimer = null;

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

  function getReaderImages() {
    const imgs = [];
    const list = document.querySelectorAll('img');
    for (let i = 0; i < list.length; i++) {
      const img = list[i];
      if (img.closest('[class*="comment" i], [id*="comment" i], [class*="disqus" i], footer, aside, [class*="sidebar" i], [class*="related" i], [class*="recommend" i]')) {
        continue;
      }
      const r = img.getBoundingClientRect();
      if (r.width >= 260 && r.height >= 160) {
        imgs.push({ el: img, rect: r });
      }
    }
    return imgs;
  }

  function isAtChapterEnd() {
    const m = getScrollMetrics();
    const images = getReaderImages();
    if (images.length >= 2) {
      let maxBottom = -Infinity;
      for (const item of images) {
        if (item.rect.bottom > maxBottom) maxBottom = item.rect.bottom;
      }
      if (m.y >= 200 && maxBottom <= window.innerHeight + 90) {
        return true;
      }
    }
    return m.max >= 280 && (m.ratio >= 0.96 || m.remaining <= 120);
  }

  function isLikelyChapterPage() {
    if (isCurrentHostIgnored()) return false;
    if (globalThis.__KUVIO_VIDEO_ACTIVE__ === window.location.href) return false;
    if (NON_READER_HOSTS.test(window.location.hostname)) return false;
    const url = window.location.href.toLowerCase();
    if (/(chapter|chapitre|cap[íi]tulo|kapitel|capitolo|ch[-_/]?\d+|lecture|\/read\/|\/novel\/|\/volume[-_/]?\d+|\/tome[-_/]?\d+)/i.test(url)) {
      return true;
    }
    return getReaderImages().length >= 3;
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

  function parseChapterNum(str) {
    const m = String(str || '').match(/(?:ch(?:ap(?:ter|itre)?)?|ep(?:isode)?|#|vol(?:ume)?|tome|cap[íi]tulo)?\s*(\d+(?:\.\d+)?)/i);
    return m ? parseFloat(m[1]) : NaN;
  }

  function findAdjacentChapterTarget(direction = 'next') {
    const isNext = direction === 'next';

    // 1. <link rel="next|prev">
    const linkRel = document.querySelector(`link[rel="${isNext ? 'next' : 'prev'}"]`);
    if (linkRel?.href) {
      const safe = isValidSameOriginUrl(linkRel.href);
      if (safe) return { url: safe, el: null };
    }

    // 2. Known reader/CMS next/prev-chapter selectors
    const selectors = isNext
      ? [
          '.nav-next a.next_page',
          'a.btn.next_page',
          'a.ch-next-btn',
          '.nextprev a[rel="next"]',
          'a._nextEpisode',
          'a.pg_next',
          'a[rel="next"]',
          '.next-chap a',
          '.chap-next a',
          'a.next_chap',
          'a.next-chapter',
          '.chapter-nav a.next',
          '.btn-next',
          'a[data-direction="next"]',
          'a.md-btn-next',
        ]
      : [
          '.nav-previous a.prev_page',
          'a.btn.prev_page',
          'a.ch-prev-btn',
          '.nextprev a[rel="prev"]',
          'a._prevEpisode',
          'a.pg_prev',
          'a[rel="prev"]',
          '.prev-chap a',
          '.chap-prev a',
          'a.prev_chap',
          'a.prev-chapter',
          '.chapter-nav a.prev',
          '.btn-prev',
          'a[data-direction="prev"]',
          'a.md-btn-prev',
        ];
    const PAGINATION_RE = isNext ? /\bpage\s*(?:suivante|next)\b|\bnext\s*page\b/i : /\bpage\s*(?:pr[ée]c[ée]dente|prev(?:ious)?)\b|\bprev(?:ious)?\s*page\b/i;

    for (const sel of selectors) {
      for (const el of document.querySelectorAll(sel)) {
        if (el.closest('[class*="comment" i], [id*="comment" i], [class*="disqus" i]')) continue;
        if (el.classList.contains('disabled') || el.getAttribute('aria-disabled') === 'true') continue;
        const label = `${el.textContent || ''} ${el.getAttribute('title') || ''} ${el.getAttribute('aria-label') || ''}`.trim();
        if (PAGINATION_RE.test(label)) continue;
        if (el.tagName === 'A') {
          const safe = isValidSameOriginUrl(el.getAttribute('href') || el.href);
          if (safe) return { url: safe, el };
        } else {
          return { url: null, el };
        }
      }
    }

    // 3. Visible text / title / aria-label matching (strictly excluding pagination)
    const TEXT_RE = isNext
      ? /^[→›»►▶\s]*(?:next\s+chapter|chapitre\s+suivant|cap[íi]tulo\s+siguiente|pr[óo]ximo\s+cap[íi]tulo|n[äa]chstes\s+kapitel|capitolo\s+successivo|next\s+ep(?:isode)?|ep(?:isode)?\s+suivant|suivant|next|siguiente|pr[óo]ximo|次へ|次の話|下一章|下一話)\s*[→›»►▶]?$/i
      : /^[←‹«◄◀\s]*(?:prev(?:ious)?\s+chapter|chapitre\s+pr[ée]c[ée]dent|cap[íi]tulo\s+anterior|vorheriges\s+kapitel|capitolo\s+precedente|prev(?:ious)?\s+ep(?:isode)?|ep(?:isode)?\s+pr[ée]c[ée]dent|pr[ée]c[ée]dent|prev(?:ious)?|anterior|前へ|前の話|上一章|上一話)\s*[←‹«◄◀]?$/i;
    const candidates = document.querySelectorAll('a, button');
    for (let i = 0; i < candidates.length && i < 350; i++) {
      const el = candidates[i];
      if (el.closest('header, [class*="comment" i], [id*="comment" i], [class*="disqus" i]')) continue;
      if (el.disabled || el.classList.contains('disabled') || el.getAttribute('aria-disabled') === 'true') continue;
      const probes = [
        String(el.textContent || '').replace(/\s+/g, ' ').trim(),
        String(el.getAttribute('title') || '').replace(/\s+/g, ' ').trim(),
        String(el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim(),
      ];
      const matched = probes.some((p) => p && p.length <= 36 && !PAGINATION_RE.test(p) && TEXT_RE.test(p));
      if (!matched) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) continue;
      if (el.tagName === 'A') {
        const safe = isValidSameOriginUrl(el.getAttribute('href') || el.href);
        if (safe) return { url: safe, el };
      } else {
        return { url: null, el };
      }
    }

    // 4. Chapter <select> dropdown fallback (auto-detects ascending vs descending order)
    const selects = document.querySelectorAll('select');
    for (const sel of selects) {
      if (sel.closest('[class*="comment" i], [id*="comment" i], header')) continue;
      const opts = Array.from(sel.options || []);
      if (opts.length < 2) continue;
      const sig = `${sel.id || ''} ${sel.name || ''} ${sel.className || ''}`;
      const looksChapterSelect =
        /(chap|ep|vol|tome|list)/i.test(sig) ||
        opts.slice(0, 5).some((o) => /(chapter|chapitre|ch\.?\s*\d|ep\.?\s*\d)/i.test(o.text || ''));
      if (!looksChapterSelect) continue;
      const idx = sel.selectedIndex;
      if (idx < 0 || idx >= opts.length) continue;

      const firstNum = parseChapterNum(opts[0].text || opts[0].value);
      const lastNum = parseChapterNum(opts[opts.length - 1].text || opts[opts.length - 1].value);
      const descending = Number.isFinite(firstNum) && Number.isFinite(lastNum) && firstNum > lastNum;
      const targetIdx = isNext ? (descending ? idx - 1 : idx + 1) : (descending ? idx + 1 : idx - 1);
      if (targetIdx < 0 || targetIdx >= opts.length) continue;

      const targetOpt = opts[targetIdx];
      const rawUrl = targetOpt.getAttribute('data-url') || targetOpt.getAttribute('data-href') || targetOpt.value;
      const safe = isValidSameOriginUrl(rawUrl);
      if (safe) return { url: safe, el: null };
    }

    return null;
  }

  function findNextChapterLink() {
    return findAdjacentChapterTarget('next');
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

  function clearEdgeNav() {
    if (edgeTimer) {
      clearTimeout(edgeTimer);
      edgeTimer = null;
    }
    edgeHost?.remove();
    edgeHost = null;
    edgeState = { prevUrl: '', nextUrl: '' };
  }

  function navigateToTarget(target) {
    clearBingePill();
    if (edgeTimer) {
      clearTimeout(edgeTimer);
      edgeTimer = null;
    }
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

  function navigateToNext() {
    navigateToTarget(activeNextTarget);
  }

  function mountEdgeNavButtons() {
    if (!enabled || !isLikelyChapterPage()) {
      clearEdgeNav();
      return;
    }
    const prevTarget = findAdjacentChapterTarget('prev');
    const nextTarget = findAdjacentChapterTarget('next');
    if (!prevTarget && !nextTarget) {
      clearEdgeNav();
      return;
    }
    const prevKey = prevTarget?.url || (prevTarget?.el ? '__el__' : '');
    const nextKey = nextTarget?.url || (nextTarget?.el ? '__el__' : '');
    if (edgeHost && edgeState.prevUrl === prevKey && edgeState.nextUrl === nextKey) return;

    clearEdgeNav();
    edgeState = { prevUrl: prevKey, nextUrl: nextKey };

    edgeHost = document.createElement('div');
    edgeHost.id = 'kuvio-edge-nav-host';
    const shadow = edgeHost.attachShadow({ mode: 'closed' });

    const CIRC = 2 * Math.PI * 20;
    const style = document.createElement('style');
    style.textContent = `
      .kv-edge-btn {
        all: unset;
        position: fixed;
        top: 50%;
        transform: translateY(-50%);
        width: 48px;
        height: 112px;
        z-index: 2147483644;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 999px;
        cursor: pointer;
        opacity: 0;
        background: rgba(11, 12, 16, 0.78);
        border: 1px solid rgba(255, 255, 255, 0.16);
        backdrop-filter: blur(8px);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
        color: #f4f4f6;
        transition: opacity 0.22s ease, border-color 0.22s ease, transform 0.22s ease;
        user-select: none;
      }
      .kv-edge-btn.kv-prev { left: 8px; }
      .kv-edge-btn.kv-next { right: 18px; }
      .kv-edge-btn:hover, .kv-edge-btn:focus-visible {
        opacity: 1;
        border-color: rgba(245, 184, 65, 0.75);
      }
      .kv-edge-icon {
        position: relative;
        width: 44px;
        height: 44px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 26px;
        font-weight: 700;
        line-height: 1;
      }
      .kv-edge-ring {
        position: absolute;
        inset: 0;
        transform: rotate(-90deg);
        pointer-events: none;
      }
      .kv-edge-ring circle {
        fill: none;
        stroke-width: 2.6;
      }
      .kv-edge-ring .kv-ring-bg {
        stroke: rgba(255, 255, 255, 0.12);
      }
      .kv-edge-ring .kv-ring-fg {
        stroke: #f5b841;
        stroke-linecap: round;
        stroke-dasharray: ${CIRC};
        stroke-dashoffset: ${CIRC};
        transition: stroke-dashoffset 0s linear;
      }
      .kv-edge-btn.kv-dwelling .kv-edge-ring .kv-ring-fg {
        stroke-dashoffset: 0;
        transition: stroke-dashoffset 2s linear;
      }
      @media (prefers-reduced-motion: reduce) {
        .kv-edge-btn, .kv-edge-ring .kv-ring-fg { transition: none; }
      }
    `;

    function makeEdgeButton(direction, target) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `kv-edge-btn ${direction === 'prev' ? 'kv-prev' : 'kv-next'}`;
      const label = bt(direction === 'prev' ? 'prevCh' : 'nextCh');
      btn.title = label;
      btn.setAttribute('aria-label', label);

      const iconWrap = document.createElement('span');
      iconWrap.className = 'kv-edge-icon';

      const ns = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('class', 'kv-edge-ring');
      svg.setAttribute('viewBox', '0 0 44 44');
      const bg = document.createElementNS(ns, 'circle');
      bg.setAttribute('class', 'kv-ring-bg');
      bg.setAttribute('cx', '22');
      bg.setAttribute('cy', '22');
      bg.setAttribute('r', '20');
      const fg = document.createElementNS(ns, 'circle');
      fg.setAttribute('class', 'kv-ring-fg');
      fg.setAttribute('cx', '22');
      fg.setAttribute('cy', '22');
      fg.setAttribute('r', '20');
      svg.append(bg, fg);

      const arrow = document.createElement('span');
      arrow.textContent = direction === 'prev' ? '‹' : '›';
      iconWrap.append(svg, arrow);
      btn.appendChild(iconWrap);

      const cancelDwell = () => {
        if (edgeTimer) {
          clearTimeout(edgeTimer);
          edgeTimer = null;
        }
        btn.classList.remove('kv-dwelling');
      };

      btn.addEventListener('mouseenter', () => {
        cancelDwell();
        // Force reflow so transition restarts cleanly
        void btn.offsetWidth;
        btn.classList.add('kv-dwelling');
        edgeTimer = setTimeout(() => {
          edgeTimer = null;
          btn.classList.remove('kv-dwelling');
          const fresh = findAdjacentChapterTarget(direction) || target;
          navigateToTarget(fresh);
        }, 2000);
      });
      btn.addEventListener('mouseleave', cancelDwell);
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        cancelDwell();
        const fresh = findAdjacentChapterTarget(direction) || target;
        navigateToTarget(fresh);
      });

      return btn;
    }

    shadow.appendChild(style);
    if (prevTarget) shadow.appendChild(makeEdgeButton('prev', prevTarget));
    if (nextTarget) shadow.appendChild(makeEdgeButton('next', nextTarget));
    (document.body || document.documentElement).appendChild(edgeHost);
  }

  function scheduleEdgeRefresh() {
    if (edgeRefreshTimer) return;
    edgeRefreshTimer = setTimeout(() => {
      edgeRefreshTimer = null;
      if (window.location.href !== lastUrl) {
        lastUrl = window.location.href;
        triggeredForUrl = '';
        clearBingePill();
        clearEdgeNav();
      }
      if (enabled && !isCurrentHostIgnored()) {
        mountEdgeNavButtons();
      }
    }, 500);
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
    if (!enabled || isCurrentHostIgnored()) {
      clearBingePill();
      clearEdgeNav();
    } else {
      scheduleEdgeRefresh();
    }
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
    window.addEventListener('popstate', scheduleEdgeRefresh);
    window.addEventListener('hashchange', scheduleEdgeRefresh);
    mountEdgeNavButtons();

    const mo = new MutationObserver(() => {
      if (enabled && !document.hidden) scheduleEdgeRefresh();
    });
    if (document.body) {
      mo.observe(document.body, { childList: true, subtree: true });
    }

    document.addEventListener(
      'scroll',
      () => {
        const m = getScrollMetrics();
        if (pillHost && m.y < triggerScrollY - 40) {
          clearBingePill();
          return;
        }
        if (isAtChapterEnd()) {
          if (scrollDebounce) clearTimeout(scrollDebounce);
          scrollDebounce = setTimeout(() => {
            scrollDebounce = null;
            if (isAtChapterEnd()) {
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
