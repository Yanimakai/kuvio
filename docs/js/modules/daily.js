// Kuvio Daily — Phase 2 Master Engine v5 (7 Complete Studio Mini-Games)
// 1) Classic (Loldle Works)  2) Personnage du Jour (Daily Anime/Manga Universe)  3) Timeline
// 4) NoteGuessr (5-Round / 5000 pts)  5) Blur Cover  6) Citation (110+ Quotes)  7) Higher or Lower

import { getCachedCover, hydratePackCovers } from '../../data/daily-catalog.js?v=5';
import {
  getQuoteCharactersByPack,
  getCharPortrait,
  hydrateCharacterPortraits
} from '../../data/characters-catalog.js?v=5';
import {
  UNIVERSES_CATALOG,
  getCachedUniverse,
  fetchUniverseCharacters
} from '../../data/universe-engine.js?v=5';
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
} from '../../data/pool-engine.js?v=5';
import { getLang } from '../i18n.js?v=5';

const DAILY_EPOCH = Date.UTC(2026, 11, 1);
const SAVE_PREFIX = 'kuvio_daily_state_v5_';
const STREAK_KEY = 'kuvio_daily_streaks_v5';
const BEST_KEY = 'kuvio_daily_best_v5';

const MONTHS_FR = ['', 'Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'];
const MONTHS_EN = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const DTEXT = {
  fr: {
    kicker: 'Kuvio Daily · 7 Mini-Jeux',
    title: 'Kuvio Daily',
    sub: 'Un pool de 1 750+ œuvres (70 tirées au sort chaque jour), un univers Personnage du Jour différent chaque matin, Timeline, NoteGuessr et import de ta liste AniList / MAL / Trakt / IMDb / Kuvio !',
    modeClassic: 'Classic',
    modeUniverse: 'Perso du Jour',
    modeTimeline: 'Timeline',
    modeNote: 'NoteGuessr',
    modeCover: 'Cover Floutée',
    modeQuote: 'Citation',
    modeHL: 'Higher or Lower',
    packAnime: 'Animé',
    packManga: 'Manga & Manhwa',
    packScreen: 'Films & Séries',
    packPersonal: 'Ma Liste',
    packAll: 'Mix Total',
    runDaily: 'Défi du jour',
    runPractice: 'Infini',
    newRound: 'Nouvelle manche',
    pool70: (total) => `Pool du jour : 70 / ${total}`,
    poolFull: (total) => `Hardcore : ${total}`,
    poolLoading: (n) => `Chargement (${n}...)`,
    streak: 'Streak',
    best: 'Record',
    score: 'Score',
    searchPh: 'Tape le nom d\'une œuvre...',
    searchCharPh: 'Tape le nom d\'un personnage...',
    clue1: 'Indice 1 · Mots-clés ADN',
    clue2: 'Indice 2 · Synopsis caviardé',
    clue3: 'Indice 3 · Silhouette & Structure',
    cClue1: 'Indice 1 · Profil & Archétype',
    cClue2: 'Indice 2 · Contexte de l\'œuvre',
    cClue3: 'Indice 3 · Univers & Initiale',
    uClue1: 'Indice 1 · Bio caviardée',
    uClue2: 'Indice 2 · Portrait flouté',
    uClue3: 'Indice 3 · Structure du nom',
    unlockIn: (n) => `Dans ${n} essai${n > 1 ? 's' : ''}`,
    clickReveal: 'Révéler',
    wordsLbl: (n) => `${n} mot${n > 1 ? 's' : ''}`,
    colWork: 'Œuvre',
    colChar: 'Personnage',
    colRole: 'Rôle',
    colGender: 'Genre',
    colAge: 'Âge',
    colBirth: 'Naissance',
    colRank: 'Rang Fans',
    colYear: 'Année',
    colFormat: 'Format',
    colOrigin: 'Origine',
    colEp: 'Épisodes',
    colCh: 'Chapitres',
    colLen: 'Durée / Ép.',
    colCreator: 'Studio / Auteur',
    colScore: 'Note',
    colGenres: 'Genres',
    roleMain: 'Principal',
    roleSupp: 'Secondaire',
    legExact: 'Exact',
    legClose: 'Proche / Partiel',
    legWrong: 'Différent',
    legArrows: '▲ Plus grand · ▼ Plus petit',
    wonTitle: 'Trouvé !',
    gaveUpTitle: 'La réponse était :',
    inTries: (n) => `En ${n} essai${n > 1 ? 's' : ''}`,
    shareBtn: 'Copier mon résultat',
    copiedToast: 'Résultat copié dans le presse-papiers !',
    nextGame: 'Mini-jeu suivant →',
    giveUp: 'Abandonner',
    blurLevel: (n) => `Flou niveau ${n}/6`,
    blurClear: 'Affiche révélée !',
    quotePrompt: 'Qui a prononcé cette réplique culte ?',
    uniToday: 'Univers du jour',
    uniPick: 'Univers :',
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
    hlOverDesc: (s, b) => `Tu as enchaîné ${s} bonne${s > 1 ? 's' : ''} réponse${s > 1 ? 's' : ''} (Record : ${b}).`,
    hlReplay: 'Rejouer',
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
    kicker: 'Kuvio Daily · 7 Mini-Games',
    title: 'Kuvio Daily',
    sub: 'A 1,750+ work pool (70 shuffled daily), a new Character-of-the-Day universe every morning, Timeline, NoteGuessr, and personal list import from AniList / MAL / Trakt / IMDb / Kuvio!',
    modeClassic: 'Classic',
    modeUniverse: 'Daily Character',
    modeTimeline: 'Timeline',
    modeNote: 'NoteGuessr',
    modeCover: 'Blur Cover',
    modeQuote: 'Quote',
    modeHL: 'Higher or Lower',
    packAnime: 'Anime',
    packManga: 'Manga & Manhwa',
    packScreen: 'Movies & TV',
    packPersonal: 'My List',
    packAll: 'All Mix',
    runDaily: 'Daily Puzzle',
    runPractice: 'Endless',
    newRound: 'New Round',
    pool70: (total) => `Today's Pool: 70 / ${total}`,
    poolFull: (total) => `Hardcore: ${total}`,
    poolLoading: (n) => `Loading (${n}...)`,
    streak: 'Streak',
    best: 'Best',
    score: 'Score',
    searchPh: 'Type any title...',
    searchCharPh: 'Type a character name...',
    clue1: 'Clue 1 · DNA Keywords',
    clue2: 'Clue 2 · Redacted Synopsis',
    clue3: 'Clue 3 · Silhouette & Structure',
    cClue1: 'Clue 1 · Profile & Archetype',
    cClue2: 'Clue 2 · Work Context',
    cClue3: 'Clue 3 · Universe & Initial',
    uClue1: 'Clue 1 · Redacted Bio',
    uClue2: 'Clue 2 · Blurred Portrait',
    uClue3: 'Clue 3 · Name Structure',
    unlockIn: (n) => `In ${n} guess${n > 1 ? 'es' : ''}`,
    clickReveal: 'Reveal',
    wordsLbl: (n) => `${n} word${n > 1 ? 's' : ''}`,
    colWork: 'Title',
    colChar: 'Character',
    colRole: 'Role',
    colGender: 'Gender',
    colAge: 'Age',
    colBirth: 'Birth Month',
    colRank: 'Fan Rank',
    colYear: 'Year',
    colFormat: 'Format',
    colOrigin: 'Origin',
    colEp: 'Episodes',
    colCh: 'Chapters',
    colLen: 'Min / Ep.',
    colCreator: 'Studio / Author',
    colScore: 'Rating',
    colGenres: 'Genres',
    roleMain: 'Main',
    roleSupp: 'Supporting',
    legExact: 'Exact',
    legClose: 'Close / Partial',
    legWrong: 'Miss',
    legArrows: '▲ Higher · ▼ Lower',
    wonTitle: 'Solved!',
    gaveUpTitle: 'The answer was:',
    inTries: (n) => `In ${n} guess${n > 1 ? 'es' : ''}`,
    shareBtn: 'Copy Result',
    copiedToast: 'Result copied to clipboard!',
    nextGame: 'Next Mini-Game →',
    giveUp: 'Give Up',
    blurLevel: (n) => `Blur level ${n}/6`,
    blurClear: 'Cover revealed!',
    quotePrompt: 'Who said this iconic quote?',
    uniToday: 'Today\'s Universe',
    uniPick: 'Universe:',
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
    hlOverDesc: (s, b) => `You scored ${s} in a row (Personal Best: ${b}).`,
    hlReplay: 'Play Again',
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

function getUtcDateInfo() {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const key = `${y}-${m}-${d}`;
  const todayUtc = Date.UTC(y, now.getUTCMonth(), now.getUTCDate());
  const dayNum = Math.max(1, Math.floor((todayUtc - DAILY_EPOCH) / 86400000) + 1);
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
  const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
  const diff = Math.max(0, Math.floor((next - now.getTime()) / 1000));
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
  const yest = new Date(Date.now() - 86400000);
  const yKey = `${yest.getUTCFullYear()}-${String(yest.getUTCMonth() + 1).padStart(2, '0')}-${String(yest.getUTCDate()).padStart(2, '0')}`;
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

function evaluateClassicGuess(guess, target) {
  const yearDiff = target.year - guess.year;
  const yearState = yearDiff === 0 ? 'exact' : Math.abs(yearDiff) <= 3 ? 'close' : 'wrong';
  const yearArrow = yearDiff === 0 ? '' : yearDiff > 0 ? '▲' : '▼';

  const formatState = guess.format === target.format ? 'exact' : 'wrong';

  const lenDiff = target.length - guess.length;
  const lenTol = Math.max(5, Math.round(target.length * 0.2));
  const lenState = lenDiff === 0 ? 'exact' : Math.abs(lenDiff) <= lenTol ? 'close' : 'wrong';
  const lenArrow = lenDiff === 0 ? '' : lenDiff > 0 ? '▲' : '▼';

  const creatorState = guess.creator === target.creator ? 'exact' : 'wrong';

  const scoreDiff = Number((target.score - guess.score).toFixed(1));
  const scoreState = scoreDiff === 0 ? 'exact' : Math.abs(scoreDiff) <= 0.3 ? 'close' : 'wrong';
  const scoreArrow = scoreDiff === 0 ? '' : scoreDiff > 0 ? '▲' : '▼';

  const matches = guess.genres.filter((g) => target.genres.includes(g)).length;
  const genreState = matches === target.genres.length && guess.genres.length === target.genres.length
    ? 'exact' : matches > 0 ? 'close' : 'wrong';

  return {
    year: { state: yearState, arrow: yearArrow },
    format: { state: formatState },
    length: { state: lenState, arrow: lenArrow },
    creator: { state: creatorState },
    score: { state: scoreState, arrow: scoreArrow },
    genres: { state: genreState }
  };
}

function evaluateUniverseCharGuess(guess, target) {
  const roleState = guess.role === target.role ? 'exact' : 'wrong';
  const genderState = guess.gender === target.gender ? 'exact' : 'wrong';

  let ageState = 'wrong';
  let ageArrow = '';
  if (guess.age === null && target.age === null) ageState = 'exact';
  else if (guess.age !== null && target.age !== null) {
    const diff = target.age - guess.age;
    ageState = diff === 0 ? 'exact' : Math.abs(diff) <= 3 ? 'close' : 'wrong';
    ageArrow = diff === 0 ? '' : diff > 0 ? '▲' : '▼';
  }

  let birthState = 'wrong';
  let birthArrow = '';
  if (guess.birthMonth === null && target.birthMonth === null) birthState = 'exact';
  else if (guess.birthMonth !== null && target.birthMonth !== null) {
    const diff = target.birthMonth - guess.birthMonth;
    birthState = diff === 0 ? 'exact' : Math.abs(diff) <= 2 ? 'close' : 'wrong';
    birthArrow = diff === 0 ? '' : diff > 0 ? '▲' : '▼';
  }

  // Popularity rank: #1 is MORE popular than #10 -> if target.rank < guess.rank, target is HIGHER (# closer to 1)
  const rankDiff = guess.rank - target.rank;
  const rankState = rankDiff === 0 ? 'exact' : Math.abs(rankDiff) <= 3 ? 'close' : 'wrong';
  const rankArrow = rankDiff === 0 ? '' : rankDiff > 0 ? '▲' : '▼';

  return {
    role: { state: roleState },
    gender: { state: genderState },
    age: { state: ageState, arrow: ageArrow },
    birth: { state: birthState, arrow: birthArrow },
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
  const url = getCachedCover(item);
  if (url) return `<div class="${cls}" style="background:${item.color || '#1e293b'}"><img src="${url}" alt="" loading="lazy" /></div>`;
  return `<div class="${cls}" style="background:${item.color || '#1e293b'}">${(item.title || '?').slice(0, 2).toUpperCase()}</div>`;
}

function renderCharThumb(ch, cls) {
  const url = getCharPortrait(ch);
  if (url) return `<div class="${cls}" style="background:${ch.color || '#1e293b'}"><img src="${url}" alt="" loading="lazy" /></div>`;
  return `<div class="${cls}" style="background:${ch.color || '#1e293b'}">${(ch.name || '?').slice(0, 2).toUpperCase()}</div>`;
}

export function createDailyController(showToast) {
  const root = document.getElementById('route-daily');
  let mode = 'classic'; // 'classic' | 'universe' | 'timeline' | 'note' | 'cover' | 'quote' | 'hl'
  let pack = 'anime'; // 'anime' | 'manga' | 'screen' | 'personal' | 'all'
  let runType = 'daily';
  let poolScope = 'deck70';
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

  // Game sessions
  const sessions = new Map();
  let hlState = null;
  let tlState = null;
  let ngState = null;

  let searchQuery = '';
  let highlightIdx = 0;
  let countdownTimer = null;

  function normalizePackForMode() {
    if (mode === 'quote' && !['anime', 'manga', 'screen'].includes(pack)) pack = 'anime';
    if (mode === 'universe' && !['anime', 'manga', 'personal'].includes(pack)) pack = 'anime';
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

  function getSelectedUniverse() {
    const list = getUniverseListForPack();
    if (!list.length) return null;
    if (customUniverseId) {
      const found = list.find((u) => String(u.anilistId) === String(customUniverseId));
      if (found) return found;
    }
    const { key } = getUtcDateInfo();
    const idx = hashSeed(`kuvio:universe:v5:${pack}:${key}`) % list.length;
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
    if (mode === 'quote') return `quote_${pack}`;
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
    const idx = hashSeed(`kuvio:v5:${mode}:${pId}:${key}`) % items.length;
    if (mode === 'cover') {
      const otherIdx = hashSeed(`kuvio:v5:classic:${pId}:${key}`) % items.length;
      if (idx === otherIdx && items.length > 1) return items[(idx + 7) % items.length];
    }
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
    let items = [];
    if (mode === 'quote') items = getQuoteCharactersByPack(pack);
    else if (mode === 'universe') items = activeUniverseData?.characters || [];
    else items = getActiveWorkPool();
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
          const lookup = mode === 'quote' || mode === 'universe' ? items : (pack === 'personal' ? personalItems : getMasterPool(pack));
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
      feedback: null, // { ok, text, itemId }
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
      if (st.score > st.best) {
        st.best = st.score;
        saveBestScore(st.bestKey, st.best);
      }
      st.feedback = { ok: true, text: dt('tlOk', card.title, card.year), itemId: card.id };
    } else {
      st.lives -= 1;
      // Insert in true chronological slot so player learns!
      let trueIdx = st.placed.findIndex((p) => p.year > card.year);
      if (trueIdx === -1) trueIdx = st.placed.length;
      st.placed.splice(trueIdx, 0, card);
      st.feedback = { ok: false, text: dt('tlBad', card.title, card.year), itemId: card.id };
    }

    if (st.lives <= 0 || !st.deck.length) {
      st.over = true;
      st.current = null;
    } else {
      st.current = st.deck.shift();
    }
    render();
  }

  // --- NoteGuessr State (5 Rounds / 5000 pts) ---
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
    if (st.idx === 4 && st.totalScore > st.best) {
      st.best = st.totalScore;
      saveBestScore(st.bestKey, st.best);
    }
    render();
  }

  function nextNoteRound() {
    const st = initNoteGuessr();
    if (!st || !st.locked) return;
    if (st.idx >= 4) {
      st.finished = true;
    } else {
      st.idx += 1;
      st.guessVal = 8.0;
      st.locked = false;
    }
    render();
  }

  // --- Higher or Lower State ---
  function initHL(reset = false) {
    const items = getActiveWorkPool();
    if (items.length < 2) return null;
    const key = `hl_${effectivePackId()}_${hlMetric}`;
    if (!reset && hlState && hlState.key === key) return hlState;
    const pool = [...items];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    hlState = { key, pool, cursor: 1, left: pool[0], right: pool[1], streak: 0, best: getBestScore(key), phase: 'ask', result: null };
    return hlState;
  }

  function pickNextHLItem(st) {
    st.cursor += 1;
    if (st.cursor >= st.pool.length) {
      const pool = [...getActiveWorkPool()];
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
    if (mode === 'quote' || mode === 'universe') {
      const pool = mode === 'quote' ? getQuoteCharactersByPack(pack) : (activeUniverseData?.characters || []);
      return pool
        .filter((ch) => !guessedIds.has(ch.id))
        .filter((ch) => !q || ch.name.toLowerCase().includes(q) || (ch.work || '').toLowerCase().includes(q) || (ch.aliases || []).some((a) => a.toLowerCase().includes(q)))
        .slice(0, 9);
    }
    const pool = getActiveWorkPool();
    return pool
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
      const rows = [...sess.guesses].reverse().map((g) => {
        const ev = evaluateUniverseCharGuess(g, sess.target);
        const sq = (s) => (s === 'exact' ? '🟩' : s === 'close' ? '🟧' : '🟥');
        return [ev.role.state, ev.gender.state, ev.age.state, ev.birth.state, ev.rank.state].map(sq).join('');
      });
      return `Kuvio Character #${dayNum} (${activeUniverseData?.title || ''})\n${sess.won ? `${sess.guesses.length} tries` : '🏳️'}\n${rows.join('\n')}\n${url}`;
    }
    if (mode === 'classic') {
      const rows = [...sess.guesses].reverse().map((g) => {
        const ev = evaluateClassicGuess(g, sess.target);
        const sq = (s) => (s === 'exact' ? '🟩' : s === 'close' ? '🟧' : '🟥');
        return [ev.year.state, ev.format.state, ev.length.state, ev.creator.state, ev.score.state, ev.genres.state].map(sq).join('');
      });
      return `Kuvio Daily #${dayNum} (${packName})\n${sess.won ? `${sess.guesses.length} tries` : '🏳️'}\n${rows.join('\n')}\n${url}`;
    }
    const bar = sess.guesses.slice().reverse().map((g) => (g.id === sess.target.id ? '🟩' : '🟥')).join('');
    return `Kuvio ${mode === 'quote' ? 'Quote' : 'Cover'} #${dayNum} (${packName})\n${sess.won ? `${sess.guesses.length} tries ${bar}` : '🏳️'}\n${url}`;
  }

  function copyShare(text) {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast(dt('copiedToast'))).catch(() => showToast(dt('copiedToast')));
    } else showToast(dt('copiedToast'));
  }

  function renderPersonalBar() {
    if (pack !== 'personal' || mode === 'quote') return '';
    if (!trackerEditing && personalMeta && personalItems.length) {
      return `
        <div class="tracker-bar">
          <div class="tracker-row">
            <span class="badge badge-green">✓ ${dt('srcLoaded', personalMeta.source, personalMeta.label, personalMeta.count)}</span>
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
          <button type="button" class="tracker-tab-btn ${trackerSource === 'kuvio' ? 'active' : ''}" data-tracker-src="kuvio">Backup Kuvio (JSON)</button>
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
                <input type="text" id="tracker-username-input" class="anilist-input" value="${trackerInput.replace(/"/g, '&quot;')}" placeholder="${trackerSource === 'trakt' ? dt('srcTraktPh') : dt('srcAnilistPh')}" autocomplete="off" />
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
        ${trackerError ? `<div class="anilist-error">${trackerError}</div>` : ''}
      </div>
    `;
  }

  function renderSearchBox(opts, isChar) {
    return `
      <div class="daily-search-wrap">
        <div class="daily-search-box">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input type="text" id="daily-search-input" class="daily-search-input" autocomplete="off" value="${searchQuery.replace(/"/g, '&quot;')}" placeholder="${isChar ? dt('searchCharPh') : dt('searchPh')}" />
          <button type="button" class="btn btn-ghost btn-sm" data-daily-giveup>🏳️ ${dt('giveUp')}</button>
        </div>
        <div class="daily-dropdown ${searchQuery.trim().length > 0 && opts.length > 0 ? 'open' : ''}" id="daily-dropdown">
          ${opts
            .map((o, i) => `
              <button type="button" class="daily-option ${i === highlightIdx ? 'highlighted' : ''}" data-pick-id="${o.id}">
                ${isChar ? renderCharThumb(o, 'daily-opt-thumb') : renderWorkThumb(o, 'daily-opt-thumb')}
                <div>
                  <div class="daily-opt-title">${isChar ? o.name : o.title}</div>
                  <div class="daily-opt-meta">${isChar ? (o.work || '') : `${o.year} · ${o.format} · ${o.creator}`}</div>
                </div>
              </button>
            `)
            .join('')}
        </div>
      </div>
    `;
  }

  function renderVictoryBanner(sess) {
    const order = ['classic', 'universe', 'timeline', 'note', 'cover', 'quote', 'hl'];
    const nextMode = order[(order.indexOf(mode) + 1) % order.length];
    const isChar = mode === 'quote' || mode === 'universe';
    const title = isChar ? sess.target.name : sess.target.title;
    const meta = isChar ? sess.target.work : `${sess.target.year} · ${sess.target.creator} · ⭐ ${sess.target.score.toFixed(1)}`;
    const thumb = isChar ? renderCharThumb(sess.target, 'daily-victory-cover') : renderWorkThumb(sess.target, 'daily-victory-cover');

    return `
      <div class="daily-victory ${sess.gaveUp ? 'gave-up' : ''}">
        ${thumb}
        <div>
          <h2>${sess.won ? dt('wonTitle') : dt('gaveUpTitle')} ${title}</h2>
          <p class="daily-victory-sub">
            ${sess.won ? dt('inTries', sess.guesses.length) + ' · ' : ''}${meta}
            ${runType === 'daily' ? ` · ${dt('nextDailyIn')} <strong id="daily-countdown" style="font-family:var(--font-mono);color:var(--amber-300);">${getCountdownToMidnightUtc()}</strong>` : ''}
          </p>
          <div class="daily-victory-actions">
            <button type="button" class="btn btn-amber-solid btn-sm" data-daily-share>${dt('shareBtn')}</button>
            ${runType === 'practice' ? `<button type="button" class="btn btn-amber btn-sm" data-daily-new-round>${dt('newRound')}</button>` : ''}
            <button type="button" class="btn btn-surface btn-sm" data-daily-mode="${nextMode}">${dt('nextGame')}</button>
          </div>
        </div>
      </div>
    `;
  }

  // --- MODE 1: CLASSIC WORKS ---
  function renderClassic(sess) {
    if (!sess) return `<div class="hl-gameover"><p style="color:var(--text-secondary);">${dt('srcEmptyPrompt')}</p></div>`;
    const tries = sess.guesses.length;
    const finished = sess.won || sess.gaveUp;
    const isMangaLike = pack === 'manga' || (pack === 'personal' && personalMeta?.mediaType === 'MANGA');
    const colFormat = isMangaLike ? dt('colOrigin') : dt('colFormat');
    const colLength = isMangaLike ? dt('colCh') : pack === 'screen' ? dt('colLen') : dt('colEp');
    const lang = getLang();

    const c1U = tries >= 2 || finished, c2U = tries >= 4 || finished, c3U = tries >= 6 || finished;
    const c1R = Boolean(sess.revealedClues.c1) || finished, c2R = Boolean(sess.revealedClues.c2) || finished, c3R = Boolean(sess.revealedClues.c3) || finished;
    const dnaTags = (sess.target.dnaTags?.length) ? sess.target.dnaTags : (sess.target.genres || []).slice(0, 3);
    const synopsisText = sess.target.redacted || sess.target.clue?.[lang] || sess.target.clue?.en || '';
    const coverUrl = getCachedCover(sess.target);
    const opts = !finished ? getFilteredOptions(sess) : [];

    return `
      ${finished ? renderVictoryBanner(sess) : ''}
      <div class="clues-bar">
        <button type="button" class="clue-card ${c1U ? 'unlocked' : ''} ${c1R ? 'revealed' : ''}" data-clue="c1" ${!c1U ? 'disabled' : ''}>
          <div class="clue-head"><span>${dt('clue1')}</span><span>${c1R ? '✓' : c1U ? dt('clickReveal') : dt('unlockIn', 2 - tries)}</span></div>
          ${c1R ? `<div class="clue-dna-tags">${dnaTags.map((tg) => `<span class="clue-dna-chip">${tg}</span>`).join('')}</div>` : ''}
        </button>
        <button type="button" class="clue-card ${c2U ? 'unlocked' : ''} ${c2R ? 'revealed' : ''}" data-clue="c2" ${!c2U ? 'disabled' : ''}>
          <div class="clue-head"><span>${dt('clue2')}</span><span>${c2R ? '✓' : c2U ? dt('clickReveal') : dt('unlockIn', 4 - tries)}</span></div>
          ${c2R ? `<div class="clue-text">${formatRedactedHtml(synopsisText)}</div>` : ''}
        </button>
        <button type="button" class="clue-card ${c3U ? 'unlocked' : ''} ${c3R ? 'revealed' : ''}" data-clue="c3" ${!c3U ? 'disabled' : ''}>
          <div class="clue-head"><span>${dt('clue3')}</span><span>${c3R ? '✓' : c3U ? dt('clickReveal') : dt('unlockIn', 6 - tries)}</span></div>
          ${c3R ? `<div class="clue-blur-row">${coverUrl ? `<div class="clue-blur-thumb"><img src="${coverUrl}" alt="" /></div>` : ''}<div class="clue-text" style="margin-top:0;font-family:var(--font-mono);color:var(--amber-300);">${structureHint(sess.target.title)}</div></div>` : ''}
        </button>
      </div>
      ${!finished ? renderSearchBox(opts, false) : ''}
      ${sess.guesses.length > 0 ? `
        <div class="loldle-scroll"><div class="loldle-grid">
          <div class="loldle-head">
            <span>${dt('colWork')}</span><span>${dt('colYear')}</span><span>${colFormat}</span><span>${colLength}</span><span>${dt('colCreator')}</span><span>${dt('colScore')}</span><span>${dt('colGenres')}</span>
          </div>
          ${sess.guesses.map((g, idx) => {
            const ev = evaluateClassicGuess(g, sess.target);
            const lenUnit = pack === 'screen' ? (g.format === 'Movie' ? ' min' : ' ep') : '';
            return `
              <div class="loldle-row ${idx === 0 && g.id === sess.lastAddedId ? 'is-new' : ''}">
                <div class="loldle-cell work-cell">${renderWorkThumb(g, 'loldle-work-thumb')}<span>${g.title}</span></div>
                <div class="loldle-cell ${ev.year.state}"><span>${g.year}</span>${ev.year.arrow ? `<span class="loldle-arrow">${ev.year.arrow}</span>` : ''}</div>
                <div class="loldle-cell ${ev.format.state}"><span>${g.format}</span></div>
                <div class="loldle-cell ${ev.length.state}"><span>${g.length}${lenUnit}</span>${ev.length.arrow ? `<span class="loldle-arrow">${ev.length.arrow}</span>` : ''}</div>
                <div class="loldle-cell ${ev.creator.state}"><span>${g.creator}</span></div>
                <div class="loldle-cell ${ev.score.state}"><span>${g.score.toFixed(1)}</span>${ev.score.arrow ? `<span class="loldle-arrow">${ev.score.arrow}</span>` : ''}</div>
                <div class="loldle-cell ${ev.genres.state}"><span style="font-size:0.76rem;">${g.genres.join(' · ')}</span></div>
              </div>`;
          }).join('')}
        </div></div>
        <div class="loldle-legend">
          <span class="legend-item"><span class="legend-swatch" style="background:#10b981;"></span>${dt('legExact')}</span>
          <span class="legend-item"><span class="legend-swatch" style="background:#f59e0b;"></span>${dt('legClose')}</span>
          <span class="legend-item"><span class="legend-swatch" style="background:#ef4444;"></span>${dt('legWrong')}</span>
          <span class="legend-item">${dt('legArrows')}</span>
        </div>
      ` : ''}
    `;
  }

  // --- MODE 2: PERSONNAGE DU JOUR (DAILY ANIME / MANGA UNIVERSE) ---
  function renderUniverseMode(sess) {
    const list = getUniverseListForPack();
    if (pack === 'personal' && !list.length) {
      return `<div class="hl-gameover"><p style="color:var(--text-secondary);">${dt('uniPersonalEmpty')}</p></div>`;
    }
    if (universeLoading) {
      return `<div class="hl-gameover"><p style="color:var(--amber-300);font-weight:700;">⏳ ${dt('uniLoading')}</p></div>`;
    }
    if (universeError || !activeUniverseData || !sess) {
      return `<div class="hl-gameover"><p style="color:var(--text-secondary);">${universeError || dt('uniErr')}</p></div>`;
    }

    const tries = sess.guesses.length;
    const finished = sess.won || sess.gaveUp;
    const months = getLang() === 'fr' ? MONTHS_FR : MONTHS_EN;
    const c1U = tries >= 2 || finished, c2U = tries >= 4 || finished, c3U = tries >= 6 || finished;
    const c1R = Boolean(sess.revealedClues.c1) || finished, c2R = Boolean(sess.revealedClues.c2) || finished, c3R = Boolean(sess.revealedClues.c3) || finished;
    const opts = !finished ? getFilteredOptions(sess) : [];

    return `
      <div class="universe-banner">
        <div class="universe-banner-left">
          ${activeUniverseData.coverUrl ? `<div class="universe-cover"><img src="${activeUniverseData.coverUrl}" alt="" /></div>` : ''}
          <div>
            <div style="font-size:0.72rem;text-transform:uppercase;letter-spacing:0.07em;color:var(--amber-300);font-weight:700;">${runType === 'daily' && !customUniverseId ? dt('uniToday') : dt('uniPick')}</div>
            <div style="font-family:var(--font-display);font-size:1.22rem;font-weight:800;">${activeUniverseData.title}</div>
            <div style="font-size:0.78rem;color:var(--text-secondary);">${activeUniverseData.characters.length} ${getLang() === 'fr' ? 'personnages dans ce pool' : 'characters in this pool'}</div>
          </div>
        </div>
        <select id="universe-select" class="universe-select" aria-label="Choose universe">
          ${list.map((u) => `<option value="${u.anilistId}" ${u.anilistId === activeUniverseData.anilistId ? 'selected' : ''}>${u.title}</option>`).join('')}
        </select>
      </div>

      ${finished ? renderVictoryBanner(sess) : ''}

      <div class="clues-bar">
        <button type="button" class="clue-card ${c1U ? 'unlocked' : ''} ${c1R ? 'revealed' : ''}" data-clue="c1" ${!c1U ? 'disabled' : ''}>
          <div class="clue-head"><span>${dt('uClue1')}</span><span>${c1R ? '✓' : c1U ? dt('clickReveal') : dt('unlockIn', 2 - tries)}</span></div>
          ${c1R ? `<div class="clue-text">${formatRedactedHtml(sess.target.redactedBio || `${sess.target.role === 'MAIN' ? dt('roleMain') : dt('roleSupp')} · ${sess.target.gender}`)}</div>` : ''}
        </button>

        <button type="button" class="clue-card ${c2U ? 'unlocked' : ''} ${c2R ? 'revealed' : ''}" data-clue="c2" ${!c2U ? 'disabled' : ''}>
          <div class="clue-head"><span>${dt('uClue2')}</span><span>${c2R ? '✓' : c2U ? dt('clickReveal') : dt('unlockIn', 4 - tries)}</span></div>
          ${c2R && sess.target.imageUrl ? `<div class="clue-blur-row"><div class="clue-blur-thumb"><img src="${sess.target.imageUrl}" alt="" /></div><span class="clue-text" style="margin-top:0;color:var(--text-secondary);">${sess.target.role === 'MAIN' ? dt('roleMain') : dt('roleSupp')}</span></div>` : ''}
        </button>

        <button type="button" class="clue-card ${c3U ? 'unlocked' : ''} ${c3R ? 'revealed' : ''}" data-clue="c3" ${!c3U ? 'disabled' : ''}>
          <div class="clue-head"><span>${dt('uClue3')}</span><span>${c3R ? '✓' : c3U ? dt('clickReveal') : dt('unlockIn', 6 - tries)}</span></div>
          ${c3R ? `<div class="clue-text" style="font-family:var(--font-mono);color:var(--amber-300);">${structureHint(sess.target.name)}</div>` : ''}
        </button>
      </div>

      ${!finished ? renderSearchBox(opts, true) : ''}

      ${sess.guesses.length > 0 ? `
        <div class="loldle-scroll"><div class="loldle-grid">
          <div class="loldle-head cols-6">
            <span>${dt('colChar')}</span><span>${dt('colRole')}</span><span>${dt('colGender')}</span><span>${dt('colAge')}</span><span>${dt('colBirth')}</span><span>${dt('colRank')}</span>
          </div>
          ${sess.guesses.map((g, idx) => {
            const ev = evaluateUniverseCharGuess(g, sess.target);
            const roleLbl = g.role === 'MAIN' ? dt('roleMain') : dt('roleSupp');
            const birthLbl = g.birthMonth ? months[g.birthMonth] : '?';
            return `
              <div class="loldle-row cols-6 ${idx === 0 && g.id === sess.lastAddedId ? 'is-new' : ''}">
                <div class="loldle-cell work-cell">${renderCharThumb(g, 'loldle-work-thumb')}<span>${g.name}</span></div>
                <div class="loldle-cell ${ev.role.state}"><span>${roleLbl}</span></div>
                <div class="loldle-cell ${ev.gender.state}"><span>${g.gender}</span></div>
                <div class="loldle-cell ${ev.age.state}"><span>${g.age !== null ? g.age : '?'}</span>${ev.age.arrow ? `<span class="loldle-arrow">${ev.age.arrow}</span>` : ''}</div>
                <div class="loldle-cell ${ev.birth.state}"><span>${birthLbl}</span>${ev.birth.arrow ? `<span class="loldle-arrow">${ev.birth.arrow}</span>` : ''}</div>
                <div class="loldle-cell ${ev.rank.state}"><span>#${g.rank}</span>${ev.rank.arrow ? `<span class="loldle-arrow">${ev.rank.arrow}</span>` : ''}</div>
              </div>`;
          }).join('')}
        </div></div>
        <div class="loldle-legend">
          <span class="legend-item"><span class="legend-swatch" style="background:#10b981;"></span>${dt('legExact')}</span>
          <span class="legend-item"><span class="legend-swatch" style="background:#f59e0b;"></span>${dt('legClose')}</span>
          <span class="legend-item"><span class="legend-swatch" style="background:#ef4444;"></span>${dt('legWrong')}</span>
          <span class="legend-item">${dt('legArrows')}</span>
        </div>
      ` : ''}
    `;
  }

  // --- MODE 3: TIMELINE ---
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

    const hearts = '❤️'.repeat(st.lives) + '🖤'.repeat(Math.max(0, 3 - st.lives));
    return `
      <div class="timeline-hud">
        <div class="timeline-hearts">${hearts}</div>
        <div class="daily-stats-strip">
          <span class="daily-stat-pill">${dt('score')} <strong>${st.score}</strong></span>
          <span class="daily-stat-pill">${dt('best')} <strong>${st.best}</strong></span>
        </div>
      </div>

      ${st.feedback ? `<div class="timeline-feedback ${st.feedback.ok ? 'ok' : 'bad'}">${st.feedback.text}</div>` : ''}

      <p style="text-align:center;color:var(--text-secondary);font-size:0.9rem;margin-bottom:12px;">${dt('tlPrompt')}</p>

      <div class="timeline-active-card">
        ${renderWorkThumb(st.current, 'timeline-active-poster')}
        <div>
          <span class="badge badge-amber" style="margin-bottom:6px;">${st.current.format} · ?</span>
          <h3 style="font-family:var(--font-display);font-size:1.28rem;font-weight:800;">${st.current.title}</h3>
          <p style="margin-top:4px;font-size:0.86rem;color:var(--text-secondary);">${st.current.creator} · ${(st.current.genres || []).join(' · ')}</p>
        </div>
      </div>

      <div class="timeline-rail">
        <button type="button" class="timeline-slot-btn" data-tl-slot="0"><span>+</span><span>${dt('tlPlaceHere')}</span></button>
        ${st.placed
          .map((item, idx) => `
            <div class="timeline-placed-card ${st.feedback?.itemId === item.id ? (st.feedback.ok ? 'just-ok' : 'just-bad') : ''}">
              <span class="timeline-placed-year">${item.year}</span>
              ${renderWorkThumb(item, 'timeline-placed-thumb')}
              <span class="timeline-placed-title">${item.title}</span>
            </div>
            <button type="button" class="timeline-slot-btn" data-tl-slot="${idx + 1}"><span>+</span><span>${dt('tlPlaceHere')}</span></button>
          `)
          .join('')}
      </div>
    `;
  }

  // --- MODE 4: NOTEGUESSR (5 ROUNDS / 5000 PTS) ---
  function renderNoteGuessrMode() {
    const st = initNoteGuessr();
    if (!st) return `<div class="hl-gameover"><p style="color:var(--text-secondary);">${dt('srcEmptyPrompt')}</p></div>`;

    if (st.finished) {
      const rank = st.totalScore >= 4500 ? 'S' : st.totalScore >= 3800 ? 'A' : st.totalScore >= 3000 ? 'B' : 'C';
      return `
        <div class="hl-gameover" style="max-width:620px;">
          <span class="kicker"><span class="kicker-dot"></span>${dt('ngSummaryTitle')} · Rang ${rank}</span>
          <div class="hl-gameover-score">${formatNumber(st.totalScore)} <span style="font-size:1.2rem;color:var(--text-muted);">/ 5 000</span></div>
          <p style="color:var(--text-secondary);font-size:0.9rem;">${dt('best')} : <strong style="color:var(--amber-300);">${formatNumber(st.best)}</strong></p>
          <div class="ng-summary-list">
            ${st.history.map((h) => `
              <div class="ng-summary-row">
                <strong style="color:var(--text-primary);">${h.item.title}</strong>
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
              <span class="badge" style="margin-bottom:8px;">${cur.year} · ${cur.format}</span>
              <h2 style="font-family:var(--font-display);font-size:1.5rem;font-weight:800;">${cur.title}</h2>
              <p style="margin-top:6px;color:var(--text-secondary);font-size:0.9rem;">${cur.creator} · ${(cur.genres || []).join(' · ')}</p>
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

  // --- MODE 5: BLUR COVER ---
  function renderCoverMode(sess) {
    if (!sess) return `<div class="hl-gameover"><p style="color:var(--text-secondary);">${dt('srcEmptyPrompt')}</p></div>`;
    const wrongCount = sess.guesses.filter((g) => g.id !== sess.target.id).length;
    const finished = sess.won || sess.gaveUp;
    const blurSteps = [25, 18, 12, 7.5, 4, 1.8];
    const scaleSteps = [1.4, 1.3, 1.22, 1.14, 1.07, 1.02];
    const stepIdx = Math.min(wrongCount, blurSteps.length - 1);
    const blurPx = finished ? 0 : blurSteps[stepIdx];
    const scaleVal = finished ? 1 : scaleSteps[stepIdx];
    const coverUrl = getCachedCover(sess.target);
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
        <div class="cover-frame" style="background:${sess.target.color || '#1e293b'}">
          ${coverUrl ? `<img src="${coverUrl}" alt="Mystery Cover" style="filter:blur(${blurPx}px);transform:scale(${scaleVal});" />` : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:2rem;">?</div>`}
          <span class="cover-blur-badge">${finished ? dt('blurClear') : dt('blurLevel', Math.max(1, 6 - wrongCount))}</span>
        </div>
        ${metaClues.length ? `<div class="cover-clues-row">${metaClues.map((c) => `<span class="badge badge-amber">${c}</span>`).join('')}</div>` : ''}
        ${wrongCount >= 5 && !finished && redactedText ? `<p style="max-width:540px;text-align:center;color:var(--text-secondary);font-size:0.86rem;margin-bottom:16px;line-height:1.55;">${formatRedactedHtml(redactedText)}</p>` : ''}
        ${!finished ? `<div style="width:100%;">${renderSearchBox(opts, false)}</div>` : ''}
        ${sess.guesses.length > 0 ? `<div class="cover-wrong-list">${sess.guesses.filter((g) => g.id !== sess.target.id).map((g) => `<span class="cover-wrong-chip">✕ ${g.title}</span>`).join('')}</div>` : ''}
      </div>
    `;
  }

  // --- MODE 6: CITATION (110+ QUOTES) ---
  function renderQuoteMode(sess) {
    if (!sess) return '';
    const tries = sess.guesses.length;
    const finished = sess.won || sess.gaveUp;
    const lang = getLang();
    const c1U = tries >= 2 || finished, c2U = tries >= 4 || finished, c3U = tries >= 6 || finished;
    const c1R = Boolean(sess.revealedClues.c1) || finished, c2R = Boolean(sess.revealedClues.c2) || finished, c3R = Boolean(sess.revealedClues.c3) || finished;
    const opts = !finished ? getFilteredOptions(sess) : [];

    return `
      ${finished ? renderVictoryBanner(sess) : ''}
      <div class="quote-arena">
        <div class="quote-card">
          <div class="quote-mark">“</div>
          <p class="quote-text">${sess.target.quote?.[lang] || sess.target.quote?.en || ''}</p>
          <div class="quote-sub">${dt('quotePrompt')}</div>
        </div>
        <div class="clues-bar" style="width:100%;">
          <button type="button" class="clue-card ${c1U ? 'unlocked' : ''} ${c1R ? 'revealed' : ''}" data-clue="c1" ${!c1U ? 'disabled' : ''}>
            <div class="clue-head"><span>${dt('cClue1')}</span><span>${c1R ? '✓' : c1U ? dt('clickReveal') : dt('unlockIn', 2 - tries)}</span></div>
            ${c1R ? `<div class="clue-text">${sess.target.profile?.[lang] || sess.target.profile?.en || ''}</div>` : ''}
          </button>
          <button type="button" class="clue-card ${c2U ? 'unlocked' : ''} ${c2R ? 'revealed' : ''}" data-clue="c2" ${!c2U ? 'disabled' : ''}>
            <div class="clue-head"><span>${dt('cClue2')}</span><span>${c2R ? '✓' : c2U ? dt('clickReveal') : dt('unlockIn', 4 - tries)}</span></div>
            ${c2R ? `<div class="clue-text">${sess.target.context?.[lang] || sess.target.context?.en || ''}</div>` : ''}
          </button>
          <button type="button" class="clue-card ${c3U ? 'unlocked' : ''} ${c3R ? 'revealed' : ''}" data-clue="c3" ${!c3U ? 'disabled' : ''}>
            <div class="clue-head"><span>${dt('cClue3')}</span><span>${c3R ? '✓' : c3U ? dt('clickReveal') : dt('unlockIn', 6 - tries)}</span></div>
            ${c3R ? `<div class="clue-text"><strong style="color:var(--amber-300);">${sess.target.work}</strong> · <span style="font-family:var(--font-mono);">${structureHint(sess.target.name)}</span></div>` : ''}
          </button>
        </div>
        ${!finished ? `<div style="width:100%;">${renderSearchBox(opts, true)}</div>` : ''}
        ${sess.guesses.length > 0 ? `<div class="cover-wrong-list">${sess.guesses.filter((g) => g.id !== sess.target.id).map((g) => `<span class="cover-wrong-chip">✕ ${g.name} (${g.work})</span>`).join('')}</div>` : ''}
      </div>
    `;
  }

  // --- MODE 7: HIGHER OR LOWER ---
  function renderHigherLower() {
    const st = initHL();
    if (!st) return `<div class="hl-gameover"><p style="color:var(--text-secondary);">${dt('srcEmptyPrompt')}</p></div>`;
    const isMembers = hlMetric === 'members';
    const leftVal = isMembers ? formatNumber(st.left.members) : st.left.score.toFixed(1);
    const rightVal = isMembers ? formatNumber(st.right.members) : st.right.score.toFixed(1);
    const unit = isMembers ? dt('hlMembersUnit') : dt('hlScoreUnit');
    const leftUrl = getCachedCover(st.left), rightUrl = getCachedCover(st.right);

    if (st.phase === 'over') {
      return `
        <div class="hl-gameover">
          <span class="kicker"><span class="kicker-dot"></span>${dt('hlOverTitle')}</span>
          <div class="hl-gameover-score">${st.streak}</div>
          <p style="color:var(--text-secondary);font-size:0.95rem;">${dt('hlOverDesc', st.streak, st.best)}</p>
          <p style="margin-top:10px;font-size:0.85rem;color:var(--text-muted);">${st.left.title} (${leftVal}) vs ${st.right.title} (<strong style="color:var(--amber-300)">${rightVal}</strong>)</p>
          <div style="margin-top:24px;display:flex;flex-wrap:wrap;justify-content:center;gap:10px;">
            <button type="button" class="btn btn-amber-solid" data-hl-replay>${dt('hlReplay')}</button>
            <button type="button" class="btn btn-surface" data-daily-share>${dt('hlShare')}</button>
          </div>
        </div>
      `;
    }

    return `
      <div class="hl-topbar">
        <div class="daily-run-toggle">
          <button type="button" class="daily-run-btn ${hlMetric === 'members' ? 'active' : ''}" data-hl-metric="members">👥 ${dt('hlMembers')}</button>
          <button type="button" class="daily-run-btn ${hlMetric === 'score' ? 'active' : ''}" data-hl-metric="score">⭐ ${dt('hlScore')}</button>
        </div>
        <div class="daily-stats-strip">
          <span class="daily-stat-pill">${dt('streak')} <strong>${st.streak}</strong></span>
          <span class="daily-stat-pill">${dt('best')} <strong>${st.best}</strong></span>
        </div>
      </div>
      <div class="hl-arena">
        <div class="hl-card">
          <div class="hl-card-bg" style="${leftUrl ? `background-image:url('${leftUrl}')` : `background:${st.left.color || '#1e293b'}`}"></div>
          <div class="hl-card-scrim"></div>
          <div class="hl-card-content">
            ${renderWorkThumb(st.left, 'hl-poster-mini')}
            <div class="hl-title">${st.left.title}</div>
            <div class="hl-meta">${st.left.year} · ${st.left.creator}</div>
            <div class="hl-value">${leftVal}</div>
            <div class="hl-unit">${unit}</div>
          </div>
        </div>
        <div class="hl-vs-col"><div class="hl-vs-badge ${st.result || ''}">${st.result === 'correct' ? '✓' : st.result === 'wrong' ? '✕' : 'VS'}</div></div>
        <div class="hl-card">
          <div class="hl-card-bg" style="${rightUrl ? `background-image:url('${rightUrl}')` : `background:${st.right.color || '#1e293b'}`}"></div>
          <div class="hl-card-scrim"></div>
          <div class="hl-card-content">
            ${renderWorkThumb(st.right, 'hl-poster-mini')}
            <div class="hl-title">${st.right.title}</div>
            <div class="hl-meta">${st.right.year} · ${st.right.creator}</div>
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
      render();
      setTimeout(() => { if (hlState === st) { st.phase = 'over'; render(); } }, 1050);
    }
  }

  function renderPackButtons() {
    if (mode === 'quote') {
      return `
        <div class="daily-pack-row">
          <button type="button" class="daily-pack-btn ${pack === 'anime' ? 'active' : ''}" data-daily-pack="anime">${dt('packAnime')} (${getQuoteCharactersByPack('anime').length})</button>
          <button type="button" class="daily-pack-btn ${pack === 'manga' ? 'active' : ''}" data-daily-pack="manga">${dt('packManga')} (${getQuoteCharactersByPack('manga').length})</button>
          <button type="button" class="daily-pack-btn ${pack === 'screen' ? 'active' : ''}" data-daily-pack="screen">${dt('packScreen')} (${getQuoteCharactersByPack('screen').length})</button>
        </div>`;
    }
    if (mode === 'universe') {
      return `
        <div class="daily-pack-row">
          <button type="button" class="daily-pack-btn ${pack === 'anime' ? 'active' : ''}" data-daily-pack="anime">${dt('packAnime')} (${UNIVERSES_CATALOG.anime.length})</button>
          <button type="button" class="daily-pack-btn ${pack === 'manga' ? 'active' : ''}" data-daily-pack="manga">${dt('packManga')} (${UNIVERSES_CATALOG.manga.length})</button>
          <button type="button" class="daily-pack-btn ${pack === 'personal' ? 'active' : ''}" data-daily-pack="personal">🎯 ${dt('packPersonal')}</button>
        </div>`;
    }
    return `
      <div class="daily-pack-row">
        <button type="button" class="daily-pack-btn ${pack === 'anime' ? 'active' : ''}" data-daily-pack="anime">${dt('packAnime')} (${getMasterPool('anime').length})</button>
        <button type="button" class="daily-pack-btn ${pack === 'manga' ? 'active' : ''}" data-daily-pack="manga">${dt('packManga')} (${getMasterPool('manga').length})</button>
        <button type="button" class="daily-pack-btn ${pack === 'screen' ? 'active' : ''}" data-daily-pack="screen">${dt('packScreen')} (${getMasterPool('screen').length})</button>
        <button type="button" class="daily-pack-btn ${pack === 'personal' ? 'active' : ''}" data-daily-pack="personal">🎯 ${dt('packPersonal')}</button>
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
    const isGuessMode = ['classic', 'universe', 'cover', 'quote'].includes(mode);
    const sess = isGuessMode ? loadOrCreateSession() : null;
    const showPoolToggle = (mode === 'classic' || mode === 'cover') && pack !== 'personal';
    const curPoolStatus = !['quote', 'universe'].includes(mode) && pack !== 'personal' ? getPoolStatus(pack) : null;

    root.innerHTML = `
      <section class="daily-page">
        <div class="container">
          <div class="daily-header">
            <div class="daily-title-block">
              <span class="kicker"><span class="kicker-dot"></span>${dt('kicker')} #${dayNum}</span>
              <h1>${dt('title')}</h1>
              <p>${dt('sub')}</p>
            </div>
            <div class="daily-stats-strip">
              ${isGuessMode ? `<span class="daily-stat-pill">🔥 ${dt('streak')} <strong>${activeStreak}</strong></span>` : ''}
              <button type="button" class="btn btn-surface btn-sm" data-route="home">← ${getLang() === 'fr' ? 'Accueil' : 'Home'}</button>
            </div>
          </div>

          <div class="daily-controls">
            <div class="daily-mode-tabs">
              <button type="button" class="daily-mode-btn ${mode === 'classic' ? 'active' : ''}" data-daily-mode="classic">🎯 ${dt('modeClassic')}</button>
              <button type="button" class="daily-mode-btn ${mode === 'universe' ? 'active' : ''}" data-daily-mode="universe">👤 ${dt('modeUniverse')}</button>
              <button type="button" class="daily-mode-btn ${mode === 'timeline' ? 'active' : ''}" data-daily-mode="timeline">📅 ${dt('modeTimeline')}</button>
              <button type="button" class="daily-mode-btn ${mode === 'note' ? 'active' : ''}" data-daily-mode="note">⭐ ${dt('modeNote')}</button>
              <button type="button" class="daily-mode-btn ${mode === 'cover' ? 'active' : ''}" data-daily-mode="cover">👁️ ${dt('modeCover')}</button>
              <button type="button" class="daily-mode-btn ${mode === 'quote' ? 'active' : ''}" data-daily-mode="quote">💬 ${dt('modeQuote')}</button>
              <button type="button" class="daily-mode-btn ${mode === 'hl' ? 'active' : ''}" data-daily-mode="hl">⚡ ${dt('modeHL')}</button>
            </div>
            ${renderPackButtons()}
          </div>

          ${renderPersonalBar()}

          ${
            mode !== 'hl'
              ? `
            <div class="daily-subbar">
              <div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;">
                <div class="daily-run-toggle">
                  <button type="button" class="daily-run-btn ${runType === 'daily' ? 'active' : ''}" data-daily-run="daily">📅 ${dt('runDaily')} #${dayNum}</button>
                  <button type="button" class="daily-run-btn ${runType === 'practice' ? 'active' : ''}" data-daily-run="practice">♾️ ${dt('runPractice')}</button>
                </div>
                ${showPoolToggle && curPoolStatus ? `
                  <div class="daily-run-toggle">
                    <button type="button" class="daily-run-btn ${poolScope === 'deck70' ? 'active' : ''}" data-pool-scope="deck70">🎲 ${dt('pool70', curPoolStatus.count)}</button>
                    <button type="button" class="daily-run-btn ${poolScope === 'full' ? 'active' : ''}" data-pool-scope="full">🔥 ${dt('poolFull', curPoolStatus.count)}</button>
                  </div>` : ''}
                ${curPoolStatus?.loading ? `<span class="pool-info-chip">⏳ ${dt('poolLoading', curPoolStatus.count)}</span>` : ''}
              </div>
              ${runType === 'practice' && isGuessMode ? `<button type="button" class="btn btn-surface btn-sm" data-daily-new-round>↻ ${dt('newRound')}</button>` : ''}
            </div>`
              : ''
          }

          ${
            mode === 'classic' ? renderClassic(sess)
            : mode === 'universe' ? renderUniverseMode(sess)
            : mode === 'timeline' ? renderTimelineMode()
            : mode === 'note' ? renderNoteGuessrMode()
            : mode === 'cover' ? renderCoverMode(sess)
            : mode === 'quote' ? renderQuoteMode(sess)
            : renderHigherLower()
          }

          <div class="daily-ext-strip">
            <p>${dt('extStrip')}</p>
            <button type="button" class="btn btn-amber btn-sm" data-install-trigger="chrome">${dt('extBtn')}</button>
          </div>
        </div>
      </section>
    `;

    if (sess) sess.lastAddedId = null;

    if (wasFocused && activeId) {
      const el = root.querySelector(`#${activeId}`);
      if (el) {
        el.focus();
        if (selStart !== null && selEnd !== null) {
          try { el.setSelectionRange(selStart, selEnd); } catch {}
        }
      }
    }

    // Bind universe dropdown
    const uniSelect = root.querySelector('#universe-select');
    if (uniSelect) {
      uniSelect.addEventListener('change', (e) => {
        customUniverseId = e.target.value;
        searchQuery = '';
        ensureActiveUniverse().then(render);
      });
    }

    // Bind NoteGuessr slider live feedback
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

    // Bind tracker form & file input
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

    // Bind autocomplete input
    const input = root.querySelector('#daily-search-input');
    if (input && sess) {
      const isChar = mode === 'quote' || mode === 'universe';
      input.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        highlightIdx = 0;
        const dd = root.querySelector('#daily-dropdown');
        if (!dd) return;
        const opts = getFilteredOptions(sess);
        dd.classList.toggle('open', searchQuery.trim().length > 0 && opts.length > 0);
        dd.innerHTML = opts.map((o, i) => `
          <button type="button" class="daily-option ${i === highlightIdx ? 'highlighted' : ''}" data-pick-id="${o.id}">
            ${isChar ? renderCharThumb(o, 'daily-opt-thumb') : renderWorkThumb(o, 'daily-opt-thumb')}
            <div>
              <div class="daily-opt-title">${isChar ? o.name : o.title}</div>
              <div class="daily-opt-meta">${isChar ? (o.work || '') : `${o.year} · ${o.format} · ${o.creator}`}</div>
            </div>
          </button>
        `).join('');
      });

      input.addEventListener('keydown', (e) => {
        const opts = getFilteredOptions(sess);
        if (!opts.length) return;
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          highlightIdx = (highlightIdx + 1) % opts.length;
          root.querySelectorAll('.daily-option').forEach((el, idx) => el.classList.toggle('highlighted', idx === highlightIdx));
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          highlightIdx = (highlightIdx - 1 + opts.length) % opts.length;
          root.querySelectorAll('.daily-option').forEach((el, idx) => el.classList.toggle('highlighted', idx === highlightIdx));
        } else if (e.key === 'Enter' && searchQuery.trim().length > 0) {
          e.preventDefault();
          const chosen = opts[highlightIdx] || opts[0];
          if (chosen) submitGuess(chosen);
        }
      });
    }
  }

  function hydrateActiveView() {
    if (mode === 'quote') {
      hydrateCharacterPortraits(() => { if (root?.classList.contains('active')) render(); });
      return;
    }
    if (mode === 'universe') {
      ensureActiveUniverse().then(() => { if (root?.classList.contains('active')) render(); });
      return;
    }
    if (pack !== 'personal') {
      hydratePackCovers(pack, () => { if (root?.classList.contains('active')) render(); });
      ensureMasterPool(pack, () => { if (root?.classList.contains('active')) render(); });
    }
  }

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

      const packBtn = e.target.closest('[data-daily-pack]');
      if (packBtn) {
        pack = packBtn.getAttribute('data-daily-pack');
        searchQuery = '';
        customUniverseId = null;
        hlState = null; tlState = null; ngState = null;
        render();
        hydrateActiveView();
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
        searchQuery = '';
        tlState = null; ngState = null;
        render();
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
        const pool = mode === 'quote' ? getQuoteCharactersByPack(pack) : mode === 'universe' ? (activeUniverseData?.characters || []) : getActiveWorkPool();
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
        const sess = ['classic', 'universe', 'cover', 'quote'].includes(mode) ? loadOrCreateSession() : null;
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

  return {
    mount() {
      render();
      hydrateActiveView();
      hydrateCharacterPortraits(() => { if (root?.classList.contains('active') && mode === 'quote') render(); });
      if (!countdownTimer) {
        countdownTimer = setInterval(() => {
          const el = document.getElementById('daily-countdown');
          if (el) el.textContent = getCountdownToMidnightUtc();
        }, 1000);
      }
    },
    rerender() {
      if (root?.classList.contains('active')) render();
    }
  };
}
