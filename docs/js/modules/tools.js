// Kuvio Studio Web — Daily Toolbox & Ad-Free Web Radio (Phase 5B)
// 1) Seasonal Release Calendar (live AniList in your local timezone)
// 2) Ad-Free Web Reading Radio (7 curated moods, 21 verified ad-free HTTPS streams + Sleep Timer)
// 3) Binge Calculator (live AniList/TVMaze lookup + Skip OP/ED + exact finish date)
// 4) Spoiler-Free Watch Order Guides (8 iconic franchises with local checkable progress)

import { getLang } from '../i18n.js?v=12';

const WO_SAVE_KEY = 'kuvio_watchorder_done_v1';

// Verified 100% ad-free public HTTPS audio streams (shared with Kuvio extension)
const RADIO_MOODS = [
  {
    id: 'lofi',
    icon: '☕',
    name: { fr: 'Lofi & Chill', en: 'Lofi & Chill' },
    desc: { fr: 'Beats doux pour lire sans distraction', en: 'Warm chill beats for long reading sessions' },
    streams: [
      { url: 'https://ice1.somafm.com/fluid-128-mp3', label: 'SomaFM Fluid' },
      { url: 'https://radio.plaza.one/mp3', label: 'Nightwave Plaza' },
      { url: 'https://ice4.somafm.com/fluid-128-mp3', label: 'SomaFM Fluid #2' }
    ]
  },
  {
    id: 'epic',
    icon: '🎻',
    name: { fr: 'Épique & OST', en: 'Epic & OST' },
    desc: { fr: 'Bandes originales cinéma & jeux vidéo', en: 'Orchestral soundtracks & game scores' },
    streams: [
      { url: 'https://icecast.radiofrance.fr/francemusiquelabo-midfi.mp3', label: 'France Musique BO' },
      { url: 'https://relay.rainwave.cc/covers.mp3', label: 'Rainwave OST' },
      { url: 'https://relay.rainwave.cc/game.mp3', label: 'Rainwave Game' }
    ]
  },
  {
    id: 'action',
    icon: '⚡',
    name: { fr: 'Action & Synthwave', en: 'Action & Synthwave' },
    desc: { fr: 'Darksynth nerveux pour les arcs de combat', en: 'High-energy darksynth for battle arcs' },
    streams: [
      { url: 'https://stream.nightride.fm/darksynth.mp3', label: 'Nightride Darksynth' },
      { url: 'https://stream.nightride.fm/nightride.mp3', label: 'Nightride Synth' },
      { url: 'https://relay.rainwave.cc/game.mp3', label: 'Rainwave Game' }
    ]
  },
  {
    id: 'sad',
    icon: '🌧️',
    name: { fr: 'Classique & Piano', en: 'Classic & Piano' },
    desc: { fr: 'Cordes douces & piano mélancolique', en: 'Soft strings & emotional piano pieces' },
    streams: [
      { url: 'https://icecast.radiofrance.fr/francemusiqueeasyclassique-midfi.mp3', label: 'Classique Doux' },
      { url: 'https://stream.srg-ssr.ch/m/rsc_fr/mp3_128', label: 'Swiss Classic' },
      { url: 'https://ice1.somafm.com/n5md-128-mp3', label: 'SomaFM n5MD' }
    ]
  },
  {
    id: 'mystic',
    icon: '✨',
    name: { fr: 'Mystique & Fantasy', en: 'Mystic & Fantasy' },
    desc: { fr: 'Celtique, RPG & mondes fantastiques', en: 'Celtic, RPG & atmospheric fantasy vibes' },
    streams: [
      { url: 'https://ice1.somafm.com/thistle-128-mp3', label: 'SomaFM Celtic' },
      { url: 'https://relay.rainwave.cc/all.mp3', label: 'Rainwave RPG' },
      { url: 'https://ice4.somafm.com/dronezone-128-mp3', label: 'SomaFM Drone' }
    ]
  },
  {
    id: 'tension',
    icon: '🌑',
    name: { fr: 'Suspense & Sombre', en: 'Dark & Suspense' },
    desc: { fr: 'Thrillers, horreur & seinen nocturnes', en: 'Thrillers, mystery & dark seinen atmosphere' },
    streams: [
      { url: 'https://ice5.somafm.com/darkzone-128-mp3', label: 'SomaFM Dark Zone' },
      { url: 'https://stream.nightride.fm/horrorsynth.mp3', label: 'Nightride Horror' },
      { url: 'https://ice4.somafm.com/dronezone-128-mp3', label: 'SomaFM Drone' }
    ]
  },
  {
    id: 'zen',
    icon: '🍃',
    name: { fr: 'Zen & Ambient', en: 'Zen & Ambient' },
    desc: { fr: 'Fond neutre ultra apaisant garanti sans coupure', en: 'Calm, seamless ambient backdrop for any genre' },
    streams: [
      { url: 'https://ice1.somafm.com/groovesalad-128-mp3', label: 'Groove Salad' },
      { url: 'https://ice1.somafm.com/lush-128-mp3', label: 'SomaFM Lush' },
      { url: 'https://ice4.somafm.com/dronezone-128-mp3', label: 'SomaFM Drone' }
    ]
  }
];

const WATCH_ORDERS = [
  {
    id: 'fate',
    title: 'Fate Series',
    sub: { fr: 'L\'ordre recommandé sans spoiler les routes principales', en: 'Recommended spoiler-free main route watch order' },
    steps: [
      { id: 'f1', title: 'Fate/stay night: Unlimited Blade Works (TV)', meta: '2014 · 25 ep · ufotable', tag: 'canon' },
      { id: 'f2', title: 'Fate/stay night: Heaven\'s Feel I. presage flower', meta: '2017 · Movie', tag: 'movie' },
      { id: 'f3', title: 'Fate/stay night: Heaven\'s Feel II. lost butterfly', meta: '2019 · Movie', tag: 'movie' },
      { id: 'f4', title: 'Fate/stay night: Heaven\'s Feel III. spring song', meta: '2020 · Movie', tag: 'movie' },
      { id: 'f5', title: 'Fate/Zero (S1 & S2)', meta: '2011 · 25 ep · Prequel (spoils HF if watched first)', tag: 'canon' },
      { id: 'f6', title: 'Fate/Grand Order: Babylonia (Spin-off)', meta: '2019 · 21 ep', tag: 'optional' }
    ]
  },
  {
    id: 'monogatari',
    title: 'Monogatari Series',
    sub: { fr: 'Ordre officiel des Light Novels (le seul qui préserve les mystères)', en: 'Official Light Novel release order (best for mysteries)' },
    steps: [
      { id: 'm1', title: 'Bakemonogatari', meta: '2009 · 15 ep (incl. ep 13-15 ONA)', tag: 'canon' },
      { id: 'm2', title: 'Kizumonogatari I, II & III', meta: '2016-2017 · 3 Movies', tag: 'movie' },
      { id: 'm3', title: 'Nisemonogatari', meta: '2012 · 11 ep', tag: 'canon' },
      { id: 'm4', title: 'Nekomonogatari: Kuro', meta: '2012 · 4 ep', tag: 'canon' },
      { id: 'm5', title: 'Monogatari Series: Second Season (+ Hanamonogatari)', meta: '2013 · 26 ep + 5 ep', tag: 'canon' },
      { id: 'm6', title: 'Tsukimonogatari → Koyomimonogatari', meta: '2014-2016 · 4 + 12 ep', tag: 'canon' },
      { id: 'm7', title: 'Owarimonogatari (S1 & S2) → Zoku Owarimonogatari', meta: '2015-2018 · 26 ep', tag: 'canon' },
      { id: 'm8', title: 'Off & Monster Season', meta: '2024 · 14 ep', tag: 'canon' }
    ]
  },
  {
    id: 'aot',
    title: 'Attack on Titan',
    sub: { fr: 'L\'ordre complet avec les épisodes spéciaux et finaux', en: 'Complete order including OVAs and Final Specials' },
    steps: [
      { id: 'a1', title: 'Season 1', meta: '2013 · 25 ep', tag: 'canon' },
      { id: 'a2', title: 'No Regrets (Levi OVA 1 & 2)', meta: '2014 · 2 OVA', tag: 'optional' },
      { id: 'a3', title: 'Season 2', meta: '2017 · 12 ep', tag: 'canon' },
      { id: 'a4', title: 'Season 3 (Part 1 & Part 2)', meta: '2018-2019 · 22 ep', tag: 'canon' },
      { id: 'a5', title: 'The Final Season (Part 1 & Part 2)', meta: '2020-2022 · 28 ep', tag: 'canon' },
      { id: 'a6', title: 'The Final Chapters (Special 1 & Special 2)', meta: '2023 · 2 Movies / Specials', tag: 'movie' }
    ]
  },
  {
    id: 'eva',
    title: 'Neon Genesis Evangelion',
    sub: { fr: 'Série originale + fin cinématographique + tétralogie Rebuild', en: 'Original series + End of Evangelion + Rebuild films' },
    steps: [
      { id: 'e1', title: 'Neon Genesis Evangelion (Ep. 1-26)', meta: '1995 · 26 ep', tag: 'canon' },
      { id: 'e2', title: 'The End of Evangelion', meta: '1997 · Movie (Essential Finale)', tag: 'movie' },
      { id: 'e3', title: 'Evangelion: 1.11 You Are (Not) Alone', meta: '2007 · Rebuild Movie 1', tag: 'movie' },
      { id: 'e4', title: 'Evangelion: 2.22 You Can (Not) Advance', meta: '2009 · Rebuild Movie 2', tag: 'movie' },
      { id: 'e5', title: 'Evangelion: 3.33 You Can (Not) Redo', meta: '2012 · Rebuild Movie 3', tag: 'movie' },
      { id: 'e6', title: 'Evangelion: 3.0+1.01 Thrice Upon a Time', meta: '2021 · Final Rebuild Movie', tag: 'movie' }
    ]
  },
  {
    id: 'jjk',
    title: 'Jujutsu Kaisen',
    sub: { fr: 'Où placer le film JJK 0 pour un impact maximal', en: 'Where to place the JJK 0 movie for maximum impact' },
    steps: [
      { id: 'j1', title: 'Jujutsu Kaisen Season 1', meta: '2020 · 24 ep', tag: 'canon' },
      { id: 'j2', title: 'Jujutsu Kaisen 0 (Movie)', meta: '2021 · Movie (Prequel)', tag: 'movie' },
      { id: 'j3', title: 'Jujutsu Kaisen Season 2 (Hidden Inventory + Shibuya)', meta: '2023 · 23 ep', tag: 'canon' }
    ]
  },
  {
    id: 'kny',
    title: 'Demon Slayer',
    sub: { fr: 'Évite les doublons entre le film Mugen Train et la version TV', en: 'Avoid duplicating Mugen Train between Movie and TV cut' },
    steps: [
      { id: 'k1', title: 'Season 1 (Tanjiro Kamado, Unwavering Resolve)', meta: '2019 · 26 ep', tag: 'canon' },
      { id: 'k2', title: 'Mugen Train Arc (TV 7 ep OR Movie)', meta: '2020 · Ep. 1 of TV is anime-original prologue', tag: 'movie' },
      { id: 'k3', title: 'Entertainment District Arc (S2)', meta: '2021 · 11 ep', tag: 'canon' },
      { id: 'k4', title: 'Swordsmith Village Arc (S3)', meta: '2023 · 11 ep', tag: 'canon' },
      { id: 'k5', title: 'Hashira Training Arc (S4)', meta: '2024 · 8 ep', tag: 'canon' },
      { id: 'k6', title: 'Infinity Castle Trilogy (Movies)', meta: '2025+ · Final Trilogy', tag: 'movie' }
    ]
  },
  {
    id: 'steinsgate',
    title: 'Steins;Gate',
    sub: { fr: 'L\'ordre de sortie original (toujours meilleur pour un premier visionnage)', en: 'Release order (strongly recommended for first-time viewers)' },
    steps: [
      { id: 'sg1', title: 'Steins;Gate (Ep. 1-24)', meta: '2011 · 24 ep', tag: 'canon' },
      { id: 'sg2', title: 'Ep. 25 OVA + Load Region of Déjà Vu (Movie)', meta: '2012-2013 · Epilogue', tag: 'optional' },
      { id: 'sg3', title: 'Episode 23β (Open the Missing Link)', meta: '2015 · Alternate branch bridge', tag: 'canon' },
      { id: 'sg4', title: 'Steins;Gate 0', meta: '2018 · 23 ep', tag: 'canon' }
    ]
  },
  {
    id: 'jojo',
    title: "JoJo's Bizarre Adventure",
    sub: { fr: 'Les 6 parties animées dans l\'ordre strict (ne jamais sauter Part 1 !)', en: 'All 6 animated parts in strict order (never skip Part 1!)' },
    steps: [
      { id: 'jo1', title: 'Part 1 & 2: Phantom Blood + Battle Tendency', meta: '2012 · 26 ep', tag: 'canon' },
      { id: 'jo2', title: 'Part 3: Stardust Crusaders (S1 & Battle in Egypt)', meta: '2014-2015 · 48 ep', tag: 'canon' },
      { id: 'jo3', title: 'Part 4: Diamond is Unbreakable', meta: '2016 · 39 ep', tag: 'canon' },
      { id: 'jo4', title: 'Part 5: Golden Wind (Vento Aureo)', meta: '2018 · 39 ep', tag: 'canon' },
      { id: 'jo5', title: 'Part 6: Stone Ocean', meta: '2021-2022 · 38 ep', tag: 'canon' }
    ]
  }
];

const TOOLS_STRINGS = {
  fr: {
    kicker: 'Boîte à Outils · Quotidien & Mobile',
    title: 'Boîte à Outils & Radio Web',
    sub: 'Calendrier des sorties de la saison dans ton fuseau horaire, Radio Lecture 100 % sans pub, Calculateur de Binge et guides Watch Order interactifs.',
    tabCal: '📅 Calendrier Saison',
    tabRadio: '🎧 Radio Sans Pub',
    tabBinge: '⏱️ Calculateur Binge',
    tabWo: '🗺️ Watch Order',
    calLoading: 'Chargement du calendrier de la saison en direct depuis AniList...',
    calErr: 'Impossible de charger le calendrier pour le moment.',
    calTz: (tz) => `Horaires convertis dans ton fuseau : ${tz}`,
    calAll: 'Tous',
    daysShort: ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'],
    inTime: (d, h) => (d > 0 ? `Dans ${d}j ${h}h` : h > 0 ? `Dans ${h}h` : 'Très bientôt'),
    radioPlaying: 'Lecture en cours · 0 % pub',
    radioPaused: 'En pause · Choisis une ambiance',
    radioSwitch: 'Flux alternatif ↻',
    radioVolume: 'Volume',
    radioTimer: 'Minuteur :',
    radioOff: 'Off',
    bingeSearchPh: 'Cherche un animé ou une série (ex. One Piece, Breaking Bad...)',
    bingeSearchBtn: 'Remplir auto',
    bingeTotalEp: 'Épisodes totaux',
    bingeWatched: 'Déjà vus',
    bingeDur: 'Durée / ép. (min)',
    bingePace: (n) => `Rythme : ${n} épisode${n > 1 ? 's' : ''} / jour`,
    bingeSkipOp: 'Passer les OP/ED (-3 min par épisode)',
    bingeTimeLeft: 'Temps restant',
    bingeDaysNeed: 'Jours nécessaires',
    bingeFinishDate: 'Date de fin estimée',
    bingeDaysUnit: (d) => `${d} jour${d > 1 ? 's' : ''}`,
    woProgress: (done, tot) => `${done} / ${tot} vus`,
    woTagCanon: 'Canon',
    woTagMovie: 'Film',
    woTagOpt: 'Optionnel',
    backHome: '← Accueil'
  },
  en: {
    kicker: 'Daily Toolbox · Desktop & Mobile',
    title: 'Daily Toolbox & Web Radio',
    sub: 'Live seasonal airing calendar in your local timezone, 100% ad-free Reading Radio, Binge Calculator and checkable Watch Order guides.',
    tabCal: '📅 Seasonal Calendar',
    tabRadio: '🎧 Ad-Free Radio',
    tabBinge: '⏱️ Binge Calculator',
    tabWo: '🗺️ Watch Order',
    calLoading: 'Loading live seasonal airing schedule from AniList...',
    calErr: 'Could not load the airing calendar right now.',
    calTz: (tz) => `Converted to your local timezone: ${tz}`,
    calAll: 'All',
    daysShort: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    inTime: (d, h) => (d > 0 ? `In ${d}d ${h}h` : h > 0 ? `In ${h}h` : 'Airing soon'),
    radioPlaying: 'Now Playing · 100% Ad-Free',
    radioPaused: 'Paused · Pick an ambient mood',
    radioSwitch: 'Switch Stream ↻',
    radioVolume: 'Volume',
    radioTimer: 'Sleep Timer:',
    radioOff: 'Off',
    bingeSearchPh: 'Search any anime or TV show (e.g. One Piece, Breaking Bad...)',
    bingeSearchBtn: 'Auto-Fill',
    bingeTotalEp: 'Total Episodes',
    bingeWatched: 'Already Watched',
    bingeDur: 'Min / Episode',
    bingePace: (n) => `Pace: ${n} episode${n > 1 ? 's' : ''} / day`,
    bingeSkipOp: 'Skip OP/ED (-3 min per episode)',
    bingeTimeLeft: 'Remaining Watch Time',
    bingeDaysNeed: 'Days Needed',
    bingeFinishDate: 'Estimated Finish Date',
    bingeDaysUnit: (d) => `${d} day${d > 1 ? 's' : ''}`,
    woProgress: (done, tot) => `${done} / ${tot} watched`,
    woTagCanon: 'Essential',
    woTagMovie: 'Movie',
    woTagOpt: 'Optional',
    backHome: '← Home'
  }
};

function tt(key, ...args) {
  const lang = getLang();
  const dict = TOOLS_STRINGS[lang] || TOOLS_STRINGS.en;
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

function loadWoProgress() {
  try { return new Set(JSON.parse(localStorage.getItem(WO_SAVE_KEY) || '[]')); }
  catch { return new Set(); }
}

function saveWoProgress(set) {
  try { localStorage.setItem(WO_SAVE_KEY, JSON.stringify([...set])); } catch {}
}

let cachedSeasonList = null;

async function fetchSeasonalCalendar() {
  if (cachedSeasonList) return cachedSeasonList;
  const query = `query {
    Page(page: 1, perPage: 48) {
      media(type: ANIME, status: RELEASING, sort: POPULARITY_DESC, isAdult: false) {
        id
        siteUrl
        averageScore
        title { english romaji }
        coverImage { large color }
        nextAiringEpisode { episode airingAt timeUntilAiring }
      }
    }
  }`;
  const res = await fetch('https://graphql.anilist.co', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ query })
  });
  if (!res.ok) throw new Error('API_ERR');
  const json = await res.json();
  const list = (json?.data?.Page?.media || [])
    .filter((m) => m.nextAiringEpisode?.airingAt)
    .map((m) => {
      const dt = new Date(m.nextAiringEpisode.airingAt * 1000);
      return {
        id: m.id,
        title: m.title?.english || m.title?.romaji || 'Anime',
        cover: m.coverImage?.large || '',
        color: m.coverImage?.color || '#1e293b',
        score: m.averageScore ? (m.averageScore / 10).toFixed(1) : '',
        siteUrl: m.siteUrl || '',
        episode: m.nextAiringEpisode.episode,
        airingAt: m.nextAiringEpisode.airingAt,
        dayOfWeek: dt.getDay(), // 0 Sun .. 6 Sat
        timeStr: dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
    })
    .sort((a, b) => a.airingAt - b.airingAt);
  cachedSeasonList = list;
  return list;
}

export function createToolsController(showToast) {
  const root = document.getElementById('route-tools');

  let activeTab = 'calendar'; // 'calendar' | 'radio' | 'binge' | 'watchorder'

  // 1) Calendar state
  let calItems = [];
  let calLoading = false;
  let calError = '';
  let calDay = 'ALL';

  // 2) Web Radio state (single shared HTMLAudioElement)
  const audio = new Audio();
  audio.preload = 'none';
  let radioMoodIdx = 0;
  let radioStreamIdx = 0;
  let radioPlaying = false;
  let radioVolume = 0.65;
  let radioSleepMin = 0;
  let radioSleepTimeout = null;
  audio.volume = radioVolume;

  audio.addEventListener('error', () => {
    if (!radioPlaying) return;
    // Automatically failover to backup stream within same mood
    const mood = RADIO_MOODS[radioMoodIdx];
    if (radioStreamIdx + 1 < mood.streams.length) {
      radioStreamIdx += 1;
      audio.src = mood.streams[radioStreamIdx].url;
      audio.play().catch(() => { radioPlaying = false; render(); });
      render();
    } else {
      radioPlaying = false;
      render();
    }
  });

  // 3) Binge Calculator state
  let bingeQuery = '';
  let bingeTitle = 'One Piece';
  let bingeTotal = 1122;
  let bingeWatched = 0;
  let bingeDur = 24;
  let bingePace = 4;
  let bingeSkipOp = true;
  let bingeSearching = false;

  // 4) Watch Order state
  let activeWoId = 'fate';
  const woDone = loadWoProgress();

  async function ensureCalendarLoaded() {
    if (calItems.length || calLoading) return;
    calLoading = true;
    calError = '';
    render();
    try {
      calItems = await fetchSeasonalCalendar();
    } catch {
      calError = tt('calErr');
    } finally {
      calLoading = false;
      if (root?.classList.contains('active')) render();
    }
  }

  function playCurrentRadio() {
    const mood = RADIO_MOODS[radioMoodIdx];
    const stream = mood.streams[radioStreamIdx] || mood.streams[0];
    audio.src = stream.url;
    audio.volume = radioVolume;
    radioPlaying = true;
    audio.play().catch(() => {
      radioPlaying = false;
      render();
    });
    render();
  }

  function pauseRadio() {
    audio.pause();
    audio.src = '';
    radioPlaying = false;
    render();
  }

  function setSleepTimer(minutes) {
    clearTimeout(radioSleepTimeout);
    radioSleepMin = minutes;
    if (minutes > 0) {
      radioSleepTimeout = setTimeout(() => {
        pauseRadio();
        radioSleepMin = 0;
        if (root?.classList.contains('active')) render();
      }, minutes * 60 * 1000);
    }
    render();
  }

  async function lookupBingeShow() {
    const q = bingeQuery.trim();
    if (!q) return;
    bingeSearching = true;
    render();
    try {
      // Try AniList first, then TVMaze fallback
      const alRes = await fetch('https://graphql.anilist.co', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          query: `query ($s: String) { Media(search: $s, type: ANIME) { title { english romaji } episodes duration nextAiringEpisode { episode } } }`,
          variables: { s: q }
        })
      });
      if (alRes.ok) {
        const json = await alRes.json();
        const m = json?.data?.Media;
        if (m) {
          bingeTitle = m.title?.english || m.title?.romaji || q;
          bingeTotal = m.episodes || (m.nextAiringEpisode?.episode ? m.nextAiringEpisode.episode - 1 : 24);
          bingeDur = m.duration || 24;
          bingeWatched = 0;
          showToast(`${bingeTitle} (${bingeTotal} ep · ${bingeDur} min)`);
          bingeSearching = false;
          render();
          return;
        }
      }
      const tvRes = await fetch(`https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(q)}&embed=episodes`);
      if (tvRes.ok) {
        const s = await tvRes.json();
        if (s && s.name) {
          bingeTitle = s.name;
          bingeTotal = s._embedded?.episodes?.length || 20;
          bingeDur = s.averageRuntime || s.runtime || 45;
          bingeWatched = 0;
          showToast(`${bingeTitle} (${bingeTotal} ep · ${bingeDur} min)`);
        }
      }
    } catch {}
    bingeSearching = false;
    render();
  }

  function renderCalendarTab() {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local';
    const days = tt('daysShort');
    const todayIdx = new Date().getDay();
    const dayOrder = [1, 2, 3, 4, 5, 6, 0]; // Mon -> Sun

    if (calLoading) {
      return `<div class="match-center-card"><p style="color:var(--amber-300);font-weight:700;">⏳ ${tt('calLoading')}</p></div>`;
    }
    if (calError) {
      return `<div class="match-center-card"><p style="color:#fca5a5;">${esc(calError)}</p></div>`;
    }

    const filtered = calDay === 'ALL' ? calItems : calItems.filter((it) => it.dayOfWeek === Number(calDay));
    const nowSec = Math.floor(Date.now() / 1000);

    return `
      <p style="font-size:0.84rem;color:var(--text-muted);margin-bottom:14px;">🌍 ${tt('calTz', tz)}</p>

      <div class="cal-days-bar">
        <button type="button" class="cal-day-btn ${calDay === 'ALL' ? 'active' : ''}" data-cal-day="ALL">
          <span>${tt('calAll')}</span>
          <span class="cal-day-count">${calItems.length}</span>
        </button>
        ${dayOrder.map((dIdx) => {
          const count = calItems.filter((x) => x.dayOfWeek === dIdx).length;
          return `
            <button type="button" class="cal-day-btn ${String(calDay) === String(dIdx) ? 'active' : ''}" data-cal-day="${dIdx}">
              <span>${days[dIdx]}${dIdx === todayIdx ? ' •' : ''}</span>
              <span class="cal-day-count">${count}</span>
            </button>
          `;
        }).join('')}
      </div>

      <div class="cal-grid">
        ${filtered.map((it) => {
          const diffSec = Math.max(0, it.airingAt - nowSec);
          const d = Math.floor(diffSec / 86400);
          const h = Math.floor((diffSec % 86400) / 3600);
          return `
            <a href="${it.siteUrl || '#'}" target="_blank" rel="noopener noreferrer" class="cal-card">
              <div class="cal-poster" style="background:${it.color}">
                ${it.cover ? `<img src="${it.cover}" alt="" loading="lazy" />` : ''}
              </div>
              <div style="min-width:0;">
                <div style="font-weight:800;font-size:0.94rem;line-height:1.25;color:var(--text-primary);">${esc(it.title)}</div>
                <div style="margin-top:6px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
                  <span class="badge badge-amber">Ep. ${it.episode}</span>
                  <span style="font-family:var(--font-mono);font-size:0.78rem;color:var(--text-secondary);">${days[it.dayOfWeek]} · ${it.timeStr}</span>
                </div>
                <div style="margin-top:6px;font-size:0.78rem;color:#6ee7b7;font-weight:600;">
                  ${tt('inTime', d, h)}${it.score ? ` · ⭐ ${it.score}` : ''}
                </div>
              </div>
            </a>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderRadioTab() {
    const lang = getLang();
    const mood = RADIO_MOODS[radioMoodIdx];
    const stream = mood.streams[radioStreamIdx] || mood.streams[0];

    return `
      <div class="radio-console">
        <div class="radio-now-row">
          <div style="display:flex;align-items:center;gap:18px;">
            <button type="button" class="radio-play-btn" data-radio-toggle aria-label="Play or Pause">
              ${radioPlaying ? '⏸' : '▶'}
            </button>
            <div>
              <div style="display:flex;align-items:center;gap:10px;">
                <span style="font-size:0.74rem;text-transform:uppercase;letter-spacing:0.08em;color:var(--amber-300);font-weight:800;">
                  ${radioPlaying ? tt('radioPlaying') : tt('radioPaused')}
                </span>
                <div class="radio-eq ${radioPlaying ? 'playing' : ''}" aria-hidden="true">
                  <span></span><span></span><span></span><span></span><span></span>
                </div>
              </div>
              <div style="font-family:var(--font-display);font-size:1.5rem;font-weight:800;margin-top:4px;">
                ${mood.icon} ${esc(mood.name[lang] || mood.name.en)}
              </div>
              <div style="font-size:0.84rem;color:var(--text-secondary);margin-top:2px;">
                ${esc(stream.label)} (${radioStreamIdx + 1}/${mood.streams.length})
              </div>
            </div>
          </div>

          <button type="button" class="btn btn-surface btn-sm" data-radio-next-stream>${tt('radioSwitch')}</button>
        </div>

        <div class="radio-controls-strip">
          <label style="display:flex;align-items:center;gap:10px;font-size:0.84rem;color:var(--text-secondary);">
            <span>🔊 ${tt('radioVolume')}</span>
            <input type="range" id="radio-vol-slider" min="0" max="1" step="0.02" value="${radioVolume}" style="accent-color:#f5b841;width:130px;" />
          </label>

          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <span style="font-size:0.82rem;color:var(--text-muted);">⏲️ ${tt('radioTimer')}</span>
            ${[0, 15, 30, 60].map((m) => `
              <button type="button" class="cal-day-btn ${radioSleepMin === m ? 'active' : ''}" style="padding:5px 10px;font-size:0.76rem;" data-radio-sleep="${m}">
                ${m === 0 ? tt('radioOff') : `${m}m`}
              </button>
            `).join('')}
          </div>
        </div>
      </div>

      <div class="radio-moods-grid">
        ${RADIO_MOODS.map((m, idx) => `
          <button type="button" class="radio-mood-card ${idx === radioMoodIdx ? 'active' : ''}" data-radio-mood="${idx}">
            <div style="font-size:1.45rem;margin-bottom:6px;">${m.icon}</div>
            <div style="font-family:var(--font-display);font-weight:800;font-size:1rem;">${esc(m.name[lang] || m.name.en)}</div>
            <div style="font-size:0.78rem;color:var(--text-secondary);margin-top:4px;">${esc(m.desc[lang] || m.desc.en)}</div>
          </button>
        `).join('')}
      </div>
    `;
  }

  function renderBingeTab() {
    const remEp = Math.max(0, Number(bingeTotal) - Number(bingeWatched));
    const effDur = Math.max(1, Number(bingeDur) - (bingeSkipOp && Number(bingeDur) >= 10 ? 3 : 0));
    const totalMins = remEp * effDur;
    const hours = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    const daysNeeded = remEp > 0 ? Math.ceil(remEp / Math.max(1, Number(bingePace))) : 0;
    const finishDate = new Date(Date.now() + daysNeeded * 86400000);
    const finishStr = finishDate.toLocaleDateString(getLang() === 'fr' ? 'fr-FR' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric' });

    return `
      <div class="binge-shell">
        <form class="bridge-search-bar" id="binge-search-form" style="margin-bottom:14px;">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input type="text" id="binge-q-input" class="bridge-search-input" value="${esc(bingeQuery)}" placeholder="${tt('bingeSearchPh')}" />
          <button type="submit" class="btn btn-amber-solid btn-sm" ${bingeSearching ? 'disabled' : ''}>${bingeSearching ? '...' : tt('bingeSearchBtn')}</button>
        </form>

        <div style="font-family:var(--font-display);font-size:1.3rem;font-weight:800;color:var(--amber-300);">${esc(bingeTitle)}</div>

        <div class="binge-inputs-grid">
          <div class="binge-field">
            <label for="binge-total">${tt('bingeTotalEp')}</label>
            <input type="number" id="binge-total" class="match-input" min="1" max="5000" value="${bingeTotal}" />
          </div>
          <div class="binge-field">
            <label for="binge-watched">${tt('bingeWatched')}</label>
            <input type="number" id="binge-watched" class="match-input" min="0" max="5000" value="${bingeWatched}" />
          </div>
          <div class="binge-field">
            <label for="binge-dur">${tt('bingeDur')}</label>
            <input type="number" id="binge-dur" class="match-input" min="1" max="300" value="${bingeDur}" />
          </div>
        </div>

        <div style="margin-top:20px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px;">
          <div style="flex:1;min-width:220px;">
            <div style="font-size:0.88rem;font-weight:700;margin-bottom:8px;">${tt('bingePace', bingePace)}</div>
            <input type="range" id="binge-pace" min="1" max="15" step="1" value="${bingePace}" style="width:100%;accent-color:#f5b841;" />
          </div>
          <button type="button" class="btn ${bingeSkipOp ? 'btn-amber' : 'btn-surface'} btn-sm" data-binge-skip>
            ${bingeSkipOp ? '✓' : '○'} ${tt('bingeSkipOp')}
          </button>
        </div>

        <div class="binge-result-banner">
          <div>
            <div class="dna-kpi-lbl">${tt('bingeTimeLeft')}</div>
            <div class="binge-big">${hours}h ${mins > 0 ? `${mins}m` : ''}</div>
            <div style="font-size:0.78rem;color:var(--text-muted);">${remEp} ep · ${effDur} min/ep</div>
          </div>
          <div>
            <div class="dna-kpi-lbl">${tt('bingeDaysNeed')}</div>
            <div class="binge-big">${tt('bingeDaysUnit', daysNeeded)}</div>
            <div style="font-size:0.78rem;color:var(--text-muted);">${bingePace} ep/j</div>
          </div>
          <div>
            <div class="dna-kpi-lbl">${tt('bingeFinishDate')}</div>
            <div class="binge-big" style="font-size:1.55rem;">${finishStr}</div>
            <div style="font-size:0.78rem;color:#6ee7b7;">🎯</div>
          </div>
        </div>
      </div>
    `;
  }

  function renderWatchOrderTab() {
    const lang = getLang();
    const wo = WATCH_ORDERS.find((w) => w.id === activeWoId) || WATCH_ORDERS[0];
    const doneCount = wo.steps.filter((s) => woDone.has(s.id)).length;

    return `
      <div class="wo-shell">
        <div class="wo-chips">
          ${WATCH_ORDERS.map((w) => `
            <button type="button" class="bridge-pop-chip ${w.id === wo.id ? 'active' : ''}" data-wo-pick="${w.id}">${esc(w.title)}</button>
          `).join('')}
        </div>

        <div class="wo-card">
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;">
            <div>
              <h2 style="font-family:var(--font-display);font-size:1.6rem;font-weight:800;">${esc(wo.title)}</h2>
              <p style="color:var(--text-secondary);font-size:0.9rem;margin-top:4px;">${esc(wo.sub[lang] || wo.sub.en)}</p>
            </div>
            <span class="badge badge-green">${tt('woProgress', doneCount, wo.steps.length)}</span>
          </div>

          <div class="wo-timeline">
            ${wo.steps.map((s, idx) => {
              const isDone = woDone.has(s.id);
              const tagLbl = s.tag === 'movie' ? tt('woTagMovie') : s.tag === 'optional' ? tt('woTagOpt') : tt('woTagCanon');
              const tagCls = s.tag === 'movie' ? 'badge-amber' : s.tag === 'canon' ? 'badge-green' : '';
              return `
                <div class="wo-step ${isDone ? 'done' : ''}" data-wo-toggle="${s.id}">
                  <div class="wo-check">${isDone ? '✓' : ''}</div>
                  <div class="wo-num">#${idx + 1}</div>
                  <div style="flex:1;min-width:0;">
                    <div style="font-weight:700;font-size:0.95rem;color:${isDone ? 'var(--text-secondary)' : '#fff'};${isDone ? 'text-decoration:line-through;' : ''}">${esc(s.title)}</div>
                    <div style="font-size:0.78rem;color:var(--text-muted);margin-top:2px;">${esc(s.meta)}</div>
                  </div>
                  <span class="badge ${tagCls}">${tagLbl}</span>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;
  }

  function render() {
    if (!root) return;
    root.innerHTML = `
      <section class="tools-page">
        <div class="container">
          <div class="tools-header">
            <div>
              <span class="kicker"><span class="kicker-dot"></span>${tt('kicker')}</span>
              <h1>${tt('title')}</h1>
              <p>${tt('sub')}</p>
            </div>
            <button type="button" class="btn btn-surface btn-sm" data-route="home">${tt('backHome')}</button>
          </div>

          <div class="studio-tabs" role="tablist">
            <button type="button" class="studio-tab-btn ${activeTab === 'calendar' ? 'active' : ''}" data-tool-tab="calendar">${tt('tabCal')}</button>
            <button type="button" class="studio-tab-btn ${activeTab === 'radio' ? 'active' : ''}" data-tool-tab="radio">${tt('tabRadio')}</button>
            <button type="button" class="studio-tab-btn ${activeTab === 'binge' ? 'active' : ''}" data-tool-tab="binge">${tt('tabBinge')}</button>
            <button type="button" class="studio-tab-btn ${activeTab === 'watchorder' ? 'active' : ''}" data-tool-tab="watchorder">${tt('tabWo')}</button>
          </div>

          ${
            activeTab === 'calendar' ? renderCalendarTab()
            : activeTab === 'radio' ? renderRadioTab()
            : activeTab === 'binge' ? renderBingeTab()
            : renderWatchOrderTab()
          }
        </div>
      </section>
    `;

    root.querySelector('#radio-vol-slider')?.addEventListener('input', (e) => {
      radioVolume = Number(e.target.value);
      audio.volume = radioVolume;
    });

    root.querySelector('#binge-search-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      bingeQuery = root.querySelector('#binge-q-input')?.value.trim() || '';
      lookupBingeShow();
    });
    root.querySelector('#binge-q-input')?.addEventListener('input', (e) => { bingeQuery = e.target.value; });
    root.querySelector('#binge-total')?.addEventListener('change', (e) => { bingeTotal = Math.max(1, Number(e.target.value) || 1); render(); });
    root.querySelector('#binge-watched')?.addEventListener('change', (e) => { bingeWatched = Math.max(0, Number(e.target.value) || 0); render(); });
    root.querySelector('#binge-dur')?.addEventListener('change', (e) => { bingeDur = Math.max(1, Number(e.target.value) || 1); render(); });
    root.querySelector('#binge-pace')?.addEventListener('input', (e) => { bingePace = Number(e.target.value) || 1; render(); });
  }

  if (root) {
    root.addEventListener('click', (e) => {
      const tabBtn = e.target.closest('[data-tool-tab]');
      if (tabBtn) {
        activeTab = tabBtn.getAttribute('data-tool-tab');
        if (activeTab === 'calendar') ensureCalendarLoaded();
        render();
        return;
      }

      const calBtn = e.target.closest('[data-cal-day]');
      if (calBtn) { calDay = calBtn.getAttribute('data-cal-day'); render(); return; }

      if (e.target.closest('[data-radio-toggle]')) {
        if (radioPlaying) pauseRadio();
        else playCurrentRadio();
        return;
      }

      const moodBtn = e.target.closest('[data-radio-mood]');
      if (moodBtn) {
        radioMoodIdx = Number(moodBtn.getAttribute('data-radio-mood')) || 0;
        radioStreamIdx = 0;
        playCurrentRadio();
        return;
      }

      if (e.target.closest('[data-radio-next-stream]')) {
        const mood = RADIO_MOODS[radioMoodIdx];
        radioStreamIdx = (radioStreamIdx + 1) % mood.streams.length;
        if (radioPlaying) playCurrentRadio();
        else render();
        return;
      }

      const sleepBtn = e.target.closest('[data-radio-sleep]');
      if (sleepBtn) { setSleepTimer(Number(sleepBtn.getAttribute('data-radio-sleep')) || 0); return; }

      if (e.target.closest('[data-binge-skip]')) { bingeSkipOp = !bingeSkipOp; render(); return; }

      const woPick = e.target.closest('[data-wo-pick]');
      if (woPick) { activeWoId = woPick.getAttribute('data-wo-pick'); render(); return; }

      const woToggle = e.target.closest('[data-wo-toggle]');
      if (woToggle) {
        const id = woToggle.getAttribute('data-wo-toggle');
        if (woDone.has(id)) woDone.delete(id);
        else woDone.add(id);
        saveWoProgress(woDone);
        render();
      }
    });
  }

  return {
    mount() {
      render();
      if (activeTab === 'calendar') ensureCalendarLoaded();
    },
    rerender() {
      if (root?.classList.contains('active')) render();
    }
  };
}
