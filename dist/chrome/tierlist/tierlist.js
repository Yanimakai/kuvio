import { getAllBookmarks, getSettings } from '../shared/storage.js';
import { sanitizeCoverUrl, sanitizeUrl } from '../shared/sanitizer.js';
import { setLanguage, t } from '../shared/i18n.js';

const DEFAULT_TIERS = [
  { name: 'S+', min: 10, color: '#ff4d4d' },
  { name: 'S', min: 9, color: '#ff7f50' },
  { name: 'A', min: 8, color: '#ffb347' },
  { name: 'B', min: 7, color: '#ffd700' },
  { name: 'C', min: 6, color: '#9acd32' },
  { name: 'D', min: 4, color: '#4db8ff' },
  { name: 'E', min: 2, color: '#a78bfa' },
  { name: 'F', min: 0, color: '#6b7280' },
];

const CATEGORY_I18N_KEY = {
  manga: 'catManga',
  manhwa: 'catManhwa',
  manhua: 'catManhua',
  ln: 'catLn',
  book: 'catBook',
  anime: 'catAnime',
  series: 'catSeries',
  movie: 'catMovie',
  youtube: 'catYoutube',
  other: 'catOther',
};

const COMMA_DECIMAL_LANGS = new Set(['fr', 'es', 'pt', 'de', 'it', 'ru', 'id']);

const TIERLIST_COPY = {
  en: {
    pageTitle: 'Kuvio · My Tier List',
    heading: 'My Tier List',
    canvasTitle: 'My Tier List · Kuvio',
    loading: 'Loading...',
    showScores: 'Show ratings',
    showEmpty: 'Show empty tiers',
    download: 'Download PNG',
    copy: 'Copy image',
    share: 'Share',
    ratedSingle: '{n} rated work',
    ratedPlural: '{n} rated works',
    empty: 'No rated works in the selected categories. Rate your titles out of 10 in the extension, then regenerate your Tier List!',
    downloaded: 'PNG image downloaded!',
    downloadErr: 'Unable to generate PNG.',
    copied: 'Image copied! Paste it with Ctrl + V in Discord, WhatsApp, or anywhere.',
    copyErr: 'Copy blocked by browser: use "Download PNG".',
    shareTitle: 'My Tier List',
    shareText: 'Here is my Tier List generated with Kuvio!',
    shareFallback: 'Native share unavailable here: image copied to clipboard (Ctrl + V)!',
    shareErr: 'Share canceled or unavailable.',
  },
  fr: {
    pageTitle: 'Kuvio · Ma Tier List',
    heading: 'Ma Tier List',
    canvasTitle: 'Ma Tier List · Kuvio',
    loading: 'Chargement...',
    showScores: 'Afficher les notes',
    showEmpty: 'Afficher les tiers vides',
    download: 'Télécharger PNG',
    copy: "Copier l'image",
    share: 'Partager',
    ratedSingle: '{n} œuvre notée',
    ratedPlural: '{n} œuvres notées',
    empty: "Aucune œuvre notée dans les catégories sélectionnées. Ajoute des notes sur 10 depuis l'extension puis régénère ta Tier List !",
    downloaded: 'Image PNG téléchargée !',
    downloadErr: 'Impossible de générer le PNG.',
    copied: 'Image copiée ! Tu peux faire Ctrl + V dans WhatsApp, Discord ou Gmail.',
    copyErr: 'Copie bloquée par le navigateur : utilise « Télécharger PNG ».',
    shareTitle: 'Ma Tier List',
    shareText: 'Voici ma Tier List générée avec Kuvio !',
    shareFallback: 'Partage natif non supporté ici : image copiée dans le presse-papiers (Ctrl + V) !',
    shareErr: 'Partage annulé ou indisponible.',
  },
  zh: {
    pageTitle: 'Kuvio · 我的排行榜',
    heading: '我的 Tier List',
    canvasTitle: '我的 Tier List · Kuvio',
    loading: '加载中...',
    showScores: '显示评分',
    showEmpty: '显示空白等级',
    download: '下载 PNG',
    copy: '复制图片',
    share: '分享',
    ratedSingle: '{n} 部已评分作品',
    ratedPlural: '{n} 部已评分作品',
    empty: '所选分类中没有已评分的作品。请先在扩展中给作品评分（满分 10 分），再重新生成！',
    downloaded: 'PNG 图片已下载！',
    downloadErr: '无法生成 PNG 图片。',
    copied: '图片已复制！可直接 Ctrl + V 粘贴到 Discord、微信等处。',
    copyErr: '浏览器阻止了复制，请使用“下载 PNG”。',
    shareTitle: '我的 Tier List',
    shareText: '这是我用 Kuvio 生成的 Tier List！',
    shareFallback: '不支持系统分享：图片已复制到剪贴板 (Ctrl + V)！',
    shareErr: '分享已取消或不可用。',
  },
  es: {
    pageTitle: 'Kuvio · Mi Tier List',
    heading: 'Mi Tier List',
    canvasTitle: 'Mi Tier List · Kuvio',
    loading: 'Cargando...',
    showScores: 'Mostrar notas',
    showEmpty: 'Mostrar niveles vacíos',
    download: 'Descargar PNG',
    copy: 'Copiar imagen',
    share: 'Compartir',
    ratedSingle: '{n} obra puntuada',
    ratedPlural: '{n} obras puntuadas',
    empty: 'No hay obras puntuadas en las categorías seleccionadas. Puntúa tus títulos sobre 10 en la extensión y vuelve a generarla.',
    downloaded: '¡Imagen PNG descargada!',
    downloadErr: 'No se pudo generar el PNG.',
    copied: '¡Imagen copiada! Puedes pegarla con Ctrl + V en Discord o WhatsApp.',
    copyErr: 'Copia bloqueada por el navegador: usa «Descargar PNG».',
    shareTitle: 'Mi Tier List',
    shareText: '¡Aquí tienes mi Tier List creada con Kuvio!',
    shareFallback: 'Compartir no disponible aquí: ¡imagen copiada al portapapeles (Ctrl + V)!',
    shareErr: 'Compartir cancelado o no disponible.',
  },
  ar: {
    pageTitle: 'Kuvio · قائمة الترتيب الخاصة بي',
    heading: 'قائمة Tier List الخاصة بي',
    canvasTitle: 'Tier List · Kuvio',
    loading: 'جارٍ التحميل...',
    showScores: 'إظهار التقييمات',
    showEmpty: 'إظهار الفئات الفارغة',
    download: 'تنزيل PNG',
    copy: 'نسخ الصورة',
    share: 'مشاركة',
    ratedSingle: '{n} عمل مُقيَّم',
    ratedPlural: '{n} أعمال مُقيَّمة',
    empty: 'لا توجد أعمال مُقيَّمة في الفئات المختارة. أضف تقييمات من 10 في الإضافة ثم أعد إنشاء القائمة!',
    downloaded: 'تم تنزيل صورة PNG!',
    downloadErr: 'تعذّر إنشاء صورة PNG.',
    copied: 'تم نسخ الصورة! يمكنك لصقها عبر Ctrl + V في Discord أو WhatsApp.',
    copyErr: 'المتصفح منع النسخ: استخدم «تنزيل PNG».',
    shareTitle: 'قائمة Tier List الخاصة بي',
    shareText: 'هذه قائمتي التي أنشأتها عبر Kuvio!',
    shareFallback: 'المشاركة غير مدعومة هنا: تم نسخ الصورة إلى الحافظة (Ctrl + V)!',
    shareErr: 'تم إلغاء المشاركة أو أنها غير متوفرة.',
  },
  pt: {
    pageTitle: 'Kuvio · Minha Tier List',
    heading: 'Minha Tier List',
    canvasTitle: 'Minha Tier List · Kuvio',
    loading: 'Carregando...',
    showScores: 'Mostrar notas',
    showEmpty: 'Mostrar tiers vazios',
    download: 'Baixar PNG',
    copy: 'Copiar imagem',
    share: 'Compartilhar',
    ratedSingle: '{n} obra avaliada',
    ratedPlural: '{n} obras avaliadas',
    empty: 'Nenhuma obra avaliada nas categorias selecionadas. Dê notas de 0 a 10 na extensão e gere sua Tier List novamente!',
    downloaded: 'Imagem PNG baixada!',
    downloadErr: 'Não foi possível gerar o PNG.',
    copied: 'Imagem copiada! Cole com Ctrl + V no WhatsApp ou Discord.',
    copyErr: 'Cópia bloqueada pelo navegador: use "Baixar PNG".',
    shareTitle: 'Minha Tier List',
    shareText: 'Confira minha Tier List gerada com o Kuvio!',
    shareFallback: 'Compartilhamento nativo indisponível: imagem copiada para a área de transferência (Ctrl + V)!',
    shareErr: 'Compartilhamento cancelado ou indisponível.',
  },
  id: {
    pageTitle: 'Kuvio · Tier List Saya',
    heading: 'Tier List Saya',
    canvasTitle: 'Tier List Saya · Kuvio',
    loading: 'Memuat...',
    showScores: 'Tampilkan nilai',
    showEmpty: 'Tampilkan tier kosong',
    download: 'Unduh PNG',
    copy: 'Salin gambar',
    share: 'Bagikan',
    ratedSingle: '{n} judul dinilai',
    ratedPlural: '{n} judul dinilai',
    empty: 'Belum ada judul yang dinilai di kategori terpilih. Beri nilai hingga 10 di ekstensi lalu buat ulang Tier List!',
    downloaded: 'Gambar PNG diunduh!',
    downloadErr: 'Gagal membuat PNG.',
    copied: 'Gambar disalin! Tempel dengan Ctrl + V di Discord atau WhatsApp.',
    copyErr: 'Salin diblokir browser: gunakan "Unduh PNG".',
    shareTitle: 'Tier List Saya',
    shareText: 'Ini Tier List buatan saya dengan Kuvio!',
    shareFallback: 'Berbagi tidak didukung di sini: gambar disalin ke papan klip (Ctrl + V)!',
    shareErr: 'Berbagi dibatalkan atau tidak tersedia.',
  },
  ja: {
    pageTitle: 'Kuvio · マイ Tier List',
    heading: 'マイ Tier List',
    canvasTitle: 'マイ Tier List · Kuvio',
    loading: '読み込み中...',
    showScores: '評価を表示',
    showEmpty: '空のランクを表示',
    download: 'PNG を保存',
    copy: '画像をコピー',
    share: '共有',
    ratedSingle: '評価済み {n} 作品',
    ratedPlural: '評価済み {n} 作品',
    empty: '選択したカテゴリに評価済みの作品がありません。拡張機能で10点満点の評価を付けてから再生成してください。',
    downloaded: 'PNG 画像を保存しました！',
    downloadErr: 'PNG を生成できませんでした。',
    copied: '画像をコピーしました！Discord などに Ctrl + V で貼り付けできます。',
    copyErr: 'コピーがブロックされました。「PNG を保存」をお使いください。',
    shareTitle: 'マイ Tier List',
    shareText: 'Kuvio で作成した Tier List です！',
    shareFallback: '共有機能に非対応のため、画像をクリップボードにコピーしました (Ctrl + V)！',
    shareErr: '共有がキャンセルされたか利用できません。',
  },
  ru: {
    pageTitle: 'Kuvio · Мой Tier List',
    heading: 'Мой Tier List',
    canvasTitle: 'Мой Tier List · Kuvio',
    loading: 'Загрузка...',
    showScores: 'Показать оценки',
    showEmpty: 'Показать пустые уровни',
    download: 'Скачать PNG',
    copy: 'Копировать',
    share: 'Поделиться',
    ratedSingle: '{n} оценённый тайтл',
    ratedPlural: 'Оценено тайтлов: {n}',
    empty: 'В выбранных категориях нет оценённых тайтлов. Поставьте оценки до 10 в расширении и создайте Tier List снова!',
    downloaded: 'Изображение PNG скачано!',
    downloadErr: 'Не удалось создать PNG.',
    copied: 'Изображение скопировано! Вставьте через Ctrl + V в Discord или Telegram.',
    copyErr: 'Копирование заблокировано браузером: используйте «Скачать PNG».',
    shareTitle: 'Мой Tier List',
    shareText: 'Вот мой Tier List, созданный в Kuvio!',
    shareFallback: 'Системный шеринг недоступен: изображение скопировано в буфер обмена (Ctrl + V)!',
    shareErr: 'Отправка отменена или недоступна.',
  },
  de: {
    pageTitle: 'Kuvio · Meine Tier List',
    heading: 'Meine Tier List',
    canvasTitle: 'Meine Tier List · Kuvio',
    loading: 'Wird geladen...',
    showScores: 'Bewertungen anzeigen',
    showEmpty: 'Leere Stufen anzeigen',
    download: 'PNG herunterladen',
    copy: 'Bild kopieren',
    share: 'Teilen',
    ratedSingle: '{n} bewerteter Titel',
    ratedPlural: '{n} bewertete Titel',
    empty: 'Keine bewerteten Titel in den gewählten Kategorien. Bewerte Werke bis 10 in der Erweiterung und erstelle die Tier List neu!',
    downloaded: 'PNG-Bild heruntergeladen!',
    downloadErr: 'PNG konnte nicht erstellt werden.',
    copied: 'Bild kopiert! Mit Strg + V in Discord oder WhatsApp einfügen.',
    copyErr: 'Kopieren vom Browser blockiert: nutze „PNG herunterladen“.',
    shareTitle: 'Meine Tier List',
    shareText: 'Hier ist meine mit Kuvio erstellte Tier List!',
    shareFallback: 'Teilen hier nicht unterstützt: Bild in die Zwischenablage kopiert (Strg + V)!',
    shareErr: 'Teilen abgebrochen oder nicht verfügbar.',
  },
  it: {
    pageTitle: 'Kuvio · La mia Tier List',
    heading: 'La mia Tier List',
    canvasTitle: 'La mia Tier List · Kuvio',
    loading: 'Caricamento...',
    showScores: 'Mostra voti',
    showEmpty: 'Mostra livelli vuoti',
    download: 'Scarica PNG',
    copy: 'Copia immagine',
    share: 'Condividi',
    ratedSingle: '{n} opera valutata',
    ratedPlural: '{n} opere valutate',
    empty: 'Nessuna opera valutata nelle categorie selezionate. Dai un voto fino a 10 nell’estensione e rigenera la Tier List!',
    downloaded: 'Immagine PNG scaricata!',
    downloadErr: 'Impossibile generare il PNG.',
    copied: 'Immagine copiata! Incollala con Ctrl + V su WhatsApp o Discord.',
    copyErr: 'Copia bloccata dal browser: usa «Scarica PNG».',
    shareTitle: 'La mia Tier List',
    shareText: 'Ecco la mia Tier List creata con Kuvio!',
    shareFallback: 'Condivisione nativa non disponibile: immagine copiata negli appunti (Ctrl + V)!',
    shareErr: 'Condivisione annullata o non disponibile.',
  },
};

const boardEl = document.getElementById('tierlist-board');
const headingEl = document.getElementById('tl-heading');
const subtitleEl = document.getElementById('tl-subtitle');
const statusEl = document.getElementById('tl-status');
const lblShowScores = document.getElementById('lbl-show-scores');
const lblShowEmpty = document.getElementById('lbl-show-empty');
const toggleScores = document.getElementById('toggle-scores');
const toggleEmpty = document.getElementById('toggle-empty');
const btnDownload = document.getElementById('btn-download');
const btnCopy = document.getElementById('btn-copy');
const btnShare = document.getElementById('btn-share');

const colorSchemeMedia = window.matchMedia('(prefers-color-scheme: light)');

let currentLang = 'en';
let currentThemeSetting = 'dark';
let computedTiers = [];
let activeCategories = [];
let totalRatedCount = 0;

function copyOf(key) {
  const dict = TIERLIST_COPY[currentLang] || TIERLIST_COPY.en;
  return dict[key] ?? TIERLIST_COPY.en[key] ?? '';
}

function getCategoryLabel(cat) {
  const i18nKey = CATEGORY_I18N_KEY[cat];
  return i18nKey ? t(i18nKey) : cat;
}

function resolveEffectiveTheme(themePref) {
  if (themePref === 'light') return 'light';
  if (themePref === 'auto' || themePref === 'system') {
    return colorSchemeMedia.matches ? 'light' : 'dark';
  }
  return 'dark';
}

function applyTheme(themePref) {
  currentThemeSetting = themePref || 'dark';
  document.documentElement.dataset.theme = resolveEffectiveTheme(currentThemeSetting);
}

function applyLanguageUI(langCode) {
  currentLang = langCode || 'en';
  setLanguage(currentLang);
  document.documentElement.lang = currentLang;
  document.documentElement.dir = currentLang === 'ar' ? 'rtl' : 'ltr';
  document.title = copyOf('pageTitle');

  if (headingEl) headingEl.textContent = copyOf('heading');
  if (lblShowScores) lblShowScores.textContent = copyOf('showScores');
  if (lblShowEmpty) lblShowEmpty.textContent = copyOf('showEmpty');
  if (btnDownload) btnDownload.textContent = copyOf('download');
  if (btnCopy) btnCopy.textContent = copyOf('copy');
  if (btnShare) btnShare.textContent = copyOf('share');
}

function updateSubtitle() {
  const catText = activeCategories.map((c) => getCategoryLabel(c)).join(' · ');
  const countTemplate = totalRatedCount === 1 ? copyOf('ratedSingle') : copyOf('ratedPlural');
  const countText = countTemplate.replace('{n}', String(totalRatedCount));
  subtitleEl.textContent = `${countText} · ${catText}`;
}

function showStatus(text, isError = false) {
  statusEl.textContent = text;
  statusEl.classList.toggle('error', isError);
  statusEl.classList.remove('hidden');
  setTimeout(() => statusEl.classList.add('hidden'), 4000);
}

function formatScore(val) {
  const str = String(val);
  return COMMA_DECIMAL_LANGS.has(currentLang) ? str.replace('.', ',') : str;
}

function getTierRangeLabel(tiers, index) {
  const current = tiers[index];
  if (index === 0) {
    return current.min === 10 ? '10' : `≥ ${formatScore(current.min)}`;
  }
  const upper = tiers[index - 1].min;
  return `${formatScore(current.min)} – ${formatScore(upper)}[`;
}

async function init() {
  const [settings, { tierlist_config_v1: savedConfig }, bookmarksDict] = await Promise.all([
    getSettings(),
    chrome.storage.local.get('tierlist_config_v1'),
    getAllBookmarks(),
  ]);

  applyTheme(settings.theme || 'dark');
  applyLanguageUI(settings.language || 'en');

  const categories =
    Array.isArray(savedConfig?.categories) && savedConfig.categories.length > 0
      ? savedConfig.categories
      : ['manga', 'manhwa', 'manhua'];

  const tiers =
    Array.isArray(savedConfig?.tiers) && savedConfig.tiers.length > 0
      ? [...savedConfig.tiers].sort((a, b) => b.min - a.min)
      : DEFAULT_TIERS.map((tier) => ({ ...tier }));

  activeCategories = categories;

  const rated = Object.values(bookmarksDict).filter(
    (bm) =>
      categories.includes(bm.type) &&
      bm.rating !== null &&
      bm.rating !== undefined &&
      Number.isFinite(Number(bm.rating))
  );

  totalRatedCount = rated.length;

  computedTiers = tiers.map((tier, index) => ({
    ...tier,
    rangeLabel: getTierRangeLabel(tiers, index),
    items: [],
  }));

  for (const bm of rated) {
    const score = Number(bm.rating);
    const targetTier = computedTiers.find((tier) => score >= tier.min);
    if (targetTier) {
      targetTier.items.push(bm);
    }
  }

  for (const tier of computedTiers) {
    tier.items.sort(
      (a, b) =>
        Number(b.rating) - Number(a.rating) ||
        (a.title || '').localeCompare(b.title || '', currentLang, { sensitivity: 'base' })
    );
  }

  updateSubtitle();
  renderBoard();
}

function getVisibleTiers() {
  return toggleEmpty.checked
    ? computedTiers
    : computedTiers.filter((tier) => tier.items.length > 0);
}

function renderBoard() {
  boardEl.replaceChildren();

  if (totalRatedCount === 0) {
    const empty = document.createElement('div');
    empty.className = 'tl-empty-state';
    empty.textContent = copyOf('empty');
    boardEl.appendChild(empty);
    return;
  }

  const visibleTiers = getVisibleTiers();
  const showScores = toggleScores.checked;

  for (const tier of visibleTiers) {
    const row = document.createElement('div');
    row.className = 'tier-row';

    const label = document.createElement('div');
    label.className = 'tier-label';
    label.style.backgroundColor = tier.color;
    label.textContent = tier.name;

    const itemsWrap = document.createElement('div');
    itemsWrap.className = 'tier-items';

    for (const bm of tier.items) {
      const card = document.createElement('div');
      card.className = 'tier-card';
      card.tabIndex = 0;
      card.setAttribute('role', 'button');
      const cardLabel = `${bm.title} · ${formatScore(bm.rating)} / 10`;
      card.title = cardLabel;
      card.setAttribute('aria-label', cardLabel);
      const openCard = () => {
        const safeUrl = sanitizeUrl(bm.url);
        if (safeUrl) chrome.tabs.create({ url: safeUrl });
      };
      card.addEventListener('click', openCard);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openCard();
        }
      });

      const safeCover = sanitizeCoverUrl(bm.coverUrl);
      if (safeCover) {
        const img = document.createElement('img');
        img.src = safeCover;
        img.alt = bm.title;
        img.referrerPolicy = 'no-referrer';
        img.addEventListener('error', () => {
          const ph = document.createElement('div');
          ph.className = 'tier-card-placeholder';
          ph.textContent = bm.title;
          img.replaceWith(ph);
        });
        card.appendChild(img);
      } else {
        const ph = document.createElement('div');
        ph.className = 'tier-card-placeholder';
        ph.textContent = bm.title;
        card.appendChild(ph);
      }

      if (showScores) {
        const scoreBadge = document.createElement('span');
        scoreBadge.className = 'tier-card-score';
        scoreBadge.textContent = formatScore(bm.rating);
        card.appendChild(scoreBadge);
      }

      const titleBar = document.createElement('div');
      titleBar.className = 'tier-card-title';
      titleBar.textContent = bm.title;
      card.appendChild(titleBar);

      itemsWrap.appendChild(card);
    }

    row.append(label, itemsWrap);
    boardEl.appendChild(row);
  }
}

// --- Rendu haute résolution sur Canvas (adapté au thème clair/sombre) ---
function loadImageForCanvas(url) {
  return new Promise((resolve) => {
    const safeUrl = sanitizeCoverUrl(url);
    if (!safeUrl) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = safeUrl;
  });
}

async function generateTierlistBlob() {
  const visibleTiers = getVisibleTiers();
  const showScores = toggleScores.checked;
  const isLight = resolveEffectiveTheme(currentThemeSetting) === 'light';

  const palette = isLight
    ? {
        bg: '#f1f5f9',
        headerBg: '#ffffff',
        headerText: '#0f172a',
        muted: '#475569',
        rowBg: '#f8fafc',
        border: '#cbd5e1',
        placeholderBg: '#cbd5e1',
        placeholderText: '#0f172a',
      }
    : {
        bg: '#0f172a',
        headerBg: '#1e293b',
        headerText: '#f8fafc',
        muted: '#94a3b8',
        rowBg: '#1a2234',
        border: '#334155',
        placeholderBg: '#334155',
        placeholderText: '#f8fafc',
      };

  const boardWidth = 1160;
  const labelWidth = 120;
  const pad = 12;
  const gap = 10;
  const cardW = 92;
  const cardH = 128;
  const headerH = 56;
  const footerH = 28;
  const cols = Math.floor((boardWidth - labelWidth - pad * 2 + gap) / (cardW + gap));

  const allItems = visibleTiers.flatMap((tier) => tier.items);
  const imageMap = new Map();
  await Promise.all(
    allItems.map(async (bm) => {
      if (bm.coverUrl && !imageMap.has(bm.coverUrl)) {
        imageMap.set(bm.coverUrl, await loadImageForCanvas(bm.coverUrl));
      }
    })
  );

  const rowHeights = visibleTiers.map((tier) => {
    const rowsNeeded = Math.max(1, Math.ceil(tier.items.length / cols));
    return rowsNeeded * cardH + (rowsNeeded - 1) * gap + pad * 2;
  });

  const totalHeight = headerH + rowHeights.reduce((sum, h) => sum + h, 0) + footerH;

  const canvas = document.createElement('canvas');
  canvas.width = boardWidth;
  canvas.height = totalHeight;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, boardWidth, totalHeight);

  ctx.fillStyle = palette.headerBg;
  ctx.fillRect(0, 0, boardWidth, headerH);
  ctx.fillStyle = palette.headerText;
  ctx.font = 'bold 22px "Segoe UI", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(copyOf('canvasTitle'), 20, headerH / 2);

  const catText = activeCategories.map((c) => getCategoryLabel(c)).join(' · ');
  ctx.fillStyle = palette.muted;
  ctx.font = '14px "Segoe UI", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(catText, boardWidth - 20, headerH / 2);
  ctx.textAlign = 'left';

  let y = headerH;

  visibleTiers.forEach((tier, tierIdx) => {
    const rowH = rowHeights[tierIdx];

    ctx.fillStyle = palette.rowBg;
    ctx.fillRect(labelWidth, y, boardWidth - labelWidth, rowH);

    ctx.fillStyle = tier.color;
    ctx.fillRect(0, y, labelWidth, rowH);

    ctx.fillStyle = '#0f172a';
    ctx.font = '800 24px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tier.name, labelWidth / 2, y + rowH / 2, labelWidth - 12);
    ctx.textAlign = 'left';

    tier.items.forEach((bm, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = labelWidth + pad + col * (cardW + gap);
      const cy = y + pad + row * (cardH + gap);

      const img = bm.coverUrl ? imageMap.get(bm.coverUrl) : null;
      if (img) {
        const scale = Math.max(cardW / img.width, cardH / img.height);
        const sw = cardW / scale;
        const sh = cardH / scale;
        const sx = (img.width - sw) / 2;
        const sy = (img.height - sh) / 2;
        ctx.drawImage(img, sx, sy, sw, sh, x, cy, cardW, cardH);
      } else {
        ctx.fillStyle = palette.placeholderBg;
        ctx.fillRect(x, cy, cardW, cardH);
        ctx.fillStyle = palette.placeholderText;
        ctx.font = 'bold 11px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText((bm.title || '').slice(0, 12), x + cardW / 2, cy + cardH / 2, cardW - 8);
        ctx.textAlign = 'left';
      }

      ctx.fillStyle = 'rgba(0, 0, 0, 0.78)';
      ctx.fillRect(x, cy + cardH - 20, cardW, 20);
      ctx.fillStyle = '#ffffff';
      ctx.font = '600 10px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText((bm.title || '').slice(0, 15), x + cardW / 2, cy + cardH - 10, cardW - 6);
      ctx.textAlign = 'left';

      if (showScores) {
        const scoreText = formatScore(bm.rating);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.fillRect(x + cardW - 30, cy + 4, 26, 16);
        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 10px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(scoreText, x + cardW - 17, cy + 12);
        ctx.textAlign = 'left';
      }
    });

    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(boardWidth, y);
    ctx.stroke();

    y += rowH;
  });

  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, y, boardWidth, footerH);
  ctx.fillStyle = palette.muted;
  ctx.font = '600 11px "Segoe UI", sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(t('watermark'), boardWidth - 16, y + footerH / 2);
  ctx.textAlign = 'left';

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

// --- Synchronisation en direct si l'utilisateur change langue ou thème dans le popup ---
colorSchemeMedia.addEventListener('change', () => {
  if (currentThemeSetting === 'auto' || currentThemeSetting === 'system') {
    applyTheme(currentThemeSetting);
  }
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== 'local' || !changes.settings_v1?.newValue) return;
  const next = changes.settings_v1.newValue;
  if (next.theme) applyTheme(next.theme);
  if (next.language && next.language !== currentLang) {
    applyLanguageUI(next.language);
    updateSubtitle();
    renderBoard();
  }
});

// --- Boutons d'action ---
toggleScores.addEventListener('change', renderBoard);
toggleEmpty.addEventListener('change', renderBoard);

btnDownload.addEventListener('click', async () => {
  if (totalRatedCount === 0) return;
  btnDownload.disabled = true;
  try {
    const blob = await generateTierlistBlob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tierlist-${new Date().toISOString().slice(0, 10)}.png`;
    a.click();
    URL.revokeObjectURL(url);
    showStatus(copyOf('downloaded'));
  } catch {
    showStatus(copyOf('downloadErr'), true);
  } finally {
    btnDownload.disabled = false;
  }
});

btnCopy.addEventListener('click', async () => {
  if (totalRatedCount === 0) return;
  btnCopy.disabled = true;
  try {
    const blob = await generateTierlistBlob();
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    showStatus(copyOf('copied'));
  } catch {
    showStatus(copyOf('copyErr'), true);
  } finally {
    btnCopy.disabled = false;
  }
});

btnShare.addEventListener('click', async () => {
  if (totalRatedCount === 0) return;
  btnShare.disabled = true;
  try {
    const blob = await generateTierlistBlob();
    const file = new File([blob], 'tierlist.png', { type: 'image/png' });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        title: copyOf('shareTitle'),
        text: copyOf('shareText'),
        files: [file],
      });
    } else {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      showStatus(copyOf('shareFallback'));
    }
  } catch (err) {
    if (err?.name !== 'AbortError') {
      showStatus(copyOf('shareErr'), true);
    }
  } finally {
    btnShare.disabled = false;
  }
});

init();