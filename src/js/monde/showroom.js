/*
 * Two parts of the pages that the workshop turns into something to handle:
 * - the list of services of the home page: the service pointed at moves the camera, the lights
 *   and the car behind it (on its own, one after the other, until the visitor takes over);
 * - the photos of real jobs: a row of prints standing on the workshop's floor, turned by the
 *   finger, the mouse, the arrows or the keyboard (the page's own list, scrolled sideways).
 * Without this file both are the plain lists of the page.
 */
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// ------------------------------------------------------------------ the services
const SCENE = ['home/tint', 'home/tail', 'home/wash', 'home/wrap', 'home/stars', 'home/head'];
const PACE = 5600; // ms on each service while nobody touches the list

export function startServices(root) {
  const list = root.querySelector('#prestations .service-grid');
  if (!list) return null;
  const cards = [...list.children];
  const part = list.closest('[data-scene]');
  list.classList.add('is-list');
  list.style.setProperty('--pace', `${PACE}ms`);
  let on = -1;
  let hands = false; // the visitor has taken over
  let timer = 0;
  let seen = false;
  const show = (i) => {
    if (i === on) return;
    on = i;
    cards.forEach((c, j) => c.classList.toggle('is-on', j === i));
    window.sc37Monde?.choose(SCENE[i] || null);
  };
  const next = () => {
    clearTimeout(timer);
    if (hands || !seen || calm() || !list.isConnected) return list.classList.remove('is-auto');
    list.classList.add('is-auto');
    show((on + 1) % cards.length);
    timer = setTimeout(next, PACE);
  };
  const take = (i) => {
    hands = true;
    clearTimeout(timer);
    list.classList.remove('is-auto');
    show(i);
  };
  cards.forEach((c, i) => {
    c.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && take(i));
    c.addEventListener('focusin', () => c.matches(':focus-visible, :has(:focus-visible)') && take(i));
    // under the finger: the first touch shows the service, « Découvrir » or a second touch opens it
    let touch = false;
    c.addEventListener('pointerdown', (e) => (touch = e.pointerType !== 'mouse'));
    c.addEventListener('click', (e) => {
      if (!touch || c.classList.contains('is-on')) return;
      e.preventDefault();
      take(i);
    });
  });
  const io = new IntersectionObserver(
    ([e]) => {
      seen = e.isIntersecting;
      if (seen && !hands) timer = setTimeout(next, on < 0 ? 1500 : 600);
      else clearTimeout(timer);
    },
    { rootMargin: '-35% 0px -35% 0px' }
  );
  io.observe(part);
  const ready = () => list.isConnected && on >= 0 && window.sc37Monde?.choose(SCENE[on]);
  addEventListener('monde:pret', ready, { once: true });
  return () => {
    clearTimeout(timer);
    io.disconnect();
  };
}

// ------------------------------------------------------------------ the photos
const ARROW = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" d="${d}"/></svg>`;

function flow(ul) {
  const box = document.createElement('div');
  box.className = 'flow';
  ul.replaceWith(box);
  const many = ul.children.length > 6;
  const nav = document.createElement('div');
  nav.className = 'flow__nav';
  nav.innerHTML = `<button type="button" class="flow__btn" data-go="-1" aria-label="Voiture précédente">${ARROW('m14.500 5-7 7 7 7')}</button>
    <p class="flow__count" aria-live="polite"></p>
    <button type="button" class="flow__btn" data-go="1" aria-label="Voiture suivante">${ARROW('m9.500 5 7 7-7 7')}</button>
    ${many ? '<button type="button" class="console__mini flow__all" aria-pressed="false">Tout voir en grille</button>' : ''}`;
  box.append(ul, nav);
  ul.classList.add('is-flow');
  ul.tabIndex = 0;
  const count = nav.querySelector('.flow__count');
  let cards = [];
  let step = 1;
  let at = -1;
  let raf = 0;

  const visible = () => [...ul.children].filter((c) => !c.hidden);
  const mid = () => ul.scrollLeft + ul.clientWidth / 2;
  const draw = () => {
    raf = 0;
    if (!ul.classList.contains('is-flow')) return;
    let best = 0;
    let d = Infinity;
    const m = mid();
    cards.forEach((c, i) => {
      const p = (c.x - m) / step;
      const a = Math.abs(p);
      if (a < d) (d = a), (best = i);
      const s = c.el.style;
      s.setProperty('--p', clamp(p, -4, 4).toFixed(3));
      s.setProperty('--a', Math.min(4, a).toFixed(3));
      s.zIndex = String(60 - Math.round(a * 8));
      s.visibility = a > 4.6 ? 'hidden' : '';
    });
    if (best !== at) {
      at = best;
      cards.forEach((c, i) => c.el.classList.toggle('is-center', i === best));
      count.textContent = `${best + 1} / ${cards.length}`;
      nav.querySelector('[data-go="-1"]').disabled = best === 0;
      nav.querySelector('[data-go="1"]').disabled = best === cards.length - 1;
    }
  };
  const ask = () => (raf ||= requestAnimationFrame(draw));
  const layout = () => {
    if (!ul.classList.contains('is-flow') || !ul.clientWidth) return;
    cards = visible().map((el) => ({ el, x: el.offsetLeft + el.offsetWidth / 2 }));
    step = cards.length > 1 ? cards[1].x - cards[0].x : ul.clientWidth;
    at = -1;
    draw();
  };
  const go = (i, how = 'smooth') => {
    const c = cards[clamp(i, 0, cards.length - 1)];
    if (c) ul.scrollTo({ left: c.x - ul.clientWidth / 2, behavior: calm() ? 'auto' : how });
  };
  const first = () => {
    layout();
    go(cards.length > 5 ? 2 : Math.floor((cards.length - 1) / 2), 'instant');
    draw();
  };
  ul.addEventListener('scroll', ask, { passive: true });
  let w = 0;
  new ResizeObserver(() => {
    if (Math.abs(ul.clientWidth - w) < 2) return;
    w = ul.clientWidth;
    const keep = at;
    layout();
    keep < 0 ? first() : go(keep, 'instant');
  }).observe(ul);
  // the filters of the page hide some of the jobs
  new MutationObserver(first).observe(ul, { subtree: true, attributes: true, attributeFilter: ['hidden'] });

  nav.addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]');
    if (b) go(at + +b.dataset.go);
  });
  nav.querySelector('.flow__all')?.addEventListener('click', (e) => {
    const grid = ul.classList.toggle('is-flow') === false;
    box.classList.toggle('is-grid', grid);
    e.currentTarget.setAttribute('aria-pressed', String(grid));
    e.currentTarget.textContent = grid ? 'Revenir à la galerie' : 'Tout voir en grille';
    if (grid) for (const c of ul.children) c.removeAttribute('style');
    else requestAnimationFrame(first);
    dispatchEvent(new Event('resize'));
  });
  ul.addEventListener('keydown', (e) => {
    if (e.target.matches('input') || !/^Arrow(Left|Right)$/.test(e.key) || !ul.classList.contains('is-flow')) return;
    e.preventDefault();
    go(at + (e.key === 'ArrowRight' ? 1 : -1));
  });
  ul.addEventListener('focusin', (e) => {
    const i = cards.findIndex((c) => c.el.contains(e.target));
    if (i >= 0 && i !== at && e.target.matches(':focus-visible')) go(i);
  });
  // the mouse takes hold of the row; a print at the side comes to the middle when clicked
  let grab = null;
  let moved = false;
  ul.addEventListener('dragstart', (e) => e.preventDefault());
  ul.addEventListener('pointerdown', (e) => {
    moved = false;
    if (e.pointerType !== 'mouse' || e.button || e.target.closest('input') || !ul.classList.contains('is-flow')) return;
    grab = { x: e.clientX, left: ul.scrollLeft, t: performance.now(), v: 0, lx: e.clientX };
  });
  addEventListener('pointermove', (e) => {
    if (!grab) return;
    const dx = e.clientX - grab.x;
    if (!moved && Math.abs(dx) < 6) return;
    moved = true;
    ul.classList.add('is-grabbed');
    const now = performance.now();
    grab.v = grab.v * 0.6 + ((e.clientX - grab.lx) / Math.max(1, now - grab.t)) * 0.4;
    grab.lx = e.clientX;
    grab.t = now;
    ul.scrollLeft = grab.left - dx * 1.1;
  }, { passive: true });
  addEventListener('pointerup', () => {
    if (!grab) return;
    const v = grab.v;
    grab = null;
    if (!moved) return;
    const to = Math.round((mid() - v * 260 - cards[0].x) / step);
    go(to);
    setTimeout(() => ul.classList.remove('is-grabbed'), 420);
  });
  ul.addEventListener('click', (e) => {
    if (!ul.classList.contains('is-flow')) return;
    const i = cards.findIndex((c) => c.el.contains(e.target));
    if (moved) {
      e.preventDefault();
      e.stopPropagation();
      moved = false;
    } else if (i >= 0 && i !== at) {
      e.preventDefault();
      e.stopPropagation();
      go(i);
    } else if (i >= 0 && !e.target.closest('a, input, button')) cards[i].el.querySelector('h3 a')?.click();
  }, true);
  first();
}

export function startShowroom(root = document) {
  const stop = startServices(root);
  root.querySelectorAll('ul.works').forEach((ul) => ul.children.length > 1 && !ul.closest('.flow') && flow(ul));
  return stop;
}
