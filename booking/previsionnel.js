/**
 * The forecast of a year for a self-employed craftsman outside the micro-social regime
 * (« travailleur indépendant », 22 December 2026, docs/ATELIER.md). The contributions follow an income
 * estimated for the year, paid month by month, then adjusted once the tax return is made. Sums only:
 * the pages are in booking/gestion-page.js.
 *
 * Read on 22 December 2026:
 *   - rates 2026 of a craftsman, single base (income before contributions − 26 %):
 *     bpifrance-creation.fr, « Comparaison des cotisations sous le régime social des indépendants
 *     et des dirigeants de sociétés » (decrees 2024-688 and 2025-1446)
 *   - allowance of 26 % between 1,76 % and 130 % of the yearly ceiling: decree 2024-688 (Légifrance)
 *   - flat-rate tax regime (micro-BIC) without micro-social: turnover − 50 %, 305 € at least, not the
 *     26 % (webinar Urssaf / DGFiP of 7 April 2026)
 *   - minimum bases 2026: pension 5 409 € (450 h of Smic), daily allowances 40 % of the ceiling,
 *     disability 11,5 % (urssaf.fr, bpifrance-creation.fr)
 *   - ceiling 2027: 48 900 € (order of 18 November 2026, Légifrance)
 *   - until the tax return of the spring, the payments follow the income of the year before last, the
 *     turnover of the micro-entreprise included; then they are worked out again (urssaf.fr;
 *     bpifrance-creation.fr, « Développement du micro-entrepreneur : sortie du régime »)
 *   - the first two calendar years: a flat base of 19 % of the yearly ceiling (40 % for the daily
 *     allowances), in proportion to the days of the first one, no call before 90 days, then the real
 *     income once declared (bpifrance-creation.fr, « Les cotisations forfaitaires des indépendants les
 *     deux premières années d'activité »: 3 473 € for the whole of 2026, training contribution apart)
 *   - flat-rate allowance of each part of a mixed activity: 71 % on goods sold, 50 % on services,
 *     305 € at least each (economie.gouv.fr)
 *   - paid on the 5th or the 20th of each month, or on 5 February, May, August, November; the
 *     training contribution of the year in November (urssaf.fr)
 * The rates of 2027 were not published: those of 2026 on the ceiling of 2027.
 */
import { round2 } from './gestion.js';

const PASS = { 2025: 47100, 2026: 48060, 2027: 48900 };
export const passOf = (year) => PASS[year] || PASS[Number(year) < 2025 ? 2025 : 2027];
const PENSION_MIN = 5409;
const CUT = { rate: 0.26, low: 0.0176, high: 1.3 };

/** a rate that rises between the steps [share of the ceiling, %] */
const climb = (steps, x) => {
  if (x <= steps[0][0]) return steps[0][1];
  for (let i = 1; i < steps.length; i++) {
    const [x0, r0] = steps[i - 1];
    const [x1, r1] = steps[i];
    if (x <= x1) return r0 + ((r1 - r0) * (x - x0)) / (x1 - x0);
  }
  return steps.at(-1)[1];
};
const HEALTH = [[0.2, 0], [0.4, 1.5], [0.6, 4], [1.1, 6.5], [2, 7.7], [3, 8.5]];
const FAMILY = [[1.1, 0], [1.4, 3.1]];

/** the contributions of a year on a base (after the allowance): { lines: [[label, euros]], total, cfp };
 *  `part`: the share of the year worked (the ceiling and the minimums follow it, but neither the
 *  minimum of the daily allowances nor the training contribution) */
export function tnsDues(base, year, part = 1) {
  const full = passOf(year);
  const p = full * part;
  const b = Math.max(0, Number(base) || 0);
  const upTo = (n, max) => Math.min(n, max);
  const e = (n) => Math.round(n);
  const cfp = e(full * 0.0029);
  const lines = [
    ['Retraite de base', e(upTo(Math.max(b, PENSION_MIN * part), p) * 0.1787 + Math.max(0, b - p) * 0.0072)],
    ['Retraite complémentaire', e(upTo(b, p) * 0.081 + Math.max(0, upTo(b, 4 * p) - p) * 0.091)],
    ['Maladie-maternité', e((upTo(b, 3 * p) * climb(HEALTH, b / p)) / 100 + Math.max(0, b - 3 * p) * 0.065)],
    ['Indemnités journalières', e(upTo(Math.max(b, 0.4 * full), 5 * full) * 0.005)],
    ['Invalidité-décès', e(upTo(Math.max(b, 0.115 * p), p) * 0.013)],
    ['Allocations familiales', e((b * climb(FAMILY, b / p)) / 100)],
    ['CSG-CRDS', e(b * 0.097)],
    ['Formation professionnelle', cfp],
  ];
  return { lines, total: lines.reduce((a, [, n]) => a + n, 0), cfp };
}

const isFrom = (st) => st.regime === 'ti' && /^\d{4}-\d{2}-\d{2}$/.test(st.tiFrom || '');
/** is this day, is this year (from the one of the change on) in the self-employed regime? */
export const tiOn = (st, date) => isFrom(st) && date >= st.tiFrom;
export const isTi = (st, year) => isFrom(st) && Number(year) >= Number(st.tiFrom.slice(0, 4));
/** the year of the change */
export const isStart = (st, year) => isFrom(st) && Number(year) === Number(st.tiFrom.slice(0, 4));
/** the share of the year worked in this regime (the days since the change, that one included) */
export function partOf(st, year) {
  if (!isStart(st, year)) return 1;
  const day = (d) => Date.parse(`${d}T12:00:00Z`) / 86400000;
  const all = day(`${Number(year) + 1}-01-01`) - day(`${year}-01-01`);
  return Math.round(day(`${Number(year) + 1}-01-01`) - day(st.tiFrom)) / Math.round(all);
}
/** what the Urssaf asks for before any income is known: the flat base of the first two years */
export const flatDues = (year, part = 1) => ({ base: round2(0.19 * passOf(year) * part), ...tnsDues(0.19 * passOf(year) * part, year, part) });
/** the share of a year's turnover made of goods sold (0 to 1), the rest being services */
export const goodsOf = (st, year) => Math.min(1, Math.max(0, Number(st.ti?.[year]?.goods) || 0));

/**
 * A year's contributions for a turnover, expenses and the pay of the SARL: what to estimate, the
 * total, the part of the workshop (`mine`, in proportion) and its rate on what is received.
 * `goods`: the share of the turnover made of goods sold (flat rate only).
 */
export function tiYear(st, year, { ca, out, sarl = 0, goods = 0 }) {
  const part = partOf(st, year);
  const p = passOf(year) * part;
  const real = st.tiBase === 'reel';
  const left = (n, rate) => Math.max(0, n - Math.max(305, n * rate));
  const own = round2(real ? Math.max(0, ca - out) : left(ca * (1 - goods), 0.5) + left(ca * goods, 0.71));
  const pay = Math.max(0, Number(sarl) || 0);
  const gross = pay + (real ? own : 0);
  const cut = Math.min(gross, Math.min(CUT.high * p, Math.max(CUT.low * p, gross * CUT.rate)));
  const base = round2(gross - cut + (real ? 0 : own));
  const ownBase = real ? (gross > 0 ? (own / gross) * (gross - cut) : 0) : own;
  const share = base > 0 ? ownBase / base : pay > 0 ? 0 : 1;
  const d = tnsDues(base, year, part);
  const mine = Math.round(d.total * share);
  return { own, sarl: pay, base, share, ...d, mine, rate: ca > 0 ? round2((mine / ca) * 100) : 0 };
}

const pad = (n) => String(n).padStart(2, '0');
/** the first month worked out on the new estimate, once the tax return of April is made */
export const AFTER = 6;
/**
 * The payments of the year. From January to May: `first` (the flat contributions of the second year,
 * then those on the income of the year before last), else an even part; from June on: what is left, evenly; the training
 * contribution in November. A figure received from the Urssaf (`calls`: { '2027-04': 310 }) counts
 * from its month on: until May for one of the first months, the rest of the year for a later one.
 */
export function paymentsOf(st, year, { total, cfp }, first = 0) {
  const months = st.tiPay === 'trimestre' ? [2, 5, 8, 11] : Array.from({ length: 12 }, (_, i) => i + 1);
  const day = st.tiPay === 'trimestre' ? 5 : Number(st.tiDay) === 20 ? 20 : 5;
  const part = Math.floor((first > 0 ? first : total - cfp) / months.length);
  const known = Object.keys(st.calls || {}).filter((k) => k.startsWith(`${year}-`) && Number(st.calls[k]) > 0).sort();
  const from = `${year}-${pad(AFTER)}`;
  const call = (key) => known.filter((k) => k <= key && k < from === key < from).at(-1);
  const early = months.filter((m) => m < AFTER).map((m) => `${year}-${pad(m)}`);
  const late = months.length - early.length;
  const left = Math.max(0, total - cfp - early.reduce((a, k) => a + (call(k) ? Number(st.calls[call(k)]) : part), 0));
  const each = Math.floor(left / late);
  return months.map((m, i) => {
    const key = `${year}-${pad(m)}`;
    const k = call(key);
    const share = m < AFTER ? part : each + (i === months.length - 1 ? round2(left - each * late) : 0);
    return { date: `${key}-${pad(day)}`, amount: k ? round2(st.calls[k]) : round2(share + (m === 11 ? cfp : 0)), called: !!k };
  });
}
