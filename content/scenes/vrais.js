/** Home page, after the drawn hood: a real headlight under the same ceiling, milky then clear while the
 *  page scrolls (src/js/scenes/vrais.js), then three real jobs, whole, as they were photographed. */
export default {
  on: true,
  title: 'Celui-ci est vrai.',
  // {prix}: « 79 € les deux phares » (content/pricing.js), shortened
  text: 'Volvo XC90, phares rénovés à l’atelier. {prix}.',
  said: 'Deux vraies photos, recalées l’une sur l’autre.',
  cta: { label: 'Voir la rénovation de phares', href: '/renovation-phares/' },
  // the pair of the headlight page (public/img/scenes/phares-avant-*, phares-apres-*)
  before: 'Phare d’une Volvo XC90 avant rénovation : le plastique est voilé et jauni',
  after: 'Le même phare après rénovation : le réflecteur se voit au fond, le plafond hexagonal de l’atelier se reflète en lignes nettes',
  // jobs of content/realisations.js, none of them on the deck above (content/scenes/bandes.js); the
  // photo is the first one of the job, or the one named here. Another job: name its photo in JOBS
  // (scripts/decoupes.py), which writes its small version for phones
  jobs: [{ id: 'bmw-m2-noire' }, { id: 'mercedes-c63-break' }, { id: 'audi-a6-allroad' }],
  // three more, said in one line of text under the photos (jobs of content/realisations.js)
  also: ['mclaren-720s', 'porsche-panamera', 'volvo-xc90-renovation-phares'],
  ask: 'Demander une prestation similaire',
  all: { label: 'Voir toutes les réalisations', href: '/realisations/' },
};
