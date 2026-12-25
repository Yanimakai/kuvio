// Kuvio Studio Web · Creative Studio
// 1) Ad-Free HD Tier List Maker (Smoked Glass Studio DA, Full AniList Import, Editable Thresholds, Custom Top N Popular/Score)
// 2) 3x3 & 4x4 Collage Grid Maker (Click any cell + Live Search + AniList Auto-Fill + Square HD PNG Export)
// 3) 1v1 Elimination Tournament Bracket (8, 16 or 32 entries, Custom Pick List + Themes + Theme/AniList Pools + Podium)

import { DAILY_CATALOG, getCachedCover, hydratePackCovers } from '../../data/daily-catalog.js?v=29';
import { getMasterPool } from '../../data/pool-engine.js?v=29';
import { fetchAniListProfile } from '../../data/affinity-engine.js?v=29';
import { getLang } from '../i18n.js?v=29';
import { icon } from '../icons.js?v=29';
import { isExtensionConnected, requestExtensionLibrary, onExtensionStatusChange } from '../ext-bridge.js?v=29';

function safeUrl(raw) {
  if (!raw || typeof raw !== 'string') return '';
  try {
    const u = new URL(raw, window.location.origin);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : '';
  } catch {
    return '';
  }
}

function safeColor(raw) {
  const s = String(raw || '').trim();
  return /^#[0-9a-fA-F]{3,8}$/.test(s) ? s : '#1e293b';
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 9000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

// Refined Obsidian & Smoked Glass Studio Tier Palette (Default S through E)
const DEFAULT_TIER_CONFIGS = [
  { id: 't_s', label: 'S', minScore: 9, accent: '#f5b841' },
  { id: 't_a', label: 'A', minScore: 8, accent: '#10b981' },
  { id: 't_b', label: 'B', minScore: 7, accent: '#38bdf8' },
  { id: 't_c', label: 'C', minScore: 6, accent: '#818cf8' },
  { id: 't_d', label: 'D', minScore: 4.5, accent: '#c084fc' },
  { id: 't_e', label: 'E', minScore: 0, accent: '#64748b' }
];

const EXTRA_TIER_ACCENTS = ['#f472b6', '#fb923c', '#2dd4bf', '#a3e635', '#f87171', '#94a3b8'];

function hexToRgb(hex) {
  const clean = String(hex || '#f5b841').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 245, g: 184, b: 65 };
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function tierStyleVars(accent) {
  const { r, g, b } = hexToRgb(accent);
  const tint = `rgba(${r}, ${g}, ${b}, 0.17)`;
  const text = `rgb(${Math.min(255, r + 65)}, ${Math.min(255, g + 65)}, ${Math.min(255, b + 65)})`;
  const pngBg = `rgb(${Math.round(11 + r * 0.08)}, ${Math.round(13 + g * 0.08)}, ${Math.round(19 + b * 0.08)})`;
  return { accent, tint, text, pngBg };
}

const TOURNEY_THEMES = [
  { id: 'best', iconName: 'trophy', fr: 'Meilleur tout court', en: 'Best Overall' },
  { id: 'ost', iconName: 'music', fr: 'Meilleures OST', en: 'Best OST' },
  { id: 'opening', iconName: 'film', fr: 'Meilleur Opening', en: 'Best Opening' },
  { id: 'chars', iconName: 'users', fr: 'Meilleurs personnages', en: 'Best Characters' },
  { id: 'protag', iconName: 'swords', fr: 'Meilleur protagoniste', en: 'Best Protagonist' },
  { id: 'antag', iconName: 'flame', fr: 'Meilleur antagoniste', en: 'Best Antagonist' },
  { id: 'anim', iconName: 'palette', fr: 'Meilleure animation', en: 'Best Animation' },
  { id: 'story', iconName: 'book', fr: 'Meilleur scénario', en: 'Best Story' }
];

const TOURNEY_GENRES = [
  'Action', 'Adventure', 'Comedy', 'Drama', 'Fantasy',
  'Horror', 'Mystery', 'Psychological', 'Romance', 'Sci-Fi',
  'Slice of Life', 'Sports', 'Supernatural', 'Thriller'
];

const STUDIO_STRINGS = {
  fr: {
    kicker: 'Studio Créatif · 0 Pub · Export PNG HD',
    title: 'Studio Créatif',
    sub: 'Crée des Tier Lists HD, des grilles 3×3 / 4×4 et des tournois 1v1 sans pub.',
    tabTier: 'Tier List',
    tabGrid: '3×3 & 4×4',
    tabTourney: 'Tournoi 1v1',
    searchPh: 'Ajouter un animé, manga ou série...',
    searchBtn: 'Ajouter',
    searching: '...',
    titlePh: 'Titre de ta création...',
    alPh: 'Pseudo AniList...',
    alImportBtn: 'Importer',
    alLoading: 'Import...',
    alModeAuto: 'Auto',
    alModeDock: 'Réserve',
    alImportedToast: (name, n) => `${name} : ${n} œuvres importées.`,
    topAnime: 'Top Animés',
    topManga: 'Top Mangas',
    sortPop: 'Populaires',
    sortScore: 'Mieux notés',
    loadTopBtn: 'Charger',
    loadingTop: '...',
    topLoadedToast: (n) => `${n} œuvres ajoutées dans la réserve.`,
    rulesBtn: 'Tiers & Règles',
    rulesApply: 'Ré-appliquer les notes',
    rulesAddTier: '+ Ajouter un tiers',
    rulesLabel: 'Personnalise tes tiers et leurs seuils de notes (sur 10)',
    sendAllDock: 'Réserve',
    exportPng: 'Télécharger PNG HD',
    pngDone: 'Image PNG HD téléchargée.',
    clearBtn: 'Vider',
    dockTitle: 'Réserve à classer (glisse une affiche ou clique dessus puis sur un rang)',
    dockEmpty: 'Ajoute des œuvres via la recherche, charge un Top N ou importe ton pseudo AniList.',
    grid3: 'Grille 3×3 (9)',
    grid4: 'Grille 4×4 (16)',
    showTitles: 'Titres sur les cases',
    gridSlotHint: (idx) => `Case #${idx + 1} sélectionnée : cherche une œuvre ci-dessus pour la placer.`,
    gridClickHint: 'Clique sur une case de la grille pour choisir quelle œuvre y placer, ou pré-remplis depuis ton AniList.',
    tSetupTitle: 'Configure ton Tournoi 1v1',
    tThemeLabel: '1. Thème du tournoi',
    tThemeCustomPh: 'Ou écris ton propre thème (ex. Meilleur méchant)...',
    tSizeLabel: '2. Taille du tournoi',
    tSize8: '8 · Quarts',
    tSize16: '16 · Huitièmes',
    tSize32: '32 · Seizièmes',
    tSrcLabel: '3. Participants',
    tGenreLabel: '4. Filtrer par genres (optionnel)',
    tLogicOr: 'OU',
    tLogicAnd: 'ET',
    tGenreReset: 'Réinitialiser',
    tSrcAnime: 'Animés populaires',
    tSrcManga: 'Mangas & Manhwas',
    tSrcScreen: 'Films & Séries',
    tSrcAnilist: 'Ma liste AniList',
    tSrcCustom: 'Choisir moi-même',
    tCustomSearchPh: 'Cherche un animé, manga ou série à ajouter au tournoi...',
    tCustomCount: (cur, max) => `${cur} / ${max} participants choisis`,
    tCustomFill: 'Compléter avec les plus populaires',
    tCustomClear: 'Vider',
    tStart: 'Lancer le Tournoi →',
    tRound32: 'Seizièmes de finale',
    tRound16: 'Huitièmes de finale',
    tRound8: 'Quarts de finale',
    tRound4: 'Demi-finales',
    tRound2: 'GRANDE FINALE',
    tMatchOf: (a, b) => `Match ${a} / ${b}`,
    tPickHint: 'Clique sur l\'œuvre que tu préfères pour la qualifier au tour suivant.',
    tChampKicker: 'Champion Officiel',
    tFinalist: 'Finaliste :',
    tSemis: 'Demi-finalistes :',
    tCopyPodium: 'Copier mon Podium',
    tCopied: 'Podium copié.',
    tReplay: 'Nouveau tournoi',
    tErrUser: 'Compte AniList introuvable ou pas assez d\'œuvres.',
    tErrCustom: (n) => `Ajoute exactement ${n} participants (ou clique sur « Compléter »).`
  },
  en: {
    kicker: 'Creative Studio · Zero Ads · HD PNG Export',
    title: 'Creative Studio',
    sub: 'Build ad-free HD Tier Lists, 3×3 / 4×4 grids and 1v1 brackets.',
    tabTier: 'Tier List',
    tabGrid: '3×3 & 4×4',
    tabTourney: '1v1 Tournament',
    searchPh: 'Add anime, manga or TV show...',
    searchBtn: 'Add',
    searching: '...',
    titlePh: 'Title of your creation...',
    alPh: 'AniList username...',
    alImportBtn: 'Import',
    alLoading: 'Loading...',
    alModeAuto: 'Auto',
    alModeDock: 'Pool',
    alImportedToast: (name, n) => `${name}: imported ${n} works.`,
    topAnime: 'Top Anime',
    topManga: 'Top Manga',
    sortPop: 'Popular',
    sortScore: 'Top Rated',
    loadTopBtn: 'Load',
    loadingTop: '...',
    topLoadedToast: (n) => `${n} works added to your pool.`,
    rulesBtn: 'Tiers & Rules',
    rulesApply: 'Re-Apply Rules',
    rulesAddTier: '+ Add Tier',
    rulesLabel: 'Customize your tiers and auto-rank thresholds (out of 10)',
    sendAllDock: 'Pool',
    exportPng: 'Download HD PNG',
    pngDone: 'HD PNG downloaded.',
    clearBtn: 'Clear',
    dockTitle: 'Unranked Pool (drag any poster or click one then click a tier row)',
    dockEmpty: 'Add works via search, load a Top N preset or import your AniList username.',
    grid3: '3×3 Grid (9)',
    grid4: '4×4 Grid (16)',
    showTitles: 'Show titles on tiles',
    gridSlotHint: (idx) => `Slot #${idx + 1} selected: search any work above to place it here.`,
    gridClickHint: 'Click any tile on the grid to pick a work for that slot, or auto-fill from your AniList.',
    tSetupTitle: 'Configure Your 1v1 Tournament',
    tThemeLabel: '1. Tournament Theme',
    tThemeCustomPh: 'Or type a custom theme (e.g. Best Villain)...',
    tSizeLabel: '2. Bracket Size',
    tSize8: '8 · Quarters',
    tSize16: '16 · Round of 16',
    tSize32: '32 · Round of 32',
    tSrcLabel: '3. Entries',
    tGenreLabel: '4. Filter by Genres (optional)',
    tLogicOr: 'OR',
    tLogicAnd: 'AND',
    tGenreReset: 'Reset',
    tSrcAnime: 'Popular Anime',
    tSrcManga: 'Manga & Manhwa',
    tSrcScreen: 'Movies & TV',
    tSrcAnilist: 'My AniList Library',
    tSrcCustom: 'Pick My Own',
    tCustomSearchPh: 'Search any anime, manga or series to add...',
    tCustomCount: (cur, max) => `${cur} / ${max} entries selected`,
    tCustomFill: 'Auto-fill remaining with popular',
    tCustomClear: 'Clear',
    tStart: 'Start Tournament →',
    tRound32: 'Round of 32',
    tRound16: 'Round of 16',
    tRound8: 'Quarter-Finals',
    tRound4: 'Semi-Finals',
    tRound2: 'GRAND FINAL',
    tMatchOf: (a, b) => `Match ${a} / ${b}`,
    tPickHint: 'Click the work you prefer to send it to the next round.',
    tChampKicker: 'Official Champion',
    tFinalist: 'Runner-Up:',
    tSemis: 'Semi-Finalists:',
    tCopyPodium: 'Copy Podium',
    tCopied: 'Podium copied.',
    tReplay: 'New Tournament',
    tErrUser: 'AniList account not found or not enough works.',
    tErrCustom: (n) => `Pick exactly ${n} entries (or click "Auto-fill remaining").`
  }
};

function st(key, ...args) {
  const lang = getLang();
  const dict = STUDIO_STRINGS[lang] || STUDIO_STRINGS.en;
  const val = dict[key];
  return typeof val === 'function' ? val(...args) : val ?? key;
}

function esc(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function fetchTopAniList(mediaType, sortMode, count, genreIn = [], genreNotIn = []) {
  const total = Math.max(4, Math.min(150, Number(count) || 24));
  const pages = Math.ceil(total / 50);
  const out = [];
  for (let p = 1; p <= pages; p++) {
    const perPage = Math.min(50, total - out.length);
    const query = `query ($page: Int, $perPage: Int, $type: MediaType, $sort: [MediaSort], $gIn: [String], $gNot: [String]) {
      Page(page: $page, perPage: $perPage) {
        media(type: $type, sort: $sort, isAdult: false, genre_in: $gIn, genre_not_in: $gNot) {
          id type format seasonYear averageScore genres
          title { english romaji }
          coverImage { extraLarge large color }
        }
      }
    }`;
    const variables = { page: p, perPage, type: mediaType, sort: [sortMode] };
    if (genreIn.length) variables.gIn = genreIn;
    if (genreNotIn.length) variables.gNot = genreNotIn;
    const res = await fetchWithTimeout('https://graphql.anilist.co', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ query, variables })
    });
    if (!res.ok) break;
    const json = await res.json();
    const batch = json?.data?.Page?.media || [];
    if (!batch.length) break;
    batch.forEach((m) => {
      out.push({
        id: `al_${m.id}`,
        title: m.title?.english || m.title?.romaji || 'Work',
        year: m.seasonYear || '',
        format: m.type === 'MANGA' ? 'MANGA' : (m.format || 'TV'),
        genres: m.genres || [],
        userScore: 0,
        coverUrl: m.coverImage?.extraLarge || m.coverImage?.large || '',
        color: m.coverImage?.color || '#1e293b'
      });
    });
  }
  return out.slice(0, total);
}

async function searchStudioMedia(term) {
  const results = [];
  const seen = new Set();
  const [alRes, tvRes] = await Promise.allSettled([
    fetchWithTimeout('https://graphql.anilist.co', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        query: `query ($s: String) { Page(perPage: 10) { media(search: $s, sort: POPULARITY_DESC) { id type format seasonYear title { english romaji } coverImage { extraLarge large color } } } }`,
        variables: { s: term }
      })
    }).then((r) => (r.ok ? r.json() : null)),
    fetchWithTimeout(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(term)}`)
      .then((r) => (r.ok ? r.json() : []))
  ]);

  if (alRes.status === 'fulfilled' && alRes.value?.data?.Page?.media) {
    alRes.value.data.Page.media.forEach((m) => {
      const id = `al_${m.id}`;
      if (seen.has(id)) return;
      seen.add(id);
      results.push({
        id,
        title: m.title?.english || m.title?.romaji || 'Work',
        format: m.type === 'MANGA' ? 'MANGA' : (m.format || 'ANIME'),
        year: m.seasonYear || '',
        userScore: 0,
        coverUrl: m.coverImage?.extraLarge || m.coverImage?.large || '',
        color: m.coverImage?.color || '#1e293b'
      });
    });
  }

  if (tvRes.status === 'fulfilled' && Array.isArray(tvRes.value)) {
    tvRes.value.slice(0, 4).forEach((entry) => {
      const s = entry?.show;
      if (!s || !s.id || !s.name) return;
      const id = `tv_${s.id}`;
      if (seen.has(id)) return;
      seen.add(id);
      results.push({
        id,
        title: s.name,
        format: 'Series',
        year: (s.premiered || '').slice(0, 4),
        userScore: 0,
        coverUrl: s.image?.original || s.image?.medium || '',
        color: '#1e293b'
      });
    });
  }
  return results;
}

function loadCorsImage(url) {
  return new Promise((resolve) => {
    if (!url) { resolve(null); return; }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = setTimeout(() => resolve(null), 5000);
    img.onload = () => { clearTimeout(timer); resolve(img); };
    img.onerror = () => { clearTimeout(timer); resolve(null); };
    img.src = url;
  });
}

function drawCoverFit(ctx, img, x, y, w, h, fallbackColor, fallbackTitle) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  if (img && img.naturalWidth > 0) {
    const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  } else {
    ctx.fillStyle = fallbackColor || '#1e293b';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 13px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText((fallbackTitle || '?').slice(0, 14), x + w / 2, y + h / 2);
    ctx.textAlign = 'left';
  }
  ctx.restore();
}

async function exportTierListPng(title, tierConfigs, tiers) {
  const cardW = 104;
  const cardH = 148;
  const gap = 10;
  const labelW = 128;
  const padX = 28;
  const maxPerRow = 10;
  const width = padX * 2 + labelW + maxPerRow * (cardW + gap) + 28;

  const rowLayouts = tierConfigs.map((t) => {
    const list = tiers[t.id] || [];
    const lines = Math.max(1, Math.ceil(list.length / maxPerRow));
    const h = Math.max(cardH + 28, lines * (cardH + gap) + 22);
    return { def: t, list, h, vars: tierStyleVars(t.accent) };
  });
  const headerH = 92;
  const footerH = 44;
  const totalH = headerH + rowLayouts.reduce((s, r) => s + r.h + 12, 0) + footerH + 24;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = totalH;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0b0c10';
  ctx.fillRect(0, 0, width, totalH);

  ctx.fillStyle = '#f5b841';
  ctx.font = '800 17px "Plus Jakarta Sans", Inter, sans-serif';
  ctx.fillText('KUVIO STUDIO · TIER LIST', padX, 42);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 30px "Plus Jakarta Sans", Inter, sans-serif';
  ctx.fillText((title || 'My Kuvio Tier List').slice(0, 48), padX, 76);

  const allItems = rowLayouts.flatMap((r) => r.list);
  const loadedImgs = new Map();
  await Promise.all(
    allItems.map(async (it) => {
      if (!loadedImgs.has(it.id)) {
        loadedImgs.set(it.id, await loadCorsImage(it.coverUrl));
      }
    })
  );

  let y = headerH + 8;
  rowLayouts.forEach(({ def, list, h, vars }) => {
    // Smoked obsidian row card
    ctx.fillStyle = '#11131b';
    ctx.fillRect(padX, y, width - padX * 2, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    ctx.strokeRect(padX, y, width - padX * 2, h);

    // Smoked tinted tier label box + crisp left accent bar
    ctx.fillStyle = vars.pngBg;
    ctx.fillRect(padX, y, labelW, h);
    ctx.fillStyle = vars.accent;
    ctx.fillRect(padX, y, 6, h);

    ctx.fillStyle = vars.text;
    const lblText = (def.label || '?').slice(0, 8);
    ctx.font = `800 ${lblText.length <= 2 ? 42 : lblText.length <= 4 ? 26 : 18}px "Plus Jakarta Sans", Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(lblText, padX + labelW / 2 + 2, y + h / 2);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    list.forEach((it, idx) => {
      const col = idx % maxPerRow;
      const line = Math.floor(idx / maxPerRow);
      const cx = padX + labelW + 16 + col * (cardW + gap);
      const cy = y + 14 + line * (cardH + gap);
      drawCoverFit(ctx, loadedImgs.get(it.id), cx, cy, cardW, cardH, it.color, it.title);

      ctx.fillStyle = 'rgba(0,0,0,0.78)';
      ctx.fillRect(cx, cy + cardH - 22, cardW, 22);
      ctx.fillStyle = '#ffffff';
      ctx.font = '600 11px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(it.title.slice(0, 14), cx + cardW / 2, cy + cardH - 7);
      ctx.textAlign = 'left';
    });

    y += h + 12;
  });

  ctx.fillStyle = '#6f7990';
  ctx.font = '600 14px "JetBrains Mono", monospace';
  ctx.fillText('yanimakai.github.io/kuvio/#/studio', padX, totalH - 18);

  const a = document.createElement('a');
  a.download = `kuvio-tierlist.png`;
  a.href = canvas.toDataURL('image/png');
  a.click();
}

async function exportCollagePng(title, size, cells, showTitles) {
  const dim = 1200;
  const headerH = title.trim() ? 86 : 36;
  const footerH = 44;
  const pad = 28;
  const gap = 12;
  const innerW = dim - pad * 2;
  const cellSize = Math.floor((innerW - gap * (size - 1)) / size);
  const totalH = headerH + cellSize * size + gap * (size - 1) + footerH + pad;

  const canvas = document.createElement('canvas');
  canvas.width = dim;
  canvas.height = totalH;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0b0c10';
  ctx.fillRect(0, 0, dim, totalH);

  if (title.trim()) {
    ctx.fillStyle = '#f5b841';
    ctx.font = '800 16px "Plus Jakarta Sans", Inter, sans-serif';
    ctx.fillText(`KUVIO STUDIO · ${size}×${size}`, pad, 34);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 32px "Plus Jakarta Sans", Inter, sans-serif';
    ctx.fillText(title.trim().slice(0, 42), pad, 70);
  }

  const imgs = await Promise.all(cells.slice(0, size * size).map((c) => loadCorsImage(c?.coverUrl)));

  for (let i = 0; i < size * size; i++) {
    const col = i % size;
    const row = Math.floor(i / size);
    const x = pad + col * (cellSize + gap);
    const y = headerH + row * (cellSize + gap);
    const item = cells[i];
    if (item) {
      drawCoverFit(ctx, imgs[i], x, y, cellSize, cellSize, item.color, item.title);
      if (showTitles) {
        const g = ctx.createLinearGradient(0, y + cellSize - 64, 0, y + cellSize);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(1, 'rgba(0,0,0,0.9)');
        ctx.fillStyle = g;
        ctx.fillRect(x, y + cellSize - 64, cellSize, 64);
        ctx.fillStyle = '#ffffff';
        ctx.font = `700 ${size === 3 ? 22 : 16}px "Plus Jakarta Sans", Inter, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(item.title.slice(0, size === 3 ? 22 : 18), x + cellSize / 2, y + cellSize - 16);
        ctx.textAlign = 'left';
      }
    } else {
      ctx.fillStyle = '#141824';
      ctx.fillRect(x, y, cellSize, cellSize);
    }
  }

  ctx.fillStyle = '#6f7990';
  ctx.font = '600 14px "JetBrains Mono", monospace';
  ctx.fillText('yanimakai.github.io/kuvio/#/studio', pad, totalH - 16);

  const a = document.createElement('a');
  a.download = `kuvio-${size}x${size}.png`;
  a.href = canvas.toDataURL('image/png');
  a.click();
}

export function createStudioController(showToast) {
  const root = document.getElementById('route-studio');

  let activeTab = 'tier'; // 'tier' | 'grid' | 'tourney'

  // Shared live search
  let searchQ = '';
  let searchResults = [];
  let searching = false;
  let searchOpen = false;
  let searchTimer = null;

  // Shared AniList import input
  let alUser = '';
  let alType = 'ANIME';
  let alImportMode = 'auto'; // 'auto' | 'dock'
  let alLoading = false;

  // Custom Top N starter controls
  let topType = 'ANIME';
  let topSort = 'POPULARITY_DESC';
  let topCount = 24;
  let topLoading = false;

  // 1) Dynamic Tier List state (default S through E, user can add/remove/rename/recolor)
  let tierTitle = 'My Top Anime Tier List';
  let tierConfigs = DEFAULT_TIER_CONFIGS.map((t) => ({ ...t }));
  let tiers = Object.fromEntries(tierConfigs.map((t) => [t.id, []]));
  let dock = [];
  let showRulesBar = false;
  let openTierOpt = null; // null | 'top' | 'import'
  let selectedItemId = null;
  let draggingItemId = null;

  // 2) Collage Grid state
  let gridSize = 3; // 3 | 4
  let gridTitle = 'My 3×3 Favorites';
  let gridShowTitles = true;
  let gridCells = Array(16).fill(null);
  let activeGridSlot = 0;

  // 3) Tournament state
  let tOpenOpt = null; // null | 'theme' | 'size' | 'source' | 'genres'
  let tSize = 16; // 8 | 16 | 32
  let tSource = 'anime'; // 'anime' | 'manga' | 'screen' | 'anilist' | 'custom'
  let tThemeId = 'best';
  let tCustomTheme = '';
  let tIncludedGenres = new Set();
  let tExcludedGenres = new Set();
  let tGenreMode = 'or'; // 'or' | 'and'
  let tAlUser = '';
  let tCustomPicks = [];
  let tLoading = false;
  let tErr = '';
  let tBracket = null;

  function makeEmptyTiersMap() {
    return Object.fromEntries(tierConfigs.map((t) => [t.id, []]));
  }

  function addCustomTier() {
    const used = new Set(tierConfigs.map((t) => t.label.toUpperCase()));
    const candidates = ['F', 'G', 'H', 'S+', 'SS', 'D-', 'NEW'];
    const nextLbl = candidates.find((c) => !used.has(c)) || `T${tierConfigs.length + 1}`;
    const prevLast = tierConfigs[tierConfigs.length - 1];
    if (prevLast && prevLast.minScore === 0) {
      const prevPrev = tierConfigs[tierConfigs.length - 2];
      prevLast.minScore = prevPrev ? Math.max(1, Number((prevPrev.minScore - 1.5).toFixed(1))) : 3;
    }
    const accent = EXTRA_TIER_ACCENTS[tierConfigs.length % EXTRA_TIER_ACCENTS.length];
    const id = `t_${Date.now()}_${Math.floor(Math.random() * 999)}`;
    tierConfigs.push({ id, label: nextLbl, minScore: 0, accent });
    tiers[id] = [];
    render();
  }

  function removeCustomTier(tierId) {
    if (tierConfigs.length <= 2) return;
    const removedItems = tiers[tierId] || [];
    dock = [...removedItems, ...dock];
    delete tiers[tierId];
    tierConfigs = tierConfigs.filter((t) => t.id !== tierId);
    tierConfigs[tierConfigs.length - 1].minScore = 0;
    render();
  }

  function getActiveThemeLabel() {
    if (tCustomTheme.trim()) return tCustomTheme.trim();
    const lang = getLang();
    const found = TOURNEY_THEMES.find((t) => t.id === tThemeId) || TOURNEY_THEMES[0];
    return found[lang] || found.en;
  }

  function applyScoreRules(allItems) {
    tiers = makeEmptyTiersMap();
    dock = [];
    allItems.forEach((it) => {
      const sc = Number(it.userScore) || 0;
      if (sc <= 0) { dock.push(it); return; }
      let placed = false;
      for (let i = 0; i < tierConfigs.length; i++) {
        const cfg = tierConfigs[i];
        const isLast = i === tierConfigs.length - 1;
        if (isLast || sc >= Number(cfg.minScore)) {
          tiers[cfg.id].push(it);
          placed = true;
          break;
        }
      }
      if (!placed) dock.push(it);
    });
  }

  function sendAllToDock() {
    const all = [...Object.values(tiers).flat(), ...dock];
    tiers = makeEmptyTiersMap();
    dock = all;
    selectedItemId = null;
    render();
  }

  async function loadTopStarter() {
    topLoading = true;
    render();
    try {
      const items = await fetchTopAniList(topType, topSort, topCount);
      tiers = makeEmptyTiersMap();
      dock = items;
      tierTitle = `Top ${items.length} ${topType === 'MANGA' ? 'Manga' : 'Anime'}`;
      selectedItemId = null;
      showToast(st('topLoadedToast', items.length));
    } catch {
      // Fallback to local catalog if network error
      const kind = topType === 'MANGA' ? 'manga' : 'anime';
      const src = (DAILY_CATALOG[kind] || []).slice(0, topCount);
      dock = src.map((s) => ({ id: s.id, title: s.title, userScore: 0, coverUrl: getCachedCover(s) || '', color: s.color || '#1e293b' }));
      tiers = makeEmptyTiersMap();
      hydratePackCovers(kind, () => {
        dock.forEach((it) => {
          const orig = src.find((s) => s.id === it.id);
          if (orig) { const u = getCachedCover(orig); if (u) it.coverUrl = u; }
        });
        if (root?.classList.contains('active') && activeTab === 'tier') render();
      });
    } finally {
      topLoading = false;
      render();
    }
  }

  function findAndRemoveItem(itemId) {
    let found = null;
    for (const k of Object.keys(tiers)) {
      const idx = tiers[k].findIndex((x) => x.id === itemId);
      if (idx >= 0) {
        found = tiers[k].splice(idx, 1)[0];
        break;
      }
    }
    if (!found) {
      const idx = dock.findIndex((x) => x.id === itemId);
      if (idx >= 0) found = dock.splice(idx, 1)[0];
    }
    return found;
  }

  function moveItemTo(itemId, targetTier) {
    const item = findAndRemoveItem(itemId);
    if (!item) return;
    if (targetTier === 'DOCK') dock.push(item);
    else if (tiers[targetTier]) tiers[targetTier].push(item);
    selectedItemId = null;
    render();
  }

  function addStudioItem(item) {
    if (activeTab === 'tier') {
      const allIds = new Set([...dock.map((x) => x.id), ...Object.values(tiers).flat().map((x) => x.id)]);
      if (!allIds.has(item.id)) dock.unshift(item);
    } else if (activeTab === 'grid') {
      gridCells[activeGridSlot] = item;
      const total = gridSize * gridSize;
      const nextEmpty = gridCells.findIndex((c, idx) => idx < total && !c);
      if (nextEmpty >= 0) activeGridSlot = nextEmpty;
    } else if (activeTab === 'tourney') {
      if (tCustomPicks.length < tSize && !tCustomPicks.some((x) => x.id === item.id)) {
        tCustomPicks.push(item);
        tErr = '';
      }
    }
    searchQ = '';
    searchResults = [];
    searchOpen = false;
    render();
  }

  async function importExtensionIntoActiveTool() {
    alLoading = true;
    render();
    try {
      const { bookmarks } = await requestExtensionLibrary();
      const allMapped = bookmarks
        .filter((b) => b && b.title)
        .sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0))
        .map((it, i) => ({
          id: `ext_${it.id || i}`,
          title: it.title,
          userScore: Number(it.rating) || 0,
          coverUrl: it.cover || '',
          color: '#1e293b'
        }));
      if (!allMapped.length) {
        showToast(getLang() === 'fr' ? 'Aucun favori trouvé dans Kuvio.' : 'No bookmarks found in Kuvio.');
      } else if (activeTab === 'tier') {
        if (alImportMode === 'dock') {
          tiers = makeEmptyTiersMap();
          dock = allMapped;
        } else {
          applyScoreRules(allMapped);
        }
        tierTitle = 'My Kuvio Tier List';
        showToast(st('alImportedToast', 'Kuvio Extension', allMapped.length));
      } else if (activeTab === 'grid') {
        const total = gridSize * gridSize;
        gridCells = Array(16).fill(null);
        allMapped.slice(0, total).forEach((it, idx) => { gridCells[idx] = it; });
        gridTitle = `My Kuvio ${gridSize}×${gridSize}`;
        showToast(st('alImportedToast', 'Kuvio Extension', allMapped.length));
      }
    } catch {
      showToast(getLang() === 'fr'
        ? 'Extension Kuvio v1.0.1+ non détectée.'
        : 'Kuvio Extension v1.0.1+ not detected.');
    } finally {
      alLoading = false;
      render();
    }
  }

  async function importAniListIntoActiveTool() {
    if (!alUser.trim()) return;
    alLoading = true;
    render();
    try {
      const prof = await fetchAniListProfile(alUser, alType);
      // NO CAP: import ALL works from the user's library (180, 300, 500+!)
      const allMapped = [...prof.items]
        .sort((a, b) => (b.userScore || 0) - (a.userScore || 0) || (b.popularity || 0) - (a.popularity || 0))
        .map((it) => ({
          id: `al_${it.anilistId || it.key}`,
          title: it.title,
          userScore: Number(it.userScore) || 0,
          coverUrl: it.coverUrl || '',
          color: it.color || '#1e293b'
        }));

      if (activeTab === 'tier') {
        if (alImportMode === 'dock') {
          tiers = makeEmptyTiersMap();
          dock = allMapped;
        } else {
          applyScoreRules(allMapped);
        }
        tierTitle = `${prof.name}'s ${alType === 'MANGA' ? 'Manga' : 'Anime'} Tier List`;
      } else if (activeTab === 'grid') {
        const total = gridSize * gridSize;
        gridCells = Array(16).fill(null);
        allMapped.slice(0, total).forEach((it, idx) => {
          gridCells[idx] = it;
        });
        gridTitle = `${prof.name}'s ${gridSize}×${gridSize}`;
      }
      showToast(st('alImportedToast', prof.name, allMapped.length));
    } catch {
      showToast(st('tErrUser'));
    } finally {
      alLoading = false;
      render();
    }
  }

  async function fillCustomTourneyRemaining() {
    const need = tSize - tCustomPicks.length;
    if (need <= 0) return;
    tLoading = true;
    render();
    try {
      const top = await fetchTopAniList('ANIME', 'POPULARITY_DESC', tSize + 20);
      const existing = new Set(tCustomPicks.map((x) => x.id));
      for (const it of top) {
        if (tCustomPicks.length >= tSize) break;
        if (!existing.has(it.id)) {
          tCustomPicks.push(it);
          existing.add(it.id);
        }
      }
      tErr = '';
    } finally {
      tLoading = false;
      render();
    }
  }

  function matchesTourneyGenres(item) {
    const itemGenres = (item.genres || []).map((g) => String(g).toLowerCase());
    for (const ex of tExcludedGenres) {
      if (itemGenres.includes(ex.toLowerCase())) return false;
    }
    if (tIncludedGenres.size > 0) {
      const inc = [...tIncludedGenres];
      if (tGenreMode === 'and') return inc.every((g) => itemGenres.includes(g.toLowerCase()));
      return inc.some((g) => itemGenres.includes(g.toLowerCase()));
    }
    return true;
  }

  async function startTournament() {
    tErr = '';
    let pool = [];
    if (tSource === 'custom') {
      if (tCustomPicks.length < tSize) {
        tErr = st('tErrCustom', tSize);
        render();
        return;
      }
      pool = [...tCustomPicks.slice(0, tSize)];
    } else if (tSource === 'anilist') {
      if (!tAlUser.trim()) { tErr = st('tErrUser'); render(); return; }
      tLoading = true;
      render();
      try {
        const prof = await fetchAniListProfile(tAlUser, 'ANIME');
        pool = prof.items
          .filter(matchesTourneyGenres)
          .sort((a, b) => (b.userScore || 0) - (a.userScore || 0) || (b.popularity || 0) - (a.popularity || 0))
          .map((x) => ({ id: `al_${x.anilistId || x.key}`, title: x.title, year: x.year, coverUrl: x.coverUrl, color: x.color }));
      } catch {
        tErr = st('tErrUser');
        tLoading = false;
        render();
        return;
      }
      tLoading = false;
    } else if (tSource === 'anime' || tSource === 'manga') {
      tLoading = true;
      render();
      try {
        const inc = [...tIncludedGenres];
        const exc = [...tExcludedGenres];
        const fetchTarget = tGenreMode === 'and' && inc.length > 1 ? 150 : Math.max(80, tSize * 2);
        const raw = await fetchTopAniList(tSource === 'manga' ? 'MANGA' : 'ANIME', 'POPULARITY_DESC', fetchTarget, inc, exc);
        pool = raw.filter(matchesTourneyGenres);
      } catch {
        pool = (DAILY_CATALOG[tSource] || []).filter(matchesTourneyGenres).map((c) => ({
          id: c.id, title: c.title, year: c.year, coverUrl: getCachedCover(c) || '', color: c.color
        }));
      }
      tLoading = false;
    } else {
      const cat = getMasterPool('screen').length ? getMasterPool('screen') : (DAILY_CATALOG.screen || []);
      hydratePackCovers('screen', () => {
        if (!tBracket) return;
        const patch = (it) => {
          const orig = cat.find((c) => c.id === it.id);
          if (orig) { const u = getCachedCover(orig); if (u) it.coverUrl = u; }
        };
        tBracket.roundItems.forEach(patch);
        tBracket.nextRound.forEach(patch);
        if (tBracket.champion) patch(tBracket.champion);
        if (root?.classList.contains('active') && activeTab === 'tourney') render();
      });
      pool = cat.filter(matchesTourneyGenres).map((c) => ({
        id: c.id, title: c.title, year: c.year, coverUrl: c.coverUrl || getCachedCover(c) || '', color: c.color || '#1e293b'
      }));
    }

    if (pool.length < tSize) {
      tErr = st('tErrUser');
      render();
      return;
    }

    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    tBracket = {
      themeLabel: getActiveThemeLabel(),
      roundItems: pool.slice(0, tSize),
      nextRound: [],
      matchIdx: 0,
      semis: [],
      runnerUp: null,
      champion: null
    };
    render();
  }

  function pickTourneyWinner(sideIdx) {
    if (!tBracket || tBracket.champion) return;
    const left = tBracket.roundItems[tBracket.matchIdx * 2];
    const right = tBracket.roundItems[tBracket.matchIdx * 2 + 1];
    const winner = sideIdx === 0 ? left : right;
    const loser = sideIdx === 0 ? right : left;

    if (tBracket.roundItems.length === 4) tBracket.semis.push(loser);
    if (tBracket.roundItems.length === 2) {
      tBracket.runnerUp = loser;
      tBracket.champion = winner;
      render();
      return;
    }

    tBracket.nextRound.push(winner);
    tBracket.matchIdx += 1;
    if (tBracket.matchIdx * 2 >= tBracket.roundItems.length) {
      tBracket.roundItems = tBracket.nextRound;
      tBracket.nextRound = [];
      tBracket.matchIdx = 0;
    }
    render();
  }

  function renderSearchDropdownHtml(placeholder = st('searchPh'), pickedIdSet = null) {
    return `
      <div class="studio-search-box">
        <form class="studio-search-form" id="studio-search-form">
          ${icon('search', { size: 15, cls: 'studio-search-ico' })}
          <input type="text" id="studio-search-input" autocomplete="off" value="${esc(searchQ)}" placeholder="${esc(placeholder)}" />
          <button type="submit" class="btn btn-amber btn-sm" ${searching ? 'disabled' : ''}>${searching ? st('searching') : st('searchBtn')}</button>
        </form>
        <div class="studio-dropdown ${searchOpen && (searchResults.length || searching) ? 'open' : ''}">
          ${searchResults.map((it) => {
            const already = pickedIdSet && pickedIdSet.has(it.id);
            const cover = safeUrl(it.coverUrl);
            return `
              <button type="button" class="studio-opt" data-st-add="${esc(it.id)}" ${already ? 'disabled' : ''}>
                <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                  <div class="studio-opt-thumb">${cover ? `<img src="${esc(cover)}" alt="" />` : ''}</div>
                  <div style="min-width:0;">
                    <div style="font-weight:700;font-size:0.86rem;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(it.title)}</div>
                    <div style="font-size:0.74rem;color:var(--text-muted);">${esc(it.format)} ${it.year ? `· ${esc(it.year)}` : ''}</div>
                  </div>
                </div>
                ${already ? `<span class="badge badge-green">${icon('check', { size: 12 })}</span>` : '<span class="badge badge-amber">+</span>'}
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  function renderTierTab() {
    const renderPoster = (it) => {
      const cover = safeUrl(it.coverUrl);
      return `
      <div class="tier-poster ${selectedItemId === it.id ? 'selected' : ''}" draggable="true" data-tier-item="${esc(it.id)}" title="${esc(it.title)}">
        ${cover ? `<img src="${esc(cover)}" alt="" loading="lazy" />` : `<div style="width:100%;height:100%;background:${safeColor(it.color)};"></div>`}
        ${it.userScore > 0 ? `<span class="tier-poster-score">${esc(it.userScore)}</span>` : ''}
        <div class="tier-poster-title">${esc(it.title)}</div>
        <button type="button" class="tier-poster-rm" data-tier-rm="${esc(it.id)}" aria-label="Remove">${icon('x', { size: 11 })}</button>
      </div>
    `;
    };

    const hasAnyRanked = Object.values(tiers).some((a) => a.length > 0);
    const totalCount = dock.length + Object.values(tiers).reduce((s, a) => s + a.length, 0);

    return `
      <!-- Row 1: Title + Search/Add + Primary Download HD PNG -->
      <div class="studio-toolbar studio-toolbar-primary">
        <input type="text" id="studio-tier-title" class="studio-input studio-title-input" value="${esc(tierTitle)}" placeholder="${st('titlePh')}" />
        ${renderSearchDropdownHtml()}
        <button type="button" class="btn btn-amber-solid btn-sm studio-export-btn" data-st-tier-export>${icon('download', { size: 14 })} ${st('exportPng')}</button>
      </div>

      <!-- Row 2: Progressive Disclosure Option Pills -->
      <div class="opt-bar">
        <button type="button" class="opt-pill ${openTierOpt === 'top' ? 'open' : ''}" data-st-topt="top" aria-expanded="${openTierOpt === 'top'}">
          <span class="opt-pill-label">${getLang() === 'fr' ? 'Charger un Top' : 'Load Top'}</span>
          <span class="opt-pill-val">${topType === 'ANIME' ? st('topAnime') : st('topManga')} (${topCount})</span>
          ${icon('chevronDown', { size: 13, cls: 'opt-pill-chev' })}
        </button>
        <button type="button" class="opt-pill ${openTierOpt === 'import' ? 'open' : ''}" data-st-topt="import" aria-expanded="${openTierOpt === 'import'}">
          <span class="opt-pill-label">${getLang() === 'fr' ? 'Importer' : 'Import'}</span>
          <span class="opt-pill-val">${alUser ? `@${esc(alUser)}` : 'AniList / Kuvio'}</span>
          ${icon('chevronDown', { size: 13, cls: 'opt-pill-chev' })}
        </button>
        <button type="button" class="opt-pill ${showRulesBar ? 'open is-custom' : ''}" data-st-toggle-rules aria-expanded="${showRulesBar}">
          ${icon('sliders', { size: 13 })}
          <span class="opt-pill-val">${st('rulesBtn')}</span>
        </button>
        <div class="opt-pill-right">
          ${hasAnyRanked ? `<button type="button" class="btn btn-ghost btn-sm" data-st-send-dock>${st('sendAllDock')}</button>` : ''}
          ${totalCount > 0 ? `<button type="button" class="btn btn-ghost btn-sm" data-st-tier-clear>${st('clearBtn')}</button>` : ''}
        </div>
      </div>

      ${openTierOpt === 'top' ? `
        <div class="opt-panel">
          <div class="studio-tool-group" style="flex-wrap:wrap;">
            <select id="studio-top-type" class="studio-select">
              <option value="ANIME" ${topType === 'ANIME' ? 'selected' : ''}>${st('topAnime')}</option>
              <option value="MANGA" ${topType === 'MANGA' ? 'selected' : ''}>${st('topManga')}</option>
            </select>
            <select id="studio-top-sort" class="studio-select">
              <option value="POPULARITY_DESC" ${topSort === 'POPULARITY_DESC' ? 'selected' : ''}>${st('sortPop')}</option>
              <option value="SCORE_DESC" ${topSort === 'SCORE_DESC' ? 'selected' : ''}>${st('sortScore')}</option>
            </select>
            <input type="number" id="studio-top-count" class="studio-num-input" min="4" max="100" value="${topCount}" title="4 - 100" />
            <button type="button" class="btn btn-amber-solid btn-sm" data-st-load-top ${topLoading ? 'disabled' : ''}>${topLoading ? st('loadingTop') : st('loadTopBtn')}</button>
          </div>
        </div>
      ` : ''}

      ${openTierOpt === 'import' ? `
        <div class="opt-panel">
          <form class="studio-tool-group" id="studio-al-form" style="flex-wrap:wrap;">
            <input type="text" id="studio-al-input" class="studio-input studio-al-input" value="${esc(alUser)}" placeholder="${st('alPh')}" />
            <div class="daily-run-toggle">
              <button type="button" class="daily-run-btn ${alType === 'ANIME' ? 'active' : ''}" data-st-altype="ANIME">Anime</button>
              <button type="button" class="daily-run-btn ${alType === 'MANGA' ? 'active' : ''}" data-st-altype="MANGA">Manga</button>
            </div>
            <div class="daily-run-toggle">
              <button type="button" class="daily-run-btn ${alImportMode === 'auto' ? 'active' : ''}" data-st-almode="auto">${st('alModeAuto')}</button>
              <button type="button" class="daily-run-btn ${alImportMode === 'dock' ? 'active' : ''}" data-st-almode="dock">${st('alModeDock')}</button>
            </div>
            <button type="submit" class="btn btn-amber-solid btn-sm" ${alLoading ? 'disabled' : ''}>${alLoading ? st('alLoading') : st('alImportBtn')}</button>
            <button type="button" class="btn-ext-sync ${isExtensionConnected() ? 'connected' : ''}" data-st-ext-import ${alLoading ? 'disabled' : ''} title="Kuvio Extension">
              <span class="ext-sync-dot" aria-hidden="true"></span>
              <span>Kuvio</span>
            </button>
          </form>
        </div>
      ` : ''}

      ${showRulesBar ? `
        <div class="studio-rules-bar">
          <div class="studio-rules-head">
            <span style="font-size:0.86rem;font-weight:700;color:var(--amber-300);">${st('rulesLabel')}</span>
            <div class="studio-tool-group">
              <button type="button" class="btn btn-surface btn-sm" data-st-add-tier>${st('rulesAddTier')}</button>
              <button type="button" class="btn btn-amber btn-sm" data-st-apply-rules>${st('rulesApply')}</button>
            </div>
          </div>
          <div class="studio-rules-grid">
            ${tierConfigs.map((cfg, idx) => {
              const isLast = idx === tierConfigs.length - 1;
              const prevMin = idx > 0 ? tierConfigs[idx - 1].minScore : 1;
              const accent = safeColor(cfg.accent);
              return `
                <div class="studio-rule-card" style="--rule-accent:${accent};">
                  <input type="color" class="studio-rule-color" data-tier-cfg-color="${esc(cfg.id)}" value="${accent}" title="Color" />
                  <input type="text" class="studio-rule-name" maxlength="10" data-tier-cfg-name="${esc(cfg.id)}" value="${esc(cfg.label)}" />
                  ${
                    isLast
                      ? `<span style="font-family:var(--font-mono);font-size:0.78rem;color:var(--text-muted);">&lt; ${prevMin}</span>`
                      : `<span style="font-size:0.78rem;color:var(--text-muted);">≥</span>
                         <input type="number" class="studio-rule-score" step="0.5" min="0.5" max="10" data-tier-cfg-min="${esc(cfg.id)}" value="${esc(cfg.minScore)}" />`
                  }
                  <button type="button" class="studio-rule-del" data-st-del-tier="${esc(cfg.id)}" ${tierConfigs.length <= 2 ? 'disabled' : ''} aria-label="Delete tier">${icon('x', { size: 11 })}</button>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      ` : ''}

      <div class="tier-board">
        ${tierConfigs.map((cfg) => {
          const list = tiers[cfg.id] || [];
          const vars = tierStyleVars(cfg.accent);
          const fontSize = (cfg.label || '').length <= 2 ? '2rem' : (cfg.label || '').length <= 5 ? '1.25rem' : '0.95rem';
          return `
            <div class="tier-row" data-tier-drop="${cfg.id}" style="--tier-accent:${vars.accent};--tier-tint:${vars.tint};--tier-text:${vars.text};">
              <div class="tier-label-col" data-tier-click="${cfg.id}">
                <span class="tier-label-count">${list.length}</span>
                <span class="tier-label-letter" style="font-size:${fontSize};text-align:center;word-break:break-word;">${esc(cfg.label)}</span>
              </div>
              <div class="tier-items-zone" data-tier-click="${cfg.id}">
                ${list.map(renderPoster).join('')}
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <div class="tier-dock" data-tier-drop="DOCK">
        <div class="tier-dock-head">
          <span>${st('dockTitle')}</span>
          <span class="badge">${dock.length}</span>
        </div>
        <div class="tier-dock-list" data-tier-click="DOCK">
          ${dock.length ? dock.map(renderPoster).join('') : `<span style="font-size:0.84rem;color:var(--text-muted);align-self:center;">${st('dockEmpty')}</span>`}
        </div>
      </div>
    `;
  }

  function renderGridTab() {
    const total = gridSize * gridSize;
    return `
      <div class="studio-toolbar">
        ${renderSearchDropdownHtml()}
        <form class="studio-tool-group" id="studio-al-form">
          <input type="text" id="studio-al-input" class="studio-input" style="width:190px;" value="${esc(alUser)}" placeholder="${st('alPh')}" />
          <div class="daily-run-toggle">
            <button type="button" class="daily-run-btn ${alType === 'ANIME' ? 'active' : ''}" data-st-altype="ANIME">Anime</button>
            <button type="button" class="daily-run-btn ${alType === 'MANGA' ? 'active' : ''}" data-st-altype="MANGA">Manga</button>
          </div>
          <button type="submit" class="btn btn-surface btn-sm" ${alLoading ? 'disabled' : ''}>${alLoading ? st('alLoading') : st('alImportBtn')}</button>
          <button type="button" class="btn-ext-sync ${isExtensionConnected() ? 'connected' : ''}" data-st-ext-import ${alLoading ? 'disabled' : ''} title="Kuvio Extension">
            <span class="ext-sync-dot" aria-hidden="true"></span>
            <span>Kuvio</span>
          </button>
        </form>
      </div>

      <div class="studio-toolbar" style="padding:12px 18px;">
        <div class="studio-tool-group">
          <div class="daily-run-toggle">
            <button type="button" class="daily-run-btn ${gridSize === 3 ? 'active' : ''}" data-st-gsize="3">${st('grid3')}</button>
            <button type="button" class="daily-run-btn ${gridSize === 4 ? 'active' : ''}" data-st-gsize="4">${st('grid4')}</button>
          </div>
          <input type="text" id="studio-grid-title" class="studio-input" style="width:200px;" value="${esc(gridTitle)}" placeholder="${st('titlePh')}" />
          <button type="button" class="btn btn-ghost btn-sm" data-st-gtitles>${gridShowTitles ? icon('check', { size: 13 }) : icon('x', { size: 13 })} ${st('showTitles')}</button>
        </div>
        <div class="studio-tool-group">
          <button type="button" class="btn btn-ghost btn-sm" data-st-grid-clear>${st('clearBtn')}</button>
          <button type="button" class="btn btn-amber-solid btn-sm" data-st-grid-export>${icon('download', { size: 14 })} ${st('exportPng')}</button>
        </div>
      </div>

      <p style="text-align:center;font-size:0.86rem;color:var(--amber-300);margin-bottom:14px;">
        ${activeGridSlot >= 0 ? st('gridSlotHint', activeGridSlot) : st('gridClickHint')}
      </p>

      <div class="collage-shell">
        <div class="collage-grid size-${gridSize}">
          ${Array.from({ length: total }, (_, idx) => {
            const it = gridCells[idx];
            const cover = it ? safeUrl(it.coverUrl) : '';
            return `
              <div class="collage-cell ${it ? 'filled' : ''} ${activeGridSlot === idx ? 'active-slot' : ''}" data-st-gslot="${idx}">
                ${
                  it
                    ? `${cover ? `<img src="${esc(cover)}" alt="" />` : `<div style="width:100%;height:100%;background:${safeColor(it.color)};"></div>`}
                       ${gridShowTitles ? `<div class="collage-cell-caption">${esc(it.title)}</div>` : ''}
                       <button type="button" class="tier-poster-rm" style="opacity:1;" data-st-grm="${idx}" aria-label="Clear">${icon('x', { size: 11 })}</button>`
                    : `<span class="collage-cell-plus">+</span><span class="collage-cell-num">#${idx + 1}</span>`
                }
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  function renderTourneyTab() {
    const lang = getLang();
    if (!tBracket) {
      const pickedSet = new Set(tCustomPicks.map((x) => x.id));
      const activeThemeObj = TOURNEY_THEMES.find((th) => th.id === tThemeId) || TOURNEY_THEMES[0];
      const themeSummary = tCustomTheme.trim() || (activeThemeObj[lang] || activeThemeObj.en);
      const sizeSummary = tSize === 8 ? st('tSize8') : tSize === 32 ? st('tSize32') : st('tSize16');
      const srcLabelMap = {
        anime: st('tSrcAnime'),
        manga: st('tSrcManga'),
        screen: st('tSrcScreen'),
        anilist: st('tSrcAnilist'),
        custom: st('tSrcCustom')
      };
      const genreCount = tIncludedGenres.size + tExcludedGenres.size;
      const genreSummary = genreCount ? (lang === 'fr' ? `${genreCount} actif${genreCount > 1 ? 's' : ''}` : `${genreCount} active`) : (lang === 'fr' ? 'Tous' : 'All');
      const tPill = (key, label, val, isCustom = false) => `
        <button type="button" class="opt-pill ${tOpenOpt === key ? 'open' : ''} ${isCustom ? 'is-custom' : ''}" data-t-opt="${key}" aria-expanded="${tOpenOpt === key}">
          <span class="opt-pill-label">${label}</span>
          <span class="opt-pill-val">${esc(val)}</span>
          ${icon('chevronDown', { size: 13, cls: 'opt-pill-chev' })}
        </button>`;

      return `
        <div class="match-setup-shell">
          <h2 style="font-family:var(--font-display);font-size:1.45rem;font-weight:800;margin-bottom:16px;">${st('tSetupTitle')}</h2>

          <div class="opt-bar">
            ${tPill('theme', lang === 'fr' ? 'Thème' : 'Theme', themeSummary, Boolean(tCustomTheme.trim()) || tThemeId !== 'best')}
            ${tPill('size', 'Format', sizeSummary, tSize !== 16)}
            ${tPill('source', 'Source', srcLabelMap[tSource] || st('tSrcAnime'), tSource !== 'anime')}
            ${tSource !== 'custom' ? tPill('genres', 'Genres', genreSummary, genreCount > 0) : ''}
          </div>

          ${tOpenOpt === 'theme' ? `
            <div class="opt-panel">
              <div class="match-chips-row" style="margin-bottom:10px;">
                ${TOURNEY_THEMES.map((th) => `
                  <button type="button" class="match-chip ${!tCustomTheme.trim() && tThemeId === th.id ? 'active' : ''}" data-t-theme="${th.id}">
                    ${icon(th.iconName, { size: 14 })} ${th[lang] || th.en}
                  </button>
                `).join('')}
              </div>
              <input type="text" id="t-theme-custom" class="match-input" maxlength="48" value="${esc(tCustomTheme)}" placeholder="${st('tThemeCustomPh')}" />
            </div>
          ` : ''}

          ${tOpenOpt === 'size' ? `
            <div class="opt-panel">
              <div class="match-size-pills" style="grid-template-columns:repeat(3, 1fr);display:grid;">
                <button type="button" class="match-size-btn ${tSize === 8 ? 'active' : ''}" data-t-size="8">${st('tSize8')}</button>
                <button type="button" class="match-size-btn ${tSize === 16 ? 'active' : ''}" data-t-size="16">${st('tSize16')}</button>
                <button type="button" class="match-size-btn ${tSize === 32 ? 'active' : ''}" data-t-size="32">${st('tSize32')}</button>
              </div>
            </div>
          ` : ''}

          ${tOpenOpt === 'source' ? `
            <div class="opt-panel">
              <div class="match-chips-row">
                <button type="button" class="match-chip ${tSource === 'anime' ? 'active' : ''}" data-t-src="anime">${icon('compass', { size: 14 })} ${st('tSrcAnime')}</button>
                <button type="button" class="match-chip ${tSource === 'manga' ? 'active' : ''}" data-t-src="manga">${icon('book', { size: 14 })} ${st('tSrcManga')}</button>
                <button type="button" class="match-chip ${tSource === 'screen' ? 'active' : ''}" data-t-src="screen">${icon('film', { size: 14 })} ${st('tSrcScreen')}</button>
                <button type="button" class="match-chip ${tSource === 'anilist' ? 'active' : ''}" data-t-src="anilist">${icon('target', { size: 14 })} ${st('tSrcAnilist')}</button>
                <button type="button" class="match-chip ${tSource === 'custom' ? 'active' : ''}" data-t-src="custom">${icon('sparkle', { size: 14 })} ${st('tSrcCustom')}</button>
              </div>
            </div>
          ` : ''}

          ${tOpenOpt === 'genres' && tSource !== 'custom' ? `
            <div class="opt-panel">
              <div class="match-step-label" style="margin-bottom:10px;">
                <span>${st('tGenreLabel')}</span>
                <div class="match-logic-row">
                  <div class="match-logic-toggle">
                    <button type="button" class="match-logic-btn ${tGenreMode === 'or' ? 'active' : ''}" data-t-logic="or">${st('tLogicOr')}</button>
                    <button type="button" class="match-logic-btn ${tGenreMode === 'and' ? 'active' : ''}" data-t-logic="and">${st('tLogicAnd')}</button>
                  </div>
                  ${genreCount ? `<button type="button" class="btn btn-ghost btn-sm" style="padding:3px 9px;font-size:0.74rem;" data-t-genre="RESET">${st('tGenreReset')}</button>` : ''}
                </div>
              </div>
              <div class="match-chips-row">
                ${TOURNEY_GENRES.map((g) => {
                  const isInc = tIncludedGenres.has(g);
                  const isExc = tExcludedGenres.has(g);
                  const cls = isInc ? 'included' : isExc ? 'excluded' : '';
                  const prefix = isInc ? `${icon('check', { size: 12 })} ` : isExc ? `${icon('x', { size: 12 })} ` : '';
                  return `<button type="button" class="match-chip ${cls}" data-t-genre="${g}">${prefix}${g}</button>`;
                }).join('')}
              </div>
            </div>
          ` : ''}

          ${tSource === 'anilist' ? `
            <div class="match-step-group" style="max-width:360px;">
              <input type="text" id="t-al-input" class="match-input" value="${esc(tAlUser)}" placeholder="${st('alPh')}" />
            </div>
          ` : ''}

          ${tSource === 'custom' ? `
            <div class="match-step-group">
              <div style="margin-bottom:12px;">
                ${renderSearchDropdownHtml(st('tCustomSearchPh'), pickedSet)}
              </div>
              <div class="match-step-label">
                <span>${st('tCustomCount', tCustomPicks.length, tSize)}</span>
                <div style="display:flex;gap:6px;">
                  ${tCustomPicks.length < tSize ? `<button type="button" class="btn btn-surface btn-sm" style="padding:4px 10px;font-size:0.75rem;" data-t-custom-fill ${tLoading ? 'disabled' : ''}>${st('tCustomFill')}</button>` : ''}
                  ${tCustomPicks.length ? `<button type="button" class="btn btn-ghost btn-sm" style="padding:4px 10px;font-size:0.75rem;" data-t-custom-clear>${st('tCustomClear')}</button>` : ''}
                </div>
              </div>
              ${tCustomPicks.length ? `
                <div class="match-picked-grid">
                  ${tCustomPicks.map((it) => {
                    const c = safeUrl(it.coverUrl);
                    return `
                    <div class="match-picked-card">
                      <div class="match-custom-thumb">${c ? `<img src="${esc(c)}" alt="" />` : esc(it.title.slice(0, 2).toUpperCase())}</div>
                      <div class="match-picked-info">
                        <div class="match-picked-title">${esc(it.title)}</div>
                        <div class="match-picked-meta">${esc(it.format || '')} ${it.year ? `· ${it.year}` : ''}</div>
                      </div>
                      <button type="button" class="match-picked-rm" data-t-custom-rm="${esc(it.id)}" aria-label="Remove">${icon('x', { size: 13 })}</button>
                    </div>
                  `;
                  }).join('')}
                </div>
              ` : ''}
            </div>
          ` : ''}

          ${tErr ? `<div class="aff-err" style="margin-bottom:14px;">${esc(tErr)}</div>` : ''}

          <div class="match-setup-footer" style="justify-content:flex-end;">
            <button type="button" class="btn btn-amber-solid btn-lg" data-t-start ${tLoading ? 'disabled' : ''}>
              ${tLoading ? st('alLoading') : st('tStart')}
            </button>
          </div>
        </div>
      `;
    }

    if (tBracket.champion) {
      const ch = tBracket.champion;
      const chCover = safeUrl(ch.coverUrl);
      return `
        <div class="tourney-podium">
          <span class="kicker"><span class="kicker-dot"></span>${st('tChampKicker')} · ${esc(tBracket.themeLabel)}</span>
          <div class="tourney-champ-poster" style="background:${safeColor(ch.color)}">
            ${chCover ? `<img src="${esc(chCover)}" alt="" />` : ''}
          </div>
          <h2 class="tourney-champ-title">${icon('trophy', { size: 26 })} <span>${esc(ch.title)}</span></h2>
          ${tBracket.runnerUp ? `<p class="tourney-podium-row">${icon('medal', { size: 15 })} <strong>${st('tFinalist')}</strong> ${esc(tBracket.runnerUp.title)}</p>` : ''}
          ${tBracket.semis.length ? `<p class="tourney-podium-row" style="color:var(--text-secondary);font-size:0.88rem;">${icon('award', { size: 15 })} <strong>${st('tSemis')}</strong> ${tBracket.semis.map((x) => esc(x.title)).join(' · ')}</p>` : ''}
          <div style="margin-top:24px;display:flex;flex-wrap:wrap;justify-content:center;gap:10px;">
            <button type="button" class="btn btn-amber-solid" data-t-copy>${icon('copy', { size: 14 })} ${st('tCopyPodium')}</button>
            <button type="button" class="btn btn-surface" data-t-reset>${icon('refresh', { size: 14 })} ${st('tReplay')}</button>
          </div>
        </div>
      `;
    }

    const left = tBracket.roundItems[tBracket.matchIdx * 2];
    const right = tBracket.roundItems[tBracket.matchIdx * 2 + 1];
    const leftCover = safeUrl(left?.coverUrl);
    const rightCover = safeUrl(right?.coverUrl);
    const rLen = tBracket.roundItems.length;
    const roundName = rLen === 32 ? st('tRound32') : rLen === 16 ? st('tRound16') : rLen === 8 ? st('tRound8') : rLen === 4 ? st('tRound4') : `${icon('trophy', { size: 13 })} ${st('tRound2')}`;

    return `
      <div class="tourney-arena">
        <div class="tourney-theme-banner">${esc(tBracket.themeLabel)}</div>
        <div class="tourney-hud">
          <div>
            <span class="badge badge-amber">${roundName}</span>
            <span style="margin-left:10px;font-family:var(--font-mono);font-size:0.85rem;color:var(--text-secondary);">${st('tMatchOf', tBracket.matchIdx + 1, rLen / 2)}</span>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" data-t-reset>${st('tReplay')}</button>
        </div>

        <p style="text-align:center;color:var(--text-secondary);font-size:0.9rem;margin-bottom:18px;">${st('tPickHint')}</p>

        <div class="tourney-duel-grid">
          <button type="button" class="tourney-card" data-t-pick="0">
            <div class="tourney-card-bg" style="${leftCover ? `background-image:url('${esc(leftCover)}')` : `background:${safeColor(left?.color)}`}"></div>
            <div class="tourney-card-scrim"></div>
            <div class="tourney-card-body">
              <div class="tourney-card-title">${esc(left.title)}</div>
              ${left.year ? `<div style="margin-top:6px;font-size:0.84rem;color:var(--amber-300);font-family:var(--font-mono);">${esc(left.year)}</div>` : ''}
            </div>
          </button>

          <div class="tourney-vs-badge">VS</div>

          <button type="button" class="tourney-card" data-t-pick="1">
            <div class="tourney-card-bg" style="${rightCover ? `background-image:url('${esc(rightCover)}')` : `background:${safeColor(right?.color)}`}"></div>
            <div class="tourney-card-scrim"></div>
            <div class="tourney-card-body">
              <div class="tourney-card-title">${esc(right.title)}</div>
              ${right.year ? `<div style="margin-top:6px;font-size:0.84rem;color:var(--amber-300);font-family:var(--font-mono);">${esc(right.year)}</div>` : ''}
            </div>
          </button>
        </div>
      </div>
    `;
  }

  function render() {
    if (!root) return;
    const activeId = document.activeElement?.id;
    const selStart = activeId ? document.activeElement.selectionStart : null;
    const selEnd = activeId ? document.activeElement.selectionEnd : null;

    root.innerHTML = `
      <section class="studio-page">
        <div class="container">
          <div class="studio-header">
            <div>
              <span class="kicker"><span class="kicker-dot"></span>${st('kicker')}</span>
              <h1>${st('title')}</h1>
              <p>${st('sub')}</p>
            </div>
          </div>

          <div class="studio-tabs" role="tablist">
            <button type="button" class="studio-tab-btn ${activeTab === 'tier' ? 'active' : ''}" data-st-tab="tier">${icon('trophy', { size: 15 })} ${st('tabTier')}</button>
            <button type="button" class="studio-tab-btn ${activeTab === 'grid' ? 'active' : ''}" data-st-tab="grid">${icon('grid', { size: 15 })} ${st('tabGrid')}</button>
            <button type="button" class="studio-tab-btn ${activeTab === 'tourney' ? 'active' : ''}" data-st-tab="tourney">${icon('swords', { size: 15 })} ${st('tabTourney')}</button>
          </div>

          ${activeTab === 'tier' ? renderTierTab() : activeTab === 'grid' ? renderGridTab() : renderTourneyTab()}
        </div>
      </section>
    `;

    const sIn = root.querySelector('#studio-search-input');
    if (sIn) {
      sIn.addEventListener('input', (e) => {
        searchQ = e.target.value;
        searchOpen = searchQ.trim().length > 0;
        clearTimeout(searchTimer);
        if (searchQ.trim().length >= 2) {
          searchTimer = setTimeout(async () => {
            searching = true;
            render();
            try { searchResults = await searchStudioMedia(searchQ.trim()); }
            finally {
              searching = false;
              if (root?.classList.contains('active')) render();
            }
          }, 320);
        } else {
          searchResults = [];
          render();
        }
      });
    }

    root.querySelector('#studio-search-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearTimeout(searchTimer);
      if (searchQ.trim().length < 2) return;
      searching = true;
      searchOpen = true;
      render();
      try { searchResults = await searchStudioMedia(searchQ.trim()); }
      finally { searching = false; render(); }
    });

    root.querySelector('#studio-al-input')?.addEventListener('input', (e) => { alUser = e.target.value; });
    root.querySelector('#studio-al-form')?.addEventListener('submit', (e) => { e.preventDefault(); importAniListIntoActiveTool(); });
    root.querySelector('#studio-tier-title')?.addEventListener('input', (e) => { tierTitle = e.target.value; });
    root.querySelector('#studio-grid-title')?.addEventListener('input', (e) => { gridTitle = e.target.value; });
    root.querySelector('#studio-top-type')?.addEventListener('change', (e) => { topType = e.target.value; });
    root.querySelector('#studio-top-sort')?.addEventListener('change', (e) => { topSort = e.target.value; });
    root.querySelector('#studio-top-count')?.addEventListener('input', (e) => {
      const n = Number(e.target.value);
      if (Number.isFinite(n) && n >= 1) topCount = Math.max(4, Math.min(100, Math.round(n)));
    });
    root.querySelector('#t-al-input')?.addEventListener('input', (e) => { tAlUser = e.target.value; });
    root.querySelector('#t-theme-custom')?.addEventListener('input', (e) => { tCustomTheme = e.target.value; });

    root.querySelectorAll('[data-tier-cfg-name]').forEach((inp) => {
      inp.addEventListener('change', (e) => {
        const cfg = tierConfigs.find((t) => t.id === inp.getAttribute('data-tier-cfg-name'));
        if (cfg) {
          cfg.label = e.target.value.trim().slice(0, 10) || cfg.label;
          render();
        }
      });
    });

    root.querySelectorAll('[data-tier-cfg-min]').forEach((inp) => {
      inp.addEventListener('change', (e) => {
        const cfg = tierConfigs.find((t) => t.id === inp.getAttribute('data-tier-cfg-min'));
        const val = Number(e.target.value);
        if (cfg && Number.isFinite(val)) {
          cfg.minScore = Math.max(0.5, Math.min(10, val));
          render();
        }
      });
    });

    root.querySelectorAll('[data-tier-cfg-color]').forEach((inp) => {
      inp.addEventListener('input', (e) => {
        const cfg = tierConfigs.find((t) => t.id === inp.getAttribute('data-tier-cfg-color'));
        if (cfg) {
          cfg.accent = e.target.value;
          const row = root.querySelector(`[data-tier-drop="${cfg.id}"]`);
          if (row) {
            const vars = tierStyleVars(cfg.accent);
            row.style.setProperty('--tier-accent', vars.accent);
            row.style.setProperty('--tier-tint', vars.tint);
            row.style.setProperty('--tier-text', vars.text);
          }
          inp.closest('.studio-rule-card')?.style.setProperty('--rule-accent', cfg.accent);
        }
      });
    });

    if (activeTab === 'tier') {
      root.querySelectorAll('[data-tier-item]').forEach((el) => {
        el.addEventListener('dragstart', (e) => {
          draggingItemId = el.getAttribute('data-tier-item');
          try { e.dataTransfer.setData('text/plain', draggingItemId); } catch {}
        });
      });
      root.querySelectorAll('[data-tier-drop]').forEach((zone) => {
        zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('drag-over'); });
        zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
        zone.addEventListener('drop', (e) => {
          e.preventDefault();
          zone.classList.remove('drag-over');
          const id = draggingItemId || e.dataTransfer?.getData('text/plain');
          draggingItemId = null;
          if (id) moveItemTo(id, zone.getAttribute('data-tier-drop'));
        });
      });
    }

    if (activeId && ['studio-search-input', 'studio-al-input', 'studio-tier-title', 'studio-grid-title', 't-al-input', 't-theme-custom'].includes(activeId)) {
      const el = root.querySelector(`#${activeId}`);
      if (el) {
        el.focus();
        if (selStart !== null && selEnd !== null) {
          try { el.setSelectionRange(selStart, selEnd); } catch {}
        }
      }
    }
  }

  document.addEventListener('click', (e) => {
    if (!searchOpen) return;
    if (!root?.classList.contains('active') || !e.target.closest('.studio-search-box')) {
      searchOpen = false;
      root?.querySelector('.studio-dropdown')?.classList.remove('open');
    }
  });

  if (root) {
    root.addEventListener('click', (e) => {
      const tabBtn = e.target.closest('[data-st-tab]');
      if (tabBtn) { activeTab = tabBtn.getAttribute('data-st-tab'); searchOpen = false; searchQ = ''; render(); return; }

      const addBtn = e.target.closest('[data-st-add]');
      if (addBtn) {
        const it = searchResults.find((x) => x.id === addBtn.getAttribute('data-st-add'));
        if (it) addStudioItem(it);
        return;
      }

      const alTypeBtn = e.target.closest('[data-st-altype]');
      if (alTypeBtn) { alType = alTypeBtn.getAttribute('data-st-altype'); render(); return; }

      const alModeBtn = e.target.closest('[data-st-almode]');
      if (alModeBtn) { alImportMode = alModeBtn.getAttribute('data-st-almode') === 'dock' ? 'dock' : 'auto'; render(); return; }

      if (e.target.closest('[data-st-load-top]')) { loadTopStarter(); return; }
      if (e.target.closest('[data-st-ext-import]')) { importExtensionIntoActiveTool(); return; }

      const tierOptBtn = e.target.closest('[data-st-topt]');
      if (tierOptBtn) {
        const key = tierOptBtn.getAttribute('data-st-topt');
        openTierOpt = openTierOpt === key ? null : key;
        if (openTierOpt) showRulesBar = false;
        render();
        return;
      }

      if (e.target.closest('[data-st-toggle-rules]')) {
        showRulesBar = !showRulesBar;
        if (showRulesBar) openTierOpt = null;
        render();
        return;
      }

      if (e.target.closest('[data-st-add-tier]')) { addCustomTier(); return; }

      const delTierBtn = e.target.closest('[data-st-del-tier]');
      if (delTierBtn) { removeCustomTier(delTierBtn.getAttribute('data-st-del-tier')); return; }

      if (e.target.closest('[data-st-apply-rules]')) {
        const all = [...Object.values(tiers).flat(), ...dock];
        applyScoreRules(all);
        render();
        return;
      }

      if (e.target.closest('[data-st-send-dock]')) { sendAllToDock(); return; }

      const rmBtn = e.target.closest('[data-tier-rm]');
      if (rmBtn) {
        e.stopPropagation();
        findAndRemoveItem(rmBtn.getAttribute('data-tier-rm'));
        render();
        return;
      }

      const itemCard = e.target.closest('[data-tier-item]');
      if (itemCard) {
        e.stopPropagation();
        const id = itemCard.getAttribute('data-tier-item');
        selectedItemId = selectedItemId === id ? null : id;
        render();
        return;
      }

      const tierClick = e.target.closest('[data-tier-click]');
      if (tierClick && selectedItemId) {
        moveItemTo(selectedItemId, tierClick.getAttribute('data-tier-click'));
        return;
      }

      if (e.target.closest('[data-st-tier-clear]')) {
        tiers = makeEmptyTiersMap();
        dock = [];
        selectedItemId = null;
        render();
        return;
      }

      if (e.target.closest('[data-st-tier-export]')) {
        exportTierListPng(tierTitle, tierConfigs, tiers).then(() => showToast(st('pngDone')));
        return;
      }

      // Grid actions
      const gSizeBtn = e.target.closest('[data-st-gsize]');
      if (gSizeBtn) { gridSize = Number(gSizeBtn.getAttribute('data-st-gsize')) || 3; activeGridSlot = 0; render(); return; }

      if (e.target.closest('[data-st-gtitles]')) { gridShowTitles = !gridShowTitles; render(); return; }

      const gRm = e.target.closest('[data-st-grm]');
      if (gRm) {
        e.stopPropagation();
        const idx = Number(gRm.getAttribute('data-st-grm'));
        gridCells[idx] = null;
        activeGridSlot = idx;
        render();
        return;
      }

      const gSlot = e.target.closest('[data-st-gslot]');
      if (gSlot) {
        activeGridSlot = Number(gSlot.getAttribute('data-st-gslot'));
        render();
        root.querySelector('#studio-search-input')?.focus();
        return;
      }

      if (e.target.closest('[data-st-grid-clear]')) { gridCells = Array(16).fill(null); activeGridSlot = 0; render(); return; }

      if (e.target.closest('[data-st-grid-export]')) {
        exportCollagePng(gridTitle, gridSize, gridCells, gridShowTitles).then(() => showToast(st('pngDone')));
        return;
      }

      // Tournament actions
      const tOptBtn = e.target.closest('[data-t-opt]');
      if (tOptBtn) {
        const key = tOptBtn.getAttribute('data-t-opt');
        tOpenOpt = tOpenOpt === key ? null : key;
        render();
        return;
      }

      const thBtn = e.target.closest('[data-t-theme]');
      if (thBtn) { tThemeId = thBtn.getAttribute('data-t-theme'); tCustomTheme = ''; tOpenOpt = null; render(); return; }

      const tSizeBtn = e.target.closest('[data-t-size]');
      if (tSizeBtn) {
        tSize = Number(tSizeBtn.getAttribute('data-t-size')) || 16;
        if (tCustomPicks.length > tSize) tCustomPicks = tCustomPicks.slice(0, tSize);
        tOpenOpt = null;
        render();
        return;
      }

      const tSrcBtn = e.target.closest('[data-t-src]');
      if (tSrcBtn) { tSource = tSrcBtn.getAttribute('data-t-src'); tErr = ''; searchOpen = false; tOpenOpt = null; render(); return; }

      const tLogicBtn = e.target.closest('[data-t-logic]');
      if (tLogicBtn) { tGenreMode = tLogicBtn.getAttribute('data-t-logic') === 'and' ? 'and' : 'or'; render(); return; }

      const tGenreBtn = e.target.closest('[data-t-genre]');
      if (tGenreBtn) {
        const g = tGenreBtn.getAttribute('data-t-genre');
        if (g === 'RESET') {
          tIncludedGenres.clear();
          tExcludedGenres.clear();
        } else if (tIncludedGenres.has(g)) {
          tIncludedGenres.delete(g);
          tExcludedGenres.add(g);
        } else if (tExcludedGenres.has(g)) {
          tExcludedGenres.delete(g);
        } else {
          tIncludedGenres.add(g);
        }
        render();
        return;
      }

      const tCustomRm = e.target.closest('[data-t-custom-rm]');
      if (tCustomRm) {
        const id = tCustomRm.getAttribute('data-t-custom-rm');
        tCustomPicks = tCustomPicks.filter((x) => x.id !== id);
        render();
        return;
      }

      if (e.target.closest('[data-t-custom-fill]')) { fillCustomTourneyRemaining(); return; }
      if (e.target.closest('[data-t-custom-clear]')) { tCustomPicks = []; render(); return; }
      if (e.target.closest('[data-t-start]')) { startTournament(); return; }

      const tPick = e.target.closest('[data-t-pick]');
      if (tPick) { pickTourneyWinner(Number(tPick.getAttribute('data-t-pick'))); return; }

      if (e.target.closest('[data-t-reset]')) { tBracket = null; render(); return; }

      if (e.target.closest('[data-t-copy]') && tBracket?.champion) {
        const lines = [
          `Kuvio Tournament · ${tBracket.themeLabel}`,
          `#1 ${tBracket.champion.title}`,
          tBracket.runnerUp ? `#2 ${tBracket.runnerUp.title}` : '',
          tBracket.semis.length ? `#3 ${tBracket.semis.map((x) => x.title).join(' · ')}` : '',
          'https://yanimakai.github.io/kuvio/#/studio'
        ].filter(Boolean);
        navigator.clipboard?.writeText(lines.join('\n')).then(() => showToast(st('tCopied'))).catch(() => showToast(st('tCopied')));
      }
    });
  }

  window.addEventListener('kuvio:open-submode', (e) => {
    const { route, mode } = e.detail || {};
    if (route !== 'studio') return;
    const map = { tierlist: 'tier', tier: 'tier', grid: 'grid', tournament: 'tourney', tourney: 'tourney' };
    const next = map[mode];
    if (!next) return;
    activeTab = next;
    searchOpen = false;
    searchQ = '';
    if (activeTab === 'tier' && !dock.length && !Object.values(tiers).some((a) => a.length)) {
      loadTopStarter();
    } else {
      render();
    }
  });

  onExtensionStatusChange(() => {
    if (root?.classList.contains('active')) render();
  });

  return {
    mount() {
      if (!dock.length && !Object.values(tiers).some((a) => a.length)) {
        loadTopStarter();
      } else {
        render();
      }
    },
    rerender() {
      if (root?.classList.contains('active')) render();
    }
  };
}
