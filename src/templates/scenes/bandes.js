import { esc, rich } from '../pages.js';
import { carMarks, nb } from './commun.js';
import { brefs } from '../../../content/bref.js';
import CUTS from '../../../content/scenes/decoupes.js';

const D = '/img/decoupes/';
const RP = '/img/realisations/';
// a phone held upright: the six services lie down (the same words in src/styles/scenes/bandes.css)
const LYING = '(max-width: 760px) and (max-aspect-ratio: 1/1)';
// « anti-UV » stays on one line
const whole = (html) => html.replace(/(?<![\p{L}-])\p{L}{2,5}-\p{L}{2,6}(?![\p{L}-])/gu, '<span class="nb">$&</span>');
const ARROW = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M4 12h16M13 5l7 7-7 7"/></svg>';

/** Home page: six services, one of them open, its car out of the frame (src/js/scenes/bandes.js).
 *  `price(slug)` and `alt(photo id)` come from the page. Without JavaScript the first one is open and
 *  the five others are links, with their name and their price. */
export function bandesScene(ctx, { title, price, alt }) {
  const c = ctx.scenes.bandes;
  if (!c?.on) return '';
  const n = (v) => +v.toFixed(4);
  const blade = ({ slug, photo, part, sol }, i) => {
    const s = ctx.services.find((x) => x.slug === slug);
    const id = photo || s.heroPhoto;
    const cut = CUTS[id];
    const open = i === c.first;
    const [x0, y0, x1, y1] = cut?.car || [0, 0.2, 1, 0.8];
    const [fx, fy, fx1] = cut?.file || [0, 0, 1];
    const ratio = cut ? cut.size[0] / cut.size[1] : 0.75;
    // where the car sits in its photo: the styles place everything from these numbers, before any script
    const box = ([a, b, c2, d], p = '') => `--${p}x0:${a};--${p}y0:${b};--${p}bw:${n(c2 - a)};--${p}r:${n((d - b) / (c2 - a) / ratio)}`;
    const place = `--i:${i};${box([x0, y0, x1, y1])};--y1:${y1};--fx:${fx};--fy:${fy};--fw:${n(fx1 - fx)};--ratio:${n(ratio)};--v:${cut?.line ?? 0.5}${cut?.near ? `;${box(cut.near, 'n')}` : ''}${part ? `;--part:${part}` : ''}${sol ? `;--sol:${sol}` : ''}`;
    // « les deux phares » under the name « Rénovation de phares »: once is enough
    // (and a full no-break space in the thousands: this font has no thin one, Chrome draws it too thin to be seen)
    const p = nb(price(slug).replace('les deux phares', 'les deux')).replace(/\u202f/g, '\u00a0');
    const P = p.charAt(0).toUpperCase() + p.slice(1);
    // (the price of the windows is the one of the visitor's car, once it is said: src/js/voiture.js)
    const car = slug === 'vitres-teintees';
    const two = (name, avif, webp) => `<source media="${LYING}" type="image/avif" ${avif}="${D}${name}.avif"><source media="${LYING}" ${avif}="${D}${name}.webp">`;
    const now = open ? 'srcset' : 'data-srcset';
    const book = brefs[slug]?.book;
    return `<li class="${open ? 'is-open is-out' : ''}" style="${place}"${book ? ` data-rdv="${book}"` : ''} data-devis="${slug}">
        <a class="lame" href="/${slug}/" aria-describedby="lame-${i}"${photo ? '' : ' data-hero'} draggable="false">
          <picture class="lame__photo">${cut ? two(`${id}-460`, 'srcset') : ''}${cut?.own ? `<source type="image/avif" srcset="${D}${id}-960.avif">` : ''}<img src="${cut?.own ? D : RP}${id}-960.webp" width="960" height="${Math.round(960 / ratio)}" alt="${esc(alt(id))}" loading="lazy" decoding="async" draggable="false"></picture>
          ${cut ? `<picture class="lame__bande" aria-hidden="true"><source type="image/avif" srcset="${D}${id}-bande.avif"><img src="${D}${id}-bande.webp" width="800" height="150" alt="" loading="lazy" decoding="async" draggable="false"></picture>` : ''}
          <span class="lame__dos" aria-hidden="true"><b>${esc(s.name)}</b> <i${car ? ' data-voiture-prix="rear"' : ''}>${p}</i></span>
          <span class="lame__pied"><h3 class="lame__nom">${esc(s.name)}</h3><span class="lame__prix">${car ? `<span data-voiture-prix="rear">${P}</span> <small class="avec-voiture">pour <span data-voiture>votre voiture</span><span data-voiture-lunette=", {prix} lunette entière"></span></small>` : P}</span></span>
          <span class="lame__go" aria-hidden="true">${ARROW}</span>
        </a>
        ${cut ? `<picture class="lame__sortie${cut.soft ? ' is-soft' : ''}" aria-hidden="true">${two(`${id}-tel`, now)}<source type="image/avif" ${now}="${D}${id}.avif"><img ${open ? 'src' : 'data-src'}="${D}${id}.webp" width="${cut.px[0]}" height="${cut.px[1]}" alt="" decoding="async"${open ? ' loading="lazy"' : ''} draggable="false"></picture>` : ''}
      </li>`;
  };
  return `<section class="bandes" id="prestations" data-scene="bandes" data-scene-hand aria-labelledby="prestations-title">
    <div class="bandes__tete"><h2 class="bandes__titre" id="prestations-title">${rich(title)}</h2><p class="bandes__ou">${esc(c.where)}</p></div>
    <div class="bandes__piste"><div class="bandes__table">
      <ul class="lames" role="list" style="--k:${c.first}">
        ${c.blades.map(blade).join('\n        ')}
      </ul>
      <div class="bandes__phrases">${c.blades.map(({ slug }, i) => `<p id="lame-${i}"${i === c.first ? ' class="is-on"' : ''}>${whole(nb(ctx.services.find((x) => x.slug === slug).short))}</p>`).join('')}</div>
    </div></div>
    <div class="bandes__suite"><div><p class="bandes__votre">${carMarks(nb(c.car.replace('{prix}', price('vitres-teintees').replaceAll(' ', '\u00a0'))))} <span class="avec-voiture"><span class="sans-devis">${esc(c.sure)}</span></span></p><a class="bandes__tarifs" href="${esc(c.all.href)}">${esc(c.all.label)} ${ARROW}</a></div><p class="simu">${esc(c.said)}</p></div>
  </section>`;
}
