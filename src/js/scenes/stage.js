/**
 * What every drawn scene shares (src/js/scenes/): the drawing on demand and the visitor's hand.
 */
import { createGovernor } from '../perf.js';

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** 0 before a, 1 after b, smooth in between */
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const phone = () => matchMedia('(pointer: coarse)').matches;

/**
 * Draws only when asked: light while something moves (never more than `light` dots), then once
 * sharp when all is at rest. `paint({ w, h, moving, now })` draws and returns true while it still
 * has something to move by itself. Nothing is drawn out of sight.
 *
 * Below some 40 pictures a second the light drawing gets lighter, twice at most; if the device stays
 * below 22 (or at once below 7), `giveUp()` is called: the scene puts its still picture back. A phone
 * that holds every page at 30 keeps its sharp drawing. `patient`: never (tests without a graphics
 * card). On a screen at 120 Hz, one picture out of two: the page needs the rest.
 */
export function onDemand(stage, canvas, paint, { light = 0.6e6, sharp = 2.6e6, giveUp, patient = false } = {}) {
  let W = 0;
  let H = 0;
  let asked = 0;
  let rest = 0;
  let last = 0;
  let seen = false;
  let over = false;
  let chained = false;
  let crawl = 0;
  let budget = light;
  const measure = () => {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    // the bar of a phone's browser comes and goes: not a new size
    if (w === W && Math.abs(h - H) < 130) return false;
    [W, H] = [w, h];
    const k = Math.min(devicePixelRatio || 1, 2, Math.sqrt(sharp / (w * h)));
    canvas.width = Math.round(w * k);
    canvas.height = Math.round(h * k);
    // the colour of the page until the first drawing
    const g = canvas.getContext('2d', { alpha: false });
    g.fillStyle = '#07080a';
    g.fillRect(0, 0, canvas.width, canvas.height);
    return true;
  };
  const size = (moving) => {
    if (!moving) return [canvas.width, canvas.height];
    const k = Math.min(1, Math.sqrt(budget / (canvas.width * canvas.height)));
    return [Math.round(canvas.width * k), Math.round(canvas.height * k)];
  };
  const governor = createGovernor(
    [
      { apply: () => (budget = light * 0.62), budget: 24 },
      { apply: () => (budget = light * 0.4), budget: 24 },
      { apply: () => stop(giveUp), budget: 45, confirm: 3 },
    ],
    { samples: 20, confirm: 1, capped: () => (budget = light) }
  );
  const draw = (now, moving) => {
    const [w, h] = size(moving);
    return paint({ w, h, moving, now });
  };
  function frame(now) {
    asked = 0;
    if (over || !seen) return void (last = 0);
    const gap = last ? now - last : 0;
    if (gap && gap < 10) return void (asked = requestAnimationFrame(frame));
    // only a picture that called the next one tells how fast the device is (the others wait for a hand)
    if (chained && gap && !patient) {
      crawl = gap > 150 ? crawl + 1 : 0;
      if (crawl > 5) return stop(giveUp);
      governor.sample(Math.min(gap, 240));
    }
    last = now;
    if (over) return;
    chained = draw(now, true);
    if (chained) return wake();
    clearTimeout(rest);
    rest = setTimeout(() => !over && seen && !asked && requestAnimationFrame((t) => !asked && !over && draw(t, false)), 140);
  }
  function wake() {
    if (over) return;
    clearTimeout(rest);
    asked ||= requestAnimationFrame(frame);
  }
  function stop(then) {
    over = true;
    cancelAnimationFrame(asked);
    clearTimeout(rest);
    io.disconnect();
    removeEventListener('resize', onSize);
    then?.();
  }
  const onSize = () => measure() && wake();
  const io = new IntersectionObserver((seenAt) => {
    // (the last report: a busy page gives several at once, the oldest first)
    seen = seenAt[seenAt.length - 1].isIntersecting;
    if (seen) wake();
  });
  measure();
  addEventListener('resize', onSize);
  io.observe(stage);
  return {
    wake,
    stop,
    get w() {
      return W;
    },
    get h() {
      return H;
    },
  };
}

/**
 * The visitor's hand over the screen: the finger that scrolls the page (it keeps scrolling: nothing
 * is held back), or the mouse. `move(x0, y0, x1, y1)` is given its path, in points of the screen,
 * at each call of `follow()` (one per picture).
 *
 * While a page scrolls under a finger, some browsers hold their touch events back: between two of
 * them the finger is found again from the scroll itself, since the page follows it exactly.
 */
export function followHand(move, wake) {
  let hand = null;
  let mouse = null;
  const path = [];
  const touch = (e) => {
    if (e.touches.length !== 1) return void (hand = null);
    const t = e.touches[0];
    if (e.type === 'touchstart' || !hand) hand = { x: t.clientX, at: null };
    Object.assign(hand, { to: t.clientX, y: t.clientY, s: scrollY });
    wake();
  };
  const leave = (e) => {
    if (!e.touches.length) hand = null;
    wake();
  };
  const point = (e) => {
    if (e.pointerType === 'touch') return;
    if (mouse) path.push([...mouse, e.clientX, e.clientY]);
    mouse = [e.clientX, e.clientY];
    wake();
  };
  const out = () => (mouse = null);
  const listen = [
    ['touchstart', touch],
    ['touchmove', touch],
    ['touchend', leave],
    ['touchcancel', leave],
    ['pointermove', point],
  ];
  for (const [n, f] of listen) addEventListener(n, f, { passive: true });
  document.documentElement.addEventListener('pointerleave', out);
  return {
    /** gives the path since the last call; true while the finger moves (a finger at rest asks for no
     *  picture: its next move, or the scroll, wakes the scene) */
    follow() {
      for (const p of path.splice(0)) move(...p, 'mouse');
      if (!hand) return false;
      hand.x += (hand.to - hand.x) * 0.35;
      const late = Math.abs(hand.to - hand.x) > 0.5;
      const y = hand.y - (scrollY - hand.s);
      const a = (hand.at ??= [hand.x, y]);
      if (Math.hypot(hand.x - a[0], y - a[1]) > 0.5) {
        move(a[0], a[1], hand.x, y, 'touch');
        hand.at = [hand.x, y];
        return true;
      }
      return late;
    },
    get mouse() {
      return mouse;
    },
    stop() {
      for (const [n, f] of listen) removeEventListener(n, f);
      document.documentElement.removeEventListener('pointerleave', out);
    },
  };
}

/** a smooth line through points [x, y] (0…1), at p (0…1) */
export function along(points, p) {
  const f = clamp(p) * (points.length - 1);
  const i = Math.min(points.length - 2, Math.floor(f));
  const t = f - i;
  const [a, b, c, d] = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(points.length - 1, i + 2)]];
  return [0, 1].map((n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t));
}
