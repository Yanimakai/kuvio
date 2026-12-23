// Kuvio Studio Web · Match Soirée (Phase 3A)
// Zero-backend 2-Player Movie / Series / Anime Tinder via compact URL link + Local Couch Mode

import { DAILY_CATALOG, getCachedCover, hydratePackCovers } from '../../data/daily-catalog.js?v=24';
import { getMasterPool, ensureMasterPool, getSavedPersonalLibrary } from '../../data/pool-engine.js?v=24';
import { getLang } from '../i18n.js?v=24';
import { icon } from '../../js/icons.js?v=24';
import { getHashParams } from '../router.js?v=24';
import { createRouletteController } from './roulette-view.js?v=24';
import { isExtensionConnected, addBookmarkToExtension, onExtensionStatusChange } from '../ext-bridge.js?v=24';

const GENRE_FILTERS = [
  'Action', 'Adventure', 'Comedy', 'Crime', 'Drama', 'Fantasy',
  'Horror', 'Mystery', 'Psychological', 'Romance', 'Sci-Fi',
  'Slice of Life', 'Sports', 'Supernatural', 'Thriller'
];
const DECK_PRESETS = [12, 16, 24];
const MAX_DECK_SIZE = 100;
const MIN_DECK_SIZE = 4;
const MAX_SHARE_TOKEN_LEN = 4096;
const FETCH_TIMEOUT_MS = 12000;
const DYNAMIC_RESOLVE_CACHE = new Map();

const MATCH_STRINGS = {
  fr: {
    kicker: 'Match Soirée · 0 Compte · Local',
    title: 'Match Soirée',
    sub: 'Swipez la même pile d\'affiches et révélez instantanément vos matchs communs.',
    step1: '1. Pack ce soir',
    modeAutoTab: 'Deck Auto',
    modeCustomTab: 'Ma Sélection',
    modeRouletteTab: 'Tirage Solo',
    customSearchPh: 'Chercher un animé, film ou série...',
    customSearchBtn: 'Chercher',
    customSearching: 'Recherche...',
    customAdded: 'Ajouté',
    customAdd: '+ Ajouter',
    customEmpty: 'Ajoute au moins 2 titres pour créer ta sélection à envoyer.',
    customCount: (n) => `${n} titre${n > 1 ? 's' : ''} dans ta sélection`,
    customClear: 'Tout vider',
    customSendDirect: (n) => `Envoyer direct (${n})`,
    customSwipeFirst: 'Swiper d\'abord',
    customDirectTitle: (n) => `Tes ${n} propositions sont prêtes.`,
    customDirectSub: 'Envoie ce lien : chaque Oui de ton ami(e) devient un match immédiat.',
    packAnime: 'Animés',
    packAnimeSub: 'Shonen, Seinen & films',
    packScreen: 'Films & Séries',
    packScreenSub: 'Cinéma & séries TV',
    packAll: 'Mix Total',
    packAllSub: 'Les deux mondes',
    step2: '2. Genres (optionnel)',
    genreAll: 'Réinitialiser',
    logicOr: 'OU',
    logicAnd: 'ET',
    step3: '3. Taille du deck',
    sizeCustom: 'Perso',
    step4: '4. Ton prénom (optionnel)',
    namePh: 'Ex. Alex, Sam...',
    startBtn: (n) => `Lancer ${n} swipes`,
    poolReady: (n, req) => (n < req ? `${n} œuvres trouvées (ajusté à ${n})` : `${n} œuvres prêtes`),
    poolTooSmall: 'Moins de 4 œuvres pour ce filtre : assouplis un genre ou passe en OU.',
    swipeOf: (cur, tot) => `${cur} / ${tot}`,
    yesCount: (n) => `${n} Oui`,
    stampYes: 'OUI',
    stampNo: 'NON',
    stampSuper: 'COUP DE CŒUR',
    kbdHint: 'Glisse ou utilise ← Non · ↑ Coup de cœur · → Oui · Z Annuler',
    p1DoneKicker: 'Swipes enregistrés',
    p1DoneTitle: (n) => `Tu as aimé ${n} titre${n > 1 ? 's' : ''}.`,
    p1DoneSub: 'Envoie ce lien : vos matchs s\'affichent dès que Joueur 2 termine, sans spoil.',
    copyLink: 'Copier le lien',
    copiedLink: 'Lien Match Soirée copié.',
    shareWa: 'WhatsApp',
    shareNative: 'Partager',
    orDivider: 'ou sur le même écran',
    couchBtn: 'Mode Canapé : passer à Joueur 2',
    restartBtn: 'Nouvelle session',
    couchKicker: 'Mode Canapé · Anti-Spoil',
    couchTitle: 'Passe l\'appareil à Joueur 2',
    couchSub: (host) => `Les choix de ${host} sont verrouillés. Saisis ton prénom et swipe.`,
    p2InviteKicker: 'Invitation Match Soirée',
    p2InviteTitle: (host, n) => `${host} a swipé ${n} titres.`,
    p2InviteSub: 'Swipe la même sélection sans voir ses réponses pour révéler vos matchs.',
    p2NamePh: 'Ton prénom (ex. Sam...)',
    p2StartBtn: 'C\'est parti',
    loadingDeck: 'Chargement des affiches...',
    errBadLink: 'Ce lien Match Soirée est invalide, corrompu ou expiré.',
    resKicker: (a, b) => `Verdict · ${a} × ${b}`,
    resTitleSome: (n) => `${n} match${n > 1 ? 's' : ''} commun${n > 1 ? 's' : ''}`,
    resTitleOne: '1 match parfait',
    resTitleNone: 'Aucun match commun',
    resSubSome: 'Utilise le tirage au sort si vous hésitez encore.',
    resSubNone: 'Voici vos coups de cœur respectifs pour négocier ou relancer.',
    wheelTitle: 'Hésitation entre vos matchs ?',
    wheelBtn: 'Tirer au sort',
    wheelSpinning: 'Tirage...',
    wheelWinnerBadge: 'CHOIX DE CE SOIR',
    superBadge: 'SUPER-MATCH',
    matchBadge: 'MATCH',
    watchSearch: 'Où regarder',
    copySummary: 'Copier le résumé',
    copiedSummary: 'Résumé copié.',
    newSession: 'Nouvelle session',
    almostTitle: 'Vos coups de cœur',
    guestDefault: 'Joueur 2',
    hostDefault: 'Joueur 1',
    backSetup: 'Retour',
    waShareText: (host, url) => `${host} t'invite à un Match Soirée sur Kuvio : ${url}`
  },
  en: {
    kicker: 'Movie Night Match · Zero Account · Local',
    title: 'Movie Night Match',
    sub: 'Swipe the same poster deck and instantly reveal every mutual match.',
    step1: '1. Tonight\'s Pack',
    modeAutoTab: 'Auto Deck',
    modeCustomTab: 'Custom List',
    modeRouletteTab: 'Solo Pick',
    customSearchPh: 'Search any anime, movie or series...',
    customSearchBtn: 'Search',
    customSearching: 'Searching...',
    customAdded: 'Added',
    customAdd: '+ Add',
    customEmpty: 'Add at least 2 titles to build your shareable list.',
    customCount: (n) => `${n} title${n > 1 ? 's' : ''} selected`,
    customClear: 'Clear all',
    customSendDirect: (n) => `Send Link (${n})`,
    customSwipeFirst: 'Swipe First',
    customDirectTitle: (n) => `Your ${n} picks are ready.`,
    customDirectSub: 'Send this link: every title they swipe Yes on becomes a match.',
    packAnime: 'Anime',
    packAnimeSub: 'Shonen, Seinen & films',
    packScreen: 'Movies & TV',
    packScreenSub: 'Cinema & hit series',
    packAll: 'Full Mix',
    packAllSub: 'Best of both worlds',
    step2: '2. Genres (optional)',
    genreAll: 'Reset',
    logicOr: 'OR',
    logicAnd: 'AND',
    step3: '3. Deck size',
    sizeCustom: 'Custom',
    step4: '4. Your name (optional)',
    namePh: 'e.g. Alex, Sam...',
    startBtn: (n) => `Start ${n} Swipes`,
    poolReady: (n, req) => (n < req ? `${n} titles found (adjusted to ${n})` : `${n} titles ready`),
    poolTooSmall: 'Fewer than 4 titles match: relax a filter or switch to OR.',
    swipeOf: (cur, tot) => `${cur} / ${tot}`,
    yesCount: (n) => `${n} Yes`,
    stampYes: 'YES',
    stampNo: 'NOPE',
    stampSuper: 'MUST WATCH',
    kbdHint: 'Drag or use ← Nope · ↑ Must Watch · → Yes · Z Undo',
    p1DoneKicker: 'Swipes locked in',
    p1DoneTitle: (n) => `You liked ${n} title${n > 1 ? 's' : ''}.`,
    p1DoneSub: 'Send this link: matches unlock when Player 2 finishes, spoiler-free.',
    copyLink: 'Copy Invite Link',
    copiedLink: 'Movie Match link copied.',
    shareWa: 'WhatsApp',
    shareNative: 'Share',
    orDivider: 'or on the same screen',
    couchBtn: 'Couch Mode: Hand to Player 2',
    restartBtn: 'New Session',
    couchKicker: 'Couch Mode · Spoiler-Free',
    couchTitle: 'Hand device to Player 2',
    couchSub: (host) => `${host}'s picks are locked and hidden. Enter your name and swipe.`,
    p2InviteKicker: 'Movie Night Match Invite',
    p2InviteTitle: (host, n) => `${host} swiped ${n} titles.`,
    p2InviteSub: 'Swipe the same stack without seeing their picks to unlock matches.',
    p2NamePh: 'Your name (e.g. Sam...)',
    p2StartBtn: 'Start Swiping',
    loadingDeck: 'Loading posters...',
    errBadLink: 'This Movie Match link is invalid, corrupted, or expired.',
    resKicker: (a, b) => `Results · ${a} × ${b}`,
    resTitleSome: (n) => `${n} mutual match${n > 1 ? 'es' : ''}`,
    resTitleOne: '1 perfect match',
    resTitleNone: 'No mutual matches',
    resSubSome: 'Spin the tie-breaker if you still cannot pick.',
    resSubNone: 'Check each other\'s favorites below or deal a new deck.',
    wheelTitle: 'Still torn between matches?',
    wheelBtn: 'Pick Randomly',
    wheelSpinning: 'Picking...',
    wheelWinnerBadge: 'TONIGHT\'S PICK',
    superBadge: 'SUPER MATCH',
    matchBadge: 'MATCH',
    watchSearch: 'Where to Watch',
    copySummary: 'Copy Summary',
    copiedSummary: 'Summary copied.',
    newSession: 'New Session',
    almostTitle: 'Top picks this round',
    guestDefault: 'Player 2',
    hostDefault: 'Player 1',
    backSetup: 'Back',
    waShareText: (host, url) => `${host} invited you to a Kuvio Movie Night Match: ${url}`
  }
};

function mt(key, ...args) {
  const lang = getLang();
  const dict = MATCH_STRINGS[lang] || MATCH_STRINGS.en;
  const val = dict[key];
  return typeof val === 'function' ? val(...args) : val ?? key;
}

function escapeHtml(str) {
  return String(str || '')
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

function prefersReducedMotion() {
  try {
    return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch {
    return false;
  }
}

async function fetchWithTimeout(url, options = {}, timeoutMs = FETCH_TIMEOUT_MS) {
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    return await fetch(url, controller ? { ...options, signal: controller.signal } : options);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function encodePayload(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let bin = '';
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodePayload(str) {
  if (typeof str !== 'string' || !str || str.length > MAX_SHARE_TOKEN_LEN) {
    throw new Error('BAD_TOKEN_LEN');
  }
  if (!/^[A-Za-z0-9_-]+$/.test(str)) {
    throw new Error('BAD_TOKEN_CHARS');
  }
  const pad = str.length % 4 ? '='.repeat(4 - (str.length % 4)) : '';
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/') + pad;
  const bin = atob(b64);
  if (bin.length > MAX_SHARE_TOKEN_LEN) throw new Error('BAD_TOKEN_DECODED');
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  const parsed = JSON.parse(new TextDecoder().decode(bytes));
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('BAD_SCHEMA');
  }
  return parsed;
}

function buildCatalogLookup() {
  const map = new Map();
  ['anime', 'screen', 'manga'].forEach((k) => {
    (DAILY_CATALOG[k] || []).forEach((it) => map.set(it.id, it));
  });
  ['anime', 'screen', 'manga'].forEach((k) => {
    (getMasterPool(k) || []).forEach((it) => {
      if (!map.has(it.id)) map.set(it.id, it);
    });
  });
  const pers = getSavedPersonalLibrary();
  (pers?.items || []).forEach((it) => {
    if (!map.has(it.id)) map.set(it.id, it);
  });
  return map;
}

async function resolveDeckByIds(ids) {
  const lookup = buildCatalogLookup();
  const missingAlIds = [];
  const missingTvIds = [];

  ids.forEach((id) => {
    if (lookup.has(id) || DYNAMIC_RESOLVE_CACHE.has(id)) return;
    if (id.startsWith('al_')) {
      const n = Number(id.slice(3));
      if (n > 0) missingAlIds.push(n);
    } else if (id.startsWith('tv_')) {
      const n = Number(id.slice(3));
      if (n > 0) missingTvIds.push(n);
    }
  });

  if (missingAlIds.length) {
    // Batch AniList requests in chunks of 50 so even 100-card decks resolve cleanly
    for (let i = 0; i < missingAlIds.length; i += 50) {
      const chunk = missingAlIds.slice(i, i + 50);
      try {
        const query = `query ($ids: [Int]) { Page(perPage: 50) { media(id_in: $ids) { id title { english romaji } seasonYear format episodes averageScore popularity genres description(asHtml: false) coverImage { extraLarge large color } studios(isMain: true) { nodes { name } } } } }`;
        const res = await fetchWithTimeout('https://graphql.anilist.co', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ query, variables: { ids: chunk } })
        });
        if (res.ok) {
          const json = await res.json();
          (json?.data?.Page?.media || []).forEach((m) => {
            const title = m.title?.english || m.title?.romaji || 'Unknown';
            const rawDesc = String(m.description || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
            const pitch = rawDesc.length > 165 ? rawDesc.slice(0, 160).replace(/\s+\S*$/, '') + '...' : rawDesc;
            DYNAMIC_RESOLVE_CACHE.set(`al_${m.id}`, {
              id: `al_${m.id}`,
              title,
              anilistId: m.id,
              year: m.seasonYear || 2020,
              format: m.format || 'TV',
              length: m.episodes || 12,
              creator: m.studios?.nodes?.[0]?.name || 'Anime Studio',
              score: Number(((m.averageScore || 75) / 10).toFixed(1)),
              members: m.popularity || 50000,
              genres: (m.genres || []).slice(0, 3),
              color: m.coverImage?.color || '#1e293b',
              coverUrl: m.coverImage?.extraLarge || m.coverImage?.large || '',
              clue: { fr: pitch, en: pitch }
            });
          });
        }
      } catch {}
    }
  }

  if (missingTvIds.length) {
    await Promise.all(
      missingTvIds.slice(0, 50).map(async (tvId) => {
        try {
          const res = await fetchWithTimeout(`https://api.tvmaze.com/shows/${tvId}`);
          if (!res.ok) return;
          const s = await res.json();
          const rawDesc = String(s.summary || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
          const pitch = rawDesc.length > 165 ? rawDesc.slice(0, 160).replace(/\s+\S*$/, '') + '...' : rawDesc;
          DYNAMIC_RESOLVE_CACHE.set(`tv_${tvId}`, {
            id: `tv_${tvId}`,
            title: s.name || 'Series',
            tvmazeId: tvId,
            year: Number((s.premiered || '2020').slice(0, 4)) || 2020,
            format: 'Series',
            length: 10,
            creator: s.network?.name || s.webChannel?.name || 'TV',
            score: Number(s.rating?.average || 7.8),
            members: 150000,
            genres: (s.genres || []).slice(0, 3),
            color: '#1e293b',
            coverUrl: s.image?.original || s.image?.medium || '',
            clue: { fr: pitch, en: pitch }
          });
        } catch {}
      })
    );
  }

  return ids
    .map((id) => lookup.get(id) || DYNAMIC_RESOLVE_CACHE.get(id))
    .filter(Boolean);
}

function getItemCover(item) {
  return item.coverUrl || getCachedCover(item) || '';
}

function getItemPitch(item) {
  const lang = getLang();
  return item.clue?.[lang] || item.clue?.en || item.clue?.fr || '';
}

function getWatchLink(item) {
  const q = encodeURIComponent(item.title);
  if (item.anilistId || ['TV', 'OVA', 'ONA'].includes(item.format)) {
    return `https://www.crunchyroll.com/search?q=${q}`;
  }
  return getLang() === 'fr'
    ? `https://www.justwatch.com/fr/recherche?q=${q}`
    : `https://www.justwatch.com/us/search?q=${q}`;
}

async function searchRemoteTitles(term) {
  const results = [];
  const seen = new Set();

  const [alRes, tvRes] = await Promise.allSettled([
    fetchWithTimeout('https://graphql.anilist.co', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        query: `query ($s: String) { Page(perPage: 8) { media(search: $s, type: ANIME, sort: POPULARITY_DESC) { id title { english romaji } seasonYear format episodes averageScore popularity genres description(asHtml: false) coverImage { extraLarge large color } studios(isMain: true) { nodes { name } } } } }`,
        variables: { s: term }
      })
    }).then((r) => (r.ok ? r.json() : null)),
    fetchWithTimeout(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(term)}`)
      .then((r) => (r.ok ? r.json() : []))
  ]);

  if (alRes.status === 'fulfilled' && alRes.value?.data?.Page?.media) {
    alRes.value.data.Page.media.forEach((m) => {
      const id = `al_${m.id}`;
      const title = m.title?.english || m.title?.romaji || 'Anime';
      const rawDesc = String(m.description || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      const pitch = rawDesc.length > 165 ? rawDesc.slice(0, 160).replace(/\s+\S*$/, '') + '...' : rawDesc;
      const item = {
        id,
        title,
        anilistId: m.id,
        year: m.seasonYear || 2020,
        format: m.format || 'TV',
        length: m.episodes || 12,
        creator: m.studios?.nodes?.[0]?.name || 'Anime',
        score: Number(((m.averageScore || 75) / 10).toFixed(1)),
        members: m.popularity || 50000,
        genres: (m.genres || []).slice(0, 3),
        color: m.coverImage?.color || '#1e293b',
        coverUrl: m.coverImage?.extraLarge || m.coverImage?.large || '',
        clue: { fr: pitch, en: pitch }
      };
      DYNAMIC_RESOLVE_CACHE.set(id, item);
      if (!seen.has(id)) {
        seen.add(id);
        results.push(item);
      }
    });
  }

  if (tvRes.status === 'fulfilled' && Array.isArray(tvRes.value)) {
    tvRes.value.slice(0, 5).forEach((entry) => {
      const s = entry?.show;
      if (!s || !s.id || !s.name) return;
      const id = `tv_${s.id}`;
      const rawDesc = String(s.summary || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      const pitch = rawDesc.length > 165 ? rawDesc.slice(0, 160).replace(/\s+\S*$/, '') + '...' : rawDesc;
      const item = {
        id,
        title: s.name,
        tvmazeId: s.id,
        year: Number((s.premiered || '2020').slice(0, 4)) || 2020,
        format: 'Series',
        length: 10,
        creator: s.network?.name || s.webChannel?.name || 'TV',
        score: Number(s.rating?.average || 7.8),
        members: 120000,
        genres: (s.genres || []).slice(0, 3),
        color: '#1e293b',
        coverUrl: s.image?.original || s.image?.medium || '',
        clue: { fr: pitch, en: pitch }
      };
      DYNAMIC_RESOLVE_CACHE.set(id, item);
      if (!seen.has(id)) {
        seen.add(id);
        results.push(item);
      }
    });
  }

  return results;
}

export function createMatchController(showToast) {
  const root = document.getElementById('route-match');

  let phase = 'setup'; // 'setup' | 'loading' | 'invite' | 'couch' | 'swiping' | 'share' | 'results' | 'error'
  let setupMode = 'auto'; // 'auto' | 'custom' | 'roulette' (UI: 2 top tabs Duo Match / Solo Pick; custom is inside Duo Match)
  let openOpt = null; // null | 'mode' | 'pack' | 'genres' | 'size' | 'name'
  const roulette = createRouletteController(showToast);
  let pack = 'all'; // 'anime' | 'screen' | 'all'
  let includedGenres = new Set();
  let excludedGenres = new Set();
  let genreMode = 'or'; // 'or' | 'and'
  let deckSize = 16;
  let hostName = '';
  let guestName = '';

  // Custom pick list state
  let customSelection = [];
  let customQuery = '';
  let customRemoteResults = [];
  let customSearching = false;
  let customDropdownOpen = false;
  let customSearchTimer = null;
  let sentDirectFromCustom = false;

  let deck = [];
  let cursor = 0;
  let activePlayer = 1; // 1 = Host, 2 = Guest
  let p1Votes = []; // array of 'no' | 'yes' | 'super'
  let p2Votes = [];
  let shareUrl = '';
  let lastParsedToken = '';

  // Wheel tie-breaker state
  let wheelSpinning = false;
  let wheelHighlightId = null;
  let wheelWinnerId = null;
  let wheelTimer = null;
  let swipeTimer = null;

  let isAnimatingSwipe = false;
  let isPointerDragging = false;

  function getFilteredPool() {
    const base = pack === 'all'
      ? [...getMasterPool('anime'), ...getMasterPool('screen')]
      : getMasterPool(pack);

    // Keep only portable items (catalog IDs, al_* or tv_*) so links always resolve 100% on any device
    const portable = base.filter((it) => {
      const id = String(it.id || '');
      return !id.startsWith('pers_') && it.title;
    });

    return portable.filter((it) => {
      const itemGenres = (it.genres || []).map((g) => String(g).toLowerCase());
      // Strict exclusion: drop if it matches ANY excluded genre
      for (const ex of excludedGenres) {
        if (itemGenres.includes(ex.toLowerCase())) return false;
      }
      // Inclusion: AND (must contain all) or OR (must contain at least one)
      if (includedGenres.size > 0) {
        const incArr = [...includedGenres];
        if (genreMode === 'and') {
          return incArr.every((inc) => itemGenres.includes(inc.toLowerCase()));
        }
        return incArr.some((inc) => itemGenres.includes(inc.toLowerCase()));
      }
      return true;
    });
  }

  function buildDeck() {
    const pool = getFilteredPool();
    const targetCount = Math.max(MIN_DECK_SIZE, Math.min(MAX_DECK_SIZE, Number(deckSize) || 16));
    const shuffled = [...pool];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    const withCover = shuffled.filter((it) => getItemCover(it) || it.anilistId || it.tvmazeId);
    const chosen = (withCover.length >= targetCount ? withCover : shuffled).slice(0, targetCount);
    return chosen;
  }

  function buildShareLink() {
    // v2 compact vote string ('0'=no, '1'=yes, '2'=super) supports unlimited deck sizes (e.g. 50-100+) with zero bitmask overflow!
    const voteStr = p1Votes.map((v) => (v === 'super' ? '2' : v === 'yes' ? '1' : '0')).join('');
    const payload = {
      v: 2,
      h: (hostName || '').trim().slice(0, 18),
      ids: deck.map((d) => d.id),
      r: voteStr
    };
    const token = encodePayload(payload);
    const base = `${window.location.origin}${window.location.pathname}`;
    return `${base}#/match?s=${token}`;
  }

  async function loadInviteFromToken(token) {
    lastParsedToken = token;
    phase = 'loading';
    render();
    try {
      const data = decodePayload(token);
      if (!Array.isArray(data.ids) || data.ids.length < 2 || data.ids.length > MAX_DECK_SIZE) {
        throw new Error('BAD_PAYLOAD');
      }
      const cleanIds = data.ids.filter((id) => typeof id === 'string' && /^[A-Za-z0-9_-]{1,28}$/.test(id));
      if (cleanIds.length < 2) throw new Error('BAD_IDS');
      if (typeof data.r === 'string' && !/^[012]{0,200}$/.test(data.r)) {
        throw new Error('BAD_VOTES');
      }
      hostName = typeof data.h === 'string' ? data.h.trim().slice(0, 18) : '';
      const resolved = await resolveDeckByIds(cleanIds);
      if (resolved.length < 2) throw new Error('EMPTY_DECK');
      deck = resolved;
      if (typeof data.r === 'string') {
        p1Votes = deck.map((_, idx) => {
          const ch = data.r[idx];
          return ch === '2' ? 'super' : ch === '1' ? 'yes' : 'no';
        });
      } else {
        // Backwards compatible with v1 bitmask links
        const sMask = Number.isInteger(data.s) ? data.s : 0;
        const yMask = Number.isInteger(data.y) ? data.y : 0;
        p1Votes = deck.map((_, idx) => {
          const isSuper = Boolean(sMask & (1 << idx));
          const isYes = Boolean(yMask & (1 << idx));
          return isSuper ? 'super' : isYes ? 'yes' : 'no';
        });
      }
      p2Votes = [];
      cursor = 0;
      activePlayer = 2;
      wheelWinnerId = null;
      wheelHighlightId = null;
      phase = 'invite';
      hydratePackCovers('anime', () => { if (root?.classList.contains('active')) render(); });
      hydratePackCovers('screen', () => { if (root?.classList.contains('active')) render(); });
      render();
    } catch {
      phase = 'error';
      render();
    }
  }

  function startHostSwiping() {
    const pool = getFilteredPool();
    if (pool.length < MIN_DECK_SIZE) {
      showToast(mt('poolTooSmall'));
      return;
    }
    deck = buildDeck();
    cursor = 0;
    activePlayer = 1;
    p1Votes = [];
    p2Votes = [];
    shareUrl = '';
    sentDirectFromCustom = false;
    wheelWinnerId = null;
    wheelHighlightId = null;
    phase = 'swiping';
    render();
    hydratePackCovers('anime', () => { if (root?.classList.contains('active') && phase === 'swiping' && !isPointerDragging && !isAnimatingSwipe) render(); });
    hydratePackCovers('screen', () => { if (root?.classList.contains('active') && phase === 'swiping' && !isPointerDragging && !isAnimatingSwipe) render(); });
  }

  function startCustomSession(directSend) {
    if (customSelection.length < 2) return;
    deck = [...customSelection];
    cursor = 0;
    activePlayer = 1;
    p2Votes = [];
    wheelWinnerId = null;
    wheelHighlightId = null;
    if (directSend) {
      // Host hand-picked these exact titles -> all count as YES for Host, share link is instant!
      p1Votes = deck.map(() => 'yes');
      sentDirectFromCustom = true;
      shareUrl = buildShareLink();
      phase = 'share';
    } else {
      p1Votes = [];
      sentDirectFromCustom = false;
      phase = 'swiping';
    }
    render();
  }

  function getCustomSearchOptions() {
    const q = customQuery.trim().toLowerCase();
    if (!q) return [];
    const localPool = [...getMasterPool('anime'), ...getMasterPool('screen')].filter(
      (it) => !String(it.id || '').startsWith('pers_') && it.title
    );
    const localHits = localPool.filter(
      (it) => it.title.toLowerCase().includes(q) || (it.aliases || []).some((a) => String(a).toLowerCase().includes(q))
    ).slice(0, 7);

    const out = [];
    const seenIds = new Set();
    const seenTitles = new Set();
    const pushItem = (it) => {
      const tKey = `${String(it.title).toLowerCase()}_${it.year || ''}`;
      if (seenIds.has(it.id) || seenTitles.has(tKey)) return;
      seenIds.add(it.id);
      seenTitles.add(tKey);
      out.push(it);
    };
    localHits.forEach(pushItem);
    customRemoteResults.forEach(pushItem);
    return out.slice(0, 12);
  }

  async function runCustomRemoteSearch(term) {
    const clean = term.trim();
    if (clean.length < 2) return;
    customSearching = true;
    render();
    try {
      const res = await searchRemoteTitles(clean);
      if (customQuery.trim() === clean) {
        customRemoteResults = res;
      }
    } finally {
      customSearching = false;
      if (root?.classList.contains('active') && phase === 'setup' && setupMode === 'custom') render();
    }
  }

  function recordVote(vote) {
    if (phase !== 'swiping' || cursor >= deck.length) return;
    if (activePlayer === 1) p1Votes[cursor] = vote;
    else p2Votes[cursor] = vote;

    cursor += 1;
    if (cursor >= deck.length) {
      if (activePlayer === 1) {
        shareUrl = buildShareLink();
        phase = 'share';
      } else {
        phase = 'results';
      }
    }
    render();
  }

  function triggerSwipe(vote) {
    if (isAnimatingSwipe || phase !== 'swiping' || cursor >= deck.length) return;
    const card = root?.querySelector('.swipe-card.depth-0');
    if (!card || prefersReducedMotion()) {
      recordVote(vote);
      return;
    }
    isAnimatingSwipe = true;
    const stamp = card.querySelector(`.swipe-stamp.${vote}`);
    if (stamp) stamp.style.opacity = '1';
    card.classList.add(vote === 'yes' ? 'fly-right' : vote === 'no' ? 'fly-left' : 'fly-up');
    clearTimeout(swipeTimer);
    swipeTimer = setTimeout(() => {
      swipeTimer = null;
      isAnimatingSwipe = false;
      recordVote(vote);
    }, 240);
  }

  function undoSwipe() {
    if (isAnimatingSwipe || phase !== 'swiping' || cursor <= 0) return;
    cursor -= 1;
    if (activePlayer === 1) p1Votes.pop();
    else p2Votes.pop();
    render();
  }

  function computeMatches() {
    const matches = [];
    const p1Favs = [];
    const p2Favs = [];
    deck.forEach((item, idx) => {
      const v1 = p1Votes[idx] || 'no';
      const v2 = p2Votes[idx] || 'no';
      const y1 = v1 === 'yes' || v1 === 'super';
      const y2 = v2 === 'yes' || v2 === 'super';
      if (y1 && y2) {
        const superCount = (v1 === 'super' ? 1 : 0) + (v2 === 'super' ? 1 : 0);
        matches.push({ item, superCount, v1, v2 });
      } else {
        if (v1 === 'super') p1Favs.push(item);
        if (v2 === 'super') p2Favs.push(item);
      }
    });
    matches.sort((a, b) => b.superCount - a.superCount || (b.item.score || 0) - (a.item.score || 0));
    return { matches, p1Favs, p2Favs };
  }

  function spinWheel() {
    const { matches } = computeMatches();
    if (wheelSpinning || matches.length < 2) return;
    const winner = matches[Math.floor(Math.random() * matches.length)].item;
    if (prefersReducedMotion()) {
      wheelHighlightId = null;
      wheelWinnerId = winner.id;
      render();
      showToast(winner.title);
      return;
    }
    wheelSpinning = true;
    wheelWinnerId = null;
    const totalTicks = 14 + Math.floor(Math.random() * 6);
    let tick = 0;

    const step = () => {
      if (!root?.classList.contains('active') || phase !== 'results') {
        wheelSpinning = false;
        wheelTimer = null;
        return;
      }
      if (tick < totalTicks) {
        wheelHighlightId = matches[tick % matches.length].item.id;
        tick += 1;
        render();
        const delay = 65 + Math.round(Math.pow(tick / totalTicks, 2.2) * 260);
        wheelTimer = setTimeout(step, delay);
      } else {
        wheelTimer = null;
        wheelSpinning = false;
        wheelHighlightId = null;
        wheelWinnerId = winner.id;
        render();
        showToast(winner.title);
      }
    };
    step();
  }

  function attachPointerDrag() {
    const card = root?.querySelector('.swipe-card.depth-0');
    if (!card) return;

    let startX = 0;
    let startY = 0;
    let dx = 0;
    let dy = 0;
    let dragging = false;

    const yesStamp = card.querySelector('.swipe-stamp.yes');
    const noStamp = card.querySelector('.swipe-stamp.no');
    const superStamp = card.querySelector('.swipe-stamp.super');

    card.addEventListener('pointerdown', (e) => {
      if (isAnimatingSwipe || e.button > 0) return;
      dragging = true;
      isPointerDragging = true;
      startX = e.clientX;
      startY = e.clientY;
      dx = 0;
      dy = 0;
      card.classList.add('dragging');
      try { card.setPointerCapture(e.pointerId); } catch {}
    });

    card.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      dx = e.clientX - startX;
      dy = e.clientY - startY;
      const rot = dx * 0.065;
      card.style.transform = `translate3d(${dx}px, ${dy * 0.45}px, 0) rotate(${rot}deg)`;

      if (yesStamp) yesStamp.style.opacity = dx > 18 ? String(Math.min(1, (dx - 18) / 85)) : '0';
      if (noStamp) noStamp.style.opacity = dx < -18 ? String(Math.min(1, (-dx - 18) / 85)) : '0';
      if (superStamp) superStamp.style.opacity = dy < -28 && Math.abs(dx) < 85 ? String(Math.min(1, (-dy - 28) / 80)) : '0';
    });

    const finishDrag = () => {
      if (!dragging) return;
      dragging = false;
      isPointerDragging = false;
      card.classList.remove('dragging');
      if (dx > 92) {
        triggerSwipe('yes');
      } else if (dx < -92) {
        triggerSwipe('no');
      } else if (dy < -95 && Math.abs(dx) < 90) {
        triggerSwipe('super');
      } else {
        card.style.transform = '';
        if (yesStamp) yesStamp.style.opacity = '0';
        if (noStamp) noStamp.style.opacity = '0';
        if (superStamp) superStamp.style.opacity = '0';
      }
    };

    card.addEventListener('pointerup', finishDrag);
    card.addEventListener('pointercancel', finishDrag);
  }

  function renderSetup() {
    const avail = getFilteredPool().length;
    const clampedDeck = Math.max(MIN_DECK_SIZE, Math.min(MAX_DECK_SIZE, Number(deckSize) || 16));
    const effectiveCount = Math.min(avail, clampedDeck);
    const hasAnyGenre = includedGenres.size > 0 || excludedGenres.size > 0;
    const genreActiveCount = includedGenres.size + excludedGenres.size;
    const isCustomSize = !DECK_PRESETS.includes(clampedDeck);
    const pickedIds = new Set(customSelection.map((x) => x.id));
    const customOpts = setupMode === 'custom' ? getCustomSearchOptions() : [];
    const fr = getLang() === 'fr';
    const isRoulette = setupMode === 'roulette';
    const packLabel = pack === 'anime' ? mt('packAnime') : pack === 'screen' ? mt('packScreen') : mt('packAll');
    const modeLabel = setupMode === 'custom'
      ? (fr ? `Mes titres (${customSelection.length})` : `My Picks (${customSelection.length})`)
      : (fr ? 'Auto' : 'Auto');
    const genreSummary = hasAnyGenre
      ? (fr ? `${genreActiveCount} actif${genreActiveCount > 1 ? 's' : ''}` : `${genreActiveCount} active`)
      : (fr ? 'Tous' : 'All');
    const sizeSummary = fr ? `${clampedDeck} titres` : `${clampedDeck} titles`;
    const nameSummary = hostName.trim() || (fr ? 'Optionnel' : 'Optional');
    const togglePill = (key, label, val, isCustom = false) => `
      <button type="button" class="opt-pill ${openOpt === key ? 'open' : ''} ${isCustom ? 'is-custom' : ''}" data-m-opt="${key}" aria-expanded="${openOpt === key}">
        <span class="opt-pill-label">${label}</span>
        <span class="opt-pill-val">${escapeHtml(val)}</span>
        ${icon('chevronDown', { size: 13, cls: 'opt-pill-chev' })}
      </button>`;

    const duoPanelHtml = () => {
      if (openOpt === 'mode') {
        return `
          <div class="opt-panel">
            <div class="match-pack-grid" style="grid-template-columns:repeat(2,minmax(0,1fr));">
              <button type="button" class="match-pack-card ${setupMode === 'auto' ? 'active' : ''}" data-m-setup-mode="auto">
                <span class="match-pack-icon">${icon('shuffle', { size: 20 })}</span>
                <div class="match-pack-title">${fr ? 'Sélection auto' : 'Auto selection'}</div>
                <div class="match-pack-sub">${fr ? 'Généré depuis le catalogue selon tes filtres' : 'Built from the catalog with your filters'}</div>
              </button>
              <button type="button" class="match-pack-card ${setupMode === 'custom' ? 'active' : ''}" data-m-setup-mode="custom">
                <span class="match-pack-icon">${icon('list', { size: 20 })}</span>
                <div class="match-pack-title">${fr ? 'Mes titres' : 'My Picks'}</div>
                <div class="match-pack-sub">${fr ? 'Choisis toi-même les œuvres à faire swiper' : 'Pick the exact titles to swipe together'}</div>
              </button>
            </div>
          </div>`;
      }
      if (openOpt === 'pack' && setupMode === 'auto') {
        return `
          <div class="opt-panel">
            <div class="match-pack-grid">
              <button type="button" class="match-pack-card ${pack === 'anime' ? 'active' : ''}" data-m-pack="anime">
                <span class="match-pack-icon">${icon('tv', { size: 20 })}</span>
                <div class="match-pack-title">${mt('packAnime')}</div>
                <div class="match-pack-sub">${mt('packAnimeSub')}</div>
              </button>
              <button type="button" class="match-pack-card ${pack === 'screen' ? 'active' : ''}" data-m-pack="screen">
                <span class="match-pack-icon">${icon('film', { size: 20 })}</span>
                <div class="match-pack-title">${mt('packScreen')}</div>
                <div class="match-pack-sub">${mt('packScreenSub')}</div>
              </button>
              <button type="button" class="match-pack-card ${pack === 'all' ? 'active' : ''}" data-m-pack="all">
                <span class="match-pack-icon">${icon('layers', { size: 20 })}</span>
                <div class="match-pack-title">${mt('packAll')}</div>
                <div class="match-pack-sub">${mt('packAllSub')}</div>
              </button>
            </div>
          </div>`;
      }
      if (openOpt === 'genres' && setupMode === 'auto') {
        return `
          <div class="opt-panel">
            <div class="match-step-label" style="margin-bottom:10px;">
              <span>${fr ? 'Filtrer par genres' : 'Filter by genres'}</span>
              <div class="match-logic-row">
                <div class="match-logic-toggle" role="group" aria-label="Genre match logic">
                  <button type="button" class="match-logic-btn ${genreMode === 'or' ? 'active' : ''}" data-m-logic="or">${mt('logicOr')}</button>
                  <button type="button" class="match-logic-btn ${genreMode === 'and' ? 'active' : ''}" data-m-logic="and">${mt('logicAnd')}</button>
                </div>
                ${hasAnyGenre ? `<button type="button" class="btn btn-ghost btn-sm match-mini-btn" data-m-genre="RESET">${mt('genreAll')}</button>` : ''}
              </div>
            </div>
            <div class="match-chips-row compact">
              ${GENRE_FILTERS.map((g) => {
                const isInc = includedGenres.has(g);
                const isExc = excludedGenres.has(g);
                const cls = isInc ? 'included' : isExc ? 'excluded' : '';
                const stateIcon = isInc ? icon('check', { size: 11 }) : isExc ? icon('x', { size: 11 }) : '';
                return `<button type="button" class="match-chip compact ${cls}" data-m-genre="${g}">${stateIcon}<span>${g}</span></button>`;
              }).join('')}
            </div>
          </div>`;
      }
      if (openOpt === 'size' && setupMode === 'auto') {
        return `
          <div class="opt-panel">
            <div class="match-size-pills">
              ${DECK_PRESETS.map((sz) => `<button type="button" class="match-size-btn tabular-nums ${clampedDeck === sz ? 'active' : ''}" data-m-size="${sz}">${sz}</button>`).join('')}
              <label class="match-size-custom-wrap ${isCustomSize ? 'active' : ''}">
                <span>${mt('sizeCustom')}</span>
                <input type="number" id="match-size-input" class="match-size-custom-input tabular-nums" min="${MIN_DECK_SIZE}" max="${MAX_DECK_SIZE}" value="${clampedDeck}" />
              </label>
            </div>
          </div>`;
      }
      if (openOpt === 'name') {
        return `
          <div class="opt-panel" style="max-width:380px;">
            <input type="text" id="match-host-input" class="match-input" maxlength="18" value="${escapeHtml(hostName)}" placeholder="${mt('namePh')}" />
          </div>`;
      }
      return '';
    };

    return `
      <div class="match-setup-shell">
        <div class="match-mode-switch" role="tablist" style="grid-template-columns:repeat(2,1fr);">
          <button type="button" class="match-mode-tab ${!isRoulette ? 'active' : ''}" role="tab" aria-selected="${!isRoulette}" data-m-setup-mode="auto">${icon('heart', { size: 15 })}<span>${fr ? 'Match à Deux' : 'Duo Match'}</span></button>
          <button type="button" class="match-mode-tab ${isRoulette ? 'active' : ''}" role="tab" aria-selected="${isRoulette}" data-m-setup-mode="roulette">${icon('target', { size: 15 })}<span>${mt('modeRouletteTab')}</span></button>
        </div>

        ${
          !isRoulette
            ? `
          <div class="opt-bar">
            ${togglePill('mode', fr ? 'Sélection' : 'Source', modeLabel, setupMode === 'custom')}
            ${setupMode === 'auto' ? `
              ${togglePill('pack', 'Pack', packLabel, pack !== 'all')}
              ${togglePill('genres', 'Genres', genreSummary, hasAnyGenre)}
              ${togglePill('size', 'Deck', sizeSummary, clampedDeck !== 16)}
            ` : ''}
            ${togglePill('name', fr ? 'Pseudo' : 'Name', nameSummary, Boolean(hostName.trim()))}
          </div>
          ${duoPanelHtml()}
        `
            : ''
        }

        ${
          setupMode === 'auto'
            ? `
          <div class="match-setup-footer">
            <span class="tabular-nums" style="font-size:0.84rem;color:${avail < MIN_DECK_SIZE ? '#fca5a5' : 'var(--text-secondary)'};">
              ${avail < MIN_DECK_SIZE ? mt('poolTooSmall') : mt('poolReady', avail, clampedDeck)}
            </span>
            <button type="button" class="btn btn-amber-solid btn-lg" data-m-start ${avail < MIN_DECK_SIZE ? 'disabled' : ''}><span>${mt('startBtn', effectiveCount)}</span>${icon('arrowRight', { size: 15 })}</button>
          </div>
        `
            : setupMode === 'roulette'
              ? '<div id="match-roulette-host"></div>'
              : `
          <div class="match-custom-search-wrap">
            <form class="match-custom-search-bar" id="match-custom-search-form">
              ${icon('search', { size: 16 })}
              <input type="text" id="match-custom-search" class="match-custom-search-input" autocomplete="off" value="${escapeHtml(customQuery)}" placeholder="${mt('customSearchPh')}" />
              <button type="submit" class="btn btn-amber btn-sm" ${customSearching ? 'disabled' : ''}>${customSearching ? mt('customSearching') : mt('customSearchBtn')}</button>
            </form>

            <div class="match-custom-dropdown ${customDropdownOpen && (customOpts.length > 0 || customSearching) ? 'open' : ''}">
              ${customOpts.map((it) => {
                const cover = safeUrl(getItemCover(it));
                const already = pickedIds.has(it.id);
                return `
                  <button type="button" class="match-custom-opt" data-m-add-id="${escapeHtml(it.id)}" ${already ? 'disabled' : ''}>
                    <div class="match-custom-opt-left">
                      <div class="match-custom-thumb">${cover ? `<img src="${escapeHtml(cover)}" alt="" />` : escapeHtml(it.title.slice(0, 2).toUpperCase())}</div>
                      <div style="min-width:0;">
                        <div class="match-picked-title">${escapeHtml(it.title)}</div>
                        <div class="match-picked-meta tabular-nums">${it.year || ''} · ${escapeHtml(it.format || 'TV')} · <span class="inline-ico-text">${icon('star', { size: 11 })} ${Number(it.score || 8).toFixed(1)}</span></div>
                      </div>
                    </div>
                    <span class="badge ${already ? 'badge-green' : 'badge-amber'}">${already ? `${icon('check', { size: 11 })} ${mt('customAdded')}` : mt('customAdd')}</span>
                  </button>
                `;
              }).join('')}
              ${customSearching && !customOpts.length ? `<div style="padding:12px;text-align:center;font-size:0.84rem;color:var(--text-muted);">${mt('customSearching')}</div>` : ''}
            </div>
          </div>

          <div class="match-step-label">
            <span class="tabular-nums">${mt('customCount', customSelection.length)}</span>
            ${customSelection.length ? `<button type="button" class="btn btn-ghost btn-sm match-mini-btn" data-m-custom-clear>${mt('customClear')}</button>` : ''}
          </div>

          ${
            customSelection.length
              ? `<div class="match-picked-grid">
                  ${customSelection.map((it) => {
                    const cover = safeUrl(getItemCover(it));
                    return `
                      <div class="match-picked-card">
                        <div class="match-custom-thumb">${cover ? `<img src="${escapeHtml(cover)}" alt="" />` : escapeHtml(it.title.slice(0, 2).toUpperCase())}</div>
                        <div class="match-picked-info">
                          <div class="match-picked-title">${escapeHtml(it.title)}</div>
                          <div class="match-picked-meta tabular-nums">${it.year || ''} · ${escapeHtml(it.format || 'TV')}</div>
                        </div>
                        <button type="button" class="match-picked-rm" data-m-rm-id="${escapeHtml(it.id)}" aria-label="Remove">${icon('x', { size: 13 })}</button>
                      </div>
                    `;
                  }).join('')}
                </div>`
              : `<div class="match-picked-empty">${mt('customEmpty')}</div>`
          }

          <div class="match-setup-footer">
            <button type="button" class="btn btn-surface" data-m-custom-swipe ${customSelection.length < 2 ? 'disabled' : ''}>${mt('customSwipeFirst')}</button>
            <button type="button" class="btn btn-amber-solid btn-lg" data-m-custom-send ${customSelection.length < 2 ? 'disabled' : ''}><span>${mt('customSendDirect', customSelection.length)}</span>${icon('arrowRight', { size: 15 })}</button>
          </div>
        `
        }
      </div>
    `;
  }

  function renderSwiping() {
    const pct = Math.round((cursor / Math.max(1, deck.length)) * 100);
    const votes = activePlayer === 1 ? p1Votes : p2Votes;
    const yesTotal = votes.filter((v) => v === 'yes' || v === 'super').length;
    const who = activePlayer === 1 ? (hostName || mt('hostDefault')) : (guestName || mt('guestDefault'));
    const visible = deck.slice(cursor, cursor + 3);

    return `
      <div class="match-arena">
        <div style="width:100%;display:flex;justify-content:flex-start;margin-bottom:10px;">
          <button type="button" class="btn btn-ghost btn-sm match-mini-btn" data-m-reset>${icon('arrowLeft', { size: 13 })}<span>${mt('backSetup')}</span></button>
        </div>
        <div class="match-progress-bar-wrap">
          <div class="match-progress-meta">
            <span>${escapeHtml(who)} · <strong class="tabular-nums">${mt('swipeOf', Math.min(cursor + 1, deck.length), deck.length)}</strong></span>
            <span class="inline-ico-text tabular-nums">${icon('heart', { size: 13 })} <strong>${mt('yesCount', yesTotal)}</strong></span>
          </div>
          <div class="match-progress-track">
            <div class="match-progress-fill" style="width:${pct}%"></div>
          </div>
        </div>

        <div class="swipe-stack">
          ${visible
            .slice()
            .reverse()
            .map((item, revIdx) => {
              const depth = visible.length - 1 - revIdx;
              const cover = safeUrl(getItemCover(item));
              const pitch = getItemPitch(item);
              const safeBg = cover ? `background-image:url('${encodeURI(cover).replace(/'/g, '%27')}')` : `background:${safeColor(item.color)}`;
              return `
                <article class="swipe-card depth-${depth}" ${depth === 0 ? 'data-swipe-active="true"' : ''}>
                  <div class="swipe-card-bg" style="${safeBg}">
                    ${!cover ? `<div class="swipe-card-fallback">${escapeHtml(item.title.slice(0, 2).toUpperCase())}</div>` : ''}
                  </div>
                  <div class="swipe-card-scrim"></div>
                  ${depth === 0 ? `
                    <span class="swipe-stamp yes">${mt('stampYes')}</span>
                    <span class="swipe-stamp no">${mt('stampNo')}</span>
                    <span class="swipe-stamp super">${mt('stampSuper')}</span>
                  ` : ''}
                  <div class="swipe-top-badges">
                    <span class="swipe-pill tabular-nums">${escapeHtml(item.format || 'TV')} · ${item.year || ''}</span>
                    <span class="swipe-pill score inline-ico-text tabular-nums">${icon('star', { size: 12 })} ${Number(item.score || 8).toFixed(1)}</span>
                  </div>
                  <div class="swipe-card-body">
                    <h2 class="swipe-card-title">${escapeHtml(item.title)}</h2>
                    <div class="swipe-card-meta tabular-nums">${escapeHtml(item.creator || '')}${item.length ? ` · ${item.length} ${item.format === 'Movie' ? 'min' : 'ép.'}` : ''}</div>
                    <div class="swipe-genres">
                      ${(item.genres || []).slice(0, 3).map((g) => `<span class="swipe-genre-tag">${escapeHtml(g)}</span>`).join('')}
                    </div>
                    ${pitch ? `<p class="swipe-pitch">${escapeHtml(pitch)}</p>` : ''}
                  </div>
                </article>
              `;
            })
            .join('')}
        </div>

        <div class="swipe-controls">
          <button type="button" class="swipe-btn undo" data-m-undo ${cursor === 0 ? 'disabled' : ''} title="Undo (Z)" aria-label="Undo">${icon('refresh', { size: 17 })}</button>
          <button type="button" class="swipe-btn no" data-m-vote="no" title="Nope (←)" aria-label="Nope">${icon('x', { size: 22 })}</button>
          <button type="button" class="swipe-btn super" data-m-vote="super" title="Must Watch (↑)" aria-label="Must Watch">${icon('star', { size: 20 })}</button>
          <button type="button" class="swipe-btn yes" data-m-vote="yes" title="Yes (→)" aria-label="Yes">${icon('heart', { size: 22 })}</button>
        </div>

        <p class="swipe-kbd-hint">${mt('kbdHint')}</p>
      </div>
    `;
  }

  function renderShareScreen() {
    const likedCount = p1Votes.filter((v) => v === 'yes' || v === 'super').length;
    const host = hostName || mt('hostDefault');
    const waUrl = `https://wa.me/?text=${encodeURIComponent(mt('waShareText', host, shareUrl))}`;

    return `
      <div class="match-center-card">
        <span class="kicker"><span class="kicker-dot"></span>${mt('p1DoneKicker')}</span>
        <h2>${sentDirectFromCustom ? mt('customDirectTitle', deck.length) : mt('p1DoneTitle', likedCount)}</h2>
        <p>${sentDirectFromCustom ? mt('customDirectSub') : mt('p1DoneSub')}</p>

        <div class="match-link-box">
          <span class="match-link-text">${escapeHtml(shareUrl)}</span>
          <button type="button" class="btn btn-amber-solid btn-sm" data-m-copy-link>${mt('copyLink')}</button>
        </div>

        <div class="match-share-actions">
          <a href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-surface btn-sm">${icon('link', { size: 14 })}<span>${mt('shareWa')}</span></a>
          ${navigator.share ? `<button type="button" class="btn btn-surface btn-sm" data-m-native-share>${mt('shareNative')}</button>` : ''}
        </div>

        <div class="match-divider">${mt('orDivider')}</div>

        <div style="display:flex;flex-direction:column;gap:10px;align-items:center;">
          <button type="button" class="btn btn-amber btn-lg" data-m-couch style="width:100%;">${icon('users', { size: 15 })}<span>${mt('couchBtn')}</span></button>
          <button type="button" class="btn btn-ghost btn-sm" data-m-reset>${mt('restartBtn')}</button>
        </div>
      </div>
    `;
  }

  function renderCouchOrInvite(isCouch) {
    const host = hostName || mt('hostDefault');
    return `
      <div class="match-center-card">
        <span class="kicker"><span class="kicker-dot"></span>${isCouch ? mt('couchKicker') : mt('p2InviteKicker')}</span>
        <h2>${isCouch ? mt('couchTitle') : mt('p2InviteTitle', escapeHtml(host), deck.length)}</h2>
        <p>${isCouch ? mt('couchSub', escapeHtml(host)) : mt('p2InviteSub')}</p>

        <div style="margin:22px auto 0;max-width:340px;">
          <input type="text" id="match-guest-input" class="match-input" maxlength="18" value="${escapeHtml(guestName)}" placeholder="${mt('p2NamePh')}" style="text-align:center;" />
        </div>

        <div style="margin-top:18px;display:flex;flex-wrap:wrap;justify-content:center;gap:10px;">
          <button type="button" class="btn btn-amber-solid btn-lg" data-m-start-p2><span>${mt('p2StartBtn')}</span>${icon('arrowRight', { size: 15 })}</button>
          <button type="button" class="btn btn-ghost btn-sm" data-m-reset>${mt('restartBtn')}</button>
        </div>
      </div>
    `;
  }

  function renderResults() {
    const { matches, p1Favs, p2Favs } = computeMatches();
    const hName = hostName || mt('hostDefault');
    const gName = guestName || mt('guestDefault');
    const winnerObj = wheelWinnerId ? matches.find((m) => m.item.id === wheelWinnerId)?.item : null;

    return `
      <div class="match-results-head">
        <span class="kicker"><span class="kicker-dot"></span>${mt('resKicker', escapeHtml(hName), escapeHtml(gName))}</span>
        <h2>${matches.length === 0 ? mt('resTitleNone') : matches.length === 1 ? mt('resTitleOne') : mt('resTitleSome', matches.length)}</h2>
        <p>${matches.length > 0 ? mt('resSubSome') : mt('resSubNone')}</p>

        <div style="margin-top:18px;display:flex;flex-wrap:wrap;justify-content:center;gap:10px;">
          <button type="button" class="btn btn-amber-solid btn-sm" data-m-copy-summary>${mt('copySummary')}</button>
          <button type="button" class="btn btn-surface btn-sm" data-m-reset>${mt('newSession')}</button>
        </div>
      </div>

      ${matches.length >= 2 ? `
        <div class="match-wheel-banner">
          <div>
            <div class="inline-ico-text" style="font-size:0.75rem;text-transform:uppercase;letter-spacing:0.08em;color:var(--amber-300);font-weight:700;">
              ${winnerObj ? `${icon('trophy', { size: 13 })} ${mt('wheelWinnerBadge')}` : mt('wheelTitle')}
            </div>
            <div style="font-family:var(--font-display);font-size:1.3rem;font-weight:800;margin-top:4px;">
              ${winnerObj ? escapeHtml(winnerObj.title) : `${matches.length} ${getLang() === 'fr' ? 'titres en lice' : 'titles tied'}`}
            </div>
          </div>
          <button type="button" class="btn btn-amber-solid" data-m-wheel ${wheelSpinning ? 'disabled' : ''}>
            ${icon('shuffle', { size: 15 })}<span>${wheelSpinning ? mt('wheelSpinning') : mt('wheelBtn')}</span>
          </button>
        </div>
      ` : ''}

      ${matches.length > 0 ? `
        <div class="match-results-grid">
          ${matches.map(({ item, superCount }) => {
            const cover = safeUrl(getItemCover(item));
            const isWin = wheelWinnerId === item.id;
            const isHi = wheelHighlightId === item.id;
            const badgeHtml = isWin
              ? `${icon('trophy', { size: 12 })} ${mt('wheelWinnerBadge')}`
              : superCount > 0
                ? `${icon('star', { size: 12 })} ${mt('superBadge')}`
                : `${icon('check', { size: 12 })} ${mt('matchBadge')}`;
            return `
              <article class="match-result-card ${superCount > 0 ? 'super-match' : ''} ${isHi ? 'wheel-highlight' : ''} ${isWin ? 'wheel-winner' : ''}">
                <div class="match-result-poster" style="background:${safeColor(item.color)}">
                  ${cover ? `<img src="${escapeHtml(cover)}" alt="" loading="lazy" />` : escapeHtml(item.title.slice(0, 2).toUpperCase())}
                </div>
                <div class="match-result-info">
                  <div>
                    <span class="badge inline-ico-text ${isWin ? 'badge-green' : superCount > 0 ? 'badge-amber' : ''}" style="margin-bottom:6px;">
                      ${badgeHtml}
                    </span>
                    <div class="match-result-title">${escapeHtml(item.title)}</div>
                    <div class="match-result-meta tabular-nums">${item.year} · ${escapeHtml(item.format)} · <span class="inline-ico-text">${icon('star', { size: 11 })} ${Number(item.score || 8).toFixed(1)}</span></div>
                    <div class="match-result-meta" style="margin-top:4px;">${(item.genres || []).slice(0, 3).map((g) => escapeHtml(g)).join(' · ')}</div>
                  </div>
                  <div class="match-result-actions">
                    <a href="${escapeHtml(getWatchLink(item))}" target="_blank" rel="noopener noreferrer" class="btn btn-surface btn-sm">${mt('watchSearch')}</a>
                    ${isExtensionConnected() ? `<button type="button" class="btn btn-surface btn-sm" data-m-add-ext="${escapeHtml(item.id)}">+ Kuvio</button>` : ''}
                  </div>
                </div>
              </article>
            `;
          }).join('')}
        </div>
      ` : (p1Favs.length || p2Favs.length ? `
        <div style="margin-top:24px;">
          <h3 style="text-align:center;font-family:var(--font-display);font-size:1.2rem;margin-bottom:16px;">${mt('almostTitle')}</h3>
          <div class="match-results-grid">
            ${[...p1Favs.map((i) => ({ item: i, by: hName })), ...p2Favs.map((i) => ({ item: i, by: gName }))].map(({ item, by }) => {
              const cover = safeUrl(getItemCover(item));
              return `
                <article class="match-result-card">
                  <div class="match-result-poster" style="background:${safeColor(item.color)}">
                    ${cover ? `<img src="${escapeHtml(cover)}" alt="" loading="lazy" />` : escapeHtml(item.title.slice(0, 2).toUpperCase())}
                  </div>
                  <div class="match-result-info">
                    <div>
                      <span class="badge badge-amber inline-ico-text" style="margin-bottom:6px;">${icon('star', { size: 11 })} ${escapeHtml(by)}</span>
                      <div class="match-result-title">${escapeHtml(item.title)}</div>
                      <div class="match-result-meta tabular-nums">${item.year} · <span class="inline-ico-text">${icon('star', { size: 11 })} ${Number(item.score || 8).toFixed(1)}</span></div>
                    </div>
                    <div class="match-result-actions">
                      <a href="${escapeHtml(getWatchLink(item))}" target="_blank" rel="noopener noreferrer" class="btn btn-surface btn-sm">${mt('watchSearch')}</a>
                    </div>
                  </div>
                </article>
              `;
            }).join('')}
          </div>
        </div>
      ` : '')}
    `;
  }

  function render() {
    if (!root) return;
    const activeId = document.activeElement?.id;
    const wasSearchFocused = activeId === 'match-custom-search';
    const selStart = wasSearchFocused ? document.activeElement.selectionStart : null;
    const selEnd = wasSearchFocused ? document.activeElement.selectionEnd : null;

    let bodyHtml = '';
    if (phase === 'loading') {
      bodyHtml = `<div class="match-center-card"><p class="inline-ico-text" style="justify-content:center;color:var(--amber-300);font-weight:700;">${icon('clock', { size: 15 })} ${mt('loadingDeck')}</p></div>`;
    } else if (phase === 'error') {
      bodyHtml = `<div class="match-center-card"><p style="color:#fca5a5;">${mt('errBadLink')}</p><button type="button" class="btn btn-amber-solid" style="margin-top:18px;" data-m-reset>${mt('restartBtn')}</button></div>`;
    } else if (phase === 'setup') {
      bodyHtml = renderSetup();
    } else if (phase === 'swiping') {
      bodyHtml = renderSwiping();
    } else if (phase === 'share') {
      bodyHtml = renderShareScreen();
    } else if (phase === 'couch') {
      bodyHtml = renderCouchOrInvite(true);
    } else if (phase === 'invite') {
      bodyHtml = renderCouchOrInvite(false);
    } else if (phase === 'results') {
      bodyHtml = renderResults();
    }

    root.innerHTML = `
      <section class="match-page">
        <div class="container">
          <div class="match-header">
            <div>
              <span class="kicker"><span class="kicker-dot"></span>${mt('kicker')}</span>
              <h1>${mt('title')}</h1>
              <p>${mt('sub')}</p>
            </div>
          </div>
          ${bodyHtml}
        </div>
      </section>
    `;

    const rlHost = root.querySelector('#match-roulette-host');
    if (rlHost && phase === 'setup' && setupMode === 'roulette') {
      roulette.mount(rlHost);
    }

    const hIn = root.querySelector('#match-host-input');
    if (hIn) hIn.addEventListener('input', (e) => { hostName = e.target.value; });

    const szIn = root.querySelector('#match-size-input');
    if (szIn) {
      szIn.addEventListener('input', (e) => {
        const raw = Number(e.target.value);
        if (Number.isFinite(raw) && raw >= 1) {
          deckSize = Math.max(MIN_DECK_SIZE, Math.min(MAX_DECK_SIZE, Math.round(raw)));
          const startBtn = root.querySelector('[data-m-start]');
          const avail = getFilteredPool().length;
          if (startBtn && avail >= MIN_DECK_SIZE) {
            startBtn.textContent = mt('startBtn', Math.min(avail, deckSize));
          }
          root.querySelectorAll('[data-m-size]').forEach((b) => {
            b.classList.toggle('active', Number(b.getAttribute('data-m-size')) === deckSize);
          });
          szIn.closest('.match-size-custom-wrap')?.classList.toggle('active', !DECK_PRESETS.includes(deckSize));
        }
      });
      szIn.addEventListener('blur', () => {
        const clamped = Math.max(MIN_DECK_SIZE, Math.min(MAX_DECK_SIZE, Number(szIn.value) || 16));
        deckSize = clamped;
        render();
      });
    }

    const cSearch = root.querySelector('#match-custom-search');
    if (cSearch) {
      if (wasSearchFocused) {
        cSearch.focus();
        if (selStart !== null && selEnd !== null) {
          try { cSearch.setSelectionRange(selStart, selEnd); } catch {}
        }
      }
      cSearch.addEventListener('input', (e) => {
        customQuery = e.target.value;
        customDropdownOpen = customQuery.trim().length > 0;
        clearTimeout(customSearchTimer);
        if (customQuery.trim().length >= 2) {
          customSearchTimer = setTimeout(() => runCustomRemoteSearch(customQuery), 340);
        } else {
          customRemoteResults = [];
        }
        render();
      });
    }

    const cForm = root.querySelector('#match-custom-search-form');
    if (cForm) {
      cForm.addEventListener('submit', (e) => {
        e.preventDefault();
        clearTimeout(customSearchTimer);
        if (customQuery.trim().length >= 2) {
          customDropdownOpen = true;
          runCustomRemoteSearch(customQuery);
        }
      });
    }

    const gIn = root.querySelector('#match-guest-input');
    if (gIn) gIn.addEventListener('input', (e) => { guestName = e.target.value; });

    if (phase === 'swiping') attachPointerDrag();
  }

  // Global keyboard shortcuts when Match Soirée swiping is active
  document.addEventListener('keydown', (e) => {
    if (!root?.classList.contains('active') || phase !== 'swiping') return;
    if (document.activeElement && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); triggerSwipe('no'); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); triggerSwipe('yes'); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); triggerSwipe('super'); }
    else if (e.key === 'z' || e.key === 'Z' || e.key === 'Backspace') { e.preventDefault(); undoSwipe(); }
  });

  document.addEventListener('click', (e) => {
    if (!customDropdownOpen) return;
    if (!root?.classList.contains('active') || !e.target.closest('.match-custom-search-wrap')) {
      customDropdownOpen = false;
      root?.querySelector('.match-custom-dropdown')?.classList.remove('open');
    }
  });

  if (root) {
    root.addEventListener('click', (e) => {
      const optBtn = e.target.closest('[data-m-opt]');
      if (optBtn) {
        const key = optBtn.getAttribute('data-m-opt');
        openOpt = openOpt === key ? null : key;
        render();
        return;
      }

      const setupModeBtn = e.target.closest('[data-m-setup-mode]');
      if (setupModeBtn) {
        const val = setupModeBtn.getAttribute('data-m-setup-mode');
        setupMode = val === 'custom' ? 'custom' : val === 'roulette' ? 'roulette' : 'auto';
        openOpt = null;
        customDropdownOpen = false;
        render();
        return;
      }

      const addBtn = e.target.closest('[data-m-add-id]');
      if (addBtn) {
        const id = addBtn.getAttribute('data-m-add-id');
        if (customSelection.length < MAX_DECK_SIZE && !customSelection.some((x) => x.id === id)) {
          const allOpts = getCustomSearchOptions();
          const item = allOpts.find((x) => x.id === id) || DYNAMIC_RESOLVE_CACHE.get(id);
          if (item) {
            customSelection.push(item);
            customQuery = '';
            customRemoteResults = [];
            customDropdownOpen = false;
            render();
          }
        }
        return;
      }

      const rmBtn = e.target.closest('[data-m-rm-id]');
      if (rmBtn) {
        const id = rmBtn.getAttribute('data-m-rm-id');
        customSelection = customSelection.filter((x) => x.id !== id);
        render();
        return;
      }

      if (e.target.closest('[data-m-custom-clear]')) {
        customSelection = [];
        render();
        return;
      }

      if (e.target.closest('[data-m-custom-send]')) {
        startCustomSession(true);
        return;
      }

      if (e.target.closest('[data-m-custom-swipe]')) {
        startCustomSession(false);
        return;
      }

      const packBtn = e.target.closest('[data-m-pack]');
      if (packBtn) {
        pack = packBtn.getAttribute('data-m-pack');
        openOpt = null;
        render();
        return;
      }

      const logicBtn = e.target.closest('[data-m-logic]');
      if (logicBtn) {
        genreMode = logicBtn.getAttribute('data-m-logic') === 'and' ? 'and' : 'or';
        render();
        return;
      }

      const genreBtn = e.target.closest('[data-m-genre]');
      if (genreBtn) {
        const g = genreBtn.getAttribute('data-m-genre');
        if (g === 'RESET') {
          includedGenres.clear();
          excludedGenres.clear();
        } else if (includedGenres.has(g)) {
          // 2nd click: Include -> Exclude
          includedGenres.delete(g);
          excludedGenres.add(g);
        } else if (excludedGenres.has(g)) {
          // 3rd click: Exclude -> Neutral
          excludedGenres.delete(g);
        } else {
          // 1st click: Neutral -> Include
          includedGenres.add(g);
        }
        render();
        return;
      }

      const sizeBtn = e.target.closest('[data-m-size]');
      if (sizeBtn) {
        deckSize = Number(sizeBtn.getAttribute('data-m-size')) || 16;
        render();
        return;
      }

      if (e.target.closest('[data-m-start]')) {
        startHostSwiping();
        return;
      }

      const voteBtn = e.target.closest('[data-m-vote]');
      if (voteBtn) {
        triggerSwipe(voteBtn.getAttribute('data-m-vote'));
        return;
      }

      if (e.target.closest('[data-m-undo]')) {
        undoSwipe();
        return;
      }

      if (e.target.closest('[data-m-copy-link]')) {
        navigator.clipboard?.writeText(shareUrl).then(() => showToast(mt('copiedLink'))).catch(() => showToast(mt('copiedLink')));
        return;
      }

      if (e.target.closest('[data-m-native-share]')) {
        const host = hostName || mt('hostDefault');
        navigator.share?.({ title: 'Kuvio Match Soirée', text: mt('waShareText', host, ''), url: shareUrl }).catch(() => {});
        return;
      }

      if (e.target.closest('[data-m-couch]')) {
        activePlayer = 2;
        cursor = 0;
        p2Votes = [];
        phase = 'couch';
        render();
        return;
      }

      if (e.target.closest('[data-m-start-p2]')) {
        activePlayer = 2;
        cursor = 0;
        p2Votes = [];
        phase = 'swiping';
        render();
        return;
      }

      if (e.target.closest('[data-m-wheel]')) {
        spinWheel();
        return;
      }

      if (e.target.closest('[data-m-copy-summary]')) {
        const { matches } = computeMatches();
        const hName = hostName || mt('hostDefault');
        const gName = guestName || mt('guestDefault');
        const win = wheelWinnerId ? matches.find((m) => m.item.id === wheelWinnerId)?.item : null;
        const lines = [
          `Kuvio Match Soiree (${hName} x ${gName})`,
          win ? `Pick: ${win.title}` : '',
          matches.length
            ? matches.slice(0, 6).map((m) => `${m.superCount > 0 ? '[SUPER] ' : ''}${m.item.title} (${m.item.year})`).join('\n')
            : mt('resTitleNone'),
          'https://yanimakai.github.io/kuvio/#/match'
        ].filter(Boolean);
        navigator.clipboard?.writeText(lines.join('\n')).then(() => showToast(mt('copiedSummary'))).catch(() => showToast(mt('copiedSummary')));
        return;
      }

      const addExtBtn = e.target.closest('[data-m-add-ext]');
      if (addExtBtn) {
        const targetId = addExtBtn.dataset.mAddExt;
        const found = deck.find((d) => String(d.id) === String(targetId));
        if (!found) return;
        addExtBtn.disabled = true;
        const rawFmt = String(found.format || '').toLowerCase();
        const type = rawFmt.includes('movie') || rawFmt.includes('film')
          ? 'movie'
          : rawFmt.includes('tv') && found.poolType !== 'anime'
            ? 'series'
            : 'anime';
        addBookmarkToExtension({
          title: found.title,
          type,
          coverUrl: getItemCover(found) || '',
          anilistId: found.anilistId || null,
          malId: found.malId || null,
          url: getWatchLink(found),
        })
          .then((res) => {
            addExtBtn.textContent = '✓ Kuvio';
            showToast(
              res.status === 'exists'
                ? (getLang() === 'fr' ? 'Déjà dans Kuvio' : 'Already in Kuvio')
                : (getLang() === 'fr' ? 'Ajouté à Kuvio (À voir)' : 'Added to Kuvio (Plan to watch)')
            );
          })
          .catch(() => {
            addExtBtn.disabled = false;
            showToast(getLang() === 'fr' ? 'Extension indisponible' : 'Extension unavailable');
          });
        return;
      }

      if (e.target.closest('[data-m-reset]')) {
        lastParsedToken = '';
        phase = 'setup';
        deck = [];
        cursor = 0;
        p1Votes = [];
        p2Votes = [];
        wheelWinnerId = null;
        wheelHighlightId = null;
        if (window.location.hash.includes('?')) {
          history.replaceState(null, '', '#/match');
        }
        render();
      }
    });
  }

  onExtensionStatusChange(() => {
    if (root?.classList.contains('active') && phase === 'setup' && setupMode === 'roulette') {
      roulette.rerender();
    }
  });

  window.addEventListener('kuvio:route-leave', () => {
    if (wheelTimer !== null) {
      clearTimeout(wheelTimer);
      wheelTimer = null;
      wheelSpinning = false;
    }
    if (swipeTimer !== null) {
      clearTimeout(swipeTimer);
      swipeTimer = null;
      isAnimatingSwipe = false;
    }
    roulette.cancelSpin();
  });

  window.addEventListener('kuvio:open-submode', (e) => {
    if (e.detail?.route !== 'match') return;
    const mode = e.detail?.mode;
    if (mode === 'auto' || mode === 'duo' || mode === 'custom' || mode === 'roulette') {
      setupMode = mode === 'duo' ? 'auto' : mode;
      openOpt = null;
      phase = 'setup';
      customDropdownOpen = false;
      roulette.cancelSpin();
      if (root?.classList.contains('active')) render();
    }
  });

  return {
    mount() {
      const params = getHashParams();
      const token = params.get('s');
      const tab = params.get('tab');
      if (tab === 'roulette') setupMode = 'roulette';
      else if (tab === 'custom') setupMode = 'custom';
      // Pre-warm anime & screen master pools silently
      ensureMasterPool('anime', () => { if (root?.classList.contains('active') && phase === 'setup') render(); });
      ensureMasterPool('screen', () => { if (root?.classList.contains('active') && phase === 'setup') render(); });
      if (token && token !== lastParsedToken) {
        loadInviteFromToken(token);
      } else {
        render();
      }
    },
    rerender() {
      if (root?.classList.contains('active')) render();
    }
  };
}
