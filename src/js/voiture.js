/**
 * The visitor's car, said once. « Golf », chosen on one page, is known on all of them: its category
 * gives the prices of the window tint, its name goes into the sentences, the booking, the quote and
 * the WhatsApp message. Kept in this browser only (KEEP days), never sent before a form is.
 *
 * In the pages (src/templates/scenes/voiture.js):
 *   <button data-voiture-open><span data-voiture>votre voiture</span></button>   opens the choice
 *   <span data-voiture-prix="rear">dès 210 €</span>                               becomes « 220 € »
 * Event: « sc37:voiture » on window, once the car is chosen or forgotten.
 *
 * main.js loads this file only when a car is known or asked for.
 */
import { voitures } from '../../content/voitures.js';
import { tint, tintVehicles } from '../../content/pricing.js';

const KEY = 'sc37-voiture';
const KEEP = 90;
const euros = (n) => `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f')}\u00a0€`;
const plain = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\bvw\b/, 'volkswagen').replace(/[^a-z0-9]+/g, '');

/** every car: { name: 'Volkswagen Golf', short: 'Golf', type } */
const all = Object.entries(voitures).flatMap(([type, list]) =>
  list.map((n) => ({ name: n.replace('|', ' '), short: n.split('|').at(-1), type, key: plain(n), end: plain(n.split('|').at(-1)) }))
);
const kind = (type) => tintVehicles.find((v) => v.id === type);

/** the prices of a category: the rear windows, the two front ones, all of them (null: on quote) */
export function prices(type) {
  const v = kind(type);
  if (!v) return null;
  const rear = tint.rearPackage[v.cat];
  return { rear, front: tint.frontOnly, all: rear + tint.frontWithRear, whole: v.wholeRear ? tint.wholeRearWindow : 0 };
}

let known;
/** the car of this visitor, or null: { name, short, type, label, price } */
export function car() {
  if (known !== undefined) return known;
  known = null;
  try {
    const k = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (k && Date.now() - k.at < KEEP * 864e5 && (kind(k.type) || k.type === 'devis')) known = full(k);
  } catch {
    /* storage unavailable */
  }
  return known;
}
const full = ({ name, short, type }) => ({ name, short: short || name, type, label: kind(type)?.label || '', price: prices(type) });

export function setCar(c) {
  known = c ? full(c) : null;
  try {
    if (c) localStorage.setItem(KEY, JSON.stringify({ name: c.name, short: c.short, type: c.type, at: Date.now() }));
    else localStorage.removeItem(KEY);
  } catch {
    /* kept for this page only */
  }
  applyCar();
  dispatchEvent(new CustomEvent('sc37:voiture', { detail: known }));
}

/** writes the car into the sentences and the prices of the page (or puts the general ones back) */
export function applyCar(root = document) {
  const c = car();
  const usual = (el) => (el.dataset.usual ??= el.textContent);
  for (const el of root.querySelectorAll('[data-voiture]')) {
    const text = usual(el);
    el.textContent = c ? `${/^V/.test(text) ? 'Votre' : 'votre'}\u00a0${c.short}` : text;
  }
  for (const el of root.querySelectorAll('[data-voiture-prix]')) {
    const text = usual(el);
    const n = c?.price?.[el.dataset.voiturePrix];
    el.textContent = !c ? text : n ? euros(n) : 'sur devis';
  }
  document.documentElement.classList.toggle('has-car', !!c);
}

/** the cars that answer to what is typed, the closest first */
export function find(text, max = 6) {
  const q = plain(text);
  if (!q) return [];
  const rank = (c) => (c.end === q || c.key === q ? 0 : c.end.startsWith(q) ? 1 : c.key.startsWith(q) ? 2 : c.key.includes(q) ? 3 : 9);
  return all
    .map((c) => [rank(c), c])
    .filter(([r]) => r < 9)
    .sort((a, b) => a[0] - b[0] || a[1].end.length - b[1].end.length)
    .slice(0, max)
    .map(([, c]) => c);
}

// ------------------------------------------------------------------------- the choice
const esc = (t) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
let box;
function build() {
  box = document.createElement('dialog');
  box.className = 'auto';
  box.setAttribute('aria-labelledby', 'auto-titre');
  box.innerHTML = `<form method="dialog" class="auto__form">
    <div class="auto__head"><h2 id="auto-titre">Votre voiture</h2><button class="auto__close" value="non" aria-label="Fermer"></button></div>
    <label class="auto__label" for="auto-nom">Marque et modèle</label>
    <input id="auto-nom" class="auto__input" type="text" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" maxlength="40" placeholder="ex. Golf, 3008, Classe A" aria-describedby="auto-dit">
    <p class="auto__said" id="auto-dit" role="status"></p>
    <ul class="auto__list"></ul>
    <fieldset class="auto__shapes"><legend>Ou choisissez sa forme</legend>${tintVehicles
      .map((v) => `<button type="button" data-type="${v.id}"><b>${esc(v.label)}</b><small>${esc(v.models.slice(0, 2).join(', '))}</small></button>`)
      .join('')}</fieldset>
    <p class="auto__foot"><span>Gardée sur cet appareil, jamais envoyée sans vous.</span> <button type="button" class="auto__forget" hidden>L’oublier</button></p>
  </form>`;
  document.body.append(box);
  const input = box.querySelector('input');
  const list = box.querySelector('.auto__list');
  const said = box.querySelector('.auto__said');
  let found = [];
  const show = () => {
    const typed = input.value.trim();
    found = find(typed);
    list.innerHTML = found.map((c, i) => `<li><button type="button" data-i="${i}"><b>${esc(c.name)}</b><small>${esc(kind(c.type)?.label || 'sur devis')}</small></button></li>`).join('');
    said.textContent = typed.length > 1 && !found.length ? `« ${typed} » n’est pas dans notre liste : choisissez sa forme ci-dessous.` : '';
  };
  const pick = (c) => {
    box.close('oui');
    setCar(c);
  };
  input.addEventListener('input', show);
  box.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (e.target === box) box.close('non'); // a tap beside the box
    else if (!b) return;
    else if (b.dataset.i) pick(found[+b.dataset.i]);
    else if (b.dataset.type) {
      // a car that is not in the list keeps the name typed; else the shape itself is the car
      const v = kind(b.dataset.type);
      const typed = input.value.trim().replace(/\s+/g, ' ');
      const own = typed.length > 1 && !found.length;
      pick(own ? { name: typed, short: typed, type: v.id } : { name: v.label, short: v.label.replace(/^(?!Tesla|SUV)./, (x) => x.toLowerCase()), type: v.id });
    } else if (b.classList.contains('auto__forget')) pick(null);
  });
  box.querySelector('form').addEventListener('submit', (e) => {
    if (e.submitter?.value === 'non') return;
    // « OK » on the keyboard: the first car of the list
    e.preventDefault();
    if (found[0]) pick(found[0]);
  });
  box.addEventListener('close', () => document.documentElement.classList.remove('has-dialog'));
  return { input, show };
}
let parts;
export function openCar() {
  parts ||= build();
  const c = car();
  parts.input.value = '';
  parts.show();
  box.querySelector('.auto__forget').hidden = !c;
  document.documentElement.classList.add('has-dialog');
  box.showModal();
  // (the keyboard of a phone hides the shapes: it only comes when the field is touched)
  if (matchMedia('(pointer: fine)').matches) parts.input.focus();
}
