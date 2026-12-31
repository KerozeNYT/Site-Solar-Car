/**
 * Headlight page: two real photos of the same headlight, one over the other. The hand passes once
 * and the milky plastic becomes clear behind it; at two thirds the rest finishes by itself, and the
 * drawn road under the photo lights up (phares.css, class « is-lit »). Scrolling does the same.
 *
 * The canvas only decides, point by point, which of the two photos is seen: nothing is drawn on
 * them. It works only while something moves. « Avant » and « Après » are radio buttons: with less
 * motion or less data asked, they are all there is.
 */
import { clamp, followHand, smooth } from './stage.js';

/** cells of the mask, across the photo */
const GRID = 200;
/** the milky plastic takes this long to go behind the hand, in seconds */
const FADE = 0.15;

export async function start(sec, { calm = false } = {}) {
  const [avant, apres] = sec.querySelectorAll('.phares__vu input');
  /** the first real gesture, said once (statistics) */
  let used = () => {
    used = () => {};
    dispatchEvent(new CustomEvent('sc37:scene', { detail: 'phares' }));
  };
  sec.addEventListener('change', () => used());
  if (calm) return void sec.addEventListener('change', () => (sec.dataset.vu = avant.checked ? 'avant' : 'apres'));

  const old = sec.querySelector('.phares__avant img');
  const canvas = sec.querySelector('canvas');
  const title = sec.querySelector('.phares__titre');
  for (const img of sec.querySelectorAll('img')) img.loading = 'eager';
  await old.decode();

  const g = canvas.getContext('2d');
  const cell = Object.assign(document.createElement('canvas'), { width: GRID }).getContext('2d');
  let W, H, gh, n, mask, want, seen, rough, lens, total, half;
  /** the photo changes of crop with the screen: everything is measured again */
  function measure() {
    [W, H] = [old.naturalWidth, old.naturalHeight];
    Object.assign(canvas, { width: W, height: H });
    gh = cell.canvas.height = Math.round((GRID * H) / W);
    n = GRID * gh;
    want = new Float32Array(n); // what the hand has cleared
    seen = new Float32Array(n); // what is seen of it: it follows
    lens = new Uint8Array(n);
    rough = Float32Array.from({ length: n }, Math.random);
    // (softened: patches, not a grain)
    for (let k = 0; k < 3; k++) for (let i = GRID + 1; i < n - GRID - 1; i++) rough[i] = (rough[i - 1] + rough[i + 1] + rough[i - GRID] + rough[i + GRID]) / 4;
    cell.drawImage(old, 0, 0, GRID, gh);
    const px = cell.getImageData(0, 0, GRID, gh).data;
    total = 0;
    for (let i = 0; i < n; i++) total += lens[i] = px[i * 4 + 3] >> 7;
    mask = cell.createImageData(GRID, gh);
    half = parseFloat(getComputedStyle(sec).getPropertyValue('--half')) / 100 || 0.5;
  }

  let clear = false; // the whole headlight is
  let lit = false; // so is the road
  let ending = false;
  let own = false; // « Avant » was asked: the page no longer clears it by itself
  let front = 0; // the clearing goes from the right (1) to the left (0): how far it has come
  let way = 0; // what the hand has gone through, in widths of the photo
  let near = false;
  let asked = 0;
  let last = 0;

  /** everything on the right of `x` (parts of the width) is clear, with a soft slanted edge */
  function from(x) {
    for (let j = 0, i = 0; j < gh; j++) {
      const at = (x + (0.5 - j / gh) * 0.12 * (gh / GRID)) * GRID;
      for (let k = 0; k < GRID; k++, i++) {
        const v = smooth(at - 0.09 * GRID, at + 0.09 * GRID, k);
        if (v > want[i]) want[i] = v;
      }
    }
  }
  /** the hand: a wide soft oval, as tall as most of the headlight, along its way */
  function wipe(x0, y0, x1, y1) {
    if (Math.max(x0, x1) < -0.05 || Math.min(x0, x1) > 1.05 || y1 < 0 || y1 > 1) return false;
    const mid = (y) => clamp(y, 0.36, 0.64) * gh;
    [x0, x1, y0, y1] = [x0 * GRID, x1 * GRID, mid(y0), mid(y1)];
    const [dx, dy] = [x1 - x0, y1 - y0];
    const l2 = dx * dx + dy * dy || 1e-6;
    const [a, b] = [GRID * 0.19, gh * 0.62];
    for (let y = 0, i = 0; y < gh; y++)
      for (let x = 0; x < GRID; x++, i++) {
        if (want[i] >= 1) continue;
        const t = clamp(((x - x0) * dx + (y - y0) * dy) / l2);
        const v = smooth(1, 0.45, Math.hypot((x - x0 - dx * t) / a, (y - y0 - dy * t) / b));
        if (v > want[i]) want[i] = v;
      }
    return true;
  }
  const cleared = () => {
    let sum = 0;
    for (let i = 0; i < n; i++) sum += lens[i] * want[i];
    return sum / total;
  };

  /** what is seen goes towards what is cleared; true while it moves */
  function draw(dt) {
    let moving = false;
    const k = 1 - Math.exp(-dt / FADE);
    for (let i = 0; i < n; i++) {
      let v = seen[i];
      if (v !== want[i]) {
        v += (want[i] - v) * k;
        if (Math.abs(want[i] - v) < 0.004) v = want[i];
        else moving = true;
        seen[i] = v;
      }
      // (it goes in patches, like breath on a window)
      const e = (rough[i] - 0.5) * 1.5;
      mask.data[i * 4 + 3] = 255 * (1 - smooth(0.12 + e * 0.12, 0.88 + e * 0.12, v));
    }
    cell.putImageData(mask, 0, 0);
    g.globalCompositeOperation = 'copy';
    g.drawImage(cell.canvas, 0, 0, W, H);
    g.globalCompositeOperation = 'source-in';
    g.drawImage(old, 0, 0, W, H);
    return moving;
  }

  function end() {
    if (ending || clear) return;
    ending = true;
    apres.checked = true;
  }
  function again() {
    ending = clear = lit = false;
    own = true;
    front = 1.1;
    sec.classList.remove('is-lit');
    want.fill(0);
    wake();
  }

  const hand = followHand(
    (x0, y0, x1, y1) => {
      if (clear || ending) return;
      const r = canvas.getBoundingClientRect();
      const f = (x, y) => [(x - r.left) / r.width, (y - r.top) / r.height];
      if (!wipe(...f(x0, y0), ...f(x1, y1))) return;
      way += Math.abs(x1 - x0) / r.width;
      if (way > 0.15) used();
      if (cleared() > 0.66) end();
    },
    () => wake()
  );

  function frame(now) {
    asked = 0;
    if (!near) return void (last = 0);
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    last = now;
    let moving = hand.follow();
    // the room between the end of the title and the lowest point in sight (a phone has a bar there)
    const room = lit ? 0 : innerHeight - (innerWidth < 900 ? 96 : 24) - title.getBoundingClientRect().bottom;
    if (!own && !clear && !ending) {
      // the page: from half done when the title is still far below, to two thirds when it is all in sight
      const p = clamp(1 + room / (innerHeight * 0.34));
      const x = half * (1 - 0.36 * p);
      if (x < front) from((front = x));
      if (p >= 1) end();
    }
    if (ending) {
      from((front -= dt * 1.1));
      moving = true;
      if (front < -0.12) {
        ending = false;
        clear = true;
        want.fill(1);
      }
    }
    // the road lights up in front of the visitor, as the last of the milky plastic goes
    if (!lit && (clear || (ending && front < 0.02)) && room > -0.6 * title.offsetHeight) {
      lit = true;
      sec.classList.add('is-lit');
    }
    moving = draw(dt) || moving;
    if (moving) wake();
    else last = 0;
  }
  function wake() {
    if (near) asked ||= requestAnimationFrame(frame);
  }

  function first() {
    measure();
    if (!own && !ending && !clear) front = half;
    if (clear) want.fill(1);
    else from(front);
    seen.set(want);
    draw(0);
  }
  first();
  old.addEventListener('load', () => (first(), wake()));
  avant.addEventListener('change', again);
  apres.addEventListener('change', () => (end(), wake()));
  addEventListener('scroll', wake, { passive: true });
  new IntersectionObserver((e) => {
    near = e[e.length - 1].isIntersecting;
    wake();
  }).observe(sec);
  sec.classList.add('is-live');
}
