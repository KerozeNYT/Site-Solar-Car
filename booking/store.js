/**
 * The workshop's database (docs/ATELIER.md): one Durable Object (`Atelier`) with its own SQLite
 * storage, read and written by the booking server and the workshop's space (/atelier).
 *
 *   codes       referral codes: one per client, a fixed amount off, once (booking/worker.js)
 *   promos      promotion codes made by the workshop (NOEL…): a percentage or an amount, dates,
 *               services, how many uses (0 = no limit)
 *   banners     the bands at the top of the site: text, code, look, dates
 *   settings    what was seeded, and the like
 *   clients     the client file: from each online booking, each quote request, or added by hand
 *   bookings    the online bookings (paid), with their client
 *   requests    the quote requests sent from the site's form
 *   logins      the one-time codes e-mailed to sign in to the workshop's space
 *   links       the appointments taken by the workshop (on the phone): the payment link sent to
 *               the client, waiting, paid, expired or cancelled
 *   push_subs   the workshop's devices that receive its notifications (booking/push.js)
 *   gifts       the gift cards (content/offers.js): amount, balance, recipient, delivery, uses
 *   gift_holds  the part of a card set aside while its holder pays the rest on Stripe
 *   members     SOLAR CAR Premium: one row a person (e-mail), renewals extend it; tiers and gifts
 *   member_payments  each payment of a membership (once each: Stripe may notify twice)
 *
 * Each call is one request to the object, run on its own: a code checked and used, a client found
 * or added, can never be done twice at the same time.
 */
import { listAllEvents, spanOf, versionOf } from './google.js';
import { CAL_BACK, CAL_AHEAD } from './calendar-span.js';
import { flagsOf, mover, reopen, give, receive } from './move.js';
import { bookingRules as R, referralCode, howHeardText, CANALS, quoteDeposit, formatEuros } from '../content/booking.js';
import { promoSeeds, bannerSeeds } from '../content/promos.js';
import { campaignSeeds, blankCampaign, campaignRules as CR } from '../content/campaigns.js';
import { business as B, services as SERVICES } from '../content/site.js';
import { zonedToUtc, addDays, utcToZoned } from './schedule.js';
import { giftCard as G, premium as P, tierOf, nextTier, isGiftCode, isPremiumCode, GIFT_PREFIX, PREMIUM_PREFIX, giftTime, giftAmount } from '../content/offers.js';
import { sendQuoteMails, sendToClient, notifyWorkshop, quoteSubject, slotText, niceName, sendClientMessage } from './mail.js';
import { WRITE_MODELS, writeButton, WRITE_MAX, blockedType, sizeText, fileName } from './write.js';
import { parseMail, freshText, htmlToText, bytesOf } from './mime.js';
import { readTable } from './xlsx.js';
import { rowToClient, guessField, fieldOk, norm, plateKey, phoneKey } from './client-import.js';
// the clients' app (www.solarcar37.fr/appli/): its accounts, codes, sessions and welcome voucher
import { appSchema, appRoute } from './appli-store.js';
import { gestionSchema, gestionRoute, expenseFile, seedGestion } from './gestion-store.js';
import { lastDaySchema, lastDayRoute, lastDayOffer } from './dernier-jour.js';
import { codeAmount, codeKept } from './codes.js';
import { premier } from './cheque.js';

/** how an appointment taken by the workshop was taken (content/booking.js, CANALS) */
const TAKEN = CANALS;

// no 0/O, 1/I: easy to read out and to type
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const DAY = 86400000;
const KEEP_CLIENTS_DAYS = 3 * 365; // CNIL: 3 years after the last contact

/** JEAN-7K2QX: the first name (letters only, without accents) and 5 random characters */
export function newCode(firstName) {
  const name =
    String(firstName || '')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toUpperCase()
      .replace(/[^A-Z]/g, '')
      .slice(0, 10) || 'SOLAR';
  const bytes = crypto.getRandomValues(new Uint8Array(5));
  return `${name}-${[...bytes].map((b) => ALPHABET[b % 32]).join('')}`;
}

/** a day in Paris → its first and last instant */
export const dayStart = (date) => zonedToUtc(date, '00:00', R.timeZone);
export const dayEnd = (date) => zonedToUtc(addDays(date, 1), '00:00', R.timeZone) - 1;
/** the end (23:59:59, Paris) of the same day `months` months after `ms` (31 January + 1 → 28/29 February) */
export function monthsAfter(ms, months) {
  const [y, m, d] = utcToZoned(ms, R.timeZone).date.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1 + months, 1));
  const last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate();
  return dayEnd(`${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-${String(Math.min(d, last)).padStart(2, '0')}`);
}
/** CADEAU-7K2Q-X9M4, PREMIUM-7K2Q-X9M4: 8 random characters, easy to read out */
export function cardCode(prefix) {
  const c = [...crypto.getRandomValues(new Uint8Array(8))].map((b) => ALPHABET[b % 32]).join('');
  return `${prefix}-${c.slice(0, 4)}-${c.slice(4)}`;
}
/** « j***@gmail.com » */
export const maskEmail = (e) => String(e || '').replace(/^(.)[^@]*(@.*)$/, '$1***$2');
const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
/** the ways of payment taken at the workshop (by hand, in the space): the ones that can be taken back */
const MANUAL_PAY = ['tpe', 'especes', 'virement', 'cheque'];
/** a payment by hand counted twice on a booking now paid beyond its total: the copies taken off,
 *  the latest first, while it stays overpaid. Returns the payments left, the total paid, the ones
 *  taken off (25 November 2026: cash counted twice) */
export function withoutDoubles(row) {
  let pays = [];
  try {
    pays = JSON.parse(row.payments || '[]');
  } catch {
    return null;
  }
  let paid = round2(row.paid);
  const off = [];
  for (let i = pays.length - 1; i > 0 && paid > round2(row.total) + 0.01; i--) {
    const p = pays[i];
    if (!MANUAL_PAY.includes(p.how)) continue;
    const twin = pays.slice(0, i).some((q) => q.how === p.how && round2(q.amount) === round2(p.amount) && Math.abs((Number(p.at) || 0) - (Number(q.at) || 0)) < 24 * 3600000);
    if (!twin) continue;
    off.push(...pays.splice(i, 1));
    paid = round2(paid - p.amount);
  }
  return off.length ? { pays, paid, off } : null;
}
/** a professional's formulas: 'both' (the default), 'revente' (its own −10 % code), 'apport'
 *  (the code it gives its clients: −5 % for them, 5 % credited to it) or 'none' (a company that
 *  brings its own car and is invoiced: the public price, no code, no partner space) */
export const hasPlan = (pro, k) => (pro?.plans || 'both') === 'both' || pro?.plans === k;
const addMonths = (ms, n) => {
  const d = new Date(ms);
  d.setUTCMonth(d.getUTCMonth() + n);
  return d.getTime();
};
const jsonList = (s) => {
  try {
    const v = JSON.parse(s || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
};

// Where the database runs. The first instance was made in the United States (Ashburn: the first
// request to it came from there), 95 ms from the workshop (Paris) for every read. The one of Europe
// ('eu': kept in the European Union, placed in western Europe: Frankfurt, 17 ms, the nearest place
// that hosts such a database, measured from Paris on 26 November 2026) takes its copy
// (booking/move.js). env.ATELIER_BASE names the one in use; while it is not set, an instance that
// answers « moved » (410) is followed once and remembered.
let movedTo = '';
export function atelierStub(env, base) {
  const b = base ?? (env.ATELIER_BASE || movedTo || '');
  if (b === 'eu') {
    const ns = env.ATELIER.jurisdiction('eu');
    return ns.get(ns.idFromName('solarcar37'), { locationHint: 'weur' });
  }
  return env.ATELIER.get(env.ATELIER.idFromName('solarcar37'));
}
/** a raw request to the database (files, multipart): booking/atelier.js; its body can be sent twice
 *  (text, bytes, a form: never a stream) */
export async function atelierFetch(env, path, init) {
  const url = `https://atelier/${path}`;
  let res = await atelierStub(env).fetch(url, init);
  const to = res.status === 410 ? res.headers.get('x-moved') : '';
  if (to && !env.ATELIER_BASE && to !== movedTo) {
    movedTo = to;
    res = await atelierStub(env).fetch(url, init);
  }
  return res;
}
/** one call to the database: POST /<path> with a JSON body, answered in JSON */
async function call(env, path, body) {
  const res = await atelierFetch(env, path, { method: 'POST', body: JSON.stringify(body) });
  if (!res.ok) throw new Error(`atelier ${path} ${res.status} ${(await res.text()).slice(0, 200)}`);
  return res.json();
}
// The requests asked for together (a page reading five things at once: Promise.all) leave in one
// journey to the database, in their order, each with its own answer or error (26 November 2026:
// a journey is 17 to 95 ms, a page made several). The ones handled apart by the database (files,
// forms with photos, e-mails: Atelier.handle) always travel alone.
// the message of Louis Trinquier's quote (n°27), written for his request (see the constructor)
const LOUIS_27 = `Bonjour Louis,

Merci pour votre message ! 😊 Pour votre Audi A4 break, la teinte complète, c’est-à-dire toutes les vitres latérales et la lunette arrière (hors pare-brise), est à **330 €**.

Nous posons un film nanocéramique Beluga, qui garde la chaleur dehors quelle que soit la teinte et bloque plus de 99 % des UV ; il est **garanti à vie**. Côté teintes, vous avez le choix entre 5 % (le plus foncé), 15 %, 25 %, 35 %, 50 % et 70 % (le plus clair) : le pourcentage, c’est la lumière qui passe. À l’avant, la loi impose d’en laisser passer au moins 70 %, film compris : nous en parlerons ensemble pour trouver le bon rendu.

Comptez environ **2 h à l’atelier**. Le devis est joint, valable un mois : vous choisissez votre créneau en ligne avec le bouton ci-dessous (un après-midi si vous préférez), avec un acompte de **99 €** ; le solde se règle sur place, le jour du rendez-vous.

Au plaisir de vous accueillir à l’atelier !

Bien cordialement,

Nicolas MALAGA
SOLAR CAR 37
06 12 04 57 00`;
const ALONE = /^(quote\/(submit|reply|accept)|mail\/in|rdv\/file|pro\/logo|file\/raw|clients\/import\/parse|where|move\/|batch|cal\/refresh)/;
const waiting = new WeakMap();
export function db(env, path, body = {}) {
  if (ALONE.test(path) || !env || typeof env !== 'object') return call(env, path, body);
  return new Promise((ok, ko) => {
    let q = waiting.get(env);
    if (!q) {
      waiting.set(env, (q = []));
      queueMicrotask(() => {
        waiting.delete(env);
        leave(env, q);
      });
    }
    q.push({ path, body, ok, ko });
  });
}
async function leave(env, q) {
  if (q.length === 1) return call(env, q[0].path, q[0].body).then(q[0].ok, q[0].ko);
  try {
    const out = await call(env, 'batch', { calls: q.map((c) => [c.path, c.body]) });
    q.forEach((c, i) => (out[i] && 'v' in out[i] ? c.ok(out[i].v) : c.ko(new Error(`atelier ${c.path} ${out[i]?.e || 'sans réponse'}`))));
  } catch (err) {
    q.forEach((c) => c.ko(err));
  }
}

// ---------------------------------------------------------------- shortcuts used by the server
/** the referral code of a client (the same one for the same origin: a booking, a client's card) */
export const referralFor = (env, { owner, email = '', origin, clientId = 0 }, now = Date.now()) => db(env, 'code/create', { owner, email, origin, clientId, now });
/** a code typed on the booking page: a promotion or a referral code; { ok, kind, … } or { ok: false, error } */
export const checkCode = (env, code, now = Date.now()) => db(env, 'code/check', { code: referralCode(code), now });
/** a referral code used (once); the same booking again is fine */
export const redeemReferral = (env, code, { by, ref, where }, now = Date.now()) => db(env, 'code/redeem', { code: referralCode(code), by, ref, where, now });
/** the band of the site, when one is on now */
export const publicBanner = (env, now = Date.now()) => db(env, 'banner/public', { now });

const clip = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
/** « papier-N »: a certificate made without an appointment (its number), else 0 */
/** the column of a certificate: the tint (''), the tinted lights, the headlights under a PPF */
const certColumn = (kind) => ({ feux: 'cert_feux', phares: 'cert_phares' })[kind] || 'cert';
const paperId = (session) => Number(/^papier-(\d+)$/.exec(String(session || ''))?.[1]) || 0;
/** a text of several paragraphs: its line breaks kept */
const longText = (v, n) => String(v ?? '').replace(/\r\n?/g, '\n').replace(/[ \t]+\n/g, '\n').trim().slice(0, n);
const EMAIL_OK = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]{2,}$/;

/** bytes → base64 (native when the runtime has it) */
function toBase64(u8) {
  if (typeof u8.toBase64 === 'function') return u8.toBase64();
  let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s);
}

/**
 * The request as the site's script sends it (JSON: { v: 2, firstName, …, files: [{ name, type,
 * data (base64) }] }), or the form itself posted without JavaScript (multipart, the same names
 * as its fields).
 */
async function readQuote(req) {
  const type = req.headers.get('content-type') || '';
  if (!/multipart\/form-data|application\/x-www-form-urlencoded/i.test(type)) return JSON.parse(await req.text());
  const f = await req.formData();
  const get = (k) => String(f.get(k) ?? '');
  const files = [];
  for (const v of f.getAll('attachment')) if (v && typeof v === 'object' && v.size) files.push({ name: v.name, type: v.type, data: toBase64(new Uint8Array(await v.arrayBuffer())) });
  const date = get('date_souhaitee');
  const day = /^\d{4}-\d{2}-\d{2}$/.test(date) ? `à partir du ${date.split('-').reverse().join('/')}` : '';
  // the form of 30 December 2026: the car in one line, a free message, no box to tick (src/js/main.js, carParts, messageOf)
  const short = f.has('vehicule');
  const car = get('vehicule').replace(/[,;]+/g, ' ').trim().split(/\s+/).filter(Boolean);
  return {
    v: 2,
    firstName: get('prenom'),
    lastName: get('nom'),
    email: get('email'),
    phone: get('telephone'),
    make: get('marque') || car[0] || '',
    model: get('modele') || car.slice(1).join(' ').slice(0, 40) || (car.length ? '(modèle à préciser)' : ''),
    year: get('annee'),
    services: f
      .getAll('prestations')
      .map((slug) => (slug === 'autre' ? 'Autre demande' : SERVICES.find((s) => s.slug === slug)?.name || String(slug)))
      .join(', '),
    wish: [day, get('moment')].filter(Boolean).join(', '),
    message: get('message').trim() || (short ? 'Aucune précision ajoutée : à voir avec le client.' : ''),
    source: { channels: f.getAll('connu').map(String).filter(Boolean), other: get('connu_autre') },
    code: get('code'),
    consent: get('consentement') === 'on' || short,
    trap: get('_gotcha'),
    files,
  };
}

/** the photos and PDF of a request, ready to attach: at most 10, a safe name each */
function quoteFiles(list) {
  return (Array.isArray(list) ? list : [])
    .slice(0, 10)
    .map((f, i) => {
      const type = String(f?.type || '').toLowerCase();
      const content = String(f?.data || '').replace(/^data:[^,]*,/, '');
      if (!content || !(/^image\/[a-z0-9.+-]+$/.test(type) || type === 'application/pdf')) return null;
      const ext = type === 'application/pdf' ? 'pdf' : type.split('/')[1].replace('jpeg', 'jpg').replace(/[^a-z0-9]/g, '').slice(0, 5) || 'jpg';
      let filename = String(f.name || '')
        .normalize('NFC')
        .replace(/[^\p{L}\p{N}._ -]/gu, '')
        .trim()
        .slice(0, 80);
      if (!filename || filename.startsWith('.')) filename = `photo-${i + 1}`;
      if (!/\.[a-z0-9]{2,5}$/i.test(filename)) filename += `.${ext}`;
      return { filename, type, content, size: Math.floor((content.length * 3) / 4) };
    })
    .filter(Boolean);
}

const digits = (p) => String(p || '').replace(/\D/g, '').slice(-9);

// ---------------------------------------------------------------- quote discussions
/** the statuses of a quote request, in the workshop's words, in the order of the work:
 *  nouveau (to answer) → envoye (the workshop answered, waiting for the client) → reponse (the
 *  client wrote back: to read and answer) → lien (a payment link sent from « Nouveau RDV »: back
 *  to « envoye » if it expires or is cancelled) → valide (accepted, paid, or booked online);
 *  sans_suite (no answer from the client for QUOTE_DELAYS.close days, or by hand: back to
 *  « reponse » by itself when the client writes) */
export const QUOTE_STATUS = { nouveau: 'Nouveau', envoye: 'Devis envoyé', reponse: 'Réponse reçue', lien: 'Lien de paiement envoyé', valide: 'Validé', sans_suite: 'Sans suite' };
/** a client's first appointment or quote validated (SQL, for the client c): null for a prospect */
const CONFIRMED = "(SELECT MIN(t) FROM (SELECT NULLIF(c.client_since, 0) AS t UNION ALL SELECT created FROM bookings WHERE client_id = c.id UNION ALL SELECT status_at FROM requests WHERE client_id = c.id AND status = 'valide'))";
/** the quotes still open (a payment link may answer them) */
const OPEN = "('nouveau', 'envoye', 'reponse', 'lien', 'sans_suite')";
/** a quote asked or written for a client, not the one written by itself with an appointment
 *  (« Nouveau RDV » answering no quote): the figures of the quotes (asked, won) without them */
const ASKED = `COALESCE(devis, '') NOT LIKE '%"auto":true%'`;
/** 357 → « 357 € », 107.1 → « 107,10 € » */
const eurText = (n) => `${new Intl.NumberFormat('fr-FR', { minimumFractionDigits: Number(n) % 1 ? 2 : 0, maximumFractionDigits: 2 }).format(Number(n) || 0)} €`;
/** '2026-12-28', '08:00' → « lundi 28 décembre à 8 h 00 » */
const dayText = (date, time) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date))) return '';
  const d = premier(new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`)));
  const [h, m] = String(time || '').split(':');
  return h ? `${d} à ${Number(h)} h ${m || '00'}` : d;
};
/** days without news from the client after the workshop's last message: « à relancer » after
 *  `remind`, « Sans suite » after `close` (0: never); changed in the space (setting quoteDelays) */
export const QUOTE_DELAYS = { remind: 7, close: 14 };
/** files kept with a discussion (a SQLite value holds 2 MB at most); bigger ones are only named */
const MAX_FILE = 1.9 * 1024 * 1024;
/** bytes → a value for a BLOB column */
const blob = (u8) => u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength);
const hex = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, '0')).join('');
/** sign-in: past 10 wrong codes in 24 hours, no code is sent nor checked until the day has passed
 *  (a script guessing the 6 digits gets nowhere); the devices already signed in stay signed in */
const LOGIN_FAILS = 10;
/** 24 November 2026, after the security update logged every device out at once: the counters of
 *  codes asked and wrong codes start again from here (the codes asked before are not counted) */
const LOGIN_RESET = 1795555428919;
const LOCKED = 'Trop de codes faux aujourd’hui : la connexion est bloquée 24 h par sécurité. Vos appareils déjà connectés restent connectés.';
/** the workshop's own addresses: its replies (from its Gmail) are passed on to the client */
const ownerAddresses = (env) =>
  String(env.ATELIER_EMAILS || env.NOTIFY_TO || '')
    .split(',')
    .map((x) => x.trim().toLowerCase())
    .filter(Boolean);
/** the receiving server checked the sender's domain (DKIM or DMARC): a forged workshop address is not passed on */
function authenticated(lines, from) {
  const d = from.split('@')[1]?.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (!d) return false;
  return lines.some((l) => new RegExp(`dkim=pass[^;]*header\\.(d=${d}|i=[^\\s;]*@${d})\\b`, 'i').test(l) || new RegExp(`dmarc=pass[^;]*header\\.from=${d}\\b`, 'i').test(l));
}
const refsOf = (s) => String(s || '').split(' ').filter(Boolean);
/** the first words of a message, on one line (a notification) */
const snippetOf = (t) => {
  const s = String(t || '').replace(/\s+/g, ' ').trim();
  return s.length > 120 ? `${s.slice(0, 119)}…` : s;
};
/** « 1 190,50 € » → 1190.5; empty → null */
const amountOf = (v) => {
  const n = Number(String(v ?? '').replace(/[\s€]/g, '').replace(',', '.'));
  return String(v ?? '').trim() && Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
};
/** the page where the client accepts the quote (www.solarcar37.fr/devis/) */
const acceptUrl = (env, r) => `${String(env.SITE_URL || B.siteUrl).replace(/\/$/, '')}/devis/?n=${r.id}&t=${r.token}`;
/** words without accents nor capitals (« Gaëlle » finds « gaelle ») */
export const folded = (t) =>
  String(t || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
/**
 * The requests a search finds (16 December 2026): every word in the client's name, company, e-mail,
 * plate, car, services or the quote's number; or the phone's digits; or « 123 » / « n°123 », the
 * request itself. Their ids (integers), the latest first; null when nothing is searched.
 */
function searchIds(store, raw) {
  const q = String(raw || '').trim().slice(0, 60);
  if (q.length < 2) return null;
  const words = folded(q).split(/[\s,;]+/).filter(Boolean);
  const digits = q.replace(/\D/g, '').replace(/^0+/, '');
  const byPhone = digits.length >= 4 && !/[a-z]/i.test(q.replace(/^n\s*°?/i, ''));
  const n = (q.match(/^n?\s*°?\s*(\d{1,7})$/i) || [])[1];
  const rows = store.all(
    `SELECT r.id, c.first, c.last, c.email, c.phone, c.plate, r.vehicle, r.services,
      CASE WHEN r.devis LIKE '{%' THEN json_extract(r.devis, '$.company') END AS company,
      CASE WHEN r.devis LIKE '{%' THEN json_extract(r.devis, '$.number') END AS number,
      CASE WHEN r.devis LIKE '{%' THEN json_extract(r.devis, '$.abby.number') END AS abby,
      CASE WHEN r.devis LIKE '{%' THEN json_extract(r.devis, '$.plate') END AS dplate
     FROM requests r LEFT JOIN clients c ON c.id = r.client_id ORDER BY MAX(r.at, r.last_at) DESC`
  );
  const flat = (t) => folded(t).replace(/[^a-z0-9]/g, '');
  return rows
    .filter((r) => {
      if (n && r.id === Number(n)) return true;
      if (byPhone && String(r.phone || '').replace(/\D/g, '').replace(/^0+/, '').includes(digits)) return true;
      const hay = folded([r.first, r.last, r.company, r.email, r.vehicle, r.services, r.plate, r.dplate, r.number, r.abby].filter(Boolean).join(' '));
      const plate = flat([r.plate, r.dplate].filter(Boolean).join(' '));
      return words.every((w) => hay.includes(w) || (w.length >= 3 && plate && plate.includes(flat(w))) || (w.length >= 3 && flat(r.number).includes(flat(w))));
    })
    .slice(0, 300)
    .map((r) => r.id);
}

/** what a booking covers, in the words of a quote request: tint (windows, windscreen), lights */
const kinds = (s) => {
  const t = String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  return [/vitre|pare-brise/.test(t) && 'vitres', /feux/.test(t) && 'feux'].filter(Boolean);
};

export class Atelier {
  constructor(state, env) {
    // env: the server's settings and secrets (the e-mails of a quote request, quote/submit)
    this.env = env || {};
    this.sql = state.storage.sql;
    // the database moved to another instance (booking/move.js): its markers, the move under way
    this.flags = flagsOf(this.sql);
    this.movedTo = this.flags.flag('to');
    this.mv = mover();
    this.busy = 0;
    const x = (q) => this.sql.exec(q);
    appSchema(x);
    gestionSchema(x);
    lastDaySchema(x);
    x(`CREATE TABLE IF NOT EXISTS codes (code TEXT PRIMARY KEY, owner TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '', origin TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL, expires INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0, used_by TEXT NOT NULL DEFAULT '', used_ref TEXT NOT NULL DEFAULT '', used_where TEXT NOT NULL DEFAULT '')`);
    x('CREATE INDEX IF NOT EXISTS codes_origin ON codes (origin)');
    // added after the first codes were made (already there: the error is expected)
    try {
      x('ALTER TABLE codes ADD COLUMN client_id INTEGER NOT NULL DEFAULT 0');
    } catch {}
    x(`CREATE TABLE IF NOT EXISTS promos (code TEXT PRIMARY KEY, label TEXT NOT NULL DEFAULT '', percent REAL NOT NULL DEFAULT 0, amount REAL NOT NULL DEFAULT 0, services TEXT NOT NULL DEFAULT '', max_uses INTEGER NOT NULL DEFAULT 0, uses INTEGER NOT NULL DEFAULT 0, starts INTEGER NOT NULL, expires INTEGER NOT NULL, active INTEGER NOT NULL DEFAULT 1, created INTEGER NOT NULL)`);
    x('CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)');
    // the workshop's agenda kept here (booking/calendar-cache.js, 26 November 2026): an event of
    // Google Calendar a row, its instants (t0, t1), its version; wrote: written by the space after
    // the last listing; gone: deleted by the space (kept a moment, so that an older listing does not
    // bring it back)
    x("CREATE TABLE IF NOT EXISTS cal_events (id TEXT PRIMARY KEY, t0 INTEGER NOT NULL, t1 INTEGER NOT NULL, etag TEXT NOT NULL DEFAULT '', pos INTEGER NOT NULL DEFAULT 0, data TEXT NOT NULL DEFAULT '', wrote INTEGER NOT NULL DEFAULT 0, gone INTEGER NOT NULL DEFAULT 0)");
    x('CREATE INDEX IF NOT EXISTS cal_events_t0 ON cal_events (t0)');
    x(`CREATE TABLE IF NOT EXISTS banners (id TEXT PRIMARY KEY, theme TEXT NOT NULL DEFAULT 'classique', title TEXT NOT NULL DEFAULT '', text TEXT NOT NULL, cta TEXT NOT NULL DEFAULT 'Réserver', code TEXT NOT NULL DEFAULT '', starts INTEGER NOT NULL, expires INTEGER NOT NULL, active INTEGER NOT NULL DEFAULT 1, created INTEGER NOT NULL)`);
    x(`CREATE TABLE IF NOT EXISTS clients (id INTEGER PRIMARY KEY AUTOINCREMENT, first TEXT NOT NULL DEFAULT '', last TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '', phone TEXT NOT NULL DEFAULT '', vehicles TEXT NOT NULL DEFAULT '', plate TEXT NOT NULL DEFAULT '', source TEXT NOT NULL DEFAULT '', notes TEXT NOT NULL DEFAULT '', origin TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL, last_seen INTEGER NOT NULL)`);
    x('CREATE INDEX IF NOT EXISTS clients_email ON clients (email)');
    x(`CREATE TABLE IF NOT EXISTS bookings (session TEXT PRIMARY KEY, client_id INTEGER NOT NULL DEFAULT 0, event TEXT NOT NULL DEFAULT '', date TEXT NOT NULL, time TEXT NOT NULL, minutes INTEGER NOT NULL DEFAULT 0, items TEXT NOT NULL DEFAULT '[]', total REAL NOT NULL DEFAULT 0, discount REAL NOT NULL DEFAULT 0, code TEXT NOT NULL DEFAULT '', code_kind TEXT NOT NULL DEFAULT '', mode TEXT NOT NULL DEFAULT '', paid REAL NOT NULL DEFAULT 0, vehicle TEXT NOT NULL DEFAULT '', live INTEGER NOT NULL DEFAULT 1, created INTEGER NOT NULL)`);
    x('CREATE INDEX IF NOT EXISTS bookings_client ON bookings (client_id)');
    // payments after the booking (a deposit for services added at the workshop): [{ ref, amount, at }]
    try {
      x("ALTER TABLE bookings ADD COLUMN payments TEXT NOT NULL DEFAULT '[]'");
    } catch {}
    x('CREATE INDEX IF NOT EXISTS bookings_date ON bookings (date)');
    x(`CREATE TABLE IF NOT EXISTS requests (id INTEGER PRIMARY KEY AUTOINCREMENT, client_id INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, services TEXT NOT NULL DEFAULT '', vehicle TEXT NOT NULL DEFAULT '', wish TEXT NOT NULL DEFAULT '', message TEXT NOT NULL DEFAULT '', source TEXT NOT NULL DEFAULT '')`);
    x('CREATE INDEX IF NOT EXISTS requests_client ON requests (client_id)');
    // the quote discussions (added later: columns of the requests, then messages and their files)
    const have = new Set(this.all("SELECT name FROM pragma_table_info('requests')").map((c) => c.name));
    for (const [col, def] of [
      ['status', "TEXT NOT NULL DEFAULT 'nouveau'"],
      ['status_at', 'INTEGER NOT NULL DEFAULT 0'],
      ['amount', 'REAL NOT NULL DEFAULT 0'],
      ['token', "TEXT NOT NULL DEFAULT ''"],
      ['booking', "TEXT NOT NULL DEFAULT ''"],
      ['unread', 'INTEGER NOT NULL DEFAULT 0'],
      ['last_at', 'INTEGER NOT NULL DEFAULT 0'],
      ['subject', "TEXT NOT NULL DEFAULT ''"],
      ['refs', "TEXT NOT NULL DEFAULT ''"],
      ['owner_refs', "TEXT NOT NULL DEFAULT ''"],
      // « à relancer »: told to the workshop's phones (the quiet moment it was told for)
      ['remind_told', 'INTEGER NOT NULL DEFAULT 0'],
      // the payment link sent for it (links.id)
      ['link', 'INTEGER NOT NULL DEFAULT 0'],
      // the quote written in the space (« Rédiger le devis », 22 November 2026): its draft (JSON)
      ['devis', "TEXT NOT NULL DEFAULT ''"],
      // its message written for the client by Claude (booking/redaction.js), for the quote's figures
      // it was written for (JSON { key, message, at }): kept apart, the quote itself untouched
      ['draft', "TEXT NOT NULL DEFAULT ''"],
      // the answer being written (« Répondre », before any quote: 27 November 2026), kept until sent
      ['reply_draft', "TEXT NOT NULL DEFAULT ''"],
      // « Vu par le client » (29 November 2026): its quote's page opened by the client (how many times,
      // the last one, on what)
      ['views', 'INTEGER NOT NULL DEFAULT 0'],
      ['viewed_at', 'INTEGER NOT NULL DEFAULT 0'],
      ['viewed_device', "TEXT NOT NULL DEFAULT ''"],
      // the last view the workshop has seen (15 December 2026): the quote opened in the space takes it
      // off « Vus, sans réponse » until the client looks again
      ['vu_ack', 'INTEGER NOT NULL DEFAULT 0'],
    ])
      if (!have.has(col)) x(`ALTER TABLE requests ADD COLUMN ${col} ${def}`);
    x(`CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY AUTOINCREMENT, request_id INTEGER NOT NULL, at INTEGER NOT NULL, dir TEXT NOT NULL, via TEXT NOT NULL DEFAULT '', text TEXT NOT NULL DEFAULT '', files TEXT NOT NULL DEFAULT '[]', msgid TEXT NOT NULL DEFAULT '', sender TEXT NOT NULL DEFAULT '')`);
    x('CREATE INDEX IF NOT EXISTS messages_request ON messages (request_id)');
    // the workshop's devices signed in (each session one row: its browser, its place, revocable),
    // and the sign-in events (a code asked, a wrong code, a sign-in, a lock), with where they came from
    x(`CREATE TABLE IF NOT EXISTS devices (id TEXT PRIMARY KEY, created INTEGER NOT NULL, last_seen INTEGER NOT NULL, label TEXT NOT NULL DEFAULT '', ua TEXT NOT NULL DEFAULT '', ip TEXT NOT NULL DEFAULT '', place TEXT NOT NULL DEFAULT '', revoked INTEGER NOT NULL DEFAULT 0)`);
    x(`CREATE TABLE IF NOT EXISTS login_events (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, kind TEXT NOT NULL, label TEXT NOT NULL DEFAULT '', ip TEXT NOT NULL DEFAULT '', place TEXT NOT NULL DEFAULT '', device TEXT NOT NULL DEFAULT '')`);
    x('CREATE INDEX IF NOT EXISTS messages_msgid ON messages (msgid)');
    x(`CREATE TABLE IF NOT EXISTS files (id INTEGER PRIMARY KEY AUTOINCREMENT, request_id INTEGER NOT NULL, name TEXT NOT NULL DEFAULT '', type TEXT NOT NULL DEFAULT '', size INTEGER NOT NULL DEFAULT 0, data BLOB)`);
    x('CREATE INDEX IF NOT EXISTS files_request ON files (request_id)');
    x('CREATE TABLE IF NOT EXISTS logins (id INTEGER PRIMARY KEY AUTOINCREMENT, hash TEXT NOT NULL, created INTEGER NOT NULL, expires INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, used INTEGER NOT NULL DEFAULT 0)');
    // status: attente (the link sent, the slot held), paye, expire, annule, confirme (no payment online)
    x(`CREATE TABLE IF NOT EXISTS links (id INTEGER PRIMARY KEY AUTOINCREMENT, session TEXT NOT NULL DEFAULT '', client_id INTEGER NOT NULL DEFAULT 0, event TEXT NOT NULL DEFAULT '', date TEXT NOT NULL DEFAULT '', time TEXT NOT NULL DEFAULT '', minutes INTEGER NOT NULL DEFAULT 0, items TEXT NOT NULL DEFAULT '[]', total REAL NOT NULL DEFAULT 0, due REAL NOT NULL DEFAULT 0, mode TEXT NOT NULL DEFAULT '', url TEXT NOT NULL DEFAULT '', expires INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'attente', vehicle TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL)`);
    x('CREATE INDEX IF NOT EXISTS links_session ON links (session)');
    // how it was taken (added later): 'telephone' or 'atelier'
    if (!this.all("SELECT name FROM pragma_table_info('links')").some((c) => c.name === 'canal')) x("ALTER TABLE links ADD COLUMN canal TEXT NOT NULL DEFAULT ''");
    // a deposit asked later (24 November 2026): the day its link goes, what it will be made of, its
    // slot freed once (unpaid 24 h after)
    // the client's gift card paying part of it (1 December 2026): its code and what it pays
    for (const [col, def] of [['send_on', "TEXT NOT NULL DEFAULT ''"], ['plan', "TEXT NOT NULL DEFAULT ''"], ['released', 'INTEGER NOT NULL DEFAULT 0'], ['gift', "TEXT NOT NULL DEFAULT ''"], ['gift_amount', 'REAL NOT NULL DEFAULT 0']])
      if (!this.all("SELECT name FROM pragma_table_info('links')").some((c) => c.name === col)) x(`ALTER TABLE links ADD COLUMN ${col} ${def}`);
    // the professionals the workshop works with (garages, dealers…): their card, their logo (PNG or
    // JPEG, for the partnership file, booking/pro-sheet.js), their discount
    x(`CREATE TABLE IF NOT EXISTS pros (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL DEFAULT '', siret TEXT NOT NULL DEFAULT '', legal TEXT NOT NULL DEFAULT '', address TEXT NOT NULL DEFAULT '', activity TEXT NOT NULL DEFAULT '', contact TEXT NOT NULL DEFAULT '', phone TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '', notes TEXT NOT NULL DEFAULT '', discount REAL NOT NULL DEFAULT 10, logo BLOB, logo_type TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL, updated INTEGER NOT NULL DEFAULT 0)`);
    // their space (/pro, booking/pro-space.js): their code (a promo code: −10 %, −15 % from the 11th
    // confirmed appointment of the month), their password (PBKDF2, never seen by the workshop), the
    // invitation that lets them choose it, the partnership agreement signed by both
    const proCols = new Set(this.all("SELECT name FROM pragma_table_info('pros')").map((c) => c.name));
    for (const [col, def] of [
      ['code', "TEXT NOT NULL DEFAULT ''"],
      ['pass', "TEXT NOT NULL DEFAULT ''"],
      ['invite', "TEXT NOT NULL DEFAULT ''"],
      ['invite_exp', 'INTEGER NOT NULL DEFAULT 0'],
      ['fails', 'INTEGER NOT NULL DEFAULT 0'],
      ['locked', 'INTEGER NOT NULL DEFAULT 0'],
      ['seen', 'INTEGER NOT NULL DEFAULT 0'],
      ['sign_pro', "TEXT NOT NULL DEFAULT ''"],
      ['sign_pro_name', "TEXT NOT NULL DEFAULT ''"],
      ['sign_pro_at', 'INTEGER NOT NULL DEFAULT 0'],
      ['sign_me', "TEXT NOT NULL DEFAULT ''"],
      ['sign_me_at', 'INTEGER NOT NULL DEFAULT 0'],
      // the two formulas (22 November 2026): the clients' code, and which formulas it has
      ['ref_code', "TEXT NOT NULL DEFAULT ''"],
      ['plans', "TEXT NOT NULL DEFAULT 'both'"],
    ])
      if (!proCols.has(col)) x(`ALTER TABLE pros ADD COLUMN ${col} ${def}`);
    // a partner's credit: 'gain' (a client it sent, paid: rest = what is left of it, until
    // expires) and 'use' (spent on its own services at the workshop)
    x(`CREATE TABLE IF NOT EXISTS pro_credits (id INTEGER PRIMARY KEY AUTOINCREMENT, pro_id INTEGER NOT NULL, kind TEXT NOT NULL, amount REAL NOT NULL, rest REAL NOT NULL DEFAULT 0, session TEXT NOT NULL DEFAULT '', label TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL, expires INTEGER NOT NULL DEFAULT 0, code TEXT NOT NULL DEFAULT '', detail TEXT NOT NULL DEFAULT '')`);
    x('CREATE INDEX IF NOT EXISTS pro_credits_pro ON pro_credits (pro_id)');
    // the social networks' calendar (« Réseaux »): a video, a story, a post — from the idea to
    // its publication; the settings (Metricool, the Drive folder) in settings.social
    x(`CREATE TABLE IF NOT EXISTS social_items (id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL DEFAULT '', slot TEXT NOT NULL DEFAULT '', format TEXT NOT NULL DEFAULT 'reel', status TEXT NOT NULL DEFAULT 'idee', idea TEXT NOT NULL DEFAULT '', title TEXT NOT NULL DEFAULT '', hook TEXT NOT NULL DEFAULT '', script TEXT NOT NULL DEFAULT '', caption TEXT NOT NULL DEFAULT '', drive TEXT NOT NULL DEFAULT '', notes TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL, updated INTEGER NOT NULL DEFAULT 0)`);
    x('CREATE INDEX IF NOT EXISTS social_items_date ON social_items (date)');
    // a client file being imported (one at a time): its lines, until imported or replaced
    x('CREATE TABLE IF NOT EXISTS import_rows (i INTEGER PRIMARY KEY, line INTEGER NOT NULL, cells TEXT NOT NULL)');
    x('CREATE INDEX IF NOT EXISTS pro_credits_session ON pro_credits (session)');
    x(`CREATE TABLE IF NOT EXISTS push_subs (endpoint TEXT PRIMARY KEY, p256dh TEXT NOT NULL, auth TEXT NOT NULL, label TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL)`);
    // ---- the gift cards and SOLAR CAR Premium (content/offers.js, docs/CARTES.md)
    x(`CREATE TABLE IF NOT EXISTS gifts (code TEXT PRIMARY KEY, token TEXT NOT NULL, amount REAL NOT NULL, balance REAL NOT NULL, look TEXT NOT NULL DEFAULT 'or', to_name TEXT NOT NULL DEFAULT '', to_email TEXT NOT NULL DEFAULT '', sender TEXT NOT NULL DEFAULT '', message TEXT NOT NULL DEFAULT '', delivery TEXT NOT NULL DEFAULT 'moi', send_on TEXT NOT NULL DEFAULT '', sent INTEGER NOT NULL DEFAULT 0, buyer_first TEXT NOT NULL DEFAULT '', buyer_last TEXT NOT NULL DEFAULT '', buyer_email TEXT NOT NULL DEFAULT '', buyer_phone TEXT NOT NULL DEFAULT '', client_id INTEGER NOT NULL DEFAULT 0, session TEXT NOT NULL DEFAULT '', paid REAL NOT NULL DEFAULT 0, source TEXT NOT NULL DEFAULT 'site', note TEXT NOT NULL DEFAULT '', live INTEGER NOT NULL DEFAULT 1, uses TEXT NOT NULL DEFAULT '[]', created INTEGER NOT NULL, expires INTEGER NOT NULL)`);
    x('CREATE INDEX IF NOT EXISTS gifts_session ON gifts (session)');
    // the time of the day it goes to its recipient (26 November 2026, « 19:30 », Paris); empty:
    // the cards chosen before, sent at G.sendTime
    if (!this.all("SELECT name FROM pragma_table_info('gifts')").some((c) => c.name === 'send_time')) x("ALTER TABLE gifts ADD COLUMN send_time TEXT NOT NULL DEFAULT ''");
    x('CREATE TABLE IF NOT EXISTS gift_holds (ref TEXT PRIMARY KEY, code TEXT NOT NULL, amount REAL NOT NULL, expires INTEGER NOT NULL)');
    // e-mails to a client planned for later by the workshop (1 December 2026: « Demander l’acompte »
    // of an appointment, sent at the day and time chosen): kind, the options as typed, when (ms);
    // status programme -> envoye | annule | echec
    // invoices written in the space for a job without an appointment (« Factures », 9 December
    // 2026): what is invoiced (data: the client, the lines, the discount, the payments, the words),
    // and its life in Abby (abby: draft id, number, state, paid, sent)
    x(`CREATE TABLE IF NOT EXISTS invoices (id INTEGER PRIMARY KEY AUTOINCREMENT, client_id INTEGER NOT NULL DEFAULT 0, data TEXT NOT NULL DEFAULT '{}', abby TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL, updated INTEGER NOT NULL DEFAULT 0)`);
    x(`CREATE TABLE IF NOT EXISTS planned_mails (id INTEGER PRIMARY KEY AUTOINCREMENT, session TEXT NOT NULL, kind TEXT NOT NULL, opts TEXT NOT NULL DEFAULT '{}', send_at INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'programme', error TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL, done INTEGER NOT NULL DEFAULT 0)`);
    x('CREATE INDEX IF NOT EXISTS planned_mails_due ON planned_mails (status, send_at)');
    x('CREATE INDEX IF NOT EXISTS planned_mails_session ON planned_mails (session)');
    x(`CREATE TABLE IF NOT EXISTS members (number TEXT PRIMARY KEY, token TEXT NOT NULL, client_id INTEGER NOT NULL DEFAULT 0, first TEXT NOT NULL DEFAULT '', last TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '', phone TEXT NOT NULL DEFAULT '', since INTEGER NOT NULL, starts INTEGER NOT NULL, expires INTEGER NOT NULL, news INTEGER NOT NULL DEFAULT 1, gifts TEXT NOT NULL DEFAULT '[]', reminded INTEGER NOT NULL DEFAULT 0, source TEXT NOT NULL DEFAULT 'site', live INTEGER NOT NULL DEFAULT 1, created INTEGER NOT NULL)`);
    x('CREATE INDEX IF NOT EXISTS members_email ON members (email)');
    x('CREATE INDEX IF NOT EXISTS members_client ON members (client_id)');
    // « Espace membre »: the 6-digit codes e-mailed to sign in (their HMAC only), 10 minutes, 5 tries
    x('CREATE TABLE IF NOT EXISTS member_logins (id INTEGER PRIMARY KEY AUTOINCREMENT, number TEXT NOT NULL, hash TEXT NOT NULL, created INTEGER NOT NULL, expires INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, used INTEGER NOT NULL DEFAULT 0)');
    x('CREATE TABLE IF NOT EXISTS member_payments (ref TEXT PRIMARY KEY, number TEXT NOT NULL, amount REAL NOT NULL DEFAULT 0, at INTEGER NOT NULL, source TEXT NOT NULL DEFAULT \'site\')');
    // a promotion kept for the members (the e-mails to the members), a booking's gift card and member
    if (!this.all("SELECT name FROM pragma_table_info('promos')").some((c) => c.name === 'members')) x('ALTER TABLE promos ADD COLUMN members INTEGER NOT NULL DEFAULT 0');
    const bcols = new Set(this.all("SELECT name FROM pragma_table_info('bookings')").map((c) => c.name));
    for (const [col, def] of [
      ['gift', "TEXT NOT NULL DEFAULT ''"],
      ['gift_amount', 'REAL NOT NULL DEFAULT 0'],
      ['member', "TEXT NOT NULL DEFAULT ''"],
      // a member's appointment for the levels: 0 not yet, its day (ms) once counted, −1 never
      // (cancelled: no longer in the calendar on its day, or under content/offers.js countFrom)
      ['counted', 'INTEGER NOT NULL DEFAULT 0'],
    ])
      if (!bcols.has(col)) x(`ALTER TABLE bookings ADD COLUMN ${col} ${def}`);
    x('CREATE INDEX IF NOT EXISTS bookings_member ON bookings (member)');
    // the day of an appointment at the workshop (« Ma journée », 21 November 2026): its stage
    // (arrive, encours, pret, rendu), the check-in (km, points, notes, the client's signature),
    // the tint certificate, cancelled, the Google review asked for
    for (const [col, def] of [
      ['stage', "TEXT NOT NULL DEFAULT ''"],
      ['stage_at', 'INTEGER NOT NULL DEFAULT 0'],
      ['checkin', "TEXT NOT NULL DEFAULT ''"],
      ['cert', "TEXT NOT NULL DEFAULT ''"],
      // the certificate of tinted lights (25 November 2026)
      ['cert_feux', "TEXT NOT NULL DEFAULT ''"],
      // the certificate of warranty of headlights renovated under a clear PPF (11 December 2026)
      ['cert_phares', "TEXT NOT NULL DEFAULT ''"],
      ['cancelled', 'INTEGER NOT NULL DEFAULT 0'],
      ['cancel_note', "TEXT NOT NULL DEFAULT ''"],
      ['review_at', 'INTEGER NOT NULL DEFAULT 0'],
      // its invoice in Abby (27 November 2026): { id, state, number, total, at, … } (JSON)
      ['invoice', "TEXT NOT NULL DEFAULT ''"],
      // set aside from the Google reviews to ask for (« Pas pour lui », 27 November 2026): its day
      ['review_skip', 'INTEGER NOT NULL DEFAULT 0'],
      // the last update e-mailed to the client (« Prévenir le client »): { at, key } of what it said
      ['notified', "TEXT NOT NULL DEFAULT ''"],
      // « Suivi J+7 » sent (27 November 2026): its day, and the voucher's code given with it
      ['followup_at', 'INTEGER NOT NULL DEFAULT 0'],
      ['voucher', "TEXT NOT NULL DEFAULT ''"],
      // the car dropped off before (2 December 2026): when, and its agenda event (« Dépôt — … »,
      // free time: it never blocks a slot)
      ['depot_at', 'INTEGER NOT NULL DEFAULT 0'],
      ['depot_event', "TEXT NOT NULL DEFAULT ''"],
      // the services booked changed at the workshop (11 December 2026): [{ at, kind (modifie,
      // retire, remise), before, after }]
      ['edits', "TEXT NOT NULL DEFAULT ''"],
      // its quote brought up to date, made in Abby (12 December 2026): { id, contact, key, number,
      // state, replaces } — a draft while seen, numbered when it leaves with « Prévenir le client »
      ['quote_abby', "TEXT NOT NULL DEFAULT ''"],
      // its deposit asked by bank transfer (14 December 2026): { amount, until, ref, asked, days,
      // alerted, received, got } — the slot kept until the workshop says it arrived
      ['transfer', "TEXT NOT NULL DEFAULT ''"],
    ])
      if (!bcols.has(col)) x(`ALTER TABLE bookings ADD COLUMN ${col} ${def}`);
    // the client's type (21 November 2026): '' (not said), particulier, pro
    const ccols = new Set(this.all("SELECT name FROM pragma_table_info('clients')").map((c) => c.name));
    if (!ccols.has('ctype')) x("ALTER TABLE clients ADD COLUMN ctype TEXT NOT NULL DEFAULT ''");
    // the cars no longer theirs (sold…), kept on the card, greyed (22 November 2026): [{ v, at }]
    if (!ccols.has('vehicles_old')) x("ALTER TABLE clients ADD COLUMN vehicles_old TEXT NOT NULL DEFAULT '[]'");
    // the company of a professional client (its contact's own name kept apart, 22 November 2026)
    if (!ccols.has('company')) x("ALTER TABLE clients ADD COLUMN company TEXT NOT NULL DEFAULT ''");
    // the same client in Abby, the invoicing software (made with a first invoice, 27 November 2026)
    if (!ccols.has('abby_id')) x("ALTER TABLE clients ADD COLUMN abby_id TEXT NOT NULL DEFAULT ''");
    // a client said so by the workshop (a file imported, « Passer en client »): its day, else 0
    if (!ccols.has('client_since')) {
      x('ALTER TABLE clients ADD COLUMN client_since INTEGER NOT NULL DEFAULT 0');
      // the files imported before: clients, all of them (22 November 2026)
      x("UPDATE clients SET client_since = created WHERE origin = 'import fichier'");
    }
    // the e-mail campaigns (30 November 2026, content/campaigns.js): the campaign, then one row for
    // each client it goes to (attente → envoi → envoye | erreur | desinscrit | annule)
    x(`CREATE TABLE IF NOT EXISTS campaigns (id INTEGER PRIMARY KEY AUTOINCREMENT, seed TEXT NOT NULL DEFAULT '', name TEXT NOT NULL DEFAULT '', subject TEXT NOT NULL DEFAULT '', title TEXT NOT NULL DEFAULT '', text TEXT NOT NULL DEFAULT '', outro TEXT NOT NULL DEFAULT '', code TEXT NOT NULL DEFAULT '', gift REAL NOT NULL DEFAULT 0, look TEXT NOT NULL DEFAULT 'or', gift_until INTEGER NOT NULL DEFAULT 0, pros INTEGER NOT NULL DEFAULT 0, excluded TEXT NOT NULL DEFAULT '[]', per_day INTEGER NOT NULL DEFAULT 60, status TEXT NOT NULL DEFAULT 'brouillon', fails INTEGER NOT NULL DEFAULT 0, last_error TEXT NOT NULL DEFAULT '', tested INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, launched INTEGER NOT NULL DEFAULT 0, done INTEGER NOT NULL DEFAULT 0)`);
    x(`CREATE TABLE IF NOT EXISTS campaign_sends (campaign INTEGER NOT NULL, client_id INTEGER NOT NULL, email TEXT NOT NULL, first TEXT NOT NULL DEFAULT '', last TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'attente', gift TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL DEFAULT 0, error TEXT NOT NULL DEFAULT '', PRIMARY KEY (campaign, client_id))`);
    x('CREATE INDEX IF NOT EXISTS campaign_sends_status ON campaign_sends (campaign, status)');
    // (30 November 2026: the daily quota of rows read was exceeded once the file had 650 cards and
    // sends: the queries of every minute and of the live screens only read what they need now)
    x('CREATE INDEX IF NOT EXISTS campaign_sends_at ON campaign_sends (status, at)');
    x('CREATE INDEX IF NOT EXISTS gifts_due ON gifts (delivery, sent)');
    x('CREATE INDEX IF NOT EXISTS gifts_client ON gifts (client_id)');
    x('CREATE INDEX IF NOT EXISTS messages_at ON messages (at)');
    x('CREATE INDEX IF NOT EXISTS requests_at ON requests (at)');
    x('CREATE INDEX IF NOT EXISTS bookings_created ON bookings (created)');
    // the buttons of its e-mail the client clicked (30 November 2026): the first click, how many, which
    const scols = new Set(this.all("SELECT name FROM pragma_table_info('campaign_sends')").map((c) => c.name));
    for (const [col, def] of [['clicked', 'INTEGER NOT NULL DEFAULT 0'], ['clicks', "TEXT NOT NULL DEFAULT ''"], ['clicks_n', 'INTEGER NOT NULL DEFAULT 0']]) if (!scols.has(col)) x(`ALTER TABLE campaign_sends ADD COLUMN ${col} ${def}`);
    x('CREATE INDEX IF NOT EXISTS campaign_sends_clicked ON campaign_sends (campaign, clicked)');
    // a client who asked to stop the offers (the link of a campaign, or the workshop): the day, else
    // 0; mail_token: the key of that link (made with the first campaign e-mail)
    if (!ccols.has('news_off')) x('ALTER TABLE clients ADD COLUMN news_off INTEGER NOT NULL DEFAULT 0');
    if (!ccols.has('mail_token')) x("ALTER TABLE clients ADD COLUMN mail_token TEXT NOT NULL DEFAULT ''");
    // a client the workshop took off a campaign (« Retirer »): left out of every campaign after it
    // too, until put back (30 November 2026); its day, else 0
    if (!ccols.has('camp_off')) x('ALTER TABLE clients ADD COLUMN camp_off INTEGER NOT NULL DEFAULT 0');
    // the « lettre d'information » of the site (16 December 2026): the day the person confirmed their
    // subscription (the link of the confirmation e-mail), else 0. With it, someone who is not (yet) a
    // client receives the campaigns too: they asked for them (CNIL: consent, given twice)
    if (!ccols.has('news_optin')) x('ALTER TABLE clients ADD COLUMN news_optin INTEGER NOT NULL DEFAULT 0');
    // the sign-ups waiting for their confirmation (the address, the key of its link, when asked, how
    // many e-mails sent): nothing goes in the client file before the link is followed; gone after 7 days
    x('CREATE TABLE IF NOT EXISTS lettre_wait (email TEXT PRIMARY KEY, token TEXT NOT NULL, created INTEGER NOT NULL, sent INTEGER NOT NULL DEFAULT 0, sends INTEGER NOT NULL DEFAULT 0)');
    // Noël 2026: 90 e-mails a day instead of 60 (asked on 30 November 2026), once
    if (!this.one("SELECT value FROM settings WHERE key = 'fix:noel-90'")) {
      this.run("UPDATE campaigns SET per_day = 90 WHERE seed = 'noel-2026' AND per_day = 60");
      this.run("INSERT OR REPLACE INTO settings (key, value) VALUES ('fix:noel-90', ?)", JSON.stringify({ at: Date.now() }));
    }
    // then 80 (asked the same evening: room for the quotes and confirmations within Resend's 100 a day)
    if (!this.one("SELECT value FROM settings WHERE key = 'fix:noel-80'")) {
      this.run("UPDATE campaigns SET per_day = 80 WHERE seed = 'noel-2026' AND per_day = 90");
      this.run("INSERT OR REPLACE INTO settings (key, value) VALUES ('fix:noel-80', ?)", JSON.stringify({ at: Date.now() }));
    }
    if (!this.one("SELECT value FROM settings WHERE key = 'fix:camp-off-retires'")) {
      const ids = [...new Set(this.all('SELECT excluded FROM campaigns').flatMap((c) => jsonList(c.excluded).map(Number)).filter((n) => n > 0))];
      for (const id of ids) this.run('UPDATE clients SET camp_off = ? WHERE id = ? AND camp_off = 0', Date.now(), id);
      this.run("INSERT OR REPLACE INTO settings (key, value) VALUES ('fix:camp-off-retires', ?)", JSON.stringify({ at: Date.now(), n: ids.length }));
    }
    // the photos of an appointment: before (the check-in) and after
    x('CREATE TABLE IF NOT EXISTS rdv_files (id INTEGER PRIMARY KEY AUTOINCREMENT, session TEXT NOT NULL, kind TEXT NOT NULL DEFAULT \'avant\', name TEXT NOT NULL DEFAULT \'\', type TEXT NOT NULL DEFAULT \'\', size INTEGER NOT NULL DEFAULT 0, data BLOB, at INTEGER NOT NULL)');
    x('CREATE INDEX IF NOT EXISTS rdv_files_session ON rdv_files (session)');
    // a certificate made from a client's card, without an appointment in the agenda (10 December
    // 2026): the same papers as an appointment's (« papier-N » stands for its session)
    x(`CREATE TABLE IF NOT EXISTS papers (id INTEGER PRIMARY KEY AUTOINCREMENT, client_id INTEGER NOT NULL DEFAULT 0, vehicle TEXT NOT NULL DEFAULT '', plate TEXT NOT NULL DEFAULT '', cert TEXT NOT NULL DEFAULT '', cert_feux TEXT NOT NULL DEFAULT '', cert_phares TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL)`);
    if (!this.all("SELECT name FROM pragma_table_info('papers')").some((c) => c.name === 'cert_phares')) x("ALTER TABLE papers ADD COLUMN cert_phares TEXT NOT NULL DEFAULT ''");
    // a photo published on the Google profile from the space: when (24 November 2026)
    try {
      x('ALTER TABLE rdv_files ADD COLUMN google_at INTEGER NOT NULL DEFAULT 0');
    } catch {}
    // once: the payments by hand counted twice before the guard of addPayment (25 November 2026)
    if (!this.one("SELECT value FROM settings WHERE key = 'fix:paiements-doubles'")) {
      const fixed = [];
      for (const row of this.all("SELECT session, paid, total, payments FROM bookings WHERE payments <> '[]' AND payments <> '' AND paid > total + 0.01")) {
        const r = withoutDoubles(row);
        if (!r) continue;
        this.run('UPDATE bookings SET paid = ?, payments = ? WHERE session = ?', r.paid, JSON.stringify(r.pays), row.session);
        fixed.push({ session: row.session, off: r.off });
      }
      if (fixed.length) console.log('[fix] paiements comptés deux fois', JSON.stringify(fixed));
      this.run("INSERT OR REPLACE INTO settings (key, value) VALUES ('fix:paiements-doubles', ?)", JSON.stringify({ at: Date.now(), fixed }).slice(0, 20000));
    }
    // once: the message of Louis Trinquier's quote (request n°27, 26 November 2026), written for
    // his request before the drafts were written in the app: ready when his quote opens, for the
    // quote as guessed from his request (key « demande »); nothing else touched
    if (!this.one("SELECT value FROM settings WHERE key = 'fix:brouillon-27'")) {
      const q = this.one("SELECT r.id, r.draft, length(r.devis) AS written FROM requests r JOIN clients c ON c.id = r.client_id WHERE r.id = 27 AND lower(c.last) = 'trinquier'");
      const r = q && !q.draft && (!q.written || q.written <= 2) ? q : null;
      if (r) this.run('UPDATE requests SET draft = ? WHERE id = 27', JSON.stringify({ key: 'demande', message: LOUIS_27, at: Date.now() }));
      if (q) console.log('[fix] message du devis 27', r ? 'prérempli' : `non prérempli (devis déjà enregistré : ${q.written}, brouillon : ${q.draft ? 'oui' : 'non'})`);
      this.run("INSERT OR REPLACE INTO settings (key, value) VALUES ('fix:brouillon-27', ?)", JSON.stringify({ at: Date.now(), done: !!r }));
    }
    // once: Louis Trinquier never came to the workshop (« Déjà client » ticked by mistake): « vous
    // revoir » becomes « vous accueillir » in his quote not sent yet (27 November 2026)
    // Yann Monin's quote (n°30, 28 November 2026): accepted, his appointment agreed on the phone,
    // his deposits received: sent as the quote alone (no booking buttons, no slots), nothing sent now
    if (!this.one("SELECT value FROM settings WHERE key = 'fix:devis-30-seul'")) {
      const q = this.one("SELECT r.devis FROM requests r JOIN clients c ON c.id = r.client_id WHERE r.id = 30 AND lower(c.email) = 'yannmonin37@outlook.fr'");
      let d = null;
      try {
        d = q?.devis ? JSON.parse(q.devis) : null;
      } catch {}
      const done = !!(d && !d.sent);
      if (done) this.run('UPDATE requests SET devis = ? WHERE id = 30', JSON.stringify({ ...d, accept: false, slotsOn: false, slots: [] }));
      this.run("INSERT OR REPLACE INTO settings (key, value) VALUES ('fix:devis-30-seul', ?)", JSON.stringify({ at: Date.now(), done }));
    }
    if (!this.one("SELECT value FROM settings WHERE key = 'fix:devis-27-revoir'")) {
      const q = this.one("SELECT r.devis, r.draft FROM requests r JOIN clients c ON c.id = r.client_id WHERE r.id = 27 AND lower(c.last) = 'trinquier'");
      const fix = (t) => String(t || '').replace(/Au plaisir de vous revoir à l[’']atelier/g, 'Au plaisir de vous accueillir à l’atelier').replace(/,? et ravis? de vous retrouver/g, '');
      const changed = [];
      if (q) {
        let d = null;
        try {
          d = q.devis ? JSON.parse(q.devis) : null;
        } catch {}
        if (d && !d.sent) {
          const before = JSON.stringify(d);
          for (const k of ['message', 'msgAuto']) if (typeof d[k] === 'string') d[k] = fix(d[k]);
          if (JSON.stringify(d) !== before) {
            this.run('UPDATE requests SET devis = ? WHERE id = 27', JSON.stringify(d));
            changed.push('devis');
          }
        }
        let g = null;
        try {
          g = q.draft ? JSON.parse(q.draft) : null;
        } catch {}
        if (g?.message && fix(g.message) !== g.message) {
          this.run('UPDATE requests SET draft = ? WHERE id = 27', JSON.stringify({ ...g, message: fix(g.message) }));
          changed.push('brouillon');
        }
        console.log('[fix] devis 27 « revoir »', changed.length ? `corrigé (${changed.join(', ')})` : `rien à corriger${d?.sent ? ' (déjà envoyé)' : ''}`);
      }
      this.run("INSERT OR REPLACE INTO settings (key, value) VALUES ('fix:devis-27-revoir', ?)", JSON.stringify({ at: Date.now(), changed }));
    }
    if (!this.movedTo) seedGestion(this);
  }

  all(q, ...b) {
    return this.sql.exec(q, ...b).toArray();
  }
  one(q, ...b) {
    return this.all(q, ...b)[0] || null;
  }
  run(q, ...b) {
    this.sql.exec(q, ...b);
  }
  /** the window listed from Google given to the copy (booking/calendar-cache.js): only what changed
   *  is written; what the space wrote after the listing (wrote, gone) is newer and stays as it is */
  calApply(b, now) {
    const listed = Number(b.listed) || now;
    const from = Number(b.from) || 0;
    const to = Number(b.to) || 0;
    // (every event compared each time: what Google says of the whole list is not relied upon)
    const have = new Map(this.all('SELECT id, etag, wrote, gone FROM cal_events').map((r) => [r.id, r]));
    const seen = new Set();
    let put = 0;
    let removed = 0;
    for (const e of Array.isArray(b.events) ? b.events : []) {
      const id = clip(e.id, 300);
      if (!id || seen.has(id)) continue;
      seen.add(id);
      const row = have.get(id);
      if (row && (row.wrote > listed || row.gone > listed)) continue;
      if (row && row.etag === String(e.etag || '') && !row.gone && !row.wrote) continue;
      this.run(
        'INSERT INTO cal_events (id, t0, t1, etag, pos, data, wrote, gone) VALUES (?, ?, ?, ?, ?, ?, 0, 0) ON CONFLICT (id) DO UPDATE SET t0 = excluded.t0, t1 = excluded.t1, etag = excluded.etag, pos = excluded.pos, data = excluded.data, wrote = 0, gone = 0',
        id,
        Number(e.t0) || 0,
        Number(e.t1) || 0,
        String(e.etag || ''),
        Number(e.pos) || 0,
        typeof e.data === 'string' ? e.data : JSON.stringify(e.event || {})
      );
      put++;
    }
    for (const [id, row] of have) {
      if (seen.has(id) || row.wrote > listed) continue;
      this.run('DELETE FROM cal_events WHERE id = ?', id);
      if (!row.gone) removed++;
    }
    this.set('cal:sync', { at: Number(b.now) || now, from, to, etag: String(b.etag || '') });
    if (put + removed) this.set('cal:rev', now);
    return { ok: true, put, removed, n: seen.size };
  }
  /** the copy refreshed from here (the minute's cron only wakes this database up: the listing and
   *  its reading cost the worker nothing, whose time is short on the free plan) */
  async calRefresh(b) {
    const env = this.env;
    if (!env.CALENDAR_WRITE || !env.GOOGLE_SERVICE_ACCOUNT || env.CAL_CACHE === 'off') return { off: true };
    // (Google's token kept in this instance's memory: not asked of this database through itself)
    const g = new Proxy(env, { get: (t, k) => (k === 'ATELIER' ? undefined : t[k]) });
    const now = Number(b.now) || Date.now();
    const today = utcToZoned(now, R.timeZone).date;
    const from = zonedToUtc(addDays(today, -CAL_BACK), '00:00', R.timeZone);
    const to = zonedToUtc(addDays(today, CAL_AHEAD), '00:00', R.timeZone);
    const listed = Date.now();
    const r = await listAllEvents(g, env.CALENDAR_WRITE, from, to);
    // a listing cut short is never taken (the events beyond it would look deleted)
    if (!r.complete) return { ok: false, why: 'listing incomplete' };
    const events = [];
    r.items.forEach((e, pos) => {
      if (!e?.id) return;
      const [t0, t1] = spanOf(e, R.timeZone);
      if (Number.isFinite(t0)) events.push({ id: e.id, t0, t1, etag: versionOf(e), pos, event: e });
    });
    return this.calApply({ from, to, listed, now: Date.now(), etag: r.etag, events }, Date.now());
  }
  setting(key, fallback = null) {
    const r = this.one('SELECT value FROM settings WHERE key = ?', key);
    return r ? JSON.parse(r.value) : fallback;
  }
  set(key, value) {
    this.run('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value', key, JSON.stringify(value));
  }

  /** the promotions of content/promos.js, written once each (then managed from /atelier) */
  seed(now) {
    // the campaigns written in advance (content/campaigns.js): once each, as a draft
    for (const c of campaignSeeds) {
      if (this.setting(`seeded:campaign:${c.id}`)) continue;
      this.saveCampaign(0, { ...c, giftUntil: c.giftUntil ? dayEnd(c.giftUntil) : 0 }, now, c.id);
      this.set(`seeded:campaign:${c.id}`, now);
    }
    for (const p of promoSeeds) {
      // a campaign changed in content/promos.js (`rev` raised): written once more over the database
      const rev = Number(p.rev) || 1;
      if (rev > 1 && this.setting(`seeded:promo:${p.code}`) && Number(this.setting(`seeded:promo:${p.code}:rev`, 1)) < rev) {
        this.run('UPDATE promos SET label = ?, percent = ?, amount = ?, services = ?, max_uses = ?, starts = ?, expires = ?, active = 1 WHERE code = ?', p.label || '', p.percent || 0, p.amount || 0, (p.services || []).join(','), p.maxUses || 0, dayStart(p.starts), dayEnd(p.ends), p.code);
        this.set(`seeded:promo:${p.code}:rev`, rev);
      }
      if (this.setting(`seeded:promo:${p.code}`)) continue;
      if (!this.one('SELECT code FROM promos WHERE code = ?', p.code))
        this.run('INSERT INTO promos (code, label, percent, amount, services, max_uses, starts, expires, active, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)', p.code, p.label || '', p.percent || 0, p.amount || 0, (p.services || []).join(','), p.maxUses || 0, dayStart(p.starts), dayEnd(p.ends), now);
      this.set(`seeded:promo:${p.code}`, now);
      this.set(`seeded:promo:${p.code}:rev`, rev);
    }
    // the single band of the first version (one setting): moved into the table
    const old = this.setting('banner', null);
    if (old) {
      const seed = bannerSeeds.find((x) => x.id === old.id);
      this.run('INSERT OR IGNORE INTO banners (id, theme, title, text, cta, code, starts, expires, active, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', old.id || `b${now}`, seed?.theme || 'classique', seed?.title || '', seed?.text || old.text, seed?.cta || old.cta || 'Réserver', old.code || '', old.starts, old.expires, old.active ? 1 : 0, now);
      this.run('DELETE FROM settings WHERE key = ?', 'banner');
    }
    for (const x of bannerSeeds) {
      const rev = Number(x.rev) || 1;
      if (rev > 1 && this.setting(`seeded:banner:${x.id}`) && Number(this.setting(`seeded:banner:${x.id}:rev`, 1)) < rev) {
        this.run('UPDATE banners SET theme = ?, title = ?, text = ?, cta = ?, code = ?, starts = ?, expires = ?, active = 1 WHERE id = ?', x.theme || 'classique', x.title || '', x.text, x.cta || 'Réserver', x.code || '', dayStart(x.starts), dayEnd(x.ends), x.id);
        this.set(`seeded:banner:${x.id}:rev`, rev);
      }
      if (this.setting(`seeded:banner:${x.id}`)) continue;
      this.run('INSERT OR IGNORE INTO banners (id, theme, title, text, cta, code, starts, expires, active, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)', x.id, x.theme || 'classique', x.title || '', x.text, x.cta || 'Réserver', x.code || '', dayStart(x.starts), dayEnd(x.ends), now);
      this.set(`seeded:banner:${x.id}`, now);
      this.set(`seeded:banner:${x.id}:rev`, rev);
    }
  }

  // ---------------------------------------------------------------- e-mail campaigns
  /** a campaign written or changed (the space, a seed of content/campaigns.js): its id */
  saveCampaign(id, c, now, seed = '') {
    const look = G.looks.some((l) => l.id === c.look) ? c.look : 'or';
    const vals = [
      clip(c.name, 80) || 'Campagne',
      clip(c.subject, 150),
      clip(c.title, 90),
      longText(c.text, 5000),
      longText(c.outro, 2000),
      referralCode(c.code || '').slice(0, 20),
      Math.max(0, Math.min(G.max, round2(c.gift))),
      look,
      Number(c.giftUntil) || 0,
      c.pros ? 1 : 0,
      Math.max(1, Math.min(CR.perDayMax, Math.round(Number(c.perDay) || 60))),
    ];
    if (id) {
      this.run('UPDATE campaigns SET name = ?, subject = ?, title = ?, text = ?, outro = ?, code = ?, gift = ?, look = ?, gift_until = ?, pros = ?, per_day = ? WHERE id = ?', ...vals, id);
      return id;
    }
    this.run('INSERT INTO campaigns (name, subject, title, text, outro, code, gift, look, gift_until, pros, per_day, seed, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', ...vals, seed, now);
    return this.one('SELECT last_insert_rowid() AS id').id;
  }
  /**
   * Who a campaign goes to: the clients (CONFIRMED) with a valid e-mail who did not stop the offers,
   * each address once, the professionals only when asked; never a prospect (CNIL: an offer by
   * e-mail to someone who is not a client needs their consent), unless subscribed to the lettre
   * d'information (news_optin: their consent, confirmed by the link of an e-mail). `rows`: each of them, the ones the
   * workshop took off marked `excluded`; and how many were left aside, and why.
   */
  campaignAudience(c) {
    const off = new Set(jsonList(c.excluded).map(Number));
    const n = { prospects: 0, off: 0, pros: 0, doubles: 0, invalid: 0, excluded: 0, aside: 0 };
    const seen = new Set();
    const rows = [];
    for (const r of this.all(`SELECT c.id, c.first, c.last, lower(trim(c.email)) AS email, c.ctype, c.company, c.news_off, c.camp_off, c.news_optin, ${CONFIRMED} AS confirmed FROM clients c WHERE trim(c.email) <> '' ORDER BY c.last_seen DESC`)) {
      if (!EMAIL_OK.test(r.email)) n.invalid++;
      // (a prospect subscribed to the lettre d'information asked for the offers: in)
      else if (r.confirmed == null && !r.news_optin) n.prospects++;
      else if (r.news_off) n.off++;
      // (taken off an earlier campaign by the workshop: shown, to put back if wanted)
      else if (r.camp_off && !off.has(r.id)) n.aside++;
      else if (r.ctype === 'pro' && !c.pros) n.pros++;
      else if (seen.has(r.email)) n.doubles++;
      else {
        seen.add(r.email);
        const excluded = off.has(r.id);
        if (excluded) n.excluded++;
        rows.push({ id: r.id, first: r.first, last: r.last, email: r.email, company: r.company, pro: r.ctype === 'pro', excluded });
      }
    }
    const noEmail = this.one(`SELECT COUNT(*) AS n FROM clients c WHERE trim(c.email) = '' AND ${CONFIRMED} IS NOT NULL`).n;
    return { rows, count: rows.length - n.excluded, noEmail, ...n };
  }
  /** the campaign with the promotion of its code ({ percent, amount, starts, expires, active } or null) */
  withPromo(c) {
    return c ? { ...c, promo: c.code ? this.one('SELECT percent, amount, starts, expires, active FROM promos WHERE code = ?', c.code) || null : null } : c;
  }
  /** something of the campaigns the screens should show (a batch approved, a click): one row written,
   *  read by « live » (never the sends themselves, read every 30 seconds by each screen) */
  campaignRev(now) {
    this.run("INSERT OR REPLACE INTO settings (key, value) VALUES ('campaign:rev', ?)", String(now));
  }
  /** a campaign's rows by state: { attente, valide, envoi, envoye, erreur, desinscrit, annule, total } */
  campaignCounts(id) {
    const n = { attente: 0, valide: 0, envoi: 0, envoye: 0, erreur: 0, desinscrit: 0, annule: 0 };
    for (const r of this.all('SELECT status, COUNT(*) AS n FROM campaign_sends WHERE campaign = ? GROUP BY status', id)) n[r.status] = r.n;
    return { ...n, total: Object.values(n).reduce((a, x) => a + x, 0) };
  }
  /** the campaign e-mails gone today (Paris), every campaign together: the daily ceiling */
  campaignToday(now) {
    return this.one("SELECT COUNT(*) AS n FROM campaign_sends WHERE status IN ('envoye', 'envoi') AND at >= ?", dayStart(utcToZoned(now, R.timeZone).date)).n;
  }
  /**
   * The day's batch to approve (30 November 2026: the workshop approves each day's e-mails before
   * they leave): the next clients of the queue, as many as the day's ceiling still allows once the
   * e-mails already approved and not sent yet are counted. One taken off: the next one comes in.
   */
  /** the day's batch to tell the workshop about: how many clients, once a day (else 0) */
  campaignAsk(c, now, onlyIfNoneApproved = false) {
    const batch = this.campaignBatch(c, now);
    const key = `campaign:asked:${c.id}:${utcToZoned(now, R.timeZone).date}`;
    if (!batch.rows.length || (onlyIfNoneApproved && batch.valide) || this.setting(key)) return 0;
    this.set(key, now);
    return batch.rows.length;
  }
  /** one client's campaign e-mail made ready (its link to stop the offers, its gift card made once,
   *  the row « envoi »): { item } or { error } — the day's batch, and « Envoyer tout de suite » */
  campaignItem(c, s, now) {
    let token = s.mail_token;
    if (!token) {
      token = hex(16);
      this.run('UPDATE clients SET mail_token = ? WHERE id = ?', token, s.client_id);
    }
    const first = s.kfirst || s.first;
    const last = s.klast || s.last;
    let gift = null;
    if (c.gift > 0) {
      const g = this.route('gift/create', { session: `campagne-${c.id}-${s.client_id}`, amount: c.gift, paid: 0, look: c.look, toName: [niceName(first), niceName(last)].filter(Boolean).join(' '), delivery: 'moi', clientId: s.client_id, source: 'campagne', note: c.name, expires: c.gift_until, live: true }, now);
      if (!g.ok) {
        return { error: g.error || 'Carte cadeau non créée' };
      }
      gift = { ...g.row, viewUrl: g.card.viewUrl };
    }
    this.run("UPDATE campaign_sends SET status = 'envoi', gift = ?, error = '', at = ? WHERE campaign = ? AND client_id = ?", gift?.code || '', now, c.id, s.client_id);
    return { item: { clientId: s.client_id, email: s.email, first, last, token, gift } };
  }
  campaignBatch(c, now) {
    const valide = this.one("SELECT COUNT(*) AS n FROM campaign_sends WHERE campaign = ? AND status = 'valide'", c.id).n;
    const room = Math.max(0, c.per_day - this.campaignToday(now) - valide);
    const rows = room ? this.all("SELECT s.client_id, s.email, s.first, s.last, k.ctype FROM campaign_sends s LEFT JOIN clients k ON k.id = s.client_id WHERE s.campaign = ? AND s.status = 'attente' AND COALESCE(k.camp_off, 0) = 0 AND COALESCE(k.news_off, 0) = 0 ORDER BY s.rowid LIMIT ?", c.id, room) : [];
    const approved = valide ? this.all("SELECT client_id, email, first, last FROM campaign_sends WHERE campaign = ? AND status = 'valide' ORDER BY rowid LIMIT 500", c.id) : [];
    return { rows, room, valide, approved };
  }

  // ---------------------------------------------------------------- codes
  referralStatus(r, now) {
    if (!r) return null;
    // (a voucher of the « Suivi J+7 »: the same code, said as such)
    const bon = String(r.origin || '').startsWith('bon:');
    if (r.used) return { ok: false, error: bon ? 'Ce bon d’achat a déjà été utilisé.' : 'Ce code de parrainage a déjà été utilisé.' };
    if (r.expires < now) return { ok: false, error: bon ? 'Ce bon d’achat a expiré.' : 'Ce code de parrainage a expiré.' };
    return { ok: true, kind: 'parrainage', code: r.code, label: bon ? 'Bon d’achat' : 'Parrainage', owner: r.owner, amount: R.referral.amount, expires: r.expires };
  }
  /** one appointment with its client */
  bookingRow(session) {
    return this.one('SELECT b.*, c.first, c.last, c.phone, c.email, c.plate, c.company FROM bookings b LEFT JOIN clients c ON c.id = b.client_id WHERE b.session = ?', clip(session, 120));
  }
  /** the terms of the professionals (booking/pro-sheet.js PRO_TERMS, changed in the space) */
  proTerms() {
    return { discount: 10, volumeDiscount: 15, volumeFrom: 11, travelFrom: 2, kmRate: '', refClient: 5, refCredit: 5, refMonths: 12, ...(this.setting('proTerms', null) || {}) };
  }
  /** a professional's month: its confirmed appointments (with its code), its discount now */
  proMonth(pro, now) {
    const month = utcToZoned(now, R.timeZone).date.slice(0, 7);
    const rows = pro.code ? this.all("SELECT session, date, time, items, total, paid, vehicle, discount FROM bookings WHERE code = ? AND substr(date, 1, 7) = ? ORDER BY date, time", pro.code, month) : [];
    const T = this.proTerms();
    const n = rows.length;
    const percent = n >= T.volumeFrom - 1 ? Number(T.volumeDiscount) : Number(pro.discount) || Number(T.discount);
    return { month, n, percent, base: Number(pro.discount) || Number(T.discount), volume: Number(T.volumeDiscount), from: Number(T.volumeFrom), rows };
  }
  proStatus(pro, now) {
    if (!pro.sign_pro_at) return { ok: false, error: 'Ce code pro sera actif dès la signature de la convention de partenariat.' };
    if (!hasPlan(pro, 'revente')) return { ok: false, error: 'Ce code pro n’est pas actif.' };
    const m = this.proMonth(pro, now);
    return { ok: true, kind: 'promo', pro: pro.id, code: pro.code, label: `Code pro ${pro.code}`, percent: m.percent, amount: 0, services: [], expires: now + 365 * DAY };
  }
  /** the code a partner gives its clients: −refClient % for them; refCredit % for it, once paid */
  refStatus(pro, now) {
    if (!pro.sign_pro_at) return { ok: false, error: 'Ce code partenaire sera actif dès la signature de la convention de partenariat.' };
    if (!hasPlan(pro, 'apport')) return { ok: false, error: 'Ce code partenaire n’est pas actif.' };
    const T = this.proTerms();
    return { ok: true, kind: 'apport', pro: pro.id, partner: pro.name, code: pro.ref_code, label: `Code partenaire ${pro.ref_code}`, percent: Number(T.refClient) || 0, amount: 0, services: [], expires: now + 365 * DAY };
  }
  /** the codes of a professional, made once from its name, never changed after: its own
   *  (PRO-GARAGE…) and the one for its clients (GARAGE…) */
  proCodes(id) {
    const pro = this.one('SELECT id, name, code, ref_code FROM pros WHERE id = ?', Number(id) || 0);
    if (!pro) return null;
    const taken = (c) => this.one('SELECT code FROM promos WHERE code = ?', c) || this.one('SELECT code FROM codes WHERE code = ?', c) || this.one('SELECT id FROM pros WHERE code = ? OR ref_code = ?', c, c);
    const free = (stem) => {
      let c = stem;
      for (let i = 2; taken(c); i++) c = `${stem}${i}`;
      return c;
    };
    const word = referralCode(pro.name).replace(/-/g, '').replace(/^(GARAGE|SARL|SAS|SASU|EURL|STE|SOCIETE|ETS|AUTOS?)(?=.{3})/, '').slice(0, 8);
    if (!pro.code) {
      pro.code = free(`PRO-${word || 'PARTENAIRE'}`);
      this.run('UPDATE pros SET code = ? WHERE id = ?', pro.code, pro.id);
    }
    if (!pro.ref_code) {
      // for the clients, a name they recognise: « Auto Plus » → AUTOPLUS (PRO-PLUS for itself)
      const full = referralCode(pro.name).replace(/-/g, '').slice(0, 10);
      const ref = word.length >= 5 ? word : full.length >= 4 ? full : `${full || 'PARTENAIRE'}37`;
      pro.ref_code = free(ref);
      this.run('UPDATE pros SET ref_code = ? WHERE id = ?', pro.ref_code, pro.id);
    }
    return pro;
  }
  /** the file being imported, as the workshop maps its columns: what each line becomes — a new
   *  client, a known one completed (or already complete), a line of the file merged with an earlier
   *  one, or skipped. Nothing written: the preview, then the import (import/run) */
  importPlan(token, asked) {
    const d = this.setting('importDraft', null);
    if (!d || !token || d.token !== token) return null;
    const map = d.header.map((_, i) => (Array.isArray(asked) && asked[i] != null && fieldOk(asked[i]) ? asked[i] : d.map[i] || ''));
    const rows = this.all('SELECT line, cells FROM import_rows ORDER BY i').map((r) => ({ line: r.line, cells: JSON.parse(r.cells) }));
    const recs = new Map();
    const byEmail = new Map();
    const byPhone = new Map();
    const byPlate = new Map();
    const byName = new Map();
    const index = (key, r) => {
      if (r.email) byEmail.set(String(r.email).toLowerCase(), key);
      if (phoneKey(r.phone)) byPhone.set(phoneKey(r.phone), key);
      for (const p of [r.plate, ...String(r.vehicles || '').split(' · ').map((v) => v.split(' — ')[1])]) if (plateKey(p).length >= 5) byPlate.set(plateKey(p), key);
      const nk = norm(`${r.first} ${r.last}`);
      if (nk.length >= 4) byName.set(nk, [...new Set([...(byName.get(nk) || []), key])]);
    };
    for (const c of this.all(`SELECT id, first, last, email, phone, vehicles, plate, source, notes, ctype, company, created, ${CONFIRMED} AS confirmed FROM clients c`)) {
      recs.set(`c${c.id}`, { ...c });
      index(`c${c.id}`, c);
    }
    // a line's client added to a record: only what it lacks (nothing overwritten)
    const merge = (r, c) => {
      let changed = false;
      const fill = (k, v) => {
        if (v && !r[k]) {
          r[k] = v;
          changed = true;
        }
      };
      fill('first', c.first);
      fill('last', c.last);
      fill('email', c.email);
      fill('phone', c.phone);
      fill('source', c.source);
      fill('ctype', c.type);
      fill('company', c.company);
      fill('plate', c.plate);
      const bare = (v) => norm(String(v).replace(/\s*\((19|20)\d{2}\)\s*$/, ''));
      const list = String(r.vehicles || '').split(' · ').map((v) => v.trim()).filter(Boolean);
      if (c.vehicle && !list.some((v) => (c.plate && plateKey(v.split(' — ')[1]) === plateKey(c.plate)) || bare(v.split(' — ')[0]) === bare(c.vehicle))) {
        list.push(c.plate ? `${c.vehicle} — ${c.plate}` : c.vehicle);
        r.vehicles = list.join(' · ').slice(0, 600);
        changed = true;
      }
      const lines = String(c.notes || '').split('\n').filter((l) => l && !String(r.notes || '').includes(l));
      if (lines.length) {
        r.notes = [r.notes, ...lines].filter(Boolean).join('\n').slice(0, 2000);
        changed = true;
      }
      if (c.created && (!r.created || c.created < r.created)) {
        r.created = c.created;
        changed = true;
      }
      return changed;
    };
    const actions = [];
    for (const { line, cells } of rows) {
      const c = rowToClient(cells, d.header, map);
      if (!c.first && !c.last && !c.email && !c.phone) {
        actions.push({ line, kind: 'skip', c });
        continue;
      }
      const pk = phoneKey(c.phone);
      const nk = norm(`${c.first} ${c.last}`);
      let key = (c.email && byEmail.get(c.email)) || (pk && byPhone.get(pk)) || '';
      // the same plate: the same client if the same family name, or no e-mail nor phone to tell
      // (a car sold keeps its plate)
      if (!key && plateKey(c.plate).length >= 5) {
        const k = byPlate.get(plateKey(c.plate));
        const r = k && recs.get(k);
        if (r && ((!c.email && !pk) || (norm(c.last) && norm(r.last) === norm(c.last)))) key = k;
      }
      // the same name: the same client when one of the two has no e-mail nor phone
      if (!key && nk.length >= 4)
        key =
          (byName.get(nk) || []).find((k) => {
            const r = recs.get(k);
            return (!c.email && !pk) || (!r.email && !phoneKey(r.phone));
          }) || '';
      if (key) {
        const r = recs.get(key);
        const changed = merge(r, c);
        if (changed && key[0] === 'c') r._touched = true;
        index(key, r);
        actions.push({ line, kind: key[0] === 'c' ? (changed ? 'update' : 'same') : 'dup', key, c, who: `${r.first || ''} ${r.last || ''}`.trim() || r.email || r.phone, id: r.id || 0, first: r._line || 0 });
      } else {
        const r = { id: 0, first: '', last: '', email: '', phone: '', vehicles: '', plate: '', source: '', notes: '', ctype: '', company: '', created: 0, _line: line };
        merge(r, c);
        recs.set(`n${line}`, r);
        index(`n${line}`, r);
        actions.push({ line, kind: 'new', key: `n${line}`, c });
      }
    }
    return { d, map, recs, actions };
  }
  /** a partner's credit: what is left (the gains not spent nor expired), what ends within 30 days */
  proCredit(id, now) {
    const rows = this.all('SELECT * FROM pro_credits WHERE pro_id = ? ORDER BY at DESC, id DESC', Number(id) || 0);
    const live = rows.filter((r) => r.kind === 'gain' && r.rest > 0.004 && r.expires > now);
    return {
      balance: round2(live.reduce((a, r) => a + r.rest, 0)),
      soon: round2(live.filter((r) => r.expires < now + 30 * DAY).reduce((a, r) => a + r.rest, 0)),
      earned: round2(rows.filter((r) => r.kind === 'gain').reduce((a, r) => a + r.amount, 0)),
      used: round2(rows.filter((r) => r.kind === 'use').reduce((a, r) => a + r.amount, 0)),
      rows: rows.slice(0, 80).map((r) => ({ ...r })),
      // the codes made from it: used, to use (cancellable), expired
      codes: this.all("SELECT c.code, c.amount, c.label, c.at, p.expires, p.uses, p.active FROM pro_credits c JOIN promos p ON p.code = c.code WHERE c.pro_id = ? AND c.kind = 'use' AND c.code <> '' ORDER BY c.at DESC LIMIT 30", Number(id) || 0).map((r) => ({ ...r })),
    };
  }
  /** a client sent by a partner (its code), paid in full or handed back: the partner's credit,
   *  once — refCredit % of the price before discount, for refMonths months */
  creditFor(session, now) {
    const bk = this.one('SELECT b.*, c.first, c.last FROM bookings b LEFT JOIN clients c ON c.id = b.client_id WHERE b.session = ?', clip(session, 120));
    if (!bk || bk.code_kind !== 'apport' || !bk.code || bk.cancelled || !bk.live) return null;
    if (!(bk.paid >= bk.total - 0.01 || bk.stage === 'rendu')) return null;
    const pro = this.one('SELECT id FROM pros WHERE ref_code = ?', bk.code);
    if (!pro || this.one("SELECT id FROM pro_credits WHERE kind = 'gain' AND session = ?", bk.session)) return null;
    const T = this.proTerms();
    const amount = round2((((Number(bk.total) || 0) + (Number(bk.discount) || 0)) * (Number(T.refCredit) || 0)) / 100);
    if (!(amount > 0)) return null;
    const label = [[bk.first, bk.last ? `${String(bk.last).trim()[0]}.` : ''].filter(Boolean).join(' '), bk.vehicle].filter(Boolean).join(' · ');
    this.run('INSERT INTO pro_credits (pro_id, kind, amount, rest, session, label, at, expires) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', pro.id, 'gain', amount, amount, bk.session, clip(label, 120), now, addMonths(now, Number(T.refMonths) || 12));
    return { pro: pro.id, amount };
  }
  /** spends a partner's credit, the oldest first: [{ id, take, expires }] (to give it back) */
  spendCredit(proId, amount, now) {
    const took = [];
    let left = round2(amount);
    for (const g of this.all("SELECT id, rest, expires FROM pro_credits WHERE pro_id = ? AND kind = 'gain' AND rest > 0 AND expires > ? ORDER BY expires, id", proId, now)) {
      if (left <= 0.004) break;
      const take = round2(Math.min(g.rest, left));
      this.run('UPDATE pro_credits SET rest = ? WHERE id = ?', round2(g.rest - take), g.id);
      took.push({ id: g.id, take, expires: g.expires });
      left = round2(left - take);
    }
    return took;
  }
  /** a payment on an appointment (once per ref); a client sent by a partner, now paid: its credit */
  addPayment(session, amount, ref, how, now) {
    const row = this.one('SELECT * FROM bookings WHERE session = ?', clip(session, 120));
    if (!row) return { ok: false, error: 'Rendez-vous introuvable.' };
    const payments = (() => {
      try {
        return JSON.parse(row.payments || '[]');
      } catch {
        return [];
      }
    })();
    if (payments.some((p) => p.ref === ref)) return { ok: true, again: true, booking: row };
    const sum = round2(amount);
    // the same payment taken twice at the workshop (a double tap on « Espèces », the form sent
    // again): the same way, the same amount, within 10 minutes, counted once (25 November 2026)
    if (MANUAL_PAY.includes(how) && payments.some((p) => p.how === how && round2(p.amount) === sum && Math.abs(now - (Number(p.at) || 0)) < 10 * 60000)) return { ok: true, again: true, booking: row };
    payments.push({ ref: clip(ref, 120), amount: sum, at: now, ...(how ? { how: clip(how, 12) } : {}) });
    this.run('UPDATE bookings SET paid = ?, payments = ? WHERE session = ?', round2(row.paid + sum), JSON.stringify(payments), row.session);
    this.creditFor(row.session, now);
    return { ok: true, booking: this.one('SELECT b.*, c.first, c.last, c.phone, c.email FROM bookings b LEFT JOIN clients c ON c.id = b.client_id WHERE b.session = ?', row.session) };
  }
  promoStatus(p, now) {
    if (!p) return null;
    if (!p.active) return { ok: false, error: 'Ce code promo n’est pas valable en ce moment.' };
    if (now < p.starts) {
      const d = (ms) => new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: R.timeZone }).format(new Date(ms)).replace(/ 1 (\p{L}+)$/u, ' 1er $1');
      return { ok: false, error: d(p.starts) === d(p.expires) ? `Le code ${p.code} est valable le ${d(p.starts)} seulement : réservez ce jour-là pour en profiter.` : `Le code ${p.code} sera valable à partir du ${d(p.starts)}.` };
    }
    if (p.expires < now) return { ok: false, error: 'Ce code promo a expiré.' };
    if (p.max_uses && p.uses >= p.max_uses) return { ok: false, error: 'Ce code promo a déjà été utilisé le nombre de fois prévu.' };
    return { ok: true, kind: 'promo', code: p.code, label: `Code ${p.code}`, percent: p.percent || 0, amount: p.amount || 0, services: p.services ? p.services.split(',') : [], expires: p.expires, members: !!p.members };
  }

  // ---------------------------------------------------------------- gift cards
  /** what is left on a card once the parts set aside by payments under way are taken off */
  available(g, now, except = '') {
    this.run('DELETE FROM gift_holds WHERE expires < ?', now);
    const held = this.one('SELECT COALESCE(SUM(amount), 0) AS n FROM gift_holds WHERE code = ? AND ref <> ?', g.code, String(except)).n;
    return Math.max(0, round2(g.balance - held));
  }
  /**
   * A « bon d'achat » of the Suivi J+7 (codes, origin bon:…) as what it is to the client: a gift
   * card of the same code (made the first time it is typed or viewed, 30 November 2026), so that
   * it goes in the « Carte cadeau » field, with one promotion code, and never with another card.
   * Its card, if it has one; null if it is not a voucher still to use.
   */
  voucherGift(code, now) {
    const known = this.one('SELECT * FROM gifts WHERE code = ?', code);
    if (known) return known;
    const r = this.one("SELECT * FROM codes WHERE code = ? AND origin LIKE 'bon:%'", code);
    if (!r || r.used || r.expires < now) return null;
    this.run(
      'INSERT INTO gifts (code, token, amount, balance, look, to_name, client_id, session, paid, source, note, live, created, expires) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 1, ?, ?)',
      r.code, hex(12), R.referral.amount, R.referral.amount, 'or', clip(r.owner, 60), r.client_id || 0, r.origin, 'suivi', 'Bon d’achat du Suivi J+7', now, r.expires
    );
    return this.one('SELECT * FROM gifts WHERE code = ?', code);
  }
  giftStatus(g, now) {
    if (!g) return null;
    const day = premier(new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: R.timeZone }).format(new Date(g.expires)));
    if (g.expires < now) return { ok: false, kind: 'cadeau', error: `Cette carte cadeau a expiré le ${day}.` };
    const balance = this.available(g, now);
    if (balance < 0.01) return { ok: false, kind: 'cadeau', error: g.balance < 0.01 ? 'Cette carte cadeau a déjà été entièrement utilisée.' : 'Cette carte cadeau sert déjà à un paiement en cours : réessayez dans une demi-heure.' };
    return { ok: true, kind: 'cadeau', code: g.code, label: g.source === 'suivi' ? 'Bon d’achat' : 'Carte cadeau', balance, amount: g.amount, expires: g.expires, owner: g.to_name };
  }
  /** a card as its holder sees it (the site's pages); the recipient's e-mail masked */
  publicCard(g, now) {
    const status = g.expires < now ? 'expiree' : g.balance < 0.01 ? 'epuisee' : 'active';
    const site = String(this.env.SITE_URL || B.siteUrl).replace(/\/$/, '');
    return { code: g.code, token: g.token, amount: g.amount, balance: round2(g.balance), look: g.look, toName: g.to_name, sender: g.sender, message: g.message, delivery: g.delivery, toEmail: maskEmail(g.to_email), sendOn: g.send_on, sendTime: g.delivery === 'destinataire' ? g.send_time || G.sendTime : '', sent: !!g.sent, created: g.created, expires: g.expires, status, viewUrl: `${site}/carte-cadeau/voir/?c=${encodeURIComponent(g.code)}&t=${g.token}` };
  }
  /** a card used (once for each `ref`: a booking confirmed twice is counted once); its hold goes */
  giftUse(b, now) {
    const g = this.one('SELECT * FROM gifts WHERE code = ?', referralCode(b.code));
    if (!g) return { ok: false, error: 'Carte cadeau introuvable.' };
    const ref = clip(b.ref, 120);
    const uses = jsonList(g.uses);
    if (ref && uses.some((u) => u.ref === ref)) return { ok: true, again: true, balance: g.balance };
    this.run('DELETE FROM gift_holds WHERE ref = ?', ref);
    // a payment already made with the card set aside: honoured even past its date
    if (!b.held && g.expires < now) return { ok: false, error: 'Cette carte cadeau a expiré.' };
    const amount = Math.min(round2(b.amount), b.held ? g.balance : this.available(g, now));
    if (!(amount > 0)) return { ok: false, error: 'Plus rien sur cette carte cadeau.' };
    uses.push({ ref, amount, at: now, by: clip(b.by, 80), where: clip(b.where, 60) });
    const balance = round2(g.balance - amount);
    this.run('UPDATE gifts SET balance = ?, uses = ? WHERE code = ?', balance, JSON.stringify(uses).slice(0, 8000), g.code);
    return { ok: true, used: amount, balance };
  }

  // ---------------------------------------------------------------- SOLAR CAR Premium
  memberStatus(m, now) {
    if (!m) return null;
    if (m.expires < now) return { ok: false, kind: 'premium', error: `Cette carte Premium a expiré le ${premier(new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: R.timeZone }).format(new Date(m.expires)))} : renouvelez-la sur la page SOLAR CAR Premium.` };
    return { ok: true, kind: 'premium', code: m.number, label: 'Carte Premium', owner: m.first, percent: P.percent, amount: 0, services: [], expires: m.expires, members: true };
  }
  /** the member of an e-mail or a client (the most recent card), with `active` */
  memberOf({ email = '', clientId = 0 }, now) {
    const e = clip(email, 120).toLowerCase();
    const m = this.one('SELECT * FROM members WHERE (email <> \'\' AND email = ?) OR (client_id > 0 AND client_id = ?) ORDER BY expires DESC LIMIT 1', e || '#', Number(clientId) || -1);
    return m ? { ...m, active: m.expires >= now } : null;
  }
  /** the appointments made as a member, the tier, the next, the gifts */
  memberState(m) {
    const visits = this.one('SELECT COUNT(*) AS n FROM bookings WHERE member = ? AND counted > 0', m.number).n;
    const tier = tierOf(visits);
    const next = nextTier(visits);
    const gifts = jsonList(m.gifts).map((x) => ({ ...x, label: P.tiers.find((t) => t.id === x.tier)?.label || x.tier, gift: P.tiers.find((t) => t.id === x.tier)?.gift || '' }));
    return { visits, tier: { id: tier.id, label: tier.label }, next: next ? { id: next.id, label: next.label, visits: next.visits, gift: next.gift } : null, gifts, pending: gifts.filter((x) => !x.given) };
  }
  /** the member's referral code (20 € to a relative): a fresh one once the last is used or over */
  memberReferral(m, now) {
    const base = `premium-${m.number}`;
    let r = this.one('SELECT * FROM codes WHERE origin LIKE ? AND used = 0 AND expires > ? ORDER BY created DESC LIMIT 1', `${base}%`, now);
    if (!r) {
      const n = this.one('SELECT COUNT(*) AS n FROM codes WHERE origin LIKE ?', `${base}%`).n;
      const c = this.route('code/create', { owner: m.first || m.last, email: m.email, origin: n ? `${base}-${n + 1}` : base, clientId: m.client_id }, now);
      r = { code: c.code, expires: c.expires };
    }
    return { code: r.code, amount: R.referral.amount, expires: r.expires };
  }
  /** a member as they see themselves (the site's pages: the card, « Mon espace Premium ») */
  publicMember(m, now, today) {
    const s = this.memberState(m);
    const site = String(this.env.SITE_URL || B.siteUrl).replace(/\/$/, '');
    const day = today || utcToZoned(now, R.timeZone).date;
    const bookings = this.all("SELECT * FROM bookings WHERE (client_id > 0 AND client_id = ?) OR (member <> '' AND member = ?) ORDER BY date DESC, time DESC LIMIT 50", m.client_id || -1, m.number).map((b) => ({
      date: b.date,
      time: b.time,
      items: jsonList(b.items).map((i) => i.label),
      total: b.total,
      paid: b.paid,
      left: Math.max(0, round2(b.total - b.paid)),
      upcoming: b.date >= day,
    }));
    const offers = this.all('SELECT * FROM promos WHERE members = 1 AND active = 1 AND starts <= ? AND expires >= ? AND (max_uses = 0 OR uses < max_uses) ORDER BY expires', now, now).map((p) => ({ code: p.code, label: p.label, percent: p.percent, amount: p.amount, expires: p.expires }));
    return {
      number: m.number,
      token: m.token,
      firstName: m.first,
      lastName: m.last,
      email: maskEmail(m.email),
      since: m.since,
      expires: m.expires,
      active: m.expires >= now,
      percent: P.percent,
      visits: s.visits,
      tier: s.tier,
      next: s.next,
      gifts: s.gifts.map((x) => ({ tier: x.tier, label: x.label, gift: x.gift, reached: x.reached, given: x.given || 0 })),
      referral: m.expires >= now ? this.memberReferral(m, now) : null,
      bookings,
      offers,
      cardUrl: `${site}/premium/carte/?n=${encodeURIComponent(m.number)}&t=${m.token}`,
    };
  }

  // ---------------------------------------------------------------- clients
  /** finds the client (same e-mail, else same phone number) or adds them; fills what was missing */
  upsertClient(c, now, origin) {
    const email = clip(c.email, 120).toLowerCase();
    const phone = clip(c.phone, 30);
    let row = email ? this.one('SELECT * FROM clients WHERE email = ? ORDER BY id LIMIT 1', email) : null;
    if (!row && digits(phone).length === 9) row = this.all('SELECT * FROM clients WHERE phone <> ?', '').find((r) => digits(r.phone) === digits(phone)) || null;
    const vehicle = clip(c.vehicle, 80);
    const company = clip(c.company, 120);
    if (!row) {
      this.run('INSERT INTO clients (first, last, email, phone, vehicles, plate, source, notes, origin, created, last_seen, company, ctype) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', clip(c.firstName, 60), clip(c.lastName, 60), email, phone, vehicle, clip(c.plate, 15).toUpperCase(), clip(c.source, 180), clip(c.notes, 2000), clip(origin, 40), now, now, company, company ? 'pro' : '');
      return this.one('SELECT last_insert_rowid() AS id').id;
    }
    const vehicles = row.vehicles ? row.vehicles.split(' · ') : [];
    if (vehicle && !vehicles.some((v) => v.toLowerCase() === vehicle.toLowerCase())) vehicles.push(vehicle);
    this.run(
      'UPDATE clients SET first = ?, last = ?, email = ?, phone = ?, vehicles = ?, plate = ?, source = ?, last_seen = ? WHERE id = ?',
      row.first || clip(c.firstName, 60),
      row.last || clip(c.lastName, 60),
      row.email || email,
      phone || row.phone,
      vehicles.join(' · ').slice(0, 300),
      clip(c.plate, 15).toUpperCase() || row.plate,
      row.source || clip(c.source, 180),
      Math.max(now, row.last_seen),
      row.id
    );
    if (company && !row.company) this.run("UPDATE clients SET company = ?, ctype = CASE WHEN ctype = '' THEN 'pro' ELSE ctype END WHERE id = ?", company, row.id);
    return row.id;
  }

  /** a certificate without an appointment, shaped as one (its client, its car, its papers) */
  paperRow(id) {
    const p = this.one('SELECT p.*, c.first, c.last, c.phone, c.email, c.plate AS client_plate, c.company, c.vehicles AS client_vehicles, c.abby_id AS client_abby FROM papers p LEFT JOIN clients c ON c.id = p.client_id WHERE p.id = ?', id);
    if (!p) return null;
    const { id: n, client_plate, ...rest } = p;
    return { ...rest, session: `papier-${n}`, paper: n, plate: p.plate || client_plate || '', date: '', time: '', minutes: 0, items: '[]', total: 0, discount: 0, paid: 0, payments: '[]', code: '', code_kind: '', mode: 'none', event: '', live: 1, stage: 'rendu', checkin: '', invoice: '' };
  }

  clientCard(id) {
    const c = this.one(`SELECT c.*, ${CONFIRMED} AS confirmed FROM clients c WHERE c.id = ?`, id);
    if (!c) return null;
    return {
      ...c,
      bookings: this.all('SELECT * FROM bookings WHERE client_id = ? ORDER BY date DESC, time DESC', id),
      requests: this.all('SELECT * FROM requests WHERE client_id = ? ORDER BY at DESC', id),
      papers: this.all('SELECT * FROM papers WHERE client_id = ? ORDER BY created DESC', id),
      codes: this.all('SELECT * FROM codes WHERE client_id = ? OR (email <> ? AND email = ?) ORDER BY created DESC', id, '', c.email || '#'),
      gifts: this.all("SELECT * FROM gifts WHERE client_id = ? OR (buyer_email <> '' AND buyer_email = ?) ORDER BY created DESC", id, c.email || '#'),
      member: (() => {
        const m = this.memberOf({ email: c.email, clientId: id }, Date.now());
        return m ? { ...m, ...this.memberState(m) } : null;
      })(),
    };
  }

  // ---------------------------------------------------------------- requests
  async fetch(req) {
    const path = new URL(req.url).pathname.slice(1);
    if (path === 'where' || path.startsWith('move/')) return this.moving(req, path);
    // while the database is copied to its new instance (seconds), the requests wait at the door;
    // a door left closed (the copy stopped half-way) opens by itself
    if (this.mv.on) {
      const left = this.mv.until - Date.now();
      if (left > 0) {
        let timer;
        await Promise.race([this.mv.wait, new Promise((ok) => (timer = setTimeout(ok, left)))]);
        clearTimeout(timer);
      }
      if (this.mv.on && Date.now() >= this.mv.until) reopen(this.mv);
    }
    // moved: the caller sends its request to the new instance (store.js atelierFetch)
    if (this.movedTo) return new Response(JSON.stringify({ moved: this.movedTo }), { status: 410, headers: { 'content-type': 'application/json', 'x-moved': this.movedTo } });
    this.busy++;
    try {
      return await this.handle(req, path);
    } finally {
      this.busy--;
    }
  }

  /** the move of the database (booking/move.js): where it runs, how much it holds, its steps */
  async moving(req, path) {
    if (path === 'where') {
      const t = await fetch('https://www.cloudflare.com/cdn-cgi/trace').then((r) => r.text()).catch(() => '');
      return Response.json({ colo: (t.match(/colo=(\w+)/) || [])[1] || '', loc: (t.match(/loc=(\w+)/) || [])[1] || '', moved: this.movedTo });
    }
    const b = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
    // (this instance receives a copy: only while it holds nothing of its own)
    const blank = () => !['clients', 'bookings', 'requests', 'messages'].some((t) => this.one(`SELECT 1 AS x FROM ${t} LIMIT 1`));
    const got = await receive(this.sql, path, b, { ...this.flags, blank });
    if (got) return Response.json(got);
    if (path === 'move/start') {
      // nothing half-done when the door closes (a quote being received, an e-mail being read)
      for (let i = 0; this.busy > 0 && i < 100; i++) await new Promise((ok) => setTimeout(ok, 100));
      if (this.busy > 0) return Response.json({ ok: false, error: 'La base est occupée : réessayez dans un instant.' });
      this.mv.to = 'eu';
    }
    const to = this.mv.to || 'eu';
    const send = (p, body) =>
      atelierStub(this.env, to)
        .fetch(`https://atelier/${p}`, { method: 'POST', body: JSON.stringify(body) })
        .then(async (r) => (r.ok ? r.json() : { ok: false, error: `${r.status} ${(await r.text()).slice(0, 200)}` }));
    const out = await give(this.sql, path, b, this.mv, { ...this.flags, name: to, send });
    if (out?.ok && out.moved) this.movedTo = out.moved;
    return out ? Response.json(out) : new Response('not found', { status: 404 });
  }

  async handle(req, path) {
    // a quote request from the site's form: its photos are heavy, read and sent from here
    if (path === 'quote/submit') return Response.json(await this.quote(req));
    // the workshop's answer written in its space (multipart, with files)
    if (path === 'quote/reply') return Response.json(await this.quoteReply(req));
    if (path === 'client/write') return Response.json(await this.clientWrite(req));
    // an e-mail to the discussion relay (booking/worker.js, email handler)
    if (path === 'mail/in') return Response.json(await this.mailIn(req));
    // a file of a discussion, as it is
    // a photo of an appointment, as it is
    if (path === 'rdv/file') {
      const f = this.one('SELECT type, data FROM rdv_files WHERE id = ?', Number(new URL(req.url).searchParams.get('id')));
      return f?.data ? new Response(f.data, { headers: { 'content-type': f.type || 'image/jpeg' } }) : new Response('not found', { status: 404 });
    }
    // the receipt of an expense (« Dépenses »), as it is
    if (path === 'gestion/ticket') return expenseFile(this, new URL(req.url).searchParams.get('id'));
    // a professional's logo, as it is
    if (path === 'pro/logo') {
      const f = this.one('SELECT logo, logo_type FROM pros WHERE id = ? AND logo IS NOT NULL', Number(new URL(req.url).searchParams.get('id')));
      return f?.logo ? new Response(f.logo, { headers: { 'content-type': f.logo_type || 'image/png' } }) : new Response('not found', { status: 404 });
    }
    if (path === 'file/raw') {
      const f = this.one('SELECT name, type, data FROM files WHERE id = ?', Number(new URL(req.url).searchParams.get('id')));
      return f ? new Response(f.data, { headers: { 'content-type': f.type || 'application/octet-stream', 'x-name': encodeURIComponent(f.name) } }) : new Response('not found', { status: 404 });
    }
    const b = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
    // the agenda's copy refreshed from Google (booking/calendar-cache.js)
    if (path === 'cal/refresh') return Response.json(await this.calRefresh(b).catch((err) => ({ ok: false, error: String(err.message || err).slice(0, 200) })));
    // several requests in one journey (store.js db): each answered in its turn, { v } or { e }
    if (path === 'batch') {
      const out = [];
      for (const [p, body] of Array.isArray(b.calls) ? b.calls.slice(0, 40) : []) {
        try {
          const at = Number(body?.now) || Date.now();
          this.seed(at);
          const v = ALONE.test(String(p)) ? undefined : this.route(String(p), body || {}, at);
          out.push(v === undefined ? { e: '404 not found' } : { v });
        } catch (err) {
          out.push({ e: `500 ${String(err?.message || err).slice(0, 200)}` });
        }
      }
      return Response.json(out);
    }
    if (path === 'quote/accept') return Response.json(await this.quoteAccept(b, Number(b.now) || Date.now()));
    // a client file: unzipped and read here (the platform's inflate is asynchronous)
    if (path === 'clients/import/parse') {
      try {
        b.rows = await readTable(clip(b.name, 120), Uint8Array.from(atob(String(b.data || '')), (ch) => ch.charCodeAt(0)));
      } catch (err) {
        b.readError = err.message || 'illisible';
      }
      delete b.data;
    }
    const now = Number(b.now) || Date.now();
    this.seed(now);
    const out = this.route(path, b, now);
    return out === undefined ? new Response('not found', { status: 404 }) : Response.json(out);
  }

  /**
   * POST quote/submit (booking/worker.js, /api/demande): a quote request from the site's form.
   * Checked, written into the client file, then e-mailed (booking/mail.js): to the workshop, with
   * its photos, and an acknowledgment to the client. The same request sent again within 30 minutes
   * is answered « received » without a second e-mail. The request is removed again when the
   * workshop's e-mail cannot go out: the visitor is told so and can send it again.
   * Copies sent by an older page (no `v`, the form then went through FormSubmit): written only.
   * Answer: { ok, ack (the client got their acknowledgment), duplicate } or { ok: false, status, error }.
   */
  async quote(req) {
    const now = Number(req.headers.get('x-now')) || Date.now();
    this.seed(now);
    let d;
    try {
      d = await readQuote(req);
    } catch {
      return { ok: false, status: 400, error: 'Demande illisible.' };
    }
    if (!d || typeof d !== 'object') return { ok: false, status: 400, error: 'Demande illisible.' };
    // the field hidden from people, filled by robots: « received », nothing done
    if (String(d.trap || '').trim()) return { ok: true, ack: false };
    const email = clip(d.email, 120);
    const customer = { firstName: clip(d.firstName, 60), lastName: clip(d.lastName, 60), email, phone: clip(d.phone, 30), vehicle: [clip(d.make, 40), clip(d.model, 40), clip(d.year, 4)].filter(Boolean).join(' '), source: howHeardText(d.source?.channels, d.source?.other).slice(0, 180) };
    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
    if (!d.v) {
      if (validEmail && (customer.lastName || customer.firstName)) {
        const codeLine = await this.codeLine(d.code, now);
        this.route('request/add', { customer, services: d.services, wish: d.wish, message: `${codeLine ? `${codeLine}\n\n` : ''}${String(d.message || '').slice(0, 2000)}` }, now);
      }
      return { ok: true, silent: true };
    }
    const message = String(d.message ?? '').replace(/\r\n?/g, '\n').trim().slice(0, 2000);
    const services = clip(d.services, 300);
    const missing = [
      [customer.lastName, 'votre nom'],
      [customer.firstName, 'votre prénom'],
      [validEmail, 'une adresse e-mail valide'],
      [customer.phone.replace(/\D/g, '').length >= 10, 'un numéro de téléphone'],
      [clip(d.make, 40) && clip(d.model, 40), 'la marque et le modèle du véhicule'],
      [services, 'la prestation souhaitée'],
      [message, 'votre message'],
      [d.consent === true || d.consent === 'on', 'votre accord pour l’utilisation de vos données'],
    ]
      .filter(([ok]) => !ok)
      .map(([, what]) => what);
    if (missing.length) return { ok: false, status: 400, error: `Il manque ${missing.join(', ')}.` };
    const files = quoteFiles(d.files);
    if (files.reduce((a, f) => a + f.size, 0) > 10.5 * 1024 * 1024) return { ok: false, status: 413, error: 'Pièces jointes trop lourdes : 10 Mo maximum au total.' };
    const code = await this.codeLine(d.code, now);
    const wish = clip(d.wish, 120);
    const stored = `${code ? `${code}\n\n` : ''}${message}`.slice(0, 2000);
    // the same request again (a second tap, a retry after an answer that got lost): already here
    const twice = this.one(
      'SELECT r.id FROM requests r JOIN clients c ON c.id = r.client_id WHERE c.email = ? AND r.vehicle = ? AND r.services = ? AND r.message = ? AND r.at > ? LIMIT 1',
      email.toLowerCase(),
      clip(customer.vehicle, 80),
      services,
      stored,
      now - 30 * 60000
    );
    if (twice) return { ok: true, ack: false, duplicate: true };
    const { requestId } = this.route('request/add', { customer, services, wish, message: stored }, now);
    const env = this.env;
    const drop = () => this.forget([requestId]);
    if (!env.RESEND_API_KEY || !env.NOTIFY_TO) {
      drop();
      console.error('[quote] no e-mail settings (RESEND_API_KEY, NOTIFY_TO)');
      return { ok: false, status: 503, error: 'Envoi indisponible.' };
    }
    // the discussion: its number in the subject, the key of the accept link, the request as its first message
    const subject = quoteSubject({ id: requestId, vehicle: clip(customer.vehicle, 80), services });
    this.run('UPDATE requests SET token = ?, subject = ?, status = ?, status_at = ? WHERE id = ?', hex(16), subject, 'nouveau', now, requestId);
    this.addMessage(requestId, { at: now, dir: 'in', via: 'site', text: stored, files: files.map((f) => ({ filename: f.filename, type: f.type, bytes: bytesOf(f.content) })) });
    // the acknowledgment to the visitor: once a day for an address, and none at all past 30 requests
    // in an hour (a script sending the form with other people's addresses gets nothing out)
    const mine = this.one('SELECT COUNT(*) AS n FROM requests r JOIN clients c ON c.id = r.client_id WHERE c.email = ? AND r.at > ? AND r.id <> ?', email.toLowerCase(), now - DAY, requestId).n;
    const hour = this.one('SELECT COUNT(*) AS n FROM requests WHERE at > ?', now - 3600000).n;
    const q = { id: requestId, at: now, c: customer, vehicle: customer.vehicle, services, wish, code, source: customer.source, message, files, ack: !mine && hour <= 30 };
    try {
      let sent;
      try {
        sent = await sendQuoteMails(env, q);
      } catch (err) {
        // attachments the sending service refuses: the request goes out without them
        if (!files.length || !/^resend 4\d\d/.test(err.message) || /429/.test(err.message)) throw err;
        console.error('[quote] attachments refused', err.message);
        sent = await sendQuoteMails(env, { ...q, files: [], message: `${message}\n\n(${files.length} pièce${files.length > 1 ? 's' : ''} jointe${files.length > 1 ? 's' : ''} n’${files.length > 1 ? 'ont' : 'a'} pas pu être transmise${files.length > 1 ? 's' : ''} : à redemander.)` });
      }
      return { ok: true, ack: sent.client, n: requestId, who: [customer.firstName, customer.lastName].filter(Boolean).join(' '), services };
    } catch (err) {
      console.error('[quote] workshop e-mail', err.message);
      drop();
      return { ok: false, status: 502, error: 'L’envoi n’a pas abouti.' };
    }
  }

  // ---------------------------------------------------------------- the discussions
  /** the request with its client */
  /** the wrong sign-in codes typed in the last 24 hours (every code together), since the last
   *  sign-in that worked (the workshop's own typos never pile up into a lock) */
  loginFails(now) {
    const last = this.one('SELECT MAX(created) AS t FROM logins WHERE used = 1 AND attempts < 5 AND hash <> \'\'').t || 0;
    return this.one('SELECT COALESCE(SUM(attempts), 0) AS n FROM logins WHERE created > ? AND created >= ?', Math.max(now - DAY, LOGIN_RESET), last).n;
  }
  request(id) {
    return this.one('SELECT r.*, c.first, c.last, c.email, c.phone, c.company AS client_company, c.ctype AS client_type, c.abby_id AS client_abby FROM requests r LEFT JOIN clients c ON c.id = r.client_id WHERE r.id = ?', Number(id) || 0);
  }
  /** requests, their messages and files gone (a request not sent, a client erased) */
  forget(ids) {
    for (const id of ids) {
      this.run('DELETE FROM files WHERE request_id = ?', id);
      this.run('DELETE FROM messages WHERE request_id = ?', id);
      this.run('DELETE FROM requests WHERE id = ?', id);
    }
  }
  /** a message of a discussion; files [{ filename, type, bytes }] kept when small enough */
  addMessage(requestId, { at, dir, via = '', text = '', files = [], msgid = '', sender = '' }) {
    const meta = files.map((f) => {
      const size = f.bytes?.length || 0;
      let id = 0;
      // kept to be shown: photos and PDF only (anything else stays in the e-mail)
      if (size && size <= MAX_FILE && /^image\/(jpeg|png|webp|gif|avif)$|^application\/pdf$/.test(f.type)) {
        this.run('INSERT INTO files (request_id, name, type, size, data) VALUES (?, ?, ?, ?, ?)', requestId, clip(f.filename, 120), clip(f.type, 80), size, blob(f.bytes));
        id = this.one('SELECT last_insert_rowid() AS id').id;
      }
      return { id, name: clip(f.filename, 120), type: clip(f.type, 80), size };
    });
    this.run('INSERT INTO messages (request_id, at, dir, via, text, files, msgid, sender) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', requestId, at, dir, via, String(text).slice(0, 20000), JSON.stringify(meta), clip(msgid, 300), clip(sender, 200));
    this.run('UPDATE requests SET last_at = MAX(last_at, ?) WHERE id = ?', at, requestId);
    return meta;
  }
  /** a new status, said in the discussion */
  setStatus(id, status, now, note) {
    this.run('UPDATE requests SET status = ?, status_at = ? WHERE id = ?', status, now, id);
    if (note) this.addMessage(id, { at: now, dir: 'note', text: note });
  }
  /** the status the last message of a discussion calls for: the workshop answered → « Devis
   *  envoyé »; the client wrote after an answer → « Réponse reçue » (also out of « Sans suite »).
   *  A quote « Validé » stays so; `notes` = what is said in the discussion ({ out, in }) */
  follow(id, now, notes = {}) {
    const r = this.one('SELECT id, status FROM requests WHERE id = ?', id);
    const last = r && this.one("SELECT dir FROM messages WHERE request_id = ? AND dir IN ('in', 'out') ORDER BY at DESC, id DESC LIMIT 1", id);
    if (!last) return;
    if (last.dir === 'out' && (r.status === 'nouveau' || r.status === 'reponse')) this.setStatus(id, 'envoye', now, notes.out);
    else if (last.dir === 'in' && (r.status === 'envoye' || r.status === 'sans_suite')) {
      const answered = this.one("SELECT id FROM messages WHERE request_id = ? AND dir = 'out' LIMIT 1", id);
      this.setStatus(id, answered ? 'reponse' : 'nouveau', now, r.status === 'sans_suite' ? `Le client a écrit : la demande quitte « Sans suite » et revient en « ${answered ? QUOTE_STATUS.reponse : QUOTE_STATUS.nouveau} ».` : notes.in);
    }
  }
  // ---------------------------------------------------------------- payment links ↔ quotes
  /** the quotes a link of « Nouveau RDV » answers: the one it was made from (« Envoyer un lien de
   *  paiement » on the quote), else the client's open quotes asked within 6 months before it
   *  (several: those for the same services, else the latest) */
  quotesFor(link, requestId) {
    if (requestId) {
      const r = this.one(`SELECT id FROM requests WHERE id = ? AND status IN ${OPEN}`, requestId);
      return r ? [r.id] : [];
    }
    if (!link.client_id) return [];
    const rows = this.all(`SELECT id, services FROM requests WHERE client_id = ? AND status IN ${OPEN} AND at <= ? AND at > ? ORDER BY at DESC`, link.client_id, link.created, link.created - 180 * DAY);
    if (rows.length <= 1) return rows.map((r) => r.id);
    const booked = kinds(this.itemsOf(link).map((i) => i.label).join(' '));
    const same = rows.filter((r) => kinds(r.services).some((k) => booked.includes(k)));
    return (same.length ? same : rows.slice(0, 1)).map((r) => r.id);
  }
  itemsOf(row) {
    try {
      return JSON.parse(row.items || '[]');
    } catch {
      return [];
    }
  }
  /** a link said in a quote's discussion (a message of the workshop: it answers the client's last
   *  one): « Lien de paiement envoyé » while it waits, « Validé » when the appointment is confirmed
   *  without payment online (or when it was paid already: the link read again, once) */
  linkQuote(id, link, now) {
    const what = this.itemsOf(link).map((i) => String(i.label).replace(' — ', ' ')).join(' + ');
    const when = dayText(link.date, link.time);
    const end = link.expires ? utcToZoned(link.expires, R.timeZone) : null;
    const until = end ? `Valable jusqu’au ${dayText(end.date, end.time)}.` : '';
    const text =
      link.mode === 'none'
        ? `Rendez-vous fixé le ${when}${what ? ` : ${what}` : ''}, ${eurText(link.total)} à régler à l’atelier.`
        : `Lien de paiement envoyé : ${link.mode === 'full' ? 'règlement' : 'acompte'} de ${eurText(link.due)} pour confirmer le rendez-vous du ${when}${what ? ` (${what}, ${eurText(link.total)} au total)` : ''}. ${until}`.trim();
    this.addMessage(id, { at: link.created, dir: 'out', via: 'lien', text });
    // the price agreed: the quote's amount (the « Validés » of the month are counted with it)
    this.run('UPDATE requests SET link = ?, amount = ? WHERE id = ?', link.id, Number(link.total) || 0, id);
    // the client's message before it is answered
    if (!this.one("SELECT id FROM messages WHERE request_id = ? AND dir = 'in' AND at > ?", id, link.created)) this.run('UPDATE requests SET unread = 0 WHERE id = ?', id);
    if (link.status === 'attente') this.setStatus(id, 'lien', now);
    else if (link.status === 'confirme') this.setStatus(id, 'valide', now, `Rendez-vous confirmé dans l’agenda pour le ${when}, réglé sur place : devis validé.`);
    else if (link.status === 'paye') this.linkPaid(id, link, now);
  }
  /** the link paid: its quote « Validé » (once) */
  linkPaid(id, link, now) {
    const r = this.one('SELECT status FROM requests WHERE id = ?', id);
    if (!r || r.status === 'valide') return;
    this.run('UPDATE requests SET booking = ? WHERE id = ?', link.session, id);
    this.setStatus(id, 'valide', now, `${link.mode === 'full' ? 'Règlement' : 'Acompte'} de ${eurText(link.due)} payé en ligne : rendez-vous confirmé pour le ${dayText(link.date, link.time)}. Devis validé.`);
  }
  /** a link expired or cancelled: its quote back to « Devis envoyé », to follow up */
  linkEnded(link, status, now) {
    for (const r of this.all("SELECT id FROM requests WHERE link = ? AND status = 'lien'", link.id))
      this.setStatus(r.id, 'envoye', now, status === 'annule' ? 'Lien de paiement annulé : devis repassé en « Devis envoyé ».' : 'Lien de paiement expiré sans paiement : devis repassé en « Devis envoyé ». Relancez le client ou envoyez-lui un nouveau lien.');
  }
  /** links set to a new status (from « attente » only): their quotes follow */
  endLinks(rows, status, now) {
    for (const l of rows) {
      this.run("UPDATE links SET status = ? WHERE id = ? AND status = 'attente'", status, l.id);
      this.linkEnded(l, status, now);
    }
  }
  /** the waiting links past their time: expired (the slot was freed by Stripe's notice) */
  sweepLinks(now) {
    this.endLinks(this.all("SELECT * FROM links WHERE status = 'attente' AND expires > 0 AND expires < ?", now), 'expire', now);
  }
  /** once: the links sent before they were said in the quotes (waiting, paid or confirmed) */
  linkPast(now) {
    if (this.setting('linkQuotes')) return;
    for (const l of this.all("SELECT * FROM links WHERE status IN ('attente', 'paye', 'confirme') AND client_id > 0 AND created > ? ORDER BY created", now - 180 * DAY)) {
      if (this.one('SELECT id FROM requests WHERE link = ?', l.id)) continue;
      // a quote validated already by its booking (the same services) is said too
      const ids = this.all(`SELECT id FROM requests WHERE client_id = ? AND link = 0 AND at <= ? AND at > ? AND (status IN ${OPEN} OR (status = 'valide' AND booking = ?)) ORDER BY at DESC`, l.client_id, l.created, l.created - 180 * DAY, l.session).map((r) => r.id);
      const open = ids.length > 1 ? this.quotesFor(l, 0).filter((x) => ids.includes(x)) : ids;
      for (const id of open.length ? open : ids.slice(0, 1)) this.linkQuote(id, l, now);
    }
    this.set('linkQuotes', now);
  }

  /** the delays of the quotes (QUOTE_DELAYS, as changed in the space) */
  delays() {
    const d = this.setting('quoteDelays', {}) || {};
    const n = (v, def) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Math.max(0, Math.min(120, Math.round(Number(v)))) : def);
    return { remind: n(d.remind, QUOTE_DELAYS.remind), close: n(d.close, QUOTE_DELAYS.close) };
  }
  /** the quotes waiting for the client: « Sans suite » once nothing has happened for `close` days
   *  (the workshop's last message, or the status set by hand); they come back by themselves when
   *  the client writes. Run before the lists are read, and every day. Returns how many closed. */
  age(now) {
    // once: the discussions where the client had written after the quote, from before « Réponse reçue »
    if (!this.setting('statusReply')) {
      for (const r of this.all("SELECT id FROM requests WHERE status = 'envoye' AND unread > 0")) this.follow(r.id, now);
      this.set('statusReply', now);
    }
    // the payment links: the expired ones put their quote back, the ones sent before said once
    this.sweepLinks(now);
    this.linkPast(now);
    const { close } = this.delays();
    if (!close) return 0;
    let n = 0;
    for (const r of this.all(`SELECT r.id, MAX(r.status_at, COALESCE((SELECT MAX(at) FROM messages m WHERE m.request_id = r.id AND m.dir IN ('in', 'out')), 0)) AS quiet FROM requests r WHERE r.status = 'envoye'`))
      if (now - r.quiet > close * DAY) {
        this.setStatus(r.id, 'sans_suite', now, `Pas de nouvelles du client depuis ${close} jours : passé en « Sans suite ». La demande revient toute seule s’il répond.`);
        n++;
      }
    return n;
  }
  /** what happened lately, newest first: quote requests, messages, status notes, online bookings */
  activity(limit = 20) {
    // (each list read from its newest rows only, on an index: asked every 30 seconds by each screen;
    // 30 November 2026, the daily quota of rows read)
    const n = Math.min(60, Number(limit) || 20);
    return this.all(
      `SELECT * FROM (
        SELECT * FROM (SELECT 'demande' AS kind, 'r' || r.id AS key, r.at AS at, r.id AS request, r.services AS text, r.vehicle AS vehicle, c.first, c.last, r.client_id AS client FROM requests r LEFT JOIN clients c ON c.id = r.client_id ORDER BY r.at DESC LIMIT ?)
        UNION ALL SELECT * FROM (SELECT m.dir, 'm' || m.id, m.at, m.request_id, substr(m.text, 1, 220), r.vehicle, c.first, c.last, r.client_id FROM messages m JOIN requests r ON r.id = m.request_id LEFT JOIN clients c ON c.id = r.client_id WHERE m.via <> 'site' ORDER BY m.at DESC LIMIT ?)
        UNION ALL SELECT * FROM (SELECT 'rdv', 'b' || b.session, b.created, 0, b.items, b.date || ' ' || b.time, c.first, c.last, b.client_id FROM bookings b LEFT JOIN clients c ON c.id = b.client_id WHERE b.live = 1 ORDER BY b.created DESC LIMIT ?)
      ) ORDER BY at DESC LIMIT ?`,
      n,
      n * 3,
      n,
      n
    );
  }
  /** a Message-ID kept to thread the next e-mails (the client's in `refs`, the workshop's in `owner_refs`) */
  addRef(id, column, msgid) {
    if (!msgid) return;
    const r = this.one(`SELECT ${column} AS v FROM requests WHERE id = ?`, id);
    const list = refsOf(r?.v).filter((x) => x !== msgid);
    this.run(`UPDATE requests SET ${column} = ? WHERE id = ?`, [...list, msgid].slice(-10).join(' '), id);
  }
  /** a request made before the discussions: given its number, key and subject */
  ready(r) {
    if (r.token && r.subject) return r;
    const token = r.token || hex(16);
    const subject = r.subject || quoteSubject(r);
    this.run('UPDATE requests SET token = ?, subject = ? WHERE id = ?', token, subject, r.id);
    return { ...r, token, subject };
  }

  /** POST quote/reply (x-request, multipart: message, montant, accepter, fichiers): the workshop
   *  writes to the client from its space; a copy goes to the workshop's Gmail */
  async quoteReply(req) {
    const now = Number(req.headers.get('x-now')) || Date.now();
    let r = this.request(req.headers.get('x-request'));
    if (!r) return { ok: false, status: 404, error: 'Demande introuvable.' };
    r = this.ready(r);
    const f = await req.formData();
    const text = String(f.get('message') ?? '')
      .replace(/\r\n?/g, '\n')
      .trim()
      .slice(0, 10000);
    const files = [];
    for (const v of f.getAll('fichiers')) if (v && typeof v === 'object' && v.size) files.push({ filename: v.name || 'piece-jointe', type: v.type || 'application/octet-stream', bytes: new Uint8Array(await v.arrayBuffer()) });
    if (!text && !files.length) return { ok: false, status: 400, error: 'Écrivez un message ou joignez un fichier.' };
    if (files.reduce((a, x) => a + x.bytes.length, 0) > 20 * 1024 * 1024) return { ok: false, status: 413, error: 'Pièces jointes trop lourdes : 20 Mo maximum.' };
    if (!r.email) return { ok: false, status: 400, error: 'Ce client n’a pas d’adresse e-mail.' };
    if (!this.env.RESEND_API_KEY) return { ok: false, status: 503, error: 'Envoi d’e-mail non configuré.' };
    const amount = amountOf(f.get('montant'));
    const accept = f.get('accepter') === '1' && r.status !== 'valide';
    // a price agreed (no quote written): what the client books online from « J'accepte ce devis »
    let saved = null;
    try {
      saved = r.devis ? JSON.parse(r.devis) : null;
    } catch {}
    const writtenSent = !!(saved?.sent && saved.lines?.length);
    let bookable = accept && (f.get('devis') === '1' || writtenSent);
    const price = amount ?? (saved?.offer?.unit > 0 ? saved.offer.unit : r.amount);
    const booking = accept && !bookable && price > 0 && Number(f.get('offre_duree')) > 0;
    // its code (30 December 2026): checked before anything is written or sent; refused, the message
    // stays in the form (the reply's draft)
    const typed = f.has('offre_code') ? referralCode(f.get('offre_code')) : '';
    const offer = { label: f.get('offre_label'), amount: price, minutes: f.get('offre_duree'), acompte: f.get('offre_acompte'), code: typed };
    if (typed && !writtenSent) {
      const why = !booking ? `Pour appliquer le code ${typed}, indiquez le montant convenu et cochez « J’accepte ce devis ».` : this.offerCode(r, offer, saved?.offer, now).error;
      if (why) {
        this.run('UPDATE requests SET reply_draft = ? WHERE id = ?', text.slice(0, 6000), r.id);
        return { ok: false, status: 400, error: `${why} Rien n’est parti, votre message est gardé.` };
      }
    }
    // (the price before its code, sent back as it was: what the client pays stays the request's sum)
    if (amount !== null && !(saved?.offer?.code && amount === saved.offer.unit)) {
      this.run('UPDATE requests SET amount = ? WHERE id = ?', amount, r.id);
      r.amount = amount;
    }
    if (booking) {
      this.offerSave(r, offer, now);
      bookable = true;
    } else if (accept && !bookable && saved?.offer?.unit > 0) bookable = true;
    // the free slots proposed by the workshop (checked again just before): one button each
    let slots = [];
    try {
      slots = bookable ? JSON.parse(String(f.get('creneaux') || '[]')) : [];
    } catch {}
    slots = (Array.isArray(slots) ? slots : []).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x?.date || '') && /^\d{2}:\d{2}$/.test(x?.time || '')).slice(0, 4).map((x) => ({ date: x.date, time: x.time, end: /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(x.end || '') ? x.end : '' }));
    // « RDV fixé + acompte »: the appointment set by the workshop (held in the agenda), its deposit's
    // payment page, in this same e-mail (10 December 2026)
    let rdv = null;
    try {
      rdv = JSON.parse(String(f.get('rdv') || 'null'));
    } catch {}
    rdv = rdv && /^\d{4}-\d{2}-\d{2}$/.test(rdv.date || '') && /^\d{2}:\d{2}$/.test(rdv.time || '') ? { date: rdv.date, time: rdv.time, end: /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(rdv.end || '') ? rdv.end : '', due: round2(rdv.due), total: round2(rdv.total), gift: round2(rdv.gift), url: /^https:\/\//.test(rdv.url || '') ? clip(rdv.url, 1000) : '', confirmed: !!rdv.confirmed, hours: Number(rdv.hours) || 0 } : null;
    try {
      await sendToClient(this.env, r, { text, files: files.map((x) => ({ filename: x.filename, content: toBase64(x.bytes) })), acceptUrl: accept ? acceptUrl(this.env, r) : '', bookable, slots, viewUrl: f.get('voir') === '1' ? acceptUrl(this.env, r) : '', rdv, bcc: ownerAddresses(this.env), refs: refsOf(r.refs) });
    } catch (err) {
      console.error('[quote] reply', err.message);
      return { ok: false, status: 502, error: 'L’e-mail n’est pas parti : réessayez dans un instant.' };
    }
    this.addMessage(r.id, { at: now, dir: 'out', via: 'atelier', text, files });
    if (slots.length) this.addMessage(r.id, { at: now + 1, dir: 'note', text: `Créneaux proposés dans l’e-mail : ${slots.map(slotText).join(' ; ')}.` });
    this.run('UPDATE requests SET unread = 0 WHERE id = ?', r.id);
    this.follow(r.id, now);
    return { ok: true };
  }

  /** POST client/write (x-client, multipart: modele, objet, message, montant, envoi, fichiers):
   *  « Écrire » from a client's card (21 December 2026). The form is read here, not in the front
   *  worker (its few milliseconds of work): its files (25 MB together, Gmail's limit; never a type
   *  Gmail refuses) go with the e-mail, and the sending is noted on the card. envoi=voir: the
   *  e-mail made to be seen, the files only named (fichiers_noms: « name|size », the page keeps them) */
  async clientWrite(req) {
    const now = Number(req.headers.get('x-now')) || Date.now();
    const c = this.clientCard(Number(req.headers.get('x-client')) || 0);
    if (!c) return { ok: false, gone: true, error: 'Client introuvable.' };
    const f = await req.formData();
    const g = (k) => String(f.get(k) ?? '').trim();
    const values = { modele: g('modele'), objet: String(f.get('objet') ?? ''), message: String(f.get('message') ?? ''), montant: g('montant') };
    const files = f
      .getAll('fichiers')
      .filter((v) => v && typeof v === 'object' && v.size > 0)
      .map((v) => ({ filename: fileName(v.name), type: /^[\w.+-]+\/[\w.+-]+$/.test(v.type || '') ? v.type : '', blob: v }));
    const named = files.length
      ? files.map((x) => ({ name: x.filename, size: x.blob.size }))
      : f
          .getAll('fichiers_noms')
          .slice(0, 100)
          .map((v) => {
            const [, name, size] = /^(.*)\|(\d+)$/.exec(String(v)) || [];
            return name ? { name: fileName(name), size: Number(size) } : null;
          })
          .filter(Boolean);
    const key = Object.hasOwn(WRITE_MODELS, values.modele) ? values.modele : 'libre';
    const subject = values.objet.replace(/\s+/g, ' ').trim().slice(0, 150);
    const text = values.message.replace(/\r\n?/g, '\n').trim().slice(0, 5000);
    // a page made again: the browser cannot give the files back, so they are asked for again
    const fail = (error) => ({ ok: false, error: files.length ? `${error} Choisissez à nouveau les pièces jointes.` : error, values });
    if (!subject || !text) return fail('Écrivez l’objet et le message.');
    if (key === 'cadeau' && values.montant && !giftAmount(values.montant)) return fail(`Montant de la carte : entre ${G.min} et ${formatEuros(G.max)} (ou laissez vide).`);
    const bad = named.find((x) => blockedType(x.name));
    if (bad) return fail(`Gmail refuse les fichiers .${blockedType(bad.name)} (« ${bad.name} ») : retirez-le.`);
    const total = named.reduce((a, x) => a + x.size, 0);
    if (total > WRITE_MAX) return fail(`Pièces jointes trop lourdes : ${sizeText(total)} pour 25 Mo au plus (la limite de Gmail).`);
    const m = { to: c.email || 'client@exemple.fr', first: c.first, subject, text, kicker: WRITE_MODELS[key].kicker, button: writeButton(this.env, key, values.montant) };
    if (g('envoi') === 'voir') {
      const x = await sendClientMessage({ ...this.env, RESEND_API_KEY: this.env.RESEND_API_KEY || 're_apercu' }, { ...m, dry: true });
      return { ok: true, preview: { to: c.email || '', subject: x.subject, html: x.html, files: named } };
    }
    if (!c.email) return fail('Ce client n’a pas d’adresse e-mail : ajoutez-la sur sa fiche.');
    try {
      await sendClientMessage(this.env, { ...m, files });
    } catch (err) {
      console.error('[mail] client message', err.message);
      return fail('L’e-mail n’est pas parti : réessayez dans un instant.');
    }
    const joined = files.length ? ` (${files.length > 1 ? `${files.length} pièces jointes` : '1 pièce jointe'} : ${files.map((x) => x.filename).join(', ')})` : '';
    this.route('client/note', { id: c.id, text: `E-mail « ${subject} » envoyé depuis l’atelier${joined}.` }, now);
    // (out of « Clients à recontacter » for 90 days)
    this.route('gestion/touch', { client: c.id, kind: 'ecrit' }, now);
    return { ok: true, sent: true, email: c.email, subject, files: files.length };
  }

  /**
   * The payments of the invoices written without an appointment (« Factures »), once validated:
   * money received like the rest, missing from the book of receipts until 22 December 2026. One
   * already in the book (the same client, the same amount, within 3 days: the job had an
   * appointment after all) is not counted twice. Marked « Payée » in Abby without its payments
   * written here: the rest, on the day it was marked.
   */
  soloReceipts() {
    const out = [];
    const known = this.all("SELECT client_id, payments FROM bookings WHERE client_id > 0 AND payments <> '[]' AND payments <> ''").flatMap((bk) => jsonList(bk.payments).map((p) => ({ c: bk.client_id, a: round2(p.amount), at: Number(p.at) || 0 })));
    for (const row of this.all("SELECT id, client_id, data, abby, updated FROM invoices WHERE abby LIKE '%\"number\"%'")) {
      let a = {};
      let d = {};
      try {
        a = JSON.parse(row.abby || '{}');
        d = JSON.parse(row.data || '{}');
      } catch {}
      if (!a.number || a.cancelled) continue;
      const lines = (d.lines || []).filter((l) => l.label);
      const gross = round2(lines.reduce((t, l) => t + (Number(l.qty) || 1) * (Number(l.unit) || 0), 0));
      const total = round2(gross - Math.min(Math.max(0, Number(d.discount) || 0), gross));
      const who = [[d.first, d.last].filter(Boolean).join(' '), d.company].filter(Boolean).join(' · ') || 'Client';
      const what = `Facture ${a.number} — ${lines.map((l) => l.label).join(' + ')}`;
      const marked = Number(a.paidAt) || Number(a.finalizedAt) || row.updated;
      const pays = (d.payments || []).filter((p) => Number(p.amount) > 0).map((p) => ({ amount: round2(p.amount), how: p.how || 'autre', at: p.date ? zonedToUtc(p.date, '12:00', R.timeZone) : marked }));
      const rest = round2(total - pays.reduce((t, p) => t + p.amount, 0));
      if (a.paid && rest > 0.01) pays.push({ amount: rest, how: 'autre', at: marked });
      for (const p of pays) {
        if (row.client_id && known.some((k) => k.c === row.client_id && Math.abs(k.a - p.amount) < 0.01 && Math.abs(k.at - p.at) < 3 * DAY)) continue;
        out.push({ at: p.at, who, what, how: p.how, amount: p.amount, ref: `facture-${row.id}` });
      }
    }
    return out;
  }

  /** a price agreed with the client, without a quote written in the space: the service, its price,
   *  the appointment's length, the deposit (empty: 30 %); the client books it from its quote link.
   *  null: taken away. A quote written and sent keeps the lead (its lines). o.code: a code, checked
   *  before (offerCode), taken off the price */
  offerSave(r, o, now) {
    let d = {};
    try {
      d = r.devis ? JSON.parse(r.devis) : {};
    } catch {}
    if (!o) delete d.offer;
    else {
      const { off = 0, rule = null } = this.offerCode(r, o, d.offer, now);
      const raw = String(o.acompte ?? '').replace(/\s|€/g, '').replace(',', '.');
      d.offer = { label: clip(o.label, 120) || clip(r.services, 120) || 'Prestation convenue', unit: round2(o.amount), minutes: Math.max(15, Math.min(4800, Math.round(Number(o.minutes) || 120))), acompte: raw && Number(raw) > 0 ? String(round2(raw)) : '', acompteType: 'amount', at: now, ...(rule ? codeKept(rule, off) : {}) };
    }
    this.run('UPDATE requests SET devis = ?, amount = ? WHERE id = ?', JSON.stringify(d), o ? round2(d.offer.unit - (d.offer.codeOff || 0)) : r.amount, r.id);
    return d.offer || null;
  }

  /** the code of a price agreed: { off, rule } (nothing typed: {}), or { error } */
  offerCode(r, o, before, now) {
    if (!referralCode(o?.code)) return {};
    const rule = this.quoteCode(r, o.code, before, now);
    if (!rule.ok) return { error: rule.error };
    const off = codeAmount(rule, [{ label: clip(o.label, 120) || r.services, qty: 1, unit: round2(o.amount) }]);
    return off > 0 ? { off, rule } : { error: `Le code ${rule.code} ne s’applique pas à cette prestation.` };
  }

  /**
   * A code the workshop puts on a request's quote (booking/codes.js): any kind but a gift card. It
   * stands today, or stood the day of the request (`day`: the client asked in time, the workshop
   * answers after the promotion); or it is there already (`before`: { code, codeOff, codeLabel,
   * codeRule }), kept as it was. The code/check answer ({ ok, kind, code, percent, amount, services }).
   */
  quoteCode(r, raw, before, now) {
    const code = referralCode(raw);
    if (!code) return { ok: false, error: 'Tapez un code.' };
    const today = this.route('code/check', { code, now }, now) || { ok: false, error: 'Ce code n’existe pas : vérifiez-le.' };
    if (today.ok && today.kind === 'cadeau') return { ok: false, gift: true, error: `${code} est une carte cadeau ou un bon d’achat, pas un code promo : le client la saisit lui-même en réservant, ou choisissez-la dans « Carte cadeau » du devis.` };
    if (today.ok) return today;
    const then = r?.at ? this.route('code/check', { code, now: r.at }, r.at) : null;
    if (then?.ok && then.kind !== 'cadeau') return { ...then, day: r.at };
    if (before?.code === code && Number(before.codeOff) > 0) {
      // (a quote written before this rule was kept: its percentage as its label says, else its sum)
      const pct = Number((/−(\d+(?:,\d+)?) ?%/.exec(before.codeLabel || '') || [])[1]?.replace(',', '.')) || 0;
      const rule = before.codeRule || { percent: pct, amount: pct ? 0 : Number(before.codeOff), services: [] };
      return { ok: true, kind: before.codeKind || (isPremiumCode(code) ? 'premium' : 'promo'), code, ...rule, kept: true };
    }
    return { ok: false, error: today.error };
  }

  /** the codes worth proposing on a request's quote: the one the client wrote in it, the client's
   *  own (a professional, a Premium member), then the promotions on, or on the day of the request */
  quoteCodes(r, now) {
    const out = [];
    const email = String(r.email || '').trim().toLowerCase();
    const m = this.memberOf({ email, clientId: r.client_id }, now);
    const add = (code, from) => {
      if (!code || out.some((x) => x.code === referralCode(code))) return;
      const x = this.quoteCode(r, code, null, now);
      // (one kept for the Premium members: proposed to them)
      if (x.ok && !(x.members && from === 'promo' && !m?.active)) out.push({ code: x.code, kind: x.kind, percent: x.percent || 0, amount: x.amount || 0, services: x.services || [], pro: x.pro || 0, from, day: x.day || 0, expires: x.expires || 0 });
    };
    // (the line codeLine wrote above the client's words)
    const asked = /^(?:Code promo|Code partenaire|Code de parrainage|Carte Premium|Code) ([A-Z0-9][A-Z0-9-]{2,19})\b/.exec(String(r.message || ''))?.[1];
    add(asked, 'demande');
    const company = String(r.client_company || '').trim().toLowerCase();
    const pro = email || company ? this.one("SELECT id, code FROM pros WHERE (email <> '' AND lower(trim(email)) = ?) OR (? <> '' AND lower(trim(name)) = ?) ORDER BY code DESC LIMIT 1", email || '#', company, company) : null;
    add(pro?.code, 'pro');
    if (m?.active) add(m.number, 'premium');
    for (const p of this.all('SELECT code FROM promos WHERE active = 1 AND ((starts <= ? AND expires >= ?) OR (starts <= ? AND expires >= ?)) ORDER BY expires DESC LIMIT 12', now, now, r.at || now, r.at || now)) add(p.code, 'promo');
    return out;
  }

  /** the request an e-mail to the relay is about: its number in the subject, the e-mail it
   *  answers, else the sender's latest request */
  findRequest(m, from) {
    const n = Number((m.subject.match(/n°\s*(\d+)/i) || [])[1]);
    if (n && this.request(n)) return this.request(n);
    for (const id of [...m.inReplyTo, ...m.references].reverse()) {
      const x = this.one('SELECT request_id FROM messages WHERE msgid = ? LIMIT 1', id);
      if (x) return this.request(x.request_id);
    }
    const last = this.one('SELECT r.id FROM requests r JOIN clients c ON c.id = r.client_id WHERE c.email = ? ORDER BY r.at DESC LIMIT 1', from);
    return last ? this.request(last.id) : null;
  }

  /** POST mail/in (x-now, x-mail-from; the raw e-mail): a reply to a quote discussion.
   *  From the workshop's Gmail: passed on to the client (« Devis envoyé »). From the client: kept,
   *  and told to the workshop by e-mail. { ok } or { ok: false, reject } (the sender is told) */
  async mailIn(req) {
    const now = Number(req.headers.get('x-now')) || Date.now();
    const m = parseMail(new Uint8Array(await req.arrayBuffer()));
    const from = m.from || String(req.headers.get('x-mail-from') || '').toLowerCase();
    // only the verdict Cloudflare wrote on top of the message (« mx.cloudflare.net »): a header the
    // sender wrote himself (a forged « dkim=pass ») is never believed
    const auth = /^(i=\d+\s*;\s*)?mx\.cloudflare\.net\b/i.test(m.authTop || '') ? [m.authTop] : [];
    // never machines (out-of-office, bounces), never this site's own addresses: no loop
    if (m.autoReply || !from || /@(.+\.)?solarcar37\.fr$/i.test(from) || /^(mailer-daemon|postmaster|no-?reply)/i.test(from)) return { ok: true, ignored: 'auto' };
    const owner = ownerAddresses(this.env).includes(from);
    const verified = owner && authenticated(auth, from);
    const text = freshText(m.text || htmlToText(m.html));
    const files = m.attachments.filter((a) => !a.inline && a.bytes.length).map((a) => ({ filename: a.filename, type: a.type, bytes: a.bytes }));
    const asMail = () => files.map((x) => ({ filename: x.filename, content: toBase64(x.bytes) }));
    let r = this.findRequest(m, from);
    if (!r) {
      if (owner) return { ok: false, reject: 'Aucune demande de devis ne correspond : répondez depuis l’e-mail de la demande (son objet porte le n°).' };
      await notifyWorkshop(this.env, null, 'unknown', { text: text || m.text, files: asMail(), sender: { name: m.fromName, email: from, subject: m.subject } }).catch((err) => console.error('[quote] unknown', err.message));
      return { ok: true, unknown: true };
    }
    r = this.ready(r);
    // a discussion that floods: kept quiet
    if (this.one('SELECT COUNT(*) AS n FROM messages WHERE request_id = ? AND at > ?', r.id, now - 86400000).n >= 40) return { ok: true, ignored: 'flood' };
    if (owner) {
      if (!verified) {
        this.addMessage(r.id, { at: now, dir: 'note', text: 'Un e-mail à l’adresse de l’atelier n’a pas été transmis au client : son expéditeur n’a pas pu être vérifié. Répondez depuis l’espace atelier.' });
        return { ok: false, reject: 'Expéditeur non vérifié : message non transmis. Répondez depuis l’espace atelier.' };
      }
      if (!text && !files.length) return { ok: true, ignored: 'empty' };
      try {
        await sendToClient(this.env, r, { text: text || 'Voir la pièce jointe.', files: asMail(), acceptUrl: r.status !== 'valide' ? acceptUrl(this.env, r) : '', refs: refsOf(r.refs) });
      } catch (err) {
        console.error('[quote] relay to client', err.message);
        return { ok: false, reject: 'Le message n’a pas pu être transmis au client : réessayez, ou répondez depuis l’espace atelier.' };
      }
      this.addMessage(r.id, { at: now, dir: 'out', via: 'gmail', text, files, msgid: m.messageId });
      this.addRef(r.id, 'owner_refs', m.messageId);
      this.run('UPDATE requests SET unread = 0 WHERE id = ?', r.id);
      this.follow(r.id, now);
      return { ok: true, relayed: 'client' };
    }
    const client = from === String(r.email || '').toLowerCase();
    this.addMessage(r.id, { at: now, dir: 'in', via: 'mail', text: text || (files.length ? '' : '(message vide)'), files, msgid: m.messageId, sender: client ? '' : `${m.fromName ? `${m.fromName} ` : ''}<${from}>` });
    if (client) this.addRef(r.id, 'refs', m.messageId);
    this.run('UPDATE requests SET unread = unread + 1 WHERE id = ?', r.id);
    this.run('UPDATE clients SET last_seen = ? WHERE id = ?', now, r.client_id);
    this.follow(r.id, now);
    await notifyWorkshop(this.env, { ...r, ...(client ? {} : { first: m.fromName || from, last: '' }) }, 'message', { text: text || '(pièce jointe)', files: asMail(), refs: refsOf(r.owner_refs) }).catch((err) => console.error('[quote] notify', err.message));
    return { ok: true, relayed: 'workshop', n: r.id, who: client ? r.first || r.email : m.fromName || from, text: snippetOf(text) };
  }

  /** quote/accept { n, t }: the client accepts the quote from the link of the e-mail */
  async quoteAccept(b, now) {
    const r = this.request(b.n);
    if (!r || !r.token || String(b.t || '') !== r.token) return { ok: false, status: 404, error: 'Ce lien de devis n’est pas valable.' };
    if (r.status === 'valide') return { ok: true, already: true, firstName: r.first };
    // (accepted from a « dernier jour » e-mail: the discount the client saw, written for the workshop)
    const last = lastDayOffer(this, this.route('quote/public', { n: r.id, t: r.token }, now), now);
    const price = (v) => `${v.toFixed(2).replace('.', ',').replace(',00', '')} €`;
    const code = last ? `${last.label}${last.after ? ` : ${price(last.after)} au lieu de ${price(last.was)}` : ''}` : '';
    this.setStatus(r.id, 'valide', now, 'Devis accepté par le client (bouton de l’e-mail).');
    if (code) this.addMessage(r.id, { at: now + 1, dir: 'note', text: `Accepté le dernier jour avec la remise. ${code}. À reprendre sur le devis ou la facture.` });
    this.run('UPDATE requests SET unread = unread + 1 WHERE id = ?', r.id);
    await notifyWorkshop(this.env, r, 'accepted', { refs: refsOf(r.owner_refs) }).catch((err) => console.error('[quote] accepted', err.message));
    return { ok: true, firstName: r.first, code };
  }

  /** the line written above a request about the code typed in it, checked the day it arrives */
  async codeLine(raw, now) {
    const code = referralCode(raw);
    if (!code) return '';
    const r = this.route('code/check', { code, now }, now);
    if (!r) return `Code ${code} : à vérifier`;
    if (!r.ok) return `Code ${code} non valable le jour de la demande : ${r.error}`;
    if (r.kind === 'cadeau') return `Carte cadeau ${r.code} : ${r.balance.toFixed(2).replace('.', ',').replace(',00', '')} € disponibles le jour de la demande (à déduire du règlement)`;
    if (r.kind === 'premium') return `Carte Premium ${r.code} (${r.owner}) valable le jour de la demande : −${r.percent} % sur le devis`;
    if (r.kind === 'apport') return `Code partenaire ${r.code} (client envoyé par ${r.partner}) valable le jour de la demande : −${r.percent} % sur le devis`;
    return r.kind === 'promo'
      ? `Code promo ${r.code}${r.members ? ' (réservé aux membres Premium)' : ''} valable le jour de la demande : ${r.percent ? `−${r.percent} %` : `−${r.amount} €`}`
      : `Code de parrainage ${r.code} (${r.owner}) valable le jour de la demande : −${r.amount} €`;
  }

  route(path, b, now) {
    // the clients' app (booking/appli-store.js)
    if (path.startsWith('app/')) return appRoute(this, path, b, now);
    // « Ma société »: expenses, URSSAF, deadlines, stock (booking/gestion-store.js)
    if (path.startsWith('gestion/')) return gestionRoute(this, path, b, now);
    // « Dernier jour » of a promotion: the e-mails to approve one by one (booking/dernier-jour.js)
    if (path.startsWith('lastday/')) return lastDayRoute(this, path, b, now);
    switch (path) {
      // ------------------------------------------------ e-mail campaigns (content/campaigns.js)
      // one gift card for an appointment (30 November 2026): another card already used on it, or a
      // voucher (« bon d'achat » of the J+7) as its code, says no; the same card again (what was
      // left on it) yes. A promotion code, a Premium card go with a gift card.
      case 'booking/gift-ok': {
        const row = this.one('SELECT gift, code, payments FROM bookings WHERE session = ?', clip(b.session, 120));
        if (!row) return { ok: false, error: 'Rendez-vous introuvable.' };
        const code = referralCode(b.code);
        const used = new Set([row.gift, ...jsonList(row.payments).map((p) => (String(p.ref || '').match(/^cadeau:([^:]+):/) || [])[1])].filter(Boolean));
        used.delete(code);
        if (used.size) return { ok: false, error: `Une seule carte cadeau par rendez-vous : la carte ${[...used][0]} est déjà utilisée sur celui-ci. Les cartes cadeaux ne se cumulent pas entre elles (avec un code promo, oui).` };
        if (row.code && String(this.one('SELECT origin FROM codes WHERE code = ?', row.code)?.origin || '').startsWith('bon:')) return { ok: false, error: `Ce rendez-vous a déjà le bon d’achat ${row.code} : il ne se cumule pas avec une carte cadeau.` };
        return { ok: true };
      }
      // a client's gift cards still to spend (its own, its campaign's, its J+7 vouchers): the quote's editor
      // the gift cards of several clients at once (« Nouveau RDV »'s client search, 9 December 2026)
      case 'clients/cards': {
        const out = {};
        for (const id of (b.ids || []).map(Number).filter(Boolean).slice(0, 20)) {
          const cards = this.route('client/cards', { id }, now).cards;
          if (cards.length) out[id] = cards;
        }
        return { cards: out };
      }
      case 'client/cards': {
        // (or found by its e-mail: « Nouveau RDV » opened from a quote)
        const id = Number(b.id) || (b.email ? this.one('SELECT id FROM clients WHERE lower(email) = ? ORDER BY id LIMIT 1', String(b.email).trim().toLowerCase())?.id || 0 : 0);
        const cards = this.all("SELECT code, balance, amount, expires, source, note FROM gifts WHERE client_id = ? AND live = 1 AND balance > 0.009 AND expires > ? ORDER BY expires", id, now).map((g) => ({ code: g.code, balance: round2(g.balance), expires: g.expires, label: g.source === 'campagne' ? g.note || 'Campagne' : g.source === 'suivi' ? 'Bon d’achat J+7' : g.source === 'niveau' ? 'Cadeau Premium' : g.source === 'appli' ? 'Bon de l’appli' : 'Carte cadeau' }));
        // (the J+7 vouchers not yet typed anywhere: still in the codes)
        for (const c of this.all("SELECT code, expires FROM codes WHERE client_id = ? AND origin LIKE 'bon:%' AND used = 0 AND expires > ?", id, now)) if (!cards.some((x) => x.code === c.code)) cards.push({ code: c.code, balance: R.referral.amount, expires: c.expires, label: 'Bon d’achat J+7' });
        return { cards };
      }
      case 'campaigns/list':
        return { campaigns: this.all('SELECT * FROM campaigns ORDER BY created DESC LIMIT 50').map((c) => ({ ...c, counts: this.campaignCounts(c.id) })), today: this.campaignToday(now) };
      case 'campaign/get': {
        const c = this.one('SELECT * FROM campaigns WHERE id = ?', Number(b.id) || 0);
        if (!c) return { campaign: null };
        const gifts = this.one('SELECT COUNT(*) AS n, COALESCE(SUM(CASE WHEN balance < amount - 0.001 THEN 1 ELSE 0 END), 0) AS used, COALESCE(SUM(amount - balance), 0) AS spent FROM gifts WHERE session >= ? AND session < ?', `campagne-${c.id}-`, `campagne-${c.id}.`);
        return {
          campaign: this.withPromo(c),
          counts: this.campaignCounts(c.id),
          audience: c.status === 'brouillon' ? this.campaignAudience(c) : null,
          gifts: { n: gifts.n, used: gifts.used, spent: round2(gifts.spent) },
          off: c.launched ? this.one('SELECT COUNT(*) AS n FROM campaign_sends s JOIN clients k ON k.id = s.client_id WHERE s.campaign = ? AND k.news_off >= ?', c.id, c.launched).n : 0,
          clicked: this.one('SELECT COUNT(*) AS n FROM campaign_sends WHERE campaign = ? AND clicked > 0', c.id).n,
          batch: c.status === 'en cours' || c.status === 'pause' ? this.campaignBatch(c, now) : null,
          // « Qui a reçu l'e-mail »: one state (sent by default), or the cards used, or all; a search
          list: (() => {
            const show = ['envoye', 'clic', 'sansclic', 'attente', 'valide', 'erreur', 'desinscrit', 'annule', 'utilisees', 'tous'].includes(b.show) ? b.show : 'envoye';
            const where = { envoye: "AND s.status IN ('envoye', 'envoi')", clic: 'AND s.clicked > 0', sansclic: "AND s.status = 'envoye' AND s.clicked = 0", utilisees: 'AND g.balance < g.amount - 0.001', tous: '' }[show] ?? `AND s.status = '${show}'`;
            const q = clip(b.q, 60).toLowerCase();
            return {
              show,
              q,
              rows: this.all(
                `SELECT s.client_id, s.email, s.first, s.last, s.status, s.gift, s.at, s.error, s.clicked, s.clicks, s.clicks_n, g.balance, g.amount AS gift_amount FROM campaign_sends s LEFT JOIN gifts g ON g.code = s.gift AND s.gift <> '' WHERE s.campaign = ? ${where} AND (? = '' OR lower(s.first || ' ' || s.last || ' ' || s.email) LIKE ?) ORDER BY ${show === 'attente' || show === 'valide' ? 's.rowid' : show === 'clic' ? 's.clicked DESC' : 's.at DESC, s.rowid'} LIMIT ?`,
                c.id,
                q,
                `%${q}%`,
                Math.min(2000, Number(b.limit) || 1000)
              ),
            };
          })(),
          today: this.campaignToday(now),
        };
      }
      case 'campaign/create':
        return { ok: true, id: this.saveCampaign(0, blankCampaign, now) };
      case 'campaign/save': {
        const c = this.one('SELECT * FROM campaigns WHERE id = ?', Number(b.id) || 0);
        if (!c) return { ok: false, error: 'Campagne introuvable.' };
        if (c.status === 'terminee' || c.status === 'arretee') return { ok: false, error: 'Cette campagne est terminée : elle ne se modifie plus.' };
        const v = b.fields || {};
        if (!clip(v.subject, 150)) return { ok: false, error: 'L’objet de l’e-mail est vide.' };
        if (!longText(v.text, 5000)) return { ok: false, error: 'Le message est vide.' };
        const code = referralCode(v.code || '');
        if (code && !this.one('SELECT code FROM promos WHERE code = ?', code)) return { ok: false, error: `Le code ${code} n’existe pas : créez-le d’abord dans « Codes et promos », ou laissez la case vide.` };
        const gift = round2(v.gift);
        if (gift && (gift < 5 || gift > G.max)) return { ok: false, error: `Montant de la carte cadeau : entre 5 et ${G.max} €, ou 0 pour aucune carte.` };
        const until = /^\d{4}-\d{2}-\d{2}$/.test(String(v.giftUntilDate || '')) ? dayEnd(v.giftUntilDate) : Number(v.giftUntil) || 0;
        if (gift && until <= now) return { ok: false, error: 'Choisissez jusqu’à quand la carte cadeau est valable (une date à venir).' };
        // what the test e-mail showed has changed: a new test before the launch
        const next = { subject: clip(v.subject, 150), title: clip(v.title, 90), text: longText(v.text, 5000), outro: longText(v.outro, 2000), code, gift, look: G.looks.some((l) => l.id === v.look) ? v.look : 'or' };
        const changed = Object.keys(next).some((k) => String(next[k]) !== String(c[k]));
        this.saveCampaign(c.id, { ...v, code, gift, giftUntil: until }, now);
        if (changed && c.status === 'brouillon') this.run('UPDATE campaigns SET tested = 0 WHERE id = ?', c.id);
        return { ok: true, retest: changed && c.status === 'brouillon' && c.tested > 0 };
      }
      // the day's batch approved: exactly the clients shown to the workshop (those still waiting)
      // one person sent the campaign's e-mail at once, by the workshop (1 December 2026: « envoie-le
      // tout de suite à … »): found by e-mail, else added to the file with the name given; its card
      // made; never someone who asked to stop the offers; b.check: who it would be, nothing done
      case 'campaign/now': {
        const c = this.one('SELECT * FROM campaigns WHERE id = ?', Number(b.id) || 0);
        if (!c) return { ok: false, error: 'Campagne introuvable.' };
        if (!['en cours', 'pause'].includes(c.status)) return { ok: false, error: c.status === 'brouillon' ? 'Lancez d’abord la campagne (essai, puis lancement).' : 'Cette campagne est finie : plus d’envoi.' };
        const email = clip(b.email, 120).trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { ok: false, error: 'Adresse e-mail mal écrite.' };
        let k = this.one('SELECT * FROM clients WHERE lower(email) = ? ORDER BY id LIMIT 1', email);
        if (k?.news_off) return { ok: false, error: `${[k.first, k.last].filter(Boolean).join(' ') || email} a demandé à ne plus recevoir les offres : impossible de lui envoyer la campagne.` };
        const s0 = k ? this.one('SELECT * FROM campaign_sends WHERE campaign = ? AND client_id = ?', c.id, k.id) : null;
        if (s0 && ['envoye', 'envoi'].includes(s0.status)) return { ok: false, error: `Déjà envoyé à ${email}${s0.at ? ` le ${premier(new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit', timeZone: R.timeZone }).format(new Date(s0.at))).replace(':', ' h ')}` : ''}.` };
        const first = clip(b.first, 60).trim();
        if (!k && !first) return { ok: false, error: `Pas de client avec l’adresse ${email} : indiquez au moins son prénom (pour « Bonjour … » et sa carte cadeau).`, needName: true };
        if (b.check) return { ok: true, client: k ? { id: k.id, first: k.first, last: k.last } : null };
        if (!k) k = this.one('SELECT * FROM clients WHERE id = ?', this.upsertClient({ firstName: first, lastName: clip(b.last, 60).trim(), email }, now, 'campagne e-mail (ajouté par l’atelier)'));
        if (s0) this.run('UPDATE campaign_sends SET email = ?, first = ?, last = ? WHERE campaign = ? AND client_id = ?', email, k.first || '', k.last || '', c.id, k.id);
        else this.run("INSERT INTO campaign_sends (campaign, client_id, email, first, last, status, at) VALUES (?, ?, ?, ?, ?, 'envoi', ?)", c.id, k.id, email, k.first || '', k.last || '', now);
        const it = this.campaignItem(c, { client_id: k.id, email, first: k.first || '', last: k.last || '', mail_token: k.mail_token }, now);
        if (it.error) {
          this.run("UPDATE campaign_sends SET status = 'erreur', error = ?, at = ? WHERE campaign = ? AND client_id = ?", clip(it.error, 200), now, c.id, k.id);
          return { ok: false, error: it.error };
        }
        this.campaignRev(now);
        return { ok: true, campaign: this.withPromo(c), item: it.item };
      }
      case 'campaign/approve': {
        const c = this.one('SELECT * FROM campaigns WHERE id = ?', Number(b.id) || 0);
        if (!c) return { ok: false, error: 'Campagne introuvable.' };
        if (c.status !== 'en cours' && c.status !== 'pause') return { ok: false, error: 'Cette campagne n’est pas en cours.' };
        const ids = [...new Set((Array.isArray(b.ids) ? b.ids : []).map(Number).filter((x) => x > 0))].slice(0, CR.perDayMax);
        let n = 0;
        for (const cid of ids) {
          if (!this.one("SELECT 1 AS x FROM campaign_sends WHERE campaign = ? AND client_id = ? AND status = 'attente'", c.id, cid)) continue;
          this.run("UPDATE campaign_sends SET status = 'valide', at = ? WHERE campaign = ? AND client_id = ?", now, c.id, cid);
          n++;
        }
        this.campaignRev(now);
        return { ok: true, n };
      }
      // the home page: the campaign going on, and the day's batch waiting for the workshop
      case 'campaigns/summary': {
        const c = this.one("SELECT * FROM campaigns WHERE status IN ('en cours', 'pause') ORDER BY launched LIMIT 1");
        if (!c) return { campaign: null };
        const batch = this.campaignBatch(c, now);
        return { campaign: { id: c.id, name: c.name, status: c.status }, counts: this.campaignCounts(c.id), toApprove: batch.rows.length, approved: batch.valide, today: this.campaignToday(now), clicked: this.one('SELECT COUNT(*) AS n FROM campaign_sends WHERE campaign = ? AND clicked > 0', c.id).n };
      }
      // 7:30: the day's batch of the campaign going on, to tell the workshop about (once a day)
      case 'campaign/ask': {
        const c = this.one("SELECT * FROM campaigns WHERE status = 'en cours' ORDER BY launched LIMIT 1");
        return c ? { campaign: { id: c.id, name: c.name }, ask: this.campaignAsk(c, now) } : { ask: 0 };
      }
      /**
       * A button of a campaign e-mail clicked (booking/worker.js /api/clic): where it goes (the
       * booking page with the code and the client's card, the quote form with the code, the card
       * in 3D), worked out here (never an address taken from the link); the click noted when its
       * key is the client's, unless it is a robot or a mail scanner (in the first minute after
       * the e-mail left).
       */
      case 'campaign/click': {
        const site = String(this.env.SITE_URL || B.siteUrl).replace(/\/$/, '');
        const what = ['reserver', 'devis', 'carte'].includes(b.what) ? b.what : 'reserver';
        const c = this.one('SELECT * FROM campaigns WHERE id = ?', Number(b.id) || 0);
        const s = c ? this.one('SELECT s.*, k.mail_token FROM campaign_sends s JOIN clients k ON k.id = s.client_id WHERE s.campaign = ? AND s.client_id = ?', c.id, Number(b.clientId) || 0) : null;
        const promo = c?.code && this.one('SELECT code FROM promos WHERE code = ?', c.code) ? c.code : '';
        const g = s?.gift ? this.one('SELECT * FROM gifts WHERE code = ?', s.gift) : null;
        const qs = (pairs) => {
          const q = new URLSearchParams(pairs.filter(([, v]) => v)).toString();
          return q ? `?${q}` : '';
        };
        const target = { reserver: `${site}/reservation/${qs([['code', promo], ['cadeau', g?.code]])}`, devis: `${site}/contact/${qs([['code', promo]])}`, carte: g ? this.publicCard(g, now).viewUrl : `${site}/carte-cadeau/` }[what];
        const ok = !!(s && s.mail_token && String(b.token || '') === s.mail_token);
        const counted = ok && !b.bot && now - (s.at || 0) > 60000;
        if (counted) {
          const list = [...new Set([...String(s.clicks || '').split(',').filter(Boolean), what])].join(',');
          this.run('UPDATE campaign_sends SET clicked = CASE WHEN clicked = 0 THEN ? ELSE clicked END, clicks = ?, clicks_n = clicks_n + 1 WHERE campaign = ? AND client_id = ?', now, list, c.id, s.client_id);
          this.campaignRev(now);
        }
        return { ok, counted, target };
      }
      case 'campaign/tested':
        this.run('UPDATE campaigns SET tested = ? WHERE id = ?', now, Number(b.id) || 0);
        return { ok: true };
      // a client taken off this campaign (or put back): before its launch, or while it is going
      case 'campaign/exclude': {
        const c = this.one('SELECT * FROM campaigns WHERE id = ?', Number(b.id) || 0);
        if (!c) return { ok: false, error: 'Campagne introuvable.' };
        const id = Number(b.clientId) || 0;
        const list = new Set(jsonList(c.excluded).map(Number));
        if (b.on) list.add(id);
        else list.delete(id);
        this.run('UPDATE campaigns SET excluded = ? WHERE id = ?', JSON.stringify([...list]), c.id);
        if (b.on) this.run("UPDATE campaign_sends SET status = 'annule', at = ? WHERE campaign = ? AND client_id = ? AND status IN ('attente', 'valide')", now, c.id, id);
        else this.run("UPDATE campaign_sends SET status = 'attente' WHERE campaign = ? AND client_id = ? AND status = 'annule'", c.id, id);
        // taken off for the campaigns after it too (30 November 2026); put back: for them too
        this.run('UPDATE clients SET camp_off = ? WHERE id = ?', b.on ? now : 0, id);
        return { ok: true };
      }
      case 'campaign/launch': {
        const c = this.one('SELECT * FROM campaigns WHERE id = ?', Number(b.id) || 0);
        if (!c) return { ok: false, error: 'Campagne introuvable.' };
        if (c.status !== 'brouillon') return { ok: false, error: 'Cette campagne est déjà lancée.' };
        if (!c.tested) return { ok: false, error: 'Envoyez-vous d’abord un essai (après la dernière modification), pour voir l’e-mail tel que vos clients le recevront.' };
        if (c.gift > 0 && c.gift_until <= now) return { ok: false, error: 'La date de validité de la carte cadeau est passée : changez-la.' };
        const rows = this.campaignAudience(c).rows.filter((r) => !r.excluded);
        if (!rows.length) return { ok: false, error: 'Personne à qui envoyer cette campagne.' };
        for (const r of rows) this.run('INSERT OR IGNORE INTO campaign_sends (campaign, client_id, email, first, last) VALUES (?, ?, ?, ?, ?)', c.id, r.id, r.email, r.first, r.last);
        this.run("UPDATE campaigns SET status = 'en cours', launched = ?, fails = 0, last_error = '' WHERE id = ?", now, c.id);
        this.campaignRev(now);
        return { ok: true, n: rows.length };
      }
      // paused, going again, or stopped for good (what was not sent is cancelled)
      case 'campaign/state': {
        const c = this.one('SELECT * FROM campaigns WHERE id = ?', Number(b.id) || 0);
        if (!c) return { ok: false, error: 'Campagne introuvable.' };
        const to = String(b.status || '');
        if (to === 'pause' && c.status === 'en cours') this.run("UPDATE campaigns SET status = 'pause' WHERE id = ?", c.id);
        else if (to === 'en cours' && c.status === 'pause') this.run("UPDATE campaigns SET status = 'en cours', fails = 0, last_error = '' WHERE id = ?", c.id);
        else if (to === 'arretee' && (c.status === 'en cours' || c.status === 'pause')) {
          this.run("UPDATE campaign_sends SET status = 'annule' WHERE campaign = ? AND status IN ('attente', 'valide')", c.id);
          this.run("UPDATE campaigns SET status = 'arretee', done = ? WHERE id = ?", now, c.id);
        } else return { ok: false, error: 'Impossible depuis l’état actuel de la campagne.' };
        return { ok: true };
      }
      // the e-mails that failed, sent again with the next batches
      case 'campaign/retry': {
        const c = this.one('SELECT * FROM campaigns WHERE id = ?', Number(b.id) || 0);
        if (!c) return { ok: false, error: 'Campagne introuvable.' };
        const n = this.one("SELECT COUNT(*) AS n FROM campaign_sends WHERE campaign = ? AND status = 'erreur'", c.id).n;
        this.run("UPDATE campaign_sends SET status = 'attente', error = '' WHERE campaign = ? AND status = 'erreur'", c.id);
        if (c.status === 'terminee') this.run("UPDATE campaigns SET status = 'en cours', done = 0, fails = 0, last_error = '' WHERE id = ?", c.id);
        return { ok: true, n };
      }
      case 'campaign/delete': {
        const c = this.one('SELECT * FROM campaigns WHERE id = ?', Number(b.id) || 0);
        if (!c || c.status !== 'brouillon') return { ok: false, error: 'Seul un brouillon se supprime.' };
        this.run('DELETE FROM campaigns WHERE id = ?', c.id);
        return { ok: true };
      }
      /**
       * The next e-mails of the campaign going on (booking/worker.js, campaignTick): at most `max`,
       * within its ceiling of the day; each client's link key made, and its gift card (in its name,
       * once: the same card if the batch is tried again). The rows go « envoi » until
       * campaign/sent says how it went; a row left « envoi » 30 minutes (the job cut short) is said
       * « erreur » (to check: the e-mail may have left), never sent twice by itself.
       */
      case 'campaign/next': {
        this.run("UPDATE campaign_sends SET status = 'erreur', error = 'Envoi non confirmé (à vérifier avant de renvoyer)' WHERE status = 'envoi' AND at < ?", now - 30 * 60000);
        const c = this.one("SELECT * FROM campaigns WHERE status = 'en cours' ORDER BY launched LIMIT 1");
        if (!c) return { items: [] };
        const room = Math.max(0, c.per_day - this.campaignToday(now));
        // the e-mails approved spread at random over the looks left today (30 November 2026): about
        // their share each time, more or less (×0.4 to ×1.6, rounded at random), never more than a
        // few at once (3 for 90 a day): what is left at 19 h leaves the next day, spread with it
        const approved = this.one("SELECT COUNT(*) AS n FROM campaign_sends WHERE campaign = ? AND status = 'valide'", c.id).n;
        const ticks = Math.max(1, Number(b.ticksLeft) || 1);
        const cap = Math.max(2, Math.ceil((c.per_day / 120) * 4));
        const share = (approved / ticks) * (0.4 + Math.random() * 1.2);
        // (behind, by chance: enough now that the looks left, a few each, still take all of them by
        // 19 h — 1 December 2026: one e-mail of 63 was left for the next day once in 15 days)
        const behind = Math.max(0, approved - (ticks - 1) * cap);
        const spread = Math.max(behind, Math.floor(share) + (Math.random() < share - Math.floor(share) ? 1 : 0));
        const max = Math.min(Number(b.max) || Math.min(cap, spread), room);
        const items = [];
        if (max > 0) {
          // (only the e-mails the workshop approved: the day's batch, campaign/approve)
          for (const s of this.all(`SELECT s.client_id, s.email, s.first, s.last, k.id AS kid, k.first AS kfirst, k.last AS klast, k.news_off, k.camp_off, k.mail_token FROM campaign_sends s LEFT JOIN clients k ON k.id = s.client_id WHERE s.campaign = ? AND s.status = 'valide' ORDER BY ${b.max ? 's.rowid' : 'random()'} LIMIT ?`, c.id, max * 3)) {
            if (items.length >= max) break;
            const mark = (status, extra = '') => this.run('UPDATE campaign_sends SET status = ?, error = ?, at = ? WHERE campaign = ? AND client_id = ?', status, extra, now, c.id, s.client_id);
            if (!s.kid) {
              mark('annule', 'Client supprimé');
              continue;
            }
            if (s.news_off) {
              mark('desinscrit');
              continue;
            }
            // (left out of the campaigns by the workshop meanwhile: its card, another campaign)
            if (s.camp_off) {
              mark('annule', 'Retiré par l’atelier');
              continue;
            }
            const it = this.campaignItem(c, s, now);
            if (it.error) {
              mark('erreur', it.error);
              continue;
            }
            items.push(it.item);
          }
        }
        if (!items.length && !this.one("SELECT 1 AS x FROM campaign_sends WHERE campaign = ? AND status IN ('attente', 'valide', 'envoi') LIMIT 1", c.id)) {
          this.run("UPDATE campaigns SET status = 'terminee', done = ? WHERE id = ?", now, c.id);
          return { campaign: c, items: [], finished: true, counts: this.campaignCounts(c.id) };
        }
        // nothing approved and a batch ready (the 7:30 notification missed): told once a day
        const ask = items.length ? 0 : this.campaignAsk(c, now, true);
        return { campaign: this.withPromo(c), items, capped: room <= 0, ask };
      }
      // how a batch went: sent, failed (each its reason), or put back (Resend said no to the whole
      // batch: tried again later; after 3 batches refused in a row, the campaign pauses itself)
      case 'campaign/sent': {
        const id = Number(b.id) || 0;
        for (const cid of b.ok || []) this.run("UPDATE campaign_sends SET status = 'envoye', error = '', at = ? WHERE campaign = ? AND client_id = ? AND status = 'envoi'", now, id, Number(cid));
        for (const f of b.failed || []) this.run("UPDATE campaign_sends SET status = 'erreur', error = ?, at = ? WHERE campaign = ? AND client_id = ? AND status = 'envoi'", clip(f.error, 200), now, id, Number(f.clientId));
        // (approved already: they stay approved, and leave with the next batches)
        for (const cid of b.back || []) this.run("UPDATE campaign_sends SET status = 'valide' WHERE campaign = ? AND client_id = ? AND status = 'envoi'", id, Number(cid));
        let paused = false;
        if (b.error) {
          const c = this.one('SELECT fails FROM campaigns WHERE id = ?', id);
          paused = (c?.fails || 0) + 1 >= 3;
          this.run(`UPDATE campaigns SET fails = fails + 1, last_error = ?${paused ? ", status = 'pause'" : ''} WHERE id = ?`, clip(b.error, 300), id);
        } else this.run("UPDATE campaigns SET fails = 0, last_error = '' WHERE id = ?", id);
        return { ok: true, paused };
      }
      // a client left out of the campaigns by the workshop, or put back (its card)
      case 'client/campaigns': {
        const id = Number(b.id) || 0;
        if (!this.one('SELECT id FROM clients WHERE id = ?', id)) return { ok: false, error: 'Client introuvable.' };
        this.run('UPDATE clients SET camp_off = ? WHERE id = ?', b.off ? now : 0, id);
        if (!b.off) for (const c of this.all('SELECT id, excluded FROM campaigns WHERE excluded LIKE ?', `%${id}%`)) this.run('UPDATE campaigns SET excluded = ? WHERE id = ?', JSON.stringify(jsonList(c.excluded).map(Number).filter((x) => x !== id)), c.id);
        return { ok: true };
      }
      // ------------------------------------------------ the lettre d'information (16 December 2026)
      // a sign-up from the site: { email, now } → { send: token } when a confirmation e-mail is to go,
      // { already } when the address already receives the offers, { wait } when one went a moment
      // ago (one e-mail per address per 10 minutes, 3 at most), { full } past 40 sign-ups a day
      case 'lettre/ask': {
        const email = clip(b.email, 120).trim().toLowerCase();
        if (!EMAIL_OK.test(email)) return { error: 'Adresse e-mail non valable.' };
        this.run('DELETE FROM lettre_wait WHERE created < ?', now - 7 * DAY);
        const k = this.one('SELECT news_optin, news_off FROM clients WHERE lower(trim(email)) = ? ORDER BY news_optin DESC LIMIT 1', email);
        if (k?.news_optin && !k.news_off) return { already: true };
        const w = this.one('SELECT * FROM lettre_wait WHERE email = ?', email);
        if (w && (now - w.sent < 10 * 60 * 1000 || w.sends >= 3)) return { wait: true };
        if (this.one('SELECT COUNT(*) AS n FROM lettre_wait WHERE sent >= ?', now - DAY).n >= 40) return { full: true };
        const token = w?.token || hex(16);
        this.run('INSERT INTO lettre_wait (email, token, created, sent, sends) VALUES (?, ?, ?, ?, 1) ON CONFLICT(email) DO UPDATE SET sent = excluded.sent, sends = sends + 1', email, token, now, now);
        return { send: token, email };
      }
      // the link of the confirmation e-mail followed (its button): the address in the client file
      // (a new card « lettre d'information », or the client's own), the offers on. { ok, id, token }
      case 'lettre/confirm': {
        const email = clip(b.email, 120).trim().toLowerCase();
        const w = email ? this.one('SELECT * FROM lettre_wait WHERE email = ?', email) : null;
        const known = this.one('SELECT id, mail_token, news_optin, news_off FROM clients WHERE lower(trim(email)) = ? ORDER BY id LIMIT 1', email);
        // (the link followed twice: still fine)
        if (!w && known?.news_optin && !known.news_off) return { ok: true, id: known.id, token: known.mail_token, again: true };
        if (!w || !b.token || String(b.token) !== w.token || w.created < now - 7 * DAY) return { ok: false, error: 'Ce lien n’est pas (ou plus) valable : inscrivez-vous de nouveau depuis le site.' };
        const id = known?.id || this.upsertClient({ email }, now, 'lettre d’information');
        const token = known?.mail_token || hex(12);
        this.run('UPDATE clients SET news_optin = CASE WHEN news_optin > 0 AND news_off = 0 THEN news_optin ELSE ? END, news_off = 0, mail_token = ? WHERE id = ?', now, token, id);
        this.run('DELETE FROM lettre_wait WHERE email = ?', email);
        return { ok: true, id, token };
      }

      // the offers stopped (the link of an e-mail: its key; or the workshop) or wanted again
      case 'client/news': {
        const k = this.one('SELECT id, first, mail_token, news_off FROM clients WHERE id = ?', Number(b.id) || 0);
        if (!k || (!b.workshop && (!k.mail_token || String(b.token || '') !== k.mail_token))) return { ok: false, error: 'Ce lien n’est pas (ou plus) valable.' };
        this.run('UPDATE clients SET news_off = ? WHERE id = ?', b.off ? k.news_off || now : 0, k.id);
        return { ok: true, first: k.first, off: !!b.off };
      }

      // ------------------------------------------------ codes
      case 'code/create': {
        const origin = clip(b.origin, 120);
        const known = origin ? this.one('SELECT * FROM codes WHERE origin = ? ORDER BY created DESC LIMIT 1', origin) : null;
        if (known) {
          // (a voucher spent as a gift card: used once something was taken off its card)
          const card = this.one('SELECT amount, balance FROM gifts WHERE code = ?', known.code);
          return { ok: true, code: known.code, owner: known.owner, amount: R.referral.amount, expires: known.expires, used: known.used || (card && card.balance < card.amount - 0.001 ? 1 : 0) };
        }
        // (« Thomas Leroy » → THOMAS-…: the first name only in the code)
        const first = String(b.owner || '').trim().split(/\s+/)[0];
        let code = newCode(first);
        while (this.one('SELECT code FROM codes WHERE code = ?', code) || this.one('SELECT code FROM promos WHERE code = ?', code)) code = newCode(first);
        const expires = now + Math.round(R.referral.months * 30.44 * DAY);
        this.run('INSERT INTO codes (code, owner, email, origin, created, expires, client_id) VALUES (?, ?, ?, ?, ?, ?, ?)', code, clip(b.owner, 60), clip(b.email, 120).toLowerCase(), origin, now, expires, Number(b.clientId) || 0);
        return { ok: true, code, owner: clip(b.owner, 60), amount: R.referral.amount, expires };
      }
      case 'code/check': {
        const code = referralCode(b.code);
        const pro = code ? this.one('SELECT * FROM pros WHERE code = ? OR ref_code = ?', code, code) : null;
        if (pro) return pro.ref_code === code ? this.refStatus(pro, now) : this.proStatus(pro, now);
        if (isGiftCode(code)) return this.giftStatus(this.one('SELECT * FROM gifts WHERE code = ?', code), now) || { ok: false, error: 'Cette carte cadeau n’existe pas : vérifiez le code.' };
        // a « bon d'achat » of the J+7: a gift card now (one card a booking, with one promotion code)
        const voucher = !isPremiumCode(code) && code ? this.voucherGift(code, now) : null;
        if (voucher) return this.giftStatus(voucher, now);
        if (isPremiumCode(code)) return this.memberStatus(this.one('SELECT * FROM members WHERE number = ?', code), now) || { ok: false, error: 'Ce numéro de carte Premium n’existe pas : vérifiez-le.' };
        return this.promoStatus(this.one('SELECT * FROM promos WHERE code = ?', code), now) || this.referralStatus(this.one('SELECT * FROM codes WHERE code = ?', code), now) || { ok: false, error: 'Ce code n’existe pas : vérifiez-le.' };
      }
      case 'code/redeem': {
        const r = this.one('SELECT * FROM codes WHERE code = ?', referralCode(b.code));
        // the same booking confirmed twice (Stripe may notify twice): already counted
        if (r?.used && r.used_ref && r.used_ref === clip(b.ref, 120)) return { ok: true, again: true };
        const s = this.referralStatus(r, now) || { ok: false, error: 'Ce code n’existe pas : vérifiez-le.' };
        if (!s.ok) return s;
        this.run('UPDATE codes SET used = ?, used_by = ?, used_ref = ?, used_where = ? WHERE code = ? AND used = 0', now, clip(b.by, 80), clip(b.ref, 120), clip(b.where, 40), r.code);
        return { ok: true };
      }
      case 'codes/list': {
        const n = this.one('SELECT COUNT(*) AS given, SUM(used > 0) AS used FROM codes');
        return { codes: this.all('SELECT * FROM codes ORDER BY created DESC LIMIT 300'), given: n.given || 0, used: n.used || 0, offered: (n.used || 0) * R.referral.amount, promos: this.all('SELECT * FROM promos ORDER BY created DESC') };
      }
      // ------------------------------------------------ promotions
      case 'promo/save': {
        const code = referralCode(b.code);
        if (!/^[A-Z0-9][A-Z0-9-]{2,19}$/.test(code)) return { ok: false, error: 'Le code doit faire de 3 à 20 lettres ou chiffres (ex. NOEL, PRINTEMPS27).' };
        if (this.one('SELECT code FROM codes WHERE code = ?', code)) return { ok: false, error: 'Ce code existe déjà comme code de parrainage.' };
        if (this.one('SELECT id FROM pros WHERE code = ? OR ref_code = ?', code, code)) return { ok: false, error: 'Ce code est déjà celui d’un partenaire pro.' };
        if (code.startsWith(`${GIFT_PREFIX}-`) || code.startsWith(`${PREMIUM_PREFIX}-`)) return { ok: false, error: `Les codes qui commencent par ${GIFT_PREFIX}- ou ${PREMIUM_PREFIX}- sont réservés aux cartes.` };
        const percent = Math.max(0, Math.min(90, Number(b.percent) || 0));
        const amount = Math.max(0, Math.min(1000, Number(b.amount) || 0));
        if (!percent && !amount) return { ok: false, error: 'Indiquez une remise : un pourcentage ou un montant.' };
        if (!b.starts || !b.ends || b.ends < b.starts) return { ok: false, error: 'Indiquez les dates : du … au … (la fin après le début).' };
        const services = (Array.isArray(b.services) ? b.services : []).filter((s) => ['tint', 'lights'].includes(s));
        const known = this.one('SELECT * FROM promos WHERE code = ?', code);
        if (known && !b.update) return { ok: false, error: `Le code ${code} existe déjà : modifiez-le dans la liste.` };
        const values = [clip(b.label, 60), percent, percent ? 0 : amount, services.join(','), Math.max(0, Math.floor(Number(b.maxUses) || 0)), dayStart(b.starts), dayEnd(b.ends), b.members ? 1 : 0];
        if (known) this.run('UPDATE promos SET label = ?, percent = ?, amount = ?, services = ?, max_uses = ?, starts = ?, expires = ?, members = ? WHERE code = ?', ...values, code);
        else this.run('INSERT INTO promos (label, percent, amount, services, max_uses, starts, expires, members, code, active, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)', ...values, code, now);
        return { ok: true, code };
      }
      case 'promo/active': {
        this.run('UPDATE promos SET active = ? WHERE code = ?', b.active ? 1 : 0, referralCode(b.code));
        return { ok: true };
      }
      case 'promo/use': {
        this.run('UPDATE promos SET uses = uses + 1 WHERE code = ?', referralCode(b.code));
        return { ok: true };
      }
      // ------------------------------------------------ the band of the site
      case 'banners/list':
        return { banners: this.all('SELECT * FROM banners ORDER BY starts DESC, created DESC') };
      // the band on now (or the next one), for the home of the workshop's space
      case 'banner/get':
        return { banner: this.one('SELECT * FROM banners WHERE active = 1 AND expires >= ? ORDER BY (starts <= ?) DESC, starts ASC LIMIT 1', now, now) };
      case 'banner/save': {
        if (!clip(b.text, 260)) return { ok: false, error: 'Écrivez le texte du bandeau.' };
        if (!b.starts || !b.ends || b.ends < b.starts) return { ok: false, error: 'Indiquez les dates du bandeau.' };
        const theme = ['classique', 'noel', 'neon', 'nouvel-an'].includes(b.theme) ? b.theme : 'classique';
        const values = [theme, clip(b.title, 60), clip(b.text, 260), clip(b.cta, 30) || 'Réserver', referralCode(b.code), dayStart(b.starts), dayEnd(b.ends), b.active ? 1 : 0];
        if (b.id && this.one('SELECT id FROM banners WHERE id = ?', String(b.id))) this.run('UPDATE banners SET theme = ?, title = ?, text = ?, cta = ?, code = ?, starts = ?, expires = ?, active = ? WHERE id = ?', ...values, String(b.id));
        else this.run('INSERT INTO banners (theme, title, text, cta, code, starts, expires, active, id, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', ...values, `b${now}`, now);
        return { ok: true };
      }
      case 'banner/active':
        this.run('UPDATE banners SET active = ? WHERE id = ?', b.active ? 1 : 0, String(b.id));
        return { ok: true };
      case 'banner/delete':
        this.run('DELETE FROM banners WHERE id = ?', String(b.id));
        return { ok: true };
      // the band the site shows now: the most recent start among those on
      case 'banner/public': {
        // b.id: one band shown whatever its dates (« Voir sur le site » from the workshop's space)
        const x = b.id ? this.one('SELECT * FROM banners WHERE id = ?', String(b.id)) : this.one('SELECT * FROM banners WHERE active = 1 AND starts <= ? AND expires >= ? ORDER BY starts DESC, created DESC LIMIT 1', now, now);
        if (!x) return { banner: null };
        // the countdown of the band: the dates of its code (until its last day 23:59), else its own
        const p = x.code ? this.one('SELECT starts, expires FROM promos WHERE code = ? AND active = 1', x.code) : null;
        return { banner: { id: `${x.id}-${x.created}`, theme: x.theme, title: x.title, text: x.text, cta: x.cta, code: x.code, starts: p ? p.starts : x.starts, ends: (p ? p.expires : x.expires) + 1 } };
      }
      // ------------------------------------------------ clients, bookings, requests
      case 'booking/add': {
        if (this.one('SELECT session FROM bookings WHERE session = ?', clip(b.session, 120))) return { ok: true, again: true };
        // (booked in the clients' app: the file of its account, whatever the e-mail typed)
        const id = Number(b.clientId) && this.one('SELECT id FROM clients WHERE id = ?', Number(b.clientId)) ? Number(b.clientId) : this.upsertClient(b.customer || {}, now, 'réservation en ligne');
        // a member (active the day of the booking): the appointment counts for their tiers
        const m = this.memberOf({ email: b.customer?.email, clientId: id }, now);
        const member = m?.active ? m : null;
        if (member && !member.client_id) this.run('UPDATE members SET client_id = ? WHERE number = ?', id, member.number);
        this.run(
          'INSERT INTO bookings (session, client_id, event, date, time, minutes, items, total, discount, code, code_kind, mode, paid, vehicle, live, created, gift, gift_amount, member) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          clip(b.session, 120), id, clip(b.event, 120), clip(b.date, 10), clip(b.time, 5), Number(b.minutes) || 0, JSON.stringify(b.items || []).slice(0, 2000), Number(b.total) || 0, Number(b.discount) || 0, referralCode(b.code), clip(b.codeKind, 20), clip(b.mode, 10), Number(b.paid) || 0, clip(b.customer?.vehicle, 80), b.live === false ? 0 : 1, Number(b.created) || now, b.gift ? referralCode(b.gift) : '', round2(b.giftAmount), member?.number || ''
        );
        // (the deposit received at the workshop: by card, transfer, cash or cheque)
        if (b.transfer) this.run('UPDATE bookings SET transfer = ? WHERE session = ?', JSON.stringify(b.transfer).slice(0, 1000), clip(b.session, 120));
        if (b.mode === 'tpe' && Number(b.paid) > 0) this.run('UPDATE bookings SET payments = ? WHERE session = ?', JSON.stringify([{ ref: 'tpe', amount: Math.round(Number(b.paid) * 100) / 100, at: now, how: ['tpe', 'virement', 'especes', 'cheque'].includes(b.how) ? b.how : 'tpe' }]), clip(b.session, 120));
        this.creditFor(b.session, now);
        // (a member's appointment counts for the levels on its day: member/count, the morning job)
        // a link sent by the workshop, now paid: the quote it answered is « Validé »
        const link = this.one("SELECT * FROM links WHERE session = ? AND session <> ''", clip(b.session, 120));
        this.run("UPDATE links SET status = 'paye' WHERE session = ? AND session <> ''", clip(b.session, 120));
        const tied = link ? this.all('SELECT id FROM requests WHERE link = ?', link.id) : [];
        for (const r of tied) this.linkPaid(r.id, link, now);
        // else, the client had asked for a quote for what they booked: that quote is « Validé »
        // (not for an appointment written at the workshop: its link, made next, says it)
        const booked = kinds((b.items || []).map((i) => i.label).join(' '));
        const when = /^\d{4}-\d{2}-\d{2}$/.test(String(b.date)) ? `${String(b.date).split('-').reverse().join('/')} à ${String(b.time).replace(':', ' h ')}` : '';
        if (!tied.length && !b.atelier)
          for (const r of this.all("SELECT id, services FROM requests WHERE client_id = ? AND status IN ('nouveau', 'envoye', 'reponse', 'sans_suite') AND at > ?", id, now - 180 * DAY))
            if (kinds(r.services).some((k) => booked.includes(k))) {
              this.run('UPDATE requests SET booking = ?, unread = unread + 1 WHERE id = ?', clip(b.session, 120), r.id);
              this.setStatus(r.id, 'valide', now, `Rendez-vous réservé et payé en ligne${when ? ` pour le ${when}` : ''}.`);
            }
        return { ok: true, clientId: id, member: member ? { number: member.number, first: member.first } : null };
      }
      case 'request/add': {
        // (b.clientId: a quote the workshop writes for a client of its file: that very card)
        const id = Number(b.clientId) && this.one('SELECT id FROM clients WHERE id = ?', Number(b.clientId)) ? Number(b.clientId) : this.upsertClient(b.customer || {}, now, 'demande de devis');
        this.run('INSERT INTO requests (client_id, at, services, vehicle, wish, message, source) VALUES (?, ?, ?, ?, ?, ?, ?)', id, now, clip(b.services, 300), clip(b.customer?.vehicle, 80), clip(b.wish, 120), String(b.message || '').trim().slice(0, 2000), clip(b.customer?.source, 180));
        const requestId = this.one('SELECT last_insert_rowid() AS id').id;
        if (b.atelier) this.run('UPDATE requests SET unread = 0 WHERE id = ?', requestId);
        // a company's quote: the card says « Professionnel » (unless the workshop said otherwise)
        if (b.ctype === 'pro') this.run("UPDATE clients SET ctype = 'pro' WHERE id = ? AND ctype = ''", id);
        return { ok: true, clientId: id, requestId };
      }
      // the quote being written for a request (its lines, its discount, its message)
      case 'quote/services':
        this.run("UPDATE requests SET services = ? WHERE id = ?", clip(b.services, 300), Number(b.id) || 0);
        return { ok: true };
      case 'quote/reply-draft':
        this.run('UPDATE requests SET reply_draft = ? WHERE id = ?', String(b.text || '').slice(0, 6000), Number(b.id) || 0);
        return { ok: true };
      case 'quote/draft-save': {
        if (!this.request(b.id)) return { ok: false, error: 'Demande introuvable.' };
        this.run('UPDATE requests SET draft = ? WHERE id = ?', JSON.stringify(b.draft || {}).slice(0, 20000), Number(b.id));
        return { ok: true };
      }
      case 'quote/devis-save': {
        if (!this.request(b.id)) return { ok: false, error: 'Demande introuvable.' };
        this.run('UPDATE requests SET devis = ? WHERE id = ?', JSON.stringify(b.devis || {}).slice(0, 50000), Number(b.id));
        return { ok: true };
      }
      // ------------------------------------------------ quote discussions
      case 'quote/public': {
        const r = this.request(b.n);
        if (!r || !r.token || String(b.t || '') !== r.token) return { ok: false, error: 'Ce lien de devis n’est pas valable.' };
        // the quote written in the space and sent: its lines, its discount, its total (the client
        // books from it); booked already: its appointment paid or confirmed
        let d = null;
        try {
          d = r.devis ? JSON.parse(r.devis) : null;
        } catch {}
        // a new quote being written: the client keeps the one sent before until the new one leaves
        if (d && !d.sent && d.prev?.sent) d = { ...d, ...d.prev };
        const written = !!(d?.sent && Array.isArray(d.lines) && d.lines.length);
        // a price agreed without a quote written: its one line, its length, its deposit
        const offer = !written && d?.offer?.unit > 0 ? d.offer : null;
        const lines = written ? d.lines.map((l) => ({ label: l.label, detail: l.detail || '', qty: Number(l.qty) || 1, unit: Number(l.unit) || 0, minutes: Number(l.minutes) || 0 })) : offer ? [{ label: offer.label, detail: '', qty: 1, unit: offer.unit, minutes: offer.minutes }] : [];
        const gross = round2(lines.reduce((a, l) => a + l.qty * l.unit, 0));
        const v = Number(String(d?.remise ?? '').replace(/\s/g, '').replace(',', '.')) || 0;
        const remiseOff = written ? Math.max(0, Math.min(gross, round2(d.remiseType === 'amount' ? v : (gross * Math.min(100, v)) / 100))) : 0;
        // a promotion code written on the quote (30 November 2026): its amount fixed when it was written
        const coded = written ? d : offer;
        const codeOff = coded?.code ? Math.max(0, Math.min(gross, round2(Number(coded.codeOff) || 0))) : 0;
        const off = Math.min(gross, round2(remiseOff + codeOff));
        const link = r.link ? this.one('SELECT status FROM links WHERE id = ?', r.link) : null;
        const booked = !!link && ['paye', 'confirme'].includes(link.status);
        const total = lines.length ? round2(gross - off) : r.amount;
        const minutes = offer ? offer.minutes : Number(d?.minutes) || lines.reduce((a, l) => a + (l.minutes || 60) * Math.max(1, Math.round(l.qty)), 0);
        // (« Devis seul »: its appointment already agreed, nothing to book here)
        // (« RDV fixé + acompte »: its appointment set by the workshop, held while its deposit is
        // waiting: its day, its payment page; the hold over, the client books as usual)
        const held = written && d.rdv?.link ? this.one('SELECT id, date, time, due, url, expires, status FROM links WHERE id = ?', Number(d.rdv.link)) : null;
        const fixed = held && held.status === 'attente' && held.url && held.expires > now ? { date: held.date, time: held.time, due: held.due, url: held.url } : null;
        const seul = written && (d.accept === false && !d.rdvMode);
        // and its gift card (paid with it when the client books: worker.js quoteOffer, atelierBooking)
        const promo = codeOff ? { code: coded.code, label: coded.codeLabel || `Code ${coded.code}`, off: codeOff, kind: coded.codeKind || (isPremiumCode(coded.code) ? 'premium' : 'promo') } : null;
        const gift = written && d.gift && Number(d.giftAmount) > 0 ? { code: d.gift, label: d.giftLabel || 'Carte cadeau', amount: Math.min(total, round2(Number(d.giftAmount))) } : null;
        return { ok: true, n: r.id, firstName: r.first, vehicle: d?.vehicle || r.vehicle, services: r.services, amount: total, status: r.status, at: r.at, number: written ? d.number || '' : '', lines, discount: off, promo, gift, total, deposit: quoteDeposit(offer || d, total).amount, depositPct: quoteDeposit(offer || d, total).pct, minutes, booked, seul, rdv: booked ? null : fixed, bookable: lines.length > 0 && !!r.email && !booked && !seul && !fixed };
      }
      // « Vu par le client »: its quote's page opened; told (a note, a notification) the first time
      // since the workshop last wrote, or after 12 hours
      case 'quote/view': {
        const r = this.request(b.n);
        if (!r) return { ok: false };
        const lastOut = this.one("SELECT MAX(at) AS at FROM messages WHERE request_id = ? AND dir = 'out'", r.id)?.at || 0;
        const tell = !r.viewed_at || r.viewed_at < lastOut || now - r.viewed_at > 12 * 3600000;
        const device = clip(b.device, 20);
        this.run('UPDATE requests SET views = views + 1, viewed_at = ?, viewed_device = ? WHERE id = ?', now, device, r.id);
        if (tell) this.addMessage(r.id, { at: now, dir: 'note', text: `👀 Devis consulté en ligne par ${r.first || 'le client'}${device ? ` (${device})` : ''}.` });
        return { ok: true, tell, n: r.id, first: r.first, last: r.last, services: r.services, vehicle: r.vehicle };
      }
      case 'quotes/list': {
        this.age(now);
        const st = Object.hasOwn(QUOTE_STATUS, b.status) ? b.status : '';
        // « Rechercher » (16 December 2026): a name, a phone, a plate, a car, a quote's number — the
        // requests that match it (accents and capitals left aside), the latest 300
        const found = searchIds(this, b.q);
        const rows = this.all(
          `SELECT r.id, r.at, r.status, r.status_at, r.amount, r.services, r.vehicle, r.unread, r.last_at, r.client_id, c.first, c.last, c.phone, c.email, c.plate,
            CASE WHEN r.devis LIKE '{%' THEN json_extract(r.devis, '$.plate') END AS dplate,
            CASE WHEN r.devis LIKE '{%' THEN json_extract(r.devis, '$.company') END AS company,
            CASE WHEN r.devis LIKE '{%' THEN json_extract(r.devis, '$.number') END AS number,
            CASE WHEN r.devis LIKE '{%' THEN json_extract(r.devis, '$.sent') END AS written,
            (SELECT text FROM messages m WHERE m.request_id = r.id AND m.dir <> 'note' ORDER BY m.at DESC, m.id DESC LIMIT 1) AS last_text,
            (SELECT dir FROM messages m WHERE m.request_id = r.id AND m.dir <> 'note' ORDER BY m.at DESC, m.id DESC LIMIT 1) AS last_dir,
            MAX(r.status_at, COALESCE((SELECT MAX(at) FROM messages m WHERE m.request_id = r.id AND m.dir IN ('in', 'out')), 0)) AS quiet,
            r.views, r.viewed_at, r.viewed_device, r.vu_ack,
            COALESCE((SELECT MAX(at) FROM messages m WHERE m.request_id = r.id AND m.dir = 'out'), 0) AS last_out
           FROM requests r LEFT JOIN clients c ON c.id = r.client_id WHERE (? = '' OR r.status = ?)${found ? ` AND r.id IN (${found.join(',') || '0'})` : ''}
           ORDER BY (r.unread > 0) DESC, MAX(r.at, r.last_at) DESC LIMIT 300`,
          st,
          st
        );
        const counts = Object.fromEntries(Object.keys(QUOTE_STATUS).map((k) => [k, 0]));
        for (const x of this.all('SELECT status, COUNT(*) AS n FROM requests GROUP BY status')) counts[x.status] = x.n;
        const { remind } = this.delays();
        for (const q of rows) {
          q.remind = !!(remind && q.status === 'envoye' && now - q.quiet > remind * DAY);
          // seen by the client since the workshop last wrote, and no answer: the moment to call (until
          // the workshop opens the quote: 15 December 2026)
          q.vu = !!(q.viewed_at && q.viewed_at >= q.last_out && q.viewed_at > q.vu_ack && ['envoye', 'lien'].includes(q.status));
        }
        const vus = this.one("SELECT COUNT(*) AS n FROM requests r WHERE r.status IN ('envoye', 'lien') AND r.viewed_at > 0 AND r.viewed_at > r.vu_ack AND r.viewed_at >= COALESCE((SELECT MAX(at) FROM messages m WHERE m.request_id = r.id AND m.dir = 'out'), 0)").n;
        return { quotes: rows, counts, vus, unread: this.one('SELECT COUNT(*) AS n FROM requests WHERE unread > 0').n, delays: this.delays() };
      }
      case 'quote/offer': {
        const r = this.request(b.id);
        if (!r) return { ok: false, error: 'Demande introuvable.' };
        let before = null;
        try {
          before = JSON.parse(r.devis || 'null')?.offer || null;
        } catch {}
        const { error } = b.offer ? this.offerCode(r, b.offer, before, now) : {};
        if (error) return { ok: false, error };
        const offer = this.offerSave(this.ready(r), b.offer, now);
        return { ok: true, offer };
      }
      // a code for this request's quote (« before »: the one already on it), and those to propose
      case 'quote/code': {
        const r = this.request(b.id);
        return r ? this.quoteCode(r, b.code, b.before || null, now) : { ok: false, error: 'Demande introuvable.' };
      }
      case 'quote/codes': {
        const r = this.request(b.id);
        return { codes: r ? this.quoteCodes(r, now) : [] };
      }
      case 'quote/get': {
        const r = this.request(b.id);
        if (!r) return { quote: null };
        let messages = this.all('SELECT * FROM messages WHERE request_id = ? ORDER BY at, id', r.id).map((x) => ({ ...x, files: JSON.parse(x.files || '[]') }));
        // a request made before the discussions: its message as the first one
        if (!messages.length) messages = [{ id: 0, at: r.at, dir: 'in', via: 'site', text: r.message, files: [] }];
        const link = r.link ? this.one('SELECT id, status, mode, due, total, date, time, expires FROM links WHERE id = ?', r.link) : null;
        // already came to the workshop, as the file says (an appointment, another quote validated, a
        // client since): « Déjà client » ticked on the form is not enough
        const came = r.client_id ? this.one("SELECT (SELECT COUNT(*) FROM bookings WHERE client_id = c.id) + (SELECT COUNT(*) FROM requests WHERE client_id = c.id AND status = 'valide' AND id <> ?) + (c.client_since > 0) AS n FROM clients c WHERE c.id = ?", r.id, r.client_id)?.n || 0 : 0;
        return { quote: { ...this.ready(r), came }, messages, link };
      }
      // the morning: the quotes newly « à relancer » (sent, no news for `remind` days), told once
      case 'quotes/remind-due': {
        this.age(now);
        const { remind } = this.delays();
        if (!remind) return { quotes: [] };
        const rows = this.all(
          `SELECT r.id, c.first, c.last, r.remind_told, MAX(r.status_at, COALESCE((SELECT MAX(at) FROM messages m WHERE m.request_id = r.id AND m.dir IN ('in', 'out')), 0)) AS quiet
           FROM requests r LEFT JOIN clients c ON c.id = r.client_id WHERE r.status = 'envoye'`
        ).filter((q) => now - q.quiet > remind * DAY && q.remind_told < q.quiet);
        for (const q of rows) this.run('UPDATE requests SET remind_told = ? WHERE id = ?', q.quiet, q.id);
        return { quotes: rows.map((q) => ({ id: q.id, who: [q.first, q.last].filter(Boolean).join(' ') })) };
      }
      case 'quotes/badge':
        return { n: this.one("SELECT COUNT(*) AS n FROM requests WHERE unread > 0 OR status IN ('nouveau', 'reponse')").n };
      // the space open on a screen, every half minute: the figures that move, what happened lately,
      // and a version that changes with anything shown
      case 'live': {
        const closed = this.age(now);
        const { remind } = this.delays();
        const counts = Object.fromEntries(Object.keys(QUOTE_STATUS).map((k) => [k, 0]));
        for (const x of this.all('SELECT status, COUNT(*) AS n FROM requests GROUP BY status')) counts[x.status] = x.n;
        const q = this.one(
          `SELECT COUNT(*) AS n FROM requests r WHERE r.status = 'envoye' AND ? > 0 AND ? - MAX(r.status_at, COALESCE((SELECT MAX(at) FROM messages m WHERE m.request_id = r.id AND m.dir IN ('in', 'out')), 0)) > ?`,
          remind,
          now,
          remind * DAY
        );
        const v = this.one(`SELECT (SELECT COALESCE(MAX(value), '0') FROM settings WHERE key = 'campaign:rev') || '.' || (SELECT COALESCE(MAX(id), 0) FROM requests) || '.' || (SELECT COALESCE(MAX(id), 0) FROM messages) || '.' || (SELECT COUNT(*) FROM requests) || '.' || (SELECT COUNT(*) FROM bookings) || '.' || (SELECT COALESCE(SUM(unread), 0) FROM requests) || '.' || (SELECT COALESCE(MAX(status_at), 0) FROM requests) || '.' || (SELECT COUNT(*) FROM clients) || '.' || (SELECT COUNT(*) FROM links) || '.' || (SELECT COUNT(*) FROM links WHERE status = 'attente') || '.' || COALESCE((SELECT value FROM settings WHERE key = 'cal:rev'), '') AS v`).v;
        return {
          v,
          closed,
          badge: this.one("SELECT COUNT(*) AS n FROM requests WHERE unread > 0 OR status IN ('nouveau', 'reponse')").n,
          counts,
          unread: this.one('SELECT COUNT(*) AS n FROM requests WHERE unread > 0').n,
          remind: q.n,
          events: this.activity(b.limit || 20),
        };
      }
      case 'activity':
        return { events: this.activity(b.limit) };
      case 'quotes/age':
        return { ok: true, closed: this.age(now) };
      case 'quotes/delays': {
        if (b.set) this.set('quoteDelays', { remind: b.set.remind, close: b.set.close });
        return { ok: true, delays: this.delays() };
      }
      // the quote opened in the space: its messages read, its last view by the client seen
      case 'quote/seen':
        this.run('UPDATE requests SET unread = 0, vu_ack = viewed_at WHERE id = ?', Number(b.id) || 0);
        return { ok: true };
      // a request deleted from the space (its messages and files with it; the client stays)
      case 'quote/delete': {
        const r = this.request(b.id);
        if (!r) return { ok: false, error: 'Demande introuvable.' };
        this.forget([r.id]);
        return { ok: true };
      }
      // ------------------------------------------------ Gmail (booking/gmail.js)
      // the quotes whose e-mails are read in Gmail: not closed, of the last 90 days, with an
      // e-mail address; and the Message-IDs already in their discussion
      case 'gmail/open': {
        // « Sans suite » for less than 30 days: still read, the client may come back
        const rows = this.all("SELECT r.id, r.at, c.email FROM requests r JOIN clients c ON c.id = r.client_id WHERE (r.status <> 'sans_suite' OR r.status_at > ?) AND r.at > ? AND c.email <> '' ORDER BY r.at DESC LIMIT 40", now - 30 * DAY, now - 90 * DAY);
        return { requests: rows.map((r) => ({ ...r, known: this.all("SELECT msgid FROM messages WHERE request_id = ? AND msgid <> ''", r.id).map((x) => x.msgid) })) };
      }
      // e-mails found in Gmail: into their discussion once each; a reply written from Gmail moves a
      // new quote to « Devis envoyé », an answer of the client is unread
      case 'gmail/import': {
        let imported = 0;
        // the clients' messages found: told to the workshop's devices (booking/push.js)
        const incoming = [];
        const items = (Array.isArray(b.items) ? b.items.slice(0, 200) : []).sort((x, y) => (Number(x.at) || 0) - (Number(y.at) || 0));
        for (const it of items) {
          const r = this.request(it.requestId);
          if (!r) continue;
          const key = clip(it.msgid, 300) || `gmail:${clip(it.gid, 60)}`;
          if (this.one('SELECT id FROM messages WHERE request_id = ? AND (msgid = ? OR msgid = ?)', r.id, key, `gmail:${clip(it.gid, 60)}`)) continue;
          const dir = it.dir === 'out' ? 'out' : 'in';
          this.addMessage(r.id, { at: Number(it.at) || now, dir, via: 'gmail', text: String(it.text || '').slice(0, 10000) || '(message sans texte)', msgid: key });
          imported++;
          const at = Number(it.at) || now;
          // the client's message: unread, unless the workshop answered after it (a reply or a
          // payment link sent since); the workshop's: what the client wrote before is answered
          if (dir === 'in' && !this.one("SELECT id FROM messages WHERE request_id = ? AND dir = 'out' AND at > ?", r.id, at)) {
            this.run('UPDATE requests SET unread = unread + 1 WHERE id = ?', r.id);
            incoming.push({ n: r.id, who: r.first || r.email, text: snippetOf(it.text) });
          }
          if (dir === 'out' && !this.one("SELECT id FROM messages WHERE request_id = ? AND dir = 'in' AND at > ?", r.id, at)) this.run('UPDATE requests SET unread = 0 WHERE id = ?', r.id);
          this.follow(r.id, now, { out: 'Réponse envoyée depuis Gmail : devis passé en « Devis envoyé ».', in: 'Réponse du client lue dans Gmail : « Réponse reçue ».' });
        }
        return { ok: true, imported, incoming };
      }
      // a word of the workshop in a quote's discussion (an appointment noted for it, 4 December 2026)
      case 'quote/note': {
        if (!this.request(b.id) || !clip(b.text, 2000)) return { ok: false };
        this.addMessage(Number(b.id), { at: now, dir: 'note', text: clip(b.text, 2000) });
        return { ok: true };
      }
      case 'quote/status': {
        const r = this.request(b.id);
        if (!r) return { ok: false, error: 'Demande introuvable.' };
        const amount = amountOf(b.amount);
        if (amount !== null && amount !== r.amount) this.run('UPDATE requests SET amount = ? WHERE id = ?', amount, r.id);
        if (Object.hasOwn(QUOTE_STATUS, b.status) && b.status !== r.status) this.setStatus(r.id, b.status, now, `Statut changé à l’atelier : ${QUOTE_STATUS[b.status]}.`);
        return { ok: true };
      }
      // ------------------------------------------------ one appointment, changed in the space
      case 'booking/get':
        if (paperId(b.session)) return { booking: this.paperRow(paperId(b.session)) };
        return { booking: this.one('SELECT b.*, c.first, c.last, c.phone, c.email, c.plate, c.company, c.vehicles AS client_vehicles, c.abby_id AS client_abby FROM bookings b LEFT JOIN clients c ON c.id = b.client_id WHERE b.session = ?', clip(b.session, 120)) };
      // its invoice in Abby, as it stands
      case 'booking/invoice':
        this.run('UPDATE bookings SET invoice = ? WHERE session = ?', b.invoice ? JSON.stringify(b.invoice).slice(0, 8000) : '', clip(b.session, 120));
        return { ok: true };
      // a client linked to its card in Abby
      // ------------------------------------------------ invoices without an appointment (9 December 2026)
      // the list: those written here, and those of the appointments (made from their page)
      case 'invoices/list':
        return {
          solo: this.all('SELECT i.id, i.client_id, i.data, i.abby, i.created, i.updated FROM invoices i ORDER BY i.id DESC LIMIT 200'),
          booked: this.all("SELECT b.session, b.date, b.total, b.invoice, c.first, c.last, c.company FROM bookings b LEFT JOIN clients c ON c.id = b.client_id WHERE b.invoice LIKE '%\"id\"%' ORDER BY b.date DESC LIMIT 200"),
        };
      case 'invoice/get':
        return { invoice: this.one('SELECT i.*, c.abby_id AS client_abby FROM invoices i LEFT JOIN clients c ON c.id = i.client_id WHERE i.id = ?', Number(b.id) || 0) };
      // written or changed (never once numbered); the client of the file, or added to it (an e-mail
      // or a phone given)
      case 'invoice/save': {
        const d = b.data || {};
        const id = Number(b.id) || 0;
        const row = id ? this.one('SELECT * FROM invoices WHERE id = ?', id) : null;
        if (id && !row) return { ok: false, error: 'Facture introuvable.' };
        if (row && JSON.parse(row.abby || '{}').number) return { ok: false, error: 'Cette facture est validée : elle ne change plus (un avoir, dans Abby, l’annule).' };
        let clientId = Number(d.clientId) && this.one('SELECT id FROM clients WHERE id = ?', Number(d.clientId)) ? Number(d.clientId) : 0;
        if (!clientId && (d.email || d.phone)) clientId = this.upsertClient({ firstName: d.first, lastName: d.last, email: d.email, phone: d.phone, vehicle: d.vehicle, plate: d.plate, company: d.company }, now, 'facture');
        const data = JSON.stringify({ ...d, clientId }).slice(0, 60000);
        if (row) this.run('UPDATE invoices SET client_id = ?, data = ?, updated = ? WHERE id = ?', clientId, data, now, id);
        else this.run('INSERT INTO invoices (client_id, data, created, updated) VALUES (?, ?, ?, ?)', clientId, data, now, now);
        return { ok: true, id: row ? id : this.one('SELECT last_insert_rowid() AS id').id, clientId };
      }
      case 'invoice/abby':
        this.run('UPDATE invoices SET abby = ?, updated = ? WHERE id = ?', b.abby ? JSON.stringify(b.abby).slice(0, 4000) : '', now, Number(b.id) || 0);
        return { ok: true };
      case 'invoice/delete': {
        const row = this.one('SELECT abby FROM invoices WHERE id = ?', Number(b.id) || 0);
        if (!row) return { ok: false, error: 'Facture introuvable.' };
        if (JSON.parse(row.abby || '{}').number) return { ok: false, error: 'Une facture validée ne se supprime pas : elle s’annule par un avoir, dans Abby.' };
        this.run('DELETE FROM invoices WHERE id = ?', Number(b.id) || 0);
        return { ok: true };
      }
      case 'client/abby':
        this.run('UPDATE clients SET abby_id = ? WHERE id = ?', clip(b.abby, 80), Number(b.id) || 0);
        return { ok: true };
      // services added at the workshop (or taken off again), and since 11 December 2026 any line
      // changed (b.edit: { index, label, detail, price }) or taken off, the booking's own too (a
      // client who took all the windows, finally the front ones only): the total follows, what is paid
      // stays; the discount follows the services booked (a percentage: in proportion; a fixed amount,
      // a referral's: kept, never above them), or as typed (b.discount, euros); the time of the
      // appointment as chosen (b.minutes); each change of a booked line kept (edits: [{ at, kind,
      // before, after }])
      case 'booking/lines': {
        const row = this.one('SELECT * FROM bookings WHERE session = ?', clip(b.session, 120));
        if (!row) return { ok: false, error: 'Rendez-vous introuvable.' };
        const parse = (x, d) => {
          try {
            return JSON.parse(x || d);
          } catch {
            return JSON.parse(d);
          }
        };
        const items = parse(row.items, '[]');
        const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
        const booked = (list) => r2(list.filter((i) => !i.added).reduce((a, i) => a + (Number(i.price) || 0), 0));
        const bookedBefore = booked(items);
        const edits = parse(row.edits, '[]');
        const line = (i) => ({ label: String(i.label || ''), detail: String(i.detail || ''), price: r2(i.price) });
        if (b.add) {
          const label = clip(b.add.label, 80);
          const price = Math.round((Number(b.add.price) || 0) * 100) / 100;
          if (!label) return { ok: false, error: 'Écrivez la prestation ajoutée.' };
          if (!(price >= 0) || price > 20000) return { ok: false, error: 'Prix à vérifier.' };
          if (items.filter((i) => i.added).length >= 12) return { ok: false, error: 'Trop de prestations ajoutées.' };
          items.push({ ...(['tint', 'lights', 'other'].includes(b.add.kind) ? { kind: b.add.kind } : {}), label, detail: clip(b.add.detail, 120), price, added: now, minutes: Math.max(0, Math.min(4800, Math.round(Number(b.add.minutes) || 0))), lengthened: !!b.add.lengthened });
        }
        let edited = null;
        if (b.edit) {
          const n = Number(b.edit.index);
          const it = Number.isInteger(n) ? items[n] : null;
          if (!it) return { ok: false, error: 'Prestation introuvable : rechargez la page.' };
          const label = clip(b.edit.label, 80);
          const price = r2(String(b.edit.price ?? '').replace(/\s/g, '').replace(',', '.'));
          if (!label) return { ok: false, error: 'Écrivez le libellé de la prestation.' };
          if (!/\d/.test(String(b.edit.price ?? '')) || !(price >= 0) || price > 20000) return { ok: false, error: 'Prix à vérifier.' };
          const before = line(it);
          const after = { label, detail: clip(b.edit.detail, 120), price };
          if (before.label !== after.label || before.detail !== after.detail || before.price !== after.price) {
            // (replaced from the catalogue: its kind with it, a tint package for a tint package…)
            items[n] = { ...it, ...after, ...(['tint', 'lights', 'other'].includes(b.edit.kind) ? { kind: b.edit.kind } : {}), edited: now };
            edited = { before, after, added: !!it.added };
            if (!it.added) edits.push({ at: now, kind: 'modifie', before, after });
          }
        }
        let removed = null;
        if (b.remove != null) {
          const i = Number(b.remove);
          if (!Number.isInteger(i) || !items[i]) return { ok: false, error: 'Prestation introuvable : rechargez la page.' };
          if (items.length < 2) return { ok: false, error: 'C’est la seule prestation du rendez-vous : modifiez-la, ou annulez le rendez-vous.' };
          removed = items.splice(i, 1)[0];
          if (!removed.added) edits.push({ at: now, kind: 'retire', before: line(removed) });
        }
        // the discount: on the services booked (those added at the workshop carry their own)
        const bookedNow = booked(items);
        const was = r2(row.discount);
        let discount = was;
        const typed = String(b.discount ?? '').trim();
        if (typed !== '') {
          const v = r2(typed.replace(/\s/g, '').replace(',', '.'));
          if (!/\d/.test(typed) || !(v >= 0)) return { ok: false, error: 'Remise à vérifier (en euros, 0 pour aucune).' };
          discount = Math.min(v, bookedNow);
        } else if (was > 0 && bookedNow !== bookedBefore) {
          const promo = row.code_kind === 'promo' && row.code ? this.one('SELECT percent, amount FROM promos WHERE code = ?', row.code) : null;
          const fixed = row.code_kind === 'parrainage' || (promo && !(promo.percent > 0) && promo.amount > 0);
          discount = Math.min(bookedNow, fixed ? was : bookedBefore > 0 ? r2((was * bookedNow) / bookedBefore) : 0);
        }
        if (discount !== was && edits.length) edits.push({ at: now, kind: 'remise', before: { price: was }, after: { price: discount } });
        const total = r2(items.reduce((a, i) => a + (Number(i.price) || 0), 0) - discount);
        // the time of the appointment: as chosen, or what was added to it in the calendar, or taken back
        const old = Number(row.minutes) || 0;
        const chosen = Math.round(Number(b.minutes) || 0);
        const minutes = chosen >= 15 && chosen <= 4800 ? chosen : Math.max(0, old + (b.add?.lengthened ? Number(items.at(-1).minutes) || 0 : 0) - (removed?.lengthened ? Number(removed.minutes) || 0 : 0));
        this.run('UPDATE bookings SET items = ?, total = ?, minutes = ?, discount = ?, edits = ? WHERE session = ?', JSON.stringify(items).slice(0, 8000), Math.max(0, total), minutes, discount, JSON.stringify(edits.slice(-20)), row.session);
        return {
          ok: true,
          removed,
          edited,
          discount: { before: was, after: discount },
          shift: minutes - old,
          // the services booked changed: the calendar's title follows
          retitle: !!((edited && !edited.added && edited.before.label !== edited.after.label) || (removed && !removed.added)),
          booking: this.one('SELECT b.*, c.first, c.last, c.phone, c.email, c.company FROM bookings b LEFT JOIN clients c ON c.id = b.client_id WHERE b.session = ?', row.session),
        };
      }
      // a deposit paid for the services added (Stripe, booking/worker.js): added once to what is paid
      // ------------------------------------------------ the agenda kept here (booking/calendar-cache.js)
      // the window listed from Google: only what changed is written; what the space wrote after the
      // listing (wrote, gone) is newer and stays as it is
      case 'cal/sync':
        return this.calApply(b, now);
      // the events between two instants, when the copy covers them and is fresh ({ miss } otherwise)
      case 'cal/list': {
        const meta = this.setting('cal:sync');
        const from = Number(b.from) || 0;
        const to = Number(b.to) || 0;
        if (!meta) return { miss: 'aucune copie' };
        if (now - meta.at > (Number(b.fresh) || 5 * 60000)) return { miss: 'copie ancienne' };
        if (from < meta.from || to > meta.to) return { miss: 'hors de la copie' };
        return { items: this.all('SELECT data FROM cal_events WHERE gone = 0 AND t0 < ? AND (t1 > ? OR (t1 = t0 AND t0 >= ?)) ORDER BY t0, pos, id', to, from, from).map((r) => JSON.parse(r.data)) };
      }
      // an event written by the space (insert, change): in the copy at once
      case 'cal/put': {
        if (!this.setting('cal:sync')) return { ok: false, why: 'aucune copie' };
        const e = b.event || {};
        const id = clip(e.id, 300);
        if (!id) return { ok: false };
        this.run(
          'INSERT INTO cal_events (id, t0, t1, etag, pos, data, wrote, gone) VALUES (?, ?, ?, ?, 1000000, ?, ?, 0) ON CONFLICT (id) DO UPDATE SET t0 = excluded.t0, t1 = excluded.t1, etag = excluded.etag, data = excluded.data, wrote = excluded.wrote, gone = 0',
          id,
          Number(b.t0) || 0,
          Number(b.t1) || 0,
          String(b.etag || ''),
          JSON.stringify(e),
          now
        );
        this.set('cal:rev', now);
        return { ok: true };
      }
      // an event deleted by the space: gone from the copy at once
      case 'cal/gone': {
        if (!this.setting('cal:sync')) return { ok: false, why: 'aucune copie' };
        const id = clip(b.id, 300);
        if (!id) return { ok: false };
        this.run("INSERT INTO cal_events (id, t0, t1, gone) VALUES (?, 0, 0, ?) ON CONFLICT (id) DO UPDATE SET gone = excluded.gone, wrote = 0", id, now);
        this.set('cal:rev', now);
        return { ok: true };
      }
      case 'booking/payment':
        return this.addPayment(b.session, Number(b.amount) || 0, String(b.ref ?? ''), b.how, now);
      // a payment by hand taken back (entered by mistake, counted twice): what is paid follows
      case 'booking/payment/remove': {
        const row = this.one('SELECT * FROM bookings WHERE session = ?', clip(b.session, 120));
        if (!row) return { ok: false, error: 'Rendez-vous introuvable.' };
        let pays = [];
        try {
          pays = JSON.parse(row.payments || '[]');
        } catch {}
        const i = pays.findIndex((p) => p.ref === String(b.ref ?? '') && MANUAL_PAY.includes(p.how));
        if (i < 0) return { ok: false, error: 'Encaissement introuvable : seuls ceux notés à l’atelier peuvent être retirés.' };
        const [p] = pays.splice(i, 1);
        this.run('UPDATE bookings SET paid = ?, payments = ? WHERE session = ?', Math.max(0, round2(row.paid - p.amount)), JSON.stringify(pays), row.session);
        return { ok: true, removed: p, booking: this.bookingRow(row.session) };
      }
      // ------------------------------------------------ the day of an appointment (« Ma journée »)
      case 'booking/stage': {
        if (!['', 'arrive', 'encours', 'pret', 'rendu'].includes(b.stage)) return { ok: false, error: 'Étape inconnue.' };
        this.run('UPDATE bookings SET stage = ?, stage_at = ? WHERE session = ?', b.stage, now, clip(b.session, 120));
        if (b.stage === 'rendu') this.creditFor(b.session, now);
        return { ok: true, booking: this.bookingRow(b.session) };
      }
      case 'booking/move':
        this.run('UPDATE bookings SET date = ?, time = ? WHERE session = ?', clip(b.date, 10), clip(b.time, 5), clip(b.session, 120));
        this.run("UPDATE links SET date = ?, time = ? WHERE session = ? AND session <> ''", clip(b.date, 10), clip(b.time, 5), clip(b.session, 120));
        return { ok: true, booking: this.bookingRow(b.session) };
      case 'booking/cancel':
        this.run('UPDATE bookings SET cancelled = ?, cancel_note = ? WHERE session = ?', now, clip(b.note, 300), clip(b.session, 120));
        // a partner's credit for it, not spent: taken back
        this.run("DELETE FROM pro_credits WHERE kind = 'gain' AND session = ? AND session <> '' AND rest >= amount", clip(b.session, 120));
        this.run("UPDATE pro_credits SET rest = 0 WHERE kind = 'gain' AND session = ? AND session <> ''", clip(b.session, 120));
        this.run("UPDATE links SET status = 'annule' WHERE session = ? AND session <> ''", clip(b.session, 120));
        return { ok: true, booking: this.bookingRow(b.session) };
      // the check-in (b.data) or the certificate (b.cert), kept as given (JSON)
      case 'booking/checkin':
        this.run('UPDATE bookings SET checkin = ? WHERE session = ?', JSON.stringify(b.data || {}).slice(0, 300000), clip(b.session, 120));
        return { ok: true, booking: this.bookingRow(b.session) };
      case 'booking/cert':
        if (paperId(b.session)) {
          this.run(`UPDATE papers SET ${certColumn(b.kind)} = ? WHERE id = ?`, JSON.stringify(b.cert || {}).slice(0, 600000), paperId(b.session));
          return { ok: true, booking: this.paperRow(paperId(b.session)) };
        }
        this.run(`UPDATE bookings SET ${certColumn(b.kind)} = ? WHERE session = ?`, JSON.stringify(b.cert || {}).slice(0, 600000), clip(b.session, 120));
        return { ok: true, booking: this.bookingRow(b.session) };
      // a line added to the notes of a client's card (a deposit carried over…)
      case 'client/note': {
        const c = this.one('SELECT id, notes FROM clients WHERE id = ?', Number(b.id) || 0);
        if (!c) return { ok: false };
        const day = new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: R.timeZone }).format(new Date(now));
        this.run('UPDATE clients SET notes = ? WHERE id = ?', `${c.notes ? `${c.notes}\n` : ''}${day} : ${clip(b.text, 300)}`.slice(-4000), c.id);
        return { ok: true };
      }
      case 'booking/depot':
        this.run('UPDATE bookings SET depot_at = ?, depot_event = ? WHERE session = ?', Number(b.at) || 0, clip(b.event, 200), clip(b.session, 120));
        return { ok: true };
      case 'booking/review':
        this.run('UPDATE bookings SET review_at = ? WHERE session = ?', now, clip(b.session, 120));
        return { ok: true };
      // ------------------------------------------------ e-mails planned by the workshop (planned_mails)
      // one planned at a time for an appointment and a kind: planning again replaces it
      case 'mail/plan': {
        const session = clip(b.session, 120);
        const kind = clip(b.kind, 20);
        const at = Number(b.sendAt) || 0;
        if (!this.one('SELECT session FROM bookings WHERE session = ?', session)) return { ok: false, error: 'Rendez-vous introuvable.' };
        if (!(at > now)) return { ok: false, error: 'Choisissez un moment à venir.' };
        this.run("UPDATE planned_mails SET status = 'annule', done = ? WHERE session = ? AND kind = ? AND status = 'programme'", now, session, kind);
        this.run('INSERT INTO planned_mails (session, kind, opts, send_at, created) VALUES (?, ?, ?, ?, ?)', session, kind, JSON.stringify(b.opts || {}).slice(0, 4000), at, now);
        return { ok: true, plan: this.one('SELECT * FROM planned_mails WHERE id = last_insert_rowid()') };
      }
      // an appointment's planned e-mails: the one waiting, and the last one sent (or failed)
      case 'mail/plans': {
        const session = clip(b.session, 120);
        return {
          waiting: this.one("SELECT * FROM planned_mails WHERE session = ? AND status = 'programme' ORDER BY send_at LIMIT 1", session),
          last: this.one("SELECT * FROM planned_mails WHERE session = ? AND status IN ('envoye', 'echec') ORDER BY done DESC LIMIT 1", session),
        };
      }
      case 'mail/plan-cancel': {
        this.run("UPDATE planned_mails SET status = 'annule', done = ? WHERE id = ? AND session = ? AND status = 'programme'", now, Number(b.id) || 0, clip(b.session, 120));
        return { ok: true };
      }
      // all that will leave by itself (1 December 2026, « E-mails programmés » on the home page): a
      // deposit asked at a time chosen (planned_mails), a deposit link on its day (links
      // « planifie »), a gift card sent to its recipient on its day
      case 'mails/planned':
        return {
          asks: this.all("SELECT p.id, p.session, p.kind, p.send_at, b.date, b.time, c.first, c.last FROM planned_mails p LEFT JOIN bookings b ON b.session = p.session LEFT JOIN clients c ON c.id = b.client_id WHERE p.status = 'programme' ORDER BY p.send_at LIMIT 30"),
          links: this.all("SELECT l.id, l.send_on, l.date, l.time, l.due, c.first, c.last FROM links l LEFT JOIN clients c ON c.id = l.client_id WHERE l.status = 'planifie' ORDER BY l.send_on LIMIT 30"),
          gifts: this.all("SELECT code, amount, to_name, send_on, send_time FROM gifts WHERE delivery = 'destinataire' AND sent = 0 AND to_email <> '' ORDER BY send_on, send_time LIMIT 30"),
        };
      // the planned e-mails whose time has come (every minute: an indexed read, no row when none)
      case 'mails/due':
        return { mails: this.all("SELECT * FROM planned_mails WHERE status = 'programme' AND send_at <= ? ORDER BY send_at LIMIT 10", now) };
      // taken before sending (no e-mail twice if two minutes overlap): true when this one took it
      // (one request at a time in the database: read then write cannot interleave)
      case 'mail/take': {
        const row = this.one('SELECT status FROM planned_mails WHERE id = ?', Number(b.id) || 0);
        if (row?.status !== 'programme') return { ok: true, taken: false };
        this.run("UPDATE planned_mails SET status = 'envoi', done = ? WHERE id = ?", now, Number(b.id) || 0);
        return { ok: true, taken: true };
      }
      case 'mail/done':
        this.run('UPDATE planned_mails SET status = ?, error = ?, done = ? WHERE id = ?', ['envoye', 'annule', 'echec'].includes(b.status) ? b.status : 'echec', clip(b.error, 300), now, Number(b.id) || 0);
        return { ok: true };
      case 'booking/notified': {
        // (the quote sent with it, 11 December 2026: its version, the next one numbered after it)
        let was = {};
        try {
          was = JSON.parse(this.one('SELECT notified FROM bookings WHERE session = ?', clip(b.session, 120))?.notified || '{}') || {};
        } catch {}
        const devis = Number(b.devis) > 0 ? Math.round(Number(b.devis)) : Number(was.devis) || 0;
        this.run('UPDATE bookings SET notified = ? WHERE session = ?', JSON.stringify({ at: now, key: String(b.key || '').slice(0, 4000), ...(devis ? { devis } : {}) }), clip(b.session, 120));
        return { ok: true };
      }
      // the number of the quote an appointment answers (« Devis » of the space), '' when none
      // the deposit by transfer: received, or the workshop told it is late (14 December 2026)
      case 'booking/transfer':
        this.run("UPDATE bookings SET transfer = ? WHERE session = ? AND transfer <> ''", b.transfer ? JSON.stringify(b.transfer).slice(0, 1000) : '', clip(b.session, 120));
        return { ok: true, booking: this.bookingRow(clip(b.session, 120)) };
      // the deposits awaited by transfer, the soonest due first (the home page, the hourly alert)
      case 'transfers/pending': {
        const rows = this.all("SELECT b.session, b.date, b.time, b.total, b.paid, b.transfer, b.client_id, c.first, c.last, c.email, c.phone FROM bookings b LEFT JOIN clients c ON c.id = b.client_id WHERE b.transfer <> '' AND b.cancelled = 0 ORDER BY b.date, b.time LIMIT 100");
        const out = [];
        for (const r of rows) {
          let t = null;
          try {
            t = JSON.parse(r.transfer);
          } catch {}
          if (t && !t.received) out.push({ ...r, transfer: t });
        }
        return { transfers: out.sort((a, z) => (a.transfer.until || 0) - (z.transfer.until || 0)) };
      }
      case 'booking/quote-abby':
        this.run('UPDATE bookings SET quote_abby = ? WHERE session = ?', b.abby ? JSON.stringify(b.abby).slice(0, 2000) : '', clip(b.session, 120));
        return { ok: true };
      case 'booking/quote': {
        const r = this.one("SELECT id, devis FROM requests WHERE booking = ? AND devis <> '' ORDER BY id DESC LIMIT 1", clip(b.session, 120));
        let d = {};
        try {
          d = JSON.parse(r?.devis || '{}') || {};
        } catch {}
        return { id: r?.id || 0, number: String(d.abby?.number || d.number || '') };
      }
      case 'booking/review-skip': {
        this.run('UPDATE bookings SET review_skip = ? WHERE session = ?', b.undo ? 0 : now, clip(b.session, 120));
        // (set aside: the client's earlier appointments too, never asked about one by one)
        const one = b.undo ? null : this.one('SELECT client_id, date FROM bookings WHERE session = ?', clip(b.session, 120));
        if (one?.client_id) this.run('UPDATE bookings SET review_skip = ? WHERE client_id = ? AND review_at = 0 AND review_skip = 0 AND date <= ?', now, one.client_id, one.date);
        return { ok: true };
      }
      // the Google reviews to ask for, by hand: appointments honoured a week ago or more (up to two
      // months back), with an e-mail, not asked yet, not set aside (27 November 2026)
      // One line a client (its latest appointment), never a client already asked: Google takes one
      // review a person (27 November 2026)
      case 'reviews/due': {
        const seen = new Set();
        const due = this.all(
          "SELECT b.session, b.date, b.time, b.vehicle, b.stage, b.client_id, c.first, c.last, c.email FROM bookings b JOIN clients c ON c.id = b.client_id WHERE b.cancelled = 0 AND b.review_at = 0 AND b.review_skip = 0 AND b.live = 1 AND c.email <> '' AND b.date <= ? AND b.date >= ? AND NOT EXISTS (SELECT 1 FROM bookings x WHERE x.client_id = b.client_id AND x.review_at > 0) ORDER BY b.date DESC, b.time DESC LIMIT 80",
          clip(b.upto, 10),
          clip(b.from, 10)
        ).filter((x) => !seen.has(x.client_id) && seen.add(x.client_id));
        return { due: due.slice(0, 30) };
      }
      // « Suivi J+7 » (27 November 2026): the appointments honoured a week ago or more (a month back
      // at most), with an e-mail, not followed up yet, not set aside; « asked »: the client already
      // asked for a Google review (never twice)
      case 'followups/due':
        return {
          due: this.all(
            "SELECT b.session, b.date, b.time, b.vehicle, b.items, b.stage, b.client_id, c.first, c.last, c.email, EXISTS (SELECT 1 FROM bookings x WHERE x.client_id = b.client_id AND x.review_at > 0) AS asked FROM bookings b JOIN clients c ON c.id = b.client_id WHERE b.cancelled = 0 AND b.followup_at = 0 AND b.review_skip = 0 AND b.live = 1 AND c.email <> '' AND b.date <= ? AND b.date >= ? ORDER BY b.date DESC, b.time DESC LIMIT 60",
            clip(b.upto, 10),
            clip(b.from, 10)
          ),
        };
      // the last ones sent, with their voucher (used or not)
      case 'followups/sent':
        return {
          sent: this.all(
            "SELECT b.session, b.date, b.vehicle, b.followup_at, b.voucher, b.review_at, c.first, c.last, COALESCE(NULLIF(k.used, 0), CASE WHEN g.balance < g.amount - 0.001 THEN 1 ELSE 0 END) AS voucher_used, k.used_by AS voucher_by, k.expires AS voucher_expires FROM bookings b JOIN clients c ON c.id = b.client_id LEFT JOIN codes k ON k.code = b.voucher AND b.voucher <> '' LEFT JOIN gifts g ON g.code = b.voucher AND b.voucher <> '' WHERE b.followup_at > 0 ORDER BY b.followup_at DESC LIMIT ?",
            Math.max(1, Math.min(100, Number(b.limit) || 30))
          ),
        };
      case 'client/reviewed':
        return { asked: !!this.one('SELECT 1 AS x FROM bookings WHERE client_id = ? AND review_at > 0 LIMIT 1', Number(b.clientId) || 0) };
      case 'booking/followup':
        this.run('UPDATE bookings SET followup_at = ?, voucher = ?, review_at = CASE WHEN ? THEN ? ELSE review_at END WHERE session = ?', now, clip(b.code, 40), b.review ? 1 : 0, now, clip(b.session, 120));
        return { ok: true };
      // photos: b.data in base64 (JPEG or PNG, 1.8 MB at most once compressed by the page)
      case 'rdv/file/add': {
        const type = /^image\/(jpeg|png|webp)$/.test(String(b.type)) ? String(b.type) : '';
        let bytes = null;
        try {
          bytes = Uint8Array.from(atob(String(b.data || '')), (ch) => ch.charCodeAt(0));
        } catch {}
        if (!type || !bytes?.length) return { ok: false, error: 'Photo illisible.' };
        if (bytes.length > 1.8 * 1024 * 1024) return { ok: false, error: 'Photo trop lourde (1,8 Mo au plus).' };
        if (this.one('SELECT COUNT(*) AS n FROM rdv_files WHERE session = ?', clip(b.session, 120)).n >= 40) return { ok: false, error: '40 photos au plus par rendez-vous.' };
        this.run('INSERT INTO rdv_files (session, kind, name, type, size, data, at) VALUES (?, ?, ?, ?, ?, ?, ?)', clip(b.session, 120), b.kind === 'apres' ? 'apres' : 'avant', clip(b.name, 120), type, bytes.length, blob(bytes), now);
        return { ok: true, id: this.one('SELECT last_insert_rowid() AS id').id };
      }
      case 'rdv/files':
        return { files: this.all('SELECT id, kind, name, type, size, at, google_at FROM rdv_files WHERE session = ? ORDER BY at, id', clip(b.session, 120)) };
      case 'rdv/file/google':
        this.run('UPDATE rdv_files SET google_at = ? WHERE id = ? AND session = ?', Number(b.at) || now, Number(b.id) || 0, clip(b.session, 120));
        return { ok: true };
      case 'rdv/file/delete':
        this.run('DELETE FROM rdv_files WHERE id = ? AND session = ?', Number(b.id) || 0, clip(b.session, 120));
        return { ok: true };
      // the money of a day (Paris): what was taken at the workshop, by means of payment
      case 'day/cash': {
        const from = Number(b.from) || 0;
        const to = Number(b.to) || 0;
        const out = {};
        const lines = [];
        for (const row of this.all("SELECT b.session, b.payments, c.first, c.last FROM bookings b LEFT JOIN clients c ON c.id = b.client_id WHERE b.payments <> '[]' AND b.payments <> ''")) {
          let pays = [];
          try {
            pays = JSON.parse(row.payments || '[]');
          } catch {}
          for (const p of pays)
            if (p.at >= from && p.at < to && p.how !== 'credit') {
              const how = p.how || (String(p.ref).startsWith('cs_') ? 'stripe' : 'autre');
              out[how] = Math.round(((out[how] || 0) + Number(p.amount || 0)) * 100) / 100;
              lines.push({ session: row.session, who: [row.first, row.last].filter(Boolean).join(' '), how, amount: Number(p.amount || 0), at: p.at });
            }
        }
        return { byHow: out, lines: lines.sort((x, y) => x.at - y.at) };
      }
      // the month: what is booked, what is paid, the quotes, the goal
      case 'month/summary': {
        const m = clip(b.month, 7);
        // with the way each was taken (its link from « Nouveau RDV »; none: booked on the site)
        const rows = this.all("SELECT bk.total, bk.paid, bk.cancelled, COALESCE(l.canal, '') AS canal FROM bookings bk LEFT JOIN links l ON l.session = bk.session WHERE substr(bk.date, 1, 7) = ? AND bk.live = 1", m);
        const kept = rows.filter((r) => !r.cancelled);
        const by = {};
        for (const r of kept) by[r.canal] = (by[r.canal] || 0) + 1;
        const sources = Object.entries(by).map(([canal, n]) => ({ canal, n })).sort((a, z) => z.n - a.n);
        const ca = Math.round(kept.reduce((a, r) => a + (Number(r.total) || 0), 0) * 100) / 100;
        const paid = Math.round(kept.reduce((a, r) => a + (Number(r.paid) || 0), 0) * 100) / 100;
        const start = zonedToUtc(`${m}-01`, '00:00', R.timeZone);
        const end = zonedToUtc(addDays(`${m}-01`, 32).slice(0, 7) + '-01', '00:00', R.timeZone);
        const asked = this.one(`SELECT COUNT(*) AS n FROM requests WHERE at >= ? AND at < ? AND ${ASKED}`, start, end).n;
        const won = this.one(`SELECT COUNT(*) AS n FROM requests WHERE at >= ? AND at < ? AND status = 'valide' AND ${ASKED}`, start, end).n;
        return { month: m, n: kept.length, cancelled: rows.length - kept.length, ca, paid, left: Math.max(0, Math.round((ca - paid) * 100) / 100), basket: kept.length ? Math.round((ca / kept.length) * 100) / 100 : 0, asked, won, sources, goal: Number(this.setting('monthGoal', 0)) || 0 };
      }
      case 'month/goal':
        this.set('monthGoal', Math.max(0, Math.min(1000000, Math.round(Number(String(b.goal ?? '').replace(/\s/g, '').replace(',', '.')) || 0))));
        return { ok: true };
      // the search of the space: a name, a plate, a phone, an e-mail, a code
      case 'search': {
        const raw = clip(b.q, 60).trim();
        if (raw.length < 2) return { clients: [], bookings: [], quotes: [], pros: [] };
        const q = `%${raw.toLowerCase()}%`;
        const flat = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
        const f = flat.length >= 3 ? `%${flat}%` : '§';
        const digits = raw.replace(/\D/g, '');
        const d = digits.length >= 4 ? `%${digits.replace(/^0/, '')}%` : '§';
        const plate = (col) => `replace(replace(upper(${col}), '-', ''), ' ', '')`;
        const phone = (col) => `replace(replace(replace(${col}, ' ', ''), '.', ''), '-', '')`;
        return {
          clients: this.all(`SELECT id, first, last, email, phone, vehicles, plate, company, ctype FROM clients WHERE lower(first || ' ' || last || ' ' || last || ' ' || first || ' ' || email || ' ' || vehicles || ' ' || company) LIKE ? OR ${plate('plate')} LIKE ? OR ${phone('phone')} LIKE ? ORDER BY last_seen DESC LIMIT 8`, q, f, d),
          bookings: this.all(`SELECT b.session, b.date, b.time, b.vehicle, b.total, b.cancelled, c.first, c.last FROM bookings b LEFT JOIN clients c ON c.id = b.client_id WHERE lower(c.first || ' ' || c.last || ' ' || c.last || ' ' || c.first || ' ' || b.vehicle || ' ' || c.email) LIKE ? OR ${plate('c.plate')} LIKE ? OR ${phone('c.phone')} LIKE ? ORDER BY b.date DESC LIMIT 8`, q, f, d),
          quotes: this.all(`SELECT r.id, r.at, r.status, r.vehicle, r.services, c.first, c.last FROM requests r LEFT JOIN clients c ON c.id = r.client_id WHERE lower(c.first || ' ' || c.last || ' ' || c.last || ' ' || c.first || ' ' || r.vehicle || ' ' || r.services || ' ' || c.email) LIKE ? OR ${phone('c.phone')} LIKE ? OR CAST(r.id AS TEXT) = ? ORDER BY r.at DESC LIMIT 8`, q, d, raw.replace(/^n°\s*/i, '')),
          pros: this.all(`SELECT id, name, contact, code, siret, plans FROM pros WHERE lower(name || ' ' || contact || ' ' || email) LIKE ? OR upper(code) LIKE ? OR siret LIKE ? ORDER BY name LIMIT 6`, q, f, d),
        };
      }
      case 'bookings/list': {
        const where = b.from ? 'WHERE b.date BETWEEN ? AND ?' : '';
        const args = b.from ? [b.from, b.to] : [];
        return { bookings: this.all(`SELECT b.*, c.first, c.last, c.phone, c.email, c.company FROM bookings b LEFT JOIN clients c ON c.id = b.client_id ${where} ORDER BY b.date ${b.desc ? 'DESC' : 'ASC'}, b.time ${b.desc ? 'DESC' : 'ASC'} LIMIT ${b.all ? 20000 : Math.min(500, Number(b.limit) || 200)}`, ...args) };
      }
      case 'clients/list': {
        const q = `%${clip(b.q, 60).toLowerCase()}%`;
        // « Client confirmé » (kind confirme) from the first appointment or quote validated, else « Prospect »
        const kind = b.kind === 'confirme' || b.kind === 'prospect' ? b.kind : '';
        // the selection: individuals or professionals, Premium members, no news for n months, with an e-mail
        const extra = [];
        const args2 = [];
        if (b.type === 'pro' || b.type === 'particulier') {
          extra.push("ctype = ?");
          args2.push(b.type);
        }
        if (b.premium) {
          extra.push('premium IS NOT NULL AND premium_until >= ?');
          args2.push(now);
        }
        if (Number(b.quiet) > 0) {
          extra.push('last_seen < ?');
          args2.push(now - Number(b.quiet) * 30 * DAY);
        }
        if (b.mail) extra.push("email <> ''");
        const order = { nom: 'lower(last), lower(first)', ca: 'paid DESC, last_seen DESC', rdv: 'n_bookings DESC, last_seen DESC', ancien: 'created ASC' }[b.sort] || 'last_seen DESC';
        const rows = this.all(
          `SELECT * FROM (SELECT c.*, (SELECT COUNT(*) FROM bookings WHERE client_id = c.id) AS n_bookings, (SELECT COALESCE(SUM(paid), 0) FROM bookings WHERE client_id = c.id) AS paid, (SELECT COUNT(*) FROM requests WHERE client_id = c.id) AS n_requests, (SELECT code FROM codes WHERE client_id = c.id ORDER BY created DESC LIMIT 1) AS referral,
            (SELECT number FROM members m WHERE m.client_id = c.id OR (m.email <> '' AND m.email = c.email) ORDER BY m.expires DESC LIMIT 1) AS premium,
            (SELECT expires FROM members m WHERE m.client_id = c.id OR (m.email <> '' AND m.email = c.email) ORDER BY m.expires DESC LIMIT 1) AS premium_until,
            ${CONFIRMED} AS confirmed
           FROM clients c WHERE ? = '%%' OR lower(c.first || ' ' || c.last || ' ' || c.email || ' ' || c.phone || ' ' || c.vehicles || ' ' || c.plate) LIKE ?)
           WHERE (? = '' OR (? = 'confirme') = (confirmed IS NOT NULL))${extra.map((e) => ` AND ${e}`).join('')} ORDER BY ${order} LIMIT ${b.all ? 5000 : 300}`,
          q,
          q,
          kind,
          kind,
          ...args2
        );
        const confirmed = this.one(`SELECT COUNT(*) AS n FROM clients c WHERE ${CONFIRMED} IS NOT NULL`).n;
        const total = this.one('SELECT COUNT(*) AS n FROM clients').n;
        return { clients: rows, total, confirmed, prospects: total - confirmed, pros: this.one("SELECT COUNT(*) AS n FROM clients WHERE ctype = 'pro'").n };
      }
      case 'client/get':
        return { client: this.clientCard(Number(b.id)) };
      // a certificate without an appointment: its paper, for the client's car (changed on the form)
      case 'paper/add': {
        const c = this.one('SELECT id FROM clients WHERE id = ?', Number(b.client) || 0);
        if (!c) return { ok: false, error: 'Client introuvable.' };
        this.run('INSERT INTO papers (client_id, vehicle, plate, created) VALUES (?, ?, ?, ?)', c.id, clip(b.vehicle, 90), clip(b.plate, 15).toUpperCase(), now);
        return { ok: true, id: this.one('SELECT last_insert_rowid() AS id').id };
      }
      case 'paper/delete': {
        const p = this.one('SELECT id, client_id FROM papers WHERE id = ?', Number(b.id) || 0);
        if (!p) return { ok: false, error: 'Certificat introuvable.' };
        this.run('DELETE FROM papers WHERE id = ?', p.id);
        return { ok: true, client: p.client_id };
      }
      // a car added; taken off (sold, no longer theirs: kept greyed with the day), put back, or
      // erased for good (a car typed by mistake)
      case 'client/status': {
        const id = Number(b.id) || 0;
        if (!this.one('SELECT id FROM clients WHERE id = ?', id)) return { ok: false, error: 'Client introuvable.' };
        this.run('UPDATE clients SET client_since = ? WHERE id = ?', b.client ? now : 0, id);
        return { ok: true, confirmed: this.one(`SELECT ${CONFIRMED} AS t FROM clients c WHERE c.id = ?`, id).t };
      }
      case 'client/vehicle': {
        const c = this.one('SELECT id, vehicles, plate, vehicles_old FROM clients WHERE id = ?', Number(b.id) || 0);
        if (!c) return { ok: false, error: 'Client introuvable.' };
        const list = String(c.vehicles || '').split(' · ').map((x) => x.trim()).filter(Boolean);
        let old = [];
        try {
          old = JSON.parse(c.vehicles_old || '[]');
        } catch {}
        if (!Array.isArray(old)) old = [];
        const at = (n, arr) => (n != null && n !== '' && Number.isInteger(Number(n)) && Number(n) >= 0 && Number(n) < arr.length ? Number(n) : -1);
        const plateOf = (v) => String(v || '').split(' — ')[1]?.trim().toUpperCase() || '';
        let plate = String(c.plate || '');
        if (b.add) {
          const v = clip(b.add, 90);
          if (!v) return { ok: false, error: 'Indiquez le véhicule.' };
          if (!list.includes(v)) list.push(v);
          old = old.filter((o) => o.v !== v);
          if (!plate) plate = clip(b.plate, 15).toUpperCase();
        }
        const rm = at(b.remove, list);
        if (rm >= 0) {
          const [v] = list.splice(rm, 1);
          old = [{ v, at: now }, ...old.filter((o) => o.v !== v)].slice(0, 20);
          if (plate && plateOf(v) === plate) plate = plateOf(list[0]);
        }
        const back = at(b.restore, old);
        if (back >= 0) {
          const [o] = old.splice(back, 1);
          if (!list.includes(o.v)) list.push(o.v);
          if (!plate) plate = plateOf(o.v);
        }
        const gone = at(b.purge, old);
        if (gone >= 0) old.splice(gone, 1);
        this.run('UPDATE clients SET vehicles = ?, vehicles_old = ?, plate = ? WHERE id = ?', list.join(' · ').slice(0, 600), JSON.stringify(old), plate.slice(0, 15), c.id);
        return { ok: true };
      }
      case 'client/save': {
        const c = { ...(b.client || {}) };
        // the car of the card (b.client.firstVehicle): the first of the client's cars, the others kept
        if (c.firstVehicle !== undefined && c.vehicles === undefined) {
          const list = String((b.id && this.one('SELECT vehicles FROM clients WHERE id = ?', Number(b.id))?.vehicles) || '').split(' · ').map((x) => x.trim()).filter(Boolean);
          if (c.firstVehicle) list[0] = clip(c.firstVehicle, 90);
          c.vehicles = list.join(' · ');
        }
        if (!clip(c.firstName, 60) && !clip(c.lastName, 60)) return { ok: false, error: 'Indiquez au moins le prénom ou le nom.' };
        if (b.id) {
          if (['', 'particulier', 'pro'].includes(c.type ?? '')) this.run('UPDATE clients SET ctype = ? WHERE id = ?', c.type || '', Number(b.id));
          this.run('UPDATE clients SET first = ?, last = ?, email = ?, phone = ?, vehicles = ?, plate = ?, source = ?, notes = ? WHERE id = ?', clip(c.firstName, 60), clip(c.lastName, 60), clip(c.email, 120).toLowerCase(), clip(c.phone, 30), clip(c.vehicles, 300), clip(c.plate, 15).toUpperCase(), clip(c.source, 180), String(c.notes || '').trim().slice(0, 2000), Number(b.id));
          if (c.company !== undefined) this.run('UPDATE clients SET company = ? WHERE id = ?', clip(c.company, 120), Number(b.id));
          return { ok: true, id: Number(b.id) };
        }
        this.run('INSERT INTO clients (first, last, email, phone, vehicles, plate, source, notes, origin, created, last_seen) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', clip(c.firstName, 60), clip(c.lastName, 60), clip(c.email, 120).toLowerCase(), clip(c.phone, 30), clip(c.vehicles, 300), clip(c.plate, 15).toUpperCase(), clip(c.source, 180), String(c.notes || '').trim().slice(0, 2000), 'ajouté à l’atelier', now, now);
        const made = this.one('SELECT last_insert_rowid() AS id').id;
        if (c.company) this.run('UPDATE clients SET company = ? WHERE id = ?', clip(c.company, 120), made);
        return { ok: true, id: made };
      }
      case 'client/delete': {
        const id = Number(b.id);
        this.forget(this.all('SELECT id FROM requests WHERE client_id = ?', id).map((r) => r.id));
        this.run('UPDATE bookings SET client_id = 0 WHERE client_id = ?', id);
        this.run('UPDATE codes SET client_id = 0, email = ? WHERE client_id = ?', '', id);
        this.run('DELETE FROM papers WHERE client_id = ?', id);
        this.run('DELETE FROM clients WHERE id = ?', id);
        return { ok: true };
      }
      case 'clients/purge': {
        // 3 years after the last contact (CNIL guidance for client files)
        const limit = now - KEEP_CLIENTS_DAYS * DAY;
        const old = this.all('SELECT id FROM clients WHERE last_seen < ?', limit);
        for (const { id } of old) this.route('client/delete', { id }, now);
        return { ok: true, removed: old.length };
      }
      case 'summary': {
        this.age(now);
        const from = String(b.from);
        const to = String(b.to);
        return {
          bookings: this.one('SELECT COUNT(*) AS n, COALESCE(SUM(paid), 0) AS paid, COALESCE(SUM(total - paid), 0) AS due, COALESCE(SUM(discount), 0) AS discount FROM bookings WHERE live = 1 AND date(created / 1000, ?) >= ? AND date(created / 1000, ?) <= ?', 'unixepoch', from, 'unixepoch', to),
          clients: this.one('SELECT COUNT(*) AS n FROM clients WHERE created BETWEEN ? AND ?', dayStart(from), dayEnd(to)).n,
          requests: this.one(`SELECT COUNT(*) AS n FROM requests WHERE at BETWEEN ? AND ? AND ${ASKED}`, dayStart(from), dayEnd(to)).n,
          quotes: {
            open: this.one("SELECT COUNT(*) AS n FROM requests WHERE status = 'nouveau'").n,
            reply: this.one("SELECT COUNT(*) AS n FROM requests WHERE status = 'reponse'").n,
            sent: this.one("SELECT COUNT(*) AS n FROM requests WHERE status = 'envoye'").n,
            link: this.one("SELECT COUNT(*) AS n FROM requests WHERE status = 'lien'").n,
            lost: this.one("SELECT COUNT(*) AS n FROM requests WHERE status = 'sans_suite' AND status_at BETWEEN ? AND ?", dayStart(from), dayEnd(to)).n,
            unread: this.one('SELECT COUNT(*) AS n FROM requests WHERE unread > 0').n,
            won: this.one(`SELECT COUNT(*) AS n, COALESCE(SUM(amount), 0) AS amount FROM requests WHERE status = 'valide' AND status_at BETWEEN ? AND ? AND ${ASKED}`, dayStart(from), dayEnd(to)),
          },
          totalClients: this.one('SELECT COUNT(*) AS n FROM clients').n,
          promoUses: this.all("SELECT code, COUNT(*) AS n FROM bookings WHERE code_kind = 'promo' AND date(created / 1000, ?) BETWEEN ? AND ? GROUP BY code", 'unixepoch', from, to),
        };
      }
      // ------------------------------------------------ sign-in codes
      case 'login/new': {
        if (this.loginFails(now) >= LOGIN_FAILS) return { ok: false, error: LOCKED };
        // five codes a quarter of an hour (the wrong guesses are capped by the day's lock anyway)
        const recent = this.one('SELECT COUNT(*) AS n FROM logins WHERE created > ?', Math.max(now - 15 * 60000, LOGIN_RESET)).n;
        if (recent >= 5) return { ok: false, error: 'Trop de codes demandés : réessayez dans un quart d’heure.' };
        this.run('INSERT INTO logins (hash, created, expires) VALUES (?, ?, ?)', String(b.hash), now, now + 10 * 60000);
        return { ok: true };
      }
      // ------------------------------------------------ the devices signed in, the sign-in events
      case 'device/add': {
        const id = hex(16);
        const seen = this.one('SELECT COUNT(*) AS n FROM devices WHERE label = ?', clip(b.label, 80)).n;
        this.run('INSERT INTO devices (id, created, last_seen, label, ua, ip, place) VALUES (?, ?, ?, ?, ?, ?, ?)', id, now, now, clip(b.label, 80), clip(b.ua, 300), clip(b.ip, 64), clip(b.place, 120));
        return { id, known: seen > 0 };
      }
      case 'device/check': {
        const d = this.one('SELECT id, revoked, last_seen FROM devices WHERE id = ?', String(b.id || ''));
        if (!d || d.revoked) return { ok: false };
        if (now - d.last_seen > 5 * 60000) this.run('UPDATE devices SET last_seen = ?, ip = COALESCE(NULLIF(?, \'\'), ip), place = COALESCE(NULLIF(?, \'\'), place) WHERE id = ?', now, clip(b.ip, 64), clip(b.place, 120), d.id);
        // (the count of the « Devis » tab with it: one journey less for every page)
        return b.badge ? { ok: true, n: this.route('quotes/badge', {}, now).n } : { ok: true };
      }
      case 'device/list':
        return {
          devices: this.all('SELECT * FROM devices WHERE revoked = 0 AND last_seen > ? ORDER BY last_seen DESC', now - 31 * DAY),
          events: this.all('SELECT * FROM login_events ORDER BY at DESC, id DESC LIMIT 40'),
          fails: this.loginFails(now),
        };
      case 'device/revoke': {
        if (b.all) this.run('UPDATE devices SET revoked = 1 WHERE id <> ?', String(b.keep || ''));
        else this.run('UPDATE devices SET revoked = 1 WHERE id = ?', String(b.id || ''));
        return { ok: true };
      }
      case 'login/event': {
        this.run('INSERT INTO login_events (at, kind, label, ip, place, device) VALUES (?, ?, ?, ?, ?, ?)', now, clip(b.kind, 20), clip(b.label, 80), clip(b.ip, 64), clip(b.place, 120), clip(b.device, 40));
        this.run('DELETE FROM login_events WHERE at < ?', now - 180 * DAY);
        // the alerts by e-mail, a few: the first wrong code of a quarter of an hour from an address
        // (then the push only)
        const wrongBefore = b.kind === 'faux' ? this.one("SELECT COUNT(*) AS n FROM login_events WHERE kind = 'faux' AND ip = ? AND at > ? AND id < last_insert_rowid()", clip(b.ip, 64), now - 15 * 60000).n : 0;
        return { ok: true, mail: b.kind !== 'faux' || wrongBefore === 0 };
      }
      case 'login/check': {
        // every code still valid counts (asked from the computer, then from the phone: both work)
        const valid = this.all('SELECT * FROM logins WHERE used = 0 AND expires > ? ORDER BY created DESC LIMIT 5', now);
        const r = valid.find((x) => x.hash === String(b.hash) && x.attempts < 5) || valid[0];
        if (!r) return { ok: false, error: 'Code expiré : demandez-en un nouveau.' };
        const fails = this.loginFails(now);
        if (fails >= LOGIN_FAILS) return { ok: false, error: LOCKED };
        if (r.attempts >= 5) return { ok: false, error: 'Trop d’essais : demandez un nouveau code.' };
        if (r.hash !== String(b.hash)) {
          this.run('UPDATE logins SET attempts = attempts + 1 WHERE id = ?', r.id);
          // the tenth wrong code of the day: locked, and the workshop told (once)
          return fails + 1 >= LOGIN_FAILS ? { ok: false, error: LOCKED, alert: true } : { ok: false, error: 'Code incorrect.' };
        }
        // signed in: the other codes of the moment are spent too
        this.run('UPDATE logins SET used = 1 WHERE used = 0');
        this.run('DELETE FROM logins WHERE created < ?', now - 7 * DAY);
        return { ok: true };
      }
      // ------------------------------------------------ appointments taken by the workshop (links)
      case 'link/add': {
        const canal = Object.hasOwn(TAKEN, b.canal) ? b.canal : 'telephone';
        const clientId = this.upsertClient(b.customer || {}, now, `RDV pris ${TAKEN[canal]}`);
        this.run(
          'INSERT INTO links (session, client_id, event, date, time, minutes, items, total, due, mode, url, expires, status, vehicle, created, canal) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          clip(b.session, 120), clientId, clip(b.event, 200), clip(b.date, 10), clip(b.time, 5), Number(b.minutes) || 0, JSON.stringify(b.items || []).slice(0, 2000), Number(b.total) || 0, Number(b.due) || 0, clip(b.mode, 10), clip(b.url, 1000), Number(b.expires) || 0, clip(b.status, 12) || 'attente', clip(b.customer?.vehicle, 80), now, canal
        );
        const linkId = this.one('SELECT last_insert_rowid() AS id').id;
        if (b.plan) this.run('UPDATE links SET send_on = ?, plan = ? WHERE id = ?', clip(b.sendOn, 10), String(b.plan).slice(0, 20000), linkId);
        if (b.gift && Number(b.giftAmount) > 0) this.run('UPDATE links SET gift = ?, gift_amount = ? WHERE id = ?', referralCode(b.gift), Math.round(Number(b.giftAmount) * 100) / 100, linkId);
        // the quote it answers: « Lien de paiement envoyé » (or « Validé », paid on the spot)
        const link = this.one('SELECT * FROM links WHERE id = ?', linkId);
        const quotes = this.quotesFor(link, Number(b.request) || 0);
        for (const id of quotes) this.linkQuote(id, link, now);
        return { ok: true, id: linkId, clientId, quotes };
      }
      // the quote written by itself for an appointment taken without one (10 December 2026): in
      // « Devis », linked to its link (« Lien de paiement envoyé », then « Validé »). The link
      // answering a quote already: nothing new (the one written for an appointment corrected since:
      // its lines written again)
      case 'link/devis': {
        const link = this.one('SELECT * FROM links WHERE id = ?', Number(b.id) || 0);
        if (!link?.client_id || !b.devis?.lines?.length) return { ok: false };
        const had = this.one('SELECT id, devis FROM requests WHERE link = ? ORDER BY id DESC LIMIT 1', link.id);
        if (had) {
          let old = {};
          try {
            old = JSON.parse(had.devis || '{}') || {};
          } catch {}
          if (!old.auto) return { ok: true, requestId: had.id, created: false };
          this.run('UPDATE requests SET devis = ?, services = ? WHERE id = ?', JSON.stringify({ ...old, ...b.devis, number: old.number || b.devis.number || '' }).slice(0, 50000), clip(b.services, 300), had.id);
          return { ok: true, requestId: had.id, created: false, updated: true };
        }
        this.run("INSERT INTO requests (client_id, at, services, vehicle, wish, message, source) VALUES (?, ?, ?, ?, '', '', '')", link.client_id, now, clip(b.services, 300), clip(b.devis.vehicle, 80));
        const requestId = this.one('SELECT last_insert_rowid() AS id').id;
        const number = `D-${utcToZoned(now, R.timeZone).date.slice(0, 7).replace('-', '')}-${String(requestId).padStart(4, '0')}`;
        this.run("UPDATE requests SET unread = 0, status = 'nouveau', status_at = ?, devis = ? WHERE id = ?", now, JSON.stringify({ ...b.devis, number }).slice(0, 50000), requestId);
        this.addMessage(requestId, { at: now, dir: 'note', text: 'Devis rédigé automatiquement avec le rendez-vous (« Nouveau RDV ») : prestations, remise et carte cadeau du rendez-vous.' });
        this.linkQuote(requestId, link, now);
        // (a deposit sent later: its link waits, the quote with it)
        if (this.one('SELECT status FROM requests WHERE id = ?', requestId)?.status === 'nouveau') this.setStatus(requestId, 'lien', now);
        return { ok: true, requestId, created: true, number };
      }
      // its held slot written again in the agenda under a new event (« Remettre les blocs »)
      case 'link/event':
        this.run("UPDATE links SET event = ? WHERE id = ? AND status IN ('attente', 'planifie')", clip(b.event, 200), Number(b.id) || 0);
        return { ok: true };
      case 'link/by-session':
        return { event: this.one('SELECT event FROM links WHERE session = ? ORDER BY id DESC LIMIT 1', clip(b.session, 120))?.event || '' };
      // how it was taken, corrected by the workshop (a call, an e-mail, a visit to the counter)
      case 'link/canal': {
        if (!Object.hasOwn(TAKEN, b.canal)) return { ok: false, error: 'Canal inconnu.' };
        this.run('UPDATE links SET canal = ? WHERE id = ?', b.canal, Number(b.id) || 0);
        return { ok: true, link: this.one('SELECT * FROM links WHERE id = ?', Number(b.id) || 0) };
      }
      // ------------------------------------------------ the professionals (partners)
      case 'pros/list':
        return { pros: this.all("SELECT id, name, siret, address, activity, contact, phone, email, discount, plans, code, ref_code, created, updated, (logo IS NOT NULL) AS has_logo, (SELECT COALESCE(SUM(rest), 0) FROM pro_credits c WHERE c.pro_id = pros.id AND c.kind = 'gain' AND c.rest > 0 AND c.expires > ?) AS credit FROM pros ORDER BY name COLLATE NOCASE", now) };
      case 'pro/get':
        return { pro: this.one("SELECT id, name, siret, legal, address, activity, contact, phone, email, notes, discount, logo_type, created, updated, (logo IS NOT NULL) AS has_logo, code, ref_code, plans, invite, invite_exp, seen, (pass <> '') AS active, sign_pro, sign_pro_name, sign_pro_at, sign_me, sign_me_at FROM pros WHERE id = ?", Number(b.id) || 0) };
      // a partner's credit (its clients sent), spent on its own services, or given by hand
      // ------------------------------------------------ a client file imported (Excel or CSV)
      case 'clients/import/parse': {
        if (b.readError || !Array.isArray(b.rows)) return { ok: false, error: b.readError === 'xls' ? 'Ce fichier est au format Excel ancien (.xls) : ouvrez-le dans Excel, « Enregistrer sous » → Classeur Excel (.xlsx), puis réessayez.' : 'Fichier illisible : envoyez un fichier Excel (.xlsx) ou CSV.' };
        const rows = b.rows;
        const filled = rows.map((r, n) => ({ line: n + 1, cells: (r || []).slice(0, 40).map((x) => String(x ?? '').trim().slice(0, 500)) })).filter((r) => r.cells.some(Boolean));
        // the titles: the first line with something in it
        const [head, ...data] = filled;
        if (!head || !data.length) return { ok: false, error: 'Aucun client trouvé dans ce fichier : la première ligne doit porter les titres des colonnes, les clients en dessous.' };
        if (data.length > 5000) return { ok: false, error: `Trop de lignes (${data.length}) : 5 000 au plus par fichier, coupez-le en plusieurs.` };
        const width = Math.max(...filled.map((r) => r.cells.length));
        const header = Array.from({ length: width }, (_, i) => head.cells[i] || `Colonne ${i + 1}`);
        const token = Array.from(crypto.getRandomValues(new Uint8Array(12)), (x) => x.toString(16).padStart(2, '0')).join('');
        this.run('DELETE FROM import_rows');
        data.forEach((r, i) => this.run('INSERT INTO import_rows (i, line, cells) VALUES (?, ?, ?)', i, r.line, JSON.stringify(r.cells)));
        this.set('importDraft', { token, name: clip(b.name, 120), header, map: header.map(guessField), n: data.length, at: now });
        return { ok: true, token, n: data.length };
      }
      case 'clients/import/preview': {
        const p = this.importPlan(String(b.token || ''), b.map);
        if (!p) return { ok: false, error: 'Fichier expiré : envoyez-le de nouveau.' };
        const n = (k) => p.actions.filter((a) => a.kind === k).length;
        const examples = p.d.header.map((_, i) =>
          this.all('SELECT cells FROM import_rows ORDER BY i LIMIT 60')
            .map((r) => JSON.parse(r.cells)[i])
            .filter(Boolean)
            .slice(0, 2)
        );
        const known = new Set(p.actions.filter((a) => a.kind === 'update' || a.kind === 'same').map((a) => a.key));
        const completed = new Set(p.actions.filter((a) => a.kind === 'update').map((a) => a.key));
        // the prospects of the app in the file: clients from now on
        const promote = [...known].filter((k) => !p.recs.get(k).confirmed).length;
        return { ok: true, name: p.d.name, header: p.d.header, map: p.map, examples, n: p.d.n, counts: { add: n('new'), known: known.size, completed: completed.size, promote, dup: n('dup'), skip: n('skip') }, sample: p.actions.slice(0, 40).map(({ c, ...a }) => ({ ...a, c })) };
      }
      case 'clients/import/run': {
        const p = this.importPlan(String(b.token || ''), b.map);
        if (!p) return { ok: false, error: 'Fichier expiré : envoyez-le de nouveau.' };
        let add = 0;
        let completed = 0;
        for (const [key, r] of p.recs) {
          if (key[0] === 'n') {
            // (a file the workshop imports: its clients, never prospects)
            this.run("INSERT INTO clients (first, last, email, phone, vehicles, plate, source, notes, origin, created, last_seen, ctype, client_since, company) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'import fichier', ?, ?, ?, ?, ?)", r.first, r.last, r.email, r.phone, r.vehicles.slice(0, 600), r.plate, r.source, r.notes, r.created || now, r.created || now, r.ctype, r.created || now, r.company || '');
            add++;
          } else if (r._touched) {
            this.run('UPDATE clients SET first = ?, last = ?, email = ?, phone = ?, vehicles = ?, plate = ?, source = ?, notes = ?, ctype = ?, created = ?, company = ? WHERE id = ?', r.first, r.last, r.email, r.phone, String(r.vehicles || '').slice(0, 600), r.plate, r.source, r.notes, r.ctype || '', r.created, r.company || '', r.id);
            completed++;
          }
        }
        const knownKeys = new Set(p.actions.filter((a) => a.kind === 'update' || a.kind === 'same').map((a) => a.key));
        let promoted = 0;
        for (const key of knownKeys) {
          const r = p.recs.get(key);
          if (!r.confirmed) promoted++;
          this.run('UPDATE clients SET client_since = ? WHERE id = ? AND client_since = 0', r.created || now, r.id);
        }
        const known = knownKeys.size;
        this.run('DELETE FROM import_rows');
        this.set('importDraft', null);
        return { ok: true, add, completed, known, promoted, dup: p.actions.filter((a) => a.kind === 'dup').length, skip: p.actions.filter((a) => a.kind === 'skip').length };
      }
      // ------------------------------------------------ the book of receipts (livre des recettes)
      // every money received between two moments, in order: the deposits paid online at the
      // booking, the payments at the workshop (card terminal, cash, cheque, transfer), the
      // services paid online afterwards, the gift cards sold, the Premium memberships; the refunds
      // as negative lines. Not counted: a gift card spent (its money came when it was sold), a
      // partner's credit (no money), the test bookings.
      case 'recettes': {
        const from = Number(b.from) || 0;
        const to = Number(b.to) || 0;
        const inRange = (t) => t >= from && t < to;
        const rows = [];
        for (const bk of this.all('SELECT b.session, b.created, b.paid, b.payments, b.items, b.gift_amount, b.mode, b.cancelled, b.cancel_note, c.first, c.last, c.company FROM bookings b LEFT JOIN clients c ON c.id = b.client_id WHERE b.live = 1')) {
          let pays = [];
          try {
            pays = JSON.parse(bk.payments || '[]');
          } catch {}
          let what = '';
          try {
            what = JSON.parse(bk.items || '[]')
              .map((i) => i.label)
              .join(' + ');
          } catch {}
          const who = [[bk.first, bk.last].filter(Boolean).join(' '), bk.company].filter(Boolean).join(' · ') || 'Client';
          const later = round2(pays.reduce((a, p) => a + (Number(p.amount) || 0), 0));
          // the online payment at the booking (Stripe): what was paid then, less a gift card
          const first = round2((Number(bk.paid) || 0) - later - (Number(bk.gift_amount) || 0));
          if (first > 0.004 && !['tpe', 'none'].includes(bk.mode) && inRange(bk.created)) rows.push({ at: bk.created, who, what, how: 'stripe', amount: first, ref: bk.session });
          for (const p of pays) {
            if (!inRange(p.at) || /^cadeau:/.test(String(p.ref)) || p.how === 'credit') continue;
            rows.push({ at: p.at, who, what, how: p.how || (String(p.ref).startsWith('cs_') ? 'stripe' : 'autre'), amount: round2(p.amount), ref: String(p.ref || '') });
          }
          // a refund at a cancellation (« acompte remboursé en ligne (81,00 €) », « … à l'atelier »)
          if (bk.cancelled && inRange(bk.cancelled) && /^acompte remboursé/.test(bk.cancel_note || '')) {
            const m = String(bk.cancel_note).match(/\(([\d\s\u202f\u00a0,.]+)\s*€\)/);
            const amount = m ? Number(m[1].replace(/[\s\u202f\u00a0]/g, '').replace(',', '.')) : Number(bk.paid) || 0;
            if (amount > 0) rows.push({ at: bk.cancelled, who, what: `Remboursement — ${what}`, how: /en ligne/.test(bk.cancel_note) ? 'stripe' : 'atelier', amount: -round2(amount), ref: bk.session });
          }
        }
        for (const g of this.all('SELECT code, paid, source, created, buyer_first, buyer_last, session FROM gifts WHERE live = 1 AND paid > 0 AND created >= ? AND created < ?', from, to))
          rows.push({ at: g.created, who: [g.buyer_first, g.buyer_last].filter(Boolean).join(' ') || 'Client', what: `Carte cadeau ${g.code}`, how: g.source === 'atelier' ? 'atelier' : 'stripe', amount: round2(g.paid), ref: g.session || g.code });
        for (const p of this.all('SELECT p.ref, p.amount, p.at, p.source, m.first, m.last, m.number FROM member_payments p LEFT JOIN members m ON m.number = p.number WHERE p.amount > 0 AND p.at >= ? AND p.at < ?', from, to))
          rows.push({ at: p.at, who: [p.first, p.last].filter(Boolean).join(' ') || 'Membre', what: `Adhésion ${P.name || 'Premium'} ${p.number || ''}`.trim(), how: p.source === 'atelier' ? 'atelier' : 'stripe', amount: round2(p.amount), ref: p.ref });
        for (const r of this.soloReceipts()) if (inRange(r.at)) rows.push(r);
        rows.sort((a, z) => a.at - z.at);
        const byHow = {};
        for (const r of rows) byHow[r.how] = round2((byHow[r.how] || 0) + r.amount);
        return { rows, byHow, total: round2(rows.reduce((a, r) => a + r.amount, 0)) };
      }
      // the monthly backup e-mail: sent once a month
      case 'backup/mark': {
        if (this.setting('backupMonth', '') === b.month) return { ok: false, done: true };
        this.set('backupMonth', clip(b.month, 7));
        return { ok: true };
      }
      // ------------------------------------------------ the social networks
      case 'social/settings': {
        if (b.set) this.set('social', { ...(this.setting('social', null) || {}), ...b.set });
        return { settings: this.setting('social', null) || {} };
      }
      case 'social/items':
        return { items: this.all('SELECT * FROM social_items WHERE date >= ? AND date <= ? ORDER BY date, slot, id', clip(b.from, 10), clip(b.to, 10)).map((r) => ({ ...r })) };
      case 'social/recent-ideas':
        return { ideas: this.all("SELECT DISTINCT idea FROM social_items WHERE idea <> '' AND date >= ?", clip(b.from, 10)).map((r) => r.idea) };
      case 'social/item':
        return { item: (({ ...r }) => r)(this.one('SELECT * FROM social_items WHERE id = ?', Number(b.id) || 0) || {}) };
      case 'social/item/save': {
        const v = b.item || {};
        const ok = (x, list, d) => (list.includes(x) ? x : d);
        const row = [
          /^\d{4}-\d{2}-\d{2}$/.test(v.date || '') ? v.date : '',
          /^\d{2}:\d{2}$/.test(v.slot || '') ? v.slot : '',
          ok(v.format, ['reel', 'story', 'post', 'carrousel'], 'reel'),
          ok(v.status, ['idee', 'tourner', 'tourne', 'monte', 'programme', 'publie'], 'idee'),
          clip(v.idea, 60),
          clip(v.title, 140),
          clip(v.hook, 200),
          String(v.script || '').slice(0, 4000),
          String(v.caption || '').slice(0, 2200),
          clip(v.drive, 400),
          String(v.notes || '').slice(0, 2000),
        ];
        const id = Number(b.id) || 0;
        if (id && this.one('SELECT id FROM social_items WHERE id = ?', id)) {
          this.run('UPDATE social_items SET date = ?, slot = ?, format = ?, status = ?, idea = ?, title = ?, hook = ?, script = ?, caption = ?, drive = ?, notes = ?, updated = ? WHERE id = ?', ...row, now, id);
          return { ok: true, id };
        }
        this.run('INSERT INTO social_items (date, slot, format, status, idea, title, hook, script, caption, drive, notes, created, updated) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', ...row, now, now);
        return { ok: true, id: this.one('SELECT last_insert_rowid() AS id').id };
      }
      case 'social/item/delete':
        this.run('DELETE FROM social_items WHERE id = ?', Number(b.id) || 0);
        return { ok: true };
      case 'pro/credit':
        return { ok: true, ...this.proCredit(b.id, now) };
      // an appointment of a client sent by a partner: the partner, and its credit for it
      case 'pro/by-ref': {
        const pro = this.one('SELECT id, name, ref_code FROM pros WHERE ref_code = ? AND ref_code <> \'\'', referralCode(b.code));
        if (!pro) return { ok: false };
        const gain = b.session ? this.one("SELECT amount, at FROM pro_credits WHERE kind = 'gain' AND session = ?", clip(b.session, 120)) : null;
        return { ok: true, pro: { ...pro }, gain: gain ? { ...gain } : null, rate: Number(this.proTerms().refCredit) || 0 };
      }
      case 'pros/credits':
        return { pros: this.all("SELECT p.id, p.name, ROUND(SUM(c.rest), 2) AS credit FROM pros p JOIN pro_credits c ON c.pro_id = p.id AND c.kind = 'gain' AND c.rest > 0 AND c.expires > ? GROUP BY p.id HAVING SUM(c.rest) > 0.004 ORDER BY p.name COLLATE NOCASE", now) };
      case 'pro/credit/use': {
        const pro = this.one('SELECT id, name FROM pros WHERE id = ?', Number(b.id) || 0);
        if (!pro) return { ok: false, error: 'Fiche introuvable.' };
        let want = round2(Number(String(b.amount ?? '').replace(/\s/g, '').replace(',', '.')) || 0);
        if (!(want > 0)) return { ok: false, error: 'Indiquez le montant à utiliser.' };
        const { balance } = this.proCredit(pro.id, now);
        const bk = b.session ? this.one('SELECT * FROM bookings WHERE session = ?', clip(b.session, 120)) : null;
        if (b.session && !bk) return { ok: false, error: 'Rendez-vous introuvable.' };
        // on an appointment: no more than what is left to pay, no more than the credit
        if (bk) want = round2(Math.min(want, bk.total - bk.paid, balance));
        if (bk && !(want > 0)) return { ok: false, error: balance > 0 ? 'Ce rendez-vous est déjà réglé.' : 'Plus de crédit disponible.' };
        if (want > balance + 0.004) return { ok: false, error: `Crédit disponible : ${String(balance.toFixed(2)).replace('.', ',')} €.` };
        const took = this.spendCredit(pro.id, want, now);
        const label = clip(b.label, 120) || (bk ? `RDV du ${String(bk.date).split('-').reverse().join('/')}${bk.vehicle ? ` · ${bk.vehicle}` : ''}` : 'Utilisé à l’atelier');
        this.run("INSERT INTO pro_credits (pro_id, kind, amount, rest, session, label, at, expires, detail) VALUES (?, 'use', ?, 0, ?, ?, ?, 0, ?)", pro.id, want, bk ? bk.session : '', label, now, JSON.stringify(took));
        const useId = this.one('SELECT last_insert_rowid() AS id').id;
        const paid = bk ? this.addPayment(bk.session, want, `credit:${useId}`, 'credit', now) : null;
        return { ok: true, used: want, balance: this.proCredit(pro.id, now).balance, booking: paid?.booking || null };
      }
      // the partner turns its credit into a promo code of the amount it chooses (for itself, a
      // relative, anyone): one use, valid as long as the credit it comes from; refused beyond the
      // credit; cancelled while unused, the credit comes back
      case 'pro/credit/code': {
        const pro = this.one('SELECT id, name, ref_code, code FROM pros WHERE id = ?', Number(b.id) || 0);
        if (!pro) return { ok: false, error: 'Fiche introuvable.' };
        const amount = round2(Number(String(b.amount ?? '').replace(/\s/g, '').replace(',', '.').replace(/€/g, '')) || 0);
        const { balance } = this.proCredit(pro.id, now);
        if (!(amount >= 1)) return { ok: false, error: 'Indiquez le montant du code (1 € au moins).' };
        if (amount > balance + 0.004) return { ok: false, error: balance > 0 ? `Pas assez de crédit : ${String(balance.toFixed(2)).replace('.', ',').replace(',00', '')} € disponibles.` : 'Pas de crédit disponible pour l’instant.' };
        const stem = (pro.ref_code || pro.code || 'PRO').replace(/^PRO-/, '').replace(/[^A-Z0-9]/g, '').slice(0, 10) || 'PRO';
        const pick = () => `${stem}-${Array.from(crypto.getRandomValues(new Uint8Array(4)), (x) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x % 32]).join('')}`;
        let code = pick();
        while (this.one('SELECT code FROM promos WHERE code = ?', code) || this.one('SELECT code FROM codes WHERE code = ?', code)) code = pick();
        const took = this.spendCredit(pro.id, amount, now);
        const expires = Math.max(...took.map((t) => t.expires));
        const label = `Crédit partenaire ${pro.name}${b.for ? ` · pour ${clip(b.for, 60)}` : ''}`;
        this.run('INSERT INTO promos (label, percent, amount, services, max_uses, starts, expires, members, code, active, created) VALUES (?, 0, ?, \'\', 1, ?, ?, 0, ?, 1, ?)', clip(label, 120), amount, now, expires, code, now);
        this.run("INSERT INTO pro_credits (pro_id, kind, amount, rest, session, label, at, expires, code, detail) VALUES (?, 'use', ?, 0, '', ?, ?, ?, ?, ?)", pro.id, amount, clip(`Code ${code}${b.for ? ` pour ${clip(b.for, 60)}` : ''}`, 120), now, expires, code, JSON.stringify(took));
        return { ok: true, code, amount, expires, balance: this.proCredit(pro.id, now).balance };
      }
      case 'pro/credit/code-cancel': {
        const use = this.one("SELECT * FROM pro_credits WHERE pro_id = ? AND kind = 'use' AND code = ? AND code <> ''", Number(b.id) || 0, referralCode(b.code));
        const promo = use ? this.one('SELECT * FROM promos WHERE code = ?', use.code) : null;
        if (!use || !promo) return { ok: false, error: 'Code introuvable.' };
        if (promo.uses > 0) return { ok: false, error: 'Ce code a déjà servi : il ne peut plus être annulé.' };
        let took = [];
        try {
          took = JSON.parse(use.detail || '[]');
        } catch {}
        for (const t of took) this.run('UPDATE pro_credits SET rest = ROUND(rest + ?, 2) WHERE id = ?', Number(t.take) || 0, Number(t.id) || 0);
        this.run('DELETE FROM promos WHERE code = ?', promo.code);
        this.run('DELETE FROM pro_credits WHERE id = ?', use.id);
        return { ok: true, amount: use.amount, balance: this.proCredit(use.pro_id, now).balance };
      }
      case 'pro/credit/add': {
        const pro = this.one('SELECT id FROM pros WHERE id = ?', Number(b.id) || 0);
        if (!pro) return { ok: false, error: 'Fiche introuvable.' };
        const amount = round2(Number(String(b.amount ?? '').replace(/\s/g, '').replace(',', '.')) || 0);
        if (!(amount > 0) || amount > 5000) return { ok: false, error: 'Indiquez le montant à créditer.' };
        this.run("INSERT INTO pro_credits (pro_id, kind, amount, rest, session, label, at, expires) VALUES (?, 'gain', ?, ?, '', ?, ?, ?)", pro.id, amount, amount, clip(b.label, 120) || 'Ajouté par l’atelier', now, addMonths(now, Number(this.proTerms().refMonths) || 12));
        return { ok: true, balance: this.proCredit(pro.id, now).balance };
      }
      // with b.logo (base64, PNG or JPEG, 1.5 MB at most) or b.dropLogo
      case 'pro/save': {
        const name = clip(b.name, 120);
        if (!name) return { ok: false, error: 'Indiquez le nom de la société.' };
        const siret = String(b.siret || '').replace(/\D/g, '').slice(0, 14);
        if (siret && siret.length !== 14 && siret.length !== 9) return { ok: false, error: 'Le SIRET a 14 chiffres (ou le SIREN 9).' };
        const pct = Math.max(0, Math.min(50, Number(String(b.discount ?? 10).replace(',', '.')) || 0));
        const twin = siret ? this.one('SELECT id FROM pros WHERE siret = ? AND id <> ?', siret, Number(b.id) || 0) : null;
        if (twin) return { ok: false, error: 'Ce SIRET a déjà sa fiche.', id: twin.id };
        const plans = ['both', 'revente', 'apport', 'none'].includes(b.plans) ? b.plans : this.one('SELECT plans FROM pros WHERE id = ?', Number(b.id) || 0)?.plans || 'both';
        const v = [name, siret, clip(b.legal, 120), clip(b.address, 200), clip(b.activity, 160), clip(b.contact, 120), clip(b.phone, 30), clip(String(b.email || '').toLowerCase(), 120), String(b.notes || '').slice(0, 2000), pct, plans];
        let id = Number(b.id) || 0;
        if (id && this.one('SELECT id FROM pros WHERE id = ?', id)) this.run('UPDATE pros SET name = ?, siret = ?, legal = ?, address = ?, activity = ?, contact = ?, phone = ?, email = ?, notes = ?, discount = ?, plans = ?, updated = ? WHERE id = ?', ...v, now, id);
        else {
          this.run('INSERT INTO pros (name, siret, legal, address, activity, contact, phone, email, notes, discount, plans, created, updated) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', ...v, now, now);
          id = this.one('SELECT last_insert_rowid() AS id').id;
        }
        if (b.dropLogo) this.run("UPDATE pros SET logo = NULL, logo_type = '' WHERE id = ?", id);
        if (b.logo) {
          const type = b.logoType === 'image/jpeg' ? 'image/jpeg' : b.logoType === 'image/png' ? 'image/png' : '';
          let bytes;
          try {
            bytes = Uint8Array.from(atob(String(b.logo)), (ch) => ch.charCodeAt(0));
          } catch {
            bytes = null;
          }
          if (!type || !bytes?.length) return { ok: false, error: 'Logo illisible : PNG ou JPG.', id };
          if (bytes.length > 1.5 * 1024 * 1024) return { ok: false, error: 'Logo trop lourd (1,5 Mo au plus).', id };
          this.run('UPDATE pros SET logo = ?, logo_type = ? WHERE id = ?', blob(bytes), type, id);
        }
        return { ok: true, id };
      }
      case 'pro/delete':
        this.run('DELETE FROM pros WHERE id = ?', Number(b.id) || 0);
        return { ok: true };
      // the professional terms (discount, volume, travel), the same for every partner
      // the code of a professional: made once from its name (PRO-GARAGE…), never changed after
      case 'pro/code': {
        const pro = this.proCodes(b.id);
        if (!pro) return { ok: false, error: 'Fiche introuvable.' };
        return { ok: true, code: pro.code, refCode: pro.ref_code };
      }
      case 'pro/month': {
        const pro = this.one('SELECT * FROM pros WHERE id = ?', Number(b.id) || 0);
        return pro ? { ok: true, ...this.proMonth(pro, now) } : { ok: false };
      }
      // the invitation: a link valid 7 days to choose a password (the old one stays until then)
      case 'pro/invite': {
        const token = clip(b.token, 80);
        if (!/^[A-Za-z0-9_-]{30,80}$/.test(token)) return { ok: false };
        this.run('UPDATE pros SET invite = ?, invite_exp = ? WHERE id = ?', token, now + 7 * DAY, Number(b.id) || 0);
        return { ok: true, expires: now + 7 * DAY };
      }
      case 'pro/by-invite': {
        const pro = b.token ? this.one('SELECT id, name, email, contact, invite_exp FROM pros WHERE invite = ? AND invite <> \'\'', clip(b.token, 80)) : null;
        return pro && pro.invite_exp > now ? { ok: true, pro } : { ok: false };
      }
      case 'pro/password': {
        const pro = this.one('SELECT id FROM pros WHERE invite = ? AND invite <> \'\' AND invite_exp > ?', clip(b.token, 80), now);
        if (!pro || !/^pbkdf2\$/.test(String(b.pass || ''))) return { ok: false, error: 'Lien expiré : demandez-en un nouveau à l’atelier.' };
        this.run("UPDATE pros SET pass = ?, invite = '', invite_exp = 0, fails = 0, locked = 0 WHERE id = ?", String(b.pass).slice(0, 300), pro.id);
        return { ok: true, id: pro.id };
      }
      // the login: the stored hash (checked by the worker); 5 wrong passwords lock 15 minutes
      case 'pro/login': {
        const pro = this.one("SELECT id, pass, locked FROM pros WHERE email = ? AND email <> '' AND pass <> ''", clip(String(b.email || '').toLowerCase(), 120));
        if (!pro) return { ok: false };
        if (pro.locked > now) return { ok: false, locked: true };
        return { ok: true, id: pro.id, pass: pro.pass };
      }
      case 'pro/login-result': {
        if (b.good) this.run('UPDATE pros SET fails = 0, seen = ? WHERE id = ?', now, Number(b.id) || 0);
        else this.run('UPDATE pros SET fails = fails + 1, locked = CASE WHEN fails + 1 >= 5 THEN ? ELSE locked END, fails = CASE WHEN fails + 1 >= 5 THEN 0 ELSE fails + 1 END WHERE id = ?', now + 15 * 60000, Number(b.id) || 0);
        return { ok: true };
      }
      // its space: the card, the month, the agreement (no password, no logo bytes)
      case 'pro/space': {
        // (its two codes made if still missing: a partner from before the two formulas)
        if (!this.proCodes(b.id)) return { ok: false };
        const pro = this.one('SELECT id, name, siret, legal, address, activity, contact, phone, email, discount, code, ref_code, plans, pass, invite, invite_exp, seen, sign_pro, sign_pro_name, sign_pro_at, sign_me, sign_me_at, created, updated, (logo IS NOT NULL) AS has_logo FROM pros WHERE id = ?', Number(b.id) || 0);
        const { pass, invite, ...rest } = pro;
        return { ok: true, pro: { ...rest, stamp: pass.slice(-12), active: !!pass, invited: !!invite && pro.invite_exp > now }, month: this.proMonth(pro, now), terms: this.proTerms(), credit: this.proCredit(pro.id, now) };
      }
      // the agreement signed: by the professional (in its space), then by the workshop
      case 'pro/sign': {
        const img = String(b.image || '');
        if (!/^data:image\/png;base64,[A-Za-z0-9+/=]{100,200000}$/.test(img)) return { ok: false, error: 'Signature illisible : signez dans le cadre.' };
        if (b.who === 'pro') {
          const name = clip(b.name, 80);
          if (!name) return { ok: false, error: 'Écrivez votre nom et prénom.' };
          this.run('UPDATE pros SET sign_pro = ?, sign_pro_name = ?, sign_pro_at = ? WHERE id = ?', img, name, now, Number(b.id) || 0);
        } else this.run('UPDATE pros SET sign_me = ?, sign_me_at = ? WHERE id = ?', img, now, Number(b.id) || 0);
        return { ok: true };
      }
      case 'pros/terms':
        if (b.set) this.set('proTerms', b.set);
        return { terms: this.setting('proTerms', null) };
      case 'link/get': {
        this.sweepLinks(now);
        const link = this.one('SELECT l.*, c.first, c.last, c.email, c.phone, c.company, (SELECT id FROM requests r WHERE r.link = l.id ORDER BY r.at DESC LIMIT 1) AS request FROM links l LEFT JOIN clients c ON c.id = l.client_id WHERE l.id = ?', Number(b.id) || 0);
        // (a link made before its card was written on it: the part of the card set aside for it)
        if (link && !link.gift && link.event) {
          const h = this.one('SELECT code, amount FROM gift_holds WHERE ref = ?', link.event);
          if (h) Object.assign(link, { gift: h.code, gift_amount: h.amount });
        }
        return { link };
      }
      case 'links/list': {
        this.sweepLinks(now);
        return { links: this.all('SELECT l.*, c.first, c.last, c.email, c.phone, c.company FROM links l LEFT JOIN clients c ON c.id = l.client_id ORDER BY l.created DESC LIMIT ?', Math.min(200, Number(b.limit) || 50)) };
      }
      // the deposits asked later: the links to send today, the ones unpaid 24 h after
      case 'links/planned':
        return {
          due: this.all("SELECT l.*, c.first, c.last, c.email FROM links l LEFT JOIN clients c ON c.id = l.client_id WHERE l.status = 'planifie' AND l.send_on <> '' AND l.send_on <= ?", clip(b.today, 10)),
          overdue: this.all("SELECT l.*, c.first, c.last, c.email FROM links l LEFT JOIN clients c ON c.id = l.client_id WHERE l.plan <> '' AND l.released = 0 AND l.status IN ('attente', 'expire') AND l.expires > 0 AND l.expires < ?", Number(b.now) || 0),
        };
      case 'link/sent':
        this.run("UPDATE links SET session = ?, url = ?, expires = ?, status = 'attente' WHERE id = ? AND status = 'planifie'", clip(b.session, 120), clip(b.url, 1000), Number(b.expires) || 0, Number(b.id) || 0);
        return { ok: true };
      case 'link/released':
        this.run("UPDATE links SET released = 1, status = CASE WHEN status = 'paye' THEN status ELSE 'expire' END WHERE id = ?", Number(b.id) || 0);
        return { ok: true };
      case 'link/status':
        // expired (Stripe's notice) or cancelled at the workshop: the quote back to « Devis envoyé »
        this.endLinks(this.all("SELECT * FROM links WHERE (id = ? OR (session = ? AND session <> '')) AND status IN ('attente', 'planifie')", Number(b.id) || 0, clip(b.session, 120)), clip(b.status, 12), now);
        return { ok: true };
      // ------------------------------------------------ the workshop's devices (notifications)
      case 'push/add': {
        const endpoint = String(b.endpoint || '');
        if (!/^https:\/\/[^\s]+$/.test(endpoint) || endpoint.length > 1000 || !/^[A-Za-z0-9_-]{60,120}$/.test(String(b.p256dh || '')) || !/^[A-Za-z0-9_-]{12,40}$/.test(String(b.auth || ''))) return { ok: false, error: 'Abonnement illisible.' };
        this.run('INSERT INTO push_subs (endpoint, p256dh, auth, label, created) VALUES (?, ?, ?, ?, ?) ON CONFLICT (endpoint) DO UPDATE SET p256dh = excluded.p256dh, auth = excluded.auth, label = excluded.label', endpoint, String(b.p256dh), String(b.auth), clip(b.label, 60), now);
        // 10 devices at most: the oldest go
        this.run('DELETE FROM push_subs WHERE endpoint NOT IN (SELECT endpoint FROM push_subs ORDER BY created DESC LIMIT 10)');
        return { ok: true, n: this.one('SELECT COUNT(*) AS n FROM push_subs').n };
      }
      case 'push/list':
        return { subs: this.all('SELECT * FROM push_subs ORDER BY created DESC') };
      case 'push/remove':
        this.run('DELETE FROM push_subs WHERE endpoint = ?', String(b.endpoint || ''));
        return { ok: true };
      // ------------------------------------------------ gift cards (content/offers.js)
      // a card paid (Stripe: once for each payment) or made at the workshop (sold at the counter, offered)
      case 'gift/create': {
        const session = clip(b.session, 120);
        const known = session ? this.one('SELECT * FROM gifts WHERE session = ?', session) : null;
        if (known) return { ok: true, again: true, card: this.publicCard(known, now), row: known };
        const amount = round2(b.amount);
        if (!(amount >= 1 && amount <= 5000)) return { ok: false, error: 'Montant de la carte à vérifier.' };
        let code = cardCode(GIFT_PREFIX);
        while (this.one('SELECT code FROM gifts WHERE code = ?', code)) code = cardCode(GIFT_PREFIX);
        const buyer = b.buyer || {};
        // (a card of a campaign: its client known, never touched)
        const clientId = Number(b.clientId) || (buyer.email || buyer.phone ? this.upsertClient({ firstName: buyer.firstName, lastName: buyer.lastName, email: buyer.email, phone: buyer.phone }, now, 'carte cadeau') : 0);
        const look = G.looks.some((l) => l.id === b.look) ? b.look : G.looks[0].id;
        const delivery = b.delivery === 'destinataire' && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clip(b.toEmail, 120)) ? 'destinataire' : 'moi';
        const sendOn = delivery === 'destinataire' && /^\d{4}-\d{2}-\d{2}$/.test(String(b.sendOn || '')) ? String(b.sendOn) : '';
        const sendTime = delivery === 'destinataire' ? giftTime(b.sendTime) || G.sendTime : '';
        this.run(
          'INSERT INTO gifts (code, token, amount, balance, look, to_name, to_email, sender, message, delivery, send_on, send_time, buyer_first, buyer_last, buyer_email, buyer_phone, client_id, session, paid, source, note, live, created, expires) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          code, hex(12), amount, amount, look, clip(b.toName, 60), delivery === 'destinataire' ? clip(b.toEmail, 120).toLowerCase() : '', clip(b.sender, 80), String(b.message || '').replace(/\r\n?/g, '\n').trim().slice(0, G.messageMax),
          delivery, sendOn, sendTime, clip(buyer.firstName, 60), clip(buyer.lastName, 60), clip(buyer.email, 120).toLowerCase(), clip(buyer.phone, 30), clientId, session, round2(b.paid ?? amount), clip(b.source, 20) || 'site', clip(b.note, 200), b.live === false ? 0 : 1, now, Number(b.expires) > now ? Number(b.expires) : monthsAfter(now, G.months)
        );
        const row = this.one('SELECT * FROM gifts WHERE code = ?', code);
        return { ok: true, card: this.publicCard(row, now), row };
      }
      case 'gift/get': {
        const g = this.one('SELECT * FROM gifts WHERE code = ?', referralCode(b.code));
        return { gift: g ? { ...g, available: this.available(g, now), card: this.publicCard(g, now) } : null };
      }
      // the confirmation page after the payment, or the card's own page (its key)
      case 'gift/public': {
        const g = b.session ? this.one('SELECT * FROM gifts WHERE session = ?', clip(b.session, 120)) : this.one('SELECT * FROM gifts WHERE code = ?', referralCode(b.code));
        if (!g || (!b.session && String(b.t || '') !== g.token)) return { ok: false, error: 'Cette carte cadeau est introuvable : vérifiez le lien.' };
        return { ok: true, card: this.publicCard(g, now) };
      }
      // the part of a card set aside while its holder pays the rest (Stripe), until `expires`
      case 'gift/hold': {
        const g = this.one('SELECT * FROM gifts WHERE code = ?', referralCode(b.code));
        const st = this.giftStatus(g, now);
        if (!st?.ok) return st || { ok: false, error: 'Cette carte cadeau n’existe pas.' };
        const amount = round2(b.amount);
        if (amount > this.available(g, now, b.ref) + 0.001) return { ok: false, error: 'Le solde de la carte cadeau a changé : rechargez la page.' };
        this.run('INSERT INTO gift_holds (ref, code, amount, expires) VALUES (?, ?, ?, ?) ON CONFLICT (ref) DO UPDATE SET code = excluded.code, amount = excluded.amount, expires = excluded.expires', clip(b.ref, 120), g.code, amount, Number(b.expires) || now + 3600000);
        return { ok: true };
      }
      case 'gift/release':
        this.run('DELETE FROM gift_holds WHERE ref = ?', clip(b.ref, 120));
        return { ok: true };
      case 'gift/use':
        return this.giftUse(b, now);
      case 'gifts/list': {
        // (the cards of the campaigns, offered to the whole file, are counted on their campaign's page;
        // the vouchers of the J+7 on the page « Suivi J+7 »)
        const rows = this.all("SELECT * FROM gifts WHERE source NOT IN ('campagne', 'suivi', 'appli') ORDER BY created DESC LIMIT 500");
        const live = rows.filter((g) => g.live);
        return {
          gifts: rows.map((g) => ({ ...g, available: this.available(g, now), status: g.expires < now ? 'expiree' : g.balance < 0.01 ? 'epuisee' : 'active' })),
          sold: { n: live.length, amount: round2(live.reduce((a, g) => a + g.amount, 0)), paid: round2(live.reduce((a, g) => a + g.paid, 0)) },
          // still to be spent at the workshop (the cards not expired)
          outstanding: round2(live.filter((g) => g.expires >= now).reduce((a, g) => a + g.balance, 0)),
        };
      }
      // the cards to e-mail to their recipient now (the job of every minute, booking/worker.js):
      // a day past, or today once their time has come (Paris; « 08:00 » for the cards without one)
      case 'gifts/due': {
        const { date, time } = b.date ? { date: String(b.date), time: giftTime(b.time) || '23:59' } : utcToZoned(now, R.timeZone);
        return {
          gifts: this.all(
            "SELECT * FROM gifts WHERE delivery = 'destinataire' AND sent = 0 AND to_email <> '' AND (send_on < ? OR (send_on = ? AND (CASE WHEN send_time = '' THEN ? ELSE send_time END) <= ?)) ORDER BY created",
            date, date, G.sendTime, time
          ),
        };
      }
      case 'gift/sent':
        this.run('UPDATE gifts SET sent = ? WHERE code = ?', now, referralCode(b.code));
        return { ok: true };
      // ------------------------------------------------ SOLAR CAR Premium
      // a membership paid (Stripe, once for each payment) or taken at the workshop: a new card, or
      // the same one extended by a year (renewal)
      case 'member/join': {
        const ref = clip(b.ref, 120);
        const paid = ref ? this.one('SELECT * FROM member_payments WHERE ref = ?', ref) : null;
        if (paid) {
          const m = this.one('SELECT * FROM members WHERE number = ?', paid.number);
          return { ok: true, again: true, member: m, renewed: false };
        }
        const email = clip(b.email, 120).toLowerCase();
        if (!clip(b.firstName, 60) && !clip(b.lastName, 60)) return { ok: false, error: 'Indiquez le nom du membre.' };
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { ok: false, error: 'Adresse e-mail à vérifier.' };
        const clientId = this.upsertClient({ firstName: b.firstName, lastName: b.lastName, email, phone: b.phone }, now, 'carte Premium');
        const known = this.memberOf({ email, clientId }, now);
        let number;
        let renewed = false;
        if (known) {
          number = known.number;
          renewed = true;
          this.run('UPDATE members SET starts = ?, expires = ?, reminded = 0, news = ?, client_id = ?, first = ?, last = ?, phone = ?, email = ?, live = ? WHERE number = ?', known.active ? known.starts : now, monthsAfter(Math.max(now, known.expires), P.months), b.news === false ? 0 : 1, clientId, clip(b.firstName, 60) || known.first, clip(b.lastName, 60) || known.last, clip(b.phone, 30) || known.phone, email || known.email, b.live === false ? 0 : 1, number);
        } else {
          number = cardCode(PREMIUM_PREFIX);
          while (this.one('SELECT number FROM members WHERE number = ?', number)) number = cardCode(PREMIUM_PREFIX);
          this.run('INSERT INTO members (number, token, client_id, first, last, email, phone, since, starts, expires, news, source, live, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', number, hex(12), clientId, clip(b.firstName, 60), clip(b.lastName, 60), email, clip(b.phone, 30), now, now, monthsAfter(now, P.months), b.news === false ? 0 : 1, clip(b.source, 20) || 'site', b.live === false ? 0 : 1, now);
        }
        this.run('INSERT INTO member_payments (ref, number, amount, at, source) VALUES (?, ?, ?, ?, ?)', ref || `atelier-${now}-${hex(3)}`, number, round2(b.amount), now, clip(b.source, 20) || 'site');
        return { ok: true, member: this.one('SELECT * FROM members WHERE number = ?', number), renewed };
      }
      // the member's card (the site), by the payment just made or by the card's own link
      case 'member/public': {
        const ref = b.session ? this.one('SELECT number FROM member_payments WHERE ref = ?', clip(b.session, 120)) : null;
        const m = ref ? this.one('SELECT * FROM members WHERE number = ?', ref.number) : !b.session ? this.one('SELECT * FROM members WHERE number = ?', referralCode(b.number)) : null;
        if (!m || (!b.session && String(b.t || '') !== m.token)) return { ok: false, error: 'Carte Premium introuvable : vérifiez le lien.' };
        return { ok: true, member: this.publicMember(m, now, b.today) };
      }
      case 'member/of': {
        const m = this.memberOf({ email: b.email, clientId: b.clientId }, now);
        return { member: m ? { ...m, ...this.memberState(m) } : null };
      }
      case 'members/list': {
        const rows = this.all('SELECT * FROM members ORDER BY expires DESC LIMIT 1000').map((m) => ({ ...m, active: m.expires >= now, ...this.memberState(m) }));
        const paid = this.one("SELECT COUNT(*) AS n, COALESCE(SUM(amount), 0) AS amount FROM member_payments WHERE ref NOT LIKE 'cs_test_%'");
        return { members: rows, active: rows.filter((m) => m.active).length, payments: { n: paid.n, amount: round2(paid.amount) } };
      }
      // the members' appointments of the day (and before) not counted yet for the levels (the
      // morning job checks each in the calendar, then member/count)
      case 'members/due':
        return { bookings: this.all("SELECT session, event, member, date, time, total FROM bookings WHERE member <> '' AND counted = 0 AND date <= ? ORDER BY date, time", String(b.date || '')) };
      // an appointment counted (ok) or not (cancelled, too small): the level it opens, its gift
      // waiting, a free year added to the card (`freeYear`)
      case 'member/count': {
        const bk = this.one('SELECT * FROM bookings WHERE session = ?', clip(b.session, 120));
        if (!bk?.member) return { ok: false, error: 'Rendez-vous sans membre.' };
        if (bk.counted) return { ok: true, again: true };
        const counts = !!b.ok && round2(bk.total) >= (Number(P.countFrom) || 0);
        this.run('UPDATE bookings SET counted = ? WHERE session = ?', counts ? now : -1, bk.session);
        const m = this.one('SELECT * FROM members WHERE number = ?', bk.member);
        if (!counts || !m) return { ok: true, counted: false };
        const st = this.memberState(m);
        const gifts = jsonList(m.gifts);
        const reached = P.tiers.filter((t) => t.gift && st.visits >= t.visits && !gifts.some((x) => x.tier === t.id));
        // a level whose gift is a gift card: made now, for the member to keep or give (nothing to hand over)
        const cards = {};
        for (const t of reached.filter((x) => x.giftCard > 0)) {
          const c = this.route('gift/create', { now, amount: t.giftCard, paid: 0, look: 'or', sender: B.name, delivery: 'moi', buyer: { firstName: m.first, lastName: m.last, email: m.email, phone: m.phone }, source: 'niveau', note: `Niveau ${t.label} de ${m.number}`, live: !!m.live }, now);
          if (c.ok) cards[t.id] = { row: c.row, card: c.card };
        }
        if (reached.length) this.run('UPDATE members SET gifts = ? WHERE number = ?', JSON.stringify([...gifts, ...reached.map((t) => ({ tier: t.id, reached: now, given: cards[t.id] ? now : 0, booking: bk.session, ...(cards[t.id] ? { card: cards[t.id].row.code } : {}) }))]), m.number);
        // the free year: the card goes on a year more from its current end
        let extended = 0;
        if (reached.some((t) => t.freeYear)) {
          extended = monthsAfter(Math.max(now, m.expires), P.months);
          this.run('UPDATE members SET expires = ?, reminded = 0 WHERE number = ?', extended, m.number);
          this.run('INSERT OR IGNORE INTO member_payments (ref, number, amount, at, source) VALUES (?, ?, 0, ?, ?)', `offert-${m.number}-${reached.find((t) => t.freeYear).id}`, m.number, now, 'niveau');
        }
        return { ok: true, counted: true, member: { number: m.number, token: m.token, first: m.first, email: m.email, visits: st.visits, extended, reached: reached.map((t) => ({ id: t.id, label: t.label, gift: t.gift, visits: t.visits, freeYear: !!t.freeYear, ...(cards[t.id] ? { card: cards[t.id] } : {}) })) } };
      }
      // the level a member's appointment to come will open (its gift to prepare), or null
      case 'member/next-level': {
        const bk = this.one('SELECT * FROM bookings WHERE session = ?', clip(b.session, 120));
        if (!bk?.member || bk.counted) return { tier: null };
        const before = this.one("SELECT COUNT(*) AS n FROM bookings WHERE member = ? AND counted = 0 AND (date < ? OR (date = ? AND time < ?))", bk.member, bk.date, bk.date, bk.time).n;
        const counted = this.one('SELECT COUNT(*) AS n FROM bookings WHERE member = ? AND counted > 0', bk.member).n;
        const t = P.tiers.find((x) => x.visits === counted + before + 1);
        return { tier: t && t.gift ? { id: t.id, label: t.label, gift: t.gift, visits: t.visits } : null };
      }
      // how many gifts wait at the workshop (the home of the space)
      case 'members/pending':
        return { n: this.all("SELECT gifts FROM members WHERE gifts <> '[]'").reduce((a, m) => a + jsonList(m.gifts).filter((g) => !g.given).length, 0) };
      // a tier's gift handed over at the workshop (or taken back: given false)
      case 'member/gift': {
        const m = this.one('SELECT * FROM members WHERE number = ?', referralCode(b.number));
        if (!m) return { ok: false, error: 'Membre introuvable.' };
        const gifts = jsonList(m.gifts).map((x) => (x.tier === b.tier ? { ...x, given: b.given === false ? 0 : now } : x));
        this.run('UPDATE members SET gifts = ? WHERE number = ?', JSON.stringify(gifts), m.number);
        return { ok: true };
      }
      // the offers by e-mail: off from the link of an e-mail (its key), on or off from the space
      case 'member/news': {
        const m = this.one('SELECT * FROM members WHERE number = ?', referralCode(b.number));
        if (!m || (!b.workshop && String(b.t || '') !== m.token)) return { ok: false, error: 'Lien non valable.' };
        this.run('UPDATE members SET news = ? WHERE number = ?', b.on ? 1 : 0, m.number);
        return { ok: true, first: m.first };
      }
      // the members who get the offers by e-mail (active, not opted out)
      case 'members/mailing':
        return { members: this.all("SELECT number, token, first, last, email FROM members WHERE expires >= ? AND news = 1 AND email <> '' ORDER BY first", now) };
      // the cards ending within `days` days, not reminded yet (the morning job)
      case 'members/expiring':
        return { members: this.all("SELECT * FROM members WHERE expires >= ? AND expires < ? AND reminded = 0 AND email <> ''", now, now + (Number(b.days) || P.remindDays) * DAY) };
      case 'member/reminded':
        this.run('UPDATE members SET reminded = ? WHERE number = ?', now, referralCode(b.number));
        return { ok: true };
      // « Espace membre »: a sign-in code for the member of an e-mail (its HMAC kept), 5 an hour at
      // most; nobody when the address is no member's (the page says the same either way)
      case 'member/login-new': {
        const m = this.memberOf({ email: b.email }, now);
        if (!m) return { ok: true, member: null };
        if (this.one('SELECT COUNT(*) AS n FROM member_logins WHERE number = ? AND created > ?', m.number, now - 3600000).n >= 5) return { ok: false, error: 'Trop de codes demandés : réessayez dans une heure, ou utilisez le lien du dernier e-mail.' };
        // only the last code sent is valid
        this.run('UPDATE member_logins SET used = 1 WHERE number = ? AND used = 0', m.number);
        this.run('INSERT INTO member_logins (number, hash, created, expires) VALUES (?, ?, ?, ?)', m.number, String(b.hash), now, now + 10 * 60000);
        this.run('DELETE FROM member_logins WHERE created < ?', now - 7 * DAY);
        return { ok: true, member: { number: m.number, token: m.token, first: m.first, email: m.email } };
      }
      // the code typed: the member's key for this device (the space keeps it), once
      case 'member/login-check': {
        const m = this.memberOf({ email: b.email }, now);
        const r = m ? this.one('SELECT * FROM member_logins WHERE number = ? AND used = 0 AND expires > ? ORDER BY created DESC LIMIT 1', m.number, now) : null;
        if (!r) return { ok: false, error: 'Code expiré ou adresse inconnue : demandez un nouveau code.' };
        if (r.attempts >= 5) return { ok: false, error: 'Trop d’essais : demandez un nouveau code.' };
        if (r.hash !== String(b.hash)) {
          this.run('UPDATE member_logins SET attempts = attempts + 1 WHERE id = ?', r.id);
          return { ok: false, error: 'Code incorrect : vérifiez les 6 chiffres reçus par e-mail.' };
        }
        this.run('UPDATE member_logins SET used = 1 WHERE number = ?', m.number);
        return { ok: true, n: m.number, t: m.token };
      }
      // « Retrouver ma carte »: the member of an e-mail (the link is e-mailed to that address only)
      case 'member/find': {
        const m = this.memberOf({ email: b.email }, now);
        return { member: m ? { number: m.number, token: m.token, first: m.first, email: m.email, active: m.active, expires: m.expires } : null };
      }
      case 'setting/get':
        return { value: this.setting(String(b.key), null) };
      case 'setting/set':
        this.set(String(b.key), b.value);
        return { ok: true };
    }
    return undefined;
  }
}
