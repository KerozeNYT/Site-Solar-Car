/** Home page: the six services, one of them open (src/js/scenes/bandes.js). Six bands lying down on a
 *  phone, six blades standing on a computer. */
export default {
  on: true,
  // the one open when the page arrives (0 = the first)
  first: 0,
  // In the order of the deck: black, blue, gold, red, white, so that each one stands out. The names,
  // the prices and the sentences are those of the services (content/site.js, content/pricing.js). The
  // photo is the one that opens the page of the service (`heroPhoto`): it becomes that page. `photo`:
  // another real photo of the workshop. Each is cut out by scripts/decoupes.py; a photo that is not
  // stays in its frame.
  blades: [
    { slug: 'vitres-teintees' },
    { slug: 'ciel-etoile' },
    // (the McLaren of that page waits for the owner's word before it is shown in large here)
    { slug: 'covering-dechromage', photo: 'bmw-covering-or-chrome' },
    { slug: 'detailing-carrosserie', photo: 'porsche-911-detailing' },
    // (black lights on a white car: seen at once; on the black Cayenne of that page, they are not)
    { slug: 'feux-arriere-teintes', photo: 'peugeot-206-feux-arriere-fonces' },
    // (standing, it leaves the names of the two blades before it in view: `part`, its width, in widths
    // of the open blade; `sol`, the height of its foot)
    { slug: 'renovation-phares', part: 1.03, sol: 0.65 },
  ],
  // beside the title, then under the deck
  where: 'Atelier à Vouvray, près de Tours. Devis gratuit.',
  said: 'Nos réalisations, voitures détourées',
  all: { label: 'Voir tous les tarifs', href: '/tarifs/' },
  // the visitor's car, said here or on another page (docs/SCENES.md): its price takes the place of
  // {prix}, on the band of the windows too, and the second sentence shows
  car: 'Vitres arrière de [votre voiture](/guides/prix-vitres-teintees-tours/#modeles) : [{prix}](rear).',
  sure: 'Prix confirmé à l’atelier.',
};
