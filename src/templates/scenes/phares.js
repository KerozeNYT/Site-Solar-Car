import { esc } from '../pages.js';
import { formatDuration, atelierExtras } from '../../../content/booking.js';
import { euros, tape } from './commun.js';

/** a picture in two crops, phones then the others: AVIF, and WebP where it is not known */
const pic = (cls, name, tel, pc, alt = '', load = 'loading="lazy"') => {
  const src = (size, type, [w, h]) => `<source${size === 'tel' ? ' media="(max-width: 599px)"' : ''} type="image/${type}" srcset="/img/scenes/${name}-${size}.${type}" width="${w}" height="${h}">`;
  return `<picture class="${cls}">${src('tel', 'avif', tel)}${src('tel', 'webp', tel)}${src('pc', 'avif', pc)}<img src="/img/scenes/${name}-pc.webp" width="${pc[0]}" height="${pc[1]}" alt="${esc(alt)}" ${load} decoding="async"></picture>`;
};

/**
 * Headlight page: the real pair of the Volvo XC90 and the road it lights again (content/scenes/phares.js,
 * src/js/scenes/phares.js). Without JavaScript or without movement: half before, half after, the road
 * lit; « Avant » and « Après » show each photo whole.
 */
export function pharesScene(ctx) {
  const c = ctx.scenes.phares;
  if (!c?.on) return '';
  const { renovation, options } = ctx.pricing.headlights;
  // the page has no other picture above it: these two are asked for first
  const first = 'fetchpriority="high"';
  const job = (ctx.realisations || []).find((r) => r.beforeAfter && r.service === 'renovation-phares');
  const about = (id) => `environ ${formatDuration(atelierExtras.find((x) => x.id === id).minutes)}`;
  const see = (id, v) => `<label><input type="radio" name="phare-vu" id="phare-${id}" value="${id}" autocomplete="off"><span>${esc(v.label)}</span></label>`;
  return `<section class="phares" id="rallumez" data-scene="phares" data-scene-hand aria-labelledby="phares-title">
    <div class="phares__photo">
      ${pic('phares__apres', 'phares-apres', [620, 800], [1280, 840], c.after.alt, first)}
      ${pic('phares__avant', 'phares-avant', [620, 800], [1280, 840], c.before.alt, first)}
      <canvas aria-hidden="true"></canvas>
      <fieldset class="phares__vu"><legend class="visually-hidden">${esc(c.legend)}</legend>${see('avant', c.before)}${see('apres', c.after)}</fieldset>
    </div>
    <div class="phares__route" aria-hidden="true">${pic('phares__sol', 'phares-route', [702, 1184], [2400, 621])}<i class="phares__nuit"></i></div>
    <div class="container phares__texte">
      <h2 class="giant phares__titre" id="phares-title"><span>${esc(c.title[0])}</span> <span>${esc(c.title[1])}</span></h2>
      <div class="phares__offre">
        ${tape({ name: c.tapes.pair, note: about('phares'), price: euros(renovation) })}
        ${tape({ name: c.tapes.ceramic, note: about('phares-ceramique'), price: `+ ${euros(options.find((o) => o.id === 'ceramic').price)}` })}
        <p class="phares__dit">${esc(c.text).replace(/\S+-UV/, '<b>$&</b>')}</p>
        <a class="btn btn--primary" href="/contact/?prestation=renovation-phares">${esc(c.cta)}</a>
        <p class="phares__devis">Devis gratuit, réponse ${esc(ctx.pricing.quoteTerms.reply)}.</p>
      </div>
      <p class="simu phares__legende">${job ? `<a href="/realisations/${job.id}/">${esc(c.job)}</a>` : esc(c.job)} ${esc(c.caption)}</p>
    </div>
  </section>`;
}
