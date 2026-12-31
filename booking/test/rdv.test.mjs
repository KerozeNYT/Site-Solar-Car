// An appointment taken by the workshop on the phone (« Nouveau RDV » of the space): the price of
// what is ticked, the free slots, the payment link e-mailed with the slot held, then paid (the
// same path as an online booking) or cancelled; an appointment paid on the spot, written at once.
import test from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { generateKeyPairSync, createHmac } from 'node:crypto';
import worker, { sendPlannedMails } from '../worker.js';
import { Atelier } from '../store.js';
import { zonedToUtc, addDays, utcToZoned } from '../schedule.js';
import { installFakes } from './fakes.mjs';
import { fakeDO } from './fake-do.mjs';
import { fakeStats } from './fake-stats.mjs';

const TZ = 'Europe/Paris';
const SELF = 'https://atelier.solarcar37.fr';
const CAR = 'contact.solarcar37@gmail.com';
const HOME = 'contact.solarhome37@gmail.com';
const PERSO = 'perso@group.calendar.google.com';
const WHSEC = 'whsec_test';
const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const env = {
  ALLOWED_ORIGINS: 'https://www.solarcar37.fr',
  CALENDAR_WRITE: CAR,
  CALENDARS_BUSY: `${CAR},${HOME},${PERSO}`,
  GOOGLE_SERVICE_ACCOUNT: JSON.stringify({ client_email: 'booking@x.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }), token_uri: 'https://oauth2.googleapis.com/token' }),
  STRIPE_SECRET_KEY: 'sk_test_x',
  STRIPE_WEBHOOK_SECRET: WHSEC,
  RESEND_API_KEY: 're_test',
  NOTIFY_TO: CAR,
  MAIL_FROM: 'SOLAR CAR 37 <reservation@solarcar37.fr>',
  MAIL_CLIENTS: '1',
  SITE_URL: 'https://www.solarcar37.fr',
  ATELIER_SECRET: 'secret-de-test',
  STATS: fakeStats(),
  ATELIER: fakeDO(Atelier, () => env),
};
const { cal, sessions, mails, drive } = installFakes({ CAR, HOME, PERSO });
const sql = (q, ...b) => env.ATELIER.db.prepare(q).all(...b);

let cookie = '';
const go = (path, { method = 'GET', form } = {}) => worker.fetch(new Request(`${SELF}${path}`, { method, body: form ? new URLSearchParams(form) : undefined, redirect: 'manual', headers: { origin: method === 'GET' ? undefined : SELF, cookie } }), env);
const where = (res) => new URL(res.headers.get('location'), SELF);
const hook = (event) => {
  const payload = JSON.stringify(event);
  const t = Math.floor(Date.now() / 1000);
  const v1 = createHmac('sha256', WHSEC).update(`${t}.${payload}`).digest('hex');
  return worker.fetch(new Request(`${SELF}/api/stripe-webhook`, { method: 'POST', body: payload, headers: { 'stripe-signature': `t=${t},v1=${v1}` } }), env);
};
// a Thursday two weeks ahead; HOME busy 13:00-15:00 that day
let day = utcToZoned(Date.now() + 14 * 86400000, TZ).date;
while (new Date(`${day}T12:00:00Z`).getUTCDay() !== 4) day = addDays(day, 1);
cal[HOME].push({ id: 'h1', status: 'confirmed', start: { dateTime: new Date(zonedToUtc(day, '13:00', TZ)).toISOString() }, end: { dateTime: new Date(zonedToUtc(day, '15:00', TZ)).toISOString() } });

const form = (extra = {}) => ({
  prenom: 'Kevin',
  nom: 'Durand',
  tel: '06 77 88 99 00',
  email: 'kevin@example.com',
  vehicule: 'Audi A3 Sportback',
  annee: '2021',
  plaque: 'gh-123-jk',
  vt_vehicule: 'citadine',
  vt_formule: 'full',
  pb_film: '',
  feux: '',
  x_preset: 'phares',
  x_label: '',
  x_prix: '',
  x_min: '',
  date: day,
  heure: '08:00',
  mode: 'deposit',
  canal: 'telephone',
  duree: '24',
  note: 'Merci pour votre appel !',
  ...extra,
});

test('signed in; the form, its price and the free slots of the day', async () => {
  await go('/atelier/connexion/code', { method: 'POST' });
  const code = mails.at(-1).subject.match(/(\d{6})$/)[1];
  cookie = (await go('/atelier/connexion', { method: 'POST', form: { code } })).headers.get('set-cookie').split(';')[0];
  const page = await (await go('/atelier/rdv/nouveau')).text();
  assert.match(page, /Nouveau <em>rendez-vous<\/em>/);
  assert.match(page, /Rénovation de phares/);
  // complete tint on a city car (270 €, one slot of 2 h) + headlights (79 €, 1 h 30): 349 €,
  // 3 h 30, deposit 104,70 €
  const price = await (await go('/atelier/rdv/prix', { method: 'POST', form: form() })).json();
  assert.equal(price.minutes, 210);
  assert.match(price.html, /349\s€/);
  // a Tesla Model 3, complete, its rear window whole: 420 € (+ headlights 79 €); the choice is on
  // the form, shown only for that car
  assert.match(page, /name="vt_lunette"/);
  const tesla = await (await go('/atelier/rdv/prix', { method: 'POST', form: form({ vt_vehicule: 'tesla', vt_formule: 'full', vt_lunette: 'entiere' }) })).json();
  assert.match(tesla.html, /Tesla Model 3, lunette entière/);
  assert.match(tesla.html, /499\s€/);
  assert.match(price.html, /104,70\s€/);
  // the word for the client, drafted from the form
  assert.match(price.draft, /^Bonjour Kevin,\n\nComme convenu, je vous réserve le jeudi \d+ \S+ à 8 h 00 pour votre Audi A3 Sportback \(2021\) : vitres teintées \(complet\) et rénovation de phares, soit 349\s€ au total\./);
  assert.match(price.draft, /régler l’acompte de 104,70\s€ avec le bouton ci-dessous ; le reste, 244,30\s€, se règle à l’atelier/);
  assert.match(price.draft, /La teinte se choisit ensemble à l’atelier[^]*À très vite,\nNicolas$/);
  // a month of free slots at once, as on the site
  const month = await (await go(`/atelier/creneaux?from=${utcToZoned(Date.now(), TZ).date}&days=30&minutes=210`)).json();
  assert.ok(month.days.length >= 15);
  assert.ok(month.days.find((x) => x.date === day).times.includes('08:00'));
  // 3 h 30: from 8:00, or 10:00 (over the lunch break); HOME busy 13-15 h shuts the afternoon
  const slots = await (await go(`/atelier/creneaux?date=${day}&minutes=210`)).json();
  assert.ok(slots.times.includes('08:00'));
  assert.ok(!slots.times.includes('13:00'));
  // a line on quote without its price: asked
  const unpriced = await (await go('/atelier/rdv/nouveau', { method: 'POST', form: form({ x_preset: 'ciel' }) })).text();
  assert.match(unpriced, /Tapez le prix convenu pour « Ciel étoilé »/);
  assert.match(unpriced, /value="Kevin"/);
});

test('a payment link: the slot held, the client e-mailed; paid: confirmed in the calendar, like an online booking', async () => {
  mails.length = 0;
  const res = await go('/atelier/rdv/nouveau', { method: 'POST', form: form() });
  assert.equal(res.status, 303);
  const to = where(res);
  assert.match(to.pathname, /^\/atelier\/rdv\/lien\/\d+$/);
  assert.match(to.searchParams.get('ok'), /Lien de paiement envoyé à kevin@example\.com/);
  const [link] = sql('SELECT * FROM links');
  assert.deepEqual([link.status, link.total, link.due, link.mode, link.date, link.time], ['attente', 349, 104.7, 'deposit', day, '08:00']);
  // Stripe: the deposit, the extra line in the metadata, a page open 24 h at most
  const s = sessions.get(link.session);
  assert.equal(s.amount_total, 10470);
  assert.equal(s.metadata.origin, 'atelier');
  assert.deepEqual(JSON.parse(s.metadata.extra), [{ kind: 'other', label: 'Rénovation de phares', price: 79, minutes: 90 }]);
  assert.ok(s.expires_at * 1000 - Date.now() <= 24 * 3600000);
  // the slot held in the calendar
  const hold = cal[CAR].find((e) => e.id === link.event);
  assert.match(hold.summary, /^⏳ Paiement en cours — Vitres teintées Complet \+ Rénovation de phares — Kevin Durand/);
  // the client's e-mail, with the button
  const m = mails.find((x) => x.to[0] === 'kevin@example.com');
  assert.match(m.subject, /confirmez-le en ligne/);
  assert.match(m.html, /Régler 104,70 € et confirmer/);
  assert.match(m.html, /Merci pour votre appel !/);
  assert.ok(m.html.includes(link.url));
  // the client is in the file already; the slot is no longer offered
  assert.equal(sql("SELECT plate FROM clients WHERE email = 'kevin@example.com'")[0].plate, 'GH-123-JK');
  assert.ok(!(await (await go(`/atelier/creneaux?date=${day}&minutes=60`)).json()).times.includes('08:00'));
  // a whole day (a Tesla Model 3 with its whole rear window): from 8:00 only, ending at 17:00
  const wholeDay = await (await go(`/atelier/creneaux?from=${addDays(day, 1)}&days=7&minutes=480`)).json();
  assert.ok(wholeDay.days.length && wholeDay.days.every((d) => d.times.join() === '08:00' && d.ends['08:00'] === `${d.date} 17:00`));
  // the page of the link: copy, SMS, WhatsApp
  const page = await (await go(to.pathname)).text();
  assert.match(page, /En attente du paiement/);
  assert.match(page, /wa\.me\/33677889900/);
  assert.match(page, /sms:0677889900/);
  // paid
  mails.length = 0;
  Object.assign(s, { status: 'complete', payment_status: 'paid' });
  assert.equal((await hook({ type: 'checkout.session.completed', data: { object: s } })).status, 200);
  assert.equal(sql('SELECT status FROM links')[0].status, 'paye');
  assert.equal(hold.extendedProperties.private.solarcarHold, '0');
  assert.match(hold.summary, /^RDV Vitres teintées Complet \+ Rénovation de phares — Kevin Durand/);
  // taken on the phone, said in the calendar and in the workshop's e-mail
  assert.match(hold.description, /^Rendez-vous pris le /m);
  assert.match(mails.find((x) => /^Nouveau RDV/.test(x.subject)).html, /Nouveau rendez-vous · acompte payé en ligne/);
  const [b] = sql('SELECT * FROM bookings');
  assert.deepEqual([b.total, b.paid], [349, 104.7]);
  assert.deepEqual(mails.map((x) => x.subject.split(' — ')[0]).sort(), ['Nouveau RDV', `Votre rendez-vous du ${new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${day}T12:00:00Z`)).replace(/ 1 (?=[a-zéû])/, ' 1er ')} à 8 h 00 est confirmé`].sort());
  assert.match(await (await go(to.pathname)).text(), /Payé · confirmé/);
  assert.match(await (await go('/atelier/rdv')).text(), /Pris à l’atelier/);
});

test('an appointment changed at the workshop: services added, then the client told (an optional deposit for them, paid online), a preview for the workshop first; one taken off again', async () => {
  const [b] = sql("SELECT * FROM bookings WHERE session LIKE 'cs_%'");
  const href = `/atelier/rdv/r/${b.session}`;
  // reached from the list of the appointments
  assert.ok((await (await go('/atelier/rdv')).text()).includes(href));
  assert.match(await (await go(href)).text(), /Reste à régler à l’atelier<\/span><b>244,30\s€/);
  // the front blade in gloss black, 37,50 € − 20 % = 30 €, half an hour more in the calendar; nothing sent
  mails.length = 0;
  const end0 = Date.parse(cal[CAR].find((e) => e.id === b.event).end.dateTime);
  let res = await go(`${href}/ajout`, { method: 'POST', form: { label: 'Lame avant noir brillant', prix: '37,50', remise: '20', minutes: '30', allonger: '1' } });
  assert.match(where(res).searchParams.get('ok'), /^Prestation ajoutée : total 379\s€, durée du RDV : 4 h, reste à régler à l’atelier 274,30\s€\.$/);
  // the reflectors and the brake light, 30 € net, no time
  res = await go(`${href}/ajout`, { method: 'POST', form: { label: 'Catadioptres + feu stop arrière', prix: '30' } });
  assert.match(where(res).searchParams.get('ok'), /reste à régler à l’atelier 304,30\s€/);
  assert.equal(mails.length, 0);
  const row = sql('SELECT total, paid, minutes FROM bookings WHERE session = ?', b.session)[0];
  assert.deepEqual([row.total, row.paid, row.minutes], [409, 104.7, 240]);
  const ev = cal[CAR].find((e) => e.id === b.event);
  assert.equal(Date.parse(ev.end.dateTime) - end0, 30 * 60000);
  assert.match(ev.description, /— Ajouts à l’atelier —\n• Lame avant noir brillant — 37,50\s€ − 20 % : 30 €\n• Catadioptres \+ feu stop arrière : 30 €\nNouveau total : 409 € — déjà réglé : 104,70 € — reste à régler : 304,30 €/);
  // « Prévenir le client »: 30 % of the services added offered as a deposit
  assert.match(await (await go(href)).text(), /name="montant" inputmode="decimal" value="18"/);
  // a preview first: to the workshop only, no payment page made
  const before = sessions.size;
  // « Voir l’e-mail avant l’envoi »: the client's e-mail in its own tab, nothing sent, no payment page
  res = await go(`${href}/maj`, { method: 'POST', form: { acompte: '1', montant: '18', duree: '24', note: 'Bonjour Kevin, comme vu ensemble : la lame et les catadioptres.', envoi: 'voir' } });
  const seen = await res.text();
  assert.match(seen, /Aperçu, rien n’est parti\.<\/b> À : kevin@example\.com/);
  assert.match(seen, /Bonjour Kevin, comme vu ensemble/);
  assert.doesNotMatch(seen, /\[Aperçu\]/);
  assert.equal(mails.length, 0);
  assert.equal(sessions.size, before);
  res = await go(`${href}/maj`, { method: 'POST', form: { acompte: '1', montant: '18', duree: '24', note: 'Bonjour Kevin, comme vu ensemble : la lame et les catadioptres.', envoi: 'apercu' } });
  assert.match(where(res).searchParams.get('ok'), /Aperçu envoyé à contact\.solarcar37@gmail\.com : rien n’est parti au client/);
  assert.deepEqual(mails.map((x) => x.to), [[CAR]]);
  assert.match(mails[0].subject, /^\[Aperçu\] Votre rendez-vous du/);
  assert.match(mails[0].html, /Bonjour Kevin, comme vu ensemble/);
  assert.match(mails[0].html, /Acompte demandé<\/td><td[^>]*>18 €[^]*286,30 €<\/span> après l’acompte/);
  assert.equal(sessions.size, before);
  // then to the client, with the deposit to pay online
  mails.length = 0;
  res = await go(`${href}/maj`, { method: 'POST', form: { acompte: '1', montant: '18', duree: '24', note: 'Bonjour Kevin, comme vu ensemble : la lame et les catadioptres.', envoi: 'client' } });
  assert.match(where(res).searchParams.get('ok'), /Mise à jour envoyée au client, avec l’acompte de 18\s€ à régler en ligne/);
  const sup = [...sessions.values()].at(-1);
  assert.deepEqual([sup.amount_total, sup.metadata.kind, sup.metadata.booking], [1800, 'supplement', b.session]);
  assert.match(sup.success_url, /\/api\/paiement\/merci$/);
  const m = mails.find((x) => x.to[0] === 'kevin@example.com');
  assert.match(m.subject, /récapitulatif mis à jour/);
  assert.match(m.html, /Régler l’acompte de 18 €/);
  assert.ok(m.html.includes(sup.url));
  // without the deposit: the recap only
  mails.length = 0;
  await go(`${href}/maj`, { method: 'POST', form: { envoi: 'client' } });
  assert.doesNotMatch(mails[0].html, /Acompte demandé/);
  assert.match(mails[0].html, /À régler à l’atelier<\/td><td[^>]*><span[^>]*>304,30 €/);
  // the deposit paid: added once to what is paid, the calendar follows; nothing booked twice
  Object.assign(sup, { status: 'complete', payment_status: 'paid' });
  await hook({ type: 'checkout.session.completed', data: { object: sup } });
  await hook({ type: 'checkout.session.completed', data: { object: sup } });
  assert.equal(sql('SELECT paid FROM bookings WHERE session = ?', b.session)[0].paid, 122.7);
  assert.match(cal[CAR].find((e) => e.id === b.event).description, /déjà réglé : 122,70 € — reste à régler : 286,30 €/);
  // the client told: « Prévenir le client » waits for the next change
  let page = await (await go(href)).text();
  assert.match(page, /Le client a reçu le récapitulatif à jour le/);
  assert.doesNotMatch(page, /Envoyer la mise à jour au client/);
  // the blade taken off again: the total and the calendar follow
  const items = JSON.parse(sql('SELECT items FROM bookings WHERE session = ?', b.session)[0].items);
  const blade = items.findIndex((i) => i.label === 'Lame avant noir brillant');
  res = await go(`${href}/retirer`, { method: 'POST', form: { ligne: String(blade) } });
  assert.match(where(res).searchParams.get('ok'), /^Prestation retirée : total 379\s€, durée du RDV : 3 h 30, reste à régler à l’atelier 256,30\s€\. Pensez à prévenir le client\.$/);
  assert.equal(Date.parse(cal[CAR].find((e) => e.id === b.event).end.dateTime), end0);
  assert.doesNotMatch(cal[CAR].find((e) => e.id === b.event).description, /Lame avant/);
  // something changed since the client was told: the card is back, with what was paid since
  page = await (await go(href)).text();
  assert.match(page, /Envoyer la mise à jour au client/);
  assert.match(page, /Acomptes reçus depuis : 18\s€/);
  // the thank-you page of the deposit
  assert.match(await (await worker.fetch(new Request(`${SELF}/api/paiement/merci`), env)).text(), /votre acompte est bien reçu/);
});

test('a service booked changed at the workshop (all the windows, finally the front ones only): the line, the total, the discount, the time, the calendar, then the client told', async () => {
  const [b] = sql("SELECT * FROM bookings WHERE session LIKE 'cs_%'");
  const href = `/atelier/rdv/r/${b.session}`;
  const itemsNow = () => JSON.parse(sql('SELECT items FROM bookings WHERE session = ?', b.session)[0].items);
  const avant = (n) => JSON.stringify([itemsNow()[n].label, itemsNow()[n].price]);
  const ev = () => cal[CAR].find((e) => e.id === b.event);
  const [tint, phares, cata] = itemsNow();
  assert.equal(cata.added > 0, true);
  // each line opens its form, the booking's own too
  let page = await (await go(href)).text();
  assert.match(page, /Touchez une prestation pour la modifier/);
  assert.match(page, /<details class="lineedit" id="ligne-0"><summary aria-label="Modifier Vitres teintées — Complet">/);
  assert.match(page, new RegExp(`action="${href}/modifier" data-lineform><input type="hidden" name="ligne" value="0">`));
  assert.match(page, /<option value="210" selected>3 h 30 \(actuelle\)<\/option>/);
  // the catalogue, the tint priced for this car: to replace a line, or to add one
  assert.match(page, /<label for="l0-preset">Remplacer par une prestation du catalogue<\/label><select id="l0-preset" name="preset" data-preset>/);
  assert.match(page, /<optgroup label="Vitres teintées \([^)]+\)"><option value="vitres-rear">/);
  assert.match(page, /<option value="vitres-front">Vitres teintées — 2 vitres avant · 100\s€<\/option>/);
  assert.match(page, /<label for="a-preset">Prestation du catalogue<\/label><select id="a-preset"/);
  const presets = JSON.parse(page.match(/<ul class="recap recap--edit" data-presets="([^"]+)"/)[1].replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&'));
  assert.deepEqual(presets['vitres-front'], { label: 'Vitres teintées — 2 vitres avant', detail: tint.detail, price: 100, minutes: 120, kind: 'tint' });
  assert.equal(presets['feux-rear'].kind, 'lights');
  // the windows: the front ones only, 150 €, 2 h in the calendar; nothing sent
  mails.length = 0;
  let res = await go(`${href}/modifier`, { method: 'POST', form: { ligne: '0', avant: avant(0), label: 'Vitres teintées — Avant', detail: 'Audi A3 Sportback, vitres avant seulement', prix: '150', duree: '120' } });
  const total1 = 150 + phares.price + cata.price;
  assert.equal(total1, 259);
  assert.match(where(res).searchParams.get('ok'), /^Prestation modifiée : total 259\s€, durée du RDV : 2 h, reste à régler à l’atelier 136,30\s€\. Pensez à prévenir le client\.$/);
  assert.equal(mails.length, 0);
  let row = sql('SELECT * FROM bookings WHERE session = ?', b.session)[0];
  assert.deepEqual([row.total, row.paid, row.minutes, row.discount], [total1, 122.7, 120, 0]);
  const it0 = JSON.parse(row.items)[0];
  assert.deepEqual([it0.label, it0.detail, it0.price, it0.edited > 0, it0.kind], ['Vitres teintées — Avant', 'Audi A3 Sportback, vitres avant seulement', 150, true, tint.kind]);
  assert.equal(JSON.parse(row.edits)[0].kind, 'modifie');
  assert.equal(JSON.parse(row.edits)[0].before.price, tint.price);
  // the calendar: its title, every line under the description, the change said, 8:00 to 10:00
  assert.match(ev().summary, /^RDV Vitres teintées Avant \+ Rénovation de phares — Kevin Durand/);
  assert.match(ev().description, /— Prestations modifiées à l’atelier —\n• Vitres teintées — Avant — Audi A3 Sportback, vitres avant seulement : 150 €\n• Rénovation de phares/);
  assert.match(ev().description, /• Catadioptres \+ feu stop arrière : 30 € \(ajouté le \d{2}\/\d{2}\/\d{4}\)/);
  assert.match(ev().description, /Nouveau total : [\d,]+ € — durée 2 h\nDéjà réglé : 122,70 € — reste à régler/);
  assert.match(ev().description, /Modifié le \d{2}\/\d{2}\/\d{4} : Vitres teintées — Complet — .+ → Vitres teintées — Avant — Audi A3 Sportback, vitres avant seulement \(150 €\)/);
  assert.doesNotMatch(ev().description, /— Ajouts à l’atelier —/);
  assert.equal(ev().description.match(/— Prestations modifiées à l’atelier —/g).length, 1);
  assert.equal(Date.parse(ev().end.dateTime) - Date.parse(ev().start.dateTime), 120 * 60000);
  // a form shown before the change: refused, nothing changed twice
  res = await go(`${href}/modifier`, { method: 'POST', form: { ligne: '0', avant: JSON.stringify([tint.label, tint.price]), label: 'Vitres teintées — Avant', prix: '120' } });
  assert.match(where(res).searchParams.get('err'), /Le rendez-vous a changé entre-temps/);
  assert.match(where(await go(`${href}/modifier`, { method: 'POST', form: { ligne: '0', label: 'Vitres', prix: 'abc' } })).searchParams.get('err'), /Prix à vérifier/);
  assert.match(where(await go(`${href}/modifier`, { method: 'POST', form: { ligne: '0', label: '', prix: '10' } })).searchParams.get('err'), /Écrivez le libellé/);
  // the page: the line said changed, the history; « Prévenir le client » back
  page = await (await go(href)).text();
  assert.match(page, /modifié à l’atelier le/);
  assert.match(page, /Modifié à l’atelier \(1\)/);
  assert.match(page, /Envoyer la mise à jour au client/);
  // the e-mail seen first: the services changed and added said so
  let seen = await (await go(`${href}/maj`, { method: 'POST', form: { envoi: 'voir' } })).text();
  assert.match(seen, /voici le récapitulatif de votre rendez-vous avec les prestations modifiées et ajoutées\./);
  assert.match(seen, /Vitres teintées — Avant/);
  assert.doesNotMatch(seen, /Vitres teintées — Complet/);
  assert.equal(mails.length, 0);
  // a booked service taken off (the headlights): the title follows
  res = await go(`${href}/retirer`, { method: 'POST', form: { ligne: '1', avant: avant(1) } });
  assert.match(where(res).searchParams.get('ok'), /^Prestation retirée : total 180\s€, reste à régler à l’atelier 57,30\s€\. Pensez à prévenir le client\.$/);
  assert.match(ev().summary, /^RDV Vitres teintées Avant — Kevin Durand/);
  assert.match(ev().description, /Modifié le \d{2}\/\d{2}\/\d{4} : Rénovation de phares.* retiré/);
  // the windows at 50 €: paid beyond the new total, said everywhere
  res = await go(`${href}/modifier`, { method: 'POST', form: { ligne: '0', avant: avant(0), label: 'Vitres teintées — Avant', detail: 'Audi A3 Sportback, vitres avant seulement', prix: '50' } });
  assert.match(where(res).searchParams.get('ok'), /^Prestation modifiée : total 80\s€, trop-perçu de 42,70\s€ à rendre au client\./);
  assert.match(await (await go(href)).text(), /Trop-perçu : 42,70\s€ réglés au-delà du nouveau total/);
  assert.match(ev().description, /Déjà réglé : 122,70 € — trop-perçu à rendre : 42,70 €/);
  seen = await (await go(`${href}/maj`, { method: 'POST', form: { envoi: 'voir' } })).text();
  assert.match(seen, /Trop-perçu<\/td><td[^>]*>42,70\s€, réglé avec vous à l’atelier/);
  // the last line never taken off: changed, or the appointment cancelled
  await go(`${href}/retirer`, { method: 'POST', form: { ligne: '1', avant: avant(1) } });
  assert.match(where(await go(`${href}/retirer`, { method: 'POST', form: { ligne: '0', avant: avant(0) } })).searchParams.get('err'), /C’est la seule prestation du rendez-vous/);
  // a discount: a percentage follows the price, the one typed is kept, a referral keeps its amount
  sql("UPDATE bookings SET discount = 7.5, code = 'NOEL', code_kind = 'promo', total = 42.5 WHERE session = ?", b.session);
  assert.match(await (await go(href)).text(), /name="remise" inputmode="decimal" placeholder="vide : elle suit le nouveau prix"><p class="hint"[^>]*>Code NOEL : −7,50\s€ aujourd’hui/);
  res = await go(`${href}/modifier`, { method: 'POST', form: { ligne: '0', avant: avant(0), label: 'Vitres teintées — Avant', prix: '100' } });
  assert.match(where(res).searchParams.get('ok'), /^Prestation modifiée : total 85\s€, remises recalculées : −15\s€ \(avant −7,50\s€\), trop-perçu de 37,70\s€/);
  res = await go(`${href}/modifier`, { method: 'POST', form: { ligne: '0', avant: avant(0), label: 'Vitres teintées — Avant', prix: '100', remise: '0' } });
  assert.match(where(res).searchParams.get('ok'), /^Prestation modifiée : total 100\s€, remises retirées \(avant −15\s€\)/);
  sql("UPDATE bookings SET discount = 20, code = 'MARIE-7K2QX', code_kind = 'parrainage', total = 80 WHERE session = ?", b.session);
  res = await go(`${href}/modifier`, { method: 'POST', form: { ligne: '0', avant: avant(0), label: 'Vitres teintées — Avant', prix: '60' } });
  assert.match(where(res).searchParams.get('ok'), /^Prestation modifiée : total 40\s€, trop-perçu/);
  assert.equal(sql('SELECT discount FROM bookings WHERE session = ?', b.session)[0].discount, 20);
  assert.match(where(await go(`${href}/modifier`, { method: 'POST', form: { ligne: '0', label: 'Vitres', prix: '60', remise: 'x' } })).searchParams.get('err'), /Remise à vérifier/);
  // a service added from the catalogue: its detail and its kind with it
  res = await go(`${href}/ajout`, { method: 'POST', form: { preset: 'feux-rear', label: 'Feux teintés — Feux arrière', detail: 'Covering teinté, teinte choisie à l’atelier', kind: 'lights', prix: '120' } });
  assert.match(where(res).searchParams.get('ok'), /^Prestation ajoutée : total 160\s€/);
  const lamp = itemsNow().at(-1);
  assert.deepEqual([lamp.label, lamp.detail, lamp.kind, lamp.price, lamp.added > 0], ['Feux teintés — Feux arrière', 'Covering teinté, teinte choisie à l’atelier', 'lights', 120, true]);
  // the quote brought up to date: seen first (PDF), numbered after the quote the appointment answers
  // (D-202612-0001-2), the paid kept and taken off the new total
  res = await go(`${href}/devis.pdf`);
  assert.equal(res.headers.get('content-type'), 'application/pdf');
  const pdfText = (bytes) => {
    const f = `${process.env.TMPDIR || '/tmp'}/devis-${process.pid}.pdf`;
    writeFileSync(f, Buffer.from(bytes));
    return execFileSync('pdftotext', ['-layout', f, '-']).toString();
  };
  let txt = pdfText(await res.arrayBuffer());
  assert.match(txt, /Devis mis à jour pour votre rendez-vous du \S+ \d+ \S+ \d{4} à 8 h 00 : il remplace le précédent\./);
  assert.match(txt, /N° D-202\d+-\d{4}-2/);
  assert.match(txt, /Vitres teintées — Avant/);
  assert.match(txt, /Feux teintés — Feux arrière/);
  assert.match(txt, /Parrainage \(code MARIE-7K2QX\)\s+- 20,00/);
  assert.match(txt, /Déjà réglé\s+- 122,70/);
  assert.match(txt, /Reste à payer\s+37,30/);
  assert.match(txt, /Votre rendez-vous est maintenu/);
  assert.doesNotMatch(txt, /Acompte à la réservation/);
  // « Voir l’e-mail »: the quote said attached
  seen = await (await go(`${href}/maj`, { method: 'POST', form: { envoi: 'voir', devis: '1' } })).text();
  assert.match(seen, /Pièce jointe : <a href="[^"]+\/devis\.pdf"[^>]*>Devis-D-202\d+-\d{4}-2\.pdf<\/a>/);
  assert.match(seen, /Le devis à jour est joint à cet e-mail \(Devis-D-202\d+-\d{4}-2\.pdf\)/);
  // the client told, the quote attached: the card waits for the next change, the next quote is the 3rd
  mails.length = 0;
  res = await go(`${href}/maj`, { method: 'POST', form: { envoi: 'client', devis: '1' } });
  assert.match(where(res).searchParams.get('ok'), /^Mise à jour envoyée au client, avec le devis à jour D-202\d+-\d{4}-2\.$/);
  assert.equal(mails.length, 1);
  assert.match(mails[0].subject, /récapitulatif mis à jour/);
  assert.match(mails[0].html, /avec les prestations modifiées et ajoutées\./);
  assert.match(mails[0].attachments[0].filename, /^Devis-D-202\d+-\d{4}-2\.pdf$/);
  assert.match(mails[0].attachments[0].content, /^JVBER/);
  assert.equal(JSON.parse(sql('SELECT notified FROM bookings WHERE session = ?', b.session)[0].notified).devis, 2);
  assert.match(pdfText(await (await go(`${href}/devis.pdf`)).arrayBuffer()), /N° D-202\d+-\d{4}-3/);
  assert.match(await (await go(href)).text(), /Le client a reçu le récapitulatif à jour le/);
  // a detail changed alone: something to tell again
  await go(`${href}/modifier`, { method: 'POST', form: { ligne: '0', avant: avant(0), label: 'Vitres teintées — Avant', detail: 'vitres avant, teinte 35 %', prix: '60' } });
  assert.match(await (await go(href)).text(), /Envoyer la mise à jour au client/);
});

test('a discount given by hand (an exceptional case), in % or in €: on the price, the payment, the e-mail, the calendar', async () => {
  const f = form({ heure: '10:00', date: addDays(day, 7), email: 'nina@example.com', prenom: 'Nina', tel: '06 12 34 56 02', remise: '10', remise_type: 'percent' });
  // 349 € − 10 % = 314,10 €, deposit 94,23 €
  const price = await (await go('/atelier/rdv/prix', { method: 'POST', form: f })).json();
  assert.match(price.html, /Remise<\/span><b>−34,90\s€/);
  assert.match(price.html, /314,10\s€/);
  assert.match(price.draft, /soit 314,10\s€ au total \(remise de 34,90\s€ comprise\)/);
  mails.length = 0;
  const res = await go('/atelier/rdv/nouveau', { method: 'POST', form: f });
  const id = Number(where(res).pathname.split('/').pop());
  const link = sql('SELECT * FROM links WHERE id = ?', id)[0];
  assert.deepEqual([link.total, link.due], [314.1, 94.23]);
  const s = sessions.get(link.session);
  assert.equal(s.amount_total, 9423);
  assert.deepEqual([s.metadata.discount, s.metadata.remise, s.metadata.code], ['34.9', '34.9', undefined]);
  const m = mails.find((x) => x.to[0] === 'nina@example.com');
  assert.match(m.html, /Remise<\/td><td[^>]*>−34,90 €/);
  assert.doesNotMatch(m.html, /Parrainage/);
  assert.match(cal[CAR].find((e) => e.id === link.event).description, /Remise : −34,90 €\nTotal : 314,10 €/);
  // paid: the confirmation says « Remise » too
  mails.length = 0;
  Object.assign(s, { status: 'complete', payment_status: 'paid' });
  await hook({ type: 'checkout.session.completed', data: { object: s } });
  assert.match(mails.find((x) => x.to[0] === 'nina@example.com').html, /Remise<\/td><td[^>]*>−34,90 €/);
  // in €: never more than the total
  const all = await (await go('/atelier/rdv/prix', { method: 'POST', form: form({ remise: '1000', remise_type: 'amount' }) })).json();
  assert.match(all.html, /Remise<\/span><b>−349\s€/);
});

test('a slot taken in the calendar is refused unless kept on purpose; a link cancelled frees its slot', async () => {
  const busy = await (await go('/atelier/rdv/nouveau', { method: 'POST', form: form({ heure: '13:30', email: 'lea@example.com', prenom: 'Léa', tel: '06 11 11 11 11' }) })).text();
  assert.match(busy, /chevauche un autre rendez-vous/);
  const res = await go('/atelier/rdv/nouveau', { method: 'POST', form: form({ heure: '13:30', force: '1', email: 'lea@example.com', prenom: 'Léa', tel: '06 11 11 11 11', mode: 'full', duree: '2' }) });
  const id = where(res).pathname.split('/').pop();
  const link = sql('SELECT * FROM links WHERE id = ?', Number(id))[0];
  assert.deepEqual([link.mode, link.due], ['full', 349]);
  assert.ok(sessions.get(link.session).expires_at * 1000 - Date.now() <= 2 * 3600000);
  // cancelled: confirmation asked, then the Stripe page closed and the slot freed
  assert.match(where(await go(`/atelier/rdv/lien/${id}/annuler`, { method: 'POST', form: {} })).searchParams.get('err'), /Cochez/);
  assert.equal(where(await go(`/atelier/rdv/lien/${id}/annuler`, { method: 'POST', form: { confirme: '1' } })).searchParams.get('ok'), 'Lien annulé, créneau libéré.');
  assert.equal(sql('SELECT status FROM links WHERE id = ?', Number(id))[0].status, 'annule');
  assert.equal(sessions.get(link.session).status, 'expired');
  assert.ok(!cal[CAR].some((e) => e.id === link.event));
});

test('paid on the spot: written in the calendar at once; a code that covers everything needs no payment either', async () => {
  mails.length = 0;
  const res = await go('/atelier/rdv/nouveau', { method: 'POST', form: form({ mode: 'none', canal: 'atelier', heure: '15:00', email: '', prenom: 'Marc', tel: '06 22 22 22 22', x_preset: '', vt_formule: '', feux: 'rear' }) });
  assert.match(where(res).searchParams.get('ok'), /^Rendez-vous inscrit dans l’agenda\. Devis D-\d{6}-\d{4} rédigé automatiquement \(onglet Devis\)\.$/);
  const link = sql("SELECT * FROM links WHERE status = 'confirme'")[0];
  assert.deepEqual([link.total, link.due], [120, 0]);
  const ev = cal[CAR].find((e) => e.id === link.event);
  assert.equal(ev.extendedProperties.private.solarcarHold, '0');
  assert.match(ev.description, /À régler sur place : 120\s€/);
  // taken at the counter: said so, and the workshop gets its « Nouveau RDV »
  assert.match(ev.description, /^Rendez-vous pris le /m);
  assert.equal(link.canal, 'atelier');
  assert.match(mails.find((x) => /^Nouveau RDV/.test(x.subject)).html, /Nouveau rendez-vous</);
  assert.match(await (await go('/atelier/rdv')).text(), /Marc Durand<\/b><\/a><small>Audi A3 Sportback \(2021\) · pris à l’atelier/);
  // the word for the client follows
  assert.match((await (await go('/atelier/rdv/prix', { method: 'POST', form: form({ canal: 'atelier' }) })).json()).draft, /^Bonjour Kevin,\n\nComme convenu, je vous réserve le /);
  assert.equal(sql('SELECT paid, mode FROM bookings WHERE session = ?', link.session)[0].mode, 'none');
  // no e-mail address: nothing sent to the client, the workshop only told by the space
  assert.equal(mails.filter((m) => m.to[0] !== CAR).length, 0);
  // the next morning, a gift worth more than the services: nothing to pay, confirmed without Stripe
  await (await import('../store.js')).db(env, 'promo/save', { code: 'CADEAU', label: 'Offert', amount: 500, starts: utcToZoned(Date.now(), TZ).date, ends: addDays(day, 10), services: [] });
  const gift = await go('/atelier/rdv/nouveau', { method: 'POST', form: form({ heure: '08:00', date: addDays(day, 1), code: 'cadeau', email: 'zoe@example.com', prenom: 'Zoé', tel: '06 33 33 33 33' }) });
  assert.match(where(gift).searchParams.get('ok'), /Rendez-vous inscrit dans l’agenda, confirmation envoyée au client/);
  assert.equal(sql("SELECT uses FROM promos WHERE code = 'CADEAU'")[0].uses, 1);
});

test('how it was taken: said each time (no default), an e-mail exchange followed by the e-mails; corrected afterwards on its page', async () => {
  // not ticked: asked, nothing written
  const none = await (await go('/atelier/rdv/nouveau', { method: 'POST', form: form({ canal: '', heure: '13:00', date: addDays(day, 2) }) })).text();
  assert.match(none, /Cochez comment le rendez-vous a été pris/);
  // the drafted word after an e-mail exchange
  const draft = (await (await go('/atelier/rdv/prix', { method: 'POST', form: form({ canal: 'mail' }) })).json()).draft;
  assert.match(draft, /^Bonjour Kevin,\n\nComme convenu, je vous réserve le /);
  // a link sent after an e-mail, then paid: « pris par e-mail » for the workshop, the calendar, the client
  mails.length = 0;
  const res = await go('/atelier/rdv/nouveau', { method: 'POST', form: form({ canal: 'mail', note: '', heure: '13:00', date: addDays(day, 2), prenom: 'Mathieu', nom: 'Desmoulins', email: 'mathieu@example.com', tel: '06 48 48 48 48' }) });
  const id = where(res).pathname.split('/').pop();
  const link = sql('SELECT * FROM links WHERE id = ?', Number(id))[0];
  assert.equal(link.canal, 'mail');
  assert.match(mails.find((x) => x.to[0] === 'mathieu@example.com').html, /voici votre rendez-vous à l’atelier/);
  // a booking at a distance: the 14-day withdrawal said, with the booking terms
  assert.match(mails.find((x) => x.to[0] === 'mathieu@example.com').html, /droit de rétractation de 14 jours/);
  mails.length = 0;
  const s = sessions.get(link.session);
  Object.assign(s, { status: 'complete', payment_status: 'paid' });
  assert.equal((await hook({ type: 'checkout.session.completed', data: { object: s } })).status, 200);
  assert.match(mails.find((x) => /^Nouveau RDV/.test(x.subject)).html, /Nouveau rendez-vous · acompte payé en ligne/);
  assert.match(mails.find((x) => x.to[0] === 'mathieu@example.com').html, /votre acompte de 104,70 € est bien reçu : votre rendez-vous est confirmé/);
  const ev = cal[CAR].find((e) => e.id === link.event);
  assert.match(ev.description, /^Rendez-vous pris le /m);
  // ticked wrong: corrected on its page (and in the calendar)
  const fixed = await go(`/atelier/rdv/lien/${id}/canal`, { method: 'POST', form: { canal: 'telephone' } });
  assert.match(where(fixed).searchParams.get('ok'), /Corrigé : rendez-vous pris par téléphone/);
  assert.equal(sql('SELECT canal FROM links WHERE id = ?', Number(id))[0].canal, 'telephone');
  assert.match(ev.description, /^Rendez-vous pris le /m);
  assert.match(await (await go(`/atelier/rdv/lien/${id}`)).text(), /Mathieu Desmoulins<\/h1><span class="dim">Audi A3 Sportback \(2021\) · pris par téléphone/);
});

test('a deposit paid by card at the workshop (its terminal): confirmed at once, the amount said everywhere', async () => {
  mails.length = 0;
  // the price and the word: the 30 % by default, or the amount typed
  const price = await (await go('/atelier/rdv/prix', { method: 'POST', form: form({ mode: 'tpe', canal: 'atelier', tpe: '' }) })).json();
  assert.match(price.html, /Acompte réglé au TPE<\/span><b>104,70\s€/);
  assert.match(price.draft, /Votre acompte de 104,70\s€ est bien réglé : votre rendez-vous est confirmé\. Le reste, 244,30\s€, se règle à l’atelier/);
  const res = await go('/atelier/rdv/nouveau', { method: 'POST', form: form({ mode: 'tpe', canal: 'atelier', tpe: '100', note: '', heure: '15:00', date: addDays(day, 2), force: '1', prenom: 'Léa', nom: 'Bernard', email: 'lea@example.com', tel: '06 58 58 58 58' }) });
  assert.match(where(res).searchParams.get('ok'), /Rendez-vous inscrit dans l’agenda, confirmation envoyée au client/);
  const id = where(res).pathname.split('/').pop();
  const link = sql('SELECT * FROM links WHERE id = ?', Number(id))[0];
  assert.deepEqual([link.status, link.mode, link.due], ['confirme', 'tpe', 100]);
  const [b] = sql('SELECT paid, mode FROM bookings WHERE session = ?', link.session);
  assert.deepEqual([b.paid, b.mode], [100, 'tpe']);
  const ev = cal[CAR].find((e) => e.id === link.event);
  assert.equal(ev.extendedProperties.private.solarcarHold, '0');
  assert.match(ev.description, /Acompte réglé au TPE \(CB à l’atelier\) : 100\s€ — reste à régler : 249\s€/);
  assert.match(mails.find((x) => /^Nouveau RDV/.test(x.subject)).html, /Nouveau rendez-vous · acompte réglé au TPE/);
  const client = mails.find((x) => x.to[0] === 'lea@example.com').html;
  assert.match(client, /votre rendez-vous est confirmé/);
  assert.match(client, /Acompte réglé à l’atelier<\/td><td[^>]*><span[^>]*>100\s€/);
  assert.match(client, /À régler à l’atelier<\/td><td[^>]*><span[^>]*>249\s€/);
  const page = await (await go(`/atelier/rdv/lien/${id}`)).text();
  assert.match(page, /Confirmé · acompte réglé au TPE/);
});

test('the professionals: a card with its logo, the terms, the partnership file as PDF', async () => {
  const fd = new FormData();
  for (const [k, v] of Object.entries({ name: 'Garage du Centre', siret: '123 456 789 00034', contact: 'Julien Martin', phone: '02 47 00 00 00', email: 'Contact@garage.fr', discount: '10' })) fd.set(k, v);
  const png = (await import('node:fs')).readFileSync(new URL('../assets/logo-sombre-800.png', import.meta.url));
  fd.set('logo', new File([png], 'logo.png', { type: 'image/png' }));
  const post = (path, body) => worker.fetch(new Request(`${SELF}${path}`, { method: 'POST', body, redirect: 'manual', headers: { origin: SELF, cookie } }), env);
  const res = await post('/atelier/pros/nouveau', fd);
  assert.equal(res.status, 303);
  const to = where(res);
  assert.match(to.pathname, /^\/atelier\/pros\/\d+$/);
  const [p] = sql('SELECT * FROM pros');
  assert.deepEqual([p.name, p.siret, p.email, p.logo_type], ['Garage du Centre', '12345678900034', 'contact@garage.fr', 'image/png']);
  // the same SIRET twice: its card again
  const twin = new FormData();
  twin.set('name', 'Autre');
  twin.set('siret', '12345678900034');
  assert.match(where(await post('/atelier/pros/nouveau', twin)).searchParams.get('err'), /déjà sa fiche/);
  // a logo in WebP: asked in PNG or JPG
  const webp = new FormData();
  webp.set('name', 'Garage du Centre');
  webp.set('logo', new File([new Uint8Array([1, 2, 3])], 'logo.webp', { type: 'image/webp' }));
  assert.match(where(await post(to.pathname, webp)).searchParams.get('err'), /PNG ou en JPG/);
  const list = await (await go('/atelier/pros')).text();
  assert.match(list, /Garage du Centre/);
  assert.match(list, new RegExp(`/atelier/pros/${p.id}/logo`));
  assert.equal((await go(`/atelier/pros/${p.id}/logo`)).headers.get('content-type'), 'image/png');
  const card = await (await go(to.pathname)).text();
  assert.match(card, /Préparer le dossier PDF/);
  // the terms, then the file
  await go('/atelier/pros', { method: 'POST', form: { discount: '10', volumeDiscount: '15', volumeFrom: '11', travelFrom: '2', kmRate: '0,60', film: 'Nanocéramique', filmSpecs: 'Rejet des UV : 99 %' } });
  assert.equal((await (await import('../store.js')).db(env, 'pros/terms')).terms.kmRate, '0,60');
  const pdf = await go(`/atelier/pros/${p.id}/dossier.pdf?s=vitres&s=phares`);
  assert.equal(pdf.headers.get('content-type'), 'application/pdf');
  assert.match(pdf.headers.get('content-disposition'), /Partenariat%20SOLAR%20CAR%2037%20-%20Garage%20du%20Centre\.pdf/);
  assert.equal(Buffer.from(new Uint8Array(await pdf.arrayBuffer()).slice(0, 5)).toString(), '%PDF-');
});

test('the partner\'s own space: invited, its password, the agreement signed, its code at −10 % then −15 % from the 11th of the month', async () => {
  const [p] = sql('SELECT * FROM pros');
  // the workshop makes its access
  const inv = await go(`/atelier/pros/${p.id}/invitation`, { method: 'POST', form: {} });
  assert.match(where(inv).searchParams.get('ok'), /Lien d’accès créé/);
  const { code, invite } = sql('SELECT code, invite FROM pros WHERE id = ?', p.id)[0];
  assert.match(code, /^PRO-[A-Z0-9]+$/);
  const card = await (await go(`/atelier/pros/${p.id}`)).text();
  assert.ok(card.includes(`/pro/invitation/${invite}`));
  // its code waits for the signature
  const { checkCode, db } = await import('../store.js');
  assert.equal((await checkCode(env, code)).ok, false);
  // the partner, on its phone: the password (not the same twice: asked again)
  const pro = (path, { method = 'GET', form, jar = '' } = {}) => worker.fetch(new Request(`${SELF}${path}`, { method, body: form ? new URLSearchParams(form) : undefined, redirect: 'manual', headers: { origin: SELF, cookie: jar } }), env);
  assert.match(await (await pro(`/pro/invitation/${invite}`)).text(), /Bienvenue, Garage du Centre/);
  assert.match(where(await pro(`/pro/invitation/${invite}`, { method: 'POST', form: { password: 'motdepasse1', password2: 'autre' } })).searchParams.get('err'), /pas les mêmes/);
  const made = await pro(`/pro/invitation/${invite}`, { method: 'POST', form: { password: 'motdepasse1', password2: 'motdepasse1' } });
  const jar = made.headers.get('set-cookie').split(';')[0];
  assert.match(jar, /^sc37_pro=\d+\./);
  assert.match(sql('SELECT pass FROM pros WHERE id = ?', p.id)[0].pass, /^pbkdf2\$100000\$/);
  // the link is used up; the login works with the e-mail
  assert.equal((await pro(`/pro/invitation/${invite}`)).status, 410);
  assert.match(where(await pro('/pro/connexion', { method: 'POST', form: { email: 'contact@garage.fr', password: 'faux' } })).searchParams.get('err'), /incorrect/);
  assert.ok((await pro('/pro/connexion', { method: 'POST', form: { email: 'contact@garage.fr', password: 'motdepasse1' } })).headers.get('set-cookie').startsWith('sc37_pro='));
  // before the signature: the agreement to sign, nothing else
  const first = await (await pro('/pro', { jar })).text();
  assert.match(first, /Je signe la convention/);
  assert.ok(!first.includes('Votre mois'));
  const sig = `data:image/png;base64,${'A'.repeat(200)}`;
  assert.match(where(await pro('/pro/signer', { method: 'POST', form: { name: 'Julien Martin', image: sig }, jar })).searchParams.get('ok'), /Convention signée/);
  const space = await (await pro('/pro', { jar })).text();
  assert.match(space, /Votre mois de/);
  assert.ok(space.includes(code));
  assert.match(space, /reservation\/\?code=PRO-/);
  // another partner's space is not reachable; no session, the login
  assert.equal(where(await pro('/pro')).pathname, '/pro/connexion');
  // the code: −10 %, then −15 % once 10 appointments of the month are confirmed with it
  assert.equal((await checkCode(env, code)).percent, 10);
  const month = utcToZoned(Date.now(), TZ).date.slice(0, 7);
  for (let i = 0; i < 10; i++) await db(env, 'booking/add', { session: `pro-${i}`, date: `${month}-15`, time: '08:00', items: [{ label: 'Vitres teintées' }], total: 243, code, codeKind: 'promo', mode: 'none', paid: 0, customer: { firstName: 'Julien', lastName: 'Martin', email: `client${i}@example.com` } });
  assert.equal((await checkCode(env, code)).percent, 15);
  assert.match(await (await pro('/pro', { jar })).text(), /Palier atteint/);
  // the workshop countersigns
  assert.match(where(await go(`/atelier/pros/${p.id}/signer`, { method: 'POST', form: { image: sig } })).searchParams.get('ok'), /contre-signée/);
  assert.match(await (await pro('/pro/convention', { jar })).text(), /Pour SOLAR CAR 37<\/b><img/);
});

// ------------------------------------------------------------------ a payment link answers a quote
const { db } = await import('../store.js');
const ask = async (who) => {
  const r = await worker.fetch(new Request(`${SELF}/api/demande`, { method: 'POST', body: JSON.stringify({ make: 'Tesla', model: 'Model 3', services: 'Vitres teintées', message: 'Bonjour, un devis svp', ...who }), headers: { origin: 'https://www.solarcar37.fr', 'content-type': 'text/plain;charset=UTF-8' } }), env);
  assert.equal(r.status, 204);
  return (await db(env, 'quotes/list', {})).quotes.find((q) => q.email === who.email);
};
const later = addDays(day, 14);

test('a payment link sent for a quote: « Lien de paiement envoyé », the client’s message answered; paid: « Validé », the client confirmed', async () => {
  const q = await ask({ firstName: 'Matthieu', lastName: 'Deroi', email: 'matthieu@example.com', phone: '0698700001' });
  const t0 = Date.now();
  // answered from Gmail, then the client agrees: « Réponse reçue », to read
  await db(env, 'gmail/import', { items: [{ requestId: q.id, dir: 'out', gid: 'a1', msgid: '<a1@x>', at: t0 - 9000, text: 'Bonjour, 420 € pour le complet.' }, { requestId: q.id, dir: 'in', gid: 'a2', msgid: '<a2@x>', at: t0 - 8000, text: 'Ok pour 420 €, je prends rendez-vous.' }] });
  let r = await db(env, 'quote/get', { id: q.id });
  assert.deepEqual([r.quote.status, r.quote.unread], ['reponse', 1]);
  // a client still a prospect; the quote offers the payment link, the client filled in
  const cid = r.quote.client_id;
  assert.match(await (await go(`/atelier/clients/${cid}`)).text(), /Prospect/);
  const page = await (await go(`/atelier/devis/${q.id}`)).text();
  assert.ok(page.includes(`href="/atelier/rdv/nouveau?client=${cid}&amp;devis=${q.id}"`));
  const formPage = await (await go(`/atelier/rdv/nouveau?client=${cid}&devis=${q.id}`)).text();
  assert.ok(formPage.includes(`<input type="hidden" name="devis" value="${q.id}">`));
  assert.match(formPage, /<p class="msg msg--link">[^]*?Prérempli d’après le <a href="\/atelier\/devis\/\d+">devis n°\d+<\/a>[^]*?puis envoyez : le devis passera en « Lien de paiement envoyé »/);
  assert.match(formPage, /value="matthieu@example\.com"/);
  // the link sent from « Nouveau RDV »
  const res = await go('/atelier/rdv/nouveau', { method: 'POST', form: form({ devis: String(q.id), prenom: 'Matthieu', nom: 'Deroi', email: 'matthieu@example.com', tel: '06 98 70 00 01', vehicule: 'Tesla Model 3', x_preset: '', date: later, heure: '08:00' }) });
  const linkId = Number(where(res).pathname.split('/').pop());
  r = await db(env, 'quote/get', { id: q.id });
  assert.deepEqual([r.quote.status, r.quote.unread, r.quote.link, r.quote.amount], ['lien', 0, linkId, 270]);
  const said = r.messages.at(-1);
  assert.deepEqual([said.dir, said.via], ['out', 'lien']);
  assert.match(said.text, /^Lien de paiement envoyé : acompte de 81 € pour confirmer le rendez-vous du jeudi \d+ \S+ à 8 h 00 \(Vitres teintées Complet, 270 € au total\)\. Valable jusqu’au /);
  // the list says it, not the client’s message; nothing left to do on it
  const list = await (await go('/atelier/devis')).text();
  assert.match(list, /Lien de paiement envoyé<\/span>/);
  assert.match(list, /Vous : Lien de paiement envoyé : acompte de 81 €/);
  assert.equal((await db(env, 'quotes/badge', {})).n, (await db(env, 'quotes/list', {})).quotes.filter((x) => x.unread || ['nouveau', 'reponse'].includes(x.status)).length);
  assert.ok(!(await db(env, 'quotes/list', {})).quotes.find((x) => x.id === q.id).unread);
  // the quote shows the link; the link its quote
  assert.match(await (await go(`/atelier/devis/${q.id}`)).text(), /En attente du paiement/);
  assert.match(await (await go(`/atelier/rdv/lien/${linkId}`)).text(), new RegExp(`href="/atelier/devis/${q.id}">Devis n°${q.id}`));
  // a client's e-mail read late from Gmail, written before the link: answered already
  await db(env, 'gmail/import', { items: [{ requestId: q.id, dir: 'in', gid: 'a3', msgid: '<a3@x>', at: t0 - 7000, text: 'Je suis dispo le jeudi.' }] });
  r = await db(env, 'quote/get', { id: q.id });
  assert.deepEqual([r.quote.status, r.quote.unread], ['lien', 0]);
  // paid: « Validé », said in the discussion; the client is confirmed
  const link = sql('SELECT * FROM links WHERE id = ?', linkId)[0];
  const s = sessions.get(link.session);
  Object.assign(s, { status: 'complete', payment_status: 'paid' });
  assert.equal((await hook({ type: 'checkout.session.completed', data: { object: s } })).status, 200);
  r = await db(env, 'quote/get', { id: q.id });
  assert.deepEqual([r.quote.status, r.quote.unread, r.quote.booking], ['valide', 0, link.session]);
  assert.match(r.messages.at(-1).text, /^Acompte de 81 € payé en ligne : rendez-vous confirmé pour le jeudi .+ à 8 h 00\. Devis validé\.$/);
  assert.equal(r.messages.filter((m) => m.dir === 'note' && /payé/.test(m.text)).length, 1);
  const card = await (await go(`/atelier/clients/${cid}`)).text();
  assert.match(card, /<span class="tag tag--ok">Client confirmé<\/span>/);
  assert.match(card, /Client confirmé depuis le /);
  // the client writes afterwards: to read, the quote stays validated
  await db(env, 'gmail/import', { items: [{ requestId: q.id, dir: 'in', gid: 'a4', msgid: '<a4@x>', at: Date.now() + 5000, text: 'Merci, à jeudi !' }] });
  r = await db(env, 'quote/get', { id: q.id });
  assert.deepEqual([r.quote.status, r.quote.unread], ['valide', 1]);
});

test('a link sent without going through the quote: found by the client; expired, the quote back to « Devis envoyé »; paid on the spot: « Validé » at once', async () => {
  const q = await ask({ firstName: 'Inès', lastName: 'Blanc', email: 'ines@example.com', phone: '0698700002' });
  await go('/atelier/rdv/nouveau', { method: 'POST', form: form({ prenom: 'Inès', nom: 'Blanc', email: 'ines@example.com', tel: '06 98 70 00 02', x_preset: '', date: later, heure: '14:00', mode: 'full' }) });
  let r = await db(env, 'quote/get', { id: q.id });
  assert.equal(r.quote.status, 'lien');
  assert.match(r.messages.at(-1).text, /^Lien de paiement envoyé : règlement de 270 €/);
  // Stripe closes the page unpaid: the quote is to follow up again
  const link = sql('SELECT * FROM links WHERE id = ?', r.quote.link)[0];
  assert.equal((await hook({ type: 'checkout.session.expired', data: { object: { ...sessions.get(link.session), status: 'expired' } } })).status, 200);
  r = await db(env, 'quote/get', { id: q.id });
  assert.equal(r.quote.status, 'envoye');
  assert.match(r.messages.at(-1).text, /^Lien de paiement expiré sans paiement : devis repassé en « Devis envoyé »/);
  assert.match(await (await go(`/atelier/devis/${q.id}`)).text(), /Nouveau lien/);
  // the same quote, the appointment paid on the spot: validated at once
  await go('/atelier/rdv/nouveau', { method: 'POST', form: form({ devis: String(q.id), prenom: 'Inès', nom: 'Blanc', email: 'ines@example.com', tel: '06 98 70 00 02', x_preset: '', date: addDays(later, 1), heure: '08:00', mode: 'none' }) });
  r = await db(env, 'quote/get', { id: q.id });
  assert.equal(r.quote.status, 'valide');
  assert.match(r.messages.at(-1).text, /^Rendez-vous confirmé dans l’agenda pour le vendredi .+ à 8 h 00, réglé sur place : devis validé\.$/);
  assert.equal(r.messages.filter((m) => m.dir === 'note' && /validé/.test(m.text)).length, 1);
});

test('the links sent before: said once in their quote, the paid one validated, the client’s message answered', async () => {
  const q = await ask({ firstName: 'Paul', lastName: 'Henry', email: 'paul@example.com', phone: '0698700003' });
  const now = Date.now();
  await db(env, 'gmail/import', { items: [{ requestId: q.id, dir: 'in', gid: 'p1', msgid: '<p1@x>', at: now + 1000, text: 'Ok je réserve' }] });
  // a link written as it was before (no quote tied), then paid
  env.ATELIER.db.prepare("INSERT INTO links (session, client_id, date, time, minutes, items, total, due, mode, url, expires, status, created) VALUES ('cs_old', ?, ?, '09:00', 240, ?, 357, 107.1, 'deposit', 'https://x', ?, 'paye', ?)").run(q.client_id, later, JSON.stringify([{ label: 'Vitres teintées Complet - TESLA', price: 420 }]), now + 86400000, now + 2000);
  env.ATELIER.db.prepare("DELETE FROM settings WHERE key = 'linkQuotes'").run();
  await db(env, 'quotes/list', {});
  const r = await db(env, 'quote/get', { id: q.id });
  assert.deepEqual([r.quote.status, r.quote.unread, r.quote.amount], ['valide', 0, 357]);
  assert.match(r.messages.find((m) => m.via === 'lien').text, /^Lien de paiement envoyé : acompte de 107,10 €/);
  // once
  env.ATELIER.db.prepare("DELETE FROM settings WHERE key = 'linkQuotes'").run();
  await db(env, 'quotes/list', {});
  assert.equal((await db(env, 'quote/get', { id: q.id })).messages.filter((m) => m.via === 'lien').length, 1);
});

// ------------------------------------------------------------------ the day at the workshop (21 November 2026)
test('« Ma journée »: the stages (« prêt » e-mailed), the rest taken, the check-in and the certificate as PDF, the photos, moved, cancelled, the search, the month, the review asked by hand', async () => {
  const { db } = await import('../store.js');
  const dd = addDays(day, 3);
  mails.length = 0;
  const made = await go('/atelier/rdv/nouveau', { method: 'POST', form: form({ mode: 'tpe', tpe: '81', canal: 'atelier', note: '', date: dd, heure: '08:00', force: '1', prenom: 'Hugo', nom: 'Leroy', email: 'hugo@example.com', tel: '06 71 71 71 71', vehicule: 'Peugeot 308', plaque: 'ab-123-cd', vt_formule: 'full', x_preset: '' }) });
  assert.equal(made.status, 303);
  const link = sql("SELECT * FROM links WHERE session LIKE 'atelier-%' ORDER BY id DESC LIMIT 1")[0];
  const s = link.session;
  const href = `/atelier/rdv/r/${s}`;
  // the day: the car, its stage buttons, what is left; the deposit taken at the terminal in the till
  const page = await (await go(`/atelier/ecran?date=${dd}`)).text();
  assert.match(page, /Hugo Leroy/);
  assert.match(page, /name="etape" value="pret"/);
  assert.match(page, /Encaisser 189\s€/);
  // the till of today: the deposit taken at the terminal when the appointment was made
  assert.match(await (await go('/atelier/ecran')).text(), /Hugo Leroy : 81\s€ \(Carte \(TPE\)\)/);
  // arrived, then ready: the client told
  await go(`${href}/etape`, { method: 'POST', form: { etape: 'arrive' } });
  mails.length = 0;
  const ready = await go(`${href}/etape`, { method: 'POST', form: { etape: 'pret', retour: `/atelier/ecran?date=${dd}` } });
  assert.match(where(ready).searchParams.get('ok'), /a reçu l’e-mail « votre véhicule est prêt »/);
  const rm = mails.find((m) => m.to[0] === 'hugo@example.com');
  assert.match(rm.subject, /Votre Peugeot 308 \(2021\) est prêt/);
  assert.match(rm.html, /Reste à régler : 189/);
  assert.match(rm.html, /ne les descendez pas pendant 3 à 4 jours/);
  // the rest, paid by card: what is paid follows, the car handed back
  const paid = await go(`${href}/encaisser`, { method: 'POST', form: { montant: '189', moyen: 'tpe', rendu: '1' } });
  assert.match(where(paid).searchParams.get('ok'), /tout est réglé/);
  let [bk] = sql('SELECT * FROM bookings WHERE session = ?', s);
  assert.deepEqual([bk.paid, bk.stage], [270, 'rendu']);
  assert.equal(JSON.parse(bk.payments).filter((p) => p.how === 'tpe').length, 2);
  // what was paid, line by line: the deposit taken at the terminal (30 %), then the rest at the workshop
  const recap = (await (await go(href)).text()).replace(/\s+/g, ' ');
  assert.match(recap, /Acompte réglé au TPE à la réservation \(30 %\) <small>le [^<]+<\/small><\/span><b>81\s€<\/b>/);
  assert.match(recap, /Réglé à l’atelier · carte \(tpe\) <small>le [^<]+<\/small><\/span><b>189\s€<\/b>/);
  assert.doesNotMatch(recap, /Déjà réglé en ligne/);
  // the check-in: the points, a photo, the client's signature; the PDF
  const sig = `data:image/png;base64,${(await import('node:fs')).readFileSync(new URL('../assets/icone-180.png', import.meta.url)).toString('base64')}`;
  const jpg = (await import('node:fs')).readFileSync(new URL('../assets/teinte-50.jpg', import.meta.url));
  const fd = new FormData();
  fd.set('plaque', 'ab-123-cd');
  fd.set('km', '84 250');
  fd.append('points', 'vitres_rayures');
  fd.set('notes', 'Rayure vitre arrière gauche.');
  fd.set('signataire', 'Hugo Leroy');
  fd.set('image', sig);
  fd.append('photos', new File([jpg], 'avant.jpg', { type: 'image/jpeg' }));
  const post = (path, body) => worker.fetch(new Request(`${SELF}${path}`, { method: 'POST', body, redirect: 'manual', headers: { origin: SELF, cookie } }), env);
  assert.match(where(await post(`${href}/etat`, fd)).searchParams.get('ok'), /État des lieux enregistré avec 1 photo/);
  [bk] = sql('SELECT * FROM bookings WHERE session = ?', s);
  assert.deepEqual(JSON.parse(bk.checkin).checks, ['vitres_rayures']);
  const pdf = await go(`${href}/etat.pdf`);
  assert.equal(pdf.headers.get('content-type'), 'application/pdf');
  // the certificate: the rear at 15 %, the front at 70 %; saved and sent with its PDF
  mails.length = 0;
  const cert = await go(`${href}/certificat`, { method: 'POST', form: { plaque: 'AB-123-CD', annee: '2021', v_pare_brise: '', v_avant_g: '70', v_avant_d: '70', v_arriere_g: '15', v_arriere_d: '15', v_custode_g: '15', v_custode_d: '15', v_lunette: '15', v_bidon: '5', image: sig, envoyer: '1' } });
  assert.match(where(cert).searchParams.get('ok'), /Certificat envoyé à hugo@example\.com/);
  const cm = mails.find((m) => m.to[0] === 'hugo@example.com');
  assert.equal(cm.attachments[0].filename, 'Certificat de pose SOLAR CAR 37.pdf');
  assert.equal(Buffer.from(cm.attachments[0].content, 'base64').slice(0, 5).toString(), '%PDF-');
  assert.deepEqual(JSON.parse(sql('SELECT cert FROM bookings WHERE session = ?', s)[0].cert).shades.lunette, '15');
  // the form by groups, filled from the appointment (client, car); the front darker than the law:
  // saved, but the waiver must be accepted; then the preview (the PDF, the e-mail), nothing sent
  let fp = await (await go(`${href}/certificat`)).text();
  assert.match(fp, /name="c_email" type="email" value="hugo@example\.com"/);
  assert.match(fp, /name="marque" value="Peugeot"/);
  assert.match(fp, /name="g_avant" data-front[^>]*>[^]*?<option value="70" selected>70 % · à mesurer/);
  assert.match(fp, /<option value="15">15 % · non conforme/);
  assert.match(fp, /data-waiver hidden/);
  mails.length = 0;
  const dark = { c_nom: 'Hugo Leroy', c_tel: '06 71 71 71 71', c_email: 'hugo@example.com', marque: 'Peugeot', modele: '308', annee: '2021', plaque: 'ab-123-cd', g_avant: '15', g_arriere: '5', g_custodes: '5', g_lunette: '5', g_pare_brise: 'irise', iris: 'bleu-violet', mesure: '', notes: '', suite: 'voir' };
  let r = await go(`${href}/certificat`, { method: 'POST', form: dark });
  assert.match(where(r).searchParams.get('err'), /l’avant n’est pas conforme : faites lire la décharge/);
  let c = JSON.parse(sql('SELECT cert FROM bookings WHERE session = ?', s)[0].cert);
  assert.deepEqual([c.shades.avant_g, c.shades.avant_d, c.shades.custode_d, c.shades.pare_brise, c.iris, c.vehicle, c.ackAt], ['15', '15', '5', 'irise', 'bleu-violet', 'Peugeot 308', 0]);
  fp = await (await go(`${href}/certificat`)).text();
  assert.match(fp, /class="confbox is-bad"/);
  assert.doesNotMatch(fp, /data-waiver hidden/);
  assert.match(fp, /135 €/);
  r = await go(`${href}/certificat`, { method: 'POST', form: { ...dark, ack: '1', client_image: sig } });
  assert.equal(where(r).pathname, `${href}/certificat/apercu`);
  c = JSON.parse(sql('SELECT cert FROM bookings WHERE session = ?', s)[0].cert);
  assert.ok(c.ackAt > 0 && c.clientSign.startsWith('data:image/png'));
  const prev = await go(`${href}/certificat/apercu`);
  assert.match(prev.headers.get('content-security-policy'), /frame-src 'self'/);
  const pv = await prev.text();
  assert.match(pv, /<iframe src="[^"]+\/certificat\.pdf/);
  assert.match(pv, /non conforme<\/b>, décharge incluse \(acceptée par le client\)/);
  assert.match(pv, /la décharge de responsabilité pour l’avant/);
  assert.match(pv, /name="doc" value="certificat"[^]*?data-confirm="Envoyer le certificat à hugo@example\.com \?"/);
  assert.match(await (await go(`${href}/certificat/email`)).text(), /Votre certificat de pose/);
  assert.equal(mails.length, 0);
  const pdf3 = Buffer.from(await (await go(`${href}/certificat.pdf`)).arrayBuffer());
  assert.equal(pdf3.slice(0, 5).toString(), '%PDF-');
  // « Papiers et photos »: its state, the preview; no lights booked: no lights' certificate
  const rp = await (await go(href)).text();
  assert.match(rp, /Certificat de pose — vitres teintées<\/b><small>pose du [^<]* · non conforme, décharge/);
  assert.match(rp, /href="[^"]+\/certificat\/apercu"/);
  assert.doesNotMatch(rp, /feux teintés<\/b>/);
  // sent from the preview
  const sent = await go(`${href}/envoyer`, { method: 'POST', form: { doc: 'certificat' } });
  assert.match(where(sent).searchParams.get('ok'), /Certificat envoyé à hugo@example\.com/);
  // the lights: never compliant, the waiver accepted first
  r = await go(`${href}/feux`, { method: 'POST', form: { c_nom: 'Hugo Leroy', c_email: 'hugo@example.com', marque: 'Peugeot', modele: '308', l_avant: '', l_arriere: '80', film: 'covering', suite: 'voir' } });
  assert.match(where(r).searchParams.get('err'), /les feux teintés ne sont pas conformes/);
  r = await go(`${href}/feux`, { method: 'POST', form: { c_nom: 'Hugo Leroy', c_email: 'hugo@example.com', marque: 'Peugeot', modele: '308', l_avant: '', l_arriere: '80', film: 'covering', ack: '1', suite: 'voir' } });
  assert.equal(where(r).pathname, `${href}/feux/apercu`);
  assert.match(await (await go(`${href}/feux/apercu`)).text(), /Feux teintés · posés le \d+(?:er)? \S+ \d{4} · <b class="badc">non conforme<\/b>/);
  const lp = Buffer.from(await (await go(`${href}/feux.pdf`)).arrayBuffer());
  assert.equal(lp.slice(0, 5).toString(), '%PDF-');
  mails.length = 0;
  const lsent = await go(`${href}/envoyer`, { method: 'POST', form: { doc: 'feux' } });
  assert.match(where(lsent).searchParams.get('ok'), /Certificat envoyé à hugo@example\.com/);
  assert.equal(mails.find((m) => m.to[0] === 'hugo@example.com').attachments[0].filename, 'Certificat de pose feux teintés SOLAR CAR 37.pdf');
  // a photo after
  const ap = new FormData();
  ap.set('moment', 'apres');
  ap.append('photos', new File([jpg], 'apres.jpg', { type: 'image/jpeg' }));
  assert.match(where(await post(`${href}/photos`, ap)).searchParams.get('ok'), /1 photo « après » ajoutée/);
  const rdvPage = await (await go(href)).text();
  assert.match(rdvPage, /Après <small class="dim">1<\/small>/);
  assert.match(rdvPage, /Avant <small class="dim">1<\/small>/);
  // the search: by plate (any spelling), by name, by phone
  for (const q of ['AB123CD', 'ab-123', 'leroy', '0671717171']) {
    const r = await (await go(`/atelier/recherche?json=1&q=${encodeURIComponent(q)}`)).json();
    assert.ok(r.groups.some(([t, l]) => t === 'Rendez-vous' && l.some((x) => x[1].startsWith('Hugo Leroy'))), q);
  }
  // the month on the home page; a goal
  await go('/atelier/objectif', { method: 'POST', form: { objectif: '5000' } });
  const home = await (await go('/atelier')).text();
  assert.match(home, /Chiffre de/);
  assert.match(home, /% de l’objectif de 5\s000\s€/);
  // the Google review, asked by hand
  mails.length = 0;
  assert.match(where(await go(`${href}/avis`, { method: 'POST', form: {} })).searchParams.get('ok'), /Demande d’avis Google envoyée à Hugo/);
  assert.match(mails[0].html, /g\.page\/r\/[^"]+\/review/);
  assert.ok(sql('SELECT review_at FROM bookings WHERE session = ?', s)[0].review_at > 0);
  // moved: the calendar and the client follow
  const ev0 = cal[CAR].find((e) => e.id === bk.event);
  mails.length = 0;
  const to = addDays(day, 4);
  const moved = await go(`${href}/deplacer`, { method: 'POST', form: { date: to, heure: '13:00', prevenir: '1', force: '1' } });
  assert.match(where(moved).searchParams.get('ok'), /Rendez-vous déplacé .* client prévenu par e-mail/);
  assert.equal(sql('SELECT date, time FROM bookings WHERE session = ?', s)[0].date, to);
  assert.equal(utcToZoned(Date.parse(ev0.start.dateTime), TZ).time, '13:00');
  assert.match(mails.find((m) => m.to[0] === 'hugo@example.com').subject, /Votre rendez-vous est déplacé au .* à 13 h 00/);
  // cancelled, the deposit carried over: out of the calendar, noted on the client's card, the client told
  mails.length = 0;
  const gone = await go(`${href}/annuler`, { method: 'POST', form: { acompte: 'report', prevenir: '1', confirme: '1' } });
  assert.match(where(gone).searchParams.get('ok'), /Rendez-vous annulé, client prévenu/);
  assert.ok(!cal[CAR].some((e) => e.id === bk.event));
  assert.ok(sql('SELECT cancelled FROM bookings WHERE session = ?', s)[0].cancelled > 0);
  assert.match(sql('SELECT notes FROM clients WHERE email = ?', 'hugo@example.com')[0].notes, /Acompte de 270\s€ reporté/);
  assert.match(mails.find((m) => m.to[0] === 'hugo@example.com').html, /conservé : il sera déduit de votre prochain rendez-vous/);
  assert.match(await (await go(href)).text(), /Rendez-vous annulé le/);
});

test('a car dropped off: in the calendar as « Dépôt », free time, blocking no slot; make and model apart in « Nouveau RDV »', async () => {
  const dd = addDays(day, 5);
  const res = await go('/atelier/depot', { method: 'POST', form: { date: dd, heure: '18:00', client: 'Inès Morel', tel: '06 10 10 10 10', vehicule: 'Renault Clio', plaque: 'cd-456-ef', note: 'Clés dans la boîte' } });
  assert.match(where(res).searchParams.get('ok'), /Dépôt noté .* ne bloque aucun créneau/);
  const ev = cal[CAR].find((e) => /^Dépôt — Renault Clio · CD-456-EF — Inès Morel$/.test(e.summary));
  assert.ok(ev);
  assert.equal(ev.transparency, 'transparent');
  assert.match(await (await go(`/atelier/ecran?date=${dd}`)).text(), /Dépôt de véhicule/);
  // « Nouveau RDV »: the make and the model, put together with the year
  const made = await go('/atelier/rdv/nouveau', { method: 'POST', form: form({ vehicule: '', marque: 'Peugeot', modele: '3008', annee: '2022', mode: 'none', canal: 'telephone', date: dd, heure: '18:00', force: '1', prenom: 'Inès', nom: 'Morel', email: 'ines@example.com', tel: '06 10 10 10 10', x_preset: '' }) });
  assert.equal(made.status, 303);
  assert.equal(sql("SELECT vehicle FROM bookings ORDER BY created DESC LIMIT 1")[0].vehicle, 'Peugeot 3008 (2022)');
});

test('an appointment with no service (« Yann vendredi 16 h 30, son projet covering »): in the calendar, the slot blocked, nothing sent', async () => {
  let dd = addDays(day, 8);
  while (new Date(`${dd}T12:00:00Z`).getUTCDay() !== 5) dd = addDays(dd, 1);
  const pg = await (await go(`/atelier/rencontre?date=${dd}&heure=16:30`)).text();
  assert.match(pg, /RDV <em>sans prestation<\/em>/);
  assert.match(pg, /name="heure" type="time" step="900" value="16:30"/);
  assert.match(await (await go(`/atelier/rdv/nouveau?date=${dd}&heure=16:00`)).text(), /href="\/atelier\/rencontre\?date=[^"]+heure=16:00">RDV sans prestation/);
  mails.length = 0;
  assert.match(where(await go('/atelier/rencontre', { method: 'POST', form: { date: dd, heure: '16:30', duree: '60', client: 'Yann', objet: '' } })).searchParams.get('err'), /objet du rendez-vous/);
  const res = await go('/atelier/rencontre', { method: 'POST', form: { date: dd, heure: '16:30', duree: '60', objet: 'discussion projet covering', client: 'Yann Lefèvre', tel: '06 12 12 12 12', email: 'yann@example.com', vehicule: 'Audi A3', plaque: '', note: 'Noir satiné' } });
  assert.match(where(res).searchParams.get('ok'), /RDV noté le vendredi .* à 16 h 30 \(1 h\) avec Yann Lefèvre : le créneau est bloqué, rien n’a été envoyé au client/);
  const ev = cal[CAR].find((e) => e.summary === 'RDV Discussion projet covering — Yann Lefèvre');
  assert.ok(ev);
  assert.notEqual(ev.transparency, 'transparent');
  assert.equal(Date.parse(ev.end.dateTime) - Date.parse(ev.start.dateTime), 3600000);
  assert.match(ev.description, /Téléphone : 06 12 12 12 12[^]*Objet : discussion projet covering[^]*Noir satiné/);
  assert.equal(mails.length, 0);
  // on the day: the client and what it is about; the slot is no longer offered online
  const scr = await (await go(`/atelier/ecran?date=${dd}`)).text();
  assert.match(scr, /Yann Lefèvre/);
  assert.match(scr, /Discussion projet covering/);
  const slots = await (await worker.fetch(new Request(`${SELF}/api/slots?date=${dd}&minutes=60`, { headers: { origin: 'https://www.solarcar37.fr' } }), env)).json().catch(() => null);
  if (slots?.slots) assert.ok(!slots.slots.some((x) => (x.time || x) === '16:30'));
});

test('the client file: the type, several vehicles, a selection (pros, no news, sorted) and its export', async () => {
  const id = sql("SELECT id FROM clients WHERE email = 'ines@example.com'")[0].id;
  await go('/atelier/clients', { method: 'POST', form: { id: String(id), firstName: 'Inès', lastName: 'Morel', email: 'ines@example.com', phone: '06 10 10 10 10', vehicles: 'Peugeot 3008 (2022)', plate: '', source: '', notes: '', type: 'pro' } });
  assert.equal(sql('SELECT ctype FROM clients WHERE id = ?', id)[0].ctype, 'pro');
  // a second car, then the first taken off
  await go(`/atelier/clients/${id}/vehicule`, { method: 'POST', form: { marque: 'Renault', modele: 'Clio', annee: '2019', plaque: 'cd-456-ef' } });
  assert.equal(sql('SELECT vehicles FROM clients WHERE id = ?', id)[0].vehicles, 'Peugeot 3008 (2022) · Renault Clio (2019) — CD-456-EF');
  await go(`/atelier/clients/${id}/vehicule`, { method: 'POST', form: { retirer: '0' } });
  assert.equal(sql('SELECT vehicles FROM clients WHERE id = ?', id)[0].vehicles, 'Renault Clio (2019) — CD-456-EF');
  const card = await (await go(`/atelier/clients/${id}`)).text();
  assert.match(card, /Inscrit le/);
  assert.match(card, /Renault Clio \(2019\) — CD-456-EF/);
  // the selection: the pros only; its export carries the same choice
  const list = await (await go('/atelier/clients?type=pro')).text();
  assert.match(list, /Inès Morel/);
  assert.doesNotMatch(list, /Kevin Durand/);
  const csv = await (await go('/atelier/clients.csv?type=pro')).text();
  assert.match(csv, /Inès;Morel/);
  assert.doesNotMatch(csv, /Kevin;Durand/);
  // nobody without news for a year here
  assert.doesNotMatch(await (await go('/atelier/clients?silence=12')).text(), /Inès Morel/);
});

test('a partner books two cars from its space: the free slots for both, one after the other, its discount, the workshop told', async () => {
  const { db } = await import('../store.js');
  const { hashPassword } = await import('../pro-space.js');
  const r = await db(env, 'pro/save', { name: 'Auto Plus', email: 'atelier@autoplus.fr', contact: 'Paul Roy', phone: '02 47 11 22 33', discount: '10' });
  await db(env, 'pro/code', { id: r.id });
  await db(env, 'pro/invite', { id: r.id, token: 'x'.repeat(40) });
  await db(env, 'pro/password', { token: 'x'.repeat(40), pass: await hashPassword('motdepasse2') });
  await db(env, 'pro/sign', { id: r.id, who: 'pro', name: 'Paul Roy', image: `data:image/png;base64,${'A'.repeat(200)}` });
  const proGo = (path, { method = 'GET', form, jar = '' } = {}) => worker.fetch(new Request(`${SELF}${path}`, { method, body: form ? new URLSearchParams(form) : undefined, redirect: 'manual', headers: { origin: SELF, cookie: jar } }), env);
  const jar = (await proGo('/pro/connexion', { method: 'POST', form: { email: 'atelier@autoplus.fr', password: 'motdepasse2' } })).headers.get('set-cookie').split(';')[0];
  assert.match(await (await proGo('/pro/reserver', { jar })).text(), /Vos véhicules/);
  const cars = { lieu: 'atelier', cat0: 'citadine', vt0: 'full', modele0: 'Renault Clio', plaque0: 'aa-111-bb', cat1: 'berline', feux1: 'rear', modele1: 'BMW Série 3' };
  const step2 = await (await proGo('/pro/reserver', { method: 'POST', form: { ...cars, action: 'creneaux' }, jar })).text();
  assert.match(step2, /2 véhicules à la suite · 3 h en tout/);
  assert.match(step2, /-10 %/);
  const slot = step2.match(/name="creneau" value="([^"]+)"/)[1];
  mails.length = 0;
  const done = await proGo('/pro/reserver', { method: 'POST', form: { ...cars, action: 'reserver', creneau: slot }, jar });
  assert.match(where(done).searchParams.get('ok'), /C’est réservé : 2 véhicules/);
  const made = sql("SELECT b.date, b.time, b.vehicle, b.code, b.total, b.discount FROM bookings b JOIN clients c ON c.id = b.client_id WHERE c.email = 'atelier@autoplus.fr' ORDER BY b.time");
  assert.equal(made.length, 2);
  const [d0, t0] = slot.split('|');
  assert.deepEqual([made[0].date, made[0].time, made[0].vehicle], [d0, t0, 'Renault Clio']);
  assert.ok(made[1].time > made[0].time);
  assert.ok(made.every((b) => /^PRO-/.test(b.code) && b.discount > 0));
  assert.ok(mails.some((m) => /^Réservation pro — Auto Plus — 2 véhicules/.test(m.subject)));
  assert.match(await (await go(`/atelier/ecran?date=${d0}`)).text(), /Renault Clio/);
});

test('« Nouveau RDV »: an existing client found by name, phone or plate, with its cars ready to fill the form; a pro too', async () => {
  assert.match(await (await go('/atelier/rdv/nouveau')).text(), /data-clientpick/);
  const r = await (await go('/atelier/rdv/clients?q=morel')).json();
  const ines = r.clients.find((c) => c.email === 'ines@example.com');
  assert.ok(ines);
  assert.deepEqual(ines.cars[0], { label: 'Renault Clio (2019) — CD-456-EF', make: 'Renault', model: 'Clio', year: '2019', plate: 'CD-456-EF' });
  assert.ok((await (await go('/atelier/rdv/clients?q=0610101010')).json()).clients.some((c) => c.email === 'ines@example.com'));
  assert.ok((await (await go('/atelier/rdv/clients?q=auto%20plus')).json()).pros.some((p) => p.name === 'Auto Plus'));
  assert.deepEqual(await (await go('/atelier/rdv/clients?q=a')).json(), { clients: [], pros: [] });
});

test('the client card: its car as make, model, year and plate, new or existing; its other cars kept', async () => {
  const blank = await (await go('/atelier/clients/nouveau')).text();
  assert.match(blank, /name="marque"/);
  assert.match(blank, /name="modele"/);
  assert.doesNotMatch(blank, /name="vehicles"/);
  const made = await go('/atelier/clients', { method: 'POST', form: { firstName: 'Lucas', lastName: 'Bernard', email: 'lucas@example.com', phone: '06 12 12 12 12', marque: 'Audi', modele: 'A3 Sportback', annee: '2020', plate: 'gg-222-hh', source: '', notes: '', type: 'particulier' } });
  const id = Number(where(made).pathname.split('/').pop());
  assert.deepEqual({ ...sql('SELECT vehicles, plate FROM clients WHERE id = ?', id)[0] }, { vehicles: 'Audi A3 Sportback (2020) — GG-222-HH', plate: 'GG-222-HH' });
  // a second car, then the first one changed on the card: the second stays
  await go(`/atelier/clients/${id}/vehicule`, { method: 'POST', form: { marque: 'Tesla', modele: 'Model Y' } });
  await go('/atelier/clients', { method: 'POST', form: { id: String(id), firstName: 'Lucas', lastName: 'Bernard', email: 'lucas@example.com', phone: '06 12 12 12 12', marque: 'Audi', modele: 'A3 Sportback', annee: '2021', plate: 'gg-222-hh', source: '', notes: '', type: 'particulier' } });
  assert.equal(sql('SELECT vehicles FROM clients WHERE id = ?', id)[0].vehicles, 'Audi A3 Sportback (2021) — GG-222-HH · Tesla Model Y');
  const card = await (await go(`/atelier/clients/${id}`)).text();
  assert.match(card, /name="marque" value="Audi"/);
  assert.match(card, /name="modele" value="A3 Sportback"/);
  assert.match(card, /name="annee" value="2021"/);
});

test('taken on a social network: Instagram, Facebook, TikTok or another; its words in the e-mails, the client card, the month figures', async () => {
  mails.length = 0;
  const page = await (await go('/atelier/rdv/nouveau')).text();
  for (const id of ['instagram', 'facebook', 'tiktok', 'autre']) assert.match(page, new RegExp(`name="canal" value="${id}"`));
  assert.match(page, /name="canal_autre"/);
  // the word for the client follows the network
  assert.match((await (await go('/atelier/rdv/prix', { method: 'POST', form: form({ canal: 'instagram' }) })).json()).draft, /^Bonjour Kevin,\n\nComme convenu, je vous réserve le /);
  assert.match((await (await go('/atelier/rdv/prix', { method: 'POST', form: form({ canal: 'autre' }) })).json()).draft, /^Bonjour Kevin,\n\nComme convenu, je vous réserve le /);
  const dd = addDays(day, 6);
  const made = await go('/atelier/rdv/nouveau', { method: 'POST', form: form({ mode: 'none', canal: 'instagram', note: '', date: dd, heure: '08:00', force: '1', prenom: 'Chloé', nom: 'Petit', email: 'chloe@example.com', tel: '06 81 81 81 81', x_preset: '' }) });
  assert.equal(made.status, 303);
  const link = sql("SELECT * FROM links WHERE canal = 'instagram'")[0];
  assert.ok(link);
  assert.match(cal[CAR].find((e) => e.id === link.event).description, /^Rendez-vous pris le /m);
  assert.match(mails.find((x) => /^Nouveau RDV/.test(x.subject)).html, /Nouveau rendez-vous/);
  assert.doesNotMatch(mails.find((x) => x.to[0] === 'chloe@example.com').html, /Instagram/);
  // every appointment confirmed by e-mail: on time, 15 minutes at most without warning
  assert.match(mails.find((x) => x.to[0] === 'chloe@example.com').html, /Un petit mot sur l’horaire : votre créneau vous est réservé[^<]*au-delà de 15 minutes de retard, nous ne pourrons malheureusement pas maintenir le rendez-vous\. Merci de votre compréhension !/);
  assert.equal(sql("SELECT source FROM clients WHERE email = 'chloe@example.com'")[0].source, 'Instagram');
  // « autre »: the network typed goes to the card
  await go('/atelier/rdv/nouveau', { method: 'POST', form: form({ mode: 'none', canal: 'autre', canal_autre: 'Snapchat', note: '', date: dd, heure: '13:00', force: '1', prenom: 'Noah', nom: 'Roux', email: 'noah@example.com', tel: '06 82 82 82 82', x_preset: '' }) });
  assert.equal(sql("SELECT source FROM clients WHERE email = 'noah@example.com'")[0].source, 'Snapchat');
  // the month's figures: where the appointments come from
  const ms = await (await import('../store.js')).db(env, 'month/summary', { month: dd.slice(0, 7) });
  assert.equal(ms.sources.find((x) => x.canal === 'instagram').n, 1);
  assert.equal(ms.sources.find((x) => x.canal === 'autre').n, 1);
  // corrected afterwards: Facebook in the list
  assert.match(await (await go(`/atelier/rdv/lien/${link.id}`)).text(), /<option value="facebook">via Facebook<\/option>/);
});

test('the client card: a car sold taken off stays greyed with its day, put back, or erased for good; a « + » to add one', async () => {
  const id = sql("SELECT id FROM clients WHERE email = 'lucas@example.com'")[0].id;
  const cars = () => ({ ...sql('SELECT vehicles, plate, vehicles_old FROM clients WHERE id = ?', id)[0] });
  assert.equal(cars().vehicles, 'Audi A3 Sportback (2021) — GG-222-HH · Tesla Model Y');
  let card = await (await go(`/atelier/clients/${id}`)).text();
  assert.match(card, /Ajouter un autre véhicule/);
  assert.match(card, /<details class="addcar" id="ajout-vehicule"><summary/);
  // the Audi sold: no longer theirs, kept greyed; its plate no longer the client's
  const off = await go(`/atelier/clients/${id}/vehicule`, { method: 'POST', form: { retirer: '0' } });
  assert.match(where(off).searchParams.get('ok'), /reste affiché en grisé/);
  let c = cars();
  assert.equal(c.vehicles, 'Tesla Model Y');
  assert.equal(c.plate, '');
  assert.equal(JSON.parse(c.vehicles_old)[0].v, 'Audi A3 Sportback (2021) — GG-222-HH');
  card = await (await go(`/atelier/clients/${id}`)).text();
  assert.match(card, /Anciens véhicules/);
  assert.match(card, /class="is-old"><span class="cars__ico">.*?<span>Audi A3 Sportback \(2021\)<\/span> <b class="cars__plate">GG-222-HH<\/b><small>plus à lui · retiré le /);
  assert.match(card, /name="remettre" value="0"/);
  // not in the cars offered by « Nouveau RDV »
  assert.deepEqual((await (await go('/atelier/rdv/clients?q=lucas')).json()).clients[0].cars.map((x) => x.label), ['Tesla Model Y']);
  // put back
  await go(`/atelier/clients/${id}/vehicule`, { method: 'POST', form: { remettre: '0' } });
  c = cars();
  assert.equal(c.vehicles, 'Tesla Model Y · Audi A3 Sportback (2021) — GG-222-HH');
  assert.equal(c.plate, 'GG-222-HH');
  // the card's car is the Tesla: the Audi's plate not shown under it (it would go with it on saving)
  assert.match(await (await go(`/atelier/clients/${id}`)).text(), /name="plate" value=""/);
  assert.deepEqual(JSON.parse(c.vehicles_old), []);
  // taken off again, then erased for good (a mistake); a bad index changes nothing
  await go(`/atelier/clients/${id}/vehicule`, { method: 'POST', form: { retirer: '1' } });
  await go(`/atelier/clients/${id}/vehicule`, { method: 'POST', form: { effacer: '7' } });
  assert.equal(JSON.parse(cars().vehicles_old).length, 1);
  await go(`/atelier/clients/${id}/vehicule`, { method: 'POST', form: { effacer: '0' } });
  c = cars();
  assert.equal(c.vehicles, 'Tesla Model Y');
  assert.deepEqual(JSON.parse(c.vehicles_old), []);
  assert.doesNotMatch(await (await go(`/atelier/clients/${id}`)).text(), /Anciens véhicules/);
});

test('the formula Apporteur: the client code (−5 %), the partner credited once paid (5 % before discount, 12 months), a promo code made from its credit, never more', async () => {
  const { db, checkCode } = await import('../store.js');
  const p = sql("SELECT * FROM pros WHERE name = 'Auto Plus'")[0];
  assert.deepEqual([p.code, p.ref_code, p.plans], ['PRO-PLUS', 'AUTOPLUS', 'both']);
  const r = await checkCode(env, 'autoplus');
  assert.deepEqual([r.ok, r.kind, r.percent, r.partner], [true, 'apport', 5, 'Auto Plus']);
  // the site's check says whose code it is
  const site = await (await worker.fetch(new Request(`${SELF}/api/code?code=AUTOPLUS`, { headers: { origin: 'https://www.solarcar37.fr' } }), env)).json();
  assert.deepEqual([site.kind, site.partner, site.percent], ['apport', 'Auto Plus', 5]);
  // its client, at the workshop, with the code: −5 %
  const dd = addDays(day, 8);
  assert.match((await (await go('/atelier/rdv/prix', { method: 'POST', form: form({ code: 'AUTOPLUS' }) })).json()).html, /Client envoyé par Auto Plus \(code AUTOPLUS\)/);
  const book = (prenom, email, extra = {}) => go('/atelier/rdv/nouveau', { method: 'POST', form: form({ mode: 'none', canal: 'telephone', code: 'AUTOPLUS', note: '', date: dd, heure: '08:00', force: '1', prenom, nom: 'Girard', email, tel: '06 91 91 91 91', x_preset: '', ...extra }) });
  assert.equal((await book('Emma', 'emma@example.com')).status, 303);
  const bk = sql("SELECT b.* FROM bookings b JOIN clients c ON c.id = b.client_id WHERE c.email = 'emma@example.com'")[0];
  assert.deepEqual([bk.code, bk.code_kind], ['AUTOPLUS', 'apport']);
  const gross = bk.total + bk.discount;
  assert.equal(bk.discount, Math.round(gross * 5) / 100);
  // not paid yet: nothing credited; its page says who sent it
  assert.equal(sql('SELECT COUNT(*) AS n FROM pro_credits WHERE session = ?', bk.session)[0].n, 0);
  assert.match(await (await go(`/atelier/rdv/r/${bk.session}`)).text(), /Client envoyé par <a href="\/atelier\/pros\/\d+">Auto Plus<\/a> \(code AUTOPLUS\) : 5 % du prix avant remise/);
  // paid in full: 5 % of the price before discount, once, for 12 months; « Rendu » adds nothing
  await go(`/atelier/rdv/r/${bk.session}/encaisser`, { method: 'POST', form: { montant: String(bk.total).replace('.', ','), moyen: 'tpe' } });
  const gain = sql("SELECT * FROM pro_credits WHERE session = ? AND kind = 'gain'", bk.session)[0];
  assert.equal(gain.amount, Math.round(gross * 5) / 100);
  assert.ok(gain.expires - gain.at > 364 * 86400000 && gain.expires - gain.at < 367 * 86400000);
  await go(`/atelier/rdv/r/${bk.session}/etape`, { method: 'POST', form: { etape: 'rendu' } });
  assert.equal(sql('SELECT COUNT(*) AS n FROM pro_credits WHERE session = ?', bk.session)[0].n, 1);
  // a sent client cancelled after paying: its credit taken back
  await book('Hugo', 'hugo.g@example.com', { heure: '13:00', tel: '06 92 92 92 92' });
  const bk2 = sql("SELECT b.* FROM bookings b JOIN clients c ON c.id = b.client_id WHERE c.email = 'hugo.g@example.com'")[0];
  await db(env, 'booking/payment', { session: bk2.session, amount: bk2.total, ref: 'tpe:x', how: 'tpe' });
  assert.equal(sql("SELECT COUNT(*) AS n FROM pro_credits WHERE session = ? AND kind = 'gain'", bk2.session)[0].n, 1);
  await db(env, 'booking/cancel', { session: bk2.session, note: 'test' });
  assert.equal(sql("SELECT COUNT(*) AS n FROM pro_credits WHERE session = ? AND kind = 'gain'", bk2.session)[0].n, 0);
  const bal = gain.amount;
  assert.equal((await db(env, 'pro/credit', { id: p.id })).balance, bal);

  // its space: the two formulas, the link for its clients, the credit (never money)
  const proGo = (path, { method = 'GET', form: f, jar = '' } = {}) => worker.fetch(new Request(`${SELF}${path}`, { method, body: f ? new URLSearchParams(f) : undefined, redirect: 'manual', headers: { origin: SELF, cookie: jar } }), env);
  const jar = (await proGo('/pro/connexion', { method: 'POST', form: { email: 'atelier@autoplus.fr', password: 'motdepasse2' } })).headers.get('set-cookie').split(';')[0];
  const space = await (await proGo('/pro', { jar })).text();
  assert.match(space, /Code pro <span class="code">PRO-PLUS<\/span>/);
  assert.match(space, /Code client <span class="code">AUTOPLUS<\/span>/);
  assert.match(space, /reservation\/\?code=AUTOPLUS/);
  assert.match(space, /ni versé en argent/);
  assert.match(space, /Générer le code/);
  // a promo code beyond the credit: refused; within it, made, the credit down
  const fr = (n) => String(n).replace('.', ',');
  assert.match(where(await proGo('/pro/credit', { method: 'POST', form: { montant: fr(bal + 10) }, jar })).searchParams.get('err'), /Pas assez de crédit/);
  const made = where(await proGo('/pro/credit', { method: 'POST', form: { montant: '5', pour: 'ma sœur' }, jar }));
  const code = made.searchParams.get('code');
  assert.match(code, /^AUTOPLUS-[A-Z0-9]{4}$/);
  assert.equal((await db(env, 'pro/credit', { id: p.id })).balance, Math.round((bal - 5) * 100) / 100);
  const c = await checkCode(env, code);
  assert.deepEqual([c.ok, c.kind, c.amount], [true, 'promo', 5]);
  // cancelled while unused: the credit back, the code gone
  assert.match(where(await proGo('/pro/credit', { method: 'POST', form: { annuler: code }, jar })).searchParams.get('ok'), /reviennent sur votre crédit/);
  assert.equal((await db(env, 'pro/credit', { id: p.id })).balance, bal);
  assert.equal((await checkCode(env, code)).ok, false);
  // all of it in one code; then nothing left to make another
  const all = where(await proGo('/pro/credit', { method: 'POST', form: { montant: fr(bal), pour: 'moi' }, jar })).searchParams.get('code');
  assert.equal((await db(env, 'pro/credit', { id: p.id })).balance, 0);
  assert.match(where(await proGo('/pro/credit', { method: 'POST', form: { montant: '1' }, jar })).searchParams.get('err'), /Pas de crédit disponible/);
  // anyone books with it: its amount off, once
  assert.equal((await book('Lina', 'lina@example.com', { code: all, heure: '15:00', tel: '06 93 93 93 93' })).status, 303);
  assert.equal(sql("SELECT b.discount FROM bookings b JOIN clients c ON c.id = b.client_id WHERE c.email = 'lina@example.com'")[0].discount, bal);
  assert.equal((await checkCode(env, all)).ok, false);
  assert.match(where(await proGo('/pro/credit', { method: 'POST', form: { annuler: all }, jar })).searchParams.get('err'), /déjà servi/);
  assert.match(await (await proGo('/pro', { jar })).text(), new RegExp(`${all}</span> · [^<]+<br><small>pour moi · utilisé`));

  // the workshop: credit given by hand, spent on an appointment (not in the till: no money)
  assert.match(where(await go(`/atelier/pros/${p.id}/credit`, { method: 'POST', form: { action: 'ajouter', montant: '20', note: 'client venu sans le code' } })).searchParams.get('ok'), /Crédit ajouté : solde 20/);
  const card = await (await go(`/atelier/pros/${p.id}`)).text();
  assert.match(card, /Crédit apporteur/);
  assert.match(card, /Code client \(Apporteur\)<\/dt><dd><b>AUTOPLUS<\/b>/);
  const target = sql("SELECT session, total, paid FROM bookings b JOIN clients c ON c.id = b.client_id WHERE c.email = 'lina@example.com'")[0];
  assert.match(await (await go(`/atelier/rdv/r/${target.session}`)).text(), /Régler avec le crédit d’un partenaire/);
  const paid = await go(`/atelier/rdv/r/${target.session}/credit`, { method: 'POST', form: { pro: String(p.id), montant: '20' } });
  assert.match(where(paid).searchParams.get('ok'), /20\s€ réglés avec le crédit du partenaire : il lui reste 0\s€/);
  assert.equal(sql('SELECT paid FROM bookings WHERE session = ?', target.session)[0].paid, Math.round((target.paid + 20) * 100) / 100);
  const till = await db(env, 'day/cash', { from: 0, to: Date.now() + 86400000 });
  assert.ok(!till.lines.some((l) => l.how === 'credit'));

  // the formulas: Apporteur only, its own −10 % code refused; none ticked, refused
  const save = (extra) => go(`/atelier/pros/${p.id}`, { method: 'POST', form: { name: 'Auto Plus', email: 'atelier@autoplus.fr', contact: 'Paul Roy', phone: '02 47 11 22 33', discount: '10', formules: '1', ...extra } });
  // none ticked: a company client only, at the public price (no code, no partner space)
  await save({});
  assert.equal(sql('SELECT plans FROM pros WHERE id = ?', p.id)[0].plans, 'none');
  assert.equal((await checkCode(env, 'PRO-PLUS')).ok, false);
  assert.equal((await checkCode(env, 'AUTOPLUS')).ok, false);
  const plainCard = await (await go(`/atelier/pros/${p.id}`)).text();
  assert.match(plainCard, /<h2>[^<]*<svg[\s\S]*?<\/svg> Client pro<\/h2>/);
  assert.doesNotMatch(plainCard, /Dossier de partenariat|Créer son accès|Crédit apporteur/);
  assert.match(await (await go('/atelier/pros')).text(), /Client pro · prix public/);
  const plainRdv = await (await go(`/atelier/rdv/nouveau?pro=${p.id}`)).text();
  assert.match(plainRdv, /name="code" value=""/);
  await save({ plan: 'apport' });
  assert.equal(sql('SELECT plans FROM pros WHERE id = ?', p.id)[0].plans, 'apport');
  assert.equal((await checkCode(env, 'PRO-PLUS')).ok, false);
  assert.equal((await checkCode(env, 'AUTOPLUS')).ok, true);
  const conv = await (await proGo('/pro/convention', { jar })).text();
  assert.match(conv, /2\. Clients envoyés \(formule Apporteur\)/);
  assert.doesNotMatch(conv, /formule Revente/);
  // Revente only: the clients' code refused
  await save({ plan: 'revente' });
  assert.equal((await checkCode(env, 'AUTOPLUS')).ok, false);
  // both again (two boxes ticked)
  await go(`/atelier/pros/${p.id}`, { method: 'POST', form: [['name', 'Auto Plus'], ['email', 'atelier@autoplus.fr'], ['contact', 'Paul Roy'], ['phone', '02 47 11 22 33'], ['discount', '10'], ['formules', '1'], ['plan', 'revente'], ['plan', 'apport']] });
  assert.equal(sql('SELECT plans FROM pros WHERE id = ?', p.id)[0].plans, 'both');
});

test('a client file imported (Excel): its columns recognised, the known clients completed and never doubled, nothing overwritten', async () => {
  const { readFileSync } = await import('node:fs');
  const xlsx = readFileSync(new URL('./fixtures/clients.xlsx', import.meta.url));
  // Kevin Durand is already in the app (kevin@example.com): its card must not be doubled
  const before = sql("SELECT COUNT(*) AS n FROM clients WHERE email = 'kevin@example.com'")[0].n;
  assert.equal(before, 1);
  const kevin = { ...sql("SELECT * FROM clients WHERE email = 'kevin@example.com'")[0] };
  const total0 = sql('SELECT COUNT(*) AS n FROM clients')[0].n;
  assert.match(await (await go('/atelier/clients')).text(), /Importer un fichier \(Excel\)/);
  assert.match(await (await go('/atelier/clients/import')).text(), /Pas de doublon/);
  // sent: the preview
  const fd = new FormData();
  fd.set('fichier', new File([xlsx], 'clients.xlsx', { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  const sent = await worker.fetch(new Request(`${SELF}/atelier/clients/import`, { method: 'POST', body: fd, redirect: 'manual', headers: { origin: SELF, cookie } }), env);
  const t = where(sent).searchParams.get('t');
  assert.ok(t);
  const preview = await (await go(`/atelier/clients/import?t=${t}`)).text();
  // the columns: NOM → Nom, Portable → Téléphone, Adresse mail → E-mail, Voiture → Véhicule, Immat → Immatriculation, Ville → notes
  for (const [i, f] of [[0, 'nom'], [1, 'prenom'], [2, 'tel'], [3, 'email'], [4, 'vehicule'], [5, 'plaque'], [6, 'notes'], [7, 'date'], [8, 'notes']]) assert.match(preview, new RegExp(`name="m${i}"[^>]*>(?:(?!</select>).)*<option value="${f}" selected>`, 's'));
  assert.match(preview, /<div class="fig"><b>4<\/b><span>nouveaux clients<\/span>/);
  assert.match(preview, /<div class="fig"><b>1<\/b><span>déjà dans l’app \(1 complété\)<\/span>/);
  assert.match(preview, /<div class="fig"><b>1<\/b><span>doublon dans le fichier, fusionné<\/span>/);
  assert.match(preview, /<div class="fig"><b>1<\/b><span>ligne ignorée<\/span>/);
  assert.match(preview, /fusionné avec la ligne 3/);
  assert.equal(sql('SELECT COUNT(*) AS n FROM clients')[0].n, total0);
  // a column changed: the preview follows (the e-mail ignored: Kevin found by his phone all the same)
  assert.match(await (await go(`/atelier/clients/import?t=${t}&m3=`)).text(), /<div class="fig"><b>1<\/b><span>déjà dans l’app/);
  // imported
  const done = await go('/atelier/clients/import', { method: 'POST', form: { t, action: 'importer', m0: 'nom', m1: 'prenom', m2: 'tel', m3: 'email', m4: 'vehicule', m5: 'plaque', m6: 'notes', m7: 'date', m8: 'notes' } });
  assert.match(where(done).searchParams.get('ok'), /Import terminé : 4 clients ajoutés, 1 fiche complétée, 1 doublon fusionné, 1 ligne ignorée\. Aucun doublon créé\./);
  assert.equal(sql('SELECT COUNT(*) AS n FROM clients')[0].n, total0 + 4);
  // Chloé: her phone given its 0 back, her plate written, her first visit as « client since »
  const chloe = { ...sql("SELECT * FROM clients WHERE email = 'chloe.lefevre@example.com'")[0] };
  assert.deepEqual([chloe.first, chloe.last, chloe.phone, chloe.vehicles, chloe.plate, chloe.origin], ['Chloé', 'Lefèvre', '06 12 34 98 76', 'Peugeot 208 — AB-123-CD', 'AB-123-CD', 'import fichier']);
  assert.equal(new Date(chloe.created).toISOString().slice(0, 10), '2023-05-14');
  assert.match(chloe.notes, /^Ville : Tours\nTeinte 20 %$/);
  // what is imported are clients (not prospects), since their first visit
  assert.equal(chloe.client_since, chloe.created);
  assert.match(await (await go(`/atelier/clients/${chloe.id}`)).text(), /Client confirmé depuis le 14 mai 2023/);
  assert.ok(sql("SELECT client_since FROM clients WHERE origin = 'import fichier'").every((r) => r.client_since > 0));
  // a prospect of the app turned into a client by hand, and back
  const prospect = sql("SELECT c.id FROM clients c WHERE c.client_since = 0 AND NOT EXISTS (SELECT 1 FROM bookings b WHERE b.client_id = c.id) AND NOT EXISTS (SELECT 1 FROM requests r WHERE r.client_id = c.id AND r.status = 'valide') LIMIT 1")[0];
  if (prospect) {
    assert.match(await (await go(`/atelier/clients/${prospect.id}`)).text(), /Passer en client/);
    assert.match(where(await go(`/atelier/clients/${prospect.id}/statut`, { method: 'POST', form: { client: '1' } })).searchParams.get('ok'), /C’est un client/);
    assert.match(await (await go(`/atelier/clients/${prospect.id}`)).text(), /Client confirmé depuis le/);
    assert.match(where(await go(`/atelier/clients/${prospect.id}/statut`, { method: 'POST', form: { client: '0' } })).searchParams.get('ok'), /Remis en prospect/);
  }
  // Jean Martin twice in the file (same phone): one card, with the e-mail of the second line
  const jean = sql("SELECT * FROM clients WHERE last = 'Martin' AND first = 'Jean'");
  assert.equal(jean.length, 1);
  assert.deepEqual([jean[0].phone, jean[0].email, jean[0].vehicles], ['06 22 33 44 55', 'jean.martin@example.com', 'Renault Clio']);
  // a company: its name, a pro
  const pont = sql("SELECT * FROM clients WHERE email = 'contact@garagedupont.fr'")[0];
  assert.deepEqual([pont.last, pont.ctype], ['GARAGE DU PONT', '']);
  // Kevin: still one card, nothing overwritten (its name, its phone), the new note added
  const k = { ...sql("SELECT * FROM clients WHERE email = 'kevin@example.com'")[0] };
  assert.equal(sql("SELECT COUNT(*) AS n FROM clients WHERE email = 'kevin@example.com'")[0].n, 1);
  assert.deepEqual([k.first, k.last, k.phone], [kevin.first, kevin.last, kevin.phone]);
  assert.match(k.notes, /« déjà client » & co/);
  // the same file again: nothing to add, nothing doubled
  const again = await worker.fetch(new Request(`${SELF}/atelier/clients/import`, { method: 'POST', body: fd, redirect: 'manual', headers: { origin: SELF, cookie } }), env);
  const t2 = where(again).searchParams.get('t');
  const second = await (await go(`/atelier/clients/import?t=${t2}`)).text();
  assert.match(second, /<div class="fig"><b>0<\/b><span>nouveaux clients<\/span>/);
  assert.match(second, /Rien à importer/);
  // an old .xls, a broken file: said so
  const bad = new FormData();
  bad.set('fichier', new File([new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 1, 2, 3])], 'vieux.xls'));
  const r = await worker.fetch(new Request(`${SELF}/atelier/clients/import`, { method: 'POST', body: bad, redirect: 'manual', headers: { origin: SELF, cookie } }), env);
  assert.match(where(r).searchParams.get('err'), /Excel ancien \(\.xls\)/);
  // a CSV (our own export, « ; »): read too
  const { readCsv } = await import('../xlsx.js');
  assert.deepEqual(readCsv('﻿Prénom;Nom;Notes\r\nLéa;"Dupont; fils";"dit ""bonjour"""\r\n'), [['Prénom', 'Nom', 'Notes'], ['Léa', 'Dupont; fils', 'dit "bonjour"']]);
});

test('the client got it wrong: « Refaire le devis » opens a blank one (new number), the one sent stays the client’s until the new one leaves', async () => {
  const q = await ask({ firstName: 'Keyrian', lastName: 'Vitulin', email: 'keyrian@example.com', phone: '0698799441', services: 'Feux teintés' });
  const pub = async () => {
    const t = sql('SELECT token FROM requests WHERE id = ?', q.id)[0].token;
    return (await worker.fetch(new Request(`${SELF}/api/devis?n=${q.id}&t=${t}`, { headers: { origin: 'https://www.solarcar37.fr' } }), env)).json();
  };
  // the first quote: the rear lights, sent
  const first = [['l_preset', ''], ['l_label', 'Feux teintés — Feux arrière'], ['l_detail', 'Covering'], ['l_qty', '1'], ['l_unit', '120'], ['vehicule', 'Peugeot 208'], ['plaque', 'ab-208-cd'], ['remise_type', 'percent'], ['remise', ''], ['message', 'Bonjour Keyrian,\n\nVoici votre devis.'], ['accepter', '1']];
  let r = await go(`/atelier/devis/${q.id}/rediger`, { method: 'POST', form: [...first, ['action', 'envoyer']] });
  assert.match(where(r).searchParams.get('ok'), /envoyé à Keyrian \(120\s€\)/);
  const one = JSON.parse(sql('SELECT devis FROM requests WHERE id = ?', q.id)[0].devis);
  assert.match(one.number, /^D-\d{6}-\d{4}$/);
  // the discussion: « Refaire le devis », asked once more
  let page = await (await go(`/atelier/devis/${q.id}`)).text();
  assert.match(page, /action="\/atelier\/devis\/\d+\/refaire"[^]*?data-confirm="Refaire le devis de zéro \?[^"]*reste valable pour Keyrian/);
  r = await go(`/atelier/devis/${q.id}/refaire`, { method: 'POST', form: {} });
  assert.equal(where(r).pathname, `/atelier/devis/${q.id}/rediger`);
  assert.match(where(r).searchParams.get('ok'), new RegExp(`Nouveau devis ${one.number}-2, vierge : ${one.number} reste valable`));
  const two = JSON.parse(sql('SELECT devis FROM requests WHERE id = ?', q.id)[0].devis);
  assert.deepEqual([two.number, two.blank, two.sent, two.vehicle, two.plate, two.prev.number], [`${one.number}-2`, true, undefined, 'Peugeot 208', 'AB-208-CD', one.number]);
  // the editor: blank (not filled again from the request), the car kept, the quote it replaces said
  const ed = await (await go(`/atelier/devis/${q.id}/rediger`)).text();
  assert.match(ed, /Nouveau devis, vierge : il remplacera/);
  assert.match(ed, /name="modele" value="208"/);
  assert.doesNotMatch(ed, /name="l_label" value="Feux teintés/);
  // meanwhile, the client's link still shows the quote sent
  let p = await pub();
  assert.deepEqual([p.number, p.total], [one.number, 120]);
  page = await (await go(`/atelier/devis/${q.id}`)).text();
  assert.match(page, /Nouveau devis en cours<\/h2>[^]*?remplacera/);
  // the new one: the rear windows, sent; the request's services follow it, the client's link too
  const second = [['l_preset', ''], ['l_label', 'Vitres teintées — 3/4 arrière'], ['l_detail', ''], ['l_qty', '1'], ['l_unit', '220'], ['vehicule', 'Peugeot 208'], ['plaque', 'ab-208-cd'], ['remise_type', 'percent'], ['remise', ''], ['message', 'Bonjour Keyrian,\n\nVoici le devis corrigé.'], ['accepter', '1']];
  r = await go(`/atelier/devis/${q.id}/rediger`, { method: 'POST', form: [...second, ['action', 'envoyer']] });
  assert.match(where(r).searchParams.get('ok'), new RegExp(`Devis ${one.number}-2 envoyé à Keyrian \\(220\\s€\\)`));
  const three = JSON.parse(sql('SELECT devis, services FROM requests WHERE id = ?', q.id)[0].devis);
  assert.deepEqual([three.prev, three.blank, three.replaced[0].number], [undefined, undefined, one.number]);
  assert.equal(sql('SELECT services FROM requests WHERE id = ?', q.id)[0].services, 'Vitres teintées — 3/4 arrière');
  p = await pub();
  assert.deepEqual([p.number, p.total], [`${one.number}-2`, 220]);
  // and again: -3
  await go(`/atelier/devis/${q.id}/refaire`, { method: 'POST', form: {} });
  assert.equal(JSON.parse(sql('SELECT devis FROM requests WHERE id = ?', q.id)[0].devis).number, `${one.number}-3`);
});

test('« Devis seul »: an accepted quote, its appointment agreed on the phone, sent for the record: no booking button nor slot, « Validé », then the appointment to block', async () => {
  const q = await ask({ firstName: 'Yannick', lastName: 'Seul', email: 'yannick.seul@example.com', phone: '0698711987' });
  const form = (action, extra = []) => [['l_preset', ''], ['l_label', 'Covering complet'], ['l_detail', ''], ['l_qty', '1'], ['l_unit', '3000'], ['vehicule', 'Renault Clio'], ['remise_type', 'percent'], ['remise', ''], ['duree', '3000'], ['apres', 'seul'], ['message', ''], ['action', action], ...extra];
  await go(`/atelier/devis/${q.id}/rediger`, { method: 'POST', form: form('garder') });
  const ed = await (await go(`/atelier/devis/${q.id}/rediger`)).text();
  assert.match(ed, /<input type="radio" name="apres" value="seul" checked>/);
  assert.match(ed, /<option value="3000" selected>50 h<\/option>/);
  const d = JSON.parse(sql('SELECT devis FROM requests WHERE id = ?', q.id)[0].devis);
  assert.equal(d.accept, false);
  assert.match(d.message, /Votre rendez-vous est bien noté de notre côté/);
  assert.doesNotMatch(d.message, /€|réserv/);
  const n = mails.length;
  const r = await go(`/atelier/devis/${q.id}/rediger`, { method: 'POST', form: form('envoyer', [['message', 'Bonjour Yannick,\n\nVoici votre devis, comme convenu.']]) });
  assert.match(where(r).searchParams.get('ok'), /Bloquez maintenant son rendez-vous/);
  const m = mails.slice(n).find((x) => x.to[0] === 'yannick.seul@example.com');
  assert.ok(m);
  assert.doesNotMatch(m.html, /J’accepte|choix=1|creneau=/);
  // (no PDF attached unless asked for: the quote is discovered from « Voir mon devis en ligne »)
  assert.equal(m.attachments.length, 0);
  assert.match(m.html, /Voir mon devis en ligne/);
  assert.doesNotMatch(m.html, /3\s?000\s€/);
  assert.equal(sql('SELECT status FROM requests WHERE id = ?', q.id)[0].status, 'valide');
});

test('a big job blocked from its quote (28 November 2026): « Caler le rendez-vous » prefilled (client, car, lines, time, discount), the blocks chosen by hand with gaps, the deposits already received by transfer, nothing sent', async () => {
  const { utcToZoned, addDays } = await import('../schedule.js');
  const q = await ask({ firstName: 'Yohan', lastName: 'Chantier', email: 'yohan.chantier@example.com', phone: '0698711654', make: 'Renault', model: 'Clio 4 RS' });
  const lines = [['l_preset', ''], ['l_label', 'PPF Complet'], ['l_detail', ''], ['l_qty', '1'], ['l_unit', '4201,40'], ['l_preset', ''], ['l_label', 'Kit déco'], ['l_detail', ''], ['l_qty', '1'], ['l_unit', '690'], ['l_preset', ''], ['l_label', 'Anti brouillard (OFFERT)'], ['l_detail', ''], ['l_qty', '1'], ['l_unit', '0']];
  await go(`/atelier/devis/${q.id}/rediger`, { method: 'POST', form: [...lines, ['marque', 'Renault'], ['modele', 'Clio 4 RS'], ['remise_type', 'amount'], ['remise', '217,40'], ['duree', '3000'], ['apres', 'seul'], ['message', 'Bonjour Yohan,\n\nVoici votre devis.'], ['action', 'envoyer']] });
  assert.equal(sql('SELECT status FROM requests WHERE id = ?', q.id)[0].status, 'valide');
  // the request: « Caler le rendez-vous »
  const qp = await (await go(`/atelier/devis/${q.id}`)).text();
  assert.match(qp, /Caler le rendez-vous<\/h2>[^]*href="\/atelier\/rdv\/nouveau\?client=\d+&amp;devis=\d+"/);
  const cid = sql('SELECT client_id FROM requests WHERE id = ?', q.id)[0].client_id;
  const form = await (await go(`/atelier/rdv/nouveau?client=${cid}&devis=${q.id}`)).text();
  assert.match(form, /name="x_label" placeholder="Libellé" value="PPF Complet"/);
  assert.match(form, /name="x_prix" inputmode="decimal" placeholder="Prix €" value="4201,4"/);
  assert.match(form, /<option value="3000" selected>50 h<\/option>/);
  assert.match(form, /<option value="0" selected>Sans durée<\/option>/);
  assert.match(form, /name="remise" inputmode="decimal" value="217,4"/);
  assert.match(form, /name="creneau" value="blocs"/);
  // the blocks: a Tuesday 10-12 and 13-17 (the morning kept for a client), the Wednesday 10-12
  const today = utcToZoned(Date.now(), 'Europe/Paris').date;
  let tue = addDays(today, 14);
  while (new Date(`${tue}T12:00:00Z`).getUTCDay() !== 2) tue = addDays(tue, 1);
  const wed = addDays(tue, 1);
  const n = mails.length;
  const r = await go('/atelier/rdv/nouveau', { method: 'POST', form: [['canal', 'telephone'], ['prenom', 'Yohan'], ['nom', 'Chantier'], ['email', 'yohan.chantier@example.com'], ['tel', '0698711654'], ['marque', 'Renault'], ['modele', 'Clio 4 RS'], ['x_preset', ''], ['x_label', 'PPF Complet'], ['x_prix', '4201,40'], ['x_min', '3000'], ['x_preset', ''], ['x_label', 'Kit déco'], ['x_prix', '690'], ['x_min', '0'], ['remise_type', 'amount'], ['remise', '217,40'], ['creneau', 'blocs'], ['date', tue], ['heure', '10:00'], ['bloc_date', wed], ['bloc_de', '10:00'], ['bloc_a', '12:00'], ['bloc_date', tue], ['bloc_de', '10:00'], ['bloc_a', '12:00'], ['bloc_date', tue], ['bloc_de', '13:00'], ['bloc_a', '17:00'], ['mode', 'tpe'], ['tpe', '2724'], ['tpe_moyen', 'virement'], ['devis', String(q.id)], ['envoi', 'non']] });
  assert.equal(r.status, 303, await r.clone().text().then((t) => (t.match(/class="msg msg--err"[^>]*>([^<]*)/) || [])[1] || ''));
  assert.match(where(r).searchParams.get('ok'), /Rendez-vous inscrit dans l’agenda : rien n’a été envoyé au client/);
  assert.equal(mails.slice(n).filter((m) => (m.to || []).includes('yohan.chantier@example.com')).length, 0);
  const b = sql("SELECT * FROM bookings WHERE vehicle LIKE '%Clio 4 RS%' ORDER BY created DESC LIMIT 1")[0];
  assert.equal(b.date, tue);
  assert.equal(b.time, '10:00');
  assert.equal(b.paid, 2724);
  assert.equal(JSON.parse(b.payments)[0].how, 'virement');
  // in the calendar: its three blocks, as chosen, the first one the appointment
  const ev = cal[CAR].find((e) => e.id === b.event);
  const at = (x) => utcToZoned(Date.parse(x.dateTime), 'Europe/Paris');
  assert.deepEqual([at(ev.start).time, at(ev.end).time], ['10:00', '12:00']);
  assert.equal(ev.extendedProperties.private.manualBlocks, '1');
  assert.match(ev.description, /Acompte déjà reçu \(virement\) : 2\s?724\s€ — reste à régler : 1\s?950\s€/);
  const suites = cal[CAR].filter((e) => e.extendedProperties?.private?.suiteOf === ev.id).map((e) => `${at(e.start).date} ${at(e.start).time}-${at(e.end).time}`);
  assert.deepEqual(suites, [`${tue} 13:00-17:00`, `${wed} 10:00-12:00`]);
  // a block that ends before it starts: said
  const bad = await go('/atelier/rdv/nouveau', { method: 'POST', form: [['canal', 'telephone'], ['prenom', 'Yohan'], ['x_label', 'PPF'], ['x_prix', '100'], ['x_min', '60'], ['creneau', 'blocs'], ['bloc_date', wed], ['bloc_de', '15:00'], ['bloc_a', '14:00'], ['mode', 'none'], ['envoi', 'non']] });
  const badText = await bad.text();
  assert.match(badText, /finit avant de commencer/, (badText.match(/class="msg msg--err"[^>]*>([^<]*)/) || [])[1] || `status ${bad.status}`);
});

test('« Vu par le client » (29 November 2026): « Voir mon devis en ligne » in the e-mail; the client opening it noted once (not the workshop’s copy, not a robot); « Vus, sans réponse »', async () => {
  const q = await ask({ firstName: 'Victor', lastName: 'Vu', email: 'victor.vu@example.com', phone: '0698711321' });
  const n0 = mails.length;
  await go(`/atelier/devis/${q.id}/rediger`, { method: 'POST', form: [['l_preset', ''], ['l_label', 'Covering du toit'], ['l_detail', ''], ['l_qty', '1'], ['l_unit', '350'], ['vehicule', 'Audi A3'], ['apres', 'reserver'], ['message', 'Bonjour Victor,\n\nVoici votre devis.'], ['action', 'envoyer']] });
  const token = sql('SELECT token FROM requests WHERE id = ?', q.id)[0].token;
  const sent = mails.slice(n0);
  const m = sent.find((x) => x.to[0] === 'victor.vu@example.com');
  assert.match(m.html, new RegExp(`href="[^"]*/devis/\\?n=${q.id}&amp;t=${token}"[^>]*>Voir mon devis en ligne`));
  assert.doesNotMatch(m.html, /atelier=1/);
  assert.match(m.text, /Voir votre devis en ligne : \S+\/devis\/\?n=/);
  // the workshop's copy, apart: its links never counted
  const copy = sent.find((x) => /^\[Copie · victor\.vu@example\.com\]/.test(x.subject));
  assert.ok(copy);
  assert.match(copy.html, /atelier=1/);
  const api = (extra, ua) => worker.fetch(new Request(`${SELF}/api/devis?n=${q.id}&t=${token}${extra}`, { headers: { origin: 'https://www.solarcar37.fr', 'user-agent': ua } }), env);
  const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
  await api('&atelier=1', IPHONE);
  await api('', 'Mozilla/5.0 (compatible; Barracuda Sentinel link scanner)');
  assert.equal(sql('SELECT views FROM requests WHERE id = ?', q.id)[0].views, 0);
  // the client: noted, told once
  assert.equal((await api('', IPHONE)).status, 200);
  await api('', IPHONE);
  const row = sql('SELECT views, viewed_at, viewed_device FROM requests WHERE id = ?', q.id)[0];
  assert.deepEqual([row.views, row.viewed_device], [2, 'iPhone']);
  assert.equal(sql("SELECT COUNT(*) AS n FROM messages WHERE request_id = ? AND dir = 'note' AND text LIKE '👀 Devis consulté en ligne par Victor (iPhone).'", q.id)[0].n, 1);
  // the list: « 👀 Vu », the filter « Vus, sans réponse »; the home page tells it
  assert.match(await (await go('/atelier/devis')).text(), /Vus, sans réponse <b>\d+<\/b>/);
  const vus = await (await go('/atelier/devis?statut=vus')).text();
  assert.match(vus, new RegExp(`href="/atelier/devis/${q.id}"[^]*?tag--vu is-on[^>]*>👀 Vu`));
  assert.match(await (await go('/atelier')).text(), /devis vus? sans réponse/);
  assert.match(await (await go(`/atelier/devis/${q.id}`)).text(), /Devis consulté<\/dt><dd>2 fois · dernière fois [^<]* \(iPhone\)/);
  // opened in the space (15 December 2026): off « Vus, sans réponse »; the client looking again, back
  assert.doesNotMatch(await (await go('/atelier/devis?statut=vus')).text(), new RegExp(`href="/atelier/devis/${q.id}"`));
  await new Promise((ok) => setTimeout(ok, 5));
  await api('', IPHONE);
  assert.match(await (await go('/atelier/devis?statut=vus')).text(), new RegExp(`href="/atelier/devis/${q.id}"[^]*?tag--vu is-on`));
  const home = await (await go('/atelier')).text();
  const pill = home.match(/<a class="pill" href="([^"]+)"[^>]*><i><\/i><span>(\d+) devis vus? sans réponse/);
  assert.equal(pill[1], pill[2] === '1' ? `/atelier/devis/${q.id}` : '/atelier/devis?statut=vus');
  // its page: the PDF to download, or to print (inline); a wrong link, nothing
  const pdf = await worker.fetch(new Request(`${SELF}/api/devis/pdf?n=${q.id}&t=${token}`), env);
  assert.equal(pdf.headers.get('content-type'), 'application/pdf');
  assert.match(pdf.headers.get('content-disposition'), /^attachment; filename\*=UTF-8''Devis%20D-\d{6}-\d{4}%20-%20SOLAR%20CAR%2037\.pdf$/);
  assert.equal(Buffer.from(await pdf.arrayBuffer()).slice(0, 5).toString(), '%PDF-');
  assert.match((await worker.fetch(new Request(`${SELF}/api/devis/pdf?n=${q.id}&t=${token}&inline=1`), env)).headers.get('content-disposition'), /^inline;/);
  assert.equal((await worker.fetch(new Request(`${SELF}/api/devis/pdf?n=${q.id}&t=${'0'.repeat(32)}`), env)).status, 404);
  // he answers: no longer « vu, sans réponse »
  const f = new FormData();
  f.set('message', 'Bonjour Victor, une question ?');
  await worker.fetch(new Request(`${SELF}/atelier/devis/${q.id}/repondre`, { method: 'POST', body: f, redirect: 'manual', headers: { origin: SELF, cookie } }), env);
  assert.doesNotMatch(await (await go('/atelier/devis?statut=vus')).text(), new RegExp(`href="/atelier/devis/${q.id}"`));
});

test('a quote written in the space: the catalogue prices, a discount, its PDF, sent to the client with « J’accepte ce devis »; from a client card too', async () => {
  const q = await ask({ firstName: 'Sarah', lastName: 'Lemoine', email: 'sarah@example.com', phone: '0698700099' });
  assert.match(await (await go(`/atelier/devis/${q.id}`)).text(), /Devis \+ son créneau/);
  const editor = await (await go(`/atelier/devis/${q.id}/rediger`)).text();
  assert.match(editor, /<option value="vt-full-berline">Vitres teintées — Complet · Berline — 320\s€<\/option>/);
  assert.doesNotMatch(editor, /Dites-moi lequel/);
  assert.match(editor, /Merci beaucoup pour votre demande concernant/);
  assert.match(editor, /Rédiger le message pour moi/);
  // written: a service of the catalogue (its price filled), a line typed, 10 % off
  const lines = [['l_preset', 'vt-full-berline'], ['l_label', ''], ['l_detail', ''], ['l_qty', '1'], ['l_unit', ''], ['l_preset', ''], ['l_label', 'Déchromage des baguettes'], ['l_detail', 'vitres latérales'], ['l_qty', '1'], ['l_unit', '80'], ['l_preset', ''], ['l_label', ''], ['l_detail', ''], ['l_qty', '1'], ['l_unit', '']];
  const form = (action, extra = []) => [...lines, ['vehicule', 'Tesla Model 3'], ['plaque', 'ab-001-cd'], ['adresse', ''], ['remise_type', 'percent'], ['remise', '10'], ['duree', ''], ['note', ''], ['message', 'Bonjour Sarah,\n\nVoici votre devis.'], ['accepter', '1'], ['action', action], ...extra];
  const saved = await go(`/atelier/devis/${q.id}/rediger`, { method: 'POST', form: form('garder') });
  assert.match(where(saved).searchParams.get('ok'), /Devis enregistré : 360\s€/);
  const draft = JSON.parse(sql('SELECT devis FROM requests WHERE id = ?', q.id)[0].devis);
  assert.deepEqual(draft.lines.map((l) => [l.label, l.qty, l.unit]), [['Vitres teintées — Complet', 1, 320], ['Déchromage des baguettes', 1, 80]]);
  assert.match(draft.number, /^D-\d{6}-\d{4}$/);
  // « Rendez-vous proposés »: the next free slots for its length, the first three ticked (one a day)
  const picker = async (extra = []) => (await go(`/atelier/devis/${q.id}/creneaux`, { method: 'POST', form: form('garder', extra) })).json();
  const ticks = (html) => [...html.matchAll(/value="(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})" checked/g)].map((x) => x[1]);
  const pick = await picker();
  assert.ok(pick.ok);
  assert.equal(ticks(pick.html).length, 3);
  assert.equal(new Set(ticks(pick.html).map((x) => x.slice(0, 10))).size, 3);
  assert.match(pick.html, /name="creneaux_vus" value="1"/);
  // one unticked: the two others saved with the quote, ticked again when the page opens
  const two = ticks(pick.html).slice(0, 2);
  // (none in the e-mail unless he proposes some: « Proposer des créneaux précis »)
  await go(`/atelier/devis/${q.id}/rediger`, { method: 'POST', form: form('garder', [['creneaux_vus', '1'], ['slots_min', String(pick.minutes)], ...two.map((x) => ['creneau', x])]) });
  assert.doesNotMatch(await (await go(`/atelier/devis/${q.id}/apercu`)).text(), /Nos prochaines disponibilités/);
  await go(`/atelier/devis/${q.id}/rediger`, { method: 'POST', form: form('garder', [['creneaux_on', '1'], ['creneaux_vus', '1'], ['slots_min', String(pick.minutes)], ...two.map((x) => ['creneau', x])]) });
  assert.deepEqual(JSON.parse(sql('SELECT devis FROM requests WHERE id = ?', q.id)[0].devis).slots, two);
  assert.deepEqual(ticks((await picker()).html), two);
  // its PDF
  const pdf = await go(`/atelier/devis/${q.id}/rediger`, { method: 'POST', form: form('pdf') });
  assert.equal(pdf.headers.get('content-type'), 'application/pdf');
  assert.equal(Buffer.from(await pdf.arrayBuffer()).slice(0, 5).toString(), '%PDF-');
  // first seen as the client will see it (nothing sent): the e-mail, the paper, « Envoyer » / « Modifier »
  mails.length = 0;
  const seen = await go(`/atelier/devis/${q.id}/rediger`, { method: 'POST', form: form('apercu', [['creneaux_on', '1'], ['joindre_pdf', '1']]) });
  assert.equal(where(seen).pathname, `/atelier/devis/${q.id}/apercu`);
  const preview = await (await go(`/atelier/devis/${q.id}/apercu`)).text();
  assert.match(preview, /Rien n’est encore parti/);
  assert.match(preview, /À sarah@example\.com/);
  assert.match(preview, /<p>Bonjour Sarah,<\/p><p>Voici votre devis\./);
  assert.match(preview, /Nos prochaines disponibilités/);
  // (the shades of the tint left to fill: said before it leaves)
  assert.match(preview, /Teintes non précisées sur « Vitres teintées — Complet » : le client lira « … % »/);
  assert.equal(preview.match(/mailprev__btn--slot/g).length, 2);
  assert.match(preview, /Choisir mon créneau dans l’agenda/);
  assert.match(preview, /<b>Vitres teintées — Complet<\/b>/);
  assert.match(preview, /TOTAL NET<\/span><b>360\s€<\/b>/);
  assert.match(preview, /name="action" value="confirmer"/);
  assert.match(preview, /href="\/atelier\/devis\/\d+\/rediger">Modifier<\/a>/);
  assert.equal(mails.length, 0);
  const gotPdf = await go(`/atelier/devis/${q.id}/pdf`);
  assert.equal(gotPdf.headers.get('content-type'), 'application/pdf');
  // sent from the preview: the client's e-mail with the PDF and the « accept » button; the request « Devis envoyé », its amount
  const sent = await go(`/atelier/devis/${q.id}/rediger`, { method: 'POST', form: [['action', 'confirmer']] });
  assert.match(where(sent).searchParams.get('ok'), new RegExp(`Devis ${draft.number} envoyé à Sarah \\(360\\s€\\)`));
  const m = mails.find((x) => x.to[0] === 'sarah@example.com');
  assert.ok(m);
  assert.equal(m.attachments[0].filename, `Devis ${draft.number} - SOLAR CAR 37.pdf`);
  assert.equal(Buffer.from(m.attachments[0].content, 'base64').slice(0, 5).toString(), '%PDF-');
  // the two slots ticked, one button each (the quote's page, that slot chosen), then any other day
  for (const x of two) assert.match(m.html, new RegExp(`&amp;choix=1&amp;creneau=${x}"`));
  assert.equal(m.html.match(/&amp;creneau=/g).length, 2);
  assert.match(m.html, /Choisir mon créneau dans l’agenda/);
  assert.match(m.text, /Nos prochaines disponibilités/);
  assert.match(where(sent).searchParams.get('ok'), /avec 2 créneaux proposés/);
  assert.match(await (await go(`/atelier/devis/${q.id}`)).text(), /Créneaux proposés dans l’e-mail : /);
  assert.match(m.html, /Voici votre devis\./);
  const after = sql('SELECT status, amount, devis FROM requests WHERE id = ?', q.id)[0];
  assert.deepEqual([after.status, after.amount], ['envoye', 360]);
  assert.ok(JSON.parse(after.devis).sent > 0);
  assert.match(await (await go(`/atelier/devis/${q.id}`)).text(), /Devis envoyé<\/h2>/);
  // nothing to send without a line
  const empty = await go(`/atelier/devis/${q.id}/rediger`, { method: 'POST', form: [['action', 'envoyer'], ['message', 'x']] });
  assert.match(where(empty).searchParams.get('err'), /au moins une prestation/);
  // from a client card: a request opened for it (not « new »), then the editor
  const client = sql("SELECT id FROM clients WHERE email = 'sarah@example.com'")[0].id;
  assert.match(await (await go(`/atelier/clients/${client}`)).text(), /Nouveau RDV<\/a><form method="post" action="\/atelier\/clients\/\d+\/devis" class="inline"><button class="small">[\s\S]*?Nouveau devis<\/button>/);
  const opened = await go(`/atelier/clients/${client}/devis`, { method: 'POST', form: {} });
  const rid = Number(where(opened).pathname.match(/devis\/(\d+)\/rediger/)[1]);
  assert.deepEqual({ ...sql('SELECT client_id, unread, services FROM requests WHERE id = ?', rid)[0] }, { client_id: client, unread: 0, services: 'Devis rédigé à l’atelier' });
  assert.match(await (await go(`/atelier/devis/${rid}/rediger`)).text(), /Merci beaucoup pour votre confiance et pour notre échange/);
});

test('« Nouveau devis » in the quotes tab and the « + » menu: a client found or new, then the editor', async () => {
  const list = await (await go('/atelier/devis')).text();
  assert.match(list, /href="\/atelier\/devis\/nouveau">[\s\S]*?Nouveau devis<\/a>/);
  assert.match(list, /role="menuitem"[^>]*>[\s\S]*?Nouveau devis/);
  const pageHtml = await (await go('/atelier/devis/nouveau')).text();
  assert.match(pageHtml, /data-clientpick data-pro-href="\/atelier\/devis\/nouveau\?pro="/);
  // no name: asked
  assert.match(where(await go('/atelier/devis/nouveau', { method: 'POST', form: { prenom: '', nom: '', email: '' } })).searchParams.get('err'), /nom du client/);
  // a new client: its request (« written here », not new), its car and plate in the editor
  const made = await go('/atelier/devis/nouveau', { method: 'POST', form: { prenom: 'Yanis', nom: 'Robert', email: 'yanis@example.com', tel: '06 55 44 33 22', marque: 'BMW', modele: 'Série 1', annee: '2020', plaque: 'ef-456-gh', presta: 'Vitres teintées' } });
  const rid = Number(where(made).pathname.match(/devis\/(\d+)\/rediger/)[1]);
  assert.deepEqual({ ...sql('SELECT services, unread, vehicle FROM requests WHERE id = ?', rid)[0] }, { services: 'Vitres teintées', unread: 0, vehicle: 'BMW Série 1 (2020)' });
  const ed = await (await go(`/atelier/devis/${rid}/rediger`)).text();
  assert.match(ed, /name="plaque" value="EF-456-GH"/);
  assert.match(ed, /Merci beaucoup pour votre confiance et pour notre échange[^]*Nous avons préparé votre devis avec soin/);
  assert.equal(sql("SELECT COUNT(*) AS n FROM clients WHERE email = 'yanis@example.com'")[0].n, 1);
  // a pro picked: « Professionnel », its company and its contact each in their own field
  const pro = sql("SELECT id FROM pros WHERE name = 'Auto Plus'")[0];
  const proPage = await (await go(`/atelier/devis/nouveau?pro=${pro.id}`)).text();
  assert.match(proPage, /name="type" value="pro" checked/);
  assert.match(proPage, /name="societe" value="Auto Plus"/);
  assert.match(proPage, /name="prenom" value="Paul"/);
  assert.match(proPage, /name="nom" value="Roy"/);
  // a company's quote: its name kept apart (on the PDF « à l'attention de » its contact), the card « Professionnel »
  assert.match(where(await go('/atelier/devis/nouveau', { method: 'POST', form: { type: 'pro', societe: '', prenom: 'Luc' } })).searchParams.get('err'), /nom de la société/);
  const made2 = await go('/atelier/devis/nouveau', { method: 'POST', form: { type: 'pro', societe: 'Transports Morin', siret: '123 456 789 00012', adresse: '2 rue des Lilas, 37000 Tours', prenom: 'Luc', nom: 'Morin', email: 'luc@morin.fr', tel: '06 11 22 33 99', marque: 'Renault', modele: 'Master', annee: '', plaque: '' } });
  const rid2 = Number(where(made2).pathname.match(/devis\/(\d+)\/rediger/)[1]);
  const dv = JSON.parse(sql('SELECT devis FROM requests WHERE id = ?', rid2)[0].devis);
  assert.deepEqual([dv.kind, dv.company, dv.siret, dv.address], ['pro', 'Transports Morin', '123 456 789 00012', '2 rue des Lilas, 37000 Tours']);
  assert.deepEqual({ ...sql("SELECT first, last, ctype FROM clients WHERE email = 'luc@morin.fr'")[0] }, { first: 'Luc', last: 'Morin', ctype: 'pro' });
  const ed2 = await (await go(`/atelier/devis/${rid2}/rediger`)).text();
  assert.match(ed2, /Transports Morin \(Luc Morin\)/);
  assert.match(ed2, /name="type" value="pro" checked/);
  assert.match(await (await go('/atelier/devis')).text(), /Transports Morin · Luc Morin/);
  // saved again from the editor: still a company; its PDF made
  const lines = [['l_preset', ''], ['l_label', 'Vitres teintées utilitaire'], ['l_detail', ''], ['l_qty', '2'], ['l_unit', '300']];
  const keep = await go(`/atelier/devis/${rid2}/rediger`, { method: 'POST', form: [...lines, ['type', 'pro'], ['societe', 'Transports Morin'], ['siret', '123 456 789 00012'], ['adresse', '2 rue des Lilas, 37000 Tours'], ['adresse_part', ''], ['vehicule', 'Renault Master'], ['remise_type', 'percent'], ['remise', ''], ['message', 'Bonjour Luc,'], ['action', 'pdf']] });
  assert.equal(keep.headers.get('content-type'), 'application/pdf');
  assert.equal(JSON.parse(sql('SELECT devis FROM requests WHERE id = ?', rid2)[0].devis).company, 'Transports Morin');
});

test('« Nouveau RDV » for a professional: its company in its own field (no brackets in the name), on the card, in the calendar, on « Ma journée »', async () => {
  const pro = sql("SELECT id FROM pros WHERE name = 'Auto Plus'")[0];
  const prefilled = await (await go(`/atelier/rdv/nouveau?pro=${pro.id}`)).text();
  assert.match(prefilled, /Le rendez-vous est pour…/);
  assert.match(prefilled, /name="type" value="pro" checked/);
  assert.match(prefilled, /name="societe" value="Auto Plus"/);
  assert.match(prefilled, /name="nom" value="Roy"/);
  assert.doesNotMatch(prefilled, /Roy \(Auto Plus\)/);
  const dd = addDays(day, 9);
  const made = await go('/atelier/rdv/nouveau', { method: 'POST', form: form({ type: 'pro', societe: 'Transports Morin', prenom: 'Luc', nom: 'Morin', email: 'luc.rdv@morin.fr', tel: '06 11 22 33 77', mode: 'none', canal: 'telephone', note: '', date: dd, heure: '08:00', force: '1', x_preset: '' }) });
  assert.equal(made.status, 303);
  const c = { ...sql("SELECT first, last, company, ctype, id FROM clients WHERE email = 'luc.rdv@morin.fr'")[0] };
  assert.deepEqual([c.first, c.last, c.company, c.ctype], ['Luc', 'Morin', 'Transports Morin', 'pro']);
  const link = sql("SELECT l.event FROM links l JOIN clients c ON c.id = l.client_id WHERE c.email = 'luc.rdv@morin.fr'")[0];
  const ev = cal[CAR].find((e) => e.id === link.event);
  assert.match(ev.summary, /— Luc Morin · Transports Morin$/);
  assert.match(ev.description, /Société : Transports Morin/);
  assert.match(await (await go(`/atelier/ecran?date=${dd}`)).text(), /Luc Morin<\/a> <small class="dayrdv__co">Transports Morin<\/small>/);
  // the card: its company, changed by hand; found by it
  assert.match(await (await go(`/atelier/clients/${c.id}`)).text(), /name="company" value="Transports Morin"/);
  assert.ok((await (await go('/atelier/rdv/clients?q=morin')).json()).clients.some((x) => x.company === 'Transports Morin' && x.ctype === 'pro'));
  // a private client: no company
  const part = await go('/atelier/rdv/nouveau', { method: 'POST', form: form({ type: 'part', societe: 'ignorée', prenom: 'Anna', nom: 'Petit', email: 'anna.p@example.com', tel: '06 11 22 33 78', mode: 'none', canal: 'telephone', note: '', date: dd, heure: '13:00', force: '1', x_preset: '' }) });
  assert.equal(part.status, 303);
  assert.equal(sql("SELECT company FROM clients WHERE email = 'anna.p@example.com'")[0].company, '');
});

test('a quote: the address in its fields, the message written from the lines (the nano-ceramic film, its lifetime guarantee), the deposit never refunded', async () => {
  const made = await go('/atelier/devis/nouveau', { method: 'POST', form: { type: 'pro', societe: 'Taxis Loire', siret: '', adresse: '8 quai Paul Bert', complement: 'Bâtiment B', cp: '37100', ville: 'Tours', prenom: 'Inès', nom: 'Faure', email: 'ines@taxis-loire.fr', tel: '06 44 33 22 11', marque: 'Skoda', modele: 'Octavia', annee: '', plaque: '' } });
  const rid = Number(where(made).pathname.match(/devis\/(\d+)\/rediger/)[1]);
  const dv = JSON.parse(sql('SELECT devis FROM requests WHERE id = ?', rid)[0].devis);
  assert.deepEqual(dv.addr, { street: '8 quai Paul Bert', extra: 'Bâtiment B', zip: '37100', city: 'Tours' });
  assert.equal(dv.address, '8 quai Paul Bert\nBâtiment B\n37100 Tours');
  const ed = await (await go(`/atelier/devis/${rid}/rediger`)).text();
  for (const [n, v] of [['adresse', '8 quai Paul Bert'], ['complement', 'Bâtiment B'], ['cp', '37100'], ['ville', 'Tours']]) assert.match(ed, new RegExp(`name="${n}" value="${v}"`));
  // the message written for him: once the tint is there, the film, its guarantee, the deposit
  const auto = ed.match(/name="msg_auto" value="([^"]*)"/)[1];
  const lines = [['l_preset', 'vt-full-berline'], ['l_label', ''], ['l_detail', ''], ['l_qty', '1'], ['l_unit', '']];
  const base = [...lines, ['type', 'pro'], ['societe', 'Taxis Loire'], ['adresse', '8 quai Paul Bert'], ['complement', 'Bâtiment B'], ['cp', '37100'], ['ville', 'Tours'], ['vehicule', 'Skoda Octavia'], ['remise_type', 'percent'], ['remise', ''], ['accepter', '1']];
  const unescape = (t) => t.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  const seen = await go(`/atelier/devis/${rid}/rediger`, { method: 'POST', form: [...base, ['message', unescape(auto)], ['msg_auto', unescape(auto)], ['action', 'apercu']] });
  assert.equal(where(seen).pathname, `/atelier/devis/${rid}/apercu`);
  const msg = JSON.parse(sql('SELECT devis FROM requests WHERE id = ?', rid)[0].devis).message;
  assert.match(msg, /^Bonjour Inès,\n\nMerci beaucoup pour votre confiance/);
  assert.match(msg, /Nos films nano-céramique sont garantis à vie/);
  assert.match(msg, /\*\*« Voir mon devis en ligne »\*\*/);
  assert.doesNotMatch(msg, /€/);
  assert.match(msg, /Bien cordialement,\n\nNicolas MALAGA\nSOLAR CAR 37\n06 12 04 57 00$/);
  assert.doesNotMatch(msg, /•/);
  assert.match(msg, /répondez simplement à cet e-mail/);
  // changed by hand: kept as it is
  await go(`/atelier/devis/${rid}/rediger`, { method: 'POST', form: [...base, ['message', 'Bonjour Inès, à demain !'], ['msg_auto', msg], ['action', 'garder']] });
  assert.equal(JSON.parse(sql('SELECT devis FROM requests WHERE id = ?', rid)[0].devis).message, 'Bonjour Inès, à demain !');
  // « Rédiger le message pour moi »: written again
  const again = await go(`/atelier/devis/${rid}/rediger`, { method: 'POST', form: [...base, ['message', 'Bonjour Inès, à demain !'], ['msg_auto', msg], ['action', 'message']] });
  assert.match(where(again).searchParams.get('ok'), /Message rédigé/);
  assert.match(JSON.parse(sql('SELECT devis FROM requests WHERE id = ?', rid)[0].devis).message, /garantis à vie/);
  // the preview: the address on its lines
  assert.match(await (await go(`/atelier/devis/${rid}/apercu`)).text(), /8 quai Paul Bert<br>Bâtiment B<br>37100 Tours/);
  // a pro picked: its address cut in its fields
  const pro = sql("SELECT id FROM pros WHERE name = 'Auto Plus'")[0];
  await (await import('../store.js')).db(env, 'pro/save', { id: pro.id, name: 'Auto Plus', email: 'atelier@autoplus.fr', contact: 'Paul Roy', phone: '02 47 11 22 33', discount: '10', address: '12 rue Nationale, 37000 Tours' });
  const pp = await (await go(`/atelier/devis/nouveau?pro=${pro.id}`)).text();
  assert.match(pp, /name="adresse" value="12 rue Nationale"/);
  assert.match(pp, /name="cp" value="37000"/);
  assert.match(pp, /name="ville" value="Tours"/);
});

test('« Paiements Stripe »: the money on Stripe, available and pending, the payout schedule and the last payouts', async () => {
  assert.match(await (await go('/atelier/plus')).text(), /href="\/atelier\/stripe"/);
  const p = await (await go('/atelier/stripe')).text();
  assert.match(p, /<b>120\s€<\/b><span>disponible sur Stripe/);
  assert.match(p, /<b>81\s€<\/b><span>en attente/);
  assert.match(p, /tous les jours, 7 jours après chaque paiement/);
  assert.match(p, /Tout est normal/);
  assert.match(p, /Acompte Vitres teintées/);
  assert.match(p, /arrivé le /);
  assert.match(p, /Le tout premier virement/);
  // « Virement instantané »: what can leave at once, sent on demand (about 30 minutes, 1 %)
  assert.match(p, /Virement instantané[^]*?<b class="instant__big">120\s€<\/b>[^]*?en moins de 30 minutes/);
  assert.match(p, /action="\/atelier\/stripe\/instantane"[^]*?data-confirm="Virer maintenant/);
  const too = await go('/atelier/stripe/instantane', { method: 'POST', form: { montant: '500' } });
  assert.match(new URL(too.headers.get('location'), SELF).searchParams.get('err'), /Au plus 120\s€/);
  const sent = await go('/atelier/stripe/instantane', { method: 'POST', form: { montant: '80,50' } });
  assert.match(new URL(sent.headers.get('location'), SELF).searchParams.get('ok'), /Virement instantané de 80,50\s€ lancé/);
  assert.deepEqual(globalThis.instantPayouts.at(-1).amount, 8050);
  assert.equal(globalThis.instantPayouts.at(-1).method, 'instant');
  assert.ok(globalThis.instantPayouts.at(-1).key);
});

test('the book of receipts: every money received in order (online, at the workshop), never a gift card spent nor a partner credit; its export; the monthly backup e-mailed once', async () => {
  const { db } = await import('../store.js');
  const all = await db(env, 'recettes', { from: 0, to: Date.now() + 365 * 86400000 });
  assert.ok(all.rows.length > 3);
  assert.ok(all.rows.every((r, i) => !i || r.at >= all.rows[i - 1].at));
  // the deposit at the card terminal of Hugo, 81 €
  assert.ok(all.rows.some((r) => r.how === 'tpe' && r.amount === 81 && /Hugo/.test(r.who)));
  // a partner's credit and a gift card spent are no money received
  assert.ok(!all.rows.some((r) => r.how === 'credit' || /^cadeau:/.test(r.ref)));
  assert.equal(all.total, Math.round(all.rows.reduce((a, r) => a + r.amount, 0) * 100) / 100);
  // the page of the month, its export
  const pageHtml = await (await go('/atelier/recettes')).text();
  assert.match(pageHtml, /Livre des <em>recettes<\/em>/);
  assert.match(pageHtml, /depuis le 1er janvier/);
  assert.match(await (await go('/atelier/plus')).text(), /href="\/atelier\/recettes"/);
  // (the year at the workshop: an hour ahead of the machine's clock on 31 December)
  const year = new Intl.DateTimeFormat('en-CA', { year: 'numeric', timeZone: 'Europe/Paris' }).format(new Date());
  const bytes = Buffer.from(await (await go(`/atelier/recettes.csv?annee=${year}`)).arrayBuffer());
  assert.deepEqual([...bytes.slice(0, 3)], [0xef, 0xbb, 0xbf]);
  const csv = bytes.toString('utf8').slice(1);
  assert.match(csv, /^Date;Client;Prestation;Mode de règlement;Montant \(€\);Référence\r\n/);
  assert.match(csv, /;Carte \(TPE\);81,00;/);
  // the backup now: one e-mail to the workshop, the book and the file as Excel files
  mails.length = 0;
  const sent = await go('/atelier/recettes/sauvegarde', { method: 'POST', form: {} });
  assert.match(where(sent).searchParams.get('ok'), /Sauvegarde envoyée/);
  const m = mails.find((x) => /^Livre des recettes — /.test(x.subject));
  assert.ok(m);
  assert.deepEqual(m.attachments.map((a) => a.filename.replace(/\d{4}-\d{2}/, 'M').replace(/\d{4}/, 'Y')), ['livre-des-recettes-M.csv', 'livre-des-recettes-Y-cumul.csv', 'clients-M.csv', 'rendez-vous-M.csv', 'devis-M.csv']);
  assert.match(Buffer.from(m.attachments[2].content, 'base64').toString(), /Prénom;Nom;Société;E-mail/);
  // the 1st of the month: once only
  const { monthlyBackup } = await import('../atelier.js');
  mails.length = 0;
  const first = await monthlyBackup(env, Date.now());
  const again = await monthlyBackup(env, Date.now());
  assert.ok(first.ok && !first.skipped);
  assert.ok(again.skipped);
  assert.equal(mails.filter((x) => /^Livre des recettes — /.test(x.subject)).length, 1);
});

test('a quote accepted online: its lines, the free slots for its length, the slot chosen and the deposit paid on Stripe; the appointment confirmed, the quote « Validé »', async () => {
  const q = await ask({ firstName: 'Romane', lastName: 'Blanc', email: 'romane@example.com', phone: '0698700123' });
  const lines = [['l_preset', 'vt-full-berline'], ['l_label', ''], ['l_detail', ''], ['l_qty', '1'], ['l_unit', ''], ['l_preset', ''], ['l_label', 'Déchromage des baguettes'], ['l_detail', ''], ['l_qty', '1'], ['l_unit', '80']];
  await go(`/atelier/devis/${q.id}/rediger`, { method: 'POST', form: [...lines, ['vehicule', 'Audi A4'], ['remise_type', 'percent'], ['remise', '10'], ['message', 'Bonjour Romane,'], ['accepter', '1'], ['action', 'envoyer']] });
  const token = sql('SELECT token FROM requests WHERE id = ?', q.id)[0].token;
  const site = (path, init) => worker.fetch(new Request(`${SELF}${path}`, { ...init, headers: { origin: 'https://www.solarcar37.fr', 'content-type': 'text/plain;charset=UTF-8' } }), env);
  // the quote as the client sees it: its lines, its total, the deposit, bookable
  const info = await (await site(`/api/devis?n=${q.id}&t=${token}`)).json();
  assert.deepEqual([info.lines.length, info.discount, info.total, info.deposit, info.bookable, info.booked], [2, 40, 360, 108, true, false]);
  assert.equal(info.vehicle, 'Audi A4');
  // the free slots for its length
  const sl = await (await site(`/api/devis/creneaux?n=${q.id}&t=${token}`)).json();
  assert.ok(sl.ok);
  const firstDay = sl.slots.find((d) => d.times.length);
  // one month at a time for the page's calendar (`days`), within bounds
  const month = await (await site(`/api/devis/creneaux?n=${q.id}&t=${token}&from=${sl.from}&days=31`)).json();
  assert.ok(month.slots.every((d) => d.date >= sl.from && d.date <= addDays(sl.from, 30)));
  assert.ok(month.slots.length >= sl.slots.length);
  const one = await (await site(`/api/devis/creneaux?n=${q.id}&t=${token}&from=${firstDay.date}&days=1`)).json();
  assert.deepEqual(one.slots.map((d) => d.date), [firstDay.date]);
  assert.ok((await (await site(`/api/devis/creneaux?n=${q.id}&t=${token}&from=${sl.from}&days=900`)).json()).slots.every((d) => d.date <= addDays(sl.from, 41)));
  // a wrong token, no terms, a taken time: refused
  assert.equal((await (await site('/api/devis/reserver', { method: 'POST', body: JSON.stringify({ n: q.id, t: 'x'.repeat(32), date: firstDay.date, time: firstDay.times[0], consent: { terms: true, early: true } }) })).json()).ok, false);
  assert.match((await (await site('/api/devis/reserver', { method: 'POST', body: JSON.stringify({ n: q.id, t: token, date: firstDay.date, time: firstDay.times[0], consent: {} }) })).json()).error, /conditions de réservation/);
  assert.match((await (await site('/api/devis/reserver', { method: 'POST', body: JSON.stringify({ n: q.id, t: token, date: firstDay.date, time: '03:00', consent: { terms: true, early: true } }) })).json()).error, /vient d’être pris/);
  // booked: the payment page at once (no payment e-mail), the slot held, the quote « Lien de paiement envoyé »
  mails.length = 0;
  const booked = await (await site('/api/devis/reserver', { method: 'POST', body: JSON.stringify({ n: q.id, t: token, date: firstDay.date, time: firstDay.times[0], consent: { terms: true, early: true } }) })).json();
  assert.ok(booked.ok);
  assert.match(booked.url, /checkout/);
  assert.equal(mails.filter((m) => m.to[0] === 'romane@example.com').length, 0);
  const link = sql("SELECT * FROM links WHERE canal = 'devis'")[0];
  assert.deepEqual([link.total, link.due, link.mode], [360, 108, 'deposit']);
  assert.equal(sql('SELECT status FROM requests WHERE id = ?', q.id)[0].status, 'lien');
  // paid: the appointment confirmed, the quote « Validé », the client's confirmation e-mail; no second booking
  const s = sessions.get(link.session);
  Object.assign(s, { status: 'complete', payment_status: 'paid' });
  assert.equal((await hook({ type: 'checkout.session.completed', data: { object: s } })).status, 200);
  assert.equal(sql('SELECT status FROM requests WHERE id = ?', q.id)[0].status, 'valide');
  const bk = sql('SELECT total, paid, items FROM bookings WHERE session = ?', link.session)[0];
  assert.deepEqual([bk.total, bk.paid], [360, 108]);
  assert.match(bk.items, /Vitres teintées — Complet/);
  assert.match(mails.find((m) => m.to[0] === 'romane@example.com').html, /votre acompte de [\d,]+\s€ est bien reçu/);
  const after = await (await site(`/api/devis?n=${q.id}&t=${token}`)).json();
  assert.deepEqual([after.booked, after.bookable], [true, false]);
  assert.match((await (await site('/api/devis/reserver', { method: 'POST', body: JSON.stringify({ n: q.id, t: token, date: firstDay.date, time: firstDay.times[0], consent: { terms: true, early: true } }) })).json()).error, /déjà son rendez-vous/);
});

test('a quote’s payment page left halfway: back on the quote, the slot free at once with its next days, the gift card whole again; the same when Stripe’s page expires; a slot fixed by the workshop waits', async () => {
  const { db } = await import('../store.js');
  const post = async (path, body) => (await worker.fetch(new Request(`${SELF}${path}`, { method: 'POST', body: JSON.stringify(body), headers: { origin: 'https://www.solarcar37.fr', 'content-type': 'text/plain;charset=UTF-8' } }), env)).json();
  const q = await ask({ firstName: 'Nora', lastName: 'Retour', email: 'nora.retour@example.com', phone: '0698711901' });
  const card = (await db(env, 'gift/create', { amount: 50, paid: 50, look: 'or', toName: 'Nora', delivery: 'moi', buyer: {}, source: 'atelier', now: Date.now() })).row.code;
  // two days of work: the morning and the afternoon of the first day, then of the next one
  await go(`/atelier/devis/${q.id}/rediger`, { method: 'POST', form: [['l_preset', ''], ['l_label', 'Covering du toit et des montants'], ['l_detail', ''], ['l_qty', '1'], ['l_unit', '900'], ['vehicule', 'Audi A3'], ['duree', '960'], ['message', 'Bonjour Nora,'], ['accepter', '1'], ['action', 'envoyer']] });
  const quoted = { n: q.id, t: sql('SELECT token FROM requests WHERE id = ?', q.id)[0].token };
  const slots = async () => (await (await worker.fetch(new Request(`${SELF}/api/devis/creneaux?n=${quoted.n}&t=${quoted.t}`, { headers: { origin: 'https://www.solarcar37.fr' } }), env)).json()).slots;
  const [date, time] = ((d) => [d.date, d.times[0]])((await slots()).at(-1));
  const order = { ...quoted, date, time, gift: card, consent: { terms: true, early: true } };
  const blocks = (id) => cal[CAR].filter((e) => e.status !== 'cancelled' && (e.id === id || e.extendedProperties?.private?.suiteOf === id)).length;
  const last = () => sql("SELECT l.* FROM links l JOIN clients c ON c.id = l.client_id WHERE c.email = 'nora.retour@example.com' ORDER BY l.id DESC LIMIT 1")[0];
  assert.ok((await post('/api/devis/reserver', order)).ok);
  let link = last();
  assert.equal(blocks(link.event), 4);
  assert.equal(sql('SELECT COUNT(*) AS n FROM gift_holds WHERE code = ?', card)[0].n, 1);
  // Stripe's arrow leads to the quote, its slot chosen again
  assert.equal(sessions.get(link.session).cancel_url, `https://www.solarcar37.fr/devis/?n=${quoted.n}&t=${quoted.t}&choix=1&creneau=${date}T${time}&annule=1`);
  assert.deepEqual(await post('/api/checkout/annule', { ...quoted, t: 'x'.repeat(32) }), { ok: false });
  assert.deepEqual(await post('/api/checkout/annule', quoted), { ok: true });
  assert.equal(blocks(link.event), 0);
  assert.equal(sql('SELECT COUNT(*) AS n FROM gift_holds WHERE code = ?', card)[0].n, 0);
  assert.deepEqual([last().status, sql('SELECT status FROM requests WHERE id = ?', q.id)[0].status], ['annule', 'envoye']);
  assert.ok((await slots()).find((d) => d.date === date)?.times.includes(time));
  // the same slot, the same card, once more; this time Stripe's page runs out: nothing is left behind
  assert.ok((await post('/api/devis/reserver', order)).ok);
  link = last();
  assert.equal(blocks(link.event), 4);
  Object.assign(sessions.get(link.session), { status: 'expired' });
  assert.equal((await hook({ type: 'checkout.session.expired', data: { object: sessions.get(link.session) } })).status, 200);
  assert.equal(blocks(link.event), 0);
  assert.equal(last().status, 'expire');
  // « RDV fixé + acompte »: the client leaves the payment page, the slot is still kept for the time said
  await go(`/atelier/devis/${q.id}/rediger`, { method: 'POST', form: [['l_preset', ''], ['l_label', 'Covering du toit et des montants'], ['l_detail', ''], ['l_qty', '1'], ['l_unit', '900'], ['vehicule', 'Audi A3'], ['duree', '960'], ['apres', 'rdv'], ['message', 'Bonjour Nora,'], ['rdv_date', date], ['rdv_heure', time], ['action', 'envoyer']] });
  link = last();
  assert.equal(link.status, 'attente');
  assert.equal(sessions.get(link.session).cancel_url, `https://www.solarcar37.fr/devis/?n=${quoted.n}&t=${quoted.t}`);
  assert.deepEqual(await post('/api/checkout/annule', quoted), { ok: false });
  assert.deepEqual(await post('/api/checkout/annule', { session: link.session }), { ok: false });
  assert.equal(blocks(link.event), 4);
  // paid: each of its blocks says so
  const s = sessions.get(link.session);
  Object.assign(s, { status: 'complete', payment_status: 'paid' });
  assert.equal((await hook({ type: 'checkout.session.completed', data: { object: s } })).status, 200);
  const all = cal[CAR].filter((e) => e.id === link.event || e.extendedProperties?.private?.suiteOf === link.event);
  assert.deepEqual(all.map((e) => [/Payé en ligne/.test(e.description), /en cours/.test(`${e.summary} ${e.description}`)]), Array(4).fill([true, false]));
  assert.deepEqual(await post('/api/checkout/annule', { session: link.session }), { ok: false });
  assert.equal(blocks(link.event), 4);
});

test('a quote booked online with a promotion code and a gift card (one of each): the sums shown, the deposit less the card on Stripe, or confirmed at once when the card pays it', async () => {
  const site = (path, init) => worker.fetch(new Request(`${SELF}${path}`, { ...init, headers: { origin: 'https://www.solarcar37.fr', 'content-type': 'text/plain;charset=UTF-8' } }), env);
  const today = utcToZoned(Date.now(), 'Europe/Paris').date;
  assert.ok((await db(env, 'promo/save', { code: 'DEVIS15', label: 'Test devis', percent: 15, starts: addDays(today, -1), ends: addDays(today, 30), services: [] })).ok);
  const card = async (amount) => (await db(env, 'gift/create', { amount, paid: amount, look: 'or', toName: 'Kayrian', delivery: 'moi', buyer: {}, source: 'atelier', now: Date.now() })).row.code;
  const written = async (first, email) => {
    const q = await ask({ firstName: first, lastName: 'Devis', email, phone: `069870${String(Math.floor(Math.random() * 9000) + 1000)}` });
    const lines = [['l_preset', 'vt-full-berline'], ['l_label', ''], ['l_detail', ''], ['l_qty', '1'], ['l_unit', ''], ['l_preset', ''], ['l_label', 'Déchromage des baguettes'], ['l_detail', ''], ['l_qty', '1'], ['l_unit', '80']];
    await go(`/atelier/devis/${q.id}/rediger`, { method: 'POST', form: [...lines, ['vehicule', 'Audi A4'], ['remise_type', 'percent'], ['remise', '10'], ['message', `Bonjour ${first},`], ['accepter', '1'], ['action', 'envoyer']] });
    return { n: q.id, t: sql('SELECT token FROM requests WHERE id = ?', q.id)[0].token };
  };
  const price = async (d, body) => (await site('/api/devis/prix', { method: 'POST', body: JSON.stringify({ ...d, ...body }) })).json();
  const d1 = await written('Kayrian', 'kayrian@example.com');
  // 400 € of lines: the code on them (−60 €), then the quote's own 10 % (−40 €): 300 €, deposit 30 % = 90 €
  let p = await price(d1, { code: 'devis15' });
  assert.deepEqual([p.ok, p.before, p.total, p.deposit, p.dueNow, p.code.code, p.code.off], [true, 360, 300, 90, 90, 'DEVIS15', 60]);
  // a card typed as the code: said to go in « Carte cadeau »; a promotion code as the card: refused
  const c50 = await card(50);
  p = await price(d1, { code: c50 });
  assert.deepEqual([p.ok, p.field, p.move], [false, 'code', c50]);
  assert.equal((await price(d1, { gift: 'DEVIS15' })).field, 'gift');
  // the code and a 50 € card: 40 € to pay now
  p = await price(d1, { code: 'DEVIS15', gift: c50 });
  assert.deepEqual([p.total, p.deposit, p.gift.amount, p.dueNow], [300, 90, 50, 40]);
  // booked: Stripe asks 40 €, the card's 50 € set aside; paid: the appointment, the card spent, the code counted
  const sl = await (await site(`/api/devis/creneaux?n=${d1.n}&t=${d1.t}`)).json();
  const day1 = sl.slots.find((d) => d.times.length);
  const booked = await (await site('/api/devis/reserver', { method: 'POST', body: JSON.stringify({ ...d1, date: day1.date, time: day1.times[0], code: 'DEVIS15', gift: c50, consent: { terms: true, early: true } }) })).json();
  assert.ok(booked.ok, booked.error);
  const link = sql("SELECT l.* FROM links l JOIN clients c ON c.id = l.client_id WHERE l.canal = 'devis' AND c.email = 'kayrian@example.com'")[0];
  assert.deepEqual([link.total, link.due], [300, 40]);
  const s = sessions.get(link.session);
  assert.equal(s.amount_total, 4000);
  assert.deepEqual([s.metadata.code, s.metadata.gift, s.metadata.giftAmount], ['DEVIS15', c50, '50']);
  assert.equal(sql('SELECT amount FROM gift_holds WHERE code = ?', c50)[0].amount, 50);
  Object.assign(s, { status: 'complete', payment_status: 'paid' });
  assert.equal((await hook({ type: 'checkout.session.completed', data: { object: s } })).status, 200);
  const bk = sql('SELECT total, paid, code, gift, gift_amount FROM bookings WHERE session = ?', link.session)[0];
  assert.deepEqual([bk.total, bk.paid, bk.code, bk.gift, bk.gift_amount], [300, 90, 'DEVIS15', c50, 50]);
  assert.equal(sql('SELECT balance FROM gifts WHERE code = ?', c50)[0].balance, 0);
  assert.equal(sql("SELECT uses FROM promos WHERE code = 'DEVIS15'")[0].uses, 1);
  assert.equal(sql('SELECT status FROM requests WHERE id = ?', d1.n)[0].status, 'valide');
  // a card that pays the whole deposit: confirmed at once, no payment page
  const d2 = await written('Lou', 'lou.devis@example.com');
  const c100 = await card(100);
  p = await price(d2, { gift: c100 });
  assert.deepEqual([p.total, p.deposit, p.gift.amount, p.dueNow], [360, 108, 100, 8]);
  const c200 = await card(200);
  p = await price(d2, { gift: c200 });
  assert.equal(p.dueNow, 0);
  const sl2 = await (await site(`/api/devis/creneaux?n=${d2.n}&t=${d2.t}`)).json();
  const day2 = sl2.slots.find((d) => d.date !== day1.date && d.times.length) || sl2.slots.find((d) => d.times.length);
  mails.length = 0;
  const n = sessions.size;
  const now2 = await (await site('/api/devis/reserver', { method: 'POST', body: JSON.stringify({ ...d2, date: day2.date, time: day2.times.at(-1), gift: c200, consent: { terms: true, early: true } }) })).json();
  assert.ok(now2.ok, now2.error);
  assert.equal(sessions.size, n);
  assert.match(now2.url, /\/reservation\/confirmee\/\?session=cadeau-[0-9a-f]{24}$/);
  const id = new URL(now2.url).searchParams.get('session');
  const bk2 = sql('SELECT total, paid, gift, gift_amount FROM bookings WHERE session = ?', id)[0];
  assert.deepEqual([bk2.total, bk2.paid, bk2.gift, bk2.gift_amount], [360, 200, c200, 200]);
  assert.equal(sql('SELECT balance FROM gifts WHERE code = ?', c200)[0].balance, 0);
  assert.equal(sql('SELECT status FROM requests WHERE id = ?', d2.n)[0].status, 'valide');
  assert.ok(mails.some((m) => m.to[0] === 'lou.devis@example.com'));
  const done = await (await worker.fetch(new Request(`${SELF}/api/booking?session=${id}`, { headers: { origin: 'https://www.solarcar37.fr' } }), env)).json();
  assert.deepEqual([done.paid, done.gift.amount], [true, 200]);
});

test('a quote written with a promotion code and the gift card of the client (Clément): 420 € − 15 % = 357 €, the card − 20 €: 337 € to pay; the card spent when he pays', async () => {
  const site = (path, init) => worker.fetch(new Request(`${SELF}${path}`, { ...init, headers: { origin: 'https://www.solarcar37.fr', 'content-type': 'text/plain;charset=UTF-8' } }), env);
  const { db } = await import('../store.js');
  const today = utcToZoned(Date.now(), 'Europe/Paris').date;
  assert.ok((await db(env, 'promo/save', { code: 'NOELDEVIS', label: 'Noël', percent: 15, starts: addDays(today, -1), ends: addDays(today, 30), services: [] })).ok);
  const q = await ask({ firstName: 'Clément', lastName: 'Fleureau', email: 'clement.fleureau@example.com', phone: '0698711222' });
  const clientId = sql('SELECT client_id FROM requests WHERE id = ?', q.id)[0].client_id;
  const card = (await db(env, 'gift/create', { amount: 20, paid: 0, look: 'noel', toName: 'Clément Fleureau', delivery: 'moi', clientId, source: 'campagne', note: 'Noël 2026', now: Date.now() })).row.code;
  // the editor: the promotion codes going on, the client's card
  let page = await (await go(`/atelier/devis/${q.id}/rediger`)).text();
  assert.match(page, /name="code_promo"[\s\S]*value="NOELDEVIS" data-pct="15"/);
  assert.match(page, new RegExp(`name="carte"[\\s\\S]*value="${card}" data-amount="20"`));
  const form = (extra) => [['l_preset', ''], ['l_label', 'Vitres teintées complètes Tesla Model 3'], ['l_detail', 'Lunette arrière entière'], ['l_qty', '1'], ['l_unit', '420'], ['vehicule', 'Tesla Model 3'], ['remise_type', 'percent'], ['remise', ''], ['message', 'Bonjour Clément,'], ['accepter', '1'], ...extra];
  // a code that does not exist: refused, taken off
  const bad = await go(`/atelier/devis/${q.id}/rediger`, { method: 'POST', form: form([['code_promo', 'FAUX'], ['carte', card], ['action', 'garder']]) });
  assert.match(where(bad).searchParams.get('err'), /Code FAUX/);
  // the code and the card: 420 − 63 = 357, the card 20: 337 to pay
  await go(`/atelier/devis/${q.id}/rediger`, { method: 'POST', form: form([['code_promo', 'NOELDEVIS'], ['carte', card], ['action', 'garder']]) });
  const d = JSON.parse(sql('SELECT devis FROM requests WHERE id = ?', q.id)[0].devis);
  assert.deepEqual([d.code, d.codeOff, d.gift, d.giftAmount], ['NOELDEVIS', 63, card, 20]);
  page = await (await go(`/atelier/devis/${q.id}/apercu`)).text();
  assert.match(page, /Code NOELDEVIS \(−15 %\)<\/span><span>−\s63\s€/);
  assert.match(page, /TOTAL NET<\/span><b>357\s€/);
  assert.match(page, new RegExp(`Carte cadeau ${card}</span><span>−\\s20\\s€`));
  assert.match(page, /Reste à payer<\/b><b>337\s€/);
  const pdf = await go(`/atelier/devis/${q.id}/rediger`, { method: 'POST', form: form([['code_promo', 'NOELDEVIS'], ['carte', card], ['action', 'pdf']]) });
  assert.equal(pdf.headers.get('content-type'), 'application/pdf');
  // sent: the client's page has the code, the card, what is left to pay
  await go(`/atelier/devis/${q.id}/rediger`, { method: 'POST', form: form([['code_promo', 'NOELDEVIS'], ['carte', card], ['action', 'envoyer']]) });
  const token = sql('SELECT token FROM requests WHERE id = ?', q.id)[0].token;
  const info = await (await site(`/api/devis?n=${q.id}&t=${token}`)).json();
  assert.deepEqual([info.total, info.discount, info.promo.code, info.promo.off, info.gift.code, info.gift.amount, info.deposit], [357, 63, 'NOELDEVIS', 63, card, 20, 107.1]);
  // its sums before booking: the quote's code and card, nothing to type; another code or card: no
  let p = await (await site('/api/devis/prix', { method: 'POST', body: JSON.stringify({ n: q.id, t: token }) })).json();
  assert.deepEqual([p.ok, p.total, p.deposit, p.gift.amount, p.dueNow, p.code.code], [true, 357, 107.1, 20, 87.1, 'NOELDEVIS']);
  p = await (await site('/api/devis/prix', { method: 'POST', body: JSON.stringify({ n: q.id, t: token, code: 'AUTRE' }) })).json();
  assert.match(p.error, /déjà le code NOELDEVIS/);
  // booked online: Stripe asks 87,10 €, the card set aside; paid: the card spent, the booking right
  const sl = await (await site(`/api/devis/creneaux?n=${q.id}&t=${token}`)).json();
  const day = sl.slots.find((x) => x.times.length);
  const booked = await (await site('/api/devis/reserver', { method: 'POST', body: JSON.stringify({ n: q.id, t: token, date: day.date, time: day.times[0], consent: { terms: true, early: true } }) })).json();
  assert.ok(booked.ok, booked.error);
  const link = sql("SELECT l.* FROM links l JOIN clients c ON c.id = l.client_id WHERE c.email = 'clement.fleureau@example.com'")[0];
  const s = sessions.get(link.session);
  assert.equal(s.amount_total, 8710);
  assert.deepEqual([s.metadata.gift, s.metadata.giftAmount], [card, '20']);
  Object.assign(s, { status: 'complete', payment_status: 'paid' });
  assert.equal((await hook({ type: 'checkout.session.completed', data: { object: s } })).status, 200);
  const bk = sql('SELECT total, paid, gift, gift_amount FROM bookings WHERE session = ?', link.session)[0];
  assert.deepEqual([bk.total, bk.paid, bk.gift, bk.gift_amount], [357, 107.1, card, 20]);
  assert.equal(sql('SELECT balance FROM gifts WHERE code = ?', card)[0].balance, 0);
});

test('« RDV sans prestation » from a quote (Cédric, 4 December 2026): the client filled in, 30 min blocked in the agenda, no deposit; the confirmation seen first, then sent with the event; noted in the quote', async () => {
  const q = await ask({ firstName: 'Cédric', lastName: 'Tété', email: 'cedric.tt@example.com', phone: '0698711777', services: 'Vitres teintées' });
  // the quote page: the button
  let page = await (await go(`/atelier/devis/${q.id}`)).text();
  assert.match(page, new RegExp(`href="/atelier/rencontre\\?devis=${q.id}"[^>]*>[^]*?RDV sans prestation`));
  // the form: the client, his e-mail and a reason written already; the confirmation ticked
  page = await (await go(`/atelier/rencontre?devis=${q.id}`)).text();
  assert.match(page, /name="devis" value="\d+"/);
  assert.match(page, /name="client" required autocomplete="off" placeholder="Prénom Nom" value="Cédric Tété"/);
  assert.match(page, /name="email" type="email" autocomplete="off" value="cedric\.tt@example\.com"/);
  assert.match(page, /value="Renseignements face au véhicule \(Vitres teintées\)"/);
  assert.match(page, /name="confirmer" value="1" checked/);
  let day = addDays(utcToZoned(Date.now(), 'Europe/Paris').date, 12);
  while (new Date(`${day}T12:00:00Z`).getUTCDay() !== 2) day = addDays(day, 1);
  const form = { devis: String(q.id), date: day, heure: '15:00', duree: '30', objet: 'Renseignements face au véhicule', client: 'Cédric Tété', tel: '0698711777', email: 'cedric.tt@example.com', vehicule: 'Audi TT', confirmer: '1', mot: 'Pensez à venir avec la voiture propre.' };
  // seen first: nothing sent, nothing in the agenda
  mails.length = 0;
  const n0 = cal[CAR].length;
  const seen = await (await go('/atelier/rencontre/apercu', { method: 'POST', form })).text();
  assert.match(seen, /Comme convenu, je vous confirme notre rendez-vous à l’atelier mardi \d+ \S+ à 15 h 00\./);
  assert.match(seen, /Pensez à venir avec la voiture propre\./);
  assert.equal(mails.length, 0);
  assert.equal(cal[CAR].length, n0);
  // noted: 30 min blocked, the confirmation sent with the event, back on the quote, a note there
  const res = await go('/atelier/rencontre', { method: 'POST', form });
  assert.equal(where(res).pathname, `/atelier/devis/${q.id}`);
  assert.match(where(res).searchParams.get('ok'), /^RDV noté le mardi \d+ \S+ à 15 h 00 \(30 min\) avec Cédric Tété : le créneau est bloqué, confirmation envoyée à cedric\.tt@example\.com\.$/);
  const ev = cal[CAR].at(-1);
  assert.match(ev.summary, /^RDV Renseignements face au véhicule — Cédric Tété$/);
  assert.notEqual(ev.transparency, 'transparent');
  assert.equal(Date.parse(ev.end.dateTime) - Date.parse(ev.start.dateTime), 30 * 60000);
  assert.equal(ev.start.dateTime, new Date(zonedToUtc(day, '15:00', TZ)).toISOString());
  const m = mails.find((x) => x.to[0] === 'cedric.tt@example.com');
  assert.match(m.subject, /^Votre rendez-vous du mardi \d+ \S+ à 15 h 00 à l’atelier$/);
  assert.match(m.html, /Rendez-vous confirmé/);
  assert.match(m.html, /Objet[\s\S]*Renseignements face au véhicule/);
  assert.doesNotMatch(m.html, /acompte|€/);
  assert.equal(m.attachments[0].filename, 'rendez-vous-solar-car-37.ics');
  assert.match(sql("SELECT text FROM messages WHERE request_id = ? AND dir = 'note' ORDER BY id DESC LIMIT 1", q.id)[0].text, /Rendez-vous sans prestation noté le mardi .+ à 15 h 00 \(30 min\) : Renseignements face au véhicule\. Confirmation envoyée à cedric\.tt@example\.com\./);
  // unticked: in the agenda only, nothing sent
  mails.length = 0;
  const quiet = await go('/atelier/rencontre', { method: 'POST', form: { ...form, heure: '16:00', confirmer: '' } });
  assert.match(where(quiet).searchParams.get('ok'), /rien n’a été envoyé au client/);
  assert.equal(mails.length, 0);
});

test('« Nouveau RDV » for a client with a gift card (9 December 2026): its active cards offered (search and page), one touch; the card taken off the recap, the word drafted and the e-mail', async () => {
  const { db } = await import('../store.js');
  const q = await ask({ firstName: 'Gaëlle', lastName: 'Carton', email: 'gaelle.carton@example.com', phone: '0698711888' });
  const clientId = sql('SELECT client_id FROM requests WHERE id = ?', q.id)[0].client_id;
  const card = (await db(env, 'gift/create', { amount: 20, paid: 0, look: 'noel', toName: 'Gaëlle Carton', delivery: 'moi', clientId, source: 'campagne', now: Date.now() })).row.code;
  // the client search: her cards with her
  const found = await (await go('/atelier/rdv/clients?q=Carton')).json();
  assert.deepEqual(found.clients.find((c) => c.id === clientId).gifts.map((g) => [g.code, g.balance]), [[card, 20]]);
  // the page opened for her: the card to touch under « Carte cadeau »
  const page = await (await go(`/atelier/rdv/nouveau?client=${clientId}`)).text();
  assert.match(page, new RegExp(`data-cardchips><p class="hint"[^>]*>Ses cartes actives \\(touchez pour l’utiliser\\) :</p><button type="button" class="slot" aria-pressed="false" data-card="${card}">${card} · 20\\s€`));
  // the promotion codes going on: one touch (10 December 2026); the members' ones and those used up not offered
  const today = utcToZoned(Date.now(), 'Europe/Paris').date;
  await db(env, 'promo/save', { code: 'TOUCHE15', label: 'Test', percent: 15, services: ['tint'], starts: today, ends: addDays(today, 5) });
  await db(env, 'promo/save', { code: 'MEMBRE10', label: 'Test', percent: 10, starts: today, ends: addDays(today, 5), members: true });
  await db(env, 'promo/save', { code: 'FINI20', label: 'Test', amount: 20, maxUses: 1, starts: today, ends: addDays(today, 5) });
  env.ATELIER.db.prepare("UPDATE promos SET uses = 1 WHERE code = 'FINI20'").run();
  const withCode = await (await go(`/atelier/rdv/nouveau?client=${clientId}`)).text();
  assert.match(withCode, /data-codechips><p class="hint"[^>]*>Codes en cours \(touchez pour l’appliquer\) :<\/p>[^]*?<button type="button" class="slot" aria-pressed="false" data-code="TOUCHE15">TOUCHE15 · −15 % <small>\(Vitres teintées\)<\/small><\/button>/);
  assert.doesNotMatch(withCode, /data-code="MEMBRE10"|data-code="FINI20"/);
  // chosen already (the form sent back): lit
  const back2 = await (await go('/atelier/rdv/nouveau', { method: 'POST', form: { prenom: 'Gaëlle', email: 'gaelle.carton@example.com', code: 'TOUCHE15', carte: card } })).text();
  assert.match(back2, /class="slot is-on" aria-pressed="true" data-code="TOUCHE15"/);
  assert.match(back2, new RegExp(`class="slot is-on" aria-pressed="true" data-card="${card}"`));
  let day = addDays(utcToZoned(Date.now(), 'Europe/Paris').date, 60);
  while ([0, 6].includes(new Date(`${day}T12:00:00Z`).getUTCDay())) day = addDays(day, 1);
  const form = { prenom: 'Gaëlle', nom: 'Carton', email: 'gaelle.carton@example.com', tel: '0698711888', canal: 'telephone', marque: 'Tesla', modele: 'Model 3', x_label: 'Vitres teintées — Complet', x_prix: '357', x_min: '480', date: day, heure: '08:00', mode: 'deposit', carte: card };
  // the recap and the word: 357 €, the card −20 €, 337 € left, 87,10 € online, 249,90 € at the workshop
  const pr = await (await go('/atelier/rdv/prix', { method: 'POST', form })).json();
  assert.match(pr.html, new RegExp(`Carte cadeau <span class="code">${card}</span></span><b>−20\\s€`));
  assert.match(pr.html, /Reste à payer<\/span><b>337\s€/);
  assert.match(pr.html, /Acompte en ligne \(30 %\)<\/span><b>87,10\s€/);
  assert.match(pr.html, /À régler à l’atelier<\/span><b>249,90\s€/);
  assert.match(pr.draft, /soit 357\s€ au total\. Votre carte cadeau de 20\s€ est déduite : il reste 337\s€\./);
  assert.match(pr.draft, /régler l’acompte de 87,10\s€ avec le bouton ci-dessous ; le reste, 249,90\s€, se règle à l’atelier/);
  // the e-mail seen first: the card in it, the right rest
  const seen = await (await go('/atelier/rdv/apercu', { method: 'POST', form })).text();
  assert.match(seen, /Carte cadeau[\s\S]*−\s20\s€/);
  assert.match(seen, /À régler à l’atelier[\s\S]*249,90\s€/);
  // on the spot: the card spent with the booking, the rest at the workshop
  const none = await (await go('/atelier/rdv/prix', { method: 'POST', form: { ...form, mode: 'none' } })).json();
  assert.match(none.draft, /Votre carte cadeau de 20\s€ est déduite : il reste 337\s€\.\n\nLe reste, 337\s€, se règle à l’atelier le jour du rendez-vous\./);
  // a code that is not a card: said
  const bad = await (await go('/atelier/rdv/prix', { method: 'POST', form: { ...form, carte: 'FAUX-CODE' } })).json();
  assert.match(bad.html, /msg--err/);
});

test('« Modifier le rendez-vous » (Lucas, 10 December 2026): a booking sent without its gift card and discount, opened again filled in, sent again — the old link cancelled, the card taken this time; « Enregistrer et envoyer » asks first', async () => {
  const { db } = await import('../store.js');
  const q = await ask({ firstName: 'Lucas', lastName: 'Echevin', email: 'lucas.echevin@example.com', phone: '0698711999' });
  const clientId = sql('SELECT client_id FROM requests WHERE id = ?', q.id)[0].client_id;
  const card = (await db(env, 'gift/create', { amount: 20, paid: 0, look: 'noel', toName: 'Lucas Echevin', delivery: 'moi', clientId, source: 'campagne', now: Date.now() })).row.code;
  let day = addDays(utcToZoned(Date.now(), 'Europe/Paris').date, 130);
  while ([0, 6].includes(new Date(`${day}T12:00:00Z`).getUTCDay())) day = addDays(day, 1);
  // the page: « Enregistrer et envoyer » asks first
  let page = await (await go('/atelier/rdv/nouveau')).text();
  assert.equal((page.match(/data-confirm="Envoyer ce rendez-vous au client maintenant \? Vérifiez avant : la carte cadeau, le code promo, la remise et l’acompte\."/g) || []).length, 2);
  // sent without the card nor the discount: 300 €, 90 € online
  let r = await go('/atelier/rdv/nouveau', { method: 'POST', form: { prenom: 'Lucas', nom: 'Echevin', email: 'lucas.echevin@example.com', tel: '0698711999', canal: 'telephone', marque: 'Audi', modele: 'A3', x_label: 'Vitres teintées — 3/4 arrière', x_prix: '300', x_min: '240', date: day, heure: '08:00', mode: 'deposit', force: '1' } });
  assert.equal(r.status, 303, await r.clone().text());
  const first = sql("SELECT l.* FROM links l JOIN clients c ON c.id = l.client_id WHERE c.email = 'lucas.echevin@example.com'")[0];
  assert.deepEqual([first.total, first.due, first.status], [300, 90, 'attente']);
  // « Modifier le rendez-vous » on its page, the form filled in again
  page = await (await go(`/atelier/rdv/lien/${first.id}`)).text();
  assert.match(page, new RegExp(`href="/atelier/rdv/nouveau\\?remplace=${first.id}"`));
  page = await (await go(`/atelier/rdv/nouveau?remplace=${first.id}`)).text();
  assert.match(page, new RegExp(`name="remplace" value="${first.id}"`));
  assert.match(page, /Vous modifiez un rendez-vous déjà envoyé/);
  assert.match(page, /name="prenom" value="Lucas"/);
  assert.match(page, /name="x_label"[^>]*value="Vitres teintées — 3\/4 arrière"/);
  assert.match(page, new RegExp(`name="date"[^>]*value="${day}"`));
  // his card and a 10 % discount this time: 270 €, card −20 €, 81 − 20 = 61 € online
  mails.length = 0;
  r = await go('/atelier/rdv/nouveau', { method: 'POST', form: { remplace: String(first.id), prenom: 'Lucas', nom: 'Echevin', email: 'lucas.echevin@example.com', tel: '0698711999', canal: 'telephone', marque: 'Audi', modele: 'A3', x_label: 'Vitres teintées — 3/4 arrière', x_prix: '300', x_min: '240', date: day, heure: '08:00', mode: 'deposit', carte: card, remise: '10', remise_type: 'percent', note: '' } });
  assert.equal(r.status, 303, await r.clone().text());
  assert.match(where(r).searchParams.get('ok'), /^Rendez-vous corrigé : l’ancien lien est annulé, le client a reçu le rendez-vous corrigé avec son nouveau lien\.$/);
  const links = sql("SELECT l.* FROM links l JOIN clients c ON c.id = l.client_id WHERE c.email = 'lucas.echevin@example.com' ORDER BY l.id");
  assert.deepEqual(links.map((x) => x.status), ['annule', 'attente']);
  assert.deepEqual([links[1].total, links[1].due, links[1].gift, links[1].gift_amount], [270, 61, card, 20]);
  // the old slot freed, one only in the agenda
  assert.ok(!cal[CAR].some((e) => e.id === first.event));
  const m = mails.find((x) => x.to[0] === 'lucas.echevin@example.com');
  assert.match(m.html, /Voici votre rendez-vous corrigé/);
  assert.match(m.html, /Le lien de paiement envoyé précédemment n’est plus valable/);
  assert.match(m.html, /Carte cadeau[\s\S]*−\s20\s€/);
  // paid meanwhile: nothing replaced
  const done = links[1];
  env.ATELIER.db.prepare('UPDATE links SET status = ? WHERE id = ?').run('paye', done.id);
  r = await go('/atelier/rdv/nouveau', { method: 'POST', form: { remplace: String(done.id), prenom: 'Lucas', nom: 'Echevin', email: 'lucas.echevin@example.com', x_label: 'X', x_prix: '10', x_min: '60', date: day, heure: '08:00', mode: 'deposit' } });
  assert.match(await r.text(), /vient d’être payé par le client/);
});

test('a « Nouveau RDV » answering no quote (10 December 2026): its quote written by itself in « Devis » — the services, the discount, the gift card — linked to the appointment; corrected with it, never twice', async () => {
  const { db } = await import('../store.js');
  let day = addDays(utcToZoned(Date.now(), 'Europe/Paris').date, 140);
  while ([0, 6].includes(new Date(`${day}T12:00:00Z`).getUTCDay())) day = addDays(day, 1);
  const month = utcToZoned(Date.now(), 'Europe/Paris').date.slice(0, 7);
  const asked0 = (await db(env, 'month/summary', { month })).asked;
  const base = { prenom: 'Inès', nom: 'Autodevis', email: 'ines.autodevis@example.com', tel: '0698711401', canal: 'telephone', marque: 'Renault', modele: 'Clio', plaque: 'ab-123-cd', date: day, heure: '08:00', mode: 'deposit', force: '1', note: '' };
  let r = await go('/atelier/rdv/nouveau', { method: 'POST', form: [...Object.entries({ ...base, remise: '50', remise_type: 'amount' }), ['x_label', 'Vitres teintées — 3/4 arrière'], ['x_prix', '300'], ['x_min', '240'], ['x_label', 'Feux arrière teintés'], ['x_prix', '100'], ['x_min', '60']] });
  assert.equal(r.status, 303, await r.clone().text());
  const link = sql("SELECT l.* FROM links l JOIN clients c ON c.id = l.client_id WHERE c.email = 'ines.autodevis@example.com'")[0];
  assert.deepEqual([link.total, link.status], [350, 'attente']);
  let quotes = sql("SELECT q.* FROM requests q JOIN clients c ON c.id = q.client_id WHERE c.email = 'ines.autodevis@example.com'");
  assert.equal(quotes.length, 1);
  const q = quotes[0];
  assert.match(where(r).searchParams.get('ok'), new RegExp(`Devis D-\\d{6}-${String(q.id).padStart(4, '0')} rédigé automatiquement \\(onglet Devis\\)\\.$`));
  assert.deepEqual([q.status, q.link, q.amount, q.unread], ['lien', link.id, 350, 0]);
  let d = JSON.parse(q.devis);
  assert.deepEqual(d.lines.map((l) => [l.label, l.qty, l.unit]), [['Vitres teintées — 3/4 arrière', 1, 300], ['Feux arrière teintés', 1, 100]]);
  assert.deepEqual([d.auto, d.accept, d.remiseType, d.remise, d.vehicle, d.plate], [true, false, 'amount', 50, 'Renault Clio', 'AB-123-CD']);
  // not a quote asked: the month's quotes (asked, won) without it
  assert.equal((await db(env, 'month/summary', { month })).asked, asked0);
  // the quote page: its lines, its total as the appointment's, « Lien de paiement envoyé »
  let page = await (await go(`/atelier/devis/${q.id}`)).text();
  assert.match(page, /Devis rédigé automatiquement avec le rendez-vous/);
  assert.match(page, /Lien de paiement envoyé/);
  page = await (await go(`/atelier/devis/${q.id}/rediger`)).text();
  assert.match(page, /name="l_label" value="Vitres teintées — 3\/4 arrière"/);
  assert.match(page, /name="l_label" value="Feux arrière teintés"/);
  // corrected (« Modifier le rendez-vous »): the same quote written again, a card this time
  const card = (await db(env, 'gift/create', { amount: 20, paid: 0, look: 'noel', toName: 'Inès Autodevis', delivery: 'moi', clientId: link.client_id, source: 'campagne', now: Date.now() })).row.code;
  page = await (await go(`/atelier/rdv/nouveau?remplace=${link.id}`)).text();
  assert.match(page, new RegExp(`name="devis" value="${q.id}"`));
  r = await go('/atelier/rdv/nouveau', { method: 'POST', form: { ...base, remplace: String(link.id), devis: String(q.id), x_label: 'Vitres teintées — 3/4 arrière', x_prix: '300', x_min: '240', carte: card } });
  assert.equal(r.status, 303, await r.clone().text());
  assert.match(where(r).searchParams.get('ok'), /Son devis est mis à jour\.$/);
  quotes = sql("SELECT q.* FROM requests q JOIN clients c ON c.id = q.client_id WHERE c.email = 'ines.autodevis@example.com'");
  assert.equal(quotes.length, 1);
  const links = sql("SELECT l.* FROM links l JOIN clients c ON c.id = l.client_id WHERE c.email = 'ines.autodevis@example.com' ORDER BY l.id");
  assert.deepEqual(links.map((x) => x.status), ['annule', 'attente']);
  assert.deepEqual([quotes[0].status, quotes[0].link, quotes[0].amount], ['lien', links[1].id, 300]);
  d = JSON.parse(quotes[0].devis);
  assert.equal(d.number, JSON.parse(q.devis).number);
  assert.deepEqual(d.lines.map((l) => l.label), ['Vitres teintées — 3/4 arrière']);
  assert.deepEqual([d.remise, d.gift, d.giftAmount], ['', card, 20]);
  // an appointment answering a quote of the client: no second quote
  const other = await ask({ firstName: 'Paul', lastName: 'Demande', email: 'paul.demande@example.com', phone: '0698711402' });
  r = await go('/atelier/rdv/nouveau', { method: 'POST', form: { ...base, prenom: 'Paul', nom: 'Demande', email: 'paul.demande@example.com', tel: '0698711402', heure: '14:00', devis: String(other.id), x_label: 'Feux arrière teintés', x_prix: '100', x_min: '60' } });
  assert.equal(r.status, 303, await r.clone().text());
  assert.doesNotMatch(where(r).searchParams.get('ok'), /Devis/);
  assert.equal(sql("SELECT COUNT(*) AS n FROM requests q JOIN clients c ON c.id = q.client_id WHERE c.email = 'paul.demande@example.com'")[0].n, 1);
  assert.equal(sql('SELECT status FROM requests WHERE id = ?', other.id)[0].status, 'lien');
});

test('« Dépôt du véhicule » on an appointment (2 December 2026): the evening before by default, in the agenda as a « Dépôt » in free time (never an appointment), changed, taken off', async () => {
  let day = addDays(utcToZoned(Date.now(), 'Europe/Paris').date, 55);
  while ([0, 1, 6].includes(new Date(`${day}T12:00:00Z`).getUTCDay())) day = addDays(day, 1);
  const r = await go('/atelier/rdv/nouveau', { method: 'POST', form: { prenom: 'Denis', nom: 'Depot', email: 'denis.depot@example.com', tel: '0698711666', canal: 'telephone', marque: 'Peugeot', modele: '3008', plaque: 'dd-123-dd', x_label: 'Vitres teintées — Complet', x_prix: '350', x_min: '240', date: day, heure: '08:00', mode: 'none', force: '1' } });
  assert.equal(r.status, 303, await r.clone().text());
  const bk = sql("SELECT b.* FROM bookings b JOIN clients c ON c.id = b.client_id WHERE c.email = 'denis.depot@example.com'")[0];
  const href = `/atelier/rdv/r/${bk.session}`;
  let page = await (await go(href)).text();
  assert.match(page, /href="#depot">[^]*?Dépôt du véhicule<\/a>/);
  assert.match(page, new RegExp(`action="${href}/depot" id="depot"[^]*?name="date" type="date" value="${addDays(day, -1)}" max="${day}"[^]*?name="heure" type="time" step="900" value="18:00"`));
  // noted the evening before at 18 h: a « Dépôt » in free time, linked to the appointment
  let res = await go(`${href}/depot`, { method: 'POST', form: { date: addDays(day, -1), heure: '18:00', note: 'clés dans la boîte' } });
  assert.match(where(res).searchParams.get('ok'), /^Dépôt noté la veille à 18 h 00 \(.+\) : dans l’agenda, il ne bloque aucun créneau\.$/);
  let b2 = sql('SELECT depot_at, depot_event FROM bookings WHERE session = ?', bk.session)[0];
  const ev = cal[CAR].find((e) => e.id === b2.depot_event);
  assert.match(ev.summary, /^Dépôt — Peugeot 3008 · DD-123-DD — Denis Depot$/);
  assert.equal(ev.transparency, 'transparent');
  assert.equal(ev.start.dateTime, new Date(zonedToUtc(addDays(day, -1), '18:00', TZ)).toISOString());
  assert.match(ev.description, /clés dans la boîte/);
  page = await (await go(href)).text();
  assert.match(page, /Dépôt prévu <b>la veille à 18 h 00<\/b>/);
  assert.match(page, /href="#depot">[^]*?Dépôt la veille à 18 h 00<\/a>/);
  // never after the appointment
  res = await go(`${href}/depot`, { method: 'POST', form: { date: addDays(day, 1), heure: '08:00' } });
  assert.match(where(res).searchParams.get('err'), /avant le rendez-vous/);
  // changed: the same event, moved to the morning itself
  res = await go(`${href}/depot`, { method: 'POST', form: { date: day, heure: '07:30' } });
  assert.match(where(res).searchParams.get('ok'), /^Dépôt noté le jour même à 7 h 30/);
  const b3 = sql('SELECT depot_at, depot_event FROM bookings WHERE session = ?', bk.session)[0];
  assert.equal(b3.depot_event, b2.depot_event);
  assert.equal(cal[CAR].find((e) => e.id === b3.depot_event).start.dateTime, new Date(zonedToUtc(day, '07:30', TZ)).toISOString());
  // taken off
  res = await go(`${href}/depot-retirer`, { method: 'POST', form: {} });
  assert.match(where(res).searchParams.get('ok'), /Dépôt retiré/);
  b2 = sql('SELECT depot_at, depot_event FROM bookings WHERE session = ?', bk.session)[0];
  assert.deepEqual([b2.depot_at, b2.depot_event], [0, '']);
  assert.ok(!cal[CAR].some((e) => e.id === b3.depot_event));
});

test('« Nouveau RDV » from a quote with a gift card: the card there, spent with the appointment', async () => {
  const { db } = await import('../store.js');
  const q = await ask({ firstName: 'Inès', lastName: 'Carte', email: 'ines.carte@example.com', phone: '0698711333' });
  const clientId = sql('SELECT client_id FROM requests WHERE id = ?', q.id)[0].client_id;
  const card = (await db(env, 'gift/create', { amount: 50, paid: 50, look: 'or', toName: 'Inès', delivery: 'moi', clientId, source: 'atelier', now: Date.now() })).row.code;
  await go(`/atelier/devis/${q.id}/rediger`, { method: 'POST', form: [['l_preset', ''], ['l_label', 'Covering toit noir brillant'], ['l_detail', ''], ['l_qty', '1'], ['l_unit', '300'], ['carte', card], ['message', 'Bonjour Inès,'], ['action', 'garder']] });
  const page = await (await go(`/atelier/rdv/nouveau?devis=${q.id}`)).text();
  assert.match(page, new RegExp(`name="carte" value="${card}"`));
  let day = addDays(utcToZoned(Date.now(), 'Europe/Paris').date, 30);
  while ([0, 6].includes(new Date(`${day}T12:00:00Z`).getUTCDay())) day = addDays(day, 1);
  const r = await go('/atelier/rdv/nouveau', { method: 'POST', form: { prenom: 'Inès', nom: 'Carte', email: 'ines.carte@example.com', tel: '0698711333', canal: 'telephone', x_label: 'Covering toit noir brillant', x_prix: '300', x_min: '120', date: day, heure: '09:00', mode: 'none', carte: card, devis: String(q.id), force: '1' } });
  assert.equal(r.status, 303, await r.clone().text());
  const bk = sql("SELECT b.* FROM bookings b JOIN clients c ON c.id = b.client_id WHERE c.email = 'ines.carte@example.com'")[0];
  assert.deepEqual([bk.total, bk.paid, bk.gift, bk.gift_amount], [300, 50, card, 50]);
  assert.equal(sql('SELECT balance FROM gifts WHERE code = ?', card)[0].balance, 0);
});

test('« Nouveau RDV » with a deposit online and the client’s gift card (Clément, 1 December 2026): the card and what is left on the page and in the e-mail; the link cancelled gives the card back', async () => {
  const { db } = await import('../store.js');
  const q = await ask({ firstName: 'Clément', lastName: 'Acompte', email: 'clement.acompte@example.com', phone: '0698711444' });
  const clientId = sql('SELECT client_id FROM requests WHERE id = ?', q.id)[0].client_id;
  const card = (await db(env, 'gift/create', { amount: 20, paid: 0, look: 'noel', toName: 'Clément Acompte', delivery: 'moi', clientId, source: 'campagne', now: Date.now() })).row.code;
  let day = addDays(utcToZoned(Date.now(), 'Europe/Paris').date, 40);
  while ([0, 6].includes(new Date(`${day}T12:00:00Z`).getUTCDay())) day = addDays(day, 1);
  mails.length = 0;
  const r = await go('/atelier/rdv/nouveau', { method: 'POST', form: { prenom: 'Clément', nom: 'Acompte', email: 'clement.acompte@example.com', tel: '0698711444', canal: 'instagram', x_label: 'Vitres teintées — Complet', x_prix: '357', x_min: '480', date: day, heure: '08:00', mode: 'deposit', carte: card, devis: String(q.id), force: '1' } });
  assert.equal(r.status, 303, await r.clone().text());
  const link = sql("SELECT l.* FROM links l JOIN clients c ON c.id = l.client_id WHERE c.email = 'clement.acompte@example.com'")[0];
  // 30 % of 357 = 107,10, the card's 20 € taken off it: 87,10 online; 249,90 at the workshop
  assert.deepEqual([link.total, link.due, link.gift, link.gift_amount], [357, 87.1, card, 20]);
  const page = await (await go(`/atelier/rdv/lien/${link.id}`)).text();
  assert.match(page, new RegExp(`Carte cadeau <span class="code">${card}</span></span><b>−\\s20\\s€`));
  assert.match(page, /Reste à payer<\/span><b>337\s€/);
  assert.match(page, /Acompte en ligne<\/span><b>87,10\s€/);
  assert.match(page, /À régler à l’atelier<\/span><b>249,90\s€/);
  const m = mails.find((x) => x.to[0] === 'clement.acompte@example.com');
  assert.match(m.html, /Carte cadeau[\s\S]*−\s20\s€/);
  assert.match(m.html, /À régler à l’atelier[\s\S]*249,90\s€/);
  assert.doesNotMatch(m.html, /269,90/);
  // the e-mail sent again from the page (the same link): seen first, nothing sent; then sent
  assert.match(page, new RegExp(`action="/atelier/rdv/lien/${link.id}/renvoyer"`));
  const n0 = mails.length;
  const seen = await (await go(`/atelier/rdv/lien/${link.id}/apercu`)).text();
  assert.match(seen, /À régler à l’atelier[\s\S]*249,90\s€/);
  assert.equal(mails.length, n0);
  const again = await go(`/atelier/rdv/lien/${link.id}/renvoyer`, { method: 'POST', form: {} });
  assert.match(where(again).searchParams.get('ok'), /E-mail renvoyé à clement\.acompte@example\.com/);
  const m2 = mails[mails.length - 1];
  assert.equal(m2.to[0], 'clement.acompte@example.com');
  assert.ok(m2.html.includes(link.url.replace(/&/g, '&amp;')) || m2.html.includes(link.url));
  assert.match(m2.html, /Carte cadeau[\s\S]*−\s20\s€[\s\S]*249,90\s€/);
  // the card set aside while the client pays; the link cancelled: back on the card at once
  assert.equal(sql('SELECT COUNT(*) AS n FROM gift_holds WHERE code = ?', card)[0].n, 1);
  const off = await go(`/atelier/rdv/lien/${link.id}/annuler`, { method: 'POST', form: { confirme: '1' } });
  assert.equal(off.status, 303);
  assert.equal(sql('SELECT COUNT(*) AS n FROM gift_holds WHERE code = ?', card)[0].n, 0);
  assert.equal(sql('SELECT balance FROM gifts WHERE code = ?', card)[0].balance, 20);
});

test('an appointment waiting for its payment whose blocks were deleted from the agenda (Clément, 1 December 2026): the page says so, « Remettre les blocs » writes them back (from Google’s bin, or anew); paid: the appointment on them', async () => {
  const { db } = await import('../store.js');
  const q = await ask({ firstName: 'Clément', lastName: 'Blocs', email: 'clement.blocs@example.com', phone: '0698711555' });
  const clientId = sql('SELECT client_id FROM requests WHERE id = ?', q.id)[0].client_id;
  const card = (await db(env, 'gift/create', { amount: 20, paid: 0, look: 'noel', toName: 'Clément Blocs', delivery: 'moi', clientId, source: 'campagne', now: Date.now() })).row.code;
  let day = addDays(utcToZoned(Date.now(), 'Europe/Paris').date, 45);
  while ([0, 6].includes(new Date(`${day}T12:00:00Z`).getUTCDay())) day = addDays(day, 1);
  const r = await go('/atelier/rdv/nouveau', { method: 'POST', form: { prenom: 'Clément', nom: 'Blocs', email: 'clement.blocs@example.com', tel: '0698711555', canal: 'instagram', x_label: 'Vitres teintées — Complet', x_prix: '357', x_min: '480', date: day, heure: '08:00', mode: 'deposit', carte: card, devis: String(q.id), force: '1' } });
  assert.equal(r.status, 303, await r.clone().text());
  let link = sql("SELECT l.* FROM links l JOIN clients c ON c.id = l.client_id WHERE c.email = 'clement.blocs@example.com'")[0];
  const mine = () => cal[CAR].filter((e) => e.id === link.event || e.extendedProperties?.private?.suiteOf === link.event);
  // 8 h of work: two blocks (8-12, 13-17)
  assert.equal(mine().length, 2);
  let page = await (await go(`/atelier/rdv/lien/${link.id}`)).text();
  assert.doesNotMatch(page, /plus dans l’agenda/);
  // deleted by hand: the first block in Google’s bin (cancelled), the second one gone
  const first = cal[CAR].find((e) => e.id === link.event);
  first.status = 'cancelled';
  cal[CAR].splice(cal[CAR].findIndex((e) => e.extendedProperties?.private?.suiteOf === link.event), 1);
  page = await (await go(`/atelier/rdv/lien/${link.id}`)).text();
  assert.match(page, /Ce rendez-vous n’est plus dans l’agenda/);
  assert.match(page, /la carte cadeau reste réservée/);
  assert.match(page, new RegExp(`action="/atelier/rdv/lien/${link.id}/agenda"[\\s\\S]*Remettre les 2 blocs dans l’agenda`));
  let back = await go(`/atelier/rdv/lien/${link.id}/agenda`, { method: 'POST', form: {} });
  assert.match(where(back).searchParams.get('ok'), /Les 2 blocs sont de retour dans l’agenda, avec le même lien de paiement/);
  // the same first block (the payment page and the card set aside point to it), the second written again
  assert.equal(first.status, 'confirmed');
  assert.equal(first.extendedProperties.private.session, link.session);
  assert.equal(mine().filter((e) => e.status !== 'cancelled').length, 2);
  assert.doesNotMatch(await (await go(`/atelier/rdv/lien/${link.id}`)).text(), /plus dans l’agenda/);
  // deleted for good (out of the bin): written anew, the new first block on the link
  const old = link.event;
  for (const e of mine()) cal[CAR].splice(cal[CAR].indexOf(e), 1);
  back = await go(`/atelier/rdv/lien/${link.id}/agenda`, { method: 'POST', form: {} });
  assert.match(where(back).searchParams.get('ok'), /Les 2 blocs sont de retour/);
  link = sql('SELECT * FROM links WHERE id = ?', link.id)[0];
  assert.notEqual(link.event, old);
  assert.equal(mine().length, 2);
  assert.match(cal[CAR].find((e) => e.id === link.event).summary, /^⏳ Paiement en cours — /);
  // paid: the appointment on the blocks written again (not a « ⚠ À vérifier » one), the card spent
  const s = sessions.get(link.session);
  Object.assign(s, { status: 'complete', payment_status: 'paid' });
  assert.equal((await hook({ type: 'checkout.session.completed', data: { object: s } })).status, 200);
  const ev = cal[CAR].find((e) => e.id === link.event);
  assert.equal(ev.extendedProperties.private.solarcarHold, '0');
  assert.match(ev.summary, /^RDV /);
  assert.ok(!cal[CAR].some((e) => /À vérifier/.test(e.summary || '') && /Blocs/.test(e.summary || '')));
  assert.equal(sql('SELECT balance FROM gifts WHERE code = ?', card)[0].balance, 0);
});

test('a price agreed without a quote written (« Montant » in the reply): « J’accepte ce devis » opens the agenda, the client books and pays the deposit; or opened later from the space, the link to copy', async () => {
  const site = (path, init) => worker.fetch(new Request(`${SELF}${path}`, { ...init, headers: { origin: 'https://www.solarcar37.fr', 'content-type': 'text/plain;charset=UTF-8' } }), env);
  const q = await ask({ firstName: 'Karim', lastName: 'Transports', email: 'karim.transports@example.com', phone: '0698700789', services: 'Vitres teintées utilitaire' });
  // the reply: the price, the button, what is booked (its length guessed: 3 h for windows)
  let p = await (await go(`/atelier/devis/${q.id}`)).text();
  assert.match(p, /Le client réserve en ligne/);
  assert.match(p, /name="offre_label" value="Vitres teintées utilitaire"/);
  assert.match(p, /<option value="180" selected>3 h<\/option>/);
  assert.match(p, /Ouvrir la réservation en ligne/);
  mails.length = 0;
  const sent = await go(`/atelier/devis/${q.id}/repondre`, { method: 'POST', form: { message: 'Bonjour Karim, pour la partie arrière de l’utilitaire : 320 €.', montant: '320', accepter: '1', offre_label: 'Vitres teintées arrière — utilitaire', offre_duree: '120', offre_acompte: '' } });
  assert.equal(sent.status, 303);
  const offerMail = mails.find((m) => m.to[0] === 'karim.transports@example.com');
  assert.match(offerMail.html, /J’accepte et je choisis mon créneau/);
  assert.match(offerMail.html, /Choisissez votre créneau dans notre agenda et réglez l’acompte en ligne/);
  assert.match(offerMail.html, /&amp;choix=1"[^>]*>J’accepte et je choisis mon créneau/);
  assert.match(offerMail.html, /&amp;rappel=1"[^>]*>J’accepte ce devis, rappelez-moi/);
  const token = sql('SELECT token FROM requests WHERE id = ?', q.id)[0].token;
  let info = await (await site(`/api/devis?n=${q.id}&t=${token}`)).json();
  assert.deepEqual([info.lines.length, info.lines[0].label, info.total, info.deposit, info.minutes, info.bookable, info.number], [1, 'Vitres teintées arrière — utilitaire', 320, 96, 120, true, '']);
  // the space: open, the link to copy (or by text message)
  p = await (await go(`/atelier/devis/${q.id}`)).text();
  assert.match(p, /<span>Karim peut réserver : <b>Vitres teintées arrière — utilitaire<\/b>, 320\s€, 2 h, acompte 96\s€/);
  assert.match(p, new RegExp(`data-copy="https://www\\.solarcar37\\.fr/devis/\\?n=${q.id}&amp;t=${token}"`));
  assert.match(p, /href="sms:/);
  // the client books a slot of 2 h and pays 96 €
  const sl = await (await site(`/api/devis/creneaux?n=${q.id}&t=${token}`)).json();
  assert.equal(sl.minutes, 120);
  const day = sl.slots.find((x) => x.times.length);
  const booked = await (await site('/api/devis/reserver', { method: 'POST', body: JSON.stringify({ n: q.id, t: token, date: day.date, time: day.times[0], consent: { terms: true, early: true } }) })).json();
  assert.ok(booked.ok);
  const link = sql("SELECT * FROM links WHERE canal = 'devis' AND total = 320")[0];
  assert.deepEqual([link.total, link.due, link.minutes], [320, 96, 120]);
  const s = sessions.get(link.session);
  Object.assign(s, { status: 'complete', payment_status: 'paid' });
  assert.equal((await hook({ type: 'checkout.session.completed', data: { object: s } })).status, 200);
  assert.equal(sql('SELECT status FROM requests WHERE id = ?', q.id)[0].status, 'valide');
  assert.deepEqual(sql('SELECT total, paid FROM bookings WHERE session = ?', link.session).map((b) => [b.total, b.paid])[0], [320, 96]);
  assert.doesNotMatch(await (await go(`/atelier/devis/${q.id}`)).text(), /id="offre"/);

  // a quote already accepted (the workshop was to call back): opened from the space, no e-mail
  const q2 = await ask({ firstName: 'Hugo', lastName: 'Clio', email: 'hugo.clio@example.com', phone: '0698700790', services: 'Feux arrière teintés' });
  const t2 = sql('SELECT token FROM requests WHERE id = ?', q2.id)[0].token || (await go(`/atelier/devis/${q2.id}`), sql('SELECT token FROM requests WHERE id = ?', q2.id)[0].token);
  await site('/api/devis/accepter', { method: 'POST', body: JSON.stringify({ n: q2.id, t: t2 }) });
  assert.equal((await (await site(`/api/devis?n=${q2.id}&t=${t2}`)).json()).bookable, false);
  mails.length = 0;
  let r = await go(`/atelier/devis/${q2.id}/offre`, { method: 'POST', form: { montant: '', prestation: 'x', duree: '90', acompte: '' } });
  assert.match(new URL(r.headers.get('location'), SELF).searchParams.get('err'), /prix convenu/);
  r = await go(`/atelier/devis/${q2.id}/offre`, { method: 'POST', form: { montant: '250', prestation: 'Feux arrière teintés — Clio RS', duree: '90', acompte: '50' } });
  assert.match(new URL(r.headers.get('location'), SELF).searchParams.get('ok'), /Réservation en ligne ouverte/);
  assert.equal(mails.length, 0);
  info = await (await site(`/api/devis?n=${q2.id}&t=${t2}`)).json();
  assert.deepEqual([info.total, info.deposit, info.minutes, info.bookable, info.status], [250, 50, 90, true, 'valide']);
  // taken away: back to « J'accepte ce devis » alone
  await go(`/atelier/devis/${q2.id}/offre`, { method: 'POST', form: { retirer: '1' } });
  assert.equal((await (await site(`/api/devis?n=${q2.id}&t=${t2}`)).json()).bookable, false);
});

test('a quote’s deposit chosen on the quote (an amount or a percentage, else 30 %): the editor, the preview, the message, the PDF; paid online at that amount', async () => {
  const q = await ask({ firstName: 'Léa', lastName: 'Morin', email: 'lea.morin@example.com', phone: '0698700456' });
  const lines = [['l_preset', ''], ['l_label', 'Vitres teintées — Complet'], ['l_detail', ''], ['l_qty', '1'], ['l_unit', '400']];
  const base = [...lines, ['vehicule', 'Clio V'], ['remise_type', 'percent'], ['remise', ''], ['accepter', '1']];
  // the editor: the field, 30 % by default
  let ed = await (await go(`/atelier/devis/${q.id}/rediger`)).text();
  assert.match(ed, /name="acompte_type"/);
  assert.match(ed, /name="acompte" value="" inputmode="decimal" placeholder="30"/);
  // an amount: 150 €
  await go(`/atelier/devis/${q.id}/rediger`, { method: 'POST', form: [...base, ['acompte_type', 'amount'], ['acompte', '150'], ['message', ''], ['action', 'apercu']] });
  let d = JSON.parse(sql('SELECT devis FROM requests WHERE id = ?', q.id)[0].devis);
  assert.deepEqual([d.acompteType, d.acompte], ['amount', '150']);
  // (the deposit on the quote and its page, never in the words of the e-mail)
  assert.doesNotMatch(d.message, /€/);
  const pv = await (await go(`/atelier/devis/${q.id}/apercu`)).text();
  assert.match(pv, /Acompte à la réservation : 150\s€\. Le solde, 250\s€/);
  ed = await (await go(`/atelier/devis/${q.id}/rediger`)).text();
  assert.match(ed, /<b data-ddep>150\s€<\/b>/);
  // a percentage: 50 %
  await go(`/atelier/devis/${q.id}/rediger`, { method: 'POST', form: [...base, ['acompte_type', 'percent'], ['acompte', '50'], ['message', d.message], ['msg_auto', d.msgAuto], ['action', 'apercu']] });
  d = JSON.parse(sql('SELECT devis FROM requests WHERE id = ?', q.id)[0].devis);
  assert.doesNotMatch(d.message, /€|acompte/);
  assert.match(await (await go(`/atelier/devis/${q.id}/apercu`)).text(), /Acompte à la réservation : 50 %, soit 200\s€/);
  // nothing: refused (the deposit is paid online)
  const zero = await go(`/atelier/devis/${q.id}/rediger`, { method: 'POST', form: [...base, ['acompte_type', 'amount'], ['acompte', '0'], ['message', 'x'], ['action', 'apercu']] });
  assert.match(new URL(zero.headers.get('location'), SELF).searchParams.get('err'), /au moins 1/);
  // sent with 150 €: the client pays 150 € online, the rest at the workshop
  await go(`/atelier/devis/${q.id}/rediger`, { method: 'POST', form: [...base, ['acompte_type', 'amount'], ['acompte', '150'], ['message', 'Bonjour Léa,'], ['action', 'envoyer']] });
  const pdf = await go(`/atelier/devis/${q.id}/pdf`);
  assert.equal(pdf.status, 200);
  const token = sql('SELECT token FROM requests WHERE id = ?', q.id)[0].token;
  const site = (path, init) => worker.fetch(new Request(`${SELF}${path}`, { ...init, headers: { origin: 'https://www.solarcar37.fr', 'content-type': 'text/plain;charset=UTF-8' } }), env);
  const info = await (await site(`/api/devis?n=${q.id}&t=${token}`)).json();
  assert.deepEqual([info.total, info.deposit], [400, 150]);
  const sl = await (await site(`/api/devis/creneaux?n=${q.id}&t=${token}`)).json();
  const day = sl.slots.find((x) => x.times.length);
  const booked = await (await site('/api/devis/reserver', { method: 'POST', body: JSON.stringify({ n: q.id, t: token, date: day.date, time: day.times[0], consent: { terms: true, early: true } }) })).json();
  assert.ok(booked.ok);
  const link = sql("SELECT * FROM links WHERE canal = 'devis' AND total = 400")[0];
  assert.deepEqual([link.total, link.due], [400, 150]);
  const s = sessions.get(link.session);
  assert.equal(s.amount_total, 15000);
  assert.match(s.name, /^Acompte — /);
  Object.assign(s, { status: 'complete', payment_status: 'paid' });
  mails.length = 0;
  assert.equal((await hook({ type: 'checkout.session.completed', data: { object: s } })).status, 200);
  const bk = sql('SELECT total, paid FROM bookings WHERE session = ?', link.session)[0];
  assert.deepEqual([bk.total, bk.paid], [400, 150]);
  const shop = mails.find((m) => m.to[0] !== 'lea.morin@example.com');
  assert.match(shop.html, /150\s€ \(acompte\)/);
  assert.doesNotMatch(shop.html, /acompte 30 %/);
});

test('« Réseaux »: the + menu kept short; the 14 days of the editorial calendar (3 videos a day), what to film with today’s cars, the ideas planned with their script, the Drive rushes', async () => {
  const today = utcToZoned(Date.now(), TZ).date;
  const tomorrow = addDays(today, 1);
  const ok = (r) => new URL(r.headers.get('location'), SELF).searchParams.get('ok');
  // the + menu: five things, the rest on the « Plus » page, grouped
  const home = await (await go('/atelier')).text();
  assert.match(home, /href="\/atelier\/reseaux\/contenu\/nouveau"/);
  assert.match(home, /Réseaux du jour/);
  const plus = await (await go('/atelier/plus')).text();
  assert.match(plus, /Visibilité/);
  assert.match(plus, /href="\/atelier\/reseaux"/);

  // the calendar: 14 days, today in full, an idea proposed in each empty slot; no Metricool connection
  let p = await (await go('/atelier/reseaux')).text();
  assert.match(p, /À filmer aujourd’hui/);
  assert.equal((p.match(/class="sd[ "]/g) || []).length, 14);
  assert.equal((p.match(/action="\/atelier\/reseaux\/planifier"/g) || []).length, 3);
  assert.doesNotMatch(p, /token|Relier Metricool/i);
  assert.match(p, /href="https:\/\/app\.metricool\.com\/planner\?blogId=7498375"/);

  // a car of the day: its shots (window tint: the same framing before and after, the squeegee…)
  env.ATELIER.db.prepare("INSERT INTO bookings (session, date, time, items, vehicle, created) VALUES ('cs_social', ?, '09:00', ?, 'Audi A3', ?)").run(today, JSON.stringify([{ label: 'Vitres teintées — Complet', price: 300 }]), Date.now());
  p = await (await go('/atelier/reseaux')).text();
  assert.match(p, /Audi A3/);
  assert.match(p, /Macro raclette sur le film mouillé/);

  // the settings: the Drive folder, checked at once
  const set = await (await go('/atelier/reseaux/reglages')).text();
  assert.doesNotMatch(set, /Metricool/);
  let r = await go('/atelier/reseaux/reglages', { method: 'POST', form: { drive: 'https://drive.google.com/drive/folders/1AbCdEfGhIjKlMnOp', perDay: '3' } });
  assert.match(ok(r), /partagez-le avec booking@x\.iam\.gserviceaccount\.com/);
  drive.files['1AbCdEfGhIjKlMnOp'] = [{ id: 'f1', name: 'audi-a3-avant.mp4', mimeType: 'video/mp4', createdTime: new Date().toISOString(), webViewLink: 'https://drive.google.com/file/d/f1/view', thumbnailLink: 'https://lh3.test/f1' }];
  r = await go('/atelier/reseaux/reglages', { method: 'POST', form: { drive: 'https://drive.google.com/drive/folders/1AbCdEfGhIjKlMnOp', perDay: '3' } });
  assert.match(ok(r), /Dossier Drive lisible ✓/);
  p = await (await go('/atelier/reseaux')).text();
  assert.match(p, /Derniers rushs du Drive/);
  assert.match(p, /audi-a3-avant\.mp4/);

  // an idea planned on an empty slot: its script and its caption ready, in the calendar
  const ideas = await (await go('/atelier/reseaux/idees')).text();
  assert.match(ideas, /Ce qui marche en ce moment/);
  assert.match(ideas, /Copier la légende/);
  const idea = ideas.match(/name="idea" value="([^"]+)"/)[1];
  r = await go('/atelier/reseaux/planifier', { method: 'POST', form: { idea, date: tomorrow, slot: '18:00' } });
  const id = r.headers.get('location').match(/contenu\/(\d+)/)[1];
  const item = sql('SELECT * FROM social_items WHERE id = ?', Number(id))[0];
  assert.equal(item.status, 'tourner');
  assert.equal(item.slot, '18:00');
  assert.match(item.script, /^1\. /);
  assert.match(item.caption, /#solarcar37/);
  p = await (await go(`/atelier/reseaux/contenu/${id}`)).text();
  assert.match(p, /value="tourner" checked/);
  p = await (await go(`/atelier/reseaux?jour=${tomorrow}`)).text();
  assert.match(p, /1\/3 vidéos prévues/);
  assert.match(p, /sd__dot--app/);
  // scheduled in Metricool: its dot turns green
  await go(`/atelier/reseaux/contenu/${id}`, { method: 'POST', form: { date: tomorrow, slot: '18:00', format: 'reel', status: 'programme', title: 'Ma vidéo', hook: '', script: '', caption: 'ok', drive: '', notes: '', idea } });
  p = await (await go(`/atelier/reseaux?jour=${tomorrow}`)).text();
  assert.match(p, /Ma vidéo/);
  assert.match(p, /sd__dot--mc/);
  // today's video on the home page
  await go(`/atelier/reseaux/contenu/${id}`, { method: 'POST', form: { date: today, slot: '12:00', format: 'reel', status: 'programme', title: 'Ma vidéo', hook: '', script: '', caption: 'ok', drive: '', notes: '', idea } });
  assert.match(await (await go('/atelier')).text(), /12 h · Programmé<\/small><b>Ma vidéo/);
  // a story from the + menu, then removed
  r = await go('/atelier/reseaux/contenu/nouveau', { method: 'POST', form: { date: tomorrow, slot: '', format: 'story', status: 'idee', title: 'Story du café', hook: '', script: '', caption: '', drive: '', notes: '' } });
  assert.match(r.headers.get('location'), /contenu\/\d+/);
  assert.match(await (await go(`/atelier/reseaux?jour=${tomorrow}`)).text(), /1 story<\/span><a class="sday__story"[^>]*>Story du café/);
  await go(`${r.headers.get('location').split('?')[0]}/supprimer`, { method: 'POST', form: {} });
  assert.equal(sql("SELECT COUNT(*) AS n FROM social_items WHERE title = 'Story du café'")[0].n, 0);
  env.ATELIER.db.prepare("DELETE FROM bookings WHERE session = 'cs_social'").run();
});

test('« Masquer les chiffres »: the eye on every page (top bar, side bar, office screen), the early script that hides the amounts before the page is drawn', async () => {
  const home = await (await go('/atelier')).text();
  const early = home.match(/<script src="(\/atelier\/discret\.js\?v=\w+)"><\/script><link rel="stylesheet"/);
  assert.ok(early, 'the early script, before the styles, not deferred');
  assert.equal((home.match(/data-discret/g) || []).length, 2);
  const js = await go(early[1]);
  assert.equal(js.status, 200);
  assert.match(await js.text(), /localStorage\.getItem\('sc-discret'\)==='1'/);
  assert.match(await (await go('/atelier/ecran')).text(), /class="eyebtn" data-discret/);
  const css = await (await go(home.match(/href="(\/atelier\/app\.css\?v=\w+)"/)[1])).text();
  assert.match(css, /\.discret \.m\{/);
  // on a computer: at the top of the side bar, above the search
  assert.match(home, /<button type="button" class="eyebtn eyebtn--wide" data-discret[^]*?<\/button>\s*<a class="railsearch"/);
});

test('« Nouveau RDV »: the deposit asked online, 30 % or the amount chosen (the recap, the payment link, the e-mail); « Durée » for the other services', async () => {
  const page = await (await go('/atelier/rdv/nouveau')).text();
  assert.match(page, /name="acompte_choix" value="pct" checked/);
  assert.match(page, /name="acompte_choix" value="montant"/);
  assert.match(page, /<select name="x_min" aria-label="Durée de la prestation"><option value="">Durée<\/option>/);
  assert.match(page, /<option value="90">1 h 30<\/option>/);
  assert.match(page, /<div class="xhead" aria-hidden="true"><span>Prestation<\/span><span>Libellé<\/span><span>Prix<\/span><span>Durée<\/span>/);
  const later2 = addDays(day, 21);
  const f = form({ date: later2, heure: '09:00', email: 'acompte.choisi@example.com', tel: '06 11 22 33 44', prenom: 'Inès', nom: 'Robert', acompte_choix: 'montant', acompte: '100', acompte_unite: 'amount' });
  // the recap: the amount chosen
  const recap = await (await go('/atelier/rdv/prix', { method: 'POST', form: f })).json();
  assert.match(recap.html, /Acompte en ligne \(montant choisi\)<\/span><b>100\s€/);
  // nothing typed: refused
  const empty = await (await go('/atelier/rdv/nouveau', { method: 'POST', form: { ...f, acompte: '' } })).text();
  assert.match(empty, /Tapez l’acompte demandé \(en % ou en €\)/);
  mails.length = 0;
  const res = await go('/atelier/rdv/nouveau', { method: 'POST', form: f });
  assert.equal(res.status, 303);
  const link = sql("SELECT * FROM links WHERE date = ? AND time = '09:00'", later2)[0];
  assert.deepEqual([link.total, link.due, link.mode], [349, 100, 'deposit']);
  const s = sessions.get(link.session);
  assert.equal(s.amount_total, 10000);
  assert.match(s.name, /^Acompte — /);
  assert.match(mails.find((m) => m.to[0] === 'acompte.choisi@example.com').html, /Régler 100\s€ et confirmer/);
  // a percentage of one's own: 50 %
  const half = await (await go('/atelier/rdv/prix', { method: 'POST', form: form({ acompte_choix: 'montant', acompte: '50', acompte_unite: 'percent' }) })).json();
  assert.match(half.html, /Acompte en ligne \(50 %\)<\/span><b>174,50\s€/);
  // 30 %: as before
  const pct = await (await go('/atelier/rdv/prix', { method: 'POST', form: form({ acompte_choix: 'pct', acompte: '100' }) })).json();
  assert.match(pct.html, /Acompte en ligne \(30 %\)<\/span><b>104,70\s€/);
});

test('a long job (« Durée » 24 h): it fills the blocks 8-12, 13-17 one after the other (the weekend skipped), one calendar event per block; shown on each day; moved and cancelled with all its blocks; a time out of the opening hours refused', async () => {
  // a Thursday well ahead: Thursday, Friday, then Monday
  let thu = addDays(day, 42);
  while (new Date(`${thu}T12:00:00Z`).getUTCDay() !== 4) thu = addDays(thu, 1);
  const mon = addDays(thu, 4);
  const page = await (await go('/atelier/rdv/nouveau')).text();
  assert.match(page, /<option value="480">8 h \(1 journée\)<\/option>/);
  assert.match(page, /<option value="1440">24 h<\/option>/);
  assert.doesNotMatch(page, /jours<\/option>/);
  const f = form({ vt_formule: '', x_preset: '', x_label: 'Covering complet', x_prix: '1800', x_min: '1440', date: thu, heure: '08:00', email: 'covering@example.com', tel: '06 55 44 99 01', prenom: 'Lucas', nom: 'Martin', plaque: 'cv-555-zz', mode: 'none', note: '' });
  const recap = await (await go('/atelier/rdv/prix', { method: 'POST', form: f })).json();
  assert.equal(recap.minutes, 1440);
  assert.match(recap.html, /Total · 24 h/);
  // 17:30: out of the opening hours
  const late = await (await go('/atelier/rdv/nouveau', { method: 'POST', form: { ...f, heure: '17:30' } })).text();
  assert.match(late, /17 h 30 est en dehors des horaires de l’atelier/);
  mails.length = 0;
  const res = await go('/atelier/rdv/nouveau', { method: 'POST', form: f });
  assert.equal(res.status, 303);
  const first = cal[CAR].find((e) => /Covering complet/.test(e.summary || '') && e.extendedProperties?.private?.session && e.start.dateTime.startsWith(thu));
  assert.ok(first, 'the first block');
  const blocks = () => cal[CAR].filter((e) => e.id === first.id || e.extendedProperties?.private?.suiteOf === first.id).map((e) => `${utcToZoned(Date.parse(e.start.dateTime), TZ).date.slice(5)} ${utcToZoned(Date.parse(e.start.dateTime), TZ).time}-${utcToZoned(Date.parse(e.end.dateTime), TZ).time}`).sort();
  const fri = addDays(thu, 1);
  assert.deepEqual(blocks(), [`${thu.slice(5)} 08:00-12:00`, `${thu.slice(5)} 13:00-17:00`, `${fri.slice(5)} 08:00-12:00`, `${fri.slice(5)} 13:00-17:00`, `${mon.slice(5)} 08:00-12:00`, `${mon.slice(5)} 13:00-17:00`]);
  assert.ok(cal[CAR].some((e) => e.extendedProperties?.private?.suiteOf === first.id && /\(suite 6\/6\)$/.test(e.summary)));
  // the client's e-mail: from Thursday 8 h to Monday 17 h
  assert.match(mails.find((m) => m.to[0] === 'covering@example.com').html, /8\sh\s00 → lundi\s\d+(er)?\s\S+,\s17\sh\s00/);
  // « Ma journée » on the Friday and the Monday: the car, its block
  assert.match(await (await go(`/atelier/ecran?date=${fri}`)).text(), /Lucas Martin[^]*?jour 2\/3/);
  assert.match(await (await go(`/atelier/ecran?date=${mon}`)).text(), /Lucas Martin[^]*?jour 3\/3/);
  // one row in the list of appointments
  const list = await (await go('/atelier/rdv')).text();
  assert.doesNotMatch(list, /jour [23]\/3/);
  // moved a week later: all its blocks follow
  const bk = sql("SELECT session FROM bookings WHERE session = ?", first.extendedProperties.private.session)[0];
  const thu2 = addDays(thu, 7);
  const mv = await go(`/atelier/rdv/r/${encodeURIComponent(bk.session)}/deplacer`, { method: 'POST', form: { date: thu2, heure: '08:00' } });
  assert.equal(mv.status, 303);
  assert.equal(blocks().length, 6);
  assert.ok(blocks().every((x) => !x.startsWith(thu.slice(5))));
  assert.ok(blocks().some((x) => x.startsWith(thu2.slice(5))));
  // cancelled: no block left
  await go(`/atelier/rdv/r/${encodeURIComponent(bk.session)}/annuler`, { method: 'POST', form: { confirme: '1' } });
  assert.equal(cal[CAR].filter((e) => e.id === first.id || e.extendedProperties?.private?.suiteOf === first.id).length, 0);
});

test('« Ma journée »: an appointment written straight into Google Calendar shows too; the next stage stands out; « Encaisser » in one gesture (the way of payment, the car handed back), back to the day', async () => {
  let d = addDays(day, 56);
  while ([0, 6].includes(new Date(`${d}T12:00:00Z`).getUTCDay())) d = addDays(d, 1);
  const at = (t) => new Date(zonedToUtc(d, t, TZ)).toISOString();
  cal[CAR].push({ id: 'evGoogleOnly', status: 'confirmed', summary: 'Polissage — M. Dubois', start: { dateTime: at('14:00') }, end: { dateTime: at('16:00') } });
  let p = await (await go(`/atelier/ecran?date=${d}`)).text();
  assert.match(p, /Polissage — M\. Dubois/);
  // a booking of that day, paid in part
  const f = form({ date: d, heure: '08:00', email: 'quickpay@example.com', tel: '06 10 20 30 40', prenom: 'Paul', nom: 'Rapide', mode: 'none', note: '' });
  assert.equal((await go('/atelier/rdv/nouveau', { method: 'POST', form: f })).status, 303);
  const bk = sql("SELECT * FROM bookings WHERE date = ? AND time = '08:00'", d).at(-1);
  p = await (await go(`/atelier/ecran?date=${d}`)).text();
  assert.match(p, /class="stage stage--next"[^>]*>Arrivé/);
  assert.match(p, /<summary class="btn small">[^]*?Encaisser 349\s€<\/summary>/);
  assert.match(p, /<button name="moyen" value="especes">Espèces<\/button>/);
  const r = await go(`/atelier/rdv/r/${encodeURIComponent(bk.session)}/encaisser`, { method: 'POST', form: { montant: '349', moyen: 'especes', rendu: '1', retour: `/atelier/ecran?date=${d}` } });
  const to = new URL(r.headers.get('location'), SELF);
  assert.equal(to.pathname, '/atelier/ecran');
  assert.equal(to.searchParams.get('date'), d);
  assert.match(to.searchParams.get('ok'), /349\s€ encaissés · Espèces — tout est réglé/);
  const after = sql('SELECT paid, stage FROM bookings WHERE session = ?', bk.session)[0];
  assert.deepEqual([after.paid, after.stage], [349, 'rendu']);
  // « Espèces » tapped twice (the form sent again): counted once (25 November 2026)
  await go(`/atelier/rdv/r/${encodeURIComponent(bk.session)}/encaisser`, { method: 'POST', form: { montant: '349', moyen: 'especes', retour: `/atelier/ecran?date=${d}` } });
  let row = sql('SELECT paid, payments FROM bookings WHERE session = ?', bk.session)[0];
  assert.equal(row.paid, 349);
  assert.equal(JSON.parse(row.payments).length, 1);
  // a payment noted by mistake: taken back from the appointment's page (the button, then the route)
  assert.match(await (await go(`/atelier/rdv/r/${encodeURIComponent(bk.session)}`)).text(), /action="[^"]+\/encaissement-retirer"[^]*?data-confirm="Retirer cet encaissement de 349\s€ \(espèces\)/);
  const ref = JSON.parse(row.payments)[0].ref;
  const back = await go(`/atelier/rdv/r/${encodeURIComponent(bk.session)}/encaissement-retirer`, { method: 'POST', form: { ref } });
  assert.match(where(back).searchParams.get('ok'), /Encaissement retiré : 349\s€ \(espèces\)\. Reste à régler : 349\s€/);
  row = sql('SELECT paid, payments FROM bookings WHERE session = ?', bk.session)[0];
  assert.deepEqual([row.paid, row.payments], [0, '[]']);
  // an online payment cannot be taken back this way
  const no = await go(`/atelier/rdv/r/${encodeURIComponent(bk.session)}/encaissement-retirer`, { method: 'POST', form: { ref: 'cs_test_x' } });
  assert.match(where(no).searchParams.get('err'), /seuls ceux notés à l’atelier/);
  // a return address elsewhere: refused (the appointment's page)
  const r2 = await go(`/atelier/rdv/r/${encodeURIComponent(bk.session)}/encaisser`, { method: 'POST', form: { montant: '1', moyen: 'especes', retour: 'https://evil.example' } });
  assert.match(r2.headers.get('location'), /^\/atelier\/rdv\/r\//);
});

test('a car still being worked on stays « en ce moment » past its hour, until « Prêt »; the next stage is not shown in gold', async () => {
  const today = utcToZoned(Date.now(), TZ).date;
  const dayStartMs = zonedToUtc(today, '00:00', TZ);
  const start = Math.max(dayStartMs + 60000, Date.now() - 2 * 3600000);
  const end = Math.min(start + 3600000, Date.now() - 60000);
  if (end <= start) return; // (the first minutes of the day: nothing can have ended yet)
  const d = addDays(day, 70);
  const f = form({ date: d, heure: '09:00', email: 'overrun@example.com', tel: '06 13 57 91 13', prenom: 'Bruno', nom: 'Retard', mode: 'none', note: '', force: '1' });
  assert.equal((await go('/atelier/rdv/nouveau', { method: 'POST', form: f })).status, 303);
  const bk = sql("SELECT * FROM bookings WHERE date = ? AND time = '09:00'", d).at(-1);
  // moved by hand to today, an hour that is over
  const ev = cal[CAR].find((e) => e.id === bk.event);
  ev.start = { dateTime: new Date(start).toISOString() };
  ev.end = { dateTime: new Date(end).toISOString() };
  const at = utcToZoned(start, TZ);
  sql('UPDATE bookings SET date = ?, time = ? WHERE session = ?', at.date, at.time, bk.session);
  // not marked: its hour is over, it is not « en ce moment »
  let p = await (await go('/atelier/ecran')).text();
  assert.doesNotMatch(p, /En ce moment<\/span>\s*<p class="scr__who"><a[^>]*>Bruno Retard/);
  // « En cours »: it stays, said to be over its hour
  await go(`/atelier/rdv/r/${encodeURIComponent(bk.session)}/etape`, { method: 'POST', form: { etape: 'encours' } });
  p = await (await go('/atelier/ecran')).text();
  assert.match(p, /En ce moment<\/span>\s*<p class="scr__who"><a[^>]*>Bruno Retard/);
  assert.match(p, /toujours en cours/);
  assert.match(await (await go('/atelier')).text(), /En ce moment[^]*?Bruno Retard[^]*?toujours en cours/);
  // « Prêt »: done
  await go(`/atelier/rdv/r/${encodeURIComponent(bk.session)}/etape`, { method: 'POST', form: { etape: 'pret' } });
  p = await (await go('/atelier/ecran')).text();
  assert.doesNotMatch(p, /toujours en cours/);
  // only the stage the car is at is in gold
  const { CSS } = await import('../atelier-look.js');
  assert.doesNotMatch(CSS, /\.stage--next\{background/);
});

test('what was paid, line by line: the 30 % deposit paid online (on what was booked), the rest in cash at the workshop', async () => {
  // booked online: complete tint 270 € + rear lights 120 € = 390 €, 78 € off (the birthday code),
  // 30 % of 312 € paid online (93,60 €); then the front blade and the reflectors + brake light added
  // (30 € each): 450 € − 78 € = 372 €, the rest (278,40 €) in cash
  const d = addDays(day, 72);
  const ev = { id: 'ev-anniv', status: 'confirmed', summary: 'RDV Vitres teintées — Complet — Alex Anniv', start: { dateTime: new Date(zonedToUtc(d, '08:00', TZ)).toISOString() }, end: { dateTime: new Date(zonedToUtc(d, '10:00', TZ)).toISOString() }, extendedProperties: { private: { solarcarHold: '0', session: 'cs_anniv' } } };
  cal[CAR].push(ev);
  await db(env, 'booking/add', { session: 'cs_anniv', event: 'ev-anniv', date: d, time: '08:00', minutes: 120, items: [{ label: 'Vitres teintées — Complet', detail: 'Citadine', price: 270 }, { label: 'Feux teintés — Feux arrière', price: 120 }], total: 312, discount: 78, paid: 93.6, mode: 'deposit', customer: { firstName: 'Alex', lastName: 'Anniv', email: 'anniv@example.com', phone: '06 24 68 13 57' } });
  const href = '/atelier/rdv/r/cs_anniv';
  await go(`${href}/ajout`, { method: 'POST', form: { label: 'Covering - Lame AV', prix: '30' } });
  await go(`${href}/ajout`, { method: 'POST', form: { label: 'Feux teintés — Catadioptres + Feu stop', prix: '30' } });
  let bk = sql("SELECT total, paid FROM bookings WHERE session = 'cs_anniv'")[0];
  assert.deepEqual([bk.total, bk.paid], [372, 93.6]);
  // the rest, 278,40 €, in cash
  await go(`${href}/encaisser`, { method: 'POST', form: { montant: '278,40', moyen: 'especes' } });
  bk = sql("SELECT total, paid FROM bookings WHERE session = 'cs_anniv'")[0];
  assert.deepEqual([bk.total, bk.paid], [372, 372]);
  const page = (await (await go(href)).text()).replace(/\s+/g, ' ');
  assert.match(page, /Remises<\/span><b>−78\s€<\/b>/);
  assert.match(page, /Total<\/span><b>372\s€<\/b>/);
  assert.match(page, /Acompte réglé en ligne \(30 %\) <small>le [^<]+<\/small><\/span><b>93,60\s€<\/b>/);
  assert.match(page, /Réglé à l’atelier · espèces <small>le [^<]+<\/small><\/span><b>278,40\s€<\/b>/);
  assert.match(page, /Reste à régler à l’atelier<\/span><b>0\s€<\/b>/);
  assert.doesNotMatch(page, /Déjà réglé en ligne/);
});

test('« Enregistrer sans envoyer »: the appointment in the calendar, nothing to the client (no payment link); every e-mail to a client copied to the workshop', async () => {
  const d = addDays(day, 63);
  mails.length = 0;
  const f = form({ date: d, heure: '10:00', email: 'silence@example.com', tel: '06 44 55 66 77', prenom: 'Sam', nom: 'Silence', plaque: 'ss-111-ss', mode: 'deposit', envoi: 'non' });
  const r = await go('/atelier/rdv/nouveau', { method: 'POST', form: f });
  assert.equal(r.status, 303);
  assert.match(new URL(r.headers.get('location'), SELF).searchParams.get('ok'), /rien n’a été envoyé au client/);
  assert.equal(mails.length, 0);
  const bk = sql("SELECT mode, paid FROM bookings WHERE date = ? AND time = '10:00'", d).at(-1);
  assert.deepEqual([bk.mode, bk.paid], ['none', 0]);
  assert.ok(cal[CAR].some((e) => e.start.dateTime && utcToZoned(Date.parse(e.start.dateTime), TZ).date === d && /^RDV /.test(e.summary)));
  // sent: the client's e-mail copied to the workshop
  const f2 = form({ date: addDays(d, 1), heure: '08:00', email: 'copie@example.com', tel: '06 44 55 66 78', prenom: 'Cora', nom: 'Copie', plaque: 'cc-222-cc', mode: 'none', note: '' });
  await go('/atelier/rdv/nouveau', { method: 'POST', form: f2 });
  const m = mails.find((x) => x.to[0] === 'copie@example.com');
  assert.ok(m);
  assert.ok((m.bcc || []).includes(env.NOTIFY_TO.toLowerCase()));
  // the workshop's own e-mail: never copied to itself
  assert.ok(!(mails.find((x) => x.to.includes(env.NOTIFY_TO))?.bcc || []).length);
});

test('« Acompte plus tard »: the slot kept, the client told; the link sent on the day agreed (from 8 h), 24 h to pay; paid: confirmed; unpaid: the slot freed and the workshop told', async () => {
  const { plannedDeposits } = await import('../worker.js');
  let rdv = addDays(day, 70);
  while ([0, 6].includes(new Date(`${rdv}T12:00:00Z`).getUTCDay())) rdv = addDays(rdv, 1);
  const payOn = addDays(rdv, -10);
  const page = await (await go('/atelier/rdv/nouveau')).text();
  assert.match(page, /name="mode" value="plustard"/);
  assert.match(page, /name="lien_le" type="date"/);
  // the link must leave before the day of the appointment
  const bad = await (await go('/atelier/rdv/nouveau', { method: 'POST', form: form({ date: rdv, heure: '08:00', email: 'bardin@example.com', tel: '06 12 98 76 54', prenom: 'Marc', nom: 'Bardin', plaque: 'mb-123-mb', mode: 'plustard', lien_le: rdv }) })).text();
  assert.match(bad, /doit partir avant le jour du rendez-vous/);
  mails.length = 0;
  const r = await go('/atelier/rdv/nouveau', { method: 'POST', form: form({ date: rdv, heure: '08:00', email: 'bardin@example.com', tel: '06 12 98 76 54', prenom: 'Marc', nom: 'Bardin', plaque: 'mb-123-mb', mode: 'plustard', lien_le: payOn, note: '' }) });
  assert.equal(r.status, 303);
  assert.match(new URL(r.headers.get('location'), SELF).searchParams.get('ok'), /Le lien d’acompte partira le .* au matin ; le client a reçu l’e-mail de réservation/);
  const booked = mails.find((m) => m.to[0] === 'bardin@example.com');
  assert.match(booked.subject, /est réservé$/);
  assert.match(booked.html, /vous sera envoyé par e-mail le \S+ \d+ \S+ : il sera à régler sous 24 h/);
  let link = sql("SELECT * FROM links WHERE send_on = ? AND status = 'planifie'", payOn)[0];
  assert.ok(link);
  assert.equal(link.due, 104.7);
  // « E-mails programmés » on the home page (1 December 2026), the soonest first: the link on its
  // day, a gift card sent to its recipient the day after
  {
    const { db } = await import('../store.js');
    await db(env, 'gift/create', { amount: 50, paid: 50, look: 'noel', toName: 'Julie', toEmail: 'julie.prog@example.com', delivery: 'destinataire', sendOn: addDays(payOn, 1), sendTime: '09:00', source: 'atelier', now: Date.now() });
    const home = await (await go('/atelier')).text();
    assert.match(home, /E-mails programmés/);
    assert.match(home, /Lien d’acompte \(104,70\s€\)<\/b> · Marc Bardin/);
    assert.match(home, /Carte cadeau 50\s€<\/b> · pour Julie/);
    assert.ok(home.indexOf('Lien d’acompte (104,70') < home.indexOf('Carte cadeau 50'));
  }
  const ev = cal[CAR].find((e) => e.id === link.event);
  assert.match(ev.summary, /^⏳ Acompte le /);
  assert.equal(ev.extendedProperties.private.solarcarHold, '2');
  assert.match(await (await go(`/atelier/rdv/lien/${link.id}`)).text(), /Le lien d’acompte \(104,70\s€\) partira par e-mail le/);
  // the day before: nothing; that day at 7 h: nothing yet; at 9 h: sent
  const at = (d, t) => zonedToUtc(d, t, TZ);
  assert.deepEqual(await plannedDeposits(env, at(addDays(payOn, -1), '09:00')), { sent: 0, freed: 0 });
  assert.deepEqual(await plannedDeposits(env, at(payOn, '07:23')), { sent: 0, freed: 0 });
  mails.length = 0;
  assert.deepEqual(await plannedDeposits(env, at(payOn, '09:23')), { sent: 1, freed: 0 });
  link = sql('SELECT * FROM links WHERE id = ?', link.id)[0];
  assert.equal(link.status, 'attente');
  assert.match(link.session, /^cs_/);
  assert.equal(sessions.get(link.session).amount_total, 10470);
  assert.match(mails.find((m) => m.to[0] === 'bardin@example.com').html, /Régler 104,70\s€ et confirmer/);
  assert.equal(cal[CAR].find((e) => e.id === link.event).extendedProperties.private.solarcarHold, '1');
  // paid: the appointment confirmed, nothing freed
  const s = sessions.get(link.session);
  Object.assign(s, { status: 'complete', payment_status: 'paid' });
  assert.equal((await hook({ type: 'checkout.session.completed', data: { object: s } })).status, 200);
  assert.equal(sql('SELECT status FROM links WHERE id = ?', link.id)[0].status, 'paye');
  assert.deepEqual(await plannedDeposits(env, at(addDays(payOn, 2), '09:23')), { sent: 0, freed: 0 });
  assert.equal(cal[CAR].find((e) => e.id === link.event).extendedProperties.private.solarcarHold, '0');

  // another one, never paid: freed 24 h after, the workshop told
  const rdv2 = addDays(rdv, 1);
  await go('/atelier/rdv/nouveau', { method: 'POST', form: form({ date: rdv2, heure: '08:00', email: 'oubli@example.com', tel: '06 12 98 76 55', prenom: 'Olga', nom: 'Oubli', plaque: 'oo-123-oo', mode: 'plustard', lien_le: payOn, note: '' }) });
  const l2 = sql("SELECT * FROM links WHERE send_on = ? AND status = 'planifie'", payOn)[0];
  await plannedDeposits(env, at(payOn, '10:23'));
  mails.length = 0;
  assert.deepEqual(await plannedDeposits(env, at(addDays(payOn, 1), '11:23')), { sent: 0, freed: 1 });
  assert.equal(cal[CAR].filter((e) => e.id === l2.event || e.extendedProperties?.private?.suiteOf === l2.event).length, 0);
  assert.equal(sql('SELECT status, released FROM links WHERE id = ?', l2.id)[0].status, 'expire');
  assert.match(mails.find((m) => m.to.includes(env.NOTIFY_TO)).subject, /^RDV retiré — Olga Oubli/);
  assert.equal(mails.filter((m) => m.to[0] === 'oubli@example.com').length, 0);
  // once only
  assert.deepEqual(await plannedDeposits(env, at(addDays(payOn, 1), '12:23')), { sent: 0, freed: 0 });
});

test('a quote of 6 h booked online: only the starts where 6 h fit (8 h → 15 h, 10 h → 17 h), each with its end; a job of 16 h goes on over the next day', async () => {
  const site = (path, init) => worker.fetch(new Request(`${SELF}${path}`, { ...init, headers: { origin: 'https://www.solarcar37.fr', 'content-type': 'text/plain;charset=UTF-8' } }), env);
  const q = await ask({ firstName: 'Thomas', lastName: 'Dechrome', email: 'thomas.dechrome@example.com', phone: '0698700990', services: 'Déchromage' });
  await go(`/atelier/devis/${q.id}/offre`, { method: 'POST', form: { montant: '350', prestation: 'Déchromage', duree: '360', acompte: '30' } });
  const t = sql('SELECT token FROM requests WHERE id = ?', q.id)[0].token;
  const sl = await (await site(`/api/devis/creneaux?n=${q.id}&t=${t}&from=${addDays(day, 84)}`)).json();
  const days = sl.slots.filter((d) => d.times.length);
  assert.ok(days.length);
  for (const d of days) {
    for (const tm of d.times) assert.ok(['08:00', '10:00'].includes(tm), tm);
    if (d.times.includes('08:00')) assert.equal(d.ends['08:00'], `${d.date} 15:00`);
  }
  // 16 h: two days of blocks
  await go(`/atelier/devis/${q.id}/offre`, { method: 'POST', form: { montant: '900', prestation: 'Covering', duree: '960', acompte: '' } });
  const sl2 = await (await site(`/api/devis/creneaux?n=${q.id}&t=${t}&from=${addDays(day, 84)}`)).json();
  const d2 = sl2.slots.find((d) => d.times.includes('08:00'));
  assert.ok(d2, 'a start at 8 h');
  assert.notEqual(d2.ends['08:00'].slice(0, 10), d2.date);
  assert.equal(d2.ends['08:00'].slice(11), '17:00');
  // a whole day or more: only at 8 h (never 10 h, 13 h or 15 h); 10 h ends the next day at 10 h
  for (const d of sl2.slots) assert.deepEqual(d.times, ['08:00']);
  await go(`/atelier/devis/${q.id}/offre`, { method: 'POST', form: { montant: '600', prestation: 'Covering', duree: '600', acompte: '' } });
  const sl3 = await (await site(`/api/devis/creneaux?n=${q.id}&t=${t}&from=${addDays(day, 84)}`)).json();
  assert.ok(sl3.slots.length);
  for (const d of sl3.slots) assert.deepEqual(d.times, ['08:00']);
  assert.equal(sl3.slots[0].ends['08:00'].slice(11), '10:00');
  assert.notEqual(sl3.slots[0].ends['08:00'].slice(0, 10), sl3.slots[0].date);
  await go(`/atelier/devis/${q.id}/offre`, { method: 'POST', form: { montant: '500', prestation: 'Covering', duree: '480', acompte: '' } });
  const sl4 = await (await site(`/api/devis/creneaux?n=${q.id}&t=${t}&from=${addDays(day, 84)}`)).json();
  for (const d of sl4.slots) assert.deepEqual([d.times, d.ends['08:00']], [['08:00'], `${d.date} 17:00`]);
});

test('« Aperçu de l’e-mail au client »: the e-mail of each way of paying shown, nothing created nor sent', async () => {
  const d = addDays(day, 77);
  const n0 = sql('SELECT COUNT(*) AS n FROM links')[0].n;
  mails.length = 0;
  const show = async (extra) => (await go('/atelier/rdv/apercu', { method: 'POST', form: form({ date: d, heure: '08:00', email: 'apercu@example.com', prenom: 'Anna', nom: 'Apercu', ...extra }) })).text();
  const dep = await show({ mode: 'deposit' });
  assert.match(dep, /rien n’a été envoyé ni enregistré/);
  assert.match(dep, /Régler 104,70\s€ et confirmer/);
  assert.match(dep, /Objet : <b[^>]*>Votre rendez-vous du/);
  assert.match(await show({ mode: 'full' }), /Régler 349\s€ et confirmer/);
  assert.match(await show({ mode: 'plustard', lien_le: addDays(d, -5) }), /arrivera par e-mail le/);
  const note = await (await go('/atelier/rdv/prix', { method: 'POST', form: form({ date: d, heure: '08:00', mode: 'plustard', lien_le: addDays(d, -5) }) })).json();
  assert.match(note.draft, /le lien de l’acompte \(104,70\s€\) vous sera envoyé par e-mail le/);
  assert.match(await show({ mode: 'tpe' }), /Rendez-vous confirmé/);
  assert.match(await show({ mode: 'none', note: '' }), /votre rendez-vous est confirmé/);
  assert.equal(mails.length, 0);
  assert.equal(sql('SELECT COUNT(*) AS n FROM links')[0].n, n0);
  assert.match(await (await go('/atelier/rdv/nouveau')).text(), /formaction="\/atelier\/rdv\/apercu" formtarget="_blank"/);
});

test('the quote editor: one line, more on demand, « Qté »; the length worked out from the lines (or chosen); the list shows the services written; « Voir l’e-mail exact » with its two buttons', async () => {
  const made = await go('/atelier/devis/nouveau', { method: 'POST', form: { prenom: 'Erwan', nom: 'Editeur', email: 'erwan@example.com', tel: '06 70 70 70 71', marque: 'Audi', modele: 'A3' } });
  const id = Number(new URL(made.headers.get('location'), SELF).pathname.match(/devis\/(\d+)/)[1]);
  let p = await (await go(`/atelier/devis/${id}/rediger`)).text();
  assert.equal((p.match(/class="dline"(?! data-xhidden)/g) || []).length, 1);
  assert.match(p, /data-addline/);
  assert.match(p, /<span>Qté<\/span>/);
  assert.match(p, /placeholder="Qté"/);
  assert.doesNotMatch(await (await go('/atelier/devis/nouveau')).text(), /Pour quoi \?/);
  // two lines of 7 h and 1 h: 8 h of work; its services in the list
  await go(`/atelier/devis/${id}/rediger`, { method: 'POST', form: [['l_preset', ''], ['l_label', 'Ciel étoilé'], ['l_detail', ''], ['l_qty', '1'], ['l_unit', '750'], ['l_preset', ''], ['l_label', 'Feux arrière'], ['l_detail', ''], ['l_qty', '1'], ['l_unit', '120'], ['vehicule', 'Audi A3'], ['remise_type', 'percent'], ['remise', ''], ['duree', '900'], ['accepter', '1'], ['message', ''], ['action', 'garder']] });
  p = await (await go(`/atelier/devis/${id}/rediger`)).text();
  assert.match(p, /<option value="900" selected>15 h<\/option>/);
  assert.match((await db(env, 'quotes/list', {})).quotes.find((q) => q.id === id).services, /^Ciel étoilé \+ Feux arrière$/);
  // the exact e-mail: its two buttons, nothing sent
  mails.length = 0;
  const e = await (await go(`/atelier/devis/${id}/apercu-email`)).text();
  assert.match(e, /rien n’a été envoyé/);
  // (no slot proposed unless he asks for it: the agenda button, the call back)
  assert.doesNotMatch(e, /NOS PROCHAINES DISPONIBILITÉS/);
  assert.match(e, /J’accepte et je choisis mon créneau/);
  assert.match(e, /J’accepte ce devis, rappelez-moi/);
  assert.equal(mails.length, 0);
});

test('the office screen (« Tableau de bord »): notes with an hour in the day (violet, yellow, orange), without one in « À faire » ticked or removed; cars to give back, deposits waiting, tomorrow; « Ma journée » leads there', async () => {
  let d = addDays(day, 91);
  while ([0, 6].includes(new Date(`${d}T12:00:00Z`).getUTCDay())) d = addDays(d, 1);
  const r0 = await go(`/atelier/journee?date=${d}`);
  assert.equal(r0.headers.get('location'), `/atelier/ecran?date=${d}`);
  let r = await go('/atelier/ecran/note', { method: 'POST', form: { date: d, type: 'commande', texte: 'Film Beluga 15 %', heure: '14:00' } });
  assert.match(new URL(r.headers.get('location'), SELF).searchParams.get('ok'), /Commande ajoutée à 14 h 00/);
  const order = cal[CAR].find((e) => e.extendedProperties?.private?.atelierNote === 'commande' && /Film Beluga/.test(e.summary));
  assert.deepEqual([order.colorId, order.transparency, order.summary], ['5', 'transparent', '📦 Commande — Film Beluga 15 %']);
  await go('/atelier/ecran/note', { method: 'POST', form: { date: d, type: 'note', texte: 'Rappeler M. Bardin', heure: '' } });
  const todo = cal[CAR].find((e) => e.extendedProperties?.private?.atelierNote === 'note' && /Rappeler M\. Bardin/.test(e.summary));
  assert.equal(todo.start.date, d);
  let p = await (await go(`/atelier/ecran?date=${d}`)).text();
  assert.match(p, /class="tl__b tl__b--commande"[^>]*><b>14 h 00 · Commande — Film Beluga 15 %/);
  assert.match(p, /class="todo__i todo__i--note"[^]*?Rappeler M\. Bardin/);
  for (const h of ['À faire', 'À traiter', 'Caisse de ce jour']) assert.match(p, new RegExp(h));
  assert.doesNotMatch(p, /Voitures à rendre/);
  // the day from 7 h to 18 h, wide (the old layout)
  assert.match(p, /<div class="scr__grid"><div class="scr__main">/);
  assert.match(p, /class="tl__h"[^>]*>7 h<\/span>/);
  assert.match(p, /class="tl__h"[^>]*>17 h<\/span>/);
  // a note opens (a tap in the day): all its words, « Fait », « Supprimer », « Modifier »
  const anchor = `note-${order.id.replace(/[^A-Za-z0-9_-]/g, '')}`;
  assert.match(p, new RegExp(`class="tl__b tl__b--commande" href="#${anchor}"`));
  assert.match(p, new RegExp(`<div class="notepop" id="${anchor}"[^]*?<p class="notepop__t">Film Beluga 15 %</p>[^]*?/fait"[^]*?/supprimer"[^]*?Modifier la note`));
  assert.match(p, /<a class="todo__t" href="#note-[^"]+">Rappeler M\. Bardin<\/a>/);
  const long = 'Aller chercher le drive au McDo à 18 h, puis passer chez Leroy Merlin prendre les rouleaux, rappeler le fournisseur de film pour la commande de la semaine prochaine';
  r = await go(`/atelier/ecran/note/${order.id}/modifier`, { method: 'POST', form: { date: d, type: 'note', texte: long, heure: '16:30' } });
  assert.match(new URL(r.headers.get('location'), SELF).searchParams.get('ok'), /Note modifiée \(16 h 30\)/);
  const edited = cal[CAR].find((e) => e.id === order.id);
  assert.deepEqual([edited.summary, edited.colorId, edited.extendedProperties.private.atelierNote], [`📝 ${long}`, '3', 'note']);
  assert.equal(utcToZoned(Date.parse(edited.start.dateTime), TZ).time, '16:30');
  p = await (await go(`/atelier/ecran?date=${d}`)).text();
  assert.ok(p.includes(`<p class="notepop__t">${long}</p>`));
  // no hour: into « À faire »
  await go(`/atelier/ecran/note/${order.id}/modifier`, { method: 'POST', form: { date: d, type: 'note', texte: long, heure: '' } });
  assert.equal(cal[CAR].find((e) => e.id === order.id).start.date, d);
  assert.match(p, /Demain|Lundi/);
  // done, then removed
  await go(`/atelier/ecran/note/${todo.id}/fait`, { method: 'POST', form: { date: d } });
  p = await (await go(`/atelier/ecran?date=${d}`)).text();
  assert.match(p, /todo__i--note is-done/);
  await go(`/atelier/ecran/note/${todo.id}/supprimer`, { method: 'POST', form: { date: d } });
  assert.ok(!cal[CAR].some((e) => e.id === todo.id));
  // an empty hour tapped: a new appointment or a note at that hour
  assert.match(p, /<a class="tl__slot" href="#heure-14"/);
  assert.match(p, new RegExp(`<div class="notepop" id="heure-14"[^]*?href="/atelier/rdv/nouveau\\?date=${d}&amp;heure=14:00"[^]*?<option value="14:30">14 h 30</option>`));
  const form14 = await (await go(`/atelier/rdv/nouveau?date=${d}&heure=14:00`)).text();
  assert.match(form14, new RegExp(`name="date" type="date" min="[^"]+" value="${d}"`));
  assert.match(form14, /name="heure" type="time" step="900" value="14:00"/);
  // nothing left to do: no « À faire » card at all
  await go(`/atelier/ecran/note/${order.id}/supprimer`, { method: 'POST', form: { date: d } });
  p = await (await go(`/atelier/ecran?date=${d}`)).text();
  assert.doesNotMatch(p, /À faire<\/h2>/);
});

test('a request opens on its quote, written from it: the car’s category, the windows asked, price and time from the catalogue; the message follows (stay, deposit never 0 €)', async () => {
  const { carKind, devisGuess, stayText } = await import('../atelier.js');
  assert.equal(carKind('Mini Countryman (2019)'), 'citadine');
  assert.equal(carKind('Peugeot 308 SW'), 'break');
  assert.equal(carKind('Peugeot 2008 2021'), 'suv');
  assert.equal(carKind('Renault Trafic'), 'utilitaire');
  assert.equal(carKind('Lada Niva'), null);
  // the list of the site first (content/voitures.js): the price the page has shown
  assert.equal(carKind('BMW Série 3 Touring (2020)'), 'break');
  assert.equal(carKind('BMW Série 3'), 'berline');
  assert.equal(carKind('Audi A3 Sportback'), 'citadine');
  assert.equal(carKind('Peugeot RCZ 2012'), null); // on quote: left to the workshop
  const g = devisGuess({ vehicle: 'BMW Série 1', services: 'Vitres teintées, Feux arrière teintés, Covering' }, 'Vitres arrière, feux arrière et catadioptres, covering du toit');
  // (a fixed price for the windows and the lights only: the covering, its line, written by the workshop)
  assert.deepEqual(g.lines.map((l) => [l.preset, l.label, l.unit]), [['vt-rear-citadine', g.lines[0].label, g.lines[0].unit], ['feux-rear', g.lines[1].label, g.lines[1].unit], ['', 'Covering', '']]);
  assert.ok(g.lines[0].unit > 0 && g.lines[1].unit > 0);
  assert.deepEqual(devisGuess({ vehicle: 'Peugeot 3008', services: 'Vitres teintées' }, 'Toutes les vitres svp').lines.map((l) => [l.preset, l.unit]), [['vt-full-suv', 350]]);
  // the windscreen named to be left out is no windscreen film; asked for, it is one
  for (const said of ['Toutes les vitres, hors pare-brise', 'Toutes les vitres sans le pare-brise', 'Toutes les vitres sauf le pare brise'])
    assert.deepEqual(devisGuess({ vehicle: 'Peugeot 3008', services: 'Vitres teintées' }, said).lines.map((l) => l.preset), ['vt-full-suv'], said);
  assert.deepEqual(devisGuess({ vehicle: 'Peugeot 3008', services: 'Vitres teintées' }, 'Toutes les vitres et le pare-brise').lines.map((l) => l.preset), ['vt-full-suv', 'pb-athermique']);
  assert.match(stayText(600), /déposez la voiture le matin à 8 h, elle reste à l’atelier pour la nuit, et vous la récupérez le lendemain à partir de 10 h/);
  assert.match(stayText(480), /à 8 h, et vous la récupérez le soir même à partir de 17 h/);

  const q = await ask({ firstName: 'Philippe', lastName: 'Countryman', email: 'philippe.countryman@example.com', phone: '0698700777', make: 'Mini', model: 'Countryman', services: 'Vitres teintées', message: 'Bonjour, je voudrais les vitres teintées arrière sur ma Mini Countryman.' });
  // the list opens a new request on its quote
  // the list opens a new request on its discussion: the answer first, the quote when the price is sure
  assert.match(await (await go('/atelier/devis')).text(), new RegExp(`href="/atelier/devis/${q.id}"`));
  const ed = await (await go(`/atelier/devis/${q.id}/rediger`)).text();
  assert.match(ed, /La demande de Philippe/);
  assert.match(ed, /vitres teintées arrière sur ma Mini Countryman/);
  assert.match(ed, /Prérempli d’après la demande : Mini Countryman → <b>citadine<\/b>/);
  assert.match(ed, /<option value="vt-rear-citadine" selected>/);
  // the car in its fields: make, model (year, plate)
  assert.match(ed, /name="marque" value="Mini"/);
  assert.match(ed, /name="modele" value="Countryman"/);
  assert.match(ed, /name="l_unit" value="220"/);
  assert.match(ed, /name="action" value="envoyer" data-confirm="Envoyer le devis à Philippe/);
  const auto0 = ed.match(/name="msg_auto" value="([^"]*)"/)[1];
  assert.match(auto0, /Nous avons préparé votre devis avec soin, pour les vitres teintées \(3\/4 arrière\)\. Pour le découvrir/);
  assert.doesNotMatch(auto0, /€/);
  // the page's script: the message written again as the lines, the time, the deposit change
  const live = async (form) => (await (await go(`/atelier/devis/${q.id}/message`, { method: 'POST', form })).json()).message;
  const m1 = await live([['l_preset', 'vt-rear-citadine'], ['l_label', 'Vitres teintées — 3/4 arrière'], ['l_qty', '1'], ['l_unit', '220'], ['duree', '600'], ['acompte_type', 'amount'], ['acompte', '100']]);
  assert.match(m1, /Voir mon devis en ligne/);
  assert.doesNotMatch(m1, /€/);
  const m2 = await live([['l_label', 'Covering du toit'], ['l_qty', '1'], ['l_unit', '']]);
  assert.match(m2, /covering du toit/);
  assert.doesNotMatch(m2, /\b0\s€/);
  // the discussion, before any quote: the two ways side by side (a plain answer, or the quote)
  const qp = await (await go(`/atelier/devis/${q.id}`)).text();
  assert.match(qp, /Juste un message[^]*Devis seul[^]*Devis \+ son créneau[^]*RDV \+ lien d’acompte/);
  assert.match(qp, /Répondre à Philippe/);
  await go(`/atelier/devis/${q.id}/rediger`, { method: 'POST', form: [['action', 'garder'], ['marque', 'Mini'], ['modele', 'Countryman'], ['annee', '2019'], ['l_preset', 'vt-rear-citadine'], ['l_label', 'Vitres teintées — 3/4 arrière'], ['l_qty', '1'], ['l_unit', '220']] });
  assert.equal(JSON.parse(sql('SELECT devis FROM requests WHERE id = ?', q.id)[0].devis).vehicle, 'Mini Countryman (2019)');
});

test('a quote sent a week ago without news: « à relancer », told once in the morning; « Voir la relance » shows the e-mail, « Envoyer la relance » sends it (the quote again), nothing on its own', async () => {
  const { db } = await import('../store.js');
  const q = await ask({ firstName: 'Paul', lastName: 'Relance', email: 'paul.relance@example.com', phone: '0698700555', make: 'Peugeot', model: '3008', services: 'Vitres teintées', message: 'Vitres arrière svp' });
  await go(`/atelier/devis/${q.id}/rediger`, { method: 'POST', form: [['action', 'garder'], ['civilite', 'Monsieur'], ['marque', 'Peugeot'], ['modele', '3008'], ['l_preset', 'vt-rear-suv'], ['l_label', 'Vitres teintées — 3/4 arrière'], ['l_qty', '1'], ['l_unit', '300'], ['accepter', '1']] });
  mails.length = 0;
  await go(`/atelier/devis/${q.id}/rediger`, { method: 'POST', form: [['action', 'confirmer']] });
  assert.equal(mails.filter((m) => m.to[0] === 'paul.relance@example.com').length, 1);
  // just sent: under it, when the follow-up will be (J+7, day and hour)
  assert.match(await (await go('/atelier/devis?statut=envoye')).text(), /<p class="qrel-next">[^]*?Relance prête le \S+ \d+ \S+ \(J\+7\) : le message sera prêt, vous confirmez l’envoi\./);
  // eight days without news
  const old = Date.now() - 8 * 86400000;
  sql("UPDATE requests SET status_at = ?, last_at = ? WHERE id = ?", old, old, q.id);
  sql('UPDATE messages SET at = ? WHERE request_id = ?', old, q.id);
  const list = await (await go('/atelier/devis?statut=relancer')).text();
  assert.match(list, new RegExp(`action="/atelier/devis/${q.id}/statut"><input type="hidden" name="statut" value="sans_suite"><input type="hidden" name="retour" value="relancer">`));
  assert.match(list, new RegExp(`href="/atelier/devis/${q.id}/relance" target="_blank"[^>]*>[^]*?Voir la relance`));
  assert.match(list, new RegExp(`action="/atelier/devis/${q.id}/relance"[^]*?data-confirm="Envoyer la relance à Paul`));
  // the morning: told once
  const due = (await db(env, 'quotes/remind-due', { now: Date.now() })).quotes;
  assert.ok(due.some((x) => x.id === q.id && x.who === 'Paul Relance'));
  assert.ok(!(await db(env, 'quotes/remind-due', { now: Date.now() })).quotes.some((x) => x.id === q.id));
  // the preview: nothing sent
  mails.length = 0;
  const prev = await (await go(`/atelier/devis/${q.id}/relance`)).text();
  assert.match(prev, /Aperçu de la relance/);
  assert.match(prev, /Bonjour Monsieur Relance,/);
  assert.match(prev, /Nous revenons vers vous au sujet de notre devis du \d+(?:er)? \S+ pour votre <strong>Peugeot 3008<\/strong>/);
  assert.match(prev, /Envoyer la relance à Paul/);
  assert.equal(mails.length, 0);
  // sent: the client gets it, with the quote again, no button (news only); no longer « à relancer »
  const sent = await go(`/atelier/devis/${q.id}/relance`, { method: 'POST', form: { retour: 'liste' } });
  assert.match(new URL(sent.headers.get('location'), SELF).searchParams.get('ok'), /Relance envoyée à Paul/);
  const m = mails.find((x) => x.to[0] === 'paul.relance@example.com');
  assert.match(m.text, /Le devis est à nouveau joint à ce message/);
  assert.equal(m.attachments.length, 1);
  assert.doesNotMatch(m.html, /J’accepte|choix=1/);
  assert.ok(!(await db(env, 'quotes/list', { status: 'envoye', now: Date.now() })).quotes.find((x) => x.id === q.id).remind);
  // « Classer sans suite » (1 December 2026): next to the follow-up in the list, and on the quote
  let page = await (await go(`/atelier/devis/${q.id}`)).text();
  assert.match(page, new RegExp(`action="/atelier/devis/${q.id}/statut" class="card"><input type="hidden" name="statut" value="sans_suite">[^]*?Classer sans suite`));
  const put = await go(`/atelier/devis/${q.id}/statut`, { method: 'POST', form: { statut: 'sans_suite', retour: 'relancer' } });
  const to = new URL(put.headers.get('location'), SELF);
  assert.equal(to.pathname + '?statut=' + to.searchParams.get('statut'), '/atelier/devis?statut=relancer');
  assert.match(to.searchParams.get('ok'), /classé sans suite\. S’il répond un jour, il reviendra tout seul/);
  assert.equal(sql('SELECT status FROM requests WHERE id = ?', q.id)[0].status, 'sans_suite');
  page = await (await go(`/atelier/devis/${q.id}`)).text();
  assert.match(page, /Classé sans suite : s’il répond, la demande revient toute seule/);
  assert.doesNotMatch(page, /name="statut" value="sans_suite"><p class="dim"/);
});

test('the cash counted twice before the guard: the copy taken off while the booking is overpaid, never a payment that differs', async () => {
  const { withoutDoubles } = await import('../store.js');
  const t = Date.parse('2026-11-25T10:00:00Z');
  const row = { total: 400, paid: 610, payments: JSON.stringify([{ ref: 'especes-1', how: 'especes', amount: 210, at: t }, { ref: 'especes-2', how: 'especes', amount: 210, at: t + 1500 }]) };
  const r = withoutDoubles({ ...row, paid: 400 + 210 });
  assert.equal(r.paid, 400);
  assert.deepEqual(r.pays.map((p) => p.ref), ['especes-1']);
  assert.deepEqual(r.off.map((p) => p.ref), ['especes-2']);
  // paid as it should (no excess), or two different payments: nothing touched
  assert.equal(withoutDoubles({ ...row, paid: 400, total: 610 }), null);
  assert.equal(withoutDoubles({ total: 300, paid: 400, payments: JSON.stringify([{ ref: 'tpe-1', how: 'tpe', amount: 200, at: t }, { ref: 'especes-1', how: 'especes', amount: 200, at: t }]) }), null);
  // an online payment is never taken off
  assert.equal(withoutDoubles({ total: 100, paid: 200, payments: JSON.stringify([{ ref: 'cs_1', amount: 100, at: t }, { ref: 'cs_2', amount: 100, at: t }]) }), null);
});

test('« Demander l’acompte » (1 December 2026): an appointment taken with everything to pay on the spot, its 30 % deposit asked by e-mail, seen first, planned for 8:00 and sent then; paid: said everywhere', async () => {
  // taken on the phone, everything at the workshop: rear windows of a city car, 220 €
  const date = addDays(day, 21);
  let res = await go('/atelier/rdv/nouveau', { method: 'POST', form: form({ mode: 'none', canal: 'telephone', date, heure: '08:00', prenom: 'Grégory', nom: 'Bardin', email: 'gregory@example.com', tel: '06 03 68 42 57', vt_formule: 'rear', x_preset: '', feux: '', force: '1' }) });
  assert.match(where(res).searchParams.get('ok'), /^Rendez-vous inscrit dans l’agenda/);
  const bk = sql("SELECT * FROM bookings WHERE session LIKE 'atelier-%' ORDER BY created DESC")[0];
  assert.deepEqual([bk.total, bk.paid, bk.mode], [220, 0, 'none']);
  const href = `/atelier/rdv/r/${bk.session}`;
  // the card: 30 % proposed, the next 8:00 by default
  let page = await (await go(href)).text();
  assert.match(page, /Demander l’acompte · 66\s€/);
  assert.match(page, /id="d-montant" name="montant" inputmode="decimal" required value="66"/);
  assert.match(page, /id="d-heure" name="heure" type="time" value="08:00"/);
  // seen first, in its own tab: nothing sent, no payment page
  const tomorrow = addDays(utcToZoned(Date.now(), TZ).date, 1);
  const sendAt = zonedToUtc(tomorrow, '08:00', TZ);
  const before = sessions.size;
  mails.length = 0;
  res = await go(`${href}/acompte`, { method: 'POST', form: { montant: '66', duree: '24', note: '', jour: tomorrow, heure: '08:00', envoi: 'voir' } });
  const seen = await res.text();
  assert.match(seen, /Aperçu, rien n’est parti\.<\/b> À : gregory@example\.com · envoi programmé le /);
  assert.match(seen, /Objet : <b[^>]*>Votre rendez-vous du [^<]+ à 8 h 00 : réservation et acompte/);
  assert.match(seen, /comme convenu, voici la réservation de votre rendez-vous à l’atelier\. Pour la confirmer, il reste à régler l’acompte de 30 % en ligne : 66 €\. Le reste, 154 €, se règle à la réception du véhicule\./);
  assert.match(seen, /Régler l’acompte de 66 €/);
  assert.match(seen, /À régler à la réception du véhicule<\/td><td[^>]*><span[^>]*>154 €/);
  assert.match(seen, /droit de rétractation de 14 jours/);
  assert.equal(mails.length, 0);
  assert.equal(sessions.size, before);
  // planned: a moment passed is refused; then 8:00 tomorrow, nothing sent yet
  res = await go(`${href}/acompte`, { method: 'POST', form: { montant: '66', duree: '24', jour: utcToZoned(Date.now() - 3600000, TZ).date, heure: utcToZoned(Date.now() - 3600000, TZ).time, envoi: 'programme' } });
  assert.match(where(res).searchParams.get('err'), /Choisissez un moment à venir/);
  res = await go(`${href}/acompte`, { method: 'POST', form: { montant: '66', duree: '24', jour: tomorrow, heure: '08:00', envoi: 'programme' } });
  assert.match(where(res).searchParams.get('ok'), /^Demande d’acompte programmée le .+ à 8 h 00 : elle partira toute seule à gregory@example\.com\.$/);
  // planned again: replaces it; cancelled: nothing left to send
  res = await go(`${href}/acompte`, { method: 'POST', form: { montant: '70', duree: '6', jour: tomorrow, heure: '08:00', envoi: 'programme' } });
  assert.deepEqual(sql('SELECT status FROM planned_mails WHERE session = ? ORDER BY id', bk.session).map((r) => r.status), ['annule', 'programme']);
  page = await (await go(href)).text();
  assert.match(page, /Envoi programmé le .+ à 8 h 00<\/b> : acompte de 70\s€, lien valable 6 h, à gregory@example\.com/);
  // and on the home page, « E-mails programmés » (1 December 2026), opening the appointment
  const home = await (await go('/atelier')).text();
  assert.match(home, new RegExp(`href="${href}"><time>demain · 8 h 00</time><span><b>Demande d’acompte</b> · Grégory`));
  const plan = sql("SELECT id FROM planned_mails WHERE status = 'programme'")[0];
  res = await go(`${href}/acompte-annuler`, { method: 'POST', form: { plan: String(plan.id) } });
  assert.match(where(res).searchParams.get('ok'), /Envoi programmé annulé/);
  assert.equal(sql("SELECT COUNT(*) AS n FROM planned_mails WHERE status = 'programme'")[0].n, 0);
  // the one kept: 66 €, 24 h, 8:00 tomorrow
  await go(`${href}/acompte`, { method: 'POST', form: { montant: '66', duree: '24', jour: tomorrow, heure: '08:00', envoi: 'programme' } });
  assert.equal(mails.length, 0);
  // a minute before: nothing; at 8:00: sent once, its payment page made then, valid 24 h from then
  assert.deepEqual(await sendPlannedMails(env, sendAt - 60000), { sent: 0, failed: 0, dropped: 0 });
  assert.deepEqual(await sendPlannedMails(env, sendAt + 1000), { sent: 1, failed: 0, dropped: 0 });
  assert.deepEqual(await sendPlannedMails(env, sendAt + 61000), { sent: 0, failed: 0, dropped: 0 });
  const m = mails.filter((x) => x.to[0] === 'gregory@example.com');
  assert.equal(m.length, 1);
  assert.match(m[0].subject, /: réservation et acompte$/);
  const s = [...sessions.values()].at(-1);
  assert.deepEqual([s.amount_total, s.metadata.kind, s.metadata.what, s.metadata.booking], [6600, 'supplement', 'acompte', bk.session]);
  assert.ok(Math.abs(s.expires_at * 1000 - (sendAt + 1000 + 24 * 3600000)) < 120000);
  assert.ok(m[0].html.includes(s.url));
  assert.equal(sql('SELECT status FROM planned_mails WHERE session = ? ORDER BY id DESC', bk.session)[0].status, 'envoye');
  page = await (await go(href)).text();
  assert.match(page, /Demande d’acompte envoyée le /);
  // paid: added once to what is paid, the calendar says it, the page too; the card goes
  Object.assign(s, { status: 'complete', payment_status: 'paid' });
  await hook({ type: 'checkout.session.completed', data: { object: s } });
  await hook({ type: 'checkout.session.completed', data: { object: s } });
  assert.equal(sql('SELECT paid FROM bookings WHERE session = ?', bk.session)[0].paid, 66);
  assert.match(cal[CAR].find((e) => e.id === bk.event).description, /— Règlements depuis la réservation —\nDéjà réglé : 66 € — reste à régler : 154 €/);
  page = await (await go(href)).text();
  assert.match(page, /Acompte réglé en ligne \(30 %\)/);
  assert.doesNotMatch(page, /Demander l’acompte ·/);
  // planned again meanwhile (by another tab): dropped at its time, the workshop told
  await (await import('../store.js')).db(env, 'mail/plan', { session: bk.session, kind: 'acompte', opts: { deposit: 66, hours: 24 }, sendAt: Date.now() + 120000, now: Date.now() });
  mails.length = 0;
  assert.deepEqual(await sendPlannedMails(env, Date.now() + 180000), { sent: 0, failed: 0, dropped: 1 });
  assert.equal(mails.filter((x) => x.to[0] === 'gregory@example.com').length, 0);
});

test('a certificate from the client card, without an appointment: the car chosen, the same form, PDF and sending; listed on the card; nothing else of an appointment reachable; deleted', async () => {
  const made = await go('/atelier/clients', { method: 'POST', form: { firstName: 'Margot', lastName: 'Sans-Rdv', email: 'margot@example.com', phone: '06 98 71 14 03', marque: 'Renault', modele: 'Clio', annee: '2019', plate: 'kk-321-ll', source: '', notes: '', type: 'particulier' } });
  const id = Number(where(made).pathname.split('/').pop());
  await go(`/atelier/clients/${id}/vehicule`, { method: 'POST', form: { marque: 'Tesla', modele: 'Model 3', plaque: 'mm-555-nn' } });
  let card = await (await go(`/atelier/clients/${id}`)).text();
  assert.match(card, /href="#certificats">[^]*?Certificat de pose/);
  assert.match(card, /id="certificats"[^]*?<select id="cert-car" name="vehicule"><option value="0">Renault Clio \(2019\) — KK-321-LL<\/option><option value="1">Tesla Model 3 — MM-555-NN<\/option>/);
  // the second car: its paper opened, then its form, filled from the card
  const r0 = await go(`/atelier/clients/${id}/certificat`, { method: 'POST', form: { vehicule: '1', doc: 'certificat' } });
  const href = where(r0).pathname.replace(/\/certificat$/, '');
  assert.match(href, /^\/atelier\/rdv\/r\/papier-\d+$/);
  const fp = await (await go(`${href}/certificat`)).text();
  assert.match(fp, /name="c_nom" value="Margot Sans-Rdv"/);
  assert.match(fp, /name="c_email" type="email" value="margot@example\.com"/);
  assert.match(fp, /name="marque" value="Tesla"/);
  assert.match(fp, /name="plaque" value="MM-555-NN"/);
  assert.doesNotMatch(fp, /tag--gold">prévu/);
  // saved: back on its page (« Papiers »), the preview, the PDF, sent with its file
  let r = await go(`${href}/certificat`, { method: 'POST', form: { c_nom: 'Margot Sans-Rdv', c_tel: '06 98 71 14 03', c_email: 'margot@example.com', marque: 'Tesla', modele: 'Model 3', annee: '2022', plaque: 'mm-555-nn', g_pare_brise: '', g_avant: '70', g_arriere: '15', g_custodes: '15', g_lunette: '15', mesure: '', notes: '' } });
  assert.equal(where(r).pathname, href);
  assert.match(where(r).searchParams.get('ok'), /aperçu et envoi depuis « Papiers », ci-dessous/);
  const pg = await (await go(href)).text();
  assert.match(pg, /Certificat <em>sans rendez-vous<\/em>/);
  assert.match(pg, /Tesla Model 3 · MM-555-NN/);
  assert.match(pg, /Certificat de pose — vitres teintées<\/b><small>pose du [^<]* · avant non mesuré/);
  assert.match(pg, new RegExp(`href="/atelier/clients/${id}"`));
  assert.match(await (await go(`${href}/certificat/apercu`)).text(), /<iframe src="[^"]+\/certificat\.pdf/);
  const pdf = Buffer.from(await (await go(`${href}/certificat.pdf`)).arrayBuffer());
  assert.equal(pdf.slice(0, 5).toString(), '%PDF-');
  mails.length = 0;
  r = await go(`${href}/envoyer`, { method: 'POST', form: { doc: 'certificat' } });
  assert.match(where(r).searchParams.get('ok'), /Certificat envoyé à margot@example\.com/);
  assert.equal(where(r).pathname, href);
  const m = mails.find((x) => x.to[0] === 'margot@example.com');
  assert.equal(m.attachments[0].filename, 'Certificat de pose SOLAR CAR 37.pdf');
  assert.match(m.html, /Tesla Model 3/);
  // on the card, with its state; no appointment was made, nothing in the agenda
  card = await (await go(`/atelier/clients/${id}`)).text();
  assert.match(card, /id="certificats"[^]*?<b>Tesla Model 3 — MM-555-NN<\/b><br><span class="dim">sans rendez-vous · pose du [^<]*<\/span><\/a><span><span class="tag tag--warn">vitres · avant non mesuré<\/span>/);
  assert.equal(sql('SELECT COUNT(*) AS n FROM bookings WHERE client_id = ?', id)[0].n, 0);
  // the rest of an appointment's page is not reachable from a paper
  for (const what of ['etape', 'encaisser', 'annuler', 'facture/brouillon', 'ajout']) {
    r = await go(`${href}/${what}`, { method: 'POST', form: { etape: 'pret' } });
    assert.equal(where(r).pathname, href, what);
  }
  // the lights of the first car (one car only: its plate from the card)
  r = await go(`/atelier/clients/${id}/certificat`, { method: 'POST', form: { vehicule: '0', doc: 'feux' } });
  assert.match(where(r).pathname, /^\/atelier\/rdv\/r\/papier-\d+\/feux$/);
  const lp = await (await go(where(r).pathname)).text();
  assert.match(lp, /name="marque" value="Renault"/);
  assert.match(lp, /name="plaque" value="KK-321-LL"/);
  // deleted: back on the card, gone
  r = await go(`${href}/supprimer`, { method: 'POST', form: {} });
  assert.equal(where(r).pathname, `/atelier/clients/${id}`);
  assert.match(where(r).searchParams.get('ok'), /Certificat supprimé/);
  assert.doesNotMatch(await (await go(`/atelier/clients/${id}`)).text(), /Tesla Model 3 — MM-555-NN<\/b><br><span class="dim">sans rendez-vous/);
  assert.match((await (await go(href)).text()), /introuvable/);
});

test('« RDV fixé + acompte » (10 December 2026): the day set in the quote editor, its slot held, one e-mail (the quote, the appointment, « Régler l’acompte »); sent again: the old hold cancelled; paid: confirmed, « Validé »', async () => {
  const q = await ask({ firstName: 'Fabien', lastName: 'Fixe', email: 'fabien.fixe@example.com', phone: '0698711788' });
  const qp = await (await go(`/atelier/devis/${q.id}`)).text();
  assert.match(qp, new RegExp(`href="/atelier/devis/${q.id}/rediger\\?mode=rdv"[^>]*>[^]*?Devis \\+ RDV fixé \\+ acompte`));
  const ed = await (await go(`/atelier/devis/${q.id}/rediger?mode=rdv`)).text();
  assert.match(ed, /name="apres" value="rdv" checked/);
  assert.match(ed, /class="drdv" data-drdv><div class="row">/);
  // (a weekday with nothing in the agenda yet: the other tests' days move with today's date)
  let day1 = addDays(day, 29);
  while ([0, 6].includes(new Date(`${day1}T12:00:00Z`).getUTCDay()) || cal[CAR].some((e) => e.status !== 'cancelled' && String(e.start?.dateTime || '').startsWith(day1))) day1 = addDays(day1, 1);
  const lines = [['l_preset', ''], ['l_label', 'Covering du toit'], ['l_detail', ''], ['l_qty', '1'], ['l_unit', '350'], ['vehicule', 'Audi A3'], ['duree', '180'], ['apres', 'rdv'], ['message', 'Bonjour Fabien,\n\nVoici votre devis et votre rendez-vous.']];
  // no day yet: said, nothing made nor sent
  const n0 = mails.length;
  let r = await go(`/atelier/devis/${q.id}/rediger`, { method: 'POST', form: [...lines, ['rdv_date', ''], ['rdv_heure', ''], ['action', 'envoyer']] });
  assert.match(where(r).searchParams.get('err'), /Choisissez la date et l’heure du rendez-vous/);
  assert.equal(mails.length, n0);
  // the e-mail, seen before: the appointment and its button
  await go(`/atelier/devis/${q.id}/rediger`, { method: 'POST', form: [...lines, ['rdv_date', day1], ['rdv_heure', '09:00'], ['action', 'garder']] });
  const pv = await (await go(`/atelier/devis/${q.id}/apercu`)).text();
  assert.match(pv, /Votre rendez-vous<\/p><p style="margin:0 0 4px"><b>[^<]+ · 9 h – 12 h<\/b>/);
  assert.match(pv, /Régler l’acompte de 105\s€/);
  assert.match(await (await go(`/atelier/devis/${q.id}/apercu-email`)).text(), /VOTRE RENDEZ-VOUS/);
  assert.equal(mails.length, n0);
  // sent: held in the agenda, one e-mail to the client
  r = await go(`/atelier/devis/${q.id}/rediger`, { method: 'POST', form: [...lines, ['rdv_date', day1], ['rdv_heure', '09:00'], ['action', 'envoyer']] });
  assert.match(where(r).searchParams.get('ok'), /envoyé à Fabien avec son rendez-vous du [^(]+ à 9 h \(bloqué dans l’agenda\) et le bouton pour régler l’acompte de 105\s€, valable 24 h/);
  const sent = mails.slice(n0).filter((m) => m.to[0] === 'fabien.fixe@example.com');
  assert.equal(sent.length, 1);
  const m = sent[0];
  const s1 = [...sessions.values()].at(-1);
  assert.equal(s1.amount_total, 10500);
  assert.match(m.html, /Voir mon devis en ligne/);
  assert.match(m.html, /VOTRE RENDEZ-VOUS<\/p>\s*<p[^>]*>[^<]+ · 9 h – 12 h<\/p>/);
  assert.ok(m.html.includes(`href="${s1.url}"`));
  assert.match(m.html, /Régler l’acompte de 105\s€/);
  assert.match(m.html, /Le reste, 245\s€, se règle à l’atelier/);
  assert.match(m.html, /\*\*|nous vous réservons|Bonjour Fabien/);
  assert.doesNotMatch(m.html, /J’accepte et je choisis mon créneau/);
  assert.match(m.text, /Régler l’acompte : https:\/\//);
  const link1 = sql('SELECT * FROM links WHERE id = (SELECT link FROM requests WHERE id = ?)', q.id)[0];
  assert.deepEqual([link1.status, link1.date, link1.time, link1.due, link1.total], ['attente', day1, '09:00', 105, 350]);
  assert.equal(sql('SELECT status FROM requests WHERE id = ?', q.id)[0].status, 'lien');
  const hold1 = cal[CAR].find((e) => e.id === link1.event);
  assert.ok(hold1 && hold1.status !== 'cancelled');
  // its page: the appointment held, the deposit to pay (no other slot to choose)
  const token = sql('SELECT token FROM requests WHERE id = ?', q.id)[0].token;
  const api = async () => (await worker.fetch(new Request(`${SELF}/api/devis?n=${q.id}&t=${token}&atelier=1`, { headers: { origin: 'https://www.solarcar37.fr' } }), env)).json();
  let info = await api();
  assert.deepEqual([info.rdv?.date, info.rdv?.time, info.rdv?.due, info.rdv?.url, info.bookable], [day1, '09:00', 105, s1.url, false]);
  // sent again at another hour: the first hold cancelled, a new one
  r = await go(`/atelier/devis/${q.id}/rediger`, { method: 'POST', form: [...lines, ['rdv_date', day1], ['rdv_heure', '13:00'], ['action', 'envoyer']] });
  assert.match(where(r).searchParams.get('ok'), /à 13 h \(bloqué dans l’agenda\)/);
  assert.equal(sql('SELECT status FROM links WHERE id = ?', link1.id)[0].status, 'annule');
  assert.ok(!cal[CAR].some((e) => e.id === link1.event && e.status !== 'cancelled'));
  const link2 = sql('SELECT * FROM links WHERE id = (SELECT link FROM requests WHERE id = ?)', q.id)[0];
  assert.notEqual(link2.id, link1.id);
  assert.equal(link2.time, '13:00');
  // paid: the appointment confirmed, the quote « Validé », its page says so
  const s2 = sessions.get(link2.session);
  Object.assign(s2, { status: 'complete', payment_status: 'paid' });
  await hook({ type: 'checkout.session.completed', data: { object: s2 } });
  assert.equal(sql('SELECT status FROM requests WHERE id = ?', q.id)[0].status, 'valide');
  assert.equal(sql("SELECT paid FROM bookings WHERE date = ? AND time = '13:00' ORDER BY created DESC LIMIT 1", day1)[0].paid, 105);
  info = await api();
  assert.deepEqual([info.booked, info.rdv], [true, null]);
  // sent once more after it is paid: refused, nothing sent
  const n1 = mails.length;
  r = await go(`/atelier/devis/${q.id}/rediger`, { method: 'POST', form: [...lines, ['rdv_date', day1], ['rdv_heure', '15:00'], ['action', 'envoyer']] });
  assert.match(where(r).searchParams.get('err'), /déjà son rendez-vous, réglé/);
  assert.equal(mails.slice(n1).filter((x) => x.to[0] === 'fabien.fixe@example.com').length, 0);
});

test('the measure of the front typed with its « % » is read; a certificate given with « Conforme » before a measure was needed says, once opened again, that it replaces the first one', async () => {
  const { measureOf } = await import('../rdv-docs.js');
  assert.deepEqual(['65 %', '71 %', '71,5 %', '71.5', '715', 'abc', '-5', ''].map(measureOf), [65, 71, 71.5, 71.5, null, null, null, null]);
  const { PDFPage } = await import('pdf-lib');
  const draw = PDFPage.prototype.drawText;
  let drawn = [];
  PDFPage.prototype.drawText = function (t, o) {
    drawn.push(t);
    return draw.call(this, t, o);
  };
  const made = await go('/atelier/clients', { method: 'POST', form: { firstName: 'Iris', lastName: 'Mesure', email: 'iris.mesure@example.com', phone: '06 98 71 19 02', marque: 'Renault', modele: 'Clio', annee: '2019', plate: 'kk-654-ll', source: '', notes: '', type: 'particulier' } });
  const r0 = await go(`/atelier/clients/${where(made).pathname.split('/').pop()}/certificat`, { method: 'POST', form: { vehicule: '0', doc: 'certificat' } });
  const href = where(r0).pathname.replace(/\/certificat$/, '');
  const paper = Number(href.match(/papier-(\d+)$/)[1]);
  const save = (more) => go(`${href}/certificat`, { method: 'POST', form: { marque: 'Renault', modele: 'Clio', annee: '2019', plaque: 'kk-654-ll', g_pare_brise: '', g_avant: '70', g_arriere: '15', g_custodes: '15', g_lunette: '15', mesure: '', notes: '', ...more } });
  const cert = () => JSON.parse(sql('SELECT cert FROM papers WHERE id = ?', paper)[0].cert);
  const words = async () => {
    drawn = [];
    await (await go(`${href}/certificat.pdf`)).arrayBuffer();
    return drawn.join(' ').replace(/\s+/g, ' ');
  };
  // a certificate of today: nothing to replace
  await save();
  assert.equal(cert().v, 2);
  assert.match(await words(), /Le vitrage n’a pas été mesuré avec son film/);
  assert.doesNotMatch(await words(), /Remplace l’exemplaire/);
  // one given before the publication (« CONFORME » was printed on it), opened again, then saved as it is
  sql('UPDATE papers SET cert = ? WHERE id = ?', JSON.stringify({ ...cert(), v: undefined }), paper);
  assert.match(await words(), /Remplace l’exemplaire de même référence qui portait « Conforme »/);
  await save();
  assert.equal(cert().v, undefined);
  assert.match(await words(), /Remplace l’exemplaire/);
  // measured: said as it is, with or without the « % »
  await save({ mesure: '71,5 %' });
  assert.equal(cert().measure, 71.5);
  assert.match(await words(), /Mesuré sur le véhicule, film posé : 71,5\s?% de lumière à l’avant/);
  assert.match(where(await save({ mesure: '65 %' })).searchParams.get('err') || '', /l’avant n’est pas conforme : faites lire la décharge/);
  PDFPage.prototype.drawText = draw;
});

test('the certificate follows the client card (Max, 10 December 2026): the e-mail changed on the card after the certificate was saved is the one it goes to, older certificates too; an address typed apart stays; « Date de pose » chosen, printed, checked', async () => {
  const { poseDay, certClient } = await import('../rdv-docs.js');
  const cardForm = (email) => ({ firstName: 'Max', lastName: 'Carte-Suit', email, phone: '06 98 71 15 07', marque: 'Audi', modele: 'A3', annee: '2020', plate: 'mx-100-cs', source: '', notes: '', type: 'particulier' });
  const made = await go('/atelier/clients', { method: 'POST', form: cardForm('max.ancien@example.com') });
  const id = Number(where(made).pathname.split('/').pop());
  const r0 = await go(`/atelier/clients/${id}/certificat`, { method: 'POST', form: { doc: 'certificat' } });
  const href = where(r0).pathname.replace(/\/certificat$/, '');
  const paper = Number(href.split('-').pop());
  // no appointment: the day of fitting is today by default
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date());
  let fp = await (await go(`${href}/certificat`)).text();
  assert.match(fp, new RegExp(`name="pose_le" type="date" value="${today}"`));
  const form = { c_nom: 'Max Carte-Suit', c_tel: '06 98 71 15 07', c_email: 'max.ancien@example.com', marque: 'Audi', modele: 'A3', annee: '2020', plaque: 'mx-100-cs', g_pare_brise: '', g_avant: '70', g_arriere: '15', g_custodes: '15', g_lunette: '15', mesure: '', notes: '', pose_le: '2026-12-03' };
  let r = await go(`${href}/certificat`, { method: 'POST', form });
  assert.ok(where(r).searchParams.get('ok'), where(r).search);
  const certOf = () => JSON.parse(sql('SELECT cert FROM papers WHERE id = ?', paper)[0].cert);
  assert.equal(certOf().posedOn, '2026-12-03');
  assert.equal(certOf().client.card.email, 'max.ancien@example.com');
  // the card changed afterwards: the form, the preview and the sending follow it
  await go('/atelier/clients', { method: 'POST', form: { id: String(id), ...cardForm('max.nouveau@example.com') } });
  fp = await (await go(`${href}/certificat`)).text();
  assert.match(fp, /name="c_email" type="email" value="max\.nouveau@example\.com"/);
  assert.match(fp, /name="pose_le" type="date" value="2026-12-03"/);
  const pv = await (await go(`${href}/certificat/apercu`)).text();
  assert.match(pv, /Vitres teintées · posées le 3 décembre 2026/);
  assert.match(pv, /Envoyer le certificat à max\.nouveau@example\.com/);
  assert.match(await (await go(href)).text(), /<small>pose du 3 déc\. 2026 · avant non mesuré/);
  mails.length = 0;
  r = await go(`${href}/envoyer`, { method: 'POST', form: { doc: 'certificat' } });
  assert.match(where(r).searchParams.get('ok'), /Certificat envoyé à max\.nouveau@example\.com/);
  assert.deepEqual(mails.map((m) => m.to[0]), ['max.nouveau@example.com']);
  // a certificate saved before (no copy of the card, the old address typed): it follows the card too
  const legacy = certOf();
  delete legacy.client.card;
  delete legacy.posedOn;
  sql('UPDATE papers SET cert = ? WHERE id = ?', JSON.stringify(legacy), paper);
  mails.length = 0;
  r = await go(`${href}/envoyer`, { method: 'POST', form: { doc: 'certificat' } });
  assert.match(where(r).searchParams.get('ok'), /Certificat envoyé à max\.nouveau@example\.com/);
  // its day stays the one it printed (the day it was saved)
  assert.equal(poseDay(legacy), new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date(legacy.at)));
  // an address typed on the certificate, apart from the card: it stays, even when the card changes again
  r = await go(`${href}/certificat`, { method: 'POST', form: { ...form, c_email: 'max.bureau@example.com' } });
  await go('/atelier/clients', { method: 'POST', form: { id: String(id), ...cardForm('max.encore@example.com') } });
  mails.length = 0;
  r = await go(`${href}/envoyer`, { method: 'POST', form: { doc: 'certificat' } });
  assert.match(where(r).searchParams.get('ok'), /Certificat envoyé à max\.bureau@example\.com/);
  // the e-mail emptied on the form: the card's
  assert.deepEqual(certClient({ first: 'Max', last: 'Carte-Suit', email: 'a@example.com', phone: '' }, { client: { name: 'Max Carte-Suit', email: '' } }), { name: 'Max Carte-Suit', phone: '', email: 'a@example.com' });
  // the day checked: a day that does not exist, more than a year ahead: refused, nothing changed
  for (const bad of ['2026-02-31', '2031-01-01', 'demain']) {
    r = await go(`${href}/certificat`, { method: 'POST', form: { ...form, pose_le: bad } });
    assert.match(where(r).searchParams.get('err') || '', /La date de pose n’est pas valide/, bad);
  }
  assert.equal(certOf().posedOn, '2026-12-03');
  // the front below the law, the waiver ticked today for a fitting on the 3rd: the PDF still made
  r = await go(`${href}/certificat`, { method: 'POST', form: { ...form, g_avant: '15', ack: '1' } });
  assert.equal(certOf().posedOn, '2026-12-03');
  const pdf = Buffer.from(await (await go(`${href}/certificat.pdf`)).arrayBuffer());
  assert.equal(pdf.slice(0, 5).toString(), '%PDF-');
});

test('the certificate of warranty of renovated headlights under a PPF (11 December 2026): offered on an appointment with a headlights renovation, its form (the optics, renovated, the film kept for the next), the film guaranteed 10 years printed until when, sent with its PDF; from the client card too; « Autre certificat » for the others', async () => {
  sql("INSERT INTO clients (first, last, email, phone, created, last_seen) VALUES ('Paul', 'Phares', 'paul.phares@example.com', '0698711921', 1, 1)");
  const cid = sql("SELECT id FROM clients WHERE email = 'paul.phares@example.com'")[0].id;
  sql("INSERT INTO bookings (session, client_id, date, time, minutes, items, total, mode, paid, vehicle, created, stage) VALUES ('cs_phares_paul_1', ?, '2026-12-11', '09:00', 90, ?, 79, 'none', 0, 'Volvo XC90', 1, 'encours')", cid, JSON.stringify([{ label: 'Rénovation de phares', price: 79 }]));
  const href = '/atelier/rdv/r/cs_phares_paul_1';
  let rp = await (await go(href)).text();
  assert.match(rp, /Certificat de garantie — phares \+ PPF<\/b><small>à remplir : film PPF garanti 10 ans/);
  assert.match(rp, /Autre certificat : <a href="[^"]+\/certificat">vitres teintées<\/a> · <a href="[^"]+\/feux">feux teintés<\/a>/);
  // the form: both front headlights, renovated, the day of the appointment
  let fp = await (await go(`${href}/phares`)).text();
  assert.match(fp, /name="p_avant_g" value="1" checked/);
  assert.match(fp, /name="p_avant_d" value="1" checked/);
  assert.doesNotMatch(fp, /name="p_arriere" value="1" checked/);
  assert.match(fp, /name="renov" value="1" checked/);
  assert.match(fp, /name="pose_le" type="date" value="2026-12-11"/);
  assert.match(fp, /name="c_email" type="email" value="paul\.phares@example\.com"/);
  const form = [['c_nom', 'Paul Phares'], ['c_tel', '0698711921'], ['c_email', 'paul.phares@example.com'], ['marque', 'Volvo'], ['modele', 'XC90'], ['annee', '2016'], ['plaque', 'pp-111-ph'], ['pose_le', '2026-12-11'], ['renov', '1'], ['ref', 'Film PPF Exemple 8 mil'], ['notes', '']];
  let r = await go(`${href}/phares`, { method: 'POST', form: form.filter(([k]) => !k.startsWith('p_')) });
  assert.match(where(r).searchParams.get('err'), /Cochez au moins un phare/);
  r = await go(`${href}/phares`, { method: 'POST', form: [...form, ['p_avant_g', '1'], ['p_avant_d', '1']] });
  assert.match(where(r).searchParams.get('ok'), /Certificat de garantie des phares enregistré/);
  const c = JSON.parse(sql('SELECT cert_phares FROM bookings WHERE session = ?', 'cs_phares_paul_1')[0].cert_phares);
  assert.deepEqual([c.places, c.renov, c.ref, c.posedOn, c.plate, c.vehicle], [{ avant_g: true, avant_d: true, arriere: false }, true, 'Film PPF Exemple 8 mil', '2026-12-11', 'PP-111-PH', 'Volvo XC90']);
  assert.equal(sql("SELECT cert FROM bookings WHERE session = 'cs_phares_paul_1'")[0].cert, '');
  rp = await (await go(href)).text();
  assert.match(rp, /Certificat de garantie — phares \+ PPF<\/b><small>pose du 11 déc\. 2026 · film garanti 10 ans, jusqu’au 11 déc\. 2036/);
  // the preview, the e-mail, the PDF
  const pv = await (await go(`${href}/phares/apercu`)).text();
  assert.match(pv, /Phares \+ film PPF · posé le 11 décembre 2026 · <b class="okc">film garanti 10 ans<\/b>, jusqu’au 11 décembre 2036/);
  assert.match(pv, /<iframe src="[^"]+\/phares\.pdf/);
  assert.match(pv, /name="doc" value="phares"[^]*?data-confirm="Envoyer le certificat à paul\.phares@example\.com \?"/);
  assert.match(await (await go(`${href}/phares/email`)).text(), /Votre certificat de garantie — phares/);
  const pdf = Buffer.from(await (await go(`${href}/phares.pdf`)).arrayBuffer());
  assert.equal(pdf.slice(0, 5).toString(), '%PDF-');
  mails.length = 0;
  r = await go(`${href}/envoyer`, { method: 'POST', form: { doc: 'phares' } });
  assert.match(where(r).searchParams.get('ok'), /Certificat envoyé à paul\.phares@example\.com/);
  const m = mails.find((x) => x.to[0] === 'paul.phares@example.com');
  assert.equal(m.attachments[0].filename, 'Certificat de garantie phares SOLAR CAR 37.pdf');
  assert.match(m.html, /garanti 10 ans \(jusqu’au 11 décembre 2036\)/);
  // from the client card, without an appointment: the film kept from the last one; listed with its tag
  let card = await (await go(`/atelier/clients/${cid}`)).text();
  assert.match(card, /name="doc" value="phares"[^>]*>[^]*?Garantie phares \+ PPF/);
  assert.match(card, /<span class="tag tag--ok">phares · garantie 10 ans<\/span>/);
  r = await go(`/atelier/clients/${cid}/certificat`, { method: 'POST', form: { doc: 'phares' } });
  assert.match(where(r).pathname, /^\/atelier\/rdv\/r\/papier-\d+\/phares$/);
  const paper = where(r).pathname.replace(/\/phares$/, '');
  fp = await (await go(`${paper}/phares`)).text();
  assert.match(fp, /name="ref" value="Film PPF Exemple 8 mil"/);
  r = await go(`${paper}/phares`, { method: 'POST', form: [...form, ['p_avant_d', '1']].filter(([k]) => k !== 'renov') });
  assert.equal(where(r).pathname, paper);
  const pg = await (await go(paper)).text();
  assert.match(pg, /Certificat de garantie — phares \+ PPF<\/b><small>pose du 11 déc\. 2026 · film garanti 10 ans/);
  assert.equal(JSON.parse(sql('SELECT cert_phares FROM papers WHERE id = ?', Number(paper.split('-').pop()))[0].cert_phares).renov, false);
  assert.equal(Buffer.from(await (await go(`${paper}/phares.pdf`)).arrayBuffer()).slice(0, 5).toString(), '%PDF-');
  card = await (await go(`/atelier/clients/${cid}`)).text();
  assert.match(card, /sans rendez-vous · pose du 11 déc\. 2026<\/span><\/a><span><span class="tag tag--ok">phares · garantie 10 ans<\/span>/);
});

test('« Rechercher » in the quotes and « Prendre RDV » from a quote (16 December 2026): found by a name without its accent, a phone, a car, its number; the booking form filled in with all the quote (lines, time, code, discount, deposit), the same total', async () => {
  const { db } = await import('../store.js');
  const today = utcToZoned(Date.now(), TZ).date;
  await db(env, 'promo/save', { code: 'RECH15', label: 'Test', percent: 15, services: ['tint'], starts: today, ends: addDays(today, 30) });
  const q = await ask({ firstName: 'Mélanie', lastName: 'Cherchée', email: 'melanie.cherchee@example.com', phone: '0698711951', make: 'Peugeot', model: '3008' });
  // the bar, each card's words for the search as it is typed
  let p = await (await go('/atelier/devis')).text();
  assert.match(p, /<form class="qsearch" method="get" action="\/atelier\/devis" role="search" data-qsearch>/);
  assert.match(p, new RegExp(`<div class="qitem" data-find="melanie cherchee [^"]*0698711951[^"]*"><div class="qswipe" data-swipe>[^]*?href="/atelier/devis/${q.id}"`));
  // « Entrée »: all the requests searched (accents, capitals, order of the words aside)
  for (const s of ['melanie', 'CHERCHEE Mélanie', 'cherchee 3008', '06 98 71 19 51', `n°${q.id}`]) {
    p = await (await go(`/atelier/devis?q=${encodeURIComponent(s)}`)).text();
    assert.match(p, new RegExp(`href="/atelier/devis/${q.id}"`), s);
    assert.match(p, /\d+ demandes? pour « /, s);
  }
  assert.match(p, new RegExp(`name="q" value="n°${q.id}"`));
  p = await (await go('/atelier/devis?q=melanie')).text();
  assert.match(p, /href="\/atelier\/devis\?statut=nouveau&amp;q=melanie"/);
  assert.match(p, /class="qsearch__x" href="\/atelier\/devis"/);
  p = await (await go('/atelier/devis?q=zzintrouvable')).text();
  assert.match(p, /Aucune demande pour « zzintrouvable »/);
  assert.doesNotMatch(p, /class="qitem"/);
  // in a status: searched there only
  assert.doesNotMatch(await (await go('/atelier/devis?statut=valide&q=melanie')).text(), new RegExp(`href="/atelier/devis/${q.id}"`));
  // its quote: two lines, 5 h, the code (tint only), 10 € off, a 100 € deposit
  await go(`/atelier/devis/${q.id}/rediger`, { method: 'POST', form: [['l_preset', ''], ['l_label', 'Vitres teintées — Complet'], ['l_detail', ''], ['l_qty', '1'], ['l_unit', '300'], ['l_preset', ''], ['l_label', 'Rénovation de phares'], ['l_detail', ''], ['l_qty', '1'], ['l_unit', '80'], ['marque', 'Peugeot'], ['modele', '3008'], ['plaque', 'ab-951-cd'], ['code_promo', 'RECH15'], ['remise_type', 'amount'], ['remise', '10'], ['acompte_type', 'amount'], ['acompte', '100'], ['duree', '300'], ['apres', 'seul'], ['message', 'Bonjour Mélanie,'], ['action', 'garder']] });
  const dv = JSON.parse(sql('SELECT devis FROM requests WHERE id = ?', q.id)[0].devis);
  assert.deepEqual([dv.code, dv.codeOff], ['RECH15', 45]);
  // the plate written on the quote: found too, with or without its dashes
  for (const s of ['AB-951-CD', 'ab951']) assert.match(await (await go(`/atelier/devis?q=${encodeURIComponent(s)}`)).text(), new RegExp(`href="/atelier/devis/${q.id}"`), s);
  assert.match(await (await go('/atelier/devis')).text(), /<div class="qitem" data-find="[^"]*ab-951-cd ab951cd /);
  // « Prendre RDV » at the top of the quote
  const cid = sql('SELECT client_id FROM requests WHERE id = ?', q.id)[0].client_id;
  p = await (await go(`/atelier/devis/${q.id}`)).text();
  assert.match(p, new RegExp(`<div class="btns qacts"><a class="btn small" href="/atelier/rdv/nouveau\\?client=${cid}&amp;devis=${q.id}">[^]*?Prendre RDV</a><span class="hint qacts__h">avec tout le devis prérempli</span>`));
  // the form: all the quote
  const form = await (await go(`/atelier/rdv/nouveau?client=${cid}&devis=${q.id}`)).text();
  assert.match(form, new RegExp(`Prérempli d’après le <a href="/atelier/devis/${q.id}">devis n°${q.id}</a> \\(D-\\d{6}-\\d{4}, 325\\s€\\)`));
  for (const re of [/name="prenom"[^>]*value="Mélanie"/, /name="tel"[^>]*value="0698711951"/, /name="plaque"[^>]*value="AB-951-CD"/i, /name="x_label" placeholder="Libellé" value="Vitres teintées — Complet"/, /name="x_label" placeholder="Libellé" value="Rénovation de phares"/, /<option value="300" selected>5 h<\/option>/, /name="code" value="RECH15"/, /name="remise" inputmode="decimal" value="10"/, /name="acompte" inputmode="decimal" value="100"/, /name="acompte_choix" value="montant" checked/, /<option value="amount" selected>€<\/option><\/select><\/div><\/div><\/div>/])
    assert.match(form, re);
  // the same total, the same deposit
  let day = addDays(today, 50);
  while ([0, 6].includes(new Date(`${day}T12:00:00Z`).getUTCDay())) day = addDays(day, 1);
  const pr = await (await go('/atelier/rdv/prix', { method: 'POST', form: [['prenom', 'Mélanie'], ['nom', 'Cherchée'], ['email', 'melanie.cherchee@example.com'], ['x_preset', ''], ['x_label', 'Vitres teintées — Complet'], ['x_prix', '300'], ['x_min', '300'], ['x_preset', ''], ['x_label', 'Rénovation de phares'], ['x_prix', '80'], ['x_min', '0'], ['code', 'RECH15'], ['remise_type', 'amount'], ['remise', '10'], ['acompte_choix', 'montant'], ['acompte_unite', 'amount'], ['acompte', '100'], ['mode', 'deposit'], ['date', day], ['heure', '08:00'], ['devis', String(q.id)]] })).json();
  assert.match(pr.html, /recap__tot[^]*?325\s€/);
  assert.match(pr.html, /Acompte en ligne[^<]*<\/span><b>100\s€/);
  // once the appointment is made: « Voir le RDV »
  sql("INSERT INTO links (id, client_id, date, time, minutes, items, total, due, mode, status, created) VALUES (99951, ?, ?, '08:00', 300, '[]', 325, 100, 'deposit', 'attente', 1)", cid, day);
  sql('UPDATE requests SET link = 99951 WHERE id = ?', q.id);
  p = await (await go(`/atelier/devis/${q.id}`)).text();
  assert.match(p, /<div class="btns qacts"><a class="btn ghost small" href="\/atelier\/rdv\/lien\/99951">[^]*?Voir le RDV du /);
});
