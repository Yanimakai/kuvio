// Kuvio Daily — Phase 2 Master Engine v4
// 5 Playable Mini-Games:
// 1) Classic (Loldle)   2) Blur Cover   3) Character Quote   4) Left-Eye Zoom   5) Endless Higher or Lower
// - Media pack selector on EVERY mode (Anime, Manga/Manhwa, Movies & TV, My List)
// - Smart Deduction Clues (DNA Tags -> Redacted Synopsis -> Blurred Cover / Profile -> Context -> Work)
// - Always-accessible Give Up button on every puzzle mode

import { getCachedCover, hydratePackCovers } from '../../data/daily-catalog.js?v=4';
import {
  getQuoteCharactersByPack,
  getEyeZoomCharactersByPack,
  getCharPortrait,
  hydrateCharacterPortraits
} from '../../data/characters-catalog.js?v=4';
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
} from '../../data/pool-engine.js?v=4';
import { getLang } from '../i18n.js?v=4';

const DAILY_EPOCH = Date.UTC(2026, 11, 1);
const SAVE_PREFIX = 'kuvio_daily_state_v4_';
const STREAK_KEY = 'kuvio_daily_streaks_v4';
const HL_BEST_KEY = 'kuvio_hl_best_v4';

const DTEXT = {
  fr: {
    kicker: 'Kuvio Daily · 5 Mini-Jeux',
    title: 'Kuvio Daily',
    sub: 'Un pool de 1 750+ œuvres (70 tirées au sort chaque jour), 5 mini-jeux façon Loldle et import de ta propre liste AniList, MAL, Trakt, IMDb ou Kuvio !',
    modeClassic: 'Classic (Loldle)',
    modeCover: 'Cover Floutée',
    modeQuote: 'Citation',
    modeEye: 'Zoom Œil',
    modeHL: 'Higher or Lower',
    packAnime: 'Animé',
    packManga: 'Manga & Manhwa',
    packScreen: 'Films & Séries',
    packPersonal: 'Ma Liste',
    packAll: 'Mix Total',
    runDaily: 'Défi du jour',
    runPractice: 'Entraînement infini',
    newRound: 'Nouvelle manche',
    pool70: (total) => `Pool du jour : 70 / ${total}`,
    poolFull: (total) => `Hardcore : ${total} œuvres`,
    poolLoading: (n) => `Chargement du pool (${n}...)`,
    streak: 'Streak',
    best: 'Record',
    searchPh: 'Tape le nom d\'une œuvre dans le pool actif...',
    searchCharPh: 'Tape le nom d\'un personnage...',
    clue1: 'Indice 1 · Mots-clés ADN',
    clue2: 'Indice 2 · Synopsis caviardé',
    clue3: 'Indice 3 · Silhouette & Structure',
    cClue1: 'Indice 1 · Profil & Archétype',
    cClue2: 'Indice 2 · Contexte de l\'œuvre',
    cClue3: 'Indice 3 · Univers & Initiale',
    unlockIn: (n) => `Dans ${n} essai${n > 1 ? 's' : ''}`,
    clickReveal: 'Révéler',
    wordsLbl: (n) => `${n} mot${n > 1 ? 's' : ''}`,
    colWork: 'Œuvre',
    colYear: 'Année',
    colFormat: 'Format',
    colOrigin: 'Origine',
    colEp: 'Épisodes',
    colCh: 'Chapitres',
    colLen: 'Durée / Ép.',
    colCreator: 'Studio / Auteur',
    colScore: 'Note',
    colGenres: 'Genres',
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
    zoomLevel: (z) => `Œil gauche · Zoom ${z.toFixed(1)}×`,
    zoomClear: 'Personnage révélé !',
    quotePrompt: 'Qui a prononcé cette réplique culte ?',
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
    srcMalHelp: 'Exporte ta liste sur myanimelist.net/panel.php?go=export puis importe le fichier .xml ici (affiches HD ajoutées automatiquement).',
    srcImdbHelp: 'Exporte tes notes/watchlist IMDb en .csv puis importe le fichier ici.',
    srcKuvioHelp: 'Exporte ton backup JSON depuis les Paramètres de l\'extension Kuvio puis importe-le ici !',
    srcLoaded: (src, lbl, n) => `${src} · ${lbl} (${n} œuvres)`,
    srcChange: 'Changer de source',
    srcClear: 'Effacer',
    srcEmptyPrompt: 'Importe ta liste AniList, Trakt, MyAnimeList (XML), IMDb (CSV) ou un backup Kuvio ci-dessus pour jouer uniquement sur tes œuvres !',
    errNotFound: 'Compte introuvable ou profil privé.',
    errFew: 'Il faut au moins 4 œuvres vues/lues dans cette liste pour jouer.',
    errFile: 'Format de fichier non reconnu.',
    errApi: 'Impossible de contacter le service pour le moment.',
    extStrip: '<strong>Tu regardes ou lis ces œuvres ?</strong> L\'extension gratuite Kuvio sauvegarde automatiquement tes chapitres, épisodes et films en arrière-plan.',
    extBtn: 'Installer Kuvio'
  },
  en: {
    kicker: 'Kuvio Daily · 5 Mini-Games',
    title: 'Kuvio Daily',
    sub: 'A 1,750+ work master pool (70 shuffled daily), 5 Loldle-style mini-games, and personal import from AniList, MAL, Trakt, IMDb or Kuvio!',
    modeClassic: 'Classic (Loldle)',
    modeCover: 'Blur Cover',
    modeQuote: 'Quote',
    modeEye: 'Eye Zoom',
    modeHL: 'Higher or Lower',
    packAnime: 'Anime',
    packManga: 'Manga & Manhwa',
    packScreen: 'Movies & TV',
    packPersonal: 'My List',
    packAll: 'All Mix',
    runDaily: 'Daily Puzzle',
    runPractice: 'Endless Practice',
    newRound: 'New Round',
    pool70: (total) => `Today's Pool: 70 / ${total}`,
    poolFull: (total) => `Hardcore: ${total} works`,
    poolLoading: (n) => `Loading pool (${n}...)`,
    streak: 'Streak',
    best: 'Best',
    searchPh: 'Type any title from the active pool...',
    searchCharPh: 'Type a character name...',
    clue1: 'Clue 1 · DNA Keywords',
    clue2: 'Clue 2 · Redacted Synopsis',
    clue3: 'Clue 3 · Silhouette & Structure',
    cClue1: 'Clue 1 · Profile & Archetype',
    cClue2: 'Clue 2 · Work Context',
    cClue3: 'Clue 3 · Universe & Initial',
    unlockIn: (n) => `In ${n} guess${n > 1 ? 'es' : ''}`,
    clickReveal: 'Reveal',
    wordsLbl: (n) => `${n} word${n > 1 ? 's' : ''}`,
    colWork: 'Title',
    colYear: 'Year',
    colFormat: 'Format',
    colOrigin: 'Origin',
    colEp: 'Episodes',
    colCh: 'Chapters',
    colLen: 'Min / Ep.',
    colCreator: 'Studio / Author',
    colScore: 'Rating',
    colGenres: 'Genres',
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
    zoomLevel: (z) => `Left eye · Zoom ${z.toFixed(1)}×`,
    zoomClear: 'Character revealed!',
    quotePrompt: 'Who said this iconic quote?',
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
    srcMalHelp: 'Export your list at myanimelist.net/panel.php?go=export and drop the .xml file here (HD covers fetched automatically).',
    srcImdbHelp: 'Export your IMDb ratings or watchlist as .csv and upload it here.',
    srcKuvioHelp: 'Export your JSON backup from Kuvio Extension Settings and drop it here!',
    srcLoaded: (src, lbl, n) => `${src} · ${lbl} (${n} works)`,
    srcChange: 'Switch source',
    srcClear: 'Clear',
    srcEmptyPrompt: 'Import your AniList, Trakt, MyAnimeList (XML), IMDb (CSV) or Kuvio backup above to play strictly on your own library!',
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

function getCountdownToMidnightUtc() {
  const now = new Date();
  const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
  const diff = Math.max(0, Math.floor((next - now.getTime()) / 1000));
  const hh = String(Math.floor(diff / 3600)).padStart(2, '0');
  const mm = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
  const ss = String(diff % 60).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

function formatNumber(n) {
  return new Intl.NumberFormat(getLang() === 'fr' ? 'fr-FR' : 'en-US').format(n);
}

function getStreaks() {
  try {
    return JSON.parse(localStorage.getItem(STREAK_KEY) || '{}');
  } catch {
    return {};
  }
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
  try {
    localStorage.setItem(STREAK_KEY, JSON.stringify(streaks));
  } catch {}
  return entry.count;
}

function getBestHL(key) {
  try {
    const obj = JSON.parse(localStorage.getItem(HL_BEST_KEY) || '{}');
    return Number(obj[key]) || 0;
  } catch {
    return 0;
  }
}

function saveBestHL(key, score) {
  try {
    const obj = JSON.parse(localStorage.getItem(HL_BEST_KEY) || '{}');
    if (score > (Number(obj[key]) || 0)) {
      obj[key] = score;
      localStorage.setItem(HL_BEST_KEY, JSON.stringify(obj));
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
    ? 'exact'
    : matches > 0
      ? 'close'
      : 'wrong';

  return {
    year: { state: yearState, arrow: yearArrow },
    format: { state: formatState },
    length: { state: lenState, arrow: lenArrow },
    creator: { state: creatorState },
    score: { state: scoreState, arrow: scoreArrow },
    genres: { state: genreState }
  };
}

function structureHint(title) {
  const words = title.trim().split(/\s+/);
  const firstLetter = title.trim()[0]?.toUpperCase() || '?';
  return `"${firstLetter}..." · ${dt('wordsLbl', words.length)}`;
}

function formatRedactedHtml(text) {
  const safe = String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  return safe.replace(/████/g, '<span class="redacted-block">████</span>');
}

function renderWorkThumb(item, cls) {
  const url = getCachedCover(item);
  if (url) {
    return `<div class="${cls}" style="background:${item.color || '#1e293b'}"><img src="${url}" alt="" loading="lazy" /></div>`;
  }
  const abbr = (item.title || '?').slice(0, 2).toUpperCase();
  return `<div class="${cls}" style="background:${item.color || '#1e293b'}">${abbr}</div>`;
}

function renderCharThumb(ch, cls) {
  const url = getCharPortrait(ch);
  if (url) {
    return `<div class="${cls}" style="background:${ch.color}"><img src="${url}" alt="" loading="lazy" /></div>`;
  }
  const abbr = ch.name.slice(0, 2).toUpperCase();
  return `<div class="${cls}" style="background:${ch.color}">${abbr}</div>`;
}

export function createDailyController(showToast) {
  const root = document.getElementById('route-daily');
  let mode = 'classic'; // 'classic' | 'cover' | 'quote' | 'eye' | 'hl'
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

  const sessions = new Map();
  let hlState = null;
  let searchQuery = '';
  let highlightIdx = 0;
  let countdownTimer = null;

  function isCharMode() {
    return mode === 'quote' || mode === 'eye';
  }

  function normalizePackForMode() {
    if (mode === 'eye' && pack !== 'anime' && pack !== 'manga') pack = 'anime';
    if (mode === 'quote' && pack !== 'anime' && pack !== 'manga' && pack !== 'screen') pack = 'anime';
    if (mode !== 'hl' && pack === 'all') pack = 'anime';
  }

  function effectivePackId() {
    if (isCharMode()) return `chars_${pack}`;
    if (pack === 'personal') {
      return `personal_${(personalMeta?.source || 'none').toLowerCase()}_${(personalMeta?.label || '').toLowerCase()}`;
    }
    return `${pack}_${poolScope}`;
  }

  function getActiveWorkPool() {
    if (pack === 'personal') return personalItems;
    const master = getMasterPool(pack);
    if (mode === 'hl' || poolScope === 'full') return master;
    const { key } = getUtcDateInfo();
    return buildDailySubset(master, pack, key, 70);
  }

  function getActiveCharPool() {
    return mode === 'eye' ? getEyeZoomCharactersByPack(pack) : getQuoteCharactersByPack(pack);
  }

  function pickDailyTarget(items) {
    const { key } = getUtcDateInfo();
    const pId = effectivePackId();
    const idx = hashSeed(`kuvio:v4:${mode}:${pId}:${key}`) % items.length;
    if (mode === 'cover' || mode === 'eye') {
      const otherMode = mode === 'cover' ? 'classic' : 'quote';
      const otherIdx = hashSeed(`kuvio:v4:${otherMode}:${pId}:${key}`) % items.length;
      if (idx === otherIdx && items.length > 1) return items[(idx + 5) % items.length];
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
    const items = isCharMode() ? getActiveCharPool() : getActiveWorkPool();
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
          const allLookup = isCharMode() ? items : (pack === 'personal' ? personalItems : getMasterPool(pack));
          const target = allLookup.find((i) => i.id === parsed.targetId) || pickDailyTarget(items);
          const guesses = (parsed.guessIds || [])
            .map((id) => allLookup.find((i) => i.id === id))
            .filter(Boolean);
          const sess = {
            target,
            guesses,
            won: Boolean(parsed.won),
            gaveUp: Boolean(parsed.gaveUp),
            revealedClues: parsed.revealedClues || {},
            lastAddedId: null
          };
          sessions.set(sKey, sess);
          return sess;
        }
      } catch {}
    }

    const prevTargetId = sessions.get(sKey)?.target?.id || null;
    const target = runType === 'daily' ? pickDailyTarget(items) : pickRandomTarget(items, prevTargetId);
    const sess = {
      target,
      guesses: [],
      won: false,
      gaveUp: false,
      revealedClues: {},
      lastAddedId: null
    };
    sessions.set(sKey, sess);
    return sess;
  }

  function persistSession(sess) {
    if (runType !== 'daily' || !sess) return;
    const sKey = sessionKey();
    try {
      localStorage.setItem(
        SAVE_PREFIX + sKey,
        JSON.stringify({
          targetId: sess.target.id,
          guessIds: sess.guesses.map((g) => g.id),
          won: sess.won,
          gaveUp: sess.gaveUp,
          revealedClues: sess.revealedClues
        })
      );
    } catch {}
  }

  function initHL(reset = false) {
    const items = getActiveWorkPool();
    if (items.length < 2) return null;
    const key = `${effectivePackId()}_${hlMetric}`;
    if (!reset && hlState && hlState.key === key) return hlState;
    const pool = [...items];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    hlState = {
      key,
      pool,
      cursor: 1,
      left: pool[0],
      right: pool[1],
      streak: 0,
      best: getBestHL(key),
      phase: 'ask',
      result: null
    };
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

  function getFilteredWorkOptions(sess) {
    const items = getActiveWorkPool();
    const guessedIds = new Set(sess.guesses.map((g) => g.id));
    const q = searchQuery.trim().toLowerCase();
    return items
      .filter((it) => !guessedIds.has(it.id))
      .filter((it) => {
        if (!q) return true;
        if (it.title.toLowerCase().includes(q)) return true;
        if ((it.creator || '').toLowerCase().includes(q)) return true;
        return (it.aliases || []).some((a) => a.toLowerCase().includes(q));
      })
      .slice(0, 9);
  }

  function getFilteredCharOptions(sess) {
    const items = getActiveCharPool();
    const guessedIds = new Set(sess.guesses.map((g) => g.id));
    const q = searchQuery.trim().toLowerCase();
    return items
      .filter((ch) => !guessedIds.has(ch.id))
      .filter((ch) => {
        if (!q) return true;
        if (ch.name.toLowerCase().includes(q)) return true;
        if (ch.work.toLowerCase().includes(q)) return true;
        return (ch.aliases || []).some((a) => a.toLowerCase().includes(q));
      })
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
      hlState = null;
      showToast(dt('srcLoaded', personalMeta.source, personalMeta.label, personalMeta.count));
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
      hlState = null;
      showToast(dt('srcLoaded', personalMeta.source, personalMeta.label, personalMeta.count));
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
    const packName = pack === 'personal'
      ? `${personalMeta?.source || 'My List'}`
      : pack === 'anime' ? dt('packAnime') : pack === 'manga' ? dt('packManga') : dt('packScreen');

    if (mode === 'quote') {
      const bar = sess.guesses.slice().reverse().map((g) => (g.id === sess.target.id ? '🟩' : '🟥')).join('');
      return `Kuvio Quote #${dayNum} (${packName})\n${sess.won ? `${sess.guesses.length} ${getLang() === 'fr' ? 'essais' : 'tries'} ${bar}` : '🏳️'}\n${url}`;
    }
    if (mode === 'eye') {
      const bar = sess.guesses.slice().reverse().map((g) => (g.id === sess.target.id ? '🟩' : '🟥')).join('');
      return `Kuvio Eye Zoom #${dayNum} (${packName})\n${sess.won ? `${sess.guesses.length} ${getLang() === 'fr' ? 'essais' : 'tries'} ${bar}` : '🏳️'}\n${url}`;
    }
    if (mode === 'classic') {
      const rows = [...sess.guesses].reverse().map((g) => {
        const ev = evaluateClassicGuess(g, sess.target);
        const sq = (s) => (s === 'exact' ? '🟩' : s === 'close' ? '🟧' : '🟥');
        return [ev.year.state, ev.format.state, ev.length.state, ev.creator.state, ev.score.state, ev.genres.state].map(sq).join('');
      });
      return `Kuvio Daily #${dayNum} (${packName})\n${sess.won ? `${sess.guesses.length} ${getLang() === 'fr' ? 'essais' : 'tries'}` : '🏳️'}\n${rows.join('\n')}\n${url}`;
    }
    if (mode === 'cover') {
      const bar = sess.guesses.slice().reverse().map((g) => (g.id === sess.target.id ? '🟩' : '🟥')).join('');
      return `Kuvio Cover #${dayNum} (${packName})\n${sess.won ? `${sess.guesses.length} ${getLang() === 'fr' ? 'essais' : 'tries'} ${bar}` : '🏳️'}\n${url}`;
    }
    const st = initHL();
    const mLbl = hlMetric === 'members' ? dt('hlMembers') : dt('hlScore');
    return `Kuvio Higher or Lower (${packName} · ${mLbl})\nStreak: ${st.streak} (Best: ${st.best})\n${url}`;
  }

  function copyShare(text) {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast(dt('copiedToast'))).catch(() => showToast(dt('copiedToast')));
    } else {
      showToast(dt('copiedToast'));
    }
  }

  function renderPersonalBar() {
    if (pack !== 'personal' || isCharMode()) return '';
    if (!trackerEditing && personalMeta && personalItems.length) {
      return `
        <div class="tracker-bar">
          <div class="tracker-row">
            <div class="anilist-bar-left">
              <span class="badge badge-green">✓ ${dt('srcLoaded', personalMeta.source, personalMeta.label, personalMeta.count)}</span>
            </div>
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
            ? `
          <div class="tracker-row">
            <span style="font-size:0.86rem;color:var(--text-secondary);max-width:620px;">${helpText}</span>
            <label class="file-upload-btn">
              <span>${trackerLoading ? dt('srcLoading') : dt('srcFileBtn')} (${acceptAttr})</span>
              <input type="file" id="tracker-file-input" accept="${acceptAttr}" ${trackerLoading ? 'disabled' : ''} />
            </label>
          </div>
        `
            : `
          <form class="anilist-form" id="tracker-user-form">
            <input type="text" id="tracker-username-input" class="anilist-input" value="${trackerInput.replace(/"/g, '&quot;')}" placeholder="${trackerSource === 'trakt' ? dt('srcTraktPh') : dt('srcAnilistPh')}" autocomplete="off" />
            <div class="daily-run-toggle">
              ${
                trackerSource === 'trakt'
                  ? `
                <button type="button" class="daily-run-btn ${trackerSubType !== 'movies' ? 'active' : ''}" data-tracker-sub="shows">${getLang() === 'fr' ? 'Séries' : 'Shows'}</button>
                <button type="button" class="daily-run-btn ${trackerSubType === 'movies' ? 'active' : ''}" data-tracker-sub="movies">${getLang() === 'fr' ? 'Films' : 'Movies'}</button>
              `
                  : `
                <button type="button" class="daily-run-btn ${trackerSubType !== 'MANGA' ? 'active' : ''}" data-tracker-sub="ANIME">${dt('packAnime')}</button>
                <button type="button" class="daily-run-btn ${trackerSubType === 'MANGA' ? 'active' : ''}" data-tracker-sub="MANGA">Manga</button>
              `
              }
            </div>
            <button type="submit" class="btn btn-amber-solid btn-sm" ${trackerLoading ? 'disabled' : ''}>${trackerLoading ? dt('srcLoading') : dt('srcLoad')}</button>
          </form>
        `
        }
        ${trackerError ? `<div class="anilist-error">${trackerError}</div>` : ''}
      </div>
    `;
  }

  function renderWorkSearchBox(opts) {
    return `
      <div class="daily-search-wrap">
        <div class="daily-search-box">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input type="text" id="daily-search-input" class="daily-search-input" autocomplete="off" value="${searchQuery.replace(/"/g, '&quot;')}" placeholder="${dt('searchPh')}" />
          <button type="button" class="btn btn-ghost btn-sm" data-daily-giveup>🏳️ ${dt('giveUp')}</button>
        </div>
        <div class="daily-dropdown ${searchQuery.trim().length > 0 && opts.length > 0 ? 'open' : ''}" id="daily-dropdown">
          ${opts
            .map(
              (o, i) => `
            <button type="button" class="daily-option ${i === highlightIdx ? 'highlighted' : ''}" data-pick-id="${o.id}">
              ${renderWorkThumb(o, 'daily-opt-thumb')}
              <div>
                <div class="daily-opt-title">${o.title}</div>
                <div class="daily-opt-meta">${o.year} · ${o.format} · ${o.creator}</div>
              </div>
            </button>
          `
            )
            .join('')}
        </div>
      </div>
    `;
  }

  function renderCharSearchBox(opts) {
    return `
      <div class="daily-search-wrap">
        <div class="daily-search-box">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input type="text" id="daily-search-input" class="daily-search-input" autocomplete="off" value="${searchQuery.replace(/"/g, '&quot;')}" placeholder="${dt('searchCharPh')}" />
          <button type="button" class="btn btn-ghost btn-sm" data-daily-giveup>🏳️ ${dt('giveUp')}</button>
        </div>
        <div class="daily-dropdown ${searchQuery.trim().length > 0 && opts.length > 0 ? 'open' : ''}" id="daily-dropdown">
          ${opts
            .map(
              (ch, i) => `
            <button type="button" class="daily-option ${i === highlightIdx ? 'highlighted' : ''}" data-pick-id="${ch.id}">
              ${renderCharThumb(ch, 'daily-opt-thumb')}
              <div>
                <div class="daily-opt-title">${ch.name}</div>
                <div class="daily-opt-meta">${ch.work}</div>
              </div>
            </button>
          `
            )
            .join('')}
        </div>
      </div>
    `;
  }

  function renderVictoryBanner(sess) {
    const order = ['classic', 'cover', 'quote', 'eye', 'hl'];
    const nextMode = order[(order.indexOf(mode) + 1) % order.length];
    const isChar = isCharMode();
    const title = isChar ? sess.target.name : sess.target.title;
    const meta = isChar
      ? `${sess.target.work}`
      : `${sess.target.year} · ${sess.target.creator} · ⭐ ${sess.target.score.toFixed(1)}`;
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

  function renderClassic(sess) {
    if (!sess) return `<div class="hl-gameover"><p style="color:var(--text-secondary);">${dt('srcEmptyPrompt')}</p></div>`;
    const tries = sess.guesses.length;
    const finished = sess.won || sess.gaveUp;
    const isMangaLike = pack === 'manga' || (pack === 'personal' && personalMeta?.mediaType === 'MANGA');
    const colFormat = isMangaLike ? dt('colOrigin') : dt('colFormat');
    const colLength = isMangaLike ? dt('colCh') : pack === 'screen' ? dt('colLen') : dt('colEp');
    const lang = getLang();

    const clue1Unlocked = tries >= 2 || finished;
    const clue2Unlocked = tries >= 4 || finished;
    const clue3Unlocked = tries >= 6 || finished;
    const c1Rev = Boolean(sess.revealedClues.c1) || finished;
    const c2Rev = Boolean(sess.revealedClues.c2) || finished;
    const c3Rev = Boolean(sess.revealedClues.c3) || finished;

    const dnaTags = (sess.target.dnaTags && sess.target.dnaTags.length) ? sess.target.dnaTags : (sess.target.genres || []).slice(0, 3);
    const synopsisText = sess.target.redacted || sess.target.clue?.[lang] || sess.target.clue?.en || '';
    const coverUrl = getCachedCover(sess.target);
    const opts = !finished ? getFilteredWorkOptions(sess) : [];

    return `
      ${finished ? renderVictoryBanner(sess) : ''}

      <div class="clues-bar">
        <button type="button" class="clue-card ${clue1Unlocked ? 'unlocked' : ''} ${c1Rev ? 'revealed' : ''}" data-clue="c1" ${!clue1Unlocked ? 'disabled' : ''}>
          <div class="clue-head">
            <span>${dt('clue1')}</span>
            <span>${c1Rev ? '✓' : clue1Unlocked ? dt('clickReveal') : dt('unlockIn', 2 - tries)}</span>
          </div>
          ${
            c1Rev
              ? `<div class="clue-dna-tags">${dnaTags.map((tg) => `<span class="clue-dna-chip">${tg}</span>`).join('')}</div>`
              : ''
          }
        </button>

        <button type="button" class="clue-card ${clue2Unlocked ? 'unlocked' : ''} ${c2Rev ? 'revealed' : ''}" data-clue="c2" ${!clue2Unlocked ? 'disabled' : ''}>
          <div class="clue-head">
            <span>${dt('clue2')}</span>
            <span>${c2Rev ? '✓' : clue2Unlocked ? dt('clickReveal') : dt('unlockIn', 4 - tries)}</span>
          </div>
          ${c2Rev ? `<div class="clue-text">${formatRedactedHtml(synopsisText)}</div>` : ''}
        </button>

        <button type="button" class="clue-card ${clue3Unlocked ? 'unlocked' : ''} ${c3Rev ? 'revealed' : ''}" data-clue="c3" ${!clue3Unlocked ? 'disabled' : ''}>
          <div class="clue-head">
            <span>${dt('clue3')}</span>
            <span>${c3Rev ? '✓' : clue3Unlocked ? dt('clickReveal') : dt('unlockIn', 6 - tries)}</span>
          </div>
          ${
            c3Rev
              ? `<div class="clue-blur-row">
                  ${coverUrl ? `<div class="clue-blur-thumb"><img src="${coverUrl}" alt="" /></div>` : ''}
                  <div class="clue-text" style="margin-top:0;font-family:var(--font-mono);color:var(--amber-300);">${structureHint(sess.target.title)}</div>
                </div>`
              : ''
          }
        </button>
      </div>

      ${!finished ? renderWorkSearchBox(opts) : ''}

      ${
        sess.guesses.length > 0
          ? `
        <div class="loldle-scroll">
          <div class="loldle-grid">
            <div class="loldle-head">
              <span>${dt('colWork')}</span>
              <span>${dt('colYear')}</span>
              <span>${colFormat}</span>
              <span>${colLength}</span>
              <span>${dt('colCreator')}</span>
              <span>${dt('colScore')}</span>
              <span>${dt('colGenres')}</span>
            </div>
            ${sess.guesses
              .map((g, rowIdx) => {
                const ev = evaluateClassicGuess(g, sess.target);
                const isNew = rowIdx === 0 && g.id === sess.lastAddedId;
                const lenUnit = pack === 'screen' ? (g.format === 'Movie' ? ' min' : ' ep') : '';
                return `
                  <div class="loldle-row ${isNew ? 'is-new' : ''}">
                    <div class="loldle-cell work-cell">
                      ${renderWorkThumb(g, 'loldle-work-thumb')}
                      <span>${g.title}</span>
                    </div>
                    <div class="loldle-cell ${ev.year.state}">
                      <span>${g.year}</span>
                      ${ev.year.arrow ? `<span class="loldle-arrow">${ev.year.arrow}</span>` : ''}
                    </div>
                    <div class="loldle-cell ${ev.format.state}"><span>${g.format}</span></div>
                    <div class="loldle-cell ${ev.length.state}">
                      <span>${g.length}${lenUnit}</span>
                      ${ev.length.arrow ? `<span class="loldle-arrow">${ev.length.arrow}</span>` : ''}
                    </div>
                    <div class="loldle-cell ${ev.creator.state}"><span>${g.creator}</span></div>
                    <div class="loldle-cell ${ev.score.state}">
                      <span>${g.score.toFixed(1)}</span>
                      ${ev.score.arrow ? `<span class="loldle-arrow">${ev.score.arrow}</span>` : ''}
                    </div>
                    <div class="loldle-cell ${ev.genres.state}">
                      <span style="font-size:0.76rem;">${g.genres.join(' · ')}</span>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>
        <div class="loldle-legend">
          <span class="legend-item"><span class="legend-swatch" style="background:#10b981;"></span>${dt('legExact')}</span>
          <span class="legend-item"><span class="legend-swatch" style="background:#f59e0b;"></span>${dt('legClose')}</span>
          <span class="legend-item"><span class="legend-swatch" style="background:#ef4444;"></span>${dt('legWrong')}</span>
          <span class="legend-item">${dt('legArrows')}</span>
        </div>
      `
          : ''
      }
    `;
  }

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
    const opts = !finished ? getFilteredWorkOptions(sess) : [];
    const lang = getLang();

    const metaClues = [];
    if (wrongCount >= 1 || finished) metaClues.push(`${dt('colYear')}: ${sess.target.year}`);
    if (wrongCount >= 2 || finished) metaClues.push(`${sess.target.format}`);
    if (wrongCount >= 3 || finished) {
      const dna = (sess.target.dnaTags && sess.target.dnaTags.length) ? sess.target.dnaTags : sess.target.genres;
      metaClues.push(dna.join(' · '));
    }
    if (wrongCount >= 4 || finished) metaClues.push(sess.target.creator);
    const redactedText = sess.target.redacted || sess.target.clue?.[lang] || sess.target.clue?.en || '';

    return `
      ${finished ? renderVictoryBanner(sess) : ''}
      <div class="cover-arena">
        <div class="cover-frame" style="background:${sess.target.color || '#1e293b'}">
          ${
            coverUrl
              ? `<img src="${coverUrl}" alt="Mystery Cover" style="filter:blur(${blurPx}px);transform:scale(${scaleVal});" />`
              : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:2rem;filter:blur(${Math.max(0, blurPx - 6)}px)">?</div>`
          }
          <span class="cover-blur-badge">${finished ? dt('blurClear') : dt('blurLevel', Math.max(1, 6 - wrongCount))}</span>
        </div>
        ${metaClues.length ? `<div class="cover-clues-row">${metaClues.map((c) => `<span class="badge badge-amber">${c}</span>`).join('')}</div>` : ''}
        ${wrongCount >= 5 && !finished && redactedText ? `<p style="max-width:540px;text-align:center;color:var(--text-secondary);font-size:0.86rem;margin-bottom:16px;line-height:1.55;">${formatRedactedHtml(redactedText)}</p>` : ''}
        ${!finished ? `<div style="width:100%;">${renderWorkSearchBox(opts)}</div>` : ''}
        ${
          sess.guesses.length > 0
            ? `<div class="cover-wrong-list">${sess.guesses.filter((g) => g.id !== sess.target.id).map((g) => `<span class="cover-wrong-chip">✕ ${g.title}</span>`).join('')}</div>`
            : ''
        }
      </div>
    `;
  }

  function renderCharacterCluesBar(sess) {
    const tries = sess.guesses.length;
    const finished = sess.won || sess.gaveUp;
    const lang = getLang();

    const c1Un = tries >= 2 || finished;
    const c2Un = tries >= 4 || finished;
    const c3Un = tries >= 6 || finished;
    const c1Rev = Boolean(sess.revealedClues.c1) || finished;
    const c2Rev = Boolean(sess.revealedClues.c2) || finished;
    const c3Rev = Boolean(sess.revealedClues.c3) || finished;

    return `
      <div class="clues-bar" style="width:100%;">
        <button type="button" class="clue-card ${c1Un ? 'unlocked' : ''} ${c1Rev ? 'revealed' : ''}" data-clue="c1" ${!c1Un ? 'disabled' : ''}>
          <div class="clue-head"><span>${dt('cClue1')}</span><span>${c1Rev ? '✓' : c1Un ? dt('clickReveal') : dt('unlockIn', 2 - tries)}</span></div>
          ${c1Rev ? `<div class="clue-text">${sess.target.profile?.[lang] || sess.target.profile?.en || ''}</div>` : ''}
        </button>

        <button type="button" class="clue-card ${c2Un ? 'unlocked' : ''} ${c2Rev ? 'revealed' : ''}" data-clue="c2" ${!c2Un ? 'disabled' : ''}>
          <div class="clue-head"><span>${dt('cClue2')}</span><span>${c2Rev ? '✓' : c2Un ? dt('clickReveal') : dt('unlockIn', 4 - tries)}</span></div>
          ${c2Rev ? `<div class="clue-text">${sess.target.context?.[lang] || sess.target.context?.en || ''}</div>` : ''}
        </button>

        <button type="button" class="clue-card ${c3Un ? 'unlocked' : ''} ${c3Rev ? 'revealed' : ''}" data-clue="c3" ${!c3Un ? 'disabled' : ''}>
          <div class="clue-head"><span>${dt('cClue3')}</span><span>${c3Rev ? '✓' : c3Un ? dt('clickReveal') : dt('unlockIn', 6 - tries)}</span></div>
          ${c3Rev ? `<div class="clue-text"><strong style="color:var(--amber-300);">${sess.target.work}</strong> · <span style="font-family:var(--font-mono);">${structureHint(sess.target.name)}</span></div>` : ''}
        </button>
      </div>
    `;
  }

  function renderQuoteMode(sess) {
    const finished = sess.won || sess.gaveUp;
    const lang = getLang();
    const quoteText = sess.target.quote?.[lang] || sess.target.quote?.en || '';
    const opts = !finished ? getFilteredCharOptions(sess) : [];

    return `
      ${finished ? renderVictoryBanner(sess) : ''}
      <div class="quote-arena">
        <div class="quote-card">
          <div class="quote-mark">“</div>
          <p class="quote-text">${quoteText}</p>
          <div class="quote-sub">${dt('quotePrompt')}</div>
        </div>

        ${renderCharacterCluesBar(sess)}

        ${!finished ? `<div style="width:100%;">${renderCharSearchBox(opts)}</div>` : ''}

        ${
          sess.guesses.length > 0
            ? `<div class="cover-wrong-list">${sess.guesses.filter((g) => g.id !== sess.target.id).map((g) => `<span class="cover-wrong-chip">✕ ${g.name} (${g.work})</span>`).join('')}</div>`
            : ''
        }
      </div>
    `;
  }

  function renderEyeZoomMode(sess) {
    const wrongCount = sess.guesses.filter((g) => g.id !== sess.target.id).length;
    const finished = sess.won || sess.gaveUp;
    // Tight left-eye zoom (5.4x) smoothly zooming out toward full portrait
    const zoomSteps = [5.4, 4.2, 3.2, 2.4, 1.75, 1.3];
    const stepIdx = Math.min(wrongCount, zoomSteps.length - 1);
    const zoomVal = finished ? 1 : zoomSteps[stepIdx];
    const portraitUrl = getCharPortrait(sess.target);

    // Smoothly interpolate focal origin from left eye (e.g. 40% 35%) toward center (50% 42%) as it zooms out
    const [baseX, baseY] = (sess.target.eyePos || '40% 35%').split(/\s+/).map((s) => parseFloat(s) || 40);
    const tBlend = finished ? 1 : stepIdx / zoomSteps.length;
    const curX = (baseX + (50 - baseX) * tBlend).toFixed(1);
    const curY = (baseY + (42 - baseY) * tBlend).toFixed(1);
    const opts = !finished ? getFilteredCharOptions(sess) : [];

    return `
      ${finished ? renderVictoryBanner(sess) : ''}
      <div class="cover-arena">
        <div class="eye-frame" style="background:${sess.target.color}">
          ${
            portraitUrl
              ? `<img src="${portraitUrl}" alt="Character Left Eye Zoom" style="transform-origin:${curX}% ${curY}%;transform:scale(${zoomVal});" />`
              : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:1.4rem;color:var(--text-secondary);">...</div>`
          }
          ${!finished ? '<div class="eye-crosshair"></div>' : ''}
          <span class="cover-blur-badge">${finished ? dt('zoomClear') : dt('zoomLevel', zoomVal)}</span>
        </div>

        ${renderCharacterCluesBar(sess)}

        ${!finished ? `<div style="width:100%;">${renderCharSearchBox(opts)}</div>` : ''}

        ${
          sess.guesses.length > 0
            ? `<div class="cover-wrong-list">${sess.guesses.filter((g) => g.id !== sess.target.id).map((g) => `<span class="cover-wrong-chip">✕ ${g.name}</span>`).join('')}</div>`
            : ''
        }
      </div>
    `;
  }

  function renderHigherLower() {
    const st = initHL();
    if (!st) return `<div class="hl-gameover"><p style="color:var(--text-secondary);">${dt('srcEmptyPrompt')}</p></div>`;
    const isMembers = hlMetric === 'members';
    const leftVal = isMembers ? formatNumber(st.left.members) : st.left.score.toFixed(1);
    const rightVal = isMembers ? formatNumber(st.right.members) : st.right.score.toFixed(1);
    const unit = isMembers ? dt('hlMembersUnit') : dt('hlScoreUnit');
    const leftUrl = getCachedCover(st.left);
    const rightUrl = getCachedCover(st.right);

    if (st.phase === 'over') {
      return `
        <div class="hl-gameover">
          <span class="kicker"><span class="kicker-dot"></span>${dt('hlOverTitle')}</span>
          <div class="hl-gameover-score">${st.streak}</div>
          <p style="color:var(--text-secondary);font-size:0.95rem;">${dt('hlOverDesc', st.streak, st.best)}</p>
          <p style="margin-top:10px;font-size:0.85rem;color:var(--text-muted);">
            ${st.left.title} (${leftVal}) vs ${st.right.title} (<strong style="color:var(--amber-300)">${rightVal}</strong>)
          </p>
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

        <div class="hl-vs-col">
          <div class="hl-vs-badge ${st.result || ''}">${st.result === 'correct' ? '✓' : st.result === 'wrong' ? '✕' : 'VS'}</div>
        </div>

        <div class="hl-card">
          <div class="hl-card-bg" style="${rightUrl ? `background-image:url('${rightUrl}')` : `background:${st.right.color || '#1e293b'}`}"></div>
          <div class="hl-card-scrim"></div>
          <div class="hl-card-content">
            ${renderWorkThumb(st.right, 'hl-poster-mini')}
            <div class="hl-title">${st.right.title}</div>
            <div class="hl-meta">${st.right.year} · ${st.right.creator}</div>
            ${
              st.phase === 'reveal'
                ? `<div class="hl-value">${rightVal}</div><div class="hl-unit">${unit}</div>`
                : `
                  <div class="hl-unit" style="margin-top:14px;color:var(--text-primary);">${dt('hlVsPrompt')}</div>
                  <div class="hl-choices">
                    <button type="button" class="hl-choice-btn higher" data-hl-pick="higher">${dt('hlHigher')}</button>
                    <button type="button" class="hl-choice-btn lower" data-hl-pick="lower">${dt('hlLower')}</button>
                  </div>
                `
            }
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
      if (st.streak > st.best) {
        st.best = st.streak;
        saveBestHL(st.key, st.best);
      }
      render();
      setTimeout(() => {
        if (!hlState || hlState !== st) return;
        st.left = st.right;
        st.right = pickNextHLItem(st);
        st.phase = 'ask';
        st.result = null;
        render();
      }, 950);
    } else {
      render();
      setTimeout(() => {
        if (!hlState || hlState !== st) return;
        st.phase = 'over';
        render();
      }, 1050);
    }
  }

  function renderPackButtons() {
    if (mode === 'eye') {
      const aLen = getEyeZoomCharactersByPack('anime').length;
      const mLen = getEyeZoomCharactersByPack('manga').length;
      return `
        <div class="daily-pack-row">
          <button type="button" class="daily-pack-btn ${pack === 'anime' ? 'active' : ''}" data-daily-pack="anime">${dt('packAnime')} (${aLen})</button>
          <button type="button" class="daily-pack-btn ${pack === 'manga' ? 'active' : ''}" data-daily-pack="manga">${dt('packManga')} (${mLen})</button>
        </div>
      `;
    }
    if (mode === 'quote') {
      const aLen = getQuoteCharactersByPack('anime').length;
      const mLen = getQuoteCharactersByPack('manga').length;
      const sLen = getQuoteCharactersByPack('screen').length;
      return `
        <div class="daily-pack-row">
          <button type="button" class="daily-pack-btn ${pack === 'anime' ? 'active' : ''}" data-daily-pack="anime">${dt('packAnime')} (${aLen})</button>
          <button type="button" class="daily-pack-btn ${pack === 'manga' ? 'active' : ''}" data-daily-pack="manga">${dt('packManga')} (${mLen})</button>
          <button type="button" class="daily-pack-btn ${pack === 'screen' ? 'active' : ''}" data-daily-pack="screen">${dt('packScreen')} (${sLen})</button>
        </div>
      `;
    }
    const animeCount = getMasterPool('anime').length;
    const mangaCount = getMasterPool('manga').length;
    const screenCount = getMasterPool('screen').length;
    return `
      <div class="daily-pack-row">
        <button type="button" class="daily-pack-btn ${pack === 'anime' ? 'active' : ''}" data-daily-pack="anime">${dt('packAnime')} (${animeCount})</button>
        <button type="button" class="daily-pack-btn ${pack === 'manga' ? 'active' : ''}" data-daily-pack="manga">${dt('packManga')} (${mangaCount})</button>
        <button type="button" class="daily-pack-btn ${pack === 'screen' ? 'active' : ''}" data-daily-pack="screen">${dt('packScreen')} (${screenCount})</button>
        <button type="button" class="daily-pack-btn ${pack === 'personal' ? 'active' : ''}" data-daily-pack="personal">🎯 ${dt('packPersonal')}</button>
        ${mode === 'hl' ? `<button type="button" class="daily-pack-btn ${pack === 'all' ? 'active' : ''}" data-daily-pack="all">${dt('packAll')}</button>` : ''}
      </div>
    `;
  }

  function render() {
    if (!root) return;
    const activeId = document.activeElement?.id;
    const wasSearchFocused = activeId === 'daily-search-input' || activeId === 'tracker-username-input';
    const selStart = wasSearchFocused ? document.activeElement.selectionStart : null;
    const selEnd = wasSearchFocused ? document.activeElement.selectionEnd : null;

    normalizePackForMode();

    const { dayNum } = getUtcDateInfo();
    const streaks = getStreaks();
    const activeStreak = streaks[`${mode}_${effectivePackId()}`]?.count || 0;
    const sess = mode !== 'hl' ? loadOrCreateSession() : null;
    const curPoolStatus = !isCharMode() && pack !== 'personal' ? getPoolStatus(pack) : null;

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
              ${mode !== 'hl' ? `<span class="daily-stat-pill">🔥 ${dt('streak')} <strong>${activeStreak}</strong></span>` : ''}
              <button type="button" class="btn btn-surface btn-sm" data-route="home">← ${getLang() === 'fr' ? 'Accueil' : 'Home'}</button>
            </div>
          </div>

          <div class="daily-controls">
            <div class="daily-mode-tabs">
              <button type="button" class="daily-mode-btn ${mode === 'classic' ? 'active' : ''}" data-daily-mode="classic">🎯 ${dt('modeClassic')}</button>
              <button type="button" class="daily-mode-btn ${mode === 'cover' ? 'active' : ''}" data-daily-mode="cover">👁️ ${dt('modeCover')}</button>
              <button type="button" class="daily-mode-btn ${mode === 'quote' ? 'active' : ''}" data-daily-mode="quote">💬 ${dt('modeQuote')}</button>
              <button type="button" class="daily-mode-btn ${mode === 'eye' ? 'active' : ''}" data-daily-mode="eye">👀 ${dt('modeEye')}</button>
              <button type="button" class="daily-mode-btn ${mode === 'hl' ? 'active' : ''}" data-daily-mode="hl">⚡ ${dt('modeHL')}</button>
            </div>

            ${renderPackButtons()}
          </div>

          ${renderPersonalBar()}

          ${
            mode !== 'hl' && sess
              ? `
            <div class="daily-subbar">
              <div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;">
                <div class="daily-run-toggle">
                  <button type="button" class="daily-run-btn ${runType === 'daily' ? 'active' : ''}" data-daily-run="daily">📅 ${dt('runDaily')} #${dayNum}</button>
                  <button type="button" class="daily-run-btn ${runType === 'practice' ? 'active' : ''}" data-daily-run="practice">♾️ ${dt('runPractice')}</button>
                </div>
                ${
                  curPoolStatus
                    ? `
                  <div class="daily-run-toggle">
                    <button type="button" class="daily-run-btn ${poolScope === 'deck70' ? 'active' : ''}" data-pool-scope="deck70">🎲 ${dt('pool70', curPoolStatus.count)}</button>
                    <button type="button" class="daily-run-btn ${poolScope === 'full' ? 'active' : ''}" data-pool-scope="full">🔥 ${dt('poolFull', curPoolStatus.count)}</button>
                  </div>
                `
                    : ''
                }
                ${curPoolStatus?.loading ? `<span class="pool-info-chip">⏳ ${dt('poolLoading', curPoolStatus.count)}</span>` : ''}
              </div>
              ${runType === 'practice' ? `<button type="button" class="btn btn-surface btn-sm" data-daily-new-round>↻ ${dt('newRound')}</button>` : ''}
            </div>
          `
              : ''
          }

          ${
            mode === 'classic'
              ? renderClassic(sess)
              : mode === 'cover'
                ? renderCoverMode(sess)
                : mode === 'quote'
                  ? renderQuoteMode(sess)
                  : mode === 'eye'
                    ? renderEyeZoomMode(sess)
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

    if (wasSearchFocused && activeId) {
      const el = root.querySelector(`#${activeId}`);
      if (el) {
        el.focus();
        if (selStart !== null && selEnd !== null) {
          try {
            el.setSelectionRange(selStart, selEnd);
          } catch {}
        }
      }
    }

    const uForm = root.querySelector('#tracker-user-form');
    if (uForm) {
      uForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const uEl = root.querySelector('#tracker-username-input');
        trackerInput = uEl?.value.trim() || '';
        runUsernameImport();
      });
      const uEl = root.querySelector('#tracker-username-input');
      if (uEl) {
        uEl.addEventListener('input', (e) => {
          trackerInput = e.target.value;
        });
      }
    }

    const fInput = root.querySelector('#tracker-file-input');
    if (fInput) {
      fInput.addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (file) runFileImport(file);
      });
    }

    const input = root.querySelector('#daily-search-input');
    if (input && sess) {
      const charMode = isCharMode();
      input.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        highlightIdx = 0;
        const dd = root.querySelector('#daily-dropdown');
        if (!dd) return;
        const opts = charMode ? getFilteredCharOptions(sess) : getFilteredWorkOptions(sess);
        dd.classList.toggle('open', searchQuery.trim().length > 0 && opts.length > 0);
        dd.innerHTML = charMode
          ? opts
              .map(
                (ch, i) => `
              <button type="button" class="daily-option ${i === highlightIdx ? 'highlighted' : ''}" data-pick-id="${ch.id}">
                ${renderCharThumb(ch, 'daily-opt-thumb')}
                <div>
                  <div class="daily-opt-title">${ch.name}</div>
                  <div class="daily-opt-meta">${ch.work}</div>
                </div>
              </button>
            `
              )
              .join('')
          : opts
              .map(
                (o, i) => `
              <button type="button" class="daily-option ${i === highlightIdx ? 'highlighted' : ''}" data-pick-id="${o.id}">
                ${renderWorkThumb(o, 'daily-opt-thumb')}
                <div>
                  <div class="daily-opt-title">${o.title}</div>
                  <div class="daily-opt-meta">${o.year} · ${o.format} · ${o.creator}</div>
                </div>
              </button>
            `
              )
              .join('');
      });

      input.addEventListener('keydown', (e) => {
        const opts = charMode ? getFilteredCharOptions(sess) : getFilteredWorkOptions(sess);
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
    if (isCharMode()) {
      hydrateCharacterPortraits(() => {
        if (root?.classList.contains('active')) render();
      });
      return;
    }
    if (pack !== 'personal') {
      hydratePackCovers(pack, () => {
        if (root?.classList.contains('active')) render();
      });
      ensureMasterPool(pack, () => {
        if (root?.classList.contains('active')) render();
      });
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
        hlState = null;
        render();
        hydrateActiveView();
        return;
      }

      const scopeBtn = e.target.closest('[data-pool-scope]');
      if (scopeBtn) {
        poolScope = scopeBtn.getAttribute('data-pool-scope');
        searchQuery = '';
        render();
        return;
      }

      const srcBtn = e.target.closest('[data-tracker-src]');
      if (srcBtn) {
        trackerSource = srcBtn.getAttribute('data-tracker-src');
        trackerSubType = trackerSource === 'trakt' ? 'shows' : 'ANIME';
        trackerError = '';
        render();
        return;
      }

      const subBtn = e.target.closest('[data-tracker-sub]');
      if (subBtn) {
        trackerSubType = subBtn.getAttribute('data-tracker-sub');
        render();
        return;
      }

      if (e.target.closest('[data-tracker-edit]')) {
        trackerEditing = true;
        trackerError = '';
        render();
        return;
      }

      if (e.target.closest('[data-tracker-clear]')) {
        clearPersonalLibrary();
        personalMeta = null;
        personalItems = [];
        trackerEditing = true;
        hlState = null;
        render();
        return;
      }

      const runBtn = e.target.closest('[data-daily-run]');
      if (runBtn) {
        runType = runBtn.getAttribute('data-daily-run');
        searchQuery = '';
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
        const pool = isCharMode() ? getActiveCharPool() : getActiveWorkPool();
        const item = pool.find((i) => i.id === id);
        if (item) submitGuess(item);
        return;
      }

      const clueBtn = e.target.closest('[data-clue]');
      if (clueBtn && !clueBtn.disabled) {
        const sess = loadOrCreateSession();
        if (sess) {
          sess.revealedClues[clueBtn.getAttribute('data-clue')] = true;
          persistSession(sess);
          render();
        }
        return;
      }

      if (e.target.closest('[data-daily-giveup]')) {
        const sess = loadOrCreateSession();
        if (sess) {
          sess.gaveUp = true;
          persistSession(sess);
          render();
        }
        return;
      }

      if (e.target.closest('[data-daily-share]')) {
        const sess = mode !== 'hl' ? loadOrCreateSession() : null;
        copyShare(buildShareText(sess));
        return;
      }

      const metricBtn = e.target.closest('[data-hl-metric]');
      if (metricBtn) {
        hlMetric = metricBtn.getAttribute('data-hl-metric');
        hlState = null;
        render();
        return;
      }

      const pickBtn = e.target.closest('[data-hl-pick]');
      if (pickBtn) {
        handleHLPick(pickBtn.getAttribute('data-hl-pick'));
        return;
      }

      if (e.target.closest('[data-hl-replay]')) {
        initHL(true);
        render();
      }
    });
  }

  return {
    mount() {
      render();
      hydrateActiveView();
      hydrateCharacterPortraits(() => {
        if (root?.classList.contains('active') && isCharMode()) render();
      });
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
