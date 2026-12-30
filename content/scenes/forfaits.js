/** Detailing page: the same lacquer in four finishes, one per package (src/js/scenes/forfaits.js).
 *  The packages themselves: content/sections/detailing-carrosserie.js; their prices: content/pricing.js */
export default {
  on: true,
  title: 'Quatre forfaits, quatre reflets.',
  // the second line of the same title
  sub: 'Du nettoyage en profondeur à la céramique.',
  said: 'Simulation. ',
  touch: 'La lampe suit votre doigt.',
  mouse: 'La lampe suit votre main.',
  // on the golden tapes of a phone: a few words, the price follows
  tapes: { essentiel: ['Essentiel', 'Sans polissage'], eclat: ['Éclat', 'Une étape'], correction: ['Correction', 'Plusieurs étapes'], signature: ['Signature', 'Et céramique'] },
  // the package shown first
  first: 'eclat',
  // what the picture shows and what it does not promise
  note: 'Un vernis noir, le même partout. À chaque forfait, il garde moins de rayures. Une rayure qui accroche l’ongle, elle, reste souvent : on vous le dit avant de commencer.',
};
