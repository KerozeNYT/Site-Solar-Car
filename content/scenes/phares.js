/**
 * Headlight page: the real pair of the Volvo XC90 (content/realisations.js), laid one over the other;
 * the hand passes, the milky plastic becomes clear (src/js/scenes/phares.js) and the road below lights
 * up. Prices: content/pricing.js; durations: content/booking.js.
 *
 * What is true, and stays so: nothing is drawn on the photo and nothing is erased from it. The road
 * and its light are drawn, outside the photo, and `caption` says it.
 */
export default {
  on: true,
  // painted on the road
  title: ['Rallumez', 'la route.'],
  legend: 'Voir le phare avant ou après la rénovation',
  before: { label: 'Avant', alt: 'Phare d’une Volvo XC90 avant rénovation : le plastique est voilé et jauni, le plafond de l’atelier s’y reflète comme un nuage' },
  after: { label: 'Après', alt: 'Le même phare après rénovation : on voit le réflecteur au fond, et le plafond de l’atelier s’y reflète en lignes nettes' },
  tapes: { pair: 'Les deux phares', ceramic: 'Avec céramique' },
  text: 'Ponçage, polissage et protection anti-UV, optiques en place. Pour les phares jaunis, ternes ou opaques.',
  cta: 'Devis rénovation de phares',
  // the job (a link to its page), then what is a photo and what is not
  job: 'Volvo XC90, phares rénovés à l’atelier.',
  caption: 'Deux vraies photos, recalées l’une sur l’autre. La route et le faisceau sont dessinés.',
};
