// The forecast of a year in the self-employed regime (docs/ATELIER.md, « Prévisionnel »): the scale
// against the official minimums, what comes from the workshop and from the SARL, the payments, the
// adjustment, and the pages in the middle of 2027. Nothing leaves.
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import worker from '../worker.js';
import { Atelier, db } from '../store.js';
import { addDays, zonedToUtc } from '../schedule.js';
import { installFakes } from './fakes.mjs';
import { fakeDO } from './fake-do.mjs';
import { fakeStats } from './fake-stats.mjs';
import { round2, DEFAULTS, settingsOf, dueOn, legalDeadlines, gauges, limitsOf, debtOf, debtPays, splitDebt } from '../gestion.js';
import { tnsDues, tiYear, paymentsOf, isTi, isStart, tiOn, passOf, partOf, flatDues } from '../previsionnel.js';

const TZ = 'Europe/Paris';
const SELF = 'https://reservation.solarcar37.fr';
const CAR = 'contact.solarcar37@gmail.com';
const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const make = () => {
  const env = {
    ALLOWED_ORIGINS: 'https://www.solarcar37.fr',
    CALENDAR_WRITE: CAR,
    CALENDARS_BUSY: CAR,
    GOOGLE_SERVICE_ACCOUNT: JSON.stringify({ client_email: 'booking@x.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }), token_uri: 'https://oauth2.googleapis.com/token' }),
    STRIPE_SECRET_KEY: 'sk_test_x',
    RESEND_API_KEY: 're_test',
    NOTIFY_TO: CAR,
    MAIL_CLIENTS: '0',
    STATS: fakeStats(),
    ATELIER: fakeDO(Atelier, () => env),
    ATELIER_SECRET: 'secret-de-test',
  };
  return env;
};
const { mails } = installFakes({ CAR, HOME: 'home@x.fr', PERSO: 'perso@x.fr' });
const at = (date, time = '10:00') => zonedToUtc(date, time, TZ);
let n = 0;
/** a car done and paid that day */
const paid = async (e, date, price) => {
  const session = `cs_p${++n}`;
  await db(e, 'booking/add', { now: at(addDays(date, -5)), session, date, time: '09:00', minutes: 120, items: [{ label: 'Vitres teintées', price }], total: price, paid: 0, customer: { firstName: 'Léa', lastName: `Essai ${n}`, email: `c${n}@example.com`, phone: `06000000${n + 10}` }, vehicle: 'Clio' });
  await db(e, 'booking/payment', { session, amount: price, how: 'tpe', now: at(date) });
};
const st = settingsOf({ regime: 'ti', tiFrom: '2026-09-01' });
const sum = (list) => Math.round(list.reduce((a, p) => a + p.amount, 0) * 100) / 100;

test('the scale: the official minimums of 2026, then each line on its own base', () => {
  // urssaf.fr, « cotisations minimales » 2026: 967 €, 96 €, 72 €, and 139 € for the training
  const low = Object.fromEntries(tnsDues(0, 2026).lines);
  assert.deepEqual([low['Retraite de base'], low['Indemnités journalières'], low['Invalidité-décès'], low['Formation professionnelle'], low['CSG-CRDS'], low['Retraite complémentaire']], [967, 96, 72, 139, 0, 0]);
  // at the ceiling: 17,87 %, 8,1 %, 6 % (between 4 % at 60 % and 6,5 % at 110 %), 0,5 %, 1,3 %, 0, 9,7 %
  const p = passOf(2026);
  assert.deepEqual(tnsDues(p, 2026).lines.map(([, v]) => v), [8588, 3893, 2884, 240, 625, 0, 4662, 139]);
  // above it: 0,72 % and 9,1 % on the rest
  const two = Object.fromEntries(tnsDues(2 * p, 2026).lines);
  assert.equal(two['Retraite de base'], Math.round(p * 0.1787 + p * 0.0072));
  assert.equal(two['Retraite complémentaire'], Math.round(p * 0.081 + p * 0.091));
  assert.equal(two['Allocations familiales'], Math.round(2 * p * 0.031));
  assert.equal(passOf(2027), 48900);
  // more income never costs less
  for (let b = 0, was = 0; b < 200000; b += 2500) {
    const t = tnsDues(b, 2027).total;
    assert.ok(t >= was, `${b}`);
    was = t;
  }
});

test('the year of the change: the flat base of a beginning, in proportion to its days', () => {
  // bpifrance-creation.fr: 3 473 € for the whole of 2026, the training contribution apart
  assert.equal(flatDues(2026).total - flatDues(2026).cfp, 3473);
  assert.deepEqual([isTi(st, 2025), isTi(st, 2026), isStart(st, 2026), isStart(st, 2027), tiOn(st, '2026-08-31'), tiOn(st, '2026-09-01')], [false, true, true, false, false, true]);
  assert.equal(partOf(st, 2026), 122 / 365);
  assert.equal(partOf(settingsOf({ regime: 'ti', tiFrom: '2028-12-31' }), 2028), 1 / 366);
  assert.deepEqual([partOf(st, 2027), partOf(settingsOf({ regime: 'ti', tiFrom: '2027-01-01' }), 2027)], [1, 1]);
  // the daily allowances and the training contribution stay whole, the rest follows the days
  const f = flatDues(2026, 122 / 365);
  assert.deepEqual([f.lines[3][1], f.lines[7][1], f.lines[0][1], f.total], [96, 139, Math.round(((0.19 * 48060 * 122) / 365) * 0.1787), 1363]);
  // the setting of before (a year) becomes its 1 January; none without a date
  assert.deepEqual([settingsOf({ regime: 'ti', tiYear: 2027 }).tiFrom, 'tiYear' in settingsOf({ tiYear: 2027 }), isTi(settingsOf({ regime: 'ti' }), 2027), settingsOf(null).regime], ['2027-01-01', false, false, 'micro']);
});

test('goods sold and services: each its allowance, each its thresholds', () => {
  const mixed = tiYear(st, 2027, { ca: 45000, out: 0, goods: 2 / 3 });
  assert.equal(mixed.own, 30000 * 0.29 + 15000 * 0.5);
  assert.ok(mixed.total < tiYear(st, 2027, { ca: 45000, out: 0 }).total);
  assert.equal(tiYear(st, 2027, { ca: 1000, out: 0, goods: 0.5 }).own, 1000 * 0.5 - 355 + 500 - 305); // 305 € at least each
  assert.equal(tiYear({ ...st, tiBase: 'reel' }, 2027, { ca: 45000, out: 15000, goods: 1 }).own, 30000);
  assert.deepEqual([limitsOf(2027).vat, limitsOf(2027, 2 / 3).vat, limitsOf(2027, 0.2).vat, limitsOf(2027, 1).micro], [37500, 85000, 46875, 203100]);
  const g = (goods) => gauges(2027, 30000, 50000, goods).slice(0, 1).map((x) => [x.label, x.value, x.max, x.state])[0];
  assert.deepEqual([g(0), g(2 / 3), g(0.2)], [['Franchise de TVA', 30000, 37500, 'soon'], ['Franchise de TVA', 30000, 85000, 'ok'], ['Franchise de TVA (prestations)', 24000, 37500, 'soon']]);
});

test('the year: the workshop at the flat rate or on its profit, the SARL beside it', () => {
  const flat = tiYear(st, 2027, { ca: 45000, out: 15000 });
  assert.deepEqual([flat.own, flat.base, flat.mine === flat.total], [22500, 22500, true]);
  const real = tiYear({ ...st, tiBase: 'reel' }, 2027, { ca: 45000, out: 15000 });
  assert.deepEqual([real.own, real.base], [30000, 22200]);
  // the pay of the SARL has its 26 % off, and each one bears its part
  const both = tiYear(st, 2027, { ca: 45000, out: 15000, sarl: 20000 });
  assert.equal(both.base, 22500 + 14800);
  assert.equal(both.mine, Math.round((both.total * 22500) / 37300));
  // nothing earned: the minimums all the same; a loss is not a negative income
  assert.equal(tiYear({ ...st, tiBase: 'reel' }, 2027, { ca: 1000, out: 9000 }).base, 0);
  assert.ok(tiYear(st, 2027, { ca: 0, out: 0 }).total > 1200);
  assert.equal(tiYear(st, 2027, { ca: 0, out: 0 }).rate, 0);
  // the allowance has a floor (1,76 % of the ceiling) but never more than the income
  assert.equal(tiYear({ ...st, tiBase: 'reel' }, 2027, { ca: 500, out: 0 }).base, 0);
});

test('the payments: the year to the euro, the 5th or the 20th, the amount of the Urssaf from its month', () => {
  const y = tiYear(st, 2027, { ca: 45000, out: 15000 });
  const pays = paymentsOf(st, 2027, y);
  assert.equal(pays.length, 12);
  assert.equal(sum(pays), y.total);
  assert.deepEqual([pays[0].date, pays[11].date], ['2027-01-05', '2027-12-05']);
  assert.equal(pays[10].amount - pays[9].amount, y.cfp); // the training contribution, in November
  assert.equal(paymentsOf({ ...st, tiDay: 20 }, 2027, y)[3].date, '2027-04-20');
  const quarters = paymentsOf({ ...st, tiPay: 'trimestre', tiDay: 20 }, 2027, y);
  assert.deepEqual(quarters.map((p) => p.date), ['2027-02-05', '2027-05-05', '2027-08-05', '2027-11-05']);
  assert.equal(sum(quarters), y.total);
  const known = paymentsOf({ ...st, calls: { '2027-04': 310, '2027-09': 280.5, '2026-12': 9, '2027-11': 0 } }, 2027, y);
  assert.deepEqual([known[2].called, known[3].amount, known[4].amount, known[5].called, known[8].amount, known[11].amount], [false, 310, 310, false, 280.5, 280.5]);
  // an amount of January to May: the rest of the year, from June, makes up the total
  const winter = paymentsOf({ ...st, calls: { '2027-01': 310 } }, 2027, y);
  assert.deepEqual([winter[4].amount, winter[5].amount, sum(winter)], [310, Math.floor((y.total - y.cfp - 1550) / 7), y.total]);
  // until the return of April, the payments follow the income of two years before
  const was = tiYear(st, 2027, { ca: 20000, out: 0 });
  const two = paymentsOf(st, 2027, y, was.total - was.cfp);
  assert.equal(two[0].amount, Math.floor((was.total - was.cfp) / 12));
  assert.ok(two[5].amount > two[4].amount * 2 && two[4].amount === two[0].amount);
  assert.equal(sum(two), y.total);
  // already paid more than the year is worth: nothing more is asked, but the training contribution
  const high = paymentsOf(st, 2027, tiYear(st, 2027, { ca: 5000, out: 0 }), 30000);
  assert.deepEqual([high[0].amount, high[6].amount, high[10].amount], [2500, 0, y.cfp]);
});

test('the deadlines: the amount of the change until it is paid, no more month to declare', () => {
  const pays = paymentsOf(st, 2027, tiYear(st, 2027, { ca: 45000, out: 0 }));
  const own = settingsOf({ regime: 'ti', tiFrom: '2026-09-01', owed: { 2026: { amount: 1363, by: '2026-12-18' } } });
  const keys = (today, s = own) => legalDeadlines(today, s, {}, pays).map((d) => d.key);
  const now = keys('2026-12-22');
  assert.ok(['du-2026', 'arret-2026', 'cotis-2027-01', 'estimer-2027'].every((k) => now.includes(k)));
  assert.ok(!now.some((k) => k.startsWith('urssaf-') || k === 'estimer-2026'));
  assert.ok(keys('2027-03-15').includes('du-2026')); // three months later, still there
  assert.ok(!keys('2026-12-22', { ...own, owed: { 2026: { amount: 1363, by: '2026-12-18', paid: '2026-12-22' } } }).includes('du-2026'));
  const later = keys('2027-07-10');
  assert.ok(later.includes('cotis-2027-08') && !later.some((k) => k.startsWith('urssaf-')));
  assert.match(legalDeadlines('2027-01-02', st, {}).find((d) => d.key === 'revenus-2027').note, /recalcule ensuite vos cotisations 2026/);
  const micro = legalDeadlines('2027-07-10', settingsOf({ regime: 'micro' }), {}).map((d) => d.key);
  assert.ok(micro.includes('urssaf-2027-06') && !micro.some((k) => k.startsWith('estimer')));
  // before the change, the months are still declared
  const soon = legalDeadlines('2026-12-22', settingsOf({ regime: 'ti', tiFrom: '2027-01-01' }), {}).map((d) => d.key);
  assert.ok(soon.includes('urssaf-2026-11') && soon.includes('urssaf-2026-12') && !soon.includes('du-2027'));
});

test('the workshop in December 2026, then in July 2027: what is due, asked, to adjust', async () => {
  const e = make();
  for (let m = 1; m <= 12; m++) await paid(e, `2026-${String(m).padStart(2, '0')}-10`, m === 6 ? 4000 : 2000);
  const dec = at('2026-12-22');
  await db(e, 'gestion/settings', { set: { regime: 'ti', tiFrom: '2026-09-01', owed: { 2026: { amount: 1363, by: '2026-12-18', paid: '' } } } });
  // 18 000 € in micro-social until August, then the amount asked by the Urssaf, whatever is received
  let o = await db(e, 'gestion/overview', { now: dec });
  const micro = dueOn(18000, DEFAULTS).total;
  assert.deepEqual([o.ti.start.own, o.ti.start.before, o.ti.start.amount, o.ti.start.sure, o.ti.drift], [8000, 18000, 1363, true, null]);
  assert.ok(Math.abs(o.dues - micro - 1363) <= 8, `${o.dues}`); // (each month rounded to the euro)
  assert.equal(o.months[8].dues, Math.round((2000 * 1363) / 8000));
  assert.equal(o.months[7].dues, dueOn(2000, DEFAULTS).total);
  assert.match(o.advice[0].title, /1\s363\s€ à payer à l’URSSAF/);
  assert.equal(o.advice[0].tone, 'err');
  assert.ok(o.advice.some((a) => a.title === 'Votre prévisionnel 2027'));
  assert.equal(o.deadlines[0].key, 'du-2026');
  let f = await db(e, 'gestion/previsionnel', { year: '2026', now: dec });
  assert.deepEqual([f.dues, f.plan.ti.lines.reduce((a, [, v]) => a + v, 0), f.cases.length], [micro + 1363, 1363, 0]);
  assert.deepEqual([f.months[11].dues, f.months[9].dues, f.months[0].dues], [1363, 0, dueOn(2000, DEFAULTS).total]);
  assert.equal(f.plan.start.real, tiYear(st, 2026, { ca: 8000, out: 0 }).total);
  // the monthly backup follows the same cut
  assert.equal((await db(e, 'gestion/dues', { month: '2026-08', ca: 2000, now: dec })).dues, dueOn(2000, DEFAULTS).total);
  assert.equal((await db(e, 'gestion/dues', { month: '2026-10', ca: 2000, now: dec })).dues, Math.round((2000 * 1363) / 8000));
  // still to pay: said once a week, then no more once ticked
  const du = async (d) => (await db(e, 'gestion/morning', { now: at(d, '07:00') })).say.filter((x) => /annee=2026/.test(x.url)).map((x) => x.title);
  assert.deepEqual([await du('2026-12-23'), await du('2026-12-24'), await du('2026-12-25')], [['Date de paiement dépassée'], [], ['Date de paiement dépassée']]);
  assert.equal((await db(e, 'gestion/deadline/done', { key: 'du-2026', now: at('2026-12-26') })).ok, true);
  assert.deepEqual(await du('2027-01-05'), []);
  assert.deepEqual((await db(e, 'gestion/settings')).settings.owed[2026], { amount: 1363, by: '2026-12-18', paid: '2026-12-26' });
  o = await db(e, 'gestion/overview', { now: at('2026-12-27') });
  assert.ok(!o.advice.some((a) => /à payer à l’URSSAF/.test(a.title)) && !o.deadlines.some((d) => d.key === 'du-2026'));

  await db(e, 'gestion/settings', { set: { goals: { 2027: 26000 }, ti: { 2027: { out: 6000, sarl: 0 } } } });
  // the next year is the one proposed at the end of this one, with the shape of its seasons
  f = await db(e, 'gestion/previsionnel', { now: dec });
  assert.deepEqual([f.year, f.plan.ca, f.plan.out, f.plan.ti.base, f.shaped], ['2027', 26000, 6000, 13000, true]);
  assert.deepEqual([f.months[0].ca, f.months[5].ca, f.months.some((m) => m.past)], [2000, 4000, false]);
  assert.equal(f.months.reduce((a, m) => a + m.dues, 0), f.plan.ti.total);
  assert.equal(f.months[11].sum, 26000 - 6000 - f.plan.ti.total);
  assert.equal(f.cases[1].rest, 26000 - 6000 - f.dues);
  assert.deepEqual([f.drift, f.services, f.was.ca, f.was.amount], [null, 0, 8000, 1363]);
  // the second year begins on the flat base, whatever was received
  const flat = flatDues(2027);
  assert.equal(f.plan.payments[0].amount, Math.floor((flat.total - flat.cfp) / 12));
  assert.equal(sum(f.plan.payments), f.plan.ti.total);
  o = await db(e, 'gestion/overview', { now: dec });
  assert.deepEqual([o.goalYear, o.goalPlan.rate, o.goalPlan.dues], ['2027', f.plan.ti.rate, Math.round((26000 * f.plan.ti.rate) / 100)]);
  // no month declared since the change; the one before it stays in memory
  let u = await db(e, 'gestion/urssaf', { now: dec });
  assert.deepEqual([u.periods[0].key, u.periods[0].open, u.plan.year], ['2026-08', false, '2026']);
  // six months of 2027 at twice the plan: more to pay after the return
  for (let m = 1; m <= 6; m++) await paid(e, `2027-0${m}-15`, 5000);
  const july = at('2027-07-10');
  u = await db(e, 'gestion/urssaf', { now: july });
  assert.ok(u.periods.length && u.periods.every((p) => p.key < '2026-09' && !p.open));
  o = await db(e, 'gestion/overview', { now: july });
  assert.equal(o.rate, f.plan.ti.rate);
  assert.equal(o.ti.next.date, '2027-08-05');
  assert.equal(o.ti.drift.asked, f.plan.ti.total);
  assert.ok(o.ti.drift.gap > 1000 && o.advice.some((a) => /cotisations en plus/.test(a.title)));
  f = await db(e, 'gestion/previsionnel', { year: '2027', now: july });
  assert.deepEqual([f.months[0].past, f.months[0].ca, f.months[6].past], [true, 5000, false]);
  // the schedule received counts instead of the estimate: the gap closes
  await db(e, 'gestion/settings', { set: { calls: { '2027-01': Math.round(o.ti.drift.total / 12), '2027-06': Math.round(o.ti.drift.total / 12) } } });
  const again = await db(e, 'gestion/overview', { now: july });
  assert.ok(Math.abs(again.ti.drift.gap) < 100 && !again.advice.some((a) => /cotisations en/.test(a.title)));
  assert.equal((await db(e, 'gestion/dues', { month: '2027-05', ca: 1000, now: july })).dues, Math.round(10 * f.plan.ti.rate));
  // the third year begins on the income of the year of the change, brought to a whole year
  const third = await db(e, 'gestion/previsionnel', { year: '2028', now: july });
  const was = tiYear(st, 2028, { ca: (8000 * 365) / 122, out: 0 });
  assert.equal(third.plan.payments[0].amount, Math.floor((was.total - was.cfp) / 12));
  // the eve of a payment: said once, never the day itself nor a week before
  const say = async (d) => (await db(e, 'gestion/morning', { now: at(d, '07:00') })).say.filter((x) => x.url === '/atelier/previsionnel').map((x) => x.title);
  assert.deepEqual([await say('2027-07-29'), await say('2027-08-04'), await say('2027-08-05')], [[], ['Prélèvement demain'], []]);
  // staying in the micro-social regime: everything as before
  await db(e, 'gestion/settings', { set: { regime: 'micro' } });
  o = await db(e, 'gestion/overview', { now: july });
  assert.deepEqual([o.rate, o.ti, o.periods[0].key], [21.98, null, '2027-07']);
});

test('the app opened after the change: nothing said of the real amount until the missing receipts are typed', async () => {
  const e = make();
  await paid(e, '2026-12-10', 1500);
  await db(e, 'gestion/settings', { set: { regime: 'ti', tiFrom: '2026-09-01' } });
  const read = async () => (await db(e, 'gestion/previsionnel', { year: '2026', now: at('2026-12-22') })).plan;
  let p = await read();
  assert.deepEqual([p.start.sure, p.start.noted, p.start.amount, p.payments, p.start.known >= '2026-12-05'], [false, false, 1363, [], true]);
  await db(e, 'gestion/settings', { set: { ti: { 2026: { outside: 9000 } }, owed: { 2026: { amount: 1400, by: '2026-12-30' } } } });
  p = await read();
  assert.deepEqual([p.start.sure, p.start.ca, p.ca, p.start.amount, p.ti.lines, p.payments[0].date], [true, 10500, 10500, 1400, [], '2026-12-30']);
  // (the same money typed for the whole year is not counted twice)
  await db(e, 'gestion/settings', { set: { outside: { 2026: 12000 } } });
  assert.equal((await read()).ca, 13500);
});

test('the settings handed over once: written, never twice, never over an amount paid', async () => {
  const lines = [];
  const log = console.log;
  console.log = (...a) => lines.push(a.join(' '));
  try {
    const seed = (id, amount) => JSON.stringify({ id, set: { regime: 'ti', tiFrom: '2026-10-01', owed: { 2026: { amount, by: '2026-12-15', paid: '' } }, ti: { 2027: { goods: 0.5 } } } });
    const env = make();
    env.GESTION_SEED = seed('essai-1', 1234);
    const read = async () => (await db(env, 'gestion/settings')).settings;
    let s = await read();
    assert.deepEqual([s.regime, s.tiFrom, s.owed[2026].amount, s.ti[2027].goods], ['ti', '2026-10-01', 1234, 0.5]);
    assert.ok(lines.some((l) => l === '[gestion] réglages remis essai-1') && !lines.some((l) => l.includes('1234')));
    // the object starts again on its database: the same text changes nothing, another one is read
    const { seedGestion } = await import('../gestion-store.js');
    const kept = { gestion: s, gestion_seed: 'essai-1' };
    const self = (text) => ({ env: { GESTION_SEED: text }, setting: (k, d = null) => kept[k] ?? d, set: (k, v) => (kept[k] = v) });
    seedGestion(self(seed('essai-1', 999)));
    assert.equal(kept.gestion.owed[2026].amount, 1234);
    kept.gestion = { ...kept.gestion, owed: { 2026: { ...kept.gestion.owed[2026], paid: '2026-12-20' } } };
    seedGestion(self(seed('essai-2', 999)));
    assert.deepEqual([kept.gestion.owed[2026].amount, kept.gestion_seed], [1234, 'essai-2']);
    seedGestion(self(''));
  } finally {
    console.log = log;
  }
});

test('a delay of payment: asked for, granted, paid month by month, its place in the treasury and the reminders', async () => {
  // three parts to the cent, the end of a month kept
  assert.deepEqual(splitDebt(1000, 3, '2027-01-31').map((p) => [p.date, p.amount]), [['2027-01-31', 333.33], ['2027-02-28', 333.33], ['2027-03-31', 333.34]]);
  assert.deepEqual([debtOf(undefined, '2026-12-22').state, debtOf({ amount: 10 }, '2026-12-22').state, debtPays({})], ['', '', []]);
  const e = make();
  await paid(e, '2026-10-10', 3000);
  await db(e, 'gestion/settings', { set: { regime: 'ti', tiFrom: '2026-09-01', goals: { 2027: 40000 }, owed: { 2026: { amount: 1363, by: '2026-12-20', paid: '' } } } });
  const now = at('2026-12-22');
  const debt = async (b, t = now) => db(e, 'gestion/debt', { year: '2026', now: t, ...b });
  const say = async (d) => (await db(e, 'gestion/morning', { now: at(d, '07:00') })).say.filter((x) => /annee=2026/.test(x.url)).map((x) => x.title);
  const dues = async (year, t = now) => (await db(e, 'gestion/previsionnel', { year, now: t })).months.map((m) => m.dues);
  assert.equal((await db(e, 'gestion/debt', { year: '2025', do: 'ask', now })).ok, false);
  const before = [await dues('2026'), await dues('2027')];
  // asked for: no more « date passed », the answer to look at once a week, no day in the treasury
  const { debt: d } = await debt({ do: 'ask' });
  assert.deepEqual([d.state, d.asked, d.ask, d.left], ['demande', '2026-12-22', '2026-12-29', 1363]);
  assert.deepEqual([await say('2026-12-23'), await say('2026-12-28'), await say('2026-12-29'), await say('2026-12-30'), await say('2027-01-05')], [[], [], ['À faire aujourd’hui'], [], ['À faire aujourd’hui']]);
  assert.equal(round2(before[0][11] - (await dues('2026'))[11]), 1363);
  assert.deepEqual(await dues('2027'), before[1]);
  // granted: the year keeps its amount, the payments are in the treasury of the months they leave
  const kept = (await db(e, 'gestion/previsionnel', { year: '2026', now })).dues;
  await debt({ do: 'plan', total: 1363, n: 4, first: '2027-01-15' });
  assert.equal((await db(e, 'gestion/previsionnel', { year: '2026', now })).dues, kept);
  assert.deepEqual((await dues('2027')).map((v, i) => round2(v - before[1][i])), [340.75, 340.75, 340.75, 340.75, 0, 0, 0, 0, 0, 0, 0, 0]);
  assert.equal((await dues('2026'))[11], round2(before[0][11] - 1363));
  const list = async (t) => (await db(e, 'gestion/deadlines', { now: at(t) })).rows.filter((x) => x.kind === 'mens').map((x) => [x.key, x.days]);
  assert.deepEqual(await list('2026-12-22'), [['mens-2026-1', 24]]);
  assert.deepEqual([await say('2027-01-08'), await say('2027-01-14'), await say('2027-01-15'), await say('2027-01-16'), await say('2027-01-17'), await say('2027-01-22')], [[], ['Mensualité demain'], [], ['Mensualité à payer, ou à cocher'], [], ['Mensualité à payer, ou à cocher']]);
  // (the one late stays, with the next one)
  assert.deepEqual(await list('2027-01-20'), [['mens-2026-1', -5], ['mens-2026-2', 26]]);
  assert.match((await db(e, 'gestion/overview', { now: at('2027-01-20') })).advice[0].title, /mensualité URSSAF en retard/);
  await db(e, 'gestion/deadline/done', { key: 'mens-2026-1', now: at('2027-01-20') });
  assert.deepEqual(await list('2027-01-20'), [['mens-2026-2', 26]]);
  assert.ok(!(await db(e, 'gestion/overview', { now: at('2027-01-20') })).advice.some((x) => /mensualité/.test(x.title)));
  assert.equal((await db(e, 'gestion/deadline/done', { key: 'mens-2026-9', now })).ok, false);
  // the last one paid settles all; taken back, it is the only one to pay again
  for (const i of [2, 3]) await debt({ do: 'tick', i });
  const end = (await debt({ do: 'tick', i: 4 }, at('2027-04-15'))).debt;
  assert.deepEqual([end.state, end.paid, end.left], ['paye', '2027-04-15', 0]);
  const back = (await debt({ do: 'unpay' })).debt;
  assert.deepEqual([back.state, back.left, back.done], ['accorde', 340.75, 3]);
  // settled at once: what was left leaves that day
  await debt({ do: 'tick', i: 3, undo: true });
  await debt({ do: 'pay' }, at('2027-02-20'));
  assert.deepEqual((await dues('2027')).slice(0, 5).map((v, i) => round2(v - before[1][i])), [340.75, 1022.25, 0, 0, 0]);
});

test('the pages, at the end of 2026 and in the middle of 2027', async () => {
  const env = make();
  const clock = Date.now;
  let cookie = '';
  const go = (path, form) => worker.fetch(new Request(`${SELF}${path}`, { method: form ? 'POST' : 'GET', body: form && new URLSearchParams(form), redirect: 'manual', headers: { origin: SELF, cookie } }), env);
  const to = async (path, form) => new URL((await go(path, form)).headers.get('location'), SELF);
  const signIn = async () => {
    await go('/atelier/connexion/code', {});
    cookie = (await go('/atelier/connexion', { code: mails.at(-1).subject.match(/(\d{6})$/)[1] })).headers.get('set-cookie').split(';')[0];
  };
  const read = async (path) => {
    const res = await go(path);
    const html = await res.text();
    assert.equal(res.status, 200, path);
    assert.ok(!/undefined|NaN|\[object|null/.test(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '')), path);
    return html.replace(/[\u00a0\u202f]/g, ' ');
  };
  try {
    Date.now = () => at('2026-12-22');
    assert.equal((await to('/atelier/previsionnel')).pathname, '/atelier/connexion');
    await signIn();
    await read('/atelier/previsionnel');
    assert.match(await read('/atelier/previsionnel?annee=2027'), /Micro-entreprise/);
    // self-employed since September: the day is needed, then the amount asked and its day
    assert.match((await to('/atelier/urssaf/reglages', { regime: 'ti', ti_date: '', freq: 'mois', vl: '0' })).searchParams.get('err'), /quel jour/);
    await go('/atelier/urssaf/reglages', { regime: 'ti', ti_date: '2026-09-01', freq: 'mois', vl: '0' });
    assert.match(await read('/atelier/previsionnel?annee=2026'), /Forfait estimé[\s\S]*1 363 €/);
    assert.match((await to('/atelier/previsionnel/du', { annee: '2026', paye: '1' })).searchParams.get('err'), /Notez d’abord/);
    assert.match((await to('/atelier/previsionnel/du', { annee: '2026', montant: '', date: '2026-12-18' })).searchParams.get('err'), /montant/);
    assert.match((await to('/atelier/previsionnel/du', { annee: '2026', montant: '1 363', date: '' })).searchParams.get('err'), /date limite/);
    await go('/atelier/previsionnel/du', { annee: '2026', montant: '1 363', date: '2026-12-18', outside: '' });
    assert.match(await read('/atelier/previsionnel?annee=2026'), /Date limite passée[\s\S]*en retard de 4 jours[\s\S]*C’est payé[\s\S]*Indiquez ce que vous avez encaissé hors de l’atelier/);
    await go('/atelier/previsionnel/du', { annee: '2026', montant: '1 363', date: '2026-12-18', outside: '20 000' });
    assert.match(await read('/atelier/previsionnel?annee=2026'), /de complément/);
    assert.match(await read('/atelier/urssaf'), /Date limite passée[\s\S]*Encaissé depuis le 1er septembre 2026/);
    assert.match(await read('/atelier/gestion'), /date limite passée depuis le 18 décembre/);
    assert.match(await read('/atelier'), /payer 1 363 € pour 2026 \(date passée\)/);
    assert.match(await read('/atelier/echeances'), /payer 1 363 € pour 2026[\s\S]*C’est payé/);
    assert.match(await read('/atelier/previsionnel?annee=2027'), /1 363 € à payer pour 2026/);
    assert.equal((await go('/atelier/previsionnel.csv?annee=2026')).status, 200);
    // a delay asked for, refused, asked for again, granted in six payments; one paid, then corrected
    const du = async (form) => { const q = (await to('/atelier/previsionnel/du', { annee: '2026', ...form })).searchParams; return (q.get('ok') || `! ${q.get('err')}`).replace(/[\u00a0\u202f]/g, ' '); };
    assert.match(await du({ demande: '1' }), /chaque semaine/);
    let page = await read('/atelier/previsionnel?annee=2026');
    assert.match(page, /Délai demandé[\s\S]*Demandé le 22 décembre[\s\S]*la somme reste due en entier[\s\S]*L’URSSAF a accepté/);
    assert.ok(!page.includes('Date limite passée'));
    assert.match(await read('/atelier'), /délai demandé, réponse à noter/);
    assert.match(await read('/atelier/gestion'), /Délai demandé pour 1 363 €/);
    assert.match(await read('/atelier/urssaf'), /Délai demandé/);
    assert.match(await read('/atelier/echeances'), /regarder la réponse à votre demande de délai \(1 363 €\)[\s\S]*Noter la réponse/);
    assert.match(await read('/atelier/previsionnel?annee=2027'), /Délai demandé, réponse attendue/);
    assert.match(await du({ refuse: '1' }), /à payer tout de suite/);
    assert.match(await read('/atelier/previsionnel?annee=2026'), /Date limite passée/);
    await du({ demande: '1' });
    assert.match(await du({ accorde: '1', total: '1363', nombre: '', premiere: '2027-01-10' }), /^! .*nombre/);
    assert.match(await du({ accorde: '1', total: '1363', nombre: '6', premiere: '' }), /^! .*première/);
    assert.match(await du({ accorde: '1', total: '1 363', nombre: '6', premiere: '2027-01-10' }), /227,16 € par mois jusqu’au 10 juin 2027/);
    page = await read('/atelier/previsionnel?annee=2026');
    assert.match(page, /Délai accordé[\s\S]*Reste à payer<\/small><b>1 363 €[\s\S]*0 mensualité sur 6[\s\S]*Corriger les dates/);
    assert.match(await read('/atelier/previsionnel?annee=2027'), /1 363 € à payer pour 2026[\s\S]*en plus de vos cotisations 2027[\s\S]*Plus votre mensualité 2026[\s\S]*Vos mensualités 2026 y sont comprises \(1 363 €\)/);
    assert.match(await read('/atelier/echeances'), /mensualité 1 sur 6, 227,16 €[\s\S]*C’est payé/);
    assert.match((await to('/atelier/echeances/fait', { key: 'mens-2026-1' })).searchParams.get('ok') || '', /./);
    assert.match(await read('/atelier/previsionnel?annee=2026'), /1 mensualité sur 6 payée, 227,16 € sur 1 363 €/);
    assert.match(await du({ mensualite: '1', numero: '1', annuler: '1' }), /remise à payer/);
    assert.match(await du({ corriger: '6', d1: '2027-01-10', a1: '300', d2: '2027-02-10', a2: '300', d3: '2027-03-10', a3: '300', d4: '2027-04-10', a4: '200', d5: '2027-05-10', a5: '200', d6: '2027-06-10', a6: '' }), /^! /);
    assert.match(await du({ corriger: '6', d1: '2027-01-10', a1: '300', d2: '2027-02-10', a2: '300', d3: '2027-03-10', a3: '300', d4: '2027-04-10', a4: '200', d5: '2027-05-10', a5: '200', d6: '2027-06-10', a6: '131' }), /1 431 € en tout/);
    assert.match(await read('/atelier/previsionnel?annee=2026'), /dont 68 € en plus du montant de départ/);
    assert.match(await du({ paye: '1' }), /payés pour 2026/);
    assert.match(await read('/atelier/previsionnel?annee=2026'), /Réglées le 22 décembre 2026/);
    assert.ok(!(await read('/atelier')).includes('payer 1 363'));
    assert.match((await to('/atelier/previsionnel', { annee: '2027', ca: '' })).searchParams.get('err'), /encaisser/);
    assert.match((await to('/atelier/previsionnel', { annee: '2027', ca: '45 000', out: '15 000', sarl: '20 000', base: 'forfait', pay: '20' })).searchParams.get('ok'), /2027 recalculé/);
    let html = await read('/atelier/previsionnel?annee=2027');
    assert.match(html, /prochain prélèvement le 20 janvier/);
    assert.match(html, /data-copy="22500"/);
    assert.match(html, /data-copy="20000"/);
    assert.match(html, /franchise de TVA/);
    // another year keeps its own figures; the empty box goes back to the expenses noted
    await go('/atelier/previsionnel', { annee: '2027', ca: '45000', out: '', sarl: '20000', base: 'reel', pay: 'trimestre' });
    const { settings } = await db(env, 'gestion/settings');
    assert.deepEqual([settings.goals[2027], settings.ti[2027], settings.tiBase, settings.tiPay], [45000, { out: null, sarl: 20000, goods: 0 }, 'reel', 'trimestre']);
    await go('/atelier/previsionnel', { annee: '2027', ca: '45000', out: '15000', sarl: '20000', base: 'forfait', pay: '5' });
    assert.match(await read('/atelier/echeances'), /Impôts : déclarer 2026 et estimer 2027/);
    // two thirds of goods, one third of services: the parts to declare, the proof to keep
    await go('/atelier/previsionnel', { annee: '2027', ca: '45000', out: '', sarl: '', goods: '66.67', base: 'forfait', pay: '5' });
    html = await read('/atelier/previsionnel');
    assert.match(html, /jusqu’en mai[\s\S]*À partir de juin/);
    assert.match(html, /data-copy="30000"[\s\S]*data-copy="15000"/);
    assert.match(html, /id="partage"[\s\S]*il se constate sur vos factures/);
    assert.match(html, /<option value="66.67" selected>/);
    assert.ok(!/franchise de TVA \(/.test(html));
    await go('/atelier/previsionnel', { annee: '2027', ca: '45000', out: '15000', sarl: '20000', goods: '0', base: 'forfait', pay: '5' });
    assert.ok(!(await read('/atelier/previsionnel')).includes('id="partage"'));
    // the amount of the Urssaf, refused when empty, then taken away
    assert.match((await to('/atelier/previsionnel/appel', { annee: '2027', mois: '2027-03', montant: '' })).searchParams.get('err'), /montant/);
    assert.match((await to('/atelier/previsionnel/appel', { annee: '2027', mois: '2027-03', montant: '310,50' })).searchParams.get('ok'), /310,50\s€ à partir de mars/);
    html = await read('/atelier/previsionnel');
    assert.equal(html.match(/<em>URSSAF<\/em>/g).length, 3); // March to May: the return of April changes the rest
    await go('/atelier/previsionnel/appel', { annee: '2027', mois: '2027-01', effacer: '1' });
    assert.ok(!(await read('/atelier/previsionnel')).includes('<em>URSSAF</em>'));
    const csv = await go('/atelier/previsionnel.csv?annee=2027');
    assert.match(csv.headers.get('content-disposition'), /previsionnel-2027\.csv/);
    const text = await csv.text();
    assert.match(text, /Janvier/);
    assert.match(text, /Versé par la SARL.*20000,00/);

    Date.now = () => at('2027-07-10');
    await signIn();
    for (const p of ['/atelier', '/atelier/gestion', '/atelier/urssaf', '/atelier/echeances', '/atelier/briefing', '/atelier/plus', '/atelier/gestion?annee=2026', '/atelier/previsionnel?annee=2028']) await read(p);
    assert.match(await read('/atelier/urssaf'), /Vos cotisations 2027/);
    assert.match(await read('/atelier/gestion'), /Prochain prélèvement<small>le 5 août/);
    assert.match(await read('/atelier/previsionnel'), /cotisations demandées sur l’année/);
    // back to micro-social in one setting
    await go('/atelier/urssaf/reglages', { regime: 'micro', ti_date: '2026-09-01', freq: 'mois', vl: '0' });
    assert.match(await read('/atelier/previsionnel?annee=2027'), /Micro-entreprise/);
    assert.match(await read('/atelier/urssaf'), /En cours : juillet 2027/);
  } finally {
    Date.now = clock;
  }
});
