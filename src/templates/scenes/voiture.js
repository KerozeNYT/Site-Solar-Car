/**
 * « Dans quelle catégorie entre votre voiture ? » (id="modeles"): the ten shapes of the window tint
 * prices, each car standing on its line with its models and its two prices; above, the field that
 * opens the choice of the car (src/js/voiture-choix.js, only with JavaScript). On /tarifs/ and in
 * the guide on prices; the same lines, without the drawings, in llms.txt (scripts/render.mjs).
 * Cars and words: content/voitures.js. Prices: content/pricing.js.
 */
import { esc } from '../pages.js';
import { euros } from './commun.js';
import { voitures, tableau as t } from '../../../content/voitures.js';
import { tint, tintVehicles } from '../../../content/pricing.js';
import { silhouette } from '../../js/silhouettes.js';

const clean = (list) => list.replaceAll('?', '');
const makes = (id) => Object.entries(voitures[id]).map(([make, list]) => [make, clean(list)]);
const count = (id) => makes(id).reduce((n, [, list]) => n + list.split(', ').length, 0);

// a car has one price: the same model under two shapes is a mistake of the list
const seen = new Map();
for (const [id, list] of Object.entries(voitures))
  for (const [make, models] of Object.entries(list))
    for (const m of clean(models).split(', ')) {
      const car = `${make} ${m}`;
      if (seen.has(car)) throw new Error(`content/voitures.js: ${car} is under « ${seen.get(car)} » and « ${id} »`);
      seen.set(car, id);
    }
for (const v of tintVehicles) if (!voitures[v.id]) throw new Error(`content/voitures.js: no « ${v.id} »`);

const rear = (v) => tint.rearPackage[v.cat];
/** the two prices of a Tesla whose rear window is tinted up to the roof */
const whole = (x) => x.amounts.map((n) => n + tint.wholeRearWindow);
/** the lines: [shape, name, its models, its two prices] */
const lines = [
  ...tintVehicles.map((v) => ({ id: v.id, name: v.label, known: v.models, whole: v.wholeRear, amounts: [rear(v), rear(v) + tint.frontWithRear] })),
  { id: 'devis', name: 'Sur devis', known: ['Peugeot RCZ', 'Porsche 911', 'Tesla Model Y'], amounts: [] },
];

/** the models of a line: three well-known ones, the others under a touch, all of them in the page */
function models(x) {
  const drawn = silhouette(x.id);
  if (x.whole) return `<p class="gabarits__line">${drawn}<a href="/vitres-teintees-tesla-model-3/">Lunette jusqu’à la bande foncée</a>. En entier : ${whole(x).map(euros).join(' ou ')}</p>`;
  const others = count(x.id) - x.known.length;
  // (« Série 1 », « Classe A »: never cut)
  const known = esc(x.known.join(', ')).replace(/ (\S{1,2})(?=,|$)/g, '&nbsp;$1');
  return `<details><summary class="gabarits__line">${drawn}${known} et&nbsp;<span>${others}&nbsp;autres</span></summary><p>${makes(x.id)
    .map(([make, list]) => `<b>${esc(make)}</b> ${esc(list)}`)
    .join(' · ')}${x.id === 'devis' ? ` · ${esc(t.quote)}` : ''}</p></details>`;
}

/** the field that opens the choice of the car (a button: the typing is in the window), and the answer
 *  under it. Hidden without JavaScript. `small`: on the booking page, above the categories */
export const carField = ({ hint = t.hint, small = false } = {}) => `<div class="champ${small ? ' champ--petit' : ''}"><button type="button" class="champ__field" data-voiture-open aria-haspopup="dialog"><span class="${small ? 'visually-hidden' : 'champ__label'}">${esc(t.label)}</span> <span class="champ__word giant" data-voiture-nom>${esc(t.example)}</span></button>
    <p class="champ__answer"><span data-voiture-reponse>${esc(hint)}</span> <a class="${small ? 'avec-devis' : 'avec-voiture'}" href="/reservation/?prestation=vitres" data-voiture-rdv>Prendre RDV</a></p></div>`;

/** @param {{ title?: boolean }} o  title: false where the page already has it as a heading */
export function modelsTable({ title = true } = {}) {
  const [cat, list, a, b] = t.head;
  return `<div class="modeles" id="modeles">
  ${title ? `<h3 class="modeles__title">${esc(t.title)}</h3>` : ''}
  ${carField()}
  <table class="gabarits" role="table">
    <caption>${esc(t.caption)}</caption>
    <thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col">${esc(cat)}</th><th role="columnheader" scope="col">${esc(list)}</th><th role="columnheader" scope="col" class="num">${esc(a)}</th><th role="columnheader" scope="col" class="num">${esc(b)}</th></tr></thead>
    <tbody role="rowgroup">${lines
      .map(
        (x) => `<tr role="row" data-voiture-type="${x.id}"><th role="rowheader" scope="row">${esc(x.name)}</th><td role="cell" class="gabarits__models">${models(x)}</td>${
          x.amounts.length ? x.amounts.map((n) => `<td role="cell" class="num">${euros(n)}</td>`).join('') : `<td role="cell" class="num" colspan="2"><a href="/contact/?prestation=vitres-teintees">${esc(t.free)}</a></td>`
        }</tr>`
      )
      .join('\n')}</tbody>
  </table>
  <p class="modeles__note">${esc(t.note)}</p>
</div>`;
}

/** the same table in plain lines, for llms.txt */
export const modelsLines = lines.map(
  (x) =>
    `${x.name} : ${x.amounts.length ? `vitres arrière ${euros(x.amounts[0])}, avec les deux vitres avant ${euros(x.amounts[1])}` : 'prix sur devis'}. ${
      x.whole ? `Lunette teintée jusqu’à la bande foncée d’usine ; en entier, ${whole(x).map(euros).join(' ou ')}` : makes(x.id).map(([make, list]) => `${make} ${list}`).join(' ; ')
    }${x.id === 'devis' ? ` ; ${t.quote}` : ''}.`
);
