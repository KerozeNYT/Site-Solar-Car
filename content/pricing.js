/**
 * THE single source of truth for prices: simulators, price tables, SEO titles, FAQ answers and
 * guides all read them from here (see `priceText` at the bottom), so a price changes in one place.
 *
 * Net prices, as supplied by SOLAR CAR 37: a micro-entreprise under the VAT franchise (franchise en
 * base) charges no VAT, hence the mention `vatNote` instead of « TTC ». `validated: false` = a
 * figure waiting for the workshop's confirmation: it is kept here, ready, but never shown as a
 * price (the site shows « Sur devis » instead). `quote: true` = priced on quote: the simulator
 * sends the chosen configuration with the quote request. Prices are indicative: the quote confirms them after
 * looking at the vehicle (docs/V2-ROADMAP.md lists what is waiting for validation).
 */

/** Vehicle categories shared by every simulator. `model` = 3D model id in content/vehicles.js */
export const vehicleTypes = [
  { id: 'coupe', label: 'Coupé / cabriolet', examples: 'Alfa GT, 308 CC…', model: 'coupe' },
  { id: 'citadine', label: 'Citadine 3 ou 5 portes', examples: 'Audi A3, BMW Série 1, Mercedes Classe A…', model: 'citadine' },
  { id: 'berline', label: 'Berline 5 portes', examples: 'Peugeot 508, Skoda Superb, Audi A4…', model: 'berline' },
  { id: 'break', label: 'Break', examples: '', model: 'break' },
  { id: 'suv', label: 'Monospace, SUV & 4×4', examples: '', model: 'suv' },
  // (until 31 December 2026: « Ford Edge, Mercedes ML… », the workshop's first list; two SUVs, one line
  // under the SUV price: to confirm with the owner, docs/SCENES.md)
  { id: 'utilitaire', label: 'Utilitaire & mini-van', examples: 'Volkswagen Transporter, Renault Trafic…', model: 'utilitaire' },
];

/**
 * Vehicles of the window tint simulator in simple mode (photos, /vitres-teintees/): what the
 * visitor recognises, mapped to the price category above (`cat`). `quote`: priced on quote.
 * The pictures are public/img/vitres/<id>-34|side-*.webp (scripts/cars/render.mjs); `example` is
 * the car of the picture. `models`: three well-known cars of the category, shown on the booking
 * page and in the workshop's « Nouveau RDV » so that a client finds their car (17 November 2026).
 * A coupé with a large rear window (Audi A5, Mercedes Classe C Coupé…) is a « Berline » for the
 * workshop: only small coupés are shown under « Coupé ».
 */
export const tintVehicles = [
  { id: 'petite-citadine', label: 'Petite citadine', example: 'Fiat 500', cat: 'citadine', models: ['Fiat 500', 'Peugeot 208', 'Renault Clio'] },
  { id: 'citadine', label: 'Citadine', example: 'Audi A3 Sportback', cat: 'citadine', models: ['Audi A3', 'Mercedes Classe A', 'BMW Série 1'] },
  { id: 'berline', label: 'Berline', example: 'BMW Série 3', cat: 'berline', models: ['BMW Série 3', 'Peugeot 508', 'Audi A5 Coupé'] },
  { id: 'cabriolet', label: 'Cabriolet', example: 'Audi A4 Cabriolet', cat: 'coupe', models: ['Audi A4 Cabriolet', 'BMW Série 4 Cabriolet', 'Mini Cabrio'] },
  { id: 'coupe', label: 'Coupé', example: 'BMW Série 2 Coupé', cat: 'coupe', models: ['BMW Série 2 Coupé', 'Audi TT', 'Toyota GR86'] },
  { id: 'break', label: 'Break', example: 'Audi A6 Avant', cat: 'break', models: ['Audi A6 Avant', 'Peugeot 308 SW', 'BMW Série 3 Touring'] },
  { id: 'monospace', label: 'Monospace', example: 'Renault Espace', cat: 'suv', models: ['Renault Espace', 'Volkswagen Touran', 'Citroën Grand C4 SpaceTourer'] },
  { id: 'suv', label: 'SUV', example: 'BMW X5', cat: 'suv', models: ['BMW X5', 'Peugeot 3008', 'Volkswagen Tiguan'] },
  // its own packages (26 November 2026): the « berline » price with the rear window tinted up to
  // the factory tint line (about half of it), or the whole rear window (`wholeRear`: tint.wholeRearWindow)
  { id: 'tesla', label: 'Tesla Model 3', example: 'lunette jusqu’à la bande foncée', cat: 'berline', models: ['Tesla Model 3'], wholeRear: true },
  { id: 'utilitaire', label: 'Utilitaire', example: 'Volkswagen Transporter', cat: 'utilitaire', models: ['Volkswagen Transporter', 'Renault Trafic', 'Mercedes Vito'] },
];

/** cars whose window tint is a package of its own, priced on quote (never booked online): named
 *  under the categories of the booking page and of the workshop's « Nouveau RDV » */
export const tintOnQuote = ['Peugeot RCZ', 'toits vitrés'];

export const tint = {
  validated: true,
  currency: 'EUR',
  // net prices (no VAT: see vatNote)
  // "3/4 arrière" package: rear side windows + rear windscreen
  rearPackage: { coupe: 210, citadine: 220, berline: 270, break: 280, suv: 300, utilitaire: 320 },
  // front side windows on their own (no rear package)
  frontOnly: 100,
  // front side windows added to the rear package (full car)
  frontWithRear: 50,
  // the two front side windows and the two small rear quarter windows (custodes), any vehicle
  frontQuarters: 150,
  // Tesla Model 3 (its large rear window runs up into the glass roof): the « berline » packages
  // tint the rear window up to the factory tint line, about half of it (270 € the rear, 320 €
  // complete); the whole rear window adds this (370 € the rear, 420 € complete). As supplied by
  // SOLAR CAR 37 on 26 November 2026.
  wholeRearWindow: 100,
  shades: [5, 15, 25, 35, 50, 70], // % of visible light transmitted
  // windshield film, priced on its own line. Road status comes from content/regulation.js
  // (the 70 % threshold applies to glass + film, so no film is "compliant" by its own %).
  // `vlt` = the film's own transmission: confirm it with the reference actually fitted (the
  // iridescent value is a typical one). Darker film: visual preview only (price assumed the
  // same as the clear film). Iridescent (chameleon) film: colour chosen below; `colors` = the
  // two tones the 3D preview slides between with the viewing angle, `film` = thin-film thickness (nm).
  windshield: {
    films: [
      { id: 'athermique', label: 'Athermique 70 %', vlt: 70, price: 290 },
      { id: 'teinte50', label: 'Teinté 50 %', vlt: 50, price: 290 },
      { id: 'irise', label: 'Irisé', vlt: 76, price: 350, iridescent: true },
    ],
    colors: [
      { id: 'bleu-violet', label: 'Bleu-violet', swatch: 'linear-gradient(135deg,#3d6cff,#9b46ff)', colors: ['#3d6cff', '#b04dff'], film: [380, 460] },
      // a plain blue, same film and same price (asked by the workshop, 9 December 2026)
      { id: 'bleu', label: 'Bleu', swatch: 'linear-gradient(135deg,#5aa2ff,#1d4fd8)', colors: ['#3b82ff', '#1d4fd8'], film: [430, 500] },
      { id: 'jaune-dore', label: 'Jaune doré', swatch: 'linear-gradient(135deg,#f7da78,#c4860f)', colors: ['#f2c94c', '#c77a12'], film: [180, 250] },
      { id: 'rouge', label: 'Rouge', swatch: 'linear-gradient(135deg,#ff6a4d,#b0124f)', colors: ['#ff5a3c', '#c0145a'], film: [290, 350] },
    ],
  },
};

// Tinted lights: price per pair (front pair or rear pair). Two materials, presented separately:
// smoked vinyl (covering), 120 € the pair (confirmed by SOLAR CAR 37 for online booking, 13
// November 2026), and tinted PPF (polyurethane), 190 € in the V2 brief, still to confirm.
export const lights = {
  validated: true,
  currency: 'EUR',
  shades: [
    { id: 50, label: 'Fumé 50 %', smoke: 0.5 },
    { id: 80, label: 'Fumé 80 %', smoke: 0.82 },
  ],
  materials: [
    {
      id: 'covering',
      label: 'Covering (vinyle fumé)',
      text: 'Film vinyle teinté, fin et souple, découpé à la forme de l’optique.',
      perPair: { min: 120, max: 120 },
      validated: true,
    },
    {
      id: 'ppf',
      label: 'PPF teinté',
      text: 'Film de protection en polyuréthane (TPU), plus épais que le vinyle et conçu pour protéger la surface des petits impacts. Propriétés exactes selon la référence posée, précisées sur le devis.',
      perPair: { min: 190, max: 190 },
      validated: false,
    },
  ],
  // kept for the price texts: the covering range
  get perPair() {
    return this.materials[0].perPair;
  },
};

export const headlights = {
  validated: true,
  currency: 'EUR',
  // price for both headlights (the pair)
  renovation: 79,
  options: [{ id: 'ceramic', label: 'Traitement céramique', price: 30 }],
};

// The clear PPF laid on headlights after their renovation: its certificate of warranty, the film
// guaranteed 10 years from the day of fitting (asked by SOLAR CAR 37, 11 December 2026). The words
// below are those of the PDF given to the client (booking/rdv-docs.js headlightsCertificatePdf).
export const headlightFilm = {
  label: 'Film de protection PPF transparent',
  text: 'Film de protection en polyuréthane (TPU), transparent et épais : il protège l’optique des UV, des gravillons et des rayures, et l’empêche de jaunir à nouveau.',
  years: 10,
  // what a renovation is, before the film
  renovation: 'Rénovation de l’optique avant la pose : ponçage progressif, polissage, dégraissage. L’optique retrouve sa transparence, le film la garde.',
  warranty: {
    film: ['jaunissement du film', 'craquelures', 'bulles ou cloques', 'décollement ou délaminage', 'perte de transparence (film qui blanchit ou se voile)'],
    excluded: [
      'impacts, coupures ou arrachements (choc, gravillon qui perce le film, accident, vandalisme)',
      'nettoyage avec un solvant, un produit abrasif ou un polish, ou au nettoyeur haute pression à moins de 30 cm des bords du film',
      'humidité ou buée à l’intérieur du phare, réflecteur abîmé, optique fendue',
      'démontage ou remplacement du phare, intervention d’un tiers sur le film',
    ],
    terms: 'Le film est garanti 10 ans à compter de la date de pose, pour le véhicule désigné sur ce certificat. En cas de défaut couvert, le film est remplacé gratuitement à l’atelier, sur présentation de ce certificat. Cette garantie s’ajoute aux garanties légales.',
  },
  care: [
    'Pas de lavage ni de nettoyeur haute pression sur les phares pendant 7 jours, le temps que le film sèche.',
    'Un léger voile ou de petites bulles d’eau peuvent rester quelques jours : c’est normal, ils disparaissent en séchant.',
    'Ensuite : eau savonneuse et chiffon microfibre ; haute pression toujours à plus de 30 cm des bords du film ; jamais de solvant, de produit abrasif ni de polish sur le film.',
  ],
};

// Starlight headliner: the exact price is set by a quote (the configurator sends the chosen
// setup), inside a range given by SOLAR CAR 37 on 8 December 2026: 990 to 1 490 € depending on
// the vehicle and the setup; utility vehicles on quote only (`quoteOnly`: ids of vehicleTypes).
export const starlight = {
  quote: true,
  range: { min: 990, max: 1490, validated: true },
  quoteOnly: ['utilitaire'],
  starSteps: [150, 300, 450, 600, 800, 1000, 1200],
};

// Detailing: four packages, each with its starting price (`from`, « à partir de »), given by
// SOLAR CAR 37 on 30 December 2026. The exact amount depends on the paint and on the size of the
// car: the quote sets it, after looking at the car.
export const detailing = {
  quote: true,
  steps: [
    { id: 'wash', label: 'Prélavage à la mousse active', text: 'La mousse active recouvre la carrosserie, puis coule le long des panneaux jusqu’au sol en emportant la saleté, sans frotter.' },
    { id: 'decon', label: 'Décontamination chimique', text: 'Le décontaminant ferreux vire au violet au contact des particules métalliques incrustées et ruisselle sur la carrosserie ; la barre d’argile retire le reste.' },
    { id: 'rinse', label: 'Rinçage à l’eau claire', text: 'Rinçage haute pression à l’eau claire, du toit vers le bas : mousse, décontaminant et saleté partent au sol, la carrosserie est nette.' },
    { id: 'polish', label: 'Polissage / correction de peinture', text: 'La polisseuse efface micro-rayures et hologrammes, panneau par panneau : la peinture retrouve profondeur et reflets.' },
    { id: 'ceramic', label: 'Protection céramique', text: 'Le revêtement céramique scelle le vernis : brillance profonde, effet miroir, surface protégée et facile à entretenir.' },
    { id: 'finish', label: 'Finitions : jantes & brillant pneus', text: 'Jantes lustrées, brillant pneus, joints, vitrages et optiques : la touche finale qui fait la différence à la livraison.' },
  ],
  packages: [
    { id: 'essentiel', label: 'Essentiel', from: 190, steps: ['wash', 'decon', 'rinse', 'finish'], text: 'Remise en beauté complète, sans polissage.' },
    { id: 'eclat', label: 'Éclat', from: 390, steps: ['wash', 'decon', 'rinse', 'polish', 'finish'], text: 'Polissage en une étape : brillance et micro-rayures atténuées.' },
    { id: 'correction', label: 'Correction', from: 590, steps: ['wash', 'decon', 'rinse', 'polish', 'finish'], text: 'Polissage en plusieurs étapes, pour un vernis marqué par les lavages.' },
    { id: 'signature', label: 'Signature céramique', from: 790, steps: ['wash', 'decon', 'rinse', 'polish', 'ceramic', 'finish'], text: 'Correction approfondie de la peinture et protection céramique.' },
  ],
};

// Covering and chrome delete: starting prices given by SOLAR CAR 37 on 30 December 2026 (« à partir
// de »). A partial wrap has no public price: it depends on the parts (quote).
export const covering = {
  quote: true,
  full: { label: 'Covering complet', from: 2800 },
  partial: { label: 'Covering partiel', from: null },
  dechromage: { label: 'Déchromage', from: 120 },
};

// The quote (SOLAR CAR 37, 30 December 2026): free, answered within 48 working hours.
export const quoteTerms = {
  free: true,
  /** « réponse sous 48 h ouvrées », « nous répondons sous 48 h ouvrées » */
  reply: 'sous 48 h ouvrées',
};

/** no VAT is charged (franchise en base, micro-entreprise): the mention required on quotes, invoices
 *  and receipts, also shown in the footer, the price notes and the booking terms */
export const vatNote = 'TVA non applicable, art. 293 B du CGI';

export const formatPrice = (n) =>
  new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n);

/** "1 090" (French grouping, plain spaces so titles and meta descriptions stay simple) */
const num = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const range = (r) => (r.min === r.max ? `${num(r.min)} €` : `${num(r.min)} à ${num(r.max)} €`);

/** Price phrases for copy (titles, descriptions, FAQ, guides), built from the figures above. */
export const priceText = {
  tintFrom: `${num(Math.min(...Object.values(tint.rearPackage)))} €`,
  tintFrontOnly: `${num(tint.frontOnly)} €`,
  tintFrontWithRear: `+${num(tint.frontWithRear)} €`,
  windshield: (id) => `${num(tint.windshield.films.find((f) => f.id === id).price)} €`,
  lightsPair: range(lights.perPair),
  headlights: `${num(headlights.renovation)} €`,
  headlightsCeramic: `+${num(headlights.options.find((o) => o.id === 'ceramic').price)} €`,
  // shown only once validated: otherwise null and the copy says « sur devis »
  starlight: starlight.range.validated ? range(starlight.range) : null,
  // starting prices, said « à partir de … » or « dès … »: the exact price is set by a quote
  detailingFrom: (id = 'essentiel') => `${num(detailing.packages.find((p) => p.id === id).from)} €`,
  coveringFrom: `${num(covering.full.from)} €`,
  dechromageFrom: `${num(covering.dechromage.from)} €`,
};

/**
 * The window film the workshop fits and its guarantees, for the tint certificate given at the end of
 * the job (booking/rdv-docs.js, « Certificat de pose »), as told by SOLAR CAR 37 on 21 November 2026:
 * nano-ceramic film, Beluga range, lifetime guarantee on the film and on the fitting.
 */
export const tintFilm = {
  name: 'Film solaire nanocéramique',
  range: 'gamme Beluga',
  // the film fitted (the tint certificate, booking/rdv-docs.js): its maker, its range
  brand: 'Solarscreen',
  product: 'BELUGA',
  family: 'Nano Ceramic Premium',
  // in the words of the trade, for the certificate
  tech: [
    'Film polyester multicouche à particules nanocéramiques, sans métal : aucune gêne pour le téléphone, le GPS, le télépéage ou la radio.',
    'Rejet infrarouge (IRR) de 85 % quelle que soit la teinte : la chaleur du soleil reste dehors, et jusqu’à 67 % de l’énergie solaire totale rejetée (TSER).',
    'Rayons UV bloqués à plus de 99 % : la peau, les sièges et le tableau de bord sont protégés.',
    'Aspect neutre, faible réflexion, teinte stable dans le temps ; posé à la forme exacte de chaque vitre.',
  ],
  // the shades: the maker's reference and performance (Solarscreen Beluga datasheets, as given by
  // its distributors, November 2026): vlt the visible light let through, tser the total solar
  // energy rejected, uv the UV blocked, ir the infrared rejected (%)
  specs: {
    70: { ref: '230 C', vlt: 70, tser: 43, uv: '99', ir: 85 },
    50: { ref: '250 C', vlt: 54, tser: 50, uv: '> 99', ir: 85 },
    35: { ref: '265 C', vlt: 40, tser: 54, uv: '> 99', ir: 85 },
    25: { ref: '275 C', vlt: 24, tser: 60, uv: '> 99', ir: 85 },
    15: { ref: '285 C', vlt: 16, tser: 63, uv: '> 99', ir: 85 },
    5: { ref: '295 C', vlt: 5, tser: 67, uv: '99', ir: 85 },
  },
  specsNote: 'Valeurs indicatives de la fiche technique du fabricant, pour le film seul : sur le véhicule, elles varient avec le vitrage d’origine (verre teinté d’usine, épaisseur).',
  features: [
    'Particules nanocéramiques : une part importante du rayonnement infrarouge (la chaleur du soleil) est filtrée, sans assombrir davantage le vitrage.',
    'Sans métal : aucune gêne pour le téléphone, le GPS, le télépéage ou la radio.',
    'Filtre les UV : l’habitacle, les sièges et le tableau de bord sont protégés du soleil.',
    'Aspect neutre et teinte stable dans le temps, posé à la forme exacte de chaque vitre.',
  ],
  warranty: {
    film: ['décollement ou perte d’adhérence', 'bulles ou cloques', 'délaminage', 'craquelures', 'décoloration ou virage de la teinte (violet)'],
    fitting: ['bulle ou décollement en bordure apparus après la pose', 'défaut de découpe', 'poussière ou impureté gênante sous le film'],
    excluded: [
      'rayures, coupures ou arrachements dus à l’usage (objets, bagues, ceinture, animaux, chargement)',
      'nettoyage avec un produit abrasif ou ammoniaqué, un grattoir ou une éponge abrasive',
      'bris, remplacement ou réparation de la vitre',
      'accident, vandalisme, intervention d’un tiers sur le film ou la vitre',
      'usure des joints et des mécanismes de lève-vitre',
    ],
    terms: 'Garantie à vie sur le film et sur la pose, pour toute la durée de détention du véhicule désigné par le client titulaire de ce certificat. En cas de défaut couvert, la vitre concernée est reprise ou le film remplacé gratuitement à l’atelier, sur présentation de ce certificat. Ces garanties s’ajoutent aux garanties légales.',
  },
  care: [
    'Ne descendez pas les vitres pendant 3 à 4 jours, le temps que le film sèche.',
    'Un léger voile ou de petites gouttelettes peuvent apparaître quelques jours : c’est normal, ils disparaissent seuls.',
    'Attendez 7 jours avant le premier nettoyage, puis utilisez un chiffon microfibre doux et un produit sans ammoniaque.',
    'Jamais de grattoir ni d’éponge abrasive sur les vitres teintées.',
  ],
};
