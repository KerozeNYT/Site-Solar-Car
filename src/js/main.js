// Site-wide behaviour. Everything here is progressive enhancement: pages work without it.
import { startSnow } from './snow.js';
import { startFireworks } from './fireworks.js';
import { deadlineText, runCountdown } from './countdown.js';
import { startClosures } from './closures.js';

const html = document.documentElement;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
// a page often opens with the photo of the one before growing into its header (src/js/passage.js, in the
// <head>): what draws is loaded meanwhile, and starts once the photo has landed
const landed = Promise.race([window.sc37Landed, new Promise((ok) => setTimeout(ok, 2500))]);

// ---------------------------------------------------------------- exceptional closures
// the next one, written under the opening hours (first: the line it adds is there before the
// rest of this file touches the page)
startClosures();

// ---------------------------------------------------------------- seasonal effects
// December (look « noel »): snow over the pages
startSnow();
// New Year (look « nouvel-an »): a few gold fireworks when a visitor arrives
startFireworks();

// ---------------------------------------------------------------- the maps (town pages, access plan)
// when a map comes into view, its route draws itself and a dot drives it once to the workshop, where
// it stays; without script or with reduced motion, the route is simply there
{
  const maps = document.querySelectorAll('[data-route-map]');
  if (maps.length && !reduceMotion && 'IntersectionObserver' in window) {
    const seen = new IntersectionObserver(
      (entries) => {
        for (const en of entries) {
          if (!en.isIntersecting) continue;
          seen.unobserve(en.target);
          en.target.classList.add('is-in');
          setTimeout(() => en.target.querySelector('animateMotion')?.beginElement?.(), 2200);
        }
      },
      { threshold: 0.35 }
    );
    for (const m of maps) {
      m.classList.add('is-armed');
      seen.observe(m);
    }
  }
}

// ---------------------------------------------------------------- December (look « noel »)
// the gift cards shown as a picture (home, foot of the pages) take their Christmas finish; the
// card being made on /carte-cadeau/ picks it by itself (src/js/gift.js)
if (html.dataset.saison === 'noel')
  for (const card of document.querySelectorAll('[data-card3d="static"] .card3d--gift[data-look]')) {
    card.className = card.className.replace(/\bcard3d--look-[\w-]+/, 'card3d--look-noel');
    card.dataset.look = 'noel';
  }

// ---------------------------------------------------------------- navigation
// The menu. On a computer, two lists that drop under their name (the hover does it in CSS; the
// button does it for the keyboard and the touch); on a phone or a tablet, one sheet over the page,
// the services open in it at once.
{
  const wide = matchMedia('(min-width: 981px)');
  const toggle = document.querySelector('button[data-nav-toggle]');
  const list = toggle && document.getElementById(toggle.getAttribute('aria-controls'));
  const groups = [...document.querySelectorAll('[data-submenu]')];
  const setGroup = (group, open) => {
    group.querySelector('button').setAttribute('aria-expanded', String(open));
    group.classList.toggle('is-open', open);
  };
  const isOpen = () => toggle?.getAttribute('aria-expanded') === 'true';
  // what is under the sheet can neither be reached nor scrolled while it is open
  const setMenu = (open) => {
    if (!toggle || open === isOpen()) return;
    toggle.setAttribute('aria-expanded', String(open));
    list.classList.toggle('is-open', open);
    html.classList.toggle('menu-open', open);
    for (const el of document.querySelectorAll('main, .site-footer, .promo-band')) el.inert = open;
    groups.forEach((g, i) => setGroup(g, open && i === 0));
    if (open) list.scrollTop = 0;
  };
  toggle?.addEventListener('click', () => setMenu(!isOpen()));
  list?.addEventListener('click', (e) => e.target.closest('a') && setMenu(false));
  wide.addEventListener?.('change', () => setMenu(false));
  addEventListener('pageshow', (e) => e.persisted && setMenu(false));
  for (const group of groups) {
    group.querySelector('button').addEventListener('click', () => {
      setGroup(group, !group.classList.contains('is-open'));
      // in the sheet of a phone, what just opened comes up above the bar
      if (!wide.matches && group.classList.contains('is-open')) group.querySelector('ul').scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' });
    });
    group.addEventListener('focusout', (e) => wide.matches && !group.contains(e.relatedTarget) && setGroup(group, false));
  }
  document.addEventListener('click', (e) => {
    if (wide.matches) for (const group of groups) if (!group.contains(e.target)) setGroup(group, false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (isOpen()) {
      setMenu(false);
      toggle.focus();
    }
    const group = wide.matches && groups.find((g) => g.classList.contains('is-open') || g.contains(document.activeElement));
    if (group) {
      setGroup(group, false);
      group.querySelector('button').focus();
    }
  });
  // the header is a light veil over the picture a page opens with (the film, the photo of a service), and
  // closes once the film has gone by, or when text goes under it. A mark at the top
  // of the page says so: nothing listens to the scroll
  const header = document.querySelector('[data-header]');
  if (header && 'IntersectionObserver' in window) {
    const film = document.querySelector('[data-film], [data-tour]');
    // (the title and the price of a service were read through the logo)
    const words = !film && [...(document.querySelector('.service-hero__copy')?.children || [])].find((el) => el.offsetHeight);
    let first = film || words;
    if (!first) {
      first = document.createElement('i');
      first.className = 'page-top';
      first.setAttribute('aria-hidden', 'true');
      document.body.prepend(first);
    }
    const under = first.className === 'page-top' ? 0 : header.offsetHeight;
    new IntersectionObserver(
      (all) => {
        const at = all[all.length - 1];
        header.classList.toggle('is-down', words ? at.intersectionRatio < 0.98 && at.boundingClientRect.top < innerHeight / 2 : !at.isIntersecting);
      },
      { rootMargin: `-${under + 2}px 0px 0px`, threshold: words ? 0.98 : 0 }
    ).observe(first);
  }
}

// ---------------------------------------------------------------- in-page links
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[data-scroll]');
  // (a price of the board of /tarifs/ that waits for the car: the choice opens first, below)
  if (!a || ('voitureOpen' in a.dataset && !html.classList.contains('has-car'))) return;
  // into the home film: src/js/film.js turns the link into the film's moment
  if (a.dataset.filmAt && document.querySelector('[data-film].is-live')) return;
  // into the 3D tour: its chapters are layered in one sticky stage, so scroll to the chapter's
  // position along the tour (in viewport heights) and let the camera fly there
  const tourEl = a.dataset.tourAt && html.classList.contains('tour-live') && document.querySelector('[data-tour]');
  if (tourEl) {
    e.preventDefault();
    // positions are written at the computer's pace; phones run a shorter tour (data-scale)
    const at = Number(a.dataset.tourAt) * (Number(tourEl.dataset.scale) || 1);
    const top = tourEl.getBoundingClientRect().top + scrollY + (at / 100) * innerHeight;
    scrollTo({ top, behavior: reduceMotion ? 'auto' : 'smooth' });
    return;
  }
  const target = document.querySelector(a.getAttribute('href'));
  if (!target) return;
  e.preventDefault();
  target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  history.replaceState(null, '', a.getAttribute('href'));
  // from the keyboard (a click without a pointer), the next Tab goes on from there
  if (!e.detail) {
    if (target.tabIndex < 0) target.tabIndex = -1;
    target.focus({ preventScroll: true });
  }
});

// ---------------------------------------------------------------- what is folded on phones
// src/styles/main.css shows it in full on a wide screen from the first paint; opened here too, for
// the browsers that do not know ::details-content and for the screen readers
{
  const folds = [...document.querySelectorAll('details[data-fold]')];
  const wide = matchMedia('(min-width: 761px)');
  const unfold = () => {
    for (const d of folds) {
      if (wide.matches) d.open = true;
      d.querySelector('summary').tabIndex = wide.matches ? -1 : 0;
    }
  };
  if (folds.length) {
    if (wide.matches) unfold();
    wide.addEventListener('change', unfold);
  }
}

// ---------------------------------------------------------------- the lists that slide sideways
// on a phone, or on a page made much larger, the arrows of the keyboard move them too (Chrome and
// Firefox do it alone, Safari does not)
{
  const lists = document.querySelectorAll('[data-glisse]');
  const narrow = matchMedia('(max-width: 760px)');
  const reach = () => lists.forEach((el) => (narrow.matches ? (el.tabIndex = 0) : el.removeAttribute('tabindex')));
  if (lists.length) {
    reach();
    narrow.addEventListener('change', reach);
  }
}

// ---------------------------------------------------------------- the menu of a long page
// the section being read is lit, and kept in view in the row of chips
const tocEl = document.querySelector('[data-page-toc]');
if (tocEl) {
  const row = tocEl.querySelector('ul');
  const links = [...tocEl.querySelectorAll('a')];
  const parts = links.map((a) => {
    const el = document.getElementById(a.hash.slice(1));
    return el && (el.closest('section') || el);
  });
  let lit = -1;
  let asked = false;
  const read = () => {
    asked = false;
    const line = innerHeight * 0.42;
    let i = -1;
    parts.forEach((p, k) => {
      if (p && p.getBoundingClientRect().top <= line) i = k;
    });
    if (i === lit) return;
    lit = i;
    links.forEach((a, k) => (k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    row.scrollTo({ left: i < 0 ? 0 : links[i].offsetLeft - (row.clientWidth - links[i].offsetWidth) / 2, behavior: reduceMotion ? 'auto' : 'smooth' });
  };
  const ask = () => {
    if (asked) return;
    asked = true;
    requestAnimationFrame(read);
  };
  addEventListener('scroll', ask, { passive: true });
  read();
}

// ---------------------------------------------------------------- home film
// the video moved by the scroll; without it (reduced motion, data saver, ?static) the chapters
// stay one under the other over their images (CSS)
const filmEl = document.querySelector('[data-film]');
if (filmEl && html.classList.contains('tour-live')) {
  import('./film.js')
    .then((m) => m.startFilm(filmEl))
    .catch((err) => {
      console.warn('[film] static version', err);
      html.classList.remove('tour-live');
    });
}

// ---------------------------------------------------------------- 3D tour
/** can this device draw 3D? Asked once, and only when a 3D scene is about to start: creating a
 *  test context is not free (seconds without a graphics card), so a page never pays it on load */
let gl2;
function webgl2() {
  if (gl2 !== undefined) return gl2;
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2', { failIfMajorPerformanceCaveat: true });
    if (gl) gl.getExtension('WEBGL_lose_context')?.loseContext();
    gl2 = !!gl;
  } catch {
    gl2 = false;
  }
  return gl2;
}
const tour = document.querySelector('[data-tour]');
if (tour) {
  const optIn = tour.querySelector('[data-tour-start]');
  // the static version: every chapter readable (clears what a started tour may have set)
  const fallback = () => {
    html.classList.remove('tour-live');
    tour.classList.remove('is-ready');
    tour.classList.add('is-static');
    tour.querySelectorAll('[data-chapter]').forEach((el) => {
      el.classList.remove('is-visible');
      el.removeAttribute('inert');
      el.querySelector('.chapter__copy')?.removeAttribute('style');
    });
  };
  const go = () =>
    import('./tour/index.js')
      .then((m) => m.startTour(tour))
      .catch((err) => {
        console.warn('[tour] static fallback', err);
        fallback();
      });
  const gl = webgl2();
  if (html.classList.contains('tour-live') && gl) {
    // phones: the page (text, buttons, images) first, the 3D once the phone is idle
    if (matchMedia('(max-width: 760px)').matches) {
      const later = () => ('requestIdleCallback' in window ? requestIdleCallback(go, { timeout: 2500 }) : setTimeout(go, 600));
      if (document.readyState === 'complete') later();
      else addEventListener('load', later, { once: true });
    } else go();
  } else {
    fallback();
    // the 3D was left out (data saver, slow connection, reduced motion): the visitor may still ask for it
    if (gl && optIn) {
      optIn.hidden = false;
      optIn.querySelector('button').addEventListener('click', () => {
        optIn.hidden = true;
        tour.classList.remove('is-static');
        html.classList.add('tour-live');
        scrollTo({ top: tour.getBoundingClientRect().top + scrollY, behavior: 'auto' });
        go();
      });
    }
  }
}

// ---------------------------------------------------------------- « Comment nous avez-vous connus ? »
// the short text opens when « Autre » is chosen in the list
for (const box of document.querySelectorAll('[data-how-heard]')) {
  const list = box.querySelector('select');
  const text = box.querySelector('[data-how-text]');
  if (!list || !text) continue;
  const sync = () => {
    text.hidden = list.value !== 'Autre';
  };
  list.addEventListener('change', () => {
    sync();
    if (!text.hidden) text.querySelector('input')?.focus();
  });
  sync();
}

// ---------------------------------------------------------------- the year of the footer
// (nothing is rebuilt on the 1st of January)
for (const el of document.querySelectorAll('[data-year]')) el.textContent = new Date().getFullYear();

// ---------------------------------------------------------------- what was typed, on the way back
// (Safari empties the fields « autocomplete=off » of a page it keeps in memory, a moment after « pageshow »: the
// car, the plate, a code come back with the page)
addEventListener('pagehide', () => {
  const typed = [...document.querySelectorAll('input[autocomplete="off"]')].filter((el) => el.value).map((el) => [el, el.value]);
  const back = () => typed.forEach(([el, v]) => (el.value ||= v));
  if (typed.length) addEventListener('pageshow', (e) => e.persisted && [0, 300].forEach((ms) => setTimeout(back, ms)), { once: true });
});

// ---------------------------------------------------------------- online booking
/** a file that does not arrive (the line drops, the page was open while a new version went online): the block says so,
 *  in place of a form that would do nothing or of « Chargement… » (src/templates/pages.js, lostNote) */
const lost = (el) => () => {
  const note = el.querySelector('[data-lost]');
  note.querySelector('a').href = location.pathname + location.search;
  for (const x of el.querySelectorAll('form, .booking__summary, [data-qa-lead], [data-done-lead], [data-view-lead], [data-pm-loading]')) x.hidden = true;
  note.hidden = false;
};
const bookingEl = document.querySelector('[data-booking]');
if (bookingEl) import('./booking.js').then((m) => m.startBooking(bookingEl), lost(bookingEl));
const bookingDone = document.querySelector('[data-booking-done]');
if (bookingDone) import('./booking.js').then((m) => m.startBookingDone(bookingDone), lost(bookingDone));
// a quote accepted from the button of its e-mail (/devis/)
// the gift card and SOLAR CAR Premium (content/offers.js): their pages, and the 3D cards
// shown elsewhere (the home page's teaser)
const offerPages = [
  ['[data-gift]', './gift.js', 'startGift'],
  ['[data-gift-done]', './gift.js', 'startGiftDone'],
  ['[data-gift-view]', './gift.js', 'startGiftView'],
  ['[data-premium]', './premium.js', 'startPremium'],
  ['[data-premium-done]', './premium.js', 'startPremiumDone'],
  ['[data-premium-card]', './premium.js', 'startPremiumCard'],
];
{
  let started = false;
  for (const [sel, mod, fn] of offerPages) {
    const el = document.querySelector(sel);
    if (!el) continue;
    started = true;
    (mod === './gift.js' ? import('./gift.js') : import('./premium.js')).then((m) => m[fn](el), lost(el));
  }
  // the other cards of the page (teasers, cross-links): mounted once near the screen
  const loose = [...document.querySelectorAll('[data-card3d]')];
  if (loose.length) {
    const mount = (el) => import('./card3d.js').then((m) => m.mountCard(el));
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          for (const en of entries)
            if (en.isIntersecting) {
              io.unobserve(en.target);
              // the page's own module mounts its cards first (mountCard skips a card mounted twice)
              setTimeout(() => mount(en.target), started ? 300 : 0);
            }
        },
        { rootMargin: '200px' }
      );
      loose.forEach((el) => io.observe(el));
    } else loose.forEach(mount);
  }
}

const quoteAccept = document.querySelector('[data-quote-accept]');
if (quoteAccept) import('./quote-accept.js').then((m) => m.startQuoteAccept(quoteAccept), lost(quoteAccept));

// ---------------------------------------------------------------- simulators
// window tint simulator, simple mode (photos): no 3D, started at once
const tintSimple = document.querySelector('[data-tint-simple]');
if (tintSimple) import('./tint-simple.js').then((m) => m.startTintSimple(tintSimple), lost(tintSimple));

// `data-sim-lazy`: the simulator's code (and its catalogue) loads only when it nears the screen
const sims = [...document.querySelectorAll('[data-sim]')];
if (sims.length) {
  const init = (el) => import('./sim/index.js').then((m) => m.initSimulator(el, { webgl: webgl2, reduceMotion }));
  const lazy = 'IntersectionObserver' in window ? sims.filter((el) => el.hasAttribute('data-sim-lazy')) : [];
  sims.filter((el) => !lazy.includes(el)).forEach(init);
  if (lazy.length) {
    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) {
          if (!en.isIntersecting) continue;
          io.unobserve(en.target);
          init(en.target);
        }
      },
      { rootMargin: '600px 0px' }
    );
    lazy.forEach((el) => io.observe(el));
  }
}

// ---------------------------------------------------------------- photos in relief
// once the page is there and at rest; the plain photo stays for whoever asked for less motion or
// less data, and on devices without a graphics card (src/js/relief.js)
const reliefs = document.querySelectorAll('img[data-relief]');
let relief = null;
if (reliefs.length && !reduceMotion && !navigator.connection?.saveData && !(navigator.deviceMemory < 2)) {
  const go = () =>
    Promise.all([import('./relief.js'), landed])
      .then(([m]) => (relief = m.startRelief(reliefs)))
      .catch((err) => console.warn('[relief] photos kept flat', err));
  const idle = () => ('requestIdleCallback' in window ? requestIdleCallback(go, { timeout: 3000 }) : setTimeout(go, 900));
  if (document.readyState === 'complete') idle();
  else addEventListener('load', idle, { once: true });
}
// (from a card to the page it leads to, its photo grows into the header: src/js/passage.js, in the <head>)

// a touch on a photo of a job, or on its button: the photos one by one, as large as the screen
if (document.body.dataset.galerie && 'showModal' in HTMLDialogElement.prototype) {
  const full = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></svg>';
  document.querySelectorAll('.work__media, .job__shot, .cov-feature__main, .cov-feature__strip figure, .guide__media, .service-hero__media, .visit__photo').forEach((box) => {
    const img = [...box.querySelectorAll('img')].find((i) => /\/realisations\/[a-z0-9-]+-(?:960|1280)\./.test(i.src));
    if (!img || box.querySelector('[data-vue]')) return;
    box.classList.add('has-vue');
    img.insertAdjacentHTML('afterend', `<button class="vue-open-btn" type="button" data-vue aria-label="Voir en plein écran : ${img.alt.replace(/"/g, '')}">${full}</button>`);
  });
  document.addEventListener('click', (e) => {
    const hit = e.target.closest('[data-vue], .has-vue > img');
    if (!hit) return;
    const img = hit.matches('img') ? hit : hit.closest('.has-vue')?.querySelector('img');
    const id = img && (/\/realisations\/([a-z0-9-]+?)-(?:320|960|1280)\./.exec(img.currentSrc || img.src) || [])[1];
    import('./galerie.js')
      .then((m) => m.openGallery({ id, img, engine: relief }))
      .catch((err) => {
        console.warn('[galerie] the photo alone', err);
        if (img && navigator.onLine !== false) location.assign(img.currentSrc || img.src);
      });
  });
}

// ---------------------------------------------------------------- the drawn scenes
// (src/js/scenes/): the code of a scene comes when its section is about two screens away. Devices
// without a graphics card keep its still picture; so does whoever asked for less motion or less data,
// except for the scenes that only the hand moves (`data-scene-hand`), which then stay calm
const scenes = [...document.querySelectorAll('[data-scene]')];
if (scenes.length) {
  const lively = html.classList.contains('tour-live');
  // (a section already reached keeps its length: the page must not jump under the reader)
  const keep = (el) => el.classList.add(el.getBoundingClientRect().top < innerHeight && lively ? 'is-tired' : 'is-still');
  const io = new IntersectionObserver(
    (entries) => {
      for (const { target: el, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        io.unobserve(el);
        import('./scenes/index.js')
          .then((m) => m.SCENES[el.dataset.scene]())
          .then((m) => landed.then(() => m.start(el, { software: /[?&]logiciel\b/.test(location.search), calm: !lively })))
          .catch((err) => {
            console.warn('[scene] still picture kept:', el.dataset.scene, err?.message || err);
            keep(el);
          });
      }
    },
    { rootMargin: '200% 0px' }
  );
  for (const el of scenes) lively || 'sceneHand' in el.dataset ? io.observe(el) : keep(el);
}

// ---------------------------------------------------------------- the visitor's car
// said once, known on every page (src/js/voiture.js): loaded only if a car is known, or on a touch
// on the words that ask for it
const carChoice = () => import('./voiture-choix.js');
const canChoose = typeof HTMLDialogElement === 'function' && 'showModal' in HTMLDialogElement.prototype;
// (the finger is down: the files leave before it is up)
document.addEventListener('pointerdown', (e) => canChoose && e.target.closest?.('[data-voiture-open]') && carChoice(), { passive: true });
document.addEventListener('click', (e) => {
  const hit = e.target.closest?.('[data-voiture-open]');
  if (!hit || e.defaultPrevented || !canChoose) return;
  e.preventDefault();
  // (the file did not come, a cut or a new version of the site: the table of the models says the same)
  carChoice().then((m) => m.openChoice(hit), () => navigator.onLine !== false && location.assign(hit.href || '/guides/prix-vitres-teintees-tours/#modeles'));
});
const carSaid = () => {
  try {
    return localStorage.getItem('sc37-voiture');
  } catch {
    return null; // no storage: nothing is known
  }
};
if (carSaid() && document.querySelector('[data-voiture], [data-voiture-prix], [data-voiture-type], [data-voiture-nom], a[href*="Ma%20voiture"], #f-car')) import('./voiture.js').then((m) => m.applyCar());
// back with the arrow of the browser on a page it had kept: the car may have been said, changed or
// forgotten on another one
let carHere = carSaid();
addEventListener('sc37:voiture', () => (carHere = carSaid()));
addEventListener('pageshow', (e) => e.persisted && carSaid() !== carHere && import('./voiture.js').then((m) => m.readAgain()));

// ---------------------------------------------------------------- the visitor's assistant
// a browser that lets a page offer tools to its assistant (WebMCP, end of 2026) gets the real prices,
// the free slots and the quote form (src/js/agent-tools.js). The name changes with the draft
{
  const host = [window.toolManager, document.modelContext].find((h) => h?.registerTool);
  if (host) import('./agent-tools.js').then((m) => m.offerTools(host)).catch(() => {});
}

// ---------------------------------------------------------------- the bar of the phones
// there from the first screen; tucked away over the footer only, which holds the same links
{
  const bar = document.querySelector('.action-bar:not(.book-bar)');
  const foot = document.querySelector('.site-footer');
  if (bar && foot && 'IntersectionObserver' in window) {
    // the room kept for it under the page is then of no use (src/styles/main.css, « .bar-tucks »)
    html.classList.add('bar-tucks');
    new IntersectionObserver((all) => bar.classList.toggle('is-hidden', all[all.length - 1].isIntersecting), { rootMargin: '0px 0px -120px' }).observe(foot);
  }
  // the scenes write the visitor's choice (package, shade, ceiling…) in the links of this bar, which every
  // page holds: on a computer, where the header stands for it, its two buttons take the same way
  const acts = bar && document.querySelector('.site-header__acts');
  const same = () => {
    for (const a of acts.querySelectorAll('.btn')) {
      const from = [...bar.querySelectorAll('a')].find((x) => x.host === a.host && x.pathname === a.pathname);
      if (from) a.setAttribute('href', from.getAttribute('href'));
    }
  };
  for (const e of ['pointerover', 'focusin']) acts?.addEventListener(e, same);
}

// ---------------------------------------------------------------- reveal on scroll
// A block fades in as it enters the screen. It is hidden only when it comes near, 200 to 700 px below
// the screen: further down everything stays visible, for a page thrown far with the thumb (no empty
// screen on arrival), a link to a title further down, and a robot that reads without scrolling (its
// window can be 12,000 px tall: nothing fades there). Closer than 200 px, or already on the screen, a
// block is left as it is (no flash).
if (!reduceMotion && 'IntersectionObserver' in window) {
  const arrived = new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      en.target.classList.add('is-in');
      arrived.unobserve(en.target);
    }
  });
  const near = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting, boundingClientRect } of entries) {
        if (!isIntersecting) continue;
        near.unobserve(target);
        if (boundingClientRect.top < innerHeight + 200 || innerHeight > 3000) continue;
        target.classList.add('reveal');
        arrived.observe(target);
      }
    },
    { rootMargin: '0px 0px 700px 0px' }
  );
  document
    .querySelectorAll('.service-card, .steps li, .benefits li, .faq__item, .checklist li, .reveal-up, .guide-card, .related__list li, .section-head, .cov-offer, .work, .price-table')
    .forEach((el) => near.observe(el));
}

// ---------------------------------------------------------------- Google rating at the top of a page
// (home, service and town pages, since 14 December 2026): asked once the page is loaded and idle, the same request as the
// reviews further down
const ratingLinks = [...document.querySelectorAll('[data-rating]')];
if (ratingLinks.length) {
  const go = () =>
    import('./reviews.js')
      .then((m) => m.showRating(ratingLinks))
      .catch((err) => console.warn('[rating] link kept', err));
  const idle = () => ('requestIdleCallback' in window ? requestIdleCallback(go, { timeout: 3000 }) : setTimeout(go, 1200));
  if (document.readyState === 'complete') idle();
  else addEventListener('load', idle, { once: true });
}

// ---------------------------------------------------------------- live Google reviews (lazy)
const reviewsEl = document.querySelector('[data-reviews]');
if (reviewsEl && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(
    (all) => {
      if (!all.some((e) => e.isIntersecting)) return;
      io.disconnect();
      import('./reviews.js')
        .then((m) => m.showReviews(reviewsEl))
        .catch((err) => console.warn('[reviews] links kept', err));
    },
    { rootMargin: '300px 0px' }
  );
  io.observe(reviewsEl);
}

// ---------------------------------------------------------------- latest Instagram posts (lazy)
const instaEl = document.querySelector('[data-insta]');
if (instaEl && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(
    (all) => {
      if (!all.some((e) => e.isIntersecting)) return;
      io.disconnect();
      // the title and the places of the pictures while they load; without an answer, the sentence and
      // the link to the profile stay alone
      const live = instaEl.querySelectorAll('[data-insta-live]');
      for (const el of live) el.hidden = false;
      import('./instagram.js')
        .then((m) => m.showInstagram(instaEl))
        .catch((err) => {
          console.warn('[instagram] profile link kept', err);
          for (const el of live) el.remove();
        });
    },
    { rootMargin: '400px 0px' }
  );
  io.observe(instaEl);
}

// ---------------------------------------------------------------- before / after photos
// the range input (keyboard, touch, mouse) drives the split; the "before" photo is clipped
document.querySelectorAll('[data-ba]').forEach((fig) => {
  const frame = fig.querySelector('.ba__frame');
  const range = fig.querySelector('.ba__range');
  const set = () => frame.style.setProperty('--pos', `${range.value}%`);
  range.addEventListener('input', set);
  set();
});
// a job's other photos: a tap on a thumbnail shows it in place (without JavaScript the link opens it)
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-work-photo]');
  if (!a) return;
  e.preventDefault();
  const box = a.closest('.work__media');
  const img = box.querySelector('.work__img');
  const id = a.dataset.workPhoto;
  img.src = `${a.getAttribute('href').replace(/[^/]*$/, '')}${id}-960.webp`;
  img.srcset = `${img.src} 960w, ${a.getAttribute('href')} 1280w`;
  img.alt = a.dataset.alt;
  img.style.objectPosition = a.dataset.focus || '';
  box.querySelectorAll('[data-work-photo]').forEach((t) => t.toggleAttribute('aria-current', t === a));
});

// gallery filter by service (all jobs stay listed without JavaScript)
const filter = document.querySelector('[data-works-filter]');
if (filter) {
  const works = [...document.querySelectorAll('[data-works] > [data-service]')];
  filter.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-filter]');
    if (!btn) return;
    filter.querySelectorAll('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    works.forEach((w) => (w.hidden = !!btn.dataset.filter && w.dataset.service !== btn.dataset.filter));
    works[0]?.parentElement.classList.toggle('is-filtered', !!btn.dataset.filter);
  });
}

// ---------------------------------------------------------------- visit statistics
// Counted by the site's own server (booking/stats.js, docs/STATISTIQUES.md): no cookie, nothing
// kept on the device, no identifier. Each page sends its address, phone or computer and, on
// arrival from outside, the name of the referring site; then the actions below. Robots, test
// browsers and devices opted out with ?stats=off (the owner's) are not counted.
const statsUrl = document.body.dataset.stats;
const statsOff = (() => {
  try {
    const q = new URLSearchParams(location.search).get('stats');
    if (q === 'off') localStorage.setItem('sc37-stats', 'off');
    else if (q === 'on') localStorage.removeItem('sc37-stats');
    return localStorage.getItem('sc37-stats') === 'off';
  } catch {
    return false;
  }
})();
const counted = !!statsUrl && !statsOff && !navigator.webdriver && !/bot|crawl|spider|slurp|headless|lighthouse|pagespeed|ptst/i.test(navigator.userAgent);
// the page's own path, also on the preview (served from a sub-folder): its canonical address
const statsPath = (() => {
  try {
    return new URL(document.querySelector('link[rel="canonical"]').href).pathname;
  } catch {
    return location.pathname;
  }
})();
function sendHit(hit) {
  if (!counted) return;
  const body = JSON.stringify({ p: statsPath, d: matchMedia('(max-width: 760px)').matches ? 'telephone' : 'ordinateur', ...hit });
  try {
    if (navigator.sendBeacon(statsUrl, body)) return;
  } catch {}
  fetch(statsUrl, { method: 'POST', body, keepalive: true, mode: 'no-cors' }).catch(() => {});
}
{
  const ref = (() => {
    try {
      return document.referrer ? new URL(document.referrer).hostname : '';
    } catch {
      return '';
    }
  })();
  const bare = (h) => h.replace(/^www\./, '');
  const nav = performance.getEntriesByType?.('navigation')[0]?.type || 'navigate';
  // a visit starts on a page reached from outside: not a reload, not a page of the site, not the
  // way back from the payment page
  const entry = nav === 'navigate' && bare(ref) !== bare(location.hostname) && !/(^|\.)stripe\.com$/.test(ref);
  // campaign tags of the address: utm_source (the Google profile link), utm_medium and the ad click
  // ids Google Ads and TikTok ads add: only the names of those present are sent (« gclid »,
  // « gbraid+gclid »…), never the ids themselves. The names are kept with the visit's source, to
  // tell where visits counted as « Publicité » really come from while the workshop runs no ad
  // (14 December 2026: 35 % of November's visits, without any ad spend).
  const qs = new URLSearchParams(location.search);
  const ad = ['gclid', 'gbraid', 'wbraid', 'ttclid'].filter((k) => qs.has(k)).join('+');
  const hit = entry ? { t: 'page', e: 1, r: ref, u: qs.get('utm_source') || '', m: qs.get('utm_medium') || '', g: ad } : { t: 'page', e: 0 };
  if (document.prerendering) document.addEventListener('prerenderingchange', () => sendHit(hit), { once: true });
  else sendHit(hit);
  const optout = document.querySelector('[data-stats-optout]');
  if (optout && statsOff) optout.textContent = 'Vos visites ne sont plus comptées sur cet appareil.';
}

// ---------------------------------------------------------------- conversion events
// Each event is a name plus a few non-personal details (page, service): sent to the statistics,
// dispatched as `sc37:event` on window and kept in window.sc37Events.
const events = (window.sc37Events = window.sc37Events || []);
function track(name, detail = {}) {
  const ev = { name, page: location.pathname, ...detail, at: Date.now() };
  events.push(ev);
  dispatchEvent(new CustomEvent('sc37:event', { detail: ev }));
  sendHit({ t: name, x: detail.service || (detail.pieces_jointes ? 'avec pièces jointes' : '') });
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href]');
  if (!a) return;
  const href = a.getAttribute('href');
  if (href.startsWith('tel:')) track('appel');
  else if (href.startsWith('mailto:')) track('email');
  else if (/google\.[a-z.]+\/maps|maps\.apple|waze\.com/.test(href)) track('itineraire');
  else if (a.hasAttribute('data-quote')) track('devis_simulateur', { service: a.closest('[data-sim]')?.dataset.sim });
  else if (/\/contact\/$/.test(a.pathname)) track('clic_devis');
  else if (/(^|\.)(wa\.me|whatsapp\.com)$/.test(a.hostname)) track('whatsapp');
  else if (/(^|\.)instagram\.com$/.test(a.hostname)) track('instagram');
});
addEventListener('sc37:sim', (e) => track('simulateur_3d', e.detail));
// the online booking, step by step (booking.js): a slot chosen, the payment opened, once each per
// page; the booking paid is counted by the server
const steps = new Set();
addEventListener('sc37:step', (e) => {
  if (steps.has(e.detail)) return;
  steps.add(e.detail);
  track(e.detail);
});
// the gestures of the pages, once each per page seen: a drawn scene touched (its name), a car named
// (nothing about it is sent), a photo opened full screen
const gestures = new Set();
for (const name of ['scene', 'voiture', 'vue'])
  addEventListener(`sc37:${name}`, ({ detail }) => {
    const service = name === 'scene' ? String(detail || '') : '';
    if (!detail || gestures.has(name + service)) return;
    gestures.add(name + service);
    track(name, { service });
  });
// a paid booking or gift card (booking.js, gift.js): for the ads only, the server already counts it
addEventListener('sc37:paid', (e) => {
  const ev = { page: location.pathname, ...e.detail, at: Date.now() };
  events.push(ev);
  dispatchEvent(new CustomEvent('sc37:event', { detail: ev }));
});
// the advertising tags, after the visitor's consent (src/js/ads.js; content/site.js `ads`)
if (document.body.dataset.ads) {
  try {
    const cfg = JSON.parse(document.body.dataset.ads);
    import('./ads.js').then((m) => m.startAds(cfg));
  } catch {}
}

// ---------------------------------------------------------------- the workshop's server
// (booking/: the client file and the promotion band of the workshop's space, docs/ATELIER.md)
const api = document.body.dataset.api;

/** a copy of a quote request sent, into the workshop's client file (prestations and wish as the
 *  e-mail reads them) */
/** a photo the canvas can draw. Safari may refuse a HEIC here and still show it in an <img> */
async function drawable(file) {
  try {
    return await createImageBitmap(file);
  } catch {
    const img = new Image();
    img.src = URL.createObjectURL(file);
    try {
      await img.decode();
      return img;
    } finally {
      URL.revokeObjectURL(img.src);
    }
  }
}

/** what a chosen file is. A computer that does not know the photos of an iPhone (.HEIC) says nothing of
 *  them: the end of their name does */
const typeOf = (f) => {
  const end = /\.(hei[cf]|avif|jpe?g|png|webp|pdf)$/i.exec(f.name)?.[1].toLowerCase().replace('jpg', 'jpeg');
  return f.type || (!end ? '' : end === 'pdf' ? 'application/pdf' : `image/${end}`);
};

/**
 * An attachment ready to send to the site's server: a photo made lighter (2000 px on its longest
 * side, JPEG; its position and camera details dropped with it), a PDF as it is. A photo the
 * browser cannot draw (HEIC on Android) goes as it is. { name, type, data (base64), size }
 */
async function prepareFile(file) {
  let blob = file;
  let { name } = file;
  let type = typeOf(file);
  // since iOS 26.4 an iPhone hands over its HEIC files untouched: many computers cannot open them,
  // so any format but JPEG, PNG and WebP is sent as a JPEG, even when the JPEG weighs more
  const open = /^image\/(jpeg|png|webp)$/i.test(type);
  if (open || /^image\/(heic|heif|avif|bmp)$/i.test(type)) {
    try {
      const bmp = await drawable(file);
      const scale = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bmp.width * scale));
      canvas.height = Math.max(1, Math.round(bmp.height * scale));
      const g = canvas.getContext('2d');
      g.fillStyle = '#fff';
      g.fillRect(0, 0, canvas.width, canvas.height);
      g.drawImage(bmp, 0, 0, canvas.width, canvas.height);
      bmp.close?.();
      const out = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
      if (out && (!open || out.size < file.size)) {
        blob = out;
        type = 'image/jpeg';
        name = `${name.replace(/\.[^.]+$/, '') || 'photo'}.jpg`;
      }
    } catch {
      /* sent as it is */
    }
  }
  const data = await new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1] || '');
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
  return { name, type, data, size: blob.size };
}

function fileRequest(d, { prestations, wish }) {
  if (!api) return;
  const body = JSON.stringify({
    firstName: d.get('prenom') || '',
    lastName: d.get('nom') || '',
    email: d.get('email') || '',
    phone: d.get('telephone') || '',
    ...carParts(d.get('vehicule')),
    services: prestations.join(', '),
    wish: wish || '',
    message: messageOf(d),
    source: { channels: heardIn(d), other: String(d.get('connu_autre') || '') },
    // checked again by the server, at the time it receives the request
    code: String(d.get('code') || ''),
  });
  try {
    if (navigator.sendBeacon(`${api}/api/demande`, body)) return;
  } catch {}
  fetch(`${api}/api/demande`, { method: 'POST', body, keepalive: true, mode: 'no-cors' }).catch(() => {});
}

// the promotion band, set from the workshop's space: a banner that drops in under the header of
// every page, its message scrolling, in the look chosen (classique, noel, neon); its cross hides it
// for the rest of the visit. It makes room for itself (the page goes down by its height, `--band-h`)
// and scrolls away with the page: it never hides a title. ?apercu-bandeau=<id>: that band,
// whatever its dates (preview).
// Nothing jumps (layout shift, 7 December 2026): the band is kept in the browser for twelve hours
// with its height, so that on the next pages its room is there before the first paint (script in
// the head, src/templates/pages.js) and it is simply shown. A band seen for the first time gets
// its room (real padding) with the scroll offset moved by as much in the same frame: on screen
// nothing has moved; the page then scrolls back up to show it, and the other way round when it
// goes. Scrolling is not a jump, where sliding the page with a transform and swapping it for
// padding was still counted as one by Chrome for every clipped block in view (photo headers,
// buttons). `band-roll` on <html> marks these scrolls as the band's own, not the visitor's (the
// film of the home page waits for a real one before it downloads its sharp version).
const bandRoll = (() => {
  const html = document.documentElement;
  let off = 0;
  let stop = () => {};
  const mark = () => {
    html.classList.add('band-roll');
    cancelAnimationFrame(off);
    // a scroll is told to the page on the next frame: the mark stays two more
    off = requestAnimationFrame(() => (off = requestAnimationFrame(() => (off = requestAnimationFrame(() => html.classList.remove('band-roll'))))));
  };
  const to = (y) => {
    mark();
    try {
      scrollTo({ top: y, behavior: 'instant' });
    } catch {
      scrollTo(0, y);
    }
  };
  return {
    to,
    /** the room made (or taken away) and the scroll offset moved by as much, at once */
    swap(on, h) {
      const y = scrollY;
      stop();
      // the browser's own scroll anchoring would do the same a second time
      html.style.overflowAnchor = 'none';
      html.classList.toggle('has-band', on);
      to(Math.max(0, y + (on ? h : -h)));
      requestAnimationFrame(() => requestAnimationFrame(() => (html.style.overflowAnchor = '')));
    },
    /**
     * The page scrolled to `y`; the visitor's own wheel, finger or key takes over at once.
     * The first frame is left alone and the clock starts with it: that frame is the one showing
     * what `swap` has just laid out, and Chrome counts the whole room as a layout shift as soon as
     * a scroll of ours lands in it too (seen by Lighthouse on a busy main thread, 0.12 on a phone).
     */
    glide(y, ms = 650) {
      return new Promise((done) => {
        stop();
        const TAKE = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
        let raf = 0;
        let from = 0;
        let t0 = 0;
        const end = () => {
          stop = () => {};
          cancelAnimationFrame(raf);
          for (const ev of TAKE) removeEventListener(ev, end);
          done();
        };
        const step = (t) => {
          const p = Math.min(1, Math.max(0, (t - t0) / ms));
          to(from + (y - from) * (1 - (1 - p) ** 3));
          if (p < 1) raf = requestAnimationFrame(step);
          else end();
        };
        stop = end;
        for (const ev of TAKE) addEventListener(ev, end, { passive: true });
        mark();
        raf = requestAnimationFrame((t) => {
          mark();
          from = scrollY;
          t0 = t;
          raf = requestAnimationFrame(step);
        });
      });
    },
  };
})();
const BAND_KEPT = 'sc37-band-kept';
function keepBand(b, h) {
  try {
    localStorage.setItem(BAND_KEPT, JSON.stringify({ b, h, w: innerWidth, t: Date.now() }));
  } catch {}
}
function keptBand() {
  try {
    const k = JSON.parse(localStorage.getItem(BAND_KEPT));
    return k?.b?.id && Date.now() - k.t < 432e5 && !(k.b.ends < Date.now()) ? k.b : null;
  } catch {
    return null;
  }
}
function showBand(b, preview) {
  const root = new URL(document.querySelector('.site-header__logo')?.getAttribute('href') || '/', location.href);
  const el = document.createElement('aside');
  el.className = `promo-band promo-band--${/^(classique|noel|neon|nouvel-an)$/.test(b.theme) ? b.theme : 'classique'}`;
  // a band without a code is a message (« Bonne année »), not an offer
  el.setAttribute('aria-label', b.code ? 'Offre du moment' : 'Message de l’atelier');
  el.innerHTML =
    `<div class="promo-band__fx" aria-hidden="true"></div><p class="promo-band__title"></p><div class="promo-band__ticker"><p class="visually-hidden"></p><div class="promo-band__track" aria-hidden="true"><span></span><span></span></div></div><a class="promo-band__cta"></a><button type="button" class="promo-band__close" aria-label="${b.code ? 'Fermer l’offre' : 'Fermer le message'}">×</button>`;
  const title = el.querySelector('.promo-band__title');
  if (b.title) title.textContent = b.title;
  else title.remove();
  const msg = b.code && !String(b.text).includes(b.code) ? `${b.text} · Code ${b.code}` : b.text;
  el.querySelector('.visually-hidden').textContent = msg;
  for (const s of el.querySelectorAll('.promo-band__track span')) s.textContent = `${msg}   ✦   `;
  // the same speed whatever the length of the text
  el.style.setProperty('--ticker', `${Math.max(14, msg.length * 0.22).toFixed(1)}s`);
  const a = el.querySelector('.promo-band__cta');
  a.textContent = b.cta || 'Réserver';
  a.href = new URL(`reservation/${b.code ? `?code=${encodeURIComponent(b.code)}` : ''}`, root).href;
  // the code's deadline and the time left (« Plus que 5 jours », then to the second on the last
  // day), once the code is valid; the band goes at the end of the offer
  const now = Date.now();
  // (an offer only: a band without a code, a greeting, has no deadline to tell)
  if (b.code && b.ends > now && !(b.starts > now)) {
    const left = document.createElement('p');
    left.className = 'promo-band__left';
    left.innerHTML = `<span class="promo-band__until">Jusqu’au ${deadlineText(b.ends)}</span> <span class="promo-band__time" role="timer"></span>`;
    el.querySelector('.promo-band__cta').before(left);
    el.classList.add('has-left');
    runCountdown(left.querySelector('[role=timer]'), b.ends, () => hide());
  }
  const html = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const room = () => {
    html.style.setProperty('--band-h', `${el.offsetHeight}px`);
    if (!preview) keepBand(b, el.offsetHeight);
  };
  const watch = 'ResizeObserver' in window ? new ResizeObserver(room) : null;
  let gone = false;
  function hide() {
    // once; and a band already replaced by another one has nothing left to undo
    if (gone || !el.isConnected) return;
    gone = true;
    watch?.disconnect();
    const h = el.offsetHeight;
    const done = () => {
      if (html.classList.contains('has-band')) bandRoll.swap(false, h);
      el.remove();
    };
    // out of view (the page is further down): its room goes at once, unseen
    if (!html.classList.contains('has-band') || scrollY >= h) return done();
    // in view: the page first scrolls up over it, then its room goes
    el.classList.add('is-out');
    if (still) {
      bandRoll.to(h);
      requestAnimationFrame(() => requestAnimationFrame(done));
    } else {
      // its room goes in a frame of its own, after the one that ends the glide (see `glide`)
      bandRoll.glide(h).then(() => requestAnimationFrame(done));
    }
  }
  el.querySelector('button').addEventListener('click', () => {
    hide();
    if (!preview)
      try {
        sessionStorage.setItem('sc37-band', b.id);
      } catch {}
  });
  document.body.append(el);
  // its room is already there (kept from a previous page, or a band it replaces): shown as it is
  const kept = html.classList.contains('has-band');
  room();
  watch?.observe(el);
  el.classList.add('is-kept', 'is-in');
  if (!kept) {
    const top = scrollY < 1;
    bandRoll.swap(true, el.offsetHeight);
    // at the top of the page, it scrolls back up to show the band; a visitor already reading
    // further down is left alone (the band is above, and on the next pages)
    if (top) {
      if (still) requestAnimationFrame(() => requestAnimationFrame(() => bandRoll.to(0)));
      else bandRoll.glide(0);
    }
  }
  return {
    b,
    hide,
    // taken away for the band that replaces it, the room staying as it is
    drop() {
      watch?.disconnect();
      el.remove();
    },
  };
}
// not on the pages that close a booking or a quote
if (api && !/\/(reservation\/confirmee|devis)\//.test(location.pathname)) {
  const preview = new URLSearchParams(location.search).get('apercu-bandeau');
  const closed = (id) => {
    try {
      return sessionStorage.getItem('sc37-band') === id;
    } catch {
      return false;
    }
  };
  const html = document.documentElement;
  // the band of the previous pages, at once; the server then says whether it still stands
  const before = preview ? null : keptBand();
  let shown = before && !closed(before.id) ? showBand(before, false) : null;
  // room made in the head for a band that is not shown after all
  if (!shown) html.classList.remove('has-band');
  fetch(`${api}/api/promo${preview ? `?apercu=${encodeURIComponent(preview)}` : ''}`)
    .then((r) => (r.ok ? r.json() : null))
    .then((j) => {
      const b = j?.banner;
      if (!b) {
        // no band any more: the one kept goes
        if (j && shown) {
          shown.hide();
          try {
            localStorage.removeItem(BAND_KEPT);
          } catch {}
        }
        return;
      }
      if (!preview && closed(b.id)) return;
      if (shown) {
        if (JSON.stringify(shown.b) === JSON.stringify(b)) return;
        // another band, or new words: it takes the place of the first, in the same room
        shown.drop();
      }
      shown = showBand(b, !!preview);
    })
    .catch(() => {});
} else document.documentElement.classList.remove('has-band');

// ---------------------------------------------------------------- contact form
/** the car typed in one line, as the server reads it: its make (the first word), then the rest;
 *  a make on its own says that the model is still to ask */
const carParts = (v) => {
  const words = String(v || '').replace(/[,;]+/g, ' ').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  return { make: words[0] || '', model: words.slice(1).join(' ').slice(0, 40) || (words.length ? '(modèle à préciser)' : '') };
};
/** the message, or the line the workshop reads when the visitor wrote none (the server,
 *  booking/store.js, wants one) */
const messageOf = (d) => String(d.get('message') || '').trim() || 'Aucune précision ajoutée : à voir avec le client.';
/** « Comment nous avez-vous connus ? »: the answer chosen in the list (none: an empty list) */
const heardIn = (d) => d.getAll('connu').filter(Boolean);
/** the same as one line, « Autre : … » with its text */
const howHeardLine = (d) => {
  const other = String(d.get('connu_autre') || '').replace(/\s+/g, ' ').trim();
  return heardIn(d)
    .map((c) => (c === 'Autre' && other ? `Autre : ${other}` : c))
    .join(', ');
};
const form = document.querySelector('[data-form]');
if (form) {
  const status = form.querySelector('[data-form-status]');
  // the earliest wished date is today (the page itself may be older)
  const dateInput = form.querySelector('input[type="date"]');
  if (dateInput) dateInput.min = new Date().toISOString().slice(0, 10);
  // prefill from a simulator ("demander ce devis") or a service page link
  const q = new URLSearchParams(location.search);
  // the pages of one job of a service (content/landings.js) are asked under that service
  const presta = { 'traitement-ceramique': 'detailing-carrosserie', 'pare-brise-irise': 'vitres-teintees' }[q.get('prestation')] || q.get('prestation');
  if (presta) form.querySelectorAll(`input[name="prestations"][value="${CSS.escape(presta)}"]`).forEach((i) => (i.checked = true));
  const config = q.get('config');
  const vehicle = q.get('vehicule');
  // asked for another car than the one known (src/js/tint-simple.js): that one is not written here
  if (q.has('autre')) form.querySelector('#f-car')?.setAttribute('data-other', '');
  const forfait = q.get('forfait');
  const msg = form.querySelector('[name="message"]');
  if (msg && !msg.value && (config || vehicle || forfait)) {
    // detailing packages (content/sections/detailing-carrosserie.js); the iridescent windshield film
    // alone (/pare-brise-irise/)
    const label = { essentiel: 'Essentiel', eclat: 'Éclat', correction: 'Correction', signature: 'Signature céramique', 'pare-brise-irise': 'Pare-brise irisé (couleur à préciser)' }[forfait];
    const lines = [config ? 'Configuration choisie sur le simulateur\u00a0:' : `Forfait souhaité\u00a0: ${label || forfait}`];
    if (config) lines.push(config);
    if (vehicle && !(config || '').includes(vehicle)) lines.push(`Catégorie de véhicule : ${vehicle}`);
    msg.value = lines.join('\n') + '\n\n';
    msg.rows = Math.min(9, Math.max(3, msg.value.split('\n').length + 1));
  }
  // the boxes ticked: an example of what to write for that service, and the way to the online
  // booking for the windows and the lights
  {
    const ticks = [...form.querySelectorAll('input[name="prestations"]')];
    const usual = msg?.placeholder || '';
    const book = form.querySelector('[data-book-hint]');
    const sync = () => {
      const on = ticks.filter((i) => i.checked);
      if (msg) msg.placeholder = on.length === 1 && on[0].dataset.hint ? on[0].dataset.hint : usual;
      if (!book) return;
      const kind = on.some((i) => i.value === 'vitres-teintees') ? 'vitres' : on.some((i) => i.value === 'feux-arriere-teintes') ? 'feux' : '';
      book.hidden = !kind || on.some((i) => !['vitres-teintees', 'feux-arriere-teintes'].includes(i.value));
      if (kind) book.querySelector('a').search = `?prestation=${kind}`;
    };
    for (const i of ticks) i.addEventListener('change', sync);
    sync();
    // the shade chosen on another page goes with a request about windows, if nothing is written
    if (msg)
      import('./voiture-connue.js').then(({ shadeNote }) => {
        const note = shadeNote();
        const say = () => {
          const windows = ticks.some((i) => i.checked && i.value === 'vitres-teintees');
          if (windows && !msg.value) msg.value = note;
          else if (!windows && msg.value === note) msg.value = '';
        };
        if (!note) return;
        for (const i of ticks) i.addEventListener('change', say);
        say();
      });
  }
  // the photos chosen, named on their button
  const photos = form.querySelector('input[type="file"]');
  const photosLabel = form.querySelector('[data-files-label]');
  if (photos && photosLabel) {
    const usual = photosLabel.textContent;
    const said = form.querySelector('#hint-files');
    const usualHint = said?.textContent || '';
    const sync = () => {
      const l = [...photos.files];
      photosLabel.textContent = l.length ? (l.length === 1 ? '1 fichier ajouté' : `${l.length} fichiers ajoutés`) : usual;
      if (said) said.textContent = l.length ? l.map((f) => f.name).join(', ').slice(0, 90) : usualHint;
      photos.closest('.upload')?.classList.toggle('has-files', l.length > 0);
    };
    photos.addEventListener('change', sync);
    form.addEventListener('reset', () => setTimeout(sync));
  }
  // the picture made on the visitor's own photo (src/js/scenes/photo.js) comes with them
  if (photos && q.has('image')) import('./sim-image.js').then((m) => (q.get('image') === 'simulation' ? m.attach(photos) : m.missing(photos))).catch(() => {});
  // the first answer given: a form begun, counted once (the statistics compare it with the
  // requests sent)
  form.addEventListener('input', () => track('formulaire'), { once: true });
  // ---- a promo or referral code (one only): checked by the booking server, said in the e-mail
  // with the result, so that the workshop knows it was valid the day the request was sent
  const codeBox = form.querySelector('[data-code-field]');
  const codeInput = codeBox?.querySelector('input');
  const codeStatus = codeBox?.querySelector('[data-code-status]');
  const deadline = codeBox?.querySelector('[data-code-deadline]');
  let codeInfo = null; // { code, line }: the check of the code typed, for the e-mail
  let stopCountdown = null;
  const cleanCode = (v) => String(v || '').toUpperCase().replace(/\s+/g, '').replace(/[^A-Z0-9-]/g, '').slice(0, 20);
  const dayFr = (ms) => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' }).format(new Date(ms)).replace(/^1 /, '1er ');
  const hideDeadline = () => {
    stopCountdown?.();
    stopCountdown = null;
    if (deadline) deadline.hidden = true;
  };
  const showDeadline = (j) => {
    hideDeadline();
    if (!deadline || !(j.expires > Date.now())) return;
    const end = j.expires + 1;
    deadline.hidden = false;
    deadline.innerHTML = `Demande à envoyer avant le <b>${deadlineText(end)}</b> · <span role="timer"></span>`;
    stopCountdown = runCountdown(deadline.querySelector('[role=timer]'), end, () => {
      deadline.textContent = `L’offre ${j.code} s’est terminée le ${deadlineText(end)}.`;
      codeInfo = null;
    });
  };
  const checkCode = async () => {
    if (!codeInput) return null;
    const code = cleanCode(codeInput.value);
    codeInput.value = code;
    if (code && codeInfo?.code === code) return codeInfo;
    codeStatus.classList.remove('is-ok', 'is-error');
    hideDeadline();
    if (!code) {
      codeInfo = null;
      codeStatus.textContent = '';
      return null;
    }
    const set = (line, text, ok) => {
      codeInfo = { code, line };
      codeStatus.textContent = text;
      if (ok != null) codeStatus.classList.add(ok ? 'is-ok' : 'is-error');
      return codeInfo;
    };
    if (!api) return set(`${code} (à vérifier par l’atelier)`, 'Votre code sera vérifié par l’atelier avec votre demande.');
    codeStatus.textContent = 'Vérification du code…';
    try {
      const res = await fetch(`${api}/api/code?code=${encodeURIComponent(code)}`, { signal: AbortSignal.timeout?.(6000) });
      const j = await res.json();
      if (j.ok && j.kind === 'promo') {
        showDeadline(j);
        const off = j.percent ? `−${j.percent} %` : `−${j.amount} €`;
        return set(`${j.code} — code promo valable le jour de la demande : ${off}${j.expires ? `, offre jusqu’au ${dayFr(j.expires)} à 23 h 59` : ''}`, `Code promo ${j.code} : ${off} appliqués à votre devis.`, true);
      }
      // a SOLAR CAR Premium card, a gift card (content/offers.js)
      if (j.ok && j.kind === 'premium') return set(`${j.code} — carte Premium${j.owner ? ` de ${j.owner}` : ''}, valable : −${j.percent} % (même e-mail que la carte à vérifier)`, `Carte Premium${j.owner ? ` de ${j.owner}` : ''} : −${j.percent} % appliqués à votre devis.`, true);
      if (j.ok && j.kind === 'cadeau') return set(`${j.code} — carte cadeau, solde ${j.balance} € (à déduire à l’atelier)`, `Carte cadeau : ${String(j.balance).replace('.', ',')} € disponibles, déduits à l’atelier.`, true);
      if (j.ok) return set(`${j.code} — code de parrainage de ${j.owner}, valable : ${j.amount} € de remise (à marquer utilisé dans l’espace atelier)`, `Code de ${j.owner} : ${j.amount} € de remise appliqués à votre devis.`, true);
      return set(`${code} — non valable le jour de la demande : ${j.error || 'code inconnu'}`, j.error || 'Ce code n’est pas reconnu.', false);
    } catch {
      return set(`${code} (n’a pas pu être vérifié : à contrôler)`, 'Le code n’a pas pu être vérifié pour le moment : il est joint à votre demande, l’atelier le vérifiera.', false);
    }
  };
  if (codeInput) {
    codeInput.addEventListener('input', () => {
      codeInfo = null;
      hideDeadline();
    });
    codeBox.querySelector('[data-code-check]')?.addEventListener('click', () => checkCode());
    codeInput.addEventListener('change', () => checkCode());
    codeInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        checkCode();
      }
    });
    // from a link (an ad, the band, the booking page): /contact/?code=NOEL
    if (q.get('code')) {
      codeInput.value = q.get('code');
      codeInput.closest('details')?.setAttribute('open', '');
      checkCode();
    }
  }
  // ---- what is missing, said in red under each field and listed at the top of the form
  const boxes = [...form.querySelectorAll('[data-required-group] input[type="checkbox"]')];
  const summary = form.querySelector('[data-form-summary]');
  const checks = [
    ...[...form.querySelectorAll('[data-error-for]')].map((err) => {
      const key = err.dataset.errorFor;
      if (key === 'prestations') return { err, label: 'la prestation souhaitée', target: boxes[0], ok: () => boxes.some((b) => b.checked) };
      const input = form.querySelector('#' + CSS.escape(key));
      const label = (form.querySelector(`label[for="${key}"]`)?.firstChild.textContent || key).trim().toLowerCase();
      return { err, label, target: input, ok: () => (input.type === 'checkbox' ? input.checked : input.value.trim() !== '' && input.checkValidity()) };
    }),
  ];
  const mark = (c, show) => {
    const bad = !c.ok();
    if (show || !bad) c.err.hidden = !bad;
    if (c.target) c.target.toggleAttribute('aria-invalid', bad && !c.err.hidden);
    return bad;
  };
  /** check every required field; `show`: reveal the red lines and the summary */
  const validate = (show) => {
    const missing = checks.filter((c) => mark(c, show));
    if (show) {
      summary.hidden = !missing.length;
      summary.innerHTML = '';
      if (missing.length) {
        const p = document.createElement('p');
        p.textContent = missing.length === 1 ? 'Pour envoyer votre demande, il manque une information :' : `Pour envoyer votre demande, il manque ${missing.length} informations :`;
        const ul = document.createElement('ul');
        for (const c of missing) {
          const li = document.createElement('li');
          const a = document.createElement('a');
          a.href = '#' + (c.target?.id || c.err.id);
          a.textContent = c.err.textContent;
          a.addEventListener('click', (e) => {
            e.preventDefault();
            c.target?.focus();
          });
          li.append(a);
          ul.append(li);
        }
        summary.append(p, ul);
      }
    } else if (!summary.hidden && !missing.length) summary.hidden = true;
    return missing;
  };
  // fixing a field clears its red line (and the summary once all is complete)
  form.addEventListener('input', () => validate(false));
  form.addEventListener('change', () => validate(false));
  form.addEventListener('focusout', (e) => {
    const c = checks.find((x) => x.target === e.target);
    if (c && e.target.value) mark(c, true);
  });
  const fields = (d) => {
    const label = (v) => form.querySelector(`input[name="prestations"][value="${CSS.escape(v)}"]`)?.parentElement.textContent.trim() || v;
    const prestations = d.getAll('prestations').map(label);
    const car = String(d.get('vehicule') || '').replace(/\s+/g, ' ').trim();
    const wish = [d.get('date_souhaitee') ? `à partir du ${new Date(d.get('date_souhaitee')).toLocaleDateString('fr-FR')}` : '', d.get('moment') || ''].filter(Boolean).join(', ');
    // the e-mail's subject, as the workshop asked: the details are in the e-mail itself
    return { prestations, car, wish, subject: 'Nouvelle demande de devis' };
  };

  // duplicates: one request at a time, and the same request sent again within 15 minutes is
  // only re-sent on purpose (a double tap, a back-and-forth, a reload never sends it twice)
  const DUP_KEY = 'sc37:derniere-demande';
  const signature = () => {
    const d = new FormData(form);
    return JSON.stringify(['nom', 'prenom', 'email', 'telephone', 'vehicule', 'message'].map((k) => String(d.get(k) || '').trim().toLowerCase()).concat(d.getAll('prestations').sort()));
  };
  const lastSent = () => {
    try {
      const v = JSON.parse(sessionStorage.getItem(DUP_KEY) || 'null');
      return v && Date.now() - v.at < 15 * 60 * 1000 ? v : null;
    } catch {
      return null;
    }
  };
  const remember = (sig) => {
    try {
      sessionStorage.setItem(DUP_KEY, JSON.stringify({ sig, at: Date.now() }));
    } catch {
      /* storage unavailable */
    }
  };
  let sending = false;
  let resendOk = false;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (sending) return;
    status.className = 'form__status';
    const sig = signature();
    const prev = lastSent();
    if (prev && prev.sig === sig && !resendOk) {
      const minutes = Math.max(1, Math.round((Date.now() - prev.at) / 60000));
      status.innerHTML = '';
      const p = document.createElement('p');
      p.textContent = `Cette demande nous a déjà été envoyée il y a ${minutes} min : inutile de la renvoyer, nous revenons vers vous.`;
      const again = document.createElement('button');
      again.type = 'button';
      again.className = 'btn btn--ghost btn--sm';
      again.textContent = 'La renvoyer quand même';
      again.addEventListener('click', () => {
        resendOk = true;
        form.querySelector('[type="submit"]').click(); // (requestSubmit: iOS 16 and later only)
      });
      status.append(p, again);
      status.classList.add('is-ok');
      return;
    }
    resendOk = false;
    const missing = validate(true);
    if (missing.length) {
      status.textContent = '';
      summary.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
      missing[0].target?.focus({ preventScroll: true });
      return;
    }
    const btn = form.querySelector('[type="submit"]');
    // bots fill the hidden field: pretend nothing happened
    if (form.elements._honey?.value || form.elements._gotcha?.value) return;
    // optional attachments: images or PDF, 10 MB in all (to the site's server: once the photos
    // are made lighter, see prepareFile)
    const fileInput = form.querySelector('input[type="file"]');
    const files = fileInput ? [...fileInput.files] : [];
    const maxMb = Number(fileInput?.dataset.maxMb || 10);
    const direct = /\/api\/demande$/.test(form.action);
    if ((!direct && files.reduce((a, f) => a + f.size, 0) > maxMb * 1024 * 1024) || files.some((f) => !/^image\/|pdf$/.test(typeOf(f)))) {
      status.textContent = `Pièces jointes : images ou PDF uniquement, ${maxMb} Mo maximum au total.`;
      status.classList.add('is-error');
      fileInput.focus();
      return;
    }
    btn.disabled = true;
    sending = true;
    status.textContent = 'Envoi en cours…';
    // the code typed and the result of its check, done again now: valid the day the request is sent
    codeInfo = null;
    const code = await checkCode();
    let acked = false;
    let reason = '';
    try {
      let res;
      if (direct) {
        // the site's own server (booking/store.js, quote/submit): one e-mail to the workshop, the
        // photos attached, answering it writes to the visitor; an acknowledgment to the visitor
        const d = new FormData(form);
        const { prestations, wish } = fields(d);
        if (files.length) status.textContent = 'Préparation des photos…';
        const prepared = [];
        for (const f of files) prepared.push(await prepareFile(f));
        if (prepared.reduce((a, f) => a + f.size, 0) > maxMb * 1024 * 1024) {
          reason = `Pièces jointes trop lourdes : ${maxMb} Mo maximum au total. Retirez un fichier, ou envoyez-le en répondant à notre e-mail.`;
          throw new Error('too heavy');
        }
        status.textContent = 'Envoi en cours…';
        res = await fetch(form.action, {
          method: 'POST',
          // plain text: no preflight request; the server reads it as JSON
          headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
          body: JSON.stringify({
            v: 2,
            firstName: d.get('prenom') || '',
            lastName: d.get('nom') || '',
            email: d.get('email') || '',
            phone: d.get('telephone') || '',
            ...carParts(d.get('vehicule')),
            services: prestations.join(', '),
            wish,
            message: messageOf(d),
            source: { channels: heardIn(d), other: String(d.get('connu_autre') || '') },
            code: String(d.get('code') || ''),
            // what the details are used for is said above the button: no box to tick
            consent: true,
            trap: String(d.get('_gotcha') || ''),
            files: prepared.map(({ name, type, data }) => ({ name, type, data })),
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json.ok) {
          // a field the server finds missing, files too heavy: said as it is
          if (res.status === 400 || res.status === 413) reason = json.error || '';
          throw new Error(json.error || String(res.status));
        }
        acked = !!json.ack;
      } else if (/formsubmit\.co\//.test(form.action)) {
        // FormSubmit AJAX endpoint: readable labels in the e-mail, reply-to = the visitor
        const d = new FormData(form);
        const { prestations, wish, subject } = fields(d);
        const payload = {
          Nom: d.get('nom') || '',
          Prénom: d.get('prenom') || '',
          email: d.get('email') || '',
          Téléphone: d.get('telephone') || '',
          Véhicule: d.get('vehicule') || '',
          'Prestation(s)': prestations.join(', '),
          'Rendez-vous souhaité': wish || 'indifférent',
          'Nous a connus': howHeardLine(d) || 'non précisé',
          ...(code ? { 'Code promo ou parrainage': code.line } : {}),
          Message: messageOf(d),
          _subject: subject,
          _template: 'table',
          _captcha: 'false',
          _honey: '',
        };
        if (files.length) {
          // with attachments: the classic multipart post FormSubmit documents for files (its
          // AJAX endpoint is not documented for uploads), then back to our thank-you page
          const root = new URL(document.querySelector('.site-header__logo')?.getAttribute('href') || '/', location.href);
          const post = document.createElement('form');
          post.method = 'post';
          post.enctype = 'multipart/form-data';
          post.action = form.action;
          post.hidden = true;
          for (const [k, v] of Object.entries({ ...payload, _next: new URL('contact/merci/', root).href })) {
            const input = document.createElement('input');
            input.type = 'hidden';
            input.name = k;
            input.value = v;
            post.append(input);
          }
          fileInput.name = 'attachment';
          post.append(fileInput); // moved with its files
          document.body.append(post);
          remember(sig);
          track('demande_envoyee', { pieces_jointes: files.length });
          sendHit({ t: 'connu', c: heardIn(d), o: String(d.get('connu_autre') || '') });
          fileRequest(d, { prestations, wish });
          post.submit();
          return;
        }
        const url = form.action.replace('formsubmit.co/', 'formsubmit.co/ajax/');
        res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload) });
        const json = await res.json().catch(() => ({}));
        // a form not activated yet ("This form needs Activation"): FormSubmit keeps the request
        // and delivers it once the workshop clicks "Activate Form". It counts as sent: asking the
        // visitor to try again made every attempt arrive as one more copy (5 on 17/11/2026)
        const held = /activat/i.test(String(json.message || ''));
        if (held) console.warn('[form] FormSubmit en attente d’activation : la demande sera transmise après activation');
        // otherwise only a confirmed success counts (the service answers success: "true" or true)
        else if (!res.ok || String(json.success) !== 'true') throw new Error(json.message || String(res.status));
      } else {
        res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
        if (!res.ok) throw new Error(String(res.status));
      }
      remember(sig);
      const heard = new FormData(form);
      // the site's server files the request itself
      if (!direct) fileRequest(heard, fields(heard));
      form.reset();
      codeInfo = null;
      if (codeStatus) codeStatus.textContent = '';
      hideDeadline();
      track('demande_envoyee', { pieces_jointes: 0 });
      // the answers to « Comment nous avez-vous connus ? », counted in the statistics
      sendHit({ t: 'connu', c: heardIn(heard), o: String(heard.get('connu_autre') || '') });
      const done = document.querySelector('[data-quote-done]');
      if (done) {
        // the confirmation takes the place of the form: what was sent, what comes next
        done.querySelector('[data-done-address]').textContent = String(heard.get('email') || '');
        done.querySelector('[data-done-mail]').hidden = !acked;
        status.textContent = '';
        form.hidden = true;
        done.hidden = false;
        done.scrollIntoView({ block: 'start', behavior: 'auto' });
        done.focus({ preventScroll: true });
      } else {
        status.textContent = 'Merci ! Votre demande a bien été envoyée. Vous avez une réponse sous 48\u00a0h ouvrées.';
        status.classList.add('is-ok');
        status.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
      }
    } catch (err) {
      // e.g. "This form needs Activation": the first request sends an activation e-mail to the
      // workshop address, to click once
      console.warn('[form]', err?.message || err);
      track('demande_erreur');
      // the request stays in the form: the visitor tries again, or calls
      const phone = document.querySelector('a[href^="tel:"]');
      status.innerHTML = '';
      const p = document.createElement('p');
      p.textContent = reason
        ? `Votre demande n’est pas partie. ${reason}`
        : 'L’envoi n’a pas abouti (connexion ou service momentanément indisponible). Votre demande est toujours là : réessayez dans un instant, ou appelez-nous.';
      const actions = document.createElement('p');
      actions.className = 'form__fallback';
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'btn btn--primary btn--sm';
      retry.textContent = 'Réessayer l’envoi';
      retry.addEventListener('click', () => form.querySelector('[type="submit"]').click());
      actions.append(retry);
      if (phone) {
        const t = document.createElement('a');
        t.className = 'btn btn--ghost btn--sm';
        t.href = phone.getAttribute('href');
        t.textContent = 'Appeler l’atelier';
        actions.append(t);
      }
      status.append(p, actions);
      status.classList.add('is-error');
    } finally {
      btn.disabled = false;
      sending = false;
    }
  });
}
