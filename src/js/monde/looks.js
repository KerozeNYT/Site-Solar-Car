/*
 * What a covering film looks like on the car, and the detailing played step by step.
 */
import { films, byId } from '../../../content/films/index.js';
import { FINISHES } from '../../../content/covering.js';

const METAL = { metallic: 0.55, pearl: 0.18 };
// short names used by the scenes: references of the workshop's colour chart (content/films)
const NAMED = { gloss: '3m-2080-g363', satin: '3m-2080-s363', matte: '3m-2080-m13', mirror: '3m-2080-hg378', first: '3m-2080-m21' };

/** the material of a film: colour, finish, effect ('stock', or a name of PAINTS: unchanged) */
export function filmLook(id) {
  if (!id || typeof id !== 'string') return id;
  const f = byId.get(NAMED[id] || id);
  if (!f) return id;
  const F = FINISHES[f.finish] || FINISHES.gloss;
  return {
    id: f.id,
    color: f.preview,
    roughness: F.roughness,
    metalness: Math.max(0, ...f.effects.map((e) => METAL[e] || 0), f.visual.metal || 0),
    coat: F.clearcoat,
    coatRough: F.clearcoatRoughness,
  };
}
export { films, byId, FINISHES };

export const WASH = [
  ['Avant', 'Poussière, film routier, micro-rayures : l’état du véhicule est relevé sous la lumière.'],
  ['Mousse', 'Le prélavage à la mousse décolle les salissures sans frotter.'],
  ['Rinçage', 'La saleté part avec l’eau, avant tout contact avec le vernis.'],
  ['Décontamination', 'Les particules ferreuses incrustées réagissent et se dissolvent.'],
  ['Rinçage final', 'Une surface nue et saine, prête à être corrigée.'],
  ['Polissage', 'Les micro-rayures s’effacent, le vernis retrouve sa profondeur.'],
  ['Protection', 'La protection se pose : la lumière glisse, l’eau perle.'],
];

/** plays the steps one after the other; `onStage(n)` as each one is reached */
export function washRun(d, onStage) {
  const w = d.world;
  let shown = -1;
  w.fx.washIn = 0; // the clean car gives way to the dirty one in a dissolve
  const T = [0, 1.6, 3.4, 5.2, 6.8, 9.6, 11.4]; // the second each step is reached
  w.tween('wash', 0, T[T.length - 1] + 0.6, T[T.length - 1] + 0.6, (t) => {
    let i = 0;
    while (i < T.length - 1 && t >= T[i + 1]) i++;
    const k = i >= T.length - 1 ? 6 : i + Math.min(1, (t - T[i]) / (T[i + 1] - T[i]));
    w.fx.wash = w.fxT.wash = d.S.stage = Math.max(0.05, k);
    const n = Math.min(6, Math.floor(k + 0.04));
    if (n !== shown) onStage?.((shown = n));
  });
}
