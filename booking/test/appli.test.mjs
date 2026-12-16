// The clients' app (www.solarcar37.fr/appli/, docs/APPLI.md): an account opened with a code
// e-mailed, on the client's own file (never a second one), its garage, the welcome voucher of
// 10 € given once per client when the app is installed, a booking made in the app (paid with the
// voucher, back to the app, on the account's file), the workshop's list.
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, createHmac } from 'node:crypto';
import worker from '../worker.js';
import { Atelier, db } from '../store.js';
import { utcToZoned, addDays } from '../schedule.js';
import { installFakes } from './fakes.mjs';
import { fakeDO } from './fake-do.mjs';
import { fakeStats } from './fake-stats.mjs';

const TZ = 'Europe/Paris';
const ORIGIN = 'https://www.solarcar37.fr';
const CAR = 'contact.solarcar37@gmail.com';
const HOME = 'contact.solarhome37@gmail.com';
const PERSO = 'perso@group.calendar.google.com';
const WHSEC = 'whsec_test';
const DAY = 86400000;
const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const env = {
  ALLOWED_ORIGINS: `${ORIGIN}, https://kerozenyt.github.io`,
  CALENDAR_WRITE: CAR,
  CALENDARS_BUSY: `${CAR},${HOME},${PERSO}`,
  GOOGLE_SERVICE_ACCOUNT: JSON.stringify({ client_email: 'booking@x.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }), token_uri: 'https://oauth2.googleapis.com/token' }),
  STRIPE_SECRET_KEY: 'sk_test_x',
  STRIPE_WEBHOOK_SECRET: WHSEC,
  RESEND_API_KEY: 're_test',
  NOTIFY_TO: CAR,
  MAIL_FROM: 'SOLAR CAR 37 <reservation@solarcar37.fr>',
  MAIL_CLIENTS: '1',
  SITE_URL: ORIGIN,
  ATELIER_SECRET: 'secret-de-test',
  STATS: fakeStats(),
  ATELIER: fakeDO(Atelier, () => env),
};
const { sessions, mails } = installFakes({ CAR, HOME, PERSO });
const sql = (q, ...b) => env.ATELIER.db.prepare(q).all(...b);
const call = (path, { method = 'GET', body, token, origin = ORIGIN } = {}) =>
  worker.fetch(new Request(`https://reservation.solarcar37.fr${path}`, { method, body: body && JSON.stringify(body), headers: { origin, 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) } }), env);
const hook = (event) => {
  const payload = JSON.stringify(event);
  const t = Math.floor(Date.now() / 1000);
  const v1 = createHmac('sha256', WHSEC).update(`${t}.${payload}`).digest('hex');
  return worker.fetch(new Request('https://reservation.solarcar37.fr/api/stripe-webhook', { method: 'POST', body: payload, headers: { 'stripe-signature': `t=${t},v1=${v1}` } }), env);
};
/** the code of the last e-mail sent to `to` */
const codeFor = (to) => mails.filter((m) => m.to[0] === to.toLowerCase()).at(-1)?.subject.match(/^(\d{6}) :/)?.[1];
// (a new code waits 45 s after the last one: the codes asked before made older)
const older = () => sql('UPDATE app_codes SET created = created - 60000');
/** a whole sign-up: the code asked, read in its e-mail, typed → { token, me, created, how } */
async function signUp(email, signup) {
  older();
  const r = await call('/api/appli/code', { method: 'POST', body: { email, signup } });
  assert.equal(r.status, 200, await r.clone().text());
  const code = codeFor(email);
  assert.ok(code, 'code e-mailed');
  const v = await call('/api/appli/verifier', { method: 'POST', body: { email, code } });
  assert.equal(v.status, 200, await v.clone().text());
  return v.json();
}
let day = utcToZoned(Date.now() + 21 * DAY, TZ).date;
while (new Date(day + 'T12:00:00Z').getUTCDay() !== 3) day = addDays(day, 1);

test('CORS: the app may send its key (Authorization) from the site only', async () => {
  const r = await worker.fetch(new Request('https://reservation.solarcar37.fr/api/appli/moi', { method: 'OPTIONS', headers: { origin: ORIGIN } }), env);
  assert.match(r.headers.get('access-control-allow-headers'), /authorization/);
  const no = await call('/api/appli/code', { method: 'POST', body: { email: 'x@example.com' }, origin: 'https://evil.example' });
  assert.equal(no.status, 403);
  assert.equal((await call('/api/appli/moi')).status, 401);
  assert.equal((await call('/api/appli/moi', { token: 'a'.repeat(44) })).status, 401);
});

test('a client already known by e-mail: the account goes on the same file, nothing duplicated', async () => {
  sql("INSERT INTO clients (first, last, email, phone, vehicles, plate, origin, created, last_seen) VALUES ('Julie', 'Martin', 'julie@example.com', '06 11 22 33 44', 'Peugeot 3008 — AB-123-CD', 'AB-123-CD', 'réservation en ligne', ?, ?)", Date.now() - 90 * DAY, Date.now() - 90 * DAY);
  const before = sql('SELECT COUNT(*) AS n FROM clients')[0].n;
  mails.length = 0;
  const r = await signUp('Julie@Example.com', { first: 'Julie', last: 'Martin', phone: '0611223344' });
  assert.equal(sql('SELECT COUNT(*) AS n FROM clients')[0].n, before);
  assert.equal(r.created, true);
  assert.equal(r.how, 'email');
  assert.equal(r.me.known, true);
  assert.match(r.token, /^[A-Za-z0-9_-]{44}$/);
  // the garage starts with the car of the file
  assert.deepEqual(r.me.cars.map((c) => [c.label, c.plate]), [['Peugeot 3008', 'AB-123-CD']]);
  // the key itself is never kept, only its hash
  assert.equal(sql('SELECT COUNT(*) AS n FROM app_sessions WHERE hash = ?', r.token)[0].n, 0);
  const mail = mails.find((m) => m.to[0] === 'julie@example.com');
  assert.match(mail.subject, /^\d{6} : votre code de connexion à l’appli SOLAR CAR$/);
  assert.match(mail.html, /Bienvenue dans l’appli/);
  // signed in again (another phone): the same account, no second file, no second account
  mails.length = 0;
  older();
  await call('/api/appli/code', { method: 'POST', body: { email: 'julie@example.com' } });
  const again = await (await call('/api/appli/verifier', { method: 'POST', body: { email: 'julie@example.com', code: codeFor('julie@example.com') } })).json();
  assert.equal(again.ok, true);
  assert.equal(again.created, false);
  assert.equal(sql('SELECT COUNT(*) AS n FROM app_users')[0].n, 1);
  assert.equal(sql('SELECT COUNT(*) AS n FROM app_sessions')[0].n, 2);
});

test('known by phone and name only: the same file; a phone alone (another name) opens nothing', async () => {
  sql("INSERT INTO clients (first, last, email, phone, origin, created, last_seen) VALUES ('Thomas', 'Leroy', '', '07 88 99 00 11', 'RDV pris par téléphone', ?, ?)", Date.now() - 30 * DAY, Date.now() - 30 * DAY);
  const thomas = sql("SELECT id FROM clients WHERE last = 'Leroy'")[0].id;
  const r = await signUp('thomas.leroy@example.com', { first: 'thomas', last: 'LEROY', phone: '+33 7 88 99 00 11' });
  assert.equal(r.how, 'telephone');
  assert.equal(sql('SELECT client_id FROM app_users WHERE email = ?', 'thomas.leroy@example.com')[0].client_id, thomas);
  // the file's empty e-mail filled, its name kept
  assert.deepEqual({ ...sql('SELECT first, email FROM clients WHERE id = ?', thomas)[0] }, { first: 'Thomas', email: 'thomas.leroy@example.com' });
  // someone else with Thomas's number: a new file of their own
  const other = await signUp('intrus@example.com', { first: 'Paul', last: 'Durand', phone: '07 88 99 00 11', cars: [{ label: 'Renault Clio', plate: 'ef-456-gh', type: 'citadine', color: '#c0392b' }] });
  assert.equal(other.how, '');
  assert.equal(other.me.known, false);
  assert.notEqual(sql('SELECT client_id FROM app_users WHERE email = ?', 'intrus@example.com')[0].client_id, thomas);
  assert.deepEqual(other.me.cars.map((c) => [c.label, c.plate, c.type, c.color]), [['Renault Clio', 'EF-456-GH', 'citadine', '#c0392b']]);
  assert.equal(sql("SELECT vehicles FROM clients WHERE email = 'intrus@example.com'")[0].vehicles, 'Renault Clio — EF-456-GH');
});

test('codes: wrong ones counted, 5 tries at most; no account without its details', async () => {
  mails.length = 0;
  await call('/api/appli/code', { method: 'POST', body: { email: 'nouveau@example.com' } });
  const code = codeFor('nouveau@example.com');
  const bad = String((Number(code) + 1) % 1000000).padStart(6, '0');
  const r = await (await call('/api/appli/verifier', { method: 'POST', body: { email: 'nouveau@example.com', code: bad } })).json();
  assert.match(r.error, /Code incorrect/);
  // the right code, but no account and no details: asked to create one
  const none = await (await call('/api/appli/verifier', { method: 'POST', body: { email: 'nouveau@example.com', code } })).json();
  assert.equal(none.noAccount, true);
  assert.equal(sql('SELECT COUNT(*) AS n FROM app_users WHERE email = ?', 'nouveau@example.com')[0].n, 0);
  // 5 wrong codes: the code is spent
  older();
  mails.length = 0;
  await call('/api/appli/code', { method: 'POST', body: { email: 'nouveau@example.com', signup: { first: 'Zoé', last: 'Petit', phone: '0600000001' } } });
  const good = codeFor('nouveau@example.com');
  const wrong = String((Number(good) + 7) % 1000000).padStart(6, '0');
  for (let i = 0; i < 5; i++) await call('/api/appli/verifier', { method: 'POST', body: { email: 'nouveau@example.com', code: wrong } });
  const late = await (await call('/api/appli/verifier', { method: 'POST', body: { email: 'nouveau@example.com', code: good } })).json();
  assert.match(late.error, /Trop d’essais/);
  // details required for a new account
  const half = await call('/api/appli/code', { method: 'POST', body: { email: 'z@example.com', signup: { first: 'Zoé', last: '', phone: '0600000001' } } });
  assert.equal(half.status, 400);
});

test('installed: the welcome voucher of 10 €, once per client; the profile and garage saved', async () => {
  mails.length = 0;
  older();
  await call('/api/appli/code', { method: 'POST', body: { email: 'julie@example.com' } });
  const { token } = await (await call('/api/appli/verifier', { method: 'POST', body: { email: 'julie@example.com', code: codeFor('julie@example.com') } })).json();
  const me0 = (await (await call('/api/appli/moi', { token })).json()).me;
  assert.equal(me0.gift, null);
  assert.equal(me0.giftAmount, 10);
  const r = await (await call('/api/appli/installee', { method: 'POST', body: { platform: 'iPhone' }, token })).json();
  assert.equal(r.fresh, true);
  assert.equal(r.me.installed, true);
  assert.match(r.me.gift.code, /^CADEAU-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  assert.deepEqual([r.me.gift.amount, r.me.gift.balance, r.me.gift.used, r.me.gift.open], [10, 10, false, true]);
  const julie = sql("SELECT id FROM clients WHERE email = 'julie@example.com'")[0].id;
  assert.deepEqual({ ...sql('SELECT source, client_id, to_name FROM gifts WHERE code = ?', r.me.gift.code)[0] }, { source: 'appli', client_id: julie, to_name: 'Julie Martin' });
  // the app opened again from the home screen: nothing more
  const twice = await (await call('/api/appli/installee', { method: 'POST', body: {}, token })).json();
  assert.equal(twice.fresh, false);
  assert.equal(sql("SELECT COUNT(*) AS n FROM gifts WHERE source = 'appli' AND client_id = ?", julie)[0].n, 1);
  // not among the gift cards sold (its own count on the app's page)
  assert.ok(!sql("SELECT code FROM gifts WHERE source NOT IN ('campagne', 'suivi', 'appli')").some((g) => g.code === r.me.gift.code));
  // the profile and the garage
  const p = await (await call('/api/appli/profil', { method: 'POST', token, body: { first: 'Julie', last: 'Martin', phone: '06 11 22 33 44', cars: [...r.me.cars, { label: 'Mini Cooper', plate: 'gh-789-ij', type: 'citadine', color: '#ffffff', tint: 20 }], prefs: { news: false } } })).json();
  assert.equal(p.ok, true);
  assert.deepEqual(p.me.cars.map((c) => c.label), ['Peugeot 3008', 'Mini Cooper']);
  assert.equal(p.me.cars[1].tint, 20);
  assert.equal(p.me.prefs.news, false);
  assert.equal(sql('SELECT vehicles FROM clients WHERE id = ?', julie)[0].vehicles, 'Peugeot 3008 — AB-123-CD · Mini Cooper — GH-789-IJ');
  const bad = await call('/api/appli/profil', { method: 'POST', token, body: { first: '', last: 'Martin' } });
  assert.equal(bad.status, 400);
});

test('a booking made in the app: the voucher spent, back to the app, on the account’s file', async () => {
  mails.length = 0;
  older();
  await call('/api/appli/code', { method: 'POST', body: { email: 'thomas.leroy@example.com' } });
  const { token } = await (await call('/api/appli/verifier', { method: 'POST', body: { email: 'thomas.leroy@example.com', code: codeFor('thomas.leroy@example.com') } })).json();
  const { me } = await (await call('/api/appli/installee', { method: 'POST', body: {}, token })).json();
  const thomas = sql("SELECT id FROM clients WHERE last = 'Leroy'")[0].id;
  // (typed with another e-mail in the booking: still Thomas's file)
  const customer = { firstName: 'Thomas', lastName: 'Leroy', email: 'tom.pro@example.com', phone: '07 88 99 00 11', vehicle: 'BMW X5', plate: 'JK-012-LM' };
  const body = { config: { tint: { vehicle: 'suv', formula: 'rear' } }, date: day, time: '08:00', mode: 'deposit', customer, gift: me.gift.code, consent: { terms: true }, back: `${ORIGIN}/appli/`, app: token };
  const expired = await call('/api/checkout', { method: 'POST', body: { ...body, app: 'b'.repeat(44) } });
  assert.equal(expired.status, 401);
  const r = await call('/api/checkout', { method: 'POST', body });
  assert.equal(r.status, 200, await r.clone().text());
  const s = [...sessions.values()].at(-1);
  assert.equal(s.metadata.appClient, String(thomas));
  assert.equal(s.success_url, `${ORIGIN}/appli/?paye={CHECKOUT_SESSION_ID}`);
  assert.equal(s.cancel_url, `${ORIGIN}/appli/?annule=1`);
  // 300 € (SUV), deposit 90 € less the voucher's 10 €
  assert.equal(s.amount_total, 8000);
  s.payment_status = 'paid';
  s.livemode = true;
  s.status = 'complete';
  assert.equal((await hook({ type: 'checkout.session.completed', data: { object: s } })).status, 200);
  const b = { ...sql('SELECT client_id, gift, gift_amount, paid FROM bookings WHERE session = ?', s.id)[0] };
  assert.deepEqual(b, { client_id: thomas, gift: me.gift.code, gift_amount: 10, paid: 90 });
  assert.equal(sql("SELECT COUNT(*) AS n FROM clients WHERE email = 'tom.pro@example.com'")[0].n, 0);
  // the app shows the appointment and the voucher used
  const after = (await (await call('/api/appli/moi', { token })).json()).me;
  assert.equal(after.rdv.upcoming.length, 1);
  assert.deepEqual([after.rdv.upcoming[0].date, after.rdv.upcoming[0].left], [day, 210]);
  assert.equal(after.gift.used, true);
  // the workshop's list
  const list = await db(env, 'app/list', { now: Date.now() });
  assert.equal(list.counts.accounts, 3);
  assert.equal(list.counts.installed, 2);
  assert.equal(list.counts.giftsUsed, 1);
  assert.equal(list.users.find((u) => u.client_id === thomas).booked, 1);
});

test('signed out: the key forgotten on the server', async () => {
  mails.length = 0;
  older();
  await call('/api/appli/code', { method: 'POST', body: { email: 'julie@example.com' } });
  const { token } = await (await call('/api/appli/verifier', { method: 'POST', body: { email: 'julie@example.com', code: codeFor('julie@example.com') } })).json();
  assert.equal((await call('/api/appli/moi', { token })).status, 200);
  await call('/api/appli/deconnexion', { method: 'POST', body: {}, token });
  assert.equal((await call('/api/appli/moi', { token })).status, 401);
});
