/*
 * From page to page without leaving the workshop: the next page's HTML is fetched, its <main>
 * takes the place of the present one, and the camera flies from one to the other. The addresses,
 * the back button, the titles and the tags are those of the real pages: without this file, or if
 * anything fails, the links simply open the pages.
 */
const html = document.documentElement;
// the pages that keep a normal opening: payments under way, the client app, tests, files
const PLAIN = /^\/(appli|design|devis|reservation|premium|carte-cadeau|politique|mentions|conditions)/;
const TAGS = 'meta[name="description"], meta[name="robots"], link[rel="canonical"], meta[property^="og:"], meta[name^="twitter:"], script[type="application/ld+json"]';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function startRouter({ director, onPage, resolve = (p) => p, toPath = (u) => u.pathname, push, plain = PLAIN }) {
  const kept = new Map(); // path → promise of the page's document
  let going = 0;
  const here = () => toPath(new URL(location.href));
  let current = here();
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

  const get = (path) => {
    if (!kept.has(path)) {
      kept.set(
        path,
        fetch(resolve(path), { credentials: 'same-origin' })
          .then((r) => {
            if (!r.ok) throw new Error(`HTTP ${r.status}`);
            return r.text();
          })
          .then((t) => new DOMParser().parseFromString(t, 'text/html'))
          .catch((e) => {
            kept.delete(path);
            throw e;
          })
      );
      if (kept.size > 14) kept.delete(kept.keys().next().value);
    }
    return kept.get(path);
  };

  /** the link this click follows, if it stays on the site */
  const linkOf = (a) => {
    if (!a || a.target === '_blank' || a.hasAttribute('download') || a.dataset.scroll !== undefined) return null;
    const raw = a.getAttribute('href') || '';
    if (!raw || raw.startsWith('#') || /^(tel|mailto|sms|javascript):/i.test(raw)) return null;
    const u = new URL(a.href, location.href);
    if (u.origin !== location.origin) return null;
    const path = toPath(u, raw);
    if (!path || plain.test(path) || !/\/$/.test(path)) return null;
    return { path, search: u.search, hash: u.hash && !u.hash.startsWith('#/') ? u.hash : '', url: u };
  };

  async function go(path, { hash = '', search = '', y = 0, pop = false } = {}) {
    const id = ++going;
    const page = get(path);
    html.classList.add('is-going');
    const main = document.getElementById('contenu');
    const film = document.querySelector('[data-film].is-live');
    // the camera leaves at once towards the next page's first scene
    if (director?.ready && !film) director.leave?.(path);
    const out = calm ? 0 : 320;
    main.classList.add('is-leaving');
    let doc;
    try {
      [doc] = await Promise.all([page, wait(out)]);
    } catch {
      location.href = resolve(path) + search + hash;
      return;
    }
    if (id !== going) return;
    const next = doc.getElementById('contenu');
    if (!next || !doc.body.classList.contains('monde-on')) {
      location.href = resolve(path) + search + hash;
      return;
    }
    if (!pop) push ? push(path, search, hash) : history.pushState({ y: 0 }, '', path + search + hash);
    current = path;
    // the page's own words for the browser and the search engines
    document.title = doc.title;
    document.head.querySelectorAll(TAGS).forEach((x) => x.remove());
    doc.head.querySelectorAll(TAGS).forEach((x) => document.head.append(document.importNode(x, true)));
    // the seasonal classes and the settings of the body stay, the page's own change
    document.body.className = doc.body.className;
    // still picture under the canvas: that of the new page (seen only without 3D)
    const still = document.querySelector('.monde__still');
    const still2 = doc.querySelector('.monde__still');
    if (still && still2) still.replaceWith(document.importNode(still2, true));
    dispatchEvent(new CustomEvent('monde:depart'));
    const el = document.importNode(next, true);
    main.replaceWith(el);
    document.querySelectorAll('.site-header a[href], .site-footer a[href]').forEach((a) => {
      const l = linkOf(a);
      l && l.path === path ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
    });
    html.classList.remove('is-going');
    const target = hash && el.querySelector(hash);
    const top = pop ? y : 0;
    html.style.scrollBehavior = 'auto';
    if (target) target.scrollIntoView({ block: 'start' });
    else scrollTo(0, top);
    html.style.scrollBehavior = '';
    onPage(path, { search });
    // the reading starts again at the top of the page
    const h1 = el.querySelector('h1');
    if (h1) {
      h1.tabIndex = -1;
      h1.focus({ preventScroll: true });
    }
    el.classList.add('is-arriving');
    setTimeout(() => el.classList.remove('is-arriving'), 1400);
  }

  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const l = linkOf(e.target.closest('a[href]'));
    if (!l) return;
    if (l.path === current && !l.search) {
      if (!l.hash) {
        e.preventDefault();
        scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
      }
      return;
    }
    e.preventDefault();
    history.replaceState({ ...history.state, y: scrollY }, '');
    go(l.path, l);
  });
  // the next page is on its way as soon as the pointer or the finger is on its link; the camera
  // of the workshop looks at it
  const soon = (e) => {
    const l = e.target instanceof Element && linkOf(e.target.closest('a[href]'));
    if (l && l.path !== current) get(l.path).catch(() => {});
  };
  document.addEventListener('pointerover', soon, { passive: true });
  document.addEventListener('touchstart', soon, { passive: true });
  document.addEventListener('focusin', soon);
  let ty = 0;
  addEventListener('scroll', () => {
    clearTimeout(ty);
    ty = setTimeout(() => !html.classList.contains('is-going') && history.replaceState({ ...history.state, y: scrollY }, ''), 200);
  }, { passive: true });
  addEventListener('popstate', (e) => {
    const path = here();
    if (path === current) return;
    go(path, { pop: true, y: e.state?.y || 0 });
  });
  return { go, get };
}
