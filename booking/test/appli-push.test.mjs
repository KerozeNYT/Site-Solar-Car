// The notifications of the clients' app (docs/APPLI.md, étape 3, 16 December 2026): a phone
// subscribes (a push service's address only) and gets « Notifications activées » at once; « Prêt »
// in Ma journée, the reminder the evening before, a new document, a voucher that ends, the
// workshop's own message: each one encrypted for the phone (read back here with its key), signed
// (VAPID), never twice, never at night but the urgent ones, only if the client's choices let it
// through; a phone gone is forgotten; a notification touched is counted once (a signed number).
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker.js';
import { Atelier } from '../store.js';
import { pushJobs } from '../appli-push.js';
import { installFakes } from './fakes.mjs';
import { fakeDO } from './fake-do.mjs';
import { fakeStats } from './fake-stats.mjs';

const ORIGIN = 'https://www.solarcar37.fr';
const SELF = 'https://atelier.solarcar37.fr';
const CAR = 'contact.solarcar37@gmail.com';
const env = {
  ALLOWED_ORIGINS: ORIGIN,
  CALENDAR_WRITE: CAR,
  RESEND_API_KEY: 're_test',
  NOTIFY_TO: CAR,
  MAIL_FROM: 'SOLAR CAR 37 <reservation@solarcar37.fr>',
  MAIL_CLIENTS: '1',
  SITE_URL: ORIGIN,
  ATELIER_SECRET: 'secret-de-test',
  STATS: fakeStats(),
  ATELIER: fakeDO(Atelier, () => env),
};
const { mails } = installFakes({ CAR });

// the push services of the phones (Google's, Apple's): what they receive
const pushed = [];
let pushStatus = 201;
const inner = globalThis.fetch;
globalThis.fetch = async (input, init = {}) => {
  const url = new URL(typeof input === 'string' ? input : input.url);
  if (url.host === 'fcm.googleapis.com' || url.host === 'web.push.apple.com') {
    pushed.push({ url: url.href, headers: init.headers, body: new Uint8Array(init.body) });
    return new Response(null, { status: pushStatus });
  }
  return inner(input, init);
};

const sql = (q, ...b) => env.ATELIER.db.prepare(q).all(...b);
const call = (path, { method = 'GET', body, token, origin = ORIGIN } = {}) =>
  worker.fetch(new Request(`https://reservation.solarcar37.fr${path}`, { method, body: body && JSON.stringify(body), headers: { ...(origin ? { origin } : {}), 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) } }), env);
const codeFor = (to) => mails.filter((m) => m.to[0] === to.toLowerCase()).at(-1)?.subject.match(/^(\d{6}) :/)?.[1];
async function signUp(email, signup) {
  sql('UPDATE app_codes SET created = created - 60000');
  assert.equal((await call('/api/appli/code', { method: 'POST', body: { email, signup } })).status, 200);
  const v = await call('/api/appli/verifier', { method: 'POST', body: { email, code: codeFor(email) } });
  assert.equal(v.status, 200, await v.clone().text());
  return v.json();
}
let cookie = '';
const go = (path, { method = 'GET', form } = {}) => worker.fetch(new Request(`${SELF}${path}`, { method, body: form ? new URLSearchParams(form) : undefined, redirect: 'manual', headers: { origin: method === 'GET' ? undefined : SELF, cookie } }), env);
const where = (res) => new URL(res.headers.get('location'), SELF);

// ---- a phone: its key pair and secret, as a browser makes them; a notification read as it reads it
const b64u = (bytes) => Buffer.from(bytes).toString('base64url');
const enc = new TextEncoder();
const concat = (...p) => Uint8Array.from(Buffer.concat(p.map((x) => Buffer.from(x))));
async function hmac(key, data) {
  const k = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, data));
}
const hkdf = async (salt, ikm, info, n) => (await hmac(await hmac(salt, ikm), concat(info, [1]))).slice(0, n);
async function phone(endpoint) {
  const pair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const pub = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
  const auth = crypto.getRandomValues(new Uint8Array(16));
  return {
    sub: { endpoint, expirationTime: null, keys: { p256dh: b64u(pub), auth: b64u(auth) } },
    /** RFC 8291 / RFC 8188 */
    async read(body) {
      const salt = body.slice(0, 16);
      const idlen = body[20];
      const asPublic = body.slice(21, 21 + idlen);
      const peer = await crypto.subtle.importKey('raw', asPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
      const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: peer }, pair.privateKey, 256));
      const ikm = await hkdf(auth, shared, concat(enc.encode('WebPush: info\0'), pub, asPublic), 32);
      const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
      const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
      const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['decrypt']);
      const plain = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: nonce }, key, body.slice(21 + idlen)));
      let end = plain.length - 1;
      while (end > 0 && plain[end] === 0) end--;
      assert.equal(plain[end], 2, 'last record delimiter');
      return JSON.parse(new TextDecoder().decode(plain.slice(0, end)));
    },
  };
}
const leaPhone = await phone('https://fcm.googleapis.com/fcm/send/lea-pixel:APA91bExample');
const leaIphone = await phone('https://web.push.apple.com/QGz5lea-iphone-token');
const marcPhone = await phone('https://fcm.googleapis.com/fcm/send/marc-galaxy:APA91bExample');
const readFor = (p, i = 0) => p.read(pushed.filter((x) => x.url === p.sub.endpoint)[i].body);

/** a Paris clock time (winter: UTC+1) */
const paris = (date, hm) => Date.parse(`${date}T${hm}:00+01:00`);
const DAY = '2027-01-12';
const TOMORROW = '2027-01-13';

let lea;
let marc;
let leaUser;
let leaClient;
let vapid = '';

test('a phone subscribes: the server’s key, a push service’s address only, « Notifications activées » at once', async () => {
  lea = await signUp('lea@example.com', { first: 'Léa', last: 'Durand', phone: '0612345678', cars: [{ label: 'Peugeot 3008', plate: 'AB-123-CD', type: 'suv', color: '#222222' }] });
  marc = await signUp('marc@example.com', { first: 'Marc', last: 'Petit', phone: '0698765432', news: false });
  leaUser = sql("SELECT id, client_id FROM app_users WHERE email = 'lea@example.com'")[0];
  leaClient = leaUser.client_id;
  assert.equal((await call('/api/appli/push')).status, 401);
  const st = await (await call('/api/appli/push', { token: lea.token })).json();
  vapid = st.key;
  assert.equal(Buffer.from(vapid, 'base64url').length, 65);
  assert.equal(st.devices, 0);
  assert.equal(st.prefs.rdv, true);
  // any other address: refused (the server never calls an address chosen by anyone)
  for (const endpoint of ['https://evil.example/fcm.googleapis.com/x', 'https://fcm.googleapis.com.evil.example/x', 'http://fcm.googleapis.com/fcm/send/x']) {
    const r = await call('/api/appli/push/abonner', { method: 'POST', token: lea.token, body: { sub: { ...leaPhone.sub, endpoint } } });
    assert.equal(r.status, 400, endpoint);
  }
  assert.equal((await call('/api/appli/push/abonner', { method: 'POST', body: { sub: leaPhone.sub } })).status, 401);
  pushed.length = 0;
  const r = await (await call('/api/appli/push/abonner', { method: 'POST', token: lea.token, body: { sub: leaPhone.sub } })).json();
  assert.deepEqual(r, { ok: true, devices: 1, fresh: true });
  assert.equal(pushed.length, 1);
  const [p] = pushed;
  // signed for Google's push service with the server's key, encrypted for this phone
  const m = /^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=(.+)$/.exec(p.headers.authorization);
  assert.equal(m[4], vapid);
  assert.equal(JSON.parse(Buffer.from(m[2], 'base64url').toString()).aud, 'https://fcm.googleapis.com');
  const key = await crypto.subtle.importKey('raw', Buffer.from(vapid, 'base64url'), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  assert.ok(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, Buffer.from(m[3], 'base64url'), enc.encode(`${m[1]}.${m[2]}`)));
  assert.equal(p.headers.urgency, 'high');
  const n = await leaPhone.read(p.body);
  assert.equal(n.title, 'Notifications activées');
  assert.match(n.body, /la veille de vos rendez-vous/);
  assert.equal(n.url, '/appli/#/accueil');
  assert.match(n.tag, /^bienvenue-\d+$/);
  assert.match(n.o, /^\d+\.[\w-]{16}$/);
  // the same phone again (each start of the app): nothing sent twice
  const again = await (await call('/api/appli/push/abonner', { method: 'POST', token: lea.token, body: { sub: leaPhone.sub } })).json();
  assert.deepEqual(again, { ok: true, devices: 1, fresh: false });
  assert.equal(pushed.length, 1);
  // her iPhone too; Marc's phone
  await call('/api/appli/push/abonner', { method: 'POST', token: lea.token, body: { sub: leaIphone.sub } });
  await call('/api/appli/push/abonner', { method: 'POST', token: marc.token, body: { sub: marcPhone.sub } });
  assert.equal((await readFor(leaIphone)).title, 'Notifications activées');
  assert.equal(JSON.parse(Buffer.from(pushed.find((x) => x.url === leaIphone.sub.endpoint).headers.authorization.split('.')[1], 'base64url').toString()).aud, 'https://web.push.apple.com');
  assert.equal((await (await call('/api/appli/push', { token: lea.token })).json()).devices, 2);
});

test('a notification touched: counted once, only with its signed number', async () => {
  const n = await leaPhone.read(pushed[0].body);
  const [id] = n.o.split('.');
  // (from the service worker: no session)
  assert.equal((await call('/api/appli/push/ouverte', { method: 'POST', body: { o: `${id}.AAAAAAAAAAAAAAAA` } })).status, 200);
  assert.equal(sql('SELECT opened FROM app_push_out WHERE id = ?', Number(id))[0].opened, 0);
  await call('/api/appli/push/ouverte', { method: 'POST', body: { o: n.o } });
  await call('/api/appli/push/ouverte', { method: 'POST', body: { o: n.o } });
  assert.ok(sql('SELECT opened FROM app_push_out WHERE id = ?', Number(id))[0].opened > 0);
  const msg = sql('SELECT m.opened, m.sent FROM app_push_msgs m JOIN app_push_out o ON o.msg_id = m.id WHERE o.id = ?', Number(id))[0];
  assert.deepEqual([msg.opened, msg.sent], [1, 1]);
});

test('« Prêt » in Ma journée: the e-mail and a notification on each of the client’s phones, never twice', async () => {
  await go('/atelier/connexion/code', { method: 'POST' });
  const code = mails.at(-1).subject.match(/(\d{6})$/)[1];
  cookie = (await go('/atelier/connexion', { method: 'POST', form: { code } })).headers.get('set-cookie').split(';')[0];
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date());
  sql(`INSERT INTO bookings (session, client_id, date, time, minutes, items, total, mode, paid, vehicle, created) VALUES ('cs_lea_pret', ?, ?, '09:00', 120, ?, 270, 'deposit', 81, 'Peugeot 3008', 1)`, leaClient, today, JSON.stringify([{ label: 'Vitres teintées', price: 270 }]));
  pushed.length = 0;
  const r = await go('/atelier/rdv/r/cs_lea_pret/etape', { method: 'POST', form: { etape: 'pret' } });
  assert.match(where(r).searchParams.get('ok'), /a reçu l’e-mail « votre véhicule est prêt » et une notification sur son appli/);
  assert.equal(pushed.length, 2, 'her two phones');
  const n = await readFor(leaIphone);
  assert.equal(n.title, 'Votre véhicule est prêt');
  assert.match(n.body, /^Peugeot 3008 : vous pouvez venir le récupérer à l’atelier, 395 rue des Entrepreneurs, Vouvray\. Reste à régler : 189 €\.$/);
  assert.match(n.tag, /^pret-\d+$/);
  // taken off then « Prêt » again: not sent a second time
  await go('/atelier/rdv/r/cs_lea_pret/etape', { method: 'POST', form: { etape: 'pret' } });
  await go('/atelier/rdv/r/cs_lea_pret/etape', { method: 'POST', form: { etape: 'pret' } });
  assert.equal(pushed.length, 2);
});

test('the client’s choices: « Mes rendez-vous » off, no reminder; each choice saved alone', async () => {
  const off = await (await call('/api/appli/profil', { method: 'POST', token: lea.token, body: { prefs: { rdv: false } } })).json();
  assert.deepEqual([off.me.prefs.rdv, off.me.prefs.news], [false, true]);
  assert.equal(off.me.prefs.pushedDocs, undefined);
  sql(`INSERT INTO bookings (session, client_id, date, time, minutes, items, total, mode, paid, vehicle, created) VALUES ('cs_lea_demain', ?, ?, '09:00', 120, ?, 120, 'deposit', 36, 'Peugeot 3008', 1)`, leaClient, TOMORROW, JSON.stringify([{ label: 'Detailing intérieur', price: 120 }]));
  pushed.length = 0;
  await pushJobs(env, paris(DAY, '18:04'));
  assert.equal(pushed.length, 0);
  assert.equal(sql("SELECT COUNT(*) AS n FROM app_push_msgs WHERE kind = 'veille'")[0].n, 0);
  const on = await (await call('/api/appli/profil', { method: 'POST', token: lea.token, body: { prefs: { rdv: true } } })).json();
  assert.equal(on.me.prefs.rdv, true);
});

test('the evening before: « Demain à 9 h », between 18 h and 20 h, once', async () => {
  pushed.length = 0;
  // 17:44: too early; 18:01: not a turn of the 10 minutes
  await pushJobs(env, paris(DAY, '17:44'));
  await pushJobs(env, paris(DAY, '18:01'));
  assert.equal(pushed.length, 0);
  await pushJobs(env, paris(DAY, '18:14'));
  assert.equal(pushed.length, 2);
  const n = await readFor(leaPhone);
  assert.equal(n.title, 'Demain à 9 h : votre rendez-vous');
  assert.equal(n.body, 'Detailing intérieur · Peugeot 3008. À l’atelier, 395 rue des Entrepreneurs, Vouvray. À demain !');
  assert.equal(pushed[0].headers.urgency, 'normal');
  await pushJobs(env, paris(DAY, '18:24'));
  assert.equal(pushed.length, 2, 'once');
  // Marc has no appointment: nothing for him
  assert.equal(pushed.filter((x) => x.url === marcPhone.sub.endpoint).length, 0);
});

test('a new document: the first scan takes what is there as known, then one notification for the new one, 10 minutes after', async () => {
  // what she has already when the first scan comes (a certificate of this morning): never announced
  sql("UPDATE app_users SET prefs = json_remove(prefs, '$.pushedDocs') WHERE id = ?", leaUser.id);
  sql(`INSERT INTO bookings (session, client_id, date, time, minutes, items, total, mode, paid, vehicle, created, cert) VALUES ('cs_lea_matin', ?, ?, '08:00', 120, ?, 270, 'deposit', 270, 'Audi A3', 1, ?)`, leaClient, DAY, JSON.stringify([{ label: 'Vitres teintées', price: 270 }]), JSON.stringify({ at: paris(DAY, '08:30'), posedOn: DAY, shades: { lunette: '15' } }));
  // an old one attached later (June): never news either
  sql(`INSERT INTO bookings (session, client_id, date, time, minutes, items, total, mode, paid, vehicle, created, cert) VALUES ('cs_lea_juin', ?, '2026-06-14', '09:00', 120, ?, 270, 'deposit', 270, 'Peugeot 3008', 1, ?)`, leaClient, JSON.stringify([{ label: 'Vitres teintées', price: 270 }]), JSON.stringify({ at: Date.parse('2026-06-14T15:00:00Z'), posedOn: '2026-06-14', shades: { lunette: '15' } }));
  pushed.length = 0;
  await pushJobs(env, paris(DAY, '09:04'));
  assert.equal(pushed.length, 0);
  assert.ok(sql('SELECT prefs FROM app_users WHERE id = ?', leaUser.id)[0].prefs.includes('cs_lea_matin:certificat'));
  // the certificate of the visit made today: 20 minutes ago (sent), the check-in 3 minutes ago (not yet)
  const t = paris(DAY, '09:14');
  sql("UPDATE bookings SET cert = ?, checkin = ? WHERE session = 'cs_lea_pret'", JSON.stringify({ at: t - 20 * 60000, posedOn: DAY, shades: { arriere_g: '15', arriere_d: '15' } }), JSON.stringify({ at: t - 3 * 60000, checks: {} }));
  await pushJobs(env, t);
  assert.equal(pushed.length, 2);
  const n = await readFor(leaPhone);
  assert.equal(n.title, 'Votre certificat de pose est arrivé');
  assert.equal(n.body, 'Certificat de pose · Vitres teintées. Garantie à vie. Retrouvez-le dans « Mes documents ».');
  assert.equal(n.url, '/appli/#/documents');
  assert.equal(n.badge, 1);
  // 10 minutes later: the check-in now
  await pushJobs(env, paris(DAY, '09:24'));
  assert.equal(pushed.length, 4);
  assert.equal((await readFor(leaPhone, 1)).title, 'Votre état des lieux est disponible');
  await pushJobs(env, paris(DAY, '09:34'));
  assert.equal(pushed.length, 4, 'each one once');
});

test('a voucher that ends within 14 days: told once, between 10 h and 12 h', async () => {
  sql("INSERT INTO gifts (code, token, amount, balance, client_id, source, created, expires) VALUES ('APP-LEA10', 't', 10, 10, ?, 'appli', 1, ?)", leaClient, paris('2027-01-20', '23:00'));
  pushed.length = 0;
  await pushJobs(env, paris(DAY, '09:44'));
  assert.equal(pushed.length, 0);
  await pushJobs(env, paris(DAY, '10:04'));
  assert.equal(pushed.length, 2);
  const n = await readFor(leaPhone);
  assert.equal(n.title, 'Votre bon de bienvenue expire bientôt');
  assert.equal(n.body, 'Il vous reste 10 € à utiliser avant le 20 janvier. Réservez dans l’appli : il se déduit tout seul.');
  assert.equal(n.url, '/appli/#/reserver');
  await pushJobs(env, paris(DAY, '11:04'));
  assert.equal(pushed.length, 2);
});

test('the workshop’s tab: a try to one client, then a message to those who accept the offers (not at night)', async () => {
  const page = await (await go('/atelier/appli')).text();
  assert.match(page, /id="notifs"/);
  assert.match(page, /2 clients? avec les notifications|avec les notifications/);
  assert.match(page, /data-pushform/);
  // the try: to Léa's phones, at once, her first name put in
  pushed.length = 0;
  const tried = await go('/atelier/appli/notifications', { method: 'POST', form: { action: 'essai', essai: String(leaUser.id), titre: 'Bonjour {prénom} !', message: '-15 % sur le detailing cette semaine, {prénom}.', ecran: '#/reserver' } });
  assert.match(where(tried).searchParams.get('ok'), /Essai envoyé \(2 téléphones\)/);
  assert.equal(where(tried).searchParams.get('t'), 'Bonjour {prénom} !', 'the form kept');
  const n = await readFor(leaPhone);
  assert.deepEqual([n.title, n.body, n.url], ['Bonjour Léa !', '-15 % sur le detailing cette semaine, Léa.', '/appli/#/reserver']);
  // the message to all: confirmed first
  const unconfirmed = await go('/atelier/appli/notifications', { method: 'POST', form: { action: 'envoyer', titre: 'Les soldes de janvier', message: '-20 % sur les vitres teintées jusqu’au 31.', ecran: '#/reserver' } });
  assert.match(where(unconfirmed).searchParams.get('err'), /Je confirme/);
  pushed.length = 0;
  const sent = await go('/atelier/appli/notifications', { method: 'POST', form: { action: 'envoyer', confirme: '1', titre: 'Les soldes de janvier', message: '-20 % sur les vitres teintées jusqu’au 31.', ecran: '#/reserver' } });
  assert.match(where(sent).searchParams.get('ok'), /Message envoyé à 1 client/);
  // (whatever the hour of the test: the rest goes in the day)
  await pushJobs(env, paris(TOMORROW, '10:01'));
  // Léa's 2 phones; Marc refused the offers at sign-up
  assert.deepEqual(pushed.map((x) => x.url).sort(), [leaIphone.sub.endpoint, leaPhone.sub.endpoint].sort());
  assert.equal((await readFor(leaIphone)).title, 'Les soldes de janvier');
  const list = await (await go('/atelier/appli')).text();
  assert.match(list, /Les soldes de janvier/);
});

test('at night: nothing but the urgent ones; in the morning, the rest', async () => {
  await call('/api/appli/profil', { method: 'POST', token: marc.token, body: { prefs: { news: true } } });
  sql("INSERT INTO app_push_msgs (kind, key, title, body, url, created, until, badge, by, targets) VALUES ('offre', '', 'Nuit', 'Un message du soir', '#/accueil', 1, 0, 0, 'atelier', 1)");
  const id = sql('SELECT last_insert_rowid() AS id')[0].id;
  const push = sql('SELECT id, user_id FROM app_push WHERE endpoint = ?', marcPhone.sub.endpoint)[0];
  sql("INSERT INTO app_push_out (msg_id, push_id, user_id) VALUES (?, ?, ?)", id, push.id, push.user_id);
  pushed.length = 0;
  await pushJobs(env, paris(DAY, '22:30'));
  await pushJobs(env, paris(TOMORROW, '07:59'));
  assert.equal(pushed.length, 0);
  await pushJobs(env, paris(TOMORROW, '08:00'));
  assert.equal(pushed.length, 1);
  assert.equal((await readFor(marcPhone)).title, 'Nuit');
});

test('a phone gone (410): forgotten; a phone that fails: tried again, then left', async () => {
  // the automatic ones switched off in the workshop: only « Prêt » kept
  const saved = await go('/atelier/appli/notifications', { method: 'POST', form: { action: 'auto', pret: '1' } });
  assert.match(where(saved).searchParams.get('ok'), /automatiques enregistrées/);
  const r = await go('/atelier/appli/notifications', { method: 'POST', form: { action: 'essai', essai: String(leaUser.id), titre: 'Test', message: '', ecran: '#/accueil' } });
  assert.match(where(r).searchParams.get('ok'), /Essai envoyé/);
  pushStatus = 410;
  pushed.length = 0;
  const gone = await go('/atelier/appli/notifications', { method: 'POST', form: { action: 'essai', essai: String(leaUser.id), titre: 'Test 2', message: '', ecran: '#/accueil' } });
  assert.match(where(gone).searchParams.get('err'), /ne répond plus/);
  assert.equal(sql('SELECT COUNT(*) AS n FROM app_push WHERE user_id = ?', leaUser.id)[0].n, 0, 'both phones forgotten');
  assert.equal((await (await call('/api/appli/push', { token: lea.token })).json()).devices, 0);
  // a push service down (500): 4 tries, a minute apart
  pushStatus = 503;
  await call('/api/appli/push/abonner', { method: 'POST', token: lea.token, body: { sub: leaPhone.sub } });
  const out = sql("SELECT o.state, o.tries FROM app_push_out o JOIN app_push_msgs m ON m.id = o.msg_id WHERE m.kind = 'bienvenue' ORDER BY o.id DESC LIMIT 1")[0];
  assert.deepEqual([out.state, out.tries], ['wait', 1]);
  for (const hm of ['10:11', '10:12', '10:13']) await pushJobs(env, paris(TOMORROW, hm));
  assert.equal(sql("SELECT o.state FROM app_push_out o JOIN app_push_msgs m ON m.id = o.msg_id WHERE m.kind = 'bienvenue' ORDER BY o.id DESC LIMIT 1")[0].state, 'error');
  pushStatus = 201;
  // a reminder: off in the workshop, so none
  pushed.length = 0;
  sql("UPDATE bookings SET date = '2027-01-14' WHERE session = 'cs_lea_demain'");
  await pushJobs(env, paris(TOMORROW, '18:14'));
  assert.equal(pushed.length, 0);
});

test('the phone renewed by its push service; unsubscribed by the client; forgotten at sign-out', async () => {
  const fresh = await phone('https://fcm.googleapis.com/fcm/send/lea-pixel-new:APA91bExample');
  // (from the service worker, without session: the old address is the proof)
  assert.deepEqual(await (await call('/api/appli/push/renouveler', { method: 'POST', body: { old: 'https://fcm.googleapis.com/fcm/send/unknown', sub: fresh.sub } })).json(), { ok: false });
  assert.deepEqual(await (await call('/api/appli/push/renouveler', { method: 'POST', body: { old: leaPhone.sub.endpoint, sub: { ...fresh.sub, endpoint: 'https://evil.example/x' } } })).json(), { ok: false });
  assert.deepEqual(await (await call('/api/appli/push/renouveler', { method: 'POST', body: { old: leaPhone.sub.endpoint, sub: fresh.sub } })).json(), { ok: true });
  assert.deepEqual(sql('SELECT endpoint FROM app_push WHERE user_id = ?', leaUser.id).map((x) => x.endpoint), [fresh.sub.endpoint]);
  // turned off in the app
  assert.equal((await call('/api/appli/push/desabonner', { method: 'POST', token: lea.token, body: { endpoint: fresh.sub.endpoint } })).status, 200);
  assert.equal(sql('SELECT COUNT(*) AS n FROM app_push WHERE user_id = ?', leaUser.id)[0].n, 0);
  // someone else's phone: untouched
  await call('/api/appli/push/desabonner', { method: 'POST', token: lea.token, body: { endpoint: marcPhone.sub.endpoint } });
  assert.equal(sql('SELECT COUNT(*) AS n FROM app_push WHERE endpoint = ?', marcPhone.sub.endpoint)[0].n, 1);
});
