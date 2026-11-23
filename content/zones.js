import data from './zones-data.js';

/**
 * Local pages, one per nearby town: real road distance and route to the workshop (computed
 * by scripts/map/towns.py on the OpenStreetMap road network), the services and prices. They
 * are linked from the footer and from /zones-intervention/ — visible pages, no doorway pages.
 * To add a town: add it to TOWNS in scripts/map/towns.py, rerun it, then add it below: to
 * PAGES with its own account of the trip (a page), or to LISTED (a line on /zones-intervention/).
 */
export const zonesPage = {
  path: '/zones-intervention/',
  seo: {
    title: 'Zones d’intervention autour de Tours | SOLAR CAR 37, Vouvray',
    description:
      'Tours, Joué-lès-Tours, Amboise, Montlouis, Saint-Cyr… : distance et trajet jusqu’à l’atelier SOLAR CAR 37 de Vouvray (vitres teintées, detailing, phares).',
  },
  h1: 'Nos zones d’intervention',
  intro:
    'L’atelier est à Vouvray, au nord-est de Tours, dans la zone d’activités de l’Étang Vignon. Nos clients viennent de toute l’agglomération tourangelle et des communes voisines : voici, pour chacune, la distance par la route et le trajet jusqu’à l’atelier.',
};

// Towns with their own page: the eight largest communes around the workshop (more than 11 000
// inhabitants), each with its own account of the trip (`intro`). Facts only: the route comes from
// scripts/map/towns.py, the geography is that of the map. The smaller neighbouring villages,
// often closer still, are listed on /zones-intervention/ without a page of their own (a page per
// village would repeat the same text: Google treats such pages as doorway pages).
const PAGES = [
  [
    'tours',
    'Tours',
    'Depuis le centre de Tours, l’atelier est à l’est, en amont sur la Loire : on passe sur la rive droite, puis on longe le fleuve par le quai de la Loire, à travers Rochecorbon, jusqu’à Vouvray. L’atelier n’est pas dans le bourg mais au nord, dans la zone d’activités de l’Étang Vignon, sur la route de Monnaie.',
  ],
  [
    'joue-les-tours',
    'Joué-lès-Tours',
    'Deuxième ville d’Indre-et-Loire, Joué-lès-Tours est au sud-ouest de l’agglomération, de l’autre côté du Cher et de la Loire par rapport à Vouvray. Le plus simple est de rejoindre l’A10, qui traverse Tours du sud au nord et franchit les deux rivières, puis de suivre les bords de Loire, rive droite, jusqu’à Vouvray et la zone de l’Étang Vignon.',
  ],
  [
    'saint-cyr-sur-loire',
    'Saint-Cyr-sur-Loire',
    'Saint-Cyr-sur-Loire est, comme Vouvray, sur la rive droite de la Loire : le trajet ne traverse pas le fleuve. On suit les quais de la rive nord (quai de Portillon, quai Paul-Bert, quai de Marmoutier) puis le quai de la Loire, avant de monter vers le nord de Vouvray par la route de Monnaie.',
  ],
  [
    'saint-pierre-des-corps',
    'Saint-Pierre-des-Corps',
    'Entre Loire et Cher, juste à l’est de Tours, Saint-Pierre-des-Corps est l’une des communes les plus proches de l’atelier à vol d’oiseau : la Loire seule l’en sépare. Après le pont, le quai de la Loire mène à Vouvray, puis la route de Monnaie à la zone de l’Étang Vignon.',
  ],
  [
    'saint-avertin',
    'Saint-Avertin',
    'Saint-Avertin, au bord du Cher au sud-est de Tours, rejoint l’atelier par l’A10, qui passe le Cher puis la Loire, avant de longer la rive droite du fleuve jusqu’à Vouvray. L’atelier est au nord du bourg, dans la zone d’activités de l’Étang Vignon.',
  ],
  [
    'chambray-les-tours',
    'Chambray-lès-Tours',
    'Au sud de l’agglomération, Chambray-lès-Tours a l’A10 à sa porte, par l’avenue du Grand Sud : l’autoroute traverse Tours et passe la Loire, puis le quai de la Loire mène à Vouvray et la route de Monnaie à la zone de l’Étang Vignon.',
  ],
  [
    'montlouis-sur-loire',
    'Montlouis-sur-Loire',
    'Montlouis-sur-Loire fait face à Vouvray sur l’autre rive de la Loire : c’est, parmi ces communes, la plus proche de l’atelier. Une fois le fleuve franchi, la route d’Amboise puis la route de Monnaie conduisent à la zone d’activités de l’Étang Vignon, au nord du bourg de Vouvray.',
  ],
  [
    'amboise',
    'Amboise',
    'Depuis Amboise, on passe la Loire par le pont du Maréchal-Leclerc puis on file vers l’ouest par la route d’Amboise, sur la rive droite : on arrive à Vouvray sans passer par Tours. La route de Monnaie mène ensuite à la zone d’activités de l’Étang Vignon.',
  ],
];
/**
 * A town whose page is about window tinting first: Tours, the main market, where the search is
 * « vitres teintées Tours ». Its own title, heading, lead, what is included and questions. The
 * figures in braces come from content/pricing.js, content/booking.js and the town's own route
 * (src/templates/pages.js, zonePage): {km} road distance, {dir} where the workshop is, {from} /
 * {to} the rear package from the smallest to the largest car, {front} the front windows added,
 * {starts} the day's start times, {shadeMin} / {shadeMax}, {deposit} %, {move} and {notice} hours,
 * {vat}, {phone}. Copy written for this page alone: another town would get its own words, never
 * a copy of these (pages that differ by the town's name only are doorway pages for Google).
 */
const FOCUS = {
  Tours: {
    title: 'Vitres teintées Tours dès {from} · garanties à vie | SOLAR CAR 37',
    description: 'Vitres teintées pour Tours : atelier à {km} km (Vouvray), 3/4 arrière dès {from}, film nano-céramique garanti à vie, prix affichés et réservation en ligne.',
    kicker: 'Tours · atelier à {km} km',
    h1: 'Vitres teintées Tours : votre atelier est à {km} km, à Vouvray',
    lead: 'Vous cherchez où faire teinter vos vitres près de Tours ? L’atelier SOLAR CAR 37 est à {km} km du centre, {dir} de Tours, sur la rive droite de la Loire. Les prix sont affichés par type de voiture, le film nano-céramique est garanti à vie, et le créneau se réserve en ligne.',
    priceTitle: 'Prix des vitres teintées pour les conducteurs de Tours',
    priceIntro: 'Le prix dépend de la taille de la voiture et des vitres traitées, jamais de la teinte choisie. Film et pose compris.',
    includedTitle: 'Ce qui est compris dans le prix',
    included: [
      ['Un film nano-céramique, garanti à vie', 'C’est le seul film posé à l’atelier. Sans métal, il ne gêne ni le GPS, ni le téléphone, ni le télépéage, et sa teinte ne vire pas au violet. La garantie couvre le film et la pose.'],
      ['Deux heures, une voiture à la fois', 'La pose prend environ deux heures. Quatre créneaux par jour, du lundi au vendredi : {starts}. Votre voiture est la seule sur le poste.'],
      ['Six teintes au même prix', 'De {shadeMin} à {shadeMax} % de lumière transmise. La teinte se choisit ensemble à l’atelier, avec un conseil sur ce que la loi permet à l’avant.'],
      ['Un créneau réservé en ligne', 'Vous choisissez le jour et l’heure, et un acompte de {deposit} % bloque le créneau. Un empêchement ? Prévenez {move} h avant et le rendez-vous est déplacé.'],
    ],
    faq: [
      ['Combien coûtent des vitres teintées quand on vient de Tours ?', 'Le forfait 3/4 arrière (vitres latérales arrière et lunette) va de {from} à {to} selon la taille de la voiture ; les vitres avant ajoutent {front}. Ce sont des prix nets, film et pose compris ({vat}).'],
      ['Faut-il prendre rendez-vous ?', 'Oui : l’atelier reçoit une voiture par créneau. La réservation se fait en ligne, de {notice} h à six mois à l’avance, ou par téléphone au {phone}.'],
      ['Quelle garantie sur le film ?', 'Le film nano-céramique posé à l’atelier est garanti à vie, film et pose. Les conditions vous sont remises avec la facture ; en cas de souci, il suffit de revenir à Vouvray.'],
      ['Peut-on teinter les vitres avant ?', 'À l’avant, le pare-brise et les vitres latérales doivent laisser passer au moins 70 % de la lumière ; à l’arrière, la teinte est libre. Nous vous conseillons avant la pose, voiture sous les yeux.'],
    ],
  },
};

// listed (distance, direction) on /zones-intervention/, without a page
const LISTED = ['La Riche', 'Fondettes', 'Rochecorbon', 'Vernou-sur-Brenne', 'Monnaie', 'Parçay-Meslay'];

export const zones = PAGES.filter(([, town]) => data[town]).map(([slug, town, intro]) => ({ slug: `vitres-teintees-${slug}`, town, intro, focus: FOCUS[town] || null, ...data[town] }));
export const zonesListed = LISTED.filter((town) => data[town]).map((town) => ({ town, ...data[town] }));
