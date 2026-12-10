/**
 * A service page « en chapitres » (trial, /design/vitres-teintees-chapitres/, noindex): its styles
 * and its script travel in the page itself, so nothing is added to the site's own stylesheet and
 * script while the format is only being looked at. Once kept, both move to src/styles/main.css
 * and src/js/main.js.
 */

export const chaptersCss = `
html { scroll-padding-top: calc(var(--header-h) + 72px); }
@supports (interpolate-size: allow-keywords) { :root { interpolate-size: allow-keywords; } }

/* ---- the table of contents that follows the reading */
.chapnav { position: sticky; top: var(--header-h); z-index: 45; background: rgba(7, 8, 10, 0.88); -webkit-backdrop-filter: saturate(1.3) blur(14px); backdrop-filter: saturate(1.3) blur(14px); border-bottom: 1px solid var(--line); }
.chapnav ol { position: relative; display: flex; gap: 8px; list-style: none; margin: 0 auto; padding: 10px var(--gutter); max-width: calc(var(--wide) + 2 * var(--gutter)); overflow-x: auto; scrollbar-width: none; }
.chapnav ol::-webkit-scrollbar { display: none; }
.chapnav li { flex: none; }
.chapnav a { display: inline-flex; align-items: center; min-height: 38px; padding: 0 15px; border: 1px solid var(--border-strong); border-radius: 999px; color: var(--text-2); font-size: 0.86rem; font-weight: 600; white-space: nowrap; text-decoration: none; transition: background 0.25s ease, color 0.25s ease, border-color 0.25s ease; }
.chapnav a:hover { color: var(--text); border-color: var(--accent); }
.chapnav a[aria-current] { background: var(--gold-metal); border-color: transparent; color: var(--on-accent); }
.chapnav__bar { position: absolute; inset: auto 0 -1px 0; height: 2px; background: var(--gold-metal); transform: scaleX(var(--p, 0)); transform-origin: 0 50%; }

/* ---- short explanations: one line each, the text on demand */
.chap-acc { display: grid; gap: 10px; grid-template-columns: repeat(auto-fit, minmax(min(100%, 420px), 1fr)); align-items: start; }
.chap-acc__item { border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); transition: border-color 0.3s ease; }
.chap-acc__item[open] { border-color: rgba(var(--accent-rgb), 0.4); }
.chap-acc__item summary { position: relative; display: block; cursor: pointer; list-style: none; padding: 17px 54px 17px 18px; }
.chap-acc__item summary::-webkit-details-marker { display: none; }
.chap-acc__item summary h3 { margin: 0; font-size: 1.05rem; }
.chap-acc__item summary::after { content: '+'; position: absolute; right: 18px; top: 50%; translate: 0 -50%; font-size: 1.6rem; font-weight: 400; line-height: 1; color: var(--accent); transition: rotate 0.25s ease; }
.chap-acc__item[open] summary::after { rotate: 45deg; }
.chap-acc__body { padding: 0 18px 4px; color: var(--text-2); }
.chap-acc__body p { margin: 0 0 0.8em; }

/* ---- the rest of a long text, on demand */
.chap-more { margin-top: 6px; }
.chap-more summary { display: inline-flex; align-items: center; gap: 0.5em; min-height: 44px; cursor: pointer; list-style: none; color: var(--accent); font-weight: 700; }
.chap-more summary::-webkit-details-marker { display: none; }
.chap-more summary::after { content: '↓'; transition: rotate 0.25s ease; }
.chap-more[open] summary::after { rotate: 180deg; }
.chap-more__less, .chap-more[open] .chap-more__more { display: none; }
.chap-more[open] .chap-more__less { display: inline; }
@supports (interpolate-size: allow-keywords) {
  .chap-acc__item::details-content, .chap-more::details-content { block-size: 0; overflow: clip; transition: block-size 0.4s var(--ease), content-visibility 0.4s allow-discrete; }
  .chap-acc__item[open]::details-content, .chap-more[open]::details-content { block-size: auto; }
}

/* ---- the work, step by step: cards */
.chap-steps { list-style: none; margin: 22px 0 0; padding: 0; display: grid; gap: 14px; grid-template-columns: repeat(3, 1fr); counter-reset: chap-step; }
.chap-steps li { counter-increment: chap-step; padding: 20px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
.chap-steps li::before { content: counter(chap-step, decimal-leading-zero); display: block; margin-bottom: 12px; font-family: var(--font-serif); font-style: italic; font-size: 2.4rem; line-height: 1; color: var(--accent); }
.chap-steps h3 { margin: 0 0 6px; font-size: 1.05rem; }
.chap-steps p { margin: 0; color: var(--text-2); font-size: 0.95rem; }

/* ---- a shade next to its name */
.compare--cards tbody th { white-space: nowrap; }
.chap-swatch { flex: none; display: inline-block; width: 18px; height: 18px; margin-right: 9px; vertical-align: -3px; border-radius: 5px; border: 1px solid rgba(255, 255, 255, 0.38); background: linear-gradient(rgba(4, 5, 7, var(--d)), rgba(4, 5, 7, var(--d))), linear-gradient(135deg, #e6eef6, #9db4ca); }

/* ---- real photos between two chapters */
.chap-band { margin: 0; padding-block: clamp(22px, 4vw, 52px); }
.chap-band__strip { display: grid; grid-template-columns: 1fr 1fr; gap: clamp(8px, 1.2vw, 16px); width: min(100% - 2 * var(--gutter), var(--wide)); margin-inline: auto; }
.chap-band__shot { overflow: hidden; border-radius: calc(var(--radius) + 4px); border: 1px solid var(--line); background: var(--surface-solid); }
.chap-band__shot img { display: block; width: 100%; height: auto; aspect-ratio: 4 / 3; object-fit: cover; }
.chap-band figcaption { display: flex; flex-wrap: wrap; gap: 4px 22px; margin-top: 12px; font-size: 0.86rem; color: var(--text-3); }
.chap-band figcaption a { color: var(--text); font-weight: 600; }

/* ---- phones: what was a long column becomes a row to slide */
@media (max-width: 760px) {
  .chap-steps, .chap-band__strip, .page-chapters .works, .compare--cards tbody { display: grid; grid-template-columns: none; grid-auto-flow: column; gap: 12px; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; width: auto; margin-inline: calc(var(--gutter) * -1); padding-inline: var(--gutter); scroll-padding-inline: var(--gutter); }
  .chap-steps::-webkit-scrollbar, .chap-band__strip::-webkit-scrollbar, .page-chapters .works::-webkit-scrollbar, .compare--cards tbody::-webkit-scrollbar { display: none; }
  .chap-steps { grid-auto-columns: 80%; }
  .chap-band__strip { grid-auto-columns: 86%; margin-inline: 0; }
  .page-chapters .works { grid-auto-columns: 86%; padding-bottom: 6px; }
  .compare--cards tbody { grid-auto-columns: 80%; }
  .chap-steps > li, .chap-band__shot, .page-chapters .works > li, .compare--cards tr { scroll-snap-align: start; }
  .chap-band__shot img { aspect-ratio: 4 / 5; }

  /* the shades: one card each instead of a wide table */
  .compare.compare--cards { overflow: visible; border: 0; border-radius: 0; background: none; }
  .compare--cards .compare__table { display: flex; flex-direction: column; min-width: 0; }
  .compare--cards thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .compare--cards caption { order: 2; padding: 12px 0 0; }
  .compare--cards tr { display: block; padding: 18px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
  .compare--cards tbody th { display: flex; align-items: center; padding: 0 0 4px; border: 0; font-family: var(--font-serif); font-style: italic; font-weight: 400; font-size: 2rem; line-height: 1.1; color: var(--accent); }
  .compare--cards tbody th .chap-swatch { width: 30px; height: 30px; margin-right: 12px; border-radius: 8px; }
  .compare--cards td { display: block; padding: 10px 0 0; border: 0; }
  .compare--cards td::before { content: attr(data-label); display: block; margin-bottom: 2px; font-family: var(--font-mono); font-size: 0.7rem; letter-spacing: 0.08em; text-transform: uppercase; color: var(--text-3); }
}
@media (min-width: 761px) and (max-width: 1100px) {
  .chap-steps { grid-template-columns: repeat(2, 1fr); }
}

/* ---- the photos come in with the scroll (browsers that can; never with reduced motion) */
@media (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: view()) {
    .chap-band__strip { animation: chap-rise linear both; animation-timeline: view(); animation-range: entry 0% cover 32%; }
    @keyframes chap-rise { from { opacity: 0.25; translate: 0 36px; } to { opacity: 1; translate: 0 0; } }
    @media (min-width: 761px) {
      .chap-band__shot img { animation: chap-zoom linear both; animation-timeline: view(); animation-range: entry 0% cover 55%; }
      @keyframes chap-zoom { from { scale: 1.16; } to { scale: 1; } }
    }
  }
}
`;

/** the table of contents: the chapter being read is lit and kept in view, a line says how far
 *  down the page the reader is */
export const chaptersJs = `(() => {
  const nav = document.querySelector('[data-chapnav]');
  if (!nav) return;
  const track = nav.querySelector('ol');
  const links = [...nav.querySelectorAll('a')];
  const article = nav.closest('article') || document.body;
  const targets = links.map((a) => { const el = document.getElementById(a.hash.slice(1)); return el && (el.closest('section') || el); });
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let current = -1, waiting = false;
  const update = () => {
    waiting = false;
    const line = nav.getBoundingClientRect().bottom + 40;
    let i = -1;
    targets.forEach((t, k) => { if (t && t.getBoundingClientRect().top <= line) i = k; });
    const r = article.getBoundingClientRect();
    nav.style.setProperty('--p', Math.min(1, Math.max(0, (innerHeight * 0.5 - r.top) / r.height)).toFixed(3));
    if (i === current) return;
    current = i;
    links.forEach((a, k) => (k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    if (i >= 0) track.scrollTo({ left: links[i].offsetLeft - (track.clientWidth - links[i].offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' });
  };
  const ask = () => { if (!waiting) { waiting = true; requestAnimationFrame(update); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  update();
})();`;
