/**
 * « Acompte par chèque » (17 December 2026): the deposit of an appointment taken at the workshop,
 * paid by cheque — sent by post or dropped at the workshop. The slot is kept while it comes; the
 * cheque must have arrived within 10 working days (Monday to Friday, public holidays not counted)
 * after the day the appointment is taken, and never later than the last working day before it.
 * The workshop is told the day before; without « Chèque reçu », the appointment cancels itself the
 * day after (worker.js, transferAlerts), its slot freed, the client told.
 */
import { business as B } from '../content/site.js';
import { bookingRules as R } from '../content/booking.js';
import { addDays, frenchHolidays, zonedToUtc } from './schedule.js';

export const CHEQUE = {
  days: 10,
  payee: B.name,
  // where to send it (or to drop it): the workshop
  address: [B.name, B.address.street, `${B.address.postalCode} ${B.address.city}`],
};

const weekday = (d) => new Date(`${d}T12:00:00Z`).getUTCDay();
/** a working day for the post and the bank: Monday to Friday, not a public holiday */
export const workingDay = (d) => weekday(d) >= 1 && weekday(d) <= 5 && !frenchHolidays(Number(d.slice(0, 4))).has(d);
const before = (d) => {
  let x = addDays(d, -1);
  while (!workingDay(x)) x = addDays(x, -1);
  return x;
};

/** the day the cheque must have arrived (« 2027-01-04 »), for an appointment on `appt` taken on
 *  `today`: the 10th working day after, else the last working day before the appointment; null
 *  when that is not after today (too near for a cheque) */
export function chequeDeadline(today, appt, days = CHEQUE.days) {
  let d = today;
  for (let n = 0; n < days; ) {
    d = addDays(d, 1);
    if (workingDay(d)) n += 1;
  }
  if (d >= appt) d = before(appt);
  return d > today ? d : null;
}

/** « Repousser le délai »: `days` working days after the day said (or after today, if passed),
 *  never later than the last working day before the appointment; null when it cannot go further */
export function chequeLater(by, today, appt, days = 3) {
  let d = by > today ? by : today;
  for (let n = 0; n < days; ) {
    d = addDays(d, 1);
    if (workingDay(d)) n += 1;
  }
  if (d >= appt) d = before(appt);
  return d > by && d > today ? d : null;
}

/**
 * The times of a cheque awaited: `until` (the end of its last day), `alertAt` (the workshop told,
 * 9 h the working day before — or that day's morning; 0 when too soon after it is asked) and
 * `cancelAt` (the day after, 10 h; the same evening, 18 h, when the appointment is the next day).
 */
export function chequeTimes(by, appt, now, tz = R.timeZone) {
  const at = (d, t) => zonedToUtc(d, t, tz);
  const until = at(by, '23:59');
  const alertAt = [at(before(by), '09:00'), at(by, '09:00')].find((t) => t > now + 2 * 3600000) || 0;
  const next = addDays(by, 1);
  const cancelAt = next >= appt ? at(by, '18:00') : at(next, '10:00');
  return { until, alertAt, cancelAt };
}

/** « 1er février », where Intl writes « 1 février » */
export const premier = (s) => String(s).replace(/(^|\s)1(?=\s(?:janv|févr|mars|avr|mai|juin|juil|août|sept|oct|nov|déc))/, '$11er');
/** « lundi 4 janvier » */
export const dayWords = (ms, tz = R.timeZone) => premier(new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: tz }).format(new Date(ms)));
/** « mardi 5 janvier à 10 h » */
export const whenWords = (ms, tz = R.timeZone) => `${dayWords(ms, tz)} à ${new Intl.DateTimeFormat('fr-FR', { hour: 'numeric', minute: '2-digit', timeZone: tz }).format(new Date(ms)).replace(/:00$/, ' h').replace(':', ' h ')}`;
