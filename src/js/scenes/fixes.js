/** The still picture of each drawn scene, for scripts/scenes-fixes.mjs only (never sent to a visitor). */
import { lacquer } from './vernis.js';
import { bodywork } from './carrosserie.js';
import { shotFor } from './capot.js';
import { TALL, TAPE, bandsOf, lampsOf, wideLook } from './forfaits.js';
import { along } from './stage.js';

export const fixes = {
  // the hood half polished: one wide pass in the middle
  async capot(shop, canvas, shape, w, h) {
    const car = (await bodywork({ software: true, layers: 2 })).car(canvas);
    car.look(shotFor(w, h, 1), w, h);
    for (let i = 0; i < 40; i++) car.rub(...[i, i + 1].flatMap((j) => along([[0.1, 2.5], [0.14, 2.1], [0.02, 1.6], [0.1, 1.0]], j / 40)), 0.4);
    car.draw(w, h, { uLed: 1.5 });
  },
  // the four finishes, the lamp on each of them
  async forfaits(shop, canvas, shape, w, h) {
    const wide = shape === 'wide';
    const panel = await shop.panel(canvas, wide ? wideLook(w, h) : TALL, { bands: 4 });
    panel.draw(w, h, { bands: bandsOf(wide), axis: wide ? 2 : 0, uTape: wide ? TAPE : 0, uLamp: [0, 0, 1, 0], lamps: lampsOf(panel, wide, [0.62, 0.45], w, h) });
  },
};

export async function draw(name, shape, w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  await fixes[name](name === 'capot' ? null : await lacquer({ software: true, layers: 2 }), canvas, shape, w, h);
  return canvas.toDataURL('image/webp', 0.8);
}
