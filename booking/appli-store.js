/**
 * The clients' app (www.solarcar37.fr/appli/, docs/APPLI.md), the database's side: the accounts,
 * the codes of sign-in, the sessions of each phone, the welcome voucher. Run inside the workshop's
 * database (booking/store.js, class Atelier): `appSchema` at start, `appRoute` for the « app/… »
 * requests of the server (booking/appli.js).
 *
 * An account belongs to ONE client file: the one of its e-mail, else the one of its phone number
 * with the same first and last name (never a second file for the same person, asked by the
 * workshop on 16 December 2026); a new file only for a new client.
 */

import { premier } from './cheque.js';
const DAY = 86400000;
const clip = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const digits = (p) => String(p || '').replace(/\D/g, '').replace(/^(33|0033)/, '').replace(/^0/, '');
const fold = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z]/g, '');
const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const parse = (s, fallback) => {
  try {
    const v = JSON.parse(s);
    return v ?? fallback;
  } catch {
    return fallback;
  }
};

/** the amount of the welcome voucher, given once per client when the app is installed */
export const APP_GIFT = 10;
/** the vehicle types of the app (the window tint's categories, content/pricing.js tintVehicles) */
const TYPES = ['petite-citadine', 'citadine', 'berline', 'cabriolet', 'coupe', 'break', 'monospace', 'suv', 'tesla', 'utilitaire'];
const COLOR = /^#[0-9a-f]{6}$/i;

/** one car of the garage, cleaned: { id, label, plate, type, color, tint } */
export function carOf(c = {}, i = 0) {
  const label = clip(c.label, 60);
  if (!label) return null;
  return {
    id: /^[a-z0-9]{4,12}$/.test(String(c.id || '')) ? String(c.id) : `v${Date.now().toString(36).slice(-5)}${i}`,
    label,
    plate: clip(c.plate, 12).toUpperCase(),
    type: TYPES.includes(c.type) ? c.type : '',
    color: COLOR.test(String(c.color || '')) ? String(c.color).toLowerCase() : '#1b1d22',
    // the window tint already on the car, for its 3D view (0: none; 5 to 70 %)
    tint: [0, 5, 20, 35, 50, 70].includes(Number(c.tint)) ? Number(c.tint) : 0,
  };
}

export function appSchema(x) {
  x(`CREATE TABLE IF NOT EXISTS app_users (id INTEGER PRIMARY KEY AUTOINCREMENT, client_id INTEGER NOT NULL DEFAULT 0, email TEXT NOT NULL, created INTEGER NOT NULL, last_seen INTEGER NOT NULL DEFAULT 0, installed INTEGER NOT NULL DEFAULT 0, platform TEXT NOT NULL DEFAULT '', cars TEXT NOT NULL DEFAULT '[]', prefs TEXT NOT NULL DEFAULT '{}', gift TEXT NOT NULL DEFAULT '', known INTEGER NOT NULL DEFAULT 0, opens INTEGER NOT NULL DEFAULT 0, live INTEGER NOT NULL DEFAULT 1)`);
  x('CREATE UNIQUE INDEX IF NOT EXISTS app_users_email ON app_users (email)');
  x('CREATE INDEX IF NOT EXISTS app_users_client ON app_users (client_id)');
  x(`CREATE TABLE IF NOT EXISTS app_sessions (hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL, created INTEGER NOT NULL, last_seen INTEGER NOT NULL, device TEXT NOT NULL DEFAULT '', standalone INTEGER NOT NULL DEFAULT 0)`);
  x('CREATE INDEX IF NOT EXISTS app_sessions_user ON app_sessions (user_id)');
  x(`CREATE TABLE IF NOT EXISTS app_codes (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL, hash TEXT NOT NULL, data TEXT NOT NULL DEFAULT '{}', created INTEGER NOT NULL, expires INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, used INTEGER NOT NULL DEFAULT 0)`);
  x('CREATE INDEX IF NOT EXISTS app_codes_email ON app_codes (email)');
  // the notifications (étape 3, 16 December 2026): each phone that accepted them, each message
  // (an automatic one has a key, never sent twice), each sending to one phone
  x(`CREATE TABLE IF NOT EXISTS app_push (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, endpoint TEXT NOT NULL UNIQUE, p256dh TEXT NOT NULL, auth TEXT NOT NULL, device TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL, last_ok INTEGER NOT NULL DEFAULT 0, fails INTEGER NOT NULL DEFAULT 0)`);
  x('CREATE INDEX IF NOT EXISTS app_push_user ON app_push (user_id)');
  x(`CREATE TABLE IF NOT EXISTS app_push_msgs (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, key TEXT NOT NULL DEFAULT '', title TEXT NOT NULL, body TEXT NOT NULL DEFAULT '', url TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL, until INTEGER NOT NULL DEFAULT 0, badge INTEGER NOT NULL DEFAULT 0, by TEXT NOT NULL DEFAULT '', targets INTEGER NOT NULL DEFAULT 0, sent INTEGER NOT NULL DEFAULT 0, failed INTEGER NOT NULL DEFAULT 0, opened INTEGER NOT NULL DEFAULT 0)`);
  x("CREATE UNIQUE INDEX IF NOT EXISTS app_push_msgs_key ON app_push_msgs (key) WHERE key <> ''");
  x(`CREATE TABLE IF NOT EXISTS app_push_out (id INTEGER PRIMARY KEY AUTOINCREMENT, msg_id INTEGER NOT NULL, push_id INTEGER NOT NULL, user_id INTEGER NOT NULL, state TEXT NOT NULL DEFAULT 'wait', tries INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL DEFAULT 0, opened INTEGER NOT NULL DEFAULT 0)`);
  x('CREATE INDEX IF NOT EXISTS app_push_out_state ON app_push_out (state, id)');
  x('CREATE INDEX IF NOT EXISTS app_push_out_msg ON app_push_out (msg_id)');
}

/** the kinds of notifications, and the client's choice that lets each one through (prefs of the
 *  account: rdv, docs, news; « essai » and « bienvenue » always) */
export const PUSH_KINDS = {
  veille: { pref: 'rdv', label: 'Rappel la veille', urgent: false },
  pret: { pref: 'rdv', label: 'Véhicule prêt', urgent: true },
  bon: { pref: 'rdv', label: 'Bon d’achat qui expire', urgent: false },
  docs: { pref: 'docs', label: 'Nouveau document', urgent: false },
  offre: { pref: 'news', label: 'Message de l’atelier', urgent: false },
  essai: { pref: '', label: 'Essai', urgent: true },
  bienvenue: { pref: '', label: 'Bienvenue', urgent: true },
};
const pushAllowed = (prefs, kind) => {
  const k = PUSH_KINDS[kind];
  if (!k) return false;
  return !k.pref || parse(prefs, {})[k.pref] !== false;
};
// the phones' push services only (Google for Android and Chrome, Apple, Mozilla, Microsoft): an
// account made by anyone never makes the server call another address
const ENDPOINT = /^https:\/\/(?:fcm\.googleapis\.com|android\.googleapis\.com|(?:[a-z0-9-]+\.)*push\.apple\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.notify\.windows\.com)\/[^\s]{4,1000}$/;
const P256 = /^[A-Za-z0-9_-]{80,100}$/;
const AUTH = /^[A-Za-z0-9_-]{16,32}$/;
const hourFr = (t) => String(t || '').replace(/^0/, '').replace(':00', ' h').replace(':', ' h ');
const dayFr = (ms) => premier(new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', timeZone: 'Europe/Paris' }).format(new Date(ms)));
const euroFr = (n) => `${String(round2(n)).replace('.', ',')} €`;

/** the documents of a client file, as stored (« Mes documents », and the notifications of new ones) */
function docsRows(s, id) {
  const bookings = s.all(
    `SELECT session, date, time, items, vehicle, cert, cert_feux, cert_phares, checkin, invoice, live FROM bookings
     WHERE client_id = ? AND (live = 1 OR invoice <> '') AND (cert <> '' OR cert_feux <> '' OR cert_phares <> '' OR checkin <> '' OR invoice <> '' OR session IN (SELECT session FROM rdv_files))
     ORDER BY date DESC, time DESC LIMIT 60`,
    id
  );
  const photos = s.all(`SELECT f.id, f.session, f.kind FROM rdv_files f JOIN bookings b ON b.session = f.session WHERE b.client_id = ? AND b.live = 1 AND f.kind IN ('avant', 'apres') ORDER BY f.at, f.id LIMIT 200`, id);
  const papers = s.all('SELECT id, vehicle, plate, cert, cert_feux, cert_phares, created FROM papers WHERE client_id = ? ORDER BY created DESC LIMIT 40', id);
  const invoices = s.all("SELECT id, data, abby, created FROM invoices WHERE client_id = ? AND abby <> '' ORDER BY created DESC LIMIT 60", id);
  return { bookings, photos, papers, invoices };
}

/**
 * A message put in the queue (sent by booking/appli-push.js): to the phones of the accounts chosen
 * (users, a client file, every account that accepts the offers, or some phones), each one only if
 * the client's choices let that kind through. An automatic message has a key: never twice.
 */
function pushEnqueue(s, b, now) {
  const kind = String(b.kind || '');
  if (!PUSH_KINDS[kind]) return { ok: false, error: 'Sorte de notification inconnue.' };
  const key = clip(b.key, 160);
  if (key && s.one('SELECT id FROM app_push_msgs WHERE key = ?', key)) return { ok: true, dup: true, targets: 0 };
  const title = clip(b.title, 80);
  if (!title) return { ok: false, error: 'Le titre de la notification.' };
  let devices;
  if (Array.isArray(b.pushIds)) devices = s.all(`SELECT p.id, p.user_id, a.prefs FROM app_push p JOIN app_users a ON a.id = p.user_id WHERE a.live = 1 AND p.id IN (${b.pushIds.map(() => '?').join(',') || 'NULL'})`, ...b.pushIds.map(Number));
  else if (b.audience === 'tous') devices = s.all('SELECT p.id, p.user_id, a.prefs FROM app_push p JOIN app_users a ON a.id = p.user_id WHERE a.live = 1');
  else if (b.clientId) devices = s.all('SELECT p.id, p.user_id, a.prefs FROM app_push p JOIN app_users a ON a.id = p.user_id WHERE a.live = 1 AND a.client_id = ?', Number(b.clientId) || 0);
  else {
    const users = (Array.isArray(b.users) ? b.users : []).map(Number).filter(Boolean);
    devices = users.length ? s.all(`SELECT p.id, p.user_id, a.prefs FROM app_push p JOIN app_users a ON a.id = p.user_id WHERE a.live = 1 AND a.id IN (${users.map(() => '?').join(',')})`, ...users) : [];
  }
  devices = devices.filter((d) => pushAllowed(d.prefs, kind));
  if (!devices.length) return { ok: true, targets: 0 };
  s.run('INSERT INTO app_push_msgs (kind, key, title, body, url, created, until, badge, by, targets) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', kind, key, title, clip(b.body, 240), clip(b.url, 200), now, Number(b.until) || 0, Number(b.badge) || 0, clip(b.by, 60), devices.length);
  const id = s.one('SELECT last_insert_rowid() AS id').id;
  for (const d of devices) s.run('INSERT INTO app_push_out (msg_id, push_id, user_id) VALUES (?, ?, ?)', id, d.id, d.user_id);
  return { ok: true, id, targets: devices.length, users: new Set(devices.map((d) => d.user_id)).size };
}
const pushGone = (s, pushId) => {
  s.run("UPDATE app_push_out SET state = 'gone' WHERE push_id = ? AND state IN ('wait', 'sending')", pushId);
  s.run('DELETE FROM app_push WHERE id = ?', pushId);
};

/** the client file of a new account: its e-mail's, else its phone's with the same name, else a new one */
function clientFor(s, d, now) {
  const email = clip(d.email, 120).toLowerCase();
  let row = s.one('SELECT * FROM clients WHERE lower(email) = ? ORDER BY id LIMIT 1', email);
  let how = row ? 'email' : '';
  if (!row && digits(d.phone).length === 9) {
    // the same phone and the same first and last names, and no account of the app on that file yet
    // (a phone number alone is never enough to open someone's file)
    row =
      s
        .all("SELECT * FROM clients WHERE phone <> ''")
        .find((r) => digits(r.phone) === digits(d.phone) && fold(r.first) === fold(d.first) && fold(r.last) === fold(d.last) && !s.one('SELECT id FROM app_users WHERE client_id = ?', r.id)) || null;
    if (row) how = 'telephone';
  }
  if (row) {
    // what the file was missing is filled; nothing it holds is replaced
    s.run(
      'UPDATE clients SET first = ?, last = ?, email = ?, phone = ?, last_seen = ? WHERE id = ?',
      row.first || clip(d.first, 60),
      row.last || clip(d.last, 60),
      row.email || email,
      row.phone || clip(d.phone, 30),
      Math.max(now, row.last_seen || 0),
      row.id
    );
    return { id: row.id, how, since: row.created };
  }
  s.run(
    "INSERT INTO clients (first, last, email, phone, vehicles, plate, source, notes, origin, created, last_seen) VALUES (?, ?, ?, ?, '', '', 'Appli SOLAR CAR', '', 'appli', ?, ?)",
    clip(d.first, 60),
    clip(d.last, 60),
    email,
    clip(d.phone, 30),
    now,
    now
  );
  return { id: s.one('SELECT last_insert_rowid() AS id').id, how: '', since: now };
}

/** the cars of the garage written on the client file too (« Peugeot 3008 — AB-123-CD »), never removed there */
function syncVehicles(s, clientId, cars) {
  const c = s.one('SELECT vehicles, plate FROM clients WHERE id = ?', clientId);
  if (!c) return;
  const list = String(c.vehicles || '').split(' · ').map((v) => v.trim()).filter(Boolean);
  const plates = new Set(list.map((v) => String(v.split(' — ')[1] || '').replace(/[^A-Z0-9]/gi, '').toUpperCase()).filter(Boolean));
  for (const car of cars) {
    const text = car.plate ? `${car.label} — ${car.plate}` : car.label;
    const p = car.plate.replace(/[^A-Z0-9]/gi, '');
    if (list.some((v) => v.toLowerCase() === text.toLowerCase()) || (p && plates.has(p))) continue;
    if (!car.plate && list.some((v) => v.split(' — ')[0].toLowerCase() === car.label.toLowerCase())) continue;
    list.push(text);
  }
  s.run('UPDATE clients SET vehicles = ?, plate = CASE WHEN plate = \'\' THEN ? ELSE plate END WHERE id = ?', list.join(' · ').slice(0, 600), cars.find((x) => x.plate)?.plate || '', clientId);
}

/** the cars of a file not yet in the garage (its first opening): « Peugeot 3008 — AB-123-CD » */
function carsOfFile(s, clientId) {
  const c = s.one('SELECT vehicles, plate FROM clients WHERE id = ?', clientId);
  const list = String(c?.vehicles || '').split(' · ').map((v) => v.trim()).filter(Boolean);
  return list.slice(0, 4).map((v, i) => carOf({ label: v.split(' — ')[0], plate: v.split(' — ')[1] || (i === 0 ? c.plate : '') }, i)).filter(Boolean);
}

/** what the app shows of its client: profile, garage, voucher, cards, appointments, Premium */
function me(s, u, now, today) {
  const c = s.one('SELECT * FROM clients WHERE id = ?', u.client_id) || {};
  const gift = u.gift ? s.one('SELECT * FROM gifts WHERE code = ?', u.gift) : null;
  // the other cards and vouchers of the client still to spend (J+7, campaign, offered, bought)
  const cards = s
    .all('SELECT code, amount, balance, expires, source, note FROM gifts WHERE client_id = ? AND live = 1 AND balance > 0.009 AND expires > ? ORDER BY expires', u.client_id, now)
    .filter((g) => g.code !== u.gift)
    .map((g) => ({ code: g.code, balance: round2(g.balance), amount: round2(g.amount), expires: g.expires, label: g.source === 'campagne' ? g.note || 'Offre' : g.source === 'suivi' ? 'Bon d’achat' : g.source === 'niveau' ? 'Cadeau Premium' : 'Carte cadeau' }));
  const rows = s.all('SELECT * FROM bookings WHERE client_id = ? AND live = 1 ORDER BY date DESC, time DESC LIMIT 40', u.client_id);
  const rdv = rows.map((b) => {
    const items = parse(b.items, []).map((i) => String(i.label || '')).filter(Boolean);
    return { date: b.date, time: b.time, items, vehicle: b.vehicle, total: round2(b.total), paid: round2(b.paid), left: Math.max(0, round2(b.total - b.paid)), upcoming: b.date >= today };
  });
  const m = s.one('SELECT * FROM members WHERE live = 1 AND ((client_id > 0 AND client_id = ?) OR lower(email) = ?) ORDER BY expires DESC LIMIT 1', u.client_id, String(c.email || u.email).toLowerCase());
  return {
    first: c.first || '',
    last: c.last || '',
    email: u.email,
    phone: c.phone || '',
    cars: parse(u.cars, []),
    prefs: (({ pushedDocs, ...p }) => p)(parse(u.prefs, {})),
    installed: !!u.installed,
    known: !!u.known,
    since: u.created,
    gift: gift ? { code: gift.code, amount: round2(gift.amount), balance: round2(gift.balance), expires: gift.expires, used: gift.balance < gift.amount - 0.009, open: gift.balance > 0.009 && gift.expires > now } : null,
    giftAmount: APP_GIFT,
    cards,
    rdv: { upcoming: rdv.filter((r) => r.upcoming).reverse(), past: rdv.filter((r) => !r.upcoming).slice(0, 20) },
    member: m ? { number: m.number, active: m.expires >= now, expires: m.expires, token: m.token, visits: s.one('SELECT COUNT(*) AS n FROM bookings WHERE member = ? AND counted > 0', m.number).n } : null,
  };
}

/** the account of a session (its last visit noted at most once an hour) */
function userOf(s, hash, now) {
  const sess = hash ? s.one('SELECT * FROM app_sessions WHERE hash = ?', String(hash)) : null;
  if (!sess) return null;
  const u = s.one('SELECT * FROM app_users WHERE id = ? AND live = 1', sess.user_id);
  if (!u) return null;
  if (now - sess.last_seen > 3600000) {
    s.run('UPDATE app_sessions SET last_seen = ? WHERE hash = ?', now, sess.hash);
    s.run('UPDATE app_users SET last_seen = ?, opens = opens + 1 WHERE id = ?', now, u.id);
  }
  return { ...u, session: sess };
}

/** the « app/… » requests (booking/appli.js); `s` is the database (booking/store.js) */
export function appRoute(s, path, b, now) {
  const signedOut = { ok: false, error: 'Session expirée : reconnectez-vous.', signedOut: true };
  switch (path) {
    // a sign-in code asked (its HMAC only is kept), with the details typed for a new account
    case 'app/code-new': {
      const email = clip(b.email, 120).toLowerCase();
      if (s.one('SELECT COUNT(*) AS n FROM app_codes WHERE email = ? AND created > ?', email, now - 3600000).n >= 6) return { ok: false, error: 'Trop de codes demandés : réessayez dans une heure.' };
      const last = s.one('SELECT created FROM app_codes WHERE email = ? ORDER BY created DESC LIMIT 1', email);
      if (last && now - last.created < 45000) return { ok: true, wait: true };
      // only the last code sent is valid
      s.run('UPDATE app_codes SET used = 1 WHERE email = ? AND used = 0', email);
      const d = b.data || {};
      const data = { first: clip(d.first, 60), last: clip(d.last, 60), phone: clip(d.phone, 30), cars: (Array.isArray(d.cars) ? d.cars : []).slice(0, 4).map(carOf).filter(Boolean), news: d.news !== false };
      s.run('INSERT INTO app_codes (email, hash, data, created, expires) VALUES (?, ?, ?, ?, ?)', email, String(b.hash), JSON.stringify(data), now, now + 15 * 60000);
      s.run('DELETE FROM app_codes WHERE created < ?', now - 7 * DAY);
      const u = s.one('SELECT id FROM app_users WHERE email = ? AND live = 1', email);
      return { ok: true, first: data.first || (u ? s.one('SELECT c.first FROM app_users a JOIN clients c ON c.id = a.client_id WHERE a.id = ?', u.id)?.first || '' : '') };
    }
    // the code typed: the account (made the first time, on the client's own file) and a session
    case 'app/code-check': {
      const email = clip(b.email, 120).toLowerCase();
      const r = s.one('SELECT * FROM app_codes WHERE email = ? AND used = 0 AND expires > ? ORDER BY created DESC LIMIT 1', email, now);
      if (!r) return { ok: false, error: 'Code expiré : demandez-en un nouveau.' };
      if (r.attempts >= 5) return { ok: false, error: 'Trop d’essais : demandez un nouveau code.' };
      if (r.hash !== String(b.hash)) {
        s.run('UPDATE app_codes SET attempts = attempts + 1 WHERE id = ?', r.id);
        return { ok: false, error: 'Code incorrect : vérifiez les 6 chiffres reçus par e-mail.' };
      }
      s.run('UPDATE app_codes SET used = 1 WHERE email = ?', email);
      const d = parse(r.data, {});
      let u = s.one('SELECT * FROM app_users WHERE email = ?', email);
      let created = false;
      let how = '';
      if (!u) {
        if (!d.first || !d.last) return { ok: false, error: 'Aucun compte avec cette adresse : créez le vôtre en quelques secondes.', noAccount: true };
        const c = clientFor(s, { ...d, email }, now);
        how = c.how;
        // a client already known to the workshop (a file older than today, or with appointments)
        const known = c.how ? 1 : 0;
        const cars = d.cars?.length ? d.cars : carsOfFile(s, c.id);
        s.run('INSERT INTO app_users (client_id, email, created, last_seen, cars, prefs, known) VALUES (?, ?, ?, ?, ?, ?, ?)', c.id, email, now, now, JSON.stringify(cars), JSON.stringify({ news: d.news !== false, rdv: true }), known);
        u = s.one('SELECT * FROM app_users WHERE email = ?', email);
        if (d.cars?.length) syncVehicles(s, c.id, d.cars);
        created = true;
      } else if (!u.live) s.run('UPDATE app_users SET live = 1 WHERE id = ?', u.id);
      s.run('INSERT INTO app_sessions (hash, user_id, created, last_seen, device, standalone) VALUES (?, ?, ?, ?, ?, ?)', String(b.session), u.id, now, now, clip(b.device, 40), b.standalone ? 1 : 0);
      s.run('UPDATE app_users SET last_seen = ? WHERE id = ?', now, u.id);
      // 8 phones at most per account: the oldest sessions go
      s.run('DELETE FROM app_sessions WHERE user_id = ? AND hash NOT IN (SELECT hash FROM app_sessions WHERE user_id = ? ORDER BY last_seen DESC LIMIT 8)', u.id, u.id);
      return { ok: true, created, how, me: me(s, s.one('SELECT * FROM app_users WHERE id = ?', u.id), now, b.today) };
    }
    case 'app/me': {
      const u = userOf(s, b.session, now);
      return u ? { ok: true, me: me(s, u, now, b.today) } : signedOut;
    }
    // the profile and the garage changed in the app
    case 'app/profile': {
      const u = userOf(s, b.session, now);
      if (!u) return signedOut;
      const p = b.profile || {};
      if (p.first !== undefined || p.last !== undefined || p.phone !== undefined) {
        const first = clip(p.first, 60);
        const last = clip(p.last, 60);
        const phone = clip(p.phone, 30);
        if (!first || !last) return { ok: false, error: 'Prénom et nom à indiquer.' };
        if (phone && digits(phone).length < 9) return { ok: false, error: 'Numéro de téléphone à vérifier.' };
        s.run("UPDATE clients SET first = ?, last = ?, phone = CASE WHEN ? = '' THEN phone ELSE ? END WHERE id = ?", first, last, phone, phone, u.client_id);
      }
      if (Array.isArray(p.cars)) {
        const cars = p.cars.slice(0, 6).map(carOf).filter(Boolean);
        s.run('UPDATE app_users SET cars = ? WHERE id = ?', JSON.stringify(cars), u.id);
        syncVehicles(s, u.client_id, cars);
      }
      if (p.prefs && typeof p.prefs === 'object') {
        // (each choice sent alone or with the others: the ones not sent are kept)
        const prefs = { ...parse(u.prefs, {}) };
        for (const k of ['news', 'rdv', 'docs']) if (p.prefs[k] !== undefined) prefs[k] = p.prefs[k] !== false;
        s.run('UPDATE app_users SET prefs = ? WHERE id = ?', JSON.stringify(prefs), u.id);
      }
      return { ok: true, me: me(s, s.one('SELECT * FROM app_users WHERE id = ?', u.id), now, b.today) };
    }
    // the app opened from the phone's home screen: installed, and the welcome voucher given (once per client)
    case 'app/installed': {
      const u = userOf(s, b.session, now);
      if (!u) return signedOut;
      s.run('UPDATE app_sessions SET standalone = 1 WHERE hash = ?', u.session.hash);
      if (!u.installed) s.run('UPDATE app_users SET installed = ?, platform = ? WHERE id = ?', now, clip(b.platform, 20), u.id);
      let fresh = false;
      if (!u.gift) {
        const c = s.one('SELECT first, last FROM clients WHERE id = ?', u.client_id) || {};
        // (one voucher per client file, whatever the number of accounts or of installs)
        const g = s.route('gift/create', { session: `appli-${u.client_id}`, amount: APP_GIFT, paid: 0, look: 'or', toName: [c.first, c.last].filter(Boolean).join(' '), delivery: 'moi', clientId: u.client_id, source: 'appli', note: 'Bienvenue dans l’appli SOLAR CAR', expires: Number(b.expires) || now + 183 * DAY, live: true }, now);
        if (g?.ok) {
          s.run('UPDATE app_users SET gift = ? WHERE id = ?', g.card?.code || g.row?.code, u.id);
          fresh = !g.again;
        }
      }
      return { ok: true, fresh, me: me(s, s.one('SELECT * FROM app_users WHERE id = ?', u.id), now, b.today) };
    }
    case 'app/logout':
      s.run('DELETE FROM app_sessions WHERE hash = ?', String(b.session || ''));
      return { ok: true };
    // the client of a session, for a booking made in the app (booking/worker.js checkout)
    case 'app/client': {
      const u = userOf(s, b.session, now);
      if (!u) return signedOut;
      const c = s.one('SELECT id, first, last, email, phone FROM clients WHERE id = ?', u.client_id);
      return c ? { ok: true, client: { id: c.id, first: c.first, last: c.last, email: c.email || u.email, phone: c.phone }, email: u.email } : signedOut;
    }
    // the workshop's tab « Appli clients »
    case 'app/list': {
      const users = s.all(
        `SELECT a.id, a.client_id, a.email, a.created, a.last_seen, a.installed, a.platform, a.gift, a.known, a.opens, a.cars, c.first, c.last, c.phone, g.amount AS gift_amount, g.balance AS gift_balance,
           (SELECT COUNT(*) FROM bookings b WHERE b.client_id = a.client_id AND b.created >= a.created AND b.live = 1) AS booked,
           (SELECT COUNT(*) FROM app_push p WHERE p.user_id = a.id) AS push, a.prefs
         FROM app_users a LEFT JOIN clients c ON c.id = a.client_id LEFT JOIN gifts g ON g.code = a.gift AND a.gift <> '' WHERE a.live = 1 ORDER BY a.created DESC LIMIT 500`
      ).map(({ prefs, ...r }) => ({ ...r, cars: parse(r.cars, []), offers: parse(prefs, {}).news !== false, giftUsed: r.gift_amount != null && r.gift_balance < r.gift_amount - 0.009 }));
      return {
        users,
        counts: {
          accounts: users.length,
          installed: users.filter((u) => u.installed).length,
          known: users.filter((u) => u.known).length,
          giftsUsed: users.filter((u) => u.giftUsed).length,
          week: users.filter((u) => u.created > now - 7 * DAY).length,
          active: users.filter((u) => u.last_seen > now - 30 * DAY).length,
          push: users.filter((u) => u.push > 0).length,
        },
      };
    }
    // « Mes documents » (16 December 2026): what the workshop made for the client, as stored (the
    // worker, booking/appli.js, keeps what may be shown and signs a link for each file): the
    // appointments with their certificates, check-in and invoice, the certificates made without an
    // appointment (papers), the invoices without an appointment, the photos before and after
    case 'app/docs': {
      const u = userOf(s, b.session, now);
      if (!u) return signedOut;
      return { ok: true, clientId: u.client_id, seen: Number(parse(u.prefs, {}).docsSeen) || 0, ...docsRows(s, u.client_id) };
    }
    // the documents looked at: the « Nouveau » marks go
    case 'app/docs-seen': {
      const u = userOf(s, b.session, now);
      if (!u) return signedOut;
      s.run('UPDATE app_users SET prefs = ? WHERE id = ?', JSON.stringify({ ...parse(u.prefs, {}), docsSeen: now }), u.id);
      return { ok: true };
    }
    // a file asked through a signed link: is it still this client's? (its appointment, its paper,
    // its invoice, its photo)
    case 'app/doc-owner': {
      const ref = String(b.ref || '');
      const client = Number(b.clientId) || 0;
      if (!client) return { ok: false };
      const paper = /^papier-(\d+)$/.exec(ref);
      const solo = /^facture-(\d+)$/.exec(ref);
      const row =
        b.kind === 'photo'
          ? s.one("SELECT b.client_id FROM rdv_files f JOIN bookings b ON b.session = f.session WHERE f.id = ? AND b.live = 1 AND f.kind IN ('avant', 'apres')", Number(ref) || 0)
          : paper
            ? s.one('SELECT client_id FROM papers WHERE id = ?', Number(paper[1]))
            : solo
              ? s.one('SELECT client_id FROM invoices WHERE id = ?', Number(solo[1]))
              : s.one('SELECT client_id FROM bookings WHERE session = ?', clip(ref, 120));
      return { ok: !!row && row.client_id === client };
    }
    // ------------------------------------------------ the notifications (étape 3)
    // a phone of the account accepted them (again: its keys refreshed; a phone passed to another
    // account follows it)
    case 'app/push-add': {
      const u = userOf(s, b.session, now);
      if (!u) return signedOut;
      const sub = b.sub || {};
      const endpoint = String(sub.endpoint || '');
      const p256dh = String(sub.keys?.p256dh || '');
      const auth = String(sub.keys?.auth || '');
      if (!ENDPOINT.test(endpoint) || !P256.test(p256dh) || !AUTH.test(auth)) return { ok: false, error: 'Abonnement illisible : réessayez.' };
      const known = s.one('SELECT id, user_id FROM app_push WHERE endpoint = ?', endpoint);
      if (known) s.run('UPDATE app_push SET user_id = ?, p256dh = ?, auth = ?, device = ?, fails = 0 WHERE id = ?', u.id, p256dh, auth, clip(b.device, 40), known.id);
      else s.run('INSERT INTO app_push (user_id, endpoint, p256dh, auth, device, created) VALUES (?, ?, ?, ?, ?, ?)', u.id, endpoint, p256dh, auth, clip(b.device, 40), now);
      // 6 phones at most per account: the oldest go
      for (const old of s.all('SELECT id FROM app_push WHERE user_id = ? ORDER BY created DESC LIMIT -1 OFFSET 6', u.id)) pushGone(s, old.id);
      const row = s.one('SELECT id FROM app_push WHERE endpoint = ?', endpoint);
      return { ok: true, pushId: row.id, fresh: !known || known.user_id !== u.id, devices: s.one('SELECT COUNT(*) AS n FROM app_push WHERE user_id = ?', u.id).n };
    }
    case 'app/push-remove': {
      const u = userOf(s, b.session, now);
      if (!u) return signedOut;
      const row = s.one('SELECT id FROM app_push WHERE endpoint = ? AND user_id = ?', String(b.endpoint || ''), u.id);
      if (row) pushGone(s, row.id);
      return { ok: true };
    }
    // the push service gave the phone a new address (its service worker tells it, without a session):
    // the old address is the proof
    case 'app/push-renew': {
      const row = s.one('SELECT * FROM app_push WHERE endpoint = ?', String(b.old || ''));
      const sub = b.sub || {};
      if (!row || !ENDPOINT.test(String(sub.endpoint || '')) || !P256.test(String(sub.keys?.p256dh || '')) || !AUTH.test(String(sub.keys?.auth || ''))) return { ok: false };
      if (s.one('SELECT id FROM app_push WHERE endpoint = ?', sub.endpoint)) pushGone(s, row.id);
      else s.run('UPDATE app_push SET endpoint = ?, p256dh = ?, auth = ?, fails = 0 WHERE id = ?', sub.endpoint, sub.keys.p256dh, sub.keys.auth, row.id);
      return { ok: true };
    }
    case 'app/push-state': {
      const u = userOf(s, b.session, now);
      if (!u) return signedOut;
      const { pushedDocs, ...prefs } = parse(u.prefs, {});
      return { ok: true, devices: s.one('SELECT COUNT(*) AS n FROM app_push WHERE user_id = ?', u.id).n, prefs };
    }
    case 'app/push-enqueue':
      return pushEnqueue(s, b, now);
    // the next sendings (booking/appli-push.js): taken for 3 minutes; at night, only the urgent ones
    case 'app/push-due': {
      s.run("UPDATE app_push_out SET state = 'wait' WHERE state = 'sending' AND at < ?", now - 180000);
      // a message whose time has passed (the reminder of an appointment already begun) is dropped
      s.run("UPDATE app_push_out SET state = 'late' WHERE state = 'wait' AND msg_id IN (SELECT id FROM app_push_msgs WHERE until > 0 AND until < ?)", now);
      const urgent = Object.keys(PUSH_KINDS).filter((k) => PUSH_KINDS[k].urgent);
      const rows = s.all(
        `SELECT o.id, o.msg_id, o.push_id, o.tries, m.kind, m.title, m.body, m.url, m.until, m.badge, p.endpoint, p.p256dh, p.auth, c.first
         FROM app_push_out o JOIN app_push_msgs m ON m.id = o.msg_id JOIN app_push p ON p.id = o.push_id LEFT JOIN app_users a ON a.id = o.user_id LEFT JOIN clients c ON c.id = a.client_id
         WHERE o.state = 'wait'${b.msg ? ' AND o.msg_id = ?' : ''}${b.quiet ? ` AND m.kind IN (${urgent.map(() => '?').join(',')})` : ''} ORDER BY o.id LIMIT ?`,
        ...(b.msg ? [Number(b.msg)] : []),
        ...(b.quiet ? urgent : []),
        Math.min(50, Math.max(1, Number(b.limit) || 8))
      );
      for (const r of rows) s.run("UPDATE app_push_out SET state = 'sending', at = ? WHERE id = ?", now, r.id);
      return { rows, left: s.one("SELECT COUNT(*) AS n FROM app_push_out WHERE state = 'wait'").n - rows.length };
    }
    // what the push services answered: sent, the phone gone (it no longer wants them), to try again
    case 'app/push-done': {
      for (const x of Array.isArray(b.results) ? b.results : []) {
        const o = s.one('SELECT * FROM app_push_out WHERE id = ?', Number(x.id) || 0);
        if (!o || o.state !== 'sending') continue;
        if (x.r === 'ok') {
          s.run("UPDATE app_push_out SET state = 'ok', at = ? WHERE id = ?", now, o.id);
          s.run('UPDATE app_push_msgs SET sent = sent + 1 WHERE id = ?', o.msg_id);
          s.run('UPDATE app_push SET last_ok = ?, fails = 0 WHERE id = ?', now, o.push_id);
        } else if (x.r === 'gone') {
          s.run('UPDATE app_push_msgs SET failed = failed + 1 WHERE id = ?', o.msg_id);
          pushGone(s, o.push_id);
        } else if (o.tries + 1 < 4) s.run("UPDATE app_push_out SET state = 'wait', tries = tries + 1, at = ? WHERE id = ?", now, o.id);
        else {
          s.run("UPDATE app_push_out SET state = 'error', at = ? WHERE id = ?", now, o.id);
          s.run('UPDATE app_push_msgs SET failed = failed + 1 WHERE id = ?', o.msg_id);
          s.run('UPDATE app_push SET fails = fails + 1 WHERE id = ?', o.push_id);
          // a phone that never answers any more (10 failures in a row): forgotten
          if ((s.one('SELECT fails FROM app_push WHERE id = ?', o.push_id)?.fails || 0) >= 10) pushGone(s, o.push_id);
        }
      }
      return { ok: true };
    }
    // a notification touched on the phone (counted once)
    case 'app/push-opened': {
      const o = s.one('SELECT id, msg_id, opened FROM app_push_out WHERE id = ?', Number(b.id) || 0);
      if (o && !o.opened) {
        s.run('UPDATE app_push_out SET opened = ? WHERE id = ?', now, o.id);
        s.run('UPDATE app_push_msgs SET opened = opened + 1 WHERE id = ?', o.msg_id);
      }
      return { ok: true };
    }
    // the evening before: a reminder for each appointment of tomorrow (the day and time it has now)
    case 'app/push-reminders': {
      const rows = s.all(
        `SELECT b.session, b.date, b.time, b.items, b.vehicle, a.id AS user_id FROM bookings b JOIN app_users a ON a.client_id = b.client_id AND a.live = 1
         WHERE b.date = ? AND b.live = 1 AND b.cancelled = 0 AND b.client_id > 0 AND EXISTS (SELECT 1 FROM app_push p WHERE p.user_id = a.id)`,
        clip(b.day, 10)
      );
      let n = 0;
      for (const r of rows) {
        const items = parse(r.items, []).map((i) => String(i?.label || '')).filter(Boolean);
        const what = [items.join(' + '), r.vehicle].filter(Boolean).join(' · ');
        const q = pushEnqueue(s, { kind: 'veille', key: `veille:${r.session}:${r.date}:${r.time}`, users: [r.user_id], title: `Demain ${r.time ? `à ${hourFr(r.time)}` : ''} : votre rendez-vous`.replace('  ', ' '), body: `${what ? `${what}. ` : ''}${clip(b.where, 120) ? `À l’atelier, ${clip(b.where, 120)}.` : ''} À demain !`.trim(), url: '#/accueil', until: Number(b.until) || 0 }, now);
        if (q.targets) n++;
      }
      return { ok: true, n };
    }
    // the vouchers and gift cards of the app's clients that end within 14 days (once each)
    case 'app/push-gifts': {
      const rows = s.all(
        `SELECT g.code, g.balance, g.expires, g.source, a.id AS user_id FROM gifts g JOIN app_users a ON a.client_id = g.client_id AND a.live = 1
         WHERE g.client_id > 0 AND g.live = 1 AND g.balance > 0.009 AND g.expires > ? AND g.expires < ? AND EXISTS (SELECT 1 FROM app_push p WHERE p.user_id = a.id)`,
        now,
        now + 14 * DAY
      );
      let n = 0;
      for (const g of rows) {
        const what = g.source === 'appli' ? 'bon de bienvenue' : g.source === 'suivi' || g.source === 'campagne' ? 'bon d’achat' : 'carte cadeau';
        const q = pushEnqueue(s, { kind: 'bon', key: `bon:${g.code}`, users: [g.user_id], title: `Votre ${what} expire bientôt`, body: `Il vous reste ${euroFr(g.balance)} à utiliser avant le ${dayFr(g.expires)}. Réservez dans l’appli : il se déduit tout seul.`, url: '#/reserver', until: g.expires }, now);
        if (q.targets) n++;
      }
      return { ok: true, n };
    }
    // the documents of each account that accepts their notifications (booking/appli-push.js finds the new ones)
    case 'app/push-docs': {
      const users = s
        .all('SELECT a.id, a.client_id, a.prefs FROM app_users a WHERE a.live = 1 AND a.client_id > 0 AND EXISTS (SELECT 1 FROM app_push p WHERE p.user_id = a.id) ORDER BY a.last_seen DESC LIMIT 80')
        .filter((u) => parse(u.prefs, {}).docs !== false);
      return { users: users.map((u) => ({ id: u.id, clientId: u.client_id, pushed: parse(u.prefs, {}).pushedDocs ?? null, ...docsRows(s, u.client_id) })) };
    }
    // (several accounts at once: { marks: [{ userId, keys }] })
    case 'app/push-docs-mark': {
      const marks = Array.isArray(b.marks) ? b.marks.slice(0, 100) : [{ userId: b.userId, keys: b.keys }];
      for (const m of marks) {
        const u = s.one('SELECT id, prefs FROM app_users WHERE id = ?', Number(m?.userId) || 0);
        if (!u) continue;
        const prefs = parse(u.prefs, {});
        const keys = [...new Set([...(Array.isArray(prefs.pushedDocs) ? prefs.pushedDocs : []), ...(Array.isArray(m.keys) ? m.keys.map((k) => clip(k, 140)) : [])])].slice(-300);
        s.run('UPDATE app_users SET prefs = ? WHERE id = ?', JSON.stringify({ ...prefs, pushedDocs: keys }), u.id);
      }
      return { ok: true };
    }
    // the workshop's tab: the phones, the messages sent and what became of them
    case 'app/push-admin': {
      const users = s.all('SELECT a.id, a.prefs, c.first, c.last, (SELECT COUNT(*) FROM app_push p WHERE p.user_id = a.id) AS n FROM app_users a LEFT JOIN clients c ON c.id = a.client_id WHERE a.live = 1 AND EXISTS (SELECT 1 FROM app_push p WHERE p.user_id = a.id) ORDER BY c.first, c.last');
      return {
        devices: users.reduce((t, u) => t + u.n, 0),
        users: users.length,
        offers: users.filter((u) => parse(u.prefs, {}).news !== false).length,
        people: users.map((u) => ({ id: u.id, name: [u.first, u.last].filter(Boolean).join(' ') || `Compte ${u.id}`, n: u.n })),
        waiting: s.one("SELECT COUNT(*) AS n FROM app_push_out WHERE state IN ('wait', 'sending')").n,
        msgs: s.all('SELECT id, kind, title, body, url, created, by, targets, sent, failed, opened FROM app_push_msgs ORDER BY id DESC LIMIT 30'),
      };
    }
    // the account of a client file (its card in the workshop's space)
    case 'app/of-client': {
      const a = s.one('SELECT id, created, installed, last_seen FROM app_users WHERE client_id = ? AND live = 1 ORDER BY created LIMIT 1', Number(b.id) || 0);
      return { account: a || null };
    }
  }
  return undefined;
}
