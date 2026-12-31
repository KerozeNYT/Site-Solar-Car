/**
 * The six glasses in front of the lit hexagons: radio buttons (arrows on a keyboard), and one finger
 * that slides along them, the shade following it from one glass to the next. The shade is the same on
 * the whole visit: `sc37-teinte` in this tab, « sc37:teinte » on window for whoever shows it.
 */
import { clamp } from '../stage.js';

const KEY = 'sc37-teinte';
const known = () => {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
};

/** `change(T, vlt)`: the light let through (0…1) at each move, and the closest shade (« 25 ») */
export function glasses(dialog, change, calm) {
  const strip = dialog.querySelector('.verres');
  const frame = strip.querySelector('b');
  const big = dialog.querySelector('.essai__big');
  const radios = [...strip.querySelectorAll('input')];
  const words = [big, ...dialog.querySelectorAll('[data-shade]')];
  const T = radios.map((r) => r.value / 100);
  let at = radios.findIndex((r) => r.value === known());
  if (at < 0) at = radios.findIndex((r) => r.checked);
  let asked = 0;
  let said = '';

  const show = (u) => {
    at = u;
    const a = Math.min(T.length - 2, Math.floor(u));
    const glass = radios[Math.round(u)];
    const near = glass.value;
    if (near !== said) {
      said = near;
      glass.checked = true;
      for (const el of words) el.textContent = `${near}\u00a0%`;
    }
    frame.style.transform = `translateX(${u * 100}%)`;
    change(T[a] ** (1 - u + a) * T[a + 1] ** (u - a), near);
  };
  /** the frame glides to a glass */
  const go = (to) => {
    cancelAnimationFrame(asked);
    const [from, t0] = [at, performance.now()];
    const step = (now) => {
      const t = calm ? 1 : clamp((now - t0) / 220);
      show(from + (to - from) * (1 - (1 - t) ** 3));
      if (t < 1) asked = requestAnimationFrame(step);
    };
    step(t0);
    const vlt = radios[to].value;
    if (vlt === known()) return;
    try {
      sessionStorage.setItem(KEY, vlt);
    } catch {
      // known by this page only
    }
    dispatchEvent(new CustomEvent('sc37:teinte', { detail: { vlt: +vlt, from: 'photo' } }));
  };

  strip.addEventListener('change', (e) => go(radios.indexOf(e.target)));
  let x0 = null;
  let slid = false;
  let r;
  const place = (e) => clamp(((e.clientX - r.left) / r.width) * T.length - 0.5, 0, T.length - 1);
  strip.addEventListener('pointerdown', (e) => {
    r = strip.getBoundingClientRect();
    x0 = e.clientX;
    slid = false;
  });
  strip.addEventListener('pointermove', (e) => {
    if (x0 === null || (!slid && Math.abs(e.clientX - x0) < 5)) return;
    if (!slid) {
      slid = true;
      strip.setPointerCapture(e.pointerId);
      cancelAnimationFrame(asked);
      dialog.classList.add('is-sliding');
    }
    show(place(e));
  });
  const end = () => {
    x0 = null;
    if (!slid) return;
    dialog.classList.remove('is-sliding');
    go(Math.round(at));
  };
  strip.addEventListener('pointerup', end);
  strip.addEventListener('pointercancel', end);
  // the click that ends a slide would choose the glass under the finger again
  strip.addEventListener('click', (e) => slid && e.target.matches('label *, label') && e.preventDefault(), true);
  show(at);
}
