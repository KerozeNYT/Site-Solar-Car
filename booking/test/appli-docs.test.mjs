// The clients' app, « Mes documents » (docs/APPLI.md, 16 December 2026): the certificates, the
// check-in, the invoices validated in Abby and the photos of the client's own visits, each file
// through a link signed for a few hours (checked: signature, time, owner); nothing of another
// client, no draft, no certificate whose waiver is still to accept.
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker.js';
import { Atelier } from '../store.js';
import { installFakes } from './fakes.mjs';
import { fakeDO } from './fake-do.mjs';
import { fakeStats } from './fake-stats.mjs';

const ORIGIN = 'https://www.solarcar37.fr';
const CAR = 'contact.solarcar37@gmail.com';
const HOME = 'contact.solarhome37@gmail.com';
const PERSO = 'perso@group.calendar.google.com';
const DAY = 86400000;
const env = {
  ALLOWED_ORIGINS: ORIGIN,
  CALENDAR_WRITE: CAR,
  CALENDARS_BUSY: `${CAR},${HOME},${PERSO}`,
  STRIPE_SECRET_KEY: 'sk_test_x',
  STRIPE_WEBHOOK_SECRET: 'whsec_test',
  RESEND_API_KEY: 're_test',
  NOTIFY_TO: CAR,
  MAIL_FROM: 'SOLAR CAR 37 <reservation@solarcar37.fr>',
  MAIL_CLIENTS: '1',
  SITE_URL: ORIGIN,
  ATELIER_SECRET: 'secret-de-test',
  ABBY_API_KEY: 'abby-cle-123456789abcdef',
  STATS: fakeStats(),
  ATELIER: fakeDO(Atelier, () => env),
};
const { mails } = installFakes({ CAR, HOME, PERSO });
// Abby: the PDF of an invoice
const inner = globalThis.fetch;
const abbyCalls = [];
globalThis.fetch = async (input, init = {}) => {
  const url = new URL(typeof input === 'string' ? input : input.url);
  if (url.host !== 'api.app-abby.com') return inner(input, init);
  abbyCalls.push(url.pathname);
  if (/^\/v2\/billing\/inv_\w+\/download$/.test(url.pathname)) return new Response(new TextEncoder().encode('%PDF-1.4 facture abby'), { headers: { 'content-type': 'application/pdf' } });
  return new Response('{}', { status: 404 });
};
const sql = (q, ...b) => env.ATELIER.db.prepare(q).all(...b);
const call = (path, { method = 'GET', body, token, origin = ORIGIN } = {}) =>
  worker.fetch(new Request(`https://reservation.solarcar37.fr${path}`, { method, body: body && JSON.stringify(body), headers: { ...(origin ? { origin } : {}), 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) } }), env);
/** a link of the list opened as a page in a new tab (no Origin, no key) */
const open = (link) => worker.fetch(new Request(link), env);
const codeFor = (to) => mails.filter((m) => m.to[0] === to.toLowerCase()).at(-1)?.subject.match(/^(\d{6}) :/)?.[1];
async function signUp(email, signup) {
  sql('UPDATE app_codes SET created = created - 60000');
  assert.equal((await call('/api/appli/code', { method: 'POST', body: { email, signup } })).status, 200);
  const v = await call('/api/appli/verifier', { method: 'POST', body: { email, code: codeFor(email) } });
  assert.equal(v.status, 200, await v.clone().text());
  return v.json();
}
const items = (label, price) => JSON.stringify([{ label, price }]);
const booking = (session, clientId, date, extra = {}) =>
  sql(
    `INSERT INTO bookings (session, client_id, date, time, minutes, items, total, mode, paid, vehicle, created, stage, cert, cert_feux, cert_phares, checkin, invoice, live) VALUES (?, ?, ?, '09:00', 120, ?, ?, 'deposit', ?, ?, 1, 'rendu', ?, ?, ?, ?, ?, ?)`,
    session,
    clientId,
    date,
    extra.items || items('Vitres teintées — 3/4 arrière', 270),
    extra.total ?? 270,
    extra.paid ?? 270,
    extra.vehicle || 'Peugeot 3008',
    extra.cert ? JSON.stringify(extra.cert) : '',
    extra.feux ? JSON.stringify(extra.feux) : '',
    extra.phares ? JSON.stringify(extra.phares) : '',
    extra.checkin ? JSON.stringify(extra.checkin) : '',
    extra.invoice ? JSON.stringify(extra.invoice) : '',
    extra.live ?? 1
  );
const rear = { arriere_g: '15', arriere_d: '15', custode_g: '15', custode_d: '15', lunette: '15' };
const T0 = Date.parse('2026-06-14T15:00:00Z');

let me;
let other;
test('setup: two clients of the app, the documents of the first one', async () => {
  me = await signUp('lea@example.com', { first: 'Léa', last: 'Durand', phone: '0612345678', cars: [{ label: 'Peugeot 3008', plate: 'AB-123-CD', type: 'suv', color: '#222222' }] });
  other = await signUp('marc@example.com', { first: 'Marc', last: 'Petit', phone: '0698765432' });
  const lea = sql("SELECT id FROM clients WHERE email = 'lea@example.com'")[0].id;
  const marc = sql("SELECT id FROM clients WHERE email = 'marc@example.com'")[0].id;
  // a visit with everything: the tint certificate (the law kept), the check-in, the invoice validated, the photos
  booking('cs_lea_vitres', lea, '2026-06-14', {
    cert: { at: T0, posedOn: '2026-06-14', plate: 'AB-123-CD', vehicle: 'Peugeot 3008 (2021)', shades: rear },
    checkin: { at: T0 - 3600000, plate: 'AB-123-CD', checks: {} },
    invoice: { id: 'inv_lea1', number: 'F-2026-0042', total: 270, paid: true, finalizedAt: T0 + 3600000 },
  });
  sql("INSERT INTO rdv_files (session, kind, name, type, size, data, at) VALUES ('cs_lea_vitres', 'avant', 'a.jpg', 'image/jpeg', 4, ?, 1), ('cs_lea_vitres', 'apres', 'b.jpg', 'image/jpeg', 4, ?, 2)", Buffer.from([0xff, 0xd8, 0xff, 0x01]), Buffer.from([0xff, 0xd8, 0xff, 0x02]));
  // headlights under a PPF: guaranteed 10 years; the invoice still a draft (not shown)
  booking('cs_lea_phares', lea, '2026-09-02', { items: items('Rénovation de phares + PPF', 180), total: 180, phares: { at: Date.parse('2026-09-02T16:00:00Z'), posedOn: '2026-09-02', plate: 'AB-123-CD', places: { avant_g: true, avant_d: true } }, invoice: { id: 'inv_lea2', total: 180, state: 'draft' } });
  // the front too dark, the waiver not accepted yet: not shown; tinted lights, waiver accepted: shown
  booking('cs_lea_avant', lea, '2026-10-05', { cert: { at: Date.parse('2026-10-05T15:00:00Z'), shades: { avant_g: '5', avant_d: '5' } }, feux: { at: Date.parse('2026-10-05T15:00:00Z'), places: { arriere: true }, ackAt: Date.parse('2026-10-05T08:00:00Z') } });
  // a cancelled appointment: nothing of it
  booking('cs_lea_annule', lea, '2026-11-01', { live: 0, cert: { at: T0, shades: rear } });
  // a certificate made without an appointment, an invoice without an appointment
  sql("INSERT INTO papers (client_id, vehicle, plate, cert, created) VALUES (?, 'Audi A3', 'EF-456-GH', ?, ?)", lea, JSON.stringify({ at: Date.parse('2026-12-01T10:00:00Z'), posedOn: '2026-12-01', shades: { lunette: '35' } }), Date.parse('2026-12-01T10:00:00Z'));
  sql('INSERT INTO invoices (client_id, data, abby, created, updated) VALUES (?, ?, ?, ?, ?)', lea, JSON.stringify({ lines: [{ label: 'Detailing intérieur', price: 120 }], vehicle: 'Audi A3' }), JSON.stringify({ id: 'inv_lea3', number: 'F-2026-0077', total: 120, paid: false, finalizedAt: Date.parse('2026-12-05T10:00:00Z') }), Date.parse('2026-12-05T09:00:00Z'), 0);
  // Marc's own visit
  booking('cs_marc', marc, '2026-08-01', { cert: { at: T0, shades: rear }, invoice: { id: 'inv_marc', number: 'F-2026-0050', total: 270, finalizedAt: T0 } });
});

let list;
test('the list: visits newest first, each with its files; guarantees; nothing hidden shown', async () => {
  assert.equal((await call('/api/appli/documents')).status, 401);
  const r = await call('/api/appli/documents', { token: me.token });
  assert.equal(r.status, 200, await r.clone().text());
  list = await r.json();
  const kinds = list.visits.map((v) => [v.date, v.docs.map((d) => d.kind).join(',')]);
  assert.deepEqual(kinds, [
    ['2026-12-05', 'facture'],
    ['2026-12-01', 'certificat'],
    ['2026-10-05', 'feux'],
    ['2026-09-02', 'phares'],
    ['2026-06-14', 'certificat,etat,facture'],
  ]);
  const june = list.visits.at(-1);
  assert.equal(june.photos.avant.length, 1);
  assert.equal(june.photos.apres.length, 1);
  assert.equal(june.docs[0].badge, 'Garantie à vie');
  assert.match(june.docs[0].sub, /Vitres arrière : 15 %/);
  assert.equal(june.docs[2].title, 'Facture n° F-2026-0042');
  assert.equal(june.docs[2].paid, true);
  assert.deepEqual(list.guarantees.map((g) => g.since), ['2026-12-01', '2026-09-02', '2026-06-14']);
  assert.deepEqual(
    list.guarantees.map((g) => [g.title, g.until]),
    [
      ['Vitres teintées', null],
      ['Phares + film PPF', '2036-09-02'],
      ['Vitres teintées', null],
    ],
    'newest first: the paper (1 December), the headlights, the June visit'
  );
  assert.equal(list.count, 7);
  assert.equal(list.fresh, 7, 'all new the first time');
  // seen: no « Nouveau » any more
  assert.equal((await call('/api/appli/documents/vus', { method: 'POST', body: {}, token: me.token })).status, 200);
  const again = await (await call('/api/appli/documents', { token: me.token })).json();
  assert.equal(again.fresh, 0);
  // Marc sees his own only
  const m = await (await call('/api/appli/documents', { token: other.token })).json();
  assert.deepEqual(m.visits.map((v) => v.key), ['cs_marc']);
});

test('the files: a certificate made as PDF, the invoice from Abby, a photo; opened without the app’s key', async () => {
  const june = list.visits.at(-1);
  const cert = await open(june.docs[0].url);
  assert.equal(cert.status, 200);
  assert.equal(cert.headers.get('content-type'), 'application/pdf');
  assert.match(decodeURIComponent(cert.headers.get('content-disposition')), /Certificat de pose - vitres teintées/);
  assert.equal(new TextDecoder().decode((await cert.arrayBuffer()).slice(0, 5)), '%PDF-');
  const inv = await open(june.docs[2].url);
  assert.equal(inv.status, 200);
  assert.equal(await inv.text(), '%PDF-1.4 facture abby');
  assert.ok(abbyCalls.includes('/v2/billing/inv_lea1/download'));
  const photo = await open(june.photos.apres[0]);
  assert.equal(photo.status, 200);
  assert.equal(photo.headers.get('content-type'), 'image/jpeg');
  assert.deepEqual([...new Uint8Array(await photo.arrayBuffer())], [0xff, 0xd8, 0xff, 0x02]);
  // from the app (fetch, to share it): the site's origin allowed
  const shared = await worker.fetch(new Request(june.docs[2].url, { headers: { origin: ORIGIN } }), env);
  assert.equal(shared.headers.get('access-control-allow-origin'), ORIGIN);
  // a paper's certificate and the invoice without an appointment
  assert.equal((await open(list.visits[1].docs[0].url)).status, 200);
  assert.equal((await open(list.visits[0].docs[0].url)).status, 200);
  // « Télécharger »: as an attachment
  assert.match((await open(`${june.docs[2].url}&dl=1`)).headers.get('content-disposition'), /^attachment/);
});

test('the links: changed, expired or another client’s file refused', async () => {
  const url = new URL(list.visits.at(-1).docs[0].url);
  const tamper = (k, v) => {
    const u = new URL(url);
    u.searchParams.set(k, v);
    return u.toString();
  };
  // another client's file under Léa's signature: the signature no longer fits
  assert.equal((await open(tamper('r', 'cs_marc'))).status, 403);
  assert.equal((await open(tamper('k', 'facture'))).status, 403);
  // a longer life asked: refused
  assert.equal((await open(tamper('e', String(Number(url.searchParams.get('e')) + 3600)))).status, 403);
  assert.equal((await open(tamper('s', 'x'.repeat(32)))).status, 403);
  // expired
  const real = Date.now;
  Date.now = () => real() + 7 * 3600000;
  try {
    const r = await open(url.toString());
    assert.equal(r.status, 410);
    assert.match(await r.text(), /Lien expiré/);
  } finally {
    Date.now = real;
  }
  // the appointment moved to another client since the link was made: refused
  sql("UPDATE bookings SET client_id = 9999 WHERE session = 'cs_lea_vitres'");
  try {
    assert.equal((await open(url.toString())).status, 404);
  } finally {
    sql("UPDATE bookings SET client_id = (SELECT id FROM clients WHERE email = 'lea@example.com') WHERE session = 'cs_lea_vitres'");
  }
  // the invoice cancelled in Abby since: no longer given
  const inv = list.visits.at(-1).docs[2].url;
  sql(`UPDATE bookings SET invoice = ? WHERE session = 'cs_lea_vitres'`, JSON.stringify({ id: 'inv_lea1', number: 'F-2026-0042', total: 270, cancelled: true }));
  assert.equal((await open(inv)).status, 404);
  assert.equal((await open('https://reservation.solarcar37.fr/api/appli/doc?c=1&k=certificat&r=x')).status, 400);
});

test('a client without any paper: an empty safe', async () => {
  const r = await (await call('/api/appli/documents', { token: (await signUp('neuf@example.com', { first: 'Nina', last: 'Neuve', phone: '0611112222' })).token })).json();
  assert.deepEqual([r.count, r.visits.length, r.guarantees.length, r.fresh], [0, 0, 0, 0]);
});
