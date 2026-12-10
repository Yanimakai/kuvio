import { getAllBookmarks } from '../shared/storage.js';
import { sanitizeUrl } from '../shared/sanitizer.js';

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

const CATEGORY_LABELS = {
  manga: 'Manga',
  manhwa: 'Manhwa',
  manhua: 'Manhua',
  other: 'Autre',
};

const boardEl = document.getElementById('tierlist-board');
const subtitleEl = document.getElementById('tl-subtitle');
const statusEl = document.getElementById('tl-status');
const toggleScores = document.getElementById('toggle-scores');
const toggleEmpty = document.getElementById('toggle-empty');
const btnDownload = document.getElementById('btn-download');
const btnCopy = document.getElementById('btn-copy');
const btnShare = document.getElementById('btn-share');

let computedTiers = [];
let activeCategories = [];
let totalRatedCount = 0;

function showStatus(text, isError = false) {
  statusEl.textContent = text;
  statusEl.classList.toggle('error', isError);
  statusEl.classList.remove('hidden');
  setTimeout(() => statusEl.classList.add('hidden'), 4000);
}

function formatScore(val) {
  return String(val).replace('.', ',');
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
  const [{ tierlist_config_v1: savedConfig }, bookmarksDict] = await Promise.all([
    chrome.storage.local.get('tierlist_config_v1'),
    getAllBookmarks(),
  ]);

  const categories =
    Array.isArray(savedConfig?.categories) && savedConfig.categories.length > 0
      ? savedConfig.categories
      : ['manga', 'manhwa', 'manhua'];

  const tiers =
    Array.isArray(savedConfig?.tiers) && savedConfig.tiers.length > 0
      ? [...savedConfig.tiers].sort((a, b) => b.min - a.min)
      : DEFAULT_TIERS.map((t) => ({ ...t }));

  activeCategories = categories;

  // Filtre : uniquement les catégories choisies + œuvres ayant une note
  const rated = Object.values(bookmarksDict).filter(
    (bm) =>
      categories.includes(bm.type) &&
      bm.rating !== null &&
      bm.rating !== undefined &&
      Number.isFinite(Number(bm.rating))
  );

  totalRatedCount = rated.length;

  // Répartition dans les tiers (du plus haut au plus bas)
  computedTiers = tiers.map((tier, index) => ({
    ...tier,
    rangeLabel: getTierRangeLabel(tiers, index),
    items: [],
  }));

  for (const bm of rated) {
    const score = Number(bm.rating);
    const targetTier = computedTiers.find((t) => score >= t.min);
    if (targetTier) {
      targetTier.items.push(bm);
    }
  }

  // Tri décroissant à l'intérieur de chaque rangée (mieux noté à gauche → moins bien noté à droite)
  for (const tier of computedTiers) {
    tier.items.sort(
      (a, b) =>
        Number(b.rating) - Number(a.rating) ||
        (a.title || '').localeCompare(b.title || '', 'fr', { sensitivity: 'base' })
    );
  }

  const catText = categories.map((c) => CATEGORY_LABELS[c] || c).join(' · ');
  subtitleEl.textContent = `${totalRatedCount} œuvre${totalRatedCount > 1 ? 's' : ''} notée${totalRatedCount > 1 ? 's' : ''} · ${catText}`;

  renderBoard();
}

function getVisibleTiers() {
  return toggleEmpty.checked
    ? computedTiers
    : computedTiers.filter((t) => t.items.length > 0);
}

function renderBoard() {
  boardEl.replaceChildren();

  if (totalRatedCount === 0) {
    const empty = document.createElement('div');
    empty.className = 'tl-empty-state';
    empty.textContent =
      "Aucune œuvre notée dans les catégories sélectionnées. Ajoute des notes sur 10 depuis l'extension puis régénère ta Tier List !";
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
      card.title = `${bm.title} — ${formatScore(bm.rating)} / 10`;
      card.addEventListener('click', () => {
        const safeUrl = sanitizeUrl(bm.url);
        if (safeUrl) chrome.tabs.create({ url: safeUrl });
      });

      const safeCover = sanitizeUrl(bm.coverUrl);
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

// --- Rendu haute résolution sur Canvas (pour PNG / Copie / Partage) ---
function loadImageForCanvas(url) {
  return new Promise((resolve) => {
    const safeUrl = sanitizeUrl(url);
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

  const boardWidth = 1160;
  const labelWidth = 120;
  const pad = 12;
  const gap = 10;
  const cardW = 92;
  const cardH = 128;
  const headerH = 56;
  const footerH = 28;
  const cols = Math.floor((boardWidth - labelWidth - pad * 2 + gap) / (cardW + gap));

  // Précharge toutes les images en parallèle
  const allItems = visibleTiers.flatMap((t) => t.items);
  const imageMap = new Map();
  await Promise.all(
    allItems.map(async (bm) => {
      if (bm.coverUrl && !imageMap.has(bm.coverUrl)) {
        imageMap.set(bm.coverUrl, await loadImageForCanvas(bm.coverUrl));
      }
    })
  );

  // Calcule la hauteur de chaque rangée
  const rowHeights = visibleTiers.map((tier) => {
    const rowsNeeded = Math.max(1, Math.ceil(tier.items.length / cols));
    return rowsNeeded * cardH + (rowsNeeded - 1) * gap + pad * 2;
  });

  const totalHeight = headerH + rowHeights.reduce((sum, h) => sum + h, 0) + footerH;

  const canvas = document.createElement('canvas');
  canvas.width = boardWidth;
  canvas.height = totalHeight;
  const ctx = canvas.getContext('2d');

  // Fond global
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, boardWidth, totalHeight);

  // Bandeau titre
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, boardWidth, headerH);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 22px "Segoe UI", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('Ma Tier List — Manga Tracker', 20, headerH / 2);

  const catText = activeCategories.map((c) => CATEGORY_LABELS[c] || c).join(' · ');
  ctx.fillStyle = '#94a3b8';
  ctx.font = '14px "Segoe UI", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(catText, boardWidth - 20, headerH / 2);
  ctx.textAlign = 'left';

  let y = headerH;

  visibleTiers.forEach((tier, tierIdx) => {
    const rowH = rowHeights[tierIdx];

    // Fond de la rangée
    ctx.fillStyle = '#1a2234';
    ctx.fillRect(labelWidth, y, boardWidth - labelWidth, rowH);

    // Case couleur du tier
    ctx.fillStyle = tier.color;
    ctx.fillRect(0, y, labelWidth, rowH);

    // Nom du tier
    ctx.fillStyle = '#0f172a';
    ctx.font = '800 24px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tier.name, labelWidth / 2, y + rowH / 2, labelWidth - 12);
    ctx.textAlign = 'left';

    // Cartes des œuvres
    tier.items.forEach((bm, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = labelWidth + pad + col * (cardW + gap);
      const cy = y + pad + row * (cardH + gap);

      const img = bm.coverUrl ? imageMap.get(bm.coverUrl) : null;
      if (img) {
        // Recadrage "object-fit: cover"
        const scale = Math.max(cardW / img.width, cardH / img.height);
        const sw = cardW / scale;
        const sh = cardH / scale;
        const sx = (img.width - sw) / 2;
        const sy = (img.height - sh) / 2;
        ctx.drawImage(img, sx, sy, sw, sh, x, cy, cardW, cardH);
      } else {
        ctx.fillStyle = '#334155';
        ctx.fillRect(x, cy, cardW, cardH);
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 11px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText((bm.title || '').slice(0, 12), x + cardW / 2, cy + cardH / 2, cardW - 8);
        ctx.textAlign = 'left';
      }

      // Bandeau titre en bas
      ctx.fillStyle = 'rgba(0, 0, 0, 0.78)';
      ctx.fillRect(x, cy + cardH - 20, cardW, 20);
      ctx.fillStyle = '#ffffff';
      ctx.font = '600 10px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText((bm.title || '').slice(0, 15), x + cardW / 2, cy + cardH - 10, cardW - 6);
      ctx.textAlign = 'left';

      // Badge note en haut à droite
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

    // Bordures
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(boardWidth, y);
    ctx.stroke();

    y += rowH;
  });

// Filigrane discret en bas à droite
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, y, boardWidth, footerH);
  ctx.fillStyle = '#64748b';
  ctx.font = '600 11px "Segoe UI", sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText('Créé avec Manga Tracker', boardWidth - 16, y + footerH / 2);
  ctx.textAlign = 'left';

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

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
    a.download = `tierlist-manga-${new Date().toISOString().slice(0, 10)}.png`;
    a.click();
    URL.revokeObjectURL(url);
    showStatus('Image PNG téléchargée !');
  } catch {
    showStatus('Impossible de générer le PNG.', true);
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
    showStatus('Image copiée ! Tu peux faire Ctrl + V dans WhatsApp, Discord ou Gmail.');
  } catch {
    showStatus('Copie bloquée par le navigateur — utilise "Télécharger PNG".', true);
  } finally {
    btnCopy.disabled = false;
  }
});

btnShare.addEventListener('click', async () => {
  if (totalRatedCount === 0) return;
  btnShare.disabled = true;
  try {
    const blob = await generateTierlistBlob();
    const file = new File([blob], 'ma-tierlist-manga.png', { type: 'image/png' });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        title: 'Ma Tier List Manga',
        text: 'Voici ma Tier List générée avec Manga Tracker !',
        files: [file],
      });
    } else {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      showStatus('Partage natif non supporté ici : image copiée dans ton presse-papiers (Ctrl + V) !');
    }
  } catch (err) {
    if (err?.name !== 'AbortError') {
      showStatus('Partage annulé ou indisponible.', true);
    }
  } finally {
    btnShare.disabled = false;
  }
});

init();