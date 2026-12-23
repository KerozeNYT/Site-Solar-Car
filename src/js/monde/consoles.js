/*
 * The controls laid in front of the car: what the visitor chooses is done at once on the car of
 * the workshop. A small one in the header of each service page, and the page's own simulators
 * (window film, starlight) wired to the car. Prices: content/pricing.js, like everywhere.
 */
import { tint, lights, headlights, tintVehicles, starlight } from '../../../content/pricing.js';
import { films, FINISHES, WASH } from './looks.js';

const eur = (n) => `${String(n).replace('.', ',')} €`;
const h = (html) => {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
};
const CARS = [
  ['citadine', 'Citadine'],
  ['coupe', 'Coupé'],
  ['berline', 'Berline'],
  ['break', 'Break'],
  ['suv', 'SUV'],
  ['utilitaire', 'Utilitaire'],
];
const seg = (name, items, on) =>
  `<div class="seg" role="group" aria-label="${name}">${items.map(([v, label, extra = '']) => `<button type="button" data-v="${v}" aria-pressed="${String(v) === String(on)}"${extra}>${label}</button>`).join('')}</div>`;
const press = (group, v) => group.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === String(v))));
const pick = (group, f) =>
  group.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-v]');
    if (!b) return;
    press(group, b.dataset.v);
    f(b.dataset.v, b);
  });

const make = {
  tint(d) {
    const el = h(`<div class="console glass" data-console="tint">
      <p class="console__k">Essayez sur la voiture</p>
      <div class="console__row"><span class="console__l">Teinte arrière</span><output class="console__v" data-out>5 %</output></div>
      <div class="seg seg--tint" role="group" aria-label="Teinte des vitres arrière">${tint.shades.map((v) => `<button type="button" data-v="${v}" aria-pressed="${v === 5}" aria-label="${v} % de lumière"><i style="--vlt:${v / 100}"></i><span>${v}</span></button>`).join('')}</div>
      <div class="console__row"><span class="console__l">Véhicule</span><span class="console__s" data-load hidden>arrive…</span></div>
      ${seg('Type de véhicule', CARS, d.page.car)}
      <p class="console__price"><span>3/4 arrière, posé</span><b data-price></b></p>
    </div>`);
    const [shades, cars] = el.querySelectorAll('.seg');
    const out = el.querySelector('[data-out]');
    const price = el.querySelector('[data-price]');
    const set = (v) => {
      out.textContent = `${v} %`;
      press(shades, v);
    };
    const p = (c) => (price.textContent = eur(tint.rearPackage[c]));
    p(d.page.car);
    pick(shades, (v) => (set(v), d.set('tint', Number(v))));
    pick(cars, (v) => (p(v), d.set('car', v)));
    el.sync = (k, v) => k === 'tint' && set(v);
    return el;
  },
  tail(d) {
    const el = h(`<div class="console glass" data-console="tail">
      <p class="console__k">Essayez sur la voiture</p>
      <div class="console__row"><span class="console__l">Intensité du film</span></div>
      ${seg('Intensité du film', [[0, 'Sans film'], ...lights.shades.map((s) => [s.smoke, s.label])], 0.5)}
      <button type="button" class="console__hold" data-brake><i></i>Maintenir pour freiner</button>
      <p class="console__price"><span>La paire, covering posé</span><b>${eur(lights.materials[0].perPair.min)}</b></p>
    </div>`);
    const g = el.querySelector('.seg');
    pick(g, (v) => d.set('smoke', Number(v)));
    const b = el.querySelector('[data-brake]');
    const on = (v) => () => {
      b.classList.toggle('is-on', v);
      d.set('brake', v);
    };
    b.addEventListener('pointerdown', on(true));
    for (const e of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) b.addEventListener(e, on(false));
    b.addEventListener('keydown', (e) => (e.key === ' ' || e.key === 'Enter') && on(true)());
    b.addEventListener('keyup', on(false));
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    el.sync = (k, v) => k === 'smoke' && press(g, v);
    return el;
  },
  wash(d) {
    const el = h(`<div class="console glass" data-console="wash">
      <p class="console__k">Un detailing, étape par étape</p>
      <div class="steps-rail" role="group" aria-label="Étapes">${WASH.map(([t], i) => `<button type="button" data-v="${i}" aria-pressed="${i === 6}" aria-label="${i} : ${t}"><span>${i}</span></button>`).join('')}</div>
      <p class="console__stage"><b data-t>${WASH[6][0]}</b><span data-d>${WASH[6][1]}</span></p>
      <button type="button" class="console__play" data-play><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M7 4.5v15l13-7.5z"/></svg>Lancer le detailing</button>
    </div>`);
    const g = el.querySelector('.steps-rail');
    const show = (n) => {
      press(g, n);
      g.style.setProperty('--k', n / 6);
      el.querySelector('[data-t]').textContent = WASH[n][0];
      el.querySelector('[data-d]').textContent = WASH[n][1];
    };
    show(6);
    pick(g, (v) => (show(Number(v)), d.set('stage', Math.max(0.05, Number(v)))));
    el.querySelector('[data-play]').addEventListener('click', () => d.playWash(show));
    return el;
  },
  wrap(d) {
    const el = h(`<div class="console glass" data-console="wrap">
      <p class="console__k">Habillez la voiture</p>
      <div class="swatches" role="group" aria-label="Films de covering">${films
        .map((f) => `<button type="button" data-v="${f.id}" aria-pressed="false" aria-label="${f.label}" data-fin="${f.finish}"><i style="--c:${f.preview}"></i></button>`)
        .join('')}</div>
      <p class="console__stage"><b data-t>Teinte d’origine</b><span data-d>${films.length} films au nuancier : touchez une couleur, elle se pose sur la voiture.</span></p>
      <div class="console__two"><button type="button" class="console__mini" data-stock>Teinte d’origine</button><p class="console__price"><span>Tarif</span><b>Sur devis</b></p></div>
    </div>`);
    const g = el.querySelector('.swatches');
    const [t, s] = [el.querySelector('[data-t]'), el.querySelector('[data-d]')];
    pick(g, (id) => {
      const f = films.find((x) => x.id === id);
      t.textContent = f.label;
      s.textContent = `${f.code} · ${FINISHES[f.finish].long}, aperçu approximatif`;
      d.set('film', id);
    });
    el.querySelector('[data-stock]').addEventListener('click', () => {
      press(g, '-');
      t.textContent = 'Teinte d’origine';
      s.textContent = 'La peinture reste intacte sous le film.';
      d.set('film', 'stock');
    });
    return el;
  },
  head(d) {
    const el = h(`<div class="console glass" data-console="head">
      <p class="console__k">Avant, après</p>
      <div class="console__row"><span class="console__l">Optique jaunie</span><span class="console__l">Optique rénovée</span></div>
      <input class="range" type="range" min="0" max="100" value="100" step="1" aria-label="De l’optique jaunie à l’optique rénovée" data-range>
      <p class="console__price"><span>Les deux phares</span><b>${eur(headlights.renovation)}</b></p>
    </div>`);
    const r = el.querySelector('[data-range]');
    const paint = () => r.style.setProperty('--fill', `${r.value}%`);
    paint();
    r.addEventListener('input', () => (paint(), d.set('clear', Number(r.value))));
    el.sync = (k, v) => k === 'clear' && ((r.value = v), paint());
    return el;
  },
  wind(d) {
    const el = h(`<div class="console glass" data-console="wind">
      <p class="console__k">Choisissez le reflet</p>
      <div class="seg seg--irid" role="group" aria-label="Couleur du film irisé">${tint.windshield.colors.map((c, i) => `<button type="button" data-v="${c.id}" aria-pressed="${!i}"><i style="background:${c.swatch}"></i><span>${c.label}</span></button>`).join('')}</div>
      <p class="console__hint">Glissez pour tourner autour : la couleur change avec l’angle.</p>
      <p class="console__price"><span>Pare-brise, film posé</span><b>${eur(tint.windshield.films.find((f) => f.id === 'irise').price)}</b></p>
    </div>`);
    pick(el.querySelector('.seg'), (id) => d.set('irid', tint.windshield.colors.find((c) => c.id === id)));
    return el;
  },
};
export const iridColors = tint.windshield.colors;

/** the page's consoles, and its own simulators wired to the car */
export function setConsoles(d, root = document) {
  d.iridList = iridColors;
  const hero = root.querySelector('[data-hero]');
  const kind = d.page.console;
  let el = null;
  if (hero && kind && make[kind] && !hero.querySelector('.console')) {
    el = make[kind](d);
    (hero.querySelector('.service-hero__copy, .container') || hero).after(el);
    hero.classList.add('has-console');
  }
  d.onState = (k, v) => el?.sync?.(k, v);

  // the price simulator of the window film page: the car, the windows, and the shade
  const sim = root.querySelector('[data-tint-simple]');
  const form = sim?.querySelector('[data-tsim-form]');
  if (form) {
    const cat = (id) => tintVehicles.find((c) => c.id === id)?.cat || 'citadine';
    const shade = h(`<fieldset class="sim__group tsim__shade"><legend>Et la teinte ? <span data-out>${d.S.tint ?? 5} %</span></legend><div class="seg seg--tint" role="group" aria-label="Teinte des vitres arrière">${tint.shades.map((v) => `<button type="button" data-v="${v}" aria-pressed="${v === (d.S.tint ?? 5)}" aria-label="${v} % de lumière"><i style="--vlt:${v / 100}"></i><span>${v}</span></button>`).join('')}</div></fieldset>`);
    const second = form.querySelectorAll('fieldset')[1];
    if (second) second.after(shade);
    const g = shade.querySelector('.seg');
    pick(g, (v) => {
      shade.querySelector('[data-out]').textContent = `${v} %`;
      d.set('tint', Number(v));
    });
    form.addEventListener('change', () => {
      const zone = form.elements.zone.value;
      if (d.S.zone !== zone) d.set('zone', zone);
      const c = cat(form.elements.car.value);
      if (d.carOf(d.active.scene) !== c) d.set('car', c);
    });
    const before = d.onState;
    d.onState = (k, v) => {
      before(k, v);
      if (k === 'tint') {
        press(g, v);
        shade.querySelector('[data-out]').textContent = `${v} %`;
      }
    };
  }

  // the starlight simulator: every setting on the headliner of the workshop's car
  const sky = root.querySelector('[data-sim="starlight"] [data-sim-form]');
  if (sky) {
    const COUNT = starlight.starSteps;
    const read = () => {
      const f = new FormData(sky);
      const opt = f.getAll('opt');
      d.S.stars = {
        count: COUNT[Number(f.get('count'))] ?? 600,
        c1: f.get('c1') || '#ffffff',
        c2: f.get('c2') || '#9fc6ff',
        bicolor: opt.includes('bicolor'),
        twinkle: opt.includes('twinkle'),
        shooting: opt.includes('shooting'),
        constellation: opt.includes('constellation') ? f.get('constellation') || 'grande-ourse' : null,
      };
      d.S.power = Number(f.get('intensity') || 100) / 100;
      d.apply();
    };
    sky.addEventListener('input', read);
    sky.addEventListener('change', read);
    sky.addEventListener('reset', () => setTimeout(read));
    read();
    const views = root.querySelector('[data-sim="starlight"] .sim__views');
    views?.addEventListener('click', (e) => {
      const b = e.target.closest('[data-view]');
      if (!b) return;
      press(views, '');
      views.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      d.S.view = b.dataset.view;
      d.apply();
    });
  }

  // a line of a table or a card that names a shade shows it on the car
  root.querySelectorAll('#teintes tbody tr').forEach((tr) => {
    const m = /(\d+)\s*%/.exec(tr.cells?.[0]?.textContent || '');
    if (!m) return;
    const on = () => {
      d.S.hoverTint = Number(m[1]);
      d.apply();
    };
    tr.addEventListener('pointerenter', on);
    tr.addEventListener('click', on);
  });
  return el;
}
