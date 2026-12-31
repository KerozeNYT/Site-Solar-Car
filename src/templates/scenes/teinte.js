/** Window tint page and /simulateur-vitres-teintees/: six glasses under the thumb, by day, by night (content/scenes/teinte.js, src/js/scenes/teinte.js) */
import { esc, rich } from '../pages.js';
import { carPrice, carWord, euros, nb } from './commun.js';

const IMG = '/img/scenes/teinte-';
// the same condition as in src/styles/scenes/teinte.css: the upright pictures of the phones
const TALL = '(max-width: 699px) and (orientation: portrait)';

/** a picture of the scene, in its two frames; `avif`: the heavy ones exist in both formats */
const layer = (name, cls = '', { avif = false, size = [1536, 820] } = {}) => {
  const src = (tag, ext) => `srcset="${IMG}${name}-${tag}.${ext}"`;
  return `<picture>${avif ? `<source type="image/avif" media="${TALL}" ${src('p', 'avif')}><source type="image/avif" ${src('g', 'avif')}>` : ''}<source media="${TALL}" ${src('p', 'webp')}><img${cls ? ` class="${cls}"` : ''} src="${IMG}${name}-g.webp" alt="" width="${size[0]}" height="${size[1]}" loading="lazy" decoding="async"></picture>`;
};

/** the drawn car: clear glass, the film of the rear windows (its opacity is the shade), the ceiling mirrored */
export const tintCar = (shape, front = false) =>
  `${layer(shape, '', { avif: true })}${layer(`${shape}-film`, 'teinte__film')}${front ? layer(`${shape}-avant`, 'teinte__film teinte__film--avant') : ''}${layer(`${shape}-reflet`)}`;

/**
 * The scene. `acts`: the tool page, where two buttons choose between the night and the day (texts of
 * content/simulateur.js); without it, the scroll of the page goes from the day to the night.
 */
export function teinteScene(ctx, { acts = null, cta = '' } = {}) {
  const c = ctx.scenes.teinte;
  if (!c?.on) return '';
  const { tint } = ctx.pricing;
  const shades = [...tint.shades].sort((a, b) => b - a);
  const low = Math.min(...Object.values(tint.rearPackage));
  const hours = ctx.booking.bookingRules.jobMinutes / 60;
  const each = (fn) => shades.map((v) => `<span data-t="${v}">${fn(v)}</span>`).join('');
  const night = `<div class="teinte__vue teinte__vue--nuit" aria-hidden="true"><div class="teinte__cadre">
        ${layer('rue', '', { avif: true, size: [1920, 1200] })}
        <div class="teinte__lunette">${layer('lunette', '', { size: [1080, 836] })}</div>
      </div><p class="teinte__cote"><span>${esc(c.night.without)}</span><span>${esc(c.night.with)}, ${each((v) => `${v}&nbsp;%`)}</span></p></div>`;
  return `<section class="teinte ${acts ? 'teinte--outil' : 'teinte--recit'}" id="${acts ? 'simulateur' : 'six-teintes'}" data-scene="teinte" data-scene-hand data-formes="${esc(JSON.stringify(c.shapes))}" aria-labelledby="teinte-titre">
  <div class="teinte__stage">
    <div class="teinte__jour">
      <div class="teinte__vue teinte__vue--jour" aria-hidden="true"><div class="teinte__cadre">
        ${layer('salle', '', { avif: true, size: [1920, 1200] })}
        <p class="teinte__chiffre">${shades.map((v) => `<span data-t="${v}">${v}<small>%</small></span>`).join('')}</p>
        <div class="teinte__auto" data-auto="${c.car}">${tintCar(c.car)}</div>
        <div class="teinte__voile"></div>
        <div class="teinte__auto teinte__feux" data-auto="${c.car}"><img src="${IMG}${c.car}-feux.webp" alt="" width="896" height="478" loading="lazy" decoding="async"></div>
      </div></div>
      <p class="simu teinte__legende">${esc(c.day.said)} <span data-forme>${esc(c.shapes[c.car])}</span>. ${esc(c.day.law)} <span class="teinte__plus">${esc(c.day.clear)}</span></p>
      <h2 class="giant teinte__titre" id="teinte-titre">${rich(c.day.title)}</h2>
      <fieldset class="teinte__verres"><legend class="visually-hidden">Teinte des vitres arrière</legend>${shades
        .map((v) => `<label class="verre"><input type="radio" name="teinte" value="${v}"${v === c.first ? ' checked' : ''} aria-describedby="teinte-dit-${v}"><span class="verre__pane"><b>${v}</b><small class="visually-hidden">&nbsp;%</small></span></label>`)
        .join('')}</fieldset>
      <p class="teinte__prix">Vitres arrière en <b>${each((v) => `${v}&nbsp;%`)}</b> pour ${carWord()} : <b>${carPrice('rear', `dès ${euros(low)}`)}</b>, pose comprise, ${nb(`${hours} h`)} à l’atelier. <small class="teinte__sur">${esc(c.sure)}</small></p>
      <p class="teinte__note teinte__note--jour">${shades.map((v) => `<span data-t="${v}" id="teinte-dit-${v}">${esc(c.day.notes[v])}</span>`).join('')}</p>
      <div class="ctas teinte__cta">${cta || `<a class="btn btn--primary" href="/reservation/?prestation=vitres&amp;formule=rear" data-teinte-rdv>Prendre RDV</a><a class="btn btn--ghost" href="/simulateur-vitres-teintees/">Ouvrir le simulateur</a>`}</div>
    </div>
    <div class="teinte__nuit">
      ${night}
      <p class="simu teinte__legende teinte__legende--nuit">${esc(c.night.said)}</p>
      <h3 class="giant teinte__titre teinte__titre--nuit">${rich(c.night.title)}</h3>
      <p class="teinte__note teinte__note--nuit">En ${each((v) => `<b>${v}&nbsp;%</b> : ${esc(c.night.notes[v].replace(/^./, (x) => x.toLowerCase()))}`)} <span class="teinte__conseil">${esc(c.night.advice)}</span></p>
    </div>
  </div>
</section>`;
}
