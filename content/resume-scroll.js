(() => {
  'use strict';

  const STORAGE_KEY = 'scroll_positions_v1';
  const MAX_SAVED_CHAPTERS = 150;
  const MIN_SCROLL_TO_SAVE = 150; // px
  const CHAPTER_END_PERCENT = 0.95;

  const CHAPTER_URL_RE =
    /(chapter|chapitre|cap[íi]tulo|kapitel|capitolo|ch[-_/]?\d+|ep[-_/]?\d+|episode[-_]?no=\d+|volume[-_/]?\d+|tome[-_/]?\d+|vol[-_/]?\d+|\/c\d+|\/lecture\/|\/read\/|\/novel\/[^/]+\/.+|\/fiction\/\d+\/[^/]+\/chapter|\/works\/\d+|\/s\/\d+\/\d+|wattpad\.com\/\d+-)/i;

  const RESUME_LABELS = {
    en: 'Continue where you left off',
    fr: "Reprendre où tu t'es arrêté",
    zh: '继续上次阅读位置',
    es: 'Continuar donde lo dejaste',
    ar: 'المتابعة من حيث توقفت',
    pt: 'Continuar de onde parou',
    id: 'Lanjutkan bacaan terakhir',
    ja: '前回の続きから読む',
    ru: 'Продолжить с места остановки',
    de: 'Dort weitermachen, wo du aufgehört hast',
    it: 'Riprendi da dove avevi lasciato',
  };

  const CLOSE_LABELS = {
    en: 'Close',
    fr: 'Fermer',
    zh: '关闭',
    es: 'Cerrar',
    ar: 'إغلاق',
    pt: 'Fechar',
    id: 'Tutup',
    ja: '閉じる',
    ru: 'Закрыть',
    de: 'Schließen',
    it: 'Chiudi',
  };

  const NOVEL_CONTAINER_SELECTORS = [
    '#chr-content',
    '#chapter-content',
    '.chapter-content',
    '.chapter-inner',
    '.reading-content',
    '.entry-content',
    '.novel-content',
    '.cha-words',
    '.text-left.chapter-c',
    '.chapter-c',
    '[itemprop="articleBody"]',
    'article',
    'main',
  ];

  const EXCLUDED_ANCESTOR_SELECTOR =
    'header, nav, footer, aside, form, [role="navigation"], [class*="comment" i], [id*="comment" i], [class*="disqus" i], [class*="sidebar" i], [class*="footer" i], [class*="menu" i]';

  let hasRestoredOrDismissed = false;
  let saveTimer = null;
  let pillHost = null;
  let lastSentKey = '';
  let lastSentPct = -1;
  let currentUrlKey = '';
  let ignoredDomains = [];
  let cachedPagedKey = '';
  let cachedPageInfo = null; // { currentPage, totalPages }
  let lastPageTurnTs = 0;

  function rememberPageInfo(key, info) {
    if (!key || !info) return;
    const cur = Number(info.currentPage);
    const tot = Number(info.totalPages);
    if (!Number.isInteger(cur) || !Number.isInteger(tot) || tot < 2 || tot > 2000 || cur < 1 || cur > tot) {
      return;
    }
    cachedPagedKey = key;
    cachedPageInfo = { currentPage: cur, totalPages: tot };
  }

  function isCurrentHostIgnored() {
    if (!ignoredDomains.length) return false;
    const host = window.location.hostname.toLowerCase().replace(/^www\./, '');
    return ignoredDomains.some((d) => host === d || host.endsWith(`.${d}`));
  }

  function applyIgnoredDomains(settings) {
    ignoredDomains = Array.isArray(settings?.ignoredDomains)
      ? settings.ignoredDomains.map((d) => String(d || '').trim().toLowerCase().replace(/^www\./, '')).filter(Boolean)
      : [];
  }

  function getScrollTarget() {
    const maxDocScroll = document.documentElement.scrollHeight - window.innerHeight;
    if (maxDocScroll > 120) return null;
    const minHeight = window.innerHeight * 0.45;
    let best = null;
    let bestArea = 0;
    const candidates = document.querySelectorAll('main, article, section, div');
    for (let i = 0; i < candidates.length && i < 800; i++) {
      const el = candidates[i];
      if (el.scrollHeight - el.clientHeight <= 120) continue;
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

  function getCurrentScrollY(target = getScrollTarget()) {
    if (target) return target.scrollTop || 0;
    return window.scrollY || document.documentElement.scrollTop || 0;
  }

  function getMaxScroll(target = getScrollTarget()) {
    if (target) return Math.max(1, target.scrollHeight - target.clientHeight);
    return Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  }

  // Cache léger pour éviter de relire le storage à chaque scroll
  let bookmarksStorageKey = null;
  let trackedCacheUrl = '';
  let trackedCacheResult = null;

  function invalidateTrackedCache() {
    trackedCacheUrl = '';
    trackedCacheResult = null;
  }

  function getChapterKey(rawHref = window.location.href) {
    try {
      const u = new URL(rawHref);
      u.hash = '';
      ['utm_source', 'utm_medium', 'utm_campaign', 'fbclid', 'ref'].forEach((p) =>
        u.searchParams.delete(p)
      );
      u.pathname = u.pathname.replace(/\/+$/, '') || '/';
      return `${u.origin.toLowerCase()}${u.pathname}${u.search}`;
    } catch {
      return String(rawHref || '').split('#')[0].replace(/\/+$/, '');
    }
  }

  function getOrigin(rawHref) {
    try {
      return new URL(rawHref).origin.toLowerCase();
    } catch {
      return '';
    }
  }

  async function getAllStoredBookmarks() {
    try {
      if (bookmarksStorageKey) {
        const res = await chrome.storage.local.get(bookmarksStorageKey);
        const dict = res?.[bookmarksStorageKey];
        if (dict && typeof dict === 'object') return Object.values(dict);
      }

      // Vérifie d'abord la clé standard, sinon détecte automatiquement le dictionnaire de favoris
      const direct = await chrome.storage.local.get('bookmarks_v1');
      if (direct?.bookmarks_v1 && typeof direct.bookmarks_v1 === 'object') {
        bookmarksStorageKey = 'bookmarks_v1';
        return Object.values(direct.bookmarks_v1);
      }

      const all = await chrome.storage.local.get(null);
      for (const [k, val] of Object.entries(all || {})) {
        if (
          k === STORAGE_KEY ||
          k === 'settings_v1' ||
          k === 'tierlist_config_v1' ||
          k === 'release_cache_v1' ||
          !val ||
          typeof val !== 'object' ||
          Array.isArray(val)
        ) {
          continue;
        }
        const entries = Object.values(val);
        if (entries.some((item) => item && typeof item === 'object' && typeof item.url === 'string' && typeof item.title === 'string')) {
          bookmarksStorageKey = k;
          return entries;
        }
      }
    } catch {
      // Extension rechargée ou storage indisponible
    }
    return [];
  }

  async function isTrackedReadingPage() {
    const key = getChapterKey();
    if (trackedCacheUrl === key && trackedCacheResult !== null) {
      return trackedCacheResult;
    }

    const bookmarks = await getAllStoredBookmarks();
    const currentOrigin = getOrigin(window.location.href);
    const hasChapterUrl = CHAPTER_URL_RE.test(window.location.href);

    let matched = false;
    for (const bm of bookmarks) {
      if (!bm?.url) continue;
      // Ignore les œuvres vidéo (elles ont leur propre reprise par timecode)
      if (bm.type === 'anime' || bm.type === 'series') continue;

      if (getChapterKey(bm.url) === key) {
        matched = true;
        break;
      }

      if (hasChapterUrl && currentOrigin && getOrigin(bm.url) === currentOrigin) {
        matched = true;
        break;
      }
    }

    trackedCacheUrl = key;
    trackedCacheResult = matched;
    return matched;
  }

  function normalizeSnippet(text) {
    return String(text || '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 64)
      .toLowerCase();
  }

  function getReaderImages() {
    return Array.from(document.querySelectorAll('img')).filter((img) => {
      const rect = img.getBoundingClientRect();
      return rect.width >= 280 && rect.height >= 180;
    });
  }

  function getVisibleReaderImages() {
    return Array.from(document.querySelectorAll('img')).filter((img) => {
      const rect = img.getBoundingClientRect();
      if (rect.width < 260 || rect.height < 160) return false;
      const st = window.getComputedStyle(img);
      return st.display !== 'none' && st.visibility !== 'hidden' && Number(st.opacity) !== 0;
    });
  }

  function getLargeReaderCanvases() {
    return Array.from(document.querySelectorAll('canvas')).filter((cv) => {
      const rect = cv.getBoundingClientRect();
      if (rect.width < 260 || rect.height < 160) return false;
      const st = window.getComputedStyle(cv);
      return st.display !== 'none' && st.visibility !== 'hidden' && Number(st.opacity) !== 0;
    });
  }

  function extractUrlPageNumber() {
    try {
      const path = window.location.pathname;
      const host = window.location.hostname.toLowerCase();
      if (host.includes('mangadex.org')) {
        const md = path.match(/\/chapter\/[0-9a-f-]{36}\/(\d{1,4})(?:\/|$)/i);
        if (md) return Number(md[1]);
      }
      const sp = new URLSearchParams(window.location.search);
      const qp = Number(sp.get('page') || sp.get('p') || 0);
      if (Number.isInteger(qp) && qp >= 1 && qp <= 2000) return qp;
      const hm = (window.location.hash || '').match(/page[-_=]?(\d{1,4})\b/i);
      if (hm) {
        const hp = Number(hm[1]);
        if (hp >= 1 && hp <= 2000) return hp;
      }
    } catch {
      // Silencieux
    }
    return null;
  }

  const COUNTER_META_RE = /page|pager|paged|compteur|counter|hud|toast|notif|overlay|indicator|indicateur|badge|num|reader|lecteur|scan/i;
  const PARENT_COUNTER_META_RE = /page|pager|paged|compteur|counter|hud|toast|notif|overlay|indicator|indicateur|badge|reader|lecteur|scan/i;

  function parseCounterFromElement(el, { allowHidden = false, allowRecentMutation = false } = {}) {
    if (!el || el.nodeType !== 1) return null;
    if (el.children && el.children.length > 3) return null;
    if (el.closest?.(EXCLUDED_ANCESTOR_SELECTOR)) return null;

    const raw = String(el.textContent || '').replace(/\s+/g, ' ').trim();
    if (!raw || raw.length > 28 || raw.includes(':')) return null;

    const elMeta = `${el.id || ''} ${typeof el.className === 'string' ? el.className : ''} ${el.getAttribute?.('aria-label') || ''}`;
    if (/chapter|chapitre|ep\.|episode|vol\.?|tome|rating|score|★|comment|date|time|heure/i.test(`${raw} ${elMeta}`)) {
      return null;
    }

    const m = raw.match(/^(?:page|p\.?|pg\.?)?\s*(\d{1,4})\s*(?:\/|of|sur)\s*(\d{1,4})$/i);
    if (!m) return null;
    const cur = Number(m[1]);
    const tot = Number(m[2]);
    if (!Number.isInteger(cur) || !Number.isInteger(tot) || tot < 2 || tot > 2000 || cur < 1 || cur > tot) {
      return null;
    }

    const hasExplicitLabel = /^(?:page|p\.?|pg\.?)\s*\d|\b(?:of|sur)\b/i.test(raw);
    const hasPageMeta = COUNTER_META_RE.test(elMeta);
    const parent = el.parentElement;
    const parentMeta = parent
      ? `${parent.id || ''} ${typeof parent.className === 'string' ? parent.className : ''} ${parent.getAttribute?.('aria-label') || ''}`
      : '';
    const hasParentPageMeta = PARENT_COUNTER_META_RE.test(parentMeta);

    const rect = el.getBoundingClientRect();
    const isVisible = rect.width > 0 || rect.height > 0;

    if (!isVisible) {
      if (!allowHidden || !(hasExplicitLabel || hasPageMeta)) return null;
      return { currentPage: cur, totalPages: tot };
    }

    if (hasExplicitLabel || hasPageMeta || hasParentPageMeta) {
      return { currentPage: cur, totalPages: tot };
    }
    if (allowRecentMutation && tot >= 3) {
      return { currentPage: cur, totalPages: tot };
    }
    return null;
  }

  function extractPageCounter() {
    const validPair = (cur, tot) =>
      Number.isInteger(cur) && Number.isInteger(tot) && tot >= 2 && tot <= 2000 && cur >= 1 && cur <= tot;

    const urlPage = extractUrlPageNumber();

    // 1. Page <select> (ex: SushiScan #select-paged, MangaThemesia, Madara)
    for (const select of document.querySelectorAll('select')) {
      const meta = `${select.id || ''} ${select.name || ''} ${select.className || ''} ${select.getAttribute('aria-label') || ''}`;
      if (/chapter|chapitre|mode|server|lang|quality|sort|theme/i.test(meta)) continue;
      const options = Array.from(select.options || []);
      if (options.length < 2) continue;

      let slashCount = 0;
      let pageLabelCount = 0;
      for (let i = 0; i < options.length && i < 20; i++) {
        const txt = String(options[i].textContent || '').trim();
        if (/^\s*(?:page|p\.?|pg\.?)?\s*\d{1,4}\s*\/\s*\d{1,4}\s*$/i.test(txt)) slashCount++;
        else if (/^\s*(?:page|p\.?|pg\.?)\s*\d{1,4}\s*$/i.test(txt)) pageLabelCount++;
      }

      const isPageSelect = /page|pager|paged|num|saut/i.test(meta) || slashCount >= 3 || pageLabelCount >= 3;
      if (!isPageSelect) continue;

      const selectedOpt = select.options?.[select.selectedIndex];
      const selTxt = String(selectedOpt?.textContent || '').trim();
      const slashM = selTxt.match(/(\d{1,4})\s*\/\s*(\d{1,4})/);
      if (slashM) {
        const cur = Number(slashM[1]);
        const tot = Number(slashM[2]);
        if (validPair(cur, tot)) return { currentPage: cur, totalPages: tot };
      }
      const cur = (select.selectedIndex >= 0 ? select.selectedIndex + 1 : 0) || urlPage || 1;
      const tot = options.length;
      if (validPair(cur, tot)) return { currentPage: cur, totalPages: tot };
    }

    // 2. Page slider (<input type="range"> / [role="slider"])
    for (const el of document.querySelectorAll('input[type="range"], [role="slider"]')) {
      const meta = `${el.id || ''} ${el.name || ''} ${el.className || ''} ${el.getAttribute('aria-label') || ''}`;
      if (!/page|pager/i.test(meta)) continue;
      const cur = Math.round(Number(el.value ?? el.getAttribute('aria-valuenow')));
      const tot = Math.round(Number(el.max ?? el.getAttribute('aria-valuemax')));
      if (validPair(cur, tot)) return { currentPage: cur, totalPages: tot };
    }

    // 3. Explicit data-page + data-total/data-pages/data-max attributes
    for (const el of document.querySelectorAll('[data-page][data-total], [data-page][data-pages], [data-page][data-max]')) {
      const cur = Math.round(Number(el.getAttribute('data-page')));
      const tot = Math.round(
        Number(el.getAttribute('data-total') || el.getAttribute('data-pages') || el.getAttribute('data-max'))
      );
      if (validPair(cur, tot)) return { currentPage: cur, totalPages: tot };
    }

    // 4. Two-pass compact DOM counter scan (visible first, then auto-hiding hidden HUD)
    const counterNodes = document.querySelectorAll(
      '[class*="page" i], [id*="page" i], [class*="pager" i], [class*="counter" i], [class*="compteur" i], [class*="hud" i], [class*="toast" i], [class*="notif" i], [class*="indicator" i], [class*="indicateur" i], [class*="overlay" i], [class*="badge" i], [class*="reader" i] span, [class*="reader" i] div, [class*="lecteur" i] span, [class*="lecteur" i] div, [aria-label*="page" i], [role="status"], output'
    );
    const limit = Math.min(counterNodes.length, 400);
    for (let i = 0; i < limit; i++) {
      const parsed = parseCounterFromElement(counterNodes[i], { allowHidden: false });
      if (parsed) return parsed;
    }
    for (let i = 0; i < limit; i++) {
      const parsed = parseCounterFromElement(counterNodes[i], { allowHidden: true });
      if (parsed) return parsed;
    }

    return null;
  }

  function detectPagedMangaMode() {
    let explicitPaged = false;
    let explicitVertical = false;
    const modeSelects = document.querySelectorAll(
      'select#readingmode, select[name*="mode" i], select[aria-label*="reading mode" i]'
    );
    for (const sel of modeSelects) {
      const opt = sel.options?.[sel.selectedIndex];
      const probe = `${opt?.value || ''} ${opt?.textContent || ''}`;
      if (/page|single|double|horizontal|paged/i.test(probe) && !/vertical|longstrip|webtoon|all/i.test(probe)) {
        explicitPaged = true;
      } else if (/vertical|longstrip|webtoon|all\s*pages|strip/i.test(probe)) {
        explicitVertical = true;
      }
    }

    const visibleImages = getVisibleReaderImages();
    const largeCanvases = getLargeReaderCanvases();
    const paragraphs = visibleImages.length >= 1 ? [] : getReaderParagraphs();
    const pageInfo = extractPageCounter();

    if (
      paragraphs.length >= 6 &&
      !explicitPaged &&
      !document.querySelector('#readerarea, .ts-main-image, #select-paged') &&
      visibleImages.length === 0
    ) {
      return { isPaged: false, currentPage: null, totalPages: null };
    }

    if (explicitVertical && visibleImages.length >= 3) {
      return { isPaged: false, currentPage: null, totalPages: null };
    }

    if (visibleImages.length >= 3) {
      let minTop = Infinity;
      let maxBottom = -Infinity;
      let minLeft = Infinity;
      let maxRight = -Infinity;
      for (const img of visibleImages) {
        const r = img.getBoundingClientRect();
        if (r.top < minTop) minTop = r.top;
        if (r.bottom > maxBottom) maxBottom = r.bottom;
        if (r.left < minLeft) minLeft = r.left;
        if (r.right > maxRight) maxRight = r.right;
      }
      const verticalSpan = maxBottom - minTop;
      const horizontalSpan = maxRight - minLeft;
      if (verticalSpan > window.innerHeight * 1.4 && verticalSpan >= horizontalSpan && !explicitPaged) {
        return { isPaged: false, currentPage: null, totalPages: null };
      }
      if (horizontalSpan > window.innerWidth * 1.4 && horizontalSpan > verticalSpan) {
        return {
          isPaged: true,
          currentPage: pageInfo?.currentPage ?? null,
          totalPages: pageInfo?.totalPages ?? null,
        };
      }
    }

    if (
      explicitPaged ||
      ((visibleImages.length === 1 || visibleImages.length === 2 || largeCanvases.length >= 1) && paragraphs.length < 6) ||
      (pageInfo && visibleImages.length <= 2)
    ) {
      return {
        isPaged: true,
        currentPage: pageInfo?.currentPage ?? null,
        totalPages: pageInfo?.totalPages ?? null,
      };
    }

    return { isPaged: false, currentPage: null, totalPages: null };
  }

  function extractParagraphsFromRoot(root) {
    if (!root) return [];
    const nodes = Array.from(root.querySelectorAll('p'));
    return nodes.filter((p) => {
      if (p.closest(EXCLUDED_ANCESTOR_SELECTOR)) return false;
      const text = (p.textContent || '').replace(/\s+/g, ' ').trim();
      if (text.length < 20) return false;
      const rect = p.getBoundingClientRect();
      return rect.width >= 200 && rect.height >= 14;
    });
  }

  function getReaderParagraphs() {
    let best = [];
    let bestChars = 0;

    for (const selector of NOVEL_CONTAINER_SELECTORS) {
      const containers = document.querySelectorAll(selector);
      for (const container of containers) {
        const paras = extractParagraphsFromRoot(container);
        if (paras.length < 6) continue;
        const chars = paras.reduce((sum, p) => sum + (p.textContent?.trim().length || 0), 0);
        if (chars > bestChars) {
          bestChars = chars;
          best = paras;
        }
      }
      if (bestChars >= 1200) return best;
    }

    const fallback = extractParagraphsFromRoot(document.body);
    const fallbackChars = fallback.reduce((sum, p) => sum + (p.textContent?.trim().length || 0), 0);
    if (fallback.length >= 8 && fallbackChars >= 1200) {
      return fallback;
    }
    return [];
  }

  function computeElementsSpanPercent(elements, scrollY, maxScroll) {
    if (elements.length >= 3) {
      let firstTop = Infinity;
      let lastBottom = -Infinity;

      for (const el of elements) {
        const rect = el.getBoundingClientRect();
        const top = rect.top + scrollY;
        const bottom = rect.bottom + scrollY;
        if (top < firstTop) firstTop = top;
        if (bottom > lastBottom) lastBottom = bottom;
      }

      const spanHeight = lastBottom - firstTop;
      if (Number.isFinite(spanHeight) && spanHeight > window.innerHeight * 0.8) {
        const startY = Math.max(0, firstTop);
        const endY = Math.max(startY + 1, lastBottom - window.innerHeight);
        return Math.min(1, Math.max(0, (scrollY - startY) / (endY - startY)));
      }
    }

    return Math.min(1, Math.max(0, scrollY / maxScroll));
  }

  function capturePosition() {
    const target = getScrollTarget();
    const scrollY = getCurrentScrollY(target);
    const maxScroll = getMaxScroll(target);

    const images = getReaderImages();
    const isImageReader = images.length >= 3;
    const paragraphs = isImageReader ? [] : getReaderParagraphs();

    const scrollPercent = isImageReader
      ? computeElementsSpanPercent(images, scrollY, maxScroll)
      : computeElementsSpanPercent(paragraphs, scrollY, maxScroll);

    let imageIndex = -1;
    let imageOffsetRatio = 0;

    if (isImageReader) {
      for (let i = 0; i < images.length; i++) {
        const rect = images[i].getBoundingClientRect();
        if (rect.bottom > 80) {
          imageIndex = i;
          imageOffsetRatio = Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height)));
          break;
        }
      }
    }

    let paragraphIndex = -1;
    let paragraphOffsetRatio = 0;
    let paragraphSnippet = '';

    if (!isImageReader && paragraphs.length >= 6) {
      for (let i = 0; i < paragraphs.length; i++) {
        const rect = paragraphs[i].getBoundingClientRect();
        if (rect.bottom > 70) {
          paragraphIndex = i;
          paragraphOffsetRatio = Math.max(0, Math.min(1, (40 - rect.top) / Math.max(1, rect.height)));
          paragraphSnippet = normalizeSnippet(paragraphs[i].textContent);
          break;
        }
      }
    }

    return {
      scrollY: Math.round(scrollY),
      scrollPercent: Math.round(scrollPercent * 1000) / 1000,
      imageIndex,
      imageOffsetRatio: Math.round(imageOffsetRatio * 1000) / 1000,
      paragraphIndex,
      paragraphOffsetRatio: Math.round(paragraphOffsetRatio * 1000) / 1000,
      paragraphSnippet,
      updatedAt: Date.now(),
    };
  }

  function syncChapterProgress(key, scrollPercent, { allowZero = false, allowLow = false } = {}) {
    if (pillHost) return;

    const rawPct = Math.max(0, Math.min(100, Math.round(scrollPercent * 100)));
    const pct = rawPct >= 95 ? 100 : rawPct;

    if (key !== lastSentKey) {
      lastSentKey = key;
      lastSentPct = -1;
    }

    if (allowZero && pct === 0) {
      if (lastSentPct === 0) return;
      lastSentPct = 0;
      try {
        chrome.runtime.sendMessage(
          {
            action: 'CHAPTER_PROGRESS_UPDATE',
            payload: { url: window.location.href, progress: 0 },
          },
          () => void chrome.runtime.lastError
        );
      } catch {
        // Extension rechargée
      }
      return;
    }

    if (!allowLow && pct < 5) return;
    if (lastSentPct === pct) return;
    if (pct < 100 && lastSentPct >= 0 && Math.abs(pct - lastSentPct) < 2) return;

    lastSentPct = pct;

    try {
      chrome.runtime.sendMessage(
        {
          action: 'CHAPTER_PROGRESS_UPDATE',
          payload: { url: window.location.href, progress: pct },
        },
        () => void chrome.runtime.lastError
      );
    } catch {
      // Extension rechargée
    }
  }

  async function saveCurrentPosition() {
    if (isCurrentHostIgnored()) return;
    if (!(await isTrackedReadingPage())) return;

    const key = getChapterKey();
    const paged = detectPagedMangaMode();
    if (paged.isPaged) {
      if (paged.currentPage && paged.totalPages) {
        rememberPageInfo(key, paged);
        const ratio = paged.currentPage >= paged.totalPages ? 1 : paged.currentPage / paged.totalPages;
        syncChapterProgress(key, ratio, { allowLow: true });
      } else if (cachedPagedKey === key && cachedPageInfo) {
        const ratio = cachedPageInfo.currentPage >= cachedPageInfo.totalPages
          ? 1
          : cachedPageInfo.currentPage / cachedPageInfo.totalPages;
        syncChapterProgress(key, ratio, { allowLow: true });
      } else {
        syncChapterProgress(key, 0, { allowZero: true });
      }
      return;
    }

    const pos = capturePosition();

    if (pos.scrollPercent >= CHAPTER_END_PERCENT || pos.scrollY >= MIN_SCROLL_TO_SAVE || pos.scrollPercent >= 0.06) {
      syncChapterProgress(key, pos.scrollPercent);
    }

    try {
      const data = await chrome.storage.local.get(STORAGE_KEY);
      const map = data[STORAGE_KEY] && typeof data[STORAGE_KEY] === 'object' ? data[STORAGE_KEY] : {};

      if (pos.scrollPercent >= CHAPTER_END_PERCENT) {
        if (map[key]) {
          delete map[key];
          await chrome.storage.local.set({ [STORAGE_KEY]: map });
        }
        return;
      }

      if (pos.scrollY < MIN_SCROLL_TO_SAVE && pos.scrollPercent < 0.06) return;

      map[key] = pos;

      const keys = Object.keys(map);
      if (keys.length > MAX_SAVED_CHAPTERS) {
        keys
          .sort((a, b) => (map[a].updatedAt || 0) - (map[b].updatedAt || 0))
          .slice(0, keys.length - MAX_SAVED_CHAPTERS)
          .forEach((oldKey) => delete map[oldKey]);
      }

      await chrome.storage.local.set({ [STORAGE_KEY]: map });
    } catch {
      // Silencieux si l'extension vient d'être rechargée
    }
  }

  function scheduleSave() {
    if (saveTimer) return;
    saveTimer = setTimeout(() => {
      saveTimer = null;
      saveCurrentPosition();
    }, 1500);
  }

  function prefersReducedMotion() {
    return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
  }

  function highlightParagraph(el) {
    if (!el) return;
    const prevBg = el.style.backgroundColor;
    const prevRadius = el.style.borderRadius;
    const prevTransition = el.style.transition;

    el.style.transition = prefersReducedMotion() ? 'none' : 'background-color 0.4s ease';
    el.style.borderRadius = '6px';
    el.style.backgroundColor = 'rgba(245, 184, 65, 0.22)';

    setTimeout(() => {
      el.style.backgroundColor = prevBg || 'transparent';
      setTimeout(() => {
        el.style.backgroundColor = prevBg;
        el.style.borderRadius = prevRadius;
        el.style.transition = prevTransition;
      }, 450);
    }, 1800);
  }

  function findSavedParagraph(saved, paragraphs) {
    if (!paragraphs.length) return null;

    const idx = Number(saved.paragraphIndex);
    const snippet = saved.paragraphSnippet || '';

    if (idx >= 0 && paragraphs[idx]) {
      if (!snippet || normalizeSnippet(paragraphs[idx].textContent) === snippet) {
        return paragraphs[idx];
      }
    }

    if (snippet && snippet.length >= 16) {
      const prefix = snippet.slice(0, 40);
      const exactMatch = paragraphs.find((p) => normalizeSnippet(p.textContent).startsWith(prefix));
      if (exactMatch) return exactMatch;
    }

    if (idx >= 0 && paragraphs[idx]) return paragraphs[idx];
    return null;
  }

  function scrollToSavedPosition(saved) {
    const target = getScrollTarget();
    const containerOffset = target ? target.getBoundingClientRect().top : 0;

    const computeTarget = () => {
      const curScrollY = getCurrentScrollY(target);
      const images = getReaderImages();
      if (saved.imageIndex >= 0 && images[saved.imageIndex]) {
        const img = images[saved.imageIndex];
        const rect = img.getBoundingClientRect();
        const absTop = rect.top - containerOffset + curScrollY;
        return {
          y: Math.max(0, absTop + rect.height * (saved.imageOffsetRatio || 0)),
          paragraphEl: null,
        };
      }

      if (saved.paragraphIndex >= 0 || saved.paragraphSnippet) {
        const paragraphs = getReaderParagraphs();
        const targetP = findSavedParagraph(saved, paragraphs);
        if (targetP) {
          const rect = targetP.getBoundingClientRect();
          const absTop = rect.top - containerOffset + curScrollY;
          return {
            y: Math.max(0, absTop - 36),
            paragraphEl: targetP,
          };
        }
      }

      const maxScroll = getMaxScroll(target);
      if (saved.scrollPercent > 0) {
        return { y: Math.round(saved.scrollPercent * maxScroll), paragraphEl: null };
      }
      return { y: saved.scrollY || 0, paragraphEl: null };
    };

    const behavior = prefersReducedMotion() ? 'auto' : 'smooth';
    const scrollToY = (y) => {
      if (target) target.scrollTo({ top: y, behavior });
      else window.scrollTo({ top: y, behavior });
    };

    let userScrolledManually = false;
    const onManualInput = () => {
      userScrolledManually = true;
    };
    window.addEventListener('wheel', onManualInput, { passive: true, once: true });
    window.addEventListener('touchstart', onManualInput, { passive: true, once: true });
    setTimeout(() => {
      window.removeEventListener('wheel', onManualInput);
      window.removeEventListener('touchstart', onManualInput);
    }, 1800);

    const first = computeTarget();
    scrollToY(first.y);
    if (first.paragraphEl) {
      setTimeout(() => highlightParagraph(first.paragraphEl), 350);
    }

    const stabilize = () => {
      if (userScrolledManually) return;
      const adjusted = computeTarget();
      if (Math.abs(getCurrentScrollY(target) - adjusted.y) > 120) {
        scrollToY(adjusted.y);
      }
    };

    setTimeout(stabilize, 650);
    setTimeout(stabilize, 1400);
  }

  function clearPillDom() {
    if (pillHost) {
      pillHost.remove();
      pillHost = null;
    }
  }

  function removeResumePill() {
    hasRestoredOrDismissed = true;
    clearPillDom();
  }

  function showResumePill(saved, lang = 'en') {
    if (pillHost || hasRestoredOrDismissed) return;

    pillHost = document.createElement('div');
    pillHost.id = 'mt-resume-scroll-host';
    const shadow = pillHost.attachShadow({ mode: 'closed' });

    const style = document.createElement('style');
    style.textContent = `
      .mt-wrap {
        position: fixed;
        bottom: 24px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 2147483647;
        display: flex;
        align-items: center;
        gap: 6px;
        background: rgba(11, 12, 16, 0.94);
        backdrop-filter: blur(8px);
        border: 1px solid rgba(245, 184, 65, 0.65);
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.5);
        border-radius: 999px;
        padding: 6px 8px 6px 14px;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        color: #f4f4f6;
        animation: mt-fade-up 0.25s ease-out;
      }
      @keyframes mt-fade-up {
        from { opacity: 0; transform: translate(-50%, 14px); }
        to { opacity: 1; transform: translate(-50%, 0); }
      }
      .mt-btn-go {
        all: unset;
        cursor: pointer;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 2px;
        padding: 2px 6px;
      }
      .mt-text {
        font-size: 13px;
        font-weight: 600;
        color: #f8fafc;
        white-space: nowrap;
        font-variant-numeric: tabular-nums;
      }
      .mt-btn-go:focus-visible,
      .mt-btn-close:focus-visible {
        outline: 2px solid #f5b841;
        outline-offset: 2px;
        border-radius: 999px;
      }
      .mt-arrow {
        font-size: 14px;
        line-height: 1;
        color: #f5b841;
        font-weight: 800;
        animation: mt-bounce 1.4s infinite;
      }
      @keyframes mt-bounce {
        0%, 100% { transform: translateY(0); }
        50% { transform: translateY(3px); }
      }
      .mt-btn-close {
        all: unset;
        cursor: pointer;
        width: 24px;
        height: 24px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 12px;
        color: #94a3b8;
        transition: background 0.15s, color 0.15s;
      }
      .mt-btn-close:hover {
        background: rgba(255, 255, 255, 0.12);
        color: #f8fafc;
      }
      @media (prefers-reduced-motion: reduce) {
        .mt-wrap,
        .mt-arrow {
          animation: none;
        }
        .mt-btn-close {
          transition: none;
        }
      }
    `;

    const wrap = document.createElement('div');
    wrap.className = 'mt-wrap';

    const btnGo = document.createElement('button');
    btnGo.className = 'mt-btn-go';
    btnGo.type = 'button';

    const savedPct = Math.round((Number(saved.scrollPercent) || 0) * 100);
    const label = RESUME_LABELS[lang] || RESUME_LABELS.en;

    const text = document.createElement('span');
    text.className = 'mt-text';
    text.textContent = savedPct >= 5 && savedPct < 95 ? `${label} (${savedPct}%)` : label;

    const arrow = document.createElement('span');
    arrow.className = 'mt-arrow';
    arrow.textContent = '↓';

    btnGo.append(text, arrow);
    btnGo.addEventListener('click', () => {
      removeResumePill();
      scrollToSavedPosition(saved);
    });

    const btnClose = document.createElement('button');
    btnClose.className = 'mt-btn-close';
    btnClose.type = 'button';
    const closeLabel = CLOSE_LABELS[lang] || CLOSE_LABELS.en;
    btnClose.title = closeLabel;
    btnClose.setAttribute('aria-label', closeLabel);
    btnClose.textContent = '✕';
    btnClose.addEventListener('click', removeResumePill);

    wrap.append(btnGo, btnClose);
    shadow.append(style, wrap);
    (document.body || document.documentElement).appendChild(pillHost);
  }

  async function checkAndShowResumePill() {
    if (isCurrentHostIgnored()) {
      clearPillDom();
      return;
    }
    const key = getChapterKey();
    const isTracked = await isTrackedReadingPage();

    try {
      const data = await chrome.storage.local.get([STORAGE_KEY, 'settings_v1']);
      applyIgnoredDomains(data.settings_v1);
      if (isCurrentHostIgnored()) {
        clearPillDom();
        return;
      }
      if (detectPagedMangaMode().isPaged) {
        clearPillDom();
        return;
      }
      const map = data[STORAGE_KEY] && typeof data[STORAGE_KEY] === 'object' ? data[STORAGE_KEY] : {};

      // Si cette page n'est pas un favori suivi, on n'affiche rien et on nettoie un éventuel ancien faux positif
      if (!isTracked) {
        if (map[key] || map[`${key}/`]) {
          delete map[key];
          delete map[`${key}/`];
          await chrome.storage.local.set({ [STORAGE_KEY]: map });
        }
        return;
      }

      const settings = data.settings_v1;
      const showPillEnabled = !settings || settings.resumeScrollEnabled !== false;
      if (!showPillEnabled) return;

      const lang = settings?.language || 'en';
      const saved = map[key] || map[`${key}/`];

      if (
        saved &&
        (saved.scrollY >= MIN_SCROLL_TO_SAVE || saved.scrollPercent >= 0.06) &&
        getCurrentScrollY() < 250
      ) {
        showResumePill(saved, lang);
      }
    } catch {
      // Ignore si storage indisponible
    }
  }

  function handleUrlChange() {
    const nextKey = getChapterKey();
    if (nextKey === currentUrlKey) return;
    currentUrlKey = nextKey;
    cachedPagedKey = '';
    cachedPageInfo = null;
    hasRestoredOrDismissed = false;
    invalidateTrackedCache();
    clearPillDom();
    setTimeout(checkAndShowResumePill, 700);
  }

  function init() {
    currentUrlKey = getChapterKey();
    checkAndShowResumePill();

    // Si le détecteur vient d'ajouter/mettre à jour un favori ou les paramètres, on réactualise
    try {
      chrome.storage?.onChanged?.addListener((changes, areaName) => {
        if (areaName !== 'local') return;
        if (changes.settings_v1?.newValue) {
          applyIgnoredDomains(changes.settings_v1.newValue);
          if (isCurrentHostIgnored()) {
            clearPillDom();
          }
        }
        if (bookmarksStorageKey && !changes[bookmarksStorageKey]) return;
        invalidateTrackedCache();
      });
    } catch {
      // Extension context invalidated
    }

    document.addEventListener(
      'scroll',
      () => {
        if (pillHost && getCurrentScrollY() > 350) {
          removeResumePill();
        }
        scheduleSave();
      },
      { passive: true, capture: true }
    );

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        saveCurrentPosition();
      }
    });

    let pagedTimerQuick = null;
    let pagedTimerLate = null;
    const schedulePagedSave = () => {
      lastPageTurnTs = Date.now();
      if (pagedTimerQuick) clearTimeout(pagedTimerQuick);
      if (pagedTimerLate) clearTimeout(pagedTimerLate);
      pagedTimerQuick = setTimeout(() => {
        pagedTimerQuick = null;
        if (detectPagedMangaMode().isPaged) saveCurrentPosition();
      }, 120);
      pagedTimerLate = setTimeout(() => {
        pagedTimerLate = null;
        if (detectPagedMangaMode().isPaged) saveCurrentPosition();
      }, 500);
    };

    document.addEventListener('change', schedulePagedSave, true);
    document.addEventListener('click', schedulePagedSave, true);
    document.addEventListener('keyup', (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'ArrowRight' || e.code === 'KeyA' || e.code === 'KeyD') {
        schedulePagedSave();
      }
    });
    setTimeout(() => {
      if (detectPagedMangaMode().isPaged) saveCurrentPosition();
    }, 1200);

    // Détection des changements de chapitre sans rechargement & capture des compteurs éphémères
    window.addEventListener('popstate', handleUrlChange);
    window.addEventListener('hashchange', handleUrlChange);
    const observer = new MutationObserver((mutations) => {
      handleUrlChange();
      const recentTurn = Date.now() - lastPageTurnTs <= 2000;
      let checked = 0;
      let foundInfo = null;
      for (let i = 0; i < mutations.length && checked < 25 && !foundInfo; i++) {
        const m = mutations[i];
        const candidates = [];
        if (m.type === 'characterData' && m.target?.parentElement) {
          candidates.push(m.target.parentElement);
        } else if (m.type === 'childList' && m.addedNodes?.length) {
          for (let j = 0; j < m.addedNodes.length && candidates.length < 10; j++) {
            const node = m.addedNodes[j];
            if (node.nodeType === 1) candidates.push(node);
            else if (node.nodeType === 3 && node.parentElement) candidates.push(node.parentElement);
          }
        }
        for (const el of candidates) {
          if (checked >= 25) break;
          checked++;
          const elMeta = `${el.id || ''} ${typeof el.className === 'string' ? el.className : ''} ${el.getAttribute?.('aria-label') || ''}`;
          const parentMeta = el.parentElement
            ? `${el.parentElement.id || ''} ${typeof el.parentElement.className === 'string' ? el.parentElement.className : ''}`
            : '';
          if (!recentTurn && !COUNTER_META_RE.test(elMeta) && !PARENT_COUNTER_META_RE.test(parentMeta)) {
            continue;
          }
          const info = parseCounterFromElement(el, { allowHidden: false, allowRecentMutation: recentTurn });
          if (info) {
            foundInfo = info;
            break;
          }
        }
      }
      if (foundInfo && detectPagedMangaMode().isPaged) {
        rememberPageInfo(getChapterKey(), foundInfo);
        saveCurrentPosition();
      }
    });
    if (document.body) {
      observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    }
  }

  if (document.readyState === 'complete') {
    setTimeout(init, 500);
  } else {
    window.addEventListener('load', () => setTimeout(init, 500), { once: true });
  }
})();