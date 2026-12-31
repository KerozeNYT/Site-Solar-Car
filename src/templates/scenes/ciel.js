import { esc } from '../pages.js';
import { tape } from './commun.js';
import { STAR_TINTS } from '../sims.js';

const RP = '/img/realisations/';
const SP = '/img/scenes/ciel-';

/**
 * Starlight page, right under its header: the roof of a real car, one half under a dark veil; the hand
 * that passes opens it and the fibres light, each at its place in the photo (src/js/scenes/ciel.js).
 * Everything is plain HTML: three real photos, their choice, the price. Without JavaScript: no veil.
 */
export function cielScene(ctx) {
  const c = ctx.scenes.ciel;
  if (!c?.on) return '';
  const S = ctx.pricing.starlight;
  const jobs = (ctx.realisations || []).filter((r) => r.service === 'ciel-etoile');
  const skies = c.skies.map((s) => {
    const job = jobs.find((r) => r.photos.some((p) => p.id === s.photo));
    return job && { ...s, job, alt: job.photos.find((p) => p.id === s.photo).alt };
  });
  if (skies.includes(null) || skies.includes(undefined)) return ''; // a photo was withdrawn: no scene without it
  const first = skies[0].id;
  const steps = S.starSteps;
  const price = S.range.validated ? ctx.pricing.priceText.starlight : 'Sur devis';
  const pick = (id, name, pic) => `<label class="ciel__pick"><input type="radio" name="ciel" value="${id}"${id === first ? ' checked' : ''}><span class="ciel__thumb">${pic}</span><span class="ciel__name">${esc(name)}</span></label>`;
  return `<section class="ciel" id="ciel" data-scene="ciel" data-scene-hand data-sky="${first}" aria-labelledby="ciel-title">
    <div class="scene__stage ciel__stage">
      <div class="ciel__roof">
        ${skies
          .map(
            (s, i) =>
              `<picture data-for="${s.id}"><source media="(max-width: 899px)" srcset="${RP}${s.photo}-960.webp"><img class="ciel__photo" data-ciel-photo="${s.id}" src="${RP}${s.photo}-1280.webp" width="1280" height="${s.photo.startsWith('audi') ? 1920 : 1707}" alt="${esc(s.alt)}"${i ? ' loading="lazy"' : ' fetchpriority="high"'} decoding="async" style="--tall:${s.tall};--wide:${s.wide}"></picture>`
          )
          .join('')}
        <canvas class="scene__canvas" aria-hidden="true"></canvas>
      </div>
      <div class="ciel__panel">
        <h2 class="giant ciel__title" id="ciel-title">${esc(c.title)}</h2>
        <p class="giant ciel__said" data-ciel-said aria-hidden="true"></p>
        <div class="ciel__line">
          <p class="simu ciel__off">${esc(c.said)} <span class="only-touch">${esc(c.touch)}</span><span class="only-mouse">${esc(c.mouse)}</span></p>
          ${skies.map((s) => `<p class="simu ciel__on" data-for="${s.id}"><a href="/realisations/${s.job.id}/">${esc(c.said)} <span>${esc(s.job.vehicle)}.</span></a></p>`).join('')}
          <p class="simu ciel__mine">${esc(c.own.said)} <span>${esc(c.own.on)}</span></p>
          <button type="button" class="ciel__switch" data-ciel-switch>Éteindre</button>
          <a class="ciel__switch ciel__to3d" href="#simulateur">${esc(c.on3d)}</a>
        </div>
        <fieldset class="ciel__skies"><legend class="visually-hidden">Ciel affiché</legend>${skies
          .map((s) => pick(s.id, s.name, `<img src="${SP}${s.id}-vignette.webp" width="180" height="144" alt="" loading="lazy" decoding="async">`))
          .join('')}${pick('own', c.own.name, '<i></i>')}</fieldset>
        <div class="ciel__own">
          <input class="ciel__count" type="range" min="0" max="${steps.length - 1}" step="1" value="3" data-ciel-count data-steps="${steps.join(' ')}" aria-label="${esc(c.own.count)}">
          <fieldset class="ciel__tints"><legend class="visually-hidden">${esc(c.own.tint)}</legend>${STAR_TINTS.map(
            (t, i) => `<label><input type="radio" name="ciel-teinte" value="${t.value}"${i ? '' : ' checked'}><span style="--c:${t.value}"></span><b class="visually-hidden">${esc(t.label)}</b></label>`
          ).join('')}</fieldset>
        </div>
        ${tape({ name: c.tape[0], note: c.tape[1], price })}
        <p class="ciel__ask"><a class="btn btn--primary" href="/contact/?prestation=ciel-etoile" data-ciel-quote>Devis ciel étoilé</a><small>${esc(c.free)}</small></p>
        <p class="visually-hidden" role="status" data-ciel-status></p>
      </div>
    </div>
  </section>`;
}
