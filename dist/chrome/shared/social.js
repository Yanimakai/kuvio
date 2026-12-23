import { normalizeTitleKey, sanitizeCoverUrl, sanitizeText } from './sanitizer.js';

const TYPE_TO_CODE = {
  manga: 'm',
  manhwa: 'w',
  manhua: 'u',
  anime: 'a',
  series: 's',
  movie: 'f',
  book: 'b',
  ln: 'l',
  youtube: 'y',
  other: 'o',
};

const CODE_TO_TYPE = Object.fromEntries(
  Object.entries(TYPE_TO_CODE).map(([k, v]) => [v, k])
);

const PROFILE_PREFIX_V1 = 'MT1-';
const PROFILE_PREFIX_V2 = 'MT2-';
const MAX_PROFILE_ITEMS = 1000;

function bytesToBase64Url(bytes) {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(b64url) {
  const padded = b64url.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64url.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function utf8ToBase64Url(str) {
  return bytesToBase64Url(new TextEncoder().encode(str));
}

function base64UrlToUtf8(b64url) {
  return new TextDecoder().decode(base64UrlToBytes(b64url));
}

async function compressUtf8(str) {
  const stream = new Blob([str]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function decompressUtf8(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return await new Response(stream).text();
}

/**
 * Construit un snapshot propre du profil local (zéro note communautaire).
 */
export function buildLocalProfileSnapshot({
  pseudo,
  bookmarks,
  genres = [],
  streak = 0,
  watchHours = 0,
}) {
  const cleanName = sanitizeText(pseudo || '', 28) || 'Reader';
  let totalChapters = 0;
  let totalEpisodes = 0;

  for (const bm of bookmarks) {
    const num = Number(bm.chapter) || 0;
    if (bm.type === 'anime' || bm.type === 'series') totalEpisodes += num;
    else if (bm.type === 'movie' || bm.type === 'youtube') totalEpisodes += num > 0 ? num : 0;
    else totalChapters += num;
  }

  // Inclut toute la bibliothèque (jusqu'à 1000 œuvres) triée par note puis progression
  const sorted = [...bookmarks]
    .filter((bm) => bm?.title)
    .sort((a, b) => {
      const aR = a.rating !== null && a.rating !== undefined ? Number(a.rating) : -1;
      const bR = b.rating !== null && b.rating !== undefined ? Number(b.rating) : -1;
      if (bR !== aR) return bR - aR;
      return (Number(b.chapter) || 0) - (Number(a.chapter) || 0);
    })
    .slice(0, MAX_PROFILE_ITEMS);

  const items = sorted.map((bm) => ({
    title: sanitizeText(bm.title, 70),
    type: bm.type || 'other',
    rating: bm.rating !== null && bm.rating !== undefined ? Number(bm.rating) : null,
    chapter: Math.round((Number(bm.chapter) || 0) * 10) / 10,
  }));

  return {
    name: cleanName,
    stats: {
      works: bookmarks.length,
      chapters: Math.round(totalChapters),
      episodes: Math.round(totalEpisodes),
      watchHours: Math.round(watchHours),
      streak: Math.max(0, Math.floor(Number(streak) || 0)),
    },
    genres: Array.isArray(genres) ? genres.slice(0, 6).map((g) => sanitizeText(g, 24)).filter(Boolean) : [],
    items,
  };
}

/**
 * Encode le profil en code compact compressé partageable (MT2-... ou MT1-... en repli).
 */
export async function encodeProfileCode(snapshot) {
  const compact = {
    v: 1,
    n: snapshot.name,
    s: [
      snapshot.stats.works,
      snapshot.stats.chapters,
      snapshot.stats.episodes,
      snapshot.stats.watchHours,
      snapshot.stats.streak,
    ],
    g: snapshot.genres,
    l: snapshot.items.map((it) => [
      it.title,
      TYPE_TO_CODE[it.type] || 'o',
      it.rating !== null ? Math.round(it.rating * 10) : null,
      it.chapter,
    ]),
  };
  const jsonStr = JSON.stringify(compact);
  if (typeof CompressionStream !== 'undefined') {
    try {
      const compressed = await compressUtf8(jsonStr);
      return `${PROFILE_PREFIX_V2}${bytesToBase64Url(compressed)}`;
    } catch {
      // Repli MT1 non compressé
    }
  }
  return `${PROFILE_PREFIX_V1}${utf8ToBase64Url(jsonStr)}`;
}

/**
 * Décode et valide un code profil MT2-... ou MT1-... partagé par un ami.
 */
export async function decodeProfileCode(rawCode) {
  const trimmed = String(rawCode || '').trim();
  let isCompressed = false;
  let idx = trimmed.indexOf(PROFILE_PREFIX_V2);
  if (idx !== -1) {
    isCompressed = true;
  } else {
    idx = trimmed.indexOf(PROFILE_PREFIX_V1);
  }
  if (idx === -1) throw new Error('INVALID_CODE');

  const prefixLen = isCompressed ? PROFILE_PREFIX_V2.length : PROFILE_PREFIX_V1.length;
  const token = trimmed.slice(idx + prefixLen).split(/\s+/)[0];
  if (!token || token.length < 10 || token.length > 250000) {
    throw new Error('INVALID_CODE');
  }

  let parsed;
  try {
    const jsonText = isCompressed
      ? await decompressUtf8(base64UrlToBytes(token))
      : base64UrlToUtf8(token);
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('INVALID_CODE');
  }

  if (!parsed || parsed.v !== 1 || !Array.isArray(parsed.l)) {
    throw new Error('INVALID_CODE');
  }

  const s = Array.isArray(parsed.s) ? parsed.s : [];
  const items = [];
  for (const row of parsed.l.slice(0, MAX_PROFILE_ITEMS)) {
    if (!Array.isArray(row) || !row[0]) continue;
    const title = sanitizeText(String(row[0]), 80);
    if (!title) continue;
    const type = CODE_TO_TYPE[row[1]] || 'other';
    const rawR = row[2];
    const rating = rawR !== null && rawR !== undefined && Number.isFinite(Number(rawR))
      ? Math.max(0, Math.min(10, Number(rawR) / 10))
      : null;
    const chapter = Number.isFinite(Number(row[3])) ? Math.max(0, Number(row[3])) : 0;
    items.push({ title, type, rating, chapter });
  }

  return {
    name: sanitizeText(String(parsed.n || ''), 28) || 'Friend',
    stats: {
      works: Math.max(0, Math.floor(Number(s[0]) || items.length)),
      chapters: Math.max(0, Math.floor(Number(s[1]) || 0)),
      episodes: Math.max(0, Math.floor(Number(s[2]) || 0)),
      watchHours: Math.max(0, Math.floor(Number(s[3]) || 0)),
      streak: Math.max(0, Math.floor(Number(s[4]) || 0)),
    },
    genres: Array.isArray(parsed.g)
      ? parsed.g.slice(0, 8).map((g) => sanitizeText(String(g), 24)).filter(Boolean)
      : [],
    items,
  };
}

/**
 * Calcule le score d'affinité personnel (0-99 %) entre deux profils, les œuvres en commun
 * et les pépites de l'ami que tu n'as pas encore vues.
 */
export function computeAffinity(myProfile, friendProfile) {
  const myByTypedKey = new Map();
  const myByTitleKey = new Map();
  for (const it of myProfile.items || []) {
    const titleKey = normalizeTitleKey(it.title);
    if (!titleKey) continue;
    const typedKey = `${it.type || 'other'}::${titleKey}`;
    if (!myByTypedKey.has(typedKey)) myByTypedKey.set(typedKey, it);
    if (!myByTitleKey.has(titleKey)) myByTitleKey.set(titleKey, it);
  }

  const sharedWorks = [];
  const friendGems = [];
  let coRatedCount = 0;
  let agreementSum = 0;

  for (const fr of friendProfile.items || []) {
    const titleKey = normalizeTitleKey(fr.title);
    if (!titleKey) continue;
    const typedKey = `${fr.type || 'other'}::${titleKey}`;

    const mine = myByTypedKey.get(typedKey) || myByTitleKey.get(titleKey);
    if (mine) {
      const bothRated = mine.rating !== null && fr.rating !== null;
      let agreement = null;
      if (bothRated) {
        const diff = Math.abs(mine.rating - fr.rating);
        agreement = Math.max(0, 1 - diff / 8); // 0 diff -> 1.0, 8+ diff -> 0.0
        coRatedCount++;
        agreementSum += agreement;
      }
      sharedWorks.push({
        title: mine.title || fr.title,
        type: mine.type || fr.type,
        myRating: mine.rating,
        friendRating: fr.rating,
        agreement,
      });
    } else if (fr.rating === null || fr.rating >= 7.5) {
      friendGems.push(fr);
    }
  }

  sharedWorks.sort((a, b) => {
    const scoreA = (a.myRating ?? 5) + (a.friendRating ?? 5);
    const scoreB = (b.myRating ?? 5) + (b.friendRating ?? 5);
    return scoreB - scoreA;
  });

  friendGems.sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1) || b.chapter - a.chapter);

  // Genres en commun
  const myGenres = new Set((myProfile.genres || []).map((g) => g.toLowerCase()));
  const sharedGenres = (friendProfile.genres || []).filter((g) => myGenres.has(g.toLowerCase()));

  const minLib = Math.max(1, Math.min(myProfile.items.length || 1, friendProfile.items.length || 1));
  const maxLib = Math.max(1, myProfile.items.length || 1, friendProfile.items.length || 1);
  const overlapRatio = Math.min(1, sharedWorks.length / Math.min(25, minLib));
  const genreRatio =
    myProfile.genres.length > 0 && friendProfile.genres.length > 0
      ? sharedGenres.length / Math.min(myProfile.genres.length, friendProfile.genres.length)
      : null;

  const isExactMirror =
    sharedWorks.length > 0 &&
    sharedWorks.length === myProfile.items.length &&
    sharedWorks.length === friendProfile.items.length &&
    (coRatedCount === 0 || Math.abs(agreementSum / coRatedCount - 1) < 0.0001) &&
    (genreRatio === null || genreRatio >= 0.99);

  let score;
  if (isExactMirror) {
    score = 100;
  } else if (sharedWorks.length === 0 && sharedGenres.length === 0) {
    score = 18;
  } else {
    const ratingPart = coRatedCount > 0 ? agreementSum / coRatedCount : 0.72;
    const overlapPart = Math.pow(overlapRatio, 0.65);
    const genrePart = genreRatio !== null ? genreRatio : overlapPart;

    const weighted =
      coRatedCount > 0
        ? ratingPart * 0.52 + overlapPart * 0.30 + genrePart * 0.18
        : overlapPart * 0.58 + genrePart * 0.42;

    score = Math.max(15, Math.min(100, Math.round(22 + weighted * 78)));
    // Réserve 100 % strictement aux goûts quasiment identiques (évite un 100 % sur un seul titre partagé)
    if (score === 100 && sharedWorks.length / maxLib < 0.95) {
      score = 99;
    }
  }

  let tier = 'different';
  if (score >= 85) tier = 'soulmates';
  else if (score >= 70) tier = 'synergy';
  else if (score >= 50) tier = 'complementary';

  return {
    score,
    tier,
    sharedCount: sharedWorks.length,
    coRatedCount,
    sharedWorks: sharedWorks.slice(0, 12),
    friendGems: friendGems.slice(0, 6),
    sharedGenres,
  };
}

// ==========================================================================
// Générateurs de Cartes PNG Studio (Obsidian Ink & Burnished Amber)
// ==========================================================================

async function loadImageSafeForCanvas(rawUrl) {
  const safe = sanitizeCoverUrl(rawUrl);
  if (!safe) return null;

  try {
    if (safe.startsWith('data:')) {
      return await new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = safe;
      });
    }
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timeoutId = controller ? setTimeout(() => controller.abort(), 8000) : null;
    let resp;
    try {
      resp = await fetch(safe, controller ? { signal: controller.signal } : undefined);
    } finally {
      if (timeoutId !== null) clearTimeout(timeoutId);
    }
    if (!resp.ok) return null;
    const blob = await resp.blob();
    const objUrl = URL.createObjectURL(blob);
    try {
      return await new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = objUrl;
      });
    } finally {
      URL.revokeObjectURL(objUrl);
    }
  } catch {
    return null;
  }
}

function drawStudioBackdrop(ctx, W, H) {
  ctx.fillStyle = '#0b0c10';
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W - 60, 20, 10, W - 60, 20, 340);
  glow.addColorStop(0, 'rgba(245, 184, 65, 0.16)');
  glow.addColorStop(1, 'rgba(245, 184, 65, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(0.75, 0.75, W - 1.5, H - 1.5);
}

function drawGoldBookmarkMark(ctx, x, y, w = 16, h = 21) {
  ctx.fillStyle = '#f5b841';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 3.5);
  ctx.fill();
  ctx.fillStyle = '#0b0c10';
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x + w / 2, y + h - 6);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.fill();
}

function wrapTextLines(ctx, text, maxWidth, maxLines) {
  const words = String(text || '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width <= maxWidth) {
      line = test;
    } else {
      if (line) lines.push(line);
      line = w;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  if (lines.length === maxLines && words.length > 0) {
    let last = lines[maxLines - 1];
    while (ctx.measureText(`${last}…`).width > maxWidth && last.length > 3) {
      last = last.slice(0, -1);
    }
    if (lines.join(' ').length < String(text || '').trim().length) {
      lines[maxLines - 1] = `${last.replace(/[.,;:\s]+$/, '')}…`;
    }
  }
  return lines;
}

function drawVectorStars(ctx, x, y, ratingOutOf10, size = 15, gap = 4) {
  const filledCount = Math.round(((Number(ratingOutOf10) || 0) / 10) * 5 * 2) / 2;
  for (let i = 0; i < 5; i++) {
    const cx = x + i * (size + gap) + size / 2;
    const cy = y + size / 2;
    const isFull = i + 1 <= filledCount;
    const isHalf = !isFull && i + 0.5 <= filledCount;

    ctx.fillStyle = isFull || isHalf ? '#fbbf24' : '#2e3342';
    ctx.beginPath();
    for (let p = 0; p < 10; p++) {
      const r = p % 2 === 0 ? size / 2 : size / 4.4;
      const angle = (Math.PI / 5) * p - Math.PI / 2;
      const px = cx + r * Math.cos(angle);
      const py = cy + r * Math.sin(angle);
      if (p === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }
}

/**
 * 1. Carte de Recommandation PNG Studio pour une œuvre précise.
 */
export async function generateRecommendationCardBlob(
  bm,
  { pseudo, categoryLabel, statusLabel, progressLabel, ratingText, fallbackQuote, recommendedByText, watermark }
) {
  const W = 640;
  const H = 370;
  const pad = 28;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  drawStudioBackdrop(ctx, W, H);

  // Poster à gauche (168 × 252)
  const coverX = pad;
  const coverY = 34;
  const coverW = 168;
  const coverH = 252;
  const img = await loadImageSafeForCanvas(bm.coverUrl);

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(coverX, coverY, coverW, coverH, 12);
  ctx.clip();
  if (img) {
    const scale = Math.max(coverW / img.width, coverH / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    ctx.drawImage(img, coverX + (coverW - dw) / 2, coverY + (coverH - dh) / 2, dw, dh);
  } else {
    const grad = ctx.createLinearGradient(coverX, coverY, coverX + coverW, coverY + coverH);
    grad.addColorStop(0, '#1b1e27');
    grad.addColorStop(1, '#12141c');
    ctx.fillStyle = grad;
    ctx.fillRect(coverX, coverY, coverW, coverH);
    ctx.fillStyle = '#f5b841';
    ctx.font = 'bold 54px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText((bm.title || '?').slice(0, 2).toUpperCase(), coverX + coverW / 2, coverY + coverH / 2);
    ctx.textAlign = 'left';
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(245, 184, 65, 0.32)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(coverX, coverY, coverW, coverH, 12);
  ctx.stroke();

  // Colonne éditoriale à droite
  const rx = coverX + coverW + 24;
  const rw = W - rx - pad;
  let y = 34;

  // Badges catégorie + progression
  ctx.font = '700 10.5px "Segoe UI", sans-serif';
  const catText = String(categoryLabel || '').toUpperCase();
  const catW = ctx.measureText(catText).width + 18;
  ctx.fillStyle = 'rgba(245, 166, 35, 0.16)';
  ctx.strokeStyle = 'rgba(245, 166, 35, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(rx, y, catW, 22, 11);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fcd34d';
  ctx.textBaseline = 'middle';
  ctx.fillText(catText, rx + 9, y + 11.5);

  const subPillText = [statusLabel, progressLabel].filter(Boolean).join(' · ');
  if (subPillText) {
    const subX = rx + catW + 8;
    const subW = Math.min(rw - catW - 8, ctx.measureText(subPillText).width + 18);
    ctx.fillStyle = '#1b1e27';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.beginPath();
    ctx.roundRect(subX, y, subW, 22, 11);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#a8adb9';
    ctx.fillText(subPillText, subX + 9, y + 11.5);
  }

  y += 34;

  // Titre (max 2 lignes)
  ctx.fillStyle = '#f4f4f6';
  ctx.font = 'bold 23px "Segoe UI", sans-serif';
  ctx.textBaseline = 'top';
  const titleLines = wrapTextLines(ctx, bm.title || '', rw, 2);
  for (const line of titleLines) {
    ctx.fillText(line, rx, y);
    y += 28;
  }

  y += 6;

  // Note personnelle + étoiles vectorielles
  if (bm.rating !== null && bm.rating !== undefined) {
    drawVectorStars(ctx, rx, y + 2, bm.rating, 16, 4);
    ctx.fillStyle = '#fcd34d';
    ctx.font = 'bold 17px "Segoe UI", sans-serif';
    ctx.textBaseline = 'top';
    ctx.fillText(`${ratingText} / 10`, rx + 108, y + 1);
    y += 32;
  } else {
    y += 6;
  }

  // Encadré citation / avis personnel
  const quoteH = Math.max(82, coverY + coverH - y);
  ctx.fillStyle = '#14161d';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(rx, y, rw, quoteH, 10);
  ctx.fill();
  ctx.stroke();

  // Liseré ambre vertical gauche
  ctx.fillStyle = '#f5b841';
  ctx.beginPath();
  ctx.roundRect(rx, y + 10, 3, quoteH - 20, 2);
  ctx.fill();

  const rawQuote = (bm.review || '').trim();
  ctx.fillStyle = rawQuote ? '#e5e7eb' : '#8b93a7';
  ctx.font = rawQuote ? 'italic 13px "Segoe UI", sans-serif' : '600 13px "Segoe UI", sans-serif';
  ctx.textBaseline = 'top';
  const quoteText = rawQuote ? `« ${rawQuote} »` : fallbackQuote;
  const maxLines = Math.max(2, Math.floor((quoteH - 22) / 20));
  const qLines = wrapTextLines(ctx, quoteText, rw - 28, maxLines);
  qLines.forEach((line, idx) => {
    ctx.fillText(line, rx + 15, y + 13 + idx * 20);
  });

  // Pied de carte (Marque + Recommandé par)
  const footY = H - 46;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
  ctx.beginPath();
  ctx.moveTo(pad, footY - 12);
  ctx.lineTo(W - pad, footY - 12);
  ctx.stroke();

  drawGoldBookmarkMark(ctx, pad, footY - 1, 14, 18);
  ctx.fillStyle = '#a8adb9';
  ctx.font = '600 12px "Segoe UI", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(recommendedByText.replace('{name}', pseudo || 'Reader'), pad + 22, footY + 8);

  ctx.fillStyle = '#6f7585';
  ctx.font = '600 11px "Segoe UI", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(watermark, W - pad, footY + 8);
  ctx.textAlign = 'left';

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

/**
 * 2. Carte Passeport Profil PNG.
 */
export async function generateProfileCardBlob(snapshot, { labels, formatRatingFn, watermark }) {
  const W = 640;
  const topFavs = snapshot.items.filter((i) => i.rating !== null).slice(0, 4);
  const favBlockH = topFavs.length > 0 ? topFavs.length * 38 + 30 : 0;
  const genreBlockH = snapshot.genres.length > 0 ? 46 : 0;
  const H = 196 + genreBlockH + favBlockH + 40;
  const pad = 28;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  drawStudioBackdrop(ctx, W, H);
  drawGoldBookmarkMark(ctx, pad, 24, 18, 23);

  ctx.fillStyle = '#f4f4f6';
  ctx.font = 'bold 22px "Segoe UI", sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillText(snapshot.name, pad + 28, 22);

  ctx.fillStyle = '#8b93a7';
  ctx.font = '700 11px "Segoe UI", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(labels.passportKicker.toUpperCase(), W - pad, 29);
  ctx.textAlign = 'left';

  // 4 KPI cards
  const kpiY = 68;
  const kpiGap = 10;
  const kpiW = (W - pad * 2 - kpiGap * 3) / 4;
  const kpiH = 74;
  const kpis = [
    { val: String(snapshot.stats.works), lbl: labels.works, color: '#f4f4f6' },
    { val: String(snapshot.stats.chapters), lbl: labels.chapters, color: '#f5b841' },
    { val: String(snapshot.stats.episodes), lbl: labels.episodes, color: '#f472b6' },
    { val: `${snapshot.stats.watchHours} h`, lbl: labels.hours, color: '#fcd34d' },
  ];

  kpis.forEach((k, i) => {
    const x = pad + i * (kpiW + kpiGap);
    ctx.fillStyle = '#14161d';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(x, kpiY, kpiW, kpiH, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = k.color;
    ctx.font = 'bold 20px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(k.val, x + kpiW / 2, kpiY + 29);

    ctx.fillStyle = '#6f7585';
    ctx.font = '700 9.5px "Segoe UI", sans-serif';
    ctx.fillText(k.lbl.toUpperCase(), x + kpiW / 2, kpiY + 54);
  });
  ctx.textAlign = 'left';

  let y = kpiY + kpiH + 18;

  // Genres DNA
  if (snapshot.genres.length > 0) {
    let gx = pad;
    ctx.font = '700 11px "Segoe UI", sans-serif';
    ctx.textBaseline = 'middle';
    for (const g of snapshot.genres) {
      const gw = ctx.measureText(g).width + 20;
      if (gx + gw > W - pad) break;
      ctx.fillStyle = 'rgba(245, 166, 35, 0.14)';
      ctx.strokeStyle = 'rgba(245, 166, 35, 0.40)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(gx, y, gw, 26, 13);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fcd34d';
      ctx.fillText(g, gx + 10, y + 13.5);
      gx += gw + 7;
    }
    y += 42;
  }

  // Top favoris
  if (topFavs.length > 0) {
    ctx.fillStyle = '#6f7585';
    ctx.font = '700 11px "Segoe UI", sans-serif';
    ctx.textBaseline = 'top';
    ctx.fillText(labels.topFavorites.toUpperCase(), pad, y);
    y += 22;

    const barW = W - pad * 2;
    topFavs.forEach((it, idx) => {
      ctx.fillStyle = '#14161d';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.beginPath();
      ctx.roundRect(pad, y, barW, 31, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f4f4f6';
      ctx.font = '600 12.5px "Segoe UI", sans-serif';
      ctx.textBaseline = 'middle';
      const txt = `${idx + 1}. ${it.title}`;
      ctx.fillText(txt.length > 46 ? `${txt.slice(0, 45)}…` : txt, pad + 12, y + 15.5);

      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 12.5px "Segoe UI", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`★ ${formatRatingFn(it.rating)} / 10`, W - pad - 12, y + 15.5);
      ctx.textAlign = 'left';
      y += 38;
    });
  }

  ctx.fillStyle = '#6f7585';
  ctx.font = '600 11px "Segoe UI", sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  ctx.fillText(watermark, W - pad, H - 14);
  ctx.textAlign = 'left';

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

/**
 * 3. Carte Duel / Affinité PNG entre deux amis.
 */
export async function generateAffinityCardBlob(
  myName,
  friendName,
  affinity,
  { tierLabel, labels, formatRatingFn, watermark }
) {
  const W = 640;
  const topShared = affinity.sharedWorks.slice(0, 4);
  const sharedBlockH = topShared.length > 0 ? topShared.length * 38 + 30 : 0;
  const H = 228 + sharedBlockH + 38;
  const pad = 28;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  drawStudioBackdrop(ctx, W, H);
  drawGoldBookmarkMark(ctx, pad, 24, 16, 21);

  ctx.fillStyle = '#f4f4f6';
  ctx.font = 'bold 20px "Segoe UI", sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillText(`${myName} × ${friendName}`, pad + 26, 23);

  ctx.fillStyle = '#8b93a7';
  ctx.font = '700 11px "Segoe UI", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(labels.affinityTitle.toUpperCase(), W - pad, 29);
  ctx.textAlign = 'left';

  // Bloc central avec jauge circulaire %
  const heroY = 66;
  const heroH = 132;
  const barW = W - pad * 2;
  ctx.fillStyle = '#14161d';
  ctx.strokeStyle = 'rgba(245, 166, 35, 0.30)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(pad, heroY, barW, heroH, 12);
  ctx.fill();
  ctx.stroke();

  const cx = pad + 72;
  const cy = heroY + heroH / 2;
  const radius = 44;

  // Anneau fond
  ctx.strokeStyle = '#242834';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();

  // Anneau progression ambre / émeraude
  const ringColor = affinity.score >= 80 ? '#34d399' : '#f5b841';
  ctx.strokeStyle = ringColor;
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, radius, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * affinity.score) / 100);
  ctx.stroke();

  ctx.fillStyle = '#f4f4f6';
  ctx.font = 'bold 24px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${affinity.score}%`, cx, cy);
  ctx.textAlign = 'left';

  // Texte à droite de la jauge
  const tx = cx + radius + 28;
  ctx.fillStyle = '#fcd34d';
  ctx.font = 'bold 19px "Segoe UI", sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillText(tierLabel, tx, heroY + 24);

  ctx.fillStyle = '#a8adb9';
  ctx.font = '600 13px "Segoe UI", sans-serif';
  ctx.fillText(labels.sharedSummary.replace('{n}', String(affinity.sharedCount)), tx, heroY + 52);

  if (affinity.sharedGenres.length > 0) {
    let gx = tx;
    ctx.font = '700 10.5px "Segoe UI", sans-serif';
    ctx.textBaseline = 'middle';
    for (const g of affinity.sharedGenres.slice(0, 4)) {
      const gw = ctx.measureText(g).width + 16;
      if (gx + gw > W - pad - 14) break;
      ctx.fillStyle = 'rgba(245, 166, 35, 0.14)';
      ctx.strokeStyle = 'rgba(245, 166, 35, 0.36)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(gx, heroY + 84, gw, 24, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fcd34d';
      ctx.fillText(g, gx + 8, heroY + 96.5);
      gx += gw + 6;
    }
  }

  let y = heroY + heroH + 22;

  if (topShared.length > 0) {
    ctx.fillStyle = '#6f7585';
    ctx.font = '700 11px "Segoe UI", sans-serif';
    ctx.textBaseline = 'top';
    ctx.fillText(labels.sharedWorks.toUpperCase(), pad, y);
    y += 22;

    topShared.forEach((w) => {
      ctx.fillStyle = '#14161d';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(pad, y, barW, 31, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f4f4f6';
      ctx.font = '600 12.5px "Segoe UI", sans-serif';
      ctx.textBaseline = 'middle';
      const titleTxt = w.title.length > 36 ? `${w.title.slice(0, 35)}…` : w.title;
      ctx.fillText(titleTxt, pad + 12, y + 15.5);

      const leftR = w.myRating !== null ? formatRatingFn(w.myRating) : '—';
      const rightR = w.friendRating !== null ? formatRatingFn(w.friendRating) : '—';
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 12px "Segoe UI", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`${myName}: ${leftR}  ·  ${friendName}: ${rightR}`, W - pad - 12, y + 15.5);
      ctx.textAlign = 'left';
      y += 38;
    });
  }

  ctx.fillStyle = '#6f7585';
  ctx.font = '600 11px "Segoe UI", sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  ctx.fillText(watermark, W - pad, H - 14);
  ctx.textAlign = 'left';

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}
