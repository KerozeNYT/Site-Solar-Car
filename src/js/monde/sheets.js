/*
 * The sheets of the page, in front of the workshop: each one arrives from the depth of the room
 * as it enters the screen, and leaves towards the visitor. Only transforms and opacity, written
 * from positions measured beforehand. Works without 3D too.
 */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (t) => 1 - (1 - t) ** 3;

export function startSheets() {
  const html = document.documentElement;
  let list = [];
  let raf = 0;
  let was = null;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // the home film: its last picture is the live workshop's first one, the film fades over it
  let film = null;
  const FADE = 0.5; // screens
  const measure = () => {
    const f = document.querySelector('[data-film].is-live, .tour-live [data-film]');
    if (!f) html.classList.remove('is-film');
    film = f && { stage: f.querySelector('[data-stage]'), end: f.getBoundingClientRect().bottom + scrollY };
    // (places on the page, whatever the movement under way)
    for (const s of list) {
      const own = s.box === s.el;
      s.top = s.el.getBoundingClientRect().top + scrollY + (own ? 0 : s.box.offsetTop);
      s.h = s.box.offsetHeight;
    }
  };
  const draw = () => {
    raf = 0;
    const H = innerHeight;
    const y = scrollY;
    let free = true; // nothing over the car: the instruments may show on a phone
    for (const s of list) {
      const top = s.top - y;
      const near = top < H * 1.3 && top + s.h > -H * 0.3;
      if (!near) {
        if (s.on) {
          s.on = false;
          s.el.classList.remove('is-near');
        }
        continue;
      }
      if (!s.on) {
        s.on = true;
        s.el.classList.add('is-near');
      }
      if (top < H * 0.86 && top + s.h > H * 0.3) free = false;
      // in: the top edge crosses the lower third; out: the bottom edge nears the top
      const a = clamp((H * 1.02 - top) / (H * 0.42));
      const b = clamp((H * 0.34 - (top + s.h)) / (H * 0.4));
      if (a > 0.3 && !s.seen) {
        s.seen = true;
        s.el.classList.add('is-in');
      }
      if (calm) continue;
      const i = ease(a);
      s.el.style.setProperty('--in', i.toFixed(4));
      s.el.style.setProperty('--out', b.toFixed(4));
    }
    if (film?.stage) {
      const f = clamp((y - (film.end - H * (1 + FADE))) / (H * FADE * 0.8));
      if (f !== film.f) {
        film.f = f;
        film.stage.style.opacity = f ? (1 - f * f * (3 - 2 * f)).toFixed(3) : '';
        film.stage.style.visibility = f === 1 ? 'hidden' : '';
        html.classList.toggle('is-film', f < 0.7);
      }
    }
    if (free !== was) html.classList.toggle('is-free', (was = free));
    // the top of the page: the header's text goes up as the visitor leaves it
    html.style.setProperty('--off', clamp(y / H).toFixed(4));
  };
  const ask = () => {
    if (!raf) raf = requestAnimationFrame(draw);
  };
  const grow = new ResizeObserver(() => {
    measure();
    ask();
  });
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', () => {
    measure();
    ask();
  });
  // the light that follows the pointer on a sheet
  addEventListener(
    'pointermove',
    (e) => {
      const el = e.target instanceof Element && e.target.closest('.glass, [data-scene] > .container');
      if (!el || e.pointerType !== 'mouse') return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`);
      el.style.setProperty('--my', `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`);
    },
    { passive: true }
  );
  return function collect() {
    list = [...document.querySelectorAll('main [data-scene]:not([data-hero])')].map((el) => {
      const box = el.firstElementChild?.matches('.container') ? el.firstElementChild : el.querySelector(':scope > .container') || el;
      el.classList.add('has-sheet');
      return { el, box, on: false, seen: false };
    });
    grow.disconnect();
    const main = document.getElementById('contenu');
    if (main) grow.observe(main);
    measure();
    draw();
  };
}
