/** Covering page: a film that the hand lifts from a black panel (src/js/scenes/film.js).
 *  Only films really fitted by the workshop: each one is tied to its job (content/realisations.js),
 *  whose photo, car and text are shown under « La vraie ». Prices and quote terms: content/pricing.js. */
export default {
  on: true,
  title: 'Dessous, votre peinture est toujours là.',
  said: 'Simulation. ',
  touch: 'Le film suit votre doigt.',
  mouse: 'Le film suit votre main.',
  lift: 'Soulever le film',
  pick: 'Films déjà posés à l’atelier',
  // name, job, its photo, the words of the golden button; `at`: the part of the swatch seen when it is
  // closed (0 left, 1 right). The swatches (public/img/scenes/film-<id>.webp) are cut in real photos
  // of the same jobs, not retouched. `focus`: the part of the photo framed, when it is not the job's own.
  films: [
    { id: 'violet', name: 'Violet brillant', job: 'bmw-m2-violet', photo: 'bmw-m2-covering-violet', quote: 'Devis covering violet brillant', at: 0.28 },
    { id: 'or', name: 'Or chromé', job: 'bmw-or-chrome', photo: 'bmw-covering-or-chrome', focus: '50% 60%', quote: 'Devis covering or chromé', at: 0.42 },
    { id: 'kaki', name: 'Vert kaki mat', job: 'audi-a6-allroad', photo: 'audi-a6-allroad-covering-kaki', quote: 'Devis covering vert kaki mat', at: 0.82 },
    { id: 'noir', name: 'Noir satiné', job: 'mclaren-720s', photo: 'mclaren-720s-covering-noir-satine-34', quote: 'Devis covering noir satiné', at: 0.66 },
    { id: 'orange', name: 'Filets orange', job: 'mercedes-classe-a', photo: 'mercedes-classe-a-covering', quote: 'Devis filets orange', at: 0.62 },
  ],
  real: 'La vraie',
  seen: 'Vraie photo de l’atelier',
  more: 'Voir la réalisation',
  // said right after the promise of the title: what it depends on (the words of the page's own
  // questions and of the guide « covering ou peinture »)
  note: 'Le film se retire à chaud. La teinte d’origine réapparaît, à condition que la peinture ait été saine au moment de la pose. Écaillée, refaite récemment ou fragile, elle peut s’abîmer à la dépose : nous la contrôlons avant de proposer un covering.',
};
