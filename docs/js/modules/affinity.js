// Kuvio Studio Web · Affinity Duel & Taste DNA Controller (Phase 4)
// Friend Compatibility %, Biggest Clashes (10/10 vs 3/10), Mainstream vs Underground, Top 3 Hot Takes & HD PNG Cards.

import {
  fetchAniListProfile,
  parseMalXmlProfile,
  parseImdbCsvProfile,
  parseKuvioJsonProfile,
  computeTasteDNA,
  computeAffinityDuel
} from '../../data/affinity-engine.js?v=23';
import { getLang } from '../i18n.js?v=23';
import { icon } from '../../js/icons.js?v=23';
import { getHashParams } from '../router.js?v=23';
import { isExtensionConnected, requestExtensionLibrary, toKuvioBackupJson, onExtensionStatusChange } from '../ext-bridge.js?v=23';

const AFF_STRINGS = {
  fr: {
    kicker: 'Social & Analyse · AniList · MAL · IMDb · Kuvio',
    title: 'Duel d\'Affinité & Taste DNA',
    sub: 'Compare tes goûts avec un ami ou génère ta carte ADN culturelle en PNG HD.',
    tabDuel: 'Duel',
    tabDna: 'Taste DNA',
    slotA: 'Profil A (Toi)',
    slotB: 'Profil B (Ton ami)',
    slotSingle: 'Ton Profil',
    userPh: 'Pseudo AniList (ex. Alex, Nao...)',
    loadBtn: 'Analyser',
    loadingBtn: 'Chargement...',
    changeBtn: 'Changer',
    chooseFile: 'Importer le fichier',
    malHelp: 'Export XML MyAnimeList (myanimelist.net/panel.php?go=export)',
    imdbHelp: 'Export CSV de tes notes IMDb (Ratings.csv)',
    kuvioHelp: 'Fichier backup JSON exporté depuis l\'extension Kuvio',
    worksCount: (n) => `${n} œuvres`,
    errNotFound: 'Compte AniList introuvable ou profil privé.',
    errFew: 'Il faut au moins 3 œuvres vues/lues dans cette liste.',
    errFile: 'Format de fichier non reconnu.',
    errApi: 'Impossible de contacter AniList pour le moment.',
    errLink: 'Lien de profil invalide ou incomplet.',
    kpiWorks: 'Œuvres suivies',
    kpiTime: 'Temps cumulé',
    kpiAvg: 'Note moyenne',
    kpiUnderground: 'Indice Niche',
    daysLbl: (d) => `soit ${d} jours`,
    ratedSub: (n) => `${n} notées`,
    sevStrict: (d) => `Exigeant (${d} vs comm.)`,
    sevKind: (d) => `Bienveillant (+${d} vs comm.)`,
    sevBalanced: 'Équilibré vs communauté',
    specMainstream: 'Mainstream',
    specUnderground: 'Underground',
    hotTakesTitle: 'Tes 3 Plus Gros Hot Takes',
    hotTakesSub: 'Là où ton avis diverge le plus du reste du monde',
    youLbl: 'Toi',
    commLbl: 'Comm.',
    genresTitle: 'Genres Dominants',
    histTitle: 'Distribution des Notes (1 à 10)',
    topWorksTitle: 'Tes Chefs-d\'œuvre',
    topGenreLbl: 'Genre #1',
    topStudioLbl: 'Studio #1',
    shareOf: (c, p) => `${c} œuvres (${p}%)`,
    extremesTitle: 'Tes Grands Extrêmes',
    extBest: 'Meilleure note',
    extWorst: 'Pire déception',
    extNiche: 'Pépite la plus niche',
    exportDnaPng: 'Télécharger ma Carte DNA (PNG HD)',
    copyDnaLink: 'Copier le lien du profil',
    copiedLink: 'Lien copié dans le presse-papiers.',
    copiedPng: 'Carte PNG HD téléchargée.',
    copiedSummary: 'Résumé du duel copié.',
    duelReadyHint: 'Charge les deux profils ci-dessus pour révéler votre affinité et vos clashs.',
    dnaReadyHint: 'Entre ton pseudo AniList ou importe une liste MAL / IMDb / Kuvio.',
    duelShared: (s, r) => `${s} œuvre${s > 1 ? 's' : ''} en commun · ${r} notée${r > 1 ? 's' : ''} par vous deux`,
    exportDuelPng: 'Télécharger la Carte Duel (PNG HD)',
    copyDuelLink: 'Copier le lien du duel',
    copyDiscord: 'Copier le résumé Discord',
    clashesTitle: 'Vos Plus Gros Clashs',
    clashesSub: 'Les œuvres où vous n\'êtes pas d\'accord',
    noClashes: 'Aucun gros désaccord : vos goûts sont très alignés.',
    agreesTitle: 'Vos Accords Parfaits',
    agreesSub: 'Les titres que vous notez tous les deux 8+',
    recsTitle: 'À se faire découvrir',
    recFor: (name, from) => `Pour ${name} (adoré par ${from})`,
    verdicts: {
      soulmates: 'Âmes Sœurs Culturelles',
      allies: 'Complices Solides',
      debates: 'Débats Passionnés',
      rivals: 'Rivaux Jurés'
    },
    archetypes: {
      underground: { name: 'L\'Explorateur Underground', desc: 'Tu fuis la hype de masse pour dénicher des pépites méconnues.' },
      critic: { name: 'Le Critique Impitoyable', desc: 'Ton 8/10 vaut de l\'or : tu notes plus sévèrement que la moyenne mondiale.' },
      enthusiast: { name: 'Le Passionné Lumineux', desc: 'Tu profites de chaque œuvre à fond et récompenses généreusement ce qui vibre.' },
      mindbender: { name: 'Le Stratège Nocturne', desc: 'Thrillers, psychologie et intrigues sombres : tu aimes les récits qui retournent l\'esprit.' },
      storyteller: { name: 'Le Chroniqueur Émotionnel', desc: 'Tu privilégies l\'écriture des personnages et les histoires qui marquent.' },
      archivist: { name: 'L\'Archiviste Insatiable', desc: 'Une bibliothèque monumentale qui traverse les époques.' },
      blockbuster: { name: 'Le Pilier des Classiques', desc: 'Tu maîtrises tous les grands monuments incontournables.' },
      adventurer: { name: 'Le Chasseur d\'Épopées', desc: 'Action, mondes vastes et montée en puissance.' },
      eclectic: { name: 'L\'Éclectique Curieux', desc: 'Impossible de te mettre dans une case : tu picore dans tous les genres.' }
    }
  },
  en: {
    kicker: 'Social & Analytics · AniList · MAL · IMDb · Kuvio',
    title: 'Friend Affinity & Taste DNA',
    sub: 'Compare tastes with a friend or export your Taste DNA card in HD PNG.',
    tabDuel: 'Duel',
    tabDna: 'Taste DNA',
    slotA: 'Profile A (You)',
    slotB: 'Profile B (Friend)',
    slotSingle: 'Your Profile',
    userPh: 'AniList username (e.g. Alex, Nao...)',
    loadBtn: 'Analyze',
    loadingBtn: 'Loading...',
    changeBtn: 'Change',
    chooseFile: 'Choose file',
    malHelp: 'MyAnimeList XML export (myanimelist.net/panel.php?go=export)',
    imdbHelp: 'IMDb Ratings CSV export (Ratings.csv)',
    kuvioHelp: 'JSON backup exported from the Kuvio extension',
    worksCount: (n) => `${n} works`,
    errNotFound: 'AniList account not found or profile is private.',
    errFew: 'Need at least 3 watched/read entries in this list.',
    errFile: 'Unrecognized file format.',
    errApi: 'Could not reach AniList right now.',
    errLink: 'This profile link is invalid or incomplete.',
    kpiWorks: 'Tracked Works',
    kpiTime: 'Total Time',
    kpiAvg: 'Average Rating',
    kpiUnderground: 'Underground Index',
    daysLbl: (d) => `${d} full days`,
    ratedSub: (n) => `${n} rated`,
    sevStrict: (d) => `Harsh (${d} vs world)`,
    sevKind: (d) => `Generous (+${d} vs world)`,
    sevBalanced: 'Aligned with community',
    specMainstream: 'Mainstream',
    specUnderground: 'Underground',
    hotTakesTitle: 'Your Top 3 Hot Takes',
    hotTakesSub: 'Where your ratings diverge most from the global average',
    youLbl: 'You',
    commLbl: 'World',
    genresTitle: 'Dominant Genres',
    histTitle: 'Rating Distribution (1 to 10)',
    topWorksTitle: 'Your All-Time Favorites',
    topGenreLbl: '#1 Genre',
    topStudioLbl: '#1 Studio',
    shareOf: (c, p) => `${c} works (${p}%)`,
    extremesTitle: 'Your Biggest Highs & Lows',
    extBest: 'Highest Rated',
    extWorst: 'Biggest Letdown',
    extNiche: 'Most Niche Gem',
    exportDnaPng: 'Download DNA Card (HD PNG)',
    copyDnaLink: 'Copy Profile Link',
    copiedLink: 'Link copied to clipboard.',
    copiedPng: 'HD PNG card downloaded.',
    copiedSummary: 'Duel summary copied.',
    duelReadyHint: 'Load both profiles above to unlock your compatibility score and clashes.',
    dnaReadyHint: 'Enter your AniList username or upload a MAL / IMDb / Kuvio export.',
    duelShared: (s, r) => `${s} shared work${s > 1 ? 's' : ''} · ${r} rated by both`,
    exportDuelPng: 'Download Duel Card (HD PNG)',
    copyDuelLink: 'Copy Duel Link',
    copyDiscord: 'Copy Discord Summary',
    clashesTitle: 'Biggest Rating Clashes',
    clashesSub: 'Where you completely disagree',
    noClashes: 'Zero major clashes: your tastes are strongly aligned.',
    agreesTitle: 'Perfect Agreements',
    agreesSub: 'Masterpieces you both rated 8+ out of 10',
    recsTitle: 'Cross-Recommendations',
    recFor: (name, from) => `For ${name} (loved by ${from})`,
    verdicts: {
      soulmates: 'Cultural Soulmates',
      allies: 'Strong Taste Allies',
      debates: 'Heated Debates Ahead',
      rivals: 'Sworn Taste Rivals'
    },
    archetypes: {
      underground: { name: 'The Underground Scout', desc: 'You skip the hype to dig up niche gems few others have seen.' },
      critic: { name: 'The Ruthless Critic', desc: 'Your 8/10 carries weight: you rate tougher than the global average.' },
      enthusiast: { name: 'The Pure Enthusiast', desc: 'You enjoy great stories fully and reward shows that click.' },
      mindbender: { name: 'The Midnight Strategist', desc: 'Thrillers, psychology and dark mysteries drive your watchlist.' },
      storyteller: { name: 'The Emotional Chronicler', desc: 'Character writing and lingering emotional weight matter most.' },
      archivist: { name: 'The Grand Archivist', desc: 'A massive library spanning eras and formats.' },
      blockbuster: { name: 'The Pillar of Classics', desc: 'You know every major cultural touchstone and landmark series.' },
      adventurer: { name: 'The Epic Seeker', desc: 'Action, vast worlds and unforgettable hype moments.' },
      eclectic: { name: 'The Curious Polymath', desc: 'You jump freely across genres, decades and moods.' }
    }
  }
};

function at(key, ...args) {
  const lang = getLang();
  const dict = AFF_STRINGS[lang] || AFF_STRINGS.en;
  const val = dict[key];
  return typeof val === 'function' ? val(...args) : val ?? key;
}

function esc(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeUrl(raw) {
  try {
    const u = new URL(String(raw || '').trim());
    return (u.protocol === 'https:' || u.protocol === 'http:') ? u.href : '';
  } catch {
    return '';
  }
}

function safeColor(raw) {
  const s = String(raw || '').trim();
  return /^#[0-9a-fA-F]{3,8}$/.test(s) ? s : '#1e293b';
}

function sanitizeUsernameParam(raw) {
  if (typeof raw !== 'string') return '';
  const clean = raw.trim();
  if (!clean || clean.length > 40) return '';
  if (!/^[A-Za-z0-9._-]+$/.test(clean)) return '';
  return clean;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function loadImageCrossOrigin(url) {
  const safe = safeUrl(url);
  if (!safe) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = setTimeout(() => resolve(null), 3500);
    img.onload = () => { clearTimeout(timer); resolve(img); };
    img.onerror = () => { clearTimeout(timer); resolve(null); };
    img.src = safe;
  });
}

async function waitForFonts() {
  try {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
  } catch {}
}

function triggerCanvasDownload(canvas, filename) {
  try {
    const safeName = String(filename || 'kuvio-card.png').replace(/[^a-z0-9._-]+/gi, '-').toLowerCase();
    const a = document.createElement('a');
    a.download = safeName;
    a.href = canvas.toDataURL('image/png');
    a.click();
  } catch {
    // Fallback if canvas tainted by any browser policy
  }
}

// Pure Studio Canvas 2D HD Card Exporter (1200x675 @ DPR up to 2x)
async function downloadDnaPng(profile, dna) {
  await waitForFonts();
  const avatarImg = await loadImageCrossOrigin(profile.avatar);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const c = document.createElement('canvas');
  c.width = 1200 * dpr;
  c.height = 675 * dpr;
  const ctx = c.getContext('2d');
  if (!ctx) return;
  ctx.scale(dpr, dpr);

  // Obsidian studio background + ambient amber glow
  ctx.fillStyle = '#0b0c10';
  ctx.fillRect(0, 0, 1200, 675);
  const grad = ctx.createRadialGradient(180, 90, 20, 180, 90, 560);
  grad.addColorStop(0, 'rgba(245, 184, 65, 0.22)');
  grad.addColorStop(1, 'rgba(11, 12, 16, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1200, 675);

  // Outer studio frame
  ctx.strokeStyle = 'rgba(245, 184, 65, 0.35)';
  ctx.lineWidth = 2;
  roundRect(ctx, 26, 26, 1148, 623, 28);
  ctx.stroke();

  // Header brand
  ctx.fillStyle = '#f5b841';
  ctx.font = '800 20px "Plus Jakarta Sans", Inter, sans-serif';
  ctx.fillText('KUVIO · TASTE DNA', 68, 86);
  ctx.fillStyle = '#9aa4b8';
  ctx.font = '600 17px Inter, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${profile.source} · ${profile.mediaType}`, 1132, 86);
  ctx.textAlign = 'left';

  // Username & Archetype (with optional crossOrigin avatar fallback)
  const arch = at('archetypes')[dna.archetypeKey] || at('archetypes').eclectic;
  const nameX = avatarImg ? 162 : 68;
  if (avatarImg) {
    ctx.save();
    roundRect(ctx, 68, 114, 78, 78, 16);
    ctx.clip();
    try { ctx.drawImage(avatarImg, 68, 114, 78, 78); } catch {}
    ctx.restore();
    ctx.strokeStyle = 'rgba(245, 184, 65, 0.55)';
    ctx.lineWidth = 2;
    roundRect(ctx, 68, 114, 78, 78, 16);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 50px "Plus Jakarta Sans", Inter, sans-serif';
  ctx.fillText(String(profile.name || '').slice(0, 22), nameX, 152);
  ctx.fillStyle = '#f5b841';
  ctx.font = '700 28px "Plus Jakarta Sans", Inter, sans-serif';
  ctx.fillText(arch.name, nameX, 198);

  // 4 KPI Boxes
  const loc = getLang() === 'fr' ? 'fr-FR' : 'en-US';
  const kpis = [
    { l: at('kpiWorks'), v: dna.totalWorks.toLocaleString(loc) },
    { l: at('kpiTime'), v: `${dna.totalHours.toLocaleString(loc)}h` },
    { l: at('kpiAvg'), v: dna.avgScore ? `${dna.avgScore}/10` : 'N/A' },
    { l: at('kpiUnderground'), v: `${dna.undergroundPct}%` }
  ];
  kpis.forEach((k, idx) => {
    const x = 68 + idx * 270;
    const y = 234;
    ctx.fillStyle = '#131621';
    roundRect(ctx, x, y, 252, 108, 16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.09)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#8b95a9';
    ctx.font = '700 14px Inter, sans-serif';
    ctx.fillText(k.l.toUpperCase(), x + 20, y + 34);
    ctx.fillStyle = idx === 3 ? '#f5b841' : '#ffffff';
    ctx.font = '800 36px "Plus Jakarta Sans", Inter, sans-serif';
    ctx.fillText(k.v, x + 20, y + 84);
  });

  // Mainstream <-> Underground bar
  ctx.fillStyle = '#cfd6e4';
  ctx.font = '700 16px Inter, sans-serif';
  ctx.fillText(`${at('specMainstream')} (${dna.mainstreamPct}%)`, 68, 386);
  ctx.textAlign = 'right';
  ctx.fillText(`${at('specUnderground')} (${dna.undergroundPct}%)`, 1132, 386);
  ctx.textAlign = 'left';

  const barGrad = ctx.createLinearGradient(68, 0, 1132, 0);
  barGrad.addColorStop(0, '#38bdf8');
  barGrad.addColorStop(0.5, '#f5b841');
  barGrad.addColorStop(1, '#a855f7');
  ctx.fillStyle = barGrad;
  roundRect(ctx, 68, 400, 1064, 14, 7);
  ctx.fill();

  const pinX = 68 + (1064 * dna.undergroundPct) / 100;
  ctx.beginPath();
  ctx.arc(pinX, 407, 15, 0, Math.PI * 2);
  ctx.fillStyle = '#f5b841';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(pinX, 407, 11, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#0b0c10';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Bottom Left: Top Genres
  ctx.fillStyle = '#8b95a9';
  ctx.font = '700 15px Inter, sans-serif';
  ctx.fillText(at('genresTitle').toUpperCase(), 68, 464);
  dna.topGenres.slice(0, 4).forEach((g, idx) => {
    const gx = 68 + (idx % 2) * 260;
    const gy = 482 + Math.floor(idx / 2) * 56;
    ctx.fillStyle = '#151926';
    roundRect(ctx, gx, gy, 244, 44, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 16px Inter, sans-serif';
    ctx.fillText(g.name, gx + 14, gy + 28);
    ctx.fillStyle = '#f5b841';
    ctx.textAlign = 'right';
    ctx.fillText(`${g.pct}%`, gx + 230, gy + 28);
    ctx.textAlign = 'left';
  });

  // Bottom Right: Biggest Hot Take
  ctx.fillStyle = '#8b95a9';
  ctx.font = '700 15px Inter, sans-serif';
  ctx.fillText('BIGGEST HOT TAKE', 620, 464);
  const ht = dna.hotTakes[0];
  ctx.fillStyle = '#151926';
  roundRect(ctx, 620, 482, 512, 100, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(245, 184, 65, 0.3)';
  ctx.lineWidth = 1;
  ctx.stroke();
  if (ht) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 22px "Plus Jakarta Sans", Inter, sans-serif';
    ctx.fillText(ht.item.title.slice(0, 32), 642, 522);
    ctx.fillStyle = ht.delta > 0 ? '#6ee7b7' : '#fca5a5';
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.fillText(`${at('youLbl')}: ${ht.item.userScore}/10  vs  ${at('commLbl')}: ${ht.item.commScore}/10 (${ht.delta > 0 ? '+' : ''}${ht.delta})`, 642, 558);
  } else {
    ctx.fillStyle = '#9aa4b8';
    ctx.font = '600 17px Inter, sans-serif';
    ctx.fillText(at('sevBalanced'), 642, 538);
  }

  // Footer
  ctx.fillStyle = '#6f7990';
  ctx.font = '600 15px "JetBrains Mono", monospace';
  ctx.fillText('yanimakai.github.io/kuvio/#/affinity', 68, 622);

  triggerCanvasDownload(c, `kuvio-dna-${String(profile.name || 'user').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`);
}

async function downloadDuelPng(profileA, profileB, duel, verdictLabel) {
  await waitForFonts();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const c = document.createElement('canvas');
  c.width = 1200 * dpr;
  c.height = 675 * dpr;
  const ctx = c.getContext('2d');
  if (!ctx) return;
  ctx.scale(dpr, dpr);

  ctx.fillStyle = '#0b0c10';
  ctx.fillRect(0, 0, 1200, 675);
  const grad = ctx.createRadialGradient(600, 140, 20, 600, 140, 560);
  grad.addColorStop(0, 'rgba(245, 184, 65, 0.24)');
  grad.addColorStop(1, 'rgba(11, 12, 16, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1200, 675);

  ctx.strokeStyle = 'rgba(245, 184, 65, 0.4)';
  ctx.lineWidth = 2;
  roundRect(ctx, 26, 26, 1148, 623, 28);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#f5b841';
  ctx.font = '800 20px "Plus Jakarta Sans", Inter, sans-serif';
  ctx.fillText('KUVIO · AFFINITY DUEL', 600, 82);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 34px "Plus Jakarta Sans", Inter, sans-serif';
  ctx.fillText(`${profileA.name.slice(0, 16)}  ×  ${profileB.name.slice(0, 16)}`, 600, 134);

  ctx.fillStyle = '#f5b841';
  ctx.font = '800 108px "Plus Jakarta Sans", Inter, sans-serif';
  ctx.fillText(`${duel.affinityPct}%`, 600, 248);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 26px "Plus Jakarta Sans", Inter, sans-serif';
  ctx.fillText(verdictLabel, 600, 294);
  ctx.fillStyle = '#9aa4b8';
  ctx.font = '600 18px Inter, sans-serif';
  ctx.fillText(at('duelShared', duel.sharedCount, duel.bothRatedCount), 600, 326);

  // Top 3 Clashes
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fca5a5';
  ctx.font = '800 16px Inter, sans-serif';
  ctx.fillText(at('clashesTitle').toUpperCase(), 68, 386);

  const list = duel.clashes.slice(0, 3);
  if (list.length) {
    list.forEach((cl, idx) => {
      const x = 68 + idx * 362;
      const y = 406;
      ctx.fillStyle = '#151824';
      roundRect(ctx, x, y, 342, 160, 16);
      ctx.fill();
      ctx.strokeStyle = 'rgba(248, 113, 113, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 20px "Plus Jakarta Sans", Inter, sans-serif';
      ctx.fillText(cl.title.slice(0, 24), x + 18, y + 42);

      ctx.fillStyle = '#9aa4b8';
      ctx.font = '600 14px Inter, sans-serif';
      ctx.fillText(profileA.name.slice(0, 12), x + 18, y + 84);
      ctx.textAlign = 'right';
      ctx.fillText(profileB.name.slice(0, 12), x + 324, y + 84);
      ctx.textAlign = 'left';

      ctx.fillStyle = cl.scoreA > cl.scoreB ? '#6ee7b7' : '#fca5a5';
      ctx.font = '800 32px "JetBrains Mono", monospace';
      ctx.fillText(`${cl.scoreA}`, x + 18, y + 128);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#f5b841';
      ctx.font = '800 18px "JetBrains Mono", monospace';
      ctx.fillText(`Δ ${cl.diff}`, x + 171, y + 124);

      ctx.textAlign = 'right';
      ctx.fillStyle = cl.scoreB > cl.scoreA ? '#6ee7b7' : '#fca5a5';
      ctx.font = '800 32px "JetBrains Mono", monospace';
      ctx.fillText(`${cl.scoreB}`, x + 324, y + 128);
      ctx.textAlign = 'left';
    });
  } else {
    ctx.fillStyle = '#9aa4b8';
    ctx.font = '600 18px Inter, sans-serif';
    ctx.fillText(at('noClashes'), 68, 446);
  }

  ctx.fillStyle = '#6f7990';
  ctx.font = '600 15px "JetBrains Mono", monospace';
  ctx.fillText('yanimakai.github.io/kuvio/#/affinity', 68, 622);

  triggerCanvasDownload(c, `kuvio-duel-${String(profileA.name || 'a').toLowerCase()}-vs-${String(profileB.name || 'b').toLowerCase()}.png`);
}

export function createAffinityController(showToast) {
  const root = document.getElementById('route-affinity');

  let activeTab = 'duel'; // 'duel' | 'dna'
  const slots = {
    a: { source: 'anilist', input: '', mediaType: 'ANIME', loading: false, error: '', profile: null, editing: true },
    b: { source: 'anilist', input: '', mediaType: 'ANIME', loading: false, error: '', profile: null, editing: true }
  };

  function mapError(err) {
    if (err.message === 'USER_NOT_FOUND') return at('errNotFound');
    if (err.message === 'TOO_FEW_ITEMS') return at('errFew');
    if (err.message === 'INVALID_FILE') return at('errFile');
    return at('errApi');
  }

  async function loadAniListSlot(slotKey) {
    const st = slots[slotKey];
    if (!st || !st.input.trim()) return;
    st.loading = true;
    st.error = '';
    render();
    try {
      st.profile = await fetchAniListProfile(st.input, st.mediaType);
      st.editing = false;
    } catch (err) {
      st.error = mapError(err);
    } finally {
      st.loading = false;
      render();
    }
  }

  async function loadExtensionSlot(slotKey) {
    const st = slots[slotKey];
    if (!st) return;
    st.loading = true;
    st.error = '';
    render();
    try {
      const { bookmarks, username } = await requestExtensionLibrary();
      st.profile = parseKuvioJsonProfile(toKuvioBackupJson(bookmarks, username), 'Kuvio');
      st.profile.source = 'Kuvio Extension';
      st.editing = false;
    } catch (err) {
      if (err?.message === 'EXT_NOT_INSTALLED') {
        st.error = getLang() === 'fr'
          ? 'Extension Kuvio v1.0.1+ non détectée. Utilise l\'onglet Kuvio (.json) ou installe l\'extension.'
          : 'Kuvio Extension v1.0.1+ not detected. Use Kuvio (.json) or install the extension.';
      } else {
        st.error = mapError(err);
      }
    } finally {
      st.loading = false;
      render();
    }
  }

  async function loadFileSlot(slotKey, file) {
    const st = slots[slotKey];
    if (!st || !file) return;
    st.loading = true;
    st.error = '';
    render();
    try {
      const text = await file.text();
      const baseName = file.name.replace(/\.[^.]+$/, '').slice(0, 18) || 'User';
      if (st.source === 'mal') st.profile = await parseMalXmlProfile(text, baseName);
      else if (st.source === 'imdb') st.profile = parseImdbCsvProfile(text, baseName);
      else st.profile = parseKuvioJsonProfile(text, baseName);
      st.editing = false;
    } catch (err) {
      st.error = mapError(err);
    } finally {
      st.loading = false;
      render();
    }
  }

  function renderSlotCard(slotKey, label) {
    const st = slots[slotKey];
    const isFile = st.source !== 'anilist';
    const accept = st.source === 'mal' ? '.xml' : st.source === 'imdb' ? '.csv' : '.json';
    const help = st.source === 'mal' ? at('malHelp') : st.source === 'imdb' ? at('imdbHelp') : at('kuvioHelp');

    if (st.profile && !st.editing) {
      const av = safeUrl(st.profile.avatar);
      return `
        <div class="aff-slot-card loaded">
          <div class="aff-slot-head">
            <span class="aff-slot-label">${label}</span>
            <button type="button" class="btn btn-ghost btn-sm" data-aff-edit="${slotKey}">${at('changeBtn')}</button>
          </div>
          <div class="aff-loaded-pill">
            <div class="aff-loaded-left">
              <div class="aff-avatar">
                ${av ? `<img src="${esc(av)}" alt="" />` : esc(String(st.profile.name || '').slice(0, 2).toUpperCase())}
              </div>
              <div style="min-width:0;">
                <div style="font-weight:800;font-size:1rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(st.profile.name)}</div>
                <div class="tabular-nums" style="font-size:0.78rem;color:var(--text-secondary);">${esc(st.profile.source)} · ${esc(st.profile.mediaType)} · ${at('worksCount', st.profile.items.length)}</div>
              </div>
            </div>
            <span class="badge badge-green inline-ico-text">${icon('check', { size: 12 })}</span>
          </div>
        </div>
      `;
    }

    return `
      <div class="aff-slot-card">
        <div class="aff-slot-head">
          <span class="aff-slot-label">${label}</span>
        </div>
        <div class="aff-src-tabs">
          <button type="button" class="aff-src-btn ${st.source === 'anilist' ? 'active' : ''}" data-aff-src="${slotKey}:anilist">AniList</button>
          <button type="button" class="aff-src-btn ${st.source === 'mal' ? 'active' : ''}" data-aff-src="${slotKey}:mal">MAL (.xml)</button>
          <button type="button" class="aff-src-btn ${st.source === 'kuvio' ? 'active' : ''}" data-aff-src="${slotKey}:kuvio">Kuvio (.json)</button>
          <button type="button" class="aff-src-btn ${st.source === 'imdb' ? 'active' : ''}" data-aff-src="${slotKey}:imdb">IMDb (.csv)</button>
          <button type="button" class="btn-ext-sync ${isExtensionConnected() ? 'connected' : ''}" style="padding:5px 11px;font-size:0.76rem;" data-aff-ext="${slotKey}" ${st.loading ? 'disabled' : ''} title="${getLang() === 'fr' ? 'Importer depuis l\'extension Kuvio' : 'Import from Kuvio extension'}">
            <span class="ext-sync-dot" aria-hidden="true"></span>
            <span>Kuvio</span>
          </button>
        </div>

        ${
          isFile
            ? `<div style="display:flex;flex-direction:column;gap:10px;">
                <span style="font-size:0.8rem;color:var(--text-secondary);">${help}</span>
                <label class="file-upload-btn" style="align-self:flex-start;">
                  <span>${st.loading ? at('loadingBtn') : `${at('chooseFile')} (${accept})`}</span>
                  <input type="file" data-aff-file="${slotKey}" accept="${accept}" ${st.loading ? 'disabled' : ''} />
                </label>
              </div>`
            : `<form class="aff-form-row" data-aff-form="${slotKey}">
                <input type="text" id="aff-in-${slotKey}" class="aff-input" value="${esc(st.input)}" placeholder="${at('userPh')}" autocomplete="off" />
                <div class="daily-run-toggle">
                  <button type="button" class="daily-run-btn ${st.mediaType === 'ANIME' ? 'active' : ''}" data-aff-mtype="${slotKey}:ANIME">Anime</button>
                  <button type="button" class="daily-run-btn ${st.mediaType === 'MANGA' ? 'active' : ''}" data-aff-mtype="${slotKey}:MANGA">Manga</button>
                </div>
                <button type="submit" class="btn btn-amber-solid btn-sm" ${st.loading ? 'disabled' : ''}>${st.loading ? at('loadingBtn') : at('loadBtn')}</button>
              </form>`
        }
        ${st.error ? `<div class="aff-err">${esc(st.error)}</div>` : ''}
      </div>
    `;
  }

  function renderDnaReport() {
    const profile = slots.a.profile;
    if (!profile) {
      return `<div class="match-center-card"><p>${at('dnaReadyHint')}</p></div>`;
    }
    const dna = computeTasteDNA(profile);
    const arch = at('archetypes')[dna.archetypeKey] || at('archetypes').eclectic;
    const sevText = dna.meanDelta <= -0.45
      ? at('sevStrict', dna.meanDelta.toFixed(1))
      : dna.meanDelta >= 0.45
        ? at('sevKind', dna.meanDelta.toFixed(1))
        : at('sevBalanced');
    const maxHist = Math.max(1, ...dna.histogram.map((h) => h.count));
    const loc = getLang() === 'fr' ? 'fr-FR' : 'en-US';

    return `
      <div class="dna-hero">
        <div>
          <span class="kicker"><span class="kicker-dot"></span>${esc(profile.name)} · ${esc(profile.source)}</span>
          <h2>${esc(arch.name)}</h2>
          <p>${esc(arch.desc)}</p>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:10px;">
          <button type="button" class="btn btn-amber-solid" data-aff-png-dna>${at('exportDnaPng')}</button>
          ${profile.source === 'AniList' ? `<button type="button" class="btn btn-surface" data-aff-link-dna>${at('copyDnaLink')}</button>` : ''}
        </div>
      </div>

      <div class="dna-kpi-grid">
        <div class="dna-kpi">
          <div class="dna-kpi-lbl">${at('kpiWorks')}</div>
          <div class="dna-kpi-val">${dna.totalWorks.toLocaleString(loc)}</div>
          <div class="dna-kpi-sub">${at('ratedSub', dna.ratedCount.toLocaleString(loc))}</div>
        </div>
        <div class="dna-kpi">
          <div class="dna-kpi-lbl">${at('kpiTime')}</div>
          <div class="dna-kpi-val">${dna.totalHours.toLocaleString(loc)}h</div>
          <div class="dna-kpi-sub">${at('daysLbl', dna.totalDays)}</div>
        </div>
        <div class="dna-kpi">
          <div class="dna-kpi-lbl">${at('kpiAvg')}</div>
          <div class="dna-kpi-val">${dna.avgScore ? `${dna.avgScore}<span style="font-size:0.95rem;color:var(--text-muted);">/10</span>` : 'N/A'}</div>
          <div class="dna-kpi-sub">${sevText}</div>
        </div>
        <div class="dna-kpi">
          <div class="dna-kpi-lbl">${at('kpiUnderground')}</div>
          <div class="dna-kpi-val" style="color:var(--amber-300);">${dna.undergroundPct}%</div>
          <div class="dna-kpi-sub">${dna.undergroundPct >= 55 ? at('specUnderground') : at('specMainstream')}</div>
        </div>
      </div>

      <div class="dna-spectrum-card">
        <div class="dna-spectrum-head">
          <span class="inline-ico-text tabular-nums" style="color:#7dd3fc;">${icon('globe', { size: 13 })} ${at('specMainstream')} · ${dna.mainstreamPct}%</span>
          <span class="inline-ico-text tabular-nums" style="color:#c084fc;">${icon('award', { size: 13 })} ${at('specUnderground')} · ${dna.undergroundPct}%</span>
        </div>
        <div class="dna-spectrum-bar">
          <div class="dna-spectrum-pin" style="left:${dna.undergroundPct}%"></div>
        </div>
      </div>

      ${(dna.topGenres[0] || dna.topStudio) ? `
        <div class="dna-sig-row">
          ${dna.topGenres[0] ? `
            <div class="dna-kpi">
              <div class="dna-kpi-lbl">${at('topGenreLbl')}</div>
              <div class="dna-kpi-val" style="color:var(--amber-300);font-size:1.5rem;">${esc(dna.topGenres[0].name)}</div>
              <div class="dna-kpi-sub tabular-nums">${at('shareOf', dna.topGenres[0].count, dna.topGenres[0].pct)}</div>
            </div>
          ` : ''}
          ${dna.topStudio ? `
            <div class="dna-kpi">
              <div class="dna-kpi-lbl">${at('topStudioLbl')}</div>
              <div class="dna-kpi-val" style="color:var(--amber-300);font-size:1.5rem;">${esc(dna.topStudio.name)}</div>
              <div class="dna-kpi-sub tabular-nums">${at('shareOf', dna.topStudio.count, dna.topStudio.pct)}</div>
            </div>
          ` : ''}
        </div>
      ` : ''}

      ${(dna.bestDiscovery || dna.biggestLetdown || dna.mostNiche) ? `
        <div class="aff-section">
          <div class="aff-section-head"><h3 class="inline-ico-text">${icon('target', { size: 17 })}<span>${at('extremesTitle')}</span></h3></div>
          <div class="hottakes-grid">
            ${[
              dna.bestDiscovery ? { lbl: `${icon('trophy', { size: 12 })} ${at('extBest')}`, item: dna.bestDiscovery, sub: `${icon('star', { size: 11 })} ${dna.bestDiscovery.userScore}/10`, cls: 'pos' } : null,
              dna.biggestLetdown ? { lbl: `${icon('flag', { size: 12 })} ${at('extWorst')}`, item: dna.biggestLetdown, sub: `${icon('star', { size: 11 })} ${dna.biggestLetdown.userScore}/10`, cls: 'neg' } : null,
              dna.mostNiche ? { lbl: `${icon('award', { size: 12 })} ${at('extNiche')}`, item: dna.mostNiche, sub: `${(dna.mostNiche.popularity || 0).toLocaleString(loc)} fans`, cls: 'pos' } : null
            ].filter(Boolean).map((ex) => {
              const cv = safeUrl(ex.item.coverUrl);
              return `
                <article class="hottake-card">
                  <div class="hottake-poster" style="background:${safeColor(ex.item.color)}">
                    ${cv ? `<img src="${esc(cv)}" alt="" loading="lazy" />` : esc(String(ex.item.title || '').slice(0, 2).toUpperCase())}
                  </div>
                  <div style="min-width:0;">
                    <div class="inline-ico-text" style="font-size:0.7rem;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;color:var(--amber-300);margin-bottom:3px;">${ex.lbl}</div>
                    <div style="font-weight:800;font-size:0.94rem;line-height:1.25;">${esc(ex.item.title)}</div>
                    <div style="margin-top:6px;">
                      <span class="delta-pill inline-ico-text tabular-nums ${ex.cls}">${ex.sub}</span>
                    </div>
                  </div>
                </article>
              `;
            }).join('')}
          </div>
        </div>
      ` : ''}

      ${dna.hotTakes.length ? `
        <div class="aff-section">
          <div class="aff-section-head">
            <h3 class="inline-ico-text">${icon('flame', { size: 17 })}<span>${at('hotTakesTitle')}</span></h3>
            <span>${at('hotTakesSub')}</span>
          </div>
          <div class="hottakes-grid">
            ${dna.hotTakes.map((ht) => {
              const cv = safeUrl(ht.item.coverUrl);
              return `
                <article class="hottake-card">
                  <div class="hottake-poster" style="background:${safeColor(ht.item.color)}">
                    ${cv ? `<img src="${esc(cv)}" alt="" loading="lazy" />` : esc(String(ht.item.title || '').slice(0, 2).toUpperCase())}
                  </div>
                  <div style="min-width:0;">
                    <div style="font-weight:800;font-size:0.94rem;line-height:1.25;">${esc(ht.item.title)}</div>
                    <div class="hottake-scores tabular-nums">
                      <span>${at('youLbl')}: <strong style="color:#fff;">${ht.item.userScore}</strong></span>
                      <span style="color:var(--text-muted);">vs</span>
                      <span>${at('commLbl')}: <strong>${ht.item.commScore}</strong></span>
                    </div>
                    <div style="margin-top:6px;">
                      <span class="delta-pill tabular-nums ${ht.delta > 0 ? 'pos' : 'neg'}">${ht.delta > 0 ? '+' : ''}${ht.delta}</span>
                    </div>
                  </div>
                </article>
              `;
            }).join('')}
          </div>
        </div>
      ` : ''}

      <div class="dna-charts-grid">
        <div class="dna-panel">
          <div class="aff-section-head" style="margin-bottom:16px;">
            <h3>${at('genresTitle')}</h3>
          </div>
          ${dna.topGenres.map((g) => `
            <div class="dna-genre-row">
              <div class="dna-genre-meta tabular-nums">
                <strong>${esc(g.name)}</strong>
                <span class="inline-ico-text" style="color:var(--text-secondary);">${g.count} (${g.pct}%)${g.avg ? ` · ${icon('star', { size: 11 })} ${g.avg}` : ''}</span>
              </div>
              <div class="dna-genre-track"><div class="dna-genre-fill" style="width:${Math.min(100, g.pct * 1.4)}%"></div></div>
            </div>
          `).join('')}
        </div>

        <div class="dna-panel">
          <div class="aff-section-head" style="margin-bottom:8px;">
            <h3>${at('histTitle')}</h3>
          </div>
          <div class="dna-hist-bars">
            ${dna.histogram.map((h) => {
              const pct = h.count ? Math.max(8, Math.round((h.count / maxHist) * 100)) : 4;
              return `
                <div class="dna-hist-col" title="${h.score}/10 : ${h.count}">
                  <span class="dna-hist-val tabular-nums ${h.count ? '' : 'empty'}">${h.count || '0'}</span>
                  <div class="dna-hist-bar-track">
                    <div class="dna-hist-bar ${h.count ? '' : 'empty'}" style="height:${pct}%"></div>
                  </div>
                  <span class="dna-hist-lbl tabular-nums">${h.score}</span>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>

      ${dna.topWorks.length ? `
        <div class="aff-section">
          <div class="aff-section-head"><h3 class="inline-ico-text">${icon('star', { size: 17 })}<span>${at('topWorksTitle')}</span></h3></div>
          <div class="hottakes-grid">
            ${dna.topWorks.map((w) => {
              const cv = safeUrl(w.coverUrl);
              return `
                <article class="hottake-card">
                  <div class="hottake-poster" style="background:${safeColor(w.color)}">
                    ${cv ? `<img src="${esc(cv)}" alt="" loading="lazy" />` : esc(String(w.title || '').slice(0, 2).toUpperCase())}
                  </div>
                  <div style="min-width:0;">
                    <div style="font-weight:800;font-size:0.94rem;line-height:1.25;">${esc(w.title)}</div>
                    <div class="inline-ico-text tabular-nums" style="margin-top:6px;font-family:var(--font-mono);color:var(--amber-300);font-weight:800;">${icon('star', { size: 12 })} ${w.userScore}/10</div>
                    <div style="margin-top:3px;font-size:0.74rem;color:var(--text-muted);">${(w.genres || []).slice(0, 2).map((g) => esc(g)).join(' · ')}</div>
                  </div>
                </article>
              `;
            }).join('')}
          </div>
        </div>
      ` : ''}
    `;
  }

  function getVerdictLabel(pct) {
    const v = at('verdicts');
    if (pct >= 84) return v.soulmates;
    if (pct >= 66) return v.allies;
    if (pct >= 45) return v.debates;
    return v.rivals;
  }

  function renderDuelReport() {
    const pA = slots.a.profile;
    const pB = slots.b.profile;
    if (!pA || !pB) {
      return `<div class="match-center-card"><p>${at('duelReadyHint')}</p></div>`;
    }
    const duel = computeAffinityDuel(pA, pB);
    const verdict = getVerdictLabel(duel.affinityPct);

    return `
      <div class="duel-hero">
        <span class="kicker"><span class="kicker-dot"></span>${esc(pA.name)} × ${esc(pB.name)}</span>
        <div class="duel-pct">${duel.affinityPct}%</div>
        <div class="duel-verdict">${esc(verdict)}</div>
        <div class="duel-meta">${at('duelShared', duel.sharedCount, duel.bothRatedCount)}</div>
        <div style="margin-top:20px;display:flex;flex-wrap:wrap;justify-content:center;gap:10px;">
          <button type="button" class="btn btn-amber-solid btn-sm" data-aff-png-duel>${at('exportDuelPng')}</button>
          <button type="button" class="btn btn-surface btn-sm" data-aff-copy-discord>${at('copyDiscord')}</button>
          ${pA.source === 'AniList' && pB.source === 'AniList' ? `<button type="button" class="btn btn-surface btn-sm" data-aff-link-duel>${at('copyDuelLink')}</button>` : ''}
        </div>
      </div>

      <div class="aff-section">
        <div class="aff-section-head">
          <h3 class="inline-ico-text">${icon('zap', { size: 17 })}<span>${at('clashesTitle')}</span></h3>
          <span>${at('clashesSub')}</span>
        </div>
        ${
          duel.clashes.length
            ? `<div class="clash-grid">
                ${duel.clashes.map((c) => {
                  const cv = safeUrl(c.coverUrl);
                  return `
                    <article class="clash-card">
                      <div class="hottake-poster" style="background:${safeColor(c.color)}">
                        ${cv ? `<img src="${esc(cv)}" alt="" loading="lazy" />` : esc(String(c.title || '').slice(0, 2).toUpperCase())}
                      </div>
                      <div style="min-width:0;">
                        <div style="font-weight:800;font-size:0.95rem;line-height:1.25;">${esc(c.title)}</div>
                        <div class="clash-duel-bar tabular-nums">
                          <div class="clash-side">
                            <span style="font-size:0.7rem;color:var(--text-muted);">${esc(String(pA.name || '').slice(0, 12))}</span>
                            <strong style="color:${c.scoreA > c.scoreB ? '#6ee7b7' : '#fca5a5'};">${c.scoreA}/10</strong>
                          </div>
                          <span class="clash-delta inline-ico-text">${icon('zap', { size: 11 })} Δ ${c.diff}</span>
                          <div class="clash-side" style="text-align:right;">
                            <span style="font-size:0.7rem;color:var(--text-muted);">${esc(String(pB.name || '').slice(0, 12))}</span>
                            <strong style="color:${c.scoreB > c.scoreA ? '#6ee7b7' : '#fca5a5'};">${c.scoreB}/10</strong>
                          </div>
                        </div>
                      </div>
                    </article>
                  `;
                }).join('')}
              </div>`
            : `<div class="bridge-note-banner">${at('noClashes')}</div>`
        }
      </div>

      ${duel.agreements.length ? `
        <div class="aff-section">
          <div class="aff-section-head">
            <h3 class="inline-ico-text">${icon('check', { size: 17 })}<span>${at('agreesTitle')}</span></h3>
            <span>${at('agreesSub')}</span>
          </div>
          <div class="clash-grid">
            ${duel.agreements.map((c) => {
              const cv = safeUrl(c.coverUrl);
              return `
                <article class="clash-card agree">
                  <div class="hottake-poster" style="background:${safeColor(c.color)}">
                    ${cv ? `<img src="${esc(cv)}" alt="" loading="lazy" />` : esc(String(c.title || '').slice(0, 2).toUpperCase())}
                  </div>
                  <div style="min-width:0;">
                    <div style="font-weight:800;font-size:0.95rem;line-height:1.25;">${esc(c.title)}</div>
                    <div class="clash-duel-bar tabular-nums">
                      <div class="clash-side">
                        <span style="font-size:0.7rem;color:var(--text-muted);">${esc(String(pA.name || '').slice(0, 12))}</span>
                        <strong style="color:#6ee7b7;">${c.scoreA}/10</strong>
                      </div>
                      <span class="clash-delta inline-ico-text">${icon('check', { size: 11 })}</span>
                      <div class="clash-side" style="text-align:right;">
                        <span style="font-size:0.7rem;color:var(--text-muted);">${esc(String(pB.name || '').slice(0, 12))}</span>
                        <strong style="color:#6ee7b7;">${c.scoreB}/10</strong>
                      </div>
                    </div>
                  </div>
                </article>
              `;
            }).join('')}
          </div>
        </div>
      ` : ''}

      ${(duel.recForB.length || duel.recForA.length) ? `
        <div class="aff-section">
          <div class="aff-section-head"><h3 class="inline-ico-text">${icon('compass', { size: 17 })}<span>${at('recsTitle')}</span></h3></div>
          <div class="recs-two-col">
            <div class="dna-panel">
              <div style="font-weight:800;font-size:0.92rem;color:var(--amber-300);margin-bottom:12px;">${at('recFor', esc(pB.name), esc(pA.name))}</div>
              <div class="rec-mini-list">
                ${duel.recForB.map((r) => {
                  const cv = safeUrl(r.coverUrl);
                  return `
                    <div class="rec-mini-card">
                      <div class="rec-mini-poster">${cv ? `<img src="${esc(cv)}" alt="" loading="lazy" />` : ''}</div>
                      <div style="min-width:0;flex:1;">
                        <div style="font-weight:700;font-size:0.88rem;">${esc(r.title)}</div>
                        <div class="inline-ico-text tabular-nums" style="font-size:0.76rem;color:var(--amber-300);font-family:var(--font-mono);">${icon('star', { size: 11 })} ${r.userScore}/10</div>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
            <div class="dna-panel">
              <div style="font-weight:800;font-size:0.92rem;color:var(--amber-300);margin-bottom:12px;">${at('recFor', esc(pA.name), esc(pB.name))}</div>
              <div class="rec-mini-list">
                ${duel.recForA.map((r) => {
                  const cv = safeUrl(r.coverUrl);
                  return `
                    <div class="rec-mini-card">
                      <div class="rec-mini-poster">${cv ? `<img src="${esc(cv)}" alt="" loading="lazy" />` : ''}</div>
                      <div style="min-width:0;flex:1;">
                        <div style="font-weight:700;font-size:0.88rem;">${esc(r.title)}</div>
                        <div class="inline-ico-text tabular-nums" style="font-size:0.76rem;color:var(--amber-300);font-family:var(--font-mono);">${icon('star', { size: 11 })} ${r.userScore}/10</div>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          </div>
        </div>
      ` : ''}
    `;
  }

  function render() {
    if (!root) return;
    root.innerHTML = `
      <section class="aff-page">
        <div class="container">
          <div class="aff-header">
            <div>
              <span class="kicker"><span class="kicker-dot"></span>${at('kicker')}</span>
              <h1>${at('title')}</h1>
              <p>${at('sub')}</p>
            </div>
          </div>

          <div class="aff-mode-tabs" role="tablist">
            <button type="button" class="aff-mode-btn ${activeTab === 'duel' ? 'active' : ''}" role="tab" aria-selected="${activeTab === 'duel'}" data-aff-tab="duel">${icon('swords', { size: 15 })}<span>${at('tabDuel')}</span></button>
            <button type="button" class="aff-mode-btn ${activeTab === 'dna' ? 'active' : ''}" role="tab" aria-selected="${activeTab === 'dna'}" data-aff-tab="dna">${icon('dna', { size: 15 })}<span>${at('tabDna')}</span></button>
          </div>

          <div class="aff-slots-grid ${activeTab === 'dna' ? 'single' : ''}">
            ${renderSlotCard('a', activeTab === 'dna' ? at('slotSingle') : at('slotA'))}
            ${activeTab === 'duel' ? renderSlotCard('b', at('slotB')) : ''}
          </div>

          ${activeTab === 'duel' ? renderDuelReport() : renderDnaReport()}
        </div>
      </section>
    `;

    root.querySelectorAll('[data-aff-form]').forEach((form) => {
      const key = form.getAttribute('data-aff-form');
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        slots[key].input = root.querySelector(`#aff-in-${key}`)?.value.trim() || '';
        loadAniListSlot(key);
      });
      root.querySelector(`#aff-in-${key}`)?.addEventListener('input', (e) => {
        slots[key].input = e.target.value;
      });
    });

    root.querySelectorAll('[data-aff-file]').forEach((inp) => {
      const key = inp.getAttribute('data-aff-file');
      inp.addEventListener('change', (e) => {
        const f = e.target.files?.[0];
        if (f) loadFileSlot(key, f);
      });
    });
  }

  if (root) {
    root.addEventListener('click', (e) => {
      const tabBtn = e.target.closest('[data-aff-tab]');
      if (tabBtn) {
        activeTab = tabBtn.getAttribute('data-aff-tab') === 'dna' ? 'dna' : 'duel';
        render();
        return;
      }

      const extBtn = e.target.closest('[data-aff-ext]');
      if (extBtn) {
        loadExtensionSlot(extBtn.getAttribute('data-aff-ext'));
        return;
      }

      const srcBtn = e.target.closest('[data-aff-src]');
      if (srcBtn) {
        const [k, s] = srcBtn.getAttribute('data-aff-src').split(':');
        if (slots[k]) { slots[k].source = s; slots[k].error = ''; render(); }
        return;
      }

      const mtypeBtn = e.target.closest('[data-aff-mtype]');
      if (mtypeBtn) {
        const [k, mt] = mtypeBtn.getAttribute('data-aff-mtype').split(':');
        if (slots[k]) { slots[k].mediaType = mt; render(); }
        return;
      }

      const editBtn = e.target.closest('[data-aff-edit]');
      if (editBtn) {
        const k = editBtn.getAttribute('data-aff-edit');
        if (slots[k]) { slots[k].editing = true; slots[k].error = ''; render(); }
        return;
      }

      if (e.target.closest('[data-aff-png-dna]') && slots.a.profile) {
        downloadDnaPng(slots.a.profile, computeTasteDNA(slots.a.profile));
        showToast(at('copiedPng'));
        return;
      }

      if (e.target.closest('[data-aff-link-dna]') && slots.a.profile) {
        const p = slots.a.profile;
        const url = `${window.location.origin}${window.location.pathname}#/affinity?u=${encodeURIComponent(p.name)}&t=${p.mediaType}`;
        navigator.clipboard?.writeText(url).then(() => showToast(at('copiedLink'))).catch(() => showToast(at('copiedLink')));
        return;
      }

      if (e.target.closest('[data-aff-png-duel]') && slots.a.profile && slots.b.profile) {
        const duel = computeAffinityDuel(slots.a.profile, slots.b.profile);
        downloadDuelPng(slots.a.profile, slots.b.profile, duel, getVerdictLabel(duel.affinityPct));
        showToast(at('copiedPng'));
        return;
      }

      if (e.target.closest('[data-aff-link-duel]') && slots.a.profile && slots.b.profile) {
        const url = `${window.location.origin}${window.location.pathname}#/affinity?a=${encodeURIComponent(slots.a.profile.name)}&b=${encodeURIComponent(slots.b.profile.name)}&t=${slots.a.profile.mediaType}`;
        navigator.clipboard?.writeText(url).then(() => showToast(at('copiedLink'))).catch(() => showToast(at('copiedLink')));
        return;
      }

      if (e.target.closest('[data-aff-copy-discord]') && slots.a.profile && slots.b.profile) {
        const pA = slots.a.profile;
        const pB = slots.b.profile;
        const duel = computeAffinityDuel(pA, pB);
        const topClash = duel.clashes[0];
        const lines = [
          `Kuvio Affinity Duel: ${pA.name} x ${pB.name}`,
          `Compatibility: ${duel.affinityPct}% (${getVerdictLabel(duel.affinityPct)})`,
          at('duelShared', duel.sharedCount, duel.bothRatedCount),
          topClash ? `Top clash: ${topClash.title} (${pA.name} ${topClash.scoreA}/10 vs ${pB.name} ${topClash.scoreB}/10)` : '',
          `https://yanimakai.github.io/kuvio/#/affinity`
        ].filter(Boolean);
        navigator.clipboard?.writeText(lines.join('\n')).then(() => showToast(at('copiedSummary'))).catch(() => showToast(at('copiedSummary')));
      }
    });
  }

  onExtensionStatusChange(() => {
    if (root?.classList.contains('active')) render();
  });

  window.addEventListener('kuvio:open-submode', (e) => {
    if (e.detail?.route !== 'affinity') return;
    const mode = e.detail?.mode;
    if (mode === 'duel' || mode === 'dna') {
      activeTab = mode;
      if (root?.classList.contains('active')) render();
    }
  });

  return {
    mount() {
      const params = getHashParams();
      const tab = params.get('tab');
      if (tab === 'dna') activeTab = 'dna';
      else if (tab === 'duel') activeTab = 'duel';
      const rawU = params.get('u');
      const rawA = params.get('a');
      const rawB = params.get('b');
      const t = (params.get('t') || 'ANIME').toUpperCase() === 'MANGA' ? 'MANGA' : 'ANIME';
      if (rawA || rawB) {
        const a = sanitizeUsernameParam(rawA || '');
        const b = sanitizeUsernameParam(rawB || '');
        activeTab = 'duel';
        if (a && b) {
          slots.a.input = a; slots.a.mediaType = t;
          slots.b.input = b; slots.b.mediaType = t;
          loadAniListSlot('a');
          loadAniListSlot('b');
          return;
        }
        slots.a.error = at('errLink');
      }
      if (rawU) {
        const u = sanitizeUsernameParam(rawU);
        activeTab = 'dna';
        if (u) {
          slots.a.input = u; slots.a.mediaType = t;
          loadAniListSlot('a');
          return;
        }
        slots.a.error = at('errLink');
      }
      render();
    },
    rerender() {
      if (root?.classList.contains('active')) render();
    }
  };
}
