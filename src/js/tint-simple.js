/**
 * « Votre prix » (src/templates/sims.js simTintSimple): the windows to tint and the kind of car give the price
 * at once, written behind the car and in the sentence; every category shows its own. The rear windows of the
 * drawing take the shade chosen in the scene above (src/js/scenes/teinte.js), the car is the visitor's own
 * when it is known (src/js/voiture.js).
 */
import { chosenShade, dress, knownCar } from './scenes/teinte.js';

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
  let shade = chosenShade();
  let mine = knownCar();

  function update() {
    const car = cars.find((c) => c.id === form.elements.car.value);
    const zone = form.elements.zone.value;
    const [windows, detail, formula] = ZONES[zone];
    const price = car.price?.[zone];
    const said = price ? euros(price) : 'sur devis';
    const own = mine?.type === car.id;
    section.dataset.zone = zone;
    section.style.setProperty('--v', (1 - ((shade || usual) / 100) ** (1 / 2.2)).toFixed(3));
    dress([at('auto')], car.id, calm);
    at('forme').textContent = car.word;
    at('figure').textContent = said;
    at('price').textContent = said;
    at('what').textContent = `${windows} ${own ? `de votre\u00a0${mine.short}` : `d’${car.word}`}${zone === 'front' ? '' : `, en ${shade || usual}\u00a0%`}`;
    at('price-note').textContent =
      car.whole && zone !== 'front' ? ` La lunette est teintée jusqu’à la bande foncée d’origine ; lunette entière : ${euros(price + car.whole)}.` : '';
    at('law').hidden = zone === 'rear';
    section.querySelectorAll('[data-p]').forEach((p, i) => (p.textContent = cars[i].price ? euros(cars[i].price[zone]) : 'sur devis'));

    const model = own ? mine.name : car.label;
    const to = new URL(quote.href);
    to.searchParams.set('vehicule', model);
    to.searchParams.set(
      'config',
      `Vitres teintées : ${windows.toLowerCase()} (${detail}), ${model}, ${price ? `${said} indicatif` : said}${shade && zone !== 'front' ? `. Teinte souhaitée : ${shade}\u00a0%, à confirmer sur échantillon` : ''}`
    );
    quote.href = to.pathname + to.search;
    if (book) {
      book.hidden = !price; // a car priced on quote is not booked online
      book.href = `${book.pathname}?prestation=vitres&vehicule=${car.id}&formule=${formula}`;
    }
  }
  const take = (c) => {
    mine = c;
    const radio = c && form.querySelector(`[name="car"][value="${c.type}"]`);
    if (radio) radio.checked = true;
    update();
  };
  form.addEventListener('change', update);
  form.addEventListener('submit', (e) => e.preventDefault());
  addEventListener('sc37:voiture', (e) => take(e.detail));
  addEventListener('sc37:teinte', (e) => {
    shade = e.detail.vlt;
    update();
  });
  take(mine);
}
