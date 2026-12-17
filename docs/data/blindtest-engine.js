// Kuvio Daily - Blind Test Openings, Endings & OST Engine
// 105+ curated official anime themes (1980s - 2026) resolved via iTunes Search API
// (CORS-enabled, 30s HD AAC .m4a previews, works natively on Chrome, Firefox, Edge & iOS Safari).

const PREVIEW_CACHE_KEY = 'kuvio_bt_previews_v1';
const memCache = new Map();

try {
  const saved = JSON.parse(sessionStorage.getItem(PREVIEW_CACHE_KEY) || '{}');
  Object.entries(saved).forEach(([k, v]) => memCache.set(k, v));
} catch {}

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
  { id: 'bt_gintama_op13', anime: 'Gintama', aliases: ['gintama'], anilistId: 15417, kind: 'OP', label: 'OP 13', song: 'Sakura Mitsutsuki', artist: 'SPYAIR', year: 2013, color: '#f472b6', q: 'Sakura Mitsutsuki SPYAIR' }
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

export async function resolveTrackPreview(track) {
  if (!track) return null;
  if (memCache.has(track.id)) return memCache.get(track.id);

  try {
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(track.q || `${track.song} ${track.artist}`)}&media=music&entity=song&limit=6`;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 7500);
    const res = await fetch(url, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const json = await res.json();
    const results = (json?.results || []).filter((r) => r && r.previewUrl);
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

    const artwork = String(best.artworkUrl100 || '').replace('100x100bb', '600x600bb');
    const resolved = {
      previewUrl: best.previewUrl,
      artwork,
      trackName: best.trackName || track.song,
      artistName: best.artistName || track.artist,
      trackViewUrl: best.trackViewUrl || ''
    };
    persistPreview(track.id, resolved);
    return resolved;
  } catch {
    return null;
  }
}
