import { esc } from '../pages.js';
import { nb, simu, stillOf } from './commun.js';

/** Home page: the black hood that the thumb polishes while it scrolls (src/js/scenes/capot.js) */
export function capotScene(ctx) {
  const c = ctx.scenes.capot;
  if (!c?.on) return '';
  const correction = ctx.pricing.detailing.packages.find((p) => p.id === 'correction');
  return `<section class="capot" data-scene="capot" aria-label="${esc(c.title)}">
    <div class="scene__stage capot__stage">
      ${stillOf('capot', 'Voiture noire sous le plafond hexagonal de l’atelier, image de synthèse : le capot est rayé sur les bords et poli au milieu, où les lumières se reflètent nettes')}
      <canvas class="scene__canvas" aria-hidden="true"></canvas>
      <div class="capot__words">
        <p class="giant">${esc(c.title)}</p>
        <div class="capot__lines">
          <p class="capot__line capot__live"><span class="only-touch">${esc(c.dull.thumb)}</span><span class="only-mouse">${esc(c.dull.hand)}</span></p>
          <p class="capot__line"><span class="capot__live capot__by">${Object.entries(c.done).map(([k, v]) => `<span data-by="${k}">${esc(v)}</span>`).join('')}</span><span class="capot__rest">${esc(c.still)}</span></p>
          <div class="capot__line"><p>${nb(c.after.replace('{prix}', `${correction.from} €`))}</p><p class="capot__cta"><a class="btn btn--primary" href="${esc(c.cta.href)}">${esc(c.cta.label)}</a></p></div>
        </div>
      </div>
      <div class="capot__foot">${simu()}<p class="capot__credit"><a href="${esc(c.credit.url)}" target="_blank" rel="noopener">${esc(c.credit.text)}</a></p></div>
    </div>
  </section>`;
}
