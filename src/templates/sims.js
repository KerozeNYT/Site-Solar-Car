/**
 * Simulator and price sections of the service pages. The 3D simulator of the starlight headliner:
 * a plain HTML form (indexable, usable without WebGL) that src/js/sim/*.js binds to the 3D viewer.
 * Window tint: the photo simulator only (price by category, src/js/tint-simple.js); tinted lights:
 * a price table. Their 3D simulators were taken off on 9 December 2026 (too heavy, too few cars).
 */
import { esc } from './pages.js';
import { glazing, lightsRule } from '../../content/regulation.js';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');

const fmt = (n) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n);

function shell({ kind, title, intro, poster, posterAlt, views, panel, tag = '', kicker = 'Simulateur 3D en temps réel', startLabel = 'Lancer la vue 3D', viewExtra = '', cls = '', attrs = '', id = 'simulateur' }) {
  return `<section class="sim${cls ? ' ' + cls : ''}" data-sim="${kind}" id="${id}" aria-labelledby="${id}-title"${attrs}>
  <div class="container">
    <div class="sim__head">
      <p class="kicker" style="color:var(--gold-300)">${esc(kicker)}</p>
      <h2 id="${id}-title">${esc(title)}</h2>
      <p>${esc(intro)}</p>
    </div>
    <div class="sim__layout">
      <div class="sim__view" data-sim-view>
        <img src="/stills/sim-${kind}-960.webp" srcset="/stills/sim-${kind}-960.webp 960w, /stills/sim-${kind}-1600.webp 1600w" sizes="(min-width: 960px) 60vw, 100vw" width="1600" height="1000" alt="${esc(posterAlt)}" loading="lazy" decoding="async">
        ${tag ? `<p class="sim__tag">${tag}</p>` : ''}
        <button class="btn btn--primary sim__start" type="button" data-sim-start>${esc(startLabel)}</button>${viewExtra}
        <div class="sim__views" role="group" aria-label="Points de vue">${views
          .map(([id, label], i) => `<button type="button" data-view="${id}" aria-pressed="${i === 0}">${esc(label)}</button>`)
          .join('')}</div>
        <p class="sim__hint">Glissez pour tourner · pincez ou molette pour zoomer</p>
      </div>
      <form class="sim__panel" data-sim-form>
        <p class="sim__restored" data-sim-restored hidden>Vos derniers réglages ont été repris. <button type="reset">Repartir de zéro</button></p>
        ${panel}
      </form>
    </div>
  </div>
</section>`;
}

const chips = (name, items, checked, type = 'radio') =>
  `<div class="chips">${items
    .map(
      ({ value, label, swatch, disabled }) =>
        `<label class="chip"><input type="${type}" name="${name}" value="${esc(value)}"${value === checked ? ' checked' : ''}${disabled ? ' disabled' : ''}><span>${swatch ? `<i class="swatch" style="background:${swatch}"></i>` : ''}${esc(label)}</span></label>`
    )
    .join('')}</div>`;

const vehicleGroup = (pricing, legend = 'Votre véhicule', checked = 'berline') => `<fieldset class="sim__group">
          <legend>${esc(legend)}</legend>
          ${chips(
            'vehicle',
            pricing.vehicleTypes.map((v) => ({ value: v.id, label: v.label })),
            checked
          )}
        </fieldset>`;

/** price box; `value` = the default configuration's price, written in the page (visible before
 *  the script runs, and without it) */
const total = (note = '', { quote = false, value = '' } = {}) => `<div class="sim__total" aria-live="polite">
          <span class="sim__total-label">${quote ? 'Tarif' : 'Tarif indicatif'}</span>
          <span class="sim__total-value" data-total>${(!quote && value) || 'Sur devis'}</span>
          <p class="sim__detail" data-detail>${esc(note)}</p>
        </div>`;

// window tint and tinted lights are booked online (content/booking.js): a « Prendre RDV » button
const BOOKABLE = { 'vitres-teintees': 'vitres', 'feux-arriere-teintes': 'feux' };
const actions = (slug, extra = '', book = false) => `<div class="sim__actions">
          ${book && BOOKABLE[slug] ? `<a class="btn btn--primary" href="/reservation/?prestation=${BOOKABLE[slug]}" data-book>Prendre RDV</a>` : ''}
          <a class="btn ${book && BOOKABLE[slug] ? 'btn--ghost' : 'btn--primary'}" href="/contact/?prestation=${slug}" data-quote>Demander ce devis</a>
          ${extra}
          <button type="reset" class="sim__reset">Réinitialiser</button>
        </div>`;

// ------------------------------------------------------------------------- tint, simple mode
/**
 * The visuals of the simple mode (content/tint-photos.js: 60 pictures, the chosen windows
 * already outlined in gold; made into web files and a manifest by scripts/tint-photos.mjs).
 */
function tintPictures() {
  const file = path.join(ROOT, 'public/img/vitres/manifest.json');
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}
/** « ?v=… »: the version of the simulator's pictures, for their addresses (see scripts/tint-photos.mjs) */
export const tintPicturesQuery = () => {
  const v = tintPictures()?.v;
  return v ? `?v=${v}` : '';
};
const WINDOW_FILES = { rear: 'arriere', front: 'avant', all: 'complet' };

/** Simple mode: a car of the chosen category, the chosen windows in gold, the price at once */
export function simTintSimple(ctx, pictures) {
  const { tint, tintVehicles } = ctx.pricing;
  const cars = tintVehicles.filter((v) => pictures.cars[v.id]);
  const price = (v) => (v.quote ? null : { rear: tint.rearPackage[v.cat], front: tint.frontOnly, all: tint.rearPackage[v.cat] + tint.frontWithRear });
  // a rear window that runs into the roof (Tesla Model 3): the price up to the factory tint, and what the whole one adds
  const data = cars.map((v) => ({ id: v.id, label: v.label, example: v.example, price: price(v), whole: v.wholeRear ? tint.wholeRearWindow : 0, ...pictures.cars[v.id] }));
  const first = cars[0];
  const size0 = pictures.cars[first.id];
  const img = (id, angle, win, w) => `/img/vitres/${id}-${angle}-${WINDOW_FILES[win]}-${w}.webp${tintPicturesQuery()}`;
  const zones = [
    { value: 'rear', label: 'Vitres arrière', hint: 'latérales arrière + lunette' },
    { value: 'front', label: 'Vitres avant', hint: 'conducteur + passager' },
    { value: 'all', label: 'Toutes les vitres', hint: 'hors pare-brise' },
  ];
  const picture = (cls, extra = '') =>
    `<img class="tsim__img ${cls}" src="${img(first.id, '34', 'rear', 960)}" srcset="${img(first.id, '34', 'rear', 960)} 960w, ${img(first.id, '34', 'rear', 1600)} 1600w" sizes="(min-width: 960px) 58vw, 100vw" width="${size0.w}" height="${size0.h}" alt="${esc(`${first.label} (${first.example}) vue de trois quarts arrière, vitres arrière en surbrillance`)}" loading="lazy" decoding="async"${extra}>`;
  return `<section class="sim tsim" id="simulateur" data-tint-simple aria-labelledby="tsim-title" data-cars="${esc(JSON.stringify(data))}">
  <div class="container">
    <div class="sim__head">
      <p class="kicker" style="color:var(--gold-300)">Simulateur · prix immédiat</p>
      <h2 id="tsim-title">Votre prix en deux clics</h2>
      <p>Choisissez votre type de véhicule et les vitres à teinter : elles apparaissent en doré sur la photo et le prix s’affiche aussitôt.</p>
    </div>
    <div class="tsim__layout">
      <div class="tsim__stage">
        <figure class="tsim__photo" data-photo style="--ar:${size0.w} / ${size0.h}">
          ${picture('is-shown', ' data-photo-a')}
          ${picture('', ' data-photo-b aria-hidden="true"')}
        </figure>
        <div class="tsim__views" role="group" aria-label="Point de vue">
          <button type="button" aria-pressed="true" data-view="34">3/4 arrière</button>
          <button type="button" aria-pressed="false" data-view="profil">Profil</button>
        </div>
        <p class="tsim__credit">${esc(pictures.credit || '')}</p>
      </div>
      <form class="tsim__panel" data-tsim-form>
        <fieldset class="sim__group">
          <legend>1. Quel type de véhicule avez-vous ?</legend>
          <div class="chips tsim__cars">${cars
            .map((v, i) => `<label class="chip"><input type="radio" name="car" value="${v.id}"${i === 0 ? ' checked' : ''}><span>${esc(v.label)}<small>${esc(v.example)}</small></span></label>`)
            .join('')}</div>
        </fieldset>
        <fieldset class="sim__group">
          <legend>2. Quelles vitres voulez-vous teinter ?</legend>
          <div class="chips">${zones.map((z, i) => `<label class="chip"><input type="radio" name="zone" value="${z.value}"${i === 0 ? ' checked' : ''}><span>${esc(z.label)}<small>${esc(z.hint)}</small></span></label>`).join('')}</div>
        </fieldset>
        <div class="tsim__price" aria-live="polite">
          <span>Prix net, pose comprise</span>
          <strong data-price>${first.quote ? 'Sur devis' : fmt(price(first).rear)}</strong>
          <small data-price-note></small>
        </div>
        <p class="tsim__law" data-law hidden>À l’avant, la loi impose au moins ${glazing.frontMin} % de lumière, vitre et film compris : seul un film très clair convient, contrôlé sur votre véhicule. Les vitres arrière et la lunette peuvent être aussi foncées que vous le souhaitez (${tint.shades.join(', ')} %, toutes au même prix).</p>
        <div class="ctas">
          ${ctx.booking?.bookingRules.api ? '<a class="btn btn--primary" href="/reservation/?prestation=vitres" data-book>Prendre RDV</a>' : ''}
          <a class="btn ${ctx.booking?.bookingRules.api ? 'btn--ghost' : 'btn--primary'}" href="/contact/?prestation=vitres-teintees" data-quote>Demander ce devis</a>
        </div>
        <p class="price-note">Prix indicatifs (TVA non applicable, art. 293 B du CGI), confirmés par le devis après vérification du véhicule. Visuels de véhicules représentatifs de chaque catégorie ; le tarif dépend de la catégorie, pas du modèle exact.</p>
      </form>
    </div>
  </div>
</section>`;
}

/** the tint simulator of the page: the photo simulator, once every category has its pictures
 *  (until then the price grid of the page stands alone) */
export function tintSims(ctx) {
  const pictures = tintPictures();
  const ok = pictures && ctx.pricing.tintVehicles.every((v) => pictures.cars?.[v.id]);
  return ok ? simTintSimple(ctx, pictures) : '';
}

export function tintPriceTable(ctx) {
  const { tint, vehicleTypes } = ctx.pricing;
  return `<section class="section" aria-labelledby="tarifs-title">
  <div class="container container--narrow">
    <h2 id="tarifs-title">Tarifs de pose de vitres teintées</h2>
    <table class="price-table">
      <caption>Prix par catégorie de véhicule, film posé</caption>
      <thead><tr><th scope="col">Catégorie</th><th scope="col" class="num">3/4 arrière</th><th scope="col" class="num">Véhicule complet</th></tr></thead>
      <tbody>
        ${vehicleTypes
          .map(
            (v) =>
              `<tr><th scope="row">${esc(v.label)}${v.examples ? `<small>${esc(v.examples)}</small>` : ''}</th><td class="num">${fmt(tint.rearPackage[v.id])}</td><td class="num">${fmt(tint.rearPackage[v.id] + tint.frontWithRear)}</td></tr>`
          )
          .join('')}
        <tr><th scope="row"><a href="/vitres-teintees-tesla-model-3/">Tesla Model 3</a><small>lunette jusqu’à la teinte d’origine · lunette entière</small></th><td class="num">${fmt(tint.rearPackage.berline)} · ${fmt(tint.rearPackage.berline + tint.wholeRearWindow)}</td><td class="num">${fmt(tint.rearPackage.berline + tint.frontWithRear)} · ${fmt(tint.rearPackage.berline + tint.frontWithRear + tint.wholeRearWindow)}</td></tr>
      </tbody>
    </table>
    <p class="price-note">Vitres avant seules (sans forfait arrière) : <strong>${fmt(tint.frontOnly)}</strong>. Avec le forfait 3/4 arrière, les vitres avant ajoutent <strong>${fmt(tint.frontWithRear)}</strong>. Toutes les teintes au même prix : ${tint.shades.join(' %, ')} % de transmission lumineuse.</p>
    <p class="price-note">Pare-brise : film athermique <strong>${fmt(tint.windshield.films.find((f) => f.id === 'athermique').price)}</strong> · film irisé effet caméléon <strong>${fmt(tint.windshield.films.find((f) => f.iridescent).price)}</strong> (${tint.windshield.colors.map((c) => c.label.toLowerCase()).join(', ')}…). Le pare-brise et les vitres avant doivent laisser passer au moins ${glazing.frontMin} % de la lumière, film compris : la conformité dépend du film et du vitrage, elle se vérifie sur le véhicule.</p>
    <p class="price-note">« 3/4 arrière » : vitres latérales arrière et lunette arrière. Prix indicatifs (TVA non applicable, art. 293 B du CGI) ; devis définitif après vérification du véhicule.</p>
  </div>
</section>`;
}

// ------------------------------------------------------------------------- tinted lights
/** Tinted lights: prices and what to know (the 3D simulator was taken off on 9 December 2026;
 *  pictures of the two shades will come from the workshop). Smoked vinyl by the pair, booked
 *  online; tinted PPF on quote (content/pricing.js `lights`, content/booking.js `lightsBooking`). */
export function lightsPriceTable(ctx) {
  const L = ctx.pricing.lights;
  const B = ctx.booking;
  const online = !!B?.bookingRules.api;
  const vinyl = L.materials[0];
  const pairs = B?.lightsBooking?.pairs || [{ label: 'La paire de feux', count: 1 }];
  const others = L.materials.slice(1);
  return `<section class="section" id="tarifs" aria-labelledby="tarifs-title">
  <div class="container container--narrow">
    <h2 id="tarifs-title">Tarifs des feux teintés</h2>
    <table class="price-table">
      <caption>${esc(vinyl.label)}, pose comprise, à l’atelier</caption>
      <thead><tr><th scope="col">Feux à teinter</th><th scope="col" class="num">Prix</th></tr></thead>
      <tbody>
        ${pairs.map((p) => `<tr><th scope="row">${esc(p.label)}<small>${p.count > 1 ? 'Les deux paires' : 'La paire'}</small></th><td class="num">${fmt(vinyl.perPair.max * p.count)}</td></tr>`).join('')}
        ${others.map((m) => `<tr><th scope="row">${esc(m.label)}<small>${esc(m.text)}</small></th><td class="num">${m.validated ? `${fmt(m.perPair.max)} la paire` : 'Sur devis'}</td></tr>`).join('')}
      </tbody>
    </table>
    <p class="price-note">Deux intensités au même prix, ${L.shades.map((x) => esc(x.label.toLowerCase())).join(' ou ')} : elle se choisit à l’atelier, voiture sous les yeux. Prix nets (TVA non applicable, art. 293 B du CGI).</p>
    <div class="warning"><p><strong>Réglementation :</strong> ${esc(lightsRule)}</p></div>
    <div class="ctas">${online ? '<a class="btn btn--primary" href="/reservation/?prestation=feux">Prendre RDV</a>' : ''}<a class="btn ${online ? 'btn--ghost' : 'btn--primary'}" href="/contact/?prestation=feux-arriere-teintes">Demander un devis</a></div>
  </div>
</section>`;
}

// ------------------------------------------------------------------------- headlights
/** Headlight renovation: prices and limits (no simulator: the result depends on the optic). */
export function headlightsPriceTable(ctx) {
  const H = ctx.pricing.headlights;
  return `<section class="section" id="tarifs" aria-labelledby="tarifs-title">
  <div class="container container--narrow">
    <h2 id="tarifs-title">Tarifs de rénovation de phares</h2>
    <table class="price-table">
      <caption>Prix, optiques traitées en place à l’atelier</caption>
      <thead><tr><th scope="col">Prestation</th><th scope="col" class="num">Prix</th></tr></thead>
      <tbody>
        <tr><th scope="row">Rénovation des deux phares<small>Ponçage, polissage, protection anti-UV</small></th><td class="num">${fmt(H.renovation)}</td></tr>
        ${H.options.map((o) => `<tr><th scope="row">Option : ${esc(o.label)}</th><td class="num">+${fmt(o.price)}</td></tr>`).join('')}
      </tbody>
    </table>
    <p class="price-note">Limites : la rénovation traite la surface extérieure de l’optique. Buée ou humidité à l’intérieur, réflecteur abîmé ou optique fissurée ne se corrigent pas ainsi ; le résultat dépend de l’état de départ, nous vous le disons avant d’intervenir.</p>
    <p class="price-note"><a class="btn btn--primary" href="/contact/?prestation=renovation-phares">Demander un devis</a></p>
  </div>
</section>`;
}

// ------------------------------------------------------------------------- starlight
/** the colours of the stars, here and in the scene of the page (src/templates/scenes/ciel.js) */
export const STAR_TINTS = [
  { value: '#ffffff', label: 'Blanc pur', swatch: '#ffffff' },
  { value: '#ffe2b0', label: 'Blanc chaud', swatch: '#ffe2b0' },
  { value: '#9fc6ff', label: 'Bleu glacier', swatch: '#9fc6ff' },
  { value: '#c49bff', label: 'Violet', swatch: '#c49bff' },
  { value: '#ffb347', label: 'Ambre', swatch: '#ffb347' },
  { value: '#ff6b6b', label: 'Rouge', swatch: '#ff6b6b' },
];

export function simStarlight(ctx) {
  const S = ctx.pricing.starlight;
  const colors = STAR_TINTS;
  const panel = `
        <fieldset class="sim__group">
          <legend>Nombre d’étoiles</legend>
          <input class="range" type="range" name="count" min="0" max="${S.starSteps.length - 1}" value="3" step="1" aria-label="Nombre d’étoiles">
          <div class="range-row"><span>${S.starSteps[0]}</span><strong data-count-label>${S.starSteps[3]} étoiles</strong><span>${S.starSteps[S.starSteps.length - 1]}</span></div>
        </fieldset>
        <fieldset class="sim__group">
          <legend>Couleur des étoiles</legend>
          ${chips('c1', colors, '#ffffff')}
          <label class="choice" style="margin-top:10px"><input type="checkbox" name="opt" value="bicolor"> Bicolore, seconde couleur :</label>
          <div data-c2>${chips('c2', colors, '#9fc6ff')}</div>
        </fieldset>
        <fieldset class="sim__group">
          <legend>Intensité</legend>
          <input class="range" type="range" name="intensity" min="20" max="100" value="100" step="5" aria-label="Intensité lumineuse">
          <div class="range-row"><span>Douce</span><strong data-intensity-label>100 %</strong><span>Maximale</span></div>
        </fieldset>
        <fieldset class="sim__group">
          <legend>Effets</legend>
          <label class="choice"><input type="checkbox" name="opt" value="twinkle" checked> Scintillement</label><br>
          <label class="choice"><input type="checkbox" name="opt" value="shooting"> Étoiles filantes</label><br>
          <label class="choice"><input type="checkbox" name="opt" value="constellation"> Constellation :</label>
          <select name="constellation" aria-label="Constellation">
            <option value="grande-ourse">Grande Ourse</option>
            <option value="orion">Orion</option>
            <option value="cassiopee">Cassiopée</option>
            <option value="croix-du-sud">Croix du Sud</option>
          </select>
          <p class="zone__note">Couleurs, bicolore, étoiles filantes et constellations dépendent du kit posé : leur disponibilité pour votre véhicule est confirmée sur le devis.</p>
        </fieldset>
        ${vehicleGroup(ctx.pricing, 'Votre véhicule')}
        ${S.range.validated ? total('Selon le véhicule et la configuration ; le montant exact figure sur le devis', { value: ctx.pricing.priceText.starlight }) : total('Tarif établi selon le véhicule et la configuration choisie', { quote: true })}
        ${actions('ciel-etoile', '<button type="button" class="btn btn--ghost" data-compare aria-pressed="false">Éteindre</button>')}`;
  // under the scene of the page (content/scenes/ciel.js) the 3D is folded: nothing of it is loaded
  // before the fold is opened (`data-sim-lazy`: its code comes when it is on screen)
  const fold = ctx.scenes?.ciel?.on && ctx.scenes.ciel.fold;
  const sim = shell({
    kind: 'starlight',
    title: 'Composez votre ciel étoilé',
    intro: 'Densité des étoiles, couleur unie ou bicolore, étoiles filantes, constellation : réglez votre ciel, regardez-le s’allumer dans l’habitacle de la Porsche du studio, puis envoyez votre configuration pour recevoir un devis.',
    poster: 'stars',
    posterAlt: 'Ciel étoilé en fibre optique dans l’habitacle',
    views: [
      ['plafond', 'Ciel de toit'],
      ['habitacle', 'Habitacle'],
    ],
    panel,
    ...(fold && { id: 'configurateur', attrs: ' data-sim-lazy' }),
  });
  if (!fold) return sim;
  return `<details class="ciel3d" id="simulateur" data-ciel-3d>
  <summary><span class="container"><b>${esc(fold.title)}</b><span>${esc(fold.text)}</span></span></summary>
  ${sim}
</details>`;
}

export function simFor(ctx, slug) {
  switch (slug) {
    case 'vitres-teintees':
      return tintSims(ctx); // the price grid of every category is a section of the page (content/sections/vitres-teintees.js)
    case 'feux-arriere-teintes':
      return lightsPriceTable(ctx);
    case 'renovation-phares':
      return headlightsPriceTable(ctx);
    case 'ciel-etoile':
      return simStarlight(ctx);
    default:
      return '';
  }
}
