// Kuvio Daily — Phase 2 Interactive Engine (v2: 150+ Works, Subtle Emoji Clues & AniList Personal Mode)
// 3 Modes: Classic (Loldle), Blur Cover Reveal, Endless Higher or Lower
import {
  DAILY_CATALOG,
  getCachedCover,
  hydratePackCovers,
  getSavedAniListProfile,
  clearSavedAniListProfile,
  getCachedAniListPack,
  fetchAniListUserPack
} from '../../data/daily-catalog.js?v=2';
import { getLang } from '../i18n.js?v=2';

const DAILY_EPOCH = Date.UTC(2026, 11, 1);
const SAVE_PREFIX = 'kuvio_daily_state_v2_';
const STREAK_KEY = 'kuvio_daily_streaks_v2';
const HL_BEST_KEY = 'kuvio_hl_best_v2';

const DTEXT = {
  fr: {
    kicker: 'Kuvio Daily · Défi Mondial',
    title: 'Kuvio Daily',
    sub: 'Un nouveau défi chaque jour à minuit (UTC) sur 150+ œuvres (classiques & pépites niches), ou joue uniquement sur ta propre liste AniList !',
    modeClassic: 'Classic (Loldle)',
    modeCover: 'Cover Floutée',
    modeHL: 'Higher or Lower',
    packAnime: 'Animé',
    packManga: 'Manga & Manhwa',
    packScreen: 'Films & Séries',
    packAniList: 'Ma liste AniList',
    packAll: 'Mix Total',
    runDaily: 'Défi du jour',
    runPractice: 'Entraînement infini',
    newRound: 'Nouvelle manche',
    streak: 'Streak',
    best: 'Record',
    searchPh: 'Tape le nom d\'une œuvre (ex. Mushishi, Kubera, Vinland, Oldboy)...',
    clue1: 'Indice 1 · Emojis',
    clue2: 'Indice 2 · Ambiance',
    clue3: 'Indice 3 · Structure',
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
    nextModeCover: 'Essayer Cover Floutée →',
    nextModeHL: 'Jouer à Higher or Lower →',
    giveUp: 'Abandonner',
    blurLevel: (n) => `Flou niveau ${n}/6`,
    blurClear: 'Affiche révélée !',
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
    alDesc: 'Joue uniquement sur les animés ou mangas de ton compte AniList public (zéro mot de passe).',
    alPh: 'Pseudo AniList (ex. Yanimakai)',
    alLoad: 'Charger ma liste',
    alLoading: 'Chargement...',
    alLoaded: (u, n, t) => `Connecté : @${u} · ${n} ${t === 'MANGA' ? 'mangas' : 'animés'}`,
    alSwitch: (t) => (t === 'ANIME' ? 'Passer en Manga' : 'Passer en Animé'),
    alChange: 'Changer',
    alErrNotFound: 'Pseudo AniList introuvable ou profil privé.',
    alErrFew: 'Il faut au moins 6 œuvres vues/lues sur cette liste pour jouer.',
    alErrApi: 'Impossible de joindre AniList pour le moment.',
    alEmptyPrompt: 'Entre ton pseudo AniList ci-dessus pour lancer le jeu sur ta propre bibliothèque !',
    extStrip: '<strong>Tu regardes ou lis ces œuvres ?</strong> L\'extension gratuite Kuvio sauvegarde automatiquement tes chapitres, épisodes et films en arrière-plan.',
    extBtn: 'Installer Kuvio'
  },
  en: {
    kicker: 'Kuvio Daily · Global Challenge',
    title: 'Kuvio Daily',
    sub: 'A fresh global puzzle every day at midnight UTC across 150+ works (classics & niche gems), or play strictly on your own AniList library!',
    modeClassic: 'Classic (Loldle)',
    modeCover: 'Blur Cover',
    modeHL: 'Higher or Lower',
    packAnime: 'Anime',
    packManga: 'Manga & Manhwa',
    packScreen: 'Movies & TV',
    packAniList: 'My AniList',
    packAll: 'All Mix',
    runDaily: 'Daily Puzzle',
    runPractice: 'Endless Practice',
    newRound: 'New Round',
    streak: 'Streak',
    best: 'Best',
    searchPh: 'Type any title (e.g. Mushishi, Kubera, Vinland, Oldboy)...',
    clue1: 'Clue 1 · Emojis',
    clue2: 'Clue 2 · Vibe',
    clue3: 'Clue 3 · Structure',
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
    nextModeCover: 'Try Blur Cover →',
    nextModeHL: 'Play Higher or Lower →',
    giveUp: 'Reveal Answer',
    blurLevel: (n) => `Blur level ${n}/6`,
    blurClear: 'Cover revealed!',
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
    alDesc: 'Play strictly on the anime or manga from your public AniList profile (no password needed).',
    alPh: 'AniList username',
    alLoad: 'Load my list',
    alLoading: 'Loading...',
    alLoaded: (u, n, t) => `Linked: @${u} · ${n} ${t === 'MANGA' ? 'manga' : 'anime'}`,
    alSwitch: (t) => (t === 'ANIME' ? 'Switch to Manga' : 'Switch to Anime'),
    alChange: 'Change',
    alErrNotFound: 'AniList user not found or profile is private.',
    alErrFew: 'Need at least 6 watched/read entries on this list to play.',
    alErrApi: 'Could not reach AniList right now.',
    alEmptyPrompt: 'Enter your public AniList username above to play exclusively with your own watched/read library!',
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

function recordDailyWin(mode, packId) {
  const { key } = getUtcDateInfo();
  const streaks = getStreaks();
  const k = `${mode}_${packId}`;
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

// Subtle Clue 3: ONLY first letter + word count (no full initials giveaway!)
function structureHint(title) {
  const words = title.trim().split(/\s+/);
  const firstLetter = title.trim()[0]?.toUpperCase() || '?';
  return `"${firstLetter}..." · ${dt('wordsLbl', words.length)}`;
}

function renderThumb(item, cls) {
  const url = getCachedCover(item);
  if (url) {
    return `<div class="${cls}" style="background:${item.color}"><img src="${url}" alt="" loading="lazy" /></div>`;
  }
  const abbr = item.title.slice(0, 2).toUpperCase();
  return `<div class="${cls}" style="background:${item.color}">${abbr}</div>`;
}

export function createDailyController(showToast) {
  const root = document.getElementById('route-daily');
  let mode = 'classic'; // 'classic' | 'cover' | 'hl'
  let pack = 'anime'; // 'anime' | 'manga' | 'screen' | 'anilist' | 'all'
  let runType = 'daily'; // 'daily' | 'practice'
  let hlMetric = 'members'; // 'members' | 'score'

  // Personal AniList pack state
  const savedAL = getSavedAniListProfile();
  let alUsername = savedAL?.username || '';
  let alMediaType = savedAL?.mediaType || 'ANIME';
  let alItems = alUsername ? getCachedAniListPack(alUsername, alMediaType) || [] : [];
  let alLoading = false;
  let alError = '';
  let alEditing = !alItems.length;

  const sessions = new Map();
  let hlState = null;
  let searchQuery = '';
  let highlightIdx = 0;
  let countdownTimer = null;

  function effectivePackId() {
    return pack === 'anilist' ? `anilist_${alUsername.toLowerCase()}_${alMediaType}` : pack;
  }

  function getPackItems() {
    if (pack === 'anilist') return alItems;
    if (pack === 'all') {
      return [...DAILY_CATALOG.anime, ...DAILY_CATALOG.manga, ...DAILY_CATALOG.screen];
    }
    return DAILY_CATALOG[pack] || DAILY_CATALOG.anime;
  }

  function pickDailyTarget(items) {
    const { key } = getUtcDateInfo();
    const pId = effectivePackId();
    const idx = hashSeed(`kuvio:v2:${mode}:${pId}:${key}`) % items.length;
    if (mode === 'cover') {
      const classicIdx = hashSeed(`kuvio:v2:classic:${pId}:${key}`) % items.length;
      if (idx === classicIdx && items.length > 1) return items[(idx + 7) % items.length];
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
    const items = getPackItems();
    if (!items.length) return null;

    const sKey = sessionKey();
    if (!forceNewPractice && sessions.has(sKey)) return sessions.get(sKey);

    if (runType === 'daily') {
      try {
        const raw = localStorage.getItem(SAVE_PREFIX + sKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          const target = items.find((i) => i.id === parsed.targetId) || pickDailyTarget(items);
          const guesses = (parsed.guessIds || [])
            .map((id) => items.find((i) => i.id === id))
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
    const items = getPackItems();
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
      const pool = [...getPackItems()];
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
    const items = getPackItems();
    const guessedIds = new Set(sess.guesses.map((g) => g.id));
    const q = searchQuery.trim().toLowerCase();
    return items
      .filter((it) => !guessedIds.has(it.id))
      .filter((it) => {
        if (!q) return true;
        if (it.title.toLowerCase().includes(q)) return true;
        if (it.creator.toLowerCase().includes(q)) return true;
        return (it.aliases || []).some((a) => a.toLowerCase().includes(q));
      })
      .slice(0, 8);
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

  async function loadAniListList(username, mediaType) {
    alLoading = true;
    alError = '';
    render();
    try {
      const result = await fetchAniListUserPack(username, mediaType);
      alUsername = result.username;
      alMediaType = result.mediaType;
      alItems = result.items;
      alEditing = false;
      hlState = null;
      showToast(dt('alLoaded', alUsername, alItems.length, alMediaType));
    } catch (err) {
      if (err.message === 'USER_NOT_FOUND') alError = dt('alErrNotFound');
      else if (err.message === 'TOO_FEW_ITEMS') alError = dt('alErrFew');
      else alError = dt('alErrApi');
    } finally {
      alLoading = false;
      render();
    }
  }

  function buildShareText(sess) {
    const { dayNum } = getUtcDateInfo();
    const packName = pack === 'anilist'
      ? `@${alUsername}`
      : pack === 'anime'
        ? dt('packAnime')
        : pack === 'manga'
          ? dt('packManga')
          : dt('packScreen');
    const url = 'https://yanimakai.github.io/kuvio/#/daily';
    if (mode === 'classic') {
      const rows = [...sess.guesses].reverse().map((g) => {
        const ev = evaluateClassicGuess(g, sess.target);
        const sq = (s) => (s === 'exact' ? '🟩' : s === 'close' ? '🟧' : '🟥');
        return [ev.year.state, ev.format.state, ev.length.state, ev.creator.state, ev.score.state, ev.genres.state].map(sq).join('');
      });
      return `Kuvio Daily #${dayNum} (${packName})\n${sess.won ? `🔥 ${sess.guesses.length} ${getLang() === 'fr' ? 'essais' : 'tries'}` : '🏳️'}\n${rows.join('\n')}\n${url}`;
    }
    if (mode === 'cover') {
      const tries = sess.guesses.length;
      const bar = sess.guesses
        .slice()
        .reverse()
        .map((g) => (g.id === sess.target.id ? '🟩' : '🟥'))
        .join('');
      return `Kuvio Cover #${dayNum} (${packName})\n👁️ ${tries} ${getLang() === 'fr' ? 'essais' : 'tries'} ${bar}\n${url}`;
    }
    const st = initHL();
    const mLbl = hlMetric === 'members' ? dt('hlMembers') : dt('hlScore');
    return `Kuvio Higher or Lower (${packName} · ${mLbl})\n⚡ Streak: ${st.streak} (Best: ${st.best})\n${url}`;
  }

  function copyShare(text) {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast(dt('copiedToast'))).catch(() => showToast(dt('copiedToast')));
    } else {
      showToast(dt('copiedToast'));
    }
  }

  function renderAniListBar() {
    if (pack !== 'anilist') return '';
    if (!alEditing && alItems.length > 0) {
      return `
        <div class="anilist-bar">
          <div class="anilist-bar-left">
            <span class="anilist-badge">AL</span>
            <strong style="font-size:0.9rem;color:var(--text-primary);">${dt('alLoaded', alUsername, alItems.length, alMediaType)}</strong>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;">
            <button type="button" class="btn btn-surface btn-sm" data-al-switch ${alLoading ? 'disabled' : ''}>${alLoading ? dt('alLoading') : dt('alSwitch', alMediaType)}</button>
            <button type="button" class="btn btn-ghost btn-sm" data-al-edit>${dt('alChange')}</button>
          </div>
          ${alError ? `<div class="anilist-error">${alError}</div>` : ''}
        </div>
      `;
    }

    return `
      <div class="anilist-bar">
        <div class="anilist-bar-left">
          <span class="anilist-badge">AL</span>
          <span style="font-size:0.88rem;color:var(--text-secondary);">${dt('alDesc')}</span>
        </div>
        <form class="anilist-form" id="anilist-pack-form">
          <input type="text" id="anilist-username-input" class="anilist-input" value="${alUsername.replace(/"/g, '&quot;')}" placeholder="${dt('alPh')}" autocomplete="off" />
          <div class="daily-run-toggle">
            <button type="button" class="daily-run-btn ${alMediaType === 'ANIME' ? 'active' : ''}" data-al-type="ANIME">${dt('packAnime')}</button>
            <button type="button" class="daily-run-btn ${alMediaType === 'MANGA' ? 'active' : ''}" data-al-type="MANGA">Manga</button>
          </div>
          <button type="submit" class="btn btn-amber-solid btn-sm" ${alLoading ? 'disabled' : ''}>${alLoading ? dt('alLoading') : dt('alLoad')}</button>
        </form>
        ${alError ? `<div class="anilist-error">${alError}</div>` : ''}
      </div>
    `;
  }

  function renderClassic(sess) {
    if (!sess) {
      return `<div class="hl-gameover"><p style="color:var(--text-secondary);">${dt('alEmptyPrompt')}</p></div>`;
    }
    const tries = sess.guesses.length;
    const finished = sess.won || sess.gaveUp;
    const isMangaLike = pack === 'manga' || (pack === 'anilist' && alMediaType === 'MANGA');
    const colFormat = isMangaLike ? dt('colOrigin') : dt('colFormat');
    const colLength = isMangaLike ? dt('colCh') : pack === 'screen' ? dt('colLen') : dt('colEp');
    const lang = getLang();

    const clue1Unlocked = tries >= 3 || finished;
    const clue2Unlocked = tries >= 5 || finished;
    const clue3Unlocked = tries >= 7 || finished;

    const c1Rev = Boolean(sess.revealedClues.c1) || finished;
    const c2Rev = Boolean(sess.revealedClues.c2) || finished;
    const c3Rev = Boolean(sess.revealedClues.c3) || finished;

    const opts = !finished ? getFilteredOptions(sess) : [];

    return `
      ${finished ? renderVictoryBanner(sess) : ''}

      <div class="clues-bar">
        <button type="button" class="clue-card ${clue1Unlocked ? 'unlocked' : ''} ${c1Rev ? 'revealed' : ''}" data-clue="c1" ${!clue1Unlocked ? 'disabled' : ''}>
          <div class="clue-head">
            <span>${dt('clue1')}</span>
            <span>${c1Rev ? '✓' : clue1Unlocked ? dt('clickReveal') : dt('unlockIn', 3 - tries)}</span>
          </div>
          ${c1Rev ? `<div class="clue-emojis">${sess.target.emojis || '✨🎬📖🔥'}</div>` : ''}
        </button>

        <button type="button" class="clue-card ${clue2Unlocked ? 'unlocked' : ''} ${c2Rev ? 'revealed' : ''}" data-clue="c2" ${!clue2Unlocked ? 'disabled' : ''}>
          <div class="clue-head">
            <span>${dt('clue2')}</span>
            <span>${c2Rev ? '✓' : clue2Unlocked ? dt('clickReveal') : dt('unlockIn', 5 - tries)}</span>
          </div>
          ${c2Rev ? `<div class="clue-text">${sess.target.clue?.[lang] || sess.target.clue?.en || ''}</div>` : ''}
        </button>

        <button type="button" class="clue-card ${clue3Unlocked ? 'unlocked' : ''} ${c3Rev ? 'revealed' : ''}" data-clue="c3" ${!clue3Unlocked ? 'disabled' : ''}>
          <div class="clue-head">
            <span>${dt('clue3')}</span>
            <span>${c3Rev ? '✓' : clue3Unlocked ? dt('clickReveal') : dt('unlockIn', 7 - tries)}</span>
          </div>
          ${c3Rev ? `<div class="clue-text" style="font-family:var(--font-mono);color:var(--amber-300);">${structureHint(sess.target.title)}</div>` : ''}
        </button>
      </div>

      ${!finished ? renderSearchBox(opts, tries >= 5) : ''}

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
                      ${renderThumb(g, 'loldle-work-thumb')}
                      <span>${g.title}</span>
                    </div>
                    <div class="loldle-cell ${ev.year.state}">
                      <span>${g.year}</span>
                      ${ev.year.arrow ? `<span class="loldle-arrow">${ev.year.arrow}</span>` : ''}
                    </div>
                    <div class="loldle-cell ${ev.format.state}">
                      <span>${g.format}</span>
                    </div>
                    <div class="loldle-cell ${ev.length.state}">
                      <span>${g.length}${lenUnit}</span>
                      ${ev.length.arrow ? `<span class="loldle-arrow">${ev.length.arrow}</span>` : ''}
                    </div>
                    <div class="loldle-cell ${ev.creator.state}">
                      <span>${g.creator}</span>
                    </div>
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
    if (!sess) {
      return `<div class="hl-gameover"><p style="color:var(--text-secondary);">${dt('alEmptyPrompt')}</p></div>`;
    }
    const wrongCount = sess.guesses.filter((g) => g.id !== sess.target.id).length;
    const finished = sess.won || sess.gaveUp;
    const blurSteps = [25, 18, 12, 7.5, 4, 1.8];
    const scaleSteps = [1.4, 1.3, 1.22, 1.14, 1.07, 1.02];
    const stepIdx = Math.min(wrongCount, blurSteps.length - 1);
    const blurPx = finished ? 0 : blurSteps[stepIdx];
    const scaleVal = finished ? 1 : scaleSteps[stepIdx];
    const coverUrl = getCachedCover(sess.target);
    const opts = !finished ? getFilteredOptions(sess) : [];

    const metaClues = [];
    if (wrongCount >= 1 || finished) metaClues.push(`${dt('colYear')}: ${sess.target.year}`);
    if (wrongCount >= 2 || finished) metaClues.push(`${sess.target.format}`);
    if (wrongCount >= 3 || finished) metaClues.push(sess.target.genres.join(' · '));
    if (wrongCount >= 4 || finished) metaClues.push(sess.target.creator);
    if (wrongCount >= 5 && !finished && sess.target.emojis) metaClues.push(sess.target.emojis);

    return `
      ${finished ? renderVictoryBanner(sess) : ''}

      <div class="cover-arena">
        <div class="cover-frame" style="background:${sess.target.color}">
          ${
            coverUrl
              ? `<img src="${coverUrl}" alt="Mystery Cover" style="filter:blur(${blurPx}px);transform:scale(${scaleVal});" />`
              : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:2rem;filter:blur(${Math.max(0, blurPx - 6)}px)">?</div>`
          }
          <span class="cover-blur-badge">${finished ? dt('blurClear') : dt('blurLevel', Math.max(1, 6 - wrongCount))}</span>
        </div>

        ${
          metaClues.length
            ? `<div class="cover-clues-row">${metaClues.map((c) => `<span class="badge badge-amber">${c}</span>`).join('')}</div>`
            : ''
        }

        ${!finished ? `<div style="width:100%;">${renderSearchBox(opts, wrongCount >= 4)}</div>` : ''}

        ${
          sess.guesses.length > 0
            ? `<div class="cover-wrong-list">
                ${sess.guesses
                  .filter((g) => g.id !== sess.target.id)
                  .map((g) => `<span class="cover-wrong-chip">✕ ${g.title}</span>`)
                  .join('')}
              </div>`
            : ''
        }
      </div>
    `;
  }

  function renderHigherLower() {
    const st = initHL();
    if (!st) {
      return `<div class="hl-gameover"><p style="color:var(--text-secondary);">${dt('alEmptyPrompt')}</p></div>`;
    }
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
          <div class="hl-card-bg" style="${leftUrl ? `background-image:url('${leftUrl}')` : `background:${st.left.color}`}"></div>
          <div class="hl-card-scrim"></div>
          <div class="hl-card-content">
            ${renderThumb(st.left, 'hl-poster-mini')}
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
          <div class="hl-card-bg" style="${rightUrl ? `background-image:url('${rightUrl}')` : `background:${st.right.color}`}"></div>
          <div class="hl-card-scrim"></div>
          <div class="hl-card-content">
            ${renderThumb(st.right, 'hl-poster-mini')}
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

  function renderSearchBox(opts, showGiveUp) {
    return `
      <div class="daily-search-wrap">
        <div class="daily-search-box">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input type="text" id="daily-search-input" class="daily-search-input" autocomplete="off" value="${searchQuery.replace(/"/g, '&quot;')}" placeholder="${dt('searchPh')}" />
          ${showGiveUp ? `<button type="button" class="btn btn-ghost btn-sm" data-daily-giveup>${dt('giveUp')}</button>` : ''}
        </div>
        <div class="daily-dropdown ${searchQuery.trim().length > 0 && opts.length > 0 ? 'open' : ''}" id="daily-dropdown">
          ${opts
            .map(
              (o, i) => `
            <button type="button" class="daily-option ${i === highlightIdx ? 'highlighted' : ''}" data-pick-id="${o.id}">
              ${renderThumb(o, 'daily-opt-thumb')}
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

  function renderVictoryBanner(sess) {
    const nextAction = mode === 'classic'
      ? `<button type="button" class="btn btn-surface btn-sm" data-daily-mode="cover">${dt('nextModeCover')}</button>`
      : `<button type="button" class="btn btn-surface btn-sm" data-daily-mode="hl">${dt('nextModeHL')}</button>`;
    return `
      <div class="daily-victory ${sess.gaveUp ? 'gave-up' : ''}">
        ${renderThumb(sess.target, 'daily-victory-cover')}
        <div>
          <h2>${sess.won ? dt('wonTitle') : dt('gaveUpTitle')} ${sess.target.title}</h2>
          <p class="daily-victory-sub">
            ${sess.won ? dt('inTries', sess.guesses.length) + ' · ' : ''}${sess.target.year} · ${sess.target.creator} · ⭐ ${sess.target.score.toFixed(1)}
            ${runType === 'daily' ? ` · ${dt('nextDailyIn')} <strong id="daily-countdown" style="font-family:var(--font-mono);color:var(--amber-300);">${getCountdownToMidnightUtc()}</strong>` : ''}
          </p>
          <div class="daily-victory-actions">
            <button type="button" class="btn btn-amber-solid btn-sm" data-daily-share>${dt('shareBtn')}</button>
            ${runType === 'practice' ? `<button type="button" class="btn btn-amber btn-sm" data-daily-new-round>${dt('newRound')}</button>` : ''}
            ${nextAction}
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

  function render() {
    if (!root) return;
    const wasSearchFocused = document.activeElement?.id === 'daily-search-input';
    const selStart = wasSearchFocused ? document.activeElement.selectionStart : null;
    const selEnd = wasSearchFocused ? document.activeElement.selectionEnd : null;

    if (mode !== 'hl' && pack === 'all') {
      pack = 'anime';
    }

    const { dayNum } = getUtcDateInfo();
    const streaks = getStreaks();
    const activeStreak = streaks[`${mode}_${effectivePackId()}`]?.count || 0;
    const sess = mode !== 'hl' ? loadOrCreateSession() : null;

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
              ${
                mode !== 'hl'
                  ? `<span class="daily-stat-pill">🔥 ${dt('streak')} <strong>${activeStreak}</strong></span>`
                  : ''
              }
              <button type="button" class="btn btn-surface btn-sm" data-route="home">← ${getLang() === 'fr' ? 'Accueil' : 'Home'}</button>
            </div>
          </div>

          <div class="daily-controls">
            <div class="daily-mode-tabs">
              <button type="button" class="daily-mode-btn ${mode === 'classic' ? 'active' : ''}" data-daily-mode="classic">🎯 ${dt('modeClassic')}</button>
              <button type="button" class="daily-mode-btn ${mode === 'cover' ? 'active' : ''}" data-daily-mode="cover">👁️ ${dt('modeCover')}</button>
              <button type="button" class="daily-mode-btn ${mode === 'hl' ? 'active' : ''}" data-daily-mode="hl">⚡ ${dt('modeHL')}</button>
            </div>

            <div class="daily-pack-row">
              <button type="button" class="daily-pack-btn ${pack === 'anime' ? 'active' : ''}" data-daily-pack="anime">${dt('packAnime')} (${DAILY_CATALOG.anime.length})</button>
              <button type="button" class="daily-pack-btn ${pack === 'manga' ? 'active' : ''}" data-daily-pack="manga">${dt('packManga')} (${DAILY_CATALOG.manga.length})</button>
              <button type="button" class="daily-pack-btn ${pack === 'screen' ? 'active' : ''}" data-daily-pack="screen">${dt('packScreen')} (${DAILY_CATALOG.screen.length})</button>
              <button type="button" class="daily-pack-btn ${pack === 'anilist' ? 'active' : ''}" data-daily-pack="anilist">🎯 ${dt('packAniList')}</button>
              ${
                mode === 'hl'
                  ? `<button type="button" class="daily-pack-btn ${pack === 'all' ? 'active' : ''}" data-daily-pack="all">${dt('packAll')}</button>`
                  : ''
              }
            </div>
          </div>

          ${renderAniListBar()}

          ${
            mode !== 'hl' && sess
              ? `
            <div class="daily-subbar">
              <div class="daily-run-toggle">
                <button type="button" class="daily-run-btn ${runType === 'daily' ? 'active' : ''}" data-daily-run="daily">📅 ${dt('runDaily')} #${dayNum}</button>
                <button type="button" class="daily-run-btn ${runType === 'practice' ? 'active' : ''}" data-daily-run="practice">♾️ ${dt('runPractice')}</button>
              </div>
              ${
                runType === 'practice'
                  ? `<button type="button" class="btn btn-surface btn-sm" data-daily-new-round>↻ ${dt('newRound')}</button>`
                  : ''
              }
            </div>
          `
              : ''
          }

          ${mode === 'classic' ? renderClassic(sess) : mode === 'cover' ? renderCoverMode(sess) : renderHigherLower()}

          <div class="daily-ext-strip">
            <p>${dt('extStrip')}</p>
            <button type="button" class="btn btn-amber btn-sm" data-install-trigger="chrome">${dt('extBtn')}</button>
          </div>
        </div>
      </section>
    `;

    if (sess) sess.lastAddedId = null;

    // Bind AniList form submit
    const alForm = root.querySelector('#anilist-pack-form');
    if (alForm) {
      alForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const uInput = root.querySelector('#anilist-username-input');
        const val = uInput?.value.trim() || '';
        if (!val) return;
        loadAniListList(val, alMediaType);
      });
    }

    // Bind search input
    const input = root.querySelector('#daily-search-input');
    if (input) {
      if (wasSearchFocused) {
        input.focus();
        if (selStart !== null && selEnd !== null) {
          try {
            input.setSelectionRange(selStart, selEnd);
          } catch {}
        }
      }
      input.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        highlightIdx = 0;
        const dd = root.querySelector('#daily-dropdown');
        if (!dd || !sess) return;
        const opts = getFilteredOptions(sess);
        dd.classList.toggle('open', searchQuery.trim().length > 0 && opts.length > 0);
        dd.innerHTML = opts
          .map(
            (o, i) => `
          <button type="button" class="daily-option ${i === highlightIdx ? 'highlighted' : ''}" data-pick-id="${o.id}">
            ${renderThumb(o, 'daily-opt-thumb')}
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
        if (!sess) return;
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

  if (root) {
    root.addEventListener('click', (e) => {
      const modeBtn = e.target.closest('[data-daily-mode]');
      if (modeBtn) {
        mode = modeBtn.getAttribute('data-daily-mode');
        searchQuery = '';
        if (mode !== 'hl' && pack === 'all') pack = 'anime';
        render();
        hydratePackCovers(pack, render);
        return;
      }

      const packBtn = e.target.closest('[data-daily-pack]');
      if (packBtn) {
        pack = packBtn.getAttribute('data-daily-pack');
        searchQuery = '';
        hlState = null;
        render();
        hydratePackCovers(pack, render);
        return;
      }

      const alTypeBtn = e.target.closest('[data-al-type]');
      if (alTypeBtn) {
        const uInput = root.querySelector('#anilist-username-input');
        if (uInput) alUsername = uInput.value.trim();
        alMediaType = alTypeBtn.getAttribute('data-al-type');
        render();
        return;
      }

      if (e.target.closest('[data-al-switch]')) {
        const nextType = alMediaType === 'ANIME' ? 'MANGA' : 'ANIME';
        const cached = getCachedAniListPack(alUsername, nextType);
        if (cached) {
          alMediaType = nextType;
          alItems = cached;
          hlState = null;
          render();
        } else {
          loadAniListList(alUsername, nextType);
        }
        return;
      }

      if (e.target.closest('[data-al-edit]')) {
        alEditing = true;
        alError = '';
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
        const item = getPackItems().find((i) => i.id === id);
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
      hydratePackCovers(pack, () => {
        if (root?.classList.contains('active')) render();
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
