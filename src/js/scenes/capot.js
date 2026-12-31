/**
 * Home page: a black car in the dark, its daytime lights on. The visitor scrolls: the camera rises
 * over the hood, the hexagon ceiling of the workshop goes on from the windscreen to the nose, and
 * shows a dull, scratched paint. The thumb that scrolls the page polishes what it touches.
 *
 * A mouse polishes where it goes; the wheel and the keyboard draw a pass of their own. Two thirds of
 * the way, what is left finishes by itself. The page always scrolls normally. Without a graphics
 * card, or with less motion asked: the still picture.
 */
import { bodywork } from './carrosserie.js';
import { along, clamp, followHand, onDemand, phone, smooth } from './stage.js';

/** two places for the camera, in front of the lights then over the hood: a tall frame, a wide one */
export const TALL = {
  face: { cam: [0.35, 1.15, 5.4], target: [0, 0.75, 1.9], focal: 2.3, shift: [0, -0.16] },
  hood: { cam: [0.46, 2.5, 3.45], target: [0.03, 0.88, 1.68], focal: 2.12, shift: [0, -0.1] },
};
export const WIDE = {
  face: { cam: [1.0, 1.05, 5.7], target: [0, 0.78, 1.9], focal: 2.5, shift: [0.34, -0.16] },
  hood: { cam: [1.15, 2.3, 3.75], target: [0.05, 0.9, 1.55], focal: 2.05, shift: [0.36, -0.06] },
};
/** the pass drawn when nothing but the wheel or a key moves the page: x, z on the hood, in metres */
export const PASS = [[0.62, 2.3], [0.12, 2.36], [-0.5, 2.16], [-0.62, 1.94], [0, 1.96], [0.62, 1.84], [0.66, 1.56], [0.05, 1.62], [-0.6, 1.5], [-0.62, 1.24], [0, 1.26], [0.6, 1.2]];

const mix = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
/** the camera between its two places; on a tablet held upright the car is a little smaller, for the words */
export const shotFor = (w, h, k) => {
  const [a, b] = Object.values(w >= h ? WIDE : TALL);
  const s = between(a, b, k);
  return w < h ? { ...s, focal: s.focal * clamp(h / w / 1.75, 0.74, 1) } : s;
};
export const between = (a, b, k) => ({ cam: mix(a.cam, b.cam, k), target: mix(a.target, b.target, k), focal: a.focal + (b.focal - a.focal) * k, shift: mix(a.shift, b.shift, k) });

export async function start(sec, { software = false } = {}) {
  const shop = await bodywork({ software, layers: phone() ? 1 : 2 });
  if (!shop) throw new Error('no graphics card');
  const stage = sec.querySelector('.capot__stage');
  const canvas = sec.querySelector('canvas');
  const lines = [...sec.querySelectorAll('.capot__line')];
  const wide = matchMedia('(min-aspect-ratio: 1/1)');
  const car = shop.car(canvas);

  let t = -1; // screens scrolled since the scene is in place
  let lamps = 0; // when the lights went on
  let drawn = 0; // how far the pass of the wheel went
  let touched = 0; // how much the hand itself polished, in metres
  let last = [0.1, 1.8];
  let done = 0; // when the rest finished by itself
  let sway = [0, 0]; // the camera follows the mouse a little
  const hand = followHand(
    (x0, y0, x1, y1, how) => {
      if (t < 0.12 || t > 1.7) return;
      const a = car.under(x0 / view.w, y0 / view.h);
      const b = car.under(x1 / view.w, y1 / view.h);
      if (!a || !b || (!a[2] && !b[2])) return;
      touched += Math.hypot(b[0] - a[0], b[1] - a[1]);
      last = b;
      car.rub(a[0], a[1], b[0], b[1], how === 'touch' ? 0.23 : 0.17);
    },
    () => view.wake()
  );
  const wheel = () => {
    const to = clamp((t - 0.42) / 0.75);
    if (touched > 0.05 || to <= drawn) return;
    const n = Math.ceil((to - drawn) * 90);
    for (let i = 0; i < n; i++) {
      const [a, b] = [i, i + 1].map((j) => along(PASS, drawn + ((to - drawn) * j) / n));
      car.rub(...a, ...b, 0.2);
      last = b;
    }
    drawn = to;
  };
  const view = onDemand(
    stage,
    canvas,
    ({ w, h, now }) => {
      t = -sec.getBoundingClientRect().top / view.h;
      if (t < -1.05 || t > 2.7) return hand.follow();
      if (t > -0.45 && !lamps) lamps = now;
      const shot = shotFor(w, h, smooth(0.02, 0.62, t));
      const aim = hand.mouse ? [hand.mouse[0] / view.w - 0.5, hand.mouse[1] / view.h - 0.5] : [0, 0];
      sway = mix(sway, aim, 0.08);
      shot.cam = [shot.cam[0] + sway[0] * 0.3, shot.cam[1] - sway[1] * 0.16, shot.cam[2]];
      car.look(shot, w, h);
      const down = hand.follow();
      wheel();
      const seen = touched > 0.35 || drawn > 0.55;
      if (seen) sec.dataset.by = touched > 0.35 ? (phone() ? 'thumb' : 'hand') : 'itself';
      const step = t > 1.22 ? 2 : touched > 0.35 || (seen && t > 0.5) ? 1 : t > 0.2 ? 0 : -1;
      lines.forEach((el, i) => el.classList.toggle('is-on', i === step));
      // the rest of the car finishes by itself, from where the hand is
      if (t > 1.12 && !done) {
        done = now;
        car.from = [...last];
        dispatchEvent(new CustomEvent('sc37:scene', { detail: 'capot' }));
      }
      const wave = done ? clamp((now - done) / 1200) : 0;
      const on = lamps ? clamp((now - lamps) / 700) : 0;
      const light = smooth(0.1, 0.6, t);
      car.draw(w, h, {
        uFade: Math.min(1, light * 1.6),
        uOn: [-3.4 + 8.2 * light, 1.1],
        uLed: (3.4 - 1.9 * light) * on,
        uWake: 0.44 + 0.6 * on,
        uFrom: done ? [...car.from.slice(0, 2), wave * (2 - wave) * 4, 1] : [0, 0, 0, 0],
      });
      return down || (on > 0 && on < 1) || (wave > 0 && wave < 1) || Math.hypot(sway[0] - aim[0], sway[1] - aim[1]) > 0.004;
    },
    { patient: software, sharp: 1.7e6, giveUp: () => still() }
  );
  const still = () => {
    hand.stop();
    removeEventListener('scroll', view.wake);
    // the page keeps its length (the visitor is in it): the still picture takes the drawing's place
    sec.classList.add('is-tired');
  };
  wide.addEventListener('change', view.wake);
  car.onagain = view.wake;
  addEventListener('scroll', view.wake, { passive: true });
  sec.classList.add('is-live');
  view.wake();
}
