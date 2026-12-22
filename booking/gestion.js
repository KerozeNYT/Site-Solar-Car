/**
 * « Ma société » (22 December 2026, docs/ATELIER.md): the sums of the workshop's management, without
 * the database nor the pages (booking/gestion-store.js, booking/gestion-page.js): the social
 * contributions of a micro-entrepreneur and their dates, the thresholds of the VAT and of the micro
 * regime, the year to come, the categories of an expense, what each service brings in an hour.
 *
 * The rates are settings (page « URSSAF »): those below are the starting values, read on 22 December
 * 2026 on the State's sites, for services of a craftsman (prestations de services artisanales, BIC):
 *   - contributions 21,2 %, formation professionnelle 0,3 %, versement libératoire 1,7 %
 *     (economie.gouv.fr, « Micro-entreprises, quel est le montant de vos cotisations sociales ? »)
 *   - chambre de métiers 0,48 %, not due under 5 000 € of turnover (autoentrepreneur.urssaf.fr)
 *   - VAT franchise, services: 37 500 € (base), 41 250 € (« majoré ») — CGI art. 293 B, impots.gouv.fr
 *   - micro regime, services: 83 600 € from 2026 to 2028 (impots.gouv.fr)
 *   - declared turnover = the money received; a month is due on the last day of the next month, a
 *     quarter on 30 April, 31 July, 31 October, 31 January (autoentrepreneur.urssaf.fr)
 */
import { addDays } from './schedule.js';

export const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const pad = (n) => String(n).padStart(2, '0');

/** the day « Ma société » began: what was due before is not known here, so never « late » */
export const START = '2026-12-22';
/** the months in short, for the calendar's squares and the axis of a chart */
export const SHORT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
export const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

/** the thresholds (services) of a year; a year not listed: the last one known */
const LIMITS = {
  2026: { vat: 37500, vatMax: 41250, micro: 83600 },
  2027: { vat: 37500, vatMax: 41250, micro: 83600 },
  2028: { vat: 37500, vatMax: 41250, micro: 83600 },
};
export const limitsOf = (year) => LIMITS[year] || LIMITS[Number(year) < 2026 ? 2026 : 2028];

/** the settings of « Ma société »; `ready`: checked once by the workshop */
export const DEFAULTS = {
  ready: false,
  freq: 'mois', // or 'trimestre'
  social: 21.2,
  cfp: 0.3,
  cma: 0.48,
  vl: 0, // versement libératoire (1,7 when chosen)
  goals: {}, // { 2027: 60000 }
  outside: {}, // money received outside the app, by year: { 2026: 12000 }
  // the self-employed regime (booking/previsionnel.js): since which year, its base (flat-rate or
  // real profit), how it is paid, { 2027: { sarl, out } }, the figures received from the Urssaf
  regime: 'ti', // or 'micro' (micro-social all along)
  tiYear: 2027,
  tiBase: 'forfait',
  tiPay: 'mois',
  tiDay: 5,
  ti: {}, // `before`: what the workshop received two years earlier (the first payments follow it)
  calls: {},
  weeks: 46, // weeks worked in a year (goal of the year, a week)
  alerts: true, // the notifications of the deadlines
  brief: false, // the notification of the morning
  done: {}, // the deadlines ticked: { 'cfe-2027': ms }
  told: {}, // the notifications already sent
};
export const settingsOf = (kept) => ({ ...DEFAULTS, ...(kept || {}), goals: { ...(kept?.goals || {}) }, outside: { ...(kept?.outside || {}) }, ti: { ...(kept?.ti || {}) }, calls: { ...(kept?.calls || {}) }, done: { ...(kept?.done || {}) }, told: { ...(kept?.told || {}) } });
/** all that is due on what is received, in % */
export const rateOf = (s) => round2((Number(s.social) || 0) + (Number(s.cfp) || 0) + (Number(s.cma) || 0) + (Number(s.vl) || 0));
/** what is due on an amount received, line by line (the URSSAF rounds to the euro) */
export function dueOn(ca, s) {
  const base = Math.max(0, Math.round(Number(ca) || 0));
  const part = (rate) => Math.round((base * (Number(rate) || 0)) / 100);
  const lines = [
    ['Cotisations sociales', s.social, part(s.social)],
    ['Formation professionnelle (CFP)', s.cfp, part(s.cfp)],
    ['Chambre de métiers (CMA)', s.cma, part(s.cma)],
    ['Versement libératoire de l’impôt', s.vl, part(s.vl)],
  ].filter(([, rate]) => Number(rate) > 0);
  return { base, lines, total: lines.reduce((a, [, , n]) => a + n, 0) };
}

// ---------------------------------------------------------------- the periods declared
const lastDay = (month) => addDays(`${addDays(`${month}-01`, 32).slice(0, 7)}-01`, -1);
/** '2026-12-22' → '2026-12' or '2026-T4' */
export const periodOf = (date, freq) => (freq === 'trimestre' ? `${date.slice(0, 4)}-T${Math.ceil(Number(date.slice(5, 7)) / 3)}` : date.slice(0, 7));
/** a period: { key, from, to (day after), due, label } */
export function periodSpan(key) {
  const y = key.slice(0, 4);
  const q = /-T([1-4])$/.exec(key);
  const from = q ? `${y}-${pad(Number(q[1]) * 3 - 2)}-01` : `${key}-01`;
  let end = from;
  for (let i = 0; i < (q ? 3 : 1); i++) end = `${addDays(end, 32).slice(0, 7)}-01`;
  return { key, from, to: end, due: lastDay(end.slice(0, 7)), label: q ? `${q[1] === '1' ? '1er' : `${q[1]}e`} trimestre ${y}` : `${MONTHS[Number(key.slice(5, 7)) - 1]} ${y}` };
}
export const periodBefore = (key) => periodOf(addDays(periodSpan(key).from, -1), /-T/.test(key) ? 'trimestre' : 'mois');

// ---------------------------------------------------------------- the expenses
/** the categories: [key, label, icon]; `impots` is not for the URSSAF (counted from the receipts) */
export const CATS = [
  ['films', 'Films et vinyles', 'layers'],
  ['produits', 'Produits et consommables', 'drop'],
  ['outils', 'Outillage et matériel', 'tool'],
  ['local', 'Loyer et local', 'home'],
  ['energie', 'Électricité, eau, chauffage', 'bolt'],
  ['vehicule', 'Véhicule et carburant', 'car'],
  ['assurance', 'Assurances', 'shield'],
  ['telecom', 'Téléphone et internet', 'phone'],
  ['logiciels', 'Logiciels et abonnements', 'grid'],
  ['pub', 'Publicité et réseaux', 'video'],
  ['banque', 'Banque et frais Stripe', 'card'],
  ['impots', 'Impôts et taxes (CFE…)', 'doc'],
  ['repas', 'Repas et déplacements', 'pin'],
  ['divers', 'Divers', 'dots'],
];
export const catName = (k) => CATS.find(([x]) => x === k)?.[1] || 'Divers';
export const catIcon = (k) => CATS.find(([x]) => x === k)?.[2] || 'dots';
const fold = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const GUESS = [
  ['banque', /stripe|\bbanque|frais bancaire|sumup|zettle|qonto|shine|tenue de compte|commission/],
  ['assurance', /assuranc|\baxa\b|\bmaaf\b|\bmma\b|\bmacif\b|\bmatmut\b|groupama|allianz|\brc pro\b|decennale|mutuelle/],
  ['impots', /\bcfe\b|\bimpots?\b|\btaxe|dgfip|tresor public/],
  ['local', /\bloyer|\bbail\b|\blocal\b|charges locatives/],
  ['energie', /\bedf\b|engie|electricite|\beau\b|\bveolia|chauffage|\bgaz\b|\bfioul|granules|pellets/],
  ['telecom', /\bsfr\b|orange|bouygues|\bfree\b|telephone|internet|forfait|\bfibre\b/],
  ['pub', /\bpub\b|publicit|google ads|meta ads|facebook|instagram|tiktok|flyers?|cartes? de visite|vistaprint|banderole|enseigne|metricool/],
  ['logiciels', /abonnement|logiciel|\babby\b|cloudflare|anthropic|claude|google workspace|microsoft|adobe|canva|domaine|\bovh\b/],
  ['films', /\bfilms?\b|vinyle|\bppf\b|\b3m\b|avery|llumar|suntek|xpel|solar ?gard|hexis|teckwrap|inozetek|\boracal|rouleau/],
  ['produits', /microfibre|nettoyant|shampo|ceramique|polish|isopropylique|alcool|gants?|lames?|cutter|consommable|savon|produits?|chiffon|degraissant|ruban|masquage/],
  ['outils', /outil|raclette|decapeur|polisseuse|aspirateur|compresseur|perceuse|lampe|plotter|escabeau|machine|makita|bosch|leroy merlin|castorama|bricomarche|brico/],
  ['vehicule', /essence|gazole|gasoil|carburant|\btotal\b|totalenergies|\besso\b|\bshell\b|\bavia\b|peage|parking|garage|pneus?|vidange|controle technique/],
  ['repas', /repas|restaurant|dejeuner|\bsncf\b|\btrain\b|hotel|billet/],
];
/** the category guessed from what is written (« Rouleau film 3M » → films), or '' */
export const guessCat = (...words) => {
  const t = fold(words.join(' '));
  return GUESS.find(([, re]) => re.test(t))?.[0] || '';
};
/** an amount as typed: « 1 234,50 € », « 45.9 » → a number, or 0 */
export const amountOf = (v) => {
  const s = String(v ?? '').replace(/[\s\u00a0\u202f€]/g, '').replace(',', '.');
  return /^-?\d+(\.\d+)?$/.test(s) ? round2(Number(s)) : 0;
};
/** « 45,90 essence Total » → { amount: 45.9, label: 'essence Total' } */
export function quickExpense(line) {
  const t = String(line || '').replace(/\s+/g, ' ').trim();
  const m = /(?:^|\s)(\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?)\s*(?:€|euros?\b)?(?=\s|$)/i.exec(t);
  if (!m) return { amount: 0, label: t };
  const label = `${t.slice(0, m.index)} ${t.slice(m.index + m[0].length)}`.replace(/\s+/g, ' ').trim();
  return { amount: amountOf(m[1]), label: label.charAt(0).toUpperCase() + label.slice(1) };
}
/** the days of a regular expense, after `after` (excluded), up to `upto` (included) */
export function occurrences(plan, after, upto) {
  const step = { mois: 1, trimestre: 3, an: 12 }[plan.every] || 1;
  const [y, m, day] = String(plan.starts).split('-').map(Number);
  const out = [];
  for (let i = 0; i < 600; i++) {
    const n = m - 1 + i * step;
    const month = `${y + Math.floor(n / 12)}-${pad((n % 12) + 1)}`;
    const last = Number(lastDay(month).slice(8));
    const date = `${month}-${pad(Math.min(day, last))}`;
    if (date > upto || (plan.ends && date > plan.ends)) break;
    if (!after || date > after) out.push(date);
  }
  return out;
}

// ---------------------------------------------------------------- the services
const SERVICES = [
  ['vitres', 'Vitres teintées', /vitres?\b|pare-brise|film solaire|\blunette\b|custode/],
  ['feux', 'Feux teintés', /feux|catadioptre/],
  ['phares', 'Rénovation de phares', /phares?\b/],
  ['covering', 'Covering, déchromage', /covering|dechrom|wrapping|\bppf\b/],
  ['detailing', 'Detailing', /detailing|polissage|lavage|nettoyage|ceramique/],
  ['ciel', 'Ciel étoilé', /\bciel\b/],
];
export const serviceOf = (label) => SERVICES.find(([, , re]) => re.test(fold(label)))?.[0] || 'autre';
export const serviceName = (k) => SERVICES.find(([x]) => x === k)?.[1] || 'Autres prestations';

/**
 * What each service brings: the appointments ({ items, total, minutes }) shared between their lines
 * (the discount and the time in proportion to the price; a line's own time when all have one).
 * → [{ key, name, n, ca, minutes, hourly }], the best hour first
 */
export function serviceStats(bookings) {
  const by = {};
  for (const b of bookings) {
    const items = (b.items || []).filter((i) => Number(i.price) > 0);
    const gross = items.reduce((a, i) => a + Number(i.price), 0);
    if (!gross) continue;
    const own = items.every((i) => Number(i.minutes) > 0);
    const sum = own ? items.reduce((a, i) => a + Number(i.minutes), 0) : gross;
    const seen = new Set();
    for (const i of items) {
      const key = serviceOf(`${i.label || ''} ${i.detail || ''}`);
      const x = (by[key] ||= { key, name: serviceName(key), n: 0, ca: 0, minutes: 0 });
      x.ca += (Number(i.price) / gross) * (Number(b.total) || 0);
      x.minutes += ((own ? Number(i.minutes) : Number(i.price)) / sum) * (Number(b.minutes) || 0);
      if (!seen.has(key)) x.n++;
      seen.add(key);
    }
  }
  return Object.values(by)
    .map((x) => ({ ...x, ca: round2(x.ca), minutes: Math.round(x.minutes), hourly: x.minutes > 0 ? round2(x.ca / (x.minutes / 60)) : 0 }))
    .sort((a, z) => z.hourly - a.hourly);
}

// ---------------------------------------------------------------- the year to come
/** the pace of the money received: euros a day over the last 90 days (since the first receipt, 30
 *  days at least). `rows`: [{ at, amount }] */
export function paceOf(rows, now) {
  const D = 86400000;
  const last = rows.filter((r) => r.at > now - 90 * D && r.at <= now);
  if (!last.length) return 0;
  const first = Math.min(...rows.map((r) => r.at));
  const days = Math.max(30, Math.min(90, (now - first) / D));
  return last.reduce((a, r) => a + r.amount, 0) / days;
}
/** the end of the year at this pace, never less than what is received and booked */
export const forecastOf = ({ received, booked, pace, daysLeft }) => round2(Math.max(received + booked, received + pace * daysLeft));

/** the VAT franchise and the micro regime for a year's turnover: each { key, value, max, share,
 *  left, state: ok | near | soon | over } and what it means in words */
export function gauges(year, received, forecast) {
  const l = limitsOf(year);
  const state = (max) => (received > max ? 'over' : received > max * 0.85 ? 'near' : forecast > max ? 'soon' : 'ok');
  const next = Number(year) + 1;
  const one = (key, label, max, words) => ({ key, label, value: round2(received), max, forecast, share: Math.min(1, received / max), left: round2(Math.max(0, max - received)), state: state(max), words: words[state(max)] });
  return [
    one('vat', 'Franchise de TVA', l.vat, {
      ok: `Vous restez sans TVA tant que l’année finit sous ce seuil.`,
      soon: `À ce rythme, vous passez ce seuil en ${year} : la TVA serait à facturer dès le 1er janvier ${next}.`,
      near: `Vous approchez du seuil : au-dessus au 31 décembre, la TVA est à facturer dès le 1er janvier ${next}.`,
      over: `Seuil dépassé : la TVA est à facturer dès le 1er janvier ${next}. Prévenez votre service des impôts (SIE) et adaptez vos prix.`,
    }),
    one('vatMax', 'Seuil majoré de TVA', l.vatMax, {
      ok: 'Le dépasser ferait passer à la TVA le jour même, en cours d’année.',
      soon: `À ce rythme, vous le passez en ${year} : la TVA s’applique alors le jour même.`,
      near: 'Attention : le dépasser rend la TVA obligatoire le jour même.',
      over: 'Dépassé : la TVA s’applique depuis le jour du dépassement. Contactez votre service des impôts (SIE) sans attendre.',
    }),
    one('micro', 'Plafond micro-entreprise', l.micro, {
      ok: 'Le plafond du régime micro pour les prestations de services.',
      soon: `À ce rythme, vous le passez en ${year} : le régime micro s’arrête après deux années de dépassement.`,
      near: 'Vous approchez du plafond du régime micro.',
      over: 'Plafond dépassé : deux années de suite, et vous quittez le régime micro au 1er janvier suivant.',
    }),
  ];
}

/** a goal for a year, in cars and in weeks, and what is left of it */
export function goalPlan({ goal, basket, weeks, rate, fixed }) {
  const g = Number(goal) || 0;
  const month = g / 12;
  const cars = basket > 0 ? g / basket : 0;
  const dues = Math.round((g * rate) / 100);
  return { goal: g, month: round2(month), week: round2(g / (weeks || 46)), cars: Math.ceil(cars), carsMonth: Math.round((cars / 12) * 10) / 10, carsWeek: Math.round((cars / (weeks || 46)) * 10) / 10, dues, spent: round2(fixed), net: round2(g - dues - fixed), netMonth: round2((g - dues - fixed) / 12) };
}

// ---------------------------------------------------------------- the deadlines
/** those every craftsman has (computed), around today: { key, date, title, note, href, kind };
 *  `payments`: the contributions to come of the self-employed regime ([{ date, amount }]) */
export function legalDeadlines(today, s, urssafDone, payments = []) {
  const out = [];
  const micro = (year) => s.regime !== 'ti' || Number(year) < Number(s.tiYear);
  // the period before (due now), then the one going on
  for (const key of [periodBefore(periodOf(today, s.freq)), periodOf(today, s.freq)]) {
    const p = periodSpan(key);
    if (micro(key.slice(0, 4)) && !urssafDone[key]) out.push({ key: `urssaf-${key}`, date: p.due, title: `URSSAF : déclarer ${p.label}`, note: 'Sur autoentrepreneur.urssaf.fr. Le montant à déclarer est prêt dans « URSSAF ».', href: '/atelier/urssaf', kind: 'urssaf' });
  }
  const pay = payments.find((p) => p.date >= today);
  if (pay) out.push({ key: `cotis-${pay.date.slice(0, 7)}`, date: pay.date, title: `Cotisations URSSAF : ${euros(pay.amount)}`, note: pay.called ? 'Montant de votre échéancier URSSAF.' : 'Montant estimé par votre prévisionnel : celui de votre échéancier URSSAF fait foi.', href: '/atelier/previsionnel#echeancier', kind: 'prelevement' });
  const y = Number(today.slice(0, 4));
  for (const year of [y, y + 1]) {
    if (!micro(year)) out.push({ key: `estimer-${year}`, date: `${year}-04-15`, title: `Impôts : déclarer ${year - 1} et estimer ${year}`, note: `La déclaration en ligne ouvre en avril (le 9 avril en 2026). Votre chiffre ${year - 1} et votre estimation ${year} sont prêts dans « Prévisionnel » : vos cotisations sont recalculées ensuite.`, href: `/atelier/previsionnel?annee=${year}#estimer`, kind: 'impots' });
    out.push({ key: `revenus-${year}`, date: `${year}-05-20`, title: `Déclaration de revenus ${year}${micro(year) ? '' : ' : dernier rappel'}`, note: `Vos encaissements ${year - 1} se reportent sur la déclaration complémentaire « Revenus des professions non salariées ».${micro(year - 1) ? '' : ` L’URSSAF recalcule ensuite vos cotisations ${year - 1} et ajuste celles de ${year}.`} La date limite exacte (fin mai à début juin selon le département) est publiée au printemps sur impots.gouv.fr.`, href: `/atelier/recettes?annee=${year - 1}`, kind: 'impots' });
    out.push({ key: `cfe-${year}`, date: `${year}-12-15`, title: `Payer la CFE ${year}`, note: 'L’avis se lit en novembre dans votre espace professionnel sur impots.gouv.fr (aucun courrier). Paiement en ligne ou par prélèvement.', href: '', kind: 'impots' });
    out.push({ key: `bilan-${year}`, date: `${year}-01-05`, title: `Faire le point sur ${year - 1}`, note: 'Encaissements, TVA, tarifs, objectif de la nouvelle année : tout est dans « Ma société ».', href: `/atelier/gestion?annee=${year - 1}`, kind: 'gestion' });
  }
  out.push({ key: 'efacture-2027', date: '2027-09-01', title: 'Facturation électronique obligatoire', note: 'Au 1er septembre 2027, les micro-entreprises émettent leurs factures aux professionnels par une plateforme agréée et transmettent leurs ventes aux particuliers. Vérifiez avec Abby que tout est activé.', href: '/atelier/connexions', kind: 'impots' });
  const from = addDays(today, -30);
  return out.filter((d) => d.date >= from && d.date >= START && d.date <= addDays(today, 370) && !s.done[d.key]);
}
/** the next date of a deadline written by the workshop, once done */
export const nextDate = (date, every) => (every ? occurrences({ starts: date, every }, date, addDays(date, 400))[0] || '' : '');

// ---------------------------------------------------------------- what deserves a look
const euros = (n) => `${Math.round(Number(n) || 0).toLocaleString('fr-FR').replace(/\u202f/g, '\u00a0')}\u00a0€`;
const some = (n, one, many = `${one}s`) => `${n} ${n > 1 ? many : one}`;
/**
 * « Ce qui peut rapporter » : a few pieces of advice drawn from the figures, the most useful first:
 * [{ icon, tone: warn | gold | ok | info, title, text, href, act }]
 */
export function advice({ ti, year, unpaid, quotes, services, relances, basket, gauges: gs, plan, goalYear, goalPlan: next, received, forecast, spentMonth, today, stockLow }) {
  const out = [];
  const over = (gs || []).filter((g) => g.key !== 'micro' || g.state !== 'ok').find((g) => ['over', 'near', 'soon'].includes(g.state));
  if (over) out.push({ icon: 'gauge', tone: over.state === 'over' ? 'err' : 'warn', title: `${over.label} : ${euros(over.value)} sur ${euros(over.max)}`, text: over.words, href: '/atelier/urssaf#seuils', act: 'Voir les seuils' });
  if (unpaid?.n) out.push({ icon: 'euro', tone: 'warn', title: `${euros(unpaid.total)} à régulariser`, text: `${some(unpaid.n, 'rendez-vous passé')} sans solde noté : encaissez-les, ou notez ce qui a été réglé sur place, sinon votre chiffre à déclarer est trop bas.`, href: '#impayes', act: 'Voir la liste' });
  if (quotes?.n) out.push({ icon: 'send', tone: 'gold', title: `${euros(quotes.amount)} de devis en attente`, text: `${some(quotes.n, 'devis envoyé', 'devis envoyés')} sans réponse définitive${quotes.rate ? `. Vous en transformez ${quotes.rate} % : environ ${euros((quotes.amount * quotes.rate) / 100)} à aller chercher` : ''}.`, href: '/atelier/devis?statut=envoye', act: 'Relancer' });
  if (relances?.n) out.push({ icon: 'users', tone: 'gold', title: `${some(relances.n, 'client')} à recontacter`, text: `Ils connaissent déjà votre travail.${relances.n >= 10 && basket ? ` Si un sur dix revient, à votre panier moyen : environ ${euros((relances.n / 10) * basket)}.` : ''}`, href: '/atelier/relances', act: 'Voir la liste' });
  const paid = (services || []).filter((x) => x.hourly > 0 && x.n >= 2 && x.key !== 'autre');
  if (paid.length > 1) {
    const [best, last] = [paid[0], paid.at(-1)];
    out.push({ icon: 'chart', tone: 'ok', title: `Le plus rentable : ${best.name.toLowerCase()}`, text: `${euros(best.hourly)} de l’heure, contre ${euros(last.hourly)} pour ${last.name.toLowerCase()}. À mettre en avant, ou un tarif à revoir.`, href: '#services', act: 'Comparer' });
  }
  if (ti?.todo) out.push({ icon: 'shield', tone: 'gold', title: `Votre prévisionnel ${ti.todo}`, text: 'Chiffre, dépenses, rémunération de la SARL : l’atelier calcule vos cotisations de chaque mois.', href: `/atelier/previsionnel?annee=${ti.todo}`, act: 'Le remplir' });
  if (ti?.gap > 100) out.push({ icon: 'shield', tone: 'warn', title: `${euros(ti.gap)} de cotisations en plus à prévoir`, text: 'Au rythme actuel, vous gagnez plus que prévu : mettez cette somme de côté, ou refaites l’estimation à l’URSSAF.', href: '/atelier/previsionnel#ajustement', act: 'Voir le calcul' });
  if (ti?.gap < -100) out.push({ icon: 'shield', tone: 'ok', title: `Environ ${euros(-ti.gap)} de cotisations en trop`, text: 'Au rythme actuel, vous gagnez moins que prévu : une nouvelle estimation à l’URSSAF baisse vos prochains prélèvements.', href: '/atelier/previsionnel#ajustement', act: 'Voir le calcul' });
  if (goalYear && !next?.goal) out.push({ icon: 'target', tone: 'gold', title: `Fixez votre objectif ${goalYear}`, text: 'Un chiffre pour l’année : l’atelier le traduit en voitures par semaine, et vous dit ce qu’il vous en restera.', href: '#objectif', act: 'Faire le plan' });
  if (plan?.goal && Number(today.slice(5, 7)) >= 2 && Number(today.slice(5, 7)) <= 11 && today.startsWith(String(year))) {
    const gap = plan.goal - forecast;
    out.push(gap > plan.goal * 0.03 ? { icon: 'target', tone: 'warn', title: `Il manque ${euros(gap)} pour l’objectif ${year}`, text: `Au rythme actuel, l’année finit à ${euros(forecast)} pour ${euros(plan.goal)} visés.`, href: '#objectif', act: 'Voir le plan' } : { icon: 'target', tone: 'ok', title: `Objectif ${year} en bonne voie`, text: `Au rythme actuel, l’année finit à ${euros(forecast)} pour ${euros(plan.goal)} visés.`, href: '#objectif', act: 'Voir le plan' });
  }
  if (stockLow?.length) out.push({ icon: 'layers', tone: 'warn', title: `Stock bas : ${stockLow.slice(0, 3).map((x) => x.name).join(', ')}`, text: 'À commander avant la prochaine voiture.', href: '/atelier/stock', act: 'Voir le stock' });
  if (!spentMonth && received > 0) out.push({ icon: 'doc', tone: 'info', title: 'Aucune dépense notée ce mois-ci', text: 'Notez vos achats et vos charges fixes : « Ce qu’il vous reste » devient juste.', href: '/atelier/depenses', act: 'Noter une dépense' });
  return out;
}
