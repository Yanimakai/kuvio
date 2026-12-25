/**
 * Kuvio Anti-Spoiler Shield (YouTube, Reddit, X/Twitter, TikTok).
 * Automatically blurs feed cards mentioning active (non-completed) works using
 * local titles, acronyms/short prefixes, hashtags, and AniList main characters.
 */
(() => {
  'use strict';

  const SPOILER_INDEX_KEY = 'spoiler_index_v1';
  const HOST = window.location.hostname.toLowerCase();

  const IS_YT = /(?:^|\.)youtube\.com$/i.test(HOST);
  const IS_REDDIT = /(?:^|\.)reddit\.com$/i.test(HOST);
  const IS_X = /(?:^|\.)(x|twitter)\.com$/i.test(HOST);
  const IS_TIKTOK = /(?:^|\.)tiktok\.com$/i.test(HOST);
  if (!IS_YT && !IS_REDDIT && !IS_X && !IS_TIKTOK) return;

  const CARD_SELECTORS = IS_YT
    ? 'ytd-rich-item-renderer, ytd-video-renderer, ytd-compact-video-renderer, ytd-grid-video-renderer, ytd-reel-item-renderer, ytm-video-with-context-renderer, ytm-rich-item-renderer'
    : IS_REDDIT
      ? 'shreddit-post, [data-testid="post-container"], .thing.link'
      : IS_TIKTOK
        ? '[data-e2e="recommend-list-item-container"], [data-e2e="search_top-item"], [data-e2e="search_video-item"], [data-e2e="user-post-item"], div[class*="DivItemContainerV2" i]'
        : 'article[data-testid="tweet"]';

  const CONTEXT_SIGNAL_RE =
    /\b(anime|anim[ée]|manga|manhwa|manhua|webtoon|light\s*novel|ln|episode|épisode|ep\.?\s*\d|saison|season|chapitre|chapter|ch\.?\s*\d|arc|spoiler|spoil|mort|death|dies|died|dead|kill|killed|fin|ending|finale|twist|plottwist|plot\s*twist|combat|fight|goat|goated|peak|ost|opening|op\b|ed\b|ending\b|scan|scans|vf|vostfr|sub|dub|crunchyroll|anilist|myanimelist|mal\b|perso|personnage|character|mc\b|protagonist|antagonist|villain)\b/i;

  const ANIME_SUBREDDIT_RE =
    /\/r\/(anime|manga|manhwa|manhua|webtoons|lightnovels|animememes|goodanimemes|shounen|seinen|franime|mangafrance|onepiece|naruto|jujutsukaisen|chainsawman|attackontitan|shingekinokyojin|vinlandsaga|berserk|kingdom|soloLeveling|tbate|frieren|dandadan|bleach|hunterxhunter|codegeass)\b/i;

  const SHIELD_I18N = {
    en: { label: 'Anti-Spoiler', reveal: 'Reveal', exclude: 'Stop hiding this work' },
    fr: { label: 'Anti-Spoil', reveal: 'Révéler', exclude: 'Ne plus masquer cette œuvre' },
    zh: { label: '防剧透', reveal: '显示', exclude: '不再屏蔽此作品' },
    es: { label: 'Anti-Spoiler', reveal: 'Mostrar', exclude: 'Dejar de ocultar esta obra' },
    ar: { label: 'مانع الحرق', reveal: 'إظهار', exclude: 'إيقاف إخفاء هذا العمل' },
    pt: { label: 'Anti-Spoiler', reveal: 'Mostrar', exclude: 'Parar de ocultar esta obra' },
    id: { label: 'Anti-Spoiler', reveal: 'Tampilkan', exclude: 'Berhenti sembunyikan' },
    ja: { label: 'ネタバレ防止', reveal: '表示', exclude: 'この作品を除外' },
    ru: { label: 'Анти-спойлер', reveal: 'Показать', exclude: 'Не скрывать это произведение' },
    de: { label: 'Anti-Spoiler', reveal: 'Anzeigen', exclude: 'Werk nicht mehr verbergen' },
    it: { label: 'Anti-Spoiler', reveal: 'Mostra', exclude: 'Non nascondere più' },
  };

  const SPOILER_GENERIC_WORDS = new Set([
    'the', 'and', 'for', 'with', 'from', 'that', 'this', 'your', 'into', 'over',
    'after', 'before', 'life', 'love', 'world', 'time', 'girl', 'boy', 'king',
    'hero', 'dark', 'blue', 'black', 'white', 'red', 'zero', 'home', 'days',
    'story', 'tales', 'diary', 'quest', 'magic', 'blade', 'sword', 'star', 'moon',
    'anime', 'manga', 'novel', 'movie', 'series', 'season', 'chapter', 'episode',
  ]);

  let enabled = false;
  let lang = 'en';
  let excludedIds = new Set();
  let matchers = []; // { id, title, strictRe, squeezedStrictRe, contextRe, hashtags }
  let scanTimer = null;

  function squeezeRepeats(s) {
    return String(s || '').replace(/([a-z])\1+/g, '$1');
  }

  function compactTag(raw) {
    return normalizeText(raw).replace(/[^\p{L}\p{N}]+/gu, '');
  }

  function buildAutoAcronym(title) {
    const words = normalizeText(title)
      .replace(/[^\p{L}\p{N}\s'-]+/gu, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 0);
    if (words.length < 3 || words.length > 7) return '';
    const ac = words.map((w) => w[0]).join('');
    if (ac.length >= 3 && ac.length <= 6 && !SPOILER_GENERIC_WORDS.has(ac)) {
      return ac;
    }
    return '';
  }

  function st(key) {
    return SHIELD_I18N[lang]?.[key] || SHIELD_I18N.en[key];
  }

  function escapeRegex(s) {
    return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function normalizeText(raw) {
    return String(raw || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function compileTermRegex(terms, minLen = 3) {
    if (!Array.isArray(terms) || terms.length === 0) return null;
    const cleaned = terms
      .map((t) => normalizeText(t))
      .filter((t) => t.length >= minLen || (/[^\u0000-\u007f]/.test(t) && t.length >= 2))
      .sort((a, b) => b.length - a.length)
      .map(escapeRegex);
    if (cleaned.length === 0) return null;
    try {
      return new RegExp(`(?<![\\p{L}\\p{N}])(?:${cleaned.join('|')})(?![\\p{L}\\p{N}])`, 'u');
    } catch {
      return new RegExp(`\\b(?:${cleaned.join('|')})\\b`);
    }
  }

  function ensureStyles() {
    if (document.getElementById('kuvio-spoiler-style')) return;
    const style = document.createElement('style');
    style.id = 'kuvio-spoiler-style';
    style.textContent = `
      [data-kuvio-spoiler-masked="1"] {
        position: relative !important;
        overflow: hidden !important;
        border-radius: 12px !important;
      }
      [data-kuvio-spoiler-masked="1"] > :not([data-kuvio-spoiler-overlay="1"]) {
        filter: blur(15px) brightness(0.42) !important;
        pointer-events: none !important;
        user-select: none !important;
        transition: filter 0.18s ease !important;
      }
      [data-kuvio-spoiler-overlay="1"] {
        position: absolute !important;
        inset: 0 !important;
        z-index: 2147483000 !important;
        display: flex !important;
        flex-direction: column !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 10px !important;
        padding: 14px !important;
        background: rgba(11, 12, 16, 0.90) !important;
        backdrop-filter: blur(22px) !important;
        -webkit-backdrop-filter: blur(22px) !important;
        color: #f4f4f6 !important;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
        text-align: center !important;
        box-sizing: border-box !important;
      }
      .kuvio-sp-badge {
        display: inline-flex !important;
        align-items: center !important;
        gap: 6px !important;
        padding: 4px 10px !important;
        border-radius: 999px !important;
        border: 1px solid rgba(245, 184, 65, 0.55) !important;
        background: rgba(245, 184, 65, 0.12) !important;
        color: #f5b841 !important;
        font-size: 11px !important;
        font-weight: 700 !important;
        letter-spacing: 0.04em !important;
        text-transform: uppercase !important;
      }
      .kuvio-sp-title {
        font-size: 13px !important;
        font-weight: 600 !important;
        color: #f4f4f6 !important;
        max-width: 90% !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
        white-space: nowrap !important;
      }
      .kuvio-sp-actions {
        display: flex !important;
        align-items: center !important;
        gap: 8px !important;
      }
      .kuvio-sp-reveal {
        all: unset !important;
        cursor: pointer !important;
        padding: 6px 14px !important;
        border-radius: 999px !important;
        background: #f5b841 !important;
        color: #0b0c10 !important;
        font-size: 12px !important;
        font-weight: 700 !important;
      }
      .kuvio-sp-reveal:hover {
        filter: brightness(1.06) !important;
      }
      .kuvio-sp-exclude {
        all: unset !important;
        cursor: pointer !important;
        width: 26px !important;
        height: 26px !important;
        border-radius: 50% !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        border: 1px solid rgba(255, 255, 255, 0.22) !important;
        background: rgba(255, 255, 255, 0.08) !important;
        color: #d4d7df !important;
        font-size: 13px !important;
        font-weight: 700 !important;
      }
      .kuvio-sp-exclude:hover {
        background: rgba(239, 68, 68, 0.22) !important;
        border-color: rgba(239, 68, 68, 0.6) !important;
        color: #fecaca !important;
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  function createShieldIcon() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('width', '13');
    svg.setAttribute('height', '13');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2.2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    const p = document.createElementNS(ns, 'path');
    p.setAttribute('d', 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z');
    svg.appendChild(p);
    return svg;
  }

  function unmaskCard(card) {
    card.removeAttribute('data-kuvio-spoiler-masked');
    card.removeAttribute('data-kuvio-spoiler-id');
    card.querySelector('[data-kuvio-spoiler-overlay="1"]')?.remove();
  }

  function clearAllMasks() {
    document.querySelectorAll('[data-kuvio-spoiler-masked="1"]').forEach(unmaskCard);
  }

  function maskCard(card, matched) {
    if (card.getAttribute('data-kuvio-revealed') === '1') return;
    if (card.getAttribute('data-kuvio-spoiler-id') === matched.id) return;

    ensureStyles();
    unmaskCard(card);
    card.setAttribute('data-kuvio-spoiler-masked', '1');
    card.setAttribute('data-kuvio-spoiler-id', matched.id);

    const overlay = document.createElement('div');
    overlay.setAttribute('data-kuvio-spoiler-overlay', '1');
    for (const evt of ['click', 'mousedown', 'pointerdown']) {
      overlay.addEventListener(evt, (e) => e.stopPropagation());
    }

    const badge = document.createElement('div');
    badge.className = 'kuvio-sp-badge';
    badge.append(createShieldIcon(), document.createTextNode(st('label')));

    const titleEl = document.createElement('div');
    titleEl.className = 'kuvio-sp-title';
    titleEl.textContent = matched.title;

    const actions = document.createElement('div');
    actions.className = 'kuvio-sp-actions';

    const btnReveal = document.createElement('button');
    btnReveal.type = 'button';
    btnReveal.className = 'kuvio-sp-reveal';
    btnReveal.textContent = st('reveal');
    btnReveal.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      card.setAttribute('data-kuvio-revealed', '1');
      unmaskCard(card);
    });

    const btnExclude = document.createElement('button');
    btnExclude.type = 'button';
    btnExclude.className = 'kuvio-sp-exclude';
    btnExclude.title = st('exclude');
    btnExclude.setAttribute('aria-label', st('exclude'));
    btnExclude.textContent = '×';
    btnExclude.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      excludedIds.add(matched.id);
      matchers = matchers.filter((m) => m.id !== matched.id);
      document
        .querySelectorAll(`[data-kuvio-spoiler-id="${CSS.escape(matched.id)}"]`)
        .forEach(unmaskCard);
      try {
        chrome.runtime.sendMessage(
          { type: 'SPOILER_EXCLUDE_BOOKMARK', bookmarkId: matched.id },
          () => void chrome.runtime.lastError
        );
      } catch {
        // Silencieux
      }
    });

    actions.append(btnReveal, btnExclude);
    overlay.append(badge, titleEl, actions);
    card.appendChild(overlay);
  }

  function extractCardText(card) {
    const parts = [card.textContent || ''];
    card.querySelectorAll('img[alt]').forEach((img) => {
      const alt = img.getAttribute('alt');
      if (alt && alt.length >= 3) parts.push(alt);
    });
    if (IS_REDDIT) {
      const sub =
        card.getAttribute('subreddit-prefixed-name') ||
        card.getAttribute('subreddit-name') ||
        card.getAttribute('data-subreddit') ||
        '';
      if (sub) parts.push(`/r/${sub.replace(/^\/?r\//i, '')}`);
      const postTitle = card.getAttribute('post-title');
      if (postTitle) parts.push(postTitle);
      card.querySelectorAll('a[href*="/r/"]').forEach((a) => {
        const href = a.getAttribute('href') || '';
        const m = href.match(/\/r\/([a-z0-9_]+)/i);
        if (m) parts.push(`/r/${m[1]}`, m[1]);
        const txt = (a.textContent || '').trim();
        if (txt) parts.push(txt);
      });
      const subNameEl = card.querySelector('[data-testid="subreddit-name"], a[data-click-id="subreddit"], faceplate-hovercard[aria-label*="r/"]');
      if (subNameEl?.textContent) parts.push(subNameEl.textContent.trim());
      if (/\/comments\//i.test(window.location.pathname)) {
        const pathSub = window.location.pathname.match(/\/r\/([a-z0-9_]+)/i);
        if (pathSub) parts.push(`/r/${pathSub[1]}`, pathSub[1]);
      }
    }
    if (IS_TIKTOK) {
      card
        .querySelectorAll('[data-e2e="video-desc"], [data-e2e="search-card-video-caption"], [data-e2e="video-music"], a[href*="/tag/"], a[href*="/music/"]')
        .forEach((el) => {
          const txt = (el.textContent || '').trim();
          if (txt) parts.push(txt);
        });
    }
    return parts.join(' ');
  }

  function extractHashtags(text) {
    const tags = new Set();
    const matches = String(text || '').match(/#([\p{L}\p{N}_]{2,40})/gu);
    if (!matches) return tags;
    for (const m of matches) {
      const clean = compactTag(m.slice(1));
      if (clean.length >= 2) {
        tags.add(clean);
        if (clean.length >= 7 && !/[^\u0000-\u007f]/.test(clean)) {
          tags.add(squeezeRepeats(clean));
        }
      }
    }
    return tags;
  }

  function extractSubreddits(card) {
    const subs = new Set();
    const addSub = (rawSub) => {
      const clean = compactTag(String(rawSub || '').replace(/^\/?r\//i, ''));
      if (clean.length >= 3) {
        subs.add(clean);
        if (clean.length >= 7 && !/[^\u0000-\u007f]/.test(clean)) {
          subs.add(squeezeRepeats(clean));
        }
      }
    };
    addSub(card.getAttribute('subreddit-prefixed-name'));
    addSub(card.getAttribute('subreddit-name'));
    addSub(card.getAttribute('data-subreddit'));
    card.querySelectorAll('a[href*="/r/"]').forEach((a) => {
      const href = a.getAttribute('href') || '';
      const m = href.match(/\/r\/([a-z0-9_]{2,40})/i);
      if (m) addSub(m[1]);
    });
    const pathSub = window.location.pathname.match(/\/r\/([a-z0-9_]{2,40})/i);
    if (pathSub) addSub(pathSub[1]);
    return subs;
  }

  function matchCard(card) {
    const raw = extractCardText(card);
    if (!raw || raw.length < 3) return null;
    const norm = normalizeText(raw);
    const squeezedNorm = squeezeRepeats(norm);
    const dehyphenatedNorm = norm.replace(/([\p{L}\p{N}])-([\p{L}\p{N}])/gu, '$1$2');
    const spacedHyphenNorm = norm.replace(/([\p{L}\p{N}])-([\p{L}\p{N}])/gu, '$1 $2');
    const hasHyphenVariants = dehyphenatedNorm !== norm || spacedHyphenNorm !== norm;
    const squeezedDehyphenated = hasHyphenVariants ? squeezeRepeats(dehyphenatedNorm) : squeezedNorm;
    const tags = extractHashtags(raw);
    const subreddits = IS_REDDIT ? extractSubreddits(card) : null;
    const hasContext = CONTEXT_SIGNAL_RE.test(norm) || (IS_REDDIT && ANIME_SUBREDDIT_RE.test(raw));

    for (const m of matchers) {
      if (m.strictRe) {
        if (m.strictRe.test(norm)) return m;
        if (hasHyphenVariants && (m.strictRe.test(dehyphenatedNorm) || m.strictRe.test(spacedHyphenNorm))) {
          return m;
        }
      }
      if (m.squeezedStrictRe) {
        if (m.squeezedStrictRe.test(squeezedNorm)) return m;
        if (squeezedDehyphenated !== squeezedNorm && m.squeezedStrictRe.test(squeezedDehyphenated)) {
          return m;
        }
      }
      if (m.hashtags.size > 0 && tags.size > 0) {
        for (const t of tags) {
          if (m.hashtags.has(t)) return m;
        }
      }
      if (subreddits && subreddits.size > 0 && m.hashtags.size > 0) {
        for (const s of subreddits) {
          if ((s.length >= 5 || (s.length >= 3 && hasContext)) && m.hashtags.has(s)) {
            return m;
          }
        }
      }
      if (hasContext && m.contextRe) {
        if (m.contextRe.test(norm)) return m;
        if (hasHyphenVariants && (m.contextRe.test(dehyphenatedNorm) || m.contextRe.test(spacedHyphenNorm))) {
          return m;
        }
      }
    }
    return null;
  }

  function scanFeed() {
    if (!enabled || matchers.length === 0) {
      clearAllMasks();
      return;
    }
    const cards = document.querySelectorAll(CARD_SELECTORS);
    for (let i = 0; i < cards.length && i < 200; i++) {
      const card = cards[i];
      if (card.getAttribute('data-kuvio-revealed') === '1') continue;
      if (card.getAttribute('data-kuvio-spoiler-masked') === '1') continue;
      const matched = matchCard(card);
      if (matched) maskCard(card, matched);
    }
  }

  function scheduleScan() {
    if (!enabled || document.hidden || scanTimer) return;
    scanTimer = setTimeout(() => {
      scanTimer = null;
      if (!document.hidden) scanFeed();
    }, 200);
  }

  function rebuildMatchers(bookmarksDict, indexObj) {
    const activeTypes = new Set(['anime', 'manga', 'manhwa', 'manhua', 'ln', 'series', 'movie', 'book']);
    const indexEntries = indexObj?.entries && typeof indexObj.entries === 'object' ? indexObj.entries : {};
    const next = [];

    for (const bm of Object.values(bookmarksDict || {})) {
      if (!bm || !bm.id || !bm.title) continue;
      if (!activeTypes.has(bm.type)) continue;
      if (bm.status === 'completed' || bm.status === 'dropped') continue;
      if (excludedIds.has(bm.id)) continue;

      const idx = indexEntries[bm.id];
      const strictSet = new Set(Array.isArray(idx?.strictTerms) ? idx.strictTerms : []);
      const contextSet = new Set(Array.isArray(idx?.contextTerms) ? idx.contextTerms : []);
      const hashtags = new Set(Array.isArray(idx?.hashtags) ? idx.hashtags : []);

      // Always derive local article-stripped, colon-prefix, acronym, and hashtag variants
      // so newly added bookmarks work immediately even before AniList enrichment finishes.
      const localTitles = [bm.title, ...(Array.isArray(bm.aliases) ? bm.aliases : [])];
      for (const rt of localTitles) {
        const clean = String(rt || '').trim();
        if (!clean) continue;
        const norm = normalizeText(clean);
        if (!norm) continue;
        const hasNonLatin = /[^\u0000-\u007f]/.test(norm);

        if ((norm.length >= 5 || (hasNonLatin && norm.length >= 2)) && !SPOILER_GENERIC_WORDS.has(norm)) {
          strictSet.add(norm);
        } else if (norm.length >= 3 && norm.length <= 4 && !SPOILER_GENERIC_WORDS.has(norm)) {
          contextSet.add(norm);
        }

        const colonIdx = clean.indexOf(':');
        if (colonIdx > 0) {
          const prefix = normalizeText(clean.slice(0, colonIdx));
          if (prefix.length >= 3 && prefix.length <= 16 && !SPOILER_GENERIC_WORDS.has(prefix)) {
            if (prefix.length >= 6) strictSet.add(prefix);
            else contextSet.add(prefix);
            const pTag = compactTag(prefix);
            if (pTag.length >= 3) hashtags.add(pTag);
          }
        }

        const fullTag = compactTag(norm);
        if ((fullTag.length >= 5 || (hasNonLatin && fullTag.length >= 2)) && fullTag.length <= 40) {
          hashtags.add(fullTag);
        }

        const stripped = norm.replace(/^(?:the|a|an|le|la|les|l['’])\s+/i, '').trim();
        if (stripped && stripped !== norm && !SPOILER_GENERIC_WORDS.has(stripped)) {
          if (stripped.length >= 5) strictSet.add(stripped);
          const sTag = compactTag(stripped);
          if (sTag.length >= 5 && sTag.length <= 40) hashtags.add(sTag);
        }

        const ac = buildAutoAcronym(clean);
        if (ac) {
          contextSet.add(ac);
          hashtags.add(ac);
        }
      }

      const strictTerms = Array.from(strictSet);
      const contextTerms = Array.from(contextSet);
      const squeezedStrictTerms = strictTerms
        .map((t) => normalizeText(t))
        .filter((t) => t.length >= 7 && !/[^\u0000-\u007f]/.test(t))
        .map((t) => squeezeRepeats(t))
        .filter((t) => t.length >= 5);

      for (const h of Array.from(hashtags)) {
        if (h.length >= 7 && !/[^\u0000-\u007f]/.test(h)) {
          hashtags.add(squeezeRepeats(h));
        }
      }

      const strictRe = compileTermRegex(strictTerms);
      const squeezedStrictRe = compileTermRegex(squeezedStrictTerms, 5);
      const contextRe = compileTermRegex(contextTerms);
      if (!strictRe && !squeezedStrictRe && !contextRe && hashtags.size === 0) continue;

      next.push({ id: bm.id, title: bm.title, strictRe, squeezedStrictRe, contextRe, hashtags });
    }
    matchers = next;

    // Immediately unmask any card whose work was completed/excluded
    const activeIds = new Set(next.map((m) => m.id));
    document.querySelectorAll('[data-kuvio-spoiler-masked="1"]').forEach((card) => {
      if (!activeIds.has(card.getAttribute('data-kuvio-spoiler-id'))) unmaskCard(card);
    });
  }

  async function loadAndApply() {
    try {
      const res = await chrome.storage.local.get(['settings_v1', 'bookmarks_v1', SPOILER_INDEX_KEY]);
      const settings = res?.settings_v1 || {};
      enabled = Boolean(settings.spoilerShieldEnabled);
      if (settings.language && SHIELD_I18N[settings.language]) lang = settings.language;
      excludedIds = new Set(Array.isArray(settings.spoilerExcludedIds) ? settings.spoilerExcludedIds : []);

      if (!enabled) {
        clearAllMasks();
        return;
      }

      rebuildMatchers(res?.bookmarks_v1, res?.[SPOILER_INDEX_KEY]);
      scanFeed();
    } catch {
      // Silencieux
    }
  }

  chrome.storage?.onChanged?.addListener((changes, area) => {
    if (area !== 'local') return;
    if (changes.settings_v1 || changes.bookmarks_v1 || changes[SPOILER_INDEX_KEY]) {
      loadAndApply();
    }
  });

  async function init() {
    await loadAndApply();
    if (enabled) {
      try {
        chrome.runtime.sendMessage({ type: 'SPOILER_INDEX_REFRESH' }, () => void chrome.runtime.lastError);
      } catch {
        // Silencieux
      }
    }
    const observer = new MutationObserver(scheduleScan);
    if (document.body) {
      observer.observe(document.body, { childList: true, subtree: true });
    }
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && enabled) scanFeed();
    });
  }

  if (document.readyState === 'complete') {
    setTimeout(init, 300);
  } else {
    window.addEventListener('load', () => setTimeout(init, 300), { once: true });
  }
})();
