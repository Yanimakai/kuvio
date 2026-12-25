(() => {
  'use strict';

  const VIDEO_RESUME_KEY = 'video_resume_v1';
  const MAX_VIDEO_RESUMES = 150;
  const IFRAME_INTERVAL_MS = 3000;
  const TOP_INTERVAL_MS = 2500;
  const JUMP_THRESHOLD_SEC = 120; // Seuil anti-missclick : 2 min (évite les faux positifs sur les openings)
  const JUMP_GUARD_MS = 12000;    // Durée d'affichage de la pilule anti-missclick
  const IGNORED_HOSTS = /(twitch\.tv|tiktok\.com|instagram\.com|x\.com|twitter\.com|facebook\.com)/i;
  const NON_STREAMING_HOSTS =
    /(?:^|\.)(myanimelist\.net|anilist\.co|kitsu\.io|kitsu\.app|anime-planet\.com|mangaupdates\.com|novelupdates\.com|imdb\.com|themoviedb\.org|letterboxd\.com|trakt\.tv|senscritique\.com|allocine\.fr|rottentomates\.com|metacritic\.com|goodreads\.com|babelio\.com|booknode\.com|fandom\.com|wikia\.org|wikipedia\.org|reddit\.com|discord\.com|github\.com|gitlab\.com|stackoverflow\.com|google\.|bing\.com|duckduckgo\.com|ebay\.|steampowered\.com|store\.steampowered\.com|yanimakai\.github\.io|chromewebstore\.google\.com|addons\.mozilla\.org|nyaa\.si|lemonde\.fr|lefigaro\.fr|bbc\.com|cnn\.com|nytimes\.com|theguardian\.com|tappytoon\.com|webtoons\.com|lezhinus\.com|lezhin\.com|toomics\.com|piccoma\.com|tapas\.io|manta\.net|pocketcomics\.com|webcomicsapp\.com|mangadex\.org|mangaplus\.shueisha\.co\.jp|viz\.com|kmanga\.kodansha\.com|comick\.io|comick\.cc|bato\.to|battwo\.com|xbato\.com|zbato\.com|mangatoto\.com|scan-manga\.com|sushiscan\.net|asuracomic\.net|asurascans\.com|reaperscans\.com|flamecomics\.xyz|mangafire\.to|mangakakalot\.com|manganato\.com|natomanga\.com|weebcentral\.com|mangapill\.com|royalroad\.com|webnovel\.com|wuxiaworld\.com|scribblehub\.com|novelbin\.com|novelfull\.com|novelfire\.net|chireads\.com|novelfrance\.fr|syosetu\.com|kakuyomu\.jp|wattpad\.com|archiveofourown\.org|fanfiction\.net)$/i;
  let youtubeTrackingEnabled = false;
  let youtubeLongVideosEnabled = false;
  let misclickGuardEnabled = true;
  let bingeFlowEnabled = true;
  let enabledCategories = null;
  let ignoredDomains = [];
  let intentionalSeekUntil = 0;

  window.addEventListener('kuvio:intentional-seek', () => {
    intentionalSeekUntil = Date.now() + 2500;
  });

  function isCurrentHostIgnored() {
    if (!ignoredDomains.length) return false;
    const host = (window.location.hostname || '').toLowerCase().replace(/^www\./, '');
    return ignoredDomains.some((d) => host === d || host.endsWith(`.${d}`));
  }

  function applyIgnoredDomains(settings) {
    ignoredDomains = Array.isArray(settings?.ignoredDomains)
      ? settings.ignoredDomains.map((d) => String(d || '').trim().toLowerCase().replace(/^www\./, '')).filter(Boolean)
      : [];
  }

  // Anti-missclick réservé aux contenus longs (épisodes, films) : jamais sur les vidéos courtes
  const MIN_GUARD_DURATION_SEC = 360;

  function isTypeEnabled(type) {
    return !Array.isArray(enabledCategories) || enabledCategories.includes(type);
  }

  function isMainVideoCandidate(v) {
    if (!(v instanceof HTMLVideoElement)) return false;
    const rect = v.getBoundingClientRect();
    if (rect.width >= 250 && rect.height >= 140) return true;
    return Number(v.duration) >= 600 && rect.width >= 120;
  }

  function isYouTubeHost() {
    return /(^|\.)(youtube\.com|youtube-nocookie\.com|youtu\.be)$/i.test(
      (window.location.hostname || '').toLowerCase()
    );
  }

  const VIDEO_I18N = {
    en: { resume: 'Resume at', missclick: 'Misclick?', back: 'Back to', stay: 'Stay here', nextEp: 'Next episode in {s}s', now: 'Now', cancel: 'Cancel' },
    fr: { resume: 'Reprendre à', missclick: 'Missclick ?', back: 'Revenir à', stay: 'Rester ici', nextEp: 'Épisode suivant dans {s}s', now: 'Maintenant', cancel: 'Annuler' },
    zh: { resume: '继续观看', missclick: '误触了吗？', back: '返回至', stay: '留在此处', nextEp: '{s}秒后播放下一集', now: '立即播放', cancel: '取消' },
    es: { resume: 'Reanudar en', missclick: '¿Clic accidental?', back: 'Volver a', stay: 'Quedarse aquí', nextEp: 'Siguiente episodio en {s}s', now: 'Ahora', cancel: 'Cancelar' },
    ar: { resume: 'متابعة من', missclick: 'نقرة خاطئة؟', back: 'العودة إلى', stay: 'البقاء هنا', nextEp: 'الحلقة التالية خلال {s}ث', now: 'الآن', cancel: 'إلغاء' },
    pt: { resume: 'Retomar em', missclick: 'Clique acidental?', back: 'Voltar para', stay: 'Ficar aqui', nextEp: 'Próximo episódio em {s}s', now: 'Agora', cancel: 'Cancelar' },
    id: { resume: 'Lanjutkan di', missclick: 'Salah klik?', back: 'Kembali ke', stay: 'Tetap di sini', nextEp: 'Episode berikutnya {s}d', now: 'Sekarang', cancel: 'Batal' },
    ja: { resume: '続きから再生', missclick: '誤操作ですか？', back: '戻る', stay: 'このまま', nextEp: '{s}秒後に次の話', now: '今すぐ', cancel: 'キャンセル' },
    ru: { resume: 'Продолжить с', missclick: 'Случайный клик?', back: 'Вернуться к', stay: 'Остаться', nextEp: 'След. серия через {s}с', now: 'Сейчас', cancel: 'Отмена' },
    de: { resume: 'Fortsetzen ab', missclick: 'Verklickt?', back: 'Zurück zu', stay: 'Hier bleiben', nextEp: 'Nächste Folge in {s}s', now: 'Jetzt', cancel: 'Abbrechen' },
    it: { resume: 'Riprendi da', missclick: 'Clic accidentale?', back: 'Torna a', stay: 'Resta qui', nextEp: 'Prossimo episodio tra {s}s', now: 'Ora', cancel: 'Annulla' },
  };

  let currentVideoLang = 'en';

  function vt(key) {
    return VIDEO_I18N[currentVideoLang]?.[key] || VIDEO_I18N.en[key];
  }

  chrome.storage.local.get('settings_v1').then((res) => {
    const lang = res?.settings_v1?.language;
    if (lang && VIDEO_I18N[lang]) currentVideoLang = lang;
    const cats = res?.settings_v1?.enabledCategories;
    youtubeTrackingEnabled = Array.isArray(cats) && cats.includes('youtube');
    enabledCategories = Array.isArray(cats) ? cats : null;
    youtubeLongVideosEnabled = Boolean(res?.settings_v1?.youtubeLongVideosEnabled);
    misclickGuardEnabled = res?.settings_v1?.misclickGuardEnabled !== false;
    bingeFlowEnabled = res?.settings_v1?.bingeFlowEnabled !== false;
    applyIgnoredDomains(res?.settings_v1);
  }).catch(() => {});

  let onSettingsChangedHook = null;

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.settings_v1?.newValue) {
      const next = changes.settings_v1.newValue;
      if (next.language && VIDEO_I18N[next.language]) currentVideoLang = next.language;
      const catsChanged = Array.isArray(next.enabledCategories);
      if (catsChanged) {
        youtubeTrackingEnabled = next.enabledCategories.includes('youtube');
        enabledCategories = next.enabledCategories;
      }
      youtubeLongVideosEnabled = Boolean(next.youtubeLongVideosEnabled);
      const prevGuard = misclickGuardEnabled;
      misclickGuardEnabled = next.misclickGuardEnabled !== false;
      bingeFlowEnabled = next.bingeFlowEnabled !== false;
      const prevIgnored = isCurrentHostIgnored();
      applyIgnoredDomains(next);
      const ignoredChanged = prevIgnored !== isCurrentHostIgnored();
      if (typeof onSettingsChangedHook === 'function') {
        onSettingsChangedHook({ catsChanged, guardChanged: prevGuard !== misclickGuardEnabled, ignoredChanged });
      }
    }
  });

  function formatTimecode(seconds) {
    const s = Math.max(0, Math.floor(Number(seconds) || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`;
  }

  function collectVideosDeep(root, out, depth = 0, state = { roots: 0 }) {
    if (!root || depth > 4 || state.roots > 150) return;
    if (typeof root.querySelectorAll === 'function') {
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
  }

  function collectIframesDeep(root, out, depth = 0, state = { roots: 0 }) {
    if (!root || depth > 4 || state.roots > 150) return;
    if (typeof root.querySelectorAll === 'function') {
      root.querySelectorAll('iframe').forEach((f) => out.push(f));
      const all = root.querySelectorAll('*');
      for (let i = 0; i < all.length && state.roots <= 150; i++) {
        const el = all[i];
        if (el.shadowRoot) {
          state.roots++;
          collectIframesDeep(el.shadowRoot, out, depth + 1, state);
        }
      }
    }
  }

  function findMainVideo() {
    const videos = [];
    collectVideosDeep(document, videos);
    const isLarge = (v) => {
      const rect = v.getBoundingClientRect();
      return rect.width >= 250 && rect.height >= 140;
    };
    return (
      videos.find((v) => !v.paused && isLarge(v)) ||
      videos.find((v) => v.currentTime > 0 && isLarge(v)) ||
      videos.find(isLarge) ||
      videos.find(isMainVideoCandidate)
    );
  }

  // Retourne l'élément plein écran (ou son shadowRoot ouvert) ou <html>
  function getOverlayMountTarget() {
    const fs = document.fullscreenElement || document.webkitFullscreenElement;
    if (fs && fs.tagName !== 'VIDEO') return fs.shadowRoot || fs;
    return document.documentElement;
  }

  function mountOverlay(hostEl) {
    if (!hostEl) return;
    const target = getOverlayMountTarget();
    if (hostEl.parentNode !== target) {
      target.appendChild(hostEl);
    }
  }

  function stopPlayerEventLeak(el) {
    for (const evt of ['click', 'mousedown', 'mouseup', 'pointerdown', 'dblclick']) {
      el.addEventListener(evt, (e) => e.stopPropagation());
    }
  }

  function createMissclickHost({ fromSeconds, toSeconds, topPosition, onBack, onStay }) {
    const host = document.createElement('div');
    host.id = 'mt-video-missclick-host';
    const shadow = host.attachShadow({ mode: 'closed' });

    const style = document.createElement('style');
    style.textContent = `
      .mt-pill {
        position: fixed;
        ${topPosition ? 'top: 20px;' : 'bottom: 28px;'}
        left: 50%;
        transform: translateX(-50%);
        z-index: 2147483647;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-wrap: wrap;
        gap: 8px 10px;
        max-width: calc(100% - 24px);
        background: rgba(11, 12, 16, 0.95);
        backdrop-filter: blur(8px);
        border: 1px solid rgba(245, 184, 65, 0.78);
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.55);
        color: #f4f4f6;
        border-radius: 999px;
        padding: 8px 14px;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        font-size: 13px;
        font-weight: 500;
        pointer-events: auto;
      }
      .mt-label { color: #a8adb9; white-space: nowrap; }
      .mt-back {
        all: unset;
        cursor: pointer;
        background: #f5b841;
        color: #0b0c10;
        font-weight: 700;
        padding: 4px 10px;
        border-radius: 999px;
        white-space: nowrap;
      }
      .mt-back:hover { opacity: 0.92; }
      .mt-stay {
        all: unset;
        cursor: pointer;
        color: #8b93a7;
        font-size: 12px;
        font-weight: 600;
        white-space: nowrap;
      }
      .mt-stay:hover { color: #f4f4f6; }
    `;

    const pill = document.createElement('div');
    pill.className = 'mt-pill';
    stopPlayerEventLeak(pill);

    const label = document.createElement('span');
    label.className = 'mt-label';
    label.textContent = `${vt('missclick')} (${formatTimecode(fromSeconds)} → ${formatTimecode(toSeconds)})`;

    const btnBack = document.createElement('button');
    btnBack.type = 'button';
    btnBack.className = 'mt-back';
    btnBack.textContent = `↩ ${vt('back')} ${formatTimecode(fromSeconds)}`;
    btnBack.addEventListener('click', (e) => {
      e.stopPropagation();
      onBack();
    });

    const btnStay = document.createElement('button');
    btnStay.type = 'button';
    btnStay.className = 'mt-stay';
    btnStay.textContent = vt('stay');
    btnStay.addEventListener('click', (e) => {
      e.stopPropagation();
      onStay();
    });

    pill.append(label, btnBack, btnStay);
    shadow.append(style, pill);
    return host;
  }

  // =========================================================
  // MODE 1 : IFRAME (Vidmoly, Sibnet, Sendvid, etc.)
  // =========================================================
  if (window !== window.top) {
    let attachedVideo = null;
    let lastAttachedSrc = '';
    let lastSent = 0;
    let stableTime = 0;
    let ignoreJumpUntil = 0;
    let lastKnownDuration = 0;
    let lastSeekEventTs = 0;

    function requestGuardStateFromTop() {
      try {
        window.top.postMessage({ source: 'MT_VIDEO_IFRAME', type: 'IFRAME_READY' }, '*');
      } catch {
        // Silencieux
      }
    }

    // État anti-missclick géré directement dans l'iframe (compatible plein écran)
    let iframeJumpHost = null;
    let iframeJumpActive = false;
    let iframeJumpOrigin = 0;
    let iframeJumpTimer = null;
    let pendingIframeProgress = null;
    // Autorisation envoyée par la page principale (contenu suivi + réglage activé)
    let topGuardAllowed = false;

    function clearIframeJumpGuard(action = 'cancel') {
      const wasActive = iframeJumpActive;
      if (iframeJumpTimer) {
        clearTimeout(iframeJumpTimer);
        iframeJumpTimer = null;
      }
      iframeJumpActive = false;
      iframeJumpHost?.remove();
      iframeJumpHost = null;

      if (action === 'confirmed') {
        const current = pendingIframeProgress?.current ?? Math.floor(attachedVideo?.currentTime || 0);
        const duration = pendingIframeProgress?.duration ?? Math.floor(attachedVideo?.duration || 0);
        pendingIframeProgress = null;
        window.top.postMessage(
          {
            source: 'MT_VIDEO_IFRAME',
            type: 'JUMP_RESOLVED',
            action: 'confirmed',
            currentTime: current,
            duration,
          },
          '*'
        );
      } else if (action === 'reverted') {
        pendingIframeProgress = null;
        window.top.postMessage(
          { source: 'MT_VIDEO_IFRAME', type: 'JUMP_RESOLVED', action: 'reverted' },
          '*'
        );
      } else {
        pendingIframeProgress = null;
        // Déverrouille la sauvegarde côté page principale si une pilule était affichée
        if (wasActive) {
          window.top.postMessage(
            { source: 'MT_VIDEO_IFRAME', type: 'JUMP_RESOLVED', action: 'cancelled' },
            '*'
          );
        }
      }
    }

    function triggerIframeMissclick(fromSeconds, toSeconds, duration) {
      if (!iframeJumpActive) {
        iframeJumpOrigin = fromSeconds;
        iframeJumpActive = true;
        window.top.postMessage({ source: 'MT_VIDEO_IFRAME', type: 'JUMP_PAUSE_SAVE' }, '*');
      }

      pendingIframeProgress = { current: toSeconds, duration };

      iframeJumpHost?.remove();
      iframeJumpHost = createMissclickHost({
        fromSeconds: iframeJumpOrigin,
        toSeconds,
        topPosition: true,
        onBack: () => {
          const target = iframeJumpOrigin;
          clearIframeJumpGuard('reverted');
          if (attachedVideo) {
            ignoreJumpUntil = Date.now() + 4000;
            stableTime = target;
            attachedVideo.currentTime = target;
            attachedVideo.play().catch(() => {});
          }
        },
        onStay: () => {
          clearIframeJumpGuard('confirmed');
        },
      });
      mountOverlay(iframeJumpHost);

      if (iframeJumpTimer) clearTimeout(iframeJumpTimer);
      iframeJumpTimer = setTimeout(() => {
        clearIframeJumpGuard('confirmed');
      }, JUMP_GUARD_MS);
    }

    // Déplace automatiquement la pilule si l'utilisateur entre ou sort du plein écran
    const onIframeFullscreenChange = () => {
      if (iframeJumpHost) mountOverlay(iframeJumpHost);
    };
    document.addEventListener('fullscreenchange', onIframeFullscreenChange);
    document.addEventListener('webkitfullscreenchange', onIframeFullscreenChange);

    function notifyTop(videoEl, force = false) {
      if (videoEl !== attachedVideo) return; // Un seul lecteur suivi à la fois (ignore pubs et aperçus)
      const current = Math.floor(videoEl.currentTime || 0);
      const duration = Math.floor(videoEl.duration || 0);
      if (duration > 0) lastKnownDuration = duration;
      const effectiveDuration = duration > 0 ? duration : lastKnownDuration;
      if (effectiveDuration > 0 && effectiveDuration < 180) return; // Ignore les pubs courtes

      const guardAllowed =
        misclickGuardEnabled &&
        topGuardAllowed &&
        !isYouTubeHost() &&
        effectiveDuration >= MIN_GUARD_DURATION_SEC;

      if (
        guardAllowed &&
        Date.now() > ignoreJumpUntil &&
        Date.now() > intentionalSeekUntil &&
        stableTime >= 5 &&
        Math.abs(current - stableTime) >= JUMP_THRESHOLD_SEC &&
        current !== stableTime
      ) {
        const isEndReset = current < 5 && effectiveDuration > 0 && stableTime / effectiveDuration > 0.9;
        const fromTime = stableTime;
        stableTime = current;

        if (!isEndReset) {
          triggerIframeMissclick(fromTime, current, effectiveDuration);
          return;
        }
      }

      if (!videoEl.seeking) {
        if (
          Date.now() <= ignoreJumpUntil ||
          Date.now() <= intentionalSeekUntil ||
          stableTime < 5 ||
          Math.abs(current - stableTime) <= 10 ||
          Date.now() - lastSeekEventTs > 1500
        ) {
          stableTime = current;
        }
      }

      if (iframeJumpActive) {
        pendingIframeProgress = { current, duration };
        return;
      }

      if (current < 5) return;

      const now = Date.now();
      const nearEnd = effectiveDuration > 0 && current > 0 && effectiveDuration - current <= 15;
      if (!force && !nearEnd && now - lastSent < IFRAME_INTERVAL_MS) return;
      lastSent = now;

      window.top.postMessage(
        { source: 'MT_VIDEO_IFRAME', type: 'TIME_UPDATE', currentTime: current, duration: effectiveDuration, force },
        '*'
      );
    }

    const listenedVideos = new WeakSet();

    // Nouvelle source (changement d'épisode, pub, vidéo suivante) : repart d'une base saine
    function resetIframeBaseline() {
      stableTime = Math.floor(attachedVideo?.currentTime || 0);
      ignoreJumpUntil = Date.now() + 4000;
      lastKnownDuration = 0;
      lastSeekEventTs = 0;
      clearIframeJumpGuard('cancel');
    }

    function attachIframeVideo(videoEl) {
      if (attachedVideo === videoEl) return;
      attachedVideo = videoEl;
      lastAttachedSrc = videoEl.currentSrc || videoEl.src || '';
      resetIframeBaseline();
      requestGuardStateFromTop();

      if (listenedVideos.has(videoEl)) return;
      listenedVideos.add(videoEl);
      videoEl.addEventListener('timeupdate', () => {
        if (videoEl === attachedVideo && videoEl.currentSrc) {
          lastAttachedSrc = videoEl.currentSrc;
        }
        notifyTop(videoEl, false);
      });
      videoEl.addEventListener('pause', () => notifyTop(videoEl, true));
      videoEl.addEventListener('seeking', () => {
        if (videoEl === attachedVideo) lastSeekEventTs = Date.now();
      });
      videoEl.addEventListener('seeked', () => notifyTop(videoEl, true));
      videoEl.addEventListener('ended', () => {
        if (videoEl === attachedVideo) {
          try {
            window.top.postMessage({ source: 'MT_VIDEO_IFRAME', type: 'VIDEO_ENDED' }, '*');
          } catch {
            // Silencieux
          }
        }
      });
      for (const evt of ['loadstart', 'emptied']) {
        videoEl.addEventListener(evt, () => {
          if (videoEl !== attachedVideo) return;
          const nextSrc = videoEl.currentSrc || videoEl.src || '';
          const srcChanged = Boolean(nextSrc && lastAttachedSrc && nextSrc !== lastAttachedSrc);
          if ((videoEl.currentTime || 0) < 5 || srcChanged) {
            lastAttachedSrc = nextSrc;
            resetIframeBaseline();
          }
        });
      }
      videoEl.addEventListener('loadedmetadata', () => {
        if (videoEl === attachedVideo && (videoEl.currentTime || 0) < 5) {
          resetIframeBaseline();
        }
      });
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && attachedVideo) notifyTop(attachedVideo, true);
    });
    window.addEventListener('pagehide', () => {
      if (attachedVideo) notifyTop(attachedVideo, true);
    });

    // Capte la vidéo réellement lue, même si elle est dimensionnée ou insérée tardivement
    document.addEventListener(
      'playing',
      (e) => {
        const v = e.target;
        if (v !== attachedVideo && isMainVideoCandidate(v)) attachIframeVideo(v);
      },
      true
    );

    window.addEventListener('message', (e) => {
      if (e.data?.source !== 'MT_VIDEO_TOP') return;
      // N'accepte que les ordres venant d'un cadre ancêtre, puis les relaie aux sous-cadres (lecteurs imbriqués)
      if (e.source !== window.parent && e.source !== window.top) return;
      const subFrames = [];
      collectIframesDeep(document, subFrames);
      subFrames.forEach((frame) => {
        try {
          frame.contentWindow?.postMessage(e.data, '*');
        } catch {
          // Silencieux
        }
      });

      if (e.data.type === 'GUARD_STATE') {
        topGuardAllowed = e.data.enabled === true;
        if (!topGuardAllowed && iframeJumpActive) clearIframeJumpGuard('confirmed');
        return;
      }

      if (e.data.type === 'CLEAR_GUARD') {
        clearIframeJumpGuard('cancel');
        return;
      }

      if (e.data.type === 'SEEK_TO') {
        const vid = attachedVideo || findMainVideo();
        if (vid && Number.isFinite(e.data.time)) {
          clearIframeJumpGuard('cancel');
          ignoreJumpUntil = Date.now() + 4000;
          stableTime = Math.floor(e.data.time);
          vid.currentTime = e.data.time;
          vid.play().catch(() => {});
        }
      }
    });

    onSettingsChangedHook = () => {
      if (!misclickGuardEnabled && iframeJumpActive) {
        clearIframeJumpGuard('confirmed');
      }
    };

    let checkTimer = null;
    const check = () => {
      checkTimer = null;
      const vid = findMainVideo();
      if (!attachedVideo?.isConnected) {
        if (vid) attachIframeVideo(vid);
        return;
      }
      if ((attachedVideo.readyState === 0 || attachedVideo.paused) && vid && vid !== attachedVideo && !vid.paused) {
        attachIframeVideo(vid);
      }
    };
    const scheduleCheck = () => {
      if (!checkTimer) checkTimer = setTimeout(check, 500);
    };

    check();
    requestGuardStateFromTop();
    setInterval(() => {
      if (document.hidden) return;
      check();
      if (!topGuardAllowed) requestGuardStateFromTop();
    }, 2000);
    new MutationObserver(scheduleCheck).observe(document.documentElement, { childList: true, subtree: true });
    return;
  }

  // =========================================================
  // MODE 2 : PAGE PRINCIPALE (Anime-Sama, Crunchyroll, etc.)
  // =========================================================
  if (IGNORED_HOSTS.test(window.location.hostname) || NON_STREAMING_HOSTS.test(window.location.hostname)) return;

  let episodeInfo = null;
  let resumeHost = null;
  let jumpHost = null;
  let lastSavedTime = 0;
  let lastSaveTs = 0;

  // État anti-missclick (lecteur local ou verrouillage demandé par une iframe)
  let jumpGuardActive = false;
  let iframeGuardActive = false;
  let jumpOriginTime = 0;
  let jumpGuardTimer = null;
  let pendingProgress = null;
  let localStableTime = 0;
  let localIgnoreJumpUntil = 0;
  let localLastKnownDuration = 0;
  let localLastSeekTs = 0;
  let localLastAttachedSrc = '';
  let lastIframeSource = null;
  let lastIframeStableTime = 0;
  let lastIframeLastKnownDuration = 0;
  let lastIframeIgnoreUntil = 0;

  function getCanonicalVideoPageUrl() {
    try {
      const u = new URL(window.location.href);
      u.hash = '';
      u.searchParams.delete('t');
      u.searchParams.delete('time');
      u.searchParams.delete('start');
      return u.toString();
    } catch {
      return window.location.href.split('#')[0];
    }
  }

  function guessMediaType(url, title) {
    const haystack = `${url} ${title}`.toLowerCase();
    if (
      /(anime|crunchyroll|aniwatch|hianime|voiranime|anime-sama|gogoanime|9anime|wakanim|adn|animationdigitalnetwork|hidive|franime|nekosama|miruro|animepahe|aniwave|kaido|anikai|zoro|kickassanime|animesuge|allanime|audio=(?:sub|dub)|[?&]type=(?:sub|dub))/i.test(
        haystack
      )
    ) {
      return 'anime';
    }
    return 'series';
  }

  
function cleanVideoTitle(raw) {
    const hostRoot = window.location.hostname
      .replace(/^www\./i, '')
      .split('.')[0]
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    let cleaned = (raw || '')
      // Retire un préfixe action éventuel ("Read Episode 1 - ..." / "Watch S01E02 - ...")
      .replace(/^\s*(?:read|lire|watch|regarder)\s+/i, '')
      // Retire un préfixe épisode éventuel placé avant le titre ("Episode 5 - Frieren" / "S01E02 - Breaking Bad")
      .replace(/^\s*(?:S\d{1,2}\s*[-_.]?\s*E\d{1,4}|(?:episode|épisode|ep\.?)\s*[-:.#=]?\s*\d{1,4})\s*[-|–—·•:]\s*/i, '')
      // Coupe tout à partir des mentions typiques de streaming / langues (ex: "en streaming VF et VOSTFR")
      .replace(
        /\s*[-|–—·•:,]?\s*\b(?:en\s+streaming|regarder\s+en\s+streaming|voir\s+en\s+streaming|streaming\s+(?:vf|vostfr|hd|gratuit|complet)|vf\s*(?:et|\/|&|\|)\s*vostfr|vostfr\s*(?:et|\/|&|\|)\s*vf)\b.*$/i,
        ''
      )
      // Coupe le nom des plateformes connues en fin de titre
      .replace(
        /\s*[-|–—·•:]\s*(anime-sama|voiranime|hianime|aniwatch|crunchyroll|miruro|animepahe|franime|french[\s-]?stream|watch|regarder|streaming|anime|series|séries|série|serie|film|tv|viki|m6\+?|6play|tf1\+?|hulu|peacock|tubi|pluto\s*tv|bilibili|adn|hidive|max|apple\s*tv|paramount\+|canal\+|arte|france\.?tv).*$/i,
        ''
      );

    // Coupe le nom du domaine courant s'il apparaît en début ou fin de titre
    if (hostRoot && hostRoot.length >= 3) {
      cleaned = cleaned.replace(new RegExp(`\\s*[-|–—·•:]\\s*${hostRoot}.*$`, 'i'), '');
      cleaned = cleaned.replace(new RegExp(`^${hostRoot}\\s*[-|–—·•:]\\s*`, 'i'), '');
    }

    // Coupe tout ce qui suit Saison X / Episode X / S01E01 / 2nd Season / Cour 2 (si un titre précède)
    cleaned = cleaned
      .replace(/^(.{2,}?)\s*[-|–—·•:,]?\s*\bS\d{1,2}\s*[-_.]?\s*E\d{1,4}\b.*$/i, '$1')
      .replace(/^(.{2,}?)\s*[-|–—·•:,]?\s*\b(?:saison|season)\s*[-_.]?\s*\d+\b.*$/i, '$1')
      .replace(/^(.{2,}?)\s*[-|–—·•:,]?\s*\b\d+(?:st|nd|rd|th)\s+season\b.*$/i, '$1')
      .replace(/^(.{2,}?)\s*[-|–—·•:,]?\s*\b(?:cour|part|partie)\s*[-_.]?\s*\d+\b.*$/i, '$1')
      .replace(/^(.{2,}?)\s*[-|–—·•:,]?\s*\b(?:episode|épisode|ep\.?)\s*[-:.#=]?\s*\d+\b.*$/i, '$1');

    cleaned = cleaned
      .replace(/^\s*(watch|regarder|voir|stream|streaming|série|serie)\s+/i, '')
      .replace(/\(\s*(?:19|20)\d{2}\s*\)/g, '')
      .replace(/\b(vostfr|vf|french|truefrench|sub|dub|hd|4k|1080p|720p|streaming|watch|online|free|gratuit|complet|anime-sama)\b/gi, '')
      .replace(/\s{2,}/g, ' ')
      .replace(/^[-|–—·•:\s|()]+|[-|–—·•:\s|()]+$/g, '')
      .trim();

    if (!cleaned || cleaned.length < 2) return '';
    if (hostRoot && hostRoot.length >= 3 && new RegExp(`^${hostRoot}$`, 'i').test(cleaned)) return '';
    if (/^(?:accueil|home|watch|regarder|read|lire|streaming|anime|animes|animé|animés|series|séries|série|serie|film|films|movie|movies|player|lecteur|episode\s*\d+|épisode\s*\d+|ep\.?\s*\d+|saison\s*\d+|season\s*\d+|miruro|hianime|aniwatch|franime|animepahe|adn|hidive|max|viki|netflix|crunchyroll|disney\+?|prime\s*video|canal\+?|arte|france\.?tv|bilibili|hulu|peacock|tubi|pluto\s*tv)$/i.test(cleaned)) {
      return '';
    }
    return cleaned;
  }

  function pickCleanVideoTitle(candidates) {
    for (const raw of candidates) {
      if (!raw || typeof raw !== 'string') continue;
      const cleaned = cleanVideoTitle(raw);
      if (cleaned && cleaned.length >= 2) return cleaned;
    }
    return '';
  }

  function extractTitleFromPage() {
    // 1. Sélecteur dédié (ex: Anime-Sama)
    const domTitle = document.querySelector('#titreOeuvre, [id*="titreOeuvre" i]')?.textContent?.trim();
    if (domTitle && domTitle.length >= 2) {
      return cleanVideoTitle(domTitle) || domTitle;
    }

    // 2. Titre de l'onglet nettoyé
    const fromDocTitle = cleanVideoTitle(document.title);
    if (fromDocTitle && fromDocTitle.length >= 2 && !/^(accueil|home|watch|streaming)$/i.test(fromDocTitle)) {
      return fromDocTitle;
    }

    // 3. Slug d'URL (/catalogue/..., /serie/..., /series/..., /tv/..., /watch/...) — ignore les IDs purement numériques
    const slugMatch =
      window.location.pathname.match(/\/(?:catalogue|serie|series|tv|show|shows|anime)\/([^/]+)/i) ||
      window.location.pathname.match(/\/watch\/(?:[^/]+\/)?([a-z0-9]+-[a-z0-9-]+)\/?$/i);

    if (slugMatch && !/^\d+$/.test(slugMatch[1])) {
      const slugTitle = decodeURIComponent(slugMatch[1])
        .replace(/^(?:watch|regarder)-/i, '')
        .replace(/-\d{3,}$/, '') // Retire les IDs numériques en fin de slug (ex: breaking-bad-39506)
        .replace(/[-_]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());
      const cleanedSlug = cleanVideoTitle(slugTitle);
      if (cleanedSlug && cleanedSlug.length >= 2) return cleanedSlug;
    }

    // 4. Contexte série/animé mis en cache depuis la fiche précédente (ex: /watch/tv/1399/1/2)
    const cachedSeries = getCachedSeriesContext();
    if (cachedSeries?.title) return cachedSeries.title;

    return '';
  }

  function detectSeasonFromDOM() {
    for (const sel of document.querySelectorAll('select')) {
      const text = (sel.options?.[sel.selectedIndex]?.text || '').trim();
      const m = text.match(/^(?:saison|season|s\.?)\s*[-:.#]?\s*(\d{1,2})\b/i);
      if (m) return Number(m[1]);
    }
    for (const el of document.querySelectorAll('[class*="active" i][data-season], [aria-selected="true"][data-season], [aria-current="true"][data-season]')) {
      const s = Number(el.getAttribute('data-season'));
      if (Number.isInteger(s) && s >= 1 && s <= 99) return s;
    }
    for (const el of document.querySelectorAll('h1, h2, h3, h4, button, [class*="season" i], [class*="saison" i]')) {
      if (el.children.length > 0) continue;
      const text = (el.textContent || '').trim();
      if (text.length === 0 || text.length > 25) continue;
      const m = text.match(/^(?:saison|season)\s*[-:.#]?\s*(\d{1,2})\b/i);
      if (m) return Number(m[1]);
    }
    return null;
  }

  let lastClickedEpisode = null;
  let lastClickedUrl = window.location.href;

  function extractEpisodeNumberFromText(raw) {
    const text = (raw || '').replace(/\s+/g, ' ').trim();
    if (!text || text.length > 45) return null;
    const m = text.match(/^(?:[▶►•|·\s]*)(?:episode|épisode|ep\.?)\s*[-:.#]?\s*(\d{1,4})\b/i);
    return m ? Number(m[1]) : null;
  }

  function detectEpisodeFromDOM() {
    // 1. Menu déroulant <select> (ex: Anime-Sama)
    for (const sel of document.querySelectorAll('select')) {
      const num = extractEpisodeNumberFromText(sel.options?.[sel.selectedIndex]?.text);
      if (num) return num;
    }

    // 2. Dernier épisode cliqué par l'utilisateur sur cette page
    if (lastClickedEpisode && lastClickedUrl === window.location.href) {
      return lastClickedEpisode;
    }

    // 3. Bouton/ligne marqué comme actif dans le DOM (ex: Episode 8 ou data-number="8")
    const activeSelectors = [
      '[class*="active" i]',
      '[class*="current" i]',
      '[class*="playing" i]',
      '[class*="selected" i]',
      '[aria-current="true"]',
    ].join(', ');

    for (const el of document.querySelectorAll(activeSelectors)) {
      const attrRaw = el.getAttribute('data-number') || el.getAttribute('data-episode') || el.getAttribute('data-ep');
      if (attrRaw && /^\d{1,4}$/.test(attrRaw.trim())) {
        const attrNum = Number(attrRaw.trim());
        if (attrNum >= 1 && attrNum <= 2500) return attrNum;
      }
      const num = extractEpisodeNumberFromText(el.textContent);
      if (num) return num;
    }

    // 4. Fallback uniquement sur les titres (h1-h4), jamais sur les listes de boutons
    for (const el of document.querySelectorAll('h1, h2, h3, h4')) {
      if (el.children.length > 0) continue;
      const num = extractEpisodeNumberFromText(el.textContent);
      if (num) return num;
    }

    return null;
  }

  // =========================================================
  // EXTRACTEURS DÉDIÉS : NETFLIX, CRUNCHYROLL, DISNEY+, PRIME VIDEO
  // =========================================================

  function parseSeasonEpisodeText(text) {
    const clean = (text || '').replace(/\s+/g, ' ').trim();
    if (!clean) return { season: null, episode: null };

    // Formats: S1:E5, S01 E12, S2·Ép.3, S1 - E4
    let m = clean.match(/\bS(?:aison|eason|taffel|tagione|erie)?\s*\.?\s*(\d{1,2})\s*[:\-·•,/|]?\s*(?:E(?:p(?:isode|isodio)?)?|Ép(?:isode)?|Folge)\.?\s*(\d{1,4})\b/i);
    if (m) return { season: Number(m[1]), episode: Number(m[2]) };

    // Formats: Partie 2 : Ép. 4 / Part 2 Ep. 4 / Volume 1 Ep 3
    m = clean.match(/\b(?:partie|part|p\.?|t\.?|temporada)\s*(\d{1,2})\s*[:\-·•,/|]?\s*(?:e(?:p(?:isode|isodio)?)?|ép(?:isode)?|folge)\.?\s*(\d{1,4})\b/i);
    if (m) return { season: Number(m[1]), episode: Number(m[2]) };

    // Standalone Episode: Ép. 5, Ep 12, Episode 4, E5
    m = clean.match(/\b(?:épisode|episode|episodio|folge|ép\.?|ep\.?)\s*[:#.\-]?\s*(\d{1,4})\b/i);
    if (m) {
      const s = clean.match(/\b(?:saison|season|partie|part|temporada|staffel|stagione|cour)\s*[:#.\-]?\s*(\d{1,2})\b/i);
      const ordS = !s ? clean.match(/\b(\d{1,2})(?:st|nd|rd|th)\s+season\b/i) : null;
      return { season: s ? Number(s[1]) : (ordS ? Number(ordS[1]) : null), episode: Number(m[1]) };
    }

    m = clean.match(/(?:^|\s)E(\d{1,4})(?:\b|[:\-·])/i);
    if (m) return { season: null, episode: Number(m[1]) };

    return { season: null, episode: null };
  }

  function getMediaSessionInfo() {
    try {
      const md = navigator.mediaSession?.metadata;
      if (!md) return { title: '', artist: '', album: '', coverUrl: null };
      let coverUrl = null;
      if (Array.isArray(md.artwork) && md.artwork.length > 0) {
        const last = md.artwork[md.artwork.length - 1];
        if (last?.src && /^https?:\/\//i.test(last.src)) coverUrl = last.src;
      }
      return {
        title: String(md.title || '').trim(),
        artist: String(md.artist || '').trim(),
        album: String(md.album || '').trim(),
        coverUrl,
      };
    } catch {
      return { title: '', artist: '', album: '', coverUrl: null };
    }
  }

  function findLdJsonEpisode() {
    for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
      let parsed;
      try {
        parsed = JSON.parse(script.textContent || '');
      } catch {
        continue;
      }
      const stack = [parsed];
      let visited = 0;
      while (stack.length && visited++ < 200) {
        const node = stack.pop();
        if (!node || typeof node !== 'object') continue;
        if (Array.isArray(node)) {
          stack.push(...node);
          continue;
        }
        const types = Array.isArray(node['@type']) ? node['@type'] : [node['@type']];
        if (types.some((t) => /^(?:tvepisode|episode)$/i.test(String(t || '')))) return node;
        if (node['@graph']) stack.push(node['@graph']);
        if (node.mainEntity) stack.push(node.mainEntity);
      }
    }
    return null;
  }

  function findEmbeddedEpisodeMeta() {
    try {
      const script = document.getElementById('__NEXT_DATA__');
      if (!script) return null;
      const raw = script.textContent || '';
      if (!raw || raw.length > 500000) return null;
      const root = JSON.parse(raw);
      const stack = [root];
      let visited = 0;
      let showTitle = '';
      let season = null;
      let episode = null;
      while (stack.length && visited++ < 400) {
        const node = stack.pop();
        if (!node || typeof node !== 'object') continue;
        if (Array.isArray(node)) {
          for (let i = 0; i < node.length && i < 20; i++) stack.push(node[i]);
          continue;
        }
        if (!season && Number.isInteger(Number(node.seasonNumber)) && Number(node.seasonNumber) >= 1 && Number(node.seasonNumber) <= 99) {
          season = Number(node.seasonNumber);
        }
        if (!episode && Number.isInteger(Number(node.episodeNumber)) && Number(node.episodeNumber) >= 1 && Number(node.episodeNumber) <= 2500) {
          episode = Number(node.episodeNumber);
        }
        if (!showTitle && typeof node.showTitle === 'string' && node.showTitle.trim().length >= 2) {
          showTitle = node.showTitle.trim();
        }
        if (!showTitle && node.partOfSeries && typeof node.partOfSeries.name === 'string') {
          showTitle = node.partOfSeries.name.trim();
        }
        if (showTitle && season && episode) break;
        const keys = Object.keys(node);
        for (let i = 0; i < keys.length && i < 25; i++) {
          const val = node[keys[i]];
          if (val && typeof val === 'object') stack.push(val);
        }
      }
      if (!showTitle && !episode) return null;
      return { showTitle, season, episode };
    } catch {
      return null;
    }
  }

  function detectMajorPlatformEpisode() {
    const host = window.location.hostname.toLowerCase();
    const path = window.location.pathname;
    const ms = getMediaSessionInfo();
    const ldEp = findLdJsonEpisode();
    const ldShowTitle = String(ldEp?.partOfSeries?.name || '').trim();
    const ldSeason = Number(ldEp?.partOfSeason?.seasonNumber) || null;
    const ldEpisode = Number(ldEp?.episodeNumber) || null;

    // 1. NETFLIX (/watch/<id>)
    if (host.includes('netflix.com')) {
      if (!/\/watch\/\d+/i.test(path)) return null;

      const titleContainer = document.querySelector('[data-uia="video-title"]');
      let showTitle = '';
      let metaText = '';

      if (titleContainer) {
        const heading = titleContainer.querySelector('h4, h3, h2, h1');
        if (heading) showTitle = (heading.textContent || '').trim();
        const spans = Array.from(titleContainer.querySelectorAll('span'))
          .map((el) => (el.textContent || '').trim())
          .filter(Boolean);
        metaText = spans.join(' ');
        if (!showTitle && spans.length > 0 && !parseSeasonEpisodeText(spans[0]).episode) {
          showTitle = spans[0];
        }
      }

      if (!metaText) {
        const fallbackMeta = document.querySelector('.ellipsize-text, .video-title');
        if (fallbackMeta) metaText = (fallbackMeta.textContent || '').trim();
      }
      if (!showTitle) showTitle = ms.artist || ms.album || ms.title || ldShowTitle;

      const parsed = parseSeasonEpisodeText(`${metaText} ${ms.title} ${document.title}`);
      if (!showTitle) {
        showTitle = (document.title || '').replace(/\s*[-|–—]\s*netflix.*$/i, '').trim();
        if (/^netflix$/i.test(showTitle)) showTitle = '';
      }
      showTitle = cleanVideoTitle(showTitle);

      if (showTitle && (parsed.episode || ldEpisode)) {
        return {
          title: showTitle,
          season: parsed.season || ldSeason || 1,
          episode: parsed.episode || ldEpisode,
          type: 'series',
        };
      }
      // Détection Film Netflix (durée >= 45 min sans numéro d'épisode)
      const nfVid = findMainVideo();
      if (showTitle && nfVid && nfVid.duration >= 2700) {
        return {
          title: showTitle,
          season: null,
          episode: 1,
          type: 'movie',
          coverUrl: ms.coverUrl || document.querySelector('meta[property="og:image"]')?.content || null,
        };
      }
      return null;
    }

    // 2. CRUNCHYROLL (/watch/<id>/<slug>)
    if (host.includes('crunchyroll.com')) {
      if (!/\/watch\/[^/]+/i.test(path)) return null;

      const showLink = document.querySelector(
        '[data-t="show-title-link"], .show-title-link, a[href*="/series/"] h4, a[href*="/series/"]'
      );
      const epHeading = document.querySelector(
        '[data-t="episode-title"], .current-media-header h1, h1.title, h1'
      );
      const seasonHeading = document.querySelector(
        '[data-t="season-title"], .season-info, [class*="season" i]'
      );

      let showTitle = (showLink?.textContent || '').trim() || ldShowTitle || ms.artist || ms.album;
      const epText = (epHeading?.textContent || '').trim();
      const seasonText = (seasonHeading?.textContent || '').trim();
      const parsed = parseSeasonEpisodeText(`${seasonText} ${epText} ${ms.title} ${document.title}`);

      if (!showTitle) {
        showTitle = (document.title || '')
          .replace(/\s*[-|–—]\s*(?:watch on )?crunchyroll.*$/i, '')
          .replace(/\s*[-|–—]\s*regarder sur crunchyroll.*$/i, '')
          .trim();
      }
      showTitle = cleanVideoTitle(showTitle);

      if (showTitle && (parsed.episode || ldEpisode)) {
        return {
          title: showTitle,
          season: parsed.season || ldSeason || 1,
          episode: parsed.episode || ldEpisode,
          type: 'anime',
        };
      }
      return null;
    }

    // 3. DISNEY+ (/play/<id> ou /video/<id>)
    if (host.includes('disneyplus.com')) {
      if (!/\/(?:play|video)\//i.test(path)) return null;

      const titleEl = document.querySelector(
        '.title-field, [data-testid="title"], .controls-header .title, h1'
      );
      const subEl = document.querySelector(
        '.subtitle-field, [data-testid="subtitle"], .controls-header .subtitle, h2'
      );

      let showTitle = (titleEl?.textContent || '').trim() || ms.artist || ms.album || ldShowTitle;
      const subText = (subEl?.textContent || '').trim();
      const parsed = parseSeasonEpisodeText(`${subText} ${ms.title} ${document.title}`);

      if (!showTitle) {
        showTitle = (document.title || '')
          .replace(/\s*[-|–—]\s*disney\+.*$/i, '')
          .replace(/^watch\s+/i, '')
          .trim();
      }
      showTitle = cleanVideoTitle(showTitle);

      if (showTitle && (parsed.episode || ldEpisode)) {
        return {
          title: showTitle,
          season: parsed.season || ldSeason || 1,
          episode: parsed.episode || ldEpisode,
          type: 'series',
        };
      }
      const dpVid = findMainVideo();
      if (showTitle && dpVid && dpVid.duration >= 2700) {
        return {
          title: showTitle,
          season: null,
          episode: 1,
          type: 'movie',
          coverUrl: ms.coverUrl || document.querySelector('meta[property="og:image"]')?.content || null,
        };
      }
      return null;
    }

    // 4. PRIME VIDEO (primevideo.com ou amazon.*/gp/video|detail)
    if (
      host.includes('primevideo.com') ||
      (/(?:^|\.)amazon\./i.test(host) && /\/(?:gp\/video|detail|watch)/i.test(path))
    ) {
      const titleEl = document.querySelector(
        '.atvwebplayersdk-title-text, [data-automation-id="title"], h1[data-automation-id="title"]'
      );
      const subEl = document.querySelector(
        '.atvwebplayersdk-subtitle-text, [data-automation-id="subtitle"]'
      );

      let showTitle = (titleEl?.textContent || '').trim() || ms.artist || ms.album || ldShowTitle;
      const subText = (subEl?.textContent || '').trim();
      if (!subText && !titleEl && !ms.title && !ldEpisode) return null;

      const parsed = parseSeasonEpisodeText(`${subText} ${showTitle} ${ms.title} ${document.title}`);
      if (!showTitle) {
        showTitle = (document.title || '')
          .replace(/\s*[-|–—]\s*(?:prime video|amazon).*$/i, '')
          .replace(/^(?:watch|regarder)\s+/i, '')
          .trim();
      }
      showTitle = cleanVideoTitle(showTitle);

      if (showTitle && (parsed.episode || ldEpisode)) {
        return {
          title: showTitle,
          season: parsed.season || ldSeason || 1,
          episode: parsed.episode || ldEpisode,
          type: 'series',
        };
      }
      const pvVid = findMainVideo();
      if (showTitle && pvVid && pvVid.duration >= 2700) {
        return {
          title: showTitle,
          season: null,
          episode: 1,
          type: 'movie',
          coverUrl: ms.coverUrl || document.querySelector('meta[property="og:image"]')?.content || null,
        };
      }
      return null;
    }

    // 4b. ADN (Animation Digital Network)
    if (host.includes('animationdigitalnetwork.')) {
      if (!/\/video\//i.test(path)) return null;
      const domTitle = (document.querySelector('h1, [class*="title" i] a, [class*="show" i]')?.textContent || '').trim();
      const showTitle = pickCleanVideoTitle([
        ldShowTitle,
        ms.artist,
        ms.album,
        domTitle,
        (document.title || '').replace(/\s*[-|–—]\s*adn.*$/i, ''),
      ]);
      const parsed = parseSeasonEpisodeText(`${ldEp?.name || ''} ${ms.title} ${document.title} ${path}`);
      if (showTitle && (parsed.episode || ldEpisode)) {
        return { title: showTitle, season: parsed.season || ldSeason || 1, episode: parsed.episode || ldEpisode, type: 'anime' };
      }
      const adnVid = findMainVideo();
      if (showTitle && adnVid && adnVid.duration >= 2700) {
        return { title: showTitle, season: null, episode: 1, type: 'movie', coverUrl: ms.coverUrl || null };
      }
      return null;
    }

    // 4c. HIDIVE
    if (host.includes('hidive.com')) {
      if (!/\/(?:video|watch|stream)\//i.test(path)) return null;
      const domTitle = (document.querySelector('h1, [class*="series-title" i]')?.textContent || '').trim();
      const showTitle = pickCleanVideoTitle([
        ldShowTitle,
        ms.artist,
        ms.album,
        domTitle,
        (document.title || '').replace(/\s*[-|–—]\s*hidive.*$/i, ''),
      ]);
      const parsed = parseSeasonEpisodeText(`${ms.title} ${document.title} ${path}`);
      if (showTitle && (parsed.episode || ldEpisode)) {
        return { title: showTitle, season: parsed.season || ldSeason || 1, episode: parsed.episode || ldEpisode, type: 'anime' };
      }
      return null;
    }

    // 4d. Max / HBO Max
    if (/(?:^|\.)(?:max\.com|hbomax\.com)$/i.test(host)) {
      if (!/\/(?:video\/watch|episode|feature)\//i.test(path)) return null;
      const titleEl = document.querySelector('[data-testid*="player-title" i], [data-testid*="title" i], h1');
      const showTitle = pickCleanVideoTitle([
        ldShowTitle,
        ms.artist,
        ms.album,
        (titleEl?.textContent || '').trim(),
        (document.title || '').replace(/\s*[-|–—]\s*(?:hbo\s*)?max.*$/i, ''),
      ]);
      const parsed = parseSeasonEpisodeText(`${ms.title} ${document.title}`);
      if (showTitle && (parsed.episode || ldEpisode)) {
        return { title: showTitle, season: parsed.season || ldSeason || 1, episode: parsed.episode || ldEpisode, type: 'series' };
      }
      const maxVid = findMainVideo();
      if (showTitle && maxVid && maxVid.duration >= 2700) {
        return { title: showTitle, season: null, episode: 1, type: 'movie', coverUrl: ms.coverUrl || null };
      }
      return null;
    }

    // 4e. Apple TV+
    if (/(?:^|\.)tv\.apple\.com$/i.test(host)) {
      if (!/\/(?:episode|movie)\//i.test(path)) return null;
      const vid = findMainVideo();
      if (!vid && !ms.title) return null;
      const showTitle = pickCleanVideoTitle([
        ldShowTitle,
        ms.artist,
        ms.album,
        (document.querySelector('h1')?.textContent || '').trim(),
        (document.title || '').replace(/\s*[-|–—]\s*apple\s*tv.*$/i, ''),
      ]);
      const parsed = parseSeasonEpisodeText(`${ms.title} ${document.title}`);
      if (/\/episode\//i.test(path) && showTitle && (parsed.episode || ldEpisode)) {
        return { title: showTitle, season: parsed.season || ldSeason || 1, episode: parsed.episode || ldEpisode, type: 'series' };
      }
      if (/\/movie\//i.test(path) && showTitle && vid && vid.duration >= 2700) {
        return { title: showTitle, season: null, episode: 1, type: 'movie', coverUrl: ms.coverUrl || null };
      }
      return null;
    }

    // 4f. Paramount+
    if (host.includes('paramountplus.com')) {
      if (!/\/shows\/[^/]+\/video\/|\/movies\/video\//i.test(path)) return null;
      const slugM = path.match(/\/shows\/([^/]+)\/video\//i);
      const slugTitle = slugM ? decodeURIComponent(slugM[1]).replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : '';
      const showTitle = pickCleanVideoTitle([
        ldShowTitle,
        ms.artist,
        ms.album,
        (document.querySelector('h1')?.textContent || '').trim(),
        slugTitle,
        (document.title || '').replace(/\s*[-|–—]\s*paramount\+.*$/i, ''),
      ]);
      const parsed = parseSeasonEpisodeText(`${ms.title} ${document.title} ${path}`);
      if (showTitle && (parsed.episode || ldEpisode)) {
        return { title: showTitle, season: parsed.season || ldSeason || 1, episode: parsed.episode || ldEpisode, type: 'series' };
      }
      const pVid = findMainVideo();
      if (showTitle && pVid && pVid.duration >= 2700) {
        return { title: showTitle, season: null, episode: 1, type: 'movie', coverUrl: ms.coverUrl || null };
      }
      return null;
    }

    // 4g. Canal+ (jamais /live/)
    if (host.includes('canalplus.com')) {
      if (!/\/h\//i.test(path) || /\/live\//i.test(path)) return null;
      const vid = findMainVideo();
      if (!vid || (Number(vid.duration) > 0 && Number(vid.duration) < 600)) return null;
      const showTitle = pickCleanVideoTitle([
        ldShowTitle,
        ms.artist,
        ms.album,
        (document.querySelector('h1')?.textContent || '').trim(),
        (document.title || '').replace(/\s*[-|–—]\s*canal\+.*$/i, ''),
      ]);
      const parsed = parseSeasonEpisodeText(`${ms.title} ${document.title}`);
      if (showTitle && (parsed.episode || ldEpisode)) {
        return { title: showTitle, season: parsed.season || ldSeason || 1, episode: parsed.episode || ldEpisode, type: 'series' };
      }
      if (showTitle && vid.duration >= 2700) {
        return { title: showTitle, season: null, episode: 1, type: 'movie', coverUrl: ms.coverUrl || null };
      }
      return null;
    }

    // 4h. ARTE
    if (host.includes('arte.tv')) {
      if (!/\/videos\//i.test(path)) return null;
      const vid = findMainVideo();
      if (!vid || (Number(vid.duration) > 0 && Number(vid.duration) < 600)) return null;
      const rawT = (document.querySelector('h1')?.textContent || '').trim() || document.querySelector('meta[property="og:title"]')?.getAttribute('content') || ms.title || '';
      const showTitle = pickCleanVideoTitle([
        rawT.replace(/\s*[-|–—]\s*arte.*$/i, ''),
        ms.artist,
        ms.album,
        (document.title || '').replace(/\s*[-|–—]\s*arte.*$/i, ''),
      ]);
      const parsed = parseSeasonEpisodeText(`${rawT} ${ms.title}`);
      let ep = parsed.episode;
      if (!ep) {
        const arteM = path.match(/\/\d+-(\d{3})-[A-Z]/);
        if (arteM && Number(arteM[1]) > 0) ep = Number(arteM[1]);
      }
      if (showTitle && ep) {
        return { title: showTitle, season: parsed.season || 1, episode: ep, type: 'series' };
      }
      if (showTitle && vid.duration >= 2700) {
        return { title: showTitle, season: null, episode: 1, type: 'movie', coverUrl: ms.coverUrl || null };
      }
      return null;
    }

    // 4i. France.tv (jamais /france-info/)
    if (host.includes('france.tv')) {
      if (!/\.html$/i.test(path) || /\/france-info\//i.test(path)) return null;
      const vid = findMainVideo();
      if (!vid || (Number(vid.duration) > 0 && Number(vid.duration) < 600)) return null;
      const showTitle = pickCleanVideoTitle([
        ldShowTitle,
        ms.artist,
        ms.album,
        (document.querySelector('h1')?.textContent || '').trim(),
        (document.title || '').replace(/\s*[-|–—]\s*france\.?tv.*$/i, ''),
      ]);
      const parsed = parseSeasonEpisodeText(`${ms.title} ${document.title}`);
      if (showTitle && (parsed.episode || ldEpisode)) {
        return { title: showTitle, season: parsed.season || ldSeason || 1, episode: parsed.episode || ldEpisode, type: 'series' };
      }
      if (showTitle && vid.duration >= 2700) {
        return { title: showTitle, season: null, episode: 1, type: 'movie', coverUrl: ms.coverUrl || null };
      }
      return null;
    }

    // 4j. Stremio Web (strictement #/player/, jamais #/details/)
    if (host.includes('stremio.com')) {
      const hash = window.location.hash || '';
      if (!/^#\/player\//i.test(hash)) return null;
      const hm = hash.match(/(?:tt\d+|tmdb:\d+):(\d{1,2}):(\d{1,4})/i);
      const showTitle = pickCleanVideoTitle([
        ms.album,
        ms.artist,
        ms.title,
        (document.querySelector('[class*="title" i]')?.textContent || '').trim(),
      ]);
      if (showTitle && hm) {
        return { title: showTitle, season: Number(hm[1]), episode: Number(hm[2]), type: 'series', coverUrl: ms.coverUrl || null };
      }
      const sVid = findMainVideo();
      if (showTitle && sVid && sVid.duration >= 2700) {
        return { title: showTitle, season: null, episode: 1, type: 'movie', coverUrl: ms.coverUrl || null };
      }
      return null;
    }

    // 4k. Plex Web & Jellyfin (strictement lecture active >= 10 min)
    if (host.includes('plex.tv') || (/\/web\/index\.html/i.test(path) && (/^#!\/video/i.test(window.location.hash) || document.querySelector('.videoOsdBottom, .htmlvideoplayer')))) {
      const vid = findMainVideo();
      if (!vid || (Number(vid.duration) > 0 && Number(vid.duration) < 600)) return null;
      const domTitle = (document.querySelector('[data-testid="metadataTitleLink"], .videoOsdTitle, .pageTitle')?.textContent || '').trim();
      const showTitle = pickCleanVideoTitle([ms.album, ms.artist, domTitle, ms.title]);
      const parsed = parseSeasonEpisodeText(`${ms.title} ${domTitle} ${document.title}`);
      if (showTitle && parsed.episode) {
        return { title: showTitle, season: parsed.season || 1, episode: parsed.episode, type: guessMediaType(window.location.href, `${showTitle} ${ms.title}`), coverUrl: ms.coverUrl || null };
      }
      if (showTitle && vid.duration >= 2700) {
        return { title: showTitle, season: null, episode: 1, type: 'movie', coverUrl: ms.coverUrl || null };
      }
      return null;
    }

    // 4l. HiAnime / AniWatch / Kaido / Zoro / AniKai (jamais l'ID DB 6 chiffres de ?ep=)
    if (/(?:^|\.)(hianime|aniwatch|kaido|zoro|anikai)\./i.test(host)) {
      if (!/\/watch\//i.test(path)) return null;
      const domTitle = (document.querySelector('.film-name a, .anisc-detail .film-name, h2.film-name')?.textContent || '').trim();
      const slugM = path.match(/\/watch\/([^/]+)/i);
      const slugTitle = slugM ? decodeURIComponent(slugM[1]).replace(/-\d{3,}$/, '').replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : '';
      const showTitle = pickCleanVideoTitle([domTitle, slugTitle, document.title]);
      const activeEpEl = document.querySelector('.ep-item.active[data-number], a.ssl-item.active[data-number], [data-number].active');
      const epAttr = Number(activeEpEl?.getAttribute('data-number') || 0);
      const ep = epAttr >= 1 && epAttr <= 2500 ? epAttr : (parseSeasonEpisodeText(document.title).episode || detectEpisodeFromDOM());
      if (showTitle && ep) {
        return { title: showTitle, season: parseSeasonEpisodeText(`${showTitle} ${domTitle} ${document.title}`).season || null, episode: ep, type: 'anime' };
      }
      return null;
    }

    // 4m. AnimePahe (/play/<session>/<ep-session>)
    if (/(?:^|\.)animepahe\./i.test(host)) {
      if (!/\/play\//i.test(path)) return null;
      const domTitle = (document.querySelector('.anime-title a, .theatre-info h1 a')?.textContent || '').trim();
      const showTitle = pickCleanVideoTitle([
        domTitle,
        (document.title || '').replace(/\s*::\s*animepahe.*$/i, ''),
      ]);
      const menuText = (document.querySelector('#episodeMenu, .episode-menu .active')?.textContent || '').trim();
      const ep = parseSeasonEpisodeText(`${menuText} ${document.title}`).episode || detectEpisodeFromDOM();
      if (showTitle && ep) {
        return { title: showTitle, season: null, episode: ep, type: 'anime' };
      }
      return null;
    }

    // 4n. Miruro & FrAnime
    if (/(?:^|\.)(miruro|franime)\./i.test(host)) {
      if (!/\/(?:watch|anime)(?:\/|$)/i.test(path)) return null;
      const slugM = path.match(/\/watch\/[^/]+\/([^/?#]+)/i);
      const slugTitle = slugM
        ? decodeURIComponent(slugM[1]).replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
        : '';
      const showTitle = pickCleanVideoTitle([
        document.title,
        document.querySelector('a[href*="/info"], [class*="anime-title" i]')?.textContent,
        document.querySelector('main h1, main h2')?.textContent,
        getCachedSeriesContext()?.title,
        document.querySelector('h1, h2')?.textContent,
        slugTitle,
      ]);
      const sp = new URLSearchParams(window.location.search);
      const qpEp = Number(sp.get('ep') || sp.get('episode') || 0);
      const pathEpM = path.match(/\/watch\/\d+(?:\/[^/]+)?\/(\d{1,4})\/?$/i) || path.match(/\/episode[-_](\d{1,4})/i);
      const pathEp = pathEpM ? Number(pathEpM[1]) : 0;
      const ep =
        (qpEp >= 1 && qpEp <= 2500 ? qpEp : null) ||
        (pathEp >= 1 && pathEp <= 2500 ? pathEp : null) ||
        parseSeasonEpisodeText(document.title).episode ||
        detectEpisodeFromDOM();
      if (showTitle && ep) {
        return {
          title: showTitle,
          season: parseSeasonEpisodeText(document.title).season || detectSeasonFromDOM() || null,
          episode: ep,
          type: 'anime',
        };
      }
      return null;
    }

    // 4o. Rakuten Viki (/videos/<id>v-...)
    if (host.includes('viki.com')) {
      if (!/^\/videos\/\d+v/i.test(path)) return null;
      const domTitle = (document.querySelector('h1, [class*="container-title" i]')?.textContent || '').trim();
      const showTitle = pickCleanVideoTitle([
        ldShowTitle,
        ms.artist,
        ms.album,
        domTitle,
        (document.title || '').replace(/\s*[-|–—]\s*(?:rakuten\s*)?viki.*$/i, ''),
      ]);
      const parsed = parseSeasonEpisodeText(`${ms.title} ${document.title}`);
      if (showTitle && (parsed.episode || ldEpisode)) {
        return { title: showTitle, season: parsed.season || ldSeason || 1, episode: parsed.episode || ldEpisode, type: 'series', coverUrl: ms.coverUrl || null };
      }
      const vVid = findMainVideo();
      if (showTitle && vVid && vVid.duration >= 2700) {
        return { title: showTitle, season: null, episode: 1, type: 'movie', coverUrl: ms.coverUrl || null };
      }
      return null;
    }

    // 4p. M6+ / 6play & TF1+ (jamais /jt, /info, /news, /direct, /live)
    if (/(?:^|\.)(?:m6\.fr|6play\.fr|tf1\.fr)$/i.test(host)) {
      if (/\/(?:jt|info|news|direct|live)(?:\/|$)/i.test(path)) return null;
      const vid = findMainVideo();
      if (!vid || (Number(vid.duration) > 0 && Number(vid.duration) < 600)) return null;
      const nextMeta = findEmbeddedEpisodeMeta();
      const showTitle = pickCleanVideoTitle([
        ldShowTitle,
        nextMeta?.showTitle,
        ms.artist,
        ms.album,
        document.querySelector('h1')?.textContent,
        (document.title || '').replace(/\s*[-|–—]\s*(?:m6\+?|6play|tf1\+?)\s*$/i, ''),
      ]);
      const parsed = parseSeasonEpisodeText(`${ms.title} ${document.title} ${path}`);
      if (showTitle && (parsed.episode || ldEpisode || nextMeta?.episode)) {
        return { title: showTitle, season: parsed.season || ldSeason || nextMeta?.season || 1, episode: parsed.episode || ldEpisode || nextMeta?.episode, type: 'series', coverUrl: ms.coverUrl || null };
      }
      if (showTitle && vid.duration >= 2700) {
        return { title: showTitle, season: null, episode: 1, type: 'movie', coverUrl: ms.coverUrl || null };
      }
      return null;
    }

    // 4q. Hulu, Peacock, Tubi & Pluto TV
    if (/(?:^|\.)(?:hulu\.com|peacocktv\.com|tubitv\.com|pluto\.tv)$/i.test(host)) {
      if (!/\/(?:watch|movies|tv-shows|on-demand)\//i.test(path)) return null;
      const vid = findMainVideo();
      if (!vid || (Number(vid.duration) > 0 && Number(vid.duration) < 600)) return null;
      const nextMeta = findEmbeddedEpisodeMeta();
      const showTitle = pickCleanVideoTitle([
        ldShowTitle,
        nextMeta?.showTitle,
        ms.artist,
        ms.album,
        document.querySelector('h1')?.textContent,
        document.title,
      ]);
      const parsed = parseSeasonEpisodeText(`${ms.title} ${document.title} ${path}`);
      if (showTitle && (parsed.episode || ldEpisode || nextMeta?.episode)) {
        return { title: showTitle, season: parsed.season || ldSeason || nextMeta?.season || 1, episode: parsed.episode || ldEpisode || nextMeta?.episode, type: 'series', coverUrl: ms.coverUrl || null };
      }
      if (showTitle && vid.duration >= 2700) {
        return { title: showTitle, season: null, episode: 1, type: 'movie', coverUrl: ms.coverUrl || null };
      }
      return null;
    }

    // 4r. Bilibili International (strictement /play/<id>, jamais UGC /video/)
    if (/(?:^|\.)bilibili\.tv$/i.test(host)) {
      if (!/\/play\/\d+/i.test(path)) return null;
      const showTitle = pickCleanVideoTitle([
        document.querySelector('h1, [class*="title" i]')?.textContent,
        ms.artist,
        ms.album,
        document.title,
      ]);
      const ep = parseSeasonEpisodeText(`${ms.title} ${document.title}`).episode || detectEpisodeFromDOM();
      if (showTitle && ep) {
        return { title: showTitle, season: parseSeasonEpisodeText(document.title).season || null, episode: ep, type: 'anime', coverUrl: ms.coverUrl || null };
      }
      return null;
    }

    // 4s. WCO (wcostream / wcofun / wco.tv)
    if (/(?:^|\.)(wcostream|wcofun|wco|wcoanimedub|wcoanimesub)\./i.test(host)) {
      const hasEpSignal = parseSeasonEpisodeText(`${document.title} ${path}`).episode;
      if (!hasEpSignal || !hasPlayerElementOnPage()) return null;
      const showTitle = pickCleanVideoTitle([
        document.querySelector('h1')?.textContent,
        document.title,
      ]);
      const parsed = parseSeasonEpisodeText(`${document.title} ${path}`);
      if (showTitle && parsed.episode) {
        return { title: showTitle, season: parsed.season || null, episode: parsed.episode, type: 'anime' };
      }
      return null;
    }

    // 4t. KickAssAnime & AllAnime
    if (/(?:^|\.)(kickassanime|allanime)\./i.test(host)) {
      if (!/\/(?:watch|bangumi|anime)\//i.test(path)) return null;
      const showTitle = pickCleanVideoTitle([
        document.querySelector('h1, [class*="title" i]')?.textContent,
        ms.artist,
        ms.album,
        document.title,
      ]);
      const parsed = parseSeasonEpisodeText(`${document.title} ${path} ${window.location.search}`);
      const ep = parsed.episode || detectEpisodeFromDOM();
      if (showTitle && ep) {
        return { title: showTitle, season: parsed.season || null, episode: ep, type: 'anime' };
      }
      return null;
    }

    // 4u. Molotov.tv (uniquement VOD/replay >= 10 min, jamais live/direct)
    if (host.includes('molotov.tv')) {
      if (/\/(?:live|direct|channels)(?:\/|$)/i.test(path)) return null;
      const vid = findMainVideo();
      if (!vid || (Number(vid.duration) > 0 && Number(vid.duration) < 600)) return null;
      const showTitle = pickCleanVideoTitle([
        ldShowTitle,
        ms.artist,
        ms.album,
        document.querySelector('h1')?.textContent,
        document.title,
      ]);
      const parsed = parseSeasonEpisodeText(`${ms.title} ${document.title}`);
      if (showTitle && (parsed.episode || ldEpisode)) {
        return { title: showTitle, season: parsed.season || ldSeason || 1, episode: parsed.episode || ldEpisode, type: 'series', coverUrl: ms.coverUrl || null };
      }
      if (showTitle && vid.duration >= 2700) {
        return { title: showTitle, season: null, episode: 1, type: 'movie', coverUrl: ms.coverUrl || null };
      }
      return null;
    }

    // 5. YOUTUBE (opt-in uniquement : Playlists ou vidéos longues >= 15 min, jamais Shorts)
    if (host.includes('youtube.com') || host.includes('youtu.be')) {
      if (!youtubeTrackingEnabled) return null;
      if (!/^\/watch$/i.test(path)) return null;

      const params = new URLSearchParams(window.location.search);
      const vidId = params.get('v');
      if (!vidId) return null;

      const listId = params.get('list');
      const isValidPlaylist = Boolean(listId && !/^(RD|LL|LM)/i.test(listId));
      const thumbUrl = `https://i.ytimg.com/vi/${encodeURIComponent(vidId)}/hqdefault.jpg`;

      const videoHeading = document.querySelector(
        'ytd-watch-metadata h1 yt-formatted-string, h1.ytd-watch-metadata, #title h1'
      );
      const cleanYtTitle = (videoHeading?.textContent || document.title || '')
        .replace(/^\(\d+\)\s*/, '')
        .replace(/\s*-\s*YouTube$/i, '')
        .trim();

      if (isValidPlaylist) {
        const plTitleEl = document.querySelector(
          'ytd-playlist-panel-renderer .title a, ytd-playlist-panel-renderer h3.title, #playlist h3 a'
        );
        const plTitle = (plTitleEl?.textContent || '').trim() || cleanYtTitle;
        let idx = Number(params.get('index')) || 0;
        if (!idx) {
          const idxTxt = (document.querySelector('ytd-playlist-panel-renderer .index-message')?.textContent || '').trim();
          const m = idxTxt.match(/^(\d+)\s*\//);
          if (m) idx = Number(m[1]);
        }
        if (plTitle) {
          return {
            id: `yt_pl_${listId}`,
            title: plTitle,
            season: null,
            episode: idx > 0 ? idx : 1,
            type: 'youtube',
            coverUrl: thumbUrl,
          };
        }
        return null;
      }

      // Vidéo seule : uniquement si l'option "+1 h" est activée dans Paramètres -> Lecture
      if (!youtubeLongVideosEnabled) return null;
      const ytVid = findMainVideo();
      if (cleanYtTitle && ytVid && ytVid.duration >= 3600) {
        return {
          id: `yt_vid_${vidId}`,
          title: cleanYtTitle,
          season: null,
          episode: 1,
          type: 'youtube',
          coverUrl: thumbUrl,
        };
      }
      return null;
    }

    return null;
  }

  function getHostRoot() {
    return window.location.hostname
      .replace(/^www\./i, '')
      .split('.')[0]
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  // Parcourt les blocs JSON-LD (y compris @graph / mainEntity) et renvoie le premier objet Movie
  function findLdJsonMovie() {
    for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
      let parsed;
      try {
        parsed = JSON.parse(script.textContent || '');
      } catch {
        continue;
      }
      const stack = [parsed];
      let visited = 0;
      while (stack.length && visited++ < 200) {
        const node = stack.pop();
        if (!node || typeof node !== 'object') continue;
        if (Array.isArray(node)) {
          stack.push(...node);
          continue;
        }
        const types = Array.isArray(node['@type']) ? node['@type'] : [node['@type']];
        if (types.some((t) => /^movie$/i.test(String(t || '')))) return node;
        if (node['@graph']) stack.push(node['@graph']);
        if (node.mainEntity) stack.push(node.mainEntity);
      }
    }
    return null;
  }

  function extractPagePosterUrl({ skipCache = false } = {}) {
    // 1. JSON-LD Movie image
    const ldMovie = findLdJsonMovie();
    if (ldMovie?.image) {
      const img = typeof ldMovie.image === 'string'
        ? ldMovie.image
        : (Array.isArray(ldMovie.image) ? ldMovie.image[0] : ldMovie.image.url);
      if (typeof img === 'string' && /^https?:\/\//i.test(img)) return img;
    }

    // 2. Vraie affiche verticale dans le DOM (préférence TMDB / IMDb)
    const imgs = Array.from(document.querySelectorAll('img'));
    let fallbackVertical = null;
    for (const img of imgs) {
      const src = img.currentSrc || img.src || '';
      if (!/^https?:\/\//i.test(src) || /(logo|favicon|avatar|icon|banner|og[-_]?image|ad)/i.test(src)) continue;
      const r = img.getBoundingClientRect();
      if (r.width >= 110 && r.height >= 160) {
        const ratio = r.width / r.height;
        if (ratio >= 0.55 && ratio <= 0.85) {
          if (/(image\.tmdb\.org|media-amazon\.com)/i.test(src)) return src;
          if (!fallbackVertical) fallbackVertical = src;
        }
      }
    }
    if (fallbackVertical) return fallbackVertical;

    // 3. Meta og:image / twitter:image en rejetant les bannières génériques de site
    const ogWidth = Number(document.querySelector('meta[property="og:image:width"]')?.getAttribute('content') || 0);
    const ogHeight = Number(document.querySelector('meta[property="og:image:height"]')?.getAttribute('content') || 0);
    const isLandscapeBanner = ogWidth > 0 && ogHeight > 0 && ogWidth / ogHeight > 1.25;
    const ogAlt = (
      document.querySelector('meta[property="og:image:alt"]')?.getAttribute('content') ||
      document.querySelector('meta[name="twitter:image:alt"]')?.getAttribute('content') ||
      ''
    ).toLowerCase();
    const hostRoot = getHostRoot();
    const hasGenericAlt = /\blogo\b/i.test(ogAlt) || Boolean(hostRoot && hostRoot.length >= 3 && new RegExp(`\\b${hostRoot}\\b`, 'i').test(ogAlt));

    if (!isLandscapeBanner && !hasGenericAlt) {
      const metaSelectors = [
        'meta[property="og:image"]',
        'meta[name="twitter:image"]',
        'meta[property="og:image:secure_url"]',
      ];
      for (const sel of metaSelectors) {
        const content = (document.querySelector(sel)?.getAttribute('content') || '').trim();
        if (
          /^https?:\/\//i.test(content) &&
          !/(logo|favicon|avatar|icon|sprite|og[-_]?image|og[-_]?banner|social[-_]?card|share[-_]?image|default[-_]?og|meta[-_]?image|placeholder)/i.test(content) &&
          !/^https?:\/\/[^/]+\/(?:og|share|social|banner|cover|default)\.[a-z0-9]+$/i.test(content)
        ) {
          return content;
        }
      }
    }

    if (!skipCache) {
      const cached = getCachedMovieContext();
      if (cached?.coverUrl && /^https?:\/\//i.test(cached.coverUrl)) {
        return cached.coverUrl;
      }
    }

    return null;
  }

  const LEGACY_MOVIE_TITLE_SESSION_KEY = 'kuvio_movie_titles_v1';
  const MOVIE_CONTEXT_SESSION_KEY = 'kuvio_movie_context_v2';
  const MOVIE_CONTEXT_STORAGE_KEY = 'movie_context_v2';
  const SERIES_CONTEXT_SESSION_KEY = 'kuvio_series_context_v1';
  const SERIES_CONTEXT_STORAGE_KEY = 'series_context_v1';
  const MOVIE_CONTEXT_TTL_MS = 30 * 60 * 1000;
  const MOVIE_CONTEXT_PERSIST_TTL_MS = 7 * 24 * 60 * 60 * 1000;
  let movieContextStore = { byId: {}, byUrl: {}, lastDetail: null };
  let seriesContextStore = { byId: {}, byUrl: {}, lastDetail: null };
  let movieContextHydrated = false;
  let topInitStarted = false;

  function loadSeriesContextFromSession() {
    try {
      const raw = sessionStorage.getItem(SERIES_CONTEXT_SESSION_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        seriesContextStore = {
          byId: parsed.byId && typeof parsed.byId === 'object' ? parsed.byId : {},
          byUrl: parsed.byUrl && typeof parsed.byUrl === 'object' ? parsed.byUrl : {},
          lastDetail: parsed.lastDetail && typeof parsed.lastDetail === 'object' ? parsed.lastDetail : null,
        };
      }
    } catch {
      // Silencieux
    }
  }

  function getSeriesNumericIdFromPath() {
    const m = window.location.pathname.match(/\/(?:tv|series|serie|show|shows|anime)\/(\d+)(?:\/|$)/i);
    return m ? m[1] : null;
  }

  function isSeriesDetailPage() {
    const host = window.location.hostname.toLowerCase();
    const path = window.location.pathname.toLowerCase();
    if (IGNORED_HOSTS.test(host) || NON_STREAMING_HOSTS.test(host)) return false;
    if (/\/(scan|scans|manga|chapter|chapitre|novel)(?:\/|$)/i.test(path)) return false;
    if (/\/(?:tv|series|serie|show|shows|anime|info)\/?$/i.test(path)) return false;
    return /(?:^|\/)(?:tv|series|serie|show|shows|anime|info)\/[^/]+/i.test(path);
  }

  function cacheSeriesDetailContext() {
    if (!isSeriesDetailPage()) return;
    const rawTitle = (document.querySelector('main h1, article h1, #titreOeuvre, h1')?.textContent || '').trim() || document.title;
    const title = cleanVideoTitle(rawTitle);
    if (!title || title.length < 2) return;
    const seriesId = getSeriesNumericIdFromPath();
    const now = Date.now();
    const entry = {
      title,
      url: window.location.href,
      seriesId: seriesId || null,
      origin: window.location.origin,
      ts: now,
    };
    if (seriesId) {
      seriesContextStore.byId[seriesId] = entry;
    }
    if (!isBareWatchPath() || seriesId) {
      seriesContextStore.lastDetail = entry;
    }
    try {
      sessionStorage.setItem(SERIES_CONTEXT_SESSION_KEY, JSON.stringify(seriesContextStore));
      if (seriesId && chrome.storage?.local?.get) {
        chrome.storage.local.get(SERIES_CONTEXT_STORAGE_KEY).then((res) => {
          const existing = res?.[SERIES_CONTEXT_STORAGE_KEY] && typeof res[SERIES_CONTEXT_STORAGE_KEY] === 'object'
            ? { ...res[SERIES_CONTEXT_STORAGE_KEY] }
            : {};
          existing[`${window.location.origin}::${seriesId}`] = entry;
          const trimmed = Object.entries(existing)
            .filter(([, v]) => v && now - Number(v.ts || 0) <= MOVIE_CONTEXT_PERSIST_TTL_MS)
            .sort((a, b) => Number(b[1].ts || 0) - Number(a[1].ts || 0))
            .slice(0, 80);
          const nextMap = {};
          for (const [k, v] of trimmed) nextMap[k] = v;
          return chrome.storage.local.set({ [SERIES_CONTEXT_STORAGE_KEY]: nextMap });
        }).catch(() => {});
      }
    } catch {
      // Silencieux
    }
  }

  function getCachedSeriesContext() {
    const now = Date.now();
    const seriesId = getSeriesNumericIdFromPath();
    if (seriesId && seriesContextStore.byId?.[seriesId]) {
      const entry = seriesContextStore.byId[seriesId];
      if (now - Number(entry.ts || 0) <= MOVIE_CONTEXT_PERSIST_TTL_MS && entry.title) {
        return { title: cleanVideoTitle(entry.title) };
      }
    }
    const cleanCurrentUrl = `${window.location.origin}${window.location.pathname}`.replace(/\/+$/, '');
    if (seriesContextStore.byUrl?.[cleanCurrentUrl]?.title) {
      return { title: cleanVideoTitle(seriesContextStore.byUrl[cleanCurrentUrl].title) };
    }
    const last = seriesContextStore.lastDetail;
    if (last && now - Number(last.ts || 0) <= MOVIE_CONTEXT_TTL_MS && last.origin === window.location.origin) {
      if (seriesId && last.seriesId && last.seriesId !== seriesId) return null;
      if (last.title) return { title: cleanVideoTitle(last.title) };
    }
    return null;
  }

  function loadMovieContextFromSession() {
    try {
      sessionStorage.removeItem(LEGACY_MOVIE_TITLE_SESSION_KEY);
      const raw = sessionStorage.getItem(MOVIE_CONTEXT_SESSION_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        movieContextStore = {
          byId: parsed.byId && typeof parsed.byId === 'object' ? parsed.byId : {},
          byUrl: parsed.byUrl && typeof parsed.byUrl === 'object' ? parsed.byUrl : {},
          lastDetail: parsed.lastDetail && typeof parsed.lastDetail === 'object' ? parsed.lastDetail : null,
        };
      }
    } catch {
      // Silencieux
    }
  }

  function hydrateMovieContextFromStorage(res) {
    const now = Date.now();
    if (!movieContextStore.byUrl || typeof movieContextStore.byUrl !== 'object') {
      movieContextStore.byUrl = {};
    }
    const persisted = res?.[MOVIE_CONTEXT_STORAGE_KEY];
    if (persisted && typeof persisted === 'object') {
      const originPrefix = `${window.location.origin}::`;
      for (const [k, v] of Object.entries(persisted)) {
        if (!v || typeof v !== 'object' || now - Number(v.ts || 0) > MOVIE_CONTEXT_PERSIST_TTL_MS) continue;
        if (k.startsWith(originPrefix)) {
          const id = k.slice(originPrefix.length);
          if (/^\d+$/.test(id)) {
            movieContextStore.byId[id] = v;
          }
        } else if (/^\d+$/.test(k) && v.origin === window.location.origin) {
          movieContextStore.byId[k] = v;
        }
      }
    }

    const bookmarks = res?.bookmarks_v1;
    if (bookmarks && typeof bookmarks === 'object') {
      for (const bm of Object.values(bookmarks)) {
        if (!bm || !bm.url || !bm.title) continue;
        try {
          const u = new URL(bm.url);
          if (u.origin !== window.location.origin) continue;
          const cleanUrl = `${u.origin}${u.pathname}`.replace(/\/+$/, '');
          if (bm.type === 'movie') {
            const entry = {
              title: bm.title,
              coverUrl: bm.coverUrl && /^https?:\/\//i.test(bm.coverUrl) ? bm.coverUrl : null,
              url: bm.url,
              movieId: null,
              origin: u.origin,
              ts: now,
            };
            movieContextStore.byUrl[cleanUrl] = entry;
            const m = u.pathname.match(/\/(?:movie|movies|film|films)\/(\d+)(?:\/|$)/i);
            if (m && m[1] && !movieContextStore.byId[m[1]]) {
              movieContextStore.byId[m[1]] = { ...entry, movieId: m[1] };
            }
          } else if (bm.type === 'series' || bm.type === 'anime') {
            const sEntry = { title: bm.title, url: bm.url, seriesId: null, origin: u.origin, ts: now };
            seriesContextStore.byUrl[cleanUrl] = sEntry;
            const sm = u.pathname.match(/\/(?:tv|series|serie|show|shows|anime)\/(\d+)(?:\/|$)/i);
            if (sm && sm[1] && !seriesContextStore.byId[sm[1]]) {
              seriesContextStore.byId[sm[1]] = { ...sEntry, seriesId: sm[1] };
            }
          }
        } catch {
          // Ignore invalid URL
        }
      }
    }

    const persistedSeries = res?.[SERIES_CONTEXT_STORAGE_KEY];
    if (persistedSeries && typeof persistedSeries === 'object') {
      const originPrefix = `${window.location.origin}::`;
      for (const [k, v] of Object.entries(persistedSeries)) {
        if (!v || typeof v !== 'object' || now - Number(v.ts || 0) > MOVIE_CONTEXT_PERSIST_TTL_MS) continue;
        if (k.startsWith(originPrefix)) {
          const id = k.slice(originPrefix.length);
          if (/^\d+$/.test(id)) seriesContextStore.byId[id] = v;
        }
      }
    }

    movieContextHydrated = true;
    if (topInitStarted && typeof refreshTopDetection === 'function') {
      refreshTopDetection();
    }
  }

  function persistMovieContext() {
    try {
      const now = Date.now();
      const freshEntries = Object.entries(movieContextStore.byId || {})
        .filter(([k, v]) => /^\d+$/.test(k) && v && now - Number(v.ts || 0) <= MOVIE_CONTEXT_PERSIST_TTL_MS)
        .sort((a, b) => Number(b[1].ts || 0) - Number(a[1].ts || 0))
        .slice(0, 30);
      const byId = {};
      for (const [k, v] of freshEntries) byId[k] = v;
      movieContextStore.byId = byId;
      sessionStorage.setItem(MOVIE_CONTEXT_SESSION_KEY, JSON.stringify(movieContextStore));

      if (chrome.storage?.local?.get && freshEntries.length > 0) {
        chrome.storage.local
          .get(MOVIE_CONTEXT_STORAGE_KEY)
          .then((res) => {
            const existing = res?.[MOVIE_CONTEXT_STORAGE_KEY] && typeof res[MOVIE_CONTEXT_STORAGE_KEY] === 'object'
              ? { ...res[MOVIE_CONTEXT_STORAGE_KEY] }
              : {};
            for (const [k, v] of freshEntries) {
              const origin = v.origin || window.location.origin;
              existing[`${origin}::${k}`] = { ...v, origin };
            }
            const trimmed = Object.entries(existing)
              .filter(([, v]) => v && now - Number(v.ts || 0) <= MOVIE_CONTEXT_PERSIST_TTL_MS)
              .sort((a, b) => Number(b[1].ts || 0) - Number(a[1].ts || 0))
              .slice(0, 80);
            const nextMap = {};
            for (const [k, v] of trimmed) nextMap[k] = v;
            return chrome.storage.local.set({ [MOVIE_CONTEXT_STORAGE_KEY]: nextMap });
          })
          .catch(() => {});
      }
    } catch {
      // Silencieux
    }
  }

  function getMovieNumericIdFromPath() {
    const m = window.location.pathname.match(/\/(?:movie|movies|film|films)\/(\d+)(?:\/|$)/i);
    return m ? m[1] : null;
  }

  function hasExplicitMovieRuntimeAndPosterSignal() {
    let hasOfficialPoster = false;
    for (const img of document.querySelectorAll('img')) {
      const src = img.currentSrc || img.src || '';
      if (!/(image\.tmdb\.org|media-amazon\.com)/i.test(src)) continue;
      const r = img.getBoundingClientRect();
      if (r.width >= 110 && r.height >= 160) {
        const ratio = r.width / r.height;
        if (ratio >= 0.55 && ratio <= 0.85) {
          hasOfficialPoster = true;
          break;
        }
      }
    }
    if (!hasOfficialPoster) return false;
    const bodyText = (document.querySelector('main, article')?.textContent || document.body?.innerText || '').slice(0, 8000);
    return /\b(?:[1-3]\s*h\s*[0-5]?\d|0?7\d\s*min|[89]\d\s*min|[12]\d{2}\s*min)\b/i.test(bodyText);
  }

  function isMovieDetailPage() {
    const host = window.location.hostname.toLowerCase();
    const path = window.location.pathname.toLowerCase();
    if (IGNORED_HOSTS.test(host) || NON_STREAMING_HOSTS.test(host)) {
      return false;
    }
    if (/\/(scan|scans|manga|chapter|chapitre|novel)(?:\/|$)/i.test(path)) return false;
    if (/\/(?:movies|films|movie|film)\/?$/i.test(path)) return false;
    return /(?:^|\/)(?:movie|movies|film|films|fiche|title)\/[^/]+/i.test(path) || hasSchemaOrMetaMovieSignal() || hasExplicitMovieRuntimeAndPosterSignal();
  }

  function isBareWatchPath() {
    return /\/(?:watch|play|lecture|player)\//i.test(window.location.pathname.toLowerCase());
  }

  function cacheMovieDetailContext() {
    if (!isMovieDetailPage()) return;
    const rawTitle = extractMovieTitleFromPage({ skipCache: true });
    const title = cleanMovieTitle(rawTitle);
    if (!title) return;
    const coverUrl = extractPagePosterUrl({ skipCache: true });
    const movieId = getMovieNumericIdFromPath();
    const now = Date.now();
    const entry = {
      title,
      coverUrl: coverUrl && /^https?:\/\//i.test(coverUrl) ? coverUrl : null,
      url: window.location.href,
      movieId: movieId || null,
      origin: window.location.origin,
      ts: now,
    };
    if (movieId) {
      movieContextStore.byId[movieId] = entry;
    }
    if (!isBareWatchPath() || movieId) {
      movieContextStore.lastDetail = entry;
    }
    persistMovieContext();
  }

  function getCachedMovieContext() {
    const now = Date.now();
    const movieId = getMovieNumericIdFromPath();

    // Règle 1 : Correspondance exacte par ID numérique (risque de faux positif nul)
    if (movieId && movieContextStore.byId?.[movieId]) {
      const entry = movieContextStore.byId[movieId];
      if (now - Number(entry.ts || 0) <= MOVIE_CONTEXT_PERSIST_TTL_MS) {
        const cleanTitle = cleanMovieTitle(entry.title);
        if (cleanTitle) {
          return { title: cleanTitle, coverUrl: entry.coverUrl || null };
        }
      }
    }

    // Règle 1b : Correspondance exacte par URL de favori film (ex. clic direct sur Resume)
    const cleanCurrentUrl = `${window.location.origin}${window.location.pathname}`.replace(/\/+$/, '');
    if (movieContextStore.byUrl?.[cleanCurrentUrl]) {
      const entry = movieContextStore.byUrl[cleanCurrentUrl];
      const cleanTitle = cleanMovieTitle(entry.title);
      if (cleanTitle) {
        return { title: cleanTitle, coverUrl: entry.coverUrl || null };
      }
    }

    // Règle 2 : Dernière fiche film sur la même origine (garde-fous stricts anti-mélange)
    const last = movieContextStore.lastDetail;
    if (
      last &&
      now - Number(last.ts || 0) <= MOVIE_CONTEXT_TTL_MS &&
      last.origin === window.location.origin
    ) {
      if (movieId && last.movieId && last.movieId !== movieId) {
        return null;
      }
      const cleanTitle = cleanMovieTitle(last.title);
      if (cleanTitle) {
        return { title: cleanTitle, coverUrl: last.coverUrl || null };
      }
    }

    return null;
  }

  loadMovieContextFromSession();
  loadSeriesContextFromSession();
  chrome.storage?.local
    ?.get([MOVIE_CONTEXT_STORAGE_KEY, SERIES_CONTEXT_STORAGE_KEY, 'bookmarks_v1'])
    .then((res) => hydrateMovieContextFromStorage(res))
    .catch(() => {});

  function cleanMovieTitle(raw) {
    if (!raw) return '';
    let title = String(raw)
      .replace(/^\s*(?:regarder|voir|watch|stream(?:ing)?|film)\s+/i, '')
      .replace(/\s*[-|–—•:·]\s*(?:regarder|voir|watch|stream(?:ing)?)\b.*$/i, '')
      .replace(/\s*[-|–—•:·]\s*(?:dashflix|1waves|waves|coflix|cinepulse|french[-\s]?stream|voirfilm|fmovies|lookmovie|flixhq|soap2day|hdtoday|netflix|disney\+|prime\s*video|movix|frembed|vidsrc|braflix|vidbinge|nunflix|netmirror|wiflix|papadustream|streamingdivx|cpasmieux|sadisflix|streamonsport|senpai-stream|animesama|voirseries|seriesflv|cuevana|pelisplus|myflixer|sflix|bflix|goku|himovies|hurawatch|solarmovie|yesmovies|putlocker|123movies|gomovies|streaming|vf|vostfr).*$/i, '')
      .replace(/\s+(?:en\s+)?streaming\b.*$/i, '')
      .replace(/\s+(?:film\s+complet|full\s+movie|watch\s+online|regarder\s+gratuit(?:ement)?)\b.*$/i, '')
      .replace(/\b(?:vf|vostfr|hd|full\s*hd|4k|1080p|720p|bluray|webrip|gratuit|free|online)\b/gi, ' ')
      .replace(/\(\s*(?:19|20)\d{2}\s*\)\s*$/g, '')
      .replace(/\[[^\]]*\]/g, ' ')
      .replace(/\s*[-|–—•:]+\s*$/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    // Retire le nom du site (ex. "Ex Machina — Movix" ou "Movix | Ex Machina")
    const hostRoot = getHostRoot();
    if (hostRoot && hostRoot.length >= 3) {
      title = title
        .replace(new RegExp(`\\s*[-|–—•:·]\\s*${hostRoot}\\b.*$`, 'i'), '')
        .replace(new RegExp(`^${hostRoot}\\b\\s*[-|–—•:·]\\s*`, 'i'), '')
        .replace(/\(\s*(?:19|20)\d{2}\s*\)\s*$/g, '')
        .trim();
      if (new RegExp(`^${hostRoot}$`, 'i').test(title)) return '';
    }

    if (/^(?:accueil|home|films?|movies?|s[ée]ries?|series|anim[ée]s?|streaming|regarder|watch|video|player|retour|back|connexion|login|profil|profile|recherche|search|serveurs?|servers?|lecteurs?|players?|sources?|qualit[ée]|quality|audio|sous-titres?|subtitles?|similaires?|similar|recommandations?|recommended|casting|cast|synopsis|commentaires?|comments?|partager|share|favoris|watchlist|chargement|loading|erreur|error|menu|parametres|settings)$/i.test(title)) {
      return '';
    }
    // Rejette les emojis / pictogrammes (ex. messages de soutien ou modales UI)
    try {
      if (/\p{Extended_Pictographic}/u.test(title)) return '';
    } catch {
      // Ignoré sur moteurs sans support Unicode property escapes
    }
    // Rejette les phrases conversationnelles, support, dons, cookies, erreurs
    if (/\b(?:merci\b|ton\s+aide|votre\s+aide|thank\s+you|thanks\s+for|your\s+help|soutenir|faire\s+un\s+don|donate|signaler\s+un|report\s+a\s+bug|rejoindre\s+(?:le\s+|notre\s+)?discord|join\s+(?:our\s+)?discord|cookies?|confidentialit[ée]|privacy\s+policy|conditions\s+d['’]utilisation|terms\s+of|abonnez|subscribe|chargement\s+en\s+cours|aucune?\s+source|erreur\s+de\s+lecture)\b/i.test(title)) {
      return '';
    }
    if (/^\d{1,2}:\d{2}(?::\d{2})?$/.test(title)) return '';
    if (/^(?:vf|vostfr|hd|4k|1080p|720p|480p|sd|cam|ts|sub|dub|fr|en|\d+p)$/i.test(title)) return '';
    // Slogans génériques de site ("Films, séries et animés", "Movies & TV Shows")
    const genericWords = title.match(/\b(?:films?|movies?|séries?|series|animés?|animes?|tv\s*shows?|streaming|gratuit|free)\b/gi) || [];
    if (genericWords.length >= 2) return '';
    return title.length >= 2 ? title.slice(0, 140) : '';
  }

  function isInvalidTitleElement(el, { allowHiddenHud = false } = {}) {
    if (!el || typeof el.closest !== 'function') return true;
    const baseReject = allowHiddenHud
      ? 'nav, footer, aside, button, a, select, option, dialog, [role="dialog"], [role="alertdialog"], [aria-modal="true"], [class*="modal" i], [class*="popup" i], [class*="dialog" i], [class*="toast" i], [class*="donate" i], [class*="support" i], [class*="feedback" i], [class*="report" i], [class*="cookie" i], [class*="consent" i], [class*="notif" i]'
      : 'nav, footer, aside, button, a, select, option, dialog, [role="dialog"], [role="alertdialog"], [aria-modal="true"], [hidden], [aria-hidden="true"], [class*="modal" i], [class*="popup" i], [class*="dialog" i], [class*="toast" i], [class*="donate" i], [class*="support" i], [class*="feedback" i], [class*="report" i], [class*="cookie" i], [class*="consent" i], [class*="notif" i]';
    if (el.closest(baseReject)) {
      return true;
    }
    if (!allowHiddenHud) {
      try {
        const style = window.getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden') return true;
      } catch {
        // Silencieux
      }
    }
    return false;
  }

  function extractMovieTitleFromPage({ skipCache = false } = {}) {
    // Pass 1 : JSON-LD Movie
    const ldMovie = findLdJsonMovie();
    if (ldMovie?.name) {
      const cleaned = cleanMovieTitle(ldMovie.name);
      if (cleaned) return cleaned;
    }

    // Pass 2 : mediaSession (source native du lecteur quand renseignée)
    try {
      const msTitle = navigator.mediaSession?.metadata?.title;
      if (msTitle) {
        const cleanedMs = cleanMovieTitle(msTitle);
        if (cleanedMs) return cleanedMs;
      }
    } catch {
      // Silencieux
    }

    // Pass 3 : Titres principaux & sélecteurs explicites hors header et modales
    const mainSelectorGroups = [
      'main h1',
      'article h1',
      '[class*="movie-title" i], [class*="film-title" i], [class*="media-title" i], [class*="player-title" i], [class*="video-title" i], [data-testid*="title" i]',
      'h1',
    ];
    for (const sel of mainSelectorGroups) {
      for (const el of document.querySelectorAll(sel)) {
        if (isInvalidTitleElement(el) || el.closest('header')) continue;
        const cleaned = cleanMovieTitle(el.textContent || '');
        if (cleaned) return cleaned;
      }
    }

    // Pass 4 : document.title (souvent mis à jour en SPA)
    const fromDocTitle = cleanMovieTitle(document.title || '');
    if (fromDocTitle) return fromDocTitle;

    // Pass 5 : og:title / twitter:title
    for (const sel of ['meta[property="og:title"]', 'meta[name="twitter:title"]']) {
      const val = document.querySelector(sel)?.getAttribute('content') || '';
      const cleanedMeta = cleanMovieTitle(val);
      if (cleanedMeta) return cleanedMeta;
    }

    // Pass 6 : Niveaux de titres séparés par priorité stricte (cible ex. <h2> du lecteur Movix)
    const allowHiddenHud = isBareWatchPath();
    for (const sel of ['header h1', 'main h2, article h2', 'h2', 'header h3']) {
      for (const el of document.querySelectorAll(sel)) {
        if (isInvalidTitleElement(el, { allowHiddenHud })) continue;
        const cleaned = cleanMovieTitle(el.textContent || '');
        if (cleaned) return cleaned;
      }
    }
    for (const el of document.querySelectorAll('h3')) {
      if (isInvalidTitleElement(el)) continue;
      try {
        const fs = parseFloat(window.getComputedStyle(el).fontSize || '0');
        if (fs > 0 && fs < 16) continue;
      } catch {
        // Silencieux
      }
      const cleaned = cleanMovieTitle(el.textContent || '');
      if (cleaned) return cleaned;
    }
    for (const el of document.querySelectorAll('[class*="topbar" i] span, [class*="topbar" i] p, [class*="top-bar" i] span, [class*="top-bar" i] p, [class*="player" i] [class*="title" i]')) {
      if (isInvalidTitleElement(el) || el.children.length > 0) continue;
      const raw = (el.textContent || '').trim();
      if (raw.length < 2 || raw.length > 100) continue;
      const cleaned = cleanMovieTitle(raw);
      if (cleaned) return cleaned;
    }

    // Pass 7 : Attributs des éléments lecteur
    for (const el of document.querySelectorAll('video[title], video[aria-label], iframe[title], iframe[aria-label]')) {
      const raw = el.getAttribute('title') || el.getAttribute('aria-label') || '';
      const cleanedAttr = cleanMovieTitle(raw);
      if (cleanedAttr) return cleanedAttr;
    }

    // Pass 8 : Affiche/backdrop/logo de titre TMDB (img alt)
    for (const img of document.querySelectorAll('img[alt]')) {
      const rawAlt = (img.getAttribute('alt') || '').trim();
      if (!rawAlt || /(avatar|icon|favicon|banner|profil|profile)/i.test(rawAlt)) continue;
      const src = img.currentSrc || img.src || '';
      const isMediaImg = /(image\.tmdb\.org|media-amazon\.com|tmdb\.org|imdb|poster|backdrop|cover)/i.test(src);
      if (!isMediaImg && /\blogo\b/i.test(rawAlt)) continue;
      const rect = img.getBoundingClientRect();
      if (isMediaImg || (rect.width >= 90 && rect.height >= 120)) {
        const candidateAlt = isMediaImg
          ? rawAlt.replace(/\b(?:logo|poster|backdrop|affiche)\b/gi, ' ').replace(/\s+/g, ' ').trim()
          : rawAlt;
        const cleanedAlt = cleanMovieTitle(candidateAlt);
        if (cleanedAlt) return cleanedAlt;
      }
    }

    // Pass 9 : Fallback slug d'URL uniquement si non numérique (ex. /film/ex-machina-2014)
    const slugMatch = window.location.pathname.match(/\/(?:film|films|movie|movies)\/([^/]+)\/?$/i);
    if (slugMatch) {
      let rawSlug = slugMatch[1];
      try {
        rawSlug = decodeURIComponent(rawSlug);
      } catch {
        // Silencieux
      }
      if (!/^\d+$/.test(rawSlug)) {
        const slugTitle = rawSlug
          .replace(/^(?:watch|regarder|film|movie)-/i, '')
          .replace(/-(?:19|20)\d{2}$/, '')
          .replace(/-\d{4,}$/, '')
          .replace(/[-_]+/g, ' ')
          .replace(/\b\w/g, (c) => c.toUpperCase());
        const cleanedSlug = cleanMovieTitle(slugTitle);
        if (cleanedSlug) return cleanedSlug;
      }
    }

    // Pass 10 : Cache propre issu de la fiche film visitée juste avant le lecteur
    if (!skipCache) {
      const cached = getCachedMovieContext();
      if (cached?.title) return cached.title;
    }

    return '';
  }

  function hasSchemaOrMetaMovieSignal() {
    const ogType = (document.querySelector('meta[property="og:type"]')?.getAttribute('content') || '').toLowerCase();
    if (ogType.includes('movie')) return true;
    return Boolean(findLdJsonMovie());
  }

  function hasPlayerElementOnPage() {
    const videos = [];
    collectVideosDeep(document, videos);
    if (videos.length > 0) return true;
    if (/\/watch\/(?:movie|film|tv|series|serie)\/\d+/i.test(window.location.pathname) || /\/(?:movie|film|tv|series)\/\d+\/watch/i.test(window.location.pathname)) {
      return true;
    }
    if (document.querySelector('.video-js, .plyr, media-player')) {
      return true;
    }
    const iframes = document.querySelectorAll('iframe');
    for (const frame of iframes) {
      const src = (frame.getAttribute('src') || '').trim();
      const allow = (frame.getAttribute('allow') || '').toLowerCase();
      if (/^(?:https?:|\/\/|blob:)/i.test(src) || allow.includes('autoplay') || allow.includes('fullscreen') || frame.hasAttribute('allowfullscreen')) {
        return true;
      }
      const rect = frame.getBoundingClientRect();
      if (rect.width >= 280 && rect.height >= 160) return true;
    }
    if (isBareWatchPath() && document.querySelector('#player, .player')) {
      return true;
    }
    return false;
  }

  function extractImdbIdFromUrl() {
    const m = window.location.href.match(/(?:^|[/?=&#:])(tt\d{7,9})(?:[^0-9]|$)/i);
    return m ? m[1].toLowerCase() : null;
  }

  function detectGenericMovieInfo(liveDurationSec = 0) {
    const host = window.location.hostname.toLowerCase();
    const path = window.location.pathname.toLowerCase();
    const href = window.location.href;
    if (IGNORED_HOSTS.test(host) || NON_STREAMING_HOSTS.test(host)) {
      return null;
    }
    if (/\/(scan|scans|manga|chapter|chapitre|novel)(?:\/|$)/i.test(path)) return null;

    const combined = `${document.title || ''} ${href}`;
    if (/\bS\d{1,2}\s*[-_.]?\s*E\d{1,4}\b/i.test(combined) || /\b(?:episode|épisode|ep\.?)\s*[-_.:/#=]?\s*\d{1,4}\b/i.test(combined)) {
      return null;
    }

    const isLongVideoPlaying = Number(liveDurationSec) >= 2700; // >= 45 min (vrai long-métrage)
    // Ignore les pages catalogue/liste (/movies, /films) sans identifiant ni vidéo longue
    if (!isLongVideoPlaying && /\/(?:movies|films|movie|film)\/?$/i.test(path)) {
      return null;
    }

    const imdbId = extractImdbIdFromUrl();
    const hasPlayerOnPage = hasPlayerElementOnPage();
    const hasUrlMovieSignal = /(?:^|\/)(?:film|films|movie|movies|voirfilm|regarder-film|watch-movie|stream-film|cinema|long-metrage)(?:\/|-|_|$)/i.test(path);
    const hasMetaMovie = hasSchemaOrMetaMovieSignal() || hasExplicitMovieRuntimeAndPosterSignal() || Boolean(imdbId);

    if (!isLongVideoPlaying && !(hasPlayerOnPage && (hasUrlMovieSignal || hasMetaMovie))) {
      return null;
    }

    const title = extractMovieTitleFromPage() || (imdbId && hasPlayerOnPage ? imdbId : '');
    if (!title) return null;

    return {
      title,
      season: null,
      episode: 1,
      type: 'movie',
      coverUrl: extractPagePosterUrl(),
      ...(imdbId ? { imdbId } : {}),
    };
  }

  function detectEpisodeInfo(liveDurationSec = 0) {
    const platformMatch = detectMajorPlatformEpisode();
    if (platformMatch) return platformMatch;
    if (/(youtube\.com|youtu\.be)/i.test(window.location.hostname)) return null;

    const url = window.location.href;
    const rawTitle = document.title || '';
    let decodedUrl = url;
    try {
      decodedUrl = decodeURIComponent(url);
    } catch {
      decodedUrl = url;
    }
    const combined = `${rawTitle} ${decodedUrl}`;

    if (/\/scan(?:s)?(?:\/|$)/i.test(window.location.pathname)) return null;

    let season = null;
    let episode = null;

    // 1. Format TMDB-style : /watch/tv/1399/1/2 ou /tv/1399/1/2
    const tmdbTv = window.location.pathname.match(/(?:watch\/)?(?:tv|series|serie|show)\/(\d+)\/(\d{1,2})\/(\d{1,4})(?:\/|$)/i);
    if (tmdbTv) {
      const s = Number(tmdbTv[2]);
      const e = Number(tmdbTv[3]);
      if (s >= 1 && s <= 99 && e >= 1 && e <= 2500) {
        season = s;
        episode = e;
      }
    }

    // 2. Paramètres query propres (season/s + episode/e/ep) — garde-fou anti-ID base de données (?ep=114721)
    if (!episode) {
      try {
        const sp = new URLSearchParams(window.location.search);
        const qS = Number(sp.get('season') || sp.get('s') || 0);
        const qE = Number(sp.get('episode') || sp.get('ep') || sp.get('e') || 0);
        if (qS >= 1 && qS <= 99) season = season || qS;
        if (qE >= 1 && qE <= 2000 && (qS >= 1 || !detectEpisodeFromDOM())) {
          episode = qE;
        }
      } catch {
        // Silencieux
      }
    }

    // 2b. Fragment #hash explicite (#ep=5, #episode-5, #S01E02, #s=1&e=5)
    if (!episode && window.location.hash) {
      const hashStr = window.location.hash;
      const hashParsed = parseSeasonEpisodeText(hashStr.replace(/[-_/#=&]+/g, ' '));
      if (hashParsed.episode && hashParsed.episode >= 1 && hashParsed.episode <= 2000) {
        episode = hashParsed.episode;
        if (hashParsed.season) season = season || hashParsed.season;
      } else {
        const hashParams = new URLSearchParams(hashStr.replace(/^#[^?]*\??/, ''));
        const hS = Number(hashParams.get('season') || hashParams.get('s') || 0);
        const hE = Number(hashParams.get('episode') || hashParams.get('ep') || hashParams.get('e') || 0);
        if (hS >= 1 && hS <= 99) season = season || hS;
        if (hE >= 1 && hE <= 2000) episode = hE;
      }
    }

    // 3. Motifs texte standards (S01E02, Saison X, Episode Y)
    if (!episode) {
      const sxe = combined.match(/\bS(\d{1,2})\s*[-_.]?\s*E(\d{1,4})\b/i);
      if (sxe) {
        season = Number(sxe[1]);
        episode = Number(sxe[2]);
      } else {
        const sMatch = combined.match(/\b(?:saison|season)\s*[-_./:=]?\s*(\d{1,2})\b/i);
        if (sMatch) season = season || Number(sMatch[1]);

        const eMatch = combined.match(/\b(?:episode|épisode|ep)\s*[-_.:/#=]?\s*(\d{1,4})\b/i);
        if (eMatch) {
          const parsedEp = Number(eMatch[1]);
          if (parsedEp >= 1 && parsedEp <= 2000) episode = parsedEp;
        }
      }
    }

    const isExplicitMoviePath = /(?:^|\/)(?:movie|movies|film|films)(?:\/|$)/i.test(window.location.pathname);
    if (!season && !(isExplicitMoviePath && !episode)) season = detectSeasonFromDOM();
    if (!episode && !isExplicitMoviePath) episode = detectEpisodeFromDOM();

    if (!episode || !Number.isFinite(episode)) {
      const effectiveDuration = Math.max(Number(liveDurationSec) || 0, Number(findMainVideo()?.duration) || 0);
      return detectGenericMovieInfo(effectiveDuration);
    }

    const imdbId = extractImdbIdFromUrl();
    const finalTitle = extractTitleFromPage() || (imdbId && hasPlayerElementOnPage() ? imdbId : '');
    if (!finalTitle) return null;

    return {
      title: finalTitle,
      season,
      episode,
      type: guessMediaType(url, rawTitle),
      ...(imdbId ? { imdbId } : {}),
    };
  }
  

  
  function getEpisodeStorageKey(info) {
    return `${window.location.origin}${window.location.pathname}${window.location.search}#ep${info.episode}`;
  }

  function postToIframes(message) {
    const frames = [];
    collectIframesDeep(document, frames);
    frames.forEach((frame) => {
      try {
        frame.contentWindow?.postMessage(message, '*');
      } catch {
        // Silencieux
      }
    });
  }

  function sendSeekToPlayers(seconds) {
    const localVid = findMainVideo();
    if (localVid) {
      localIgnoreJumpUntil = Date.now() + 4000;
      localStableTime = Math.floor(seconds);
      localVid.currentTime = seconds;
      localVid.play().catch(() => {});
    }
    lastIframeIgnoreUntil = Date.now() + 4000;
    lastIframeStableTime = Math.floor(seconds);
    const msg = { source: 'MT_VIDEO_TOP', type: 'SEEK_TO', time: seconds };
    if (lastIframeSource && typeof lastIframeSource.postMessage === 'function') {
      try {
        lastIframeSource.postMessage(msg, '*');
      } catch {
        // Silencieux
      }
    }
    postToIframes(msg);
  }

  function showResumePill(savedSeconds) {
    if (resumeHost) resumeHost.remove();

    resumeHost = document.createElement('div');
    resumeHost.id = 'mt-video-resume-host';
    const shadow = resumeHost.attachShadow({ mode: 'closed' });

    const style = document.createElement('style');
    style.textContent = `
      .mt-pill {
        position: fixed;
        bottom: 28px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 2147483647;
        display: flex;
        align-items: center;
        gap: 10px;
        background: rgba(11, 12, 16, 0.94);
        backdrop-filter: blur(8px);
        border: 1px solid rgba(245, 184, 65, 0.62);
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.5);
        color: #f4f4f6;
        border-radius: 999px;
        padding: 8px 14px;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        font-size: 13px;
        font-weight: 600;
      }
      .mt-go { all: unset; cursor: pointer; color: #f5b841; font-weight: 700; }
      .mt-go:hover { text-decoration: underline; }
      .mt-close { all: unset; cursor: pointer; color: #8b93a7; font-size: 14px; padding-left: 4px; }
      .mt-close:hover { color: #f4f4f6; }
    `;

    const pill = document.createElement('div');
    pill.className = 'mt-pill';
    stopPlayerEventLeak(pill);

    const btnGo = document.createElement('button');
    btnGo.type = 'button';
    btnGo.className = 'mt-go';
    btnGo.textContent = `▶ ${vt('resume')} ${formatTimecode(savedSeconds)}`;
    btnGo.addEventListener('click', (e) => {
      e.stopPropagation();
      sendSeekToPlayers(savedSeconds);
      resumeHost?.remove();
      resumeHost = null;
    });

    const btnClose = document.createElement('button');
    btnClose.type = 'button';
    btnClose.className = 'mt-close';
    btnClose.textContent = '✕';
    btnClose.addEventListener('click', (e) => {
      e.stopPropagation();
      resumeHost?.remove();
      resumeHost = null;
    });

    pill.append(btnGo, btnClose);
    shadow.append(style, pill);
    mountOverlay(resumeHost);

    setTimeout(() => {
      resumeHost?.remove();
      resumeHost = null;
    }, 15000);
  }

  function clearJumpGuard(commitPending = false) {
    if (jumpGuardTimer) {
      clearTimeout(jumpGuardTimer);
      jumpGuardTimer = null;
    }
    jumpGuardActive = false;
    jumpHost?.remove();
    jumpHost = null;

    if (commitPending && pendingProgress) {
      const { current, duration } = pendingProgress;
      pendingProgress = null;
      saveVideoProgress(current, duration, true);
    } else {
      pendingProgress = null;
    }
  }

  function handleLocalBigJump(fromSeconds, toSeconds, duration) {
    if (!jumpGuardActive) {
      jumpOriginTime = fromSeconds;
      jumpGuardActive = true;
    }

    pendingProgress = { current: toSeconds, duration };

    jumpHost?.remove();
    jumpHost = createMissclickHost({
      fromSeconds: jumpOriginTime,
      toSeconds,
      topPosition: Boolean(document.fullscreenElement || document.webkitFullscreenElement),
      onBack: () => {
        const target = jumpOriginTime;
        clearJumpGuard(false);
        sendSeekToPlayers(target);
      },
      onStay: () => {
        clearJumpGuard(true);
      },
    });
    mountOverlay(jumpHost);

    if (jumpGuardTimer) clearTimeout(jumpGuardTimer);
    jumpGuardTimer = setTimeout(() => {
      clearJumpGuard(true);
    }, JUMP_GUARD_MS);
  }

  // Déplace les pilules si un lecteur local passe en plein écran
  const onTopFullscreenChange = () => {
    if (jumpHost) mountOverlay(jumpHost);
    if (resumeHost) mountOverlay(resumeHost);
  };
  document.addEventListener('fullscreenchange', onTopFullscreenChange);
  document.addEventListener('webkitfullscreenchange', onTopFullscreenChange);

  async function checkSavedResume() {
    if (!episodeInfo) return;
    try {
      const res = await chrome.storage.local.get(VIDEO_RESUME_KEY);
      const saved = res[VIDEO_RESUME_KEY]?.[getEpisodeStorageKey(episodeInfo)];
      if (saved && saved.timestamp >= 10) {
        const isNearEnd = saved.duration > 0 && saved.timestamp / saved.duration > 0.95;
        if (!isNearEnd) showResumePill(saved.timestamp);
      }
    } catch {
      // Silencieux
    }
  }

  let hasSavedRealProgressForSig = false;
  let fallbackSavedForSig = false;
  let movieVisibleMs = 0;
  let lastMovieCheckTs = 0;
  const MOVIE_FALLBACK_VISIBLE_MS = 10000;

  async function saveVideoProgress(current, duration, force = false, { fallbackVisit = false } = {}) {
    if (!fallbackVisit && (jumpGuardActive || iframeGuardActive)) {
      pendingProgress = { current, duration };
      return;
    }

    const wasUnset = !episodeInfo;
    episodeInfo = detectEpisodeInfo(duration);
    if (!episodeInfo) return;
    if (fallbackVisit && (!['movie', 'anime', 'series'].includes(episodeInfo.type) || !isTypeEnabled(episodeInfo.type))) return;
    if (wasUnset && isTypeEnabled(episodeInfo.type)) {
      globalThis.__KUVIO_VIDEO_ACTIVE__ = window.location.href;
      globalThis.__MANGA_TRACKER__?.cleanupActiveTracker?.();
      notifyVideoBadge(true, episodeInfo.title);
      checkSavedResume();
    }

    const now = Date.now();
    if (!fallbackVisit && !force && (Math.abs(current - lastSavedTime) < 2 || now - lastSaveTs < TOP_INTERVAL_MS)) {
      return;
    }

    if (!fallbackVisit) {
      hasSavedRealProgressForSig = true;
      lastSavedTime = current;
      lastSaveTs = now;
    }

    try {
      const { settings_v1 } = await chrome.storage.local.get('settings_v1');
      const enabled = settings_v1?.enabledCategories;
      if (Array.isArray(enabled) && !enabled.includes(episodeInfo.type)) return;

      if (!fallbackVisit || current > 0) {
        const res = await chrome.storage.local.get(VIDEO_RESUME_KEY);
        const map = res[VIDEO_RESUME_KEY] && typeof res[VIDEO_RESUME_KEY] === 'object' ? res[VIDEO_RESUME_KEY] : {};
        map[getEpisodeStorageKey(episodeInfo)] = { timestamp: current, duration, updatedAt: now };

        const keys = Object.keys(map);
        if (keys.length > MAX_VIDEO_RESUMES) {
          keys
            .sort((a, b) => (map[a]?.updatedAt || 0) - (map[b]?.updatedAt || 0))
            .slice(0, keys.length - MAX_VIDEO_RESUMES)
            .forEach((oldKey) => delete map[oldKey]);
        }

        await chrome.storage.local.set({ [VIDEO_RESUME_KEY]: map });
      }

      chrome.runtime.sendMessage(
        {
          type: 'VIDEO_PROGRESS_UPDATE',
          payload: {
            ...(episodeInfo.id ? { id: episodeInfo.id } : {}),
            ...(episodeInfo.imdbId ? { imdbId: episodeInfo.imdbId } : {}),
            title: episodeInfo.title,
            chapter: episodeInfo.episode,
            season: episodeInfo.season,
            type: episodeInfo.type,
            url: window.location.href,
            timestamp: fallbackVisit ? 0 : current,
            duration: fallbackVisit ? 0 : duration,
            ...(fallbackVisit ? { fallbackVisit: true } : {}),
            ...(episodeInfo.coverUrl ? { coverUrl: episodeInfo.coverUrl } : {}),
          },
        },
        () => void chrome.runtime.lastError
      );
    } catch {
      // Silencieux
    }
  }

  // =========================================================
  // BINGE FLOW VIDEO (compte à rebours épisode suivant)
  // =========================================================
  let videoBingeHost = null;
  let videoBingeTimer = null;
  let videoBingeTriggeredSig = '';
  let videoBingeTriggerTime = 0;

  function clearVideoBingePill() {
    if (videoBingeTimer) {
      clearInterval(videoBingeTimer);
      videoBingeTimer = null;
    }
    videoBingeHost?.remove();
    videoBingeHost = null;
  }

  function findNextEpisodeControl() {
    const selectors = [
      '#boutonSuivant',
      '#nextEpisode',
      'a[rel="next"]',
      'a.btn-next',
      '.ep-next a',
      '.next-ep a',
      'button[data-testid="next-episode-button"]',
      'a[data-testid="next-episode-button"]',
      '[aria-label*="next episode" i]',
      '[aria-label*="épisode suivant" i]',
      '[aria-label*="episode suivant" i]',
    ];
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true') continue;
      if (el.closest('[class*="comment" i], [id*="comment" i]')) continue;
      const href = el.tagName === 'A' ? el.getAttribute('href') || el.href : null;
      if (href && /^https?:/i.test(href)) {
        try {
          const u = new URL(href, window.location.href);
          if (u.origin === window.location.origin && u.href !== window.location.href) {
            return { el, url: u.href };
          }
        } catch {
          // ignore
        }
      }
      return { el, url: null };
    }
    const NEXT_EP_RE = /^(?:next(?:\s+ep(?:isode)?)?|épisode\s+suivant|episode\s+suivant|suivant)\s*[→›»►▶]?$/i;
    for (const el of document.querySelectorAll('button, a')) {
      if (el.disabled || el.getAttribute('aria-disabled') === 'true') continue;
      if (el.closest('header, [class*="comment" i], [id*="comment" i]')) continue;
      const txt = String(el.textContent || '').replace(/\s+/g, ' ').trim();
      if (!txt || txt.length > 26 || !NEXT_EP_RE.test(txt)) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) continue;
      return { el, url: null };
    }
    return null;
  }

  function showVideoBingePill(target, currentSec) {
    if (videoBingeHost || !bingeFlowEnabled) return;
    let remaining = 5;
    videoBingeTriggerTime = currentSec;

    videoBingeHost = document.createElement('div');
    videoBingeHost.id = 'kuvio-video-binge-host';
    const shadow = videoBingeHost.attachShadow({ mode: 'closed' });
    const style = document.createElement('style');
    style.textContent = `
      .kv-vb { position: fixed; bottom: 28px; right: 24px; z-index: 2147483647; display: flex; flex-direction: column; overflow: hidden; background: rgba(11,12,16,0.95); backdrop-filter: blur(10px); border: 1px solid rgba(245,184,65,0.68); box-shadow: 0 12px 30px rgba(0,0,0,0.55); border-radius: 12px; color: #f4f4f6; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
      .kv-vb-row { display: flex; align-items: center; gap: 10px; padding: 9px 13px; }
      .kv-vb-lbl { font-size: 13px; font-weight: 600; white-space: nowrap; font-variant-numeric: tabular-nums; }
      .kv-vb-now, .kv-vb-cancel { all: unset; cursor: pointer; padding: 5px 11px; border-radius: 999px; font-size: 12px; font-weight: 700; white-space: nowrap; }
      .kv-vb-now { background: #f5b841; color: #0b0c10; }
      .kv-vb-cancel { background: rgba(255,255,255,0.1); color: #e5e7eb; border: 1px solid rgba(255,255,255,0.2); }
      .kv-vb-bar { height: 3px; background: linear-gradient(90deg,#f5b841,#fbbf24); transform-origin: left center; animation: kv-vb-s 5s linear forwards; }
      @keyframes kv-vb-s { from { transform: scaleX(1); } to { transform: scaleX(0); } }
    `;

    const wrap = document.createElement('div');
    wrap.className = 'kv-vb';
    stopPlayerEventLeak(wrap);
    const row = document.createElement('div');
    row.className = 'kv-vb-row';
    const lbl = document.createElement('span');
    lbl.className = 'kv-vb-lbl';
    lbl.textContent = vt('nextEp').replace('{s}', String(remaining));

    const goNext = () => {
      clearVideoBingePill();
      if (target.url) window.location.assign(target.url);
      else target.el?.click?.();
    };

    const btnNow = document.createElement('button');
    btnNow.type = 'button';
    btnNow.className = 'kv-vb-now';
    btnNow.textContent = vt('now');
    btnNow.addEventListener('click', (e) => { e.stopPropagation(); goNext(); });

    const btnCancel = document.createElement('button');
    btnCancel.type = 'button';
    btnCancel.className = 'kv-vb-cancel';
    btnCancel.textContent = vt('cancel');
    btnCancel.addEventListener('click', (e) => { e.stopPropagation(); clearVideoBingePill(); });

    const bar = document.createElement('div');
    bar.className = 'kv-vb-bar';
    row.append(lbl, btnNow, btnCancel);
    wrap.append(row, bar);
    shadow.append(style, wrap);
    mountOverlay(videoBingeHost);

    videoBingeTimer = setInterval(() => {
      remaining--;
      if (remaining <= 0) goNext();
      else lbl.textContent = vt('nextEp').replace('{s}', String(remaining));
    }, 1000);
  }

  function maybeTriggerVideoBinge(currentSec, durationSec, isEnded = false) {
    if (!bingeFlowEnabled || isYouTubeHost() || isCurrentHostIgnored()) return;
    if (!episodeInfo || (episodeInfo.type !== 'anime' && episodeInfo.type !== 'series')) return;
    if (!isTypeEnabled(episodeInfo.type)) return;
    if (!isEnded && (durationSec < MIN_GUARD_DURATION_SEC || durationSec - currentSec > 12)) return;
    if (videoBingeHost && !isEnded && currentSec < videoBingeTriggerTime - 5) {
      clearVideoBingePill();
      return;
    }
    const sig = lastObservedEpisodeSig || getCanonicalVideoPageUrl();
    if (videoBingeTriggeredSig === sig) return;
    const target = findNextEpisodeControl();
    if (!target) return;
    videoBingeTriggeredSig = sig;
    showVideoBingePill(target, currentSec);
  }

  document.addEventListener('keydown', (e) => {
    if (videoBingeHost && e.key === 'Escape') clearVideoBingePill();
  });

  function replyGuardStateToSource(source) {
    if (!source || typeof source.postMessage !== 'function') return;
    const detected = episodeInfo || detectEpisodeInfo();
    if (detected && !episodeInfo) episodeInfo = detected;
    const enabled =
      misclickGuardEnabled &&
      !isYouTubeHost() &&
      !isCurrentHostIgnored() &&
      Boolean(detected && isTypeEnabled(detected.type));
    try {
      source.postMessage({ source: 'MT_VIDEO_TOP', type: 'GUARD_STATE', enabled }, '*');
    } catch {
      // Silencieux
    }
  }

  window.addEventListener('message', (e) => {
    if (!e.source || e.source === window) return;
    if (e.data?.source !== 'MT_VIDEO_IFRAME') return;

    if (e.data.type === 'IFRAME_READY') {
      replyGuardStateToSource(e.source);
      return;
    }

    if (e.data.type === 'VIDEO_ENDED') {
      maybeTriggerVideoBinge(lastIframeStableTime, lastIframeLastKnownDuration, true);
      return;
    }

    const rawTime = Number(e.data.currentTime);
    const rawDur = Number(e.data.duration);
    const safeTime = Number.isFinite(rawTime) && rawTime >= 0 && rawTime <= 86400 ? rawTime : null;
    const safeDur = Number.isFinite(rawDur) && rawDur >= 0 && rawDur <= 86400 ? rawDur : 0;

    if (e.data.type === 'JUMP_PAUSE_SAVE') {
      iframeGuardActive = true;
      return;
    }

    if (e.data.type === 'JUMP_RESOLVED') {
      iframeGuardActive = false;
      if (e.data.action === 'confirmed' && safeTime !== null) {
        lastIframeStableTime = safeTime;
        saveVideoProgress(safeTime, safeDur, true);
      } else if (e.data.action === 'reverted' || e.data.action === 'cancelled') {
        lastIframeIgnoreUntil = Date.now() + 4000;
      }
      return;
    }

    if (e.data.type === 'TIME_UPDATE' && safeTime !== null) {
      lastIframeSource = e.source;
      replyGuardStateToSource(e.source);
      if (safeDur > 0) lastIframeLastKnownDuration = safeDur;
      const effectiveDur = safeDur > 0 ? safeDur : lastIframeLastKnownDuration;
      const topGuardAllowedForIframe =
        !iframeGuardActive &&
        !jumpGuardActive &&
        misclickGuardEnabled &&
        !isYouTubeHost() &&
        !isCurrentHostIgnored() &&
        Boolean(episodeInfo && isTypeEnabled(episodeInfo.type)) &&
        effectiveDur >= MIN_GUARD_DURATION_SEC;

      if (
        topGuardAllowedForIframe &&
        Date.now() > lastIframeIgnoreUntil &&
        Date.now() > intentionalSeekUntil &&
        lastIframeStableTime >= 5 &&
        Math.abs(safeTime - lastIframeStableTime) >= JUMP_THRESHOLD_SEC
      ) {
        const isEndReset = safeTime < 5 && effectiveDur > 0 && lastIframeStableTime / effectiveDur > 0.9;
        const fromTime = lastIframeStableTime;
        lastIframeStableTime = safeTime;
        if (!isEndReset && fromTime !== safeTime) {
          handleLocalBigJump(fromTime, safeTime, effectiveDur);
          return;
        }
      }

      lastIframeStableTime = safeTime;
      maybeTriggerVideoBinge(safeTime, effectiveDur, false);
      saveVideoProgress(safeTime, effectiveDur, Boolean(e.data.force));
    }
  });

  document.addEventListener('change', (e) => {
    if (e.target?.tagName === 'SELECT') {
      clearJumpGuard(false);
      clearVideoBingePill();
      videoBingeTriggeredSig = '';
      iframeGuardActive = false;
      postToIframes({ source: 'MT_VIDEO_TOP', type: 'CLEAR_GUARD' });
      setTimeout(() => {
        episodeInfo = detectEpisodeInfo();
        checkSavedResume();
      }, 400);
    }
  });

  document.addEventListener(
    'click',
    (e) => {
      if (e.target?.closest?.('video, [role="slider"], [class*="player" i], [class*="vds-" i], [class*="art-" i], [class*="plyr" i], [class*="jw-" i], [class*="shaka-" i]')) {
        return;
      }
      const el = e.target?.closest?.('a, button, li, div, span');
      if (!el) return;
      const num = extractEpisodeNumberFromText(el.textContent);
      if (!num || num === episodeInfo?.episode) return;

      lastClickedEpisode = num;
      lastClickedUrl = window.location.href;
      clearJumpGuard(false);
      clearVideoBingePill();
      videoBingeTriggeredSig = '';
      iframeGuardActive = false;
      postToIframes({ source: 'MT_VIDEO_TOP', type: 'CLEAR_GUARD' });

      setTimeout(() => {
        episodeInfo = detectEpisodeInfo();
        checkSavedResume();
      }, 400);
    },
    true
  );

  const attachedLocalVideos = new WeakSet();
  let activeLocalVideo = null;
  let lastLocalUrl = getCanonicalVideoPageUrl();
  let lastObservedEpisodeSig = '';
  let videoBadgeActive = false;

  function resetLocalBaseline(vid) {
    localStableTime = Math.floor(vid?.currentTime || 0);
    localIgnoreJumpUntil = Date.now() + 4000;
    localLastKnownDuration = 0;
    localLastSeekTs = 0;
    clearJumpGuard(false);
  }

  function handleLocalVideoTick(vid, force = false) {
    if (vid !== activeLocalVideo) return;
    const canonicalUrl = getCanonicalVideoPageUrl();
    if (canonicalUrl !== lastLocalUrl) {
      lastLocalUrl = canonicalUrl;
      resetLocalBaseline(vid);
      return;
    }

    const current = Math.floor(vid.currentTime || 0);
    const duration = Math.floor(vid.duration || 0);
    if (duration > 0) localLastKnownDuration = duration;
    const effectiveDuration = duration > 0 ? duration : localLastKnownDuration;
    if (effectiveDuration > 0 && effectiveDuration < 180) {
      localIgnoreJumpUntil = Date.now() + 4000;
      return;
    }

    const guardAllowed =
      misclickGuardEnabled &&
      !isYouTubeHost() &&
      Boolean(episodeInfo && isTypeEnabled(episodeInfo.type)) &&
      effectiveDuration >= MIN_GUARD_DURATION_SEC;

    if (
      guardAllowed &&
      Date.now() > localIgnoreJumpUntil &&
      Date.now() > intentionalSeekUntil &&
      localStableTime >= 5 &&
      Math.abs(current - localStableTime) >= JUMP_THRESHOLD_SEC
    ) {
      const isEndReset = current < 5 && effectiveDuration > 0 && localStableTime / effectiveDuration > 0.9;
      const fromTime = localStableTime;
      localStableTime = current;
      if (!isEndReset && fromTime !== current) {
        handleLocalBigJump(fromTime, current, effectiveDuration);
        return;
      }
    }

    if (!vid.seeking) {
      if (
        Date.now() <= localIgnoreJumpUntil ||
        Date.now() <= intentionalSeekUntil ||
        localStableTime < 5 ||
        Math.abs(current - localStableTime) <= 10 ||
        Date.now() - localLastSeekTs > 1500
      ) {
        localStableTime = current;
      }
    }
    if (current < 5) return;
    maybeTriggerVideoBinge(current, effectiveDuration, false);
    saveVideoProgress(current, effectiveDuration, force);
  }

  function notifyVideoBadge(active, title = '') {
    if (!active && !videoBadgeActive) return;
    videoBadgeActive = Boolean(active);
    try {
      chrome.runtime.sendMessage(
        { action: 'TRACKING_STATUS_PING', active: Boolean(active), title },
        () => void chrome.runtime.lastError
      );
    } catch {
      // Silencieux
    }
  }

  function attachLocalVideoIfNeeded(candidate = null) {
    if (
      !candidate &&
      activeLocalVideo?.isConnected &&
      (!activeLocalVideo.paused || activeLocalVideo.currentTime > 0)
    ) {
      return;
    }
    const localVid = candidate || findMainVideo();
    if (!localVid) return;

    if (activeLocalVideo !== localVid) {
      activeLocalVideo = localVid;
      localLastAttachedSrc = localVid.currentSrc || localVid.src || '';
      resetLocalBaseline(localVid);
    }

    if (attachedLocalVideos.has(localVid)) return;
    attachedLocalVideos.add(localVid);
    localVid.addEventListener('timeupdate', () => {
      if (localVid === activeLocalVideo && localVid.currentSrc) {
        localLastAttachedSrc = localVid.currentSrc;
      }
      handleLocalVideoTick(localVid, false);
    });
    localVid.addEventListener('pause', () => {
      if (localVid === activeLocalVideo && videoBingeHost && !localVid.ended) {
        clearVideoBingePill();
      }
      handleLocalVideoTick(localVid, true);
    });
    localVid.addEventListener('ended', () => {
      if (localVid === activeLocalVideo) {
        maybeTriggerVideoBinge(Math.floor(localVid.currentTime || 0), Math.floor(localVid.duration || 0), true);
      }
    });
    localVid.addEventListener('seeking', () => {
      if (localVid === activeLocalVideo) localLastSeekTs = Date.now();
    });
    localVid.addEventListener('seeked', () => handleLocalVideoTick(localVid, true));
    for (const evt of ['loadstart', 'emptied']) {
      localVid.addEventListener(evt, () => {
        if (localVid !== activeLocalVideo) return;
        const nextSrc = localVid.currentSrc || localVid.src || '';
        const srcChanged = Boolean(nextSrc && localLastAttachedSrc && nextSrc !== localLastAttachedSrc);
        if ((localVid.currentTime || 0) < 5 || srcChanged) {
          localLastAttachedSrc = nextSrc;
          resetLocalBaseline(localVid);
        }
      });
    }
    localVid.addEventListener('loadedmetadata', () => {
      if (localVid === activeLocalVideo && (localVid.currentTime || 0) < 5) {
        resetLocalBaseline(localVid);
      }
    });
  }

  // Un seul écouteur documentaire (évite toute fuite sur les lecteurs SPA)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && activeLocalVideo) handleLocalVideoTick(activeLocalVideo, true);
  });
  document.addEventListener(
    'playing',
    (e) => {
      if (isMainVideoCandidate(e.target)) attachLocalVideoIfNeeded(e.target);
    },
    true
  );

  function refreshTopDetection() {
    if (isCurrentHostIgnored()) {
      if (globalThis.__KUVIO_VIDEO_ACTIVE__ === window.location.href) {
        globalThis.__KUVIO_VIDEO_ACTIVE__ = null;
      }
      if (lastObservedEpisodeSig) {
        lastObservedEpisodeSig = '';
        notifyVideoBadge(false);
      }
      clearJumpGuard(true);
      postToIframes({ source: 'MT_VIDEO_TOP', type: 'GUARD_STATE', enabled: false });
      return;
    }
    attachLocalVideoIfNeeded();
    if (isMovieDetailPage()) {
      cacheMovieDetailContext();
    }
    if (isSeriesDetailPage()) {
      cacheSeriesDetailContext();
    }
    const detected = detectEpisodeInfo();
    episodeInfo = detected;

    if (!detected || !isTypeEnabled(detected.type)) {
      if (globalThis.__KUVIO_VIDEO_ACTIVE__ === window.location.href) {
        globalThis.__KUVIO_VIDEO_ACTIVE__ = null;
      }
      if (lastObservedEpisodeSig) {
        lastObservedEpisodeSig = '';
        notifyVideoBadge(false);
      }
      postToIframes({ source: 'MT_VIDEO_TOP', type: 'GUARD_STATE', enabled: false });
      return;
    }

    globalThis.__KUVIO_VIDEO_ACTIVE__ = window.location.href;
    globalThis.__MANGA_TRACKER__?.cleanupActiveTracker?.();

    const allowGuard = misclickGuardEnabled && !isYouTubeHost();
    postToIframes({ source: 'MT_VIDEO_TOP', type: 'GUARD_STATE', enabled: allowGuard });

    const sig = `${getCanonicalVideoPageUrl()}|${detected.title}|${detected.season || 0}|${detected.episode}`;
    const now = Date.now();
    if (sig !== lastObservedEpisodeSig) {
      lastObservedEpisodeSig = sig;
      hasSavedRealProgressForSig = false;
      fallbackSavedForSig = false;
      movieVisibleMs = 0;
      lastMovieCheckTs = now;
      lastSavedTime = 0;
      localStableTime = 0;
      localIgnoreJumpUntil = now + 4000;
      lastIframeSource = null;
      lastIframeStableTime = 0;
      lastIframeLastKnownDuration = 0;
      lastIframeIgnoreUntil = now + 4000;
      clearJumpGuard(false);
      clearVideoBingePill();
      videoBingeTriggeredSig = '';
      iframeGuardActive = false;
      notifyVideoBadge(true, detected.title);
      checkSavedResume();
    } else if (
      ['movie', 'anime', 'series'].includes(detected.type) &&
      detected.title &&
      detected.title !== window.location.hostname &&
      hasPlayerElementOnPage() &&
      !hasSavedRealProgressForSig &&
      !fallbackSavedForSig
    ) {
      if (document.visibilityState === 'visible') {
        movieVisibleMs += Math.min(5000, Math.max(0, now - lastMovieCheckTs));
        lastMovieCheckTs = now;
        if (movieVisibleMs >= MOVIE_FALLBACK_VISIBLE_MS) {
          fallbackSavedForSig = true;
          saveVideoProgress(0, 0, true, { fallbackVisit: true });
        }
      } else {
        lastMovieCheckTs = now;
      }
    }
  }

  onSettingsChangedHook = ({ catsChanged, guardChanged, ignoredChanged }) => {
    if ((guardChanged && !misclickGuardEnabled) || (ignoredChanged && isCurrentHostIgnored())) {
      clearJumpGuard(true);
      postToIframes({ source: 'MT_VIDEO_TOP', type: 'GUARD_STATE', enabled: false });
    }
    if (catsChanged || guardChanged || ignoredChanged) {
      refreshTopDetection();
    }
  };

  function initTop() {
    topInitStarted = true;
    refreshTopDetection();

    // Surveille les navigations SPA et les changements d'épisode (Netflix, Crunchyroll, Disney+, Prime Video)
    let spaTimer = null;
    const scheduleRefresh = () => {
      if (document.hidden || spaTimer) return;
      spaTimer = setTimeout(() => {
        spaTimer = null;
        if (!document.hidden) refreshTopDetection();
      }, 1200);
    };

    if (document.body) {
      new MutationObserver(scheduleRefresh).observe(document.body, {
        childList: true,
        subtree: true,
      });
    }
    setInterval(() => {
      if (!document.hidden) refreshTopDetection();
    }, 4000);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) refreshTopDetection();
    });
  }

  if (document.readyState === 'complete') {
    setTimeout(initTop, 1000);
  } else {
    window.addEventListener('load', () => setTimeout(initTop, 1000), { once: true });
  }
})();