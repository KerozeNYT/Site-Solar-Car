/**
 * Home page: six services, one of them open.
 *
 * On a phone, six bands lying down: the page goes on scrolling, the deck stays, each band opens in
 * its turn; a touch opens the one it falls on, and the scroll goes on from there. Elsewhere, six
 * blades standing: a finger that slides sideways opens the one under it, a mouse the one it stops
 * on. The keyboard opens the one it reaches. A touch on the open one enters the page.
 *
 * All the movement is in the styles (transforms only): this file says which one is open (`--k`),
 * brings the cars (the first one with the page, the others once the deck is looked at: on a phone, one
 * at a time, the one the scroll opens next) and gives the golden button of the screen to what this
 * service asks for.
 */
import { kept as car } from '../voiture-connue.js';
import { clamp } from './stage.js';

const KEPT = 'sc37-lame';
const LYING = matchMedia('(max-width: 760px) and (max-aspect-ratio: 1/1)');

export async function start(sec, { calm = false } = {}) {
  const track = sec.querySelector('.bandes__piste');
  const table = sec.querySelector('.bandes__table');
  const deck = sec.querySelector('.lames');
  const blades = [...deck.children];
  const words = sec.querySelectorAll('.bandes__phrases p');
  const last = blades.length - 1;
  let k = Math.max(0, blades.findIndex((li) => li.classList.contains('is-open')));
  let counted = false;

  /** the photo and the car of a blade: decoded before they are shown */
  const bring = (li) => {
    if (li.classList.contains('is-near')) return;
    li.classList.add('is-near');
    const pic = li.querySelector('.lame__sortie');
    if (!pic || li.classList.contains('is-out')) return;
    for (const el of pic.querySelectorAll('[data-srcset]')) el.srcset = el.dataset.srcset;
    const img = pic.querySelector('img');
    if (img.dataset.src) img.src = img.dataset.src;
    img.decode().then(
      () => li.classList.add('is-out'),
      () => {} // no picture: the car stays in its photo
    );
  };
  // (the first car too comes out once it is there: only a page without this file shows it at once)
  blades[k].classList.remove('is-out');
  bring(blades[k]);
  // (a phone pays for the one it opens and the next one; whoever saves data, for the one it opens)
  const thrifty = navigator.connection?.saveData;
  const bringMore = () => blades.forEach((li, n) => (!LYING.matches || n === k + 1) && bring(li));

  const open = (n, byHand = true) => {
    if (n === k || !blades[n]) return;
    // (its photo first takes the place it has in the closed band: from there, it leaves with its car)
    bring(blades[n]);
    getComputedStyle(blades[n].querySelector('.lame__photo')).opacity;
    blades[k].classList.remove('is-open');
    words[k].classList.remove('is-on');
    k = n;
    deck.style.setProperty('--k', k);
    blades[k].classList.add('is-open');
    words[k].classList.add('is-on');
    if (!thrifty) bringMore();
    gild(true);
    if (!byHand) return;
    if (!counted) dispatchEvent(new CustomEvent('sc37:scene', { detail: 'bandes' }));
    counted = true;
  };

  // --- the golden button: one on the screen, in the bar of a phone, in the header of a computer.
  // While the deck is there, it is the one the open service asks for, and it carries the service:
  // the appointment for what is booked online (`data-rdv`), the quote for the others, and for the
  // windows of a car whose price is on quote (src/js/voiture.js)
  const pairs = [
    ['.action-bar > a[href^="/contact/"]', '.action-bar > a[href^="/reservation/"]', 'action-bar__main'],
    ['.site-header__quote', '.site-header__book', 'btn--gold', 'btn--ghost'],
  ]
    .map(([a, b, ...cls]) => ({ quote: document.querySelector(a), book: document.querySelector(b), cls }))
    .filter((p) => p.quote && p.book)
    .map((p) => ({ ...p, was: [p.quote, p.book].map((el) => [el, el.className, el.getAttribute('href')]) }));
  let here = false;
  const gild = (on) => {
    here = on;
    for (const { quote, book, cls, was } of pairs) {
      for (const [el, name, href] of was) {
        if (el.className !== name) el.className = name;
        el.setAttribute('href', href);
      }
      if (!on || !was.some(([, name]) => name.includes(cls[0]))) continue;
      const { devis } = blades[k].dataset;
      const rdv = (devis !== 'vitres-teintees' || car()?.type !== 'devis') && blades[k].dataset.rdv;
      const [main, other] = rdv ? [book, quote] : [quote, book];
      main.classList.add(cls[0]);
      other.classList.remove(cls[0]);
      if (cls[1]) (main.classList.remove(cls[1]), other.classList.add(cls[1]));
      quote.setAttribute('href', `/contact/?prestation=${devis}`);
      if (rdv) book.setAttribute('href', `${book.pathname}?prestation=${rdv}`);
    }
  };

  addEventListener('sc37:voiture', () => gild(here));

  // --- the scroll, on a phone: where the page is along the track says which band is open. A touch
  // shifts that count, and the scroll goes on from there
  let shift = 0;
  let asked = 0;
  const along = () => {
    const travel = track.clientHeight - table.offsetHeight;
    if (travel < 60) return -1;
    const gone = parseFloat(getComputedStyle(table).top) - track.getBoundingClientRect().top;
    return Math.min(last, Math.floor(clamp(gone / travel) * blades.length));
  };
  const follow = () => {
    asked = 0;
    const n = along();
    if (n >= 0) open(clamp(n + shift, 0, last), false);
  };
  const onScroll = () => (asked ||= requestAnimationFrame(follow));
  const touch = (n) => {
    const at = LYING.matches ? along() : -1;
    if (at >= 0) shift = n - at;
    open(n);
    try {
      sessionStorage.setItem(KEPT, n);
    } catch {
      // no storage: the first one is open next time
    }
  };

  // --- the hand
  const at = (x) => {
    const r = deck.getBoundingClientRect();
    return Math.floor(clamp((x - r.left) / r.width, 0, 0.9999) * blades.length);
  };
  let from = null; // where the finger came down
  let slides = false;
  let wait = 0;
  deck.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    from = LYING.matches || !e.isPrimary ? null : [e.clientX, e.clientY];
    slides = false;
    const li = e.target.closest('li');
    if (li) bring(li);
  });
  deck.addEventListener('pointermove', (e) => {
    if (!from) return;
    const [dx, dy] = [e.clientX - from[0], e.clientY - from[1]];
    if (!slides && Math.abs(dx) > 7 && Math.abs(dx) > Math.abs(dy)) {
      slides = true;
      deck.setPointerCapture?.(e.pointerId);
    }
    if (slides) open(at(e.clientX));
  });
  const up = () => (from = null);
  deck.addEventListener('pointerup', up);
  deck.addEventListener('pointercancel', () => (up(), (slides = false)));
  deck.addEventListener('pointerleave', () => (clearTimeout(wait), up()));
  // a mouse opens the blade it stops on
  deck.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse' || slides) return;
    bringMore();
    clearTimeout(wait);
    const n = blades.indexOf(e.target.closest?.('li'));
    if (n >= 0 && n !== k) wait = setTimeout(touch, 80, n);
  });
  deck.addEventListener(
    'click',
    (e) => {
      const n = blades.indexOf(e.target.closest('li'));
      if (slides || (n >= 0 && n !== k && e.detail)) e.preventDefault();
      if (!slides && n >= 0) touch(n);
      slides = false;
    },
    true
  );
  // --- the keyboard
  deck.addEventListener('focusin', (e) => {
    if (!e.target.matches(':focus-visible')) return;
    bringMore();
    touch(blades.indexOf(e.target.closest('li')));
  });
  deck.addEventListener('keydown', (e) => {
    const to = { ArrowRight: k + 1, ArrowDown: k + 1, ArrowLeft: k - 1, ArrowUp: k - 1, Home: 0, End: last }[e.key];
    if (to == null || !blades[to]) return;
    e.preventDefault();
    blades[to].querySelector('a').focus();
  });

  // --- the one left open comes back when one returns to a page that the browser did not keep. On a
  // phone, where the scroll says which one is open, only if the deck is the place one comes back to
  let kept = null;
  try {
    kept = sessionStorage.getItem(KEPT);
  } catch {
    // the first one
  }
  const back = LYING.matches && performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
  if (kept !== null && !LYING.matches) open(+kept, false);
  if (calm) sec.classList.add('is-seen');
  // --- the arrival, then nothing runs while the deck is out of sight
  new IntersectionObserver(
    (all) => {
      const seen = all[all.length - 1];
      gild(seen.isIntersecting && seen.intersectionRatio > 0.3);
      if (!calm) (seen.isIntersecting ? addEventListener : removeEventListener)('scroll', onScroll, { passive: true });
      if (!seen.isIntersecting) return void (kept = shift = 0);
      if (back && kept) shift = kept - Math.max(0, along());
      kept = 0;
      onScroll();
      if (seen.intersectionRatio < 0.45 || sec.classList.contains('is-near')) return;
      sec.classList.add('is-seen', 'is-near');
      if (!thrifty) setTimeout(bringMore, 1200);
    },
    { threshold: [0, 0.3, 0.45] }
  ).observe(deck);
}
