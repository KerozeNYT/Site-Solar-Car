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
import { DEFAULTS, settingsOf, dueOn, legalDeadlines } from '../gestion.js';
import { tnsDues, tiYear, paymentsOf, isTi, passOf } from '../previsionnel.js';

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
const st = settingsOf({});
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

test('the year: the workshop at the flat rate or on its profit, the SARL beside it', () => {
  assert.deepEqual([isTi(st, 2026), isTi(st, 2027), isTi(settingsOf({ regime: 'micro' }), 2027)], [false, true, false]);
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

test('the deadlines: the months of 2026 still declared, then the payments and the estimate', () => {
  const pays = paymentsOf(st, 2027, tiYear(st, 2027, { ca: 45000, out: 0 }));
  const keys = (today, s = st) => legalDeadlines(today, s, {}, pays).map((d) => d.key);
  const now = keys('2026-12-22');
  assert.ok(['urssaf-2026-11', 'urssaf-2026-12', 'cotis-2027-01', 'estimer-2027'].every((k) => now.includes(k)) && !now.includes('estimer-2026'));
  const later = keys('2027-07-10');
  assert.ok(later.includes('cotis-2027-08') && !later.some((k) => k.startsWith('urssaf-')));
  assert.ok(legalDeadlines('2027-12-20', st, {}).find((d) => d.key === 'revenus-2028').note.includes('recalcule'));
  const micro = legalDeadlines('2027-07-10', settingsOf({ regime: 'micro' }), {}).map((d) => d.key);
  assert.ok(micro.includes('urssaf-2027-06') && !micro.some((k) => k.startsWith('estimer')));
});

test('the workshop in December 2026, then in July 2027: what is due, asked, to adjust', async () => {
  const e = make();
  for (let m = 1; m <= 12; m++) await paid(e, `2026-${String(m).padStart(2, '0')}-10`, m === 6 ? 4000 : 2000);
  const dec = at('2026-12-22');
  let o = await db(e, 'gestion/overview', { now: dec });
  assert.deepEqual([o.rate, o.ti, o.dues], [21.98, null, dueOn(26000, DEFAULTS).total]);
  assert.ok(o.advice.some((a) => a.title === 'Votre prévisionnel 2027'));
  await db(e, 'gestion/settings', { set: { goals: { 2027: 26000 }, ti: { 2027: { out: 6000, sarl: 0 } } } });
  // the next year is the one proposed at the end of this one, with the shape of its seasons
  let f = await db(e, 'gestion/previsionnel', { now: dec });
  assert.deepEqual([f.year, f.plan.ca, f.plan.out, f.plan.ti.base, f.shaped], ['2027', 26000, 6000, 13000, true]);
  assert.deepEqual([f.months[0].ca, f.months[5].ca, f.months.some((m) => m.past)], [2000, 4000, false]);
  assert.equal(f.months.reduce((a, m) => a + m.dues, 0), f.plan.ti.total);
  assert.equal(f.months[11].sum, 26000 - 6000 - f.plan.ti.total);
  assert.equal(f.cases[1].rest, 26000 - 6000 - f.dues);
  assert.equal(f.drift, null);
  o = await db(e, 'gestion/overview', { now: dec });
  assert.deepEqual([o.goalYear, o.goalPlan.rate, o.goalPlan.dues], ['2027', f.plan.ti.rate, Math.round((26000 * f.plan.ti.rate) / 100)]);
  // 2026 alone is declared month by month
  let u = await db(e, 'gestion/urssaf', { now: dec });
  assert.deepEqual([u.periods[0].key, u.periods[0].open, u.plan.year], ['2026-12', true, '2027']);
  // six months of 2027 at twice the plan: more to pay after the return
  for (let m = 1; m <= 6; m++) await paid(e, `2027-0${m}-15`, 5000);
  const july = at('2027-07-10');
  u = await db(e, 'gestion/urssaf', { now: july });
  assert.ok(u.periods.length && u.periods.every((p) => p.key.startsWith('2026') && !p.open));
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
  // what the monthly backup writes
  assert.equal((await db(e, 'gestion/dues', { year: '2026', ca: 1000, now: july })).dues, dueOn(1000, DEFAULTS).total);
  assert.equal((await db(e, 'gestion/dues', { year: '2027', ca: 1000, now: july })).dues, Math.round(10 * f.plan.ti.rate));
  // the eve of a payment: said once, never the day itself nor a week before
  const say = async (d) => (await db(e, 'gestion/morning', { now: at(d, '07:00') })).say.filter((x) => x.url === '/atelier/previsionnel').map((x) => x.title);
  assert.deepEqual([await say('2027-07-29'), await say('2027-08-04'), await say('2027-08-05')], [[], ['Prélèvement demain'], []]);
  // staying in the micro-social regime: everything as before
  await db(e, 'gestion/settings', { set: { regime: 'micro' } });
  o = await db(e, 'gestion/overview', { now: july });
  assert.deepEqual([o.rate, o.ti, o.periods[0].key], [21.98, null, '2027-07']);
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
    assert.match(await read('/atelier/previsionnel?annee=2026'), /Micro-entreprise/);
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
    assert.deepEqual([settings.goals[2027], settings.ti[2027], settings.tiBase, settings.tiPay], [45000, { out: null, sarl: 20000, before: null }, 'reel', 'trimestre']);
    await go('/atelier/previsionnel', { annee: '2027', ca: '45000', out: '15000', sarl: '20000', base: 'forfait', pay: '5' });
    assert.match(await read('/atelier/urssaf'), /En 2027, vous passez au régime des indépendants/);
    assert.match(await read('/atelier/echeances'), /Impôts : déclarer 2026 et estimer 2027/);
    // what was received in 2025: smaller payments until May, then the rest
    await go('/atelier/previsionnel', { annee: '2027', ca: '45000', out: '', sarl: '', before: '20 000', base: 'forfait', pay: '5' });
    assert.match(await read('/atelier/previsionnel'), /jusqu’en mai[\s\S]*À partir de juin/);
    await go('/atelier/previsionnel', { annee: '2027', ca: '45000', out: '15000', sarl: '20000', before: '', base: 'forfait', pay: '5' });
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
    await go('/atelier/urssaf/reglages', { regime: 'micro', ti_annee: '2027', freq: 'mois', vl: '0' });
    assert.match(await read('/atelier/previsionnel?annee=2027'), /Micro-entreprise/);
    assert.match(await read('/atelier/urssaf'), /En cours : juillet 2027/);
  } finally {
    Date.now = clock;
  }
});
