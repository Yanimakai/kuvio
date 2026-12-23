// Kuvio Studio Web - Interactive Live Extension Preview Widget in Hero
import { t } from './i18n.js?v=26';
import { icon } from './icons.js?v=26';

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeHttpUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : '';
  } catch {
    return '';
  }
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

const DEMO_ITEMS = [
  {
    id: 'tog',
    cat: 'manga',
    anilistId: 85143,
    anilistType: 'MANGA',
    title: 'Tower of God',
    meta: 'MANHWA · webtoons.com',
    time: '3m',
    prog: 'Ch. 652 · 84%',
    resumeNote: 'Ch. 652 (scroll 84%)',
    watchUrl: 'https://www.webtoons.com/en/fantasy/tower-of-god/list?title_no=95',
    done: false,
    coverUrl: '',
    coverText: 'TOG',
    coverBg: 'linear-gradient(155deg, #1d3557 0%, #457b9d 55%, #f5b841 100%)'
  },
  {
    id: 'vinland',
    cat: 'anime',
    anilistId: 136430,
    anilistType: 'ANIME',
    title: 'Vinland Saga',
    meta: 'ANIME · Season 2',
    time: '18m',
    prog: 'Ep. 24',
    resumeNote: 'Ep. 24 (Completed)',
    watchUrl: 'https://www.crunchyroll.com/series/GEXH3WKK0/vinland-saga',
    done: true,
    hasBridge: true,
    coverUrl: '',
    coverText: 'VS',
    coverBg: 'linear-gradient(155deg, #3b2314 0%, #8c4a1c 58%, #f5b841 100%)'
  },
  {
    id: 'severance',
    cat: 'series',
    tvmazeId: 44933,
    title: 'Severance',
    meta: 'TV SHOW · S2',
    time: '1h',
    prog: 'Ep. 7 · 31:40',
    resumeNote: 'S2 Ep. 7 (31:40 / 48:12)',
    watchUrl: 'https://tv.apple.com/show/severance/umc.cmc.1srk2goyh2q2zdxcx605w8vtx',
    done: false,
    coverUrl: '',
    coverText: 'SEV',
    coverBg: 'linear-gradient(155deg, #0f172a 0%, #1e3a5f 60%, #38bdf8 100%)'
  },
  {
    id: 'eleceed',
    cat: 'manga',
    anilistId: 106929,
    anilistType: 'MANGA',
    title: 'Eleceed',
    meta: 'MANHWA · scan-manga',
    time: '2h',
    prog: 'Ch. 425 · 77%',
    resumeNote: 'Ch. 425 (scroll 77%)',
    watchUrl: 'https://www.webtoons.com/en/action/eleceed/list?title_no=1571',
    done: false,
    coverUrl: '',
    coverText: 'ELC',
    coverBg: 'linear-gradient(155deg, #134e4a 0%, #0ea5e9 65%, #fde047 100%)'
  },
  {
    id: 'frieren',
    cat: 'anime',
    anilistId: 154587,
    anilistType: 'ANIME',
    title: "Frieren: Beyond Journey's End",
    meta: 'ANIME · Season 1',
    time: '4h',
    prog: 'Ep. 28',
    resumeNote: 'Ep. 28 (Completed)',
    watchUrl: 'https://www.crunchyroll.com/series/GG5H5XQX4/frieren-beyond-journeys-end',
    done: true,
    hasBridge: true,
    coverUrl: '',
    coverText: 'FRI',
    coverBg: 'linear-gradient(155deg, #1e293b 0%, #6366f1 55%, #e2e8f0 100%)'
  }
];

const AGENDA_COVERS = {
  onepiece: { anilistId: 21, url: '' },
  sololeveling: { anilistId: 176496, url: '' }
};

async function hydrateDemoCovers(onLoaded) {
  try {
    const anilistIds = [
      ...DEMO_ITEMS.filter((i) => i.anilistId).map((i) => i.anilistId),
      AGENDA_COVERS.onepiece.anilistId,
      AGENDA_COVERS.sololeveling.anilistId
    ];
    const query = `query ($ids: [Int]) { Page(perPage: 20) { media(id_in: $ids) { id coverImage { medium large } } } }`;
    const [aniRes, tvRes] = await Promise.allSettled([
      fetchWithTimeout('https://graphql.anilist.co', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ query, variables: { ids: anilistIds } })
      }).then((r) => (r.ok ? r.json() : null)),
      fetchWithTimeout('https://api.tvmaze.com/shows/44933').then((r) => (r.ok ? r.json() : null))
    ]);

    if (aniRes.status === 'fulfilled' && aniRes.value?.data?.Page?.media) {
      const map = new Map(aniRes.value.data.Page.media.map((m) => [m.id, m.coverImage?.large || m.coverImage?.medium || '']));
      DEMO_ITEMS.forEach((item) => {
        if (item.anilistId && map.get(item.anilistId)) item.coverUrl = map.get(item.anilistId);
      });
      if (map.get(AGENDA_COVERS.onepiece.anilistId)) AGENDA_COVERS.onepiece.url = map.get(AGENDA_COVERS.onepiece.anilistId);
      if (map.get(AGENDA_COVERS.sololeveling.anilistId)) AGENDA_COVERS.sololeveling.url = map.get(AGENDA_COVERS.sololeveling.anilistId);
    }

    if (tvRes.status === 'fulfilled' && tvRes.value?.image?.medium) {
      const sev = DEMO_ITEMS.find((i) => i.id === 'severance');
      if (sev) sev.coverUrl = tvRes.value.image.medium;
    }

    onLoaded();
  } catch {
    // Graceful gradient fallback remains visible
  }
}

function renderCoverBox(url, bg, text) {
  const safeUrl = url ? safeHttpUrl(url) : '';
  if (safeUrl) {
    return `<div class="demo-cover has-img" style="background:${bg}"><img src="${esc(safeUrl)}" alt="" loading="lazy" /></div>`;
  }
  return `<div class="demo-cover" style="background:${bg}">${esc(text)}</div>`;
}

export function initDemoWidget(showToast) {
  const root = document.getElementById('live-demo-body');
  if (!root) return () => {};

  let activeTab = 'library';
  let activeCat = 'all';
  let bridgeOpenFor = null;
  let activeResumeCard = null;

  function render() {
    document.querySelectorAll('[data-demo-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-demo-tab') === activeTab);
    });

    if (activeTab === 'library') {
      const filtered = DEMO_ITEMS.filter((it) => activeCat === 'all' || it.cat === activeCat).slice(0, 3);
      root.innerHTML = `
        <div class="demo-cats">
          ${[
            ['all', t('demoCatAll')],
            ['manga', t('demoCatManga')],
            ['anime', t('demoCatAnime')],
            ['series', t('demoCatSeries')]
          ]
            .map(
              ([id, label]) =>
                `<button type="button" class="demo-cat-btn ${activeCat === id ? 'active' : ''}" data-demo-cat="${id}">${label}</button>`
            )
            .join('')}
        </div>
        <div class="demo-list">
          ${filtered
            .map(
              (item) => `
            <div class="demo-card ${activeResumeCard === item.id ? 'is-resumed' : ''}">
              ${renderCoverBox(item.coverUrl, item.coverBg, item.coverText)}
              <div class="demo-card-main">
                <div class="demo-card-head">
                  <div class="demo-card-title">${esc(item.title)}</div>
                  <span class="demo-prog ${item.done ? 'done' : ''}">${esc(item.prog)}${item.done ? ` ${icon('check', { size: 11 })}` : ''}</span>
                </div>
                <div class="demo-meta">
                  <span>${esc(item.meta)}</span>
                  <span>${esc(item.time)}</span>
                </div>
                <div class="demo-actions-row">
                  <button type="button" class="demo-resume-btn" data-demo-resume="${esc(item.id)}">${esc(t('demoResume'))}</button>
                  ${
                    item.hasBridge
                      ? `<button type="button" class="demo-mini-btn bridge" data-demo-bridge="${esc(item.id)}">${esc(t('demoBridgeBtn'))}</button>`
                      : ''
                  }
                </div>
              </div>
            </div>
            ${
              bridgeOpenFor === item.id
                ? `<div class="demo-bridge-pop"><span><strong>${esc(item.title)}:</strong> ${esc(t('demoBridgeHint'))}</span><button type="button" class="demo-mini-btn" data-demo-bridge-close aria-label="Close">${icon('x', { size: 13 })}</button></div>`
                : ''
            }
          `
            )
            .join('')}
        </div>
      `;
    } else if (activeTab === 'agenda') {
      const sev = DEMO_ITEMS.find((i) => i.id === 'severance');
      root.innerHTML = `
        <div class="demo-list">
          <div style="font-size:0.68rem;font-weight:700;letter-spacing:0.07em;color:var(--green-400);margin:2px 0;">${t('demoAgendaReady')}</div>
          <div class="demo-card">
            ${renderCoverBox(AGENDA_COVERS.onepiece.url, 'linear-gradient(155deg,#1d4ed8,#f59e0b)', 'OP')}
            <div class="demo-card-main">
              <div class="demo-card-head">
                <div class="demo-card-title">One Piece</div>
                <span class="demo-prog done">Ep. 1180</span>
              </div>
              <div class="demo-meta"><span>ANIME · Sunday</span><span style="color:var(--green-400);font-weight:600">New</span></div>
              <div class="demo-actions-row">
                <button type="button" class="demo-resume-btn" data-demo-resume="onepiece">${t('demoResume')}</button>
              </div>
            </div>
          </div>
          <div style="font-size:0.68rem;font-weight:700;letter-spacing:0.07em;color:var(--text-muted);margin:6px 0 2px;">${t('demoAgendaSoon')}</div>
          <div class="demo-card">
            ${renderCoverBox(AGENDA_COVERS.sololeveling.url, 'linear-gradient(155deg,#4c1d95,#ec4899)', 'SL')}
            <div class="demo-card-main">
              <div class="demo-card-head">
                <div class="demo-card-title">Solo Leveling</div>
                <span class="demo-prog">Sat · 18:30</span>
              </div>
              <div class="demo-meta"><span>ANIME · Ep. 13</span><span style="color:var(--amber-300)">in 2d 4h</span></div>
            </div>
          </div>
          <div class="demo-card">
            ${renderCoverBox(sev?.coverUrl || '', 'linear-gradient(155deg,#0f172a,#38bdf8)', 'SEV')}
            <div class="demo-card-main">
              <div class="demo-card-head">
                <div class="demo-card-title">Severance</div>
                <span class="demo-prog">Fri · 09:00</span>
              </div>
              <div class="demo-meta"><span>TV SHOW · S2 Ep. 8</span><span style="color:var(--amber-300)">in 1d 11h</span></div>
            </div>
          </div>
        </div>
      `;
    } else {
      const bars = [
        ['M', 24, true],
        ['T', 44, true],
        ['W', 32, true],
        ['T', 76, false],
        ['F', 48, true],
        ['S', 100, false],
        ['S', 64, false],
        ['M', 36, true],
        ['T', 58, true],
        ['W', 84, false]
      ];
      root.innerHTML = `
        <div class="demo-list">
          <div class="demo-stats-grid">
            <div class="demo-stat-box">
              <div class="demo-stat-val">169</div>
              <div class="demo-stat-lbl">${t('demoStatsWorks')}</div>
            </div>
            <div class="demo-stat-box">
              <div class="demo-stat-val">4,613</div>
              <div class="demo-stat-lbl">${t('demoStatsEps')}</div>
            </div>
            <div class="demo-stat-box">
              <div class="demo-stat-val amber">8.4/10</div>
              <div class="demo-stat-lbl">AVG</div>
            </div>
          </div>
          <div class="demo-time-strip">
            <span>${icon('clock', { size: 13 })} ${esc(t('demoStatsHours'))}</span>
            <strong>~1,850 h (77.1 d)</strong>
          </div>
          <div class="demo-records-row">
            <div class="demo-record-chip">
              <span>STREAK</span>
              <strong>${icon('flame', { size: 13 })} 12d</strong>
            </div>
            <div class="demo-record-chip amber">
              <span>${icon('trophy', { size: 13 })} RECORD</span>
              <strong>4h 20 · Sat</strong>
            </div>
          </div>
          <div class="demo-bars">
            <div class="demo-bars-title">
              <span>${t('demoStatsChart')}</span>
              <span style="color:var(--amber-300)">${t('demoStatsRecord')}</span>
            </div>
            <div class="demo-bars-row ten">
              ${bars
                .map(
                  ([day, pct, muted]) => `
                <div class="demo-bar-col">
                  <div class="demo-bar-fill ${muted ? 'muted' : ''}" style="height:${pct}%"></div>
                  <span class="demo-bar-day">${day}</span>
                </div>
              `
                )
                .join('')}
            </div>
          </div>
        </div>
      `;
    }
  }

  document.querySelectorAll('[data-demo-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTab = btn.getAttribute('data-demo-tab');
      bridgeOpenFor = null;
      render();
    });
  });

  root.addEventListener('click', (e) => {
    const catBtn = e.target.closest('[data-demo-cat]');
    if (catBtn) {
      activeCat = catBtn.getAttribute('data-demo-cat');
      bridgeOpenFor = null;
      render();
      return;
    }
    const bridgeBtn = e.target.closest('[data-demo-bridge]');
    if (bridgeBtn) {
      const id = bridgeBtn.getAttribute('data-demo-bridge');
      bridgeOpenFor = bridgeOpenFor === id ? null : id;
      render();
      return;
    }
    if (e.target.closest('[data-demo-bridge-close]')) {
      bridgeOpenFor = null;
      render();
      return;
    }
    const resumeBtn = e.target.closest('[data-demo-resume]');
    if (resumeBtn) {
      const id = resumeBtn.getAttribute('data-demo-resume');
      const item = DEMO_ITEMS.find((i) => i.id === id);
      const targetUrl = item?.watchUrl || 'https://www.crunchyroll.com/series/GRMG8ZQZR/one-piece';
      activeResumeCard = id;
      render();
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
      showToast(
        item
          ? `${t('demoToastResume')} "${item.title}" · ${item.resumeNote}`
          : `${t('demoToastResume')} "One Piece · Ep. 1180"`
      );
      setTimeout(() => {
        if (activeResumeCard === id) {
          activeResumeCard = null;
          render();
        }
      }, 1500);
    }
  });

  render();
  hydrateDemoCovers(render);
  return render;
}
