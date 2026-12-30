/**
 * A code the workshop puts on a quote, or on a price agreed without a quote (30 December 2026,
 * docs/ATELIER.md « Code promo sur un devis ou un prix convenu »): any of them — a promotion, a
 * professional's own code (PRO-…), a partner's code for its clients, a referral, a Premium card.
 * booking/store.js `quoteCode` says whether it stands; here, its name and what it takes off.
 */
const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const num = (n) => String(round2(n)).replace('.', ',');

/** the kind of a quote's line, for a code kept to some services (window tint, lights) */
export const lineKind = (label) => (/vitres? teint|pare-brise/i.test(label) ? 'tint' : /feux/i.test(label) ? 'lights' : 'other');

/** its name on the quote, as the client reads it: « Code NOEL (−15 %) » */
export function codeLabel(r) {
  const off = r.percent > 0 ? `−${num(r.percent)} %` : `−${num(r.amount)} €`;
  if (r.kind === 'premium') return `Carte Premium (${off})`;
  if (r.kind === 'parrainage') return `Parrainage ${r.code} (${off})`;
  if (r.kind === 'apport') return `Code partenaire ${r.code} (${off})`;
  // (a professional's own code, checked as a promotion, says it by itself: PRO-…)
  return `Code ${r.code} (${off})`;
}

/** what a code that stands takes off these lines ({ label, qty, unit }), at most their price */
export function codeAmount(r, lines) {
  const base = round2((lines || []).filter((l) => !r.services?.length || r.services.includes(lineKind(l.label))).reduce((a, l) => a + (Number(l.qty) || 1) * (Number(l.unit) || 0), 0));
  return round2(r.percent > 0 ? (base * r.percent) / 100 : Math.min(base, Number(r.amount) || 0));
}

/** what the quote keeps of its code: the client has it even once the promotion is over */
export const codeKept = (r, off) => ({ code: r.code, codeKind: r.kind, codeOff: off, codeLabel: codeLabel(r), codeRule: { percent: Number(r.percent) || 0, amount: Number(r.amount) || 0, services: r.services || [], ...(r.pro ? { pro: r.pro } : {}) } });
export const codeNone = { code: '', codeKind: '', codeOff: 0, codeLabel: '', codeRule: null };
