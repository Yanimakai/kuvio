import { getSettings, saveSettings } from '../shared/storage.js';
import { applyTranslations, LANGUAGES, setLanguage } from '../shared/i18n.js';

const langSelect = document.getElementById('welcome-lang');
const themeSelect = document.getElementById('welcome-theme');
const catContainer = document.getElementById('welcome-categories');
const btnStart = document.getElementById('btn-start');

const IS_FIREFOX = /\bFirefox\//i.test(navigator.userAgent);
const BROWSER_NAME = IS_FIREFOX ? 'Firefox' : 'Chrome';
const ALL_CATEGORIES = ['manga', 'manhwa', 'manhua', 'ln', 'anime', 'series', 'other'];

let currentThemeSetting = 'dark';
const colorSchemeMedia = window.matchMedia('(prefers-color-scheme: light)');

const WELCOME_COPY = {
  en: {
    pageTitle: 'Welcome to Manga Tracker',
    lang: 'Language:',
    theme: 'Theme:',
    themeDark: 'Dark',
    themeLight: 'Light',
    themeAuto: 'System',
    title: 'Welcome to Manga Tracker',
    subtitle: 'Track your mangas, light novels, anime & series automatically across all your favorite sites — 100% local, zero account required.',
    s1Title: 'Pin the extension',
    s1Desc: 'Click the **puzzle icon 🧩** at the top-right of {browser}, then pin **Manga Tracker 📌** to keep it one click away.',
    s2Title: 'Read & watch as usual',
    s2Desc: 'Open any chapter or episode on your favorite site. Your progress is saved automatically, and a floating button lets you **continue right where you left off**.',
    s3Title: 'Auto-Scroll, Stats & Tier List',
    s3Desc: 'Press **Alt + S** for hands-free auto-scroll. Rate your works out of 10 to generate shareable **Tier Lists** and **Stats cards** in PNG.',
    catTitle: 'What do you follow?',
    catHint: 'You can change this anytime in Settings.',
    cta: 'Get Started',
  },
  fr: {
    pageTitle: 'Bienvenue sur Manga Tracker',
    lang: 'Langue :',
    theme: 'Thème :',
    themeDark: 'Sombre',
    themeLight: 'Clair',
    themeAuto: 'Système',
    title: 'Bienvenue sur Manga Tracker',
    subtitle: 'Suis tes mangas, light novels, animés et séries automatiquement sur tous tes sites préférés — 100 % local, sans aucun compte requis.',
    s1Title: "Épingle l'extension",
    s1Desc: "Clique sur l'icône **puzzle 🧩** en haut à droite de {browser}, puis épingle **Manga Tracker 📌** pour l'avoir toujours sous la main.",
    s2Title: 'Lis et regarde comme d’habitude',
    s2Desc: 'Ouvre un chapitre ou un épisode sur ton site habituel. Ta progression est sauvegardée automatiquement, avec un bouton flottant pour **reprendre exactement où tu t’es arrêté**.',
    s3Title: 'Auto-Scroll, Stats & Tier List',
    s3Desc: 'Appuie sur **Alt + S** pour le défilement automatique. Note tes œuvres sur 10 pour générer ta **Tier List** et ta **carte de Stats** en PNG.',
    catTitle: 'Qu’est-ce que tu suis ?',
    catHint: 'Tu pourras modifier ce choix à tout moment dans les Paramètres.',
    cta: 'C’est parti !',
  },
  zh: {
    pageTitle: '欢迎使用 Manga Tracker',
    lang: '语言：',
    theme: '主题：',
    themeDark: '深色',
    themeLight: '浅色',
    themeAuto: '跟随系统',
    title: '欢迎使用 Manga Tracker',
    subtitle: '在你喜欢的网站上自动记录漫画、轻小说、动漫和剧集进度 — 100% 本地存储，无需注册账号。',
    s1Title: '固定扩展图标',
    s1Desc: '点击 {browser} 右上角的 **拼图图标 🧩**，然后将 **Manga Tracker 📌** 固定到工具栏，一键打开。',
    s2Title: '像平常一样阅读和观看',
    s2Desc: '打开任意章节或剧集，进度会自动保存；下次打开时可通过悬浮按钮 **直接回到上次看到的位置**。',
    s3Title: '自动滚动、统计与排行榜',
    s3Desc: '按 **Alt + S** 开启自动滚动阅读。给作品打 10 分制评分，一键导出可分享的 **Tier List** 和 **统计卡片** PNG。',
    catTitle: '你平时追哪些内容？',
    catHint: '随时可以在设置中修改。',
    cta: '开始使用',
  },
  es: {
    pageTitle: 'Bienvenido a Manga Tracker',
    lang: 'Idioma:',
    theme: 'Tema:',
    themeDark: 'Oscuro',
    themeLight: 'Claro',
    themeAuto: 'Sistema',
    title: 'Bienvenido a Manga Tracker',
    subtitle: 'Sigue tus mangas, novelas ligeras, animes y series automáticamente en tus sitios favoritos — 100 % local, sin cuenta.',
    s1Title: 'Fija la extensión',
    s1Desc: 'Haz clic en el **icono de puzle 🧩** arriba a la derecha en {browser} y fija **Manga Tracker 📌** para tenerla a un clic.',
    s2Title: 'Lee y mira como siempre',
    s2Desc: 'Abre cualquier capítulo o episodio en tu sitio habitual. Tu progreso se guarda automáticamente y un botón flotante te permite **continuar justo donde lo dejaste**.',
    s3Title: 'Auto-Scroll, Estadísticas y Tier List',
    s3Desc: 'Pulsa **Alt + S** para activar el desplazamiento automático. Puntúa tus obras sobre 10 para crear **Tier Lists** y **tarjetas de estadísticas** en PNG.',
    catTitle: '¿Qué sueles seguir?',
    catHint: 'Puedes cambiar esto en cualquier momento desde Ajustes.',
    cta: 'Empezar',
  },
  ar: {
    pageTitle: 'مرحباً بك في Manga Tracker',
    lang: 'اللغة:',
    theme: 'المظهر:',
    themeDark: 'داكن',
    themeLight: 'فاتح',
    themeAuto: 'تلقائي',
    title: 'مرحباً بك في Manga Tracker',
    subtitle: 'تابع المانجا والروايات الخفيفة والأنمي والمسلسلات تلقائياً على مواقعك المفضلة — محلي 100% وبدون حساب.',
    s1Title: 'ثبّت الإضافة',
    s1Desc: 'انقر على **أيقونة الأحجية 🧩** في أعلى {browser} ثم ثبّت **Manga Tracker 📌** لتبقى في متناول يدك.',
    s2Title: 'اقرأ وشاهد كالمعتاد',
    s2Desc: 'افتح أي فصل أو حلقة على موقعك المفضل. يُحفظ تقدمك تلقائياً مع زر عائم يتيح لك **المتابعة من حيث توقفت تماماً**.',
    s3Title: 'التمرير التلقائي، الإحصائيات وTier List',
    s3Desc: 'اضغط **Alt + S** للتمرير التلقائي. قيّم أعمالك من 10 لإنشاء **قوائم Tier List** و**بطاقات إحصائيات** بصيغة PNG.',
    catTitle: 'ماذا تتابع؟',
    catHint: 'يمكنك تغيير هذا الخيار في أي وقت من الإعدادات.',
    cta: 'ابدأ الآن',
  },
  pt: {
    pageTitle: 'Bem-vindo ao Manga Tracker',
    lang: 'Idioma:',
    theme: 'Tema:',
    themeDark: 'Escuro',
    themeLight: 'Claro',
    themeAuto: 'Sistema',
    title: 'Bem-vindo ao Manga Tracker',
    subtitle: 'Acompanhe mangás, light novels, animes e séries automaticamente nos seus sites favoritos — 100% local, sem criar conta.',
    s1Title: 'Fixe a extensão',
    s1Desc: 'Clique no **ícone de quebra-cabeça 🧩** no topo do {browser} e fixe o **Manga Tracker 📌** para acessar com um clique.',
    s2Title: 'Leia e assista normalmente',
    s2Desc: 'Abra qualquer capítulo ou episódio no seu site preferido. Seu progresso é salvo automaticamente e um botão flutuante permite **continuar exatamente de onde parou**.',
    s3Title: 'Auto-Scroll, Estatísticas e Tier List',
    s3Desc: 'Pressione **Alt + S** para rolagem automática. Dê notas de 0 a 10 para gerar **Tier Lists** e **cards de estatísticas** em PNG.',
    catTitle: 'O que você acompanha?',
    catHint: 'Você pode alterar isso a qualquer momento nas Configurações.',
    cta: 'Começar',
  },
  id: {
    pageTitle: 'Selamat Datang di Manga Tracker',
    lang: 'Bahasa:',
    theme: 'Tema:',
    themeDark: 'Gelap',
    themeLight: 'Terang',
    themeAuto: 'Sistem',
    title: 'Selamat Datang di Manga Tracker',
    subtitle: 'Lacak manga, light novel, anime & serial secara otomatis di situs favoritmu — 100% lokal, tanpa akun.',
    s1Title: 'Sematkan ekstensi',
    s1Desc: 'Klik **ikon puzzle 🧩** di kanan atas {browser}, lalu sematkan **Manga Tracker 📌** agar mudah diakses satu klik.',
    s2Title: 'Baca & tonton seperti biasa',
    s2Desc: 'Buka bab atau episode apa pun di situs favoritmu. Progres tersimpan otomatis, dengan tombol mengambang untuk **melanjutkan tepat dari posisi terakhir**.',
    s3Title: 'Auto-Scroll, Statistik & Tier List',
    s3Desc: 'Tekan **Alt + S** untuk gulir otomatis. Beri nilai hingga 10 untuk membuat **Tier List** dan **kartu statistik** PNG siap dibagikan.',
    catTitle: 'Apa yang kamu ikuti?',
    catHint: 'Kamu bisa mengubahnya kapan saja di Pengaturan.',
    cta: 'Mulai',
  },
  ja: {
    pageTitle: 'Manga Tracker へようこそ',
    lang: '言語：',
    theme: 'テーマ：',
    themeDark: 'ダーク',
    themeLight: 'ライト',
    themeAuto: 'システム',
    title: 'Manga Tracker へようこそ',
    subtitle: 'お気に入りのサイトで漫画・ラノベ・アニメ・ドラマの進捗を自動記録。完全ローカル保存、アカウント不要。',
    s1Title: '拡張機能をピン留め',
    s1Desc: '{browser} 右上の **パズルアイコン 🧩** をクリックし、**Manga Tracker 📌** をツールバーに固定するとワンクリックで開けます。',
    s2Title: 'いつも通り読む・観るだけ',
    s2Desc: '好きなサイトでチャプターやエピソードを開くだけで自動保存。フローティングボタンで **前回の続きからすぐ再開** できます。',
    s3Title: '自動スクロール・統計・Tier List',
    s3Desc: '**Alt + S** でハンズフリー自動スクロール。10点満点で評価すると、共有用の **Tier List** や **統計カード** をPNG出力できます。',
    catTitle: 'どのジャンルを記録しますか？',
    catHint: '設定画面からいつでも変更できます。',
    cta: 'はじめる',
  },
  ru: {
    pageTitle: 'Добро пожаловать в Manga Tracker',
    lang: 'Язык:',
    theme: 'Тема:',
    themeDark: 'Тёмная',
    themeLight: 'Светлая',
    themeAuto: 'Система',
    title: 'Добро пожаловать в Manga Tracker',
    subtitle: 'Автоматический трекинг манги, ранобэ, аниме и сериалов на любимых сайтах — 100% локально и без регистрации.',
    s1Title: 'Закрепите расширение',
    s1Desc: 'Нажмите на **значок пазла 🧩** в правом верхнем углу {browser} и закрепите **Manga Tracker 📌**, чтобы открывать его в один клик.',
    s2Title: 'Читайте и смотрите как обычно',
    s2Desc: 'Откройте любую главу или серию — прогресс сохранится автоматически, а плавающая кнопка позволит **продолжить точно с места остановки**.',
    s3Title: 'Автоскролл, статистика и Tier List',
    s3Desc: 'Нажмите **Alt + S** для автопрокрутки. Оценивайте тайтлы по 10-балльной шкале, чтобы создавать **Tier List** и **карточки статистики** в PNG.',
    catTitle: 'Что вы отслеживаете?',
    catHint: 'Это можно изменить в любой момент в Настройках.',
    cta: 'Начать',
  },
  de: {
    pageTitle: 'Willkommen bei Manga Tracker',
    lang: 'Sprache:',
    theme: 'Design:',
    themeDark: 'Dunkel',
    themeLight: 'Hell',
    themeAuto: 'System',
    title: 'Willkommen bei Manga Tracker',
    subtitle: 'Verfolge Mangas, Light Novels, Anime & Serien automatisch auf deinen Lieblingsseiten — 100 % lokal, ohne Konto.',
    s1Title: 'Erweiterung anheften',
    s1Desc: 'Klicke oben rechts in {browser} auf das **Puzzle-Symbol 🧩** und hefte **Manga Tracker 📌** an, um es immer griffbereit zu haben.',
    s2Title: 'Einfach wie gewohnt lesen & schauen',
    s2Desc: 'Öffne ein beliebiges Kapitel oder eine Folge. Dein Fortschritt wird automatisch gespeichert und ein Button bringt dich **genau dorthin zurück, wo du aufgehört hast**.',
    s3Title: 'Auto-Scroll, Statistik & Tier List',
    s3Desc: 'Drücke **Alt + S** für automatisches Scrollen. Bewerte Titel bis 10, um teilbare **Tier Lists** und **Statistikkarten** als PNG zu erstellen.',
    catTitle: 'Was verfolgst du?',
    catHint: 'Du kannst dies jederzeit in den Einstellungen ändern.',
    cta: 'Los geht’s',
  },
  it: {
    pageTitle: 'Benvenuto su Manga Tracker',
    lang: 'Lingua:',
    theme: 'Tema:',
    themeDark: 'Scuro',
    themeLight: 'Chiaro',
    themeAuto: 'Sistema',
    title: 'Benvenuto su Manga Tracker',
    subtitle: 'Tieni traccia automaticamente di manga, light novel, anime e serie sui tuoi siti preferiti — 100% locale, senza account.',
    s1Title: 'Fissa l’estensione',
    s1Desc: 'Clicca sull’**icona del puzzle 🧩** in alto a destra su {browser} e fissa **Manga Tracker 📌** per averla sempre a portata di clic.',
    s2Title: 'Leggi e guarda come al solito',
    s2Desc: 'Apri un capitolo o episodio sul tuo sito preferito. I tuoi progressi vengono salvati automaticamente e un pulsante ti permette di **riprendere esattamente da dove avevi lasciato**.',
    s3Title: 'Auto-Scroll, Statistiche e Tier List',
    s3Desc: 'Premi **Alt + S** per lo scorrimento automatico. Dai un voto fino a 10 per creare **Tier List** e **schede statistiche** in PNG.',
    catTitle: 'Cosa segui?',
    catHint: 'Puoi cambiare scelta in qualsiasi momento nelle Impostazioni.',
    cta: 'Inizia',
  },
};

function resolveEffectiveTheme(themePref) {
  if (themePref === 'light') return 'light';
  if (themePref === 'auto' || themePref === 'system') {
    return colorSchemeMedia.matches ? 'light' : 'dark';
  }
  return 'dark';
}

function applyTheme(themePref) {
  currentThemeSetting = themePref || 'dark';
  const effective = resolveEffectiveTheme(currentThemeSetting);
  document.documentElement.dataset.theme = effective;
  if (themeSelect) {
    themeSelect.value =
      currentThemeSetting === 'system' ? 'auto' : currentThemeSetting;
  }
}

function renderRichText(el, template) {
  el.replaceChildren();
  const text = template.replace(/\{browser\}/g, BROWSER_NAME);
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  for (const part of parts) {
    if (part.startsWith('**') && part.endsWith('**')) {
      const strong = document.createElement('strong');
      strong.textContent = part.slice(2, -2);
      el.appendChild(strong);
    } else if (part) {
      el.appendChild(document.createTextNode(part));
    }
  }
}

function renderWelcomeCopy(langCode) {
  const copy = WELCOME_COPY[langCode] || WELCOME_COPY.en;
  document.documentElement.lang = langCode;
  document.documentElement.dir = langCode === 'ar' ? 'rtl' : 'ltr';
  document.title = copy.pageTitle;

  document.getElementById('lbl-lang').textContent = copy.lang;
  document.getElementById('lbl-theme').textContent = copy.theme;
  if (themeSelect) {
    themeSelect.options[0].textContent = copy.themeDark;
    themeSelect.options[1].textContent = copy.themeLight;
    themeSelect.options[2].textContent = copy.themeAuto;
  }

  document.getElementById('w-title').textContent = copy.title;
  document.getElementById('w-subtitle').textContent = copy.subtitle;
  document.getElementById('w-step1-title').textContent = copy.s1Title;
  renderRichText(document.getElementById('w-step1-desc'), copy.s1Desc);
  document.getElementById('w-step2-title').textContent = copy.s2Title;
  renderRichText(document.getElementById('w-step2-desc'), copy.s2Desc);
  document.getElementById('w-step3-title').textContent = copy.s3Title;
  renderRichText(document.getElementById('w-step3-desc'), copy.s3Desc);
  document.getElementById('w-cat-title').textContent = copy.catTitle;
  document.getElementById('w-cat-hint').textContent = copy.catHint;
  btnStart.textContent = copy.cta;
}

async function init() {
  langSelect.replaceChildren();
  for (const lang of LANGUAGES) {
    const opt = document.createElement('option');
    opt.value = lang.code;
    opt.textContent = lang.label;
    langSelect.appendChild(opt);
  }

  const settings = await getSettings();
  const currentLang = settings.language || 'en';
  langSelect.value = currentLang;
  setLanguage(currentLang);
  applyTranslations();
  renderWelcomeCopy(currentLang);
  applyTheme(settings.theme || 'dark');

  const enabled = settings.enabledCategories || ALL_CATEGORIES;
  catContainer.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
    cb.checked = enabled.includes(cb.value);
  });
}

langSelect.addEventListener('change', async () => {
  const nextLang = langSelect.value;
  await saveSettings({ language: nextLang });
  setLanguage(nextLang);
  applyTranslations();
  renderWelcomeCopy(nextLang);
});

themeSelect?.addEventListener('change', async () => {
  const nextTheme = themeSelect.value;
  await saveSettings({ theme: nextTheme });
  applyTheme(nextTheme);
});

colorSchemeMedia.addEventListener('change', () => {
  if (currentThemeSetting === 'auto' || currentThemeSetting === 'system') {
    applyTheme(currentThemeSetting);
  }
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== 'local' || !changes.settings_v1?.newValue) return;
  const next = changes.settings_v1.newValue;
  if (next.theme) applyTheme(next.theme);
  if (next.language && next.language !== langSelect.value) {
    langSelect.value = next.language;
    setLanguage(next.language);
    applyTranslations();
    renderWelcomeCopy(next.language);
  }
});

catContainer.addEventListener('change', async () => {
  const checked = Array.from(
    catContainer.querySelectorAll('input[type="checkbox"]:checked')
  ).map((cb) => cb.value);

  if (checked.length === 0) {
    const first = catContainer.querySelector('input[type="checkbox"]');
    if (first) first.checked = true;
    return;
  }

  await saveSettings({ enabledCategories: checked });
});

btnStart.addEventListener('click', () => {
  window.close();
});

init();