// Kuvio Daily - Blind Test Openings / Endings / OST Controller
// Heardle-style progressive audio guessing game (5s -> 10s -> 18s -> 30s)
// Powered by iTunes Search API HD 30s .m4a previews (works on Chrome, Firefox, Edge & Safari/iOS).

import {
  BLINDTEST_ANIME_CHOICES,
  getBlindTestPool,
  isSameAnimeAnswer,
  resolveTrackPreview
} from '../../data/blindtest-engine.js?v=24';
import { getLang } from '../i18n.js?v=24';
import { icon } from '../icons.js?v=24';

const SNIPPET_STEPS = [5, 10, 18, 30];
const BT_SAVE_PREFIX = 'kuvio_bt_daily_v1_';
const BT_BEST_KEY = 'kuvio_bt_best_v1';

const BT_COPY = {
  fr: {
    packAll: 'Tout',
    packOp: 'Openings',
    packEd: 'Endings & OST',
    loading: 'Chargement de l\'extrait audio HD...',
    errLoad: 'Impossible de charger l\'extrait audio. Clique pour réessayer.',
    emptyPersonal: 'Importe d\'abord ta liste AniList, MAL ou Kuvio dans « Ma Liste » ci-dessus pour jouer sur tes propres animés !',
    fewPersonal: (n) => `${n} thème${n > 1 ? 's' : ''} trouvé${n > 1 ? 's' : ''} dans ta liste`,
    retry: 'Réessayer',
    playHint: 'Appuie sur Espace ou clique pour écouter',
    playing: 'Lecture en cours...',
    paused: 'En pause',
    unlockedLbl: (s) => `Extrait débloqué : ${s}s`,
    fullLbl: 'Extrait complet (30s)',
    searchPh: 'Tape le nom de l\'animé (ex. Frieren, SNK, JJK...)',
    skipBtn: (nextS) => `+${nextS}s / Passer`,
    skipLast: 'Abandonner',
    giveUp: 'Abandonner',
    skipped: 'Passé',
    clueType: 'Type',
    clueYear: 'Année',
    clueArtist: 'Artiste',
    wonTitle: 'Bien joué !',
    lostTitle: 'C\'était :',
    wonSub: (tries, sec) => `Trouvé en ${tries}/4 (${sec}s)`,
    share: 'Copier le résultat',
    copied: 'Résultat Blind Test copié !',
    nextTrack: 'Thème suivant →',
    streak: 'Streak',
    best: 'Record',
    nextDailyIn: 'Prochain défi dans',
    vol: 'Volume',
    alreadyTried: 'Déjà proposé !',
    poolCount: (n) => `${n} thèmes`
  },
  en: {
    packAll: 'All',
    packOp: 'Openings',
    packEd: 'Endings & OST',
    loading: 'Loading HD audio preview...',
    errLoad: 'Could not load audio preview. Click to retry.',
    emptyPersonal: 'Import your AniList, MAL or Kuvio library in "My List" above to play using your own anime!',
    fewPersonal: (n) => `${n} matching theme${n > 1 ? 's' : ''} from your list`,
    retry: 'Retry',
    playHint: 'Press Space or click to listen',
    playing: 'Playing...',
    paused: 'Paused',
    unlockedLbl: (s) => `Unlocked snippet: ${s}s`,
    fullLbl: 'Full preview (30s)',
    searchPh: 'Type the anime name (e.g. Frieren, AoT, JJK...)',
    skipBtn: (nextS) => `+${nextS}s / Skip`,
    skipLast: 'Give Up',
    giveUp: 'Give Up',
    skipped: 'Skipped',
    clueType: 'Type',
    clueYear: 'Year',
    clueArtist: 'Artist',
    wonTitle: 'Nailed it!',
    lostTitle: 'The answer was:',
    wonSub: (tries, sec) => `Solved in ${tries}/4 (${sec}s)`,
    share: 'Copy Result',
    copied: 'Blind Test result copied!',
    nextTrack: 'Next Track →',
    streak: 'Streak',
    best: 'Best',
    nextDailyIn: 'Next puzzle in',
    vol: 'Volume',
    alreadyTried: 'Already guessed!',
    poolCount: (n) => `${n} themes`
  }
};

function bt(key, ...args) {
  const dict = BT_COPY[getLang()] || BT_COPY.en;
  const v = dict[key];
  return typeof v === 'function' ? v(...args) : v ?? key;
}

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeHttpUrl(raw) {
  if (!raw || typeof raw !== 'string') return '';
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : '';
  } catch {
    return '';
  }
}

function safeColor(raw, fallback = '#1e293b') {
  const s = String(raw || '').trim();
  return /^#[0-9a-fA-F]{3,8}$/.test(s) ? s : fallback;
}

function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

// Deterministic equalizer bar heights for crisp studio aesthetics
const EQ_BARS = Array.from({ length: 36 }, (_, i) => {
  const wave = Math.sin(i * 0.55) * 0.45 + Math.cos(i * 1.15) * 0.3 + 0.55;
  return Math.max(20, Math.min(96, Math.round(wave * 78)));
});

export function createBlindTestController({ showToast, getUtcDateInfo, getCountdown, getPersonalItems }) {
  const audio = new Audio();
  audio.crossOrigin = 'anonymous';
  audio.preload = 'auto';
  let volume = 0.72;
  try {
    const sv = Number(localStorage.getItem('kuvio_bt_vol'));
    if (Number.isFinite(sv) && sv >= 0 && sv <= 1) volume = sv;
  } catch {}
  audio.volume = volume;

  let hostEl = null;
  let activePack = 'all'; // 'all' | 'op' | 'ed' | 'personal'
  let runType = 'daily'; // 'daily' | 'practice'

  let track = null;
  let preview = null;
  let loading = false;
  let loadError = false;
  let loadToken = 0;

  // Guesses: array of { kind: 'guess' | 'skip', text: string, ok?: boolean }
  let guesses = [];
  let won = false;
  let gaveUp = false;
  let isPlaying = false;
  let rafId = null;

  let streak = 0;
  let best = 0;
  try { best = Number(localStorage.getItem(BT_BEST_KEY)) || 0; } catch {}
  const recentIds = new Set();

  let query = '';
  let dropdownOpen = false;
  let hlIdx = 0;

  function maxDuration() {
    if (won || gaveUp) return 30;
    return SNIPPET_STEPS[Math.min(guesses.length, SNIPPET_STEPS.length - 1)];
  }

  function stopAudio() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    try { audio.pause(); audio.currentTime = 0; } catch {}
    isPlaying = false;
    updatePlaybackDom();
  }

  function updatePlaybackDom() {
    if (!hostEl) return;
    const playBtn = hostEl.querySelector('[data-bt-play]');
    const eqWrap = hostEl.querySelector('.bt-eq');
    const progFill = hostEl.querySelector('.bt-prog-fill');
    const timeEl = hostEl.querySelector('.bt-time-now');
    const limit = maxDuration();
    const cur = Math.min(audio.currentTime || 0, limit);
    const pct = Math.min(100, (cur / 30) * 100);

    if (playBtn) {
      playBtn.setAttribute('aria-label', isPlaying ? 'Pause' : 'Play');
      playBtn.innerHTML = isPlaying
        ? icon('pause', { size: 22 })
        : icon('play', { size: 22 });
      playBtn.classList.toggle('playing', isPlaying);
    }
    if (eqWrap) eqWrap.classList.toggle('playing', isPlaying);
    if (progFill) progFill.style.width = `${pct}%`;
    if (timeEl) timeEl.textContent = `${cur.toFixed(1)}s`;
  }

  function tickPlayback() {
    if (!isPlaying) return;
    const limit = maxDuration();
    if (audio.currentTime >= limit || audio.ended) {
      stopAudio();
      return;
    }
    updatePlaybackDom();
    rafId = requestAnimationFrame(tickPlayback);
  }

  async function togglePlay() {
    if (!preview?.previewUrl || loading) return;
    if (isPlaying) {
      stopAudio();
      return;
    }
    try {
      if (audio.src !== preview.previewUrl) audio.src = preview.previewUrl;
      audio.volume = volume;
      audio.currentTime = 0;
      await audio.play();
      isPlaying = true;
      updatePlaybackDom();
      rafId = requestAnimationFrame(tickPlayback);
    } catch {
      isPlaying = false;
      loadError = true;
      render();
    }
  }

  function dailyKey() {
    const { key } = getUtcDateInfo();
    return `${BT_SAVE_PREFIX}${activePack}_${key}`;
  }

  function saveDailyState() {
    if (runType !== 'daily' || !track) return;
    try {
      localStorage.setItem(dailyKey(), JSON.stringify({ trackId: track.id, guesses, won, gaveUp }));
    } catch {}
  }

  function pickTrackForRound(pool, offset = 0) {
    if (!pool.length) return null;
    if (runType === 'daily') {
      const { key } = getUtcDateInfo();
      const idx = (hashSeed(`kuvio:bt:v1:${activePack}:${key}`) + offset) % pool.length;
      return pool[idx];
    }
    const fresh = pool.filter((t) => !recentIds.has(t.id));
    const source = fresh.length ? fresh : pool;
    return source[Math.floor(Math.random() * source.length)];
  }

  async function loadRound(forceNew = false) {
    stopAudio();
    const pool = getBlindTestPool(activePack, getPersonalItems());
    if (!pool.length) {
      track = null;
      preview = null;
      loading = false;
      loadError = false;
      render();
      return;
    }

    if (runType === 'daily' && !forceNew) {
      try {
        const saved = JSON.parse(localStorage.getItem(dailyKey()) || 'null');
        if (saved && saved.trackId) {
          const found = pool.find((t) => t.id === saved.trackId);
          if (found) {
            track = found;
            guesses = Array.isArray(saved.guesses) ? saved.guesses : [];
            won = Boolean(saved.won);
            gaveUp = Boolean(saved.gaveUp);
            query = '';
            dropdownOpen = false;
            await resolveCurrentOrFallback(pool, 0);
            return;
          }
        }
      } catch {}
    }

    guesses = [];
    won = false;
    gaveUp = false;
    query = '';
    dropdownOpen = false;

    const myToken = ++loadToken;
    loading = true;
    loadError = false;
    render();

    let resolvedTrack = null;
    let resolvedPreview = null;
    for (let attempt = 0; attempt < Math.min(6, pool.length); attempt++) {
      const candidate = pickTrackForRound(pool, attempt);
      if (!candidate) break;
      const res = await resolveTrackPreview(candidate);
      if (myToken !== loadToken) return;
      if (res && res.previewUrl) {
        resolvedTrack = candidate;
        resolvedPreview = res;
        break;
      }
      if (runType === 'practice') recentIds.add(candidate.id);
    }

    if (myToken !== loadToken) return;
    track = resolvedTrack;
    preview = resolvedPreview;
    loading = false;
    loadError = !resolvedPreview;
    if (track && runType === 'practice') {
      recentIds.add(track.id);
      if (recentIds.size > Math.min(40, pool.length - 1)) recentIds.clear();
    }
    render();
  }

  async function resolveCurrentOrFallback(pool, attempt) {
    const myToken = ++loadToken;
    loading = true;
    loadError = false;
    render();
    const res = await resolveTrackPreview(track);
    if (myToken !== loadToken) return;
    if (res && res.previewUrl) {
      preview = res;
      loading = false;
      loadError = false;
      render();
    } else if (attempt < 5 && !won && !gaveUp && !guesses.length) {
      track = pickTrackForRound(pool, attempt + 1);
      await resolveCurrentOrFallback(pool, attempt + 1);
    } else {
      preview = null;
      loading = false;
      loadError = true;
      render();
    }
  }

  function getFilteredChoices() {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const tried = new Set(guesses.filter((g) => g.kind === 'guess').map((g) => g.text.toLowerCase()));
    return BLINDTEST_ANIME_CHOICES.filter((c) => !tried.has(c.anime.toLowerCase()))
      .filter((c) => c.anime.toLowerCase().includes(q) || c.aliases.some((a) => a.toLowerCase().includes(q)))
      .slice(0, 8);
  }

  function submitGuess(animeTitle) {
    if (!track || won || gaveUp) return;
    const clean = String(animeTitle || '').trim();
    if (!clean) return;
    if (guesses.some((g) => g.kind === 'guess' && g.text.toLowerCase() === clean.toLowerCase())) {
      showToast(bt('alreadyTried'));
      return;
    }

    const ok = isSameAnimeAnswer(track, clean);
    guesses.push({ kind: 'guess', text: clean, ok });
    query = '';
    dropdownOpen = false;
    hlIdx = 0;

    if (ok) {
      won = true;
      if (runType === 'practice') {
        streak += 1;
        if (streak > best) {
          best = streak;
          try { localStorage.setItem(BT_BEST_KEY, String(best)); } catch {}
        }
      }
    } else if (guesses.length >= SNIPPET_STEPS.length) {
      gaveUp = true;
      if (runType === 'practice') streak = 0;
    }

    saveDailyState();
    render();
  }

  function skipStep() {
    if (!track || won || gaveUp) return;
    stopAudio();
    if (guesses.length + 1 >= SNIPPET_STEPS.length) {
      guesses.push({ kind: 'skip', text: bt('skipped') });
      gaveUp = true;
      if (runType === 'practice') streak = 0;
    } else {
      guesses.push({ kind: 'skip', text: bt('skipped') });
    }
    query = '';
    dropdownOpen = false;
    saveDailyState();
    render();
  }

  function giveUp() {
    if (!track || won || gaveUp) return;
    stopAudio();
    while (guesses.length < SNIPPET_STEPS.length) {
      guesses.push({ kind: 'skip', text: bt('skipped') });
    }
    gaveUp = true;
    if (runType === 'practice') streak = 0;
    saveDailyState();
    render();
  }

  function shareResult() {
    if (!track) return;
    const { dayNum } = getUtcDateInfo();
    const icons = Array.from({ length: SNIPPET_STEPS.length }, (_, i) => {
      const g = guesses[i];
      if (!g) return '⬜';
      if (g.kind === 'skip') return '⬛';
      return g.ok ? '🟩' : '🟥';
    }).join('');
    const tries = guesses.length;
    const sec = SNIPPET_STEPS[Math.min(tries - 1, SNIPPET_STEPS.length - 1)];
    const header = runType === 'daily' ? `Kuvio Blind Test #${dayNum}` : 'Kuvio Blind Test (Endless)';
    const status = won ? `${tries}/4 (${sec}s)` : 'X/4';
    const txt = `${header} · ${status}\n${icons}\nhttps://yanimakai.github.io/kuvio/#/daily?mode=blindtest`;
    navigator.clipboard?.writeText(txt).then(() => showToast(bt('copied'))).catch(() => showToast(bt('copied')));
  }

  function render() {
    if (!hostEl) return;
    const wasFocused = document.activeElement?.id === 'bt-search-input';
    const selStart = wasFocused ? document.activeElement.selectionStart : null;

    const pool = getBlindTestPool(activePack, getPersonalItems());
    const finished = won || gaveUp;
    const stepIdx = Math.min(guesses.length, SNIPPET_STEPS.length - 1);
    const limit = maxDuration();
    const nextLimit = SNIPPET_STEPS[stepIdx + 1] || 30;
    const unlockedPct = Math.min(100, (limit / 30) * 100);
    const opts = !finished ? getFilteredChoices() : [];

    const safeArtwork = safeHttpUrl(preview?.artwork);
    hostEl.innerHTML = `
      <div class="bt-wrap">
        <div class="bt-top-strip">
          <div class="daily-pack-row">
            <button type="button" class="tracker-tab-btn ${activePack === 'all' ? 'active' : ''}" data-bt-subpack="all">${bt('packAll')}</button>
            <button type="button" class="tracker-tab-btn ${activePack === 'op' ? 'active' : ''}" data-bt-subpack="op">${bt('packOp')}</button>
            <button type="button" class="tracker-tab-btn ${activePack === 'ed' ? 'active' : ''}" data-bt-subpack="ed">${bt('packEd')}</button>
            ${activePack === 'personal' ? `<span class="badge badge-amber">${bt('fewPersonal', pool.length)}</span>` : `<span class="badge">${bt('poolCount', pool.length)}</span>`}
          </div>
          ${runType === 'practice' ? `
            <div class="daily-stats-strip">
              <span class="daily-stat-pill">${icon('flame', { size: 14 })} ${bt('streak')} <strong>${streak}</strong></span>
              <span class="daily-stat-pill">${icon('trophy', { size: 14 })} ${bt('best')} <strong>${best}</strong></span>
            </div>
          ` : ''}
        </div>

        ${
          !pool.length
            ? `<div class="hl-gameover"><p style="color:var(--text-secondary);">${bt('emptyPersonal')}</p></div>`
            : loading
              ? `<div class="blind-stage spotlight-card"><div class="bt-loading">${icon('headphones', { size: 16 })} <span>${bt('loading')}</span></div></div>`
              : loadError || !track
                ? `<div class="blind-stage spotlight-card">
                     <p style="color:#fca5a5;margin-bottom:14px;">${bt('errLoad')}</p>
                     <button type="button" class="btn btn-amber btn-sm" data-bt-retry>${bt('retry')}</button>
                   </div>`
                : `
          ${finished ? `
            <div class="daily-victory ${gaveUp ? 'gave-up' : ''}" style="max-width:700px;">
              <div class="daily-victory-cover" style="background:${safeColor(track.color)};width:108px;height:108px;border-radius:14px;">
                ${safeArtwork ? `<img src="${esc(safeArtwork)}" alt="" />` : icon('music', { size: 32 })}
              </div>
              <div>
                <span class="badge badge-amber" style="margin-bottom:6px;">${esc(track.label)} · ${Number(track.year) || ''}</span>
                <h2>${won ? bt('wonTitle') : bt('lostTitle')} ${esc(track.anime)}</h2>
                <p class="daily-victory-sub">
                  <strong style="color:var(--text-primary);">${esc(track.song)}</strong> · ${esc(track.artist)}
                  ${won ? ` · <span style="color:#6ee7b7;font-weight:700;">${bt('wonSub', guesses.length, SNIPPET_STEPS[Math.min(guesses.length - 1, 3)])}</span>` : ''}
                  ${runType === 'daily' ? ` · ${bt('nextDailyIn')} <strong id="daily-countdown" style="font-family:var(--font-mono);color:var(--amber-300);">${esc(getCountdown())}</strong>` : ''}
                </p>
                <div class="daily-victory-actions">
                  <button type="button" class="btn btn-amber-solid btn-sm" data-bt-share>${icon('copy', { size: 13 })} ${bt('share')}</button>
                  ${runType === 'practice' ? `<button type="button" class="btn btn-amber btn-sm" data-bt-next>${bt('nextTrack')}</button>` : ''}
                </div>
              </div>
            </div>
          ` : ''}

          <div class="blind-stage spotlight-card">
            <div class="bt-clues-row">
              <span class="badge badge-amber">${bt('clueType')}: ${esc(track.kind)}</span>
              ${stepIdx >= 1 || finished ? `<span class="badge badge-amber">${bt('clueYear')}: ${Number(track.year) || ''}</span>` : `<span class="badge" style="opacity:0.55;">${icon('lock', { size: 12 })} ${bt('clueYear')}</span>`}
              ${stepIdx >= 2 || finished ? `<span class="badge badge-amber">${bt('clueArtist')}: ${esc(track.artist)}</span>` : `<span class="badge" style="opacity:0.55;">${icon('lock', { size: 12 })} ${bt('clueArtist')}</span>`}
            </div>

            <div class="bt-player-core">
              <button type="button" class="bt-play-btn ${isPlaying ? 'playing' : ''}" data-bt-play aria-label="Play">
                ${isPlaying ? icon('pause', { size: 22 }) : icon('play', { size: 22 })}
              </button>

              <div class="bt-eq ${isPlaying ? 'playing' : ''}" aria-hidden="true">
                ${EQ_BARS.map((h, i) => `<span style="--h:${h}%;--d:${(i % 9) * 0.08}s;"></span>`).join('')}
              </div>
            </div>

            <div class="bt-progress-shell">
              <div class="bt-prog-track">
                <div class="bt-prog-unlocked" style="width:${unlockedPct}%"></div>
                <div class="bt-prog-fill" style="width:0%"></div>
                ${SNIPPET_STEPS.slice(0, 3).map((s) => `<span class="bt-prog-tick" style="left:${(s / 30) * 100}%"></span>`).join('')}
              </div>
              <div class="bt-prog-meta">
                <span class="bt-time-now">0.0s</span>
                <span style="color:var(--amber-300);font-weight:700;">${finished ? bt('fullLbl') : bt('unlockedLbl', limit)}</span>
                <span>30s</span>
              </div>
            </div>

            <div class="bt-player-foot">
              <span style="font-size:0.76rem;color:var(--text-muted);">${bt('playHint')}</span>
              <label class="bt-vol-wrap">
                <span class="bt-vol-icon" style="display:inline-flex;align-items:center;color:var(--text-secondary);">${volume <= 0 ? icon('volumeOff', { size: 15 }) : icon('volume', { size: 15 })}</span>
                <input type="range" id="bt-vol-slider" min="0" max="1" step="0.02" value="${volume}" aria-label="${bt('vol')}" />
              </label>
            </div>
          </div>

          <div class="bt-slots">
            ${SNIPPET_STEPS.map((sec, idx) => {
              const g = guesses[idx];
              if (!g) {
                return `<div class="bt-slot empty"><span class="bt-slot-sec">${sec}s</span><span></span></div>`;
              }
              if (g.kind === 'skip') {
                return `<div class="bt-slot skip"><span class="bt-slot-sec">${sec}s</span><span class="bt-slot-text">${icon('skipForward', { size: 13 })} ${esc(g.text)}</span></div>`;
              }
              return `<div class="bt-slot ${g.ok ? 'ok' : 'bad'}"><span class="bt-slot-sec">${sec}s</span><span class="bt-slot-text">${g.ok ? icon('check', { size: 13 }) : icon('x', { size: 13 })} ${esc(g.text)}</span></div>`;
            }).join('')}
          </div>

          ${!finished ? `
            <div class="daily-search-wrap bt-search-wrap" style="max-width:680px;">
              <div class="daily-search-box">
                <span style="display:inline-flex;color:var(--text-muted);">${icon('search', { size: 17 })}</span>
                <input type="text" id="bt-search-input" class="daily-search-input" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="${dropdownOpen && opts.length > 0}" aria-controls="bt-dropdown" value="${esc(query)}" placeholder="${bt('searchPh')}" />
                <button type="button" class="btn btn-surface btn-sm" data-bt-skip>
                  ${stepIdx < SNIPPET_STEPS.length - 1 ? bt('skipBtn', nextLimit) : bt('skipLast')}
                </button>
              </div>
              <div class="daily-dropdown ${dropdownOpen && opts.length ? 'open' : ''}" id="bt-dropdown" role="listbox">
                ${opts.map((c, i) => `
                  <button type="button" class="daily-option ${i === hlIdx ? 'highlighted' : ''}" role="option" aria-selected="${i === hlIdx}" data-bt-pick="${esc(c.anime)}">
                    <div class="daily-opt-thumb" style="background:${safeColor(c.color)};width:30px;height:38px;">${esc(c.anime.slice(0, 2).toUpperCase())}</div>
                    <div>
                      <div class="daily-opt-title">${esc(c.anime)}</div>
                      <div class="daily-opt-meta">${Number(c.year) || ''}</div>
                    </div>
                  </button>
                `).join('')}
              </div>
              <div style="text-align:center;margin-top:10px;">
                <button type="button" class="btn btn-ghost btn-sm" style="font-size:0.78rem;" data-bt-giveup>${icon('flag', { size: 13 })} ${bt('giveUp')}</button>
              </div>
            </div>
          ` : ''}
        `}
      </div>
    `;

    updatePlaybackDom();

    const inp = hostEl.querySelector('#bt-search-input');
    if (inp) {
      if (wasFocused) {
        inp.focus();
        if (selStart !== null) { try { inp.setSelectionRange(selStart, selStart); } catch {} }
      }
      inp.addEventListener('input', (e) => {
        query = e.target.value;
        dropdownOpen = query.trim().length > 0;
        hlIdx = 0;
        const dd = hostEl.querySelector('#bt-dropdown');
        if (!dd) return;
        const list = getFilteredChoices();
        dd.classList.toggle('open', dropdownOpen && list.length > 0);
        inp.setAttribute('aria-expanded', String(dropdownOpen && list.length > 0));
        dd.innerHTML = list.map((c, i) => `
          <button type="button" class="daily-option ${i === hlIdx ? 'highlighted' : ''}" role="option" aria-selected="${i === hlIdx}" data-bt-pick="${esc(c.anime)}">
            <div class="daily-opt-thumb" style="background:${safeColor(c.color)};width:30px;height:38px;">${esc(c.anime.slice(0, 2).toUpperCase())}</div>
            <div>
              <div class="daily-opt-title">${esc(c.anime)}</div>
              <div class="daily-opt-meta">${Number(c.year) || ''}</div>
            </div>
          </button>
        `).join('');
      });
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          dropdownOpen = false;
          inp.setAttribute('aria-expanded', 'false');
          hostEl.querySelector('#bt-dropdown')?.classList.remove('open');
          return;
        }
        const list = getFilteredChoices();
        if (!list.length) return;
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          hlIdx = (hlIdx + 1) % list.length;
          const items = hostEl.querySelectorAll('#bt-dropdown .daily-option');
          items.forEach((el, i) => {
            el.classList.toggle('highlighted', i === hlIdx);
            el.setAttribute('aria-selected', String(i === hlIdx));
          });
          items[hlIdx]?.scrollIntoView({ block: 'nearest' });
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          hlIdx = (hlIdx - 1 + list.length) % list.length;
          const items = hostEl.querySelectorAll('#bt-dropdown .daily-option');
          items.forEach((el, i) => {
            el.classList.toggle('highlighted', i === hlIdx);
            el.setAttribute('aria-selected', String(i === hlIdx));
          });
          items[hlIdx]?.scrollIntoView({ block: 'nearest' });
        } else if (e.key === 'Enter' && query.trim().length > 0) {
          e.preventDefault();
          submitGuess((list[hlIdx] || list[0]).anime);
        }
      });
    }

    hostEl.querySelector('#bt-vol-slider')?.addEventListener('input', (e) => {
      volume = Number(e.target.value);
      audio.volume = volume;
      const vi = hostEl.querySelector('.bt-vol-icon');
      if (vi) vi.innerHTML = volume <= 0 ? icon('volumeOff', { size: 15 }) : icon('volume', { size: 15 });
      try { localStorage.setItem('kuvio_bt_vol', String(volume)); } catch {}
    });
  }

  function handleClick(e) {
    if (!hostEl) return;
    const subBtn = e.target.closest('[data-bt-subpack]');
    if (subBtn) {
      activePack = subBtn.getAttribute('data-bt-subpack');
      loadRound();
      return;
    }
    if (e.target.closest('[data-bt-play]')) { togglePlay(); return; }
    if (e.target.closest('[data-bt-skip]')) { skipStep(); return; }
    if (e.target.closest('[data-bt-giveup]')) { giveUp(); return; }
    if (e.target.closest('[data-bt-retry]')) { loadRound(true); return; }
    if (e.target.closest('[data-bt-next]')) { loadRound(true); return; }
    if (e.target.closest('[data-bt-share]')) { shareResult(); return; }
    const pickBtn = e.target.closest('[data-bt-pick]');
    if (pickBtn) { submitGuess(pickBtn.getAttribute('data-bt-pick')); }
  }

  window.addEventListener('kuvio:stop-audio', stopAudio);
  window.addEventListener('kuvio:route-leave', stopAudio);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopAudio();
  });

  document.addEventListener('keydown', (e) => {
    if (!hostEl || !hostEl.isConnected || !hostEl.closest('#route-daily.active')) return;
    if (e.code === 'Space' && !['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(document.activeElement?.tagName)) {
      e.preventDefault();
      togglePlay();
    }
  });

  document.addEventListener('click', (e) => {
    if (!dropdownOpen || !hostEl) return;
    if (!e.target.closest('.bt-search-wrap')) {
      dropdownOpen = false;
      hostEl.querySelector('#bt-dropdown')?.classList.remove('open');
    }
  });

  return {
    mount(el, { nextRunType, usePersonal }) {
      const packChanged = usePersonal ? activePack !== 'personal' : activePack === 'personal';
      const runChanged = nextRunType !== runType;
      runType = nextRunType;
      if (usePersonal) activePack = 'personal';
      else if (activePack === 'personal') activePack = 'all';

      if (hostEl !== el) {
        if (hostEl) hostEl.removeEventListener('click', handleClick);
        hostEl = el;
        hostEl.addEventListener('click', handleClick);
      }
      if (!track || packChanged || runChanged) {
        loadRound();
      } else {
        render();
      }
    },
    stop: stopAudio,
    newRound() {
      if (runType === 'practice') loadRound(true);
    },
    rerender() {
      if (hostEl && hostEl.isConnected) render();
    }
  };
}
