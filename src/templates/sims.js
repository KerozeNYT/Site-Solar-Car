/**
 * Simulator and price sections of the service pages. The 3D simulator of the starlight headliner:
 * a plain HTML form (indexable, usable without WebGL) that src/js/sim/*.js binds to the 3D viewer.
 * Window tint: « Votre prix », the price by category (src/js/tint-simple.js); tinted lights: a price
 * table. Their 3D simulators were taken off on 9 December 2026 (too heavy, too few cars).
 */
import { esc, lostNote } from './pages.js';
import { euros } from './scenes/commun.js';
import { tintCar } from './scenes/teinte.js';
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
 * The visuals of the kinds of car on the booking page and in « Mon prix » (content/tint-photos.js: 60 pictures,
 * the chosen windows in gold; made into web files and a manifest by scripts/tint-photos.mjs).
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

/**
 * « Votre prix »: the windows to tint, the kind of car, the price at once, written large behind the car and
 * read through its windows, as the shade is in the scene above (src/templates/scenes/teinte.js, its drawings
 * and its shade: src/js/tint-simple.js). Every category shows its own price. `id`: « simulateur » on
 * /vitres-teintees/ (every « Mon prix » of the site leads there), another one on the page of the tool.
 */
export function simTintSimple(ctx, { id = 'simulateur', night = true } = {}) {
  const { tint, tintVehicles } = ctx.pricing;
  const { shapes, car: shown, first: shade } = ctx.scenes.teinte;
  const price = (v) => (v.quote ? null : { rear: tint.rearPackage[v.cat], front: tint.frontOnly, all: tint.rearPackage[v.cat] + tint.frontWithRear });
  // a rear window that runs into the roof (Tesla Model 3): the price up to the factory tint, and what the whole one adds
  const cars = tintVehicles.map((v) => ({ id: v.id, label: v.label, word: shapes[v.id], price: price(v), whole: v.wholeRear ? tint.wholeRearWindow : 0 }));
  const one = cars.find((c) => c.id === shown);
  const said = (c) => (c.price ? euros(c.price.rear) : 'sur devis');
  const zones = [
    { value: 'rear', label: 'Vitres arrière', hint: 'côtés et lunette' },
    { value: 'front', label: 'Vitres avant', hint: 'les deux' },
    { value: 'all', label: 'Toutes', hint: 'sauf pare-brise' },
  ];
  const book = !!ctx.booking?.bookingRules.api;
  return `<section class="sim tsim" id="${id}" data-tint-simple data-zone="rear" aria-labelledby="tsim-title" data-cars="${esc(JSON.stringify(cars))}">
  <div class="container">
    <h2 class="giant tsim__titre" id="tsim-title">Votre prix, <em>selon votre voiture.</em></h2>
    <div class="tsim__layout">
      <div class="tsim__stage" aria-hidden="true">
        <p class="tsim__figure" data-figure>${said(one)}</p>
        <div class="teinte__auto" data-auto="${shown}">${tintCar(shown, true)}</div>
      </div>
      <p class="simu tsim__legende">Simulation sur <span data-forme>${esc(one.word)}</span>.</p>
      <form class="tsim__choix" data-tsim-form>
        <fieldset class="choix tsim__zones"><legend class="visually-hidden">Vitres à teinter</legend>${zones
          .map((z, i) => `<label><input type="radio" name="zone" value="${z.value}"${i ? '' : ' checked'}><span><b>${esc(z.label)}</b> <small>${esc(z.hint)}</small></span></label>`)
          .join('')}</fieldset>
        <fieldset class="choix tsim__cars"><legend class="visually-hidden">Type de voiture</legend>${tintVehicles
          .map((v, i) => `<label><input type="radio" name="car" value="${v.id}"${v.id === shown ? ' checked' : ''}><span><b>${esc(v.label).replace(/ (\d)$/, '\u00a0$1')}</b> <i data-p>${said(cars[i])}</i> <small>${v.wholeRear ? esc(v.example) : `${esc(v.models[0])}${v.models[1] ? `<span class="tsim__autre">, ${esc(v.models[1])}</span>` : ''}`}</small></span></label>`)
          .join('')}</fieldset>
        <p class="tsim__said" aria-live="polite"><span data-what>Vitres arrière d’${esc(one.word)}, en ${shade}&nbsp;%</span> : <strong data-price>${said(one)}</strong><span data-pose>, pose comprise</span>.<small data-price-note></small></p>
        <p class="tsim__law" data-law hidden>À l’avant, la loi demande au moins ${glazing.frontMin} % de lumière, vitre et film compris : seul un film très clair convient, mesuré sur votre voiture.</p>
        <div class="ctas">
          ${book ? `<a class="btn btn--primary" href="/reservation/?prestation=vitres&amp;vehicule=${shown}&amp;formule=rear" data-book>Prendre RDV</a>` : ''}
          <a class="btn ${book ? 'btn--ghost' : 'btn--primary'}" href="/contact/?prestation=vitres-teintees" data-quote>Demander ce devis</a>
        </div>
        ${night ? `<p class="tsim__nuit"><a href="/simulateur-vitres-teintees/${ctx.scenes.photo?.on ? '#ma-photo">Essayer sur la photo de votre voiture' : '">Voir votre teinte de nuit, depuis la banquette'}</a></p>` : ''}
        <p class="price-note">Prix nets indicatifs (TVA non applicable, art. 293 B du CGI), confirmés à l’atelier. Ils suivent la catégorie de la voiture, jamais la teinte.</p>
      </form>
      ${lostNote(ctx.business)}
    </div>
  </div>
</section>`;
}

/** the price block of /vitres-teintees/ */
export const tintSims = (ctx) => simTintSimple(ctx);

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
