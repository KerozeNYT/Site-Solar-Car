/** The still picture of each drawn scene, for scripts/scenes-fixes.mjs only (never sent to a visitor). */
import { lacquer, HOOD } from './vernis.js';
import { WIDE, PASS } from './capot.js';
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
};

export async function draw(name, shape, w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const shop = await lacquer({ software: true, layers: 2 });
  await fixes[name](shop, canvas, shape, w, h);
  return canvas.toDataURL('image/webp', 0.8);
}
