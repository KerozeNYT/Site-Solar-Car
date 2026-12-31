/**
 * Home page: six services, six blades, one open. A finger that slides sideways opens the one under
 * it, a mouse the one it stops on, the keyboard the one it reaches; the page always scrolls normally.
 * A touch on a closed blade opens it, on the open one enters the page.
 *
 * All the movement is in the styles (transforms only): this file says which blade is open (`--k`),
 * how far the hand is inside it (`--m`), and brings the cars, the first one with the page, the others
 * when a hand comes near or once the deck has been looked at for a moment.
 */
import { clamp } from './stage.js';

const KEPT = 'sc37-lame';

export async function start(sec, { calm = false } = {}) {
  const deck = sec.querySelector('.lames');
  const blades = [...deck.children];
  const last = blades.length - 1;
  let k = Math.max(0, blades.findIndex((li) => li.classList.contains('is-open')));
  let counted = false;

  /** the car of a blade: decoded before it is shown */
  const bring = (li) => {
    const pic = li.querySelector('.lame__sortie');
    if (!pic || li.classList.contains('is-out')) return;
    for (const el of pic.querySelectorAll('[data-srcset]')) el.srcset = el.dataset.srcset;
    const img = pic.querySelector('img');
    if (img.dataset.src) img.src = img.dataset.src;
    delete img.dataset.src;
    img.decode().then(
      () => li.classList.add('is-out'),
      () => {} // no picture: the photo stays in its frame
    );
  };
  const bringAll = () => blades.forEach(bring);

  const open = (n, byHand = true) => {
    if (n === k) return;
    blades[k].classList.remove('is-open');
    k = n;
    deck.style.setProperty('--k', k);
    blades[k].classList.add('is-open');
    bring(blades[k]);
    if (!byHand) return;
    try {
      sessionStorage.setItem(KEPT, k);
    } catch {
      // no storage: the first blade is open next time
    }
    if (!counted) dispatchEvent(new CustomEvent('sc37:scene', { detail: 'bandes' }));
    counted = true;
  };

  // --- the hand
  const at = (x) => {
    const r = deck.getBoundingClientRect();
    return clamp((x - r.left) / r.width, 0, 0.9999) * blades.length;
  };
  let from = null; // where the finger came down
  let slides = false;
  let wait = 0;
  deck.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    from = [e.clientX, e.clientY];
    slides = false;
    bringAll();
  });
  deck.addEventListener('pointermove', (e) => {
    const mouse = e.pointerType === 'mouse';
    if (from && !slides) {
      const [dx, dy] = [e.clientX - from[0], e.clientY - from[1]];
      if (Math.abs(dx) > 7 && Math.abs(dx) > Math.abs(dy)) {
        slides = true;
        deck.setPointerCapture?.(e.pointerId);
      }
    }
    const u = at(e.clientX);
    if (slides) open(Math.floor(u));
    if (slides || mouse) deck.style.setProperty('--m', (slides ? u - k - 0.5 : u / blades.length - 0.5).toFixed(3));
  });
  const up = () => {
    from = null;
    deck.style.setProperty('--m', 0);
  };
  deck.addEventListener('pointerup', up);
  deck.addEventListener('pointercancel', () => (up(), (slides = false)));
  deck.addEventListener('pointerleave', () => (clearTimeout(wait), up()));
  // a mouse opens the blade it stops on
  deck.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse' || slides) return;
    bringAll();
    clearTimeout(wait);
    const n = blades.indexOf(e.target.closest?.('li'));
    if (n >= 0 && n !== k) wait = setTimeout(() => open(n), 80);
  });
  deck.addEventListener(
    'click',
    (e) => {
      const n = blades.indexOf(e.target.closest('li'));
      if (slides || (n >= 0 && n !== k && e.detail)) e.preventDefault();
      if (!slides && n >= 0) open(n);
      slides = false;
    },
    true
  );
  // --- the keyboard
  deck.addEventListener('focusin', (e) => {
    if (!e.target.matches(':focus-visible')) return;
    bringAll();
    open(blades.indexOf(e.target.closest('li')));
  });
  deck.addEventListener('keydown', (e) => {
    const to = { ArrowRight: k + 1, ArrowLeft: k - 1, Home: 0, End: last }[e.key];
    if (to == null || !blades[to]) return;
    e.preventDefault();
    blades[to].querySelector('a').focus();
  });

  // --- the arrival: the blade left open comes back; otherwise six equal blades, then one opens
  let kept = null;
  try {
    kept = sessionStorage.getItem(KEPT);
  } catch {
    // the first one
  }
  if (kept !== null && blades[+kept]) open(+kept, false);
  if (calm) return void sec.classList.add('is-seen');
  new IntersectionObserver(
    (seen, io) => {
      if (!seen[seen.length - 1].isIntersecting) return;
      io.disconnect();
      sec.classList.add('is-seen');
      if (!navigator.connection?.saveData) setTimeout(bringAll, 1600);
    },
    { threshold: 0.45 }
  ).observe(deck);
}
