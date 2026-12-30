/**
 * Home page, after the film: the lights go out for one gesture, then the screen is a black hood,
 * scratched, under the hexagon ceiling of the workshop. The thumb that scrolls the page has polished
 * it: its passes are kept from the dark on, and the light comes back on them.
 *
 * A mouse polishes where it goes; the wheel and the keyboard draw a pass of their own. The page
 * always scrolls normally. Without a graphics card, or with less motion asked: the still picture.
 */
import { lacquer, HOOD } from './vernis.js';
import { along, clamp, followHand, onDemand, phone, smooth } from './stage.js';

/** a wide screen: the words on the left, the hood below them */
export const WIDE = { ...HOOD, uAt: [0.18, 0.12], uCam: [-0.75, 0.5, 0.95], focal: 1.2, roll: 0.14, uHalf: [3.2, 3.1], uCeil: [0.1, -1.2, 0, 1], uEnd: [2.4, 3.8] };
/** the pass drawn when nothing but the wheel or a key moves the page (parts of the frame) */
export const PASS = [[0.36, 0.98], [0.31, 0.83], [0.32, 0.69], [0.43, 0.56], [0.61, 0.44], [0.77, 0.32], [0.9, 0.18]];

export async function start(sec, { software = false } = {}) {
  const shop = await lacquer({ software, layers: phone() ? 1 : 2 });
  if (!shop) throw new Error('no graphics card');
  const stage = sec.querySelector('.capot__stage');
  const canvas = sec.querySelector('canvas');
  const words = sec.querySelector('.capot__words');
  const lines = [...sec.querySelectorAll('.capot__line')];
  const film = document.querySelector('[data-film]');
  const wide = matchMedia('(min-aspect-ratio: 1/1)');
  const hood = await shop.panel(canvas, wide.matches ? WIDE : HOOD);
  if (!hood) throw new Error('no picture');

  let t = -1; // screens scrolled since the hood is in place
  let drawn = 0; // how far the pass of the wheel went
  let touched = false;
  let last = [0.5, 0.6];
  let done = 0; // when the rest finished by itself
  const read = () => (t = -sec.getBoundingClientRect().top / view.h);
  const hand = followHand(
    (x0, y0, x1, y1, how) => {
      // the hand counts from the dark on: what it did before, on the film, is forgotten
      if (t < -0.75 || t > 2.3) return;
      if (how === 'touch') touched = true;
      last = [x1 / view.w, y1 / view.h];
      hood.rub(x0, y0, x1, y1, (how === 'touch' ? 0.118 : 0.052) * (how === 'touch' ? view.w : view.h * 1.4), view.w, view.h);
    },
    () => view.wake()
  );
  const wheel = () => {
    const to = clamp((t - 0.3) / 1.05);
    if (touched || to <= drawn) return;
    const n = Math.ceil((to - drawn) * 60);
    const r = wide.matches ? view.h * 0.1 : view.w * 0.13;
    for (let i = 0; i < n; i++) {
      const [a, b] = [i, i + 1].map((j) => along(PASS, drawn + ((to - drawn) * j) / n));
      hood.rub(a[0] * view.w, a[1] * view.h, b[0] * view.w, b[1] * view.h, r, view.w, view.h);
      last = b;
    }
    drawn = to;
  };
  const view = onDemand(
    stage,
    canvas,
    ({ w, h, now }) => {
      read();
      film?.style.setProperty('--night', smooth(-1, -0.42, t).toFixed(3));
      const down = hand.follow();
      if (t > -0.75) wheel();
      words.style.opacity = smooth(0.34, 0.66, t).toFixed(3);
      lines.forEach((el, i) => el.classList.toggle('is-on', i === (t < 0.78 ? -1 : t < 1.5 ? 0 : 1)));
      // two thirds of the way: the rest of the hood finishes by itself, from where the hand is
      if (t > 1.5 && !done) {
        done = now;
        hood.from = [...last];
        dispatchEvent(new CustomEvent('sc37:scene', { detail: 'capot' }));
      }
      const wave = done ? clamp((now - done) / 1100) : 0;
      if (t < -1.05 || t > 3.3) return down;
      const aim = hand.mouse ? [(hand.mouse[0] / view.w - 0.5) * 0.14, (hand.mouse[1] / view.h - 0.5) * 0.08] : [0, 0];
      hood.draw(w, h, {
        uFade: 0.045 + 0.955 * smooth(0.1, 0.62, t),
        uSlide: [aim[0], aim[1] + clamp(t, 0, 3) * 0.16],
        uFrom: done ? [...hood.from, wave * (2 - wave) * 1.8, 0] : [0.5, 0.5, 0, 0],
      });
      return down || (wave > 0 && wave < 1);
    },
    { patient: software, giveUp: () => still() }
  );
  const still = () => {
    hand.stop();
    removeEventListener('scroll', view.wake);
    film?.style.removeProperty('--night');
    // the page keeps its length (the visitor is in it): the still picture takes the drawing's place
    sec.classList.add('is-tired');
    words.style.opacity = '';
  };
  wide.addEventListener('change', () => (hood.look(wide.matches ? WIDE : HOOD), view.wake()));
  hood.onagain = view.wake;
  addEventListener('scroll', view.wake, { passive: true });
  sec.classList.add('is-live');
  view.wake();
}
