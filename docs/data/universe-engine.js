// Kuvio Daily: Universe Character Engine (Mode: Personnage du Jour)
// Each day picks a curated Anime or Manga/Manhwa universe (or one from the player's own AniList!)
// and fetches its top 25 characters with live metadata (Role, Gender, Age, Popularity, Redacted Bio, HD Portrait).

import { redactSynopsis } from './pool-engine.js?v=22';
import { lookupCuratedHairColor } from './char-traits.js?v=22';

export const UNIVERSES_CATALOG = {
  anime: [
    { id: 'u_naruto', anilistId: 20, title: 'Naruto', type: 'ANIME' },
    { id: 'u_aot', anilistId: 16498, title: 'Attack on Titan', type: 'ANIME' },
    { id: 'u_onepiece', anilistId: 21, title: 'One Piece', type: 'ANIME' },
    { id: 'u_hxh', anilistId: 11061, title: 'Hunter x Hunter', type: 'ANIME' },
    { id: 'u_jjk', anilistId: 113415, title: 'Jujutsu Kaisen', type: 'ANIME' },
    { id: 'u_kny', anilistId: 101922, title: 'Demon Slayer', type: 'ANIME' },
    { id: 'u_fmab', anilistId: 5114, title: 'Fullmetal Alchemist: Brotherhood', type: 'ANIME' },
    { id: 'u_bleach', anilistId: 269, title: 'Bleach', type: 'ANIME' },
    { id: 'u_csm', anilistId: 127230, title: 'Chainsaw Man', type: 'ANIME' },
    { id: 'u_vinland', anilistId: 101348, title: 'Vinland Saga', type: 'ANIME' },
    { id: 'u_deathnote', anilistId: 1535, title: 'Death Note', type: 'ANIME' },
    { id: 'u_mha', anilistId: 21459, title: 'My Hero Academia', type: 'ANIME' },
    { id: 'u_sl', anilistId: 151807, title: 'Solo Leveling', type: 'ANIME' },
    { id: 'u_frieren', anilistId: 154587, title: 'Frieren: Beyond Journey\'s End', type: 'ANIME' },
    { id: 'u_sxf', anilistId: 140960, title: 'Spy x Family', type: 'ANIME' },
    { id: 'u_cg', anilistId: 1575, title: 'Code Geass', type: 'ANIME' },
    { id: 'u_haikyuu', anilistId: 20464, title: 'Haikyuu!!', type: 'ANIME' },
    { id: 'u_dbz', anilistId: 813, title: 'Dragon Ball Z', type: 'ANIME' },
    { id: 'u_jojo', anilistId: 14719, title: 'JoJo\'s Bizarre Adventure', type: 'ANIME' },
    { id: 'u_monster', anilistId: 19, title: 'Monster', type: 'ANIME' },
    { id: 'u_rezero', anilistId: 21355, title: 'Re:ZERO', type: 'ANIME' },
    { id: 'u_sg', anilistId: 9253, title: 'Steins;Gate', type: 'ANIME' },
    { id: 'u_opm', anilistId: 21087, title: 'One-Punch Man', type: 'ANIME' },
    { id: 'u_mob', anilistId: 21507, title: 'Mob Psycho 100', type: 'ANIME' },
    { id: 'u_bluelock', anilistId: 137822, title: 'Blue Lock', type: 'ANIME' },
    { id: 'u_blackclover', anilistId: 97940, title: 'Black Clover', type: 'ANIME' },
    { id: 'u_oshinoko', anilistId: 150672, title: 'Oshi no Ko', type: 'ANIME' },
    { id: 'u_kaguya', anilistId: 101921, title: 'Kaguya-sama: Love Is War', type: 'ANIME' },
    { id: 'u_bsd', anilistId: 21311, title: 'Bungo Stray Dogs', type: 'ANIME' },
    { id: 'u_mushoku', anilistId: 108465, title: 'Mushoku Tensei', type: 'ANIME' },
    { id: 'u_eva', anilistId: 30, title: 'Neon Genesis Evangelion', type: 'ANIME' },
    { id: 'u_gintama', anilistId: 918, title: 'Gintama', type: 'ANIME' },
    { id: 'u_drstone', anilistId: 105333, title: 'Dr. Stone', type: 'ANIME' },
    { id: 'u_apothecary', anilistId: 161645, title: 'The Apothecary Diaries', type: 'ANIME' }
  ],
  manga: [
    { id: 'um_berserk', anilistId: 30002, title: 'Berserk', type: 'MANGA' },
    { id: 'um_vagabond', anilistId: 30656, title: 'Vagabond', type: 'MANGA' },
    { id: 'um_tog', anilistId: 85143, title: 'Tower of God', type: 'MANGA' },
    { id: 'um_orv', anilistId: 119257, title: 'Omniscient Reader\'s Viewpoint', type: 'MANGA' },
    { id: 'um_kingdom', anilistId: 46765, title: 'Kingdom', type: 'MANGA' },
    { id: 'um_tg', anilistId: 63327, title: 'Tokyo Ghoul', type: 'MANGA' },
    { id: 'um_slamdunk', anilistId: 30051, title: 'Slam Dunk', type: 'MANGA' },
    { id: 'um_20cb', anilistId: 30003, title: '20th Century Boys', type: 'MANGA' },
    { id: 'um_houseki', anilistId: 74489, title: 'Land of the Lustrous', type: 'MANGA' },
    { id: 'um_dorohedoro', anilistId: 31133, title: 'Dorohedoro', type: 'MANGA' },
    { id: 'um_sakamoto', anilistId: 125828, title: 'Sakamoto Days', type: 'MANGA' },
    { id: 'um_eleceed', anilistId: 106929, title: 'Eleceed', type: 'MANGA' },
    { id: 'um_kubera', anilistId: 72579, title: 'Kubera', type: 'MANGA' },
    { id: 'um_tbate', anilistId: 109457, title: 'The Beginning After the End', type: 'MANGA' },
    { id: 'um_lookism', anilistId: 87423, title: 'Lookism', type: 'MANGA' },
    { id: 'um_boxer', anilistId: 118508, title: 'The Boxer', type: 'MANGA' }
  ]
};

const CACHE_PREFIX = 'kuvio_universe_chars_v3_';
const memoryCache = new Map();

function parseNumericAge(ageStr) {
  if (!ageStr) return null;
  const m = String(ageStr).match(/\d+/);
  if (!m) return null;
  const n = Number(m[0]);
  return n > 0 && n < 10000 ? n : null;
}

function parseHeightCm(raw) {
  if (!raw) return null;
  const clean = String(raw).replace(/[~*_]/g, '');
  // Explicit cm (e.g. "Height: 175 cm", "180cm")
  const cmMatch = clean.match(/height\s*:[^\n]{0,28}?(\d{2,3})\s*cm/i) || clean.match(/\b(\d{3})\s*cm\b/i);
  if (cmMatch) {
    const v = Number(cmMatch[1]);
    if (v >= 50 && v <= 400) return v;
  }
  // Meters (e.g. "Height: 1.75 m")
  const mMatch = clean.match(/height\s*:[^\n]{0,20}?(\d\.\d{2})\s*m\b/i);
  if (mMatch) {
    const v = Math.round(Number(mMatch[1]) * 100);
    if (v >= 50 && v <= 400) return v;
  }
  // Feet/inches (e.g. "5'9\"")
  const ftMatch = clean.match(/height\s*:[^\n]{0,20}?(\d)'\s*(\d{1,2})/i);
  if (ftMatch) {
    const v = Math.round(Number(ftMatch[1]) * 30.48 + Number(ftMatch[2]) * 2.54);
    if (v >= 50 && v <= 400) return v;
  }
  return null;
}

const HAIR_MAP = [
  { key: 'black', rx: /\b(black|raven|jet[- ]black|ebony|dark[- ]black)\b/i },
  { key: 'blonde', rx: /\b(blond|blonde|golden|yellow|strawberry[- ]blond)\b/i },
  { key: 'brown', rx: /\b(brown|brunette|chestnut|auburn|hazel|dark[- ]brown|light[- ]brown)\b/i },
  { key: 'white', rx: /\b(white|silver|platinum|snow[- ]white|albino)\b/i },
  { key: 'red', rx: /\b(red|crimson|scarlet|maroon|ginger|burgundy)\b/i },
  { key: 'blue', rx: /\b(blue|navy|cyan|teal|aqua|turquoise|azure|indigo)\b/i },
  { key: 'green', rx: /\b(green|emerald|olive|mint|lime)\b/i },
  { key: 'pink', rx: /\b(pink|magenta|rose|peach)\b/i },
  { key: 'purple', rx: /\b(purple|violet|lavender|lilac)\b/i },
  { key: 'orange', rx: /\b(orange|amber|copper)\b/i },
  { key: 'grey', rx: /\b(grey|gray|ash)\b/i },
  { key: 'bald', rx: /\b(bald|shaved head)\b/i }
];

function parseHairColor(raw) {
  if (!raw) return null;
  const clean = String(raw).replace(/~!([\s\S]*?)!~/g, '').replace(/[*_]/g, '');
  // 1) Explicit header line: "Hair color: Blonde" or "Hair: Black"
  const hdr = clean.match(/hair(?:\s*color)?\s*:\s*([^\n.;,]{2,32})/i);
  if (hdr) {
    for (const h of HAIR_MAP) {
      if (h.rx.test(hdr[1])) return h.key;
    }
  }
  // 2) Prose phrase: "short spiky black hair", "long blonde hair", "silver-haired", "bald"
  const phrase = clean.match(/\b([a-z-]+(?:\s+[a-z-]+){0,2})\s+hair\b/gi) || [];
  for (const p of phrase) {
    for (const h of HAIR_MAP) {
      if (h.rx.test(p)) return h.key;
    }
  }
  const hyphen = clean.match(/\b([a-z]+)-haired\b/i);
  if (hyphen) {
    for (const h of HAIR_MAP) {
      if (h.rx.test(hyphen[1])) return h.key;
    }
  }
  if (/\b(?:is\s+bald|bald\s+(?:man|head|monk))\b/i.test(clean)) return 'bald';
  return null;
}

function cleanAniListBio(raw, charName, workTitle) {
  if (!raw) return '';
  // Strip AniList spoiler blocks ~!...!~ and markdown formatting completely!
  let text = String(raw)
    .replace(/~!([\s\S]*?)!~/g, '')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^(Height|Weight|Age|Birthday|Blood Type|Affiliation|Occupation|Rank|Status|Likes|Dislikes|Weapon|Alias|Aliases):.*$/gim, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!text) return '';
  return redactSynopsis(text, charName, [workTitle, ...charName.split(/\s+/)]);
}

export function getCachedUniverse(anilistId) {
  if (memoryCache.has(anilistId)) return memoryCache.get(anilistId);
  try {
    const raw = sessionStorage.getItem(CACHE_PREFIX + anilistId);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.characters?.length >= 4) {
        memoryCache.set(anilistId, parsed);
        return parsed;
      }
    }
  } catch {}
  return null;
}

export async function fetchUniverseCharacters(universe) {
  if (!universe?.anilistId) throw new Error('INVALID_UNIVERSE');
  const cached = getCachedUniverse(universe.anilistId);
  if (cached) return cached;

  const query = `
    query ($id: Int) {
      Media(id: $id) {
        id
        title { english romaji }
        coverImage { large medium color }
        characters(sort: [ROLE, FAVOURITES_DESC], perPage: 25) {
          edges {
            role
            node {
              id
              name { full alternative }
              image { large medium }
              gender
              age
              bloodType
              dateOfBirth { month day }
              favourites
              media(perPage: 50) { nodes { id } }
              description(asHtml: false)
            }
          }
        }
      }
    }
  `;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 10000);
  let res;
  try {
    res = await fetch('https://graphql.anilist.co', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ query, variables: { id: universe.anilistId } }),
      signal: ctrl.signal
    });
  } finally {
    clearTimeout(timer);
  }
  if (!res.ok) throw new Error('API_ERROR');
  const json = await res.json();
  const media = json?.data?.Media;
  if (!media) throw new Error('NOT_FOUND');

  const workTitle = media.title?.english || media.title?.romaji || universe.title;
  const edges = media.characters?.edges || [];
  const seen = new Set();
  const rawChars = [];

  for (const edge of edges) {
    const n = edge.node;
    if (!n?.name?.full || seen.has(n.id)) continue;
    seen.add(n.id);
    rawChars.push({
      id: `uc_${media.id}_${n.id}`,
      charId: n.id,
      name: n.name.full,
      aliases: (n.name.alternative || []).filter(Boolean).slice(0, 4),
      work: workTitle,
      role: edge.role === 'MAIN' ? 'MAIN' : 'SUPPORTING',
      gender: n.gender || 'Unknown',
      age: parseNumericAge(n.age),
      ageRaw: n.age || '?',
      hairColor: lookupCuratedHairColor(n.name.full, n.name.alternative, workTitle) || parseHairColor(n.description),
      heightCm: parseHeightCm(n.description),
      appearances: Math.max(1, (n.media?.nodes || []).length),
      birthMonth: n.dateOfBirth?.month || null,
      bloodType: n.bloodType || '?',
      favourites: Number(n.favourites) || 0,
      imageUrl: n.image?.large || n.image?.medium || '',
      color: media.coverImage?.color || '#1e293b',
      redactedBio: cleanAniListBio(n.description, n.name.full, workTitle)
    });
  }

  // Sort by favourites to compute exact popularity rank inside this universe (#1..#25)
  const byPop = [...rawChars].sort((a, b) => b.favourites - a.favourites);
  byPop.forEach((c, idx) => {
    c.rank = idx + 1;
  });

  const payload = {
    id: universe.id || `u_${media.id}`,
    anilistId: media.id,
    title: workTitle,
    coverUrl: media.coverImage?.large || media.coverImage?.medium || '',
    characters: byPop
  };

  memoryCache.set(media.id, payload);
  try {
    sessionStorage.setItem(CACHE_PREFIX + media.id, JSON.stringify(payload));
  } catch {}
  return payload;
}
