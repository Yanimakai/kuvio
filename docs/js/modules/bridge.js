// Kuvio Studio Web · Where to Continue? (Anime -> Manga / Manhwa / Light Novel Bridge)
// Combines 88+ verified spoiler-free season bridges + live AniList GraphQL adaptation lookup for ANY anime.

import { BRIDGE_CATALOG, POPULAR_BRIDGE_SLUGS, normalizeBridgeQuery } from '../../data/bridge-catalog.js?v=23';
import { getLang } from '../i18n.js?v=23';
import { getHashParams } from '../router.js?v=23';
import { icon } from '../icons.js?v=23';

const ANILIST_DETAIL_CACHE = new Map();

function safeUrl(raw) {
  if (!raw || typeof raw !== 'string') return '';
  try {
    const u = new URL(raw, window.location.origin);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : '';
  } catch {
    return '';
  }
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 9000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

const BRIDGE_STRINGS = {
  fr: {
    kicker: 'Pont Animé → Manga / LN · Sans spoiler',
    title: 'Où reprendre après l\'animé ?',
    sub: 'Trouve le chapitre manga exact, le tome et le statut de la suite après une saison.',
    searchPh: 'Cherche un animé (ex. Vinland Saga, Jujutsu Kaisen, Frieren...)',
    searchLiveBtn: 'Chercher',
    searchingLive: 'Recherche...',
    verifiedBadge: 'Vérifié',
    liveBadge: 'AniList Live',
    seasonBtn: (n) => `Fin Saison ${n}`,
    mangaKicker: 'Reprendre en Manga / Manhwa',
    lnKicker: 'Reprendre en Light Novel',
    chapterLbl: (c) => `Chapitre ${c}`,
    volumeLbl: (v) => `Tome ${v}`,
    lnVolLbl: (v, c) => (c && c > 1 ? `Volume ${v} · Chapitre ${c}` : `Volume ${v}`),
    arcLbl: (a) => `Arc : ${a}`,
    sequelTitle: 'Suite en animé détectée :',
    sourceTitle: 'Œuvre originale :',
    sourceOriginal: 'Animé original (pas de manga ni de Light Novel à reprendre).',
    sourceMangaProgress: (title, ch, vol, status) =>
      `${title}${ch ? ` · ${ch} chapitres` : ''}${vol ? ` · ${vol} tomes` : ''}${status ? ` (${status})` : ''}`,
    liveUnverifiedHint: 'Cet animé n\'a pas encore son chapitre exact dans notre base vérifiée : voici sa source officielle et la suite en direct depuis AniList.',
    copyLink: 'Copier le lien',
    copiedLink: 'Lien direct copié.',
    copyText: 'Copier la réponse',
    copiedText: 'Réponse formatée copiée.',
    openAnilist: 'Voir sur AniList',
    dirTitle: (n) => `Base vérifiée (${n} animés)`,
    seasonsCount: (n) => `${n} saison${n > 1 ? 's' : ''} vérifiée${n > 1 ? 's' : ''}`,
    noLiveRes: 'Aucun animé trouvé sur AniList pour cette recherche.',
    extBanner: '<strong>Astuce :</strong> L\'extension Kuvio affiche ce bouton « Suite → » directement sur chaque animé terminé.',
    extBtn: 'Installer Kuvio',
    statusMap: { FINISHED: 'Terminé', RELEASING: 'En cours', NOT_YET_RELEASED: 'Annoncé', HIATUS: 'En pause', CANCELLED: 'Annulé' }
  },
  en: {
    kicker: 'Anime → Manga / LN Bridge · Spoiler-Free',
    title: 'Where to Continue?',
    sub: 'Find the exact manga chapter, volume and sequel status right after any anime season.',
    searchPh: 'Search any anime (e.g. Vinland Saga, Jujutsu Kaisen, Frieren...)',
    searchLiveBtn: 'Search',
    searchingLive: 'Searching...',
    verifiedBadge: 'Verified',
    liveBadge: 'AniList Live',
    seasonBtn: (n) => `After Season ${n}`,
    mangaKicker: 'Continue in Manga / Manhwa',
    lnKicker: 'Continue in Light Novel',
    chapterLbl: (c) => `Chapter ${c}`,
    volumeLbl: (v) => `Volume ${v}`,
    lnVolLbl: (v, c) => (c && c > 1 ? `Volume ${v} · Chapter ${c}` : `Volume ${v}`),
    arcLbl: (a) => `Arc: ${a}`,
    sequelTitle: 'Anime Sequel Found:',
    sourceTitle: 'Original Source:',
    sourceOriginal: 'Anime-original work (no manga or light novel continuation).',
    sourceMangaProgress: (title, ch, vol, status) =>
      `${title}${ch ? ` · ${ch} chapters` : ''}${vol ? ` · ${vol} volumes` : ''}${status ? ` (${status})` : ''}`,
    liveUnverifiedHint: 'No exact chapter mapped yet in our verified database: here is its official source and live sequel info from AniList.',
    copyLink: 'Copy link',
    copiedLink: 'Direct bridge link copied.',
    copyText: 'Copy answer',
    copiedText: 'Formatted answer copied.',
    openAnilist: 'View on AniList',
    dirTitle: (n) => `Verified Database (${n} anime)`,
    seasonsCount: (n) => `${n} verified season${n > 1 ? 's' : ''}`,
    noLiveRes: 'No anime found on AniList for that query.',
    extBanner: '<strong>Pro tip:</strong> The free Kuvio extension shows this "Continue →" bridge directly on every finished anime.',
    extBtn: 'Install Kuvio',
    statusMap: { FINISHED: 'Finished', RELEASING: 'Ongoing', NOT_YET_RELEASED: 'Announced', HIATUS: 'On Hiatus', CANCELLED: 'Cancelled' }
  }
};

function bt(key, ...args) {
  const lang = getLang();
  const dict = BRIDGE_STRINGS[lang] || BRIDGE_STRINGS.en;
  const val = dict[key];
  return typeof val === 'function' ? val(...args) : val ?? key;
}

function esc(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function fetchAniListMediaDetail(anilistId) {
  if (!anilistId) return null;
  if (ANILIST_DETAIL_CACHE.has(anilistId)) return ANILIST_DETAIL_CACHE.get(anilistId);
  try {
    const query = `query ($id: Int) {
      Media(id: $id, type: ANIME) {
        id
        siteUrl
        source
        status
        seasonYear
        episodes
        title { english romaji }
        coverImage { extraLarge large color }
        relations {
          edges {
            relationType
            node {
              id
              type
              format
              status
              seasonYear
              chapters
              volumes
              siteUrl
              title { english romaji }
            }
          }
        }
      }
    }`;
    const res = await fetchWithTimeout('https://graphql.anilist.co', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ query, variables: { id: Number(anilistId) } })
    });
    if (!res.ok) return null;
    const json = await res.json();
    const m = json?.data?.Media;
    if (!m) return null;

    // Follow SEQUEL chain up to 5 hops (TV/ONA/MOVIE) so Season N only shows Season N+1!
    const chain = [];
    const seen = new Set([m.id]);
    let cur = m;
    for (let hop = 0; hop < 5; hop++) {
      const nextEdge = (cur?.relations?.edges || []).find(
        (e) => e.relationType === 'SEQUEL' && e.node?.type === 'ANIME' && ['TV', 'ONA', 'MOVIE'].includes(e.node?.format) && !seen.has(e.node.id)
      );
      if (!nextEdge?.node) break;
      chain.push(nextEdge.node);
      seen.add(nextEdge.node.id);
      if (nextEdge.node.status === 'NOT_YET_RELEASED') break;
      try {
        const subRes = await fetchWithTimeout('https://graphql.anilist.co', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            query: `query ($id: Int) { Media(id: $id, type: ANIME) { relations { edges { relationType node { id type format status seasonYear siteUrl title { english romaji } } } } } }`,
            variables: { id: nextEdge.node.id }
          })
        }, 6000);
        if (!subRes.ok) break;
        const subJson = await subRes.json();
        cur = subJson?.data?.Media;
      } catch { break; }
    }
    m._sequelChain = chain;

    ANILIST_DETAIL_CACHE.set(anilistId, m);
    return m;
  } catch {
    return null;
  }
}

async function searchAniListAnime(term) {
  const query = `query ($s: String) {
    Page(perPage: 8) {
      media(search: $s, type: ANIME, sort: POPULARITY_DESC) {
        id
        siteUrl
        source
        status
        seasonYear
        episodes
        title { english romaji }
        coverImage { large color }
      }
    }
  }`;
  const res = await fetchWithTimeout('https://graphql.anilist.co', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ query, variables: { s: term } })
  });
  if (!res.ok) return [];
  const json = await res.json();
  return json?.data?.Page?.media || [];
}

function findCuratedByQueryOrId(q, anilistId = null) {
  if (anilistId) {
    const byId = BRIDGE_CATALOG.find((b) => b.anilistId === Number(anilistId));
    if (byId) return byId;
  }
  const norm = normalizeBridgeQuery(q);
  if (!norm) return null;
  return (
    BRIDGE_CATALOG.find((b) => b.slug === q || normalizeBridgeQuery(b.title) === norm) ||
    BRIDGE_CATALOG.find((b) => b.keys.some((k) => normalizeBridgeQuery(k) === norm)) ||
    null
  );
}

export function createBridgeController(showToast, options = {}) {
  const embedded = Boolean(options.embedded);
  const root = options.container || document.getElementById('route-bridge');

  let searchInput = '';
  let dropdownOpen = false;
  let liveSearching = false;
  let liveResults = [];
  let liveError = '';

  let selectedCurated = BRIDGE_CATALOG[3]; // Default spotlight: Vinland Saga!
  let selectedSeason = 2;
  let selectedLiveMedia = null;
  let liveDetail = null;

  function syncUrlHash() {
    if (!selectedCurated) return;
    const prefix = embedded ? '#/tools?tab=bridge&' : '#/bridge?';
    const next = `${prefix}q=${encodeURIComponent(selectedCurated.slug)}&s=${selectedSeason}`;
    if (window.location.hash !== next) {
      try { history.replaceState(null, '', next); } catch {}
    }
  }

  async function selectCurated(entry, seasonNum = null) {
    selectedCurated = entry;
    selectedLiveMedia = null;
    const seasonKeys = Object.keys(entry.seasons).map(Number).sort((a, b) => a - b);
    selectedSeason = seasonNum && entry.seasons[seasonNum] ? seasonNum : seasonKeys[seasonKeys.length - 1];
    dropdownOpen = false;
    liveError = '';
    liveDetail = ANILIST_DETAIL_CACHE.get(entry.anilistId) || null;
    syncUrlHash();
    render();
    if (entry.anilistId && !liveDetail) {
      const det = await fetchAniListMediaDetail(entry.anilistId);
      if (det && selectedCurated?.slug === entry.slug) {
        liveDetail = det;
        render();
      }
    }
  }

  async function selectLiveAnime(mediaStub) {
    const curatedMatch = findCuratedByQueryOrId(mediaStub.title?.english || mediaStub.title?.romaji, mediaStub.id);
    if (curatedMatch) {
      selectCurated(curatedMatch);
      return;
    }
    selectedCurated = null;
    selectedLiveMedia = mediaStub;
    dropdownOpen = false;
    liveDetail = ANILIST_DETAIL_CACHE.get(mediaStub.id) || null;
    render();
    if (!liveDetail) {
      const det = await fetchAniListMediaDetail(mediaStub.id);
      if (det && selectedLiveMedia?.id === mediaStub.id) {
        liveDetail = det;
        render();
      }
    }
  }

  async function runLiveSearch() {
    const q = searchInput.trim();
    if (!q) return;
    liveSearching = true;
    liveError = '';
    dropdownOpen = true;
    render();
    try {
      const list = await searchAniListAnime(q);
      liveResults = list;
      if (!list.length) liveError = bt('noLiveRes');
    } catch {
      liveResults = [];
      liveError = bt('noLiveRes');
    } finally {
      liveSearching = false;
      render();
    }
  }

  function getLocalMatches(q) {
    const norm = normalizeBridgeQuery(q);
    if (!norm) return [];
    return BRIDGE_CATALOG.filter(
      (b) => normalizeBridgeQuery(b.title).includes(norm) || b.keys.some((k) => normalizeBridgeQuery(k).includes(norm))
    ).slice(0, 8);
  }

  function extractRelationsInfo(det, currentSeasonNum = 1) {
    const edges = det?.relations?.edges || [];
    const chain = Array.isArray(det?._sequelChain) ? det._sequelChain : [];
    const sources = edges.filter((e) => e.relationType === 'SOURCE' && e.node?.type === 'MANGA').map((e) => e.node);
    const adaptations = edges.filter((e) => e.relationType === 'ADAPTATION' && e.node?.type === 'MANGA').map((e) => e.node);

    const parseSeasonFromTitle = (node) => {
      const t = `${node?.title?.english || ''} ${node?.title?.romaji || ''}`;
      const m = t.match(/\b(?:season|cour)\s*(\d+)\b/i) || t.match(/\b(\d+)(?:nd|rd|th)\s*season\b/i);
      return m ? Number(m[1]) : null;
    };

    let nextSequel = null;
    if (chain.length) {
      const curId = det?.id || null;
      const filteredChain = chain.filter((n) => n && n.id !== curId);
      const byExplicit = filteredChain.find((n) => {
        const sNum = parseSeasonFromTitle(n);
        return sNum !== null && sNum === currentSeasonNum + 1;
      });
      if (byExplicit) {
        nextSequel = byExplicit;
      } else {
        const candidate = filteredChain[currentSeasonNum - 1] || null;
        if (candidate) {
          const sNum = parseSeasonFromTitle(candidate);
          // Never suggest the current season (or an earlier season) as its own sequel
          if (sNum === null || sNum > currentSeasonNum) nextSequel = candidate;
        }
      }
    }

    return { nextSequel, sourceNode: sources[0] || adaptations[0] || null };
  }

  function buildCopyAnswer() {
    if (!selectedCurated) return '';
    const data = selectedCurated.seasons[selectedSeason];
    const parts = [];
    if (data?.manga) {
      parts.push(`Manga: ${bt('chapterLbl', data.manga.chapter)}${data.manga.volume ? ` (${bt('volumeLbl', data.manga.volume)})` : ''}${data.manga.arc ? ` · ${data.manga.arc}` : ''}`);
    }
    if (data?.ln) {
      parts.push(`Light Novel: ${bt('lnVolLbl', data.ln.volume, data.ln.chapter)}`);
    }
    const shareLink = `${window.location.origin}${window.location.pathname}#/bridge?q=${encodeURIComponent(selectedCurated.slug)}&s=${selectedSeason}`;
    return `${selectedCurated.title} (${bt('seasonBtn', selectedSeason)}) -> ${parts.join(' | ')}\n${shareLink}`;
  }

  function renderResultCard() {
    const statusMap = bt('statusMap');
    const lang = getLang();

    if (selectedCurated) {
      const seasonKeys = Object.keys(selectedCurated.seasons).map(Number).sort((a, b) => a - b);
      const data = selectedCurated.seasons[selectedSeason] || selectedCurated.seasons[seasonKeys[0]];
      const cover = safeUrl(liveDetail?.coverImage?.extraLarge || liveDetail?.coverImage?.large || '');
      const detailUrl = safeUrl(liveDetail?.siteUrl || '');
      const { nextSequel: latestSequel, sourceNode } = extractRelationsInfo(liveDetail, selectedSeason);
      const noteText = selectedCurated.note?.[lang] || selectedCurated.note?.en || '';

      return `
        <article class="bridge-card">
          <div class="bridge-top-grid">
            <div class="bridge-poster">
              ${cover ? `<img src="${esc(cover)}" alt="${esc(selectedCurated.title)}" />` : esc(selectedCurated.title.slice(0, 2).toUpperCase())}
            </div>
            <div>
              <div class="bridge-title-row">
                <h2>${esc(selectedCurated.title)}</h2>
                <span class="badge badge-green">${icon('check', { size: 12 })} ${bt('verifiedBadge')}</span>
                <span class="badge">${esc(selectedCurated.sourceType)}</span>
              </div>

              <div class="bridge-season-tabs" role="tablist">
                ${seasonKeys
                  .map((s) => {
                    const lbl = selectedCurated.seasons[s]?.label || bt('seasonBtn', s);
                    return `<button type="button" class="bridge-season-btn ${s === selectedSeason ? 'active' : ''}" data-b-season="${s}">${esc(lbl)}</button>`;
                  })
                  .join('')}
              </div>

              <div class="bridge-answer-grid">
                ${data?.manga ? `
                  <div class="bridge-answer-box">
                    <div class="bridge-answer-kicker">${icon('book', { size: 13 })} ${bt('mangaKicker')}</div>
                    <div class="bridge-answer-big">${bt('chapterLbl', data.manga.chapter)}</div>
                    <div class="bridge-answer-sub">
                      ${data.manga.volume ? `<strong>${bt('volumeLbl', data.manga.volume)}</strong>` : ''}
                      ${data.manga.volume && data.manga.arc ? ' · ' : ''}
                      ${data.manga.arc ? bt('arcLbl', esc(data.manga.arc)) : ''}
                    </div>
                  </div>
                ` : ''}

                ${data?.ln ? `
                  <div class="bridge-answer-box ln">
                    <div class="bridge-answer-kicker">${icon('layers', { size: 13 })} ${bt('lnKicker')}</div>
                    <div class="bridge-answer-big">${bt('lnVolLbl', data.ln.volume, data.ln.chapter)}</div>
                    ${data.ln.arc ? `<div class="bridge-answer-sub">${bt('arcLbl', esc(data.ln.arc))}</div>` : ''}
                  </div>
                ` : ''}
              </div>

              ${noteText ? `<div class="bridge-note-banner">${icon('sparkle', { size: 14 })} <span>${esc(noteText)}</span></div>` : ''}

              ${latestSequel ? `
                <div class="bridge-sequel-strip">
                  <span class="bridge-inline-row">${icon('tv', { size: 14 })} <span><strong>${bt('sequelTitle')}</strong> ${esc(latestSequel.title?.english || latestSequel.title?.romaji)} ${latestSequel.seasonYear ? `(${esc(latestSequel.seasonYear)})` : ''}</span></span>
                  <span class="badge badge-green">${esc(statusMap[latestSequel.status] || latestSequel.status || '')}</span>
                </div>
              ` : ''}

              ${sourceNode ? `
                <div style="margin-top:12px;font-size:0.82rem;color:var(--text-muted);">
                  <strong>${bt('sourceTitle')}</strong>
                  ${esc(bt('sourceMangaProgress', sourceNode.title?.english || sourceNode.title?.romaji, sourceNode.chapters, sourceNode.volumes, statusMap[sourceNode.status] || ''))}
                </div>
              ` : ''}
            </div>
          </div>

          <div class="bridge-actions-row">
            <button type="button" class="btn btn-amber-solid btn-sm" data-b-copy-link>${icon('link', { size: 14 })} ${bt('copyLink')}</button>
            <button type="button" class="btn btn-surface btn-sm" data-b-copy-text>${icon('copy', { size: 14 })} ${bt('copyText')}</button>
            ${detailUrl ? `<a href="${esc(detailUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-ghost btn-sm">${bt('openAnilist')}</a>` : ''}
          </div>
        </article>
      `;
    }

    if (selectedLiveMedia) {
      const m = liveDetail || selectedLiveMedia;
      const title = m.title?.english || m.title?.romaji || 'Anime';
      const cover = safeUrl(m.coverImage?.extraLarge || m.coverImage?.large || '');
      const mUrl = safeUrl(m.siteUrl || '');
      const { nextSequel: latestSequel, sourceNode } = extractRelationsInfo(liveDetail, 1);
      const srcUrl = safeUrl(sourceNode?.siteUrl || '');
      const isOriginal = m.source === 'ORIGINAL';

      return `
        <article class="bridge-card">
          <div class="bridge-top-grid">
            <div class="bridge-poster">
              ${cover ? `<img src="${esc(cover)}" alt="${esc(title)}" />` : esc(title.slice(0, 2).toUpperCase())}
            </div>
            <div>
              <div class="bridge-title-row">
                <h2>${esc(title)}</h2>
                <span class="badge badge-amber">${bt('liveBadge')}</span>
                ${m.source ? `<span class="badge">${esc(m.source)}</span>` : ''}
              </div>

              ${isOriginal ? `
                <div class="bridge-note-banner" style="margin-top:16px;">${icon('film', { size: 14 })} <span>${bt('sourceOriginal')}</span></div>
              ` : `
                <div class="bridge-note-banner" style="margin-top:16px;">${icon('compass', { size: 14 })} <span>${bt('liveUnverifiedHint')}</span></div>
                ${sourceNode ? `
                  <div class="bridge-answer-grid">
                    <div class="bridge-answer-box">
                      <div class="bridge-answer-kicker">${icon('book', { size: 13 })} ${bt('sourceTitle')} ${esc(sourceNode.format || 'MANGA')}</div>
                      <div class="bridge-answer-big" style="font-size:1.35rem;">${esc(sourceNode.title?.english || sourceNode.title?.romaji)}</div>
                      <div class="bridge-answer-sub">
                        ${sourceNode.chapters ? `${esc(sourceNode.chapters)} ch.` : ''}
                        ${sourceNode.volumes ? ` · ${esc(sourceNode.volumes)} vol.` : ''}
                        ${sourceNode.status ? ` · ${esc(statusMap[sourceNode.status] || sourceNode.status)}` : ''}
                      </div>
                    </div>
                  </div>
                ` : ''}
              `}

              ${latestSequel ? `
                <div class="bridge-sequel-strip">
                  <span class="bridge-inline-row">${icon('tv', { size: 14 })} <span><strong>${bt('sequelTitle')}</strong> ${esc(latestSequel.title?.english || latestSequel.title?.romaji)} ${latestSequel.seasonYear ? `(${esc(latestSequel.seasonYear)})` : ''}</span></span>
                  <span class="badge badge-green">${esc(statusMap[latestSequel.status] || latestSequel.status || '')}</span>
                </div>
              ` : ''}
            </div>
          </div>

          <div class="bridge-actions-row">
            ${srcUrl ? `<a href="${esc(srcUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-amber-solid btn-sm">${bt('openAnilist')} (Manga/LN)</a>` : ''}
            ${mUrl ? `<a href="${esc(mUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-surface btn-sm">${bt('openAnilist')}</a>` : ''}
          </div>
        </article>
      `;
    }

    return '';
  }

  function render() {
    if (!root) return;
    const wasFocused = document.activeElement?.id === 'bridge-search-input';
    const selStart = wasFocused ? document.activeElement.selectionStart : null;
    const selEnd = wasFocused ? document.activeElement.selectionEnd : null;

    const localHits = getLocalMatches(searchInput);
    const popItems = POPULAR_BRIDGE_SLUGS.map((slug) => BRIDGE_CATALOG.find((b) => b.slug === slug)).filter(Boolean);
    const showDropdown = dropdownOpen && (localHits.length > 0 || liveResults.length > 0 || liveSearching || Boolean(liveError));

    const innerHtml = `
      ${!embedded ? `
        <div class="bridge-header">
          <div>
            <span class="kicker"><span class="kicker-dot"></span>${bt('kicker')}</span>
            <h1>${bt('title')}</h1>
            <p>${bt('sub')}</p>
          </div>
        </div>
      ` : ''}

          <div class="bridge-search-shell">
            <form class="bridge-search-bar" id="bridge-search-form">
              ${icon('search', { size: 18, cls: 'bridge-search-ico' })}
              <input type="text" id="bridge-search-input" class="bridge-search-input" autocomplete="off" value="${esc(searchInput)}" placeholder="${bt('searchPh')}" />
              <button type="submit" class="btn btn-amber-solid btn-sm" ${liveSearching ? 'disabled' : ''}>${liveSearching ? bt('searchingLive') : bt('searchLiveBtn')}</button>
            </form>

            <div class="bridge-dropdown ${showDropdown ? 'open' : ''}" id="bridge-dropdown">
              ${localHits.map((b) => `
                <button type="button" class="bridge-opt" data-b-pick-slug="${b.slug}">
                  <div class="bridge-opt-left">
                    <div class="bridge-opt-thumb">${esc(b.title.slice(0, 2).toUpperCase())}</div>
                    <div>
                      <div class="bridge-opt-title">${esc(b.title)}</div>
                      <div class="bridge-opt-sub">${bt('seasonsCount', Object.keys(b.seasons).length)} · ${esc(b.sourceType)}</div>
                    </div>
                  </div>
                  <span class="badge badge-green">${bt('verifiedBadge')}</span>
                </button>
              `).join('')}

              ${liveResults.map((m) => {
                const title = m.title?.english || m.title?.romaji || 'Anime';
                const cover = safeUrl(m.coverImage?.large || '');
                return `
                  <button type="button" class="bridge-opt" data-b-pick-live="${esc(m.id)}">
                    <div class="bridge-opt-left">
                      <div class="bridge-opt-thumb">${cover ? `<img src="${esc(cover)}" alt="" />` : esc(title.slice(0, 2).toUpperCase())}</div>
                      <div>
                        <div class="bridge-opt-title">${esc(title)}</div>
                        <div class="bridge-opt-sub">${esc(m.seasonYear || '')} · ${esc(m.source || 'ANIME')}</div>
                      </div>
                    </div>
                    <span class="badge badge-amber">${bt('liveBadge')}</span>
                  </button>
                `;
              }).join('')}

              ${liveError ? `<div style="padding:12px 14px;font-size:0.84rem;color:var(--text-muted);">${esc(liveError)}</div>` : ''}
            </div>
          </div>

          <div class="bridge-popular-row">
            ${popItems.map((b) => `
              <button type="button" class="bridge-pop-chip ${selectedCurated?.slug === b.slug ? 'active' : ''}" data-b-pick-slug="${b.slug}">${esc(b.title)}</button>
            `).join('')}
          </div>

          ${renderResultCard()}

          <div class="bridge-directory">
            <div class="bridge-dir-head">
              <h3>${bt('dirTitle', BRIDGE_CATALOG.length)}</h3>
            </div>
            <div class="bridge-dir-grid">
              ${BRIDGE_CATALOG.map((b) => {
                const sKeys = Object.keys(b.seasons).map(Number);
                const lastS = b.seasons[sKeys[sKeys.length - 1]];
                const preview = lastS?.manga ? `S${sKeys[sKeys.length - 1]} → Ch. ${lastS.manga.chapter}` : lastS?.ln ? `S${sKeys[sKeys.length - 1]} → LN Vol. ${lastS.ln.volume}` : '';
                return `
                  <button type="button" class="bridge-dir-item" data-b-pick-slug="${b.slug}">
                    <div class="bridge-dir-title">${esc(b.title)}</div>
                    <div class="bridge-dir-meta">${preview} · ${esc(b.sourceType)}</div>
                  </button>
                `;
              }).join('')}
            </div>
          </div>

          <div class="daily-ext-strip" style="max-width:860px;margin:32px auto 0;">
            <p>${bt('extBanner')}</p>
            <button type="button" class="btn btn-amber btn-sm" data-install-trigger="chrome">${bt('extBtn')}</button>
          </div>
    `;

    root.innerHTML = embedded ? `<div style="margin-top:8px;">${innerHtml}</div>` : `<section class="bridge-page"><div class="container">${innerHtml}</div></section>`;

    const inputEl = root.querySelector('#bridge-search-input');
    if (inputEl) {
      if (wasFocused) {
        inputEl.focus();
        if (selStart !== null && selEnd !== null) {
          try { inputEl.setSelectionRange(selStart, selEnd); } catch {}
        }
      }
      inputEl.addEventListener('input', (e) => {
        searchInput = e.target.value;
        liveResults = [];
        liveError = '';
        dropdownOpen = searchInput.trim().length > 0;
        render();
      });
    }

    const formEl = root.querySelector('#bridge-search-form');
    if (formEl) {
      formEl.addEventListener('submit', (e) => {
        e.preventDefault();
        runLiveSearch();
      });
    }
  }

  if (root) {
    const handleOutsideClick = (e) => {
      if (!root.isConnected) {
        document.removeEventListener('click', handleOutsideClick);
        return;
      }
      if (dropdownOpen && !e.target.closest('.bridge-search-shell')) {
        dropdownOpen = false;
        root.querySelector('#bridge-dropdown')?.classList.remove('open');
      }
    };
    document.addEventListener('click', handleOutsideClick);

    root.addEventListener('click', (e) => {
      const slugBtn = e.target.closest('[data-b-pick-slug]');
      if (slugBtn) {
        const entry = BRIDGE_CATALOG.find((b) => b.slug === slugBtn.getAttribute('data-b-pick-slug'));
        if (entry) {
          searchInput = '';
          selectCurated(entry);
          window.scrollTo({ top: 120, behavior: 'smooth' });
        }
        return;
      }

      const liveBtn = e.target.closest('[data-b-pick-live]');
      if (liveBtn) {
        const id = Number(liveBtn.getAttribute('data-b-pick-live'));
        const stub = liveResults.find((m) => m.id === id);
        if (stub) {
          searchInput = '';
          selectLiveAnime(stub);
        }
        return;
      }

      const seasonBtn = e.target.closest('[data-b-season]');
      if (seasonBtn && selectedCurated) {
        selectedSeason = Number(seasonBtn.getAttribute('data-b-season')) || 1;
        syncUrlHash();
        render();
        return;
      }

      if (e.target.closest('[data-b-copy-link]') && selectedCurated) {
        const url = `${window.location.origin}${window.location.pathname}#/bridge?q=${encodeURIComponent(selectedCurated.slug)}&s=${selectedSeason}`;
        navigator.clipboard?.writeText(url).then(() => showToast(bt('copiedLink'))).catch(() => showToast(bt('copiedLink')));
        return;
      }

      if (e.target.closest('[data-b-copy-text]') && selectedCurated) {
        const txt = buildCopyAnswer();
        navigator.clipboard?.writeText(txt).then(() => showToast(bt('copiedText'))).catch(() => showToast(bt('copiedText')));
      }
    });
  }

  return {
    mount() {
      const params = getHashParams();
      const q = params.get('q');
      const s = Number(params.get('s')) || null;
      if (q) {
        const found = findCuratedByQueryOrId(q);
        if (found) {
          selectCurated(found, s);
          return;
        }
      }
      selectCurated(selectedCurated || BRIDGE_CATALOG[3], selectedSeason);
    },
    rerender() {
      if (embedded || root?.classList.contains('active')) render();
    }
  };
}
