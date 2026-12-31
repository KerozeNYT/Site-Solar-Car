/** Starlight page: the roof of a real car under a dark veil, opened by the hand (src/js/scenes/ciel.js).
 *  Three skies are photos of the workshop (content/realisations.js), whose stars were read one by one
 *  (scripts/etoiles.py); the fourth is the visitor's. Prices: content/pricing.js */
export default {
  on: true,
  title: 'Chaque étoile, une fibre.',
  // under the title, while the veil is there: the photo below it is the real one, untouched
  said: 'Vraie photo.',
  touch: 'Votre doigt lève le voile.',
  mouse: 'Votre main lève le voile.',
  // tall, wide: the part of the photo shown (object-position) on a phone, on a wide screen
  skies: [
    { id: 'multicolore', photo: 'audi-s1-ciel-etoile', name: 'Multicolore', tall: '50% 0%', wide: '50% 24%' },
    { id: 'violet', photo: 'audi-s1-ciel-etoile-violet', name: 'Violet', tall: '50% 0%', wide: '50% 22%' },
    { id: 'bleu', photo: 'bmw-serie-2-ciel-etoile-habitacle', name: 'Bleu', tall: '100% 0%', wide: '50% 12%' },
  ],
  own: { name: 'Le vôtre', said: 'Simulation.', on: 'Toit de l’Audi S1.', count: 'Nombre d’étoiles', tint: 'Couleur des étoiles' },
  tape: ['Posé', 'selon la voiture'],
  free: 'Devis gratuit, réponse sous 48 h ouvrées.',
  on3d: 'Voir en 3D',
  // the 3D configurator (src/templates/sims.js), folded under the scene
  fold: { title: 'Voir votre ciel en 3D', text: 'Dans l’habitacle d’une Porsche, avec le scintillement, les étoiles filantes et les constellations.' },
};
