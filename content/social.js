// The workshop's social networks (« Réseaux » of its space, booking/atelier.js): the slots of the
// day (from Metricool's best times for Solar Car 37: 10 h, 12 h, 18 h on Instagram and TikTok,
// read on 23 November 2026), the bank of ideas with their hook, script, shots and caption, the
// formats that work, and what to film for each service of the day. Plain data: the space shows it,
// the workshop copies, films, and schedules in Metricool.

/** the three videos of the day, at the hours the audience is there; the stories around */
export const SLOTS = [
  { time: '10:00', label: '10 h', role: 'La transformation', hint: 'avant / après, la voiture du jour' },
  { time: '12:00', label: '12 h', role: 'Le conseil ou le jeu', hint: 'éducatif, quiz, question / réponse' },
  { time: '18:00', label: '18 h', role: 'L’atelier', hint: 'coulisses, satisfaisant, offre' },
];
export const PER_DAY = 3;

export const FORMATS = { reel: 'Réel', story: 'Story', post: 'Publication', carrousel: 'Carrousel' };
export const STATUSES = [
  ['idee', 'Idée'],
  ['tourner', 'À tourner'],
  ['tourne', 'Tourné'],
  ['monte', 'Monté'],
  ['programme', 'Programmé'],
  ['publie', 'Publié'],
];
export const CATEGORIES = {
  transfo: 'Transformations',
  satisf: 'Satisfaisant',
  conseil: 'Conseils',
  jeu: 'Jeux & questions',
  coulisses: 'Coulisses',
  offre: 'Offres',
};

const TAGS = '#solarcar37 #tours #vouvray #touraine';
const CTA = '📲 Réserve ton créneau, lien en bio. Vouvray (37)';

/**
 * The bank of ideas: { id, cat, format, service, title, hook (the first 2 seconds, on screen),
 * beats (the script, shot by shot), shots (to film at the workshop), caption, tags }.
 * Written for a 3-a-day rush: one per slot, never twice the same in a week.
 */
export const IDEAS = [
  // ---------------------------------------------------------------- transformations (10 h)
  { id: 't-avant-apres-split', cat: 'transfo', format: 'reel', service: 'vitres', title: 'Avant / après en écran partagé', hook: 'Même voiture. 2 heures d’écart.', beats: ['Plan fixe 3/4 arrière, vitres d’origine (2 s)', 'Transition au geste (main qui passe devant l’objectif)', 'Même plan, vitres teintées, reflet sur la lunette (3 s)', 'Gros plan intérieur : la lumière filtrée sur les sièges'], shots: ['Trépied au même endroit avant et après', 'Plan 3/4 arrière à hauteur de phare', 'Intérieur côté passager'], caption: 'Même voiture, deux heures d’écart. Lunette et vitres arrière teintées à l’atelier 👀', tags: '#vitresteintees #avantapres' },
  { id: 't-reflet-lunette', cat: 'transfo', format: 'reel', service: 'vitres', title: 'Le reflet sur la lunette', hook: 'Regarde le reflet sur la lunette 👀', beats: ['Travelling lent le long de la voiture', 'Arrêt sur la lunette : le ciel se reflète', 'Plan intérieur : on ne voit plus dedans', 'Logo / CTA'], shots: ['Travelling à la main (marche lente)', 'Lunette avec le ciel dedans (en extérieur)'], caption: 'Le détail qui change tout : le reflet sur la lunette. Teinte posée à l’atelier.', tags: '#vitresteintees' },
  { id: 't-phares-5050', cat: 'transfo', format: 'reel', service: 'phares', title: 'Phare jauni : moitié / moitié', hook: 'À gauche 2026. À droite… 2012.', beats: ['Gros plan du phare masqué à moitié', 'Ponçage accéléré côté droit', 'Polish, retrait du scotch : le 50/50 apparaît', 'Les deux phares finis, allumés'], shots: ['Scotch au milieu du phare', 'Ponçage en accéléré (x4)', 'Phares allumés à la tombée de la nuit'], caption: 'Des phares jaunis, c’est moins de lumière la nuit. Rénovation à l’atelier : ponçage, polissage, protection.', tags: '#renovationphares #avantapres' },
  { id: 't-feux-nuit', cat: 'transfo', format: 'reel', service: 'feux', title: 'Les feux fumés, de nuit', hook: 'Attends qu’il fasse nuit…', beats: ['Feux arrière d’origine éteints, en journée', 'Pose du film fumé (accéléré)', 'Coupure noir : la voiture de nuit, feux allumés', 'Plan lent sur la signature lumineuse'], shots: ['Feux en journée', 'Pose à la raclette', 'Même plan de nuit, feux allumés'], caption: 'Les feux fumés, c’est de nuit qu’on comprend. Film découpé à la forme de chaque optique.', tags: '#feuxteintes #feuxfumes' },
  { id: 't-dechromage', cat: 'transfo', format: 'reel', service: 'covering', title: 'Le chrome disparaît', hook: 'Le chrome, c’est fini.', beats: ['Gros plan baguette chromée', 'Pose du vinyle noir (accéléré)', 'Plan large : la voiture passe en « shadow line »', 'Avec les vitres teintées : le combo'], shots: ['Baguettes chromées en gros plan', 'Pose du vinyle', 'Plan large final'], caption: 'Déchromage : les baguettes passent en noir, la voiture prend un look beaucoup plus sobre.', tags: '#dechromage #shadowline' },
  { id: 't-detailing-mousse', cat: 'transfo', format: 'reel', service: 'detailing', title: 'Avant / après detailing', hook: 'Elle est arrivée comme ça…', beats: ['La voiture sale à l’arrivée', 'Mousse, rinçage (ralenti)', 'Polissage d’une portière à moitié', 'Les gouttes qui perlent sur la céramique'], shots: ['Arrivée de la voiture', 'Mousse au ralenti', 'Gouttes sur la carrosserie'], caption: 'Elle est arrivée comme ça. Elle est repartie comme ça. Detailing complet à l’atelier.', tags: '#detailing #polissage' },
  { id: 't-voiture-semaine', cat: 'transfo', format: 'reel', service: 'vitres', title: 'La voiture de la semaine', hook: 'Voiture de la semaine à l’atelier 🔥', beats: ['Plan d’arrivée de la voiture', '3 plans rapides de la prestation', 'Plan héros final (low angle)', 'Clé rendue au client'], shots: ['Plan bas, voiture qui s’avance', 'Plan héros au sol'], caption: 'La voiture de la semaine à l’atelier. Vous voulez être la prochaine ? Lien en bio.', tags: '#vitresteintees #carspotting' },
  { id: 't-ciel-etoile', cat: 'transfo', format: 'reel', service: 'ciel', title: 'Ciel étoilé : allumage', hook: 'On éteint la lumière ?', beats: ['Habitacle en journée, plafond nu', 'Pose des fibres (accéléré)', 'Noir complet', 'Allumage du ciel étoilé'], shots: ['Plafond avant', 'Fibres en gros plan', 'Habitacle dans le noir, ciel allumé'], caption: 'Un ciel étoilé dans la voiture, posé fibre par fibre à l’atelier ✨', tags: '#cieletoile #starlight' },

  // ---------------------------------------------------------------- satisfying (18 h)
  { id: 's-raclette', cat: 'satisf', format: 'reel', service: 'vitres', title: 'La raclette (ASMR)', hook: '🔊 Mets le son.', beats: ['Gros plan raclette sur le film mouillé', 'Le film se plaque, plus aucune bulle', 'Découpe au cutter, plan macro', 'Vitre finie'], shots: ['Macro sur la raclette, son de la pose', 'Découpe au ras du joint'], caption: 'Le bruit le plus satisfaisant de l’atelier 🔊', tags: '#asmr #satisfying #vitresteintees' },
  { id: 's-decoupe', cat: 'satisf', format: 'reel', service: 'vitres', title: 'Découpe parfaite', hook: 'Au millimètre près.', beats: ['Film posé à plat sur la vitre extérieure', 'Découpe en un seul geste', 'Thermoformage au décapeur', 'Le film épouse la courbe'], shots: ['Découpe en continu', 'Décapeur sur la lunette'], caption: 'Chaque film est découpé à la forme exacte de la vitre, sur votre voiture.', tags: '#satisfying #vitresteintees' },
  { id: 's-poncage', cat: 'satisf', format: 'reel', service: 'phares', title: 'Le jaune qui part', hook: 'Le jaune qui part en direct.', beats: ['Ponçage à l’eau, le jus jaune qui coule', 'Polish à la machine', 'Essuyage : transparent'], shots: ['Macro sur le ponçage', 'Essuyage final'], caption: 'Ce jus jaune, c’est l’oxydation de vos phares. Elle s’en va, la lumière revient.', tags: '#satisfying #renovationphares' },
  { id: 's-gouttes', cat: 'satisf', format: 'reel', service: 'detailing', title: 'Les gouttes qui perlent', hook: 'Regarde les gouttes 💧', beats: ['Arrosage léger', 'Ralenti sur les gouttes qui roulent', 'Souffle : la carrosserie sèche toute seule'], shots: ['Ralenti 120 im/s sur le capot'], caption: 'Une protection céramique, c’est ça : l’eau ne tient plus.', tags: '#ceramique #detailing #satisfying' },
  { id: 's-pov-atelier', cat: 'coulisses', format: 'reel', service: '', title: 'POV : tu passes la journée à l’atelier', hook: 'POV : tu passes une journée à l’atelier', beats: ['8 h : ouverture du rideau', 'Les voitures de la journée (plans rapides)', 'Pause midi', '18 h : la dernière clé rendue'], shots: ['Rideau qui s’ouvre', '1 plan par voiture', 'Clé dans la main du client'], caption: 'Une journée à l’atelier de Vouvray, en 30 secondes.', tags: '#dayinthelife #atelier' },
  { id: 's-cles', cat: 'coulisses', format: 'reel', service: '', title: 'La réaction du client', hook: 'Sa réaction quand il récupère sa voiture…', beats: ['Le client arrive', 'Il découvre la voiture (garder le son)', 'Sa phrase', 'Poignée de main'], shots: ['Demander l’accord avant de filmer', 'Plan large, son de la voix'], caption: 'Le meilleur moment de la journée : la réaction au retour des clés.', tags: '#client #avantapres' },

  // ---------------------------------------------------------------- conseils (12 h)
  { id: 'c-loi-70', cat: 'conseil', format: 'reel', service: 'vitres', title: 'Vitres avant : ce que dit la loi', hook: 'Tes vitres avant sont trop foncées ? Attention.', beats: ['À l’avant : 70 % de lumière minimum, film compris', 'Amende : 135 € et 3 points', 'À l’arrière : ce que vous voulez', 'Chez nous : on vous conseille la bonne teinte'], shots: ['Toi face caméra devant une voiture', 'Mesure au lecteur de transmission si tu en as un'], caption: 'Vitres avant : 70 % de lumière minimum. À l’arrière, libre. On vous conseille avant la pose.', tags: '#vitresteintees #loi #permis' },
  { id: 'c-pourcentages', cat: 'conseil', format: 'reel', service: 'vitres', title: '5 %, 20 %, 35 %… c’est quoi ?', hook: 'Le pourcentage, c’est la lumière qui PASSE.', beats: ['5 % : noir profond', '20 % : le plus demandé à l’arrière', '35 % : élégant', '70 % : un voile léger'], shots: ['Les échantillons devant la caméra, à contre-jour'], caption: 'Plus le chiffre est bas, plus c’est sombre. Testez les teintes sur votre voiture avec le simulateur 3D du site.', tags: '#vitresteintees #teinte' },
  { id: 'c-nanoceramique', cat: 'conseil', format: 'reel', service: 'vitres', title: 'Film nanocéramique vs film classique', hook: 'Pourquoi tous les films ne se valent pas.', beats: ['Le film classique : il assombrit, c’est tout', 'Le nanocéramique : il filtre la chaleur et les UV', 'Pas de métal : téléphone et GPS OK', 'Garanti à vie, film et pose'], shots: ['Lampe chauffante derrière les deux échantillons, main devant'], caption: 'Nanocéramique : moins de chaleur, moins d’UV, aucune gêne pour le téléphone. Garanti à vie chez nous.', tags: '#nanoceramique #vitresteintees' },
  { id: 'c-entretien', cat: 'conseil', format: 'reel', service: 'vitres', title: 'Les 3 erreurs après la pose', hook: '3 erreurs à ne JAMAIS faire après la pose.', beats: ['1. Descendre les vitres avant 3 à 4 jours', '2. Nettoyer avec un produit ammoniaqué', '3. Paniquer devant le léger voile des premiers jours (normal)'], shots: ['Face caméra, doigts qui comptent'], caption: 'Les bons réflexes après une pose de vitres teintées. Enregistre la vidéo 📌', tags: '#vitresteintees #conseils' },
  { id: 'c-phares-nuit', cat: 'conseil', format: 'reel', service: 'phares', title: 'Phares jaunis : le danger la nuit', hook: 'Tes phares jaunis, c’est jusqu’à 2 fois moins de lumière.', beats: ['Phare jauni vs rénové, de nuit, sur un mur', 'Pourquoi ils jaunissent (UV)', 'La solution en 1 h 30 à l’atelier'], shots: ['Faisceau sur un mur, avant et après'], caption: 'En hiver on roule de nuit : des phares clairs, c’est de la sécurité.', tags: '#renovationphares #securite' },
  { id: 'c-prix', cat: 'conseil', format: 'reel', service: 'vitres', title: 'Combien ça coûte vraiment ?', hook: 'Le vrai prix de vitres teintées en 2026.', beats: ['Ce qui fait le prix : la voiture, le film, la pose', 'Nos prix : affichés sur le site', 'Ce qui est compris : garantie à vie', 'Réservation en ligne'], shots: ['Face caméra + capture du site'], caption: 'Nos prix sont affichés sur le site, garantie à vie comprise. Pas de surprise.', tags: '#vitresteintees #prix' },
  { id: 'c-faq', cat: 'conseil', format: 'reel', service: '', title: 'Vous me demandez souvent…', hook: 'La question qu’on me pose tous les jours :', beats: ['La question (texte à l’écran)', 'La réponse en 15 secondes', '« Une autre question ? Commentaire »'], shots: ['Face caméra dans l’atelier'], caption: 'Une question sur vos vitres, vos feux ou vos phares ? Posez-la en commentaire, je réponds en vidéo.', tags: '#faq #atelier' },

  // ---------------------------------------------------------------- jeux & questions (12 h)
  { id: 'j-devine-teinte', cat: 'jeu', format: 'reel', service: 'vitres', title: 'Devine la teinte', hook: 'Devine la teinte 👀 (réponse à la fin)', beats: ['Voiture plan fixe', 'Compte à rebours 3, 2, 1', 'Réponse à l’écran', '« Ton score en commentaire »'], shots: ['Plan fixe extérieur, lumière du jour'], caption: 'Tu as trouvé ? Donne ta réponse en commentaire 👇', tags: '#quiz #vitresteintees' },
  { id: 'j-note', cat: 'jeu', format: 'reel', service: '', title: 'Note de 1 à 10', hook: 'Note cette transformation de 1 à 10 👇', beats: ['Avant (1 s)', 'Après (révélation)', 'Plan héros'], shots: ['Plan avant / après identiques'], caption: 'Note de 1 à 10 en commentaire 👇', tags: '#avantapres' },
  { id: 'j-cette-ou-celle', cat: 'jeu', format: 'story', service: '', title: 'Sondage : laquelle tu préfères ?', hook: 'Laquelle tu préfères ?', beats: ['2 photos côte à côte (teinte claire / foncée)', 'Sticker sondage'], shots: ['2 photos de réalisations'], caption: '', tags: '' },
  { id: 'j-devine-voiture', cat: 'jeu', format: 'reel', service: '', title: 'Devine la voiture', hook: 'Devine la voiture avec un seul détail…', beats: ['Macro d’un détail (logo caché)', 'Zoom arrière progressif', 'Révélation'], shots: ['Macro feu, jante, poignée'], caption: 'Tu l’as reconnue à quelle seconde ? 👀', tags: '#carspotting' },

  // ---------------------------------------------------------------- offres (18 h)
  { id: 'o-carte-cadeau', cat: 'offre', format: 'reel', service: 'cadeau', title: 'L’idée cadeau de Noël', hook: 'Tu ne sais pas quoi lui offrir à Noël ?', beats: ['Le problème : il a déjà tout', 'La carte cadeau Solar Car (montant libre)', 'Envoyée par e-mail tout de suite, ou à la date de votre choix', 'solarcar37.fr/carte-cadeau'], shots: ['Toi qui tends une carte', 'Écran du site, page carte cadeau'], caption: 'Le cadeau parfait pour un fou de voitures 🎁 Carte cadeau du montant de votre choix, envoyée par e-mail.', tags: '#cartecadeau #noel #ideecadeau' },
  { id: 'o-premium', cat: 'offre', format: 'reel', service: 'premium', title: 'Le club Premium', hook: 'Ceux qui reviennent paient moins cher.', beats: ['−10 % toute l’année', 'Un cadeau à chaque prestation', '19,99 € par an, sans engagement'], shots: ['Carte Premium sur la voiture'], caption: 'SOLAR CAR Premium : −10 % sur tout, un cadeau à chaque passage. Lien en bio.', tags: '#premium #fidelite' },
  { id: 'o-parrainage', cat: 'offre', format: 'reel', service: 'parrainage', title: 'Parraine un pote', hook: 'Tu ramènes un pote ? Vous gagnez tous les deux.', beats: ['Après ta prestation, tu reçois ton code', 'Ton pote a sa remise', 'Simple'], shots: ['Deux amis devant leurs voitures'], caption: 'Après votre rendez-vous, un code de parrainage à offrir à un proche. Tout le monde y gagne.', tags: '#parrainage' },
  { id: 'o-creneaux', cat: 'offre', format: 'story', service: '', title: 'Créneaux de la semaine', hook: 'Il reste 3 créneaux cette semaine', beats: ['Capture des créneaux libres', 'Sticker lien vers la réservation'], shots: ['Capture du site'], caption: '', tags: '' },

  // ---------------------------------------------------------------- coulisses (18 h, stories)
  { id: 'k-arrivee', cat: 'coulisses', format: 'story', service: '', title: 'Les voitures du jour', hook: 'Au programme aujourd’hui 👇', beats: ['1 photo par voiture du jour', 'Sticker « vous voulez voir le résultat ? »'], shots: ['Photos des voitures à l’arrivée'], caption: '', tags: '' },
  { id: 'k-pourquoi', cat: 'coulisses', format: 'reel', service: '', title: 'Pourquoi j’ai lancé Solar Car', hook: 'Il y a quelques années, j’ai tout lâché pour…', beats: ['Ton histoire en 20 secondes', 'Ce que tu aimes dans ce métier', 'Ce que tu promets à chaque client'], shots: ['Face caméra dans l’atelier, lumière douce'], caption: 'L’histoire derrière l’atelier de Vouvray.', tags: '#entrepreneur #atelier' },
  { id: 'k-outils', cat: 'coulisses', format: 'reel', service: '', title: 'Les outils du métier', hook: 'Les 5 outils sans lesquels je ne peux pas bosser', beats: ['Raclette', 'Cutter', 'Décapeur', 'Pulvérisateur', 'Lampe'], shots: ['Chaque outil posé sur l’établi'], caption: 'Les outils du quotidien à l’atelier 🔧', tags: '#outils #atelier' },
  { id: 'k-erreur', cat: 'coulisses', format: 'reel', service: '', title: 'La pire voiture qu’on ait reçue', hook: 'La voiture la plus difficile de l’année…', beats: ['Le défi (vieille teinte à enlever, vitres bombées…)', 'Comment on s’y est pris', 'Le résultat'], shots: ['Plans du défi'], caption: 'Certaines voitures donnent plus de fil à retordre que d’autres 😅', tags: '#atelier' },
];

/** the formats that work for an automotive workshop on Reels and TikTok (what to aim for) */
export const TRENDS = {
  updated: '2026-11-23',
  rules: [
    'L’accroche en 2 secondes : le texte à l’écran dès la première image (« Regarde le reflet… », « Même voiture, 2 h d’écart »).',
    'Le son compte : ASMR de la pose (raclette, découpe) en son direct, ou un son tendance bas en fond.',
    'Court et rythmé : 7 à 15 secondes pour les avant / après, une coupe toutes les 1 à 2 secondes.',
    'La fin qui boucle : le dernier plan rejoint le premier, la vidéo se regarde deux fois (bon pour l’algorithme).',
    'Une question pour les commentaires : « note de 1 à 10 », « devine la teinte », « tu préfères laquelle ? ».',
    'Toujours la plaque cachée, l’accord du client, et la ville dans le texte (Vouvray, Tours) pour le référencement local.',
  ],
  formats: [
    ['Avant / après en écran partagé ou au geste', 'Le format roi du métier : une transition à la main, au même cadrage.'],
    ['POV', '« POV : tu récupères ta voiture après les vitres teintées » : le spectateur se met à la place du client.'],
    ['ASMR / satisfaisant', 'La raclette, la découpe, le ponçage des phares : peu de texte, le son direct.'],
    ['Quiz / devinette', 'Devine la teinte, devine la voiture : énormément de commentaires.'],
    ['Face caméra « conseil »', 'Une question, une réponse en 15 secondes : la loi des 70 %, l’entretien, les prix.'],
    ['Réaction client', 'Le moment des clés : authentique, très partagé (avec l’accord du client).'],
    ['Série', '« La voiture de la semaine », « Jour 12 / 30 » : on revient voir la suite.'],
  ],
};

/** what to film for each service of the day's appointments (the shots that feed the formats above) */
export const SHOTS = [
  { re: /vitres? teint|film solaire|lunette|custode/i, label: 'Vitres teintées', shots: ['Plan 3/4 arrière AVANT, sur trépied (le même cadrage servira pour l’après)', 'Macro raclette sur le film mouillé, son direct (ASMR)', 'Découpe au cutter au ras du joint', 'Lunette finie avec le reflet du ciel', 'Intérieur : la lumière filtrée sur les sièges', 'APRÈS au même cadrage + réaction du client à la remise des clés'] },
  { re: /pare-brise/i, label: 'Pare-brise', shots: ['Vue conducteur avant / après', 'Thermoformage du film au décapeur'] },
  { re: /feux|optique/i, label: 'Feux teintés', shots: ['Feux en journée AVANT', 'Pose du film à la raclette', 'Les mêmes feux allumés de nuit (à la fermeture)'] },
  { re: /phares/i, label: 'Phares', shots: ['Scotch au milieu du phare pour le 50/50', 'Ponçage à l’eau, le jus jaune (macro)', 'Retrait du scotch : le moitié / moitié', 'Faisceau sur un mur avant / après'] },
  { re: /detailing|polissage|céramique|lavage/i, label: 'Detailing', shots: ['La voiture à l’arrivée', 'Mousse au ralenti', 'Portière polie à moitié', 'Gouttes qui perlent au ralenti'] },
  { re: /covering|déchromage|wrap/i, label: 'Covering / déchromage', shots: ['Gros plan du chrome ou de la couleur d’origine', 'Pose du vinyle (accéléré)', 'Plan large final, low angle'] },
  { re: /ciel/i, label: 'Ciel étoilé', shots: ['Plafond nu en journée', 'Fibres en macro', 'Habitacle dans le noir, ciel allumé'] },
];
