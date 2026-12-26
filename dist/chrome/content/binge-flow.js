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
  const PREV_HISTORY_KEY = 'kuvio_binge_prev_v1';
  const CHARGE_DISTANCE_PX = 820;
  const TOUCH_CHARGE_DISTANCE_PX = 260;
  const TOUCH_DECISION_PX = 14;
  const TOUCH_PULL_DEADZONE_PX = 34;
  const TOUCH_PULL_CHARGE_PX = 120;
  const BOTTOM_ARRIVAL_CAP = 0.20;
  const BOTTOM_LATCH_MIN_MS = 500;
  const BOTTOM_STREAM_GAP_MS = 160;
  const BOTTOM_SPRING_IDLE_MS = 1200;
  const BOTTOM_SPRING_DURATION_MS = 360;
  const BOTTOM_REF_SPEED_PER_SEC = 1.10;
  const BOTTOM_MAX_CHARGE_PER_SEC = 1.85;

  const NON_READER_HOSTS =
    /(?:^|\.)(youtube\.com|youtu\.be|netflix\.com|disneyplus\.com|primevideo\.com|crunchyroll\.com|animationdigitalnetwork\.|hidive\.|max\.com|hbomax\.|tv\.apple\.com|paramountplus\.|canalplus\.|arte\.tv|france\.tv|stremio\.|plex\.tv|viki\.com|m6\.fr|6play\.fr|tf1\.fr|hulu\.com|peacocktv\.com|tubitv\.com|pluto\.tv|bilibili\.tv|wcostream\.|wcofun\.|wco\.tv|kickassanime\.|allanime\.|molotov\.tv|reanime\.|twitch\.tv|tiktok\.com|instagram\.com|facebook\.com|twitter\.com|x\.com|reddit\.com|discord\.com|github\.com|gitlab\.com|stackoverflow\.com|google\.|bing\.com|amazon\.|ebay\.|wikipedia\.org|deeplol\.gg|op\.gg|u\.gg|anime-sama\.|voiranime\.|hianime\.|aniwatch\.|miruro\.|animepahe\.|franime\.|kaido\.|movix\.|coflix\.|imdb\.com|anilist\.co|myanimelist\.net|allocine\.fr|senscritique\.com|letterboxd\.com|trakt\.tv|themoviedb\.org|novelupdates\.com|mangaupdates\.com|goodreads\.com|fandom\.com)$/i;

  const BINGE_I18N = {
    en: { prevCh: 'Previous chapter', nextCh: 'Next chapter', dismiss: 'Hide', pause: 'Pause', resume: 'Resume', restore: 'Show Next button' },
    fr: { prevCh: 'Chapitre précédent', nextCh: 'Chapitre suivant', dismiss: 'Masquer', pause: 'Pause', resume: 'Reprendre', restore: 'Afficher le bouton Suivant' },
    zh: { prevCh: '上一话', nextCh: '下一话', dismiss: '隐藏', pause: '暂停', resume: '继续', restore: '显示下一话按钮' },
    es: { prevCh: 'Capítulo anterior', nextCh: 'Siguiente capítulo', dismiss: 'Ocultar', pause: 'Pausar', resume: 'Reanudar', restore: 'Mostrar botón Siguiente' },
    ar: { prevCh: 'الفصل السابق', nextCh: 'الفصل التالي', dismiss: 'إخفاء', pause: 'إيقاف مؤقت', resume: 'استئناف', restore: 'إظهار زر التالي' },
    pt: { prevCh: 'Capítulo anterior', nextCh: 'Próximo capítulo', dismiss: 'Ocultar', pause: 'Pausar', resume: 'Retomar', restore: 'Mostrar botão Próximo' },
    id: { prevCh: 'Chapter sebelumnya', nextCh: 'Chapter berikutnya', dismiss: 'Sembunyikan', pause: 'Jeda', resume: 'Lanjutkan', restore: 'Tampilkan tombol Berikutnya' },
    ja: { prevCh: '前の話', nextCh: '次の話', dismiss: '非表示', pause: '一時停止', resume: '再開', restore: '次へボタンを表示' },
    ru: { prevCh: 'Предыдущая глава', nextCh: 'Следующая глава', dismiss: 'Скрыть', pause: 'Пауза', resume: 'Продолжить', restore: 'Показать кнопку Далее' },
    de: { prevCh: 'Vorheriges Kapitel', nextCh: 'Nächstes Kapitel', dismiss: 'Ausblenden', pause: 'Pausieren', resume: 'Fortsetzen', restore: 'Weiter-Button anzeigen' },
    it: { prevCh: 'Capitolo precedente', nextCh: 'Prossimo capitolo', dismiss: 'Nascondi', pause: 'Pausa', resume: 'Riprendi', restore: 'Mostra pulsante Successivo' },
  };

  const EDGE_DWELL_MS = 1500;
  let enabled = true;
  let lang = 'en';
  let ignoredDomains = [];
  let dismissedForUrl = '';
  let dismissMenuOpen = false;
  let bottomPaused = false;
  let bottomCharge = 0;
  let bottomAppearedAt = 0;
  let lastChargeStepAt = 0;
  let arrivalLatchActive = false;
  let arrivalMinDy = Infinity;
  let lastDownScrollEventAt = 0;
  let isFingerDown = false;
  let touchStartedAtEnd = false;
  let springIdleTimer = null;
  let springRaf = null;
  let unlockPulseTimer = null;
  let navigatingUntil = 0;
  let navResetTimer = null;
  let lastScrollY = 0;
  let lastWheelAt = 0;
  let lastTouchAt = 0;
  let lastTouchOverscrollAt = 0;
  let lastTouchX = null;
  let lastTouchY = null;
  let autoChargeRaf = null;
  let lastUrl = window.location.href;
  let lastUrlDir = '';
  let lastUrlChNum = NaN;
  let pageReadyAt = Date.now();
  let bottomUi = null;
  let restoreHost = null;
  let edgeHost = null;
  let edgeTimer = null;
  let edgeCleanup = null;
  let edgeState = { prevUrl: '', nextUrl: '' };
  let cachedTargets = { url: '', prev: null, next: null };
  let activeNextTarget = null;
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

  function getScrollContainer() {
    const docMax = document.documentElement.scrollHeight - window.innerHeight;
    if (docMax > 120) return null;
    let best = null;
    let bestScrollHeight = 0;
    const minH = window.innerHeight * 0.5;
    const els = document.querySelectorAll('div, main, section');
    for (let i = 0; i < els.length && i < 350; i++) {
      const el = els[i];
      if (el.clientHeight < minH) continue;
      if (el.scrollHeight - el.clientHeight <= 120) continue;
      const cs = getComputedStyle(el);
      if (cs.overflowY === 'auto' || cs.overflowY === 'scroll') {
        if (el.scrollHeight > bestScrollHeight) {
          bestScrollHeight = el.scrollHeight;
          best = el;
        }
      }
    }
    return best;
  }

  function getScrollMetrics() {
    const vh = Math.max(window.innerHeight || 0, document.documentElement.clientHeight || 0);
    const rawMaxDoc = Math.max(0, document.documentElement.scrollHeight - vh);
    const maxDoc =
      typeof window.scrollMaxY === 'number' && Number.isFinite(window.scrollMaxY) && window.scrollMaxY >= 0
        ? window.scrollMaxY
        : rawMaxDoc;
    if (maxDoc > 120) {
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      return { y, max: maxDoc, ratio: y / maxDoc, remaining: Math.max(0, maxDoc - y), scroller: null };
    }
    const scroller = getScrollContainer();
    if (scroller) {
      const max = scroller.scrollHeight - scroller.clientHeight;
      const y = scroller.scrollTop || 0;
      return { y, max, ratio: max > 0 ? y / max : 0, remaining: Math.max(0, max - y), scroller };
    }
    return { y: 0, max: 0, ratio: 0, remaining: Infinity, scroller: null };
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
    const NON_PANEL_SEL =
      '[class*="comment" i], [id*="comment" i], [class*="disqus" i], footer, aside, [class*="sidebar" i], [class*="related" i], [class*="recommend" i]';
    const loadedImgs = getReaderImages();
    if (loadedImgs.length >= 2) {
      let lastLoaded = loadedImgs[0];
      for (let i = 1; i < loadedImgs.length; i++) {
        if (loadedImgs[i].rect.bottom > lastLoaded.rect.bottom) {
          lastLoaded = loadedImgs[i];
        }
      }

      // Walk up from lastLoaded to find the nearest reader container with >= 2 loaded panels
      let readerRoot = null;
      let node = lastLoaded.el.parentElement;
      for (let depth = 0; depth < 4 && node && node !== document.body && node !== document.documentElement; depth++) {
        const insideCount = loadedImgs.filter((item) => node.contains(item.el)).length;
        if (insideCount >= 2) {
          readerRoot = node;
          break;
        }
        node = node.parentElement;
      }

      if (readerRoot) {
        // Virtualized reader guard (e.g., Tappytoon 57,912px spacer div below mounted panels)
        if (m.remaining > 350) {
          const checkRoot = m.scroller || readerRoot.parentElement || readerRoot;
          const lastBottom = lastLoaded.rect.bottom;
          for (const d of checkRoot.querySelectorAll('div')) {
            if (d.closest(NON_PANEL_SEL) || d.contains(lastLoaded.el)) continue;
            const dr = d.getBoundingClientRect();
            if (dr.top >= lastBottom - 40 && dr.height >= Math.max(1200, window.innerHeight * 1.4) && (d.textContent || '').trim().length < 20) {
              return false;
            }
          }
        }
        const candidates = Array.from(readerRoot.querySelectorAll('img')).filter((img) => {
          if (img.closest(NON_PANEL_SEL)) return false;
          if (img.complete && img.naturalWidth > 0 && img.naturalWidth < 120) return false;
          return true;
        });
        if (candidates.length > 0) {
          const veryLast = candidates[candidates.length - 1];
          if (!veryLast.complete || veryLast.naturalHeight === 0) return false;
          return (
            m.y >= 200 &&
            veryLast.getBoundingClientRect().bottom <= window.innerHeight + 20 &&
            readerRoot.getBoundingClientRect().bottom <= window.innerHeight + 120
          );
        }
      }

      // No shared container found: ensure no unloaded/below-viewport panel follows lastLoaded
      const allImgs = document.querySelectorAll('img');
      let seenLast = false;
      for (let i = 0; i < allImgs.length; i++) {
        const img = allImgs[i];
        if (img === lastLoaded.el) {
          seenLast = true;
          continue;
        }
        if (!seenLast) continue;
        if (img.closest(NON_PANEL_SEL)) continue;
        if (img.complete && img.naturalWidth > 0 && img.naturalWidth < 120) continue;
        if (!img.complete || img.naturalHeight === 0) return false;
        if (img.getBoundingClientRect().bottom > window.innerHeight + 20) return false;
      }
      return m.y >= 200 && lastLoaded.rect.bottom <= window.innerHeight + 20;
    }

    if (m.max <= 120 && isLikelyChapterPage()) return true;
    return m.max >= 280 && m.remaining <= 24;
  }

  function isLikelyChapterPage() {
    if (isCurrentHostIgnored()) return false;
    if (globalThis.__KUVIO_VIDEO_ACTIVE__ === window.location.href) return false;
    if (NON_READER_HOSTS.test(window.location.hostname)) return false;
    const url = window.location.href.toLowerCase();
    if (/(chapter|chapitre|cap[íi]tulo|kapitel|capitolo|ch[-_/]?\d+|episode[-_]?no=\d+|lecture|\/read\/|\/novel\/|\/volume[-_/]?\d+|\/tome[-_/]?\d+)/i.test(url)) {
      return true;
    }
    if (/\/(?:webtoons?|manhwa|manhua|manga|comics?|chapters?|chapitres?|episodes?)\/[^/]+\/\d+(?:\.\d+)?\/?(?:[?#].*)?$/i.test(url)) {
      return true;
    }
    return getReaderImages().length >= 3;
  }

  function isExplicitUrlString(raw) {
    if (!raw) return false;
    const t = String(raw).trim();
    if (!t || /^\d+$/.test(t)) return false;
    return /^(?:https?:\/\/|\/|\.\.?\/)/i.test(t) || /\.(?:html?|php)(?:[?#].*)?$/i.test(t);
  }

  function isValidSameOriginUrl(rawHref) {
    if (!rawHref) return null;
    const trimmed = String(rawHref).trim();
    if (!trimmed || trimmed === '#' || /^javascript:/i.test(trimmed) || /^\d+$/.test(trimmed)) return null;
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
    const s = String(str || '');
    const explicit = s.match(/(?:ch(?:ap(?:ter|itre)?)?|cap[íi]tulo|kapitel|capitolo|ep(?:isode)?)\s*\.?\s*#?\s*(\d+(?:\.\d+)?)/i);
    if (explicit) return parseFloat(explicit[1]);
    const fallback = s.match(/(?:vol(?:ume)?|tome|#)?\s*(\d+(?:\.\d+)?)/i);
    return fallback ? parseFloat(fallback[1]) : NaN;
  }

  function parseUrlChapterInfo(pathname) {
    const parts = String(pathname || '').split('/').filter(Boolean);
    if (parts.length === 0) return null;
    const last = parts[parts.length - 1];
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(last)) return null;
    const dir = '/' + parts.slice(0, -1).join('/');
    if (/^\d+(?:\.\d+)?$/.test(last) && parts.length >= 2) {
      return { dir, prefix: '', num: parseFloat(last) };
    }
    const m = last.match(/^(.*?)(?:[-_](?:ch(?:ap(?:ter|itre)?)?|cap[íi]tulo|kapitel|capitolo|ep(?:isode)?)[-_]?|[-_])(\d+(?:\.\d+)?)(?:[-_.]|$)/i);
    if (!m) return null;
    const prefix = m[1].toLowerCase().replace(/[^a-z0-9]+/g, '');
    const num = parseFloat(m[2]);
    if (!prefix || !Number.isFinite(num)) return null;
    return { dir, prefix, num };
  }

  function getPathDir(pathname) {
    const parts = String(pathname || '').split('/').filter(Boolean);
    if (parts.length < 2) return '';
    return '/' + parts.slice(0, -1).join('/');
  }

  function getCurrentExplicitChapterNum() {
    const info = parseUrlChapterInfo(window.location.pathname);
    if (info && Number.isFinite(info.num)) return info.num;
    const title = String(document.title || '');
    const m = title.match(/(?:ch(?:ap(?:ter|itre)?)?|cap[íi]tulo|kapitel|capitolo|ep(?:isode)?)\s*\.?\s*#?\s*(\d+(?:\.\d+)?)/i);
    if (m) {
      const n = parseFloat(m[1]);
      if (Number.isFinite(n)) return n;
    }
    return NaN;
  }

  function recordPrevChapter(fromUrl, toUrl) {
    try {
      const fromU = new URL(fromUrl, window.location.href);
      const toU = new URL(toUrl, window.location.href);
      if (fromU.origin !== toU.origin) return;
      const fromNoHash = fromU.href.split('#')[0];
      const toNoHash = toU.href.split('#')[0];
      if (fromNoHash === toNoHash) return;
      const fromDir = getPathDir(fromU.pathname);
      const toDir = getPathDir(toU.pathname);
      if (!fromDir || fromDir !== toDir) return;
      let list = [];
      try {
        const raw = sessionStorage.getItem(PREV_HISTORY_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) list = parsed;
        }
      } catch {
        list = [];
      }
      list = list.filter((entry) => entry && entry.to !== toNoHash);
      list.push({ to: toNoHash, from: fromNoHash, dir: toDir, ts: Date.now() });
      if (list.length > 30) list = list.slice(list.length - 30);
      sessionStorage.setItem(PREV_HISTORY_KEY, JSON.stringify(list));
    } catch {
      // Silencieux
    }
  }

  function getRecordedPrevChapter(curUrl) {
    try {
      const curU = new URL(curUrl, window.location.href);
      const curNoHash = curU.href.split('#')[0];
      const curDir = getPathDir(curU.pathname);
      if (!curDir) return null;
      const raw = sessionStorage.getItem(PREV_HISTORY_KEY);
      if (!raw) return null;
      const list = JSON.parse(raw);
      if (!Array.isArray(list)) return null;
      for (let i = list.length - 1; i >= 0; i--) {
        const entry = list[i];
        if (!entry || entry.to !== curNoHash || entry.dir !== curDir) continue;
        const safeFrom = isValidSameOriginUrl(entry.from);
        if (safeFrom) return { url: safeFrom, el: null };
      }
    } catch {
      // Silencieux
    }
    return null;
  }

  function findLinkByOptionId(rawId) {
    const id = String(rawId || '').trim();
    if (id.length < 3 || !/^[a-z0-9_-]+$/i.test(id)) return null;
    const idRe = new RegExp(`(?:^|[^a-z0-9])${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:$|[^a-z0-9])`, 'i');
    const links = document.querySelectorAll('a[href]');
    for (let i = 0; i < links.length && i < 600; i++) {
      const a = links[i];
      if (a.closest('[class*="comment" i], [id*="comment" i], [class*="disqus" i]')) continue;
      const safe = isValidSameOriginUrl(a.getAttribute('href') || a.href);
      if (!safe) continue;
      if (idRe.test(safe)) return { url: safe, el: a };
    }
    return null;
  }

  function findAdjacentChapterTarget(direction = 'next') {
    const isNext = direction === 'next';
    const PAGINATION_URL_RE = /[?&]page=\d+|\/page\/\d+/i;
    const EXCLUDED_NAV_ANCESTORS =
      '[class*="comment" i], [id*="comment" i], [class*="disqus" i], [class*="carousel" i], [class*="slider" i], [class*="swiper" i], [class*="slick" i], [class*="banner" i], [class*="modal" i], [role="dialog"], [class*="cookie" i], [id*="onetrust" i]';
    let buttonFallback = null;

    // 1. <link rel="next|prev">
    const linkRel = document.querySelector(`link[rel="${isNext ? 'next' : 'prev'}"]`);
    if (linkRel?.href && !PAGINATION_URL_RE.test(linkRel.href)) {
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
          'a.next_chapitre',
          'a.chapitre_suivant',
          '#chapitre_suivant',
          '[class*="chapitre_suiv" i] a',
          'a[id*="next_chap" i]',
          'a[id*="chap_next" i]',
          'a[id*="chapitre_suivant" i]',
          'a[class*="next_chap" i]',
          'a[class*="next-chap" i]',
          'a[class*="chapitre_suivant" i]',
          'a[title*="chapitre suivant" i]',
          'a[title*="next chapter" i]',
          'a[aria-label*="chapitre suivant" i]',
          'a[aria-label*="next chapter" i]',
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
          'a.prev_chapitre',
          'a.chapitre_precedent',
          '#chapitre_precedent',
          '[class*="chapitre_prec" i] a',
          'a[id*="prev_chap" i]',
          'a[id*="chap_prev" i]',
          'a[id*="chapitre_precedent" i]',
          'a[class*="prev_chap" i]',
          'a[class*="prev-chap" i]',
          'a[class*="chapitre_precedent" i]',
          'a[title*="chapitre précédent" i]',
          'a[title*="chapitre precedent" i]',
          'a[title*="previous chapter" i]',
          'a[title*="prev chapter" i]',
          'a[aria-label*="chapitre précédent" i]',
          'a[aria-label*="chapitre precedent" i]',
          'a[aria-label*="previous chapter" i]',
          'a[aria-label*="prev chapter" i]',
          '.chapter-nav a.prev',
          '.btn-prev',
          'a[data-direction="prev"]',
          'a.md-btn-prev',
        ];
    const PAGINATION_RE = isNext
      ? /\bpage\s*(?:suivante|next)\b|\bnext\s*page\b/i
      : /\bpage\s*(?:pr[ée]c[ée]dente|prev(?:ious)?)\b|\bprev(?:ious)?\s*page\b/i;

    for (const sel of selectors) {
      for (const rawEl of document.querySelectorAll(sel)) {
        if (rawEl.closest(EXCLUDED_NAV_ANCESTORS)) continue;
        let el = rawEl;
        if (el.tagName !== 'A' && el.tagName !== 'BUTTON') {
          const inner = el.querySelector('a[href], button');
          if (inner) el = inner;
        }
        if (el.classList.contains('disabled') || el.getAttribute('aria-disabled') === 'true') continue;
        const label = `${el.textContent || ''} ${el.getAttribute('title') || ''} ${el.getAttribute('aria-label') || ''}`.trim();
        if (PAGINATION_RE.test(label)) continue;
        if (el.tagName === 'A') {
          const safe = isValidSameOriginUrl(el.getAttribute('href') || el.href);
          if (safe && !PAGINATION_URL_RE.test(safe)) return { url: safe, el };
        } else if (el.tagName === 'BUTTON') {
          const rect = el.getBoundingClientRect();
          if (!el.disabled && (rect.width > 0 || rect.height > 0) && !buttonFallback) {
            buttonFallback = { url: null, el };
          }
        } else if (el.getAttribute('role') === 'button' || el.hasAttribute('onclick')) {
          const rect = el.getBoundingClientRect();
          if ((rect.width > 0 || rect.height > 0) && !buttonFallback) {
            buttonFallback = { url: null, el };
          }
        }
      }
    }

    // 3. Visible text / title / aria-label matching (strictly excluding pagination)
    const TEXT_RE = isNext
      ? /^[→›»►▶\s]*(?:next\s+chapter|chapitre\s+suivant|cap[íi]tulo\s+siguiente|pr[óo]ximo\s+cap[íi]tulo|n[äa]chstes\s+kapitel|capitolo\s+successivo|next\s*ep(?:isode)?(?:\s*\d+)?|ep(?:isode)?\s+suivant|suivant|next|siguiente|pr[óo]ximo|次へ|次の話|下一章|下一話)\s*[→›»►▶]?$/i
      : /^[←‹«◄◀\s]*(?:prev(?:ious)?\s+chapter|chapitre\s+pr[ée]c[ée]dent|cap[íi]tulo\s+anterior|vorheriges\s+kapitel|capitolo\s+precedente|prev(?:ious)?\s*ep(?:isode)?(?:\s*\d+)?|ep(?:isode)?\s+pr[ée]c[ée]dent|pr[ée]c[ée]dent|prev(?:ious)?|anterior|前へ|前の話|上一章|上一話)\s*[←‹«◄◀]?$/i;
    const TITLE_RE = isNext
      ? /\b(?:next\s+ch(?:ap(?:ter)?)?|chapitre\s+suivant|next\s+ep(?:isode)?|[ée]pisode\s+suivant)\b/i
      : /\b(?:prev(?:ious)?\s+ch(?:ap(?:ter)?)?|chapitre\s+pr[ée]c[ée]dent|prev(?:ious)?\s+ep(?:isode)?|[ée]pisode\s+pr[ée]c[ée]dent)\b/i;

    const candidates = document.querySelectorAll('a, button, [role="button"]');
    for (let i = 0; i < candidates.length && i < 450; i++) {
      const el = candidates[i];
      if (el.closest('header') || el.closest(EXCLUDED_NAV_ANCESTORS)) continue;
      if (el.disabled || el.classList.contains('disabled') || el.getAttribute('aria-disabled') === 'true') continue;
      const textVal = String(el.textContent || '').replace(/\s+/g, ' ').trim();
      const titleVal = String(el.getAttribute('title') || '').replace(/\s+/g, ' ').trim();
      const ariaVal = String(el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim();
      const matched =
        (textVal && textVal.length <= 36 && !PAGINATION_RE.test(textVal) && TEXT_RE.test(textVal)) ||
        (titleVal && !PAGINATION_RE.test(titleVal) && TITLE_RE.test(titleVal)) ||
        (ariaVal && !PAGINATION_RE.test(ariaVal) && TITLE_RE.test(ariaVal));
      if (!matched) continue;
      if (el.tagName === 'A') {
        const safe = isValidSameOriginUrl(el.getAttribute('href') || el.href);
        if (safe && !PAGINATION_URL_RE.test(safe)) return { url: safe, el };
      } else {
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 && rect.height === 0) continue;
        const cs = getComputedStyle(el);
        if (cs.pointerEvents === 'none' || parseFloat(cs.opacity) < 0.45) continue;
        if (!buttonFallback) buttonFallback = { url: null, el };
      }
    }

    // 4. Same-series adjacent chapter URL match (only real existing <a> links on the page)
    const curInfo = parseUrlChapterInfo(window.location.pathname);
    if (curInfo) {
      let best = null;
      let bestNum = isNext ? Infinity : -Infinity;
      const anchors = document.querySelectorAll('a[href]');
      for (let i = 0; i < anchors.length && i < 600; i++) {
        const a = anchors[i];
        if (a.closest('[class*="comment" i], [id*="comment" i], [class*="disqus" i], [class*="related" i], aside, [class*="sidebar" i]')) {
          continue;
        }
        const safe = isValidSameOriginUrl(a.getAttribute('href') || a.href);
        if (!safe) continue;
        let parsed;
        try {
          parsed = parseUrlChapterInfo(new URL(safe).pathname);
        } catch {
          continue;
        }
        if (!parsed || parsed.dir !== curInfo.dir || parsed.prefix !== curInfo.prefix) continue;
        if (isNext) {
          if (parsed.num > curInfo.num && parsed.num <= curInfo.num + 2 && parsed.num < bestNum) {
            bestNum = parsed.num;
            best = { url: safe, el: a };
          }
        } else {
          if (parsed.num < curInfo.num && parsed.num >= curInfo.num - 2 && parsed.num > bestNum) {
            bestNum = parsed.num;
            best = { url: safe, el: a };
          }
        }
      }
      if (best) return best;
    }

    // 4b. Same-directory explicit chapter-action links for opaque/UUID URLs (e.g. /read/kubera/<uuid> "Lire le chapitre 180")
    const curChNum = getCurrentExplicitChapterNum();
    const curDir = getPathDir(window.location.pathname);
    if (Number.isFinite(curChNum) && curDir) {
      const CH_ACTION_RE =
        /^[→›»►▶←‹«◄◀\s]*(?:(?:lire|read|voir|watch|go\s+to|continue(?:\s+to)?|next|suivant|prev(?:ious)?|pr[ée]c[ée]dent)\s+(?:le\s+|la\s+|the\s+)?)?(?:ch(?:ap(?:ter|itre)?)?|cap[íi]tulo|kapitel|capitolo|ep(?:isode)?)\s*\.?\s*#?\s*(\d+(?:\.\d+)?)\s*[→›»►▶←‹«◄◀]?$/i;
      let best = null;
      let bestNum = isNext ? Infinity : -Infinity;
      const anchors = document.querySelectorAll('a[href]');
      for (let i = 0; i < anchors.length && i < 600; i++) {
        const a = anchors[i];
        if (a.closest('header') || a.closest(EXCLUDED_NAV_ANCESTORS) || a.closest('aside, [class*="sidebar" i], [class*="related" i]')) {
          continue;
        }
        const safe = isValidSameOriginUrl(a.getAttribute('href') || a.href);
        if (!safe || PAGINATION_URL_RE.test(safe)) continue;
        let linkDir = '';
        try {
          linkDir = getPathDir(new URL(safe).pathname);
        } catch {
          continue;
        }
        if (linkDir !== curDir) continue;
        const textVal = String(a.textContent || '').replace(/\s+/g, ' ').trim();
        if (!textVal || textVal.length > 48 || PAGINATION_RE.test(textVal)) continue;
        const m = textVal.match(CH_ACTION_RE);
        if (!m) continue;
        const num = parseFloat(m[1]);
        if (!Number.isFinite(num)) continue;
        if (isNext) {
          if (num > curChNum && num <= curChNum + 2 && num < bestNum) {
            bestNum = num;
            best = { url: safe, el: a };
          }
        } else {
          if (num < curChNum && num >= curChNum - 2 && num > bestNum) {
            bestNum = num;
            best = { url: safe, el: a };
          }
        }
      }
      if (best) return best;
    }

    // 5. Chapter <select> dropdown fallback (ranked, never resolves bare numeric IDs blindly)
    const PAGE_OPT_STRICT_RE = /\bpage\s*\d|^\s*\d+\s*\/\s*\d+\s*$/i;
    const rankedSelects = [];
    for (const sel of document.querySelectorAll('select')) {
      if (sel.closest('[class*="comment" i], [id*="comment" i], header')) continue;
      const opts = Array.from(sel.options || []);
      if (opts.length < 2) continue;
      const idx = sel.selectedIndex;
      if (idx < 0 || idx >= opts.length) continue;

      const sig = `${sel.id || ''} ${sel.name || ''} ${sel.className || ''}`;
      if (/\b(?:page|pg)\b/i.test(sig)) continue;
      const sampleOpts = opts.slice(0, 5);
      if (sampleOpts.every((o) => PAGE_OPT_STRICT_RE.test(o.text || ''))) continue;

      const curVal = String(opts[idx].value || '').trim();
      const valInPath = curVal.length >= 3 && /^[a-z0-9_-]+$/i.test(curVal) && window.location.pathname.includes(curVal);
      const hasChapterText = sampleOpts.some((o) => /(chapter|chapitre|ch\.?\s*\d|ep\.?\s*\d)/i.test(o.text || ''));
      const hasChapterSig = /(chap|ep|ch_)/i.test(sig);
      if (!valInPath && !hasChapterText && !hasChapterSig) continue;

      let score = 0;
      if (valInPath) score += 50;
      if (hasChapterText) score += 30;
      if (hasChapterSig) score += 20;
      if (opts.length >= 3) score += 10;
      rankedSelects.push({ sel, opts, idx, curVal, valInPath, score });
    }
    rankedSelects.sort((a, b) => b.score - a.score);

    for (const entry of rankedSelects) {
      const { sel, opts, idx, curVal, valInPath } = entry;

      // Check sibling prev/next <a> buttons next to the chapter <select> (supports wrapped selects)
      const navContainer =
        sel.closest('nav, [class*="nav" i], [class*="chap" i], [class*="control" i]') ||
        (sel.parentElement?.parentElement &&
        sel.parentElement.parentElement !== document.body &&
        sel.parentElement.parentElement.tagName !== 'MAIN'
          ? sel.parentElement.parentElement
          : sel.parentElement);
      if (navContainer) {
        const sibLinks = Array.from(navContainer.querySelectorAll('a[href]')).filter((a) => {
          if (a.closest(EXCLUDED_NAV_ANCESTORS)) return false;
          const safe = isValidSameOriginUrl(a.getAttribute('href') || a.href);
          return Boolean(safe && !PAGINATION_URL_RE.test(safe));
        });
        if (sibLinks.length >= 2 && sibLinks.length <= 8) {
          const cand = isNext ? sibLinks[sibLinks.length - 1] : sibLinks[0];
          const safe = isValidSameOriginUrl(cand.getAttribute('href') || cand.href);
          if (safe) return { url: safe, el: cand };
        }
      }

      let firstNum = NaN;
      let lastNum = NaN;
      for (let i = 0; i < opts.length; i++) {
        let n = parseChapterNum(opts[i].text || '');
        if (!Number.isFinite(n) && /^\d+$/.test(opts[i].value || '') && Number(opts[i].value) < 10000) {
          n = Number(opts[i].value);
        }
        if (Number.isFinite(n)) {
          firstNum = n;
          break;
        }
      }
      for (let i = opts.length - 1; i >= 0; i--) {
        let n = parseChapterNum(opts[i].text || '');
        if (!Number.isFinite(n) && /^\d+$/.test(opts[i].value || '') && Number(opts[i].value) < 10000) {
          n = Number(opts[i].value);
        }
        if (Number.isFinite(n)) {
          lastNum = n;
          break;
        }
      }
      const descending = Number.isFinite(firstNum) && Number.isFinite(lastNum) && firstNum > lastNum;
      const targetIdx = isNext ? (descending ? idx - 1 : idx + 1) : (descending ? idx + 1 : idx - 1);
      if (targetIdx < 0 || targetIdx >= opts.length) continue;

      const targetOpt = opts[targetIdx];
      const urlCandidates = [
        targetOpt.getAttribute('data-url'),
        targetOpt.getAttribute('data-href'),
        targetOpt.getAttribute('data-link'),
        targetOpt.getAttribute('data-slug'),
        ...Array.from(targetOpt.attributes || [])
          .filter((a) => a.name.startsWith('data-'))
          .map((a) => a.value),
        targetOpt.value,
      ];
      for (const rawUrl of urlCandidates) {
        if (isExplicitUrlString(rawUrl)) {
          const safe = isValidSameOriginUrl(rawUrl);
          if (safe) return { url: safe, el: null };
        }
      }

      // Bare numeric/slug ID (e.g. Scan-Manga value="559796"): try matching a real <a> link on the page
      const matchedLink = findLinkByOptionId(targetOpt.value);
      if (matchedLink) return matchedLink;

      // Build optional safe verifyUrl only if current option's value literally appears in pathname
      let verifyUrl = null;
      const nextVal = String(targetOpt.value || '').trim();
      if (valInPath && nextVal.length >= 3 && /^[a-z0-9_-]+$/i.test(nextVal)) {
        let candidatePath = window.location.pathname.replace(curVal, nextVal);
        const curChNum = parseChapterNum(opts[idx].text || '');
        const nextChNum = parseChapterNum(targetOpt.text || '');
        if (Number.isFinite(curChNum) && Number.isFinite(nextChNum) && curChNum !== nextChNum) {
          const chRe = new RegExp(`(ch(?:ap(?:ter|itre)?)?|cap[íi]tulo|kapitel|capitolo|ep(?:isode)?|[-_])${String(curChNum).replace('.', '\\.')}(?=[-_./]|$)`, 'i');
          if (chRe.test(candidatePath)) {
            candidatePath = candidatePath.replace(chRe, `$1${nextChNum}`);
          }
        }
        verifyUrl = isValidSameOriginUrl(candidatePath);
      }

      // Prefer a real URL-less button fallback from Tiers 2-3 over dispatching <select>
      if (buttonFallback) return buttonFallback;

      // Trigger the site's native <select> change handler (with HEAD-verified fallback URL if needed)
      return { url: null, el: null, selectEl: sel, selectIdx: targetIdx, verifyUrl };
    }

    if (buttonFallback) return buttonFallback;
    if (!isNext) {
      const prevHist = getRecordedPrevChapter(window.location.href);
      if (prevHist) return prevHist;
    }
    return null;
  }

  function getAdjacentTarget(direction = 'next') {
    const curUrl = window.location.href;
    if (cachedTargets.url !== curUrl) {
      cachedTargets = { url: curUrl, prev: null, next: null };
    }
    const found = findAdjacentChapterTarget(direction);
    if (found) {
      if (found.url) cachedTargets[direction] = found;
      return found;
    }
    return cachedTargets[direction] || null;
  }

  function findNextChapterLink() {
    return getAdjacentTarget('next');
  }

  function cancelBottomSpring() {
    if (springIdleTimer) {
      clearTimeout(springIdleTimer);
      springIdleTimer = null;
    }
    if (springRaf !== null) {
      cancelAnimationFrame(springRaf);
      springRaf = null;
    }
  }

  function scheduleBottomSpring() {
    cancelBottomSpring();
    if (
      !bottomUi ||
      bottomPaused ||
      dismissMenuOpen ||
      autoChargeRaf !== null ||
      Date.now() < navigatingUntil ||
      bottomCharge <= BOTTOM_ARRIVAL_CAP + 0.005 ||
      bottomCharge >= 1
    ) {
      return;
    }
    springIdleTimer = setTimeout(() => {
      springIdleTimer = null;
      if (
        !bottomUi ||
        bottomPaused ||
        dismissMenuOpen ||
        autoChargeRaf !== null ||
        Date.now() < navigatingUntil ||
        bottomCharge <= BOTTOM_ARRIVAL_CAP + 0.005
      ) {
        return;
      }
      const startCharge = bottomCharge;
      const startTs = performance.now();
      const step = (now) => {
        if (!bottomUi || bottomPaused || dismissMenuOpen || Date.now() < navigatingUntil) {
          springRaf = null;
          return;
        }
        const p = Math.min(1, (now - startTs) / BOTTOM_SPRING_DURATION_MS);
        const eased = 1 - Math.pow(1 - p, 3);
        updateBottomCharge(startCharge + (BOTTOM_ARRIVAL_CAP - startCharge) * eased);
        if (p >= 1) {
          springRaf = null;
          arrivalLatchActive = true;
          arrivalMinDy = Infinity;
          lastChargeStepAt = 0;
          bottomUi?.wrap?.classList.remove('kv-armed');
          return;
        }
        springRaf = requestAnimationFrame(step);
      };
      springRaf = requestAnimationFrame(step);
    }, BOTTOM_SPRING_IDLE_MS);
  }

  function cancelAutoCharge() {
    cancelBottomSpring();
    if (autoChargeRaf !== null) {
      cancelAnimationFrame(autoChargeRaf);
      autoChargeRaf = null;
    }
  }

  function clearRestoreHandle() {
    restoreHost?.remove();
    restoreHost = null;
  }

  function clearBingePill() {
    cancelAutoCharge();
    cancelBottomSpring();
    if (unlockPulseTimer) {
      clearTimeout(unlockPulseTimer);
      unlockPulseTimer = null;
    }
    bottomCharge = 0;
    bottomAppearedAt = 0;
    lastChargeStepAt = 0;
    arrivalLatchActive = false;
    arrivalMinDy = Infinity;
    bottomPaused = false;
    dismissMenuOpen = false;
    activeNextTarget = null;
    bottomUi?.host?.remove();
    bottomUi = null;
  }

  function clearEdgeNav() {
    if (edgeTimer) {
      clearTimeout(edgeTimer);
      edgeTimer = null;
    }
    if (typeof edgeCleanup === 'function') {
      edgeCleanup();
      edgeCleanup = null;
    }
    edgeHost?.remove();
    edgeHost = null;
    edgeState = { prevUrl: '', nextUrl: '' };
  }

  function navigateToTarget(target, { keepBottomAtFull = false, direction = null } = {}) {
    if (!target || Date.now() < navigatingUntil) return;
    navigatingUntil = Date.now() + 3000;
    cancelBottomSpring();

    if (direction === 'next' && target.url) {
      recordPrevChapter(window.location.href, target.url);
    }

    if (navResetTimer) {
      clearTimeout(navResetTimer);
      navResetTimer = null;
    }
    if (keepBottomAtFull && bottomUi) {
      cancelAutoCharge();
      updateBottomCharge(1);
      bottomUi.setLoading?.(true);
      const lockedHref = window.location.href;
      navResetTimer = setTimeout(() => {
        navResetTimer = null;
        if (window.location.href === lockedHref) {
          navigatingUntil = 0;
          clearBingePill();
        }
      }, 3000);
    } else {
      clearBingePill();
    }

    if (edgeTimer) {
      clearTimeout(edgeTimer);
      edgeTimer = null;
    }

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
    } else if (target.selectEl && typeof target.selectIdx === 'number' && target.selectEl.options[target.selectIdx]) {
      const startHref = window.location.href;
      const opt = target.selectEl.options[target.selectIdx];
      target.selectEl.selectedIndex = target.selectIdx;
      target.selectEl.value = opt.value;
      target.selectEl.dispatchEvent(new Event('input', { bubbles: true }));
      target.selectEl.dispatchEvent(new Event('change', { bubbles: true }));
      if (target.verifyUrl) {
        const candidateUrl = target.verifyUrl;
        setTimeout(() => {
          if (window.location.href !== startHref) return;
          fetch(candidateUrl, { method: 'HEAD', credentials: 'same-origin' })
            .then((res) => {
              if (res.ok && window.location.href === startHref) {
                window.location.assign(candidateUrl);
                return;
              }
              if (res.status === 405 && window.location.href === startHref) {
                const ctrl = new AbortController();
                return fetch(candidateUrl, { method: 'GET', credentials: 'same-origin', signal: ctrl.signal })
                  .then((getRes) => {
                    const ok = getRes.ok;
                    ctrl.abort();
                    if (ok && window.location.href === startHref) {
                      window.location.assign(candidateUrl);
                    }
                  });
              }
            })
            .catch(() => {});
        }, 350);
      }
    } else if (target.el && typeof target.el.click === 'function') {
      try {
        target.el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
      } catch {}
      try {
        target.el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
      } catch {}
      try {
        target.el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true }));
      } catch {}
      try {
        target.el.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true }));
      } catch {}
      target.el.click();
    }
  }

  function navigateToNext() {
    const target = activeNextTarget || findNextChapterLink();
    navigateToTarget(target, { keepBottomAtFull: true, direction: 'next' });
  }

  function mountEdgeNavButtons() {
    if (!enabled || !isLikelyChapterPage()) {
      clearEdgeNav();
      return;
    }
    const prevTarget = getAdjacentTarget('prev');
    const nextTarget = getAdjacentTarget('next');
    if (!prevTarget && !nextTarget) {
      clearEdgeNav();
      return;
    }
    const keyOf = (t) =>
      t?.url || (t?.selectEl ? `select:${t.selectIdx}` : t?.el ? '__el__' : '');
    const prevKey = keyOf(prevTarget);
    const nextKey = keyOf(nextTarget);
    if (edgeHost && edgeState.prevUrl === prevKey && edgeState.nextUrl === nextKey) return;

    clearEdgeNav();
    edgeState = { prevUrl: prevKey, nextUrl: nextKey };

    edgeHost = document.createElement('div');
    edgeHost.id = 'kuvio-edge-nav-host';
    const shadow = edgeHost.attachShadow({ mode: 'closed' });

    const CIRC = 2 * Math.PI * 14.5;
    const style = document.createElement('style');
    style.textContent = `
      .kv-edge-btn {
        all: unset;
        box-sizing: border-box;
        position: fixed;
        top: 50%;
        width: 46px;
        height: 64px;
        z-index: 2147483647;
        will-change: transform, opacity;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        opacity: 0;
        pointer-events: none;
        background: linear-gradient(180deg, rgba(24, 26, 36, 0.92), rgba(11, 12, 16, 0.96));
        border: 1px solid rgba(255, 255, 255, 0.13);
        backdrop-filter: blur(16px) saturate(145%);
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.12), 0 10px 30px rgba(0, 0, 0, 0.52);
        color: #f4f4f6;
        transition: opacity 0.2s ease, transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.18s ease;
        user-select: none;
      }
      .kv-edge-btn.kv-prev {
        left: 0;
        border-left: none;
        border-radius: 0 24px 24px 0;
        transform: translate(-100%, -50%);
      }
      .kv-edge-btn.kv-next {
        right: 0;
        border-right: none;
        border-radius: 24px 0 0 24px;
        transform: translate(100%, -50%);
      }
      .kv-edge-btn.kv-visible {
        opacity: 1;
        pointer-events: auto;
        transform: translate(0, -50%);
        border-color: rgba(245, 184, 65, 0.38);
      }
      .kv-edge-icon {
        position: relative;
        width: 34px;
        height: 34px;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .kv-edge-chevron {
        width: 16px;
        height: 16px;
        display: block;
      }
      .kv-edge-ring {
        position: absolute;
        inset: 0;
        width: 34px;
        height: 34px;
        transform: rotate(-90deg);
        pointer-events: none;
      }
      .kv-edge-ring circle {
        fill: none;
        stroke-width: 2.2;
      }
      .kv-edge-ring .kv-ring-bg {
        stroke: rgba(255, 255, 255, 0.13);
      }
      .kv-edge-ring .kv-ring-fg {
        stroke: #f5b841;
        stroke-linecap: round;
        filter: drop-shadow(0 0 4px rgba(245, 184, 65, 0.55));
        stroke-dasharray: ${CIRC};
        stroke-dashoffset: ${CIRC};
        transition: stroke-dashoffset 0s linear;
      }
      .kv-edge-btn.kv-dwelling .kv-edge-ring .kv-ring-fg {
        stroke-dashoffset: 0;
        transition: stroke-dashoffset ${EDGE_DWELL_MS}ms linear;
      }
      .kv-edge-btn.kv-touch-pull {
        transition: border-color 0.14s ease, box-shadow 0.14s ease;
        pointer-events: none;
      }
      .kv-edge-btn.kv-touch-pull .kv-edge-ring .kv-ring-fg {
        transition: none;
      }
      .kv-edge-btn.kv-touch-ready {
        border-color: rgba(245, 184, 65, 0.92);
        color: #fcd34d;
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18), 0 10px 30px rgba(0, 0, 0, 0.55), 0 0 18px rgba(245, 184, 65, 0.42);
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
      svg.setAttribute('viewBox', '0 0 34 34');
      const bg = document.createElementNS(ns, 'circle');
      bg.setAttribute('class', 'kv-ring-bg');
      bg.setAttribute('cx', '17');
      bg.setAttribute('cy', '17');
      bg.setAttribute('r', '14.5');
      const fg = document.createElementNS(ns, 'circle');
      fg.setAttribute('class', 'kv-ring-fg');
      fg.setAttribute('cx', '17');
      fg.setAttribute('cy', '17');
      fg.setAttribute('r', '14.5');
      svg.append(bg, fg);

      const chev = document.createElementNS(ns, 'svg');
      chev.setAttribute('class', 'kv-edge-chevron');
      chev.setAttribute('viewBox', '0 0 24 24');
      chev.setAttribute('fill', 'none');
      chev.setAttribute('stroke', 'currentColor');
      chev.setAttribute('stroke-width', '2.2');
      chev.setAttribute('stroke-linecap', 'round');
      chev.setAttribute('stroke-linejoin', 'round');
      const poly = document.createElementNS(ns, 'polyline');
      poly.setAttribute('points', direction === 'prev' ? '15 18 9 12 15 6' : '9 18 15 12 9 6');
      chev.appendChild(poly);

      iconWrap.append(svg, chev);
      btn.appendChild(iconWrap);

      btn.addEventListener('mouseenter', () => {
        const side = direction;
        if (activeSide === side) startDwell(side, btn, target);
      });
      btn.addEventListener('mouseleave', () => {
        hideActive();
        edgeZoneLocked = direction;
      });

      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        hideActive();
        const fresh = getAdjacentTarget(direction) || target;
        navigateToTarget(fresh, { direction });
      });

      return btn;
    }

    shadow.appendChild(style);
    const prevBtn = prevTarget ? makeEdgeButton('prev', prevTarget) : null;
    const nextBtn = nextTarget ? makeEdgeButton('next', nextTarget) : null;
    if (prevBtn) shadow.appendChild(prevBtn);
    if (nextBtn) shadow.appendChild(nextBtn);
    (document.body || document.documentElement).appendChild(edgeHost);

    let activeSide = null;
    let edgeZoneLocked = null;

    function cancelDwell() {
      if (edgeTimer) {
        clearTimeout(edgeTimer);
        edgeTimer = null;
      }
      prevBtn?.classList.remove('kv-dwelling');
      nextBtn?.classList.remove('kv-dwelling');
    }

    function startDwell(side, btn, target) {
      if (edgeTimer) return;
      if (Date.now() - pageReadyAt < 1200) return;
      void btn.offsetWidth;
      btn.classList.add('kv-dwelling');
      edgeTimer = setTimeout(() => {
        edgeTimer = null;
        hideActive();
        const fresh = getAdjacentTarget(side) || target;
        navigateToTarget(fresh, { direction: side });
      }, EDGE_DWELL_MS);
    }

    function hideActive() {
      cancelDwell();
      prevBtn?.classList.remove('kv-visible');
      nextBtn?.classList.remove('kv-visible');
      activeSide = null;
    }

    function isPointInsideBtn(btn, x, y) {
      const r = btn.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    }

    function hasBottomRightDocks() {
      const a = document.getElementById('mt-autoscroll-host');
      const c = document.getElementById('mt-cinema-dock-host');
      return Boolean((a && a.style.display !== 'none') || (c && c.style.display !== 'none'));
    }

    function activateSide(side, clientX, clientY) {
      const btn = side === 'prev' ? prevBtn : nextBtn;
      const target = side === 'prev' ? prevTarget : nextTarget;
      if (!btn || !target) return;
      if (side === 'next' && hasBottomRightDocks() && clientY > window.innerHeight - 136) {
        if (activeSide === 'next') hideActive();
        return;
      }
      if (activeSide !== side) {
        hideActive();
        activeSide = side;
        const maxTop =
          side === 'next' && hasBottomRightDocks()
            ? window.innerHeight - 168
            : window.innerHeight - 76;
        const clampedY = Math.max(76, Math.min(maxTop, clientY));
        btn.style.top = `${clampedY}px`;
        btn.classList.add('kv-visible');
      }
      // Strictly charge ONLY when the cursor is physically over the tab button itself
      if (isPointInsideBtn(btn, clientX, clientY)) {
        startDwell(side, btn, target);
      } else {
        cancelDwell();
      }
    }

    function hasHorizScrollableAncestor(el) {
      if (!el || el.nodeType !== 1) return false;
      if (el.closest('[class*="slider" i], [class*="carousel" i], [class*="swiper" i], table, pre, code')) {
        return true;
      }
      const vw = window.innerWidth || document.documentElement.clientWidth || 0;
      let cur = el;
      while (cur && cur !== document.body && cur !== document.documentElement) {
        if (cur.clientWidth < vw * 0.92 && cur.scrollWidth > cur.clientWidth + 24) {
          const ox = window.getComputedStyle(cur).overflowX;
          if (ox === 'auto' || ox === 'scroll') return true;
        }
        cur = cur.parentElement;
      }
      return false;
    }

    let pullState = null;

    function resetTouchPull() {
      pullState = null;
      for (const b of [prevBtn, nextBtn]) {
        if (!b) continue;
        b.classList.remove('kv-touch-pull', 'kv-touch-ready', 'kv-visible');
        b.style.transform = '';
        b.style.opacity = '';
        const fg = b.querySelector('.kv-ring-fg');
        if (fg) fg.style.strokeDashoffset = '';
      }
    }

    function applyTouchPullVisual(side, progress, startY) {
      const btn = side === 'prev' ? prevBtn : nextBtn;
      const other = side === 'prev' ? nextBtn : prevBtn;
      if (other) {
        other.classList.remove('kv-touch-pull', 'kv-touch-ready', 'kv-visible');
        other.style.transform = '';
        other.style.opacity = '';
      }
      if (!btn) return;
      const clampedY = Math.max(84, Math.min(window.innerHeight - 84, startY));
      btn.style.top = `${clampedY}px`;
      const fg = btn.querySelector('.kv-ring-fg');
      if (progress <= 0) {
        btn.classList.remove('kv-touch-ready');
        btn.style.opacity = '0';
        btn.style.transform = side === 'prev' ? 'translate(-100%, -50%)' : 'translate(100%, -50%)';
        if (fg) fg.style.strokeDashoffset = String(CIRC);
        return;
      }
      btn.classList.add('kv-touch-pull');
      btn.classList.toggle('kv-touch-ready', progress >= 1);
      const slidePct = Math.min(1, progress * 1.35) * 100;
      const pullPx = Math.round(progress * 14);
      btn.style.transform =
        side === 'prev'
          ? `translate(calc(${-100 + slidePct}% + ${pullPx}px), -50%)`
          : `translate(calc(${100 - slidePct}% - ${pullPx}px), -50%)`;
      btn.style.opacity = String(Math.min(1, 0.25 + progress * 0.95));
      if (fg) fg.style.strokeDashoffset = String(CIRC * (1 - progress));
    }

    const onEdgeTouchStart = (e) => {
      lastTouchAt = Date.now();
      if (
        !enabled ||
        document.hidden ||
        isTypingInField(document.activeElement) ||
        !e.touches ||
        e.touches.length !== 1 ||
        (window.visualViewport?.scale || 1) > 1.35 ||
        hasHorizScrollableAncestor(e.target)
      ) {
        resetTouchPull();
        return;
      }
      const t = e.touches[0];
      pullState = {
        startX: t.clientX,
        startY: t.clientY,
        axis: null,
        side: null,
        progress: 0,
        readyNotified: false,
      };
    };

    const onEdgeTouchMove = (e) => {
      lastTouchAt = Date.now();
      if (!pullState || !e.touches || e.touches.length !== 1) {
        if (pullState) resetTouchPull();
        return;
      }
      const t = e.touches[0];
      const dx = t.clientX - pullState.startX;
      const dy = t.clientY - pullState.startY;
      const adx = Math.abs(dx);
      const ady = Math.abs(dy);

      if (pullState.axis === null) {
        if (Math.max(adx, ady) < TOUCH_DECISION_PX) return;
        if (adx >= TOUCH_DECISION_PX && adx >= ady * 1.5) {
          const side = dx > 0 ? 'prev' : 'next';
          if ((side === 'prev' && !prevBtn) || (side === 'next' && !nextBtn)) {
            pullState.axis = 'vertical';
            return;
          }
          pullState.axis = 'horizontal';
          pullState.side = side;
        } else {
          pullState.axis = 'vertical';
          return;
        }
      }

      if (pullState.axis !== 'horizontal') return;
      if (e.cancelable) e.preventDefault();

      const signed = pullState.side === 'prev' ? dx : -dx;
      const progress =
        signed <= TOUCH_PULL_DEADZONE_PX
          ? 0
          : Math.max(0, Math.min(1, (signed - TOUCH_PULL_DEADZONE_PX) / TOUCH_PULL_CHARGE_PX));
      pullState.progress = progress;
      if (progress >= 1 && !pullState.readyNotified) {
        pullState.readyNotified = true;
        try {
          navigator.vibrate?.(15);
        } catch {
          // Silencieux
        }
      } else if (progress < 0.95) {
        pullState.readyNotified = false;
      }
      applyTouchPullVisual(pullState.side, progress, pullState.startY);
    };

    const onEdgeTouchEnd = () => {
      lastTouchAt = Date.now();
      if (pullState && pullState.axis === 'horizontal' && pullState.progress >= 1 && pullState.side) {
        const side = pullState.side;
        const fb = side === 'prev' ? prevTarget : nextTarget;
        resetTouchPull();
        const fresh = getAdjacentTarget(side) || fb;
        navigateToTarget(fresh, { direction: side });
        return;
      }
      if (pullState) resetTouchPull();
    };

    const onEdgeTouchCancel = () => {
      lastTouchAt = Date.now();
      resetTouchPull();
    };

    const onMouseMove = (e) => {
      if (Date.now() - lastTouchAt < 1000) return;
      const vw = document.documentElement.clientWidth || window.innerWidth;
      const x = e.clientX;
      const y = e.clientY;
      if (y < 64 || x >= vw - 2) {
        if (activeSide) hideActive();
        edgeZoneLocked = null;
        return;
      }
      if (hasBottomRightDocks() && y > window.innerHeight - 136 && x >= vw - 86) {
        if (activeSide === 'next') hideActive();
        return;
      }

      if (edgeZoneLocked === 'prev' && x > 64) edgeZoneLocked = null;
      if (edgeZoneLocked === 'next' && x < vw - 68) edgeZoneLocked = null;

      if (activeSide) {
        const curBtn = activeSide === 'prev' ? prevBtn : nextBtn;
        const prevSide = activeSide;
        if (!curBtn || !isPointInsideBtn(curBtn, x, y)) {
          hideActive();
          if ((prevSide === 'prev' && x <= 46) || (prevSide === 'next' && x >= vw - 46)) {
            edgeZoneLocked = prevSide;
          }
          return;
        }
        return;
      }

      if (prevBtn && x <= 46 && edgeZoneLocked !== 'prev') {
        activateSide('prev', x, y);
      } else if (nextBtn && x >= vw - 46 && x < vw - 2 && edgeZoneLocked !== 'next') {
        activateSide('next', x, y);
      }
    };

    const onLeaveOrBlur = () => {
      hideActive();
      edgeZoneLocked = null;
    };
    window.addEventListener('mousemove', onMouseMove, { passive: true });
    document.addEventListener('touchstart', onEdgeTouchStart, { passive: true, capture: true });
    document.addEventListener('touchmove', onEdgeTouchMove, { passive: false, capture: true });
    document.addEventListener('touchend', onEdgeTouchEnd, { passive: true, capture: true });
    document.addEventListener('touchcancel', onEdgeTouchCancel, { passive: true, capture: true });
    document.documentElement.addEventListener('mouseleave', onLeaveOrBlur);
    window.addEventListener('blur', onLeaveOrBlur);
    edgeCleanup = () => {
      resetTouchPull();
      window.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('touchstart', onEdgeTouchStart, { capture: true });
      document.removeEventListener('touchmove', onEdgeTouchMove, { capture: true });
      document.removeEventListener('touchend', onEdgeTouchEnd, { capture: true });
      document.removeEventListener('touchcancel', onEdgeTouchCancel, { capture: true });
      document.documentElement.removeEventListener('mouseleave', onLeaveOrBlur);
      window.removeEventListener('blur', onLeaveOrBlur);
    };
  }

  function checkUrlChange() {
    if (window.location.href !== lastUrl) {
      const prevUrl = lastUrl;
      const prevDir = lastUrlDir;
      const prevChNum = lastUrlChNum;
      lastUrl = window.location.href;
      lastUrlDir = getPathDir(window.location.pathname);
      lastUrlChNum = getCurrentExplicitChapterNum();
      if (prevDir && prevDir === lastUrlDir && Number.isFinite(prevChNum) && Number.isFinite(lastUrlChNum) && lastUrlChNum > prevChNum) {
        recordPrevChapter(prevUrl, lastUrl);
      }
      pageReadyAt = Date.now();
      dismissedForUrl = '';
      navigatingUntil = 0;
      if (navResetTimer) {
        clearTimeout(navResetTimer);
        navResetTimer = null;
      }
      lastScrollY = getScrollMetrics().y;
      cachedTargets = { url: lastUrl, prev: null, next: null };
      clearBingePill();
      clearRestoreHandle();
      clearEdgeNav();
      if (enabled && !isCurrentHostIgnored()) {
        mountEdgeNavButtons();
      }
      return true;
    }
    return false;
  }

  function scheduleEdgeRefresh() {
    if (edgeRefreshTimer) return;
    edgeRefreshTimer = setTimeout(() => {
      edgeRefreshTimer = null;
      const changed = checkUrlChange();
      if (!changed && enabled && !isCurrentHostIgnored()) {
        mountEdgeNavButtons();
      }
    }, 350);
  }

  function updateBottomCharge(nextCharge) {
    bottomCharge = Math.max(0, Math.min(1, nextCharge));
    if (!bottomUi) return;
    const offset = bottomUi.circ * (1 - bottomCharge);
    bottomUi.ringFg.style.strokeDashoffset = String(offset);
    bottomUi.fillEl.style.transform = `scaleX(${bottomCharge})`;
    bottomUi.barEl.style.transform = `scaleX(${bottomCharge})`;
    bottomUi.btn.style.borderColor =
      bottomCharge > 0.05 ? 'rgba(245, 184, 65, 0.58)' : 'rgba(255, 255, 255, 0.14)';
  }

  function ensureBottomButton(target) {
    if (!enabled || !target) return null;
    activeNextTarget = target;
    if (bottomUi) return bottomUi;

    bottomAppearedAt = performance.now();
    lastChargeStepAt = 0;

    const host = document.createElement('div');
    host.id = 'kuvio-binge-flow-host';
    const shadow = host.attachShadow({ mode: 'closed' });

    const CIRC = 2 * Math.PI * 12;
    const style = document.createElement('style');
    style.textContent = `
      .kv-bottom-wrap {
        position: fixed;
        bottom: 26px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 2147483647;
        display: inline-flex;
        align-items: center;
      }
      .kv-bottom-btn {
        all: unset;
        box-sizing: border-box;
        position: relative;
        overflow: hidden;
        height: 46px;
        padding: 0 18px 0 12px;
        border-radius: 999px;
        display: inline-flex;
        align-items: center;
        gap: 10px;
        cursor: pointer;
        background: linear-gradient(180deg, rgba(22, 24, 32, 0.94), rgba(11, 12, 16, 0.97));
        border: 1px solid rgba(255, 255, 255, 0.14);
        backdrop-filter: blur(14px) saturate(140%);
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.10), 0 12px 32px rgba(0, 0, 0, 0.55), 0 2px 8px rgba(0, 0, 0, 0.35);
        color: #f4f4f6;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        user-select: none;
        transition: border-color 0.16s ease, box-shadow 0.16s ease, transform 0.16s ease;
      }
      .kv-bottom-btn:hover {
        transform: translateY(-1px);
        border-color: rgba(245, 184, 65, 0.85);
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14), 0 14px 36px rgba(0, 0, 0, 0.60), 0 0 16px rgba(245, 184, 65, 0.18);
      }
      .kv-bottom-fill {
        position: absolute;
        inset: 0;
        background: linear-gradient(90deg, rgba(245, 184, 65, 0.14), rgba(245, 184, 65, 0.34));
        transform-origin: left center;
        transform: scaleX(0);
        transition: transform 60ms linear;
        pointer-events: none;
      }
      .kv-bottom-bar {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        height: 2px;
        background: linear-gradient(90deg, #f5b841, #ffd67a);
        box-shadow: 0 0 10px rgba(245, 184, 65, 0.70);
        transform-origin: left center;
        transform: scaleX(0);
        transition: transform 60ms linear;
        pointer-events: none;
      }
      .kv-bottom-icon {
        position: relative;
        z-index: 1;
        width: 28px;
        height: 28px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .kv-bottom-ring {
        position: absolute;
        inset: 0;
        width: 28px;
        height: 28px;
        transform: rotate(-90deg);
        pointer-events: none;
      }
      .kv-bottom-ring circle {
        fill: none;
        stroke-width: 2.2;
      }
      .kv-bottom-ring .kv-ring-bg {
        stroke: rgba(255, 255, 255, 0.16);
      }
      .kv-bottom-ring .kv-ring-fg {
        stroke: #f5b841;
        stroke-linecap: round;
        stroke-dasharray: ${CIRC};
        stroke-dashoffset: ${CIRC};
        transition: stroke-dashoffset 60ms linear;
      }
      .kv-bottom-arrow {
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        width: 14px;
        height: 14px;
        display: block;
        pointer-events: none;
      }
      .kv-bottom-label {
        position: relative;
        z-index: 1;
        font-size: 13px;
        font-weight: 600;
        letter-spacing: -0.01em;
        color: #f4f4f6;
        white-space: nowrap;
      }
      .kv-bottom-controls {
        position: absolute;
        left: calc(100% + 10px);
        top: 50%;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        opacity: 0;
        transform: translateY(-50%) scale(0.82);
        pointer-events: none;
        transition: opacity 0.16s ease, transform 0.16s ease;
      }
      .kv-bottom-wrap.kv-dismiss-open .kv-bottom-controls {
        opacity: 1;
        transform: translateY(-50%) scale(1);
        pointer-events: auto;
      }
      .kv-bottom-ctrl {
        all: unset;
        box-sizing: border-box;
        width: 34px;
        height: 34px;
        border-radius: 50%;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        background: rgba(15, 17, 23, 0.94);
        border: 1px solid rgba(255, 255, 255, 0.16);
        backdrop-filter: blur(12px);
        box-shadow: 0 8px 20px rgba(0, 0, 0, 0.48);
        color: #e5e7eb;
        transition: background 0.16s ease, border-color 0.16s ease, color 0.16s ease;
      }
      .kv-bottom-pause:hover {
        background: rgba(245, 184, 65, 0.22);
        border-color: rgba(245, 184, 65, 0.68);
        color: #fde68a;
      }
      .kv-bottom-dismiss:hover {
        background: rgba(239, 68, 68, 0.28);
        border-color: rgba(239, 68, 68, 0.68);
        color: #fecaca;
      }
      .kv-bottom-ctrl svg {
        width: 14px;
        height: 14px;
        display: block;
      }
      .kv-bottom-wrap.kv-paused .kv-bottom-fill,
      .kv-bottom-wrap.kv-paused .kv-bottom-bar {
        opacity: 0.45;
      }
      .kv-bottom-wrap.kv-armed .kv-bottom-btn {
        border-color: rgba(245, 184, 65, 0.72);
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14), 0 12px 32px rgba(0, 0, 0, 0.56), 0 0 18px rgba(245, 184, 65, 0.24);
      }
      .kv-bottom-wrap.kv-unlock-pulse .kv-bottom-btn {
        transform: scale(1.035);
        border-color: rgba(245, 184, 65, 0.92);
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18), 0 14px 36px rgba(0, 0, 0, 0.58), 0 0 24px rgba(245, 184, 65, 0.42);
      }
      .kv-bottom-wrap.kv-loading .kv-bottom-btn {
        border-color: rgba(245, 184, 65, 0.95);
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.20), 0 14px 38px rgba(0, 0, 0, 0.60), 0 0 28px rgba(245, 184, 65, 0.50);
      }
      @keyframes kv-bottom-spin {
        from { transform: translate(-50%, -50%) rotate(0deg); }
        to { transform: translate(-50%, -50%) rotate(360deg); }
      }
      .kv-bottom-wrap.kv-loading .kv-bottom-arrow {
        color: #fcd34d;
        animation: kv-bottom-spin 0.75s linear infinite;
      }
      @media (prefers-reduced-motion: reduce) {
        .kv-bottom-btn, .kv-bottom-fill, .kv-bottom-bar, .kv-bottom-ring .kv-ring-fg, .kv-bottom-controls, .kv-bottom-ctrl { transition: none; }
        .kv-bottom-wrap.kv-loading .kv-bottom-arrow { animation: none; }
        .kv-bottom-wrap.kv-unlock-pulse .kv-bottom-btn { transform: none; }
      }
    `;

    const wrap = document.createElement('div');
    wrap.className = 'kv-bottom-wrap';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'kv-bottom-btn';
    btn.title = bt('nextCh');
    btn.setAttribute('aria-label', bt('nextCh'));

    const fillEl = document.createElement('span');
    fillEl.className = 'kv-bottom-fill';
    const barEl = document.createElement('span');
    barEl.className = 'kv-bottom-bar';

    const iconWrap = document.createElement('span');
    iconWrap.className = 'kv-bottom-icon';

    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'kv-bottom-ring');
    svg.setAttribute('viewBox', '0 0 28 28');
    const bg = document.createElementNS(ns, 'circle');
    bg.setAttribute('class', 'kv-ring-bg');
    bg.setAttribute('cx', '14');
    bg.setAttribute('cy', '14');
    bg.setAttribute('r', '12');
    const fg = document.createElementNS(ns, 'circle');
    fg.setAttribute('class', 'kv-ring-fg');
    fg.setAttribute('cx', '14');
    fg.setAttribute('cy', '14');
    fg.setAttribute('r', '12');
    svg.append(bg, fg);

    const arrowSvg = document.createElementNS(ns, 'svg');
    arrowSvg.setAttribute('class', 'kv-bottom-arrow');
    arrowSvg.setAttribute('width', '14');
    arrowSvg.setAttribute('height', '14');
    arrowSvg.setAttribute('viewBox', '0 0 24 24');
    arrowSvg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    arrowSvg.setAttribute('fill', 'none');
    arrowSvg.setAttribute('stroke', 'currentColor');
    arrowSvg.setAttribute('stroke-width', '2.4');
    arrowSvg.setAttribute('stroke-linecap', 'round');
    arrowSvg.setAttribute('stroke-linejoin', 'round');
    const arrowLine = document.createElementNS(ns, 'line');
    arrowLine.setAttribute('x1', '5');
    arrowLine.setAttribute('y1', '12');
    arrowLine.setAttribute('x2', '19');
    arrowLine.setAttribute('y2', '12');
    const arrowHead = document.createElementNS(ns, 'polyline');
    arrowHead.setAttribute('points', '13 6 19 12 13 18');
    arrowSvg.append(arrowLine, arrowHead);

    iconWrap.append(svg, arrowSvg);

    const labelEl = document.createElement('span');
    labelEl.className = 'kv-bottom-label';
    labelEl.textContent = bt('nextCh');

    btn.append(fillEl, barEl, iconWrap, labelEl);

    const controls = document.createElement('div');
    controls.className = 'kv-bottom-controls';

    const pauseBtn = document.createElement('button');
    pauseBtn.type = 'button';
    pauseBtn.className = 'kv-bottom-ctrl kv-bottom-pause';

    function setSvgChildren(targetSvg, specs) {
      while (targetSvg.firstChild) targetSvg.removeChild(targetSvg.firstChild);
      for (const [tag, attrs] of specs) {
        const el = document.createElementNS(ns, tag);
        for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
        targetSvg.appendChild(el);
      }
    }

    const pauseIcon = document.createElementNS(ns, 'svg');
    pauseIcon.setAttribute('viewBox', '0 0 24 24');
    pauseIcon.setAttribute('fill', 'currentColor');
    pauseBtn.appendChild(pauseIcon);

    function syncPauseUi() {
      wrap.classList.toggle('kv-paused', bottomPaused);
      const pLabel = bt(bottomPaused ? 'resume' : 'pause');
      pauseBtn.title = pLabel;
      pauseBtn.setAttribute('aria-label', pLabel);
      if (bottomPaused) {
        setSvgChildren(pauseIcon, [['polygon', { points: '8 5 19 12 8 19' }]]);
        setSvgChildren(arrowSvg, [
          ['rect', { x: '7', y: '6', width: '3.5', height: '12', rx: '1.2', fill: 'currentColor', stroke: 'none' }],
          ['rect', { x: '13.5', y: '6', width: '3.5', height: '12', rx: '1.2', fill: 'currentColor', stroke: 'none' }],
        ]);
      } else {
        setSvgChildren(pauseIcon, [
          ['rect', { x: '6', y: '4', width: '4', height: '16', rx: '1' }],
          ['rect', { x: '14', y: '4', width: '4', height: '16', rx: '1' }],
        ]);
        setSvgChildren(arrowSvg, [
          ['line', { x1: '5', y1: '12', x2: '19', y2: '12' }],
          ['polyline', { points: '13 6 19 12 13 18' }],
        ]);
      }
    }

    const dismissBtn = document.createElement('button');
    dismissBtn.type = 'button';
    dismissBtn.className = 'kv-bottom-ctrl kv-bottom-dismiss';
    dismissBtn.title = bt('dismiss');
    dismissBtn.setAttribute('aria-label', bt('dismiss'));
    const xSvg = document.createElementNS(ns, 'svg');
    xSvg.setAttribute('viewBox', '0 0 24 24');
    xSvg.setAttribute('fill', 'none');
    xSvg.setAttribute('stroke', 'currentColor');
    xSvg.setAttribute('stroke-width', '2.3');
    xSvg.setAttribute('stroke-linecap', 'round');
    const xl1 = document.createElementNS(ns, 'line');
    xl1.setAttribute('x1', '18');
    xl1.setAttribute('y1', '6');
    xl1.setAttribute('x2', '6');
    xl1.setAttribute('y2', '18');
    const xl2 = document.createElementNS(ns, 'line');
    xl2.setAttribute('x1', '6');
    xl2.setAttribute('y1', '6');
    xl2.setAttribute('x2', '18');
    xl2.setAttribute('y2', '18');
    xSvg.append(xl1, xl2);
    dismissBtn.appendChild(xSvg);

    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      cancelAutoCharge();
      dismissMenuOpen = !dismissMenuOpen;
      wrap.classList.toggle('kv-dismiss-open', dismissMenuOpen);
    });

    pauseBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      cancelAutoCharge();
      bottomPaused = !bottomPaused;
      if (!bottomPaused) {
        dismissMenuOpen = false;
        wrap.classList.remove('kv-dismiss-open');
      }
      syncPauseUi();
    });

    dismissBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      dismissedForUrl = window.location.href;
      clearBingePill();
      mountRestoreHandle();
    });

    controls.append(pauseBtn, dismissBtn);
    wrap.append(btn, controls);
    shadow.append(style, wrap);
    (document.body || document.documentElement).appendChild(host);

    function triggerUnlockPulse() {
      wrap.classList.add('kv-armed', 'kv-unlock-pulse');
      if (unlockPulseTimer) clearTimeout(unlockPulseTimer);
      unlockPulseTimer = setTimeout(() => {
        unlockPulseTimer = null;
        wrap.classList.remove('kv-unlock-pulse');
      }, 220);
      try {
        navigator.vibrate?.(10);
      } catch {
        // Silencieux
      }
    }

    function setLoading(active) {
      wrap.classList.toggle('kv-loading', Boolean(active));
      if (active) {
        cancelBottomSpring();
        setSvgChildren(arrowSvg, [
          ['path', { d: 'M21 12a9 9 0 1 1-6.219-8.56' }],
        ]);
        try {
          navigator.vibrate?.(20);
        } catch {
          // Silencieux
        }
      } else {
        syncPauseUi();
      }
    }

    syncPauseUi();
    bottomUi = {
      host,
      wrap,
      btn,
      ringFg: fg,
      fillEl,
      barEl,
      pauseBtn,
      dismissBtn,
      circ: CIRC,
      triggerUnlockPulse,
      setLoading,
    };
    updateBottomCharge(bottomCharge);
    return bottomUi;
  }

  function mountRestoreHandle() {
    if (restoreHost || !enabled) return;
    const host = document.createElement('div');
    host.id = 'kuvio-binge-restore-host';
    const shadow = host.attachShadow({ mode: 'closed' });

    const style = document.createElement('style');
    style.textContent = `
      .kv-restore {
        all: unset;
        box-sizing: border-box;
        position: fixed;
        bottom: 0;
        left: 50%;
        transform: translateX(-50%);
        z-index: 2147483646;
        width: 56px;
        height: 10px;
        border-radius: 10px 10px 0 0;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        opacity: 0.35;
        background: rgba(15, 17, 23, 0.90);
        border: 1px solid rgba(255, 255, 255, 0.16);
        border-bottom: none;
        backdrop-filter: blur(10px);
        color: #f5b841;
        transition: width 0.18s ease, height 0.18s ease, opacity 0.18s ease, border-color 0.18s ease;
      }
      .kv-restore:hover, .kv-restore:focus-visible {
        width: 72px;
        height: 28px;
        opacity: 1;
        border-color: rgba(245, 184, 65, 0.55);
      }
      .kv-restore-dash {
        width: 24px;
        height: 2px;
        border-radius: 999px;
        background: rgba(245, 184, 65, 0.72);
        display: block;
      }
      .kv-restore-chev {
        width: 15px;
        height: 15px;
        display: none;
      }
      .kv-restore:hover .kv-restore-dash, .kv-restore:focus-visible .kv-restore-dash { display: none; }
      .kv-restore:hover .kv-restore-chev, .kv-restore:focus-visible .kv-restore-chev { display: block; }
    `;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'kv-restore';
    btn.title = bt('restore');
    btn.setAttribute('aria-label', bt('restore'));

    const dash = document.createElement('span');
    dash.className = 'kv-restore-dash';

    const ns = 'http://www.w3.org/2000/svg';
    const chev = document.createElementNS(ns, 'svg');
    chev.setAttribute('class', 'kv-restore-chev');
    chev.setAttribute('viewBox', '0 0 24 24');
    chev.setAttribute('fill', 'none');
    chev.setAttribute('stroke', 'currentColor');
    chev.setAttribute('stroke-width', '2.4');
    chev.setAttribute('stroke-linecap', 'round');
    chev.setAttribute('stroke-linejoin', 'round');
    const poly = document.createElementNS(ns, 'polyline');
    poly.setAttribute('points', '18 15 12 9 6 15');
    chev.appendChild(poly);

    btn.append(dash, chev);
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      dismissedForUrl = '';
      clearRestoreHandle();
      const target = findNextChapterLink();
      if (target) {
        bottomPaused = false;
        bottomCharge = 0.08;
        ensureBottomButton(target);
      }
    });

    shadow.append(style, btn);
    (document.body || document.documentElement).appendChild(host);
    restoreHost = host;
  }

  function applyBottomChargeDelta(
    deltaPx,
    distancePx = CHARGE_DISTANCE_PX,
    { bypassRateLimit = false, source = 'other', prevDownAt = 0 } = {}
  ) {
    if (!deltaPx || !enabled || document.hidden || isTypingInField(document.activeElement)) return;
    if (Date.now() < navigatingUntil || bottomPaused || dismissMenuOpen) return;
    if (dismissedForUrl === window.location.href) return;
    if (!isLikelyChapterPage()) return;

    if (deltaPx > 0) {
      cancelBottomSpring();
      if (!isAtChapterEnd()) return;
      let target = findNextChapterLink();
      if (!target && bottomUi && activeNextTarget && (activeNextTarget.url || activeNextTarget.el?.isConnected)) {
        target = activeNextTarget;
      }
      if (!target) return;
      const wasMounted = Boolean(bottomUi);
      ensureBottomButton(target);
      const now = performance.now();
      const rawDelta = deltaPx / distancePx;
      const gapMs = prevDownAt > 0 ? now - prevDownAt : Infinity;
      const isMobileMomentum = source === 'scroll' && !isFingerDown && Date.now() - lastTouchAt < 2500;
      let effectiveDelta;
      if (bypassRateLimit) {
        arrivalLatchActive = false;
        arrivalMinDy = Infinity;
        bottomUi?.wrap?.classList.add('kv-armed');
        effectiveDelta = rawDelta;
      } else {
        if (!wasMounted) {
          if (
            isMobileMomentum ||
            (source === 'touch' && !touchStartedAtEnd) ||
            gapMs < BOTTOM_STREAM_GAP_MS
          ) {
            arrivalLatchActive = true;
            arrivalMinDy = deltaPx;
          } else {
            bottomUi?.wrap?.classList.add('kv-armed');
          }
        } else if (arrivalLatchActive) {
          const latchReady = now - bottomAppearedAt >= BOTTOM_LATCH_MIN_MS;
          const paused = !isMobileMomentum && gapMs >= BOTTOM_STREAM_GAP_MS;
          const freshTouchAtEnd = source === 'touch' && isFingerDown && touchStartedAtEnd;
          const reAccelerated =
            source === 'wheel' &&
            now - bottomAppearedAt >= 260 &&
            deltaPx >= Math.max(32, arrivalMinDy * 2.2);
          if (latchReady && (paused || freshTouchAtEnd || reAccelerated)) {
            arrivalLatchActive = false;
            arrivalMinDy = Infinity;
            lastChargeStepAt = 0;
            bottomUi?.triggerUnlockPulse?.();
          } else {
            arrivalMinDy = Math.min(arrivalMinDy, deltaPx);
          }
        }
        if (isMobileMomentum) {
          arrivalLatchActive = true;
          bottomUi?.wrap?.classList.remove('kv-armed');
        }
        if (arrivalLatchActive) {
          effectiveDelta = Math.max(0, Math.min(rawDelta, 0.06, BOTTOM_ARRIVAL_CAP - bottomCharge));
          lastChargeStepAt = now;
        } else if (!lastChargeStepAt) {
          effectiveDelta = Math.min(rawDelta, 0.08);
          lastChargeStepAt = now;
        } else {
          const dtSec = Math.max(0.008, Math.min(0.25, (now - lastChargeStepAt) / 1000));
          lastChargeStepAt = now;
          const rawRate = rawDelta / dtSec;
          const compressedRate =
            rawRate <= BOTTOM_REF_SPEED_PER_SEC
              ? rawRate
              : BOTTOM_REF_SPEED_PER_SEC * Math.sqrt(rawRate / BOTTOM_REF_SPEED_PER_SEC);
          const cappedRate = Math.min(BOTTOM_MAX_CHARGE_PER_SEC, compressedRate);
          effectiveDelta = Math.min(rawDelta, cappedRate * dtSec);
        }
      }
      updateBottomCharge(bottomCharge + effectiveDelta);
      if (bottomCharge >= 1) {
        navigateToNext();
      } else if (!arrivalLatchActive && bottomCharge > BOTTOM_ARRIVAL_CAP + 0.005) {
        scheduleBottomSpring();
      }
    } else if (deltaPx < 0) {
      cancelBottomSpring();
      if (!bottomUi) return;
      cancelAutoCharge();
      lastChargeStepAt = 0;
      arrivalLatchActive = false;
      arrivalMinDy = Infinity;
      updateBottomCharge(bottomCharge + deltaPx / distancePx);
      if (bottomCharge <= BOTTOM_ARRIVAL_CAP + 0.005) {
        bottomUi?.wrap?.classList.remove('kv-armed');
      }
      if (bottomCharge <= 0) {
        clearBingePill();
      } else if (bottomCharge > BOTTOM_ARRIVAL_CAP + 0.005) {
        scheduleBottomSpring();
      }
    }
  }

  function startAutoCharge() {
    if (!enabled || document.hidden || isTypingInField(document.activeElement)) return;
    if (Date.now() < navigatingUntil) return;
    if (dismissedForUrl === window.location.href || dismissMenuOpen) return;
    if (!isLikelyChapterPage()) return;
    const target = findNextChapterLink();
    if (!target) return;
    ensureBottomButton(target);
    cancelAutoCharge();

    const startCharge = bottomCharge;
    const startTs = performance.now();
    const durationMs = 2500 * Math.max(0.1, 1 - startCharge);

    const step = (now) => {
      if (!bottomUi || dismissMenuOpen || dismissedForUrl === window.location.href) {
        autoChargeRaf = null;
        return;
      }
      const p = Math.min(1, (now - startTs) / durationMs);
      updateBottomCharge(startCharge + (1 - startCharge) * p);
      if (bottomCharge >= 1) {
        autoChargeRaf = null;
        navigateToNext();
        return;
      }
      autoChargeRaf = requestAnimationFrame(step);
    };
    autoChargeRaf = requestAnimationFrame(step);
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
      clearRestoreHandle();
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

    lastScrollY = getScrollMetrics().y;
    lastUrlDir = getPathDir(window.location.pathname);
    lastUrlChNum = getCurrentExplicitChapterNum();
    window.addEventListener('kuvio:chapter-end', startAutoCharge);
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
      'load',
      (e) => {
        if (!edgeHost && enabled && !document.hidden && e.target?.tagName === 'IMG') {
          scheduleEdgeRefresh();
        }
      },
      true
    );

    setInterval(() => {
      if (document.hidden || !enabled || isCurrentHostIgnored()) return;
      if (checkUrlChange()) return;
      if (!edgeHost && isLikelyChapterPage()) {
        mountEdgeNavButtons();
      }
    }, 1500);

    document.addEventListener(
      'scroll',
      () => {
        if (window.location.href !== lastUrl || !edgeHost) {
          scheduleEdgeRefresh();
        }
        const m = getScrollMetrics();
        const dy = m.y - lastScrollY;
        lastScrollY = m.y;
        if (dy !== 0 && Date.now() - lastWheelAt >= 80 && Date.now() - lastTouchOverscrollAt >= 120) {
          const dist = Date.now() - lastTouchAt < 4000 ? TOUCH_CHARGE_DISTANCE_PX : CHARGE_DISTANCE_PX;
          const prevDownAt = dy > 0 ? lastDownScrollEventAt : 0;
          if (dy > 0) lastDownScrollEventAt = performance.now();
          applyBottomChargeDelta(Math.max(-240, Math.min(240, dy)), dist, { source: 'scroll', prevDownAt });
        }
      },
      { passive: true, capture: true }
    );

    window.addEventListener(
      'wheel',
      (e) => {
        let dy = Number(e.deltaY) || 0;
        if (dy === 0) return;
        if (e.deltaMode === 1) dy *= 32;
        else if (e.deltaMode === 2) dy *= 400;
        dy = Math.max(-240, Math.min(240, dy));
        lastWheelAt = Date.now();
        const prevDownAt = dy > 0 ? lastDownScrollEventAt : 0;
        if (dy > 0) lastDownScrollEventAt = performance.now();
        applyBottomChargeDelta(dy, CHARGE_DISTANCE_PX, { source: 'wheel', prevDownAt });
      },
      { passive: true }
    );

    let bottomTouchStartX = null;
    let bottomTouchStartY = null;
    let bottomTouchStartScrollY = 0;
    let bottomTouchScrolled = false;
    let bottomTouchAxis = null;

    document.addEventListener(
      'touchstart',
      (e) => {
        lastTouchAt = Date.now();
        if (e.touches?.length === 1) {
          isFingerDown = true;
          touchStartedAtEnd = isAtChapterEnd();
          bottomTouchStartX = e.touches[0].clientX;
          bottomTouchStartY = e.touches[0].clientY;
          bottomTouchStartScrollY = getScrollMetrics().y;
          bottomTouchScrolled = false;
          lastTouchX = bottomTouchStartX;
          lastTouchY = bottomTouchStartY;
          bottomTouchAxis = null;
        } else {
          isFingerDown = false;
          touchStartedAtEnd = false;
          bottomTouchStartX = null;
          bottomTouchStartY = null;
          bottomTouchScrolled = false;
          lastTouchY = null;
          lastTouchX = null;
          bottomTouchAxis = null;
        }
      },
      { passive: true, capture: true }
    );

    document.addEventListener(
      'touchmove',
      (e) => {
        lastTouchAt = Date.now();
        if (!e.touches || e.touches.length !== 1) {
          bottomTouchStartX = null;
          bottomTouchStartY = null;
          bottomTouchScrolled = false;
          lastTouchY = null;
          lastTouchX = null;
          bottomTouchAxis = null;
          return;
        }
        const curY = e.touches[0].clientY;
        const curX = e.touches[0].clientX;
        if (typeof lastTouchY === 'number') {
          const totalDx = Math.abs(curX - (bottomTouchStartX ?? curX));
          const totalDy = Math.abs(curY - (bottomTouchStartY ?? curY));
          if (bottomTouchAxis === null && Math.max(totalDx, totalDy) >= 10) {
            if (totalDy >= totalDx * 1.1) bottomTouchAxis = 'vertical';
            else if (totalDx >= totalDy * 1.5) bottomTouchAxis = 'horizontal';
          }
          const dy = lastTouchY - curY;
          const dx = Math.abs((lastTouchX ?? curX) - curX);
          lastTouchY = curY;
          lastTouchX = curX;
          if (bottomTouchAxis === 'horizontal') return;
          if (dy !== 0 && (bottomTouchAxis === 'vertical' || Math.abs(dy) >= dx)) {
            const clampedDy = Math.max(-180, Math.min(180, dy));
            const sm = getScrollMetrics();
            if (Math.abs(sm.y - bottomTouchStartScrollY) >= 4) bottomTouchScrolled = true;
            const pinnedAtBottom = sm.remaining <= 80 || (!bottomTouchScrolled && totalDy >= 22);
            if (clampedDy > 0 && isAtChapterEnd() && pinnedAtBottom) {
              const hasTarget =
                Boolean(findNextChapterLink()) ||
                Boolean(bottomUi && activeNextTarget && (activeNextTarget.url || activeNextTarget.el?.isConnected));
              if (
                !bottomPaused &&
                !dismissMenuOpen &&
                dismissedForUrl !== window.location.href &&
                hasTarget &&
                e.cancelable
              ) {
                e.preventDefault();
              }
              lastTouchOverscrollAt = Date.now();
              const prevDownAt = lastDownScrollEventAt;
              lastDownScrollEventAt = performance.now();
              applyBottomChargeDelta(clampedDy, TOUCH_CHARGE_DISTANCE_PX, { source: 'touch', prevDownAt });
            } else if (clampedDy < 0 && bottomUi && sm.y <= 2) {
              lastTouchOverscrollAt = Date.now();
              applyBottomChargeDelta(clampedDy, TOUCH_CHARGE_DISTANCE_PX, { source: 'touch' });
            }
          }
          return;
        }
        lastTouchY = curY;
        lastTouchX = curX;
      },
      { passive: false, capture: true }
    );

    const onBottomTouchEnd = () => {
      lastTouchAt = Date.now();
      isFingerDown = false;
      touchStartedAtEnd = false;
      bottomTouchStartX = null;
      bottomTouchStartY = null;
      bottomTouchScrolled = false;
      lastTouchY = null;
      lastTouchX = null;
      bottomTouchAxis = null;
    };
    document.addEventListener('touchend', onBottomTouchEnd, { passive: true, capture: true });
    document.addEventListener('touchcancel', onBottomTouchEnd, { passive: true, capture: true });

    window.addEventListener('keydown', (e) => {
      if (isTypingInField(e.target)) return;
      if (bottomUi && e.key === 'Escape') {
        dismissedForUrl = window.location.href;
        clearBingePill();
        return;
      }
      if (getScrollMetrics().remaining <= 4 && isAtChapterEnd()) {
        if (e.key === 'ArrowDown') {
          applyBottomChargeDelta(120, CHARGE_DISTANCE_PX, { bypassRateLimit: true });
          return;
        }
        if (e.key === 'PageDown' || e.key === ' ') {
          applyBottomChargeDelta(240, CHARGE_DISTANCE_PX, { bypassRateLimit: true });
          return;
        }
      }
      if (bottomUi) {
        if (e.key === 'ArrowUp') applyBottomChargeDelta(-120);
        else if (e.key === 'PageUp') applyBottomChargeDelta(-240);
      }
    });

    document.addEventListener('focusin', (e) => {
      if (bottomUi && isTypingInField(e.target)) clearBingePill();
    });
  }

  if (document.readyState === 'complete') {
    setTimeout(init, 600);
  } else {
    window.addEventListener('load', () => setTimeout(init, 600), { once: true });
  }
})();
