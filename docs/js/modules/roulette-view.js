// Kuvio Studio Web - Solo Pick / Tirage Solo (inside #/match -> 3rd tab)
// Picks 1 anime/manga from your AniList (PLANNING, CURRENT, PAUSED, COMPLETED or ALL),
// Kuvio extension, or Kuvio catalog using a horizontal reel with length, genre (AND/OR) & veto.

import { fetchAniListPlanning } from '../../data/affinity-engine.js?v=26';
import { getMasterPool } from '../../data/pool-engine.js?v=26';
import { getLang } from '../i18n.js?v=26';
import { icon } from '../../js/icons.js?v=26';
import { isExtensionConnected, requestExtensionLibrary } from '../ext-bridge.js?v=26';

const GENRES = [
  'Action', 'Adventure', 'Comedy', 'Drama', 'Fantasy',
  'Horror', 'Mystery', 'Psychological', 'Romance', 'Sci-Fi',
  'Slice of Life', 'Sports', 'Supernatural', 'Thriller'
];

const COPY = {
  fr: {
    srcCatalog: 'Catalogue',
    srcAnilist: 'AniList',
    srcExt: 'Kuvio',
    alPh: 'Pseudo AniList...',
    alLoad: 'Charger',
    loading: 'Chargement...',
    stPlanning: 'À voir',
    stCurrent: 'En cours',
    stPaused: 'En pause',
    stCompleted: 'Terminés',
    stAll: 'Tout',
    lenLabel: 'Format / Durée max',
    lenAll: 'Tous',
    lenMovie: 'Film',
    lenShort: 'Court (<= 13)',
    lenMed: 'Moyen (<= 26)',
    lenLong: 'Long (27+)',
    genreLabel: 'Genres (optionnel)',
    logicOr: 'OU',
    logicAnd: 'ET',
    reset: 'Réinitialiser',
    avail: (n, src) => `${n} titre${n > 1 ? 's' : ''} éligible${n > 1 ? 's' : ''} (${src})`,
    empty: 'Aucun titre ne correspond à ces filtres. Élargis la durée ou change OU/ET.',
    spin: 'Lancer le tirage',
    spinning: 'Tirage en cours...',
    winnerKicker: 'TON CHOIX DE CE SOIR',
    watch: 'Où regarder',
    spinAgain: 'Relancer',
    veto: 'Pas ce soir',
    vetoReset: (n) => `Rétablir ${n} exclu${n > 1 ? 's' : ''}`,
    errUser: 'Compte AniList introuvable ou profil privé.',
    errEmptyList: 'Aucune œuvre trouvée sur ce compte AniList.',
    errExt: 'Extension Kuvio non détectée. Utilise AniList ou le Catalogue.',
    errExtEmpty: 'Aucun favori trouvé dans l\'extension Kuvio.',
    fallbackToast: (lbl) => `Liste À voir vide : affichage de ${lbl}.`,
    loadedToast: (n, lbl) => `${n} titres chargés (${lbl}).`,
    pickedToast: (title) => `Choix : ${title}`,
    eps: (n) => `${n} ép.`,
    chs: (n) => `${n} ch.`,
    catalogLabel: 'Catalogue Kuvio'
  },
  en: {
    srcCatalog: 'Catalog',
    srcAnilist: 'AniList',
    srcExt: 'Kuvio',
    alPh: 'AniList username...',
    alLoad: 'Load',
    loading: 'Loading...',
    stPlanning: 'Planning',
    stCurrent: 'Watching',
    stPaused: 'Paused',
    stCompleted: 'Completed',
    stAll: 'All',
    lenLabel: 'Format / Max Length',
    lenAll: 'Any',
    lenMovie: 'Movie',
    lenShort: 'Short (<= 13)',
    lenMed: 'Medium (<= 26)',
    lenLong: 'Long (27+)',
    genreLabel: 'Genres (optional)',
    logicOr: 'OR',
    logicAnd: 'AND',
    reset: 'Reset',
    avail: (n, src) => `${n} eligible title${n > 1 ? 's' : ''} (${src})`,
    empty: 'No titles match these filters. Widen the length or switch OR/AND.',
    spin: 'Spin & Pick',
    spinning: 'Spinning...',
    winnerKicker: 'TONIGHT\'S SOLO PICK',
    watch: 'Where to Watch',
    spinAgain: 'Spin Again',
    veto: 'Not Tonight',
    vetoReset: (n) => `Restore ${n} excluded`,
    errUser: 'AniList account not found or profile is private.',
    errEmptyList: 'No entries found on this AniList account.',
    errExt: 'Kuvio extension not detected. Use AniList or Catalog.',
    errExtEmpty: 'No bookmarks found inside Kuvio extension.',
    fallbackToast: (lbl) => `Planning list is empty: showing ${lbl} instead.`,
    loadedToast: (n, lbl) => `Loaded ${n} titles (${lbl}).`,
    pickedToast: (title) => `Pick: ${title}`,
    eps: (n) => `${n} ep`,
    chs: (n) => `${n} ch`,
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
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeUrl(raw) {
  try {
    const u = new URL(String(raw || '').trim());
    return (u.protocol === 'https:' || u.protocol === 'http:') ? u.href : '';
  } catch {
    return '';
  }
}

function safeColor(raw) {
  const s = String(raw || '').trim();
  return /^#[0-9a-fA-F]{3,8}$/.test(s) ? s : '#1e293b';
}

function prefersReducedMotion() {
  try {
    return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch {
    return false;
  }
}

export function createRouletteController(showToast) {
  let hostEl = null;
  let source = 'catalog'; // 'catalog' | 'anilist' | 'ext'
  let alUser = '';
  let alType = 'ANIME'; // 'ANIME' | 'MANGA'
  let alStatus = 'PLANNING'; // 'PLANNING' | 'CURRENT' | 'PAUSED' | 'COMPLETED' | 'ALL'
  let alCounts = null;
  let alLoading = false;
  let sourceLabel = '';
  let customPool = [];

  let lenFilter = 'all'; // 'all' | 'movie' | 'short' | 'med' | 'long'
  let openOpt = null; // null | 'source' | 'format' | 'genres'
  let includedGenres = new Set();
  let excludedGenres = new Set();
  let genreMode = 'or'; // 'or' | 'and'
  let vetoIds = new Set();

  let spinning = false;
  let winner = null;
  let reelItems = [];
  let spinTimer = null;
  let spinRaf = null;

  function cancelSpin() {
    if (spinRaf !== null) {
      cancelAnimationFrame(spinRaf);
      spinRaf = null;
    }
    if (spinTimer !== null) {
      clearTimeout(spinTimer);
      spinTimer = null;
    }
    if (spinning) {
      spinning = false;
    }
  }

  window.addEventListener('kuvio:route-leave', cancelSpin);

  function getBasePool() {
    if (source === 'anilist') {
      if (alStatus === 'ALL') return customPool;
      return customPool.filter((it) => it.listStatus === alStatus);
    }
    if (source === 'ext') return customPool;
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
    const isManga = source === 'anilist' && alType === 'MANGA';
    return getBasePool().filter((it) => {
      if (vetoIds.has(it.id)) return false;
      if (!isManga) {
        const fmt = String(it.format || '').toUpperCase();
        const len = Number(it.length) || 0;
        if (lenFilter === 'movie' && fmt !== 'MOVIE') return false;
        if (lenFilter === 'short' && (fmt === 'MOVIE' || len > 13 || len === 0)) return false;
        if (lenFilter === 'med' && (fmt === 'MOVIE' || len <= 13 || len > 26)) return false;
        if (lenFilter === 'long' && (fmt === 'MOVIE' || len <= 26)) return false;
      }

      const ig = (it.genres || []).map((g) => String(g).toLowerCase());
      for (const ex of excludedGenres) {
        if (ig.includes(ex.toLowerCase())) return false;
      }
      if (includedGenres.size > 0) {
        const incArr = [...includedGenres];
        if (genreMode === 'and') {
          return incArr.every((inc) => ig.includes(inc.toLowerCase()));
        }
        return incArr.some((inc) => ig.includes(inc.toLowerCase()));
      }
      return true;
    });
  }

  async function loadAniList() {
    if (!alUser.trim()) return;
    alLoading = true;
    render();
    try {
      const res = await fetchAniListPlanning(alUser, alType);
      customPool = res.items;
      alCounts = res.counts;
      source = 'anilist';
      sourceLabel = `@${res.name}`;
      vetoIds.clear();
      winner = null;

      if (res.counts.PLANNING > 0) {
        alStatus = 'PLANNING';
        showToast(rt('loadedToast', res.counts.PLANNING, `${sourceLabel} · ${rt('stPlanning')}`));
      } else if (res.counts.CURRENT > 0) {
        alStatus = 'CURRENT';
        showToast(rt('fallbackToast', rt('stCurrent')));
      } else if (res.counts.PAUSED > 0) {
        alStatus = 'PAUSED';
        showToast(rt('fallbackToast', rt('stPaused')));
      } else {
        alStatus = 'ALL';
        showToast(rt('fallbackToast', rt('stAll')));
      }
    } catch (err) {
      showToast(err?.message === 'TOO_FEW_ITEMS' ? rt('errEmptyList') : rt('errUser'));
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
        alCounts = null;
        sourceLabel = 'Kuvio';
        vetoIds.clear();
        winner = null;
        showToast(rt('loadedToast', customPool.length, 'Kuvio'));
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

    // Respect prefers-reduced-motion: skip reel spin straight to result fade
    if (prefersReducedMotion()) {
      cancelSpin();
      winner = picked;
      render();
      showToast(rt('pickedToast', picked.title));
      return;
    }

    const TOTAL_SLOTS = 54;
    const WIN_INDEX = 42;
    reelItems = [];
    for (let idx = 0; idx < TOTAL_SLOTS; idx++) {
      if (idx === WIN_INDEX) {
        reelItems.push(picked);
        continue;
      }
      let candidate = pool[Math.floor(Math.random() * pool.length)];
      if (pool.length > 1 && idx > 0 && candidate.id === reelItems[idx - 1]?.id) {
        candidate = pool[(pool.indexOf(candidate) + 1) % pool.length];
      }
      reelItems.push(candidate);
    }

    spinning = true;
    winner = null;
    render();

    if (spinRaf !== null) cancelAnimationFrame(spinRaf);
    if (spinTimer !== null) clearTimeout(spinTimer);

    spinRaf = requestAnimationFrame(() => {
      const viewport = hostEl?.querySelector('.rl-viewport');
      const strip = hostEl?.querySelector('.rl-strip');
      const ticker = hostEl?.querySelector('.rl-ticker-title');
      const needle = hostEl?.querySelector('.rl-needle');
      if (!viewport || !strip || !spinning) {
        cancelSpin();
        return;
      }

      const cards = Array.from(strip.querySelectorAll('.rl-card'));
      const cardW = 126;
      const gap = 12;
      const step = cardW + gap;
      const halfView = viewport.clientWidth / 2;
      const jitter = Math.round((Math.random() - 0.5) * 34);
      const targetX = Math.max(0, WIN_INDEX * step + cardW / 2 - halfView + jitter);

      const duration = 3400;
      const startTime = performance.now();
      let lastIdx = -1;

      const frame = (now) => {
        if (!spinning || !strip.isConnected) {
          cancelSpin();
          return;
        }
        const elapsed = now - startTime;
        const p = Math.min(1, elapsed / duration);
        const eased = 1 - Math.pow(1 - p, 4);
        const curX = targetX * eased;
        strip.style.transform = `translate3d(${-curX.toFixed(1)}px, 0, 0)`;

        const centerIdx = Math.max(0, Math.min(reelItems.length - 1, Math.floor((curX + halfView) / step)));
        if (centerIdx !== lastIdx) {
          if (lastIdx >= 0 && cards[lastIdx]) cards[lastIdx].classList.remove('passing');
          if (cards[centerIdx]) cards[centerIdx].classList.add('passing');
          if (ticker && reelItems[centerIdx]) ticker.textContent = reelItems[centerIdx].title;
          if (needle) {
            needle.classList.remove('tick');
            void needle.offsetWidth;
            needle.classList.add('tick');
          }
          lastIdx = centerIdx;
        }

        if (p < 1) {
          spinRaf = requestAnimationFrame(frame);
        } else {
          spinRaf = null;
          if (cards[WIN_INDEX]) {
            cards.forEach((c) => c.classList.remove('passing'));
            cards[WIN_INDEX].classList.add('landed');
          }
          if (ticker) ticker.textContent = picked.title;
          spinTimer = setTimeout(() => {
            spinTimer = null;
            spinning = false;
            winner = picked;
            render();
            showToast(rt('pickedToast', picked.title));
          }, 480);
        }
      };

      spinRaf = requestAnimationFrame(frame);
    });
  }

  function watchUrl(item) {
    const direct = safeUrl(item.siteUrl);
    if (direct) return direct;
    const q = encodeURIComponent(item.title || '');
    return `https://www.crunchyroll.com/search?q=${q}`;
  }

  function render() {
    if (!hostEl) return;
    const pool = getFilteredPool();
    const isManga = source === 'anilist' && alType === 'MANGA';
    const srcLbl = source === 'catalog' ? rt('catalogLabel') : sourceLabel;
    const hasGenres = includedGenres.size > 0 || excludedGenres.size > 0;

    const statusOptions = alCounts ? [
      ['PLANNING', rt('stPlanning'), alCounts.PLANNING],
      ['CURRENT', rt('stCurrent'), alCounts.CURRENT],
      ['PAUSED', rt('stPaused'), alCounts.PAUSED],
      ['COMPLETED', rt('stCompleted'), alCounts.COMPLETED],
      ['ALL', rt('stAll'), alCounts.ALL]
    ].filter(([, , c]) => c > 0) : [];

    const wCover = winner ? safeUrl(winner.coverUrl) : '';
    const fr = getLang() === 'fr';
    const genreCount = includedGenres.size + excludedGenres.size;
    const lenLabelMap = {
      all: rt('lenAll'),
      movie: rt('lenMovie'),
      short: rt('lenShort'),
      med: rt('lenMed'),
      long: rt('lenLong')
    };
    const srcSummary = source === 'catalog'
      ? rt('srcCatalog')
      : source === 'ext'
        ? (sourceLabel || 'Kuvio')
        : (sourceLabel || rt('srcAnilist'));
    const genreSummary = hasGenres
      ? (fr ? `${genreCount} actif${genreCount > 1 ? 's' : ''}` : `${genreCount} active`)
      : (fr ? 'Tous' : 'All');
    const togglePill = (key, label, val, isCustom = false) => `
      <button type="button" class="opt-pill ${openOpt === key ? 'open' : ''} ${isCustom ? 'is-custom' : ''}" data-rl-opt="${key}" aria-expanded="${openOpt === key}">
        <span class="opt-pill-label">${label}</span>
        <span class="opt-pill-val">${esc(val)}</span>
        ${icon('chevronDown', { size: 13, cls: 'opt-pill-chev' })}
      </button>`;

    hostEl.innerHTML = `
      <div class="rl-wrap">
        <div class="opt-bar">
          ${togglePill('source', 'Source', srcSummary, source !== 'catalog')}
          ${!isManga ? togglePill('format', 'Format', lenLabelMap[lenFilter] || rt('lenAll'), lenFilter !== 'all') : ''}
          ${togglePill('genres', 'Genres', genreSummary, hasGenres)}
        </div>

        ${openOpt === 'source' ? `
          <div class="opt-panel">
            <div class="rl-source-row" style="margin-bottom:${source === 'anilist' ? '14px' : '0'};">
              <button type="button" class="match-chip ${source === 'catalog' ? 'active' : ''}" data-rl-src="catalog">${rt('srcCatalog')}</button>
              <button type="button" class="match-chip ${source === 'anilist' ? 'active' : ''}" data-rl-src="anilist">${rt('srcAnilist')}</button>
              <button type="button" class="btn-ext-sync ${source === 'ext' ? 'active' : ''} ${isExtensionConnected() ? 'connected' : ''}" data-rl-ext ${alLoading ? 'disabled' : ''}>
                <span class="ext-sync-dot" aria-hidden="true"></span>
                <span>${rt('srcExt')}</span>
              </button>
            </div>
            ${source === 'anilist' ? `
              <form class="aff-form-row" id="rl-al-form" style="margin-bottom:${statusOptions.length ? '10px' : '0'};max-width:520px;">
                <input type="text" id="rl-al-input" class="match-input" style="flex:1;min-width:150px;" value="${esc(alUser)}" placeholder="${rt('alPh')}" autocomplete="off" maxlength="40" />
                <div class="daily-run-toggle">
                  <button type="button" class="daily-run-btn ${alType === 'ANIME' ? 'active' : ''}" data-rl-altype="ANIME">Anime</button>
                  <button type="button" class="daily-run-btn ${alType === 'MANGA' ? 'active' : ''}" data-rl-altype="MANGA">Manga</button>
                </div>
                <button type="submit" class="btn btn-amber-solid btn-sm" ${alLoading ? 'disabled' : ''}>${alLoading ? rt('loading') : rt('alLoad')}</button>
              </form>
              ${statusOptions.length ? `
                <div class="match-chips-row compact">
                  ${statusOptions.map(([k, lbl, c]) => `
                    <button type="button" class="match-chip compact ${alStatus === k ? 'active' : ''}" data-rl-status="${k}">${lbl} <span class="tabular-nums">(${c})</span></button>
                  `).join('')}
                </div>
              ` : ''}
            ` : ''}
          </div>
        ` : ''}

        ${openOpt === 'format' && !isManga ? `
          <div class="opt-panel">
            <div class="match-chips-row compact">
              ${[
                ['all', rt('lenAll')],
                ['movie', rt('lenMovie')],
                ['short', rt('lenShort')],
                ['med', rt('lenMed')],
                ['long', rt('lenLong')]
              ].map(([k, lbl]) => `<button type="button" class="match-chip compact ${lenFilter === k ? 'active' : ''}" data-rl-len="${k}">${lbl}</button>`).join('')}
            </div>
          </div>
        ` : ''}

        ${openOpt === 'genres' ? `
          <div class="opt-panel">
            <div class="match-step-label" style="margin-bottom:10px;">
              <span>${rt('genreLabel')}</span>
              <div class="match-logic-row">
                <div class="match-logic-toggle">
                  <button type="button" class="match-logic-btn ${genreMode === 'or' ? 'active' : ''}" data-rl-logic="or">${rt('logicOr')}</button>
                  <button type="button" class="match-logic-btn ${genreMode === 'and' ? 'active' : ''}" data-rl-logic="and">${rt('logicAnd')}</button>
                </div>
                ${hasGenres ? `<button type="button" class="btn btn-ghost btn-sm match-mini-btn" data-rl-genre="RESET">${rt('reset')}</button>` : ''}
              </div>
            </div>
            <div class="match-chips-row compact">
              ${GENRES.map((g) => {
                const inc = includedGenres.has(g);
                const exc = excludedGenres.has(g);
                const stateIcon = inc ? icon('check', { size: 11 }) : exc ? icon('x', { size: 11 }) : '';
                return `<button type="button" class="match-chip compact ${inc ? 'included' : exc ? 'excluded' : ''}" data-rl-genre="${g}">${stateIcon}<span>${g}</span></button>`;
              }).join('')}
            </div>
          </div>
        ` : ''}

        ${spinning && reelItems.length ? `
          <div class="rl-viewport">
            <div class="rl-needle" aria-hidden="true"></div>
            <div class="rl-strip">
              ${reelItems.map((it) => {
                const cv = safeUrl(it.coverUrl);
                return `
                  <div class="rl-card" style="background:${safeColor(it.color)}">
                    ${cv ? `<img src="${esc(cv)}" alt="" />` : `<span>${esc(String(it.title || '').slice(0, 2).toUpperCase())}</span>`}
                    <div class="rl-card-cap">${esc(it.title)}</div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
          <div class="rl-ticker">
            <span class="rl-ticker-dot" aria-hidden="true"></span>
            <span class="rl-ticker-title">${esc(reelItems[0]?.title || '')}</span>
          </div>
        ` : ''}

        ${winner && !spinning ? `
          <div class="rl-winner-card">
            <div class="rl-winner-poster" style="background:${safeColor(winner.color)}">
              ${wCover ? `<img src="${esc(wCover)}" alt="${esc(winner.title)}" />` : esc(String(winner.title || '').slice(0, 2).toUpperCase())}
            </div>
            <div style="min-width:0;">
              <span class="kicker" style="margin-bottom:8px;"><span class="kicker-dot"></span>${rt('winnerKicker')}</span>
              <h3 class="rl-winner-title">${esc(winner.title)}</h3>
              <div class="rl-winner-meta">
                ${[winner.year, winner.format, winner.length ? (isManga ? rt('chs', winner.length) : rt('eps', winner.length)) : ''].filter(Boolean).map((x) => esc(x)).join(' · ')}
                ${winner.score ? ` · <span class="inline-ico-text">${icon('star', { size: 12 })} ${Number(winner.score).toFixed(1)}</span>` : ''}
              </div>
              ${winner.genres?.length ? `<div class="swipe-genres" style="margin-top:10px;">${winner.genres.slice(0, 4).map((g) => `<span class="swipe-genre-tag">${esc(g)}</span>`).join('')}</div>` : ''}
              ${winner.pitch ? `<p class="rl-winner-pitch">${esc(winner.pitch)}</p>` : ''}
              <div class="rl-winner-actions">
                <a href="${esc(watchUrl(winner))}" target="_blank" rel="noopener noreferrer" class="btn btn-amber-solid btn-sm">${rt('watch')}</a>
                <button type="button" class="btn btn-surface btn-sm" data-rl-spin>${icon('refresh', { size: 13 })}<span>${rt('spinAgain')}</span></button>
                <button type="button" class="btn btn-ghost btn-sm" data-rl-veto>${icon('x', { size: 13 })}<span>${rt('veto')}</span></button>
              </div>
            </div>
          </div>
        ` : ''}

        <div class="match-setup-footer">
          <div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;">
            <span class="tabular-nums" style="font-size:0.84rem;color:${pool.length ? 'var(--text-secondary)' : '#fca5a5'};">
              ${pool.length ? rt('avail', pool.length, srcLbl) : rt('empty')}
            </span>
            ${vetoIds.size ? `<button type="button" class="btn btn-ghost btn-sm match-mini-btn" data-rl-veto-reset>${rt('vetoReset', vetoIds.size)}</button>` : ''}
          </div>
          <button type="button" class="btn btn-amber-solid btn-lg" data-rl-spin ${spinning || !pool.length ? 'disabled' : ''}>
            ${icon('target', { size: 15 })}<span>${spinning ? rt('spinning') : rt('spin')}</span>
          </button>
        </div>
      </div>
    `;

    hostEl.querySelector('#rl-al-input')?.addEventListener('input', (e) => { alUser = e.target.value; });
    hostEl.querySelector('#rl-al-form')?.addEventListener('submit', (e) => { e.preventDefault(); loadAniList(); });
  }

  function onClick(e) {
    if (!hostEl) return;
    const optBtn = e.target.closest('[data-rl-opt]');
    if (optBtn) {
      const key = optBtn.getAttribute('data-rl-opt');
      openOpt = openOpt === key ? null : key;
      render();
      return;
    }
    const srcBtn = e.target.closest('[data-rl-src]');
    if (srcBtn) {
      source = srcBtn.getAttribute('data-rl-src');
      winner = null;
      vetoIds.clear();
      if (source === 'catalog') openOpt = null;
      render();
      return;
    }
    if (e.target.closest('[data-rl-ext]')) { loadFromExtension(); return; }
    const typeBtn = e.target.closest('[data-rl-altype]');
    if (typeBtn) { alType = typeBtn.getAttribute('data-rl-altype'); render(); return; }
    const stBtn = e.target.closest('[data-rl-status]');
    if (stBtn) { alStatus = stBtn.getAttribute('data-rl-status'); winner = null; vetoIds.clear(); render(); return; }
    const lenBtn = e.target.closest('[data-rl-len]');
    if (lenBtn) { lenFilter = lenBtn.getAttribute('data-rl-len'); winner = null; openOpt = null; render(); return; }
    const logicBtn = e.target.closest('[data-rl-logic]');
    if (logicBtn) { genreMode = logicBtn.getAttribute('data-rl-logic') === 'and' ? 'and' : 'or'; winner = null; render(); return; }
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
    cancelSpin,
    rerender() {
      if (hostEl && hostEl.isConnected) render();
    }
  };
}
