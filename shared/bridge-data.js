/**
 * Base curatée des points de reprise exacts « Fin de saison Animé -> Manga / Manhwa / Light Novel ».
 * Clés normalisées (minuscules, sans ponctuation) + saisons numérotées (1, 2, 3...).
 */
export const CURATED_BRIDGES = [
  {
    keys: ['solo leveling', 'ore dake level up na ken'],
    seasons: {
      1: { manga: { chapter: 46, arc: 'Red Gate Arc' }, ln: { volume: 3, chapter: 56 } },
      2: { manga: { chapter: 111, arc: 'Recruitment Arc' }, ln: { volume: 5, chapter: 132 } },
    },
  },
  {
    keys: ['jujutsu kaisen'],
    seasons: {
      1: { manga: { chapter: 64, arc: "Gojo's Past Arc" } },
      2: { manga: { chapter: 138, arc: 'Itadori Extermination Arc' } },
    },
  },
  {
    keys: ['chainsaw man'],
    seasons: {
      1: { manga: { chapter: 39, arc: 'Bomb Girl Arc' } },
    },
  },
  {
    keys: ['frieren', 'sousou no frieren', 'frieren beyond journeys end'],
    seasons: {
      1: { manga: { chapter: 61, arc: 'Continued Northern Travels' } },
    },
  },
  {
    keys: ['dandadan', 'dan da dan'],
    seasons: {
      1: { manga: { chapter: 34, arc: 'Cursed House Arc' } },
    },
  },
  {
    keys: ['demon slayer', 'kimetsu no yaiba'],
    seasons: {
      1: { manga: { chapter: 54, arc: 'Mugen Train Arc' } },
      2: { manga: { chapter: 98, arc: 'Swordsmith Village Arc' } },
      3: { manga: { chapter: 128, arc: 'Hashira Training Arc' } },
      4: { manga: { chapter: 140, arc: 'Infinity Castle Arc' } },
    },
  },
  {
    keys: ['hunter x hunter', 'hunter x hunter 2011'],
    seasons: {
      1: { manga: { chapter: 340, arc: 'Dark Continent Expedition Arc' } },
    },
  },
  {
    keys: ['blue lock', 'bluelock'],
    seasons: {
      1: { manga: { chapter: 95, arc: 'Third Selection Arc' } },
      2: { manga: { chapter: 150, arc: 'Neo Egoist League Arc' } },
    },
  },
  {
    keys: ['oshi no ko'],
    seasons: {
      1: { manga: { chapter: 41, arc: '2.5D Stage Play Arc' } },
      2: { manga: { chapter: 81, arc: 'Mainstay Arc' } },
    },
  },
  {
    keys: ['the apothecary diaries', 'kusuriya no hitorigoto', 'les carnets de lapothicaire'],
    seasons: {
      1: { manga: { chapter: 41 }, ln: { volume: 3, chapter: 1 } },
    },
  },
  {
    keys: ['kaiju no 8', 'kaijuu 8 gou'],
    seasons: {
      1: { manga: { chapter: 39, arc: 'Kaiju Weapon Arc' } },
    },
  },
  {
    keys: ['vinland saga'],
    seasons: {
      1: { manga: { chapter: 55, arc: 'Slave Arc' } },
      2: { manga: { chapter: 101, arc: 'Eastern Expedition Arc' } },
    },
  },
  {
    keys: ['one punch man'],
    seasons: {
      1: { manga: { chapter: 38 } },
      2: { manga: { chapter: 85, arc: 'Monster Association Arc' } },
    },
  },
  {
    keys: ['spy x family'],
    seasons: {
      1: { manga: { chapter: 39 } },
      2: { manga: { chapter: 60 } },
    },
  },
  {
    keys: ['mushoku tensei', 'mushoku tensei jobless reincarnation'],
    seasons: {
      1: { manga: { chapter: 52 }, ln: { volume: 7, chapter: 1 } },
      2: { manga: { chapter: 102 }, ln: { volume: 13, chapter: 1 } },
    },
  },
  {
    keys: ['re zero', 'rezero', 're zero kara hajimeru isekai seikatsu'],
    seasons: {
      1: { ln: { volume: 9, chapter: 4 } },
      2: { ln: { volume: 16, chapter: 1 } },
      3: { ln: { volume: 21, chapter: 1 } },
    },
  },
  {
    keys: ['classroom of the elite', 'youkoso jitsuryoku shijou shugi no kyoushitsu e'],
    seasons: {
      1: { ln: { volume: 4, chapter: 1 } },
      2: { ln: { volume: 8, chapter: 1 } },
      3: { ln: { volume: 12, chapter: 1, arc: 'Year 2 Vol. 1' } },
    },
  },
  {
    keys: ['that time i got reincarnated as a slime', 'tensei shitara slime datta ken', 'tensura'],
    seasons: {
      1: { manga: { chapter: 54 }, ln: { volume: 5, chapter: 1 } },
      2: { manga: { chapter: 87 }, ln: { volume: 7, chapter: 1 } },
      3: { manga: { chapter: 119 }, ln: { volume: 10, chapter: 1 } },
    },
  },
  {
    keys: ['overlord'],
    seasons: {
      1: { ln: { volume: 4, chapter: 1 } },
      2: { ln: { volume: 7, chapter: 1 } },
      3: { ln: { volume: 10, chapter: 1 } },
      4: { ln: { volume: 15, chapter: 1 } },
    },
  },
  {
    keys: ['the eminence in shadow', 'kage no jitsuryokusha ni naritakute'],
    seasons: {
      1: { manga: { chapter: 27 }, ln: { volume: 3, chapter: 1 } },
      2: { manga: { chapter: 47 }, ln: { volume: 4, chapter: 5 } },
    },
  },
  {
    keys: ['86', '86 eighty six', 'eighty six'],
    seasons: {
      1: { ln: { volume: 4, chapter: 1 } },
    },
  },
  {
    keys: ['konosuba', 'kono subarashii sekai ni shukufuku wo'],
    seasons: {
      1: { ln: { volume: 3, chapter: 1 } },
      2: { ln: { volume: 5, chapter: 1 } },
      3: { ln: { volume: 8, chapter: 1 } },
    },
  },
  {
    keys: ['the rising of the shield hero', 'tate no yuusha no nariagari'],
    seasons: {
      1: { manga: { chapter: 43 }, ln: { volume: 6, chapter: 1 } },
      2: { manga: { chapter: 91 }, ln: { volume: 10, chapter: 1 } },
      3: { ln: { volume: 13, chapter: 1 } },
    },
  },
  {
    keys: ['danmachi', 'is it wrong to try to pick up girls in a dungeon'],
    seasons: {
      1: { ln: { volume: 6, chapter: 1 } },
      2: { ln: { volume: 9, chapter: 1 } },
      3: { ln: { volume: 12, chapter: 1 } },
      4: { ln: { volume: 15, chapter: 1 } },
    },
  },
  {
    keys: ['no game no life'],
    seasons: {
      1: { ln: { volume: 4, chapter: 1 } },
    },
  },
  {
    keys: ['tower of god', 'kami no tou'],
    seasons: {
      1: { manga: { chapter: 79, arc: 'Season 2: Return of the Prince' } },
      2: { manga: { chapter: 190 } },
    },
  },
  {
    keys: ['shangri la frontier'],
    seasons: {
      1: { manga: { chapter: 59 } },
      2: { manga: { chapter: 125 } },
    },
  },
  {
    keys: ['mashle', 'mashle magic and muscles'],
    seasons: {
      1: { manga: { chapter: 40 } },
      2: { manga: { chapter: 75 } },
    },
  },
  {
    keys: ['hells paradise', 'jigokuraku'],
    seasons: {
      1: { manga: { chapter: 45 } },
    },
  },
  {
    keys: ['wind breaker'],
    seasons: {
      1: { manga: { chapter: 42 } },
    },
  },
  {
    keys: ['sakamoto days'],
    seasons: {
      1: { manga: { chapter: 38 } },
    },
  },
  {
    keys: ['delicious in dungeon', 'dungeon meshi'],
    seasons: {
      1: { manga: { chapter: 53 } },
    },
  },
  {
    keys: ['kaguya sama love is war', 'kaguya sama wa kokurasetai'],
    seasons: {
      1: { manga: { chapter: 47 } },
      2: { manga: { chapter: 92 } },
      3: { manga: { chapter: 138 } },
    },
  },
  {
    keys: ['my dress up darling', 'sono bisque doll wa koi wo suru'],
    seasons: {
      1: { manga: { chapter: 40 } },
    },
  },
  {
    keys: ['bocchi the rock'],
    seasons: {
      1: { manga: { chapter: 22 } },
    },
  },
  {
    keys: ['my hero academia', 'boku no hero academia'],
    seasons: {
      1: { manga: { chapter: 22 } },
      2: { manga: { chapter: 70 } },
      3: { manga: { chapter: 125 } },
      4: { manga: { chapter: 191 } },
      5: { manga: { chapter: 258 } },
      6: { manga: { chapter: 329 } },
      7: { manga: { chapter: 399 } },
    },
  },
  {
    keys: ['black clover'],
    seasons: {
      1: { manga: { chapter: 270, arc: 'Spade Kingdom Raid Arc' } },
    },
  },
  {
    keys: ['dr stone'],
    seasons: {
      1: { manga: { chapter: 61 } },
      2: { manga: { chapter: 84 } },
      3: { manga: { chapter: 143 } },
    },
  },
  {
    keys: ['fire force', 'enen no shouboutai'],
    seasons: {
      1: { manga: { chapter: 91 } },
      2: { manga: { chapter: 175 } },
    },
  },
  {
    keys: ['tokyo revengers'],
    seasons: {
      1: { manga: { chapter: 74 } },
      2: { manga: { chapter: 122 } },
      3: { manga: { chapter: 186 } },
    },
  },
  {
    keys: ['haikyuu', 'haikyu'],
    seasons: {
      1: { manga: { chapter: 72 } },
      2: { manga: { chapter: 150 } },
      3: { manga: { chapter: 191 } },
      4: { manga: { chapter: 293 } },
    },
  },
  {
    keys: ['made in abyss'],
    seasons: {
      1: { manga: { chapter: 26 } },
      2: { manga: { chapter: 61 } },
    },
  },
  {
    keys: ['noragami'],
    seasons: {
      1: { manga: { chapter: 12 } },
      2: { manga: { chapter: 39 } },
    },
  },
  {
    keys: ['yona of the dawn', 'akatsuki no yona'],
    seasons: {
      1: { manga: { chapter: 48 } },
    },
  },
  {
    keys: ['goblin slayer'],
    seasons: {
      1: { manga: { chapter: 30 }, ln: { volume: 3, chapter: 1 } },
      2: { manga: { chapter: 76 }, ln: { volume: 9, chapter: 1 } },
    },
  },
  {
    keys: ['tsukimichi moonlit fantasy', 'tsuki ga michibiku isekai douchuu'],
    seasons: {
      1: { manga: { chapter: 59 }, ln: { volume: 5, chapter: 1 } },
      2: { ln: { volume: 10, chapter: 1 } },
    },
  },
  {
    keys: ['rent a girlfriend', 'kanojo okarishimasu'],
    seasons: {
      1: { manga: { chapter: 50 } },
      2: { manga: { chapter: 104 } },
      3: { manga: { chapter: 168 } },
    },
  },
  {
    keys: ['my happy marriage', 'watashi no shiawase na kekkon'],
    seasons: {
      1: { ln: { volume: 3, chapter: 1 } },
    },
  },
  {
    keys: ['reincarnated as a sword', 'tensei shitara ken deshita'],
    seasons: {
      1: { manga: { chapter: 24 }, ln: { volume: 2, chapter: 5 } },
    },
  },
  {
    keys: ['snow white with the red hair', 'akagami no shirayuki hime'],
    seasons: {
      1: { manga: { chapter: 21 } },
      2: { manga: { chapter: 46 } },
    },
  },
  {
    keys: ['so im a spider so what', 'kumo desu ga nani ka'],
    seasons: {
      1: { manga: { chapter: 53 }, ln: { volume: 6, chapter: 1 } },
    },
  },
  {
    keys: ['arifuerta', 'arifureta', 'arifureta from commonplace to worlds strongest'],
    seasons: {
      1: { ln: { volume: 5, chapter: 1 } },
      2: { ln: { volume: 7, chapter: 1 } },
    },
  },
  {
    keys: ['horimiya'],
    seasons: {
      1: { manga: { chapter: 122 } },
    },
  },
  {
    keys: ['blue box', 'ao no hako'],
    seasons: {
      1: { manga: { chapter: 80 } },
    },
  },
  {
    keys: ['skip and loafer'],
    seasons: {
      1: { manga: { chapter: 24 } },
    },
  },
  {
    keys: ['the dangers in my heart', 'boku no kokoro no yabai yatsu'],
    seasons: {
      1: { manga: { chapter: 58 } },
      2: { manga: { chapter: 114 } },
    },
  },
  {
    keys: ['alya sometimes hides her feelings in russian', 'roshidere', 'tokidoki bosotto russia go de dereru tonari no alya san'],
    seasons: {
      1: { manga: { chapter: 45 }, ln: { volume: 4, chapter: 1 } },
    },
  },
  {
    keys: ['wistoria wand and sword', 'tsue to tsurugi no wistoria'],
    seasons: {
      1: { manga: { chapter: 21 } },
    },
  },
  {
    keys: ['gachiakuta'],
    seasons: {
      1: { manga: { chapter: 42 } },
    },
  },
  {
    keys: ['attack on titan', 'shingeki no kyojin'],
    seasons: {
      1: { manga: { chapter: 34 } },
      2: { manga: { chapter: 51 } },
      3: { manga: { chapter: 91 } },
    },
  },
  {
    keys: ['bleach thousand year blood war', 'bleach sennen kessen hen'],
    seasons: {
      1: { manga: { chapter: 543 } },
      2: { manga: { chapter: 610 } },
      3: { manga: { chapter: 662 } },
    },
  },
  {
    keys: ['undead unluck'],
    seasons: {
      1: { manga: { chapter: 54 } },
    },
  },
  {
    keys: ['ragnarok', 'record of ragnarok', 'shuumatsu no walkure'],
    seasons: {
      1: { manga: { chapter: 20 } },
      2: { manga: { chapter: 56 } },
    },
  },
  {
    keys: ['seraph of the end', 'owari no seraph'],
    seasons: {
      1: { manga: { chapter: 42 } },
    },
  },
  {
    keys: ['grimgar', 'hai to gensou no grimgar'],
    seasons: {
      1: { ln: { volume: 3, chapter: 1 } },
    },
  },
];
