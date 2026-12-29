/**
 * /tarifs/ (29 December 2026): every price of the workshop on one page, for a visitor who wants a
 * figure before anything else, and for the search and AI engines asked « combien ça coûte ? ».
 * Read by tarifsPage() in src/templates/pages.js and by the llms.txt of scripts/render.mjs.
 *
 * Nothing is typed by hand: the prices come from content/pricing.js, the times, the deposit and
 * the totals of the examples from content/booking.js (`quote()`, the calculator of the online
 * booking). What is not validated is not shown (the detailing range, the tinted PPF): the page then
 * says « sur devis ».
 *
 * The page is a list of prices, not a page about window tinting in Tours: its title and headings
 * leave « vitres teintées Tours » to /vitres-teintees/ and to its guide on prices.
 */
import { tint, lights, headlights, starlight, tintVehicles } from './pricing.js';
import { bookingRules as R, lightsBooking, atelierExtras, quote } from './booking.js';
import { glazing as G } from './regulation.js';
import { premium, giftCard } from './offers.js';
import zones from './zones-data.js';

const NB = '\u00a0';
/** « 1 490 € », « 19,99 € », « 57,60 € », never cut at the end of a line */
export const eur = (n) =>
  `${(Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ',')).replace(/(\d)(?=(\d{3})+(?:,|$))/g, `$1${NB}`)}${NB}€`;
/** « 210 à 320 € » */
const span = (a, b) => (a === b ? eur(a) : `${eur(a).replace(`${NB}€`, '')} à ${eur(b)}`);
const hours = (m) => (m % 60 ? `${Math.floor(m / 60)}${NB}h${NB}${String(m % 60).padStart(2, '0')}` : `${m / 60}${NB}h`);
const list = (l, w = 'et') => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} ${w} ${l.at(-1)}`);

const rear = Object.values(tint.rearPackage);
const min = Math.min(...rear);
const max = Math.max(...rear);
const both = tint.frontWithRear;
const film = (id) => tint.windshield.films.find((f) => f.id === id);
const colors = tint.windshield.colors.map((c) => c.label.toLowerCase());
const pair = lights.perPair.max;
const vinyl = lights.materials.find((m) => m.id === lightsBooking.material.id);
const ceramic = headlights.options.find((o) => o.id === 'ceramic');
const extra = (id) => atelierExtras.find((x) => x.id === id).minutes;
const slot = hours(R.jobMinutes);
const deposit = `${Math.round(R.depositRate * 100)}${NB}%`;
const tours = zones.Tours;

/** a line of the window tint table: the category's price, three well-known cars of the simulator */
const carRow = (cat, name, models) => {
  const known = tintVehicles.filter((v) => v.cat === cat).flatMap((v) => v.models);
  const wrong = models.find((m) => !known.includes(m));
  if (wrong) throw new Error(`content/tarifs.js: ${wrong} is not a « ${cat} » of content/pricing.js`);
  return { name, small: models.join(', '), prices: [tint.rearPackage[cat], tint.rearPackage[cat] + both] };
};

/** the whole page in one paragraph: it stands on its own (who, where, how much) */
const answer = `À l’atelier SOLAR CAR 37 de Vouvray, à ${tours.minutes} minutes de Tours, les vitres arrière teintées coûtent de ${span(min, max)} selon la voiture, une paire de feux fumés ${eur(pair)}, la rénovation des deux phares ${eur(headlights.renovation)}, un film de pare-brise ${eur(film('athermique').price)} ou ${eur(film('irise').price)}, et un ciel étoilé de ${span(starlight.range.min, starlight.range.max)}. La pose est toujours comprise. Le detailing, la céramique, le covering et le déchromage se chiffrent sur devis.`;

/** the examples: three real orders, computed by the calculator of the online booking */
const order = (label, config, what) => {
  const q = quote(config);
  if (q.error) throw new Error(`content/tarifs.js: ${label}: ${q.error}`);
  return { label, what, total: q.total, time: hours(q.minutes), deposit: q.deposit, lines: q.items.map((i) => i.price) };
};
const examples = [
  order('Renault Clio', { tint: { vehicle: 'petite-citadine', formula: 'rear' } }, 'Les vitres arrière teintées'),
  order('BMW Série 3', { tint: { vehicle: 'berline', formula: 'full' }, lights: { pairs: 'rear' } }, 'Les vitres arrière et avant, les feux arrière fumés'),
  order('Peugeot 3008', { tint: { vehicle: 'suv', formula: 'rear', windshield: 'irise', color: 'bleu-violet' } }, 'Les vitres arrière teintées, le pare-brise irisé'),
];

export const tarifs = {
  path: '/tarifs/',
  seo: {
    title: 'Tarifs SOLAR CAR 37 : vitres, feux, phares, ciel étoilé',
    description: `Les prix de l’atelier de Vouvray, pose comprise : vitres teintées dès ${eur(min)}, feux fumés ${eur(pair)} la paire, phares ${eur(headlights.renovation)}, pare-brise ${eur(film('athermique').price)}, ciel étoilé dès ${eur(starlight.range.min)}.`,
  },
  h1: 'Tous nos tarifs, *pose comprise*',
  lead: `Le prix ne dépend ni de la teinte choisie, ni de la distance. Il est confirmé une fois la voiture vue, avant de commencer.`,
  // the board of the first screen: [name, price, time, anchor]
  board: [
    { name: 'Vitres arrière teintées', price: span(min, max), time: `selon la voiture · ${slot}`, to: 'vitres' },
    { name: 'Vitres arrière et avant', price: span(min + both, max + both), time: `selon la voiture · ${slot}`, to: 'vitres' },
    { name: 'Vitres avant seules', price: eur(tint.frontOnly), time: `toutes les voitures · ${slot}`, to: 'vitres' },
    { name: 'Film de pare-brise clair', price: eur(film('athermique').price), time: `contre la chaleur · ${slot}`, to: 'pare-brise' },
    { name: 'Pare-brise irisé', price: eur(film('irise').price), time: `effet caméléon · ${slot}`, to: 'pare-brise' },
    { name: 'Feux teintés, la paire', price: eur(pair), time: `avant ou arrière · environ ${hours(lightsBooking.minutesPerPair)}`, to: 'feux' },
    { name: 'Rénovation des deux phares', price: eur(headlights.renovation), time: `environ ${hours(extra('phares'))}`, to: 'phares' },
    { name: 'Ciel étoilé', price: span(starlight.range.min, starlight.range.max), time: 'selon la voiture et les effets', to: 'ciel-etoile' },
    { name: 'Detailing, céramique, covering, déchromage', price: 'Sur devis', time: 'selon la voiture et le travail', to: 'sur-devis' },
  ],
  toc: [
    ['Vitres', 'vitres'],
    ['Pare-brise', 'pare-brise'],
    ['Feux', 'feux'],
    ['Phares', 'phares'],
    ['Ciel étoilé', 'ciel-etoile'],
    ['Sur devis', 'sur-devis'],
    ['Acompte', 'reserver'],
  ],
  blocks: [
    {
      id: 'vitres',
      service: 'vitres-teintees',
      title: 'Vitres *teintées*',
      text: `La taille de la voiture et les vitres traitées font le prix. Les six teintes, de ${Math.min(...tint.shades)}${NB}% à ${Math.max(...tint.shades)}${NB}%, sont au même tarif.`,
      caption: 'Vitres teintées : film nano-céramique et pose compris',
      head: ['Votre voiture', 'Vitres arrière', 'Arrière + avant'],
      rows: [
        carRow('coupe', 'Petit coupé, cabriolet', ['Audi TT', 'Mini Cabrio', 'BMW Série 2 Coupé']),
        carRow('citadine', 'Citadine', ['Renault Clio', 'Peugeot 208', 'Audi A3']),
        carRow('berline', 'Berline, grand coupé', ['BMW Série 3', 'Peugeot 508', 'Audi A5 Coupé']),
        carRow('break', 'Break', ['Peugeot 308 SW', 'Audi A6 Avant', 'BMW Série 3 Touring']),
        carRow('suv', 'SUV, monospace', ['Peugeot 3008', 'Volkswagen Tiguan', 'Renault Espace']),
        carRow('utilitaire', 'Utilitaire', ['Renault Trafic', 'Volkswagen Transporter', 'Mercedes Vito']),
        { name: '[Tesla Model 3](/vitres-teintees-tesla-model-3/)', small: 'lunette jusqu’à la teinte d’origine', prices: [tint.rearPackage.berline, tint.rearPackage.berline + both] },
        { name: 'Tesla Model 3, lunette entière', small: 'la voiture reste la journée', prices: [tint.rearPackage.berline + tint.wholeRearWindow, tint.rearPackage.berline + both + tint.wholeRearWindow] },
      ],
      more: [
        ['Les deux vitres avant seules', eur(tint.frontOnly)],
        ['Les deux vitres avant et les deux custodes', eur(tint.frontQuarters)],
        ['Une seule vitre, un toit vitré, une Peugeot RCZ', 'Sur devis'],
      ],
      note: `Compris : la préparation des vitres, la découpe sur mesure, la pose, le certificat et la garantie à vie. À l’avant, la loi demande au moins ${G.frontMin}${NB}% de lumière, verre et film ensemble.`,
      main: { label: 'Prendre RDV', href: '/reservation/?prestation=vitres', online: true },
      page: { label: 'Voir le prix sur votre voiture', href: '/vitres-teintees/#simulateur' },
    },
    {
      id: 'pare-brise',
      job: 'pare-brise-irise',
      title: 'Film de *pare-brise*',
      text: `Il se pose seul ou avec vos vitres teintées, dans le même créneau de ${slot}.`,
      caption: 'Film de pare-brise, pose comprise',
      head: ['Le film', 'Prix'],
      rows: [
        { name: 'Film clair, athermique', small: 'contre la chaleur', prices: [film('athermique').price] },
        { name: 'Film irisé, effet caméléon', small: list(colors, 'ou'), prices: [film('irise').price] },
      ],
      note: `La loi demande au moins ${G.frontMin}${NB}% de lumière au pare-brise, verre et film ensemble : cela se vérifie par une mesure, film posé.`,
      page: { label: 'Le pare-brise irisé en détail', href: '/pare-brise-irise/' },
    },
    {
      id: 'feux',
      service: 'feux-arriere-teintes',
      title: 'Feux *teintés*',
      text: `Un film fumé, découpé à la forme de vos feux. Deux intensités au même prix : ${list(lights.shades.map((s) => s.label.toLowerCase()), 'ou')}.`,
      caption: 'Feux teintés au vinyle fumé, pose comprise',
      head: ['Les feux', 'Prix'],
      rows: [
        ...lightsBooking.pairs.map((p) => ({ name: p.count > 1 ? 'Les quatre feux' : p.label, small: p.count > 1 ? 'avant et arrière' : 'la paire', prices: [vinyl.perPair.max * p.count] })),
        ...lights.materials.filter((m) => m !== vinyl).map((m) => ({ name: m.label, small: 'plus épais, contre les petits impacts', prices: [m.validated ? m.perPair.max : null] })),
      ],
      note: 'Un feu est un équipement homologué : un film peut être relevé au contrôle technique ou sur la route. Nous vous l’expliquons avant la pose.',
      main: { label: 'Prendre RDV', href: '/reservation/?prestation=feux', online: true },
      page: { label: 'Les feux teintés en détail', href: '/feux-arriere-teintes/' },
    },
    {
      id: 'phares',
      service: 'renovation-phares',
      title: 'Phares *jaunis*',
      text: 'Les deux optiques sont poncées, polies, puis protégées des UV, sans être démontées.',
      caption: 'Rénovation des deux phares',
      head: ['Le travail', 'Prix'],
      rows: [
        { name: 'Rénovation des deux phares', small: `environ ${hours(extra('phares'))}`, prices: [headlights.renovation] },
        { name: 'Avec un traitement céramique', small: `environ ${hours(extra('phares-ceramique'))}`, prices: [headlights.renovation + ceramic.price] },
      ],
      note: 'La buée à l’intérieur, un réflecteur abîmé ou une optique fendue ne se rattrapent pas ainsi : nous vous le disons avant d’intervenir.',
      main: { label: 'Demander un devis', href: '/contact/?prestation=renovation-phares' },
      page: { label: 'La rénovation de phares en détail', href: '/renovation-phares/' },
    },
    {
      id: 'ciel-etoile',
      service: 'ciel-etoile',
      title: 'Ciel *étoilé*',
      text: 'Le montant exact dépend de la voiture, du nombre d’étoiles et des effets : il est fixé par un devis.',
      caption: 'Ciel étoilé en fibre optique, posé',
      head: ['Votre voiture', 'Prix'],
      rows: [
        { name: 'Du coupé au SUV', small: `de ${starlight.starSteps[0]} à ${eur(starlight.starSteps.at(-1)).replace(`${NB}€`, '')} étoiles dans le configurateur`, prices: [[starlight.range.min, starlight.range.max]] },
        { name: 'Utilitaire', small: '', prices: [null] },
      ],
      main: { label: 'Composer mon ciel en 3D', href: '/ciel-etoile/#simulateur' },
      page: { label: 'Le ciel étoilé en détail', href: '/ciel-etoile/' },
    },
  ],
  onQuote: {
    title: 'Ce qui se chiffre *sur devis*',
    text: 'Ici, un prix unique serait trompeur : le travail change d’une voiture à l’autre. Envoyez le modèle, l’année et quelques photos : nous préparons votre devis à partir de là.',
    items: [
      { name: 'Detailing carrosserie', href: '/detailing-carrosserie/', why: 'L’état de la peinture, la taille de la voiture et le forfait : Essentiel, Éclat, Correction ou Signature.', quote: 'detailing-carrosserie' },
      { name: 'Traitement céramique', href: '/traitement-ceramique/', why: 'La correction à faire avant la pose, puis la taille de la voiture.', quote: 'detailing-carrosserie&forfait=signature' },
      { name: 'Covering', href: '/covering-dechromage/', why: 'Les surfaces à couvrir, les démontages et le film choisi.', quote: 'covering-dechromage' },
      { name: 'Déchromage', href: '/dechromage/', why: 'Le nombre de pièces chromées, leur forme et les démontages.', quote: 'dechromage' },
    ],
  },
  examples: {
    title: 'Trois exemples *au complet*',
    text: 'Les prix s’additionnent, sans frais en plus. Tout se fait dans le même rendez-vous.',
    items: examples,
  },
  rules: {
    title: 'Réserver *et régler*',
    items: [
      ['L’acompte', `${deposit} du total pour bloquer le créneau en ligne, ou la totalité si vous préférez. Le reste se règle à l’atelier.`],
      ['Un empêchement', `Prévenez-nous au moins ${R.moveHours}${NB}h avant : nous choisissons une autre date et l’acompte est conservé. [Les conditions](/conditions-reservation/).`],
      ['La TVA', 'Aucune TVA à ajouter (article 293 B du CGI) : le prix affiché est celui que vous payez.'],
      ['Premium', `−${premium.percent}${NB}% sur toutes les prestations pendant un an, pour ${eur(premium.price)}. [La carte Premium](/premium/).`],
      ['Offrir', `La [carte cadeau](/carte-cadeau/), de ${span(giftCard.min, giftCard.max)}, vaut pour toutes les prestations pendant ${giftCard.months} mois.`],
    ],
  },
  faq: [
    {
      q: 'Combien coûtent les prestations de SOLAR CAR 37 ?',
      a: answer,
    },
    {
      q: 'Les prix affichés sont-ils définitifs ?',
      a: 'Ce sont les prix de l’atelier, pose comprise. Le devis les confirme une fois la voiture vue : la forme des vitres ou un ancien film à retirer peuvent les changer. Dans ce cas, nous vous le disons avant de commencer.',
    },
    {
      q: 'Combien coûtent des vitres teintées avec des feux fumés ?',
      a: `Les deux prix s’additionnent. Pour une berline, les vitres arrière et avant sont à ${eur(tint.rearPackage.berline + both)} et les feux arrière fumés à ${eur(pair)}, soit ${eur(examples[1].total)} pour un seul rendez-vous de ${examples[1].time}.`,
    },
    {
      q: 'Pourquoi n’y a-t-il pas de prix pour le detailing et le covering ?',
      a: 'Parce que le travail change d’une voiture à l’autre. Un polissage dépend de l’état de la peinture, un covering des surfaces, des démontages et du film. Décrivez votre voiture dans le formulaire de devis et ajoutez quelques photos : nous revenons vers vous avec un chiffrage.',
    },
    {
      q: 'Le prix change-t-il si je viens de Tours, d’Amboise ou de Blois ?',
      a: `Non : le tarif est le même pour tous, sans supplément de distance. L’atelier est à Vouvray, à ${String(tours.roadKm).replace('.', ',')} km du centre de Tours.`,
    },
  ],
};

/** the prices as plain lines, for llms.txt: « - Vitres arrière teintées, SUV, monospace : 300 € » */
export const tarifLines = [
  ...tarifs.blocks.flatMap((b) => {
    const name = b.title.replace(/\*/g, '');
    const bare = (t) => t.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');
    const figure = (p) => (p == null ? 'sur devis' : Array.isArray(p) ? span(...p) : eur(p));
    return [
      ...b.rows.map((r) => `${name}, ${bare(r.name)}${r.small ? ` (${r.small})` : ''} : ${r.prices.map((p, i) => (r.prices.length > 1 ? `${b.head[i + 1].toLowerCase()} ${figure(p)}` : figure(p))).join(', ')}`),
      ...(b.more || []).map(([n, p]) => `${name}, ${n.replace(/^./, (c) => c.toLowerCase())} : ${p.replace(/^S/, 's')}`),
    ];
  }),
  `${tarifs.onQuote.items.map((x) => x.name).join(', ')} : sur devis`,
];
