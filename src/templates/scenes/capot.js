import { esc } from '../pages.js';
import { nb, simu, stillOf } from './commun.js';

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
          <p class="capot__line"><span class="capot__live"><span class="only-touch">${esc(c.thumb)}</span><span class="only-mouse">${esc(c.hand)}</span></span><span class="capot__rest">${esc(c.still)}</span></p>
          <div class="capot__line"><p>${nb(c.after.replace('{prix}', `${eclat.from} €`))}</p><p class="capot__cta"><a class="btn btn--primary" href="${esc(c.cta.href)}">${esc(c.cta.label)}</a></p></div>
        </div>
      </div>
      ${simu()}
    </div>
  </section>`;
}
