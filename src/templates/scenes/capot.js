import { esc } from '../pages.js';

/** the still picture of a scene: a tall one for phones, a wide one for the others (scripts/scenes-fixes.mjs) */
export const stillOf = (id, alt) =>
  `<picture class="scene__still"><source media="(max-aspect-ratio: 1/1)" srcset="/img/scenes/${id}-tall.webp" width="780" height="1688"><img src="/img/scenes/${id}-wide.webp" width="1600" height="1000" alt="${esc(alt)}" loading="lazy" decoding="async"></picture>`;

const nb = (t) => esc(t).replace(/ (\d[\d  ]*) €/g, '&nbsp;$1&nbsp;€');

/** Home page: the black hood that the thumb polishes while it scrolls (src/js/scenes/capot.js) */
export function capotScene(ctx) {
  const c = ctx.scenes.capot;
  if (!c?.on) return '';
  const eclat = ctx.pricing.detailing.packages.find((p) => p.id === 'eclat');
  return `<section class="capot" data-scene="capot" aria-label="${esc(c.title)}">
    <div class="scene__stage capot__stage">
      ${stillOf('capot', 'Capot noir dessiné : rayé sur les bords, poli au milieu, où se reflète le plafond hexagonal de l’atelier')}
      <canvas class="scene__canvas" aria-hidden="true"></canvas>
      <div class="capot__words">
        <p class="giant">${esc(c.title)}</p>
        <div class="capot__lines">
          <p class="capot__line"><span class="only-touch">${esc(c.thumb)}</span><span class="only-mouse">${esc(c.hand)}</span></p>
          <div class="capot__line"><p>${nb(c.after.replace('{prix}', `${eclat.from} €`))}</p><p class="capot__cta"><a class="btn btn--primary" href="${esc(c.cta.href)}">${esc(c.cta.label)}</a></p></div>
        </div>
      </div>
      <p class="simu">Simulation</p>
    </div>
  </section>`;
}
