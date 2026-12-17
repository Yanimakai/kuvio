// Kuvio Studio Web — Creative Studio (Phase 5A)
// 1) Ad-Free HD Tier List Maker (Drag & Drop + 1-Click Mobile + AniList Auto-Fill + HD PNG Export)
// 2) 3x3 & 4x4 Collage Grid Maker (Click any cell + Live Search + AniList Auto-Fill + Square HD PNG Export)
// 3) 1v1 Elimination Tournament Bracket (8 or 16 entries from Theme or AniList Library + Podium)

import { DAILY_CATALOG, getCachedCover, hydratePackCovers } from '../../data/daily-catalog.js?v=12';
import { fetchAniListProfile } from '../../data/affinity-engine.js?v=12';
import { getLang } from '../i18n.js?v=12';

const TIER_DEFS = [
  { id: 'S', label: 'S', color: '#f5b841' },
  { id: 'A', label: 'A', color: '#34d399' },
  { id: 'B', label: 'B', color: '#38bdf8' },
  { id: 'C', label: 'C', color: '#a78bfa' },
  { id: 'D', label: 'D', color: '#f87171' }
];

const STUDIO_STRINGS = {
  fr: {
    kicker: 'Studio Créatif · 0 Pub · Export PNG HD',
    title: 'Studio Créatif',
    sub: 'Crée des Tier Lists HD propres sans publicité, des grilles 3×3 / 4×4 pour Reddit & Discord, ou lance un Tournoi 1v1 sur tes œuvres préférées.',
    tabTier: '🏆 Tier List HD',
    tabGrid: '🖼️ Grille 3×3 & 4×4',
    tabTourney: '⚔️ Tournoi 1v1',
    searchPh: 'Ajouter un animé, manga ou série...',
    searchBtn: 'Chercher',
    searching: 'Recherche...',
    titlePh: 'Titre de ta création...',
    alPh: 'Importer depuis AniList (pseudo)',
    alImportBtn: 'Importer',
    alLoading: 'Import...',
    presetAnime: 'Starter 16 Animés',
    presetManga: 'Starter 16 Mangas',
    exportPng: 'Télécharger PNG HD',
    pngDone: 'Image PNG HD téléchargée !',
    clearBtn: 'Vider',
    dockTitle: 'Réserve à classer (glisse une affiche ou clique dessus puis sur un rang S/A/B/C/D)',
    dockEmpty: 'Ajoute des œuvres via la recherche, un starter pack ou ton pseudo AniList !',
    grid3: 'Grille 3×3 (9)',
    grid4: 'Grille 4×4 (16)',
    showTitles: 'Titres sur les cases',
    gridSlotHint: (idx) => `Case #${idx + 1} sélectionnée : cherche une œuvre ci-dessus pour la placer !`,
    gridClickHint: 'Clique sur une case de la grille pour choisir quelle œuvre y placer, ou pré-remplis depuis ton AniList.',
    tSetupTitle: 'Configure ton Tournoi 1v1',
    tSize8: '8 participants (Quarts → Finale)',
    tSize16: '16 participants (Huitièmes → Finale)',
    tSrcAnime: 'Animés Cultes',
    tSrcManga: 'Mangas & Manhwas',
    tSrcScreen: 'Films & Séries',
    tSrcAnilist: 'Ma liste AniList',
    tStart: 'Lancer le Tournoi →',
    tRound16: 'Huitièmes de finale',
    tRound8: 'Quarts de finale',
    tRound4: 'Demi-finales',
    tRound2: '🏆 GRANDE FINALE',
    tMatchOf: (a, b) => `Match ${a} / ${b}`,
    tPickHint: 'Clique sur l\'œuvre que tu préfères pour la qualifier au tour suivant !',
    tChampKicker: 'Champion Officiel du Tournoi',
    tFinalist: '🥈 Finaliste :',
    tSemis: '🥉 Demi-finalistes :',
    tCopyPodium: 'Copier mon Podium',
    tCopied: 'Podium copié !',
    tReplay: 'Nouveau tournoi',
    tErrUser: 'Compte AniList introuvable ou pas assez d\'œuvres (8 min).',
    backHome: '← Accueil'
  },
  en: {
    kicker: 'Creative Studio · Zero Ads · HD PNG Export',
    title: 'Creative Studio',
    sub: 'Build crisp ad-free HD Tier Lists, 3×3 / 4×4 collage grids for Reddit & Discord, or run a 1v1 elimination tournament from your own favorites.',
    tabTier: '🏆 HD Tier List',
    tabGrid: '🖼️ 3×3 & 4×4 Grid',
    tabTourney: '⚔️ 1v1 Tournament',
    searchPh: 'Add any anime, manga or TV show...',
    searchBtn: 'Search',
    searching: 'Searching...',
    titlePh: 'Title of your creation...',
    alPh: 'Import from AniList (username)',
    alImportBtn: 'Import',
    alLoading: 'Loading...',
    presetAnime: 'Starter 16 Anime',
    presetManga: 'Starter 16 Manga',
    exportPng: 'Download HD PNG',
    pngDone: 'HD PNG downloaded!',
    clearBtn: 'Clear',
    dockTitle: 'Unranked Pool (drag any poster or click one then click S/A/B/C/D)',
    dockEmpty: 'Add works using the search bar, a starter pack or your AniList username!',
    grid3: '3×3 Grid (9)',
    grid4: '4×4 Grid (16)',
    showTitles: 'Show titles on tiles',
    gridSlotHint: (idx) => `Slot #${idx + 1} selected: search any work above to place it here!`,
    gridClickHint: 'Click any tile on the grid to pick a work for that slot, or auto-fill from your AniList.',
    tSetupTitle: 'Configure Your 1v1 Tournament',
    tSize8: '8 Entries (Quarters → Final)',
    tSize16: '16 Entries (Round of 16 → Final)',
    tSrcAnime: 'Iconic Anime',
    tSrcManga: 'Manga & Manhwa',
    tSrcScreen: 'Movies & TV',
    tSrcAnilist: 'My AniList Library',
    tStart: 'Start Tournament →',
    tRound16: 'Round of 16',
    tRound8: 'Quarter-Finals',
    tRound4: 'Semi-Finals',
    tRound2: '🏆 GRAND FINAL',
    tMatchOf: (a, b) => `Match ${a} / ${b}`,
    tPickHint: 'Click the work you prefer to send it to the next round!',
    tChampKicker: 'Official Tournament Champion',
    tFinalist: '🥈 Runner-Up:',
    tSemis: '🥉 Semi-Finalists:',
    tCopyPodium: 'Copy Podium',
    tCopied: 'Podium copied!',
    tReplay: 'New Tournament',
    tErrUser: 'AniList account not found or fewer than 8 works.',
    backHome: '← Home'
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

async function searchStudioMedia(term) {
  const results = [];
  const seen = new Set();
  const [alRes, tvRes] = await Promise.allSettled([
    fetch('https://graphql.anilist.co', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        query: `query ($s: String) { Page(perPage: 10) { media(search: $s, sort: POPULARITY_DESC) { id type format seasonYear title { english romaji } coverImage { extraLarge large color } } } }`,
        variables: { s: term }
      })
    }).then((r) => (r.ok ? r.json() : null)),
    fetch(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(term)}`)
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
    ctx.font = '700 14px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText((fallbackTitle || '?').slice(0, 14), x + w / 2, y + h / 2);
    ctx.textAlign = 'left';
  }
  ctx.restore();
}

async function exportTierListPng(title, tiers) {
  const cardW = 104;
  const cardH = 148;
  const gap = 10;
  const labelW = 110;
  const padX = 28;
  const maxPerRow = 10;
  const width = padX * 2 + labelW + maxPerRow * (cardW + gap) + 20;

  // Measure row heights dynamically
  const rowLayouts = TIER_DEFS.map((t) => {
    const list = tiers[t.id] || [];
    const lines = Math.max(1, Math.ceil(list.length / maxPerRow));
    const h = Math.max(cardH + 24, lines * (cardH + gap) + 18);
    return { def: t, list, h };
  });
  const headerH = 92;
  const footerH = 44;
  const totalH = headerH + rowLayouts.reduce((s, r) => s + r.h + 4, 0) + footerH + 24;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = totalH;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0b0c10';
  ctx.fillRect(0, 0, width, totalH);

  // Header
  ctx.fillStyle = '#f5b841';
  ctx.font = '800 18px "Plus Jakarta Sans", Inter, sans-serif';
  ctx.fillText('KUVIO STUDIO · TIER LIST', padX, 42);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 30px "Plus Jakarta Sans", Inter, sans-serif';
  ctx.fillText((title || 'My Kuvio Tier List').slice(0, 48), padX, 76);

  // Preload all images in parallel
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
  rowLayouts.forEach(({ def, list, h }) => {
    // Row background
    ctx.fillStyle = '#121520';
    ctx.fillRect(padX, y, width - padX * 2, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    ctx.strokeRect(padX, y, width - padX * 2, h);

    // Tier Label Box
    ctx.fillStyle = def.color;
    ctx.fillRect(padX, y, labelW, h);
    ctx.fillStyle = '#0b0c10';
    ctx.font = '800 42px "Plus Jakarta Sans", Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(def.label, padX + labelW / 2, y + h / 2);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    list.forEach((it, idx) => {
      const col = idx % maxPerRow;
      const line = Math.floor(idx / maxPerRow);
      const cx = padX + labelW + 14 + col * (cardW + gap);
      const cy = y + 12 + line * (cardH + gap);
      drawCoverFit(ctx, loadedImgs.get(it.id), cx, cy, cardW, cardH, it.color, it.title);

      // Subtle bottom title strip
      ctx.fillStyle = 'rgba(0,0,0,0.72)';
      ctx.fillRect(cx, cy + cardH - 22, cardW, 22);
      ctx.fillStyle = '#ffffff';
      ctx.font = '600 11px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(it.title.slice(0, 14), cx + cardW / 2, cy + cardH - 7);
      ctx.textAlign = 'left';
    });

    y += h + 4;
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

  // Shared AniList quick import input
  let alUser = '';
  let alType = 'ANIME';
  let alLoading = false;

  // 1) Tier List state
  let tierTitle = 'My Top Anime Tier List';
  let tiers = { S: [], A: [], B: [], C: [], D: [] };
  let dock = [];
  let selectedItemId = null;
  let draggingItemId = null;

  // 2) Collage Grid state
  let gridSize = 3; // 3 | 4
  let gridTitle = 'My 3×3 Favorites';
  let gridShowTitles = true;
  let gridCells = Array(16).fill(null);
  let activeGridSlot = 0;

  // 3) Tournament state
  let tSize = 16; // 8 | 16
  let tSource = 'anime'; // 'anime' | 'manga' | 'screen' | 'anilist'
  let tAlUser = '';
  let tLoading = false;
  let tErr = '';
  let tBracket = null; // { roundItems, nextRound, matchIdx, semis, runnerUp, champion }

  function seedStarterPack(kind) {
    const src = (DAILY_CATALOG[kind] || []).slice(0, 16);
    hydratePackCovers(kind, () => {
      // Refresh cover URLs on existing starter items
      const patch = (arr) => arr.forEach((it) => {
        const orig = src.find((s) => s.id === it.id);
        if (orig) {
          const url = getCachedCover(orig);
          if (url) it.coverUrl = url;
        }
      });
      Object.values(tiers).forEach(patch);
      patch(dock);
      if (root?.classList.contains('active') && activeTab === 'tier') render();
    });
    dock = src.map((s) => ({
      id: s.id,
      title: s.title,
      coverUrl: getCachedCover(s) || '',
      color: s.color || '#1e293b'
    }));
    tiers = { S: [], A: [], B: [], C: [], D: [] };
    tierTitle = kind === 'manga' ? 'Top Manga & Manhwa Tier List' : 'Top Anime Tier List';
    selectedItemId = null;
    render();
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
      // Advance to next empty slot automatically
      const nextEmpty = gridCells.findIndex((c, idx) => idx < total && !c);
      if (nextEmpty >= 0) activeGridSlot = nextEmpty;
    }
    searchQ = '';
    searchResults = [];
    searchOpen = false;
    render();
  }

  async function importAniListIntoActiveTool() {
    if (!alUser.trim()) return;
    alLoading = true;
    render();
    try {
      const prof = await fetchAniListProfile(alUser, alType);
      const sorted = [...prof.items]
        .filter((x) => x.coverUrl)
        .sort((a, b) => (b.userScore || 0) - (a.userScore || 0) || (b.popularity || 0) - (a.popularity || 0));

      if (activeTab === 'tier') {
        tiers = { S: [], A: [], B: [], C: [], D: [] };
        dock = [];
        sorted.slice(0, 28).forEach((it) => {
          const obj = { id: `al_${it.anilistId}`, title: it.title, coverUrl: it.coverUrl, color: it.color };
          if (it.userScore >= 9) tiers.S.push(obj);
          else if (it.userScore >= 8) tiers.A.push(obj);
          else if (it.userScore >= 7) tiers.B.push(obj);
          else if (it.userScore >= 5.5) tiers.C.push(obj);
          else if (it.userScore > 0) tiers.D.push(obj);
          else dock.push(obj);
        });
        tierTitle = `${prof.name}'s ${alType === 'MANGA' ? 'Manga' : 'Anime'} Tier List`;
      } else if (activeTab === 'grid') {
        const total = gridSize * gridSize;
        gridCells = Array(16).fill(null);
        sorted.slice(0, total).forEach((it, idx) => {
          gridCells[idx] = { id: `al_${it.anilistId}`, title: it.title, coverUrl: it.coverUrl, color: it.color };
        });
        gridTitle = `${prof.name}'s ${gridSize}×${gridSize}`;
      }
      showToast(`${prof.name} (${sorted.length})`);
    } catch {
      showToast(st('tErrUser'));
    } finally {
      alLoading = false;
      render();
    }
  }

  async function startTournament() {
    tErr = '';
    let pool = [];
    if (tSource === 'anilist') {
      if (!tAlUser.trim()) { tErr = st('tErrUser'); render(); return; }
      tLoading = true;
      render();
      try {
        const prof = await fetchAniListProfile(tAlUser, 'ANIME');
        pool = prof.items
          .filter((x) => x.coverUrl)
          .sort((a, b) => (b.userScore || 0) - (a.userScore || 0) || (b.popularity || 0) - (a.popularity || 0))
          .slice(0, 32)
          .map((x) => ({ id: `al_${x.anilistId}`, title: x.title, year: x.year, coverUrl: x.coverUrl, color: x.color }));
      } catch {
        tErr = st('tErrUser');
        tLoading = false;
        render();
        return;
      }
      tLoading = false;
    } else {
      const cat = DAILY_CATALOG[tSource] || DAILY_CATALOG.anime;
      hydratePackCovers(tSource, () => {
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
      pool = cat.map((c) => ({ id: c.id, title: c.title, year: c.year, coverUrl: getCachedCover(c) || '', color: c.color }));
    }

    if (pool.length < tSize) {
      tErr = st('tErrUser');
      render();
      return;
    }

    // Shuffle and slice exact power-of-2 bracket
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    tBracket = {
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

    if (tBracket.roundItems.length === 4) {
      tBracket.semis.push(loser);
    }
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

  function renderSearchDropdownHtml() {
    return `
      <div class="studio-search-box">
        <form class="studio-search-form" id="studio-search-form">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input type="text" id="studio-search-input" autocomplete="off" value="${esc(searchQ)}" placeholder="${st('searchPh')}" />
          <button type="submit" class="btn btn-amber btn-sm" ${searching ? 'disabled' : ''}>${searching ? st('searching') : st('searchBtn')}</button>
        </form>
        <div class="studio-dropdown ${searchOpen && (searchResults.length || searching) ? 'open' : ''}">
          ${searchResults.map((it) => `
            <button type="button" class="studio-opt" data-st-add="${esc(it.id)}">
              <div class="studio-opt-thumb">${it.coverUrl ? `<img src="${it.coverUrl}" alt="" />` : ''}</div>
              <div style="min-width:0;">
                <div style="font-weight:700;font-size:0.86rem;color:#fff;">${esc(it.title)}</div>
                <div style="font-size:0.74rem;color:var(--text-muted);">${esc(it.format)} ${it.year ? `· ${it.year}` : ''}</div>
              </div>
            </button>
          `).join('')}
        </div>
      </div>
    `;
  }

  function renderTierTab() {
    const renderPoster = (it) => `
      <div class="tier-poster ${selectedItemId === it.id ? 'selected' : ''}" draggable="true" data-tier-item="${esc(it.id)}" title="${esc(it.title)}">
        ${it.coverUrl ? `<img src="${it.coverUrl}" alt="" />` : `<div style="width:100%;height:100%;background:${it.color};"></div>`}
        <div class="tier-poster-title">${esc(it.title)}</div>
        <button type="button" class="tier-poster-rm" data-tier-rm="${esc(it.id)}" aria-label="Remove">✕</button>
      </div>
    `;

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
        </form>
      </div>

      <div class="studio-toolbar" style="padding:12px 18px;">
        <div class="studio-tool-group">
          <input type="text" id="studio-tier-title" class="studio-input" style="width:240px;" value="${esc(tierTitle)}" placeholder="${st('titlePh')}" />
          <button type="button" class="btn btn-ghost btn-sm" data-st-preset="anime">${st('presetAnime')}</button>
          <button type="button" class="btn btn-ghost btn-sm" data-st-preset="manga">${st('presetManga')}</button>
        </div>
        <div class="studio-tool-group">
          <button type="button" class="btn btn-ghost btn-sm" data-st-tier-clear>${st('clearBtn')}</button>
          <button type="button" class="btn btn-amber-solid btn-sm" data-st-tier-export>${st('exportPng')}</button>
        </div>
      </div>

      <div class="tier-board">
        ${TIER_DEFS.map((t) => `
          <div class="tier-row" data-tier-drop="${t.id}">
            <div class="tier-label-col" style="background:${t.color};" data-tier-click="${t.id}">${t.label}</div>
            <div class="tier-items-zone" data-tier-click="${t.id}">
              ${(tiers[t.id] || []).map(renderPoster).join('')}
            </div>
          </div>
        `).join('')}
      </div>

      <div class="tier-dock" data-tier-drop="DOCK">
        <div class="tier-dock-head">
          <span>${st('dockTitle')}</span>
          <span>${dock.length}</span>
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
        </form>
      </div>

      <div class="studio-toolbar" style="padding:12px 18px;">
        <div class="studio-tool-group">
          <div class="daily-run-toggle">
            <button type="button" class="daily-run-btn ${gridSize === 3 ? 'active' : ''}" data-st-gsize="3">${st('grid3')}</button>
            <button type="button" class="daily-run-btn ${gridSize === 4 ? 'active' : ''}" data-st-gsize="4">${st('grid4')}</button>
          </div>
          <input type="text" id="studio-grid-title" class="studio-input" style="width:200px;" value="${esc(gridTitle)}" placeholder="${st('titlePh')}" />
          <button type="button" class="btn btn-ghost btn-sm" data-st-gtitles>${gridShowTitles ? '✓' : '✕'} ${st('showTitles')}</button>
        </div>
        <div class="studio-tool-group">
          <button type="button" class="btn btn-ghost btn-sm" data-st-grid-clear>${st('clearBtn')}</button>
          <button type="button" class="btn btn-amber-solid btn-sm" data-st-grid-export>${st('exportPng')}</button>
        </div>
      </div>

      <p style="text-align:center;font-size:0.86rem;color:var(--amber-300);margin-bottom:14px;">
        ${activeGridSlot >= 0 ? st('gridSlotHint', activeGridSlot) : st('gridClickHint')}
      </p>

      <div class="collage-shell">
        <div class="collage-grid size-${gridSize}">
          ${Array.from({ length: total }, (_, idx) => {
            const it = gridCells[idx];
            return `
              <div class="collage-cell ${it ? 'filled' : ''} ${activeGridSlot === idx ? 'active-slot' : ''}" data-st-gslot="${idx}">
                ${
                  it
                    ? `${it.coverUrl ? `<img src="${it.coverUrl}" alt="" />` : `<div style="width:100%;height:100%;background:${it.color};"></div>`}
                       ${gridShowTitles ? `<div class="collage-cell-caption">${esc(it.title)}</div>` : ''}
                       <button type="button" class="tier-poster-rm" style="opacity:1;" data-st-grm="${idx}" aria-label="Clear">✕</button>`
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
    if (!tBracket) {
      return `
        <div class="match-setup-shell">
          <h2 style="font-family:var(--font-display);font-size:1.5rem;font-weight:800;margin-bottom:18px;">${st('tSetupTitle')}</h2>

          <div class="match-step-group">
            <div class="match-size-pills" style="grid-template-columns:1fr 1fr;display:grid;">
              <button type="button" class="match-size-btn ${tSize === 8 ? 'active' : ''}" data-t-size="8">${st('tSize8')}</button>
              <button type="button" class="match-size-btn ${tSize === 16 ? 'active' : ''}" data-t-size="16">${st('tSize16')}</button>
            </div>
          </div>

          <div class="match-step-group">
            <div class="match-chips-row">
              <button type="button" class="match-chip ${tSource === 'anime' ? 'active' : ''}" data-t-src="anime">⛩️ ${st('tSrcAnime')}</button>
              <button type="button" class="match-chip ${tSource === 'manga' ? 'active' : ''}" data-t-src="manga">📖 ${st('tSrcManga')}</button>
              <button type="button" class="match-chip ${tSource === 'screen' ? 'active' : ''}" data-t-src="screen">🎬 ${st('tSrcScreen')}</button>
              <button type="button" class="match-chip ${tSource === 'anilist' ? 'active' : ''}" data-t-src="anilist">🎯 ${st('tSrcAnilist')}</button>
            </div>
          </div>

          ${tSource === 'anilist' ? `
            <div class="match-step-group" style="max-width:360px;">
              <input type="text" id="t-al-input" class="match-input" value="${esc(tAlUser)}" placeholder="${st('alPh')}" />
            </div>
          ` : ''}

          ${tErr ? `<div class="aff-err" style="margin-bottom:14px;">${esc(tErr)}</div>` : ''}

          <button type="button" class="btn btn-amber-solid btn-lg" data-t-start ${tLoading ? 'disabled' : ''}>
            ${tLoading ? st('alLoading') : st('tStart')}
          </button>
        </div>
      `;
    }

    if (tBracket.champion) {
      const ch = tBracket.champion;
      return `
        <div class="tourney-podium">
          <span class="kicker"><span class="kicker-dot"></span>${st('tChampKicker')}</span>
          <div class="tourney-champ-poster" style="background:${ch.color}">
            ${ch.coverUrl ? `<img src="${ch.coverUrl}" alt="" />` : ''}
          </div>
          <h2 style="font-family:var(--font-display);font-size:2rem;font-weight:800;color:var(--amber-300);">🏆 ${esc(ch.title)}</h2>
          ${tBracket.runnerUp ? `<p style="margin-top:10px;color:var(--text-primary);font-size:0.96rem;"><strong>${st('tFinalist')}</strong> ${esc(tBracket.runnerUp.title)}</p>` : ''}
          ${tBracket.semis.length ? `<p style="margin-top:6px;color:var(--text-secondary);font-size:0.88rem;"><strong>${st('tSemis')}</strong> ${tBracket.semis.map((x) => esc(x.title)).join(' · ')}</p>` : ''}
          <div style="margin-top:24px;display:flex;flex-wrap:wrap;justify-content:center;gap:10px;">
            <button type="button" class="btn btn-amber-solid" data-t-copy>${st('tCopyPodium')}</button>
            <button type="button" class="btn btn-surface" data-t-reset>${st('tReplay')}</button>
          </div>
        </div>
      `;
    }

    const left = tBracket.roundItems[tBracket.matchIdx * 2];
    const right = tBracket.roundItems[tBracket.matchIdx * 2 + 1];
    const rLen = tBracket.roundItems.length;
    const roundName = rLen === 16 ? st('tRound16') : rLen === 8 ? st('tRound8') : rLen === 4 ? st('tRound4') : st('tRound2');

    return `
      <div class="tourney-arena">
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
            <div class="tourney-card-bg" style="${left.coverUrl ? `background-image:url('${left.coverUrl}')` : `background:${left.color}`}"></div>
            <div class="tourney-card-scrim"></div>
            <div class="tourney-card-body">
              <div class="tourney-card-title">${esc(left.title)}</div>
              ${left.year ? `<div style="margin-top:6px;font-size:0.84rem;color:var(--amber-300);font-family:var(--font-mono);">${left.year}</div>` : ''}
            </div>
          </button>

          <div class="tourney-vs-badge">VS</div>

          <button type="button" class="tourney-card" data-t-pick="1">
            <div class="tourney-card-bg" style="${right.coverUrl ? `background-image:url('${right.coverUrl}')` : `background:${right.color}`}"></div>
            <div class="tourney-card-scrim"></div>
            <div class="tourney-card-body">
              <div class="tourney-card-title">${esc(right.title)}</div>
              ${right.year ? `<div style="margin-top:6px;font-size:0.84rem;color:var(--amber-300);font-family:var(--font-mono);">${right.year}</div>` : ''}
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
            <button type="button" class="btn btn-surface btn-sm" data-route="home">${st('backHome')}</button>
          </div>

          <div class="studio-tabs" role="tablist">
            <button type="button" class="studio-tab-btn ${activeTab === 'tier' ? 'active' : ''}" data-st-tab="tier">${st('tabTier')}</button>
            <button type="button" class="studio-tab-btn ${activeTab === 'grid' ? 'active' : ''}" data-st-tab="grid">${st('tabGrid')}</button>
            <button type="button" class="studio-tab-btn ${activeTab === 'tourney' ? 'active' : ''}" data-st-tab="tourney">${st('tabTourney')}</button>
          </div>

          ${activeTab === 'tier' ? renderTierTab() : activeTab === 'grid' ? renderGridTab() : renderTourneyTab()}
        </div>
      </section>
    `;

    // Bind live search input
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
            try {
              const res = await searchStudioMedia(searchQ.trim());
              searchResults = res;
            } finally {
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
    root.querySelector('#t-al-input')?.addEventListener('input', (e) => { tAlUser = e.target.value; });

    // HTML5 Drag & Drop for Tier List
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

    if (activeId && ['studio-search-input', 'studio-al-input', 'studio-tier-title', 'studio-grid-title', 't-al-input'].includes(activeId)) {
      const el = root.querySelector(`#${activeId}`);
      if (el) {
        el.focus();
        if (selStart !== null && selEnd !== null) {
          try { el.setSelectionRange(selStart, selEnd); } catch {}
        }
      }
    }
  }

  if (root) {
    root.addEventListener('click', (e) => {
      const tabBtn = e.target.closest('[data-st-tab]');
      if (tabBtn) { activeTab = tabBtn.getAttribute('data-st-tab'); searchOpen = false; render(); return; }

      const addBtn = e.target.closest('[data-st-add]');
      if (addBtn) {
        const it = searchResults.find((x) => x.id === addBtn.getAttribute('data-st-add'));
        if (it) addStudioItem(it);
        return;
      }

      const alTypeBtn = e.target.closest('[data-st-altype]');
      if (alTypeBtn) { alType = alTypeBtn.getAttribute('data-st-altype'); render(); return; }

      const presetBtn = e.target.closest('[data-st-preset]');
      if (presetBtn) { seedStarterPack(presetBtn.getAttribute('data-st-preset')); return; }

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
        tiers = { S: [], A: [], B: [], C: [], D: [] };
        dock = [];
        selectedItemId = null;
        render();
        return;
      }

      if (e.target.closest('[data-st-tier-export]')) {
        exportTierListPng(tierTitle, tiers).then(() => showToast(st('pngDone')));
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
      const tSizeBtn = e.target.closest('[data-t-size]');
      if (tSizeBtn) { tSize = Number(tSizeBtn.getAttribute('data-t-size')) || 16; render(); return; }

      const tSrcBtn = e.target.closest('[data-t-src]');
      if (tSrcBtn) { tSource = tSrcBtn.getAttribute('data-t-src'); tErr = ''; render(); return; }

      if (e.target.closest('[data-t-start]')) { startTournament(); return; }

      const tPick = e.target.closest('[data-t-pick]');
      if (tPick) { pickTourneyWinner(Number(tPick.getAttribute('data-t-pick'))); return; }

      if (e.target.closest('[data-t-reset]')) { tBracket = null; render(); return; }

      if (e.target.closest('[data-t-copy]') && tBracket?.champion) {
        const lines = [
          `🏆 Kuvio Tournament Podium`,
          `🥇 ${tBracket.champion.title}`,
          tBracket.runnerUp ? `🥈 ${tBracket.runnerUp.title}` : '',
          tBracket.semis.length ? `🥉 ${tBracket.semis.map((x) => x.title).join(' · ')}` : '',
          'https://yanimakai.github.io/kuvio/#/studio'
        ].filter(Boolean);
        navigator.clipboard?.writeText(lines.join('\n')).then(() => showToast(st('tCopied'))).catch(() => showToast(st('tCopied')));
      }
    });
  }

  return {
    mount() {
      if (!dock.length && !Object.values(tiers).some((a) => a.length)) {
        seedStarterPack('anime');
      } else {
        render();
      }
    },
    rerender() {
      if (root?.classList.contains('active')) render();
    }
  };
}
