/**
 * From one page to the next (30 December 2026). The photo of the card one touches grows until it is
 * the header of the page it leads to; on the way back it returns to its card. The two photos move as
 * one: the same picture at the same place and the same size at every moment, the new one appearing
 * over the old one. Only `transform` and `opacity` move (src/styles/main.css, « from one page to the
 * next »): a phone does that without its main processor, busy with the new page just then.
 *
 * Written whole in the <head> of every page by the build (scripts/build.mjs): the next page must know
 * where its photo comes from before its first image. Browsers without transitions between pages (before
 * iOS 18.2, Chrome 126, Firefox 162) just change page, and so does whoever asked for less motion.
 *
 * A new kind of card: name it in CARDS, or write `data-passage` on the photo it carries.
 */
(() => {
  const KEY = 'sc37-photo';
  const CARDS = '.work, .service-card, .vue, .lame, .vrais__job';
  const SHOT = '.work__img, .service-card__media img, .vue__shot.is-on img, .lame img, .vrais__job img';
  const root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const header = () => document.querySelector('.service-hero__media');
  let pressed = null;
  // the photo that left this page: still known when the visitor comes back to it
  let gone = null;
  // what draws (the relief of the photos, the scenes) starts once the photo has landed: src/js/main.js
  let landed = () => {};
  if ('onpagereveal' in window) window.sc37Landed = new Promise((ok) => (landed = ok));

  /** what a frame lets one see of a box, both [left, top, width, height]: [top, right, bottom, left hidden, in %] */
  const crop = ([x, y, w, h], [X, Y, W, H]) => `inset(${[(y - Y) / H, (X + W - x - w) / W, (Y + H - y - h) / H, (x - X) / W].map((v) => `${(Math.max(0, v) * 100).toFixed(1)}%`).join(' ')})`;
  /** what a photo shows: its name, its file, the proportions of that file, how it sits in its frame, and
   *  which part of the whole photo the file holds [left, top, width], in widths of the photo
   *  (`data-cadre`, src/templates/pages.js: the header has its own cuts, for phones and for wide screens),
   *  and what its card lets one see of it */
  const read = (img) => {
    const cut = img.closest('[data-cadre]')?.dataset.cadre.split('|')[matchMedia('(max-width: 760px)').matches ? 0 : 1].split(' ').map(Number);
    const css = getComputedStyle(img);
    const src = img.currentSrc || img.src;
    const [box, frame] = [img, img.closest(CARDS) || img].map((el) => el.getBoundingClientRect()).map((r) => [r.left, r.top, r.width, r.height]);
    return {
      id: (/([\w-]+?)-(?:\d+|phone|wide-\d+)\.\w+$/.exec(src) || [])[1] || src,
      src,
      ratio: cut ? cut[3] : img.naturalWidth ? img.naturalWidth / img.naturalHeight : img.getAttribute('width') / img.getAttribute('height') || 0.75,
      at: css.objectPosition.split(' ').map((v) => (v.endsWith('%') ? parseFloat(v) / 100 : 0.5)),
      fit: css.objectFit === 'contain' ? 'min' : 'max',
      part: cut || [0, 0, 1],
      hole: crop(frame, box),
    };
  };
  /** the whole photo behind its frame [left, top, width, height]: how wide it is, its left, its top */
  const place = ([x, y, w, h], { ratio, at, fit, part }) => {
    const W = Math[fit](w, h * ratio);
    const s = W / part[2];
    return [s, x + (w - W) * at[0] - part[0] * s, y + (h - W / ratio) * at[1] - part[1] * s];
  };
  const tidy = () => {
    for (const el of document.querySelectorAll('[style*="view-transition-name"]')) el.style.viewTransitionName = '';
    root.classList.remove('arrives', 'photo-moves', 'photo-returns');
    landed();
  };

  addEventListener('click', (e) => (pressed = e.target.closest?.('a[href]')), true);

  // this page leaves
  addEventListener('pageswap', (e) => {
    if (!e.viewTransition || calm.matches) return;
    const card = e.activation?.navigationType !== 'traverse' && pressed?.closest(CARDS);
    if (card) gone = card.querySelector('[data-passage]') || card.querySelector(SHOT);
    const top = header();
    const shot = card || e.activation?.navigationType === 'traverse' ? gone : null;
    // or its own header, if one still sees it: otherwise it would come back from above the screen
    const own = !shot && top?.getBoundingClientRect().bottom > 120 ? top.querySelector('img') : null;
    // (all is read before anything is written: the page is worked out once)
    const seen = (shot || own) && JSON.stringify(read(shot || own));
    if (top && !own) top.style.viewTransitionName = 'none';
    // the words of its header go away with the page: only those of the next page come in on their own
    const words = document.querySelector('.service-hero__copy');
    if (words) words.style.viewTransitionName = 'none';
    // (a photo in relief is a canvas laid over the image)
    const over = shot?.nextElementSibling;
    if (shot) (over?.matches('canvas.relief:not([hidden])') ? over : shot).style.viewTransitionName = 'photo';
    try {
      if (seen) sessionStorage.setItem(KEY, seen);
    } catch {
      // no storage: the photo fades in
    }
  });

  // this page arrives (or is found again as it was left)
  addEventListener('pagereveal', (e) => {
    let was = null;
    try {
      was = JSON.parse(sessionStorage.getItem(KEY));
      sessionStorage.removeItem(KEY);
    } catch {
      // no storage
    }
    const move = e.viewTransition;
    if (!move || calm.matches) return tidy();
    root.classList.add('arrives', ...(gone ? ['photo-returns'] : []));
    move.finished.finally(tidy);
    const top = gone ? null : header();
    const img = gone || top?.querySelector('img');
    const now = (was || gone) && img && read(img);
    // the window its card has on the photo: it opens on the way out, closes on the way back
    root.style.setProperty('--photo-o', (gone ? now : was)?.hole || 'inset(0)');
    root.style.setProperty('--photo-e', 'inset(0)');
    if (!was || !img) return;
    if (now.id !== was.id) Object.assign(now, was, { fit: 'max' });
    if (top && !img.complete) {
      // the photo of the card, exactly where the header's own will be: it shows until that one arrives
      const [s, x, y] = place([0, 0, top.offsetWidth, top.offsetHeight], now);
      top.style.background = `url("${was.src}") ${x + was.part[0] * s}px ${y + was.part[1] * s}px / ${was.part[2] * s}px auto no-repeat`;
    }
    move.ready
      .then(() => {
        // where the browser itself saw the two photos (an address bar that comes back is then counted)
        const name = '::view-transition-group(photo)';
        const own = document.getAnimations().find((a) => a.effect?.pseudoElement === name);
        if (!own) return;
        const box = (k) => {
          const m = new DOMMatrix(k.transform);
          return [m.e, m.f, parseFloat(k.width) * m.a, parseFloat(k.height) * m.d];
        };
        const a = box(own.effect.getKeyframes()[0]);
        own.cancel();
        const b = box(getComputedStyle(root, name));
        const A = place(a, was);
        const B = place(b, now);
        const k = A[0] / B[0];
        // (from here on, places are counted from the frame of the photo that arrives)
        const old = [a[0] - b[0], a[1] - b[1]];
        const end = [1, 2].map((i) => B[i] + ((a[i - 1] - A[i]) / A[0]) * B[0] - b[i - 1]);
        const start = [1, 2].map((i) => A[i] - b[i - 1] - k * (B[i] - b[i - 1]));
        const css = (to, scale) => `translate(${to.map((v) => `${v.toFixed(1)}px`)}) scale(${scale.toFixed(4)})`;
        const vars = {
          w: `${a[2]}px`,
          h: `${a[3]}px`,
          a: css(old, 1),
          b: css(end, 1 / k),
          c: css(start, k),
          // the photo of the card may be taller than the header, or wider: never outside that frame
          e: gone ? crop([...old, a[2], a[3]], [...start, b[2] * k, b[3] * k]) : crop([0, 0, b[2], b[3]], [...end, a[2] / k, a[3] / k]),
        };
        if (!Number.isFinite(k)) return;
        for (const n in vars) root.style.setProperty(`--photo-${n}`, vars[n]);
        root.classList.add('photo-moves');
      })
      .catch(() => {});
  });

  // the next page is asked for as soon as the finger touches a link: Chrome does it from the
  // « speculationrules » of the <head>, the others from here (the host lets a page be kept a minute:
  // scripts/security.mjs). Never when the visitor saves data
  if (!HTMLScriptElement.supports?.('speculationrules') && !navigator.connection?.saveData) {
    const asked = new Set([location.pathname]);
    addEventListener(
      'pointerdown',
      (e) => {
        const a = e.target.closest?.('a[href]');
        if (!a || a.origin !== location.origin || a.target || /\.\w+$/.test(a.pathname) || asked.has(a.pathname)) return;
        asked.add(a.pathname);
        fetch(a.href.split('#')[0]).catch(() => asked.delete(a.pathname));
      },
      { capture: true, passive: true }
    );
  }
})();
