// Kuvio Studio Web — Main Application Bootstrap
import { KUVIO_CONFIG, detectBrowser } from './config.js?v=12';
import { initLang, setLang, applyTranslations } from './i18n.js?v=12';
import { initDemoWidget } from './demo-widget.js?v=12';
import { parseRoute, navigateTo, renderRoute, registerRouteHook } from './router.js?v=12';
import { createDailyController } from './modules/daily.js?v=12';
import { createMatchController } from './modules/match.js?v=12';
import { createBridgeController } from './modules/bridge.js?v=12';
import { createAffinityController } from './modules/affinity.js?v=12';
import { createStudioController } from './modules/studio.js?v=12';
import { createToolsController } from './modules/tools.js?v=12';

const SHOWCASE_IMAGES = [
  './assets/01-auto-tracking.png',
  './assets/02-anime-continue-bridge.png',
  './assets/03-schedule-discover.png',
  './assets/04-stats-records.png',
  './assets/05-sync-privacy.png'
];

function showToast(message) {
  const host = document.getElementById('toast-host');
  if (!host) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<span class="toast-dot"></span><span></span>`;
  el.querySelector('span:last-child').textContent = message;
  host.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(6px)';
    el.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
    setTimeout(() => el.remove(), 220);
  }, 3000);
}

function openReviewModal() {
  const modal = document.getElementById('review-modal');
  if (modal) modal.classList.add('open');
}

function closeReviewModal() {
  const modal = document.getElementById('review-modal');
  if (modal) modal.classList.remove('open');
}

function handleInstallClick(targetFamily) {
  const browser = detectBrowser();
  const family = targetFamily === 'primary' ? browser.family : targetFamily;
  const url = family === 'firefox' ? KUVIO_CONFIG.links.firefoxStore : KUVIO_CONFIG.links.chromeStore;
  if (url) {
    window.open(url, '_blank', 'noopener,noreferrer');
  } else {
    openReviewModal();
  }
}

function initShowcase() {
  const img = document.getElementById('showcase-img');
  const tabs = document.querySelectorAll('[data-showcase-idx]');
  if (!img || !tabs.length) return;

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const idx = Number(tab.getAttribute('data-showcase-idx')) || 0;
      tabs.forEach((el) => el.classList.toggle('active', el === tab));
      img.style.opacity = '0.35';
      setTimeout(() => {
        img.src = SHOWCASE_IMAGES[idx] || SHOWCASE_IMAGES[0];
        img.style.opacity = '1';
      }, 110);
    });
  });
}

function initFaq() {
  document.querySelectorAll('.faq-trigger').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      if (!item) return;
      const wasOpen = item.classList.contains('open');
      document.querySelectorAll('.faq-item.open').forEach((other) => other.classList.remove('open'));
      if (!wasOpen) item.classList.add('open');
    });
  });
}

function initScrollReveal() {
  const nodes = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    nodes.forEach((n) => n.classList.add('visible'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1, rootMargin: '0px 0px -32px 0px' }
  );
  nodes.forEach((n) => io.observe(n));
}

function bootstrap() {
  initLang();
  applyTranslations();

  const rerenderDemo = initDemoWidget(showToast);
  const dailyController = createDailyController(showToast);
  const matchController = createMatchController(showToast);
  const bridgeController = createBridgeController(showToast);
  const affinityController = createAffinityController(showToast);
  const studioController = createStudioController(showToast);
  const toolsController = createToolsController(showToast);
  registerRouteHook('daily', () => dailyController.mount());
  registerRouteHook('match', () => matchController.mount());
  registerRouteHook('bridge', () => bridgeController.mount());
  registerRouteHook('affinity', () => affinityController.mount());
  registerRouteHook('studio', () => studioController.mount());
  registerRouteHook('tools', () => toolsController.mount());

  initShowcase();
  initFaq();
  initScrollReveal();

  // Language switcher
  document.querySelectorAll('[data-lang-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setLang(btn.getAttribute('data-lang-btn'));
      applyTranslations();
      rerenderDemo();
      dailyController.rerender();
      matchController.rerender();
      bridgeController.rerender();
      affinityController.rerender();
      studioController.rerender();
      toolsController.rerender();
    });
  });

  // Mobile drawer toggle
  const mobileBtn = document.getElementById('mobile-menu-btn');
  const mobileDrawer = document.getElementById('mobile-drawer');
  if (mobileBtn && mobileDrawer) {
    mobileBtn.addEventListener('click', () => {
      mobileDrawer.classList.toggle('open');
    });
  }

  // Global delegated click handlers for routing, section scrolling & install triggers
  document.addEventListener('click', (e) => {
    const scrollEl = e.target.closest('[data-scroll-to]');
    if (scrollEl) {
      e.preventDefault();
      mobileDrawer?.classList.remove('open');
      const targetId = scrollEl.getAttribute('data-scroll-to');
      const doScroll = () => {
        const el = document.getElementById(targetId);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
      if (parseRoute() !== 'home') {
        navigateTo('home');
        setTimeout(doScroll, 80);
      } else {
        doScroll();
      }
      return;
    }

    const routeEl = e.target.closest('[data-route]');
    if (routeEl) {
      e.preventDefault();
      mobileDrawer?.classList.remove('open');
      navigateTo(routeEl.getAttribute('data-route'));
      return;
    }

    const installEl = e.target.closest('[data-install-trigger]');
    if (installEl) {
      e.preventDefault();
      handleInstallClick(installEl.getAttribute('data-install-trigger'));
      return;
    }

    if (e.target.closest('[data-modal-close]') || e.target.id === 'review-modal') {
      closeReviewModal();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeReviewModal();
      mobileDrawer?.classList.remove('open');
    }
  });

  window.addEventListener('hashchange', () => renderRoute(parseRoute()));
  renderRoute(parseRoute());
}

document.addEventListener('DOMContentLoaded', bootstrap);
