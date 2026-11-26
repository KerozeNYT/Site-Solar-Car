// The workshop's agenda kept in its database (booking/calendar-cache.js): the pages read the copy;
// what the space writes shows at once; what is changed straight in Google shows after the minute's
// refresh; a copy too old, or a day outside it, and the page asks Google itself.
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import worker, { PLANNED_CRON } from '../worker.js';
import { Atelier, db } from '../store.js';
import { calendarSync, calEvents } from '../calendar-cache.js';
import { insertEvent, patchEvent, deleteEvent } from '../google.js';
import { zonedToUtc, addDays, utcToZoned } from '../schedule.js';
import { installFakes } from './fakes.mjs';
import { fakeDO } from './fake-do.mjs';
import { fakeStats } from './fake-stats.mjs';

const TZ = 'Europe/Paris';
const SELF = 'https://atelier.solarcar37.fr';
const CAR = 'agenda-cache@group.calendar.google.com';
const HOME = 'home-cache@group.calendar.google.com';
const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const env = {
  CALENDAR_WRITE: CAR,
  CALENDARS_BUSY: `${CAR},${HOME}`,
  GOOGLE_SERVICE_ACCOUNT: JSON.stringify({ client_email: 'booking@x.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }), token_uri: 'https://oauth2.googleapis.com/token' }),
  RESEND_API_KEY: 're_test',
  NOTIFY_TO: 'atelier@example.com',
  MAIL_FROM: 'SOLAR CAR 37 <reservation@solarcar37.fr>',
  ATELIER_SECRET: 'secret-de-test',
  STATS: fakeStats(),
  ATELIER: fakeDO(Atelier, () => env),
};
const { cal, mails } = installFakes({ CAR, HOME });
let cookie = '';
const go = (path, { method = 'GET', form } = {}) => worker.fetch(new Request(`${SELF}${path}`, { method, body: form ? new URLSearchParams(form) : undefined, redirect: 'manual', headers: { origin: method === 'GET' ? undefined : SELF, cookie } }), env);
const today = utcToZoned(Date.now(), TZ).date;
const at = (date, t) => new Date(zonedToUtc(date, t, TZ)).toISOString();
const event = (id, date, a, z, summary) => ({ id, status: 'confirmed', summary, start: { dateTime: at(date, a) }, end: { dateTime: at(date, z) } });
const day0 = zonedToUtc(today, '00:00', TZ);
const day1 = zonedToUtc(addDays(today, 1), '00:00', TZ);
const titles = (list) => list.map((e) => e.summary);
// Google's own answers counted (a page served from the copy asks nothing of it)
let asked = 0;
const realFetch = globalThis.fetch;
globalThis.fetch = (input, init) => {
  const u = new URL(typeof input === 'string' ? input : input.url);
  if (u.host === 'www.googleapis.com' && /\/events$/.test(u.pathname) && (init?.method || 'GET') === 'GET') asked++;
  return realFetch(input, init);
};

test('no copy yet: the page asks Google, as before', async () => {
  await go('/atelier/connexion/code', { method: 'POST' });
  const code = mails.at(-1).subject.match(/(\d{6})$/)[1];
  cookie = (await go('/atelier/connexion', { method: 'POST', form: { code } })).headers.get('set-cookie').split(';')[0];
  cal[CAR].push(event('g1', today, '09:00', '10:00', 'Polissage — M. Dubois'));
  asked = 0;
  assert.deepEqual(titles(await calEvents(env, day0, day1)), ['Polissage — M. Dubois']);
  assert.equal(asked, 1);
});

test('the minute’s refresh fills the copy; the pages read it, Google is not asked', async () => {
  cal[CAR].push({ id: 'g0', status: 'confirmed', summary: 'Jour férié', start: { date: today }, end: { date: addDays(today, 1) } });
  cal[CAR].push(event('g2', addDays(today, 3), '14:00', '16:00', 'Covering — Mme Petit'));
  const jobs = [];
  await worker.scheduled({ cron: PLANNED_CRON, scheduledTime: Date.now() }, env, { waitUntil: (p) => jobs.push(p) });
  await Promise.all(jobs);
  asked = 0;
  assert.deepEqual(titles(await calEvents(env, day0, day1)), ['Jour férié', 'Polissage — M. Dubois']);
  assert.deepEqual(titles(await calEvents(env, day0, zonedToUtc(addDays(today, 7), '00:00', TZ))), ['Jour férié', 'Polissage — M. Dubois', 'Covering — Mme Petit']);
  const page = await (await go(`/atelier/ecran?date=${today}`)).text();
  assert.match(page, /M\. Dubois/);
  assert.equal(asked, 0);
  // nothing changed in Google: the next refresh writes nothing
  const again = await calendarSync(env);
  assert.equal(again.put || 0, 0);
  assert.equal(again.removed || 0, 0);
});

test('what the space writes (a note, a change, a deletion) is in the copy at once', async () => {
  const v0 = (await db(env, 'live', { now: Date.now(), limit: 0 })).v;
  const r = await go('/atelier/ecran/note', { method: 'POST', form: { date: today, type: 'note', texte: 'Commander du film 15 %', heure: '11:00' } });
  assert.equal(r.status, 303);
  asked = 0;
  let list = titles(await calEvents(env, day0, day1));
  assert.ok(list.some((t) => /Commander du film 15 %/.test(t)), list.join(' | '));
  assert.equal(asked, 0);
  // the screens open redraw themselves (the version of /atelier/live moved)
  assert.notEqual((await db(env, 'live', { now: Date.now(), limit: 0 })).v, v0);
  // changed, then deleted, from the space
  const id = cal[CAR].find((e) => /Commander du film/.test(e.summary)).id;
  await patchEvent(env, CAR, id, { summary: '📝 Commander du film 5 %' });
  assert.ok(titles(await calEvents(env, day0, day1)).includes('📝 Commander du film 5 %'));
  await deleteEvent(env, CAR, id);
  list = titles(await calEvents(env, day0, day1));
  assert.ok(!list.some((t) => /Commander du film/.test(t)), list.join(' | '));
});

test('a listing made just before a write of the space never undoes it (the newer one wins)', async () => {
  // a listing that started before the note was written (and before the deletion)
  const before = Date.now() - 5;
  await new Promise((ok) => setTimeout(ok, 15));
  const made = await insertEvent(env, CAR, { summary: 'Note rapide', start: { dateTime: at(today, '15:00') }, end: { dateTime: at(today, '15:30') } });
  await deleteEvent(env, CAR, 'g1');
  const sync = await db(env, 'cal/sync', {
    from: zonedToUtc(addDays(today, -40), '00:00', TZ),
    to: zonedToUtc(addDays(today, 200), '00:00', TZ),
    listed: before,
    now: Date.now(),
    etag: 'old-listing',
    // what Google said then: g1 still there, the new note not yet
    events: [{ id: 'g1', t0: Date.parse(at(today, '09:00')), t1: Date.parse(at(today, '10:00')), etag: 'x', pos: 0, event: event('g1', today, '09:00', '10:00', 'Polissage — M. Dubois') }],
  });
  assert.equal(sync.ok, true);
  const list = titles(await calEvents(env, day0, day1));
  assert.ok(list.includes('Note rapide'), list.join(' | '));
  assert.ok(!list.includes('Polissage — M. Dubois'), list.join(' | '));
  // the next true listing puts everything right
  await calendarSync(env);
  const after = titles(await calEvents(env, day0, day1));
  assert.ok(after.includes('Note rapide') && !after.includes('Polissage — M. Dubois'), after.join(' | '));
  assert.equal(made.summary, 'Note rapide');
});

test('changed straight in Google (the phone): seen after the minute’s refresh', async () => {
  cal[CAR].push(event('g3', today, '17:00', '18:00', 'Ajouté sur le téléphone'));
  cal[CAR].find((e) => e.id === 'g2').summary = 'Covering — Mme Petit (déplacé)';
  assert.ok(!titles(await calEvents(env, day0, day1)).includes('Ajouté sur le téléphone'));
  const r = await calendarSync(env);
  assert.ok(r.put >= 2, JSON.stringify(r));
  assert.ok(titles(await calEvents(env, day0, day1)).includes('Ajouté sur le téléphone'));
  assert.ok(titles(await calEvents(env, day0, zonedToUtc(addDays(today, 7), '00:00', TZ))).includes('Covering — Mme Petit (déplacé)'));
  // deleted in Google: gone from the copy at the next refresh
  cal[CAR].splice(cal[CAR].findIndex((e) => e.id === 'g3'), 1);
  const r2 = await calendarSync(env);
  assert.equal(r2.removed, 1);
  assert.ok(!titles(await calEvents(env, day0, day1)).includes('Ajouté sur le téléphone'));
});

test('a day outside the copy, or a copy too old: Google is asked', async () => {
  const far = zonedToUtc(addDays(today, 260), '00:00', TZ);
  cal[CAR].push(event('g4', addDays(today, 260), '10:00', '11:00', 'Très loin'));
  asked = 0;
  // (the fake Google gives its all-day events whatever the day asked: only the timed one is checked)
  assert.ok(titles(await calEvents(env, far, far + 86400000)).includes('Très loin'));
  assert.equal(asked, 1);
  // the copy not refreshed for 6 minutes (Google unreachable): not trusted
  asked = 0;
  assert.equal((await db(env, 'cal/list', { from: day0, to: day1, now: Date.now() + 6 * 60000, fresh: 5 * 60000 })).miss, 'copie ancienne');
  assert.ok(Array.isArray((await calEvents(env, day0, day1)).filter(Boolean)));
  // switched off: always Google
  env.CAL_CACHE = 'off';
  asked = 0;
  await calEvents(env, day0, day1);
  assert.equal(asked, 1);
  delete env.CAL_CACHE;
});
