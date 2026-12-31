/** The still picture of each drawn scene, for scripts/scenes-fixes.mjs only (never sent to a visitor). */
import { lacquer, HOOD } from './vernis.js';
import { WIDE, PASS } from './capot.js';
import { TALL, TAPE, bandsOf, lampsOf, wideLook } from './forfaits.js';
import { SKINS, lookOf, sheet, stand } from './film.js';
import { along } from './stage.js';

export const fixes = {
  // the hood half polished: one wide pass in the middle
  async capot(shop, canvas, shape, w, h) {
    const hood = await shop.panel(canvas, shape === 'wide' ? WIDE : HOOD);
    for (const [dx, dy] of [[0, 0], [0.13, 0.03], [-0.1, -0.02]])
      for (let i = 0; i < 80; i++) {
        const [a, b] = [i, i + 1].map((j) => along(PASS, j / 80));
        hood.rub((a[0] + dx) * w, (a[1] + dy) * h, (b[0] + dx) * w, (b[1] + dy) * h, (shape === 'wide' ? 0.1 * h : 0.13 * w), w, h);
      }
    hood.draw(w, h, { uSlide: [0, 0.16] });
  },
  // the four finishes, the lamp on each of them
  async forfaits(shop, canvas, shape, w, h) {
    const wide = shape === 'wide';
    const panel = await shop.panel(canvas, wide ? wideLook(w, h) : TALL, { bands: 4 });
    panel.draw(w, h, { bands: bandsOf(wide), axis: wide ? 2 : 0, uTape: wide ? TAPE : 0, uLamp: [0, 0, 1, 0], lamps: lampsOf(panel, wide, [0.62, 0.45], w, h) });
  },
  // the violet film as it stands at rest: film.css lays this place (at) on the corner of the drawing,
  // and the size is that of the button of the scene. Drawn larger, then made smaller: clean edges
  async film(shop, canvas, shape, w, h) {
    const film = await sheet(shop.kit, canvas);
    const [x, y, size] = shape === 'wide' ? [0.79, 0.755, 0.267] : [0.8, 0.46, 0.6];
    film.draw(w * 1.5, h * 1.5, lookOf(w, h, x * w, y * h, size * w), stand(0.24), SKINS.violet);
  },
};

export async function draw(name, shape, w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const shop = await lacquer({ software: true, layers: 2 });
  await fixes[name](shop, canvas, shape, w, h);
  return canvas.toDataURL('image/webp', 0.8);
}
