// Kuvio Studio Web — Daily Toolbox (Phase 5B Streamlined)
// 1) Seasonal Release Calendar (live AniList in your local timezone)
// 2) Binge Calculator (live AniList/TVMaze lookup + Skip OP/ED + exact finish date)
// 3) Where to Continue? Bridge (embedded Anime -> Manga / LN lookup, 76+ verified + live AniList)

import { getLang } from '../i18n.js?v=18';
import { getHashParams } from '../router.js?v=18';
import { createBridgeController } from './bridge.js?v=18';

const TOOLS_STRINGS = {
  fr: {
    kicker: 'Boîte à Outils · Quotidien',
    title: 'Boîte à Outils',
    sub: 'Calendrier des sorties de la saison dans ton fuseau horaire, Calculateur de Binge et pont « Où reprendre ? » après un animé.',
    tabCal: '📅 Calendrier Saison',
    tabBinge: '⏱️ Calculateur Binge',
    tabBridge: '📖 Où reprendre ?',
    calLoading: 'Chargement du calendrier de la saison en direct depuis AniList...',
    calErr: 'Impossible de charger le calendrier pour le moment.',
    calTz: (tz) => `Horaires convertis dans ton fuseau : ${tz}`,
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
    bingeSkipOp: 'Passer les OP/ED (-3 min par épisode)',
    bingeTimeLeft: 'Temps restant',
    bingeDaysNeed: 'Jours nécessaires',
    bingeFinishDate: 'Date de fin estimée',
    bingeDaysUnit: (d) => `${d} jour${d > 1 ? 's' : ''}`,
    bingeEpPerDay: (n) => `${n} ép./jour`,
    bingeDailyTime: (h, m) => `~${[h > 0 ? `${h}h` : '', m > 0 ? `${m}m` : ''].filter(Boolean).join(' ') || '0m'} / jour`,
    backHome: '← Accueil'
  },
  en: {
    kicker: 'Daily Toolbox · Everyday',
    title: 'Daily Toolbox',
    sub: 'Live seasonal airing calendar in your local timezone, Binge Calculator and spoiler-free Anime-to-Manga continuation bridge.',
    tabCal: '📅 Seasonal Calendar',
    tabBinge: '⏱️ Binge Calculator',
    tabBridge: '📖 Where to Continue?',
    calLoading: 'Loading live seasonal airing schedule from AniList...',
    calErr: 'Could not load the airing calendar right now.',
    calTz: (tz) => `Converted to your local timezone: ${tz}`,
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
    bingeSkipOp: 'Skip OP/ED (-3 min per episode)',
    bingeTimeLeft: 'Remaining Watch Time',
    bingeDaysNeed: 'Days Needed',
    bingeFinishDate: 'Estimated Finish Date',
    bingeDaysUnit: (d) => `${d} day${d > 1 ? 's' : ''}`,
    bingeEpPerDay: (n) => `${n} ep/day`,
    bingeDailyTime: (h, m) => `~${[h > 0 ? `${h}h` : '', m > 0 ? `${m}m` : ''].filter(Boolean).join(' ') || '0m'} / day`,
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
        dayOfWeek: dt.getDay(),
        timeStr: dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
    })
    .sort((a, b) => a.airingAt - b.airingAt);
  cachedSeasonList = list;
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
    const dayOrder = [1, 2, 3, 4, 5, 6, 0];

    if (calLoading) {
      return `<div class="match-center-card"><p style="color:var(--amber-300);font-weight:700;">⏳ ${tt('calLoading')}</p></div>`;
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

    return `
      <div class="cal-top-row">
        <p style="font-size:0.84rem;color:var(--text-muted);margin:0;">🌍 ${tt('calTz', tz)}</p>
        <div class="cal-controls-right">
          <input type="text" id="cal-search-input" class="cal-search-input" value="${esc(calQuery)}" placeholder="${tt('calSearchPh')}" autocomplete="off" />
          <div class="daily-run-toggle">
            <button type="button" class="daily-run-btn ${calSort === 'next' ? 'active' : ''}" data-cal-sort="next">${tt('calSortNext')}</button>
            <button type="button" class="daily-run-btn ${calSort === 'score' ? 'active' : ''}" data-cal-sort="score">${tt('calSortScore')}</button>
          </div>
        </div>
      </div>

      <div class="cal-days-bar">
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

      ${filtered.length ? `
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
      ` : `<div class="match-center-card"><p style="color:var(--text-secondary);">${tt('calEmpty')}</p></div>`}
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
    const dailyMins = Math.max(1, Number(bingePace)) * effDur;
    const dailyH = Math.floor(dailyMins / 60);
    const dailyM = dailyMins % 60;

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
            <div style="font-size:0.78rem;color:var(--text-muted);">${tt('bingeEpPerDay', bingePace)}</div>
          </div>
          <div>
            <div class="dna-kpi-lbl">${tt('bingeFinishDate')}</div>
            <div class="binge-big" style="font-size:1.55rem;">${finishStr}</div>
            <div style="font-size:0.78rem;color:#6ee7b7;">${tt('bingeDailyTime', dailyH, dailyM)}</div>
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
            <button type="button" class="studio-tab-btn ${activeTab === 'binge' ? 'active' : ''}" data-tool-tab="binge">${tt('tabBinge')}</button>
            <button type="button" class="studio-tab-btn ${activeTab === 'bridge' ? 'active' : ''}" data-tool-tab="bridge">${tt('tabBridge')}</button>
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

      const sortBtn = e.target.closest('[data-cal-sort]');
      if (sortBtn) { calSort = sortBtn.getAttribute('data-cal-sort') === 'score' ? 'score' : 'next'; render(); return; }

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
