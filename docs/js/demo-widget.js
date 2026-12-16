// Kuvio Studio Web — Interactive Live Extension Preview Widget in Hero
import { t } from './i18n.js';

const DEMO_ITEMS = [
  {
    id: 'tog',
    cat: 'manga',
    title: 'Tower of God',
    meta: 'MANHWA · webtoons.com',
    time: '3m',
    prog: 'Ch. 652 · 84%',
    done: false,
    coverText: 'TOG',
    coverBg: 'linear-gradient(155deg, #1d3557 0%, #457b9d 55%, #f5b841 100%)'
  },
  {
    id: 'vinland',
    cat: 'anime',
    title: 'Vinland Saga',
    meta: 'ANIME · Season 2',
    time: '18m',
    prog: 'Ep. 24 ✓',
    done: true,
    hasBridge: true,
    coverText: 'VS',
    coverBg: 'linear-gradient(155deg, #3b2314 0%, #8c4a1c 58%, #f5b841 100%)'
  },
  {
    id: 'dune',
    cat: 'series',
    title: 'Severance',
    meta: 'TV SHOW · S2',
    time: '1h',
    prog: 'Ep. 7 · 31:40',
    done: false,
    coverText: 'SEV',
    coverBg: 'linear-gradient(155deg, #0f172a 0%, #1e3a5f 60%, #38bdf8 100%)'
  },
  {
    id: 'eleceed',
    cat: 'manga',
    title: 'Eleceed',
    meta: 'MANHWA · scan-manga',
    time: '2h',
    prog: 'Ch. 425 · 77%',
    done: false,
    coverText: 'ELC',
    coverBg: 'linear-gradient(155deg, #134e4a 0%, #0ea5e9 65%, #fde047 100%)'
  },
  {
    id: 'frieren',
    cat: 'anime',
    title: 'Frieren: Beyond Journey\'s End',
    meta: 'ANIME · Season 1',
    time: '4h',
    prog: 'Ep. 28 ✓',
    done: true,
    hasBridge: true,
    coverText: 'FRI',
    coverBg: 'linear-gradient(155deg, #1e293b 0%, #6366f1 55%, #e2e8f0 100%)'
  }
];

export function initDemoWidget(showToast) {
  const root = document.getElementById('live-demo-body');
  if (!root) return () => {};

  let activeTab = 'library';
  let activeCat = 'all';
  let bridgeOpenFor = null;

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
            <div class="demo-card">
              <div class="demo-cover" style="background:${item.coverBg}">${item.coverText}</div>
              <div class="demo-card-main">
                <div class="demo-card-head">
                  <div class="demo-card-title">${item.title}</div>
                  <span class="demo-prog ${item.done ? 'done' : ''}">${item.prog}</span>
                </div>
                <div class="demo-meta">
                  <span>${item.meta}</span>
                  <span>${item.time}</span>
                </div>
                <div class="demo-actions-row">
                  <button type="button" class="demo-resume-btn" data-demo-resume="${item.title}">${t('demoResume')}</button>
                  ${
                    item.hasBridge
                      ? `<button type="button" class="demo-mini-btn bridge" data-demo-bridge="${item.id}">${t('demoBridgeBtn')}</button>`
                      : ''
                  }
                </div>
              </div>
            </div>
            ${
              bridgeOpenFor === item.id
                ? `<div class="demo-bridge-pop"><span><strong>${item.title}:</strong> ${t('demoBridgeHint')}</span><button type="button" class="demo-mini-btn" data-demo-bridge-close>✕</button></div>`
                : ''
            }
          `
            )
            .join('')}
        </div>
      `;
    } else if (activeTab === 'agenda') {
      root.innerHTML = `
        <div class="demo-list">
          <div style="font-size:0.68rem;font-weight:700;letter-spacing:0.07em;color:var(--green-400);margin:2px 0 2px">${t('demoAgendaReady')}</div>
          <div class="demo-card">
            <div class="demo-cover" style="background:linear-gradient(155deg,#1d4ed8,#f59e0b)">OP</div>
            <div class="demo-card-main">
              <div class="demo-card-head">
                <div class="demo-card-title">One Piece</div>
                <span class="demo-prog done">Ep. 1180</span>
              </div>
              <div class="demo-meta"><span>ANIME · Sunday</span><span style="color:var(--green-400);font-weight:600">New</span></div>
              <div class="demo-actions-row">
                <button type="button" class="demo-resume-btn" data-demo-resume="One Piece Ep. 1180">${t('demoResume')}</button>
              </div>
            </div>
          </div>
          <div style="font-size:0.68rem;font-weight:700;letter-spacing:0.07em;color:var(--text-muted);margin:6px 0 2px">${t('demoAgendaSoon')}</div>
          <div class="demo-card">
            <div class="demo-cover" style="background:linear-gradient(155deg,#4c1d95,#ec4899)">SL</div>
            <div class="demo-card-main">
              <div class="demo-card-head">
                <div class="demo-card-title">Solo Leveling</div>
                <span class="demo-prog">Sat · 18:30</span>
              </div>
              <div class="demo-meta"><span>ANIME · Ep. 13</span><span style="color:var(--amber-300)">in 2d 4h</span></div>
            </div>
          </div>
          <div class="demo-card">
            <div class="demo-cover" style="background:linear-gradient(155deg,#0f172a,#38bdf8)">SEV</div>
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
        ['M', 38, true],
        ['T', 62, true],
        ['W', 45, true],
        ['T', 82, false],
        ['F', 54, true],
        ['S', 100, false],
        ['S', 70, false]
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
              <div class="demo-stat-val amber">1,850h</div>
              <div class="demo-stat-lbl">${t('demoStatsHours')}</div>
            </div>
          </div>
          <div class="demo-bars">
            <div class="demo-bars-title">
              <span>${t('demoStatsChart')}</span>
              <span style="color:var(--amber-300)">${t('demoStatsRecord')}</span>
            </div>
            <div class="demo-bars-row">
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
      const title = resumeBtn.getAttribute('data-demo-resume');
      showToast(`${t('demoToastResume')} "${title}"`);
    }
  });

  render();
  return render;
}
