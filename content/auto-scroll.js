(() => {
  'use strict';

  const SPEED_STORAGE_KEY = 'autoscroll_speed_v1';
  // Vitesses en pixels par seconde (du niveau 1 très lent au niveau 10 rapide)
  const SPEEDS_PX_PER_SEC = [0, 35, 60, 90, 125, 165, 215, 275, 350, 440, 560];
  const AUTOSCROLL_I18N = {
    en: { play: 'Auto-scroll (Alt + S)', slower: 'Slower (Alt + ↓)', faster: 'Faster (Alt + ↑)', hide: 'Hide (Alt + H)', show: 'Show auto-scroll (Alt + H)' },
    fr: { play: 'Défilement auto (Alt + S)', slower: 'Ralentir (Alt + ↓)', faster: 'Accélérer (Alt + ↑)', hide: 'Masquer (Alt + H)', show: 'Afficher le défilement auto (Alt + H)' },
    zh: { play: '自动滚动 (Alt + S)', slower: '减速 (Alt + ↓)', faster: '加速 (Alt + ↑)', hide: '隐藏 (Alt + H)', show: '显示自动滚动 (Alt + H)' },
    es: { play: 'Desplazamiento auto (Alt + S)', slower: 'Más lento (Alt + ↓)', faster: 'Más rápido (Alt + ↑)', hide: 'Ocultar (Alt + H)', show: 'Mostrar desplazamiento auto (Alt + H)' },
    ar: { play: 'التمرير التلقائي (Alt + S)', slower: 'أبطأ (Alt + ↓)', faster: 'أسرع (Alt + ↑)', hide: 'إخفاء (Alt + H)', show: 'إظهار التمرير التلقائي (Alt + H)' },
    pt: { play: 'Rolagem automática (Alt + S)', slower: 'Mais lento (Alt + ↓)', faster: 'Mais rápido (Alt + ↑)', hide: 'Ocultar (Alt + H)', show: 'Mostrar rolagem automática (Alt + H)' },
    id: { play: 'Gulir otomatis (Alt + S)', slower: 'Perlambat (Alt + ↓)', faster: 'Percepat (Alt + ↑)', hide: 'Sembunyikan (Alt + H)', show: 'Tampilkan gulir otomatis (Alt + H)' },
    ja: { play: '自動スクロール (Alt + S)', slower: '遅くする (Alt + ↓)', faster: '速くする (Alt + ↑)', hide: '非表示 (Alt + H)', show: '自動スクロールを表示 (Alt + H)' },
    ru: { play: 'Автопрокрутка (Alt + S)', slower: 'Медленнее (Alt + ↓)', faster: 'Быстрее (Alt + ↑)', hide: 'Скрыть (Alt + H)', show: 'Показать автопрокрутку (Alt + H)' },
    de: { play: 'Auto-Scroll (Alt + S)', slower: 'Langsamer (Alt + ↓)', faster: 'Schneller (Alt + ↑)', hide: 'Ausblenden (Alt + H)', show: 'Auto-Scroll anzeigen (Alt + H)' },
    it: { play: 'Scorrimento auto (Alt + S)', slower: 'Più lento (Alt + ↓)', faster: 'Più veloce (Alt + ↑)', hide: 'Nascondi (Alt + H)', show: 'Mostra scorrimento auto (Alt + H)' },
  };

  let currentLang = 'en';
  let autoScrollEnabled = true;
  let ignoredDomains = [];

  let isScrolling = false;
  let speedLevel = 3;
  let rafId = null;
  let lastTimestamp = 0;
  let pixelAccumulator = 0;
  let dockHost = null;
  let lastUrl = window.location.href;
  let urlCheckTimer = null;
  let retryInitTimer = null;
  let stopScrollFn = null;
  let hiddenByUser = false;
  let updateTooltipsFn = null;

  function isCurrentHostIgnored() {
    if (!ignoredDomains.length) return false;
    const host = window.location.hostname.toLowerCase().replace(/^www\./, '');
    return ignoredDomains.some((d) => host === d || host.endsWith(`.${d}`));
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

  function getReaderImages() {
    return Array.from(document.querySelectorAll('img')).filter((img) => {
      const rect = img.getBoundingClientRect();
      return rect.width >= 260 && rect.height >= 160;
    });
  }

  const IGNORED_HOSTS =
    /(?:^|\.)(youtube\.com|youtu\.be|netflix\.com|disneyplus\.com|primevideo\.com|crunchyroll\.com|animationdigitalnetwork\.|hidive\.|max\.com|hbomax\.|tv\.apple\.com|paramountplus\.|canalplus\.|arte\.tv|france\.tv|stremio\.|plex\.tv|viki\.com|m6\.fr|6play\.fr|tf1\.fr|hulu\.com|peacocktv\.com|tubitv\.com|pluto\.tv|bilibili\.tv|wcostream\.|wcofun\.|wco\.tv|kickassanime\.|allanime\.|molotov\.tv|reanime\.|twitch\.tv|tiktok\.com|instagram\.com|facebook\.com|twitter\.com|x\.com|reddit\.com|discord\.com|github\.com|gitlab\.com|stackoverflow\.com|google\.|bing\.com|amazon\.|ebay\.|wikipedia\.org|deeplol\.gg|op\.gg|u\.gg|anime-sama\.|voiranime\.|hianime\.|aniwatch\.|miruro\.|animepahe\.|franime\.|kaido\.|movix\.|coflix\.|1waves\.|hydrahd\.|cineby\.|vidbinge\.|braflix\.|french-stream\.|vostfree\.|imdb\.com|anilist\.co|myanimelist\.net|allocine\.fr|senscritique\.com|letterboxd\.com|trakt\.tv|themoviedb\.org|novelupdates\.com|mangaupdates\.com|goodreads\.com|fandom\.com)/i;

  function isLikelyChapterPage() {
    if (isCurrentHostIgnored()) return false;
    if (globalThis.__KUVIO_VIDEO_ACTIVE__ === window.location.href) return false;
    if (IGNORED_HOSTS.test(window.location.hostname)) return false;
    for (const v of document.querySelectorAll('video')) {
      const r = v.getBoundingClientRect();
      if (r.width >= 260 && r.height >= 150) return false;
    }
    const url = window.location.href.toLowerCase();
    if (/(chapter|chapitre|cap[íi]tulo|kapitel|capitolo|ch[-_/]?\d+|ep[-_/]?\d+|episode[-_]?no=\d+|\/c\d+|\/lecture\/|\/read\/[^/?#]+\/[^/?#]+|\/works\/\d+|\/s\/\d+\/\d+)/i.test(url)) {
      return true;
    }
    return getReaderImages().length >= 3;
  }

  function isTypingInField(target) {
    if (!target || typeof target !== 'object') return false;
    const tag = String(target.tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    if (target.isContentEditable) return true;
    return Boolean(target.closest?.('input, textarea, select, [contenteditable="true"], [contenteditable=""]'));
  }

  async function saveSpeed(level) {
    try {
      await chrome.storage?.local?.set({ [SPEED_STORAGE_KEY]: level });
    } catch {
      // Silencieux si l'extension vient d'être rechargée
    }
  }

  function createDock() {
    if (dockHost) return;

    dockHost = document.createElement('div');
    dockHost.id = 'mt-autoscroll-host';
    const shadow = dockHost.attachShadow({ mode: 'closed' });

    const style = document.createElement('style');
    style.textContent = `
      .mt-dock {
        position: fixed;
        bottom: 24px;
        right: 20px;
        z-index: 2147483646;
        display: flex;
        align-items: center;
        gap: 6px;
        background: rgba(11, 12, 16, 0.90);
        backdrop-filter: blur(10px);
        border: 1px solid rgba(255, 255, 255, 0.12);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
        border-radius: 999px;
        padding: 4px 6px;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        color: #f4f4f6;
        opacity: 0.45;
        transition: opacity 0.2s ease, border-color 0.2s ease;
        user-select: none;
      }
      .mt-dock:hover,
      .mt-dock.active {
        opacity: 1;
      }
      .mt-dock.active {
        border-color: rgba(245, 184, 65, 0.65);
        box-shadow: 0 8px 26px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(245, 184, 65, 0.2);
      }
      .mt-btn {
        all: unset;
        box-sizing: border-box;
        flex-shrink: 0;
        cursor: pointer;
        width: 28px;
        height: 28px;
        padding: 0;
        margin: 0;
        line-height: 1;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        color: #d4d7e0;
        background: rgba(255, 255, 255, 0.06);
        transition: background 0.15s ease, transform 0.1s ease;
      }
      .mt-btn svg {
        width: 14px;
        height: 14px;
        display: block;
      }
      .mt-btn:hover {
        background: rgba(255, 255, 255, 0.14);
        color: #ffffff;
      }
      .mt-btn:active {
        transform: scale(0.92);
      }
      .mt-btn:focus-visible {
        outline: 2px solid #f5b841;
        outline-offset: 2px;
      }
      .mt-btn-play.is-scrolling {
        background: #f5b841;
        color: #0b0c10;
      }
      .mt-btn-play.is-scrolling:hover {
        background: #fcd34d;
        color: #0b0c10;
      }
      .mt-controls {
        display: none;
        align-items: center;
        gap: 4px;
      }
      .mt-dock:hover .mt-controls {
        display: flex;
      }
      .mt-dock.is-hidden-peek {
        opacity: 0;
        background: transparent;
        border-color: transparent;
        box-shadow: none;
        backdrop-filter: none;
        -webkit-backdrop-filter: none;
      }
      .mt-dock.is-hidden-peek .mt-controls {
        display: none !important;
      }
      .mt-dock.is-hidden-peek:hover,
      .mt-dock.is-hidden-peek:focus-within {
        opacity: 0.94;
        background: rgba(11, 12, 16, 0.90);
        border-color: rgba(245, 184, 65, 0.60);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
      }
      .mt-btn-hide {
        background: transparent;
        color: #8b93a7;
      }
      .mt-btn-hide:hover {
        background: rgba(255, 255, 255, 0.12);
        color: #f4f4f6;
      }
      .mt-speed {
        min-width: 24px;
        text-align: center;
        font-size: 12px;
        font-weight: 700;
        line-height: 1;
        color: #f5b841;
        font-variant-numeric: tabular-nums;
      }
      @media (prefers-reduced-motion: reduce) {
        .mt-dock,
        .mt-btn {
          transition: none;
        }
        .mt-btn:active {
          transform: none;
        }
      }
    `;

    const dock = document.createElement('div');
    dock.className = 'mt-dock';

    const SVG_NS = 'http://www.w3.org/2000/svg';
    const createSvgIcon = (kind) => {
      const svg = document.createElementNS(SVG_NS, 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      if (kind === 'play' || kind === 'pause') {
        svg.setAttribute('fill', 'currentColor');
        const path = document.createElementNS(SVG_NS, 'path');
        path.setAttribute(
          'd',
          kind === 'play' ? 'M8 5.14v14l11-7-11-7z' : 'M6 5h4v14H6V5zm8 0h4v14h-4V5z'
        );
        svg.appendChild(path);
      } else {
        svg.setAttribute('fill', 'none');
        svg.setAttribute('stroke', 'currentColor');
        svg.setAttribute('stroke-width', '2.8');
        svg.setAttribute('stroke-linecap', 'round');
        const makeLine = (x1, y1, x2, y2) => {
          const line = document.createElementNS(SVG_NS, 'line');
          line.setAttribute('x1', x1);
          line.setAttribute('y1', y1);
          line.setAttribute('x2', x2);
          line.setAttribute('y2', y2);
          return line;
        };
        if (kind === 'close') {
          svg.appendChild(makeLine('6', '6', '18', '18'));
          svg.appendChild(makeLine('18', '6', '6', '18'));
        } else {
          if (kind === 'plus') svg.appendChild(makeLine('12', '5', '12', '19'));
          svg.appendChild(makeLine('5', '12', '19', '12'));
        }
      }
      return svg;
    };

    const labels = AUTOSCROLL_I18N[currentLang] || AUTOSCROLL_I18N.en;

    const btnPlay = document.createElement('button');
    btnPlay.type = 'button';
    btnPlay.className = 'mt-btn mt-btn-play';
    btnPlay.title = labels.play;
    btnPlay.setAttribute('aria-label', labels.play);
    btnPlay.appendChild(createSvgIcon('play'));

    const controls = document.createElement('div');
    controls.className = 'mt-controls';

    const btnSlower = document.createElement('button');
    btnSlower.type = 'button';
    btnSlower.className = 'mt-btn';
    btnSlower.title = labels.slower;
    btnSlower.setAttribute('aria-label', labels.slower);
    btnSlower.appendChild(createSvgIcon('minus'));

    const speedLabel = document.createElement('span');
    speedLabel.className = 'mt-speed';
    speedLabel.textContent = `x${speedLevel}`;

    const btnFaster = document.createElement('button');
    btnFaster.type = 'button';
    btnFaster.className = 'mt-btn';
    btnFaster.title = labels.faster;
    btnFaster.setAttribute('aria-label', labels.faster);
    btnFaster.appendChild(createSvgIcon('plus'));

    const btnHide = document.createElement('button');
    btnHide.type = 'button';
    btnHide.className = 'mt-btn mt-btn-hide';
    btnHide.title = labels.hide;
    btnHide.setAttribute('aria-label', labels.hide);
    btnHide.appendChild(createSvgIcon('close'));

    const updateTooltips = () => {
      const l = AUTOSCROLL_I18N[currentLang] || AUTOSCROLL_I18N.en;
      btnPlay.title = hiddenByUser ? l.show : l.play;
      btnPlay.setAttribute('aria-label', hiddenByUser ? l.show : l.play);
      btnSlower.title = l.slower;
      btnSlower.setAttribute('aria-label', l.slower);
      btnFaster.title = l.faster;
      btnFaster.setAttribute('aria-label', l.faster);
      btnHide.title = l.hide;
      btnHide.setAttribute('aria-label', l.hide);
    };
    updateTooltipsFn = updateTooltips;

    const updateUI = () => {
      dock.classList.toggle('active', isScrolling && !hiddenByUser);
      dock.classList.toggle('is-hidden-peek', hiddenByUser);
      btnPlay.classList.toggle('is-scrolling', isScrolling);
      btnPlay.replaceChildren(createSvgIcon(isScrolling ? 'pause' : 'play'));
      speedLabel.textContent = `x${speedLevel}`;
      updateTooltips();
    };

    const step = (timestamp) => {
      if (!isScrolling) return;

      if (lastTimestamp === 0) {
        lastTimestamp = timestamp;
      }

      const deltaSec = Math.min(0.1, (timestamp - lastTimestamp) / 1000);
      lastTimestamp = timestamp;

      pixelAccumulator += SPEEDS_PX_PER_SEC[speedLevel] * deltaSec;
      const moveY = Math.floor(pixelAccumulator);

      if (moveY >= 1) {
        const target = getScrollTarget();
        if (target) {
          target.scrollTop += moveY;
        } else {
          window.scrollBy(0, moveY);
        }
        pixelAccumulator -= moveY;
      }

      const target = getScrollTarget();
      if (target) {
        if (target.scrollTop >= target.scrollHeight - target.clientHeight - 2) {
          stopScroll();
          window.dispatchEvent(new CustomEvent('kuvio:chapter-end'));
          return;
        }
      } else {
        const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
        if (window.scrollY >= maxScroll - 2) {
          stopScroll();
          window.dispatchEvent(new CustomEvent('kuvio:chapter-end'));
          return;
        }
      }

      rafId = requestAnimationFrame(step);
    };

    const startScroll = () => {
      if (isScrolling) return;
      isScrolling = true;
      globalThis.__KUVIO_AUTOSCROLL_ACTIVE__ = true;
      lastTimestamp = 0;
      pixelAccumulator = 0;
      updateUI();
      rafId = requestAnimationFrame(step);
    };

    const stopScroll = () => {
      if (!isScrolling) return;
      isScrolling = false;
      globalThis.__KUVIO_AUTOSCROLL_ACTIVE__ = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      updateUI();
    };
    stopScrollFn = stopScroll;

    const toggleScroll = () => {
      if (isScrolling) stopScroll();
      else startScroll();
    };

    const changeSpeed = (delta) => {
      const next = Math.max(1, Math.min(10, speedLevel + delta));
      if (next === speedLevel) return;
      speedLevel = next;
      updateUI();
      saveSpeed(speedLevel);
    };

    btnPlay.addEventListener('click', () => {
      if (hiddenByUser) {
        hiddenByUser = false;
        updateUI();
        return;
      }
      toggleScroll();
    });
    btnSlower.addEventListener('click', () => changeSpeed(-1));
    btnFaster.addEventListener('click', () => changeSpeed(1));
    btnHide.addEventListener('click', () => {
      hiddenByUser = true;
      updateUI();
    });

    window.addEventListener('keydown', (e) => {
      if (!e.altKey || e.ctrlKey || e.metaKey || isTypingInField(e.target)) return;

      if (e.code === 'KeyH') {
        e.preventDefault();
        if (hiddenByUser) {
          hiddenByUser = false;
          updateUI();
        } else {
          stopScroll();
          hiddenByUser = true;
          updateUI();
        }
      } else if (e.code === 'KeyS') {
        e.preventDefault();
        if (hiddenByUser) hiddenByUser = false;
        toggleScroll();
      } else if (e.code === 'ArrowUp') {
        e.preventDefault();
        changeSpeed(1);
      } else if (e.code === 'ArrowDown') {
        e.preventDefault();
        changeSpeed(-1);
      }
    });

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        stopScroll();
      }
    });

    controls.append(btnSlower, speedLabel, btnFaster, btnHide);
    dock.append(btnPlay, controls);
    shadow.append(style, dock);
    document.documentElement.appendChild(dockHost);

    // Continuity handoff from Binge Flow
    try {
      const rawCarry = sessionStorage.getItem('kuvio_binge_carry_v1');
      if (rawCarry) {
        const carry = JSON.parse(rawCarry);
        if (carry && Date.now() - (Number(carry.ts) || 0) < 30000 && carry.autoScroll) {
          sessionStorage.setItem(
            'kuvio_binge_carry_v1',
            JSON.stringify({ ...carry, autoScroll: false })
          );
          setTimeout(() => {
            if (autoScrollEnabled && !isCurrentHostIgnored() && !isScrolling) {
              startScroll();
            }
          }, 700);
        }
      }
    } catch {
      // Silencieux
    }
  }

  function syncDockVisibility() {
    if (!autoScrollEnabled || isCurrentHostIgnored()) {
      stopScrollFn?.();
      if (dockHost) dockHost.style.display = 'none';
      return;
    }
    if (isLikelyChapterPage()) {
      createDock();
      if (dockHost) dockHost.style.display = '';
    } else {
      stopScrollFn?.();
      if (dockHost) dockHost.style.display = 'none';
    }
  }

  function applySettings(settings) {
    if (!settings || typeof settings !== 'object') return;
    autoScrollEnabled = settings.autoScrollEnabled !== false;
    if (settings.language && AUTOSCROLL_I18N[settings.language]) {
      currentLang = settings.language;
      updateTooltipsFn?.();
    }
    ignoredDomains = Array.isArray(settings.ignoredDomains)
      ? settings.ignoredDomains.map((d) => String(d || '').trim().toLowerCase().replace(/^www\./, '')).filter(Boolean)
      : [];
  }

  function handleUrlChange() {
    if (window.location.href === lastUrl) return;
    lastUrl = window.location.href;
    stopScrollFn?.();
    if (urlCheckTimer) clearTimeout(urlCheckTimer);
    if (retryInitTimer) clearTimeout(retryInitTimer);
    urlCheckTimer = setTimeout(() => {
      urlCheckTimer = null;
      syncDockVisibility();
      if (!dockHost || dockHost.style.display === 'none') {
        retryInitTimer = setTimeout(() => {
          retryInitTimer = null;
          syncDockVisibility();
        }, 2000);
      }
    }, 700);
  }

  async function init() {
    try {
      const data = await chrome.storage.local.get(['settings_v1', SPEED_STORAGE_KEY]);
      applySettings(data.settings_v1);

      if (Number.isInteger(data[SPEED_STORAGE_KEY]) && data[SPEED_STORAGE_KEY] >= 1 && data[SPEED_STORAGE_KEY] <= 10) {
        speedLevel = data[SPEED_STORAGE_KEY];
      }

      chrome.storage.onChanged.addListener((changes, area) => {
        if (area !== 'local' || !changes.settings_v1?.newValue) return;
        applySettings(changes.settings_v1.newValue);
        syncDockVisibility();
      });
    } catch {
      // Continue avec les valeurs par défaut
    }

    syncDockVisibility();
    if (autoScrollEnabled && !isCurrentHostIgnored() && (!dockHost || dockHost.style.display === 'none')) {
      if (retryInitTimer) clearTimeout(retryInitTimer);
      retryInitTimer = setTimeout(() => {
        retryInitTimer = null;
        syncDockVisibility();
      }, 2000);
    }

    let imgRetryTimer = null;
    document.addEventListener(
      'load',
      (e) => {
        if (
          !autoScrollEnabled ||
          isCurrentHostIgnored() ||
          (dockHost && dockHost.style.display !== 'none') ||
          e.target?.tagName !== 'IMG'
        ) {
          return;
        }
        if (imgRetryTimer) return;
        imgRetryTimer = setTimeout(() => {
          imgRetryTimer = null;
          syncDockVisibility();
        }, 350);
      },
      true
    );

    window.addEventListener('popstate', handleUrlChange);
    window.addEventListener('hashchange', handleUrlChange);
    const observer = new MutationObserver(handleUrlChange);
    if (document.body) {
      observer.observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'complete') {
    setTimeout(init, 600);
  } else {
    window.addEventListener('load', () => setTimeout(init, 600), { once: true });
  }
})();