/**
 * SOLAR CAR 37 booking server (Cloudflare Worker): free slots read from Google Calendar, payment
 * of a 30 % deposit or of the total through Stripe Checkout, the appointment written into the
 * SOLAR CAR 37 calendar once paid. Setup: docs/RESERVATION.md.
 *
 *   GET  /api/slots?config=…&from=YYYY-MM-DD&days=N   free start times for a configuration
 *   POST /api/checkout                               holds the slot, opens a Stripe payment page
 *   POST /api/checkout/annule                        back on the site without having paid: its slot freed
 *   POST /api/stripe-webhook                         paid: appointment confirmed; expired: slot freed
 *   GET  /api/booking?session=cs_…                   what was booked (confirmation page)
 *   POST /api/stats                                  a page view or an action (booking/stats.js)
 *   GET  /stats?cle=…                                the site's statistics (booking/stats-page.js)
 *   GET  /stats/bilan?cle=…&mois=YYYY-MM             the monthly e-mail in the browser (POST: sends it)
 *   GET  /stats/f/<font>.woff2                       the fonts of the statistics page
 *   cron, the 1st of each month                      the monthly e-mail (booking/stats-report.js)
 *   cron, every day at 16:00 UTC                     reminders (tomorrow) and news (a week ago) to clients;
 *                                                    the pages changed sent to IndexNow (booking/indexnow.js)
 *   GET  /api/code?code=…                            is a code valid: promotion or referral (booking page)
 *   GET  /api/promo                                  the promotion band of the site, when one is on
 *   POST /api/demande                                a quote request from the site's form: e-mailed to the
 *                                                    workshop (photos attached) and to the client, in the client file
 *   GET  /api/devis?n=&t=, POST /api/devis/accepter  the client accepts a quote (www.solarcar37.fr/devis/)
 *   email handler                                    the replies of a quote discussion (QUOTE_REPLY, booking/store.js)
 *   POST /api/cadeau/checkout, GET /api/cadeau        a gift card bought (Stripe), then shown (merci, voir)
 *   POST /api/premium/checkout, GET /api/premium      SOLAR CAR Premium joined (Stripe), then the member's card
 *   POST /api/premium/lien, GET /api/premium/offres   « Retrouver ma carte », the members' offers on / off
 *   cron, every day at 7:00 UTC                      gift cards sent to their recipient, Premium reminders
 *                                                    (and the 1st of the month, the statistics e-mail)
 *   GET  /atelier…                                   the workshop's space (booking/atelier.js, docs/ATELIER.md)
 *   GET  /fiche-google?cle=…, /fiche-google/connexion, /fiche-google/retour, POST /fiche-google/envoyer
 *        and a cron every Tuesday                    one photo a week on the Google Business Profile
 *                                                    (booking/fiche-google.js, docs/FICHE-GOOGLE-AUTO.md)
 *
 * Environment (booking/wrangler.toml, secrets with `wrangler secret put`):
 *   ALLOWED_ORIGINS        sites allowed to call the API, comma separated
 *   CALENDAR_WRITE         calendar the appointments go into (SOLAR CAR 37)
 *   CALENDARS_BUSY         calendars whose events make a slot unavailable, comma separated
 *   GOOGLE_SERVICE_ACCOUNT (secret) JSON key of the service account the calendars are shared with
 *   STRIPE_SECRET_KEY      (secret)
 *   STRIPE_WEBHOOK_SECRET  (secret)
 *   RESEND_API_KEY         (secret) e-mails of a confirmed booking (booking/mail.js); none without it
 *   NOTIFY_TO, MAIL_FROM, MAIL_CLIENTS   who is told, from which address, and whether clients are
 *   QUOTE_REPLY            the quote discussions' address (Cloudflare Email Routing → email handler)
 *   STATS                  Durable Object (class Stats) holding the visit statistics
 *   STATS_KEY              (secret) the key of the statistics page
 *   STATS_PREVIEW_ORIGINS  sites whose visits are counted apart (the preview), comma separated
 *   STATS_PAGE             address of the statistics page (link of the monthly e-mail)
 *   FICHE                  Durable Object (class Fiche): the Google Business Profile robot's state
 *   ATELIER                Durable Object (class Atelier): clients, bookings, codes, promotions, band
 *   ATELIER_SECRET         (secret) signs the sessions of the workshop's space
 *   ATELIER_EMAILS         who may sign in to the workshop's space (the code is e-mailed there);
 *                          NOTIFY_TO when unset
 *   GOOGLE_OAUTH_CLIENT_ID, GOOGLE_OAUTH_CLIENT_SECRET (secrets) its Google sign-in (OAuth client)
 */
import { business as B } from '../content/site.js';
import { referralCode, bookingRules as R, quote, amountDue, depositName, formatDuration, howHeardText, howHeardParse, withDiscount, discountFor, withExtra, manualDiscount, discountLines, CANALS, takenText, tpeAmount } from '../content/booking.js';
import { freeStarts, jobSpan, zonedToUtc, utcToZoned, addDays } from './schedule.js';
import { CHEQUE, chequeDeadline, chequeTimes, chequeLater, dayWords, whenWords, premier } from './cheque.js';
import { busyIntervals, insertEvent, patchEvent, deleteEvent, getEvent, heldEvents, bookedEvents, listEvents, blocksOf, addSuites, dropSuites, patchSuites, suitesOf } from './google.js';
import { createSession, getSession, expireSession, verifyWebhook, refund } from './stripe.js';
import { send, sendTransferAsk, sendChequeAsk, sendDepositLater, sendBookingMoved, sendBookingCancelled, sendVehicleReady, sendReviewRequest, sendBookingMails, sendReminderMail, sendPaymentLink, sendBookingUpdate, sendDepositRequest, sendGiftBuyer, sendGiftRecipient, sendGiftDelivered, sendPremiumWelcome, sendPremiumLink, sendLevelUp, sendPremiumReminder, campaignMail, sendCampaignBatch, sendLettreConfirm } from './mail.js';
import { campaignRules as CR } from '../content/campaigns.js';
import { giftCard as G, premium as P, giftAmount, giftTime, giftTimeText } from '../content/offers.js';
import { record, hitFromPage, heardRows } from './stats.js';
import { statsPage } from './stats-page.js';
import { sendMonthly, monthRoute } from './stats-report.js';
import { ficheRoute, runFiche, FICHE_CRON } from './fiche-google.js';
import { db, referralFor, checkCode, redeemReferral, atelierFetch, atelierStub } from './store.js';
import { calendarSync } from './calendar-cache.js';
import { atelier, monthlyBackup, prepareDraft, sentQuotePdf, BRAND_ASSET } from './atelier.js';
import { gestionMorning } from './gestion-jobs.js';
import { gmailSync } from './gmail.js';
import { notify } from './push.js';
import { proSpace } from './pro-space.js';
import { indexNow } from './indexnow.js';

// the clients' app (www.solarcar37.fr/appli/): its accounts and sign-in (booking/appli.js)
import { appApi, appClientOf } from './appli.js';
import { pushJobs, pushReady } from './appli-push.js';

// the Durable Object class of the statistics database (booking/wrangler.toml)
export { Stats } from './stats.js';
// the Durable Object class of the Google Business Profile robot
export { Fiche } from './fiche-google.js';
// the Durable Object class of the workshop's database: clients, bookings, codes, band (booking/store.js)
export { Atelier } from './store.js';

const DAY = 86400000;
const list = (s) => (s || '').split(',').map((x) => x.trim()).filter(Boolean);
const euros = (n) => `${n.toFixed(2).replace('.', ',').replace(',00', '')} €`;
const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const hexId = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, '0')).join('');
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const longDate = (date, time) =>
  premier(new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`))) + ` à ${time.replace(/^0/, '').replace(':', ' h ')}`;

function cors(req, env) {
  const origin = req.headers.get('origin') || '';
  const ok = list(env.ALLOWED_ORIGINS).includes(origin);
  return ok ? { 'access-control-allow-origin': origin, vary: 'origin', 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'content-type, authorization', 'access-control-max-age': '600' } : { vary: 'origin' };
}
const json = (data, status, headers) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });

/** the price of a booking from its payment session's metadata, with its referral discount (and
 *  the lines added by the workshop for an appointment taken on the phone: `extra`) */
const priced = (m) => withDiscount(withExtra(quote(JSON.parse(m.config || '{}')), JSON.parse(m.extra || '[]')), Number(m.discount) || 0);

/** today in Paris */
const today = (now) => utcToZoned(now, R.timeZone).date;

/** a car dropped off (« Dépôt », « dépôt véhicule »…) is written in the calendar but takes no
 *  working time: never a busy slot (SOLAR CAR 37, 18 November 2026) */
export const DROP_OFF = /\bd[ée]p[ôo]ts?\b/i;

/**
 * Busy intervals [[startMs, endMs]] of the calendars of CALENDARS_BUSY. The workshop's own calendar
 * (CALENDAR_WRITE) is read event by event, so that a « Dépôt » and an event marked « Disponible »
 * block nothing; the others (SOLAR HOME, PERSO) through free/busy, which shows no title.
 */
export async function busyFor(env, fromMs, toMs, except = '') {
  const calendars = list(env.CALENDARS_BUSY);
  const own = env.CALENDAR_WRITE;
  const others = calendars.filter((c) => c !== own);
  const [events, rest] = await Promise.all([calendars.includes(own) ? listEvents(env, own, fromMs, toMs) : [], others.length ? busyIntervals(env, others, fromMs, toMs) : []]);
  const at = (t) => (t?.dateTime ? Date.parse(t.dateTime) : t?.date ? zonedToUtc(t.date, '00:00', R.timeZone) : NaN);
  const mine = events
    .filter((e) => e.status !== 'cancelled' && e.transparency !== 'transparent' && !DROP_OFF.test(e.summary || '') && (!except || e.id !== except))
    .map((e) => [at(e.start), at(e.end)])
    .filter(([a, b]) => a < b);
  return [...mine, ...rest];
}

/** free start times of one or more days, for a job of `minutes` */
async function slotsFor(env, from, days, minutes, now, rules = R) {
  const fromMs = zonedToUtc(from, '00:00', R.timeZone);
  // (a long job goes on over the next days: their agenda read too)
  const toMs = zonedToUtc(addDays(from, days + (rules.spill || minutes > 480 ? Math.ceil(minutes / 480) + 4 : 0)), '00:00', R.timeZone);
  await releaseStaleHolds(env, fromMs, toMs, now);
  const busy = await busyFor(env, fromMs, toMs);
  return freeStarts({ from, days, minutes, busy, now, rules });
}
/** a quote's job (its length set by the workshop): as online, in one day when it fits (2 h: 8 h,
 *  10 h, 13 h or 15 h; 6 h: 8 h → 15 h); a whole day or more starts only in the morning, at 8 h,
 *  and goes on over the next working days, block after block (10 h: 8 h → 17 h, then 8 h → 10 h) */
const DAY_MINUTES = R.periods.reduce((a, [x, y]) => a + (Number(y.slice(0, 2)) * 60 + Number(y.slice(3))) - (Number(x.slice(0, 2)) * 60 + Number(x.slice(3))), 0);
export const quoteRules = (minutes) => (minutes >= DAY_MINUTES ? { ...R, starts: [R.periods[0][0]], fill: 0 } : R);
/** each start's end (« 08:00 » → « 2026-12-07 15:00 »): shown as « 8 h 00 – 15 h 00 » */
const endsOf = (day, minutes, rules) =>
  Object.fromEntries(
    day.times.map((t) => {
      const sp = jobSpan(day.date, t, minutes, rules);
      const z = sp ? utcToZoned(sp.end, R.timeZone) : null;
      return [t, z ? `${z.date} ${z.time}` : ''];
    })
  );

/** the free slots of a quote of `minutes`, as the client books them from its e-mail (the site's
 *  rules: its notice, a whole day from 8 h), `days` days from `from`: [{ date, times, ends }] —
 *  what the quote editor proposes in the e-mail (27 November 2026) */
export async function quoteFreeSlots(env, from, days, minutes, now) {
  const m = Math.max(15, Number(minutes) || 60);
  const rules = quoteRules(m);
  return (await slotsFor(env, from, Math.max(1, Math.min(42, days)), m, now, rules)).map((d) => ({ ...d, ends: endsOf(d, m, rules) }));
}

/** slots held by a payment that never came (missed webhook): freed, or confirmed if paid */
async function releaseStaleHolds(env, fromMs, toMs, now) {
  const held = await heldEvents(env, env.CALENDAR_WRITE, fromMs, toMs).catch(() => []);
  for (const ev of held) {
    const p = ev.extendedProperties?.private || {};
    if (Number(p.holdUntil) > now) continue;
    const session = p.session ? await getSession(env, p.session).catch(() => null) : null;
    if (session?.payment_status === 'paid') await confirm(env, session);
    else {
      await deleteEvent(env, env.CALENDAR_WRITE, ev.id).catch(() => {});
      await dropSuites(env, env.CALENDAR_WRITE, ev.id);
    }
  }
}

/** a payment page that is over (expired, refused, left): its held slot leaves the calendar, with the
 *  next blocks of a long job, and the gift card's part set aside comes back on the card. A slot
 *  already confirmed is never touched */
async function freeHeld(env, s, status) {
  const id = s?.metadata?.event;
  const ev = id ? await getEvent(env, env.CALENDAR_WRITE, id).catch(() => null) : null;
  if (ev && ev.extendedProperties?.private?.solarcarHold === '1') {
    await deleteEvent(env, env.CALENDAR_WRITE, id).catch(() => {});
    await dropSuites(env, env.CALENDAR_WRITE, id);
  }
  if (s?.metadata?.gift && id && env.ATELIER) await db(env, 'gift/release', { ref: id }).catch(() => {});
  // a link sent by the workshop, or a quote booked by its client: no longer waiting
  if (s?.metadata?.origin === 'atelier' && env.ATELIER) await db(env, 'link/status', { session: s.id, status }).catch(() => {});
}

/**
 * The visitor is back on the site without having paid (Stripe's arrow, the browser's): the payment
 * page closed, the slot free at once. It stayed held for half an hour, and was refused to the very
 * person who had chosen it (31 December 2026). Only a slot the visitor took: the one behind a payment
 * link sent by the workshop waits for its client. { ok } once free, { paid } when it is paid after all.
 */
async function leaveCheckout(env, id) {
  if (!/^cs_[A-Za-z0-9_]{4,200}$/.test(String(id || ''))) return { ok: false };
  const s = await getSession(env, id).catch(() => null);
  const m = s?.metadata || {};
  if (!s || !m.event || (m.origin === 'atelier' && m.own !== '1')) return { ok: false };
  if (s.payment_status === 'paid') return { ok: false, paid: true };
  if (s.status === 'open') {
    // (refused by Stripe while a payment goes through: nothing is freed then)
    const closed = await expireSession(env, id).then(() => true, () => false);
    if (!closed) return { ok: false, paid: (await getSession(env, id).catch(() => null))?.payment_status === 'paid' };
  } else if (s.status !== 'expired') return { ok: false };
  await freeHeld(env, s, 'annule');
  return { ok: true };
}

/** POST /api/checkout/annule { session }, or { n, t } from a quote's page (its own payment found) */
async function checkoutLeft(req, env) {
  const h = cors(req, env);
  if (!h['access-control-allow-origin']) return json({ ok: false, error: 'Origine refusée' }, 403, h);
  const b = await req.json().catch(() => null);
  let id = b?.session;
  if (!id && b?.n && env.ATELIER) {
    const info = await db(env, 'quote/public', { n: Number(b.n) || 0, t: String(b.t || '') });
    const { link } = info.ok ? await db(env, 'quote/get', { id: info.n }) : {};
    if (link) id = (await db(env, 'link/get', { id: link.id })).link?.session;
  }
  return json(await leaveCheckout(env, id), 200, h);
}

/** customer details: trimmed, bounded, checked */
function customerOf(c = {}) {
  const s = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
  const out = {
    firstName: s(c.firstName, 60),
    lastName: s(c.lastName, 60),
    email: s(c.email, 120).toLowerCase(),
    phone: s(c.phone, 30),
    vehicle: s(c.vehicle, 80),
    plate: s(c.plate, 15).toUpperCase(),
    message: String(c.message ?? '').trim().slice(0, 800),
    // « Comment nous avez-vous connus ? »: only the answers of the list, and a short text
    source: howHeardText(c.source?.channels, c.source?.other).slice(0, 180),
  };
  if (!out.firstName || !out.lastName) return { error: 'Nom et prénom à indiquer' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(out.email)) return { error: 'Adresse e-mail à vérifier' };
  if (out.phone.replace(/\D/g, '').length < 9) return { error: 'Numéro de téléphone à vérifier' };
  if (!out.vehicle) return { error: 'Marque et modèle du véhicule à indiquer' };
  return out;
}

/** the customer for Stripe's metadata (500 characters at most): the message is shortened first,
 *  then the other fields, so that the JSON is always whole */
function customerJson(c) {
  const o = { firstName: c.firstName, lastName: c.lastName, ...(c.company ? { company: c.company } : {}), email: c.email, phone: c.phone, vehicle: c.vehicle, plate: c.plate, source: c.source, message: c.message.slice(0, 200) };
  let j = JSON.stringify(o);
  while (j.length > 500 && o.message) {
    o.message = o.message.slice(0, Math.max(0, o.message.length - (j.length - 500) - 1));
    j = JSON.stringify(o);
  }
  for (const k of ['source', 'vehicle', 'lastName']) {
    if (j.length <= 500) break;
    o[k] = String(o[k] || '').slice(0, Math.max(0, String(o[k] || '').length - (j.length - 500) - 1));
    j = JSON.stringify(o);
  }
  return j;
}

/** the text of the appointment in the calendar */
function eventText(q, c, { date, time, mode, paid, sessionId, code, codeKind, remise = 0, canal = '', gift = null, how = '' }) {
  const lines = [
    `Client : ${c.firstName} ${c.lastName}`,
    c.company ? `Société : ${c.company}` : null,
    `Téléphone : ${c.phone}`,
    `E-mail : ${c.email}`,
    `Véhicule : ${c.vehicle}${c.plate ? ` (${c.plate})` : ''}`,
    '',
    ...q.items.map((i) => `• ${i.label}${i.detail ? ` — ${i.detail}` : ''} : ${euros(i.price)}`),
    '',
    // « Code promo NOEL : −40 € », « Parrainage : −20 € (code MARIE-7K2QX) », « Remise : −30 € »
    q.discount ? discountLines(q.discount, { code, codeKind, remise }).map(([label, off]) => (label.startsWith('Parrainage (') ? `Parrainage : −${euros(off)} ${label.slice(11)}` : label === 'Carte Premium' ? `Carte Premium ${code} : −${euros(off)}` : `${label} : −${euros(off)}`)).join('\n') : null,
    `Total : ${euros(q.total)} — durée ${formatDuration(q.minutes)}`,
    gift?.amount ? `Carte cadeau ${gift.code} : ${euros(gift.amount)}` : null,
    // paid online (Stripe, less a gift card), paid by card at the workshop (its terminal), or all at the workshop
    mode === 'virement' || mode === 'cheque'
      ? `Acompte attendu par ${mode === 'cheque' ? 'chèque' : 'virement'} : ${euros(paid)} — reste à régler à l’atelier : ${euros(Math.max(0, q.total - paid))}`
      : mode === 'none'
      ? `À régler sur place : ${euros(q.total)}`
      : mode === 'tpe'
        ? `${how && how !== 'tpe' && PAID_HOW[how] ? `Acompte déjà reçu (${PAID_HOW[how]})` : 'Acompte réglé au TPE (CB à l’atelier)'} : ${euros(paid)} — reste à régler : ${euros(Math.max(0, q.total - paid))}`
        : paid != null
          ? `${!gift?.amount || paid - gift.amount > 0 ? `Payé en ligne : ${euros(paid - (gift?.amount || 0))} (${mode === 'full' ? 'totalité' : depositName(q, paid)}) — ` : ''}reste à régler : ${euros(Math.max(0, q.total - paid))}`
          : `Paiement en cours (${mode === 'full' ? 'totalité' : depositName(q, amountDue(q, mode))} : ${euros(Math.max(0, amountDue(q, mode) - (gift?.amount || 0)))})`,
    c.message ? `\nMessage : ${c.message}` : '',
    '',
    // (the same words for every appointment taken at the workshop, whatever the way)
    `${canal ? 'Rendez-vous pris' : 'Réservé en ligne'} le ${new Date().toLocaleDateString('fr-FR', { timeZone: R.timeZone })} pour le ${longDate(date, time)}.`,
    sessionId ? `Paiement Stripe : ${sessionId}` : '',
  ];
  return lines.filter((l) => l !== null).join('\n').replace(/\n{3,}/g, '\n\n');
}
/** a deposit received at the workshop before the appointment: how (« Acompte déjà reçu ») */
export const PAID_HOW = { tpe: 'CB au TPE', virement: 'virement', especes: 'espèces', cheque: 'chèque' };
const titleOf = (q, c) => `${q.items.map((i) => i.label.replace(' — ', ' ')).join(' + ')} — ${c.firstName} ${c.lastName}${c.company ? ` · ${c.company}` : ''}`;

/** a paid session: its held slot becomes the appointment (blue: client appointment) */
async function confirm(env, session) {
  const m = session.metadata || {};
  const q = priced(m);
  const c = JSON.parse(m.customer || '{}');
  if (q.error) throw new Error('confirm: ' + q.error);
  // the part paid with a gift card (set aside while the client paid the rest)
  const gift = m.gift ? { code: m.gift, amount: round2(m.giftAmount) } : null;
  const online = (session.amount_total || 0) / 100;
  const paid = round2(online + (gift?.amount || 0));
  const body = {
    summary: `RDV ${titleOf(q, c)}`,
    description: eventText(q, c, { date: m.date, time: m.time, mode: m.mode, paid, sessionId: session.id, code: m.code, codeKind: m.codeKind, remise: Number(m.remise) || 0, canal: m.canal, gift }),
    colorId: '9',
    extendedProperties: { private: { solarcarHold: '0', session: session.id, paid: String(paid), ...(m.manual === '1' ? { manualBlocks: '1' } : {}) } },
  };
  const span = jobSpan(m.date, m.time, q.minutes, m.origin === 'atelier' ? atelierRules : R) || { start: zonedToUtc(m.date, m.time, R.timeZone), end: zonedToUtc(m.date, m.time, R.timeZone) + q.minutes * 60000 };
  let ev = m.event ? await getEvent(env, env.CALENDAR_WRITE, m.event).catch(() => null) : null;
  // (the held slot written again by the workshop, « Remettre les blocs dans l'agenda »: its new
  // event is on the link, not on the payment page)
  if ((!ev || ev.status === 'cancelled') && m.origin === 'atelier' && env.ATELIER) {
    const alt = (await db(env, 'link/by-session', { session: session.id }).catch(() => ({}))).event;
    if (alt && alt !== m.event) ev = (await getEvent(env, env.CALENDAR_WRITE, alt).catch(() => null)) || ev;
  }
  let out;
  if (ev && ev.status !== 'cancelled') {
    if (ev.extendedProperties?.private?.solarcarHold === '0') return ev; // already confirmed (and e-mailed)
    out = await patchEvent(env, env.CALENDAR_WRITE, ev.id, body);
    // (the text too: the afternoon's block still said « Paiement en cours »)
    await patchSuites(env, env.CALENDAR_WRITE, ev.id, { summary: body.summary, colorId: body.colorId, description: body.description });
  } else {
    // the held slot is gone (should not happen): the appointment is written all the same, flagged
    const blocks = blocksOf(span);
    out = await insertEvent(env, env.CALENDAR_WRITE, {
      ...body,
      summary: `⚠ À vérifier — ${body.summary}`,
      start: { dateTime: new Date(blocks[0][0]).toISOString(), timeZone: R.timeZone },
      end: { dateTime: new Date(blocks[0][1]).toISOString(), timeZone: R.timeZone },
    });
    await addSuites(env, env.CALENDAR_WRITE, out, blocks, { summary: `⚠ À vérifier — ${body.summary}`, description: body.description, colorId: body.colorId }, R.timeZone).catch((err) => console.error('[calendar] suites', err.message));
  }
  // counted once, when the appointment is confirmed (Stripe test mode: with the preview's figures)
  // with the answers to « Comment nous avez-vous connus ? »
  const site = session.livemode ? 'site' : 'apercu';
  const heard = howHeardParse(c.source);
  // an appointment taken by the workshop on the phone is counted apart from the site's bookings
  const from = m.origin === 'atelier' ? '/atelier/rdv/' : '/reservation/';
  await record(env, [{ site, kind: 'rdv', page: from, detail: q.items.map((i) => i.label).join(' + ').slice(0, 120), value: online }, ...heardRows({ site, page: from }, heard.channels, heard.other)]).catch((err) => console.error('[stats]', err));
  let member = null;
  if (env.ATELIER) {
    // the code is counted now that the booking is paid (checked when the payment opened): a
    // referral code is used up, a promotion counts one more use (a Premium card: nothing to count)
    if (m.code) await useCode(env, m.code, m.codeKind, { by: `${c.firstName} ${c.lastName}`, ref: session.id, where: 'réservation en ligne' });
    // the gift card: its part set aside becomes spent (once, even if Stripe notifies twice)
    if (gift) {
      const r = await db(env, 'gift/use', { code: gift.code, amount: gift.amount, ref: m.event || session.id, held: true, by: `${c.firstName} ${c.lastName}`, where: 'réservation en ligne' }).catch((err) => ({ ok: false, error: err.message }));
      if (!r.ok) console.error('[cadeau]', gift.code, r.error);
    }
    // the client file and the list of bookings of the workshop's space
    member = (await db(env, 'booking/add', { clientId: Number(m.appClient) || 0, session: session.id, event: out?.id || m.event, date: m.date, time: m.time, minutes: q.minutes, items: q.items.map((i) => ({ label: i.label, detail: i.detail, price: i.price })), total: q.total, discount: q.discount || 0, code: m.code || '', codeKind: m.code ? m.codeKind || 'parrainage' : '', mode: m.mode, paid, customer: c, live: session.livemode !== false, gift: gift?.code, giftAmount: gift?.amount }).catch((err) => (console.error('[atelier] booking', err.message), {}))).member;
  }
  // « Nouveau RDV » to the workshop, the confirmation to the client (never fails the booking)
  await sendBookingMails(env, { q, c, date: m.date, time: m.time, start: span.start, end: span.end, mode: m.mode, paid, sessionId: session.id, code: m.code, codeKind: m.codeKind, remise: Number(m.remise) || 0, canal: m.canal, gift, member: member?.number }).catch((err) => console.error('[mail]', err));
  await notify(env, { title: m.origin === 'atelier' ? 'Acompte payé : RDV confirmé' : 'Nouveau RDV réservé et payé', body: `${c.firstName} ${c.lastName} — ${longDate(m.date, m.time)} · ${euros(paid)} payés`, url: '/atelier/rdv', tag: `rdv-${session.id}` });
  return out;
}

async function slots(req, env, url, now) {
  let config;
  try {
    config = JSON.parse(url.searchParams.get('config') || '{}');
  } catch {
    return json({ error: 'Configuration illisible' }, 400, cors(req, env));
  }
  const q = quote(config);
  if (q.error) return json({ error: q.error }, 400, cors(req, env));
  const first = today(now);
  let from = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get('from') || '') ? url.searchParams.get('from') : first;
  if (from < first) from = first;
  const days = Math.min(42, Math.max(1, Number(url.searchParams.get('days')) || 31));
  // a whole day of work or more (a Tesla Model 3 with its whole rear window): dropped off at 8:00
  const out = await slotsFor(env, from, days, q.minutes, now, quoteRules(q.minutes));
  return json({ from, days, minutes: q.minutes, total: q.total, deposit: q.deposit, slots: out }, 200, cors(req, env));
}

async function checkout(req, env, now) {
  const h = cors(req, env);
  if (!h['access-control-allow-origin']) return json({ error: 'Origine refusée' }, 403, h);
  const b = await req.json().catch(() => null);
  if (!b) return json({ error: 'Demande illisible' }, 400, h);
  // started again after a payment left halfway: the slot (and the part of the gift card) held by the
  // first payment page are the visitor's own. That one paid after all: never paid twice
  if (b.replaces) {
    const was = await leaveCheckout(env, b.replaces);
    if (was.paid) return json({ error: 'Votre premier paiement est passé : votre rendez-vous est confirmé.', paid: b.replaces }, 400, h);
  }
  let q = quote(b.config);
  if (q.error) return json({ error: q.error }, 400, h);
  const c = customerOf(b.customer);
  if (c.error) return json({ error: c.error }, 400, h);
  // a code (promotion or referral): checked now, counted once the payment is confirmed
  let code = '';
  let codeKind = '';
  // a voucher (« bon d'achat » of the J+7): never with a gift card (one gift a booking, 30 November 2026)
  let voucher = false;
  if (b.code) {
    if (!env.ATELIER) return json({ error: 'Les codes ne sont pas encore acceptés en ligne.', code: true }, 400, h);
    const r = await checkCode(env, b.code, now);
    if (!r.ok) return json({ error: r.error, code: true }, 400, h);
    if (r.kind === 'cadeau') return json({ error: 'C’est une carte cadeau : saisissez-la dans « Carte cadeau ».', code: true }, 400, h);
    // a Premium card, or a promotion kept for the members: the booking's e-mail must be the card's
    const refused = await membersOnly(env, r, c.email, now);
    if (refused) return json({ error: refused, code: true }, 400, h);
    const off = discountFor(q, r);
    if (!off) return json({ error: `Le code ${r.code} ne s’applique pas à ces prestations.`, code: true }, 400, h);
    code = r.code;
    codeKind = r.kind;
    voucher = r.label === 'Bon d’achat';
    q = withDiscount(q, off);
  }
  const mode = b.mode === 'full' ? 'full' : 'deposit';
  // a gift card: a means of payment, on what is due now first (content/offers.js; the booking
  // page applies the same rule)
  let gift = null;
  if (b.gift) {
    if (!env.ATELIER) return json({ error: 'Les cartes cadeaux ne sont pas encore acceptées en ligne.', gift: true }, 400, h);
    const r = await checkCode(env, b.gift, now);
    if (!r.ok || r.kind !== 'cadeau') return json({ error: r.ok ? 'Ce code n’est pas une carte cadeau.' : r.error, gift: true }, 400, h);
    if (voucher) return json({ error: 'Un bon d’achat et une carte cadeau ne se cumulent pas : gardez l’un des deux.', gift: true }, 400, h);
    gift = { code: r.code, amount: round2(Math.min(r.balance, q.total)) };
  }
  const { date, time } = b;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '') || !/^\d{2}:\d{2}$/.test(time || '')) return json({ error: 'Créneau à choisir' }, 400, h);
  if (!b.consent?.terms) return json({ error: 'Conditions de réservation à accepter' }, 400, h);
  const span = jobSpan(date, time, q.minutes, R);
  // within the 14 days of the right of withdrawal, the client asks for the work to be done before
  // it ends (Code de la consommation, L221-25)
  if (span && span.start - now < 14 * DAY && !b.consent?.early) return json({ error: 'Demande d’exécution avant la fin du délai de rétractation à cocher' }, 400, h);
  const back = (() => {
    try {
      const u = new URL(b.back);
      return list(env.ALLOWED_ORIGINS).includes(u.origin) ? u.origin + u.pathname.replace(/\/(reservation|appli)\/?$/, '') : null;
    } catch {
      return null;
    }
  })();
  if (!back) return json({ error: 'Adresse de retour refusée' }, 400, h);
  // booked in the clients' app (its key): the appointment goes on its account's file, and the
  // payment comes back to the app
  const app = b.app ? await appClientOf(env, b.app, now) : null;
  if (b.app && !app) return json({ error: 'Session de l’appli expirée : reconnectez-vous.', signedOut: true }, 401, h);
  // still free? (another visitor may have taken it meanwhile)
  const free = await slotsFor(env, date, 1, q.minutes, now, quoteRules(q.minutes));
  if (!span || !free[0]?.times.includes(time)) return json({ error: 'Ce créneau vient d’être pris : choisissez-en un autre.', taken: true }, 409, h);

  // the gift card covers what is due now: the appointment is confirmed at once, no payment page
  if (gift && giftDue(q, mode, gift) === 0) {
    const r = await giftBooking(env, { q, c, date, time, mode, span, code, codeKind, gift, back, now, app });
    return json(r, r.error ? 400 : 200, h);
  }
  const holdUntil = now + R.holdMinutes * 60000 + 120000;
  const hold = await insertEvent(env, env.CALENDAR_WRITE, {
    summary: `⏳ Paiement en cours — ${titleOf(q, c)}`,
    description: eventText(q, c, { date, time, mode, code, codeKind, gift }),
    colorId: '8',
    start: { dateTime: new Date(span.start).toISOString(), timeZone: R.timeZone },
    end: { dateTime: new Date(span.end).toISOString(), timeZone: R.timeZone },
    extendedProperties: { private: { solarcarHold: '1', holdUntil: String(holdUntil) } },
  });
  // the gift card's part set aside while the client pays the rest
  if (gift) {
    const r = await db(env, 'gift/hold', { code: gift.code, amount: gift.amount, ref: hold.id, expires: holdUntil, now });
    if (!r.ok) {
      await deleteEvent(env, env.CALENDAR_WRITE, hold.id).catch(() => {});
      return json({ error: r.error, gift: true }, 400, h);
    }
  }
  const due = gift ? giftDue(q, mode, gift) : amountDue(q, mode);
  const what = q.items.map((i) => i.label).join(' + ');
  const when = longDate(date, time);
  let session;
  try {
    session = await createSession(env, {
      mode: 'payment',
      locale: 'fr',
      customer_email: c.email,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: 'eur',
            unit_amount: Math.round(due * 100),
            product_data: {
              name: `${mode === 'full' ? 'Règlement' : 'Acompte 30 %'} — ${what}`,
              description: `RDV le ${when} à l’atelier SOLAR CAR 37, Vouvray. Total ${euros(q.total)}${q.discount ? ` (${codeKind === 'promo' || codeKind === 'apport' ? `code ${code}` : codeKind === 'premium' ? `carte Premium −${P.percent} %` : 'parrainage'} −${euros(q.discount)} déduit)` : ''}${gift ? `, carte cadeau ${euros(gift.amount)} déduite` : ''}${q.total - due - (gift?.amount || 0) > 0.001 ? `, reste ${euros(q.total - due - (gift?.amount || 0))} à régler à l’atelier` : ''}.`,
            },
          },
        },
      ],
      payment_intent_data: { description: `SOLAR CAR 37 — ${what} — ${when}`, receipt_email: c.email },
      expires_at: Math.floor(now / 1000) + R.holdMinutes * 60,
      success_url: app ? `${back}/appli/?paye={CHECKOUT_SESSION_ID}` : `${back}/reservation/confirmee/?session={CHECKOUT_SESSION_ID}`,
      cancel_url: app ? `${back}/appli/?annule=1` : `${back}/reservation/?annule=1`,
      metadata: {
        event: hold.id,
        ...(app ? { appClient: String(app.id) } : {}),
        date,
        time,
        mode,
        config: JSON.stringify(b.config).slice(0, 500),
        customer: customerJson(c),
        ...(code ? { code, codeKind, discount: String(q.discount) } : {}),
        ...(gift ? { gift: gift.code, giftAmount: String(gift.amount) } : {}),
      },
    });
  } catch (err) {
    await deleteEvent(env, env.CALENDAR_WRITE, hold.id).catch(() => {});
    if (gift) await db(env, 'gift/release', { ref: hold.id }).catch(() => {});
    throw err;
  }
  await patchEvent(env, env.CALENDAR_WRITE, hold.id, { extendedProperties: { private: { solarcarHold: '1', holdUntil: String(holdUntil), session: session.id } } });
  return json({ url: session.url, session: session.id }, 200, h);
}

async function webhook(req, env) {
  const payload = await req.text();
  const event = await verifyWebhook(payload, req.headers.get('stripe-signature'), env.STRIPE_WEBHOOK_SECRET);
  if (!event) return json({ error: 'signature' }, 400);
  const s = event.data?.object;
  const paidNow = (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') && s?.payment_status === 'paid';
  // a gift card or a Premium membership bought on the site
  if (s?.metadata?.kind === 'cadeau' || s?.metadata?.kind === 'premium') {
    if (paidNow && env.ATELIER) await (s.metadata.kind === 'cadeau' ? giftPaid(env, s) : premiumPaid(env, s));
  } else if (s?.metadata?.kind === 'supplement') {
    if ((event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') && s.payment_status === 'paid' && env.ATELIER) await supplementPaid(env, s);
  } else if ((event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') && s?.payment_status === 'paid') {
    await confirm(env, s);
  } else if (event.type === 'checkout.session.expired' || event.type === 'checkout.session.async_payment_failed') {
    await freeHeld(env, s, 'expire');
  }
  return json({ received: true }, 200);
}

// ---------------------------------------------------------------- appointments taken by the workshop
/** the workshop's own opening for an appointment taken on the phone: no 48 h notice */
// (the workshop's own bookings: a job goes on, block after block, over the next working days)
const atelierRules = { ...R, noticeHours: 0, spill: true };

/** free start times for a job of `minutes` (the space's « Nouveau RDV »), from `date` over `days`
 *  days (1 to 31), all the calendars of CALENDARS_BUSY read as on the site's booking page (without
 *  its 48 h notice): { days: [{ date, times }] (days with a free time only), times (of `date`) } or
 *  { error } */
export async function atelierSlots(env, date, minutes, now, days = 1) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return { error: 'Date à choisir' };
  const n = Math.max(1, Math.min(31, Math.round(Number(days) || 1)));
  const fromMs = zonedToUtc(date, '00:00', R.timeZone);
  const m = Math.max(15, Number(minutes) || 60);
  // (a long job goes on over the next days: their agenda read too)
  const toMs = zonedToUtc(addDays(date, n + Math.ceil(m / 480) + 4), '00:00', R.timeZone);
  await releaseStaleHolds(env, fromMs, toMs, now).catch(() => {});
  const busy = await busyFor(env, fromMs, toMs);
  // a whole day of work or more (a Tesla Model 3 with its whole rear window, a covering): from 8:00,
  // as on the site and the quotes (any other start: « Date et heure au choix »)
  const rules = m >= DAY_MINUTES ? { ...atelierRules, starts: [R.periods[0][0]], fill: 0 } : atelierRules;
  const out = freeStarts({ from: date, days: n, minutes: m, busy, now, rules }).map((d) => ({ ...d, ends: endsOf(d, m, rules) }));
  const one = out.find((x) => x.date === date);
  return { from: date, days: out, times: one?.times || [], ends: one?.ends || {} };
}

/**
 * An appointment taken by the workshop (on the phone, at the counter), from its space:
 *   b: { customer: { firstName, lastName, email, phone, vehicle, plate }, config (as online),
 *        extra: [{ label, price, minutes }], date, time, force, mode: 'deposit' | 'full' | 'none',
 *        code, note, hours (life of the payment link, 1 to 24) }
 * With a payment (deposit or full): the slot held in the calendar, a Stripe payment page valid
 * `hours` hours, e-mailed to the client; once paid, the same path as an online booking (the
 * appointment confirmed in the calendar, the e-mails, the client file). Without (or nothing left to
 * pay, a 100 % code): the appointment written in the calendar at once, the client e-mailed.
 * Returns { ok, id (the link), url, confirmed } or { error, taken }.
 */
export async function atelierBooking(env, b, now) {
  // (« Blocs au choix »: a block typed wrong, said first)
  if (b.blocksError) return { error: b.blocksError };
  const base = quote(b.config || {});
  let q = withExtra(base, b.extra);
  if (q.error) return { error: q.error === 'Prestation à choisir' ? 'Choisissez au moins une prestation.' : q.error };
  const s = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
  const c = { firstName: s(b.customer?.firstName, 60), lastName: s(b.customer?.lastName, 60), email: s(b.customer?.email, 120).toLowerCase(), phone: s(b.customer?.phone, 30), vehicle: s(b.customer?.vehicle, 80), plate: s(b.customer?.plate, 15).toUpperCase(), message: '', source: s(b.customer?.source, 180), company: s(b.customer?.company, 120) };
  // the workshop's word for the client (lines kept): at the head of the e-mail
  const note = String(b.note ?? '').replace(/\r\n?/g, '\n').trim().slice(0, 1500);
  // taken after a call, an e-mail or a visit to the counter: said each time (the e-mails follow it)
  if (!Object.hasOwn(CANALS, b.canal)) return { error: 'Cochez comment le rendez-vous a été pris : téléphone, e-mail, atelier ou réseau social.' };
  const canal = b.canal;
  if (!c.firstName && !c.lastName) return { error: 'Indiquez le nom du client.' };
  // a payment link (deposit or whole), a deposit already paid by card at the workshop, or nothing
  // « Enregistrer sans envoyer » (b.quiet): the appointment in the calendar, nothing to the client,
  // no payment link (the deposit handled at the workshop)
  // (« Acompte par virement », 14 December 2026: the slot kept, the RIB e-mailed, confirmed by hand;
  // « Acompte par chèque », 17 December 2026: the same, the payee and the address e-mailed)
  const asked = ['deposit', 'full', 'tpe', 'none', 'virement', 'cheque'].includes(b.mode) ? b.mode : 'deposit';
  const mode = b.quiet && (asked === 'deposit' || asked === 'full') ? 'none' : asked;
  if (c.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c.email)) return { error: 'Adresse e-mail à vérifier.' };
  if ((mode === 'deposit' || mode === 'full') && !c.email) return { error: 'Il faut l’e-mail du client pour lui envoyer le lien de paiement.' };
  if (mode === 'virement' && !b.quiet && !c.email) return { error: 'Il faut l’e-mail du client pour lui envoyer le RIB (ou « Enregistrer sans envoyer », et donnez-lui le RIB vous-même).' };
  if (mode === 'cheque' && !b.quiet && !c.email) return { error: 'Il faut l’e-mail du client pour lui envoyer l’ordre et l’adresse du chèque (ou « Enregistrer sans envoyer », et donnez-les-lui vous-même).' };
  const rib = mode === 'virement' ? (await db(env, 'setting/get', { key: 'rib' }).catch(() => ({}))).value : null;
  if (mode === 'virement' && !rib?.iban) return { error: 'Ajoutez d’abord votre RIB dans Plus → Connexions (« RIB pour les virements ») : il part dans l’e-mail du client.' };
  if (c.phone && c.phone.replace(/\D/g, '').length < 9) return { error: 'Numéro de téléphone à vérifier.' };
  // a code: checked as online, counted once the appointment is confirmed
  let code = '';
  let codeKind = '';
  let byCode = 0;
  // a member of SOLAR CAR Premium, no code typed: the card is applied by itself
  // (unless the workshop unticked it for this appointment: another discount instead, 28 November 2026)
  // (a code the workshop wrote on the quote, b.onQuote: what it takes off is settled; the
  // appointment carries it, so that a professional's or a partner's month counts it)
  const written = b.onQuote?.off > 0 ? b.onQuote : null;
  if (written) {
    byCode = Math.min(q.total, round2(written.off));
    code = referralCode(written.code);
    codeKind = written.kind || 'promo';
  }
  const autoPremium = !written && !b.code && !b.noPremium && c.email && env.ATELIER ? (await db(env, 'member/of', { email: c.email, now }).catch(() => ({}))).member : null;
  if (!written && (b.code || autoPremium?.active)) {
    const r = await checkCode(env, b.code || autoPremium.number, now);
    if (!r.ok) return { error: r.error };
    if (r.kind === 'cadeau') return { error: 'C’est une carte cadeau : elle se déduit sur la page du rendez-vous, une fois créé (« Régler avec une carte cadeau »).' };
    byCode = discountFor(q, r);
    if (!byCode) return { error: `Le code ${r.code} ne s’applique pas à ces prestations.` };
    code = r.code;
    codeKind = r.kind;
  }
  // the workshop's own discount (an exceptional case), in % or in €, on what the code leaves
  const remise = manualDiscount(q.total - byCode, b.remise?.type, b.remise?.value);
  if (byCode + remise) q = withDiscount(q, Math.round((byCode + remise) * 100) / 100);
  const { date, time } = b;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '') || !/^\d{2}:\d{2}$/.test(time || '')) return { error: 'Choisissez la date et l’heure.' };
  // in the opening hours, block after block (8-12, 13-17, the next working days for a long job);
  // a time out of them only when the workshop keeps it anyway (then exactly the time typed)
  // a big job spread by the workshop itself (« Blocs au choix », 28 November 2026): its blocks as
  // they were chosen, the gaps left free for other clients
  const manual = Array.isArray(b.blocks) && b.blocks.length ? b.blocks : null;
  const inHours = manual ? null : jobSpan(date, time, q.minutes, atelierRules);
  if (!manual && !inHours && !b.force) return { error: `${hourText(time)} est en dehors des horaires de l’atelier (8 h – 12 h, 13 h – 17 h) : choisissez une autre heure, ou cochez « Garder ce créneau même s’il chevauche l’agenda ».` };
  const span = manual ? { start: manual[0][0], end: manual.at(-1)[1], segments: manual } : inHours || { start: zonedToUtc(date, time, R.timeZone), end: zonedToUtc(date, time, R.timeZone) + q.minutes * 60000 };
  span.segments ||= [[span.start, span.end]];
  const blocks = blocksOf(span);
  if (span.end < now) return { error: 'Ce créneau est déjà passé.' };
  if (!b.force) {
    await releaseStaleHolds(env, span.start - DAY, span.end + DAY, now).catch(() => {});
    const busy = await busyFor(env, span.start, span.end);
    if (span.segments.some(([a, z]) => busy.some(([x, y]) => a < y && x < z))) return { error: 'Ce créneau chevauche un autre rendez-vous de l’agenda. Choisissez-en un autre, ou cochez « Garder ce créneau quand même ».', taken: true };
  }
  const configText = JSON.stringify(b.config || {}).slice(0, 500);
  // the lines beyond the online catalogue, for the payment's metadata (priced() reads them back)
  const extraText = JSON.stringify(q.items.slice(base.error ? 0 : base.items.length).map((i) => ({ kind: i.kind, label: i.label, price: i.price, minutes: i.minutes })));
  if (extraText.length > 500) return { error: 'Libellés des prestations trop longs : raccourcissez-les.' };
  // a quote's deposit, chosen on the quote (else 30 %)
  const asDeposit = mode === 'deposit' || mode === 'virement' || mode === 'cheque';
  if (asDeposit && Number(b.deposit) > 0) q = { ...q, deposit: Math.min(q.total, round2(b.deposit)) };
  else if (asDeposit && Number(b.depositPct) > 0) q = { ...q, deposit: round2((q.total * Math.min(100, Number(b.depositPct))) / 100) };
  const due0 = mode === 'none' ? 0 : mode === 'tpe' ? tpeAmount(b.tpe, q) : amountDue(q, mode === 'virement' || mode === 'cheque' ? 'deposit' : mode);
  // a gift card from the client's own page (its quote, b.selfService, 30 November 2026): a means of
  // payment, on what is due now first, as online (one card, with one promotion code)
  // (or from « Nouveau RDV », the card written on the quote: 30 November 2026)
  let gift = null;
  if (b.gift) {
    const g = await checkCode(env, b.gift, now);
    if (!g.ok || g.kind !== 'cadeau') return { error: g.ok ? `${referralCode(b.gift)} n’est pas une carte cadeau.` : g.error, gift: true };
    gift = { code: g.code, amount: round2(Math.min(g.balance, q.total)) };
  }
  if (gift && (mode === 'virement' || mode === 'cheque')) return { error: 'Avec une carte cadeau, choisissez « Acompte en ligne » ou « Sur place » ; ou créez le RDV sans la carte et déduisez-la depuis sa fiche (« Régler avec une carte cadeau »).', gift: true };
  // the quote attached to the client's e-mail (« Joindre le devis (Abby) », 14 December 2026): made
  // once the appointment is written (its link known), just before the e-mail leaves
  const attach = async (linkId) => {
    if (b.quiet || !b.attach || !c.email) return [];
    const r = await b.attach(linkId).catch((err) => ({ error: err?.message || 'erreur' }));
    return r?.files || [];
  };
  const online = mode === 'deposit' || mode === 'full';
  const due = gift && online ? giftDue(q, mode, gift) : due0;
  const items = q.items.map((i) => ({ label: i.label, detail: i.detail, price: i.price }));
  // the card pays all that is due now: the appointment confirmed at once, no payment page
  if (gift && online && due === 0) return atelierGiftBooking(env, { q, c, date, time, mode, span, blocks, manual, code, codeKind, remise, canal, gift, request: b.request, items }, now);

  // « Acompte par virement » (14 December 2026): the appointment written at once, its slot kept
  // (« ⏳ Virement attendu »), the RIB and the reference e-mailed; within `days` (5 at most, never
  // after the appointment), else the workshop told (transferAlerts); confirmed by « Virement reçu »
  if (mode === 'virement' && due >= 0.5) return atelierTransferBooking(env, { q, c, date, time, span, blocks, manual, code, codeKind, remise, canal, due, note, rib, days: b.transferDays, quiet: !!b.quiet, attach, request: b.request, items }, now);
  // « Acompte par chèque » (17 December 2026): the same, the cheque within 10 working days (never
  // after the last working day before the appointment), else the appointment cancelled by itself
  if (mode === 'cheque' && due >= 0.5) return atelierTransferBooking(env, { q, c, date, time, span, blocks, manual, code, codeKind, remise, canal, due, note, quiet: !!b.quiet, attach, request: b.request, items, kind: 'cheque' }, now);

  // no payment online (all at the workshop, or the deposit paid at its card terminal): the
  // appointment is written at once
  if (mode === 'none' || mode === 'tpe' || mode === 'virement' || mode === 'cheque' || due < 0.5) {
    const how = mode === 'tpe' && due > 0 ? 'tpe' : 'none';
    const paid = how === 'tpe' ? due : 0;
    const id = `atelier-${now.toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    const paidHow = Object.hasOwn(PAID_HOW, b.tpeHow) ? b.tpeHow : 'tpe';
    // a gift card (the quote's): spent now, on what is left to pay
    const giftNow = gift ? { code: gift.code, amount: round2(Math.min(gift.amount, Math.max(0, q.total - paid))) } : null;
    const body = { summary: `RDV ${titleOf(q, c)}`, description: eventText(q, c, { date, time, mode: how, paid: giftNow ? paid + giftNow.amount : paid, code, codeKind, remise, canal, how: paidHow, gift: giftNow }), colorId: '9' };
    const ev = await insertEvent(env, env.CALENDAR_WRITE, {
      ...body,
      start: { dateTime: new Date(blocks[0][0]).toISOString(), timeZone: R.timeZone },
      end: { dateTime: new Date(blocks[0][1]).toISOString(), timeZone: R.timeZone },
      extendedProperties: { private: { solarcarHold: '0', session: id, atelier: '1', ...(manual ? { manualBlocks: '1' } : {}) } },
    });
    let g = null;
    if (giftNow?.amount > 0) {
      const used = await db(env, 'gift/use', { code: giftNow.code, amount: giftNow.amount, ref: id, by: `${c.firstName} ${c.lastName}`.trim(), where: 'à l’atelier', now });
      if (!used.ok) {
        await deleteEvent(env, env.CALENDAR_WRITE, ev.id).catch(() => {});
        return { error: used.error, gift: true };
      }
      g = { code: giftNow.code, amount: used.used };
    }
    await addSuites(env, env.CALENDAR_WRITE, ev, blocks, body, R.timeZone).catch((err) => console.error('[calendar] suites', err.message));
    if (code) await useCode(env, code, codeKind, { by: `${c.firstName} ${c.lastName}`, ref: id, where: 'à l’atelier' });
    await db(env, 'booking/add', { now, session: id, event: ev.id, date, time, minutes: q.minutes, items, total: q.total, discount: q.discount || 0, code, codeKind, mode: how, paid: g ? round2(paid + g.amount) : paid, how: paidHow, customer: c, atelier: true, ...(g ? { gift: g.code, giftAmount: g.amount } : {}) });
    const link = await db(env, 'link/add', { now, session: id, event: ev.id, date, time, minutes: q.minutes, items, total: q.total, due: paid, mode: how, status: 'confirme', canal, customer: c, request: b.request });
    // b.quiet: several cars booked at once by a partner (booking/pro-space.js): one e-mail for all
    const files = await attach(link.id);
    if (!b.quiet) await sendBookingMails(env, { q, c, date, time, start: span.start, end: span.end, mode: how, paid: g ? round2(paid + g.amount) : paid, sessionId: id, code, codeKind, remise, note, canal, gift: g, clientMail: !!c.email, files }).catch((err) => console.error('[mail] atelier booking', err.message));
    return { ok: true, id: link.id, confirmed: true, session: id, total: q.total, minutes: q.minutes, end: span.end };
  }

  const what = q.items.map((i) => i.label).join(' + ');
  const when = longDate(date, time);
  const site = String(env.SITE_URL || B.siteUrl).replace(/\/$/, '');
  /** the Stripe page of the deposit (or the whole), its slot's event given */
  const pageFor = (eventId) => ({
    mode: 'payment',
    locale: 'fr',
    customer_email: c.email,
    line_items: [{ quantity: 1, price_data: { currency: 'eur', unit_amount: Math.round(due * 100), product_data: { name: `${mode === 'full' ? 'Règlement' : depositName(q, due0).replace(/^a/, 'A')} — ${what}`.slice(0, 250), description: `RDV le ${when} à l’atelier SOLAR CAR 37, Vouvray. Total ${euros(q.total)}${q.discount ? ` (remise de ${euros(q.discount)} déduite)` : ''}${gift ? `, carte cadeau ${gift.code} : ${euros(gift.amount)}` : ''}${mode === 'full' ? '' : `, reste ${euros(Math.max(0, q.total - due - (gift?.amount || 0)))} à régler à l’atelier`}.` } } }],
    payment_intent_data: { description: `SOLAR CAR 37 — ${what} — ${when}`.slice(0, 250), receipt_email: c.email },
    success_url: `${site}/reservation/confirmee/?session={CHECKOUT_SESSION_ID}`,
    // (left without paying: back to its quote's page when it has one)
    cancel_url: `${site}${b.leave || '/'}`,
    metadata: { event: eventId, date, time, mode, origin: 'atelier', ...(b.own ? { own: '1' } : {}), ...(manual ? { manual: '1' } : {}), config: configText, extra: extraText, customer: customerJson(c), canal, ...(q.discount ? { discount: String(q.discount) } : {}), ...(code ? { code, codeKind } : {}), ...(remise ? { remise: String(remise) } : {}), ...(gift ? { gift: gift.code, giftAmount: String(gift.amount) } : {}) },
  });

  // the deposit asked later (a date agreed with the client): the slot kept now, the link sent that
  // morning (plannedDeposits, every hour), 24 h to pay, else the slot freed and the workshop told
  if (b.payOn) {
    const today = utcToZoned(now, R.timeZone).date;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(b.payOn) || b.payOn <= today) return { error: 'Choisissez le jour d’envoi du lien d’acompte (demain au plus tôt).' };
    if (b.payOn >= date) return { error: 'Le lien d’acompte doit partir avant le jour du rendez-vous.' };
    if (!c.email) return { error: 'Il faut l’e-mail du client pour lui envoyer le lien d’acompte.' };
    const id = `plan-${now.toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    const on = premier(new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${b.payOn}T12:00:00Z`)));
    const body = { summary: `⏳ Acompte le ${on} — ${titleOf(q, c)}`, description: `${eventText(q, c, { date, time, mode, code, codeKind, remise, canal })}\n\nLien d’acompte envoyé le ${b.payOn.split('-').reverse().join('/')} au matin : sans règlement sous 24 h, le créneau est libéré.`, colorId: '5' };
    const ev = await insertEvent(env, env.CALENDAR_WRITE, {
      ...body,
      start: { dateTime: new Date(blocks[0][0]).toISOString(), timeZone: R.timeZone },
      end: { dateTime: new Date(blocks[0][1]).toISOString(), timeZone: R.timeZone },
      extendedProperties: { private: { solarcarHold: '2', session: id, atelier: '1', payOn: b.payOn, ...(manual ? { manualBlocks: '1' } : {}) } },
    });
    await addSuites(env, env.CALENDAR_WRITE, ev, blocks, body, R.timeZone).catch((err) => console.error('[calendar] suites', err.message));
    const plan = JSON.stringify({ page: pageFor(ev.id), q: { items: q.items, total: q.total, minutes: q.minutes, discount: q.discount || 0 }, c, start: span.start, end: span.end, code, codeKind, remise, canal, title: titleOf(q, c) });
    const link = await db(env, 'link/add', { now, session: id, event: ev.id, date, time, minutes: q.minutes, items, total: q.total, due, mode, status: 'planifie', sendOn: b.payOn, plan, canal, customer: c, request: b.request, gift: gift?.code, giftAmount: gift?.amount });
    const files = await attach(link.id);
    const mailed = b.quiet
      ? false
      : await sendDepositLater(env, { q, c, date, time, start: span.start, end: span.end, due, mode, payOn: b.payOn, note, code, codeKind, remise, gift, files })
          .then(() => true)
          .catch((err) => (console.error('[mail] deposit later', err.message), false));
    return { ok: true, id: link.id, planned: b.payOn, mailed };
  }

  // a payment link: the slot held while the client pays (Stripe: 30 minutes to 24 hours)
  const hours = Math.max(1, Math.min(24, Math.round(Number(b.hours) || 24)));
  const expires = now + hours * 3600000 - 60000;
  const holdBody = { summary: `⏳ Paiement en cours — ${titleOf(q, c)}`, description: eventText(q, c, { date, time, mode, code, codeKind, remise, canal, gift }), colorId: '8' };
  const hold = await insertEvent(env, env.CALENDAR_WRITE, {
    ...holdBody,
    start: { dateTime: new Date(blocks[0][0]).toISOString(), timeZone: R.timeZone },
    end: { dateTime: new Date(blocks[0][1]).toISOString(), timeZone: R.timeZone },
    extendedProperties: { private: { solarcarHold: '1', holdUntil: String(expires + 120000), atelier: '1', ...(manual ? { manualBlocks: '1' } : {}) } },
  });
  let session;
  try {
    session = await createSession(env, { ...pageFor(hold.id), expires_at: Math.floor(expires / 1000) });
  } catch (err) {
    await deleteEvent(env, env.CALENDAR_WRITE, hold.id).catch(() => {});
    console.error('[atelier] stripe', err.message);
    return { error: 'Stripe n’a pas pu créer le lien de paiement : réessayez dans un instant.' };
  }
  await patchEvent(env, env.CALENDAR_WRITE, hold.id, { extendedProperties: { private: { solarcarHold: '1', holdUntil: String(expires + 120000), session: session.id, atelier: '1', ...(manual ? { manualBlocks: '1' } : {}) } } });
  // the card's part set aside while the client pays the rest (spent once paid: confirm)
  if (gift) {
    const held = await db(env, 'gift/hold', { code: gift.code, amount: gift.amount, ref: hold.id, expires: expires + 120000, now });
    if (!held.ok) {
      await deleteEvent(env, env.CALENDAR_WRITE, hold.id).catch(() => {});
      return { error: held.error, gift: true };
    }
  }
  await addSuites(env, env.CALENDAR_WRITE, hold, blocks, { ...holdBody, hold: true }, R.timeZone).catch((err) => console.error('[calendar] suites', err.message));
  // b.request: the quote it answers (« Envoyer un lien de paiement » on the quote), else found by the client
  const link = await db(env, 'link/add', { now, session: session.id, event: hold.id, date, time, minutes: q.minutes, items, total: q.total, due, mode, url: session.url, expires, canal, customer: c, request: b.request, gift: gift?.code, giftAmount: gift?.amount });
  // (b.selfService: the client books from its quote and goes to the payment page at once)
  const files = b.selfService ? [] : await attach(link.id);
  const mailed = b.selfService
    ? false
    : await sendPaymentLink(env, { q, c, date, time, start: span.start, end: span.end, due, mode, url: session.url, expires, note, code, codeKind, remise, canal, gift, files })
        .then(() => true)
        .catch((err) => (console.error('[mail] payment link', err.message), false));
  return { ok: true, id: link.id, url: session.url, mailed };
}

/**
 * A quote booked by its client with a gift card that pays all that is due now (30 November 2026):
 * the appointment written and confirmed at once, the card spent, the quote « Validé », the e-mails
 * (as giftBooking does for the site's bookings). { ok, confirmed, session, url }.
 */
async function atelierGiftBooking(env, { q, c, date, time, mode, span, blocks, manual, code, codeKind, remise, canal, gift, request, items }, now) {
  const id = `cadeau-${hexId(12)}`;
  const by = `${c.firstName} ${c.lastName}`.trim();
  const body = { summary: `RDV ${titleOf(q, c)}`, description: eventText(q, c, { date, time, mode, paid: gift.amount, code, codeKind, remise, canal, gift }).replace(/\nPaiement Stripe : .*$/, ''), colorId: '9' };
  const ev = await insertEvent(env, env.CALENDAR_WRITE, {
    ...body,
    start: { dateTime: new Date(blocks[0][0]).toISOString(), timeZone: R.timeZone },
    end: { dateTime: new Date(blocks[0][1]).toISOString(), timeZone: R.timeZone },
    extendedProperties: { private: { solarcarHold: '0', session: id, atelier: '1', paid: String(gift.amount), ...(manual ? { manualBlocks: '1' } : {}) } },
  });
  const used = await db(env, 'gift/use', { code: gift.code, amount: gift.amount, ref: id, by, where: 'devis en ligne', now });
  if (!used.ok) {
    await deleteEvent(env, env.CALENDAR_WRITE, ev.id).catch(() => {});
    return { error: used.error, gift: true };
  }
  await addSuites(env, env.CALENDAR_WRITE, ev, blocks, body, R.timeZone).catch((err) => console.error('[calendar] suites', err.message));
  const g = { code: gift.code, amount: used.used };
  if (code) await useCode(env, code, codeKind, { by, ref: id, where: 'devis en ligne' });
  const added = await db(env, 'booking/add', { now, session: id, event: ev.id, date, time, minutes: q.minutes, items, total: q.total, discount: q.discount || 0, code, codeKind, mode, paid: g.amount, customer: c, atelier: true, gift: g.code, giftAmount: g.amount }).catch((err) => (console.error('[atelier] booking', err.message), {}));
  await db(env, 'link/add', { now, session: id, event: ev.id, date, time, minutes: q.minutes, items, total: q.total, due: 0, mode, status: 'confirme', canal, customer: c, request }).catch((err) => console.error('[atelier] link', err.message));
  await sendBookingMails(env, { q, c, date, time, start: span.start, end: span.end, mode, paid: g.amount, sessionId: id, code, codeKind, remise, canal, gift: g, member: added?.member?.number, clientMail: !!c.email }).catch((err) => console.error('[mail]', err));
  await notify(env, { title: 'Devis réservé (carte cadeau)', body: `${by} — ${longDate(date, time)} · carte cadeau ${euros(g.amount)}`, url: '/atelier/rdv', tag: `rdv-${id}` }, now);
  const site = String(env.SITE_URL || B.siteUrl).replace(/\/$/, '');
  return { ok: true, confirmed: true, session: id, url: `${site}/reservation/confirmee/?session=${id}` };
}

/** the reference of a transfer, for the client's bank and the workshop's statement: « SC37 1412
 *  DUPONT » (the day of the appointment, the client's name, no accents) */
export const transferRef = (date, c) =>
  `SC37 ${String(date).slice(8, 10)}${String(date).slice(5, 7)} ${String(c.lastName || c.firstName || 'CLIENT')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9 -]/g, '')
    .trim()
    .toUpperCase()
    .slice(0, 18)}`.trim();
/** the RIB's PDF kept in « Connexions », as an e-mail's attachment (none when not given) */
async function ribFile(env) {
  const v = (await db(env, 'setting/get', { key: 'rib-pdf' }).catch(() => ({}))).value;
  return v?.b64 ? [{ filename: String(v.name || 'RIB-SOLAR-CAR-37.pdf').replace(/[^\w.() -]/g, '_').slice(0, 80) || 'RIB.pdf', content: v.b64 }] : [];
}

/** the line under the calendar's text of a cheque awaited: by when, to whom, what happens */
const chequeLine = (t) => `Chèque attendu au plus tard le ${new Date(t.until).toLocaleDateString('fr-FR', { timeZone: R.timeZone })} (à l’ordre de ${CHEQUE.payee}, référence ${t.ref} au dos) : touchez « Chèque reçu » sur la fiche du RDV dès qu’il arrive. Sans chèque, le RDV s’annule tout seul le ${whenWords(t.cancelAt)}.`;

/**
 * An appointment whose deposit is paid by bank transfer (14 December 2026), or by cheque (kind
 * 'cheque', 17 December 2026): written now, its slot kept in the agenda (« ⏳ Virement attendu — … »
 * or « ⏳ Chèque attendu — … », yellow), the client's card made, the code counted; the client e-mailed
 * (the appointment, the deposit, the RIB, the reference, the RIB's PDF — or the cheque's payee, the
 * address, the reference to write on its back —, the quote when asked); the workshop told.
 * A transfer within `days` (1 to 5, never after the appointment): then an alert, nothing cancelled
 * by itself. A cheque within 10 working days (never after the last working day before the
 * appointment): the workshop told the day before, the appointment cancelled by itself the day
 * after (transferAlerts). { ok, id, session, transfer } or { error } (a cheque: too near).
 */
async function atelierTransferBooking(env, { q, c, date, time, span, blocks, manual, code, codeKind, remise, canal, due, note, rib, days, quiet, attach, request, items, kind = 'virement' }, now) {
  const cheque = kind === 'cheque';
  const by = cheque ? chequeDeadline(utcToZoned(now, R.timeZone).date, date) : null;
  if (cheque && !by) return { error: 'Ce rendez-vous est trop proche pour un acompte par chèque (il faut au moins un jour ouvré pour le recevoir) : choisissez « Acompte en ligne », ou « Acompte déjà reçu » (chèque) si le client le dépose à l’atelier.' };
  const id = `${kind}-${now.toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  const d = cheque ? CHEQUE.days : Math.max(1, Math.min(5, Math.round(Number(days) || 5)));
  const times = cheque ? chequeTimes(by, date, now) : null;
  const until = cheque ? times.until : Math.max(now + 3600000, Math.min(now + d * DAY, span.start));
  const ref = transferRef(date, c);
  const transfer = cheque ? { kind: 'cheque', amount: round2(due), until, alertAt: times.alertAt, cancelAt: times.cancelAt, ref, asked: now, days: d, ...(quiet ? { quiet: true } : {}) } : { amount: round2(due), until, ref, asked: now, days: d };
  const untilText = new Date(until).toLocaleDateString('fr-FR', { timeZone: R.timeZone });
  const wait = cheque ? chequeLine(transfer) : `Virement attendu avant le ${untilText} (référence ${ref}) : touchez « Virement reçu » sur la fiche du RDV dès qu’il arrive.`;
  const body = { summary: `⏳ ${cheque ? 'Chèque' : 'Virement'} attendu — ${titleOf(q, c)}`, description: `${eventText(q, c, { date, time, mode: kind, paid: due, code, codeKind, remise, canal })}\n\n${wait}`, colorId: '5' };
  const ev = await insertEvent(env, env.CALENDAR_WRITE, {
    ...body,
    start: { dateTime: new Date(blocks[0][0]).toISOString(), timeZone: R.timeZone },
    end: { dateTime: new Date(blocks[0][1]).toISOString(), timeZone: R.timeZone },
    extendedProperties: { private: { solarcarHold: '0', session: id, atelier: '1', transfer: '1', ...(cheque ? { cheque: '1' } : {}), ...(manual ? { manualBlocks: '1' } : {}) } },
  });
  await addSuites(env, env.CALENDAR_WRITE, ev, blocks, body, R.timeZone).catch((err) => console.error('[calendar] suites', err.message));
  if (code) await useCode(env, code, codeKind, { by: `${c.firstName} ${c.lastName}`, ref: id, where: 'à l’atelier' });
  await db(env, 'booking/add', { now, session: id, event: ev.id, date, time, minutes: q.minutes, items, total: q.total, discount: q.discount || 0, code, codeKind, mode: 'none', paid: 0, customer: c, atelier: true, transfer });
  const link = await db(env, 'link/add', { now, session: id, event: ev.id, date, time, minutes: q.minutes, items, total: q.total, due: 0, mode: 'none', status: 'confirme', canal, customer: c, request });
  if (quiet) return { ok: true, id: link.id, session: id, transfer, mailed: false };
  // the workshop: « Nouveau rendez-vous · acompte attendu par virement / par chèque »
  await sendBookingMails(env, { q, c, date, time, start: span.start, end: span.end, mode: kind, paid: 0, sessionId: id, code, codeKind, remise, canal, clientMail: false, transfer }).catch((err) => console.error('[mail] transfer workshop', err.message));
  if (cheque) {
    const files = await attach(link.id);
    const mailed = await sendChequeAsk(env, { q, c, date, time, start: span.start, end: span.end, due: transfer.amount, until, cancelAt: transfer.cancelAt, ref, note, code, codeKind, remise, files })
      .then(() => true)
      .catch((err) => (console.error('[mail] cheque ask', err.message), false));
    return { ok: true, id: link.id, session: id, transfer, mailed };
  }
  const ribPdf = await ribFile(env);
  const files = [...ribPdf, ...(await attach(link.id))];
  const mailed = await sendTransferAsk(env, { q, c, date, time, start: span.start, end: span.end, due: transfer.amount, until, ref, rib, note, code, codeKind, remise, files, ribAttached: ribPdf.length > 0 })
    .then(() => true)
    .catch((err) => (console.error('[mail] transfer ask', err.message), false));
  return { ok: true, id: link.id, session: id, transfer, mailed };
}

/**
 * « Virement reçu » (14 December 2026), « Chèque reçu » (17 December 2026): the deposit noted (by
 * transfer or by cheque, in the book of receipts), the
 * appointment confirmed in the agenda (its title, its colour, its text), the client's confirmation
 * (o.mail) — or only that e-mail made, to be seen (o.dry). o: { amount (EUR, else the one asked),
 * mail, dry }. Returns { ok, booking, mailed, mail } or { ok: false, error }.
 */
export async function atelierTransferReceived(env, session, o, now) {
  const { booking: bk } = await db(env, 'booking/get', { session });
  if (!bk) return { ok: false, error: 'Rendez-vous introuvable.' };
  let t = null;
  try {
    t = JSON.parse(bk.transfer || 'null');
  } catch {}
  if (!t) return { ok: false, error: 'Ce rendez-vous n’attend pas d’acompte par virement ou par chèque.' };
  const how = t.kind === 'cheque' ? 'cheque' : 'virement';
  const word = how === 'cheque' ? 'chèque' : 'virement';
  if (t.received) return { ok: false, error: `Le ${word} est déjà noté (le ${new Date(t.received).toLocaleDateString('fr-FR', { timeZone: R.timeZone })}).` };
  if (bk.cancelled) return { ok: false, error: 'Ce rendez-vous est annulé.' };
  const typed = String(o.amount ?? '').trim();
  const amount = round2(typed ? Number(typed.replace(/\s|€/g, '').replace(',', '.')) : t.amount);
  if (!(amount > 0)) return { ok: false, error: 'Indiquez le montant reçu.' };
  const c = { ...clientOf(bk), lastName: bk.last || '', company: bk.company || '' };
  const items = itemsOfBooking(bk);
  const q = { items, total: Number(bk.total) || 0, minutes: Number(bk.minutes) || 0, discount: Number(bk.discount) || 0 };
  const span = jobSpan(bk.date, bk.time, q.minutes || 60, atelierRules);
  const start = span?.start || zonedToUtc(bk.date, bk.time, R.timeZone);
  const end = span?.end || start + (q.minutes || 60) * 60000;
  const paid = round2((Number(bk.paid) || 0) + amount);
  const mailOf = (box) => sendBookingMails(box, { q, c, date: bk.date, time: bk.time, start, end, mode: 'tpe', how, received: amount, paid, sessionId: session, code: bk.code, codeKind: bk.code_kind, canal: 'atelier', clientMail: true, shop: false });
  if (o.dry) {
    const box = Object.assign(Object.create(env), { CAPTURE: [], MAIL_CLIENTS: '1', RESEND_API_KEY: env.RESEND_API_KEY || 're_apercu' });
    await mailOf(box);
    return { ok: true, mail: box.CAPTURE[0] || null };
  }
  const r = await db(env, 'booking/payment', { session, amount, ref: `${how}-${now}`, how });
  if (!r.ok) return r;
  const done = await db(env, 'booking/transfer', { session, transfer: { ...t, received: now, got: amount } });
  // the agenda: a confirmed appointment now (its title, its colour, the deposit said received)
  const ev = bk.event ? await getEvent(env, env.CALENDAR_WRITE, bk.event).catch(() => null) : null;
  if (ev && ev.status !== 'cancelled') {
    const summary = String(ev.summary || '').replace(/^(⚠ À vérifier — )?⏳ (Virement|Chèque) attendu — /, '$1RDV ');
    const day = new Date(now).toLocaleDateString('fr-FR', { timeZone: R.timeZone });
    const description = String(ev.description || '')
      .replace(/^Acompte attendu par (virement|chèque) : .*$/m, `Acompte reçu par ${word} le ${day} : ${euros(amount)} — reste à régler : ${euros(Math.max(0, q.total - paid))}`)
      .replace(/\n*(Virement attendu avant le|Chèque attendu au plus tard le) [^\n]*/, '');
    await patchEvent(env, env.CALENDAR_WRITE, ev.id, { summary, description, colorId: '9' }).catch((err) => console.error('[calendar] transfer', err.message));
    await patchSuites(env, env.CALENDAR_WRITE, ev.id, { summary, colorId: '9' }).catch(() => {});
    // (services changed or added since: their block written again under the text)
    if (editsOf(bk).length || items.some((i) => i.added)) await refreshEvent(env, done.booking || bk).catch(() => {});
  }
  const mailed = o.mail && bk.email ? await mailOf(env).then((sent) => sent.includes('client')).catch((err) => (console.error('[mail] transfer received', err.message), false)) : false;
  return { ok: true, booking: done.booking, mailed, amount, kind: how };
}

/**
 * « Repousser le délai » of a cheque (17 December 2026: the client called, it was posted late):
 * 3 working days more, never after the last working day before the appointment; the alert and
 * the cancellation follow, the calendar's line too. Returns { ok, transfer } or { ok: false, error }.
 */
export async function atelierChequeDelay(env, session, now) {
  const { booking: bk } = await db(env, 'booking/get', { session });
  let t = null;
  try {
    t = JSON.parse(bk?.transfer || 'null');
  } catch {}
  if (!bk || t?.kind !== 'cheque' || t.received || bk.cancelled) return { ok: false, error: 'Ce rendez-vous n’attend pas de chèque.' };
  const today = utcToZoned(now, R.timeZone).date;
  const by = chequeLater(utcToZoned(t.until, R.timeZone).date, today, bk.date);
  if (!by) return { ok: false, error: 'Le délai va déjà jusqu’à la veille du rendez-vous : il ne peut pas aller plus loin. Le client peut déposer son chèque à l’atelier.' };
  const { alerted, ...rest } = t;
  const next = { ...rest, ...chequeTimes(by, bk.date, now), delayed: (Number(t.delayed) || 0) + 1 };
  await db(env, 'booking/transfer', { session, transfer: next });
  const ev = bk.event ? await getEvent(env, env.CALENDAR_WRITE, bk.event).catch(() => null) : null;
  if (ev && ev.status !== 'cancelled') await patchEvent(env, env.CALENDAR_WRITE, ev.id, { description: String(ev.description || '').replace(/Chèque attendu au plus tard le [^\n]*/, chequeLine(next)) }).catch((err) => console.error('[calendar] cheque delay', err.message));
  return { ok: true, transfer: next };
}

/** every hour: the deposits by transfer not arrived in time, said once to the workshop (a
 *  notification, an e-mail); nothing cancelled. The cheques (17 December 2026): the workshop told
 *  the day before; not received the day after, the appointment cancelled by itself (one each
 *  hour: the minute's run does much already, 50 subrequests at most), the client and the workshop told. Returns how many. */
export async function transferAlerts(env, now) {
  const { transfers } = await db(env, 'transfers/pending').catch(() => ({ transfers: [] }));
  let said = 0;
  let lapsed = 0;
  for (const x of transfers || []) {
    if (x.transfer.kind === 'cheque') {
      if (x.transfer.cancelAt && x.transfer.cancelAt <= now) {
        if (lapsed < 1) lapsed += await chequeLapsed(env, x, now).catch((err) => (console.error('[cheque] annulation', x.session, err.message), 0));
      } else if (x.transfer.alertAt && x.transfer.alertAt <= now && !x.transfer.alerted) said += await chequeAlert(env, x, now).catch((err) => (console.error('[cheque] alerte', x.session, err.message), 0));
      continue;
    }
    if (!(x.transfer.until <= now) || x.transfer.alerted) continue;
    await db(env, 'booking/transfer', { session: x.session, transfer: { ...x.transfer, alerted: now } });
    const who = [x.first, x.last].filter(Boolean).join(' ') || 'Le client';
    const when = longDate(x.date, x.time);
    const url = `/atelier/rdv/r/${encodeURIComponent(x.session)}`;
    await notify(env, { title: 'Virement pas encore reçu', body: `${who} — ${euros(x.transfer.amount)} (réf. ${x.transfer.ref}) · RDV le ${when}. Relancez-le ou annulez le RDV.`, url, tag: `virement-${x.session}` }, now).catch(() => {});
    if (env.NOTIFY_TO && env.RESEND_API_KEY)
      await send(env, { to: env.NOTIFY_TO.split(',').map((x) => x.trim()), subject: `Virement pas reçu — ${who} — RDV le ${when}`, text: `L’acompte de ${who} (${euros(x.transfer.amount)}, référence ${x.transfer.ref}) n’est pas noté comme reçu, et le délai est passé.\n\nLe rendez-vous du ${when} est toujours réservé dans l’agenda : rien n’a été annulé.\n\n— Arrivé : « Virement reçu » sur la fiche du RDV.\n— Pas arrivé : appelez le client (${x.phone || 'pas de téléphone'}), ou annulez le RDV depuis sa fiche.\n\n${String(env.ATELIER_URL || 'https://atelier.solarcar37.fr').replace(/\/$/, '')}${url}` }).catch((err) => console.error('[mail] transfer alert', err.message));
    said += 1;
  }
  return said + lapsed;
}

const workshopUrl = (env, url) => `${String(env.ATELIER_URL || 'https://atelier.solarcar37.fr').replace(/\/$/, '')}${url}`;
/** the cheque soon due: the workshop told once (a notification, an e-mail) */
async function chequeAlert(env, x, now) {
  const t = x.transfer;
  await db(env, 'booking/transfer', { session: x.session, transfer: { ...t, alerted: now } });
  const who = [x.first, x.last].filter(Boolean).join(' ') || 'Le client';
  const when = longDate(x.date, x.time);
  const by = dayWords(t.until);
  const url = `/atelier/rdv/r/${encodeURIComponent(x.session)}`;
  await notify(env, { title: 'Chèque attendu', body: `${who} — ${euros(t.amount)} au plus tard le ${by} · RDV le ${when}. Sans « Chèque reçu », le RDV s’annule tout seul le ${whenWords(t.cancelAt)}.`, url, tag: `cheque-${x.session}` }, now).catch(() => {});
  if (env.NOTIFY_TO && env.RESEND_API_KEY)
    await send(env, { to: env.NOTIFY_TO.split(',').map((m) => m.trim()), subject: `Chèque attendu au plus tard le ${by} — ${who} — RDV le ${when}`, text: `Le chèque d’acompte de ${who} (${euros(t.amount)}, à l’ordre de ${CHEQUE.payee}, réf. ${t.ref}) doit arriver au plus tard le ${by}.\n\n— Arrivé : « Chèque reçu » sur la fiche du RDV (le RDV passe confirmé, le client est prévenu).\n— Pas arrivé : sans rien de votre part, le RDV du ${when} s’annule tout seul le ${whenWords(t.cancelAt)} ; le créneau est libéré et le client reçoit un e-mail d’annulation.\n— Le client l’a posté en retard ? « Repousser le délai » sur la fiche du RDV.\n\n${workshopUrl(env, url)}` }).catch((err) => console.error('[mail] cheque alert', err.message));
  return 1;
}
/** the cheque not received in time: the appointment cancelled (out of the agenda, the slot freed),
 *  the client told by e-mail (not for one « Enregistré sans envoyer »), the workshop too */
async function chequeLapsed(env, x, now) {
  const t = x.transfer;
  const who = [x.first, x.last].filter(Boolean).join(' ') || 'Le client';
  const when = longDate(x.date, x.time);
  const note = `Bonjour ${x.first || ''},\nnous n’avons pas reçu votre chèque d’acompte de ${euros(t.amount)}, attendu au plus tard le ${dayWords(t.until)} : comme indiqué lors de la réservation, votre rendez-vous du ${when} est annulé et le créneau est libéré.\nVotre chèque est déjà en route ? Appelez-nous au ${B.phone} : nous trouverons une solution.`;
  const r = await atelierCancelBooking(env, x.session, { mail: !t.quiet, note, why: 'chèque d’acompte non reçu à temps : RDV annulé automatiquement' }, now);
  if (!r.ok) {
    console.error('[cheque] annulation', x.session, r.error);
    return 0;
  }
  const url = `/atelier/rdv/r/${encodeURIComponent(x.session)}`;
  const told = r.mailed ? 'Le client a reçu un e-mail d’annulation.' : x.email && !t.quiet ? 'L’e-mail d’annulation au client n’est pas parti : prévenez-le.' : `Le client n’a pas été prévenu par e-mail : appelez-le (${x.phone || 'pas de téléphone'}).`;
  await notify(env, { title: 'RDV annulé : chèque non reçu', body: `${who} — RDV du ${when} annulé, le créneau est libéré. ${told}`, url, tag: `cheque-${x.session}` }, now).catch(() => {});
  if (env.NOTIFY_TO && env.RESEND_API_KEY)
    await send(env, { to: env.NOTIFY_TO.split(',').map((m) => m.trim()), subject: `RDV annulé (chèque non reçu) — ${who} — ${when}`, text: `Le chèque d’acompte de ${who} (${euros(t.amount)}, réf. ${t.ref}) n’était pas noté comme reçu au ${dayWords(t.until)} : le rendez-vous du ${when} est annulé automatiquement, retiré de l’agenda, et le créneau est libéré.\n\n${told}\n\n${workshopUrl(env, url)}` }).catch((err) => console.error('[mail] cheque lapsed', err.message));
  return 1;
}

/**
 * How an appointment taken by the workshop was taken, corrected (a call, an e-mail, a visit): its
 * page and list say it, and the line « Pris par … le … » of the calendar follows.
 */
export async function atelierLinkCanal(env, id, canal) {
  const r = await db(env, 'link/canal', { id, canal });
  if (!r.ok || !r.link) return { ok: false, error: r.error || 'Rendez-vous introuvable.' };
  const ev = r.link.event ? await getEvent(env, env.CALENDAR_WRITE, r.link.event).catch(() => null) : null;
  const text = ev?.description || '';
  const line = /^(?:Pris (?:par téléphone|par e-mail|à l’atelier)|Réservé en ligne) le /m;
  if (ev && ev.status !== 'cancelled' && line.test(text)) await patchEvent(env, env.CALENDAR_WRITE, ev.id, { description: text.replace(line, `${takenText(canal)} le `) }).catch((err) => console.error('[atelier] canal', err.message));
  return { ok: true };
}

/**
 * An appointment changed at the workshop: a service added (change.add: { label, detail, price,
 * minutes, lengthened }), a line changed (change.edit: { index, label, detail, price }, 11 December
 * 2026: the booking's own too) or taken off (change.remove: its index), the discount typed
 * (change.discount, euros), the time of the appointment chosen (change.minutes). The total follows
 * (what was paid stays), the calendar says it (a block under the description, the title when the
 * services booked changed, the appointment lengthened or shortened), the client gets the new recap
 * when change.mail. Returns { ok, booking, mailed, discount, shift } or { ok: false, error }.
 */
export async function atelierBookingChange(env, session, change, now) {
  const add = change.add ? { ...change.add, lengthened: !!(change.lengthen && change.add.minutes > 0) } : undefined;
  const r = await db(env, 'booking/lines', { session, add, edit: change.edit, remove: change.remove, discount: change.discount, minutes: change.minutes, now });
  if (!r.ok) return r;
  const bk = r.booking;
  const items = itemsOfBooking(bk);
  await refreshEvent(env, bk, Number(r.shift) || 0, { retitle: r.retitle });
  let mailed = false;
  if (change.mail && bk.email)
    mailed = await sendBookingUpdate(env, { c: { firstName: bk.first, email: bk.email, vehicle: bk.vehicle }, date: bk.date, time: bk.time, items, total: bk.total, paid: bk.paid, changed: bookingChanged(bk) })
      .then(() => true)
      .catch((err) => (console.error('[mail] booking update', err.message), false));
  return { ok: true, booking: bk, mailed, discount: r.discount, shift: Number(r.shift) || 0 };
}

const itemsOfBooking = (bk) => {
  try {
    return JSON.parse(bk.items || '[]');
  } catch {
    return [];
  }
};
/** the changes made at the workshop to the services booked: [{ at, kind, before, after }] */
const editsOf = (bk) => {
  try {
    return JSON.parse(bk.edits || '[]') || [];
  } catch {
    return [];
  }
};
/** what the e-mail of an update says: the services booked changed, services added, both */
export const bookingChanged = (bk) => ({ edited: editsOf(bk).some((e) => e.kind !== 'remise'), added: itemsOfBooking(bk).some((i) => i.added) });
/**
 * What « Prévenir le client » compares with what the client was last told: the services and their
 * prices, the total (a line's detail too once changed at the workshop: kept the same for the others,
 * so that the appointments already told stay told)
 */
export const updateKey = (b) => JSON.stringify([itemsOfBooking(b).map((i) => (i.edited ? [i.label, Number(i.price) || 0, String(i.detail || '')] : [i.label, Number(i.price) || 0])), Number(b.total) || 0]);
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const dayFr = (ms) => new Date(ms).toLocaleDateString('fr-FR', { timeZone: R.timeZone });
const lineText = (x) => `${x.label}${x.detail ? ` — ${x.detail}` : ''} (${euros(Number(x.price) || 0)})`;
/** « 11/12/2026 : Vitres teintées — Intégral (290 €) → Vitres teintées — Avant (150 €) » */
export const editText = (e) =>
  e.kind === 'retire' ? `${lineText(e.before)} retiré` : e.kind === 'remise' ? `remise ${euros(Number(e.before?.price) || 0)} → ${euros(Number(e.after?.price) || 0)}` : `${lineText(e.before)} → ${lineText(e.after)}`;

/**
 * The calendar's title of an appointment whose services booked changed: « RDV Vitres teintées
 * Avant — Marc Dupont », its prefix (RDV, ⏳ …, ⚠ À vérifier) and its client kept; null when the
 * title is not one the space wrote
 */
export function retitled(summary, bk) {
  const items = itemsOfBooking(bk);
  const shown = items.filter((i) => !i.added);
  const labels = (shown.length ? shown : items).map((i) => String(i.label).replace(' — ', ' ')).join(' + ');
  const who = ` — ${bk.first || ''} ${bk.last || ''}`.replace(/\s+$/, '');
  const s = String(summary || '');
  const at = s.lastIndexOf(who);
  const head = at > 0 ? s.slice(0, at).match(/^(⚠ À vérifier — )?(RDV |⏳ [^—]*— )/) : null;
  return head && labels ? `${head[0]}${labels}${s.slice(at)}` : null;
}

/** the appointment's calendar event after a change: a block under its description (« Prestations
 *  modifiées à l’atelier »: every line, the new total, paid, left and the changes made; else
 *  « Ajouts à l’atelier »), its title when the services booked changed (opts.retitle), its end moved
 *  by `shift` minutes */
export async function refreshEvent(env, bk, shift = 0, opts = {}) {
  const ev = bk.event ? await getEvent(env, env.CALENDAR_WRITE, bk.event).catch(() => null) : null;
  if (!ev || ev.status === 'cancelled') return;
  const items = itemsOfBooking(bk);
  const added = items.filter((i) => i.added);
  const edits = editsOf(bk);
  const base = String(ev.description || '').replace(/\n*— (Prestations modifiées à l’atelier|Ajouts à l’atelier|Règlements depuis la réservation) —[^]*$/, '');
  // payments since the booking (a deposit asked afterwards, cash at the workshop…), no service added
  const paidSince = (() => {
    try {
      return JSON.parse(bk.payments || '[]').length > 0;
    } catch {
      return false;
    }
  })();
  const money = `déjà réglé : ${euros(bk.paid)} — ${bk.paid > bk.total + 0.004 ? `trop-perçu à rendre : ${euros(bk.paid - bk.total)}` : `reste à régler : ${euros(Math.max(0, bk.total - bk.paid))}`}`;
  const block = edits.length
    ? `\n\n— Prestations modifiées à l’atelier —\n${items.map((i) => `• ${i.label}${i.detail ? ` — ${i.detail}` : ''} : ${euros(Number(i.price) || 0)}${i.added ? ` (ajouté le ${dayFr(i.added)})` : ''}`).join('\n')}${Number(bk.discount) > 0 ? `\nRemises : −${euros(bk.discount)}` : ''}\nNouveau total : ${euros(bk.total)} — durée ${formatDuration(Number(bk.minutes) || 0)}\n${cap(money)}\n${edits
        .slice(-6)
        .map((e) => `Modifié le ${dayFr(e.at)} : ${editText(e)}`)
        .join('\n')}`
    : added.length
      ? `\n\n— Ajouts à l’atelier —\n${added.map((i) => `• ${i.label}${i.detail ? ` — ${i.detail}` : ''} : ${euros(Number(i.price) || 0)}`).join('\n')}\nNouveau total : ${euros(bk.total)} — ${money}`
      : paidSince
        ? `\n\n— Règlements depuis la réservation —\n${cap(money)}`
        : '';
  const summary = opts.retitle ? retitled(ev.summary, bk) : null;
  const patch = { description: base + block, ...(summary && summary !== ev.summary ? { summary } : {}) };
  await patchEvent(env, env.CALENDAR_WRITE, ev.id, patch).catch((err) => console.error('[atelier] change event', err.message));
  const moved = shift && ev.start?.dateTime && ev.extendedProperties?.private?.manualBlocks !== '1';
  if (moved) {
    const span = jobSpan(bk.date, bk.time, Number(bk.minutes) || 60, atelierRules);
    if (span) await placeBlocks(env, { ...ev, ...patch }, span);
    else if (ev.end?.dateTime) await patchEvent(env, env.CALENDAR_WRITE, ev.id, { end: { dateTime: new Date(Date.parse(ev.end.dateTime) + shift * 60000).toISOString(), timeZone: R.timeZone } }).catch(() => {});
  }
  // (the suites written again above carry the new title; else they are given it)
  if (patch.summary && !(moved && jobSpan(bk.date, bk.time, Number(bk.minutes) || 60, atelierRules))) await patchSuites(env, env.CALENDAR_WRITE, ev.id, { summary: patch.summary }).catch(() => {});
}

/** an appointment's blocks written again (moved, lengthened): its first event on the first block,
 *  the suites taken away and written after it */
async function placeBlocks(env, ev, span) {
  const blocks = blocksOf(span);
  await patchEvent(env, env.CALENDAR_WRITE, ev.id, { start: { dateTime: new Date(blocks[0][0]).toISOString(), timeZone: R.timeZone }, end: { dateTime: new Date(blocks[0][1]).toISOString(), timeZone: R.timeZone } }).catch((err) => console.error('[calendar] move', err.message));
  await dropSuites(env, env.CALENDAR_WRITE, ev.id);
  await addSuites(env, env.CALENDAR_WRITE, ev, blocks, { summary: ev.summary, description: ev.description, colorId: ev.colorId, hold: ev.extendedProperties?.private?.solarcarHold === '1' }, R.timeZone).catch((err) => console.error('[calendar] suites', err.message));
}
const hourText = (t) => String(t || '').replace(/^0/, '').replace(':', ' h ');

/**
 * « Prévenir le client » of an appointment changed at the workshop: the new recap by e-mail, with,
 * when the workshop asks for it, a deposit for the services added (a Stripe page valid `hours`,
 * 1 to 24; paid: added to what is paid, booking/store.js « booking/payment »). opts: { deposit
 * (EUR, 0: none), hours, note, preview (the workshop's addresses: the e-mail to them only, no
 * payment page made) }. Returns { ok, sent, url } or { ok: false, error }.
 */
export async function atelierBookingNotify(env, session, opts, now) {
  const { booking: bk } = await db(env, 'booking/get', { session });
  if (!bk) return { ok: false, error: 'Rendez-vous introuvable.' };
  if (!opts.preview && !opts.dry && !bk.email) return { ok: false, error: 'Ce client n’a pas d’adresse e-mail : prévenez-le par téléphone.' };
  const items = itemsOfBooking(bk);
  const due = Math.max(0, Math.round((bk.total - bk.paid) * 100) / 100);
  const deposit = Math.round(Math.min(due, Math.max(0, Number(opts.deposit) || 0)) * 100) / 100;
  // opts.kind 'acompte' (1 December 2026): the deposit of the appointment itself (taken with
  // everything to pay at the workshop), not of services added: its own e-mail (sendDepositRequest)
  const asking = opts.kind === 'acompte';
  if (asking && !opts.deposit) return { ok: false, error: 'Indiquez le montant de l’acompte.' };
  if (asking && bk.cancelled) return { ok: false, error: 'Ce rendez-vous est annulé.' };
  const hours = Math.max(1, Math.min(24, Math.round(Number(opts.hours) || 24)));
  const expires = now + hours * 3600000 - 60000;
  let pay = null;
  // (a preview, or the e-mail only shown: no payment page made, a link that goes nowhere)
  if (deposit && (opts.preview || opts.dry)) pay = { url: String(env.SITE_URL || B.siteUrl), amount: deposit, expires };
  if (deposit && !opts.preview && !opts.dry) {
    const when = longDate(bk.date, bk.time);
    const s = await createSession(env, {
      mode: 'payment',
      locale: 'fr',
      customer_email: bk.email,
      line_items: [{ quantity: 1, price_data: { currency: 'eur', unit_amount: Math.round(deposit * 100), product_data: asking ? { name: `Acompte — ${items.map((i) => i.label).join(' + ')}`.slice(0, 250), description: `RDV du ${when} à l’atelier SOLAR CAR 37, Vouvray. Total ${euros(bk.total)}, reste ${euros(due - deposit)} à régler à la réception du véhicule.` } : { name: 'Acompte — prestations ajoutées', description: `RDV du ${when} à l’atelier SOLAR CAR 37, Vouvray. Total ${euros(bk.total)}, reste ${euros(due - deposit)} à régler à l’atelier.` } } }],
      payment_intent_data: { description: `SOLAR CAR 37 — ${asking ? 'acompte du rendez-vous' : 'acompte des prestations ajoutées'} — ${when}`.slice(0, 250), receipt_email: bk.email },
      expires_at: Math.floor(expires / 1000),
      success_url: `${String(env.WORKER_URL || '').replace(/\/$/, '')}/api/paiement/merci`,
      cancel_url: `${String(env.SITE_URL || B.siteUrl).replace(/\/$/, '')}/`,
      metadata: { kind: 'supplement', booking: bk.session, amount: String(deposit), ...(asking ? { what: 'acompte' } : {}) },
    }).catch((err) => (console.error('[atelier] supplement', err.message), null));
    if (!s) return { ok: false, error: 'Stripe n’a pas pu créer le lien de l’acompte : réessayez dans un instant.' };
    pay = { url: s.url, amount: deposit, expires };
  }
  const mail = { c: { firstName: bk.first, email: bk.email, vehicle: bk.vehicle }, date: bk.date, time: bk.time, items, total: bk.total, paid: bk.paid, note: String(opts.note || '').trim().slice(0, 1500), pay, preview: opts.preview, changed: bookingChanged(bk), files: Array.isArray(opts.files) ? opts.files : [] };
  const sent = await (asking ? sendDepositRequest(env, mail) : sendBookingUpdate(env, mail))
    .then(() => true)
    .catch((err) => (console.error('[mail] booking update', err.message), false));
  return sent ? { ok: true, sent, url: pay?.url || '' } : { ok: false, error: 'L’e-mail n’est pas parti : réessayez.' };
}

/**
 * Every minute: the e-mails the workshop planned for a day and a time (planned_mails, « Demander
 * l’acompte » of an appointment, 1 December 2026), sent once their time has come, as they would have
 * been at once (the Stripe page made then, valid the hours chosen from that moment). Not sent, the
 * workshop told: the appointment cancelled or passed, or a payment arrived meanwhile.
 * Returns { sent, failed, dropped }.
 */
export async function sendPlannedMails(env, now = Date.now()) {
  const out = { sent: 0, failed: 0, dropped: 0 };
  if (!env.ATELIER) return out;
  const { mails } = await db(env, 'mails/due', { now });
  for (const m of mails || []) {
    if (!(await db(env, 'mail/take', { id: m.id, now })).taken) continue;
    let opts = {};
    try {
      opts = JSON.parse(m.opts || '{}');
    } catch {}
    const { booking: bk } = await db(env, 'booking/get', { session: m.session });
    const who = bk ? [bk.first, bk.last].filter(Boolean).join(' ') || 'Le client' : 'Le client';
    const url = `/atelier/rdv/r/${encodeURIComponent(m.session)}`;
    const why = !bk ? 'rendez-vous introuvable' : bk.cancelled ? 'rendez-vous annulé' : bk.date < today(now) ? 'rendez-vous passé' : m.kind === 'acompte' && bk.paid > 0 ? 'un règlement est déjà arrivé' : '';
    if (why) {
      await db(env, 'mail/done', { id: m.id, status: 'annule', error: why, now });
      await notify(env, { title: 'E-mail programmé non envoyé', body: `${who} : ${why}, la demande d’acompte n’est pas partie.`, url, tag: `planifie-${m.id}` }, now).catch(() => {});
      out.dropped += 1;
      continue;
    }
    const r = await atelierBookingNotify(env, m.session, { ...opts, kind: m.kind, preview: null, dry: false }, now).catch((err) => ({ ok: false, error: err.message }));
    await db(env, 'mail/done', { id: m.id, status: r.ok ? 'envoye' : 'echec', error: r.ok ? '' : String(r.error || ''), now });
    // what the client was told (the card « Prévenir le client » waits for the next change)
    if (r.ok) await db(env, 'booking/notified', { session: m.session, key: updateKey(bk), now });
    await notify(env, { title: r.ok ? 'Acompte demandé' : 'Demande d’acompte : e-mail non parti', body: r.ok ? `${who} — ${euros(Number(opts.deposit) || 0)} à régler en ligne sous ${Number(opts.hours) || 24} h` : `${who} — ${r.error || 'erreur'} : renvoyez-la depuis la page du RDV.`, url, tag: `planifie-${m.id}` }, now).catch(() => {});
    if (r.ok) out.sent += 1;
    else out.failed += 1;
  }
  return out;
}

/** a deposit paid for services added: what is paid follows, the calendar says it, the workshop is told */
async function supplementPaid(env, s) {
  const m = s.metadata || {};
  // (the deposit of the appointment itself: « acompte: » before its reference, said so on its page)
  const r = await db(env, 'booking/payment', { session: m.booking, amount: (s.amount_total || 0) / 100, ref: m.what === 'acompte' ? `acompte:${s.id}` : s.id });
  if (!r.ok || r.again) return;
  const bk = r.booking;
  await refreshEvent(env, bk);
  await notify(env, { title: m.what === 'acompte' ? 'Acompte reçu' : 'Acompte reçu (prestations ajoutées)', body: `${[bk.first, bk.last].filter(Boolean).join(' ')} — ${euros((s.amount_total || 0) / 100)} · reste ${euros(Math.max(0, bk.total - bk.paid))} à l’atelier`, url: `/atelier/rdv/r/${encodeURIComponent(bk.session)}`, tag: `rdv-${bk.session}` });
}

// ---------------------------------------------------------------- the day of an appointment (21 November 2026)
const clientOf = (bk) => ({ firstName: bk.first || '', lastName: bk.last || '', email: bk.email || '', phone: bk.phone || '', vehicle: bk.vehicle || '' });
const isTint = (bk) => itemsOfBooking(bk).some((i) => /vitres teint|pare-brise/i.test(`${i.label} ${i.detail || ''}`));

/** an appointment moved: the calendar, the space, the client told (o.mail). o: { date, time,
 *  force (keep it even over the calendar), mail, note } */
export async function atelierMove(env, session, o, now) {
  const { booking: bk } = await db(env, 'booking/get', { session });
  if (!bk) return { ok: false, error: 'Rendez-vous introuvable.' };
  if (bk.cancelled) return { ok: false, error: 'Ce rendez-vous est annulé.' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(o.date || '') || !/^\d{2}:\d{2}$/.test(o.time || '')) return { ok: false, error: 'Choisissez la nouvelle date et l’heure.' };
  const minutes = Number(bk.minutes) || 120;
  const inHours = jobSpan(o.date, o.time, minutes, atelierRules);
  if (!inHours && !o.force) return { ok: false, error: `${hourText(o.time)} est en dehors des horaires de l’atelier (8 h – 12 h, 13 h – 17 h) : choisissez une autre heure, ou cochez « Garder ce créneau quand même ».` };
  const span = inHours || { start: zonedToUtc(o.date, o.time, R.timeZone), end: zonedToUtc(o.date, o.time, R.timeZone) + minutes * 60000 };
  span.segments ||= [[span.start, span.end]];
  if (span.start < now) return { ok: false, error: 'Ce créneau est déjà passé.' };
  if (!o.force) {
    const busy = await busyFor(env, span.start, span.end, bk.event);
    if (span.segments.some(([a, z]) => busy.some(([x, y]) => a < y && x < z))) return { ok: false, error: 'Ce créneau chevauche un autre rendez-vous de l’agenda : choisissez-en un autre, ou cochez « Garder ce créneau quand même ».', taken: true };
  }
  const ev = bk.event ? await getEvent(env, env.CALENDAR_WRITE, bk.event).catch(() => null) : null;
  if (ev && ev.status !== 'cancelled') await placeBlocks(env, ev, span);
  const r = await db(env, 'booking/move', { session, date: o.date, time: o.time });
  let mailed = false;
  if (o.mail && bk.email)
    mailed = await sendBookingMoved(env, { c: clientOf(bk), date: o.date, time: o.time, end: span.end, oldDate: bk.date, oldTime: bk.time, items: itemsOfBooking(bk), total: bk.total, paid: bk.paid, note: String(o.note || '').trim().slice(0, 1500) })
      .then(() => true)
      .catch((err) => (console.error('[mail] moved', err.message), false));
  return { ok: true, booking: r.booking, mailed, calendar: !!ev };
}

/** an appointment cancelled: out of the calendar, the deposit refunded online (o.deposit 'refund':
 *  the Stripe payments given back), at the workshop ('refundHand'), kept for the next one
 *  ('report') or kept ('keep'); the client told (o.mail) */
export async function atelierCancelBooking(env, session, o, now) {
  const { booking: bk } = await db(env, 'booking/get', { session });
  if (!bk) return { ok: false, error: 'Rendez-vous introuvable.' };
  if (bk.cancelled) return { ok: false, error: 'Ce rendez-vous est déjà annulé.' };
  const paid = Number(bk.paid) || 0;
  let deposit = paid > 0 ? (['refund', 'refundHand', 'report', 'keep'].includes(o.deposit) ? o.deposit : 'report') : '';
  let refunded = 0;
  if (deposit === 'refund') {
    // every payment made online for it: the first one (its session) and those of services added
    let pays = [];
    try {
      pays = JSON.parse(bk.payments || '[]');
    } catch {}
    const sessions = [...new Set([bk.session, ...pays.map((p) => p.ref)].filter((x) => /^cs_/.test(String(x))))];
    for (const id of sessions) {
      const s = await getSession(env, id).catch(() => null);
      if (!s?.payment_intent || s.payment_status !== 'paid') continue;
      const r = await refund(env, { payment_intent: typeof s.payment_intent === 'string' ? s.payment_intent : s.payment_intent.id }).catch((err) => (console.error('[stripe] refund', id, err.message), null));
      if (r) refunded += (r.amount || 0) / 100;
    }
    if (!refunded) return { ok: false, error: 'Aucun paiement en ligne à rembourser (acompte réglé à l’atelier ?) : choisissez « Remboursé à l’atelier » ou « Reporté ».' };
  }
  if (bk.event) await deleteEvent(env, env.CALENDAR_WRITE, bk.event).catch((err) => console.error('[atelier] cancel event', err.message));
  if (bk.event) await dropSuites(env, env.CALENDAR_WRITE, bk.event);
  const label = { refund: `acompte remboursé en ligne (${euros(refunded)})`, refundHand: 'acompte remboursé à l’atelier', report: 'acompte reporté sur le prochain RDV', keep: 'acompte conservé (non remboursable)' }[deposit] || 'rien de payé';
  const why = o.why ?? o.note;
  await db(env, 'booking/cancel', { session, note: `${label}${why ? ` — ${String(why).slice(0, 200)}` : ''}`, now });
  if (deposit === 'report' && bk.client_id) await db(env, 'client/note', { id: bk.client_id, text: `Acompte de ${euros(paid)} reporté (RDV du ${bk.date.split('-').reverse().join('/')} annulé) : à déduire du prochain RDV.`, now }).catch(() => {});
  let mailed = false;
  if (o.mail && bk.email)
    mailed = await sendBookingCancelled(env, { c: clientOf(bk), date: bk.date, time: bk.time, paid: deposit === 'refund' ? refunded : paid, deposit, note: String(o.note || '').trim().slice(0, 1500) })
      .then(() => true)
      .catch((err) => (console.error('[mail] cancelled', err.message), false));
  return { ok: true, mailed, refunded, deposit };
}

/** a stage of the day (arrive, encours, pret, rendu); « prêt »: the client told when o.mail */
export async function atelierStage(env, session, stage, o, now) {
  const r = await db(env, 'booking/stage', { session, stage, now });
  if (!r.ok) return r;
  const bk = r.booking;
  let mailed = false;
  if (stage === 'pret' && o.mail && bk.email)
    mailed = await sendVehicleReady(env, { c: clientOf(bk), vehicle: bk.vehicle, due: Math.max(0, round2(bk.total - bk.paid)), tint: isTint(bk) })
      .then(() => true)
      .catch((err) => (console.error('[mail] ready', err.message), false));
  // and on the client's app, if it has it with the notifications on
  const pushed = stage === 'pret' && o.mail ? await pushReady(env, bk, now).catch(() => 0) : 0;
  return { ok: true, booking: bk, mailed, pushed };
}

/** the rest paid at the workshop (card terminal, cash, transfer, cheque): what is paid follows */
export async function atelierPay(env, session, o, now) {
  const amount = round2(Number(String(o.amount ?? '').replace(/\s/g, '').replace(',', '.')));
  if (!(amount > 0)) return { ok: false, error: 'Indiquez le montant encaissé.' };
  const how = ['tpe', 'especes', 'virement', 'cheque'].includes(o.how) ? o.how : 'tpe';
  const r = await db(env, 'booking/payment', { session, amount, ref: `${how}-${now}`, how });
  if (!r.ok) return r;
  await refreshEvent(env, r.booking).catch(() => {});
  if (o.done) await db(env, 'booking/stage', { session, stage: 'rendu', now });
  return { ok: true, booking: r.booking };
}

/** the Google review asked, by hand, once the client said all went well */
export async function atelierReview(env, session, now) {
  const { booking: bk } = await db(env, 'booking/get', { session });
  if (!bk?.email) return { ok: false, error: 'Ce client n’a pas d’adresse e-mail.' };
  const sent = await sendReviewRequest(env, { c: clientOf(bk), vehicle: bk.vehicle })
    .then(() => true)
    .catch((err) => (console.error('[mail] review', err.message), false));
  if (!sent) return { ok: false, error: 'L’e-mail n’est pas parti : réessayez.' };
  await db(env, 'booking/review', { session, now });
  return { ok: true };
}

/**
 * The deposits asked later (« Acompte plus tard »), every hour: on the day agreed, from 8 h, the
 * Stripe page made (24 h) and e-mailed to the client, the slot held as for any payment link; 24 h
 * after, unpaid: the slot freed (its blocks too) and the workshop told. Returns { sent, freed }.
 */
/** every minute: Gmail read in the background (the quotes' e-mails); at :23 of each hour, the deposit
 *  links planned (one trigger for both: Cloudflare allows few) */
export const PLANNED_CRON = '* * * * *';
export async function plannedDeposits(env, now) {
  const at = utcToZoned(now, R.timeZone);
  const { due, overdue } = await db(env, 'links/planned', { today: at.date, now });
  let sent = 0;
  let freed = 0;
  for (const l of at.time >= '08:00' ? due : []) {
    let plan;
    try {
      plan = JSON.parse(l.plan);
    } catch {
      continue;
    }
    const expires = now + 24 * 3600000 - 60000;
    const s = await createSession(env, { ...plan.page, expires_at: Math.floor(expires / 1000) }).catch((err) => (console.error('[deposit] stripe', err.message), null));
    if (!s) continue;
    const ev = l.event ? await getEvent(env, env.CALENDAR_WRITE, l.event).catch(() => null) : null;
    if (ev && ev.status !== 'cancelled') {
      await patchEvent(env, env.CALENDAR_WRITE, ev.id, { summary: `⏳ Paiement en cours — ${plan.title || ''}`, colorId: '8', extendedProperties: { private: { solarcarHold: '1', holdUntil: String(expires + 120000), session: s.id, atelier: '1', ...(ev.extendedProperties?.private?.manualBlocks ? { manualBlocks: '1' } : {}) } } }).catch(() => {});
      await patchSuites(env, env.CALENDAR_WRITE, ev.id, { summary: `⏳ Paiement en cours — ${plan.title || ''}`, colorId: '8' });
    }
    await db(env, 'link/sent', { id: l.id, session: s.id, url: s.url, expires });
    const ok = await sendPaymentLink(env, { q: plan.q, c: plan.c, date: l.date, time: l.time, start: plan.start, end: plan.end, due: l.due, mode: l.mode, url: s.url, expires, note: '', code: plan.code, codeKind: plan.codeKind, remise: plan.remise, canal: plan.canal })
      .then(() => true)
      .catch((err) => (console.error('[mail] planned link', err.message), false));
    await notify(env, { title: ok ? 'Lien d’acompte envoyé' : 'Lien d’acompte : e-mail non parti', body: `${[l.first, l.last].filter(Boolean).join(' ')} — ${euros(l.due)} à régler sous 24 h`, url: `/atelier/rdv/lien/${l.id}`, tag: `lien-${l.id}` }, now).catch(() => {});
    sent += 1;
  }
  for (const l of overdue) {
    const s = /^cs_/.test(l.session) ? await getSession(env, l.session).catch(() => null) : null;
    if (s?.payment_status === 'paid') {
      await confirm(env, s).catch(() => {});
      await db(env, 'link/released', { id: l.id });
      continue;
    }
    if (s?.status === 'open') await expireSession(env, l.session).catch(() => {});
    if (l.event) {
      await deleteEvent(env, env.CALENDAR_WRITE, l.event).catch(() => {});
      await dropSuites(env, env.CALENDAR_WRITE, l.event);
    }
    await db(env, 'link/released', { id: l.id });
    const who = [l.first, l.last].filter(Boolean).join(' ') || 'Le client';
    const when = longDate(l.date, l.time);
    await notify(env, { title: 'RDV retiré : acompte non réglé', body: `${who} — ${when}. Le créneau est libéré.`, url: `/atelier/rdv/lien/${l.id}`, tag: `lien-${l.id}` }, now).catch(() => {});
    if (env.NOTIFY_TO && env.RESEND_API_KEY)
      await send(env, { to: env.NOTIFY_TO.split(',').map((x) => x.trim()), subject: `RDV retiré — ${who} — ${when}`, text: `${who} n’a pas réglé l’acompte (${euros(l.due)}) dans les 24 h : le rendez-vous du ${when} est retiré de l’agenda et le créneau est libéré.\n\nLe lien : ${String(env.WORKER_URL || '').replace(/\/$/, '')}/atelier/rdv/lien/${l.id}\n` }).catch((err) => console.error('[mail] freed', err.message));
    freed += 1;
  }
  return { sent, freed };
}

/** a link the workshop takes back: the payment page closed, the slot freed */
export async function atelierCancel(env, id) {
  const { link } = await db(env, 'link/get', { id });
  if (!link) return { error: 'Lien introuvable.' };
  if (link.status !== 'attente' && link.status !== 'planifie') return { error: 'Ce lien n’est plus en attente.' };
  if (link.session && /^cs_/.test(link.session)) {
    const sess = await getSession(env, link.session).catch(() => null);
    if (sess?.payment_status === 'paid') return { error: 'Le client vient de payer : le rendez-vous est confirmé.' };
    if (sess?.status === 'open') await expireSession(env, link.session).catch(() => {});
  }
  if (link.event) await deleteEvent(env, env.CALENDAR_WRITE, link.event).catch(() => {});
  if (link.event) await dropSuites(env, env.CALENDAR_WRITE, link.event);
  // the part of the client's gift card set aside comes back on the card at once (not only when
  // Stripe says the page expired): the appointment can be made again with it
  if (link.event) await db(env, 'gift/release', { ref: link.event }).catch(() => {});
  await db(env, 'link/status', { id, status: 'annule' });
  return { ok: true };
}

/**
 * The payment link's e-mail sent to the client again (1 December 2026: a card left out of the first
 * one, a name corrected): the same link, the slot still held; the sums of today (the client's gift
 * card included), the discount as Stripe holds it. dry: the e-mail made, not sent (« Voir l'e-mail »).
 */
export async function atelierLinkMail(env, id, { dry = false } = {}, now = Date.now()) {
  const { link: l } = await db(env, 'link/get', { id, now });
  if (!l) return { error: 'Lien introuvable.' };
  if (l.status !== 'attente' || !l.url) return { error: 'Ce lien n’attend plus de paiement : rien à renvoyer.' };
  if (!(l.expires > now)) return { error: 'Le lien a expiré : refaites un rendez-vous pour en envoyer un nouveau.' };
  if (!l.email) return { error: 'Pas d’adresse e-mail pour ce client : envoyez le lien par SMS ou WhatsApp.' };
  const s = /^cs_/.test(l.session) ? await getSession(env, l.session).catch(() => null) : null;
  if (s?.payment_status === 'paid') return { error: 'Le client vient de payer : le rendez-vous est confirmé.' };
  const m = s?.metadata || {};
  let items = [];
  try {
    items = JSON.parse(l.items || '[]');
  } catch {}
  // (the discount as written on the payment page; else what the services come to above the total)
  const gross = round2(items.reduce((a, i) => a + (Number(i.price) || 0), 0));
  const q = { items, total: l.total, minutes: l.minutes, discount: Number(m.discount) || Math.max(0, round2(gross - l.total)) };
  const c = { firstName: l.first || '', lastName: l.last || '', email: l.email, phone: l.phone || '', vehicle: l.vehicle || '' };
  const span = jobSpan(l.date, l.time, Number(l.minutes) || 60, atelierRules) || { start: zonedToUtc(l.date, l.time, R.timeZone), end: zonedToUtc(l.date, l.time, R.timeZone) + (Number(l.minutes) || 60) * 60000 };
  const gift = l.gift && Number(l.gift_amount) > 0 ? { code: l.gift, amount: Number(l.gift_amount) } : null;
  const mail = await sendPaymentLink(env, { q, c, date: l.date, time: l.time, start: span.start, end: span.end, due: l.due, mode: l.mode, url: l.url, expires: l.expires, code: m.code || '', codeKind: m.codeKind || '', remise: Number(m.remise) || 0, canal: l.canal, gift, dry });
  return { ok: true, mail, to: l.email };
}

/**
 * An appointment waiting for its payment whose blocks were taken out of the agenda (1 December 2026:
 * Clément's two blocks deleted by hand): written back, the first one under its own id when Google
 * still has it (the payment page, the gift card set aside and the expiry all point to it), else a
 * new one written on the link; the following blocks written again. { ok, blocks, again, overlaps }
 */
export async function atelierLinkRestore(env, id, now = Date.now()) {
  const { link: l } = await db(env, 'link/get', { id, now });
  if (!l) return { error: 'Lien introuvable.' };
  if (!['attente', 'planifie'].includes(l.status) || (l.status === 'attente' && !(l.expires > now))) return { error: 'Ce rendez-vous n’attend plus de paiement : rien à remettre.' };
  const cal = env.CALENDAR_WRITE;
  const s = /^cs_/.test(l.session) ? await getSession(env, l.session).catch(() => null) : null;
  if (s?.payment_status === 'paid') return { error: 'Le client a payé : le rendez-vous a été écrit dans l’agenda, regardez-le dans l’agenda.' };
  const m = s?.metadata || {};
  let items = [];
  try {
    items = JSON.parse(l.items || '[]');
  } catch {}
  const gross = round2(items.reduce((a, i) => a + (Number(i.price) || 0), 0));
  const q = { items, total: l.total, minutes: l.minutes, discount: Number(m.discount) || Math.max(0, round2(gross - l.total)) };
  const c = { firstName: l.first || '', lastName: l.last || '', company: l.company || '', email: l.email || '', phone: l.phone || '', vehicle: l.vehicle || '' };
  const gift = l.gift && Number(l.gift_amount) > 0 ? { code: l.gift, amount: Number(l.gift_amount) } : null;
  const span = jobSpan(l.date, l.time, Number(l.minutes) || 60, atelierRules) || { start: zonedToUtc(l.date, l.time, R.timeZone), end: zonedToUtc(l.date, l.time, R.timeZone) + (Number(l.minutes) || 60) * 60000 };
  const blocks = blocksOf(span);
  const text = eventText(q, c, { date: l.date, time: l.time, mode: l.mode, code: m.code || '', codeKind: m.codeKind || '', remise: Number(m.remise) || 0, canal: l.canal, gift });
  const planned = l.status === 'planifie';
  const on = planned && l.send_on ? premier(new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${l.send_on}T12:00:00Z`))) : '';
  const body = planned
    ? { summary: `⏳ Acompte le ${on} — ${titleOf(q, c)}`, description: text, colorId: '5' }
    : { summary: `⏳ Paiement en cours — ${titleOf(q, c)}`, description: text, colorId: '8' };
  const props = planned ? { solarcarHold: '2', session: l.session, atelier: '1', payOn: l.send_on || '' } : { solarcarHold: '1', holdUntil: String(Number(l.expires) + 120000), session: l.session, atelier: '1' };
  const first = { ...body, start: { dateTime: new Date(blocks[0][0]).toISOString(), timeZone: R.timeZone }, end: { dateTime: new Date(blocks[0][1]).toISOString(), timeZone: R.timeZone }, extendedProperties: { private: props } };
  // the first block: still there, taken back from Google's bin, or written anew
  let mainId = l.event;
  let again = false;
  let ev = null;
  if (l.event) {
    try {
      ev = await getEvent(env, cal, l.event);
    } catch (err) {
      if (!/ (404|410) /.test(err.message)) return { error: 'L’agenda Google ne répond pas : réessayez dans un instant.' };
    }
  }
  if (ev && ev.status !== 'cancelled') {
    // the first block is there: only the following ones are written again
  } else if (ev) await patchEvent(env, cal, l.event, { ...first, status: 'confirmed' });
  else {
    const n = await insertEvent(env, cal, first);
    mainId = n.id;
    again = true;
    await db(env, 'link/event', { id, event: mainId });
  }
  // the following blocks: written again (those left are taken off first, never twice)
  await dropSuites(env, cal, mainId);
  await addSuites(env, cal, { id: mainId }, blocks, { ...body, hold: true }, R.timeZone);
  // what else is in the agenda at that time (written in the meantime)
  const others = await listEvents(env, cal, span.start, span.end).catch(() => []);
  const overlaps = others.filter((e) => e.id !== mainId && e.extendedProperties?.private?.suiteOf !== mainId && e.status !== 'cancelled' && e.start?.dateTime).map((e) => e.summary || 'un événement');
  return { ok: true, blocks: blocks.length, again, overlaps };
}

/** an appointment waiting for its payment: how many of its blocks the agenda still has (null: not known) */
export async function linkInAgenda(env, l) {
  if (!l?.event || !['attente', 'planifie'].includes(l.status)) return null;
  let ev = null;
  try {
    ev = await getEvent(env, env.CALENDAR_WRITE, l.event);
  } catch (err) {
    if (!/ (404|410) /.test(err.message)) return null;
  }
  const span = jobSpan(l.date, l.time, Number(l.minutes) || 60, atelierRules);
  const want = span ? blocksOf(span).length : 1;
  const have = ev && ev.status !== 'cancelled' ? 1 + (await suitesOf(env, env.CALENDAR_WRITE, l.event)).length : 0;
  return { want, have };
}

async function booking(req, env, url) {
  const id = url.searchParams.get('session') || '';
  // an appointment paid with a gift card alone (no payment page): read from the workshop's database
  if (/^cadeau-[0-9a-f]{24}$/.test(id) && env.ATELIER) {
    const { booking: bk } = await db(env, 'booking/get', { session: id });
    if (!bk) return json({ error: 'Réservation inconnue' }, 404, cors(req, env));
    const items = (() => {
      try {
        return JSON.parse(bk.items || '[]');
      } catch {
        return [];
      }
    })();
    return json({ status: 'complete', paid: true, amount: 0, mode: bk.mode, date: bk.date, time: bk.time, minutes: bk.minutes, total: bk.total, discount: bk.discount, code: bk.code, codeKind: bk.code_kind, remise: 0, remaining: Math.max(0, round2(bk.total - bk.paid)), gift: bk.gift ? { code: bk.gift, amount: bk.gift_amount } : null, items: items.map((i) => ({ label: i.label, detail: i.detail, price: i.price })) }, 200, cors(req, env));
  }
  if (!/^cs_[A-Za-z0-9_]+$/.test(id)) return json({ error: 'Réservation inconnue' }, 400, cors(req, env));
  const s = await getSession(env, id).catch(() => null);
  if (!s) return json({ error: 'Réservation inconnue' }, 404, cors(req, env));
  const m = s.metadata || {};
  const q = priced(m);
  const paid = s.payment_status === 'paid' ? (s.amount_total || 0) / 100 : 0;
  const gift = m.gift && s.payment_status === 'paid' ? { code: m.gift, amount: round2(m.giftAmount) } : null;
  return json(
    {
      status: s.status,
      gift,
      paid: s.payment_status === 'paid',
      amount: paid,
      mode: m.mode,
      date: m.date,
      time: m.time,
      minutes: q.minutes,
      total: q.total,
      discount: q.discount || 0,
      code: m.code || '',
      codeKind: m.code ? m.codeKind || 'parrainage' : '',
      // the workshop's own discount (an appointment taken in its space)
      remise: Number(m.remise) || 0,
      remaining: Math.max(0, round2(q.total - paid - (gift?.amount || 0))),
      items: (q.items || []).map((i) => ({ label: i.label, detail: i.detail, price: i.price })),
    },
    200,
    cors(req, env)
  );
}

/** a page view or an action sent by a page of the site (navigator.sendBeacon, text/plain): kept
 *  only from the site's own pages; always a silent 204 */
async function collect(req, env, ctx, now) {
  const origin = req.headers.get('origin') || '';
  const robot = /bot|crawl|spider|slurp|headless|lighthouse/i.test(req.headers.get('user-agent') || '');
  if (env.STATS && !robot && list(env.ALLOWED_ORIGINS).includes(origin)) {
    const text = await req.text();
    const rows = [].concat((text.length <= 2048 && hitFromPage(text, list(env.STATS_PREVIEW_ORIGINS).includes(origin) ? 'apercu' : 'site')) || []);
    if (rows.length) {
      const done = record(env, rows, now).catch((err) => console.error('[stats]', err));
      if (ctx?.waitUntil) ctx.waitUntil(done);
      else await done;
    }
  }
  return new Response(null, { status: 204, headers: cors(req, env) });
}

/** the routes behind the statistics key (same check as the page) */
async function statsKeyed(req, env, url, run) {
  const a = url.searchParams.get('cle') || '';
  const b = env.STATS_KEY || '';
  let d = a.length === b.length && b ? 0 : 1;
  for (let i = 0; i < a.length && i < b.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  if (!env.STATS || d) return new Response('Clé incorrecte', { status: 403, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
  return run();
}

/** the site's fonts for the statistics page (loaded only here: Node cannot import a .woff2) */
async function font(name) {
  let fonts = {};
  try {
    ({ FONTS: fonts } = await import('./stats-fonts.js'));
  } catch {}
  const data = Object.hasOwn(fonts, name) ? fonts[name] : null;
  if (!data) return new Response('not found', { status: 404 });
  return new Response(data, { headers: { 'content-type': 'font/woff2', 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' } });
}

/**
 * Every day (cron of booking/wrangler.toml): the clients of tomorrow get a reminder, those of a
 * week ago are asked for news (with the Google review link). Only appointments booked online and
 * still in the calendar (a cancelled one is deleted from it), at their current time there (the
 * workshop may have moved them); each e-mail once, noted on the event. Nothing is sent until the
 * client e-mails are switched on (MAIL_CLIENTS "1", once the sending domain is verified).
 */
export async function dailyMails(env, now = Date.now()) {
  const out = { reminders: 0, followUps: 0 };
  // the client file: clients without any contact for 3 years are removed (CNIL guidance)
  if (env.ATELIER) out.purged = (await db(env, 'clients/purge', { now }).catch(() => ({ removed: 0 }))).removed;
  // the quotes left without news from the client: « Sans suite » (booking/store.js, age)
  if (env.ATELIER) out.closed = (await db(env, 'quotes/age', { now }).catch(() => ({ closed: 0 }))).closed;
  if (env.MAIL_CLIENTS !== '1' || !env.RESEND_API_KEY) return { ...out, off: true };
  const t = today(now);
  // (the news a week after are no longer sent on their own (27 November 2026): the workshop prepares,
  // adjusts and sends them from « Suivi J+7 », with a voucher and the Google review)
  const jobs = [{ day: addDays(t, 1), flag: 'reminded', send: sendReminderMail, count: 'reminders' }];
  for (const job of jobs) {
    const from = zonedToUtc(job.day, '00:00', R.timeZone);
    const to = zonedToUtc(addDays(job.day, 1), '00:00', R.timeZone);
    for (const ev of await bookedEvents(env, env.CALENDAR_WRITE, from, to)) {
      const p = ev.extendedProperties?.private || {};
      const start = Date.parse(ev.start?.dateTime || '');
      if (ev.status === 'cancelled' || p[job.flag] || !p.session || !(start >= from && start < to)) continue;
      try {
        // the appointment as the space knows it: services added, payments made since
        const kept = env.ATELIER ? (await db(env, 'booking/get', { session: p.session }).catch(() => ({}))).booking : null;
        let q = null;
        let c = null;
        let paidNow = 0;
        if (/^cs_/.test(p.session)) {
          const session = await getSession(env, p.session);
          if (session.payment_status !== 'paid') continue;
          const m = session.metadata || {};
          q = priced(m);
          c = JSON.parse(m.customer || '{}');
          paidNow = (session.amount_total || 0) / 100;
        } else if (!kept) continue;
        // (a cheque still awaited: confirmed or cancelled soon, no reminder meanwhile)
        if (kept && /"kind":"cheque"/.test(kept.transfer || '') && !/"received":/.test(kept.transfer || '')) continue;
        if (kept) {
          q = { items: itemsOfBooking(kept).map((i) => ({ ...i, detail: i.detail || '' })), total: kept.total, minutes: kept.minutes };
          c = c?.email ? c : { firstName: kept.first, lastName: kept.last, email: kept.email, phone: kept.phone, vehicle: kept.vehicle };
          paidNow = kept.paid;
        }
        if (!q || q.error || !c?.email) continue;
        const at = utcToZoned(start, R.timeZone);
        // a week after: the client's own referral code (a gift card to give), the same one if the
        // e-mail is sent again
        const referral = job.flag === 'followedUp' && env.ATELIER ? await referralFor(env, { owner: c.firstName, email: c.email, origin: p.session }, now).catch((err) => (console.error('[parrainage]', err.message), null)) : null;
        await job.send(env, { q, c, date: at.date, time: at.time, end: Date.parse(ev.end.dateTime), paid: paidNow, referral });
        await patchEvent(env, env.CALENDAR_WRITE, ev.id, { extendedProperties: { private: { ...p, [job.flag]: String(now) } } });
        out[job.count]++;
      } catch (err) {
        console.error(`[mail] ${job.flag}`, ev.id, err.message);
      }
    }
  }
  return out;
}

/** GET /api/code?code=…: is this code valid, a promotion or a referral code (the booking page
 *  shows the discount); never the referrer's e-mail */
async function codeCheck(req, env, url, now) {
  const h = cors(req, env);
  if (!h['access-control-allow-origin']) return json({ error: 'Origine refusée' }, 403, h);
  if (!env.ATELIER) return json({ ok: false, error: 'Les codes ne sont pas encore acceptés en ligne.' }, 200, h);
  const r = await checkCode(env, url.searchParams.get('code') || '', now);
  if (!r.ok) return json({ ok: false, error: r.error }, 200, h);
  return json({ ok: true, kind: r.kind, code: r.code, label: r.label, owner: r.owner, partner: r.partner, amount: r.amount, percent: r.percent, services: r.services, expires: r.expires, balance: r.balance, members: !!r.members }, 200, h);
}

/** GET /api/promo: the promotion band of the site (cached a few minutes by the browser);
 *  ?apercu=<id>: that band whatever its dates (preview from the workshop's space) */
async function promoBand(req, env, url, now) {
  const h = cors(req, env);
  const id = (url.searchParams.get('apercu') || '').slice(0, 60);
  const r = env.ATELIER ? await db(env, 'banner/public', { now, id }).catch(() => ({ banner: null })) : { banner: null };
  return json(r, 200, { ...h, 'cache-control': id ? 'no-store' : 'public, max-age=300' });
}

/** POST /api/demande: a quote request sent from the site's form. Read, checked and e-mailed by the
 *  workshop's database (booking/store.js, quote/submit; its photos are too heavy for this worker's
 *  share of computing time). From the site's script: JSON in, { ok, … } out. The form posted
 *  without JavaScript: the thank-you page, or a short page saying it did not go through. */
async function quoteRequest(req, env, now, ctx) {
  const h = cors(req, env);
  const type = req.headers.get('content-type') || '';
  const native = /multipart\/form-data|application\/x-www-form-urlencoded/i.test(type);
  const site = (env.SITE_URL || B.siteUrl).replace(/\/$/, '');
  const failed = (status, why = '') =>
    new Response(
      `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Demande non envoyée</title><body style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:40px auto;padding:0 16px;line-height:1.5"><h1>Votre demande n’est pas partie</h1><p>${why ? why.replace(/[<>&"]/g, '') : 'L’envoi n’a pas abouti.'} Revenez en arrière pour la ${why ? 'compléter' : 'renvoyer dans un instant'}, ou appelez-nous au <a href="tel:${B.phone.replace(/[^\d+]/g, '')}">${B.phone}</a>.</p><p><a href="${site}/contact/">Retour au formulaire</a></p></body></html>`,
      { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } }
    );
  // from another site, or no database: nothing done
  if (!h['access-control-allow-origin'] || !env.ATELIER) return native ? failed(403) : new Response(null, { status: 204, headers: h });
  if (Number(req.headers.get('content-length')) > 15 * 1024 * 1024) return native ? failed(413) : json({ ok: false, error: 'Pièces jointes trop lourdes : 10 Mo maximum au total.' }, 413, h);
  const res = await atelierFetch(env, 'quote/submit', { method: 'POST', headers: { 'content-type': type, 'x-now': String(now) }, body: await req.arrayBuffer() });
  const out = res.ok ? await res.json() : { ok: false, status: 502, error: 'L’envoi n’a pas abouti.' };
  // the workshop's phone and computers told at once
  if (out.ok && out.n) await notify(env, { title: `Nouvelle demande de devis n°${out.n}`, body: [out.who, out.services].filter(Boolean).join(' — '), url: `/atelier/devis/${out.n}`, tag: `devis-${out.n}` }, now);
  // its message written for the client meanwhile (booking/redaction.js), ready when the quote opens
  if (out.ok && out.n && ctx?.waitUntil) ctx.waitUntil(prepareDraft(env, out.n).catch((err) => console.error('[redaction] demande', err?.message || err)));
  if (native) return out.ok ? Response.redirect(`${site}/contact/merci/`, 303) : failed(out.status || 502, out.status === 400 || out.status === 413 ? out.error : '');
  // a copy sent by an older page of the site: written, silently
  if (out.silent) return new Response(null, { status: 204, headers: h });
  const { status, n, who, services, ...body } = out;
  return json(body, out.ok ? 200 : status || 502, h);
}

/** GET /api/devis?n=&t=: the quote a link of an e-mail is about (number, vehicle, amount, status) */
async function quotePublic(req, env, url, now = Date.now()) {
  const h = cors(req, env);
  if (!env.ATELIER) return json({ ok: false, error: 'Indisponible.' }, 503, h);
  const r = await db(env, 'quote/public', { n: Number(url.searchParams.get('n')) || 0, t: url.searchParams.get('t') || '' });
  // from a « dernier jour » e-mail, a price without lines: shown with the discount (booking/dernier-jour.js)
  if (r.ok && !r.lines.length) Object.assign(r, (await db(env, 'lastday/page', { n: r.n, t: url.searchParams.get('t') || '', peek: url.searchParams.get('atelier') === '1', now }).catch(() => null))?.pub || {});
  // « Vu par le client » (29 November 2026): the page opened by the client (never the workshop's own
  // copy of the e-mail, « atelier=1 », nor a robot checking links), the workshop told
  const ua = req.headers.get('user-agent') || '';
  if (r.ok && url.searchParams.get('atelier') !== '1' && h['access-control-allow-origin'] && ua && !BOTS.test(ua)) {
    const v = await db(env, 'quote/view', { n: r.n, device: deviceOf(ua), now }).catch(() => null);
    if (v?.tell) await notify(env, { title: `👀 ${[v.first, v.last].filter(Boolean).join(' ') || 'Un client'} regarde son devis`, body: `${[v.vehicle, v.services].filter(Boolean).join(' · ')} — c’est le moment d’appeler.`, url: `/atelier/devis/${v.n}`, tag: `vu-${v.n}` }, now).catch(() => {});
  }
  return json(r, r.ok ? 200 : 404, h);
}
/** link checkers, previews and robots: never « vu » */
const BOTS = /bot|crawl|spider|slurp|preview|scan|headless|python|curl|wget|java\/|okhttp|go-http|facebookexternalhit|whatsapp|telegram|discord|skype|outlook|microsoft office|safelinks|proofpoint|mimecast|barracuda|lighthouse/i;
/** the device, in a word: « iPhone », « Android », « Mac », « ordinateur Windows »… */
const deviceOf = (ua) => (/iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Macintosh|Mac OS X/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'ordinateur Windows' : /Linux|CrOS/.test(ua) ? 'ordinateur' : '');

/** GET /api/devis/creneaux?n=&t=&from=&days=: the free slots for a quote written and sent (its
 *  length), `days` days from `from` (28 by default; the page asks for one month at a time) */
async function quoteSlots(req, env, url, now) {
  const h = cors(req, env);
  if (!env.ATELIER) return json({ ok: false, error: 'Réservation indisponible pour le moment.' }, 200, h);
  const info = await db(env, 'quote/public', { n: Number(url.searchParams.get('n')) || 0, t: String(url.searchParams.get('t') || '') });
  if (!info.ok || !info.bookable) return json({ ok: false, error: info.booked ? 'Ce devis a déjà son rendez-vous.' : info.error || 'Ce devis se réserve par téléphone.' }, 200, h);
  const first = today(now);
  let from = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get('from') || '') ? url.searchParams.get('from') : first;
  if (from < first) from = first;
  const days = Math.max(1, Math.min(42, Math.round(Number(url.searchParams.get('days')) || 28)));
  const slots = (await slotsFor(env, from, days, info.minutes, now, quoteRules(info.minutes))).map((d) => ({ ...d, ends: endsOf(d, info.minutes, quoteRules(info.minutes)) }));
  return json({ ok: true, from, minutes: info.minutes, slots }, 200, h);
}

/** a quote's lines as the workshop's lines (6 at most: the rest gathered) */
export function quoteLines(info) {
  const lines = info.lines.map((l) => ({ kind: /vitres? teint|pare-brise/i.test(l.label) ? 'tint' : /feux/i.test(l.label) ? 'lights' : 'other', label: `${l.qty > 1 ? `${String(l.qty).replace('.', ',')} × ` : ''}${l.label}`.slice(0, 80), detail: l.detail, price: Math.round(l.qty * l.unit * 100) / 100, minutes: (l.minutes || 60) * Math.max(1, Math.round(l.qty)) }));
  return lines.length > 6 ? [...lines.slice(0, 5), { kind: 'other', label: 'Autres prestations du devis', detail: '', price: lines.slice(5).reduce((a, l) => a + l.price, 0), minutes: lines.slice(5).reduce((a, l) => a + l.minutes, 0) }] : lines;
}

/**
 * A quote booked by its client with a promotion code and / or a gift card (30 November 2026): one of
 * each at most. The total, the deposit (its percentage of the new total, or its amount) and what is
 * paid now (the deposit less the card), counted as atelierBooking counts them: the code on the
 * quote's lines, then the quote's own discount. { ok, before, total, code, deposit, gift, dueNow } or
 * { ok: false, field: 'code' | 'gift', error }.
 */
async function quoteOffer(env, info, { code = '', gift = '', email = '' } = {}, now) {
  let q = withExtra(quote({}), quoteLines(info));
  if (q.error) return { ok: false, error: q.error };
  let c = null;
  let byCode = 0;
  // a code written on the quote by the workshop (its amount already in the quote's discount): kept;
  // another one typed by the client on top of it: no (one code)
  if (info.promo) {
    if (String(code || '').trim() && referralCode(code) !== info.promo.code) return { ok: false, field: 'code', error: `Ce devis a déjà le code ${info.promo.code} : un seul code par rendez-vous.` };
    c = { code: info.promo.code, kind: 'devis', off: info.promo.off, label: info.promo.label, onQuote: true };
    code = '';
  }
  // its gift card: the client's own when it types none; another one: no (one card)
  if (info.gift) {
    if (String(gift || '').trim() && referralCode(gift) !== info.gift.code) return { ok: false, field: 'gift', error: `Ce devis a déjà la carte cadeau ${info.gift.code} : une seule carte par rendez-vous.` };
    gift = info.gift.code;
  }
  if (String(code || '').trim()) {
    const r = await checkCode(env, code, now);
    if (!r.ok) return { ok: false, field: 'code', error: r.error };
    if (r.kind === 'cadeau') return { ok: false, field: 'code', error: 'C’est une carte cadeau : saisissez-la dans « Carte cadeau ».', move: r.code };
    const refused = await membersOnly(env, r, email, now);
    if (refused) return { ok: false, field: 'code', error: refused };
    byCode = discountFor(q, r);
    if (!byCode) return { ok: false, field: 'code', error: `Le code ${r.code} ne s’applique pas à ce devis.` };
    c = { code: r.code, kind: r.kind, off: byCode, label: r.kind === 'premium' ? 'Carte Premium' : r.label || `Code ${r.code}` };
  }
  const remise = manualDiscount(q.total - byCode, 'amount', info.discount ? String(info.discount) : '');
  if (byCode + remise) q = withDiscount(q, round2(byCode + remise));
  const deposit = Number.isFinite(Number(info.depositPct)) && info.depositPct !== null ? round2((q.total * Number(info.depositPct)) / 100) : round2(Math.min(q.total, Number(info.deposit) || 0));
  let g = null;
  if (String(gift || '').trim()) {
    const r = await checkCode(env, gift, now);
    if (!r.ok || r.kind !== 'cadeau') return { ok: false, field: 'gift', error: r.ok ? 'Ce n’est pas une carte cadeau : un code promo va dans « Code promo ».' : r.error };
    g = { code: r.code, amount: round2(Math.min(r.balance, q.total)), label: r.label };
  }
  const left = round2(Math.max(0, deposit - (g?.amount || 0)));
  return { ok: true, before: round2(info.total), total: q.total, code: c, deposit, gift: g, dueNow: left < 0.5 ? 0 : left };
}

/** POST /api/devis/prix { n, t, code, gift } (plain text JSON): the quote's sums with a promotion
 *  code and / or a gift card, before the slot is chosen (the page shows them; nothing is kept) */
async function quotePrice(req, env, now) {
  const h = cors(req, env);
  if (!h['access-control-allow-origin']) return json({ ok: false, error: 'Origine refusée' }, 403, h);
  const b = await req.json().catch(() => null);
  if (!b || !env.ATELIER) return json({ ok: false, error: 'Demande illisible' }, 400, h);
  const info = await db(env, 'quote/public', { n: Number(b.n) || 0, t: String(b.t || '') });
  if (!info.ok || !info.bookable) return json({ ok: false, error: info.error || 'Ce devis ne se réserve pas en ligne.' }, 404, h);
  const { quote: r } = await db(env, 'quote/get', { id: info.n });
  const o = await quoteOffer(env, info, { code: b.code, gift: b.gift, email: r?.email || '' }, now);
  return json(o, 200, h);
}

/** POST /api/devis/reserver { n, t, date, time, consent } (plain text JSON): the slot chosen for a
 *  quote, held while the client pays its deposit; { ok, url } (the payment page). Paid: the same
 *  path as a payment link sent by the workshop (the appointment, the e-mails, « Validé ») */
async function quoteBook(req, env, now) {
  const h = cors(req, env);
  if (!h['access-control-allow-origin']) return json({ error: 'Origine refusée' }, 403, h);
  const b = await req.json().catch(() => null);
  if (!b || !env.ATELIER) return json({ ok: false, error: 'Demande illisible' }, 400, h);
  const info = await db(env, 'quote/public', { n: Number(b.n) || 0, t: String(b.t || '') });
  if (!info.ok) return json({ ok: false, error: info.error }, 404, h);
  if (!info.bookable) return json({ ok: false, error: info.booked ? 'Ce devis a déjà son rendez-vous.' : 'Ce devis se réserve par téléphone.' }, 400, h);
  if (!b.consent?.terms) return json({ ok: false, error: 'Acceptez les conditions de réservation pour continuer.' }, 400, h);
  const { date, time } = b;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '') || !/^\d{2}:\d{2}$/.test(time || '')) return json({ ok: false, error: 'Choisissez un créneau.' }, 400, h);
  // a slot of the site's own rules (notice, opening hours), still free
  const free = await slotsFor(env, date, 1, info.minutes, now, quoteRules(info.minutes));
  if (!(free.find((d) => d.date === date)?.times || []).includes(time)) return json({ ok: false, error: 'Ce créneau vient d’être pris : choisissez-en un autre.', taken: true }, 409, h);
  if (zonedToUtc(date, time, R.timeZone) - now < 14 * DAY && !b.consent?.early) return json({ ok: false, error: 'Cochez la demande de réalisation avant la fin du délai de rétractation.' }, 400, h);
  const { quote: r } = await db(env, 'quote/get', { id: info.n });
  let d = {};
  try {
    d = JSON.parse(r.devis || '{}');
  } catch {}
  // a promotion code and a gift card typed by the client (one of each, 30 November 2026)
  const offer = await quoteOffer(env, info, { code: b.code, gift: b.gift, email: r.email }, now);
  if (!offer.ok) return json({ ok: false, error: offer.error, field: offer.field }, 400, h);
  // (the quote's time of work on its first line, as holdQuoteSlot does: the calendar was offered for
  // that time but one hour per line written by hand was held, 31 December 2026)
  const extra = quoteLines(info).map((l, i) => ({ ...l, minutes: i === 0 ? info.minutes || 60 : 0 }));
  const own = round2((info.discount || 0) - (info.promo?.off || 0));
  const res = await atelierBooking(
    env,
    {
      customer: { firstName: r.first || '', lastName: r.last || '', email: r.email || '', phone: r.phone || '', vehicle: d.vehicle || r.vehicle || '', plate: d.plate || '', company: d.kind === 'pro' ? d.company || '' : '' },
      config: {},
      extra,
      date,
      time,
      mode: 'deposit',
      canal: 'devis',
      request: info.n,
      remise: own > 0 ? { type: 'amount', value: String(own) } : undefined,
      onQuote: info.promo || null,
      deposit: offer.deposit,
      code: offer.code && !offer.code.onQuote ? offer.code.code : '',
      gift: offer.gift?.code || '',
      hours: 1,
      note: '',
      selfService: true,
      // its own choice: freed as soon as it leaves the payment page, chosen again on the way back
      own: true,
      leave: `/devis/?n=${info.n}&t=${b.t}&choix=1&creneau=${date}T${time}&annule=1`,
    },
    now
  ).catch((err) => ({ error: err.message }));
  if (!res.ok || !res.url) return json({ ok: false, error: res.error || 'La réservation n’a pas abouti : réessayez, ou appelez-nous.', taken: !!res.taken }, res.taken ? 409 : 400, h);
  return json({ ok: true, url: res.url }, 200, h);
}

/** POST /api/devis/accepter { n, t } (plain text JSON): the quote accepted, the workshop told */
async function quoteAccept(req, env, now) {
  const h = cors(req, env);
  if (!h['access-control-allow-origin']) return json({ ok: false, error: 'Origine refusée.' }, 403, h);
  if (!env.ATELIER) return json({ ok: false, error: 'Indisponible.' }, 503, h);
  let b = {};
  try {
    b = JSON.parse((await req.text()).slice(0, 2000));
  } catch {}
  const r = await db(env, 'quote/accept', { n: Number(b.n) || 0, t: String(b.t || ''), now });
  if (r.ok && !r.already) await notify(env, { title: `Devis n°${Number(b.n)} accepté`, body: `${r.firstName || 'Le client'} a accepté le devis${r.code ? ` (${r.code})` : ''} : appelez-le pour fixer la date.`, url: `/atelier/devis/${Number(b.n)}`, tag: `devis-${Number(b.n)}` }, now);
  const { status, code, ...body } = r;
  return json(body, r.ok ? 200 : status || 400, h);
}

/** an e-mail to the quote discussions' address (Cloudflare Email Routing → this worker): read,
 *  kept and passed on by the workshop's database (booking/store.js, mail/in) */
async function quoteMail(message, env) {
  if (!env.ATELIER) return message.setReject('Adresse indisponible.');
  if (message.rawSize > 25 * 1024 * 1024) return message.setReject('Message trop volumineux : 25 Mo au plus.');
  const raw = await new Response(message.raw).arrayBuffer();
  const res = await atelierFetch(env, 'mail/in', { method: 'POST', headers: { 'x-now': String(Date.now()), 'x-mail-from': message.from || '' }, body: raw });
  const out = res.ok ? await res.json() : { ok: false, reject: 'Erreur temporaire : réessayez plus tard.' };
  if (!out.ok && out.reject) message.setReject(out.reject);
  if (out.relayed === 'workshop') await notify(env, { title: `Message de ${out.who}`, body: out.text || 'Pièce jointe', url: `/atelier/devis/${out.n}`, tag: `devis-${out.n}` });
  return out;
}

// ---------------------------------------------------------------- gift cards and SOLAR CAR Premium
// (content/offers.js, docs/CARTES.md)

/** a code counted once the booking is made: a promotion one use more, a referral code used up (a
 *  Premium card: nothing to count) */
async function useCode(env, code, kind, { by, ref, where }) {
  // (a Premium card, a partner's code for its clients: nothing to count)
  if (kind === 'premium' || kind === 'apport') return;
  const r = await (kind === 'promo' ? db(env, 'promo/use', { code }) : redeemReferral(env, code, { by, ref, where })).catch((err) => ({ ok: false, error: err.message }));
  if (!r.ok) console.error('[code]', code, r.error);
}

/** a Premium card, or a promotion kept for the members: '' when the booking's e-mail is the
 *  card's (an active member), else why it is refused */
async function membersOnly(env, r, email, now) {
  if (r.kind !== 'premium' && !r.members) return '';
  const m = (await db(env, 'member/of', { email, now })).member;
  const mine = 'Votre carte Premium est à votre nom : réservez avec l’adresse e-mail de la carte.';
  if (r.kind === 'premium') return m?.active && m.number === r.code ? '' : mine;
  return m?.active ? '' : `Le code ${r.code} est réservé aux membres SOLAR CAR Premium : réservez avec l’adresse e-mail de votre carte.`;
}

/** what is left to pay online once the gift card covers its part (below 0,50 €, Stripe's minimum,
 *  nothing: the rest is settled at the workshop) */
export function giftDue(q, mode, gift) {
  const d = round2(Math.max(0, amountDue(q, mode) - (gift?.amount || 0)));
  return d < 0.5 ? 0 : d;
}

/** the site's address the visitor came from (an allowed origin), without the page's own path:
 *  the return addresses of a payment are built on it */
function backOf(env, raw, page) {
  try {
    const u = new URL(raw);
    return list(env.ALLOWED_ORIGINS).includes(u.origin) ? u.origin + u.pathname.replace(page, '') : null;
  } catch {
    return null;
  }
}
const siteOf = (env) => String(env.SITE_URL || B.siteUrl).replace(/\/$/, '');
const cardUrlOf = (env, m) => `${siteOf(env)}/premium/carte/?n=${encodeURIComponent(m.number)}&t=${m.token}`;
/** the payments in test mode count apart (the preview's figures) */
const liveKey = (env) => String(env.STRIPE_SECRET_KEY || '').startsWith('sk_live');

/** an online booking that the gift card pays alone (deposit or total): written at once, no payment page */
async function giftBooking(env, { q, c, date, time, mode, span, code, codeKind, gift, back, now, app = null }) {
  const id = `cadeau-${hexId(12)}`;
  const by = `${c.firstName} ${c.lastName}`;
  const ev = await insertEvent(env, env.CALENDAR_WRITE, {
    summary: `RDV ${titleOf(q, c)}`,
    description: eventText(q, c, { date, time, mode, paid: gift.amount, sessionId: id, code, codeKind, gift }).replace(/\nPaiement Stripe : .*$/, ''),
    colorId: '9',
    start: { dateTime: new Date(span.start).toISOString(), timeZone: R.timeZone },
    end: { dateTime: new Date(span.end).toISOString(), timeZone: R.timeZone },
    extendedProperties: { private: { solarcarHold: '0', session: id, paid: String(gift.amount) } },
  });
  const used = await db(env, 'gift/use', { code: gift.code, amount: gift.amount, ref: id, by, where: 'réservation en ligne', now });
  if (!used.ok) {
    await deleteEvent(env, env.CALENDAR_WRITE, ev.id).catch(() => {});
    return { error: used.error, gift: true };
  }
  const g = { code: gift.code, amount: used.used };
  if (used.used !== gift.amount) await patchEvent(env, env.CALENDAR_WRITE, ev.id, { description: eventText(q, c, { date, time, mode, paid: g.amount, code, codeKind, gift: g }) }).catch(() => {});
  if (code) await useCode(env, code, codeKind, { by, ref: id, where: 'réservation en ligne' });
  const site = liveKey(env) ? 'site' : 'apercu';
  const heard = howHeardParse(c.source);
  await record(env, [{ site, kind: 'rdv', page: '/reservation/', detail: q.items.map((i) => i.label).join(' + ').slice(0, 120), value: 0 }, ...heardRows({ site, page: '/reservation/' }, heard.channels, heard.other)]).catch((err) => console.error('[stats]', err));
  const added = await db(env, 'booking/add', { now, clientId: app?.id || 0, session: id, event: ev.id, date, time, minutes: q.minutes, items: q.items.map((i) => ({ label: i.label, detail: i.detail, price: i.price })), total: q.total, discount: q.discount || 0, code, codeKind, mode, paid: g.amount, customer: c, live: liveKey(env), gift: g.code, giftAmount: g.amount }).catch((err) => (console.error('[atelier] booking', err.message), {}));
  await sendBookingMails(env, { q, c, date, time, start: span.start, end: span.end, mode, paid: g.amount, sessionId: id, code, codeKind, gift: g, member: added.member?.number }).catch((err) => console.error('[mail]', err));
  await notify(env, { title: 'Nouveau RDV réservé (carte cadeau)', body: `${by} — ${longDate(date, time)} · carte cadeau ${euros(g.amount)}`, url: '/atelier/rdv', tag: `rdv-${id}` });
  return { url: app ? `${back}/appli/?paye=${id}` : `${back}/reservation/confirmee/?session=${id}`, confirmed: true };
}

/** a member's appointment opened a new level (counted on its day): its gift waits at the
 *  workshop; the member is told, the workshop's devices too */
async function levelUp(env, member) {
  if (!member?.reached?.length) return;
  for (const t of member.reached) {
    await notify(env, { title: t.card ? `Niveau ${t.label} : carte cadeau envoyée` : `Cadeau Premium à remettre · ${t.label}`, body: t.card ? `${member.first || 'Un membre'} passe au niveau ${t.label} : sa carte cadeau de ${euros(t.card.row.amount)} (${t.card.row.code}) vient de lui être envoyée.` : `${member.first || 'Un membre'} passe au niveau ${t.label} : ${t.gift}`, url: '/atelier/premium', tag: `niveau-${member.number}-${t.id}` });
    if (env.MAIL_CLIENTS === '1' && env.RESEND_API_KEY && member.email) await sendLevelUp(env, { first: member.first, email: member.email, cardUrl: cardUrlOf(env, member), extended: member.extended }, t).catch((err) => console.error('[mail] level', err.message));
  }
}

/**
 * The levels, on the day of each member's appointment: still in the calendar (not cancelled), it
 * counts (member/count) and may open a level; gone, it never counts. An appointment whose calendar
 * cannot be read is left for the next morning.
 */
export async function countLevels(env, now = Date.now()) {
  const out = { counted: 0, cancelled: 0, levels: 0 };
  if (!env.ATELIER) return out;
  for (const bk of (await db(env, 'members/due', { date: today(now), now })).bookings) {
    let ev;
    try {
      ev = bk.event ? await getEvent(env, env.CALENDAR_WRITE, bk.event) : null;
    } catch (err) {
      if (!/404|410|Not Found/i.test(err.message)) {
        console.error('[niveaux]', bk.session, err.message);
        continue;
      }
      ev = null;
    }
    const ok = !!ev && ev.status !== 'cancelled' && ev.extendedProperties?.private?.solarcarHold !== '1';
    const r = await db(env, 'member/count', { session: bk.session, ok, now });
    if (!r.ok || r.again) continue;
    if (r.counted) out.counted++;
    else out.cancelled++;
    if (r.member?.reached?.length) {
      out.levels += r.member.reached.length;
      await levelUp(env, r.member);
    }
  }
  return out;
}

const clean = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

/** POST /api/cadeau/checkout: a gift card bought on the site → its Stripe payment page */
async function giftCheckout(req, env, now) {
  const h = cors(req, env);
  if (!h['access-control-allow-origin']) return json({ error: 'Origine refusée' }, 403, h);
  if (!env.ATELIER) return json({ error: 'Les cartes cadeaux ne sont pas encore en vente en ligne : appelez l’atelier.' }, 503, h);
  const b = await req.json().catch(() => null);
  if (!b) return json({ error: 'Demande illisible' }, 400, h);
  const amount = giftAmount(b.amount);
  if (!amount) return json({ error: `Choisissez un montant entre ${G.min} et ${G.max} €.`, field: 'amount' }, 400, h);
  const look = G.looks.some((l) => l.id === b.look) ? b.look : G.looks[0].id;
  const from = { firstName: clean(b.from?.firstName, 60), lastName: clean(b.from?.lastName, 60), email: clean(b.from?.email, 120).toLowerCase(), phone: clean(b.from?.phone, 30) };
  if (!from.firstName || !from.lastName) return json({ error: 'Indiquez votre prénom et votre nom.', field: 'from' }, 400, h);
  if (!EMAIL.test(from.email)) return json({ error: 'Votre adresse e-mail est à vérifier : la carte vous y est envoyée.', field: 'email' }, 400, h);
  if (from.phone && from.phone.replace(/\D/g, '').length < 9) return json({ error: 'Numéro de téléphone à vérifier.', field: 'phone' }, 400, h);
  const toName = clean(b.to?.name, 60);
  const sender = clean(b.sender, 80) || from.firstName;
  const message = String(b.message ?? '').replace(/\r\n?/g, '\n').trim().slice(0, G.messageMax);
  const delivery = b.delivery === 'destinataire' ? 'destinataire' : 'moi';
  let toEmail = '';
  let sendOn = '';
  let sendTime = '';
  if (delivery === 'destinataire') {
    toEmail = clean(b.to?.email, 120).toLowerCase();
    if (!EMAIL.test(toEmail)) return json({ error: 'L’adresse e-mail du destinataire est à vérifier.', field: 'toEmail' }, 400, h);
    const t = today(now);
    sendOn = String(b.sendOn || t);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(sendOn) || sendOn < t || sendOn > addDays(t, G.sendDays)) return json({ error: 'Choisissez le jour d’envoi : aujourd’hui ou plus tard, dans l’année.', field: 'sendOn' }, 400, h);
    // the time of the day (Paris); today at a time already past: it leaves once paid
    sendTime = b.sendTime ? giftTime(b.sendTime) : G.sendTime;
    if (!sendTime) return json({ error: 'Choisissez l’heure d’envoi (par exemple 8:00 ou 19:30).', field: 'sendTime' }, 400, h);
  }
  if (!b.consent?.terms) return json({ error: 'Acceptez les conditions des cartes cadeaux pour continuer.', field: 'terms' }, 400, h);
  const back = backOf(env, b.back, /\/carte-cadeau(\/.*)?$/);
  if (back === null) return json({ error: 'Adresse de retour refusée' }, 400, h);
  const session = await createSession(env, {
    mode: 'payment',
    locale: 'fr',
    customer_email: from.email,
    line_items: [{ quantity: 1, price_data: { currency: 'eur', unit_amount: Math.round(amount * 100), product_data: { name: `Carte cadeau ${B.name} — ${euros(amount)}`, description: `${toName ? `Pour ${toName}. ` : ''}Valable ${G.months} mois sur toutes les prestations de l’atelier, en une ou plusieurs fois. ${delivery === 'destinataire' ? `Envoyée par e-mail le ${sendOn.split('-').reverse().join('/')} à ${giftTimeText(sendTime)}.` : 'Envoyée à votre adresse, à imprimer ou transférer.'}`.slice(0, 500) } } }],
    payment_intent_data: { description: `${B.name} — carte cadeau ${euros(amount)}`, receipt_email: from.email },
    success_url: `${back}/carte-cadeau/merci/?session={CHECKOUT_SESSION_ID}`,
    cancel_url: `${back}/carte-cadeau/?annule=1`,
    metadata: { kind: 'cadeau', amount: String(amount), look, toName, toEmail, sender, message, delivery, sendOn, sendTime, buyer: JSON.stringify(from) },
  });
  return json({ url: session.url }, 200, h);
}

/** a card to its recipient: its day past, or today once its time has come (Paris) */
export function giftIsDue(g, now) {
  const { date, time } = utcToZoned(now, R.timeZone);
  return g.send_on < date || (g.send_on === date && (giftTime(g.send_time) || G.sendTime) <= time);
}

/** a gift card paid (the webhook, or the thank-you page if it comes first): written once, e-mailed */
async function giftPaid(env, s, now = Date.now()) {
  const m = s.metadata || {};
  let buyer = {};
  try {
    buyer = JSON.parse(m.buyer || '{}');
  } catch {}
  const paid = (s.amount_total || 0) / 100;
  const r = await db(env, 'gift/create', { now, session: s.id, amount: round2(m.amount) || paid, paid, look: m.look, toName: m.toName, toEmail: m.toEmail, sender: m.sender, message: m.message, delivery: m.delivery, sendOn: m.sendOn, sendTime: m.sendTime, buyer, source: 'site', live: s.livemode !== false });
  if (!r.ok || r.again) return r;
  const g = { ...r.row };
  if (env.MAIL_CLIENTS === '1' && env.RESEND_API_KEY) {
    // to its recipient at once when its day and time have come (else the job of every minute)
    if (g.delivery === 'destinataire' && giftIsDue(g, now)) {
      const ok = await sendGiftRecipient(env, g, r.card)
        .then(() => true)
        .catch((err) => (console.error('[mail] gift recipient', err.message), false));
      if (ok) {
        await db(env, 'gift/sent', { code: g.code, now });
        g.sent = now;
      }
    }
    if (g.buyer_email) await sendGiftBuyer(env, g, r.card).catch((err) => console.error('[mail] gift buyer', err.message));
  }
  await notify(env, { title: `Carte cadeau vendue · ${euros(g.amount)}`, body: `${[g.buyer_first, g.buyer_last].filter(Boolean).join(' ')}${g.to_name ? ` pour ${g.to_name}` : ''}${g.delivery === 'destinataire' ? ` · envoi le ${g.send_on.split('-').reverse().join('/')} à ${giftTimeText(g.send_time)}` : ''}`, url: '/atelier/premium#cadeaux', tag: `cadeau-${g.code}` });
  return r;
}

/** GET /api/cadeau?session=cs_… (the thank-you page) or ?c=CADEAU-…&t=… (the card's own page) */
async function giftGet(req, env, url, now) {
  const h = cors(req, env);
  if (!env.ATELIER) return json({ ok: false, error: 'Indisponible.' }, 503, h);
  const session = url.searchParams.get('session');
  if (session) {
    if (!/^cs_[A-Za-z0-9_]+$/.test(session)) return json({ ok: false, error: 'Commande inconnue.' }, 400, h);
    const s = await getSession(env, session).catch(() => null);
    if (!s || s.metadata?.kind !== 'cadeau') return json({ ok: false, error: 'Commande inconnue.' }, 404, h);
    if (s.payment_status !== 'paid') return json({ ok: true, paid: false }, 200, h);
    let r = await db(env, 'gift/public', { session, now });
    // the webhook may come after the visitor: the card is made from the payment itself
    if (!r.ok) {
      await giftPaid(env, s, now).catch((err) => console.error('[cadeau] paid', err.message));
      r = await db(env, 'gift/public', { session, now });
    }
    return json(r.ok ? { ok: true, paid: true, card: r.card } : { ok: true, paid: true, pending: true }, 200, h);
  }
  const r = await db(env, 'gift/public', { code: url.searchParams.get('c') || '', t: url.searchParams.get('t') || '', now });
  return json(r, r.ok ? 200 : 404, h);
}

/** POST /api/premium/checkout: SOLAR CAR Premium joined (or renewed: the same e-mail) → Stripe */
async function premiumCheckout(req, env, now) {
  const h = cors(req, env);
  if (!h['access-control-allow-origin']) return json({ error: 'Origine refusée' }, 403, h);
  if (!env.ATELIER) return json({ error: 'L’adhésion en ligne ouvre très bientôt : appelez l’atelier.' }, 503, h);
  const b = await req.json().catch(() => null);
  if (!b) return json({ error: 'Demande illisible' }, 400, h);
  const c = { firstName: clean(b.customer?.firstName, 60), lastName: clean(b.customer?.lastName, 60), email: clean(b.customer?.email, 120).toLowerCase(), phone: clean(b.customer?.phone, 30) };
  if (!c.firstName || !c.lastName) return json({ error: 'Indiquez votre prénom et votre nom : ils sont gravés sur votre carte.', field: 'name' }, 400, h);
  if (!EMAIL.test(c.email)) return json({ error: 'Votre adresse e-mail est à vérifier.', field: 'email' }, 400, h);
  if (c.phone && c.phone.replace(/\D/g, '').length < 9) return json({ error: 'Numéro de téléphone à vérifier.', field: 'phone' }, 400, h);
  if (!b.consent?.terms) return json({ error: 'Acceptez les conditions de SOLAR CAR Premium pour continuer.', field: 'terms' }, 400, h);
  const back = backOf(env, b.back, /\/premium(\/.*)?$/);
  if (back === null) return json({ error: 'Adresse de retour refusée' }, 400, h);
  const known = (await db(env, 'member/of', { email: c.email, now })).member;
  const session = await createSession(env, {
    mode: 'payment',
    locale: 'fr',
    customer_email: c.email,
    line_items: [{ quantity: 1, price_data: { currency: 'eur', unit_amount: Math.round(P.price * 100), product_data: { name: `${P.name} — ${P.months} mois${known ? ' (renouvellement)' : ''}`, description: `−${P.percent} % sur toutes les prestations pendant ${P.months} mois, offres réservées aux membres, un niveau et un cadeau à chaque prestation. Carte nominative, sans renouvellement automatique.` } } }],
    payment_intent_data: { description: `${B.name} — ${P.name}`, receipt_email: c.email },
    success_url: `${back}/premium/bienvenue/?session={CHECKOUT_SESSION_ID}`,
    cancel_url: `${back}/premium/?annule=1`,
    metadata: { kind: 'premium', customer: JSON.stringify(c), news: b.news === false ? '0' : '1' },
  });
  return json({ url: session.url }, 200, h);
}

/** a membership paid: the member written (or extended), welcomed by e-mail, the workshop told */
async function premiumPaid(env, s, now = Date.now()) {
  const m = s.metadata || {};
  let c = {};
  try {
    c = JSON.parse(m.customer || '{}');
  } catch {}
  const paid = (s.amount_total || 0) / 100;
  const r = await db(env, 'member/join', { now, ref: s.id, amount: paid, ...c, news: m.news !== '0', source: 'site', live: s.livemode !== false });
  if (!r.ok || r.again) return r;
  const pub = await db(env, 'member/public', { number: r.member.number, t: r.member.token, now, today: today(now) });
  if (env.MAIL_CLIENTS === '1' && env.RESEND_API_KEY && r.member.email && pub.ok) await sendPremiumWelcome(env, pub.member, { to: r.member.email, renewed: r.renewed }).catch((err) => console.error('[mail] premium welcome', err.message));
  await notify(env, { title: r.renewed ? 'Carte Premium renouvelée' : 'Nouveau membre Premium', body: `${[r.member.first, r.member.last].filter(Boolean).join(' ')} · ${euros(paid)}`, url: '/atelier/premium', tag: `premium-${r.member.number}` });
  return r;
}

/** GET /api/premium?session=cs_… (the welcome page) or ?n=PREMIUM-…&t=… (the member's space) */
async function premiumGet(req, env, url, now) {
  const h = cors(req, env);
  if (!env.ATELIER) return json({ ok: false, error: 'Indisponible.' }, 503, h);
  const session = url.searchParams.get('session');
  if (session) {
    if (!/^cs_[A-Za-z0-9_]+$/.test(session)) return json({ ok: false, error: 'Adhésion inconnue.' }, 400, h);
    const s = await getSession(env, session).catch(() => null);
    if (!s || s.metadata?.kind !== 'premium') return json({ ok: false, error: 'Adhésion inconnue.' }, 404, h);
    if (s.payment_status !== 'paid') return json({ ok: true, paid: false }, 200, h);
    let r = await db(env, 'member/public', { session, now, today: today(now) });
    if (!r.ok) {
      await premiumPaid(env, s, now).catch((err) => console.error('[premium] paid', err.message));
      r = await db(env, 'member/public', { session, now, today: today(now) });
    }
    return json(r.ok ? { ok: true, paid: true, member: r.member } : { ok: true, paid: true, pending: true }, 200, h);
  }
  const r = await db(env, 'member/public', { number: url.searchParams.get('n') || '', t: url.searchParams.get('t') || '', now, today: today(now) });
  return json(r, r.ok ? 200 : 404, h);
}

/** the HMAC of a member's sign-in code (the database keeps only that) */
async function loginHash(env, email, code) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(env.ATELIER_SECRET || env.STRIPE_WEBHOOK_SECRET || 'solarcar37')), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`premium:${String(email).toLowerCase()}:${code}`));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** POST /api/premium/connexion { email, code }: the 6-digit code typed in « Espace membre » →
 *  { ok, n, t } (the member's key, kept by the page on that device) or { ok: false, error } */
async function premiumSignIn(req, env, now) {
  const h = cors(req, env);
  if (!h['access-control-allow-origin']) return json({ ok: false, error: 'Origine refusée' }, 403, h);
  if (!env.ATELIER) return json({ ok: false, error: 'Indisponible.' }, 503, h);
  let b = {};
  try {
    b = JSON.parse((await req.text()).slice(0, 1000));
  } catch {}
  const email = clean(b.email, 120).toLowerCase();
  const code = String(b.code || '').replace(/\D/g, '');
  if (!EMAIL.test(email) || code.length !== 6) return json({ ok: false, error: 'Indiquez votre e-mail et les 6 chiffres du code.' }, 400, h);
  const r = await db(env, 'member/login-check', { email, hash: await loginHash(env, email, code), now });
  return json(r, r.ok ? 200 : 400, h);
}

/** POST /api/premium/lien { email }: a sign-in code and the member's link e-mailed to that address
 *  (always « ok »: the page never tells whether an address is a member's); once every 2 minutes */
async function premiumLink(req, env, now) {
  const h = cors(req, env);
  if (!h['access-control-allow-origin']) return json({ ok: false, error: 'Origine refusée' }, 403, h);
  if (!env.ATELIER) return json({ ok: false, error: 'Indisponible.' }, 503, h);
  let b = {};
  try {
    b = JSON.parse((await req.text()).slice(0, 1000));
  } catch {}
  const email = clean(b.email, 120).toLowerCase();
  if (!EMAIL.test(email)) return json({ ok: false, error: 'Adresse e-mail à vérifier.' }, 400, h);
  const m = (await db(env, 'member/find', { email, now })).member;
  if (m && env.RESEND_API_KEY) {
    const key = `lien:${m.number}`;
    const last = Number((await db(env, 'setting/get', { key })).value) || 0;
    if (now - last > 2 * 60000) {
      const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0');
      const r = await db(env, 'member/login-new', { email, hash: await loginHash(env, email, code), now });
      if (!r.ok) return json(r, 429, h);
      await db(env, 'setting/set', { key, value: now });
      await sendPremiumLink(env, { ...m, code, cardUrl: cardUrlOf(env, m) }).catch((err) => console.error('[mail] premium link', err.message));
    }
  }
  return json({ ok: true }, 200, h);
}

/**
 * The e-mails of the campaign going on (booking/store.js campaign/next, content/campaigns.js):
 * only those the workshop approved (the day's batch), spread at random over the whole day (a look
 * every 5 minutes from 9:02 to 18:57, Paris), within its ceiling of the day, in one request to Resend. A batch Resend refuses goes back in the queue; after 3 refusals in a row
 * the campaign pauses itself and the workshop is told (a notification).
 */
const askMessage = (c, n) => ({ title: 'Campagne : le lot du jour est prêt', body: `${c.name} : ${n} e-mail${n > 1 ? 's' : ''} à relire, puis « Valider » d’un geste. Rien ne part sans vous.`, url: `/atelier/campagnes/${c.id}#lot`, tag: `campagne-${c.id}` });
export async function campaignTick(env, now = Date.now(), { force = false, max = 0 } = {}) {
  if (!env.ATELIER || !env.RESEND_API_KEY) return { skipped: 'config' };
  const time = utcToZoned(now, R.timeZone).time;
  const [h, m] = time.split(':').map(Number);
  // 7:30: the day's batch is ready; the workshop told on its phone (it reads, takes off, approves)
  if (!force && time === CR.askAt) {
    const a = await db(env, 'campaign/ask', { now });
    if (a.ask) await notify(env, askMessage(a.campaign, a.ask), now);
    return { asked: a.ask || 0 };
  }
  if (!force && (h < CR.from || h >= CR.to || m % CR.everyMinutes !== CR.atMinute)) return { skipped: 'heure' };
  // the looks left today, this one counted: the e-mails approved spread over them at random
  const ticksLeft = Math.max(1, Math.ceil((CR.to * 60 - (h * 60 + m)) / CR.everyMinutes));
  const r = await db(env, 'campaign/next', { now, max: max || undefined, ticksLeft });
  const c = r.campaign;
  if (r.finished) {
    await notify(env, { title: 'Campagne terminée', body: `${c.name} : ${r.counts.envoye} e-mail${r.counts.envoye > 1 ? 's' : ''} envoyé${r.counts.envoye > 1 ? 's' : ''}${r.counts.erreur ? `, ${r.counts.erreur} en erreur` : ''}.`, url: `/atelier/campagnes/${c.id}`, tag: `campagne-${c.id}` }, now);
    return { finished: c.id, counts: r.counts };
  }
  // the day's batch ready, nothing approved yet: the workshop told once a day (it approves, then it leaves)
  if (r.ask) await notify(env, askMessage(c, r.ask), now);
  if (!r.items?.length) return { idle: true, capped: !!r.capped, ask: r.ask || 0 };
  const ids = (list) => list.map((i) => r.items[i].clientId);
  try {
    const out = await sendCampaignBatch(env, r.items.map((x) => campaignMail(env, c, x)));
    await db(env, 'campaign/sent', { id: c.id, now, ok: ids(out.ok), failed: out.failed.map((f) => ({ clientId: r.items[f.index].clientId, error: f.error })) });
    return { campaign: c.id, sent: out.ok.length, failed: out.failed.length };
  } catch (err) {
    const part = err.partial || { ok: [], failed: [] };
    const done = new Set([...part.ok, ...part.failed.map((f) => f.index)]);
    const s = await db(env, 'campaign/sent', {
      id: c.id,
      now,
      ok: ids(part.ok),
      failed: part.failed.map((f) => ({ clientId: r.items[f.index].clientId, error: f.error })),
      back: r.items.filter((x, i) => !done.has(i)).map((x) => x.clientId),
      error: String(err.message || err).slice(0, 300),
    });
    if (s.paused) await notify(env, { title: 'Campagne en pause', body: `${c.name} : le service d’e-mails refuse les envois (${String(err.message || '').slice(0, 80)}). Ouvrez la campagne pour reprendre.`, url: `/atelier/campagnes/${c.id}`, tag: `campagne-${c.id}` }, now);
    return { campaign: c.id, error: String(err.message || err).slice(0, 200), sent: part.ok.length };
  }
}

/**
 * The last day of a promotion (booking/dernier-jour.js): once, from 9 o'clock, the workshop told on
 * its phone that the e-mails of the last day are ready to read, one by one. Nothing is sent to anyone.
 */
export async function lastDayTick(env, now = Date.now()) {
  if (!env.ATELIER) return {};
  const [h, m] = utcToZoned(now, R.timeZone).time.split(':').map(Number);
  if (h < CR.from || h >= 21 || m % CR.everyMinutes !== CR.atMinute) return {};
  const r = await db(env, 'lastday/ask', { now });
  if (!r.n) return {};
  await notify(env, { title: `Dernier jour ${r.off} : ${r.n} e-mail${r.n > 1 ? 's' : ''} à valider`, body: 'Un par personne, prêts à relire. Rien ne part sans vous.', url: '/atelier/dernier-jour', tag: 'dernier-jour' }, now);
  return { n: r.n, kept: r.kept, by: r.by };
}

/**
 * « Envoyer tout de suite » (1 December 2026): the campaign's e-mail to one person at once, its gift
 * card made, counted with the others (who received it, clicks). { ok, to } or { error, needName }
 */
export async function campaignSendNow(env, id, who, now = Date.now()) {
  const r = await db(env, 'campaign/now', { id, email: who.email, first: who.first, last: who.last, now });
  if (!r.ok) return r;
  const x = r.item;
  try {
    const out = await sendCampaignBatch(env, [campaignMail(env, r.campaign, x)]);
    await db(env, 'campaign/sent', { id, now, ok: out.ok.length ? [x.clientId] : [], failed: out.failed.map((f) => ({ clientId: x.clientId, error: f.error })) });
    return out.ok.length ? { ok: true, to: x.email, first: x.first } : { error: `Le service d’e-mails a refusé : ${String(out.failed[0]?.error || '').slice(0, 120)}` };
  } catch (err) {
    await db(env, 'campaign/sent', { id, now, failed: [{ clientId: x.clientId, error: String(err.message || err).slice(0, 200) }] });
    return { error: 'L’e-mail n’est pas parti (service d’e-mails indisponible) : réessayez dans un instant.' };
  }
}

/** /api/clic?c=&k=&t=&b=: a button of a campaign e-mail: the click noted (booking/store.js
 *  campaign/click), then the page it leads to (worked out by the server, never read from the link) */
async function campaignClick(req, env, url, now) {
  const p = url.searchParams;
  const ua = req.headers.get('user-agent') || '';
  const r = env.ATELIER
    ? await db(env, 'campaign/click', { id: p.get('c'), clientId: p.get('k'), token: p.get('t') || '', what: p.get('b') || '', bot: req.method !== 'GET' || !ua || BOTS.test(ua), now }).catch(() => null)
    : null;
  return new Response(null, { status: 302, headers: { location: r?.target || `${siteOf(env)}/reservation/`, 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'referrer-policy': 'no-referrer' } });
}

/**
 * /api/desinscription?c=&t=: a client's link to stop the offers of the campaigns. GET: a page that
 * asks (a link opened by a mail scanner never unsubscribes anyone); POST: done, from that page or
 * in one click from Gmail or Apple Mail (List-Unsubscribe-Post). ?on=1: the offers wanted again.
 */
async function campaignNews(req, env, url, now) {
  const c = url.searchParams.get('c') || '';
  const t = url.searchParams.get('t') || '';
  const form = req.method === 'POST' ? await req.formData().catch(() => null) : null;
  const on = (form?.get('on') ?? url.searchParams.get('on')) === '1';
  const shell = (title, text, extra = '', status = 200) =>
    new Response(
      `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title.replace(/[<>&"]/g, '')} — ${B.name}</title><body style="margin:0;background:#07080a;color:#f3f0ea;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;display:grid;place-items:center;min-height:100vh;padding:24px"><main style="max-width:480px;text-align:center"><p style="margin:0;color:#e3c27a;font-size:12px;letter-spacing:.28em;font-weight:700">${B.name.toUpperCase()}</p><h1 style="font-size:24px;margin:12px 0">${title.replace(/[<>&"]/g, '')}</h1><p style="color:#c7c3ba;line-height:1.55;margin:0 0 22px">${text.replace(/[<>&"]/g, '')}</p>${extra}<a href="${siteOf(env)}" style="display:inline-block;color:#e3c27a;text-decoration:none;padding:12px 4px">Retour au site</a></main></body></html>`,
      { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } }
    );
  const action = `${url.pathname}?${new URLSearchParams({ c, t })}`.replace(/&/g, '&amp;');
  const button = (label, value) => `<form method="post" action="${action}" style="margin:0 0 14px"><input type="hidden" name="on" value="${value}"><button style="background:#e3c27a;color:#0a0a0b;font-weight:700;border:0;padding:12px 20px;border-radius:999px;font-size:15px;cursor:pointer">${label}</button></form>`;
  if (!env.ATELIER) return shell('Indisponible', 'Réessayez dans un instant.', '', 503);
  if (req.method !== 'POST') {
    return on
      ? shell('Recevoir de nouveau nos offres ?', `Vous recevrez de nouveau, de temps en temps, les offres de ${B.name} réservées à nos clients.`, button('Oui, je veux les recevoir', '1'))
      : shell('Ne plus recevoir nos offres ?', `Vous ne recevrez plus les offres de ${B.name} par e-mail. Vos rendez-vous, devis et cartes cadeaux restent bien sûr valables, et leurs e-mails continueront d’arriver.`, button('Me désinscrire', '0'));
  }
  const r = await db(env, 'client/news', { id: c, token: t, off: !on, now });
  // the one-click of a mail client: an answer without a page
  if (!form?.has('on')) return new Response(null, { status: r.ok ? 200 : 400 });
  if (!r.ok) return shell('Lien non valable', r.error, '', 400);
  return on
    ? shell('C’est noté', 'Vous recevrez de nouveau nos offres. Merci pour votre fidélité !')
    : shell('Désinscription faite', 'C’est noté : vous ne recevrez plus nos offres par e-mail.', `<p style="margin:0 0 6px"><a href="${action}&amp;on=1" style="color:#e3c27a">Finalement, je veux les recevoir</a></p>`);
}

/**
 * The lettre d'information of the site (16 December 2026), double opt-in:
 *   POST /api/lettre             the form of /actualites/ (email, a trap field): an e-mail asks to confirm;
 *   GET  /api/lettre/confirmer   its link: a page with a button (a link opened by a mail scanner
 *                                subscribes no one);
 *   POST /api/lettre/confirmer   the button: the address in the client file, the offers on.
 * The campaigns of the workshop then go to that address too; each one has its link to stop them
 * (/api/desinscription). Answers: a short page in the site's look, or JSON when asked for.
 */
async function lettre(req, env, url, now) {
  const site = siteOf(env);
  const wantsJson = /application\/json/.test(req.headers.get('accept') || '');
  const clean = (t) => String(t).replace(/[<>&"]/g, '');
  const page = (title, text, extra = '', status = 200) =>
    wantsJson
      ? json({ ok: status < 400, title, text }, status, cors(req, env))
      : new Response(
          `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${clean(title)} — ${B.name}</title><body style="margin:0;background:#07080a;color:#f3f0ea;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;display:grid;place-items:center;min-height:100vh;padding:24px"><main style="max-width:480px;text-align:center"><p style="margin:0;color:#e3c27a;font-size:12px;letter-spacing:.28em;font-weight:700">${B.name.toUpperCase()}</p><h1 style="font-size:24px;margin:12px 0">${clean(title)}</h1><p style="color:#c7c3ba;line-height:1.55;margin:0 0 22px">${clean(text)}</p>${extra}<a href="${site}/actualites/" style="display:inline-block;color:#e3c27a;text-decoration:none;padding:12px 4px">Retour au site</a></main></body></html>`,
          { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } }
        );
  if (!env.ATELIER) return page('Indisponible', 'Réessayez dans un instant.', '', 503);
  const form = req.method === 'POST' ? await req.formData().catch(() => null) : null;
  // the link of the e-mail, then its button
  if (url.pathname === '/api/lettre/confirmer') {
    const e = url.searchParams.get('e') || '';
    const t = url.searchParams.get('t') || '';
    if (req.method !== 'POST') {
      const action = `${url.pathname}?${new URLSearchParams({ e, t })}`.replace(/&/g, '&amp;');
      return page('Confirmer votre inscription ?', `Vous recevrez la lettre d’information de ${B.name} à l’adresse ${e} : les nouveautés et les offres de l’atelier, quelques fois par an.`, `<form method="post" action="${action}" style="margin:0 0 14px"><button style="background:#e3c27a;color:#0a0a0b;font-weight:700;border:0;padding:12px 20px;border-radius:999px;font-size:15px;cursor:pointer">Confirmer mon inscription</button></form>`);
    }
    const r = await db(env, 'lettre/confirm', { email: e, token: t, now });
    if (!r.ok) return page('Lien non valable', r.error, '', 400);
    if (!r.again) await notify(env, { title: 'Nouvel inscrit à la lettre d’information', body: `${e} recevra désormais vos campagnes e-mail.`, url: '/atelier/clients', tag: 'lettre' }, now).catch(() => {});
    const off = `/api/desinscription?${new URLSearchParams({ c: String(r.id), t: r.token })}`.replace(/&/g, '&amp;');
    return page('Inscription confirmée', `Merci ! Vous recevrez la lettre d’information de ${B.name}. Chaque lettre comporte un lien pour vous désinscrire en un clic.`, `<p style="margin:0 0 6px;font-size:13px"><a href="${off}" style="color:#9d9a92">Finalement, ne pas la recevoir</a></p>`);
  }
  // the sign-up: the trap field filled (a robot), nothing done but the same answer
  const email = String(form?.get('email') || '').trim();
  const done = () => page('Vérifiez votre boîte e-mail', `Si l’adresse ${email} est valable, un e-mail vient de vous être envoyé : cliquez sur son bouton pour confirmer votre inscription (pensez à regarder dans les indésirables).`);
  if (req.method !== 'POST' || !form) return new Response(null, { status: 302, headers: { location: `${site}/actualites/#lettre` } });
  if (form.get('_gotcha')) return done();
  // from another site: nothing done
  if (!cors(req, env)['access-control-allow-origin']) return page('Inscription refusée', 'Inscrivez-vous depuis le site de l’atelier.', '', 403);
  if (!EMAIL.test(email) || email.length > 120) return page('Adresse non valable', 'Vérifiez l’adresse e-mail saisie, puis réessayez.', '', 400);
  if (env.MAIL_CLIENTS !== '1' || !env.RESEND_API_KEY) return page('Inscription indisponible', `Les inscriptions reprennent bientôt : réessayez dans quelques jours, ou écrivez-nous à ${B.email}.`, '', 503);
  const r = await db(env, 'lettre/ask', { email, now });
  if (r.error) return page('Adresse non valable', r.error, '', 400);
  // (already subscribed, or an e-mail sent a moment ago: the same answer, nothing sent; who is on the
  // list is never told)
  if (r.full) return page('Inscription indisponible', 'Trop d’inscriptions aujourd’hui : réessayez demain.', '', 429);
  if (r.send) {
    const link = `${url.origin}/api/lettre/confirmer?${new URLSearchParams({ e: r.email, t: r.send })}`;
    try {
      await sendLettreConfirm(env, { email: r.email, url: link });
    } catch (err) {
      console.error('[lettre]', err.message);
      return page('E-mail non envoyé', 'L’e-mail de confirmation n’est pas parti : réessayez dans un instant.', '', 502);
    }
  }
  return done();
}

/** GET (or POST, one-click unsubscribe) /api/premium/offres?n=&t=&off=1|on=1: the members' offers by
 *  e-mail, off or back on; a short page in the site's look */
async function premiumNews(req, env, url, now) {
  const on = url.searchParams.get('on') === '1';
  const r = env.ATELIER ? await db(env, 'member/news', { number: url.searchParams.get('n') || '', t: url.searchParams.get('t') || '', on, now }) : { ok: false, error: 'Indisponible.' };
  if (req.method === 'POST') return new Response(null, { status: r.ok ? 200 : 400 });
  const again = `${url.pathname}?${new URLSearchParams({ n: url.searchParams.get('n') || '', t: url.searchParams.get('t') || '', [on ? 'off' : 'on']: '1' })}`;
  const text = !r.ok ? r.error : on ? 'C’est noté : vous recevrez de nouveau nos offres réservées aux membres.' : 'C’est noté : vous ne recevrez plus nos offres réservées aux membres. Votre carte et ses avantages restent bien sûr valables.';
  return new Response(
    `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>SOLAR CAR Premium</title><body style="margin:0;background:#07080a;color:#f3f0ea;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;display:grid;place-items:center;min-height:100vh;padding:24px"><main style="max-width:480px;text-align:center"><p style="margin:0;color:#e3c27a;font-size:12px;letter-spacing:.28em;font-weight:700">SOLAR CAR PREMIUM</p><h1 style="font-size:24px;margin:12px 0">${r.ok ? (on ? 'Offres réactivées' : 'Désinscription faite') : 'Lien non valable'}</h1><p style="color:#c7c3ba;line-height:1.55;margin:0 0 22px">${text.replace(/[<>&"]/g, '')}</p>${r.ok ? `<p style="margin:0 0 18px"><a href="${again.replace(/&/g, '&amp;')}" style="color:#e3c27a">${on ? 'Finalement, ne plus les recevoir' : 'Finalement, je veux les recevoir'}</a></p>` : ''}<a href="${siteOf(env)}" style="display:inline-block;background:#e3c27a;color:#0a0a0b;font-weight:700;text-decoration:none;padding:12px 20px;border-radius:999px">Retour au site</a></main></body></html>`,
    { status: r.ok ? 200 : 400, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } }
  );
}

/**
 * Every morning (cron of booking/wrangler.toml): the members' appointments of the day count for
 * their levels (countLevels), the gift cards whose day has come go to their recipient (and the
 * buyer is told), the Premium cards ending within a fortnight get their reminder. Nothing is sent until the client e-mails are switched on (MAIL_CLIENTS "1").
 */
/** the morning: a notification for the quotes newly « à relancer » (sent, no news for 7 days):
 *  the workshop sends the follow-up itself, from the list (« Voir la relance », « Envoyer ») */
export async function remindQuotes(env, now = Date.now()) {
  if (!env.ATELIER) return { told: 0 };
  const { quotes } = await db(env, 'quotes/remind-due', { now });
  if (!quotes.length) return { told: 0 };
  const names = quotes.map((q) => q.who || `devis n°${q.id}`);
  await notify(env, { title: quotes.length > 1 ? `${quotes.length} devis à relancer` : 'Un devis à relancer', body: `${names.slice(0, 4).join(', ')}${names.length > 4 ? '…' : ''} : sans nouvelles depuis une semaine. Relance prête, à envoyer d’un clic.`, url: '/atelier/devis?statut=relancer', tag: 'relance' }, now);
  return { told: quotes.length };
}

/** every minute: the gift cards whose day and time have come, e-mailed to their recipient (once
 *  each), then a word to the buyer */
export async function sendDueGifts(env, now = Date.now()) {
  const out = { gifts: 0 };
  if (!env.ATELIER || env.MAIL_CLIENTS !== '1' || !env.RESEND_API_KEY) return out;
  for (const g of (await db(env, 'gifts/due', { now })).gifts) {
    try {
      const card = (await db(env, 'gift/public', { code: g.code, t: g.token, now })).card;
      await sendGiftRecipient(env, g, card);
      await db(env, 'gift/sent', { code: g.code, now });
      out.gifts++;
      if (g.buyer_email) await sendGiftDelivered(env, g).catch((err) => console.error('[mail] gift delivered', err.message));
    } catch (err) {
      console.error('[mail] gift', g.code, err.message);
    }
  }
  return out;
}

export async function morningMails(env, now = Date.now()) {
  const out = { reminders: 0 };
  if (!env.ATELIER) return out;
  out.relances = await remindQuotes(env, now).catch((err) => (console.error('[relance]', err.message), null));
  // the members' appointments of the day: their levels (the e-mail only when switched on)
  out.levels = await countLevels(env, now).catch((err) => (console.error('[niveaux]', err.message), null));
  if (env.MAIL_CLIENTS !== '1' || !env.RESEND_API_KEY) return { ...out, off: true };
  for (const m of (await db(env, 'members/expiring', { now, days: P.remindDays })).members) {
    try {
      const pub = (await db(env, 'member/public', { number: m.number, t: m.token, now, today: today(now) })).member;
      await sendPremiumReminder(env, { ...pub, first: m.first, email: m.email });
      await db(env, 'member/reminded', { number: m.number, now });
      out.reminders++;
    } catch (err) {
      console.error('[mail] premium reminder', m.number, err.message);
    }
  }
  return out;
}

export default {
  /** the replies to the quote discussions (docs/RESERVATION.md, « Discussions ») */
  async email(message, env) {
    await quoteMail(message, env).catch((err) => {
      console.error('[mail] in', err.message);
      message.setReject('Erreur temporaire : réessayez plus tard.');
    });
  },

  /** Tuesdays: the photo of the week on the Google Business Profile; every day: the reminders and
   *  news of the clients; the 1st of each month: the statistics e-mail of the month that just ended */
  async scheduled(controller, env, ctx) {
    if (controller.cron === FICHE_CRON) {
      ctx.waitUntil(runFiche(env, controller.scheduledTime).then((r) => console.log('[fiche] weekly', JSON.stringify(r))).catch((err) => console.error('[fiche] weekly', err)));
      return;
    }
    // every hour: the deposit links due this morning sent, the ones unpaid 24 h after freed
    if (controller.cron === PLANNED_CRON) {
      if (!env.ATELIER) return;
      const t = controller.scheduledTime;
      ctx.waitUntil(gmailSync(env, t, { force: true, maxOpen: 4 }).then((r) => r.imported && console.log('[gmail] minute', JSON.stringify(r))).catch((err) => console.error('[gmail] minute', err)));
      // the agenda's copy in the database (booking/calendar-cache.js)
      ctx.waitUntil(calendarSync(env, t).then((r) => (r.put || r.removed) && console.log('[agenda] minute', JSON.stringify(r))).catch((err) => console.error('[agenda] minute', err.message)));
      // the gift cards whose day and time have come (the time chosen by the buyer, to the minute)
      ctx.waitUntil(sendDueGifts(env, t).then((r) => r.gifts && console.log('[mail] gifts', JSON.stringify(r))).catch((err) => console.error('[mail] gifts', err)));
      // the e-mails planned by the workshop for this minute (« Demander l’acompte » of an appointment)
      ctx.waitUntil(sendPlannedMails(env, t).then((r) => r.sent + r.failed + r.dropped && console.log('[mail] planned', JSON.stringify(r))).catch((err) => console.error('[mail] planned', err)));
      // the campaign going on: a few e-mails every 10 minutes in the daytime (content/campaigns.js)
      ctx.waitUntil(campaignTick(env, t).then((r) => (r.sent || r.failed || r.finished || r.error || r.asked) && console.log('[campagne]', JSON.stringify(r))).catch((err) => console.error('[campagne]', err)));
      ctx.waitUntil(lastDayTick(env, t).then((r) => r.n && console.log('[dernier jour]', JSON.stringify(r))).catch((err) => console.error('[dernier jour]', err)));
      if (new Date(t).getUTCMinutes() === 23) ctx.waitUntil(plannedDeposits(env, t).then((r) => r.sent + r.freed && console.log('[deposit] planned', JSON.stringify(r))).catch((err) => console.error('[deposit] planned', err)));
      // the notifications of the clients' app: reminders, documents, vouchers, then the queue
      ctx.waitUntil(pushJobs(env, t).then((r) => Object.keys(r).length && console.log('[appli push]', JSON.stringify(r))).catch((err) => console.error('[appli push]', err)));
      // the deposits by transfer not arrived in time: said to the workshop (14 December 2026)
      if (new Date(t).getUTCMinutes() === 23) ctx.waitUntil(transferAlerts(env, t).then((n) => n && console.log('[virement] alertes', n)).catch((err) => console.error('[virement] alertes', err)));
      return;
    }
    if (controller.cron === '0 16 * * *') {
      // the clients' e-mails, and the quotes' e-mails in Gmail (even on a day the space is not opened)
      ctx.waitUntil(
        Promise.all([
          dailyMails(env, controller.scheduledTime).then((r) => console.log('[mail] daily', JSON.stringify(r))).catch((err) => console.error('[mail] daily', err)),
          gmailSync(env, controller.scheduledTime, { force: true }).catch((err) => console.error('[gmail] daily', err)),
          // the pages changed today or yesterday, told to Bing and the other IndexNow engines
          indexNow(env, controller.scheduledTime).then((r) => console.log('[indexnow] daily', JSON.stringify(r))).catch((err) => console.error('[indexnow] daily', err)),
        ])
      );
      return;
    }
    // every morning at 7:00 UTC: the Premium reminders (the gift cards go every minute); the 1st of
    // the month, the statistics e-mail too (one cron for both: booking/wrangler.toml)
    if (controller.cron === '0 7 * * *') ctx.waitUntil(morningMails(env, controller.scheduledTime).then((r) => console.log('[mail] morning', JSON.stringify(r))).catch((err) => console.error('[mail] morning', err)));
    // « Ma société »: the month's Stripe fees (the 1st), the regular expenses of the day, then the
    // deadlines, the stock and the day said on the workshop's devices (booking/gestion-jobs.js);
    // the backup of the 1st goes after, the fees in it
    const morning = controller.cron === '0 7 * * *' && env.ATELIER ? gestionMorning(env, controller.scheduledTime).then((r) => Object.keys(r).length && console.log('[gestion] matin', JSON.stringify(r))).catch((err) => console.error('[gestion] matin', err)) : null;
    if (morning) ctx.waitUntil(morning);
    // the 1st of the month: the book of receipts of the month past and a backup, e-mailed
    if (controller.cron === '0 7 * * *' && new Date(controller.scheduledTime).getUTCDate() === 1 && env.ATELIER) ctx.waitUntil(morning.then(() => monthlyBackup(env, controller.scheduledTime)).then((r) => console.log('[backup] monthly', JSON.stringify(r))).catch((err) => console.error('[backup] monthly', err)));
    if (controller.cron !== '0 7 * * *' || new Date(controller.scheduledTime).getUTCDate() === 1) ctx.waitUntil(sendMonthly(env, controller.scheduledTime).then((r) => console.log('[stats] monthly', JSON.stringify(r))).catch((err) => console.error('[stats] monthly', err)));
  },

  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const now = Date.now();
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req, env) });
    // the database moved to another region (booking/move.js): its steps, only with the key given
    // to the deployment that does it (no key: this address does not exist)
    if (url.pathname === '/api/deplacer' && req.method === 'POST') {
      if (!env.MOVE_KEY || req.headers.get('x-move-key') !== env.MOVE_KEY) return new Response('Not found', { status: 404 });
      const b = await req.json().catch(() => ({}));
      const to = 'eu';
      const call = async (base, path, body) => {
        const t0 = Date.now();
        const r = await atelierStub(env, base).fetch(`https://atelier/${path}`, { method: 'POST', body: JSON.stringify(body || {}) });
        const text = await r.text();
        let out;
        try {
          out = JSON.parse(text);
        } catch {
          out = { status: r.status, text: text.slice(0, 300) };
        }
        return { ...out, ms: Date.now() - t0 };
      };
      let out = { ok: false, error: 'Étape inconnue.' };
      if (b.do === 'state') out = { worker: req.cf?.colo, old: { where: await call('', 'where'), ...(await call('', 'move/census')) }, new: { where: await call(to, 'where'), ...(await call(to, 'move/census')) } };
      else if (b.do === 'plan') out = await call(b.base === 'new' ? to : '', 'move/plan');
      else if (['start', 'step', 'finish', 'abort'].includes(b.do)) out = await call('', `move/${b.do}`, { ...b, to });
      return new Response(JSON.stringify(out), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
    }
    try {
      if (url.pathname.startsWith('/api/appli/')) return await appApi(req, env, url, now);
      if (req.method === 'GET' && url.pathname === '/api/slots') return await slots(req, env, url, now);
      if (req.method === 'POST' && url.pathname === '/api/checkout') return await checkout(req, env, now);
      if (req.method === 'POST' && url.pathname === '/api/checkout/annule') return await checkoutLeft(req, env);
      if (req.method === 'POST' && url.pathname === '/api/stripe-webhook') return await webhook(req, env);
      if (req.method === 'GET' && url.pathname === '/api/booking') return await booking(req, env, url);
      if (req.method === 'GET' && (url.pathname === '/api/code' || url.pathname === '/api/referral')) return await codeCheck(req, env, url, now);
      if (req.method === 'GET' && url.pathname === '/api/promo') return await promoBand(req, env, url, now);
      if (req.method === 'POST' && url.pathname === '/api/demande') return await quoteRequest(req, env, now, ctx);
      // the gift card and SOLAR CAR Premium (content/offers.js, docs/CARTES.md)
      if (req.method === 'POST' && url.pathname === '/api/cadeau/checkout') return await giftCheckout(req, env, now);
      if (req.method === 'GET' && url.pathname === '/api/cadeau') return await giftGet(req, env, url, now);
      if (req.method === 'POST' && url.pathname === '/api/premium/checkout') return await premiumCheckout(req, env, now);
      if (req.method === 'GET' && url.pathname === '/api/premium') return await premiumGet(req, env, url, now);
      if (req.method === 'POST' && url.pathname === '/api/premium/lien') return await premiumLink(req, env, now);
      if (req.method === 'POST' && url.pathname === '/api/premium/connexion') return await premiumSignIn(req, env, now);
      if ((req.method === 'GET' || req.method === 'POST') && url.pathname === '/api/premium/offres') return await premiumNews(req, env, url, now);
      if ((req.method === 'GET' || req.method === 'POST') && url.pathname === '/api/desinscription') return await campaignNews(req, env, url, now);
      if ((req.method === 'GET' || req.method === 'POST') && (url.pathname === '/api/lettre' || url.pathname === '/api/lettre/confirmer')) return await lettre(req, env, url, now);
      if ((req.method === 'GET' || req.method === 'HEAD') && url.pathname === '/api/clic') return await campaignClick(req, env, url, now);
      // the client accepts a quote (www.solarcar37.fr/devis/): what it is, then « J'accepte »
      if (url.pathname === '/api/devis' && req.method === 'GET') return await quotePublic(req, env, url, now);
      // the quote as a PDF, from its page (« Télécharger », « Imprimer »)
      if (url.pathname === '/api/devis/pdf' && req.method === 'GET') {
        const pdf = env.ATELIER ? await sentQuotePdf(env, url.searchParams.get('n'), url.searchParams.get('t')).catch((err) => (console.error('[devis] pdf', err?.message || err), null)) : null;
        if (!pdf) return new Response('Ce lien de devis n’est pas valable, ou le devis n’est pas encore prêt : répondez à notre e-mail, nous vous le renvoyons.', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
        const file = `Devis ${pdf.number} - ${B.name}.pdf`;
        return new Response(pdf.bytes, { headers: { 'content-type': 'application/pdf', 'content-disposition': `${url.searchParams.get('inline') === '1' ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(file)}`, 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex', 'x-content-type-options': 'nosniff' } });
      }
      if (url.pathname === '/api/paiement/merci' && req.method === 'GET')
        return new Response(`<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Merci — ${B.name}</title><body style="margin:0;background:#07080a;color:#f3f0ea;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;display:grid;place-items:center;min-height:100vh;padding:24px"><main style="max-width:460px;text-align:center"><p style="font-size:44px;margin:0">✓</p><h1 style="font-size:24px;margin:8px 0 12px">Merci, votre acompte est bien reçu</h1><p style="color:#c7c3ba;line-height:1.55;margin:0 0 20px">Le reçu Stripe arrive par e-mail. À bientôt à l’atelier ${B.name} !</p><a href="${String(env.SITE_URL || B.siteUrl)}" style="display:inline-block;background:#e3c27a;color:#0a0a0b;font-weight:700;text-decoration:none;padding:12px 20px;border-radius:999px">Retour au site</a></main></body></html>`, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
      if (url.pathname === '/api/devis/accepter' && req.method === 'POST') return await quoteAccept(req, env, now);
      // a quote accepted online: the client chooses its slot and pays the deposit
      if (url.pathname === '/api/devis/creneaux' && req.method === 'GET') return await quoteSlots(req, env, url, now);
      if (url.pathname === '/api/devis/reserver' && req.method === 'POST') return await quoteBook(req, env, now);
      if (url.pathname === '/api/devis/prix' && req.method === 'POST') return await quotePrice(req, env, now);
      if (url.pathname === '/atelier' || url.pathname.startsWith('/atelier/')) {
        // the workshop's space lives on its own address only (its protections are set there): from
        // the technical address (workers.dev), a GET goes there, anything else is refused
        if (url.hostname.endsWith('.workers.dev')) {
          // except the logo and the icons: every e-mail shows the logo from this address
          // (R.api/atelier/logo.png), and a mail app's image robot (Gmail's proxy…) does not
          // always follow a redirect, nor pass the checks of the domain (Browser Integrity Check)
          if ((req.method === 'GET' || req.method === 'HEAD') && BRAND_ASSET.test(url.pathname)) return await atelier(req, env, url, now);
          if (req.method !== 'GET') return new Response('Utilisez https://atelier.solarcar37.fr', { status: 403 });
          return Response.redirect(`https://atelier.solarcar37.fr${url.pathname}${url.search}`, 301);
        }
        return await atelier(req, env, url, now);
      }
      // the partners' own space (booking/pro-space.js)
      if (url.pathname === '/pro' || url.pathname.startsWith('/pro/')) return await proSpace(req, env, url, now);
      // atelier.solarcar37.fr: the workshop's space only (its address bar shows /atelier…)
      if (url.hostname.startsWith('atelier.') && !/^\/(stats|api|fiche-google)(\/|$)/.test(url.pathname)) return new Response(null, { status: 302, headers: { location: '/atelier' } });
      // the first referral page: now in the workshop's space
      if (url.pathname === '/parrainage') return new Response(null, { status: 302, headers: { location: '/atelier/codes' } });
      if (req.method === 'POST' && url.pathname === '/api/stats') return await collect(req, env, ctx, now);
      if (req.method === 'GET' && url.pathname === '/stats') return await statsPage(req, env, url, now);
      if (url.pathname === '/stats/bilan' && (req.method === 'GET' || req.method === 'POST')) return await statsKeyed(req, env, url, () => monthRoute(req, env, url, now));
      if (req.method === 'GET' && url.pathname.startsWith('/stats/f/')) return await font(url.pathname.slice(9));
      if (url.pathname.startsWith('/fiche-google')) {
        const r = await ficheRoute(req, env, url, now);
        if (r) return r;
      }
      return json({ error: 'not found' }, 404, cors(req, env));
    } catch (err) {
      console.error(err);
      return json({ error: 'Le service de réservation ne répond pas pour le moment. Réessayez dans un instant ou appelez l’atelier.' }, 502, cors(req, env));
    }
  },
};
