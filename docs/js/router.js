// Kuvio Studio Web — Hash SPA Router (wired for Phases 1–5)
import { getLang, STAGE_MODULES, t } from './i18n.js';

const VALID_ROUTES = ['home', 'daily', 'match', 'bridge', 'affinity', 'studio', 'tools'];

export function parseRoute() {
  const raw = (window.location.hash || '').replace(/^#\/?/, '').split('/')[0].toLowerCase();
  if (!raw || !VALID_ROUTES.includes(raw)) return 'home';
  return raw;
}

export function navigateTo(route) {
  const target = VALID_ROUTES.includes(route) ? route : 'home';
  const nextHash = target === 'home' ? '#/' : `#/${target}`;
  if (window.location.hash !== nextHash) {
    window.location.hash = nextHash;
  } else {
    renderRoute(target);
  }
}

export function renderStageView(route) {
  const container = document.getElementById('route-module-stage');
  const mod = STAGE_MODULES[route];
  if (!container || !mod) return;
  const lang = getLang();
  const copy = mod[lang] || mod.en;

  container.innerHTML = `
    <section class="module-stage">
      <div class="container">
        <div class="module-stage-card">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
            <span class="kicker"><span class="kicker-dot"></span>${mod.phase} · ${t('stageSoonBadge')}</span>
            <button type="button" class="btn btn-surface btn-sm" data-route="home">${t('stageBackHome')}</button>
          </div>
          <h1 class="section-title" style="margin-top:20px;">${copy.title}</h1>
          <p class="section-sub">${copy.sub}</p>
          <ul class="module-stage-list">
            ${copy.items.map((item) => `<li><span class="module-stage-bullet"></span><span>${item}</span></li>`).join('')}
          </ul>
          <div class="module-stage-actions">
            <button type="button" class="btn btn-amber" data-install-trigger="primary">${t('stageNotifyCta')}</button>
            <button type="button" class="btn btn-surface" data-route="home">${t('stageBackHome')}</button>
          </div>
        </div>
      </div>
    </section>
  `;
}

export function renderRoute(route = parseRoute()) {
  const homeEl = document.getElementById('route-home');
  const stageEl = document.getElementById('route-module-stage');

  if (route === 'home') {
    homeEl?.classList.add('active');
    stageEl?.classList.remove('active');
  } else {
    homeEl?.classList.remove('active');
    renderStageView(route);
    stageEl?.classList.add('active');
  }

  document.querySelectorAll('[data-nav-route]').forEach((el) => {
    el.classList.toggle('active', el.getAttribute('data-nav-route') === route);
  });

  window.scrollTo({ top: 0, behavior: 'smooth' });
}
