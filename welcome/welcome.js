import { getSettings, saveSettings } from '../shared/storage.js';
import { applyTranslations, LANGUAGES, setLanguage } from '../shared/i18n.js';

const langSelect = document.getElementById('welcome-lang');
const themeSelect = document.getElementById('welcome-theme');
const catContainer = document.getElementById('welcome-categories');
const btnToggleAll = document.getElementById('btn-toggle-all');
const selectedCountEl = document.getElementById('w-selected-count');
const selectionStatusEl = selectedCountEl?.closest('.selection-status');
const btnStart = document.getElementById('btn-start');
const btnStartLabel = document.getElementById('btn-start-label');

const IS_FIREFOX = /\bFirefox\//i.test(navigator.userAgent);
const BROWSER_NAME = IS_FIREFOX ? 'Firefox' : 'Chrome';

let currentLang = 'en';
let currentThemeSetting = 'dark';
const colorSchemeMedia = window.matchMedia('(prefers-color-scheme: light)');

const WELCOME_COPY = {
  en: {
    pageTitle: 'Welcome · Kuvio',
    lang: 'Language',
    theme: 'Theme',
    themeDark: 'Dark',
    themeLight: 'Light',
    themeAuto: 'System',
    title: 'What do you want to track?',
    subtitle: 'You can change this anytime in settings.',
    pickOne: 'Pick at least one category',
    selectedCount: '{n} selected',
    selectAll: 'Select all',
    clearAll: 'Clear all',
    cta: 'Get started',
    savedNotice: 'Saved!',
    nextHint: 'Open any chapter or episode on your usual site. Kuvio handles the rest.',
    pinTip: 'Tip: click the **puzzle icon** in {browser} and pin **Kuvio** for 1-click access.',
  },
  fr: {
    pageTitle: 'Bienvenue · Kuvio',
    lang: 'Langue',
    theme: 'Thème',
    themeDark: 'Sombre',
    themeLight: 'Clair',
    themeAuto: 'Système',
    title: 'Que veux-tu suivre ?',
    subtitle: 'Modifiable à tout moment dans les paramètres.',
    pickOne: 'Choisis au moins une catégorie',
    selectedCount: '{n} sélectionnée(s)',
    selectAll: 'Tout sélectionner',
    clearAll: 'Tout décocher',
    cta: "C'est parti",
    savedNotice: 'Enregistré !',
    nextHint: "Ouvre simplement un chapitre ou un épisode sur ton site habituel, Kuvio s'occupe du reste.",
    pinTip: "Astuce : clique sur **l'icône puzzle** de {browser} et épingle **Kuvio** pour l'ouvrir en un clic.",
  },
  zh: {
    pageTitle: '欢迎 · Kuvio',
    lang: '语言',
    theme: '主题',
    themeDark: '深色',
    themeLight: '浅色',
    themeAuto: '跟随系统',
    title: '你想追踪什么内容？',
    subtitle: '随时可在设置中更改。',
    pickOne: '请至少选择一个分类',
    selectedCount: '已选 {n} 项',
    selectAll: '全选',
    clearAll: '全部取消',
    cta: '开始使用',
    savedNotice: '已保存！',
    nextHint: '打开你常看的章节或剧集页面，剩下的交给 Kuvio。',
    pinTip: '提示：点击 {browser} 右上角的 **拼图图标** 并固定 **Kuvio**，一键打开。',
  },
  es: {
    pageTitle: 'Bienvenido · Kuvio',
    lang: 'Idioma',
    theme: 'Tema',
    themeDark: 'Oscuro',
    themeLight: 'Claro',
    themeAuto: 'Sistema',
    title: '¿Qué quieres seguir?',
    subtitle: 'Puedes cambiarlo en cualquier momento en los ajustes.',
    pickOne: 'Elige al menos una categoría',
    selectedCount: '{n} seleccionada(s)',
    selectAll: 'Seleccionar todo',
    clearAll: 'Desmarcar todo',
    cta: 'Empezar',
    savedNotice: '¡Guardado!',
    nextHint: 'Abre cualquier capítulo o episodio en tu sitio habitual. Kuvio hace el resto.',
    pinTip: 'Consejo: pulsa el **icono de puzle** en {browser} y fija **Kuvio** para abrirlo en 1 clic.',
  },
  ar: {
    pageTitle: 'مرحباً · Kuvio',
    lang: 'اللغة',
    theme: 'المظهر',
    themeDark: 'داكن',
    themeLight: 'فاتح',
    themeAuto: 'النظام',
    title: 'ماذا تريد أن تتابع؟',
    subtitle: 'يمكنك تغيير ذلك في أي وقت من الإعدادات.',
    pickOne: 'اختر فئة واحدة على الأقل',
    selectedCount: 'تم تحديد {n}',
    selectAll: 'تحديد الكل',
    clearAll: 'إلغاء الكل',
    cta: 'ابدأ الآن',
    savedNotice: 'تم الحفظ!',
    nextHint: 'افتح أي فصل أو حلقة على موقعك المعتاد، وسيتولى Kuvio الباقي.',
    pinTip: 'نصيحة: انقر على **أيقونة الأحجية** في {browser} وثبّت **Kuvio** للوصول بنقرة واحدة.',
  },
  pt: {
    pageTitle: 'Bem-vindo · Kuvio',
    lang: 'Idioma',
    theme: 'Tema',
    themeDark: 'Escuro',
    themeLight: 'Claro',
    themeAuto: 'Sistema',
    title: 'O que você quer acompanhar?',
    subtitle: 'Você pode mudar isso quando quiser nas configurações.',
    pickOne: 'Escolha pelo menos uma categoria',
    selectedCount: '{n} selecionada(s)',
    selectAll: 'Selecionar tudo',
    clearAll: 'Limpar tudo',
    cta: 'Começar',
    savedNotice: 'Salvo!',
    nextHint: 'Abra qualquer capítulo ou episódio no seu site habitual. O Kuvio faz o resto.',
    pinTip: 'Dica: clique no **ícone de quebra-cabeça** no {browser} e fixe o **Kuvio** para abrir em 1 clique.',
  },
  id: {
    pageTitle: 'Selamat Datang · Kuvio',
    lang: 'Bahasa',
    theme: 'Tema',
    themeDark: 'Gelap',
    themeLight: 'Terang',
    themeAuto: 'Sistem',
    title: 'Apa yang ingin kamu lacak?',
    subtitle: 'Kamu bisa mengubahnya kapan saja di pengaturan.',
    pickOne: 'Pilih minimal satu kategori',
    selectedCount: '{n} dipilih',
    selectAll: 'Pilih semua',
    clearAll: 'Hapus semua',
    cta: 'Mulai',
    savedNotice: 'Tersimpan!',
    nextHint: 'Buka chapter atau episode apa saja di situs favoritmu. Kuvio mengurus sisanya.',
    pinTip: 'Tips: klik **ikon puzzle** di {browser} lalu sematkan **Kuvio** untuk akses 1 klik.',
  },
  ja: {
    pageTitle: 'ようこそ · Kuvio',
    lang: '言語',
    theme: 'テーマ',
    themeDark: 'ダーク',
    themeLight: 'ライト',
    themeAuto: 'システム',
    title: '何を記録しますか？',
    subtitle: '設定からいつでも変更できます。',
    pickOne: 'カテゴリーを1つ以上選んでください',
    selectedCount: '{n}件選択中',
    selectAll: 'すべて選択',
    clearAll: 'すべて解除',
    cta: 'はじめる',
    savedNotice: '保存しました！',
    nextHint: 'いつものサイトで話数やエピソードを開くだけ。あとは Kuvio におまかせ。',
    pinTip: 'ヒント：{browser} の **パズルアイコン** から **Kuvio** をピン留めするとすぐ開けます。',
  },
  ru: {
    pageTitle: 'Добро пожаловать · Kuvio',
    lang: 'Язык',
    theme: 'Тема',
    themeDark: 'Тёмная',
    themeLight: 'Светлая',
    themeAuto: 'Система',
    title: 'Что вы хотите отслеживать?',
    subtitle: 'Это можно изменить в любой момент в настройках.',
    pickOne: 'Выберите хотя бы одну категорию',
    selectedCount: 'Выбрано: {n}',
    selectAll: 'Выбрать все',
    clearAll: 'Снять все',
    cta: 'Начать',
    savedNotice: 'Сохранено!',
    nextHint: 'Просто откройте любую главу или серию на привычном сайте. Остальное сделает Kuvio.',
    pinTip: 'Совет: нажмите **значок пазла** в {browser} и закрепите **Kuvio** для быстрого доступа.',
  },
  de: {
    pageTitle: 'Willkommen · Kuvio',
    lang: 'Sprache',
    theme: 'Design',
    themeDark: 'Dunkel',
    themeLight: 'Hell',
    themeAuto: 'System',
    title: 'Was möchtest du verfolgen?',
    subtitle: 'Jederzeit in den Einstellungen änderbar.',
    pickOne: 'Wähle mindestens eine Kategorie',
    selectedCount: '{n} ausgewählt',
    selectAll: 'Alle wählen',
    clearAll: 'Alle abwählen',
    cta: 'Los geht’s',
    savedNotice: 'Gespeichert!',
    nextHint: 'Öffne einfach ein Kapitel oder eine Folge auf deiner gewohnten Seite. Kuvio erledigt den Rest.',
    pinTip: 'Tipp: Klicke auf das **Puzzle-Symbol** in {browser} und hefte **Kuvio** für 1-Klick-Zugriff an.',
  },
  it: {
    pageTitle: 'Benvenuto · Kuvio',
    lang: 'Lingua',
    theme: 'Tema',
    themeDark: 'Scuro',
    themeLight: 'Chiaro',
    themeAuto: 'Sistema',
    title: 'Cosa vuoi seguire?',
    subtitle: 'Puoi cambiarlo in qualsiasi momento nelle impostazioni.',
    pickOne: 'Scegli almeno una categoria',
    selectedCount: '{n} selezionata/e',
    selectAll: 'Seleziona tutto',
    clearAll: 'Deseleziona tutto',
    cta: 'Inizia',
    savedNotice: 'Salvato!',
    nextHint: 'Apri un capitolo o un episodio sul tuo sito abituale. Al resto pensa Kuvio.',
    pinTip: 'Consiglio: clicca sull’**icona del puzzle** in {browser} e fissa **Kuvio** per aprirlo in 1 clic.',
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

function getAllCheckboxes() {
  return Array.from(catContainer.querySelectorAll('input[type="checkbox"]'));
}

function getCheckedCategories() {
  return getAllCheckboxes()
    .filter((cb) => cb.checked)
    .map((cb) => cb.value);
}

function syncSelectionUI() {
  const c = WELCOME_COPY[currentLang] || WELCOME_COPY.en;
  const all = getAllCheckboxes();
  let checkedCount = 0;

  for (const cb of all) {
    if (cb.checked) checkedCount++;
    cb.closest('.cat-tile')?.classList.toggle('is-checked', cb.checked);
  }

  if (selectedCountEl) {
    selectedCountEl.textContent =
      checkedCount > 0 ? c.selectedCount.replace('{n}', String(checkedCount)) : c.pickOne;
    selectedCountEl.classList.toggle('has-selection', checkedCount > 0);
  }
  selectionStatusEl?.classList.toggle('has-selection', checkedCount > 0);

  if (btnToggleAll) {
    btnToggleAll.textContent = checkedCount === all.length ? c.clearAll : c.selectAll;
  }

  if (btnStart) {
    btnStart.disabled = checkedCount === 0;
  }
}

function applyWelcomeLanguage(lang) {
  const code = WELCOME_COPY[lang] ? lang : 'en';
  currentLang = code;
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

  setText('lbl-lang', c.lang);
  setText('lbl-theme', c.theme);
  if (langSelect) {
    langSelect.setAttribute('aria-label', c.lang);
  }
  if (themeSelect) {
    themeSelect.setAttribute('aria-label', c.theme);
    themeSelect.options[0].textContent = c.themeDark;
    themeSelect.options[1].textContent = c.themeLight;
    themeSelect.options[2].textContent = c.themeAuto;
  }

  setText('w-title', c.title);
  setText('w-subtitle', c.subtitle);
  setText('w-next-hint', c.nextHint);
  renderRichText(document.getElementById('w-pin-tip'), c.pinTip);
  if (btnStartLabel) btnStartLabel.textContent = c.cta;

  syncSelectionUI();
}

async function init() {
  for (const lang of LANGUAGES) {
    const opt = document.createElement('option');
    opt.value = lang.code;
    opt.textContent = lang.label;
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

  // New installs start with ALL categories unchecked; returning users keep their saved selection.
  const returningCats =
    settings.onboardingDone === true &&
    Array.isArray(settings.enabledCategories) &&
    settings.enabledCategories.length > 0
      ? settings.enabledCategories
      : [];

  for (const cb of getAllCheckboxes()) {
    cb.checked = returningCats.includes(cb.value);
  }

  applyWelcomeLanguage(initialLang);

  catContainer.addEventListener('change', () => {
    syncSelectionUI();
  });

  btnToggleAll.addEventListener('click', () => {
    const all = getAllCheckboxes();
    const shouldCheckAll = all.some((cb) => !cb.checked);
    for (const cb of all) cb.checked = shouldCheckAll;
    syncSelectionUI();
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
    const checked = getCheckedCategories();
    if (checked.length === 0) return;
    btnStart.disabled = true;
    await saveSettings({
      enabledCategories: checked,
      userProfile: '',
      language: langSelect.value,
      theme: themeSelect.value,
      onboardingDone: true,
    });
    const c = WELCOME_COPY[currentLang] || WELCOME_COPY.en;
    btnStart.classList.add('is-saved');
    if (btnStartLabel) btnStartLabel.textContent = c.savedNotice;
    setTimeout(() => {
      window.close();
    }, 180);
  });
}

init();
