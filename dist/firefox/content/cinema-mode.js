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
    },
  };

  const SOUND_MOODS = ['chill', 'epic', 'sad', 'mystic', 'tension', 'rain'];

  const SOUND_I18N = {
    en: { soundTip: 'Ambient music (Alt + M)', soundTitle: 'Background music', chill: 'Chill', epic: 'Epic', sad: 'Sad', mystic: 'Mystic', tension: 'Suspense', rain: 'Rain', volume: 'Volume', lofiLive: 'Lofi Girl Live' },
    fr: { soundTip: "Musique d'ambiance (Alt + M)", soundTitle: 'Ambiance sonore', chill: 'Chill', epic: 'Épique', sad: 'Triste', mystic: 'Mystique', tension: 'Suspense', rain: 'Pluie', volume: 'Volume', lofiLive: 'Lofi Girl Live' },
    zh: { soundTip: '背景氛围音乐 (Alt + M)', soundTitle: '背景音乐', chill: '轻松', epic: '史诗', sad: '伤感', mystic: '奇幻', tension: '悬疑', rain: '雨声', volume: '音量', lofiLive: 'Lofi Girl 直播' },
    es: { soundTip: 'Música ambiental (Alt + M)', soundTitle: 'Música de fondo', chill: 'Chill', epic: 'Épica', sad: 'Triste', mystic: 'Mística', tension: 'Tensión', rain: 'Lluvia', volume: 'Volumen', lofiLive: 'Lofi Girl Live' },
    ar: { soundTip: 'موسيقى خلفية (Alt + M)', soundTitle: 'موسيقى الأجواء', chill: 'هادئ', epic: 'ملحمي', sad: 'حزين', mystic: 'خيالي', tension: 'تشويق', rain: 'مطر', volume: 'الصوت', lofiLive: 'بث Lofi Girl' },
    pt: { soundTip: 'Música ambiente (Alt + M)', soundTitle: 'Música de fundo', chill: 'Chill', epic: 'Épica', sad: 'Triste', mystic: 'Mística', tension: 'Suspense', rain: 'Chuva', volume: 'Volume', lofiLive: 'Lofi Girl Live' },
    id: { soundTip: 'Musik latar (Alt + M)', soundTitle: 'Musik suasana', chill: 'Santai', epic: 'Epik', sad: 'Sedih', mystic: 'Fantasi', tension: 'Tegang', rain: 'Hujan', volume: 'Volume', lofiLive: 'Lofi Girl Live' },
    ja: { soundTip: 'BGM再生 (Alt + M)', soundTitle: '読書BGM', chill: 'チル', epic: '壮大', sad: '切ない', mystic: '幻想', tension: '緊張', rain: '雨音', volume: '音量', lofiLive: 'Lofi Girl ライブ' },
    ru: { soundTip: 'Фоновая музыка (Alt + M)', soundTitle: 'Атмосферный звук', chill: 'Чилл', epic: 'Эпик', sad: 'Грусть', mystic: 'Фэнтези', tension: 'Саспенс', rain: 'Дождь', volume: 'Громкость', lofiLive: 'Lofi Girl Live' },
    de: { soundTip: 'Hintergrundmusik (Alt + M)', soundTitle: 'Ambiente-Sound', chill: 'Chill', epic: 'Episch', sad: 'Traurig', mystic: 'Mystisch', tension: 'Spannung', rain: 'Regen', volume: 'Lautstärke', lofiLive: 'Lofi Girl Live' },
    it: { soundTip: 'Musica di sottofondo (Alt + M)', soundTitle: 'Atmosfera sonora', chill: 'Chill', epic: 'Epica', sad: 'Triste', mystic: 'Mistica', tension: 'Suspense', rain: 'Pioggia', volume: 'Volume', lofiLive: 'Lofi Girl Live' },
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
  let prefs = {
    preset: 'obsidian',
    opacity: 92,
    margin: 0,
    customColor: '#12101a',
    autoEnable: false,
    fullscreenWithCinema: false,
    soundMood: 'chill',
    soundVolume: 45,
  };

  // --- Moteur audio procédural libre de droits (100% hors-ligne, Web Audio API) ---
  let audioCtx = null;
  let audioMaster = null;
  let audioDelay = null;
  let audioPlaying = false;
  let audioLoopTimer = null;
  let audioNoiseNode = null;
  let audioStep = 0;

  function createPinkNoiseBuffer(ctx, durationSec = 4) {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const output = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  function ensureAudioEngine() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return false;
      audioCtx = new Ctx();
      audioMaster = audioCtx.createGain();
      audioMaster.gain.value = Math.max(0.01, (Number(prefs.soundVolume) || 45) / 100) * 0.38;

      // Écho / réverbération douce stéréo
      audioDelay = audioCtx.createDelay(1.2);
      audioDelay.delayTime.value = 0.36;
      const fb = audioCtx.createGain();
      fb.gain.value = 0.32;
      const damp = audioCtx.createBiquadFilter();
      damp.type = 'lowpass';
      damp.frequency.value = 1800;

      audioDelay.connect(damp);
      damp.connect(fb);
      fb.connect(audioDelay);
      damp.connect(audioMaster);
      audioMaster.connect(audioCtx.destination);
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return true;
  }

  function playSoftVoice(
    freq,
    { startOffset = 0, duration = 4.2, wave = 'sine', gain = 0.12, cutoff = 1200, detune = 0, pan = 0, attack = null } = {}
  ) {
    if (!audioCtx || !audioMaster) return;
    const now = audioCtx.currentTime + startOffset;
    const osc = audioCtx.createOscillator();
    const filter = audioCtx.createBiquadFilter();
    const env = audioCtx.createGain();

    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now);
    if (detune) osc.detune.setValueAtTime(detune, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, now);

    const atk = attack !== null ? attack : Math.min(0.9, duration * 0.24);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), now + Math.max(0.02, atk));
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(env);

    if (audioCtx.createStereoPanner && pan !== 0) {
      const panner = audioCtx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-0.85, Math.min(0.85, pan)), now);
      env.connect(panner);
      panner.connect(audioMaster);
      panner.connect(audioDelay);
    } else {
      env.connect(audioMaster);
      env.connect(audioDelay);
    }

    osc.start(now);
    osc.stop(now + duration + 0.1);
  }

  function startNoiseBed(cutoffHz, gainVal) {
    stopNoiseBed();
    if (!audioCtx || !audioMaster) return;
    const src = audioCtx.createBufferSource();
    src.buffer = createPinkNoiseBuffer(audioCtx, 5);
    src.loop = true;

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoffHz;

    const g = audioCtx.createGain();
    g.gain.value = gainVal;

    src.connect(filter);
    filter.connect(g);
    g.connect(audioMaster);
    src.start();
    audioNoiseNode = { src, gain: g };
  }

  function stopNoiseBed() {
    if (audioNoiseNode) {
      try {
        audioNoiseNode.src.stop();
        audioNoiseNode.src.disconnect();
      } catch {
        // Silencieux
      }
      audioNoiseNode = null;
    }
  }

  function pickNote(scale, prevIdx = -1) {
    let idx = Math.floor(Math.random() * scale.length);
    if (idx === prevIdx && scale.length > 1) {
      idx = (idx + 1 + Math.floor(Math.random() * (scale.length - 1))) % scale.length;
    }
    return { freq: scale[idx], idx };
  }

  let lastLeadIdx = -1;

  function scheduleSoundStep() {
    if (!audioPlaying || !audioCtx) return;
    const mood = prefs.soundMood || 'chill';
    const section = Math.floor(audioStep / 4) % 3; // 3 sections évolutives (A -> B -> Pont)
    const bar = audioStep % 4;

    if (mood === 'chill') {
      // 3 progressions Lo-Fi jazz de 4 mesures chacune (12 accords variés + mélodie générative)
      const sections = [
        [[174.61, 220.0, 261.63, 329.63], [164.81, 196.0, 246.94, 293.66], [146.83, 174.61, 220.0, 261.63], [130.81, 164.81, 196.0, 246.94]],
        [[220.0, 261.63, 329.63, 392.0], [146.83, 174.61, 220.0, 329.63], [196.0, 246.94, 293.66, 329.63], [130.81, 196.0, 246.94, 329.63]],
        [[116.54, 174.61, 220.0, 293.66], [110.0, 164.81, 196.0, 261.63], [98.0, 146.83, 174.61, 233.08], [130.81, 164.81, 220.0, 261.63]],
      ];
      const scale = [392.0, 440.0, 493.88, 523.25, 587.33, 659.25, 783.99];
      const ch = sections[section][bar];
      ch.forEach((f, idx) => {
        playSoftVoice(f, {
          startOffset: idx * 0.06,
          duration: 4.5,
          wave: 'triangle',
          gain: 0.058,
          cutoff: 920 + section * 110,
          detune: idx % 2 ? 5 : -5,
          pan: (idx - 1.5) * 0.22,
        });
      });
      // Phrase mélodique Rhodes organique (2 à 3 notes non répétitives par mesure)
      const noteCount = bar === 3 ? 2 : 3;
      const offsets = [0.65, 1.85, 2.95];
      for (let i = 0; i < noteCount; i++) {
        if (Math.random() < 0.22 && i > 0) continue;
        const pick = pickNote(scale, lastLeadIdx);
        lastLeadIdx = pick.idx;
        playSoftVoice(pick.freq, {
          startOffset: offsets[i] + Math.random() * 0.14,
          duration: 1.8 + Math.random() * 0.8,
          wave: 'sine',
          gain: 0.042,
          cutoff: 1500,
          pan: (Math.random() - 0.5) * 0.6,
          attack: 0.04,
        });
      }
      audioStep++;
      audioLoopTimer = setTimeout(scheduleSoundStep, 4100);
      return;
    }

    if (mood === 'epic') {
      // 3 mouvements orchestraux cinématiques + motif héroïque évolutif
      const sections = [
        [[73.42, 146.83, 220.0, 293.66], [58.27, 116.54, 174.61, 233.08], [87.31, 174.61, 220.0, 261.63], [65.41, 130.81, 196.0, 261.63]],
        [[73.42, 146.83, 220.0, 349.23], [65.41, 130.81, 196.0, 329.63], [58.27, 116.54, 174.61, 293.66], [55.0, 110.0, 164.81, 277.18]],
        [[98.0, 196.0, 233.08, 293.66], [73.42, 146.83, 220.0, 293.66], [58.27, 116.54, 174.61, 233.08], [55.0, 110.0, 164.81, 220.0]],
      ];
      const hornScale = [293.66, 329.63, 349.23, 440.0, 466.16, 523.25, 587.33];
      const ch = sections[section][bar];
      ch.forEach((f, idx) => {
        playSoftVoice(f, {
          startOffset: 0,
          duration: 4.9,
          wave: idx === 0 ? 'sawtooth' : 'triangle',
          gain: idx === 0 ? 0.068 : 0.052,
          cutoff: idx === 0 ? 230 : 720 + section * 120,
          detune: idx * 3 - 4,
          pan: (idx - 1.5) * 0.25,
        });
      });
      // Pulsations graves cinématiques (varient selon la section)
      const beats = section === 1 ? [0, 0.9, 1.8, 2.7, 3.4] : [0, 1.35, 2.7];
      for (const bOff of beats) {
        playSoftVoice(ch[0], { startOffset: bOff, duration: 0.5, wave: 'sine', gain: 0.085, cutoff: 170, attack: 0.03 });
      }
      // Motif cor / violoncelle qui évolue
      const p1 = pickNote(hornScale, lastLeadIdx);
      lastLeadIdx = p1.idx;
      playSoftVoice(p1.freq, { startOffset: 0.8, duration: 2.6, wave: 'triangle', gain: 0.038, cutoff: 1050, pan: -0.25, attack: 0.35 });
      if (section !== 0 || bar % 2 === 1) {
        const p2 = pickNote(hornScale, lastLeadIdx);
        lastLeadIdx = p2.idx;
        playSoftVoice(p2.freq, { startOffset: 2.5, duration: 2.0, wave: 'triangle', gain: 0.032, cutoff: 980, pan: 0.25, attack: 0.25 });
      }
      audioStep++;
      audioLoopTimer = setTimeout(scheduleSoundStep, 4200);
      return;
    }

    if (mood === 'sad') {
      // 3 mouvements piano feutré mélancolique + notes cristallines imprévisibles
      const sections = [
        [[220.0, 261.63, 329.63, 493.88], [174.61, 220.0, 261.63, 329.63], [130.81, 196.0, 261.63, 329.63], [196.0, 246.94, 293.66, 329.63]],
        [[146.83, 220.0, 261.63, 329.63], [110.0, 164.81, 220.0, 261.63], [174.61, 220.0, 261.63, 392.0], [164.81, 207.65, 246.94, 329.63]],
        [[174.61, 261.63, 329.63, 440.0], [196.0, 246.94, 329.63, 392.0], [164.81, 196.0, 246.94, 329.63], [110.0, 164.81, 220.0, 329.63]],
      ];
      const sadScale = [440.0, 493.88, 523.25, 587.33, 659.25, 783.99, 880.0];
      const ch = sections[section][bar];
      playSoftVoice(ch[0] / 2, { startOffset: 0, duration: 5.0, wave: 'sine', gain: 0.055, cutoff: 420, attack: 0.2 });
      ch.forEach((f, idx) => {
        const arpOrder = section === 2 ? (3 - idx) : idx;
        playSoftVoice(f, {
          startOffset: arpOrder * 0.48,
          duration: 3.8,
          wave: 'sine',
          gain: 0.052,
          cutoff: 1150,
          pan: (idx - 1.5) * 0.28,
          attack: 0.03,
        });
      });
      if (Math.random() < 0.78) {
        const pick = pickNote(sadScale, lastLeadIdx);
        lastLeadIdx = pick.idx;
        playSoftVoice(pick.freq, {
          startOffset: 2.3 + Math.random() * 0.7,
          duration: 2.9,
          wave: 'sine',
          gain: 0.036,
          cutoff: 1600,
          pan: (Math.random() - 0.5) * 0.55,
          attack: 0.03,
        });
      }
      audioStep++;
      audioLoopTimer = setTimeout(scheduleSoundStep, 4600);
      return;
    }

    if (mood === 'mystic') {
      // Fantasy / Isekai : accords Dorien éthérés + arpèges harpe/célesta stéréo
      const sections = [
        [[146.83, 220.0, 261.63, 329.63], [196.0, 246.94, 293.66, 329.63], [174.61, 220.0, 261.63, 329.63], [130.81, 196.0, 246.94, 293.66]],
        [[220.0, 261.63, 329.63, 392.0], [246.94, 293.66, 369.99, 440.0], [261.63, 329.63, 392.0, 493.88], [146.83, 220.0, 293.66, 369.99]],
        [[196.0, 233.08, 293.66, 349.23], [146.83, 220.0, 261.63, 329.63], [220.0, 293.66, 329.63, 392.0], [146.83, 220.0, 293.66, 440.0]],
      ];
      const harpScale = [587.33, 659.25, 698.46, 783.99, 880.0, 987.77, 1174.66];
      const ch = sections[section][bar];
      ch.forEach((f, idx) => {
        playSoftVoice(f, { startOffset: 0, duration: 5.0, wave: 'sine', gain: 0.048, cutoff: 1100, detune: idx * 4 - 6, pan: (idx - 1.5) * 0.3 });
      });
      for (let i = 0; i < 4; i++) {
        if (Math.random() < 0.2) continue;
        const pick = pickNote(harpScale, lastLeadIdx);
        lastLeadIdx = pick.idx;
        playSoftVoice(pick.freq, {
          startOffset: i * 0.92 + 0.15,
          duration: 2.1,
          wave: 'sine',
          gain: 0.028,
          cutoff: 2200,
          pan: (i % 2 ? 0.45 : -0.45),
          attack: 0.02,
        });
      }
      audioStep++;
      audioLoopTimer = setTimeout(scheduleSoundStep, 4300);
      return;
    }

    if (mood === 'tension') {
      // Suspense / Thriller : bourdon sombre Cm + pulsations espacées + éclats aigus
      const chords = [
        [65.41, 130.81, 155.56, 196.0],
        [51.91, 103.83, 155.56, 196.0],
        [87.31, 130.81, 174.61, 207.65],
        [61.74, 123.47, 146.83, 196.0],
      ];
      const shimmer = [622.25, 698.46, 783.99, 932.33, 987.77];
      const ch = chords[(audioStep + section) % chords.length];
      ch.forEach((f, idx) => {
        playSoftVoice(f, {
          startOffset: 0,
          duration: 5.4,
          wave: idx === 0 ? 'sawtooth' : 'sine',
          gain: idx === 0 ? 0.052 : 0.042,
          cutoff: idx === 0 ? 190 : 520,
          detune: idx % 2 ? 8 : -8,
          pan: (idx - 1.5) * 0.25,
        });
      });
      // Battement lent type tension
      playSoftVoice(ch[0], { startOffset: 0.4, duration: 0.6, wave: 'sine', gain: 0.08, cutoff: 140, attack: 0.03 });
      playSoftVoice(ch[0], { startOffset: 2.4, duration: 0.6, wave: 'sine', gain: 0.065, cutoff: 140, attack: 0.03 });
      if (Math.random() < 0.65) {
        const pick = pickNote(shimmer, lastLeadIdx);
        lastLeadIdx = pick.idx;
        playSoftVoice(pick.freq, { startOffset: 1.4 + Math.random() * 1.5, duration: 2.4, wave: 'sine', gain: 0.02, cutoff: 1800, pan: (Math.random() - 0.5) * 0.7, attack: 0.4 });
      }
      audioStep++;
      audioLoopTimer = setTimeout(scheduleSoundStep, 4800);
      return;
    }

    // rain : pluie nocturne pure + léger grondement lointain organique occasionnel
    if (audioStep % 3 === 2 && Math.random() < 0.55) {
      playSoftVoice(48 + Math.random() * 14, { startOffset: 0.5, duration: 3.8, wave: 'sine', gain: 0.032, cutoff: 120, attack: 1.1 });
    }
    audioStep++;
    audioLoopTimer = setTimeout(scheduleSoundStep, 4800);
  }

  function startAmbientAudio() {
    if (!ensureAudioEngine()) return;
    stopAmbientAudio(false);
    audioPlaying = true;
    audioStep = 0;
    lastLeadIdx = -1;
    const mood = prefs.soundMood || 'chill';
    if (mood === 'rain') startNoiseBed(980, 0.36);
    else if (mood === 'chill') startNoiseBed(650, 0.12);
    else if (mood === 'mystic') startNoiseBed(560, 0.08);
    else if (mood === 'tension') startNoiseBed(280, 0.14);
    else if (mood === 'sad') startNoiseBed(500, 0.07);
    else startNoiseBed(360, 0.06);
    scheduleSoundStep();
    syncDockUI();
  }

  function stopAmbientAudio(updateUi = true) {
    audioPlaying = false;
    if (audioLoopTimer) {
      clearTimeout(audioLoopTimer);
      audioLoopTimer = null;
    }
    stopNoiseBed();
    if (updateUi) syncDockUI();
  }

  function updateAudioVolume() {
    if (audioMaster && audioCtx) {
      const vol = Math.max(0, Math.min(1, (Number(prefs.soundVolume) || 45) / 100)) * 0.38;
      audioMaster.gain.setTargetAtTime(vol, audioCtx.currentTime, 0.06);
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
    if (!target) return false;
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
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

    if (!bounds || bounds.width >= vw * 0.94) {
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
      if (!cinemaActive || prefs.preset !== 'ambient') return;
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
    if (cinemaActive) {
      ensureBackdrop();
      updateBackdropLayout();
      startAmbientLoop();
      if (fromUserGesture && prefs.fullscreenWithCinema && !isPageFullscreen()) {
        togglePageFullscreen(true);
      }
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
    pill?.classList.toggle('is-active', cinemaActive || fsActive || audioPlaying);
    pop?.classList.toggle('is-open', popoverOpen);
    if (btnMain) btnMain.title = ct('toggleTip');
    if (btnConfig) btnConfig.title = ct('customizeTip');
    if (btnSound) {
      btnSound.classList.toggle('is-sound-active', audioPlaying);
      btnSound.title = ct('soundTip');
    }
    if (btnFs) {
      btnFs.classList.toggle('is-fs-active', fsActive);
      btnFs.title = fsActive ? ct('exitFullscreenTip') : ct('fullscreenTip');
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
      btn.classList.toggle('is-selected', prefs.soundMood === id && audioPlaying);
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
    const lblLofi = dockRoot.querySelector('[data-lbl="lofiLive"]');
    if (lblOp) lblOp.textContent = ct('opacity');
    if (lblMargin) lblMargin.textContent = ct('margin');
    if (lblColor) lblColor.textContent = ct('customColor');
    if (lblAuto) lblAuto.textContent = ct('autoEnable');
    if (lblFsWith) lblFsWith.textContent = ct('fullscreenWithCinema');
    if (lblSoundTitle) lblSoundTitle.textContent = ct('soundTitle');
    if (lblVol) lblVol.textContent = ct('volume');
    if (lblLofi) lblLofi.textContent = ct('lofiLive');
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
      .mt-cinema-pill.is-active .mt-cinema-toggle,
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
      .mt-lofi-btn {
        all: unset;
        box-sizing: border-box;
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        padding: 6px 8px;
        border-radius: 8px;
        font-size: 11px;
        font-weight: 700;
        color: #f4f4f6;
        background: rgba(239, 68, 68, 0.14);
        border: 1px solid rgba(239, 68, 68, 0.35);
        cursor: pointer;
        transition: background 0.15s ease, border-color 0.15s ease;
      }
      .mt-lofi-btn:hover {
        background: rgba(239, 68, 68, 0.24);
        border-color: rgba(248, 113, 113, 0.65);
      }
      .mt-lofi-dot {
        width: 6.5px;
        height: 6.5px;
        border-radius: 50%;
        background: #ef4444;
        box-shadow: 0 0 6px rgba(239, 68, 68, 0.85);
        flex-shrink: 0;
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

    // Section Ambiance sonore (Chill, Épique, Triste, Pluie)
    const soundBox = document.createElement('div');
    soundBox.className = 'mt-sound-box';
    const soundHead = document.createElement('div');
    soundHead.className = 'mt-sound-head';
    const soundTitle = document.createElement('span');
    soundTitle.dataset.lbl = 'soundTitle';
    const soundKbd = document.createElement('span');
    soundKbd.className = 'mt-pop-kbd';
    soundKbd.textContent = 'Alt + M';
    soundHead.append(soundTitle, soundKbd);

    const moodsGrid = document.createElement('div');
    moodsGrid.className = 'mt-moods-grid';
    for (const mood of SOUND_MOODS) {
      const mBtn = document.createElement('button');
      mBtn.type = 'button';
      mBtn.className = 'mt-mood-btn';
      mBtn.dataset.mood = mood;
      mBtn.addEventListener('click', () => {
        if (prefs.soundMood === mood && audioPlaying) {
          stopAmbientAudio();
        } else {
          prefs.soundMood = mood;
          savePrefs();
          startAmbientAudio();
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

    const lofiBtn = document.createElement('button');
    lofiBtn.type = 'button';
    lofiBtn.className = 'mt-lofi-btn';
    const lofiDot = document.createElement('span');
    lofiDot.className = 'mt-lofi-dot';
    const lofiLbl = document.createElement('span');
    lofiLbl.dataset.lbl = 'lofiLive';
    const lofiExt = document.createElement('span');
    lofiExt.textContent = '↗';
    lofiBtn.append(lofiDot, lofiLbl, lofiExt);
    lofiBtn.addEventListener('click', () => {
      stopAmbientAudio();
      try {
        chrome.runtime.sendMessage({ type: 'OPEN_LOFI_PLAYER' }, () => void chrome.runtime.lastError);
      } catch {
        window.open('https://www.youtube.com/watch?v=jfKfPfyJRdk', '_blank', 'noopener,noreferrer');
      }
    });

    soundBox.append(soundHead, moodsGrid, volRow, lofiBtn);

    pop.append(head, grid, customRow, opRow, mRow, soundBox, autoRow, fsWithRow);

    // Pilule flottante compacte (Cinéma + Musique + Plein écran + Réglages)
    const pill = document.createElement('div');
    pill.className = 'mt-cinema-pill';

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
      if (audioPlaying) stopAmbientAudio();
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
      popoverOpen = !popoverOpen;
      syncDockUI();
    });

    pill.append(btnToggle, btnSound, btnFs, btnConfig);
    wrap.append(pop, pill);
    dockRoot.append(style, wrap);
    document.documentElement.appendChild(dockHost);
    syncDockUI();
  }

  function destroyAll() {
    stopAmbientAudio(false);
    setCinemaActive(false);
    popoverOpen = false;
    dockHost?.remove();
    dockHost = null;
    dockRoot = null;
    backdropHost?.remove();
    backdropHost = null;
    leftCurtain = null;
    rightCurtain = null;
  }

  function tryMount() {
    if (!featureEnabled) return;
    if (!isLikelyComicReaderPage()) return;
    createDock();
    if (prefs.autoEnable && !cinemaActive) {
      setCinemaActive(true);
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
        if (audioPlaying) stopAmbientAudio();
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

  // Ferme le popover au clic à l'extérieur
  document.addEventListener('click', (e) => {
    if (!popoverOpen) return;
    if (dockHost && (e.target === dockHost || dockHost.contains(e.target))) return;
    popoverOpen = false;
    syncDockUI();
  });

  window.addEventListener('resize', scheduleLayoutUpdate, { passive: true });
  window.addEventListener('scroll', scheduleLayoutUpdate, { passive: true });

  chrome.storage.onChanged.addListener((changes, area) => {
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
        if (!featureEnabled) destroyAll();
        else tryMount();
      }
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
      }
    } catch {
      // Valeurs par défaut
    }

    if (!featureEnabled) return;

    // Essaie au chargement + après chargement des planches lazy-loaded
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
