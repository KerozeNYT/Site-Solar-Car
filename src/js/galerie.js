/**
 * « Plein écran » (30 December 2026, after the workshop's question: « un effet 3D ? genre plus
 * immersif aussi ? »): the photos of the workshop one after the other, as large as the screen. Each
 * is a window (relief.js): the car stands out when the strip slides, when the mouse moves, when the
 * phone tilts. Without a graphics card, or with less motion asked for, the same photos stay flat.
 *
 * The strip is an ordinary scroller (finger, wheel, arrow keys, buttons) in a <dialog>: Escape, the
 * browser's or the phone's « back » and the cross all close it. The list of the photos comes from
 * /assets/galerie-<…>.json (scripts/render.mjs), read when it opens. Opened by [data-vue], see main.js.
 */
const ICON = {
  close: 'M5 5l14 14M19 5L5 19',
  prev: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
};
const icon = (d) => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="${d}"/></svg>`;
const TILT = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M9 4.5h6a1.5 1.5 0 0 1 1.5 1.5v12a1.5 1.5 0 0 1-1.5 1.5H9A1.5 1.5 0 0 1 7.5 18V6A1.5 1.5 0 0 1 9 4.5zM4 8.5c-1.3 2.2-1.3 4.8 0 7M20 8.5c1.3 2.2 1.3 4.8 0 7"/></svg>';
const RP = '/img/realisations/';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

let list = null;
let open = null;

const read = async () => {
  list ||= fetch(document.body.dataset.galerie).then((r) => {
    if (!r.ok) throw new Error(`galerie ${r.status}`);
    return r.json();
  });
  try {
    return await list;
  } catch (err) {
    list = null;
    throw err;
  }
};

/** the photo grows from its place in the page to the whole screen, and back (Chrome, Safari, Firefox) */
function morph(from, change, to) {
  if (calm || !document.startViewTransition || !from) return change();
  const name = (el, value) => el && (el.style.viewTransitionName = value);
  name(from, 'vue');
  const t = document.startViewTransition(async () => {
    name(from, '');
    await change();
    name(to(), 'vue');
  });
  return t.finished.catch(() => {}).then(() => name(to(), ''));
}
/** what shows the photo in the page: its canvas in relief once there is one */
const shown = (img) => {
  const c = (img?.closest('picture') || img)?.nextElementSibling;
  return c?.matches?.('canvas.relief:not([hidden])') ? c : img;
};

/** opens at photo `id` (the first one without it); `img`: the picture of the page that was touched */
export async function openGallery({ id, img, engine }) {
  if (open) return;
  open = {};
  let photos;
  try {
    photos = await read();
  } catch (err) {
    open = null;
    throw err;
  }
  let at = Math.max(0, photos.findIndex((p) => p.id === id));
  const root = document.documentElement;
  const dialog = document.createElement('dialog');
  dialog.className = 'vue';
  dialog.setAttribute('aria-label', 'Photos de l’atelier en plein écran');
  dialog.innerHTML = `
    <div class="vue__strip" tabindex="0" role="group" aria-label="Photos, une à la fois (flèches gauche et droite)" autofocus>${photos
      .map((p) => `<figure class="vue__shot"><img alt="${esc(p.alt)}" width="1200" height="1600" decoding="async" draggable="false"${p.focus ? ` style="object-position:${esc(p.focus)}"` : ''}></figure>`)
      .join('')}</div>
    <div class="vue__bar"><p class="vue__count" aria-live="polite"></p><button class="vue__btn vue__tilt" type="button" hidden aria-label="Faire bouger la photo en inclinant le téléphone">${TILT}</button><button class="vue__btn vue__close" type="button" aria-label="Fermer">${icon(ICON.close)}</button></div>
    <button class="vue__btn vue__way vue__way--prev" type="button" aria-label="Photo précédente">${icon(ICON.prev)}</button>
    <button class="vue__btn vue__way vue__way--next" type="button" aria-label="Photo suivante">${icon(ICON.next)}</button>
    <div class="vue__text"><p class="vue__car"></p><p class="vue__what"></p><div class="vue__links"><a class="btn btn--gold btn--sm vue__quote">Un devis pour ma voiture</a><a class="btn btn--ghost btn--sm vue__page">Voir ce travail</a></div></div>`;
  const $ = (s) => dialog.querySelector(s);
  const strip = $('.vue__strip');
  const figures = [...strip.children];
  const imgOf = (i) => figures[i]?.firstElementChild;

  /** a photo in its large version; the relief waits for it */
  const load = (i, first) => {
    const el = imgOf(i);
    if (!el || el.dataset.ready) return;
    el.dataset.ready = '1';
    const large = `${RP}${photos[i].id}-1280.webp`;
    const small = `${RP}${photos[i].id}-960.webp`;
    el.srcset = `${small} 960w, ${large} 1280w`;
    // a phone shows the middle of the photo, as high as the screen: 3/4 of its height wide
    el.sizes = first ? '75vh' : '(max-aspect-ratio: 3/4) 75vh, 75vh';
    el.src = small;
  };
  const show = (i) => {
    at = i;
    const p = photos[i];
    [i, i + 1, i - 1, i + 2].forEach((k) => load(k));
    figures.forEach((f, k) => {
      f.classList.toggle('is-on', k === i);
      f.toggleAttribute('inert', k !== i && innerWidth <= innerHeight);
      const el = f.firstElementChild;
      const close = Math.abs(k - i) <= 1;
      if (engine && !engine.stopped && !photos[k].flat && el.dataset.ready && f.dataset.near !== String(close)) {
        if (close) engine.add(el, { strength: 0.13, pan: 0.16, limit: 2.2e6, stage: true });
        engine.watch(el, close);
        f.dataset.near = close;
      }
    });
    $('.vue__count').textContent = `${i + 1} sur ${photos.length}`;
    $('.vue__car').textContent = p.car;
    $('.vue__what').textContent = p.what || '';
    $('.vue__quote').href = p.service ? `/contact/?prestation=${encodeURIComponent(p.service)}` : '/contact/';
    // the page of this work, unless one is on it already
    const more = $('.vue__page');
    more.href = p.page;
    more.textContent = p.go || 'Voir ce travail';
    more.hidden = p.page === location.pathname;
    $('.vue__way--prev').disabled = i === 0;
    $('.vue__way--next').disabled = i === photos.length - 1;
  };
  const middle = (f) => f.offsetLeft + f.offsetWidth / 2 - strip.clientWidth / 2;
  const go = (i, how = calm ? 'auto' : 'smooth') => figures[i] && strip.scrollTo({ left: middle(figures[i]), behavior: how });

  let timer = 0;
  strip.addEventListener(
    'scroll',
    () => {
      cancelAnimationFrame(timer);
      timer = requestAnimationFrame(() => {
        const x = strip.scrollLeft;
        let best = 0;
        for (let i = 1; i < figures.length; i++) if (Math.abs(middle(figures[i]) - x) < Math.abs(middle(figures[best]) - x)) best = i;
        if (best !== at) show(best);
      });
    },
    { passive: true }
  );
  // a mouse wheel turns the photos one by one (a trackpad slides the strip by itself)
  let turned = 0;
  strip.addEventListener(
    'wheel',
    (e) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      e.preventDefault();
      if (Math.abs(e.deltaY) < 8 || e.timeStamp - turned < 420) return;
      turned = e.timeStamp;
      go(at + Math.sign(e.deltaY));
    },
    { passive: false }
  );
  dialog.addEventListener('keydown', (e) => {
    const to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: photos.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    go(to);
  });
  $('.vue__way--prev').addEventListener('click', () => go(at - 1));
  $('.vue__way--next').addEventListener('click', () => go(at + 1));
  // on the photo: a neighbour comes to the middle; the one in the middle hides or shows the words
  strip.addEventListener('click', (e) => {
    const k = figures.indexOf(e.target.closest('.vue__shot'));
    if (k >= 0 && k !== at) go(k);
    else dialog.classList.toggle('is-bare');
  });
  const tilt = $('.vue__tilt');
  // an iPhone only gives its movements after a tap
  tilt.hidden = !engine || engine.stopped || engine.tilting || typeof window.DeviceOrientationEvent?.requestPermission !== 'function' || !matchMedia('(pointer: coarse)').matches;
  tilt.addEventListener('click', async () => {
    tilt.hidden = await engine.askTilt();
    if (!tilt.hidden) tilt.disabled = true;
  });

  // -------------------------------------------------------------- opening and closing
  const turn = () => go(at, 'auto');
  let leaving = false;
  const close = async () => {
    if (leaving) return;
    leaving = true;
    removeEventListener('popstate', close);
    removeEventListener('resize', turn);
    // back to the picture of the page, if it still shows this photo
    const same = img?.isConnected && (img.currentSrc || img.src).includes(`/${photos[at].id}-`);
    const from = shown(imgOf(at));
    await morph(
      from,
      () => {
        engine?.focusOn(null);
        dialog.close();
        dialog.remove();
        root.classList.remove('vue-open');
      },
      () => (same ? shown(img) : null)
    );
    figures.forEach((f) => engine?.forget(f.firstElementChild));
    open = null;
  };
  // the cross and Escape go through « back », so that nothing is left behind in the history
  const back = () => (history.state?.vue ? history.back() : close());
  $('.vue__close').addEventListener('click', back);
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    back();
  });

  load(at, true);
  await imgOf(at).decode?.().catch(() => {});
  await morph(
    img ? shown(img) : null,
    () => {
      root.classList.add('vue-open');
      document.body.append(dialog);
      dialog.showModal();
      strip.focus({ preventScroll: true });
      go(at, 'auto');
      engine?.focusOn(dialog);
    },
    () => imgOf(at)
  );
  show(at);
  history.pushState({ vue: true }, '');
  addEventListener('popstate', close);
  addEventListener('resize', turn, { passive: true });
  dispatchEvent(new CustomEvent('sc37:vue', { detail: { photo: photos[at].id } }));
}
