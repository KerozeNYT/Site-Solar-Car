/**
 * The cars of content/voitures.js one by one, and the search: what a hurried thumb types (« golf 7
 * gti », « 320d », « 308sw 2019 », « quashqai ») finds the car, hence its shape and its price, and
 * keeps the visitor's own words (« votre Golf 7 GTI »).
 *
 * Read in the page by voiture-choix.js, at build time by src/templates/scenes/voiture.js, and by the
 * workshop's tool (booking/atelier.js: shapeOf).
 */
import { voitures, courantes } from '../../content/voitures.js';
import { tintVehicles } from '../../content/pricing.js';

/** makes that stay in a sentence: « votre Audi A3 », but « votre Golf » */
const SAID = /^(Abarth|Alpine|Audi|BMW|BYD|DS|Fiat|Jaguar|Lexus|Maserati|Mazda|McLaren|Mercedes|MG|Mini|Polestar|Range Rover|Smart|Tesla|Volvo)$/;
const split = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().match(/[a-z0-9]+/g) || [];
const key = (t) => split(t).join('');
const usual = courantes.split(', ');
const spelt = { etech: 'E-Tech' }; // « megane » → « Mégane »

/** one car: its shape, its make and model; the words to compare */
const entry = (type, make, model) => {
  const words = model.split(' ');
  for (const w of [...make.split(' '), ...words]) spelt[key(w)] = w;
  return { type, make, model, words, keys: words.map(key), brand: split(make), rank: (usual.indexOf(model) + 1 || 99) };
};
export const cars = Object.entries(voitures).flatMap(([type, makes]) =>
  Object.entries(makes).flatMap(([make, models]) => models.split(', ').map((m) => entry(type, make, m.replace('?', ''))))
);
/** the shapes answer too: « suv », « break » */
const shapes = tintVehicles.filter((v) => v.id !== 'tesla').map((v) => ({ ...entry(v.id, '', v.label), shape: true }));

/** a word as it is written on a car: « gti » → « GTI », « A45 », « 320d » */
const neat = (w) => spelt[w] || (/^\d/.test(w) ? w : w.length < 4 || /\d/.test(w) ? w.toUpperCase().replace(/(\d)([DIEX]+)$/, (m, n, l) => n + l.toLowerCase()) : w[0].toUpperCase() + w.slice(1));

/** what a car becomes once chosen: { name, short, type }, and what its line shows: { make, model };
 *  `sure`: said in full, not guessed */
const chosen = (c, sure, words = c.words, type = c.type) => {
  const model = words.join(' ').slice(0, 34).trim();
  const name = `${c.make} ${model}`.trim();
  const short = c.shape ? (model === 'SUV' ? model : model.toLowerCase()) : SAID.test(c.make) || model.length < 3 ? name : model;
  return { name, short, type, make: c.make, model, shape: c.shape, sure };
};
/** a shape without a car, or with a car that is not in the list */
export const ofShape = (type, text = '') => {
  const s = shapes.find((x) => x.type === type);
  const name = split(text).map(neat).join(' ').slice(0, 40);
  if (name) return { name, short: name, type, make: '', model: name };
  return s ? chosen(s) : chosen(cars.find((c) => c.type === type));
};

/** engines and sport versions said instead of the model: « 320d », « M3 », « A45 », « RS3 » */
const ENGINES = [
  [/^m?([1-8])[1-5]\d[a-z]{0,2}$|^m([3-8])$/, (m) => `serie${m[1] || m[2]}`],
  [/^([abces])(?:1[4-9]0|2[0-5]0|3[05]0|4[05]0|5[05]0|35|43|45|53|55|63)[a-z]{0,2}$/, (m) => `classe${m[1]}`],
  [/^(?:rs|s)(q?)([1-8])$/, (m) => (m[1] || 'a') + m[2]],
];
/** the words of an estate, of a convertible, of a two-seater: said with any car, they give its shape */
const BODY = [
  ['break', /^(break|sw|estate|touring|(sports?)?tourer|combi|kombi|avant|variant|wagon|allroad)$/],
  ['cabriolet', /^(cabrio(let)?|cc|decapotable|convertible)$/],
  ['devis', /^(roadster|spider|spyder)$/],
];
const known = new Set(cars.flatMap((c) => c.keys));
const said = (w) => {
  if (known.has(w)) return { k: w };
  const [re, to] = ENGINES.find(([re]) => re.test(w)) || [];
  return re ? { k: to(re.exec(w)), w } : { k: w };
};

/** how far two words are (letters added, lost, changed or swapped), for the typing mistakes */
function far(a, b) {
  const d = [];
  for (let i = 0; i <= a.length; i++) {
    d[i] = [i];
    for (let j = 1; j <= b.length; j++)
      d[i][j] = !i
        ? j
        : Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] !== b[j - 1]), i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] ? d[i - 2][j - 2] + 1 : 99);
  }
  return d[a.length][b.length];
}
const near = (typed, among) => {
  const out = [];
  const long = typed.filter((w) => w.length > 3);
  for (const c of among) {
    const d = Math.min(...long.flatMap((w) => [...c.brand, c.keys[0]].filter((k) => k.length > 3).map((k) => far(w, k) - (w.length > 6))));
    if (d < 2) out.push([d, c, 0]);
  }
  return out;
};

/**
 * The cars that begin with `q` (letters stuck together): at the model, at the make, at another word
 * of the model. `whole`: on entire words only (« golf », not « gol »). Each answer: [rank, car, at,
 * full], `at`: how many words of the model are said, `full`: all of them, and nothing more.
 */
function look(q, whole) {
  const out = [];
  for (const c of [...shapes, ...cars]) {
    const all = [...c.brand, ...c.keys];
    const m = c.brand.length;
    for (const from of [m, 0, ...all.keys()]) {
      let s = '';
      let n = from;
      while (n < all.length && s.length < q.length) s += all[n++];
      if (whole ? s !== q : !s.startsWith(q)) continue;
      const full = s === q && n === all.length && from <= m;
      const rank = from === m ? (full && q.length > 1 ? 0 : 1) : from ? 3 : full ? 0 : 2;
      if (rank < 3 || q.length > 2) out.push([rank, c, Math.max(0, n - m), full]);
      break;
    }
  }
  return out;
}
/** the usual cars first; then the cars of a make, before a rare model that begins the same (« ren ») */
const order = ([rank, c]) => (rank === 1 && c.rank === 99 ? 2.5 : rank);
const sorted = (hits, max) => hits.sort((a, b) => order(a) - order(b) || a[1].rank - b[1].rank || a[1].model.length - b[1].model.length).slice(0, max);

/** the cars that answer to what is typed, the closest first */
export function find(text, max = 12) {
  const tidy = text
    .replace(/\bvw\b/gi, 'volkswagen')
    .replace(/\b(?:renault )?r([45])\b/gi, 'renault $1')
    .replace(/\bt[456](?:\.1)?\b/gi, 'transporter')
    .replace(/\be[- ]tech\b/gi, 'etech')
    .replace(/\b[2-5] ?portes?\b/gi, '')
    // « Tesla 3 », « BMW 3 », « Mercedes C »
    .replace(/\btesla ([3sxy])\b/gi, 'tesla model $1')
    .replace(/\bbmw ([1-8])\b/gi, 'bmw serie $1')
    .replace(/\bmercedes ([abces])\b/gi, 'mercedes classe $1')
    // the electric ones have the shape of the others: « e-2008 », « 500e »
    .replace(/(^|\s)[eë][- ]?([2-5]00?8)\b/gi, '$1$2')
    .replace(/\b([56]00)e\b/gi, '$1')
    // « a 180 » is said in one word, unless it follows « classe »
    .replace(/(classe )?\b([abces]) (\d{2,3}[a-z]{0,2})\b/gi, (m, c, l, n) => (c ? m : l + n));
  const typed = split(tidy).filter((w, i, all) => all.length < 2 || !/^(ma|mon|la|le|une?|voiture|benz)$/.test(w));
  if (!typed.length) return [];
  const plain = (hits) => sorted(hits, max).map(([, c, , full]) => chosen(c, full));

  // 1. just as it is typed, letter after letter
  const direct = look(typed.join(''));
  if (direct.length) return plain(direct);

  // 2. the longest run of words that says a car; those after it stay with it (« Golf 7 GTI »)
  for (const words of [typed, split(tidy.replace(/([a-z])(\d)|(\d)([a-z]{2})/gi, '$1$3 $2$4'))]) {
    const all = words.map(said);
    for (let n = all.length; n; n--)
      for (let i = 0; i + n <= all.length; i++) {
        const run = all.slice(i, i + n);
        const said1 = run.map((x) => x.k).join('');
        // one sign after words nobody knows says no car (« Xpeng G6 » is not a Mazda 6)
        if (i && said1.length < 2) continue;
        let hits = look(said1, true);
        if (!hits.length) continue;
        if (hits.every((h) => !h[2])) {
          // only the make is said: the rest may be a car spelt otherwise (« Citroën DS3 »), or one that
          // is not in the list
          const rest = words.filter((w, x) => (x < i || x >= i + n) && !/^(19|20)\d\d$/.test(w));
          const make = hits[0][1].make;
          // a car of another make only if it is named in full (« BMW Mini Cooper », « Land Rover Evoque »)
          const own = (c) => c.make === make || rest.join('').startsWith(key(c.make)) || (/^[a-z]{4}/.test(rest[0]) && key(c.model.split(' ')[0]) === rest[0]);
          return rest.length ? find(rest.join(' '), max).filter((c) => !c.shape && own(c)) : plain(hits);
        }
        const after = words.slice(i + n);
        // « clio 4 estate », « golf variant »: the estate, not the hatchback
        const [body, bodyWord] = BODY.find(([, re]) => after.some((w) => re.test(w))) || [];
        const same = (c) => after.filter((w) => c.keys.includes(w)).length + (c.type === body);
        const best = Math.max(...hits.map((h) => same(h[1])));
        hits = hits.filter((h) => same(h[1]) === best);
        const engine = run.find((x) => x.w);
        const lost = body && !hits.some((h) => /devis/.test(h[1].type) || h[1].type === body); // an estate that is not in the list
        return sorted(hits, lost ? 1 : max).map(([, c, at]) => {
          if (c.shape) return chosen(c, true);
          const sure = at === c.words.length || c.keys.every((k, x) => x < at || after.includes(k) || (c.type === body && bodyWord.test(k)));
          let model = c.words;
          if (engine) {
            // « A45 » takes the place of « Classe A »
            let k = 0;
            for (let s = ''; s !== engine.k && k < model.length; ) s += c.keys[k++];
            model = [neat(engine.w), ...model.slice(k)];
            at -= k - 1;
          }
          // the other words typed keep their place: « Golf 7 GTI », « Mégane 3 Estate », « Clio Estate 2018 »
          const more = best || at === model.length ? after : [];
          const cut = more.findIndex((w) => c.keys.includes(w) || (!lost && bodyWord?.test(w)));
          const rest = (list) => list.filter((w) => !c.keys.includes(w) && !c.brand.includes(w) && (lost || !bodyWord?.test(w))).map(neat);
          const [before, behind] = cut < 0 ? [more, []] : [more.slice(0, cut), more.slice(cut)];
          return { ...chosen(c, sure, [...model.slice(0, at), ...rest(before), ...model.slice(at), ...rest(behind)], lost ? body : c.type), engine: !!engine };
        });
      }
  }
  // 3. a typing mistake
  return plain(near(typed, cars));
}

/** the shape of a car said in full (« Peugeot 308 SW 2019 »), or null: no guess (booking/atelier.js) */
export const shapeOf = (text) => {
  const [c] = find(text, 1);
  return c?.sure ? c.type : null;
};
