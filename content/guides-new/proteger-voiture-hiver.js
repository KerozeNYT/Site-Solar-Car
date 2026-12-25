/**
 * Guide « Protéger sa voiture en hiver : sel, boue, gravillons » (1 December 2026).
 *
 * General, safe advice only: no weather figure, no anecdote. What the workshop does comes from
 * content/sections/detailing-carrosserie.js (decontamination, the ceramic coating « résiste mieux
 * aux salissures et aux produits agressifs » but does not stop a stone chip: FAQ), content/site.js
 * (covering care, address, hours, phone), content/sections/vitres-teintees.js (film on the inner
 * face, defroster) and content/booking.js (online: window tint and lights; the rest on quote).
 * Headlights and windows link to their guides. FAQ answers are plain text.
 */
export const guide = {
  slug: 'proteger-voiture-hiver',
  title: 'Protéger sa voiture en hiver : sel, boue, gravillons',
  seo: {
    title: 'Voiture en hiver : sel, boue, gravillons | SOLAR CAR 37',
    description:
      'Laver sa voiture en hiver, rincer le sel des bas de caisse et des passages de roue, et ce qu’apportent une décontamination, une céramique ou un covering.',
  },
  kicker: 'Entretien',
  updated: '2026-12-01',
  published: '2026-12-01',
  service: 'detailing-carrosserie',
  still: 'detailing',
  photo: { id: 'mazda-3-detailing', focus: '50% 82%', alt: 'Mazda 3 gris clair après detailing, devant le bardage sombre de l’atelier SOLAR CAR 37' },
  intro:
    'L’hiver ne s’en prend pas qu’à la batterie. Sel de déneigement, boue, gravillons projetés et lavages espacés usent aussi la carrosserie, les jantes, les optiques et les vitres. Voici les gestes simples qui limitent les dégâts, et ce que peuvent, ou ne peuvent pas, une décontamination, une céramique ou un covering.',
  sections: [
    {
      h2: 'Ce que l’hiver fait subir à une voiture',
      p: [
        'Sur les routes traitées, les roues projettent un mélange d’eau, de sel et de boue sous la caisse, dans les passages de roue, sur les bas de caisse et à l’arrière de la voiture. Ce dépôt sèche, s’accumule et reste en place tant qu’on ne le rince pas. Or le sel favorise la corrosion des parties métalliques exposées.',
        'S’y ajoutent les gravillons projetés par les autres véhicules, la poussière de frein qui se fixe sur les jantes et dans le vernis, et des journées plus courtes où l’on roule souvent de nuit, avec des optiques et des vitres sales. Rien de dramatique, à condition de ne pas laisser faire tout l’hiver.',
      ],
    },
    {
      h2: 'Faut-il laver sa voiture en hiver ?',
      p: [
        'Oui, et même plus régulièrement qu’on ne le pense. Laisser le sel sécher sur la voiture pendant des semaines n’apporte rien : un rinçage fréquent vaut mieux qu’un grand lavage une fois l’hiver passé.',
        'Choisissez de préférence un jour sans gel. Par grand froid, l’eau peut geler dans les serrures, sur les joints de portes ou sur le pare-brise. Si vous devez laver quand même, essuyez soigneusement les joints de portes et de coffre avant de repartir.',
        'En station, préférez la haute pression sans contact aux portiques à rouleaux, l’une des premières causes de micro-rayures. Tenez la lance à distance de la peinture et des joints.',
      ],
    },
    {
      h2: 'Bas de caisse et passages de roue : là où le sel reste',
      p: [
        'Le sel se loge là où l’on regarde le moins. Avant même de savonner, commencez par ces zones :',
      ],
      list: [
        '*les passages de roue* : rincez-les en dirigeant la lance vers l’intérieur de l’aile, sans la coller au plastique ;',
        '*les bas de caisse et l’arrière des pare-chocs* : la boue s’y accumule en couche, mieux vaut la détremper avant de la chasser ;',
        '*le dessous de caisse*, quand la station le permet : un simple rinçage à l’eau, sans produit agressif ;',
        '*les jantes* : sel et poussière de frein s’y mélangent ; un nettoyant adapté, sur jantes froides, puis un bon rinçage.',
      ],
    },
    {
      h2: 'Rincer, laver, sécher : la bonne méthode',
      p: [
        'L’ordre compte plus que le produit. Tant que du sable ou du sel restent sur la carrosserie, chaque passage d’éponge les traîne sur le vernis.',
      ],
      list: [
        'rincez d’abord les zones les plus chargées (bas de caisse, passages de roue, jantes), puis toute la voiture, du toit vers le bas ;',
        'si vous lavez à la main : un seau pour le shampoing, un autre pour rincer le gant, un gant microfibre et un shampoing au pH neutre, du toit vers les bas de caisse ;',
        'séchez avec une microfibre épaisse ou par soufflage, sans raclette ;',
        'essuyez les joints de portes et de coffre, pour qu’ils ne collent pas avec le gel.',
      ],
    },
    {
      h2: 'Décontamination, céramique, covering : ce que chacun apporte',
      p: [
        'Un bon lavage ne retire pas tout, et aucune protection ne dispense de laver. Voici ce que l’on peut attendre de chaque solution face à l’hiver :',
      ],
      table: {
        caption: 'Repères généraux : ce que la solution fait, et ce qu’elle ne fait pas',
        head: ['', 'Ce qu’elle apporte', 'Ce qu’elle ne fait pas'],
        rows: [
          ['Décontamination', 'Retire la poussière de frein, la limaille et le goudron fixés dans le vernis, que le lavage laisse', 'Ne protège pas pour la suite : c’est un nettoyage en profondeur'],
          ['Céramique', 'Résiste mieux aux salissures et aux produits agressifs, rend le lavage plus simple', 'N’arrête ni un gravillon ni une rayure franche, ne dispense pas de rincer le sel'],
          ['Covering', 'Change la couleur ou la finition ; la peinture d’origine reste dessous', 'N’est pas conçu contre les gravillons, contrairement à un film de protection (PPF)'],
        ],
      },
    },
    {
      h2: 'Une céramique avant l’hiver ?',
      p: [
        'Un [revêtement céramique](/traitement-ceramique/) résiste mieux aux salissures et aux produits agressifs, et rend le lavage plus simple. C’est un vrai confort pour une voiture qui roule tout l’hiver et qu’il faut rincer souvent.',
        'Il se pose sur un vernis lavé, décontaminé et dégraissé, corrigé si besoin, puis demande un temps de séchage : en règle générale, ni pluie ni lavage pendant les premières 24 heures. Mieux vaut donc le prévoir avant que les routes ne soient salées. Le rôle de la céramique, face à la cire et au scellant, est détaillé dans notre guide [polissage, céramique ou cire](/guides/polissage-ceramique-cire/).',
      ],
    },
    {
      h2: 'Gravillons : ce qui protège vraiment',
      p: [
        'Face à un gravillon, la céramique ne fait pas le poids : il la traverse, comme une rayure franche. Seul un film de protection de peinture (PPF) est conçu pour encaisser les impacts. Un covering décoratif change la couleur, il ne remplace pas ce film.',
        'Le meilleur réflexe reste de garder ses distances derrière un camion ou sur une route fraîchement gravillonnée. Et si un éclat atteint l’apprêt ou le métal, il ne se polit pas : c’est un travail de retouche ou de carrosserie, à ne pas laisser traîner quand les routes sont salées.',
        'Votre voiture porte un covering ? En hiver, il demande les mêmes précautions : lance haute pression à distance, jamais braquée sur un bord de film, et pas de grattoir à givre sur les éléments habillés.',
      ],
    },
    {
      h2: 'Phares et vitres : bien voir quand les jours raccourcissent',
      p: [
        'Des phares sales ou jaunis éclairent moins bien, et l’hiver on roule souvent de nuit. Lavez les optiques sans produit abrasif et ne les frottez jamais à sec. Si elles sont jaunies ou voilées, une rénovation leur rend leur transparence : voyez notre guide des [phares jaunis](/guides/phares-jaunis-renovation/).',
        'Pour les vitres, un liquide de lave-glace adapté au gel et des balais en bon état font déjà beaucoup. Ne versez jamais d’eau chaude sur un pare-brise gelé : préférez le dégivrage et le grattoir.',
        'Vos vitres sont teintées ? Le film est posé côté habitacle : le grattoir passe à l’extérieur sans le toucher, mais jamais sur la face intérieure. Le dégivrage de la lunette continue de fonctionner avec le film. Le film lui-même est présenté dans notre guide sur le [film nano-céramique](/guides/film-nano-ceramique/).',
      ],
    },
    {
      h2: 'Préparer l’hiver à l’atelier de Vouvray, près de Tours',
      p: [
        'SOLAR CAR 37 vous reçoit au 395 rue des Entrepreneurs, 37210 Vouvray, dans la zone d’activités de l’Étang Vignon, à 13 km de Tours, du lundi au vendredi, de 8 h à 12 h et de 13 h à 17 h. Décontamination, polissage et céramique se font sur place, dans un local propre et éclairé.',
        'Le detailing est établi sur devis, après examen de la peinture : [demandez un devis](/contact/?prestation=detailing-carrosserie) en indiquant le modèle, la couleur, l’usage de la voiture et les défauts remarqués, ou appelez le 06 12 04 57 00. La rénovation des phares peut figurer sur le même devis ; les vitres teintées, elles, se réservent en ligne.',
      ],
    },
  ],
  faq: [
    {
      q: 'À quelle fréquence laver sa voiture en hiver ?',
      a: 'Il n’y a pas de règle fixe : tout dépend des routes empruntées. Après des trajets sur routes salées, un rinçage des bas de caisse, des passages de roue et des jantes dans les jours qui suivent vaut mieux qu’un grand lavage à la fin de l’hiver.',
    },
    {
      q: 'Peut-on laver sa voiture quand il gèle ?',
      a: 'Mieux vaut attendre un jour sans gel : l’eau peut geler dans les serrures, sur les joints de portes ou sur le pare-brise. Si le lavage ne peut pas attendre, séchez soigneusement la voiture et essuyez les joints avant de repartir.',
    },
    {
      q: 'Une céramique protège-t-elle du sel ?',
      a: 'Elle résiste mieux aux salissures et aux produits agressifs, et rend le lavage plus simple, ce qui compte quand il faut rincer souvent. Elle ne dispense pas de laver la voiture, et elle n’arrête ni les gravillons ni les rayures franches.',
    },
    {
      q: 'Peut-on gratter le givre sur des vitres teintées ?',
      a: 'Oui, à l’extérieur : le film est posé sur la face intérieure de la vitre, le grattoir ne le touche pas. À l’intérieur, jamais de grattoir ni de lame : la buée se traite avec la ventilation et une microfibre propre.',
    },
    {
      q: 'Un éclat de gravillon peut-il disparaître au polissage ?',
      a: 'Non, s’il a traversé le vernis jusqu’à l’apprêt ou au métal : c’est un travail de retouche ou de carrosserie. Le polissage agit sur les défauts de surface, comme les micro-rayures de lavage.',
    },
    {
      q: 'Peut-on faire un detailing en plein hiver ?',
      a: 'Oui. À l’atelier de Vouvray, le detailing se fait à l’intérieur, dans un local propre et éclairé. Le forfait et la durée sont fixés sur devis, après examen de la peinture.',
    },
  ],
};
