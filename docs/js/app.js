// Kuvio Studio Web - Main Application Bootstrap
import { KUVIO_CONFIG, detectBrowser } from './config.js?v=23';
import { initLang, getLang, setLang, applyTranslations } from './i18n.js?v=23';
import { initDemoWidget } from './demo-widget.js?v=23';
import { parseRoute, navigateTo, renderRoute, registerRouteHook, updateDocumentTitle } from './router.js?v=23';
import { createDailyController } from './modules/daily.js?v=23';
import { createMatchController } from './modules/match.js?v=23';
import { createAffinityController } from './modules/affinity.js?v=23';
import { createStudioController } from './modules/studio.js?v=23';
import { createToolsController } from './modules/tools.js?v=23';
import { initExtensionBridge } from './ext-bridge.js?v=23';
import { initCommandPalette } from './command-palette.js?v=23';

const SHOWCASE_IMAGES = [
  './assets/01-auto-tracking.png',
  './assets/02-anime-continue-bridge.png',
  './assets/03-schedule-discover.png',
  './assets/04-stats-records.png',
  './assets/05-sync-privacy.png'
];

function applyCustomCopy() {
  const lang = getLang();
  const attr = lang === 'fr' ? 'data-copy-fr' : 'data-copy-en';
  document.querySelectorAll(`[${attr}]`).forEach((el) => {
    const val = el.getAttribute(attr);
    if (val) el.textContent = val;
  });
}

function showToast(message) {
  const host = document.getElementById('toast-host');
  if (!host) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<span class="toast-dot"></span><span></span>`;
  el.querySelector('span:last-child').textContent = String(message ?? '');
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
    try {
      const parsed = new URL(url);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        window.open(parsed.href, '_blank', 'noopener,noreferrer');
        return;
      }
    } catch {}
  }
  openReviewModal();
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

function initNavbarScrollDepth() {
  const nav = document.querySelector('.navbar');
  if (!nav) return;
  const update = () => nav.classList.toggle('scrolled', window.scrollY > 12);
  window.addEventListener('scroll', update, { passive: true });
  update();
}

function initNavPillIndicator() {
  const nav = document.querySelector('.nav-links');
  const pill = document.getElementById('nav-pill-indicator');
  if (!nav || !pill) return () => {};

  const update = () => {
    const active = nav.querySelector('.nav-link.active');
    if (!active || nav.offsetParent === null) {
      pill.style.opacity = '0';
      nav.classList.remove('has-pill');
      return;
    }
    const navRect = nav.getBoundingClientRect();
    const linkRect = active.getBoundingClientRect();
    pill.style.width = `${linkRect.width}px`;
    pill.style.transform = `translate3d(${linkRect.left - navRect.left}px, 0, 0)`;
    pill.style.opacity = '1';
    nav.classList.add('has-pill');
  };

  window.addEventListener('resize', update, { passive: true });
  window.addEventListener('kuvio:route-change', () => requestAnimationFrame(update));
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => requestAnimationFrame(update)).catch(() => {});
  }
  requestAnimationFrame(update);
  return update;
}

function initSpotlightCards() {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return;
  const selector = '.bento-card, .pillar-card, .dna-kpi, .match-pack-card, .hottake-card, .clash-card, .blind-stage, .replay-stage';
  let rafId = null;
  let lastEvt = null;

  const paint = () => {
    rafId = null;
    if (!lastEvt) return;
    const card = lastEvt.target?.closest?.(selector);
    if (!card) return;
    if (!card.classList.contains('spotlight-card')) card.classList.add('spotlight-card');
    const rect = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${lastEvt.clientX - rect.left}px`);
    card.style.setProperty('--my', `${lastEvt.clientY - rect.top}px`);
  };

  document.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    lastEvt = e;
    if (!rafId) rafId = requestAnimationFrame(paint);
  }, { passive: true });
}

function initScrollReveal() {
  const nodes = document.querySelectorAll('.reveal');
  nodes.forEach((n, idx) => {
    if (n.classList.contains('bento-card')) {
      n.style.setProperty('--reveal-delay', `${Math.min(idx % 6, 5) * 55}ms`);
    }
  });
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
    { threshold: 0.08, rootMargin: '0px 0px -28px 0px' }
  );
  nodes.forEach((n) => io.observe(n));
}

function bootstrap() {
  initLang();
  applyTranslations();
  applyCustomCopy();

  const rerenderDemo = initDemoWidget(showToast);
  const dailyController = createDailyController(showToast);
  const matchController = createMatchController(showToast);
  const affinityController = createAffinityController(showToast);
  const studioController = createStudioController(showToast);
  const toolsController = createToolsController(showToast);
  registerRouteHook('daily', () => dailyController.mount());
  registerRouteHook('match', () => matchController.mount());
  registerRouteHook('bridge', () => toolsController.mount('bridge'));
  registerRouteHook('affinity', () => affinityController.mount());
  registerRouteHook('studio', () => studioController.mount());
  registerRouteHook('tools', () => toolsController.mount());

  initShowcase();
  initFaq();
  initScrollReveal();
  initNavbarScrollDepth();
  const updateNavPill = initNavPillIndicator();
  initSpotlightCards();
  initExtensionBridge();
  const cmdPalette = initCommandPalette({ navigateTo, getLang });

  // Mobile drawer toggle
  const mobileBtn = document.getElementById('mobile-menu-btn');
  const mobileDrawer = document.getElementById('mobile-drawer');
  const setDrawerOpen = (open) => {
    if (!mobileDrawer || !mobileBtn) return;
    mobileDrawer.classList.toggle('open', open);
    mobileBtn.setAttribute('aria-expanded', String(open));
  };
  if (mobileBtn && mobileDrawer) {
    mobileBtn.addEventListener('click', () => {
      setDrawerOpen(!mobileDrawer.classList.contains('open'));
    });
  }

  // Language switcher
  document.querySelectorAll('[data-lang-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setLang(btn.getAttribute('data-lang-btn'));
      applyTranslations();
      applyCustomCopy();
      updateDocumentTitle(parseRoute());
      cmdPalette.updateCopy();
      rerenderDemo();
      dailyController.rerender();
      matchController.rerender();
      affinityController.rerender();
      studioController.rerender();
      toolsController.rerender();
      requestAnimationFrame(updateNavPill);
    });
  });

  // Global delegated click handlers for routing, section scrolling & install triggers
  document.addEventListener('click', (e) => {
    const scrollEl = e.target.closest('[data-scroll-to]');
    if (scrollEl) {
      e.preventDefault();
      setDrawerOpen(false);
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
      setDrawerOpen(false);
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
      setDrawerOpen(false);
    }
  });

  window.addEventListener('hashchange', () => {
    renderRoute(parseRoute());
  });
  renderRoute(parseRoute());
}

document.addEventListener('DOMContentLoaded', bootstrap);
