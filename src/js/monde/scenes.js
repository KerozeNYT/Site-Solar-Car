/*
 * The scenes of the site: what the workshop shows behind each part of each page. No 3D code here:
 * the build reads this file too (it writes `data-scene` on the sections, see
 * scripts/lib/monde.mjs), the browser plays it (director.js).
 *
 * A scene: `shot` (shots.js), `light` (lights.js), `car` and `paint` (cars.js; none: the page's),
 * `fx(k, S)` what the car shows. `k`: 0 → 1 while the part goes through the screen; `S`: what the
 * visitor has chosen on the page (consoles.js).
 */
const lerp = (a, b, t) => a + (b - a) * Math.min(1, Math.max(0, t));
const ss = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** a value read on keys [k, value], straight lines between them */
export const keys = (list, k) => {
  if (k <= list[0][0]) return list[0][1];
  for (let i = 1; i < list.length; i++) if (k <= list[i][0]) return lerp(list[i - 1][1], list[i][1], (k - list[i - 1][0]) / (list[i][0] - list[i - 1][0]));
  return list[list.length - 1][1];
};

// ---- window film
const tint = (S) => (S.tint ?? 5) / 100;
const zoneFx = (S) => ({ rear: S.zone === 'front' ? 0.72 : tint(S), front: S.zone === 'front' || S.zone === 'all' ? 0.7 : 0.75 });
const rays = (S) => ({ rays: 1, rejV: 1 - tint(S), rejIR: 0.85, rejUV: 0.99 });
// ---- headlights
const clear = (S) => (S.clear ?? 100) / 100;

export const SCENES = {
  // ------------------------------------------------------------ anywhere
  'g/front': { shot: 'front', light: 'atelier' },
  'g/frontL': { shot: 'frontL', light: 'atelier' },
  'g/low': { shot: 'low', light: 'atelier' },
  'g/gain': { shot: 'low', light: 'travail', fx: () => ({ head: 0.5 }) },
  'g/premium': { shot: 'bonnet', light: 'violet', fx: () => ({ head: 0.35 }) },
  'g/works': { shot: 'gallery', light: 'galerie', fx: () => ({ head: 0.5 }) },
  'g/law': { shot: 'door', light: 'lecture' },
  'g/faq': { shot: 'ceiling', light: 'lecture' },
  'g/read': { shot: 'low', light: 'lecture' },
  'g/visit': { shot: 'out', light: 'jour' },
  'g/related': { shot: 'rearHigh', light: 'atelier' },
  'g/final': { shot: 'film', light: 'film', fx: () => ({ head: 0.8 }) },

  // ------------------------------------------------------------ home, after the film
  'home/live': { choice: true, shot: 'film', light: 'film', car: 'coupe', paint: 'white', fx: () => ({ rear: 0.05, smoke: 0.34, head: 0.6, carbon: 10 }) },
  // the six services of the list: `S.p` runs from 0 to 1 when a service is pointed at (director.js)
  'home/tint': { shot: 'rear', light: 'atelier', car: 'coupe', paint: 'white', fx: (k, { p = 1 }) => ({ rear: lerp(0.72, 0.05, ss(0.12, 0.6, p)), smoke: 0.34, carbon: 10 }) },
  'home/tail': { shot: 'tail', light: 'sombre', car: 'coupe', paint: 'white', fx: (k, { p = 1 }) => ({ rear: 0.05, smoke: lerp(0, 0.6, ss(0.2, 0.7, p)), brake: p < 0.16 ? 0.9 : 0.45, carbon: 10 }) },
  'home/wash': { shot: 'flank', light: 'inspection', car: 'coupe', paint: 'white', fx: (k, { p = 1 }) => ({ rear: 0.05, lamp: 1.1, line: lerp(2.3, -1.7, p), dull: 1, swirl: 0.45, carbon: 10 }) },
  'home/wrap': { shot: 'wind', light: 'atelier', car: 'coupe', paint: 'white', fx: (k, { p = 1 }) => ({ rear: 0.05, carbon: p < 1 ? lerp(0.98, 2.42, ss(0.14, 0.86, p)) : 10 }) },
  'home/stars': { shot: 'sky', light: 'habitacle', car: 'coupe', paint: 'white', fx: () => ({ stars: 1, carbon: 10 }) },
  'home/head': { shot: 'head', light: 'phares', car: 'coupe', paint: 'white', fx: (k, { p = 1 }) => ({ clear: ss(0.12, 0.62, p), head: lerp(0.12, 1, ss(0.6, 0.74, p)), carbon: 10 }) },
  'home/process': { shot: 'front', light: 'travail', car: 'coupe', paint: 'white', fx: () => ({ rear: 0.05, smoke: 0.34, head: 0.3, carbon: 10 }) },
  'home/law': { shot: 'door', light: 'atelier', car: 'coupe', paint: 'white', fx: () => ({ rear: 0.05, front: 0.7 }) },

  // ------------------------------------------------------------ window film
  'tint/hero': { shot: 'rear', light: 'atelier', fx: (k, S) => ({ rear: tint(S), smoke: 0 }), enter: 'tint' },
  'tint/sim': { shot: (S) => ({ front: 'doorR', all: 'profile' })[S.zone] || 'rear', light: 'atelier', fx: (k, S) => zoneFx(S) },
  'tint/prices': { shot: 'profile', light: 'atelier', fx: (k, S) => ({ rear: tint(S), front: 0.7 }) },
  'tint/film': { shot: 'pane', light: 'jour', fx: (k, S) => ({ rear: Math.max(0.15, tint(S)), ...rays(S) }) },
  'tint/zones': { shot: 'top', light: 'atelier', fx: (k) => ({ rear: 0.05, front: 0.7, goldRear: ss(0.12, 0.3, k) * (1 - ss(0.38, 0.5, k)), goldFront: ss(0.4, 0.52, k) * (1 - ss(0.6, 0.7, k)), goldWind: ss(0.62, 0.74, k) * (1 - ss(0.86, 0.96, k)) }) },
  'tint/shades': { shot: 'paneL', light: 'atelier', fx: (k, S) => ({ rear: S.hoverTint ? S.hoverTint / 100 : keys([[0.25, 0.7], [0.36, 0.5], [0.47, 0.35], [0.57, 0.25], [0.67, 0.15], [0.78, 0.05]], k) }) },
  'tint/law': { shot: 'door', light: 'travail', fx: () => ({ rear: 0.05, front: 0.7 }) },
  'tint/gain': { shot: 'out', light: 'jour', fx: () => ({ rear: 0.05, rays: 1, rejV: 0.95, rejIR: 0.85, rejUV: 0.99 }) },
  'tint/steps': { shot: 'rearHigh', light: 'travail', fx: (k) => ({ rear: lerp(0.72, 0.05, ss(0.35, 0.7, k)) }) },
  'tint/care': { shot: 'pane', light: 'atelier', fx: () => ({ rear: 0.05 }) },
  'tint/tours': { shot: 'room', light: 'jour', fx: () => ({ rear: 0.05, head: 0.4 }) },

  // ------------------------------------------------------------ tinted lights
  'tail/hero': { shot: 'tail', light: 'sombre', fx: (k, S) => ({ smoke: S.smoke ?? 0.5, brake: S.brake ? 1 : 0, rear: 0.05 }), enter: 'tail' },
  'tail/prices': { shot: 'tailL', light: 'sombre', fx: (k, S) => ({ smoke: S.smoke ?? 0.5, brake: 0.25, rear: 0.05 }) },
  'tail/how': { shot: 'tail', light: 'atelier', fx: (k) => ({ smoke: lerp(0, 0.82, ss(0.3, 0.75, k)), rear: 0.05 }) },
  'tail/matter': { shot: 'rearHigh', light: 'atelier', fx: () => ({ smoke: 0.5, rear: 0.05 }) },
  'tail/shade': { shot: 'tail', light: 'sombre', fx: (k) => ({ smoke: k < 0.5 ? 0.5 : 0.82, brake: 0.3, rear: 0.05 }) },
  'tail/steps': { shot: 'tailL', light: 'travail', fx: (k) => ({ smoke: lerp(0, 0.5, ss(0.4, 0.8, k)), rear: 0.05 }) },
  'tail/law': { shot: 'tail', light: 'violet', fx: () => ({ smoke: 0.5, brake: 1, rear: 0.05 }) },

  // ------------------------------------------------------------ detailing
  'wash/hero': { shot: 'front', light: 'travail', paint: 'black', fx: (k, S) => ({ wash: S.stage ?? 6, ceramic: 1, shine: 1, lamp: S.stage === undefined || S.stage === 6 ? 0.7 : 0 }), enter: 'wash' },
  'wash/packs': { shot: 'low', light: 'atelier', paint: 'black', fx: () => ({ ceramic: 1, shine: 1 }) },
  'wash/compare': { shot: 'wheel', light: 'inspection', paint: 'black', fx: () => ({ ceramic: 1, shine: 1 }) },
  'wash/steps': { shot: 'flankL', light: 'travail', paint: 'black', fx: (k) => ({ ceramic: 1, shine: 1, wash: keys([[0.1, 0.12], [0.24, 1], [0.36, 2], [0.48, 3], [0.58, 4], [0.76, 5], [0.9, 6]], k) }) },
  'wash/scratch': { shot: 'flank', light: 'inspection', paint: 'black', fx: (k, S) => ({ lamp: 1.2, dull: 1, swirl: 1, line: S.line ?? lerp(2.2, -1.6, ss(0.15, 0.85, k)) }) },
  'wash/care': { shot: 'bonnet', light: 'travail', paint: 'black', fx: () => ({ ceramic: 1, shine: 1 }) },
  'wash/tours': { shot: 'room', light: 'travail', paint: 'black', fx: () => ({ ceramic: 1, shine: 1, head: 0.4 }) },

  // ------------------------------------------------------------ covering
  'wrap/hero': { shot: 'front', light: 'travail', fx: () => ({ rear: 0.05 }), enter: 'wrap' },
  'wrap/feature': { shot: 'front', light: 'atelier', film: (k) => (k < 0.42 ? 'stock' : 'first'), fx: () => ({ rear: 0.05 }) },
  'wrap/offers': { shot: 'bonnet', light: 'travail', fx: (k) => ({ rear: 0.05, carbon: lerp(0.98, 2.42, ss(0.25, 0.7, k)) }) },
  'wrap/films': { shot: 'lowL', light: 'travail', fx: () => ({ rear: 0.05 }) },
  'wrap/zones': { shot: 'top', light: 'atelier', fx: (k) => ({ rear: 0.05, carbon: lerp(0.98, 2.42, ss(0.3, 0.75, k)) }) },
  'wrap/finish': { shot: 'flank', light: 'inspection', film: (k) => (k < 0.38 ? 'gloss' : k < 0.55 ? 'satin' : k < 0.7 ? 'matte' : 'mirror'), fx: () => ({ rear: 0.05, lamp: 0.8 }) },
  'wrap/choose': { shot: 'rear', light: 'jour', fx: () => ({ rear: 0.05 }) },
  'wrap/care': { shot: 'wheel', light: 'atelier', fx: () => ({ rear: 0.05 }) },

  // ------------------------------------------------------------ starlight
  'stars/hero': { shot: 'sky', light: 'habitacle', stars: () => ({ count: 1400 }), fx: () => ({ stars: 1 }), enter: 'stars' },
  'stars/sim': { shot: (S) => (S.view === 'habitacle' ? 'cabinL' : 'skyL'), light: 'habitacle', fx: (k, S) => ({ stars: S.off ? 0 : S.power ?? 1 }) },
  'stars/how': { shot: 'cabinR', light: 'habitacle', fx: () => ({ stars: 1 }) },
  'stars/set': { shot: 'skyL', light: 'habitacle', stars: (k) => (k < 0.4 ? { count: 700 } : k < 0.62 ? { count: 700, c1: '#9fc6ff', bicolor: true, c2: '#c49bff' } : { count: 700, shooting: true, constellation: 'grande-ourse' }), fx: () => ({ stars: 1 }) },
  'stars/count': { shot: 'skyR', light: 'habitacle', stars: (k) => ({ count: Math.round(keys([[0.2, 150], [0.45, 400], [0.65, 800], [0.8, 1200]], k) / 25) * 25 }), fx: () => ({ stars: 1 }) },
  'stars/price': { shot: 'skyL', light: 'habitacle', fx: () => ({ stars: 1 }) },
  'stars/roof': { shot: 'top', light: 'atelier', fx: () => ({ rear: 0.35 }) },
  'stars/steps': { shot: 'door', light: 'travail', fx: () => ({}) },
  'stars/out': { shot: 'front', light: 'sombre', fx: () => ({ stars: 1, head: 0.4 }) },

  // ------------------------------------------------------------ headlights
  'head/hero': { shot: 'head', light: 'phares', fx: (k, S) => ({ clear: clear(S), head: 0.25 + 0.75 * clear(S) }), enter: 'head' },
  'head/prices': { shot: 'headL', light: 'atelier', fx: (k, S) => ({ clear: clear(S), head: 0.6 * clear(S) }) },
  'head/why': { shot: 'head', light: 'atelier', fx: () => ({ clear: 0, head: 0.12 }) },
  'head/cost': { shot: 'low', light: 'sombre', fx: (k) => ({ clear: ss(0.4, 0.65, k), head: lerp(0.2, 1, ss(0.4, 0.65, k)) }) },
  'head/steps': { shot: 'headL', light: 'travail', fx: (k) => ({ clear: ss(0.25, 0.8, k), head: ss(0.78, 0.86, k) }) },
  'head/limits': { shot: 'head', light: 'lecture', fx: () => ({ head: 0.5 }) },

  // ------------------------------------------------------------ ceramic
  'cera/hero': { shot: 'low', light: 'travail', paint: 'black', fx: () => ({ ceramic: 1, shine: 1, beads: 1, lamp: 0.6 }), enter: 'cera' },
  'cera/how': { shot: 'bonnet', light: 'travail', paint: 'black', fx: () => ({ ceramic: 1, shine: 1, beads: 1 }) },
  'cera/gain': { shot: 'flank', light: 'inspection', paint: 'black', fx: () => ({ ceramic: 1, shine: 1, lamp: 1 }) },
  'cera/steps': { shot: 'flankL', light: 'travail', paint: 'black', fx: (k) => ({ ceramic: 1, shine: 1, wash: keys([[0.15, 2.1], [0.35, 4], [0.6, 5], [0.85, 6]], k) }) },
  'cera/pack': { shot: 'front', light: 'atelier', paint: 'black', fx: () => ({ ceramic: 1, shine: 1, head: 0.4 }) },
  'cera/parts': { shot: 'wheel', light: 'travail', paint: 'black', fx: () => ({ ceramic: 1, shine: 1 }) },

  // ------------------------------------------------------------ iridescent windscreen
  'wind/hero': { shot: 'wind', light: 'atelier', fx: () => ({ irid: 1, wind: 0.7, rear: 0.05 }), enter: 'wind' },
  'wind/how': { shot: 'front', light: 'travail', fx: () => ({ irid: 1, wind: 0.7, rear: 0.05 }) },
  'wind/colors': { shot: 'wind', light: 'atelier', irid: (k) => Math.min(3, Math.max(0, Math.floor((k - 0.2) / 0.16))), fx: () => ({ irid: 1, wind: 0.7, rear: 0.05 }) },
  'wind/law': { shot: 'door', light: 'atelier', fx: () => ({ irid: 1, wind: 0.7, rear: 0.05, front: 0.7 }) },
  'wind/steps': { shot: 'bonnet', light: 'travail', fx: (k) => ({ irid: ss(0.35, 0.75, k), wind: 0.7, rear: 0.05 }) },

  // ------------------------------------------------------------ the workshop, the way to it
  'shop/hero': { shot: 'room', light: 'atelier', fx: () => ({ head: 0.5, carbon: 10 }), enter: 'shop' },
  'shop/ceiling': { shot: 'ceiling', light: 'atelier', fx: () => ({ carbon: 10 }) },
  'shop/door': { shot: 'out', light: 'jour', fx: () => ({ carbon: 10 }) },
  'shop/work': { shot: 'rearHigh', light: 'travail', fx: () => ({ carbon: 10 }) },
};

/* Which scene behind which part. `ids`: the parts that have an address of their own; the others go
   by their kind (KINDS). `seq`: for the parts left, in order. */
export const KINDS = [
  ['premium-pitch', 'g/premium'],
  ['works-block', 'g/works'],
  ['faq', 'g/faq'],
  ['reviews', 'g/read'],
  ['brands', 'g/read'],
  ['guide-teaser', 'g/read'],
  ['insta', 'g/works'],
  ['offers-teaser', 'g/premium'],
  ['visit', 'g/visit'],
  ['related', 'g/related'],
  ['cta-band', 'g/final'],
];

export const PAGES = {
  '/': {
    car: 'coupe', paint: 'white', hero: null,
    ids: { prestations: 'home/live', process: 'home/process', law: 'home/law', atelier: 'g/visit' },
    seq: ['g/frontL', 'g/low'],
  },
  '/vitres-teintees/': {
    car: 'citadine', paint: 'stock', hero: 'tint/hero', console: 'tint',
    ids: { simulateur: 'tint/sim', 'grille-tarifs': 'tint/prices', 'notre-film-nano-ceramique': 'tint/film', 'vitres-concernees': 'tint/zones', teintes: 'tint/shades', 'loi-vitres-teintees': 'tint/law', 'avantages-film-solaire': 'tint/gain', 'pose-vitres-teintees': 'tint/steps', 'entretien-vitres-teintees': 'tint/care', 'atelier-touraine': 'tint/tours' },
    seq: ['g/gain', 'tint/law'],
  },
  '/feux-arriere-teintes/': {
    car: 'coupe', paint: 'white', hero: 'tail/hero', console: 'tail',
    ids: { tarifs: 'tail/prices', 'feux-teintes-principe': 'tail/how', 'feux-teintes-materiaux': 'tail/matter', 'feux-teintes-intensite': 'tail/shade', 'feux-teintes-pose': 'tail/steps', 'feux-teintes-entretien': 'tail/how', 'feux-teintes-tours': 'tint/tours' },
    seq: ['g/gain', 'tail/law'],
  },
  '/detailing-carrosserie/': {
    car: 'coupe', paint: 'black', hero: 'wash/hero', console: 'wash',
    ids: { forfaits: 'wash/packs', 'comparatif-forfaits': 'wash/compare', 'etapes-detailing': 'wash/steps', 'rayures-hologrammes': 'wash/scratch', 'entretien-apres-detailing': 'wash/care', 'detailing-pres-de-tours': 'wash/tours' },
    seq: ['g/gain'],
  },
  '/covering-dechromage/': {
    car: 'berline', paint: 'stock', hero: 'wrap/hero', console: 'wrap',
    cls: { 'cov-feature': 'wrap/feature', 'cov-offers': 'wrap/offers', 'cov-films': 'wrap/films' },
    ids: { 'zones-habillage': 'wrap/zones', 'finitions-effets': 'wrap/finish', 'choisir-teinte': 'wrap/choose', 'tenue-covering': 'wrap/care', 'couleur-carte-grise': 'g/read', 'covering-depuis-tours': 'tint/tours' },
    seq: ['g/gain', 'g/frontL'],
  },
  '/ciel-etoile/': {
    car: 'coupe', paint: 'white', hero: 'stars/hero', console: null,
    ids: { simulateur: 'stars/sim', fonctionnement: 'stars/how', reglages: 'stars/set', 'densite-etoiles': 'stars/count', 'vehicules-compatibles': 'stars/roof', 'pose-atelier': 'stars/steps', 'usage-entretien': 'stars/how', 'prix-devis': 'stars/price', 'atelier-pres-de-tours': 'stars/out' },
    seq: ['g/gain'],
  },
  '/renovation-phares/': {
    car: 'coupe', paint: 'white', hero: 'head/hero', console: 'head',
    ids: { tarifs: 'head/prices', 'phares-pourquoi': 'head/why', 'phares-consequences': 'head/cost', 'phares-etapes': 'head/steps', 'phares-limites': 'head/limits', 'phares-tours': 'tint/tours' },
    seq: ['g/gain', 'head/limits'],
  },
  '/traitement-ceramique/': {
    car: 'coupe', paint: 'black', hero: 'cera/hero',
    ids: { 'ceramique-principe': 'cera/how', 'ceramique-apports': 'cera/gain', 'ceramique-pose': 'cera/steps', 'forfait-signature-ceramique': 'cera/pack', 'ceramique-neuve-occasion': 'g/frontL', 'ceramique-autres-surfaces': 'cera/parts', 'ceramique-entretien': 'cera/how', 'ceramique-depuis-tours': 'wash/tours' },
    seq: ['g/gain'],
  },
  '/pare-brise-irise/': {
    car: 'coupe', paint: 'white', hero: 'wind/hero', console: 'wind',
    ids: { 'pare-brise-irise-principe': 'wind/how', 'pare-brise-irise-couleurs': 'wind/colors', 'pare-brise-irise-loi': 'wind/law', 'pare-brise-irise-prix': 'wind/hero', 'pare-brise-irise-pose': 'wind/steps', 'pare-brise-irise-depuis-tours': 'tint/tours' },
    seq: ['g/gain'],
  },
  '/atelier-vouvray/': { car: 'coupe', paint: 'white', hero: 'shop/hero', ids: {}, seq: ['shop/ceiling', 'shop/work', 'shop/door', 'g/front', 'g/frontL'] },
  '/realisations/': { car: 'coupe', paint: 'black', hero: 'g/works', ids: {}, seq: ['g/works'] },
  '/contact/': { car: 'coupe', paint: 'white', hero: 'g/low', ids: { 'rendez-vous': 'g/front', atelier: 'g/visit' }, seq: ['g/read'] },
  // every other page: calm light, the camera still travels
  default: { car: 'coupe', paint: 'white', hero: 'g/front', ids: {}, seq: ['g/read', 'g/frontL', 'g/law', 'g/low'] },
};

/* The jobs and the guides: the subject of the page stands in the workshop. For a job, the car of
   ours that looks the most like it, with the film of the chart nearest to the one laid. */
/** a car's own paint, close to the real one: colour, share of metal */
const real = (id, color, metalness = 0.4) => ({ id, color, metalness, roughness: 0.34, coat: 1, coatRough: 0.03 });
const JOBS = {
  'mclaren-720s-covering': ['wrap', 'coupe', '3m-2080-s12'],
  'bmw-m2-violet-covering': ['wrap', 'coupe', { ...real('violet-profond', '#3d1549', 0.35), roughness: 0.22, rims: { color: '#93683a', metalness: 0.85, roughness: 0.34 } }],
  'bmw-or-chrome-covering': ['wrap', 'berline', { id: 'or-chrome', color: '#d09a34', metalness: 1, roughness: 0.17, coat: 1, coatRough: 0.03 }],
  'audi-a6-allroad-covering': ['wrap', 'break', '3m-2080-m26'],
  'mercedes-classe-a-covering': ['wrap', 'citadine', 'stock'],
  'porsche-panamera-vitres-teintees': ['tint', 'berline', 'stock'],
  'porsche-cayenne-coupe-vitres-teintees': ['tint', 'suv', real('gris-fonce', '#34383d', 0.5)],
  'audi-a7-sportback-vitres-teintees': ['tint', 'berline', real('gris', '#62676c', 0.5)],
  'mercedes-c63-break-vitres-teintees': ['tint', 'break', real('blanc', '#e4e7ea', 0)],
  'mercedes-a45-vitres-teintees': ['tint', 'citadine', real('blanc', '#e9eaea', 0)],
  'bmw-m2-grise-vitres-teintees': ['wind', 'coupe', real('gris-mineral', '#5a5f66', 0.5)],
  'volvo-xc90-renovation-phares': ['head', 'coupe', 'white'],
  'bmw-serie-2-ciel-etoile': ['stars', 'coupe', 'white'],
  // white, violet and red stars, as on the photos of the job
  'audi-s1-ciel-etoile': ['stars', 'coupe', 'white', ['#ffffff', '#ffffff', '#8b5cff', '#ffffff', '#ff3b5c', '#fff1de', '#b04dff', '#ffffff', '#ff4fa3', '#6a63ff']],
  'bmw-m2-noire-detailing': ['cera', 'coupe', 'black'],
  'porsche-911-detailing': ['cera', 'coupe', real('orange-lave', '#e33a0e', 0.1)],
  'mazda-3-detailing': ['cera', 'citadine', real('blanc-quartz', '#d3d0ca', 0.35)],
  'porsche-cayenne-feux': ['tail', 'coupe', 'black'],
  'peugeot-206-feux': ['tail', 'coupe', 'white'],
};
const GUIDES = {
  'vitres-teintees-loi': ['tint', 'citadine', 'stock'],
  'choisir-teinte-vitres': ['tint', 'berline', 'stock'],
  'prix-vitres-teintees-tours': ['tint', 'suv', 'stock'],
  'entretien-vitres-teintees': ['tint', 'break', 'stock'],
  'film-nano-ceramique': ['tint', 'citadine', 'stock'],
  'feux-teintes-legal': ['tail', 'coupe', 'white'],
  'ciel-etoile-voiture': ['stars', 'coupe', 'white'],
  'phares-jaunis-renovation': ['head', 'coupe', 'white'],
  'covering-ou-peinture': ['wrap', 'berline', '3m-2080-m21'],
  'covering-voiture-prix': ['wrap', 'coupe', '3m-2080-gp272'],
  'toit-noir-covering': ['wrap', 'citadine', 'stock'],
  'detailing-voiture-etapes': ['wash', 'coupe', 'black'],
  'polissage-ceramique-cire': ['cera', 'coupe', 'black'],
  'proteger-voiture-hiver': ['cera', 'suv', 'stock'],
};
/* the scenes that follow the first one, by subject */
const AFTER = {
  tint: ['tint/film', 'tint/law', 'tint/care', 'tint/shades'],
  wrap: ['wrap/zones', 'wrap/choose', 'wrap/care', 'g/frontL'],
  tail: ['tail/matter', 'tail/prices', 'tail/how'],
  head: ['head/steps', 'head/limits', 'head/prices'],
  stars: ['stars/how', 'stars/set', 'stars/out'],
  wash: ['wash/steps', 'wash/packs', 'wash/care'],
  cera: ['cera/how', 'cera/parts', 'cera/gain'],
  wind: ['wind/how', 'wind/colors', 'wind/law'],
};
const about = ([kind, car, paint, sky]) => ({ car, paint, sky, hero: `${kind}/hero`, ids: {}, seq: AFTER[kind], own: true });

/** the still picture a page opens on: the scene's own, or one with the car and the finish of the page */
const shown = (P) => `${P.car} ${typeof P.paint === 'string' ? P.paint : P.paint.id}${P.sky ? '-couleurs' : ''}`;
export const stillOf = (P) => {
  const name = (P.hero || 'home/live').replace('/', '-');
  const usual = Object.values(PAGES).find((x) => x.hero === P.hero);
  return !P.own || !usual || shown(usual) === shown(P) ? name : `${P.hero.split('/')[0]}-${shown(P).replace('3m-2080-', '').replace(' ', '-')}`;
};

/** the page's description, by its address */
export const pageOf = (path) => {
  const p = path.replace(/[?#].*$/, '').replace(/index\.html$/, '');
  if (PAGES[p]) return PAGES[p];
  const [, part, slug] = /^\/(realisations|guides)\/([^/]+)\/$/.exec(p) || [];
  const job = part && (part === 'guides' ? GUIDES : JOBS)[slug];
  if (job) return { ...about(job), job: part === 'realisations' };
  // a town or a car model of the window film pages
  if (/^\/vitres-teintees-/.test(p)) return { ...PAGES['/vitres-teintees/'], seq: ['tint/film', 'tint/law', 'tint/care', 'tint/tours', 'tint/shades'] };
  return PAGES.default;
};

/** the side of the copy: opposite the car. `S`: nothing chosen yet */
export const shotName = (scene, S = {}) => (typeof scene.shot === 'function' ? scene.shot(S) : scene.shot);
