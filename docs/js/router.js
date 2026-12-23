// Kuvio Studio Web - Hash SPA Router (with View Transitions & route lifecycle events)
import { getLang, STAGE_MODULES, t } from './i18n.js?v=26';

const VALID_ROUTES = ['home', 'daily', 'match', 'bridge', 'affinity', 'studio', 'tools'];
const DEDICATED_VIEWS = ['home', 'daily', 'match', 'affinity', 'studio', 'tools'];
const ROUTE_TITLES = {
  home: {
    fr: 'Kuvio · Manga, Webtoon, Anime, Films & Series + Web Hub',
    en: 'Kuvio · Manga, Webtoon, Anime, Movies & Series Tracker + Web Hub'
  },
  daily: { fr: 'Kuvio Daily · Jeux quotidiens', en: 'Kuvio Daily · Daily Games' },
  match: { fr: 'Match Soiree & Tirage · Kuvio', en: 'Movie Night Match & Pick · Kuvio' },
  affinity: { fr: "Duel d'Affinite & Taste DNA · Kuvio", en: 'Affinity Duel & Taste DNA · Kuvio' },
  studio: { fr: 'Studio Tier List, 3x3 & Tournoi · Kuvio', en: 'Tier List, 3x3 & Tournament Studio · Kuvio' },
  tools: { fr: 'Boite a Outils · Kuvio', en: 'Toolbox · Kuvio' },
  bridge: { fr: 'Ou reprendre ? · Kuvio', en: 'Where to Continue? · Kuvio' }
};
const routeHooks = new Map();
let activeRoute = null;

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function registerRouteHook(route, handler) {
  routeHooks.set(route, handler);
}

export function parseRoute() {
  const raw = (window.location.hash || '').replace(/^#\/?/, '').split(/[/?]/)[0].toLowerCase();
  if (!raw || !VALID_ROUTES.includes(raw)) return 'home';
  return raw;
}

export function getHashParams() {
  const hash = window.location.hash || '';
  const qIdx = hash.indexOf('?');
  return new URLSearchParams(qIdx >= 0 ? hash.slice(qIdx + 1) : '');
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

export function updateDocumentTitle(route = parseRoute()) {
  const lang = getLang();
  const entry = ROUTE_TITLES[route] || ROUTE_TITLES.home;
  document.title = entry[lang] || entry.en;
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
          <span class="kicker"><span class="kicker-dot"></span>${esc(mod.phase)} · ${esc(t('stageSoonBadge'))}</span>
          <h1 class="section-title" style="margin-top:20px;">${esc(copy.title)}</h1>
          <p class="section-sub">${esc(copy.sub)}</p>
          <ul class="module-stage-list">
            ${copy.items.map((item) => `<li><span class="module-stage-bullet"></span><span>${item}</span></li>`).join('')}
          </ul>
          <div class="module-stage-actions">
            <button type="button" class="btn btn-amber" data-install-trigger="chrome">${esc(t('stageNotifyCta'))}</button>
          </div>
        </div>
      </div>
    </section>
  `;
}

export function renderRoute(route = parseRoute()) {
  const prevRoute = activeRoute;
  // Legacy #/bridge links seamlessly open Tools -> Bridge tab while preserving ?q= & ?s= params
  const visualRoute = route === 'bridge' ? 'tools' : route;

  if (prevRoute && prevRoute !== route) {
    window.dispatchEvent(new CustomEvent('kuvio:route-leave', {
      detail: { from: prevRoute, to: route }
    }));
    window.dispatchEvent(new CustomEvent('kuvio:stop-audio'));
  }

  activeRoute = route;

  const swapDom = () => {
    const stageEl = document.getElementById('route-module-stage');
    DEDICATED_VIEWS.forEach((v) => document.getElementById(`route-${v}`)?.classList.remove('active'));
    stageEl?.classList.remove('active');

    const dedicatedEl = DEDICATED_VIEWS.includes(visualRoute) ? document.getElementById(`route-${visualRoute}`) : null;
    if (dedicatedEl) {
      dedicatedEl.classList.add('active');
      const hook = routeHooks.get(route) || routeHooks.get(visualRoute);
      if (hook) hook();
    } else {
      renderStageView(route);
      stageEl?.classList.add('active');
    }

    document.querySelectorAll('[data-nav-route]').forEach((el) => {
      el.classList.toggle('active', el.getAttribute('data-nav-route') === visualRoute);
    });

    updateDocumentTitle(route);
    window.dispatchEvent(new CustomEvent('kuvio:route-change', {
      detail: { route: visualRoute, rawRoute: route }
    }));
  };

  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prevRoute && prevRoute !== route && !prefersReduced && typeof document.startViewTransition === 'function') {
    try {
      document.startViewTransition(swapDom);
    } catch {
      swapDom();
    }
  } else {
    swapDom();
  }

  window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
}
