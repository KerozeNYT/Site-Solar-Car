// The booking server against an in-memory Google Calendar and Stripe (fetch is replaced).
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, createHmac } from 'node:crypto';
import worker from '../worker.js';
import { resetToken } from '../google.js';
import { zonedToUtc, addDays, utcToZoned } from '../schedule.js';
import { installFakes } from './fakes.mjs';
import { fakeStats } from './fake-stats.mjs';

const TZ = 'Europe/Paris';
const ORIGIN = 'https://www.solarcar37.fr';
const CAR = 'contact.solarcar37@gmail.com';
const HOME = 'contact.solarhome37@gmail.com';
const PERSO = 'perso@group.calendar.google.com';
const WHSEC = 'whsec_test';

const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const env = {
  ALLOWED_ORIGINS: `${ORIGIN}, https://kerozenyt.github.io`,
  CALENDAR_WRITE: CAR,
  CALENDARS_BUSY: `${CAR},${HOME},${PERSO}`,
  GOOGLE_SERVICE_ACCOUNT: JSON.stringify({ client_email: 'booking@x.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }), token_uri: 'https://oauth2.googleapis.com/token' }),
  STRIPE_SECRET_KEY: 'sk_test_x',
  STRIPE_WEBHOOK_SECRET: WHSEC,
  RESEND_API_KEY: 're_test',
  NOTIFY_TO: 'contact.solarcar37@gmail.com',
  MAIL_FROM: 'SOLAR CAR 37 <reservation@solarcar37.fr>',
  MAIL_CLIENTS: '1',
  STATS: fakeStats(),
};

// ------------------------------------------------------------------ fake Google + Stripe
const { cal, sessions, mails } = installFakes({ CAR, HOME, PERSO });
// ------------------------------------------------------------------ helpers
const call = (path, { method = 'GET', body, headers = {} } = {}) =>
  worker.fetch(new Request(`https://reservation.solarcar37.fr${path}`, { method, body: body && JSON.stringify(body), headers: { origin: ORIGIN, 'content-type': 'application/json', ...headers } }), env);
const signed = (event) => {
  const payload = JSON.stringify(event);
  const t = Math.floor(Date.now() / 1000);
  const v1 = createHmac('sha256', WHSEC).update(`${t}.${payload}`).digest('hex');
  return { payload, header: `t=${t},v1=${v1}` };
};
const hook = (event, header) => {
  const s = signed(event);
  return worker.fetch(new Request('https://reservation.solarcar37.fr/api/stripe-webhook', { method: 'POST', body: s.payload, headers: { 'stripe-signature': header || s.header } }), env);
};
// a Wednesday three weeks ahead (outside the 14 days of withdrawal)
let day = utcToZoned(Date.now() + 21 * 86400000, TZ).date;
while (new Date(day + 'T12:00:00Z').getUTCDay() !== 3) day = addDays(day, 1);
const config = { tint: { vehicle: 'berline', formula: 'rear' } }; // 270 €, 2 h
const customer = {
  firstName: 'Jean',
  lastName: 'Martin',
  email: 'jean@example.com',
  phone: '06 12 34 56 78',
  vehicle: 'Peugeot 508',
  // « Comment nous avez-vous connus ? »: an answer not in the list is dropped
  source: { channels: ['Réseaux sociaux (Instagram, Facebook…)', 'Autre', 'Pirate'], other: 'Salon auto de Tours' },
};
const slotsOf = async (cfg = config) => {
  const r = await call(`/api/slots?config=${encodeURIComponent(JSON.stringify(cfg))}&from=${day}&days=1`);
  assert.equal(r.status, 200);
  return (await r.json()).slots[0]?.times || [];
};

test('slots: busy in SOLAR HOME 37 or PERSO blocks the workshop', async () => {
  resetToken();
  // four starts a day: 8, 10, 13 and 15 h
  assert.deepEqual(await slotsOf(), ['08:00', '10:00', '13:00', '15:00']);
  // a Tesla Model 3 with its whole rear window takes the day: dropped off at 8:00 only, with
  // tinted lights too (the next morning's first hour); its rear window up to the factory tint, 2 h
  assert.deepEqual(await slotsOf({ tint: { vehicle: 'tesla', formula: 'full', rearWindow: 'entiere' } }), ['08:00']);
  assert.deepEqual(await slotsOf({ tint: { vehicle: 'tesla', formula: 'rear', rearWindow: 'entiere' }, lights: { pairs: 'rear' } }), ['08:00']);
  assert.deepEqual(await slotsOf({ tint: { vehicle: 'tesla', formula: 'full' } }), ['08:00', '10:00', '13:00', '15:00']);
  cal[HOME].push({ id: 'h1', status: 'confirmed', start: { dateTime: new Date(zonedToUtc(day, '09:00', TZ)).toISOString() }, end: { dateTime: new Date(zonedToUtc(day, '09:30', TZ)).toISOString() } });
  cal[PERSO].push({ id: 'p1', status: 'confirmed', start: { dateTime: new Date(zonedToUtc(day, '16:00', TZ)).toISOString() }, end: { dateTime: new Date(zonedToUtc(day, '16:30', TZ)).toISOString() } });
  // 8-10 h overlaps 9:00 (SOLAR HOME), 15-17 h overlaps 16:00 (PERSO)
  assert.deepEqual(await slotsOf(), ['10:00', '13:00']);
  // a car dropped off (« Dépôt ») and an event marked « Disponible » in the workshop's calendar block nothing
  const ev = (id, summary, from, to, extra = {}) => cal[CAR].push({ id, status: 'confirmed', summary, start: { dateTime: new Date(zonedToUtc(day, from, TZ)).toISOString() }, end: { dateTime: new Date(zonedToUtc(day, to, TZ)).toISOString() }, ...extra });
  ev('d1', 'Dépôt Golf 7 — M. Martin', '10:00', '12:00');
  ev('d2', 'Note', '13:00', '15:00', { transparency: 'transparent' });
  assert.deepEqual(await slotsOf(), ['10:00', '13:00']);
  // a real appointment does
  ev('r1', 'RDV vitres (noté à la main)', '13:00', '14:00');
  assert.deepEqual(await slotsOf(), ['10:00']);
  cal[CAR].splice(0, cal[CAR].length, ...cal[CAR].filter((e) => !['d1', 'd2', 'r1'].includes(e.id)));
});

let sessionId;
test('checkout: deposit of 30 %, slot held, Stripe page', async () => {
  const r = await call('/api/checkout', { method: 'POST', body: { config, date: day, time: '10:00', mode: 'deposit', customer, consent: { terms: true }, back: `${ORIGIN}/reservation/` } });
  assert.equal(r.status, 200, await r.clone().text());
  assert.equal((await r.json()).url, 'https://checkout.stripe.com/c/pay/x');
  const s = [...sessions.values()].at(-1);
  sessionId = s.id;
  assert.equal(s.amount_total, 8100); // 30 % of 270 €
  assert.match(s.name, /^Acompte 30 % — Vitres teintées — 3\/4 arrière/);
  assert.equal(s.success_url, `${ORIGIN}/reservation/confirmee/?session={CHECKOUT_SESSION_ID}`);
  const hold = cal[CAR].find((e) => e.id === s.metadata.event);
  assert.equal(hold.extendedProperties.private.solarcarHold, '1');
  assert.equal(hold.extendedProperties.private.session, s.id);
  assert.match(hold.summary, /^⏳ Paiement en cours/);
  // the held slot is no longer offered
  assert.deepEqual(await slotsOf(), ['13:00']);
  // nor can it be booked twice
  const again = await call('/api/checkout', { method: 'POST', body: { config, date: day, time: '10:00', mode: 'full', customer, consent: { terms: true }, back: `${ORIGIN}/reservation/` } });
  assert.equal(again.status, 409);
});

test('webhook: bad signature refused, paid session confirms the appointment', async () => {
  const s = sessions.get(sessionId);
  s.status = 'complete';
  s.payment_status = 'paid';
  const bad = await hook({ type: 'checkout.session.completed', data: { object: s } }, 't=1,v1=00');
  assert.equal(bad.status, 400);
  const r = await hook({ type: 'checkout.session.completed', data: { object: s } });
  assert.equal(r.status, 200);
  const ev = cal[CAR].find((e) => e.id === s.metadata.event);
  assert.equal(ev.colorId, '9');
  assert.match(ev.summary, /^RDV Vitres teintées 3\/4 arrière — Jean Martin/);
  assert.match(ev.description, /Payé en ligne : 81 € \(acompte 30 %\) — reste à régler : 189 €/);
  assert.doesNotMatch(ev.description, /Nous a connus/);
  assert.doesNotMatch(ev.description, /Pirate/);
  assert.match(ev.description, /Téléphone : 06 12 34 56 78/);
  // the e-mails: « Nouveau RDV » to the workshop, the confirmation (with the .ics) to the client
  assert.equal(mails.length, 2);
  const [shop, client] = mails;
  assert.deepEqual(shop.to, ['contact.solarcar37@gmail.com']);
  assert.match(shop.subject, /^Nouveau RDV — Jean Martin — \S+ \d+ \S+ à 10 h 00$/);
  assert.match(shop.html, /06 12 34 56 78/);
  assert.match(shop.html, /Nous a connus.*Salon auto de Tours/s);
  assert.match(shop.html, /Reste à régler.*189 €/s);
  assert.equal(shop.reply_to, 'jean@example.com');
  assert.deepEqual(client.to, ['jean@example.com']);
  assert.match(client.subject, /^Votre rendez-vous du .* à 10 h 00 est confirmé$/);
  assert.match(Buffer.from(client.attachments[0].content, 'base64').toString(), /BEGIN:VEVENT[\s\S]*DTSTART:\d{8}T\d{6}Z/);
  // a second notice of the same payment: no new appointment, no new e-mail, counted once
  await hook({ type: 'checkout.session.completed', data: { object: s } });
  assert.equal(mails.length, 2);
  const counted = env.STATS.db.prepare("SELECT site, page, detail, value FROM hits WHERE kind = 'rdv'").all();
  assert.equal(counted.length, 1);
  assert.equal(counted[0].site, 'apercu'); // Stripe test mode
  assert.equal(counted[0].value, 81);
  assert.match(counted[0].detail, /^Vitres teintées/);
  // the confirmation page
  const b = await (await call(`/api/booking?session=${sessionId}`)).json();
  assert.deepEqual([b.paid, b.amount, b.remaining, b.time], [true, 81, 189, '10:00']);
});

test('expired payment: the held slot is freed', async () => {
  const r = await call('/api/checkout', { method: 'POST', body: { config, date: day, time: '13:00', mode: 'full', customer, consent: { terms: true }, back: `https://kerozenyt.github.io/Site-Solar-Car/reservation/` } });
  assert.equal(r.status, 200);
  const s = [...sessions.values()].at(-1);
  assert.equal(s.amount_total, 27000);
  assert.equal(s.success_url, 'https://kerozenyt.github.io/Site-Solar-Car/reservation/confirmee/?session={CHECKOUT_SESSION_ID}');
  assert.ok(!(await slotsOf()).includes('13:00'));
  s.status = 'expired';
  await hook({ type: 'checkout.session.expired', data: { object: s } });
  assert.ok((await slotsOf()).includes('13:00'));
});

test('a hold whose webhook never came is cleaned up', async () => {
  await call('/api/checkout', { method: 'POST', body: { config, date: day, time: '13:00', mode: 'deposit', customer, consent: { terms: true }, back: `${ORIGIN}/reservation/` } });
  const s = [...sessions.values()].at(-1);
  const hold = cal[CAR].find((e) => e.id === s.metadata.event);
  hold.extendedProperties.private.holdUntil = String(Date.now() - 1000);
  assert.ok((await slotsOf()).includes('13:00'));
  assert.ok(!cal[CAR].includes(hold));
});

test('a payment left halfway: its slot free at once, for the same visitor first; one that goes through or is paid is never touched', async () => {
  const sent = mails.length;
  const order = (extra = {}) => ({ config, date: day, time: '13:00', mode: 'deposit', customer, consent: { terms: true }, back: `${ORIGIN}/reservation/`, ...extra });
  const pay = async (extra) => {
    const r = await call('/api/checkout', { method: 'POST', body: order(extra) });
    return [r.status, await r.json()];
  };
  const leave = async (body, headers) => {
    const r = await call('/api/checkout/annule', { method: 'POST', body, headers });
    return [r.status, await r.json()];
  };
  const held = () => cal[CAR].filter((e) => e.extendedProperties?.private?.solarcarHold === '1');
  const none = held().length;
  // Stripe's arrow: the page gives the slot back with the payment's number, then takes it again
  const [, first] = await pay();
  assert.equal(first.session, [...sessions.keys()].at(-1));
  assert.ok(!(await slotsOf()).includes('13:00'));
  assert.deepEqual(await leave({ session: first.session }), [200, { ok: true }]);
  assert.equal(sessions.get(first.session).status, 'expired');
  assert.ok((await slotsOf()).includes('13:00'));
  // said twice, then Stripe's own notice: nothing more happens
  assert.deepEqual(await leave({ session: first.session }), [200, { ok: true }]);
  assert.equal((await hook({ type: 'checkout.session.expired', data: { object: sessions.get(first.session) } })).status, 200);
  // the way back without a network: the second payment takes the place of the first
  const [, second] = await pay();
  const [status, third] = await pay({ replaces: second.session });
  assert.equal(status, 200);
  assert.equal(sessions.get(second.session).status, 'expired');
  assert.equal(held().length, none + 1);
  // a payment going through at that moment: Stripe keeps its page, the slot stays held
  const s = sessions.get(third.session);
  s.paying = true;
  assert.deepEqual(await leave({ session: s.id }), [200, { ok: false, paid: false }]);
  assert.ok(!(await slotsOf()).includes('13:00'));
  // paid: said, nothing freed, never paid twice
  Object.assign(s, { paying: false, status: 'complete', payment_status: 'paid' });
  await hook({ type: 'checkout.session.completed', data: { object: s } });
  assert.deepEqual(await leave({ session: s.id }), [200, { ok: false, paid: true }]);
  const n = sessions.size;
  const [refused, twice] = await pay({ time: '08:00', replaces: s.id });
  assert.deepEqual([refused, twice.paid, sessions.size], [400, s.id, n]);
  assert.match(twice.error, /premier paiement est passé/);
  const ev = cal[CAR].find((e) => e.id === s.metadata.event);
  assert.equal(ev.extendedProperties.private.solarcarHold, '0');
  // another site, a number that does not exist, none at all
  assert.equal((await leave({ session: s.id }, { origin: 'https://evil.example' }))[0], 403);
  for (const body of [{ session: 'cs_test_inconnu' }, { session: '../balance' }, {}]) assert.deepEqual(await leave(body), [200, { ok: false }]);
  cal[CAR].splice(cal[CAR].indexOf(ev), 1);
  mails.length = sent;
});

test('refusals: other site, missing consent, bad details, unbookable', async () => {
  const near = utcToZoned(Date.now() + 5 * 86400000, TZ).date;
  const base = { config, date: day, time: '13:00', mode: 'deposit', customer, consent: { terms: true }, back: `${ORIGIN}/reservation/` };
  assert.equal((await call('/api/checkout', { method: 'POST', body: base, headers: { origin: 'https://evil.example' } })).status, 403);
  assert.equal((await call('/api/checkout', { method: 'POST', body: { ...base, consent: {} } })).status, 400);
  assert.equal((await call('/api/checkout', { method: 'POST', body: { ...base, customer: { ...customer, email: 'x' } } })).status, 400);
  assert.equal((await call('/api/checkout', { method: 'POST', body: { ...base, config: { tint: { vehicle: 'rcz', formula: 'rear' } } } })).status, 400);
  assert.equal((await call('/api/checkout', { method: 'POST', body: { ...base, back: 'https://evil.example/reservation/' } })).status, 400);
  // within 14 days: the early start must be asked for
  const r = await call('/api/checkout', { method: 'POST', body: { ...base, date: near, time: '08:00' } });
  assert.equal(r.status, 400);
  assert.match((await r.json()).error, /rétractation/);
});

test('long details: what Stripe keeps is always whole (500 characters at most)', async () => {
  const long = { ...customer, lastName: 'M'.repeat(60), vehicle: 'V'.repeat(80), message: 'Bonjour '.repeat(100), source: { channels: ['Autre'], other: 'x'.repeat(120) } };
  const r = await call('/api/checkout', { method: 'POST', body: { config: { lights: { pairs: 'rear' } }, date: day, time: '13:00', mode: 'deposit', customer: long, consent: { terms: true }, back: `${ORIGIN}/reservation/` } });
  assert.equal(r.status, 200, await r.clone().text());
  const s = [...sessions.values()].at(-1);
  assert.ok(s.metadata.customer.length <= 500);
  const c = JSON.parse(s.metadata.customer);
  assert.equal(c.email, 'jean@example.com');
  assert.match(c.source, /^Autre : x+/);
});

test('daily e-mails: the reminder the day before, once, at the calendar time; nothing on its own a week after', async () => {
  const run = async (at, e = env) => {
    let job;
    await worker.scheduled({ cron: '0 16 * * *', scheduledTime: at }, e, { waitUntil: (p) => (job = p) });
    await job;
  };
  const eve = zonedToUtc(addDays(day, -1), '17:00', TZ);
  const before = mails.length;
  // client e-mails not switched on yet (sending domain): nothing
  await run(eve, { ...env, MAIL_CLIENTS: '0' });
  assert.equal(mails.length, before);
  // the workshop moved the appointment to 11:00 in its calendar: the reminder says 11 h 00
  const ev = cal[CAR].find((e) => e.extendedProperties?.private?.session === sessionId);
  ev.start = { dateTime: new Date(zonedToUtc(day, '11:00', TZ)).toISOString() };
  ev.end = { dateTime: new Date(zonedToUtc(day, '13:00', TZ)).toISOString() };
  await run(eve);
  assert.equal(mails.length, before + 1);
  const r = mails.at(-1);
  assert.deepEqual(r.to, ['jean@example.com']);
  assert.match(r.subject, /^Rappel : votre rendez-vous demain à 11 h 00 chez SOLAR CAR 37$/);
  assert.match(r.html, /au-delà de 15 minutes de retard, nous ne pourrons malheureusement pas maintenir le rendez-vous/);
  assert.match(r.html, /11\sh\s00 – 13\sh\s00/);
  assert.match(r.html, /À régler à l’atelier.*189 €/s);
  await run(eve + 60000); // run again: no second reminder
  assert.equal(mails.length, before + 1);
  // a week later: nothing on its own (27 November 2026): the workshop sends its « Suivi J+7 » itself
  const week = zonedToUtc(addDays(day, 7), '17:00', TZ);
  await run(week);
  assert.equal(mails.length, before + 1);
});

test('adresse technique (workers.dev) : l’espace atelier y renvoie, sauf le logo et les icônes des e-mails', async () => {
  const { BRAND_ASSET } = await import('../atelier.js');
  // every e-mail shows R.api/atelier/logo.png: served there, never redirected
  for (const path of ['/atelier/logo.png', '/atelier/logo-mail.png', '/atelier/logo.webp', '/atelier/logo-sombre.png', '/atelier/icone-512.png', '/atelier/icone-180.png']) assert.ok(BRAND_ASSET.test(path), path);
  for (const path of ['/atelier', '/atelier/securite', '/atelier/logo.png/x', '/atelier/logo.svg']) assert.ok(!BRAND_ASSET.test(path), path);
  const res = await worker.fetch(new Request('https://solarcar37-reservation.example.workers.dev/atelier/securite'), {});
  assert.equal(res.status, 301);
  assert.equal(res.headers.get('location'), 'https://atelier.solarcar37.fr/atelier/securite');
  const post = await worker.fetch(new Request('https://solarcar37-reservation.example.workers.dev/atelier/logo.png', { method: 'POST' }), {});
  assert.equal(post.status, 403);
});
