/**
 * « Votre prix » (src/templates/sims.js simTintSimple): the windows to tint and the kind of car give the price
 * at once, written behind the car and in the sentence; every category shows its own. The rear windows of the
 * drawing take the shade chosen in the scene above (src/js/scenes/teinte.js), the car is the visitor's own
 * when it is known (src/js/voiture.js).
 */
import { chosenShade, dress } from './scenes/teinte.js';
import { kept, shapeOf } from './voiture-connue.js';
import { carry, tell } from './or.js';

const euros = (n) => `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f')}\u00a0€`;
const ZONES = {
  rear: ['Vitres arrière', 'vitres latérales arrière et lunette', 'rear'],
  front: ['Vitres avant', 'vitres conducteur et passager', 'front'],
  all: ['Toutes les vitres', 'vitres latérales et lunette, hors pare-brise', 'full'],
};

export function startTintSimple(section) {
  const cars = JSON.parse(section.dataset.cars);
  const form = section.querySelector('[data-tsim-form]');
  const at = (name) => section.querySelector(`[data-${name}]`);
  const [quote, book] = [at('quote'), at('book')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const usual = at('what').textContent.match(/\d+/)[0]; // the shade written in the page
  const drawn = form.elements.car.value; // the car drawn in the page
  let shade = chosenShade();
  let mine = null; // the visitor's car
  // the visitor has set something here (now, or before the browser's arrow brought the page back)
  let used = [...form.querySelectorAll('input:checked')].some((i) => !i.defaultChecked);

  function update() {
    // (the visitor's car has its price on quote: no category is ticked, the closest shape is drawn)
    const kind = form.elements.car.value;
    const car = cars.find((c) => c.id === (kind || shapeOf(mine)));
    const zone = form.elements.zone.value;
    const [windows, detail, formula] = ZONES[zone];
    const price = kind && car.price?.[zone];
    const said = price ? euros(price) : 'sur devis';
    const own = !kind || mine?.type === car.id;
    section.dataset.zone = zone;
    section.classList.toggle('is-devis', !price);
    section.style.setProperty('--v', (1 - ((shade || usual) / 100) ** (1 / 2.2)).toFixed(3));
    dress([at('auto')], car.id, calm);
    at('forme').textContent = car.word;
    at('figure').textContent = said;
    at('price').textContent = said;
    at('pose').hidden = !price;
    at('what').textContent = `${windows} ${own ? `de votre\u00a0${mine.short}` : `d’${car.word}`}${zone === 'front' ? '' : `, ${zone === 'all' ? 'l’arrière ' : ''}en ${shade || usual}\u00a0%`}`;
    at('price-note').textContent =
      price && car.whole && zone !== 'front' ? ` La lunette est teintée jusqu’à la bande foncée d’origine ; lunette entière : ${euros(price + car.whole)}.` : '';
    at('law').hidden = zone === 'rear';
    section.querySelectorAll('[data-p]').forEach((p, i) => (p.textContent = cars[i].price ? euros(cars[i].price[zone]) : 'sur devis'));

    const model = own ? mine.name : car.label;
    const to = new URL(quote.href);
    to.searchParams.set('vehicule', model);
    // (another category than the one of the car known: the form does not write that car)
    if (mine && !own) to.searchParams.set('autre', '1');
    else to.searchParams.delete('autre');
    to.searchParams.set(
      'config',
      `Vitres teintées : ${windows.toLowerCase()} (${detail}), ${model}, ${price ? `${said} indicatif` : said}${shade && zone !== 'front' ? `. Teinte souhaitée à l’arrière : ${shade}\u00a0%, à confirmer sur échantillon` : ''}`
    );
    quote.href = to.pathname + to.search;
    if (book) {
      book.hidden = !price; // a car priced on quote is not booked online
      book.href = `${book.pathname}?prestation=vitres&vehicule=${car.id}&formule=${formula}`;
    }
    // what is set here goes with the actions of the bar and with the WhatsApp message
    if (!used) return;
    carry(quote.href);
    if (book && price) carry(book.href);
    tell(at('what').textContent.replace(/^./, (x) => x.toLowerCase()).replace(own ? / de votre\u00a0.+?(?=,|$)/ : /$^/, ''));
  }
  const take = (c) => {
    mine = c && (c.type === 'devis' || cars.some((v) => v.id === c.type)) ? c : null;
    const type = mine ? mine.type : form.elements.car.value || drawn; // (« devis » is no category: none is ticked)
    for (const r of form.querySelectorAll('[name="car"]')) r.checked = r.value === type;
    update();
  };
  form.addEventListener('change', () => {
    used = true;
    update();
  });
  form.addEventListener('submit', (e) => e.preventDefault());
  addEventListener('sc37:voiture', (e) => take(e.detail));
  addEventListener('sc37:teinte', (e) => {
    shade = e.detail.vlt;
    update();
  });
  take(kept());
}
