// The lettre d'information of the site (/actualites/, 16 December 2026): a sign-up asks for a
// confirmation by e-mail (double opt-in); only the button of its link puts the address in the
// client file; a confirmed subscriber who is not a client receives the campaigns all the same, and
// stops them with the link of each e-mail.
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker.js';
import { Atelier, db } from '../store.js';
import { installFakes } from './fakes.mjs';
import { fakeDO } from './fake-do.mjs';
import { fakeStats } from './fake-stats.mjs';

const SITE = 'https://www.solarcar37.fr';
const SELF = 'https://reservation.solarcar37.fr';
const CAR = 'contact.solarcar37@gmail.com';
const env = {
  ALLOWED_ORIGINS: SITE,
  RESEND_API_KEY: 're_test',
  NOTIFY_TO: CAR,
  MAIL_FROM: 'SOLAR CAR 37 <reservation@solarcar37.fr>',
  MAIL_CLIENTS: '1',
  SITE_URL: SITE,
  STATS: fakeStats(),
  ATELIER: fakeDO(Atelier),
  ATELIER_SECRET: 'secret-de-test',
};
const { mails } = installFakes({ CAR, HOME: 'h@x', PERSO: 'p@x' });
const sql = (q, ...b) => env.ATELIER.db.prepare(q).all(...b);
const run = (q, ...b) => env.ATELIER.db.prepare(q).run(...b);
const go = (path, { method = 'GET', form, origin = SITE } = {}) =>
  worker.fetch(new Request(`${SELF}${path}`, { method, body: form ? new URLSearchParams(form) : undefined, redirect: 'manual', headers: method === 'POST' && origin ? { origin } : {} }), env);
/** the confirmation link of the last e-mail sent to `to` */
const linkOf = (to) => {
  const m = [...mails].reverse().find((x) => [x.to].flat().includes(to));
  assert.ok(m, `an e-mail to ${to}`);
  const href = /href="([^"]*\/api\/lettre\/confirmer\?[^"]+)"/.exec(m.html)?.[1];
  assert.ok(href, 'the confirmation link');
  return new URL(href.replace(/&amp;/g, '&'));
};

test('a sign-up sends one confirmation e-mail, and nothing goes in the client file before its button', async () => {
  await db(env, 'campaigns/list', {});
  const before = mails.length;
  const res = await go('/api/lettre', { method: 'POST', form: { email: 'Lea.Martin@Exemple.fr', _gotcha: '' } });
  assert.equal(res.status, 200);
  assert.match(await res.text(), /Vérifiez votre boîte e-mail/);
  assert.equal(mails.length, before + 1);
  const m = mails[mails.length - 1];
  assert.deepEqual(m.to, ['lea.martin@exemple.fr']);
  assert.match(m.subject, /Confirmez votre inscription à la lettre d’information/);
  // the workshop gets its copy, as with every e-mail to a client
  assert.ok([m.bcc].flat().includes(CAR));
  assert.equal(sql("SELECT COUNT(*) AS n FROM clients WHERE email = 'lea.martin@exemple.fr'")[0].n, 0);
  // the same address again a moment later: no second e-mail, the same answer
  const again = await go('/api/lettre', { method: 'POST', form: { email: 'lea.martin@exemple.fr' } });
  assert.equal(again.status, 200);
  assert.equal(mails.length, before + 1);
});

test('opening the link only asks; its button subscribes (a mail scanner opening links subscribes no one)', async () => {
  const link = linkOf('lea.martin@exemple.fr');
  const page = await go(`${link.pathname}${link.search}`);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /Confirmer mon inscription/);
  assert.equal(sql("SELECT COUNT(*) AS n FROM clients WHERE email = 'lea.martin@exemple.fr'")[0].n, 0);
  // a wrong key: refused
  const wrong = await go(`${link.pathname}?e=${encodeURIComponent('lea.martin@exemple.fr')}&t=${'0'.repeat(32)}`, { method: 'POST', origin: '' });
  assert.equal(wrong.status, 400);
  const ok = await go(`${link.pathname}${link.search}`, { method: 'POST', origin: '' });
  assert.equal(ok.status, 200);
  assert.match(await ok.text(), /Inscription confirmée/);
  const [k] = sql("SELECT * FROM clients WHERE email = 'lea.martin@exemple.fr'");
  assert.ok(k.news_optin > 0);
  assert.equal(k.news_off, 0);
  assert.ok(k.mail_token);
  assert.equal(sql('SELECT COUNT(*) AS n FROM lettre_wait')[0].n, 0);
  // the link followed twice: still fine
  const twice = await go(`${link.pathname}${link.search}`, { method: 'POST', origin: '' });
  assert.equal(twice.status, 200);
});

test('a subscriber who is not a client is in the campaigns; a prospect is not; the link of the e-mails stops them', async () => {
  const now = Date.now();
  run("INSERT INTO clients (first, last, email, phone, created, last_seen) VALUES ('Paul', 'Prospect', 'paul@exemple.fr', '', ?, ?)", now, now);
  const id = (await db(env, 'campaign/create', { name: 'Test', subject: 'Test', title: 'Test', text: 'Bonjour', now })).id;
  const { audience } = await db(env, 'campaign/get', { id });
  const emails = audience.rows.map((r) => r.email);
  assert.ok(emails.includes('lea.martin@exemple.fr'));
  assert.ok(!emails.includes('paul@exemple.fr'));
  const [k] = sql("SELECT id, mail_token FROM clients WHERE email = 'lea.martin@exemple.fr'");
  const off = await go(`/api/desinscription?c=${k.id}&t=${k.mail_token}`, { method: 'POST', form: { on: '0' }, origin: '' });
  assert.equal(off.status, 200);
  const after = (await db(env, 'campaign/get', { id })).audience.rows.map((r) => r.email);
  assert.ok(!after.includes('lea.martin@exemple.fr'));
  // signing up again starts over with a new confirmation
  const before = mails.length;
  await go('/api/lettre', { method: 'POST', form: { email: 'lea.martin@exemple.fr' } });
  assert.equal(mails.length, before + 1);
});

test('robots, bad addresses and other sites: nothing sent', async () => {
  const before = mails.length;
  const trap = await go('/api/lettre', { method: 'POST', form: { email: 'robot@exemple.fr', _gotcha: 'x' } });
  assert.equal(trap.status, 200);
  const bad = await go('/api/lettre', { method: 'POST', form: { email: 'pas-une-adresse' } });
  assert.equal(bad.status, 400);
  const other = await go('/api/lettre', { method: 'POST', form: { email: 'autre@exemple.fr' }, origin: 'https://ailleurs.example' });
  assert.equal(other.status, 403);
  assert.equal(mails.length, before);
  assert.equal(sql("SELECT COUNT(*) AS n FROM lettre_wait WHERE email IN ('robot@exemple.fr', 'autre@exemple.fr')")[0].n, 0);
  // a GET of the sign-up: back to the form
  const get = await go('/api/lettre');
  assert.equal(get.status, 302);
  assert.equal(get.headers.get('location'), `${SITE}/actualites/#lettre`);
});

test('client e-mails off: the sign-up says so and sends nothing', async () => {
  const before = mails.length;
  const res = await worker.fetch(new Request(`${SELF}/api/lettre`, { method: 'POST', body: new URLSearchParams({ email: 'x@exemple.fr' }), headers: { origin: SITE } }), { ...env, MAIL_CLIENTS: '0' });
  assert.equal(res.status, 503);
  assert.equal(mails.length, before);
});
