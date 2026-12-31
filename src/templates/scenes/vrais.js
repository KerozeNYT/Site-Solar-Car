import { esc } from '../pages.js';
import { nb } from './commun.js';

const D = '/img/scenes/';
const ARROW = '<span aria-hidden="true">→</span>';
/** one of the two photos of the headlight, same frame for both: a tall cut for phones, a wide one for the others */
const pic = (cls, name, alt) =>
  `<picture class="${cls}"><source media="(max-width: 760px)" type="image/avif" srcset="${D}${name}-tel.avif" width="620" height="800"><source media="(max-width: 760px)" srcset="${D}${name}-tel.webp" width="620" height="800"><source type="image/avif" srcset="${D}${name}-pc.avif"><img src="${D}${name}-pc.webp" width="1280" height="840" alt="${esc(alt)}" loading="lazy" decoding="async"></picture>`;

/** Home page: the real headlight, then three real jobs (src/js/scenes/vrais.js). `price`: « 79 € les deux
 *  phares »; `photo`, `link`: helpers of the pages; `title`: the name of the block they replace.
 *  Without JavaScript the headlight is half milky, half clear. */
export function vraisScene(ctx, { title, price, photo, link }) {
  const c = ctx.scenes.vrais;
  if (!c?.on) return '';
  const jobs = c.jobs.map(({ id, photo: named }) => {
    const r = ctx.realisations.find((x) => x.id === id);
    const p = r.photos.find((x) => x.id === named) || r.photos[0];
    return `<li><a class="vrais__job" href="${esc(link(r))}">
          <span class="vrais__cadre"><picture><source media="(max-width: 760px)" type="image/avif" srcset="/img/realisations/${p.id}-640.avif">${photo({ ...p, alt: p.alt || r.vehicle }, { sizes: '(max-width: 760px) 80vw, 33vw' })}</picture></span>
          <h3 class="vrais__nom">${esc(r.vehicle)}</h3>
          <span class="vrais__fait">${esc(r.finish)}</span>
        </a><a class="vrais__meme" href="/contact/?prestation=${esc(r.service)}">${esc(c.ask)}&nbsp;${ARROW}</a></li>`;
  });
  const also = (c.also || []).map((id) => ctx.realisations.find((x) => x.id === id)).filter(Boolean);
  const said = (r) => `<a href="${esc(link(r))}">${esc(r.vehicle)}</a> (${esc(r.finish.replace(/^./, (x) => x.toLowerCase()))})`;
  return `<section class="vrais" data-scene="vrais" aria-label="${esc(c.title)}">
    <div class="vrais__phare">
      <div class="vrais__photo">${pic('vrais__apres', 'phares-apres', c.after)}${pic('vrais__avant', 'phares-avant', c.before)}</div>
      <div class="vrais__texte">
        <p class="giant">${esc(c.title)}</p>
        <p class="vrais__quoi">${nb(c.text).replace('{prix}', `<b>${nb(price.replace('les deux phares', 'les deux'))}</b>`)}</p>
        <p class="vrais__dit">${esc(c.said)}</p>
        <a class="vrais__lien" href="${esc(c.cta.href)}">${esc(c.cta.label)}&nbsp;${ARROW}</a>
      </div>
    </div>
    <div class="vrais__autres">
      <div class="vrais__tete"><h2>${esc(title)}</h2><p class="simu">Vraies photos</p></div>
      <ul class="vrais__jobs" role="list">
        ${jobs.join('\n        ')}
      </ul>
      ${also.length > 1 ? `<p class="vrais__aussi">Aussi à l’atelier : ${also.slice(0, -1).map(said).join(', ')} et ${said(also.at(-1))}.</p>` : ''}
      <p class="vrais__tout"><a class="btn btn--ghost" href="${esc(c.all.href)}">${esc(c.all.label)}</a></p>
    </div>
  </section>`;
}
