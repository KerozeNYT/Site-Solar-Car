// « Ma société » (docs/ATELIER.md): the sums (contributions, thresholds, deadlines, expenses), the
// database's paths and the pages, the jobs of the morning. Nothing leaves: Stripe, the e-mails and
// Claude are answered here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import worker from '../worker.js';
import { Atelier, db } from '../store.js';
import { utcToZoned, addDays, zonedToUtc } from '../schedule.js';
import { installFakes } from './fakes.mjs';
import { fakeDO } from './fake-do.mjs';
import { fakeStats } from './fake-stats.mjs';
import { DEFAULTS, settingsOf, rateOf, dueOn, periodOf, periodSpan, periodBefore, occurrences, quickExpense, amountOf, guessCat, serviceStats, paceOf, forecastOf, gauges, goalPlan, legalDeadlines, nextDate, limitsOf, advice } from '../gestion.js';
import { scaleOf } from '../gestion-page.js';
import { readTicket, stripeFeesOf, gestionMorning } from '../gestion-jobs.js';

const TZ = 'Europe/Paris';
const SELF = 'https://reservation.solarcar37.fr';
const CAR = 'contact.solarcar37@gmail.com';
const HOME = 'contact.solarhome37@gmail.com';
const PERSO = 'perso@group.calendar.google.com';
const DAY = 86400000;
const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const make = () => {
  const env = {
    ALLOWED_ORIGINS: 'https://www.solarcar37.fr',
    CALENDAR_WRITE: CAR,
    CALENDARS_BUSY: `${CAR},${HOME},${PERSO}`,
    GOOGLE_SERVICE_ACCOUNT: JSON.stringify({ client_email: 'booking@x.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }), token_uri: 'https://oauth2.googleapis.com/token' }),
    STRIPE_SECRET_KEY: 'sk_test_x',
    RESEND_API_KEY: 're_test',
    NOTIFY_TO: 'contact.solarcar37@gmail.com',
    MAIL_CLIENTS: '0',
    STATS: fakeStats(),
    ATELIER: fakeDO(Atelier, () => env),
    ATELIER_SECRET: 'secret-de-test',
  };
  return env;
};
const env = make();
const { mails } = installFakes({ CAR, HOME, PERSO });
// (a moment of the tests: 22 December 2026, 10:00 in Paris)
const NOW = zonedToUtc('2026-12-22', '10:00', TZ);
const at = (date, time = '12:00') => zonedToUtc(date, time, TZ);
let phones = 10;
const book = (e, session, date, items, more = {}) =>
  db(e, 'booking/add', { now: more.now || at(addDays(date, -5)), session, date, time: '09:00', minutes: more.minutes || 120, items, total: items.reduce((a, i) => a + i.price, 0), paid: more.paid ?? 0, customer: { firstName: more.first || 'Léa', lastName: 'Petit', email: more.email || `${session}@example.com`, phone: more.phone || `06 12 34 56 ${phones++}`, vehicle: 'Audi A3' } });

let cookie = '';
const go = (path, { method = 'GET', form, body } = {}) => worker.fetch(new Request(`${SELF}${path}`, { method, body: form ? new URLSearchParams(form) : body, redirect: 'manual', headers: { origin: SELF, cookie } }), env);
const where = (res) => new URL(res.headers.get('location'), SELF);

test('the contributions: each line rounded to the euro, the options followed', () => {
  assert.equal(rateOf(DEFAULTS), 21.98);
  assert.deepEqual(dueOn(5000, DEFAULTS).lines.map(([, , n]) => n), [1060, 15, 24]);
  assert.equal(dueOn(5000, DEFAULTS).total, 1099);
  assert.equal(dueOn(5000, { ...DEFAULTS, vl: 1.7 }).total, 1184);
  assert.equal(dueOn(5000, { ...DEFAULTS, cma: 0 }).lines.length, 2);
  // (refunds larger than the receipts of a month: nothing due, never a negative sum)
  assert.equal(dueOn(-40, DEFAULTS).total, 0);
  assert.deepEqual(settingsOf(null).goals, {});
  assert.equal(settingsOf({ goals: { 2027: 60000 } }).goals[2027], 60000);
});

test('the periods to declare and their last day', () => {
  assert.equal(periodOf('2026-12-22', 'mois'), '2026-12');
  assert.equal(periodOf('2026-12-22', 'trimestre'), '2026-T4');
  assert.deepEqual(periodSpan('2026-11'), { key: '2026-11', from: '2026-11-01', to: '2026-12-01', due: '2026-12-31', label: 'novembre 2026' });
  assert.equal(periodSpan('2027-01').due, '2027-02-28');
  assert.equal(periodSpan('2028-01').due, '2028-02-29');
  // 30 April, 31 July, 31 October, 31 January
  assert.deepEqual(['2026-T1', '2026-T2', '2026-T3', '2026-T4'].map((k) => periodSpan(k).due), ['2026-04-30', '2026-07-31', '2026-10-31', '2027-01-31']);
  assert.equal(periodSpan('2026-T4').label, '4e trimestre 2026');
  assert.equal(periodSpan('2027-T1').label, '1er trimestre 2027');
  assert.equal(periodBefore('2027-01'), '2026-12');
  assert.equal(periodBefore('2027-T1'), '2026-T4');
});

test('an expense typed in one line: the amount, what it is, its category', () => {
  assert.deepEqual(quickExpense('45,90 essence'), { amount: 45.9, label: 'Essence' });
  assert.deepEqual(quickExpense('Rouleau 3M 189.90€'), { amount: 189.9, label: 'Rouleau 3M' });
  assert.deepEqual(quickExpense('1 234,50 € polisseuse'), { amount: 1234.5, label: 'Polisseuse' });
  assert.deepEqual(quickExpense('loyer'), { amount: 0, label: 'loyer' });
  assert.equal(amountOf('1 234,50 €'), 1234.5);
  assert.equal(amountOf('abc'), 0);
  assert.equal(amountOf('12,5,3'), 0);
  assert.equal(guessCat('Rouleau film 15 %', '3M'), 'films');
  assert.equal(guessCat('Gazole', 'TotalEnergies'), 'vehicule');
  assert.equal(guessCat('Assurance RC pro'), 'assurance');
  assert.equal(guessCat('Lames et microfibres'), 'produits');
  assert.equal(guessCat('Électricité'), 'energie');
  assert.equal(guessCat('Cadeau'), '');
});

test('a regular expense: its days, the 31st kept to the month’s last day, stopped at its end', () => {
  assert.deepEqual(occurrences({ starts: '2026-01-31', every: 'mois' }, '', '2026-04-30'), ['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30']);
  assert.deepEqual(occurrences({ starts: '2026-01-31', every: 'mois' }, '2026-02-28', '2026-03-31'), ['2026-03-31']);
  assert.deepEqual(occurrences({ starts: '2026-03-10', every: 'trimestre' }, '', '2026-12-31'), ['2026-03-10', '2026-06-10', '2026-09-10', '2026-12-10']);
  assert.deepEqual(occurrences({ starts: '2024-02-29', every: 'an' }, '2024-02-29', '2026-12-31'), ['2025-02-28', '2026-02-28']);
  assert.deepEqual(occurrences({ starts: '2026-10-05', every: 'mois', ends: '2026-11-30' }, '', '2026-12-31'), ['2026-10-05', '2026-11-05']);
  assert.equal(nextDate('2026-12-15', 'an'), '2027-12-15');
  assert.equal(nextDate('2026-12-15', ''), '');
});

test('the pace, the end of the year, the thresholds', () => {
  const rows = [10, 40, 80].map((n) => ({ at: NOW - n * DAY, amount: 900 }));
  assert.equal(Math.round(paceOf(rows, NOW) * 90), 3038); // 2 700 € in the 80 days since the first receipt
  assert.equal(paceOf([], NOW), 0);
  assert.equal(forecastOf({ received: 1000, booked: 500, pace: 10, daysLeft: 9 }), 1500);
  assert.equal(forecastOf({ received: 1000, booked: 0, pace: 10, daysLeft: 9 }), 1090);
  assert.deepEqual(gauges(2027, 20000, 30000).map((g) => g.state), ['ok', 'ok', 'ok']);
  assert.deepEqual(gauges(2027, 20000, 40000).map((g) => g.state), ['soon', 'ok', 'ok']);
  assert.deepEqual(gauges(2027, 36000, 36000).map((g) => g.state), ['near', 'near', 'ok']);
  assert.deepEqual(gauges(2027, 42000, 60000).map((g) => g.state), ['over', 'over', 'ok']);
  assert.match(gauges(2027, 38000, 38000)[0].words, /1er janvier 2028/);
  assert.equal(limitsOf(2027).vat, 37500);
  const p = goalPlan({ goal: 46000, basket: 250, weeks: 46, rate: 21.98, fixed: 9000 });
  assert.equal(p.week, 1000);
  assert.equal(p.cars, 184);
  assert.equal(p.carsWeek, 4);
  assert.equal(p.dues, 10111);
  assert.equal(p.net, 26889);
  // (no goal, no basket: nothing breaks)
  assert.equal(goalPlan({ goal: 0, basket: 0, weeks: 46, rate: 20, fixed: 0 }).cars, 0);
  assert.deepEqual(scaleOf(2950), { top: 3000, step: 1000 });
  assert.deepEqual(scaleOf(0), { top: 1000, step: 250 });
  assert.ok(scaleOf(9100).top >= 9100);
});

test('what each service brings an hour: the discount and the time shared by the price', () => {
  const s = serviceStats([
    { items: [{ label: 'Vitres teintées — 3/4 arrière', price: 200 }, { label: 'Feux teintés — Feux arrière', price: 100 }], total: 270, minutes: 180 },
    { items: [{ label: 'Vitres teintées — Complet', price: 300, minutes: 180 }], total: 300, minutes: 180 },
    { items: [], total: 50, minutes: 30 },
  ]);
  const v = s.find((x) => x.key === 'vitres');
  assert.equal(v.n, 2);
  assert.equal(v.ca, 480);
  assert.equal(v.minutes, 300);
  assert.equal(v.hourly, 96);
  assert.equal(s.find((x) => x.key === 'feux').ca, 90);
});

test('the deadlines: only what is due from the day the follow-up began, none ticked twice', () => {
  const st = settingsOf({});
  const keys = (today, s = st, done = {}) => legalDeadlines(today, s, done).map((d) => d.key);
  const first = keys('2026-12-22');
  assert.ok(first.includes('urssaf-2026-11') && first.includes('urssaf-2026-12') && first.includes('cfe-2027') && first.includes('efacture-2027'));
  // the CFE of 15 December 2026 and October's declaration: before the follow-up, never « late »
  assert.ok(!first.includes('cfe-2026') && !first.includes('urssaf-2026-10'));
  assert.ok(!keys('2026-12-22', st, { '2026-11': true }).includes('urssaf-2026-11'));
  assert.ok(!keys('2026-12-22', settingsOf({ done: { 'cfe-2027': 1 } })).includes('cfe-2027'));
  assert.ok(keys('2027-01-10', settingsOf({ freq: 'trimestre' })).includes('urssaf-2026-T4'));
});

test('the advice: what the figures say, nothing when there is nothing to say', () => {
  const none = advice({ year: '2026', today: '2026-12-22', services: [], gauges: gauges(2026, 0, 0), received: 0, forecast: 0, spentMonth: 0, stockLow: [] });
  assert.deepEqual(none, []);
  const some = advice({ year: '2026', today: '2026-12-22', services: [], gauges: gauges(2026, 39000, 39500), unpaid: { n: 1, total: 120 }, quotes: { n: 2, amount: 800, rate: 50 }, relances: { n: 20 }, basket: 250, goalYear: '2027', goalPlan: { goal: 0 }, received: 39000, forecast: 39500, spentMonth: 0, stockLow: [{ name: 'Film 5 %' }] });
  assert.match(some[0].title, /Franchise de TVA/);
  assert.ok(some.some((a) => /objectif 2027/.test(a.title)));
  assert.ok(some.some((a) => /environ 500\s€/.test(a.text)));
});

test('the book of receipts: an invoice without an appointment counts once validated, never twice', async () => {
  const e = make();
  const span = { from: at('2026-12-01', '00:00'), to: at('2027-01-01', '00:00'), now: NOW };
  const total = async () => (await db(e, 'recettes', span)).total;
  const inv = async (data, abby) => {
    const r = await db(e, 'invoice/save', { data, now: NOW });
    assert.ok(r.ok, r.error);
    if (abby) await db(e, 'invoice/abby', { id: r.id, abby, now: NOW });
    return r;
  };
  const lines = [{ label: 'Covering toit', detail: '', qty: 1, unit: 300 }];
  // a draft: nothing yet
  await inv({ first: 'Paul', last: 'A', email: 'paul@example.com', lines, discount: 0, payments: [{ how: 'virement', amount: 300, date: '2026-12-10' }] });
  assert.equal(await total(), 0);
  await inv({ first: 'Rose', last: 'B', email: 'rose@example.com', lines, discount: 50, payments: [{ how: 'virement', amount: 100, date: '2026-12-10' }] }, { id: 'a1', number: 'F-2026-001', finalizedAt: at('2026-12-09') });
  assert.equal(await total(), 100);
  // paid in Abby, its payments not written here: the rest on that day
  await inv({ first: 'Zoé', last: 'C', email: 'zoe@example.com', lines, discount: 0, payments: [] }, { id: 'a2', number: 'F-2026-002', finalizedAt: at('2026-12-09'), paid: true, paidAt: at('2026-12-12') });
  assert.equal(await total(), 400);
  // cancelled: nothing
  await inv({ first: 'Ali', last: 'D', email: 'ali@example.com', lines, discount: 0, payments: [{ how: 'especes', amount: 300, date: '2026-12-11' }] }, { id: 'a3', number: 'F-2026-003', cancelled: true });
  assert.equal(await total(), 400);
  // the same money already noted on the client's appointment: once
  await book(e, 'cs_dup', '2026-12-15', [{ label: 'Covering toit', price: 300 }], { email: 'max@example.com' });
  await db(e, 'booking/payment', { session: 'cs_dup', amount: 300, how: 'tpe', now: at('2026-12-15') });
  assert.equal(await total(), 700);
  await inv({ first: 'Max', last: 'E', email: 'max@example.com', lines, discount: 0, payments: [{ how: 'tpe', amount: 300, date: '2026-12-15' }] }, { id: 'a4', number: 'F-2026-004' });
  assert.equal(await total(), 700);
  const { rows } = await db(e, 'recettes', span);
  assert.ok(rows.some((r) => /^Facture F-2026-001 — Covering toit$/.test(r.what) && r.how === 'virement' && r.who === 'Rose B'));
});

test('the expenses: written, changed, refused, the regular ones by themselves, the receipt kept', async () => {
  const e = make();
  const save = (v, now = NOW) => db(e, 'gestion/expense/save', { date: '2026-12-20', now, ...v });
  const a = await save({ amount: 45.9, label: 'Essence' });
  assert.deepEqual([a.ok, a.cat], [true, 'vehicule']);
  // the button touched twice
  assert.equal((await save({ amount: 45.9, label: 'Essence' }, NOW + 3000)).id, a.id);
  assert.equal((await save({ amount: 0, label: 'x' })).ok, false);
  assert.equal((await save({ amount: 12, label: '' })).ok, false);
  assert.match((await save({ amount: 300, label: 'Cotisations URSSAF' })).error, /déjà comptées/);
  assert.ok((await save({ id: a.id, amount: 50, label: 'Essence', cat: 'vehicule' })).ok);
  // the receipt: a picture only, gone with its expense
  const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0]).toString('base64');
  assert.equal((await db(e, 'gestion/expense/file', { id: a.id, type: 'text/html', data: jpg })).ok, false);
  assert.ok((await db(e, 'gestion/expense/file', { id: a.id, type: 'image/jpeg', data: jpg, now: NOW })).ok);
  assert.equal((await db(e, 'gestion/expense', { id: a.id })).expense.ticket, 1);
  // a rent since October: three days written at once, no more the next time, a stop that holds
  const p = await db(e, 'gestion/plan/save', { label: 'Loyer', amount: 650, every: 'mois', starts: '2026-10-05', now: NOW });
  assert.equal(p.written, 3);
  let list = await db(e, 'gestion/expenses', { from: '2026-01-01', to: '2026-12-31', now: NOW });
  assert.equal(list.rows.filter((r) => r.label === 'Loyer').length, 3);
  assert.equal(list.total, 2000);
  assert.equal(list.byCat.local, 1950);
  const id = list.plans[0].id;
  assert.ok((await db(e, 'gestion/plan/change', { id, amount: 700 })).ok);
  list = await db(e, 'gestion/expenses', { from: '2027-01-01', to: '2027-01-31', now: at('2027-01-06') });
  assert.deepEqual(list.rows.map((r) => [r.date, r.amount]), [['2027-01-05', 700]]);
  await db(e, 'gestion/plan/change', { id, stop: true, now: at('2027-01-06') });
  assert.equal((await db(e, 'gestion/expenses', { from: '2027-02-01', to: '2027-02-28', now: at('2027-02-20') })).rows.length, 0);
  // taken up again: the months of the pause stay empty
  await db(e, 'gestion/plan/change', { id, restart: true, now: at('2027-03-20') });
  const later = await db(e, 'gestion/expenses', { from: '2027-02-01', to: '2027-04-30', now: at('2027-04-08') });
  assert.deepEqual(later.rows.map((r) => r.date), ['2027-04-05']);
  assert.ok((await db(e, 'gestion/expense/delete', { id: a.id })).ok);
  assert.equal((await db(e, 'gestion/expense', { id: a.id })).expense, null);
});

test('the year: received − spent − contributions, the appointments not settled, the month to declare', async () => {
  const e = make();
  await book(e, 'cs_a', '2026-11-10', [{ label: 'Vitres teintées — Complet', price: 1000 }]);
  await db(e, 'booking/payment', { session: 'cs_a', amount: 1000, how: 'tpe', now: at('2026-11-10') });
  await book(e, 'cs_b', '2026-12-10', [{ label: 'Feux teintés', price: 400 }]);
  await db(e, 'booking/payment', { session: 'cs_b', amount: 100, how: 'especes', now: at('2026-12-10') });
  await book(e, 'cs_c', '2026-12-29', [{ label: 'Detailing', price: 600 }]);
  await db(e, 'gestion/expense/save', { amount: 200, label: 'Film', date: '2026-12-02', now: NOW });
  await db(e, 'gestion/settings', { set: { outside: { 2026: 5000 }, goals: { 2027: 40000 } } });
  const o = await db(e, 'gestion/overview', { now: NOW });
  assert.equal(o.ca, 1100);
  assert.equal(o.out, 200);
  assert.equal(o.received, 6100);
  assert.equal(o.booked, 600);
  assert.equal(o.dues, dueOn(1100, DEFAULTS).total);
  assert.deepEqual([o.month.ca, o.month.out, o.month.booked], [100, 200, 600]);
  assert.deepEqual([o.unpaid.n, o.unpaid.total], [1, 300]);
  assert.ok(o.forecast >= 6700);
  // (in December the goal to set is the next year's)
  assert.equal(o.goalYear, '2027');
  assert.equal(o.goalPlan.goal, 40000);
  assert.equal(o.deadlines[0].key, 'urssaf-2026-11');
  assert.equal(o.deadlines[0].days, 9);
  // the declaration: not before the month is over; what changes afterwards is seen
  assert.equal((await db(e, 'gestion/urssaf/done', { period: '2026-12', ca: 100, amount: 22, now: NOW })).ok, false);
  assert.ok((await db(e, 'gestion/urssaf/done', { period: '2026-11', ca: 1000, amount: 220, now: NOW })).ok);
  const u = await db(e, 'gestion/urssaf', { now: NOW });
  const nov = u.periods.find((p) => p.key === '2026-11');
  assert.deepEqual([nov.ca, nov.done.ca, nov.due], [1000, 1000, '2026-12-31']);
  assert.equal(u.received, 6100);
  assert.ok(!(await db(e, 'gestion/deadlines', { now: NOW })).rows.some((d) => d.key === 'urssaf-2026-11'));
  // another year, empty: nothing breaks
  const next = await db(e, 'gestion/overview', { year: '2027', now: NOW });
  assert.deepEqual([next.ca, next.booked, next.month], [0, 0, null]);
});

test('the clients to contact again: never one who refused, who comes soon, or contacted lately', async () => {
  const e = make();
  const glass = [{ label: 'Vitres teintées — 3/4 arrière', price: 250 }];
  await book(e, 'cs_1', '2026-11-01', glass, { email: 'feux@example.com' });
  await book(e, 'cs_2', '2026-11-01', [...glass, { label: 'Feux teintés', price: 100 }], { email: 'tout@example.com' });
  await book(e, 'cs_3', '2026-11-01', glass, { email: 'stop@example.com' });
  await book(e, 'cs_4', '2026-11-01', glass, { email: 'revient@example.com' });
  await book(e, 'cs_5', '2027-01-15', glass, { email: 'revient@example.com', now: NOW - DAY });
  await book(e, 'cs_6', '2026-01-10', glass, { email: 'an@example.com' });
  await book(e, 'cs_7', '2026-04-10', glass, { email: 'mois@example.com' });
  const db1 = e.ATELIER.db;
  db1.prepare("UPDATE clients SET news_off = 1 WHERE email = 'stop@example.com'").run();
  const list = async () => Object.fromEntries((await db(e, 'gestion/relances', { now: NOW })).rows.map((r) => [r.email, r]));
  const r = await list();
  assert.deepEqual(Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v.kind])), { 'feux@example.com': 'feux', 'an@example.com': 'an', 'mois@example.com': 'revoir' });
  assert.ok((await db(e, 'gestion/touch', { client: r['feux@example.com'].id, kind: 'fait', now: NOW })).ok);
  assert.equal((await list())['feux@example.com'], undefined);
});

test('the stock: used, received (its price in the expenses), the alert', async () => {
  const e = make();
  const { id } = await db(e, 'gestion/stock/save', { name: 'Film 5 %', kind: 'films', unit: 'm', qty: 8, low: 5, per_job: 2.5, supplier: '3M', now: NOW });
  let m = await db(e, 'gestion/stock/move', { id, delta: -2.5, now: NOW });
  assert.deepEqual([m.qty, m.low], [5.5, false]);
  m = await db(e, 'gestion/stock/move', { id, delta: -2.5, now: NOW });
  assert.deepEqual([m.qty, m.low], [3, true]);
  // never below zero
  assert.equal((await db(e, 'gestion/stock/move', { id, delta: -10, now: NOW })).qty, 0);
  m = await db(e, 'gestion/stock/move', { id, delta: 30, paid: 360, now: NOW });
  assert.deepEqual([m.qty, m.spent], [30, 360]);
  const s = await db(e, 'gestion/stock', { now: NOW });
  assert.equal(s.items[0].cost, 12);
  assert.equal(s.value, 360);
  const x = (await db(e, 'gestion/expenses', { from: '2026-12-22', to: '2026-12-22', now: NOW })).rows[0];
  assert.deepEqual([x.label, x.cat, x.amount], ['Film 5 % (30 m)', 'films', 360]);
  assert.deepEqual((await db(e, 'gestion/find', { q: 'film' })).stock.map((k) => k.name), ['Film 5 %']);
});

test('the morning: each deadline and each low stock said once, the brief only when asked for', async () => {
  const e = make();
  await db(e, 'gestion/stock/save', { name: 'Film 5 %', qty: 2, low: 5, now: NOW });
  await db(e, 'gestion/plan/save', { label: 'Assurance', amount: 68, every: 'mois', starts: '2026-12-24', now: NOW });
  const day24 = at('2026-12-24', '08:00');
  let r = await db(e, 'gestion/morning', { now: day24 });
  assert.equal(r.written, 1);
  assert.deepEqual(r.say.map((s) => s.title), ['Échéance dans 7 jours', 'Stock bas']);
  assert.equal(r.brief, null);
  r = await db(e, 'gestion/morning', { now: day24 + 60000 });
  assert.deepEqual(r.say, []);
  assert.deepEqual((await db(e, 'gestion/morning', { now: at('2026-12-25', '08:00') })).say, []);
  assert.deepEqual((await db(e, 'gestion/morning', { now: at('2026-12-30', '08:00') })).say.map((s) => s.title), ['Échéance demain']);
  await db(e, 'gestion/settings', { set: { brief: true, alerts: false } });
  r = await db(e, 'gestion/morning', { now: at('2027-01-04', '08:00') });
  assert.deepEqual(r.say, []);
  assert.equal(r.brief.cars, 0);
  assert.equal((await db(e, 'gestion/morning', { now: at('2027-01-04', '09:00') })).brief, null);
});

test('Stripe: the month’s fees written once, on its last day; the month going on waits', async () => {
  const e = make();
  assert.equal((await stripeFeesOf(e, '2026-12', NOW)).ok, false);
  const r = await stripeFeesOf(e, '2026-11', NOW);
  assert.ok(r.ok && r.amount > 0);
  assert.equal((await stripeFeesOf(e, '2026-11', NOW)).same, true);
  const { rows } = await db(e, 'gestion/expenses', { from: '2026-11-01', to: '2026-11-30', now: NOW });
  assert.deepEqual(rows.map((x) => [x.date, x.cat, x.label]), [['2026-11-30', 'banque', 'Frais Stripe — novembre 2026']]);
  // the 1st of the month: by itself
  assert.ok((await gestionMorning(e, at('2027-01-01', '08:00'))).stripe.ok);
  assert.equal((await gestionMorning({ ...e, STRIPE_SECRET_KEY: '' }, at('2027-02-01', '08:00'))).stripe.ok, false);
});

test('a receipt read by Claude: only with the key; what cannot be read is said, never invented', async () => {
  const ask = { data: '/9j/4A==', type: 'image/jpeg' };
  assert.match((await readTicket({}, ask)).error, /clé Claude/);
  const calls = [];
  const answer = (o, stop = 'end_turn') => ({
    fetch: async (url, init) => {
      calls.push({ url: String(url), body: JSON.parse(init.body) });
      return new Response(JSON.stringify({ id: 'm', type: 'message', role: 'assistant', model: 'x', content: [{ type: 'text', text: typeof o === 'string' ? o : JSON.stringify(o) }], stop_reason: stop, usage: { input_tokens: 1, output_tokens: 1 } }), { headers: { 'content-type': 'application/json' } });
    },
  });
  const key = { ANTHROPIC_API_KEY: 'sk-ant-test' };
  const r = await readTicket(key, ask, answer({ lisible: true, montant: 62.4, date: '2026-12-17', fournisseur: 'TotalEnergies', achat: 'Gazole', categorie: 'vehicule' }));
  assert.deepEqual(r, { ok: true, sure: true, amount: 62.4, date: '2026-12-17', supplier: 'TotalEnergies', label: 'Gazole', cat: 'vehicule' });
  assert.match(calls[0].url, /^https:\/\/api\.anthropic\.com\//);
  assert.equal(calls[0].body.messages[0].content[0].source.data, ask.data);
  assert.equal(calls[0].body.output_config.format.type, 'json_schema');
  assert.equal((await readTicket(key, ask, answer({ lisible: false, montant: 0, date: '', fournisseur: '', achat: '', categorie: 'divers' }))).ok, false);
  const quiet = console.error;
  console.error = () => {};
  assert.equal((await readTicket(key, ask, answer('pas du json'))).ok, false);
  assert.equal((await readTicket(key, ask, answer('', 'refusal'))).ok, false);
  console.error = quiet;
});

test('the pages: signed in only, every one drawn, what is typed made harmless', async () => {
  const pages = ['/atelier/gestion', '/atelier/depenses', '/atelier/urssaf', '/atelier/echeances', '/atelier/stock', '/atelier/relances', '/atelier/briefing', '/atelier/recettes'];
  for (const p of [...pages, '/atelier/depenses.csv', '/atelier/depenses/1/ticket']) assert.equal(where(await go(p)).pathname, '/atelier/connexion', p);
  await go('/atelier/connexion/code', { method: 'POST' });
  const code = mails.at(-1).subject.match(/(\d{6})$/)[1];
  cookie = (await go('/atelier/connexion', { method: 'POST', form: { code } })).headers.get('set-cookie').split(';')[0];
  // empty, then with data
  const draw = async (list) => {
    for (const p of list) {
      const res = await go(p);
      const html = await res.text();
      assert.equal(res.status, 200, p);
      assert.ok(!/undefined|NaN|\[object/.test(html), `${p} : ${html.match(/.{60}(undefined|NaN|\[object).{40}/)?.[0]}`);
    }
  };
  await draw(['/atelier', ...pages]);
  const today = utcToZoned(Date.now(), TZ).date;
  const post = async (path, form) => where(await go(path, { method: 'POST', form }));
  let to = await post('/atelier/depenses', { vite: '45,90 essence' });
  assert.match(to.searchParams.get('ok'), /45,90\s€, véhicule et carburant/);
  to = await post('/atelier/depenses', { vite: 'rien' });
  assert.match(to.searchParams.get('err'), /montant/);
  await post('/atelier/depenses', { montant: '12', label: '<script>alert(1)</script>', supplier: '=1+1', date: today });
  let html = await (await go('/atelier/depenses')).text();
  assert.ok(html.includes('&lt;script&gt;alert(1)') && !html.includes('<script>alert(1)'));
  const csv = await (await go('/atelier/depenses.csv')).text();
  assert.match(csv, /'=1\+1/);
  assert.match(csv, /45,90/);
  // the photo of the receipt goes with the form, and comes back
  const fd = new FormData();
  fd.append('vite', '19,99 lames');
  fd.append('ticket', new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2])], 'ticket.jpg', { type: 'image/jpeg' }));
  await go('/atelier/depenses', { method: 'POST', body: fd });
  const id = (await db(env, 'gestion/expenses', { q: 'lames', now: Date.now() })).rows[0].id;
  const img = await go(`/atelier/depenses/${id}/ticket`);
  assert.deepEqual([img.status, img.headers.get('content-type'), (await img.arrayBuffer()).byteLength], [200, 'image/jpeg', 6]);
  assert.match(await (await go(`/atelier/depenses/${id}`)).text(), /19,99/);
  assert.equal(where(await go('/atelier/depenses/9999')).searchParams.get('err'), 'Dépense introuvable.');
  // a regular expense, the goal, the settings, a deadline, the stock
  assert.match((await post('/atelier/depenses/fixes', { label: 'Loyer', montant: '650', every: 'mois', starts: addDays(today, 3) })).searchParams.get('ok'), /toute seule/);
  const year = String(Number(today.slice(0, 4)) + 1);
  to = await post('/atelier/gestion/objectif', { annee: year, objectif: '60 000', semaines: '46' });
  assert.equal(to.searchParams.get('annee'), year);
  html = await (await go(`/atelier/gestion?annee=${year}`)).text();
  assert.match(html, /5\s000\s€<\/b><small>à encaisser par mois/);
  assert.match(html, /dépasse le seuil de TVA/);
  await post('/atelier/urssaf/reglages', { freq: 'trimestre', vl: '1.7', outside: '12 500', social: '21,2', cfp: '0,3', cma: '0,48' });
  const { settings } = await db(env, 'gestion/settings');
  assert.deepEqual([settings.ready, settings.freq, settings.vl, settings.outside[today.slice(0, 4)], settings.goals[year]], [true, 'trimestre', 1.7, 12500, 60000]);
  await post('/atelier/echeances', { title: 'Contrôle technique', date: addDays(today, 10), every: 'an' });
  await post('/atelier/stock', { name: 'Film 15 %', qty: '18', low: '6', per_job: '2,5', unit: 'm' });
  html = await (await go('/atelier/stock')).text();
  assert.match(html, /encore 7 voitures/);
  await draw(['/atelier', ...pages, '/atelier/depenses?annee=2026', '/atelier/depenses?q=film', '/atelier/gestion?annee=2020', '/atelier/plus']);
  // the search: an expense, a product, a page by its name
  const found = await (await go('/atelier/recherche?q=stock&json=1')).json();
  assert.ok(found.groups.some(([t, l]) => t === 'Aller à' && l.some(([h]) => h === '/atelier/stock')));
  const film = await (await go('/atelier/recherche?q=film&json=1')).json();
  assert.ok(film.groups.some(([t]) => t === 'Stock'));
});

test('« Écrire » from the list: the new models, how to refuse them, the client out of the list', async () => {
  await book(env, 'cs_w', addDays(utcToZoned(Date.now(), TZ).date, -40), [{ label: 'Vitres teintées — Complet', price: 320 }], { email: 'ecrire@example.com', first: 'Nora' });
  const find = async () => (await db(env, 'gestion/relances', { now: Date.now() })).rows.find((r) => r.email === 'ecrire@example.com');
  const c = await find();
  assert.equal(c.kind, 'feux');
  const html = await (await go('/atelier/relances')).text();
  assert.ok(html.includes(`/atelier/clients/${c.id}/ecrire?modele=feux`));
  for (const m of ['feux', 'vitres', 'nouvelles']) assert.match(await (await go(`/atelier/clients/${c.id}/ecrire?modele=${m}`)).text(), /répondez simplement « stop »/);
  const n = mails.length;
  const fd = new FormData();
  for (const [k, v] of Object.entries({ modele: 'feux', objet: 'Vos feux', message: 'Bonjour Nora', envoi: 'envoyer' })) fd.append(k, v);
  await go(`/atelier/clients/${c.id}/ecrire`, { method: 'POST', body: fd });
  assert.equal(mails.length, n + 1);
  assert.equal(await find(), undefined);
});
