/** Home page: the six services as six blades, one of them open (src/js/scenes/bandes.js) */
export default {
  on: true,
  // the blade open when the page arrives (0 = the first)
  first: 0,
  // in the order of the deck. The names, the prices, the sentences and the photos are those of the
  // services (content/site.js: name, short, heroPhoto; content/pricing.js); the cars come out of
  // their photo when scripts/decoupes.py has cut them out, otherwise the photo stays in its frame
  blades: ['vitres-teintees', 'feux-arriere-teintes', 'detailing-carrosserie', 'covering-dechromage', 'ciel-etoile', 'renovation-phares'],
  all: { label: 'Voir tous les tarifs', href: '/tarifs/' },
};
