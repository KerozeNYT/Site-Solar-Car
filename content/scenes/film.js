/** Covering page: a film that the finger lifts from a black panel (src/js/scenes/film.js).
 *  Only films really fitted by the workshop: each one is tied to its job (content/realisations.js),
 *  whose photo, car and text are shown under « La vraie ». Prices: content/pricing.js. */
export default {
  on: true,
  title: 'Dessous, votre peinture est toujours là.',
  said: 'Simulation. ',
  touch: 'Le film suit votre doigt.',
  mouse: 'Le film suit votre main.',
  lift: 'Soulever le film',
  pick: 'Films déjà posés à l’atelier',
  // name, job, its photo; `at`: the part of the swatch seen when it is closed (0 left, 1 right).
  // The swatches (public/img/scenes/film-<id>.webp) are cut in these same photos, not retouched.
  films: [
    { id: 'violet', name: 'Violet brillant', job: 'bmw-m2-violet', photo: 'bmw-m2-covering-violet', at: 0.28 },
    { id: 'or', name: 'Or chromé', job: 'bmw-or-chrome', photo: 'bmw-covering-or-chrome', at: 0.42 },
    { id: 'kaki', name: 'Vert kaki mat', job: 'audi-a6-allroad', photo: 'audi-a6-allroad-covering-kaki', at: 0.82 },
    { id: 'noir', name: 'Noir satiné', job: 'mclaren-720s', photo: 'mclaren-720s-covering-noir-satine-34', at: 0.66 },
    { id: 'orange', name: 'Filets orange', job: 'mercedes-classe-a', photo: 'mercedes-classe-a-covering', at: 0.62 },
  ],
  real: 'La vraie',
  seen: 'Vraie photo de l’atelier',
  quote: 'Devis pour ce film',
  more: 'Voir la réalisation',
  // said right after the promise of the title: what it depends on
  note: 'Sur une peinture d’origine en bon état, la dépose se fait en principe proprement. Refaite, écaillée ou fragile, la peinture peut s’abîmer : nous vérifions son état avant toute pose.',
};
