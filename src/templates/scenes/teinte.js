/** Window tint page and /simulateur-vitres-teintees/: six glasses under the thumb, by day, by night (content/scenes/teinte.js, src/js/scenes/teinte.js) */
import { esc, rich } from '../pages.js';
import { carPrice, carWord, euros, nb } from './commun.js';

const IMG = '/img/scenes/teinte-';
// the same condition as in src/styles/scenes/teinte.css: the upright pictures of the phones
const TALL = '(max-width: 699px) and (orientation: portrait)';

/** a picture of the scene, in its two frames; `avif`: the heavy ones exist in both formats; `first`: the
 *  one a page opens on */
export const layer = (name, cls = '', { avif = false, size = [1536, 820], first = false } = {}) => {
  const src = (tag, ext) => `srcset="${IMG}${name}-${tag}.${ext}"`;
  return `<picture>${avif ? `<source type="image/avif" media="${TALL}" ${src('p', 'avif')}><source type="image/avif" ${src('g', 'avif')}>` : ''}<source media="${TALL}" ${src('p', 'webp')}><img${cls ? ` class="${cls}"` : ''} src="${IMG}${name}-g.webp" alt="" width="${size[0]}" height="${size[1]}" ${first ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></picture>`;
};
/** what the page of the tool asks for first (its <head>) */
export const tintPreload = () =>
  [['p', TALL], ['g', `not all and ${TALL}`]].map(([tag, media]) => `<link rel="preload" as="image" type="image/avif" media="${media}" href="${IMG}rue-${tag}.avif" fetchpriority="high">`).join('\n');

/** the drawn car: clear glass, the film of the rear windows (its opacity is the shade), the ceiling mirrored */
export const tintCar = (shape, front = false) =>
  `${layer(shape, '', { avif: true })}${layer(`${shape}-film`, 'teinte__film')}${front ? layer(`${shape}-avant`, 'teinte__film teinte__film--avant') : ''}${layer(`${shape}-reflet`)}`;

/** six glasses in front of the lit ceiling, one per shade; `more(v)`: other attributes of a glass; `labelled`:
 *  the id of what is written above them, in place of a legend that only a screen reader says */
export const glasses = (shades, { name, checked, legend = '', labelled = '', more = () => '' }) =>
  `<fieldset class="teinte__verres"${labelled ? ` aria-labelledby="${labelled}"` : ''}>${legend ? `<legend class="visually-hidden">${esc(legend)}</legend>` : ''}${shades
    .map((v) => `<label class="verre"><input type="radio" name="${name}" value="${v}"${v === checked ? ' checked' : ''}${more(v)}><span class="verre__pane"><b>${v}</b><small class="visually-hidden">&nbsp;%</small></span></label>`)
    .join('')}</fieldset>`;

const ICONS = {
  nuit: '<path d="M20 14.7A8.6 8.6 0 0 1 9.3 4a8.6 8.6 0 1 0 10.7 10.7Z"/>',
  jour: '<circle cx="12" cy="12" r="4"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>',
};
const actButtons = (acts, door = '') =>
  `<div class="teinte__modes"><fieldset class="choix teinte__actes"><legend class="visually-hidden">Ce que vous regardez</legend>${acts
    .map((a, i) => `<label><input type="radio" name="acte" value="${a.value}"${i ? '' : ' checked'}><span><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[a.value]}</svg><b>${esc(a.label)}</b><small>${esc(a.hint)}</small></span></label>`)
    .join('')}</fieldset>${door}</div>`;

/**
 * The scene. `tool`: on its own page, where two buttons choose between the night and the day, the title of
 * the page over the picture ({ head, acts, door, cta }, src/templates/simulateur.js; `door`: a link beside the
 * two buttons); without it, the scroll of the page goes from the day to the night.
 */
export function teinteScene(ctx, { tool = null } = {}) {
  const c = ctx.scenes.teinte;
  if (!c?.on) return '';
  const { tint } = ctx.pricing;
  const shades = [...tint.shades].sort((a, b) => b - a);
  const low = Math.min(...Object.values(tint.rearPackage));
  const hours = ctx.booking.bookingRules.jobMinutes / 60;
  const each = (fn) => shades.map((v) => `<span data-t="${v}">${fn(v)}</span>`).join(' ');
  const night = `<div class="teinte__vue teinte__vue--nuit" aria-hidden="true"><div class="teinte__cadre">
        ${layer('rue', '', { avif: true, size: [1920, 1200], first: !!tool })}
        <div class="teinte__lunette">${layer('lunette', '', { size: [1080, 836] })}</div>
      </div><p class="teinte__cote"><span>${esc(c.night.without)}</span><span>${esc(c.night.with)}, ${each((v) => `${v}&nbsp;%`)}</span></p></div>`;
  return `<section class="teinte ${tool ? 'teinte--outil' : 'teinte--recit'}" id="${tool ? 'simulateur' : 'six-teintes'}" data-scene="teinte" data-scene-hand data-formes="${esc(JSON.stringify(c.shapes))}" aria-labelledby="teinte-titre">
  <div class="teinte__stage">
    <div class="teinte__jour">
      ${tool ? `<div class="teinte__tete">${tool.head}</div>` : ''}<div class="teinte__vue teinte__vue--jour" aria-hidden="true"><div class="teinte__cadre">
        ${layer('salle', '', { avif: true, size: [1920, 1200] })}
        <p class="teinte__chiffre">${shades.map((v) => `<span data-t="${v}">${v}<small>%</small></span>`).join(' ')}</p>
        <div class="teinte__auto" data-auto="${c.car}">${tintCar(c.car)}</div>
        <div class="teinte__voile"></div>
        <div class="teinte__auto teinte__feux" data-auto="${c.car}"><img src="${IMG}${c.car}-feux.webp" alt="" width="896" height="478" loading="lazy" decoding="async"></div>
      </div></div>
      <p class="simu teinte__legende">${esc(c.day.said)} <span data-forme>${esc(c.shapes[c.car])}</span>. <span class="teinte__loi">${esc(c.day.law)} <span class="teinte__plus">${esc(c.day.clear)}</span></span></p>
      ${tool ? actButtons(tool.acts, tool.door) : `<h2 class="giant teinte__titre" id="teinte-titre">${rich(c.day.title)}</h2>`}
      ${glasses(shades, { name: 'teinte', checked: c.first, legend: 'Teinte des vitres arrière', more: (v) => ` aria-describedby="teinte-dit-${v}"` })}
      <p class="teinte__prix">Vitres arrière en <b>${each((v) => `${v}&nbsp;%`)}</b> pour ${carWord()} : <b>${carPrice('rear', `dès ${euros(low)}`)}</b><span class="sans-devis">, pose comprise, ${nb(`${hours} h`)} à l’atelier</span>.<span data-voiture-lunette=" Lunette teintée jusqu’à la bande foncée ; entière : {prix}."></span> <span class="sans-devis"><small class="teinte__sur">${esc(c.sure)}</small></span></p>
      <p class="teinte__note teinte__note--jour">${shades.map((v) => `<span data-t="${v}" id="teinte-dit-${v}">${esc(c.day.notes[v])}</span>`).join(' ')}</p>
      <div class="ctas teinte__cta">${tool ? tool.cta : `<a class="btn btn--primary" href="/reservation/?prestation=vitres&amp;formule=rear" data-teinte-rdv>Prendre RDV</a><a class="btn btn--ghost" href="/simulateur-vitres-teintees/">Ouvrir le simulateur</a>`}</div>
    </div>
    <div class="teinte__nuit">
      ${night}
      <p class="simu teinte__legende teinte__legende--nuit">${esc(c.night.said)}</p>
      ${tool ? '' : `<h3 class="giant teinte__titre teinte__titre--nuit">${rich(c.night.title)}</h3>`}
      <p class="teinte__note teinte__note--nuit">En ${each((v) => `<b>${v}&nbsp;%</b> : ${esc(c.night.notes[v].replace(/^./, (x) => x.toLowerCase()))}`)} <span class="teinte__conseil">${esc(c.night.advice)}</span></p>
    </div>
  </div>
</section>`;
}
