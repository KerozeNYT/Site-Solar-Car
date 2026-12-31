// The last day of a promotion (booking/dernier-jour.js, docs/ATELIER.md « Dernier jour »): who the
// e-mails are for, the button to the calendar with the discount on it, sent one by one by the
// workshop, never twice to an address, never to one who stopped the offers or booked since.
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import worker, { lastDayTick } from '../worker.js';
import { Atelier, db } from '../store.js';
import { utcToZoned, zonedToUtc, addDays } from '../schedule.js';
import { withPromo } from '../dernier-jour.js';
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
const { mails, resend } = installFakes({ CAR, HOME, PERSO });
const sql = (q, ...b) => env.ATELIER.db.prepare(q).all(...b);
const run = (q, ...b) => env.ATELIER.db.prepare(q).run(...b);
let cookie = '';
const go = (path, { method = 'GET', form } = {}) =>
  worker.fetch(new Request(`${SELF}${path}`, { method, body: form ? new URLSearchParams(form) : undefined, redirect: 'manual', headers: { origin: method === 'GET' ? undefined : SELF, cookie } }), env);
const where = (res) => new URL(res.headers.get('location'), SELF);
const now = Date.now();
const today = utcToZoned(now, TZ).date;
const list = (at = now) => db(env, 'lastday/list', { now: at });

const LINES = (...l) => l.map(([label, unit, minutes = 150]) => ({ label, detail: '', qty: 1, unit, minutes }));
const ids = {};
let tel = 10;
/** a request, its quote written and sent, its last words */
async function quote(key, first, { status = 'envoye', lines, services = 'Vitres teintées', vehicle = 'Volkswagen Golf 8 2021', devis = {}, amount = 0, talk = [], ago = 5, email = `${key}@example.com` } = {}) {
  const at = now - ago * DAY;
  const r = await db(env, 'request/add', { now: at, customer: { firstName: first, lastName: 'Essai', email, phone: `06 00 00 00 ${email === 'golf@example.com' ? 99 : tel++}`, vehicle }, services, message: 'Bonjour, un devis svp.' });
  const id = r.requestId;
  ids[key] = id;
  const d = lines ? { number: `D-${id}`, sent: at + 3600000, lines, minutes: 150, vehicle, acompte: '30', ...devis } : null;
  run('UPDATE requests SET status = ?, status_at = ?, devis = ?, amount = ?, last_at = ?, token = ? WHERE id = ?', status, at + 3600000, d ? JSON.stringify(d) : '', amount, at + 3600000, 'a'.repeat(31) + (id % 10), id);
  run("INSERT INTO messages (request_id, at, dir, via, text) VALUES (?, ?, 'in', 'site', 'Bonjour, un devis svp.')", id, at);
  run("INSERT INTO messages (request_id, at, dir, via, text) VALUES (?, ?, 'out', 'atelier', 'Voici votre devis.')", id, at + 3600000);
  for (const [i, [dir, text]] of talk.entries()) run("INSERT INTO messages (request_id, at, dir, via, text) VALUES (?, ?, ?, 'mail', ?)", id, at + (i + 2) * 3600000, dir, text);
  return id;
}

test('no promotion ending today: nothing prepared, the page says so', async () => {
  await db(env, 'campaigns/list', { now });
  run('UPDATE promos SET active = 0');
  await quote('golf', 'Julie', { lines: LINES(['Vitres teintées — 3/4 arrière', 270]) });
  const r = await list();
  assert.equal(r.promo, null);
  assert.equal((await db(env, 'lastday/count', { now })).n, 0);
  // a code that ends tomorrow, one for the members, one used once: not the day
  await db(env, 'promo/save', { code: 'DEMAIN', percent: 10, starts: today, ends: addDays(today, 1) });
  await db(env, 'promo/save', { code: 'MEMBRES', percent: 20, starts: today, ends: today, members: true });
  await db(env, 'promo/save', { code: 'UNEFOIS', percent: 30, starts: today, ends: today, maxUses: 1 });
  assert.equal((await list()).promo, null);
});

test('who the e-mails are for: the quotes without a booking, each address once, each with the right button', async () => {
  await db(env, 'promo/save', { code: 'FETES', label: 'Fêtes', percent: 15, starts: addDays(today, -20), ends: today });
  await quote('deux', 'Karim', { lines: LINES(['Vitres teintées — Complet', 320], ['Covering — Toit', 300, 240]), devis: { remise: '20', remiseType: 'amount' } });
  await quote('tel', 'Louis', { services: 'Vitres teintées, Feux teintés', amount: 400 }); // a price written, no quote: the site's booking
  await quote('ciel', 'Emma', { services: 'Ciel étoilé', amount: 900 }); // accepted, then a call
  await quote('demande', 'Nora', { status: 'reponse', lines: LINES(['Feux teintés — Feux arrière', 120]), talk: [['in', 'Merci, je réfléchis.']] });
  await quote('oubli', 'Paul', { status: 'sans_suite', lines: LINES(['Vitres teintées — 3/4 arrière', 250]), ago: 20 });
  // left out
  await quote('refus', 'Marc', { status: 'sans_suite', lines: LINES(['Vitres teintées — 3/4 arrière', 250]), talk: [['in', 'Non merci.'], ['out', 'Pas de souci !']], ago: 20 });
  await quote('stop', 'Anne', { lines: LINES(['Vitres teintées — 3/4 arrière', 250]) });
  run('UPDATE clients SET news_off = ? WHERE email = ?', now, 'stop@example.com');
  await quote('pris', 'Hugo', { lines: LINES(['Vitres teintées — 3/4 arrière', 250]) });
  await db(env, 'booking/add', { now: now - DAY, session: 'cs_pris', date: addDays(today, 10), time: '09:00', minutes: 120, items: [{ label: 'Vitres teintées', price: 250 }], total: 250, paid: 75, mode: 'deposit', customer: { firstName: 'Hugo', lastName: 'Essai', email: 'pris@example.com', phone: '' } });
  run("UPDATE requests SET status = 'envoye' WHERE id = ?", ids.pris);
  await quote('nouveau', 'Zoé', { status: 'nouveau', ago: 0 });
  await quote('vieux', 'Ines', { lines: LINES(['Vitres teintées — 3/4 arrière', 250]), ago: 200 });
  await quote('golf2', 'Julie', { email: 'golf@example.com', lines: LINES(['Feux teintés — Feux arrière', 120]), ago: 40 }); // the same address
  await quote('deja', 'Omar', { lines: LINES(['Vitres teintées — Complet', 400]), devis: { code: 'FETES', codeOff: 60, codeLabel: 'Code FETES (−15 %)' } });

  const r = await list();
  assert.equal(r.promo.code, 'FETES');
  assert.deepEqual(r.todo.map((x) => x.first).sort(), ['Emma', 'Julie', 'Karim', 'Louis', 'Nora', 'Paul']);
  assert.deepEqual(r.todo.slice(-2).map((x) => [x.first, x.group]), [['Nora', 'ecrit'], ['Paul', 'ferme']]);
  // the code already on the quote stays after today: no « dernier jour » for it
  assert.deepEqual(r.kept.map((x) => [x.who, x.total]), [['Omar Essai', 340]]);
  const by = Object.fromEntries(r.todo.map((x) => [x.first, x]));
  assert.equal(by.Julie.key, `d${ids.golf}`);
  assert.equal(by.Julie.mode, 'agenda');
  assert.match(by.Julie.href, new RegExp(`^${SITE}/devis/\\?n=${ids.golf}&t=[0-9a-f]{32}&choix=1&code=FETES$`));
  assert.equal(by.Julie.after, 229.5);
  // the code on the lines, then the quote's own discount: as its page counts it
  assert.equal(by.Karim.total, 600);
  assert.equal(by.Karim.after, 507);
  assert.equal(by.Karim.remise, 20);
  assert.equal(by.Louis.mode, 'reservation');
  assert.equal(by.Louis.href, `${SITE}/reservation/?code=FETES`);
  assert.equal(by.Emma.mode, 'rappel');
  assert.match(by.Emma.href, /&rappel=1$/);
});

test('the sums shown are those of the quote’s page with the code', async () => {
  for (const key of ['golf', 'deux', 'demande']) {
    const t = sql('SELECT token FROM requests WHERE id = ?', ids[key])[0].token;
    const res = await worker.fetch(new Request(`${SELF}/api/devis/prix`, { method: 'POST', headers: { origin: SITE }, body: JSON.stringify({ n: ids[key], t, code: 'FETES' }) }), env);
    const j = await res.json();
    assert.equal(j.ok, true, JSON.stringify(j));
    const x = (await list()).todo.find((y) => y.key === `d${ids[key]}`);
    assert.equal(x.after, j.total, key);
    // and the calendar opens for it
    const cal = await (await worker.fetch(new Request(`${SELF}/api/devis/creneaux?n=${ids[key]}&t=${t}`, { headers: { origin: SITE } }), env)).json();
    assert.equal(cal.ok, true);
  }
  // a code kept to some services: only those lines
  assert.deepEqual(withPromo({ lines: LINES(['Vitres teintées — Complet', 300], ['Detailing', 200]), discount: 0, total: 500 }, { percent: 10, amount: 0, services: ['tint'] }), { off: 30, after: 470 });
  assert.deepEqual(withPromo({ lines: LINES(['Detailing', 200]), discount: 0, total: 200 }, { percent: 10, amount: 0, services: ['tint'] }), { off: 0, after: 200 });
});

test('the clients who clicked the campaign without booking are there too, with their gift card', async () => {
  run('INSERT INTO clients (first, last, email, phone, vehicles, created, last_seen, client_since) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', 'LINA', 'Client', 'lina@example.com', '', 'Peugeot 208 (2020) — AA-111-AA', now, now, now);
  run('INSERT INTO clients (first, last, email, phone, created, last_seen, client_since) VALUES (?, ?, ?, ?, ?, ?, ?)', 'Theo', 'Client', 'theo@example.com', '', now, now, now);
  const cid = (e) => sql('SELECT id FROM clients WHERE email = ?', e)[0].id;
  const { campaigns } = await db(env, 'campaigns/list', { now });
  const c = campaigns[0].id;
  run("UPDATE campaigns SET code = 'FETES', status = 'terminee', launched = ? WHERE id = ?", now - 10 * DAY, c);
  const g = await db(env, 'gift/create', { now: now - 9 * DAY, session: `campagne-${c}-${cid('lina@example.com')}`, amount: 20, paid: 0, look: 'noel', toName: 'Lina Client', delivery: 'moi', clientId: cid('lina@example.com'), source: 'campagne', note: 'Noël', expires: now + 60 * DAY, live: true });
  run("INSERT INTO campaign_sends (campaign, client_id, email, first, last, status, gift, at, clicked, clicks, clicks_n) VALUES (?, ?, ?, 'LINA', 'Client', 'envoye', ?, ?, ?, 'reserver', 1)", c, cid('lina@example.com'), 'lina@example.com', g.row.code, now - 9 * DAY, now - 8 * DAY);
  run("INSERT INTO campaign_sends (campaign, client_id, email, first, last, status, at) VALUES (?, ?, ?, 'Theo', 'Client', 'envoye', ?)", c, cid('theo@example.com'), 'theo@example.com', now - 9 * DAY);
  const r = await list();
  const lina = r.todo.find((x) => x.kind === 'client');
  assert.equal(r.todo.filter((x) => x.kind === 'client').length, 1); // Theo never touched it
  assert.equal(lina.group, 'clic');
  assert.equal(lina.car, 'Peugeot 208');
  assert.equal(lina.href, `${SITE}/reservation/?code=FETES&cadeau=${g.row.code}`);
});

test('the pages: the list, one e-mail with its frame, nothing sent by looking', async () => {
  await go('/atelier/connexion/code', { method: 'POST' });
  const code = mails.at(-1).subject.match(/(\d{6})/)[1];
  cookie = (await go('/atelier/connexion', { method: 'POST', form: { code } })).headers.get('set-cookie').split(';')[0];
  const before = mails.length;
  const home = await (await go('/atelier')).text();
  assert.match(home, /Dernier jour −15 % : 7 e-mails à valider/);
  const page = await (await go('/atelier/dernier-jour')).text();
  assert.ok(!/undefined|NaN|\[object|null/.test(page.replace(/<script[^]*?<\/script>/g, '')));
  assert.match(page, /Devis en attente de réponse/);
  assert.match(page, /Clients intéressés par l’offre/);
  assert.match(page, /Pas d’e-mail pour eux/);
  assert.match(page, /a déjà une remise/);
  const one = await (await go(`/atelier/dernier-jour/d${ids.deux}`)).text();
  assert.ok(!/undefined|NaN|\[object|null/.test(one.replace(/<script[^]*?<\/script>/g, '')));
  assert.match(one, /Ce devis a déjà une remise de 20\s€/);
  assert.match(one, /Envoyer à Karim/);
  assert.match(one, /&amp;choix=1&amp;code=FETES&amp;atelier=1/);
  // « Entrée » in the subject presses the first button of the form: it shows, it does not send
  assert.equal(one.slice(one.indexOf('class="card lastday"')).match(/name="geste" value="(\w+)"/)[1], 'voir');
  const wrote = await (await go(`/atelier/dernier-jour/d${ids.demande}`)).text();
  assert.match(wrote, /Merci, je réfléchis\./);
  const res = await go(`/atelier/dernier-jour/d${ids.golf}/email`);
  assert.equal(res.headers.get('x-frame-options'), 'SAMEORIGIN');
  const html = await res.text();
  assert.match(html, /Réserver avec −15\s%/);
  assert.match(html, new RegExp(`/devis/\\?n=${ids.golf}&amp;t=[0-9a-f]{32}&amp;choix=1&amp;code=FETES"`));
  assert.match(html, /votre Volkswagen Golf 8 \(vitres teintées — 3\/4 arrière\)/);
  // the price is discovered on the quote's page (the keys of the links are drawn at random: « 270 » can be in one)
  assert.doesNotMatch(html.replace(/=[0-9a-f]{16,}/g, ''), /270|229/);
  const lina = (await list()).todo.find((x) => x.kind === 'client');
  const gift = await (await go(`/atelier/dernier-jour/${lina.key}/email`)).text();
  assert.match(gift, /Bonjour Lina,/);
  assert.match(gift, /et votre carte cadeau aussi/);
  assert.match(gift, /api\/desinscription/);
  assert.equal(mails.length, before);
});

test('sent on the workshop’s touch only: the client’s e-mail, noted, then the next one', async () => {
  const before = mails.length;
  const key = `d${ids.golf}`;
  // the words changed, seen first
  const seen = await go(`/atelier/dernier-jour/${key}`, { method: 'POST', form: { geste: 'voir', objet: 'Dernier jour, {prénom} !', message: 'Bonjour {prénom},\n\nC’est **ce soir** que ça se termine.' } });
  assert.equal(where(seen).pathname, `/atelier/dernier-jour/${key}`);
  assert.equal(mails.length, before);
  assert.match(await (await go(`/atelier/dernier-jour/${key}/email`)).text(), /C’est <b[^>]*>ce soir<\/b> que ça se termine/);
  // passed, and put back
  await go(`/atelier/dernier-jour/${key}`, { method: 'POST', form: { geste: 'passer' } });
  assert.deepEqual((await list()).passed.map((x) => x.first), ['Julie']);
  await go(`/atelier/dernier-jour/${key}`, { method: 'POST', form: { geste: 'remettre' } });
  // sent
  const res = await go(`/atelier/dernier-jour/${key}`, { method: 'POST', form: { geste: 'envoyer', objet: 'Dernier jour, {prénom} !', message: 'Bonjour {prénom},\n\nC’est **ce soir** que ça se termine.' } });
  assert.match(where(res).searchParams.get('ok'), /Envoyé à Julie\. Voici le suivant\./);
  assert.match(where(res).pathname, /^\/atelier\/dernier-jour\/[dc]\d+$/);
  assert.equal(mails.length, before + 1);
  const m = mails.at(-1);
  assert.deepEqual([m.to].flat(), ['golf@example.com']);
  assert.equal(m.subject, 'Dernier jour, Julie !');
  assert.match(m.html, /choix=1&amp;code=FETES/);
  assert.match(m.text, /code=FETES/);
  assert.match(m.headers['List-Unsubscribe'], /api\/desinscription\?c=\d+&t=[0-9a-f]{32}/);
  const talk = sql('SELECT dir, text FROM messages WHERE request_id = ? ORDER BY at DESC, id DESC LIMIT 2', ids.golf);
  assert.match(talk[0].text, /Relance « dernier jour » envoyée/);
  assert.equal(talk[1].dir, 'out');
  // a second touch: nothing more leaves; her other quote (the same address) does not come back
  await go(`/atelier/dernier-jour/${key}`, { method: 'POST', form: { geste: 'envoyer' } });
  assert.equal(mails.length, before + 1);
  const r = await list();
  assert.ok(!r.todo.some((x) => x.email === 'golf@example.com'));
  assert.deepEqual(r.sent.map((x) => x.who), ['Julie Essai']);
  // the question of a client who wrote last stays to answer
  await go(`/atelier/dernier-jour/d${ids.demande}`, { method: 'POST', form: { geste: 'envoyer' } });
  assert.equal(sql('SELECT status FROM requests WHERE id = ?', ids.demande)[0].status, 'reponse');
  // the link to stop the offers works for one who only asked for a quote
  const stop = m.headers['List-Unsubscribe'].slice(1, -1);
  await worker.fetch(new Request(stop, { method: 'POST', body: 'List-Unsubscribe=One-Click', headers: { 'content-type': 'application/x-www-form-urlencoded' } }), env);
  assert.ok(sql('SELECT news_off FROM clients WHERE email = ?', 'golf@example.com')[0].news_off > 0);
});

test('a price without a calendar: its page shows the discount, accepted before midnight it stays', async () => {
  const n = ids.ciel;
  const t = sql('SELECT token FROM requests WHERE id = ?', n)[0].token;
  const page = async (more = '') => (await worker.fetch(new Request(`${SELF}/api/devis?n=${n}&t=${t}${more}`, { headers: { origin: SITE } }), env)).json();
  // before the e-mail: the client's page as it was; the workshop tries the button
  assert.equal((await page()).amount, 900);
  assert.equal((await page('&atelier=1')).total, 765);
  const x = (await list()).todo.find((y) => y.key === `d${n}`);
  assert.deepEqual([x.total, x.after], [900, 765]);
  await go(`/atelier/dernier-jour/d${n}`, { method: 'POST', form: { geste: 'envoyer' } });
  assert.match(mails.at(-1).html, /Je profite des −15\s%/);
  const p = await page();
  assert.deepEqual([p.lines[0].label, p.lines[0].unit, p.promo.label, p.promo.off, p.discount, p.total, p.bookable], ['Ciel étoilé', 900, 'Code FETES (−15 %)', 135, 135, 765, false]);
  // the promotion over: the full price again
  const ends = sql("SELECT expires FROM promos WHERE code = 'FETES'")[0].expires;
  assert.equal((await db(env, 'lastday/page', { n, t, now: ends + 1000 })).pub, undefined);
  // accepted in time: noted for the workshop, and the page keeps it after
  const ok = await (await worker.fetch(new Request(`${SELF}/api/devis/accepter`, { method: 'POST', headers: { origin: SITE }, body: JSON.stringify({ n, t }) }), env)).json();
  assert.equal(ok.ok, true);
  assert.match(sql("SELECT text FROM messages WHERE request_id = ? AND dir = 'note' ORDER BY id DESC LIMIT 1", n)[0].text, /Code FETES \(−15 %\) : 765 € au lieu de 900 €/);
  assert.equal((await db(env, 'lastday/page', { n, t, now: ends + DAY })).pub.total, 765);
  // a wrong key: nothing
  assert.deepEqual(await db(env, 'lastday/page', { n, t: 'b'.repeat(32), now }), {});
});

test('a sending refused: said, and the e-mail is still to send', async () => {
  const before = mails.length;
  resend.fail = 1;
  const res = await go(`/atelier/dernier-jour/d${ids.tel}`, { method: 'POST', form: { geste: 'envoyer' } });
  resend.fail = 0;
  assert.match(where(res).searchParams.get('err') || '', /parti/);
  assert.ok((await list()).todo.some((x) => x.key === `d${ids.tel}`));
  assert.equal(mails.length, before);
});

test('the workshop told once, in the daytime; the next day, nothing leaves any more', async () => {
  const at = (t) => zonedToUtc(today, t, TZ);
  assert.deepEqual(await lastDayTick(env, at('07:02')), {});
  const first = await lastDayTick(env, at('10:02'));
  assert.equal(first.n, (await list(at('10:02'))).todo.length);
  assert.ok(first.n > 0);
  assert.deepEqual(await lastDayTick(env, at('10:07')), {});
  run("UPDATE promos SET active = 0 WHERE code = 'DEMAIN'");
  const tomorrow = zonedToUtc(addDays(today, 1), '00:01', TZ);
  assert.equal((await list(tomorrow)).promo, null);
  const r = await db(env, 'lastday/take', { key: `d${ids.deux}`, now: tomorrow });
  assert.equal(r.ok, false);
});
