import { USER_PROFILES } from '../shared/constants.js';
import { getSettings, saveSettings } from '../shared/storage.js';
import { applyTranslations, LANGUAGES, setLanguage } from '../shared/i18n.js';

const langSelect = document.getElementById('welcome-lang');
const themeSelect = document.getElementById('welcome-theme');
const profilesContainer = document.getElementById('welcome-profiles');
const catContainer = document.getElementById('welcome-categories');
const btnStart = document.getElementById('btn-start');

const IS_FIREFOX = /\bFirefox\//i.test(navigator.userAgent);
const BROWSER_NAME = IS_FIREFOX ? 'Firefox' : 'Chrome';

let currentThemeSetting = 'dark';
const colorSchemeMedia = window.matchMedia('(prefers-color-scheme: light)');

const WELCOME_COPY = {
  en: {
    pageTitle: 'Welcome — Manga Tracker',
    privacy: '100% Local · Private',
    lang: 'Language',
    theme: 'Theme',
    themeDark: 'Dark',
    themeLight: 'Light',
    themeAuto: 'System',
    title: 'Track everything you read & watch, effortlessly.',
    subtitle: 'Mangas, webtoons, anime, movies, TV shows, books, comics & YouTube playlists — saved automatically across your favorite sites, zero account required.',
    pinTip: 'Tip: click the **puzzle icon** at the top-right of {browser} and pin **Manga Tracker** to keep it one click away.',
    profileTitle: 'Choose your profile',
    profileHint: 'Pick a 1-click preset to keep your interface clean, then fine-tune any category below.',
    catLabel: 'Tracked categories',
    cta: 'Start using Manga Tracker →',
    featuresTitle: 'Everything included',
    featuresSub: 'Built for comfort, discovery and zero friction — right inside your browser.',
    f1Title: 'Automatic tracking',
    f1Desc: 'Saves chapters, episodes, movies & exact scroll or video timestamp across all your sites — with misclick protection.',
    f2Title: 'Cinema Mode & Ad-Free Radio',
    f2Desc: 'Immersive Ambilight side-bars, true fullscreen, hands-free Auto-Scroll and 7 ad-free 24/7 reading radio moods.',
    f3Title: 'Release Calendar & Taste DNA',
    f3Desc: 'Track upcoming episodes of your active shows and discover seasonal anime tailored to your personal taste.',
    f4Title: 'Anime → Manga / LN Bridge',
    f4Desc: 'Finished a season? Instantly see the exact manga chapter or light novel volume to continue the story.',
    f5Title: 'Stats, Records & Wrapped PNG',
    f5Desc: 'Daily watch time, chapter streaks, record day, 14-day activity chart and studio PNG summary cards.',
    f6Title: 'Profile & Friend Affinity',
    f6Desc: 'Compare your library taste % with friends 100% locally and export studio recommendation cards in PNG.',
    f7Title: 'Tier List & Custom Folders',
    f7Desc: 'Organize with colored folders, upload custom covers and generate shareable Tier Lists from your ratings.',
    f8Title: 'Sync & Imports',
    f8Desc: 'Sync with AniList, MyAnimeList, Trakt or optional Cloud backup, and import your IMDb / MAL lists in seconds.',
    sCinema: 'Cinema Mode',
    sFs: 'Fullscreen',
    sRadio: 'Ad-Free Radio',
    sScroll: 'Auto-Scroll',
  },
  fr: {
    pageTitle: 'Bienvenue — Manga Tracker',
    privacy: '100 % Local · Privé',
    lang: 'Langue',
    theme: 'Thème',
    themeDark: 'Sombre',
    themeLight: 'Clair',
    themeAuto: 'Système',
    title: 'Suis tout ce que tu lis et regardes, sans lever le petit doigt.',
    subtitle: 'Mangas, webtoons, animés, films, séries, livres, BD et playlists YouTube — sauvegardés automatiquement sur tous tes sites préférés, sans aucun compte requis.',
    pinTip: 'Astuce : clique sur **l’icône puzzle** en haut à droite de {browser}, puis épingle **Manga Tracker** pour l’ouvrir en 1 clic.',
    profileTitle: 'Choisis ton profil',
    profileHint: 'Applique un profil en 1 clic pour garder une interface épurée, puis ajuste librement chaque case ci-dessous.',
    catLabel: 'Catégories suivies',
    cta: 'Commencer avec ce profil →',
    featuresTitle: 'Tout ce que fait ton extension',
    featuresSub: 'Pensée pour le confort de lecture, la découverte et zéro friction — directement dans ton navigateur.',
    f1Title: 'Suivi 100 % automatique',
    f1Desc: 'Sauvegarde chapitres, épisodes, films, livres et position exacte (scroll ou seconde vidéo) avec protection anti-missclick.',
    f2Title: 'Mode Cinéma & Radio sans pub',
    f2Desc: 'Bandes latérales Ambilight, vrai plein écran, Auto-Scroll mains libres et 7 radios lecture 24/7 sans publicité.',
    f3Title: 'Agenda & Découverte ADN',
    f3Desc: 'Calendrier des sorties de tes animés/séries en cours et recommandations saisonnières calibrées sur tes goûts.',
    f4Title: 'Pont « Suite » Animé → Manga / LN',
    f4Desc: 'Saison terminée ? Vois en 1 clic le chapitre exact du manga ou le tome du Light Novel pour reprendre l’histoire.',
    f5Title: 'Stats, Records & Wrapped PNG',
    f5Desc: 'Temps passé, moyenne par jour, journée record, streak de lecture et carte récap studio exportable en PNG.',
    f6Title: 'Profil & Affinité entre amis',
    f6Desc: 'Compare tes goûts en % avec un ami 100 % en local et crée des cartes de recommandation PNG prêtes à partager.',
    f7Title: 'Tier List & Dossiers perso',
    f7Desc: 'Range tes œuvres par dossiers colorés, importe tes propres couvertures et génère ta Tier List PNG depuis tes notes.',
    f8Title: 'Synchro & Imports rapides',
    f8Desc: 'Synchronise avec AniList, MyAnimeList, Trakt ou le Cloud optionnel, et importe tes listes IMDb / MAL en un instant.',
    sCinema: 'Mode Cinéma',
    sFs: 'Plein écran',
    sRadio: 'Radio sans pub',
    sScroll: 'Auto-Scroll',
  },
  zh: {
    pageTitle: '欢迎 — Manga Tracker',
    privacy: '100% 本地 · 隐私安全',
    lang: '语言',
    theme: '主题',
    themeDark: '深色',
    themeLight: '浅色',
    themeAuto: '跟随系统',
    title: '自动记录你阅读与观看的一切，轻松省心。',
    subtitle: '漫画、韩漫、动漫、电影、剧集、书籍与 YouTube 播放列表 — 在你喜欢的网站上全自动保存进度，无需账号。',
    pinTip: '小提示：点击 {browser} 右上角的 **拼图图标**，固定 **Manga Tracker** 即可一键打开。',
    profileTitle: '选择你的使用配置',
    profileHint: '一键套用预设保持界面清爽，也可在下方自由勾选任意分类。',
    catLabel: '追踪分类',
    cta: '使用此配置开始 →',
    featuresTitle: '核心功能一览',
    featuresSub: '专注阅读体验、智能发现与零打扰 — 全程内置于浏览器。',
    f1Title: '全自动进度追踪',
    f1Desc: '跨网站自动记录章节、集数、电影、阅读滚动位置和视频精确秒数，并支持防误触保护。',
    f2Title: '影院模式与无广告电台',
    f2Desc: '沉浸式流光侧边背景、真全屏阅读、自动滚动与 7 种全天候无广告阅读电台。',
    f3Title: '更新日历与品味推荐',
    f3Desc: '追踪在追番剧与剧集的更新日程，并根据你的评分品味推荐当季新番。',
    f4Title: '动画 → 漫画 / 轻小说衔接',
    f4Desc: '看完一季动画？一键查看对应漫画章节或轻小说卷数，无缝续读原作。',
    f5Title: '数据统计、纪录与 PNG 卡片',
    f5Desc: '每日时长、连读天数、最高单日纪录、14 天趋势图与可分享的 PNG 统计卡片。',
    f6Title: '个人档案与好友契合度',
    f6Desc: '纯本地计算你与好友的作品品味契合度 %，并生成精美 PNG 推荐卡片。',
    f7Title: 'Tier List 与自定义文件夹',
    f7Desc: '彩色文件夹整理书架、上传自定义封面，并按评分一键生成 Tier List 图片。',
    f8Title: '同步与快速导入',
    f8Desc: '支持 AniList、MyAnimeList、Trakt 与可选云同步，快速导入 IMDb / MAL 列表。',
    sCinema: '影院模式',
    sFs: '全屏阅读',
    sRadio: '无广告电台',
    sScroll: '自动滚动',
  },
  es: {
    pageTitle: 'Bienvenido — Manga Tracker',
    privacy: '100 % Local · Privado',
    lang: 'Idioma',
    theme: 'Tema',
    themeDark: 'Oscuro',
    themeLight: 'Claro',
    themeAuto: 'Sistema',
    title: 'Sigue todo lo que lees y miras, sin esfuerzo.',
    subtitle: 'Mangas, webtoons, anime, películas, series, libros, cómics y playlists de YouTube — guardado automático en tus sitios favoritos, sin cuenta.',
    pinTip: 'Consejo: haz clic en el **icono de puzle** arriba a la derecha en {browser} y fija **Manga Tracker** para abrirla en 1 clic.',
    profileTitle: 'Elige tu perfil',
    profileHint: 'Aplica un perfil en 1 clic para mantener tu interfaz limpia y ajusta las categorías abajo.',
    catLabel: 'Categorías seguidas',
    cta: 'Empezar con este perfil →',
    featuresTitle: 'Todo lo que incluye',
    featuresSub: 'Diseñada para tu comodidad, descubrimiento y cero fricción.',
    f1Title: 'Seguimiento 100 % automático',
    f1Desc: 'Guarda capítulos, episodios, películas y posición exacta (scroll o segundo de vídeo) con protección anti-clic accidental.',
    f2Title: 'Modo Cine y Radio sin anuncios',
    f2Desc: 'Bandas laterales Ambilight, pantalla completa real, Auto-Scroll y 7 radios 24/7 sin publicidad.',
    f3Title: 'Agenda y Descubrimiento ADN',
    f3Desc: 'Calendario de estrenos de tus series/animes activos y recomendaciones según tus gustos.',
    f4Title: 'Puente Anime → Manga / LN',
    f4Desc: '¿Terminaste la temporada? Descubre al instante el capítulo exacto del manga o novela para continuar.',
    f5Title: 'Estadísticas, Récords y PNG',
    f5Desc: 'Tiempo diario, racha, día récord, gráfico de 14 días y tarjetas resumen exportables en PNG.',
    f6Title: 'Perfil y Afinidad con amigos',
    f6Desc: 'Compara tus gustos en % con amigos 100 % en local y crea tarjetas de recomendación PNG.',
    f7Title: 'Tier List y Carpetas propias',
    f7Desc: 'Organiza con carpetas de colores, sube portadas personalizadas y genera Tier Lists PNG.',
    f8Title: 'Sincronización e Importación',
    f8Desc: 'Sincroniza con AniList, MyAnimeList, Trakt o nube opcional e importa listas IMDb / MAL.',
    sCinema: 'Modo Cine',
    sFs: 'Pantalla completa',
    sRadio: 'Radio sin anuncios',
    sScroll: 'Auto-Scroll',
  },
  ar: {
    pageTitle: 'مرحباً — Manga Tracker',
    privacy: 'محلي 100% · خاص',
    lang: 'اللغة',
    theme: 'المظهر',
    themeDark: 'داكن',
    themeLight: 'فاتح',
    themeAuto: 'النظام',
    title: 'تتبّع كل ما تقرأه وتشاهده تلقائياً وبسهولة.',
    subtitle: 'مانغا، ويبتون، أنمي، أفلام، مسلسلات، كتب، كوميكس وقوائم يوتيوب — حفظ تلقائي على مواقعك المفضلة بدون الحاجة لحساب.',
    pinTip: 'نصيحة: انقر على **أيقونة الأحجية** أعلى {browser} ثم ثبّت **Manga Tracker** للوصول بنقرة واحدة.',
    profileTitle: 'اختر ملفك الشخصي',
    profileHint: 'اختر إعداداً جاهزاً بنقرة واحدة ثم خصّص الفئات أدناه كما تشاء.',
    catLabel: 'الفئات المتابعة',
    cta: 'ابدأ بهذا الملف →',
    featuresTitle: 'كل المميزات المدمجة',
    featuresSub: 'مصممة لراحتك والاكتشاف الذكي بدون أي إزعاج داخل متصفحك.',
    f1Title: 'تتبّع تلقائي بالكامل',
    f1Desc: 'يحفظ الفصول والحلقات والأفلام وموضع القراءة أو الثانية الدقيقة في الفيديو مع حماية من النقرات الخاطئة.',
    f2Title: 'وضع السينما وراديو بدون إعلانات',
    f2Desc: 'إضاءة جانبية تفاعلية، ملء الشاشة الحقيقي، تمرير تلقائي و7 محطات راديو للقراءة بدون إعلانات.',
    f3Title: 'جدول الإصدارات واكتشاف الذوق',
    f3Desc: 'تقويم حلقاتك القادمة واقتراحات أنمي موسمية مبنية على ذوقك الخاص.',
    f4Title: 'جسر الأنمي ← المانغا والرواية',
    f4Desc: 'أنهيت الموسم؟ اعرف فوراً الفصل الدقيق في المانغا أو المجلد في الرواية لإكمال القصة.',
    f5Title: 'إحصائيات وأرقام قياسية PNG',
    f5Desc: 'وقت المشاهدة اليومي، سلسلة الأيام، يومك القياسي وبطاقات ملخص جاهزة للمشاركة.',
    f6Title: 'الملف والتوافق مع الأصدقاء',
    f6Desc: 'قارن نسبة التوافق مع أصدقائك محلياً 100% وأنشئ بطاقات توصية PNG أنيقة.',
    f7Title: 'Tier List ومجلدات مخصصة',
    f7Desc: 'نظّم مكتبتك بمجلدات ملونة وأغلفة مخصصة وأنشئ قوائم Tier List من تقييماتك.',
    f8Title: 'المزامنة والاستيراد السريع',
    f8Desc: 'مزامنة مع AniList وMyAnimeList وTrakt أو السحابة الاختيارية واستيراد قوائم IMDb وMAL.',
    sCinema: 'وضع السينما',
    sFs: 'ملء الشاشة',
    sRadio: 'راديو بدون إعلانات',
    sScroll: 'تمرير تلقائي',
  },
  pt: {
    pageTitle: 'Bem-vindo — Manga Tracker',
    privacy: '100% Local · Privado',
    lang: 'Idioma',
    theme: 'Tema',
    themeDark: 'Escuro',
    themeLight: 'Claro',
    themeAuto: 'Sistema',
    title: 'Acompanhe tudo o que você lê e assiste, sem esforço.',
    subtitle: 'Mangás, webtoons, animes, filmes, séries, livros, HQs e playlists do YouTube — salvos automaticamente nos seus sites favoritos, sem precisar de conta.',
    pinTip: 'Dica: clique no **ícone de quebra-cabeça** no topo do {browser} e fixe o **Manga Tracker** para abrir em 1 clique.',
    profileTitle: 'Escolha seu perfil',
    profileHint: 'Aplique um preset em 1 clique para manter a interface limpa e ajuste as categorias abaixo.',
    catLabel: 'Categorias seguidas',
    cta: 'Começar com este perfil →',
    featuresTitle: 'Tudo incluído',
    featuresSub: 'Feito para conforto, descoberta e zero fricção direto no seu navegador.',
    f1Title: 'Rastreamento 100% automático',
    f1Desc: 'Salva capítulos, episódios, filmes e o ponto exato de leitura ou vídeo com proteção contra clique acidental.',
    f2Title: 'Modo Cinema e Rádio sem anúncios',
    f2Desc: 'Laterais Ambilight, tela cheia real, Auto-Scroll e 7 rádios 24/7 sem publicidade.',
    f3Title: 'Agenda e Descoberta por DNA',
    f3Desc: 'Calendário dos próximos episódios e recomendações da temporada feitas sob medida para você.',
    f4Title: 'Ponte Anime → Mangá / LN',
    f4Desc: 'Terminou a temporada? Veja na hora o capítulo exato do mangá ou volume da light novel para continuar.',
    f5Title: 'Stats, Recordes e Wrapped PNG',
    f5Desc: 'Tempo assistido, sequência diária, dia recorde, gráfico de 14 dias e cards PNG compartilháveis.',
    f6Title: 'Perfil e Afinidade com amigos',
    f6Desc: 'Compare seu gosto em % com amigos 100% local e gere cards de recomendação em PNG.',
    f7Title: 'Tier List e Pastas personalizadas',
    f7Desc: 'Organize em pastas coloridas, envie capas próprias e crie Tier Lists em PNG das suas notas.',
    f8Title: 'Sincronização e Importações',
    f8Desc: 'Sincronize com AniList, MyAnimeList, Trakt ou nuvem opcional e importe listas IMDb / MAL.',
    sCinema: 'Modo Cinema',
    sFs: 'Tela cheia',
    sRadio: 'Rádio sem anúncios',
    sScroll: 'Auto-Scroll',
  },
  id: {
    pageTitle: 'Selamat Datang — Manga Tracker',
    privacy: '100% Lokal · Privat',
    lang: 'Bahasa',
    theme: 'Tema',
    themeDark: 'Gelap',
    themeLight: 'Terang',
    themeAuto: 'Sistem',
    title: 'Lacak semua yang kamu baca & tonton secara otomatis.',
    subtitle: 'Manga, webtoon, anime, film, serial, buku, komik & playlist YouTube — tersimpan otomatis di situs favoritmu tanpa perlu akun.',
    pinTip: 'Tips: klik **ikon puzzle** di kanan atas {browser}, lalu sematkan **Manga Tracker** agar selalu siap dalam 1 klik.',
    profileTitle: 'Pilih profilmu',
    profileHint: 'Pilih preset 1 klik agar tampilan rapi, lalu sesuaikan kategori di bawah kapan saja.',
    catLabel: 'Kategori aktif',
    cta: 'Mulai dengan profil ini →',
    featuresTitle: 'Semua fitur unggulan',
    featuresSub: 'Dirancang untuk kenyamanan baca, rekomendasi personal, dan tanpa ribet.',
    f1Title: 'Pelacakan 100% otomatis',
    f1Desc: 'Menyimpan chapter, episode, film & posisi scroll atau detik video secara presisi dengan proteksi salah klik.',
    f2Title: 'Mode Bioskop & Radio Tanpa Iklan',
    f2Desc: 'Latar Ambilight imersif, layar penuh asli, Auto-Scroll, dan 7 stasiun radio baca 24/7 bebas iklan.',
    f3Title: 'Kalender Rilis & DNA Selera',
    f3Desc: 'Pantau jadwal episode baru dan temukan anime musiman yang cocok dengan seleramu.',
    f4Title: 'Jembatan Anime → Manga / LN',
    f4Desc: 'Selesai satu musim? Langsung lihat chapter manga atau volume light novel yang tepat untuk lanjut baca.',
    f5Title: 'Statistik, Rekor & Wrapped PNG',
    f5Desc: 'Waktu tonton harian, streak, hari rekor, grafik 14 hari, dan kartu statistik PNG siap bagikan.',
    f6Title: 'Profil & Kecocokan Teman',
    f6Desc: 'Bandingkan % kesamaan selera dengan teman secara lokal dan buat kartu rekomendasi PNG.',
    f7Title: 'Tier List & Folder Kustom',
    f7Desc: 'Rapikan dengan folder berwarna, unggah cover sendiri, dan buat Tier List PNG dari ratingmu.',
    f8Title: 'Sinkronisasi & Impor Cepat',
    f8Desc: 'Sinkron ke AniList, MyAnimeList, Trakt atau Cloud opsional, serta impor daftar IMDb / MAL.',
    sCinema: 'Mode Bioskop',
    sFs: 'Layar penuh',
    sRadio: 'Radio Tanpa Iklan',
    sScroll: 'Auto-Scroll',
  },
  ja: {
    pageTitle: 'ようこそ — Manga Tracker',
    privacy: '100% ローカル・安心設計',
    lang: '言語',
    theme: 'テーマ',
    themeDark: 'ダーク',
    themeLight: 'ライト',
    themeAuto: 'システム',
    title: '読む・観るを、すべて自動でスマートに記録。',
    subtitle: '漫画、ウェブトゥーン、アニメ、映画、ドラマ、書籍、YouTube再生リストまで。お気に入りサイトで自動保存、アカウント不要。',
    pinTip: 'ヒント：{browser} 右上の **パズルアイコン** から **Manga Tracker** をピン留めするとワンクリックで開けます。',
    profileTitle: 'プロフィールを選択',
    profileHint: 'ワンクリックで表示を最適化し、下のチェックで自由にカスタマイズできます。',
    catLabel: '記録するカテゴリー',
    cta: 'この設定ではじめる →',
    featuresTitle: 'すべての機能',
    featuresSub: '快適な読書体験と発見のために設計されたオールインワン拡張機能。',
    f1Title: '完全自動トラッキング',
    f1Desc: '話数・エピソード・映画・スクロール位置や再生秒数まで自動記録。誤操作ガード付き。',
    f2Title: 'シネマモード＆広告なしラジオ',
    f2Desc: 'アンビエント背景、フルスクリーン、自動スクロール、7種の24時間広告なし読書ラジオ。',
    f3Title: '放送カレンダー＆好みDNA診断',
    f3Desc: '視聴中作品の最新話スケジュールと、あなたの評価傾向に合う今期アニメを提案。',
    f4Title: 'アニメ → 漫画・ラノベ続き案内',
    f4Desc: 'アニメ完走後、原作漫画の何話・ラノベの何巻から読めばいいかワンクリックで確認。',
    f5Title: '統計・最高記録＆PNGカード',
    f5Desc: '視聴時間、連続記録、自己ベスト日、14日グラフ、共有用PNGサマリーカードを生成。',
    f6Title: 'プロフィール＆フレンド相性診断',
    f6Desc: '友達との好みの一致率（％）を完全ローカル比較＆おすすめPNGカード作成。',
    f7Title: 'Tier List＆カスタムフォルダ',
    f7Desc: 'カラーフォルダ整理、カスタム表紙アップロード、評価からPNG Tier List作成。',
    f8Title: '外部連携＆インポート',
    f8Desc: 'AniList、MyAnimeList、Trakt、任意クラウド同期、IMDb / MAL一括インポート対応。',
    sCinema: 'シネマモード',
    sFs: 'フルスクリーン',
    sRadio: '広告なしラジオ',
    sScroll: '自動スクロール',
  },
  ru: {
    pageTitle: 'Добро пожаловать — Manga Tracker',
    privacy: '100% Локально · Приватно',
    lang: 'Язык',
    theme: 'Тема',
    themeDark: 'Тёмная',
    themeLight: 'Светлая',
    themeAuto: 'Система',
    title: 'Отслеживайте всё, что читаете и смотрите, без усилий.',
    subtitle: 'Манга, вебтуны, аниме, фильмы, сериалы, книги, комиксы и плейлисты YouTube — автосохранение на любимых сайтах без регистрации.',
    pinTip: 'Совет: нажмите на **значок пазла** в правом верхнем углу {browser} и закрепите **Manga Tracker** для быстрого доступа.',
    profileTitle: 'Выберите свой профиль',
    profileHint: 'Примените пресет в 1 клик, чтобы интерфейс оставался чистым, и настройте категории ниже.',
    catLabel: 'Отслеживаемые категории',
    cta: 'Начать с этим профилем →',
    featuresTitle: 'Всё уже включено',
    featuresSub: 'Создано для максимального комфорта, открытий и нуля лишних действий.',
    f1Title: '100% автотрекинг',
    f1Desc: 'Сохраняет главы, серии, фильмы и точную позицию чтения или таймкод видео с защитой от мискликов.',
    f2Title: 'Режим кино и Радио без рекламы',
    f2Desc: 'Адаптивная подсветка Ambilight, полный экран, автоскролл и 7 станций радио 24/7 без рекламы.',
    f3Title: 'Календарь релизов и ДНК вкуса',
    f3Desc: 'Расписание выхода серий ваших тайтлов и сезонные рекомендации на основе ваших оценок.',
    f4Title: 'Мост Аниме → Манга / Ранобэ',
    f4Desc: 'Досмотрели сезон? Узнайте точную главу манги или том ранобэ, чтобы продолжить историю.',
    f5Title: 'Статистика, рекорды и PNG',
    f5Desc: 'Время просмотра, серия дней, рекордный день, график за 14 дней и PNG-карточка итогов.',
    f6Title: 'Профиль и Совместимость с друзьями',
    f6Desc: 'Сравните вкусы с другом в % локально и создайте стильные PNG-карточки рекомендаций.',
    f7Title: 'Tier List и свои папки',
    f7Desc: 'Цветные папки, загрузка своих обложек и генерация Tier List в PNG по вашим оценкам.',
    f8Title: 'Синхронизация и импорт',
    f8Desc: 'AniList, MyAnimeList, Trakt, облачный бэкап по желанию и быстрый импорт из IMDb / MAL.',
    sCinema: 'Режим кино',
    sFs: 'Полный экран',
    sRadio: 'Радио без рекламы',
    sScroll: 'Автоскролл',
  },
  de: {
    pageTitle: 'Willkommen — Manga Tracker',
    privacy: '100 % Lokal · Privat',
    lang: 'Sprache',
    theme: 'Design',
    themeDark: 'Dunkel',
    themeLight: 'Hell',
    themeAuto: 'System',
    title: 'Verfolge alles, was du liest & schaust — ganz automatisch.',
    subtitle: 'Mangas, Webtoons, Anime, Filme, Serien, Bücher, Comics & YouTube-Playlists — automatisch auf deinen Lieblingsseiten gespeichert, ohne Konto.',
    pinTip: 'Tipp: Klicke oben rechts in {browser} auf das **Puzzle-Symbol** und hefte **Manga Tracker** mit 1 Klick an.',
    profileTitle: 'Wähle dein Profil',
    profileHint: 'Wähle ein Preset mit 1 Klick für eine aufgeräumte Oberfläche und passe die Kategorien unten an.',
    catLabel: 'Verfolgte Kategorien',
    cta: 'Mit diesem Profil starten →',
    featuresTitle: 'Alles inklusive',
    featuresSub: 'Entwickelt für Komfort, Entdeckungen und null Aufwand — direkt im Browser.',
    f1Title: '100 % automatisches Tracking',
    f1Desc: 'Speichert Kapitel, Folgen, Filme sowie exakte Scroll- oder Video-Position inklusive Verklick-Schutz.',
    f2Title: 'Kinomodus & Werbefreies Radio',
    f2Desc: 'Immersives Ambilight, echtes Vollbild, Auto-Scroll und 7 werbefreie 24/7-Leseradios.',
    f3Title: 'Release-Kalender & Geschmacks-DNA',
    f3Desc: 'Behalte neue Episoden im Blick und entdecke Saison-Animes passend zu deinem Geschmack.',
    f4Title: 'Brücke Anime → Manga / LN',
    f4Desc: 'Staffel beendet? Sieh sofort das exakte Manga-Kapitel oder den Light-Novel-Band zum Weiterlesen.',
    f5Title: 'Statistik, Rekorde & Wrapped PNG',
    f5Desc: 'Tägliche Watchtime, Streaks, Rekordtag, 14-Tage-Diagramm und teilbare PNG-Karten.',
    f6Title: 'Profil & Freunde-Affinität',
    f6Desc: 'Vergleiche deinen Geschmack in % lokal mit Freunden und exportiere PNG-Empfehlungskarten.',
    f7Title: 'Tier List & Eigene Ordner',
    f7Desc: 'Ordne mit farbigen Ordnern, lade eigene Cover hoch und erstelle PNG-Tier-Lists aus deinen Bewertungen.',
    f8Title: 'Sync & Importe',
    f8Desc: 'Synchronisiere mit AniList, MyAnimeList, Trakt oder Cloud-Backup und importiere IMDb / MAL-Listen.',
    sCinema: 'Kinomodus',
    sFs: 'Vollbild',
    sRadio: 'Werbefreies Radio',
    sScroll: 'Auto-Scroll',
  },
  it: {
    pageTitle: 'Benvenuto — Manga Tracker',
    privacy: '100% Locale · Privato',
    lang: 'Lingua',
    theme: 'Tema',
    themeDark: 'Scuro',
    themeLight: 'Chiaro',
    themeAuto: 'Sistema',
    title: 'Tieni traccia di tutto ciò che leggi e guardi, senza sforzo.',
    subtitle: 'Manga, webtoon, anime, film, serie TV, libri, fumetti e playlist YouTube — salvati automaticamente sui tuoi siti preferiti, senza account.',
    pinTip: 'Consiglio: clicca sull’**icona del puzzle** in alto a destra su {browser} e fissa **Manga Tracker** a un clic di distanza.',
    profileTitle: 'Scegli il tuo profilo',
    profileHint: 'Applica un profilo in 1 clic per un’interfaccia pulita, poi personalizza le categorie qui sotto.',
    catLabel: 'Categorie seguite',
    cta: 'Inizia con questo profilo →',
    featuresTitle: 'Tutto incluso',
    featuresSub: 'Progettata per il comfort, la scoperta e zero attrito — direttamente nel browser.',
    f1Title: 'Tracciamento 100% automatico',
    f1Desc: 'Salva capitoli, episodi, film e punto esatto di lettura o video con protezione anti-clic accidentale.',
    f2Title: 'Modalità Cinema e Radio senza pubblicità',
    f2Desc: 'Bande Ambilight, schermo intero reale, Auto-Scroll e 7 radio lettura 24/7 senza spot.',
    f3Title: 'Agenda uscite e DNA Gusti',
    f3Desc: 'Calendario dei prossimi episodi e consigli stagionali calibrati sui tuoi voti.',
    f4Title: 'Ponte Anime → Manga / LN',
    f4Desc: 'Stagione finita? Scopri subito il capitolo esatto del manga o il volume della light novel da cui ripartire.',
    f5Title: 'Statistiche, Record e Wrapped PNG',
    f5Desc: 'Ore viste, serie di giorni, giorno record, grafico 14 giorni e schede PNG condivisibili.',
    f6Title: 'Profilo e Affinità tra amici',
    f6Desc: 'Confronta i gusti in % con un amico in locale e genera schede di raccomandazione PNG.',
    f7Title: 'Tier List e Cartelle personalizzate',
    f7Desc: 'Organizza con cartelle colorate, carica copertine personalizzate e crea Tier List PNG.',
    f8Title: 'Sincronizzazione e Importazioni',
    f8Desc: 'Sincronizza con AniList, MyAnimeList, Trakt o Cloud opzionale e importa liste IMDb / MAL.',
    sCinema: 'Modalità Cinema',
    sFs: 'Schermo intero',
    sRadio: 'Radio senza pubblicità',
    sScroll: 'Auto-Scroll',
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
    themeSelect.value = currentThemeSetting === 'system' ? 'auto' : currentThemeSetting;
  }
}

function renderRichText(el, template) {
  if (!el) return;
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

function getCheckedCategories() {
  return Array.from(catContainer.querySelectorAll('input[type="checkbox"]:checked')).map(
    (cb) => cb.value
  );
}

function detectMatchingProfileId(cats) {
  const set = new Set(cats || []);
  for (const prof of USER_PROFILES) {
    if (prof.categories.length === set.size && prof.categories.every((c) => set.has(c))) {
      return prof.id;
    }
  }
  return '';
}

function syncProfileCardsHighlight() {
  const matched = detectMatchingProfileId(getCheckedCategories());
  profilesContainer?.querySelectorAll('.profile-card[data-profile-id]').forEach((card) => {
    card.classList.toggle('is-active', card.dataset.profileId === matched);
  });
}

function applyWelcomeLanguage(lang) {
  const code = WELCOME_COPY[lang] ? lang : 'en';
  const c = WELCOME_COPY[code];
  setLanguage(code);
  applyTranslations();

  document.documentElement.lang = code;
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  document.title = c.pageTitle;

  const setText = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };

  setText('w-privacy-badge', c.privacy);
  setText('lbl-lang', c.lang);
  setText('lbl-theme', c.theme);
  if (themeSelect) {
    themeSelect.options[0].textContent = c.themeDark;
    themeSelect.options[1].textContent = c.themeLight;
    themeSelect.options[2].textContent = c.themeAuto;
  }

  setText('w-title', c.title);
  setText('w-subtitle', c.subtitle);
  renderRichText(document.getElementById('w-pin-tip'), c.pinTip);

  setText('w-profile-title', c.profileTitle);
  setText('w-profile-hint', c.profileHint);
  setText('w-cat-label', c.catLabel);
  if (btnStart) btnStart.textContent = c.cta;

  setText('w-features-title', c.featuresTitle);
  setText('w-features-sub', c.featuresSub);
  for (let i = 1; i <= 8; i++) {
    setText(`wf-${i}-title`, c[`f${i}Title`]);
    setText(`wf-${i}-desc`, c[`f${i}Desc`]);
  }
  setText('ws-cinema', c.sCinema);
  setText('ws-fs', c.sFs);
  setText('ws-radio', c.sRadio);
  setText('ws-scroll', c.sScroll);
}

async function persistSelection() {
  const checked = getCheckedCategories();
  const safe = checked.length > 0 ? checked : USER_PROFILES[0].categories;
  const matched = detectMatchingProfileId(safe);
  await saveSettings({
    enabledCategories: safe,
    userProfile: matched,
    onboardingDone: true,
  });
}

async function init() {
  for (const [code, label] of Object.entries(LANGUAGES)) {
    const opt = document.createElement('option');
    opt.value = code;
    opt.textContent = label;
    langSelect.appendChild(opt);
  }

  const settings = await getSettings();
  const browserLang = (navigator.language || 'en').slice(0, 2).toLowerCase();
  const initialLang = WELCOME_COPY[settings.language]
    ? settings.language
    : WELCOME_COPY[browserLang]
      ? browserLang
      : 'en';

  langSelect.value = initialLang;
  applyTheme(settings.theme || 'dark');
  applyWelcomeLanguage(initialLang);

  const enabled = settings.enabledCategories || USER_PROFILES[0].categories;
  catContainer.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
    cb.checked = enabled.includes(cb.value);
  });
  syncProfileCardsHighlight();

  profilesContainer?.addEventListener('click', async (e) => {
    const card = e.target.closest('.profile-card[data-profile-id]');
    if (!card) return;
    const prof = USER_PROFILES.find((p) => p.id === card.dataset.profileId);
    if (!prof) return;
    catContainer.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
      cb.checked = prof.categories.includes(cb.value);
    });
    syncProfileCardsHighlight();
    await persistSelection();
  });

  catContainer.addEventListener('change', async (e) => {
    const checked = getCheckedCategories();
    if (checked.length === 0) {
      e.target.checked = true;
      return;
    }
    syncProfileCardsHighlight();
    await persistSelection();
  });

  langSelect.addEventListener('change', async () => {
    const chosen = langSelect.value;
    applyWelcomeLanguage(chosen);
    await saveSettings({ language: chosen });
  });

  themeSelect.addEventListener('change', async () => {
    const chosen = themeSelect.value;
    applyTheme(chosen);
    await saveSettings({ theme: chosen });
  });

  colorSchemeMedia.addEventListener('change', () => {
    if (currentThemeSetting === 'auto' || currentThemeSetting === 'system') {
      applyTheme(currentThemeSetting);
    }
  });

  btnStart.addEventListener('click', async () => {
    await saveSettings({
      language: langSelect.value,
      theme: themeSelect.value,
      onboardingDone: true,
    });
    await persistSelection();
    window.close();
  });
}

init();
