/**
 * Detailing page: one black panel under the hexagon ceiling, four finishes, one per package. The
 * inspection lamp stands at the same place in each band and follows the hand: on the washed lacquer
 * it lights a web of fine scratches, on the corrected one it is a clean dot.
 *
 * On a phone, four bands one above the other, golden tapes between them; on a wide screen, the hood
 * is taped in four from front to back. The choice itself is plain HTML (radio buttons, labels):
 * nothing here is needed to read a price or to ask for a quote.
 */
import { lacquer } from './vernis.js';
import { clamp, followHand, onDemand, phone, smooth } from './stage.js';
import { carry, tell } from '../or.js';

/** where each band begins: parts of the height (phone), or of the panel itself (wide screen) */
export const BANDS = { tall: [0.24, 0.4, 0.565, 0.73], wide: [-0.71, -0.355, 0, 0.355] };
/** scratches kept, from 0 (as it comes) to 1 (a mirror); then drops of water, for the ceramic */
const FINISH = [[0, 0], [0.4, 0], [0.88, 0], [1, 0.8]];

export const TALL = {
  uGap: [0, 0, 0, 0], uEnd: [4, 6], uLampSize: 0.014, uVeil: 0.6, uTint: [0.003, 0.0038, 0.0066],
  uCam: [-0.34, 0.85, 0.62], target: [0.04, 0, 0.02], focal: 1.05, roll: 0.34, uAt: [0, 0],
  uShape: [0.14, 0.07, 0.12, 0.5], uCrease: [0.34, 0.1, 0.012, 0.5], uCeil: [0.25, -0.75, 0, 1], uHalf: [2.2, 3], uTube: 0.036, uTurn: 0,
};
/** a wide frame W × H: always as wide a piece of hood, its far edge at three tenths from the top */
export const wideLook = (W, H) => {
  const focal = (0.78 * W) / H;
  return {
    uGap: [0, 0, 0, 0], uEnd: [2.2, 3.6], uLampSize: 0.02, uVeil: 1, uTint: [0.0022, 0.0025, 0.0034],
    uCam: [0, 0.95, 0.95], target: [0, 0, 0.05], focal, roll: 0, uAt: [0, 0.2 - 0.2036 * focal],
    uShape: [0.02, 0.16, 0.1, 0.9], uCrease: [0.34, 0.13, 0.012, 0.36], uCeil: [0.1, -0.9, 0, 0.9], uHalf: [3.2, 2], uTube: 0.03, uTurn: 0.3,
  };
};

/** the lamp at the same place of the four bands: `u` across or along a band, `z` the other way */
export function lampsOf(panel, wide, [u, z], w, h) {
  if (wide) {
    const y = -0.42 + z * 0.92;
    return BANDS.wide.map((x) => [x + clamp(u, 0.04, 0.96) * 0.355, y]);
  }
  const at = [...BANDS.tall, 0.9];
  return BANDS.tall.map((y, i) => panel.under(u, y + (0.36 + z * 0.5) * (at[i + 1] - y), w, h) || [9, 9]);
}
export const bandsOf = (wide) => FINISH.map(([level, water], i) => [i || !wide ? BANDS[wide ? 'wide' : 'tall'][i] : -9, 0, level, water]);
/** half the width of the tape drawn on the hood (on a phone, the tapes are HTML) */
export const TAPE = 0.0055;

/** a tape chooses its package: its text comes up, the quote button of the bottom bar says it and takes it along */
function choices(sec, calm) {
  const below = sec.querySelector('.forfaits__below');
  const chosen = () => {
    const input = sec.querySelector('.forfaits__pick input:checked');
    if (!input) return;
    const name = input.nextElementSibling.textContent;
    sec.dataset.choix = input.value;
    carry(`/contact/?prestation=detailing-carrosserie&forfait=${input.value}`, `Devis ${name}`);
    tell(`forfait ${name}`);
  };
  sec.addEventListener('change', () => {
    chosen();
    dispatchEvent(new CustomEvent('sc37:scene', { detail: 'forfaits' }));
  });
  // found again as it was left (the browser's arrow, a page reloaded)
  if (!sec.querySelector('.forfaits__pick input:checked')?.defaultChecked) chosen();
  // a link to one package (« #forfait-signature ») ticks it and shows it
  const asked = () => {
    const id = /^#forfait-(\w+)$/.exec(location.hash)?.[1];
    const input = id && sec.querySelector(`#choix-${id}`);
    if (!input) return;
    input.checked = true;
    chosen();
    sec.querySelector(`#forfait-${id}`).scrollIntoView({ block: 'start', behavior: 'auto' });
  };
  addEventListener('hashchange', asked);
  asked();
  sec.querySelectorAll('[data-tape]').forEach((el) => el.addEventListener('click', () => below.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' })));
}

/** with the large letters some phones ask for, the title shrinks until it stays above the first tape
 *  (whose place is the one of the drawing); then its second line gives way */
function fitTitle(sec) {
  const head = sec.querySelector('.forfaits__head');
  const tape = sec.querySelector('[data-tape]');
  const over = () => tape.offsetHeight && head.getBoundingClientRect().bottom > tape.getBoundingClientRect().top;
  const fit = () => {
    head.style.removeProperty('--serre');
    head.classList.remove('is-serre');
    for (let k = 0.95; k > 0.6 && over(); k -= 0.05) head.style.setProperty('--serre', k.toFixed(2));
    head.classList.toggle('is-serre', !!over());
  };
  // once at the start, then whenever its size changes: the screen turned, the real letters arrived
  new ResizeObserver(() => requestAnimationFrame(fit)).observe(head);
}

export async function start(sec, { software = false, calm = false } = {}) {
  choices(sec, calm);
  fitTitle(sec);
  const shop = await lacquer({ software, layers: phone() ? 1 : 2 });
  if (!shop) throw new Error('no graphics card');
  const stage = sec.querySelector('.forfaits__stage');
  const canvas = sec.querySelector('canvas');
  const big = matchMedia('(min-width: 900px) and (min-aspect-ratio: 1/1)');
  const panel = await shop.panel(canvas, TALL, { bands: 4 });
  if (!panel) throw new Error('no picture');

  let wide;
  let size = '';
  let bands;
  const look = () => {
    const now = `${big.matches} ${view.w} ${view.h}`;
    if (now === size) return;
    size = now;
    wide = big.matches;
    bands = bandsOf(wide);
    panel.look(wide ? wideLook(view.w, view.h) : TALL);
  };
  // the lamp: where it is, where it goes; the first time, it crosses the four bands by itself
  const rest = [0.62, 0.45];
  const lamp = [calm ? rest[0] : -0.3, 0.3];
  let aim = null;
  let since = 0;
  const where = (x, y) => {
    const box = stage.getBoundingClientRect();
    [x, y] = [(x - box.left) / view.w, (y - box.top) / view.h];
    if (y < 0 || y > 1) return null;
    if (!wide) {
      const at = [...BANDS.tall, 0.9];
      const i = BANDS.tall.findLastIndex((b) => y >= b);
      return i < 0 ? null : [clamp(x, 0.03, 0.97), clamp(((y - at[i]) / (at[i + 1] - at[i]) - 0.36) / 0.5)];
    }
    const p = panel.under(x, y, view.w, view.h);
    if (!p || Math.abs(p[0]) > 0.75) return null;
    return [(((p[0] + 0.71) % 0.355) + 0.355) % 0.355 / 0.355, clamp((p[1] + 0.42) / 0.92)];
  };
  const hand = followHand(
    (x0, y0, x1, y1) => {
      const at = where(x1, y1);
      if (at) aim = at;
    },
    () => view.wake()
  );
  const view = onDemand(
    stage,
    canvas,
    ({ w, h, now }) => {
      look();
      const down = hand.follow();
      since ||= now;
      const t = calm ? 1 : clamp((now - since) / 2100);
      let moving = down || t < 1;
      const goal = aim || [t < 1 ? -0.3 + smooth(0, 0.62, t) * 1.35 + (rest[0] - 1.05) * smooth(0.62, 1, t) : rest[0], rest[1]];
      const k = aim ? 0.22 : 1;
      for (const i of [0, 1]) {
        const d = goal[i] - lamp[i];
        lamp[i] += d * k;
        if (Math.abs(d) > 0.002) moving = true;
      }
      const roll = calm ? 0 : clamp(1 - (stage.getBoundingClientRect().top + view.h) / (2 * view.h)) - 0.5;
      panel.draw(w, h, { bands, axis: wide ? 2 : 0, uTape: wide ? TAPE : 0, uLamp: [0, 0, 1, 0], lamps: lampsOf(panel, wide, lamp, w, h), uSlide: [0, roll * 0.3] });
      if (!sec.classList.contains('is-live')) sec.classList.add('is-live');
      return moving;
    },
    { patient: software, giveUp: () => still() }
  );
  const still = () => {
    hand.stop();
    removeEventListener('scroll', view.wake);
    sec.classList.remove('is-live');
  };
  panel.onagain = view.wake;
  addEventListener('scroll', view.wake, { passive: true });
}
