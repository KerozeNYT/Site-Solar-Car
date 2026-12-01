// The e-mail campaigns (content/campaigns.js, docs/ATELIER.md « Campagnes e-mail »): the clients
// only (never a prospect), each address once, a gift card in each client's name, a few e-mails at
// a time in the daytime within the day's ceiling, the link to stop the offers, the workshop's pages.
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, createHmac } from 'node:crypto';
import worker, { campaignTick } from '../worker.js';
import { Atelier, db, checkCode } from '../store.js';
import { utcToZoned, zonedToUtc, addDays } from '../schedule.js';
import { campaignSeeds } from '../../content/campaigns.js';
import { campaignMail, niceName, withName } from '../mail.js';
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
  ATELIER: fakeDO(Atelier),
  ATELIER_SECRET: 'secret-de-test',
};
const { mails, resend, sessions } = installFakes({ CAR, HOME, PERSO });
const sql = (q, ...b) => env.ATELIER.db.prepare(q).all(...b);
const run = (q, ...b) => env.ATELIER.db.prepare(q).run(...b);
let cookie = '';
const go = (path, { method = 'GET', form, body, headers = {} } = {}) =>
  worker.fetch(new Request(`${SELF}${path}`, { method, body: form ? new URLSearchParams(form) : body, redirect: 'manual', headers: { origin: method === 'GET' ? undefined : SELF, cookie, ...headers } }), env);
const where = (res) => new URL(res.headers.get('location'), SELF);
const today = utcToZoned(Date.now(), TZ).date;
/** a time of a day to come, in Paris */
const at = (days, time) => zonedToUtc(addDays(today, days), time, TZ);
const until = addDays(today, 90);

let campaign = 0;
const ids = {};

test('the client file: clients, a prospect, a pro, a double, a bad address, one who stopped the offers', async () => {
  await db(env, 'campaigns/list', {});
  const now = Date.now();
  const add = (key, first, last, email, { since = now, ctype = '', off = 0 } = {}) => {
    run('INSERT INTO clients (first, last, email, phone, created, last_seen, client_since, ctype, news_off) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', first, last, email, '', now, now - Object.keys(ids).length, since, ctype, off);
    ids[key] = sql('SELECT last_insert_rowid() AS id')[0].id;
  };
  add('jean', 'JEAN', 'DUPONT', 'Jean.Dupont@example.com');
  add('marie', 'Marie', 'Prospect', 'marie@example.com', { since: 0 }); // a quote asked, nothing more
  add('garage', 'Paul', 'Garage', 'garage@example.com', { ctype: 'pro' });
  add('double', 'Jean', 'Dupont', 'jean.dupont@example.com');
  add('bad', 'Luc', 'Faux', 'luc@');
  add('stop', 'Anne', 'Stop', 'anne@example.com', { off: now - DAY });
  add('nomail', 'Sans', 'Mail', '');
  for (const [i, f] of ['Lina', 'Hugo', 'Emma', 'Nora'].entries()) add(`c${i}`, f, 'Client', `${f.toLowerCase()}@example.com`);
  assert.equal(sql('SELECT COUNT(*) AS n FROM clients')[0].n, 11);
});

test('Christmas 2026 is written once as a draft: −15 % NOEL and a 20 € card, nothing sent', async () => {
  const { campaigns } = await db(env, 'campaigns/list', {});
  assert.equal(campaigns.length, 1);
  const c = campaigns[0];
  campaign = c.id;
  const seed = campaignSeeds[0];
  assert.equal(c.name, 'Noël 2026');
  assert.equal(c.status, 'brouillon');
  assert.equal(c.code, 'NOEL');
  assert.equal(c.gift, 20);
  assert.equal(c.look, 'noel');
  assert.equal(utcToZoned(c.gift_until, TZ).date, seed.giftUntil);
  assert.match(c.text, /double cadeau/);
  assert.match(c.text, /cumulable avec le code NOEL/);
  assert.equal(c.counts.total, 0);
  // written once: a second start of the object does not add it again
  await db(env, 'campaigns/list', {});
  assert.equal((await db(env, 'campaigns/list', {})).campaigns.length, 1);
  assert.equal(mails.length, 0);
});

test('who receives it: the clients with an e-mail, each address once; never a prospect, a pro (unless asked), one who stopped', async () => {
  const { audience: a } = await db(env, 'campaign/get', { id: campaign });
  assert.deepEqual(
    a.rows.map((r) => r.email),
    ['jean.dupont@example.com', 'lina@example.com', 'hugo@example.com', 'emma@example.com', 'nora@example.com']
  );
  assert.equal(a.count, 5);
  assert.equal(a.prospects, 1);
  assert.equal(a.pros, 1);
  assert.equal(a.doubles, 1);
  assert.equal(a.invalid, 1);
  assert.equal(a.off, 1);
  assert.equal(a.noEmail, 1);
});

test('the e-mail: « Bonjour Prénom », the card in the name, the code and the card in the booking link, the link to stop', () => {
  assert.equal(niceName('JEAN'), 'Jean');
  assert.equal(niceName('jean-pierre'), 'Jean-Pierre');
  assert.equal(niceName('McLaren'), 'McLaren');
  assert.equal(withName('Bonjour {prénom},', ''), 'Bonjour,');
  const c = { ...campaignSeeds[0], id: 1, gift_until: Date.now() + 90 * DAY, promo: { percent: 15, amount: 0, expires: Date.now() + 25 * DAY } };
  const gift = { code: 'CADEAU-AAAA-BBBB', amount: 20, look: 'noel', to_name: 'Jean Dupont', sender: '', expires: c.gift_until, viewUrl: `${SITE}/carte-cadeau/voir/?c=CADEAU-AAAA-BBBB&t=x` };
  const m = campaignMail(env, c, { clientId: 7, email: 'jean@example.com', first: 'JEAN', last: 'DUPONT', token: 'abc', gift });
  assert.equal(m.subject, '🎄 Jean, votre carte cadeau de 20 € pour Noël');
  assert.deepEqual(m.to, ['jean@example.com']);
  assert.equal(m.bcc, undefined);
  assert.match(m.headers['List-Unsubscribe'], /^<https:\/\/[^>]+\/api\/desinscription\?c=7&t=abc>$/);
  assert.equal(m.headers['List-Unsubscribe-Post'], 'List-Unsubscribe=One-Click');
  assert.match(m.html, /Bonjour Jean,/);
  assert.match(m.html, /Pour Jean Dupont/);
  assert.match(m.html, /CADEAU-AAAA-BBBB/);
  assert.match(m.html, /cadeau-noel\.jpg/);
  // the buttons through the server (the click noted, then the page); the pages themselves without a key
  for (const b of ['reserver', 'devis', 'carte']) assert.ok(m.html.includes(`/api/clic?c=1&amp;k=7&amp;t=abc&amp;b=${b}`), b);
  const direct = campaignMail(env, c, { clientId: 7, email: 'jean@example.com', first: 'Jean', token: '', gift });
  assert.ok(direct.html.includes(`${SITE}/reservation/?code=NOEL&amp;cadeau=CADEAU-AAAA-BBBB`));
  assert.ok(direct.html.includes(`${SITE}/contact/?code=NOEL`));
  assert.match(m.html, /Voir ma carte en 3D/);
  assert.match(m.html, /−15 %/);
  assert.match(m.html, /Ne plus recevoir nos offres/);
  assert.match(m.html, /<b style="color:#ffffff">double cadeau<\/b>/);
  assert.doesNotMatch(m.html, /\*\*/);
  // the text version: the same, without the stars
  assert.match(m.text, /Bonjour Jean,/);
  assert.match(m.text, /Ne plus recevoir nos offres : https:\/\/.+\/api\/desinscription\?c=7&t=abc/);
  assert.doesNotMatch(m.text, /\*\*/);
  // the workshop's test: no link to stop, « [Essai] »
  const t = campaignMail(env, c, { clientId: 0, email: CAR, first: 'Nicolas', token: '', gift }, { test: true });
  assert.match(t.subject, /^\[Essai\] 🎄 Nicolas,/);
  assert.equal(t.headers, undefined);
  assert.match(t.html, /Essai pour l’atelier/);
});

test('the workshop: the tab, the draft, the preview; no launch before a test e-mail', async () => {
  // signed in with the code e-mailed to the workshop
  await go('/atelier/connexion/code', { method: 'POST' });
  const code = mails.at(-1).subject.match(/(\d{6})$/)[1];
  const ok = await go('/atelier/connexion', { method: 'POST', form: { code } });
  cookie = ok.headers.get('set-cookie').split(';')[0];
  mails.length = 0;
  const list = await (await go('/atelier/campagnes')).text();
  assert.match(list, /Campagnes <em>e-mail<\/em>/);
  assert.match(list, /Noël 2026/);
  assert.match(list, /Jamais les prospects/);
  const page = await (await go(`/atelier/campagnes/${campaign}`)).text();
  assert.match(page, /5<\/b><span>clients recevront l’e-mail/);
  assert.match(page, /1<\/b> prospect \(devis seulement/);
  assert.match(page, /Lancer la campagne/);
  const preview = await (await go(`/atelier/campagnes/${campaign}/apercu`)).text();
  assert.match(preview, /rien n’a été envoyé/);
  assert.match(preview, /Bonjour Jean,/);
  assert.match(preview, /Pour Jean Dupont/);
  // a launch before any test: refused
  const no = await go(`/atelier/campagnes/${campaign}/lancer`, { method: 'POST', form: { confirme: '1' } });
  assert.match(where(no).searchParams.get('err'), /essai/);
  assert.equal(mails.length, 0);
});

test('saved: a code that does not exist refused; the card valid until a day to come; a change asks for a new test', async () => {
  const c = (await db(env, 'campaign/get', { id: campaign })).campaign;
  const form = { name: c.name, subject: c.subject, title: c.title, text: c.text, outro: c.outro, code: 'INCONNU', gift: '20', until, look: 'noel', perDay: '3' };
  const bad = await go(`/atelier/campagnes/${campaign}/enregistrer`, { method: 'POST', form });
  assert.match(where(bad).searchParams.get('err'), /INCONNU n’existe pas/);
  const past = await go(`/atelier/campagnes/${campaign}/enregistrer`, { method: 'POST', form: { ...form, code: 'NOEL', until: addDays(today, -1) } });
  assert.match(where(past).searchParams.get('err'), /date à venir/);
  const good = await go(`/atelier/campagnes/${campaign}/enregistrer`, { method: 'POST', form: { ...form, code: 'NOEL' } });
  assert.equal(where(good).searchParams.get('ok'), 'Enregistré.');
  const saved = (await db(env, 'campaign/get', { id: campaign })).campaign;
  assert.equal(saved.per_day, 3);
  assert.equal(utcToZoned(saved.gift_until, TZ).date, until);
  // the test e-mail: to the workshop, « Bonjour Nicolas », the sample card; nothing to the clients
  const sent = await go(`/atelier/campagnes/${campaign}/essai`, { method: 'POST', form: {} });
  assert.match(where(sent).searchParams.get('ok'), /Essai envoyé/);
  assert.equal(mails.length, 1);
  assert.deepEqual(mails[0].to, [CAR]);
  assert.match(mails[0].subject, /^\[Essai\] 🎄 Nicolas, votre carte cadeau de 20 € pour Noël$/);
  assert.match(mails[0].html, /CADEAU-XXXX-XXXX/);
  assert.ok((await db(env, 'campaign/get', { id: campaign })).campaign.tested > 0);
  // the message changed: the test is to send again
  const changed = await go(`/atelier/campagnes/${campaign}/enregistrer`, { method: 'POST', form: { ...form, code: 'NOEL', title: 'Joyeux Noël, {prénom}' } });
  assert.match(where(changed).searchParams.get('ok'), /renvoyez-vous un essai/);
  assert.equal((await db(env, 'campaign/get', { id: campaign })).campaign.tested, 0);
  await go(`/atelier/campagnes/${campaign}/essai`, { method: 'POST', form: {} });
  mails.length = 0;
});

test('a client taken off the list, put back, taken off again; then the launch', async () => {
  await go(`/atelier/campagnes/${campaign}/retirer`, { method: 'POST', form: { client: String(ids.c3) } });
  assert.equal((await db(env, 'campaign/get', { id: campaign })).audience.count, 4);
  await go(`/atelier/campagnes/${campaign}/remettre`, { method: 'POST', form: { client: String(ids.c3) } });
  assert.equal((await db(env, 'campaign/get', { id: campaign })).audience.count, 5);
  await go(`/atelier/campagnes/${campaign}/retirer`, { method: 'POST', form: { client: String(ids.c3) } });
  const no = await go(`/atelier/campagnes/${campaign}/lancer`, { method: 'POST', form: {} });
  assert.match(where(no).searchParams.get('err'), /Cochez/);
  const yes = await go(`/atelier/campagnes/${campaign}/lancer`, { method: 'POST', form: { confirme: '1' } });
  assert.match(where(yes).searchParams.get('ok'), /Campagne lancée pour 4 clients.+Rien ne part avant/);
  const r = await db(env, 'campaign/get', { id: campaign });
  assert.equal(r.campaign.status, 'en cours');
  assert.equal(r.counts.attente, 4);
  // nothing leaves at once
  assert.equal(mails.length, 0);
});

test('the batch of the day: prepared, read, one taken off (the next one comes in), approved; nothing leaves before', async () => {
  // launched, nothing approved yet: at 7:30 the workshop is told the batch is ready (once a day);
  // nothing leaves
  assert.deepEqual(await campaignTick(env, at(1, '07:30')), { asked: 3 });
  assert.deepEqual(await campaignTick(env, at(1, '07:30')), { asked: 0 });
  const first = await campaignTick(env, at(1, '10:02'));
  assert.equal(first.idle, true);
  assert.equal(first.ask, 0);
  assert.equal(mails.length, 0);
  const home = await (await go('/atelier')).text();
  assert.match(home, /3 e-mails de campagne à valider/);
  let page = await (await go(`/atelier/campagnes/${campaign}`)).text();
  assert.match(page, /Le lot du jour/);
  assert.match(page, /Valider ces 3 envois/);
  assert.match(page, /data-refresh/);
  let { batch } = await db(env, 'campaign/get', { id: campaign, now: at(1, '10:20') });
  assert.deepEqual(batch.rows.map((x) => x.email), ['jean.dupont@example.com', 'lina@example.com', 'hugo@example.com']);
  // Hugo taken off: Emma comes in
  const off = await go(`/atelier/campagnes/${campaign}/retirer`, { method: 'POST', form: { client: String(ids.c1), retour: 'lot' } });
  assert.equal(where(off).hash, '#lot');
  assert.match(where(off).searchParams.get('ok'), /le suivant de la liste arrive en bas/);
  ({ batch } = await db(env, 'campaign/get', { id: campaign, now: at(1, '10:20') }));
  assert.deepEqual(batch.rows.map((x) => x.email), ['jean.dupont@example.com', 'lina@example.com', 'emma@example.com']);
  // approved: exactly the clients shown
  const form = new URLSearchParams();
  for (const x of batch.rows) form.append('ids', String(x.client_id));
  const ok = await worker.fetch(new Request(`${SELF}/atelier/campagnes/${campaign}/valider`, { method: 'POST', body: form, redirect: 'manual', headers: { origin: SELF, cookie } }), env);
  assert.match(where(ok).searchParams.get('ok'), /3 envois validés/);
  assert.equal((await db(env, 'campaign/get', { id: campaign, now: at(1, '10:20') })).batch.rows.length, 0);
  // Hugo put back (the list « Retirés »): waiting again, for a next batch
  page = await (await go(`/atelier/campagnes/${campaign}?voir=annule`)).text();
  assert.match(page, /Hugo Client/);
  await go(`/atelier/campagnes/${campaign}/remettre`, { method: 'POST', form: { client: String(ids.c1), retour: 'qui' } });
  assert.equal((await db(env, 'campaign/get', { id: campaign })).counts.attente, 1);
});

test('sent by itself once approved: never at night, a few every 10 minutes, within the ceiling of the day; each client its own card', async () => {
  // outside the hours, or not on a tenth minute: nothing
  assert.equal((await campaignTick(env, at(1, '20:05'))).skipped, 'heure');
  assert.equal((await campaignTick(env, at(1, '08:55'))).skipped, 'heure');
  assert.equal((await campaignTick(env, at(1, '10:04'))).skipped, 'heure');
  assert.equal(mails.length, 0);
  // 3 a day: 2 at 10:35, 1 at 10:45, then nothing more that day
  assert.equal((await campaignTick(env, at(1, '10:32'), { max: 2 })).sent, 2);
  assert.equal((await campaignTick(env, at(1, '10:42'), { max: 2 })).sent, 1);
  const capped = await campaignTick(env, at(1, '10:52'), { max: 2 });
  assert.ok(capped.idle && capped.capped);
  assert.equal(mails.length, 3);
  assert.deepEqual(mails.map((m) => m.to[0]).sort(), ['emma@example.com', 'jean.dupont@example.com', 'lina@example.com']);
  const jean = mails.find((m) => m.to[0] === 'jean.dupont@example.com');
  assert.equal(jean.subject, '🎄 Jean, votre carte cadeau de 20 € pour Noël');
  assert.equal(jean.bcc, undefined);
  assert.ok(jean.headers['List-Unsubscribe']);
  const gift = sql("SELECT * FROM gifts WHERE client_id = ? AND source = 'campagne'", ids.jean)[0];
  assert.equal(gift.amount, 20);
  assert.equal(gift.balance, 20);
  assert.equal(gift.paid, 0);
  assert.equal(gift.look, 'noel');
  assert.equal(gift.to_name, 'Jean Dupont');
  assert.equal(utcToZoned(gift.expires, TZ).date, until);
  assert.ok(jean.html.includes(gift.code));
  assert.ok(jean.html.includes('/api/clic?'));
  // one card a client, made once; the client's file untouched (no « last contact » moved)
  assert.equal(sql("SELECT COUNT(*) AS n FROM gifts WHERE source = 'campagne'")[0].n, 3);
  assert.equal(sql('SELECT COUNT(*) AS n FROM clients')[0].n, 11);
  // the campaign's cards are not « sold cards » on the page « Cartes & Premium »
  const gl = await db(env, 'gifts/list', {});
  assert.equal(gl.gifts.length, 0);
  assert.equal(gl.sold.n, 0);
  const r = await db(env, 'campaign/get', { id: campaign });
  assert.equal(r.counts.envoye, 3);
  assert.equal(r.counts.attente, 1);
  assert.equal(r.gifts.n, 3);
  // the snapshot: who got it, live
  const page = await (await go(`/atelier/campagnes/${campaign}`)).text();
  assert.match(page, /Qui a reçu l’e-mail/);
  assert.match(page, /Envoyés <b>3<\/b>/);
  assert.match(page, /Jean Dupont|JEAN DUPONT/);
  const found = await (await go(`/atelier/campagnes/${campaign}?voir=tous&q=emma`)).text();
  assert.match(found, /emma@example\.com/);
  assert.doesNotMatch(found, /lina@example\.com/);
});

test('the clicks: each button through the server, noted for the client (not a scanner, not a forged key), then its page', async () => {
  const jean = mails.find((m) => m.to[0] === 'jean.dupont@example.com');
  const links = Object.fromEntries([...jean.html.matchAll(/href="([^"]+\/api\/clic\?[^"]+)"/g)].map(([, h]) => h.replace(/&amp;/g, '&')).map((h) => [new URL(h).searchParams.get('b'), h]));
  assert.deepEqual(Object.keys(links).sort(), ['carte', 'devis', 'reserver']);
  assert.match(jean.text, /\/api\/clic\?/);
  assert.match(jean.html, /Les boutons passent par notre site/);
  const gift = sql("SELECT code FROM gifts WHERE client_id = ? AND source = 'campagne'", ids.jean)[0].code;
  // (sent two minutes ago)
  run('UPDATE campaign_sends SET at = ? WHERE campaign = ? AND client_id = ?', Date.now() - 120000, campaign, ids.jean);
  const open = (href, ua) => worker.fetch(new Request(href.replace(/^https:\/\/[^/]+/, SELF), { redirect: 'manual', headers: { 'user-agent': ua } }), env);
  const phone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148';
  // a mail scanner opening the link: led on, not counted
  const scan = await open(links.reserver, 'Microsoft Office SafeLinks');
  assert.equal(scan.status, 302);
  assert.equal((await db(env, 'campaign/get', { id: campaign })).clicked, 0);
  // the client: led to the booking page with the code and the card, counted
  const res = await open(links.reserver, phone);
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('location'), `${SITE}/reservation/?code=NOEL&cadeau=${gift}`);
  const card = await open(links.carte, phone);
  assert.match(card.headers.get('location'), new RegExp(`^${SITE}/carte-cadeau/voir/\\?c=${gift}&t=[0-9a-f]{24}$`));
  assert.equal((await open(links.devis, phone)).headers.get('location'), `${SITE}/contact/?code=NOEL`);
  // a key that is not his: led on, not counted
  const forged = await open(links.reserver.replace(/t=[0-9a-f]+/, `t=${'0'.repeat(32)}`), phone);
  assert.equal(forged.status, 302);
  const r = await db(env, 'campaign/get', { id: campaign, show: 'clic' });
  assert.equal(r.clicked, 1);
  assert.deepEqual(r.list.rows.map((x) => [x.email, x.clicks, x.clicks_n]), [['jean.dupont@example.com', 'reserver,carte,devis', 3]]);
  const page = await (await go(`/atelier/campagnes/${campaign}?voir=clic`)).text();
  assert.match(page, /1<\/b><span>ont cliqué · 33 % des envoyés/);
  assert.match(page, /a cliqué : Réserver, Voir ma carte, Devis/);
  assert.match(page, /Pas encore cliqué <b>2<\/b>/);
});

test('« Envoyer tout de suite » (1 December 2026): the e-mail to one person at once, its card made; someone new needs a first name and joins the file; never twice, never one who stopped the offers', async () => {
  const n0 = mails.length;
  // someone not in the file: a first name asked, nothing sent
  let res = await go(`/atelier/campagnes/${campaign}/maintenant`, { method: 'POST', form: { email: 'Doslin.Manea@Example.com' } });
  assert.match(where(res).searchParams.get('err'), /indiquez au moins son prénom/);
  assert.equal(where(res).searchParams.get('email'), 'Doslin.Manea@Example.com');
  assert.equal(mails.length, n0);
  // with it: sent now, « Bonjour Doslin », his card, in the file and in « Qui a reçu l'e-mail »
  res = await go(`/atelier/campagnes/${campaign}/maintenant`, { method: 'POST', form: { email: 'Doslin.Manea@Example.com', prenom: 'Doslin', nom: 'Manea' } });
  assert.match(where(res).searchParams.get('ok'), /E-mail de la campagne envoyé à Doslin \(doslin\.manea@example\.com\), avec sa carte cadeau/);
  const m = mails.at(-1);
  assert.equal(m.to[0], 'doslin.manea@example.com');
  assert.match(m.html, /Bonjour Doslin/);
  const k = sql("SELECT * FROM clients WHERE email = 'doslin.manea@example.com'")[0];
  assert.ok(k);
  assert.equal(sql("SELECT COUNT(*) AS n FROM gifts WHERE client_id = ? AND source = 'campagne'", k.id)[0].n, 1);
  assert.equal(sql('SELECT status FROM campaign_sends WHERE campaign = ? AND client_id = ?', campaign, k.id)[0].status, 'envoye');
  // never twice
  res = await go(`/atelier/campagnes/${campaign}/maintenant`, { method: 'POST', form: { email: 'doslin.manea@example.com' } });
  assert.match(where(res).searchParams.get('err'), /Déjà envoyé à doslin\.manea@example\.com le/);
  // one who asked to stop the offers: refused
  const off = sql('SELECT email FROM clients WHERE news_off > 0 AND email <> \'\' LIMIT 1')[0];
  if (off) {
    const before = mails.length;
    res = await go(`/atelier/campagnes/${campaign}/maintenant`, { method: 'POST', form: { email: off.email, prenom: 'X' } });
    assert.match(where(res).searchParams.get('err'), /a demandé à ne plus recevoir les offres/);
    assert.equal(mails.length, before);
  }
  // the form on the page
  const page = await (await go(`/atelier/campagnes/${campaign}`)).text();
  assert.match(page, /Envoyer tout de suite à quelqu’un/);
});

test('the link to stop the offers: a page that asks (a mail scanner opening it changes nothing), then done; one click from Gmail', async () => {
  const k = sql('SELECT id, mail_token FROM clients WHERE id = ?', ids.jean)[0];
  assert.match(k.mail_token, /^[0-9a-f]{32}$/);
  const link = `/api/desinscription?c=${k.id}&t=${k.mail_token}`;
  const ask = await go(link, { headers: { cookie: '' } });
  assert.equal(ask.status, 200);
  assert.match(await ask.text(), /Ne plus recevoir nos offres \?/);
  assert.equal(sql('SELECT news_off FROM clients WHERE id = ?', k.id)[0].news_off, 0);
  const done = await go(link, { method: 'POST', form: { on: '0' }, headers: { cookie: '', origin: '' } });
  assert.match(await done.text(), /Désinscription faite/);
  assert.ok(sql('SELECT news_off FROM clients WHERE id = ?', k.id)[0].news_off > 0);
  // and back
  const back = await go(link, { method: 'POST', form: { on: '1' }, headers: { cookie: '', origin: '' } });
  assert.match(await back.text(), /Vous recevrez de nouveau nos offres/);
  assert.equal(sql('SELECT news_off FROM clients WHERE id = ?', k.id)[0].news_off, 0);
  // one click (RFC 8058): no page, just done
  const one = await go(link, { method: 'POST', form: { 'List-Unsubscribe': 'One-Click' }, headers: { cookie: '', origin: '' } });
  assert.equal(one.status, 200);
  assert.ok(sql('SELECT news_off FROM clients WHERE id = ?', k.id)[0].news_off > 0);
  // a wrong key: refused
  const wrong = await go(`/api/desinscription?c=${k.id}&t=${'0'.repeat(32)}`, { method: 'POST', form: { on: '1' }, headers: { cookie: '', origin: '' } });
  assert.equal(wrong.status, 400);
  // the next campaigns leave him aside; his card says it, and the workshop can put him back
  const card = await (await go(`/atelier/clients/${k.id}`)).text();
  assert.match(card, /désinscrit le/);
  await go(`/atelier/clients/${k.id}/offres`, { method: 'POST', form: { off: '0' } });
  assert.equal(sql('SELECT news_off FROM clients WHERE id = ?', k.id)[0].news_off, 0);
});

test('Resend refusing: the batch goes back in the queue; 3 refusals in a row pause the campaign', async () => {
  // the last client stopped the offers before his turn: said, not sent
  const last = sql("SELECT client_id FROM campaign_sends WHERE campaign = ? AND status = 'attente'", campaign)[0].client_id;
  assert.equal((await db(env, 'campaign/approve', { id: campaign, ids: [last] })).n, 1);
  // (a refusal first: nothing lost, still approved)
  resend.fail = 1;
  const r1 = await campaignTick(env, at(2, '10:02'), { max: 1 });
  assert.match(r1.error, /resend batch 500/);
  assert.equal((await db(env, 'campaign/get', { id: campaign })).counts.valide, 1);
  assert.equal((await db(env, 'campaign/get', { id: campaign })).campaign.fails, 1);
  resend.fail = 2;
  await campaignTick(env, at(2, '10:12'), { max: 1 });
  await campaignTick(env, at(2, '10:22'), { max: 1 });
  const paused = (await db(env, 'campaign/get', { id: campaign })).campaign;
  assert.equal(paused.status, 'pause');
  assert.match(paused.last_error, /500/);
  assert.equal((await campaignTick(env, at(2, '10:32'), { max: 1 })).idle, true);
  const page = await (await go(`/atelier/campagnes/${campaign}`)).text();
  assert.match(page, /Mise en pause toute seule/);
  // going again: the client who stopped meanwhile is left aside, and the campaign ends
  await go(`/atelier/campagnes/${campaign}/reprendre`, { method: 'POST', form: {} });
  run('UPDATE clients SET news_off = ? WHERE id = ?', Date.now(), last);
  const before = mails.length;
  const end = await campaignTick(env, at(2, '10:42'), { max: 1 });
  assert.ok(end.finished);
  assert.equal(mails.length, before);
  const r = await db(env, 'campaign/get', { id: campaign });
  assert.equal(r.campaign.status, 'terminee');
  // (3 by the batches, 1 by « Envoyer tout de suite »)
  assert.deepEqual([r.counts.envoye, r.counts.desinscrit, r.counts.annule, r.counts.attente], [4, 1, 0, 0]);
  const done = await (await go(`/atelier/campagnes/${campaign}`)).text();
  assert.match(done, /Terminée le/);
  assert.doesNotMatch(done, /1 · Le message/);
});

test('a new campaign: blank, no card, no code; a draft is deleted, a launched one is not', async () => {
  const made = await go('/atelier/campagnes/nouvelle', { method: 'POST', form: {} });
  const id = Number(where(made).pathname.split('/').pop());
  const c = (await db(env, 'campaign/get', { id })).campaign;
  assert.equal(c.status, 'brouillon');
  assert.equal(c.gift, 0);
  assert.equal(c.code, '');
  assert.ok((await db(env, 'campaign/delete', { id })).ok);
  assert.equal((await db(env, 'campaign/delete', { id: campaign })).ok, false);
});

test('online: the promotion code and the campaign card together (−15 %, then the card)', async () => {
  const start = addDays(today, -1);
  assert.ok((await db(env, 'promo/save', { code: 'NOELTEST', label: 'Test', percent: 15, starts: start, ends: addDays(today, 30), services: [] })).ok);
  const card = sql("SELECT code FROM gifts WHERE client_id = ? AND source = 'campagne'", ids.c0)[0].code;
  let day = addDays(today, 21);
  while (new Date(`${day}T12:00:00Z`).getUTCDay() !== 3) day = addDays(day, 1);
  const customer = { firstName: 'Lina', lastName: 'Client', email: 'lina@example.com', phone: '06 11 22 33 44', vehicle: 'Clio 5' };
  const call = (path, body) => worker.fetch(new Request(`${SELF}${path}`, { method: 'POST', body: JSON.stringify(body), headers: { origin: SITE, 'content-type': 'application/json' } }), env);
  const r = await call('/api/checkout', { config: { tint: { vehicle: 'berline', formula: 'rear' } }, date: day, time: '10:00', mode: 'deposit', customer, code: 'NOELTEST', gift: card, consent: { terms: true }, back: `${SITE}/reservation/` });
  assert.equal(r.status, 200, await r.clone().text());
  // the rest of the deposit on Stripe: paid
  const s = [...sessions.values()].at(-1);
  s.payment_status = 'paid';
  s.status = 'complete';
  const payload = JSON.stringify({ type: 'checkout.session.completed', data: { object: s } });
  const t = Math.floor(Date.now() / 1000);
  const sig = createHmac('sha256', 'whsec_test').update(`${t}.${payload}`).digest('hex');
  assert.equal((await worker.fetch(new Request(`${SELF}/api/stripe-webhook`, { method: 'POST', body: payload, headers: { 'stripe-signature': `t=${t},v1=${sig}` } }), env)).status, 200);
  const id = s.id;
  const done = await (await worker.fetch(new Request(`${SELF}/api/booking?session=${id}`, { headers: { origin: SITE } }), env)).json();
  // 270 € − 15 % = 229,50 €; the card pays 20 € of it
  assert.equal(done.total, 229.5);
  assert.equal(done.code, 'NOELTEST');
  assert.equal(done.gift.amount, 20);
  assert.equal(sql('SELECT balance FROM gifts WHERE code = ?', card)[0].balance, 0);
  const page = await (await go(`/atelier/campagnes/${campaign}`)).text();
  assert.match(page, /1<\/b><span>carte utilisée · 20\s€/);
});

test('one gift card a booking: never two cards, never a card with a « bon d’achat »; a promotion code, yes', async () => {
  const session = sql("SELECT session FROM bookings WHERE code = 'NOELTEST'")[0].session;
  const mine = sql("SELECT code FROM gifts WHERE client_id = ? AND source = 'campagne'", ids.c0)[0].code;
  const other = sql("SELECT code FROM gifts WHERE client_id = ? AND source = 'campagne'", ids.jean)[0].code;
  // the same card again (what is left on it): yes; another one: no
  assert.equal((await db(env, 'booking/gift-ok', { session, code: mine })).ok, true);
  const no = await db(env, 'booking/gift-ok', { session, code: other });
  assert.match(no.error, /Une seule carte cadeau par rendez-vous/);
  // at the workshop, on the appointment's page: refused, nothing taken off the card
  const res = await go(`/atelier/rdv/r/${session}/cadeau`, { method: 'POST', form: { code: other, montant: '10' } });
  assert.match(where(res).searchParams.get('err'), /ne se cumulent pas entre elles/);
  assert.equal(sql('SELECT balance FROM gifts WHERE code = ?', other)[0].balance, 20);
  // the « bon d'achat » of the J+7: a gift card of the same code; in the « Carte cadeau » field,
  // with a promotion code (one card, one promotion code)
  const bon = await db(env, 'code/create', { owner: 'Emma Client', email: 'emma@example.com', origin: 'bon:test', clientId: ids.c2 });
  const seen = await checkCode(env, bon.code);
  assert.deepEqual([seen.ok, seen.kind, seen.label, seen.balance, seen.owner], [true, 'cadeau', 'Bon d’achat', 20, 'Emma Client']);
  let day = addDays(today, 35);
  while (new Date(`${day}T12:00:00Z`).getUTCDay() !== 3) day = addDays(day, 1);
  const call = (body) => worker.fetch(new Request(`${SELF}/api/checkout`, { method: 'POST', body: JSON.stringify(body), headers: { origin: SITE, 'content-type': 'application/json' } }), env);
  const base = { config: { tint: { vehicle: 'berline', formula: 'rear' } }, date: day, time: '10:00', mode: 'deposit', customer: { firstName: 'Emma', lastName: 'Client', email: 'emma@example.com', phone: '06 22 33 44 55', vehicle: 'Clio 5' }, consent: { terms: true }, back: `${SITE}/reservation/` };
  // typed as the code: told to put it in « Carte cadeau »
  const asCode = await call({ ...base, code: bon.code });
  assert.equal(asCode.status, 400);
  assert.match((await asCode.json()).error, /C’est une carte cadeau/);
  // as the card, with the promotion code: both count
  const r = await call({ ...base, code: 'NOELTEST', gift: bon.code });
  assert.equal(r.status, 200, await r.clone().text());
  const s = [...sessions.values()].at(-1);
  assert.equal(s.metadata.gift, bon.code);
  assert.equal(s.metadata.code, 'NOELTEST');
  assert.equal(sql('SELECT source FROM gifts WHERE code = ?', bon.code)[0].source, 'suivi');
  // the J+7 list sees it as its voucher (used once something is taken off its card)
  assert.equal((await db(env, 'gifts/list', {})).gifts.length, 0);
});

test('a client taken off a campaign is left out of the next ones too, until put back on its card', async () => {
  // Hugo was taken off the day's batch (then put back): Nora, taken off before the launch, stays out
  assert.ok(sql('SELECT camp_off FROM clients WHERE id = ?', ids.c3)[0].camp_off > 0);
  assert.equal(sql('SELECT camp_off FROM clients WHERE id = ?', ids.c1)[0].camp_off, 0);
  const made = await go('/atelier/campagnes/nouvelle', { method: 'POST', form: {} });
  const id = Number(where(made).pathname.split('/').pop());
  const { audience: a } = await db(env, 'campaign/get', { id });
  assert.ok(!a.rows.some((r) => r.id === ids.c3));
  assert.equal(a.aside, 1);
  const page = await (await go(`/atelier/campagnes/${id}`)).text();
  assert.match(page, /1<\/b> retiré d’une campagne précédente/);
  // its card says it; put back there, it is in the next campaigns again
  const card = await (await go(`/atelier/clients/${ids.c3}`)).text();
  assert.match(card, /retiré par vous le/);
  await go(`/atelier/clients/${ids.c3}/campagnes`, { method: 'POST', form: { off: '0' } });
  assert.ok((await db(env, 'campaign/get', { id })).audience.rows.some((r) => r.id === ids.c3));
  // and taken off from its card: out again
  await go(`/atelier/clients/${ids.c3}/campagnes`, { method: 'POST', form: { off: '1' } });
  assert.ok(!(await db(env, 'campaign/get', { id })).audience.rows.some((r) => r.id === ids.c3));
  await db(env, 'campaign/delete', { id });
});

test('the e-mails of the day spread at random over the whole day (9 h to 19 h), never a burst in the morning, all gone by 19 h', async () => {
  const now = Date.now();
  for (let i = 0; i < 60; i++) run('INSERT INTO clients (first, last, email, phone, created, last_seen, client_since) VALUES (?, ?, ?, ?, ?, ?, ?)', `Client${i}`, 'Jour', `jour${i}@example.com`, '', now, now, now);
  const id = (await db(env, 'campaign/create', {})).id;
  const c = (await db(env, 'campaign/get', { id })).campaign;
  assert.ok((await db(env, 'campaign/save', { id, fields: { name: 'Test journée', subject: 'Bonjour {prénom}', title: 'Test', text: 'Bonjour {prénom},\n\nUn test.', outro: c.outro, code: '', gift: 0, look: 'or', perDay: 90 } })).ok);
  await db(env, 'campaign/tested', { id });
  assert.ok((await db(env, 'campaign/launch', { id })).ok);
  const day = 6;
  const { batch } = await db(env, 'campaign/get', { id, now: at(day, '07:30') });
  const approved = (await db(env, 'campaign/approve', { id, ids: batch.rows.map((x) => x.client_id) })).n;
  assert.ok(approved >= 60);
  mails.length = 0;
  const byHour = {};
  let most = 0;
  for (let mins = 9 * 60 + 2; mins < 19 * 60; mins += 5) {
    const t = `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
    const r = await campaignTick(env, at(day, t));
    const n = r.sent || 0;
    most = Math.max(most, n);
    byHour[t.slice(0, 2)] = (byHour[t.slice(0, 2)] || 0) + n;
  }
  // all of them by 19 h, one e-mail each
  assert.equal(mails.length, approved);
  assert.equal(new Set(mails.map((m) => m.to[0])).size, approved);
  // spread: a few at a time, in the morning as in the afternoon (no burst before noon)
  assert.ok(most <= 6, `au plus ${most} d’un coup`);
  const morning = ['09', '10', '11'].reduce((a, h) => a + (byHour[h] || 0), 0);
  const afternoon = ['14', '15', '16', '17', '18'].reduce((a, h) => a + (byHour[h] || 0), 0);
  assert.ok(morning < approved * 0.6, `matin ${morning}`);
  assert.ok(afternoon > approved * 0.25, `après-midi ${afternoon}`);
  assert.ok(Object.keys(byHour).filter((h) => byHour[h] > 0).length >= 8, JSON.stringify(byHour));
  await db(env, 'campaign/state', { id, status: 'arretee' });
});
