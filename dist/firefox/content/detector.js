/**
 * Moteur de détection en cascade (Mangas, Webtoons, Light Novels / Web Novels).
 * Extrait le titre, le numéro de chapitre et le type d'œuvre
 * depuis la page courante, sans modifier le DOM.
 */
(() => {
  'use strict';

  // --- 1. Utilitaires de nettoyage & détection Light Novel ---

  const NOVEL_HOST_RE =
    /(?:^|\.)(novelfrance|chireads|noveldeglace|xiaowaz|royalroad|novelbin|lightnovelworld|lightnovelpub|lightnovelcave|wuxiaworld|webnovel|scribblehub|novelfull|ranobes|freewebnovel|novelfire|readnovelfull|novelcool|mvlempyr|syosetu|kakuyomu|fenrirtranslations|genesistudio|novelhi|boxnovel|allnovel|novelsonline|novellive|readlightnovel|mtlnovel|mtlnation|allnovelbook|novelbuddy|lightnovelreader|lnmtl|chrysanthemumgarden|foxaholic|neovel|j-novel|koreanmtl|wuxia\.blog|genesistls|helscans|vortexscans|imperialscans)\./i;

  const BOOK_HOST_RE =
    /(?:^|\.)(wattpad|archiveofourown|fanfiction|fictionpress|inkitt|quotev|fyctia|atramenta|gutenberg|wikisource|readanybook|readonlinefreebook|bookfrom|readcomiconline|readallcomics|getcomics|izneo|comicsonline|ebooksgratuits|standardebooks|manybooks|globalgreyebooks)\./i;

  const NOISE_PATTERNS = [
    /\s*[-|–—·•:]\s*(scan-manga|mangadex|webtoons?|asura\s*scans?|reaper\s*scans?|flame\s*scans?|flamecomics|lelscans?|japscan|crunchyroll|anime-sama|novelfrance|chireads|royal\s*road|novelbin|wuxiaworld|light\s*novel\s*world|lightnovelpub|scribble\s*hub|novelfull|novelfire|webnovel|novel\s*de\s*glace|ranobes|freewebnovel|mangafire|bato\.to|battwo|xbato|zbato|mangatoto|comick|mangakakalot|manganato|chapmanganato|natomanga|manganelo|mangareader|mgeko|mangabuddy|manhuaplus|manhuaus|manhwaclan|kunmanga|sushiscan|phenixscans|fmteam|raijin-scans|rimuscans|scantrad|astralmanga|hivetoons|rizzfables|tappytoon|lezhin|toomics|piccoma|manga\s*plus|shueisha|shonen\s*jump\+?|naver\s*webtoon|viz|k\s*manga|syosetu|kakuyomu|weeb\s*central|cubari|mangapill|manta|webcomics|pocketcomics|dynasty[\s-]*scans).*$/i,
    /\b(lecture en ligne|lire en ligne|read online|gratuitement|scan vf|scans? vf|light\s*novel|web\s*novel|vostfr|vf|fr|eng|raw|free|manga|manhwa|manhua|webtoon|anime)\b/gi,
    /\[[^\]]*\]|\([^)]*(vf|fr|eng|scan|raw|novel|ln|wn)[^)]*\)/gi,
  ];

  // Sites explicitement non-lecteurs (stats gaming, dev, réseaux sociaux, utilitaires, docs/news, bases de données)
  const IGNORED_NON_READER_HOSTS =
    /(?:^|\.)(deeplol\.gg|op\.gg|u\.gg|leagueofgraphs\.com|porofessor\.gg|mobalytics\.gg|blitz\.gg|tracker\.gg|lolalytics\.com|dpm\.lol|riotgames\.com|leagueoflegends\.com|github\.com|gitlab\.com|stackoverflow\.com|reddit\.com|discord\.com|twitter\.com|x\.com|youtube\.com|youtu\.be|twitch\.tv|tiktok\.com|instagram\.com|facebook\.com|linkedin\.com|wikipedia\.org|google\.|bing\.com|duckduckgo\.com|notion\.so|figma\.com|canva\.com|mail\.google\.com|outlook\.|amazon\.|ebay\.|netflix\.com|disneyplus\.com|primevideo\.com|steampowered\.com|store\.steampowered\.com|medium\.com|substack\.com|dev\.to|hashnode\.dev|readthedocs\.io|readthedocs\.org|developer\.mozilla\.org|docs\.google\.com|w3schools\.com|geeksforgeeks\.org|coursera\.org|udemy\.com|bbc\.com|cnn\.com|lemonde\.fr|lefigaro\.fr|nytimes\.com|theguardian\.com|myanimelist\.net|anilist\.co|kitsu\.io|kitsu\.app|anime-planet\.com|mangaupdates\.com|novelupdates\.com|imdb\.com|themoviedb\.org|letterboxd\.com|trakt\.tv|senscritique\.com|allocine\.fr|rottentomatoes\.com|metacritic\.com|goodreads\.com|babelio\.com|booknode\.com|fandom\.com|wikia\.org|nyaa\.si|yanimakai\.github\.io|chromewebstore\.google\.com|addons\.mozilla\.org)$/i;

  const NON_CHAPTER_PATH_RE =
    /(?:^|\/)(?:browse|latest|popular|ranking|rankings|top|search|recherche|genre|genres|tag|tags|author|auteur|category|categories|catalogue|catalog|directory|login|signin|register|signup|profile|profil|account|compte|settings|parametres|faq|about|contact|terms|privacy|dmca|bookmarks|library|history|updates|schedule|calendar)(?:\/|$)/i;

  const EXPLICIT_CHAPTER_PATTERNS = [
    /\b(?:chapitre|chapter|cap[íi]tulo|kapitel|capitolo|chap\.?|cap\.?|ch\.?)\s*[:#-]?\s*(\d+(?:[.,]\d{1,2})?)\b/i,
    /\b(?:épisode|episode|ep\.?)\s*[:#-]?\s*(\d+(?:[.,]\d{1,2})?)\b/i,
    /\b(?:issue|partie|part)\s*[:#-]?\s*(\d+(?:[.,]\d{1,2})?)\b/i,
    /\bS\d{1,2}E(\d{1,4})\b/i,
    /第\s*(\d+(?:[.,]\d{1,2})?)\s*[話话章回]/,
    /(\d+(?:[.,]\d{1,2})?)\s*화/,
  ];

  // Capture les chapitres/épisodes (le motif "#42" n'est autorisé que sur une vraie page de lecture)
  const CHAPTER_PATTERNS = [
    ...EXPLICIT_CHAPTER_PATTERNS,
    /#\s*(\d+(?:[.,]\d{1,2})?)\b/,
  ];

  const READING_HINT_RE =
    /\b(manga|manhwa|manhua|webtoon|webtoons|scan|scans|chapitre|chapter|light[\s-]?novel|web[\s-]?novel|wuxia|xianxia|comic|comics|tome|volume|lecture|livre|book|roman|ebook|fanfic|story|issue)\b/i;

  const EXCLUDED_TEXT_ANCESTORS =
    'header, nav, footer, aside, form, dialog, [role="navigation"], [role="dialog"], [class*="comment" i], [id*="comment" i], [class*="chat" i], [id*="chat" i], [class*="disqus" i], [id*="disqus" i], [class*="reply" i], [class*="replies" i], [class*="review" i], [class*="sidebar" i], [class*="footer" i], [class*="modal" i]';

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

  function parseRomanNumeral(raw) {
    const s = String(raw || '').trim().toUpperCase();
    if (!s || !/^M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/.test(s)) return null;
    const map = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
    let total = 0;
    for (let i = 0; i < s.length; i++) {
      const cur = map[s[i]];
      const next = map[s[i + 1]] || 0;
      total += cur < next ? -cur : cur;
    }
    return total > 0 && total <= 3000 ? total : null;
  }

  const MANGA_READER_HOST_RE =
    /(?:^|\.)(sushiscan|lelscans|japscan|scan-manga|mangadex|bato\.to|battwo|xbato|zbato|mangatoto|mangafire|comick|phenixscans|fmteam|raijin-scans|rimuscans|scantrad|asuracomic|asurascans|reaperscans|flamecomics|mangakakalot|manganato|weebcentral|mangapill)\./i;

  function isConfirmedReaderContext() {
    const host = window.location.hostname.toLowerCase();
    const path = window.location.pathname.toLowerCase();
    if (NOVEL_HOST_RE.test(host) || BOOK_HOST_RE.test(host) || MANGA_READER_HOST_RE.test(host)) return true;
    if (document.querySelector('.reading-content, #chapter-heading, .single-chapter-select, #readerarea, #select-paged, .ts-select-paged, .ts-main-image')) return true;
    return /\/(?:novel|novels|fiction|story|chapter|chapitre|manga|manhwa|manhua|webtoon)\b/i.test(path);
  }

  function extractChapterIndexFromTOC() {
    const selects = document.querySelectorAll('select');
    for (const select of selects) {
      const idName = `${select.id || ''} ${select.name || ''} ${select.className || ''}`.toLowerCase();
      if (/(?:lang|theme|font|size|color|mode|sort|server|quality)/.test(idName)) continue;
      if (select.options && select.options.length >= 3 && select.selectedIndex >= 0) {
        const firstText = cleanText(select.options[0]?.textContent || '').toLowerCase();
        const isZeroIndexed = /\b(?:prologue|prologo|pr[óo]logo|intro|0)\b/.test(firstText);
        return isZeroIndexed ? select.selectedIndex : select.selectedIndex + 1;
      }
    }
    const tocItems = Array.from(document.querySelectorAll('.table-of-contents li, .toc li, .chapter-list li'));
    if (tocItems.length >= 2) {
      const idx = tocItems.findIndex(
        (li) => li.classList.contains('active') || li.classList.contains('current') || li.querySelector('[aria-current="page"]')
      );
      if (idx >= 0) {
        const firstText = cleanText(tocItems[0]?.textContent || '').toLowerCase();
        return /\bprologue\b/.test(firstText) ? idx : idx + 1;
      }
    }
    return null;
  }

  function extractPrologueFallback(text) {
    if (!text || !isConfirmedReaderContext()) return null;
    return /\bprologue\b/i.test(text) ? 0 : null;
  }

  function extractVolumeFallback(text) {
    if (!text || !isConfirmedReaderContext()) return null;
    const m = text.match(/\b(?:volume|tome|vol\.?)\s*[:#-]?\s*(\d+(?:[.,]\d{1,2})?)\b/i);
    return m ? parseChapterNumber(m[1]) : null;
  }

  function extractChapterFromString(text, allowHashPattern = false) {
    if (!text) return null;
    // Sous-chapitres décimaux avec tiret dans l'URL (ex: chapter-42-5 ou chapter 42-5 -> 42.5, jamais 42-2025 ou 42-584300)
    const dashDecMatch = text.match(/\b(?:chapitre|chapter|cap[íi]tulo|kapitel|capitolo|chap|cap|ch)[\s_-]+(\d+)\s*[-_]\s*([1-9])(?=\s|[-_](?:fr|vf|en|eng|vostfr|raw)\b|$)/i);
    if (dashDecMatch) {
      return parseChapterNumber(`${dashDecMatch[1]}.${dashDecMatch[2]}`);
    }
    // Sous-chapitres avec lettre (ex: Chapter 42a -> 42.1, 42b -> 42.2)
    const letterSubMatch = text.match(/\b(?:chapitre|chapter|cap[íi]tulo|kapitel|capitolo|chap\.?|cap\.?|ch\.?)\s*[:#-]?\s*(\d+)([a-d])\b/i);
    if (letterSubMatch) {
      const sub = { a: 1, b: 2, c: 3, d: 4 }[letterSubMatch[2].toLowerCase()];
      return parseChapterNumber(`${letterSubMatch[1]}.${sub}`);
    }
    const patterns = allowHashPattern ? CHAPTER_PATTERNS : EXPLICIT_CHAPTER_PATTERNS;
    for (const regex of patterns) {
      const match = text.match(regex);
      if (match && match[1]) {
        const chapter = parseChapterNumber(match[1]);
        if (chapter !== null) return chapter;
      }
    }
    const romanMatch = text.match(/\b(?:chapitre|chapter|cap[íi]tulo|kapitel|capitolo|ch\.?)\s*[:#-]?\s*([IVXLCDM]{1,8})\b/i);
    if (romanMatch && romanMatch[1]) {
      return parseRomanNumeral(romanMatch[1]);
    }
    return null;
  }

  function hasReadingPageSignals() {
    const host = window.location.hostname.toLowerCase();
    const path = window.location.pathname.toLowerCase();
    if (NOVEL_HOST_RE.test(host) || BOOK_HOST_RE.test(host)) return true;
    if (document.querySelector('.reading-content, #chapter-heading, .single-chapter-select, #readerarea, .ts-main-image')) return true;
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

        // Si le chapitre est au début (ou précédé uniquement de "Tome X" / "Vol. X" / "Read" / "Lire"), on garde ce qui suit
        const beforeWithoutVol = before
          .replace(/^(?:(?:read|lire|watch|regarder|lecture(?:\s+en\s+ligne)?)\s+)?(?:tome|volume|vol\.?|livre|book)\s*\d+\s*[-|–—•:,]?\s*/i, '')
          .replace(/^(?:read(?:\s+online)?|lire(?:\s+en\s+ligne)?|watch(?:\s+online)?|regarder(?:\s+en\s+ligne)?|lecture(?:\s+en\s+ligne)?)$/i, '')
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
  function hasMainVideoPlayerOnPage() {
    for (const v of document.querySelectorAll('video')) {
      const r = v.getBoundingClientRect();
      if ((r.width >= 260 && r.height >= 150) || Number(v.duration) >= 180) return true;
    }
    if (document.querySelector('.video-js, .plyr, media-player, .jwplayer, [class*="video-player" i], [id*="video-player" i]')) {
      return true;
    }
    for (const frame of document.querySelectorAll('iframe')) {
      if (frame.hasAttribute('allowfullscreen') || (frame.getAttribute('allow') || '').toLowerCase().includes('fullscreen')) {
        const r = frame.getBoundingClientRect();
        if (r.width >= 320 && r.height >= 180) return true;
      }
    }
    return false;
  }

  function hasNovelTextBody() {
    if (hasMainVideoPlayerOnPage()) return false;
    if (getReaderImageCount() >= 3) return false;
    if (
      document.querySelectorAll(
        'img.wp-manga-chapter-img, .reading-content img, #readerarea img, .page-break img'
      ).length >= 4
    ) {
      return false;
    }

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

    if (/\/(manhwa|webtoon|webtoons)\b/.test(pathname) || /\b(manhwa|webtoon|webtoons|tapas)\b/.test(combined)) {
      return 'manhwa';
    }
    if (/\/(manhua)\b/.test(pathname) || /\b(manhua)\b/.test(combined)) {
      return 'manhua';
    }
    if (/\/(manga|scan|scans)\b/.test(pathname) || /\b(manga|scan|scans)\b/.test(combined)) {
      return 'manga';
    }

    if (hasNovelTextBody()) return 'ln';

    if (/\b(chapitre|chapter)\b/.test(combined)) return 'manga';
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
          extractChapterFromString(document.title) ??
          extractPrologueFallback(`${chapEl?.textContent || ''} ${document.title}`) ??
          extractChapterIndexFromTOC();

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
    {
      name: 'mangaplus',
      match: (host) => host.includes('mangaplus.shueisha.co.jp'),
      extract: () => {
        if (!/^\/viewer\/\d+/i.test(window.location.pathname)) return { ignored: true };
        const rawDoc = (document.title || '')
          .replace(/^\[official\]\s*/i, '')
          .replace(/\s*\|\s*manga\s*plus.*$/i, '')
          .trim();
        const headerText = cleanText(document.querySelector('header h1, header h2, [class*="title" i]')?.textContent || '');
        const chapter =
          extractChapterFromString(rawDoc, true) ??
          extractChapterFromString(headerText, true) ??
          extractPrologueFallback(`${rawDoc} ${headerText}`) ??
          (/\bex(?:tra)?\b/i.test(rawDoc) ? 0 : null);
        const title = extractTitleFromString(rawDoc) || extractTitleFromString(headerText);
        if (title && chapter !== null) {
          return { title, chapter, type: 'manga', coverUrl: extractPageCoverUrl(), source: 'rule:mangaplus' };
        }
        return null;
      },
    },
    {
      name: 'viz',
      match: (host) => /(?:^|\.)viz\.com$/i.test(host),
      extract: () => {
        if (!/\/(?:shonenjump|vizmanga)\/[^/]+\/chapter\//i.test(window.location.pathname)) {
          return { ignored: true };
        }
        const raw = (document.title || '').replace(/\s*[-|–—]\s*viz.*$/i, '').trim();
        const h1 = cleanText(document.querySelector('h1')?.textContent || '');
        const chapter =
          extractChapterFromString(raw) ??
          extractChapterFromString(h1) ??
          extractChapterFromString(window.location.pathname);
        const title = extractTitleFromString(raw) || extractTitleFromString(h1);
        if (title && chapter !== null) {
          return { title, chapter, type: 'manga', coverUrl: extractPageCoverUrl(), source: 'rule:viz' };
        }
        return null;
      },
    },
    {
      name: 'kmanga',
      match: (host) => host.includes('kmanga.kodansha.com'),
      extract: () => {
        if (!/\/title\/\d+\/episode\/\d+/i.test(window.location.pathname)) {
          return { ignored: true };
        }
        const raw = (document.title || '').replace(/\s*\|\s*k\s*manga.*$/i, '').trim();
        const h1 = cleanText(document.querySelector('h1, [class*="title" i]')?.textContent || '');
        const chapter =
          extractChapterFromString(raw) ??
          extractChapterFromString(h1) ??
          extractPrologueFallback(`${raw} ${h1}`);
        const title = extractTitleFromString(raw) || extractTitleFromString(h1);
        if (title && chapter !== null) {
          return { title, chapter, type: 'manga', coverUrl: extractPageCoverUrl(), source: 'rule:kmanga' };
        }
        return null;
      },
    },
    {
      name: 'mangafire',
      match: (host) => host.includes('mangafire.'),
      extract: () => {
        if (!/^\/read\//i.test(window.location.pathname)) return { ignored: true };
        const rawDoc = (document.title || '').replace(/\s*[-|–—]\s*mangafire.*$/i, '').trim();
        const linkTitle = cleanText(document.querySelector('a[href*="/manga/"]')?.textContent || '');
        const urlCh = window.location.pathname.match(/\/chapter[-_](\d+(?:\.\d+)?)/i);
        const selectEl = document.querySelector('select');
        const selText = selectEl?.options?.[selectEl.selectedIndex]?.textContent || '';
        const chapter =
          (urlCh ? parseChapterNumber(urlCh[1]) : null) ??
          extractChapterFromString(selText) ??
          extractChapterFromString(rawDoc);
        let title = linkTitle || extractTitleFromString(rawDoc);
        if (!title) {
          const slugM = window.location.pathname.match(/^\/read\/([^/.]+)/i);
          if (slugM) title = cleanText(slugM[1].replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()));
        }
        if (title && chapter !== null) {
          const type = inferMediaType(`${rawDoc} ${window.location.pathname}`, window.location.hostname);
          return { title, chapter, type: type === 'other' ? 'manga' : type, source: 'rule:mangafire' };
        }
        return null;
      },
    },
    {
      name: 'batoto',
      match: (host) => /(?:^|\.)(bato\.to|battwo\.com|xbato\.com|zbato\.com|mangatoto\.com|readtoto\.com)$/i.test(host),
      extract: () => {
        if (!/^\/(?:chapter\/\d+|title\/[^/]+\/\d+)/i.test(window.location.pathname)) {
          return { ignored: true };
        }
        const seriesLink = document.querySelector('h3 a[href*="/series/"], h3 a[href*="/title/"], a.link-hover[href*="/title/"]');
        const rawDoc = (document.title || '').replace(/\s*[-|–—]\s*(?:bato|battwo|xbato|zbato|mangatoto|readtoto).*$/i, '').trim();
        const selectEl = document.querySelector('select');
        const selText = selectEl?.options?.[selectEl.selectedIndex]?.textContent || '';
        const chapter =
          extractChapterFromString(selText) ??
          extractChapterFromString(rawDoc) ??
          extractChapterFromString(document.querySelector('h3')?.textContent || '') ??
          extractPrologueFallback(rawDoc);
        const title = cleanText(seriesLink?.textContent || '') || extractTitleFromString(rawDoc);
        if (title && chapter !== null) {
          const type = inferMediaType(`${rawDoc} ${seriesLink?.textContent || ''}`, window.location.hostname);
          return { title, chapter, type: type === 'other' ? 'manga' : type, source: 'rule:batoto' };
        }
        return null;
      },
    },
    {
      name: 'comick',
      match: (host) => /(?:^|\.)comick\.(io|cc|live|app)$/i.test(host),
      extract: () => {
        if (!/^\/comic\/[^/]+\/[^/]*chapter/i.test(window.location.pathname)) {
          return { ignored: true };
        }
        const rawDoc = (document.title || '').replace(/\s*[-|–—]\s*comick.*$/i, '').trim();
        const linkTitle = cleanText(document.querySelector('a[href^="/comic/"] h1, a[href^="/comic/"]')?.textContent || '');
        const chapter =
          extractChapterFromString(window.location.pathname.replace(/[-_]+/g, ' ')) ??
          extractChapterFromString(rawDoc) ??
          extractPrologueFallback(rawDoc);
        const title = linkTitle || extractTitleFromString(rawDoc);
        if (title && chapter !== null) {
          const type = inferMediaType(`${rawDoc} ${window.location.pathname}`, window.location.hostname);
          return { title, chapter, type: type === 'other' ? 'manga' : type, source: 'rule:comick' };
        }
        return null;
      },
    },
    {
      name: 'webtoon-official',
      match: (host) => /(?:^|\.)(tappytoon\.com|lezhinus\.com|lezhin\.com|toomics\.com|piccoma\.com)$/i.test(host),
      extract: () => {
        if (!/\/(?:chapters|episodes|episode|viewer|web\/viewer)\//i.test(window.location.pathname)) {
          return { ignored: true };
        }
        const host = window.location.hostname.toLowerCase();
        const stripPlatform = (s) =>
          String(s || '')
            .replace(/\s*[-|–—]\s*(?:tappytoon(?:\s+comics(?:\s*&\s*novels)?)?|lezhin(?:\s+comics)?|toomics|piccoma).*$/i, '')
            .trim();
        const rawDoc = stripPlatform(document.title || '');
        const ogTitle = stripPlatform(
          document.querySelector('meta[property="og:title"], meta[name="twitter:title"]')?.getAttribute('content') || ''
        );
        const h1 = cleanText(document.querySelector('h1, [class*="series-title" i], [class*="comic-title" i]')?.textContent || '');
        const seriesLinkText = cleanText(
          document.querySelector('a[href*="/book/"], a[href*="/comics/"], a[href*="/series/"], [class*="series-title" i], [class*="comic-title" i]')?.textContent || ''
        );
        const chapter =
          extractChapterFromString(h1) ??
          extractChapterFromString(rawDoc) ??
          extractChapterFromString(ogTitle) ??
          extractChapterFromString(window.location.pathname.replace(/[-_/]+/g, ' ')) ??
          extractPrologueFallback(`${rawDoc} ${ogTitle} ${h1}`);
        const GENERIC_OFFICIAL_TITLE_RE =
          /^(?:read|lire|comics?|webtoons?|novels?|tappytoon|lezhin|toomics|piccoma|episode\s*\d+|chapter\s*\d+|chapitre\s*\d+|ep\.?\s*\d+|ch\.?\s*\d+)$/i;
        const candidates = [
          seriesLinkText,
          extractTitleFromString(rawDoc),
          extractTitleFromString(ogTitle),
          extractTitleFromString(h1),
        ];
        const title =
          candidates.find((c) => {
            const clean = cleanText(c || '');
            return clean.length >= 2 && !GENERIC_OFFICIAL_TITLE_RE.test(clean);
          }) || '';
        if (title && chapter !== null) {
          return {
            title,
            chapter,
            type: host.includes('piccoma') ? 'manga' : 'manhwa',
            coverUrl: extractPageCoverUrl(),
            source: 'rule:webtoon-official',
          };
        }
        return null;
      },
    },
    {
      name: 'syosetu',
      match: (host) => host.includes('ncode.syosetu.com'),
      extract: () => {
        const m = window.location.pathname.match(/^\/(n\d+[a-z]+)\/(\d+)\/?$/i);
        if (!m) return { ignored: true };
        const chapter = parseChapterNumber(m[2]);
        const titleEl = document.querySelector('.p-novel__title, .novel_title, a[href*="/n"]');
        const title = cleanText(titleEl?.textContent || '') || extractTitleFromString(document.title);
        if (title && chapter !== null) {
          return { title, chapter, type: 'ln', source: 'rule:syosetu' };
        }
        return null;
      },
    },
    {
      name: 'kakuyomu',
      match: (host) => host.includes('kakuyomu.jp'),
      extract: () => {
        if (!/^\/works\/\d+\/episodes\/\d+/i.test(window.location.pathname)) {
          return { ignored: true };
        }
        const workLink = document.querySelector('#contentMain-header a[href*="/works/"], .widget-workTitle, a[href^="/works/"]');
        const epTitle = cleanText(document.querySelector('.widget-episodeTitle, h1')?.textContent || '');
        const title = cleanText(workLink?.textContent || '') || extractTitleFromString(document.title);
        const chapter =
          extractChapterFromString(epTitle) ??
          extractChapterFromString(document.title) ??
          extractPrologueFallback(epTitle) ??
          extractChapterIndexFromTOC();
        if (title && chapter !== null) {
          return { title, chapter, type: 'ln', source: 'rule:kakuyomu' };
        }
        return null;
      },
    },
    {
      name: 'weebcentral',
      match: (host) => host.includes('weebcentral.com'),
      extract: () => {
        if (!/^\/chapters\/[^/]+/i.test(window.location.pathname)) return { ignored: true };
        const seriesLink = document.querySelector('a[href*="/series/"]');
        const rawDoc = (document.title || '').replace(/\s*\|\s*weeb\s*central.*$/i, '').trim();
        const h1 = cleanText(document.querySelector('h1')?.textContent || '');
        const selEl = document.querySelector('select');
        const selText = selEl?.options?.[selEl.selectedIndex]?.textContent || '';
        const chapter =
          extractChapterFromString(h1) ??
          extractChapterFromString(selText) ??
          extractChapterFromString(rawDoc) ??
          extractPrologueFallback(`${h1} ${rawDoc}`);
        const title = cleanText(seriesLink?.textContent || '') || extractTitleFromString(rawDoc);
        if (title && chapter !== null) {
          return { title, chapter, type: 'manga', source: 'rule:weebcentral' };
        }
        return null;
      },
    },
    {
      name: 'cubari',
      match: (host) => host.includes('cubari.moe'),
      extract: () => {
        const m = window.location.pathname.match(/^\/read\/[^/]+\/[^/]+\/(\d+(?:\.\d+)?)/i);
        if (!m) return { ignored: true };
        const chapter = parseChapterNumber(m[1]);
        const rawDoc = (document.title || '').replace(/\s*[-|–—]\s*cubari.*$/i, '').trim();
        const title = extractTitleFromString(rawDoc) || cleanText(document.querySelector('h1, header a')?.textContent || '');
        if (title && chapter !== null) {
          return { title, chapter, type: 'manga', source: 'rule:cubari' };
        }
        return null;
      },
    },
    {
      name: 'mangapill',
      match: (host) => host.includes('mangapill.com'),
      extract: () => {
        if (!/^\/chapters\/[^/]+\/[^/]+/i.test(window.location.pathname)) return { ignored: true };
        const rawDoc = (document.title || '').replace(/\s*[-|–—]\s*mangapill.*$/i, '').trim();
        const h1 = cleanText(document.querySelector('h1')?.textContent || '');
        const chapter =
          extractChapterFromString(rawDoc) ??
          extractChapterFromString(h1) ??
          extractChapterFromString(window.location.pathname.replace(/[-_/]+/g, ' '));
        const title = extractTitleFromString(rawDoc) || extractTitleFromString(h1);
        if (title && chapter !== null) {
          return { title, chapter, type: 'manga', source: 'rule:mangapill' };
        }
        return null;
      },
    },
    {
      name: 'manta-webcomics',
      match: (host) => /(?:^|\.)(manta\.net|webcomicsapp\.com|pocketcomics\.com)$/i.test(host),
      extract: () => {
        if (!/\/(?:episodes|episode|chapter|chapters|viewer|read)\//i.test(window.location.pathname)) {
          return { ignored: true };
        }
        const rawDoc = (document.title || '').replace(/\s*[-|–—]\s*(?:manta|webcomics|pocket\s*comics).*$/i, '').trim();
        const h1 = cleanText(document.querySelector('h1')?.textContent || '');
        const chapter =
          extractChapterFromString(h1) ??
          extractChapterFromString(rawDoc) ??
          extractChapterFromString(window.location.pathname.replace(/[-_/]+/g, ' ')) ??
          extractPrologueFallback(`${h1} ${rawDoc}`);
        const title = extractTitleFromString(rawDoc) || extractTitleFromString(h1);
        if (title && chapter !== null) {
          return { title, chapter, type: 'manhwa', source: 'rule:manta-webcomics' };
        }
        return null;
      },
    },
    {
      name: 'dynasty-scans',
      match: (host) => host.includes('dynasty-scans.com'),
      extract: () => {
        if (!/^\/chapters\//i.test(window.location.pathname)) return { ignored: true };
        const seriesLink = document.querySelector('#chapter-title a, .title a');
        const chapHead = cleanText(document.querySelector('#chapter-title')?.textContent || '');
        const rawDoc = (document.title || '').replace(/\s*[-|–—]\s*dynasty.*$/i, '').trim();
        const chapter =
          extractChapterFromString(chapHead) ??
          extractChapterFromString(rawDoc) ??
          extractChapterFromString(window.location.pathname.replace(/[-_/]+/g, ' '));
        const title = cleanText(seriesLink?.textContent || '') || extractTitleFromString(rawDoc);
        if (title && chapter !== null) {
          return { title, chapter, type: 'manga', source: 'rule:dynasty-scans' };
        }
        return null;
      },
    },
    {
      name: 'scribblehub',
      match: (host) => host.includes('scribblehub.com'),
      extract: () => {
        const m = window.location.pathname.match(/^\/read\/\d+-([^/]+)\/chapter\/\d+/i);
        if (!m) return { ignored: true };
        const linkTitle = cleanText(document.querySelector('.chp_byauthor a, a[href*="/series/"]')?.textContent || '');
        const slugTitle = cleanText(m[1].replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()));
        const title = linkTitle || slugTitle;
        const chapText = cleanText(document.querySelector('.chapter-title, h1')?.textContent || '');
        const chapter =
          extractChapterFromString(chapText) ??
          extractChapterFromString(document.title) ??
          extractPrologueFallback(`${chapText} ${document.title}`) ??
          extractChapterIndexFromTOC();
        if (title && chapter !== null) {
          return { title, chapter, type: 'ln', coverUrl: extractPageCoverUrl(), source: 'rule:scribblehub' };
        }
        return null;
      },
    },
    {
      name: 'webnovel',
      match: (host) => host.includes('webnovel.com'),
      extract: () => {
        const m = window.location.pathname.match(/^\/book\/([^/]+)\/[^/]+/i);
        if (!m) return { ignored: true };
        const linkTitle = cleanText(document.querySelector('.cha-tit a, a[href*="/book/"]')?.textContent || '');
        const slugTitle = cleanText(m[1].replace(/_\d+$/, '').replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()));
        const title = linkTitle || slugTitle;
        const chapText = cleanText(document.querySelector('.cha-tit h1, h1')?.textContent || '');
        const chapter =
          extractChapterFromString(chapText) ??
          extractChapterFromString(document.title) ??
          extractPrologueFallback(`${chapText} ${document.title}`) ??
          extractChapterIndexFromTOC();
        if (title && chapter !== null) {
          return { title, chapter, type: 'ln', coverUrl: extractPageCoverUrl(), source: 'rule:webnovel' };
        }
        return null;
      },
    },
    {
      name: 'naver-webtoon',
      match: (host) => host.includes('comic.naver.com'),
      extract: () => {
        if (!/\/webtoon\/detail/i.test(window.location.pathname)) return { ignored: true };
        const no = new URLSearchParams(window.location.search).get('no');
        const chapter = no ? parseChapterNumber(no) : null;
        const ogTitle = document.querySelector('meta[property="og:title"]')?.getAttribute('content') || '';
        const title = cleanText(document.querySelector('.title, h2.title')?.textContent || '') || extractTitleFromString(ogTitle || document.title);
        if (title && chapter !== null) {
          return { title, chapter, type: 'manhwa', coverUrl: extractPageCoverUrl(), source: 'rule:naver-webtoon' };
        }
        return null;
      },
    },
    {
      name: 'shonenjumpplus',
      match: (host) => host.includes('shonenjumpplus.com'),
      extract: () => {
        if (!/^\/episode\/\d+/i.test(window.location.pathname)) return { ignored: true };
        const seriesEl = document.querySelector('.series-title, a[href*="/episode/"]');
        const h1 = cleanText(document.querySelector('h1')?.textContent || '');
        const title = cleanText(seriesEl?.textContent || '') || extractTitleFromString(document.title);
        const chapter = extractChapterFromString(h1) ?? extractChapterFromString(document.title);
        if (title && chapter !== null) {
          return { title, chapter, type: 'manga', source: 'rule:shonenjumpplus' };
        }
        return null;
      },
    },
    {
      name: 'anime-sama-scans',
      match: (host) => host.includes('anime-sama.'),
      extract: () => {
        if (!/\/catalogue\/[^/]+\/scan(?:\/|$)/i.test(window.location.pathname)) return { ignored: true };
        const title = cleanText(document.querySelector('#titreOeuvre')?.textContent || '') || extractTitleFromString(document.title);
        const sel = document.querySelector('#selectChapitres');
        const selText = sel?.options?.[sel.selectedIndex]?.textContent || '';
        const chapter = extractChapterFromString(selText) ?? extractChapterFromString(document.title) ?? (sel && sel.selectedIndex >= 0 ? sel.selectedIndex + 1 : null);
        if (title && chapter !== null) {
          return { title, chapter, type: 'manga', source: 'rule:anime-sama-scans' };
        }
        return null;
      },
    },
    {
      name: 'manganato',
      match: (host) => /(?:^|\.)(manganato\.com|chapmanganato\.to|chapmanganato\.com|mangakakalot\.com|manganelo\.com|natomanga\.com)$/i.test(host),
      extract: () => {
        if (!/chapter[-_/]\d+/i.test(window.location.pathname)) return { ignored: true };
        const crumb = document.querySelector('.panel-breadcrumb a:nth-of-type(2), .breadcrumb p span:nth-of-type(2) a');
        const rawDoc = (document.title || '').replace(/^\s*read\s+/i, '').trim();
        const title = cleanText(crumb?.textContent || '') || extractTitleFromString(rawDoc);
        const chapter = extractChapterFromString(window.location.pathname.replace(/[-_/]+/g, ' ')) ?? extractChapterFromString(rawDoc);
        if (title && chapter !== null) {
          const type = inferMediaType(`${rawDoc} ${window.location.pathname}`, window.location.hostname);
          return { title, chapter, type: type === 'other' ? 'manga' : type, source: 'rule:manganato' };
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

  // --- 2b. Niveau 1.5 : Détection universelle CMS (Madara WordPress & MangaThemesia) ---

  function detectByCMS() {
    // A. Madara WordPress (utilisé par des centaines de sites manga/manhwa/LN)
    const madaraBody = document.querySelector('.reading-content, .text-left .reading-content');
    const madaraHeading = document.querySelector('#chapter-heading');
    const madaraSelect = document.querySelector('.single-chapter-select');
    if (madaraBody || madaraHeading || madaraSelect) {
      const selText = madaraSelect?.options?.[madaraSelect.selectedIndex]?.textContent || '';
      const headingText = cleanText(madaraHeading?.textContent || '');
      const chapter =
        extractChapterFromString(selText) ??
        extractChapterFromString(headingText) ??
        extractChapterFromString(document.title) ??
        extractVolumeFallback(selText) ??
        extractVolumeFallback(headingText) ??
        extractVolumeFallback(document.title) ??
        extractPrologueFallback(`${selText} ${headingText} ${document.title}`);
      if (chapter !== null) {
        const crumbLink =
          document.querySelector('.breadcrumb a[href*="/manga/"], .breadcrumb a[href*="/novel/"], .breadcrumb a[href*="/webtoon/"]') ||
          document.querySelector('.breadcrumb li:nth-last-child(2) a');
        const title =
          cleanText(crumbLink?.textContent || '') ||
          extractTitleFromString(headingText) ||
          extractTitleFromString(document.title);
        if (title.length >= 2) {
          const type = inferMediaType(`${headingText} ${document.title}`, window.location.hostname);
          return {
            title,
            chapter,
            type: type === 'other' ? 'manga' : type,
            coverUrl: type === 'ln' || type === 'book' ? extractPageCoverUrl() : null,
            source: 'cms:madara',
          };
        }
      }
    }

    // B. MangaThemesia (utilisé par Asura, Flame, Reaper, etc.)
    const themesiaReader = document.querySelector('#readerarea');
    if (themesiaReader) {
      const chSel = document.querySelector('#chapter');
      const selText = chSel?.options?.[chSel.selectedIndex]?.textContent || '';
      const entryTitle = cleanText(document.querySelector('h1.entry-title')?.textContent || '');
      const chapter =
        extractChapterFromString(selText) ??
        extractChapterFromString(entryTitle) ??
        extractChapterFromString(document.title) ??
        extractVolumeFallback(selText) ??
        extractVolumeFallback(entryTitle) ??
        extractVolumeFallback(document.title) ??
        extractPrologueFallback(`${selText} ${entryTitle}`);
      if (chapter !== null) {
        const seriesLink = document.querySelector('.allc a');
        const title =
          cleanText(seriesLink?.textContent || '') ||
          extractTitleFromString(entryTitle) ||
          extractTitleFromString(document.title);
        if (title.length >= 2) {
          const type = inferMediaType(`${entryTitle} ${document.title}`, window.location.hostname);
          return {
            title,
            chapter,
            type: type === 'other' ? 'manga' : type,
            coverUrl: type === 'ln' || type === 'book' ? extractPageCoverUrl() : null,
            source: 'cms:themesia',
          };
        }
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
      const chapter = extractChapterFromString(raw, false) ?? extractVolumeFallback(raw);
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
    let selectedOptionText = '';
    const selects = document.querySelectorAll('select');
    for (const select of selects) {
      const activeOption = select.options?.[select.selectedIndex]?.textContent;
      if (!selectedOptionText && activeOption) selectedOptionText = activeOption;
      const chap = extractChapterFromString(activeOption);
      if (chap !== null) {
        selectedChapter = chap;
        break;
      }
    }

    const chapter =
      selectedChapter ??
      extractChapterFromString(h1Text) ??
      extractChapterFromString(breadcrumbText) ??
      extractVolumeFallback(selectedOptionText) ??
      extractVolumeFallback(h1Text) ??
      extractVolumeFallback(breadcrumbText);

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

    const rawHash = window.location.hash || '';
    const hasHashChapter = /(?:chapter|chapitre|cap[íi]tulo|kapitel|capitolo|ch|episode|ep)[-_.:#=\s]*\d/i.test(rawHash);
    const rawCombinedUrl = `${decodedPath}${hasHashChapter ? ' ' + rawHash : ''}`.replace(/[/#]+/g, ' ');
    const readable = rawCombinedUrl.replace(/[_-]+/g, ' ');
    const chapter =
      extractChapterFromString(rawCombinedUrl) ??
      extractChapterFromString(readable) ??
      extractVolumeFallback(readable);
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

  function normalizeRestartMatchText(s) {
    return String(s || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\s]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function extractFirstChapterLinkFromPage(detectedTitle = '') {
    // A. Menu déroulant natif (<select>)
    const selects = document.querySelectorAll('select');
    for (const select of selects) {
      const options = Array.from(select.options || []);
      const chOptions = [];
      const numericIdOptions = [];
      let numericLabelCount = 0;
      const selectedOpt = select.options?.[select.selectedIndex] || null;
      const selectedVal = String(selectedOpt?.value || '').trim();

      for (const opt of options) {
        const label = cleanText(opt.textContent || '');
        if (!label || /\bpage\s*\d+/i.test(label)) continue;

        let ch = extractChapterFromString(label) ?? extractVolumeFallback(label);
        if (ch === null) {
          const numMatch = label.match(/^0*(\d+(?:[.,]\d{1,2})?)(?:\s*[-:|]|$)/);
          if (numMatch) {
            ch = parseChapterNumber(numMatch[1]);
            if (ch !== null) numericLabelCount++;
          }
        }
        if (ch === null) continue;

        const candidates = [
          opt.dataset?.url,
          opt.dataset?.href,
          opt.getAttribute('data-link'),
          opt.getAttribute('data-redirect'),
          opt.value,
        ].map((v) => String(v || '').trim()).filter(Boolean);

        const rawUrl = candidates.find(
          (v) =>
            !/^\d+$/.test(v) &&
            (/^https?:\/\//i.test(v) ||
              v.startsWith('//') ||
              v.includes('/') ||
              /\.html?(?:[?#]|$)/i.test(v) ||
              v.includes('-'))
        );
        if (rawUrl) {
          chOptions.push({ ch, rawUrl });
        }

        const optVal = String(opt.value || '').trim();
        if (/^\d{4,}$/.test(optVal)) {
          numericIdOptions.push({ ch, id: optVal });
        }
      }

      const minRequired = numericLabelCount > 0 ? 4 : 3;
      if (chOptions.length >= minRequired) {
        const best =
          chOptions.find((o) => o.ch === 1) ||
          chOptions.find((o) => o.ch === 0) ||
          chOptions
            .filter((o) => o.ch > 0 && o.ch <= 1)
            .sort((a, b) => a.ch - b.ch)[0];
        if (best) {
          try {
            const resolved = new URL(best.rawUrl, window.location.href);
            if (resolved.origin === window.location.origin) {
              return { firstChapter: best.ch, firstUrl: resolved.href };
            }
          } catch {
            // URL invalide
          }
        }
      }

      // A2. Reconstruction vérifiée par ID interne (ex. scan-manga.com : <option value="584300">)
      if (
        numericIdOptions.length >= 3 &&
        /^\d{4,}$/.test(selectedVal) &&
        window.location.pathname.includes(`_${selectedVal}`)
      ) {
        const ch1 =
          numericIdOptions.find((o) => o.ch === 1 && o.id !== selectedVal) ||
          numericIdOptions.find((o) => o.ch === 0 && o.id !== selectedVal);
        const curCh = extractChapterFromString(window.location.pathname);
        if (ch1 && curCh !== null && curCh > 1) {
          let nextPath = window.location.pathname.replace(`_${selectedVal}`, `_${ch1.id}`);
          const escapedCur = String(curCh).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const chSegRe = new RegExp(`((?:chapitre|chapter|ch)[-_]?)0*${escapedCur}\\b`, 'i');
          if (chSegRe.test(nextPath)) {
            nextPath = nextPath.replace(chSegRe, '$11');
          }
          try {
            const resolved = new URL(nextPath, window.location.origin);
            if (resolved.origin === window.location.origin && resolved.href !== window.location.href) {
              return { firstChapter: 1, firstUrl: resolved.href };
            }
          } catch {
            // URL invalide
          }
        }
      }
    }

    // B. Liens directs vers le chapitre 1 dans la page (menus custom, listes de chapitres)
    const targetNorm = normalizeRestartMatchText(detectedTitle);
    const targetWords = targetNorm.split(' ').filter((w) => w.length >= 2);
    if (!targetWords.length) return null;

    const ch1Re =
      /(?:chapter|chapitre|cap[íi]tulo|kapitel|capitolo|ch|episode|ep)[-_/.]?0*1(?:[-_](?:fr|vf|en|eng|vostfr|raw)|[/_.]|$)/i;
    const links = document.querySelectorAll('a[href]');
    for (let i = 0; i < links.length && i < 500; i++) {
      const a = links[i];
      const rawHref = (a.getAttribute('href') || '').trim();
      if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('javascript:')) continue;
      let resolved;
      try {
        resolved = new URL(rawHref, window.location.href);
      } catch {
        continue;
      }
      if (resolved.origin !== window.location.origin) continue;
      const pathAndSearch = resolved.pathname + resolved.search;
      if (!ch1Re.test(pathAndSearch)) continue;
      const hay = normalizeRestartMatchText(`${resolved.pathname} ${a.textContent || ''}`);
      const matchedCount = targetWords.filter((w) => hay.includes(w)).length;
      const titleMatch = targetWords.length === 1 ? matchedCount === 1 : matchedCount >= 2;
      if (titleMatch) {
        return { firstChapter: 1, firstUrl: resolved.href };
      }
    }
    return null;
  }

  function extractSeriesUrlFromPage(detectedTitle) {
    const targetNorm = normalizeRestartMatchText(detectedTitle);
    const targetWords = targetNorm.split(' ').filter((w) => w.length >= 2);
    if (!targetWords.length) return null;

    const currentHref = window.location.href.split('#')[0].replace(/\/+$/, '');
    const EXCLUDED_SERIES_PATH_RE =
      /(?:chapter|chapitre|lecture-en-ligne|\/ch[-_/]?\d+|episode[-_]?no=|\/search|\/recherche|\/genre|\/tag|\/auteur|\/author|\/compte|\/login|\/profil|\/comment|\/news|\/forum|\/top)/i;
    const links = document.querySelectorAll('a[href]');
    let fallbackMatch = null;
    for (let i = 0; i < links.length && i < 450; i++) {
      const a = links[i];
      const rawHref = (a.getAttribute('href') || '').trim();
      if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('javascript:')) continue;
      let resolved;
      try {
        resolved = new URL(rawHref, window.location.href);
      } catch {
        continue;
      }
      if (resolved.origin !== window.location.origin) continue;
      const cleanHref = resolved.href.split('#')[0].replace(/\/+$/, '');
      if (cleanHref === currentHref) continue;
      if (EXCLUDED_SERIES_PATH_RE.test(resolved.pathname + resolved.search)) {
        continue;
      }

      const pathNorm = normalizeRestartMatchText(resolved.pathname);
      const pathTokens = pathNorm.split(' ').filter(Boolean);
      const pathMatchedCount = targetWords.filter((w) => pathTokens.includes(w)).length;
      const pathMatchesTitle =
        targetWords.length === 1 ? pathMatchedCount === 1 : pathMatchedCount >= 2;

      const labelCandidates = [
        a.textContent,
        a.getAttribute('title'),
        a.getAttribute('aria-label'),
      ]
        .map(normalizeRestartMatchText)
        .filter((s) => s.length >= 2);

      const labelMatchesTitle = labelCandidates.some((textNorm) => {
        if (textNorm === targetNorm) return true;
        const matchedCount = targetWords.filter((w) => textNorm.includes(w)).length;
        return targetWords.length === 1
          ? textNorm.split(' ').includes(targetWords[0])
          : matchedCount >= 2;
      });

      if (pathMatchesTitle) {
        return resolved.href;
      }
      if (labelMatchesTitle && !fallbackMatch) {
        fallbackMatch = resolved.href;
      }
    }
    return fallbackMatch;
  }

  let ignoredDomains = [];

  function isCurrentHostIgnored() {
    if (!ignoredDomains.length) return false;
    const host = window.location.hostname.toLowerCase().replace(/^www\./, '');
    return ignoredDomains.some((d) => host === d || host.endsWith(`.${d}`));
  }

  function applyIgnoredDomains(settings) {
    const raw = Array.isArray(settings?.ignoredDomains) ? settings.ignoredDomains : [];
    ignoredDomains = raw
      .map((d) => String(d || '').trim().toLowerCase().replace(/^www\./, ''))
      .filter(Boolean);
  }

  function runDetection() {
    if (isCurrentHostIgnored()) return null;
    if (globalThis.__KUVIO_VIDEO_ACTIVE__ === window.location.href) return null;
    const host = window.location.hostname.toLowerCase();
    if (IGNORED_NON_READER_HOSTS.test(host)) {
      return null;
    }

    const path = window.location.pathname;
    const isExplicitReadingPath = /\/(scan|scans|manga|manhwa|manhua|webtoon|novel|novels|chapters?|chapitres?|fiction|story|book|books|comic|comics|read|lecture)\b/i.test(path);
    const isKnownReaderHost = NOVEL_HOST_RE.test(host) || BOOK_HOST_RE.test(host);

    if (!isExplicitReadingPath && !isKnownReaderHost) {
      if (
        hasMainVideoPlayerOnPage() ||
        /\/watch(?:\/|$)/i.test(path) ||
        /(?:^|\.|-)anime/i.test(host) ||
        (/^\s*(?:watch|regarder)\s+/i.test(document.title || '') && /\b(?:episode|épisode|ep\.?)\s*\d+/i.test(document.title || '')) ||
        /(anime-sama\.|voiranime\.|hianime\.|aniwatch\.|crunchyroll\.|miruro\.|reanime\.|netflix\.|disneyplus\.|primevideo\.|animationdigitalnetwork\.|hidive\.|max\.com|hbomax\.|tv\.apple\.com|paramountplus\.|canalplus\.|arte\.tv|france\.tv|stremio\.|plex\.tv|viki\.com|m6\.fr|6play\.fr|tf1\.fr|hulu\.com|peacocktv\.com|tubitv\.com|pluto\.tv|bilibili\.tv|wcostream\.|wcofun\.|wco\.tv|kickassanime\.|allanime\.|molotov\.tv|animepahe\.|franime\.|kaido\.|anikai\.|movix\.|coflix\.|1waves\.|hydrahd\.|cineby\.|vidbinge\.|braflix\.|french-stream\.|vostfree\.|amazon\.[^/]+\/(?:gp\/video|dp)\/|\/vostfr(?:\/|$)|\/serie(?:s)?\/|\/tv\/|\/saison[-_]?\d+|\/season[-_]?\d+|\/episode[-_]?\d+|\bS\d{1,2}E\d{1,4}\b)/i.test(
          window.location.href
        )
      ) {
        return null;
      }
    }

    const siteResult = detectBySiteRule();
    if (siteResult?.ignored) return null;

    let result = siteResult;
    if (!result && !NON_CHAPTER_PATH_RE.test(path) && hasReadingPageSignals()) {
      result = detectByCMS() || detectByMetadata() || detectByDOM() || detectByUrl();
    }

    if (!result) return null;

    const firstLink = extractFirstChapterLinkFromPage(result.title);
    const seriesUrl = extractSeriesUrlFromPage(result.title);

    return Object.freeze({
      ...result,
      ...(firstLink ? { firstChapter: firstLink.firstChapter, firstUrl: firstLink.firstUrl } : {}),
      ...(seriesUrl ? { seriesUrl } : {}),
      url: window.location.href,
      detectedAt: Date.now(),
    });
  }

  // --- 7. Exécution initiale + écoute des changements SPA ---

  let lastDetectedKey = '';
  let badgeWasActive = false;
  let retryTimer = null;

  function clearRetryTimer() {
    if (retryTimer !== null) {
      clearTimeout(retryTimer);
      retryTimer = null;
    }
  }

  function notifyTrackingBadge(active, title = '', detection = null) {
    if (!active && !badgeWasActive) return;
    badgeWasActive = Boolean(active);
    try {
      chrome.runtime.sendMessage(
        {
          action: 'TRACKING_STATUS_PING',
          active: Boolean(active),
          title,
          ...(detection?.firstChapter ? { firstChapter: detection.firstChapter } : {}),
          ...(detection?.firstUrl ? { firstUrl: detection.firstUrl } : {}),
          ...(detection?.seriesUrl ? { seriesUrl: detection.seriesUrl } : {}),
        },
        () => void chrome.runtime.lastError
      );
    } catch {
      // Silencieux si le contexte d'extension est rechargé
    }
  }

  function checkPage(isRetry = false) {
    const detection = runDetection();
    if (!detection) {
      globalThis.__MANGA_TRACKER__?.cleanupActiveTracker?.();
      lastDetectedKey = '';
      notifyTrackingBadge(false);
      if (!isRetry && !isCurrentHostIgnored()) {
        clearRetryTimer();
        retryTimer = setTimeout(() => {
          retryTimer = null;
          checkPage(true);
        }, 2600);
      }
      return;
    }

    clearRetryTimer();
    notifyTrackingBadge(true, detection.title, detection);

    const key = `${detection.title}|${detection.chapter}|${detection.url}`;
    if (key === lastDetectedKey) return;
    lastDetectedKey = key;

    globalThis.__MANGA_TRACKER__?.trackDetection?.(detection);
  }

  let lastUrl = window.location.href;
  function onPossibleUrlChange() {
    if (window.location.href === lastUrl) return;
    lastUrl = window.location.href;
    clearRetryTimer();
    setTimeout(() => checkPage(false), 1000);
  }

  try {
    chrome.storage?.local
      ?.get('settings_v1')
      .then((res) => {
        applyIgnoredDomains(res?.settings_v1);
        setTimeout(() => checkPage(false), 1000);
      })
      .catch(() => {
        setTimeout(() => checkPage(false), 1000);
      });

    chrome.storage?.onChanged?.addListener((changes, area) => {
      if (area !== 'local' || !changes.settings_v1?.newValue) return;
      const prev = JSON.stringify(ignoredDomains);
      applyIgnoredDomains(changes.settings_v1.newValue);
      if (JSON.stringify(ignoredDomains) !== prev) {
        clearRetryTimer();
        checkPage(false);
      }
    });
  } catch {
    setTimeout(() => checkPage(false), 1000);
  }

  window.addEventListener('popstate', onPossibleUrlChange);
  window.addEventListener('hashchange', onPossibleUrlChange);

  try {
    chrome.runtime?.onMessage?.addListener((msg, sender, sendResponse) => {
      if (sender?.id && sender.id !== chrome.runtime.id) return false;
      if (msg?.action !== 'GET_RESTART_LINKS') return false;
      const t = msg.title || runDetection()?.title || '';
      const firstLink = extractFirstChapterLinkFromPage(t);
      const seriesUrl = extractSeriesUrlFromPage(t);
      sendResponse({
        ok: true,
        firstChapter: firstLink?.firstChapter || null,
        firstUrl: firstLink?.firstUrl || null,
        seriesUrl: seriesUrl || null,
      });
      return false;
    });
  } catch {
    // Silencieux si contexte invalidé
  }

  let spaRedetectTimer = null;
  let lastObservedDocTitle = document.title;
  function scheduleSpaRedetect() {
    if (spaRedetectTimer) clearTimeout(spaRedetectTimer);
    spaRedetectTimer = setTimeout(() => {
      spaRedetectTimer = null;
      checkPage(false);
    }, 800);
  }

  document.addEventListener(
    'change',
    (e) => {
      if (e.target?.tagName === 'SELECT') scheduleSpaRedetect();
    },
    true
  );

  const titleElForObs = document.querySelector('title');
  if (titleElForObs) {
    new MutationObserver(() => {
      if (document.title !== lastObservedDocTitle) {
        lastObservedDocTitle = document.title;
        scheduleSpaRedetect();
      }
    }).observe(titleElForObs, { childList: true, characterData: true, subtree: true });
  }

  let lastScrollUrlCheck = 0;
  document.addEventListener(
    'scroll',
    () => {
      const now = Date.now();
      if (now - lastScrollUrlCheck < 900) return;
      lastScrollUrlCheck = now;
      if (window.location.href !== lastUrl) onPossibleUrlChange();
    },
    { passive: true, capture: true }
  );

  const observer = new MutationObserver(onPossibleUrlChange);

  if (document.body) {
    observer.observe(document.body, { childList: true, subtree: true });
  }
})();