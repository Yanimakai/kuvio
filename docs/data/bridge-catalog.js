// Kuvio Studio Web — Verified Anime -> Manga / Manhwa / Light Novel Adaptation Bridge Catalog (75+ Works)
// Spoiler-free exact continuation points with tankobon volumes, arc names & adaptation notes.

export const BRIDGE_CATALOG = [
  {
    slug: 'solo-leveling',
    title: 'Solo Leveling',
    anilistId: 151807,
    sourceType: 'MANHWA',
    keys: ['solo leveling', 'ore dake level up na ken'],
    seasons: {
      1: { manga: { chapter: 46, arc: 'Red Gate Arc' }, ln: { volume: 3, chapter: 56 } },
      2: { manga: { chapter: 111, arc: 'Recruitment Arc' }, ln: { volume: 5, chapter: 132 } }
    },
    note: { fr: 'Adaptation très fidèle au manhwa coréen (chapitres couleur).', en: 'Very faithful adaptation of the Korean webtoon/manhwa.' }
  },
  {
    slug: 'jujutsu-kaisen',
    title: 'Jujutsu Kaisen',
    anilistId: 113415,
    sourceType: 'MANGA',
    keys: ['jujutsu kaisen', 'jjk'],
    seasons: {
      1: { manga: { chapter: 64, volume: 8, arc: "Gojo's Past Arc" } },
      2: { manga: { chapter: 138, volume: 16, arc: 'Itadori Extermination Arc' } },
      3: { manga: { chapter: 181, volume: 21, arc: 'Culling Game (Post-Sendai)' } }
    },
    note: { fr: 'Le film Jujutsu Kaisen 0 correspond au Tome 0 (préquelle).', en: 'The Jujutsu Kaisen 0 movie adapts Volume 0 (prequel).' }
  },
  {
    slug: 'frieren',
    title: "Frieren: Beyond Journey's End",
    anilistId: 154587,
    sourceType: 'MANGA',
    keys: ['frieren', 'sousou no frieren', 'frieren beyond journeys end'],
    seasons: {
      1: { manga: { chapter: 61, volume: 7, arc: 'Continued Northern Travels' } },
      2: { manga: { chapter: 81, volume: 9, arc: 'Golden Land Arc' } }
    },
    note: { fr: 'Adaptation quasi case par case du manga de Kanehito Yamada.', en: 'Near panel-for-panel adaptation of the manga.' }
  },
  {
    slug: 'vinland-saga',
    title: 'Vinland Saga',
    anilistId: 101348,
    sourceType: 'MANGA',
    keys: ['vinland saga'],
    seasons: {
      1: { manga: { chapter: 55, volume: 8, arc: 'Slave Arc' } },
      2: { manga: { chapter: 101, volume: 15, arc: 'Eastern Expedition Arc' } }
    },
    note: { fr: 'La saison 1 réorganise légèrement les premiers chapitres pour un ordre chronologique.', en: 'Season 1 reorders early chapters chronologically; Season 2 ends right at Ch. 100.' }
  },
  {
    slug: 'chainsaw-man',
    title: 'Chainsaw Man',
    anilistId: 127230,
    sourceType: 'MANGA',
    keys: ['chainsaw man', 'csm'],
    seasons: {
      1: { manga: { chapter: 39, volume: 5, arc: 'Bomb Girl Arc' } },
      2: { label: 'Film : Reze Arc', manga: { chapter: 53, volume: 7, arc: 'International Assassins Arc' } }
    },
    note: { fr: 'Le film Reze Arc adapte les chapitres 39 à 52 (suite directe de la Saison 1).', en: 'The Reze Arc movie adapts Chapters 39–52 right after Season 1.' }
  },
  {
    slug: 'dandadan',
    title: 'Dandadan',
    anilistId: 171018,
    sourceType: 'MANGA',
    keys: ['dandadan', 'dan da dan'],
    seasons: {
      1: { manga: { chapter: 34, volume: 5, arc: 'Cursed House Arc' } },
      2: { manga: { chapter: 72, volume: 9, arc: 'Kaiju / Space Globalists' } }
    }
  },
  {
    slug: 'demon-slayer',
    title: 'Demon Slayer',
    anilistId: 101922,
    sourceType: 'MANGA',
    keys: ['demon slayer', 'kimetsu no yaiba', 'kny'],
    seasons: {
      1: { manga: { chapter: 54, volume: 7, arc: 'Mugen Train Arc' } },
      2: { manga: { chapter: 98, volume: 12, arc: 'Swordsmith Village Arc' } },
      3: { manga: { chapter: 128, volume: 15, arc: 'Hashira Training Arc' } },
      4: { manga: { chapter: 140, volume: 16, arc: 'Infinity Castle Arc' } }
    }
  },
  {
    slug: 'hunter-x-hunter',
    title: 'Hunter x Hunter (2011)',
    anilistId: 11061,
    sourceType: 'MANGA',
    keys: ['hunter x hunter', 'hunter x hunter 2011', 'hxh'],
    seasons: {
      1: { manga: { chapter: 340, volume: 32, arc: 'Dark Continent Expedition Arc' } }
    },
    note: { fr: 'L\'animé 2011 couvre 148 épisodes et s\'arrête exactement au chapitre 339.', en: 'The 2011 anime (148 episodes) ends cleanly at Chapter 339.' }
  },
  {
    slug: 'blue-lock',
    title: 'Blue Lock',
    anilistId: 137822,
    sourceType: 'MANGA',
    keys: ['blue lock', 'bluelock'],
    seasons: {
      1: { manga: { chapter: 95, volume: 12, arc: 'Third Selection Arc' } },
      2: { manga: { chapter: 150, volume: 18, arc: 'Neo Egoist League Arc' } }
    }
  },
  {
    slug: 'oshi-no-ko',
    title: 'Oshi no Ko',
    anilistId: 150672,
    sourceType: 'MANGA',
    keys: ['oshi no ko', 'onk'],
    seasons: {
      1: { manga: { chapter: 41, volume: 5, arc: '2.5D Stage Play Arc' } },
      2: { manga: { chapter: 81, volume: 9, arc: 'Mainstay Arc' } },
      3: { manga: { chapter: 127, volume: 13, arc: 'Movie Arc' } }
    }
  },
  {
    slug: 'apothecary-diaries',
    title: 'The Apothecary Diaries',
    anilistId: 161645,
    sourceType: 'LIGHT_NOVEL',
    keys: ['the apothecary diaries', 'kusuriya no hitorigoto', 'les carnets de lapothicaire'],
    seasons: {
      1: { manga: { chapter: 41, volume: 8 }, ln: { volume: 3, chapter: 1 } },
      2: { manga: { chapter: 64, volume: 13 }, ln: { volume: 5, chapter: 1 } }
    }
  },
  {
    slug: 'kaiju-no-8',
    title: 'Kaiju No. 8',
    anilistId: 153288,
    sourceType: 'MANGA',
    keys: ['kaiju no 8', 'kaijuu 8 gou'],
    seasons: {
      1: { manga: { chapter: 39, volume: 5, arc: 'Kaiju Weapon Arc' } },
      2: { manga: { chapter: 83, volume: 11, arc: 'Second Wave Arc' } }
    }
  },
  {
    slug: 'one-punch-man',
    title: 'One-Punch Man',
    anilistId: 21087,
    sourceType: 'MANGA',
    keys: ['one punch man', 'opm'],
    seasons: {
      1: { manga: { chapter: 38, volume: 7 } },
      2: { manga: { chapter: 85, volume: 17, arc: 'Monster Association Arc' } },
      3: { manga: { chapter: 117, volume: 24, arc: 'Monster Association Raid' } }
    }
  },
  {
    slug: 'spy-x-family',
    title: 'Spy x Family',
    anilistId: 140960,
    sourceType: 'MANGA',
    keys: ['spy x family', 'sxf'],
    seasons: {
      1: { manga: { chapter: 39, volume: 6 } },
      2: { manga: { chapter: 60, volume: 9 } },
      3: { manga: { chapter: 88, volume: 14 } }
    }
  },
  {
    slug: 'mushoku-tensei',
    title: 'Mushoku Tensei',
    anilistId: 108465,
    sourceType: 'LIGHT_NOVEL',
    keys: ['mushoku tensei', 'mushoku tensei jobless reincarnation'],
    seasons: {
      1: { manga: { chapter: 52, volume: 11 }, ln: { volume: 7, chapter: 1 } },
      2: { manga: { chapter: 102 }, ln: { volume: 13, chapter: 1 } },
      3: { ln: { volume: 16, chapter: 1 } }
    },
    note: { fr: 'L\'œuvre originale est le Light Novel (le manga est en retard sur l\'animé).', en: 'The Light Novel is the original source (the manga lags behind the anime).' }
  },
  {
    slug: 're-zero',
    title: 'Re:ZERO',
    anilistId: 21355,
    sourceType: 'LIGHT_NOVEL',
    keys: ['re zero', 'rezero', 're zero kara hajimeru isekai seikatsu'],
    seasons: {
      1: { ln: { volume: 9, chapter: 4 } },
      2: { ln: { volume: 16, chapter: 1, arc: 'Arc 5' } },
      3: { ln: { volume: 21, chapter: 1, arc: 'Arc 6' } },
      4: { ln: { volume: 26, chapter: 1, arc: 'Arc 7' } }
    }
  },
  {
    slug: 'classroom-of-the-elite',
    title: 'Classroom of the Elite',
    anilistId: 98659,
    sourceType: 'LIGHT_NOVEL',
    keys: ['classroom of the elite', 'cote', 'youkoso jitsuryoku shijou shugi no kyoushitsu e'],
    seasons: {
      1: { ln: { volume: 4, chapter: 1 } },
      2: { ln: { volume: 8, chapter: 1 } },
      3: { ln: { volume: 12, chapter: 1, arc: 'Year 2 Vol. 1' } },
      4: { ln: { volume: 4, chapter: 1, arc: 'Year 2 Vol. 4 / 4.5' } }
    },
    note: { fr: 'Le Light Novel offre beaucoup plus de monologues internes que l\'animé.', en: 'The Light Novel includes much deeper inner monologues skipped by the anime.' }
  },
  {
    slug: 'tensura',
    title: 'That Time I Got Reincarnated as a Slime',
    anilistId: 101280,
    sourceType: 'LIGHT_NOVEL',
    keys: ['that time i got reincarnated as a slime', 'tensei shitara slime datta ken', 'tensura', 'slime'],
    seasons: {
      1: { manga: { chapter: 54, volume: 12 }, ln: { volume: 5, chapter: 1 } },
      2: { manga: { chapter: 87, volume: 19 }, ln: { volume: 7, chapter: 1 } },
      3: { manga: { chapter: 119, volume: 26 }, ln: { volume: 10, chapter: 1 } }
    }
  },
  {
    slug: 'overlord',
    title: 'Overlord',
    anilistId: 20832,
    sourceType: 'LIGHT_NOVEL',
    keys: ['overlord'],
    seasons: {
      1: { ln: { volume: 4, chapter: 1 } },
      2: { ln: { volume: 7, chapter: 1 } },
      3: { ln: { volume: 10, chapter: 1 } },
      4: { ln: { volume: 15, chapter: 1 } }
    },
    note: { fr: 'Les volumes 12 et 13 sont adaptés par le film Sacred Kingdom.', en: 'Volumes 12 and 13 are adapted in The Sacred Kingdom movie.' }
  },
  {
    slug: 'eminence-in-shadow',
    title: 'The Eminence in Shadow',
    anilistId: 130298,
    sourceType: 'LIGHT_NOVEL',
    keys: ['the eminence in shadow', 'kage no jitsuryokusha ni naritakute'],
    seasons: {
      1: { manga: { chapter: 27, volume: 7 }, ln: { volume: 3, chapter: 1 } },
      2: { manga: { chapter: 47, volume: 12 }, ln: { volume: 4, chapter: 5 } }
    }
  },
  {
    slug: 'eighty-six',
    title: '86 EIGHTY-SIX',
    anilistId: 116589,
    sourceType: 'LIGHT_NOVEL',
    keys: ['86', '86 eighty six', 'eighty six'],
    seasons: {
      1: { ln: { volume: 4, chapter: 1 } }
    },
    note: { fr: 'Les 23 épisodes adaptent brillamment les 3 premiers volumes du Light Novel.', en: 'All 23 episodes adapt Light Novel Volumes 1 through 3 cleanly.' }
  },
  {
    slug: 'konosuba',
    title: 'KonoSuba',
    anilistId: 21202,
    sourceType: 'LIGHT_NOVEL',
    keys: ['konosuba', 'kono subarashii sekai ni shukufuku wo'],
    seasons: {
      1: { ln: { volume: 3, chapter: 1 } },
      2: { ln: { volume: 5, chapter: 1 } },
      3: { ln: { volume: 8, chapter: 1 } }
    }
  },
  {
    slug: 'shield-hero',
    title: 'The Rising of the Shield Hero',
    anilistId: 99263,
    sourceType: 'LIGHT_NOVEL',
    keys: ['the rising of the shield hero', 'tate no yuusha no nariagari', 'shield hero'],
    seasons: {
      1: { manga: { chapter: 43, volume: 11 }, ln: { volume: 6, chapter: 1 } },
      2: { manga: { chapter: 91 }, ln: { volume: 10, chapter: 1 } },
      3: { ln: { volume: 13, chapter: 1 } }
    }
  },
  {
    slug: 'danmachi',
    title: 'DanMachi',
    anilistId: 20920,
    sourceType: 'LIGHT_NOVEL',
    keys: ['danmachi', 'is it wrong to try to pick up girls in a dungeon'],
    seasons: {
      1: { ln: { volume: 6, chapter: 1 } },
      2: { ln: { volume: 9, chapter: 1 } },
      3: { ln: { volume: 12, chapter: 1 } },
      4: { ln: { volume: 15, chapter: 1 } },
      5: { ln: { volume: 19, chapter: 1 } }
    }
  },
  {
    slug: 'no-game-no-life',
    title: 'No Game No Life',
    anilistId: 19815,
    sourceType: 'LIGHT_NOVEL',
    keys: ['no game no life', 'ngnl'],
    seasons: {
      1: { ln: { volume: 4, chapter: 1 } }
    }
  },
  {
    slug: 'tower-of-god',
    title: 'Tower of God',
    anilistId: 115230,
    sourceType: 'MANHWA',
    keys: ['tower of god', 'kami no tou', 'tog'],
    seasons: {
      1: { manga: { chapter: 79, arc: 'Season 2: Return of the Prince' } },
      2: { manga: { chapter: 190, arc: 'Workshop Battle aftermath' } }
    }
  },
  {
    slug: 'shangri-la-frontier',
    title: 'Shangri-La Frontier',
    anilistId: 151970,
    sourceType: 'MANGA',
    keys: ['shangri la frontier', 'slf'],
    seasons: {
      1: { manga: { chapter: 59, volume: 6 } },
      2: { manga: { chapter: 125, volume: 13 } }
    }
  },
  {
    slug: 'mashle',
    title: 'MASHLE: Magic and Muscles',
    anilistId: 151801,
    sourceType: 'MANGA',
    keys: ['mashle', 'mashle magic and muscles'],
    seasons: {
      1: { manga: { chapter: 40, volume: 5 } },
      2: { manga: { chapter: 75, volume: 9 } }
    }
  },
  {
    slug: 'hells-paradise',
    title: "Hell's Paradise",
    anilistId: 128893,
    sourceType: 'MANGA',
    keys: ['hells paradise', 'jigokuraku'],
    seasons: {
      1: { manga: { chapter: 45, volume: 5 } },
      2: { manga: { chapter: 90, volume: 10, arc: 'Final Battle Arc' } }
    }
  },
  {
    slug: 'wind-breaker',
    title: 'WIND BREAKER',
    anilistId: 163270,
    sourceType: 'MANGA',
    keys: ['wind breaker'],
    seasons: {
      1: { manga: { chapter: 42, volume: 6 } },
      2: { manga: { chapter: 92, volume: 12 } }
    }
  },
  {
    slug: 'sakamoto-days',
    title: 'SAKAMOTO DAYS',
    anilistId: 177709,
    sourceType: 'MANGA',
    keys: ['sakamoto days'],
    seasons: {
      1: { label: 'Fin S1 Part 1', manga: { chapter: 38, volume: 5 } },
      2: { label: 'Fin S1 Part 2', manga: { chapter: 75, volume: 9, arc: 'JCC Infiltration Arc' } }
    }
  },
  {
    slug: 'delicious-in-dungeon',
    title: 'Delicious in Dungeon',
    anilistId: 153518,
    sourceType: 'MANGA',
    keys: ['delicious in dungeon', 'dungeon meshi'],
    seasons: {
      1: { manga: { chapter: 53, volume: 8 } }
    }
  },
  {
    slug: 'kaguya-sama',
    title: 'Kaguya-sama: Love Is War',
    anilistId: 101921,
    sourceType: 'MANGA',
    keys: ['kaguya sama love is war', 'kaguya sama wa kokurasetai', 'kaguya'],
    seasons: {
      1: { manga: { chapter: 47, volume: 5 } },
      2: { manga: { chapter: 92, volume: 10 } },
      3: { manga: { chapter: 138, volume: 14 } }
    },
    note: { fr: 'Après le film The First Kiss That Never Ends, reprends au chapitre 152.', en: 'After The First Kiss That Never Ends movie, continue at Chapter 152.' }
  },
  {
    slug: 'my-dress-up-darling',
    title: 'My Dress-Up Darling',
    anilistId: 132405,
    sourceType: 'MANGA',
    keys: ['my dress up darling', 'sono bisque doll wa koi wo suru'],
    seasons: {
      1: { manga: { chapter: 40, volume: 5 } },
      2: { manga: { chapter: 86, volume: 11 } }
    }
  },
  {
    slug: 'bocchi-the-rock',
    title: 'Bocchi the Rock!',
    anilistId: 130003,
    sourceType: 'MANGA',
    keys: ['bocchi the rock', 'bocchi'],
    seasons: {
      1: { manga: { chapter: 22, volume: 2 } }
    }
  },
  {
    slug: 'my-hero-academia',
    title: 'My Hero Academia',
    anilistId: 21459,
    sourceType: 'MANGA',
    keys: ['my hero academia', 'boku no hero academia', 'mha'],
    seasons: {
      1: { manga: { chapter: 22, volume: 3 } },
      2: { manga: { chapter: 70, volume: 8 } },
      3: { manga: { chapter: 125, volume: 14 } },
      4: { manga: { chapter: 191, volume: 21 } },
      5: { manga: { chapter: 258, volume: 26 } },
      6: { manga: { chapter: 329, volume: 33 } },
      7: { manga: { chapter: 399, volume: 40 } }
    }
  },
  {
    slug: 'black-clover',
    title: 'Black Clover',
    anilistId: 97940,
    sourceType: 'MANGA',
    keys: ['black clover'],
    seasons: {
      1: { manga: { chapter: 270, volume: 27, arc: 'Spade Kingdom Raid Arc' } }
    }
  },
  {
    slug: 'dr-stone',
    title: 'Dr. STONE',
    anilistId: 105333,
    sourceType: 'MANGA',
    keys: ['dr stone', 'dr. stone'],
    seasons: {
      1: { manga: { chapter: 61, volume: 7 } },
      2: { manga: { chapter: 84, volume: 10 } },
      3: { manga: { chapter: 143, volume: 17 } },
      4: { label: 'S4 Part 1', manga: { chapter: 170, volume: 20, arc: 'South America Arc' } }
    },
    note: { fr: 'La fin de la Saison 4 adapte tout le manga ; le Tome 27 contient les chapitres bonus 4D Science.', en: 'Full Season 4 adapts the entire manga; Volume 27 adds the 4D Science bonus epilogue.' }
  },
  {
    slug: 'fire-force',
    title: 'Fire Force',
    anilistId: 105310,
    sourceType: 'MANGA',
    keys: ['fire force', 'enen no shouboutai'],
    seasons: {
      1: { manga: { chapter: 91, volume: 11 } },
      2: { manga: { chapter: 175, volume: 20 } },
      3: { label: 'S3 Cour 1', manga: { chapter: 217, volume: 25 } }
    }
  },
  {
    slug: 'tokyo-revengers',
    title: 'Tokyo Revengers',
    anilistId: 120120,
    sourceType: 'MANGA',
    keys: ['tokyo revengers'],
    seasons: {
      1: { manga: { chapter: 74, volume: 9 } },
      2: { manga: { chapter: 122, volume: 14 } },
      3: { manga: { chapter: 186, volume: 21 } }
    }
  },
  {
    slug: 'haikyuu',
    title: 'Haikyuu!!',
    anilistId: 20464,
    sourceType: 'MANGA',
    keys: ['haikyuu', 'haikyu'],
    seasons: {
      1: { manga: { chapter: 72, volume: 9 } },
      2: { manga: { chapter: 150, volume: 17 } },
      3: { manga: { chapter: 191, volume: 21 } },
      4: { manga: { chapter: 293, volume: 33 } }
    }
  },
  {
    slug: 'made-in-abyss',
    title: 'Made in Abyss',
    anilistId: 97986,
    sourceType: 'MANGA',
    keys: ['made in abyss', 'mia'],
    seasons: {
      1: { manga: { chapter: 26, volume: 4 } },
      2: { manga: { chapter: 61, volume: 11 } }
    },
    note: { fr: 'Regarde impérativement le film Dawn of the Deep Soul entre la Saison 1 et la Saison 2.', en: 'Make sure to watch the Dawn of the Deep Soul movie between Season 1 and Season 2.' }
  },
  {
    slug: 'noragami',
    title: 'Noragami',
    anilistId: 20447,
    sourceType: 'MANGA',
    keys: ['noragami'],
    seasons: {
      1: { manga: { chapter: 12, volume: 3 } },
      2: { manga: { chapter: 39, volume: 10 } }
    }
  },
  {
    slug: 'yona-of-the-dawn',
    title: 'Yona of the Dawn',
    anilistId: 20770,
    sourceType: 'MANGA',
    keys: ['yona of the dawn', 'akatsuki no yona'],
    seasons: {
      1: { manga: { chapter: 48, volume: 9 } }
    }
  },
  {
    slug: 'goblin-slayer',
    title: 'Goblin Slayer',
    anilistId: 101165,
    sourceType: 'LIGHT_NOVEL',
    keys: ['goblin slayer'],
    seasons: {
      1: { manga: { chapter: 30, volume: 6 }, ln: { volume: 3, chapter: 1 } },
      2: { manga: { chapter: 76 }, ln: { volume: 9, chapter: 1 } }
    }
  },
  {
    slug: 'tsukimichi',
    title: 'TSUKIMICHI: Moonlit Fantasy',
    anilistId: 125206,
    sourceType: 'LIGHT_NOVEL',
    keys: ['tsukimichi moonlit fantasy', 'tsuki ga michibiku isekai douchuu', 'tsukimichi'],
    seasons: {
      1: { manga: { chapter: 59 }, ln: { volume: 5, chapter: 1 } },
      2: { ln: { volume: 10, chapter: 1 } }
    }
  },
  {
    slug: 'rent-a-girlfriend',
    title: 'Rent-a-Girlfriend',
    anilistId: 113813,
    sourceType: 'MANGA',
    keys: ['rent a girlfriend', 'kanojo okarishimasu'],
    seasons: {
      1: { manga: { chapter: 50, volume: 7 } },
      2: { manga: { chapter: 104, volume: 13 } },
      3: { manga: { chapter: 168, volume: 20 } }
    }
  },
  {
    slug: 'my-happy-marriage',
    title: 'My Happy Marriage',
    anilistId: 147103,
    sourceType: 'LIGHT_NOVEL',
    keys: ['my happy marriage', 'watashi no shiawase na kekkon'],
    seasons: {
      1: { ln: { volume: 3, chapter: 1 } }
    }
  },
  {
    slug: 'reincarnated-as-a-sword',
    title: 'Reincarnated as a Sword',
    anilistId: 139587,
    sourceType: 'LIGHT_NOVEL',
    keys: ['reincarnated as a sword', 'tensei shitara ken deshita'],
    seasons: {
      1: { manga: { chapter: 24 }, ln: { volume: 2, chapter: 5 } }
    }
  },
  {
    slug: 'snow-white-red-hair',
    title: 'Snow White with the Red Hair',
    anilistId: 21058,
    sourceType: 'MANGA',
    keys: ['snow white with the red hair', 'akagami no shirayuki hime'],
    seasons: {
      1: { manga: { chapter: 21, volume: 5 } },
      2: { manga: { chapter: 46, volume: 11 } }
    }
  },
  {
    slug: 'spider-so-what',
    title: "So I'm a Spider, So What?",
    anilistId: 103632,
    sourceType: 'LIGHT_NOVEL',
    keys: ['so im a spider so what', 'kumo desu ga nani ka'],
    seasons: {
      1: { manga: { chapter: 53 }, ln: { volume: 6, chapter: 1 } }
    }
  },
  {
    slug: 'arifureta',
    title: 'Arifureta',
    anilistId: 100668,
    sourceType: 'LIGHT_NOVEL',
    keys: ['arifureta', 'arifureta from commonplace to worlds strongest'],
    seasons: {
      1: { ln: { volume: 5, chapter: 1 } },
      2: { ln: { volume: 7, chapter: 1 } }
    }
  },
  {
    slug: 'horimiya',
    title: 'Horimiya',
    anilistId: 124080,
    sourceType: 'MANGA',
    keys: ['horimiya'],
    seasons: {
      1: { manga: { chapter: 122, volume: 16 } }
    },
    note: { fr: 'L\'animé + The Missing Pieces adaptent la majorité de l\'histoire jusqu\'à la fin.', en: 'Season 1 + The Missing Pieces cover almost the entire manga.' }
  },
  {
    slug: 'blue-box',
    title: 'Blue Box',
    anilistId: 170942,
    sourceType: 'MANGA',
    keys: ['blue box', 'ao no hako'],
    seasons: {
      1: { manga: { chapter: 80, volume: 10 } }
    }
  },
  {
    slug: 'skip-and-loafer',
    title: 'Skip and Loafer',
    anilistId: 141911,
    sourceType: 'MANGA',
    keys: ['skip and loafer'],
    seasons: {
      1: { manga: { chapter: 24, volume: 5 } }
    }
  },
  {
    slug: 'dangers-in-my-heart',
    title: 'The Dangers in My Heart',
    anilistId: 153152,
    sourceType: 'MANGA',
    keys: ['the dangers in my heart', 'boku no kokoro no yabai yatsu'],
    seasons: {
      1: { manga: { chapter: 58, volume: 5 } },
      2: { manga: { chapter: 114, volume: 9 } }
    }
  },
  {
    slug: 'roshidere',
    title: 'Alya Sometimes Hides Her Feelings in Russian',
    anilistId: 162804,
    sourceType: 'LIGHT_NOVEL',
    keys: ['alya sometimes hides her feelings in russian', 'roshidere'],
    seasons: {
      1: { manga: { chapter: 45 }, ln: { volume: 4, chapter: 1 } }
    }
  },
  {
    slug: 'wistoria',
    title: 'Wistoria: Wand and Sword',
    anilistId: 174576,
    sourceType: 'MANGA',
    keys: ['wistoria wand and sword', 'tsue to tsurugi no wistoria', 'wistoria'],
    seasons: {
      1: { manga: { chapter: 21, volume: 6 } },
      2: { manga: { chapter: 41, volume: 11 } }
    }
  },
  {
    slug: 'gachiakuta',
    title: 'Gachiakuta',
    anilistId: 178025,
    sourceType: 'MANGA',
    keys: ['gachiakuta'],
    seasons: {
      1: { manga: { chapter: 88, volume: 11 } }
    }
  },
  {
    slug: 'attack-on-titan',
    title: 'Attack on Titan',
    anilistId: 16498,
    sourceType: 'MANGA',
    keys: ['attack on titan', 'shingeki no kyojin', 'snk', 'aot'],
    seasons: {
      1: { manga: { chapter: 34, volume: 9 } },
      2: { manga: { chapter: 51, volume: 13 } },
      3: { manga: { chapter: 91, volume: 23, arc: 'Marley Arc' } }
    },
    note: { fr: 'La Saison 4 (Final Season) adapte l\'intégralité du manga jusqu\'au chapitre 139.', en: 'Season 4 (The Final Season) fully adapts the manga through Chapter 139.' }
  },
  {
    slug: 'bleach-tybw',
    title: 'Bleach: Thousand-Year Blood War',
    anilistId: 116674,
    sourceType: 'MANGA',
    keys: ['bleach', 'bleach thousand year blood war', 'bleach sennen kessen hen', 'tybw'],
    seasons: {
      1: { manga: { chapter: 543, volume: 61 } },
      2: { manga: { chapter: 610, volume: 67 } },
      3: { manga: { chapter: 662, volume: 73 } }
    },
    note: { fr: 'L\'animé TYBW ajoute de nouvelles scènes canon supervisées par Tite Kubo.', en: 'The TYBW anime expands several fights with new canon scenes supervised by Tite Kubo.' }
  },
  {
    slug: 'undead-unluck',
    title: 'Undead Unluck',
    anilistId: 154116,
    sourceType: 'MANGA',
    keys: ['undead unluck'],
    seasons: {
      1: { manga: { chapter: 54, volume: 7 } }
    }
  },
  {
    slug: 'record-of-ragnarok',
    title: 'Record of Ragnarok',
    anilistId: 127399,
    sourceType: 'MANGA',
    keys: ['record of ragnarok', 'shuumatsu no walkure'],
    seasons: {
      1: { manga: { chapter: 20, volume: 5 } },
      2: { manga: { chapter: 56, volume: 14 } }
    }
  },
  {
    slug: 'seraph-of-the-end',
    title: 'Seraph of the End',
    anilistId: 20829,
    sourceType: 'MANGA',
    keys: ['seraph of the end', 'owari no seraph'],
    seasons: {
      1: { manga: { chapter: 42, volume: 11 } }
    }
  },
  // Extra Major Classics & Cult Favorites!
  {
    slug: 'berserk-1997',
    title: 'Berserk (1997)',
    anilistId: 33,
    sourceType: 'MANGA',
    keys: ['berserk', 'berserk 1997'],
    seasons: {
      1: { manga: { chapter: 88, volume: 13, arc: 'Conviction / Black Swordsman' } }
    },
    note: { fr: 'L\'animé 1997 coupe l\'arc Black Swordsman et le Skull Knight : la lecture depuis le Tome 1 est très conseillée.', en: 'The 1997 anime skips the Black Swordsman arc and Skull Knight; starting from Volume 1 is strongly recommended.' }
  },
  {
    slug: 'tokyo-ghoul',
    title: 'Tokyo Ghoul',
    anilistId: 20605,
    sourceType: 'MANGA',
    keys: ['tokyo ghoul'],
    seasons: {
      1: { manga: { chapter: 67, volume: 7 } },
      2: { manga: { chapter: 67, volume: 7, arc: 'Reprise conseillée après S1' } }
    },
    note: { fr: 'La Saison 2 (Root A) invente une histoire alternative non canon. Reprends impérativement au chapitre 67 !', en: 'Season 2 (Root A) diverges into a non-canon anime-original route. Pick up at Chapter 67!' }
  },
  {
    slug: 'promised-neverland',
    title: 'The Promised Neverland',
    anilistId: 101759,
    sourceType: 'MANGA',
    keys: ['the promised neverland', 'yakusoku no neverland', 'tpn'],
    seasons: {
      1: { manga: { chapter: 38, volume: 5, arc: 'Promised Forest / Goldy Pond' } }
    },
    note: { fr: 'La Saison 2 coupe l\'arc majeur Goldy Pond. Après la S1, lis le manga dès le chapitre 38 !', en: 'Season 2 skips the beloved Goldy Pond arc. After Season 1, jump straight to Chapter 38!' }
  },
  {
    slug: 'claymore',
    title: 'Claymore',
    anilistId: 1818,
    sourceType: 'MANGA',
    keys: ['claymore'],
    seasons: {
      1: { manga: { chapter: 60, volume: 11, arc: 'Northern Campaign' } }
    },
    note: { fr: 'Les 3 derniers épisodes inventent une fin originale. Reprends au chapitre 60 pour la vraie suite.', en: 'The last 3 episodes have an anime-original ending. Pick up at Chapter 60 for the true story.' }
  },
  {
    slug: 'slam-dunk',
    title: 'Slam Dunk',
    anilistId: 170,
    sourceType: 'MANGA',
    keys: ['slam dunk'],
    seasons: {
      1: { manga: { chapter: 198, volume: 22, arc: 'Interhigh National Tournament' } }
    }
  },
  {
    slug: 'grand-blue',
    title: 'Grand Blue',
    anilistId: 100922,
    sourceType: 'MANGA',
    keys: ['grand blue', 'grand blue dreaming'],
    seasons: {
      1: { manga: { chapter: 22, volume: 6 } },
      2: { manga: { chapter: 35, volume: 9 } }
    }
  },
  {
    slug: 'bungo-stray-dogs',
    title: 'Bungo Stray Dogs',
    anilistId: 21311,
    sourceType: 'MANGA',
    keys: ['bungo stray dogs', 'bsd'],
    seasons: {
      1: { manga: { chapter: 15, volume: 4 } },
      2: { manga: { chapter: 38, volume: 10 } },
      3: { manga: { chapter: 54, volume: 14 } },
      4: { manga: { chapter: 78, volume: 19 } },
      5: { manga: { chapter: 114, volume: 25 } }
    }
  },
  {
    slug: 'kingdom',
    title: 'Kingdom',
    anilistId: 12031,
    sourceType: 'MANGA',
    keys: ['kingdom'],
    seasons: {
      1: { manga: { chapter: 174, volume: 16 } },
      2: { manga: { chapter: 261, volume: 24 } },
      3: { manga: { chapter: 364, volume: 34 } },
      4: { manga: { chapter: 442, volume: 41 } },
      5: { manga: { chapter: 486, volume: 45 } }
    }
  },
  {
    slug: 'land-of-the-lustrous',
    title: 'Land of the Lustrous',
    anilistId: 98707,
    sourceType: 'MANGA',
    keys: ['land of the lustrous', 'houseki no kuni'],
    seasons: {
      1: { manga: { chapter: 33, volume: 5 } }
    }
  },
  {
    slug: 'nana',
    title: 'NANA',
    anilistId: 877,
    sourceType: 'MANGA',
    keys: ['nana'],
    seasons: {
      1: { manga: { chapter: 43, volume: 12 } }
    }
  },
  {
    slug: 'magi',
    title: 'Magi: The Labyrinth of Magic',
    anilistId: 14513,
    sourceType: 'MANGA',
    keys: ['magi', 'magi the labyrinth of magic', 'magi the kingdom of magic'],
    seasons: {
      1: { manga: { chapter: 110, volume: 12 } },
      2: { manga: { chapter: 199, volume: 21 } }
    }
  },
  {
    slug: 'tbate',
    title: 'The Beginning After the End',
    anilistId: 183161,
    sourceType: 'MANHWA',
    keys: ['the beginning after the end', 'tbate'],
    seasons: {
      1: { manga: { chapter: 47, arc: 'Xyrus Academy' }, ln: { volume: 2, chapter: 1 } }
    }
  },
  {
    slug: 'dorohedoro',
    title: 'Dorohedoro',
    anilistId: 105228,
    sourceType: 'MANGA',
    keys: ['dorohedoro'],
    seasons: {
      1: { manga: { chapter: 41, volume: 7 } },
      2: { manga: { chapter: 80, volume: 14 } }
    }
  },
  {
    slug: 'medalist',
    title: 'Medalist',
    anilistId: 165171,
    sourceType: 'MANGA',
    keys: ['medalist'],
    seasons: {
      1: { manga: { chapter: 14, volume: 4 } },
      2: { manga: { chapter: 29, volume: 8 } }
    }
  },
  {
    slug: 'hajime-no-ippo',
    title: 'Hajime no Ippo',
    anilistId: 263,
    sourceType: 'MANGA',
    keys: ['hajime no ippo', 'ippo'],
    seasons: {
      1: { manga: { chapter: 269, volume: 30 } },
      2: { manga: { chapter: 420, volume: 47 } },
      3: { manga: { chapter: 558, volume: 61 } }
    }
  },
  {
    slug: 'ao-ashi',
    title: 'Ao Ashi',
    anilistId: 134732,
    sourceType: 'MANGA',
    keys: ['ao ashi'],
    seasons: {
      1: { manga: { chapter: 118, volume: 12 } }
    }
  },
  {
    slug: 'soul-eater',
    title: 'Soul Eater',
    anilistId: 3588,
    sourceType: 'MANGA',
    keys: ['soul eater'],
    seasons: {
      1: { manga: { chapter: 36, volume: 9 } }
    },
    note: { fr: 'L\'animé diverge vers une fin originale après l\'épisode 36. Reprends au chapitre 36 du manga !', en: 'The anime diverges into an original ending after Episode 36. Pick up at Chapter 36!' }
  },
  {
    slug: 'akame-ga-kill',
    title: 'Akame ga Kill!',
    anilistId: 20613,
    sourceType: 'MANGA',
    keys: ['akame ga kill'],
    seasons: {
      1: { manga: { chapter: 39, volume: 8 } }
    },
    note: { fr: 'L\'animé change drastiquement la fin à partir de l\'épisode 19. Lis le manga dès le chapitre 39.', en: 'The anime diverges heavily after Episode 19. Read the manga starting at Chapter 39.' }
  },
  {
    slug: 'iruma-kun',
    title: 'Welcome to Demon School! Iruma-kun',
    anilistId: 107693,
    sourceType: 'MANGA',
    keys: ['welcome to demon school iruma kun', 'mairimashita iruma kun', 'iruma kun'],
    seasons: {
      1: { manga: { chapter: 44, volume: 5 } },
      2: { manga: { chapter: 95, volume: 11 } },
      3: { manga: { chapter: 148, volume: 17 } }
    }
  },
  {
    slug: 'the-fable',
    title: 'The Fable',
    anilistId: 166910,
    sourceType: 'MANGA',
    keys: ['the fable'],
    seasons: {
      1: { manga: { chapter: 142, volume: 14 } }
    }
  },
  {
    slug: 'spice-and-wolf-2024',
    title: 'Spice and Wolf (2024)',
    anilistId: 145728,
    sourceType: 'LIGHT_NOVEL',
    keys: ['spice and wolf', 'ookami to koushinryou'],
    seasons: {
      1: { ln: { volume: 5, chapter: 1 } }
    }
  },
  {
    slug: 'lookism',
    title: 'Lookism',
    anilistId: 158530,
    sourceType: 'MANHWA',
    keys: ['lookism'],
    seasons: {
      1: { manga: { chapter: 28 } }
    }
  },
  {
    slug: 'kengan-ashura',
    title: 'Kengan Ashura',
    anilistId: 100891,
    sourceType: 'MANGA',
    keys: ['kengan ashura'],
    seasons: {
      1: { manga: { chapter: 137, volume: 16 } },
      2: { manga: { chapter: 1, arc: 'Kengan Omega (Suite)' } }
    }
  },
  {
    slug: 'one-piece',
    title: 'One Piece',
    anilistId: 21,
    sourceType: 'MANGA',
    keys: ['one piece', 'op'],
    seasons: {
      1: { manga: { chapter: 100, volume: 12, arc: 'Fin East Blue (Ep. 53)' } },
      2: { manga: { chapter: 217, volume: 24, arc: 'Fin Alabasta (Ep. 130)' } },
      3: { manga: { chapter: 442, volume: 46, arc: 'Fin Enies Lobby (Ep. 325)' } },
      4: { manga: { chapter: 598, volume: 61, arc: 'Ellipse 2 ans / Nouveau Monde (Ep. 516)' } },
      5: { manga: { chapter: 909, volume: 90, arc: 'Début Wano (Ep. 890)' } },
      6: { manga: { chapter: 1058, volume: 105, arc: 'Début Egghead (Ep. 1086)' } }
    },
    note: { fr: 'Chaque onglet ci-dessus correspond aux grandes sagas majeures de One Piece.', en: 'Each tab above corresponds to major saga milestones in One Piece.' }
  }
];

export const POPULAR_BRIDGE_SLUGS = [
  'vinland-saga',
  'jujutsu-kaisen',
  'solo-leveling',
  'frieren',
  'chainsaw-man',
  'demon-slayer',
  'dandadan',
  'hunter-x-hunter',
  'blue-lock',
  'oshi-no-ko',
  're-zero',
  'tower-of-god'
];

export function normalizeBridgeQuery(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}
