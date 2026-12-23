// Kuvio Daily: Phase 2 Master Engine v6 (6 Zero-Filler Studio Mini-Games)
// 1) Perso du Jour (50+ Anime/Manga Universes + My List)   2) Timeline (3 Lives)
// 3) Higher or Lower (1750+ Works / My List)               4) NoteGuessr (5 Rounds / 5000 pts)
// 5) Cover Tuiles HD (12-Tile Sharp Reveal)

import { getCachedCover, hydratePackCovers } from '../../data/daily-catalog.js?v=23';
import {
  UNIVERSES_CATALOG,
  getCachedUniverse,
  fetchUniverseCharacters
} from '../../data/universe-engine.js?v=23';
import {
  getMasterPool,
  getPoolStatus,
  ensureMasterPool,
  buildDailySubset,
  getSavedPersonalLibrary,
  clearPersonalLibrary,
  importFromAniList,
  importFromTrakt,
  importFromMalXml,
  importFromImdbCsv,
  importFromKuvioJson
} from '../../data/pool-engine.js?v=23';
import { getLang } from '../i18n.js?v=23';
import { icon } from '../icons.js?v=23';
import { getHashParams } from '../router.js?v=23';
import { isExtensionConnected, requestExtensionLibrary, toKuvioBackupJson, onExtensionStatusChange } from '../ext-bridge.js?v=23';
import { createBlindTestController } from './blindtest-view.js?v=23';
import { BLINDTEST_CATALOG } from '../../data/blindtest-engine.js?v=23';

const REROLL_PREFIX = 'kuvio_daily_reroll_v15_';

const HAIR_META = {
  black: { hex: '#1c1f26', fr: 'Noir', en: 'Black' },
  blonde: { hex: '#facc15', fr: 'Blond', en: 'Blonde' },
  brown: { hex: '#8b5a2b', fr: 'Brun', en: 'Brown' },
  white: { hex: '#e5e7eb', fr: 'Blanc', en: 'White' },
  red: { hex: '#dc2626', fr: 'Rouge', en: 'Red' },
  blue: { hex: '#3b82f6', fr: 'Bleu', en: 'Blue' },
  green: { hex: '#22c55e', fr: 'Vert', en: 'Green' },
  pink: { hex: '#f472b6', fr: 'Rose', en: 'Pink' },
  purple: { hex: '#a855f7', fr: 'Violet', en: 'Purple' },
  orange: { hex: '#f97316', fr: 'Orange', en: 'Orange' },
  grey: { hex: '#9ca3af', fr: 'Gris', en: 'Grey' },
  bald: { hex: '#d6b49c', fr: 'Chauve', en: 'Bald' }
};

const CLOSE_HAIR_PAIRS = new Set([
  'black:brown', 'black:grey', 'blonde:orange', 'blonde:white', 'white:grey',
  'red:orange', 'red:pink', 'red:brown', 'blue:green', 'blue:purple', 'pink:purple'
]);

function areHairColorsClose(a, b) {
  if (!a || !b || a === b) return false;
  return CLOSE_HAIR_PAIRS.has(`${a}:${b}`) || CLOSE_HAIR_PAIRS.has(`${b}:${a}`);
}

const DAILY_EPOCH = Date.UTC(2026, 11, 1);
const SAVE_PREFIX = 'kuvio_daily_state_v6_';
const STREAK_KEY = 'kuvio_daily_streaks_v6';
const BEST_KEY = 'kuvio_daily_best_v6';

const MONTHS_FR = ['', 'Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'];
const MONTHS_EN = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const DTEXT = {
  fr: {
    kicker: 'Kuvio Daily · 6 Mini-Jeux',
    title: 'Kuvio Daily',
    sub: 'Six mini-jeux quotidiens animé, manga et cinéma. Joue avec le catalogue ou ta propre liste.',
    modeUniverse: 'Perso du Jour',
    modeBlind: 'Blind Test',
    modeTimeline: 'Timeline',
    modeHL: 'Higher or Lower',
    modeNote: 'NoteGuessr',
    modeCover: 'Cover Tuiles',
    packAnime: 'Animé',
    packManga: 'Manga & Manhwa',
    packScreen: 'Films & Séries',
    packPersonal: 'Ma Liste',
    packAll: 'Mix Total',
    runDaily: 'Défi du jour',
    runPractice: 'Infini',
    newRound: 'Nouvelle manche',
    randomUniverse: 'Univers aléatoire',
    pool70: (total) => `Pool du jour : 70 / ${total}`,
    poolFull: (total) => `Hardcore : ${total}`,
    poolLoading: (n) => `Chargement (${n}...)`,
    streak: 'Streak',
    best: 'Record',
    score: 'Score',
    searchPh: 'Tape le nom d\'une œuvre...',
    searchCharPh: 'Tape le nom d\'un personnage de cet univers...',
    uClue1: 'Indice 1 · Bio caviardée',
    uClue2: 'Indice 2 · Portrait flouté',
    uClue3: 'Indice 3 · Structure du nom',
    unlockIn: (n) => `Dans ${n} essai${n > 1 ? 's' : ''}`,
    clickReveal: 'Révéler',
    wordsLbl: (n) => `${n} mot${n > 1 ? 's' : ''}`,
    colChar: 'Personnage',
    colRole: 'Rôle',
    colGender: 'Genre',
    colAge: 'Âge',
    colHair: 'Cheveux',
    colHeight: 'Taille',
    colApps: 'Apparitions',
    colRank: 'Rang Fans',
    colYear: 'Année',
    roleMain: 'Principal',
    roleSupp: 'Secondaire',
    legExact: 'Exact',
    legClose: 'Proche',
    legWrong: 'Différent',
    legArrows: '▲ Plus grand · ▼ Plus petit',
    wonTitle: 'Trouvé !',
    gaveUpTitle: 'La réponse était :',
    inTries: (n) => `En ${n} essai${n > 1 ? 's' : ''}`,
    shareBtn: 'Copier mon résultat',
    copiedToast: 'Résultat copié dans le presse-papiers !',
    nextGame: 'Mini-jeu suivant →',
    giveUp: 'Abandonner',
    tilesShown: (n) => `${n} / 12 tuiles révélées`,
    tilesClear: 'Affiche révélée !',
    uniToday: 'Univers du jour',
    uniPick: 'Univers :',
    uniDailyLocked: 'Univers fixé du jour',
    uniDailyReroll: 'Reroll (+1 essai)',
    uniRerollBadge: (n) => `${n} reroll${n > 1 ? 's' : ''} (+${n})`,
    inTriesWithReroll: (tot, r) => `En ${tot} essais (dont ${r} reroll${r > 1 ? 's' : ''})`,
    uniGoEndless: 'Choisir un autre univers',
    uniLoading: 'Chargement des 25 personnages depuis AniList...',
    uniErr: 'Impossible de charger les personnages de cet univers pour le moment.',
    uniPersonalEmpty: 'Importe d\'abord une liste AniList ou MAL XML dans « Ma Liste » pour tirer un univers de ta propre bibliothèque !',
    tlPrompt: 'Place cette œuvre au bon endroit sur la frise chronologique :',
    tlPlaceHere: 'Placer ici',
    tlOk: (t, y) => `Exact ! ${t} est bien sorti en ${y}.`,
    tlBad: (t, y) => `Raté ! ${t} est sorti en ${y} (-1 vie).`,
    tlOver: 'Partie terminée !',
    tlOverDesc: (s, b) => `Tu as placé ${s} œuvre${s > 1 ? 's' : ''} correctement (Record : ${b}).`,
    ngRound: (i) => `Manche ${i} / 5`,
    ngPrompt: 'Quelle est sa note communautaire moyenne ?',
    ngYourGuess: 'Ton estimation',
    ngSubmit: 'Valider ma note',
    ngNext: 'Manche suivante →',
    ngFinish: 'Voir mon bilan →',
    ngReal: 'Vraie note',
    ngDiff: 'Écart',
    ngSummaryTitle: 'Bilan NoteGuessr',
    hlMembers: 'Membres / Fans',
    hlScore: 'Note moyenne',
    hlHigher: '▲ Plus',
    hlLower: '▼ Moins',
    hlMembersUnit: 'membres',
    hlScoreUnit: 'sur 10',
    hlVsPrompt: 'a-t-il PLUS ou MOINS ?',
    hlOverTitle: 'Fin de la série !',
    hlDailyOverTitle: 'Défi du jour terminé (1 essai)',
    hlOverDesc: (s, b) => `Tu as enchaîné ${s} bonne${s > 1 ? 's' : ''} réponse${s > 1 ? 's' : ''} (Record : ${b}).`,
    hlReplay: 'Rejouer',
    hlPlayEndless: 'Continuer en Infini',
    hlShare: 'Copier mon score',
    nextDailyIn: 'Prochain défi dans',
    srcAnilistPh: 'Pseudo AniList (ex. Alex, Nao...)',
    srcTraktPh: 'Pseudo Trakt.tv public',
    srcLoad: 'Importer',
    srcLoading: 'Import...',
    srcFileBtn: 'Choisir le fichier',
    srcMalHelp: 'Exporte ta liste sur myanimelist.net/panel.php?go=export puis importe le fichier .xml ici.',
    srcImdbHelp: 'Exporte tes notes/watchlist IMDb en .csv puis importe le fichier ici.',
    srcKuvioHelp: 'Exporte ton backup JSON depuis les Paramètres de l\'extension Kuvio puis importe-le ici !',
    srcLoaded: (src, lbl, n) => `${src} · ${lbl} (${n} œuvres)`,
    srcChange: 'Changer de source',
    srcClear: 'Effacer',
    srcEmptyPrompt: 'Importe ta liste AniList, Trakt, MyAnimeList (XML), IMDb (CSV) ou un backup Kuvio ci-dessus !',
    errNotFound: 'Compte introuvable ou profil privé.',
    errFew: 'Il faut au moins 4 œuvres vues/lues dans cette liste pour jouer.',
    errFile: 'Format de fichier non reconnu.',
    errApi: 'Impossible de contacter le service pour le moment.',
    extStrip: '<strong>Tu regardes ou lis ces œuvres ?</strong> L\'extension gratuite Kuvio sauvegarde automatiquement tes chapitres, épisodes et films en arrière-plan.',
    extBtn: 'Installer Kuvio'
  },
  en: {
    kicker: 'Kuvio Daily · 6 Mini-Games',
    title: 'Kuvio Daily',
    sub: 'Six daily mini-games across anime, manga and screen. Play the catalog or your own list.',
    modeUniverse: 'Daily Character',
    modeBlind: 'Blind Test',
    modeTimeline: 'Timeline',
    modeHL: 'Higher or Lower',
    modeNote: 'NoteGuessr',
    modeCover: 'Tile Cover',
    packAnime: 'Anime',
    packManga: 'Manga & Manhwa',
    packScreen: 'Movies & TV',
    packPersonal: 'My List',
    packAll: 'All Mix',
    runDaily: 'Daily Puzzle',
    runPractice: 'Endless',
    newRound: 'New Round',
    randomUniverse: 'Random Universe',
    pool70: (total) => `Today's Pool: 70 / ${total}`,
    poolFull: (total) => `Hardcore: ${total}`,
    poolLoading: (n) => `Loading (${n}...)`,
    streak: 'Streak',
    best: 'Best',
    score: 'Score',
    searchPh: 'Type any title...',
    searchCharPh: 'Type a character from this universe...',
    uClue1: 'Clue 1 · Redacted Bio',
    uClue2: 'Clue 2 · Blurred Portrait',
    uClue3: 'Clue 3 · Name Structure',
    unlockIn: (n) => `In ${n} guess${n > 1 ? 'es' : ''}`,
    clickReveal: 'Reveal',
    wordsLbl: (n) => `${n} word${n > 1 ? 's' : ''}`,
    colChar: 'Character',
    colRole: 'Role',
    colGender: 'Gender',
    colAge: 'Age',
    colHair: 'Hair',
    colHeight: 'Height',
    colApps: 'Appearances',
    colRank: 'Fan Rank',
    colYear: 'Year',
    roleMain: 'Main',
    roleSupp: 'Supporting',
    legExact: 'Exact',
    legClose: 'Close',
    legWrong: 'Miss',
    legArrows: '▲ Higher · ▼ Lower',
    wonTitle: 'Solved!',
    gaveUpTitle: 'The answer was:',
    inTries: (n) => `In ${n} guess${n > 1 ? 'es' : ''}`,
    shareBtn: 'Copy Result',
    copiedToast: 'Result copied to clipboard!',
    nextGame: 'Next Mini-Game →',
    giveUp: 'Give Up',
    tilesShown: (n) => `${n} / 12 tiles revealed`,
    tilesClear: 'Cover revealed!',
    uniToday: 'Today\'s Universe',
    uniPick: 'Universe:',
    uniDailyLocked: 'Daily universe locked',
    uniDailyReroll: 'Reroll (+1 try)',
    uniRerollBadge: (n) => `${n} reroll${n > 1 ? 's' : ''} (+${n})`,
    inTriesWithReroll: (tot, r) => `In ${tot} guesses (incl. ${r} reroll${r > 1 ? 's' : ''})`,
    uniGoEndless: 'Pick another universe',
    uniLoading: 'Loading top 25 characters from AniList...',
    uniErr: 'Could not load characters for this universe right now.',
    uniPersonalEmpty: 'Import an AniList or MAL XML list in "My List" first to pick a universe from your own library!',
    tlPrompt: 'Place this work at the right spot on the chronological timeline:',
    tlPlaceHere: 'Place here',
    tlOk: (t, y) => `Correct! ${t} came out in ${y}.`,
    tlBad: (t, y) => `Miss! ${t} came out in ${y} (-1 life).`,
    tlOver: 'Game Over!',
    tlOverDesc: (s, b) => `You placed ${s} work${s > 1 ? 's' : ''} accurately (Personal Best: ${b}).`,
    ngRound: (i) => `Round ${i} / 5`,
    ngPrompt: 'What is its community average rating?',
    ngYourGuess: 'Your estimate',
    ngSubmit: 'Lock In Rating',
    ngNext: 'Next Round →',
    ngFinish: 'See Final Score →',
    ngReal: 'Actual rating',
    ngDiff: 'Delta',
    ngSummaryTitle: 'NoteGuessr Summary',
    hlMembers: 'Members / Fans',
    hlScore: 'Average Rating',
    hlHigher: '▲ Higher',
    hlLower: '▼ Lower',
    hlMembersUnit: 'members',
    hlScoreUnit: 'out of 10',
    hlVsPrompt: 'HIGHER or LOWER?',
    hlOverTitle: 'Streak Over!',
    hlDailyOverTitle: 'Daily Run Complete (1 Try)',
    hlOverDesc: (s, b) => `You scored ${s} in a row (Personal Best: ${b}).`,
    hlReplay: 'Play Again',
    hlPlayEndless: 'Play Endless',
    hlShare: 'Copy Score',
    nextDailyIn: 'Next puzzle in',
    srcAnilistPh: 'AniList username (e.g. Alex, Nao...)',
    srcTraktPh: 'Public Trakt.tv username',
    srcLoad: 'Import',
    srcLoading: 'Importing...',
    srcFileBtn: 'Choose file',
    srcMalHelp: 'Export your list at myanimelist.net/panel.php?go=export and drop the .xml file here.',
    srcImdbHelp: 'Export your IMDb ratings or watchlist as .csv and upload it here.',
    srcKuvioHelp: 'Export your JSON backup from Kuvio Extension Settings and drop it here!',
    srcLoaded: (src, lbl, n) => `${src} · ${lbl} (${n} works)`,
    srcChange: 'Switch source',
    srcClear: 'Clear',
    srcEmptyPrompt: 'Import your AniList, Trakt, MyAnimeList (XML), IMDb (CSV) or Kuvio backup above!',
    errNotFound: 'Account not found or profile is private.',
    errFew: 'Need at least 4 watched/read entries in this list to play.',
    errFile: 'Unrecognized file format.',
    errApi: 'Could not reach the service right now.',
    extStrip: '<strong>Reading or watching these works?</strong> The free Kuvio browser extension tracks every chapter, episode and movie automatically.',
    extBtn: 'Install Kuvio'
  }
};

function dt(key, ...args) {
  const lang = getLang();
  const val = DTEXT[lang]?.[key] ?? DTEXT.en[key];
  return typeof val === 'function' ? val(...args) : val;
}

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeHttpUrl(raw) {
  if (!raw || typeof raw !== 'string') return '';
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : '';
  } catch {
    return '';
  }
}

function safeColor(raw, fallback = '#1e293b') {
  const s = String(raw || '').trim();
  return /^#[0-9a-fA-F]{3,8}$/.test(s) ? s : fallback;
}

function formatLocalDateKey(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getUtcDateInfo() {
  const now = new Date();
  const y = now.getFullYear();
  const mo = now.getMonth();
  const day = now.getDate();
  const key = formatLocalDateKey(now);
  const todayLocal = Date.UTC(y, mo, day);
  const dayNum = Math.max(1, Math.floor((todayLocal - DAILY_EPOCH) / 86400000) + 1);
  return { key, dayNum };
}

function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getCountdownToMidnightUtc() {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const diff = Math.max(0, Math.floor((next.getTime() - now.getTime()) / 1000));
  return `${String(Math.floor(diff / 3600)).padStart(2, '0')}:${String(Math.floor((diff % 3600) / 60)).padStart(2, '0')}:${String(diff % 60).padStart(2, '0')}`;
}

function formatNumber(n) {
  return new Intl.NumberFormat(getLang() === 'fr' ? 'fr-FR' : 'en-US').format(n);
}

function getStreaks() {
  try { return JSON.parse(localStorage.getItem(STREAK_KEY) || '{}'); } catch { return {}; }
}

function recordDailyWin(modeKey, packId) {
  const { key } = getUtcDateInfo();
  const streaks = getStreaks();
  const k = `${modeKey}_${packId}`;
  const entry = streaks[k] || { count: 0, lastDate: '' };
  if (entry.lastDate === key) return entry.count;
  const yest = new Date();
  yest.setDate(yest.getDate() - 1);
  const yKey = formatLocalDateKey(yest);
  entry.count = entry.lastDate === yKey ? entry.count + 1 : 1;
  entry.lastDate = key;
  streaks[k] = entry;
  try { localStorage.setItem(STREAK_KEY, JSON.stringify(streaks)); } catch {}
  return entry.count;
}

function getBestScore(key) {
  try { return Number(JSON.parse(localStorage.getItem(BEST_KEY) || '{}')[key]) || 0; } catch { return 0; }
}

function saveBestScore(key, score) {
  try {
    const obj = JSON.parse(localStorage.getItem(BEST_KEY) || '{}');
    if (score > (Number(obj[key]) || 0)) {
      obj[key] = score;
      localStorage.setItem(BEST_KEY, JSON.stringify(obj));
    }
  } catch {}
}

function evaluateUniverseCharGuess(guess, target) {
  const roleState = guess.role === target.role ? 'exact' : 'wrong';
  const gKnown = guess.gender && guess.gender !== 'Unknown';
  const tKnown = target.gender && target.gender !== 'Unknown';
  const genderState = !gKnown || !tKnown ? 'unknown' : guess.gender === target.gender ? 'exact' : 'wrong';

  let ageState = 'unknown';
  let ageArrow = '';
  if (guess.age !== null && target.age !== null) {
    const diff = target.age - guess.age;
    ageState = diff === 0 ? 'exact' : Math.abs(diff) <= 3 ? 'close' : 'wrong';
    ageArrow = diff === 0 ? '' : diff > 0 ? '▲' : '▼';
  }

  let hairState = 'unknown';
  if (guess.hairColor && target.hairColor) {
    if (guess.hairColor === target.hairColor) hairState = 'exact';
    else if (areHairColorsClose(guess.hairColor, target.hairColor)) hairState = 'close';
    else hairState = 'wrong';
  }

  let heightState = 'unknown';
  let heightArrow = '';
  if (guess.heightCm !== null && guess.heightCm !== undefined && target.heightCm !== null && target.heightCm !== undefined) {
    const diff = target.heightCm - guess.heightCm;
    heightState = diff === 0 ? 'exact' : Math.abs(diff) <= 8 ? 'close' : 'wrong';
    heightArrow = diff === 0 ? '' : diff > 0 ? '▲' : '▼';
  }

  const gApps = Number(guess.appearances) || 1;
  const tApps = Number(target.appearances) || 1;
  const appsDiff = tApps - gApps;
  const appsState = appsDiff === 0 ? 'exact' : Math.abs(appsDiff) <= 2 ? 'close' : 'wrong';
  const appsArrow = appsDiff === 0 ? '' : appsDiff > 0 ? '▲' : '▼';

  const rankDiff = guess.rank - target.rank;
  const rankState = rankDiff === 0 ? 'exact' : Math.abs(rankDiff) <= 3 ? 'close' : 'wrong';
  const rankArrow = rankDiff === 0 ? '' : rankDiff > 0 ? '▲' : '▼';

  return {
    role: { state: roleState },
    gender: { state: genderState },
    age: { state: ageState, arrow: ageArrow },
    hair: { state: hairState },
    height: { state: heightState, arrow: heightArrow },
    apps: { state: appsState, arrow: appsArrow },
    rank: { state: rankState, arrow: rankArrow }
  };
}

function structureHint(title) {
  const words = title.trim().split(/\s+/);
  const firstLetter = title.trim()[0]?.toUpperCase() || '?';
  return `"${firstLetter}..." · ${dt('wordsLbl', words.length)}`;
}

function formatRedactedHtml(text) {
  const safe = String(text || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return safe.replace(/████/g, '<span class="redacted-block">████</span>');
}

function renderWorkThumb(item, cls) {
  const url = safeHttpUrl(getCachedCover(item));
  const bg = safeColor(item.color);
  if (url) return `<div class="${cls}" style="background:${bg}"><img src="${esc(url)}" alt="" loading="lazy" /></div>`;
  return `<div class="${cls}" style="background:${bg}">${esc((item.title || '?').slice(0, 2).toUpperCase())}</div>`;
}

function renderCharThumb(ch, cls) {
  const url = safeHttpUrl(ch.imageUrl || '');
  const bg = safeColor(ch.color);
  if (url) return `<div class="${cls}" style="background:${bg}"><img src="${esc(url)}" alt="" loading="lazy" /></div>`;
  return `<div class="${cls}" style="background:${bg}">${esc((ch.name || '?').slice(0, 2).toUpperCase())}</div>`;
}

function getRevealedTileIndices(targetId, wrongCount, finished) {
  if (finished) return new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  const rng = mulberry32(hashSeed(`kuvio:tiles:v7:${targetId}`));
  const shuffle = (arr) => {
    const out = [...arr];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  // Reveal middle artwork slices first so top/bottom title logos don't spoil turn 1
  const middle = shuffle([3, 4, 5, 6, 7, 8]);
  const edges = shuffle([0, 1, 2, 9, 10, 11]);
  const order = [...middle.slice(0, 4), ...shuffle([...middle.slice(4), ...edges])];
  const count = Math.min(12, 2 + wrongCount * 2);
  return new Set(order.slice(0, count));
}

function getCoverTileFilter(wrongCount, finished) {
  if (finished || wrongCount >= 5) return { filter: 'none', scale: '1' };
  const steps = [
    { filter: 'blur(4.6px) saturate(0.55) contrast(1.08)', scale: '1.06' },
    { filter: 'blur(3.3px) saturate(0.68) contrast(1.05)', scale: '1.05' },
    { filter: 'blur(2.2px) saturate(0.8) contrast(1.03)', scale: '1.04' },
    { filter: 'blur(1.3px) saturate(0.9)', scale: '1.02' },
    { filter: 'blur(0.6px) saturate(0.96)', scale: '1.01' }
  ];
  return steps[Math.min(wrongCount, steps.length - 1)];
}

export function createDailyController(showToast) {
  const root = document.getElementById('route-daily');
  // Perso du Jour is now the flagship default mode!
  let mode = 'universe'; // 'universe' | 'timeline' | 'hl' | 'note' | 'cover'
  let pack = 'anime'; // 'anime' | 'manga' | 'screen' | 'personal' | 'all'
  let runType = 'daily';
  let poolScope = 'deck70';
  let openPackPanel = false;
  let hlMetric = 'members';

  // Personal Multi-Tracker State
  const savedPers = getSavedPersonalLibrary();
  let personalMeta = savedPers?.meta || null;
  let personalItems = savedPers?.items || [];
  let trackerSource = 'anilist';
  let trackerInput = '';
  let trackerSubType = 'ANIME';
  let trackerLoading = false;
  let trackerError = '';
  let trackerEditing = !personalItems.length;

  // Universe Character of the Day state
  let customUniverseId = null;
  let universeLoading = false;
  let universeError = '';
  let activeUniverseData = null;

  const sessions = new Map();
  let hlState = null;
  let tlState = null;
  let ngState = null;

  const blindTest = createBlindTestController({
    showToast,
    getUtcDateInfo,
    getCountdown: getCountdownToMidnightUtc,
    getPersonalItems: () => personalItems
  });

  let searchQuery = '';
  let highlightIdx = 0;
  let countdownTimer = null;

  function normalizePackForMode() {
    if (mode === 'universe' && !['anime', 'manga', 'personal'].includes(pack)) pack = 'anime';
    if (mode === 'blindtest' && !['anime', 'personal'].includes(pack)) pack = 'anime';
    if (mode !== 'hl' && pack === 'all') pack = 'anime';
  }

  function getUniverseListForPack() {
    if (pack === 'personal') {
      return personalItems
        .filter((it) => it.anilistId)
        .slice(0, 80)
        .map((it) => ({ id: `up_${it.anilistId}`, anilistId: it.anilistId, title: it.title, type: 'ANIME' }));
    }
    return UNIVERSES_CATALOG[pack === 'manga' ? 'manga' : 'anime'];
  }

  function getDailyRerollState() {
    const { key } = getUtcDateInfo();
    try {
      const raw = localStorage.getItem(`${REROLL_PREFIX}${pack}_${key}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.count === 'number') return parsed;
      }
    } catch {}
    return { count: 0, universeId: null };
  }

  function saveDailyRerollState(obj) {
    const { key } = getUtcDateInfo();
    try { localStorage.setItem(`${REROLL_PREFIX}${pack}_${key}`, JSON.stringify(obj)); } catch {}
  }

  function getSelectedUniverse() {
    const list = getUniverseListForPack();
    if (!list.length) return null;
    if (runType === 'practice' && customUniverseId) {
      const found = list.find((u) => String(u.anilistId) === String(customUniverseId));
      if (found) return found;
    }
    if (runType === 'daily') {
      const rr = getDailyRerollState();
      if (rr.universeId) {
        const found = list.find((u) => String(u.anilistId) === String(rr.universeId));
        if (found) return found;
      }
    }
    const { key } = getUtcDateInfo();
    const idx = hashSeed(`kuvio:universe:v6:${pack}:${key}`) % list.length;
    return list[idx];
  }

  async function ensureActiveUniverse() {
    const u = getSelectedUniverse();
    if (!u) {
      activeUniverseData = null;
      return;
    }
    const cached = getCachedUniverse(u.anilistId);
    if (cached) {
      activeUniverseData = cached;
      universeLoading = false;
      universeError = '';
      return;
    }
    universeLoading = true;
    universeError = '';
    render();
    try {
      activeUniverseData = await fetchUniverseCharacters(u);
    } catch {
      universeError = dt('uniErr');
      activeUniverseData = null;
    } finally {
      universeLoading = false;
      if (root?.classList.contains('active') && mode === 'universe') render();
    }
  }

  function effectivePackId() {
    if (mode === 'universe') return `uni_${pack}_${activeUniverseData?.anilistId || '0'}`;
    if (pack === 'personal') return `personal_${(personalMeta?.source || 'none').toLowerCase()}_${(personalMeta?.label || '').toLowerCase()}`;
    return `${pack}_${poolScope}`;
  }

  function getActiveWorkPool() {
    if (pack === 'personal') return personalItems;
    const master = getMasterPool(pack);
    if (mode === 'hl' || mode === 'timeline' || mode === 'note' || poolScope === 'full') return master;
    const { key } = getUtcDateInfo();
    return buildDailySubset(master, pack, key, 70);
  }

  function pickDailyTarget(items) {
    const { key } = getUtcDateInfo();
    const pId = effectivePackId();
    const idx = hashSeed(`kuvio:v6:${mode}:${pId}:${key}`) % items.length;
    return items[idx];
  }

  function pickRandomTarget(items, excludeId = null) {
    const pool = items.filter((i) => i.id !== excludeId);
    return pool[Math.floor(Math.random() * pool.length)] || items[0];
  }

  function sessionKey() {
    const { key } = getUtcDateInfo();
    const pId = effectivePackId();
    return runType === 'daily' ? `daily:${mode}:${pId}:${key}` : `practice:${mode}:${pId}`;
  }

  function loadOrCreateSession(forceNewPractice = false) {
    const items = mode === 'universe' ? (activeUniverseData?.characters || []) : getActiveWorkPool();
    if (!items.length) return null;

    const sKey = sessionKey();
    if (!forceNewPractice && sessions.has(sKey)) {
      const existing = sessions.get(sKey);
      if (existing.guesses.length === 0 && runType === 'daily' && !items.some((x) => x.id === existing.target.id)) {
        existing.target = pickDailyTarget(items);
      }
      return existing;
    }

    if (runType === 'daily') {
      try {
        const raw = localStorage.getItem(SAVE_PREFIX + sKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          const lookup = mode === 'universe' ? items : (pack === 'personal' ? personalItems : getMasterPool(pack));
          const target = lookup.find((i) => i.id === parsed.targetId) || pickDailyTarget(items);
          const guesses = (parsed.guessIds || []).map((id) => lookup.find((i) => i.id === id)).filter(Boolean);
          const sess = { target, guesses, won: Boolean(parsed.won), gaveUp: Boolean(parsed.gaveUp), revealedClues: parsed.revealedClues || {}, lastAddedId: null };
          sessions.set(sKey, sess);
          return sess;
        }
      } catch {}
    }

    const prevTargetId = sessions.get(sKey)?.target?.id || null;
    const target = runType === 'daily' ? pickDailyTarget(items) : pickRandomTarget(items, prevTargetId);
    const sess = { target, guesses: [], won: false, gaveUp: false, revealedClues: {}, lastAddedId: null };
    sessions.set(sKey, sess);
    return sess;
  }

  function persistSession(sess) {
    if (runType !== 'daily' || !sess) return;
    try {
      localStorage.setItem(
        SAVE_PREFIX + sessionKey(),
        JSON.stringify({ targetId: sess.target.id, guessIds: sess.guesses.map((g) => g.id), won: sess.won, gaveUp: sess.gaveUp, revealedClues: sess.revealedClues })
      );
    } catch {}
  }

  // --- Timeline State ---
  function initTimeline(reset = false) {
    const items = getActiveWorkPool().filter((x) => Number(x.year) >= 1970);
    if (items.length < 6) return null;
    const { key } = getUtcDateInfo();
    const stateKey = `tl_${pack}_${runType === 'daily' ? key : 'inf'}`;
    if (!reset && tlState && tlState.key === stateKey) return tlState;

    const pool = [...items].sort((a, b) => String(a.id).localeCompare(String(b.id)));
    const rng = runType === 'daily' ? mulberry32(hashSeed(`kuvio:tl:${pack}:${key}`)) : Math.random;
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }

    tlState = {
      key: stateKey,
      bestKey: `tl_${pack}`,
      deck: pool.slice(2),
      placed: [pool[0]],
      current: pool[1],
      lives: 3,
      score: 0,
      best: getBestScore(`tl_${pack}`),
      feedback: null,
      over: false
    };
    return tlState;
  }

  function placeTimelineCard(slotIndex) {
    const st = initTimeline();
    if (!st || st.over || !st.current) return;
    const card = st.current;
    const prev = slotIndex > 0 ? st.placed[slotIndex - 1] : null;
    const next = slotIndex < st.placed.length ? st.placed[slotIndex] : null;
    const isOk = (!prev || card.year >= prev.year) && (!next || card.year <= next.year);

    if (isOk) {
      st.placed.splice(slotIndex, 0, card);
      st.score += 1;
      if (st.score > st.best) { st.best = st.score; saveBestScore(st.bestKey, st.best); }
      st.feedback = { ok: true, text: dt('tlOk', card.title, card.year), itemId: card.id };
    } else {
      st.lives -= 1;
      let trueIdx = st.placed.findIndex((p) => p.year > card.year);
      if (trueIdx === -1) trueIdx = st.placed.length;
      st.placed.splice(trueIdx, 0, card);
      st.feedback = { ok: false, text: dt('tlBad', card.title, card.year), itemId: card.id };
    }

    if (st.lives <= 0 || !st.deck.length) { st.over = true; st.current = null; }
    else st.current = st.deck.shift();
    render();
  }

  // --- NoteGuessr State ---
  function initNoteGuessr(reset = false) {
    const items = getActiveWorkPool().filter((x) => Number(x.score) >= 5.0 && Number(x.score) <= 10.0);
    if (items.length < 5) return null;
    const { key } = getUtcDateInfo();
    const stateKey = `ng_${pack}_${runType === 'daily' ? key : 'inf'}`;
    if (!reset && ngState && ngState.key === stateKey) return ngState;

    const pool = [...items].sort((a, b) => String(a.id).localeCompare(String(b.id)));
    const rng = runType === 'daily' ? mulberry32(hashSeed(`kuvio:ng:${pack}:${key}`)) : Math.random;
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }

    ngState = {
      key: stateKey,
      bestKey: `ng_${pack}`,
      rounds: pool.slice(0, 5),
      idx: 0,
      guessVal: 8.0,
      locked: false,
      history: [],
      totalScore: 0,
      best: getBestScore(`ng_${pack}`),
      finished: false
    };
    return ngState;
  }

  function lockNoteGuess() {
    const st = initNoteGuessr();
    if (!st || st.locked || st.finished) return;
    const cur = st.rounds[st.idx];
    const diff = Number(Math.abs(cur.score - st.guessVal).toFixed(1));
    const pts = Math.max(0, Math.round(1000 * (1 - diff / 2.0)));
    st.locked = true;
    st.totalScore += pts;
    st.history.push({ item: cur, guess: st.guessVal, actual: cur.score, diff, pts });
    if (st.idx === 4 && st.totalScore > st.best) { st.best = st.totalScore; saveBestScore(st.bestKey, st.best); }
    render();
  }

  function nextNoteRound() {
    const st = initNoteGuessr();
    if (!st || !st.locked) return;
    if (st.idx >= 4) st.finished = true;
    else { st.idx += 1; st.guessVal = 8.0; st.locked = false; }
    render();
  }

  function getConsistentHLPool() {
    const items = getActiveWorkPool();
    if (hlMetric === 'members' && (pack === 'anime' || pack === 'manga')) {
      const anilistOnly = items.filter((x) => x.curatedScale === 'anilist' && x.members > 0);
      if (anilistOnly.length >= 20) return anilistOnly;
      const malOnly = items.filter((x) => x.curatedScale === 'mal' && x.members > 0);
      if (malOnly.length >= 2) return malOnly;
    }
    return items;
  }

  // --- Higher or Lower State (Daily 1-try locked + Endless unlimited) ---
  function initHL(reset = false) {
    const items = getConsistentHLPool();
    if (items.length < 2) return null;
    const { key: dayKey } = getUtcDateInfo();
    const bestKey = `hl_${effectivePackId()}_${hlMetric}`;
    const stateKey = runType === 'daily' ? `daily_${bestKey}_${dayKey}` : `inf_${bestKey}`;
    if (!reset && hlState && hlState.stateKey === stateKey) return hlState;

    if (runType === 'daily') {
      try {
        const raw = localStorage.getItem(SAVE_PREFIX + stateKey);
        if (raw) {
          const saved = JSON.parse(raw);
          if (saved && saved.over) {
            hlState = {
              stateKey,
              key: bestKey,
              pool: [],
              cursor: 0,
              left: { title: saved.leftTitle || '?', color: '#1e293b', members: 0, score: 0 },
              right: { title: saved.rightTitle || '?', color: '#1e293b', members: 0, score: 0 },
              savedLeftVal: saved.leftVal,
              savedRightVal: saved.rightVal,
              streak: Number(saved.streak) || 0,
              best: Math.max(Number(saved.streak) || 0, getBestScore(bestKey)),
              phase: 'over',
              result: 'wrong',
              isDaily: true
            };
            return hlState;
          }
        }
      } catch {}
    }

    const pool = [...items].sort((a, b) => String(a.id).localeCompare(String(b.id)));
    const rng = runType === 'daily' ? mulberry32(hashSeed(`kuvio:hl:v8:${bestKey}:${dayKey}`)) : Math.random;
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    hlState = {
      stateKey,
      key: bestKey,
      pool,
      cursor: 1,
      left: pool[0],
      right: pool[1],
      streak: 0,
      best: getBestScore(bestKey),
      phase: 'ask',
      result: null,
      isDaily: runType === 'daily'
    };
    return hlState;
  }

  function pickNextHLItem(st) {
    st.cursor += 1;
    if (st.cursor >= st.pool.length) {
      const pool = [...getConsistentHLPool()];
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      st.pool = pool.filter((x) => x.id !== st.right.id);
      st.cursor = 0;
    }
    return st.pool[st.cursor];
  }

  function getFilteredOptions(sess) {
    const guessedIds = new Set(sess.guesses.map((g) => g.id));
    const q = searchQuery.trim().toLowerCase();
    if (mode === 'universe') {
      return (activeUniverseData?.characters || [])
        .filter((ch) => !guessedIds.has(ch.id))
        .filter((ch) => !q || ch.name.toLowerCase().includes(q) || (ch.aliases || []).some((a) => a.toLowerCase().includes(q)))
        .slice(0, 9);
    }
    return getActiveWorkPool()
      .filter((it) => !guessedIds.has(it.id))
      .filter((it) => !q || it.title.toLowerCase().includes(q) || (it.creator || '').toLowerCase().includes(q) || (it.aliases || []).some((a) => a.toLowerCase().includes(q)))
      .slice(0, 9);
  }

  function submitGuess(item) {
    const sess = loadOrCreateSession();
    if (!sess || sess.won || sess.gaveUp) return;
    if (sess.guesses.some((g) => g.id === item.id)) return;
    sess.guesses.unshift(item);
    sess.lastAddedId = item.id;
    searchQuery = '';
    highlightIdx = 0;
    if (item.id === sess.target.id) {
      sess.won = true;
      if (runType === 'daily') recordDailyWin(mode, effectivePackId());
    }
    persistSession(sess);
    render();
  }

  function handleError(err) {
    if (err.message === 'USER_NOT_FOUND') trackerError = dt('errNotFound');
    else if (err.message === 'TOO_FEW_ITEMS') trackerError = dt('errFew');
    else if (err.message === 'INVALID_FILE') trackerError = dt('errFile');
    else trackerError = dt('errApi');
  }

  async function runUsernameImport() {
    if (!trackerInput.trim()) return;
    trackerLoading = true;
    trackerError = '';
    render();
    try {
      const res = trackerSource === 'trakt'
        ? await importFromTrakt(trackerInput, trackerSubType === 'movies' ? 'movies' : 'shows')
        : await importFromAniList(trackerInput, trackerSubType === 'MANGA' ? 'MANGA' : 'ANIME');
      personalMeta = res.meta;
      personalItems = res.items;
      trackerEditing = false;
      hlState = null; tlState = null; ngState = null; customUniverseId = null;
      showToast(dt('srcLoaded', personalMeta.source, personalMeta.label, personalMeta.count));
      if (mode === 'universe') await ensureActiveUniverse();
    } catch (err) {
      handleError(err);
    } finally {
      trackerLoading = false;
      render();
    }
  }

  async function runExtensionImport() {
    trackerLoading = true;
    trackerError = '';
    render();
    try {
      const { bookmarks, username } = await requestExtensionLibrary();
      const res = await importFromKuvioJson(toKuvioBackupJson(bookmarks, username));
      personalMeta = { ...res.meta, source: 'Kuvio Extension' };
      personalItems = res.items;
      trackerEditing = false;
      hlState = null; tlState = null; ngState = null; customUniverseId = null;
      showToast(dt('srcLoaded', personalMeta.source, personalMeta.label, personalMeta.count));
      if (mode === 'universe') await ensureActiveUniverse();
    } catch (err) {
      if (err?.message === 'EXT_NOT_INSTALLED') {
        showToast(getLang() === 'fr'
          ? 'Extension Kuvio v1.0.1+ non détectée. Utilise l\'onglet Backup Kuvio (JSON) ou installe l\'extension.'
          : 'Kuvio Extension v1.0.1+ not detected. Use Backup Kuvio (JSON) or install the extension.');
      } else {
        handleError(err);
      }
    } finally {
      trackerLoading = false;
      render();
    }
  }

  async function runFileImport(file) {
    if (!file) return;
    trackerLoading = true;
    trackerError = '';
    render();
    try {
      const text = await file.text();
      const res = trackerSource === 'mal'
        ? await importFromMalXml(text)
        : trackerSource === 'imdb'
          ? await importFromImdbCsv(text)
          : await importFromKuvioJson(text);
      personalMeta = res.meta;
      personalItems = res.items;
      trackerEditing = false;
      hlState = null; tlState = null; ngState = null; customUniverseId = null;
      showToast(dt('srcLoaded', personalMeta.source, personalMeta.label, personalMeta.count));
      if (mode === 'universe') await ensureActiveUniverse();
    } catch (err) {
      handleError(err);
    } finally {
      trackerLoading = false;
      render();
    }
  }

  function buildShareText(sess) {
    const { dayNum } = getUtcDateInfo();
    const url = 'https://yanimakai.github.io/kuvio/#/daily';
    const packName = pack === 'personal' ? (personalMeta?.source || 'My List') : pack === 'anime' ? dt('packAnime') : pack === 'manga' ? dt('packManga') : dt('packScreen');

    if (mode === 'timeline') {
      const st = initTimeline();
      return `Kuvio Timeline #${dayNum} (${packName})\nScore: ${st.score} (Best: ${st.best})\n${url}`;
    }
    if (mode === 'note') {
      const st = initNoteGuessr();
      return `Kuvio NoteGuessr #${dayNum} (${packName})\n${st.totalScore} / 5 000 pts\n${url}`;
    }
    if (mode === 'hl') {
      const st = initHL();
      return `Kuvio Higher or Lower (${packName})\nStreak: ${st.streak} (Best: ${st.best})\n${url}`;
    }
    if (mode === 'universe') {
      const rrCount = runType === 'daily' ? getDailyRerollState().count : 0;
      const totalTries = sess.guesses.length + rrCount;
      const rows = [...sess.guesses].reverse().map((g) => {
        const ev = evaluateUniverseCharGuess(g, sess.target);
        const sq = (s) => (s === 'exact' ? '🟩' : s === 'close' ? '🟧' : '🟥');
        return [ev.role.state, ev.gender.state, ev.age.state, ev.hair.state, ev.height.state, ev.rank.state].map(sq).join('');
      });
      const tryStr = rrCount > 0 ? `${totalTries} tries (${rrCount} reroll)` : `${totalTries} tries`;
      return `Kuvio Daily Character #${dayNum} (${activeUniverseData?.title || ''})\n${sess.won ? tryStr : 'X'}\n${rows.join('\n')}\n${url}`;
    }
    const bar = sess.guesses.slice().reverse().map((g) => (g.id === sess.target.id ? '🟩' : '🟥')).join('');
    return `Kuvio Tile Cover #${dayNum} (${packName})\n${sess.won ? `${sess.guesses.length} tries ${bar}` : 'X'}\n${url}`;
  }

  function copyShare(text) {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast(dt('copiedToast'))).catch(() => showToast(dt('copiedToast')));
    } else showToast(dt('copiedToast'));
  }

  function renderPersonalBar() {
    if (pack !== 'personal') return '';
    if (!trackerEditing && personalMeta && personalItems.length) {
      return `
        <div class="tracker-bar">
          <div class="tracker-row">
            <span class="badge badge-green">${icon('check', { size: 12 })} ${esc(dt('srcLoaded', personalMeta.source, personalMeta.label, personalMeta.count))}</span>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn btn-surface btn-sm" data-tracker-edit>${dt('srcChange')}</button>
              <button type="button" class="btn btn-ghost btn-sm" data-tracker-clear>${dt('srcClear')}</button>
            </div>
          </div>
        </div>
      `;
    }
    const isFileMode = trackerSource === 'mal' || trackerSource === 'imdb' || trackerSource === 'kuvio';
    const acceptAttr = trackerSource === 'mal' ? '.xml' : trackerSource === 'imdb' ? '.csv' : '.json';
    const helpText = trackerSource === 'mal' ? dt('srcMalHelp') : trackerSource === 'imdb' ? dt('srcImdbHelp') : dt('srcKuvioHelp');

    return `
      <div class="tracker-bar">
        <div class="tracker-tabs">
          <button type="button" class="tracker-tab-btn ${trackerSource === 'anilist' ? 'active' : ''}" data-tracker-src="anilist">AniList</button>
          <button type="button" class="tracker-tab-btn ${trackerSource === 'trakt' ? 'active' : ''}" data-tracker-src="trakt">Trakt.tv</button>
          <button type="button" class="tracker-tab-btn ${trackerSource === 'mal' ? 'active' : ''}" data-tracker-src="mal">MyAnimeList (XML)</button>
          <button type="button" class="tracker-tab-btn ${trackerSource === 'imdb' ? 'active' : ''}" data-tracker-src="imdb">IMDb (CSV)</button>
          <button type="button" class="tracker-tab-btn ${trackerSource === 'kuvio' ? 'active' : ''}" data-tracker-src="kuvio">Backup (JSON)</button>
          <button type="button" class="btn-ext-sync ${isExtensionConnected() ? 'connected' : ''}" data-tracker-ext ${trackerLoading ? 'disabled' : ''} title="${getLang() === 'fr' ? 'Importer depuis l\'extension Kuvio' : 'Import from Kuvio extension'}">
            <span class="ext-sync-dot" aria-hidden="true"></span>
            <span>Kuvio</span>
          </button>
        </div>
        ${
          isFileMode
            ? `<div class="tracker-row">
                <span style="font-size:0.86rem;color:var(--text-secondary);max-width:620px;">${helpText}</span>
                <label class="file-upload-btn">
                  <span>${trackerLoading ? dt('srcLoading') : dt('srcFileBtn')} (${acceptAttr})</span>
                  <input type="file" id="tracker-file-input" accept="${acceptAttr}" ${trackerLoading ? 'disabled' : ''} />
                </label>
              </div>`
            : `<form class="anilist-form" id="tracker-user-form">
                <input type="text" id="tracker-username-input" class="anilist-input" value="${esc(trackerInput)}" placeholder="${trackerSource === 'trakt' ? dt('srcTraktPh') : dt('srcAnilistPh')}" autocomplete="off" />
                <div class="daily-run-toggle">
                  ${
                    trackerSource === 'trakt'
                      ? `<button type="button" class="daily-run-btn ${trackerSubType !== 'movies' ? 'active' : ''}" data-tracker-sub="shows">${getLang() === 'fr' ? 'Séries' : 'Shows'}</button>
                         <button type="button" class="daily-run-btn ${trackerSubType === 'movies' ? 'active' : ''}" data-tracker-sub="movies">${getLang() === 'fr' ? 'Films' : 'Movies'}</button>`
                      : `<button type="button" class="daily-run-btn ${trackerSubType !== 'MANGA' ? 'active' : ''}" data-tracker-sub="ANIME">${dt('packAnime')}</button>
                         <button type="button" class="daily-run-btn ${trackerSubType === 'MANGA' ? 'active' : ''}" data-tracker-sub="MANGA">Manga</button>`
                  }
                </div>
                <button type="submit" class="btn btn-amber-solid btn-sm" ${trackerLoading ? 'disabled' : ''}>${trackerLoading ? dt('srcLoading') : dt('srcLoad')}</button>
              </form>`
        }
        ${trackerError ? `<div class="anilist-error">${esc(trackerError)}</div>` : ''}
      </div>
    `;
  }

  function renderSearchBox(opts, isChar) {
    const isOpen = searchQuery.trim().length > 0 && opts.length > 0;
    return `
      <div class="daily-search-wrap">
        <div class="daily-search-box">
          <span style="display:inline-flex;color:var(--text-muted);">${icon('search', { size: 17 })}</span>
          <input type="text" id="daily-search-input" class="daily-search-input" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="${isOpen}" aria-controls="daily-dropdown" value="${esc(searchQuery)}" placeholder="${isChar ? dt('searchCharPh') : dt('searchPh')}" />
          <button type="button" class="btn btn-ghost btn-sm" data-daily-giveup>${icon('flag', { size: 13 })} ${dt('giveUp')}</button>
        </div>
        <div class="daily-dropdown ${isOpen ? 'open' : ''}" id="daily-dropdown" role="listbox">
          ${opts
            .map((o, i) => `
              <button type="button" class="daily-option ${i === highlightIdx ? 'highlighted' : ''}" role="option" aria-selected="${i === highlightIdx}" data-pick-id="${esc(o.id)}">
                ${isChar ? renderCharThumb(o, 'daily-opt-thumb') : renderWorkThumb(o, 'daily-opt-thumb')}
                <div>
                  <div class="daily-opt-title">${esc(isChar ? o.name : o.title)}</div>
                  <div class="daily-opt-meta">${esc(isChar ? (o.work || '') : `${o.year} · ${o.format} · ${o.creator}`)}</div>
                </div>
              </button>
            `)
            .join('')}
        </div>
      </div>
    `;
  }

  function renderVictoryBanner(sess) {
    const order = ['universe', 'timeline', 'hl', 'note', 'cover'];
    const nextMode = order[(order.indexOf(mode) + 1) % order.length];
    const isChar = mode === 'universe';
    const title = esc(isChar ? sess.target.name : sess.target.title);
    const meta = isChar
      ? esc(sess.target.work)
      : `${esc(sess.target.year)} · ${esc(sess.target.creator)} · <span class="daily-inline-ico">${icon('star', { size: 12 })} ${sess.target.score.toFixed(1)}</span>`;
    const thumb = isChar ? renderCharThumb(sess.target, 'daily-victory-cover') : renderWorkThumb(sess.target, 'daily-victory-cover');

    const rrCount = isChar && runType === 'daily' ? getDailyRerollState().count : 0;
    const totalTries = sess.guesses.length + rrCount;
    const wonTriesLabel = rrCount > 0 ? dt('inTriesWithReroll', totalTries, rrCount) : dt('inTries', totalTries);

    return `
      <div class="daily-victory ${sess.gaveUp ? 'gave-up' : ''}">
        ${thumb}
        <div>
          <h2>${sess.won ? dt('wonTitle') : dt('gaveUpTitle')} ${title}</h2>
          <p class="daily-victory-sub">
            ${sess.won ? wonTriesLabel + ' · ' : ''}${meta}
            ${runType === 'daily' ? ` · ${dt('nextDailyIn')} <strong id="daily-countdown" style="font-family:var(--font-mono);color:var(--amber-300);">${getCountdownToMidnightUtc()}</strong>` : ''}
          </p>
          <div class="daily-victory-actions">
            <button type="button" class="btn btn-amber-solid btn-sm" data-daily-share>${icon('copy', { size: 13 })} ${dt('shareBtn')}</button>
            ${runType === 'practice' ? `<button type="button" class="btn btn-amber btn-sm" data-daily-new-round>${icon('refresh', { size: 13 })} ${dt('newRound')}</button>` : ''}
            <button type="button" class="btn btn-surface btn-sm" data-daily-mode="${nextMode}">${dt('nextGame')}</button>
          </div>
        </div>
      </div>
    `;
  }

  // --- MODE 1: PERSO DU JOUR (50+ UNIVERSES + MY LIST) ---
  function renderUniverseMode(sess) {
    const list = getUniverseListForPack();
    if (pack === 'personal' && !list.length) {
      return `<div class="hl-gameover"><p style="color:var(--text-secondary);">${dt('uniPersonalEmpty')}</p></div>`;
    }
    if (universeLoading) {
      return `<div class="hl-gameover"><p style="color:var(--amber-300);font-weight:700;display:inline-flex;align-items:center;gap:8px;">${icon('clock', { size: 15 })} ${dt('uniLoading')}</p></div>`;
    }
    if (universeError || !activeUniverseData || !sess) {
      return `<div class="hl-gameover"><p style="color:var(--text-secondary);">${esc(universeError || dt('uniErr'))}</p></div>`;
    }

    const rrState = runType === 'daily' ? getDailyRerollState() : { count: 0 };
    const tries = sess.guesses.length;
    const finished = sess.won || sess.gaveUp;
    const lang = getLang();
    const c1U = tries >= 2 || finished, c2U = tries >= 4 || finished, c3U = tries >= 6 || finished;
    const c1R = Boolean(sess.revealedClues.c1) || finished, c2R = Boolean(sess.revealedClues.c2) || finished, c3R = Boolean(sess.revealedClues.c3) || finished;
    const opts = !finished ? getFilteredOptions(sess) : [];
    const safeUniCover = safeHttpUrl(activeUniverseData.coverUrl);
    const safeClueImg = safeHttpUrl(sess.target.imageUrl);

    return `
      <div class="universe-banner">
        <div class="universe-banner-left">
          ${safeUniCover ? `<div class="universe-cover"><img src="${esc(safeUniCover)}" alt="" /></div>` : ''}
          <div>
            <div style="font-size:0.72rem;text-transform:uppercase;letter-spacing:0.07em;color:var(--amber-300);font-weight:700;">${runType === 'daily' ? dt('uniToday') : dt('uniPick')}</div>
            <div style="font-family:var(--font-display);font-size:1.22rem;font-weight:800;">${esc(activeUniverseData.title)}</div>
            <div style="font-size:0.78rem;color:var(--text-secondary);">${activeUniverseData.characters.length} ${lang === 'fr' ? 'personnages' : 'characters'}</div>
          </div>
        </div>
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;">
          ${
            runType === 'daily'
              ? `${rrState.count > 0 ? `<span class="badge badge-amber">${icon('shuffle', { size: 12 })} ${dt('uniRerollBadge', rrState.count)}</span>` : `<span class="badge badge-amber">${icon('lock', { size: 12 })} ${dt('uniDailyLocked')}</span>`}
                 ${!finished && list.length > 1 ? `<button type="button" class="btn btn-surface btn-sm" data-uni-daily-reroll>${icon('shuffle', { size: 13 })} ${dt('uniDailyReroll')}</button>` : ''}
                 <button type="button" class="btn btn-ghost btn-sm" data-daily-run="practice">${icon('refresh', { size: 13 })} ${dt('uniGoEndless')}</button>`
              : `<select id="universe-select" class="universe-select" aria-label="${lang === 'fr' ? 'Choisir un univers' : 'Choose universe'}">
                   ${list.map((u) => `<option value="${esc(u.anilistId)}" ${u.anilistId === activeUniverseData.anilistId ? 'selected' : ''}>${esc(u.title)}</option>`).join('')}
                 </select>
                 <button type="button" class="btn btn-surface btn-sm" data-uni-random>${icon('shuffle', { size: 13 })} ${dt('randomUniverse')}</button>`
          }
        </div>
      </div>

      ${finished ? renderVictoryBanner(sess) : ''}

      <div class="clues-bar">
        <button type="button" class="clue-card ${c1U ? 'unlocked' : ''} ${c1R ? 'revealed' : ''}" data-clue="c1" ${!c1U ? 'disabled' : ''}>
          <div class="clue-head"><span>${dt('uClue1')}</span><span>${c1R ? icon('check', { size: 12 }) : c1U ? dt('clickReveal') : dt('unlockIn', 2 - tries)}</span></div>
          ${c1R ? `<div class="clue-text">${formatRedactedHtml(sess.target.redactedBio || `${sess.target.role === 'MAIN' ? dt('roleMain') : dt('roleSupp')} · ${sess.target.gender}`)}</div>` : ''}
        </button>

        <button type="button" class="clue-card ${c2U ? 'unlocked' : ''} ${c2R ? 'revealed' : ''}" data-clue="c2" ${!c2U ? 'disabled' : ''}>
          <div class="clue-head"><span>${dt('uClue2')}</span><span>${c2R ? icon('check', { size: 12 }) : c2U ? dt('clickReveal') : dt('unlockIn', 4 - tries)}</span></div>
          ${c2R && safeClueImg ? `<div class="clue-blur-row"><div class="clue-blur-thumb"><img src="${esc(safeClueImg)}" alt="" /></div><span class="clue-text" style="margin-top:0;color:var(--text-secondary);">${sess.target.role === 'MAIN' ? dt('roleMain') : dt('roleSupp')}</span></div>` : ''}
        </button>

        <button type="button" class="clue-card ${c3U ? 'unlocked' : ''} ${c3R ? 'revealed' : ''}" data-clue="c3" ${!c3U ? 'disabled' : ''}>
          <div class="clue-head"><span>${dt('uClue3')}</span><span>${c3R ? icon('check', { size: 12 }) : c3U ? dt('clickReveal') : dt('unlockIn', 6 - tries)}</span></div>
          ${c3R ? `<div class="clue-text" style="font-family:var(--font-mono);color:var(--amber-300);">${esc(structureHint(sess.target.name))}</div>` : ''}
        </button>
      </div>

      ${!finished ? renderSearchBox(opts, true) : ''}

      ${sess.guesses.length > 0 ? (() => {
        const chars = activeUniverseData.characters || [];
        const hairKnownCount = chars.filter((c) => Boolean(c.hairColor)).length;
        const heightKnownCount = chars.filter((c) => c.heightCm !== null && c.heightCm !== undefined).length;
        const ageKnownCount = chars.filter((c) => c.age !== null && c.age !== undefined).length;
        const showHair = hairKnownCount >= Math.ceil(chars.length * 0.45);
        const showHeight = heightKnownCount >= Math.ceil(chars.length * 0.55);
        const showAge = ageKnownCount >= Math.ceil(chars.length * 0.35);

        const formatGender = (g) => {
          if (lang !== 'fr') return g === 'Unknown' ? '?' : g;
          if (g === 'Male') return 'Homme';
          if (g === 'Female') return 'Femme';
          if (g === 'Non-binary') return 'Non-binaire';
          return '?';
        };

        const cols = [
          { label: dt('colChar'), fr: '1.6fr' },
          { label: dt('colRole'), fr: '0.82fr' },
          { label: dt('colGender'), fr: '0.78fr' },
          ...(showAge ? [{ label: dt('colAge'), fr: '0.7fr' }] : []),
          ...(showHair ? [{ label: dt('colHair'), fr: '0.96fr' }] : []),
          ...(showHeight ? [{ label: dt('colHeight'), fr: '0.84fr' }] : []),
          { label: dt('colApps'), fr: '0.82fr' },
          { label: dt('colRank'), fr: '0.74fr' }
        ];
        const gridTpl = cols.map((c) => c.fr).join(' ');

        return `
        <div class="loldle-scroll"><div class="loldle-grid">
          <div class="loldle-head" style="grid-template-columns:${gridTpl};">
            ${cols.map((c) => `<span>${c.label}</span>`).join('')}
          </div>
          ${sess.guesses.map((g, idx) => {
            const ev = evaluateUniverseCharGuess(g, sess.target);
            const roleLbl = g.role === 'MAIN' ? dt('roleMain') : dt('roleSupp');
            const hm = g.hairColor ? HAIR_META[g.hairColor] : null;
            const hairHtml = hm ? `<span class="hair-swatch" style="background:${hm.hex};"></span><span>${hm[lang] || hm.en}</span>` : '<span>?</span>';
            const heightLbl = g.heightCm !== null && g.heightCm !== undefined ? `${g.heightCm} cm` : '?';
            return `
              <div class="loldle-row ${idx === 0 && g.id === sess.lastAddedId ? 'is-new' : ''}" style="grid-template-columns:${gridTpl};">
                <div class="loldle-cell work-cell">${renderCharThumb(g, 'loldle-work-thumb')}<span>${esc(g.name)}</span></div>
                <div class="loldle-cell ${ev.role.state}"><span>${roleLbl}</span></div>
                <div class="loldle-cell ${ev.gender.state}"><span>${formatGender(g.gender)}</span></div>
                ${showAge ? `<div class="loldle-cell ${ev.age.state}"><span>${g.age !== null ? g.age : '?'}</span>${ev.age.arrow ? `<span class="loldle-arrow">${ev.age.arrow}</span>` : ''}</div>` : ''}
                ${showHair ? `<div class="loldle-cell ${ev.hair.state} hair-cell">${hairHtml}</div>` : ''}
                ${showHeight ? `<div class="loldle-cell ${ev.height.state}"><span>${heightLbl}</span>${ev.height.arrow ? `<span class="loldle-arrow">${ev.height.arrow}</span>` : ''}</div>` : ''}
                <div class="loldle-cell ${ev.apps.state}"><span>${g.appearances || 1}</span>${ev.apps.arrow ? `<span class="loldle-arrow">${ev.apps.arrow}</span>` : ''}</div>
                <div class="loldle-cell ${ev.rank.state}"><span>#${g.rank}</span>${ev.rank.arrow ? `<span class="loldle-arrow">${ev.rank.arrow}</span>` : ''}</div>
              </div>`;
          }).join('')}
        </div></div>
        <div class="loldle-legend">
          <span class="legend-item"><span class="legend-swatch" style="background:#10b981;"></span>${dt('legExact')}</span>
          <span class="legend-item"><span class="legend-swatch" style="background:#f59e0b;"></span>${dt('legClose')}</span>
          <span class="legend-item"><span class="legend-swatch" style="background:#ef4444;"></span>${dt('legWrong')}</span>
          <span class="legend-item">${dt('legArrows')}</span>
        </div>`;
      })() : ''}
    `;
  }

  // --- MODE 2: TIMELINE ---
  function renderTimelineMode() {
    const st = initTimeline();
    if (!st) return `<div class="hl-gameover"><p style="color:var(--text-secondary);">${dt('srcEmptyPrompt')}</p></div>`;

    if (st.over) {
      return `
        <div class="hl-gameover">
          <span class="kicker"><span class="kicker-dot"></span>${dt('tlOver')}</span>
          <div class="hl-gameover-score">${st.score}</div>
          <p style="color:var(--text-secondary);font-size:0.95rem;">${dt('tlOverDesc', st.score, st.best)}</p>
          <div style="margin-top:24px;display:flex;flex-wrap:wrap;justify-content:center;gap:10px;">
            <button type="button" class="btn btn-amber-solid" data-tl-replay>${dt('hlReplay')}</button>
            <button type="button" class="btn btn-surface" data-daily-share>${dt('hlShare')}</button>
          </div>
        </div>
      `;
    }

    const hearts = Array.from({ length: 3 }, (_, i) => {
      const alive = i < st.lives;
      return `<span class="tl-heart ${alive ? 'alive' : 'lost'}" aria-hidden="true">${icon('heart', { size: 18 })}</span>`;
    }).join('');
    return `
      <div class="timeline-hud">
        <div class="timeline-hearts" aria-label="${st.lives} / 3">${hearts}</div>
        <div class="daily-stats-strip">
          <span class="daily-stat-pill">${dt('score')} <strong>${st.score}</strong></span>
          <span class="daily-stat-pill">${dt('best')} <strong>${st.best}</strong></span>
        </div>
      </div>

      ${st.feedback ? `<div class="timeline-feedback ${st.feedback.ok ? 'ok' : 'bad'}">${esc(st.feedback.text)}</div>` : ''}

      <p style="text-align:center;color:var(--text-secondary);font-size:0.9rem;margin-bottom:12px;">${dt('tlPrompt')}</p>

      <div class="timeline-active-card">
        ${renderWorkThumb(st.current, 'timeline-active-poster')}
        <div>
          <span class="badge badge-amber" style="margin-bottom:6px;">${esc(st.current.format)} · ?</span>
          <h3 style="font-family:var(--font-display);font-size:1.28rem;font-weight:800;">${esc(st.current.title)}</h3>
          <p style="margin-top:4px;font-size:0.86rem;color:var(--text-secondary);">${esc(st.current.creator)} · ${esc((st.current.genres || []).join(' · '))}</p>
        </div>
      </div>

      <div class="timeline-rail">
        <button type="button" class="timeline-slot-btn" data-tl-slot="0"><span>+</span><span>${dt('tlPlaceHere')}</span></button>
        ${st.placed
          .map((item, idx) => `
            <div class="timeline-placed-card ${st.feedback?.itemId === item.id ? (st.feedback.ok ? 'just-ok' : 'just-bad') : ''}">
              <span class="timeline-placed-year">${esc(item.year)}</span>
              ${renderWorkThumb(item, 'timeline-placed-thumb')}
              <span class="timeline-placed-title">${esc(item.title)}</span>
            </div>
            <button type="button" class="timeline-slot-btn" data-tl-slot="${idx + 1}"><span>+</span><span>${dt('tlPlaceHere')}</span></button>
          `)
          .join('')}
      </div>
    `;
  }

  // --- MODE 3: HIGHER OR LOWER ---
  function renderHigherLower() {
    const st = initHL();
    if (!st) return `<div class="hl-gameover"><p style="color:var(--text-secondary);">${dt('srcEmptyPrompt')}</p></div>`;
    const isMembers = hlMetric === 'members';
    const leftVal = isMembers ? formatNumber(st.left.members) : st.left.score.toFixed(1);
    const rightVal = isMembers ? formatNumber(st.right.members) : st.right.score.toFixed(1);
    const unit = isMembers ? dt('hlMembersUnit') : dt('hlScoreUnit');
    const leftUrl = safeHttpUrl(getCachedCover(st.left)), rightUrl = safeHttpUrl(getCachedCover(st.right));

    if (st.phase === 'over') {
      const dispLeft = st.savedLeftVal || leftVal;
      const dispRight = st.savedRightVal || rightVal;
      return `
        <div class="hl-gameover">
          <span class="kicker"><span class="kicker-dot"></span>${st.isDaily ? dt('hlDailyOverTitle') : dt('hlOverTitle')}</span>
          <div class="hl-gameover-score">${st.streak}</div>
          <p style="color:var(--text-secondary);font-size:0.95rem;">${dt('hlOverDesc', st.streak, st.best)}</p>
          <p style="margin-top:10px;font-size:0.85rem;color:var(--text-muted);">${esc(st.left.title)} (${esc(dispLeft)}) vs ${esc(st.right.title)} (<strong style="color:var(--amber-300)">${esc(dispRight)}</strong>)</p>
          ${st.isDaily ? `<p style="margin-top:8px;font-size:0.82rem;color:var(--text-muted);">${dt('nextDailyIn')} <strong id="daily-countdown" style="font-family:var(--font-mono);color:var(--amber-300);">${getCountdownToMidnightUtc()}</strong></p>` : ''}
          <div style="margin-top:24px;display:flex;flex-wrap:wrap;justify-content:center;gap:10px;">
            ${
              st.isDaily
                ? `<button type="button" class="btn btn-amber-solid" data-daily-share>${icon('copy', { size: 14 })} ${dt('hlShare')}</button>
                   <button type="button" class="btn btn-surface" data-daily-run="practice">${icon('refresh', { size: 14 })} ${dt('hlPlayEndless')}</button>`
                : `<button type="button" class="btn btn-amber-solid" data-hl-replay>${dt('hlReplay')}</button>
                   <button type="button" class="btn btn-surface" data-daily-share>${icon('copy', { size: 14 })} ${dt('hlShare')}</button>`
            }
          </div>
        </div>
      `;
    }

    return `
      <div class="hl-topbar">
        <div class="daily-run-toggle">
          <button type="button" class="daily-run-btn ${hlMetric === 'members' ? 'active' : ''}" data-hl-metric="members">${icon('users', { size: 13 })} ${dt('hlMembers')}</button>
          <button type="button" class="daily-run-btn ${hlMetric === 'score' ? 'active' : ''}" data-hl-metric="score">${icon('star', { size: 13 })} ${dt('hlScore')}</button>
        </div>
        <div class="daily-stats-strip">
          <span class="daily-stat-pill">${dt('streak')} <strong>${st.streak}</strong></span>
          <span class="daily-stat-pill">${dt('best')} <strong>${st.best}</strong></span>
        </div>
      </div>
      <div class="hl-arena">
        <div class="hl-card">
          <div class="hl-card-bg" style="${leftUrl ? `background-image:url('${esc(leftUrl)}')` : `background:${safeColor(st.left.color)}`}"></div>
          <div class="hl-card-scrim"></div>
          <div class="hl-card-content">
            ${renderWorkThumb(st.left, 'hl-poster-mini')}
            <div class="hl-title">${esc(st.left.title)}</div>
            <div class="hl-meta">${esc(st.left.year)} · ${esc(st.left.creator)}</div>
            <div class="hl-value">${leftVal}</div>
            <div class="hl-unit">${unit}</div>
          </div>
        </div>
        <div class="hl-vs-col"><div class="hl-vs-badge ${st.result || ''}">${st.result === 'correct' ? icon('check', { size: 22 }) : st.result === 'wrong' ? icon('x', { size: 22 }) : 'VS'}</div></div>
        <div class="hl-card">
          <div class="hl-card-bg" style="${rightUrl ? `background-image:url('${esc(rightUrl)}')` : `background:${safeColor(st.right.color)}`}"></div>
          <div class="hl-card-scrim"></div>
          <div class="hl-card-content">
            ${renderWorkThumb(st.right, 'hl-poster-mini')}
            <div class="hl-title">${esc(st.right.title)}</div>
            <div class="hl-meta">${esc(st.right.year)} · ${esc(st.right.creator)}</div>
            ${st.phase === 'reveal'
              ? `<div class="hl-value">${rightVal}</div><div class="hl-unit">${unit}</div>`
              : `<div class="hl-unit" style="margin-top:14px;color:var(--text-primary);">${dt('hlVsPrompt')}</div>
                 <div class="hl-choices">
                   <button type="button" class="hl-choice-btn higher" data-hl-pick="higher">${dt('hlHigher')}</button>
                   <button type="button" class="hl-choice-btn lower" data-hl-pick="lower">${dt('hlLower')}</button>
                 </div>`}
          </div>
        </div>
      </div>
    `;
  }

  function handleHLPick(choice) {
    const st = initHL();
    if (!st || st.phase !== 'ask') return;
    const lv = hlMetric === 'members' ? st.left.members : st.left.score;
    const rv = hlMetric === 'members' ? st.right.members : st.right.score;
    const isCorrect = (choice === 'higher' && rv >= lv) || (choice === 'lower' && rv <= lv);
    st.phase = 'reveal';
    st.result = isCorrect ? 'correct' : 'wrong';
    if (isCorrect) {
      st.streak += 1;
      if (st.streak > st.best) { st.best = st.streak; saveBestScore(st.key, st.best); }
      render();
      setTimeout(() => {
        if (!hlState || hlState !== st) return;
        st.left = st.right; st.right = pickNextHLItem(st); st.phase = 'ask'; st.result = null;
        render();
      }, 950);
    } else {
      if (st.isDaily) {
        const isMembers = hlMetric === 'members';
        const lVal = isMembers ? formatNumber(st.left.members) : st.left.score.toFixed(1);
        const rVal = isMembers ? formatNumber(st.right.members) : st.right.score.toFixed(1);
        try {
          localStorage.setItem(
            SAVE_PREFIX + st.stateKey,
            JSON.stringify({ over: true, streak: st.streak, leftTitle: st.left.title, rightTitle: st.right.title, leftVal: lVal, rightVal: rVal })
          );
        } catch {}
      }
      render();
      setTimeout(() => { if (hlState === st) { st.phase = 'over'; render(); } }, 1050);
    }
  }

  // --- MODE 4: NOTEGUESSR ---
  function renderNoteGuessrMode() {
    const st = initNoteGuessr();
    if (!st) return `<div class="hl-gameover"><p style="color:var(--text-secondary);">${dt('srcEmptyPrompt')}</p></div>`;

    if (st.finished) {
      const rank = st.totalScore >= 4500 ? 'S' : st.totalScore >= 3800 ? 'A' : st.totalScore >= 3000 ? 'B' : 'C';
      return `
        <div class="hl-gameover" style="max-width:620px;">
          <span class="kicker"><span class="kicker-dot"></span>${dt('ngSummaryTitle')} · ${getLang() === 'fr' ? 'Rang' : 'Rank'} ${rank}</span>
          <div class="hl-gameover-score">${formatNumber(st.totalScore)} <span style="font-size:1.2rem;color:var(--text-muted);">/ ${formatNumber(5000)}</span></div>
          <p style="color:var(--text-secondary);font-size:0.9rem;">${dt('best')} : <strong style="color:var(--amber-300);">${formatNumber(st.best)}</strong></p>
          <div class="ng-summary-list">
            ${st.history.map((h) => `
              <div class="ng-summary-row">
                <strong style="color:var(--text-primary);">${esc(h.item.title)}</strong>
                <span style="font-family:var(--font-mono);color:var(--text-secondary);">${h.guess.toFixed(1)} vs <strong style="color:var(--amber-300);">${h.actual.toFixed(1)}</strong> · <strong style="color:var(--green-400);">+${h.pts}</strong></span>
              </div>
            `).join('')}
          </div>
          <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:10px;">
            <button type="button" class="btn btn-amber-solid" data-ng-replay>${dt('hlReplay')}</button>
            <button type="button" class="btn btn-surface" data-daily-share>${dt('hlShare')}</button>
          </div>
        </div>
      `;
    }

    const cur = st.rounds[st.idx];
    const lastRes = st.locked ? st.history[st.history.length - 1] : null;
    return `
      <div class="ng-arena">
        <div class="timeline-hud">
          <span class="badge badge-amber">${dt('ngRound', st.idx + 1)}</span>
          <div class="daily-stats-strip">
            <span class="daily-stat-pill">${dt('score')} <strong>${formatNumber(st.totalScore)}</strong></span>
            <span class="daily-stat-pill">${dt('best')} <strong>${formatNumber(st.best)}</strong></span>
          </div>
        </div>

        <div class="ng-card">
          <div class="ng-work-row">
            ${renderWorkThumb(cur, 'ng-poster')}
            <div>
              <span class="badge" style="margin-bottom:8px;">${esc(cur.year)} · ${esc(cur.format)}</span>
              <h2 style="font-family:var(--font-display);font-size:1.5rem;font-weight:800;">${esc(cur.title)}</h2>
              <p style="margin-top:6px;color:var(--text-secondary);font-size:0.9rem;">${esc(cur.creator)} · ${esc((cur.genres || []).join(' · '))}</p>
              <p style="margin-top:10px;color:var(--amber-300);font-size:0.86rem;font-weight:600;">${dt('ngPrompt')}</p>
            </div>
          </div>

          <div class="ng-slider-wrap">
            <div class="ng-score-readout">
              <span style="font-size:0.84rem;color:var(--text-secondary);font-weight:600;">${dt('ngYourGuess')}</span>
              <span class="ng-big-num" id="ng-slider-val">${st.guessVal.toFixed(1)} <span style="font-size:1rem;color:var(--text-muted);">/ 10</span></span>
            </div>
            <input type="range" id="ng-slider" class="ng-range" min="5.0" max="10.0" step="0.1" value="${st.guessVal.toFixed(1)}" ${st.locked ? 'disabled' : ''} />
            <div class="ng-scale-ticks"><span>5.0</span><span>6.0</span><span>7.0</span><span>8.0</span><span>9.0</span><span>10.0</span></div>
          </div>

          ${
            !st.locked
              ? `<div style="margin-top:18px;text-align:center;"><button type="button" class="btn btn-amber-solid btn-lg" data-ng-lock>${dt('ngSubmit')}</button></div>`
              : `
                <div class="ng-result-box">
                  <div style="display:flex;justify-content:center;gap:24px;flex-wrap:wrap;align-items:baseline;">
                    <div><span style="font-size:0.76rem;color:var(--text-muted);display:block;">${dt('ngReal')}</span><strong style="font-family:var(--font-display);font-size:1.8rem;color:var(--green-400);">${lastRes.actual.toFixed(1)} / 10</strong></div>
                    <div><span style="font-size:0.76rem;color:var(--text-muted);display:block;">${dt('ngDiff')}</span><strong style="font-family:var(--font-mono);font-size:1.25rem;color:var(--text-primary);">±${lastRes.diff.toFixed(1)}</strong></div>
                    <div><span style="font-size:0.76rem;color:var(--text-muted);display:block;">Points</span><strong style="font-family:var(--font-display);font-size:1.6rem;color:var(--amber-300);">+${lastRes.pts}</strong></div>
                  </div>
                  <div style="margin-top:16px;">
                    <button type="button" class="btn btn-amber-solid" data-ng-next>${st.idx >= 4 ? dt('ngFinish') : dt('ngNext')}</button>
                  </div>
                </div>
              `
          }
        </div>
      </div>
    `;
  }

  // --- MODE 5: 12-TILE HD COVER REVEAL (ZERO BLUR!) ---
  function renderCoverMode(sess) {
    if (!sess) return `<div class="hl-gameover"><p style="color:var(--text-secondary);">${dt('srcEmptyPrompt')}</p></div>`;
    const wrongCount = sess.guesses.filter((g) => g.id !== sess.target.id).length;
    const finished = sess.won || sess.gaveUp;
    const revealed = getRevealedTileIndices(sess.target.id, wrongCount, finished);
    const tileFx = getCoverTileFilter(wrongCount, finished);
    const coverUrl = safeHttpUrl(getCachedCover(sess.target));
    const opts = !finished ? getFilteredOptions(sess) : [];
    const lang = getLang();

    const metaClues = [];
    if (wrongCount >= 1 || finished) metaClues.push(`${dt('colYear')}: ${sess.target.year}`);
    if (wrongCount >= 2 || finished) metaClues.push(`${sess.target.format}`);
    if (wrongCount >= 3 || finished) metaClues.push(((sess.target.dnaTags?.length) ? sess.target.dnaTags : sess.target.genres).join(' · '));
    if (wrongCount >= 4 || finished) metaClues.push(sess.target.creator);
    const redactedText = sess.target.redacted || sess.target.clue?.[lang] || sess.target.clue?.en || '';

    return `
      ${finished ? renderVictoryBanner(sess) : ''}
      <div class="cover-arena">
        <div class="cover-frame" style="background:${safeColor(sess.target.color)}">
          ${coverUrl ? `<img src="${esc(coverUrl)}" alt="${lang === 'fr' ? 'Couverture mystère' : 'Mystery Cover'}" style="filter:${tileFx.filter};transform:scale(${tileFx.scale});" />` : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:2rem;">?</div>`}
          <div class="cover-tiles-grid">
            ${Array.from({ length: 12 }, (_, idx) => `<div class="cover-tile ${revealed.has(idx) ? 'revealed' : ''}">${idx + 1}</div>`).join('')}
          </div>
        </div>
        <span class="cover-blur-badge">${finished ? dt('tilesClear') : dt('tilesShown', revealed.size)}</span>
        ${metaClues.length ? `<div class="cover-clues-row">${metaClues.map((c) => `<span class="badge badge-amber">${esc(c)}</span>`).join('')}</div>` : ''}
        ${wrongCount >= 5 && !finished && redactedText ? `<p style="max-width:540px;text-align:center;color:var(--text-secondary);font-size:0.86rem;margin-bottom:16px;line-height:1.55;">${formatRedactedHtml(redactedText)}</p>` : ''}
        ${!finished ? `<div style="width:100%;">${renderSearchBox(opts, false)}</div>` : ''}
        ${sess.guesses.length > 0 ? `<div class="cover-wrong-list">${sess.guesses.filter((g) => g.id !== sess.target.id).map((g) => `<span class="cover-wrong-chip">${icon('x', { size: 12 })} ${esc(g.title)}</span>`).join('')}</div>` : ''}
      </div>
    `;
  }

  function getActivePackSummary() {
    if (pack === 'personal') return dt('packPersonal');
    if (mode === 'blindtest') return `Global (${BLINDTEST_CATALOG.length})`;
    if (mode === 'universe') {
      return pack === 'manga'
        ? `${dt('packManga')} (${UNIVERSES_CATALOG.manga.length})`
        : `${dt('packAnime')} (${UNIVERSES_CATALOG.anime.length})`;
    }
    if (pack === 'all') return dt('packAll');
    return `${dt(pack === 'manga' ? 'packManga' : pack === 'screen' ? 'packScreen' : 'packAnime')} (${getMasterPool(pack).length})`;
  }

  function renderPackButtons() {
    if (mode === 'blindtest') {
      return `
        <div class="daily-pack-row">
          <button type="button" class="daily-pack-btn ${pack !== 'personal' ? 'active' : ''}" data-daily-pack="anime">Global (${BLINDTEST_CATALOG.length})</button>
          <button type="button" class="daily-pack-btn ${pack === 'personal' ? 'active' : ''}" data-daily-pack="personal">${icon('target', { size: 13 })} ${dt('packPersonal')}</button>
        </div>`;
    }
    if (mode === 'universe') {
      return `
        <div class="daily-pack-row">
          <button type="button" class="daily-pack-btn ${pack === 'anime' ? 'active' : ''}" data-daily-pack="anime">${dt('packAnime')} (${UNIVERSES_CATALOG.anime.length})</button>
          <button type="button" class="daily-pack-btn ${pack === 'manga' ? 'active' : ''}" data-daily-pack="manga">${dt('packManga')} (${UNIVERSES_CATALOG.manga.length})</button>
          <button type="button" class="daily-pack-btn ${pack === 'personal' ? 'active' : ''}" data-daily-pack="personal">${icon('target', { size: 13 })} ${dt('packPersonal')}</button>
        </div>`;
    }
    return `
      <div class="daily-pack-row">
        <button type="button" class="daily-pack-btn ${pack === 'anime' ? 'active' : ''}" data-daily-pack="anime">${dt('packAnime')} (${getMasterPool('anime').length})</button>
        <button type="button" class="daily-pack-btn ${pack === 'manga' ? 'active' : ''}" data-daily-pack="manga">${dt('packManga')} (${getMasterPool('manga').length})</button>
        <button type="button" class="daily-pack-btn ${pack === 'screen' ? 'active' : ''}" data-daily-pack="screen">${dt('packScreen')} (${getMasterPool('screen').length})</button>
        <button type="button" class="daily-pack-btn ${pack === 'personal' ? 'active' : ''}" data-daily-pack="personal">${icon('target', { size: 13 })} ${dt('packPersonal')}</button>
        ${mode === 'hl' ? `<button type="button" class="daily-pack-btn ${pack === 'all' ? 'active' : ''}" data-daily-pack="all">${dt('packAll')}</button>` : ''}
      </div>`;
  }

  function render() {
    if (!root) return;
    const activeId = document.activeElement?.id;
    const wasFocused = activeId === 'daily-search-input' || activeId === 'tracker-username-input';
    const selStart = wasFocused ? document.activeElement.selectionStart : null;
    const selEnd = wasFocused ? document.activeElement.selectionEnd : null;

    normalizePackForMode();

    const { dayNum } = getUtcDateInfo();
    const streaks = getStreaks();
    const activeStreak = streaks[`${mode}_${effectivePackId()}`]?.count || 0;
    const isGuessMode = mode === 'universe' || mode === 'cover';
    const sess = isGuessMode ? loadOrCreateSession() : null;
    const showPoolToggle = mode === 'cover' && pack !== 'personal';
    const curPoolStatus = mode !== 'universe' && mode !== 'blindtest' && pack !== 'personal' ? getPoolStatus(pack) : null;

    root.innerHTML = `
      <section class="daily-page">
        <div class="container">
          <div class="daily-header">
            <div class="daily-title-block">
              <h1>${dt('title')} <span class="daily-day-tag">#${dayNum}</span></h1>
              <p>${dt('sub')}</p>
            </div>
          </div>

          <div class="daily-controls">
            <div class="daily-mode-tabs" role="tablist" aria-label="${dt('title')}">
              <button type="button" class="daily-mode-btn ${mode === 'universe' ? 'active' : ''}" role="tab" aria-selected="${mode === 'universe'}" data-daily-mode="universe">${icon('user', { size: 15 })} ${dt('modeUniverse')}</button>
              <button type="button" class="daily-mode-btn ${mode === 'blindtest' ? 'active' : ''}" role="tab" aria-selected="${mode === 'blindtest'}" data-daily-mode="blindtest">${icon('music', { size: 15 })} ${dt('modeBlind')}</button>
              <button type="button" class="daily-mode-btn ${mode === 'timeline' ? 'active' : ''}" role="tab" aria-selected="${mode === 'timeline'}" data-daily-mode="timeline">${icon('calendar', { size: 15 })} ${dt('modeTimeline')}</button>
              <button type="button" class="daily-mode-btn ${mode === 'hl' ? 'active' : ''}" role="tab" aria-selected="${mode === 'hl'}" data-daily-mode="hl">${icon('zap', { size: 15 })} ${dt('modeHL')}</button>
              <button type="button" class="daily-mode-btn ${mode === 'note' ? 'active' : ''}" role="tab" aria-selected="${mode === 'note'}" data-daily-mode="note">${icon('star', { size: 15 })} ${dt('modeNote')}</button>
              <button type="button" class="daily-mode-btn ${mode === 'cover' ? 'active' : ''}" role="tab" aria-selected="${mode === 'cover'}" data-daily-mode="cover">${icon('grid', { size: 15 })} ${dt('modeCover')}</button>
            </div>
            <div class="daily-utility-row">
              <div class="daily-utility-left">
                <div class="daily-run-toggle">
                  <button type="button" class="daily-run-btn ${runType === 'daily' ? 'active' : ''}" data-daily-run="daily">${icon('calendar', { size: 13 })} ${dt('runDaily')}</button>
                  <button type="button" class="daily-run-btn ${runType === 'practice' ? 'active' : ''}" data-daily-run="practice">${icon('refresh', { size: 13 })} ${dt('runPractice')}</button>
                </div>
                <button type="button" class="opt-pill ${openPackPanel ? 'open' : ''} ${pack !== 'anime' ? 'is-custom' : ''}" data-daily-toggle-pack aria-expanded="${openPackPanel}">
                  <span class="opt-pill-label">${getLang() === 'fr' ? 'Catalogue' : 'Pool'}</span>
                  <span class="opt-pill-val">${esc(getActivePackSummary())}</span>
                  ${icon('chevronDown', { size: 13, cls: 'opt-pill-chev' })}
                </button>
              </div>
              <div class="daily-utility-right">
                ${curPoolStatus?.loading ? `<span class="pool-info-chip">${icon('clock', { size: 13 })} ${dt('poolLoading', curPoolStatus.count)}</span>` : ''}
                ${isGuessMode ? `<span class="daily-stat-pill">${icon('flame', { size: 14 })} ${dt('streak')} <strong>${activeStreak}</strong></span>` : ''}
                ${runType === 'practice' && isGuessMode ? `<button type="button" class="btn btn-surface btn-sm" data-daily-new-round>${icon('refresh', { size: 13 })} ${dt('newRound')}</button>` : ''}
              </div>
            </div>
            ${openPackPanel ? `
              <div class="opt-panel" style="margin-top:10px;margin-bottom:0;">
                ${renderPackButtons()}
                ${showPoolToggle && curPoolStatus ? `
                  <div style="margin-top:12px;">
                    <div class="daily-run-toggle">
                      <button type="button" class="daily-run-btn ${poolScope === 'deck70' ? 'active' : ''}" data-pool-scope="deck70">${icon('layers', { size: 13 })} ${dt('pool70', curPoolStatus.count)}</button>
                      <button type="button" class="daily-run-btn ${poolScope === 'full' ? 'active' : ''}" data-pool-scope="full">${icon('flame', { size: 13 })} ${dt('poolFull', curPoolStatus.count)}</button>
                    </div>
                  </div>` : ''}
              </div>
            ` : ''}
          </div>

          ${renderPersonalBar()}

          ${
            mode === 'universe' ? renderUniverseMode(sess)
            : mode === 'blindtest' ? '<div id="daily-blindtest-host"></div>'
            : mode === 'timeline' ? renderTimelineMode()
            : mode === 'hl' ? renderHigherLower()
            : mode === 'note' ? renderNoteGuessrMode()
            : renderCoverMode(sess)
          }

          <div class="daily-ext-strip">
            <p>${dt('extStrip')}</p>
            <button type="button" class="btn btn-amber btn-sm" data-install-trigger="chrome">${dt('extBtn')}</button>
          </div>
        </div>
      </section>
    `;

    if (sess) sess.lastAddedId = null;

    if (mode === 'blindtest') {
      const btHost = root.querySelector('#daily-blindtest-host');
      if (btHost) blindTest.mount(btHost, { nextRunType: runType, usePersonal: pack === 'personal' });
    } else {
      blindTest.stop();
    }

    if (wasFocused && activeId) {
      const el = root.querySelector(`#${activeId}`);
      if (el) {
        el.focus();
        if (selStart !== null && selEnd !== null) {
          try { el.setSelectionRange(selStart, selEnd); } catch {}
        }
      }
    }

    const uniSelect = root.querySelector('#universe-select');
    if (uniSelect) {
      uniSelect.addEventListener('change', (e) => {
        customUniverseId = e.target.value;
        searchQuery = '';
        ensureActiveUniverse().then(render);
      });
    }

    const ngSlider = root.querySelector('#ng-slider');
    if (ngSlider) {
      ngSlider.addEventListener('input', (e) => {
        const st = initNoteGuessr();
        if (!st) return;
        st.guessVal = Number(e.target.value);
        const valEl = root.querySelector('#ng-slider-val');
        if (valEl) valEl.innerHTML = `${st.guessVal.toFixed(1)} <span style="font-size:1rem;color:var(--text-muted);">/ 10</span>`;
      });
    }

    const uForm = root.querySelector('#tracker-user-form');
    if (uForm) {
      uForm.addEventListener('submit', (e) => {
        e.preventDefault();
        trackerInput = root.querySelector('#tracker-username-input')?.value.trim() || '';
        runUsernameImport();
      });
      root.querySelector('#tracker-username-input')?.addEventListener('input', (e) => { trackerInput = e.target.value; });
    }
    root.querySelector('#tracker-file-input')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) runFileImport(file);
    });

    const input = root.querySelector('#daily-search-input');
    if (input && sess) {
      const isChar = mode === 'universe';
      input.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        highlightIdx = 0;
        const dd = root.querySelector('#daily-dropdown');
        if (!dd) return;
        const opts = getFilteredOptions(sess);
        const isOpen = searchQuery.trim().length > 0 && opts.length > 0;
        dd.classList.toggle('open', isOpen);
        input.setAttribute('aria-expanded', String(isOpen));
        dd.innerHTML = opts.map((o, i) => `
          <button type="button" class="daily-option ${i === highlightIdx ? 'highlighted' : ''}" role="option" aria-selected="${i === highlightIdx}" data-pick-id="${esc(o.id)}">
            ${isChar ? renderCharThumb(o, 'daily-opt-thumb') : renderWorkThumb(o, 'daily-opt-thumb')}
            <div>
              <div class="daily-opt-title">${esc(isChar ? o.name : o.title)}</div>
              <div class="daily-opt-meta">${esc(isChar ? (o.work || '') : `${o.year} · ${o.format} · ${o.creator}`)}</div>
            </div>
          </button>
        `).join('');
      });

      input.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          input.setAttribute('aria-expanded', 'false');
          root.querySelector('#daily-dropdown')?.classList.remove('open');
          return;
        }
        const opts = getFilteredOptions(sess);
        if (!opts.length) return;
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          highlightIdx = (highlightIdx + 1) % opts.length;
          const items = root.querySelectorAll('#daily-dropdown .daily-option');
          items.forEach((el, idx) => {
            el.classList.toggle('highlighted', idx === highlightIdx);
            el.setAttribute('aria-selected', String(idx === highlightIdx));
          });
          items[highlightIdx]?.scrollIntoView({ block: 'nearest' });
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          highlightIdx = (highlightIdx - 1 + opts.length) % opts.length;
          const items = root.querySelectorAll('#daily-dropdown .daily-option');
          items.forEach((el, idx) => {
            el.classList.toggle('highlighted', idx === highlightIdx);
            el.setAttribute('aria-selected', String(idx === highlightIdx));
          });
          items[highlightIdx]?.scrollIntoView({ block: 'nearest' });
        } else if (e.key === 'Enter' && searchQuery.trim().length > 0) {
          e.preventDefault();
          const chosen = opts[highlightIdx] || opts[0];
          if (chosen) submitGuess(chosen);
        }
      });
    }
  }

  function hydrateActiveView() {
    if (mode === 'blindtest') return;
    if (mode === 'universe') {
      ensureActiveUniverse().then(() => { if (root?.classList.contains('active')) render(); });
      return;
    }
    if (pack !== 'personal') {
      hydratePackCovers(pack, () => { if (root?.classList.contains('active')) render(); });
      ensureMasterPool(pack, () => { if (root?.classList.contains('active')) render(); });
    }
  }

  document.addEventListener('click', (e) => {
    const dd = root?.querySelector('#daily-dropdown.open');
    if (dd && !e.target.closest('.daily-search-wrap')) {
      dd.classList.remove('open');
    }
  });

  if (root) {
    root.addEventListener('click', (e) => {
      const modeBtn = e.target.closest('[data-daily-mode]');
      if (modeBtn) {
        mode = modeBtn.getAttribute('data-daily-mode');
        searchQuery = '';
        normalizePackForMode();
        render();
        hydrateActiveView();
        return;
      }

      if (e.target.closest('[data-daily-toggle-pack]')) {
        openPackPanel = !openPackPanel;
        render();
        return;
      }

      const packBtn = e.target.closest('[data-daily-pack]');
      if (packBtn) {
        pack = packBtn.getAttribute('data-daily-pack');
        searchQuery = '';
        customUniverseId = null;
        hlState = null; tlState = null; ngState = null;
        if (pack !== 'personal') openPackPanel = false;
        render();
        hydrateActiveView();
        return;
      }

      if (e.target.closest('[data-uni-daily-reroll]')) {
        const list = getUniverseListForPack();
        const curSess = loadOrCreateSession();
        if (runType === 'daily' && list.length > 1 && !(curSess?.won || curSess?.gaveUp)) {
          const curId = activeUniverseData?.anilistId;
          const others = list.filter((u) => String(u.anilistId) !== String(curId));
          const pick = others[Math.floor(Math.random() * others.length)] || list[0];
          const prev = getDailyRerollState();
          saveDailyRerollState({ count: prev.count + 1, universeId: pick.anilistId });
          searchQuery = '';
          ensureActiveUniverse().then(render);
        }
        return;
      }

      if (e.target.closest('[data-uni-random]')) {
        const list = getUniverseListForPack();
        if (list.length > 1) {
          const curId = activeUniverseData?.anilistId;
          const others = list.filter((u) => u.anilistId !== curId);
          const pick = others[Math.floor(Math.random() * others.length)] || list[0];
          customUniverseId = pick.anilistId;
          runType = 'practice';
          searchQuery = '';
          ensureActiveUniverse().then(() => {
            loadOrCreateSession(true);
            render();
          });
        }
        return;
      }

      const scopeBtn = e.target.closest('[data-pool-scope]');
      if (scopeBtn) { poolScope = scopeBtn.getAttribute('data-pool-scope'); searchQuery = ''; render(); return; }

      const srcBtn = e.target.closest('[data-tracker-src]');
      if (srcBtn) {
        trackerSource = srcBtn.getAttribute('data-tracker-src');
        trackerSubType = trackerSource === 'trakt' ? 'shows' : 'ANIME';
        trackerError = '';
        render();
        return;
      }

      if (e.target.closest('[data-tracker-ext]')) {
        runExtensionImport();
        return;
      }

      const subBtn = e.target.closest('[data-tracker-sub]');
      if (subBtn) { trackerSubType = subBtn.getAttribute('data-tracker-sub'); render(); return; }

      if (e.target.closest('[data-tracker-edit]')) { trackerEditing = true; trackerError = ''; render(); return; }

      if (e.target.closest('[data-tracker-clear]')) {
        clearPersonalLibrary(); personalMeta = null; personalItems = []; trackerEditing = true;
        hlState = null; tlState = null; ngState = null;
        render();
        return;
      }

      const runBtn = e.target.closest('[data-daily-run]');
      if (runBtn) {
        runType = runBtn.getAttribute('data-daily-run');
        if (runType === 'daily') customUniverseId = null;
        searchQuery = '';
        tlState = null; ngState = null; hlState = null;
        if (mode === 'universe') ensureActiveUniverse().then(render);
        else render();
        return;
      }

      if (e.target.closest('[data-daily-new-round]')) {
        loadOrCreateSession(true);
        searchQuery = '';
        render();
        return;
      }

      const optBtn = e.target.closest('[data-pick-id]');
      if (optBtn) {
        const id = optBtn.getAttribute('data-pick-id');
        const pool = mode === 'universe' ? (activeUniverseData?.characters || []) : getActiveWorkPool();
        const item = pool.find((i) => i.id === id);
        if (item) submitGuess(item);
        return;
      }

      const clueBtn = e.target.closest('[data-clue]');
      if (clueBtn && !clueBtn.disabled) {
        const sess = loadOrCreateSession();
        if (sess) { sess.revealedClues[clueBtn.getAttribute('data-clue')] = true; persistSession(sess); render(); }
        return;
      }

      if (e.target.closest('[data-daily-giveup]')) {
        const sess = loadOrCreateSession();
        if (sess) { sess.gaveUp = true; persistSession(sess); render(); }
        return;
      }

      if (e.target.closest('[data-daily-share]')) {
        const sess = mode === 'universe' || mode === 'cover' ? loadOrCreateSession() : null;
        copyShare(buildShareText(sess));
        return;
      }

      const tlSlot = e.target.closest('[data-tl-slot]');
      if (tlSlot) { placeTimelineCard(Number(tlSlot.getAttribute('data-tl-slot'))); return; }
      if (e.target.closest('[data-tl-replay]')) { initTimeline(true); render(); return; }

      if (e.target.closest('[data-ng-lock]')) { lockNoteGuess(); return; }
      if (e.target.closest('[data-ng-next]')) { nextNoteRound(); return; }
      if (e.target.closest('[data-ng-replay]')) { initNoteGuessr(true); render(); return; }

      const metricBtn = e.target.closest('[data-hl-metric]');
      if (metricBtn) { hlMetric = metricBtn.getAttribute('data-hl-metric'); hlState = null; render(); return; }
      const pickBtn = e.target.closest('[data-hl-pick]');
      if (pickBtn) { handleHLPick(pickBtn.getAttribute('data-hl-pick')); return; }
      if (e.target.closest('[data-hl-replay]')) { initHL(true); render(); }
    });
  }

  window.addEventListener('kuvio:open-submode', (e) => {
    if (e?.detail?.route !== 'daily') return;
    const next = e.detail.mode;
    if (next && ['universe', 'blindtest', 'timeline', 'hl', 'note', 'cover'].includes(next)) {
      mode = next;
      searchQuery = '';
      normalizePackForMode();
      if (root?.classList.contains('active')) {
        render();
        hydrateActiveView();
      }
    }
  });

  onExtensionStatusChange(() => {
    if (root?.classList.contains('active') && pack === 'personal') render();
  });

  return {
    mount() {
      const params = getHashParams();
      const m = params.get('mode');
      if (m && ['universe', 'blindtest', 'timeline', 'hl', 'note', 'cover'].includes(m)) {
        mode = m;
      }
      render();
      hydrateActiveView();
      if (!countdownTimer) {
        countdownTimer = setInterval(() => {
          const el = document.getElementById('daily-countdown');
          if (el) el.textContent = getCountdownToMidnightUtc();
        }, 1000);
      }
    },
    rerender() {
      if (root?.classList.contains('active')) {
        render();
        if (mode === 'blindtest') blindTest.rerender();
      }
    }
  };
}
