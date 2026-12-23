// Kuvio Studio Web · Daily Toolbox
// 1) Seasonal Release Calendar (live AniList in your local timezone + sessionStorage TTL cache)
// 2) Binge Calculator (live AniList/TVMaze lookup + Skip OP/ED + exact finish date)
// 3) Where to Continue? Bridge (embedded Anime -> Manga / LN lookup)

import { getLang } from '../i18n.js?v=24';
import { getHashParams } from '../router.js?v=24';
import { icon } from '../icons.js?v=24';
import { createBridgeController } from './bridge.js?v=24';

const CAL_CACHE_KEY = 'kuvio_cal_cache_v1';
const CAL_CACHE_TTL_MS = 30 * 60 * 1000;

function safeUrl(raw) {
  if (!raw || typeof raw !== 'string') return '';
  try {
    const u = new URL(raw, window.location.origin);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : '';
  } catch {
    return '';
  }
}

function safeColor(raw) {
  const s = String(raw || '').trim();
  return /^#[0-9a-fA-F]{3,8}$/.test(s) ? s : '#1e293b';
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 9000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

const TOOLS_STRINGS = {
  fr: {
    kicker: 'Boîte à Outils · Quotidien',
    title: 'Boîte à Outils',
    sub: 'Calendrier de la saison en heure locale, Calculateur Binge et pont « Où reprendre ? ».',
    tabCal: 'Calendrier',
    tabBinge: 'Calculateur Binge',
    tabBridge: 'Où reprendre ?',
    calLoading: 'Chargement du calendrier de la saison depuis AniList...',
    calErr: 'Impossible de charger le calendrier pour le moment.',
    calTz: (tz) => `Fuseau local : ${tz}`,
    calAll: 'Tous',
    calSearchPh: 'Filtrer un animé...',
    calSortNext: 'Prochaine sortie',
    calSortScore: 'Mieux notés',
    calEmpty: 'Aucun animé ne correspond à ce filtre.',
    daysShort: ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'],
    inTime: (d, h) => (d > 0 ? `Dans ${d}j ${h}h` : h > 0 ? `Dans ${h}h` : 'Très bientôt'),
    bingeSearchPh: 'Cherche un animé ou une série (ex. One Piece, Breaking Bad...)',
    bingeSearchBtn: 'Remplir auto',
    bingeTotalEp: 'Épisodes totaux',
    bingeWatched: 'Déjà vus',
    bingeDur: 'Durée / ép. (min)',
    bingePace: (n) => `Rythme : ${n} épisode${n > 1 ? 's' : ''} / jour`,
    bingeSkipOp: 'Passer les OP/ED (-3 min / ép.)',
    bingeTimeLeft: 'Temps restant',
    bingeDaysNeed: 'Jours nécessaires',
    bingeFinishDate: 'Date de fin estimée',
    bingeDone: 'Terminé',
    bingeDaysUnit: (d) => `${d} jour${d > 1 ? 's' : ''}`,
    bingeEpPerDay: (n) => `${n} ép./jour`,
    bingeDailyTime: (h, m) => `~${[h > 0 ? `${h}h` : '', m > 0 ? `${m}m` : ''].filter(Boolean).join(' ') || '0m'} / jour`
  },
  en: {
    kicker: 'Daily Toolbox · Everyday',
    title: 'Daily Toolbox',
    sub: 'Local-timezone seasonal calendar, Binge Calculator and Where to Continue bridge.',
    tabCal: 'Calendar',
    tabBinge: 'Binge Calculator',
    tabBridge: 'Where to Continue?',
    calLoading: 'Loading seasonal airing schedule from AniList...',
    calErr: 'Could not load the airing calendar right now.',
    calTz: (tz) => `Local timezone: ${tz}`,
    calAll: 'All',
    calSearchPh: 'Filter anime...',
    calSortNext: 'Next to air',
    calSortScore: 'Top rated',
    calEmpty: 'No airing anime match this filter.',
    daysShort: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    inTime: (d, h) => (d > 0 ? `In ${d}d ${h}h` : h > 0 ? `In ${h}h` : 'Airing soon'),
    bingeSearchPh: 'Search any anime or TV show (e.g. One Piece, Breaking Bad...)',
    bingeSearchBtn: 'Auto-Fill',
    bingeTotalEp: 'Total Episodes',
    bingeWatched: 'Already Watched',
    bingeDur: 'Min / Episode',
    bingePace: (n) => `Pace: ${n} episode${n > 1 ? 's' : ''} / day`,
    bingeSkipOp: 'Skip OP/ED (-3 min / ep)',
    bingeTimeLeft: 'Remaining Watch Time',
    bingeDaysNeed: 'Days Needed',
    bingeFinishDate: 'Estimated Finish Date',
    bingeDone: 'Completed',
    bingeDaysUnit: (d) => `${d} day${d > 1 ? 's' : ''}`,
    bingeEpPerDay: (n) => `${n} ep/day`,
    bingeDailyTime: (h, m) => `~${[h > 0 ? `${h}h` : '', m > 0 ? `${m}m` : ''].filter(Boolean).join(' ') || '0m'} / day`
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

let cachedSeasonList = null;

function readCalendarSessionCache() {
  try {
    const raw = sessionStorage.getItem(CAL_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.items)) return null;
    if (Date.now() - Number(parsed.ts || 0) > CAL_CACHE_TTL_MS) return null;
    return parsed.items.map((it) => {
      const dt = new Date(it.airingAt * 1000);
      return {
        ...it,
        dayOfWeek: dt.getDay(),
        timeStr: dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
    });
  } catch {
    return null;
  }
}

function writeCalendarSessionCache(items) {
  try {
    sessionStorage.setItem(CAL_CACHE_KEY, JSON.stringify({ ts: Date.now(), items }));
  } catch {}
}

async function fetchSeasonalCalendar() {
  if (cachedSeasonList) return cachedSeasonList;
  const fromSession = readCalendarSessionCache();
  if (fromSession) {
    cachedSeasonList = fromSession;
    return fromSession;
  }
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
  const res = await fetchWithTimeout('https://graphql.anilist.co', {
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
        cover: safeUrl(m.coverImage?.large || ''),
        color: safeColor(m.coverImage?.color),
        score: m.averageScore ? (m.averageScore / 10).toFixed(1) : '',
        siteUrl: safeUrl(m.siteUrl || ''),
        episode: m.nextAiringEpisode.episode,
        airingAt: m.nextAiringEpisode.airingAt,
        dayOfWeek: dt.getDay(),
        timeStr: dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
    })
    .sort((a, b) => a.airingAt - b.airingAt);
  cachedSeasonList = list;
  writeCalendarSessionCache(list);
  return list;
}

export function createToolsController(showToast) {
  const root = document.getElementById('route-tools');

  let activeTab = 'calendar'; // 'calendar' | 'binge' | 'bridge'
  let embeddedBridge = null;

  // 1) Calendar state
  let calItems = [];
  let calLoading = false;
  let calError = '';
  let calDay = 'ALL';
  let calQuery = '';
  let calSort = 'next'; // 'next' | 'score'
  let openCalDays = false;
  let openBingeOpt = null; // null | 'details' | 'pace'

  // 2) Binge Calculator state
  let bingeQuery = '';
  let bingeTitle = 'One Piece';
  let bingeTotal = 1122;
  let bingeWatched = 0;
  let bingeDur = 24;
  let bingePace = 4;
  let bingeSkipOp = true;
  let bingeSearching = false;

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
      if (root?.classList.contains('active') && activeTab === 'calendar') render();
    }
  }

  async function lookupBingeShow() {
    const q = bingeQuery.trim();
    if (!q) return;
    bingeSearching = true;
    render();
    try {
      const alRes = await fetchWithTimeout('https://graphql.anilist.co', {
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
          bingeTotal = Math.max(1, m.episodes || (m.nextAiringEpisode?.episode ? m.nextAiringEpisode.episode - 1 : 24));
          bingeDur = Math.max(1, m.duration || 24);
          bingeWatched = 0;
          showToast(`${bingeTitle} (${bingeTotal} ep · ${bingeDur} min)`);
          bingeSearching = false;
          render();
          return;
        }
      }
      const tvRes = await fetchWithTimeout(`https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(q)}&embed=episodes`);
      if (tvRes.ok) {
        const s = await tvRes.json();
        if (s && s.name) {
          bingeTitle = s.name;
          bingeTotal = Math.max(1, s._embedded?.episodes?.length || 20);
          bingeDur = Math.max(1, s.averageRuntime || s.runtime || 45);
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
    const dayOrder = [1, 2, 3, 4, 5, 6, 0];

    if (calLoading) {
      return `<div class="match-center-card"><p class="tools-inline-status" style="color:var(--amber-300);font-weight:700;">${icon('clock', { size: 15 })} ${tt('calLoading')}</p></div>`;
    }
    if (calError) {
      return `<div class="match-center-card"><p style="color:#fca5a5;">${esc(calError)}</p></div>`;
    }

    const qNorm = calQuery.trim().toLowerCase();
    const byDay = calDay === 'ALL' ? calItems : calItems.filter((it) => it.dayOfWeek === Number(calDay));
    const filtered = (qNorm ? byDay.filter((it) => it.title.toLowerCase().includes(qNorm)) : [...byDay]);
    if (calSort === 'score') {
      filtered.sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0) || a.airingAt - b.airingAt);
    } else {
      filtered.sort((a, b) => a.airingAt - b.airingAt);
    }
    const nowSec = Math.floor(Date.now() / 1000);

    const activeDayLabel = calDay === 'ALL'
      ? `${tt('calAll')} (${calItems.length})`
      : `${days[Number(calDay)]} (${calItems.filter((x) => x.dayOfWeek === Number(calDay)).length})`;

    return `
      <div class="opt-bar" style="justify-content:space-between;">
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;">
          <button type="button" class="opt-pill ${openCalDays ? 'open' : ''} ${calDay !== 'ALL' ? 'is-custom' : ''}" data-cal-toggle-days aria-expanded="${openCalDays}">
            <span class="opt-pill-label">${getLang() === 'fr' ? 'Jour' : 'Day'}</span>
            <span class="opt-pill-val">${esc(activeDayLabel)}</span>
            ${icon('chevronDown', { size: 13, cls: 'opt-pill-chev' })}
          </button>
          <button type="button" class="opt-pill ${calSort === 'score' ? 'is-custom' : ''}" data-cal-sort="${calSort === 'score' ? 'next' : 'score'}">
            <span class="opt-pill-label">${getLang() === 'fr' ? 'Tri' : 'Sort'}</span>
            <span class="opt-pill-val">${calSort === 'score' ? tt('calSortScore') : tt('calSortNext')}</span>
          </button>
        </div>
        <div class="cal-controls-right">
          <input type="text" id="cal-search-input" class="cal-search-input" value="${esc(calQuery)}" placeholder="${tt('calSearchPh')}" autocomplete="off" />
        </div>
      </div>

      ${openCalDays ? `
        <div class="opt-panel">
          <div class="cal-days-bar" style="margin-bottom:0;">
            <button type="button" class="cal-day-btn ${calDay === 'ALL' ? 'active' : ''}" data-cal-day="ALL">
              <span>${tt('calAll')}</span>
              <span class="cal-day-count">${calItems.length}</span>
            </button>
            ${dayOrder.map((dIdx) => {
              const count = calItems.filter((x) => x.dayOfWeek === dIdx).length;
              return `
                <button type="button" class="cal-day-btn ${String(calDay) === String(dIdx) ? 'active' : ''}" data-cal-day="${dIdx}">
                  ${dIdx === todayIdx ? '<span class="cal-today-dot" aria-hidden="true"></span>' : ''}
                  <span>${days[dIdx]}</span>
                  <span class="cal-day-count">${count}</span>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      ` : ''}

      <p class="cal-tz-label" style="margin-bottom:12px;">${icon('globe', { size: 13 })} <span>${esc(tt('calTz', tz))}</span></p>

      ${filtered.length ? `
      <div class="cal-grid">
        ${filtered.map((it) => {
          const diffSec = Math.max(0, it.airingAt - nowSec);
          const d = Math.floor(diffSec / 86400);
          const h = Math.floor((diffSec % 86400) / 3600);
          const href = safeUrl(it.siteUrl);
          const cover = safeUrl(it.cover);
          return `
            <a href="${esc(href || '#')}" ${href ? 'target="_blank" rel="noopener noreferrer"' : ''} class="cal-card">
              <div class="cal-poster" style="background:${safeColor(it.color)}">
                ${cover ? `<img src="${esc(cover)}" alt="" loading="lazy" />` : ''}
              </div>
              <div style="min-width:0;">
                <div style="font-weight:800;font-size:0.94rem;line-height:1.25;color:var(--text-primary);">${esc(it.title)}</div>
                <div style="margin-top:6px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
                  <span class="badge badge-amber">Ep. ${esc(it.episode)}</span>
                  <span class="cal-time-meta">${days[it.dayOfWeek]} · ${esc(it.timeStr)}</span>
                </div>
                <div class="cal-countdown-meta">
                  <span>${tt('inTime', d, h)}</span>${it.score ? ` · <span class="cal-score-inline">${icon('star', { size: 12 })} ${esc(it.score)}</span>` : ''}
                </div>
              </div>
            </a>
          `;
        }).join('')}
      </div>
      ` : `<div class="match-center-card"><p style="color:var(--text-secondary);">${tt('calEmpty')}</p></div>`}
    `;
  }

  function renderBingeTab() {
    const safeTotal = Math.max(0, Math.floor(Number.isFinite(Number(bingeTotal)) ? Number(bingeTotal) : 0));
    const safeWatched = Math.max(0, Math.floor(Number.isFinite(Number(bingeWatched)) ? Number(bingeWatched) : 0));
    const safeDur = Math.max(1, Math.floor(Number.isFinite(Number(bingeDur)) ? Number(bingeDur) : 1));
    const safePace = Math.max(1, Math.floor(Number.isFinite(Number(bingePace)) ? Number(bingePace) : 1));

    const remEp = Math.max(0, safeTotal - safeWatched);
    const effDur = Math.max(1, safeDur - (bingeSkipOp && safeDur >= 10 ? 3 : 0));
    const totalMins = remEp * effDur;
    const hours = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    const daysNeeded = remEp > 0 ? Math.ceil(remEp / safePace) : 0;
    const finishDate = new Date(Date.now() + daysNeeded * 86400000);
    const finishStr = remEp === 0
      ? tt('bingeDone')
      : finishDate.toLocaleDateString(getLang() === 'fr' ? 'fr-FR' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric' });
    const dailyMins = remEp > 0 ? safePace * effDur : 0;
    const dailyH = Math.floor(dailyMins / 60);
    const dailyM = dailyMins % 60;

    return `
      <div class="binge-shell">
        <form class="bridge-search-bar" id="binge-search-form" style="margin-bottom:14px;">
          ${icon('search', { size: 18, cls: 'bridge-search-ico' })}
          <input type="text" id="binge-q-input" class="bridge-search-input" value="${esc(bingeQuery)}" placeholder="${tt('bingeSearchPh')}" />
          <button type="submit" class="btn btn-amber-solid btn-sm" ${bingeSearching ? 'disabled' : ''}>${bingeSearching ? '...' : tt('bingeSearchBtn')}</button>
        </form>

        <div style="font-family:var(--font-display);font-size:1.3rem;font-weight:800;color:var(--amber-300);margin-bottom:12px;">${esc(bingeTitle)}</div>

        <div class="opt-bar">
          <button type="button" class="opt-pill ${openBingeOpt === 'details' ? 'open' : ''}" data-binge-opt="details" aria-expanded="${openBingeOpt === 'details'}">
            <span class="opt-pill-label">${getLang() === 'fr' ? 'Détails' : 'Details'}</span>
            <span class="opt-pill-val">${safeTotal} ep · ${safeDur} min</span>
            ${icon('chevronDown', { size: 13, cls: 'opt-pill-chev' })}
          </button>
          <button type="button" class="opt-pill ${openBingeOpt === 'pace' ? 'open' : ''} ${safePace !== 4 ? 'is-custom' : ''}" data-binge-opt="pace" aria-expanded="${openBingeOpt === 'pace'}">
            <span class="opt-pill-label">${getLang() === 'fr' ? 'Rythme' : 'Pace'}</span>
            <span class="opt-pill-val">${safePace} ep/${getLang() === 'fr' ? 'j' : 'd'}</span>
            ${icon('chevronDown', { size: 13, cls: 'opt-pill-chev' })}
          </button>
          <button type="button" class="opt-pill ${bingeSkipOp ? 'is-custom' : ''}" data-binge-skip>
            <span class="opt-pill-label">Skip OP/ED</span>
            <span class="opt-pill-val">${bingeSkipOp ? (getLang() === 'fr' ? 'Activé' : 'On') : (getLang() === 'fr' ? 'Off' : 'Off')}</span>
          </button>
        </div>

        ${openBingeOpt === 'details' ? `
          <div class="opt-panel">
            <div class="binge-inputs-grid" style="margin-top:0;">
              <div class="binge-field">
                <label for="binge-total">${tt('bingeTotalEp')}</label>
                <input type="number" id="binge-total" class="match-input" min="0" max="5000" value="${safeTotal}" />
              </div>
              <div class="binge-field">
                <label for="binge-watched">${tt('bingeWatched')}</label>
                <input type="number" id="binge-watched" class="match-input" min="0" max="5000" value="${safeWatched}" />
              </div>
              <div class="binge-field">
                <label for="binge-dur">${tt('bingeDur')}</label>
                <input type="number" id="binge-dur" class="match-input" min="1" max="300" value="${safeDur}" />
              </div>
            </div>
          </div>
        ` : ''}

        ${openBingeOpt === 'pace' ? `
          <div class="opt-panel">
            <div style="font-size:0.88rem;font-weight:700;margin-bottom:8px;">${tt('bingePace', safePace)}</div>
            <input type="range" id="binge-pace" min="1" max="15" step="1" value="${safePace}" style="width:100%;accent-color:#f5b841;" />
          </div>
        ` : ''}

        <div class="binge-result-banner">
          <div>
            <div class="dna-kpi-lbl">${tt('bingeTimeLeft')}</div>
            <div class="binge-big">${hours}h${mins > 0 ? ` ${mins}m` : ''}</div>
            <div class="binge-sub-meta">${remEp} ep · ${effDur} min/ep</div>
          </div>
          <div>
            <div class="dna-kpi-lbl">${tt('bingeDaysNeed')}</div>
            <div class="binge-big">${tt('bingeDaysUnit', daysNeeded)}</div>
            <div class="binge-sub-meta">${tt('bingeEpPerDay', safePace)}</div>
          </div>
          <div>
            <div class="dna-kpi-lbl">${tt('bingeFinishDate')}</div>
            <div class="binge-big" style="font-size:1.55rem;">${esc(finishStr)}</div>
            <div class="binge-sub-meta" style="color:#6ee7b7;">${tt('bingeDailyTime', dailyH, dailyM)}</div>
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
          </div>

          <div class="studio-tabs" role="tablist">
            <button type="button" class="studio-tab-btn ${activeTab === 'calendar' ? 'active' : ''}" data-tool-tab="calendar">${icon('calendar', { size: 15 })} ${tt('tabCal')}</button>
            <button type="button" class="studio-tab-btn ${activeTab === 'binge' ? 'active' : ''}" data-tool-tab="binge">${icon('clock', { size: 15 })} ${tt('tabBinge')}</button>
            <button type="button" class="studio-tab-btn ${activeTab === 'bridge' ? 'active' : ''}" data-tool-tab="bridge">${icon('book', { size: 15 })} ${tt('tabBridge')}</button>
          </div>

          ${
            activeTab === 'calendar' ? renderCalendarTab()
            : activeTab === 'binge' ? renderBingeTab()
            : '<div id="tools-bridge-host"></div>'
          }
        </div>
      </section>
    `;

    if (activeTab === 'bridge') {
      const host = root.querySelector('#tools-bridge-host');
      if (host) {
        embeddedBridge = createBridgeController(showToast, { container: host, embedded: true });
        embeddedBridge.mount();
      }
      return;
    }

    const calIn = root.querySelector('#cal-search-input');
    if (calIn) {
      calIn.addEventListener('input', (e) => {
        const pos = e.target.selectionStart;
        calQuery = e.target.value;
        render();
        const next = root.querySelector('#cal-search-input');
        if (next) {
          next.focus();
          if (pos !== null) { try { next.setSelectionRange(pos, pos); } catch {} }
        }
      });
    }

    root.querySelector('#binge-search-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      bingeQuery = root.querySelector('#binge-q-input')?.value.trim() || '';
      lookupBingeShow();
    });
    root.querySelector('#binge-q-input')?.addEventListener('input', (e) => { bingeQuery = e.target.value; });
    root.querySelector('#binge-total')?.addEventListener('change', (e) => {
      const raw = e.target.value.trim();
      const val = raw === '' ? 0 : Number(raw);
      bingeTotal = Number.isFinite(val) ? Math.max(0, Math.min(5000, Math.floor(val))) : 0;
      render();
    });
    root.querySelector('#binge-watched')?.addEventListener('change', (e) => {
      const raw = e.target.value.trim();
      const val = raw === '' ? 0 : Number(raw);
      bingeWatched = Number.isFinite(val) ? Math.max(0, Math.min(5000, Math.floor(val))) : 0;
      render();
    });
    root.querySelector('#binge-dur')?.addEventListener('change', (e) => {
      const raw = e.target.value.trim();
      const val = raw === '' ? 1 : Number(raw);
      bingeDur = Number.isFinite(val) ? Math.max(1, Math.min(300, Math.floor(val))) : 1;
      render();
    });
    root.querySelector('#binge-pace')?.addEventListener('input', (e) => {
      const val = Number(e.target.value);
      bingePace = Number.isFinite(val) ? Math.max(1, Math.min(15, Math.floor(val))) : 1;
      render();
    });
  }

  window.addEventListener('kuvio:open-submode', (e) => {
    const { route, mode } = e.detail || {};
    if (route !== 'tools') return;
    const mapped = ['calendar', 'binge', 'bridge'].includes(mode) ? mode : null;
    if (!mapped) return;
    activeTab = mapped;
    if (activeTab === 'calendar') ensureCalendarLoaded();
    render();
  });

  if (root) {
    root.addEventListener('click', (e) => {
      const tabBtn = e.target.closest('[data-tool-tab]');
      if (tabBtn) {
        activeTab = tabBtn.getAttribute('data-tool-tab');
        if (activeTab === 'calendar') ensureCalendarLoaded();
        render();
        return;
      }

      if (e.target.closest('[data-cal-toggle-days]')) { openCalDays = !openCalDays; render(); return; }

      const calBtn = e.target.closest('[data-cal-day]');
      if (calBtn) { calDay = calBtn.getAttribute('data-cal-day'); openCalDays = false; render(); return; }

      const sortBtn = e.target.closest('[data-cal-sort]');
      if (sortBtn) { calSort = sortBtn.getAttribute('data-cal-sort') === 'score' ? 'score' : 'next'; render(); return; }

      const bingeOptBtn = e.target.closest('[data-binge-opt]');
      if (bingeOptBtn) {
        const key = bingeOptBtn.getAttribute('data-binge-opt');
        openBingeOpt = openBingeOpt === key ? null : key;
        render();
        return;
      }

      if (e.target.closest('[data-binge-skip]')) { bingeSkipOp = !bingeSkipOp; render(); }
    });
  }

  return {
    mount(forceTab = null) {
      const params = getHashParams();
      const paramTab = params.get('tab');
      if (forceTab && ['calendar', 'binge', 'bridge'].includes(forceTab)) {
        activeTab = forceTab;
      } else if (paramTab && ['calendar', 'binge', 'bridge'].includes(paramTab)) {
        activeTab = paramTab;
      } else if (params.get('q')) {
        activeTab = 'bridge';
      }
      render();
      if (activeTab === 'calendar') ensureCalendarLoaded();
    },
    rerender() {
      if (root?.classList.contains('active')) render();
    }
  };
}
