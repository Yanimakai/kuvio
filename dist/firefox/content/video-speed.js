(() => {
  'use strict';

  const MIN_SPEED = 0.1;
  const MAX_SPEED = 16.0;
  const STEP = 0.1;
  const ACTIVE_FLASH_MS = 1800;
  const SHORT_VIDEO_SEC = 60;
  const QUIET_DEFAULT_HOSTS =
    /(?:^|\.)(x\.com|twitter\.com|tiktok\.com|instagram\.com|facebook\.com|fb\.watch|threads\.net|threads\.com|reddit\.com|bsky\.app|linkedin\.com|pinterest\.com|snapchat\.com|tumblr\.com|discord\.com|twitch\.tv|kick\.com|9gag\.com|imgur\.com|giphy\.com|tenor\.com)$/i;

  const VSC_I18N = {
    en: { slower: 'Slower (-0.1×)', faster: 'Faster (+0.1×)', reset: 'Toggle 1.0× (Alt + R)', hide: 'Hide (Alt + V)', show: 'Show speed controller (Alt + V)', skip: 'Skip +{s}s (Alt + Shift + →)' },
    fr: { slower: 'Ralentir (-0,1×)', faster: 'Accélérer (+0,1×)', reset: 'Basculer 1,0× (Alt + R)', hide: 'Masquer (Alt + V)', show: 'Afficher le contrôleur (Alt + V)', skip: 'Passer +{s}s (Alt + Shift + →)' },
    zh: { slower: '减速 (-0.1×)', faster: '加速 (+0.1×)', reset: '切换 1.0× (Alt + R)', hide: '隐藏 (Alt + V)', show: '显示倍速控制器 (Alt + V)', skip: '跳过 +{s}s (Alt + Shift + →)' },
    es: { slower: 'Más lento (-0,1×)', faster: 'Más rápido (+0,1×)', reset: 'Alternar 1,0× (Alt + R)', hide: 'Ocultar (Alt + V)', show: 'Mostrar control (Alt + V)', skip: 'Saltar +{s}s (Alt + Shift + →)' },
    ar: { slower: 'أبطأ (-0.1×)', faster: 'أسرع (+0.1×)', reset: 'تبديل 1.0× (Alt + R)', hide: 'إخفاء (Alt + V)', show: 'إظهار التحكم بالسرعة (Alt + V)', skip: 'تخطي +{s}s (Alt + Shift + →)' },
    pt: { slower: 'Mais lento (-0,1×)', faster: 'Mais rápido (+0,1×)', reset: 'Alternar 1,0× (Alt + R)', hide: 'Ocultar (Alt + V)', show: 'Mostrar controle (Alt + V)', skip: 'Pular +{s}s (Alt + Shift + →)' },
    id: { slower: 'Perlambat (-0,1×)', faster: 'Percepat (+0,1×)', reset: 'Ganti 1,0× (Alt + R)', hide: 'Sembunyikan (Alt + V)', show: 'Tampilkan pengatur (Alt + V)', skip: 'Lewati +{s}s (Alt + Shift + →)' },
    ja: { slower: '遅く (-0.1×)', faster: '速く (+0.1×)', reset: '1.0× 切替 (Alt + R)', hide: '非表示 (Alt + V)', show: '速度コントローラーを表示 (Alt + V)', skip: 'スキップ +{s}s (Alt + Shift + →)' },
    ru: { slower: 'Медленнее (-0,1×)', faster: 'Быстрее (+0,1×)', reset: 'Перекл. 1,0× (Alt + R)', hide: 'Скрыть (Alt + V)', show: 'Показать регулятор (Alt + V)', skip: 'Пропустить +{s}s (Alt + Shift + →)' },
    de: { slower: 'Langsamer (-0,1×)', faster: 'Schneller (+0,1×)', reset: '1,0× umschalten (Alt + R)', hide: 'Ausblenden (Alt + V)', show: 'Regler anzeigen (Alt + V)', skip: 'Überspringen +{s}s (Alt + Shift + →)' },
    it: { slower: 'Più lento (-0,1×)', faster: 'Più veloce (+0,1×)', reset: 'Alterna 1,0× (Alt + R)', hide: 'Nascondi (Alt + V)', show: 'Mostra controllo (Alt + V)', skip: 'Salta +{s}s (Alt + Shift + →)' },
  };

  let enabled = true;
  let skipIntroEnabled = true;
  let skipIntroSeconds = 85;
  let ignoredDomains = [];
  let currentLang = 'en';
  let userVisibilityOverride = null; // null | 'hidden' | 'shown'
  let activeVideo = null;
  let userSelectedSpeed = (() => {
    try {
      const s = Number(sessionStorage.getItem('kuvio_vsc_speed_v1'));
      return Number.isFinite(s) && s >= MIN_SPEED && s <= MAX_SPEED ? Math.round(s * 10) / 10 : null;
    } catch {
      return null;
    }
  })();
  let lastNonDefaultSpeed = 1.5;
  let dockHost = null;
  let dockEl = null;
  let speedBtn = null;
  let skipBtn = null;
  let skipDivider = null;
  let flashTimer = null;
  let positionRaf = null;
  let observerTimer = null;
  let isExpandedByTouch = false;
  const boundVideos = new WeakSet();

  function isCurrentHostIgnored() {
    if (!ignoredDomains.length) return false;
    const host = (window.location.hostname || '').toLowerCase().replace(/^www\./, '');
    return ignoredDomains.some((d) => host === d || host.endsWith(`.${d}`));
  }

  function isQuietUrl(hostname, pathname) {
    const h = String(hostname || '').toLowerCase();
    if (QUIET_DEFAULT_HOSTS.test(h)) return true;
    if (/(?:^|\.)youtube\.com$/i.test(h) && /^\/shorts(?:\/|$)/i.test(String(pathname || ''))) {
      return true;
    }
    return false;
  }

  function isQuietContextHost() {
    if (isQuietUrl(window.location.hostname, window.location.pathname)) return true;
    if (window !== window.top && document.referrer) {
      try {
        const ref = new URL(document.referrer);
        if (isQuietUrl(ref.hostname, ref.pathname)) return true;
      } catch {
        // Silencieux
      }
    }
    return false;
  }

  function shouldAutoHideForVideo(vid) {
    if (isQuietContextHost()) return true;
    if (vid instanceof HTMLVideoElement) {
      const dur = Number(vid.duration);
      if (vid.loop && (vid.muted || !Number.isFinite(dur) || dur < 90)) return true;
      if (Number.isFinite(dur) && dur > 0 && dur < SHORT_VIDEO_SEC) return true;
    }
    return false;
  }

  function isEffectivelyHidden(vid = activeVideo) {
    if (userVisibilityOverride === 'hidden') return true;
    if (userVisibilityOverride === 'shown') return false;
    return shouldAutoHideForVideo(vid);
  }

  function clampSkipSeconds(val) {
    const n = Number(val);
    if (!Number.isFinite(n)) return 85;
    return Math.max(5, Math.min(300, Math.round(n)));
  }

  function roundSpeed(val) {
    const clamped = Math.max(MIN_SPEED, Math.min(MAX_SPEED, Number(val) || 1));
    return Math.round(clamped * 10) / 10;
  }

  function formatSpeed(val) {
    return `${roundSpeed(val).toFixed(1)}×`;
  }

  function labels() {
    return VSC_I18N[currentLang] || VSC_I18N.en;
  }

  function isTypingInField(target) {
    if (!target) return false;
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
  }

  function collectVideosDeep(root, out, depth = 0, state = { roots: 0 }) {
    if (!root || depth > 4 || state.roots > 150) return;
    if (typeof root.querySelectorAll !== 'function') return;
    root.querySelectorAll('video').forEach((v) => out.push(v));
    const all = root.querySelectorAll('*');
    for (let i = 0; i < all.length && state.roots <= 150; i++) {
      const el = all[i];
      if (el.shadowRoot) {
        state.roots++;
        collectVideosDeep(el.shadowRoot, out, depth + 1, state);
      }
    }
  }

  function isQualifyingVideo(v) {
    if (!(v instanceof HTMLVideoElement) || !v.isConnected) return false;
    const r = v.getBoundingClientRect();
    if (r.width >= 200 && r.height >= 110) return true;
    return !v.paused && r.width >= 150 && r.height >= 90;
  }

  function findPrimaryVideo() {
    const videos = [];
    collectVideosDeep(document, videos);
    return (
      videos.find((v) => !v.paused && isQualifyingVideo(v)) ||
      videos.find(isQualifyingVideo) ||
      null
    );
  }

  function getMountTarget() {
    const fs = document.fullscreenElement || document.webkitFullscreenElement;
    if (fs && fs.tagName !== 'VIDEO') return fs;
    return document.documentElement;
  }

  function flashActive() {
    if (!dockEl) return;
    dockEl.classList.add('is-flashing');
    if (flashTimer) clearTimeout(flashTimer);
    flashTimer = setTimeout(() => {
      dockEl?.classList.remove('is-flashing');
    }, ACTIVE_FLASH_MS);
  }

  function updateSpeedUI() {
    if (!speedBtn || !activeVideo) return;
    const rate = roundSpeed(activeVideo.playbackRate);
    speedBtn.textContent = formatSpeed(rate);
    speedBtn.classList.toggle('is-modified', Math.abs(rate - 1.0) >= 0.05);
    dockEl?.classList.toggle('is-modified', Math.abs(rate - 1.0) >= 0.05);
  }

  function applySpeed(nextRate, { remember = true, flash = true } = {}) {
    if (!activeVideo) return;
    const rounded = roundSpeed(nextRate);
    if (Math.abs(rounded - 1.0) >= 0.05) {
      lastNonDefaultSpeed = rounded;
    }
    if (remember) {
      userSelectedSpeed = rounded;
      try {
        sessionStorage.setItem('kuvio_vsc_speed_v1', String(rounded));
      } catch {
        // Silencieux
      }
    }
    try {
      activeVideo.playbackRate = rounded;
    } catch {
      // Silencieux
    }
    updateSpeedUI();
    if (flash) flashActive();
  }

  function toggleDefaultSpeed() {
    if (!activeVideo) return;
    const current = roundSpeed(activeVideo.playbackRate);
    if (Math.abs(current - 1.0) >= 0.05) {
      lastNonDefaultSpeed = current;
      applySpeed(1.0);
    } else {
      applySpeed(lastNonDefaultSpeed !== 1.0 ? lastNonDefaultSpeed : 1.5);
    }
  }

  function skipIntro() {
    if (!activeVideo || !skipIntroEnabled) return;
    try {
      window.dispatchEvent(
        new CustomEvent('kuvio:intentional-seek', { detail: { seconds: skipIntroSeconds } })
      );
      const dur = Number(activeVideo.duration);
      const nextTime =
        Number.isFinite(dur) && dur > 1
          ? Math.min(Math.max(0, dur - 1), (activeVideo.currentTime || 0) + skipIntroSeconds)
          : (activeVideo.currentTime || 0) + skipIntroSeconds;
      activeVideo.currentTime = nextTime;
      flashActive();
    } catch {
      // Silencieux
    }
  }

  function updatePosition() {
    positionRaf = null;
    if (!dockHost || !enabled || isCurrentHostIgnored() || !activeVideo || !activeVideo.isConnected) {
      if (dockHost) dockHost.style.display = 'none';
      return;
    }
    const target = getMountTarget();
    if (dockHost.parentNode !== target) {
      target.appendChild(dockHost);
    }
    const rect = activeVideo.getBoundingClientRect();
    const offscreen =
      rect.width < 150 ||
      rect.height < 85 ||
      rect.bottom < 40 ||
      rect.top > window.innerHeight - 40 ||
      rect.right < 40 ||
      rect.left > window.innerWidth - 40;

    if (offscreen) {
      dockHost.style.display = 'none';
      return;
    }
    dockHost.style.display = 'block';
    const hidden = isEffectivelyHidden(activeVideo);
    if (dockEl) {
      dockEl.classList.toggle('is-hidden-peek', hidden);
    }
    if (speedBtn) {
      const l = labels();
      speedBtn.title = hidden ? (l.show || VSC_I18N.en.show) : l.reset;
    }
    const top = Math.max(8, Math.min(window.innerHeight - 44, rect.top + 12));
    const left = Math.max(8, Math.min(window.innerWidth - 80, rect.left + 12));
    dockHost.style.top = `${Math.round(top)}px`;
    dockHost.style.left = `${Math.round(left)}px`;
  }

  function schedulePositionUpdate() {
    if (positionRaf) return;
    positionRaf = requestAnimationFrame(updatePosition);
  }

  function stopPlayerEventLeak(el) {
    for (const evt of ['click', 'mousedown', 'mouseup', 'pointerdown', 'dblclick']) {
      el.addEventListener(evt, (e) => e.stopPropagation());
    }
    el.addEventListener(
      'wheel',
      (e) => {
        e.stopPropagation();
        e.preventDefault();
        if (!activeVideo) return;
        const delta = e.deltaY < 0 ? STEP : -STEP;
        applySpeed(roundSpeed(activeVideo.playbackRate) + delta);
      },
      { passive: false }
    );
  }

  function createSvgIcon(kind) {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2.6');
    svg.setAttribute('stroke-linecap', 'round');
    const line = (x1, y1, x2, y2) => {
      const l = document.createElementNS(NS, 'line');
      l.setAttribute('x1', x1);
      l.setAttribute('y1', y1);
      l.setAttribute('x2', x2);
      l.setAttribute('y2', y2);
      return l;
    };
    if (kind === 'plus') svg.appendChild(line('12', '5', '12', '19'));
    if (kind === 'plus' || kind === 'minus') svg.appendChild(line('5', '12', '19', '12'));
    if (kind === 'close') {
      svg.appendChild(line('6', '6', '18', '18'));
      svg.appendChild(line('18', '6', '6', '18'));
    }
    return svg;
  }

  function updateTooltips() {
    if (!dockEl) return;
    const l = labels();
    const minus = dockEl.querySelector('.mt-vsc-minus');
    const plus = dockEl.querySelector('.mt-vsc-plus');
    const hide = dockEl.querySelector('.mt-vsc-hide');
    if (minus) minus.title = l.slower;
    if (plus) plus.title = l.faster;
    if (speedBtn) speedBtn.title = isEffectivelyHidden(activeVideo) ? (l.show || VSC_I18N.en.show) : l.reset;
    if (hide) hide.title = l.hide;
    if (skipBtn) {
      skipBtn.textContent = `+${skipIntroSeconds}s`;
      skipBtn.title = (l.skip || VSC_I18N.en.skip).replace('{s}', String(skipIntroSeconds));
      skipBtn.style.display = skipIntroEnabled ? '' : 'none';
    }
    if (skipDivider) {
      skipDivider.style.display = skipIntroEnabled ? '' : 'none';
    }
  }

  function ensureDock() {
    if (dockHost) return;

    dockHost = document.createElement('div');
    dockHost.id = 'mt-vsc-host';
    dockHost.style.cssText = 'position:fixed;top:12px;left:12px;z-index:2147483647;display:none;pointer-events:none;';
    const shadow = dockHost.attachShadow({ mode: 'closed' });

    const style = document.createElement('style');
    style.textContent = `
      .mt-vsc {
        pointer-events: auto;
        display: inline-flex;
        align-items: center;
        gap: 3px;
        background: rgba(11, 12, 16, 0.88);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        border: 1px solid rgba(255, 255, 255, 0.14);
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45);
        border-radius: 999px;
        padding: 3px 5px;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        color: #f4f4f6;
        opacity: 0.38;
        transition: opacity 0.18s ease, border-color 0.18s ease;
        user-select: none;
        line-height: 1;
      }
      .mt-vsc:hover,
      .mt-vsc:focus-within,
      .mt-vsc.is-flashing,
      .mt-vsc.is-expanded {
        opacity: 1;
        border-color: rgba(245, 184, 65, 0.65);
      }
      .mt-vsc.is-modified {
        opacity: 0.72;
        border-color: rgba(245, 184, 65, 0.42);
      }
      .mt-vsc.is-modified:hover,
      .mt-vsc.is-modified.is-flashing {
        opacity: 1;
        border-color: rgba(245, 184, 65, 0.75);
      }
      .mt-vsc-btn {
        all: unset;
        box-sizing: border-box;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 22px;
        height: 22px;
        border-radius: 50%;
        color: #d4d7e0;
        background: rgba(255, 255, 255, 0.08);
        transition: background 0.15s ease, color 0.15s ease, transform 0.1s ease;
      }
      .mt-vsc-btn:hover {
        background: rgba(255, 255, 255, 0.18);
        color: #ffffff;
      }
      .mt-vsc-btn:active {
        transform: scale(0.92);
      }
      .mt-vsc-btn:focus-visible,
      .mt-vsc-speed:focus-visible {
        outline: 2px solid #f5b841;
        outline-offset: 1px;
      }
      .mt-vsc-btn svg {
        width: 12px;
        height: 12px;
        display: block;
      }
      .mt-vsc-speed {
        all: unset;
        box-sizing: border-box;
        cursor: pointer;
        min-width: 36px;
        height: 22px;
        padding: 0 5px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border-radius: 999px;
        font-size: 11.5px;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
        color: #e4e6ed;
        transition: color 0.15s ease, background 0.15s ease;
      }
      .mt-vsc-speed:hover {
        background: rgba(255, 255, 255, 0.1);
      }
      .mt-vsc-speed.is-modified {
        color: #f5b841;
      }
      .mt-vsc-extra {
        display: none;
        align-items: center;
        gap: 3px;
      }
      .mt-vsc:hover .mt-vsc-extra,
      .mt-vsc:focus-within .mt-vsc-extra,
      .mt-vsc.is-expanded .mt-vsc-extra {
        display: inline-flex;
      }
      .mt-vsc.is-hidden-peek {
        opacity: 0;
        background: transparent;
        border-color: transparent;
        box-shadow: none;
        backdrop-filter: none;
        -webkit-backdrop-filter: none;
        padding: 2px;
        min-width: 26px;
        min-height: 26px;
      }
      .mt-vsc.is-hidden-peek .mt-vsc-extra {
        display: none !important;
      }
      @media (hover: none) {
        .mt-vsc.is-hidden-peek {
          pointer-events: none;
        }
      }
      .mt-vsc.is-hidden-peek:hover,
      .mt-vsc.is-hidden-peek:focus-within {
        opacity: 0.94;
        background: rgba(11, 12, 16, 0.90);
        border-color: rgba(245, 184, 65, 0.60);
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        padding: 3px 6px;
      }
      .mt-vsc-hide {
        background: transparent;
        color: #8b93a7;
      }
      .mt-vsc-hide:hover {
        background: rgba(255, 255, 255, 0.12);
        color: #f4f4f6;
      }
      .mt-vsc-divider {
        width: 1px;
        height: 14px;
        background: rgba(255, 255, 255, 0.14);
        margin: 0 2px;
        flex-shrink: 0;
      }
      .mt-vsc-skip {
        all: unset;
        box-sizing: border-box;
        cursor: pointer;
        height: 22px;
        padding: 0 7px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border-radius: 999px;
        font-size: 10.5px;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
        color: #fcd34d;
        background: rgba(245, 184, 65, 0.14);
        border: 1px solid rgba(245, 184, 65, 0.32);
        transition: background 0.15s ease, border-color 0.15s ease, transform 0.1s ease;
        white-space: nowrap;
      }
      .mt-vsc-skip:hover {
        background: rgba(245, 184, 65, 0.25);
        border-color: rgba(245, 184, 65, 0.65);
      }
      .mt-vsc-skip:active {
        transform: scale(0.94);
      }
      .mt-vsc-skip:focus-visible {
        outline: 2px solid #f5b841;
        outline-offset: 1px;
      }
      @media (prefers-reduced-motion: reduce) {
        .mt-vsc, .mt-vsc-btn, .mt-vsc-speed, .mt-vsc-skip {
          transition: none;
        }
      }
    `;

    const dock = document.createElement('div');
    dock.className = 'mt-vsc';
    stopPlayerEventLeak(dock);
    dockEl = dock;

    const btnMinus = document.createElement('button');
    btnMinus.type = 'button';
    btnMinus.className = 'mt-vsc-btn mt-vsc-minus';
    btnMinus.appendChild(createSvgIcon('minus'));
    btnMinus.addEventListener('click', () => {
      if (!activeVideo) return;
      applySpeed(roundSpeed(activeVideo.playbackRate) - STEP);
    });

    speedBtn = document.createElement('button');
    speedBtn.type = 'button';
    speedBtn.className = 'mt-vsc-speed';
    speedBtn.textContent = '1.0×';
    speedBtn.addEventListener('click', () => {
      if (isEffectivelyHidden(activeVideo)) {
        userVisibilityOverride = 'shown';
        updatePosition();
        flashActive();
        return;
      }
      if (window.matchMedia?.('(hover: none)').matches && !isExpandedByTouch) {
        isExpandedByTouch = true;
        dock.classList.add('is-expanded');
        flashActive();
        return;
      }
      toggleDefaultSpeed();
    });

    const btnPlus = document.createElement('button');
    btnPlus.type = 'button';
    btnPlus.className = 'mt-vsc-btn mt-vsc-plus';
    btnPlus.appendChild(createSvgIcon('plus'));
    btnPlus.addEventListener('click', () => {
      if (!activeVideo) return;
      applySpeed(roundSpeed(activeVideo.playbackRate) + STEP);
    });

    const btnHide = document.createElement('button');
    btnHide.type = 'button';
    btnHide.className = 'mt-vsc-btn mt-vsc-hide';
    btnHide.appendChild(createSvgIcon('close'));
    btnHide.addEventListener('click', () => {
      userVisibilityOverride = 'hidden';
      updatePosition();
    });

    const extraLeft = document.createElement('span');
    extraLeft.className = 'mt-vsc-extra';
    extraLeft.appendChild(btnMinus);

    skipDivider = document.createElement('span');
    skipDivider.className = 'mt-vsc-divider';
    skipDivider.setAttribute('aria-hidden', 'true');

    skipBtn = document.createElement('button');
    skipBtn.type = 'button';
    skipBtn.className = 'mt-vsc-skip';
    skipBtn.textContent = `+${skipIntroSeconds}s`;
    skipBtn.addEventListener('click', skipIntro);

    const extraRight = document.createElement('span');
    extraRight.className = 'mt-vsc-extra';
    extraRight.append(btnPlus, skipDivider, skipBtn, btnHide);

    dock.append(extraLeft, speedBtn, extraRight);
    shadow.append(style, dock);
    getMountTarget().appendChild(dockHost);
    updateTooltips();
  }

  function attachVideo(vid) {
    if (!vid || !(vid instanceof HTMLVideoElement)) return;
    if (activeVideo !== vid) {
      activeVideo = vid;
      if (userSelectedSpeed !== null && !shouldAutoHideForVideo(vid)) {
        applySpeed(userSelectedSpeed, { remember: false, flash: false });
      }
    }
    if (!boundVideos.has(vid)) {
      boundVideos.add(vid);
      vid.addEventListener('ratechange', () => {
        if (vid === activeVideo) updateSpeedUI();
      });
      vid.addEventListener('durationchange', () => {
        if (vid === activeVideo) updatePosition();
      });
      vid.addEventListener('loadedmetadata', () => {
        if (vid === activeVideo && userSelectedSpeed !== null && !shouldAutoHideForVideo(vid)) {
          applySpeed(userSelectedSpeed, { remember: false, flash: false });
        }
        schedulePositionUpdate();
      });
    }
    ensureDock();
    updateSpeedUI();
    schedulePositionUpdate();
  }

  function scanForVideo() {
    if (!enabled || isCurrentHostIgnored()) {
      if (dockHost) dockHost.style.display = 'none';
      return;
    }
    const vid = findPrimaryVideo();
    if (vid) {
      attachVideo(vid);
    } else if (!activeVideo?.isConnected && dockHost) {
      dockHost.style.display = 'none';
    }
  }

  function scheduleScan() {
    if (!enabled || isCurrentHostIgnored() || observerTimer) return;
    observerTimer = setTimeout(() => {
      observerTimer = null;
      scanForVideo();
    }, 500);
  }

  document.addEventListener(
    'playing',
    (e) => {
      if (enabled && !isCurrentHostIgnored() && isQualifyingVideo(e.target)) attachVideo(e.target);
    },
    true
  );
  document.addEventListener(
    'loadedmetadata',
    (e) => {
      if (enabled && !isCurrentHostIgnored() && isQualifyingVideo(e.target)) attachVideo(e.target);
    },
    true
  );
  document.addEventListener(
    'click',
    (e) => {
      if (isExpandedByTouch && dockHost && e.target !== dockHost) {
        isExpandedByTouch = false;
        dockEl?.classList.remove('is-expanded');
      }
    },
    { passive: true }
  );

  window.addEventListener('scroll', schedulePositionUpdate, { passive: true, capture: true });
  window.addEventListener('resize', schedulePositionUpdate, { passive: true });
  document.addEventListener('fullscreenchange', schedulePositionUpdate);
  document.addEventListener('webkitfullscreenchange', schedulePositionUpdate);

  window.addEventListener('keydown', (e) => {
    if (!enabled || isCurrentHostIgnored() || !activeVideo || !e.altKey || isTypingInField(e.target)) return;

    if (skipIntroEnabled && e.shiftKey && e.code === 'ArrowRight') {
      e.preventDefault();
      skipIntro();
      return;
    }
    if (e.code === 'KeyV') {
      e.preventDefault();
      const nowHidden = !isEffectivelyHidden(activeVideo);
      userVisibilityOverride = nowHidden ? 'hidden' : 'shown';
      updatePosition();
      if (!nowHidden) flashActive();
      return;
    }
    if (e.code === 'KeyR') {
      e.preventDefault();
      if (isEffectivelyHidden(activeVideo)) {
        userVisibilityOverride = 'shown';
        updatePosition();
      }
      toggleDefaultSpeed();
      return;
    }
    if ((e.shiftKey && e.code === 'ArrowUp') || e.code === 'BracketRight') {
      e.preventDefault();
      if (isEffectivelyHidden(activeVideo)) {
        userVisibilityOverride = 'shown';
        updatePosition();
      }
      applySpeed(roundSpeed(activeVideo.playbackRate) + STEP);
      return;
    }
    if ((e.shiftKey && e.code === 'ArrowDown') || e.code === 'BracketLeft') {
      e.preventDefault();
      if (isEffectivelyHidden(activeVideo)) {
        userVisibilityOverride = 'shown';
        updatePosition();
      }
      applySpeed(roundSpeed(activeVideo.playbackRate) - STEP);
    }
  });

  function applySettings(settings) {
    if (!settings || typeof settings !== 'object') return;
    if (settings.language && VSC_I18N[settings.language]) {
      currentLang = settings.language;
    }
    skipIntroEnabled = settings.skipIntroEnabled !== false;
    skipIntroSeconds = clampSkipSeconds(settings.skipIntroSeconds);
    const prevIgnored = isCurrentHostIgnored();
    ignoredDomains = Array.isArray(settings.ignoredDomains)
      ? settings.ignoredDomains.map((d) => String(d || '').trim().toLowerCase().replace(/^www\./, '')).filter(Boolean)
      : [];
    const nowIgnored = isCurrentHostIgnored();
    updateTooltips();

    const nextEnabled = settings.videoSpeedEnabled !== false;
    if (nextEnabled !== enabled || nowIgnored !== prevIgnored) {
      enabled = nextEnabled;
      if (!enabled || nowIgnored) {
        if (dockHost) dockHost.style.display = 'none';
      } else {
        userVisibilityOverride = null;
        scanForVideo();
      }
    }
  }

  try {
    chrome.storage.local
      .get('settings_v1')
      .then((res) => {
        applySettings(res?.settings_v1);
        scanForVideo();
      })
      .catch(() => {
        scanForVideo();
      });

    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && changes.settings_v1?.newValue) {
        applySettings(changes.settings_v1.newValue);
      }
    });
  } catch {
    scanForVideo();
  }

  const rootTarget = document.body || document.documentElement;
  if (rootTarget) {
    new MutationObserver(scheduleScan).observe(rootTarget, { childList: true, subtree: true });
  }
})();
