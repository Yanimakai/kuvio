/**
 * Mode Cinéma / Ambiance pour Webtoons & Mangas sur PC.
 * Habille les bandes latérales vides autour de la colonne de planches avec un fond immersif
 * personnalisable (Obsidian, Halo Adaptatif Ambilight, Ambre Ciné, Minuit, Sépia, Couleur perso)
 * sans bloquer les clics ni casser la mise en page du site.
 */
(() => {
  'use strict';

  if (window !== window.top) return;

  const CINEMA_STORAGE_KEY = 'cinema_mode_v1';

  const IGNORED_HOSTS =
    /(?:^|\.)(deeplol\.gg|op\.gg|u\.gg|github\.com|gitlab\.com|stackoverflow\.com|reddit\.com|discord\.com|twitter\.com|x\.com|youtube\.com|youtu\.be|twitch\.tv|tiktok\.com|instagram\.com|facebook\.com|linkedin\.com|google\.|bing\.com|wikipedia\.org|netflix\.com|disneyplus\.com|primevideo\.com|crunchyroll\.com|anime-sama\.|voiranime\.|hianime\.|aniwatch\.|miruro\.)/i;

  const PRESETS = [
    { id: 'obsidian', preview: 'linear-gradient(135deg, #07080b, #171923)' },
    { id: 'ambient', preview: 'radial-gradient(circle at 30% 30%, #f5b841, #4f46e5 60%, #090b12)' },
    { id: 'amber', preview: 'radial-gradient(circle at 50% 40%, #92540d, #0b0c10 75%)' },
    { id: 'midnight', preview: 'radial-gradient(circle at 50% 40%, #1d3566, #060913 78%)' },
    { id: 'sepia', preview: 'radial-gradient(circle at 50% 40%, #3d2e1e, #15110d 78%)' },
    { id: 'custom', preview: 'conic-gradient(#f5b841, #f472b6, #60a5fa, #34d399, #f5b841)' },
  ];

  const CINEMA_I18N = {
    en: {
      title: 'Cinema Mode',
      toggleTip: 'Cinema Mode (Alt + C)',
      fullscreenTip: 'Fullscreen (Alt + F)',
      exitFullscreenTip: 'Exit fullscreen (Esc / Alt + F)',
      customizeTip: 'Customize ambiance',
      obsidian: 'Obsidian',
      ambient: 'Ambient',
      amber: 'Amber',
      midnight: 'Midnight',
      sepia: 'Sepia',
      custom: 'Custom',
      opacity: 'Opacity',
      margin: 'Edge trim',
      customColor: 'Color',
      autoEnable: 'Auto-enable on chapters',
      fullscreenWithCinema: 'Fullscreen with Cinema',
      hide: 'Hide',
      show: 'Show',
    },
    fr: {
      title: 'Mode Cinéma',
      toggleTip: 'Mode Cinéma (Alt + C)',
      fullscreenTip: 'Plein écran (Alt + F)',
      exitFullscreenTip: 'Quitter le plein écran (Échap / Alt + F)',
      customizeTip: "Personnaliser l'ambiance",
      obsidian: 'Obsidian',
      ambient: 'Ambilight',
      amber: 'Ambre',
      midnight: 'Minuit',
      sepia: 'Sépia',
      custom: 'Perso',
      opacity: 'Opacité',
      margin: 'Cadrage',
      customColor: 'Couleur',
      autoEnable: 'Activer auto sur les chapitres',
      fullscreenWithCinema: 'Plein écran avec Cinéma',
      hide: 'Masquer',
      show: 'Afficher',
    },
    zh: {
      title: '影院模式',
      toggleTip: '影院模式 (Alt + C)',
      fullscreenTip: '全屏阅读 (Alt + F)',
      exitFullscreenTip: '退出全屏 (Esc / Alt + F)',
      customizeTip: '自定义氛围',
      obsidian: '曜石黑',
      ambient: '流光溢彩',
      amber: '琥珀暖光',
      midnight: '午夜蓝',
      sepia: '护眼复古',
      custom: '自定义',
      opacity: '不透明度',
      margin: '边距微调',
      customColor: '颜色',
      autoEnable: '打开章节时自动开启',
      fullscreenWithCinema: '开启影院模式时同步全屏',
      hide: '隐藏',
      show: '显示',
    },
    es: {
      title: 'Modo Cine',
      toggleTip: 'Modo Cine (Alt + C)',
      fullscreenTip: 'Pantalla completa (Alt + F)',
      exitFullscreenTip: 'Salir de pantalla completa (Esc / Alt + F)',
      customizeTip: 'Personalizar ambiente',
      obsidian: 'Obsidiana',
      ambient: 'Ambilight',
      amber: 'Ámbar',
      midnight: 'Medianoche',
      sepia: 'Sepia',
      custom: 'Color',
      opacity: 'Opacidad',
      margin: 'Encuadre',
      customColor: 'Color',
      autoEnable: 'Activar auto en capítulos',
      fullscreenWithCinema: 'Pantalla completa con Cine',
      hide: 'Ocultar',
      show: 'Mostrar',
    },
    ar: {
      title: 'وضع السينما',
      toggleTip: 'وضع السينما (Alt + C)',
      fullscreenTip: 'ملء الشاشة (Alt + F)',
      exitFullscreenTip: 'إنهاء ملء الشاشة (Esc / Alt + F)',
      customizeTip: 'تخصيص الخلفية',
      obsidian: 'أسود داكن',
      ambient: 'توهج تفاعلي',
      amber: 'كهرماني',
      midnight: 'منتصف الليل',
      sepia: 'بني دافئ',
      custom: 'مخصص',
      opacity: 'الشفافية',
      margin: 'الحواف',
      customColor: 'اللون',
      autoEnable: 'تفعيل تلقائي على الفصول',
      fullscreenWithCinema: 'ملء الشاشة مع السينما',
      hide: 'إخفاء',
      show: 'إظهار',
    },
    pt: {
      title: 'Modo Cinema',
      toggleTip: 'Modo Cinema (Alt + C)',
      fullscreenTip: 'Tela cheia (Alt + F)',
      exitFullscreenTip: 'Sair da tela cheia (Esc / Alt + F)',
      customizeTip: 'Personalizar ambiente',
      obsidian: 'Obsidiana',
      ambient: 'Ambilight',
      amber: 'Âmbar',
      midnight: 'Meia-noite',
      sepia: 'Sépia',
      custom: 'Personal.',
      opacity: 'Opacidade',
      margin: 'Enquadramento',
      customColor: 'Cor',
      autoEnable: 'Ativar auto nos capítulos',
      fullscreenWithCinema: 'Tela cheia com Cinema',
      hide: 'Ocultar',
      show: 'Mostrar',
    },
    id: {
      title: 'Mode Bioskop',
      toggleTip: 'Mode Bioskop (Alt + C)',
      fullscreenTip: 'Layar penuh (Alt + F)',
      exitFullscreenTip: 'Keluar layar penuh (Esc / Alt + F)',
      customizeTip: 'Atur suasana',
      obsidian: 'Obsidian',
      ambient: 'Ambilight',
      amber: 'Amber',
      midnight: 'Tengah Malam',
      sepia: 'Sepia',
      custom: 'Kustom',
      opacity: 'Opasitas',
      margin: 'Batas tepi',
      customColor: 'Warna',
      autoEnable: 'Aktif otomatis di chapter',
      fullscreenWithCinema: 'Layar penuh bersama Bioskop',
      hide: 'Sembunyikan',
      show: 'Tampilkan',
    },
    ja: {
      title: 'シネマモード',
      toggleTip: 'シネマモード (Alt + C)',
      fullscreenTip: 'フルスクリーン (Alt + F)',
      exitFullscreenTip: 'フルスクリーン解除 (Esc / Alt + F)',
      customizeTip: '背景をカスタマイズ',
      obsidian: 'オブシディアン',
      ambient: 'アンビエント',
      amber: 'アンバー',
      midnight: 'ミッドナイト',
      sepia: 'セピア',
      custom: 'カスタム',
      opacity: '不透明度',
      margin: '余白調整',
      customColor: 'カラー',
      autoEnable: 'チャプターで自動ON',
      fullscreenWithCinema: 'シネマと同時に全画面化',
      hide: '非表示',
      show: '表示',
    },
    ru: {
      title: 'Режим кино',
      toggleTip: 'Режим кино (Alt + C)',
      fullscreenTip: 'Полный экран (Alt + F)',
      exitFullscreenTip: 'Выйти из полного экрана (Esc / Alt + F)',
      customizeTip: 'Настроить фон',
      obsidian: 'Обсидиан',
      ambient: 'Эмбилайт',
      amber: 'Янтарь',
      midnight: 'Полночь',
      sepia: 'Сепия',
      custom: 'Свой',
      opacity: 'Плотность',
      margin: 'Отступ',
      customColor: 'Цвет',
      autoEnable: 'Включать авто на главах',
      fullscreenWithCinema: 'Полный экран с Режимом кино',
      hide: 'Скрыть',
      show: 'Показать',
    },
    de: {
      title: 'Kinomodus',
      toggleTip: 'Kinomodus (Alt + C)',
      fullscreenTip: 'Vollbild (Alt + F)',
      exitFullscreenTip: 'Vollbild beenden (Esc / Alt + F)',
      customizeTip: 'Ambiente anpassen',
      obsidian: 'Obsidian',
      ambient: 'Ambilight',
      amber: 'Bernstein',
      midnight: 'Mitternacht',
      sepia: 'Sepia',
      custom: 'Eigene',
      opacity: 'Deckkraft',
      margin: 'Randabstand',
      customColor: 'Farbe',
      autoEnable: 'Bei Kapiteln automatisch an',
      fullscreenWithCinema: 'Vollbild mit Kinomodus',
      hide: 'Ausblenden',
      show: 'Einblenden',
    },
    it: {
      title: 'Modalità Cinema',
      toggleTip: 'Modalità Cinema (Alt + C)',
      fullscreenTip: 'Schermo intero (Alt + F)',
      exitFullscreenTip: 'Esci da schermo intero (Esc / Alt + F)',
      customizeTip: 'Personalizza sfondo',
      obsidian: 'Ossidiana',
      ambient: 'Ambilight',
      amber: 'Ambra',
      midnight: 'Mezzanotte',
      sepia: 'Seppia',
      custom: 'Colore',
      opacity: 'Opacità',
      margin: 'Margini',
      customColor: 'Colore',
      autoEnable: 'Attiva auto sui capitoli',
      fullscreenWithCinema: 'Schermo intero con Cinema',
      hide: 'Nascondi',
      show: 'Mostra',
    },
  };

  const SOUND_MOODS = ['lofi', 'epic', 'action', 'sad', 'mystic', 'tension'];
  const ALL_SOUND_MOODS = [...SOUND_MOODS, 'zen'];
  const CINEMA_AUDIO_STATE_KEY = 'cinema_audio_state_v1';

  const SOUND_I18N = {
    en: { soundTip: 'Ad-Free Radio (Alt + M)', soundTitle: 'Ad-Free Radio', lofi: 'Lo-Fi', epic: 'Epic OST', action: 'Action', sad: 'Sad Piano', mystic: 'Fantasy', tension: 'Suspense', zen: 'Soft Neutral', nextStream: 'Switch stream', volume: 'Volume', livePlaying: 'Live', liveLoading: 'Connecting...', liveErr: 'Stream unavailable' },
    fr: { soundTip: 'Radio sans pub (Alt + M)', soundTitle: 'Radio sans pub', lofi: 'Lo-Fi', epic: 'Épique', action: 'Action', sad: 'Piano doux', mystic: 'Fantasy', tension: 'Suspense', zen: 'Neutre doux', nextStream: 'Autre flux', volume: 'Volume', livePlaying: 'En direct', liveLoading: 'Connexion...', liveErr: 'Flux indisponible' },
    zh: { soundTip: '无广告电台 (Alt + M)', soundTitle: '无广告阅读电台', lofi: 'Lo-Fi', epic: '史诗配乐', action: '燃系动作', sad: '柔和钢琴', mystic: '奇幻', tension: '悬疑惊悚', zen: '柔和百搭', nextStream: '换台', volume: '音量', livePlaying: '播放中', liveLoading: '连接中...', liveErr: '音频流不可用' },
    es: { soundTip: 'Radio sin anuncios (Alt + M)', soundTitle: 'Radio sin anuncios', lofi: 'Lo-Fi', epic: 'Épica OST', action: 'Acción', sad: 'Piano suave', mystic: 'Fantasía', tension: 'Suspense', zen: 'Suave neutro', nextStream: 'Otro canal', volume: 'Volumen', livePlaying: 'En vivo', liveLoading: 'Conectando...', liveErr: 'Señal no disponible' },
    ar: { soundTip: 'راديو بدون إعلانات (Alt + M)', soundTitle: 'راديو بدون إعلانات', lofi: 'Lo-Fi', epic: 'ملحمي', action: 'أكشن', sad: 'بيانو هادئ', mystic: 'فانتازيا', tension: 'تشويق', zen: 'هادئ محايد', nextStream: 'تبديل البث', volume: 'الصوت', livePlaying: 'مباشر', liveLoading: 'جارٍ الاتصال...', liveErr: 'البث غير متاح' },
    pt: { soundTip: 'Rádio sem anúncios (Alt + M)', soundTitle: 'Rádio sem anúncios', lofi: 'Lo-Fi', epic: 'Épico OST', action: 'Ação', sad: 'Piano suave', mystic: 'Fantasia', tension: 'Suspense', zen: 'Suave neutro', nextStream: 'Outro canal', volume: 'Volume', livePlaying: 'Ao vivo', liveLoading: 'Conectando...', liveErr: 'Stream indisponível' },
    id: { soundTip: 'Radio Tanpa Iklan (Alt + M)', soundTitle: 'Radio Tanpa Iklan', lofi: 'Lo-Fi', epic: 'Epik OST', action: 'Aksi', sad: 'Piano Lembut', mystic: 'Fantasi', tension: 'Horor', zen: 'Netral lembut', nextStream: 'Ganti saluran', volume: 'Volume', livePlaying: 'Live', liveLoading: 'Menghubungkan...', liveErr: 'Stream bermasalah' },
    ja: { soundTip: '広告なしラジオ (Alt + M)', soundTitle: '広告なし読書ラジオ', lofi: 'Lo-Fi', epic: '壮大OST', action: 'アクション', sad: '穏やかピアノ', mystic: 'ファンタジー', tension: 'サスペンス', zen: '万能ソフト', nextStream: '別チャンネル', volume: '音量', livePlaying: '再生中', liveLoading: '接続中...', liveErr: '接続エラー' },
    ru: { soundTip: 'Радио без рекламы (Alt + M)', soundTitle: 'Радио без рекламы', lofi: 'Lo-Fi', epic: 'Эпик OST', action: 'Экшен', sad: 'Пианино', mystic: 'Фэнтези', tension: 'Саспенс', zen: 'Мягкий фон', nextStream: 'Другой поток', volume: 'Громкость', livePlaying: 'В эфире', liveLoading: 'Подключение...', liveErr: 'Поток недоступен' },
    de: { soundTip: 'Werbefreies Radio (Alt + M)', soundTitle: 'Werbefreies Radio', lofi: 'Lo-Fi', epic: 'Episch OST', action: 'Action', sad: 'Klavier', mystic: 'Fantasy', tension: 'Suspense', zen: 'Sanft Neutral', nextStream: 'Sender wechseln', volume: 'Lautstärke', livePlaying: 'Live', liveLoading: 'Verbinde...', liveErr: 'Stream nicht erreichbar' },
    it: { soundTip: 'Radio senza pubblicità (Alt + M)', soundTitle: 'Radio senza pubblicità', lofi: 'Lo-Fi', epic: 'Epica OST', action: 'Azione', sad: 'Piano dolce', mystic: 'Fantasy', tension: 'Suspense', zen: 'Neutro soft', nextStream: 'Cambia canale', volume: 'Volume', livePlaying: 'Live', liveLoading: 'Connessione...', liveErr: 'Stream non disponibile' },
  };

  let currentLang = 'en';
  const ct = (key) =>
    CINEMA_I18N[currentLang]?.[key] ||
    SOUND_I18N[currentLang]?.[key] ||
    CINEMA_I18N.en[key] ||
    SOUND_I18N.en[key] ||
    key;

  let featureEnabled = true;
  let cinemaActive = false;
  let popoverOpen = false;
  let menuExpanded = false;
  let hiddenByUser = false;
  let prefs = {
    preset: 'obsidian',
    opacity: 92,
    margin: 0,
    customColor: '#12101a',
    autoEnable: false,
    fullscreenWithCinema: false,
    soundMood: 'lofi',
    soundVolume: 55,
  };

  // --- Contrôleur Radio Studio 24/7 sans pub ---
  let audioPlaying = false;
  let audioLoading = false;
  let audioStreamLabel = '';
  let audioError = null;

  function applyRemoteAudioState(state) {
    if (!state || typeof state !== 'object') return;
    audioPlaying = Boolean(state.playing);
    audioLoading = Boolean(state.loading);
    audioStreamLabel = typeof state.streamLabel === 'string' ? state.streamLabel : '';
    audioError = state.error || null;
    if (state.stationId && ALL_SOUND_MOODS.includes(state.stationId)) {
      prefs.soundMood = state.stationId;
    }
    if (Number.isFinite(Number(state.volume))) {
      prefs.soundVolume = Number(state.volume);
    }
    syncDockUI();
  }

  function startAmbientAudio(stationId = null) {
    const targetId = ALL_SOUND_MOODS.includes(stationId || prefs.soundMood)
      ? (stationId || prefs.soundMood)
      : 'lofi';
    prefs.soundMood = targetId;
    audioLoading = true;
    audioError = null;
    syncDockUI();
    try {
      chrome.runtime.sendMessage(
        { type: 'CINEMA_AUDIO_PLAY', stationId: targetId, volume: prefs.soundVolume },
        () => void chrome.runtime.lastError
      );
    } catch {
      audioLoading = false;
      syncDockUI();
    }
  }

  function stopAmbientAudio(updateUi = true) {
    audioPlaying = false;
    audioLoading = false;
    audioError = null;
    try {
      chrome.runtime.sendMessage({ type: 'CINEMA_AUDIO_STOP' }, () => void chrome.runtime.lastError);
    } catch {
      // Silencieux
    }
    if (updateUi) syncDockUI();
  }

  function switchNextRadioStream() {
    if (!audioPlaying && !audioLoading) {
      startAmbientAudio();
      return;
    }
    audioLoading = true;
    audioError = null;
    syncDockUI();
    try {
      chrome.runtime.sendMessage({ type: 'CINEMA_AUDIO_NEXT_STREAM' }, () => void chrome.runtime.lastError);
    } catch {
      audioLoading = false;
      syncDockUI();
    }
  }

  function updateAudioVolume() {
    try {
      chrome.runtime.sendMessage(
        { type: 'CINEMA_AUDIO_VOLUME', volume: prefs.soundVolume },
        () => void chrome.runtime.lastError
      );
    } catch {
      // Silencieux
    }
  }

  function isPageFullscreen() {
    return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  }

  async function togglePageFullscreen(forceState = null) {
    const currentlyFs = isPageFullscreen();
    const target = forceState === null ? !currentlyFs : Boolean(forceState);
    if (target === currentlyFs) return;

    try {
      if (target) {
        const root = document.documentElement;
        if (root.requestFullscreen) {
          await root.requestFullscreen();
        } else if (root.webkitRequestFullscreen) {
          await root.webkitRequestFullscreen();
        }
      } else if (document.exitFullscreen) {
        await document.exitFullscreen();
      } else if (document.webkitExitFullscreen) {
        await document.webkitExitFullscreen();
      }
    } catch {
      // Peut être bloqué hors geste utilisateur direct
    }
  }

  let backdropHost = null;
  let leftCurtain = null;
  let rightCurtain = null;
  let dockHost = null;
  let dockRoot = null;
  let ambientTimer = null;
  let layoutRaf = null;
  let lastAmbientRgb = [245, 184, 65];
  let sampleCanvas = null;

  function isTypingInField(target) {
    if (!target || typeof target !== 'object') return false;
    const tag = String(target.tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    if (target.isContentEditable) return true;
    return Boolean(target.closest?.('input, textarea, select, [contenteditable="true"], [contenteditable=""]'));
  }

  function getReaderImages() {
    const imgs = [];
    for (const img of document.querySelectorAll('img')) {
      const rect = img.getBoundingClientRect();
      if (rect.width >= 260 && rect.height >= 160 && rect.width <= window.innerWidth * 0.96) {
        imgs.push({ img, rect });
      }
    }
    return imgs;
  }

  function isLikelyComicReaderPage() {
    if (IGNORED_HOSTS.test(window.location.hostname)) return false;
    if (/\/(watch|video|episode|vostfr)\b/i.test(window.location.pathname) && !/\/scan/i.test(window.location.pathname)) {
      return false;
    }
    const imgs = getReaderImages();
    if (imgs.length >= 3) return true;
    const url = window.location.href.toLowerCase();
    if (/(chapter|chapitre|ch[-_/]?\d+|episode[-_]?no=\d+|\/scan\/|\/lecture\/)/i.test(url) && imgs.length >= 1) {
      return true;
    }
    return false;
  }

  function computeReaderColumnBounds() {
    const imgs = getReaderImages();
    if (imgs.length === 0) return null;

    // Filtre pour garder les planches centrées (ignore les pubs collées tout à gauche/droite)
    const vw = window.innerWidth;
    const centered = imgs.filter(({ rect }) => {
      const cx = rect.left + rect.width / 2;
      return Math.abs(cx - vw / 2) <= vw * 0.28;
    });
    const pool = centered.length >= 1 ? centered : imgs;

    const lefts = pool.map((x) => x.rect.left).sort((a, b) => a - b);
    const rights = pool.map((x) => x.rect.right).sort((a, b) => a - b);
    const mid = Math.floor(pool.length / 2);

    const medianLeft = lefts[mid];
    const medianRight = rights[mid];
    const width = medianRight - medianLeft;
    if (width < 220) return null;

    return { left: medianLeft, right: medianRight, width };
  }

  function hexToRgb(hex) {
    const clean = String(hex || '#12101a').replace('#', '');
    if (clean.length !== 6) return [18, 16, 26];
    return [
      parseInt(clean.slice(0, 2), 16) || 0,
      parseInt(clean.slice(2, 4), 16) || 0,
      parseInt(clean.slice(4, 6), 16) || 0,
    ];
  }

  function sampleVisiblePanelRgb() {
    const imgs = getReaderImages();
    if (imgs.length === 0) return null;
    const vh = window.innerHeight;
    const best = imgs
      .map(({ img, rect }) => {
        const visibleH = Math.max(0, Math.min(rect.bottom, vh) - Math.max(rect.top, 0));
        return { img, visibleH };
      })
      .sort((a, b) => b.visibleH - a.visibleH)[0];

    if (!best || best.visibleH < 60) return null;

    try {
      if (!sampleCanvas) {
        sampleCanvas = document.createElement('canvas');
        sampleCanvas.width = 6;
        sampleCanvas.height = 6;
      }
      const ctx = sampleCanvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(best.img, 0, 0, 6, 6);
      const data = ctx.getImageData(0, 0, 6, 6).data;
      let r = 0;
      let g = 0;
      let b = 0;
      let n = 0;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 128) continue;
        r += data[i];
        g += data[i + 1];
        b += data[i + 2];
        n++;
      }
      if (n === 0) return null;
      // Assombrit légèrement les planches trop blanches pour garder un vrai confort cinéma
      const avgR = Math.round(r / n);
      const avgG = Math.round(g / n);
      const avgB = Math.round(b / n);
      const lum = (avgR * 299 + avgG * 587 + avgB * 114) / 1000;
      const factor = lum > 170 ? 0.35 : lum > 110 ? 0.52 : 0.72;
      return [
        Math.max(18, Math.round(avgR * factor)),
        Math.max(18, Math.round(avgG * factor)),
        Math.max(24, Math.round(avgB * factor)),
      ];
    } catch {
      // Cross-origin canvas taint : repli doux sur halo ciné adaptatif par position de scroll
      const scrollRatio = Math.min(1, window.scrollY / Math.max(1, document.documentElement.scrollHeight - window.innerHeight));
      const warm = Math.round(135 + Math.sin(scrollRatio * Math.PI * 3) * 45);
      const cool = Math.round(75 + Math.cos(scrollRatio * Math.PI * 3) * 45);
      return [warm, Math.round(warm * 0.62), cool];
    }
  }

  function getCurtainBackground(side) {
    const edge = side === 'left' ? 'right' : 'left';
    switch (prefs.preset) {
      case 'ambient': {
        const [r, g, b] = lastAmbientRgb;
        return `radial-gradient(circle at ${side === 'left' ? '100%' : '0%'} 45%, rgba(${r}, ${g}, ${b}, 0.42) 0%, rgba(${Math.round(r * 0.35)}, ${Math.round(g * 0.35)}, ${Math.round(b * 0.42)}, 0.88) 42%, #07080d 92%)`;
      }
      case 'amber':
        return `radial-gradient(circle at ${side === 'left' ? '100%' : '0%'} 35%, rgba(217, 138, 28, 0.24) 0%, rgba(22, 18, 15, 0.96) 52%, #090a0e 100%)`;
      case 'midnight':
        return `linear-gradient(to ${edge}, #050812 0%, #0b1326 75%, #121f3d 100%)`;
      case 'sepia':
        return `linear-gradient(to ${edge}, #120e0a 0%, #1d1610 75%, #271e15 100%)`;
      case 'custom': {
        const [r, g, b] = hexToRgb(prefs.customColor);
        return `rgb(${r}, ${g}, ${b})`;
      }
      case 'obsidian':
      default:
        return '#07080b';
    }
  }

  function ensureBackdrop() {
    if (backdropHost) return;
    backdropHost = document.createElement('div');
    backdropHost.id = 'mt-cinema-backdrop-host';
    const shadow = backdropHost.attachShadow({ mode: 'closed' });

    const style = document.createElement('style');
    style.textContent = `
      .mt-curtain {
        position: fixed;
        top: 0;
        bottom: 0;
        z-index: 2147483640;
        pointer-events: none;
        opacity: 0;
        transition: opacity 0.28s ease, background 0.65s ease;
      }
      .mt-curtain.is-visible {
        opacity: var(--mt-cinema-opacity, 0.92);
      }
      .mt-curtain-left {
        left: 0;
        box-shadow: 18px 0 36px -8px rgba(0, 0, 0, 0.55);
      }
      .mt-curtain-right {
        right: 0;
        box-shadow: -18px 0 36px -8px rgba(0, 0, 0, 0.55);
      }
      @media (prefers-reduced-motion: reduce) {
        .mt-curtain {
          transition: none;
        }
      }
    `;

    leftCurtain = document.createElement('div');
    leftCurtain.className = 'mt-curtain mt-curtain-left';
    rightCurtain = document.createElement('div');
    rightCurtain.className = 'mt-curtain mt-curtain-right';

    shadow.append(style, leftCurtain, rightCurtain);
    document.documentElement.appendChild(backdropHost);
  }

  function updateBackdropLayout() {
    if (!cinemaActive || !leftCurtain || !rightCurtain) return;

    const bounds = computeReaderColumnBounds();
    const vw = window.innerWidth;
    const op = Math.max(0.4, Math.min(1, (Number(prefs.opacity) || 92) / 100));
    const margin = Number(prefs.margin) || 0;

    leftCurtain.style.setProperty('--mt-cinema-opacity', String(op));
    rightCurtain.style.setProperty('--mt-cinema-opacity', String(op));
    leftCurtain.style.background = getCurtainBackground('left');
    rightCurtain.style.background = getCurtainBackground('right');

    if (vw < 860 || !bounds || bounds.width >= vw * 0.94) {
      leftCurtain.style.width = '0px';
      rightCurtain.style.width = '0px';
      leftCurtain.classList.remove('is-visible');
      rightCurtain.classList.remove('is-visible');
      return;
    }

    const leftW = Math.max(0, Math.floor(bounds.left - margin));
    const rightW = Math.max(0, Math.floor(vw - bounds.right - margin));

    leftCurtain.style.width = `${leftW}px`;
    rightCurtain.style.width = `${rightW}px`;
    leftCurtain.classList.toggle('is-visible', leftW > 12);
    rightCurtain.classList.toggle('is-visible', rightW > 12);
  }

  function scheduleLayoutUpdate() {
    if (!cinemaActive || layoutRaf) return;
    layoutRaf = requestAnimationFrame(() => {
      layoutRaf = null;
      updateBackdropLayout();
    });
  }

  function startAmbientLoop() {
    stopAmbientLoop();
    if (!cinemaActive || prefs.preset !== 'ambient') return;
    const tick = () => {
      if (document.hidden || !cinemaActive || prefs.preset !== 'ambient') return;
      const rgb = sampleVisiblePanelRgb();
      if (rgb) {
        lastAmbientRgb = rgb;
        updateBackdropLayout();
      }
    };
    tick();
    ambientTimer = setInterval(tick, 1100);
  }

  function stopAmbientLoop() {
    if (ambientTimer) {
      clearInterval(ambientTimer);
      ambientTimer = null;
    }
  }

  async function savePrefs() {
    try {
      await chrome.storage.local.set({ [CINEMA_STORAGE_KEY]: prefs });
    } catch {
      // Silencieux
    }
  }

  function setCinemaActive(active, { fromUserGesture = false } = {}) {
    cinemaActive = Boolean(active);
    globalThis.__KUVIO_CINEMA_ACTIVE__ = cinemaActive;
    if (cinemaActive) {
      ensureBackdrop();
      updateBackdropLayout();
      startAmbientLoop();
      if (fromUserGesture && prefs.fullscreenWithCinema && !isPageFullscreen()) {
        togglePageFullscreen(true);
      }
    } else if (kind === 'close') {
      const l1 = document.createElementNS(ns, 'line');
      l1.setAttribute('x1', '6');
      l1.setAttribute('y1', '6');
      l1.setAttribute('x2', '18');
      l1.setAttribute('y2', '18');
      const l2 = document.createElementNS(ns, 'line');
      l2.setAttribute('x1', '18');
      l2.setAttribute('y1', '6');
      l2.setAttribute('x2', '6');
      l2.setAttribute('y2', '18');
      svg.append(l1, l2);
    } else {
      stopAmbientLoop();
      leftCurtain?.classList.remove('is-visible');
      rightCurtain?.classList.remove('is-visible');
      if (fromUserGesture && prefs.fullscreenWithCinema && isPageFullscreen()) {
        togglePageFullscreen(false);
      }
    }
    syncDockUI();
  }

  function createSvgIcon(kind) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.9');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    if (kind === 'cinema') {
      const r = document.createElementNS(ns, 'rect');
      r.setAttribute('x', '2');
      r.setAttribute('y', '5');
      r.setAttribute('width', '20');
      r.setAttribute('height', '14');
      r.setAttribute('rx', '2.5');
      const p1 = document.createElementNS(ns, 'path');
      p1.setAttribute('d', 'M7 5v14M17 5v14');
      svg.append(r, p1);
    } else if (kind === 'fs-enter') {
      const p = document.createElementNS(ns, 'path');
      p.setAttribute('d', 'M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3');
      svg.appendChild(p);
    } else if (kind === 'fs-exit') {
      const p = document.createElementNS(ns, 'path');
      p.setAttribute('d', 'M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3');
      svg.appendChild(p);
    } else if (kind === 'music') {
      const p = document.createElementNS(ns, 'path');
      p.setAttribute('d', 'M9 18V5l12-2v13');
      const c1 = document.createElementNS(ns, 'circle');
      c1.setAttribute('cx', '6');
      c1.setAttribute('cy', '18');
      c1.setAttribute('r', '3');
      const c2 = document.createElementNS(ns, 'circle');
      c2.setAttribute('cx', '18');
      c2.setAttribute('cy', '16');
      c2.setAttribute('r', '3');
      svg.append(p, c1, c2);
    } else if (kind === 'close') {
      const l1 = document.createElementNS(ns, 'line');
      l1.setAttribute('x1', '6');
      l1.setAttribute('y1', '6');
      l1.setAttribute('x2', '18');
      l1.setAttribute('y2', '18');
      const l2 = document.createElementNS(ns, 'line');
      l2.setAttribute('x1', '18');
      l2.setAttribute('y1', '6');
      l2.setAttribute('x2', '6');
      l2.setAttribute('y2', '18');
      svg.append(l1, l2);
    } else {
      const p = document.createElementNS(ns, 'path');
      p.setAttribute('d', 'M12 6V4m0 16v-2M4.93 7.93 3.51 6.51m16.98 10.98-1.42-1.42M6 12H4m16 0h-2M7.93 19.07l-1.42 1.42M19.07 7.93l1.42-1.42');
      const c = document.createElementNS(ns, 'circle');
      c.setAttribute('cx', '12');
      c.setAttribute('cy', '12');
      c.setAttribute('r', '3.5');
      svg.append(p, c);
    }
    return svg;
  }

  function syncDockUI() {
    if (!dockRoot) return;
    const pill = dockRoot.querySelector('.mt-cinema-pill');
    const pop = dockRoot.querySelector('.mt-cinema-popover');
    const btnMain = dockRoot.querySelector('.mt-cinema-toggle');
    const btnLauncher = dockRoot.querySelector('.mt-cinema-launcher');
    const btnHide = dockRoot.querySelector('.mt-cinema-hide');
    const btnFs = dockRoot.querySelector('.mt-cinema-fs');
    const btnSound = dockRoot.querySelector('.mt-cinema-sound');
    const titleEl = dockRoot.querySelector('.mt-pop-title');
    const btnConfig = dockRoot.querySelector('.mt-cinema-config');
    const opVal = dockRoot.querySelector('.mt-op-val');
    const opInput = dockRoot.querySelector('.mt-op-range');
    const marginVal = dockRoot.querySelector('.mt-margin-val');
    const marginInput = dockRoot.querySelector('.mt-margin-range');
    const volVal = dockRoot.querySelector('.mt-vol-val');
    const volInput = dockRoot.querySelector('.mt-vol-range');
    const customRow = dockRoot.querySelector('.mt-custom-row');
    const colorInput = dockRoot.querySelector('.mt-color-input');
    const autoCheck = dockRoot.querySelector('.mt-auto-check');
    const fsWithCheck = dockRoot.querySelector('.mt-fs-with-check');

    const fsActive = isPageFullscreen();
    const anyActive = cinemaActive || fsActive || audioPlaying || audioLoading;
    pill?.classList.toggle('is-active', anyActive && !hiddenByUser);
    pill?.classList.toggle('is-expanded', menuExpanded && !hiddenByUser);
    pill?.classList.toggle('is-popover-open', popoverOpen && !hiddenByUser);
    pill?.classList.toggle('is-hidden-peek', hiddenByUser);
    pop?.classList.toggle('is-open', popoverOpen && !hiddenByUser);
    if (btnLauncher) {
      btnLauncher.classList.toggle('is-launcher-active', anyActive);
      const lTip = hiddenByUser ? ct('show') : ct('title');
      btnLauncher.title = lTip;
      btnLauncher.setAttribute('aria-label', lTip);
    }
    if (btnHide) {
      btnHide.title = ct('hide');
      btnHide.setAttribute('aria-label', ct('hide'));
    }
      if (btnMain) {
      btnMain.classList.toggle('is-cinema-active', cinemaActive);
      btnMain.title = ct('toggleTip');
      btnMain.setAttribute('aria-label', ct('toggleTip'));
    }
    if (btnConfig) {
      btnConfig.title = ct('customizeTip');
      btnConfig.setAttribute('aria-label', ct('customizeTip'));
    }
    if (btnSound) {
      btnSound.classList.toggle('is-sound-active', audioPlaying || audioLoading);
      btnSound.title = ct('soundTip');
      btnSound.setAttribute('aria-label', ct('soundTip'));
    }
    if (btnFs) {
      const fsLabel = fsActive ? ct('exitFullscreenTip') : ct('fullscreenTip');
      btnFs.classList.toggle('is-fs-active', fsActive);
      btnFs.title = fsLabel;
      btnFs.setAttribute('aria-label', fsLabel);
      btnFs.replaceChildren(createSvgIcon(fsActive ? 'fs-exit' : 'fs-enter'));
    }
    if (titleEl) titleEl.textContent = ct('title');

    dockRoot.querySelectorAll('.mt-preset-btn').forEach((btn) => {
      const id = btn.dataset.preset;
      btn.classList.toggle('is-selected', prefs.preset === id);
      const lbl = btn.querySelector('.mt-preset-name');
      if (lbl) lbl.textContent = ct(id);
    });

    dockRoot.querySelectorAll('.mt-mood-btn').forEach((btn) => {
      const id = btn.dataset.mood;
      btn.classList.toggle('is-selected', prefs.soundMood === id && (audioPlaying || audioLoading));
      btn.classList.toggle('is-chosen', prefs.soundMood === id);
      btn.textContent = ct(id);
    });

    if (opVal) opVal.textContent = `${prefs.opacity}%`;
    if (opInput) opInput.value = String(prefs.opacity);
    if (marginVal) marginVal.textContent = `${prefs.margin > 0 ? '+' : ''}${prefs.margin}px`;
    if (marginInput) marginInput.value = String(prefs.margin);
    if (volVal) volVal.textContent = `${prefs.soundVolume}%`;
    if (volInput) volInput.value = String(prefs.soundVolume);
    if (customRow) customRow.style.display = prefs.preset === 'custom' ? 'flex' : 'none';
    if (colorInput) colorInput.value = prefs.customColor || '#12101a';
    if (autoCheck) autoCheck.checked = Boolean(prefs.autoEnable);
    if (fsWithCheck) fsWithCheck.checked = Boolean(prefs.fullscreenWithCinema);

    const lblOp = dockRoot.querySelector('[data-lbl="opacity"]');
    const lblMargin = dockRoot.querySelector('[data-lbl="margin"]');
    const lblColor = dockRoot.querySelector('[data-lbl="customColor"]');
    const lblAuto = dockRoot.querySelector('[data-lbl="autoEnable"]');
    const lblFsWith = dockRoot.querySelector('[data-lbl="fullscreenWithCinema"]');
    const lblSoundTitle = dockRoot.querySelector('[data-lbl="soundTitle"]');
    const lblVol = dockRoot.querySelector('[data-lbl="volume"]');
    const zenBtn = dockRoot.querySelector('.mt-zen-btn');
    const nextBtn = dockRoot.querySelector('.mt-next-stream-btn');
    const statusBadge = dockRoot.querySelector('.mt-sound-status');
    if (lblOp) lblOp.textContent = ct('opacity');
    if (lblMargin) lblMargin.textContent = ct('margin');
    if (lblColor) lblColor.textContent = ct('customColor');
    if (lblAuto) lblAuto.textContent = ct('autoEnable');
    if (lblFsWith) lblFsWith.textContent = ct('fullscreenWithCinema');
    if (lblSoundTitle) lblSoundTitle.textContent = ct('soundTitle');
    if (lblVol) lblVol.textContent = ct('volume');
    if (zenBtn) {
      const zenSelected = prefs.soundMood === 'zen' && (audioPlaying || audioLoading);
      zenBtn.classList.toggle('is-selected', zenSelected);
      zenBtn.classList.toggle('is-chosen', prefs.soundMood === 'zen');
      zenBtn.textContent = `✦ ${ct('zen')}`;
    }
    if (nextBtn) {
      nextBtn.textContent = `↻ ${ct('nextStream')}`;
      nextBtn.disabled = !audioPlaying && !audioLoading;
    }
    if (statusBadge) {
      if (audioError) {
        statusBadge.textContent = ct('liveErr');
        statusBadge.className = 'mt-sound-status is-err';
      } else if (audioLoading) {
        statusBadge.textContent = ct('liveLoading');
        statusBadge.className = 'mt-sound-status is-loading';
      } else if (audioPlaying) {
        statusBadge.textContent = `● ${audioStreamLabel || ct('livePlaying')}`;
        statusBadge.className = 'mt-sound-status is-live';
      } else if (kind === 'close') {
      const l1 = document.createElementNS(ns, 'line');
      l1.setAttribute('x1', '6');
      l1.setAttribute('y1', '6');
      l1.setAttribute('x2', '18');
      l1.setAttribute('y2', '18');
      const l2 = document.createElementNS(ns, 'line');
      l2.setAttribute('x1', '18');
      l2.setAttribute('y1', '6');
      l2.setAttribute('x2', '6');
      l2.setAttribute('y2', '18');
      svg.append(l1, l2);
    } else {
        statusBadge.textContent = 'Alt + M';
        statusBadge.className = 'mt-sound-status';
      }
    }
  }

  function createDock() {
    if (dockHost) return;
    dockHost = document.createElement('div');
    dockHost.id = 'mt-cinema-dock-host';
    dockRoot = dockHost.attachShadow({ mode: 'closed' });

    const style = document.createElement('style');
    style.textContent = `
      .mt-cinema-wrap {
        position: fixed;
        bottom: 66px;
        right: 20px;
        z-index: 2147483646;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        color: #f4f4f6;
        user-select: none;
      }
      .mt-cinema-pill {
        display: flex;
        align-items: center;
        gap: 5px;
        background: rgba(11, 12, 16, 0.90);
        backdrop-filter: blur(10px);
        border: 1px solid rgba(255, 255, 255, 0.12);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
        border-radius: 999px;
        padding: 4px 6px;
        opacity: 0.45;
        transition: opacity 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
      }
      .mt-cinema-pill:hover,
      .mt-cinema-pill.is-active {
        opacity: 1;
      }
      .mt-cinema-pill.is-active {
        border-color: rgba(245, 184, 65, 0.65);
        box-shadow: 0 8px 26px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(245, 184, 65, 0.2);
      }
      .mt-cinema-options {
        display: none;
        align-items: center;
        gap: 5px;
      }
      .mt-cinema-launcher {
        display: flex;
      }
      .mt-cinema-launcher.is-launcher-active {
        background: #f5b841;
        color: #0b0c10;
      }
      .mt-cinema-pill:not(.is-hidden-peek):hover .mt-cinema-launcher,
      .mt-cinema-pill.is-expanded .mt-cinema-launcher,
      .mt-cinema-pill.is-popover-open .mt-cinema-launcher {
        display: none;
      }
      .mt-cinema-pill:not(.is-hidden-peek):hover .mt-cinema-options,
      .mt-cinema-pill.is-expanded .mt-cinema-options,
      .mt-cinema-pill.is-popover-open .mt-cinema-options {
        display: flex;
      }
      .mt-cinema-pill.is-hidden-peek {
        opacity: 0;
        background: transparent;
        border-color: transparent;
        box-shadow: none;
        backdrop-filter: none;
        -webkit-backdrop-filter: none;
      }
      .mt-cinema-pill.is-hidden-peek .mt-cinema-options {
        display: none !important;
      }
      .mt-cinema-pill.is-hidden-peek:hover,
      .mt-cinema-pill.is-hidden-peek:focus-within {
        opacity: 0.94;
        background: rgba(11, 12, 16, 0.90);
        border-color: rgba(245, 184, 65, 0.60);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
      }
      .mt-cinema-hide {
        background: transparent;
        color: #8b93a7;
      }
      .mt-cinema-hide:hover {
        background: rgba(255, 255, 255, 0.12);
        color: #f4f4f6;
      }
      .mt-icon-btn {
        all: unset;
        box-sizing: border-box;
        width: 28px;
        height: 28px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        color: #d4d7e0;
        background: rgba(255, 255, 255, 0.06);
        transition: background 0.15s ease, color 0.15s ease, transform 0.1s ease;
      }
      .mt-icon-btn:hover {
        background: rgba(255, 255, 255, 0.14);
        color: #ffffff;
      }
      .mt-icon-btn:active {
        transform: scale(0.94);
      }
      .mt-cinema-toggle.is-cinema-active,
      .mt-cinema-fs.is-fs-active,
      .mt-cinema-sound.is-sound-active {
        background: #f5b841;
        color: #0b0c10;
      }
      .mt-sound-box {
        display: flex;
        flex-direction: column;
        gap: 7px;
        padding-top: 8px;
        border-top: 1px solid rgba(255, 255, 255, 0.08);
      }
      .mt-sound-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 11px;
        font-weight: 700;
        color: #d4d7e0;
      }
      .mt-moods-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 4px;
      }
      .mt-sound-status {
        font-size: 9.5px;
        font-weight: 700;
        color: #a8adb9;
        background: rgba(255, 255, 255, 0.07);
        border: 1px solid rgba(255, 255, 255, 0.1);
        padding: 2px 6px;
        border-radius: 5px;
        max-width: 122px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .mt-sound-status.is-live {
        color: #6ee7b7;
        background: rgba(16, 185, 129, 0.15);
        border-color: rgba(16, 185, 129, 0.35);
      }
      .mt-sound-status.is-loading {
        color: #fcd34d;
        background: rgba(245, 184, 65, 0.14);
        border-color: rgba(245, 184, 65, 0.32);
      }
      .mt-sound-status.is-err {
        color: #f87171;
        background: rgba(239, 68, 68, 0.14);
        border-color: rgba(239, 68, 68, 0.32);
      }
      .mt-sound-extra-row {
        display: flex;
        gap: 5px;
      }
      .mt-zen-btn,
      .mt-next-stream-btn {
        all: unset;
        box-sizing: border-box;
        flex: 1;
        text-align: center;
        padding: 5px 6px;
        border-radius: 7px;
        font-size: 10px;
        font-weight: 650;
        color: #a8adb9;
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.09);
        cursor: pointer;
        transition: all 0.15s ease;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .mt-zen-btn:hover,
      .mt-next-stream-btn:hover:not(:disabled) {
        color: #ffffff;
        border-color: rgba(245, 184, 65, 0.45);
      }
      .mt-zen-btn.is-chosen {
        border-color: rgba(245, 184, 65, 0.45);
        color: #f4f4f6;
      }
      .mt-zen-btn.is-selected {
        background: rgba(16, 185, 129, 0.16);
        border-color: rgba(16, 185, 129, 0.55);
        color: #6ee7b7;
      }
      .mt-next-stream-btn:disabled {
        opacity: 0.4;
        cursor: default;
      }
      .mt-mood-btn {
        all: unset;
        box-sizing: border-box;
        text-align: center;
        padding: 5px 2px;
        border-radius: 7px;
        font-size: 10px;
        font-weight: 650;
        color: #a8adb9;
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.08);
        cursor: pointer;
        transition: all 0.14s ease;
      }
      .mt-mood-btn:hover {
        color: #ffffff;
        border-color: rgba(245, 184, 65, 0.45);
      }
      .mt-mood-btn.is-chosen {
        border-color: rgba(245, 184, 65, 0.5);
        color: #f4f4f6;
      }
      .mt-mood-btn.is-selected {
        background: rgba(245, 184, 65, 0.18);
        border-color: #f5b841;
        color: #fcd34d;
      }
      .mt-icon-btn svg {
        width: 14px;
        height: 14px;
        display: block;
      }
      .mt-cinema-popover {
        position: absolute;
        bottom: 44px;
        right: 0;
        width: 236px;
        padding: 12px;
        border-radius: 13px;
        background: rgba(16, 18, 25, 0.96);
        backdrop-filter: blur(12px);
        border: 1px solid rgba(255, 255, 255, 0.12);
        box-shadow: 0 16px 38px rgba(0, 0, 0, 0.65);
        display: none;
        flex-direction: column;
        gap: 10px;
      }
      .mt-cinema-popover.is-open {
        display: flex;
      }
      .mt-pop-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
      }
      .mt-pop-title {
        font-size: 12.5px;
        font-weight: 750;
        color: #f4f4f6;
      }
      .mt-pop-kbd {
        font-size: 10px;
        font-weight: 700;
        color: #a8adb9;
        background: rgba(255, 255, 255, 0.07);
        border: 1px solid rgba(255, 255, 255, 0.1);
        padding: 2px 6px;
        border-radius: 5px;
      }
      .mt-presets-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 6px;
      }
      .mt-preset-btn {
        all: unset;
        box-sizing: border-box;
        cursor: pointer;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        padding: 6px 4px;
        border-radius: 8px;
        background: rgba(255, 255, 255, 0.04);
        border: 1px solid rgba(255, 255, 255, 0.08);
        transition: border-color 0.15s ease, background 0.15s ease;
      }
      .mt-preset-btn:hover {
        background: rgba(255, 255, 255, 0.09);
        border-color: rgba(245, 184, 65, 0.45);
      }
      .mt-preset-btn.is-selected {
        background: rgba(245, 184, 65, 0.14);
        border-color: #f5b841;
      }
      .mt-preset-swatch {
        width: 24px;
        height: 24px;
        border-radius: 50%;
        border: 1px solid rgba(255, 255, 255, 0.22);
      }
      .mt-preset-name {
        font-size: 10px;
        font-weight: 600;
        color: #d4d7e0;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        max-width: 100%;
      }
      .mt-preset-btn.is-selected .mt-preset-name {
        color: #fcd34d;
      }
      .mt-slider-row {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .mt-slider-head {
        display: flex;
        justify-content: space-between;
        font-size: 11px;
        color: #a8adb9;
        font-weight: 600;
      }
      .mt-slider-val {
        color: #f5b841;
        font-variant-numeric: tabular-nums;
      }
      input[type="range"] {
        width: 100%;
        accent-color: #f5b841;
        cursor: pointer;
        margin: 0;
      }
      .mt-custom-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 11px;
        color: #a8adb9;
        font-weight: 600;
      }
      .mt-color-input {
        width: 34px;
        height: 24px;
        border: 1px solid rgba(255, 255, 255, 0.2);
        border-radius: 6px;
        background: transparent;
        cursor: pointer;
        padding: 0;
      }
      .mt-auto-row {
        display: flex;
        align-items: center;
        gap: 7px;
        font-size: 11px;
        color: #d4d7e0;
        cursor: pointer;
        padding-top: 6px;
        border-top: 1px solid rgba(255, 255, 255, 0.08);
      }
      .mt-auto-check {
        accent-color: #f5b841;
        cursor: pointer;
        margin: 0;
      }
      .mt-icon-btn:focus-visible,
      .mt-preset-btn:focus-visible,
      .mt-mood-btn:focus-visible,
      .mt-zen-btn:focus-visible,
      .mt-next-stream-btn:focus-visible {
        outline: 2px solid #f5b841;
        outline-offset: 2px;
      }
      @media (prefers-reduced-motion: reduce) {
        .mt-cinema-pill,
        .mt-icon-btn,
        .mt-zen-btn,
        .mt-next-stream-btn,
        .mt-mood-btn,
        .mt-preset-btn {
          transition: none;
        }
        .mt-icon-btn:active {
          transform: none;
        }
      }
    `;

    const wrap = document.createElement('div');
    wrap.className = 'mt-cinema-wrap';

    // Popover de personnalisation
    const pop = document.createElement('div');
    pop.className = 'mt-cinema-popover';

    const head = document.createElement('div');
    head.className = 'mt-pop-head';
    const titleEl = document.createElement('span');
    titleEl.className = 'mt-pop-title';
    const kbd = document.createElement('span');
    kbd.className = 'mt-pop-kbd';
    kbd.textContent = 'Alt + C';
    head.append(titleEl, kbd);

    const grid = document.createElement('div');
    grid.className = 'mt-presets-grid';
    for (const p of PRESETS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mt-preset-btn';
      btn.dataset.preset = p.id;
      const sw = document.createElement('span');
      sw.className = 'mt-preset-swatch';
      sw.style.background = p.preview;
      const nm = document.createElement('span');
      nm.className = 'mt-preset-name';
      btn.append(sw, nm);
      btn.addEventListener('click', () => {
        prefs.preset = p.id;
        if (!cinemaActive) setCinemaActive(true);
        else {
          updateBackdropLayout();
          startAmbientLoop();
        }
        savePrefs();
        syncDockUI();
      });
      grid.appendChild(btn);
    }

    const customRow = document.createElement('label');
    customRow.className = 'mt-custom-row';
    const customLbl = document.createElement('span');
    customLbl.dataset.lbl = 'customColor';
    const colorInput = document.createElement('input');
    colorInput.type = 'color';
    colorInput.className = 'mt-color-input';
    colorInput.addEventListener('input', () => {
      prefs.customColor = colorInput.value;
      prefs.preset = 'custom';
      if (!cinemaActive) setCinemaActive(true);
      else updateBackdropLayout();
      savePrefs();
    });
    customRow.append(customLbl, colorInput);

    // Slider Opacité
    const opRow = document.createElement('div');
    opRow.className = 'mt-slider-row';
    const opHead = document.createElement('div');
    opHead.className = 'mt-slider-head';
    const opLbl = document.createElement('span');
    opLbl.dataset.lbl = 'opacity';
    const opVal = document.createElement('span');
    opVal.className = 'mt-slider-val mt-op-val';
    opHead.append(opLbl, opVal);
    const opRange = document.createElement('input');
    opRange.type = 'range';
    opRange.min = '40';
    opRange.max = '100';
    opRange.step = '2';
    opRange.className = 'mt-op-range';
    opRange.addEventListener('input', () => {
      prefs.opacity = Number(opRange.value);
      opVal.textContent = `${prefs.opacity}%`;
      if (cinemaActive) updateBackdropLayout();
    });
    opRange.addEventListener('change', savePrefs);
    opRow.append(opHead, opRange);

    // Slider Cadrage
    const mRow = document.createElement('div');
    mRow.className = 'mt-slider-row';
    const mHead = document.createElement('div');
    mHead.className = 'mt-slider-head';
    const mLbl = document.createElement('span');
    mLbl.dataset.lbl = 'margin';
    const mVal = document.createElement('span');
    mVal.className = 'mt-slider-val mt-margin-val';
    mHead.append(mLbl, mVal);
    const mRange = document.createElement('input');
    mRange.type = 'range';
    mRange.min = '-40';
    mRange.max = '60';
    mRange.step = '4';
    mRange.className = 'mt-margin-range';
    mRange.addEventListener('input', () => {
      prefs.margin = Number(mRange.value);
      mVal.textContent = `${prefs.margin > 0 ? '+' : ''}${prefs.margin}px`;
      if (cinemaActive) updateBackdropLayout();
    });
    mRange.addEventListener('change', savePrefs);
    mRow.append(mHead, mRange);

    // Auto-activation + Plein écran avec Cinéma
    const autoRow = document.createElement('label');
    autoRow.className = 'mt-auto-row';
    const autoCheck = document.createElement('input');
    autoCheck.type = 'checkbox';
    autoCheck.className = 'mt-auto-check';
    autoCheck.addEventListener('change', () => {
      prefs.autoEnable = autoCheck.checked;
      savePrefs();
    });
    const autoLbl = document.createElement('span');
    autoLbl.dataset.lbl = 'autoEnable';
    autoRow.append(autoCheck, autoLbl);

    const fsWithRow = document.createElement('label');
    fsWithRow.className = 'mt-auto-row';
    fsWithRow.style.borderTop = 'none';
    fsWithRow.style.paddingTop = '0';
    const fsWithCheck = document.createElement('input');
    fsWithCheck.type = 'checkbox';
    fsWithCheck.className = 'mt-fs-with-check';
    fsWithCheck.addEventListener('change', () => {
      prefs.fullscreenWithCinema = fsWithCheck.checked;
      savePrefs();
    });
    const fsWithLbl = document.createElement('span');
    fsWithLbl.dataset.lbl = 'fullscreenWithCinema';
    fsWithRow.append(fsWithCheck, fsWithLbl);

    // Section Radio lecture 24/7 (6 vraies ambiances + layer pluie superposable)
    const soundBox = document.createElement('div');
    soundBox.className = 'mt-sound-box';
    const soundHead = document.createElement('div');
    soundHead.className = 'mt-sound-head';
    const soundTitle = document.createElement('span');
    soundTitle.dataset.lbl = 'soundTitle';
    const statusBadge = document.createElement('span');
    statusBadge.className = 'mt-sound-status';
    statusBadge.textContent = 'Alt + M';
    soundHead.append(soundTitle, statusBadge);

    const moodsGrid = document.createElement('div');
    moodsGrid.className = 'mt-moods-grid';
    for (const mood of SOUND_MOODS) {
      const mBtn = document.createElement('button');
      mBtn.type = 'button';
      mBtn.className = 'mt-mood-btn';
      mBtn.dataset.mood = mood;
      mBtn.addEventListener('click', () => {
        if (prefs.soundMood === mood && (audioPlaying || audioLoading)) {
          stopAmbientAudio();
        } else if (kind === 'close') {
      const l1 = document.createElementNS(ns, 'line');
      l1.setAttribute('x1', '6');
      l1.setAttribute('y1', '6');
      l1.setAttribute('x2', '18');
      l1.setAttribute('y2', '18');
      const l2 = document.createElementNS(ns, 'line');
      l2.setAttribute('x1', '18');
      l2.setAttribute('y1', '6');
      l2.setAttribute('x2', '6');
      l2.setAttribute('y2', '18');
      svg.append(l1, l2);
    } else {
          prefs.soundMood = mood;
          savePrefs();
          startAmbientAudio(mood);
        }
      });
      moodsGrid.appendChild(mBtn);
    }

    const volRow = document.createElement('div');
    volRow.className = 'mt-slider-row';
    const volHead = document.createElement('div');
    volHead.className = 'mt-slider-head';
    const volLbl = document.createElement('span');
    volLbl.dataset.lbl = 'volume';
    const volVal = document.createElement('span');
    volVal.className = 'mt-slider-val mt-vol-val';
    volHead.append(volLbl, volVal);
    const volRange = document.createElement('input');
    volRange.type = 'range';
    volRange.min = '5';
    volRange.max = '100';
    volRange.step = '5';
    volRange.className = 'mt-vol-range';
    volRange.addEventListener('input', () => {
      prefs.soundVolume = Number(volRange.value);
      volVal.textContent = `${prefs.soundVolume}%`;
      updateAudioVolume();
    });
    volRange.addEventListener('change', savePrefs);
    volRow.append(volHead, volRange);

    const extraRow = document.createElement('div');
    extraRow.className = 'mt-sound-extra-row';

    const zenBtn = document.createElement('button');
    zenBtn.type = 'button';
    zenBtn.className = 'mt-zen-btn';
    zenBtn.addEventListener('click', () => {
      if (prefs.soundMood === 'zen' && (audioPlaying || audioLoading)) {
        stopAmbientAudio();
      } else if (kind === 'close') {
      const l1 = document.createElementNS(ns, 'line');
      l1.setAttribute('x1', '6');
      l1.setAttribute('y1', '6');
      l1.setAttribute('x2', '18');
      l1.setAttribute('y2', '18');
      const l2 = document.createElementNS(ns, 'line');
      l2.setAttribute('x1', '18');
      l2.setAttribute('y1', '6');
      l2.setAttribute('x2', '6');
      l2.setAttribute('y2', '18');
      svg.append(l1, l2);
    } else {
        prefs.soundMood = 'zen';
        savePrefs();
        startAmbientAudio('zen');
      }
    });

    const nextStreamBtn = document.createElement('button');
    nextStreamBtn.type = 'button';
    nextStreamBtn.className = 'mt-next-stream-btn';
    nextStreamBtn.addEventListener('click', switchNextRadioStream);

    extraRow.append(zenBtn, nextStreamBtn);
    soundBox.append(soundHead, moodsGrid, extraRow, volRow);

    pop.append(head, grid, customRow, opRow, mRow, soundBox, autoRow, fsWithRow);

    // Pilule flottante compacte (1 bouton de base -> s'ouvre au survol/clic vers les 4 options + masquer)
    const pill = document.createElement('div');
    pill.className = 'mt-cinema-pill';

    const btnLauncher = document.createElement('button');
    btnLauncher.type = 'button';
    btnLauncher.className = 'mt-icon-btn mt-cinema-launcher';
    btnLauncher.appendChild(createSvgIcon('cinema'));
    btnLauncher.addEventListener('click', (e) => {
      e.stopPropagation();
      if (hiddenByUser) hiddenByUser = false;
      menuExpanded = true;
      syncDockUI();
    });

    const optionsWrap = document.createElement('div');
    optionsWrap.className = 'mt-cinema-options';

    const btnToggle = document.createElement('button');
    btnToggle.type = 'button';
    btnToggle.className = 'mt-icon-btn mt-cinema-toggle';
    btnToggle.appendChild(createSvgIcon('cinema'));
    btnToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      setCinemaActive(!cinemaActive, { fromUserGesture: true });
    });

    const btnSound = document.createElement('button');
    btnSound.type = 'button';
    btnSound.className = 'mt-icon-btn mt-cinema-sound';
    btnSound.appendChild(createSvgIcon('music'));
    btnSound.addEventListener('click', (e) => {
      e.stopPropagation();
      if (audioPlaying || audioLoading) stopAmbientAudio();
      else startAmbientAudio();
    });

    const btnFs = document.createElement('button');
    btnFs.type = 'button';
    btnFs.className = 'mt-icon-btn mt-cinema-fs';
    btnFs.appendChild(createSvgIcon('fs-enter'));
    btnFs.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!cinemaActive && !isPageFullscreen()) {
        setCinemaActive(true);
      }
      togglePageFullscreen();
    });

    const btnConfig = document.createElement('button');
    btnConfig.type = 'button';
    btnConfig.className = 'mt-icon-btn mt-cinema-config';
    btnConfig.appendChild(createSvgIcon('tune'));
    btnConfig.addEventListener('click', (e) => {
      e.stopPropagation();
      menuExpanded = true;
      popoverOpen = !popoverOpen;
      syncDockUI();
    });

    const btnHide = document.createElement('button');
    btnHide.type = 'button';
    btnHide.className = 'mt-icon-btn mt-cinema-hide';
    btnHide.appendChild(createSvgIcon('close'));
    btnHide.addEventListener('click', (e) => {
      e.stopPropagation();
      hiddenByUser = true;
      menuExpanded = false;
      popoverOpen = false;
      syncDockUI();
    });

    optionsWrap.append(btnToggle, btnSound, btnFs, btnConfig, btnHide);
    pill.append(btnLauncher, optionsWrap);
    wrap.append(pop, pill);
    dockRoot.append(style, wrap);
    document.documentElement.appendChild(dockHost);
    syncDockUI();
  }

  function destroyAll({ stopMusic = false } = {}) {
    if (stopMusic) {
      stopAmbientAudio(false);
    }
    setCinemaActive(false);
    popoverOpen = false;
    menuExpanded = false;
    hiddenByUser = false;
    dockHost?.remove();
    dockHost = null;
    dockRoot = null;
    backdropHost?.remove();
    backdropHost = null;
    leftCurtain = null;
    rightCurtain = null;
  }

  function notifyReaderActive() {
    try {
      chrome.runtime.sendMessage({ type: 'CINEMA_READER_ACTIVE' }, () => void chrome.runtime.lastError);
    } catch {
      // Silencieux
    }
  }

  function tryMount() {
    if (!featureEnabled) return;
    if (!isLikelyComicReaderPage()) return;
    createDock();
    notifyReaderActive();
    if (prefs.autoEnable && !cinemaActive) {
      setCinemaActive(true);
    } else if (!cinemaActive) {
      try {
        const rawCarry = sessionStorage.getItem('kuvio_binge_carry_v1');
        if (rawCarry) {
          const carry = JSON.parse(rawCarry);
          if (carry && Date.now() - (Number(carry.ts) || 0) < 30000 && carry.cinema) {
            sessionStorage.setItem(
              'kuvio_binge_carry_v1',
              JSON.stringify({ ...carry, cinema: false })
            );
            setCinemaActive(true);
          }
        }
      } catch {
        // Silencieux
      }
    }
  }

  // Raccourcis clavier Alt + C (Cinéma) et Alt + F (Plein écran)
  document.addEventListener('keydown', (e) => {
    if (!featureEnabled || !dockHost) return;
    if (isTypingInField(e.target)) return;
    if (e.altKey && !e.ctrlKey && !e.metaKey) {
      const k = e.key.toLowerCase();
      if (k === 'c') {
        e.preventDefault();
        setCinemaActive(!cinemaActive, { fromUserGesture: true });
      } else if (k === 'f') {
        e.preventDefault();
        if (!cinemaActive && !isPageFullscreen()) setCinemaActive(true);
        togglePageFullscreen();
      } else if (k === 'm') {
        e.preventDefault();
        if (audioPlaying || audioLoading) stopAmbientAudio();
        else startAmbientAudio();
      }
    }
  });

  const onFsChange = () => {
    syncDockUI();
    scheduleLayoutUpdate();
    setTimeout(scheduleLayoutUpdate, 250);
  };
  document.addEventListener('fullscreenchange', onFsChange);
  document.addEventListener('webkitfullscreenchange', onFsChange);

  // Ferme le popover et replie le menu au clic à l'extérieur
  document.addEventListener('click', (e) => {
    if (!popoverOpen && !menuExpanded) return;
    if (dockHost && (e.target === dockHost || dockHost.contains(e.target))) return;
    popoverOpen = false;
    menuExpanded = false;
    syncDockUI();
  });

  window.addEventListener('resize', scheduleLayoutUpdate, { passive: true });
  window.addEventListener('scroll', scheduleLayoutUpdate, { passive: true });
  window.addEventListener('pagehide', () => {
    if (audioPlaying || audioLoading) {
      try {
        chrome.runtime.sendMessage({ type: 'CINEMA_READER_UNLOAD' }, () => void chrome.runtime.lastError);
      } catch {
        // Silencieux
      }
    }
  });

  try {
    chrome.storage?.onChanged?.addListener((changes, area) => {
      if (area !== 'local') return;
      if (changes.settings_v1?.newValue) {
        const next = changes.settings_v1.newValue;
        if (next.language && CINEMA_I18N[next.language]) {
          currentLang = next.language;
          syncDockUI();
        }
        const nextEnabled = next.cinemaModeEnabled !== false;
        if (nextEnabled !== featureEnabled) {
          featureEnabled = nextEnabled;
          if (!featureEnabled) destroyAll({ stopMusic: true });
          else tryMount();
        }
      }
      if (changes[CINEMA_AUDIO_STATE_KEY]?.newValue) {
        applyRemoteAudioState(changes[CINEMA_AUDIO_STATE_KEY].newValue);
      }
      if (changes[CINEMA_STORAGE_KEY]?.newValue) {
        prefs = { ...prefs, ...changes[CINEMA_STORAGE_KEY].newValue };
        syncDockUI();
        if (cinemaActive) {
          updateBackdropLayout();
          startAmbientLoop();
        }
      }
    });
  } catch {
    // Extension context invalidated
  }

  async function init() {
    try {
      const res = await chrome.storage.local.get(['settings_v1', CINEMA_STORAGE_KEY]);
      const settings = res?.settings_v1 || {};
      if (settings.language && CINEMA_I18N[settings.language]) {
        currentLang = settings.language;
      }
      featureEnabled = settings.cinemaModeEnabled !== false;
      if (res?.[CINEMA_STORAGE_KEY] && typeof res[CINEMA_STORAGE_KEY] === 'object') {
        prefs = { ...prefs, ...res[CINEMA_STORAGE_KEY] };
        if (!ALL_SOUND_MOODS.includes(prefs.soundMood)) prefs.soundMood = 'lofi';
      }
      chrome.runtime.sendMessage({ type: 'CINEMA_AUDIO_GET_STATE' }, (reply) => {
        if (!chrome.runtime.lastError && reply?.ok && reply.state) {
          applyRemoteAudioState(reply.state);
        }
      });
    } catch {
      // Valeurs par défaut
    }

    if (!featureEnabled) return;

    // Essaie rapidement (250ms) puis après chargement des planches lazy-loaded
    setTimeout(tryMount, 250);
    setTimeout(tryMount, 900);
    setTimeout(tryMount, 2400);

    let lastUrl = window.location.href;
    if (document.body) {
      new MutationObserver(() => {
        if (window.location.href !== lastUrl) {
          lastUrl = window.location.href;
          setTimeout(() => {
            if (!isLikelyComicReaderPage()) {
              destroyAll();
              if (audioPlaying || audioLoading) {
                try {
                  chrome.runtime.sendMessage({ type: 'CINEMA_READER_LEFT' }, () => void chrome.runtime.lastError);
                } catch {
                  // Silencieux
                }
              }
            } else if (kind === 'close') {
      const l1 = document.createElementNS(ns, 'line');
      l1.setAttribute('x1', '6');
      l1.setAttribute('y1', '6');
      l1.setAttribute('x2', '18');
      l1.setAttribute('y2', '18');
      const l2 = document.createElementNS(ns, 'line');
      l2.setAttribute('x1', '18');
      l2.setAttribute('y1', '6');
      l2.setAttribute('x2', '6');
      l2.setAttribute('y2', '18');
      svg.append(l1, l2);
    } else {
              tryMount();
              scheduleLayoutUpdate();
            }
          }, 900);
        } else if (!dockHost) {
          tryMount();
        } else if (cinemaActive) {
          scheduleLayoutUpdate();
        }
      }).observe(document.body, { childList: true, subtree: true });
    }
  }

  init();
})();
