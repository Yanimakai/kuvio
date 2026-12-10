(() => {
  'use strict';

  const SPEED_STORAGE_KEY = 'autoscroll_speed_v1';
  // Vitesses en pixels par seconde (du niveau 1 très lent au niveau 10 rapide)
  const SPEEDS_PX_PER_SEC = [0, 35, 60, 90, 125, 165, 215, 275, 350, 440, 560];

  let isScrolling = false;
  let speedLevel = 3;
  let rafId = null;
  let lastTimestamp = 0;
  let pixelAccumulator = 0;
  let dockHost = null;

  function getReaderImages() {
    return Array.from(document.querySelectorAll('img')).filter((img) => {
      const rect = img.getBoundingClientRect();
      return rect.width >= 280 && rect.height >= 180;
    });
  }

  function isLikelyChapterPage() {
    const url = window.location.href.toLowerCase();
    if (/(chapter|chapitre|ch[-_/]?\d+|ep[-_/]?\d+|episode[-_]?no=\d+|\/c\d+|\/lecture\/)/i.test(url)) {
      return true;
    }
    return getReaderImages().length >= 3;
  }

  function isTypingInField(target) {
    if (!target) return false;
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
  }

  async function saveSpeed(level) {
    try {
      await chrome.storage.local.set({ [SPEED_STORAGE_KEY]: level });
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
        background: rgba(15, 23, 42, 0.88);
        backdrop-filter: blur(8px);
        border: 1px solid rgba(51, 65, 85, 0.9);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
        border-radius: 999px;
        padding: 5px 8px;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        color: #f8fafc;
        opacity: 0.45;
        transition: opacity 0.2s ease, border-color 0.2s ease;
        user-select: none;
      }
      .mt-dock:hover,
      .mt-dock.active {
        opacity: 1;
      }
      .mt-dock.active {
        border-color: rgba(56, 189, 248, 0.75);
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
        color: #f8fafc;
        background: rgba(51, 65, 85, 0.75);
        transition: background 0.15s ease, transform 0.1s ease;
      }
      .mt-btn svg {
        width: 14px;
        height: 14px;
        display: block;
      }
      .mt-btn:hover {
        background: rgba(71, 85, 105, 0.95);
      }
      .mt-btn:active {
        transform: scale(0.92);
      }
      .mt-btn-play {
        background: #38bdf8;
        color: #0f172a;
      }
      .mt-btn-play:hover {
        background: #7dd3fc;
      }
      .mt-controls {
        display: none;
        align-items: center;
        gap: 4px;
      }
      .mt-dock:hover .mt-controls,
      .mt-dock.active .mt-controls {
        display: flex;
      }
      .mt-speed {
        min-width: 24px;
        text-align: center;
        font-size: 12px;
        font-weight: 700;
        line-height: 1;
        color: #38bdf8;
      }
    `;

    const dock = document.createElement('div');
    dock.className = 'mt-dock';

    const ICON_PLAY =
      '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.14v14l11-7-11-7z"/></svg>';
    const ICON_PAUSE =
      '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h4v14H6V5zm8 0h4v14h-4V5z"/></svg>';
    const ICON_MINUS =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><line x1="5" y1="12" x2="19" y2="12"/></svg>';
    const ICON_PLUS =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>';

    const btnPlay = document.createElement('button');
    btnPlay.type = 'button';
    btnPlay.className = 'mt-btn mt-btn-play';
    btnPlay.title = 'Auto-scroll (Alt + S)';
    btnPlay.innerHTML = ICON_PLAY;

    const controls = document.createElement('div');
    controls.className = 'mt-controls';

    const btnSlower = document.createElement('button');
    btnSlower.type = 'button';
    btnSlower.className = 'mt-btn';
    btnSlower.title = 'Ralentir (Alt + ↓)';
    btnSlower.innerHTML = ICON_MINUS;

    const speedLabel = document.createElement('span');
    speedLabel.className = 'mt-speed';
    speedLabel.textContent = `x${speedLevel}`;

    const btnFaster = document.createElement('button');
    btnFaster.type = 'button';
    btnFaster.className = 'mt-btn';
    btnFaster.title = 'Accélérer (Alt + ↑)';
    btnFaster.innerHTML = ICON_PLUS;

    const updateUI = () => {
      dock.classList.toggle('active', isScrolling);
      btnPlay.innerHTML = isScrolling ? ICON_PAUSE : ICON_PLAY;
      speedLabel.textContent = `x${speedLevel}`;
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
        window.scrollBy(0, moveY);
        pixelAccumulator -= moveY;
      }

      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      if (window.scrollY >= maxScroll - 2) {
        stopScroll();
        return;
      }

      rafId = requestAnimationFrame(step);
    };

    const startScroll = () => {
      if (isScrolling) return;
      isScrolling = true;
      lastTimestamp = 0;
      pixelAccumulator = 0;
      updateUI();
      rafId = requestAnimationFrame(step);
    };

    const stopScroll = () => {
      if (!isScrolling) return;
      isScrolling = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      updateUI();
    };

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

    btnPlay.addEventListener('click', toggleScroll);
    btnSlower.addEventListener('click', () => changeSpeed(-1));
    btnFaster.addEventListener('click', () => changeSpeed(1));

    window.addEventListener('keydown', (e) => {
      if (!e.altKey || isTypingInField(e.target)) return;

      if (e.code === 'KeyS') {
        e.preventDefault();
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

    controls.append(btnSlower, speedLabel, btnFaster);
    dock.append(btnPlay, controls);
    shadow.append(style, dock);
    document.documentElement.appendChild(dockHost);
  }

  async function init() {
    try {
      const data = await chrome.storage.local.get(['settings_v1', SPEED_STORAGE_KEY]);
      if (data.settings_v1 && data.settings_v1.autoScrollEnabled === false) return;

      if (Number.isInteger(data[SPEED_STORAGE_KEY]) && data[SPEED_STORAGE_KEY] >= 1 && data[SPEED_STORAGE_KEY] <= 10) {
        speedLevel = data[SPEED_STORAGE_KEY];
      }
    } catch {
      // Continue avec les valeurs par défaut
    }

    if (!isLikelyChapterPage()) return;
    createDock();
  }

  if (document.readyState === 'complete') {
    setTimeout(init, 600);
  } else {
    window.addEventListener('load', () => setTimeout(init, 600), { once: true });
  }
})();