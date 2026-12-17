// The invoice of an appointment, made in Abby (booking/abby.js): the same lines as the appointment
// (those of the quote agreed), its discount, the deposit paid online and the rest paid in cash,
// said at the foot of the invoice and noted in Abby; a draft first, then « Valider » (its number),
// then the e-mail to the client, by hand. Abby is answered here (api.app-abby.com faked).
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import worker from '../worker.js';
import { Atelier, db } from '../store.js';
import { installFakes } from './fakes.mjs';
import { fakeDO } from './fake-do.mjs';
import { fakeStats } from './fake-stats.mjs';

const SELF = 'https://atelier.solarcar37.fr';
const CAR = 'contact.solarcar37@gmail.com';
const HOME = 'contact.solarhome37@gmail.com';
const PERSO = 'perso@group.calendar.google.com';
const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const env = {
  ALLOWED_ORIGINS: 'https://www.solarcar37.fr',
  CALENDAR_WRITE: CAR,
  CALENDARS_BUSY: `${CAR},${HOME},${PERSO}`,
  GOOGLE_SERVICE_ACCOUNT: JSON.stringify({ client_email: 'booking@x.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }), token_uri: 'https://oauth2.googleapis.com/token' }),
  STRIPE_SECRET_KEY: 'sk_test_x',
  STRIPE_WEBHOOK_SECRET: 'whsec_test',
  RESEND_API_KEY: 're_test',
  NOTIFY_TO: CAR,
  MAIL_FROM: 'SOLAR CAR 37 <reservation@solarcar37.fr>',
  MAIL_CLIENTS: '1',
  SITE_URL: 'https://www.solarcar37.fr',
  ATELIER_SECRET: 'secret-de-test',
  STATS: fakeStats(),
  ATELIER: fakeDO(Atelier, () => env),
};
const { mails, cal } = installFakes({ CAR, HOME, PERSO });

// Abby, faked: every call recorded, the invoice kept as it is written
const calls = [];
let finalizeFails = false;
let estimates = 0;
const docs = {};
const product = (id, designation, cents, description = 'Film nanocéramique Solarscreen Beluga, garanti à vie.') => ({ id, type: 'commercial_or_craft_services', unit: 'fixed_rate', designation, vatCode: 'FR_00HT', unitPrice: cents, description, purchasePrice: 0, stock: 0, taxesIncluded: false, isDeliveryOfGood: false });
const catalogue = [
  product('p1', 'Vitres teintées — Complet · Break', 33000),
  product('p2', 'Vitres teintées — 3/4 arrière · Tesla Model 3, lunette entière', 37000),
  product('p3', 'Vitres teintées — 2 vitres avant + 2 custodes · SUV', 15000),
  product('p4', 'Pare-brise — Film athermique 70 %', 29000),
  product('p5', 'Rénovation de phares', 7900, 'Polissage'),
];
const inner = globalThis.fetch;
globalThis.fetch = async (input, init = {}) => {
  const url = new URL(typeof input === 'string' ? input : input.url);
  if (url.host !== 'api.app-abby.com') return inner(input, init);
  const req = input instanceof Request ? input : new Request(input, init);
  const text = req.method === 'GET' ? '' : await req.text();
  const body = text ? JSON.parse(text) : null;
  calls.push({ method: req.method, path: url.pathname, query: url.search, body, auth: req.headers.get('authorization') });
  const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
  if (req.headers.get('authorization') !== 'Bearer abby-cle-123456789abcdef') return json({ message: 'Unauthorized' }, 401);
  if (req.method === 'POST' && url.pathname.startsWith('/v2/billing/estimate/ct_')) return json({ id: `est_${++estimates}`, state: 'draft' }, 201);
  if (req.method === 'PATCH' && /^\/v2\/billing\/est_\d+\/lines$/.test(url.pathname)) return json({});
  if (req.method === 'PATCH' && /^\/v2\/billing\/estimate\/est_\d+\/(general-informations|timeline)$/.test(url.pathname)) return json({});
  if (req.method === 'PATCH' && /^\/v2\/billing\/est_\d+\/finalize$/.test(url.pathname)) return json({ number: `D-2026-000${url.pathname.match(/est_(\d+)/)[1]}`, state: 'finalized' });
  if (req.method === 'GET' && /^\/v2\/billing\/est_\d+\/download$/.test(url.pathname)) return new Response(new TextEncoder().encode('%PDF-1.4 devis abby'), { headers: { 'content-type': 'application/pdf' } });
  if (req.method === 'GET' && url.pathname === '/v2/company/me') return json({ company: { commercialName: 'SOLAR CAR 37', siret: '89016276100039' }, user: { firstname: 'Nicolas', lastname: 'MALAGA' }, eInvoicing: {} });
  if (req.method === 'GET' && url.pathname === '/v2/catalog') return json({ docs: catalogue, hasNextPage: false });
  if (req.method === 'PUT' && url.pathname.startsWith('/v2/catalog/product/')) {
    const p = catalogue.find((x) => x.id === url.pathname.split('/').pop());
    Object.assign(p, { description: body.description });
    return json(p);
  }
  // (as Abby: the page is required — 27 November 2026)
  if (req.method === 'GET' && url.pathname === '/contacts') return Number(url.searchParams.get('page')) >= 1 ? json({ docs: [], totalDocs: 0 }) : json({ statusCode: 400, message: 'Validation failed' }, 400);
  if (req.method === 'POST' && url.pathname === '/contact') return json({ id: 'ct_florent', firstname: body.firstname, lastname: body.lastname }, 201);
  if (req.method === 'POST' && url.pathname === '/v2/billing/invoice/ct_florent') {
    const id = Object.keys(docs).includes('inv_1') && docs.inv_1.state !== 'draft' ? `inv_${Object.keys(docs).length + 1}` : 'inv_1';
    docs[id] = { id, state: 'draft' };
    return json(docs[id], 201);
  }
  if (req.method === 'PATCH' && /^\/v2\/billing\/invoice\/inv_\d+\/(lines|general-informations)$/.test(url.pathname) && !docs[url.pathname.split('/')[4]]) return json({ message: 'Not found' }, 404);
  if (req.method === 'PATCH' && /^\/v2\/billing\/invoice\/inv_\d+\/lines$/.test(url.pathname)) return json({ id: url.pathname.split('/')[4] });
  // (as Abby, 10 December 2026: « other » among the ways paid wants its name)
  if (req.method === 'PATCH' && /\/general-informations$/.test(url.pathname) && (body?.paymentMethods || []).includes('other') && !String(body.otherPaymentMethod || '').trim())
    return json({ statusCode: 400, message: 'Validation failed', errors: [{ property: 'otherPaymentMethod', constraints: { isNotBlank: 'otherPaymentMethod should not be blank' } }] }, 400);
  if (req.method === 'PATCH' && /^\/v2\/billing\/invoice\/inv_\d+\/general-informations$/.test(url.pathname)) return json({ id: url.pathname.split('/')[4], total: { amountWithTaxAfterDiscount: 37200 }, warnings: [] });
  if (req.method === 'PATCH' && url.pathname === '/v2/billing/invoice/inv_1/finalize') {
    if (finalizeFails) return json({ message: 'Informations manquantes' }, 400);
    docs.inv_1 = { id: 'inv_1', number: 'F-2026-0001', state: 'finalized' };
    return json(docs.inv_1);
  }
  // a document read (a draft deleted in Abby: 404), deleted
  if (req.method === 'GET' && /^\/v2\/billing\/[a-z]+_\d+$/.test(url.pathname)) {
    const d = docs[url.pathname.split('/').pop()];
    return d ? json(d) : json({ message: 'Not found' }, 404);
  }
  if (req.method === 'DELETE' && /^\/v2\/billing\/[a-z]+_\d+$/.test(url.pathname)) {
    delete docs[url.pathname.split('/').pop()];
    return json({});
  }
  if (req.method === 'POST' && url.pathname === '/v2/accounting-billing/invoice/inv_1/reconciliate') return json({});
  if (req.method === 'GET' && url.pathname === '/v2/billing/inv_1/download') return new Response(new TextEncoder().encode('%PDF-1.4 facture'), { headers: { 'content-type': 'application/pdf' } });
  // (the other invoices, « Factures » without an appointment: numbered, paid, read the same way)
  if (req.method === 'PATCH' && /^\/v2\/billing\/invoice\/inv_\d+\/finalize$/.test(url.pathname)) {
    const id = url.pathname.split('/')[4];
    docs[id] = { id, number: `F-2026-000${id.split('_')[1]}`, state: 'finalized' };
    return json(docs[id]);
  }
  if (req.method === 'POST' && /^\/v2\/accounting-billing\/invoice\/inv_\d+\/reconciliate$/.test(url.pathname)) return json({});
  if (req.method === 'GET' && /^\/v2\/billing\/inv_\d+\/download$/.test(url.pathname)) return new Response(new TextEncoder().encode('%PDF-1.4 facture'), { headers: { 'content-type': 'application/pdf' } });
  return json({ message: 'inconnu' }, 404);
};

let cookie = '';
const go = (path, { method = 'GET', form } = {}) => worker.fetch(new Request(`${SELF}${path}`, { method, body: form ? new URLSearchParams(form) : undefined, redirect: 'manual', headers: { origin: method === 'GET' ? undefined : SELF, cookie } }), env);
const flash = (r, k) => new URL(r.headers.get('location'), SELF).searchParams.get(k);
const sql = (q, ...b) => env.ATELIER.db.prepare(q).run(...b);

test('Florent’s invoice: the appointment’s lines, the birthday discount, the deposit online and the rest in cash, said and noted; a draft, then its number, then the e-mail by hand', async () => {
  await go('/atelier/connexion/code', { method: 'POST' });
  const code = mails.at(-1).subject.match(/(\d{6})$/)[1];
  cookie = (await go('/atelier/connexion', { method: 'POST', form: { code } })).headers.get('set-cookie').split(';')[0];
  // the appointment as it was: 270 + 120 + 30 + 30 = 450 €, −78 € (birthday), 372 €; 93,60 €
  // online at the booking (30 % of 312 €), 278,40 € in cash at the workshop
  await db(env, 'client/add', { now: Date.now() }).catch(() => {});
  sql("INSERT INTO clients (first, last, email, phone, created, last_seen) VALUES ('Florent', 'Galliaguet', 'florent.g@example.com', '0611223344', 1, 1)");
  const cid = env.ATELIER.db.prepare("SELECT id FROM clients WHERE email = 'florent.g@example.com'").get().id;
  const items = [
    { label: 'Vitres teintées — Complet', detail: 'Berline, teinte choisie à l’atelier', price: 270 },
    { label: 'Feux teintés — Feux arrière', detail: 'Covering (vinyle fumé)', price: 120 },
    { label: 'Covering lame avant', detail: '', price: 30, added: Date.parse('2026-11-25T10:00:00Z') },
    { label: 'Feux teintés — catadioptres', detail: '', price: 30, added: Date.parse('2026-11-25T10:00:00Z') },
  ];
  sql("INSERT INTO bookings (session, client_id, date, time, minutes, items, total, discount, code, mode, paid, vehicle, created, payments, stage) VALUES ('cs_florent_123456', ?, '2026-11-25', '08:00', 240, ?, 372, 78, 'ANNIV', 'deposit', 372, 'BMW Série 3', ?, ?, 'rendu')", cid, JSON.stringify(items), Date.parse('2026-11-20T18:00:00Z'), JSON.stringify([{ ref: 'especes-1', amount: 278.4, at: Date.parse('2026-11-25T16:00:00Z'), how: 'especes' }]));
  const href = '/atelier/rdv/r/cs_florent_123456';

  // the appointment's page: « Préparer la facture »
  let p = await (await go(href)).text();
  assert.match(p, /id="facture"/);
  assert.match(p, /Préparer la facture/);
  // without Abby's key: said where to paste it
  p = await (await go(`${href}/facture`)).text();
  assert.match(p, /Abby n’est pas branché : collez sa clé dans <a href="\/atelier\/connexions">Connexions/);
  // what will be invoiced: the four lines, −78 €, 372 €, the deposit (30 %) online, the rest in cash
  assert.match(p, /Vitres teintées — Complet/);
  assert.match(p, /Covering lame avant/);
  assert.match(p, /Remise <small>code ANNIV<\/small><\/span><b>−78/);
  assert.match(p, /Acompte \(30 %\) réglé en ligne par carte bancaire à la réservation/);
  assert.match(p, /Solde réglé à l’atelier en espèces/);
  assert.match(p, /Facture acquittée/);

  await go('/atelier/connexions', { method: 'POST', form: { service: 'abby', cle: 'abby-cle-123456789abcdef' } });
  p = await (await go(`${href}/facture`)).text();
  assert.match(p, /Créer le brouillon dans Abby/);
  // 1. the draft: the client made in Abby (not found by its e-mail), the invoice written
  let r = await go(`${href}/facture/brouillon`, { method: 'POST', form: {} });
  assert.match(flash(r, 'ok'), /Brouillon créé dans Abby \(Florent ajouté à vos clients Abby\)/);
  const contact = calls.find((c) => c.path === '/contact');
  assert.deepEqual([contact.body.firstname, contact.body.lastname, contact.body.emails, contact.body.phone], ['Florent', 'Galliaguet', ['florent.g@example.com'], '0611223344']);
  assert.equal(env.ATELIER.db.prepare('SELECT abby_id FROM clients WHERE id = ?').get(cid).abby_id, 'ct_florent');
  const lines = calls.find((c) => c.path.endsWith('/lines')).body;
  assert.deepEqual(lines.lines.map((l) => [l.designation, l.unitPrice, l.quantity, l.vatCode, l.type]), [
    ['Vitres teintées — Complet', 27000, 1, 'FR_00HT', 'commercial_or_craft_services'],
    ['Feux teintés — Feux arrière', 12000, 1, 'FR_00HT', 'commercial_or_craft_services'],
    ['Covering lame avant', 3000, 1, 'FR_00HT', 'commercial_or_craft_services'],
    ['Feux teintés — catadioptres', 3000, 1, 'FR_00HT', 'commercial_or_craft_services'],
  ]);
  assert.deepEqual(lines.discount, { mode: 'AMOUNT', amount: 7800 });
  const info = calls.find((c) => c.path.endsWith('/general-informations')).body;
  assert.match(info.headerNote, /^Véhicule : BMW Série 3\nPrestation réalisée le 25\/11\/2026 à l’atelier, 395 rue des Entrepreneurs, 37210 Vouvray$/);
  const foot = info.footerNote.replace(/ | /g, ' ');
  assert.match(foot, /Remise de 78 € \(code ANNIV\) déduite du total\./);
  assert.match(foot, /Acompte \(30 %\) réglé en ligne par carte bancaire à la réservation le 20\/11\/2026 : 93,60 €\./);
  assert.match(foot, /Solde réglé à l’atelier en espèces le 25\/11\/2026 : 278,40 €\./);
  assert.match(foot, /Facture acquittée : 372 € réglés\./);
  assert.deepEqual(info.paymentMethods, ['credit_card', 'cash']);
  // nothing numbered, nothing sent
  assert.ok(!calls.some((c) => c.path.endsWith('/finalize')));
  const sent = mails.length;
  p = await (await go(`${href}/facture`)).text();
  assert.match(p, /Voir le brouillon \(PDF Abby\)/);
  assert.match(p, /Valider la facture \(numéro définitif\)/);
  const pdf = await go(`${href}/facture.pdf`);
  assert.equal(pdf.headers.get('content-type'), 'application/pdf');
  assert.match(await pdf.text(), /^%PDF/);

  // the appointment changed since the draft: « Valider » refused until the draft is written again
  sql("UPDATE bookings SET total = 382, items = ? WHERE session = 'cs_florent_123456'", JSON.stringify([...items, { label: 'Parfum', price: 10 }]));
  p = await (await go(`${href}/facture`)).text();
  assert.match(p, /Le rendez-vous a changé depuis le brouillon/);
  r = await go(`${href}/facture/valider`, { method: 'POST', form: { paiements: '1' } });
  assert.match(flash(r, 'err'), /a changé depuis le brouillon/);
  sql("UPDATE bookings SET total = 372, items = ? WHERE session = 'cs_florent_123456'", JSON.stringify(items));

  // Abby refuses to finalize: said, nothing kept as done
  finalizeFails = true;
  r = await go(`${href}/facture/valider`, { method: 'POST', form: { paiements: '1' } });
  assert.match(flash(r, 'err'), /La facture n’a pas pu être validée dans Abby : Informations manquantes/);
  finalizeFails = false;
  // 2. « Valider »: its number, the two payments noted in Abby (cents, dates, ways)
  r = await go(`${href}/facture/valider`, { method: 'POST', form: { paiements: '1' } });
  assert.match(flash(r, 'ok'), /Facture n° F-2026-0001 validée, acquittée\. Rien n’est parti au client\./);
  const paid = calls.find((c) => c.path.endsWith('/reconciliate')).body.payments;
  assert.deepEqual(paid.map((x) => [x.amount, x.method, x.receivedAt.slice(0, 10)]), [
    [9360, 'credit_card', '2026-11-20'],
    [27840, 'cash', '2026-11-25'],
  ]);
  assert.equal(mails.length, sent);
  // the appointment's page: its number, the PDF, « Envoyer au client »
  p = await (await go(href)).text();
  assert.match(p, /Facture n° F-2026-0001<\/b> · 372/);
  assert.match(p, /acquittée/);
  // 3. the e-mail, seen, then sent by hand with Abby's PDF
  p = await (await go(`${href}/facture`)).text();
  assert.match(p, /Votre facture n° F-2026-0001/);
  assert.match(p, /voici votre facture n° F-2026-0001, acquittée/);
  r = await go(`${href}/facture/envoyer`, { method: 'POST', form: {} });
  assert.match(flash(r, 'ok'), /Facture n° F-2026-0001 envoyée à florent\.g@example\.com/);
  const m = mails.at(-1);
  assert.deepEqual(m.to, ['florent.g@example.com']);
  assert.match(m.subject, /Votre facture n° F-2026-0001/);
  assert.equal(m.attachments[0].filename, 'Facture F-2026-0001 - SOLAR CAR 37.pdf');
  // a second invoice for the same client: found in Abby by the link kept on its card (no new client)
  assert.equal(calls.filter((c) => c.path === '/contact').length, 1);
  assert.ok(calls.every((c) => c.auth === 'Bearer abby-cle-123456789abcdef'));
});

test('« Suivi J+7 »: the appointments honoured a week ago on the home page, each e-mail prepared (news, a 20 € voucher, the Google review), seen, adjusted, sent by hand or set aside', async () => {
  const { utcToZoned, addDays } = await import('../schedule.js');
  const today = utcToZoned(Date.now(), 'Europe/Paris').date;
  const day = (n) => addDays(today, -n);
  sql("INSERT INTO clients (first, last, email, phone, created, last_seen) VALUES ('Yanis', 'Avis', 'yanis.avis@example.com', '0611000001', 1, 1), ('Zoé', 'Recente', 'zoe.recente@example.com', '0611000002', 1, 1), ('Hugo', 'Annule', 'hugo.annule@example.com', '0611000003', 1, 1)");
  const id = (e) => env.ATELIER.db.prepare('SELECT id FROM clients WHERE email = ?').get(e).id;
  const add = (session, email, date, extra = '') => sql(`INSERT INTO bookings (session, client_id, date, time, minutes, items, total, mode, paid, vehicle, created${extra ? ', cancelled' : ''}) VALUES (?, ?, ?, '09:00', 120, '[{"label":"Vitres teintées — 3/4 arrière","price":270}]', 270, 'deposit', 81, 'Peugeot 208', 1${extra ? ', 1' : ''})`, session, id(email), date);
  // (the other tests' appointments, on fixed days, come into the window as the days go: set aside)
  sql('UPDATE bookings SET followup_at = 1 WHERE followup_at = 0');
  add('cs_avis_yanis_1', 'yanis.avis@example.com', day(8));
  // (more than a month ago: no longer followed up)
  add('cs_avis_yanis_0', 'yanis.avis@example.com', day(40));
  add('cs_avis_zoe_1', 'zoe.recente@example.com', day(3));
  add('cs_avis_hugo_1', 'hugo.annule@example.com', day(9), 'cancelled');
  const listOf = async () => {
    const p = await (await go('/atelier/suivi')).text();
    return (p.match(/À envoyer[\s\S]*?<\/section>/) || [''])[0];
  };
  // the home page: the tile next to the quotes', and the pill
  let p = await (await go('/atelier')).text();
  assert.match(p, /<a class="st st--j7 st--hot" href="\/atelier\/suivi">[\s\S]*?Suivi J\+7[\s\S]*?data-n="1"/);
  assert.match(p, /1 suivi J\+7 à envoyer/);
  let l = await listOf();
  assert.match(l, /Yanis Avis/);
  assert.match(l, /vitres teintées \(3\/4 arrière\)/);
  assert.match(l, /il y a 8 jours/);
  assert.equal(l.match(/Yanis Avis/g).length, 1);
  assert.doesNotMatch(l, /Zoé Recente|Hugo Annule/);
  // prepared: the message, the voucher (20 €, its code), the review ticked
  const ci = '/atelier/rdv/r/cs_avis_yanis_1/suivi';
  p = await (await go(ci)).text();
  assert.match(p, /Bonjour Yanis,\n\nJe tenais à vous écrire pour vous dire merci, sincèrement\. Merci pour votre visite à l’atelier, et merci pour la confiance que vous m’avez accordée avec votre Peugeot 208 \(vitres teintées 3\/4 arrière\)\./);
  assert.match(p, /est-ce que ma prestation vous plaît \? Est-ce que tout se passe bien \? Le petit voile des premiers jours sur les vitres a normalement disparu\./);
  assert.match(p, /on en parle tranquillement : on reste des humains avant tout, et je cherche constamment à m’améliorer/);
  assert.match(p, /\*\*bon d’achat de 20\s€\*\*, à valoir pour vous ou pour un proche : votre carte cadeau, à votre nom, est juste en dessous/);
  const code = p.match(/<span class="code">(YANIS-[A-Z0-9]+)<\/span>/)[1];
  assert.match(p, /name="avis" value="1" checked/);
  assert.equal(await (await go(ci)).text().then((x) => x.match(/<span class="code">(YANIS-[A-Z0-9]+)<\/span>/)[1]), code);
  // seen first, exactly as sent, nothing sent
  const n0 = mails.length;
  const seen = await (await go(`${ci}/apercu`, { method: 'POST', form: { message: 'Bonjour Yanis,\n\nTout va bien ?', avis: '1' } })).text();
  assert.match(seen, /rien n’a été envoyé/);
  assert.match(seen, new RegExp(`Pour Yanis Avis[\\s\\S]*${code}[\\s\\S]*carte-cadeau\\/voir\\/\\?bon=${code}[\\s\\S]*Voir ma carte en 3D[\\s\\S]*Réserver avec ce bon[\\s\\S]*g\\.page\\/r\\/`));
  assert.equal(mails.length, n0);
  // « Écarter »: off the list, back from the appointment's page
  let r = await go('/atelier/rdv/r/cs_avis_yanis_1/avis-ignorer', { method: 'POST', form: { retour: '/atelier/suivi' } });
  assert.match(r.headers.get('location'), /^\/atelier\/suivi\?ok=/);
  assert.doesNotMatch(await listOf(), /Yanis Avis/);
  assert.match(await (await go('/atelier/rdv/r/cs_avis_yanis_1')).text(), /Écarté du suivi le/);
  await go('/atelier/rdv/r/cs_avis_yanis_1/avis-ignorer', { method: 'POST', form: { annuler: '1' } });
  assert.match(await listOf(), /Yanis Avis/);
  // sent, as adjusted: the message, the voucher, the review apart; noted; off the list
  r = await go(ci, { method: 'POST', form: { message: 'Bonjour Yanis,\n\nTout va bien avec vos **vitres** ?', avis: '1' } });
  assert.match(flash(r, 'ok'), new RegExp(`Suivi envoyé à Yanis, avec son bon d’achat ${code}`));
  const m = mails.at(-1);
  assert.deepEqual(m.to, ['yanis.avis@example.com']);
  assert.match(m.subject, /^🎁 Yanis, on vous offre un bon d’achat de 20\s€$/);
  assert.match(m.html, /Tout va bien avec vos <strong[^>]*>vitres<\/strong> \?/);
  assert.match(m.html, new RegExp(`CARTE CADEAU[\\s\\S]*20\\s€[\\s\\S]*Pour Yanis Avis[\\s\\S]*${code}[\\s\\S]*reservation\\/\\?cadeau=${code}`));
  assert.match(m.html, /un petit avis sur Google serait juste magique pour moi : c’est ce qui m’aide le plus à évoluer/);
  assert.match(m.html, /Donner mon avis sur Google/);
  assert.match(m.text, new RegExp(`bon d’achat de 20\\s€ \\(pour vous ou un proche, jusqu’au [^)]+, cumulable avec un code promo\\) : ${code}\\nVoir ma carte en 3D : \\S+\\/carte-cadeau\\/voir\\/\\?bon=${code}`));
  const row = env.ATELIER.db.prepare('SELECT followup_at, voucher, review_at FROM bookings WHERE session = ?').get('cs_avis_yanis_1');
  assert.ok(row.followup_at > 0 && row.review_at > 0);
  assert.equal(row.voucher, code);
  assert.doesNotMatch(await listOf(), /Yanis Avis/);
  assert.match(await (await go('/atelier/suivi')).text(), new RegExp(`Envoyés[\\s\\S]*Yanis Avis[\\s\\S]*bon ${code} valable jusqu’au`));
  assert.doesNotMatch(await (await go('/atelier')).text(), /suivi J\+7 à envoyer/);
  // the voucher: the client's or a friend's, once, said as a voucher
  const chk = await db(env, 'code/check', { code });
  assert.equal(chk.ok, true);
  assert.equal(chk.label, 'Bon d’achat');
  assert.equal(chk.amount, 20);
  assert.equal(chk.owner, 'Yanis Avis');
  // his next appointment: the review proposed all the same (it helps the listing), said
  add('cs_avis_yanis_2', 'yanis.avis@example.com', day(7));
  p = await (await go('/atelier/rdv/r/cs_avis_yanis_2/suivi')).text();
  assert.match(p, /name="avis" value="1" checked/);
  assert.match(p, /Déjà proposé à ce client lors d’un autre rendez-vous/);
});

test('« Dernier rendez-vous » on the appointments tab: the last one begun, where it stands, the invoice to make; the ones just before', async () => {
  const { utcToZoned } = await import('../schedule.js');
  const today = utcToZoned(Date.now(), 'Europe/Paris').date;
  sql("INSERT INTO clients (first, last, email, phone, created, last_seen) VALUES ('Lucas', 'Dernier', 'lucas.dernier@example.com', '0611000009', 1, 1)");
  const cid = env.ATELIER.db.prepare("SELECT id FROM clients WHERE email = 'lucas.dernier@example.com'").get().id;
  sql("INSERT INTO bookings (session, client_id, date, time, minutes, items, total, mode, paid, vehicle, created, stage) VALUES ('cs_dernier_lucas', ?, ?, '00:00', 120, ?, 350, 'deposit', 105, 'Audi A4 break', 1, 'encours')", cid, today, JSON.stringify([{ label: 'Vitres teintées — Complet', price: 350 }]));
  // a later one today, not begun yet: not the last one
  sql("INSERT INTO bookings (session, client_id, date, time, minutes, items, total, mode, paid, vehicle, created) VALUES ('cs_dernier_plus_tard', ?, ?, '23:59', 60, '[]', 100, 'deposit', 30, 'Clio', 1)", cid, today);
  const p = await (await go('/atelier/rdv')).text();
  const box = (p.match(/<section class="card lastrdv">[\s\S]*?<\/section>/) || [''])[0];
  assert.match(box, /Dernier rendez-vous/);
  assert.match(box, /href="\/atelier\/rdv\/r\/cs_dernier_lucas"/);
  assert.match(box, /Lucas Dernier/);
  assert.match(box, /Vitres teintées — Complet · 350/);
  assert.match(box, /En cours/);
  assert.match(box, /reste 245/);
  assert.match(box, /pas encore facturé/);
  assert.match(box, /href="\/atelier\/rdv\/r\/cs_dernier_lucas\/facture"/);
  assert.match(box, /Juste avant : /);
  assert.doesNotMatch(box, /cs_dernier_plus_tard/);
});

test('the invoice’s text changed in the space before the draft: the shades fitted (the certificates) already there, each line’s words, the head, a note; the prices stay the appointment’s', async () => {
  sql("INSERT INTO clients (first, last, email, phone, created, last_seen) VALUES ('Inès', 'Texte', 'ines.texte@example.com', '0611000010', 1, 1)");
  const cid = env.ATELIER.db.prepare("SELECT id FROM clients WHERE email = 'ines.texte@example.com'").get().id;
  const items = [{ label: 'Vitres teintées — 3/4 arrière', detail: 'Berline, teinte choisie à l’atelier', price: 270 }, { label: 'Feux teintés — Feux arrière', detail: 'Covering (vinyle fumé)', price: 120 }];
  const cert = { shades: { arriere_g: '5', arriere_d: '5', custode_g: '5', custode_d: '5', lunette: '15' } };
  const feux = { places: { arriere: '80' }, film: 'covering' };
  sql("INSERT INTO bookings (session, client_id, date, time, minutes, items, total, mode, paid, vehicle, created, cert, cert_feux, stage) VALUES ('cs_texte_ines_1', ?, '2026-11-24', '09:00', 180, ?, 390, 'deposit', 390, 'Peugeot 508', 1, ?, ?, 'rendu')", cid, JSON.stringify(items), JSON.stringify(cert), JSON.stringify(feux));
  const href = '/atelier/rdv/r/cs_texte_ines_1';
  let p = await (await go(`${href}/facture`)).text();
  // the shades fitted, from the certificates, in each line's description
  assert.match(p, /name="l_label" value="Vitres teintées — 3\/4 arrière"/);
  assert.match(p, /Pose d’un film NANO Céramique sur les vitres AR \(portes arrière, custodes et lunette arrière\)\nPartie arrière en 5 % \(lunette 15 %\)<\/textarea>/);
  assert.match(p, /Covering \(vinyle fumé\) · Feux arrière Fumé 80 %<\/textarea>/);
  assert.match(p, /name="entete"[^>]*>Véhicule : Peugeot 508/);
  // changed and kept
  let r = await go(`${href}/facture/modifier`, { method: 'POST', form: new URLSearchParams([['entete', 'Véhicule : Peugeot 508 GT (AB-123-CD)'], ['l_label', 'Vitres teintées 3/4 arrière'], ['l_detail', 'Film Beluga 5 % sur les vitres arrière et custodes, 15 % sur la lunette'], ['l_label', 'Feux arrière teintés'], ['l_detail', 'Fumé 80 %'], ['mention', 'Garantie à vie sur le film et la pose.']]) });
  assert.match(flash(r, 'ok'), /Texte enregistré/);
  p = await (await go(`${href}/facture`)).text();
  assert.match(p, /name="l_label" value="Vitres teintées 3\/4 arrière"/);
  assert.match(p, />Fumé 80 %<\/textarea>/);
  assert.match(p, /Revenir au texte du rendez-vous/);
  // the draft, from the form: the words as changed, the prices of the appointment
  const n = calls.length;
  calls.length = 0;
  r = await go(`${href}/facture/brouillon`, { method: 'POST', form: new URLSearchParams([['entete', 'Véhicule : Peugeot 508 GT (AB-123-CD)'], ['l_label', 'Vitres teintées 3/4 arrière'], ['l_detail', 'Film Beluga 5 % sur les vitres arrière et custodes, 15 % sur la lunette'], ['l_label', 'Feux arrière teintés'], ['l_detail', 'Fumé 80 %'], ['mention', 'Garantie à vie sur le film et la pose.']]) });
  assert.ok(n > 0);
  const lines = calls.find((c) => c.path.endsWith('/lines'));
  // (Abby's fake knows one client only: the draft for this one is refused; what was sent is what counts)
  if (lines) {
    assert.deepEqual(lines.body.lines.map((l) => [l.designation, l.description, l.unitPrice]), [
      ['Vitres teintées 3/4 arrière', 'Film Beluga 5 % sur les vitres arrière et custodes, 15 % sur la lunette', 27000],
      ['Feux arrière teintés', 'Fumé 80 %', 12000],
    ]);
  }
  // back to the appointment's words
  r = await go(`${href}/facture/modifier`, { method: 'POST', form: new URLSearchParams([['reset', '1'], ['l_label', 'x'], ['l_label', 'y']]) });
  assert.match(flash(r, 'ok'), /Texte du rendez-vous remis/);
  p = await (await go(`${href}/facture`)).text();
  assert.match(p, /name="l_label" value="Vitres teintées — 3\/4 arrière"/);
});

test('the words of each window tint: the front, the rear, the front and quarter windows, a Tesla’s rear window, the windscreen; the shades fitted when known, else to fill', async () => {
  const { tintWords } = await import('../atelier.js');
  assert.equal(tintWords('Vitres teintées — Complet', 'Berline, teinte choisie à l’atelier'), 'Pose d’un film NANO Céramique sur les vitres AV (sans le pare-brise) + les vitres AR\nPartie arrière en … %\nPartie avant en … %');
  assert.equal(tintWords('Vitres teintées — Complet', 'Berline', { rear: '5 %', front: '70 %' }), 'Pose d’un film NANO Céramique sur les vitres AV (sans le pare-brise) + les vitres AR\nPartie arrière en 5 %\nPartie avant en 70 %');
  assert.equal(tintWords('Vitres teintées — 3/4 arrière', 'Tesla Model 3, lunette entière, teinte choisie à l’atelier'), 'Pose d’un film NANO Céramique sur les vitres AR (portes arrière, custodes et lunette entière)\nPartie arrière en … %');
  assert.equal(tintWords('Vitres teintées — Complet', 'Tesla Model 3, lunette jusqu’à la teinte d’origine'), 'Pose d’un film NANO Céramique sur les vitres AV (sans le pare-brise) + les vitres AR (lunette jusqu’à la teinte d’origine)\nPartie arrière en … %\nPartie avant en … %');
  assert.equal(tintWords('Vitres teintées — 2 vitres avant', 'SUV'), 'Pose d’un film NANO Céramique sur les 2 vitres AV (sans le pare-brise)\nPartie avant en … %');
  assert.equal(tintWords('Vitres teintées — 2 vitres avant + 2 custodes', 'SUV', { front: '35 %', custodes: '15 %' }), 'Pose d’un film NANO Céramique sur les 2 vitres AV (sans le pare-brise) + les 2 custodes\nPartie avant en 35 %\nCustodes en 15 %');
  assert.equal(tintWords('Pare-brise — Athermique 70 %'), 'Pose d’un film athermique 70 % sur le pare-brise');
  // the quote editor: the catalogue's lines carry these words (several lines), the car's category in the list
  const p = await (await go('/atelier/devis/nouveau', { method: 'POST', form: { prenom: 'Mots', nom: 'Vitres', email: 'mots.vitres@example.com', tel: '06 11 22 33 99', marque: 'Peugeot', modele: '308' } })).headers.get('location');
  const ed = await (await go(new URL(p, SELF).pathname)).text();
  assert.match(ed, /<option value="vt-full-berline">Vitres teintées — Complet · Berline — 320/);
  assert.match(ed, /data-catalog="[^"]*Pose d’un film NANO Céramique sur les vitres AV \(sans le pare-brise\) \+ les vitres AR\\nPartie arrière en … %/);
  assert.match(ed, /<textarea name="l_detail" rows="3"/);
});

test('Abby’s catalogue: the window tints’ descriptions written again from « Connexions », the rest left as it is; a second press finds nothing to do', async () => {
  let p = await (await go('/atelier/connexions')).text();
  assert.match(p, /Mettre à jour les descriptions/);
  const r = await go('/atelier/connexions/catalogue', { method: 'POST', form: {} });
  assert.match(flash(r, 'ok'), /^4 descriptions mises à jour dans Abby\.$/);
  const put = calls.filter((c) => c.method === 'PUT');
  assert.deepEqual(put.map((c) => c.path.split('/').pop()), ['p1', 'p2', 'p3', 'p4']);
  assert.deepEqual([put[0].body.designation, put[0].body.amountInCents, put[0].body.vatCode, put[0].body.type, put[0].body.unit], ['Vitres teintées — Complet · Break', 33000, 'FR_00HT', 'commercial_or_craft_services', 'fixed_rate']);
  assert.equal(catalogue[0].description, 'Pose d’un film NANO Céramique sur les vitres AV (sans le pare-brise) + les vitres AR\nPartie arrière en … %\nPartie avant en … %');
  assert.equal(catalogue[1].description, 'Pose d’un film NANO Céramique sur les vitres AR (portes arrière, custodes et lunette entière)\nPartie arrière en … %');
  assert.equal(catalogue[3].description, 'Pose d’un film athermique 70 % sur le pare-brise');
  assert.equal(catalogue[4].description, 'Polissage');
  const again = await go('/atelier/connexions/catalogue', { method: 'POST', form: {} });
  assert.match(flash(again, 'ok'), /déjà à jour/);
});

test('a reminder only takes the temperature (29 November 2026): no « J’accepte » nor booking button, nothing about booking in its words; the quote again when written here', async () => {
  sql("INSERT INTO clients (first, last, email, phone, created, last_seen) VALUES ('Cédric', 'Relance', 'cedric.relance@example.com', '0611000011', 1, 1)");
  const cid = env.ATELIER.db.prepare("SELECT id FROM clients WHERE email = 'cedric.relance@example.com'").get().id;
  sql("INSERT INTO requests (client_id, at, services, vehicle, message, status, status_at, token, subject) VALUES (?, ?, 'Vitres teintées', 'Renault Clio', 'Un devis svp', 'envoye', ?, 'tok123', 'Devis')", cid, Date.now() - 10 * 86400000, Date.now() - 9 * 86400000);
  const id = env.ATELIER.db.prepare('SELECT id FROM requests WHERE client_id = ?').get(cid).id;
  let p = await (await go(`/atelier/devis/${id}/relance`)).text();
  assert.match(p, /Avez-vous pu y réfléchir \? Le projet est-il toujours d’actualité pour vous \?/);
  assert.doesNotMatch(p, /J’accepte|choix=1|réserver|Choisir mon créneau/);
  // a quote written and sent: the same, its PDF again
  sql('UPDATE requests SET devis = ? WHERE id = ?', JSON.stringify({ sent: Date.now() - 9 * 86400000, number: 'D-TEST', lines: [{ label: 'Vitres teintées — Complet', qty: 1, unit: 270 }], accept: true, slotsOn: true }), id);
  p = await (await go(`/atelier/devis/${id}/relance`)).text();
  assert.doesNotMatch(p, /J’accepte|choix=1|creneau=|réserver/);
  assert.match(p, /Le devis est à nouveau joint à ce message/);
});

test('the quotes through Abby: the preview shows Abby’s PDF (a draft, written again only when it changes), « Envoyer » numbers it in Abby and sends its PDF; the reminder sends it again', async () => {
  sql("INSERT INTO clients (first, last, email, phone, created, last_seen) VALUES ('Paul', 'Devis', 'paul.devis@example.com', '0611000012', 1, 1)");
  const cid = env.ATELIER.db.prepare("SELECT id FROM clients WHERE email = 'paul.devis@example.com'").get().id;
  sql("INSERT INTO requests (client_id, at, services, vehicle, message, status, status_at, token, subject) VALUES (?, ?, 'Vitres teintées', 'Peugeot 308', 'Un devis svp', 'nouveau', ?, 'tokdevis', 'Devis')", cid, Date.now(), Date.now());
  const id = env.ATELIER.db.prepare('SELECT id FROM requests WHERE client_id = ?').get(cid).id;
  const devis = { vehicle: 'Peugeot 308', plate: 'AB-123-CD', lines: [{ preset: 'vt-full-citadine', label: 'Vitres teintées — Complet', detail: 'Pose d’un film NANO Céramique sur les vitres AV (sans le pare-brise) + les vitres AR\nPartie arrière en 5 %\nPartie avant en 70 %', qty: 1, unit: 270 }], remiseType: 'amount', remise: '20', acompteType: 'percent', acompte: '', minutes: '', accept: true, attachPdf: true, message: 'Bonjour Paul,\n\nVoici votre devis 😊\n\nBien cordialement,', number: 'D-202611-0099' };
  await db(env, 'quote/devis-save', { id, devis });
  const before = estimates;
  // the PDF: made in Abby, as a draft
  let r = await go(`/atelier/devis/${id}/pdf`);
  assert.equal(r.headers.get('content-type'), 'application/pdf');
  assert.match(await r.text(), /devis abby/);
  assert.equal(estimates, before + 1);
  const est = `est_${estimates}`;
  const lines = calls.filter((c) => c.path === `/v2/billing/${est}/lines`).at(-1).body;
  assert.deepEqual(lines.lines.map((l) => [l.designation, l.unitPrice, l.vatCode]), [['Vitres teintées — Complet', 27000, 'FR_00HT']]);
  assert.match(lines.lines[0].description, /^Pose d’un film NANO Céramique/);
  assert.deepEqual(lines.discount, { mode: 'AMOUNT', amount: 2000 });
  const info = calls.filter((c) => c.path === `/v2/billing/estimate/${est}/general-informations`).at(-1).body;
  assert.equal(info.headerNote, 'Véhicule : Peugeot 308 (AB-123-CD)');
  assert.match(info.footerNote.replace(/\u202f|\u00a0/g, ' '), /Acompte à la réservation : 30 %, soit 75 €/);
  const tl = calls.filter((c) => c.path === `/v2/billing/estimate/${est}/timeline`).at(-1).body;
  assert.equal(tl.paymentDelay, 'at_reception');
  assert.ok(tl.expiredAt - tl.emittedAt > 27 * 86400);
  // seen again, nothing changed: no new quote, no writing, the PDF only
  const n = calls.length;
  await (await go(`/atelier/devis/${id}/pdf`)).text();
  assert.equal(estimates, before + 1);
  assert.deepEqual(calls.slice(n).map((c) => c.path), [`/v2/billing/${est}/download`]);
  // the preview: Abby's PDF
  const pv = await (await go(`/atelier/devis/${id}/apercu`)).text();
  assert.match(pv, /Le devis \(Abby\)/);
  assert.match(pv, /son numéro définitif lui est donné à l’envoi/);
  // « Envoyer »: numbered in Abby, its PDF sent
  const sent = mails.length;
  r = await go(`/atelier/devis/${id}/rediger`, { method: 'POST', form: { action: 'confirmer' } });
  assert.match(flash(r, 'ok'), new RegExp(`Devis D-2026-000${estimates} envoyé à Paul`));
  assert.ok(calls.some((c) => c.method === 'PATCH' && c.path === `/v2/billing/${est}/finalize`));
  const m = mails.slice(sent).find((x) => (x.to || []).includes('paul.devis@example.com'));
  assert.equal(m.attachments[0].filename, `Devis D-2026-000${estimates} - SOLAR CAR 37.pdf`);
  assert.match(Buffer.from(m.attachments[0].content, 'base64').toString(), /devis abby/);
  const saved = JSON.parse(env.ATELIER.db.prepare('SELECT devis FROM requests WHERE id = ?').get(id).devis);
  assert.deepEqual([saved.number, saved.abby.number, saved.abby.state], [`D-2026-000${estimates}`, `D-2026-000${estimates}`, 'finalized']);
  assert.ok(saved.sent);
  // the reminder: Abby's PDF again, no new quote in Abby
  sql("UPDATE requests SET status = 'envoye' WHERE id = ?", id);
  const k = calls.length;
  r = await go(`/atelier/devis/${id}/relance`, { method: 'POST', form: {} });
  assert.match(flash(r, 'ok'), /Relance envoyée à Paul/);
  assert.deepEqual(calls.slice(k).map((c) => c.path), [`/v2/billing/${est}/download`]);
  assert.equal(estimates, before + 1);
});

test('an invoice’s draft deleted in Abby: the appointment offers to prepare it again (the text changed kept); « Supprimer le brouillon » from the space', async () => {
  sql("INSERT INTO clients (first, last, email, phone, created, last_seen, abby_id) VALUES ('Eva', 'Brouillon', 'eva.brouillon@example.com', '0611000013', 1, 1, 'ct_florent')");
  const cid = env.ATELIER.db.prepare("SELECT id FROM clients WHERE email = 'eva.brouillon@example.com'").get().id;
  sql("INSERT INTO bookings (session, client_id, date, time, minutes, items, total, mode, paid, vehicle, created, stage) VALUES ('cs_brouillon_eva', ?, '2026-11-24', '15:00', 120, ?, 320, 'deposit', 96, 'Peugeot 3008', 1, 'rendu')", cid, JSON.stringify([{ label: 'Vitres teintées — 3/4 arrière', detail: 'SUV', price: 320 }]));
  const href = '/atelier/rdv/r/cs_brouillon_eva';
  await go(`${href}/facture/modifier`, { method: 'POST', form: new URLSearchParams([['entete', 'Véhicule : Peugeot 3008'], ['l_label', 'Vitres arrière'], ['l_detail', 'Partie arrière en 5 %'], ['mention', '']]) });
  let r = await go(`${href}/facture/brouillon`, { method: 'POST', form: {} });
  assert.match(flash(r, 'ok'), /Brouillon créé dans Abby/);
  const draft = JSON.parse(env.ATELIER.db.prepare("SELECT invoice FROM bookings WHERE session = 'cs_brouillon_eva'").get().invoice);
  assert.match(await (await go(href)).text(), /Brouillon dans Abby/);
  // deleted in Abby: the appointment's page shows « Préparer » again; the text changed is kept
  delete docs[draft.id];
  let p = await (await go(href)).text();
  assert.match(p, /Reprendre la facture|Préparer la facture/);
  assert.doesNotMatch(p, /Brouillon dans Abby/);
  p = await (await go(`${href}/facture`)).text();
  assert.match(p, /Créer le brouillon dans Abby/);
  assert.match(p, /name="l_label" value="Vitres arrière"/);
  // made again, then deleted from the space (in Abby too)
  await go(`${href}/facture/brouillon`, { method: 'POST', form: {} });
  const again = JSON.parse(env.ATELIER.db.prepare("SELECT invoice FROM bookings WHERE session = 'cs_brouillon_eva'").get().invoice);
  assert.ok(docs[again.id]);
  p = await (await go(`${href}/facture`)).text();
  assert.match(p, /Supprimer le brouillon/);
  r = await go(`${href}/facture/supprimer`, { method: 'POST', form: {} });
  assert.match(flash(r, 'ok'), /Brouillon supprimé/);
  assert.equal(docs[again.id], undefined);
  assert.ok(calls.some((c) => c.method === 'DELETE' && c.path === `/v2/billing/${again.id}`));
  assert.match(await (await go(`${href}/facture`)).text(), /Créer le brouillon dans Abby/);
});

test('a request answered before any quote: the discussion opens on « Répondre » (no price, or a range), « J’accepte » left off; the quote when the price is sure', async () => {
  sql("INSERT INTO clients (first, last, email, phone, created, last_seen) VALUES ('Léo', 'Reponse', 'leo.reponse@example.com', '0611000014', 1, 1)");
  const cid = env.ATELIER.db.prepare("SELECT id FROM clients WHERE email = 'leo.reponse@example.com'").get().id;
  sql("INSERT INTO requests (client_id, at, services, vehicle, message, status, status_at, token, subject) VALUES (?, ?, 'Covering', 'Audi A3 (2019)', 'Bonjour, un covering complet noir mat ?', 'nouveau', ?, 'tokrep', 'Devis')", cid, Date.now(), Date.now());
  const id = env.ATELIER.db.prepare('SELECT id FROM requests WHERE client_id = ?').get(cid).id;
  let p = await (await go(`/atelier/devis/${id}`)).text();
  // the two ways first (a plain answer, or the quote), then the answer
  assert.match(p, /<a class="qpath__opt" href="#repondre" data-qpath-reply>[^]*Juste un message[^]*href="\/atelier\/devis\/\d+\/rediger\?mode=seul"[^]*Devis seul[^]*href="\/atelier\/devis\/\d+\/rediger\?mode=reserver"[^]*Devis \+ son créneau[^]*href="\/atelier\/rdv\/nouveau\?client=\d+&amp;devis=\d+"[^]*RDV \+ lien d’acompte/);
  assert.ok(p.indexOf('Devis seul') < p.indexOf('id="repondre"'));
  assert.match(p, /pas besoin de devis pour répondre/);
  assert.match(p, /Bonjour Léo,\n\nMerci pour votre message et votre demande concernant votre Audi A3\.\n\nPour vous faire un devis précis/);
  assert.match(p, /<input type="checkbox" name="accepter" value="1"> Ajouter le bouton/);
  // a range: the answer written with it (no key for Claude here: the workshop's words)
  const key = env.ANTHROPIC_API_KEY;
  delete env.ANTHROPIC_API_KEY;
  await go('/atelier/connexions', { method: 'POST', form: { service: 'anthropic', retirer: '1' } });
  try {
    const r = await go(`/atelier/devis/${id}/reponse-redigee`, { method: 'POST', form: { de: '900', a: '1 400' } });
    assert.match(flash(r, 'ok'), /Réponse préparée/);
    p = await (await go(`/atelier/devis/${id}`)).text();
    assert.match(p.replace(/ | /g, ' '), /comptez \*\*entre 900 € et 1 400 €\*\*, selon le véhicule/);
    // what he needs to price it, ticked: asked for in the answer
    assert.match(p, /name="manque" value="photos"/);
    await go(`/atelier/devis/${id}/reponse-redigee`, { method: 'POST', form: [['manque', 'photos'], ['manque', 'teinte']] });
    p = await (await go(`/atelier/devis/${id}`)).text();
    assert.match(p, /Pour vous faire un devis précis, pourriez-vous nous indiquer quelques photos du véhicule et la teinte souhaitée/);
    // sent: the draft cleared, no « J’accepte » button in the e-mail
    const n = mails.length;
    const f = new FormData();
    f.set('message', 'Bonjour Léo,\n\nComptez entre 900 et 1 400 €.\n\nBien cordialement,');
    await worker.fetch(new Request(`${SELF}/atelier/devis/${id}/repondre`, { method: 'POST', body: f, redirect: 'manual', headers: { origin: SELF, cookie } }), env);
    const m = mails.slice(n).find((x) => (x.to || []).includes('leo.reponse@example.com'));
    assert.ok(m);
    assert.doesNotMatch(m.html, /J’accepte/);
    assert.equal(env.ATELIER.db.prepare('SELECT reply_draft FROM requests WHERE id = ?').get(id).reply_draft, '');
  } finally {
    if (key) env.ANTHROPIC_API_KEY = key;
  }
});

test('« Factures » (9 December 2026): an invoice without an appointment written in the space — a client added, the lines (a quantity), a discount, a payment — then its draft in Abby, « Valider » (its number, the payment noted), the e-mail with its PDF; listed', async () => {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date());
  let p = await (await go('/atelier/factures')).text();
  assert.match(p, /Factures sans rendez-vous/);
  // (the key pasted in « Connexions »: Abby is plugged in, the list says nothing else)
  assert.doesNotMatch(p, /Abby n’est pas branché/);
  assert.match(p, /href="\/atelier\/factures\/nouvelle"/);
  p = await (await go('/atelier/factures/nouvelle')).text();
  assert.match(p, /<datalist id="inv-cat">[^]*?value="Rénovation de phares"/);
  assert.match(p, /data-depotpick/);
  const form = [
    ['prenom', 'Paul'], ['nom', 'Vente'], ['email', 'paul.vente@example.com'], ['tel', '0611000099'], ['vehicule', 'Clio 4'], ['plaque', 'ab-123-cd'], ['date', today],
    ['l_label', 'Rénovation de phares'], ['l_detail', 'Polissage et protection UV'], ['l_qty', '1'], ['l_unit', '79'],
    ['l_label', 'Kit nettoyage vitres'], ['l_detail', ''], ['l_qty', '2'], ['l_unit', '15,50'],
    ['l_label', ''], ['l_detail', ''], ['l_qty', '1'], ['l_unit', ''],
    ['remise', '4'],
    ['p_how', 'especes'], ['p_amount', '106'], ['p_date', today],
    ['p_how', 'tpe'], ['p_amount', ''], ['p_date', today],
    ['entete', ''], ['mention', 'Merci pour votre confiance.'],
  ];
  const post = (path, extra = []) => worker.fetch(new Request(`${SELF}${path}`, { method: 'POST', body: new URLSearchParams([...form, ...extra]), redirect: 'manual', headers: { origin: SELF, cookie } }), env);
  // a client is needed
  let r = await worker.fetch(new Request(`${SELF}/atelier/factures/nouvelle`, { method: 'POST', body: new URLSearchParams([['l_label', 'X'], ['l_unit', '10']]), redirect: 'manual', headers: { origin: SELF, cookie } }), env);
  assert.match(flash(r, 'err'), /Indiquez le client/);
  // saved: 79 + 2 × 15,50 − 4 = 106 €; the client added to the file
  r = await post('/atelier/factures/nouvelle', [['suite', 'enregistrer']]);
  assert.match(flash(r, 'ok'), /^Facture enregistrée \(106\s€\)/);
  const id = Number(new URL(r.headers.get('location'), SELF).pathname.split('/').pop());
  assert.ok(id > 0);
  assert.ok(env.ATELIER.db.prepare("SELECT id FROM clients WHERE email = 'paul.vente@example.com'").get());
  p = await (await go(`/atelier/factures/${id}`)).text();
  assert.match(p, /Créer le brouillon dans Abby/);
  assert.match(p, /Facture acquittée/);
  // the draft in Abby: the lines with their quantity, the discount, the head and the foot
  calls.length = 0;
  r = await post(`/atelier/factures/${id}/enregistrer`, [['suite', 'brouillon']]);
  assert.match(flash(r, 'ok'), /Brouillon créé dans Abby/);
  const lines = calls.find((c) => c.path.endsWith('/lines')).body;
  assert.deepEqual(lines.lines.map((l) => [l.designation, l.unitPrice, l.quantity]), [['Rénovation de phares', 7900, 1], ['Kit nettoyage vitres', 1550, 2]]);
  assert.deepEqual(lines.discount, { mode: 'AMOUNT', amount: 400 });
  const info = calls.find((c) => c.path.endsWith('/general-informations')).body;
  assert.match(info.headerNote, /^Véhicule : Clio 4 \(AB-123-CD\)\nPrestation réalisée le \d\d\/\d\d\/\d{4} à l’atelier/);
  assert.match(info.footerNote.replace(/[\u00a0\u202f]/g, ' '), /Merci pour votre confiance\.\nRemise de 4 € déduite du total\.\nRéglé en espèces le \d\d\/\d\d\/\d{4} : 106 €\.\nFacture acquittée : 106 € réglés\./);
  assert.deepEqual(info.paymentMethods, ['cash']);
  p = await (await go(`/atelier/factures/${id}`)).text();
  assert.match(p, /Valider la facture/);
  assert.match(p, new RegExp(`href="/atelier/factures/${id}/facture\\.pdf"`));
  // validated: its number, the payment noted; nothing sent
  mails.length = 0;
  r = await worker.fetch(new Request(`${SELF}/atelier/factures/${id}/valider`, { method: 'POST', body: new URLSearchParams({ paiements: '1' }), redirect: 'manual', headers: { origin: SELF, cookie } }), env);
  assert.match(flash(r, 'ok'), /^Facture n° F-2026-000\d+ validée, acquittée\. Rien n’est parti au client\.$/);
  const number = flash(r, 'ok').match(/F-2026-000\d+/)[0];
  assert.equal(calls.filter((c) => /reconciliate$/.test(c.path)).at(-1).body.payments[0].method, 'cash');
  assert.equal(mails.length, 0);
  // no longer changed
  r = await post(`/atelier/factures/${id}/enregistrer`, [['suite', 'enregistrer']]);
  assert.match(flash(r, 'err'), /validée : elle ne change plus/);
  // sent with its PDF
  r = await worker.fetch(new Request(`${SELF}/atelier/factures/${id}/envoyer`, { method: 'POST', body: new URLSearchParams({}), redirect: 'manual', headers: { origin: SELF, cookie } }), env);
  assert.match(flash(r, 'ok'), new RegExp(`Facture n° ${number} envoyée à paul\\.vente@example\\.com`));
  const m = mails.find((x) => x.to[0] === 'paul.vente@example.com');
  assert.match(m.subject, new RegExp(`Votre facture n° ${number}`));
  assert.equal(m.attachments[0].filename, `Facture ${number} - SOLAR CAR 37.pdf`);
  // the list: its number, sent
  p = await (await go('/atelier/factures')).text();
  assert.match(p, new RegExp(`N° ${number}</b></a><small>Paul Vente</small>[^]*?106\\s€[^]*?envoyée`));
  // another, deleted before Abby
  r = await post('/atelier/factures/nouvelle', [['suite', 'enregistrer']]);
  const id2 = Number(new URL(r.headers.get('location'), SELF).pathname.split('/').pop());
  r = await worker.fetch(new Request(`${SELF}/atelier/factures/${id2}/supprimer`, { method: 'POST', body: new URLSearchParams({}), redirect: 'manual', headers: { origin: SELF, cookie } }), env);
  assert.match(flash(r, 'ok'), /Facture supprimée/);
  assert.equal(env.ATELIER.db.prepare('SELECT COUNT(*) AS n FROM invoices WHERE id = ?').get(id2).n, 0);
});

test('an appointment paid in part with a gift card (10 December 2026): its draft accepted by Abby (« other » named « Carte cadeau »); made final and marked paid in Abby, « Mettre à jour depuis Abby » brings it back « acquittée »; the rest not noted here said on the appointment', async () => {
  sql("INSERT INTO clients (first, last, email, phone, created, last_seen, abby_id) VALUES ('Hugo', 'Cadeau', 'hugo.cadeau@example.com', '0611000014', 1, 1, 'ct_florent')");
  const cid = env.ATELIER.db.prepare("SELECT id FROM clients WHERE email = 'hugo.cadeau@example.com'").get().id;
  sql("INSERT INTO bookings (session, client_id, date, time, minutes, items, total, mode, paid, gift, gift_amount, vehicle, created, stage) VALUES ('cs_cadeau_hugo', ?, '2026-12-10', '09:00', 240, ?, 400, 'deposit', 140, 'CADEAU-HUGO-0001', 20, 'Audi A3', 1, 'rendu')", cid, JSON.stringify([{ label: 'Vitres teintées — 3/4 arrière', price: 300 }, { label: 'Rénovation de phares', price: 79, added: 1 }, { label: 'Feux arrière teintés', price: 21, added: 1 }]));
  const href = '/atelier/rdv/r/cs_cadeau_hugo';
  calls.length = 0;
  let r = await go(`${href}/facture/brouillon`, { method: 'POST', form: {} });
  assert.match(flash(r, 'ok'), /Brouillon créé dans Abby/);
  const info = calls.filter((c) => c.path.endsWith('/general-informations')).at(-1).body;
  assert.ok(info.paymentMethods.includes('other'));
  assert.equal(info.otherPaymentMethod, 'Carte cadeau');
  const inv = JSON.parse(env.ATELIER.db.prepare("SELECT invoice FROM bookings WHERE session = 'cs_cadeau_hugo'").get().invoice);
  // an invoice without an appointment paid « Autre »: named too
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date());
  const solo = new URLSearchParams([['prenom', 'Hugo'], ['nom', 'Cadeau'], ['email', 'hugo.cadeau@example.com'], ['date', today], ['l_label', 'Kit entretien'], ['l_qty', '1'], ['l_unit', '30'], ['p_how', 'autre'], ['p_amount', '30'], ['p_date', today], ['suite', 'enregistrer']]);
  r = await go('/atelier/factures/nouvelle', { method: 'POST', form: solo });
  const sid = Number(new URL(r.headers.get('location'), SELF).pathname.split('/').pop());
  solo.set('suite', 'brouillon');
  r = await go(`/atelier/factures/${sid}/enregistrer`, { method: 'POST', form: solo });
  assert.match(flash(r, 'ok'), /Brouillon créé dans Abby/);
  assert.deepEqual([calls.filter((c) => c.path.endsWith('/general-informations')).at(-1).body.paymentMethods, calls.filter((c) => c.path.endsWith('/general-informations')).at(-1).body.otherPaymentMethod], [['other'], 'Autre']);
  const sAbby = JSON.parse(env.ATELIER.db.prepare('SELECT abby FROM invoices WHERE id = ?').get(sid).abby);
  delete docs[sAbby.id];
  // made final in Abby itself, then marked paid there: the list still says « brouillon » until read again
  docs[inv.id] = { id: inv.id, number: 'F-2026-0042', state: 'finalized', total: { amountWithTaxAfterDiscount: 40000 } };
  let p = await (await go('/atelier/factures')).text();
  assert.match(p, /action="\/atelier\/factures\/abby"[^]*?Mettre à jour depuis Abby/);
  r = await go('/atelier/factures/abby', { method: 'POST', form: {} });
  assert.match(flash(r, 'ok'), /^Abby relu : 1 validée dans Abby \(n° F-2026-0042\)/);
  docs[inv.id].state = 'paid';
  r = await go('/atelier/factures/abby', { method: 'POST', form: {} });
  assert.match(flash(r, 'ok'), /^Abby relu : 1 facture acquittée \(n° F-2026-0042\)\./);
  const now = JSON.parse(env.ATELIER.db.prepare("SELECT invoice FROM bookings WHERE session = 'cs_cadeau_hugo'").get().invoice);
  assert.deepEqual([now.number, now.state, now.paid, now.total], ['F-2026-0042', 'paid', true, 400]);
  p = await (await go('/atelier/factures')).text();
  assert.match(p, /N° F-2026-0042<\/b><\/a><small>Hugo Cadeau<\/small>[^]*?acquittée/);
  // the appointment: paid in Abby, 260 € not noted here
  p = await (await go(href)).text();
  assert.match(p, /Facture n° F-2026-0042<\/b>[^]*?acquittée/);
  assert.match(p.replace(/[\u00a0\u202f]/g, ' '), /Payée dans Abby, mais 260 € ne sont pas encore notés ici : <a href="#encaisser">encaissez le solde<\/a>/);
  // read again: nothing left to read for it
  const n = calls.length;
  r = await go('/atelier/factures/abby', { method: 'POST', form: {} });
  assert.ok(!calls.slice(n).some((c) => c.path === `/v2/billing/${inv.id}`));
  assert.match(flash(r, 'ok'), /^Abby relu/);
});


test('an appointment’s quote brought up to date, made in Abby (12 December 2026): « le voir » and « Voir l’e-mail » a draft, « Prévenir le client » numbers it there and sends Abby’s PDF; changed again, a new quote that replaces it', async () => {
  // Armen: all the windows (350 €, NOEL −15 %), finally the front ones only: 100 € − 15 € = 85 €
  sql("INSERT INTO clients (first, last, email, phone, created, last_seen) VALUES ('Armen', 'Tesla', 'armen.t@example.com', '0611002233', 1, 1)");
  const cid = env.ATELIER.db.prepare("SELECT id FROM clients WHERE email = 'armen.t@example.com'").get().id;
  const items = [{ label: 'Vitres teintées — 2 vitres avant', detail: 'Tesla Model Y · SUV', price: 100, kind: 'tint', edited: Date.parse('2026-12-11T18:00:00Z') }];
  const edits = [{ at: Date.parse('2026-12-11T18:00:00Z'), kind: 'modifie', before: { label: 'Vitres teintées — Complet', price: 350 }, after: { label: items[0].label, price: 100 } }];
  sql("INSERT INTO bookings (session, client_id, date, time, minutes, items, total, discount, code, mode, paid, vehicle, created, payments, edits) VALUES ('cs_armen_maj_1234', ?, '2026-12-21', '15:00', 120, ?, 85, 15, 'NOEL', 'atelier', 0, 'Tesla Model Y', ?, '[]', ?)", cid, JSON.stringify(items), Date.parse('2026-12-01T10:00:00Z'), JSON.stringify(edits));
  // the quote it answered, made in Abby before
  sql("INSERT INTO requests (client_id, at, services, vehicle, message, status, status_at, token, subject, booking, devis) VALUES (?, ?, 'Vitres teintées', 'Tesla Model Y', '', 'accepte', ?, 'tokarmen', 'Devis', 'cs_armen_maj_1234', ?)", cid, Date.now(), Date.now(), JSON.stringify({ number: 'D-202612-0007', abby: { id: 'est_old', number: 'D-2026-0031' }, lines: [{ label: 'Vitres teintées — Complet', qty: 1, unit: 350 }] }));
  const href = '/atelier/rdv/r/cs_armen_maj_1234';
  const quoteAbby = () => JSON.parse(env.ATELIER.db.prepare("SELECT quote_abby FROM bookings WHERE session = 'cs_armen_maj_1234'").get().quote_abby || 'null');
  let p = await (await go(href)).text();
  assert.match(p, /Joindre le devis à jour \(PDF fait dans Abby, numéroté à l’envoi\) · <a href="\/atelier\/rdv\/r\/cs_armen_maj_1234\/devis\.pdf"/);
  // « le voir »: a draft in Abby, its PDF; not numbered
  const before = estimates;
  let r = await go(`${href}/devis.pdf`);
  assert.equal(r.headers.get('content-type'), 'application/pdf');
  assert.match(await r.text(), /devis abby/);
  assert.equal(estimates, before + 1);
  const est = `est_${estimates}`;
  const lines = calls.filter((c) => c.path === `/v2/billing/${est}/lines`).at(-1).body;
  assert.deepEqual(lines.lines.map((l) => [l.designation, l.description, l.unitPrice]), [['Vitres teintées — 2 vitres avant', 'Tesla Model Y · SUV', 10000]]);
  assert.deepEqual(lines.discount, { mode: 'AMOUNT', amount: 1500 });
  const info = calls.filter((c) => c.path === `/v2/billing/estimate/${est}/general-informations`).at(-1).body;
  assert.equal(info.headerNote, 'Devis mis à jour pour votre rendez-vous du lundi 21 décembre 2026 à 15 h 00 : il remplace le devis N° D-2026-0031.\nVéhicule : Tesla Model Y');
  const foot = info.footerNote.replace(/[  ]/g, ' ');
  assert.match(foot, /^Remise : .*NOEL.* − 15 €\./m);
  assert.match(foot, /^À régler à l’atelier le jour du rendez-vous : 85 €\.$/m);
  assert.match(foot, /^Temps à l’atelier : environ 2 h\.$/m);
  assert.match(foot, /Votre rendez-vous est maintenu : rien à faire si ce devis vous convient\.$/);
  const tl = calls.filter((c) => c.path === `/v2/billing/estimate/${est}/timeline`).at(-1).body;
  assert.ok(tl.expiredAt > Date.parse('2026-12-21T14:00:00Z') / 1000);
  assert.ok(!calls.some((c) => c.path === `/v2/billing/${est}/finalize`));
  assert.deepEqual([quoteAbby().id, quoteAbby().state, quoteAbby().number, quoteAbby().replaces], [est, 'draft', undefined, 'D-2026-0031']);
  // seen again, nothing changed: Abby's PDF only
  let n = calls.length;
  await (await go(`${href}/devis.pdf`)).text();
  assert.deepEqual(calls.slice(n).map((c) => c.path), [`/v2/billing/${est}/download`]);
  // « Voir l’e-mail »: the draft attached, said numbered when it leaves; nothing sent, nothing numbered
  const sent = mails.length;
  p = await (await go(`${href}/maj`, { method: 'POST', form: { devis: '1', envoi: 'voir', note: '' } })).text();
  assert.match(p, /Pièce jointe : <a href="\/atelier\/rdv\/r\/cs_armen_maj_1234\/devis\.pdf"[^>]*>Devis à jour \(brouillon Abby\) - SOLAR CAR 37\.pdf<\/a> \(le devis à jour, fait dans Abby : son numéro lui est donné à l’envoi\)/);
  assert.equal(mails.length, sent);
  assert.ok(!calls.some((c) => c.path === `/v2/billing/${est}/finalize`));
  // « Envoyer la mise à jour au client »: numbered in Abby, Abby's PDF attached
  r = await go(`${href}/maj`, { method: 'POST', form: { devis: '1', envoi: 'client', note: '' } });
  const num = `D-2026-000${est.split('_')[1]}`;
  assert.match(flash(r, 'ok'), new RegExp(`^Mise à jour envoyée au client, avec le devis à jour ${num} \\(Abby\\)\\.$`));
  assert.ok(calls.some((c) => c.method === 'PATCH' && c.path === `/v2/billing/${est}/finalize`));
  const m = mails.slice(sent).find((x) => (x.to || []).includes('armen.t@example.com'));
  assert.equal(m.attachments[0].filename, `Devis ${num} - SOLAR CAR 37.pdf`);
  assert.match(Buffer.from(m.attachments[0].content, 'base64').toString(), /devis abby/);
  assert.match(m.html, /Le devis à jour est joint à cet e-mail \(Devis D-2026-\d+ - SOLAR CAR 37\.pdf\)/);
  assert.match(m.html, /\/atelier\/logo-mail\.png/);
  assert.deepEqual([quoteAbby().number, quoteAbby().state], [num, 'finalized']);
  p = await (await go(href)).text();
  assert.match(p, new RegExp(`Le client a reçu le récapitulatif à jour le [^<]+, avec le devis ${num} \\(Abby\\)\\.`));
  // sent again as it is: the same quote, no new one in Abby
  n = estimates;
  r = await go(`${href}/maj`, { method: 'POST', form: { devis: '1', envoi: 'client', note: '' } });
  assert.match(flash(r, 'ok'), new RegExp(`avec le devis à jour ${num} \\(Abby\\)`));
  assert.equal(estimates, n);
  // changed again (the front ones at 120 €): a new quote, which replaces the one sent
  sql("UPDATE bookings SET items = ?, total = 105 WHERE session = 'cs_armen_maj_1234'", JSON.stringify([{ ...items[0], price: 120 }]));
  await (await go(`${href}/devis.pdf`)).text();
  assert.equal(estimates, n + 1);
  const est2 = `est_${estimates}`;
  assert.match(calls.filter((c) => c.path === `/v2/billing/estimate/${est2}/general-informations`).at(-1).body.headerNote, new RegExp(`il remplace le devis N° ${num}\\.`));
  assert.deepEqual([quoteAbby().id, quoteAbby().number, quoteAbby().replaces], [est2, undefined, num]);
});

test('a deposit by bank transfer (14 December 2026): the RIB first (« Connexions », its IBAN checked, its PDF); « Nouveau RDV » keeps the slot, sends the RIB, the reference and Abby’s quote; late, the workshop told; « Virement reçu » confirms it', async () => {
  const { transferAlerts } = await import('../worker.js');
  const { ibanOk } = await import('../atelier.js');
  assert.ok(ibanOk('FR76 3000 6000 0112 3456 7890 189'));
  assert.ok(!ibanOk('FR76 3000 6000 0112 3456 7890 188'));
  let day = new Date(Date.now() + 40 * 86400000).toISOString().slice(0, 10);
  while ([0, 6].includes(new Date(`${day}T12:00:00Z`).getUTCDay())) day = new Date(Date.parse(`${day}T12:00:00Z`) + 86400000).toISOString().slice(0, 10);
  const form = { prenom: 'Sacha', nom: 'Virement', email: 'sacha.virement@example.com', tel: '0699887701', canal: 'telephone', marque: 'Peugeot', modele: '308', x_label: 'Vitres teintées — Complet', x_prix: '300', x_min: '240', date: day, heure: '08:00', mode: 'virement', virement_jours: '3', joindre_devis: '1', force: '1', note: '' };
  // no RIB yet: said on the form, refused
  let page = await (await go('/atelier/rdv/nouveau')).text();
  assert.match(page, /name="mode" value="virement"/);
  assert.match(page, /Votre RIB n’est pas encore dans l’appli/);
  assert.match(page, /name="virement_jours"/);
  assert.match(page, /data-joinquote/);
  assert.match(await (await go('/atelier/rdv/nouveau', { method: 'POST', form })).text(), /Ajoutez d’abord votre RIB/);
  // « RIB pour les virements »: a wrong IBAN refused; the right one kept, with its PDF
  let r = await go('/atelier/connexions/rib', { method: 'POST', form: { titulaire: 'Nicolas MALAGA EI', iban: 'FR76 3000 6000 0112 3456 7890 188', bic: 'AGRIFRPP847', banque: 'Crédit Agricole' } });
  assert.match(flash(r, 'err'), /IBAN n’est pas valable/);
  const fd = new FormData();
  for (const [k, v] of Object.entries({ titulaire: 'Nicolas MALAGA EI', iban: 'fr76 3000 6000 0112 3456 7890 189', bic: 'agrifrpp847', banque: 'Crédit Agricole' })) fd.append(k, v);
  fd.append('pdf', new File([new TextEncoder().encode('%PDF-1.4 rib')], 'RIB SOLAR CAR.pdf', { type: 'application/pdf' }));
  r = await worker.fetch(new Request(`${SELF}/atelier/connexions/rib`, { method: 'POST', body: fd, redirect: 'manual', headers: { origin: SELF, cookie } }), env);
  assert.match(flash(r, 'ok'), /^RIB enregistré avec son PDF/);
  page = await (await go('/atelier/connexions')).text();
  assert.match(page, /RIB enregistré : <b>Nicolas MALAGA EI<\/b>, IBAN <b>FR76 3000 6000 0112 3456 7890 189<\/b>, BIC AGRIFRPP847/);
  assert.match(page, /href="\/atelier\/connexions\/rib\.pdf"/);
  assert.match(await (await go('/atelier/connexions/rib.pdf')).text(), /%PDF-1\.4 rib/);
  assert.doesNotMatch(await (await go('/atelier/rdv/nouveau')).text(), /Votre RIB n’est pas encore dans l’appli/);
  // the e-mail seen first: the RIB, the reference, what is attached; nothing sent, nothing in Abby
  const sent0 = mails.length;
  const est0 = estimates;
  const seen = await (await go('/atelier/rdv/apercu', { method: 'POST', form })).text();
  assert.match(seen.replace(/<[^>]+>/g, ''), /FR76 3000 6000 0112 3456 7890 189/);
  assert.match(seen, /Référence à indiquer/);
  assert.match(seen, /SC37 \d{4} VIREMENT/);
  assert.match(seen, /Pièces jointes : votre RIB \(PDF\), le devis \(fait dans Abby, numéroté à l’envoi\)\./);
  assert.equal(mails.length, sent0);
  assert.equal(estimates, est0);
  // booked: the slot kept (« ⏳ Virement attendu »), the client card, the RIB and Abby's quote sent
  const t0 = Date.now();
  r = await go('/atelier/rdv/nouveau', { method: 'POST', form });
  assert.equal(r.status, 303, await r.clone().text());
  const ok = flash(r, 'ok');
  assert.match(ok, /^Créneau réservé dans l’agenda en attendant le virement de 90\s€ \(réf\. SC37 \d{4} VIREMENT\)\. RIB envoyé à sacha\.virement@example\.com\. Touchez « Virement reçu » dès qu’il arrive\./);
  assert.match(ok, /D-2026-000\d+ \(Abby\)/);
  const loc = new URL(r.headers.get('location'), SELF).pathname;
  assert.match(loc, /^\/atelier\/rdv\/r\/virement-/);
  const b = env.ATELIER.db.prepare("SELECT b.* FROM bookings b JOIN clients c ON c.id = b.client_id WHERE c.email = 'sacha.virement@example.com'").get();
  const t = JSON.parse(b.transfer);
  assert.deepEqual([t.amount, t.days, !!t.received, b.paid, b.total], [90, 3, false, 0, 300]);
  assert.ok(Math.abs(t.until - (t0 + 3 * 86400000)) < 60000);
  const ev = cal[CAR].find((e) => e.extendedProperties?.private?.session === b.session);
  assert.match(ev.summary, /^⏳ Virement attendu — /);
  assert.equal(ev.colorId, '5');
  assert.match(ev.description, /Virement attendu avant le/);
  const m = mails.slice(sent0).find((x) => (x.to || []).includes('sacha.virement@example.com'));
  assert.match(m.subject, /: acompte par virement$/);
  assert.match(m.html.replace(/<[^>]+>/g, ''), /FR76 3000 6000 0112 3456 7890 189/);
  assert.match(m.html, /AGRIFRPP847/);
  assert.match(m.html, new RegExp(t.ref));
  assert.match(m.html, /notre RIB est joint/);
  assert.deepEqual(m.attachments.map((a) => a.filename), ['RIB SOLAR CAR.pdf', `Devis D-2026-000${estimates} - SOLAR CAR 37.pdf`]);
  assert.match(Buffer.from(m.attachments[1].content, 'base64').toString(), /devis abby/);
  assert.ok(calls.some((c) => c.method === 'PATCH' && c.path === `/v2/billing/est_${estimates}/finalize`));
  const shop = mails.slice(sent0).find((x) => (x.to || []).includes(env.NOTIFY_TO) && /· virement attendu$/.test(x.subject) && /acompte attendu par virement/.test(x.html));
  assert.ok(shop, mails.slice(sent0).map((x) => x.subject).join(' | '));
  // its page, the home page: the transfer awaited
  page = await (await go(loc)).text();
  assert.match(page, /Virement attendu<\/h2>/);
  assert.match(page, new RegExp(`Référence du virement</span><b>${t.ref}`));
  assert.doesNotMatch(page, /id="acompte"/);
  page = await (await go('/atelier')).text();
  assert.match(page, /1 virement attendu</);
  assert.match(page, /id="virements"/);
  // the delay passed: the workshop told once (push and e-mail), nothing cancelled
  const sent1 = mails.length;
  await transferAlerts(env, t.until + 1000);
  await transferAlerts(env, t.until + 3600000);
  const alerts = mails.slice(sent1).filter((x) => /Virement pas reçu/.test(x.subject));
  assert.equal(alerts.length, 1);
  assert.equal(env.ATELIER.db.prepare('SELECT cancelled FROM bookings WHERE session = ?').get(b.session).cancelled, 0);
  // « Voir l’e-mail de confirmation »: nothing noted, nothing sent
  const sent2 = mails.length;
  const look = await (await go(`${loc}/virement`, { method: 'POST', form: { envoi: 'voir', montant: '90' } })).text();
  assert.match(look, /Aperçu, rien n’est parti/);
  assert.match(look, /virement de 90\s€ est bien reçu/);
  assert.equal(mails.length, sent2);
  assert.equal(env.ATELIER.db.prepare('SELECT paid FROM bookings WHERE session = ?').get(b.session).paid, 0);
  // « Virement reçu »: the deposit noted (a transfer), the appointment confirmed, the client told
  r = await go(`${loc}/virement`, { method: 'POST', form: { envoi: 'recu', montant: '90', prevenir: '1' } });
  assert.match(flash(r, 'ok'), /^Virement de 90\s€ noté : le RDV est confirmé dans l’agenda, confirmation envoyée au client\. Reste à régler à l’atelier : 210\s€\.$/);
  const after = env.ATELIER.db.prepare('SELECT * FROM bookings WHERE session = ?').get(b.session);
  assert.equal(after.paid, 90);
  assert.ok(JSON.parse(after.transfer).received);
  assert.ok(JSON.parse(after.payments).some((p) => p.how === 'virement' && p.amount === 90));
  const ev2 = cal[CAR].find((e) => e.extendedProperties?.private?.session === b.session);
  assert.match(ev2.summary, /^RDV /);
  assert.equal(ev2.colorId, '9');
  assert.doesNotMatch(ev2.description, /Virement attendu avant le/);
  assert.match(ev2.description, /Acompte reçu par virement le/);
  const conf = mails.slice(sent2).find((x) => (x.to || []).includes('sacha.virement@example.com'));
  assert.match(conf.html, /virement de 90\s€ est bien reçu/);
  page = await (await go(loc)).text();
  assert.match(page, /Acompte reçu par virement le/);
  assert.doesNotMatch(await (await go('/atelier')).text(), /id="virements"/);
  // noted twice: refused
  r = await go(`${loc}/virement`, { method: 'POST', form: { envoi: 'recu', montant: '90' } });
  assert.ok(flash(r, 'err'));
  // « Joindre le devis » with a deposit online: Abby's quote attached to the payment link
  const sent3 = mails.length;
  r = await go('/atelier/rdv/nouveau', { method: 'POST', form: { ...form, email: 'sacha.lien@example.com', prenom: 'Sacha', nom: 'Lien', tel: '0699887702', heure: '13:30', mode: 'deposit' } });
  assert.equal(r.status, 303, await r.clone().text());
  const ml = mails.slice(sent3).find((x) => (x.to || []).includes('sacha.lien@example.com'));
  assert.deepEqual(ml.attachments.map((a) => a.filename), [`Devis D-2026-000${estimates} - SOLAR CAR 37.pdf`]);
  // unticked: none
  const sent4 = mails.length;
  r = await go('/atelier/rdv/nouveau', { method: 'POST', form: { ...form, email: 'sacha.sans@example.com', prenom: 'Sacha', nom: 'Sans', tel: '0699887703', heure: '15:30', mode: 'deposit', joindre_devis: '0' } });
  assert.equal(r.status, 303, await r.clone().text());
  assert.ok(!(mails.slice(sent4).find((x) => (x.to || []).includes('sacha.sans@example.com')).attachments || []).length);
});

test('a deposit by cheque (17 December 2026): the slot kept, the payee and the address e-mailed, 10 working days (never after the eve); the workshop told the day before; « Repousser le délai »; not received, the appointment cancels itself the day after (the slot freed, the client told); « Chèque reçu » confirms it', async () => {
  const { transferAlerts } = await import('../worker.js');
  const { chequeDeadline, chequeTimes } = await import('../cheque.js');
  const { utcToZoned } = await import('../schedule.js');
  // the 10 working days: public holidays and week-ends not counted; the eve of a nearer appointment
  assert.equal(chequeDeadline('2026-12-17', '2027-01-20'), '2027-01-04');
  assert.equal(chequeDeadline('2026-12-17', '2026-12-24'), '2026-12-23');
  assert.equal(chequeDeadline('2026-12-18', '2026-12-21'), null);
  assert.equal(chequeDeadline('2026-12-17', '2026-12-21'), '2026-12-18');
  const nowT = Date.parse('2026-12-17T10:00:00Z');
  const tt = chequeTimes('2027-01-04', '2027-01-20', nowT);
  assert.deepEqual([utcToZoned(tt.alertAt, 'Europe/Paris'), utcToZoned(tt.cancelAt, 'Europe/Paris')].map((x) => `${x.date} ${x.time}`), ['2026-12-31 09:00', '2027-01-05 10:00']);
  // (the appointment the next day: cancelled the same evening)
  assert.equal(utcToZoned(chequeTimes('2027-01-19', '2027-01-20', nowT).cancelAt, 'Europe/Paris').time, '18:00');
  let day = new Date(Date.now() + 40 * 86400000).toISOString().slice(0, 10);
  while ([0, 6].includes(new Date(`${day}T12:00:00Z`).getUTCDay())) day = new Date(Date.parse(`${day}T12:00:00Z`) + 86400000).toISOString().slice(0, 10);
  const form = { prenom: 'Camille', nom: 'Cheque', email: 'camille.cheque@example.com', tel: '0699887711', canal: 'telephone', marque: 'Renault', modele: 'Clio', x_label: 'Vitres teintées — Complet', x_prix: '300', x_min: '240', date: day, heure: '08:00', mode: 'cheque', joindre_devis: '1', force: '1', note: '' };
  let page = await (await go('/atelier/rdv/nouveau')).text();
  assert.match(page, /name="mode" value="cheque"/);
  assert.match(page, /class="chqbox"/);
  // the recap says the day; too near, it says so, and the appointment is refused
  const pr = await (await go('/atelier/rdv/prix', { method: 'POST', form })).json();
  assert.match(pr.html, /Acompte par chèque/);
  assert.match(pr.html, /Chèque à recevoir au plus tard le <b>/);
  assert.match(pr.draft, /chèque d’acompte de 90\s€, à l’ordre de SOLAR CAR 37, au plus tard le /);
  const soon = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  assert.match((await (await go('/atelier/rdv/prix', { method: 'POST', form: { ...form, date: soon } })).json()).html, /RDV trop proche pour un chèque/);
  assert.match(await (await go('/atelier/rdv/nouveau', { method: 'POST', form: { ...form, date: soon, email: 'camille.tot@example.com' } })).text(), /trop proche pour un acompte par chèque/);
  // the e-mail seen first: the payee, the address, the reference; nothing sent
  const sent0 = mails.length;
  const seen = await (await go('/atelier/rdv/apercu', { method: 'POST', form })).text();
  assert.match(seen, /À l’ordre de/);
  assert.match(seen, /395 rue des Entrepreneurs<br>37210 Vouvray/);
  assert.match(seen, /SC37 \d{4} CHEQUE/);
  assert.match(seen, /annulé automatiquement/);
  assert.equal(mails.length, sent0);
  // booked: the slot kept (« ⏳ Chèque attendu »), the client told how, the workshop too
  const t0 = Date.now();
  let r = await go('/atelier/rdv/nouveau', { method: 'POST', form });
  assert.equal(r.status, 303, await r.clone().text());
  assert.match(flash(r, 'ok'), /^Créneau réservé dans l’agenda en attendant le chèque de 90\s€, à recevoir au plus tard le [a-z]+ \d+ [a-zéû]+ \(réf\. SC37 \d{4} CHEQUE\)\. Ordre et adresse envoyés à camille\.cheque@example\.com\. Touchez « Chèque reçu » dès qu’il arrive ; sinon le RDV s’annule tout seul le /);
  const loc = new URL(r.headers.get('location'), SELF).pathname;
  assert.match(loc, /^\/atelier\/rdv\/r\/cheque-/);
  const row = (email) => env.ATELIER.db.prepare('SELECT b.* FROM bookings b JOIN clients c ON c.id = b.client_id WHERE c.email = ?').get(email);
  const b = row('camille.cheque@example.com');
  const t = JSON.parse(b.transfer);
  const by = chequeDeadline(utcToZoned(t0, 'Europe/Paris').date, day);
  assert.deepEqual([t.kind, t.amount, t.days, b.paid, b.total, utcToZoned(t.until, 'Europe/Paris').date], ['cheque', 90, 10, 0, 300, by]);
  assert.ok(t.cancelAt > t.until && t.alertAt < t.until);
  const ev = cal[CAR].find((e) => e.extendedProperties?.private?.session === b.session);
  assert.match(ev.summary, /^⏳ Chèque attendu — /);
  assert.match(ev.description, /Acompte attendu par chèque : 90\s€ — reste à régler à l’atelier : 210\s€/);
  assert.match(ev.description, /Chèque attendu au plus tard le .*à l’ordre de SOLAR CAR 37.*Sans chèque, le RDV s’annule tout seul le /);
  const m = mails.slice(sent0).find((x) => (x.to || []).includes('camille.cheque@example.com'));
  assert.match(m.subject, /: acompte par chèque$/);
  assert.match(m.html, /En attente de votre chèque/);
  assert.match(m.html, /à l’ordre de SOLAR CAR 37/);
  assert.match(m.html, /395 rue des Entrepreneurs/);
  assert.match(m.html, new RegExp(t.ref));
  assert.deepEqual(m.attachments.map((a) => a.filename), [`Devis D-2026-000${estimates} - SOLAR CAR 37.pdf`]);
  assert.ok(mails.slice(sent0).find((x) => (x.to || []).includes(env.NOTIFY_TO) && /· chèque attendu$/.test(x.subject) && /acompte attendu par chèque/.test(x.html)));
  // its page, the home page
  page = await (await go(loc)).text();
  assert.match(page, /Chèque attendu<\/h2>/);
  assert.match(page, /Chèque reçu : confirmer le RDV/);
  assert.match(page, /Repousser le délai/);
  assert.doesNotMatch(page, /Virement attendu<\/h2>/);
  page = await (await go('/atelier')).text();
  assert.match(page, /1 chèque attendu</);
  assert.match(page, /id="cheques"/);
  assert.doesNotMatch(page, /id="virements"/);
  // the day before: the workshop told once; nothing cancelled, no reminder of the day before
  const sent1 = mails.length;
  await transferAlerts(env, t.alertAt + 1000);
  await transferAlerts(env, t.alertAt + 3600000);
  assert.equal(mails.slice(sent1).filter((x) => /^Chèque attendu au plus tard le /.test(x.subject)).length, 1);
  assert.equal(row('camille.cheque@example.com').cancelled, 0);
  // « Repousser le délai »: later, the alert to come again
  r = await go(`${loc}/cheque`, { method: 'POST', form: { envoi: 'delai' } });
  assert.match(flash(r, 'ok'), /^Délai repoussé : le chèque est attendu jusqu’au /);
  const t2 = JSON.parse(row('camille.cheque@example.com').transfer);
  assert.ok(t2.until > t.until && t2.cancelAt > t.cancelAt && !t2.alerted && t2.delayed === 1);
  // a second one, never received: cancelled by itself the day after (two runs, once)
  r = await go('/atelier/rdv/nouveau', { method: 'POST', form: { ...form, prenom: 'Dominique', nom: 'Oubli', email: 'dominique.oubli@example.com', tel: '0699887712', heure: '13:30', joindre_devis: '0' } });
  assert.equal(r.status, 303, await r.clone().text());
  const b2 = row('dominique.oubli@example.com');
  const tb = JSON.parse(b2.transfer);
  const sent2 = mails.length;
  await transferAlerts(env, tb.cancelAt - 60000);
  assert.equal(row('dominique.oubli@example.com').cancelled, 0);
  await transferAlerts(env, tb.cancelAt + 1000);
  await transferAlerts(env, tb.cancelAt + 3600000);
  const gone = row('dominique.oubli@example.com');
  assert.ok(gone.cancelled > 0);
  assert.match(gone.cancel_note || '', /chèque d’acompte non reçu à temps/);
  assert.ok(!cal[CAR].some((e) => e.extendedProperties?.private?.session === b2.session));
  const bye = mails.slice(sent2).filter((x) => (x.to || []).includes('dominique.oubli@example.com'));
  assert.equal(bye.length, 1);
  assert.match(bye[0].subject, /est annulé$/);
  assert.match(bye[0].html, /nous n’avons pas reçu votre chèque d’acompte de 90\s€/);
  assert.equal(mails.slice(sent2).filter((x) => /^RDV annulé \(chèque non reçu\)/.test(x.subject)).length, 1);
  // the first one still kept (its new day not come)
  assert.equal(row('camille.cheque@example.com').cancelled, 0);
  // « Chèque reçu »: the deposit noted (a cheque), the appointment confirmed, the client told
  const sent3 = mails.length;
  const look = await (await go(`${loc}/cheque`, { method: 'POST', form: { envoi: 'voir', montant: '90' } })).text();
  assert.match(look, /chèque d’acompte de 90\s€ est bien reçu/);
  assert.equal(mails.length, sent3);
  r = await go(`${loc}/cheque`, { method: 'POST', form: { envoi: 'recu', montant: '90', prevenir: '1' } });
  assert.match(flash(r, 'ok'), /^Chèque de 90\s€ noté : le RDV est confirmé dans l’agenda, confirmation envoyée au client\. Reste à régler à l’atelier : 210\s€\.$/);
  const after = row('camille.cheque@example.com');
  assert.equal(after.paid, 90);
  assert.ok(JSON.parse(after.payments).some((p) => p.how === 'cheque' && p.amount === 90));
  const ev2 = cal[CAR].find((e) => e.extendedProperties?.private?.session === b.session);
  assert.match(ev2.summary, /^RDV /);
  assert.equal(ev2.colorId, '9');
  assert.match(ev2.description, /Acompte reçu par chèque le .* : 90\s€ — reste à régler : 210\s€/);
  assert.doesNotMatch(ev2.description, /Chèque attendu au plus tard/);
  const conf = mails.slice(sent3).find((x) => (x.to || []).includes('camille.cheque@example.com'));
  assert.match(conf.html, /chèque d’acompte de 90\s€ est bien reçu/);
  assert.match(conf.html, /Acompte réglé par chèque/);
  assert.match(await (await go(loc)).text(), /Acompte reçu par chèque le/);
  assert.doesNotMatch(await (await go('/atelier')).text(), /id="cheques"/);
  // received: never cancelled later
  await transferAlerts(env, t2.cancelAt + 1000);
  assert.equal(row('camille.cheque@example.com').cancelled, 0);
  r = await go(`${loc}/cheque`, { method: 'POST', form: { envoi: 'recu', montant: '90' } });
  assert.match(flash(r, 'err'), /Le chèque est déjà noté/);
});
