// Kuvio Studio Web - Solo Watchlist Roulette (inside #/match -> Roulette tab)
// Picks 1 anime/show from your AniList PLANNING list, Kuvio Extension, or Kuvio Catalog
// using a silky-smooth horizontal studio reel with length & genre filters + 1-click veto.

import { fetchAniListPlanning } from '../../data/affinity-engine.js?v=19';
import { getMasterPool } from '../../data/pool-engine.js?v=19';
import { getLang } from '../i18n.js?v=19';
import { isExtensionConnected, requestExtensionLibrary } from '../ext-bridge.js?v=19';

const GENRES = [
  'Action', 'Adventure', 'Comedy', 'Drama', 'Fantasy',
  'Horror', 'Mystery', 'Psychological', 'Romance', 'Sci-Fi',
  'Slice of Life', 'Sports', 'Supernatural', 'Thriller'
];

const COPY = {
  fr: {
    srcCatalog: '🎲 Catalogue Kuvio',
    srcAnilist: '🎯 AniList (À voir)',
    srcExt: 'Sync Extension (1 clic)',
    alPh: 'Pseudo AniList (liste PLANNING)...',
    alLoad: 'Charger',
    loading: 'Chargement...',
    lenLabel: 'Format / Durée max',
    lenAll: 'Tous',
    lenMovie: 'Film',
    lenShort: 'Court (≤ 13)',
    lenMed: 'Moyen (≤ 26)',
    lenLong: 'Long (27+)',
    genreLabel: 'Ambiance / Genres (optionnel)',
    reset: 'Réinitialiser',
    avail: (n, src) => `${n} titre${n > 1 ? 's' : ''} éligible${n > 1 ? 's' : ''} (${src})`,
    empty: 'Aucun titre ne correspond à ces filtres. Élargis la durée ou retire un genre.',
    spin: '🎰 Lancer la Roulette',
    spinning: 'Tirage en cours...',
    winnerKicker: 'TON CHOIX DE CE SOIR',
    watch: 'Où regarder ↗',
    spinAgain: 'Relancer',
    veto: 'Pas ce soir (exclure)',
    vetoReset: (n) => `Rétablir ${n} exclu${n > 1 ? 's' : ''}`,
    errUser: 'Compte AniList introuvable ou liste « À voir » vide.',
    errExt: 'Extension Kuvio v1.0.1+ non détectée. Utilise AniList ou le Catalogue !',
    errExtEmpty: 'Aucun favori trouvé dans l\'extension Kuvio.',
    loadedToast: (n, lbl) => `${n} titres chargés depuis ${lbl} !`,
    eps: (n) => `${n} ép.`,
    catalogLabel: 'Catalogue Kuvio'
  },
  en: {
    srcCatalog: '🎲 Kuvio Catalog',
    srcAnilist: '🎯 AniList (Planning)',
    srcExt: 'Extension Sync (1-click)',
    alPh: 'AniList username (PLANNING list)...',
    alLoad: 'Load',
    loading: 'Loading...',
    lenLabel: 'Format / Max Length',
    lenAll: 'Any',
    lenMovie: 'Movie',
    lenShort: 'Short (≤ 13)',
    lenMed: 'Medium (≤ 26)',
    lenLong: 'Long (27+)',
    genreLabel: 'Mood / Genres (optional)',
    reset: 'Reset',
    avail: (n, src) => `${n} eligible title${n > 1 ? 's' : ''} (${src})`,
    empty: 'No titles match these filters. Widen the length or remove a genre.',
    spin: '🎰 Spin the Roulette',
    spinning: 'Spinning...',
    winnerKicker: 'TONIGHT\'S SOLO PICK',
    watch: 'Where to Watch ↗',
    spinAgain: 'Spin Again',
    veto: 'Not Tonight (Exclude)',
    vetoReset: (n) => `Restore ${n} excluded`,
    errUser: 'AniList account not found or Planning list is empty.',
    errExt: 'Kuvio Extension v1.0.1+ not detected. Use AniList or Kuvio Catalog!',
    errExtEmpty: 'No bookmarks found inside Kuvio extension.',
    loadedToast: (n, lbl) => `Loaded ${n} titles from ${lbl}!`,
    eps: (n) => `${n} ep`,
    catalogLabel: 'Kuvio Catalog'
  }
};

function rt(key, ...args) {
  const dict = COPY[getLang()] || COPY.en;
  const v = dict[key];
  return typeof v === 'function' ? v(...args) : v ?? key;
}

function esc(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function createRouletteController(showToast) {
  let hostEl = null;
  let source = 'catalog'; // 'catalog' | 'anilist' | 'ext'
  let alUser = '';
  let alLoading = false;
  let sourceLabel = '';
  let customPool = [];
  let lenFilter = 'all'; // 'all' | 'movie' | 'short' | 'med' | 'long'
  let includedGenres = new Set();
  let excludedGenres = new Set();
  let vetoIds = new Set();

  let spinning = false;
  let winner = null;
  let reelItems = [];
  let spinTimer = null;

  function getBasePool() {
    if (source === 'anilist' || source === 'ext') return customPool;
    return getMasterPool('anime').map((it) => ({
      id: it.id,
      title: it.title,
      format: it.format || 'TV',
      length: Number(it.length) || 0,
      year: it.year || 0,
      score: Number(it.score) || 0,
      genres: it.genres || [],
      creator: it.creator || '',
      coverUrl: it.coverUrl || '',
      color: it.color || '#1e293b',
      pitch: it.clue?.[getLang()] || it.clue?.en || it.clue?.fr || ''
    }));
  }

  function getFilteredPool() {
    return getBasePool().filter((it) => {
      if (vetoIds.has(it.id)) return false;
      const fmt = String(it.format || '').toUpperCase();
      const len = Number(it.length) || 0;
      if (lenFilter === 'movie' && fmt !== 'MOVIE') return false;
      if (lenFilter === 'short' && (fmt === 'MOVIE' || (len > 13 || len === 0))) return false;
      if (lenFilter === 'med' && (fmt === 'MOVIE' || len <= 13 || len > 26)) return false;
      if (lenFilter === 'long' && (fmt === 'MOVIE' || len <= 26)) return false;

      const ig = (it.genres || []).map((g) => String(g).toLowerCase());
      for (const ex of excludedGenres) {
        if (ig.includes(ex.toLowerCase())) return false;
      }
      if (includedGenres.size > 0) {
        return [...includedGenres].some((inc) => ig.includes(inc.toLowerCase()));
      }
      return true;
    });
  }

  async function loadAniList() {
    if (!alUser.trim()) return;
    alLoading = true;
    render();
    try {
      const res = await fetchAniListPlanning(alUser, 'ANIME');
      customPool = res.items;
      source = 'anilist';
      sourceLabel = `@${res.name} (PLANNING)`;
      vetoIds.clear();
      winner = null;
      showToast(rt('loadedToast', res.items.length, sourceLabel));
    } catch {
      showToast(rt('errUser'));
    } finally {
      alLoading = false;
      render();
    }
  }

  async function loadFromExtension() {
    alLoading = true;
    render();
    try {
      const { bookmarks } = await requestExtensionLibrary();
      const planned = bookmarks.filter((b) => /plan/i.test(String(b.status || '')));
      const chosen = planned.length ? planned : bookmarks;
      if (!chosen.length) {
        showToast(rt('errExtEmpty'));
      } else {
        customPool = chosen.map((b, i) => ({
          id: b.id || `ext_${i}`,
          title: b.title,
          format: String(b.category || 'TV').toUpperCase(),
          length: Number(b.episode || b.chapter) || 0,
          year: Number(b.year) || 0,
          score: Number(b.rating) || 0,
          genres: b.genres || [],
          creator: b.studio || b.site || 'Kuvio',
          coverUrl: b.cover || '',
          color: '#1e293b',
          pitch: ''
        }));
        source = 'ext';
        sourceLabel = planned.length ? 'Kuvio (Planning)' : 'Kuvio Extension';
        vetoIds.clear();
        winner = null;
        showToast(rt('loadedToast', customPool.length, sourceLabel));
      }
    } catch {
      showToast(rt('errExt'));
    } finally {
      alLoading = false;
      render();
    }
  }

  function spin() {
    if (spinning) return;
    const pool = getFilteredPool();
    if (!pool.length) {
      showToast(rt('empty'));
      return;
    }

    const picked = pool[Math.floor(Math.random() * pool.length)];
    const TOTAL_SLOTS = 46;
    const WIN_INDEX = 36;
    reelItems = Array.from({ length: TOTAL_SLOTS }, (_, idx) => {
      if (idx === WIN_INDEX) return picked;
      return pool[Math.floor(Math.random() * pool.length)];
    });

    spinning = true;
    winner = null;
    render();

    requestAnimationFrame(() => {
      const viewport = hostEl?.querySelector('.rl-viewport');
      const strip = hostEl?.querySelector('.rl-strip');
      if (!viewport || !strip) return;
      const cardW = 126;
      const gap = 12;
      const step = cardW + gap;
      const jitter = Math.round((Math.random() - 0.5) * 42);
      const targetX = WIN_INDEX * step + cardW / 2 - viewport.clientWidth / 2 + jitter;

      strip.style.transition = 'none';
      strip.style.transform = 'translate3d(0px, 0, 0)';
      void strip.offsetWidth;
      strip.style.transition = 'transform 3.9s cubic-bezier(0.08, 0.86, 0.14, 1)';
      strip.style.transform = `translate3d(${-Math.max(0, targetX)}px, 0, 0)`;

      clearTimeout(spinTimer);
      spinTimer = setTimeout(() => {
        spinning = false;
        winner = picked;
        render();
        showToast(`🏆 ${picked.title}`);
      }, 4050);
    });
  }

  function watchUrl(item) {
    if (item.siteUrl) return item.siteUrl;
    const q = encodeURIComponent(item.title);
    return `https://www.crunchyroll.com/search?q=${q}`;
  }

  function render() {
    if (!hostEl) return;
    const pool = getFilteredPool();
    const srcLbl = source === 'catalog' ? rt('catalogLabel') : sourceLabel;
    const hasGenres = includedGenres.size > 0 || excludedGenres.size > 0;

    hostEl.innerHTML = `
      <div class="rl-wrap">
        <div class="rl-source-row">
          <button type="button" class="match-chip ${source === 'catalog' ? 'active' : ''}" data-rl-src="catalog">${rt('srcCatalog')}</button>
          <button type="button" class="match-chip ${source === 'anilist' ? 'active' : ''}" data-rl-src="anilist">${rt('srcAnilist')}</button>
          <button type="button" class="btn-ext-sync ${isExtensionConnected() ? 'connected' : ''}" data-rl-ext ${alLoading ? 'disabled' : ''}>
            <span class="ext-sync-dot" aria-hidden="true"></span>
            <span>${rt('srcExt')}</span>
          </button>
        </div>

        ${source === 'anilist' ? `
          <form class="aff-form-row" id="rl-al-form" style="margin-bottom:18px;max-width:460px;">
            <input type="text" id="rl-al-input" class="match-input" style="flex:1;" value="${esc(alUser)}" placeholder="${rt('alPh')}" autocomplete="off" />
            <button type="submit" class="btn btn-amber-solid btn-sm" ${alLoading ? 'disabled' : ''}>${alLoading ? rt('loading') : rt('alLoad')}</button>
          </form>
        ` : ''}

        <div class="match-step-group" style="margin-bottom:18px;">
          <div class="match-step-label"><span>${rt('lenLabel')}</span></div>
          <div class="match-chips-row">
            ${[
              ['all', rt('lenAll')],
              ['movie', rt('lenMovie')],
              ['short', rt('lenShort')],
              ['med', rt('lenMed')],
              ['long', rt('lenLong')]
            ].map(([k, lbl]) => `<button type="button" class="match-chip ${lenFilter === k ? 'active' : ''}" data-rl-len="${k}">${lbl}</button>`).join('')}
          </div>
        </div>

        <div class="match-step-group" style="margin-bottom:20px;">
          <div class="match-step-label">
            <span>${rt('genreLabel')}</span>
            ${hasGenres ? `<button type="button" class="btn btn-ghost btn-sm" style="padding:3px 9px;font-size:0.74rem;" data-rl-genre="RESET">${rt('reset')}</button>` : ''}
          </div>
          <div class="match-chips-row">
            ${GENRES.map((g) => {
              const inc = includedGenres.has(g);
              const exc = excludedGenres.has(g);
              return `<button type="button" class="match-chip ${inc ? 'included' : exc ? 'excluded' : ''}" data-rl-genre="${g}">${inc ? '✓ ' : exc ? '✕ ' : ''}${g}</button>`;
            }).join('')}
          </div>
        </div>

        ${spinning && reelItems.length ? `
          <div class="rl-viewport">
            <div class="rl-needle" aria-hidden="true"></div>
            <div class="rl-strip">
              ${reelItems.map((it) => `
                <div class="rl-card" style="background:${it.color || '#1e293b'}">
                  ${it.coverUrl ? `<img src="${it.coverUrl}" alt="" />` : `<span>${esc(it.title.slice(0, 2).toUpperCase())}</span>`}
                  <div class="rl-card-cap">${esc(it.title)}</div>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}

        ${winner && !spinning ? `
          <div class="rl-winner-card">
            <div class="rl-winner-poster" style="background:${winner.color || '#1e293b'}">
              ${winner.coverUrl ? `<img src="${winner.coverUrl}" alt="${esc(winner.title)}" />` : esc(winner.title.slice(0, 2).toUpperCase())}
            </div>
            <div style="min-width:0;">
              <span class="kicker" style="margin-bottom:8px;"><span class="kicker-dot"></span>${rt('winnerKicker')}</span>
              <h3 style="font-family:var(--font-display);font-size:1.55rem;font-weight:800;line-height:1.18;">${esc(winner.title)}</h3>
              <div style="margin-top:6px;font-size:0.84rem;color:var(--text-secondary);">
                ${[winner.year, winner.format, winner.length ? rt('eps', winner.length) : '', winner.score ? `⭐ ${winner.score}` : ''].filter(Boolean).join(' · ')}
              </div>
              ${winner.genres?.length ? `<div class="swipe-genres" style="margin-top:10px;">${winner.genres.slice(0, 4).map((g) => `<span class="swipe-genre-tag">${esc(g)}</span>`).join('')}</div>` : ''}
              ${winner.pitch ? `<p style="margin-top:10px;font-size:0.85rem;color:var(--text-secondary);line-height:1.5;">${esc(winner.pitch)}</p>` : ''}
              <div style="margin-top:16px;display:flex;flex-wrap:wrap;gap:8px;">
                <a href="${watchUrl(winner)}" target="_blank" rel="noopener noreferrer" class="btn btn-amber-solid btn-sm">${rt('watch')}</a>
                <button type="button" class="btn btn-surface btn-sm" data-rl-spin>↻ ${rt('spinAgain')}</button>
                <button type="button" class="btn btn-ghost btn-sm" data-rl-veto>✕ ${rt('veto')}</button>
              </div>
            </div>
          </div>
        ` : ''}

        <div class="match-setup-footer">
          <div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;">
            <span style="font-size:0.84rem;color:${pool.length ? 'var(--text-secondary)' : '#fca5a5'};">
              ${pool.length ? rt('avail', pool.length, srcLbl) : rt('empty')}
            </span>
            ${vetoIds.size ? `<button type="button" class="btn btn-ghost btn-sm" style="font-size:0.74rem;padding:3px 9px;" data-rl-veto-reset>${rt('vetoReset', vetoIds.size)}</button>` : ''}
          </div>
          <button type="button" class="btn btn-amber-solid btn-lg" data-rl-spin ${spinning || !pool.length ? 'disabled' : ''}>
            ${spinning ? rt('spinning') : rt('spin')}
          </button>
        </div>
      </div>
    `;

    hostEl.querySelector('#rl-al-input')?.addEventListener('input', (e) => { alUser = e.target.value; });
    hostEl.querySelector('#rl-al-form')?.addEventListener('submit', (e) => { e.preventDefault(); loadAniList(); });
  }

  function onClick(e) {
    if (!hostEl) return;
    const srcBtn = e.target.closest('[data-rl-src]');
    if (srcBtn) {
      source = srcBtn.getAttribute('data-rl-src');
      winner = null;
      vetoIds.clear();
      render();
      return;
    }
    if (e.target.closest('[data-rl-ext]')) { loadFromExtension(); return; }
    const lenBtn = e.target.closest('[data-rl-len]');
    if (lenBtn) { lenFilter = lenBtn.getAttribute('data-rl-len'); winner = null; render(); return; }
    const gBtn = e.target.closest('[data-rl-genre]');
    if (gBtn) {
      const g = gBtn.getAttribute('data-rl-genre');
      if (g === 'RESET') { includedGenres.clear(); excludedGenres.clear(); }
      else if (includedGenres.has(g)) { includedGenres.delete(g); excludedGenres.add(g); }
      else if (excludedGenres.has(g)) { excludedGenres.delete(g); }
      else includedGenres.add(g);
      winner = null;
      render();
      return;
    }
    if (e.target.closest('[data-rl-veto]') && winner) {
      vetoIds.add(winner.id);
      winner = null;
      spin();
      return;
    }
    if (e.target.closest('[data-rl-veto-reset]')) { vetoIds.clear(); render(); return; }
    if (e.target.closest('[data-rl-spin]')) { spin(); }
  }

  return {
    mount(el) {
      if (hostEl !== el) {
        if (hostEl) hostEl.removeEventListener('click', onClick);
        hostEl = el;
        hostEl.addEventListener('click', onClick);
      }
      render();
    },
    rerender() {
      if (hostEl && hostEl.isConnected) render();
    }
  };
}
