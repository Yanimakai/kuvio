// Kuvio Daily — Expanded Multi-Media Catalog (150+ Iconic + Cult & Niche Works)
// Every entry has subtle 4-emoji puzzles (Clue 1) + atmospheric non-spoiler clues (Clue 2).
// Plus live AniList personal library fetcher (CORS-enabled, zero auth required).

export const DAILY_CATALOG = {
  anime: [
    // Classics & Pillars
    { id: 'aot', title: 'Attack on Titan', aliases: ['snk', 'shingeki no kyojin', 'aot'], anilistId: 16498, year: 2013, format: 'TV', length: 94, creator: 'WIT / MAPPA', score: 8.6, members: 4120000, genres: ['Action', 'Drama', 'Dark Fantasy'], color: '#7c2d12', emojis: '🧱🧣⚡🕊️', clue: { fr: 'Liberté confisquée, murs concentriques et cycles de rancune héréditaires.', en: 'Walled captivity, generational guilt and the steep price of freedom.' } },
    { id: 'deathnote', title: 'Death Note', aliases: ['dn', 'kira'], anilistId: 1535, year: 2006, format: 'TV', length: 37, creator: 'Madhouse', score: 8.6, members: 4080000, genres: ['Mystery', 'Psychological', 'Thriller'], color: '#1e1b4b', emojis: '📓🍎⚖️♟️', clue: { fr: 'Justice autoproclamée, duel silencieux et hubris grandissante.', en: 'Self-appointed justice, silent deduction and escalating hubris.' } },
    { id: 'fmab', title: 'Fullmetal Alchemist: Brotherhood', aliases: ['fmab', 'fma', 'hagaren'], anilistId: 5114, year: 2009, format: 'TV', length: 64, creator: 'Bones', score: 9.1, members: 3490000, genres: ['Action', 'Adventure', 'Fantasy'], color: '#991b1b', emojis: '⚗️🦾🛡️🔥', clue: { fr: 'Pacte rompu dans l\'enfance, complot d\'État et loi d\'équilibre absolu.', en: 'A childhood taboo, state conspiracy and an unforgiving law of balance.' } },
    { id: 'opm', title: 'One-Punch Man', aliases: ['opm', 'saitama'], anilistId: 21087, year: 2015, format: 'TV', length: 24, creator: 'Madhouse', score: 8.5, members: 3340000, genres: ['Action', 'Comedy', 'Sci-Fi'], color: '#b45309', emojis: '🥊🥚🛒🏙️', clue: { fr: 'Ennui existentiel au sommet de la puissance et promotions de supermarché.', en: 'Existential boredom at peak power and chasing grocery discounts.' } },
    { id: 'kny', title: 'Demon Slayer', aliases: ['kny', 'kimetsu no yaiba'], anilistId: 101922, year: 2019, format: 'TV', length: 63, creator: 'ufotable', score: 8.5, members: 3260000, genres: ['Action', 'Fantasy', 'Supernatural'], color: '#065f46', emojis: '🌊🎋📦🔥', clue: { fr: 'Ère Taisho, techniques respiratoires et lien fraternel mis à l\'épreuve la nuit.', en: 'Taisho-era night hunts, breathing arts and an unbroken sibling bond.' } },
    { id: 'sao', title: 'Sword Art Online', aliases: ['sao', 'aincrad'], anilistId: 11757, year: 2012, format: 'TV', length: 96, creator: 'A-1 Pictures', score: 7.2, members: 3150000, genres: ['Action', 'Adventure', 'Sci-Fi'], color: '#1d4ed8', emojis: '🥽🏰⚔️💀', clue: { fr: 'Château flottant de cent étages et déconnexion impossible.', en: 'A hundred-floor floating fortress with the logout button removed.' } },
    { id: 'mha', title: 'My Hero Academia', aliases: ['mha', 'bnha'], anilistId: 21459, year: 2016, format: 'TV', length: 159, creator: 'Bones', score: 7.9, members: 3140000, genres: ['Action', 'Comedy', 'Supernatural'], color: '#047857', emojis: '⚡🏫📓💥', clue: { fr: 'Société d\'aptitudes innées, flambeau transmis et pression d\'un symbole de paix.', en: 'A society of innate powers, an inherited torch and the weight of a symbol.' } },
    { id: 'naruto', title: 'Naruto', aliases: ['naruto shippuden'], anilistId: 20, year: 2002, format: 'TV', length: 720, creator: 'Pierrot', score: 8.2, members: 2990000, genres: ['Action', 'Adventure', 'Fantasy'], color: '#c2410c', emojis: '🍥🦊🍃🌀', clue: { fr: 'Solitude d\'enfance, sceau ancien et rivalité fraternelle entre clans.', en: 'Childhood ostracism, an ancient seal and a bitter clan rivalry.' } },
    { id: 'hxh', title: 'Hunter x Hunter', aliases: ['hxh'], anilistId: 11061, year: 2011, format: 'TV', length: 148, creator: 'Madhouse', score: 9.0, members: 2960000, genres: ['Action', 'Adventure', 'Fantasy'], color: '#15803d', emojis: '🎣🐜♠️⚡', clue: { fr: 'Épreuves impitoyables, système de pouvoir stratégique et évolution morale glaçante.', en: 'Lethal trials, hyper-tactical aura rules and a chilling moral reversal.' } },
    { id: 'tokyoghoul', title: 'Tokyo Ghoul', aliases: ['tg'], anilistId: 20605, year: 2014, format: 'TV', length: 48, creator: 'Pierrot', score: 7.8, members: 2890000, genres: ['Action', 'Dark Fantasy', 'Horror'], color: '#881337', emojis: '☕🎭🪱🩸', clue: { fr: 'Greffe tragique, café refuge et identité déchirée entre deux espèces.', en: 'A tragic transplant, a quiet coffee sanctuary and a split identity.' } },
    { id: 'jjk', title: 'Jujutsu Kaisen', aliases: ['jjk'], anilistId: 113415, year: 2020, format: 'TV', length: 47, creator: 'MAPPA', score: 8.6, members: 2810000, genres: ['Action', 'Dark Fantasy', 'Supernatural'], color: '#312e81', emojis: '🤞🕶️🚇🩸', clue: { fr: 'Émotions négatives matérialisées, relique millénaire et nuit fatidique à Shibuya.', en: 'Negative emotions given form, an ancient vessel and a fateful night in Shibuya.' } },
    { id: 'steinsgate', title: 'Steins;Gate', aliases: ['sg'], anilistId: 9253, year: 2011, format: 'TV', length: 24, creator: 'White Fox', score: 9.1, members: 2660000, genres: ['Drama', 'Sci-Fi', 'Thriller'], color: '#475569', emojis: '🍌📱⏳🧪', clue: { fr: 'Chaleur d\'été, lignes d\'univers divergentes et effet papillon implacable.', en: 'Sweltering summer heat, diverging timelines and a brutal butterfly effect.' } },
    { id: 'onepiece', title: 'One Piece', aliases: ['op'], anilistId: 21, year: 1999, format: 'TV', length: 1122, creator: 'Toei Animation', score: 8.7, members: 2520000, genres: ['Action', 'Adventure', 'Fantasy'], color: '#1d4ed8', emojis: '👒🏴‍☠️🌊🍎', clue: { fr: 'Îles excentriques, siècle oublié et rêve transmis de génération en génération.', en: 'Bizarre islands, an erased century and an inherited dream across the sea.' } },
    { id: 'codegeass', title: 'Code Geass', aliases: ['cg'], anilistId: 1575, year: 2006, format: 'TV', length: 50, creator: 'Sunrise', score: 8.7, members: 2340000, genres: ['Action', 'Mecha', 'Sci-Fi'], color: '#581c87', emojis: '♟️👁️🎭🤖', clue: { fr: 'Empire colonial, stratégie d\'échecs grandeur nature et sacrifice théâtral.', en: 'An occupying empire, grand chessboard tactics and a theatrical sacrifice.' } },
    { id: 'rezero', title: 'Re:ZERO', aliases: ['rezero'], anilistId: 21355, year: 2016, format: 'TV', length: 66, creator: 'White Fox', score: 8.2, members: 2290000, genres: ['Drama', 'Fantasy', 'Psychological'], color: '#4c1d95', emojis: '🔄❄️🐇⏳', clue: { fr: 'Boucle douloureuse imposée en silence et lutte contre son propre orgueil.', en: 'A secret painful reset loop forcing someone to confront their own flaws.' } },
    { id: 'mobpsycho', title: 'Mob Psycho 100', aliases: ['mp100'], anilistId: 21507, year: 2016, format: 'TV', length: 37, creator: 'Bones', score: 8.5, members: 2220000, genres: ['Action', 'Comedy', 'Supernatural'], color: '#0f766e', emojis: '🥦💯🥄👻', clue: { fr: 'Jauge émotionnelle silencieuse, remise en forme et apprentissage de l\'estime de soi.', en: 'A ticking emotional meter, fitness goals and learning true self-worth.' } },
    { id: 'haikyuu', title: 'Haikyuu!!', aliases: ['haikyu'], anilistId: 20464, year: 2014, format: 'TV', length: 85, creator: 'Production I.G', score: 8.5, members: 2090000, genres: ['Comedy', 'Drama', 'Sports'], color: '#ea580c', emojis: '🏐🐦‍⬛⚡🏟️', clue: { fr: 'Ancien géant déchu sur le parquet, passes millimétrées et soif de revanche.', en: 'Fallen former champions on the court, split-second timing and rivalry.' } },
    { id: 'bleach', title: 'Bleach', aliases: ['tybw'], anilistId: 269, year: 2004, format: 'TV', length: 406, creator: 'Pierrot', score: 8.0, members: 2060000, genres: ['Action', 'Adventure', 'Supernatural'], color: '#0e7490', emojis: '⚔️👘🦋💀', clue: { fr: 'Équilibre entre monde vivant et au-delà, divisions armées et lames évolutives.', en: 'Balance between realms, thirteen divisions and blades with hidden names.' } },
    { id: 'parasyte', title: 'Parasyte: The Maxim', aliases: ['kiseijuu'], anilistId: 20623, year: 2014, format: 'TV', length: 24, creator: 'Madhouse', score: 8.3, members: 1960000, genres: ['Action', 'Horror', 'Sci-Fi'], color: '#334155', emojis: '✋👁️🧬🩸', clue: { fr: 'Cohabitation forcée avec un pragmatisme froid qui remet en cause l\'humanité.', en: 'Forced symbiosis with cold logic that questions what makes us human.' } },
    { id: 'cowboybebop', title: 'Cowboy Bebop', aliases: ['bebop'], anilistId: 1, year: 1998, format: 'TV', length: 26, creator: 'Sunrise', score: 8.8, members: 1930000, genres: ['Action', 'Adventure', 'Sci-Fi'], color: '#92400e', emojis: '🎷🚀🐕🚬', clue: { fr: 'Mélancolie jazz, dettes spatiales et fantômes d\'un passé qu\'on ne fuit pas.', en: 'Noir jazz melancholy, space bounties and ghosts of the past.' } },
    { id: 'evangelion', title: 'Neon Genesis Evangelion', aliases: ['eva', 'nge'], anilistId: 30, year: 1995, format: 'TV', length: 26, creator: 'Gainax', score: 8.4, members: 1910000, genres: ['Action', 'Mecha', 'Psychological'], color: '#6b21a8', emojis: '🤖🎧🌊🧠', clue: { fr: 'Dilemme du hérisson, solitude adolescente et apocalypse biblique.', en: 'The hedgehog\'s dilemma, crushing isolation and biblical apocalypse.' } },
    { id: 'violet', title: 'Violet Evergarden', aliases: ['violet'], anilistId: 21827, year: 2018, format: 'TV', length: 13, creator: 'Kyoto Animation', score: 8.7, members: 1850000, genres: ['Drama', 'Fantasy', 'Slice of Life'], color: '#0369a1', emojis: '✉️⌨️💚🌊', clue: { fr: 'Reconstruction d\'après-guerre à travers les mots que d\'autres n\'osent pas dire.', en: 'Post-war healing through putting unspoken feelings onto paper.' } },
    { id: 'jojo', title: 'JoJo\'s Bizarre Adventure', aliases: ['jjba', 'jojo'], anilistId: 14719, year: 2012, format: 'TV', length: 190, creator: 'David Production', score: 8.4, members: 1840000, genres: ['Action', 'Adventure', 'Supernatural'], color: '#a21caf', emojis: '🗿⭐🕰️💅', clue: { fr: 'Destin générationnel, références rock et affrontements à règles absurdes.', en: 'Multi-generational fate, classic rock references and mind-bending rules.' } },
    { id: 'kaguya', title: 'Kaguya-sama: Love Is War', aliases: ['kaguya'], anilistId: 101921, year: 2019, format: 'TV', length: 37, creator: 'A-1 Pictures', score: 8.5, members: 1820000, genres: ['Comedy', 'Psychological', 'Romance'], color: '#be123c', emojis: '💘🧠🎀📊', clue: { fr: 'Orgueil démesuré dans une salle de conseil où avouer équivaut à perdre.', en: 'Weaponized pride inside a student council where confessing means defeat.' } },
    { id: 'drstone', title: 'Dr. Stone', aliases: ['senku'], anilistId: 105333, year: 2019, format: 'TV', length: 69, creator: 'TMS Entertainment', score: 8.3, members: 1750000, genres: ['Adventure', 'Comedy', 'Sci-Fi'], color: '#047857', emojis: '🗿🧪💡🌿', clue: { fr: 'Retour à l\'âge de pierre et feuille de route technologique accélérée.', en: 'Back to the Stone Age with an accelerated tech tree from scratch.' } },
    { id: 'vinland', title: 'Vinland Saga', aliases: ['vs'], anilistId: 101348, year: 2019, format: 'TV', length: 48, creator: 'WIT / MAPPA', score: 8.8, members: 1710000, genres: ['Action', 'Adventure', 'Drama'], color: '#78350f', emojis: '🪓⛵🌾❄️', clue: { fr: 'Mer du Nord, colère aveugle et rédemption lente au bout d\'une charrue.', en: 'Northern seas, blind rage and slow redemption behind a wooden plow.' } },
    { id: 'csm', title: 'Chainsaw Man', aliases: ['csm'], anilistId: 127230, year: 2022, format: 'TV', length: 12, creator: 'MAPPA', score: 8.5, members: 1680000, genres: ['Action', 'Dark Fantasy', 'Horror'], color: '#b91c1c', emojis: '🪚🐕🍞🩸', clue: { fr: 'Rêves minuscules, contrats cruels et peurs collectives incarnées.', en: 'Tiny mundane dreams, cruel contracts and primal fears given flesh.' } },
    { id: 'spyxfamily', title: 'Spy x Family', aliases: ['sxf'], anilistId: 140960, year: 2022, format: 'TV', length: 37, creator: 'WIT / CloverWorks', score: 8.5, members: 1650000, genres: ['Action', 'Comedy', 'Slice of Life'], color: '#0f766e', emojis: '🥜🕵️‍♀️🔪🐶', clue: { fr: 'Guerre froide fictive, foyer de couverture et trois secrets sous un même toit.', en: 'Fictional Cold War, a cover household and three double lives under one roof.' } },
    { id: 'dbz', title: 'Dragon Ball Z', aliases: ['dbz'], anilistId: 813, year: 1989, format: 'TV', length: 291, creator: 'Toei Animation', score: 8.2, members: 1280000, genres: ['Action', 'Adventure', 'Sci-Fi'], color: '#d97706', emojis: '🐉🌕⚡☁️', clue: { fr: 'Origines extraterrestres, gravité décuplée et surenchère cosmique culte.', en: 'Alien heritage, gravity training and iconic cosmic escalations.' } },
    { id: 'monster', title: 'Monster', aliases: ['urasawa'], anilistId: 19, year: 2004, format: 'TV', length: 74, creator: 'Madhouse', score: 8.9, members: 1240000, genres: ['Drama', 'Mystery', 'Psychological'], color: '#3f3f46', emojis: '🩺📖🇩🇪🔫', clue: { fr: 'Dilemme éthique au bloc opératoire et traque silencieuse en Europe centrale.', en: 'An ethical choice in the ER and a haunting pursuit across Central Europe.' } },
    { id: 'edgerunners', title: 'Cyberpunk: Edgerunners', aliases: ['cyberpunk'], anilistId: 120377, year: 2022, format: 'ONA', length: 10, creator: 'Trigger', score: 8.6, members: 1180000, genres: ['Action', 'Drama', 'Sci-Fi'], color: '#ca8a04', emojis: '🦾🌆🌙💉', clue: { fr: 'Vitesse surhumaine, folie chromée et promesse lunaire dans une ville vorace.', en: 'Overclocked chrome, cyberpsychosis and a quiet promise under the moon.' } },
    { id: 'frieren', title: 'Frieren: Beyond Journey\'s End', aliases: ['frieren', 'sousou no frieren'], anilistId: 154587, year: 2023, format: 'TV', length: 28, creator: 'Madhouse', score: 9.3, members: 1120000, genres: ['Adventure', 'Drama', 'Fantasy'], color: '#4338ca', emojis: '🪄🧳⏳🪦', clue: { fr: 'L\'histoire commence quand la quête épique se termine et que le temps file trop vite.', en: 'Begins after the epic quest ends, measuring a century in fleeting memories.' } },
    { id: 'sololeveling', title: 'Solo Leveling', aliases: ['sl'], anilistId: 151807, year: 2024, format: 'TV', length: 25, creator: 'A-1 Pictures', score: 8.4, members: 1090000, genres: ['Action', 'Adventure', 'Fantasy'], color: '#1e3a8a', emojis: '🌀🗡️👤👑', clue: { fr: 'Statues souriantes, quêtes quotidiennes imposées et ascension solitaire depuis tout en bas.', en: 'Smiling statues, mandatory daily quests and a solitary climb from the very bottom.' } },
    { id: 'oshinoko', title: 'Oshi no Ko', aliases: ['onk'], anilistId: 150672, year: 2023, format: 'TV', length: 24, creator: 'Doga Kobo', score: 8.6, members: 980000, genres: ['Drama', 'Mystery', 'Supernatural'], color: '#be185d', emojis: '🌟🎤🎭🔍', clue: { fr: 'Mensonges de scène, coulisses impitoyables de l\'industrie et enquête secrète.', en: 'Glittering stage lies, ruthless industry politics and a hidden vendetta.' } },
    { id: 'dandadan', title: 'Dandadan', aliases: ['dan da dan'], anilistId: 171018, year: 2024, format: 'TV', length: 12, creator: 'Science SARU', score: 8.5, members: 740000, genres: ['Action', 'Comedy', 'Sci-Fi'], color: '#dc2626', emojis: '👽👻🏃‍♂️🍌', clue: { fr: 'Pari stupide entre folklore occulte et enlèvements spatiaux à 100 à l\'heure.', en: 'A reckless bet colliding urban legends and UFOs at breakneck speed.' } },

    // Cult & Niche Anime Gems!
    { id: 'samuraichamploo', title: 'Samurai Champloo', aliases: ['champloo'], anilistId: 205, year: 2004, format: 'TV', length: 26, creator: 'Manglobe', score: 8.5, members: 1320000, genres: ['Action', 'Adventure', 'Comedy'], color: '#b45309', emojis: '🌻⚔️🎧🏯', clue: { fr: 'Road-trip période Edo rythmé au hip-hop sur la piste d\'un parfum floral.', en: 'An Edo-period road trip scored by hip-hop, following a floral scent.' } },
    { id: 'madeinabyss', title: 'Made in Abyss', aliases: ['mia'], anilistId: 97986, year: 2017, format: 'TV', length: 25, creator: 'Kinema Citrus', score: 8.7, members: 1410000, genres: ['Adventure', 'Dark Fantasy', 'Mystery'], color: '#065f46', emojis: '🕳️🧭🎒⚠️', clue: { fr: 'Descente sans retour par paliers de plus en plus cruels sous des airs de conte.', en: 'A one-way descent through increasingly merciless layers beneath a storybook surface.' } },
    { id: 'gurrenlagann', title: 'Gurren Lagann', aliases: ['ttgl'], anilistId: 2001, year: 2007, format: 'TV', length: 27, creator: 'Gainax', score: 8.6, members: 1620000, genres: ['Action', 'Adventure', 'Mecha'], color: '#c2410c', emojis: '🔩🕶️🌌🤖', clue: { fr: 'Villages souterrains, percée vers la surface et démesure galactique.', en: 'Underground villages, breaking through the ceiling and cosmic escalation.' } },
    { id: 'fatezero', title: 'Fate/Zero', aliases: ['fz'], anilistId: 10087, year: 2011, format: 'TV', length: 25, creator: 'ufotable', score: 8.3, members: 1490000, genres: ['Action', 'Dark Fantasy', 'Supernatural'], color: '#1e1b4b', emojis: '🏆⚔️🕯️♟️', clue: { fr: 'Sept mages invoquent des figures historiques dans une guerre nocturne sans merci.', en: 'Seven mages summon historical legends into a ruthless nighttime battle royale.' } },
    { id: 'mushoku', title: 'Mushoku Tensei', aliases: ['mt'], anilistId: 108465, year: 2021, format: 'TV', length: 48, creator: 'Studio Bind', score: 8.4, members: 1380000, genres: ['Adventure', 'Drama', 'Fantasy'], color: '#15803d', emojis: '📖🌍🪄🚶', clue: { fr: 'Seconde chance dès le berceau dans un vaste continent aux catastrophes magiques.', en: 'A flawed second chance from infancy across a vast continent after a magical disaster.' } },
    { id: 'devilman', title: 'Devilman Crybaby', aliases: ['devilman'], anilistId: 98460, year: 2018, format: 'ONA', length: 10, creator: 'Science SARU', score: 7.8, members: 1210000, genres: ['Action', 'Horror', 'Psychological'], color: '#7f1d1d', emojis: '🏃‍♂️😈💧🔥', clue: { fr: 'Empathie débordante, paranoïa collective et final apocalyptique psychédélique.', en: 'Overflowing empathy, mass paranoia and a psychedelic apocalyptic descent.' } },
    { id: 'gto', title: 'Great Teacher Onizuka', aliases: ['gto'], anilistId: 245, year: 1999, format: 'TV', length: 43, creator: 'Pierrot', score: 8.7, members: 860000, genres: ['Comedy', 'Drama', 'Slice of Life'], color: '#b45309', emojis: '🏍️🏫🔨🚬', clue: { fr: 'Méthodes pédagogiques hors-la-loi face à la classe la plus rebelle du lycée.', en: 'Outlaw teaching methods against the most hostile classroom in Tokyo.' } },
    { id: 'dororo', title: 'Dororo', aliases: ['hyakkimaru'], anilistId: 101347, year: 2019, format: 'TV', length: 24, creator: 'MAPPA', score: 8.3, members: 1050000, genres: ['Action', 'Adventure', 'Dark Fantasy'], color: '#450a0a', emojis: '🗡️🔥👁️👂', clue: { fr: 'Un pacte paternel monstrueux laisse un enfant sans sens, parti reconquérir son corps.', en: 'A father\'s horrific bargain leaves a child stripped of his senses, hunting to reclaim them.' } },
    { id: 'eightysix', title: '86 EIGHTY-SIX', aliases: ['86', 'eighty six'], anilistId: 116589, year: 2021, format: 'TV', length: 23, creator: 'A-1 Pictures', score: 8.3, members: 740000, genres: ['Action', 'Drama', 'Mecha'], color: '#334155', emojis: '🎧🕷️❄️🎖️', clue: { fr: 'Une guerre prétendument sans victimes humaines vue des deux côtés de la radio.', en: 'A supposedly "unmanned" war experienced from opposite ends of a radio link.' } },
    { id: 'mushishi', title: 'Mushishi', aliases: ['ginko'], anilistId: 457, year: 2005, format: 'TV', length: 46, creator: 'Artland', score: 8.7, members: 830000, genres: ['Adventure', 'Mystery', 'Slice of Life'], color: '#14532d', emojis: '🌿🌫️🚬🐛', clue: { fr: 'Contes contemplatifs en montagne sur des formes de vie primitives invisibles.', en: 'Quiet mountain folklore about unseen primordial lifeforms drifting near humans.' } },
    { id: 'lain', title: 'Serial Experiments Lain', aliases: ['lain', 'sel'], anilistId: 339, year: 1998, format: 'TV', length: 13, creator: 'Triangle Staff', score: 8.1, members: 820000, genres: ['Drama', 'Mystery', 'Psychological'], color: '#1e1b4b', emojis: '🔌🐻💻📡', clue: { fr: 'Bourdonnement des lignes électriques et frontière dissoute entre réseau et réel.', en: 'Humming power lines and a dissolving border between the Wired and reality.' } },
    { id: 'baccano', title: 'Baccano!', aliases: ['baccano'], anilistId: 2251, year: 2007, format: 'TV', length: 16, creator: 'Brain\'s Base', score: 8.4, members: 870000, genres: ['Action', 'Comedy', 'Mystery'], color: '#7c2d12', emojis: '🚂🎩🧪🎷', clue: { fr: 'Années 1930, train transcontinental, mafia et élixir d\'immortalité dans le désordre.', en: '1930s mobsters, a cross-country train and an immortality elixir told out of order.' } },
    { id: 'bananafish', title: 'Banana Fish', aliases: ['bf'], anilistId: 100388, year: 2018, format: 'TV', length: 24, creator: 'MAPPA', score: 8.5, members: 790000, genres: ['Action', 'Drama', 'Thriller'], color: '#ca8a04', emojis: '🍌🗽🔫📷', clue: { fr: 'Gangs de New York, drogue mystérieuse et amitié lumineuse au cœur d\'un complot.', en: 'New York street gangs, a mysterious drug code and a fierce bond inside a conspiracy.' } },
    { id: 'shinsekaiyori', title: 'From the New World', aliases: ['shinsekai yori', 'ssy'], anilistId: 13125, year: 2012, format: 'TV', length: 25, creator: 'A-1 Pictures', score: 8.3, members: 710000, genres: ['Drama', 'Mystery', 'Sci-Fi'], color: '#134e4a', emojis: '🏞️🧠🐀🔥', clue: { fr: 'Utopie rurale mille ans dans le futur dont l\'harmonie cache un contrôle terrifiant.', en: 'A pastoral utopia a thousand years ahead whose peace rests on dark conditioning.' } },
    { id: 'ergoproxy', title: 'Ergo Proxy', aliases: ['ergo'], anilistId: 790, year: 2006, format: 'TV', length: 23, creator: 'Manglobe', score: 7.9, members: 680000, genres: ['Mystery', 'Psychological', 'Sci-Fi'], color: '#18181b', emojis: '🏙️🤖🦠🏜️', clue: { fr: 'Cité sous dôme, androïdes infectés par la conscience et voyage philosophique en terres mortes.', en: 'A domed city, androids infected with self-awareness and a bleak wasteland quest.' } },
    { id: 'nana', title: 'NANA', aliases: ['nana'], anilistId: 877, year: 2006, format: 'TV', length: 47, creator: 'Madhouse', score: 8.5, members: 730000, genres: ['Drama', 'Music', 'Romance'], color: '#881337', emojis: '🍓🎸🏠🚬', clue: { fr: 'Deux jeunes femmes au même prénom dans un train enneigé vers Tokyo.', en: 'Two opposite women sharing a name meet on a snowbound train to Tokyo.' } },
    { id: 'ippo', title: 'Hajime no Ippo', aliases: ['ippo'], anilistId: 263, year: 2000, format: 'TV', length: 127, creator: 'Madhouse', score: 8.8, members: 670000, genres: ['Comedy', 'Drama', 'Sports'], color: '#1d4ed8', emojis: '🥊🍃🚤🔔', clue: { fr: 'Attraper des feuilles au vol pour découvrir ce que signifie vraiment être fort.', en: 'Catching falling leaves to learn what it truly means to be strong.' } },
    { id: 'dorohedoro', title: 'Dorohedoro', aliases: ['caiman'], anilistId: 105228, year: 2020, format: 'TV', length: 12, creator: 'MAPPA', score: 8.1, members: 650000, genres: ['Action', 'Comedy', 'Dark Fantasy'], color: '#3f6212', emojis: '🐊🥟🚪🍄', clue: { fr: 'Bidonville crasseux, fumée magique, gyoza maison et amnésie reptilienne.', en: 'Grimy alleys, magic smoke, homemade gyoza and reptilian amnesia.' } },
    { id: 'bocchi', title: 'Bocchi the Rock!', aliases: ['bocchi', 'btr'], anilistId: 130003, year: 2022, format: 'TV', length: 12, creator: 'CloverWorks', score: 8.8, members: 640000, genres: ['Comedy', 'Music', 'Slice of Life'], color: '#be185d', emojis: '🎸📦🩷🎤', clue: { fr: 'Anxiété sociale extrême, vidéos anonymes dans un placard et scène rock à Shimokitazawa.', en: 'Crippling social anxiety, closet guitar covers and a tiny live house stage.' } },
    { id: 'summertime', title: 'Summer Time Rendering', aliases: ['str'], anilistId: 129201, year: 2022, format: 'TV', length: 25, creator: 'OLM', score: 8.5, members: 610000, genres: ['Mystery', 'Supernatural', 'Thriller'], color: '#0369a1', emojis: '🏝️👤🔄🎆', clue: { fr: 'Funérailles estivales sur une petite île et ombres qui remplacent les vivants.', en: 'A summer funeral on a quiet island where shadows quietly replace the living.' } },
    { id: 'apothecary', title: 'The Apothecary Diaries', aliases: ['kusuriya', 'maomao'], anilistId: 161645, year: 2023, format: 'TV', length: 48, creator: 'OLM', score: 8.9, members: 590000, genres: ['Drama', 'Historical', 'Mystery'], color: '#047857', emojis: '🌿🧪🏯🍵', clue: { fr: 'Palais impérial, intrigues de cour et passion dévorante pour les poisons.', en: 'Imperial inner palace intrigue solved by an obsessive connoisseur of poisons.' } },
    { id: 'dungeonmeshi', title: 'Delicious in Dungeon', aliases: ['dungeon meshi', 'dunmeshi'], anilistId: 153518, year: 2024, format: 'TV', length: 24, creator: 'Trigger', score: 8.6, members: 510000, genres: ['Adventure', 'Comedy', 'Fantasy'], color: '#b45309', emojis: '🍳🐉🍄🍲', clue: { fr: 'Mission de sauvetage sans argent : l\'écosystème du donjon passe à la casserole.', en: 'A broke rescue party turns an entire dungeon ecosystem into gourmet meals.' } },
    { id: 'vivy', title: 'Vivy: Fluorite Eye\'s Song', aliases: ['vivy'], anilistId: 128546, year: 2021, format: 'TV', length: 13, creator: 'WIT Studio', score: 8.4, members: 570000, genres: ['Action', 'Music', 'Sci-Fi'], color: '#0284c7', emojis: '🎤🤖🧸⏳', clue: { fr: 'Une chanteuse IA d\'un parc d\'attractions embarquée sur un siècle pour éviter une guerre.', en: 'A theme-park songstress AI pulled into a 100-year mission to avert catastrophe.' } },
    { id: 'oddtaxi', title: 'Odd Taxi', aliases: ['odokawa'], anilistId: 128547, year: 2021, format: 'TV', length: 13, creator: 'OLM', score: 8.7, members: 520000, genres: ['Drama', 'Mystery', 'Thriller'], color: '#ca8a04', emojis: '🚕🦭📱🎤', clue: { fr: 'Conversations nocturnes sur la banquette arrière qui convergent vers une disparition.', en: 'Late-night backseat conversations gradually converging on a missing-person case.' } },
    { id: 'sangatsu', title: 'March Comes in Like a Lion', aliases: ['3-gatsu', 'sangatsu'], anilistId: 21366, year: 2016, format: 'TV', length: 44, creator: 'Shaft', score: 8.4, members: 510000, genres: ['Drama', 'Slice of Life', 'Sports'], color: '#1d4ed8', emojis: '☖🌉🐱🍲', clue: { fr: 'Jeune prodige solitaire en bord de rivière réchauffé par trois sœurs lumineuses.', en: 'A lonely riverside board-game prodigy slowly thawed by three warm sisters.' } },
    { id: 'houseki', title: 'Land of the Lustrous', aliases: ['houseki no kuni', 'hnk'], anilistId: 98707, year: 2017, format: 'TV', length: 12, creator: 'Orange', score: 8.4, members: 480000, genres: ['Action', 'Drama', 'Fantasy'], color: '#0d9488', emojis: '💎🌙⚔️❄️', clue: { fr: 'Êtres minéraux fragiles défendant leur île contre des silhouettes venues de la Lune.', en: 'Fragile crystalline beings defending their shore against silent lunar visitors.' } },
    { id: 'pingpong', title: 'Ping Pong the Animation', aliases: ['ping pong'], anilistId: 20607, year: 2014, format: 'TV', length: 11, creator: 'Tatsunoko', score: 8.6, members: 430000, genres: ['Drama', 'Psychological', 'Sports'], color: '#dc2626', emojis: '🏓🤖🦸‍♂️🌊', clue: { fr: 'Trait nerveux et expressif sur le talent brut, l\'ego et l\'amitié autour d\'une table.', en: 'Raw kinetic art exploring talent, ego and friendship across a table.' } },
    { id: 'linkclick', title: 'Link Click', aliases: ['shiguang dailiren'], anilistId: 126403, year: 2021, format: 'ONA', length: 23, creator: 'LAN Studio', score: 8.7, members: 410000, genres: ['Drama', 'Mystery', 'Supernatural'], color: '#1e293b', emojis: '📷👏⏳🏃', clue: { fr: 'Un studio photo discret où un claquement de mains permet d\'entrer dans un cliché.', en: 'A quiet photo shop where clapping hands lets you step inside a snapshot.' } },
    { id: 'heavenly', title: 'Heavenly Delusion', aliases: ['tengoku daimakyo'], anilistId: 155783, year: 2023, format: 'TV', length: 13, creator: 'Production I.G', score: 8.2, members: 400000, genres: ['Adventure', 'Mystery', 'Sci-Fi'], color: '#0f766e', emojis: '🏫🧱🔫🌅', clue: { fr: 'Deux récits en parallèle : un jardin clos parfait et un Japon en ruines plein de monstres.', en: 'Two parallel threads: a sheltered utopia and a ruined Japan stalked by monsters.' } },
    { id: 'sonnyboy', title: 'Sonny Boy', aliases: ['sonny boy'], anilistId: 132126, year: 2021, format: 'TV', length: 12, creator: 'Madhouse', score: 7.8, members: 360000, genres: ['Mystery', 'Psychological', 'Sci-Fi'], color: '#4338ca', emojis: '🏫🌌🧭🐈', clue: { fr: 'Un collège entier dérive soudain dans un néant sans règle ni musique de fond.', en: 'An entire school drifts abruptly into surreal pocket worlds with shifting rules.' } },
    { id: 'tatami', title: 'The Tatami Galaxy', aliases: ['yojouhan'], anilistId: 7785, year: 2010, format: 'TV', length: 11, creator: 'Madhouse', score: 8.6, members: 350000, genres: ['Comedy', 'Mystery', 'Psychological'], color: '#d97706', emojis: '🎓🚲🍜🔄', clue: { fr: 'Débit verbal frénétique à Kyoto en quête d\'une vie étudiante couleur de rose.', en: 'Rapid-fire Kyoto monologues chasing an elusive rose-colored campus life.' } },
    { id: 'pluto', title: 'Pluto', aliases: ['pluto', 'astro'], anilistId: 99088, year: 2023, format: 'ONA', length: 8, creator: 'Studio M2', score: 8.5, members: 310000, genres: ['Action', 'Mystery', 'Sci-Fi'], color: '#334155', emojis: '🤖🎹🔍🌧️', clue: { fr: 'Les sept machines les plus avancées au monde tombent une à une sous enquête d\'Europol.', en: 'The world\'s seven most advanced robots are hunted down under an Europol inquiry.' } },
    { id: 'rakugo', title: 'Shouwa Genroku Rakugo Shinjuu', aliases: ['rakugo'], anilistId: 20972, year: 2016, format: 'TV', length: 25, creator: 'Studio Deen', score: 8.6, members: 295000, genres: ['Drama', 'Historical'], color: '#78350f', emojis: '🪭🎭👘⏳', clue: { fr: 'Un art conté traditionnel en train de s\'éteindre et une rivalité tragique sur scène.', en: 'A fading traditional storytelling art and a tragic lifetime rivalry on stage.' } },
    { id: 'kaiji', title: 'Kaiji: Ultimate Survivor', aliases: ['kaiji'], anilistId: 3002, year: 2007, format: 'TV', length: 52, creator: 'Madhouse', score: 8.3, members: 330000, genres: ['Psychological', 'Thriller'], color: '#18181b', emojis: '✊📄✂️🛳️', clue: { fr: 'Dettes abyssales, navire clandestin et paris psychologiques à enjeux extrêmes.', en: 'Crushing debt, a secret cruise ship and razor-thin psychological gambles.' } },
    { id: 'mononoke', title: 'Mononoke', aliases: ['kusuriuri'], anilistId: 2246, year: 2007, format: 'TV', length: 12, creator: 'Toei Animation', score: 8.4, members: 270000, genres: ['Fantasy', 'Horror', 'Mystery'], color: '#991b1b', emojis: '🎨🗡️🏮👁️', clue: { fr: 'Estampes ukiyo-e animées où un voyageur doit percer Forme, Vérité et Raison.', en: 'Animated woodblock prints where a wanderer must uncover Form, Truth and Reason.' } },
    { id: 'logh', title: 'Legend of the Galactic Heroes', aliases: ['logh', 'gineiden'], anilistId: 820, year: 1988, format: 'OVA', length: 110, creator: 'Artland', score: 9.0, members: 325000, genres: ['Drama', 'Sci-Fi'], color: '#1e3a8a', emojis: '🚀🏛️🍵🎻', clue: { fr: 'Opéra spatial fleuve opposant deux stratèges de génie entre empire et démocratie.', en: 'A grand space opera pitting two tactical geniuses across empire and democracy.' } }
  ],

  manga: [
    // Classics + Cult & Niche Manga / Manhwa
    { id: 'm_berserk', title: 'Berserk', aliases: ['guts'], anilistId: 30002, year: 1989, format: 'Japan', length: 376, creator: 'Kentaro Miura', score: 9.5, members: 740000, genres: ['Action', 'Dark Fantasy', 'Horror'], color: '#450a0a', emojis: '🌑🗡️🦅🩸', clue: { fr: 'Marque maudite, ambition dévorante et rage de survivre au milieu des ténèbres.', en: 'A cursed brand, devouring ambition and sheer refusal to die in the dark.' } },
    { id: 'm_onepiece', title: 'One Piece (Manga)', aliases: ['op'], anilistId: 30013, year: 1997, format: 'Japan', length: 1135, creator: 'Eiichiro Oda', score: 9.2, members: 680000, genres: ['Action', 'Adventure', 'Fantasy'], color: '#1d4ed8', emojis: '👒🗺️⚓🏴‍☠️', clue: { fr: 'Fresque maritime monumentale à la construction d\'univers millimétrée depuis 1997.', en: 'A monumental maritime epic with decades of tightly woven world-building.' } },
    { id: 'm_sololeveling', title: 'Solo Leveling (Manhwa)', aliases: ['sl'], anilistId: 105398, year: 2018, format: 'South Korea', length: 200, creator: 'Chugong / DUBU', score: 8.7, members: 620000, genres: ['Action', 'Adventure', 'Fantasy'], color: '#1e3a8a', emojis: '🌀🗡️👤💜', clue: { fr: 'Portails bleus, fenêtre de système invisible aux autres et armée silencieuse.', en: 'Blue dungeon gates, a private system interface and a silent dark army.' } },
    { id: 'm_csm', title: 'Chainsaw Man (Manga)', aliases: ['csm'], anilistId: 105778, year: 2018, format: 'Japan', length: 188, creator: 'Tatsuki Fujimoto', score: 8.7, members: 610000, genres: ['Action', 'Dark Fantasy', 'Horror'], color: '#b91c1c', emojis: '🪚🐕🚪🩸', clue: { fr: 'Mise en scène cinématographique brute, portes interdites et humour noir.', en: 'Raw cinematic paneling, forbidden doors and pitch-black humor.' } },
    { id: 'm_vagabond', title: 'Vagabond', aliases: ['musashi'], anilistId: 30656, year: 1998, format: 'Japan', length: 327, creator: 'Takehiko Inoue', score: 9.2, members: 470000, genres: ['Action', 'Adventure', 'Drama'], color: '#78350f', emojis: '🖌️⚔️🌾⛰️', clue: { fr: 'Encre de Chine virtuose et méditation silencieuse sur ce que signifie « invincible ».', en: 'Virtuoso brush inkwork and quiet meditation on what "invincible" really means.' } },
    { id: 'm_punpun', title: 'Goodnight Punpun', aliases: ['oyasumi punpun', 'punpun'], anilistId: 34632, year: 2007, format: 'Japan', length: 147, creator: 'Inio Asano', score: 9.0, members: 460000, genres: ['Drama', 'Psychological', 'Slice of Life'], color: '#334155', emojis: '🐤☁️🔭💔', clue: { fr: 'Récit réaliste impitoyable dont le héros est volontairement dessiné comme un croquis enfantin.', en: 'Unflinching realism whose protagonist is deliberately sketched like a tiny doodle.' } },
    { id: 'm_vinland', title: 'Vinland Saga (Manga)', aliases: ['vs'], anilistId: 30642, year: 2005, format: 'Japan', length: 217, creator: 'Makoto Yukimura', score: 9.1, members: 390000, genres: ['Action', 'Adventure', 'Drama'], color: '#92400e', emojis: '🪓⛵🌾🕊️', clue: { fr: 'De la fureur guerrière du XIe siècle à la fondation utopique d\'une terre sans armes.', en: 'From 11th-century fury to attempting a weaponless settlement across the ocean.' } },
    { id: 'm_tog', title: 'Tower of God', aliases: ['tog'], anilistId: 85143, year: 2010, format: 'South Korea', length: 652, creator: 'SIU', score: 8.4, members: 360000, genres: ['Action', 'Adventure', 'Fantasy'], color: '#1e3a5f', emojis: '🗼🚪🐢⭐', clue: { fr: 'Ascension verticale interminable, jeux de trahison et étoiles promises au sommet.', en: 'An endless vertical climb, betrayal games and stars promised at the summit.' } },
    { id: 'm_orv', title: 'Omniscient Reader\'s Viewpoint', aliases: ['orv', 'lecteur omniscient'], anilistId: 119257, year: 2020, format: 'South Korea', length: 245, creator: 'singNsong / Sleepy-C', score: 8.8, members: 310000, genres: ['Action', 'Adventure', 'Fantasy'], color: '#1e293b', emojis: '📱🚇✨📖', clue: { fr: 'Un lecteur anonyme détient seul le texte complet d\'une fin du monde regardée comme un spectacle.', en: 'One ordinary reader alone knows the full script of an apocalypse watched like a stream.' } },
    { id: 'm_monster', title: 'Monster (Manga)', aliases: ['urasawa'], anilistId: 30001, year: 1994, format: 'Japan', length: 162, creator: 'Naoki Urasawa', score: 9.1, members: 310000, genres: ['Drama', 'Mystery', 'Psychological'], color: '#3f3f46', emojis: '🩺📖🇩🇪🕯️', clue: { fr: 'Polar humaniste de haute précision sur la valeur égale de chaque vie.', en: 'A razor-sharp European thriller asking whether all lives carry equal weight.' } },
    { id: 'm_20cb', title: '20th Century Boys', aliases: ['20cb'], anilistId: 30003, year: 1999, format: 'Japan', length: 249, creator: 'Naoki Urasawa', score: 9.0, members: 295000, genres: ['Drama', 'Mystery', 'Sci-Fi'], color: '#475569', emojis: '👁️✋🎸🤖', clue: { fr: 'Un jeu de cabane d\'enfants en 1969 devient le plan d\'une secte planétaire trente ans plus tard.', en: 'A childhood secret-base game from 1969 becomes a real global cult plot decades later.' } },
    { id: 'm_kingdom', title: 'Kingdom', aliases: ['hara'], anilistId: 46765, year: 2006, format: 'Japan', length: 820, creator: 'Yasuhisa Hara', score: 9.0, members: 265000, genres: ['Action', 'Drama', 'Historical'], color: '#991b1b', emojis: '🐎🚩⚔️🏯', clue: { fr: 'Batailles antiques à cent mille hommes et stratégies d\'unification impériale.', en: 'Hundred-thousand-man ancient campaigns and brutal imperial unification.' } },
    { id: 'm_slamdunk', title: 'Slam Dunk', aliases: ['inoue'], anilistId: 30051, year: 1990, format: 'Japan', length: 276, creator: 'Takehiko Inoue', score: 9.1, members: 255000, genres: ['Comedy', 'Drama', 'Sports'], color: '#dc2626', emojis: '🏀🔴👟⏱️', clue: { fr: 'Débutant arrogant qui apprend les fondamentaux du rebond jusqu\'au tournoi national.', en: 'A loudmouthed rookie learning rebounds from scratch all the way to Nationals.' } },
    { id: 'm_tbate', title: 'The Beginning After the End', aliases: ['tbate'], anilistId: 109457, year: 2018, format: 'South Korea', length: 205, creator: 'TurtleMe', score: 8.5, members: 235000, genres: ['Action', 'Adventure', 'Fantasy'], color: '#0369a1', emojis: '👑👶🐉✨', clue: { fr: 'Souverain froid d\'un monde futuriste renaissant dans un continent de mana et d\'anciens dragons.', en: 'A cold monarch from a futuristic duel society reborn into a continent of mana.' } },
    { id: 'm_bastard', title: 'Bastard (Manhwa)', aliases: ['carnby kim'], anilistId: 86964, year: 2014, format: 'South Korea', length: 94, creator: 'Carnby Kim', score: 8.6, members: 185000, genres: ['Drama', 'Horror', 'Thriller'], color: '#18181b', emojis: '🔪🏠👓😰', clue: { fr: 'Huis clos familial étouffant où la plus grande menace dîne à la même table.', en: 'A suffocating household thriller where the monster eats dinner across the table.' } },
    { id: 'm_eleceed', title: 'Eleceed', aliases: ['kayden'], anilistId: 106929, year: 2018, format: 'South Korea', length: 335, creator: 'Son Jeho / ZHENA', score: 8.6, members: 145000, genres: ['Action', 'Comedy', 'Supernatural'], color: '#0284c7', emojis: '🐈⚡🏃‍♂️💥', clue: { fr: 'Mentor orgueilleux coincé dans une silhouette potelée à moustaches et élève à vitesse éclair.', en: 'A proud mentor stuck in a chubby furry body training a lightning-fast kid.' } },
    { id: 'm_sakamoto', title: 'Sakamoto Days', aliases: ['sakamoto'], anilistId: 125828, year: 2020, format: 'Japan', length: 198, creator: 'Yuto Suzuki', score: 8.4, members: 155000, genres: ['Action', 'Comedy', 'Slice of Life'], color: '#059669', emojis: '🏪👓🔫🍜', clue: { fr: 'Chorégraphies de combat inventives avec des objets du quotidien derrière une caisse enregistreuse.', en: 'Inventive action choreography using everyday store items behind a quiet counter.' } },
    { id: 'm_kagurabachi', title: 'Kagurabachi', aliases: ['chihiro'], anilistId: 169355, year: 2023, format: 'Japan', length: 68, creator: 'Takeru Hokazono', score: 8.3, members: 115000, genres: ['Action', 'Dark Fantasy', 'Supernatural'], color: '#111827', emojis: '🐟⚫🗡️🔥', clue: { fr: 'Se réveiller chaque matin avec une haine fraîche pour récupérer six lames forgées.', en: 'Waking up every morning with fresh hatred to reclaim six stolen blades.' } },
    { id: 'm_lookism', title: 'Lookism', aliases: ['ptj'], anilistId: 87423, year: 2014, format: 'South Korea', length: 535, creator: 'Park Tae-jun', score: 8.1, members: 140000, genres: ['Action', 'Drama', 'Slice of Life'], color: '#4f46e5', emojis: '🪞😴🥊🏙️', clue: { fr: 'Satire sociale sur les apparences qui bascule dans une guerre souterraine de gangs.', en: 'Social satire on beauty standards that spirals into underground gang warfare.' } },
    { id: 'm_windbreaker', title: 'Wind Breaker (Manhwa)', aliases: ['jay jo'], anilistId: 87502, year: 2013, format: 'South Korea', length: 530, creator: 'Jo Yongseok', score: 8.4, members: 98000, genres: ['Action', 'Drama', 'Sports'], color: '#0f766e', emojis: '🚲💨🧢🏆', clue: { fr: 'Pignons fixes, descentes nocturnes en ville et tournoi de rue clandestin.', en: 'Fixed-gear street sprints, midnight descents and an underground cycling league.' } },

    // Cult & Niche Manga / Manhwa Gems!
    { id: 'm_grandblue', title: 'Grand Blue', aliases: ['gb'], anilistId: 87395, year: 2014, format: 'Japan', length: 98, creator: 'Kenji Inoue', score: 9.0, members: 260000, genres: ['Comedy', 'Slice of Life'], color: '#0284c7', emojis: '🤿🔥🍵🌊', clue: { fr: 'Un club censé parler de plongée sous-marine mais surtout dédié au « thé oolong inflammable ».', en: 'Technically a university diving club, mostly dedicated to flammable oolong tea.' } },
    { id: 'm_gantz', title: 'Gantz', aliases: ['oku'], anilistId: 30564, year: 2000, format: 'Japan', length: 383, creator: 'Hiroya Oku', score: 8.1, members: 245000, genres: ['Action', 'Horror', 'Sci-Fi'], color: '#18181b', emojis: '⚫🔫👽⏱️', clue: { fr: 'Un appartement fermé à Tokyo, une sphère noire et cent points pour ressusciter.', en: 'A locked Tokyo apartment, a black sphere and a hundred points for freedom.' } },
    { id: 'm_homunculus', title: 'Homunculus', aliases: ['trepanation'], anilistId: 30936, year: 2003, format: 'Japan', length: 166, creator: 'Hideo Yamamoto', score: 8.3, members: 230000, genres: ['Drama', 'Horror', 'Psychological'], color: '#3f3f46', emojis: '🚗🕳️👁️🧠', clue: { fr: 'Un sans-abri vivant dans sa voiture accepte une opération crânienne contre de l\'argent.', en: 'A man living in his car agrees to a cranial surgery experiment for cash.' } },
    { id: 'm_firepunch', title: 'Fire Punch', aliases: ['agni'], anilistId: 97171, year: 2016, format: 'Japan', length: 83, creator: 'Tatsuki Fujimoto', score: 7.9, members: 225000, genres: ['Action', 'Dark Fantasy', 'Psychological'], color: '#991b1b', emojis: '🔥❄️🎬🥊', clue: { fr: 'Monde gelé, flammes inextinguibles et obsession bizarre pour le cinéma.', en: 'A frozen wasteland, inextinguishable flames and a strange obsession with cinema.' } },
    { id: 'm_claymore', title: 'Claymore', aliases: ['clare'], anilistId: 30583, year: 2001, format: 'Japan', length: 155, creator: 'Norihiro Yagi', score: 8.3, members: 215000, genres: ['Action', 'Dark Fantasy', 'Horror'], color: '#475569', emojis: '⚔️🥈👁️👹', clue: { fr: 'Guerrières aux yeux d\'argent numérotées et risque permanent d\'éveil monstrueux.', en: 'Numbered silver-eyed swordswomen walking the razor edge of monstrous awakening.' } },
    { id: 'm_blame', title: 'BLAME!', aliases: ['nihei', 'killy'], anilistId: 30149, year: 1997, format: 'Japan', length: 66, creator: 'Tsutomu Nihei', score: 8.4, members: 195000, genres: ['Action', 'Mystery', 'Sci-Fi'], color: '#111827', emojis: '🏗️🔫🌌🤫', clue: { fr: 'Quasi muet, mégastructure infinie qui grandit toute seule et arme gravitationnelle.', en: 'Near-silent wanderings through an infinitely sprawling megastructure with a gravity beam.' } },
    { id: 'm_dorohedoro', title: 'Dorohedoro (Manga)', aliases: ['q hayashida'], anilistId: 31133, year: 2000, format: 'Japan', length: 167, creator: 'Q Hayashida', score: 8.7, members: 190000, genres: ['Action', 'Comedy', 'Dark Fantasy'], color: '#3f6212', emojis: '🐊🥟🍄🚪', clue: { fr: 'Chaos punk illustré à l\'encre sale entre un trou crasseux et des mages excentriques.', en: 'Gritty punk chaos between a bleak slum and bizarre mask-wearing sorcerers.' } },
    { id: 'm_houseki', title: 'Land of the Lustrous (Manga)', aliases: ['houseki no kuni', 'hnk'], anilistId: 74489, year: 2012, format: 'Japan', length: 108, creator: 'Haruko Ichikawa', score: 9.0, members: 185000, genres: ['Action', 'Drama', 'Fantasy'], color: '#0d9488', emojis: '💎🌙🙏💔', clue: { fr: 'Métamorphose lente d\'un être de cristal au fil de dix mille ans de solitude.', en: 'A devastating ten-thousand-year transformation of a fragile crystalline being.' } },
    { id: 'm_akira', title: 'Akira (Manga)', aliases: ['otomo'], anilistId: 30664, year: 1982, format: 'Japan', length: 120, creator: 'Katsuhiro Otomo', score: 8.7, members: 175000, genres: ['Action', 'Sci-Fi', 'Thriller'], color: '#b91c1c', emojis: '🏍️💊🏙️💥', clue: { fr: 'Motards de Neo-Tokyo, projet militaire secret et catastrophe psychique monumentale.', en: 'Neo-Tokyo biker gangs, a secret military project and psychic devastation.' } },
    { id: 'm_witchhat', title: 'Witch Hat Atelier', aliases: ['wha', 'tongari boushi'], anilistId: 98263, year: 2016, format: 'Japan', length: 84, creator: 'Kamome Shirahama', score: 8.7, members: 160000, genres: ['Adventure', 'Drama', 'Fantasy'], color: '#1e3a8a', emojis: '✒️🎩✨📜', clue: { fr: 'Un secret interdit : la magie ne vient pas du sang mais du tracé d\'une plume.', en: 'A forbidden secret: magic isn\'t born in the blood, it\'s drawn with ink.' } },
    { id: 'm_real', title: 'Real', aliases: ['inoue'], anilistId: 30657, year: 1999, format: 'Japan', length: 98, creator: 'Takehiko Inoue', score: 9.0, members: 145000, genres: ['Drama', 'Psychological', 'Sports'], color: '#334155', emojis: '♿🏀🔥💔', clue: { fr: 'Trois destins cabossés qui apprennent à se relever sur un terrain de basket fauteuil.', en: 'Three bruised lives learning to rebuild themselves through wheelchair basketball.' } },
    { id: 'm_ajin', title: 'Ajin: Demi-Human', aliases: ['ajin', 'sato'], anilistId: 79865, year: 2012, format: 'Japan', length: 86, creator: 'Gamon Sakurai', score: 8.3, members: 140000, genres: ['Action', 'Horror', 'Mystery'], color: '#18181b', emojis: '💀🔄🎩🔫', clue: { fr: 'Immortels traqués par l\'État et un vieux joueur de jeux vidéo à la tactique glaçante.', en: 'Immortals hunted by governments and an elderly gamer with terrifying tactical genius.' } },
    { id: 'm_boxer', title: 'The Boxer', aliases: ['yu', 'jh'], anilistId: 118508, year: 2019, format: 'South Korea', length: 123, creator: 'JH', score: 8.8, members: 135000, genres: ['Action', 'Drama', 'Sports'], color: '#111827', emojis: '🥊❄️💡🏆', clue: { fr: 'Un prodige au regard vide face à des adversaires qui ont chacun une raison de se battre.', en: 'An emotionless prodigy stepping into the ring against fighters with everything to prove.' } },
    { id: 'm_sweethome', title: 'Sweet Home', aliases: ['carnby kim'], anilistId: 100954, year: 2017, format: 'South Korea', length: 141, creator: 'Carnby Kim', score: 8.4, members: 130000, genres: ['Drama', 'Horror', 'Thriller'], color: '#7f1d1d', emojis: '🏢🩸👃👹', clue: { fr: 'Saignements de nez, désirs enfouis qui déforment le corps et survie dans un immeuble bouclé.', en: 'Nosebleeds, hidden desires warping flesh and survival inside a locked apartment block.' } },
    { id: 'm_planetes', title: 'Planetes', aliases: ['yukimura'], anilistId: 30481, year: 1999, format: 'Japan', length: 27, creator: 'Makoto Yukimura', score: 8.5, members: 115000, genres: ['Drama', 'Romance', 'Sci-Fi'], color: '#0f172a', emojis: '🛰️🗑️🚀🌍', clue: { fr: 'Hard SF réaliste sur les éboueurs de l\'orbite terrestre et leurs rêves de Jupiter.', en: 'Grounded hard sci-fi about orbital debris collectors dreaming of Jupiter.' } },
    { id: 'm_estate', title: 'The Greatest Estate Developer', aliases: ['lloyd', 'ged'], anilistId: 138809, year: 2021, format: 'South Korea', length: 175, creator: 'BK_Moon / Kim Hyunsoo', score: 8.9, members: 110000, genres: ['Adventure', 'Comedy', 'Fantasy'], color: '#b45309', emojis: '🏗️😈💰🪏', clue: { fr: 'Génie civil médiéval, grimaces légendaires et obsession absolue pour les contrats rentables.', en: 'Medieval civil engineering, demonic grins and relentless obsession with profitable contracts.' } },
    { id: 'm_holyland', title: 'Holyland', aliases: ['kamishiro'], anilistId: 33285, year: 2000, format: 'Japan', length: 182, creator: 'Kouji Mori', score: 8.4, members: 105000, genres: ['Action', 'Drama', 'Psychological'], color: '#1e293b', emojis: '🌃🥊🥋🚶', clue: { fr: 'Un ado invisible s\'entraîne seul au jab gauche jusqu\'à se faire un nom dans les rues nocturnes.', en: 'An invisible teen drills a single left jab until midnight streets whisper his name.' } },
    { id: 'm_horizon', title: 'The Horizon', aliases: ['jh'], anilistId: 100568, year: 2016, format: 'South Korea', length: 21, creator: 'JH', score: 8.8, members: 100000, genres: ['Adventure', 'Drama', 'Psychological'], color: '#3f3f46', emojis: '🛣️👦👧🕊️', clue: { fr: 'Deux enfants sans nom marchent sur une route sans fin à travers un monde en cendres.', en: 'Two unnamed children walk down an endless road through the quiet ashes of war.' } },
    { id: 'm_suicidehunter', title: 'SSS-Class Suicide Hunter', aliases: ['sss', 'gongja'], anilistId: 128067, year: 2020, format: 'South Korea', length: 130, creator: 'Shin Noah / Bill K', score: 8.5, members: 98000, genres: ['Action', 'Drama', 'Fantasy'], color: '#4c1d95', emojis: '🗼⏳🗡️❄️', clue: { fr: 'Copier la compétence de son bourreau et remonter 24 heures à chaque mort pour comprendre les autres.', en: 'Stealing your killer\'s skill and rewinding 24 hours per death to truly understand others.' } },
    { id: 'm_mounthua', title: 'Return of the Mount Hua Sect', aliases: ['blossoming blade', 'chung myung'], anilistId: 132938, year: 2021, format: 'South Korea', length: 152, creator: 'Biga / LICO', score: 8.7, members: 92000, genres: ['Action', 'Adventure', 'Comedy'], color: '#be123c', emojis: '🌸⚔️🍶💰', clue: { fr: 'Maître d\'épée centenaire réincarné face à son ancienne secte ruinée et endettée.', en: 'A legendary swordsman wakes a century later to find his sect bankrupt and ruined.' } },
    { id: 'm_kubera', title: 'Kubera', aliases: ['currygom', 'leez'], anilistId: 72579, year: 2010, format: 'South Korea', length: 620, creator: 'Currygom', score: 8.4, members: 38000, genres: ['Adventure', 'Drama', 'Fantasy'], color: '#6b21a8', emojis: '👑✨⏳🐉', clue: { fr: 'Mythologie vertigineuse, dix personnages principaux et un nom divin trop lourd à porter.', en: 'Intricate cosmology, ten protagonists and carrying a god\'s name at terrible cost.' } }
  ],

  screen: [
    // Classics + Cult & Niche Movies & TV Series
    { id: 's_darkknight', title: 'The Dark Knight', aliases: ['tdk', 'batman'], wikiSlug: 'The_Dark_Knight', year: 2008, format: 'Movie', length: 152, creator: 'Christopher Nolan', score: 9.0, members: 2950000, genres: ['Action', 'Crime', 'Drama'], color: '#1e293b', emojis: '🦇🃏🪙🔥', clue: { fr: 'Deux ferries en otage, une pièce truquée et une escalade vers le chaos.', en: 'Two rigged ferries, a scarred coin and an experiment in urban chaos.' } },
    { id: 's_inception', title: 'Inception', aliases: ['nolan'], wikiSlug: 'Inception', year: 2010, format: 'Movie', length: 148, creator: 'Christopher Nolan', score: 8.8, members: 2630000, genres: ['Action', 'Sci-Fi', 'Thriller'], color: '#0f172a', emojis: '🌀🛌🚐❄️', clue: { fr: 'Braquage sur quatre niveaux imbriqués et un petit objet de métal qui tourne.', en: 'A four-layer heist inside the mind and a small metal spinning object.' } },
    { id: 's_fightclub', title: 'Fight Club', aliases: ['fincher'], wikiSlug: 'Fight_Club', year: 1999, format: 'Movie', length: 139, creator: 'David Fincher', score: 8.8, members: 2410000, genres: ['Drama', 'Psychological', 'Thriller'], color: '#881337', emojis: '🧼🥊🐧🏢', clue: { fr: 'Insomnie consumériste, règles tacites en sous-sol et narration peu fiable.', en: 'Consumerist insomnia, basement rules and a notoriously unreliable narrator.' } },
    { id: 's_got', title: 'Game of Thrones', aliases: ['got', 'trone de fer'], tvmazeId: 82, year: 2011, format: 'Series', length: 73, creator: 'HBO', score: 9.2, members: 2380000, genres: ['Action', 'Drama', 'Fantasy'], color: '#334155', emojis: '🐺🐉❄️🪑', clue: { fr: 'Noces sanglantes, saisons imprévisibles et trahisons de cour sur deux continents.', en: 'Deadly weddings, unpredictable winters and ruthless dynastic betrayal.' } },
    { id: 's_pulpfiction', title: 'Pulp Fiction', aliases: ['tarantino'], wikiSlug: 'Pulp_Fiction', year: 1994, format: 'Movie', length: 154, creator: 'Quentin Tarantino', score: 8.9, members: 2290000, genres: ['Crime', 'Drama', 'Thriller'], color: '#991b1b', emojis: '💼🍔💃⌚', clue: { fr: 'Montage éclaté à Los Angeles, montre en or et contenu mystérieux d\'une mallette.', en: 'Non-linear LA crime, a gold watch and the unseen glow inside a briefcase.' } },
    { id: 's_breakingbad', title: 'Breaking Bad', aliases: ['bb'], tvmazeId: 169, year: 2008, format: 'Series', length: 62, creator: 'AMC', score: 9.5, members: 2260000, genres: ['Crime', 'Drama', 'Thriller'], color: '#065f46', emojis: '🧪🚐💎🏜️', clue: { fr: 'Diagnostic fatal, fierté blessée et glissement progressif vers l\'empire criminel.', en: 'A grim diagnosis, wounded pride and a slow descent into criminal hubris.' } },
    { id: 's_interstellar', title: 'Interstellar', aliases: ['nolan'], wikiSlug: 'Interstellar_(film)', year: 2014, format: 'Movie', length: 169, creator: 'Christopher Nolan', score: 8.7, members: 2230000, genres: ['Adventure', 'Drama', 'Sci-Fi'], color: '#1e3a8a', emojis: '🌽⌚🌊🕳️', clue: { fr: 'Poussière agricole, une heure qui vaut sept ans et messages gravés dans le temps.', en: 'Dust storms, one hour costing seven years and messages sent across gravity.' } },
    { id: 's_matrix', title: 'The Matrix', aliases: ['matrix'], wikiSlug: 'The_Matrix', year: 1999, format: 'Movie', length: 136, creator: 'Wachowskis', score: 8.7, members: 2110000, genres: ['Action', 'Sci-Fi', 'Thriller'], color: '#14532d', emojis: '💊🐇🕶️📞', clue: { fr: 'Pluie de code vert, cuillère inexistante et réveil brutal hors du cocon.', en: 'Falling green code, there is no spoon and waking up outside the illusion.' } },
    { id: 's_lotr', title: 'The Lord of the Rings: Return of the King', aliases: ['lotr', 'seigneur des anneaux'], wikiSlug: 'The_Lord_of_the_Rings:_The_Return_of_the_King', year: 2003, format: 'Movie', length: 201, creator: 'Peter Jackson', score: 9.0, members: 2040000, genres: ['Action', 'Adventure', 'Fantasy'], color: '#78350f', emojis: '💍🌋🦅👑', clue: { fr: 'Feux d\'alarme sur les sommets, charge à l\'aube et fardeau porté jusqu\'au volcan.', en: 'Mountain beacons lit, a dawn charge and an unbearable burden carried to fire.' } },
    { id: 's_prestige', title: 'The Prestige', aliases: ['nolan'], wikiSlug: 'The_Prestige_(film)', year: 2006, format: 'Movie', length: 130, creator: 'Christopher Nolan', score: 8.5, members: 1480000, genres: ['Drama', 'Mystery', 'Sci-Fi'], color: '#1e293b', emojis: '🎩🐦⚡🪞', clue: { fr: 'Londres victorien, obsession destructrice entre deux rivaux de scène et un tour impossible.', en: 'Victorian London, ruinous obsession between two stage rivals and an impossible trick.' } },
    { id: 's_stranger', title: 'Stranger Things', aliases: ['st'], tvmazeId: 2993, year: 2016, format: 'Series', length: 34, creator: 'Netflix', score: 8.7, members: 1410000, genres: ['Drama', 'Horror', 'Sci-Fi'], color: '#7f1d1d', emojis: '🚲💡🧇🎲', clue: { fr: 'Guirlandes lumineuses sur le mur, synthés 80s et reflet sombre sous une petite ville.', en: 'Christmas lights on the wall, 80s synths and a dark mirror beneath town.' } },
    { id: 's_parasite', title: 'Parasite', aliases: ['bong joon ho'], wikiSlug: 'Parasite_(2019_film)', year: 2019, format: 'Movie', length: 132, creator: 'Bong Joon-ho', score: 8.5, members: 1020000, genres: ['Comedy', 'Drama', 'Thriller'], color: '#365314', emojis: '🍑🏠🌧️🪨', clue: { fr: 'Escaliers sans fin, allergie fruitée et coup de théâtre brutal en pleine averse.', en: 'Endless stairs, a fruit allergy and a sudden tonal turn during a rainstorm.' } },
    { id: 's_whiplash', title: 'Whiplash', aliases: ['chazelle'], wikiSlug: 'Whiplash_(2014_film)', year: 2014, format: 'Movie', length: 106, creator: 'Damien Chazelle', score: 8.5, members: 1040000, genres: ['Drama', 'Music', 'Psychological'], color: '#78350f', emojis: '🥁🩸🪑⏱️', clue: { fr: 'Suer le sang sur une caisse claire face à un mentor qui déteste l\'à-peu-près.', en: 'Bleeding hands over a snare drum under a mentor who loathes "good job".' } },
    { id: 's_chernobyl', title: 'Chernobyl', aliases: ['tchernobyl'], tvmazeId: 30770, year: 2019, format: 'Series', length: 5, creator: 'HBO', score: 9.3, members: 910000, genres: ['Drama', 'Historical', 'Thriller'], color: '#3f3f46', emojis: '☢️📉🧱⚖️', clue: { fr: 'Quel est le coût des mensonges d\'État quand l\'invisible tue en silence ?', en: 'What is the cost of state lies when an invisible enemy kills in silence?' } },
    { id: 's_prisoners', title: 'Prisoners', aliases: ['villeneuve'], wikiSlug: 'Prisoners_(2013_film)', year: 2013, format: 'Movie', length: 153, creator: 'Denis Villeneuve', score: 8.2, members: 840000, genres: ['Crime', 'Drama', 'Thriller'], color: '#1e293b', emojis: '🌧️🚐🌀🔨', clue: { fr: 'Pluie glaciale de Pennsylvanie, labyrinthes dessinés et justice personnelle désespérée.', en: 'Cold Pennsylvania rain, hand-drawn mazes and a desperate father crossing every line.' } },
    { id: 's_arrival', title: 'Arrival', aliases: ['premier contact', 'villeneuve'], wikiSlug: 'Arrival_(film)', year: 2016, format: 'Movie', length: 116, creator: 'Denis Villeneuve', score: 7.9, members: 790000, genres: ['Drama', 'Mystery', 'Sci-Fi'], color: '#334155', emojis: '⭕🦑⏳📝', clue: { fr: 'Douze coques noires silencieuses et un langage circulaire qui change la perception du temps.', en: 'Twelve silent shells and a circular language that reshapes how time is perceived.' } },
    { id: 's_theboys', title: 'The Boys', aliases: ['vought'], tvmazeId: 15299, year: 2019, format: 'Series', length: 32, creator: 'Prime Video', score: 8.7, members: 750000, genres: ['Action', 'Comedy', 'Sci-Fi'], color: '#1d4ed8', emojis: '🥛🦸‍♂️💥📺', clue: { fr: 'Marketing cynique, capes sponsorisées et vendetta sale contre des idoles intouchables.', en: 'Corporate PR, sponsored capes and a dirty vendetta against untouchable idols.' } },
    { id: 's_drive', title: 'Drive', aliases: ['refn'], wikiSlug: 'Drive_(2011_film)', year: 2011, format: 'Movie', length: 100, creator: 'Nicolas Winding Refn', score: 7.8, members: 720000, genres: ['Action', 'Crime', 'Drama'], color: '#be185d', emojis: '🦂🚗🧤🌆', clue: { fr: 'Cinq minutes chrono, veste satinée, synthwave nocturne et silence absolu.', en: 'Five-minute window, satin jacket, neon synthwave and sudden quiet violence.' } },
    { id: 's_bcs', title: 'Better Call Saul', aliases: ['bcs'], tvmazeId: 618, year: 2015, format: 'Series', length: 63, creator: 'AMC', score: 9.0, members: 695000, genres: ['Crime', 'Drama', 'Thriller'], color: '#b45309', emojis: '⚖️🏜️🥐📞', clue: { fr: 'Rivalité fraternelle amère, arnaques élégantes et destin tracé au Nouveau-Mexique.', en: 'Bitter brotherly rivalry, clever cons and a slow slide in New Mexico.' } },
    { id: 's_peaky', title: 'Peaky Blinders', aliases: ['shelby'], tvmazeId: 269, year: 2013, format: 'Series', length: 36, creator: 'BBC', score: 8.7, members: 690000, genres: ['Crime', 'Drama', 'Historical'], color: '#27272a', emojis: '🧢🥃🐎🔥', clue: { fr: 'Fumée industrielle, paris hippiques truqués et traumatisme des tranchées.', en: 'Industrial soot, rigged horse races and ghosts of the trenches.' } },
    { id: 's_truedetective', title: 'True Detective', aliases: ['td'], tvmazeId: 5, year: 2014, format: 'Series', length: 30, creator: 'HBO', score: 8.9, members: 680000, genres: ['Crime', 'Drama', 'Mystery'], color: '#3f3f46', emojis: '🌀🍺🦌🌧️', clue: { fr: 'Bayou de Louisiane, le temps comme un cercle plat et interrogatoire dix-sept ans plus tard.', en: 'Louisiana bayou, time as a flat circle and an interrogation seventeen years later.' } },
    { id: 's_bladerunner', title: 'Blade Runner 2049', aliases: ['br2049'], wikiSlug: 'Blade_Runner_2049', year: 2017, format: 'Movie', length: 164, creator: 'Denis Villeneuve', score: 8.0, members: 685000, genres: ['Drama', 'Mystery', 'Sci-Fi'], color: '#c2410c', emojis: '🐎❄️🟠🤖', clue: { fr: 'Poussière orange, cheval sculpté dans le bois et quête d\'une mémoire qui n\'est pas la sienne.', en: 'Orange haze, a carved wooden horse and chasing a memory that belongs to someone else.' } },
    { id: 's_oldboy', title: 'Oldboy', aliases: ['park chan wook'], wikiSlug: 'Oldboy_(2003_film)', year: 2003, format: 'Movie', length: 120, creator: 'Park Chan-wook', score: 8.3, members: 655000, genres: ['Action', 'Mystery', 'Thriller'], color: '#7f1d1d', emojis: '🔨🥟🐙🗓️', clue: { fr: 'Quinze ans enfermé sans explication puis relâché sur un toit avec cinq jours pour comprendre.', en: 'Locked away fifteen years without reason, then freed on a rooftop with five days to learn why.' } },
    { id: 's_squidgame', title: 'Squid Game', aliases: ['squid'], tvmazeId: 43687, year: 2021, format: 'Series', length: 16, creator: 'Netflix', score: 8.0, members: 630000, genres: ['Action', 'Drama', 'Thriller'], color: '#be123c', emojis: '☂️🍪🔴🟢', clue: { fr: 'Cartes de visite géométriques, sucrerie fragile et critique féroce de la dette.', en: 'Geometric calling cards, fragile honeycomb candy and ruthless desperation.' } },
    { id: 's_exmachina', title: 'Ex Machina', aliases: ['garland'], wikiSlug: 'Ex_Machina_(film)', year: 2014, format: 'Movie', length: 108, creator: 'Alex Garland', score: 7.7, members: 605000, genres: ['Drama', 'Mystery', 'Sci-Fi'], color: '#0f172a', emojis: '🤖🏠🌲🧪', clue: { fr: 'Bunker minimaliste isolé en montagne et test de Turing dont on ignore qui manipule qui.', en: 'A sleek mountain compound and a Turing test where nobody knows who is being tested.' } },
    { id: 's_nightcrawler', title: 'Nightcrawler', aliases: ['lou bloom'], wikiSlug: 'Nightcrawler_(film)', year: 2014, format: 'Movie', length: 117, creator: 'Dan Gilroy', score: 7.8, members: 585000, genres: ['Crime', 'Drama', 'Thriller'], color: '#18181b', emojis: '📹🚓🌃📺', clue: { fr: 'Scanner de police nocturne, sourire glacial et course cynique au scoop sanglant.', en: 'Midnight police scanners, an unblinking smile and ruthless hunger for breaking footage.' } },
    { id: 's_dune2', title: 'Dune: Part Two', aliases: ['dune'], wikiSlug: 'Dune:_Part_Two', year: 2024, format: 'Movie', length: 166, creator: 'Denis Villeneuve', score: 8.5, members: 580000, genres: ['Action', 'Adventure', 'Sci-Fi'], color: '#92400e', emojis: '🏜️🪱👁️⚔️', clue: { fr: 'Prophétie fabriquée de toutes pièces, pas irréguliers sur le sable et guerre sainte.', en: 'An engineered prophecy, irregular footsteps across dunes and an unstoppable holy war.' } },
    { id: 's_tlou', title: 'The Last of Us', aliases: ['tlou'], tvmazeId: 46562, year: 2023, format: 'Series', length: 16, creator: 'HBO', score: 8.7, members: 575000, genres: ['Action', 'Adventure', 'Drama'], color: '#3f6212', emojis: '🍄🦒🎸🎒', clue: { fr: 'Nature qui reprend les villes, traversée risquée et choix moral déchirant à l\'hôpital.', en: 'Overgrown cities, a perilous road trip and a devastating moral choice at the end.' } },
    { id: 's_eeaao', title: 'Everything Everywhere All at Once', aliases: ['eeaao'], wikiSlug: 'Everything_Everywhere_All_at_Once', year: 2022, format: 'Movie', length: 139, creator: 'Daniels', score: 7.8, members: 560000, genres: ['Action', 'Comedy', 'Sci-Fi'], color: '#6b21a8', emojis: '🥯👀🪨🧺', clue: { fr: 'Contrôle fiscal dans une laverie, doigts saucisses et bagel nihiliste géant.', en: 'A laundromat tax audit, chaos across realities and a giant nihilistic bagel.' } },
    { id: 's_dark', title: 'Dark', aliases: ['winden'], tvmazeId: 17861, year: 2017, format: 'Series', length: 26, creator: 'Netflix', score: 8.7, members: 475000, genres: ['Drama', 'Mystery', 'Sci-Fi'], color: '#1e293b', emojis: '🧥🕳️⏳🌲', clue: { fr: 'La question n\'est pas où, mais quand : arbre généalogique impossible sous la pluie.', en: 'The question isn\'t where, but when: an impossible family tree in a rainy forest town.' } },
    { id: 's_mrrobot', title: 'Mr. Robot', aliases: ['elliot'], tvmazeId: 1871, year: 2015, format: 'Series', length: 45, creator: 'USA Network', score: 8.5, members: 430000, genres: ['Crime', 'Drama', 'Thriller'], color: '#111827', emojis: '💻🖤🎭🎡', clue: { fr: 'Capuche noire, « Bonsoir ami », effacement de la dette mondiale et dissociation.', en: 'Black hoodie, "Hello, friend", erasing global debt and fractured reality.' } },
    { id: 's_spiderverse', title: 'Spider-Man: Across the Spider-Verse', aliases: ['spiderverse'], wikiSlug: 'Spider-Man:_Across_the_Spider-Verse', year: 2023, format: 'Movie', length: 140, creator: 'Sony Pictures', score: 8.6, members: 430000, genres: ['Action', 'Adventure', 'Sci-Fi'], color: '#9f1239', emojis: '🕷️🎨🕳️⚡', clue: { fr: 'Styles graphiques qui s\'entrechoquent et rébellion contre un destin soi-disant écrit.', en: 'Clashing art styles and rebelling against a fate everyone insists must happen.' } },
    { id: 's_mindhunter', title: 'Mindhunter', aliases: ['fincher'], tvmazeId: 15007, year: 2017, format: 'Series', length: 19, creator: 'Netflix', score: 8.6, members: 355000, genres: ['Crime', 'Drama', 'Thriller'], color: '#1e293b', emojis: '📼🧠🚔☕', clue: { fr: 'Fin des années 70 : deux agents enregistrent des entretiens glacials pour inventer le profilage.', en: 'Late 1970s: two agents tape chilling prison interviews to invent criminal profiling.' } },
    { id: 's_arcane', title: 'Arcane', aliases: ['piltover', 'zaun'], tvmazeId: 54784, year: 2021, format: 'Series', length: 18, creator: 'Fortiche / Netflix', score: 9.0, members: 365000, genres: ['Action', 'Drama', 'Sci-Fi'], color: '#1d4ed8', emojis: '⚙️💙💣🐒', clue: { fr: 'Animation picturale sublime, fracture sociale entre deux rives et drame fraternel.', en: 'Painterly animation, a chasm between twin cities and a tragic sisterhood.' } },
    { id: 's_memories', title: 'Memories of Murder', aliases: ['bong joon ho'], wikiSlug: 'Memories_of_Murder', year: 2003, format: 'Movie', length: 131, creator: 'Bong Joon-ho', score: 8.1, members: 230000, genres: ['Crime', 'Drama', 'Mystery'], color: '#3f3f46', emojis: '🌧️📻🌾🔦', clue: { fr: 'Campagne coréenne de 1986, chanson à la radio les soirs de pluie et enquête qui hante.', en: '1986 rural Korea, a radio song on rainy nights and an obsession that never closes.' } },
    { id: 's_severance', title: 'Severance', aliases: ['lumon'], tvmazeId: 44933, year: 2022, format: 'Series', length: 19, creator: 'Apple TV+', score: 8.7, members: 295000, genres: ['Drama', 'Mystery', 'Sci-Fi'], color: '#0f172a', emojis: '🏢🧠🎈🐐', clue: { fr: 'Ascenseur qui coupe la mémoire en deux, couloirs blancs stériles et fête aux gaufres.', en: 'An elevator that splits memory in two, sterile white hallways and bizarre office perks.' } },
    { id: 's_succession', title: 'Succession', aliases: ['roy'], tvmazeId: 29977, year: 2018, format: 'Series', length: 39, creator: 'HBO', score: 8.8, members: 290000, genres: ['Comedy', 'Drama'], color: '#27272a', emojis: '🚁📰🥃👔', clue: { fr: 'Empire médiatique, répliques acides en hélicoptère et enfants prêts à tout pour le trône.', en: 'Media empire, razor-sharp insults on helicopters and siblings clawing for the top.' } },
    { id: 's_twinpeaks', title: 'Twin Peaks', aliases: ['lynch'], tvmazeId: 156, year: 1990, format: 'Series', length: 48, creator: 'David Lynch', score: 8.8, members: 225000, genres: ['Drama', 'Mystery', 'Supernatural'], color: '#450a0a', emojis: '☕🥧🦉🌲', clue: { fr: 'Tarte aux cerises, sapins brumeux, rideaux rouges et les hiboux ne sont pas ce qu\'ils semblent.', en: 'Cherry pie, misty pines, red curtains and owls that are not what they seem.' } },
    { id: 's_shogun', title: 'Shōgun', aliases: ['shogun'], tvmazeId: 38087, year: 2024, format: 'Series', length: 10, creator: 'FX', score: 8.6, members: 215000, genres: ['Action', 'Drama', 'Historical'], color: '#7c2d12', emojis: '⛵🏯⚔️🌊', clue: { fr: 'Japon de 1600, navigateur naufragé et partie d\'échecs politique impitoyable entre régents.', en: 'Year 1600 Japan, a shipwrecked navigator and a cutthroat political chess match.' } },
    { id: 's_andor', title: 'Andor', aliases: ['cassian'], tvmazeId: 52559, year: 2022, format: 'Series', length: 24, creator: 'Disney+', score: 8.4, members: 190000, genres: ['Action', 'Drama', 'Sci-Fi'], color: '#334155', emojis: '🧱⚙️🚀🔥', clue: { fr: 'Espionnage réaliste, prison mécanique sans sortie et naissance silencieuse d\'une rébellion.', en: 'Grounded political espionage, a sterile factory prison and the quiet spark of rebellion.' } }
  ]
};

// Runtime Cover Cache (persisted in sessionStorage)
const coverCache = new Map();
const STORAGE_KEY = 'kuvio_daily_covers_v2';

try {
  const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || '{}');
  Object.entries(saved).forEach(([k, v]) => {
    if (typeof v === 'string' && v) coverCache.set(k, v);
  });
} catch {}

function persistCoverCache() {
  try {
    const obj = {};
    coverCache.forEach((v, k) => {
      obj[k] = v;
    });
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(obj));
  } catch {}
}

export function getCachedCover(item) {
  if (item.coverUrl) return item.coverUrl;
  return coverCache.get(item.id) || '';
}

export async function hydratePackCovers(packKey, onUpdate) {
  if (packKey === 'anilist') return; // AniList user items already include coverUrl
  const items = packKey === 'all'
    ? [...DAILY_CATALOG.anime, ...DAILY_CATALOG.manga, ...DAILY_CATALOG.screen]
    : DAILY_CATALOG[packKey] || [];

  const missing = items.filter((it) => !it.coverUrl && !coverCache.has(it.id));
  if (!missing.length) return;

  const tasks = [];

  // 1. Batch AniList covers (up to 45 per request, CORS *)
  const anilistItems = missing.filter((it) => it.anilistId);
  for (let i = 0; i < anilistItems.length; i += 45) {
    const chunk = anilistItems.slice(i, i + 45);
    const ids = chunk.map((c) => c.anilistId);
    const query = `query ($ids: [Int]) { Page(perPage: 50) { media(id_in: $ids) { id coverImage { large medium } } } }`;
    tasks.push(
      fetch('https://graphql.anilist.co', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ query, variables: { ids } })
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((json) => {
          const list = json?.data?.Page?.media || [];
          const byAniId = new Map(list.map((m) => [m.id, m.coverImage?.large || m.coverImage?.medium || '']));
          chunk.forEach((it) => {
            const url = byAniId.get(it.anilistId);
            if (url) coverCache.set(it.id, url);
          });
        })
        .catch(() => {})
    );
  }

  // 2. TVMaze shows (CORS *)
  const tvItems = missing.filter((it) => it.tvmazeId);
  tvItems.forEach((it) => {
    tasks.push(
      fetch(`https://api.tvmaze.com/shows/${it.tvmazeId}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          const url = data?.image?.original || data?.image?.medium || '';
          if (url) coverCache.set(it.id, url);
        })
        .catch(() => {})
    );
  });

  // 3. Wikipedia REST summary thumbnails for movies (CORS *)
  const wikiItems = missing.filter((it) => it.wikiSlug);
  wikiItems.forEach((it) => {
    tasks.push(
      fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(it.wikiSlug)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          const url = data?.originalimage?.source || data?.thumbnail?.source || '';
          if (url) coverCache.set(it.id, url);
        })
        .catch(() => {})
    );
  });

  await Promise.allSettled(tasks);
  persistCoverCache();
  if (typeof onUpdate === 'function') onUpdate();
}

// --- AniList Personal Library Fetcher (Public GraphQL, Zero Auth, Full CORS) ---
const TAG_EMOJI_MAP = [
  [/time|loop|rewind/i, '⏳'],
  [/mecha|robot|cyber/i, '🤖'],
  [/space|alien|galaxy/i, '🚀'],
  [/magic|witch|wizard|sorcer/i, '🪄'],
  [/vampire|blood|gore/i, '🩸'],
  [/demon|devil|hell/i, '👹'],
  [/ghost|spirit|youkai|supernatural/i, '👻'],
  [/sword|samurai|katana|martial/i, '⚔️'],
  [/school|student|club/i, '🏫'],
  [/music|band|idol|sing/i, '🎵'],
  [/sport|ball|box|cycl|volleyball|soccer/i, '🏅'],
  [/food|cook|gourmet/i, '🍳'],
  [/revenge|assassin|hitman|crime|mafia/i, '🗡️'],
  [/detective|mystery|conspiracy/i, '🔍'],
  [/horror|survival|zombie/i, '👁️'],
  [/isekai|reincarnation|dungeon|level/i, '🌀'],
  [/dragon|monster/i, '🐉'],
  [/pirate|sea|ocean|island/i, '⛵'],
  [/war|military|politics/i, '🏛️'],
  [/romance|love/i, '💘'],
  [/comedy|parody/i, '😂'],
  [/psychological|philosophy/i, '🧠'],
  [/historical|samurai|medieval/i, '🏯'],
  [/game|gambl|card|chess/i, '♟️'],
  [/cat|dog|animal/i, '🐾'],
  [/work|office/i, '💼']
];

const GENRE_EMOJI_FALLBACK = {
  Action: '⚡', Adventure: '🧭', Comedy: '🎭', Drama: '🎬', Fantasy: '✨',
  Horror: '🕯️', Mystery: '🔍', Psychological: '🧠', Romance: '💌',
  'Sci-Fi': '🛰️', 'Slice of Life': '☕', Sports: '🏆', Supernatural: '🌙', Thriller: '⚠️', Mecha: '🤖', Music: '🎵'
};

function synthesizeEmojis(genres = [], tags = []) {
  const picked = [];
  const add = (e) => {
    if (e && !picked.includes(e) && picked.length < 4) picked.push(e);
  };
  for (const tag of tags) {
    for (const [rx, em] of TAG_EMOJI_MAP) {
      if (rx.test(tag)) {
        add(em);
        break;
      }
    }
  }
  for (const g of genres) add(GENRE_EMOJI_FALLBACK[g]);
  const defaults = ['✨', '📖', '🎬', '🔥'];
  for (const d of defaults) add(d);
  return picked.join('');
}

const ANILIST_USER_CACHE_PREFIX = 'kuvio_anilist_pack_v1_';

export function getSavedAniListProfile() {
  try {
    return JSON.parse(localStorage.getItem('kuvio_anilist_user_meta') || 'null');
  } catch {
    return null;
  }
}

export function clearSavedAniListProfile() {
  try {
    const meta = getSavedAniListProfile();
    if (meta) {
      localStorage.removeItem(`${ANILIST_USER_CACHE_PREFIX}${meta.username.toLowerCase()}_ANIME`);
      localStorage.removeItem(`${ANILIST_USER_CACHE_PREFIX}${meta.username.toLowerCase()}_MANGA`);
    }
    localStorage.removeItem('kuvio_anilist_user_meta');
  } catch {}
}

export function getCachedAniListPack(username, mediaType = 'ANIME') {
  try {
    const raw = localStorage.getItem(`${ANILIST_USER_CACHE_PREFIX}${username.toLowerCase()}_${mediaType}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed.items) && parsed.items.length >= 6) return parsed.items;
  } catch {}
  return null;
}

export async function fetchAniListUserPack(username, mediaType = 'ANIME') {
  const cleanName = String(username || '').trim();
  if (!cleanName) throw new Error('USERNAME_REQUIRED');

  const query = `
    query ($userName: String, $type: MediaType) {
      MediaListCollection(userName: $userName, type: $type, status_in: [COMPLETED, CURRENT, REPEATING, PAUSED]) {
        user { name }
        lists {
          entries {
            score
            media {
              id
              title { romaji english }
              synonyms
              format
              countryOfOrigin
              episodes
              chapters
              seasonYear
              startDate { year }
              averageScore
              popularity
              genres
              coverImage { large medium color }
              studios(isMain: true) { nodes { name } }
              staff(perPage: 2, sort: RELEVANCE) { nodes { name { full } } }
              tags { name rank isMediaSpoiler isGeneralSpoiler }
            }
          }
        }
      }
    }
  `;

  const res = await fetch('https://graphql.anilist.co', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ query, variables: { userName: cleanName, type: mediaType } })
  });

  if (!res.ok) throw new Error('ANILIST_API_ERROR');
  const json = await res.json();
  if (json.errors?.length) throw new Error('USER_NOT_FOUND');

  const lists = json?.data?.MediaListCollection?.lists || [];
  const realUser = json?.data?.MediaListCollection?.user?.name || cleanName;
  const seen = new Set();
  const items = [];

  for (const list of lists) {
    for (const entry of list.entries || []) {
      const m = entry.media;
      if (!m || seen.has(m.id)) continue;
      seen.add(m.id);

      const title = m.title?.english || m.title?.romaji;
      if (!title) continue;
      const year = m.seasonYear || m.startDate?.year || 2015;
      const length = mediaType === 'ANIME' ? (m.episodes || 12) : (m.chapters || 50);
      const format = mediaType === 'MANGA'
        ? (m.countryOfOrigin === 'KR' ? 'South Korea' : m.countryOfOrigin === 'CN' ? 'China' : 'Japan')
        : (m.format || 'TV');
      const creator = mediaType === 'ANIME'
        ? (m.studios?.nodes?.[0]?.name || 'Unknown')
        : (m.staff?.nodes?.[0]?.name?.full || 'Unknown');
      const score = m.averageScore ? Number((m.averageScore / 10).toFixed(1)) : 7.5;
      const genres = (m.genres || []).slice(0, 3);
      const cleanTags = (m.tags || [])
        .filter((tg) => !tg.isMediaSpoiler && !tg.isGeneralSpoiler && tg.rank >= 60)
        .slice(0, 4)
        .map((tg) => tg.name);

      const aliases = [];
      if (m.title?.romaji && m.title.romaji !== title) aliases.push(m.title.romaji);
      if (Array.isArray(m.synonyms)) aliases.push(...m.synonyms.slice(0, 4));

      const themeText = cleanTags.length
        ? cleanTags.slice(0, 3).join(' · ')
        : genres.join(' · ');

      items.push({
        id: `al_${mediaType}_${m.id}`,
        anilistId: m.id,
        title,
        aliases,
        year,
        format,
        length,
        creator,
        score,
        members: m.popularity || 10000,
        genres: genres.length ? genres : ['Drama'],
        color: m.coverImage?.color || '#1e293b',
        coverUrl: m.coverImage?.large || m.coverImage?.medium || '',
        emojis: synthesizeEmojis(genres, cleanTags),
        clue: {
          fr: `Thèmes dominants : ${themeText} (${Math.floor(year / 10) * 10}s).`,
          en: `Core themes: ${themeText} (${Math.floor(year / 10) * 10}s).`
        }
      });
    }
  }

  if (items.length < 6) throw new Error('TOO_FEW_ITEMS');

  try {
    localStorage.setItem('kuvio_anilist_user_meta', JSON.stringify({ username: realUser, mediaType, count: items.length }));
    localStorage.setItem(`${ANILIST_USER_CACHE_PREFIX}${realUser.toLowerCase()}_${mediaType}`, JSON.stringify({ savedAt: Date.now(), items }));
  } catch {}

  return { username: realUser, mediaType, items };
}
