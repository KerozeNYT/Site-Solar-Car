import { still, tap } from './fx.js';

/**
 * The vitrine at the top of the welcome and home screens (in place of the 3D car, taken off on
 * 16 December 2026): the workshop's real jobs, one after the other like stories. Each photo
 * comes in with a cross-fade and drifts slowly (a Ken Burns), its caption names the job and opens
 * its page on the site. A tap on the right (or a swipe) shows the next one, on the left the one
 * before; a finger held down pauses it. « Réduire les animations »: no drift and no autoplay,
 * the taps still work. The photos are read only when needed (the one shown and the next).
 */
const DUR = 6000; // ms per photo
const esc = (s = '') => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ORIGINS = ['50% 40%', '30% 60%', '70% 45%', '45% 70%'];

export function createVitrine(el, items, { start = 0 } = {}) {
  if (!el || !items?.length) {
    el?.classList.add('is-empty');
    return { size: 0 };
  }
  const slidesEl = el.querySelector('[data-vit-slides]');
  const capEl = el.querySelector('[data-vit-cap]');
  el.style.setProperty('--vit-dur', `${DUR}ms`);

  const slides = items.map((it, n) => {
    const f = document.createElement('figure');
    f.className = 'ax-vit__slide';
    f.style.setProperty('--o', ORIGINS[n % ORIGINS.length]);
    f.innerHTML = `<img class="ax-vit__bg" alt="" aria-hidden="true" decoding="async"><img class="ax-vit__img" alt="${esc(it.alt)}" decoding="async" style="object-position:${esc(it.focus)}">`;
    slidesEl.append(f);
    return f;
  });
  const loaded = new Set();
  function load(n) {
    if (loaded.has(n)) return;
    loaded.add(n);
    const it = items[n];
    const [bg, img] = slides[n].querySelectorAll('img');
    // (the blurred copy behind the photo, on a computer only: the small version is enough)
    if (matchMedia('(min-width: 760px)').matches) bg.src = `${it.src}-320.webp`;
    img.sizes = '(min-width: 760px) 640px, 100vw';
    img.srcset = `${it.src}-960.webp 960w, ${it.src}-1280.webp 1280w`;
    img.src = `${it.src}-960.webp`;
    img.addEventListener('error', () => slides[n].classList.add('is-broken'), { once: true });
  }

  let cur = -1;
  let prevT = 0;
  let shownAt = 0;
  function show(n) {
    shownAt = Date.now();
    n = (n + items.length) % items.length;
    // a photo that would not load is passed over
    for (let k = 0; k < items.length && slides[n].classList.contains('is-broken'); k++) n = (n + 1) % items.length;
    load(n);
    load((n + 1) % items.length);
    const old = slides[cur];
    if (old && n !== cur) {
      old.classList.remove('is-on');
      old.classList.add('is-prev');
      clearTimeout(prevT);
      prevT = setTimeout(() => old.classList.remove('is-prev'), 1300);
    }
    const s = slides[n];
    s.classList.remove('is-on');
    void s.offsetWidth; // the drift starts again from its beginning
    s.classList.add('is-on');
    cur = n;
    caption();
  }
  function caption() {
    const it = items[cur];
    capEl.innerHTML = `<div class="ax-vit__bars" aria-hidden="true">${items.map((_, k) => `<i class="${k < cur ? 'is-done' : k === cur ? 'is-on' : ''}"><b></b></i>`).join('')}</div>
      <a class="ax-vit__link" href="${esc(it.href)}" target="_blank" rel="noopener">
        ${it.kicker ? `<span class="ax-vit__kick">${esc(it.kicker)}</span>` : ''}
        <b class="ax-vit__title">${esc(it.title)}</b>
        ${it.text ? `<span class="ax-vit__text">${esc(it.text)}</span>` : ''}
        <span class="ax-vit__go">Voir la réalisation<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>
      </a>`;
    // the next photo when the bar of this one is full (paused with the bar: a finger held, the
    // stage hidden); no bar running with « Réduire les animations », so no autoplay
    capEl.querySelector('.ax-vit__bars .is-on b')?.addEventListener('animationend', next, { once: true });
  }
  function next() {
    // (never a run of photos: a bar that would end at once, the animations cut short)
    if (Date.now() - shownAt < 1500) return;
    const n = (cur + 1) % items.length;
    const img = slides[n].querySelector('.ax-vit__img');
    load(n);
    // shown once decoded (never a half-drawn photo), at most a second and a half later
    Promise.race([img.decode?.() || Promise.resolve(), new Promise((r) => setTimeout(r, 1500))])
      .catch(() => {})
      .then(() => show(n));
  }

  // the taps and swipes (the page still scrolls up and down: touch-action pan-y on the stage)
  let down = null;
  let holdT = 0;
  el.addEventListener('pointerdown', (e) => {
    if (e.target.closest('a') || e.button > 0) return;
    down = { x: e.clientX, y: e.clientY, t: Date.now() };
    holdT = setTimeout(() => el.classList.add('is-held'), 220);
  });
  const release = () => {
    clearTimeout(holdT);
    el.classList.remove('is-held');
    down = null;
  };
  el.addEventListener('pointerup', (e) => {
    if (!down) return;
    const dx = e.clientX - down.x;
    const dy = e.clientY - down.y;
    const quick = Date.now() - down.t < 350;
    release();
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      tap(4);
      return show(cur + (dx < 0 ? 1 : -1));
    }
    if (quick && Math.abs(dx) < 10 && Math.abs(dy) < 10) {
      tap(4);
      const r = el.getBoundingClientRect();
      show(cur + (e.clientX - r.left < r.width * 0.3 ? -1 : 1));
    }
  });
  el.addEventListener('pointercancel', release);
  el.addEventListener('pointerleave', release);
  // with the keyboard: the arrows on the caption's link
  el.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      show(cur + (e.key === 'ArrowRight' ? 1 : -1));
      capEl.querySelector('a')?.focus({ preventScroll: true });
    }
  });

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const setStill = () => el.classList.toggle('is-still', still());
  setStill();
  motion.addEventListener?.('change', () => {
    setStill();
    show(cur);
  });
  show(start);
  return { size: items.length };
}
