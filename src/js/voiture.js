/**
 * The visitor's car, said once. « Golf », chosen on one page, is known on all of them: its category
 * gives the prices of the window tint, its name goes into the sentences, the booking, the quote and
 * the WhatsApp message. Kept in this browser only (90 days, voiture-connue.js), never sent before a
 * form is.
 *
 * In the pages (src/templates/scenes/commun.js, voiture.js):
 *   <a data-voiture-open><span data-voiture>votre voiture</span></a>   opens the choice
 *   <span data-voiture-prix="rear">dès 210 €</span>                    becomes « 220 € » (rear, front, all)
 *   <span data-voiture-nom>Golf, 3008…</span>                          becomes « Golf » (--n: its letters)
 *   <span data-voiture-reponse>…</span>, <a data-voiture-rdv>          its two prices; its appointment
 *   <span data-voiture-lunette=" En entier : {prix}."></span>       filled for a car whose rear window is tinted in part (Tesla)
 *   <tr data-voiture-type="petite-citadine citadine">                  gets .is-mine (its category is one of them)
 *   .sans-voiture, .avec-voiture                                       shown without a car, with one
 *   .sans-devis, .avec-devis                                           hidden, shown with a car on quote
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
/** the shape to say after the name of a car, unless the name says it (« SUV », « Tesla Model 3 ») */
export const alsoSaid = (c) => {
  const shape = shapeName(c.type);
  return c.name.toLowerCase().includes(shape.toLowerCase()) ? '' : shape;
};

const full = (k) => ({ name: k.name, short: k.short || k.name, make: k.make || '', model: k.model || '', type: k.type, shape: !!k.shape, label: kind(k.type)?.label || '', price: prices(k.type) });
let known;
/** the car of this visitor, or null: { name, short, make, model, type, shape (no car named, only its shape), label, price } */
export function car() {
  if (known === undefined) {
    const k = kept();
    known = k && (kind(k.type) || k.type === 'devis') ? full(k) : null;
  }
  return known;
}

export function setCar(c) {
  known = c ? full(c) : null;
  delete document.querySelector('#f-car')?.dataset.other; // (said here: this is the one)
  try {
    if (c) localStorage.setItem(KEY, JSON.stringify({ name: c.name, short: c.short, make: c.make, model: c.model, type: c.type, shape: c.shape || undefined, at: Date.now() }));
    else localStorage.removeItem(KEY);
  } catch {
    /* kept for this page only */
  }
  applyCar(document, !matchMedia('(prefers-reduced-motion: reduce)').matches);
  dispatchEvent(new CustomEvent('sc37:voiture', { detail: known }));
}

/** this page was kept by the browser while the car was said, changed or forgotten on another one (main.js) */
export function readAgain() {
  known = undefined;
  applyCar();
  dispatchEvent(new CustomEvent('sc37:voiture', { detail: car() }));
}

let written = ''; // what this file has put into the quote form
/** writes the car into the sentences, the prices and the forms of the page (or puts the general ones
 *  back). `lit`: what has just changed shines for a second */
export function applyCar(root = document, lit = false) {
  const c = car();
  const each = (sel, fn) => {
    for (const el of root.querySelectorAll(sel)) {
      const before = el.textContent;
      fn(el, (el.dataset.usual ??= before));
      if (lit && el.textContent !== before) el.animate?.([{ color: '#fff', textShadow: '0 0 16px rgba(243, 216, 146, 0.95)' }, { textShadow: '0 0 16px rgba(243, 216, 146, 0)' }], { duration: 1400, easing: 'ease-out' });
    }
  };
  each('[data-voiture]', (el, usual) => (el.textContent = c ? `${/^V/.test(usual) ? 'Votre' : 'votre'}\u00a0${c.short}` : usual));
  each('[data-voiture-prix]', (el, usual) => {
    const n = c?.price?.[el.dataset.voiturePrix];
    // « Sur devis » alone in its cell, « sur devis » in a sentence
    el.textContent = !c ? usual : n ? euros(n) : /^[a-zà]/.test(usual) || el.previousSibling?.textContent.trim() ? 'sur devis' : 'Sur devis';
  });
  each('[data-voiture-nom]', (el, usual) => {
    el.textContent = c ? c.short : usual;
    el.style.setProperty('--n', el.textContent.length);
  });
  each('[data-voiture-reponse]', (el, usual) => {
    const what = c && [c.name, alsoSaid(c)].filter(Boolean).join(', ');
    el.textContent = !c ? usual : c.price ? `${what} : ${euros(c.price.rear)} les vitres arrière, ${euros(c.price.all)} avec les deux vitres avant.` : `${what} : prix sur devis, gratuit.`;
  });
  for (const el of root.querySelectorAll('[data-voiture-lunette]')) el.textContent = c?.price?.whole ? el.dataset.voitureLunette.replace('{prix}', euros(c.price.rear + c.price.whole)) : '';
  for (const a of root.querySelectorAll('[data-voiture-rdv]')) {
    const usual = (a.dataset.usual ??= a.getAttribute('href'));
    a.href = !c ? usual : c.price ? `/reservation/?prestation=vitres&vehicule=${c.type}` : '/contact/?prestation=vitres-teintees';
    a.textContent = c && !c.price ? 'Demander un devis' : 'Prendre RDV';
  }
  // the golden button of the windows pages is the appointment; a car on quote has no price to book, so
  // the quote takes its place, in the bar of a phone and in the header of a computer (`data-or`: the
  // classes of the two buttons, src/templates/pages.js)
  const quote = !!c && !c.price;
  for (const bar of root.querySelectorAll('[data-or]')) {
    const [ask, book] = ['/contact/?prestation=vitres-teintees', '/reservation/?prestation=vitres'].map((to) => bar.querySelector(`a[href^="${to}"]`));
    if (!ask || !book || quote === ('devis' in bar.dataset)) continue;
    if (quote) bar.dataset.devis = '';
    else delete bar.dataset.devis;
    for (const k of bar.dataset.or.split(' ')) {
      const was = ask.classList.contains(k);
      ask.classList.toggle(k, book.classList.contains(k));
      book.classList.toggle(k, was);
    }
  }
  for (const el of root.querySelectorAll('[data-voiture-type]')) {
    el.classList.toggle('is-mine', el.dataset.voitureType.split(' ').includes(c?.type));
    // (« Tesla Model 3 · votre voiture »: the only shape that is a model)
    el.style.setProperty('--mine', c && !c.shape ? `" · votre ${c.type === 'tesla' ? 'voiture' : c.short.replace(/["\\]/g, '')}"` : '""');
  }
  const name = c && !c.shape ? c.name : '';
  // « … Ma voiture : » → « … Ma voiture : Volkswagen Golf. » ; « … pour mon véhicule. » → « … pour
  // mon véhicule, Volkswagen Golf. »
  for (const a of root.querySelectorAll('a[href*="wa.me"]')) {
    const usual = (a.dataset.usual ??= a.getAttribute('href'));
    const [to, text = ''] = usual.split('?text=');
    const said = decodeURIComponent(text);
    const full = said.replace(/Ma voiture\s*:\s*$/, (x) => `${x}${name}. `).replace(/(mon véhicule)\.$/, (_, x) => `${x}, ${name}.`);
    a.href = name && full !== said ? `${to}?text=${encodeURIComponent(full)}` : usual;
  }
  // the quote form, if nobody has typed a car there (`data-other`: the quote is for another car)
  const field = root.querySelector('#f-car:not([data-other])');
  if (field && (!field.value || field.value === written)) field.value = written = name;
  document.documentElement.classList.toggle('has-car', !!c);
  document.documentElement.classList.toggle('has-quote-car', !!c && !c.price);
}

/** the choice of the car (its own file: the list, the drawings, the window) */
export const openCar = (from) => import('./voiture-choix.js').then((m) => m.openChoice(from));
