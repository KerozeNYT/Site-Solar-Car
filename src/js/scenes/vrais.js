/**
 * Home page: the headlight of the Volvo XC90, two real photos of the same frame. The page scrolls, a
 * soft edge goes from right to left and the milky plastic becomes clear. What is clear stays so, and
 * at two thirds the rest finishes by itself. Nothing runs once it is done, nor out of sight.
 */
import { clamp } from './stage.js';

/** where the edge starts and ends, in widths of the photo (the same start in vrais.css) */
const FROM = 0.82;
const TO = -0.16;
/** how high the top of the photo is on the screen when it starts */
const START = 0.5;

export async function start(sec, { calm = false } = {}) {
  if (calm) return; // half done, in the styles
  const photo = sec.querySelector('.vrais__photo');
  const images = [...photo.querySelectorAll('img')];
  for (const img of images) img.loading = 'eager';
  await Promise.all(images.map((img) => img.decode()));

  let edge = 0; // 0: as it was, 1: clear
  let want = 0;
  let asked = 0;
  let last = 0;

  function frame(now) {
    asked = 0;
    const r = photo.getBoundingClientRect();
    // milky as long as it comes in, half done when the whole of it is there, clear when its title is
    const p = clamp((innerHeight * START - r.top) / (innerHeight * 0.5));
    want = Math.max(want, p > 0.66 ? 1 : p);
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    edge += (want - edge) * (1 - Math.exp(-dt / 0.2));
    if (want - edge < 0.002) edge = want;
    photo.style.setProperty('--e', `${((FROM + (TO - FROM) * edge) * 100).toFixed(2)}%`);
    last = edge === want ? 0 : now;
    if (edge === 1) return done();
    if (last) wake();
  }
  const wake = () => (asked ||= requestAnimationFrame(frame));
  const done = () => {
    sec.classList.add('is-done');
    dispatchEvent(new CustomEvent('sc37:scene', { detail: 'vrais' }));
    io.disconnect();
    removeEventListener('scroll', wake);
  };
  const io = new IntersectionObserver((all) => {
    const seen = all[all.length - 1].isIntersecting;
    (seen ? addEventListener : removeEventListener)('scroll', wake, { passive: true });
    if (seen) wake();
  });
  io.observe(photo);
}
