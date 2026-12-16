// Kuvio Daily — Curated Multi-Media Catalog (Anime, Manga/Manhwa, Movies & TV Series)
// Real official HD covers are hydrated on demand via CORS-enabled public APIs (AniList, TVMaze, Wikipedia REST).

export const DAILY_CATALOG = {
  anime: [
    {
      id: 'aot', title: 'Attack on Titan', aliases: ['snk', 'shingeki no kyojin', 'l attaque des titans', 'aot'],
      anilistId: 16498, year: 2013, format: 'TV', length: 94, creator: 'WIT / MAPPA', score: 8.6, members: 4120000,
      genres: ['Action', 'Drama', 'Dark Fantasy'], color: '#7c2d12',
      hint1: { fr: 'L\'humanité survit retranchée derrière trois murs géants face à des créatures colossales.', en: 'Humanity survives behind three giant walls against towering man-eating creatures.' },
      hint2: { fr: 'Équipement tridimensionnel, bataillon d\'exploration, Eren & Levi.', en: 'Omni-directional mobility gear, Survey Corps, Eren & Levi.' }
    },
    {
      id: 'deathnote', title: 'Death Note', aliases: ['dn', 'kira', 'light yagami'],
      anilistId: 1535, year: 2006, format: 'TV', length: 37, creator: 'Madhouse', score: 8.6, members: 4080000,
      genres: ['Mystery', 'Psychological', 'Thriller'], color: '#1e1b4b',
      hint1: { fr: 'Un lycéen brillant découvre un cahier capable de tuer quiconque dont le nom y est inscrit.', en: 'A brilliant high schooler finds a notebook that kills anyone whose name is written inside.' },
      hint2: { fr: 'Pommes, Shinigami Ryuk, duel intellectuel entre Kira et L.', en: 'Apples, Shinigami Ryuk, battle of wits between Kira and L.' }
    },
    {
      id: 'fmab', title: 'Fullmetal Alchemist: Brotherhood', aliases: ['fmab', 'fma', 'hagaren', 'alchimiste'],
      anilistId: 5114, year: 2009, format: 'TV', length: 64, creator: 'Bones', score: 9.1, members: 3490000,
      genres: ['Action', 'Adventure', 'Fantasy'], color: '#991b1b',
      hint1: { fr: 'Deux frères cherchent la Pierre Philosophale après une transmutation interdite qui a tourné au drame.', en: 'Two brothers search for the Philosopher\'s Stone after a forbidden transmutation goes terribly wrong.' },
      hint2: { fr: 'Échange équivalent, armure vivante, Edward & Alphonse Elric.', en: 'Equivalent exchange, living suit of armor, Edward & Alphonse Elric.' }
    },
    {
      id: 'opm', title: 'One-Punch Man', aliases: ['opm', 'saitama'],
      anilistId: 21087, year: 2015, format: 'TV', length: 24, creator: 'Madhouse', score: 8.5, members: 3340000,
      genres: ['Action', 'Comedy', 'Sci-Fi'], color: '#b45309',
      hint1: { fr: 'Un héros devenu si fort qu\'il s\'ennuie profondément en battant chaque ennemi instantanément.', en: 'A hero who grew so ridiculously strong he defeats every opponent effortlessly and feels bored.' },
      hint2: { fr: '100 pompes par jour, cape blanche, Saitama & Genos.', en: '100 push-ups a day, white cape, Saitama & Genos.' }
    },
    {
      id: 'kny', title: 'Demon Slayer', aliases: ['kny', 'kimetsu no yaiba', 'tanjiro'],
      anilistId: 101922, year: 2019, format: 'TV', length: 63, creator: 'ufotable', score: 8.5, members: 3260000,
      genres: ['Action', 'Fantasy', 'Supernatural'], color: '#065f46',
      hint1: { fr: 'Un jeune vendeur de charbon rejoint une troupe de pourfendeurs pour sauver sa sœur transformée.', en: 'A young charcoal seller joins a corps of swordsmen to find a cure for his transformed sister.' },
      hint2: { fr: 'Souffle de l\'eau, boîte en bois sur le dos, Tanjiro & Nezuko.', en: 'Water Breathing, wooden box on his back, Tanjiro & Nezuko.' }
    },
    {
      id: 'sao', title: 'Sword Art Online', aliases: ['sao', 'kirito', 'asuna'],
      anilistId: 11757, year: 2012, format: 'TV', length: 96, creator: 'A-1 Pictures', score: 7.2, members: 3150000,
      genres: ['Action', 'Adventure', 'Sci-Fi'], color: '#1d4ed8',
      hint1: { fr: 'Dix mille joueurs se retrouvent piégés dans un MMORPG en réalité virtuelle où mourir est définitif.', en: 'Ten thousand players are trapped inside a VR MMORPG where dying in-game means dying in real life.' },
      hint2: { fr: 'NerveGear, Aincrad et ses 100 paliers, Kirito & Asuna.', en: 'NerveGear, Aincrad\'s 100 floors, Kirito & Asuna.' }
    },
    {
      id: 'mha', title: 'My Hero Academia', aliases: ['mha', 'bnha', 'boku no hero academia', 'deku'],
      anilistId: 21459, year: 2016, format: 'TV', length: 159, creator: 'Bones', score: 7.9, members: 3140000,
      genres: ['Action', 'Comedy', 'Supernatural'], color: '#047857',
      hint1: { fr: 'Dans un monde où 80 % des humains naissent avec un pouvoir, un garçon sans don rêve de devenir héros.', en: 'In a world where 80% of people have powers, a quirkless boy inherits a legacy to become a hero.' },
      hint2: { fr: 'Lycée Yuei, One For All, Deku & All Might.', en: 'U.A. High School, One For All, Deku & All Might.' }
    },
    {
      id: 'naruto', title: 'Naruto', aliases: ['naruto shippuden', 'konoha', 'sasuke'],
      anilistId: 20, year: 2002, format: 'TV', length: 720, creator: 'Pierrot', score: 8.2, members: 2990000,
      genres: ['Action', 'Adventure', 'Fantasy'], color: '#c2410c',
      hint1: { fr: 'Un jeune ninja rejeté par son village rêve d\'en devenir le chef suprême pour gagner leur respect.', en: 'An ostracized young ninja dreams of becoming the strongest leader of his hidden village.' },
      hint2: { fr: 'Ramen Ichiraku, Démon Renard à neuf queues, Konoha & Hokage.', en: 'Ichiraku Ramen, Nine-Tailed Fox, Konoha & Hokage.' }
    },
    {
      id: 'hxh', title: 'Hunter x Hunter', aliases: ['hxh', 'gon', 'killua', 'kirua'],
      anilistId: 11061, year: 2011, format: 'TV', length: 148, creator: 'Madhouse', score: 9.0, members: 2960000,
      genres: ['Action', 'Adventure', 'Fantasy'], color: '#15803d',
      hint1: { fr: 'Un garçon quitte son île pour passer un examen redoutable afin de retrouver son père disparu.', en: 'A boy leaves his island to pass a lethal exam in hopes of finding his legendary father.' },
      hint2: { fr: 'Nen, Fourmis Chimères, Brigade Fantôme, Gon & Killua.', en: 'Nen, Chimera Ants, Phantom Troupe, Gon & Killua.' }
    },
    {
      id: 'tokyoghoul', title: 'Tokyo Ghoul', aliases: ['tg', 'kaneki'],
      anilistId: 20605, year: 2014, format: 'TV', length: 48, creator: 'Pierrot', score: 7.8, members: 2890000,
      genres: ['Action', 'Dark Fantasy', 'Horror'], color: '#881337',
      hint1: { fr: 'Après un rendez-vous qui tourne au cauchemar, un étudiant devient un hybride incapable de manger normalement.', en: 'After a date goes horribly wrong, a college student becomes a half-monster who can only drink coffee.' },
      hint2: { fr: 'Café Anteiku, masque à fermeture éclair, Kagune & Ken Kaneki.', en: 'Anteiku cafe, zippered mask, Kagune & Ken Kaneki.' }
    },
    {
      id: 'jjk', title: 'Jujutsu Kaisen', aliases: ['jjk', 'gojo', 'yuji', 'sukuna'],
      anilistId: 113415, year: 2020, format: 'TV', length: 47, creator: 'MAPPA', score: 8.6, members: 2810000,
      genres: ['Action', 'Dark Fantasy', 'Supernatural'], color: '#312e81',
      hint1: { fr: 'Un lycéen avale une relique maudite pour sauver ses amis et rejoint une école d\'exorcistes.', en: 'A teenager swallows a cursed relic to save his friends and enrolls in a school of sorcerers.' },
      hint2: { fr: 'Extension du territoire, bandeau sur les yeux, Gojo Satoru & Sukuna.', en: 'Domain Expansion, blindfold, Satoru Gojo & Sukuna.' }
    },
    {
      id: 'steinsgate', title: 'Steins;Gate', aliases: ['sg', 'okabe', 'kurisu'],
      anilistId: 9253, year: 2011, format: 'TV', length: 24, creator: 'White Fox', score: 9.1, members: 2660000,
      genres: ['Drama', 'Sci-Fi', 'Thriller'], color: '#475569',
      hint1: { fr: 'Un groupe d\'excentriques à Akihabara découvre qu\'un micro-ondes modifié envoie des SMS dans le passé.', en: 'An eccentric Akihabara lab discovers a modified microwave can send text messages into the past.' },
      hint2: { fr: 'El Psy Kongroo, Dr Pepper, Okabe Rintaro & Kurisu.', en: 'El Psy Kongroo, Dr Pepper, Rintaro Okabe & Kurisu.' }
    },
    {
      id: 'onepiece', title: 'One Piece', aliases: ['op', 'luffy', 'zoro'],
      anilistId: 21, year: 1999, format: 'TV', length: 1122, creator: 'Toei Animation', score: 8.7, members: 2520000,
      genres: ['Action', 'Adventure', 'Fantasy'], color: '#1d4ed8',
      hint1: { fr: 'Un jeune capitaine élastique parcourt les océans avec son équipage à la recherche du trésor ultime.', en: 'A rubber-bodied captain sails the seas with his crew in pursuit of the world\'s greatest treasure.' },
      hint2: { fr: 'Chapeau de paille, Fruits du Démon, Grand Line & Luffy.', en: 'Straw Hat, Devil Fruits, Grand Line & Monkey D. Luffy.' }
    },
    {
      id: 'codegeass', title: 'Code Geass', aliases: ['cg', 'lelouch'],
      anilistId: 1575, year: 2006, format: 'TV', length: 50, creator: 'Sunrise', score: 8.7, members: 2340000,
      genres: ['Action', 'Mecha', 'Sci-Fi'], color: '#581c87',
      hint1: { fr: 'Un prince exilé obtient le pouvoir d\'obéissance absolue et mène une rébellion masquée contre un empire.', en: 'An exiled prince gains the power of absolute obedience and leads a masked rebellion against an empire.' },
      hint2: { fr: 'Zero, échiquier, Knightmare Frames, Lelouch & C.C.', en: 'Zero, chess motifs, Knightmare Frames, Lelouch & C.C.' }
    },
    {
      id: 'rezero', title: 'Re:ZERO', aliases: ['rezero', 'subaru', 'emilia', 'rem'],
      anilistId: 21355, year: 2016, format: 'TV', length: 66, creator: 'White Fox', score: 8.2, members: 2290000,
      genres: ['Drama', 'Fantasy', 'Psychological'], color: '#4c1d95',
      hint1: { fr: 'Transporté dans un autre monde en sortant d\'une supérette, il revient dans le temps chaque fois qu\'il meurt.', en: 'Summoned to another world outside a convenience store, he rewinds time every single time he dies.' },
      hint2: { fr: 'Mort réversible, survêtement de sport, Subaru, Emilia & Rem.', en: 'Return by Death, tracksuit, Subaru, Emilia & Rem.' }
    },
    {
      id: 'mobpsycho', title: 'Mob Psycho 100', aliases: ['mp100', 'mob', 'reigen'],
      anilistId: 21507, year: 2016, format: 'TV', length: 37, creator: 'Bones', score: 8.5, members: 2220000,
      genres: ['Action', 'Comedy', 'Supernatural'], color: '#0f766e',
      hint1: { fr: 'Un collégien réservé aux pouvoirs psychiques immenses contient ses émotions pour ne pas exploser.', en: 'A quiet middle-schooler with immense psychic powers keeps his emotions bottled up until 100%.' },
      hint2: { fr: 'Club de culturisme, mentor escroc Reigen, Shigeo Kageyama.', en: 'Body Improvement Club, con-artist mentor Reigen, Shigeo Kageyama.' }
    },
    {
      id: 'haikyuu', title: 'Haikyuu!!', aliases: ['haikyu', 'hinata', 'kageyama'],
      anilistId: 20464, year: 2014, format: 'TV', length: 85, creator: 'Production I.G', score: 8.5, members: 2090000,
      genres: ['Comedy', 'Drama', 'Sports'], color: '#ea580c',
      hint1: { fr: 'Un lycéen de petite taille compense par une détente phénoménale pour relancer un club de volley oublié.', en: 'A short high schooler makes up for his height with an absurd vertical leap to revive a volleyball team.' },
      hint2: { fr: 'Corbeaux de Karasuno, passe éclair, Hinata & Kageyama.', en: 'Karasuno Crows, freak quick set, Hinata & Kageyama.' }
    },
    {
      id: 'bleach', title: 'Bleach', aliases: ['ichigo', 'tybw'],
      anilistId: 269, year: 2004, format: 'TV', length: 406, creator: 'Pierrot', score: 8.0, members: 2060000,
      genres: ['Action', 'Adventure', 'Supernatural'], color: '#0e7490',
      hint1: { fr: 'Un ado capable de voir les fantômes hérite des pouvoirs d\'une faucheuse d\'âmes pour protéger sa ville.', en: 'A teenager who sees ghosts inherits the powers of a Soul Reaper to protect the living.' },
      hint2: { fr: 'Bankai, Soul Society, Zanpakuto & Ichigo Kurosaki.', en: 'Bankai, Soul Society, Zanpakuto & Ichigo Kurosaki.' }
    },
    {
      id: 'evangelion', title: 'Neon Genesis Evangelion', aliases: ['eva', 'nge', 'shinji'],
      anilistId: 30, year: 1995, format: 'TV', length: 26, creator: 'Gainax', score: 8.4, members: 1910000,
      genres: ['Action', 'Mecha', 'Psychological'], color: '#6b21a8',
      hint1: { fr: 'Des adolescents traumatisés pilotent des géants biomécaniques pour défendre Tokyo-3 contre des Anges.', en: 'Traumatized teens pilot towering bio-machines to defend Tokyo-3 from mysterious Angels.' },
      hint2: { fr: 'NERV, « Monte dans le robot », Shinji, Asuka & Rei.', en: 'NERV, "Get in the robot", Shinji, Asuka & Rei.' }
    },
    {
      id: 'cowboybebop', title: 'Cowboy Bebop', aliases: ['bebop', 'spike'],
      anilistId: 1, year: 1998, format: 'TV', length: 26, creator: 'Sunrise', score: 8.8, members: 1930000,
      genres: ['Action', 'Adventure', 'Sci-Fi'], color: '#92400e',
      hint1: { fr: 'Un équipage de chasseurs de primes fauchés dérive dans le système solaire sur un fond de jazz.', en: 'A ragtag crew of broke bounty hunters drifts through the solar system to a jazz soundtrack.' },
      hint2: { fr: '« See you Space Cowboy », corgi Ein, Spike Spiegel & Faye.', en: '"See you Space Cowboy", corgi Ein, Spike Spiegel & Faye.' }
    },
    {
      id: 'violet', title: 'Violet Evergarden', aliases: ['violet'],
      anilistId: 21827, year: 2018, format: 'TV', length: 13, creator: 'Kyoto Animation', score: 8.7, members: 1850000,
      genres: ['Drama', 'Fantasy', 'Slice of Life'], color: '#0369a1',
      hint1: { fr: 'Une ancienne enfant-soldat aux bras mécaniques devient rédactrice de lettres pour comprendre le sens du mot aimer.', en: 'A former child soldier with prosthetic arms becomes a ghostwriter to understand the meaning of love.' },
      hint2: { fr: 'Poupées de souvenirs automatiques, machine à écrire, Major Gilbert.', en: 'Auto Memory Dolls, typewriter, Major Gilbert.' }
    },
    {
      id: 'jojo', title: 'JoJo\'s Bizarre Adventure', aliases: ['jjba', 'jojo', 'dio', 'jotaro'],
      anilistId: 14719, year: 2012, format: 'TV', length: 190, creator: 'David Production', score: 8.4, members: 1840000,
      genres: ['Action', 'Adventure', 'Supernatural'], color: '#a21caf',
      hint1: { fr: 'Chaque partie suit une nouvelle génération d\'une lignée maudite aux combats tactiques flamboyants.', en: 'Each saga follows a new generation of a fated bloodline in flamboyant tactical battles.' },
      hint2: { fr: 'Stands, « Ora Ora », masque de pierre & Dio Brando.', en: 'Stands, "Ora Ora", Stone Mask & Dio Brando.' }
    },
    {
      id: 'kaguya', title: 'Kaguya-sama: Love Is War', aliases: ['kaguya', 'shirogane'],
      anilistId: 101921, year: 2019, format: 'TV', length: 37, creator: 'A-1 Pictures', score: 8.5, members: 1820000,
      genres: ['Comedy', 'Psychological', 'Romance'], color: '#be123c',
      hint1: { fr: 'Deux génies du conseil des élèves s\'aiment mais mènent une guerre psychologique pour faire avouer l\'autre.', en: 'Two proud student council geniuses wage psychological warfare to make the other confess first.' },
      hint2: { fr: 'Académie Shuchiin, danse de Chika, Kaguya & Miyuki.', en: 'Shuchiin Academy, Chika dance, Kaguya & Miyuki.' }
    },
    {
      id: 'vinland', title: 'Vinland Saga', aliases: ['thorfinn', 'askeladd', 'vs'],
      anilistId: 101348, year: 2019, format: 'TV', length: 48, creator: 'WIT / MAPPA', score: 8.8, members: 1710000,
      genres: ['Action', 'Adventure', 'Drama'], color: '#78350f',
      hint1: { fr: 'Un jeune Viking obsédé par la vengeance rejoint la bande du mercenaire qui a tué son père.', en: 'A young Viking consumed by vengeance joins the mercenary band of the man who killed his father.' },
      hint2: { fr: '« Tu n\'as aucun ennemi », Thorfinn, Askeladd & Canute.', en: '"You have no enemies", Thorfinn, Askeladd & Canute.' }
    },
    {
      id: 'csm', title: 'Chainsaw Man', aliases: ['csm', 'denji', 'makima', 'pochita'],
      anilistId: 127230, year: 2022, format: 'TV', length: 12, creator: 'MAPPA', score: 8.5, members: 1680000,
      genres: ['Action', 'Dark Fantasy', 'Horror'], color: '#b91c1c',
      hint1: { fr: 'Un adolescent criblé de dettes fusionne avec son chien-démon et intègre la Sécurité Publique.', en: 'A debt-ridden teen fuses with his devil dog and is recruited as a government devil hunter.' },
      hint2: { fr: 'Corde sur la poitrine, Pochita, Denji, Power & Makima.', en: 'Starter cord on his chest, Pochita, Denji, Power & Makima.' }
    },
    {
      id: 'spyxfamily', title: 'Spy x Family', aliases: ['sxf', 'anya', 'loid', 'yor'],
      anilistId: 140960, year: 2022, format: 'TV', length: 37, creator: 'WIT / CloverWorks', score: 8.5, members: 1650000,
      genres: ['Action', 'Comedy', 'Slice of Life'], color: '#0f766e',
      hint1: { fr: 'Un espion d\'élite se fabrique une fausse famille sans savoir que sa femme est tueuse et sa fille télépathe.', en: 'A master spy builds a fake family, unaware his wife is an assassin and his daughter reads minds.' },
      hint2: { fr: 'Cacahuètes, « Waku Waku », Anya, Loid & Yor Forger.', en: 'Peanuts, "Waku Waku", Anya, Loid & Yor Forger.' }
    },
    {
      id: 'parasyte', title: 'Parasyte: The Maxim', aliases: ['kiseijuu', 'migi', 'shinichi'],
      anilistId: 20623, year: 2014, format: 'TV', length: 24, creator: 'Madhouse', score: 8.3, members: 1960000,
      genres: ['Action', 'Horror', 'Sci-Fi'], color: '#334155',
      hint1: { fr: 'Une créature extraterrestre échoue à prendre le contrôle du cerveau d\'un lycéen et fusionne avec sa main droite.', en: 'An alien parasite fails to take over a teen\'s brain and instead takes over his right hand.' },
      hint2: { fr: 'Migi, Shinichi Izumi, débat sur la nature humaine.', en: 'Migi, Shinichi Izumi, philosophical clash on human nature.' }
    },
    {
      id: 'drstone', title: 'Dr. Stone', aliases: ['senku'],
      anilistId: 105333, year: 2019, format: 'TV', length: 69, creator: 'TMS Entertainment', score: 8.3, members: 1750000,
      genres: ['Adventure', 'Comedy', 'Sci-Fi'], color: '#047857',
      hint1: { fr: 'Des millénaires après la pétrification de l\'humanité, un génie scientifique décide de rebâtir la civilisation.', en: 'Millennia after humanity turns to stone, a teenage science genius sets out to rebuild civilization.' },
      hint2: { fr: '« Dix milliards de pour cent », Royaume de la Science, Senku.', en: '"Ten billion percent", Kingdom of Science, Senku Ishigami.' }
    },
    {
      id: 'dbz', title: 'Dragon Ball Z', aliases: ['dbz', 'goku', 'vegeta'],
      anilistId: 813, year: 1989, format: 'TV', length: 291, creator: 'Toei Animation', score: 8.2, members: 1280000,
      genres: ['Action', 'Adventure', 'Sci-Fi'], color: '#d97706',
      hint1: { fr: 'Un guerrier venu d\'une autre planète protège la Terre contre des tyrans galactiques de plus en plus puissants.', en: 'An alien-born martial artist defends Earth against escalating galactic threats.' },
      hint2: { fr: 'Super Saiyan, Kamehameha, Freezer, Cell & Goku.', en: 'Super Saiyan, Kamehameha, Frieza, Cell & Son Goku.' }
    },
    {
      id: 'monster', title: 'Monster', aliases: ['tenma', 'johan'],
      anilistId: 19, year: 2004, format: 'TV', length: 74, creator: 'Madhouse', score: 8.9, members: 1240000,
      genres: ['Drama', 'Mystery', 'Psychological'], color: '#3f3f46',
      hint1: { fr: 'Un neurochirurgien brillant choisit de sauver un enfant plutôt que le maire et découvre neuf ans plus tard son erreur.', en: 'A brilliant neurosurgeon saves a boy over the mayor, only to uncover a chilling truth nine years later.' },
      hint2: { fr: 'Allemagne post-chute du Mur, Dr Kenzo Tenma & Johan Liebert.', en: 'Post-Wall Germany, Dr. Kenzo Tenma & Johan Liebert.' }
    },
    {
      id: 'edgerunners', title: 'Cyberpunk: Edgerunners', aliases: ['cyberpunk', 'david', 'lucy'],
      anilistId: 120377, year: 2022, format: 'ONA', length: 10, creator: 'Trigger', score: 8.6, members: 1180000,
      genres: ['Action', 'Drama', 'Sci-Fi'], color: '#ca8a04',
      hint1: { fr: 'Dans une mégapole obsédée par les implants cybernétiques, un jeune des rues devient mercenaire hors-la-loi.', en: 'In a neon dystopia obsessed with body modification, a street kid becomes an outlaw mercenary.' },
      hint2: { fr: 'Night City, Sandevistan, rêve de la Lune, David & Lucy.', en: 'Night City, Sandevistan, dream of the Moon, David & Lucy.' }
    },
    {
      id: 'frieren', title: 'Frieren: Beyond Journey\'s End', aliases: ['frieren', 'sousou no frieren'],
      anilistId: 154587, year: 2023, format: 'TV', length: 28, creator: 'Madhouse', score: 9.3, members: 1120000,
      genres: ['Adventure', 'Drama', 'Fantasy'], color: '#4338ca',
      hint1: { fr: 'Après avoir vaincu le Roi Démon, une mage elfe quasi immortelle reprend la route pour mieux comprendre les humains.', en: 'After defeating the Demon King, a near-immortal elf mage travels again to truly understand humans.' },
      hint2: { fr: 'Coffre mimique, souvenirs de Himmel, Frieren, Fern & Stark.', en: 'Mimic chests, memories of Himmel, Frieren, Fern & Stark.' }
    },
    {
      id: 'sololeveling', title: 'Solo Leveling', aliases: ['sl', 'jinwoo', 'sung jinwoo'],
      anilistId: 151807, year: 2024, format: 'TV', length: 25, creator: 'A-1 Pictures', score: 8.4, members: 1090000,
      genres: ['Action', 'Adventure', 'Fantasy'], color: '#1e3a8a',
      hint1: { fr: 'Le chasseur le plus faible de l\'humanité survit à un double donjon et débloque un système unique pour monter de niveau.', en: 'Humanity\'s weakest hunter survives a hidden double dungeon and unlocks a unique leveling system.' },
      hint2: { fr: '« Arise », Armée des Ombres, Rang E, Sung Jinwoo.', en: '"Arise", Shadow Army, E-Rank, Sung Jinwoo.' }
    },
    {
      id: 'oshinoko', title: 'Oshi no Ko', aliases: ['onk', 'ai hoshino', 'aqua', 'ruby'],
      anilistId: 150672, year: 2023, format: 'TV', length: 24, creator: 'Doga Kobo', score: 8.6, members: 980000,
      genres: ['Drama', 'Mystery', 'Supernatural'], color: '#be185d',
      hint1: { fr: 'Un médecin et sa patiente se réincarnent en jumeaux de leur idole préférée et découvrent la face sombre du showbiz.', en: 'A doctor and his patient reincarnate as twins of their favorite idol and uncover the dark side of entertainment.' },
      hint2: { fr: 'Étoiles dans les yeux, Ai Hoshino, Aqua & Ruby.', en: 'Stars in their eyes, Ai Hoshino, Aqua & Ruby.' }
    },
    {
      id: 'dandadan', title: 'Dandadan', aliases: ['dan da dan', 'okarun', 'momo'],
      anilistId: 171018, year: 2024, format: 'TV', length: 12, creator: 'Science SARU', score: 8.5, members: 740000,
      genres: ['Action', 'Comedy', 'Sci-Fi'], color: '#dc2626',
      hint1: { fr: 'Deux lycéens font un pari : l\'une croit aux fantômes, l\'autre aux extraterrestres... les deux avaient raison.', en: 'Two teens make a bet: one believes in ghosts, the other in aliens... and both turn out to be real.' },
      hint2: { fr: 'Mémé Turbo, Okarun & Momo Ayase.', en: 'Turbo Granny, Okarun & Momo Ayase.' }
    }
  ],

  manga: [
    {
      id: 'm_berserk', title: 'Berserk', aliases: ['guts', 'griffith'],
      anilistId: 30002, year: 1989, format: 'Japan', length: 376, creator: 'Kentaro Miura', score: 9.5, members: 740000,
      genres: ['Action', 'Dark Fantasy', 'Horror'], color: '#450a0a',
      hint1: { fr: 'Un mercenaire marqué d\'un sceau maudit erre avec une épée gigantesque dans un monde médiéval impitoyable.', en: 'A branded mercenary wanders a brutal medieval world carrying a massive slab of iron.' },
      hint2: { fr: 'Éclipse, Troupe du Faucon, Dragonslayer, Guts & Griffith.', en: 'The Eclipse, Band of the Hawk, Dragonslayer, Guts & Griffith.' }
    },
    {
      id: 'm_onepiece', title: 'One Piece (Manga)', aliases: ['op', 'oda', 'luffy'],
      anilistId: 30013, year: 1997, format: 'Japan', length: 1135, creator: 'Eiichiro Oda', score: 9.2, members: 680000,
      genres: ['Action', 'Adventure', 'Fantasy'], color: '#1d4ed8',
      hint1: { fr: 'Le manga le plus vendu de l\'histoire : un équipage de pirates rêveurs en quête du trésor ultime.', en: 'The best-selling manga in history: a crew of dreamers sailing for the ultimate pirate treasure.' },
      hint2: { fr: 'Chapeau de paille, Gear 5, Eiichiro Oda.', en: 'Straw Hat, Gear 5, Eiichiro Oda.' }
    },
    {
      id: 'm_sololeveling', title: 'Solo Leveling (Manhwa)', aliases: ['sl', 'jinwoo', 'chugong'],
      anilistId: 105398, year: 2018, format: 'South Korea', length: 200, creator: 'Chugong / DUBU', score: 8.7, members: 620000,
      genres: ['Action', 'Adventure', 'Fantasy'], color: '#1e3a8a',
      hint1: { fr: 'Le manhwa phénomène qui a popularisé les portails, donjons et systèmes de niveau dans le monde entier.', en: 'The breakout Korean webtoon that popularized dungeon gates and leveling systems worldwide.' },
      hint2: { fr: 'Monarque des Ombres, Igris, Beru & Sung Jinwoo.', en: 'Shadow Monarch, Igris, Beru & Sung Jinwoo.' }
    },
    {
      id: 'm_csm', title: 'Chainsaw Man (Manga)', aliases: ['csm', 'fujimoto', 'denji'],
      anilistId: 105778, year: 2018, format: 'Japan', length: 188, creator: 'Tatsuki Fujimoto', score: 8.7, members: 610000,
      genres: ['Action', 'Dark Fantasy', 'Horror'], color: '#b91c1c',
      hint1: { fr: 'Une œuvre imprévisible mêlant démons incarnant les peurs humaines et humour absurde.', en: 'An unpredictable dark-action series blending devils born from human fears with raw humor.' },
      hint2: { fr: 'Pochita, Démon Pistolet, Denji & Asa Mitaka.', en: 'Pochita, Gun Devil, Denji & Asa Mitaka.' }
    },
    {
      id: 'm_vagabond', title: 'Vagabond', aliases: ['musashi', 'inoue'],
      anilistId: 30656, year: 1998, format: 'Japan', length: 327, creator: 'Takehiko Inoue', score: 9.2, members: 470000,
      genres: ['Action', 'Adventure', 'Drama'], color: '#78350f',
      hint1: { fr: 'La quête spirituelle et martiale du plus célèbre samouraï du Japon féodal, dessinée au pinceau.', en: 'The philosophical and martial journey of feudal Japan\'s most famous swordsman, rendered in ink.' },
      hint2: { fr: 'Miyamoto Musashi, Sasaki Kojiro, « Invincible sous les cieux ».', en: 'Miyamoto Musashi, Sasaki Kojiro, "Invincible Under the Heavens".' }
    },
    {
      id: 'm_punpun', title: 'Goodnight Punpun', aliases: ['oyasumi punpun', 'punpun', 'asano'],
      anilistId: 34632, year: 2007, format: 'Japan', length: 147, creator: 'Inio Asano', score: 9.0, members: 460000,
      genres: ['Drama', 'Psychological', 'Slice of Life'], color: '#334155',
      hint1: { fr: 'La chronique poignante et sombre du passage à l\'âge adulte d\'un garçon dessiné comme un petit oiseau.', en: 'A deeply unsettling coming-of-age chronicle whose protagonist is drawn as a simple cartoon bird.' },
      hint2: { fr: 'Aiko, « Cher Dieu, cher Dieu, tinkle hoy », Inio Asano.', en: 'Aiko, "Dear God, dear God, tinkle hoy", Inio Asano.' }
    },
    {
      id: 'm_vinland', title: 'Vinland Saga (Manga)', aliases: ['vs', 'thorfinn', 'yukimura'],
      anilistId: 30642, year: 2005, format: 'Japan', length: 217, creator: 'Makoto Yukimura', score: 9.1, members: 390000,
      genres: ['Action', 'Adventure', 'Drama'], color: '#92400e',
      hint1: { fr: 'D\'une histoire de vengeance viking sanglante à la quête d\'une terre de paix sans épée.', en: 'Evolves from a brutal Viking revenge tale into a quest to build a peaceful land across the sea.' },
      hint2: { fr: 'Arc de la ferme, Thorfinn & Einar.', en: 'Farmland arc, Thorfinn & Einar.' }
    },
    {
      id: 'm_tog', title: 'Tower of God', aliases: ['tog', 'bam', 'khun', 'siu'],
      anilistId: 85143, year: 2010, format: 'South Korea', length: 652, creator: 'SIU', score: 8.4, members: 360000,
      genres: ['Action', 'Adventure', 'Fantasy'], color: '#1e3a5f',
      hint1: { fr: 'Un garçon entre dans une tour gigantesque aux épreuves mortelles pour retrouver son unique amie.', en: 'A boy enters a colossal tower of lethal tests to chase the only friend he has ever known.' },
      hint2: { fr: 'Shinsu, Irrégulier, Bam, Khun & Rak.', en: 'Shinsu, Irregular, Bam, Khun & Rak.' }
    },
    {
      id: 'm_orv', title: 'Omniscient Reader\'s Viewpoint', aliases: ['orv', 'dokja', 'kim dokja', 'lecteur omniscient'],
      anilistId: 119257, year: 2020, format: 'South Korea', length: 245, creator: 'singNsong / Sleepy-C', score: 8.8, members: 310000,
      genres: ['Action', 'Adventure', 'Fantasy'], color: '#1e293b',
      hint1: { fr: 'L\'unique lecteur d\'un webnovel de 3 149 chapitres voit soudain son histoire devenir réalité dans le métro.', en: 'The sole reader of a 3,149-chapter webnovel suddenly watches its apocalyptic plot turn real on a subway.' },
      hint2: { fr: 'Constellations, Dokkaebi, Kim Dokja & Yoo Joonghyuk.', en: 'Constellations, Dokkaebi, Kim Dokja & Yoo Joonghyuk.' }
    },
    {
      id: 'm_monster', title: 'Monster (Manga)', aliases: ['urasawa', 'johan', 'tenma'],
      anilistId: 30001, year: 1994, format: 'Japan', length: 162, creator: 'Naoki Urasawa', score: 9.1, members: 310000,
      genres: ['Drama', 'Mystery', 'Psychological'], color: '#3f3f46',
      hint1: { fr: 'Un thriller réaliste en Allemagne où un chirurgien traque le tueur qu\'il a autrefois sauvé.', en: 'A grounded thriller across Germany as a surgeon hunts the killer whose life he once saved.' },
      hint2: { fr: 'Le Monstre sans nom, Dr Tenma & Johan Liebert.', en: 'The Nameless Monster, Dr. Tenma & Johan Liebert.' }
    },
    {
      id: 'm_20cb', title: '20th Century Boys', aliases: ['20cb', 'friend', 'ami', 'urasawa'],
      anilistId: 30003, year: 1999, format: 'Japan', length: 249, creator: 'Naoki Urasawa', score: 9.0, members: 295000,
      genres: ['Drama', 'Mystery', 'Sci-Fi'], color: '#475569',
      hint1: { fr: 'Un cahier de prophéties inventé par des enfants en 1969 est exécuté lettre pour lettre par une secte mystérieuse.', en: 'A childhood book of apocalypse prophecies from 1969 is carried out step-by-step by a mysterious cult.' },
      hint2: { fr: 'Symbole de l\'œil avec un doigt, « Ami », Kenji Endo.', en: 'Eye-and-hand symbol, "Friend", Kenji Endo.' }
    },
    {
      id: 'm_kingdom', title: 'Kingdom', aliases: ['shin', 'ei sei', 'hara'],
      anilistId: 46765, year: 2006, format: 'Japan', length: 820, creator: 'Yasuhisa Hara', score: 9.0, members: 265000,
      genres: ['Action', 'Drama', 'Historical'], color: '#991b1b',
      hint1: { fr: 'Un orphelin de guerre rêve de devenir le plus grand général sous les cieux pendant l\'unification de la Chine.', en: 'A war orphan aims to become the greatest general under the heavens during China\'s Warring States era.' },
      hint2: { fr: 'Unité Hi Shin, Roi Ei Sei & Général Ouki.', en: 'Hi Shin Unit, King Ei Sei & General Ouki.' }
    },
    {
      id: 'm_slamdunk', title: 'Slam Dunk', aliases: ['sakuragi', 'inoue'],
      anilistId: 30051, year: 1990, format: 'Japan', length: 276, creator: 'Takehiko Inoue', score: 9.1, members: 255000,
      genres: ['Comedy', 'Drama', 'Sports'], color: '#dc2626',
      hint1: { fr: 'Un délinquant aux cheveux rouges s\'inscrit au club de basket uniquement pour impressionner une fille.', en: 'A red-haired delinquent joins his high school basketball team solely to impress a girl.' },
      hint2: { fr: 'Lycée Shohoku, Hanamichi Sakuragi & Rukawa.', en: 'Shohoku High, Hanamichi Sakuragi & Rukawa.' }
    },
    {
      id: 'm_tbate', title: 'The Beginning After the End', aliases: ['tbate', 'arthur', 'grey'],
      anilistId: 109457, year: 2018, format: 'South Korea', length: 205, creator: 'TurtleMe', score: 8.5, members: 235000,
      genres: ['Action', 'Adventure', 'Fantasy'], color: '#0369a1',
      hint1: { fr: 'Un roi solitaire surpuissant se réincarne en bébé dans un continent régi par la magie et les dragons.', en: 'A lonely, powerful king reincarnates as a newborn in a continent ruled by magic and dragons.' },
      hint2: { fr: 'Roi Grey, Sylvie, Arthur Leywin.', en: 'King Grey, Sylvie, Arthur Leywin.' }
    },
    {
      id: 'm_bastard', title: 'Bastard (Manhwa)', aliases: ['carnby kim', 'jin seon'],
      anilistId: 86964, year: 2014, format: 'South Korea', length: 94, creator: 'Carnby Kim', score: 8.6, members: 185000,
      genres: ['Drama', 'Horror', 'Thriller'], color: '#18181b',
      hint1: { fr: 'Un lycéen timide cache un terrible secret : son propre père est un tueur en série qui l\'oblige à l\'aider.', en: 'A quiet teen hides a terrifying secret: his own father is a serial killer who forces him to be an accomplice.' },
      hint2: { fr: 'Jin Seon, Kyun Yoon, thriller psychologique coréen culte.', en: 'Jin Seon, Kyun Yoon, iconic Korean psychological thriller.' }
    },
    {
      id: 'm_eleceed', title: 'Eleceed', aliases: ['kayden', 'jiwoo'],
      anilistId: 106929, year: 2018, format: 'South Korea', length: 335, creator: 'Son Jeho / ZHENA', score: 8.6, members: 145000,
      genres: ['Action', 'Comedy', 'Supernatural'], color: '#0284c7',
      hint1: { fr: 'Un ado au grand cœur doté d\'une vitesse foudroyante recueille un gros chat qui est en réalité le plus fort des éveillés.', en: 'A kind-hearted speedster takes in a chubby stray cat who is secretly the world\'s strongest awakened fighter.' },
      hint2: { fr: 'Kayden le gros chat roux, Jiwoo Seo & électricité.', en: 'Kayden the fat tabby cat, Jiwoo Seo & lightning.' }
    },
    {
      id: 'm_sakamoto', title: 'Sakamoto Days', aliases: ['sakamoto', 'shin'],
      anilistId: 125828, year: 2020, format: 'Japan', length: 198, creator: 'Yuto Suzuki', score: 8.4, members: 155000,
      genres: ['Action', 'Comedy', 'Slice of Life'], color: '#059669',
      hint1: { fr: 'Le tueur à gages le plus redouté au monde a pris sa retraite par amour et tient désormais une épicerie de quartier.', en: 'The world\'s deadliest hitman retired for love and now runs a cozy neighborhood convenience store.' },
      hint2: { fr: 'Taro Sakamoto, tablier vert, règle « interdit de tuer ».', en: 'Taro Sakamoto, green apron, strict "no killing" family rule.' }
    },
    {
      id: 'm_kagurabachi', title: 'Kagurabachi', aliases: ['chihiro', 'enten', 'tenoi'],
      anilistId: 169355, year: 2023, format: 'Japan', length: 68, creator: 'Takeru Hokazono', score: 8.3, members: 115000,
      genres: ['Action', 'Dark Fantasy', 'Supernatural'], color: '#111827',
      hint1: { fr: 'Le fils d\'un forgeron légendaire parcourt le pays avec un septième katana enchanté pour récupérer les six autres.', en: 'The son of a legendary swordsmith hunts down six stolen enchanted blades wielding a secret seventh.' },
      hint2: { fr: 'Poissons rouges noirs, Enten, Chihiro Rokuhira.', en: 'Black goldfish aura, Enten, Chihiro Rokuhira.' }
    },
    {
      id: 'm_lookism', title: 'Lookism', aliases: ['daniel park', 'ptj'],
      anilistId: 87423, year: 2014, format: 'South Korea', length: 535, creator: 'Park Tae-jun', score: 8.1, members: 140000,
      genres: ['Action', 'Drama', 'Slice of Life'], color: '#4f46e5',
      hint1: { fr: 'Un lycéen harcelé se réveille un matin avec un deuxième corps parfait entre lequel il bascule en dormant.', en: 'A bullied student wakes up with a second, conventionally perfect body he switches between when asleep.' },
      hint2: { fr: 'Daniel Park, quatre grands gangs de Séoul.', en: 'Daniel Park, Seoul\'s Four Major Crews.' }
    },
    {
      id: 'm_windbreaker', title: 'Wind Breaker (Manhwa)', aliases: ['jay jo', 'hummingbird'],
      anilistId: 87502, year: 2013, format: 'South Korea', length: 530, creator: 'Jo Yongseok', score: 8.4, members: 98000,
      genres: ['Action', 'Drama', 'Sports'], color: '#0f766e',
      hint1: { fr: 'Un élève modèle très introverti révèle un talent hors norme pour les courses de vélo urbaines illégales.', en: 'An introverted straight-A student reveals insane talent in underground street cycling races.' },
      hint2: { fr: 'Fixie, équipe Hummingbird, Jay Jo.', en: 'Fixed-gear bikes, Hummingbird Crew, Jay Jo.' }
    }
  ],

  screen: [
    {
      id: 's_darkknight', title: 'The Dark Knight', aliases: ['tdk', 'batman', 'joker'],
      wikiSlug: 'The_Dark_Knight', year: 2008, format: 'Movie', length: 152, creator: 'Christopher Nolan', score: 9.0, members: 2950000,
      genres: ['Action', 'Crime', 'Drama'], color: '#1e293b',
      hint1: { fr: 'Un justicier masqué affronte un anarchiste imprévisible qui plonge Gotham dans le chaos moral.', en: 'A masked vigilante faces a chaotic criminal mastermind pushing Gotham to its moral breaking point.' },
      hint2: { fr: '« Why so serious? », Heath Ledger, Harvey Dent.', en: '"Why so serious?", Heath Ledger, Harvey Dent.' }
    },
    {
      id: 's_inception', title: 'Inception', aliases: ['cobb', 'nolan'],
      wikiSlug: 'Inception', year: 2010, format: 'Movie', length: 148, creator: 'Christopher Nolan', score: 8.8, members: 2630000,
      genres: ['Action', 'Sci-Fi', 'Thriller'], color: '#0f172a',
      hint1: { fr: 'Un voleur spécialisé dans l\'extraction de secrets dans les rêves accepte une mission inverse : implanter une idée.', en: 'A thief who steals secrets through shared dreaming accepts the opposite mission: planting an idea.' },
      hint2: { fr: 'Toupie qui tourne, rêves imbriqués, Leonardo DiCaprio.', en: 'Spinning top totem, layered dreams, Leonardo DiCaprio.' }
    },
    {
      id: 's_fightclub', title: 'Fight Club', aliases: ['tyler durden', 'fincher'],
      wikiSlug: 'Fight_Club', year: 1999, format: 'Movie', length: 139, creator: 'David Fincher', score: 8.8, members: 2410000,
      genres: ['Drama', 'Psychological', 'Thriller'], color: '#881337',
      hint1: { fr: 'Un employé insomniaque rencontre un vendeur de savon charismatique et fonde un club clandestin.', en: 'An insomniac office worker meets a charismatic soap maker and starts an underground club.' },
      hint2: { fr: 'La première règle, Tyler Durden, Brad Pitt & Edward Norton.', en: 'The first rule, Tyler Durden, Brad Pitt & Edward Norton.' }
    },
    {
      id: 's_got', title: 'Game of Thrones', aliases: ['got', 'westeros', 'trone de fer'],
      tvmazeId: 82, year: 2011, format: 'Series', length: 73, creator: 'HBO', score: 9.2, members: 2380000,
      genres: ['Action', 'Drama', 'Fantasy'], color: '#334155',
      hint1: { fr: 'Des maisons nobles s\'entre-déchirent pour le Trône de Fer tandis qu\'une menace glaciale approche au Nord.', en: 'Noble families scheme and wage war for the Iron Throne while an ancient winter threat rises in the North.' },
      hint2: { fr: '« L\'hiver vient », Dragons, Westeros, Jon Snow & Daenerys.', en: '"Winter is Coming", Dragons, Westeros, Jon Snow & Daenerys.' }
    },
    {
      id: 's_pulpfiction', title: 'Pulp Fiction', aliases: ['tarantino', 'vincent vega'],
      wikiSlug: 'Pulp_Fiction', year: 1994, format: 'Movie', length: 154, creator: 'Quentin Tarantino', score: 8.9, members: 2290000,
      genres: ['Crime', 'Drama', 'Thriller'], color: '#991b1b',
      hint1: { fr: 'Quatre histoires de criminels de Los Angeles s\'entrecroisent dans un montage non chronologique culte.', en: 'Interweaving Los Angeles crime stories told out of chronological order with razor-sharp dialogue.' },
      hint2: { fr: 'Mallette dorée lumineuse, Royale with Cheese, danse au Jack Rabbit Slim\'s.', en: 'Glowing briefcase, Royale with Cheese, Jack Rabbit Slim\'s dance.' }
    },
    {
      id: 's_breakingbad', title: 'Breaking Bad', aliases: ['bb', 'heisenberg', 'walter white'],
      tvmazeId: 169, year: 2008, format: 'Series', length: 62, creator: 'AMC', score: 9.5, members: 2260000,
      genres: ['Crime', 'Drama', 'Thriller'], color: '#065f46',
      hint1: { fr: 'Un professeur de chimie atteint d\'un cancer s\'associe à un ancien élève pour financer l\'avenir de sa famille.', en: 'A high school chemistry teacher diagnosed with cancer teams up with a former student to secure his family\'s future.' },
      hint2: { fr: 'Cristal bleu, camping-car dans le désert, Heisenberg & Jesse Pinkman.', en: 'Blue crystal, desert RV, Heisenberg & Jesse Pinkman.' }
    },
    {
      id: 's_interstellar', title: 'Interstellar', aliases: ['cooper', 'gargantua', 'nolan'],
      wikiSlug: 'Interstellar_(film)', year: 2014, format: 'Movie', length: 169, creator: 'Christopher Nolan', score: 8.7, members: 2230000,
      genres: ['Adventure', 'Drama', 'Sci-Fi'], color: '#1e3a8a',
      hint1: { fr: 'Une Terre mourante pousse un ancien pilote à traverser un trou de ver près de Saturne pour trouver un nouveau foyer.', en: 'A dying Earth sends a former pilot through a wormhole near Saturn to search for a new habitable planet.' },
      hint2: { fr: 'Trou noir Gargantua, bibliothèque 5D, musique d\'orgue Hans Zimmer.', en: 'Black hole Gargantua, 5D tesseract bookshelf, Hans Zimmer organ.' }
    },
    {
      id: 's_matrix', title: 'The Matrix', aliases: ['matrix', 'neo', 'morpheus'],
      wikiSlug: 'The_Matrix', year: 1999, format: 'Movie', length: 136, creator: 'Wachowskis', score: 8.7, members: 2110000,
      genres: ['Action', 'Sci-Fi', 'Thriller'], color: '#14532d',
      hint1: { fr: 'Un hacker découvre que le monde qui l\'entoure est une simulation créée par des machines.', en: 'A computer hacker discovers that reality as he knows it is a simulated prison built by machines.' },
      hint2: { fr: 'Pilule rouge ou bleue, Bullet Time, Neo & Agent Smith.', en: 'Red pill or blue pill, Bullet Time, Neo & Agent Smith.' }
    },
    {
      id: 's_lotr', title: 'The Lord of the Rings: Return of the King', aliases: ['lotr', 'seigneur des anneaux', 'frodo', 'aragorn'],
      wikiSlug: 'The_Lord_of_the_Rings:_The_Return_of_the_King', year: 2003, format: 'Movie', length: 201, creator: 'Peter Jackson', score: 9.0, members: 2040000,
      genres: ['Action', 'Adventure', 'Fantasy'], color: '#78350f',
      hint1: { fr: 'L\'ultime bataille pour la Terre du Milieu tandis que deux hobbits atteignent la montagne de feu.', en: 'The final war for Middle-earth rages as two hobbits approach the volcanic mountain of their quest.' },
      hint2: { fr: '11 Oscars, Minas Tirith, « Pour Frodon », Anneau Unique.', en: '11 Oscars, Minas Tirith, "For Frodo", The One Ring.' }
    },
    {
      id: 's_stranger', title: 'Stranger Things', aliases: ['st', 'eleven', 'hawkins'],
      tvmazeId: 2993, year: 2016, format: 'Series', length: 34, creator: 'Netflix', score: 8.7, members: 1410000,
      genres: ['Drama', 'Horror', 'Sci-Fi'], color: '#7f1d1d',
      hint1: { fr: 'La disparition d\'un garçon dans une petite ville des années 80 révèle une dimension parallèle terrifiante.', en: 'A boy\'s disappearance in an 1980s Indiana town uncovers secret experiments and a parallel dimension.' },
      hint2: { fr: 'Monde à l\'Envers, gaufres Eggo, Demogorgon & Eleven.', en: 'Upside Down, Eggo waffles, Demogorgon & Eleven.' }
    },
    {
      id: 's_parasite', title: 'Parasite', aliases: ['bong joon ho', 'gisaengchung'],
      wikiSlug: 'Parasite_(2019_film)', year: 2019, format: 'Movie', length: 132, creator: 'Bong Joon-ho', score: 8.5, members: 1020000,
      genres: ['Comedy', 'Drama', 'Thriller'], color: '#365314',
      hint1: { fr: 'Une famille modeste de Séoul s\'infiltre peu à peu au service d\'un foyer richissime dans une maison d\'architecte.', en: 'A struggling Seoul family schemes its way into working for a wealthy household one member at a time.' },
      hint2: { fr: 'Palme d\'Or + Oscar du Meilleur Film, sous-sol caché, pêches.', en: 'Palme d\'Or + Best Picture Oscar, hidden basement, peaches.' }
    },
    {
      id: 's_chernobyl', title: 'Chernobyl', aliases: ['tchernobyl'],
      tvmazeId: 30770, year: 2019, format: 'Series', length: 5, creator: 'HBO', score: 9.3, members: 910000,
      genres: ['Drama', 'Historical', 'Thriller'], color: '#3f3f46',
      hint1: { fr: 'Mini-série glaçante retraçant la catastrophe nucléaire de 1986 et les sacrifices pour éviter le pire.', en: 'A gripping miniseries chronicling the 1986 nuclear disaster and the brave efforts to contain it.' },
      hint2: { fr: '« 3.6 roentgen, not great, not terrible », Valery Legasov.', en: '"3.6 roentgen, not great, not terrible", Valery Legasov.' }
    },
    {
      id: 's_theboys', title: 'The Boys', aliases: ['homelander', 'butcher'],
      tvmazeId: 15299, year: 2019, format: 'Series', length: 32, creator: 'Prime Video', score: 8.7, members: 750000,
      genres: ['Action', 'Comedy', 'Sci-Fi'], color: '#1d4ed8',
      hint1: { fr: 'Une bande de justiciers sans pouvoirs traque des super-héros corrompus gérés comme des stars par une multinationale.', en: 'A gritty vigilante crew takes on corrupt superheroes marketed like celebrities by a megacorporation.' },
      hint2: { fr: 'Vought, Composé V, Homelander & Billy Butcher.', en: 'Vought, Compound V, Homelander & Billy Butcher.' }
    },
    {
      id: 's_bcs', title: 'Better Call Saul', aliases: ['bcs', 'saul goodman', 'jimmy mcgill'],
      tvmazeId: 618, year: 2015, format: 'Series', length: 63, creator: 'AMC', score: 9.0, members: 695000,
      genres: ['Crime', 'Drama', 'Thriller'], color: '#b45309',
      hint1: { fr: 'La lente métamorphose d\'un petit avocat débrouillard d\'Albuquerque en avocat véreux du cartel.', en: 'The slow transformation of a struggling small-time lawyer in Albuquerque into a criminal-defense fixer.' },
      hint2: { fr: 'Jimmy McGill, Kim Wexler, Mike Ehrmantraut & Lalo.', en: 'Jimmy McGill, Kim Wexler, Mike Ehrmantraut & Lalo.' }
    },
    {
      id: 's_peaky', title: 'Peaky Blinders', aliases: ['thomas shelby', 'shelby'],
      tvmazeId: 269, year: 2013, format: 'Series', length: 36, creator: 'BBC', score: 8.7, members: 690000,
      genres: ['Crime', 'Drama', 'Historical'], color: '#27272a',
      hint1: { fr: 'Un gang familial impitoyable étend son empire à Birmingham juste après la Première Guerre mondiale.', en: 'A ruthless family gang builds a criminal empire in post-WWI industrial Birmingham.' },
      hint2: { fr: 'Casquettes à lames de rasoir, « By order of... », Thomas Shelby.', en: 'Razor-blade flat caps, "By order of...", Thomas Shelby.' }
    },
    {
      id: 's_squidgame', title: 'Squid Game', aliases: ['squid', '456'],
      tvmazeId: 43687, year: 2021, format: 'Series', length: 16, creator: 'Netflix', score: 8.0, members: 630000,
      genres: ['Action', 'Drama', 'Thriller'], color: '#be123c',
      hint1: { fr: '456 personnes endettées acceptent de jouer à des jeux d\'enfants mortels pour un jackpot colossal.', en: '456 cash-strapped players compete in lethal children\'s games for a massive cash prize.' },
      hint2: { fr: '1, 2, 3 Soleil géant, survêtements verts, masques ○ △ □.', en: 'Red Light Green Light doll, green tracksuits, ○ △ □ masks.' }
    },
    {
      id: 's_dune2', title: 'Dune: Part Two', aliases: ['dune', 'paul atreides'],
      wikiSlug: 'Dune:_Part_Two', year: 2024, format: 'Movie', length: 166, creator: 'Denis Villeneuve', score: 8.5, members: 580000,
      genres: ['Action', 'Adventure', 'Sci-Fi'], color: '#92400e',
      hint1: { fr: 'Un héritier déchu s\'unit aux guerriers du désert d\'Arrakis pour renverser l\'empire galactique.', en: 'A fallen noble unites with Arrakis\'s desert warriors to wage war against the empire that destroyed his family.' },
      hint2: { fr: 'Vers des sables, Épice, Lisan al-Gaib, Paul Atréides.', en: 'Sandworms, Spice, Lisan al-Gaib, Paul Atreides.' }
    },
    {
      id: 's_tlou', title: 'The Last of Us', aliases: ['tlou', 'joel', 'ellie'],
      tvmazeId: 46562, year: 2023, format: 'Series', length: 16, creator: 'HBO', score: 8.7, members: 575000,
      genres: ['Action', 'Adventure', 'Drama'], color: '#3f6212',
      hint1: { fr: 'Vingt ans après une pandémie fongique, un contrebandier endurci escorte une adolescente immunisée à travers les États-Unis.', en: 'Twenty years after a fungal pandemic, a hardened smuggler escorts an immune teen across a ruined America.' },
      hint2: { fr: 'Cordyceps, Claqueurs, Lucioles, Joel & Ellie.', en: 'Cordyceps, Clickers, Fireflies, Joel & Ellie.' }
    },
    {
      id: 's_dark', title: 'Dark', aliases: ['winden', 'jonas'],
      tvmazeId: 17861, year: 2017, format: 'Series', length: 26, creator: 'Netflix', score: 8.7, members: 475000,
      genres: ['Drama', 'Mystery', 'Sci-Fi'], color: '#1e293b',
      hint1: { fr: 'Dans une petite ville allemande près d\'une centrale nucléaire, la disparition d\'enfants révèle une boucle sur quatre familles.', en: 'Missing children in a German town expose a multi-generational time-travel conspiracy across four families.' },
      hint2: { fr: 'Imperméable jaune, grotte de Winden, cycle de 33 ans, Jonas.', en: 'Yellow raincoat, Winden caves, 33-year cycle, Jonas Kahnwald.' }
    },
    {
      id: 's_spiderverse', title: 'Spider-Man: Across the Spider-Verse', aliases: ['spiderverse', 'miles morales'],
      wikiSlug: 'Spider-Man:_Across_the_Spider-Verse', year: 2023, format: 'Movie', length: 140, creator: 'Sony Pictures', score: 8.6, members: 430000,
      genres: ['Action', 'Adventure', 'Sci-Fi'], color: '#9f1239',
      hint1: { fr: 'Un jeune héros de Brooklyn est catapulté à travers le multivers face à une société entière de ses propres variants.', en: 'A Brooklyn teen hero is catapulted across the multiverse and clashes with a society of his own variants.' },
      hint2: { fr: 'Événement canon, Miles Morales, Gwen Stacy & Miguel O\'Hara.', en: 'Canon events, Miles Morales, Gwen Stacy & Miguel O\'Hara.' }
    },
    {
      id: 's_arcane', title: 'Arcane', aliases: ['jinx', 'vi', 'piltover', 'lol'],
      tvmazeId: 54784, year: 2021, format: 'Series', length: 18, creator: 'Fortiche / Netflix', score: 9.0, members: 365000,
      genres: ['Action', 'Drama', 'Sci-Fi'], color: '#1d4ed8',
      hint1: { fr: 'Deux sœurs grandissent de part et d\'autre d\'un conflit explosif entre une cité utopique et les bas-fonds souterrains.', en: 'Two sisters end up on opposite sides of an explosive conflict between a gleaming utopia and a gritty undercity.' },
      hint2: { fr: 'Piltover & Zaun, Hextech, Jinx, Vi & Caitlyn.', en: 'Piltover & Zaun, Hextech, Jinx, Vi & Caitlyn.' }
    },
    {
      id: 's_severance', title: 'Severance', aliases: ['lumon', 'mark s'],
      tvmazeId: 44933, year: 2022, format: 'Series', length: 19, creator: 'Apple TV+', score: 8.7, members: 295000,
      genres: ['Drama', 'Mystery', 'Sci-Fi'], color: '#0f172a',
      hint1: { fr: 'Des employés subissent une procédure chirurgicale qui sépare totalement leurs souvenirs professionnels et personnels.', en: 'Office employees undergo a surgical procedure that splits their work memories completely from their personal lives.' },
      hint2: { fr: 'Lumon Industries, couloirs blancs, raffinement de macrodonnées, Mark S.', en: 'Lumon Industries, stark white corridors, Macrodata Refinement, Mark S.' }
    }
  ]
};

// Runtime Cover Cache (persisted in sessionStorage for blazing fast reloads)
const coverCache = new Map();
const STORAGE_KEY = 'kuvio_daily_covers_v1';

try {
  const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || '{}');
  Object.entries(saved).forEach(([k, v]) => {
    if (typeof v === 'string' && v) coverCache.set(k, v);
  });
} catch {
  // Ignore sessionStorage errors
}

function persistCoverCache() {
  try {
    const obj = {};
    coverCache.forEach((v, k) => {
      obj[k] = v;
    });
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(obj));
  } catch {
    // Ignore quota issues
  }
}

export function getCachedCover(item) {
  return coverCache.get(item.id) || '';
}

export async function hydratePackCovers(packKey, onUpdate) {
  const items = packKey === 'all'
    ? [...DAILY_CATALOG.anime, ...DAILY_CATALOG.manga, ...DAILY_CATALOG.screen]
    : DAILY_CATALOG[packKey] || [];

  const missing = items.filter((it) => !coverCache.has(it.id));
  if (!missing.length) return;

  const tasks = [];

  // 1. Batch AniList covers (up to 50 per request, CORS *)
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
