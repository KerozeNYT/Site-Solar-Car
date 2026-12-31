import data from './zones-data.js';
import MORE from './zones-more.js';
export { default as zonesRivers } from './zones-rivers.js';
export { default as zonesBase } from './zones-base.js';

/**
 * Local pages, one per town around the workshop: real road distance, driving time and route to
 * the workshop (computed by scripts/map/towns.py on the OpenStreetMap road network, drawn on a map
 * of each page), the prices, what is included, and words written for that town alone. They are
 * linked from /zones-intervention/, the footer and the window tint page — visible pages.
 *
 * To add a town: add it to TOWNS in scripts/map/towns.py, rerun it, then add it below: to PAGES
 * with its own words (a page), or to LISTED (a line on /zones-intervention/). The fifty pages
 * added in December 2026 are in content/zones-more.js (same shape, same rule).
 *
 * How many pages: a town gets a page when people there may look for « vitres teintées » with its
 * name, and when the page has something of its own to say (the trip, the place). A village goes
 * to LISTED. Dozens of near-empty village pages would be doorway pages: Google demotes the whole
 * site for them.
 *
 * Every page has its own lead, its own account of the trip and its own questions: pages that
 * differ by the town's name only are doorway pages for Google (and useless to a visitor). The
 * facts are the route's (scripts/map/towns.py) and the place's; a town far away says so plainly
 * (« l’atelier n’est pas à … »): nothing on a page lets anyone believe the workshop is elsewhere
 * than in Vouvray.
 *
 * Words in braces are filled in by the page (src/templates/pages.js, zonePage) from this town's
 * route, content/pricing.js and content/booking.js:
 *   {km} road distance · {time} driving time without traffic · {crow} as the crow flies ·
 *   {dir} where the workshop is from the town · {roundTrip} there and back · {priceFrom} /
 *   {priceTo} the rear package, smallest to largest car · {front} the front windows added ·
 *   {shadeMin} / {shadeMax} · {starts} the day's start times · {firstStart} · {deposit} % ·
 *   {move} / {notice} hours · {vat} · {phone} · {toursTime} the workshop from Tours.
 */
export const zonesPage = {
  path: '/zones-intervention/',
  seo: {
    title: 'Zones d’intervention autour de Tours | SOLAR CAR 37, Vouvray',
    description:
      'Tours, Amboise, Blois, Vendôme, Chinon, Saumur, Le Mans… : distance, temps de trajet et itinéraire depuis 79 communes jusqu’à l’atelier SOLAR CAR 37, à Vouvray.',
  },
  h1: 'Nos zones d’intervention',
  intro:
    'L’atelier est à Vouvray, au nord-est de Tours, dans la zone d’activités de l’Étang Vignon. Nos clients viennent de toute la Touraine, et parfois de plus loin : voici, pour chaque commune, la distance par la route, le temps de trajet sans bouchons et l’itinéraire jusqu’à l’atelier.',
};

/** what every town page shows by default (a page may give its own, as Tours does). `included`
 *  (« ce qui est compris ») is shown only on the pages that set `withIncluded`: Tours and the towns
 *  far away, where it matters before a long drive; elsewhere it would be the same block on every
 *  page */
const DEFAULTS = {
  // titles: the first that fits in 65 characters
  titles: ['Vitres teintées {town} · atelier à {time} | SOLAR CAR 37', 'Vitres teintées {town} dès {priceFrom} | SOLAR CAR 37', 'Vitres teintées {town} | SOLAR CAR 37'],
  // descriptions: the first that fits in 160 characters
  descriptions: [
    'Vitres teintées pour {town} : atelier SOLAR CAR 37 à {km} km ({time}), à Vouvray. 3/4 arrière dès {priceFrom}, film nano-céramique garanti à vie, réservation en ligne.',
    'Vitres teintées pour {town} : atelier à {km} km ({time}), à Vouvray. 3/4 arrière dès {priceFrom}, film nano-céramique garanti à vie.',
  ],
  kicker: '{town} · {km} km · {time}',
  h1: 'Vitres teintées {town} : l’atelier est à {time}, à Vouvray',
  priceTitle: 'Prix des vitres teintées pour les conducteurs {ofTown}',
  priceIntro: 'Le prix dépend de la taille de la voiture et des vitres traitées, jamais de la teinte choisie. Film solaire et pose compris.',
  includedTitle: 'Ce qui est compris dans le prix',
  included: [
    ['Un film nano-céramique, garanti à vie', 'C’est le seul film posé à l’atelier. Sans métal, il ne gêne ni le GPS, ni le téléphone, ni le télépéage, et sa teinte ne vire pas au violet. La garantie couvre le film et la pose.'],
    ['Deux heures, une voiture à la fois', 'La pose prend environ deux heures. Quatre créneaux par jour, du lundi au vendredi : {starts}. Votre voiture est la seule sur le poste.'],
    ['Six teintes au même prix', 'De {shadeMin} à {shadeMax} % de lumière transmise. La teinte se choisit ensemble à l’atelier, avec un conseil sur ce que la loi permet à l’avant.'],
    ['Un créneau réservé en ligne', 'Vous choisissez le jour et l’heure, et un acompte de {deposit} % bloque le créneau. Un empêchement ? Prévenez {move} h avant et le rendez-vous est déplacé.'],
  ],
};

/**
 * The towns with a page, nearest first within each group. intro: the trip, from the route;
 * lead: the first words of the page; about: a section of its own; faq: its own questions. A page
 * may also give its own title, description, kicker, h1, priceTitle, priceIntro, included.
 */
const PAGES = [
  {
    slug: 'tours',
    // 14 December 2026: no page of its own any more. « vitres teintées Tours » is the window tint
    // page's search (merged into it, 301 in content/redirects.js); the town stays here for its
    // road (the distance from Tours said across the site) and its words below, kept in case.
    merged: '/vitres-teintees/',
    withIncluded: true,
    town: 'Tours',
    title: 'Vitres teintées Tours dès {priceFrom} · garanties à vie | SOLAR CAR 37',
    description: 'Vitres teintées pour Tours : atelier à {km} km (Vouvray), 3/4 arrière dès {priceFrom}, film nano-céramique garanti à vie, prix affichés et réservation en ligne.',
    kicker: 'Tours · atelier à {km} km',
    // a real job, in front of the workshop (content/realisations.js): the only town page with a photo
    photo: { id: 'audi-a7-sportback-vitres-teintees', focus: '50% 60%', alt: 'Audi A7 Sportback grise aux vitres arrière teintées, devant l’atelier SOLAR CAR 37 à Vouvray, près de Tours' },
    h1: 'Vitres teintées Tours : votre atelier est à {km} km, à Vouvray',
    lead: 'Vous cherchez où faire teinter vos vitres ou poser un film solaire près de Tours ? L’atelier SOLAR CAR 37 est à {km} km du centre, {dir} de Tours, sur la rive droite de la Loire. Les prix sont affichés par type de voiture, le film nano-céramique est garanti à vie, et le créneau se réserve en ligne.',
    intro:
      'Depuis le centre de Tours, l’atelier est à l’est, en amont sur la Loire : on passe sur la rive droite, puis on longe le fleuve par le quai de la Loire, à travers Rochecorbon, jusqu’à Vouvray. L’atelier n’est pas dans le bourg mais au nord, dans la zone d’activités de l’Étang Vignon, sur la route de Monnaie.',
    about: {
      title: 'Sortir de Tours pour vos vitres : {time} de route',
      text: [
        'L’atelier est en sortie d’agglomération, au nord-est. Depuis le centre, l’A10 traverse la ville et passe la Loire, puis le quai de la Loire mène à Vouvray : {time} sans bouchons, le détail rue par rue est juste au-dessus.',
        'Sur place, une seule voiture par créneau, la vôtre. La pose dure environ deux heures et vous repartez avec la voiture le jour même ; seule consigne, ne pas descendre les vitres pendant quelques jours, le temps que le film sèche.',
      ],
    },
    faq: [
      ['Combien coûtent des vitres teintées quand on vient de Tours ?', 'Le forfait 3/4 arrière (vitres latérales arrière et lunette) va de {priceFrom} à {priceTo} selon la taille de la voiture ; les vitres avant ajoutent {front}. Ce sont des prix nets, film et pose compris ({vat}).'],
      ['Faut-il prendre rendez-vous ?', 'Oui : l’atelier reçoit une voiture par créneau. La réservation se fait en ligne, de {notice} h à six mois à l’avance, ou par téléphone au {phone}.'],
      ['Quelle garantie sur le film ?', 'Le film nano-céramique posé à l’atelier est garanti à vie, film et pose, tant que la voiture est à vous. Le certificat remis à la fin en donne les conditions ; en cas de défaut couvert, la vitre est reprise ou le film remplacé gratuitement à l’atelier de Vouvray.'],
      ['Peut-on teinter les vitres avant ?', 'À l’avant, le pare-brise et les vitres latérales doivent laisser passer au moins 70 % de la lumière ; à l’arrière, la teinte est libre. Nous vous conseillons avant la pose, voiture sous les yeux.'],
      // added on 14 December 2026: « pose film solaire tours » (Search Console, position 54)
      ['Vitre teintée ou film solaire : est-ce la même chose ?', 'Oui : teinter une vitre, c’est poser un film solaire sur sa face intérieure. À l’atelier, c’est un film nano-céramique, sans métal, en six teintes de {shadeMin} à {shadeMax} % de lumière transmise, au même prix quelle que soit la teinte, garanti à vie.'],
      ['À quelle heure venir de Tours ?', 'Les créneaux commencent à {starts}, du lundi au vendredi. Comptez environ {time} depuis le centre de Tours, un peu plus aux heures de pointe sur l’A10 ; la pose dure environ deux heures.'],
    ],
  },
  {
    slug: 'rochecorbon',
    town: 'Rochecorbon',
    lead: 'Rochecorbon est la voisine directe : l’atelier SOLAR CAR 37 est à {km} km, environ {time}, par le quai de la Loire. Vitres teintées dès {priceFrom}, film nano-céramique garanti à vie, créneau réservé en ligne.',
    intro: 'Depuis le bourg, la rue des Clouet descend jusqu’au quai de la Loire, que l’on suit vers l’est jusqu’à Vouvray. À l’entrée de Vouvray, la route de Monnaie monte vers le nord, jusqu’à la zone d’activités de l’Étang Vignon.',
    about: {
      title: 'Sous les coteaux, le long du quai',
      text: ['Entre Tours et Vouvray, Rochecorbon s’étire au pied de ses coteaux de tuffeau, que domine la Lanterne. Le quai de la Loire relie les deux communes sans détour : c’est l’un des trajets les plus courts jusqu’à l’atelier.'],
    },
    faq: [['Rochecorbon est-elle tout près de l’atelier ?', 'Oui : {km} km par la route, environ {time}. Vernou-sur-Brenne, Parçay-Meslay et Monnaie sont à une distance comparable.']],
  },
  {
    slug: 'vernou-sur-brenne',
    town: 'Vernou-sur-Brenne',
    lead: 'Vernou-sur-Brenne touche Vouvray : l’atelier SOLAR CAR 37 est à {km} km, environ {time}, par les routes du plateau. Prix affichés, film nano-céramique garanti à vie, créneau réservé en ligne.',
    intro: 'On monte sur le plateau par la route de Château-Renault, puis la route de Vaugondy et la route de Veau-Baillou mènent à la rue de l’Étang-Vignon : on arrive à l’atelier par l’est, sans passer par le bourg de Vouvray.',
    about: {
      title: 'Par la route de Vaugondy',
      text: ['Vernou partage avec Vouvray son vignoble de chenin et le même plateau au-dessus de la Loire. L’atelier est de l’autre côté des vignes : quelques kilomètres de petites routes, sans feu ni agglomération à traverser.'],
    },
    faq: [['Faut-il passer par le bourg de Vouvray depuis Vernou-sur-Brenne ?', 'Non : la route de Vaugondy rejoint la zone de l’Étang Vignon par le plateau. {km} km, environ {time}.']],
  },
  {
    slug: 'parcay-meslay',
    town: 'Parçay-Meslay',
    lead: 'De Parçay-Meslay, l’atelier SOLAR CAR 37 est à {km} km vers l’est, environ {time}, par les routes du plateau. Prix affichés, film nano-céramique garanti à vie, créneau réservé en ligne.',
    intro: 'La rue de Logerie puis la rue de la Chanterie conduisent à la route de Villesetier, qui file vers l’est jusqu’à la route de Monnaie ; on la suit vers le sud jusqu’à la zone de l’Étang Vignon.',
    about: {
      title: 'De la Grange de Meslay à l’Étang Vignon',
      text: ['La commune de la Grange de Meslay est sur le même plateau que la zone de l’Étang Vignon, au nord de Tours. Le trajet reste au nord : ni la Loire, ni l’agglomération tourangelle ne sont sur le chemin.'],
    },
    faq: [['Faut-il passer par Tours depuis Parçay-Meslay ?', 'Non : la route de Villesetier puis la route de Monnaie mènent directement à l’atelier. {km} km, environ {time}.']],
  },
  {
    slug: 'monnaie',
    town: 'Monnaie',
    lead: 'De Monnaie, l’atelier SOLAR CAR 37 est tout droit vers le sud : {km} km par la route de Monnaie, environ {time}. Vitres teintées dès {priceFrom}, film nano-céramique garanti à vie, réservation en ligne.',
    intro: 'Depuis la rue Rabelais, on prend la route de Monnaie vers le sud : elle mène directement à la zone d’activités de l’Étang Vignon, au nord de Vouvray, où se trouve l’atelier.',
    about: {
      title: 'Une seule route, celle qui porte votre nom',
      text: ['La route qui mène à l’atelier s’appelle justement la route de Monnaie. Pas de Loire à traverser, pas d’agglomération à franchir : c’est le trajet le plus simple de tous ceux de cette page.'],
    },
    faq: [['Quel est l’itinéraire depuis Monnaie ?', 'La rue Rabelais puis la route de Monnaie, vers le sud : {km} km, environ {time}. L’atelier est au 395 rue des Entrepreneurs, dans la zone de l’Étang Vignon.']],
  },
  {
    slug: 'montlouis-sur-loire',
    town: 'Montlouis-sur-Loire',
    lead: 'Montlouis-sur-Loire est juste en face de Vouvray : l’atelier SOLAR CAR 37 est à {km} km, environ {time}, une fois la Loire passée. Prix affichés, film nano-céramique garanti à vie, créneau réservé en ligne.',
    intro:
      'Montlouis-sur-Loire fait face à Vouvray sur l’autre rive de la Loire. Une fois le fleuve franchi, la route d’Amboise puis la route de Monnaie conduisent à la zone d’activités de l’Étang Vignon, au nord du bourg de Vouvray.',
    about: {
      title: 'Deux appellations face à face',
      text: ['Montlouis-sur-Loire et Vouvray se regardent de part et d’autre du fleuve, chacune avec ses vignes de chenin. Le trajet est court : un pont, la route d’Amboise sur quelques centaines de mètres, puis la montée vers la zone de l’Étang Vignon.'],
    },
    faq: [['Combien de temps depuis Montlouis-sur-Loire ?', 'Environ {time} pour {km} km : on passe la Loire, puis la route d’Amboise et la route de Monnaie mènent à l’atelier.']],
  },
  {
    slug: 'saint-pierre-des-corps',
    town: 'Saint-Pierre-des-Corps',
    lead: 'De Saint-Pierre-des-Corps, l’atelier est juste de l’autre côté de la Loire : {km} km par la route, environ {time}. Vitres teintées dès {priceFrom}, film nano-céramique garanti à vie, réservation en ligne.',
    intro:
      'Entre Loire et Cher, juste à l’est de Tours, Saint-Pierre-des-Corps est l’une des communes les plus proches de l’atelier à vol d’oiseau : la Loire seule l’en sépare. Après le pont, le quai de la Loire mène à Vouvray, puis la route de Monnaie à la zone de l’Étang Vignon.',
    about: {
      title: 'Entre Loire et Cher',
      text: ['À vol d’oiseau, l’atelier n’est qu’à {crow} km : il faut seulement passer le fleuve. Le plus rapide est l’A10, qui franchit la Loire en quelques instants ; on en sort sur la rive droite, et le quai de la Loire conduit à Vouvray.'],
    },
    faq: [['Quel est le chemin le plus court depuis Saint-Pierre-des-Corps ?', 'Par l’A10, qui franchit la Loire, puis le quai de la Loire jusqu’à Vouvray : {km} km, environ {time} sans bouchons. Le détail rue par rue est plus haut.']],
  },
  {
    slug: 'saint-cyr-sur-loire',
    town: 'Saint-Cyr-sur-Loire',
    lead: 'À Saint-Cyr-sur-Loire, vous êtes sur la même rive que l’atelier : {km} km par les quais de la Loire, environ {time}, sans traverser le fleuve. Prix affichés, film nano-céramique garanti à vie, créneau réservé en ligne.',
    intro:
      'Saint-Cyr-sur-Loire est, comme Vouvray, sur la rive droite de la Loire : le trajet ne traverse pas le fleuve. On suit les quais de la rive nord (quai de Portillon, quai Paul-Bert, quai de Marmoutier) puis le quai de la Loire, avant de monter vers le nord de Vouvray par la route de Monnaie.',
    about: {
      title: 'Par les quais, rive droite',
      text: ['Le trajet suit la Loire d’ouest en est, face à Tours : pas de pont à passer, pas d’autoroute, une route au bord du fleuve sur presque tout le chemin. À Vouvray, la route de Monnaie monte jusqu’à la zone de l’Étang Vignon.'],
    },
    faq: [['Faut-il traverser la Loire depuis Saint-Cyr-sur-Loire ?', 'Non : Saint-Cyr et Vouvray sont toutes deux sur la rive droite. Les quais mènent directement à Vouvray, en {time} environ.']],
  },
  {
    slug: 'la-riche',
    town: 'La Riche',
    lead: 'De La Riche, l’atelier SOLAR CAR 37 est à {km} km, environ {time} : on longe la Loire, on la passe au pont Mirabeau et on remonte la rive droite jusqu’à Vouvray. Prix affichés, film garanti à vie, réservation en ligne.',
    intro: 'Depuis la mairie, l’avenue Proudhon, la rue des Tanneurs et l’avenue André-Malraux suivent la Loire jusqu’au pont Mirabeau. De l’autre côté, le quai Paul-Bert puis le quai de la Loire mènent à Vouvray, et la route de Monnaie à la zone de l’Étang Vignon.',
    about: {
      title: 'Du prieuré Saint-Cosme aux quais de Vouvray',
      text: ['La Riche s’étend entre Loire et Cher, à l’ouest de Tours, autour du prieuré Saint-Cosme où vécut Ronsard. Pour l’atelier, on longe le fleuve côté Tours, puis on le franchit pour suivre la rive droite vers l’est.'],
    },
    faq: [['Quel pont prendre depuis La Riche ?', 'Le pont Mirabeau, au bout de l’avenue André-Malraux : on rejoint ensuite la rive droite par le quai Paul-Bert. Le trajet complet compte {km} km, environ {time}.']],
  },
  {
    slug: 'saint-avertin',
    town: 'Saint-Avertin',
    lead: 'Depuis Saint-Avertin, au bord du Cher, l’atelier SOLAR CAR 37 est à {time} par l’A10 ({km} km). Les prix sont affichés à l’avance, le film nano-céramique est garanti à vie et le créneau se réserve en ligne.',
    intro:
      'Saint-Avertin, au bord du Cher au sud-est de Tours, rejoint l’atelier par l’A10, qui passe le Cher puis la Loire, avant de longer la rive droite du fleuve jusqu’à Vouvray. L’atelier est au nord du bourg, dans la zone d’activités de l’Étang Vignon.',
    about: {
      title: 'Du Cher à la Loire en un trajet',
      text: ['L’autoroute franchit d’un trait les deux rivières : en sortant au bord de la Loire, il ne reste que le quai de la Loire et la route de Monnaie jusqu’à l’atelier. Pratique pour le premier créneau de la journée, à {firstStart}.'],
    },
    faq: [['À quelle heure partir de Saint-Avertin pour le premier créneau ?', 'Le premier créneau commence à {firstStart}. Le trajet prend environ {time} sans bouchons ; prévoyez de la marge aux heures de pointe sur l’A10.']],
  },
  {
    slug: 'chambray-les-tours',
    town: 'Chambray-lès-Tours',
    lead: 'À Chambray-lès-Tours, l’A10 est à votre porte : l’atelier SOLAR CAR 37 est à {km} km, environ {time}, à Vouvray. Vitres teintées dès {priceFrom}, film nano-céramique garanti à vie, réservation en ligne.',
    intro:
      'Au sud de l’agglomération, Chambray-lès-Tours a l’A10 à sa porte, par l’avenue du Grand Sud : l’autoroute traverse Tours et passe la Loire, puis le quai de la Loire mène à Vouvray et la route de Monnaie à la zone de l’Étang Vignon.',
    about: {
      title: 'L’autoroute dès l’avenue du Grand Sud',
      text: ['Depuis Chambray, on est sur l’A10 en quelques minutes. L’autoroute traverse l’agglomération du sud au nord et franchit la Loire ; le reste du trajet suit le fleuve jusqu’à Vouvray. Aller, pose et retour tiennent dans une demi-journée.'],
    },
    faq: [['Combien de temps faut-il prévoir au total depuis Chambray-lès-Tours ?', 'Environ {time} de trajet, deux heures de pose, puis le retour : une demi-journée suffit pour des vitres teintées.']],
  },
  {
    slug: 'amboise',
    town: 'Amboise',
    lead: 'Depuis Amboise, l’atelier SOLAR CAR 37 est à {km} km en aval sur la Loire, environ {time}, sans passer par Tours. Vitres teintées dès {priceFrom}, film nano-céramique garanti à vie, réservation en ligne.',
    intro:
      'Depuis Amboise, on passe la Loire par le pont du Maréchal-Leclerc puis on file vers l’ouest par la route d’Amboise, sur la rive droite : on arrive à Vouvray sans passer par Tours. La route de Monnaie mène ensuite à la zone d’activités de l’Étang Vignon.',
    about: {
      title: 'Par la rive droite, sans traverser Tours',
      text: ['De la ville du château royal et du Clos Lucé, la route d’Amboise suit la Loire vers l’ouest sur presque tout le trajet. On arrive à Vouvray par l’est, et l’atelier est au nord du bourg.'],
    },
    faq: [['Faut-il passer par Tours depuis Amboise ?', 'Non : la route d’Amboise relie directement les deux villes par la rive droite de la Loire. Comptez {km} km, environ {time}.']],
  },
  {
    slug: 'nazelles-negron',
    town: 'Nazelles-Négron',
    lead: 'Depuis Nazelles-Négron, face à Amboise sur la rive droite, l’atelier SOLAR CAR 37 est à {km} km vers l’ouest, environ {time}, sans traverser la Loire. Vitres teintées dès {priceFrom}, film garanti à vie, réservation en ligne.',
    intro: 'L’avenue des Courvoyeurs puis l’avenue de la Loire conduisent à la route d’Amboise, qui longe le fleuve vers l’ouest, par la route de la Frillière, jusqu’à Vouvray. La route de Monnaie monte ensuite à la zone de l’Étang Vignon.',
    about: {
      title: 'La route d’Amboise, rive droite',
      text: ['Nazelles-Négron est sur la même rive que Vouvray : pas de pont, pas de ville à traverser. La route suit la Loire jusqu’à l’atelier, au nord du bourg de Vouvray.'],
    },
    faq: [['Faut-il passer par Amboise pour venir de Nazelles-Négron ?', 'Non : Nazelles-Négron est déjà sur la rive droite, comme Vouvray. La route d’Amboise y mène directement : {km} km, environ {time}.']],
  },
  {
    slug: 'fondettes',
    town: 'Fondettes',
    lead: 'Depuis Fondettes, l’atelier SOLAR CAR 37 est à {km} km en remontant la Loire par la rive droite, environ {time}. Vitres teintées dès {priceFrom}, film nano-céramique garanti à vie, réservation en ligne.',
    intro: 'On descend vers le fleuve par la rue de Vallières, puis les quais s’enchaînent d’ouest en est : quai des Bateliers, quai de la Guignière, quai des Maisons-Blanches, puis ceux de Saint-Cyr et de Tours, jusqu’au quai de la Loire à Vouvray.',
    about: {
      title: 'Toute la rive droite, de Vallières à Vouvray',
      text: ['Un trajet sans pont ni autoroute, toujours au bord de la Loire : Fondettes et Vouvray sont sur la même rive. À Vouvray, la route de Monnaie monte jusqu’à la zone de l’Étang Vignon.'],
    },
    faq: [['Fondettes et Vouvray sont-elles sur la même rive ?', 'Oui, la rive droite de la Loire : le trajet longe le fleuve sans le traverser, {km} km en {time} environ.']],
  },
  {
    slug: 'joue-les-tours',
    town: 'Joué-lès-Tours',
    lead: 'Vous habitez Joué-lès-Tours ? L’atelier SOLAR CAR 37 est à {km} km, de l’autre côté de Tours, à Vouvray : par l’A10, comptez {time} sans bouchons. Prix affichés par type de voiture, film nano-céramique garanti à vie, créneau réservé en ligne.',
    intro:
      'Deuxième ville d’Indre-et-Loire, Joué-lès-Tours est au sud-ouest de l’agglomération, de l’autre côté du Cher et de la Loire par rapport à Vouvray. Le plus simple est de rejoindre l’A10, qui traverse Tours du sud au nord et franchit les deux rivières, puis de suivre les bords de Loire, rive droite, jusqu’à Vouvray et la zone de l’Étang Vignon.',
    about: {
      title: 'De Joué à Vouvray par l’autoroute',
      text: ['Le boulevard de Chinon et la route de Bordeaux mènent à l’A10 : l’autoroute traverse l’agglomération sans passer par les rues du centre, et franchit le Cher puis la Loire. On en sort au bord du fleuve, à quelques minutes de l’atelier.'],
    },
    faq: [['Faut-il traverser le centre de Tours depuis Joué-lès-Tours ?', 'Non : l’A10 traverse l’agglomération et passe le Cher puis la Loire, sans les rues du centre. Le trajet compte {km} km, environ {time} hors heures de pointe.']],
  },
  {
    slug: 'chateau-renault',
    town: 'Château-Renault',
    lead: 'De Château-Renault, l’atelier SOLAR CAR 37 est à {km} km au sud-ouest, environ {time} par la D910 et Monnaie. Prix affichés, film nano-céramique garanti à vie, créneau réservé en ligne.',
    intro: 'La rue de la République rejoint la D910, l’ancienne route nationale de Paris à Tours, que l’on suit jusqu’à Monnaie. Là, la rue Rabelais puis la route de Monnaie descendent vers le sud jusqu’à la zone d’activités de l’Étang Vignon.',
    about: {
      title: 'De la cité du cuir à Vouvray, par la D910',
      text: ['Ancienne cité des tanneurs, Château-Renault est reliée à Monnaie par la D910. Le trajet reste au nord de la Loire, sans passer par l’agglomération tourangelle : on arrive à l’atelier par le nord.'],
    },
    faq: [['Quel itinéraire depuis Château-Renault ?', 'La D910 jusqu’à Monnaie, puis la route de Monnaie vers le sud : {km} km, environ {time}.']],
  },
  {
    slug: 'luynes',
    town: 'Luynes',
    lead: 'De Luynes, l’atelier SOLAR CAR 37 est à {km} km en suivant la Loire vers l’est, environ {time}. Prix affichés à l’avance, film nano-céramique garanti à vie, créneau réservé en ligne.',
    intro: 'L’avenue de l’Europe conduit au bord du fleuve, puis on le suit vers l’est sans jamais le traverser : quai des Bateliers, quais de Fondettes, de Saint-Cyr (quai de Saint-Cyr, quai de Portillon) et de Tours, jusqu’au quai de la Loire à Vouvray.',
    about: {
      title: 'Du château de Luynes à Vouvray, au fil de la Loire',
      text: ['Au pied de son château, Luynes regarde la Loire. Tout le trajet suit la rive droite, de quai en quai : difficile de se tromper.'],
    },
    faq: [['Combien de temps entre Luynes et l’atelier ?', 'Environ {time} pour {km} km, en suivant la rive droite de la Loire. Le premier créneau commence à {firstStart}.']],
  },
  {
    slug: 'ballan-mire',
    town: 'Ballan-Miré',
    lead: 'Depuis Ballan-Miré, l’atelier SOLAR CAR 37 est à {km} km, environ {time} : la rocade, puis les bords de Loire et la rive droite jusqu’à Vouvray. Vitres teintées dès {priceFrom}, film nano-céramique garanti à vie.',
    intro: 'Le boulevard Jean-Jaurès et le boulevard des Bretonnières mènent à la rocade, qui remonte vers la Loire. On longe le fleuve côté Tours (avenue Proudhon, rue des Tanneurs, avenue André-Malraux), on le franchit, puis les quais de la rive droite conduisent à Vouvray.',
    about: {
      title: 'Par la rocade et les bords de Loire',
      text: ['Du sud-ouest de l’agglomération, la rocade évite les boulevards du centre et amène au bord de la Loire. De là, le trajet suit le fleuve vers l’est jusqu’à Vouvray, puis monte à la zone de l’Étang Vignon.'],
    },
    faq: [['Le trajet depuis Ballan-Miré passe-t-il par le centre de Tours ?', 'Il en longe le bord, au fil de la Loire, après la rocade : {km} km, environ {time} sans bouchons.']],
  },
  {
    slug: 'montbazon',
    town: 'Montbazon',
    lead: 'De Montbazon, au pied de son donjon sur l’Indre, l’atelier SOLAR CAR 37 est à {km} km, environ {time} par l’ancienne nationale 10 et l’A10. Prix affichés, film nano-céramique garanti à vie, réservation en ligne.',
    intro: 'La route quitte Montbazon vers le nord par l’ancienne nationale 10, passe à Chambray par l’avenue du Grand Sud, puis prend l’A10, qui franchit le Cher et la Loire. Au bord du fleuve, le quai de la Loire conduit à Vouvray et la route de Monnaie à l’atelier.',
    about: {
      title: 'De la vallée de l’Indre aux coteaux de Vouvray',
      text: ['Montbazon et son donjon dominent l’Indre, au sud de Tours. L’autoroute fait l’essentiel du chemin : {time} sans bouchons, de la vallée de l’Indre à celle de la Loire.'],
    },
    faq: [['Combien de temps depuis Montbazon ?', 'Environ {time} sans bouchons pour {km} km. Pour le premier créneau de {firstStart}, prévoyez de la marge à l’heure de pointe sur l’A10.']],
  },
  {
    slug: 'veigne',
    town: 'Veigné',
    lead: 'Depuis Veigné, dans la vallée de l’Indre, l’atelier SOLAR CAR 37 est à {km} km, environ {time} par l’A10. Prix affichés, film nano-céramique garanti à vie, réservation en ligne.',
    intro: 'On quitte Veigné par l’avenue de Couzières pour rejoindre l’ancienne nationale 10, puis l’avenue du Grand Sud à Chambray et l’A10. L’autoroute traverse l’agglomération et passe la Loire ; il reste le quai de la Loire et la route de Monnaie jusqu’à l’atelier.',
    about: {
      title: 'L’Indre, puis l’A10 jusqu’à la Loire',
      text: ['De Veigné, on gagne Chambray-lès-Tours par l’ancienne nationale 10 : l’A10 commence là, et mène en quelques minutes au bord de la Loire, rive droite, à l’entrée de Vouvray.'],
    },
    faq: [['Quel est le trajet depuis Veigné ?', 'L’ancienne nationale 10 jusqu’à Chambray-lès-Tours, puis l’A10 jusqu’aux bords de Loire et le quai de la Loire vers Vouvray : {km} km, environ {time}.']],
  },
  {
    slug: 'blere',
    town: 'Bléré',
    lead: 'Depuis Bléré, sur le Cher, l’atelier SOLAR CAR 37 est à {km} km, environ {time} : on remonte vers la Loire, on la passe à Montlouis, et Vouvray est en face. Prix affichés, film garanti à vie, réservation en ligne.',
    intro: 'Le trajet le plus direct remonte la vallée du Cher vers l’ouest, puis gagne Montlouis-sur-Loire, d’où l’on passe le fleuve. La route d’Amboise et la route de Monnaie mènent ensuite à la zone de l’Étang Vignon, au nord de Vouvray.',
    about: {
      title: 'Du Cher à la Loire',
      text: ['Bléré est à quelques kilomètres de Chenonceau, sur les bords du Cher. Pour l’atelier, on passe d’une vallée à l’autre sans entrer dans l’agglomération tourangelle : la Loire se traverse à Montlouis, juste en face de Vouvray.'],
    },
    faq: [['Où traverse-t-on la Loire depuis Bléré ?', 'À Montlouis-sur-Loire, juste en face de Vouvray. Le trajet complet compte {km} km, environ {time}.']],
  },
  {
    slug: 'notre-dame-d-oe',
    town: 'Notre-Dame-d\'Oé',
    lead: 'De Notre-Dame-d’Oé, au nord de Tours, l’atelier SOLAR CAR 37 est à {km} km vers l’est, environ {time}, par les routes du plateau. Prix affichés, film nano-céramique garanti à vie, réservation en ligne.',
    intro: 'La rue de Couleuvrou puis la route de Vernou conduisent vers l’est ; la rue de la Roche-Deniau et la route de Villesetier traversent le plateau jusqu’à la route de Monnaie, que l’on suit vers le sud jusqu’à la zone de l’Étang Vignon.',
    about: {
      title: 'Par le plateau, au nord de Tours',
      text: ['Notre-Dame-d’Oé est sur le même plateau que la zone de l’Étang Vignon : le trajet ne passe ni par l’agglomération tourangelle ni par la Loire. Une dizaine de minutes de petites routes, et l’on arrive à l’atelier par le nord.'],
    },
    faq: [['Quelle route prendre depuis Notre-Dame-d’Oé ?', 'La route de Vernou vers l’est, puis la route de Villesetier et la route de Monnaie : {km} km, environ {time}.']],
  },
  {
    slug: 'veretz',
    town: 'Véretz',
    lead: 'De Véretz, sur le Cher, l’atelier SOLAR CAR 37 est à {km} km, environ {time} : on monte vers Montlouis, on traverse la Loire, et l’on est à Vouvray. Vitres teintées dès {priceFrom}, film garanti à vie, réservation en ligne.',
    intro: 'La rue du Docteur-Herpin quitte Véretz vers le nord ; par Montlouis-sur-Loire, on passe le fleuve, puis la route d’Amboise et la route de Monnaie mènent à la zone d’activités de l’Étang Vignon.',
    about: {
      title: 'Du Cher à la Loire, sans passer par Tours',
      text: ['Entre la vallée du Cher et celle de la Loire, il n’y a que le plateau de Montlouis. Véretz rejoint Vouvray sans entrer dans l’agglomération tourangelle : on traverse la Loire à Montlouis, juste en face.'],
    },
    faq: [['Faut-il passer par Tours depuis Véretz ?', 'Non : on rejoint Montlouis-sur-Loire, puis on traverse la Loire juste en face de Vouvray. {km} km, environ {time}.']],
  },
  {
    slug: 'saint-martin-le-beau',
    town: 'Saint-Martin-le-Beau',
    lead: 'De Saint-Martin-le-Beau, l’atelier SOLAR CAR 37 est à {km} km, environ {time} : on longe la Loire par la rive gauche jusqu’à Montlouis, puis on la traverse vers Vouvray. Prix affichés, film garanti à vie, réservation en ligne.',
    intro: 'La rue de Tours puis la route de Montlouis mènent vers l’ouest ; la route de Saint-Aignan et les quais (quai Albert-Baillet, quai de la Loire, quai de la Gare) longent le fleuve jusqu’à Montlouis-sur-Loire. On traverse alors la Loire, et la route d’Amboise puis la route de Monnaie conduisent à l’atelier.',
    about: {
      title: 'Au fil de la rive gauche, jusqu’à Montlouis',
      text: ['Saint-Martin-le-Beau est au sud de la Loire, près du Cher. Le trajet suit la rive gauche du fleuve avant de le franchir juste en face de Vouvray : pas d’autoroute, pas d’agglomération à traverser.'],
    },
    faq: [['Où traverse-t-on la Loire depuis Saint-Martin-le-Beau ?', 'À Montlouis-sur-Loire, au bout des quais de la rive gauche, juste en face de Vouvray : {km} km en tout, environ {time}.']],
  },
  {
    slug: 'esvres',
    town: 'Esvres',
    lead: 'Depuis Esvres, sur l’Indre, l’atelier SOLAR CAR 37 est à {km} km, environ {time} : on remonte vers Tours, on prend l’A10 et on sort au bord de la Loire. Prix affichés, film nano-céramique garanti à vie, réservation en ligne.',
    intro: 'La rue de la Percaline et l’avenue de la République conduisent vers le nord jusqu’à l’A10. L’autoroute traverse l’agglomération et passe la Loire ; le quai de la Loire mène ensuite à Vouvray, et la route de Monnaie à la zone de l’Étang Vignon.',
    about: {
      title: 'De la vallée de l’Indre aux bords de Loire',
      text: ['Esvres est dans la vallée de l’Indre, au sud-est de Tours. Une fois sur l’A10, on ne la quitte qu’au bord de la Loire, rive droite, à quelques minutes de l’atelier : un trajet simple, même pour le premier créneau de {firstStart}.'],
    },
    faq: [['Quel est le trajet depuis Esvres ?', 'Vers le nord jusqu’à l’A10, puis l’autoroute jusqu’aux bords de Loire et le quai de la Loire vers Vouvray : {km} km, environ {time}.']],
  },
  {
    slug: 'langeais',
    town: 'Langeais',
    lead: 'L’atelier SOLAR CAR 37 n’est pas à Langeais : il est à Vouvray, à {km} km, environ {time} par l’A85 et l’A10. Prix affichés avant de partir, film nano-céramique garanti à vie, créneau réservé en ligne.',
    intro: 'Depuis la levée de la Loire, on rejoint l’A85, l’autoroute de la vallée de la Loire, vers Tours, puis l’A10, qui traverse l’agglomération et passe le fleuve. Le quai de la Loire mène ensuite à Vouvray, et la route de Monnaie à la zone de l’Étang Vignon.',
    about: {
      title: 'Du château de Langeais à Vouvray, par l’autoroute',
      text: ['Langeais et son château sont en aval de Tours, au bord de la Loire. L’autoroute fait l’essentiel du trajet : {time} sans bouchons, et une demi-journée en tout avec les deux heures de pose. Les prix sont ceux de la grille, sans supplément de distance.'],
    },
    faq: [['Combien de temps faut-il prévoir depuis Langeais ?', 'Environ {time} de route à l’aller, deux heures de pose, autant au retour : une demi-journée.']],
  },
  {
    slug: 'blois',
    withIncluded: true,
    town: 'Blois',
    title: 'Vitres teintées Blois : à {time} par l’A10 | SOLAR CAR 37',
    h1: 'Vitres teintées Blois : l’atelier est à {time} par l’A10',
    lead: 'L’atelier SOLAR CAR 37 n’est pas à Blois : il est à Vouvray, près de Tours, à {km} km, environ {time} sans bouchons, l’essentiel par l’A10. Si vous faites la route, c’est pour un film nano-céramique garanti à vie, des prix affichés avant de partir et un créneau réservé en ligne, rien que pour votre voiture.',
    intro: 'Depuis le quai Saint-Jean, l’avenue de Verdun, l’avenue des Déportés et le boulevard des Cités-Unies mènent à l’A10, direction Tours, que l’on suit sur une cinquantaine de kilomètres. On la quitte au nord de Tours, avant la Loire : la route de Vernou et la route de Villesetier traversent le plateau jusqu’à la route de Monnaie, qui descend vers la zone d’activités de l’Étang Vignon.',
    about: {
      title: 'Une demi-journée pour des vitres teintées',
      text: [
        'Aller, pose de deux heures, retour : environ {roundTrip} de route en tout, et la voiture repart le jour même. Le créneau est réservé à l’avance avec un acompte de {deposit} % : à votre arrivée, le poste est prêt.',
        'Les prix sont ceux de la grille ci-dessus, sans supplément de distance : vous savez avant de partir ce que vous paierez.',
      ],
    },
    faq: [
      ['Combien de temps faut-il prévoir depuis Blois ?', 'Environ {time} de route à l’aller, deux heures de pose, autant de route au retour : comptez une demi-journée. Le créneau est réservé à l’avance, votre voiture est prise à l’heure.'],
      ['Y a-t-il un atelier SOLAR CAR 37 à Blois ?', 'Non : l’atelier unique est à Vouvray (Indre-et-Loire), 395 rue des Entrepreneurs. Cette page donne le trajet et les prix aux conducteurs blésois qui font la route.'],
    ],
  },
  {
    slug: 'loches',
    withIncluded: true,
    town: 'Loches',
    lead: 'L’atelier SOLAR CAR 37 n’est pas à Loches : il est à Vouvray, à {km} km, environ {time} par la vallée de l’Indre et Tours. Si vous faites la route, c’est pour un film nano-céramique garanti à vie, des prix affichés et un créneau réservé en ligne.',
    intro: 'Depuis la cité royale, la route remonte la vallée de l’Indre vers le nord-ouest jusqu’à Esvres, puis rejoint l’agglomération tourangelle et la Loire ; le quai de la Loire mène ensuite à Vouvray, et la route de Monnaie à la zone de l’Étang Vignon.',
    about: {
      title: 'De la cité royale à Vouvray',
      text: ['Aller, pose de deux heures, retour : comptez une demi-journée, environ {roundTrip} de route en tout. Les prix sont ceux de la grille ci-dessus, sans supplément de distance.'],
    },
    faq: [
      ['Combien de temps faut-il prévoir depuis Loches ?', 'Environ {time} de route à l’aller, deux heures de pose, autant au retour : une demi-journée.'],
      ['Y a-t-il un atelier SOLAR CAR 37 dans le Lochois ?', 'Non : l’atelier unique est à Vouvray, 395 rue des Entrepreneurs. Cette page donne le trajet et les prix aux conducteurs du Lochois qui font la route.'],
    ],
  },
  {
    slug: 'angers',
    withIncluded: true,
    town: 'Angers',
    title: 'Vitres teintées Angers · garanties à vie | SOLAR CAR 37',
    kicker: 'Angers · {km} km · {time} par l’A85',
    h1: 'Vitres teintées Angers : à {time} par l’A85, un film garanti à vie',
    lead: 'Soyons clairs : l’atelier SOLAR CAR 37 n’est pas à Angers. Il est à Vouvray, près de Tours, à {km} km par l’A11 puis l’A85, environ {time} sans bouchons. Si vous faites la route, c’est pour des raisons précises : un film nano-céramique garanti à vie, des prix affichés avant de partir, et un créneau réservé en ligne pour votre seule voiture.',
    intro: 'Le trajet est presque entièrement autoroutier : l’A11 en sortant d’Angers, puis l’A85, l’autoroute de la vallée de la Loire, jusqu’à l’agglomération tourangelle. Quelques kilomètres de quais au bord de la Loire mènent ensuite à Vouvray, et la route de Monnaie à la zone de l’Étang Vignon.',
    about: {
      title: 'Une journée en Touraine, une voiture teintée au retour',
      text: [
        'Comptez environ {roundTrip} de route aller-retour, plus deux heures de pose : une journée bien remplie, ou une demi-journée si vous partez tôt pour le créneau de {firstStart}. Le créneau est réservé avec un acompte de {deposit} % : le poste vous attend.',
        'Les prix sont ceux de la grille ci-dessus, sans supplément de distance. Pendant la pose, Vouvray et ses caves sont à deux pas, Tours à {toursTime}.',
      ],
    },
    faq: [
      ['Pourquoi faire la route d’Angers jusqu’à Vouvray ?', 'Pour un film nano-céramique garanti à vie (film et pose), des prix connus avant de partir ({priceFrom} à {priceTo} pour le 3/4 arrière) et un créneau réservé en ligne. À vous de comparer avec un atelier plus proche : nous préférons que vous veniez en connaissance de cause.'],
      ['Y a-t-il un atelier SOLAR CAR 37 à Angers ?', 'Non : l’atelier unique est à Vouvray (Indre-et-Loire), 395 rue des Entrepreneurs. Cette page s’adresse aux conducteurs angevins prêts à faire {time} de route.'],
    ],
  },
];

// listed (distance, time, direction) on /zones-intervention/, without a page of their own
const LISTED = [
  'Lussault-sur-Loire', 'Rouziers-de-Touraine', 'Saint-Genouph', 'Charentilly', 'Saint-Roch', 'Villandry', 'Pernay', 'Chenonceaux', 'Druye',
  'Saint-Georges-sur-Cher', 'Ligueil', 'Contres', 'Richelieu', 'Saint-Aignan', 'Mer', 'Loudun',
];

/**
 * The town pages Google is asked to index (14 December 2026): the towns of the Tours area and the
 * larger towns within about 45 minutes, where people look for « vitres teintées » with the town's
 * name (Blois already ranks: « pose film solaire blois », position 2.4 in Search Console).
 *
 * The other towns have no page any more (16 December 2026): dozens of pages built on one model
 * are doorway pages for Google, they weighed on the whole site (Joué-lès-Tours 56th, Saint-Cyr
 * 59th), and hidden (noindex) they were still counted against the site by audits (« 18 pages
 * exclues de Google », Kerozia). Each is now a block of /zones-intervention/ (its trip: distance,
 * time, the route's own words, the itinerary), at /zones-intervention/#<slug>, and its old address
 * moves there (301, content/redirects.js). Their words below are kept: to give a town its page
 * back, add it here (and its address leaves the redirects by itself).
 */
const INDEXED = new Set([
  'Joué-lès-Tours',
  'Saint-Cyr-sur-Loire',
  'Saint-Pierre-des-Corps',
  'Saint-Avertin',
  'Chambray-lès-Tours',
  'La Riche',
  'Fondettes',
  'Ballan-Miré',
  'Montlouis-sur-Loire',
  'Amboise',
  'Loches',
  'Blois',
  'Vendôme',
  'Chinon',
]);

/**
 * The photo at the top of a town page: a real job of the workshop (its id in content/realisations.js),
 * told as such under the photo, never as a car of that town; never the job shown further down on the same
 * page, nor the photo of the towns next to it.
 */
const PHOTOS = {
  Amboise: 'porsche-panamera-vitres-teintees',
  'Ballan-Miré': 'bmw-m2-grise-vitres-feux-teintes',
  Blois: 'mercedes-c63-break-vitres-teintees',
  'Chambray-lès-Tours': 'porsche-panamera-vitres-teintees-arriere',
  Chinon: 'porsche-panamera-vitres-teintees',
  Fondettes: 'mercedes-a45-vitres-teintees',
  'Joué-lès-Tours': 'audi-a7-sportback-vitres-teintees',
  'La Riche': 'porsche-cayenne-coupe-vitres-teintees-34',
  Loches: 'mercedes-a45-vitres-teintees',
  'Montlouis-sur-Loire': 'porsche-cayenne-coupe-vitres-teintees',
  'Saint-Avertin': 'mercedes-c63-break-vitres-teintees',
  'Saint-Cyr-sur-Loire': 'audi-a7-sportback-vitres-teintees',
  'Saint-Pierre-des-Corps': 'bmw-m2-grise-vitres-feux-teintes',
  Vendôme: 'porsche-panamera-vitres-teintees-arriere',
};

/** where the towns without a page are told (16 December 2026) */
const ZONES_PATH = zonesPage.path;
/** the names of the map data have straight apostrophes (« Notre-Dame-d'Oé ») */
const curly = (name) => name.replace(/'/g, '’');
/** `href`: where a link to the town goes (its page, the page it was merged into, or its block of
 *  /zones-intervention/); `index`: a page of its own, in Google; `folded`: a block of
 *  /zones-intervention/ (`anchor`), its old page redirected there */
export const zones = [...PAGES, ...MORE]
  .filter((p) => data[p.town])
  .map((p) => {
    const index = !p.merged && INDEXED.has(p.town);
    const folded = !p.merged && !index;
    return { ...p, slug: `vitres-teintees-${p.slug}`, anchor: p.slug, href: p.merged || (folded ? `${ZONES_PATH}#${p.slug}` : `/vitres-teintees-${p.slug}/`), index, folded, head: PHOTOS[p.town], ...data[p.town], town: curly(p.town) };
  });
/** the towns that have a page of their own (Tours has none since 14 December 2026, the towns
 *  outside INDEXED none since 16 December 2026) */
export const zonePages = zones.filter((z) => z.index);
/** the old addresses of the folded towns' pages, for content/redirects.js */
export const zonesFolded = zones.filter((z) => z.folded).map((z) => ({ from: `/${z.slug}`, to: z.href }));
export const zonesListed = LISTED.filter((town) => data[town]).map((town) => ({ ...data[town], town: curly(town) }));
export const zonesDefaults = DEFAULTS;
