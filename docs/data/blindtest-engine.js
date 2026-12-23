// Kuvio Daily - Blind Test Openings, Endings & OST Engine
// 105+ curated official anime themes (1980s - 2026) resolved via iTunes Search API
// (CORS-enabled, 30s HD AAC .m4a previews, works natively on Chrome, Firefox, Edge & iOS Safari).

const PREVIEW_CACHE_KEY = 'kuvio_bt_previews_v1';
const BT_COVERS_CACHE_KEY = 'kuvio_bt_covers_v1';
const MASTER_ANIME_POOL_KEY = 'kuvio_master_pool_v3_anime';
const memCache = new Map();
const btCoverCache = new Map();
const coverUpdateListeners = new Set();
let coverHydrationPromise = null;

try {
  const saved = JSON.parse(sessionStorage.getItem(PREVIEW_CACHE_KEY) || '{}');
  Object.entries(saved).forEach(([k, v]) => memCache.set(k, v));
} catch {}

// Pre-seed covers from persistent Blind Test cache
try {
  const savedCovers = JSON.parse(localStorage.getItem(BT_COVERS_CACHE_KEY) || '{}');
  Object.entries(savedCovers).forEach(([k, v]) => {
    const clean = safeHttpUrl(v);
    if (clean) btCoverCache.set(Number(k), clean);
  });
} catch {}

// Also pre-seed instantly from the shared 750+ anime master pool cache if present
try {
  const poolRaw = JSON.parse(localStorage.getItem(MASTER_ANIME_POOL_KEY) || 'null');
  const poolItems = Array.isArray(poolRaw?.items) ? poolRaw.items : [];
  poolItems.forEach((it) => {
    const id = Number(it?.anilistId);
    const clean = safeHttpUrl(it?.coverUrl || '');
    if (id > 0 && clean && !btCoverCache.has(id)) {
      btCoverCache.set(id, clean);
    }
  });
} catch {}

function persistCovers() {
  try {
    const obj = {};
    for (const [k, v] of btCoverCache.entries()) {
      obj[String(k)] = v;
    }
    localStorage.setItem(BT_COVERS_CACHE_KEY, JSON.stringify(obj));
  } catch {}
}

function notifyCoverListeners() {
  coverUpdateListeners.forEach((fn) => {
    try { fn(); } catch {}
  });
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

export function getBlindTestCover(anilistId) {
  return btCoverCache.get(Number(anilistId)) || '';
}

export function hydrateBlindTestCovers(onUpdate) {
  if (typeof onUpdate === 'function') coverUpdateListeners.add(onUpdate);
  const missingIds = [
    ...new Set(
      BLINDTEST_ANIME_CHOICES
        .map((c) => Number(c.anilistId))
        .filter((id) => id > 0 && !btCoverCache.has(id))
    )
  ];
  if (!missingIds.length) {
    if (typeof onUpdate === 'function') onUpdate();
    return Promise.resolve();
  }
  if (coverHydrationPromise) return coverHydrationPromise;

  const chunks = [];
  for (let i = 0; i < missingIds.length; i += 50) {
    chunks.push(missingIds.slice(i, i + 50));
  }

  const query = `query ($ids: [Int]) { Page(perPage: 50) { media(id_in: $ids, type: ANIME) { id coverImage { medium large } } } }`;

  const fetchChunk = async (ids, isRetry = false) => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    try {
      const res = await fetch('https://graphql.anilist.co', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ query, variables: { ids } }),
        signal: ctrl.signal
      });
      if (res.status === 429 && !isRetry) {
        clearTimeout(timer);
        await sleep(1200);
        return fetchChunk(ids, true);
      }
      if (!res.ok) return false;
      const json = await res.json();
      const media = json?.data?.Page?.media || [];
      let added = 0;
      media.forEach((m) => {
        const url = safeHttpUrl(m?.coverImage?.medium || m?.coverImage?.large || '');
        if (m?.id && url) {
          btCoverCache.set(Number(m.id), url);
          added++;
        }
      });
      return added > 0;
    } catch {
      return false;
    } finally {
      clearTimeout(timer);
    }
  };

  coverHydrationPromise = (async () => {
    for (let i = 0; i < chunks.length; i++) {
      const updated = await fetchChunk(chunks[i]);
      if (updated) {
        persistCovers();
        notifyCoverListeners();
      }
      if (i < chunks.length - 1) await sleep(200);
    }
    coverHydrationPromise = null;
    notifyCoverListeners();
  })();

  return coverHydrationPromise;
}

function persistPreview(id, data) {
  memCache.set(id, data);
  try {
    const obj = {};
    let count = 0;
    for (const [k, v] of memCache.entries()) {
      obj[k] = v;
      if (++count >= 240) break;
    }
    sessionStorage.setItem(PREVIEW_CACHE_KEY, JSON.stringify(obj));
  } catch {}
}

function norm(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export const BLINDTEST_CATALOG = [
  // 2020 - 2026 Modern Icons
  { id: 'bt_dandadan_op1', anime: 'Dandadan', aliases: ['dan da dan'], anilistId: 171018, kind: 'OP', label: 'OP 1', song: 'Otonoke', artist: 'Creepy Nuts', year: 2024, color: '#dc2626', q: 'Otonoke Creepy Nuts' },
  { id: 'bt_frieren_op1', anime: "Frieren: Beyond Journey's End", aliases: ['frieren', 'sousou no frieren'], anilistId: 154587, kind: 'OP', label: 'OP 1', song: 'Yuusha', artist: 'YOASOBI', year: 2023, color: '#4338ca', q: 'Yuusha YOASOBI' },
  { id: 'bt_frieren_op2', anime: "Frieren: Beyond Journey's End", aliases: ['frieren', 'sousou no frieren'], anilistId: 154587, kind: 'OP', label: 'OP 2', song: 'Haru', artist: 'Yorushika', year: 2024, color: '#3730a3', q: 'Haru Yorushika' },
  { id: 'bt_frieren_ed1', anime: "Frieren: Beyond Journey's End", aliases: ['frieren', 'sousou no frieren'], anilistId: 154587, kind: 'ED', label: 'ED 1', song: 'Anytime Anywhere', artist: 'milet', year: 2023, color: '#312e81', q: 'Anytime Anywhere milet' },
  { id: 'bt_oshinoko_op1', anime: 'Oshi no Ko', aliases: ['onk'], anilistId: 150672, kind: 'OP', label: 'OP 1', song: 'Idol', artist: 'YOASOBI', year: 2023, color: '#be185d', q: 'Idol YOASOBI' },
  { id: 'bt_oshinoko_ed1', anime: 'Oshi no Ko', aliases: ['onk'], anilistId: 150672, kind: 'ED', label: 'ED 1', song: 'Mephisto', artist: 'Queen Bee', year: 2023, color: '#9d174d', q: 'Mephisto Queen Bee' },
  { id: 'bt_oshinoko_op2', anime: 'Oshi no Ko', aliases: ['onk'], anilistId: 166531, kind: 'OP', label: 'OP 2', song: 'Fatal', artist: 'GEMN', year: 2024, color: '#831843', q: 'Fatal GEMN' },
  { id: 'bt_csm_op1', anime: 'Chainsaw Man', aliases: ['csm'], anilistId: 127230, kind: 'OP', label: 'OP 1', song: 'KICK BACK', artist: 'Kenshi Yonezu', year: 2022, color: '#b91c1c', q: 'KICK BACK Kenshi Yonezu' },
  { id: 'bt_jjk_op1', anime: 'Jujutsu Kaisen', aliases: ['jjk'], anilistId: 113415, kind: 'OP', label: 'OP 1', song: 'Kaikai Kitan', artist: 'Eve', year: 2020, color: '#312e81', q: 'Kaikai Kitan Eve' },
  { id: 'bt_jjk_ed1', anime: 'Jujutsu Kaisen', aliases: ['jjk'], anilistId: 113415, kind: 'ED', label: 'ED 1', song: 'LOST IN PARADISE', artist: 'ALI', year: 2020, color: '#4338ca', q: 'LOST IN PARADISE ALI AKLO' },
  { id: 'bt_jjk_op3', anime: 'Jujutsu Kaisen', aliases: ['jjk'], anilistId: 145064, kind: 'OP', label: 'OP 3', song: 'Ao no Sumika', artist: 'Tatsuya Kitani', year: 2023, color: '#0284c7', q: 'Ao no Sumika Tatsuya Kitani' },
  { id: 'bt_jjk_op4', anime: 'Jujutsu Kaisen', aliases: ['jjk'], anilistId: 145064, kind: 'OP', label: 'OP 4', song: 'SPECIALZ', artist: 'King Gnu', year: 2023, color: '#991b1b', q: 'SPECIALZ King Gnu' },
  { id: 'bt_sl_op1', anime: 'Solo Leveling', aliases: ['sl'], anilistId: 151807, kind: 'OP', label: 'OP 1', song: 'LEveL', artist: 'SawanoHiroyuki[nZk]', year: 2024, color: '#1e3a8a', q: 'LEveL SawanoHiroyuki TOMORROW X TOGETHER' },
  { id: 'bt_sl_op2', anime: 'Solo Leveling', aliases: ['sl'], anilistId: 176496, kind: 'OP', label: 'OP 2', song: 'ReawakeR', artist: 'LiSA', year: 2025, color: '#1d4ed8', q: 'ReawakeR LiSA Felix' },
  { id: 'bt_mashle_op2', anime: 'Mashle: Magic and Muscles', aliases: ['mashle'], anilistId: 166610, kind: 'OP', label: 'OP 2', song: 'Bling-Bang-Bang-Born', artist: 'Creepy Nuts', year: 2024, color: '#a16207', q: 'Bling-Bang-Bang-Born Creepy Nuts' },
  { id: 'bt_apothecary_op1', anime: 'The Apothecary Diaries', aliases: ['kusuriya', 'maomao'], anilistId: 161645, kind: 'OP', label: 'OP 1', song: 'Hana ni Natte', artist: 'Ryokuoushoku Shakai', year: 2023, color: '#047857', q: 'Hana ni Natte Ryokuoushoku Shakai' },
  { id: 'bt_apothecary_op2', anime: 'The Apothecary Diaries', aliases: ['kusuriya', 'maomao'], anilistId: 161645, kind: 'OP', label: 'OP 2', song: 'Ambivalent', artist: 'Uru', year: 2024, color: '#065f46', q: 'Ambivalent Uru' },
  { id: 'bt_apothecary_op3', anime: 'The Apothecary Diaries', aliases: ['kusuriya', 'maomao'], anilistId: 176301, kind: 'OP', label: 'OP 3', song: 'Hyakkaryouran', artist: 'Lilas Ikuta', year: 2025, color: '#0f766e', q: 'Hyakkaryouran Lilas Ikuta' },
  { id: 'bt_orb_op1', anime: 'Orb: On the Movements of the Earth', aliases: ['orb', 'chi chikyuu'], anilistId: 151514, kind: 'OP', label: 'OP 1', song: 'Kaijuu', artist: 'Sakanaction', year: 2024, color: '#1e1b4b', q: 'Kaijuu Sakanaction' },
  { id: 'bt_kaiju8_op1', anime: 'Kaiju No. 8', aliases: ['kaiju 8'], anilistId: 153288, kind: 'OP', label: 'OP 1', song: 'Abyss', artist: 'YUNGBLUD', year: 2024, color: '#1e293b', q: 'Abyss YUNGBLUD' },
  { id: 'bt_kaiju8_ed1', anime: 'Kaiju No. 8', aliases: ['kaiju 8'], anilistId: 153288, kind: 'ED', label: 'ED 1', song: 'Nobody', artist: 'OneRepublic', year: 2024, color: '#0f172a', q: 'Nobody OneRepublic' },
  { id: 'bt_sxf_op1', anime: 'Spy x Family', aliases: ['sxf'], anilistId: 140960, kind: 'OP', label: 'OP 1', song: 'Mixed Nuts', artist: 'Official HIGE DANdism', year: 2022, color: '#0f766e', q: 'Mixed Nuts Official HIGE DANdism' },
  { id: 'bt_sxf_ed1', anime: 'Spy x Family', aliases: ['sxf'], anilistId: 140960, kind: 'ED', label: 'ED 1', song: 'Kigeki', artist: 'Gen Hoshino', year: 2022, color: '#115e59', q: 'Comedy Gen Hoshino' },
  { id: 'bt_sxf_op3', anime: 'Spy x Family', aliases: ['sxf'], anilistId: 158927, kind: 'OP', label: 'OP 3', song: 'Kura Kura', artist: 'Ado', year: 2023, color: '#134e4a', q: 'Kura Kura Ado' },
  { id: 'bt_edgerunners_op1', anime: 'Cyberpunk: Edgerunners', aliases: ['cyberpunk'], anilistId: 120377, kind: 'OP', label: 'OP 1', song: 'This Fffire', artist: 'Franz Ferdinand', year: 2022, color: '#ca8a04', q: 'This Fire Franz Ferdinand' },
  { id: 'bt_edgerunners_ost', anime: 'Cyberpunk: Edgerunners', aliases: ['cyberpunk'], anilistId: 120377, kind: 'OST', label: 'OST', song: 'I Really Want to Stay at Your House', artist: 'Rosa Walton', year: 2022, color: '#a16207', q: 'I Really Want to Stay at Your House Rosa Walton' },
  { id: 'bt_bocchi_op1', anime: 'Bocchi the Rock!', aliases: ['bocchi', 'btr'], anilistId: 130003, kind: 'OP', label: 'OP 1', song: 'Seishun Complex', artist: 'kessoku band', year: 2022, color: '#be185d', q: 'Seishun Complex kessoku band' },
  { id: 'bt_dungeonmeshi_op1', anime: 'Delicious in Dungeon', aliases: ['dungeon meshi'], anilistId: 153518, kind: 'OP', label: 'OP 1', song: 'Sleep Walking Orchestra', artist: 'BUMP OF CHICKEN', year: 2024, color: '#b45309', q: 'Sleep Walking Orchestra BUMP OF CHICKEN' },
  { id: 'bt_bluelock_op1', anime: 'Blue Lock', aliases: ['bluelock'], anilistId: 137822, kind: 'OP', label: 'OP 1', song: 'Chaos ga Kiwamaru', artist: 'UNISON SQUARE GARDEN', year: 2022, color: '#1d4ed8', q: 'Chaos ga Kiwamaru UNISON SQUARE GARDEN' },
  { id: 'bt_ousama_op2', anime: 'Ranking of Kings', aliases: ['ousama ranking'], anilistId: 113717, kind: 'OP', label: 'OP 2', song: 'Hadaka no Yuusha', artist: 'Vaundy', year: 2022, color: '#d97706', q: 'Hadaka no Yuusha Vaundy' },
  { id: 'bt_yofukashi_op1', anime: 'Call of the Night', aliases: ['yofukashi no uta'], anilistId: 141391, kind: 'OP', label: 'OP 1', song: 'Daten', artist: 'Creepy Nuts', year: 2022, color: '#4c1d95', q: 'Daten Creepy Nuts' },
  { id: 'bt_zom100_op1', anime: 'Zom 100', aliases: ['zom 100 bucket list'], anilistId: 159831, kind: 'OP', label: 'OP 1', song: 'Song of the Dead', artist: 'KANA-BOON', year: 2023, color: '#16a34a', q: 'Song of the Dead KANA-BOON' },
  { id: 'bt_tokyorev_op1', anime: 'Tokyo Revengers', aliases: ['tr', 'tokyo rev'], anilistId: 120120, kind: 'OP', label: 'OP 1', song: 'Cry Baby', artist: 'Official HIGE DANdism', year: 2021, color: '#dc2626', q: 'Cry Baby Official HIGE DANdism' },
  { id: 'bt_86_op2', anime: '86 EIGHTY-SIX', aliases: ['86'], anilistId: 131586, kind: 'OP', label: 'OP 2', song: 'Kyoukaisen', artist: 'amazarashi', year: 2021, color: '#334155', q: 'Kyoukaisen amazarashi' },
  { id: 'bt_oddtaxi_op1', anime: 'Odd Taxi', aliases: ['odokawa'], anilistId: 128547, kind: 'OP', label: 'OP 1', song: 'ODDTAXI', artist: 'Skirt & PUNPEE', year: 2021, color: '#ca8a04', q: 'ODDTAXI Skirt PUNPEE' },
  { id: 'bt_horimiya_op1', anime: 'Horimiya', aliases: ['horimiya'], anilistId: 124080, kind: 'OP', label: 'OP 1', song: 'Iro Kousui', artist: 'Yoh Kamiyama', year: 2021, color: '#0284c7', q: 'Iro Kousui Yoh Kamiyama' },
  { id: 'bt_kny_op1', anime: 'Demon Slayer', aliases: ['kny', 'kimetsu no yaiba'], anilistId: 101922, kind: 'OP', label: 'OP 1', song: 'Gurenge', artist: 'LiSA', year: 2019, color: '#065f46', q: 'Gurenge LiSA' },
  { id: 'bt_kny_op2', anime: 'Demon Slayer', aliases: ['kny', 'kimetsu no yaiba'], anilistId: 142329, kind: 'OP', label: 'OP 3', song: 'Zankyosanka', artist: 'Aimer', year: 2021, color: '#047857', q: 'Zankyosanka Aimer' },
  { id: 'bt_kny_ost', anime: 'Demon Slayer', aliases: ['kny', 'kimetsu no yaiba'], anilistId: 112151, kind: 'OST', label: 'Movie', song: 'Homura', artist: 'LiSA', year: 2020, color: '#991b1b', q: 'Homura LiSA' },
  { id: 'bt_aot_op1', anime: 'Attack on Titan', aliases: ['aot', 'snk', 'shingeki no kyojin'], anilistId: 16498, kind: 'OP', label: 'OP 1', song: 'Guren no Yumiya', artist: 'Linked Horizon', year: 2013, color: '#7c2d12', q: 'Guren no Yumiya Linked Horizon' },
  { id: 'bt_aot_op3', anime: 'Attack on Titan', aliases: ['aot', 'snk', 'shingeki no kyojin'], anilistId: 20958, kind: 'OP', label: 'OP 3', song: 'Shinzou wo Sasageyo!', artist: 'Linked Horizon', year: 2017, color: '#9a3412', q: 'Shinzou wo Sasageyo Linked Horizon' },
  { id: 'bt_aot_op6', anime: 'Attack on Titan', aliases: ['aot', 'snk', 'shingeki no kyojin'], anilistId: 110277, kind: 'OP', label: 'OP 6', song: 'My War', artist: 'Shinsei Kamattechan', year: 2020, color: '#451a03', q: 'Boku no Sensou Shinsei Kamattechan' },
  { id: 'bt_aot_op7', anime: 'Attack on Titan', aliases: ['aot', 'snk', 'shingeki no kyojin'], anilistId: 131681, kind: 'OP', label: 'OP 7', song: 'The Rumbling', artist: 'SiM', year: 2022, color: '#7f1d1d', q: 'The Rumbling SiM' },
  { id: 'bt_vinland_op1', anime: 'Vinland Saga', aliases: ['vinland'], anilistId: 101348, kind: 'OP', label: 'OP 1', song: 'MUKANJYO', artist: 'Survive Said The Prophet', year: 2019, color: '#78350f', q: 'MUKANJYO Survive Said The Prophet' },
  { id: 'bt_vinland_op3', anime: 'Vinland Saga', aliases: ['vinland'], anilistId: 136430, kind: 'OP', label: 'OP 3', song: 'River', artist: 'Anonymouz', year: 2023, color: '#92400e', q: 'River Anonymouz' },
  { id: 'bt_kaguya_op1', anime: 'Kaguya-sama: Love Is War', aliases: ['kaguya'], anilistId: 101921, kind: 'OP', label: 'OP 1', song: 'Love Dramatic', artist: 'Masayuki Suzuki', year: 2019, color: '#be123c', q: 'Love Dramatic Masayuki Suzuki' },
  { id: 'bt_kaguya_op2', anime: 'Kaguya-sama: Love Is War', aliases: ['kaguya'], anilistId: 112641, kind: 'OP', label: 'OP 2', song: 'DADDY! DADDY! DO!', artist: 'Masayuki Suzuki', year: 2020, color: '#9f1239', q: 'DADDY DADDY DO Masayuki Suzuki' },
  { id: 'bt_drstone_op1', anime: 'Dr. Stone', aliases: ['senku'], anilistId: 105333, kind: 'OP', label: 'OP 1', song: 'Good Morning World!', artist: 'BURNOUT SYNDROMES', year: 2019, color: '#047857', q: 'Good Morning World BURNOUT SYNDROMES' },
  { id: 'bt_fireforce_op1', anime: 'Fire Force', aliases: ['enen no shouboutai'], anilistId: 105310, kind: 'OP', label: 'OP 1', song: 'Inferno', artist: 'Mrs. GREEN APPLE', year: 2019, color: '#c2410c', q: 'Inferno Mrs GREEN APPLE' },
  { id: 'bt_dororo_op1', anime: 'Dororo', aliases: ['hyakkimaru'], anilistId: 101347, kind: 'OP', label: 'OP 1', song: 'Kaen', artist: 'Queen Bee', year: 2019, color: '#450a0a', q: 'Kaen Queen Bee' },
  { id: 'bt_beastars_op2', anime: 'Beastars', aliases: ['beastars'], anilistId: 114194, kind: 'OP', label: 'OP 2', song: 'Kaibutsu', artist: 'YOASOBI', year: 2021, color: '#3f6212', q: 'Kaibutsu YOASOBI' },
  { id: 'bt_tpn_op1', anime: 'The Promised Neverland', aliases: ['tpn', 'yakusoku no neverland'], anilistId: 101759, kind: 'OP', label: 'OP 1', song: 'Touch Off', artist: 'UVERworld', year: 2019, color: '#0f766e', q: 'Touch Off UVERworld' },
  { id: 'bt_bleach_tybw', anime: 'Bleach', aliases: ['bleach tybw'], anilistId: 116674, kind: 'OP', label: 'TYBW OP 1', song: 'SCAR', artist: 'Tatsuya Kitani', year: 2022, color: '#ea580c', q: 'SCAR Tatsuya Kitani' },
  { id: 'bt_mushoku_op1', anime: 'Mushoku Tensei', aliases: ['mushoku'], anilistId: 108465, kind: 'OP', label: 'OP 1', song: 'Tabibito no Uta', artist: 'Yuiko Ohara', year: 2021, color: '#15803d', q: 'Tabibito no Uta Yuiko Ohara' },
  { id: 'bt_heavenly_op1', anime: 'Heavenly Delusion', aliases: ['tengoku daimakyo'], anilistId: 155783, kind: 'OP', label: 'OP 1', song: 'innocent arrogance', artist: 'BiSH', year: 2023, color: '#0f766e', q: 'innocent arrogance BiSH' },

  // 2010 - 2019 Classics
  { id: 'bt_tokyoghoul_op1', anime: 'Tokyo Ghoul', aliases: ['tg'], anilistId: 20605, kind: 'OP', label: 'OP 1', song: 'unravel', artist: 'TK from Ling tosite sigure', year: 2014, color: '#881337', q: 'unravel TK from Ling tosite sigure' },
  { id: 'bt_mha_op2', anime: 'My Hero Academia', aliases: ['mha', 'bnha'], anilistId: 21856, kind: 'OP', label: 'OP 2', song: 'Peace Sign', artist: 'Kenshi Yonezu', year: 2017, color: '#047857', q: 'Peace Sign Kenshi Yonezu' },
  { id: 'bt_mha_op1', anime: 'My Hero Academia', aliases: ['mha', 'bnha'], anilistId: 21459, kind: 'OP', label: 'OP 1', song: 'THE DAY', artist: 'Porno Graffitti', year: 2016, color: '#059669', q: 'THE DAY Porno Graffitti' },
  { id: 'bt_opm_op1', anime: 'One-Punch Man', aliases: ['opm', 'saitama'], anilistId: 21087, kind: 'OP', label: 'OP 1', song: 'THE HERO !!', artist: 'JAM Project', year: 2015, color: '#b45309', q: 'THE HERO JAM Project' },
  { id: 'bt_mob_op1', anime: 'Mob Psycho 100', aliases: ['mp100', 'mob'], anilistId: 21507, kind: 'OP', label: 'OP 1', song: '99', artist: 'MOB CHOIR', year: 2016, color: '#0f766e', q: '99 MOB CHOIR' },
  { id: 'bt_mob_op2', anime: 'Mob Psycho 100', aliases: ['mp100', 'mob'], anilistId: 101338, kind: 'OP', label: 'OP 2', song: '99.9', artist: 'MOB CHOIR', year: 2019, color: '#115e59', q: '99.9 MOB CHOIR' },
  { id: 'bt_bc_op3', anime: 'Black Clover', aliases: ['bc'], anilistId: 97940, kind: 'OP', label: 'OP 3', song: 'Black Rover', artist: 'Vickeblanka', year: 2018, color: '#18181b', q: 'Black Rover Vickeblanka' },
  { id: 'bt_bc_op10', anime: 'Black Clover', aliases: ['bc'], anilistId: 97940, kind: 'OP', label: 'OP 10', song: 'Black Catcher', artist: 'Vickeblanka', year: 2020, color: '#27272a', q: 'Black Catcher Vickeblanka' },
  { id: 'bt_sao_op1', anime: 'Sword Art Online', aliases: ['sao'], anilistId: 11757, kind: 'OP', label: 'OP 1', song: 'crossing field', artist: 'LiSA', year: 2012, color: '#1d4ed8', q: 'crossing field LiSA' },
  { id: 'bt_steins_op1', anime: 'Steins;Gate', aliases: ['sg'], anilistId: 9253, kind: 'OP', label: 'OP 1', song: 'Hacking to the Gate', artist: 'Kanako Ito', year: 2011, color: '#475569', q: 'Hacking to the Gate Kanako Ito' },
  { id: 'bt_hxh_op1', anime: 'Hunter x Hunter', aliases: ['hxh'], anilistId: 11061, kind: 'OP', label: 'OP 1', song: 'departure!', artist: 'Masatoshi Ono', year: 2011, color: '#15803d', q: 'departure Masatoshi Ono' },
  { id: 'bt_hxh_ed1', anime: 'Hunter x Hunter', aliases: ['hxh'], anilistId: 11061, kind: 'ED', label: 'ED 1', song: 'Just Awake', artist: 'Fear, and Loathing in Las Vegas', year: 2011, color: '#166534', q: 'Just Awake Fear and Loathing in Las Vegas' },
  { id: 'bt_hxh_ed5', anime: 'Hunter x Hunter', aliases: ['hxh'], anilistId: 11061, kind: 'ED', label: 'ED 5', song: 'Hyori Ittai', artist: 'Yuzu', year: 2013, color: '#14532d', q: 'Hyori Ittai Yuzu' },
  { id: 'bt_jojo_op2', anime: "JoJo's Bizarre Adventure", aliases: ['jojo', 'jjba'], anilistId: 14719, kind: 'OP', label: 'OP 2', song: 'BLOODY STREAM', artist: 'Coda', year: 2012, color: '#a21caf', q: 'BLOODY STREAM Coda' },
  { id: 'bt_jojo_op9', anime: "JoJo's Bizarre Adventure", aliases: ['jojo', 'jjba'], anilistId: 102883, kind: 'OP', label: 'Part 5 OP 1', song: 'Fighting Gold', artist: 'Coda', year: 2018, color: '#ca8a04', q: 'Fighting Gold Coda' },
  { id: 'bt_jojo_ed1', anime: "JoJo's Bizarre Adventure", aliases: ['jojo', 'jjba'], anilistId: 14719, kind: 'ED', label: 'ED 1', song: 'Roundabout', artist: 'Yes', year: 2012, color: '#78350f', q: 'Roundabout Yes' },
  { id: 'bt_haikyuu_op4', anime: 'Haikyuu!!', aliases: ['haikyu'], anilistId: 20992, kind: 'OP', label: 'OP 4', song: 'FLY HIGH!!', artist: 'BURNOUT SYNDROMES', year: 2016, color: '#ea580c', q: 'FLY HIGH BURNOUT SYNDROMES' },
  { id: 'bt_haikyuu_op1', anime: 'Haikyuu!!', aliases: ['haikyu'], anilistId: 20464, kind: 'OP', label: 'OP 1', song: 'Imagination', artist: 'SPYAIR', year: 2014, color: '#c2410c', q: 'Imagination SPYAIR' },
  { id: 'bt_noragami_op2', anime: 'Noragami', aliases: ['noragami'], anilistId: 21128, kind: 'OP', label: 'OP 2', song: 'Kyouran Hey Kids!!', artist: 'THE ORAL CIGARETTES', year: 2015, color: '#0369a1', q: 'Kyouran Hey Kids THE ORAL CIGARETTES' },
  { id: 'bt_parasyte_op1', anime: 'Parasyte: The Maxim', aliases: ['parasyte', 'kiseijuu'], anilistId: 20623, kind: 'OP', label: 'OP 1', song: 'Let Me Hear', artist: 'Fear, and Loathing in Las Vegas', year: 2014, color: '#334155', q: 'Let Me Hear Fear and Loathing in Las Vegas' },
  { id: 'bt_erased_op1', anime: 'ERASED', aliases: ['erased', 'boku dake ga inai machi'], anilistId: 21234, kind: 'OP', label: 'OP 1', song: 'Re:Re:', artist: 'ASIAN KUNG-FU GENERATION', year: 2016, color: '#1e3a8a', q: 'Re:Re: ASIAN KUNG-FU GENERATION' },
  { id: 'bt_ylia_op1', anime: 'Your Lie in April', aliases: ['ylia', 'shigatsu wa kimi no uso'], anilistId: 20665, kind: 'OP', label: 'OP 1', song: 'Hikaru Nara', artist: 'Goose house', year: 2014, color: '#ec4899', q: 'Hikaru Nara Goose house' },
  { id: 'bt_ngnl_op1', anime: 'No Game No Life', aliases: ['ngnl'], anilistId: 19815, kind: 'OP', label: 'OP 1', song: 'This game', artist: 'Konomi Suzuki', year: 2014, color: '#7e22ce', q: 'This game Konomi Suzuki' },
  { id: 'bt_fatezero_op1', anime: 'Fate/Zero', aliases: ['fate zero'], anilistId: 10087, kind: 'OP', label: 'OP 1', song: 'oath sign', artist: 'LiSA', year: 2011, color: '#1e1b4b', q: 'oath sign LiSA' },
  { id: 'bt_rezero_op1', anime: 'Re:ZERO', aliases: ['rezero'], anilistId: 21355, kind: 'OP', label: 'OP 1', song: 'Redo', artist: 'Konomi Suzuki', year: 2016, color: '#4c1d95', q: 'Redo Konomi Suzuki' },
  { id: 'bt_violet_op1', anime: 'Violet Evergarden', aliases: ['violet'], anilistId: 21827, kind: 'OP', label: 'OP 1', song: 'Sincerely', artist: 'TRUE', year: 2018, color: '#0369a1', q: 'Sincerely TRUE Violet Evergarden' },
  { id: 'bt_overlord_op1', anime: 'Overlord', aliases: ['overlord'], anilistId: 20832, kind: 'OP', label: 'OP 1', song: 'Clattanoia', artist: 'OxT', year: 2015, color: '#7f1d1d', q: 'Clattanoia OxT' },
  { id: 'bt_ditf_op1', anime: 'Darling in the FranXX', aliases: ['ditf', 'darling'], anilistId: 99423, kind: 'OP', label: 'OP 1', song: 'KISS OF DEATH', artist: 'Mika Nakashima', year: 2018, color: '#be123c', q: 'KISS OF DEATH Mika Nakashima' },
  { id: 'bt_bunny_op1', anime: 'Rascal Does Not Dream of Bunny Girl Senpai', aliases: ['bunny girl senpai', 'aobuta'], anilistId: 101291, kind: 'OP', label: 'OP 1', song: 'Kimi no Sei', artist: 'the peggies', year: 2018, color: '#2563eb', q: 'Kimi no Sei the peggies' },
  { id: 'bt_klk_op1', anime: 'Kill la Kill', aliases: ['klk'], anilistId: 18679, kind: 'OP', label: 'OP 1', song: 'Sirius', artist: 'Eir Aoi', year: 2013, color: '#dc2626', q: 'Sirius Eir Aoi' },
  { id: 'bt_mirai_op1', anime: 'Future Diary', aliases: ['mirai nikki'], anilistId: 10620, kind: 'OP', label: 'OP 1', song: 'Kuusou Mesorogiwi', artist: 'Yousei Teikoku', year: 2011, color: '#881337', q: 'Kuusou Mesorogiwi Yousei Teikoku' },
  { id: 'bt_anohana_ed1', anime: 'Anohana', aliases: ['anohana'], anilistId: 9989, kind: 'ED', label: 'ED 1', song: 'secret base', artist: 'ZONE', year: 2011, color: '#38bdf8', q: 'secret base 10 years after' },
  { id: 'bt_yourname_ost', anime: 'Your Name.', aliases: ['your name', 'kimi no na wa'], anilistId: 21519, kind: 'OST', label: 'OST', song: 'Sparkle', artist: 'RADWIMPS', year: 2016, color: '#2563eb', q: 'Sparkle RADWIMPS' },
  { id: 'bt_yourname_ost2', anime: 'Your Name.', aliases: ['your name', 'kimi no na wa'], anilistId: 21519, kind: 'OST', label: 'OST', song: 'Zenzenzense', artist: 'RADWIMPS', year: 2016, color: '#1d4ed8', q: 'Zenzenzense RADWIMPS' },
  { id: 'bt_bananafish_op1', anime: 'Banana Fish', aliases: ['banana fish'], anilistId: 100388, kind: 'OP', label: 'OP 1', song: 'found & lost', artist: 'Survive Said The Prophet', year: 2018, color: '#ca8a04', q: 'found and lost Survive Said The Prophet' },
  { id: 'bt_domkano_op1', anime: 'Domestic Girlfriend', aliases: ['domestic girlfriend', 'domekano'], anilistId: 103139, kind: 'OP', label: 'OP 1', song: 'Kawaki wo Ameku', artist: 'Minami', year: 2019, color: '#be185d', q: 'Kawaki wo Ameku Minami' },

  // 1980s - 2009 Legends
  { id: 'bt_fmab_op1', anime: 'Fullmetal Alchemist: Brotherhood', aliases: ['fmab', 'fma'], anilistId: 5114, kind: 'OP', label: 'OP 1', song: 'again', artist: 'YUI', year: 2009, color: '#991b1b', q: 'again YUI' },
  { id: 'bt_fmab_op5', anime: 'Fullmetal Alchemist: Brotherhood', aliases: ['fmab', 'fma'], anilistId: 5114, kind: 'OP', label: 'OP 5', song: 'Rain', artist: 'SID', year: 2010, color: '#7f1d1d', q: 'Rain SID' },
  { id: 'bt_dn_op1', anime: 'Death Note', aliases: ['dn', 'kira'], anilistId: 1535, kind: 'OP', label: 'OP 1', song: 'the WORLD', artist: 'NIGHTMARE', year: 2006, color: '#1e1b4b', q: 'the WORLD NIGHTMARE' },
  { id: 'bt_cg_op1', anime: 'Code Geass', aliases: ['cg'], anilistId: 1575, kind: 'OP', label: 'OP 1', song: 'COLORS', artist: 'FLOW', year: 2006, color: '#581c87', q: 'COLORS FLOW' },
  { id: 'bt_naruto_op2', anime: 'Naruto', aliases: ['naruto'], anilistId: 20, kind: 'OP', label: 'OP 2', song: 'Haruka Kanata', artist: 'ASIAN KUNG-FU GENERATION', year: 2003, color: '#c2410c', q: 'Haruka Kanata ASIAN KUNG-FU GENERATION' },
  { id: 'bt_naruto_op4', anime: 'Naruto', aliases: ['naruto'], anilistId: 20, kind: 'OP', label: 'OP 4', song: 'GO!!!', artist: 'FLOW', year: 2004, color: '#ea580c', q: 'GO FLOW' },
  { id: 'bt_shippuden_op3', anime: 'Naruto', aliases: ['naruto shippuden'], anilistId: 1735, kind: 'OP', label: 'Shippuden OP 3', song: 'Blue Bird', artist: 'Ikimonogakari', year: 2008, color: '#0284c7', q: 'Blue Bird Ikimonogakari' },
  { id: 'bt_shippuden_op6', anime: 'Naruto', aliases: ['naruto shippuden'], anilistId: 1735, kind: 'OP', label: 'Shippuden OP 6', song: 'Sign', artist: 'FLOW', year: 2009, color: '#d97706', q: 'Sign FLOW' },
  { id: 'bt_shippuden_op16', anime: 'Naruto', aliases: ['naruto shippuden'], anilistId: 1735, kind: 'OP', label: 'Shippuden OP 16', song: 'Silhouette', artist: 'KANA-BOON', year: 2014, color: '#ea580c', q: 'Silhouette KANA-BOON' },
  { id: 'bt_onepiece_op1', anime: 'One Piece', aliases: ['op'], anilistId: 21, kind: 'OP', label: 'OP 1', song: 'We Are!', artist: 'Hiroshi Kitadani', year: 1999, color: '#1d4ed8', q: 'We Are Hiroshi Kitadani' },
  { id: 'bt_bleach_op1', anime: 'Bleach', aliases: ['bleach'], anilistId: 269, kind: 'OP', label: 'OP 1', song: 'Asterisk', artist: 'ORANGE RANGE', year: 2004, color: '#0e7490', q: 'Asterisk ORANGE RANGE' },
  { id: 'bt_bleach_op13', anime: 'Bleach', aliases: ['bleach'], anilistId: 269, kind: 'OP', label: 'OP 13', song: 'Ranbu no Melody', artist: 'SID', year: 2010, color: '#155e75', q: 'Ranbu no Melody SID' },
  { id: 'bt_eva_op1', anime: 'Neon Genesis Evangelion', aliases: ['eva', 'nge'], anilistId: 30, kind: 'OP', label: 'OP 1', song: "A Cruel Angel's Thesis", artist: 'Yoko Takahashi', year: 1995, color: '#6b21a8', q: 'Cruel Angels Thesis Yoko Takahashi' },
  { id: 'bt_bebop_op1', anime: 'Cowboy Bebop', aliases: ['bebop'], anilistId: 1, kind: 'OP', label: 'OP 1', song: 'Tank!', artist: 'Seatbelts', year: 1998, color: '#92400e', q: 'Tank SEATBELTS' },
  { id: 'bt_champloo_op1', anime: 'Samurai Champloo', aliases: ['champloo'], anilistId: 205, kind: 'OP', label: 'OP 1', song: 'Battlecry', artist: 'Nujabes', year: 2004, color: '#b45309', q: 'Battlecry Nujabes Shing02' },
  { id: 'bt_ttgl_op1', anime: 'Gurren Lagann', aliases: ['ttgl'], anilistId: 2001, kind: 'OP', label: 'OP 1', song: 'Sorairo Days', artist: 'Shoko Nakagawa', year: 2007, color: '#c2410c', q: 'Sorairo Days Shoko Nakagawa' },
  { id: 'bt_gto_op1', anime: 'Great Teacher Onizuka', aliases: ['gto'], anilistId: 245, kind: 'OP', label: 'OP 1', song: "Driver's High", artist: "L'Arc-en-Ciel", year: 1999, color: '#b45309', q: 'Drivers High L Arc en Ciel' },
  { id: 'bt_souleater_op1', anime: 'Soul Eater', aliases: ['soul eater'], anilistId: 3588, kind: 'OP', label: 'OP 1', song: 'Resonance', artist: 'T.M.Revolution', year: 2008, color: '#7c2d12', q: 'Resonance T.M.Revolution' },
  { id: 'bt_nana_op1', anime: 'NANA', aliases: ['nana'], anilistId: 877, kind: 'OP', label: 'OP 1', song: 'rose', artist: 'Anna Tsuchiya', year: 2006, color: '#881337', q: 'rose Anna Tsuchiya' },
  { id: 'bt_lain_op1', anime: 'Serial Experiments Lain', aliases: ['lain'], anilistId: 339, kind: 'OP', label: 'OP 1', song: 'Duvet', artist: 'bôa', year: 1998, color: '#1e1b4b', q: 'Duvet boa' },
  { id: 'bt_dbz_op1', anime: 'Dragon Ball Z', aliases: ['dbz'], anilistId: 813, kind: 'OP', label: 'OP 1', song: 'CHA-LA HEAD-CHA-LA', artist: 'Hironobu Kageyama', year: 1989, color: '#d97706', q: 'CHA-LA HEAD-CHA-LA Hironobu Kageyama' },
  { id: 'bt_dbgt_op1', anime: 'Dragon Ball GT', aliases: ['dbgt'], anilistId: 225, kind: 'OP', label: 'OP 1', song: 'DAN DAN Kokoro Hikareteku', artist: 'FIELD OF VIEW', year: 1996, color: '#0284c7', q: 'DAN DAN Kokoro Hikareteku FIELD OF VIEW' },
  { id: 'bt_fairytail_op1', anime: 'Fairy Tail', aliases: ['ft', 'fairy tail'], anilistId: 6702, kind: 'OP', label: 'OP 1', song: 'Snow Fairy', artist: 'FUNKIST', year: 2009, color: '#dc2626', q: 'Snow Fairy FUNKIST' },
  { id: 'bt_bakemonogatari_op4', anime: 'Bakemonogatari', aliases: ['monogatari'], anilistId: 5081, kind: 'OP', label: 'OP 4', song: 'Renai Circulation', artist: 'Kana Hanazawa', year: 2009, color: '#ec4899', q: 'Renai Circulation Kana Hanazawa' },
  { id: 'bt_toradora_op1', anime: 'Toradora!', aliases: ['toradora'], anilistId: 4224, kind: 'OP', label: 'OP 1', song: 'Pre-Parade', artist: 'Rie Kugimiya', year: 2008, color: '#f97316', q: 'Pre-Parade Toradora' },
  { id: 'bt_toradora_op2', anime: 'Toradora!', aliases: ['toradora'], anilistId: 4224, kind: 'OP', label: 'OP 2', song: 'Silky Heart', artist: 'Yui Horie', year: 2009, color: '#ea580c', q: 'Silky Heart Yui Horie' },
  { id: 'bt_ippo_op1', anime: 'Hajime no Ippo', aliases: ['ippo'], anilistId: 263, kind: 'OP', label: 'OP 1', song: 'Under Star', artist: 'Shocking Lemon', year: 2000, color: '#1d4ed8', q: 'Under Star Shocking Lemon' },
  { id: 'bt_gintama_op13', anime: 'Gintama', aliases: ['gintama'], anilistId: 15417, kind: 'OP', label: 'OP 13', song: 'Sakura Mitsutsuki', artist: 'SPYAIR', year: 2013, color: '#f472b6', q: 'Sakura Mitsutsuki SPYAIR' },

  // Extended Library (100+ Extra Iconic Openings, Endings & OSTs)
  { id: 'bt_gintama_op1', anime: 'Gintama', aliases: ['gintama'], anilistId: 918, kind: 'OP', label: 'OP 1', song: 'Pray', artist: 'Tommy heavenly6', year: 2006, color: '#db2777', q: 'Pray Tommy heavenly6' },
  { id: 'bt_gintama_op9', anime: 'Gintama', aliases: ['gintama'], anilistId: 9969, kind: 'OP', label: 'OP 9', song: 'Togenkyo Alien', artist: 'serial TV drama', year: 2011, color: '#e11d48', q: 'Togenkyo Alien serial TV drama' },
  { id: 'bt_gintama_ed17', anime: 'Gintama', aliases: ['gintama'], anilistId: 9969, kind: 'ED', label: 'ED 17', song: 'Samurai Heart', artist: 'SPYAIR', year: 2011, color: '#be185d', q: 'Samurai Heart Some Like It Hot SPYAIR' },
  { id: 'bt_naruto_op5', anime: 'Naruto', aliases: ['naruto'], anilistId: 20, kind: 'OP', label: 'OP 5', song: 'Seishun Kyousoukyoku', artist: 'Sambomaster', year: 2004, color: '#f97316', q: 'Seishun Kyousoukyoku Sambomaster' },
  { id: 'bt_naruto_ed1', anime: 'Naruto', aliases: ['naruto'], anilistId: 20, kind: 'ED', label: 'ED 1', song: 'Wind', artist: 'Akeboshi', year: 2002, color: '#ea580c', q: 'Wind Akeboshi' },
  { id: 'bt_shippuden_op1', anime: 'Naruto', aliases: ['naruto shippuden'], anilistId: 1735, kind: 'OP', label: 'Shippuden OP 1', song: "Hero's Come Back!!", artist: 'nobodyknows+', year: 2007, color: '#c2410c', q: 'Heros Come Back nobodyknows' },
  { id: 'bt_shippuden_op4', anime: 'Naruto', aliases: ['naruto shippuden'], anilistId: 1735, kind: 'OP', label: 'Shippuden OP 4', song: 'CLOSER', artist: 'Joe Inoue', year: 2008, color: '#d97706', q: 'CLOSER Joe Inoue' },
  { id: 'bt_shippuden_op5', anime: 'Naruto', aliases: ['naruto shippuden'], anilistId: 1735, kind: 'OP', label: 'Shippuden OP 5', song: 'Hotaru no Hikari', artist: 'Ikimonogakari', year: 2009, color: '#0284c7', q: 'Hotaru no Hikari Ikimonogakari' },
  { id: 'bt_shippuden_op8', anime: 'Naruto', aliases: ['naruto shippuden'], anilistId: 1735, kind: 'OP', label: 'Shippuden OP 8', song: 'Diver', artist: 'NICO Touches the Walls', year: 2010, color: '#0369a1', q: 'Diver NICO Touches the Walls' },
  { id: 'bt_onepiece_op14', anime: 'One Piece', aliases: ['op'], anilistId: 21, kind: 'OP', label: 'OP 14', song: 'Fight Together', artist: 'Namie Amuro', year: 2011, color: '#2563eb', q: 'Fight Together Namie Amuro' },
  { id: 'bt_onepiece_op15', anime: 'One Piece', aliases: ['op'], anilistId: 21, kind: 'OP', label: 'OP 15', song: 'We Go!', artist: 'Hiroshi Kitadani', year: 2011, color: '#1d4ed8', q: 'We Go Hiroshi Kitadani' },
  { id: 'bt_onepiece_op20', anime: 'One Piece', aliases: ['op'], anilistId: 21, kind: 'OP', label: 'OP 20', song: 'Hope', artist: 'Namie Amuro', year: 2017, color: '#1e40af', q: 'Hope Namie Amuro' },
  { id: 'bt_onepiece_op26', anime: 'One Piece', aliases: ['op'], anilistId: 21, kind: 'OP', label: 'OP 26', song: 'UUUUUS!', artist: 'Hiroshi Kitadani', year: 2024, color: '#0284c7', q: 'Assu Hiroshi Kitadani' },
  { id: 'bt_onepiece_red', anime: 'One Piece', aliases: ['op', 'one piece film red'], anilistId: 141902, kind: 'OST', label: 'Film Red', song: 'New Genesis', artist: 'Ado', year: 2022, color: '#be185d', q: 'New Genesis Ado' },
  { id: 'bt_bleach_op2', anime: 'Bleach', aliases: ['bleach'], anilistId: 269, kind: 'OP', label: 'OP 2', song: 'D-tecnoLife', artist: 'UVERworld', year: 2005, color: '#0e7490', q: 'D-tecnoLife UVERworld' },
  { id: 'bt_bleach_op6', anime: 'Bleach', aliases: ['bleach'], anilistId: 269, kind: 'OP', label: 'OP 6', song: 'ALONES', artist: 'Aqua Timez', year: 2007, color: '#0891b2', q: 'ALONES Aqua Timez' },
  { id: 'bt_bleach_op9', anime: 'Bleach', aliases: ['bleach'], anilistId: 269, kind: 'OP', label: 'OP 9', song: 'Velonica', artist: 'Aqua Timez', year: 2008, color: '#06b6d4', q: 'Velonica Aqua Timez' },
  { id: 'bt_bleach_op12', anime: 'Bleach', aliases: ['bleach'], anilistId: 269, kind: 'OP', label: 'OP 12', song: 'chAngE', artist: 'miwa', year: 2010, color: '#155e75', q: 'chAngE miwa' },
  { id: 'bt_bleach_ost', anime: 'Bleach', aliases: ['bleach'], anilistId: 269, kind: 'OST', label: 'OST', song: 'Number One', artist: 'Shiro Sagisu', year: 2004, color: '#ea580c', q: 'Number One Shiro Sagisu' },
  { id: 'bt_aot_op2', anime: 'Attack on Titan', aliases: ['aot', 'snk'], anilistId: 16498, kind: 'OP', label: 'OP 2', song: 'Jiyuu no Tsubasa', artist: 'Linked Horizon', year: 2013, color: '#7c2d12', q: 'Jiyuu no Tsubasa Linked Horizon' },
  { id: 'bt_aot_op4', anime: 'Attack on Titan', aliases: ['aot', 'snk'], anilistId: 99147, kind: 'OP', label: 'OP 4', song: 'Red Swan', artist: 'YOSHIKI feat. HYDE', year: 2018, color: '#9a3412', q: 'Red Swan YOSHIKI HYDE' },
  { id: 'bt_aot_op5', anime: 'Attack on Titan', aliases: ['aot', 'snk'], anilistId: 104578, kind: 'OP', label: 'OP 5', song: 'Shoukei to Shikabane no Michi', artist: 'Linked Horizon', year: 2019, color: '#7f1d1d', q: 'Shoukei to Shikabane no Michi Linked Horizon' },
  { id: 'bt_aot_ed7', anime: 'Attack on Titan', aliases: ['aot', 'snk'], anilistId: 131681, kind: 'ED', label: 'ED 7', song: 'Akuma no Ko', artist: 'Ai Higuchi', year: 2022, color: '#450a0a', q: 'Akuma no Ko Ai Higuchi' },
  { id: 'bt_aot_ost', anime: 'Attack on Titan', aliases: ['aot', 'snk'], anilistId: 16498, kind: 'OST', label: 'OST', song: 'Vogel im Kafig', artist: 'Hiroyuki Sawano', year: 2013, color: '#78350f', q: 'Vogel im Kafig Hiroyuki Sawano' },
  { id: 'bt_dn_op2', anime: 'Death Note', aliases: ['dn'], anilistId: 1535, kind: 'OP', label: 'OP 2', song: "What's up, people?!", artist: 'Maximum the Hormone', year: 2007, color: '#1e1b4b', q: 'Whats up people Maximum the Hormone' },
  { id: 'bt_dn_ed1', anime: 'Death Note', aliases: ['dn'], anilistId: 1535, kind: 'ED', label: 'ED 1', song: 'Alumina', artist: 'NIGHTMARE', year: 2006, color: '#312e81', q: 'Alumina NIGHTMARE' },
  { id: 'bt_fmab_op2', anime: 'Fullmetal Alchemist: Brotherhood', aliases: ['fmab', 'fma'], anilistId: 5114, kind: 'OP', label: 'OP 2', song: 'Hologram', artist: 'NICO Touches the Walls', year: 2009, color: '#b91c1c', q: 'Hologram NICO Touches the Walls' },
  { id: 'bt_fmab_op3', anime: 'Fullmetal Alchemist: Brotherhood', aliases: ['fmab', 'fma'], anilistId: 5114, kind: 'OP', label: 'OP 3', song: 'Golden Time Lover', artist: 'Sukima Switch', year: 2009, color: '#991b1b', q: 'Golden Time Lover Sukima Switch' },
  { id: 'bt_fmab_op4', anime: 'Fullmetal Alchemist: Brotherhood', aliases: ['fmab', 'fma'], anilistId: 5114, kind: 'OP', label: 'OP 4', song: 'Period', artist: 'CHEMISTRY', year: 2010, color: '#7f1d1d', q: 'Period CHEMISTRY' },
  { id: 'bt_cg_op4', anime: 'Code Geass', aliases: ['cg'], anilistId: 2904, kind: 'OP', label: 'R2 OP 1', song: '02~O-Two~', artist: 'ORANGE RANGE', year: 2008, color: '#6b21a8', q: 'O2 ORANGE RANGE' },
  { id: 'bt_cg_op5', anime: 'Code Geass', aliases: ['cg'], anilistId: 2904, kind: 'OP', label: 'R2 OP 2', song: 'WORLD END', artist: 'FLOW', year: 2008, color: '#581c87', q: 'WORLD END FLOW' },
  { id: 'bt_cg_ed1', anime: 'Code Geass', aliases: ['cg'], anilistId: 1575, kind: 'ED', label: 'ED 1', song: 'Yuukyou Seishunka', artist: 'ALI PROJECT', year: 2006, color: '#4c1d95', q: 'Yuukyou Seishunka ALI PROJECT' },
  { id: 'bt_mha_op3', anime: 'My Hero Academia', aliases: ['mha'], anilistId: 21856, kind: 'OP', label: 'OP 3', song: 'Sora ni Utaeba', artist: 'amazarashi', year: 2017, color: '#059669', q: 'Sora ni Utaeba amazarashi' },
  { id: 'bt_mha_op4', anime: 'My Hero Academia', aliases: ['mha'], anilistId: 100166, kind: 'OP', label: 'OP 4', song: 'ODD FUTURE', artist: 'UVERworld', year: 2018, color: '#047857', q: 'ODD FUTURE UVERworld' },
  { id: 'bt_mha_op6', anime: 'My Hero Academia', aliases: ['mha'], anilistId: 104276, kind: 'OP', label: 'OP 6', song: 'Polaris', artist: 'BLUE ENCOUNT', year: 2019, color: '#10b981', q: 'Polaris BLUE ENCOUNT' },
  { id: 'bt_mha_op12', anime: 'My Hero Academia', aliases: ['mha'], anilistId: 163139, kind: 'OP', label: 'OP 12', song: 'Tagatame', artist: 'TK from Ling tosite sigure', year: 2024, color: '#065f46', q: 'Tagatame TK from Ling tosite sigure' },
  { id: 'bt_mha_ost', anime: 'My Hero Academia', aliases: ['mha'], anilistId: 21459, kind: 'OST', label: 'OST', song: 'You Say Run', artist: 'Yuki Hayashi', year: 2016, color: '#047857', q: 'You Say Run Yuki Hayashi' },
  { id: 'bt_kny_op4', anime: 'Demon Slayer', aliases: ['kny'], anilistId: 145139, kind: 'OP', label: 'OP 4', song: 'Kizuna no Kiseki', artist: 'MAN WITH A MISSION x milet', year: 2023, color: '#059669', q: 'Kizuna no Kiseki MAN WITH A MISSION milet' },
  { id: 'bt_kny_op5', anime: 'Demon Slayer', aliases: ['kny'], anilistId: 166240, kind: 'OP', label: 'OP 5', song: 'Mugen', artist: 'MY FIRST STORY x HYDE', year: 2024, color: '#065f46', q: 'Mugen MY FIRST STORY HYDE' },
  { id: 'bt_jjk_op2', anime: 'Jujutsu Kaisen', aliases: ['jjk'], anilistId: 113415, kind: 'OP', label: 'OP 2', song: 'VIVID VICE', artist: 'Who-ya Extended', year: 2021, color: '#3730a3', q: 'VIVID VICE Who-ya Extended' },
  { id: 'bt_jjk_ed2', anime: 'Jujutsu Kaisen', aliases: ['jjk'], anilistId: 113415, kind: 'ED', label: 'ED 2', song: 'give it back', artist: 'Cö shu Nie', year: 2021, color: '#4338ca', q: 'give it back Co shu Nie' },
  { id: 'bt_jjk_ed4', anime: 'Jujutsu Kaisen', aliases: ['jjk'], anilistId: 145064, kind: 'ED', label: 'ED 4', song: 'more than words', artist: 'Hitsujibungaku', year: 2023, color: '#312e81', q: 'more than words Hitsujibungaku' },
  { id: 'bt_jjk_0', anime: 'Jujutsu Kaisen', aliases: ['jjk', 'jjk 0'], anilistId: 131573, kind: 'OST', label: 'Movie 0', song: 'Ichizu', artist: 'King Gnu', year: 2021, color: '#1e1b4b', q: 'Ichizu King Gnu' },
  { id: 'bt_csm_ed1', anime: 'Chainsaw Man', aliases: ['csm'], anilistId: 127230, kind: 'ED', label: 'ED 1', song: 'CHAINSAW BLOOD', artist: 'Vaundy', year: 2022, color: '#991b1b', q: 'CHAINSAW BLOOD Vaundy' },
  { id: 'bt_csm_ed3', anime: 'Chainsaw Man', aliases: ['csm'], anilistId: 127230, kind: 'ED', label: 'ED 3', song: 'HAWATARI NIOKU CENTI', artist: 'Maximum the Hormone', year: 2022, color: '#7f1d1d', q: 'Hawatari Nioku Centi Maximum the Hormone' },
  { id: 'bt_csm_ed5', anime: 'Chainsaw Man', aliases: ['csm'], anilistId: 127230, kind: 'ED', label: 'ED 5', song: 'Fight Song', artist: 'Eve', year: 2022, color: '#b91c1c', q: 'Fight Song Eve' },
  { id: 'bt_jojo_op1', anime: "JoJo's Bizarre Adventure", aliases: ['jojo'], anilistId: 14719, kind: 'OP', label: 'OP 1', song: 'Sono Chi no Sadame', artist: 'Hiroaki Tominaga', year: 2012, color: '#7e22ce', q: 'Sono Chi no Sadame' },
  { id: 'bt_jojo_op3', anime: "JoJo's Bizarre Adventure", aliases: ['jojo'], anilistId: 20474, kind: 'OP', label: 'OP 3', song: 'STAND PROUD', artist: 'Jin Hashimoto', year: 2014, color: '#6b21a8', q: 'STAND PROUD Jin Hashimoto' },
  { id: 'bt_jojo_op7', anime: "JoJo's Bizarre Adventure", aliases: ['jojo'], anilistId: 21450, kind: 'OP', label: 'OP 7', song: 'Great Days', artist: 'Karen Aoki & Daisuke Hasegawa', year: 2016, color: '#eab308', q: 'Great Days Karen Aoki' },
  { id: 'bt_jojo_op5', anime: "JoJo's Bizarre Adventure", aliases: ['jojo'], anilistId: 21450, kind: 'OP', label: 'OP 5', song: 'Crazy Noisy Bizarre Town', artist: 'THE DU', year: 2016, color: '#f59e0b', q: 'Crazy Noisy Bizarre Town THE DU' },
  { id: 'bt_jojo_ost', anime: "JoJo's Bizarre Adventure", aliases: ['jojo'], anilistId: 102883, kind: 'OST', label: 'OST', song: "il vento d'oro", artist: 'Yugo Kanno', year: 2018, color: '#ca8a04', q: 'il vento d oro Yugo Kanno' },
  { id: 'bt_haikyuu_op5', anime: 'Haikyuu!!', aliases: ['haikyu'], anilistId: 21698, kind: 'OP', label: 'OP 5', song: 'Hikariare', artist: 'BURNOUT SYNDROMES', year: 2016, color: '#ea580c', q: 'Hikariare BURNOUT SYNDROMES' },
  { id: 'bt_haikyuu_op6', anime: 'Haikyuu!!', aliases: ['haikyu'], anilistId: 106625, kind: 'OP', label: 'OP 6', song: 'PHOENIX', artist: 'BURNOUT SYNDROMES', year: 2020, color: '#f97316', q: 'PHOENIX BURNOUT SYNDROMES' },
  { id: 'bt_haikyuu_op2', anime: 'Haikyuu!!', aliases: ['haikyu'], anilistId: 20464, kind: 'OP', label: 'OP 2', song: 'Ah Yeah!!', artist: 'Sukima Switch', year: 2014, color: '#c2410c', q: 'Ah Yeah Sukima Switch' },
  { id: 'bt_bc_op1', anime: 'Black Clover', aliases: ['bc'], anilistId: 97940, kind: 'OP', label: 'OP 1', song: 'Haruka Mirai', artist: 'Kankaku Piero', year: 2017, color: '#18181b', q: 'Haruka Mirai Kankaku Piero' },
  { id: 'bt_bc_op7', anime: 'Black Clover', aliases: ['bc'], anilistId: 97940, kind: 'OP', label: 'OP 7', song: 'JUSTadICE', artist: 'Seiko Oomori', year: 2019, color: '#27272a', q: 'JUSTadICE Seiko Oomori' },
  { id: 'bt_bc_op13', anime: 'Black Clover', aliases: ['bc'], anilistId: 97940, kind: 'OP', label: 'OP 13', song: 'Grandeur', artist: 'Snow Man', year: 2021, color: '#3f3f46', q: 'Grandeur Snow Man' },
  { id: 'bt_hxh_ed2', anime: 'Hunter x Hunter', aliases: ['hxh'], anilistId: 11061, kind: 'ED', label: 'ED 2', song: 'HUNTING FOR YOUR DREAM', artist: 'GALNERYUS', year: 2012, color: '#15803d', q: 'HUNTING FOR YOUR DREAM GALNERYUS' },
  { id: 'bt_hxh_ost', anime: 'Hunter x Hunter', aliases: ['hxh'], anilistId: 11061, kind: 'OST', label: 'OST', song: 'Kingdom of Predators', artist: 'Yoshihisa Hirano', year: 2013, color: '#166534', q: 'Kingdom of Predators Yoshihisa Hirano' },
  { id: 'bt_sao_op2', anime: 'Sword Art Online', aliases: ['sao'], anilistId: 11757, kind: 'OP', label: 'OP 2', song: 'INNOCENCE', artist: 'Eir Aoi', year: 2012, color: '#2563eb', q: 'INNOCENCE Eir Aoi' },
  { id: 'bt_sao_op3', anime: 'Sword Art Online', aliases: ['sao'], anilistId: 20594, kind: 'OP', label: 'OP 3', song: 'IGNITE', artist: 'Eir Aoi', year: 2014, color: '#1d4ed8', q: 'IGNITE Eir Aoi' },
  { id: 'bt_sao_op5', anime: 'Sword Art Online', aliases: ['sao'], anilistId: 100182, kind: 'OP', label: 'OP 5', song: 'ADAMAS', artist: 'LiSA', year: 2018, color: '#1e40af', q: 'ADAMAS LiSA' },
  { id: 'bt_rezero_op2', anime: 'Re:ZERO', aliases: ['rezero'], anilistId: 21355, kind: 'OP', label: 'OP 2', song: 'Paradisus-Paradoxum', artist: 'MYTH & ROID', year: 2016, color: '#4c1d95', q: 'Paradisus Paradoxum MYTH ROID' },
  { id: 'bt_rezero_ed1', anime: 'Re:ZERO', aliases: ['rezero'], anilistId: 21355, kind: 'ED', label: 'ED 1', song: 'STYX HELIX', artist: 'MYTH & ROID', year: 2016, color: '#5b21b6', q: 'STYX HELIX MYTH ROID' },
  { id: 'bt_rezero_op3', anime: 'Re:ZERO', aliases: ['rezero'], anilistId: 108632, kind: 'OP', label: 'OP 3', song: 'Realize', artist: 'Konomi Suzuki', year: 2020, color: '#6d28d9', q: 'Realize Konomi Suzuki' },
  { id: 'bt_tokyoghoul_op4', anime: 'Tokyo Ghoul', aliases: ['tg'], anilistId: 102351, kind: 'OP', label: ':re OP 2', song: 'katharsis', artist: 'TK from Ling tosite sigure', year: 2018, color: '#9f1239', q: 'katharsis TK from Ling tosite sigure' },
  { id: 'bt_tokyoghoul_op3', anime: 'Tokyo Ghoul', aliases: ['tg'], anilistId: 100240, kind: 'OP', label: ':re OP 1', song: 'asphyxia', artist: 'Cö shu Nie', year: 2018, color: '#881337', q: 'asphyxia Co shu Nie' },
  { id: 'bt_overlord_op3', anime: 'Overlord', aliases: ['overlord'], anilistId: 101474, kind: 'OP', label: 'OP 3', song: 'VORACITY', artist: 'MYTH & ROID', year: 2018, color: '#7f1d1d', q: 'VORACITY MYTH ROID' },
  { id: 'bt_overlord_op4', anime: 'Overlord', aliases: ['overlord'], anilistId: 133844, kind: 'OP', label: 'OP 4', song: 'HOLLOW HUNGER', artist: 'OxT', year: 2022, color: '#991b1b', q: 'HOLLOW HUNGER OxT' },
  { id: 'bt_noragami_op1', anime: 'Noragami', aliases: ['noragami'], anilistId: 20447, kind: 'OP', label: 'OP 1', song: "Goya no Machiawase", artist: 'Hello Sleepwalkers', year: 2014, color: '#0284c7', q: 'Goya no Machiawase Hello Sleepwalkers' },
  { id: 'bt_fireforce_op2', anime: 'Fire Force', aliases: ['enen'], anilistId: 105310, kind: 'OP', label: 'OP 2', song: 'MAYDAY', artist: 'coldrain', year: 2019, color: '#dc2626', q: 'MAYDAY coldrain Ryo' },
  { id: 'bt_fireforce_op3', anime: 'Fire Force', aliases: ['enen'], anilistId: 114236, kind: 'OP', label: 'OP 3', song: 'SPARK-AGAIN', artist: 'Aimer', year: 2020, color: '#b91c1c', q: 'SPARK-AGAIN Aimer' },
  { id: 'bt_fireforce_ed1', anime: 'Fire Force', aliases: ['enen'], anilistId: 105310, kind: 'ED', label: 'ED 1', song: 'veil', artist: 'Keina Suda', year: 2019, color: '#ea580c', q: 'veil Keina Suda' },
  { id: 'bt_vinland_op2', anime: 'Vinland Saga', aliases: ['vinland'], anilistId: 101348, kind: 'OP', label: 'OP 2', song: 'Dark Crow', artist: 'MAN WITH A MISSION', year: 2019, color: '#78350f', q: 'Dark Crow MAN WITH A MISSION' },
  { id: 'bt_vinland_op4', anime: 'Vinland Saga', aliases: ['vinland'], anilistId: 136430, kind: 'OP', label: 'OP 4', song: 'Paradox', artist: 'Survive Said The Prophet', year: 2023, color: '#92400e', q: 'Paradox Survive Said The Prophet' },
  { id: 'bt_sxf_op2', anime: 'Spy x Family', aliases: ['sxf'], anilistId: 142838, kind: 'OP', label: 'OP 2', song: 'SOUVENIR', artist: 'BUMP OF CHICKEN', year: 2022, color: '#0f766e', q: 'SOUVENIR BUMP OF CHICKEN' },
  { id: 'bt_sxf_ed3', anime: 'Spy x Family', aliases: ['sxf'], anilistId: 158927, kind: 'ED', label: 'ED 3', song: 'Todome no Ichigeki', artist: 'Vaundy', year: 2023, color: '#115e59', q: 'Todome no Ichigeki Vaundy' },
  { id: 'bt_kaguya_op3', anime: 'Kaguya-sama: Love Is War', aliases: ['kaguya'], anilistId: 125367, kind: 'OP', label: 'OP 3', song: 'GIRI GIRI', artist: 'Masayuki Suzuki', year: 2022, color: '#be123c', q: 'GIRI GIRI Masayuki Suzuki' },
  { id: 'bt_kaguya_ed2', anime: 'Kaguya-sama: Love Is War', aliases: ['kaguya'], anilistId: 101921, kind: 'ED', label: 'ED 2', song: 'Chikatto Chika Chika', artist: 'Konomi Kohara', year: 2019, color: '#ec4899', q: 'Chikatto Chika Chika' },
  { id: 'bt_kaguya_ed3', anime: 'Kaguya-sama: Love Is War', aliases: ['kaguya'], anilistId: 112641, kind: 'ED', label: 'S2 ED', song: 'Kaze ni Fukarete', artist: 'Haruka Fukuhara', year: 2020, color: '#db2777', q: 'Kaze ni Fukarete Haruka Fukuhara' },
  { id: 'bt_mob_op3', anime: 'Mob Psycho 100', aliases: ['mob'], anilistId: 140439, kind: 'OP', label: 'OP 3', song: '1', artist: 'MOB CHOIR', year: 2022, color: '#0d9488', q: '1 MOB CHOIR' },
  { id: 'bt_drstone_op2', anime: 'Dr. Stone', aliases: ['senku'], anilistId: 105333, kind: 'OP', label: 'OP 2', song: 'Sangenshoku', artist: 'PELICAN FANCLUB', year: 2019, color: '#059669', q: 'Sangenshoku PELICAN FANCLUB' },
  { id: 'bt_drstone_op3', anime: 'Dr. Stone', aliases: ['senku'], anilistId: 113936, kind: 'OP', label: 'OP 3', song: 'Rakuen', artist: 'Fujifabric', year: 2021, color: '#10b981', q: 'Rakuen Fujifabric' },
  { id: 'bt_bluelock_op2', anime: 'Blue Lock', aliases: ['bluelock'], anilistId: 137822, kind: 'OP', label: 'OP 2', song: 'Judgement', artist: 'ASH DA HERO', year: 2023, color: '#2563eb', q: 'Judgement ASH DA HERO' },
  { id: 'bt_bocchi_ost', anime: 'Bocchi the Rock!', aliases: ['bocchi'], anilistId: 130003, kind: 'OST', label: 'Insert', song: 'Guitar, Loneliness and Blue Planet', artist: 'kessoku band', year: 2022, color: '#db2777', q: 'Guitar Loneliness and Blue Planet kessoku band' },
  { id: 'bt_bocchi_ost2', anime: 'Bocchi the Rock!', aliases: ['bocchi'], anilistId: 130003, kind: 'OST', label: 'Insert', song: 'If I could be a constellation', artist: 'kessoku band', year: 2022, color: '#be185d', q: 'Seiza ni Naretara kessoku band' },
  { id: 'bt_steins_ed1', anime: 'Steins;Gate', aliases: ['sg'], anilistId: 9253, kind: 'ED', label: 'ED 1', song: 'Toki Tsukasadoru Juuni no Meiyaku', artist: 'Yui Sakakibara', year: 2011, color: '#334155', q: 'Toki Tsukasadoru Juuni no Meiyaku' },
  { id: 'bt_steins_ost', anime: 'Steins;Gate', aliases: ['sg'], anilistId: 9253, kind: 'OST', label: 'OST', song: 'Gate of Steiner', artist: 'Takeshi Abo', year: 2011, color: '#475569', q: 'Gate of Steiner Takeshi Abo' },
  { id: 'bt_madeinabyss_op1', anime: 'Made in Abyss', aliases: ['mia'], anilistId: 97986, kind: 'OP', label: 'OP 1', song: 'Deep in Abyss', artist: 'Miyu Tomita', year: 2017, color: '#065f46', q: 'Deep in Abyss Miyu Tomita' },
  { id: 'bt_madeinabyss_ost', anime: 'Made in Abyss', aliases: ['mia'], anilistId: 97986, kind: 'OST', label: 'OST', song: 'Hanezeve Caradhina', artist: 'Kevin Penkin', year: 2017, color: '#047857', q: 'Hanezeve Caradhina Kevin Penkin' },
  { id: 'bt_86_ost', anime: '86 EIGHTY-SIX', aliases: ['86'], anilistId: 116589, kind: 'ED', label: 'ED 1', song: 'Avid', artist: 'SawanoHiroyuki[nZk]', year: 2021, color: '#1e293b', q: 'Avid SawanoHiroyuki mizuki' },
  { id: 'bt_86_ed2', anime: '86 EIGHTY-SIX', aliases: ['86'], anilistId: 131586, kind: 'ED', label: 'ED 2', song: 'Alchemilla', artist: 'Regal Lily', year: 2021, color: '#334155', q: 'Alchemilla Regal Lily' },
  { id: 'bt_summertime_op1', anime: 'Summer Time Rendering', aliases: ['str'], anilistId: 129201, kind: 'OP', label: 'OP 1', song: 'Hoshi ga Oyogu', artist: 'Macaroni Empitsu', year: 2022, color: '#0369a1', q: 'Hoshi ga Oyogu Macaroni Empitsu' },
  { id: 'bt_linkclick_op1', anime: 'Link Click', aliases: ['shiguang dailiren'], anilistId: 126403, kind: 'OP', label: 'OP 1', song: 'Dive Back In Time', artist: 'Bai Sha JAWS', year: 2021, color: '#1e293b', q: 'Dive Back In Time Bai Sha JAWS' },
  { id: 'bt_linkclick_ed1', anime: 'Link Click', aliases: ['shiguang dailiren'], anilistId: 126403, kind: 'ED', label: 'ED 1', song: 'OverThink', artist: 'Fan Ka', year: 2021, color: '#0f172a', q: 'OverThink Fan Ka' },
  { id: 'bt_vivy_op1', anime: "Vivy: Fluorite Eye's Song", aliases: ['vivy'], anilistId: 128546, kind: 'OP', label: 'OP 1', song: 'Sing My Pleasure', artist: 'Vivy (Kairi Yagi)', year: 2021, color: '#0284c7', q: 'Sing My Pleasure Vivy' },
  { id: 'bt_dorohedoro_op1', anime: 'Dorohedoro', aliases: ['dorohedoro'], anilistId: 105228, kind: 'OP', label: 'OP 1', song: 'Welcome to Chaos', artist: '(K)NoW_NAME', year: 2020, color: '#3f6212', q: 'Welcome to Chaos KNoW NAME' },
  { id: 'bt_beastars_op1', anime: 'Beastars', aliases: ['beastars'], anilistId: 107660, kind: 'OP', label: 'OP 1', song: 'Wild Side', artist: 'ALI', year: 2019, color: '#365314', q: 'Wild Side ALI' },
  { id: 'bt_cyberpunk_ed1', anime: 'Cyberpunk: Edgerunners', aliases: ['cyberpunk'], anilistId: 120377, kind: 'ED', label: 'ED 1', song: 'Let You Down', artist: 'Dawid Podsiadło', year: 2022, color: '#ca8a04', q: 'Let You Down Dawid Podsiadlo' },
  { id: 'bt_devilman_op1', anime: 'Devilman Crybaby', aliases: ['devilman'], anilistId: 98460, kind: 'OP', label: 'OP 1', song: 'MAN HUMAN', artist: 'Denki Groove', year: 2018, color: '#7f1d1d', q: 'MAN HUMAN Denki Groove' },
  { id: 'bt_lycoris_op1', anime: 'Lycoris Recoil', aliases: ['lycoreco'], anilistId: 143270, kind: 'OP', label: 'OP 1', song: 'ALIVE', artist: 'ClariS', year: 2022, color: '#dc2626', q: 'ALIVE ClariS' },
  { id: 'bt_lycoris_ed1', anime: 'Lycoris Recoil', aliases: ['lycoreco'], anilistId: 143270, kind: 'ED', label: 'ED 1', song: 'Hana no Tou', artist: 'Sayuri', year: 2022, color: '#be123c', q: 'Hana no Tou Sayuri' },
  { id: 'bt_dangers_op2', anime: 'The Dangers in My Heart', aliases: ['bokuyaba'], anilistId: 166216, kind: 'OP', label: 'OP 2', song: 'Boku wa...', artist: 'Atarayo', year: 2024, color: '#ec4899', q: 'Boku wa Atarayo' },
  { id: 'bt_dressup_op1', anime: 'My Dress-Up Darling', aliases: ['bisque doll'], anilistId: 132405, kind: 'OP', label: 'OP 1', song: 'Sansan Days', artist: 'Spira Spica', year: 2022, color: '#f472b6', q: 'Sansan Days Spira Spica' },
  { id: 'bt_quint_op1', anime: 'The Quintessential Quintuplets', aliases: ['gotoubun'], anilistId: 103572, kind: 'OP', label: 'OP 1', song: 'Gotoubun no Kimochi', artist: 'Nakanoke no Itsutsugo', year: 2019, color: '#fb7185', q: 'Gotoubun no Kimochi' },
  { id: 'bt_rentagf_op1', anime: 'Rent-a-Girlfriend', aliases: ['kanokari'], anilistId: 113813, kind: 'OP', label: 'OP 1', song: 'Centimeter', artist: 'the peggies', year: 2020, color: '#f43f5e', q: 'Centimeter the peggies' },
  { id: 'bt_bunny_ed1', anime: 'Rascal Does Not Dream of Bunny Girl Senpai', aliases: ['aobuta'], anilistId: 101291, kind: 'ED', label: 'ED 1', song: 'Fukashigi no Carte', artist: 'Asami Seto', year: 2018, color: '#1d4ed8', q: 'Fukashigi no Carte' },
  { id: 'bt_fruitsbasket_op1', anime: 'Fruits Basket', aliases: ['furuba'], anilistId: 105334, kind: 'OP', label: 'OP 1', song: 'Again', artist: 'Beverly', year: 2019, color: '#0ea5e9', q: 'Again Beverly' },
  { id: 'bt_wotakoi_op1', anime: 'Wotakoi: Love is Hard for Otaku', aliases: ['wotakoi'], anilistId: 99578, kind: 'OP', label: 'OP 1', song: 'Fiction', artist: 'sumika', year: 2018, color: '#ec4899', q: 'Fiction sumika' },
  { id: 'bt_oregairu_op1', anime: 'My Teen Romantic Comedy SNAFU', aliases: ['oregairu'], anilistId: 14813, kind: 'OP', label: 'OP 1', song: 'Yukitoki', artist: 'yanaginagi', year: 2013, color: '#38bdf8', q: 'Yukitoki yanaginagi' },
  { id: 'bt_clannad_op2', anime: 'Clannad', aliases: ['clannad after story'], anilistId: 4181, kind: 'OP', label: 'After Story OP', song: 'Toki wo Kizamu Uta', artist: 'Lia', year: 2008, color: '#f472b6', q: 'Toki wo Kizamu Uta Lia' },
  { id: 'bt_clannad_ed1', anime: 'Clannad', aliases: ['clannad'], anilistId: 2167, kind: 'ED', label: 'ED 1', song: 'Dango Daikazoku', artist: 'Chata', year: 2007, color: '#fbbf24', q: 'Dango Daikazoku Chata' },
  { id: 'bt_angelbeats_op1', anime: 'Angel Beats!', aliases: ['angel beats'], anilistId: 6547, kind: 'OP', label: 'OP 1', song: 'My Soul, Your Beats!', artist: 'Lia', year: 2010, color: '#0284c7', q: 'My Soul Your Beats Lia' },
  { id: 'bt_madoka_op1', anime: 'Puella Magi Madoka Magica', aliases: ['madoka'], anilistId: 9756, kind: 'OP', label: 'OP 1', song: 'Connect', artist: 'ClariS', year: 2011, color: '#ec4899', q: 'Connect ClariS' },
  { id: 'bt_madoka_ed1', anime: 'Puella Magi Madoka Magica', aliases: ['madoka'], anilistId: 9756, kind: 'ED', label: 'ED 1', song: 'Magia', artist: 'Kalafina', year: 2011, color: '#581c87', q: 'Magia Kalafina' },
  { id: 'bt_psychopass_op1', anime: 'Psycho-Pass', aliases: ['psycho pass'], anilistId: 13601, kind: 'OP', label: 'OP 1', song: 'abnormalize', artist: 'Ling tosite sigure', year: 2012, color: '#0f766e', q: 'abnormalize Ling tosite sigure' },
  { id: 'bt_psychopass_ed1', anime: 'Psycho-Pass', aliases: ['psycho pass'], anilistId: 13601, kind: 'ED', label: 'ED 1', song: 'Namae no Nai Kaibutsu', artist: 'EGOIST', year: 2012, color: '#115e59', q: 'Namae no Nai Kaibutsu EGOIST' },
  { id: 'bt_bungo_op1', anime: 'Bungo Stray Dogs', aliases: ['bsd'], anilistId: 21311, kind: 'OP', label: 'OP 1', song: 'TRASH CANDY', artist: 'GRANRODEO', year: 2016, color: '#b45309', q: 'TRASH CANDY GRANRODEO' },
  { id: 'bt_bungo_op3', anime: 'Bungo Stray Dogs', aliases: ['bsd'], anilistId: 103223, kind: 'OP', label: 'OP 3', song: 'Setsuna no Ai', artist: 'GRANRODEO', year: 2019, color: '#92400e', q: 'Setsuna no Ai GRANRODEO' },
  { id: 'bt_assclass_op1', anime: 'Assassination Classroom', aliases: ['assclass'], anilistId: 20755, kind: 'OP', label: 'OP 1', song: 'Seishun Satsubatsuron', artist: '3-nen E-gumi Utatan', year: 2015, color: '#eab308', q: 'Seishun Satsubatsuron' },
  { id: 'bt_assclass_op4', anime: 'Assassination Classroom', aliases: ['assclass'], anilistId: 21170, kind: 'OP', label: 'OP 4', song: 'Bye Bye YESTERDAY', artist: '3-nen E-gumi Utatan', year: 2016, color: '#ca8a04', q: 'Bye Bye YESTERDAY 3-nen' },
  { id: 'bt_sds_op1', anime: 'The Seven Deadly Sins', aliases: ['sds', 'nanatsu'], anilistId: 20789, kind: 'OP', label: 'OP 1', song: 'Netsujou no Spectrum', artist: 'Ikimonogakari', year: 2014, color: '#dc2626', q: 'Netsujou no Spectrum Ikimonogakari' },
  { id: 'bt_akame_op1', anime: 'Akame ga Kill!', aliases: ['akame'], anilistId: 20613, kind: 'OP', label: 'OP 1', song: 'Skyreach', artist: 'Sora Amamiya', year: 2014, color: '#991b1b', q: 'Skyreach Sora Amamiya' },
  { id: 'bt_akame_op2', anime: 'Akame ga Kill!', aliases: ['akame'], anilistId: 20613, kind: 'OP', label: 'OP 2', song: 'Liar Mask', artist: 'Rika Mayama', year: 2014, color: '#7f1d1d', q: 'Liar Mask Rika Mayama' },
  { id: 'bt_blueexorcist_op1', anime: 'Blue Exorcist', aliases: ['ao no exorcist'], anilistId: 9919, kind: 'OP', label: 'OP 1', song: 'CORE PRIDE', artist: 'UVERworld', year: 2011, color: '#2563eb', q: 'CORE PRIDE UVERworld' },
  { id: 'bt_konosuba_op2', anime: 'KONOSUBA', aliases: ['konosuba'], anilistId: 21699, kind: 'OP', label: 'OP 2', song: 'TOMORROW', artist: 'Machico', year: 2017, color: '#0ea5e9', q: 'TOMORROW Machico' },
  { id: 'bt_slime_op1', anime: 'That Time I Got Reincarnated as a Slime', aliases: ['tensura', 'slime'], anilistId: 101280, kind: 'OP', label: 'OP 1', song: 'Nameless Story', artist: 'Takuma Terashima', year: 2018, color: '#06b6d4', q: 'Nameless Story Takuma Terashima' },
  { id: 'bt_shieldhero_op1', anime: 'The Rising of the Shield Hero', aliases: ['shield hero'], anilistId: 99263, kind: 'OP', label: 'OP 1', song: 'RISE', artist: 'MADKID', year: 2019, color: '#15803d', q: 'RISE MADKID' },
  { id: 'bt_fatestay_op2', anime: 'Fate/stay night: Unlimited Blade Works', aliases: ['fate ubw'], anilistId: 20792, kind: 'OP', label: 'OP 2', song: 'Brave Shine', artist: 'Aimer', year: 2015, color: '#b91c1c', q: 'Brave Shine Aimer' },
  { id: 'bt_guiltycrown_op1', anime: 'Guilty Crown', aliases: ['guilty crown'], anilistId: 10793, kind: 'OP', label: 'OP 1', song: 'My Dearest', artist: 'supercell', year: 2011, color: '#e11d48', q: 'My Dearest supercell' },
  { id: 'bt_terror_op1', anime: 'Terror in Resonance', aliases: ['zankyou no terror'], anilistId: 20661, kind: 'OP', label: 'OP 1', song: 'Trigger', artist: 'Yuuki Ozaki', year: 2014, color: '#475569', q: 'Trigger Yuuki Ozaki' },
  { id: 'bt_deathparade_op1', anime: 'Death Parade', aliases: ['death parade'], anilistId: 20931, kind: 'OP', label: 'OP 1', song: 'Flyers', artist: 'BRADIO', year: 2015, color: '#6d28d9', q: 'Flyers BRADIO' },
  { id: 'bt_kuroko_op1', anime: "Kuroko's Basketball", aliases: ['kuroko', 'knb'], anilistId: 11771, kind: 'OP', label: 'OP 1', song: 'Can Do', artist: 'GRANRODEO', year: 2012, color: '#2563eb', q: 'Can Do GRANRODEO' },
  { id: 'bt_kuroko_op3', anime: "Kuroko's Basketball", aliases: ['kuroko'], anilistId: 16894, kind: 'OP', label: 'OP 3', song: 'The Other self', artist: 'GRANRODEO', year: 2013, color: '#1d4ed8', q: 'The Other self GRANRODEO' },
  { id: 'bt_yuri_op1', anime: 'Yuri!!! on ICE', aliases: ['yuri on ice'], anilistId: 21709, kind: 'OP', label: 'OP 1', song: 'History Maker', artist: 'DEAN FUJIOKA', year: 2016, color: '#0284c7', q: 'History Maker DEAN FUJIOKA' },
  { id: 'bt_foodwars_op1', anime: 'Food Wars!', aliases: ['shokugeki no soma'], anilistId: 20923, kind: 'OP', label: 'OP 1', song: 'Kibou no Uta', artist: 'Ultra Tower', year: 2015, color: '#dc2626', q: 'Kibou no Uta Ultra Tower' },
  { id: 'bt_saiki_op2', anime: 'The Disastrous Life of Saiki K.', aliases: ['saiki k'], anilistId: 21804, kind: 'OP', label: 'OP 2', song: 'Sai-Sai-Saikouchou!', artist: 'Dempagumi.inc', year: 2016, color: '#ec4899', q: 'Sai Sai Saikouchou Dempagumi' },
  { id: 'bt_grandblue_op1', anime: 'Grand Blue', aliases: ['grand blue'], anilistId: 100922, kind: 'OP', label: 'OP 1', song: 'Grand Blue', artist: 'Shonan no Kaze', year: 2018, color: '#0ea5e9', q: 'Grand Blue Shonan no Kaze' },
  { id: 'bt_paripi_op1', anime: 'Ya Boy Kongming!', aliases: ['paripi koumei'], anilistId: 141774, kind: 'OP', label: 'OP 1', song: 'Chitty Chitty Bang Bang', artist: 'QUEENDOM', year: 2022, color: '#f59e0b', q: 'Chitty Chitty Bang Bang QUEENDOM' },
  { id: 'bt_hellsparadise_op1', anime: "Hell's Paradise", aliases: ['jigokuraku'], anilistId: 128893, kind: 'OP', label: 'OP 1', song: 'WORK', artist: 'millennium parade × Sheena Ringo', year: 2023, color: '#be123c', q: 'WORK millennium parade Sheena Ringo' },
  { id: 'bt_windbreaker_op1', anime: 'WIND BREAKER', aliases: ['wind breaker'], anilistId: 163270, kind: 'OP', label: 'OP 1', song: 'Zettai Reido', artist: 'natori', year: 2024, color: '#059669', q: 'Absolute Zero natori' },
  { id: 'bt_dandadan_ed1', anime: 'Dandadan', aliases: ['dan da dan'], anilistId: 171018, kind: 'ED', label: 'ED 1', song: 'TAIDADA', artist: 'ZUTOMAYO', year: 2024, color: '#991b1b', q: 'TAIDADA ZUTOMAYO' },
  { id: 'bt_sakamoto_op1', anime: 'SAKAMOTO DAYS', aliases: ['sakamoto days'], anilistId: 177709, kind: 'OP', label: 'OP 1', song: 'Run SAKAMOTO Run', artist: 'Vaundy', year: 2025, color: '#ea580c', q: 'Hashire SAKAMOTO Vaundy' },
  { id: 'bt_gachiakuta_op1', anime: 'Gachiakuta', aliases: ['gachiakuta'], anilistId: 178025, kind: 'OP', label: 'OP 1', song: 'HUGs', artist: 'Paledusk', year: 2025, color: '#18181b', q: 'HUGs Paledusk' },
  { id: 'bt_bluebox_op1', anime: 'Blue Box', aliases: ['ao no hako'], anilistId: 170942, kind: 'OP', label: 'OP 1', song: 'Same Blue', artist: 'Official HIGE DANdism', year: 2024, color: '#2563eb', q: 'Same Blue Official HIGE DANdism' },
  { id: 'bt_shangrila_op1', anime: 'Shangri-La Frontier', aliases: ['slf'], anilistId: 151970, kind: 'OP', label: 'OP 1', song: 'BROKEN GAMES', artist: 'FZMZ', year: 2023, color: '#0ea5e9', q: 'BROKEN GAMES FZMZ' },
  { id: 'bt_undead_op1', anime: 'Undead Unluck', aliases: ['undead unluck'], anilistId: 154116, kind: 'OP', label: 'OP 1', song: '01', artist: 'Queen Bee', year: 2023, color: '#dc2626', q: '01 Queen Bee' },
  { id: 'bt_pluto_ost', anime: 'Pluto', aliases: ['pluto'], anilistId: 99088, kind: 'OST', label: 'OST', song: 'Gesicht', artist: 'Yugo Kanno', year: 2023, color: '#334155', q: 'Gesicht Yugo Kanno' },
  { id: 'bt_spirited_ost', anime: 'Spirited Away', aliases: ['chihiro', 'ghibli'], anilistId: 199, kind: 'OST', label: 'Ghibli OST', song: "One Summer's Day", artist: 'Joe Hisaishi', year: 2001, color: '#0f766e', q: 'One Summers Day Joe Hisaishi' },
  { id: 'bt_howl_ost', anime: "Howl's Moving Castle", aliases: ['howl', 'ghibli'], anilistId: 431, kind: 'OST', label: 'Ghibli OST', song: 'Merry-Go-Round of Life', artist: 'Joe Hisaishi', year: 2004, color: '#0284c7', q: 'Merry-Go-Round of Life Joe Hisaishi' },
  { id: 'bt_totoro_ost', anime: 'My Neighbor Totoro', aliases: ['totoro', 'ghibli'], anilistId: 523, kind: 'OST', label: 'Ghibli OST', song: 'The Path of the Wind', artist: 'Joe Hisaishi', year: 1988, color: '#15803d', q: 'Path of the Wind Joe Hisaishi' },
  { id: 'bt_mononoke_ost', anime: 'Princess Mononoke', aliases: ['mononoke', 'ghibli'], anilistId: 164, kind: 'OST', label: 'Ghibli OST', song: 'Ashitaka and San', artist: 'Joe Hisaishi', year: 1997, color: '#166534', q: 'Ashitaka and San Joe Hisaishi' },
  { id: 'bt_suzume_ost', anime: 'Suzume', aliases: ['suzume'], anilistId: 142770, kind: 'OST', label: 'OST', song: 'Suzume', artist: 'RADWIMPS feat. toaka', year: 2022, color: '#2563eb', q: 'Suzume RADWIMPS toaka' },
  { id: 'bt_weathering_ost', anime: 'Weathering With You', aliases: ['tenki no ko'], anilistId: 106286, kind: 'OST', label: 'OST', song: 'Grand Escape', artist: 'RADWIMPS', year: 2019, color: '#0ea5e9', q: 'Grand Escape RADWIMPS' },
  { id: 'bt_silentvoice_ost', anime: 'A Silent Voice', aliases: ['koe no katachi'], anilistId: 20954, kind: 'OST', label: 'OST', song: 'lit (var)', artist: 'kensuke ushio', year: 2016, color: '#38bdf8', q: 'lit var kensuke ushio' },
  { id: 'bt_yyh_op1', anime: 'Yu Yu Hakusho', aliases: ['yyh'], anilistId: 392, kind: 'OP', label: 'OP 1', song: 'Smile Bomb', artist: 'Matsuko Mawatari', year: 1992, color: '#16a34a', q: 'Hohoemi no Bakudan Matsuko Mawatari' },
  { id: 'bt_inuyasha_op1', anime: 'Inuyasha', aliases: ['inuyasha'], anilistId: 249, kind: 'OP', label: 'OP 1', song: 'CHANGE THE WORLD', artist: 'V6', year: 2000, color: '#dc2626', q: 'CHANGE THE WORLD Inuyasha' },
  { id: 'bt_sailormoon_op1', anime: 'Sailor Moon', aliases: ['sailor moon'], anilistId: 530, kind: 'OP', label: 'OP 1', song: 'Moonlight Densetsu', artist: 'DALI', year: 1992, color: '#ec4899', q: 'Moonlight Densetsu DALI' },
  { id: 'bt_slamdunk_op1', anime: 'Slam Dunk', aliases: ['slam dunk'], anilistId: 170, kind: 'OP', label: 'OP 1', song: 'Kimi ga Suki da to Sakebitai', artist: 'BAAD', year: 1993, color: '#dc2626', q: 'Kimi ga Suki da to Sakebitai BAAD' },
  { id: 'bt_conan_ost', anime: 'Detective Conan', aliases: ['conan'], anilistId: 235, kind: 'OST', label: 'OST', song: 'Main Theme', artist: 'Katsuo Ono', year: 1996, color: '#1d4ed8', q: 'Detective Conan Main Theme Katsuo Ono' },
  { id: 'bt_pokemon_op1', anime: 'Pokémon', aliases: ['pokemon'], anilistId: 527, kind: 'OP', label: 'OP 1', song: 'Pokémon Theme', artist: 'Jason Paige', year: 1997, color: '#eab308', q: 'Pokemon Theme Jason Paige' },
  { id: 'bt_digimon_op1', anime: 'Digimon Adventure', aliases: ['digimon'], anilistId: 552, kind: 'OP', label: 'OP 1', song: 'Butter-Fly', artist: 'Koji Wada', year: 1999, color: '#0284c7', q: 'Butter-Fly Koji Wada' },
  { id: 'bt_dbs_op2', anime: 'Dragon Ball Super', aliases: ['dbs'], anilistId: 21175, kind: 'OP', label: 'OP 2', song: 'Limit-Break x Survivor', artist: 'Kiyoshi Hikawa', year: 2017, color: '#ea580c', q: 'Limit Break x Survivor Kiyoshi Hikawa' },
  { id: 'bt_flcl_ost', anime: 'FLCL', aliases: ['fooly cooly'], anilistId: 227, kind: 'ED', label: 'ED 1', song: 'Ride on Shooting Star', artist: 'the pillows', year: 2000, color: '#f97316', q: 'Ride on Shooting Star the pillows' },
  { id: 'bt_baccano_op1', anime: 'Baccano!', aliases: ['baccano'], anilistId: 2251, kind: 'OP', label: 'OP 1', song: "Gun's & Roses", artist: 'Paradise Lunch', year: 2007, color: '#7c2d12', q: 'Guns and Roses Paradise Lunch' },
  { id: 'bt_durarara_op1', anime: 'Durarara!!', aliases: ['drrr'], anilistId: 6746, kind: 'OP', label: 'OP 1', song: 'Uragiri no Yuuyake', artist: 'THEATRE BROOK', year: 2010, color: '#d97706', q: 'Uragiri no Yuuyake THEATRE BROOK' },
  { id: 'bt_elfenlied_op1', anime: 'Elfen Lied', aliases: ['elfen lied'], anilistId: 226, kind: 'OP', label: 'OP 1', song: 'Lilium', artist: 'Kumiko Noma', year: 2004, color: '#7f1d1d', q: 'Lilium Elfen Lied' },
  { id: 'bt_berserk_op1', anime: 'Berserk (1997)', aliases: ['berserk'], anilistId: 33, kind: 'OST', label: 'OST', song: 'Guts Theme', artist: 'Susumu Hirasawa', year: 1997, color: '#18181b', q: 'Gatsu Susumu Hirasawa' },
  { id: 'bt_trigun_op1', anime: 'Trigun', aliases: ['trigun'], anilistId: 6, kind: 'OP', label: 'OP 1', song: 'H.T.', artist: 'Tsuneo Imahori', year: 1998, color: '#dc2626', q: 'H.T. Tsuneo Imahori' },
  { id: 'bt_hellsing_op1', anime: 'Hellsing', aliases: ['hellsing'], anilistId: 270, kind: 'OP', label: 'OP 1', song: 'Logos Naki World', artist: 'Yasushi Ishii', year: 2001, color: '#7f1d1d', q: 'Logos Naki World Yasushi Ishii' },
  { id: 'bt_ergoproxy_ed1', anime: 'Ergo Proxy', aliases: ['ergo proxy'], anilistId: 790, kind: 'ED', label: 'ED 1', song: 'Paranoid Android', artist: 'Radiohead', year: 2006, color: '#18181b', q: 'Paranoid Android Radiohead' },
  { id: 'bt_blacklagoon_op1', anime: 'Black Lagoon', aliases: ['black lagoon'], anilistId: 889, kind: 'OP', label: 'OP 1', song: 'Red Fraction', artist: 'MELL', year: 2006, color: '#991b1b', q: 'Red Fraction MELL' },
  { id: 'bt_spicewolf_op1', anime: 'Spice and Wolf', aliases: ['spice and wolf'], anilistId: 2966, kind: 'OP', label: 'OP 1', song: 'Tabi no Tochuu', artist: 'Natsumi Kiyoura', year: 2008, color: '#b45309', q: 'Tabi no Tochuu Natsumi Kiyoura' },
  { id: 'bt_nichijou_op1', anime: 'Nichijou', aliases: ['nichijou'], anilistId: 10165, kind: 'OP', label: 'OP 1', song: 'Hyadain no Kakakata Kataomoi-C', artist: 'Hyadain', year: 2011, color: '#f59e0b', q: 'Hyadain no Kakakata Kataomoi' },
  { id: 'bt_haruhi_ost', anime: 'The Melancholy of Haruhi Suzumiya', aliases: ['haruhi'], anilistId: 849, kind: 'OST', label: 'Insert', song: 'God knows...', artist: 'Aya Hirano', year: 2006, color: '#eab308', q: 'God knows Aya Hirano' },
  { id: 'bt_lucky_op1', anime: 'Lucky Star', aliases: ['lucky star'], anilistId: 1887, kind: 'OP', label: 'OP 1', song: 'Motteke! Sailor Fuku', artist: 'Aya Hirano', year: 2007, color: '#ec4899', q: 'Motteke Sailor Fuku' },
  { id: 'bt_kon_ed1', anime: 'K-ON!', aliases: ['k-on'], anilistId: 5680, kind: 'ED', label: 'ED 1', song: "Don't say lazy", artist: 'Sakurakou K-ON Bu', year: 2009, color: '#be185d', q: 'Dont say lazy K-ON' },
  { id: 'bt_ouran_op1', anime: 'Ouran High School Host Club', aliases: ['ouran'], anilistId: 853, kind: 'OP', label: 'OP 1', song: 'Sakura Kiss', artist: 'Chieko Kawabe', year: 2006, color: '#f472b6', q: 'Sakura Kiss Chieko Kawabe' },
  { id: 'bt_champloo_ed1', anime: 'Samurai Champloo', aliases: ['champloo'], anilistId: 205, kind: 'ED', label: 'ED 1', song: 'Shiki no Uta', artist: 'MINMI', year: 2004, color: '#92400e', q: 'Shiki no Uta MINMI' },
  { id: 'bt_bebop_ed1', anime: 'Cowboy Bebop', aliases: ['bebop'], anilistId: 1, kind: 'ED', label: 'ED 1', song: 'The Real Folk Blues', artist: 'Seatbelts', year: 1998, color: '#78350f', q: 'The Real Folk Blues SEATBELTS' },
  { id: 'bt_eva_ed1', anime: 'Neon Genesis Evangelion', aliases: ['eva'], anilistId: 30, kind: 'ED', label: 'ED 1', song: 'Fly Me to the Moon', artist: 'CLAIRE', year: 1995, color: '#581c87', q: 'Fly Me to the Moon CLAIRE' }
];

// Unique anime choices for autocomplete (deduplicated so a user can pick the anime title cleanly)
export const BLINDTEST_ANIME_CHOICES = (() => {
  const map = new Map();
  BLINDTEST_CATALOG.forEach((tr) => {
    const key = norm(tr.anime);
    if (!map.has(key)) {
      map.set(key, {
        key,
        anime: tr.anime,
        aliases: [...new Set([tr.anime, ...(tr.aliases || [])])],
        year: tr.year,
        color: tr.color,
        anilistId: tr.anilistId
      });
    } else {
      const cur = map.get(key);
      cur.year = Math.min(cur.year, tr.year);
      (tr.aliases || []).forEach((a) => {
        if (!cur.aliases.includes(a)) cur.aliases.push(a);
      });
    }
  });
  return [...map.values()].sort((a, b) => a.anime.localeCompare(b.anime));
})();

export function getBlindTestPool(packKey, personalItems = []) {
  if (packKey === 'op') return BLINDTEST_CATALOG.filter((t) => t.kind === 'OP');
  if (packKey === 'ed') return BLINDTEST_CATALOG.filter((t) => t.kind === 'ED' || t.kind === 'OST');
  if (packKey === 'personal') {
    if (!Array.isArray(personalItems) || !personalItems.length) return [];
    const idSet = new Set(personalItems.map((x) => Number(x.anilistId)).filter(Boolean));
    const titleSet = new Set();
    personalItems.forEach((x) => {
      if (x.title) titleSet.add(norm(x.title));
      (x.aliases || []).forEach((a) => titleSet.add(norm(a)));
    });
    return BLINDTEST_CATALOG.filter((tr) => {
      if (tr.anilistId && idSet.has(Number(tr.anilistId))) return true;
      const nt = norm(tr.anime);
      if (titleSet.has(nt)) return true;
      // Match franchise prefix (e.g. "Attack on Titan" matches "Attack on Titan Season 2")
      for (const ut of titleSet) {
        if (nt.length >= 5 && (ut.startsWith(nt) || nt.startsWith(ut) && ut.length >= 5)) return true;
      }
      return false;
    });
  }
  return BLINDTEST_CATALOG;
}

export function isSameAnimeAnswer(track, guessAnime) {
  if (!track || !guessAnime) return false;
  return norm(track.anime) === norm(guessAnime);
}

const COVER_PENALTY_RE = /\b(karaoke|instrumental|8[\s-]?bit|lullaby|music box|piano cover|piano version|tribute|originally performed|in the style of|ringtone|nightcore|sped up|slowed|lo[\s-]?fi|acoustic cover|guitar cover|violin cover|remix)\b/i;

function safeHttpUrl(raw) {
  if (!raw || typeof raw !== 'string') return '';
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : '';
  } catch {
    return '';
  }
}

export async function resolveTrackPreview(track) {
  if (!track) return null;
  if (memCache.has(track.id)) return memCache.get(track.id);

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 7500);
  try {
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(track.q || `${track.song} ${track.artist}`)}&media=music&entity=song&limit=6`;
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) return null;
    const json = await res.json();
    const results = (json?.results || []).filter((r) => r && safeHttpUrl(r.previewUrl));
    if (!results.length) {
      persistPreview(track.id, null);
      return null;
    }

    const wantArtist = norm(track.artist);
    const wantSong = norm(track.song);

    let best = results[0];
    let bestScore = -999;
    for (const r of results) {
      let sc = 0;
      const rTrack = String(r.trackName || '');
      const rArtist = String(r.artistName || '');
      const nTrack = norm(rTrack);
      const nArtist = norm(rArtist);

      if (nTrack === wantSong) sc += 40;
      else if (nTrack.includes(wantSong) || wantSong.includes(nTrack)) sc += 22;

      if (nArtist.includes(wantArtist) || wantArtist.includes(nArtist)) sc += 35;
      if (COVER_PENALTY_RE.test(rTrack) || COVER_PENALTY_RE.test(rArtist) || COVER_PENALTY_RE.test(r.collectionName || '')) {
        sc -= 60;
      }
      if (sc > bestScore) {
        bestScore = sc;
        best = r;
      }
    }

    const artwork = safeHttpUrl(String(best.artworkUrl100 || '').replace('100x100bb', '600x600bb'));
    const resolved = {
      previewUrl: safeHttpUrl(best.previewUrl),
      artwork,
      trackName: best.trackName || track.song,
      artistName: best.artistName || track.artist,
      trackViewUrl: safeHttpUrl(best.trackViewUrl || '')
    };
    persistPreview(track.id, resolved);
    return resolved;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
