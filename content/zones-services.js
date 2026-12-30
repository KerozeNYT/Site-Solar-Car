/**
 * The other services of the workshop, told on each town page (content/zones.js, zonePage in
 * src/templates/pages.js), added on 14 December 2026: a town page was about window tinting only.
 *
 * Each page tells three of the seven services below, in its own words: the three, their order, the
 * wording of each (four versions) and the heading change from one town to the next (`pick`), and
 * the opening sentence depends on the trip (a town next door, half an hour away, or farther). The
 * page's own words stay its lead, trip and questions (content/zones.js): this block only makes
 * sure each town page also names the other services, with their prices when they are published.
 *
 * Facts only from content/pricing.js, content/booking.js, content/site.js and the service pages:
 * prices come in as words in braces, filled in by the page with the town's figures:
 *   {town} {ofTown} (« de Tours », « d’Amboise ») {time} {km} · {lights} a pair of tinted lights ·
 *   {headlights} the two headlights · {headlightsCeramic} the ceramic option · {starlight} the
 *   starlight range · {irise} / {athermique} the windshield films.
 * Paragraphs accept [links](/path/), to guides only: the heading of each service already links to
 * its page.
 */

/** the services told on town pages: the page they link to, their name in a heading (first word
 *  capitalised by the page) and four ways to tell them */
export const services = [
  {
    slug: 'feux-arriere-teintes',
    href: '/feux-arriere-teintes/',
    name: 'feux arrière teintés',
    texts: [
      'Des feux arrière teintés pour accorder l’arrière de la voiture aux vitres : un vinyle fumé, 50 % ou 80 %, découpé à la forme de chaque optique, pour {lights} la paire. Ils se réservent en ligne avec les vitres, une heure de plus sur le même rendez-vous.',
      'Venir {ofTown} pour les vitres, c’est aussi l’occasion de foncer les feux arrière : {lights} la paire, en fumé 50 % ou 80 %. Vitres et feux le même jour, comptez trois heures en tout, et vous repartez avec la voiture le jour même.',
      'Feux arrière teintés : un film fumé qui assombrit les optiques sans les remplacer, {lights} la paire. Avant de choisir la teinte, notre [guide sur les feux teintés et la loi](/guides/feux-teintes-legal/) fait le point sur ce qui est permis.',
      'Pour un arrière plus sombre et plus homogène, l’atelier pose aussi des feux arrière teintés : {lights} la paire, en vinyle fumé 50 % ou 80 %, une heure de pose par paire, réservable en ligne avec les vitres.',
    ],
  },
  {
    slug: 'renovation-phares',
    href: '/renovation-phares/',
    name: 'rénovation de phares',
    texts: [
      'Des phares jaunis ou opaques ? La rénovation retire la couche oxydée par ponçage, polit l’optique jusqu’à la transparence et la protège des UV : {headlights} les deux phares, option céramique {headlightsCeramic}.',
      'Les optiques en polycarbonate jaunissent avec le soleil et les années. Plutôt que de remplacer les blocs, la rénovation leur rend leur clarté pour {headlights} les deux, le plus souvent sans démonter les phares.',
      'Rénovation de phares pour les conducteurs {ofTown} : ponçage, polissage et protection anti-UV, {headlights} les deux phares. Des optiques très opacifiées peuvent être signalées au contrôle technique : mieux vaut s’en occuper avant.',
      'Un faisceau plus net et une face avant qui rajeunit : la rénovation des phares coûte {headlights} les deux, et une protection céramique peut s’y ajouter ({headlightsCeramic}). Notre [guide des phares jaunis](/guides/phares-jaunis-renovation/) explique d’où vient le voile.',
    ],
  },
  {
    slug: 'ciel-etoile',
    href: '/ciel-etoile/',
    name: 'ciel étoilé',
    texts: [
      'Un ciel étoilé en fibre optique dans le pavillon, de {starlight} selon la voiture et les options, utilitaires sur devis. Composez-le dans le simulateur 3D (densité, couleurs, constellation), puis envoyez la configuration depuis {town}.',
      'Chaque étoile est la pointe d’une fibre optique, insérée une à une dans le ciel de toit d’origine. Comptez {starlight} ; tout ce qu’il faut savoir avant le devis est dans notre [guide du ciel étoilé en voiture](/guides/ciel-etoile-voiture/).',
      'Pour l’habitacle, l’atelier pose des ciels étoilés, de la citadine au SUV : de {starlight}, prix fixé sur devis. La pose demande de déposer le ciel de toit, la date se convient donc ensemble.',
      'Envie d’un plafond étoilé ? Des centaines de points lumineux dans le pavillon, sans spot apparent, à l’intensité réglable : de {starlight}. Le [guide du ciel étoilé](/guides/ciel-etoile-voiture/) répond aux questions les plus fréquentes.',
    ],
  },
  {
    slug: 'detailing-carrosserie',
    href: '/detailing-carrosserie/',
    name: 'detailing',
    texts: [
      'Le detailing remet une carrosserie en valeur : lavage et décontamination, polissage contre les micro-rayures, puis protection, selon le forfait (Essentiel, Éclat, Correction ou Signature céramique). À partir de {detailing}, devis gratuit.',
      'Une peinture terne, couverte d’hologrammes au soleil ? Le polissage efface les micro-rayures, la protection céramique scelle le résultat. Le detailing commence à {detailing}, et le devis se fait voiture sous les yeux, à {time} {ofTown}.',
      'Avant une revente, ou pour retrouver l’éclat du neuf : le forfait Éclat, à partir de {eclat}, ajoute un polissage en une étape au lavage complet. Notre [guide polissage, lustrage ou céramique](/guides/polissage-ceramique-cire/) aide à choisir.',
      'Detailing carrosserie : inspection de la peinture sous éclairage, décontamination, correction panneau par panneau, protection. Jantes, joints et vitrages sont traités avec le même soin. De {detailing} à {signature} en prix de départ, selon le forfait.',
    ],
  },
  {
    slug: 'covering-dechromage',
    href: '/covering-dechromage/',
    name: 'covering',
    texts: [
      'Le covering change la couleur d’une voiture sans la repeindre : un film adhésif posé panneau par panneau, en brillant, satiné, mat ou carbone. Les nuanciers de six marques de films sont à l’atelier ; un covering complet commence à {covering}.',
      'Un toit noir, des coques de rétroviseurs contrastées ou toute la carrosserie : le covering se fait en partie ou en totalité, et se retire par un professionnel. Une McLaren 720S en noir satiné et une BMW M2 violette sont passées à l’atelier.',
      'Covering pour les conducteurs {ofTown} : choix du film sur échantillon, à la lumière du jour, puis pose à l’atelier de Vouvray. Le prix dépend du véhicule, des surfaces et du film ; notre [guide du prix d’un covering](/guides/covering-voiture-prix/) donne les repères.',
      'Changer de couleur sans toucher à la peinture d’origine : le film de covering se pose dessus et se retire quand vous voulez changer. Complet, à partir de {covering}, ou partiel, sur devis.',
    ],
  },
  {
    slug: 'dechromage',
    href: '/dechromage/',
    name: 'déchromage',
    texts: [
      'Le déchromage passe au noir les pièces chromées (calandre, entourages de vitres, baguettes) avec un film brillant, satiné ou mat, sans remplacer les pièces. À partir de {dechromage}, selon les chromes de votre voiture.',
      'Des chromes qui alourdissent la ligne ? Le déchromage les habille d’un film noir : une silhouette plus sobre, qui s’accorde avec des vitres teintées. Seules les pièces réellement chromées sont concernées ; le prix commence à {dechromage}.',
      'Déchromage pour les conducteurs {ofTown} : entourages de vitres, calandre, baguettes, chaque pièce chromée est recouverte d’un film noir. Il se combine avec un covering partiel ou complet, et commence à {dechromage}.',
      'Pour une voiture sombre de bout en bout : vitres teintées, feux fumés et chromes passés au noir. Le déchromage garde les pièces d’origine sous le film ; il commence à {dechromage}, selon les pièces à habiller.',
    ],
  },
  {
    slug: 'pare-brise-irise',
    href: '/pare-brise-irise/',
    name: 'pare-brise irisé',
    texts: [
      'Le pare-brise irisé, ou film caméléon, renvoie des reflets colorés qui changent avec l’angle : bleu-violet, bleu, jaune doré ou rouge, pour {irise} posé. La loi demande 70 % de lumière à l’avant : nous en parlons avant la pose.',
      'Un film transparent posé à l’intérieur du pare-brise, aux reflets colorés selon l’angle : c’est le pare-brise irisé, {irise}, à réserver en ligne avec les vitres, sur le même rendez-vous de deux heures.',
      'Pare-brise irisé pour les conducteurs {ofTown} : {irise} pose comprise, en quatre couleurs. Une BMW M2 grise passée à l’atelier en porte un, aux reflets bleus et violets : les photos sont sur la page.',
      'Côté pare-brise, l’atelier pose un film irisé à effet caméléon ({irise}) ou un film athermique sans reflet coloré ({athermique}). Les deux comptent dans la règle des 70 % à l’avant : nous vous conseillons avant de choisir.',
    ],
  },
];

/** the heading of the block: {a} {b} {c} are the three services told, in order */
export const headings = [
  '{A}, {b} et {c} pour les conducteurs {ofTown}',
  'Vitres teintées, mais aussi {a}, {b} et {c}',
  'Aussi à l’atelier pour {town} : {a}, {b} et {c}',
  'Au-delà des vitres : {a}, {b} et {c}',
];

/** the opening sentence, by the length of the trip */
export const openings = {
  // up to 15 minutes
  near: [
    'L’atelier de Vouvray est à {time} {ofTown} : il s’occupe aussi du reste de la voiture.',
    'À {km} km de route, l’atelier ne fait pas que les vitres. Trois exemples :',
    'Les conducteurs {ofTown} ont l’atelier à {time} : autant savoir tout ce qu’il propose.',
  ],
  // 16 to 35 minutes
  mid: [
    'À {time} de route {ofTown}, l’atelier pose aussi d’autres films et soigne la carrosserie.',
    'Les vitres ne sont qu’une partie du travail de l’atelier. Pour les conducteurs {ofTown}, à {time} :',
    'Vous faites {km} km jusqu’à Vouvray ? Plusieurs prestations peuvent se chiffrer sur la même demande de devis.',
  ],
  // more than 35 minutes
  far: [
    'Avec {time} de route depuis {town}, autant regrouper : dites-nous dans votre demande tout ce que vous envisagez, les prestations se chiffrent ensemble et la date se fixe en conséquence.',
    'Depuis {town}, le trajet compte : les feux arrière teintés, par exemple, se posent pendant le même rendez-vous que les vitres. Les autres prestations de l’atelier :',
    '{km} km séparent {town} de l’atelier : avant de venir, voyez ce qui peut se faire le même jour ou sur le même devis.',
  ],
};

/** all the ways to pick three services of seven (35), in a fixed order */
const trios = [];
for (let a = 0; a < services.length; a++) for (let b = a + 1; b < services.length; b++) for (let c = b + 1; c < services.length; c++) trios.push([a, b, c]);

/**
 * What town n° `i` (its place in the list of town pages) tells: { heading, opening, items: [{ slug,
 * href, name, text }] }, words in braces still to fill. Consecutive towns get different trios (13
 * and 35 have no common factor, so the first 35 towns get 35 different trios), and a trio that
 * comes back on a later town is told in other words and another order.
 */
export function pick(i, minutes) {
  const round = Math.floor(i / trios.length);
  const trio = trios[(i * 13) % trios.length];
  const order = [0, 1, 2].map((k) => trio[(k + i + round) % 3]);
  const items = order.map((s, k) => {
    const x = services[s];
    return { slug: x.slug, href: x.href, name: x.name, text: x.texts[(i + k + round) % x.texts.length] };
  });
  const group = minutes <= 15 ? openings.near : minutes <= 35 ? openings.mid : openings.far;
  return {
    heading: headings[(i + round) % headings.length],
    opening: group[(i + round) % group.length],
    items,
  };
}
