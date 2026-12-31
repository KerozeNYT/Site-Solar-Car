import { esc, rich, plain } from '../pages.js';
import { euros, stillOf, tape } from './commun.js';

/**
 * Detailing page: one black panel, four finishes, one per package (src/js/scenes/forfaits.js). It
 * holds the whole content of the « forfaits » section (content/sections/detailing-carrosserie.js):
 * on a phone, golden tapes on the lacquer and one package at a time below; on a wide screen, the
 * four side by side under the hood.
 * @param {(t: string) => string} inline  text with *emphasis* and [links](/path/)
 */
export function forfaitsScene(ctx, section, inline) {
  const c = ctx.scenes.forfaits;
  if (!c?.on || !section) return '';
  const price = (id) => ctx.pricing.detailing.packages.find((p) => p.id === id)?.from;
  const items = section.items;
  return `<section class="forfaits" id="${section.id}" data-scene="forfaits" data-scene-hand aria-labelledby="${section.id}-title">
    <div class="scene__stage forfaits__stage">
      ${stillOf('forfaits', 'Vernis noir dessiné en quatre bandes : voilé de micro-rayures, puis de plus en plus net, enfin couvert de gouttes d’eau qui perlent')}
      <canvas class="scene__canvas" aria-hidden="true"></canvas>
      <div class="forfaits__head"><div class="container"><h2 id="${section.id}-title"><span class="giant">${esc(c.title)}</span> <span class="forfaits__sub">${esc(c.sub)}</span></h2></div></div>
      <p class="simu">${esc(c.said)}<span class="only-still">${esc(c.still)}</span><span class="only-touch">${esc(c.touch)}</span><span class="only-mouse">${esc(c.mouse)}</span>${esc(c.look)}</p>
      ${items.map((p) => tape({ tag: 'label', attrs: `for="choix-${p.id}" id="ruban-${p.id}" data-tape="${p.id}"`, name: c.tapes[p.id][0], note: c.tapes[p.id][1], price: euros(price(p.id)), from: true })).join('')}
    </div>
    <div class="container forfaits__below">
      <fieldset class="forfaits__pick"><legend class="visually-hidden">Forfait affiché</legend>${items
        .map((p) => `<label><input type="radio" name="choix-forfait" id="choix-${p.id}" aria-labelledby="ruban-${p.id}" value="${p.id}"${p.id === c.first ? ' checked' : ''}><span>${esc(c.tapes[p.id][0])}</span></label>`)
        .join('')}</fieldset>
      <div class="forfaits__list">${items
        .map(
          (p) => `<article class="forfait" id="forfait-${p.id}" data-forfait="${p.id}">
        <p class="forfait__price"><small>dès</small> ${euros(price(p.id))}</p>
        <h3>${esc(p.label)}</h3>
        <p class="forfait__tag">${inline(p.tagline)}</p>
        <a class="btn ${p.id === c.first ? 'btn--primary' : 'btn--ghost'} forfait__cta" href="/contact/?prestation=detailing-carrosserie&amp;forfait=${p.id}">Demander un devis<span class="visually-hidden"> : forfait ${esc(p.label)}</span></a>
        <ul class="checklist">${p.includes.map((t) => `<li>${inline(t)}</li>`).join('')}</ul>
        ${p.forWho ? `<p class="forfait__for"><strong>Pour qui :</strong> ${inline(p.forWho)}</p>` : ''}
      </article>`
        )
        .join('')}</div>
      <p class="forfaits__note">${esc(c.note)}</p>
      ${section.lead ? `<p class="forfaits__lead">${inline(section.lead)}</p>` : ''}
      ${section.note ? `<p class="rich__note">${inline(section.note)}</p>` : ''}
    </div>
  </section>`;
}
