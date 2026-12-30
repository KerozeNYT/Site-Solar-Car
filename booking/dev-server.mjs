// The booking server on this machine, with an in-memory Google Calendar and a pretend Stripe
// payment page: try the whole booking (or test it in a browser) without any account.
//
//   node booking/dev-server.mjs                      → http://localhost:8787
//   BOOKING_API=http://localhost:8787 npm run build  → the site calls it (serve dist on :4190)
//
// A few busy hours are put in the calendars so that the slots look real. Visit statistics are kept
// in memory: http://localhost:8787/stats?cle=dev ; the workshop's space: http://localhost:8787/atelier
import fs from 'node:fs';
import http from 'node:http';
import { generateKeyPairSync, createHmac } from 'node:crypto';
import worker from './worker.js';
import { installFakes } from './test/fakes.mjs';
import { fakeStats } from './test/fake-stats.mjs';
import { fakeDO } from './test/fake-do.mjs';
import { Atelier, referralFor, db } from './store.js';
import { zonedToUtc, addDays, utcToZoned } from './schedule.js';

const PORT = Number(process.env.PORT || 8787);
const SELF = `http://localhost:${PORT}`;
const CAR = 'contact.solarcar37@gmail.com';
const HOME = 'contact.solarhome37@gmail.com';
const PERSO = 'perso@group.calendar.google.com';
const WHSEC = 'whsec_dev';
const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const env = {
  ALLOWED_ORIGINS: process.env.ALLOWED_ORIGINS || 'http://localhost:4190,http://localhost:4173,http://127.0.0.1:4190',
  CALENDAR_WRITE: CAR,
  CALENDARS_BUSY: `${CAR},${HOME},${PERSO}`,
  GOOGLE_SERVICE_ACCOUNT: JSON.stringify({ client_email: 'dev@local', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) }),
  STRIPE_SECRET_KEY: 'sk_test_dev',
  STRIPE_WEBHOOK_SECRET: WHSEC,
  STATS: fakeStats(),
  STATS_KEY: 'dev',
  ATELIER: fakeDO(Atelier, () => env),
  ATELIER_SECRET: 'dev',
  // e-mails are caught (test/fakes.mjs) and their subject printed here: the sign-in code too
  RESEND_API_KEY: 're_dev',
  // the client's e-mails too (acknowledgment of a quote request, confirmation of a booking)
  MAIL_CLIENTS: '1',
  // the quote discussions' address (here: the e-mails « received » are posted to /dev/mail-in)
  QUOTE_REPLY: 'devis@reponse.solarcar37.fr',
  NOTIFY_TO: 'atelier@local',
  SITE_URL: 'http://localhost:4190',
};
const { cal, sessions, mails } = installFakes({ CAR, HOME, PERSO }, { checkoutUrl: (id) => `${SELF}/fake-checkout/${id}` });
// the phones' push services (the app's notifications): kept here, never sent (/dev/pushes)
const pushes = [];
{
  const inner = globalThis.fetch;
  globalThis.fetch = async (input, init = {}) => {
    const url = new URL(typeof input === 'string' ? input : input.url);
    if (!/(^|\.)(fcm\.googleapis\.com|android\.googleapis\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/.test(url.host)) return inner(input, init);
    pushes.push({ endpoint: url.href, at: new Date().toISOString(), ttl: init.headers?.ttl, urgency: init.headers?.urgency, bytes: init.body?.byteLength || 0 });
    return new Response(null, { status: 201 });
  };
}
// DEV_DRAFT=1: the quote messages « written by Claude », faked here (a few seconds, the facts sent
// turned into a short message): the editor's drafting seen without a key, nothing leaves
if (process.env.DEV_DRAFT) {
  env.ANTHROPIC_API_KEY = 'sk-ant-dev';
  const inner = globalThis.fetch;
  globalThis.fetch = async (input, init = {}) => {
    const url = new URL(typeof input === 'string' ? input : input.url);
    if (url.host !== 'api.anthropic.com') return inner(input, init);
    const req = input instanceof Request ? input : new Request(input, init);
    const body = JSON.parse(await req.text());
    const f = JSON.parse(body.messages[0].content.slice(body.messages[0].content.indexOf('{')));
    const lines = f.devis.lignes.map((l) => `${l.ce_que_c_est || l.prestation} : **${l.prix}**`).join(', ');
    const text = `${f.salutation}\n\nMerci pour votre demande pour votre ${f.vehicule} ! 😊 Voici ce que nous vous proposons : ${lines}.\n\n${f.devis.temps_a_l_atelier || ''} Le devis est joint, valable un mois${f.devis.acompte_a_la_reservation ? ` ; acompte de **${f.devis.acompte_a_la_reservation}** à la réservation` : ''}.\n\nAu plaisir de vous voir à l’atelier !\n\nBien cordialement,`;
    await new Promise((r) => setTimeout(r, 2500));
    return new Response(JSON.stringify({ id: 'msg_dev', type: 'message', role: 'assistant', model: body.model, content: [{ type: 'text', text }], stop_reason: 'end_turn', stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } }), { headers: { 'content-type': 'application/json' } });
  };
}

// some busy hours over the next weeks
const TZ = 'Europe/Paris';
const at = (date, t) => new Date(zonedToUtc(date, t, TZ)).toISOString();
let d = utcToZoned(Date.now(), TZ).date;
for (let i = 0; i < 40; i++, d = addDays(d, 1)) {
  if (i % 3 === 0) cal[CAR].push({ id: `b${i}`, status: 'confirmed', summary: 'RDV client', start: { dateTime: at(d, '09:00') }, end: { dateTime: at(d, '11:30') } });
  if (i % 4 === 1) cal[HOME].push({ id: `h${i}`, status: 'confirmed', start: { dateTime: at(d, '13:00') }, end: { dateTime: at(d, '15:00') } });
  if (i % 7 === 2) cal[PERSO].push({ id: `p${i}`, status: 'confirmed', start: { dateTime: at(d, '00:00') }, end: { dateTime: at(addDays(d, 1), '00:00') } });
}

const page = (s) => `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Paiement (simulation)</title>
<style>body{font:16px system-ui;background:#f6f8fa;display:grid;place-items:center;min-height:100vh;margin:0}main{background:#fff;padding:28px;border-radius:12px;box-shadow:0 4px 24px #0002;max-width:420px}button{font:inherit;padding:12px 18px;border-radius:8px;border:0;margin-right:8px;cursor:pointer}.pay{background:#635bff;color:#fff}</style>
<main><p><b>Simulation du paiement Stripe</b> (aucun argent n’est débité)</p><p>${s.name}</p><p style="font-size:28px;margin:8px 0"><b>${(s.amount_total / 100).toFixed(2).replace('.', ',')} €</b></p>
<form method="post" action="/fake-checkout/${s.id}/pay" style="display:inline"><button class="pay" data-pay>Payer</button></form><form method="post" action="/fake-checkout/${s.id}/cancel" style="display:inline"><button>Retour</button></form></main>`;

async function webhook(type, s) {
  const payload = JSON.stringify({ type, data: { object: s } });
  const t = Math.floor(Date.now() / 1000);
  const sig = createHmac('sha256', WHSEC).update(`${t}.${payload}`).digest('hex');
  await worker.fetch(new Request(`${SELF}/api/stripe-webhook`, { method: 'POST', body: payload, headers: { 'stripe-signature': `t=${t},v1=${sig}` } }), env);
}

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, SELF);
    const m = /^\/fake-checkout\/([^/]+)(?:\/(pay|cancel))?$/.exec(url.pathname);
    if (m) {
      const s = sessions.get(m[1]);
      if (!s) return res.writeHead(404).end('session inconnue');
      if (!m[2]) return res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(page(s));
      if (m[2] === 'pay') {
        Object.assign(s, { status: 'complete', payment_status: 'paid' });
        await webhook('checkout.session.completed', s);
        return res.writeHead(303, { location: s.success_url.replace('{CHECKOUT_SESSION_ID}', s.id) }).end();
      }
      Object.assign(s, { status: 'expired' });
      await webhook('checkout.session.expired', s);
      return res.writeHead(303, { location: s.cancel_url || '/' }).end();
    }
    // the binary files the worker bundles (fonts, logo, icons): read from the disk here (Node cannot import them)
    const files = { '/stats/f/geist.woff2': ['node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2', 'font/woff2'], '/stats/f/geist-mono.woff2': ['node_modules/@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2', 'font/woff2'], '/stats/f/serif.woff2': ['node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2', 'font/woff2'], '/atelier/logo.webp': ['booking/assets/logo-clair-400.webp', 'image/webp'], '/atelier/logo.png': ['booking/assets/logo-clair-280.png', 'image/png'], '/atelier/logo-mail.png': ['booking/assets/logo-mail.png', 'image/png'], '/atelier/logo-sombre.png': ['booking/assets/logo-sombre-800.png', 'image/png'], '/atelier/icone-512.png': ['booking/assets/icone-512.png', 'image/png'], '/atelier/icone-180.png': ['booking/assets/icone-180.png', 'image/png'] };
    if (files[url.pathname]) return res.writeHead(200, { 'content-type': files[url.pathname][1] }).end(fs.readFileSync(new URL(`../${files[url.pathname][0]}`, import.meta.url)));
    // an e-mail « received » by the quote discussions' address: POST the raw message here
    if (url.pathname === '/dev/mail-in' && req.method === 'POST') {
      const raw = await new Promise((r) => {
        const parts = [];
        req.on('data', (c) => parts.push(c));
        req.on('end', () => r(Buffer.concat(parts)));
      });
      const rejected = [];
      await worker.email({ from: url.searchParams.get('from') || 'dev@local', to: env.QUOTE_REPLY, rawSize: raw.length, raw: new Response(raw).body, headers: new Headers(), setReject: (x) => rejected.push(x) }, env);
      return res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ rejected }));
    }
    // the app's « Mes documents » (docs/APPLI.md) filled with examples, for an account made in the app:
    // /dev/appli-docs?email=…
    if (url.pathname === '/dev/appli-docs') {
      const n = await appliDocs(url.searchParams.get('email') || '');
      return res.writeHead(n ? 200 : 404, { 'content-type': 'application/json' }).end(JSON.stringify({ ok: !!n }));
    }
    if (url.pathname === '/dev/calendar') return res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(cal[CAR].filter((e) => e.extendedProperties), null, 1));
    // the e-mails caught: the list (attachments as name and size), and each one as it would show
    if (url.pathname === '/dev/pushes') return res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(pushes, null, 1));
    if (url.pathname === '/dev/mails') return res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(mails.map(({ html, text, attachments, ...m }, i) => ({ n: i, ...m, attachments: (attachments || []).map((a) => ({ filename: a.filename, bytes: Math.floor((String(a.content).length * 3) / 4) })), page: `/dev/mail/${i}` })), null, 1));
    const shown = /^\/dev\/mail\/(\d+)$/.exec(url.pathname);
    if (shown && mails[shown[1]]) return res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(mails[shown[1]].html);
    const body = ['GET', 'HEAD', 'OPTIONS'].includes(req.method) ? undefined : await new Promise((r) => {
      const parts = [];
      req.on('data', (c) => parts.push(c));
      req.on('end', () => r(Buffer.concat(parts)));
    });
    const r = await worker.fetch(new Request(url, { method: req.method, headers: req.headers, body }), env);
    res.writeHead(r.status, Object.fromEntries(r.headers));
    res.end(Buffer.from(await r.arrayBuffer()));
  })
  .listen(PORT, async () => {
    console.log(`booking dev server on ${SELF}`);
    // a referral code to try on the booking page (…/reservation/?code=…)
    const demo = await referralFor(env, { owner: 'Demo', origin: 'dev' });
    console.log(`referral code to try: ${demo.code}`);
    // the planned bands (content/promos.js) are there; to see one on the site whatever its dates:
    // …/?apercu-bandeau=noel-2026 (or gta6-2026)
    const today = utcToZoned(Date.now(), TZ).date;
    await db(env, 'promo/save', { code: 'NOELTEST', label: 'Essai', percent: 15, services: ['tint', 'lights'], starts: today, ends: addDays(today, 30) });
    if (process.env.DEMO) await fillDemo();
    console.log('workshop space: http://localhost:' + PORT + '/atelier (the sign-in code is printed below)');
    let seen = 0;
    setInterval(() => {
      for (; seen < mails.length; seen++) console.log(`[mail] ${mails[seen].subject}`);
    }, 300);
  });

/**
 * DEMO=1 npm run booking:dev: the workshop's space filled with examples (quotes at every step, an
 * appointment going on now, the next ones), to see it as it is used.
 */
async function fillDemo() {
  const now = Date.now();
  const H = 3600000;
  const D = 24 * H;
  const run = (q, ...b) => env.ATELIER.db.prepare(q).run(...b);
  const people = [
    ['Léa', 'Petit', 'Mini Cooper F56', 'Ciel étoilé', 'nouveau', [['in', 25 * 60000, 'Bonjour, je voudrais un ciel étoilé avec 450 fibres et une étoile filante. Possible en décembre ?']]],
    ['Julien', 'Moreau', 'Volkswagen Golf 8 GTI', 'Vitres teintées', 'nouveau', [['in', 3 * H, 'Bonjour, 3/4 arrière en 5 % et les vitres avant en 70 %, quel tarif ?']]],
    ['Sarah', 'Benali', 'Audi A3 Sportback', 'Vitres teintées, Feux teintés', 'reponse', [['in', 3 * D, 'Bonjour, vitres arrière et feux arrière fumés svp.'], ['out', 2 * D, 'Bonjour Sarah,\n\nPour votre A3 : 3/4 arrière 220 € + feux arrière 120 €, soit 340 €.'], ['in', 40 * 60000, 'Merci ! Est-ce que vous avez une disponibilité un samedi matin ?']], 340],
    ['Thomas', 'Leroy', 'BMW X5', 'Detailing', 'envoye', [['in', 4 * D, 'Polissage + céramique sur X5 noir.'], ['out', 2 * D, 'Bonjour Thomas,\n\nVoici le devis : formule Signature céramique, 890 €.']], 890],
    ['Camille', 'Roux', 'Tesla Model 3', 'Vitres teintées', 'envoye', [['in', 12 * D, 'Bonjour, teinte complète sur Model 3 avec le toit ?'], ['out', 9 * D, 'Bonjour Camille,\n\nForfait Model 3 complet avec toit : 450 €.']], 450],
    ['Hugo', 'Lambert', 'Mercedes Classe A', 'Vitres teintées', 'envoye', [['in', 6 * D, 'Devis pour le 3/4 arrière svp'], ['out', 4 * D, 'Bonjour Hugo,\n\n3/4 arrière sur Classe A : 220 €.']], 220],
    ['Marc', 'Dubois', 'Peugeot 308 SW', 'Rénovation de phares', 'valide', [['in', 5 * D, 'Mes phares sont jaunis.'], ['out', 3 * D, 'Rénovation + céramique : 109 €.']], 109],
    ['Inès', 'Garcia', 'Renault Clio 5', 'Covering', 'sans_suite', [['in', 30 * D, 'Covering toit noir brillant ?'], ['out', 28 * D, 'Bonjour Inès, toit noir brillant : 290 €.']], 290],
  ];
  for (const [n, [first, last, vehicle, services, status, msgs, amount]] of people.entries()) {
    const email = `${first.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')}@example.com`;
    const at = now - msgs[0][1];
    const r = await db(env, 'request/add', { now: at, customer: { firstName: first, lastName: last, email, phone: `06 12 34 56 ${String(10 + n * 7)}`, vehicle, source: 'Réseaux sociaux (Instagram, Facebook…)' }, services, message: msgs[0][2] });
    const id = r.requestId;
    for (const [i, [dir, ago, text]] of msgs.entries()) run('INSERT INTO messages (request_id, at, dir, via, text) VALUES (?, ?, ?, ?, ?)', id, now - ago, dir, i === 0 ? 'site' : dir === 'out' ? 'atelier' : 'mail', text);
    const last_at = now - msgs.at(-1)[1];
    run('UPDATE requests SET status = ?, status_at = ?, amount = ?, unread = ?, last_at = ?, token = ? WHERE id = ?', status, status === 'valide' ? now - 20 * H : last_at, amount || 0, status === 'reponse' ? 1 : 0, last_at, 'd'.repeat(32), id);
    // a quote written and sent: its client books from its page (« Dernier jour » of a promotion)
    if (first === 'Camille') run('UPDATE requests SET devis = ?, token = ? WHERE id = ?', JSON.stringify({ number: `D-${id}`, sent: last_at, vehicle, minutes: 240, acompte: '30', message: msgs[1][2], lines: [{ label: 'Vitres teintées — Complet', detail: '', qty: 1, unit: 450, minutes: 240 }] }), 'c'.repeat(32), id);
    if (status === 'valide') run('INSERT INTO messages (request_id, at, dir, text) VALUES (?, ?, ?, ?)', id, now - 20 * H, 'note', 'Devis accepté par le client (bouton de l’e-mail).');
  }
  // an appointment going on now, one tomorrow, a slot held while a client pays
  const day = utcToZoned(now, TZ).date;
  const slot = (start, minutes) => ({ start: { dateTime: new Date(start).toISOString() }, end: { dateTime: new Date(start + minutes * 60000).toISOString() } });
  const book = async (session, start, minutes, items, customer) => {
    const z = utcToZoned(start, TZ);
    await db(env, 'booking/add', { now: now - 2 * D, session, date: z.date, time: z.time, minutes, items, total: items.reduce((a, i) => a + i.price, 0), paid: Math.round(items.reduce((a, i) => a + i.price, 0) * 30) / 100, mode: 'deposit', customer });
    cal[CAR].push({ id: session, status: 'confirmed', summary: `RDV ${items.map((i) => i.label.replace(' — ', ' ')).join(' + ')} — ${customer.firstName} ${customer.lastName}`, colorId: '9', ...slot(start, minutes), extendedProperties: { private: { solarcarHold: '0', session } } });
  };
  const quarter = Math.floor(now / (15 * 60000)) * 15 * 60000;
  await book('cs_demo_now', quarter - 45 * 60000, 150, [{ label: 'Vitres teintées — Complet', price: 320 }], { firstName: 'Nathan', lastName: 'Girard', email: 'nathan@example.com', phone: '06 98 76 54 32', vehicle: 'Peugeot 3008' });
  await book('cs_demo_next', zonedToUtc(addDays(day, 1), '09:00', TZ), 120, [{ label: 'Vitres teintées — 3/4 arrière', price: 270 }, { label: 'Feux teintés — Feux arrière', price: 120 }], { firstName: 'Emma', lastName: 'Fontaine', email: 'emma@example.com', phone: '06 55 44 33 22', vehicle: 'BMW Série 3' });
  await book('cs_demo_multi', zonedToUtc(addDays(day, 3), '08:00', TZ), 420, [{ label: 'Vitres teintées — 3/4 arrière', price: 220 }, { label: 'Feux teintés — Feux arrière', price: 120 }, { label: 'Covering', price: 350 }, { label: 'Feux teintés — Catadioptres et feux stop', price: 60 }], { firstName: 'Florent', lastName: 'Démo', email: 'florent@example.com', phone: '06 11 22 33 44', vehicle: 'BMW Série 1' });
  cal[CAR].push({ id: 'hold_demo', status: 'confirmed', summary: '⏳ Paiement en cours — Feux teintés Avant et arrière — Paul Martin', ...slot(zonedToUtc(addDays(day, 2), '14:00', TZ), 120), extendedProperties: { private: { solarcarHold: '1' } } });
  // SOLAR CAR Premium and gift cards (docs/CARTES.md): members at several levels, a gift waiting,
  // cards sold on the site and at the counter
  const members = [
    ['Emma', 'Fontaine', 'emma@example.com', 3],
    ['Nathan', 'Girard', 'nathan@example.com', 1],
    ['Sarah', 'Benali', 'sarah@example.com', 0],
    ['Thomas', 'Leroy', 'thomas@example.com', 5],
  ];
  for (const [i, [first, last, email, visits]] of members.entries()) {
    await db(env, 'member/join', { now: now - (60 - i * 10) * D, ref: `cs_demo_premium_${i}`, amount: 19.99, firstName: first, lastName: last, email, phone: `06 20 30 40 ${50 + i}`, source: i % 2 ? 'atelier' : 'site' });
    for (let v = 0; v < visits; v++) {
      const z = utcToZoned(now - (40 - v * 7) * D + i * H, TZ);
      await db(env, 'booking/add', { now: now - (45 - v * 7) * D, session: `cs_demo_m${i}_${v}`, date: z.date, time: '10:00', minutes: 120, items: [{ label: v % 2 ? 'Feux teintés — Feux arrière' : 'Vitres teintées — 3/4 arrière', price: v % 2 ? 108 : 243 }], total: v % 2 ? 108 : 243, discount: v % 2 ? 12 : 27, code: 'PREMIUM', codeKind: 'premium', paid: 72.9, mode: 'deposit', customer: { firstName: first, lastName: last, email } });
      // its day has come: it counts for the levels (the morning job, in real life)
      await db(env, 'member/count', { session: `cs_demo_m${i}_${v}`, ok: true, now: Date.parse(`${z.date}T07:00:00Z`) });
    }
  }
  // the gifts of the lower levels already handed over (the last one waits)
  for (const m of (await db(env, 'members/list', { now })).members) for (const g of m.pending.slice(0, -1)) await db(env, 'member/gift', { number: m.number, tier: g.tier, given: true, now });
  await db(env, 'gift/create', { now: now - 3 * D, session: 'cs_demo_gift_1', amount: 150, look: 'noel', toName: 'Chloé', sender: 'Papa et Maman', message: 'Pour ta première voiture ! Joyeux Noël.', delivery: 'destinataire', toEmail: 'chloe@example.com', sendOn: addDays(day, 37), sendTime: '19:30', buyer: { firstName: 'Philippe', lastName: 'Durand', email: 'philippe@example.com' } });
  await db(env, 'gift/create', { now: now - 9 * D, session: 'cs_demo_gift_2', amount: 100, look: 'or', toName: 'Julien', sender: 'Les collègues', delivery: 'moi', buyer: { firstName: 'Anaïs', lastName: 'Morel', email: 'anais@example.com' } });
  const sold = await db(env, 'gift/create', { now: now - 20 * D, amount: 250, paid: 250, look: 'carbone', toName: 'Karim', sender: 'Sofia', delivery: 'moi', buyer: { firstName: 'Sofia', lastName: 'Haddad', email: 'sofia@example.com' }, source: 'atelier', note: 'payée par carte au comptoir' });
  await db(env, 'gift/use', { now: now - 6 * D, code: sold.row.code, amount: 120, ref: 'demo-use', by: 'Karim', where: 'à l’atelier' });
  await db(env, 'promo/save', { now, code: 'VIP-HIVER', label: 'Offre membres hiver', percent: 20, starts: day, ends: addDays(day, 20), members: true });
  // a company with its own code (PRO-…), its convention signed: its request for a quote
  const firm = await db(env, 'pro/save', { name: 'Fleurs du Val', contact: 'Claire Dumont', email: 'claire@example.com', phone: '02 47 00 00 00', discount: '10' });
  await db(env, 'pro/code', { id: firm.id });
  await db(env, 'pro/sign', { id: firm.id, who: 'pro', name: 'Claire Dumont', image: `data:image/png;base64,${'A'.repeat(200)}` });
  const asked = await db(env, 'request/add', { now: now - 3 * H, customer: { firstName: 'Claire', lastName: 'Dumont', email: 'claire@example.com', phone: '06 00 00 00 77', vehicle: 'Renault Trafic 2022', company: 'Fleurs du Val' }, services: 'Vitres teintées', message: 'Bonjour, je voudrais teinter les vitres arrière de notre utilitaire. Merci !' });
  run('UPDATE requests SET token = ? WHERE id = ?', 'e'.repeat(32), asked.requestId);
  console.log(`  demande d’une société : /atelier/devis/${asked.requestId}`);
  // « Réseaux »: the videos of today and tomorrow, at every step
  const item = (date, slot, format, status, title) => db(env, 'social/item/save', { now, item: { date, slot, format, status, title } });
  await item(day, '10:00', 'reel', 'publie', 'BMW E36 : les vitres teintées en 60 secondes');
  await item(day, '12:00', 'reel', 'programme', 'Quiz : 5 %, 20 % ou 35 % ? Devine la teinte');
  await item(day, '18:00', 'reel', 'monte', 'Audi TT : le reflet parfait sur la lunette');
  await item(day, '', 'story', 'idee', 'La voiture du jour');
  await item(addDays(day, 1), '10:00', 'reel', 'tourne', 'Nissan Z : avant / après');
  // « Ma société »: a year of cars, the expenses, the regular ones, the stock, a deadline
  const cars = [['Vitres teintées — 3/4 arrière', 220, 150], ['Vitres teintées — Complet', 320, 210], ['Feux teintés — Feux arrière', 120, 75], ['Rénovation de phares', 109, 90], ['Covering — Toit noir brillant', 290, 300], ['Detailing — Signature céramique', 690, 480]];
  const names = ['Alice', 'Bruno', 'Chloé', 'David', 'Élodie', 'Fabien', 'Gaëlle', 'Hervé', 'Irina', 'Jules', 'Karine', 'Loïc', 'Manon', 'Noé', 'Océane', 'Pierre'];
  for (let i = 0; i < 48; i++) {
    const at = now - (4 + i * 8) * D;
    const z = utcToZoned(at, TZ);
    const [label, price, minutes] = cars[(i * 5) % cars.length];
    const session = `cs_demo_year_${i}`;
    await db(env, 'booking/add', { now: at - 9 * D, session, date: z.date, time: '09:00', minutes, items: [{ label, price }], total: price, paid: Math.round(price * 30) / 100, customer: { firstName: names[i % names.length], lastName: `Exemple ${String.fromCharCode(65 + (i % 26))}`, email: `client${i}@example.com`, phone: `06 11 22 33 ${String(10 + i)}`, vehicle: ['Audi A3', 'BMW Série 1', 'Renault Clio', 'Peugeot 208'][i % 4] } });
    // (settled at the workshop, but two of them never written down)
    if (i !== 2 && i !== 7) await db(env, 'booking/payment', { session, amount: Math.round(price * 70) / 100, how: i % 3 ? 'tpe' : 'especes', now: at }).catch(() => {});
  }
  const ago = (n) => addDays(day, -n);
  for (const [n, amount, label, supplier, cat] of [[2, 189.9, 'Rouleau film 15 %', '3M', ''], [5, 62.4, 'Gazole', 'TotalEnergies', ''], [9, 34.8, 'Lames et microfibres', '', ''], [14, 79, 'Publicité Instagram', 'Meta', 'pub'], [33, 412, 'Vinyle noir brillant', 'Hexis', 'films'], [47, 58.2, 'Gazole', 'TotalEnergies', ''], [66, 149, 'Raclettes et décapeur', '', 'outils']]) await db(env, 'gestion/expense/save', { now: now - n * D, date: ago(n), amount, label, supplier, cat });
  await db(env, 'gestion/plan/save', { label: 'Loyer de l’atelier', amount: 650, every: 'mois', starts: `${addDays(day, -150).slice(0, 8)}05`, cat: 'local', now });
  await db(env, 'gestion/plan/save', { label: 'Assurance RC pro', supplier: 'AXA', amount: 68, every: 'mois', starts: `${addDays(day, -150).slice(0, 8)}10`, now });
  await db(env, 'gestion/plan/save', { label: 'Téléphone et internet', amount: 39.99, every: 'mois', starts: `${addDays(day, -150).slice(0, 8)}15`, now });
  await db(env, 'gestion/stock/save', { name: 'Film 15 % (1,52 m)', kind: 'films', supplier: '3M', unit: 'm', qty: 18, low: 6, cost: 12.6, per_job: 2.5, now });
  await db(env, 'gestion/stock/save', { name: 'Film 5 % (1,52 m)', kind: 'films', supplier: '3M', unit: 'm', qty: 4, low: 6, cost: 12.6, per_job: 2.5, now });
  await db(env, 'gestion/stock/save', { name: 'Vernis céramique', kind: 'produits', unit: 'flacons', qty: 3, low: 1, cost: 45, now });
  await db(env, 'gestion/deadline/save', { title: 'Assurance de l’atelier : échéance du contrat', date: addDays(day, 26), every: 'an', note: 'Préavis de deux mois pour changer.', now });
  await db(env, 'gestion/settings', { set: { goals: { [day.slice(0, 4)]: 24000, [Number(day.slice(0, 4)) + 1]: 45000 } } });
  // (self-employed since a 1 September, an example: its flat amount to pay, a mixed year after it)
  const y0 = Number(day.slice(0, 4)) - (day.slice(5) < '09-01' ? 1 : 0);
  await db(env, 'gestion/settings', { set: { regime: 'ti', tiFrom: `${y0}-09-01`, owed: { [y0]: { amount: 1363, by: `${y0}-12-20`, paid: day > `${y0}-12-31` ? `${y0}-12-28` : '' } }, ti: { [y0 + 1]: { goods: 0.5 } } } });
  console.log('demo: quotes, an appointment now, the next ones, Premium members, gift cards');
}

/** /dev/appli-docs: certificates, a check-in, invoices and before/after photos for the app's client with this e-mail */
async function appliDocs(email) {
  const sql = (q, ...b) => env.ATELIER.db.prepare(q).all(...b);
  const id = sql('SELECT id FROM clients WHERE email = ?', email.trim().toLowerCase())[0]?.id;
  if (!id) return 0;
  const now = Date.now();
  const D = 86400000;
  const day = (t) => utcToZoned(t, TZ).date;
  const rear = { arriere_g: '15', arriere_d: '15', custode_g: '15', custode_d: '15', lunette: '15' };
  const add = (session, t, label, price, extra = {}) =>
    sql(
      `INSERT INTO bookings (session, client_id, date, time, minutes, items, total, mode, paid, vehicle, created, stage, cert, cert_feux, cert_phares, checkin, invoice, live) VALUES (?, ?, ?, '09:00', 120, ?, ?, 'deposit', ?, 'Audi A5 Sportback', ?, 'rendu', ?, ?, ?, ?, ?, 1)`,
      session, id, day(t), JSON.stringify([{ label, price }]), price, price, t,
      extra.cert ? JSON.stringify(extra.cert) : '', extra.feux ? JSON.stringify(extra.feux) : '', extra.phares ? JSON.stringify(extra.phares) : '',
      extra.checkin ? JSON.stringify(extra.checkin) : '', extra.invoice ? JSON.stringify(extra.invoice) : ''
    );
  const t1 = now - 9 * D;
  add(`cs_dev_vitres_${id}`, t1, 'Vitres teintées — 3/4 arrière', 270, {
    cert: { at: t1, posedOn: day(t1), plate: 'GH-512-KL', vehicle: 'Audi A5 Sportback', shades: rear },
    checkin: { at: t1 - 3600000, plate: 'GH-512-KL', checks: {} },
    invoice: { id: 'inv_dev1', number: 'F-2026-0142', total: 270, paid: true, finalizedAt: t1 + 3600000 },
  });
  // the photos: one of the site's, a little lighter « before »
  const sharp = (await import('sharp')).default;
  const file = new URL('../.cache/dev/img/realisations/audi-a7-sportback-vitres-teintees-960.webp', import.meta.url);
  const photo = fs.existsSync(file) ? sharp(fs.readFileSync(file)) : sharp({ create: { width: 960, height: 640, channels: 3, background: '#30343c' } });
  const apres = await photo.clone().jpeg({ quality: 78 }).toBuffer();
  const avant = await photo.clone().modulate({ brightness: 1.45, saturation: 0.8 }).jpeg({ quality: 78 }).toBuffer();
  sql("INSERT INTO rdv_files (session, kind, name, type, size, data, at) VALUES (?, 'avant', 'avant.jpg', 'image/jpeg', ?, ?, ?), (?, 'apres', 'apres.jpg', 'image/jpeg', ?, ?, ?)", `cs_dev_vitres_${id}`, avant.length, avant, t1, `cs_dev_vitres_${id}`, apres.length, apres, t1 + 1);
  const t2 = now - 70 * D;
  add(`cs_dev_phares_${id}`, t2, 'Rénovation de phares + PPF', 180, {
    phares: { at: t2, posedOn: day(t2), plate: 'GH-512-KL', places: { avant_g: true, avant_d: true } },
    invoice: { id: 'inv_dev2', number: 'F-2026-0098', total: 180, paid: true, finalizedAt: t2 },
  });
  const t3 = now - 40 * D;
  add(`cs_dev_feux_${id}`, t3, 'Feux teintés — Feux arrière', 120, { feux: { at: t3, places: { arriere: true }, ackAt: t3 - 3600000 } });
  return 1;
}
