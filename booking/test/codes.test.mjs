// A code on a price agreed (« Prix convenu, code promo, créneau en ligne ») and on a quote, any kind
// (booking/codes.js, docs/ATELIER.md): a professional's own code, a promotion over since but on the
// day of the request, a referral; the client's page, the payment and the appointment carry it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, createHmac } from 'node:crypto';
import worker from '../worker.js';
import { Atelier, db } from '../store.js';
import { utcToZoned, addDays } from '../schedule.js';
import { codeAmount, codeLabel } from '../codes.js';
import { installFakes } from './fakes.mjs';
import { fakeDO } from './fake-do.mjs';
import { fakeStats } from './fake-stats.mjs';

const TZ = 'Europe/Paris';
const SITE = 'https://www.solarcar37.fr';
const SELF = 'https://reservation.solarcar37.fr';
const CAR = 'contact.solarcar37@gmail.com';
const HOME = 'contact.solarhome37@gmail.com';
const PERSO = 'perso@group.calendar.google.com';
const DAY = 86400000;
const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const env = {
  ALLOWED_ORIGINS: SITE,
  CALENDAR_WRITE: CAR,
  CALENDARS_BUSY: `${CAR},${HOME},${PERSO}`,
  GOOGLE_SERVICE_ACCOUNT: JSON.stringify({ client_email: 'booking@x.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }), token_uri: 'https://oauth2.googleapis.com/token' }),
  STRIPE_SECRET_KEY: 'sk_test_x',
  STRIPE_WEBHOOK_SECRET: 'whsec_test',
  RESEND_API_KEY: 're_test',
  NOTIFY_TO: CAR,
  MAIL_FROM: 'SOLAR CAR 37 <reservation@solarcar37.fr>',
  MAIL_CLIENTS: '1',
  SITE_URL: SITE,
  STATS: fakeStats(),
  ATELIER: fakeDO(Atelier, () => env),
  ATELIER_SECRET: 'secret-de-test',
};
const { cal, sessions, mails } = installFakes({ CAR, HOME, PERSO });
const sql = (q, ...b) => env.ATELIER.db.prepare(q).all(...b);
const run = (q, ...b) => env.ATELIER.db.prepare(q).run(...b);
let cookie = '';
const go = (path, { method = 'GET', form } = {}) =>
  worker.fetch(new Request(`${SELF}${path}`, { method, body: form ? new URLSearchParams(form) : undefined, redirect: 'manual', headers: { origin: method === 'GET' ? undefined : SELF, cookie } }), env);
const where = (res) => new URL(res.headers.get('location'), SELF);
const now = Date.now();
const today = utcToZoned(now, TZ).date;


const site = (path, init) => worker.fetch(new Request(`${SELF}${path}`, { ...init, headers: { origin: SITE, 'content-type': 'text/plain;charset=UTF-8' } }), env);
const hook = async (event) => {
  const body = JSON.stringify(event);
  const t = Math.floor(Date.now() / 1000);
  const v1 = createHmac('sha256', 'whsec_test').update(`${t}.${body}`).digest('hex');
  return worker.fetch(new Request(`${SELF}/api/stripe-webhook`, { method: 'POST', body, headers: { 'stripe-signature': `t=${t},v1=${v1}` } }), env);
};
let tel = 10;
async function ask(first, { ago = 1, services = 'Vitres teintées', message = 'Bonjour, un devis svp.', email = `${first.toLowerCase()}@example.com` } = {}) {
  const { requestId: id } = await db(env, 'request/add', { now: now - ago * DAY, customer: { firstName: first, lastName: 'Essai', email, phone: `06 00 00 00 ${tel++}`, vehicle: 'Renault Trafic' }, services, message });
  await go(`/atelier/devis/${id}`);
  return { id, t: sql('SELECT token FROM requests WHERE id = ?', id)[0].token };
}
const info = async (q) => (await site(`/api/devis?n=${q.id}&t=${q.t}`)).json();
const reply = (q, form) => go(`/atelier/devis/${q.id}/repondre`, { method: 'POST', form: { message: 'Bonjour, voici le prix convenu.', offre_label: 'Vitres teintées — utilitaire', offre_duree: '120', offre_acompte: '', ...form } });
/** the client books the first free slot and pays its deposit */
async function book(q) {
  const free = await (await site(`/api/devis/creneaux?n=${q.id}&t=${q.t}`)).json();
  const day = free.slots.find((x) => x.times.length);
  const r = await (await site('/api/devis/reserver', { method: 'POST', body: JSON.stringify({ n: q.id, t: q.t, date: day.date, time: day.times[0], consent: { terms: true, early: true } }) })).json();
  assert.ok(r.ok, JSON.stringify(r));
  const link = sql('SELECT * FROM links ORDER BY id DESC LIMIT 1')[0];
  const s = sessions.get(link.session);
  Object.assign(s, { status: 'complete', payment_status: 'paid' });
  assert.equal((await hook({ type: 'checkout.session.completed', data: { object: s } })).status, 200);
  return { link, booking: sql('SELECT * FROM bookings WHERE session = ?', link.session)[0] };
}
let pro;

test('the names and the sums of a code', () => {
  assert.equal(codeLabel({ kind: 'promo', code: 'NOEL', percent: 15 }), 'Code NOEL (−15 %)');
  assert.equal(codeLabel({ kind: 'promo', pro: 3, code: 'PRO-PLUS', percent: 10 }), 'Code PRO-PLUS (−10 %)');
  assert.equal(codeLabel({ kind: 'parrainage', code: 'LEA-1234', amount: 20 }), 'Parrainage LEA-1234 (−20 €)');
  const lines = [{ label: 'Vitres teintées — Complet', qty: 1, unit: 300 }, { label: 'Detailing', qty: 2, unit: 100 }];
  assert.equal(codeAmount({ percent: 10, services: [] }, lines), 50);
  assert.equal(codeAmount({ percent: 10, services: ['tint'] }, lines), 30);
  assert.equal(codeAmount({ amount: 20, services: ['lights'] }, lines), 0);
  assert.equal(codeAmount({ amount: 900, services: [] }, lines), 500);
});

test('a company’s own code on a price agreed: proposed, worked out, shown to the client, carried to the appointment', async () => {
  await go('/atelier/connexion/code', { method: 'POST' });
  const code = mails.at(-1).subject.match(/(\d{6})$/)[1];
  cookie = (await go('/atelier/connexion', { method: 'POST', form: { code } })).headers.get('set-cookie').split(';')[0];
  const p = await db(env, 'pro/save', { name: 'Fleurs du Val', email: 'claire@example.com', contact: 'Claire Essai', phone: '02 00 00 00 00', discount: '10' });
  await db(env, 'pro/code', { id: p.id });
  await db(env, 'pro/sign', { id: p.id, who: 'pro', name: 'Claire Essai', image: `data:image/png;base64,${'A'.repeat(200)}` });
  pro = sql('SELECT * FROM pros WHERE id = ?', p.id)[0];
  assert.match(pro.code, /^PRO-/);
  const q = await ask('Claire');
  const page = await (await go(`/atelier/devis/${q.id}`)).text();
  assert.match(page, /Prix convenu, code promo, créneau en ligne/);
  assert.match(page, /name="offre_code"/);
  assert.match(page, new RegExp(`data-ocode="${pro.code}">${pro.code} · −10 % <small>\\(son code pro\\)`));
  // as it is typed
  const said = async (query) => (await go(`/atelier/devis/${q.id}/code?${new URLSearchParams(query)}`)).json();
  assert.equal((await said({ c: pro.code.toLowerCase(), montant: '320' })).text.replace(/\s/g, ' '), `Code ${pro.code} (−10 %) : 320 € − 32 € = 288 € pour Claire, acompte 86,40 €.`);
  assert.equal((await said({ c: pro.code, montant: '' })).text, `Code ${pro.code} (−10 %). Indiquez le montant convenu.`);
  assert.equal((await said({ c: 'INCONNU', montant: '320' })).ok, false);
  // sent
  mails.length = 0;
  const res = await reply(q, { montant: '320', offre_code: pro.code, accepter: '1' });
  assert.match(where(res).searchParams.get('ok'), /Message envoyé/);
  assert.equal(mails.filter((m) => [m.to].flat()[0] === 'claire@example.com').length, 1);
  const i = await info(q);
  assert.deepEqual([i.lines[0].unit, i.promo.label, i.promo.off, i.discount, i.total, i.deposit, i.bookable], [320, `Code ${pro.code} (−10 %)`, 32, 32, 288, 86.4, true]);
  assert.equal(sql('SELECT amount FROM requests WHERE id = ?', q.id)[0].amount, 288);
  // a second message with the form as it is: the price is not lowered twice
  const again = await (await go(`/atelier/devis/${q.id}`)).text();
  assert.match(again, /id="q-amount"[^>]*value="320"/);
  assert.match(again, new RegExp(`name="offre_code"[^>]*value="${pro.code}"`));
  assert.match(again.replace(/\u202f|\u00a0/g, ' '), /288 € \(320 € − 32 €, Code PRO-/);
  await reply(q, { montant: '320', offre_code: pro.code, accepter: '1' });
  assert.equal((await info(q)).total, 288);
  await reply(q, { montant: '320', offre_code: pro.code }); // the button unticked by hand: refused, said
  assert.equal(sql('SELECT amount FROM requests WHERE id = ?', q.id)[0].amount, 288);
  // booked and paid: the appointment has the code, the professional's month counts it
  const { link, booking } = await book(q);
  assert.deepEqual([link.total, link.due], [288, 86.4]);
  assert.deepEqual([booking.code, booking.code_kind, booking.discount, booking.total, booking.paid], [pro.code, 'promo', 32, 288, 86.4]);
  assert.match(cal[CAR].find((e) => e.id === link.event).description, new RegExp(`Code promo ${pro.code}`));
});

test('a code refused: nothing sent, the message kept', async () => {
  const q = await ask('Marc');
  mails.length = 0;
  for (const [form, why] of [
    [{ montant: '320', offre_code: 'FAUX', accepter: '1' }, /n’existe pas/],
    [{ montant: '', offre_code: pro.code, accepter: '1' }, /indiquez le montant convenu/],
    [{ montant: '320', offre_code: pro.code }, /cochez « J’accepte ce devis »/],
  ]) {
    const err = where(await reply(q, { message: 'Mon long message.', ...form })).searchParams.get('err');
    assert.match(err, why);
    assert.match(err, /Rien n’est parti, votre message est gardé/);
  }
  assert.equal(mails.length, 0);
  assert.match(await (await go(`/atelier/devis/${q.id}`)).text(), /Mon long message\./);
  assert.equal((await info(q)).bookable, false);
});

test('a promotion over since: accepted for a request made in time, refused for one made after', async () => {
  const promo = (code, starts, ends, more = {}) => db(env, 'promo/save', { code, percent: 15, starts: addDays(today, starts), ends: addDays(today, ends), ...more });
  await promo('FETES', -30, -5);
  const early = await ask('Nora', { ago: 8, message: 'Code promo FETES valable le jour de la demande : −15 %\n\nBonjour !' });
  const late = await ask('Paul', { ago: 2 });
  assert.match(await (await go(`/atelier/devis/${early.id}`)).text(), /data-ocode="FETES">FETES · −15 % <small>\(dans sa demande\)/);
  assert.doesNotMatch(await (await go(`/atelier/devis/${late.id}`)).text(), /data-ocode="FETES"/);
  assert.match((await (await go(`/atelier/devis/${early.id}/code?c=FETES&montant=200`)).json()).text, /terminé depuis mais valable le jour de sa demande/);
  assert.match(where(await reply(late, { montant: '200', offre_code: 'FETES', accepter: '1' })).searchParams.get('err'), /expiré/);
  await reply(early, { montant: '200', offre_code: 'FETES', accepter: '1' });
  assert.equal((await info(early)).total, 170);
  const { booking } = await book(early);
  assert.deepEqual([booking.code, booking.total], ['FETES', 170]);
});

test('« Réservation en ligne » without an e-mail: the code too; taken off, the price is whole again', async () => {
  const q = await ask('Hugo');
  const offer = (form) => go(`/atelier/devis/${q.id}/offre`, { method: 'POST', form: { montant: '250', prestation: 'Feux arrière teintés', duree: '90', acompte: '50', ...form } });
  assert.match(where(await offer({ code: 'FAUX' })).searchParams.get('err'), /n’existe pas/);
  assert.equal((await info(q)).bookable, false);
  await offer({ code: pro.code });
  assert.deepEqual([(await info(q)).total, (await info(q)).deposit], [225, 50]);
  await offer({ code: '' });
  assert.deepEqual([(await info(q)).total, (await info(q)).promo], [250, null]);
});

test('the quote’s editor: any code typed, one already on it kept once over, a referral used up by the booking', async () => {
  const q = await ask('Lea', { ago: 8 });
  const editor = (action, more = {}) => go(`/atelier/devis/${q.id}/rediger`, { method: 'POST', form: { marque: 'Renault', modele: 'Trafic', l_preset: '', l_label: 'Covering — Capot', l_detail: '', l_qty: '1', l_unit: '400', remise_type: 'amount', remise: '40', apres: 'reserver', accepter: '1', message: 'Bonjour, voici votre devis.', action, ...more } });
  const devis = () => JSON.parse(sql('SELECT devis FROM requests WHERE id = ?', q.id)[0].devis);
  const page = await (await go(`/atelier/devis/${q.id}/rediger`)).text();
  assert.match(page, /Un autre code \(le taper\)/);
  assert.match(page, /<option value="FETES"[^>]*>FETES · −15 % · valable le jour de sa demande/);
  await editor('garder', { code_promo: 'autre', code_autre: pro.code });
  assert.deepEqual([devis().code, devis().codeOff, devis().codeLabel], [pro.code, 40, `Code ${pro.code} (−10 %)`]);
  // a gift card is not a code
  const g = await db(env, 'gift/create', { now, session: 'cs_g', amount: 50, paid: 50, toName: 'X', delivery: 'moi', live: true, expires: now + 60 * DAY });
  assert.match(where(await editor('garder', { code_promo: 'autre', code_autre: g.row.code })).searchParams.get('err'), /est une carte cadeau : choisissez-la dans/);
  // written before the rule was kept, its promotion over, asked after it: kept, on the new price
  const q2 = await ask('Zoe', { ago: 2 });
  run('UPDATE requests SET devis = ? WHERE id = ?', JSON.stringify({ lines: [{ label: 'Covering — Capot', qty: 1, unit: 400 }], code: 'FETES', codeOff: 60, codeLabel: 'Code FETES (−15 %)' }), q2.id);
  await go(`/atelier/devis/${q2.id}/rediger`, { method: 'POST', form: { marque: 'Renault', modele: 'Trafic', l_preset: '', l_label: 'Covering — Capot', l_detail: '', l_qty: '1', l_unit: '500', remise_type: 'percent', remise: '', code_promo: 'FETES', action: 'garder', message: 'Bonjour' } });
  const kept = JSON.parse(sql('SELECT devis FROM requests WHERE id = ?', q2.id)[0].devis);
  assert.deepEqual([kept.code, kept.codeOff, kept.codeLabel], ['FETES', 75, 'Code FETES (−15 %)']);
  // a referral, with the workshop's own discount: the client's page, then the booking uses it up
  run("INSERT INTO codes (code, owner, created, expires) VALUES ('AMIE-2468', 'Amie', ?, ?)", now, now + 90 * DAY);
  await editor('garder', { code_promo: 'autre', code_autre: 'amie-2468' });
  run("UPDATE requests SET devis = json_set(devis, '$.sent', ?, '$.number', 'D-1') WHERE id = ?", now, q.id);
  const i = await info(q);
  assert.deepEqual([i.promo.label, i.promo.off, i.discount, i.total], ['Parrainage AMIE-2468 (−20 €)', 20, 60, 340]);
  const { booking } = await book(q);
  assert.deepEqual([booking.code, booking.code_kind, booking.discount, booking.total], ['AMIE-2468', 'parrainage', 60, 340]);
  assert.ok(sql("SELECT used FROM codes WHERE code = 'AMIE-2468'")[0].used > 0);
});
