import { esc, rich } from '../pages.js';
import { nb } from './commun.js';
import CUTS from '../../../content/scenes/decoupes.js';

const D = '/img/decoupes/';
const RP = '/img/realisations/';
const ARROW = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M4 12h16M13 5l7 7-7 7"/></svg>';

/** Home page: six services, six blades, one open; its car comes out of the frame
 *  (src/js/scenes/bandes.js). `price(slug)` and `alt(photo id)` come from the page.
 *  Without JavaScript the first blade is open, the five others are links with their name and price. */
export function bandesScene(ctx, { title, price, alt }) {
  const c = ctx.scenes.bandes;
  if (!c?.on) return '';
  const blade = (slug, i) => {
    const s = ctx.services.find((x) => x.slug === slug);
    const id = s.heroPhoto;
    const cut = CUTS[id];
    const open = i === c.first;
    const n = (v) => +v.toFixed(4);
    const [x0, y0, x1, y1] = cut?.car || [0, 0.2, 1, 0.8];
    const [fx, fy, fx1] = cut?.file || [0, 0, 1];
    const ratio = cut ? cut.size[0] / cut.size[1] : 0.75;
    // where the car sits in its photo: the styles place both from these numbers, before any script
    const place = `--i:${i};--x0:${x0};--y1:${y1};--bw:${n(x1 - x0)};--r:${n((y1 - y0) / (x1 - x0) / ratio)};--fx:${fx};--fy:${fy};--fw:${n(fx1 - fx)};--ratio:${n(ratio)}`;
    const p = price(slug);
    const src = (now, later) => (open ? `${now}` : later);
    return `<li class="${open ? 'is-open is-out' : ''}" style="${place}">
        <a class="lame" href="/${slug}/" draggable="false">
          <picture class="lame__photo">${cut ? `<source media="(max-width: 760px)" type="image/avif" srcset="${D}${id}-fond.avif"><source media="(max-width: 760px)" srcset="${D}${id}-fond.webp">` : ''}<img src="${RP}${id}-960.webp" width="960" height="${Math.round(960 / ratio)}" alt="${esc(alt(id))}" loading="lazy" decoding="async" draggable="false"></picture>
          <span class="lame__dos" aria-hidden="true"><b>${esc(s.name)}</b><i>${nb(p)}</i></span>
          <span class="lame__pied"><h3 class="lame__nom">${esc(s.name)}</h3><span class="lame__prix">${nb(p.charAt(0).toUpperCase() + p.slice(1))}</span></span>
          <span class="lame__go" aria-hidden="true">${ARROW}</span>
        </a>
        ${cut ? `<picture class="lame__sortie${cut.soft ? ' is-soft' : ''}" aria-hidden="true"><source type="image/avif" ${src('srcset', 'data-srcset')}="${D}${id}.avif"><img ${src('src', 'data-src')}="${D}${id}.webp" width="${cut.px[0]}" height="${cut.px[1]}" alt="" decoding="async"${open ? ' loading="lazy"' : ''} draggable="false"></picture>` : ''}
        <p class="bandes__phrase">${nb(s.short)}</p>
      </li>`;
  };
  return `<section class="bandes" id="prestations" data-scene="bandes" data-scene-hand aria-labelledby="prestations-title">
    <h2 class="bandes__titre" id="prestations-title">${rich(title)}</h2>
    <ul class="lames" role="list" style="--k:${c.first}">
      ${c.blades.map(blade).join('\n      ')}
    </ul>
    <p class="bandes__tarifs"><a href="${esc(c.all.href)}">${esc(c.all.label)} ${ARROW}</a></p>
  </section>`;
}
