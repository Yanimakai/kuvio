// Kuvio Daily — Curated Iconic Characters Catalog (Quotes + Left-Eye Zoom Mode)
// Separated cleanly by media pack ('anime' | 'manga' | 'screen').
// Zero emoji gimmicks: 3 progressive deduction clues (Profile -> Work Context -> Reveal).

export const CHARACTERS_CATALOG = [
  // ===================== ANIME PACK =====================
  {
    id: 'c_luffy', name: 'Monkey D. Luffy', work: 'One Piece', pack: 'anime', aliases: ['luffy'],
    anilistCharId: 40, eyePos: '40% 35%', color: '#dc2626',
    profile: { fr: 'Protagoniste · Capitaine impulsif · Corps élastique', en: 'Protagonist · Impulsive captain · Rubber body' },
    context: { fr: 'Animé des années 1990 · Aventure, Action · Toei Animation', en: '1990s Anime · Adventure, Action · Toei Animation' },
    quote: {
      fr: 'Je ne veux rien conquérir. Le Roi des Pirates, c\'est simplement l\'homme le plus libre sur les mers.',
      en: 'I don\'t want to conquer anything. The Pirate King is just the person with the most freedom on the sea.'
    }
  },
  {
    id: 'c_zoro', name: 'Roronoa Zoro', work: 'One Piece', pack: 'anime', aliases: ['zoro'],
    anilistCharId: 62, eyePos: '40% 35%', color: '#15803d',
    profile: { fr: 'Allié · Sabreur loyal · Sens de l\'orientation catastrophique', en: 'Ally · Fiercely loyal swordsman · Zero sense of direction' },
    context: { fr: 'Animé des années 1990 · Aventure, Action · Toei Animation', en: '1990s Anime · Adventure, Action · Toei Animation' },
    quote: {
      fr: 'Il ne s\'est rien passé... absolument rien.',
      en: 'Nothing happened... nothing at all.'
    }
  },
  {
    id: 'c_levi', name: 'Levi Ackerman', work: 'Attack on Titan', pack: 'anime', aliases: ['levi', 'livai'],
    anilistCharId: 45627, eyePos: '40% 35%', color: '#334155',
    profile: { fr: 'Allié · Soldat d\'élite impassible · Obsession pour la propreté', en: 'Ally · Stoic elite soldier · Obsessed with cleanliness' },
    context: { fr: 'Animé des années 2010 · Action, Dark Fantasy · WIT / MAPPA', en: '2010s Anime · Action, Dark Fantasy · WIT / MAPPA' },
    quote: {
      fr: 'Fais le choix que tu regretteras le moins possible. Personne ne connaît jamais l\'issue à l\'avance.',
      en: 'Make the choice you\'ll regret the least. Nobody ever knows how it will turn out.'
    }
  },
  {
    id: 'c_erwin', name: 'Erwin Smith', work: 'Attack on Titan', pack: 'anime', aliases: ['erwin'],
    anilistCharId: 46496, eyePos: '40% 34%', color: '#475569',
    profile: { fr: 'Commandant · Stratège charismatique · Prêt à tout sacrifier pour la vérité', en: 'Commander · Charismatic tactician · Willing to sacrifice anything for truth' },
    context: { fr: 'Animé des années 2010 · Action, Dark Fantasy · WIT / MAPPA', en: '2010s Anime · Action, Dark Fantasy · WIT / MAPPA' },
    quote: {
      fr: 'Abandonne tes rêves et meurs. Mène les recrues droit en enfer.',
      en: 'Give up on your dreams and die. Lead the recruits straight into hell.'
    }
  },
  {
    id: 'c_eren', name: 'Eren Yeager', work: 'Attack on Titan', pack: 'anime', aliases: ['eren', 'jaeger'],
    anilistCharId: 40882, eyePos: '40% 35%', color: '#7c2d12',
    profile: { fr: 'Protagoniste · Obsédé par la liberté · Évolution radicale', en: 'Protagonist · Obsessed with freedom · Radical moral shift' },
    context: { fr: 'Animé des années 2010 · Action, Dark Fantasy · WIT / MAPPA', en: '2010s Anime · Action, Dark Fantasy · WIT / MAPPA' },
    quote: {
      fr: 'Si tu gagnes, tu vis. Si tu perds, tu meurs. Si tu ne te bats pas, tu ne peux pas gagner.',
      en: 'If you win, you live. If you lose, you die. If you don\'t fight, you can\'t win.'
    }
  },
  {
    id: 'c_light', name: 'Light Yagami', work: 'Death Note', pack: 'anime', aliases: ['light', 'kira'],
    anilistCharId: 80, eyePos: '39% 35%', color: '#7f1d1d',
    profile: { fr: 'Protagoniste anti-héros · Étudiant prodige · Complexe divin', en: 'Villain protagonist · Genius student · God complex' },
    context: { fr: 'Animé des années 2000 · Mystère, Thriller · Studio Madhouse', en: '2000s Anime · Mystery, Thriller · Studio Madhouse' },
    quote: {
      fr: 'Je vais prendre une chips... et je vais la manger !',
      en: 'I\'ll take a potato chip... and eat it!'
    }
  },
  {
    id: 'c_l', name: 'L Lawliet', work: 'Death Note', pack: 'anime', aliases: ['l', 'ryuzaki'],
    anilistCharId: 71, eyePos: '40% 36%', color: '#1e293b',
    profile: { fr: 'Rival · Détective excentrique · Accro aux sucreries, posture accroupie', en: 'Rival · Eccentric detective · Sweet tooth, crouched posture' },
    context: { fr: 'Animé des années 2000 · Mystère, Thriller · Studio Madhouse', en: '2000s Anime · Mystery, Thriller · Studio Madhouse' },
    quote: {
      fr: 'Être seul vaut mieux que d\'être entouré des mauvaises personnes.',
      en: 'Being alone is better than being with the wrong person.'
    }
  },
  {
    id: 'c_edward', name: 'Edward Elric', work: 'Fullmetal Alchemist: Brotherhood', pack: 'anime', aliases: ['ed', 'edward'],
    anilistCharId: 11, eyePos: '40% 35%', color: '#b91c1c',
    profile: { fr: 'Protagoniste · Prodige d\'État · Prothèses mécaniques et complexe sur sa taille', en: 'Protagonist · State prodigy · Prosthetic limbs and touchy about his height' },
    context: { fr: 'Animé des années 2000 · Action, Aventure, Fantasy · Studio Bones', en: '2000s Anime · Action, Adventure, Fantasy · Studio Bones' },
    quote: {
      fr: 'Une leçon sans douleur n\'a aucune valeur. On ne peut rien obtenir sans rien sacrifier en retour.',
      en: 'A lesson without pain is meaningless. You cannot gain something without sacrificing something else.'
    }
  },
  {
    id: 'c_mustang', name: 'Roy Mustang', work: 'Fullmetal Alchemist: Brotherhood', pack: 'anime', aliases: ['mustang', 'roy'],
    anilistCharId: 68, eyePos: '39% 35%', color: '#1e3a8a',
    profile: { fr: 'Allié · Officier ambitieux · Combat par étincelles et flammes', en: 'Ally · Ambitious military officer · Fights with sparks and fire' },
    context: { fr: 'Animé des années 2000 · Action, Aventure, Fantasy · Studio Bones', en: '2000s Anime · Action, Adventure, Fantasy · Studio Bones' },
    quote: {
      fr: 'C\'est une bien triste journée pour qu\'il pleuve.',
      en: 'It\'s a terrible day for rain.'
    }
  },
  {
    id: 'c_gojo', name: 'Satoru Gojo', work: 'Jujutsu Kaisen', pack: 'anime', aliases: ['gojo'],
    anilistCharId: 127691, eyePos: '40% 35%', color: '#2563eb',
    profile: { fr: 'Mentor · Invincible et désinvolte · Yeux couverts la plupart du temps', en: 'Mentor · Overpowered and playful · Usually keeps his eyes covered' },
    context: { fr: 'Animé des années 2020 · Action, Dark Fantasy · Studio MAPPA', en: '2020s Anime · Action, Dark Fantasy · Studio MAPPA' },
    quote: {
      fr: 'Sur terre comme au ciel, moi seul mérite d\'être vénéré.',
      en: 'Throughout Heaven and Earth, I alone am the honored one.'
    }
  },
  {
    id: 'c_sukuna', name: 'Ryomen Sukuna', work: 'Jujutsu Kaisen', pack: 'anime', aliases: ['sukuna'],
    anilistCharId: 127692, eyePos: '40% 35%', color: '#881337',
    profile: { fr: 'Antagoniste · Entité millénaire · Arrogance absolue et cruauté froide', en: 'Antagonist · Ancient entity · Absolute arrogance and cold cruelty' },
    context: { fr: 'Animé des années 2020 · Action, Dark Fantasy · Studio MAPPA', en: '2020s Anime · Action, Dark Fantasy · Studio MAPPA' },
    quote: {
      fr: 'Sois fier. Tu étais fort.',
      en: 'Stand proud. You are strong.'
    }
  },
  {
    id: 'c_thorfinn', name: 'Thorfinn', work: 'Vinland Saga', pack: 'anime', aliases: ['thorfinn'],
    anilistCharId: 10138, eyePos: '40% 35%', color: '#78350f',
    profile: { fr: 'Protagoniste · Ancien guerrier vengeur · Cherche désormais la paix sans violence', en: 'Protagonist · Former vengeful warrior · Now seeks a life without violence' },
    context: { fr: 'Animé des années 2010 · Action, Aventure, Drame · WIT / MAPPA', en: '2010s Anime · Action, Adventure, Drama · WIT / MAPPA' },
    quote: {
      fr: 'Je n\'ai aucun ennemi. Personne au monde ne mérite qu\'on lui fasse du mal.',
      en: 'I have no enemies. No one in this world deserves to be hurt.'
    }
  },
  {
    id: 'c_askeladd', name: 'Askeladd', work: 'Vinland Saga', pack: 'anime', aliases: ['askeladd'],
    anilistCharId: 10139, eyePos: '40% 34%', color: '#57534e',
    profile: { fr: 'Antagoniste ambigu · Chef mercenaire rusé · Double ascendance cachée', en: 'Ambiguous antagonist · Cunning mercenary leader · Hidden royal heritage' },
    context: { fr: 'Animé des années 2010 · Action, Aventure, Drame · WIT / MAPPA', en: '2010s Anime · Action, Adventure, Drama · WIT / MAPPA' },
    quote: {
      fr: 'Tout le monde est esclave de quelque chose.',
      en: 'Everyone is a slave to something.'
    }
  },
  {
    id: 'c_lelouch', name: 'Lelouch Lamperouge', work: 'Code Geass', pack: 'anime', aliases: ['lelouch', 'zero'],
    anilistCharId: 417, eyePos: '39% 35%', color: '#581c87',
    profile: { fr: 'Protagoniste anti-héros · Prince exilé · Stratège masqué', en: 'Anti-hero protagonist · Exiled prince · Masked tactician' },
    context: { fr: 'Animé des années 2000 · Mecha, Sci-Fi, Stratégie · Studio Sunrise', en: '2000s Anime · Mecha, Sci-Fi, Strategy · Studio Sunrise' },
    quote: {
      fr: 'Seuls ceux qui sont prêts à recevoir une balle ont le droit d\'appuyer sur la détente.',
      en: 'The only ones who should kill are those who are prepared to be killed.'
    }
  },
  {
    id: 'c_okabe', name: 'Rintaro Okabe', work: 'Steins;Gate', pack: 'anime', aliases: ['okabe', 'kyouma'],
    anilistCharId: 35252, eyePos: '40% 34%', color: '#334155',
    profile: { fr: 'Protagoniste · Savant fou autoproclamé · Porte toujours une blouse blanche', en: 'Protagonist · Self-proclaimed mad scientist · Always wears a lab coat' },
    context: { fr: 'Animé des années 2010 · Sci-Fi, Thriller · Studio White Fox', en: '2010s Anime · Sci-Fi, Thriller · Studio White Fox' },
    quote: {
      fr: 'Nul ne sait ce que réserve l\'avenir. C\'est précisément pour ça que son potentiel est infini.',
      en: 'No one knows what the future holds. That\'s why its potential is infinite.'
    }
  },
  {
    id: 'c_spike', name: 'Spike Spiegel', work: 'Cowboy Bebop', pack: 'anime', aliases: ['spike'],
    anilistCharId: 1, eyePos: '40% 35%', color: '#1e3a8a',
    profile: { fr: 'Protagoniste · Chasseur de primes nonchalant · Ancien membre d\'un syndicat', en: 'Protagonist · Laid-back bounty hunter · Former crime syndicate member' },
    context: { fr: 'Animé des années 1990 · Sci-Fi, Action · Studio Sunrise', en: '1990s Anime · Sci-Fi, Action · Studio Sunrise' },
    quote: {
      fr: 'Ce qui doit arriver arrivera.',
      en: 'Whatever happens, happens.'
    }
  },
  {
    id: 'c_killua', name: 'Killua Zoldyck', work: 'Hunter x Hunter', pack: 'anime', aliases: ['killua', 'kirua'],
    anilistCharId: 27, eyePos: '40% 35%', color: '#1d4ed8',
    profile: { fr: 'Allié · Héritier d\'une famille d\'assassins · Pouvoirs électriques', en: 'Ally · Heir to an assassin family · Lightning abilities' },
    context: { fr: 'Animé des années 2010 · Action, Aventure, Fantasy · Studio Madhouse', en: '2010s Anime · Action, Adventure, Fantasy · Studio Madhouse' },
    quote: {
      fr: 'Quand je dis que ça ne me fait pas mal, ça veut juste dire que je peux le supporter.',
      en: 'When I say it doesn\'t hurt me, that means I can bear it.'
    }
  },
  {
    id: 'c_hisoka', name: 'Hisoka Morow', work: 'Hunter x Hunter', pack: 'anime', aliases: ['hisoka'],
    anilistCharId: 31, eyePos: '40% 35%', color: '#be185d',
    profile: { fr: 'Rival imprévisible · Apparence de magicien · Obsédé par les adversaires prometteurs', en: 'Unpredictable rival · Jester appearance · Obsessed with fighting strong opponents' },
    context: { fr: 'Animé des années 2010 · Action, Aventure, Fantasy · Studio Madhouse', en: '2010s Anime · Action, Adventure, Fantasy · Studio Madhouse' },
    quote: {
      fr: 'Mon pouvoir possède à la fois les propriétés du caoutchouc et de la gomme.',
      en: 'My ability possesses the properties of both rubber and gum.'
    }
  },
  {
    id: 'c_frieren', name: 'Frieren', work: 'Frieren: Beyond Journey\'s End', pack: 'anime', aliases: ['frieren'],
    anilistCharId: 176754, eyePos: '40% 36%', color: '#4338ca',
    profile: { fr: 'Protagoniste · Mage elfe quasi immortelle · Collectionne les sorts inutiles', en: 'Protagonist · Near-immortal elf mage · Collects obscure folk spells' },
    context: { fr: 'Animé des années 2020 · Aventure, Drame, Fantasy · Studio Madhouse', en: '2020s Anime · Adventure, Drama, Fantasy · Studio Madhouse' },
    quote: {
      fr: 'Dix ans de voyage... ce n\'était même pas un centième de ma vie, et pourtant cela m\'a changée pour toujours.',
      en: 'A mere ten years... less than one hundredth of my life, yet it changed everything.'
    }
  },
  {
    id: 'c_jinwoo', name: 'Sung Jinwoo', work: 'Solo Leveling', pack: 'anime', aliases: ['jinwoo', 'sung jinwoo'],
    anilistCharId: 129928, eyePos: '40% 35%', color: '#1e3a8a',
    profile: { fr: 'Protagoniste · Ancien rang le plus faible · Seul capable de monter de niveau', en: 'Protagonist · Formerly the weakest hunter · The only one able to level up' },
    context: { fr: 'Animé des années 2020 · Action, Fantasy · A-1 Pictures', en: '2020s Anime · Action, Fantasy · A-1 Pictures' },
    quote: {
      fr: 'Debout.',
      en: 'Arise.'
    }
  },
  {
    id: 'c_itachi', name: 'Itachi Uchiha', work: 'Naruto', pack: 'anime', aliases: ['itachi'],
    anilistCharId: 14, eyePos: '39% 35%', color: '#991b1b',
    profile: { fr: 'Antagoniste tragique · Prodige déserteur · Maître des illusions oculaires', en: 'Tragic antagonist · Rogue prodigy · Master of ocular illusions' },
    context: { fr: 'Animé des années 2000 · Action, Aventure, Fantasy · Studio Pierrot', en: '2000s Anime · Action, Adventure, Fantasy · Studio Pierrot' },
    quote: {
      fr: 'Les gens vivent en s\'appuyant sur leurs propres certitudes, et ils appellent cela la réalité.',
      en: 'People live their lives bound by what they accept as correct and true. That is how they define reality.'
    }
  },
  {
    id: 'c_pain', name: 'Nagato / Pain', work: 'Naruto', pack: 'anime', aliases: ['pain', 'nagato'],
    anilistCharId: 3180, eyePos: '40% 35%', color: '#7c2d12',
    profile: { fr: 'Antagoniste · Chef d\'une organisation secrète · Veut imposer la paix par la dissuasion', en: 'Antagonist · Secret organization leader · Seeks forced peace through fear' },
    context: { fr: 'Animé des années 2000 · Action, Aventure, Fantasy · Studio Pierrot', en: '2000s Anime · Action, Adventure, Fantasy · Studio Pierrot' },
    quote: {
      fr: 'Ceux qui ne connaissent pas la vraie souffrance ne comprendront jamais la vraie paix.',
      en: 'Those who do not understand true pain can never understand true peace.'
    }
  },
  {
    id: 'c_aizen', name: 'Sosuke Aizen', work: 'Bleach', pack: 'anime', aliases: ['aizen'],
    anilistCharId: 1086, eyePos: '40% 34%', color: '#312e81',
    profile: { fr: 'Antagoniste · Ancien capitaine calme · Manipulation totale des sens', en: 'Antagonist · Calm former captain · Complete sensory manipulation' },
    context: { fr: 'Animé des années 2000 · Action, Surnaturel · Studio Pierrot', en: '2000s Anime · Action, Supernatural · Studio Pierrot' },
    quote: {
      fr: 'Depuis quand crois-tu que je n\'utilise pas mon illusion sur toi ?',
      en: 'Since when were you under the impression that I wasn\'t using my illusion?'
    }
  },
  {
    id: 'c_vegeta', name: 'Vegeta', work: 'Dragon Ball Z', pack: 'anime', aliases: ['vegeta'],
    anilistCharId: 913, eyePos: '40% 35%', color: '#1d4ed8',
    profile: { fr: 'Rival devenu allié · Prince guerrier · Orgueil inébranlable', en: 'Rival turned ally · Warrior prince · Unbreakable pride' },
    context: { fr: 'Animé des années 1980-90 · Action, Aventure · Toei Animation', en: '1980s-90s Anime · Action, Adventure · Toei Animation' },
    quote: {
      fr: 'Tu peux contrôler mon esprit et mon corps, mais il y a une chose que tu ne prendras jamais : ma fierté !',
      en: 'You may have invaded my mind and my body, but there\'s one thing a warrior always keeps: his pride!'
    }
  },
  {
    id: 'c_reigen', name: 'Arataka Reigen', work: 'Mob Psycho 100', pack: 'anime', aliases: ['reigen'],
    anilistCharId: 89332, eyePos: '40% 34%', color: '#0f766e',
    profile: { fr: 'Mentor · Escroc sans pouvoirs mais brillant psychologue · Sel de table', en: 'Mentor · Powerless con artist with surprising wisdom · Table salt' },
    context: { fr: 'Animé des années 2010 · Action, Comédie, Surnaturel · Studio Bones', en: '2010s Anime · Action, Comedy, Supernatural · Studio Bones' },
    quote: {
      fr: 'Si tout le monde n\'est pas spécial, peut-être que tu peux devenir exactement qui tu veux être.',
      en: 'If everyone is not special, maybe you can be what you want to be.'
    }
  },
  {
    id: 'c_johan', name: 'Johan Liebert', work: 'Monster', pack: 'anime', aliases: ['johan'],
    anilistCharId: 719, eyePos: '40% 35%', color: '#3f3f46',
    profile: { fr: 'Antagoniste · Manipulateur angélique · Zéro trace officielle d\'existence', en: 'Antagonist · Angelic manipulator · Leaves zero official trace' },
    context: { fr: 'Animé des années 2000 · Drame, Mystère, Psychologique · Madhouse', en: '2000s Anime · Drama, Mystery, Psychological · Madhouse' },
    quote: {
      fr: 'La seule chose dans laquelle tous les humains sont vraiment égaux, c\'est la mort.',
      en: 'The only thing all humans are truly equal in is death.'
    }
  },
  {
    id: 'c_gintoki', name: 'Gintoki Sakata', work: 'Gintama', pack: 'anime', aliases: ['gintoki', 'gin'],
    anilistCharId: 672, eyePos: '40% 35%', color: '#0284c7',
    profile: { fr: 'Protagoniste · Ancien vétéran paresseux · Sabre en bois et loyer en retard', en: 'Protagonist · Lazy war veteran · Wooden sword and overdue rent' },
    context: { fr: 'Animé des années 2000 · Action, Comédie, Sci-Fi · Studio Sunrise', en: '2000s Anime · Action, Comedy, Sci-Fi · Studio Sunrise' },
    quote: {
      fr: 'Si tu as le temps de fantasmer sur une belle mort, pourquoi ne pas vivre magnifiquement jusqu\'au bout ?',
      en: 'If you have time to fantasize about a beautiful end, why not live beautifully until the end?'
    }
  },
  {
    id: 'c_violet', name: 'Violet Evergarden', work: 'Violet Evergarden', pack: 'anime', aliases: ['violet'],
    anilistCharId: 90169, eyePos: '40% 36%', color: '#0369a1',
    profile: { fr: 'Protagoniste · Ancienne soldate · Rédige les lettres d\'autrui avec des mains mécaniques', en: 'Protagonist · Former soldier · Writes letters for others with prosthetic hands' },
    context: { fr: 'Animé des années 2010 · Drame, Slice of Life · Kyoto Animation', en: '2010s Anime · Drama, Slice of Life · Kyoto Animation' },
    quote: {
      fr: 'Je veux savoir ce que signifie « je t\'aime ».',
      en: 'I want to know what "I love you" means.'
    }
  },
  {
    id: 'c_maomao', name: 'Maomao', work: 'The Apothecary Diaries', pack: 'anime', aliases: ['maomao'],
    anilistCharId: 135379, eyePos: '40% 36%', color: '#047857',
    profile: { fr: 'Protagoniste · Servante curieuse · Passionnée de pharmacopée et toxines', en: 'Protagonist · Sharp-eyed palace servant · Obsessed with poisons and medicine' },
    context: { fr: 'Animé des années 2020 · Drame, Historique, Mystère · Studio OLM', en: '2020s Anime · Drama, Historical, Mystery · Studio OLM' },
    quote: {
      fr: 'Un poison n\'est jamais qu\'un remède dosé avec un peu trop d\'enthousiasme.',
      en: 'Poison and medicine are two sides of the exact same coin.'
    }
  },
  {
    id: 'c_kamina', name: 'Kamina', work: 'Gurren Lagann', pack: 'anime', aliases: ['kamina'],
    anilistCharId: 2075, eyePos: '40% 34%', color: '#c2410c',
    profile: { fr: 'Mentor · Frère aîné flamboyant · Lunettes pointues et optimisme contagieux', en: 'Mentor · Flamboyant big-brother figure · Pointed shades and reckless courage' },
    context: { fr: 'Animé des années 2000 · Action, Aventure, Mecha · Studio Gainax', en: '2000s Anime · Action, Adventure, Mecha · Studio Gainax' },
    quote: {
      fr: 'Ne crois pas en toi. Crois en moi, qui crois en toi !',
      en: 'Don\'t believe in yourself. Believe in the me that believes in you!'
    }
  },
  {
    id: 'c_ginko', name: 'Ginko', work: 'Mushishi', pack: 'anime', aliases: ['ginko'],
    anilistCharId: 425, eyePos: '39% 35%', color: '#14532d',
    profile: { fr: 'Protagoniste · Voyageur calme aux cheveux blancs · Un seul œil visible', en: 'Protagonist · Quiet white-haired traveler · Only one visible eye' },
    context: { fr: 'Animé des années 2000 · Aventure, Mystère, Slice of Life · Studio Artland', en: '2000s Anime · Adventure, Mystery, Slice of Life · Studio Artland' },
    quote: {
      fr: 'Ils ne font pas cela par méchanceté. Ils ne font que vivre, exactement comme nous.',
      en: 'They don\'t do it out of malice. They\'re simply living, just as we are.'
    }
  },
  {
    id: 'c_bocchi', name: 'Hitori Gotoh (Bocchi)', work: 'Bocchi the Rock!', pack: 'anime', aliases: ['bocchi', 'hitori'],
    anilistCharId: 206276, eyePos: '40% 37%', color: '#be185d',
    profile: { fr: 'Protagoniste · Guitariste virtuose · Anxiété sociale extrême', en: 'Protagonist · Virtuoso guitarist · Extreme social anxiety' },
    context: { fr: 'Animé des années 2020 · Comédie, Musique, Slice of Life · CloverWorks', en: '2020s Anime · Comedy, Music, Slice of Life · CloverWorks' },
    quote: {
      fr: 'S\'il vous plaît, ne me regardez pas... je préfère encore jouer dans un carton.',
      en: 'Please don\'t look at me... I\'d much rather perform inside a cardboard box.'
    }
  },
  {
    id: 'c_subaru', name: 'Subaru Natsuki', work: 'Re:ZERO', pack: 'anime', aliases: ['subaru'],
    anilistCharId: 88572, eyePos: '40% 35%', color: '#4c1d95',
    profile: { fr: 'Protagoniste · Sans force physique · Revient dans le temps après chaque mort', en: 'Protagonist · Physically weak · Rewinds time upon every death' },
    context: { fr: 'Animé des années 2010 · Drame, Fantasy, Psychologique · White Fox', en: '2010s Anime · Drama, Fantasy, Psychological · White Fox' },
    quote: {
      fr: 'Je me déteste... mais à partir d\'ici, à partir de zéro, je vais tout recommencer.',
      en: 'I hate myself... but from here, starting from zero, I\'ll try again.'
    }
  },
  {
    id: 'c_jotaro', name: 'Jotaro Kujo', work: 'JoJo\'s Bizarre Adventure', pack: 'anime', aliases: ['jotaro'],
    anilistCharId: 4003, eyePos: '40% 36%', color: '#1e1b4b',
    profile: { fr: 'Protagoniste · Lycéen stoïque · Casquette qui fusionne avec ses cheveux', en: 'Protagonist · Stoic delinquent · Hat that blends into his hair' },
    context: { fr: 'Animé des années 2010 · Action, Aventure, Surnaturel · David Production', en: '2010s Anime · Action, Adventure, Supernatural · David Production' },
    quote: {
      fr: 'Tu as perdu pour une seule raison : tu m\'as vraiment énervé.',
      en: 'There\'s only one reason you lost: you really pissed me off.'
    }
  },

  // ===================== MANGA & MANHWA PACK =====================
  {
    id: 'cm_guts', name: 'Guts', work: 'Berserk', pack: 'manga', aliases: ['guts'],
    anilistCharId: 422, eyePos: '40% 35%', color: '#450a0a',
    profile: { fr: 'Protagoniste · Guerrier solitaire balafré · Porte une lame démesurée', en: 'Protagonist · Scarred lone swordsman · Wields an impossibly heavy blade' },
    context: { fr: 'Manga japonais (1989) · Dark Fantasy, Horreur · Kentaro Miura', en: 'Japanese Manga (1989) · Dark Fantasy, Horror · Kentaro Miura' },
    quote: {
      fr: 'Si tu es toujours inquiet de ce que tu risques d\'écraser sous tes pas, tu ne pourras plus jamais avancer.',
      en: 'If you\'re always worried about crushing the ants beneath you, you won\'t be able to walk.'
    }
  },
  {
    id: 'cm_griffith', name: 'Griffith', work: 'Berserk', pack: 'manga', aliases: ['griffith'],
    anilistCharId: 424, eyePos: '40% 35%', color: '#312e81',
    profile: { fr: 'Antagoniste · Leader charismatique aux cheveux blancs · Ambition absolue', en: 'Antagonist · Charismatic silver-haired commander · Limitless ambition' },
    context: { fr: 'Manga japonais (1989) · Dark Fantasy, Horreur · Kentaro Miura', en: 'Japanese Manga (1989) · Dark Fantasy, Horror · Kentaro Miura' },
    quote: {
      fr: 'Un rêve... on le poursuit pour soi-même, jamais pour les autres.',
      en: 'A dream is something you do for yourself, not for others.'
    }
  },
  {
    id: 'cm_musashi', name: 'Miyamoto Musashi', work: 'Vagabond', pack: 'manga', aliases: ['musashi', 'takezo'],
    anilistCharId: 221, eyePos: '40% 35%', color: '#78350f',
    profile: { fr: 'Protagoniste · Jeune bête sauvage devenue philosophe du sabre', en: 'Protagonist · Wild youth maturing into a philosophical swordsman' },
    context: { fr: 'Manga japonais (1998) · Action, Drame, Historique · Takehiko Inoue', en: 'Japanese Manga (1998) · Action, Drama, Historical · Takehiko Inoue' },
    quote: {
      fr: 'Préoccupé par une seule feuille, tu ne vois plus l\'arbre. Préoccupé par un seul arbre, tu manques toute la forêt.',
      en: 'Preoccupied with a single leaf, you won\'t see the tree. Preoccupied with a single tree, you\'ll miss the entire forest.'
    }
  },
  {
    id: 'cm_dokja', name: 'Kim Dokja', work: 'Omniscient Reader\'s Viewpoint', pack: 'manga', aliases: ['dokja', 'kim dokja'],
    anilistCharId: 171186, eyePos: '40% 35%', color: '#1e293b',
    profile: { fr: 'Protagoniste · Employé ordinaire stratège · Connaît la fin de l\'histoire à l\'avance', en: 'Protagonist · Ordinary office worker tactician · Knows the ending in advance' },
    context: { fr: 'Manhwa coréen (2020) · Action, Aventure, Fantasy', en: 'Korean Manhwa (2020) · Action, Adventure, Fantasy' },
    quote: {
      fr: 'Il existe trois façons de survivre dans un monde en ruines... et j\'en suis le seul lecteur.',
      en: 'There are three ways to survive in a ruined world... and I am the only reader who finished it.'
    }
  },
  {
    id: 'cm_bam', name: 'Twenty-Fifth Bam', work: 'Tower of God', pack: 'manga', aliases: ['bam', 'viole'],
    anilistCharId: 65063, eyePos: '40% 35%', color: '#1e3a5f',
    profile: { fr: 'Protagoniste · Entré sans invitation · Copie instinctivement les techniques', en: 'Protagonist · Entered uninvited · Instinctively copies techniques' },
    context: { fr: 'Manhwa coréen (2010) · Action, Aventure, Fantasy · SIU', en: 'Korean Manhwa (2010) · Action, Adventure, Fantasy · SIU' },
    quote: {
      fr: 'Je n\'ai pas besoin de richesse ni de pouvoir au sommet... je voulais juste ne plus être seul.',
      en: 'I don\'t need power or riches at the top... I just didn\'t want to be alone anymore.'
    }
  },
  {
    id: 'cm_khun', name: 'Khun Aguero Agnes', work: 'Tower of God', pack: 'manga', aliases: ['khun', 'aguero'],
    anilistCharId: 65065, eyePos: '40% 35%', color: '#0284c7',
    profile: { fr: 'Allié · Stratège méfiant d\'une grande famille · Cheveux bleu clair', en: 'Ally · Calculating strategist from a noble family · Light blue hair' },
    context: { fr: 'Manhwa coréen (2010) · Action, Aventure, Fantasy · SIU', en: 'Korean Manhwa (2010) · Action, Adventure, Fantasy · SIU' },
    quote: {
      fr: 'On ne survit pas en faisant confiance aux gens. On survit en comprenant ce qu\'ils veulent.',
      en: 'You don\'t survive by trusting people. You survive by knowing what they want.'
    }
  },
  {
    id: 'cm_punpun', name: 'Punpun Onodera', work: 'Goodnight Punpun', pack: 'manga', aliases: ['punpun'],
    anilistCharId: 13264, eyePos: '40% 36%', color: '#334155',
    profile: { fr: 'Protagoniste · Introverti brisé · Représenté sous forme abstraite à l\'image', en: 'Protagonist · Troubled introvert · Depicted visually in abstract form' },
    context: { fr: 'Manga japonais (2007) · Drame, Psychologique · Inio Asano', en: 'Japanese Manga (2007) · Drama, Psychological · Inio Asano' },
    quote: {
      fr: 'J\'espère juste que tu ne m\'oublieras jamais, même quand tout aura disparu.',
      en: 'I just hope you never forget me, even after everything else fades away.'
    }
  },
  {
    id: 'cm_makima', name: 'Makima', work: 'Chainsaw Man', pack: 'manga', aliases: ['makima'],
    anilistCharId: 137080, eyePos: '40% 35%', color: '#991b1b',
    profile: { fr: 'Antagoniste · Supérieure hiérarchique calme · Regard concentrique hypnotique', en: 'Antagonist · Calm bureau superior · Unnerving ringed eyes' },
    context: { fr: 'Manga japonais (2018) · Action, Dark Fantasy, Horreur · Tatsuki Fujimoto', en: 'Japanese Manga (2018) · Action, Dark Fantasy, Horror · Tatsuki Fujimoto' },
    quote: {
      fr: 'Un mal nécessaire n\'est qu\'une excuse inventée par l\'État pour justifier ses chaînes.',
      en: 'A necessary evil is just an excuse the state invents to justify its leashes.'
    }
  },
  {
    id: 'cm_denji', name: 'Denji', work: 'Chainsaw Man', pack: 'manga', aliases: ['denji'],
    anilistCharId: 130102, eyePos: '40% 35%', color: '#dc2626',
    profile: { fr: 'Protagoniste · Ado sans éducation · Se bat pour des plaisirs tout simples', en: 'Protagonist · Uneducated teen · Fights for simple everyday comforts' },
    context: { fr: 'Manga japonais (2018) · Action, Dark Fantasy, Horreur · Tatsuki Fujimoto', en: 'Japanese Manga (2018) · Action, Dark Fantasy, Horror · Tatsuki Fujimoto' },
    quote: {
      fr: 'Tout le monde veut le cœur du monstre, personne ne s\'intéresse jamais au garçon.',
      en: 'Everyone\'s after the monster\'s heart, never mine.'
    }
  },
  {
    id: 'cm_kaneki', name: 'Ken Kaneki', work: 'Tokyo Ghoul', pack: 'manga', aliases: ['kaneki'],
    anilistCharId: 87275, eyePos: '40% 35%', color: '#881337',
    profile: { fr: 'Protagoniste · Passionné de littérature · Identité fracturée après un accident', en: 'Protagonist · Bookish student · Fractured identity after a fateful night' },
    context: { fr: 'Manga japonais (2011) · Action, Dark Fantasy, Horreur · Sui Ishida', en: 'Japanese Manga (2011) · Action, Dark Fantasy, Horror · Sui Ishida' },
    quote: {
      fr: 'Ce n\'est pas moi qui ai tort, c\'est ce monde tout entier.',
      en: 'I\'m not the one who\'s wrong. What\'s wrong is this entire world.'
    }
  },
  {
    id: 'cm_sakuragi', name: 'Hanamichi Sakuragi', work: 'Slam Dunk', pack: 'manga', aliases: ['sakuragi'],
    anilistCharId: 583, eyePos: '40% 35%', color: '#dc2626',
    profile: { fr: 'Protagoniste · Délinquant aux cheveux rouges · Se proclame génie du rebond', en: 'Protagonist · Red-haired delinquent · Self-proclaimed rebound genius' },
    context: { fr: 'Manga japonais (1990) · Comédie, Drame, Sport · Takehiko Inoue', en: 'Japanese Manga (1990) · Comedy, Drama, Sports · Takehiko Inoue' },
    quote: {
      fr: 'Votre heure de gloire, c\'était à l\'époque nationale ? La mienne, c\'est maintenant !',
      en: 'When was your greatest moment? For me... it\'s right now!'
    }
  },
  {
    id: 'cm_ouki', name: 'Ou Ki', work: 'Kingdom', pack: 'manga', aliases: ['ouki'],
    anilistCharId: 12182, eyePos: '40% 34%', color: '#991b1b',
    profile: { fr: 'Mentor légendaire · Général massif au rire singulier · Manie une grande guandao', en: 'Legendary mentor · Towering general with an iconic laugh · Wields a heavy glaive' },
    context: { fr: 'Manga japonais (2006) · Action, Drame, Historique · Yasuhisa Hara', en: 'Japanese Manga (2006) · Action, Drama, Historical · Yasuhisa Hara' },
    quote: {
      fr: 'Regarde bien cette vue depuis les épaules d\'un grand général sous les cieux.',
      en: 'Take a good look at the view from the shoulders of a Great General under the Heavens.'
    }
  },
  {
    id: 'cm_killy', name: 'Killy', work: 'BLAME!', pack: 'manga', aliases: ['killy'],
    anilistCharId: 5289, eyePos: '40% 35%', color: '#111827',
    profile: { fr: 'Protagoniste · Voyageur quasi muet · Cherche des gènes intacts dans une mégastructure', en: 'Protagonist · Nearly silent wanderer · Searches a megastructure for intact genes' },
    context: { fr: 'Manga japonais (1997) · Sci-Fi, Mystère, Cyberpunk · Tsutomu Nihei', en: 'Japanese Manga (1997) · Sci-Fi, Mystery, Cyberpunk · Tsutomu Nihei' },
    quote: {
      fr: 'Des humains porteurs du gène terminal... sais-tu où je peux en trouver ?',
      en: 'Humans with the Net Terminal Gene... do you know where I can find any?'
    }
  },
  {
    id: 'cm_phos', name: 'Phosphophyllite', work: 'Land of the Lustrous', pack: 'manga', aliases: ['phos', 'phosphophyllite'],
    anilistCharId: 120780, eyePos: '40% 36%', color: '#0d9488',
    profile: { fr: 'Protagoniste · Être minéral fragile · Transformation physique et mentale vertigineuse', en: 'Protagonist · Fragile crystalline being · Undergoes a devastating transformation' },
    context: { fr: 'Manga japonais (2012) · Action, Drame, Fantasy · Haruko Ichikawa', en: 'Japanese Manga (2012) · Action, Drama, Fantasy · Haruko Ichikawa' },
    quote: {
      fr: 'Aie une agréable dizaine de milliers d\'années.',
      en: 'Have a pleasant ten thousand years.'
    }
  },
  {
    id: 'cm_lloyd', name: 'Lloyd Frontera', work: 'The Greatest Estate Developer', pack: 'manga', aliases: ['lloyd'],
    anilistCharId: 280643, eyePos: '40% 35%', color: '#b45309',
    profile: { fr: 'Protagoniste · Ingénieur réincarné · Grimaces diaboliques et amour du profit', en: 'Protagonist · Reincarnated civil engineer · Demonic grins and love for money' },
    context: { fr: 'Manhwa coréen (2021) · Comédie, Aventure, Fantasy', en: 'Korean Manhwa (2021) · Comedy, Adventure, Fantasy' },
    quote: {
      fr: 'L\'eau c\'est bon. Je suis de l\'eau. Donc je suis quelqu\'un de bien !',
      en: 'Water is good. I am water. Therefore, I am good!'
    }
  },
  {
    id: 'cm_sakamoto', name: 'Taro Sakamoto', work: 'Sakamoto Days', pack: 'manga', aliases: ['sakamoto'],
    anilistCharId: 204687, eyePos: '40% 35%', color: '#059669',
    profile: { fr: 'Protagoniste · Ex-tueur légendaire rangé · Lunettes rondes et moustache', en: 'Protagonist · Retired legendary hitman · Round glasses and quiet mustache' },
    context: { fr: 'Manga japonais (2020) · Action, Comédie · Yuto Suzuki', en: 'Japanese Manga (2020) · Action, Comedy · Yuto Suzuki' },
    quote: {
      fr: 'Règle numéro un de la famille : interdiction formelle de tuer qui que ce soit.',
      en: 'Family Rule #1: absolutely no killing anyone.'
    }
  },

  // ===================== MOVIES & TV SERIES PACK =====================
  {
    id: 'cs_walter', name: 'Walter White', work: 'Breaking Bad', pack: 'screen', aliases: ['walter', 'heisenberg'],
    eyePos: '40% 35%', color: '#065f46',
    profile: { fr: 'Protagoniste anti-héros · Scientifique sous-estimé · Double vie criminelle', en: 'Anti-hero protagonist · Overqualified scientist · Secret criminal empire' },
    context: { fr: 'Série des années 2000 · Crime, Drame, Thriller · Chaîne AMC', en: '2000s TV Series · Crime, Drama, Thriller · AMC' },
    quote: {
      fr: 'Je ne suis pas en danger. Je suis le danger. C\'est moi qui frappe à la porte.',
      en: 'I am not in danger. I am the danger. I am the one who knocks.'
    }
  },
  {
    id: 'cs_joker', name: 'The Joker', work: 'The Dark Knight', pack: 'screen', aliases: ['joker'],
    eyePos: '40% 35%', color: '#581c87',
    profile: { fr: 'Antagoniste · Anarchiste imprévisible · Refuse l\'argent, ne veut que le chaos', en: 'Antagonist · Unpredictable anarchist · Burns money just to prove a point' },
    context: { fr: 'Film des années 2000 · Action, Crime, Drame · Christopher Nolan', en: '2000s Movie · Action, Crime, Drama · Christopher Nolan' },
    quote: {
      fr: 'La folie, comme tu le sais, c\'est comme la gravité : il suffit juste d\'une petite poussée.',
      en: 'Madness, as you know, is like gravity. All it takes is a little push.'
    }
  },
  {
    id: 'cs_tyrion', name: 'Tyrion Lannister', work: 'Game of Thrones', pack: 'screen', aliases: ['tyrion'],
    eyePos: '40% 35%', color: '#7c2d12',
    profile: { fr: 'Allié · Stratège politique redoutable · Esprit acéré et passion pour les livres', en: 'Ally · Sharp political strategist · Quick wit and love for books and wine' },
    context: { fr: 'Série des années 2010 · Fantasy, Drame · Chaîne HBO', en: '2010s TV Series · Fantasy, Drama · HBO' },
    quote: {
      fr: 'N\'oublie jamais qui tu es, le reste du monde ne l\'oubliera pas. Fais-en une armure.',
      en: 'Never forget what you are, for surely the world will not. Make it your strength.'
    }
  },
  {
    id: 'cs_rust', name: 'Rust Cohle', work: 'True Detective', pack: 'screen', aliases: ['rust', 'cohle'],
    eyePos: '40% 35%', color: '#3f3f46',
    profile: { fr: 'Protagoniste · Enquêteur pessimiste et philosophique · Obsédé par une affaire classée', en: 'Protagonist · Philosophical, pessimistic detective · Haunted by an unsolved case' },
    context: { fr: 'Série des années 2010 · Crime, Mystère · Chaîne HBO', en: '2010s TV Series · Crime, Mystery · HBO' },
    quote: {
      fr: 'Le temps est un cercle plat. Tout ce que nous avons fait ou ferons, nous le referons encore et encore.',
      en: 'Time is a flat circle. Everything we\'ve ever done or will do, we\'re gonna do over and over again.'
    }
  },
  {
    id: 'cs_elliot', name: 'Elliot Alderson', work: 'Mr. Robot', pack: 'screen', aliases: ['elliot'],
    eyePos: '40% 35%', color: '#111827',
    profile: { fr: 'Protagoniste · Ingénieur cybersécurité solitaire · Parle directement au spectateur', en: 'Protagonist · Isolated cybersecurity engineer · Talks directly to the viewer' },
    context: { fr: 'Série des années 2010 · Crime, Drame, Thriller · USA Network', en: '2010s TV Series · Crime, Drama, Thriller · USA Network' },
    quote: {
      fr: 'Le contrôle est parfois une illusion. Mais parfois, on a besoin d\'illusions pour tenir debout.',
      en: 'Control can sometimes be an illusion. But sometimes you need illusion to gain control.'
    }
  },
  {
    id: 'cs_saul', name: 'Saul Goodman', work: 'Better Call Saul', pack: 'screen', aliases: ['saul', 'jimmy mcgill'],
    eyePos: '40% 35%', color: '#b45309',
    profile: { fr: 'Protagoniste · Avocat débrouillard au bagout imparable · Costumes voyants', en: 'Protagonist · Silver-tongued lawyer · Flashy suits and clever schemes' },
    context: { fr: 'Série des années 2010 · Crime, Drame · Chaîne AMC', en: '2010s TV Series · Crime, Drama · AMC' },
    quote: {
      fr: 'Tu n\'as pas besoin d\'un avocat pénaliste, tu as besoin d\'un avocat... criminel.',
      en: 'You don\'t want a criminal lawyer... you want a criminal lawyer.'
    }
  },
  {
    id: 'cs_jinx', name: 'Jinx', work: 'Arcane', pack: 'screen', aliases: ['jinx', 'powder'],
    eyePos: '40% 35%', color: '#1d4ed8',
    profile: { fr: 'Antagoniste tragique · Inventrice instable · Tresses bleues et explosifs bricolés', en: 'Tragic antagonist · Unstable inventor · Blue braids and chaotic gadgets' },
    context: { fr: 'Série d\'animation des années 2020 · Action, Drame, Sci-Fi · Fortiche / Netflix', en: '2020s Animated Series · Action, Drama, Sci-Fi · Fortiche / Netflix' },
    quote: {
      fr: 'Je pensais que tu pourrais m\'aimer comme avant... même si je suis différente.',
      en: 'I thought maybe you could love me like you used to... even though I\'m different.'
    }
  },
  {
    id: 'cs_shelby', name: 'Thomas Shelby', work: 'Peaky Blinders', pack: 'screen', aliases: ['thomas', 'tommy shelby'],
    eyePos: '40% 35%', color: '#27272a',
    profile: { fr: 'Protagoniste · Chef de gang glacial · Vétéran marqué par les tunnels', en: 'Protagonist · Cold-blooded gang boss · Haunted WWI tunnel veteran' },
    context: { fr: 'Série des années 2010 · Crime, Drame, Historique · BBC', en: '2010s TV Series · Crime, Drama, Historical · BBC' },
    quote: {
      fr: 'Je n\'ai aucune limite. Je suis déjà mort, donc tout le reste n\'est que du bonus.',
      en: 'I have no limitations. I\'m already dead, so everything else is extra.'
    }
  },
  {
    id: 'cs_morpheus', name: 'Morpheus', work: 'The Matrix', pack: 'screen', aliases: ['morpheus'],
    eyePos: '40% 35%', color: '#14532d',
    profile: { fr: 'Mentor · Capitaine rebelle · Propose un choix irréversible dès la première rencontre', en: 'Mentor · Rebel captain · Offers an irreversible binary choice' },
    context: { fr: 'Film des années 1990 · Action, Sci-Fi · Wachowskis', en: '1990s Movie · Action, Sci-Fi · Wachowskis' },
    quote: {
      fr: 'Il y a une différence entre connaître le chemin et arpenter le chemin.',
      en: 'There is a difference between knowing the path and walking the path.'
    }
  },
  {
    id: 'cs_fletcher', name: 'Terence Fletcher', work: 'Whiplash', pack: 'screen', aliases: ['fletcher'],
    eyePos: '40% 35%', color: '#78350f',
    profile: { fr: 'Antagoniste · Mentor tyrannique · Obsédé par la perfection rythmique absolue', en: 'Antagonist · Tyrannical instructor · Obsessed with pushing talent past its breaking point' },
    context: { fr: 'Film des années 2010 · Drame, Musique, Psychologique · Damien Chazelle', en: '2010s Movie · Drama, Music, Psychological · Damien Chazelle' },
    quote: {
      fr: 'Il n\'y a pas de mots plus nocifs dans notre langue que « bon travail ».',
      en: 'There are no two words in the English language more harmful than "good job".'
    }
  },
  {
    id: 'cs_cooper', name: 'Joseph Cooper', work: 'Interstellar', pack: 'screen', aliases: ['cooper'],
    eyePos: '40% 35%', color: '#1e3a8a',
    profile: { fr: 'Protagoniste · Ancien pilote devenu fermier · Promet de revenir malgré les années', en: 'Protagonist · Former pilot turned farmer · Promises to return across light-years' },
    context: { fr: 'Film des années 2010 · Aventure, Drame, Sci-Fi · Christopher Nolan', en: '2010s Movie · Adventure, Drama, Sci-Fi · Christopher Nolan' },
    quote: {
      fr: 'Nous regardions le ciel en nous demandant quelle était notre place parmi les étoiles. Aujourd\'hui nous baissons les yeux vers la poussière.',
      en: 'We used to look up at the sky and wonder at our place in the stars. Now we just look down and worry about our place in the dirt.'
    }
  },
  {
    id: 'cs_paul', name: 'Paul Atreides', work: 'Dune: Part Two', pack: 'screen', aliases: ['paul', 'muad dib'],
    eyePos: '40% 35%', color: '#92400e',
    profile: { fr: 'Protagoniste · Héritier déchu · Visions prophétiques d\'un futur qu\'il redoute', en: 'Protagonist · Fallen noble heir · Haunted by visions of a terrifying future' },
    context: { fr: 'Film des années 2020 · Action, Aventure, Sci-Fi · Denis Villeneuve', en: '2020s Movie · Action, Adventure, Sci-Fi · Denis Villeneuve' },
    quote: {
      fr: 'La peur tue l\'esprit. Je laisserai la peur passer sur moi et à travers moi.',
      en: 'Fear is the mind-killer. I will permit it to pass over me and through me.'
    }
  },
  {
    id: 'cs_durden', name: 'Tyler Durden', work: 'Fight Club', pack: 'screen', aliases: ['tyler', 'durden'],
    eyePos: '40% 35%', color: '#881337',
    profile: { fr: 'Antagoniste / Alter ego · Charismatique et nihiliste · Vend du savon de luxe', en: 'Antagonist / Alter ego · Charismatic nihilist · Makes luxury soap' },
    context: { fr: 'Film des années 1990 · Drame, Psychologique, Thriller · David Fincher', en: '1990s Movie · Drama, Psychological, Thriller · David Fincher' },
    quote: {
      fr: 'Les choses qu\'on possède finissent toujours par nous posséder.',
      en: 'The things you own end up owning you.'
    }
  },
  {
    id: 'cs_legaso', name: 'Valery Legasov', work: 'Chernobyl', pack: 'screen', aliases: ['legasov'],
    eyePos: '40% 35%', color: '#3f3f46',
    profile: { fr: 'Protagoniste · Physicien chimiste · Enregistre la vérité sur cassettes audio', en: 'Protagonist · Nuclear scientist · Records the truth on hidden audio tapes' },
    context: { fr: 'Mini-série de 2019 · Drame, Historique · Chaîne HBO', en: '2019 Miniseries · Drama, Historical · HBO' },
    quote: {
      fr: 'Chaque mensonge que nous racontons crée une dette envers la vérité. Tôt ou tard, cette dette doit être payée.',
      en: 'Every lie we tell incurs a debt to the truth. Sooner or later, that debt is paid.'
    }
  },
  {
    id: 'cs_luthen', name: 'Luthen Rael', work: 'Andor', pack: 'screen', aliases: ['luthen'],
    eyePos: '40% 35%', color: '#334155',
    profile: { fr: 'Allié ambigu · Antiquaire de façade · Architecte discret d\'un soulèvement', en: 'Ambiguous ally · Antique dealer cover · Secret architect of a rebellion' },
    context: { fr: 'Série des années 2020 · Action, Drame, Sci-Fi · Disney+', en: '2020s TV Series · Action, Drama, Sci-Fi · Disney+' },
    quote: {
      fr: 'Je brûle ma propre vie pour faire naître un lever de soleil que je sais ne jamais voir.',
      en: 'I burn my life to make a sunrise that I know I\'ll never see.'
    }
  }
];

// Portrait Cache (hydrated in 1 batched AniList GraphQL call!)
const charPortraitCache = new Map();
const CHAR_STORAGE_KEY = 'kuvio_char_portraits_v2';

try {
  const saved = JSON.parse(sessionStorage.getItem(CHAR_STORAGE_KEY) || '{}');
  Object.entries(saved).forEach(([k, v]) => {
    if (typeof v === 'string' && v) charPortraitCache.set(k, v);
  });
} catch {}

export function getCharPortrait(ch) {
  return ch.imageUrl || charPortraitCache.get(ch.id) || '';
}

export async function hydrateCharacterPortraits(onUpdate) {
  const missing = CHARACTERS_CATALOG.filter((c) => c.anilistCharId && !charPortraitCache.has(c.id));
  if (!missing.length) return;

  const tasks = [];
  for (let i = 0; i < missing.length; i += 45) {
    const chunk = missing.slice(i, i + 45);
    const ids = chunk.map((c) => c.anilistCharId);
    const query = `query ($ids: [Int]) { Page(perPage: 50) { characters(id_in: $ids) { id image { large medium } } } }`;
    tasks.push(
      fetch('https://graphql.anilist.co', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ query, variables: { ids } })
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((json) => {
          const nodes = json?.data?.Page?.characters || [];
          const byId = new Map(nodes.map((n) => [n.id, n.image?.large || n.image?.medium || '']));
          chunk.forEach((c) => {
            const url = byId.get(c.anilistCharId);
            if (url) charPortraitCache.set(c.id, url);
          });
        })
        .catch(() => {})
    );
  }

  await Promise.allSettled(tasks);
  try {
    const obj = {};
    charPortraitCache.forEach((v, k) => {
      obj[k] = v;
    });
    sessionStorage.setItem(CHAR_STORAGE_KEY, JSON.stringify(obj));
  } catch {}
  if (typeof onUpdate === 'function') onUpdate();
}

export function getQuoteCharactersByPack(pack) {
  return CHARACTERS_CATALOG.filter((c) => c.pack === pack);
}

export function getEyeZoomCharactersByPack(pack) {
  return CHARACTERS_CATALOG.filter((c) => c.pack === pack && Boolean(c.anilistCharId));
}
