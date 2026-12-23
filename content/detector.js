/**
 * Moteur de détection en cascade (Mangas, Webtoons, Light Novels / Web Novels).
 * Extrait le titre, le numéro de chapitre et le type d'œuvre
 * depuis la page courante, sans modifier le DOM.
 */
(() => {
  'use strict';

  // --- 1. Utilitaires de nettoyage & détection Light Novel ---

  const NOVEL_HOST_RE =
    /(?:^|\.)(novelfrance|chireads|noveldeglace|xiaowaz|royalroad|novelbin|lightnovelworld|lightnovelpub|lightnovelcave|wuxiaworld|webnovel|scribblehub|novelfull|ranobes|freewebnovel|novelfire|readnovelfull|novelcool|mvlempyr|syosetu|kakuyomu|fenrirtranslations|genesistudio|novelhi|boxnovel|allnovel|novelsonline)\./i;

  const BOOK_HOST_RE =
    /(?:^|\.)(wattpad|archiveofourown|fanfiction|fictionpress|inkitt|quotev|fyctia|atramenta|gutenberg|wikisource|readanybook|readonlinefreebook|bookfrom|readcomiconline|readallcomics|getcomics|izneo|comicsonline|ebooksgratuits|standardebooks|manybooks|globalgreyebooks)\./i;

  const NOISE_PATTERNS = [
    /\s*[-|–—·•:]\s*(scan-manga|mangadex|webtoons?|asura\s*scans?|reaper\s*scans?|flame\s*scans?|lelscans?|japscan|crunchyroll|anime-sama|novelfrance|chireads|royal\s*road|novelbin|wuxiaworld|light\s*novel\s*world|lightnovelpub|scribble\s*hub|novelfull|novelfire|webnovel|novel\s*de\s*glace|ranobes|freewebnovel).*$/i,
    /\b(lecture en ligne|lire en ligne|read online|gratuitement|scan vf|scans? vf|light\s*novel|web\s*novel|vostfr|vf|fr|eng|raw|free|manga|manhwa|manhua|webtoon|anime)\b/gi,
    /\[[^\]]*\]|\([^)]*(vf|fr|eng|scan|raw|novel|ln|wn)[^)]*\)/gi,
  ];

  // Sites explicitement non-lecteurs (stats gaming, dev, réseaux sociaux, utilitaires)
  const IGNORED_NON_READER_HOSTS =
    /(?:^|\.)(deeplol\.gg|op\.gg|u\.gg|leagueofgraphs\.com|porofessor\.gg|mobalytics\.gg|blitz\.gg|tracker\.gg|lolalytics\.com|dpm\.lol|riotgames\.com|leagueoflegends\.com|github\.com|gitlab\.com|stackoverflow\.com|reddit\.com|discord\.com|twitter\.com|x\.com|youtube\.com|youtu\.be|twitch\.tv|tiktok\.com|instagram\.com|facebook\.com|linkedin\.com|wikipedia\.org|google\.|bing\.com|duckduckgo\.com|notion\.so|figma\.com|canva\.com|mail\.google\.com|outlook\.|amazon\.|ebay\.|netflix\.com|disneyplus\.com|primevideo\.com|steampowered\.com|store\.steampowered\.com)$/i;

  const EXPLICIT_CHAPTER_PATTERNS = [
    /\b(?:chapitre|chapter|chap\.?|ch\.?)\s*[:#-]?\s*(\d+(?:[.,]\d{1,2})?)\b/i,
    /\b(?:épisode|episode|ep\.?)\s*[:#-]?\s*(\d+(?:[.,]\d{1,2})?)\b/i,
    /\b(?:issue|partie|part)\s*[:#-]?\s*(\d+(?:[.,]\d{1,2})?)\b/i,
    /\bS\d{1,2}E(\d{1,4})\b/i,
  ];

  // Capture les chapitres/épisodes (le motif "#42" n'est autorisé que sur une vraie page de lecture)
  const CHAPTER_PATTERNS = [
    ...EXPLICIT_CHAPTER_PATTERNS,
    /#\s*(\d+(?:[.,]\d{1,2})?)\b/,
  ];

  const READING_HINT_RE =
    /\b(manga|manhwa|manhua|webtoon|webtoons|scan|scans|chapitre|chapter|light[\s-]?novel|web[\s-]?novel|wuxia|xianxia|comic|comics|tome|lecture|livre|book|roman|ebook|fanfic|story|issue)\b/i;

  const EXCLUDED_TEXT_ANCESTORS =
    'header, nav, footer, aside, form, [role="navigation"], [class*="comment" i], [id*="comment" i], [class*="sidebar" i], [class*="footer" i]';

  function cleanText(text) {
    if (typeof text !== 'string') return '';
    return text
      .replace(/[\u0000-\u001F\u007F-\u009F]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 200);
  }

  function parseChapterNumber(raw) {
    if (raw === null || raw === undefined) return null;
    const num = Number.parseFloat(String(raw).replace(',', '.'));
    if (!Number.isFinite(num) || num < 0 || num > 100000) return null;
    return Math.round(num * 100) / 100;
  }

  function extractChapterFromString(text, allowHashPattern = false) {
    if (!text) return null;
    const patterns = allowHashPattern ? CHAPTER_PATTERNS : EXPLICIT_CHAPTER_PATTERNS;
    for (const regex of patterns) {
      const match = text.match(regex);
      if (match && match[1]) {
        const chapter = parseChapterNumber(match[1]);
        if (chapter !== null) return chapter;
      }
    }
    return null;
  }

  function hasReadingPageSignals() {
    const host = window.location.hostname.toLowerCase();
    const path = window.location.pathname.toLowerCase();
    if (NOVEL_HOST_RE.test(host) || BOOK_HOST_RE.test(host)) return true;
    if (READING_HINT_RE.test(`${host} ${path} ${document.title}`)) return true;
    if (getReaderImageCount() >= 3) return true;
    if (hasNovelTextBody()) return true;
    return false;
  }

  function extractTitleFromString(text) {
    if (!text) return '';
    let title = text;

    // 1. Retire d'abord le suffixe du nom de site (ex: " | NovelFrance")
    title = title.replace(NOISE_PATTERNS[0], '');

    // 2. Gère les deux formats : "Titre - Chapitre 42" ET "Chapitre 42 - Titre"
    for (const regex of CHAPTER_PATTERNS) {
      const match = title.match(regex);
      if (match && typeof match.index === 'number') {
        const before = title.slice(0, match.index).replace(/^[\s\-|–—•:/]+|[\s\-|–—•:/]+$/g, '');
        const after = title
          .slice(match.index + match[0].length)
          .replace(/^[\s\-|–—•:/]+|[\s\-|–—•:/]+$/g, '');

        // Si le chapitre est au début (ou précédé uniquement de "Tome X" / "Vol. X"), on garde ce qui suit
        const beforeWithoutVol = before
          .replace(/^(?:tome|volume|vol\.?|livre|book)\s*\d+\s*[-|–—•:,]?\s*/i, '')
          .trim();

        if (beforeWithoutVol.length >= 2) {
          title = beforeWithoutVol;
        } else if (after.length >= 2) {
          title = after;
        } else {
          title = before || after;
        }
        break;
      }
    }

    // 3. Retire "Tome X" / "Vol. X" résiduel en fin de titre
    title = title.replace(/\s*[-|–—•:,]?\s*\b(?:tome|volume|vol\.?)\s*\d+\b.*$/i, '');

    // 4. Retire les mots parasites
    for (let i = 1; i < NOISE_PATTERNS.length; i++) {
      title = title.replace(NOISE_PATTERNS[i], ' ');
    }

    // 5. Retire la ponctuation résiduelle en début/fin
    title = title.replace(/^[\s\-|–—•:/«»‹›>]+|[\s\-|–—•:/«»‹›>]+$/g, '');
    return cleanText(title);
  }

  function getReaderImageCount() {
    let count = 0;
    for (const img of document.querySelectorAll('img')) {
      const rect = img.getBoundingClientRect();
      if (rect.width >= 280 && rect.height >= 180) {
        count++;
        if (count >= 3) return count;
      }
    }
    return count;
  }

  /**
   * Détecte si la page est un chapitre de texte long (Light Novel / Web Novel)
   * plutôt qu'une galerie de planches de manga.
   */
  function hasNovelTextBody() {
    if (getReaderImageCount() >= 3) return false;

    let paraCount = 0;
    let totalChars = 0;
    for (const p of document.querySelectorAll('p')) {
      if (p.closest(EXCLUDED_TEXT_ANCESTORS)) continue;
      const len = (p.textContent || '').trim().length;
      if (len < 25) continue;
      const rect = p.getBoundingClientRect();
      if (rect.width < 200 || rect.height < 14) continue;
      paraCount++;
      totalChars += len;
      if (paraCount >= 6 && totalChars >= 900) return true;
    }
    return false;
  }

  function extractPageCoverUrl() {
    // 1. Sélecteurs de couvertures dédiés (Wattpad, sites de livres/BD)
    const domSelectors = [
      'img[src*="wattpad.com/cover"]',
      '.story-info__cover img',
      '.story-cover img',
      '.cover img',
      '[class*="book-cover" i] img',
      '[class*="story-cover" i] img',
    ];
    for (const sel of domSelectors) {
      const el = document.querySelector(sel);
      const src = (el?.currentSrc || el?.getAttribute('src') || el?.getAttribute('data-src') || '').trim();
      if (/^https?:\/\//i.test(src) && !/(?:logo|favicon|icon|avatar|default|placeholder)/i.test(src)) {
        return src;
      }
    }

    // 2. Métadonnées og:image / twitter:image
    const raw =
      document.querySelector('meta[property="og:image"]')?.getAttribute('content') ||
      document.querySelector('meta[name="twitter:image"]')?.getAttribute('content') ||
      '';
    if (raw && /^https?:\/\//i.test(raw) && !/(?:logo|favicon|icon|avatar|default|og-default|placeholder)/i.test(raw)) {
      return raw;
    }

    // 3. Repli : couverture verticale dans l'en-tête / panneau d'info
    const imgs = Array.from(document.querySelectorAll('header img, aside img, main img'));
    for (const img of imgs) {
      const src = (img.currentSrc || img.src || '').trim();
      if (!/^https?:\/\//i.test(src) || /(?:logo|favicon|icon|avatar|sprite|banner|ad)/i.test(src)) continue;
      const r = img.getBoundingClientRect();
      if (r.width >= 60 && r.height >= 90 && r.width <= 420) {
        const ratio = r.width / r.height;
        if (ratio >= 0.5 && ratio <= 0.85) return src;
      }
    }
    return null;
  }

  function inferMediaType(text, hostname) {
    const combined = `${text} ${hostname}`.toLowerCase();
    const pathname = window.location.pathname.toLowerCase();

    if (NOVEL_HOST_RE.test(hostname)) return 'ln';
    if (/\b(light[\s-]?novel|web[\s-]?novel|wuxia|xianxia)\b/.test(combined)) return 'ln';
    if (/\/(novel|novels|light-novel|web-novel|fiction)\b/.test(pathname)) return 'ln';

    if (
      BOOK_HOST_RE.test(hostname) ||
      (/\/(book|books|livre|livres|roman|ebook|story|fic|comic|comics|issue|bd)\b/.test(pathname) &&
        !/\b(manga|scan|scans)\b/.test(combined)) ||
      (/\b(book|livre|roman|ebook|comics?|bande[\s-]?dessin[ée]e|fanfic(?:tion)?|issue\s*#?\d+)\b/.test(combined) &&
        !/\b(manga|scan|scans|manhwa|manhua)\b/.test(combined))
    ) {
      return 'book';
    }

    if (/\b(manhwa|webtoon|webtoons|tapas)\b/.test(combined)) return 'manhwa';
    if (/\b(manhua)\b/.test(combined)) return 'manhua';

    if (hasNovelTextBody()) return 'ln';

    if (/\b(manga|scan|chapitre|chapter)\b/.test(combined)) return 'manga';
    return 'other';
  }

  // --- 2. Niveau 1 : Règles dédiées aux plateformes majeures ---

  const SITE_RULES = [
    {
      name: 'novelfrance',
      match: (host) => host.includes('novelfrance.fr'),
      extract: () => {
        const path = window.location.pathname;
        // Ne déclenche que sur une vraie page de chapitre (ignore /browse, /latest, /novel/<slug>)
        const pathMatch = path.match(/\/novel\/([^/]+)\/(?:chapter|chapitre|ch)[-_]?(\d+(?:[.,]\d{1,2})?)/i);
        if (!pathMatch) return { ignored: true };

        let slug = pathMatch[1];
        try {
          slug = decodeURIComponent(pathMatch[1]);
        } catch {
          slug = pathMatch[1];
        }
        const chapter =
          parseChapterNumber(pathMatch[2]) ?? extractChapterFromString(document.title);
        if (chapter === null) return { ignored: true };

        // 1. Priorité au lien de retour vers la fiche /novel/<slug> (sans le nom du chapitre)
        let title = '';
        const novelTarget = `/novel/${pathMatch[1]}`;
        const novelLinks = Array.from(document.querySelectorAll('a[href*="/novel/"]')).filter(
          (a) => (a.getAttribute('href') || '').includes(novelTarget)
        );
        for (const link of novelLinks) {
          const href = link.getAttribute('href') || '';
          if (/\/(?:chapter|chapitre|ch)[-_]?\d+/i.test(href)) continue;
          const candidate = cleanText(link.textContent || '');
          if (
            candidate.length >= 2 &&
            !/^(?:sommaire|retour|chapitres?|index|accueil|liste|voir|novel)$/i.test(candidate)
          ) {
            title = candidate;
            break;
          }
        }

        // 2. Sinon, cherche le segment du <title> qui correspond au slug de l'URL
        if (!title) {
          const slugWords = slug.toLowerCase().split(/[-_]+/).filter((w) => w.length >= 2);
          const cleanDocTitle = document.title.replace(/\s*[|–—-]\s*novelfrance.*$/i, '');
          const segments = cleanDocTitle.split(/\s+[-–—|]\s+/).map(cleanText).filter(Boolean);

          const matchedSegment = segments.find((seg) => {
            const lower = seg.toLowerCase();
            if (extractChapterFromString(seg) !== null) return false;
            return slugWords.filter((w) => lower.includes(w)).length >= Math.min(2, slugWords.length);
          });

          if (matchedSegment) title = matchedSegment;
        }

        // 3. Repli propre sur le slug URL ("mushoku-tensei" -> "Mushoku Tensei")
        if (!title) {
          title = cleanText(
            slug
              .replace(/[-_]+/g, ' ')
              .replace(/\b\w/g, (c) => c.toUpperCase())
          );
        }

        if (title) {
          return {
            title,
            chapter,
            type: 'ln',
            coverUrl: extractPageCoverUrl(),
            source: 'rule:novelfrance',
          };
        }
        return { ignored: true };
      },
    },
    {
      name: 'royalroad',
      match: (host) => host.includes('royalroad.com'),
      extract: () => {
        if (!/\/fiction\/\d+\/[^/]+\/chapter\/\d+/i.test(window.location.pathname)) {
          return { ignored: true };
        }
        const titleEl = document.querySelector('.fic-header h2, h2 a[href*="/fiction/"]');
        const chapEl = document.querySelector('.fic-header h1, h1');
        const title = cleanText(titleEl?.textContent || '');
        const chapter =
          extractChapterFromString(chapEl?.textContent || '') ??
          extractChapterFromString(document.title);

        if (title && chapter !== null) {
          return {
            title,
            chapter,
            type: 'ln',
            coverUrl: extractPageCoverUrl(),
            source: 'rule:royalroad',
          };
        }
        return null;
      },
    },
    {
      name: 'webtoons',
      match: (host) => host.includes('webtoons.com'),
      extract: () => {
        const titleEl = document.querySelector('.subj_info a, .subj');
        const epEl = document.querySelector('.subj_episode, h1.subj_episode');
        const urlParams = new URLSearchParams(window.location.search);
        const chapter =
          parseChapterNumber(urlParams.get('episode_no')) ??
          extractChapterFromString(epEl?.textContent || document.title);
        const title = cleanText(titleEl?.textContent || '');
        if (title && chapter !== null) {
          return { title, chapter, type: 'manhwa', source: 'rule:webtoons' };
        }
        return null;
      },
    },
    {
      name: 'mangadex',
      match: (host) => host.includes('mangadex.org'),
      extract: () => {
        const rawTitle = document.title;
        const chapter = extractChapterFromString(rawTitle);
        const parts = rawTitle.split(' - ').map(cleanText).filter(Boolean);
        const title = parts.find(
          (p) => !/mangadex/i.test(p) && extractChapterFromString(p) === null
        );
        if (title && chapter !== null) {
          return { title, chapter, type: 'manga', source: 'rule:mangadex' };
        }
        return null;
      },
    },
    {
      name: 'scan-manga',
      match: (host) => host.includes('scan-manga.com'),
      extract: () => {
        const raw = document.title || window.location.pathname;
        const chapter = extractChapterFromString(raw);
        const title = extractTitleFromString(raw);
        if (title && chapter !== null) {
          return { title, chapter, type: 'manga', source: 'rule:scan-manga' };
        }
        return null;
      },
    },
    {
      name: 'wattpad',
      match: (host) => host.includes('wattpad.com'),
      extract: () => {
        if (!/^\/\d+-/i.test(window.location.pathname)) return { ignored: true };
        const storyLink = document.querySelector(
          '.story-info__title, header .title a, a.on-navigate[href*="/story/"], .toc-header h2'
        );
        const partHeading = document.querySelector('h1.h2, header h1, h1');
        let title = cleanText(storyLink?.textContent || '');
        const partText = cleanText(partHeading?.textContent || '');

        if (!title) {
          const doc = document.title.replace(/\s*[-|–—]\s*wattpad.*$/i, '');
          const parts = doc.split(/\s*[-|–—]\s*/).map(cleanText).filter(Boolean);
          title = parts[0] || '';
        }

        let chapter = extractChapterFromString(partText) ?? extractChapterFromString(document.title);
        if (chapter === null) {
          // Tente de lire la position de la partie dans le sommaire Wattpad
          const activeIdx = Array.from(document.querySelectorAll('.table-of-contents li, .story-parts li'))
            .findIndex((li) => li.classList.contains('active') || li.querySelector('[aria-current="page"]'));
          chapter = activeIdx >= 0 ? activeIdx + 1 : 1;
        }

        if (title) {
          return {
            title,
            chapter,
            type: 'book',
            coverUrl: extractPageCoverUrl(),
            source: 'rule:wattpad',
          };
        }
        return { ignored: true };
      },
    },
    {
      name: 'ao3',
      match: (host) => host.includes('archiveofourown.org'),
      extract: () => {
        if (!/^\/works\/\d+/i.test(window.location.pathname)) return { ignored: true };
        const titleEl = document.querySelector('h2.title.heading, .preface h2.title');
        const chapEl = document.querySelector('#chapters h3.title, .chapter .title');
        const statsChap = document.querySelector('dd.chapters');
        const title = cleanText(titleEl?.textContent || '');

        let chapter = extractChapterFromString(chapEl?.textContent || '');
        if (chapter === null && statsChap) {
          const m = (statsChap.textContent || '').trim().match(/^(\d+)\s*\//);
          if (m) chapter = parseChapterNumber(m[1]);
        }
        if (chapter === null) chapter = 1;

        if (title) {
          return {
            title,
            chapter,
            type: 'book',
            coverUrl: extractPageCoverUrl(),
            source: 'rule:ao3',
          };
        }
        return { ignored: true };
      },
    },
    {
      name: 'fanfiction',
      match: (host) => host.includes('fanfiction.net') || host.includes('fictionpress.com'),
      extract: () => {
        const m = window.location.pathname.match(/^\/s\/\d+\/(\d+)/i);
        if (!m) return { ignored: true };
        const chapter = parseChapterNumber(m[1]);
        const titleEl = document.querySelector('#profile_top b.xcontrast_txt, b.xcontrast_txt');
        const title = cleanText(titleEl?.textContent || '');
        if (title && chapter !== null) {
          return {
            title,
            chapter,
            type: 'book',
            coverUrl: extractPageCoverUrl(),
            source: 'rule:fanfiction',
          };
        }
        return { ignored: true };
      },
    },
    {
      name: 'tapas',
      match: (host) => host.includes('tapas.io'),
      extract: () => {
        const path = window.location.pathname;
        if (!/\/episode\/\d+/i.test(path)) return { ignored: true };
        const seriesEl = document.querySelector(
          '.series-title, a.title[href*="/series/"], .viewer-header a[href*="/series/"]'
        );
        const epEl = document.querySelector('.ep-title, .episode-title, h1');
        const raw = document.title || '';
        let title = cleanText(seriesEl?.textContent || '');
        if (!title) {
          title = extractTitleFromString(raw.replace(/\s*\|\s*tapas.*$/i, ''));
        }
        const chapter =
          extractChapterFromString(epEl?.textContent || '') ??
          extractChapterFromString(raw) ??
          1;
        if (title && chapter !== null) {
          return {
            title,
            chapter,
            type: 'manhwa',
            coverUrl: extractPageCoverUrl(),
            source: 'rule:tapas',
          };
        }
        return null;
      },
    },
    {
      name: 'comics-bd',
      match: (host) => /(?:^|\.)(readcomiconline\.|readallcomics\.|izneo\.com|getcomics\.)/i.test(host),
      extract: () => {
        const path = window.location.pathname;
        if (!/(episode|issue|chapter|chapitre|comic|read|ep)/i.test(path + window.location.search)) {
          return { ignored: true };
        }
        const raw = document.title || '';
        const chapter = extractChapterFromString(raw) ?? extractChapterFromString(path);
        const title = extractTitleFromString(raw);
        if (title && chapter !== null) {
          return {
            title,
            chapter,
            type: 'book',
            coverUrl: extractPageCoverUrl(),
            source: 'rule:comics',
          };
        }
        return null;
      },
    },
    {
      name: 'mangaplaza',
      match: (host) => host.includes('mangaplaza.com'),
      extract: () => {
        const title = cleanText(document.title);
        const urlParams = new URLSearchParams(window.location.search);
        const cid = urlParams.get('cid') || '';
        const cidMatch = cid.match(/(\d{4})$/);
        const chapter = cidMatch ? parseChapterNumber(cidMatch[1]) : null;

        if (title && chapter !== null) {
          return { title, chapter, type: 'manga', source: 'rule:mangaplaza' };
        }
        return null;
      },
    },
  ];

  function detectBySiteRule() {
    const host = window.location.hostname.toLowerCase();
    for (const rule of SITE_RULES) {
      if (rule.match(host)) {
        const result = rule.extract();
        if (result) return result;
      }
    }
    return null;
  }

  // --- 3. Niveau 2 : Métadonnées (og:title, twitter:title, <title>) ---

  function detectByMetadata() {
    const candidates = [
      document.querySelector('meta[property="og:title"]')?.getAttribute('content'),
      document.querySelector('meta[name="twitter:title"]')?.getAttribute('content'),
      document.title,
    ].filter(Boolean);

    for (const raw of candidates) {
      const chapter = extractChapterFromString(raw, false);
      if (chapter !== null) {
        const title = extractTitleFromString(raw);
        if (title.length >= 2) {
          const type = inferMediaType(raw, window.location.hostname);
          return {
            title,
            chapter,
            type,
            coverUrl: type === 'ln' || type === 'book' ? extractPageCoverUrl() : null,
            source: 'metadata',
          };
        }
      }
    }
    return null;
  }

  // --- 4. Niveau 3 : Structure DOM visible (h1, fil d'Ariane, menu <select>) ---

  function detectByDOM() {
    const h1Text = cleanText(document.querySelector('h1')?.textContent || '');
    const breadcrumbText = cleanText(
      document.querySelector('[class*="breadcrumb"], nav[aria-label*="breadcrumb"]')?.textContent || ''
    );

    let selectedChapter = null;
    const selects = document.querySelectorAll('select');
    for (const select of selects) {
      const activeOption = select.options?.[select.selectedIndex]?.textContent;
      const chap = extractChapterFromString(activeOption);
      if (chap !== null) {
        selectedChapter = chap;
        break;
      }
    }

    const chapter =
      selectedChapter ??
      extractChapterFromString(h1Text) ??
      extractChapterFromString(breadcrumbText);

    if (chapter === null) return null;

    const title =
      extractTitleFromString(h1Text) ||
      extractTitleFromString(document.title);

    if (title.length >= 2) {
      const type = inferMediaType(`${h1Text} ${breadcrumbText}`, window.location.hostname);
      return {
        title,
        chapter,
        type,
        coverUrl: type === 'ln' || type === 'book' ? extractPageCoverUrl() : null,
        source: 'dom',
      };
    }
    return null;
  }

  // --- 5. Niveau 4 : Analyse de l'URL en dernier recours ---

  function detectByUrl() {
    let decodedPath = '';
    try {
      decodedPath = decodeURIComponent(window.location.pathname);
    } catch {
      decodedPath = window.location.pathname;
    }

    const readable = decodedPath.replace(/[_/-]+/g, ' ');
    const chapter = extractChapterFromString(readable);
    if (chapter === null) return null;

    const title = extractTitleFromString(readable);
    if (title.length >= 2) {
      const type = inferMediaType(readable, window.location.hostname);
      return {
        title,
        chapter,
        type,
        coverUrl: type === 'ln' || type === 'book' ? extractPageCoverUrl() : null,
        source: 'url',
      };
    }
    return null;
  }

  // --- 6. Orchestrateur de la cascade ---

  function runDetection() {
    const host = window.location.hostname.toLowerCase();
    if (IGNORED_NON_READER_HOSTS.test(host)) {
      return null;
    }

    const path = window.location.pathname;
    if (
      !/\/(scan|scans|manga|novel|novels|chapter|chapitre)\b/i.test(path) &&
      /(anime-sama\.|voiranime\.|hianime\.|aniwatch\.|crunchyroll\.|miruro\.|netflix\.|disneyplus\.|primevideo\.|amazon\.[^/]+\/(?:gp\/video|dp)\/|\/vostfr(?:\/|$)|\/serie(?:s)?\/|\/tv\/|\/saison[-_]?\d+|\/season[-_]?\d+|\/episode[-_]?\d+|\bS\d{1,2}E\d{1,4}\b)/i.test(
        window.location.href
      )
    ) {
      return null;
    }

    const siteResult = detectBySiteRule();
    if (siteResult?.ignored) return null;

    let result = siteResult;
    if (!result && hasReadingPageSignals()) {
      result = detectByMetadata() || detectByDOM() || detectByUrl();
    }

    if (!result) return null;

    return Object.freeze({
      ...result,
      url: window.location.href,
      detectedAt: Date.now(),
    });
  }

  // --- 7. Exécution initiale + écoute des changements SPA ---

  let lastDetectedKey = '';
  let badgeWasActive = false;

  function notifyTrackingBadge(active, title = '') {
    if (!active && !badgeWasActive) return;
    badgeWasActive = Boolean(active);
    try {
      chrome.runtime.sendMessage(
        { action: 'TRACKING_STATUS_PING', active: Boolean(active), title },
        () => void chrome.runtime.lastError
      );
    } catch {
      // Silencieux si le contexte d'extension est rechargé
    }
  }

  function checkPage() {
    const detection = runDetection();
    if (!detection) {
      notifyTrackingBadge(false);
      return;
    }

    notifyTrackingBadge(true, detection.title);

    const key = `${detection.title}|${detection.chapter}|${detection.url}`;
    if (key === lastDetectedKey) return;
    lastDetectedKey = key;

    globalThis.__MANGA_TRACKER__?.trackDetection?.(detection);
  }

  setTimeout(checkPage, 1000);

  let lastUrl = window.location.href;
  const observer = new MutationObserver(() => {
    if (window.location.href !== lastUrl) {
      lastUrl = window.location.href;
      setTimeout(checkPage, 1000);
    }
  });

  if (document.body) {
    observer.observe(document.body, { childList: true, subtree: true });
  }
})();