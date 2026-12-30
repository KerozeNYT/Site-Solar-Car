/**
 * The drawn scenes of the pages, by the name in `data-scene`. Each module exports
 * `start(section, { software, calm })`; it is loaded when its section is about two screens away. If
 * it throws, the section keeps its still picture (class « is-still »).
 *
 * `software`: tests without a graphics card (?logiciel in the address). `calm`: less motion or less
 * data asked; only the scenes that the hand drives (`data-scene-hand` on the section) are then
 * started, and they move nothing by themselves.
 */
export const SCENES = {
  capot: () => import('./capot.js'),
  forfaits: () => import('./forfaits.js'),
  teinte: () => import('./teinte.js'),
  photo: () => import('./photo.js'),
  phares: () => import('./phares.js'),
  ciel: () => import('./ciel.js'),
  film: () => import('./film.js'),
  bandes: () => import('./bandes.js'),
  vrais: () => import('./vrais.js'),
  fin: () => import('./fin.js'),
};
