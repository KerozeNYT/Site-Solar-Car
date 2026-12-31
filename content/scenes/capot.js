/** Home page: the black car in the dark, whose hood is polished by the thumb (src/js/scenes/capot.js) */
export default {
  on: true,
  title: 'Ce noir est un capot.',
  // the finger of a phone, the hand on a computer
  dull: { thumb: 'Les lavages l’ont rayé. Passez le pouce dessus.', hand: 'Les lavages l’ont rayé. Passez la souris dessus.' },
  // who polished it; `itself` also goes under the still picture (less motion asked, no graphics card)
  done: { thumb: 'Votre pouce vient de le polir.', hand: 'Votre main vient de le polir.', itself: 'Il vient d’être poli.' },
  still: 'Rayé sur les bords, poli au milieu.',
  // (scratches gone: what the « Correction » package does, content/pricing.js)
  after: 'Nous le faisons sur votre voiture : forfait Correction, dès {prix}.',
  cta: { label: 'Voir les quatre forfaits', href: '/detailing-carrosserie/' },
  // (the full credit is on /mentions-legales/)
  credit: { text: 'Voiture : Unn Tech, CC BY 4.0, adaptée', url: 'https://sketchfab.com/3d-models/audi-a5-sportback-s-line-2021-aa9b8d495d324fa1adfe6eab519e21a9' },
};
