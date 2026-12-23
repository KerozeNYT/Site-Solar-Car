/*
 * The workshop behind the pages (docs/MONDE-3D.md). This small file starts with every page: the
 * sheets, the page-to-page navigation; the 3D itself (stage.js) comes once the page is loaded,
 * over the still picture of the same view. Without 3D (reduced motion, data saver, old device),
 * the still pictures stay and the pages read the same.
 */
import { startSheets } from './sheets.js';
import { startRouter } from './router.js';
import { startShowroom } from './showroom.js';
import { PAGES, pageOf } from './scenes.js';

/** a device that could not follow is not asked again during the visit */
const gaveUp = (now) => {
  try {
    if (now) sessionStorage.setItem('monde', 'off');
    return sessionStorage.getItem('monde') === 'off' && !/[?&]q=\w/.test(location.search);
  } catch {
    return false;
  }
};

export function startMonde({ root, live, webgl, onPage }) {
  const html = document.documentElement;
  const extra = window.__apercu || {}; // the private previews live at other addresses
  const collect = startSheets();
  html.classList.add('monde-js');
  let unshow = startShowroom();
  collect();

  let d = null;
  let kit = null;
  let starting = null;
  let path = (extra.toPath || ((u) => u.pathname))(new URL(location.href)) || '/';
  const sync = () => {
    html.dataset.page = path === '/' ? 'home' : pageOf(path).hero || 'page';
  };
  sync();

  const start = () =>
    (starting ||= (async () => {
      if (!live || gaveUp() || !webgl()) return void html.classList.add('monde-off');
      html.classList.add('monde-loading');
      kit = await import('./stage.js');
      const x = new kit.Director(root);
      x.page = pageOf(path);
      kit.setConsoles(x);
      const from = path;
      d = x;
      x.onResign = () => {
        d = null;
        gaveUp(true);
        document.querySelector('.hud')?.remove();
        document.querySelectorAll('.console').forEach((c) => c.remove());
      };
      await x.start();
      if (path !== from) x.setPage(path);
      html.classList.remove('monde-loading');
      kit.startHud(x);
      peeks(x);
      window.sc37Monde = x;
    })().catch((err) => {
      console.warn('[monde] still pictures', err);
      html.classList.remove('monde-loading', 'monde-live');
      html.classList.add('monde-off');
      d = null;
    }));

  /** a service pointed at in the menu or in a list: the workshop shows it behind */
  const peeks = (x) => {
    let t = 0;
    const of = (e) => {
      const a = e.target instanceof Element && e.target.closest('.site-nav a[href], .related__list a, [data-peek]');
      if (!a) return null;
      if (a.dataset.peek) return a.dataset.peek;
      const p = (extra.toPath || ((u) => u.pathname))(new URL(a.href, location.href), a.getAttribute('href'));
      return PAGES[p]?.hero || null;
    };
    const look = (e) => {
      if (e.pointerType === 'touch') return;
      const s = of(e);
      clearTimeout(t);
      t = setTimeout(() => x.peek(s), s ? 90 : 260);
    };
    document.addEventListener('pointerover', look, { passive: true });
    document.addEventListener('focusin', look);
  };

  startRouter({
    director: {
      get ready() {
        return !!d?.ready;
      },
      leave: (p) => d?.leave(p),
    },
    onPage(p) {
      path = p;
      sync();
      onPage(p);
      unshow?.();
      unshow = startShowroom();
      collect();
      if (d) {
        kit.setConsoles(d);
        if (d.ready) d.setPage(p);
        else d.page = pageOf(p);
      } else if (p !== '/') start();
    },
    ...extra,
  });

  // when to light the workshop: at once on the pages where it is on screen, after the page's own
  // text and pictures; on the home page, when the film nears its end or a link is pointed at
  const soon = (f) => ('requestIdleCallback' in window ? requestIdleCallback(f, { timeout: 1800 }) : setTimeout(f, 400));
  const loaded = (f) => (document.readyState === 'complete' ? soon(f) : addEventListener('load', () => soon(f), { once: true }));
  const film = document.querySelector('[data-film]');
  if (!film) return void loaded(start);
  const near = () => {
    const f = document.querySelector('[data-film]');
    if (f && scrollY < f.offsetTop + f.offsetHeight * 0.45) return;
    removeEventListener('scroll', near);
    start();
  };
  loaded(() => {
    addEventListener('scroll', near, { passive: true });
    near();
    document.addEventListener('pointerover', function f(e) {
      if (!(e.target instanceof Element) || !e.target.closest('.site-nav a[href], .chapter a[href]')) return;
      document.removeEventListener('pointerover', f);
      start();
    }, { passive: true });
  });
}
