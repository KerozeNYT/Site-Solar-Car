import { esc } from '../pages.js';
import { quoteTerms } from '../../../content/pricing.js';
import { jobSlug } from '../../../content/realisations.js';
import { euros, stillOf, tape } from './commun.js';

/**
 * Covering page: a panel that wears a film, lifted by the hand that goes across (content/scenes/film.js,
 * src/js/scenes/film.js). The sentence stands on the bare lacquer, under the film. The five films are
 * radio buttons on real photos; under the drawing, the real car of the film chosen. Everything reads
 * and works without JavaScript but the gesture itself.
 */
export function filmScene(ctx) {
  const c = ctx.scenes.film;
  if (!c?.on) return '';
  const films = c.films
    .map((f) => ({ ...f, job: ctx.realisations.find((r) => r.id === f.job) }))
    .filter((f) => f.job)
    .map((f) => ({ ...f, photo: f.job.photos.find((p) => p.id === f.photo) || f.job.photos[0] }));
  const { full, dechromage } = ctx.pricing.covering;
  const src = (p, w) => `/img/realisations/${p.id}-${w}.webp`;
  // « BMW M2 » stays on one line
  const car = (f) => esc(f.job.vehicle.replace(/ /g, '\u00a0'));
  return `<section class="vinyle" id="film" data-scene="film" data-scene-hand aria-labelledby="film-title">
    <div class="scene__stage vinyle__stage">
      ${stillOf('film', 'Panneau noir laqué dessiné, couvert d’un film violet brillant : un coin du film est soulevé, la laque noire apparaît dessous, intacte').replace('max-aspect-ratio: 1/1', 'max-width: 599px')}
      <canvas class="scene__canvas" aria-hidden="true"></canvas>
      <button class="vinyle__grip" type="button" aria-pressed="false" hidden><span class="visually-hidden">${esc(c.lift)}</span></button>
      <div class="vinyle__head"><h2 class="giant" id="film-title">${esc(c.title)}</h2><p class="simu">${esc(c.said)}<span class="only-touch">${esc(c.touch)}</span><span class="only-mouse">${esc(c.mouse)}</span></p></div>
      <div class="vinyle__tapes">${tape({ tag: 'a', attrs: 'href="#offre-complet"', name: 'Covering complet', price: euros(full.from), from: true })}${tape({ tag: 'a', attrs: 'href="#offre-dechromage"', name: 'Déchromage', price: euros(dechromage.from), from: true })}</div>
      <fieldset class="vinyle__films"><legend class="visually-hidden">${esc(c.pick)}</legend><div class="nuancier">${films
        .map(
          (f, i) => `<input class="visually-hidden" type="radio" name="film" id="film-${f.id}" value="${f.id}"${i ? '' : ' checked'}><label class="nuance" for="film-${f.id}" style="--at:${f.at}"><img src="/img/scenes/film-${f.id}.webp" width="400" height="260" alt="" loading="lazy" decoding="async"><span><b>${esc(f.name)}</b><small>${esc(f.job.vehicle)}</small></span></label>`
        )
        .join('')}</div></fieldset>
    </div>
    <div class="container vinyle__real">
      ${films
        .map(
          (f) => `<article class="vraie" data-vraie="${f.id}">
        <a class="vraie__photo" href="/realisations/${jobSlug(f.job)}/" tabindex="-1" aria-hidden="true"><img data-relief src="${src(f.photo, 960)}" srcset="${src(f.photo, 960)} 960w, ${src(f.photo, 1280)} 1280w" sizes="(min-width: 900px) 58vw, 100vw" width="1200" height="1600" alt="${esc(f.photo.alt)}" style="object-position:${esc(f.focus || f.photo.focus || '50% 50%')}" loading="lazy" decoding="async"></a>
        <div class="vraie__say">
          <p class="simu">${esc(c.seen)}</p>
          <h3>${esc(c.real)} : ${car(f)}, ${esc(f.name.toLowerCase())}.</h3>
          <p>${esc(f.job.text)}</p>
          <p class="vraie__go"><a class="btn btn--primary" href="/contact/?prestation=covering-dechromage&amp;config=${encodeURIComponent(`Covering ${f.name.toLowerCase()}, comme ${/^[AEIOUYÉH]/.test(f.job.vehicle) ? 'l’' : 'la '}${f.job.vehicle}`)}">${esc(f.quote)}</a> <a href="/realisations/${jobSlug(f.job)}/">${esc(c.more)}<span class="visually-hidden"> : ${esc(f.job.vehicle)}, ${esc(f.job.finish)}</span></a></p>
          <p class="vraie__terms">Devis gratuit, réponse ${esc(quoteTerms.reply)}.</p>
        </div>
      </article>`
        )
        .join('')}
      <p class="vinyle__note">${esc(c.note)}</p>
    </div>
  </section>`;
}
