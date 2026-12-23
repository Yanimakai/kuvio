// Kuvio Studio Web - Command Palette (Ctrl+K / Cmd+K)
import { icon } from './icons.js?v=24';

const ITEMS = [
  { route: 'home', mode: null, icon: 'compass', groupFr: 'Navigation', groupEn: 'Navigation', fr: 'Accueil', en: 'Home', kw: 'home accueil start extension' },
  { route: 'daily', mode: 'character', icon: 'user', groupFr: 'Kuvio Daily', groupEn: 'Kuvio Daily', fr: 'Perso du Jour', en: 'Daily Character', kw: 'daily character perso guess' },
  { route: 'daily', mode: 'blindtest', icon: 'music', groupFr: 'Kuvio Daily', groupEn: 'Kuvio Daily', fr: 'Blind Test OP/OST', en: 'OP/OST Blind Test', kw: 'daily blindtest audio music song ost' },
  { route: 'daily', mode: 'timeline', icon: 'calendar', groupFr: 'Kuvio Daily', groupEn: 'Kuvio Daily', fr: 'Timeline', en: 'Timeline', kw: 'daily timeline year order date' },
  { route: 'daily', mode: 'higherlower', icon: 'trending', groupFr: 'Kuvio Daily', groupEn: 'Kuvio Daily', fr: 'Higher or Lower', en: 'Higher or Lower', kw: 'daily higher lower score popularity' },
  { route: 'daily', mode: 'noteguessr', icon: 'star', groupFr: 'Kuvio Daily', groupEn: 'Kuvio Daily', fr: 'NoteGuessr', en: 'NoteGuessr', kw: 'daily noteguessr rating note score' },
  { route: 'daily', mode: 'cover', icon: 'grid', groupFr: 'Kuvio Daily', groupEn: 'Kuvio Daily', fr: 'Cover 12 Tuiles', en: '12-Tile Cover', kw: 'daily cover tiles image poster' },
  { route: 'match', mode: 'auto', icon: 'heart', groupFr: 'Match à Deux & Tirage', groupEn: 'Duo Match & Solo Pick', fr: 'Match à Deux (Swipe HD)', en: 'Duo Match (HD Swipe)', kw: 'match swipe auto duo friend' },
  { route: 'match', mode: 'custom', icon: 'list', groupFr: 'Match à Deux & Tirage', groupEn: 'Duo Match & Solo Pick', fr: 'Match à Deux (Mes titres)', en: 'Duo Match (My Picks)', kw: 'match custom deck list picks' },
  { route: 'match', mode: 'roulette', icon: 'target', groupFr: 'Match à Deux & Tirage', groupEn: 'Duo Match & Solo Pick', fr: 'Tirage Solo', en: 'Solo Pick', kw: 'match roulette solo wheel random' },
  { route: 'affinity', mode: 'duel', icon: 'swords', groupFr: 'Affinite & DNA', groupEn: 'Affinity & DNA', fr: "Duel d'Affinite", en: 'Affinity Duel', kw: 'affinity duel compare friends clash' },
  { route: 'affinity', mode: 'dna', icon: 'dna', groupFr: 'Affinite & DNA', groupEn: 'Affinity & DNA', fr: 'Profil Taste DNA', en: 'Taste DNA Profile', kw: 'affinity dna profile stats studio' },
  { route: 'studio', mode: 'tierlist', icon: 'layers', groupFr: 'Studio', groupEn: 'Studio', fr: 'Tier List HD', en: 'HD Tier List', kw: 'studio tierlist ranking png' },
  { route: 'studio', mode: 'grid', icon: 'grid', groupFr: 'Studio', groupEn: 'Studio', fr: 'Grille 3x3 / 4x4', en: '3x3 / 4x4 Grid', kw: 'studio grid collage 3x3 4x4' },
  { route: 'studio', mode: 'tournament', icon: 'trophy', groupFr: 'Studio', groupEn: 'Studio', fr: 'Tournoi 1v1', en: '1v1 Tournament', kw: 'studio tournament bracket 1v1' },
  { route: 'tools', mode: 'calendar', icon: 'calendar', groupFr: 'Outils', groupEn: 'Tools', fr: 'Calendrier de la saison', en: 'Seasonal Calendar', kw: 'tools calendar airing schedule' },
  { route: 'tools', mode: 'binge', icon: 'calculator', groupFr: 'Outils', groupEn: 'Tools', fr: 'Calculateur de Binge', en: 'Binge Calculator', kw: 'tools binge calculator time duration' },
  { route: 'tools', mode: 'bridge', icon: 'link', groupFr: 'Outils', groupEn: 'Tools', fr: 'Ou reprendre ? (Bridge)', en: 'Where to Continue?', kw: 'tools bridge manga chapter anime' }
];

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function normalize(str) {
  return String(str || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function initCommandPalette({ navigateTo, getLang }) {
  const isMac = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || '');
  const kbdEl = document.getElementById('cmd-palette-kbd');
  if (kbdEl) kbdEl.textContent = isMac ? '\u2318K' : 'Ctrl K';

  const backdrop = document.createElement('div');
  backdrop.className = 'cmdk-backdrop';
  backdrop.id = 'cmdk-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', 'Command palette');
  backdrop.innerHTML = `
    <div class="cmdk-panel">
      <div class="cmdk-search-row">
        ${icon('search', { size: 17 })}
        <input type="text" class="cmdk-input" id="cmdk-input" autocomplete="off" spellcheck="false" />
        <button type="button" class="modal-close" id="cmdk-close" aria-label="Close">${icon('x', { size: 15 })}</button>
      </div>
      <div class="cmdk-list" id="cmdk-list" role="listbox"></div>
      <div class="cmdk-footer">
        <span id="cmdk-hint-nav"></span>
        <span><kbd class="cmdk-kbd">Esc</kbd></span>
      </div>
    </div>
  `;
  document.body.appendChild(backdrop);

  const input = backdrop.querySelector('#cmdk-input');
  const list = backdrop.querySelector('#cmdk-list');
  const closeBtn = backdrop.querySelector('#cmdk-close');
  const hintNav = backdrop.querySelector('#cmdk-hint-nav');
  let filtered = ITEMS.slice();
  let activeIdx = 0;
  let lastFocus = null;

  const isFr = () => getLang() === 'fr';

  function updateCopy() {
    input.placeholder = isFr() ? 'Aller vers un jeu, mode ou outil...' : 'Jump to any game, mode or tool...';
    hintNav.textContent = isFr() ? 'Fleches + Entree pour ouvrir' : 'Arrows + Enter to open';
  }

  function renderList() {
    const fr = isFr();
    if (!filtered.length) {
      list.innerHTML = `<div class="cmdk-empty">${esc(fr ? 'Aucun resultat' : 'No matching commands')}</div>`;
      return;
    }
    let html = '';
    let lastGroup = '';
    filtered.forEach((item, idx) => {
      const group = fr ? item.groupFr : item.groupEn;
      if (group !== lastGroup) {
        lastGroup = group;
        html += `<div class="cmdk-group-label">${esc(group)}</div>`;
      }
      const label = fr ? item.fr : item.en;
      const meta = item.mode ? `#/${item.route}` : '';
      html += `
        <button type="button" class="cmdk-item" role="option" data-cmdk-idx="${idx}" aria-selected="${idx === activeIdx}">
          <span class="cmdk-item-main">
            ${icon(item.icon, { size: 15 })}
            <span class="cmdk-item-title">${esc(label)}</span>
          </span>
          <span class="cmdk-item-meta">${esc(meta)}</span>
        </button>
      `;
    });
    list.innerHTML = html;
    list.querySelector(`[data-cmdk-idx="${activeIdx}"]`)?.scrollIntoView({ block: 'nearest' });
  }

  function applyFilter() {
    const q = normalize(input.value.trim());
    filtered = !q
      ? ITEMS.slice()
      : ITEMS.filter((it) => normalize(`${it.fr} ${it.en} ${it.groupFr} ${it.groupEn} ${it.kw}`).includes(q));
    activeIdx = 0;
    renderList();
  }

  function runItem(item) {
    if (!item) return;
    close();
    navigateTo(item.route);
    if (item.mode) {
      window.setTimeout(() => {
        window.dispatchEvent(new CustomEvent('kuvio:open-submode', {
          detail: { route: item.route, mode: item.mode }
        }));
      }, 0);
    }
  }

  function open() {
    if (backdrop.classList.contains('open')) return;
    lastFocus = document.activeElement;
    updateCopy();
    input.value = '';
    applyFilter();
    backdrop.classList.add('open');
    window.setTimeout(() => input.focus(), 0);
  }

  function close() {
    if (!backdrop.classList.contains('open')) return;
    backdrop.classList.remove('open');
    if (lastFocus && typeof lastFocus.focus === 'function') {
      try { lastFocus.focus(); } catch {}
    }
    lastFocus = null;
  }

  document.getElementById('cmd-palette-btn')?.addEventListener('click', open);
  closeBtn?.addEventListener('click', close);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });

  input.addEventListener('input', applyFilter);

  list.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cmdk-idx]');
    if (!btn) return;
    const idx = Number(btn.getAttribute('data-cmdk-idx'));
    if (Number.isInteger(idx) && filtered[idx]) runItem(filtered[idx]);
  });

  list.addEventListener('mousemove', (e) => {
    const btn = e.target.closest('[data-cmdk-idx]');
    if (!btn) return;
    const idx = Number(btn.getAttribute('data-cmdk-idx'));
    if (Number.isInteger(idx) && idx !== activeIdx) {
      activeIdx = idx;
      list.querySelectorAll('.cmdk-item').forEach((el, i) => {
        el.setAttribute('aria-selected', String(i === activeIdx));
      });
    }
  });

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (backdrop.classList.contains('open')) close();
      else open();
      return;
    }
    if (!backdrop.classList.contains('open')) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!filtered.length) return;
      activeIdx = (activeIdx + 1) % filtered.length;
      renderList();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!filtered.length) return;
      activeIdx = (activeIdx - 1 + filtered.length) % filtered.length;
      renderList();
    } else if (e.key === 'Enter') {
      if (document.activeElement === closeBtn) return;
      e.preventDefault();
      runItem(filtered[activeIdx]);
    } else if (e.key === 'Tab') {
      const focusables = [input, closeBtn, ...list.querySelectorAll('.cmdk-item')].filter(Boolean);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  return { open, close, updateCopy };
}
