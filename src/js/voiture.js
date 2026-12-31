/**
 * The visitor's car, said once. « Golf », chosen on one page, is known on all of them: its category
 * gives the prices of the window tint, its name goes into the sentences, the booking, the quote and
 * the WhatsApp message. Kept in this browser only (90 days, voiture-connue.js), never sent before a
 * form is.
 *
 * In the pages (src/templates/scenes/commun.js, voiture.js):
 *   <a data-voiture-open><span data-voiture>votre voiture</span></a>   opens the choice
 *   <span data-voiture-prix="rear">dès 210 €</span>                    becomes « 220 € » (rear, front, all)
 *   <span data-voiture-forme>la voiture</span>                         becomes « citadine »
 *   <tr data-voiture-type="citadine">                                  gets .is-mine
 *   .sans-voiture, .avec-voiture                                       shown without, with a car
 *   a WhatsApp link whose text ends with « Ma voiture : », #f-car      are completed
 * Event: « sc37:voiture » on window, once the car is chosen or forgotten (detail: car(), or null).
 *
 * main.js loads this file only when a car is known or asked for; the list of the cars and the choice
 * itself come with voiture-choix.js, when it opens.
 */
import { tint, tintVehicles } from '../../content/pricing.js';
import { KEY, kept } from './voiture-connue.js';

export const euros = (n) => `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f')}\u00a0€`;
const kind = (type) => tintVehicles.find((v) => v.id === type);

/** the prices of a category: the rear windows, the two front ones, all of them (null: on quote) */
export function prices(type) {
  const v = kind(type);
  if (!v) return null;
  const rear = tint.rearPackage[v.cat];
  return { rear, front: tint.frontOnly, all: rear + tint.frontWithRear, whole: v.wholeRear ? tint.wholeRearWindow : 0 };
}
/** « citadine », « SUV »; a car on quote has none */
export const shapeName = (type) => (kind(type)?.label || '').replace(/^(?!SUV|Tesla)./, (x) => x.toLowerCase());

const full = (k) => ({ name: k.name, short: k.short || k.name, type: k.type, shape: !!k.shape, label: kind(k.type)?.label || '', price: prices(k.type) });
let known;
/** the car of this visitor, or null: { name, short, type, shape (no car named, only its shape), label, price } */
export function car() {
  if (known === undefined) {
    const k = kept();
    known = k && (kind(k.type) || k.type === 'devis') ? full(k) : null;
  }
  return known;
}

export function setCar(c) {
  known = c ? full(c) : null;
  try {
    if (c) localStorage.setItem(KEY, JSON.stringify({ name: c.name, short: c.short, type: c.type, shape: c.shape || undefined, at: Date.now() }));
    else localStorage.removeItem(KEY);
  } catch {
    /* kept for this page only */
  }
  applyCar();
  dispatchEvent(new CustomEvent('sc37:voiture', { detail: known }));
}

let written = ''; // what this file has put into the quote form
/** writes the car into the sentences, the prices and the forms of the page (or puts the general ones back) */
export function applyCar(root = document) {
  const c = car();
  const each = (sel, fn) => {
    for (const el of root.querySelectorAll(sel)) fn(el, (el.dataset.usual ??= el.textContent));
  };
  each('[data-voiture]', (el, usual) => (el.textContent = c ? `${/^V/.test(usual) ? 'Votre' : 'votre'}\u00a0${c.short}` : usual));
  each('[data-voiture-prix]', (el, usual) => {
    const n = c?.price?.[el.dataset.voiturePrix];
    el.textContent = !c ? usual : n ? euros(n) : /^[A-Z]/.test(usual) ? 'Sur devis' : 'sur devis';
  });
  each('[data-voiture-forme]', (el, usual) => (el.textContent = c ? shapeName(c.type) || 'sur devis' : usual));
  for (const el of root.querySelectorAll('[data-voiture-type]')) el.classList.toggle('is-mine', c?.type === el.dataset.voitureType);
  const name = c && !c.shape ? c.name : '';
  // « … Ma voiture : » → « … Ma voiture : Volkswagen Golf. »
  for (const a of root.querySelectorAll('a[href*="wa.me"]')) {
    const usual = (a.dataset.usual ??= a.getAttribute('href'));
    const [to, text = ''] = usual.split('?text=');
    const said = decodeURIComponent(text);
    a.href = name && /Ma voiture\s*:\s*$/.test(said) ? `${to}?text=${encodeURIComponent(`${said}${name}. `)}` : usual;
  }
  // the quote form, if nobody has typed a car there
  const field = root.querySelector('#f-car');
  if (field && (!field.value || field.value === written)) field.value = written = name;
  document.documentElement.classList.toggle('has-car', !!c);
}

/** the choice of the car (its own file: the list, the drawings, the window) */
export const openCar = (from) => import('./voiture-choix.js').then((m) => m.openChoice(from));
