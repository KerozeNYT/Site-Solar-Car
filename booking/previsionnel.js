/**
 * The forecast of a year for a self-employed craftsman outside the micro-social regime
 * (« travailleur indépendant », 22 December 2026, docs/ATELIER.md): the workshop's owner also runs a
 * SARL. The contributions follow an income estimated for the year, paid month by month, then
 * adjusted once the tax return is made. Sums only: the pages are in booking/gestion-page.js.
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

/** the contributions of a year on a base (after the allowance): { lines: [[label, euros]], total, cfp } */
export function tnsDues(base, year) {
  const p = passOf(year);
  const b = Math.max(0, Number(base) || 0);
  const upTo = (n, max) => Math.min(n, max);
  const e = (n) => Math.round(n);
  const cfp = e(p * 0.0029);
  const lines = [
    ['Retraite de base', e(upTo(Math.max(b, PENSION_MIN), p) * 0.1787 + Math.max(0, b - p) * 0.0072)],
    ['Retraite complémentaire', e(upTo(b, p) * 0.081 + Math.max(0, upTo(b, 4 * p) - p) * 0.091)],
    ['Maladie-maternité', e((upTo(b, 3 * p) * climb(HEALTH, b / p)) / 100 + Math.max(0, b - 3 * p) * 0.065)],
    ['Indemnités journalières', e(upTo(Math.max(b, 0.4 * p), 5 * p) * 0.005)],
    ['Invalidité-décès', e(upTo(Math.max(b, 0.115 * p), p) * 0.013)],
    ['Allocations familiales', e((b * climb(FAMILY, b / p)) / 100)],
    ['CSG-CRDS', e(b * 0.097)],
    ['Formation professionnelle', cfp],
  ];
  return { lines, total: lines.reduce((a, [, n]) => a + n, 0), cfp };
}

/** is this year one of the self-employed regime? */
export const isTi = (st, year) => st.regime === 'ti' && Number(year) >= Number(st.tiYear);

/**
 * A year's contributions for a turnover, expenses and the pay of the SARL: what to estimate, the
 * total, the part of the workshop (`mine`, in proportion) and its rate on what is received.
 */
export function tiYear(st, year, { ca, out, sarl = 0 }) {
  const p = passOf(year);
  const real = st.tiBase === 'reel';
  const own = round2(real ? Math.max(0, ca - out) : Math.max(0, ca - Math.max(305, ca * 0.5)));
  const pay = Math.max(0, Number(sarl) || 0);
  const gross = pay + (real ? own : 0);
  const cut = Math.min(gross, Math.min(CUT.high * p, Math.max(CUT.low * p, gross * CUT.rate)));
  const base = round2(gross - cut + (real ? 0 : own));
  const ownBase = real ? (gross > 0 ? (own / gross) * (gross - cut) : 0) : own;
  const share = base > 0 ? ownBase / base : pay > 0 ? 0 : 1;
  const d = tnsDues(base, year);
  const mine = Math.round(d.total * share);
  return { own, sarl: pay, base, share, ...d, mine, rate: ca > 0 ? round2((mine / ca) * 100) : 0 };
}

const pad = (n) => String(n).padStart(2, '0');
/** the payments of the year: an even part each time, the training contribution in November; from the
 *  month of a figure received from the Urssaf (`calls`: { '2027-04': 310 }), that figure */
export function paymentsOf(st, year, { total, cfp }) {
  const months = st.tiPay === 'trimestre' ? [2, 5, 8, 11] : Array.from({ length: 12 }, (_, i) => i + 1);
  const day = st.tiPay === 'trimestre' ? 5 : Number(st.tiDay) === 20 ? 20 : 5;
  const part = Math.floor((total - cfp) / months.length);
  const known = Object.keys(st.calls || {}).filter((k) => k.startsWith(`${year}-`) && Number(st.calls[k]) > 0).sort();
  return months.map((m, i) => {
    const key = `${year}-${pad(m)}`;
    const call = known.filter((k) => k <= key).at(-1);
    const rest = i === months.length - 1 ? total - cfp - part * months.length : 0;
    return { date: `${key}-${pad(day)}`, amount: call ? round2(st.calls[call]) : part + rest + (m === 11 ? cfp : 0), called: !!call };
  });
}
