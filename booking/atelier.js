/**
 * The workshop's space (docs/ATELIER.md): /atelier, on the booking server.
 *
 *   /atelier                 Accueil: the month in figures, the next appointments, the promotion
 *   /atelier/rdv             the appointments: links waiting for payment, to come, past
 *   /atelier/rdv/nouveau     an appointment taken on the phone: client, services, slot, payment
 *                            link (Stripe) e-mailed; /atelier/rdv/lien/<n> its page (copy, SMS,
 *                            WhatsApp, cancel); /atelier/creneaux the free slots of a day
 *   /atelier/clients         the client file: search, card of each client, add, edit, delete,
 *                            export for Excel (/atelier/clients.csv)
 *   /atelier/codes           the band of the site, the promotion codes, the referral codes
 *   /atelier/premium         the gift cards (sold, spent, sent) and SOLAR CAR Premium: members,
 *                            levels and gifts to hand over, an offer e-mailed to the members
 *   /atelier/plus            the other places, and the settings (delays of the quotes)
 *   /atelier/live            JSON for the page open on a screen (badges, what just happened)
 *   /atelier/stats           → the statistics page; /atelier/fiche → the Google profile robot
 *
 * Sign-in: a 6-digit code e-mailed to the workshop (ATELIER_EMAILS, else NOTIFY_TO), valid
 * 10 minutes; then a session cookie signed with ATELIER_SECRET, for 30 days on that device. No
 * password to remember. Every change is a form sent to this server (same origin only); one script
 * of this server (booking/atelier-look.js) draws the garage and keeps the pages live, and the
 * pages work without it.
 */
// the QR code of the client app (made by scripts/appli-assets.mjs)
import APPLI_QR from './assets/appli-qr.js';
import { AUTO as PUSH_AUTO, autoSettings as pushAutoSettings, pushQueue, pushTick, daytime } from './appli-push.js';
import { referralCode, bookingRules as R, codeServices, formatEuros, formatDuration, quote, withDiscount, withExtra, discountFor, manualDiscount, bookableVehicles, tintFormulas, lightsBooking, atelierExtras, windshieldMinutes, CANALS, CANAL_NAMES, canalSource, canalLead, tpeAmount, quoteDeposit, rearWindows, holdsRearWindow, atelierCatalogue, discountLines } from '../content/booking.js';
import { tint, tintOnQuote, tintFilm, lights } from '../content/pricing.js';
import { shapeOf } from '../src/js/voiture-liste.js';
// the appointments taken by the workshop (used at request time only: worker.js imports this module)
import { atelierBooking, quoteLines, atelierSlots, atelierCancel, atelierLinkMail, atelierLinkRestore, linkInAgenda, campaignSendNow, atelierBookingChange, atelierBookingNotify, atelierLinkCanal, DROP_OFF, refreshEvent, atelierMove, atelierCancelBooking, atelierStage, atelierPay, atelierReview, quoteFreeSlots, PAID_HOW, updateKey, editText, transferRef, atelierTransferReceived, atelierChequeDelay } from './worker.js';
import { depositPdf, certificatePdf, lightsCertificatePdf, headlightsCertificatePdf, HEADLIGHT_PLACES, HEADLIGHT_YEARS, warrantyEnd, WINDSHIELD, WINDSHIELD_ORDER, SHADES, GROUPS, IRIS, vltOf, conformity, measureOf, withCert, certClient, cardOf, poseDay, GLAZING_WAIVER, LIGHTS_WAIVER, LIGHT_PLACES, LIGHT_SHADES, LIGHT_FILMS, CHECKS, shadeText } from './rdv-docs.js';
import { glazing } from '../content/regulation.js';
import { giftCard as G, premium as P, offerEuros, giftTimeText } from '../content/offers.js';
import { WRITE_MODELS, signOff, writeButton, WRITE_MAX, GMAIL_BLOCKED, sizeText } from './write.js';
import { business as B } from '../content/site.js';
import { CHEQUE, chequeDeadline, chequeTimes, dayWords, whenWords, premier } from './cheque.js';
import { report, totalsOf } from './stats.js';
import { db, referralFor, redeemReferral, checkCode, dayStart, atelierFetch, QUOTE_STATUS, hasPlan } from './store.js';
import { FIELDS as IMPORT_FIELDS } from './client-import.js';
import { devisPdf, plusMonths } from './devis.js';
import { SLOTS, PER_DAY, FORMATS, STATUSES, CATEGORIES, IDEAS, TRENDS, SHOTS } from '../content/social.js';
import { gmailReady, gmailState, gmailSync, consentUrl, callback as gmailCallback, disconnect as gmailDisconnect } from './gmail.js';
import { bookedEvents, listEvents, insertEvent, getEvent, patchEvent, deleteEvent, driveFiles, serviceEmail } from './google.js';
import { publishPhoto } from './fiche-google.js';
import { calEvents } from './calendar-cache.js';
import { getSession, getBalance, getBalanceTransactions, getPayouts, getAccount, instantPayout } from './stripe.js';
import { rich, sendRdvDocuments, send, sendTransferAsk, sendChequeAsk, ibanText, sendBookingMails, sendPaymentLink, sendDepositLater, sendMeetingConfirmation, sendToClient, shell as mailShell, sendBookingUpdate, sendGiftBuyer, sendGiftRecipient, sendPremiumWelcome, sendMembersOffer, slotText, sendCheckIn, campaignMail, sendCampaignBatch, niceName } from './mail.js';
import { campaignRules as CR } from '../content/campaigns.js';
import { utcToZoned, addDays, zonedToUtc, jobSpan } from './schedule.js';
import { siteThemes } from '../content/themes.js';
import { CSS, JS, CSS_V, JS_V, EARLY_JS, EARLY_V } from './atelier-look.js';
import { notify, vapidKeys, SW } from './push.js';
import { gestionPages } from './gestion-page.js';
import { lastDayPages } from './dernier-jour-page.js';
import { codeAmount, codeKept, codeLabel, codeNone, lineKind } from './codes.js';
import { proSheetPdf, PRO_TERMS, SHEETS } from './pro-sheet.js';
import { agreementHtml, inviteToken } from './pro-space.js';
import { draftOn, writeDraft, checkDraftKey, SYSTEM_REPLY } from './redaction.js';
import { withKeys, keysState, saveKey, abbyMe, abbyContact, abbyDraft, abbyFinalize, abbyPaid, abbyPdf, abbyProducts, abbyDescribe, abbyEstimate, abbyFinalizeDoc, abbyDoc, abbyDelete, abbyInvoiceState } from './abby.js';

const COOKIE = 'sc37_atelier';
const SESSION_DAYS = 30;
const DAY = 86400000;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const eur = (n) => formatEuros(Math.round((Number(n) || 0) * 100) / 100);
const paris = (ms) => utcToZoned(ms, R.timeZone);
const dayLabel = (date, opts = { weekday: 'short', day: 'numeric', month: 'short' }) => premier(new Intl.DateTimeFormat('fr-FR', { ...opts, timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`)));
const dateOf = (ms) => (ms ? premier(new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: R.timeZone }).format(new Date(ms))) : '—');
const hour = (t) => String(t || '').replace(/^0/, '').replace(':', ' h ');
const name = (c) => [c.first, c.last].filter(Boolean).join(' ') || c.email || 'Client';
const tel = (p) => String(p || '').replace(/[^\d+]/g, '');
const cap = (s) => String(s).charAt(0).toUpperCase() + String(s).slice(1);
const HEADERS = {
  'content-type': 'text/html; charset=utf-8',
  'cache-control': 'no-store',
  'x-robots-tag': 'noindex, nofollow',
  // same-origin, not no-referrer: with no-referrer the browser sends « Origin: null » with the
  // forms, which the origin check below would refuse
  'referrer-policy': 'same-origin',
  'x-content-type-options': 'nosniff',
  // always HTTPS for this address, even typed without it (a hostile Wi-Fi cannot show a fake page)
  'strict-transport-security': 'max-age=31536000',
  // one script, from this server (booking/atelier-look.js): the garage, the live updates
  // (frame-src 'self': the preview of a certificate shows the space's own PDF; on every page, since
  // a page brought without reloading keeps the rules of the first one loaded)
  'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://recherche-entreprises.api.gouv.fr; manifest-src 'self'; frame-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
};

/** the looks of a band (src/styles/main.css, .promo-band--…) */
const THEMES = { classique: 'Classique (noir et or)', noel: 'Noël (rouge, neige)', 'nouvel-an': 'Nouvel An (noir et or, étincelles)', neon: 'Néon (coucher de soleil)' };
const bandState = (x, now) => (!x.active ? '<span class="tag tag--off">en pause</span>' : now < x.starts ? '<span class="tag tag--gold">programmé</span>' : now > x.expires ? '<span class="tag tag--off">terminé</span>' : '<span class="tag tag--ok">affiché</span>');
/** the public site (the preview until the site is on solarcar37.fr) */
const siteUrl = (env) => String(env.SITE_URL || B.siteUrl).replace(/\/$/, '');

// ---------------------------------------------------------------- signing
const enc = new TextEncoder();
async function hmac(secret, text) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(text)));
  return [...sig].map((b) => b.toString(16).padStart(2, '0')).join('');
}
function same(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
/** the session of this browser: its device (signed in the cookie), still allowed in the database
 *  (« Déconnecter » on the security page ends it at once); the device's id, or '' */
/** the device of a valid session ('' otherwise); `badge` (an object): given the count of the
 *  « Devis » tab, read in the same journey to the database */
async function sessionOk(req, env, now, badge) {
  const m = (req.headers.get('cookie') || '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=(\\d+)\\.([0-9a-f]{32})\\.([0-9a-f]{64})`));
  if (!m || Number(m[1]) < now) return '';
  if (!same(m[3], await hmac(env.ATELIER_SECRET, `session:${m[1]}:${m[2]}`))) return '';
  const who = visitor(req);
  const r = await db(env, 'device/check', { id: m[2], now, ip: who.ip, place: who.place, badge: !!badge });
  if (badge && r.ok) badge.n = r.n;
  return r.ok ? m[2] : '';
}
async function sessionCookie(env, now, device) {
  const exp = now + SESSION_DAYS * DAY;
  return `${COOKIE}=${exp}.${device}.${await hmac(env.ATELIER_SECRET, `session:${exp}:${device}`)}; Path=/; Max-Age=${SESSION_DAYS * 86400}; HttpOnly; Secure; SameSite=Strict`;
}
/** who is at the door: the device (« iPhone · Safari »), the place and the operator (Cloudflare's
 *  guess from the address, approximate), the IP address */
function uaLabel(ua) {
  const u = String(ua || '');
  const os = /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) ? 'iPad' : /Android/.test(u) ? (/Mobile/.test(u) ? 'Android (téléphone)' : 'Android (tablette)') : /Windows/.test(u) ? 'Windows' : /Macintosh|Mac OS X/.test(u) ? 'Mac' : /CrOS/.test(u) ? 'Chromebook' : /Linux/.test(u) ? 'Linux' : 'Appareil inconnu';
  const br = /curl|python|wget|node-fetch|undici|Go-http|okhttp|java\//i.test(u) || !u ? 'programme automatique' : /EdgA?\/|EdgiOS/.test(u) ? 'Edge' : /SamsungBrowser/.test(u) ? 'Samsung Internet' : /OPR\/|Opera/.test(u) ? 'Opera' : /Firefox|FxiOS/.test(u) ? 'Firefox' : /CriOS|Chrome\//.test(u) ? 'Chrome' : /Safari\//.test(u) ? 'Safari' : 'navigateur inconnu';
  return `${os} · ${br}`;
}
function visitor(req) {
  const cf = req.cf || {};
  const where = [cf.city, cf.region, cf.country].filter(Boolean).join(', ');
  return {
    ip: req.headers.get('cf-connecting-ip') || req.headers.get('x-real-ip') || '',
    place: [where, cf.asOrganization].filter(Boolean).join(' · '),
    label: uaLabel(req.headers.get('user-agent')),
    ua: String(req.headers.get('user-agent') || '').slice(0, 300),
  };
}
const whenLong = (ms) => premier(new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: R.timeZone }).format(new Date(ms))).replace(':', ' h ');
/** the facts of an attempt, for an alert: device, place, operator, IP, time */
const visitorRows = (who, now) => [
  ['Appareil', who.label],
  ['Lieu (approximatif)', who.place || 'inconnu'],
  ['Adresse IP', who.ip || 'inconnue'],
  ['Heure', whenLong(now)],
];
/** an alert about the space: a push to the phones, an e-mail to the workshop (unless told not to) */
async function securityAlert(env, now, { title, lead, who, mail = true }) {
  await notify(env, { title, body: `${who.label} — ${who.place || 'lieu inconnu'} — IP ${who.ip || '?'}`, url: '/atelier/securite', tag: `secu-${now}` }, now).catch(() => {});
  const to = (env.ATELIER_EMAILS || env.NOTIFY_TO || '').split(',').map((x) => x.trim()).filter(Boolean);
  if (!mail || !to.length || !env.RESEND_API_KEY) return;
  const rows = visitorRows(who, now);
  const url = `${String(env.ATELIER_URL || 'https://atelier.solarcar37.fr').replace(/\/$/, '')}/atelier/securite`;
  await send(env, {
    to,
    subject: title,
    html: mailShell(title, `<p style="margin:0 0 14px;font-size:15px;line-height:1.5;color:#111">${esc(lead)}</p><table role="presentation" cellpadding="0" cellspacing="0" style="font-size:14px;margin:0 0 16px">${rows.map(([k, v]) => `<tr><td style="padding:4px 14px 4px 0;color:#6b6b6b;white-space:nowrap">${esc(k)}</td><td style="padding:4px 0;color:#111"><b>${esc(v)}</b></td></tr>`).join('')}</table><p style="margin:0 0 16px;font-size:14px;line-height:1.5;color:#111">Ce n’est pas vous ? Personne ne peut entrer sans le code envoyé à cette adresse : ne le donnez à personne. Depuis la page Sécurité, vous voyez les appareils connectés et vous pouvez les déconnecter.</p><p style="margin:0"><a href="${esc(url)}" style="display:inline-block;background:#0b0c0f;color:#e9cd82;text-decoration:none;font-weight:700;padding:12px 20px;border-radius:999px">Ouvrir la page Sécurité</a></p>`),
    text: `${lead}\n\n${rows.map(([k, v]) => `${k} : ${v}`).join('\n')}\n\nCe n’est pas vous ? Personne ne peut entrer sans le code envoyé à cette adresse. Page Sécurité : ${url}\n`,
  }).catch((err) => console.error('[secu] alert', err.message));
}
const redirect = (to, extra = {}) => new Response(null, { status: 303, headers: { location: to, 'cache-control': 'no-store', ...extra } });
/** back to a page with its message (?ok=, ?err=), before its anchor (#cadeaux) */
const back = (path, q) => {
  const [where, anchor] = String(path).split('#');
  // (a page with its own query, « /atelier/devis?statut=relancer »: the message added to it)
  return redirect(`${where}${q ? `${where.includes('?') ? '&' : '?'}${new URLSearchParams(q)}` : ''}${anchor ? `#${anchor}` : ''}`);
};

// ---------------------------------------------------------------- the page around
/** stroke icons (24 × 24), drawn like the site's */
const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 4.6a3.3 3.3 0 0 1 0 6.6M18 14.6c2 .7 3.2 2.5 3.5 5.4"/>',
  tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 12.5h18"/>',
  chart: '<path d="M4 20V11M10 20V5M16 20v-7M2 20h20"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  out: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/>',
  send: '<path d="M4 12 20 4l-6 16-3-7z"/><path d="m11 13 3-3"/>',
  clip: '<path d="M20 11.5 12 19.5a5 5 0 0 1-7-7l8-8a3.5 3.5 0 0 1 5 5l-8 8a2 2 0 0 1-3-3l7.5-7.5"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  file: '<path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.4 4.2-6.5 8-6.5s7 2.1 8 6.5"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff: '<path d="M3 3l18 18M10.6 6.1A9.6 9.6 0 0 1 12 6c6 0 9.5 6 9.5 6a16 16 0 0 1-2.9 3.6M6.6 7.2C4 9 2.5 12 2.5 12S6 18.5 12 18.5c1.8 0 3.3-.5 4.6-1.2M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  screen: '<rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M8.5 20h7M12 16.5V20"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/>',
  car: '<path d="M4 16v-3.5l2-5h12l2 5V16M4 16h16M4 16v2.5h3V16M17 16v2.5h3V16"/><circle cx="7.5" cy="13" r=".8"/><circle cx="16.5" cy="13" r=".8"/>',
  camera: '<path d="M4 8h3l2-2.5h6L17 8h3v11H4z"/><circle cx="12" cy="13.2" r="3.6"/>',
  doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
  euro: '<path d="M17 6.5A6.5 6.5 0 1 0 17 17.5M4.5 10.5h9M4.5 13.5h9"/>',
  star: '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>',
  inbox: '<path d="M3 13l3-8h12l3 8v6H3z"/><path d="M3 13h5l1.5 2.5h5L16 13h5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.7 2.7L16.5 9"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="m16 10.5 5-3v9l-5-3"/>',
  insta: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="3.8"/><circle cx="17.1" cy="6.9" r=".5"/>',
  fb: '<path d="M14.5 21v-7.2h2.6l.4-3h-3V8.9c0-.9.3-1.5 1.5-1.5h1.6V4.7a20 20 0 0 0-2.4-.1c-2.4 0-4 1.4-4 4.1v2.1H8.5v3h2.7V21"/>',
  tiktok: '<path d="M13.5 3.5v11.2a3.3 3.3 0 1 1-3.3-3.3"/><path d="M13.5 3.5c.4 2.5 2.1 4.2 4.8 4.5"/>',
  dots: '<circle cx="6" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="18" cy="12" r="1.2"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v2.6M12 18.9v2.6M4.6 4.6l1.9 1.9M17.5 17.5l1.9 1.9M2.5 12h2.6M18.9 12h2.6M4.6 19.4l1.9-1.9M17.5 6.5l1.9-1.9"/>',
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
  card: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6.5 15h4"/>',
  download: '<path d="M12 4v11M7 10.5l5 5 5-5M4 20h16"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  edit: '<path d="M4 20h4L19.5 8.5l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  mobile: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>',
  layers: '<path d="m12 3.5 9 5-9 5-9-5z"/><path d="m3.5 12.7 8.5 4.8 8.5-4.8M3.5 16.7 12 21.5l8.5-4.8"/>',
  drop: '<path d="M12 3.5c3.6 4.2 5.8 7.2 5.8 10.2a5.8 5.8 0 0 1-11.6 0C6.2 10.7 8.4 7.7 12 3.5z"/>',
  tool: '<path d="M20 6.5a4.8 4.8 0 0 1-6.5 5.7L7 18.7a2 2 0 0 1-2.8-2.8l6.5-6.5A4.8 4.8 0 0 1 16.5 3l-2.8 2.8 3.3 3.3z"/>',
  shield: '<path d="M12 3 4.5 6v5.5c0 4.6 3.1 7.7 7.5 9.5 4.4-1.8 7.5-4.9 7.5-9.5V6z"/><path d="m9 12 2.2 2.2L15.2 10"/>',
  gauge: '<path d="M4.2 18a9 9 0 1 1 15.6 0"/><path d="m12 13.5 4-5"/><circle cx="12" cy="13.5" r="1.4"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".6"/>',
  gift: '<rect x="3.5" y="8.5" width="17" height="4" rx="1"/><path d="M5 12.5V21h14v-8.5M12 8.5V21M12 8.5C10 4 6 4.5 6.8 7.2 7.3 8.6 12 8.5 12 8.5zM12 8.5c2-4.5 6-4 5.2-1.3-.5 1.4-5.2 1.3-5.2 1.3z"/>',
};
const ico = (k) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONS[k] || ''}</svg>`;
/** the rail of a wide screen: [address, label, icon, short label (dock)]; '' = a line between */
const TABS = [
  ['/atelier', 'Accueil', 'home', 'Accueil'],
  ['/atelier/ecran', 'Tableau de bord', 'screen', 'Bureau'],
  ['/atelier/agenda', 'Agenda', 'cal', 'Agenda'],
  ['/atelier/devis', 'Devis', 'chat', 'Devis'],
  ['/atelier/rdv', 'Rendez-vous', 'cal', 'RDV'],
  ['/atelier/factures', 'Factures', 'doc', 'Factures'],
  ['/atelier/clients', 'Clients', 'users', 'Clients'],
  ['/atelier/appli', 'Appli clients', 'mobile', 'Appli'],
  ['/atelier/pros', 'Pros', 'briefcase', 'Pros'],
  ['/atelier/gestion', 'Ma société', 'gauge', 'Société'],
  '',
  ['/atelier/codes', 'Codes et promos', 'tag', 'Promos'],
  ['/atelier/campagnes', 'Campagnes e-mail', 'mail', 'Campagnes'],
  ['/atelier/premium', 'Cartes & Premium', 'gift', 'Premium'],
  ['/atelier/reseaux', 'Réseaux sociaux', 'video', 'Réseaux'],
  ['/atelier/stats', 'Statistiques', 'chart', 'Stats'],
  ['/atelier/fiche', 'Fiche Google', 'pin', 'Fiche'],
  ['/atelier/plus', 'Plus d’outils', 'grid', 'Plus'],
];
/** the dock of a phone: the four places of every day, and « Plus » for the rest */
const DOCK = [...TABS.filter((t) => t && ['/atelier', '/atelier/ecran', '/atelier/devis', '/atelier/rdv'].includes(t[0])), ['/atelier/plus', 'Plus', 'grid', 'Plus']];
// (the dock: Accueil, Bureau (the office screen, the day), Devis, RDV, Plus)
/** the pages of « Ma société » (booking/gestion-page.js) */
const SOCIETE = ['/atelier/gestion', '/atelier/depenses', '/atelier/previsionnel', '/atelier/urssaf', '/atelier/echeances', '/atelier/stock', '/atelier/relances', '/atelier/recettes'];
const UNDER_PLUS = new Set([...SOCIETE, '/atelier/dernier-jour', '/atelier/appli', '/atelier/factures', '/atelier/campagnes', '/atelier/connexions', '/atelier/securite', '/atelier/reseaux', '/atelier/recettes', '/atelier/stripe', '/atelier/clients', '/atelier/pros', '/atelier/codes', '/atelier/premium', '/atelier/stats', '/atelier/fiche', '/atelier/plus', '/atelier/recherche']);
/** « + Nouveau »: what is made most often */
const NEW = [
  ['/atelier/rdv/nouveau', 'cal', 'Nouveau rendez-vous', 'Téléphone, e-mail ou atelier : créneau, acompte'],
  ['/atelier/devis/nouveau', 'doc', 'Nouveau devis', 'Rédigé ici, en PDF, envoyé au client'],
  ['/atelier/clients/nouveau', 'user', 'Nouveau client', 'Venu par téléphone ou à l’atelier'],
  ['/atelier/rencontre', 'chat', 'RDV sans prestation', 'Une discussion, un projet : bloqué dans l’agenda'],
  ['/atelier/depot', 'car', 'Dépôt de véhicule', 'Noté dans l’agenda sans bloquer de créneau'],
  ['/atelier/factures/nouvelle', 'doc', 'Nouvelle facture', 'Sans RDV : rédigée ici, faite dans Abby'],
  ['/atelier/depenses#ajouter', 'euro', 'Nouvelle dépense', 'Une ligne ou la photo du ticket'],
  ['/atelier/reseaux/contenu/nouveau', 'video', 'Idée de vidéo', 'Dans le calendrier des réseaux'],
];
/** the site's seasonal look of the day (content/themes.js): the garage's tubes take its colours */
const season = (now) => {
  const day = paris(now).date;
  return siteThemes.find((t) => day >= t.starts && day <= t.ends)?.id || '';
};
const BACKDROP = '<div class="amb" aria-hidden="true"><div class="amb__haze"></div><div class="amb__sweep"></div><div class="amb__veil"></div></div>';
const HEAD = (title, now = Date.now()) => `<!doctype html><html lang="fr"${season(now) ? ` data-saison="${season(now)}"` : ''}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex">
<title>${esc(title)} — Atelier ${esc(B.name)}</title><link rel="manifest" href="/atelier/manifest.webmanifest"><link rel="icon" type="image/png" href="/atelier/icone-180.png?v=2"><link rel="apple-touch-icon" href="/atelier/icone-180.png?v=2"><meta name="theme-color" content="#050608"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="Atelier">
<link rel="preload" href="/stats/f/geist.woff2" as="font" type="font/woff2" crossorigin><script src="/atelier/discret.js?v=${EARLY_V}"></script><link rel="stylesheet" href="/atelier/app.css?v=${CSS_V}"><script src="/atelier/app.js?v=${JS_V}" defer></script></head>`;

/**
 * A page of the space. opts.refresh: redrawn by itself when something changes (the home, the
 * list of the quotes); every page signed in keeps its badges live.
 */
/** « Masquer les chiffres »: every amount in euros replaced by ••• on this device (clients around) */
const EYE = `<button type="button" class="eyebtn" data-discret aria-pressed="false" aria-label="Masquer les chiffres" title="Masquer les chiffres">${ico('eye')}${ico('eyeoff')}</button>`;

function page(title, active, body, url, opts = {}) {
  const badge = Number(url?.badge) || 0;
  const now = opts.now || Date.now();
  const badgeHtml = `<span class="badge" data-badge${badge ? ` aria-label="${badge} à traiter"` : ' hidden'}>${badge}</span>`;
  const current = (href) => href === active || (href === '/atelier/gestion' && SOCIETE.includes(active)) || (href === '/atelier/plus' && UNDER_PLUS.has(active) && !SOCIETE.includes(active) && !TABS.some((t) => t && t[0] === active && t[0] !== '/atelier/plus'));
  const link = ([href, label, icon, short], dock) => `<a href="${href}"${(dock ? href === active || (href === '/atelier/plus' && UNDER_PLUS.has(active)) : current(href)) ? ' aria-current="page"' : ''}>${ico(icon)}<span>${dock ? short : label}</span>${href === '/atelier/devis' ? badgeHtml : ''}</a>`;
  const ok = url?.searchParams.get('ok');
  const err = url?.searchParams.get('err');
  const liveLabel = '<span class="live" data-live-label><i></i><span>En direct</span></span>';
  const newMenu = (where) => `<details class="pop"><summary class="newbtn" aria-label="Nouveau">${ico('plus')}<span>Nouveau</span></summary><div class="pop__menu" role="menu">${NEW.map(([href, icon, label, hint]) => `<a href="${href}" role="menuitem">${ico(icon)}<span>${esc(label)}<small>${esc(hint)}</small></span></a>`).join('')}<a class="pop__all" href="/atelier/plus" role="menuitem">${ico('grid')}<span>Tout le reste<small>Pro, codes, cartes cadeaux, Premium, exports…</small></span></a></div></details>`;
  const signed = !!active;
  return new Response(
    `${HEAD(title, now)}<body${signed ? ' data-live' : ''}${opts.refresh ? ' data-refresh' : ''}${opts.screen ? ' data-screen' : ''}>${BACKDROP}
<div class="shell">${
      signed
        ? `<aside class="rail"><a class="brand" href="/atelier" aria-label="Accueil de l’espace atelier"><img src="/atelier/logo.webp" alt="SOLAR CAR" width="400" height="154"><span class="brand__tag">Atelier</span></a>
<button type="button" class="eyebtn eyebtn--wide" data-discret aria-pressed="false">${ico('eye')}${ico('eyeoff')}<span class="eyebtn__off">Masquer les chiffres</span><span class="eyebtn__on">Afficher les chiffres</span></button>
<a class="railsearch" href="/atelier/recherche" data-searchkey>${ico('search')}<span>Rechercher</span><kbd>/</kbd></a>
<nav class="nav" aria-label="Espace atelier">${TABS.map((t) => (t ? link(t) : '<div class="nav__sep"></div>')).join('')}</nav>
<div class="rail__foot">${newMenu('rail')}${liveLabel}<a class="out" href="/atelier/deconnexion">${ico('out')} Se déconnecter</a></div></aside>`
        : ''
    }
<div>${
      signed
        ? `<header class="top"><a class="brand" href="/atelier" aria-label="Accueil de l’espace atelier"><img src="/atelier/logo.webp" alt="SOLAR CAR" width="400" height="154"><span class="brand__tag">Atelier</span></a>${liveLabel}${EYE}<a class="topsearch" href="/atelier/recherche" aria-label="Rechercher">${ico('search')}</a>${newMenu('top')}</header>`
        : ''
    }
<main>${ok ? `<p class="msg msg--ok" role="status">${ico('check')}${esc(ok)}</p>` : ''}${err ? `<p class="msg msg--err" role="alert">${esc(err)}</p>` : ''}${body}</main></div></div>
${signed ? `<nav class="dock" aria-label="Espace atelier">${DOCK.map((t) => link(t, true)).join('')}</nav>` : ''}</body></html>`,
    { headers: HEADERS }
  );
}

// ---------------------------------------------------------------- sign-in
function loginPage(url, sent) {
  const err = url.searchParams.get('err');
  return new Response(
    `${HEAD('Connexion')}<body>${BACKDROP}<main class="login"><div class="card login__card">
<img class="login__logo" src="/atelier/logo.webp" alt="SOLAR CAR" width="400" height="154"><h1>Espace <em>atelier</em></h1>
${err ? `<p class="msg msg--err" role="alert">${esc(err)}</p>` : ''}
${
  sent
    ? `<p class="lead">Un code à 6 chiffres vient de partir par e-mail à l’atelier. Il est valable 10 minutes.</p>
<form method="post" action="/atelier/connexion"><label for="code">Code reçu</label><input id="code" name="code" inputmode="numeric" autocomplete="one-time-code" pattern="\\d{6}" maxlength="6" required autofocus style="font:600 24px/1.2 'Geist Mono',monospace;letter-spacing:.35em;text-align:center"><button style="width:100%">Se connecter</button></form>
<form method="post" action="/atelier/connexion/code" style="margin-top:12px;text-align:center"><button class="ghost small">Renvoyer un code</button></form>`
    : `<p class="lead">Pas de mot de passe : un code de connexion part par e-mail à l’atelier. Vous restez ensuite connecté ${SESSION_DAYS} jours sur cet appareil.</p>
<form method="post" action="/atelier/connexion/code"><button style="width:100%">${ico('mail')} Recevoir mon code par e-mail</button></form>`
}</div></main></body></html>`,
    { headers: HEADERS }
  );
}

async function sendLoginCode(env, now, who = { label: '', place: '', ip: '' }) {
  const to = (env.ATELIER_EMAILS || env.NOTIFY_TO || '').split(',').map((x) => x.trim()).filter(Boolean);
  if (!to.length || !env.RESEND_API_KEY) return { ok: false, error: 'Envoi d’e-mail non configuré.' };
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0');
  const r = await db(env, 'login/new', { now, hash: await hmac(env.ATELIER_SECRET, `login:${code}`) });
  await db(env, 'login/event', { now, kind: r.ok ? 'code' : 'refus', ...who }).catch(() => {});
  if (!r.ok) return r;
  // the code's e-mail says who asked for it: it is the alert of an attempt too
  const asker = `<table role="presentation" cellpadding="0" cellspacing="0" style="font-size:13px;margin:0 0 14px">${visitorRows(who, now).map(([k, v]) => `<tr><td style="padding:3px 12px 3px 0;color:#6b6b6b;white-space:nowrap">${esc(k)}</td><td style="padding:3px 0;color:#111">${esc(v)}</td></tr>`).join('')}</table><p style="margin:0 0 14px;font-size:13px;line-height:1.5;color:#6b6b6b">Demandé depuis cet appareil. Ce n’est pas vous ? Ne donnez ce code à personne : sans lui, personne n’entre.</p>`;
  await send(env, {
    to,
    subject: `Code de connexion à l’espace atelier : ${code}`,
    html: mailShell('Connexion à l’espace atelier', `<p style="margin:0 0 12px;font-size:15px;color:#111">Votre code, valable 10 minutes :</p><p style="margin:0 0 16px;font:800 32px/1.2 'Courier New',monospace;letter-spacing:.2em;color:#111">${code}</p>${asker}<p style="margin:0;font-size:13px;color:#6b6b6b">Vous n’avez pas demandé ce code ? Ignorez cet e-mail : personne ne peut se connecter sans lui.</p>`),
  });
  return { ok: true };
}

// ---------------------------------------------------------------- the routes
/** the logo and the app icons (booking/brand.js): public images, served on both addresses */
export const BRAND_ASSET = /^\/atelier\/(logo\.webp|logo\.png|logo-mail\.png|logo-sombre\.png|icone-512\.png|icone-180\.png)$/;

export async function atelier(req, env, url, now) {
  const path = url.pathname.replace(/\/+$/, '') || '/atelier';
  if (path === '/atelier/manifest.webmanifest')
    return new Response(JSON.stringify({ name: `Atelier ${B.name}`, short_name: 'Atelier', start_url: '/atelier', scope: '/atelier', display: 'standalone', background_color: '#050608', theme_color: '#050608', icons: [{ src: '/atelier/icone-512.png?v=2', sizes: '512x512', type: 'image/png', purpose: 'any' }, { src: '/atelier/icone-512.png?v=2', sizes: '512x512', type: 'image/png', purpose: 'maskable' }, { src: '/atelier/icone-180.png?v=2', sizes: '180x180', type: 'image/png', purpose: 'any' }] }), { headers: { 'content-type': 'application/manifest+json', 'cache-control': 'public, max-age=86400' } });
  // the logo and the app icon (booking/brand.js)
  const asset = path.match(BRAND_ASSET);
  if (asset) {
    const { BRAND } = await import('./brand.js');
    const [data, type] = BRAND[asset[1]];
    return new Response(data, { headers: { 'content-type': type, 'cache-control': 'public, max-age=604800' } });
  }
  // the look: one style sheet, one script (their address carries their fingerprint)
  if (path === '/atelier/app.css') return new Response(CSS, { headers: { 'content-type': 'text/css; charset=utf-8', 'cache-control': 'public, max-age=31536000, immutable' } });
  if (path === '/atelier/discret.js') return new Response(EARLY_JS, { headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' } });
  if (path === '/atelier/app.js') return new Response(JS, { headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' } });
  // the service worker of the notifications (booking/push.js), at the root of the space
  if (path === '/atelier/sw.js') return new Response(SW, { headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' } });
  if (path === '/atelier/icone.svg')
    return new Response('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="#0b0c0f"/><rect x="24" y="24" width="464" height="464" rx="92" fill="none" stroke="#e9cd82" stroke-width="10"/><text x="256" y="300" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="170" font-weight="800" fill="#e9cd82" letter-spacing="8">SC</text><text x="256" y="390" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="64" font-weight="700" fill="#f2efe8" letter-spacing="10">37</text></svg>', { headers: { 'content-type': 'image/svg+xml', 'cache-control': 'public, max-age=86400' } });
  if (!env.ATELIER || !env.ATELIER_SECRET) return new Response('Espace atelier pas encore activé (ATELIER, ATELIER_SECRET).', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  // forms: from these pages only
  if (req.method === 'POST') {
    const origin = req.headers.get('origin');
    if (origin && origin !== url.origin) return new Response('Origine refusée', { status: 403 });
  }

  if (path === '/atelier/connexion' && req.method === 'GET') return loginPage(url, url.searchParams.has('envoye'));
  if (path === '/atelier/connexion/code' && req.method === 'POST') {
    const r = await sendLoginCode(env, now, visitor(req)).catch((err) => ({ ok: false, error: `Envoi impossible : ${err.message}` }));
    return r.ok ? back('/atelier/connexion', { envoye: '1' }) : back('/atelier/connexion', { err: r.error });
  }
  if (path === '/atelier/connexion' && req.method === 'POST') {
    const f = await req.formData();
    const code = String(f.get('code') || '').replace(/\D/g, '');
    const r = code.length === 6 ? await db(env, 'login/check', { now, hash: await hmac(env.ATELIER_SECRET, `login:${code}`) }) : { ok: false, error: 'Le code fait 6 chiffres.' };
    const who = visitor(req);
    if (!r.ok) {
      if (code.length === 6 && r.error !== 'Code expiré : demandez-en un nouveau.') {
        const kind = r.alert ? 'blocage' : r.error === 'Code incorrect.' ? 'faux' : 'refus';
        const ev = await db(env, 'login/event', { now, kind, ...who }).catch(() => ({ mail: false }));
        if (kind === 'blocage') await securityAlert(env, now, { title: 'Connexion à l’espace atelier bloquée 24 h', lead: '10 codes faux ont été tapés aujourd’hui : la connexion est bloquée pendant 24 h par sécurité. Vos appareils déjà connectés restent connectés. Le dernier essai venait de :', who });
        else if (kind === 'faux') await securityAlert(env, now, { title: 'Code faux tapé sur l’espace atelier', lead: 'Quelqu’un vient de taper un code faux sur la page de connexion de l’espace atelier, depuis :', who, mail: ev.mail });
      }
      return back('/atelier/connexion', { envoye: '1', err: r.error });
    }
    const dev = await db(env, 'device/add', { now, ...who });
    await db(env, 'login/event', { now, kind: 'connexion', device: dev.id, ...who }).catch(() => {});
    await securityAlert(env, now, dev.known ? { title: 'Connexion à l’espace atelier', lead: 'Une connexion à l’espace atelier vient d’avoir lieu, depuis un appareil déjà connu :', who, mail: false } : { title: `Nouvel appareil connecté à l’espace atelier : ${who.label}`, lead: 'Un nouvel appareil vient de se connecter à l’espace atelier :', who });
    return redirect('/atelier', { 'set-cookie': await sessionCookie(env, now, dev.id) });
  }
  if (path === '/atelier/deconnexion') {
    const m = (req.headers.get('cookie') || '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=(\\d+)\\.([0-9a-f]{32})\\.([0-9a-f]{64})`));
    if (m && same(m[3], await hmac(env.ATELIER_SECRET, `session:${m[1]}:${m[2]}`))) await db(env, 'device/revoke', { id: m[2] });
    return redirect('/atelier/connexion', { 'set-cookie': `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict` });
  }

  // Google's answer to « Connecter Gmail »: checked by its signed state (the browser comes back from
  // Google without the session cookie, kept « Strict »), then a page that goes on to the space
  if (path === '/atelier/gmail/retour' && req.method === 'GET') {
    const r = gmailReady(env) ? await gmailCallback(env, url, now) : { ok: false, error: 'Connexion Gmail pas encore configurée.' };
    const to = `/atelier/devis?${new URLSearchParams(r.ok ? { ok: `Gmail connecté${r.email ? ` (${r.email})` : ''} : vos échanges avec les clients arrivent dans les devis.` } : { err: r.error })}`;
    return new Response(`<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0; url=${esc(to)}"><title>Gmail</title><p style="font-family:system-ui;padding:24px"><a href="${esc(to)}">Continuer vers l’espace atelier</a></p>`, { headers: HEADERS });
  }

  // (the live updates are told plainly: the page then says « Session expirée »)
  // the live updates, every half minute on each screen: the session and the news asked together
  // (told plainly when the session is over: the page then says « Session expirée »)
  if (path === '/atelier/live' && req.method === 'GET') {
    const [ok, r] = await Promise.all([sessionOk(req, env, now), db(env, 'live', { now, limit: 12 }).catch(() => null)]);
    if (!ok || !r) return new Response(ok ? 'Indisponible.' : 'Session expirée : reconnectez-vous.', { status: ok ? 503 : 401, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
    return new Response(JSON.stringify({ ...r, at: now }), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
  }
  // (a page: the count of the « Devis » tab comes with the session, in one journey)
  const tab = req.method === 'GET' && path !== '/atelier/live' ? {} : null;
  const device = await sessionOk(req, env, now, tab);
  if (!device) return req.method === 'GET' && path !== '/atelier/live' ? redirect('/atelier/connexion') : new Response('Session expirée : reconnectez-vous.', { status: 401, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });

  // Gmail: connect (a link: a form could not lead to Google, the pages only post to themselves),
  // read now, forget
  if (path === '/atelier/gmail/connexion' && req.method === 'GET') return gmailReady(env) ? redirect(await consentUrl(env, url, now)) : back('/atelier/devis', { err: 'Connexion Gmail pas encore configurée (identifiants Google à ajouter au serveur).' });
  if (path === '/atelier/gmail/sync' && req.method === 'POST') {
    const r = await gmailSync(env, now, { force: true });
    return back('/atelier/devis', r.error ? { err: `Gmail : ${r.error}` } : r.off ? { err: 'Gmail n’est pas connecté.' } : { ok: r.imported ? `${r.imported} message${r.imported > 1 ? 's' : ''} de Gmail ajouté${r.imported > 1 ? 's' : ''} aux devis.` : 'Gmail est à jour : aucun nouveau message.' });
  }
  if (path === '/atelier/gmail/deconnexion' && req.method === 'POST') {
    await gmailDisconnect(env);
    return back('/atelier/devis', { ok: 'Gmail déconnecté. (Pour retirer aussi l’accès chez Google : myaccount.google.com → Sécurité → Applications tierces.)' });
  }
  // Gmail is read every minute in the background (booking/worker.js), never by a page (a page
  // waited for it: one journey more to the database, 4 s at worst); « Lire Gmail maintenant » reads
  // it on demand
  // notifications on this device: subscribed, tried, stopped (booking/push.js)
  if (path.startsWith('/atelier/push/') && req.method === 'POST') {
    const b = await req.json().catch(() => ({}));
    const out =
      path === '/atelier/push/abonner'
        ? await db(env, 'push/add', { now, endpoint: b.endpoint, p256dh: b.keys?.p256dh, auth: b.keys?.auth, label: b.label })
        : path === '/atelier/push/test'
          ? { ok: true, sent: await notify(env, { title: 'Notifications activées', body: 'Nouveaux devis, messages des clients, devis acceptés et acomptes payés arriveront ici.', url: '/atelier', tag: 'essai' }, now) }
          : path === '/atelier/push/desabonner'
            ? await db(env, 'push/remove', { endpoint: b.endpoint })
            : { ok: false, error: 'Action inconnue.' };
    return new Response(JSON.stringify(out), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  }
  if (path === '/atelier/reglages' && req.method === 'POST') {
    const f = await req.formData();
    const r = await db(env, 'quotes/delays', { now, set: { remind: String(f.get('relance') ?? ''), close: String(f.get('sans_suite') ?? '') } });
    return back('/atelier/plus', { ok: `Réglages enregistrés : à relancer après ${r.delays.remind} jours, sans suite après ${r.delays.close ? `${r.delays.close} jours` : 'jamais'}.` });
  }

  // the quote discussions; reading one marks it read, before the count of the « Devis » tab
  const dm = path.match(/^\/atelier\/devis\/(\d+)(?:\/(repondre|reponse-redigee|statut|supprimer|rediger|message|creneaux|apercu|apercu-email|pdf|offre|code|relance|refaire))?$/);
  // (the keys of Claude and Abby pasted in « Connexions »: for the quotes written here)
  if (dm && dm[2]) env = await withKeys(env);
  // (a discussion opened: read, then counted, in one journey; else the count came with the session)
  if (dm && req.method === 'GET' && !dm[2]) url.badge = (await Promise.all([db(env, 'quote/seen', { id: Number(dm[1]) }), db(env, 'quotes/badge')]))[1].n;
  else if (req.method === 'GET') url.badge = tab?.n ?? (await db(env, 'quotes/badge')).n;
  if (path === '/atelier/devis' && req.method === 'GET') return quotesPage(env, url, now);
  // a quote written from scratch: the client (found in the file, or new), then the editor
  if (path === '/atelier/devis/nouveau' && req.method === 'GET') return newDevisPage(env, url, now);
  if (path === '/atelier/devis/nouveau' && req.method === 'POST') return newDevisPost(req, env, now);
  if (dm && req.method === 'GET' && !dm[2]) return quotePage(env, url, Number(dm[1]), now);
  if (dm && req.method === 'POST' && dm[2] === 'repondre') return quoteReplyPost(req, env, Number(dm[1]), now);
  // « Rédiger la réponse pour moi » (before any quote): written for the request, with the price range
  // given (else no price), kept until sent
  if (dm && req.method === 'POST' && dm[2] === 'reponse-redigee') {
    const id = Number(dm[1]);
    const f = await req.formData();
    const { quote: r, messages = [] } = await db(env, 'quote/get', { id });
    if (!r) return back('/atelier/devis', { err: 'Demande introuvable.' });
    const range = rangeOf(f.get('de'), f.get('a'));
    const need = needsOf(f);
    let text = null;
    if (draftOn(env)) {
      const { d } = editorState(r, messages);
      const facts = devisFacts(r, d, messages);
      delete facts.devis;
      facts.fourchette = range ? rangeText(range) : null;
      if (need.length) facts.a_demander = need;
      text = await writeDraft(env, facts, { system: SYSTEM_REPLY, intro: `Voici la demande du client, et la fourchette de prix que Nicolas veut donner (null : aucun prix)${need.length ? ', et ce qu’il a besoin de savoir (a_demander)' : ''}.`, signature: signature(), effort: 'low', timeout: 40000 });
    }
    const ai = !!text;
    text ||= replyTemplate(r, range, need);
    await db(env, 'quote/reply-draft', { id, text });
    return back(`/atelier/devis/${id}#repondre`, { ok: ai ? `Réponse rédigée pour ${r.first || 'le client'} : relisez-la, ajustez si besoin.` : 'Réponse préparée : relisez-la, ajustez si besoin.' });
  }
  // a price agreed (no quote written): the client books it online from its quote link
  if (dm && req.method === 'POST' && dm[2] === 'offre') {
    const f = await req.formData();
    const g = (k) => String(f.get(k) ?? '').trim();
    const id = Number(dm[1]);
    if (f.get('retirer')) {
      await db(env, 'quote/offer', { id, offer: null, now });
      return back(`/atelier/devis/${id}#offre`, { ok: 'Réservation en ligne retirée : le client ne voit plus que le bouton « J’accepte ce devis ».' });
    }
    const amount = Number(g('montant').replace(/\s|€/g, '').replace(',', '.'));
    if (!(amount > 0)) return back(`/atelier/devis/${id}#offre`, { err: 'Indiquez le prix convenu.' });
    const saved = await db(env, 'quote/offer', { id, offer: { label: g('prestation'), amount, minutes: g('duree'), acompte: g('acompte'), code: g('code') }, now });
    if (!saved.ok) return back(`/atelier/devis/${id}#offre`, { err: saved.error });
    return back(`/atelier/devis/${id}#offre`, { ok: 'Réservation en ligne ouverte : avec son lien, le client choisit son créneau et paie l’acompte.' });
  }
  // a code typed on a quote or a price agreed: whether it stands, what it takes off (the page shows it)
  if (dm && req.method === 'GET' && dm[2] === 'code') return codeCheck(env, url, Number(dm[1]), now);
  // the quote written here (its lines, its prices), as PDF, sent to the client
  if (dm && req.method === 'GET' && dm[2] === 'rediger') return devisEditor(env, url, Number(dm[1]), now);
  if (dm && req.method === 'POST' && dm[2] === 'rediger') return devisPost(req, env, Number(dm[1]), now);
  if (dm && req.method === 'POST' && dm[2] === 'message') {
    const { quote: r, messages = [] } = await db(env, 'quote/get', { id: Number(dm[1]) });
    let out = { ok: false };
    if (r) {
      const before = jsonOf(r.devis, null) || {};
      const d = { ...before, ...devisRead(await req.formData()), atelier: before.atelier };
      // written for the client by Claude (the first one, or the figures changed); not possible: the
      // message written from the lines, unless the one there was written for the client (kept:
      // the editor says to adjust it)
      const got = await draftFor(env, r, d, messages, { effort: d.msgAi ? 'low' : 'medium', timeout: 40000 });
      out = got ? { ok: true, message: got.message, ai: got.key } : d.msgAi ? { ok: false, stale: true } : { ok: true, message: devisMessage(r, d), ai: '' };
    }
    return new Response(JSON.stringify(out), { status: r ? 200 : 404, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  }
  // « Rendez-vous proposés » of the editor: the next free slots for the quote as it is being written
  // (its length), the ones ticked kept (else the first ones, one a day)
  if (dm && req.method === 'POST' && dm[2] === 'creneaux') {
    const id = Number(dm[1]);
    const f = await req.formData();
    const { quote: r } = await db(env, 'quote/get', { id });
    const out = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
    if (!r) return out({ ok: false, error: 'Demande introuvable.' }, 404);
    const before = jsonOf(r.devis, null) || {};
    const d = { ...before, ...devisRead(f) };
    const minutes = devisMinutes(d) || 60;
    const free = await quoteFreeSlots(env, paris(now).date, 28, minutes, now).catch((err) => (console.error('[devis] créneaux', err?.message || err), null));
    if (!free) return out({ ok: false, error: 'L’agenda ne répond pas pour le moment : les créneaux libres seront proposés à l’envoi.' });
    const isFree = (x) => free.some((y) => y.date === x.slice(0, 10) && y.times.includes(x.slice(11)));
    // (ticked on this page for this length; else as saved; else, or all taken since, the first ones)
    const seen = !!f.get('creneaux_vus') && Number(f.get('slots_min')) === minutes;
    const want = seen ? d.slots || [] : Array.isArray(before.slots) ? before.slots : null;
    const still = (want || []).filter(isFree);
    const picked = seen ? still : want === null || (want.length && !still.length) ? firstSlots(free) : still;
    return out({ ok: true, minutes, label: formatDuration(minutes), html: slotsPicker(free, new Set(picked), minutes) });
  }
  // before it leaves: the quote as the client will see it (the e-mail, the paper)
  if (dm && req.method === 'GET' && dm[2] === 'apercu') return devisPreview(env, url, Number(dm[1]), now);
  // the quote's e-mail exactly as the client gets it (its two buttons), nothing sent
  if (dm && req.method === 'GET' && dm[2] === 'apercu-email') {
    const { quote: r } = await db(env, 'quote/get', { id: Number(dm[1]) });
    const d = jsonOf(r?.devis, null);
    if (!r || !d?.lines?.length) return back(`/atelier/devis/${Number(dm[1])}/rediger`, { err: 'Ajoutez au moins une prestation.' });
    const box = { ...env, CAPTURE: [], RESEND_API_KEY: env.RESEND_API_KEY || 're_apercu' };
    const s = devisSums(d);
    await sendToClient(box, { ...r, amount: s.total, email: r.email || 'client@exemple.fr' }, { text: d.message || '', files: d.attachPdf ? [{ filename: `Devis ${d.number || devisNumber(r, now)} - ${B.name}.pdf`, content: '' }] : [], acceptUrl: d.accept !== false ? `${String(env.SITE_URL || B.siteUrl).replace(/\/$/, '')}/devis/?n=${r.id}&t=${r.token}` : '', bookable: d.accept !== false, slots: d.accept !== false ? await proposedSlots(env, d, now) : [], rdv: rdvPreview(d, s), viewUrl: `${String(env.SITE_URL || B.siteUrl).replace(/\/$/, '')}/devis/?n=${r.id}&t=${r.token}` });
    const m = box.CAPTURE[0];
    return new Response(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Aperçu de l’e-mail</title></head><body style="margin:0;background:#ece8e1;font-family:Arial,Helvetica,sans-serif"><div style="position:sticky;top:0;z-index:2;padding:12px 16px;background:#fff4d6;border-bottom:1px solid #e9cd82;font:14px/1.45 Arial,sans-serif;color:#3b3833"><b>Aperçu</b> — rien n’a été envoyé. Le devis PDF est joint à l’e-mail. Touchez « Fermer » (ou fermez cet onglet) pour revenir.</div><div style="max-width:640px;margin:16px auto;padding:0 8px"><p style="font:13px Arial,sans-serif;color:#6b675f;margin:0 0 8px">Objet : <b style="color:#111">${esc(m.subject)}</b></p></div>${String(m.html).replace(/^[^]*?<body[^>]*>/i, '').replace(/<\/body>[^]*$/i, '')}</body></html>`, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'content-security-policy': "default-src 'none'; img-src https: data:; style-src 'unsafe-inline'", 'x-frame-options': 'DENY' } });
  }
  // the follow-up of a quote: the e-mail as the client gets it (with « Envoyer »), or sent
  if (dm && dm[2] === 'relance') {
    const id = Number(dm[1]);
    const { quote: r } = await db(env, 'quote/get', { id });
    if (!r) return back('/atelier/devis', { err: 'Demande introuvable.' });
    if (req.method === 'POST') {
      const f = await req.formData();
      const out = await sendRelance(env, r, now);
      const to = f.get('retour') === 'liste' ? '/atelier/devis?statut=relancer' : `/atelier/devis/${id}`;
      const q = new URLSearchParams(out.ok ? { ok: `Relance envoyée à ${r.first || name(r)}.` } : { err: out.error || 'La relance n’est pas partie.' });
      return redirect(`${to}${to.includes('?') ? '&' : '?'}${q}`);
    }
    const d = sentOf(jsonOf(r.devis, null));
    const box = { ...env, CAPTURE: [], RESEND_API_KEY: env.RESEND_API_KEY || 're_apercu' };
    const written = !!d?.lines?.length;
    await sendToClient(box, { ...r, amount: written ? devisSums(d).total : r.amount, email: r.email || 'client@exemple.fr' }, { text: relanceMessage(r, d, now), files: written ? [{ filename: `Devis ${d.number || devisNumber(r, now)} - ${B.name}.pdf`, content: '' }] : [], acceptUrl: '', bookable: false });
    const m = box.CAPTURE[0];
    const how = '';
    const send = r.email ? `<form method="post" action="/atelier/devis/${id}/relance" style="display:inline;margin:0 0 0 10px"><button style="font:700 14px Arial,sans-serif;background:#0b0c0f;color:#e9cd82;border:0;border-radius:999px;padding:9px 16px;cursor:pointer">Envoyer la relance à ${esc(r.first || name(r))}</button></form>` : '';
    return new Response(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Aperçu de la relance</title></head><body style="margin:0;background:#ece8e1;font-family:Arial,Helvetica,sans-serif"><div style="position:sticky;top:0;z-index:2;padding:12px 16px;background:#fff4d6;border-bottom:1px solid #e9cd82;font:14px/1.45 Arial,sans-serif;color:#3b3833"><b>Aperçu de la relance</b> — rien n’a été envoyé.${send}${how}</div><div style="max-width:640px;margin:16px auto;padding:0 8px"><p style="font:13px Arial,sans-serif;color:#6b675f;margin:0 0 8px">À : <b style="color:#111">${esc(r.email || '—')}</b> · Objet : <b style="color:#111">${esc(m.subject)}</b></p></div>${String(m.html).replace(/^[^]*?<body[^>]*>/i, '').replace(/<\/body>[^]*$/i, '')}</body></html>`, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'content-security-policy': "default-src 'none'; img-src https: data:; style-src 'unsafe-inline'; form-action 'self'", 'x-frame-options': 'DENY' } });
  }
  // the client got it wrong (or the quote must start again): a blank quote, a new number; the one
  // sent stays the client's (its link, its reminder) until the new one leaves
  if (dm && req.method === 'POST' && dm[2] === 'refaire') {
    const id = Number(dm[1]);
    const { quote: r } = await db(env, 'quote/get', { id });
    if (!r) return back('/atelier/devis', { err: 'Demande introuvable.' });
    const before = jsonOf(r.devis, null) || {};
    const sent = before.sent ? before : before.prev?.sent ? before.prev : null;
    const version = before.sent ? (Number(before.version) || 1) + 1 : Number(before.version) || 1;
    const keep = Object.fromEntries(['vehicle', 'plate', 'kind', 'company', 'siret', 'addr', 'address', 'atelier', 'accept'].filter((k) => before[k] !== undefined).map((k) => [k, before[k]]));
    const fresh = {
      ...keep,
      blank: true,
      version,
      number: before.sent ? `${devisNumber(r, now)}-${version}` : before.number || '',
      ...(sent ? { prev: { number: sent.number, sent: sent.sent, total: sent.total, vehicle: sent.vehicle, lines: sent.lines, remise: sent.remise, remiseType: sent.remiseType, acompte: sent.acompte, acompteType: sent.acompteType, minutes: sent.minutes, kind: sent.kind, company: sent.company, message: sent.message, accept: sent.accept, code: sent.code || '', codeKind: sent.codeKind || '', codeOff: sent.codeOff || 0, codeLabel: sent.codeLabel || '', codeRule: sent.codeRule || null, gift: sent.gift || '', giftAmount: sent.giftAmount || 0, giftLabel: sent.giftLabel || '' } } : {}),
    };
    if (!fresh.number) delete fresh.number;
    await db(env, 'quote/devis-save', { id, devis: fresh });
    return back(`/atelier/devis/${id}/rediger`, { ok: sent ? `Nouveau devis${fresh.number ? ` ${fresh.number}` : ''}, vierge : ${sent.number || 'l’ancien devis'} reste valable pour le client jusqu’à l’envoi de celui-ci.` : 'Devis vidé : choisissez les prestations.' });
  }
  if (dm && req.method === 'GET' && dm[2] === 'pdf') {
    const { quote: r } = await db(env, 'quote/get', { id: Number(dm[1]) });
    const d = r && jsonOf(r.devis, null);
    if (!d?.lines?.length) return back(`/atelier/devis/${dm[1]}/rediger`, { err: 'Ajoutez au moins une prestation.' });
    const pdf = await quotePdf(env, r, d, now);
    if (pdf.abby && JSON.stringify(pdf.abby) !== JSON.stringify(d.abby || null)) await db(env, 'quote/devis-save', { id: r.id, devis: { ...d, abby: pdf.abby } });
    if (!pdf.ok) return back(`/atelier/devis/${dm[1]}/rediger`, { err: pdf.error });
    return pdfResponse(pdf.bytes, `Devis ${pdf.number || d.number} - ${B.name}.pdf`);
  }
  if (dm && req.method === 'POST' && dm[2] === 'supprimer') {
    const f = await req.formData();
    if (!f.get('confirme')) return back(`/atelier/devis/${dm[1]}`, { err: 'Cochez la case pour confirmer la suppression.' });
    const r = await db(env, 'quote/delete', { id: Number(dm[1]) });
    return back('/atelier/devis', r.ok ? { ok: `Demande n°${dm[1]} supprimée.` } : { err: r.error });
  }
  if (dm && req.method === 'POST' && dm[2] === 'statut') {
    const f = await req.formData();
    const r = await db(env, 'quote/status', { now, id: Number(dm[1]), status: String(f.get('statut') || ''), amount: String(f.get('montant') ?? '') });
    // slid from the list (a phone): back to the list
    if (f.get('retour') === 'liste') return back('/atelier/devis', r.ok ? { ok: `Devis n°${dm[1]} : ${QUOTE_STATUS[String(f.get('statut'))] || 'statut changé'}.` } : { err: r.error });
    // put away from the list « À relancer »: back to it
    if (f.get('retour') === 'relancer') return back('/atelier/devis?statut=relancer', r.ok ? { ok: `Devis n°${dm[1]} classé sans suite. S’il répond un jour, il reviendra tout seul dans les devis en cours.` } : { err: r.error });
    if (r.ok && String(f.get('statut')) === 'sans_suite' && !f.has('montant')) return back(`/atelier/devis/${dm[1]}`, { ok: 'Classé sans suite. Si le client répond un jour, la demande revient toute seule en « Réponse reçue ».' });
    return back(`/atelier/devis/${dm[1]}`, r.ok ? { ok: 'Suivi enregistré.' } : { err: r.error });
  }
  const fm = path.match(/^\/atelier\/fichier\/(\d+)$/);
  if (fm && req.method === 'GET') return fileGet(env, Number(fm[1]));
  if (path === '/atelier' && req.method === 'GET') return home(env, url, now);
  if (path === '/atelier/plus' && req.method === 'GET') return morePage(env, url, now);
  // the services the space works with (Abby, Claude): their keys pasted here, checked
  if (path === '/atelier/connexions' && req.method === 'GET') return connexionsPage(env, url, now);
  // the window tints' words written into Abby's catalogue (35 products per press: Cloudflare's limit
  // of calls; « Continuer » for the rest)
  if (path === '/atelier/connexions/catalogue' && req.method === 'POST') {
    const live = await withKeys(env);
    const r = await abbyProducts(live);
    if (!r.ok) return back('/atelier/connexions#abby', { err: r.error });
    const todo = r.products
      .map((p) => {
        const [label, ...rest] = String(p.designation || '').split(' · ');
        return isTintLine(label) ? { p, words: tintWords(label, rest.join(' · ')) } : null;
      })
      .filter((x) => x && x.words && x.words !== String(x.p.description || '').replace(/\r\n?/g, '\n'));
    let done = 0;
    const failed = [];
    for (const x of todo.slice(0, 35)) {
      const u = await abbyDescribe(live, x.p, x.words);
      if (u.ok) done++;
      else failed.push(u.error);
    }
    const left = todo.length - done - failed.length;
    if (failed.length && !done) return back('/atelier/connexions#abby', { err: failed[0] });
    return back('/atelier/connexions#abby', { ok: !todo.length ? 'Les descriptions des vitres teintées sont déjà à jour dans Abby.' : `${done} description${done > 1 ? 's' : ''} mise${done > 1 ? 's' : ''} à jour dans Abby.${left > 0 ? ` Il en reste ${left} : touchez à nouveau « Mettre à jour les descriptions ».` : ''}${failed.length ? ` ${failed.length} refusée${failed.length > 1 ? 's' : ''} : ${failed[0]}` : ''}` });
  }
  // the workshop's RIB, for the deposits by bank transfer (14 December 2026): its details, its PDF
  if (path === '/atelier/connexions/rib' && req.method === 'POST') return ribPost(req, env, now);
  if (path === '/atelier/connexions/rib.pdf' && req.method === 'GET') {
    const v = (await db(env, 'setting/get', { key: 'rib-pdf' })).value;
    if (!v?.b64) return back('/atelier/connexions#rib', { err: 'Pas de PDF du RIB enregistré.' });
    return pdfResponse(Uint8Array.from(atob(v.b64), (c) => c.charCodeAt(0)), v.name || 'RIB.pdf');
  }
  if (path === '/atelier/connexions' && req.method === 'POST') {
    const f = await req.formData();
    const name = String(f.get('service') || '');
    const r = await saveKey(env, name, f.get('retirer') ? '' : f.get('cle'), now);
    if (!r.ok) return back(`/atelier/connexions#${name}`, { err: r.error });
    return back(`/atelier/connexions#${name}`, { ok: f.get('retirer') ? 'Clé retirée.' : 'Clé enregistrée : elle est testée ci-dessous.' });
  }
  // who is signed in, where from; the sign-in attempts; « Déconnecter »
  if (path === '/atelier/securite' && req.method === 'GET') return securityPage(env, url, now, device);
  if (path === '/atelier/securite' && req.method === 'POST') {
    const f = await req.formData();
    const id = String(f.get('appareil') || '');
    if (f.get('tous') === '1') await db(env, 'device/revoke', { all: true, keep: device });
    else if (/^[0-9a-f]{32}$/.test(id) && id !== device) await db(env, 'device/revoke', { id });
    return back('/atelier/securite', { ok: f.get('tous') === '1' ? 'Tous les autres appareils sont déconnectés.' : 'Appareil déconnecté.' });
  }
  if (path === '/atelier/stripe' && req.method === 'GET') return stripePage(env, url, now);
  // « Virement instantané »: the money of Stripe on the bank account in about 30 minutes (1 %)
  if (path === '/atelier/stripe/instantane' && req.method === 'POST') {
    const f = await req.formData();
    const want = Math.round((Number(String(f.get('montant') || '').replace(/\s|€/g, '').replace(',', '.')) || 0) * 100);
    const bal = await getBalance(env).catch(() => null);
    const can = (bal?.instant_available || []).filter((x) => x.currency === 'eur').reduce((a, x) => a + x.amount, 0);
    if (!bal) return back('/atelier/stripe', { err: 'Stripe ne répond pas : réessayez dans un instant.' });
    if (!bal.instant_available) return back('/atelier/stripe', { err: 'Le virement instantané n’est pas encore ouvert pour votre compte Stripe.' });
    if (want < 100) return back('/atelier/stripe', { err: 'Indiquez un montant d’au moins 1 €.' });
    if (want > can) return back('/atelier/stripe', { err: `Au plus ${eur(can / 100)} peuvent partir tout de suite.` });
    try {
      await instantPayout(env, want, `instant-${want}-${Math.floor(now / 120000)}`);
      return back('/atelier/stripe', { ok: `Virement instantané de ${eur(want / 100)} lancé : il arrive en général sur votre compte en moins de 30 minutes (frais Stripe environ ${eur(Math.round(want / 100) / 100)}).` });
    } catch (err) {
      const m = String(err.message || '');
      return back('/atelier/stripe', { err: /instant/i.test(m) && /(not|eligible|support)/i.test(m) ? 'Stripe refuse le virement instantané vers ce compte bancaire (banque non compatible, ou compte pas encore éligible). Les virements normaux continuent.' : `Stripe a refusé le virement : ${m.replace(/^stripe \/payouts \d+ /, '')}` });
    }
  }
  // the social networks: the calendar (Metricool), what to film today, the ideas, the settings
  if (path === '/atelier/reseaux' && req.method === 'GET') return socialPage(env, url, now);
  if (path === '/atelier/reseaux/idees' && req.method === 'GET') return ideasPage(env, url, now);
  if (path === '/atelier/reseaux/reglages' && req.method === 'GET') return socialSettingsPage(env, url, now);
  if (path === '/atelier/reseaux/reglages' && req.method === 'POST') return socialSettingsPost(req, env, now);
  if (path === '/atelier/reseaux/planifier' && req.method === 'POST') {
    const f = await req.formData();
    const idea = IDEAS.find((x) => x.id === String(f.get('idea') || ''));
    const r = await db(env, 'social/item/save', { now, item: ideaItem(idea, String(f.get('date') || ''), String(f.get('slot') || ''), 'tourner') });
    return back(`/atelier/reseaux/contenu/${r.id}`, { ok: 'Ajouté au calendrier : à tourner. Le script et la légende sont prêts ci-dessous.' });
  }
  const sm = path.match(/^\/atelier\/reseaux\/contenu\/(nouveau|\d+)(\/supprimer)?$/);
  if (sm && req.method === 'GET' && !sm[2]) return socialItemPage(env, url, sm[1] === 'nouveau' ? 0 : Number(sm[1]), now);
  if (sm && req.method === 'POST' && sm[2]) {
    await db(env, 'social/item/delete', { id: Number(sm[1]) });
    return back('/atelier/reseaux', { ok: 'Contenu retiré du calendrier.' });
  }
  if (sm && req.method === 'POST') {
    const f = await req.formData();
    const g = (k) => String(f.get(k) ?? '').replace(/\r\n?/g, '\n').trim();
    const r = await db(env, 'social/item/save', { now, id: sm[1] === 'nouveau' ? 0 : Number(sm[1]), item: { date: g('date'), slot: g('slot'), format: g('format'), status: g('status'), idea: g('idea'), title: g('title'), hook: g('hook'), script: g('script'), caption: g('caption'), drive: g('drive'), notes: g('notes') } });
    return back(`/atelier/reseaux/contenu/${r.id}`, { ok: 'Enregistré.' });
  }
  // the book of receipts (micro-entreprise): the month, its export, the backup sent now
  // « Ma société »: the year, the expenses, the URSSAF, the deadlines, the stock (booking/gestion-page.js)
  const societe = await GESTION.route(req, env, url, path, now);
  if (societe) return societe;
  // « Dernier jour » of a promotion: the e-mails to read and send one by one (booking/dernier-jour-page.js)
  const lastDay = await LASTDAY.route(req, env, url, path, now);
  if (lastDay) return lastDay;
  if (path === '/atelier/recettes' && req.method === 'GET') return recettesPage(env, url, now);
  if (path === '/atelier/recettes.csv' && req.method === 'GET') {
    const { label, from, to, key } = recettesSpan(url, now);
    const r = await db(env, 'recettes', { from, to });
    return new Response(recettesCsv(r.rows), { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="livre-des-recettes-${key}.csv"`, 'cache-control': 'no-store', 'x-label': encodeURIComponent(label) } });
  }
  if (path === '/atelier/recettes/sauvegarde' && req.method === 'POST') {
    const r = await monthlyBackup(env, now, { force: true }).catch((err) => ({ ok: false, error: err.message }));
    return back('/atelier/recettes', r.ok ? { ok: `Sauvegarde envoyée à ${r.to} : livre des recettes, clients, rendez-vous et devis.` } : { err: r.error || 'Sauvegarde pas envoyée : réessayez.' });
  }
  if (path === '/atelier/rdv' && req.method === 'GET') return appointments(env, url, now);
  if (path === '/atelier/rdv/nouveau' && req.method === 'GET') return bookingForm(env, url, now);
  // « Client existant » of the form: the clients found, each with its cars ready to fill the form
  if (path === '/atelier/rdv/clients' && req.method === 'GET') {
    const q = String(url.searchParams.get('q') || '').trim().slice(0, 60);
    const r = q.length >= 2 ? await db(env, 'search', { q }) : { clients: [], pros: [] };
    const cars = (c) =>
      String(c.vehicles || '')
        .split(' · ')
        .map((x) => x.trim())
        .filter(Boolean)
        .map((x) => {
          const [car, plate] = x.split(' — ');
          return { label: x, ...splitCar(car), plate: (plate || '').trim() };
        });
    // (their active gift cards: picked in « Nouveau RDV » without typing the code — 9 December 2026)
    const gifts = r.clients.length ? (await db(env, 'clients/cards', { ids: r.clients.map((c) => c.id) }).catch(() => ({ cards: {} }))).cards : {};
    const out = {
      clients: r.clients.map((c) => ({ id: c.id, company: c.company || '', ctype: c.ctype || '', first: c.first, last: c.last, phone: c.phone, email: c.email, plate: c.plate, cars: cars(c), gifts: (gifts[c.id] || []).map((g) => ({ code: g.code, balance: g.balance, label: g.label })) })),
      pros: r.pros.map((p) => ({ id: p.id, name: p.name, contact: p.contact, code: hasPlan(p, 'revente') ? p.code : '' })),
    };
    return new Response(JSON.stringify(out), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  }
  if (path === '/atelier/rdv/nouveau' && req.method === 'POST') {
    const f = await req.formData();
    const kept = new URLSearchParams([...f].filter(([, x]) => typeof x === 'string'));
    const b = bookingOf(f);
    // replacing an appointment waiting for its payment: its link cancelled first (its slot and its
    // gift card free for this one); paid meanwhile: nothing replaced
    let replaced = null;
    if (b.replace) {
      const { link: old } = await db(env, 'link/get', { id: b.replace });
      if (old && ['paye', 'confirme'].includes(old.status)) return bookingForm(env, url, now, kept, 'Ce rendez-vous vient d’être payé par le client : il est confirmé, il ne se remplace plus. Changez-le depuis sa fiche (ajouter une prestation, prévenir le client).');
      if (old && ['attente', 'planifie'].includes(old.status)) {
        const c = await atelierCancel(env, old.id);
        if (!c.ok) return bookingForm(env, url, now, kept, c.error || 'L’ancien lien n’a pas pu être annulé : réessayez.');
      }
      replaced = old;
      // (no word written: the one drafted, which says it is corrected and the old link no longer good)
      if (!b.note) b.note = draftNote(b, await bookingPrice(env, b, now), now);
    }
    const unpriced = b.extra.find((x) => x.price === null);
    // (its prices before it is taken: the quote written with it, when it answers none)
    const price = unpriced ? null : await bookingPrice(env, b, now).catch(() => null);
    // « Joindre le devis (Abby) » (14 December 2026): the quote written with the appointment, made in
    // Abby and numbered there, attached to the client's e-mail (asked from atelierBooking, its link known)
    let auto = null;
    let joined = null;
    if (b.joinQuote && !b.quiet && price && !price.error)
      b.attach = async (linkId) => {
        auto = await bookingDevis(env, linkId, b, price, now);
        if (!auto?.requestId) return (joined = { error: 'le devis n’a pas pu être rédigé' });
        const { quote: qr } = await db(env, 'quote/get', { id: auto.requestId });
        const d = jsonOf(qr?.devis, null);
        if (!qr || !d?.lines?.length) return (joined = { error: 'le devis n’a pas pu être rédigé' });
        const pdf = await quotePdf(await withKeys(env), qr, d, now, { final: true });
        if (pdf.abby) d.abby = pdf.abby;
        if (!pdf.ok) {
          await db(env, 'quote/devis-save', { id: qr.id, devis: d });
          return (joined = { error: pdf.error });
        }
        if (pdf.number) d.number = pdf.number;
        d.sent = now;
        await db(env, 'quote/devis-save', { id: qr.id, devis: d });
        joined = { number: d.number, abby: !!pdf.abby };
        return { files: [{ filename: `Devis ${d.number} - ${B.name}.pdf`, content: b64(pdf.bytes) }] };
      };
    const r = unpriced ? { error: `Tapez le prix convenu pour « ${unpriced.label} ».` } : b.depositChosen && !(b.deposit >= 1) && !(b.depositPct > 0) ? { error: 'Tapez l’acompte demandé (en % ou en €), ou choisissez 30 %.' } : await atelierBooking(env, b, now).catch((err) => (console.error('[atelier] booking', err), { error: `Le rendez-vous n’a pas pu être créé : ${err.message}` }));
    if (r.error) return bookingForm(env, url, now, kept, replaced ? `${r.error} (L’ancien lien est déjà annulé : corrigez puis envoyez.)` : r.error);
    if (!auto) auto = await bookingDevis(env, r.id, b, price, now);
    const quoteWord = joined?.number
      ? ` Devis ${joined.number}${joined.abby ? ' (Abby)' : ''} joint à l’e-mail.`
      : joined?.error
        ? ` Le devis n’est pas joint (${joined.error.replace(/\.$/, '')}) : envoyez-le depuis l’onglet Devis.`
        : auto?.created ? ` Devis ${auto.number} rédigé automatiquement (onglet Devis).` : auto?.updated ? ' Son devis est mis à jour.' : '';
    // (the deposit by transfer: the appointment's own page, with « Virement reçu »)
    if (r.transfer?.kind === 'cheque') return back(bookingHref(r.session), { ok: `${replaced ? 'Rendez-vous corrigé, l’ancien lien annulé. ' : ''}Créneau réservé dans l’agenda en attendant le chèque de ${eur(r.transfer.amount)}, à recevoir au plus tard le ${dayWords(r.transfer.until)} (réf. ${r.transfer.ref}).${b.quiet ? ' Rien n’a été envoyé au client : donnez-lui l’ordre (SOLAR CAR 37), l’adresse et la référence.' : r.mailed ? ` Ordre et adresse envoyés à ${b.customer.email}.` : ' L’e-mail n’est pas parti : donnez-lui l’ordre et l’adresse vous-même.'} Touchez « Chèque reçu » dès qu’il arrive ; sinon le RDV s’annule tout seul le ${whenWords(r.transfer.cancelAt)}.${quoteWord}` });
    if (r.transfer) return back(bookingHref(r.session), { ok: `${replaced ? 'Rendez-vous corrigé, l’ancien lien annulé. ' : ''}Créneau réservé dans l’agenda en attendant le virement de ${eur(r.transfer.amount)} (réf. ${r.transfer.ref}).${b.quiet ? ' Rien n’a été envoyé au client : donnez-lui le RIB et la référence.' : r.mailed ? ` RIB envoyé à ${b.customer.email}.` : ' L’e-mail n’est pas parti : envoyez-lui le RIB vous-même.'} Touchez « Virement reçu » dès qu’il arrive.${quoteWord}` });
    if (replaced && !r.planned) return back(`/atelier/rdv/lien/${r.id}`, { ok: `Rendez-vous corrigé : l’ancien lien est annulé${r.confirmed ? ', le rendez-vous est inscrit dans l’agenda' : ''}${b.quiet ? ', rien n’a été envoyé au client.' : r.mailed || r.confirmed ? `, le client a reçu le rendez-vous corrigé${r.confirmed ? '' : ' avec son nouveau lien'}.` : ' ; le nouvel e-mail n’est pas parti : envoyez le lien par SMS ou WhatsApp ci-dessous.'}${quoteWord}` });
    if (r.planned) return back(`/atelier/rdv/lien/${r.id}`, { ok: `${replaced ? 'Rendez-vous corrigé, l’ancien lien annulé. ' : ''}Créneau bloqué dans l’agenda. Le lien d’acompte partira le ${dayLabel(r.planned, { weekday: 'long', day: 'numeric', month: 'long' })} au matin${r.mailed ? ' ; le client a reçu l’e-mail de réservation' : ''}.${quoteWord}` });
    return back(`/atelier/rdv/lien/${r.id}`, { ok: `${r.confirmed ? `Rendez-vous inscrit dans l’agenda${b.quiet ? ' : rien n’a été envoyé au client.' : b.customer.email ? ', confirmation envoyée au client.' : '.'}` : r.mailed ? `Lien de paiement envoyé à ${b.customer.email}. Le créneau est bloqué dans l’agenda.` : 'Lien créé, mais l’e-mail n’est pas parti : envoyez-le par SMS ou WhatsApp ci-dessous.'}${quoteWord}` });
  }
  // « Aperçu de l'e-mail »: exactly what the client would receive, nothing created nor sent
  if (path === '/atelier/rdv/apercu' && req.method === 'POST') return bookingPreview(env, bookingOf(await req.formData()), now);
  if (path === '/atelier/rdv/prix' && req.method === 'POST') {
    const b = bookingOf(await req.formData());
    const p = await bookingPrice(env, b, now);
    return new Response(JSON.stringify({ html: recapHtml(p, b.mode, b, now), minutes: p.minutes || 0, draft: draftNote(b, p, now) }), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  }
  if (path === '/atelier/creneaux' && req.method === 'GET') {
    // one day (?date=), or the days to come (?from=…&days=14), as on the site's booking page
    const from = url.searchParams.get('from') || url.searchParams.get('date');
    const r = await atelierSlots(env, from, Number(url.searchParams.get('minutes')) || 60, now, url.searchParams.get('days') || 1).catch(() => ({ error: 'Agenda indisponible : tapez l’heure vous-même.' }));
    return new Response(JSON.stringify(r), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  }
  // one appointment: its page, a service added or taken off again
  // « Ma journée », the search, the month's goal
  // « Ma journée » is the office screen now (24 November 2026)
  if (path === '/atelier/journee' && req.method === 'GET') return redirect(`/atelier/ecran${url.search}`);
  if (path === '/atelier/ecran/note' && req.method === 'POST') return screenNotePost(req, env, now, '', '');
  const nm = path.match(/^\/atelier\/ecran\/note\/([A-Za-z0-9_-]{4,200})\/(fait|supprimer|modifier)$/);
  if (nm && req.method === 'POST') return screenNotePost(req, env, now, nm[1], nm[2]);
  if (path === '/atelier/depot') return depotPage(req, env, url, now);
  // invoices without an appointment (9 December 2026)
  // (Abby's key pasted in « Connexions » is kept in the database: read with it)
  if (path === '/atelier/factures' && req.method === 'GET') return invoicesPage(await withKeys(env), url, now);
  if (path === '/atelier/factures/abby' && req.method === 'POST') return invoicesSync(await withKeys(env), now);
  const fx = path.match(/^\/atelier\/factures\/(nouvelle|\d{1,9})(?:\/(enregistrer|brouillon|valider|envoyer|supprimer|facture\.pdf))?$/);
  if (fx) return soloRoute(req, await withKeys(env), url, fx[1], fx[2] || '', now);
  if (path === '/atelier/rencontre' || (path === '/atelier/rencontre/apercu' && req.method === 'POST')) return meetPage(req, env, url, now);
  if (path === '/atelier/ecran' && req.method === 'GET') return screenPage(env, url, now);
  if (path === '/atelier/suivi' && req.method === 'GET') return followPage(env, url, now);
  if (path === '/atelier/campagnes' && req.method === 'GET') return campaignsPage(env, url, now);
  if (path === '/atelier/campagnes/nouvelle' && req.method === 'POST') {
    const r = await db(env, 'campaign/create', { now });
    return r.ok ? back(`/atelier/campagnes/${r.id}`, { ok: 'Nouvelle campagne créée : écrivez votre message.' }) : back('/atelier/campagnes', { err: r.error });
  }
  const cm = path.match(/^\/atelier\/campagnes\/(\d{1,9})(?:\/(enregistrer|essai|lancer|valider|pause|reprendre|arreter|retirer|remettre|erreurs|supprimer|apercu|maintenant))?$/);
  if (cm && req.method === 'GET' && !cm[2]) return campaignPage(env, url, Number(cm[1]), now);
  if (cm && req.method === 'GET' && cm[2] === 'apercu') return campaignPreview(env, Number(cm[1]), now);
  if (cm && req.method === 'POST' && cm[2] && cm[2] !== 'apercu') return campaignPost(req, env, Number(cm[1]), cm[2], now);
  if (path === '/atelier/agenda' && req.method === 'GET') return agendaPage(env, url, now);
  if (path === '/atelier/recherche' && req.method === 'GET') return searchPage(env, url, now);
  if (path === '/atelier/objectif' && req.method === 'POST') {
    await db(env, 'month/goal', { goal: String((await req.formData()).get('objectif') ?? '') });
    return back('/atelier', { ok: 'Objectif du mois enregistré.' });
  }
  // a certificate without an appointment (« papier-N »): its page, its two certificates, deleted
  const pp = path.match(/^\/atelier\/rdv\/r\/(papier-\d+)(\/.*)?$/);
  if (pp && pp[2] === '/supprimer' && req.method === 'POST') {
    const r = await db(env, 'paper/delete', { id: Number(pp[1].slice(7)) });
    return back(r.ok ? `/atelier/clients/${r.client}` : '/atelier/clients', r.ok ? { ok: 'Certificat supprimé.' } : { err: r.error });
  }
  if (pp && pp[2] && !/^\/(certificat|feux|phares)(\.pdf|\/apercu|\/email)?$|^\/envoyer$/.test(pp[2])) return redirect(bookingHref(pp[1]));
  // an appointment's day: its stage, the rest paid, moved, cancelled, its papers, its photos
  const rd = path.match(/^\/atelier\/rdv\/r\/([A-Za-z0-9_-]{6,120})\/(etape|encaisser|encaissement-retirer|deplacer|annuler|etat|etat\.pdf|photos|certificat|certificat\.pdf|certificat\/apercu|certificat\/email|feux|feux\.pdf|feux\/apercu|feux\/email|phares|phares\.pdf|phares\/apercu|phares\/email|avis|avis-ignorer|suivi|suivi\/apercu|envoyer|facture|facture\/modifier|facture\/brouillon|facture\/supprimer|facture\/valider|facture\.pdf|facture\/email|facture\/envoyer)$/);
  if (rd) return rdvDay(req, rd[2].startsWith('facture') ? await withKeys(env) : env, url, rd[1], rd[2], now);
  const rf = path.match(/^\/atelier\/rdv\/r\/([A-Za-z0-9_-]{6,120})\/photo\/(\d+)(\/supprimer|\/google)?$/);
  if (rf && req.method === 'GET' && !rf[3]) {
    const res = await atelierFetch(env, `rdv/file?id=${Number(rf[2])}`, { method: 'GET' });
    return res.ok ? new Response(res.body, { headers: { 'content-type': res.headers.get('content-type') || 'image/jpeg', 'cache-control': 'private, max-age=86400', 'x-content-type-options': 'nosniff' } }) : new Response('', { status: 404 });
  }
  // a photo « après » sent to the Google profile, in one gesture (the profile's robot)
  if (rf && req.method === 'POST' && rf[3] === '/google') {
    const [session, id] = [rf[1], Number(rf[2])];
    const { booking: b } = await db(env, 'booking/get', { session });
    const res = await atelierFetch(env, `rdv/file?id=${id}`, { method: 'GET' });
    if (!b || !res.ok) return back(`${bookingHref(session)}#photos`, { err: 'Photo introuvable.' });
    const what = itemsOf(b).map((i) => String(i.label || '').replace(/ — /g, ' ')).filter(Boolean).join(' + ');
    const description = `${what || 'Réalisation'}${b.vehicle ? ` sur ${b.vehicle.replace(/\s*\((19|20)\d{2}\)$/, '')}` : ''} — ${B.name}, Vouvray`;
    const out = await publishPhoto(env, { id: `rdv:${id}`, bytes: new Uint8Array(await res.arrayBuffer()), description, now });
    if (out.ok) await db(env, 'rdv/file/google', { id, session, at: now });
    return back(`${bookingHref(session)}#photos`, out.ok ? { ok: out.already ? 'Cette photo est déjà sur votre fiche Google.' : 'Photo publiée sur votre fiche Google : elle y apparaît d’ici quelques minutes.' } : { err: out.message });
  }
  if (rf && req.method === 'POST' && rf[3] === '/supprimer') {
    await db(env, 'rdv/file/delete', { id: Number(rf[2]), session: rf[1] });
    return back(bookingHref(rf[1]), { ok: 'Photo supprimée.' });
  }
  const rm = path.match(/^\/atelier\/rdv\/r\/([A-Za-z0-9_-]{6,120})(?:\/(ajout|modifier|retirer|maj|cadeau|credit|acompte|acompte-annuler|depot|depot-retirer|virement|cheque))?$/);
  if (rm && req.method === 'GET' && !rm[2]) return bookingPage(env, url, rm[1], now);
  // its quote brought up to date (« Voir le devis à jour »), as it would leave with « Prévenir le client »
  const rq = path.match(/^\/atelier\/rdv\/r\/([A-Za-z0-9_-]{6,120})\/devis\.pdf$/);
  if (rq && req.method === 'GET') {
    const { booking: bk } = await db(env, 'booking/get', { session: rq[1] });
    if (!bk || bk.paper) return new Response('Rendez-vous introuvable.', { status: 404 });
    // (made in Abby, a draft: numbered only when it leaves — 12 December 2026)
    const q = await bookingQuote(await withKeys(env), bk, now).catch((err) => (console.error('[atelier] devis à jour', err.message), { ok: false, error: 'Le devis à jour n’a pas pu être fait : réessayez.' }));
    if (!q.ok) return back(`${bookingHref(rq[1])}#prevenir`, { err: q.error });
    return pdfResponse(q.bytes, q.filename);
  }
  if (rm && req.method === 'POST' && (rm[2] === 'depot' || rm[2] === 'depot-retirer')) return bookingDepotPost(req, env, rm[1], rm[2], now);
  if (rm && req.method === 'POST' && (rm[2] === 'virement' || rm[2] === 'cheque')) return transferPost(req, env, rm[1], now);
  if (rm && req.method === 'POST' && rm[2]) return bookingChangePost(req, env, rm[1], rm[2], now);
  const lm = path.match(/^\/atelier\/rdv\/lien\/(\d+)(\/annuler|\/canal|\/apercu|\/renvoyer|\/agenda)?$/);
  // its blocks taken out of the agenda by hand: written back (same link, same card set aside)
  if (lm && req.method === 'POST' && lm[2] === '/agenda') {
    const r = await atelierLinkRestore(env, Number(lm[1]), now).catch((err) => (console.error('[atelier] restore', err.message), { error: 'L’agenda Google n’a pas pu être modifié : réessayez dans un instant.' }));
    return back(`/atelier/rdv/lien/${lm[1]}`, r.ok ? { ok: `${r.blocks > 1 ? `Les ${r.blocks} blocs sont` : 'Le créneau est'} de retour dans l’agenda, avec le même lien de paiement.${r.overlaps?.length ? ` Attention, à la même heure : ${r.overlaps.slice(0, 3).join(', ')}.` : ''}` } : { err: r.error });
  }
  if (lm && req.method === 'GET' && !lm[2]) return linkPage(env, url, Number(lm[1]), now);
  // the payment link's e-mail: seen first (nothing sent), then sent again to the client
  if (lm && req.method === 'GET' && lm[2] === '/apercu') {
    const r = await atelierLinkMail(env, Number(lm[1]), { dry: true }, now).catch((err) => ({ error: err.message }));
    return r.ok ? mailPreview(r.mail, r.to) : back(`/atelier/rdv/lien/${lm[1]}`, { err: r.error });
  }
  if (lm && req.method === 'POST' && lm[2] === '/renvoyer') {
    const r = await atelierLinkMail(env, Number(lm[1]), {}, now).catch((err) => (console.error('[mail] payment link again', err.message), { error: 'L’e-mail n’est pas parti : réessayez dans un instant, ou envoyez le lien par SMS.' }));
    return back(`/atelier/rdv/lien/${lm[1]}`, r.ok ? { ok: `E-mail renvoyé à ${r.to}, avec le même lien de paiement.` } : { err: r.error });
  }
  if (lm && req.method === 'POST' && lm[2] === '/canal') {
    const canal = String((await req.formData()).get('canal') || '');
    const r = await atelierLinkCanal(env, Number(lm[1]), canal).catch((err) => ({ ok: false, error: err.message }));
    return back(`/atelier/rdv/lien/${lm[1]}`, r.ok ? { ok: `Corrigé : rendez-vous pris ${CANALS[canal]}.` } : { err: r.error || 'Pas pu corriger.' });
  }
  if (lm && req.method === 'POST' && lm[2]) {
    const f = await req.formData();
    if (!f.get('confirme')) return back(`/atelier/rdv/lien/${lm[1]}`, { err: 'Cochez la case pour confirmer.' });
    const r = await atelierCancel(env, Number(lm[1]));
    return back(`/atelier/rdv/lien/${lm[1]}`, r.ok ? { ok: 'Lien annulé, créneau libéré.' } : { err: r.error });
  }
  // the professionals (partners): their card, their logo, their partnership file
  // the client app (www.solarcar37.fr/appli/): who opened an account, installed it, used the 10 €
  if (path === '/atelier/appli' && req.method === 'GET') return appliPage(env, url, now);
  if (path === '/atelier/appli/notifications' && req.method === 'POST') return appliPushPost(req, env, now);
  if (path === '/atelier/pros' && req.method === 'GET') return prosPage(env, url, now);
  if (path === '/atelier/pros' && req.method === 'POST') return proTermsPost(req, env, now);
  const pm = path.match(/^\/atelier\/pros\/(nouveau|\d+)(?:\/(logo|dossier\.pdf|supprimer|invitation|signer|convention|credit))?$/);
  // a partner's credit: spent at the workshop (outside an appointment), or given by hand
  if (pm && req.method === 'POST' && pm[2] === 'credit') {
    const f = await req.formData();
    const g = (k) => String(f.get(k) ?? '').trim();
    const act = g('action');
    if (act === 'code' || g('annuler')) {
      const r = g('annuler') ? await db(env, 'pro/credit/code-cancel', { id: Number(pm[1]), code: g('annuler'), now }) : await db(env, 'pro/credit/code', { id: Number(pm[1]), amount: g('montant'), for: g('note'), now });
      return back(`/atelier/pros/${pm[1]}`, r.ok ? { ok: g('annuler') ? `Code annulé : ${eur(r.amount)} reviennent sur son crédit (solde ${eur(r.balance)}).` : `Code ${r.code} créé : ${eur(r.amount)} de remise en une fois, jusqu’au ${dateOf(r.expires)}. Solde ${eur(r.balance)}.` } : { err: r.error });
    }
    const add = act === 'ajouter';
    const r = await db(env, add ? 'pro/credit/add' : 'pro/credit/use', { id: Number(pm[1]), amount: g('montant'), label: g('note'), now });
    return back(`/atelier/pros/${pm[1]}`, r.ok ? { ok: `${add ? 'Crédit ajouté' : `${eur(r.used)} utilisés`} : solde ${eur(r.balance)}.` } : { err: r.error });
  }
  // its space: the invitation link (the partner chooses its password), the workshop's signature
  if (pm && req.method === 'POST' && pm[2] === 'invitation') {
    await db(env, 'pro/code', { id: Number(pm[1]) });
    const r = await db(env, 'pro/invite', { id: Number(pm[1]), token: inviteToken(), now });
    return back(`/atelier/pros/${pm[1]}`, r.ok ? { ok: 'Lien d’accès créé (valable 7 jours) : envoyez-le au partenaire, ou ouvrez-le sur son téléphone.' } : { err: 'Lien pas créé : réessayez.' });
  }
  if (pm && req.method === 'POST' && pm[2] === 'signer') {
    const f = await req.formData();
    const r = await db(env, 'pro/sign', { id: Number(pm[1]), who: 'me', image: String(f.get('image') || ''), now });
    return back(`/atelier/pros/${pm[1]}`, r.ok ? { ok: 'Convention contre-signée : le partenariat est actif.' } : { err: r.error });
  }
  if (pm && req.method === 'GET' && pm[2] === 'convention') {
    const s = await db(env, 'pro/space', { id: Number(pm[1]), now });
    if (!s.ok) return back('/atelier/pros', { err: 'Fiche introuvable.' });
    return page('Convention', '/atelier/pros', `<a class="crumb" href="/atelier/pros/${pm[1]}">${ico('back')} ${esc(s.pro.name)}</a><h1>Convention de <em>partenariat</em></h1><section class="card">${agreementHtml(s.pro, s.terms)}</section>`, url, { now });
  }
  if (pm && req.method === 'GET' && !pm[2]) return proCard(env, url, pm[1] === 'nouveau' ? 0 : Number(pm[1]), now);
  if (pm && req.method === 'POST' && !pm[2]) return proSavePost(req, env, pm[1] === 'nouveau' ? 0 : Number(pm[1]), now);
  if (pm && req.method === 'GET' && pm[2] === 'logo') {
    const res = await atelierFetch(env, `pro/logo?id=${Number(pm[1]) || 0}`, { method: 'GET' });
    return res.ok ? new Response(res.body, { headers: { 'content-type': res.headers.get('content-type') || 'image/png', 'cache-control': 'private, max-age=300', 'x-content-type-options': 'nosniff' } }) : new Response('', { status: 404 });
  }
  if (pm && req.method === 'GET' && pm[2] === 'dossier.pdf') return proDossier(env, url, Number(pm[1]), now);
  if (pm && req.method === 'POST' && pm[2] === 'supprimer') {
    const f = await req.formData();
    if (!f.get('confirme')) return back(`/atelier/pros/${pm[1]}`, { err: 'Cochez la case pour confirmer.' });
    await db(env, 'pro/delete', { id: Number(pm[1]) });
    return back('/atelier/pros', { ok: 'Fiche supprimée.' });
  }
  if (path === '/atelier/clients' && req.method === 'GET') return clients(env, url);
  if (path === '/atelier/clients.csv' && req.method === 'GET') return clientsCsv(env, now, url);
  const cv = path.match(/^\/atelier\/clients\/(\d+)\/vehicule$/);
  if (cv && req.method === 'POST') {
    const f = await req.formData();
    const g = (k) => String(f.get(k) ?? '').trim();
    // one of: retirer (sold, kept greyed), remettre, effacer (for good), or a car to add
    const act = ['retirer', 'remettre', 'effacer'].find((k) => f.has(k));
    const add = act ? null : [[g('marque'), g('modele')].filter(Boolean).join(' '), /^(19|20)\d{2}$/.test(g('annee')) ? `(${g('annee')})` : ''].filter(Boolean).join(' ') + (g('plaque') ? ` — ${g('plaque').toUpperCase()}` : '');
    const r = await db(env, 'client/vehicle', { id: Number(cv[1]), add, remove: act === 'retirer' ? g('retirer') : null, restore: act === 'remettre' ? g('remettre') : null, purge: act === 'effacer' ? g('effacer') : null, plate: g('plaque') });
    const said = { retirer: 'Véhicule retiré : il reste affiché en grisé sur la fiche.', remettre: 'Véhicule remis dans ses véhicules.', effacer: 'Ancien véhicule effacé.' };
    return back(`/atelier/clients/${cv[1]}`, r.ok ? { ok: said[act] || 'Véhicule ajouté.' } : { err: r.error });
  }
  if (path === '/atelier/clients/nouveau' && req.method === 'GET') return clientCard(env, url, null);
  // a client file (Excel, CSV): sent, previewed, imported without duplicates
  if (path === '/atelier/clients/import' && req.method === 'GET') return importPage(env, url, now);
  if (path === '/atelier/clients/import' && req.method === 'POST') return importPost(req, env, now);
  if (path === '/atelier/clients' && req.method === 'POST') return clientSave(req, env, now);
  const m = path.match(/^\/atelier\/clients\/(\d+)(?:\/(supprimer|code|statut|devis|offres|campagnes|certificat|ecrire))?$/);
  // a certificate of fitting for a car that had no appointment in the agenda (10 December 2026)
  if (m && req.method === 'POST' && m[2] === 'certificat') {
    const f = await req.formData();
    const { client: c } = await db(env, 'client/get', { id: Number(m[1]) });
    if (!c) return back('/atelier/clients', { err: 'Client introuvable.' });
    const cars = String(c.vehicles || '').split(' · ').map((t) => t.trim()).filter(Boolean);
    const [car = '', plate = ''] = (cars[Number(f.get('vehicule')) || 0] || '').split(' — ');
    const r = await db(env, 'paper/add', { client: c.id, vehicle: car.trim(), plate: (plate || (cars.length < 2 ? c.plate : '') || '').trim(), now });
    if (!r.ok) return back(`/atelier/clients/${m[1]}`, { err: r.error });
    return redirect(`${bookingHref(`papier-${r.id}`)}/${['feux', 'phares'].includes(f.get('doc')) ? f.get('doc') : 'certificat'}`);
  }
  // taken off the campaigns by the workshop, or put back
  if (m && req.method === 'POST' && m[2] === 'campagnes') {
    const off = (await req.formData()).get('off') === '1';
    const r = await db(env, 'client/campaigns', { id: Number(m[1]), off, now });
    return back(`/atelier/clients/${m[1]}`, r.ok ? { ok: off ? 'Écarté des campagnes e-mail.' : 'Remis dans les campagnes e-mail.' } : { err: r.error });
  }
  // the offers of the campaigns: stopped or wanted again (said on the phone, at the workshop)
  if (m && req.method === 'POST' && m[2] === 'offres') {
    const off = (await req.formData()).get('off') === '1';
    const r = await db(env, 'client/news', { id: Number(m[1]), off, workshop: true, now });
    return back(`/atelier/clients/${m[1]}`, r.ok ? { ok: off ? 'Il ne recevra plus les campagnes e-mail.' : 'Il recevra de nouveau les campagnes e-mail.' } : { err: r.error });
  }
  // a quote written for a client of the file: a request opened for it, then its editor
  if (m && req.method === 'POST' && m[2] === 'devis') {
    const { client: c } = await db(env, 'client/get', { id: Number(m[1]) });
    if (!c) return back('/atelier/clients', { err: 'Client introuvable.' });
    const [car, plate] = String(c.vehicles || '').split(' · ')[0].split(' — ');
    const r = await db(env, 'request/add', { now, clientId: c.id, atelier: true, services: 'Devis rédigé à l’atelier', customer: { firstName: c.first, lastName: c.last, email: c.email, phone: c.phone, vehicle: car || '' } });
    await db(env, 'quote/devis-save', { id: r.requestId, devis: { atelier: true, vehicle: car || '', plate: (plate || c.plate || '').trim() } });
    return redirect(`/atelier/devis/${r.requestId}/rediger`);
  }
  // a prospect said to be a client (or back)
  if (m && req.method === 'POST' && m[2] === 'statut') {
    const client = (await req.formData()).get('client') === '1';
    const r = await db(env, 'client/status', { id: Number(m[1]), client, now });
    return back(`/atelier/clients/${m[1]}`, r.ok ? { ok: client ? 'C’est un client : il compte dans vos clients confirmés.' : r.confirmed ? 'Remis à zéro, mais il reste client (il a un rendez-vous ou un devis validé).' : 'Remis en prospect.' } : { err: r.error });
  }
  if (m && req.method === 'GET' && !m[2]) return clientCard(env, url, Number(m[1]));
  // « Écrire » (21 December 2026): an e-mail from the space, from a model or free
  if (m && req.method === 'GET' && m[2] === 'ecrire') return writePage(env, url, Number(m[1]));
  if (m && req.method === 'POST' && m[2] === 'ecrire') return writePost(req, env, url, Number(m[1]), now);
  if (m && req.method === 'POST' && m[2] === 'supprimer') {
    const f = await req.formData();
    if (!f.get('confirme')) return back(`/atelier/clients/${m[1]}`, { err: 'Cochez la case de confirmation pour supprimer.' });
    await db(env, 'client/delete', { id: Number(m[1]) });
    return back('/atelier/clients', { ok: 'Client supprimé du fichier.' });
  }
  if (m && req.method === 'POST' && m[2] === 'code') {
    const c = (await db(env, 'client/get', { id: Number(m[1]) })).client;
    if (!c) return back('/atelier/clients', { err: 'Client introuvable.' });
    const r = await referralFor(env, { owner: c.first || c.last, email: c.email, origin: `client-${c.id}`, clientId: c.id }, now);
    return back(`/atelier/clients/${c.id}`, { ok: `Code de parrainage de ${name(c)} : ${r.code}` });
  }
  if (path === '/atelier/premium' && req.method === 'GET') return premiumPage(env, url, now);
  if (path === '/atelier/premium' && req.method === 'POST') return premiumPost(req, env, now);
  if (path === '/atelier/codes' && req.method === 'GET') return codes(env, url, now);
  if (path === '/atelier/codes' && req.method === 'POST') return codesPost(req, env, now);
  if (path === '/atelier/stats') return redirect(`/stats?cle=${encodeURIComponent(env.STATS_KEY || '')}`);
  // the Google profile robot signs in to Google from the server's own address (the return address
  // registered at Google), not from atelier.solarcar37.fr
  if (path === '/atelier/fiche') return redirect(`${env.WORKER_URL || ''}/fiche-google?cle=${encodeURIComponent(env.STATS_KEY || '')}`);
  return page('Introuvable', '/atelier', '<h1>Page introuvable</h1><p><a href="/atelier">Retour à l’accueil</a></p>', url);
}

// ---------------------------------------------------------------- Devis (the quote discussions)
const STATUS_TAG = { nouveau: 'tag--new', envoye: 'tag--gold', reponse: 'tag--reply', lien: 'tag--link', valide: 'tag--ok', sans_suite: 'tag--off' };
/** the colour of each status (booking/atelier-look.js) */
const STATUS_C = { nouveau: 'var(--blue)', envoye: 'var(--gold)', reponse: 'var(--violet)', lien: 'var(--teal)', valide: 'var(--ok)', sans_suite: 'var(--dim)', relancer: 'var(--amber)', vus: '#f472b6' };
const statusTag = (s) => `<span class="tag ${STATUS_TAG[s] || 'tag--off'}">${esc(QUOTE_STATUS[s] || s)}</span>`;
const remindTag = '<span class="tag tag--warn">à relancer</span>';
/** « il y a 5 min » (kept up to date by the page's script) */
function ago(ms, now) {
  const s = Math.round((now - ms) / 1000);
  if (s < 50) return 'à l’instant';
  const m = Math.round(s / 60);
  if (m < 60) return `il y a ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `il y a ${h} h`;
  const j = Math.round(h / 24);
  if (j < 2) return 'hier';
  if (j < 7) return `il y a ${j} j`;
  return dayLabel(paris(ms).date, { day: 'numeric', month: 'short' });
}
const agoHtml = (ms, now) => `<time data-ago="${ms}">${esc(ago(ms, now))}</time>`;
const initials = (r) => (`${(r.first || '')[0] || ''}${(r.last || '')[0] || ''}`.toUpperCase() || '?');
/** « aujourd’hui 13 h 47 », « hier 18 h 02 », « 12 nov. » */
function when(ms, now) {
  if (!ms) return '';
  const d = paris(ms);
  const today = paris(now).date;
  const t = hour(d.time);
  if (d.date === today) return `aujourd’hui ${t}`;
  if (d.date === addDays(today, -1)) return `hier ${t}`;
  return `${dayLabel(d.date, { day: 'numeric', month: 'short', ...(d.date.slice(0, 4) === today.slice(0, 4) ? {} : { year: 'numeric' }) })} ${t}`;
}
const snippet = (s, n = 140) => {
  const t = String(s || '')
    .replace(/\s+/g, ' ')
    .trim();
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
};

async function quotesPage(env, url, now) {
  const want = url.searchParams.get('statut');
  // « à relancer »: the quotes sent, without news from the client for a while
  const relancer = want === 'relancer';
  // « Vus, sans réponse » (29 November 2026): opened by the client since your last message
  const vus = want === 'vus';
  const st = relancer ? 'envoye' : Object.hasOwn(QUOTE_STATUS, want) ? want : '';
  // « Rechercher » (16 December 2026): a name, a phone, a plate, a car, a quote's number
  const qs = String(url.searchParams.get('q') || '').trim().slice(0, 60);
  const [r, gm, lv] = await Promise.all([db(env, 'quotes/list', { status: st, now, q: qs }), gmailReady(env) ? gmailState(env) : { connected: false, unset: true }, relancer ? null : db(env, 'live', { now, limit: 0 })]);
  if (relancer) r.quotes = r.quotes.filter((q) => q.remind);
  if (vus) r.quotes = r.quotes.filter((q) => q.vu);
  // Gmail: connected (read at each visit, « Actualiser » to read now) or to connect
  const gmailBox = gm.connected
    ? `<section class="card gmail"><p><b>${ico('mail')} Gmail connecté</b>${gm.email ? ` · ${esc(gm.email)}` : ''} · lu ${esc(when(gm.lastSync || now, now))}${gm.error ? ` · <span class="err">${esc(gm.error)}</span>` : ''}</p><p class="hint">Lu tout seul chaque minute : vos réponses écrites depuis Gmail et celles des clients arrivent dans leur devis, et le statut suit.</p><div class="btns"><form method="post" action="/atelier/gmail/sync"><button class="small">${ico('mail')} Lire Gmail maintenant</button></form><form method="post" action="/atelier/gmail/deconnexion"><button class="ghost small">Déconnecter</button></form></div></section>`
    : gm.unset
      ? ''
      : `<section class="card gmail"><p><b>${ico('mail')} Connecter votre Gmail</b></p><p class="hint">Pour que vos réponses envoyées depuis Gmail (et celles des clients) arrivent ici, et que le statut passe tout seul à « Devis envoyé ». Seuls les e-mails échangés avec vos clients en attente de devis sont lus.</p>${gm.unset ? '<p class="hint">Bientôt disponible : la connexion Gmail reste à activer côté serveur.</p>' : '<a class="btn small" href="/atelier/gmail/connexion">Connecter Gmail</a>'}</section>`;
  const total = Object.values(r.counts).reduce((a, b) => a + b, 0);
  const remindN = relancer ? r.quotes.length : lv.remind;
  const chip = (k, label, n) => `<a href="/atelier/devis${k || qs ? `?${new URLSearchParams([...(k ? [['statut', k]] : []), ...(qs ? [['q', qs]] : [])]).toString().replace(/&/g, '&amp;')}` : ''}"${k === (relancer ? 'relancer' : vus ? 'vus' : st) ? ' aria-current="page"' : ''} style="--c:${STATUS_C[k] || 'var(--dim)'}">${k ? '<i></i>' : ''}${esc(label)} <b>${n}</b></a>`;
  const card = (q) => `<a class="q q--${q.remind ? 'remind' : esc(q.status)}${q.unread ? ' q--unread' : ''}" href="/atelier/devis/${q.id}"><span class="q__n">n°${q.id}</span>
<span><span class="q__who">${q.unread ? '<span class="dot" aria-label="Nouveau message"></span>' : ''}${esc(q.company ? `${q.company} · ${name(q)}` : name(q))}</span><span class="q__what">${esc([q.vehicle, q.services].filter(Boolean).join(' · ') || 'Demande de devis')}</span></span>
<span class="q__side">${statusTag(q.status)}${q.remind ? remindTag : ''}${q.viewed_at ? `<span class="tag tag--vu${q.vu ? ' is-on' : ''}" title="${esc(`Consulté ${q.views} fois${q.viewed_device ? `, dernière fois sur ${q.viewed_device}` : ''}`)}">👀 Vu ${esc(when(q.viewed_at, now))}</span>` : ''}<small>${esc(when(Math.max(q.at, q.last_at || 0), now))}${q.amount ? ` · ${eur(q.amount)}` : ''}</small></span>
${q.last_text ? `<span class="q__last">${q.last_dir === 'out' ? 'Vous : ' : ''}${esc(snippet(q.last_text))}</span>` : ''}</a>`;
  // on a phone, a card slid to the left shows three statuses, one tap each (the page's script)
  const swipe = (q) => `<div class="qswipe" data-swipe><div class="qswipe__acts" aria-label="Changer le statut">${[['envoye', 'Envoyé', 'var(--blue)'], ['valide', 'Validé', 'var(--ok)'], ['sans_suite', 'Sans suite', 'var(--dim)']]
    .filter(([k]) => k !== q.status)
    .map(([k, l, c]) => `<form method="post" action="/atelier/devis/${q.id}/statut"><input type="hidden" name="statut" value="${k}"><input type="hidden" name="retour" value="liste"><button style="--c:${c}">${esc(l)}</button></form>`)
    .join('')}</div>${card(q)}</div>`;
  const d = r.delays || { remind: 7, close: 14 };
  // what a card is found by, as it is typed (the page's script), before « Entrée » searches them all
  const findText = (q) => plain([q.first, q.last, q.company, q.email, q.vehicle, q.services, q.plate, q.dplate, ...[q.plate, q.dplate].map((x) => String(x || '').replace(/[^a-z0-9]/gi, '')), q.number, `n°${q.id}`, String(q.phone || '').replace(/\D/g, '')].filter(Boolean).join(' '));
  const keep = want ? `<input type="hidden" name="statut" value="${esc(want)}">` : '';
  const search = `<form class="qsearch" method="get" action="/atelier/devis" role="search" data-qsearch>${keep}${ico('search')}<input type="search" name="q" value="${esc(qs)}" placeholder="Rechercher : nom, téléphone, plaque, voiture, n° de devis" aria-label="Rechercher un devis" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" data-noemoji>${qs ? `<a class="qsearch__x" href="/atelier/devis${want ? `?statut=${esc(want)}` : ''}" aria-label="Effacer la recherche">✕</a>` : ''}</form>
${qs ? `<p class="dim qsearch__n">${r.quotes.length ? `${r.quotes.length} demande${r.quotes.length > 1 ? 's' : ''} pour « ${esc(qs)} »${r.quotes.length >= 300 ? ' (les 300 plus récentes)' : ''}` : `Aucune demande pour « ${esc(qs)} »`}${st || relancer || vus ? ' dans ce filtre' : ''}. <a href="/atelier/devis${want ? `?statut=${esc(want)}` : ''}">Tout afficher</a></p>` : ''}<p class="dim qsearch__n" data-qsearch-none hidden>Rien dans cette liste : touchez « Entrée » pour chercher dans toutes les demandes.</p>`;
  const body = `<div class="pagehead"><h1>Demandes de <em>devis</em></h1><a class="btn small" href="/atelier/devis/nouveau">${ico('plus')} Nouveau devis</a></div>
<p class="lead">Répondez ici ou depuis Gmail : le statut suit tout seul${d.remind ? ` (à relancer après ${d.remind} jours sans nouvelles)` : ''}.</p>
<nav class="chips chips--scroll" aria-label="Filtrer par statut">${chip('', 'Toutes', total)}${Object.entries(QUOTE_STATUS)
    .map(([k, v]) => chip(k, v, r.counts[k] || 0))
    .join('')}${remindN || relancer ? chip('relancer', 'À relancer', remindN) : ''}${r.vus || vus ? chip('vus', 'Vus, sans réponse', vus ? r.quotes.length : r.vus) : ''}</nav>
${search}
${qs ? '' : gmailBox}
${r.quotes.length ? `<div class="qlist">${r.quotes.map((q) => `<div class="qitem" data-find="${esc(findText(q))}">${swipe(q)}${q.remind ? relanceActs(q, 'liste') : relanceNext(q, d, now)}</div>`).join('')}</div>` : qs ? '' : `<section class="card"><p class="empty">${st ? 'Aucune demande ici pour le moment.' : 'Les demandes de devis envoyées depuis le site arriveront ici.'}</p></section>`}`;
  return page('Devis', '/atelier/devis', body, url, { refresh: true, now });
}

const VIA = { site: 'formulaire du site', mail: 'e-mail', gmail: 'depuis Gmail', atelier: 'depuis l’atelier', lien: 'Nouveau RDV' };
function filesHtml(files) {
  if (!files?.length) return '';
  return `<span class="files">${files
    .map((f) =>
      f.id && /^image\/(jpeg|png|webp|gif|avif)$/.test(f.type)
        ? `<a href="/atelier/fichier/${f.id}" target="_blank" rel="noopener"><img src="/atelier/fichier/${f.id}" alt="${esc(f.name)}" loading="lazy"></a>`
        : f.id
          ? `<a class="file" href="/atelier/fichier/${f.id}" target="_blank" rel="noopener">${ico('file')}${esc(f.name)}</a>`
          : `<span class="file" title="Trop lourd pour être gardé ici : il est dans l’e-mail">${ico('clip')}${esc(f.name)}</span>`
    )
    .join('')}</span>`;
}

/** the length of an appointment, guessed from what was asked (the workshop corrects it) */
const guessMinutes = (s) => {
  const t = String(s || '').toLowerCase();
  if (/ciel/.test(t)) return 480;
  if (/covering|déchrom|dechrom/.test(t)) return 240;
  if (/detailing|polissage|céramique|ceramique/.test(t)) return 240;
  if (/vitre|teint|film|solaire/.test(t)) return 180;
  if (/pare-brise|phares/.test(t)) return 120;
  if (/feux/.test(t)) return 90;
  return 120;
};
// (up to 80 h: a big job, 28 November 2026)
const LENGTHS = [30, 60, 90, 120, 150, 180, 210, 240, 300, 360, 420, 480, 600, 720, 960, 1200, 1440, 1920, 2400, 2700, 3000, 3300, 3600, 3900, 4200, 4500, 4800];
/** GET /atelier/devis/:id/code?c=&montant=&label=&acompte=: { ok, text, code, percent, amount, services } */
async function codeCheck(env, url, id, now) {
  const g = (k) => String(url.searchParams.get(k) ?? '').trim();
  const { quote: r } = await db(env, 'quote/get', { id });
  const before = jsonOf(r?.devis, null);
  const code = referralCode(g('c'));
  const old = [before?.offer, before].find((x) => x?.code === code) || null;
  const x = r && code ? await db(env, 'quote/code', { id, code, before: old, now }) : { ok: false, error: 'Tapez un code.' };
  const unit = numOf(g('montant')) || 0;
  let out = { ok: false, text: x.error };
  if (x.ok) {
    const name = `${codeLabel(x)}${x.day ? `, terminé depuis mais valable le jour de sa demande (${dateOf(x.day)})` : x.kept ? ', déjà accordé' : ''}`;
    const off = unit ? codeAmount(x, [{ label: g('label') || r.services, qty: 1, unit }]) : 0;
    const total = Math.round((unit - off) * 100) / 100;
    out = { ok: true, code: x.code, percent: x.percent || 0, amount: x.amount || 0, services: x.services || [], label: codeLabel(x), text: `${name}.` };
    if (g('montant') || url.searchParams.has('montant')) {
      if (!unit) out.text = `${name}. Indiquez le montant convenu.`;
      else if (!off) out = { ok: false, text: `Le code ${x.code} ne s’applique pas à cette prestation.` };
      else out.text = `${name} : ${eur(unit)} − ${eur(off)} = ${eur(total)} pour ${r.first || 'le client'}, acompte ${eur(quoteDeposit({ acompte: g('acompte'), acompteType: 'amount' }, total).amount)}.`;
    }
  }
  return new Response(JSON.stringify(out), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
}
/** the codes to propose for a request (booking/store.js quoteCodes), one touch each */
const codeTouch = (codes, cur = '') =>
  codes?.length
    ? `<div class="cardchips">${codes.map((x) => `<button type="button" class="slot${x.code === cur ? ' is-on' : ''}" data-ocode="${esc(x.code)}">${esc(x.code)} · ${x.percent ? `−${String(x.percent).replace('.', ',')} %` : `−${eur(x.amount)}`}${codeFrom(x) ? ` <small>(${esc(codeFrom(x))})</small>` : ''}</button>`).join('')}</div>`
    : '';
const codeFrom = (x) => (x.from === 'demande' ? 'dans sa demande' : x.from === 'pro' ? 'son code pro' : x.from === 'premium' ? 'sa carte Premium' : x.day ? 'valable le jour de sa demande' : '');
/** the price agreed: the service, the price, the appointment's length, the deposit */
const offerFields = (r, offer) => `<div class="row"><div><label for="o-label">Prestation convenue</label><input id="o-label" name="offre_label" value="${esc(offer?.label || r.services || '')}" placeholder="ex. Vitres teintées arrière — utilitaire"></div><div><label for="o-duree">Durée du rendez-vous</label><select id="o-duree" name="offre_duree">${LENGTHS.map((m) => `<option value="${m}"${(offer?.minutes || guessMinutes(r.services)) === m ? ' selected' : ''}>${esc(m === 480 ? '8 h (1 journée)' : formatDuration(m))}</option>`).join('')}</select></div></div>
<label for="o-acompte">Acompte (€, facultatif)</label><input id="o-acompte" name="offre_acompte" inputmode="decimal" value="${esc(offer?.acompte ? String(offer.acompte).replace('.', ',') : '')}" placeholder="vide : ${Math.round(R.depositRate * 100)} % du prix">`;
/** the price agreed and its code, side by side; under them, what the client pays (as it is typed) */
const priceFields = (r, offer, codes, { id = 'q', code = 'offre_code', required = false, label = 'Montant convenu (€)' } = {}) => `<div class="row"><div><label for="${id}-amount">${label}</label><input id="${id}-amount" name="montant" inputmode="decimal"${required ? ' required' : ''} value="${offer || r.amount ? esc(String(offer ? offer.unit : r.amount).replace('.', ',')) : ''}" placeholder="ex. 320"></div><div><label for="${id}-code">Code promo, pro ou parrainage (facultatif)</label><input id="${id}-code" name="${code}" data-ocodein="/atelier/devis/${r.id}/code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="24" style="text-transform:uppercase" value="${esc(offer?.code || '')}" placeholder="ex. PRO-GARAGE">${codeTouch(codes, offer?.code)}</div></div><p class="hint osum" data-osum aria-live="polite"${offer?.code ? '' : ' hidden'}>${offer?.code ? `${esc(offer.codeLabel || offer.code)} : ${eur(offer.unit)} − ${eur(offer.codeOff)} = ${eur(offer.unit - offer.codeOff)}.` : ''}</p>`;
/** « Réservation en ligne »: open (the link to copy for a text message), or to open */
function offerCard(r, offer, link, codes) {
  const url = `${String(B.siteUrl).replace(/\/$/, '')}/devis/?n=${r.id}&t=${r.token}`;
  const booked = link && ['paye', 'confirme'].includes(link.status);
  if (booked) return '';
  const net = offer ? Math.round((offer.unit - (offer.code ? offer.codeOff || 0 : 0)) * 100) / 100 : 0;
  const dep = offer ? quoteDeposit(offer, net).amount : 0;
  const fields = offerFields(r, offer)
    .replace('name="offre_label"', 'name="prestation"')
    .replace('name="offre_duree"', 'name="duree"')
    .replace('name="offre_acompte"', 'name="acompte"')
    .replace(/id="o-/g, 'id="oc-')
    .replace(/for="o-/g, 'for="oc-');
  const form = `<form method="post" action="/atelier/devis/${r.id}/offre">${priceFields(r, offer, codes, { id: 'oc', code: 'code', required: true, label: 'Prix convenu (€)' })}${fields}<button class="small">${ico('cal')} ${offer ? 'Mettre à jour' : 'Ouvrir la réservation en ligne'}</button></form>`;
  return offer
    ? `<section class="card offercard" id="offre"><h2>${ico('cal')} Réservation en ligne</h2><p class="offercard__ok">${ico('check')}<span>${esc(r.first || 'Le client')} peut réserver : <b>${esc(offer.label)}</b>, ${offer.code ? `${eur(net)} (${eur(offer.unit)} − ${eur(offer.codeOff)}, ${esc(offer.codeLabel)})` : eur(offer.unit)}, ${esc(formatDuration(offer.minutes))}, acompte ${eur(dep)}.</span></p><p class="dim" style="margin:0 0 10px">Depuis « J’accepte ce devis » dans son e-mail, ou ce lien (SMS, WhatsApp) :</p><div class="btns" style="margin:0 0 12px"><button type="button" class="small" data-copy="${esc(url)}">${ico('clip')} Copier le lien</button>${r.phone ? `<a class="btn ghost small" href="sms:${esc(tel(r.phone))}?body=${encodeURIComponent(`Bonjour ${r.first || ''}, voici le lien pour choisir votre rendez-vous et régler l’acompte : ${url}`)}">${ico('phone')} Par SMS</a>` : ''}</div><details><summary class="dim">Modifier ou retirer</summary>${form}<form method="post" action="/atelier/devis/${r.id}/offre"><input type="hidden" name="retirer" value="1"><button class="ghost small">Retirer la réservation en ligne</button></form></details></section>`
    : `<section class="card offercard" id="offre"><h2>${ico('cal')} Réservation en ligne</h2><p class="dim" style="margin:-4px 0 12px">Un prix convenu sans devis rédigé ? Ouvrez la réservation : avec son lien, ${esc(r.first || 'le client')} choisit son créneau dans l’agenda et paie l’acompte. Rien n’est envoyé : vous copiez le lien, ou il passe par « J’accepte ce devis ».</p>${form}</section>`;
}

/** a price range typed (« de … à … € »): { from, to } (one of them only: « à partir de »), else null */
function rangeOf(a, b) {
  const n = (v) => numOf(String(v ?? '').replace(/€/g, ''));
  let [from, to] = [n(a), n(b)];
  if (from != null && to != null && to < from) [from, to] = [to, from];
  return from > 0 || to > 0 ? { from: from > 0 ? from : null, to: to > 0 ? to : null } : null;
}
const rangeText = (x) => (x.from && x.to ? (x.from === x.to ? eur(x.from) : `entre ${eur(x.from)} et ${eur(x.to)}`) : x.from ? `à partir de ${eur(x.from)}` : `jusqu’à ${eur(x.to)}`);
/** what the workshop may need to price a request, ticked under « Répondre »: [chip, words] */
const NEEDS = {
  modele: ['Modèle exact, année', 'le modèle exact et l’année du véhicule'],
  photos: ['Photos', 'quelques photos du véhicule'],
  vitres: ['Vitres à teinter', 'les vitres à teinter (l’arrière seulement, ou l’ensemble)'],
  teinte: ['Teinte souhaitée', 'la teinte souhaitée (le pourcentage, plus ou moins foncé)'],
  etat: ['État actuel', 'l’état actuel (un ancien film à retirer, des rayures…)'],
  dispo: ['Disponibilités', 'vos disponibilités pour passer à l’atelier'],
};
const needsOf = (f) => [...new Set(f.getAll('manque').map(String))].filter((k) => Object.hasOwn(NEEDS, k)).map((k) => NEEDS[k][1]);
const andList = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} et ${xs.at(-1)}` : xs[0] || '');
/** the first answer, in the workshop's words when Claude cannot write it: thanks, the range (else
 *  what is needed to price it), the workshop to come to or call */
function replyTemplate(r, range, need = []) {
  const cp = carParts(r.vehicle || '');
  const car = [cp.make, cp.model].filter(Boolean).join(' ');
  const out = [`Bonjour ${r.first || ''},`.replace(' ,', ','), `Merci pour votre message et votre demande${car ? ` concernant votre ${car}` : ''}.`];
  if (range) out.push(`Pour ce que vous décrivez, comptez **${rangeText(range)}**, selon le véhicule et le travail à prévoir. Nous vous ferons le devis exact dès que nous aurons tous les éléments.`);
  if (need.length) out.push(`${range ? 'Pour le devis exact' : 'Pour vous faire un devis précis'}, pourriez-vous nous indiquer ${andList(need)} ?`);
  else if (!range) out.push('Pour vous faire un devis précis, pourriez-vous nous en dire un peu plus, ou nous envoyer quelques photos ?');
  out.push(`Vous pouvez aussi passer à l’atelier ou nous appeler au ${B.phone} : nous vous conseillons volontiers 😊`);
  out.push(`Bien cordialement,\n\n${signature()}`);
  return out.join('\n\n');
}

async function quotePage(env, url, id, now) {
  const [{ quote: r, messages, link }, { delays: dl }, { codes = [] }] = await Promise.all([db(env, 'quote/get', { id }), db(env, 'quotes/delays', { now }), db(env, 'quote/codes', { id, now }).catch(() => ({}))]);
  if (!r) return page('Devis', '/atelier/devis', '<h1>Demande introuvable</h1><p><a href="/atelier/devis">Retour aux devis</a></p>', url);
  const who = name(r);
  const bubble = (m) => {
    if (m.dir === 'note') return `<p class="note">${esc(m.text)} · ${esc(when(m.at, now))}</p>`;
    const out = m.dir === 'out';
    const by = out ? 'Vous' : m.sender || who;
    return `<div class="b b--${out ? 'out' : 'in'}">${esc(m.text)}${filesHtml(m.files)}<span class="b__meta">${esc(by)} · ${esc(when(m.at, now))}${VIA[m.via] ? ` · ${esc(VIA[m.via])}` : ''}</span></div>`;
  };
  const relay = !!String(env.QUOTE_REPLY || '').trim();
  // waiting for the client for a while: a reminder ready to send (dl, read above)
  const talk = messages.filter((m) => m.dir === 'in' || m.dir === 'out');
  const quiet = Math.max(r.status_at || 0, talk.length ? talk.at(-1).at : 0);
  const days = Math.floor((now - quiet) / DAY);
  const remind = r.status === 'envoye' && dl.remind && now - quiet > dl.remind * DAY;
  const draft = remind ? relanceMessage(r, sentOf(jsonOf(r.devis, null)), now) : r.reply_draft || (talk.some((m) => m.dir === 'out') ? `Bonjour ${r.first || ''},\n\n` : replyTemplate(r, null));
  const remindBox = remind ? `<section class="msg msg--warn relbox"><p style="margin:0 0 10px">${ico('clock')} Sans nouvelles de ${esc(r.first || 'ce client')} depuis ${days} jours : la relance est prête.${dl.close ? ` Sans réponse, la demande passera en « Sans suite » dans ${Math.max(1, dl.close - days)} jour${dl.close - days > 1 ? 's' : ''}.` : ''}</p>${relanceActs(r, 'fiche')}<p class="hint" style="margin:8px 0 0">Pour l’écrire autrement : le message est aussi dans « Répondre », plus bas, à modifier avant l’envoi.</p></section>` : '';
  const written = jsonOf(r.devis, null);
  const offer = !written?.sent && written?.offer?.unit > 0 ? written.offer : null;
  const redo = written?.sent && !written?.prev
    ? `<form method="post" action="/atelier/devis/${r.id}/refaire" class="inline"><button class="ghost small" data-confirm="Refaire le devis de zéro ? Un devis vierge s’ouvre (nouveau numéro) ; ${esc(written.number || 'le devis envoyé')} reste valable pour ${esc(r.first || 'le client')} jusqu’à l’envoi du nouveau.">${ico('plus')} Refaire le devis</button></form>`
    : written && !written.sent && written.lines?.length
      ? `<form method="post" action="/atelier/devis/${r.id}/refaire" class="inline"><button class="ghost small" data-confirm="Vider ce devis et repartir de zéro ?">Repartir de zéro</button></form>`
      : '';
  const devisCard = `<section class="card devcta"><div><h2>${ico('doc')} ${written?.sent ? 'Devis envoyé' : written?.prev ? 'Nouveau devis en cours' : 'Rédiger le devis'}</h2><p class="dim" style="margin:0">${written?.sent ? `${esc(written.number || '')} · ${eur(written.total || 0)} · envoyé le ${esc(dateOf(written.sent))}` : written?.prev ? `${esc(written.number || '')} remplacera ${esc(written.prev.number || 'le devis')} (${eur(written.prev.total || 0)}, envoyé le ${esc(dateOf(written.prev.sent))}), qui reste valable pour le client d’ici là.` : written ? 'Le devis est commencé : reprenez-le, puis envoyez-le.' : 'Quand vous avez le prix définitif : prérempli d’après la demande (véhicule, prestations, prix, temps de travail), vous vérifiez puis vous l’envoyez.'}</p></div><div class="btns" style="margin:0">${redo}<a class="btn small" href="/atelier/devis/${r.id}/rediger">${ico('doc')} ${written?.sent ? 'Voir / renvoyer' : written ? 'Reprendre le devis' : 'Faire le devis'}</a></div></section>`;
  // no quote sent yet: the quote first; a plain message, folded
  const fold = (form) => (written?.sent || remind || r.status === 'reponse' ? form : `<details class="qfold"><summary>${ico('send')} Écrire un simple message à ${esc(r.first || who)} (sans devis)</summary>${form}</details>`);
  // (before any quote: the answer first — a question, a range of prices —, the quote when the price
  // is sure; a price agreed and the online booking, if wanted, under « Prix convenu »)
  const first = !written?.sent && !remind;
  const withPrice = !!(offer || written?.sent);
  const form = `<form class="card composer" method="post" action="/atelier/devis/${r.id}/repondre" enctype="multipart/form-data" id="repondre">
<h2>${ico('send')} Répondre à ${esc(r.first || who)}</h2>${first ? `<p class="dim" style="margin:-6px 0 12px">Une question, une fourchette de prix : pas besoin de devis pour répondre. Le devis viendra quand vous aurez le prix définitif.</p>` : ''}
${first ? `<div class="replyai"><div class="row"><div><label for="q-de">Fourchette de prix (facultatif) : de</label><input id="q-de" name="de" inputmode="decimal" placeholder="ex. 250"></div><div><label for="q-a">à (€)</label><input id="q-a" name="a" inputmode="decimal" placeholder="ex. 350"></div></div><fieldset class="askfor"><legend>Ce qu’il vous faut pour chiffrer (facultatif)</legend>${Object.entries(NEEDS).map(([k, v]) => `<label class="askfor__c"><input type="checkbox" name="manque" value="${k}"><span>${esc(v[0])}</span></label>`).join('')}</fieldset><button class="ghost small" formaction="/atelier/devis/${r.id}/reponse-redigee" formenctype="application/x-www-form-urlencoded" formnovalidate>${ico('bolt')} Rédiger la réponse pour moi</button><p class="hint" style="margin:6px 0 12px">${draftOn(env) ? 'Écrite pour sa demande, avec les questions cochées : sans fourchette, aucun prix n’est cité.' : 'Une réponse simple : la fourchette si vous en donnez une, les questions cochées.'}</p></div>` : ''}
<label for="q-msg">Message</label><textarea id="q-msg" name="message" placeholder="Votre réponse, une question…">${esc(draft)}</textarea>
<label for="q-files">Pièces jointes (photos, PDF)</label><input id="q-files" name="fichiers" type="file" multiple>
<details class="fold replyopts"${withPrice ? ' open' : ''}><summary>${ico('euro')} ${written?.sent ? 'Prix convenu, bouton « J’accepte » (facultatif)' : 'Prix convenu, code promo, créneau en ligne (facultatif)'}</summary>
${written?.sent ? `<div class="row"><div><label for="q-amount">Montant convenu (€)</label><input id="q-amount" name="montant" inputmode="decimal" value="${r.amount ? esc(String(r.amount).replace('.', ',')) : ''}" placeholder="ex. 1 190"></div></div>` : priceFields(r, offer, codes)}
<div class="checks"><label><input type="checkbox" name="accepter" value="1"${withPrice && r.status !== 'valide' ? ' checked' : ''}> Ajouter le bouton « J’accepte ce devis »</label></div>
${written?.sent ? '' : `<fieldset class="offerbox"><legend>${ico('cal')} Le client réserve en ligne</legend><p class="hint" style="margin:0 0 10px">Avec un montant et le bouton « J’accepte ce devis » : il choisit son créneau dans l’agenda et paie l’acompte, sans vous appeler.</p>${offerFields(r, offer)}</fieldset>`}</details>
<button>${ico('send')} Envoyer à ${esc(r.first || 'le client')}</button>
<p class="hint">Part de ${esc(B.email)}${relay ? ' ; sa réponse revient ici et dans votre Gmail' : ''}. Une copie arrive dans votre Gmail.</p></form>`;
  // (before any quote: the two ways, side by side — a plain exchange for what is missing, or the quote)
  const begun = !!(written && !written.sent && (written.lines?.length || written.prev));
  const tile = (href, icon, title, text, main = false, extra = '') => `<a class="qpath__opt${main ? ' qpath__opt--main' : ''}" href="${href}"${extra}><span class="qpath__ico">${ico(icon)}</span><b>${title}</b><span>${text}</span></a>`;
  const paths = `<section class="card qpath" aria-label="Que faire pour cette demande"><h2>Que faites-vous pour ${esc(r.first || 'cette demande')} ?</h2>${begun && written.lines?.length ? `<p class="dim" style="margin:-6px 0 12px">Devis commencé : ${esc(eur(devisSums(written).total))}. <a href="/atelier/devis/${r.id}/rediger">Le reprendre</a></p>` : ''}<div class="qpath__grid">${[
    tile('#repondre', 'chat', 'Juste un message', 'Pas de devis : une question, des photos, une fourchette de prix.', false, ' data-qpath-reply'),
    tile(`/atelier/devis/${r.id}/rediger?mode=seul`, 'doc', 'Devis seul', 'Rédigé ici (numéroté dans Abby), envoyé sans bouton : déjà accepté, ou pour qu’il l’ait.'),
    tile(`/atelier/devis/${r.id}/rediger?mode=reserver`, 'cal', 'Devis + son créneau', 'Il choisit son créneau en ligne selon le temps que vous estimez, et règle l’acompte.', true),
    tile(`/atelier/rdv/nouveau?client=${r.client_id}&amp;devis=${r.id}`, 'card', 'RDV + lien d’acompte', 'Vous fixez la date (ou les blocs d’un gros chantier) : il reçoit le lien de paiement.'),
    tile(`/atelier/devis/${r.id}/rediger?mode=rdv`, 'send', 'Devis + RDV fixé + acompte', 'Vous rédigez le devis et fixez la date : un seul e-mail avec le devis, son rendez-vous et le bouton pour régler l’acompte.', false, ' style="grid-column:1/-1"'),
  ].join('')}</div></section>`;
  const composer = r.email
    ? first
      ? `${paths}${form}${begun ? devisCard : ''}`
      : `${devisCard}${fold(form)}`
    : `${devisCard}<section class="card"><p class="empty">Ce client n’a pas d’adresse e-mail : appelez-le (le devis PDF s’imprime ou se télécharge).</p></section>`;
  const status = `<form class="card" method="post" action="/atelier/devis/${r.id}/statut"><h2>Suivi</h2>
<label for="q-status">Statut</label><select id="q-status" name="statut">${Object.entries(QUOTE_STATUS)
    .map(([k, v]) => `<option value="${k}"${k === r.status ? ' selected' : ''}>${esc(v)}</option>`)
    .join('')}</select>
<label for="q-amount2">Montant (€)</label><input id="q-amount2" name="montant" inputmode="decimal" value="${r.amount ? esc(String(r.amount).replace('.', ',')) : ''}">
<button class="small">Enregistrer</button>${
    r.status === 'sans_suite' ? `<p class="hint" style="margin:12px 0 0">Classé sans suite : s’il répond, la demande revient toute seule en « ${esc(QUOTE_STATUS.reponse)} ».</p>` : ''
  }</form>${
    !['sans_suite', 'valide'].includes(r.status)
      ? `<form method="post" action="/atelier/devis/${r.id}/statut" class="card"><input type="hidden" name="statut" value="sans_suite"><p class="dim" style="margin:0 0 10px">Déjà relancé, pas de réponse ? Rangez la demande : plus de relance ; s’il répond un jour, elle revient toute seule dans les devis en cours.</p><button class="ghost small">${ico('check')} Classer sans suite</button></form>`
      : ''
  }
<form class="card" method="post" action="/atelier/devis/${r.id}/supprimer"><details><summary class="danger-link">${ico('trash')} Supprimer cette demande</summary>
<p class="hint">La demande, ses messages et ses photos sont effacés ; la fiche du client reste.</p>
<div class="checks"><label><input type="checkbox" name="confirme" value="1" required> Je confirme</label></div><button class="danger small">Supprimer définitivement</button></details></form>`;
  // the payment link sent for it, else the button to send one (« Nouveau RDV », the client filled in)
  const linkWhen = link?.date ? `${cap(dayLabel(link.date, { weekday: 'long', day: 'numeric', month: 'long' }))} à ${hour(link.time)}` : '';
  const payCard = link
    ? `<section class="card"><h2>${ico('send')} Rendez-vous</h2><p style="margin:0 0 10px">${linkTag(link.status)}</p><p class="dim" style="margin:0 0 12px">${esc(linkWhen)}${link.mode !== 'none' ? ` · ${link.mode === 'full' ? 'règlement' : 'acompte'} ${eur(link.due)} sur ${eur(link.total)}` : ` · ${eur(link.total)} sur place`}</p><div class="btns"><a class="btn ghost small" href="/atelier/rdv/lien/${link.id}">Voir le lien</a>${link.status === 'expire' || link.status === 'annule' ? `<a class="btn small" href="/atelier/rdv/nouveau?client=${r.client_id}&amp;devis=${r.id}">${ico('send')} Nouveau lien</a>` : ''}</div></section>`
    : r.status !== 'valide'
      ? `<section class="card"><h2>${ico('cal')} Le client est d’accord ?</h2><p class="dim" style="margin:0 0 12px">Fixez le rendez-vous (une date, ou les blocs d’un gros chantier), prérempli d’après le devis : il reçoit le lien de paiement de l’acompte, le devis passe en « ${esc(QUOTE_STATUS.lien)} », puis en « ${esc(QUOTE_STATUS.valide)} » dès qu’il a payé.</p><a class="btn small" href="/atelier/rdv/nouveau?client=${r.client_id}&amp;devis=${r.id}">${ico('send')} RDV + lien d’acompte</a> <a class="btn ghost small" href="/atelier/rencontre?devis=${r.id}" style="margin-top:8px">${ico('chat')} RDV sans prestation</a><p class="hint" style="margin:10px 0 0">Il veut passer voir, en parler devant la voiture ? « RDV sans prestation » : un créneau bloqué (30 min par défaut), sans acompte, et sa confirmation par e-mail.</p></section>`
      : `<section class="card"><h2>${ico('cal')} Caler le rendez-vous</h2><p class="dim" style="margin:0 0 12px">Devis accepté : bloquez son rendez-vous dans l’agenda, prérempli d’après le devis (une date, ou les blocs d’un gros chantier). Acompte déjà reçu, sur place ou lien de paiement : à vous de choisir ; « Enregistrer sans envoyer » n’écrit rien au client.</p><a class="btn small" href="/atelier/rdv/nouveau?client=${r.client_id}&amp;devis=${r.id}">${ico('cal')} Caler le rendez-vous</a> <a class="btn ghost small" href="/atelier/rencontre?devis=${r.id}" style="margin-top:8px">${ico('chat')} RDV sans prestation</a><p class="hint" style="margin:10px 0 0">Il veut passer voir, en parler devant la voiture ? « RDV sans prestation » : un créneau bloqué (30 min par défaut), sans acompte, et sa confirmation par e-mail.</p></section>`;
  const facts = [
    ['Demandée', when(r.at, now)],
    ['Véhicule', r.vehicle],
    ['Prestation(s)', r.services],
    ['Rendez-vous souhaité', r.wish || 'indifférent'],
    ['Nous a connus', r.source],
    ['Montant', r.amount ? eur(r.amount) : ''],
    ['Devis consulté', r.viewed_at ? `${r.views} fois · dernière fois ${when(r.viewed_at, now)}${r.viewed_device ? ` (${r.viewed_device})` : ''}` : ''],
  ].filter(([, v]) => v);
  // « Prendre RDV » (16 December 2026): at the top, the booking form filled in from the quote; its
  // appointment once made
  const linkOn = link && !['expire', 'annule'].includes(link.status);
  const rdvButton = `<div class="btns qacts">${
    linkOn
      ? `<a class="btn ghost small" href="/atelier/rdv/lien/${link.id}">${ico('cal')} Voir le RDV${link.date ? ` du ${esc(dayLabel(link.date, { weekday: 'short', day: 'numeric', month: 'short' }))}` : ''}</a>`
      : `<a class="btn small" href="/atelier/rdv/nouveau?client=${r.client_id}&amp;devis=${r.id}">${ico('cal')} Prendre RDV</a><span class="hint qacts__h">${written?.lines?.length || written?.prev?.lines?.length ? 'avec tout le devis prérempli' : 'le client et sa voiture préremplis'}</span>`
  }</div>`;
  const body = `<a class="crumb" href="/atelier/devis">${ico('back')} Tous les devis</a>
<div class="qhead"><span class="avatar" aria-hidden="true">${esc(initials(r))}</span><div><h1>Devis <em>n°${r.id}</em></h1><span class="dim">${esc(who)} · ${esc([r.vehicle, r.services].filter(Boolean).join(' · '))}</span></div><span class="right">${statusTag(r.status)}</span>${r.phone ? `<a class="btn small qhead__call" href="tel:${esc(tel(r.phone))}">${ico('phone')} Appeler</a>` : ''}</div>
${rdvButton}
${remindBox}<div class="dgrid"><div><section class="thread" aria-label="Discussion">${messages.map(bubble).join('')}</section>${composer}</div>
<aside><section class="card"><h2>${ico('user')} ${esc(who)}</h2><div class="btns" style="margin:0 0 14px">${r.phone ? `<a class="btn small" href="tel:${esc(tel(r.phone))}">${ico('phone')} ${esc(r.phone)}</a>` : ''}${r.email ? `<a class="btn ghost small" href="mailto:${esc(r.email)}">${ico('mail')} E-mail</a>` : ''}</div>
<dl class="facts">${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
<p style="margin:14px 0 0"><a href="/atelier/clients/${r.client_id}">Fiche client</a></p></section>${written?.sent || !r.email ? '' : offerCard(r, offer, link, codes)}${payCard}${status}</aside></div>`;
  return page(`Devis n°${r.id}`, '/atelier/devis', body, url, { now });
}

// ---------------------------------------------------------------- the words of a window tint
/** the description of a window-tint service, in the workshop's words (27 November 2026), the same on
 *  the quotes, the invoices and Abby's catalogue:
 *    Pose d’un film NANO Céramique sur les vitres AV (sans le pare-brise) + les vitres AR
 *    Partie arrière en 5 %
 *    Partie avant en 70 %
 *  adapted to the service (its label, and its detail for a Tesla's rear window); the shades fitted
 *  when known (sh, from the certificate), else « … % » to fill */
export function tintWords(label, detail = '', sh = {}) {
  const L = String(label || '');
  const D = String(detail || '');
  const pct = (v) => v || '… %';
  const lun = /lunette enti[eè]re/i.test(D) ? 'lunette entière' : /teinte d[’']origine/i.test(D) ? 'lunette jusqu’à la teinte d’origine' : '';
  if (/pare-brise/i.test(L)) return `Pose d’un film ${L.replace(/^Pare-brise\s*—\s*/i, '').replace(/^Film\s+/i, '').toLowerCase()} sur le pare-brise${sh.windshield ? `\nPare-brise : ${sh.windshield}` : ''}`;
  if (/2 vitres avant \+ 2 custodes/i.test(L)) return `Pose d’un film NANO Céramique sur les 2 vitres AV (sans le pare-brise) + les 2 custodes\nPartie avant en ${pct(sh.front)}\nCustodes en ${pct(sh.custodes || sh.rear)}`;
  if (/2 vitres avant/i.test(L)) return `Pose d’un film NANO Céramique sur les 2 vitres AV (sans le pare-brise)\nPartie avant en ${pct(sh.front)}`;
  if (/complet/i.test(L)) return `Pose d’un film NANO Céramique sur les vitres AV (sans le pare-brise) + les vitres AR${lun ? ` (${lun})` : ''}\nPartie arrière en ${pct(sh.rear)}\nPartie avant en ${pct(sh.front)}`;
  if (/3\/4 arri/i.test(L)) return `Pose d’un film NANO Céramique sur les vitres AR (portes arrière, custodes et ${lun || 'lunette arrière'})\nPartie arrière en ${pct(sh.rear)}`;
  return D;
}
/** a line that tints windows (or the windscreen) */
const isTintLine = (label) => /vitres? teint|pare-brise/i.test(String(label || '')) && !/detailing|nettoyage/i.test(String(label || ''));
/** the shades fitted, from the tint certificate, by part: { front, rear, custodes, windshield } */
function certShades(b) {
  const cert = jsonOf(b.cert, null);
  const sh = cert?.shades || {};
  const one = (keys) => [...new Set(keys.map((k) => sh[k]).filter(Boolean))];
  const pc = (vals) => vals.map((v) => `${v} %`).join(' / ');
  const out = {};
  const front = one(['avant_g', 'avant_d']);
  if (front.length) out.front = pc(front);
  const side = one(['arriere_g', 'arriere_d']);
  const cus = one(['custode_g', 'custode_d']);
  const lun = one(['lunette']);
  const base = side[0] || cus[0] || lun[0];
  if (base) {
    const other = [cus.length && cus.join() !== String(base) ? `custodes ${pc(cus)}` : '', lun.length && lun.join() !== String(base) ? `lunette ${pc(lun)}` : ''].filter(Boolean);
    out.rear = `${base} %${other.length ? ` (${other.join(', ')})` : ''}`;
  }
  if (cus.length) out.custodes = pc(cus);
  if (sh.pare_brise) out.windshield = shadeText('pare_brise', sh.pare_brise, cert.iris);
  return out;
}

// ---------------------------------------------------------------- a quote written in the space
/** the services ready to pick, with their public price (content/booking.js) */
let devisCatalog = null;
const catalog = () => {
  if (devisCatalog) return devisCatalog;
  const out = [];
  for (const t of tintFormulas)
    for (const v of bookableVehicles) {
      const q = quote({ tint: { vehicle: v.id, formula: t.id } });
      if (!q.error && q.items[0]) out.push({ id: `vt-${t.id}-${v.id}`, group: 'Vitres teintées', label: q.items[0].label, kind: q.items[0].detail.split(',')[0], detail: tintWords(q.items[0].label, q.items[0].detail), unit: q.items[0].price, minutes: q.minutes });
      // a rear window that runs into the roof (Tesla Model 3): the whole one, its own line
      if (v.wholeRear && holdsRearWindow(t.id)) {
        const w = quote({ tint: { vehicle: v.id, formula: t.id, rearWindow: 'entiere' } });
        if (!w.error && w.items[0]) out.push({ id: `vt-${t.id}-${v.id}-entiere`, group: 'Vitres teintées', label: w.items[0].label, kind: w.items[0].detail.split(', teinte')[0], detail: tintWords(w.items[0].label, w.items[0].detail), unit: w.items[0].price, minutes: w.minutes });
      }
    }
  for (const f of tint.windshield.films) out.push({ id: `pb-${f.id}`, group: 'Pare-brise', label: `Pare-brise — ${f.label}`, detail: tintWords(`Pare-brise — ${f.label}`), unit: f.price, minutes: windshieldMinutes });
  for (const p of lightsBooking.pairs) {
    const q = quote({ lights: { pairs: p.id } });
    if (!q.error && q.items[0]) out.push({ id: `feux-${p.id}`, group: 'Feux teintés', label: q.items[0].label, detail: q.items[0].detail, unit: q.items[0].price, minutes: q.minutes });
  }
  for (const x of atelierExtras) if (x.label) out.push({ id: `x-${x.id}`, group: 'Autres prestations', label: x.label, detail: '', unit: x.price ?? '', minutes: x.minutes || 0 });
  devisCatalog = out;
  return out;
};
/** a car written in one line (« Mini Countryman 2019 », « Land Rover Defender (2021) »): its make,
 *  its model, its year (a year at the end only after a make and a model: « Peugeot 2008 » is a model) */
const TWO_WORD_MAKES = /^(land rover|alfa romeo|aston martin|rolls[- ]royce|mercedes[- ]benz|lynk & co)\b/i;
function carParts(t) {
  let v = String(t || '').trim();
  let year = '';
  const y = v.match(/^(.*\S)\s+\(?((?:19|20)\d{2})\)?$/);
  if (y && (/\(/.test(v.slice(y[1].length)) || y[1].split(/\s+/).length >= 2)) [v, year] = [y[1], y[2]];
  const two = v.match(TWO_WORD_MAKES);
  const make = two ? two[0] : v.split(/\s+/)[0] || '';
  return { make, model: v.slice(make.length).trim(), year };
}
/** a text, for matching: lower case, without accents, a year at its end left out */
const plain = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
/** the category of a car from its make and model (the workshop corrects it): the list of the site
 *  first (content/voitures.js: the client reads the same price there), then the examples of each
 *  category and the usual models; null when unknown, or priced on quote */
const CAR_KINDS = [
  ['utilitaire', /\b(transporter|trafic|vito|crafter|master|jumpy|expert|boxer|ducato|jumper|sprinter|transit|vivaro|proace|talento|nv[234]00|movano|daily|primastar|scudo|multivan|caravelle|california|classe v|class v|v-klasse|e-delivery)\b/],
  ['cabriolet', /cabrio|roadster|spider|spyder|convertible|decapotable|\b(z4|mx-?5|slk|slc|boxster)\b/],
  ['break', /\b(sw|touring|estate|break|variant|combi|kombi|shooting brake|sports? tourer|sportbrake|sports? wagon|wagon|allroad|v60|v90|cross country|avant)\b/],
  ['citadine', /\bmini\b/],
  ['coupe', /\bcoupe\b|\b(tt|gr ?86|gt ?86|brz|911|cayman|rcz|a110|supra|amg gt|r8|mustang|camaro|corvette|[34]70z|m2|m4|serie [48]|f-type)\b/],
  ['monospace', /\b(espace|touran|sharan|zafira|galaxy|s-max|c-max|grand c4|picasso|spacetourer|scenic|berlingo|partner|rifter|kangoo|caddy|combo|tourneo|citan|townstar|doblo|alhambra|verso|carens|classe b|class b)\b/],
  ['suv', /\b(x[1-7]|ix[13]?|q[2-8]|sq[2-8]|e-tron|2008|3008|5008|4008|tiguan|t-roc|t-cross|touareg|taigo|id\.? ?[457]|kuga|puma|explorer|captur|kadjar|austral|arkana|koleos|rafale|symbioz|duster|bigster|jogger|qashqai|juke|x-trail|ariya|tucson|kona|santa fe|ioniq 5|bayon|sportage|niro|sorento|ev[369]|stonic|c-hr|rav ?4|yaris cross|highlander|land cruiser|gl[abceks]|eq[abc]|classe g|macan|cayenne|range rover|evoque|velar|discovery|defender|xc[469]0|ex[39]0|model [xy]|aircross|ds ?7|crossback|mokka|grandland|crossland|frontera|compass|renegade|avenger|wrangler|cherokee|tonale|stelvio|kodiaq|karoq|kamiq|enyaq|elroq|ateca|arona|tarraco|formentor|cx-?\d+|outlander|eclipse cross|asx|vitara|s-cross|jimny|tivoli|korando|rexton|zs|ehs|marvel|bz4x|atto|seal u|tavascan|terramar|xceed|urus|bentayga|levante|grecale|purosangue)\b/],
  ['berline', /\b(serie [3567]|i[457]|a[4-8]|s[4-8]|rs ?[4-7]|classe [ces]|class [ces]|c-klasse|cla|cls|eq[es]|508|408|407|607|passat|arteon|talisman|laguna|model [3s]|insignia|mondeo|superb|octavia|c5|ds ?[59]|giulia|xe|xf|s[69]0|camry|accord|i40|optima|stinger|panamera|taycan|polestar ?2|mazda ?6|ioniq 6|seal|prius|c4 x|e-tron gt|quattroporte|ghibli)\b/],
  ['citadine', /\b(a[13]|s[13]|rs ?3|golf|serie [12]|1er|classe a|class a|308|megane|c4|leon|focus|astra|i30|ceed|corolla|auris|civic|mazda ?3|zoe|id\.? ?3|ds ?[34]|kona|born|mg ?4|dolphin)\b/],
  ['petite-citadine', /\b(500|208|207|206|clio|twingo|c1|c2|c3|108|107|aygo|up|i10|i20|picanto|rio|sandero|spring|corsa|adam|ka|fiesta|micra|polo|ibiza|fabia|yaris|swift|mii|citigo|smart|fortwo|forfour|mazda ?2|jazz|panda|punto|ypsilon|e-c3|r5|5 e-tech)\b/],
];
export function carKind(vehicle) {
  const c = carParts(vehicle);
  const t = plain(`${c.make} ${c.model}`).trim();
  if (!t) return null;
  const listed = shapeOf(`${c.make} ${c.model}`);
  if (listed) return listed === 'devis' ? null : listed;
  for (const v of bookableVehicles) if ((v.models || []).some((m) => t.includes(plain(m)))) return v.id;
  for (const [id, re] of CAR_KINDS) if (re.test(t)) return id;
  return null;
}
/** a request read for its quote: the lines of the catalogue it asks for (its car's category, the
 *  windows asked…), each with its price and its time; what could not be guessed, said */
export function devisGuess(r, text) {
  const t = plain(`${r.services || ''} \n ${text || ''}`);
  const cat = Object.fromEntries(catalog().map((x) => [x.id, x]));
  const kind = carKind(r.vehicle);
  const lines = [];
  const take = (id, fallback) => {
    const x = cat[id];
    // (28 November 2026: a fixed price only for the tinted windows, the windscreen and the lights;
    // any other service is written by the workshop: its line only, no price)
    if (x && id.startsWith('x-')) lines.push({ preset: '', label: x.label, detail: '', qty: 1, unit: '', minutes: 0 });
    else if (x) lines.push({ preset: x.id, label: x.label, detail: x.detail || '', qty: 1, unit: x.unit ?? '', minutes: x.minutes || 0 });
    else if (fallback) lines.push({ preset: '', qty: 1, unit: '', detail: '', minutes: 0, ...fallback });
  };
  if (/\bvitres?\b|film solaire|3\/4 arriere|lunette arriere|custodes?/.test(t)) {
    const front = /(vitres?|fenetres?|portieres?|cotes?) (conducteur|passager|avant)|\bdeux vitres avant|\b2 vitres avant/.test(t);
    const rear = /(vitres?|vitrage|teintees?) arriere|3\/4|lunette|arriere (en|a) \d/.test(t);
    const formula = /complet|toutes les vitres|tout le vehicule|toute la voiture|integral|ensemble des vitres|avant (et|\+) arriere|5 vitres|l'ensemble/.test(t) || (front && rear) ? 'full' : front && /custode/.test(t) ? 'front-quarters' : front ? 'front' : 'rear';
    const f = tintFormulas.find((x) => x.id === formula);
    take(kind ? `vt-${formula}-${kind}` : '', { label: `Vitres teintées — ${f?.label || '3/4 arrière'}`, minutes: 120 });
  }
  // (« hors pare-brise », « sans le pare-brise »: named to be left out)
  if (/pare-?brise/.test(t.replace(/\b(hors|sans|sauf|pas|excepte)( (le|du|de))? pare-?brise/g, ''))) take(`pb-${tint.windshield.films[0].id}`);
  const lamps = /renovation (de |des )?phares|phares? (jaun|terne|opaque|oxyd)|polissage (de |des )?phares/.test(t);
  if (/\bfeux\b|catadioptre|(teint|fume)\w* (des |les )?phares|phares? (teint|fume)/.test(t)) {
    const both = /feux avant (et|\+) arriere|feux arriere (et|\+) avant/.test(t);
    const front = /feux avant|(teint|fume)\w* (des |les )?phares|phares? (teint|fume)/.test(t);
    const back = /feux arriere|feux stop|catadioptre/.test(t) || !front;
    take(`feux-${both || (front && back) ? 'both' : front ? 'front' : 'rear'}`);
  }
  if (lamps || (/phares/.test(t) && !/(teint|fume)\w* (des |les )?phares|phares? (teint|fume)/.test(t))) take(/ceramique/.test(t) ? 'x-phares-ceramique' : 'x-phares');
  if (/covering|wrapping|changer (la )?couleur|film (de )?carrosserie|total wrap/.test(t)) take('x-covering');
  if (/dechrom|chromes?\b/.test(t)) take('x-dechromage');
  if (/detailing|polissage|lustrage|nettoyage|lavage|ceramique carrosserie|renovation carrosserie|correction (de )?peinture/.test(t) && !lamps) {
    const pkg = atelierExtras.filter((x) => x.id.startsWith('detailing-')).find((x) => t.includes(plain(x.label.replace(/^Detailing — /, '')))) || atelierExtras.find((x) => x.id.startsWith('detailing-'));
    if (pkg) take(`x-${pkg.id}`);
  }
  if (/ciel etoile|\bciel\b|etoiles? (au|dans le) (plafond|ciel de toit)/.test(t)) take('x-ciel');
  const seen = new Set();
  const out = lines.filter((l) => (l.preset ? !seen.has(l.preset) && seen.add(l.preset) : true));
  // a price already given on the request (a single service): kept where the catalogue has none
  if (out.length === 1 && out[0].unit === '' && Number(r.amount) > 0) out[0].unit = Number(r.amount);
  const vehicleKind = bookableVehicles.find((v) => v.id === kind);
  return { lines: out, kind, kindLabel: vehicleKind?.label || '', tintNoKind: !kind && out.some((l) => /^Vitres teintées/.test(l.label) && !l.preset) };
}
const numOf = (v) => {
  const n = Number(String(v ?? '').replace(/\s|€/g, '').replace(',', '.'));
  return String(v ?? '').trim() !== '' && Number.isFinite(n) ? n : null;
};
/** the editor's form, read: the lines kept (a label), the discount, the message */
function devisRead(f) {
  const all = (k) => f.getAll(k).map(String);
  const [presets, labels, details, qtys, units] = ['l_preset', 'l_label', 'l_detail', 'l_qty', 'l_unit'].map(all);
  const cat = Object.fromEntries(catalog().map((x) => [x.id, x]));
  const lines = [];
  for (let i = 0; i < Math.min(30, Math.max(labels.length, presets.length)); i++) {
    const p = cat[presets[i]];
    const label = (labels[i] || '').trim() || p?.label || '';
    if (!label) continue;
    const unit = numOf(units[i]) ?? (Number(p?.unit) || 0);
    lines.push({ preset: p ? p.id : '', label: label.slice(0, 120), detail: ((details[i] || '').replace(/\r\n?/g, '\n').trim() || (p && !(labels[i] || '').trim() ? p.detail : '')).slice(0, 600), qty: Math.max(0.01, numOf(qtys[i]) || 1), unit: Math.max(0, Math.round(unit * 100) / 100), minutes: p?.minutes || 0 });
  }
  const g = (k) => String(f.get(k) ?? '').trim();
  const pro = g('type') === 'pro';
  const addr = addrRead(g);
  return { kind: pro ? 'pro' : 'part', company: pro ? g('societe').slice(0, 120) : '', siret: pro ? g('siret').replace(/[^\d ]/g, '').slice(0, 20) : '', vehicle: (f.has('marque') || f.has('modele') ? [[g('marque'), g('modele')].filter(Boolean).join(' '), /^(19|20)\d{2}$/.test(g('annee')) ? `(${g('annee')})` : ''].filter(Boolean).join(' ') : g('vehicule')).slice(0, 80), plate: g('plaque').toUpperCase().slice(0, 15), addr, address: addrText(addr), lines, remiseType: g('remise_type') === 'amount' ? 'amount' : 'percent', remise: g('remise').slice(0, 12), code: referralCode(g('code_promo') === 'autre' ? g('code_autre') : g('code_promo')).slice(0, 20), gift: referralCode(g('carte') === 'autre' ? g('carte_autre') : g('carte')).slice(0, 24), acompteType: g('acompte_type') === 'amount' ? 'amount' : 'percent', acompte: g('acompte').slice(0, 12), minutes: g('duree').slice(0, 5), civ: ['Monsieur', 'Madame'].includes(g('civilite')) ? g('civilite') : '', note: g('note').slice(0, 600), message: String(f.get('message') ?? '').replace(/\r\n?/g, '\n').trim().slice(0, 4000), msgAuto: String(f.get('msg_auto') ?? '').replace(/\r\n?/g, '\n').trim().slice(0, 4000), msgAi: String(f.get('msg_ai') ?? '').trim().slice(0, 40), accept: f.has('apres') ? g('apres') === 'reserver' || !['seul', 'rdv'].includes(g('apres')) : f.has('accepter') || !f.has('message') ? true : false, ...(f.has('apres') ? { rdvMode: g('apres') === 'rdv' } : {}), ...(f.has('rdv_date') ? { rdvDate: /^\d{4}-\d{2}-\d{2}$/.test(g('rdv_date')) ? g('rdv_date') : '', rdvTime: /^\d{2}:\d{2}$/.test(g('rdv_heure')) ? g('rdv_heure') : '', rdvForce: !!f.get('rdv_force') } : {}), slotsOn: !!f.get('creneaux_on'), attachPdf: !!f.get('joindre_pdf'), ...(f.get('creneaux_vus') ? { slots: [...new Set(all('creneau').filter((x) => SLOT.test(x)))].sort().slice(0, MAX_SLOTS) } : {}) };
}
/** the message of a quote, in the workshop's words (29 November 2026): gratitude for the request,
 *  warm and human, never a price — what the quote covers in words, and the button « Voir mon devis
 *  en ligne » to discover it (to read, download, print); booking from the same page, or the
 *  appointment already agreed (« Devis seul »); a question: reply to this e-mail. The workshop
 *  adjusts it; untouched, it is written again as the quote changes. */
/** « jeudi 18 décembre à 9 h » (a quote's appointment set by the workshop) */
const rdvText = (date, time) => `${dayLabel(date, { weekday: 'long', day: 'numeric', month: 'long' })} à ${hour(time).replace(/ h 00$/, ' h')}`;
export function devisMessage(r, d) {
  const lines = d.lines || [];
  const cp = carParts(d.vehicle || r.vehicle || '');
  const car = [cp.make, cp.model].filter(Boolean).join(' ');
  const yours = car ? `votre ${car}` : 'votre véhicule';
  const here = d.atelier || r.services === 'Devis rédigé à l’atelier';
  const hello = d.civ && r.last ? `Bonjour ${d.civ} ${r.last},` : `Bonjour ${r.first || ''},`.replace(' ,', ',');
  // (29 November 2026: never a price in the words — the client discovers the quote on its page,
  // from « Voir mon devis en ligne »; what it covers, in words)
  const what = lines
    .map((l) => {
      const [name, part] = String(l.label || '').split(' — ');
      return part ? `${name.toLowerCase()} (${part.toLowerCase()})` : name.charAt(0).toLowerCase() + name.slice(1);
    })
    .filter(Boolean);
  const said = what.length > 1 ? `${what.slice(0, -1).join(', ')} et ${what.at(-1)}` : what[0] || '';
  const tint = lines.some((l) => /^(vt-|pb-)/.test(l.preset || '') || /^Vitres teintées|^Pare-brise/.test(l.label || ''));
  const out = [
    hello,
    here ? 'Merci beaucoup pour votre confiance et pour notre échange : ça nous a fait vraiment plaisir.' : `Merci beaucoup pour votre demande concernant ${yours}, et pour la confiance que vous nous accordez : ça nous fait vraiment plaisir.`,
    `Nous avons préparé votre devis avec soin${said ? `, pour ${said.replace(/^(vitres|feux)/, 'les $1')}` : ''}. Pour le découvrir, il vous suffit de toucher le bouton **« Voir mon devis en ligne »** juste en dessous : vous pourrez le consulter tranquillement, le télécharger et l’imprimer.`,
  ];
  if (tint) out.push('Nos films nano-céramique sont garantis à vie, et nous vous conseillerons volontiers sur la teinte.');
  out.push(
    d.rdvMode && d.rdvDate && d.rdvTime
      ? `Comme convenu, nous vous réservons le **${rdvText(d.rdvDate, d.rdvTime)}** : pour confirmer ce rendez-vous, il vous suffit de régler l’acompte avec le bouton juste en dessous. Nous avons hâte de nous occuper de votre véhicule.`
      : d.accept !== false
        ? 'S’il vous convient, vous pourrez choisir votre rendez-vous directement dans notre agenda, depuis la même page.'
        : 'Votre rendez-vous est bien noté de notre côté : nous avons hâte de nous occuper de votre véhicule.'
  );
  out.push('Et si vous avez la moindre question, ou envie d’ajuster quelque chose, répondez simplement à cet e-mail : nous en parlerons avec plaisir 😊');
  out.push(`Bien cordialement,\n\n${[B.owner, B.name, B.phone].filter(Boolean).join('\n')}`);
  return out.join('\n\n');
}

/** the quote's figures its message speaks of (the lines, the discount, the deposit, the time,
 *  the booking button, the greeting): a message written by Claude is written again when one changes */
export function devisKey(d) {
  const lines = (d.lines || []).map((l) => [l.preset || '', String(l.label || '').trim(), String(l.detail || '').trim(), Number(l.qty) || 1, Number(l.unit) || 0]);
  const t = JSON.stringify([lines, d.remiseType === 'amount' ? '€' : '%', String(d.remise ?? '').trim(), d.acompteType === 'amount' ? '€' : '%', String(d.acompte ?? '').trim(), String(d.minutes ?? '').trim(), d.accept !== false, d.civ || '', ...(d.rdvMode ? [`rdv ${d.rdvDate || ''} ${d.rdvTime || ''}`] : [])]);
  let h = 5381;
  for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) >>> 0;
  return `k${h.toString(36)}${t.length.toString(36)}`;
}

/** what Claude writes the message of a quote from (booking/redaction.js): the client and their
 *  words, the exchanges since, the quote's lines and figures, what is true of each service (the
 *  film, its guarantee, the rule at the front) — nothing it should invent */
export function devisFacts(r, d, messages = []) {
  const cp = carParts(d.vehicle || r.vehicle || '');
  const car = [cp.make, cp.model].filter(Boolean).join(' ');
  const here = d.atelier || r.services === 'Devis rédigé à l’atelier';
  const cat = Object.fromEntries(catalog().map((x) => [x.id, x]));
  const lines = d.lines || [];
  const s = lines.length ? devisSums(d) : null;
  const clip = (t, n) => String(t || '').replace(/\r\n?/g, '\n').trim().slice(0, n);
  const ask = messages.find((m) => m.dir === 'in') || null;
  const notes = new Set();
  let tint = false;
  let front = false;
  let rearOf = '';
  const said = lines.map((l) => {
    const qty = Math.round((Number(l.qty) || 1) * 100) / 100;
    const total = Math.round(qty * (Number(l.unit) || 0) * 100) / 100;
    const byLabel = !l.preset && tintFormulas.find((f) => String(l.label).toLowerCase() === `vitres teintées — ${f.label.toLowerCase()}`);
    const id = l.preset || (byLabel ? `vt-${byLabel.id}-` : '');
    const m = id.match(/^vt-(rear|full|front-quarters|front)-(.*)$/);
    let what = '';
    if (m) {
      tint = true;
      if (m[1] === 'rear') rearOf = m[2];
      else front = true;
      what = { rear: 'film teinté sur l’ensemble de la partie arrière : vitres des portes arrière, custodes et lunette arrière', full: 'film teinté sur toutes les vitres latérales et la lunette arrière (forfait complet, hors pare-brise)', front: 'film teinté sur les deux vitres avant', 'front-quarters': 'film teinté sur les deux vitres avant et les deux custodes' }[m[1]];
    } else if (id.startsWith('pb-')) {
      tint = true;
      front = true;
      what = `film ${String(l.label).replace(/^Pare-brise — /, '').toLowerCase()} sur le pare-brise : il coupe une bonne partie de la chaleur et des UV sans gêner la visibilité`;
    } else if (id.startsWith('feux-')) {
      what = `film fumé sur ${{ rear: 'les feux arrière', front: 'les feux avant', both: 'les feux avant et arrière' }[id.slice(5)] || 'les feux'}, découpé à la forme exacte de chaque optique`;
      notes.add(`Feux teintés : film fumé ${lights.shades.map((x) => x.label.replace(/^Fumé /, '')).join(' ou ')} au choix, pour un rendu net et soigné.`);
    } else if (id === 'x-phares' || id === 'x-phares-ceramique') what = `rénovation des phares : polissage pour retirer le jaunissement, puis protection ${id === 'x-phares-ceramique' ? 'par un traitement céramique, pour qu’ils restent clairs bien plus longtemps' : 'contre les UV'} ; ils retrouvent leur transparence et la visibilité la nuit`;
    else if (id === 'x-covering') what = 'covering : le film protège la peinture d’origine et se retire proprement le jour où le client le souhaite';
    else if (id === 'x-dechromage') what = 'déchromage : les éléments chromés recouverts d’un film, noir brillant ou mat au choix';
    else if (id.startsWith('x-detailing-')) what = `detailing, formule ${String(l.label).replace(/^Detailing — /, '')} : tout est fait à la main, avec des produits de qualité`;
    else if (id === 'x-ciel') what = 'ciel étoilé : chaque fibre posée à la main, pour un effet magique le soir';
    return { prestation: l.label, ...(l.detail ? { detail: l.detail } : {}), ...(what ? { ce_que_c_est: what } : {}), ...(qty !== 1 ? { quantite: String(qty).replace('.', ','), prix_unitaire: eur(l.unit) } : {}), prix: total > 0 ? eur(total) : 'à préciser (pas encore chiffré)' };
  });
  if (tint) {
    notes.add(`Film posé : ${tintFilm.brand} ${tintFilm.product}, nanocéramique (${tintFilm.family}), sans métal (aucune gêne pour le téléphone, le GPS ou le télépéage). Il rejette 85 % des infrarouges quelle que soit la teinte (la chaleur reste dehors) et bloque plus de 99 % des UV.`);
    notes.add(`Teintes disponibles (pourcentage de lumière qui passe) : ${Object.keys(tintFilm.specs).map(Number).sort((a, b) => a - b).map((v) => `${v} %`).join(', ')} ; 5 % est le plus foncé, 70 % le plus clair. Nous conseillons le client, mais le choix de la teinte lui revient.`);
    notes.add('Vitres arrière et lunette : aucune limite légale (véhicule avec deux rétroviseurs extérieurs).');
    if (front) notes.add(`À l’avant (vitres avant${lines.some((l) => /^pb-/.test(l.preset || '')) ? ', pare-brise' : ''}) : la loi impose de laisser passer au moins ${glazing.frontMin} % de la lumière, vitre et film compris. Ne promets pas qu’une teinte est conforme.`);
    notes.add('Films garantis à vie : film et pose.');
    const full = rearOf && !front ? cat[`vt-full-${rearOf}`] : null;
    if (full && !lines.some((l) => /^vt-full-/.test(l.preset || ''))) notes.add('Option à proposer en une phrase, sans prix : les vitres avant en plus (le forfait complet hors pare-brise), avec une teinte conforme à la réglementation à l’avant.');
  }
  const minutes = devisMinutes(d);
  // how they know us, as ticked on the form; « Déjà client » only when the file says so
  const heard = String(r.source || '').split(/,\s*/).filter((x) => x && (r.came || !/^déjà client/i.test(x))).join(', ');
  const talk = messages.filter((m) => (m.dir === 'in' || m.dir === 'out') && m !== ask && String(m.text || '').trim()).slice(-6);
  return {
    salutation: d.civ && r.last ? `Bonjour ${d.civ} ${r.last},` : `Bonjour ${r.first || ''},`.replace(' ,', ','),
    client: { prenom: r.first || '', nom: r.last || '', ...(d.kind === 'pro' && d.company ? { societe: d.company } : {}), deja_venu_a_l_atelier: !!r.came, ...(heard ? { nous_a_connus: heard } : {}) },
    vehicule: car ? `${car}${cp.year ? ` de ${cp.year}` : ''}` : d.vehicle || r.vehicle || '',
    ...(here
      ? { contexte: 'Devis préparé après un échange avec le client (à l’atelier ou au téléphone) : le remercier de sa confiance et de cet échange.' }
      : { demande: { prestations_cochees: r.services || '', ...(r.wish ? { moment_souhaite: r.wish } : {}), message_du_client: clip(ask?.text || r.message, 2500) || '(pas de message)' } }),
    ...(talk.length ? { echanges_depuis: talk.map((m) => ({ de: m.dir === 'in' ? 'client' : 'atelier', le: paris(m.at).date, texte: clip(m.text, 1200) })) } : {}),
    ...(d.prev?.number ? { remplace: `Ce devis remplace le ${d.prev.number} envoyé avant (la demande a été corrigée).` } : {}),
    // « Devis seul » (28 November 2026): accepted, its appointment agreed: the quote sent for the record
    ...(d.rdvMode && d.rdvDate && d.rdvTime
      ? { situation: `Le rendez-vous est fixé avec le client : le ${rdvText(d.rdvDate, d.rdvTime)}. Sous le message, l’e-mail montre un encadré avec cette date et un bouton pour régler l’acompte, qui confirme le rendez-vous. Le message dit simplement que nous lui réservons ce créneau et qu’il le confirme en réglant l’acompte avec le bouton ci-dessous (sans donner de montant).` }
      : d.accept === false
        ? { situation: 'Le client a déjà accepté ce devis et son rendez-vous est déjà fixé avec lui : ce message accompagne simplement le devis, pour qu’il l’ait. Pas de bouton ni de réservation en ligne.' }
        : {}),
    devis: {
      // (29 November 2026: no price, no amount, no deposit figure — the client discovers them on the page)
      lignes: said.map(({ prix, prix_unitaire, ...x }) => x),
      ...(s?.off ? { remise: 'oui (son montant est sur le devis)' } : {}),
      ...(minutes ? { temps_a_l_atelier: stayText(minutes) } : {}),
      validite: 'un mois',
      bouton_de_reservation: d.accept !== false,
      empechement: `prévenir au moins ${R.moveHours} h avant : l’acompte est conservé pour une nouvelle date`,
      ...(d.note ? { remarque_sur_le_devis: clip(d.note, 600) } : {}),
    },
    a_savoir: [...notes],
    atelier: `${B.name}, ${B.address?.city || 'Vouvray'}`,
  };
}

const signature = () => [B.owner, B.name, B.phone].filter(Boolean).join('\n');
/** every line of the quote has its price: the message can be written (it cites them) */
const priced = (d) => !!d.lines?.length && d.lines.every((l) => Number(l.unit) > 0);

/** the message written by Claude for this quote: the one kept for its figures (requests.draft),
 *  else written now and kept; null when it cannot be (no key, no line, the call failed).
 *  opts: { force (a new one), effort, timeout, first (the quote as guessed from the request) } */
async function draftFor(env, r, d, messages, opts = {}) {
  const key = devisKey(d);
  const kept = jsonOf(r.draft, null);
  if (!opts.force && kept?.message && (kept.key === key || (kept.key === 'demande' && opts.first))) return { message: kept.message, key };
  if (!draftOn(env) || !priced(d)) return null;
  const message = await writeDraft(env, devisFacts(r, d, messages), { effort: opts.effort, timeout: opts.timeout, signature: signature() });
  if (!message) return null;
  await db(env, 'quote/draft-save', { id: r.id, draft: { key, message, at: Date.now() } });
  return { message, key };
}

/** a request just arrived from the site: its message written for the client in the background,
 *  ready when the workshop opens the quote (booking/worker.js, /api/demande) */
export async function prepareDraft(env, id) {
  env = await withKeys(env);
  if (!draftOn(env)) return { ok: false };
  const { quote: r, messages = [] } = await db(env, 'quote/get', { id });
  if (!r || jsonOf(r.draft, null)?.message) return { ok: false };
  const { d, first } = editorState(r, messages);
  if (!first || !priced(d)) return { ok: false };
  const got = await draftFor(env, r, d, messages, { timeout: 25000 });
  return { ok: !!got };
}

/** the follow-up of a quote sent, without news for a week (24 November 2026): in the workshop's
 *  words, the quote recalled (its date, the car, the services, the total), the way to book; sent
 *  by the workshop itself (« Envoyer la relance »), never on its own */
export function relanceMessage(r, d, now = Date.now()) {
  const cp = carParts(d?.vehicle || r.vehicle || '');
  const car = [cp.make, cp.model].filter(Boolean).join(' ');
  const yours = car ? `votre ${car}` : 'votre véhicule';
  const hello = d?.civ && r.last ? `Bonjour ${d.civ} ${r.last},` : `Bonjour ${r.first || ''},`.replace(' ,', ',');
  const written = !!d?.lines?.length;
  const what = written ? d.lines.map((l) => String(l.label).replace(/^(\p{Lu})(?=\p{Ll})/u, (c) => c.toLowerCase())).join(', ') : String(r.services || '').toLowerCase();
  const sent = d?.sent || r.status_at || now;
  // (29 November 2026: only to take the temperature — no « J'accepte », nothing about booking)
  return [
    hello,
    `Nous revenons vers vous au sujet de notre devis du ${dateLong(sent)} pour ${yours}${what ? ` (${what})` : ''}. Avez-vous pu y réfléchir ? Le projet est-il toujours d’actualité pour vous ?`,
    `Si vous avez la moindre question, ou si vous souhaitez adapter quelque chose, n’hésitez pas à nous le dire : nous en parlons volontiers.${written ? ' Le devis est à nouveau joint à ce message.' : ''}`,
    `Bien cordialement,\n\n${[B.owner, B.name, B.phone].filter(Boolean).join('\n')}`,
  ].join('\n\n');
}
const dateLong = (ms) => premier(new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', timeZone: R.timeZone }).format(new Date(ms)));
/** the follow-up of quote r, sent (its quote PDF again when written here): { ok } or { ok: false, error } */
async function sendRelance(env, r, now) {
  if (!r.email) return { ok: false, error: 'Ce client n’a pas d’adresse e-mail.' };
  const d = sentOf(jsonOf(r.devis, null));
  const fd = new FormData();
  fd.set('message', relanceMessage(r, d, now));
  // (no « J'accepte » nor booking buttons: a follow-up only asks for news — 29 November 2026)
  if (d?.lines?.length) {
    fd.set('devis', '1');
    fd.set('montant', String(devisSums(d).total));
    // the quote sent, again: Abby's when it was made there, else the space's
    const bytes = d.abby?.number && env.ABBY_API_KEY ? await abbyPdf(env, d.abby.id) : null;
    if (d.abby?.number && env.ABBY_API_KEY && !bytes) return { ok: false, error: 'Le PDF du devis n’a pas pu être lu dans Abby : réessayez.' };
    const pdf = bytes ? { bytes } : await devisFile(r, d, d.sent || now);
    fd.set('fichiers', new File([pdf.bytes], `Devis ${d.number || devisNumber(r, now)} - ${B.name}.pdf`, { type: 'application/pdf' }));
  }
  const res = await atelierFetch(env, 'quote/reply', { method: 'POST', headers: { 'x-request': String(r.id), 'x-now': String(now) }, body: fd });
  return res.ok ? res.json() : { ok: false, error: 'Erreur du serveur : réessayez.' };
}
/** under a quote sent, until its follow-up is due: when it will be (J+7, the day and the hour);
 *  the message is ready then, the workshop sends it itself */
const relanceNext = (q, d, now) => {
  if (q.status !== 'envoye' || !d.remind || !q.email || !q.quiet) return '';
  const at = Number(q.quiet) + d.remind * DAY;
  if (at <= now) return '';
  const p = paris(at);
  // (the day only: the hour would be the one of the last message, the night as well as the day)
  return `<p class="qrel-next">${ico('clock')} Relance prête le ${esc(dayLabel(p.date, { weekday: 'long', day: 'numeric', month: 'long' }))} (J+${d.remind}) : le message sera prêt, vous confirmez l’envoi.</p>`;
};
/** the two buttons of a quote to follow up: see the e-mail first, or send it */
const relanceActs = (q, back) =>
  q.email
    ? `<div class="qrel"><span>${ico('clock')} Relance prête</span><a class="btn ghost small" href="/atelier/devis/${q.id}/relance" target="_blank" rel="noopener">${ico('search')} Voir la relance</a><form method="post" action="/atelier/devis/${q.id}/relance"><input type="hidden" name="retour" value="${esc(back)}"><button class="small" data-confirm="${esc(`Envoyer la relance à ${q.first || name(q)} (${q.email}) ?`)}">${ico('send')} Envoyer la relance</button></form>${sansSuite(q, back === 'liste' ? 'relancer' : '')}</div>`
    : sansSuite(q, back === 'liste' ? 'relancer' : '', true);
/** « Classer sans suite » (1 December 2026: already followed up, no answer — no third time): the
 *  quote put away in one tap; the client writes one day: it comes back by itself (« Réponse reçue ») */
const sansSuite = (q, back, alone) =>
  `${alone ? '<div class="qrel">' : ''}<form method="post" action="/atelier/devis/${q.id}/statut"><input type="hidden" name="statut" value="sans_suite">${back ? `<input type="hidden" name="retour" value="${esc(back)}">` : ''}<button class="ghost small" title="Plus de relance : s’il répond un jour, la demande revient toute seule dans les devis en cours">${ico('check')} Classer sans suite</button></form>${alone ? '</div>' : ''}`;

/** how long the car stays, for the client, from the work time: a few hours, the day (8 h → 17 h),
 *  or several days, the periods one after the other (8 h – 12 h, 13 h – 17 h, then the next day) */
export function stayText(minutes) {
  const at = (m) => `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}`;
  const periods = R.periods.map(([a, b]) => [Number(a.slice(0, 2)) * 60 + Number(a.slice(3)), Number(b.slice(0, 2)) * 60 + Number(b.slice(3))]);
  const day = periods.reduce((x, [a, b]) => x + b - a, 0);
  if (minutes < day) return `Comptez environ ${formatDuration(minutes)} à l’atelier, à Vouvray${minutes > periods[0][1] - periods[0][0] ? ' : vous déposez la voiture le matin, et vous la récupérez le jour même' : ''}.`;
  const days = Math.ceil(minutes / day);
  let left = minutes - (days - 1) * day;
  let end = periods[0][0];
  for (const [a, b] of periods) {
    end = a + Math.min(left, b - a);
    left -= Math.min(left, b - a);
    if (!left) break;
  }
  const start = at(periods[0][0]);
  if (days === 1) return `Comptez une journée complète à l’atelier, à Vouvray : vous déposez la voiture à ${start}, et vous la récupérez le soir même à partir de ${at(end)}.`;
  return `Comptez ${formatDuration(minutes)} de travail, sur ${days} jours, à l’atelier, à Vouvray : vous déposez la voiture le matin à ${start}, elle reste à l’atelier${days === 2 ? ' pour la nuit' : ''}, et vous la récupérez ${days === 2 ? 'le lendemain' : `le ${days}e jour`} à partir de ${at(end)}.`;
}

// ---------------------------------------------------------------- the slots proposed in a quote's e-mail
/** a slot ticked in the editor: « 2026-12-02T08:00 » */
const SLOT = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})$/;
const MAX_SLOTS = 4;
/** the first slots to propose: one a day over the first `n` days with a free one, the morning and
 *  the afternoon in turn when both are free (« mardi 8 h, mercredi 13 h, jeudi 8 h ») */
function firstSlots(days, n = 3) {
  return days
    .filter((x) => x.times.length)
    .slice(0, n)
    .map((x, i) => `${x.date}T${(i % 2 && x.times.find((t) => t >= '12:00')) || x.times[0]}`);
}
/** the slots of a quote, as proposed in its e-mail, still free now: the ones ticked (d.slots), else
 *  the first ones; none when it is not booked online or when he ticked none.
 *  [{ date, time, end: 'YYYY-MM-DD HH:MM' }] */
async function proposedSlots(env, d, now) {
  if (d.accept === false || !d.slotsOn || (Array.isArray(d.slots) && !d.slots.length)) return [];
  const want = Array.isArray(d.slots) ? d.slots.filter((x) => SLOT.test(x)) : null;
  const from = paris(now).date;
  const last = want?.length ? [...want].sort().at(-1).slice(0, 10) : '';
  const days = last ? Math.round((Date.parse(`${last}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / DAY) + 1 : 28;
  const free = await quoteFreeSlots(env, from, Math.max(1, Math.min(42, days)), devisMinutes(d) || 60, now).catch((err) => (console.error('[devis] créneaux', err?.message || err), null));
  if (!free) return [];
  const byDay = Object.fromEntries(free.map((x) => [x.date, x]));
  const still = (want || []).filter((x) => byDay[x.slice(0, 10)]?.times.includes(x.slice(11)));
  // (the ones he ticked, taken since: the first free ones instead)
  const pick = still.length ? still : want?.length ? firstSlots(free) : want ? [] : firstSlots(free);
  return [...new Set(pick)]
    .sort()
    .slice(0, MAX_SLOTS)
    .map((x) => ({ date: x.slice(0, 10), time: x.slice(11), end: byDay[x.slice(0, 10)]?.ends?.[x.slice(11)] || '' }));
}
/** a slot's times, short: « 8 h – 10 h », a long job « 8 h → mar. 8, 10 h » */
const spanShort = (date, time, end) => {
  const h = (t) => hour(t).trim().replace(/ h 00$/, ' h');
  const [ed, et] = String(end || '').split(' ');
  if (!et) return h(time);
  return ed === date ? `${h(time)} – ${h(et)}` : `${h(time)} → ${dayLabel(ed, { weekday: 'short', day: 'numeric' })}, ${h(et)}`;
};
/** « Rendez-vous proposés » of the editor: the free days to come, each with its times to tick (the
 *  first week shown, the rest under « Plus de dates »); picked: the slots ticked */
function slotsPicker(free, picked, minutes) {
  const days = free.filter((x) => x.times.length);
  if (!days.length) return `<p class="empty" style="margin:0">Aucun créneau libre dans les 4 semaines pour ${esc(formatDuration(minutes))} de travail : le client pourra choisir plus tard dans l’agenda, ou être rappelé.</p><input type="hidden" name="creneaux_vus" value="1"><input type="hidden" name="slots_min" value="${minutes}">`;
  const shown = Math.max(6, ...days.map((x, i) => (x.times.some((t) => picked.has(`${x.date}T${t}`)) ? i + 1 : 0)));
  const rows = days
    .map((x, i) => `<div class="slday"${i >= shown ? ' data-slmore hidden' : ''}><span class="slday__d">${esc(cap(dayLabel(x.date, { weekday: 'short', day: 'numeric', month: 'short' })))}</span><div class="slday__t">${x.times.map((t) => `<label class="slchip"><input type="checkbox" name="creneau" value="${x.date}T${t}"${picked.has(`${x.date}T${t}`) ? ' checked' : ''}><span>${esc(spanShort(x.date, t, x.ends?.[t]))}</span></label>`).join('')}</div></div>`)
    .join('');
  return `<div class="sldays">${rows}</div>${days.length > shown ? `<button type="button" class="ghost small" data-slmorebtn>${ico('plus')} Plus de dates</button>` : ''}<input type="hidden" name="creneaux_vus" value="1"><input type="hidden" name="slots_min" value="${minutes}">`;
}

/** a quote's length of work (minutes): chosen, else its lines' (a line of the catalogue its time, another 1 h) */
const devisMinutes = (d) => Number(d.minutes) || (d.lines || []).reduce((a, l) => a + (Number(l.minutes) || 60) * Math.max(1, Math.round(Number(l.qty) || 1)), 0);

/** the sums of a quote: before discount, the discounts (the workshop's own, a promotion code), the
 *  total; a gift card under it (30 November 2026): what is left to pay, the deposit less the card */
function devisSums(d) {
  const r2 = (n) => Math.round(n * 100) / 100;
  const gross = r2(d.lines.reduce((a, l) => a + l.qty * l.unit, 0));
  const v = numOf(d.remise) || 0;
  const remiseOff = Math.max(0, Math.min(gross, r2(d.remiseType === 'amount' ? v : (gross * Math.min(100, v)) / 100)));
  // (the code's amount worked out when the quote was saved: withOffers)
  const codeOff = d.code ? Math.max(0, Math.min(gross, r2(Number(d.codeOff) || 0))) : 0;
  const off = Math.min(gross, r2(remiseOff + codeOff));
  const total = r2(gross - off);
  const dep = quoteDeposit(d, total);
  const gift = d.gift ? Math.max(0, Math.min(total, r2(Number(d.giftAmount) || 0))) : 0;
  return { gross, off, remiseOff, codeOff, total, gift, toPay: r2(total - gift), deposit: dep.amount, depositPct: dep.pct, depositNow: r2(Math.max(0, dep.amount - gift)) };
}
/** a quote's discounts as written on it: the promotion code, then the workshop's own */
const devisDiscounts = (d, s = devisSums(d)) => [s.codeOff ? { label: d.codeLabel || `Code ${d.code}`, amount: s.codeOff } : null, s.remiseOff ? { label: d.remiseType === 'percent' ? `Remise ${String(numOf(d.remise)).replace('.', ',')} %` : 'Remise', amount: s.remiseOff } : null].filter(Boolean);
/** its gift card, as written under the total */
const devisGift = (d, s = devisSums(d)) => (s.gift ? { label: `${d.giftLabel || 'Carte cadeau'} ${d.gift}`, amount: s.gift } : null);
/**
 * The code and the gift card chosen on a quote (30 November 2026), checked and worked out when it is
 * saved: the code (any but a gift card, 30 December 2026: booking/store.js quoteCode) on the lines
 * of its services; the card's part, what is left on it (at most the total). The quote keeps the
 * amounts (the client pays them even after the promotion ends). `before`: the quote as it was
 * (its code stays, though over since). { d, error }.
 */
async function withOffers(env, id, d, before, now) {
  const out = { ...d, ...codeNone, code: d.code || '', giftAmount: 0, giftLabel: '' };
  let error = '';
  if (out.code) {
    const r = await db(env, 'quote/code', { id, code: out.code, before: before.code ? { code: before.code, codeOff: before.codeOff, codeLabel: before.codeLabel, codeRule: before.codeRule, codeKind: before.codeKind } : null, now });
    const off = r.ok ? codeAmount(r, out.lines) : 0;
    if (!r.ok) error = r.gift ? `${out.code} est une carte cadeau : choisissez-la dans « Carte cadeau ».` : `Code ${out.code} : ${r.error}`;
    else if (!off) error = `Le code ${r.code} ne s’applique à aucune prestation de ce devis.`;
    Object.assign(out, error ? codeNone : codeKept(r, off));
  }
  if (out.gift) {
    const g = await checkCode(env, out.gift, now);
    if (!g.ok || g.kind !== 'cadeau') {
      error = [error, g.ok ? `${out.gift} n’est pas une carte cadeau (un code promo va dans « Code promo »).` : `Carte ${out.gift} : ${g.error}`].filter(Boolean).join(' ');
      out.gift = '';
    } else {
      out.gift = g.code;
      out.giftAmount = Math.round(Math.min(g.balance, devisSums(out).total) * 100) / 100;
      out.giftLabel = g.label || 'Carte cadeau';
    }
  }
  return { d: out, error };
}
/** the deposit as written on the quote: « 30 %, soit 120 € », or « 150 € » */
const depositText = (s) => (s.depositPct != null ? `${String(s.depositPct).replace('.', ',')} %, soit ${eur(s.deposit)}` : eur(s.deposit));
/** the quote the client has (a new one being written: the one sent before, until the new one leaves) */
const sentOf = (d) => (d && !d.sent && d.prev?.sent ? { ...d, ...d.prev, prev: undefined } : d);
const devisNumber = (r, now) => `D-${paris(now).date.slice(0, 7).replace('-', '')}-${String(r.id).padStart(4, '0')}`;
/** the PDF of a quote (booking/devis.js), in the workshop's colours */
async function devisFile(r, d, now) {
  const assets = await import('./brand.js').then((m) => m.PDF_ASSETS).catch(() => ({ logo: null }));
  const { off } = devisSums(d);
  const pct = numOf(d.remise) || 0;
  const minutes = devisMinutes(d);
  return devisPdf(
    {
      number: d.number || devisNumber(r, now),
      date: now,
      client: { name: [r.first, r.last].filter(Boolean).join(' ') || r.email, company: d.kind === 'pro' ? d.company : '', siret: d.kind === 'pro' ? d.siret : '', address: d.address, phone: r.phone, email: r.email },
      vehicle: d.vehicle,
      plate: d.plate,
      items: d.lines.map((l) => ({ label: l.label, detail: l.detail, qty: l.qty, unit: l.unit })),
      discount: off ? { label: d.remiseType === 'percent' ? `Remise ${String(pct).replace('.', ',')} %` : 'Remise', amount: off } : null,
      discounts: devisDiscounts(d),
      gift: devisGift(d),
      deposit: devisSums(d).deposit,
      depositPct: devisSums(d).depositPct,
      minutes,
      note: d.note,
      request: !d.atelier && r.services !== 'Devis rédigé à l’atelier',
    },
    { logo: assets.logo ? new Uint8Array(assets.logo) : null }
  );
}

/**
 * The quote of an appointment already in the calendar, brought up to date (11 December 2026: a
 * client who took all the windows, finally the front ones only): its services now, its discounts,
 * what is paid already (kept) and what is left, « mis à jour pour votre rendez-vous du … ». Numbered
 * after the quote it answers (« D-202612-0042-2 »), else after its day and hour (« D-20261214-1500-2 »),
 * one more each time it is sent. Returns { bytes, number, version, filename }.
 */
async function bookingQuoteFile(env, b, now) {
  const version = (Number(jsonOf(b.notified, null)?.devis) || 1) + 1;
  const { number: base } = await db(env, 'booking/quote', { session: b.session }).catch(() => ({ number: '' }));
  const number = `${base || `D-${String(b.date).replace(/-/g, '')}-${String(b.time).replace(':', '')}`}-${version}`;
  const assets = await import('./brand.js').then((m) => m.PDF_ASSETS).catch(() => ({ logo: null }));
  const pdf = await devisPdf(
    {
      number,
      date: now,
      client: { name: name(b), company: b.company || '', phone: b.phone, email: b.email },
      vehicle: b.vehicle,
      plate: b.plate,
      items: itemsOf(b).map((i) => ({ label: i.label, detail: i.detail || '', qty: 1, unit: Number(i.price) || 0 })),
      discounts: discountLines(b.discount, { code: b.code, codeKind: b.code_kind }).map(([label, amount]) => ({ label, amount })),
      minutes: Number(b.minutes) || 0,
      booking: { when: `${longDay(b.date)} ${String(b.date).slice(0, 4)} à ${hour(b.time)}`, paid: Number(b.paid) || 0 },
    },
    { logo: assets.logo ? new Uint8Array(assets.logo) : null }
  );
  return { bytes: pdf.bytes, number, version, filename: `Devis-${number}.pdf` };
}

/**
 * That quote made in Abby (12 December 2026: every quote, re-issued or new, is Abby's: its number,
 * its layout): a new quote there with the services now, the discounts, what is paid already and what
 * is left, for the appointment's day. A draft while it is only seen (« le voir », « Voir l’e-mail »,
 * the preview sent to the workshop), numbered for good when it leaves with « Prévenir le client ».
 * Kept on the appointment (quote_abby { id, contact, key, number, state, replaces }): the draft written
 * again when the appointment changed, a new quote when it changed after one was numbered (« il
 * remplace le devis N° … »). Abby not connected: the space's own PDF (bookingQuoteFile).
 * Returns { ok, bytes, number, filename, version, abby } or { ok: false, error }.
 */
async function bookingQuote(env, b, now, { final = false } = {}) {
  if (!env.ABBY_API_KEY) return { ok: true, ...(await bookingQuoteFile(env, b, now)) };
  const version = (Number(jsonOf(b.notified, null)?.devis) || 1) + 1;
  const items = itemsOf(b);
  const off = Math.max(0, Number(b.discount) || 0);
  const total = Math.max(0, Math.round((items.reduce((a, i) => a + (Number(i.price) || 0), 0) - off) * 100) / 100);
  const paid = Math.max(0, Number(b.paid) || 0);
  const left = Math.round((total - paid) * 100) / 100;
  const minutes = Number(b.minutes) || 0;
  const when = `${longDay(b.date)} ${String(b.date).slice(0, 4)} à ${hour(b.time)}`;
  const offs = discountLines(off, { code: b.code, codeKind: b.code_kind });
  const q = {
    lines: items.map((i) => ({ label: i.label, detail: i.detail || '', qty: 1, unit: Number(i.price) || 0 })),
    discount: off > 0 ? { mode: 'AMOUNT', amount: Math.round(off * 100) } : null,
    header: [b.vehicle ? `Véhicule : ${b.vehicle}${b.plate ? ` (${b.plate})` : ''}` : '', b.company ? `Pour ${b.company}` : ''].filter(Boolean).join('\n'),
    footer: [
      offs.length ? `Remise : ${offs.map(([label, amount]) => `${label} − ${eur(amount)}`).join(' ; ')}.` : '',
      paid > 0
        ? `Déjà réglé : ${eur(paid)}, conservé. ${left > 0 ? `Reste à payer à l’atelier le jour du rendez-vous : ${eur(left)}.` : left < 0 ? `Trop-perçu : ${eur(-left)}, réglé avec vous à l’atelier.` : 'Plus rien à régler.'}`
        : `À régler à l’atelier le jour du rendez-vous : ${eur(total)}.`,
      minutes ? `Temps à l’atelier : environ ${formatDuration(minutes)}.` : '',
      'Votre rendez-vous est maintenu : rien à faire si ce devis vous convient.',
    ]
      .filter(Boolean)
      .join('\n'),
  };
  const key = JSON.stringify({ ...q, when });
  let a = jsonOf(b.quote_abby, null);
  // numbered already (sent): its PDF as it is; changed since: a new quote in Abby, which replaces it
  const replaces = a?.number && a.key !== key ? a.number : a?.replaces ?? ((await db(env, 'booking/quote', { session: b.session }).catch(() => ({}))).number || '');
  if (a?.number && a.key !== key) a = null;
  const head = `Devis mis à jour pour votre rendez-vous du ${when}${replaces ? ` : il remplace le devis N° ${replaces}` : ''}.`;
  if (!a?.id || a.key !== key) {
    let contact = a?.contact || '';
    if (!contact) {
      const c = await abbyContact(env, { abbyId: b.client_abby, first: b.first, last: b.last, email: b.email, phone: b.phone, company: b.company || '' });
      if (!c.ok) return { ok: false, error: c.error };
      if (c.id !== b.client_abby && b.client_id) await db(env, 'client/abby', { id: b.client_id, abby: c.id });
      contact = c.id;
    }
    const start = zonedToUtc(b.date, b.time, R.timeZone);
    const e = await abbyEstimate(env, contact, { ...q, header: [head, q.header].filter(Boolean).join('\n'), emittedAt: now, expiredAt: Math.max(plusMonths(now, B.quoteValidMonths || 1), start + 86400000) }, a?.id || '');
    if (!e.ok) {
      if (e.id) await db(env, 'booking/quote-abby', { session: b.session, abby: { id: e.id, contact, key: '', state: 'draft', replaces } });
      return { ok: false, error: e.error };
    }
    a = { id: e.id, contact, key, state: 'draft', replaces };
    await db(env, 'booking/quote-abby', { session: b.session, abby: a });
  }
  if (final && !a.number) {
    const f = await abbyFinalizeDoc(env, a.id);
    if (!f.ok) return { ok: false, error: f.error };
    a = { ...a, number: f.number, state: f.state };
    await db(env, 'booking/quote-abby', { session: b.session, abby: a });
  }
  const bytes = await abbyPdf(env, a.id);
  if (!bytes) return { ok: false, error: 'Le PDF du devis n’a pas pu être lu dans Abby : réessayez.' };
  return { ok: true, bytes, number: a.number || '', version, abby: a, filename: a.number ? `Devis ${a.number} - ${B.name}.pdf` : `Devis à jour (brouillon Abby) - ${B.name}.pdf` };
}

/** the quote sent, as the client downloads or prints it from its page (29 November 2026): Abby's PDF
 *  when it was numbered there, else the space's; null when the link is wrong or nothing was sent */
export async function sentQuotePdf(env, n, t) {
  const { quote: r } = await db(env, 'quote/get', { id: Number(n) || 0 });
  if (!r?.token || String(t || '') !== r.token) return null;
  let d = jsonOf(r.devis, null);
  // (a new quote being written: the one sent before stays the client's)
  if (d && !d.sent && d.prev?.sent) d = { ...d, ...d.prev };
  if (!d?.sent || !d.lines?.length) return null;
  const keyed = await withKeys(env);
  if (d.abby?.number && keyed.ABBY_API_KEY) {
    const bytes = await abbyPdf(keyed, d.abby.id).catch(() => null);
    if (bytes) return { bytes, number: d.abby.number };
  }
  const pdf = await devisFile(r, d, d.sent);
  return { bytes: pdf.bytes, number: d.number || devisNumber(r, d.sent) };
}

/** the quote's PDF (27 November 2026): made in Abby when it is connected, its layout and, once it
 *  leaves (final), its number for good; else the space's own. The quote in Abby is kept on the
 *  quote (d.abby { id, key, number }): written again while a draft when its content changed, a new
 *  one when it changed after being numbered. Returns { ok, bytes, number, abby } or { ok: false, error, abby } */
async function quotePdf(env, r, d, now, { final = false } = {}) {
  if (!env.ABBY_API_KEY) {
    const pdf = await devisFile(r, d, now);
    return { ok: true, bytes: pdf.bytes, number: d.number };
  }
  const s = devisSums(d);
  const pct = numOf(d.remise) || 0;
  const minutes = devisMinutes(d);
  const q = {
    lines: d.lines.map((l) => ({ label: l.label, detail: l.detail, qty: l.qty, unit: l.unit })),
    // (a promotion code with it: the two together, in euros; each said under the quote)
    discount: s.off > 0 ? (d.remiseType === 'amount' || s.codeOff ? { mode: 'AMOUNT', amount: Math.round(s.off * 100) } : { mode: 'PERCENTAGE', amount: Math.round(pct * 100) }) : null,
    header: [d.vehicle ? `Véhicule : ${d.vehicle}${d.plate ? ` (${d.plate})` : ''}` : '', d.kind === 'pro' && d.company ? `Pour ${d.company}${d.siret ? ` · SIRET ${d.siret}` : ''}` : ''].filter(Boolean).join('\n'),
    footer: [
      d.note || '',
      s.codeOff ? `Remise : ${devisDiscounts(d, s).map((x) => `${x.label} − ${eur(x.amount)}`).join(' ; ')}.` : '',
      s.gift ? `${devisGift(d, s).label} : ${eur(s.gift)} déduits au règlement. Reste à payer : ${eur(s.toPay)}.` : '',
      s.total > 0 && s.deposit > 0 ? `Acompte à la réservation : ${depositText(s)}${s.gift ? ` (la carte cadeau en règle ${eur(Math.min(s.gift, s.deposit))})` : ''} ; le solde se règle à l’atelier le jour du rendez-vous.` : '',
      minutes ? `Temps à l’atelier : environ ${formatDuration(minutes)}.` : '',
    ]
      .filter(Boolean)
      .join('\n'),
  };
  const key = JSON.stringify(q);
  let a = d.abby || null;
  // numbered already (sent): its PDF as it is; changed since: a new quote in Abby
  if (a?.number && a.key !== key) a = null;
  if (!a?.id || a.key !== key) {
    let contact = a?.contact || r.client_abby || '';
    if (!a?.id) {
      const c = await abbyContact(env, { abbyId: r.client_abby, first: r.first, last: r.last, email: r.email, phone: r.phone, company: d.kind === 'pro' ? d.company : '' });
      if (!c.ok) return { ok: false, error: c.error, abby: d.abby };
      if (c.id !== r.client_abby && r.client_id) await db(env, 'client/abby', { id: r.client_id, abby: c.id });
      contact = c.id;
    }
    const e = await abbyEstimate(env, contact, { ...q, emittedAt: now, expiredAt: plusMonths(now, B.quoteValidMonths || 1) }, a?.id || '');
    if (!e.ok) return { ok: false, error: e.error, abby: e.id ? { id: e.id, contact, key: '' } : d.abby };
    a = { id: e.id, contact, key, state: 'draft' };
  }
  if (final && !a.number) {
    const f = await abbyFinalizeDoc(env, a.id);
    if (!f.ok) return { ok: false, error: f.error, abby: a };
    a = { ...a, number: f.number, state: f.state };
  }
  const bytes = await abbyPdf(env, a.id);
  if (!bytes) return { ok: false, error: 'Le PDF du devis n’a pas pu être lu dans Abby : réessayez.', abby: a };
  return { ok: true, bytes, number: a.number || d.number, abby: a };
}
/** the PDF of a quote as it is answered: Abby's (kept on the quote), else the space's */
const pdfResponse = (bytes, name) => new Response(bytes, { headers: { 'content-type': 'application/pdf', 'content-disposition': `inline; filename*=UTF-8''${encodeURIComponent(name)}`, 'cache-control': 'no-store' } });

/** Particulier / Professionnel: a company's name, its SIRET, its address (shown for a pro) */
const kindBox = (type, field, full = true) => `<div class="kindbox"><p class="seg__q">Le devis est pour…</p><div class="seg seg--2" role="radiogroup" aria-label="Type de client">${[
  ['part', 'Un particulier', 'à son nom', 'user'],
  ['pro', 'Un professionnel', 'à sa société (SIRET)', 'briefcase'],
]
  .map(([k, label, hint, icon]) => `<label><input type="radio" name="type" value="${k}"${(type === 'pro') === (k === 'pro') ? ' checked' : ''}><span><b>${ico(icon)} ${label}</b><small>${hint}</small></span></label>`)
  .join('')}</div><div class="kindbox__pro">${
  full
    ? `<div class="row">${field('societe', 'Société (raison sociale)', 'autocomplete="off" placeholder="ex. Garage du Centre"')}${field('siret', 'SIRET (facultatif)', 'inputmode="numeric" autocomplete="off"')}</div><p class="hint" style="margin:-4px 0 14px">Le contact ci-dessous : la personne à qui le devis est adressé ; l’adresse : celle de la société.</p>`
    : `${field('societe', 'Société', 'autocomplete="off" placeholder="ex. Garage du Centre"')}<p class="hint" style="margin:-4px 0 14px">Le contact ci-dessous : la personne qui amène le véhicule.</p>`
}</div></div>`;

/** the quote as the client will see it: the e-mail, then the paper (the PDF's content, in HTML:
 *  it shows on any phone), with « Envoyer » and « Modifier » */
async function devisPreview(env, url, id, now) {
  const { quote: r } = await db(env, 'quote/get', { id });
  if (!r) return page('Devis', '/atelier/devis', '<h1>Demande introuvable</h1>', url);
  const d = jsonOf(r.devis, null);
  if (!d?.lines?.length) return back(`/atelier/devis/${id}/rediger`, { err: 'Ajoutez au moins une prestation.' });
  const s = devisSums(d);
  const who = [r.first, r.last].filter(Boolean).join(' ') || r.email || 'Client';
  const pro = d.kind === 'pro' && d.company;
  const until = plusMonths(now, B.quoteValidMonths || 1);
  const deposit = s.deposit;
  const minutes = devisMinutes(d);
  const nl = (t) => esc(t).replace(/\n/g, '<br>');
  const paper = `<article class="paper" aria-label="Le devis">
<header class="paper__head"><img src="/atelier/logo-sombre.png" alt="${esc(B.name)}" width="140"><div><b>DEVIS</b><span>N° ${esc(d.number || devisNumber(r, now))}</span><small>Établi le ${esc(dateOf(now))} · valable jusqu’au ${esc(dateOf(until))}</small></div></header>
<div class="paper__who"><div><small>ÉMETTEUR</small><b>${esc(B.name)}</b><span>${esc(B.legalName)}</span><span>${esc(`${B.address.street}, ${B.address.postalCode} ${B.address.city}`)}</span><span>${esc(B.phone)} · ${esc(B.email)}</span><span class="dim">SIRET ${esc(B.siret)}</span></div>
<div><small>CLIENT</small>${pro ? `<b>${esc(d.company)}</b><span>À l’attention de ${esc(who)}</span>${d.siret ? `<span class="dim">SIRET ${esc(d.siret)}</span>` : ''}` : `<b>${esc(who)}</b>`}${d.address ? `<span>${esc(d.address).replace(/\n/g, '<br>')}</span>` : ''}${r.phone ? `<span>${esc(r.phone)}</span>` : ''}${r.email ? `<span>${esc(r.email)}</span>` : ''}${d.vehicle ? `<span><b>Véhicule : ${esc(d.vehicle)}${d.plate ? ` · ${esc(d.plate)}` : ''}</b></span>` : ''}</div></div>
<table class="paper__lines"><thead><tr><th>Désignation</th><th>Qté</th><th>Prix unitaire</th><th>Total</th></tr></thead><tbody>${d.lines.map((l) => `<tr><td><b>${esc(l.label)}</b>${l.detail ? `<small>${esc(l.detail)}</small>` : ''}</td><td>${esc(String(l.qty).replace('.', ','))}</td><td>${eur(l.unit)}</td><td><b>${eur(Math.round(l.qty * l.unit * 100) / 100)}</b></td></tr>`).join('')}</tbody></table>
<div class="paper__sum">${s.off ? `<p><span>Sous-total</span><span>${eur(s.gross)}</span></p>${devisDiscounts(d, s).map((x) => `<p><span>${esc(x.label)}</span><span>− ${eur(x.amount)}</span></p>`).join('')}` : ''}<p class="paper__total"><span>TOTAL NET</span><b>${eur(s.total)}</b></p>${s.gift ? `<p><span>${esc(devisGift(d, s).label)}</span><span>− ${eur(s.gift)}</span></p><p><b>Reste à payer</b><b>${eur(s.toPay)}</b></p>` : ''}<small>TVA non applicable, art. 293 B du CGI</small></div>
<ul class="paper__cond">${minutes ? `<li>Durée estimée : ${esc(formatDuration(minutes))}.</li>` : ''}<li>Acompte à la réservation : ${esc(depositText(s))}${s.gift ? ` (la carte cadeau en règle ${eur(Math.min(s.gift, deposit))})` : ''}. Le solde, ${eur(Math.round((s.total - deposit - Math.max(0, s.gift - deposit)) * 100) / 100)}, se règle à l’atelier.</li><li>Devis gratuit, valable ${B.quoteValidMonths || 1} mois. Prix nets en euros.</li>${d.note ? `<li>${nl(d.note)}</li>` : ''}<li>… et les conditions du PDF (exécution, réglementation des teintes, annulation, assurance).</li></ul>
<div class="paper__ok"><small>BON POUR ACCORD</small><span>Date, signature du client, précédées de la mention « Bon pour accord »</span></div></article>`;
  // Abby connected: the quote as Abby lays it out (its number given when it leaves)
  const abbyPaper = env.ABBY_API_KEY ? `<section class="card"><h2>${ico('doc')} Le devis (Abby)</h2><p class="dim" style="margin:-6px 0 12px">Tel qu’Abby le présente${d.abby?.number ? `, n° ${esc(d.abby.number)}` : ' : son numéro définitif lui est donné à l’envoi'}.</p><div class="pdfview"><iframe src="/atelier/devis/${id}/pdf#view=FitH" title="Le devis (PDF Abby)" loading="lazy"></iframe></div><p style="margin:12px 0 0"><a class="btn ghost small" href="/atelier/devis/${id}/pdf" target="_blank" rel="noopener">${ico('doc')} Ouvrir le PDF</a></p></section>` : '';
  // the slots proposed, as they would leave now (still free)
  const slots = r.email && d.accept !== false ? await proposedSlots(env, d, now) : [];
  const rp = rdvPreview(d, s);
  const buttons = d.rdvMode
    ? rp
      ? `<p class="mailprev__lbl">Votre rendez-vous</p><p style="margin:0 0 4px"><b>${esc(slotText(rp))}</b></p><p class="dim" style="margin:0 0 10px">${rp.confirmed ? 'Confirmé tout de suite : sa carte cadeau règle l’acompte.' : `Bloqué dans l’agenda à l’envoi ; l’acompte réglé (sous 24 h), il est confirmé.`}</p>${rp.confirmed ? '' : `<p><span class="mailprev__btn">Régler l’acompte de ${eur(rp.due)}</span></p>`}`
      : '<p class="msg msg--warn">« RDV fixé + acompte » : choisissez la date et l’heure du rendez-vous avant l’envoi.</p>'
    : d.accept === false
      ? ''
      : slots.length
        ? `<p class="mailprev__lbl">Nos prochaines disponibilités</p>${slots.map((x) => `<p style="margin:0 0 8px"><span class="mailprev__btn mailprev__btn--slot">${esc(slotText(x))}</span></p>`).join('')}<p class="dim" style="margin:12px 0 6px">Un autre jour vous arrange mieux ?</p><p><span class="mailprev__btn mailprev__btn--ghost">Choisir mon créneau dans l’agenda</span></p><p class="dim" style="margin:0 0 6px">Vous préférez fixer la date avec nous ?</p><p><span class="mailprev__btn mailprev__btn--ghost">J’accepte ce devis, rappelez-moi</span></p><p class="hint" style="margin:8px 0 0"><a href="/atelier/devis/${id}/rediger#d-slots">Changer les créneaux proposés</a></p>`
        : '<p><span class="mailprev__btn">J’accepte et je choisis mon créneau</span></p><p class="dim" style="margin:0 0 6px">Vous préférez fixer la date avec nous ?</p><p><span class="mailprev__btn mailprev__btn--ghost">J’accepte ce devis, rappelez-moi</span></p>';
  const mail = r.email
    ? `<section class="card mailprev"><h2>${ico('mail')} L’e-mail</h2><p class="dim" style="margin:-6px 0 12px">À ${esc(r.email)} · de ${esc(B.email)} · copie dans votre Gmail</p><div class="mailprev__body">${String(d.message || '').split(/\n{2,}/).map((p) => `<p>${rich(p, [r.vehicle, d.vehicle])}</p>`).join('')}<p><span class="mailprev__btn">Voir mon devis en ligne</span></p>${d.attachPdf ? `<p class="mailprev__file">${ico('clip')} Devis ${esc(d.number)} - ${esc(B.name)}.pdf</p>` : ''}${buttons}</div><p style="margin:12px 0 0"><a class="btn ghost small" href="/atelier/devis/${r.id}/apercu-email" target="_blank" rel="noopener">${ico('mail')} Voir l’e-mail exact</a></p></section>`
    : `<p class="msg msg--warn">Ce client n’a pas d’adresse e-mail : imprimez le PDF, ou ajoutez son e-mail sur sa fiche.</p>`;
  // the shades of a window tint left to fill (« … % »): said before it leaves
  const unset = d.lines.filter((l) => /…\s?%/.test(l.detail || ''));
  const shadesWarn = unset.length ? `<p class="msg msg--warn">${ico('bell')} Teintes non précisées sur ${unset.map((l) => `« ${esc(l.label)} »`).join(', ')} : le client lira « … % ». <a href="/atelier/devis/${id}/rediger">Modifier le détail</a> si vous les connaissez, sinon c’est à choisir avec lui.</p>` : '';
  const body = `<a class="crumb" href="/atelier/devis/${id}/rediger">${ico('back')} Modifier le devis</a>
<h1>Aperçu du <em>devis</em></h1>${shadesWarn}
<p class="lead">${r.email ? `Voici exactement ce que ${esc(r.first || 'votre client')} va recevoir. Rien n’est encore parti.` : 'Le devis tel qu’il sera imprimé.'}</p>
${mail}${abbyPaper || paper}
<form class="card devsend" method="post" action="/atelier/devis/${id}/rediger"><input type="hidden" name="action" value="confirmer">
<div class="btns">${r.email ? `<button>${ico('send')} Envoyer à ${esc(r.first || 'le client')} (${eur(s.total)})</button>` : ''}<a class="btn ghost" href="/atelier/devis/${id}/rediger">Modifier</a><a class="btn ghost" href="/atelier/devis/${id}/pdf" target="_blank" rel="noopener">${ico('download')} PDF</a></div></form>`;
  return page('Aperçu du devis', '/atelier/devis', body, url, { now });
}

/** an address in its fields (street, complement, postcode, town), and back to its lines */
const splitAddr = (t) => {
  const s = String(t || '').replace(/\n/g, ', ').trim();
  const m = s.match(/^(.*?)[,\s]+(\d{5})\s+(.+)$/);
  return m ? { street: m[1].replace(/,\s*$/, '').trim(), extra: '', zip: m[2], city: m[3].trim() } : { street: s, extra: '', zip: '', city: '' };
};
const addrText = (a) => [a?.street, a?.extra, [a?.zip, a?.city].filter(Boolean).join(' ')].map((x) => String(x || '').trim()).filter(Boolean).join('\n');
const addrRead = (g) => ({ street: g('adresse').slice(0, 120), extra: g('complement').slice(0, 120), zip: g('cp').replace(/\s/g, '').slice(0, 10), city: g('ville').slice(0, 80) });
const addrBox = (field) => `<div class="addr"><p class="seg__q">Adresse <span class="dim">(facultatif)</span></p>${field('adresse', 'Adresse', 'autocomplete="off" placeholder="ex. 12 rue de la Paix"')}${field('complement', 'Complément d’adresse (facultatif)', 'autocomplete="off" placeholder="Bâtiment, étage, zone d’activité…"')}<div class="row addr__city">${field('cp', 'Code postal', 'inputmode="numeric" autocomplete="off" maxlength="5"')}${field('ville', 'Ville', 'autocomplete="off"')}</div></div>`;

/** « Nouveau devis »: who it is for — a client of the file (or a pro), else a new one */
async function newDevisPage(env, url, now) {
  const f = url.searchParams;
  const keys = ['type', 'societe', 'siret', 'adresse', 'complement', 'cp', 'ville', 'prenom', 'nom', 'tel', 'email', 'marque', 'modele', 'annee', 'plaque', 'presta'];
  let v = Object.fromEntries(keys.map((k) => [k, f.get(k) || '']));
  // a pro of the file: the company and its contact, each in its own field
  if (f.get('pro')) {
    const p = (await db(env, 'pro/get', { id: Number(f.get('pro')) })).pro;
    if (p) {
      const [first, ...rest] = String(p.contact || '').split(' ');
      const a = splitAddr(p.address);
      v = { ...v, type: 'pro', societe: p.name, siret: p.siret || '', adresse: a.street, complement: '', cp: a.zip, ville: a.city, prenom: first || '', nom: rest.join(' '), tel: p.phone || '', email: p.email || '' };
    }
  }
  const field = (n, label, attrs = '') => `<div><label for="r-${n}">${label}</label><input id="r-${n}" name="${n}" value="${esc(v[n])}" ${attrs}></div>`;
  const body = `<a class="crumb" href="/atelier/devis">${ico('back')} Devis</a>
<h1>Nouveau <em>devis</em></h1>
<p class="lead">Pour qui ? Un client de votre fichier (tapez son nom), ou un nouveau. Ensuite : les prestations, les prix, le PDF, l’envoi.</p>
<form class="card" method="post" action="/atelier/devis/nouveau" style="max-width:760px">
<div class="clientpick"><label for="r-find">Client existant</label><div class="pickbox"><input id="r-find" data-clientpick data-pro-href="/atelier/devis/nouveau?pro=" placeholder="Nom, téléphone, e-mail ou plaque…" autocomplete="off" enterkeyhint="search">${ico('search')}</div><div class="pickres" data-pickres></div><p class="hint" style="margin:6px 0 14px">Tapez deux lettres et touchez le client : sa fiche se remplit. Sinon, remplissez un nouveau client.</p></div>
${kindBox(v.type, field)}
<div class="row">${field('prenom', 'Prénom', 'autocomplete="off"')}${field('nom', 'Nom', 'autocomplete="off"')}</div>
<div class="row">${field('email', 'E-mail (pour lui envoyer le devis)', 'type="email" inputmode="email" autocomplete="off"')}${field('tel', 'Téléphone', 'type="tel" inputmode="tel" autocomplete="off"')}</div>
${addrBox(field)}
<div class="row">${field('marque', 'Marque', 'placeholder="ex. Peugeot" autocomplete="off"')}${field('modele', 'Modèle', 'placeholder="ex. 3008" autocomplete="off"')}</div>
<div class="row">${field('annee', 'Année (facultatif)', 'inputmode="numeric" maxlength="4"')}${field('plaque', 'Immatriculation (facultatif)', 'autocomplete="off" style="text-transform:uppercase"')}</div>
<button>${ico('doc')} Continuer : rédiger le devis</button></form>`;
  return page('Nouveau devis', '/atelier/devis', body, url, { now });
}

async function newDevisPost(req, env, now) {
  const f = await req.formData();
  const g = (k) => String(f.get(k) ?? '').trim();
  const pro = g('type') === 'pro';
  if (pro && !g('societe')) return redirect(`/atelier/devis/nouveau?${new URLSearchParams({ ...Object.fromEntries([...f.entries()].map(([k, x]) => [k, String(x)])), err: 'Indiquez le nom de la société.' })}`);
  if (!g('prenom') && !g('nom') && !g('email') && !g('societe')) return redirect(`/atelier/devis/nouveau?${new URLSearchParams({ ...Object.fromEntries([...f.entries()].map(([k, x]) => [k, String(x)])), err: 'Indiquez au moins le nom du client.' })}`);
  if (g('email') && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(g('email'))) return redirect(`/atelier/devis/nouveau?${new URLSearchParams({ ...Object.fromEntries([...f.entries()].map(([k, x]) => [k, String(x)])), err: 'Adresse e-mail à vérifier.' })}`);
  const car = [[g('marque'), g('modele')].filter(Boolean).join(' '), /^(19|20)\d{2}$/.test(g('annee')) ? `(${g('annee')})` : ''].filter(Boolean).join(' ');
  // (a company with no one named: its name on the card)
  const r = await db(env, 'request/add', { now, atelier: true, ctype: pro ? 'pro' : '', services: g('presta') || 'Devis rédigé à l’atelier', customer: { firstName: g('prenom'), lastName: g('nom') || (pro && !g('prenom') ? g('societe') : ''), company: pro ? g('societe') : '', email: g('email'), phone: g('tel'), vehicle: car, plate: g('plaque') } });
  await db(env, 'quote/devis-save', { id: r.requestId, devis: { atelier: true, vehicle: car, plate: g('plaque').toUpperCase(), kind: pro ? 'pro' : 'part', company: pro ? g('societe').slice(0, 120) : '', siret: pro ? g('siret').replace(/[^\d ]/g, '').slice(0, 20) : '', addr: addrRead(g), address: addrText(addrRead(g)) } });
  return redirect(`/atelier/devis/${r.requestId}/rediger`);
}

/** the quote as the editor opens it: the one saved, else written from the request (the car's
 *  category, the services asked, their price and time from the catalogue); `first`: nothing saved
 *  yet, the quote as guessed from the request */
function editorState(r, messages) {
  const saved = jsonOf(r.devis, null) || {};
  const here = saved.atelier || r.services === 'Devis rédigé à l’atelier';
  const d = {
    vehicle: r.vehicle || '',
    plate: '',
    address: '',
    lines: [],
    remiseType: 'percent',
    remise: '',
    acompteType: 'percent',
    acompte: '',
    minutes: '',
    note: '',
    message: '',
    accept: true,
    kind: r.client_type === 'pro' || r.client_company ? 'pro' : 'part',
    company: r.client_company || '',
    ...saved,
  };
  // the request: its first message (the client's words, its photos)
  const ask = messages.find((m) => m.dir === 'in') || null;
  // a first quote: written from the request (the car's category, the services asked, their price
  // and time from the catalogue), else what was asked as it is
  const guess = !saved.lines?.length && !here && !saved.blank ? devisGuess(r, ask?.text || r.message) : null;
  if (guess?.lines.length) d.lines = guess.lines;
  else if (!saved.lines?.length && !here && !saved.blank && r.services) d.lines = [{ preset: '', label: String(r.services).slice(0, 120), detail: '', qty: 1, unit: Number(r.amount) > 0 ? Number(r.amount) : '', minutes: 0 }];
  const first = !saved.lines?.length && !saved.message && !saved.blank;
  return { saved, here, d, ask, guess, first };
}

async function devisEditor(env, url, id, now) {
  const { quote: r, messages = [] } = await db(env, 'quote/get', { id });
  if (!r) return page('Devis', '/atelier/devis', '<h1>Demande introuvable</h1><p><a href="/atelier/devis">Retour aux devis</a></p>', url);
  const { saved, here, d, ask, guess, first } = editorState(r, messages);
  // opened from « Devis seul » or « Devis + son créneau » (the request's four ways)
  if (url.searchParams.get('mode') === 'seul') Object.assign(d, { accept: false, rdvMode: false });
  else if (url.searchParams.get('mode') === 'reserver') Object.assign(d, { accept: true, rdvMode: false });
  else if (url.searchParams.get('mode') === 'rdv') Object.assign(d, { accept: false, rdvMode: true });
  // what goes with the quote: the booking online, the appointment set here (« RDV fixé + acompte »), or nothing
  const mode = d.rdvMode ? 'rdv' : d.accept === false ? 'seul' : 'reserver';
  // the message: written for the client by Claude (kept for these figures), else from the lines;
  // kept as he changed it. Not ready yet: the page asks for it once open (data-dpending)
  let pending = false;
  if (!d.message) {
    const kept = jsonOf(r.draft, null);
    const key = devisKey(d);
    if (kept?.message && (kept.key === key || (kept.key === 'demande' && first))) {
      d.message = d.msgAuto = kept.message;
      d.msgAi = key;
    } else {
      d.message = d.msgAuto = devisMessage(r, { ...d, atelier: d.atelier || here });
      d.msgAi = '';
      pending = draftOn(env) && priced(d);
    }
  }
  const who = name(r);
  // the promotion codes going on, and the client's gift cards (30 November 2026)
  const [{ codes = [] }, { cards = [] }] = await Promise.all([db(env, 'quote/codes', { id, now }).catch(() => ({})), r.client_id ? db(env, 'client/cards', { id: r.client_id, now }).catch(() => ({})) : {}]);
  const cat = catalog();
  const groups = [...new Set(cat.map((x) => x.group))];
  const opts = (cur) => `<option value="">— Prestation du catalogue —</option>${groups.map((gname) => `<optgroup label="${esc(gname)}">${cat.filter((x) => x.group === gname).map((x) => `<option value="${x.id}"${cur === x.id ? ' selected' : ''}>${esc(x.label)}${x.kind ? ` · ${esc(x.kind)}` : x.detail && !x.detail.includes('\n') ? ` · ${esc(x.detail.split(',')[0])}` : ''}${x.unit !== '' ? ` — ${esc(eur(x.unit))}` : ''}</option>`).join('')}</optgroup>`).join('')}`;
  const n = 30;
  const shown = Math.max(1, d.lines.length);
  const rows = Array.from({ length: n }, (_, i) => {
    const l = d.lines[i] || {};
    return `<div class="dline"${i >= shown ? ' data-xhidden' : ''}><select name="l_preset" data-dpreset aria-label="Prestation ${i + 1} du catalogue">${opts(l.preset || '')}</select><input name="l_label" value="${esc(l.label || '')}" placeholder="Désignation" aria-label="Désignation"><textarea name="l_detail" rows="3" placeholder="Détail (facultatif)" aria-label="Détail" data-noemoji>${esc(l.detail || '')}</textarea><input name="l_qty" value="${esc(String(l.qty ?? 1).replace('.', ','))}" inputmode="decimal" aria-label="Quantité" placeholder="Qté" class="dline__qty"><input name="l_unit" value="${l.unit !== undefined && l.unit !== '' ? esc(String(l.unit).replace('.', ',')) : ''}" inputmode="decimal" placeholder="Prix €" aria-label="Prix unitaire en euros" class="dline__unit"><b class="dline__tot" data-dtot></b><button type="button" class="ghost small dline__x" data-delline aria-label="Supprimer la ligne ${i + 1}" title="Supprimer cette ligne">${ico('trash')}</button></div>`;
  }).join('');
  const s = devisSums(d);
  const car = carParts(d.vehicle);
  const a = d.addr || splitAddr(d.address);
  const vals = { societe: d.company, siret: d.siret, adresse: a.street, complement: a.extra, cp: a.zip, ville: a.city };
  const efield = (n, label, attrs = '') => `<div><label for="r-${n}">${label}</label><input id="r-${n}" name="${n}" value="${esc(vals[n] || '')}" ${attrs}></div>`;
  const sent = d.sent
    ? `<p class="msg msg--ok">${ico('check')} ${esc(d.number || '')} envoyé le ${esc(dateOf(d.sent))} (${eur(d.total || 0)}). Vous pouvez le modifier et le renvoyer : le client reçoit la nouvelle version. Ou <button form="d-refaire" class="linkbtn" data-confirm="Refaire le devis de zéro ? Un devis vierge s’ouvre (nouveau numéro) ; ${esc(d.number || 'le devis envoyé')} reste valable pour le client jusqu’à l’envoi du nouveau.">refaire le devis de zéro</button>.</p><form id="d-refaire" method="post" action="/atelier/devis/${r.id}/refaire" hidden></form>`
    : d.prev
      ? `<p class="msg msg--warn">${ico('doc')} Nouveau devis, vierge : il remplacera ${esc(d.prev.number || 'le devis envoyé')} (${eur(d.prev.total || 0)}, envoyé le ${esc(dateOf(d.prev.sent))}), qui reste valable pour ${esc(r.first || 'le client')} jusqu’à l’envoi de celui-ci. Le client et le véhicule sont gardés : choisissez les prestations.</p>`
      : '';
  // the request, above the quote: what the client wrote, its car, its photos
  const askFacts = [r.vehicle, !here && r.services, r.wish && `souhaité : ${r.wish}`, `${when(r.at, now)}`].filter(Boolean);
  const askCard = here
    ? ''
    : `<section class="card dask"><div class="dask__head"><h2>${ico('chat')} La demande de ${esc(r.first || who)}</h2><a class="btn ghost small" href="/atelier/devis/${r.id}">Discussion et suivi</a></div><p class="dask__facts">${askFacts.map((x) => `<span>${esc(x)}</span>`).join('')}</p>${ask?.text ? `<blockquote class="dask__msg">${esc(String(ask.text).trim())}</blockquote>` : ''}${filesHtml(ask?.files)}</section>`;
  const guessed = guess?.lines.length
    ? `<p class="msg msg--ok dguess">${ico('check')}<span>Prérempli d’après la demande : ${guess.kindLabel ? `${esc(r.vehicle || 'véhicule')} → <b>${esc(guess.kindLabel.toLowerCase())}</b> · ` : ''}${guess.lines.map((l) => `<b>${esc(l.label)}</b>${l.unit !== '' ? ` ${eur(l.unit)}` : ''}`).join(' + ')}. Vérifiez, changez ce qu’il faut${guess.lines.some((l) => l.unit === '') ? ' : un prix reste à mettre' : ''}.${guess.tintNoKind ? ' Le modèle du véhicule n’est pas reconnu : choisissez la ligne « Vitres teintées » de sa catégorie dans le catalogue.' : ''}</span></p>`
    : '';
  const body = `<a class="crumb" href="${here ? `/atelier/devis/${r.id}` : '/atelier/devis'}">${ico('back')} ${here ? esc(who) : 'Tous les devis'}</a>
<div class="qhead"><span class="avatar" aria-hidden="true">${esc(initials(r))}</span><div><h1>Devis <em>${esc(d.abby?.number || (env.ABBY_API_KEY && !d.sent ? 'nouveau' : d.number || devisNumber(r, now)))}</em></h1><span class="dim">${esc(d.kind === 'pro' && d.company ? `${d.company} (${who})` : who)}${r.email ? ` · ${esc(r.email)}` : ''}</span></div>${r.phone ? `<a class="btn small qhead__call" href="tel:${esc(tel(r.phone))}">${ico('phone')} Appeler</a>` : ''}</div>
${sent}${askCard}${guessed}
<form class="dform" method="post" action="/atelier/devis/${r.id}/rediger" data-devis data-catalog="${esc(JSON.stringify(Object.fromEntries(cat.map((x) => [x.id, { label: x.label, detail: x.detail, unit: x.unit }]))))}">
<section class="card"><h2>${ico('car')} Client et véhicule</h2>
<div class="row"><div><label for="d-civ">Le message commence par…</label><select id="d-civ" name="civilite">${[['', `Bonjour ${r.first || ''}`], ['Monsieur', `Bonjour Monsieur ${r.last || ''}`], ['Madame', `Bonjour Madame ${r.last || ''}`]].map(([v, l]) => `<option value="${v}"${(d.civ || '') === v ? ' selected' : ''}>${esc(l.trim())},</option>`).join('')}</select></div><div></div></div>
<div class="row"><div><label for="d-make">Marque</label><input id="d-make" name="marque" value="${esc(car.make)}" placeholder="ex. Peugeot" autocomplete="off"></div><div><label for="d-model">Modèle</label><input id="d-model" name="modele" value="${esc(car.model)}" placeholder="ex. 3008" autocomplete="off"></div></div>
<div class="row"><div><label for="d-year">Année (facultatif)</label><input id="d-year" name="annee" value="${esc(car.year)}" inputmode="numeric" maxlength="4" placeholder="ex. 2021" autocomplete="off"></div><div><label for="d-plate">Immatriculation (facultatif)</label><input id="d-plate" name="plaque" value="${esc(d.plate)}" style="text-transform:uppercase" autocomplete="off"></div></div>
${kindBox(d.kind, efield).replace(/<p class="hint" style="margin:-4px 0 14px">Le contact ci-dessous[^<]*<\/p>/, `<p class="hint" style="margin:-4px 0 14px">Adressé à l’attention de ${esc(who)} ; l’adresse : celle de la société.</p>`)}
<details class="dfold"${a.street || a.zip || a.city || d.kind === 'pro' ? ' open' : ''}><summary>Adresse du client <span class="dim">(facultatif)</span></summary>${addrBox(efield)}</details></section>
<section class="card"><h2>${ico('bolt')} Prestations</h2><p class="dim" style="margin:-6px 0 12px">Choisissez dans le catalogue (tout se remplit), ou écrivez la vôtre. La désignation et le détail sont ce que le client lit sur le devis.</p>
<div class="dhead" aria-hidden="true"><span>Catalogue</span><span>Désignation</span><span>Détail (facultatif)</span><span>Qté</span><span>Prix unitaire</span><span>Total</span><span></span></div>
<div class="dlines">${rows}</div><button type="button" class="ghost small" data-addline style="margin-top:8px">${ico('plus')} Ajouter une prestation</button>
<div class="row3" style="margin-top:14px"><div><label for="d-rt">Remise</label><select id="d-rt" name="remise_type"><option value="percent"${d.remiseType === 'percent' ? ' selected' : ''}>en %</option><option value="amount"${d.remiseType === 'amount' ? ' selected' : ''}>en €</option></select></div><div><label for="d-r">Valeur</label><input id="d-r" name="remise" value="${esc(d.remise)}" inputmode="decimal" placeholder="ex. 10"></div><div><label for="d-min">Temps de travail</label><select id="d-min" name="duree"><option value="">Calculé : ${esc(formatDuration(devisMinutes({ ...d, minutes: '' }) || 60))}</option>${DURATIONS.map((m) => `<option value="${m}"${Number(d.minutes) === m ? ' selected' : ''}>${esc(durationLabel(m))}</option>`).join('')}</select></div></div>
<p class="hint" style="margin:-6px 0 14px">Le temps de travail réserve l’agenda quand le client choisit son créneau depuis le devis : 8 h – 12 h, 13 h – 17 h, puis les jours suivants.</p>
<div class="row" id="d-offres"><div><label for="d-code">Code promo</label><select id="d-code" name="code_promo" data-dcode><option value="">Aucun</option>${codes.map((x) => `<option value="${esc(x.code)}" data-pct="${x.percent || 0}" data-amt="${x.amount || 0}" data-svc="${esc(x.services.join(','))}"${d.code === x.code ? ' selected' : ''}>${esc(x.code)} · ${x.percent ? `−${String(x.percent).replace('.', ',')} %` : `−${eur(x.amount)}`} · ${esc(codeFrom(x) || `jusqu’au ${dateOf(x.expires)}`)}</option>`).join('')}${d.code && !codes.some((x) => x.code === d.code) ? `<option value="${esc(d.code)}" ${d.codeRule ? `data-pct="${d.codeRule.percent || 0}" data-amt="${d.codeRule.amount || 0}" data-svc="${esc((d.codeRule.services || []).join(','))}"` : `data-fixed="${Number(d.codeOff) || 0}"`} selected>${esc(d.code)} (déjà sur le devis : −${eur(Number(d.codeOff) || 0)})</option>` : ''}<option value="autre">Un autre code (le taper)…</option></select><input name="code_autre" data-dcodeother="/atelier/devis/${r.id}/code" autocomplete="off" spellcheck="false" maxlength="24" placeholder="PRO-GARAGE, parrainage, Premium…" style="text-transform:uppercase;margin-top:6px" hidden aria-label="Le code"><p class="hint osum" data-dcodemsg aria-live="polite" hidden></p></div>
<div><label for="d-card">Carte cadeau</label><select id="d-card" name="carte" data-dcard><option value="">Aucune</option>${cards.map((c) => `<option value="${esc(c.code)}" data-amount="${c.balance}"${d.gift === c.code ? ' selected' : ''}>${esc(c.code)} · ${eur(c.balance)} · ${esc(c.label)}</option>`).join('')}<option value="autre" data-amount="${d.gift && !cards.some((c) => c.code === d.gift) ? Number(d.giftAmount) || 0 : ''}"${d.gift && !cards.some((c) => c.code === d.gift) ? ' selected' : ''}>Une autre carte (taper son code)…</option></select><input name="carte_autre" data-dcardother value="${d.gift && !cards.some((c) => c.code === d.gift) ? esc(d.gift) : ''}" placeholder="CADEAU-XXXX-XXXX, ou un bon d’achat" style="text-transform:uppercase;margin-top:6px"${d.gift && !cards.some((c) => c.code === d.gift) ? '' : ' hidden'} aria-label="Code de la carte cadeau"></div></div>
<p class="hint" style="margin:-6px 0 14px">Le code promo se calcule sur les prestations ; la carte cadeau se déduit de ce que le client paie (l’acompte d’abord). Elle se débite quand il réserve et paie depuis le devis (ou à l’atelier : « Régler avec une carte cadeau » sur son RDV). Un code et une carte au plus.${cards.length ? '' : r.client_id ? ' Ce client n’a pas de carte cadeau en cours.' : ''}</p>
<div class="dsum" data-dsum><span>Total</span><b data-dtotal>${eur(s.total)}</b><small data-dgross>${s.off ? `${eur(s.gross)} − ${eur(s.off)} de remise` : ''}</small><small data-dgift>${s.gift ? `Carte cadeau − ${eur(s.gift)} · reste à payer ${eur(s.toPay)}` : ''}</small></div>
<div class="row3 dacompte"><div><label for="d-at">Acompte à la réservation</label><select id="d-at" name="acompte_type"><option value="percent"${d.acompteType !== 'amount' ? ' selected' : ''}>en %</option><option value="amount"${d.acompteType === 'amount' ? ' selected' : ''}>en €</option></select></div><div><label for="d-a">Valeur</label><input id="d-a" name="acompte" value="${esc(d.acompte)}" inputmode="decimal" placeholder="${Math.round(R.depositRate * 100)}"></div><div class="dacompte__res"><span>Le client règle</span><b data-ddep>${eur(s.deposit)}</b><small data-drest>reste ${eur(Math.round((s.total - s.deposit) * 100) / 100)} à l’atelier</small></div></div>
<p class="hint" style="margin:-6px 0 14px">Vide : ${Math.round(R.depositRate * 100)} % comme d’habitude. C’est ce que le client paie en ligne en réservant son créneau depuis le devis.</p>
<label for="d-note">Remarque sur le devis (facultatif)</label><textarea id="d-note" name="note" data-noemoji style="min-height:70px" placeholder="ex. Teinte 20 % sur la lunette arrière, déchromage des baguettes compris.">${esc(d.note)}</textarea></section>
${r.email ? `<section class="card dslots${d.slotsOn ? '' : ' is-closed'}" id="d-slots" data-dslots="/atelier/devis/${r.id}/creneaux"><h2>${ico('cal')} Rendez-vous proposés dans l’e-mail</h2><div class="checks" style="margin:-4px 0 10px"><label><input type="checkbox" name="creneaux_on" value="1"${d.slotsOn ? ' checked' : ''} data-dslotson> Proposer des créneaux précis dans l’e-mail (facultatif)</label></div><p class="dim dslots__more" style="margin:0 0 12px">Les prochains créneaux libres pour <b data-dslotmin>${esc(formatDuration(devisMinutes(d) || 60))}</b> de travail. Cochez ceux à proposer (${MAX_SLOTS} au plus) : ${esc(r.first || 'le client')} touche celui qui lui convient dans l’e-mail, règle l’acompte, et le rendez-vous est réservé. Un autre jour reste possible dans l’agenda.</p><div class="dslots__list dslots__more" data-dslotlist><p class="dim" style="margin:0">Recherche des créneaux libres…</p></div><p class="hint dslots__st dslots__more" data-dslotst role="status" aria-live="polite"></p><p class="msg msg--warn dslots__off" hidden>« Devis seul » : aucun créneau ni bouton de réservation dans l’e-mail.</p></section>` : ''}
<section class="card"><h2>${ico('send')} Le message au client</h2>
<div class="msghead"><label for="d-msg">Message (le devis PDF est joint)</label><button name="action" value="message" class="ghost small">${ico('send')} Rédiger le message pour moi</button></div>
<div class="dmsgbox"><textarea id="d-msg" name="message" style="min-height:320px" data-dmsg="/atelier/devis/${r.id}/message"${draftOn(env) ? ` data-dai data-dwho="${esc(r.first || 'le client')}"` : ''}${pending ? ' data-dpending' : ''}>${esc(d.message)}</textarea><p class="dmsgst" data-dmsgst role="status" aria-live="polite"${pending ? '' : ' hidden'}>${pending ? `✍️ Rédaction du message pour ${esc(r.first || 'le client')}…` : ''}</p></div><input type="hidden" name="msg_auto" value="${esc(d.msgAuto || '')}"><input type="hidden" name="msg_ai" value="${esc(d.msgAi || '')}">
<p class="hint" style="margin:-6px 0 12px">${draftOn(env) ? `Écrit pour ${esc(r.first || 'le client')}, d’après sa demande et le devis : les points importants en gras (**comme ceci**), un smiley. Tant que vous n’y touchez pas, il se réécrit quand les prestations changent. Relisez, ajustez.` : 'Écrit à partir des prestations, du temps de travail et de l’acompte : tant que vous n’y touchez pas, il suit vos changements. Relisez, ajustez. Les mots entre **deux étoiles** partent en gras.'}</p>
<div class="checks" style="margin:0 0 6px"><label><input type="checkbox" name="joindre_pdf" value="1"${d.attachPdf ? ' checked' : ''}> Joindre aussi le PDF à l’e-mail</label></div><p class="hint" style="margin:-4px 0 12px">Sans pièce jointe, ${esc(r.first || 'le client')} découvre son devis en touchant « Voir mon devis en ligne » (vous êtes prévenu quand il l’ouvre) ; il peut l’y télécharger et l’imprimer.</p>
<p class="seg__q">Avec le devis</p><div class="seg seg--3 dmode" role="radiogroup" aria-label="Avec le devis">${[
    ['reserver', 'Il réserve en ligne', '« J’accepte et je choisis mon créneau », l’acompte en ligne (ou « rappelez-moi »)'],
    ['rdv', 'RDV fixé + acompte', 'vous fixez la date : le créneau est bloqué, il règle l’acompte depuis le même e-mail'],
    ['seul', 'Devis seul', 'déjà accepté, RDV fixé : aucun bouton, le devis passe en « Validé »'],
  ]
    .map(([id, label, hint]) => `<label><input type="radio" name="apres" value="${id}"${mode === id ? ' checked' : ''}><span><b>${label}</b><small>${hint}</small></span></label>`)
    .join('')}</div>
<div class="drdv" data-drdv${mode === 'rdv' ? '' : ' hidden'}><div class="row"><div><label for="d-rdate">Date du rendez-vous</label><input id="d-rdate" type="date" name="rdv_date" value="${esc(d.rdvDate || '')}" min="${esc(paris(now).date)}"></div><div><label for="d-rheure">Heure</label><input id="d-rheure" type="time" name="rdv_heure" value="${esc(d.rdvTime || '')}" step="900"></div></div>
<div class="checks"><label><input type="checkbox" name="rdv_force" value="1"${d.rdvForce ? ' checked' : ''}> Garder ce créneau même s’il chevauche l’agenda ou sort des horaires</label></div>
<p class="hint" style="margin:-4px 0 12px">À l’envoi, le créneau (${esc(formatDuration(devisMinutes(d) || 60))} de travail) est bloqué dans l’agenda et ${esc(r.first || 'le client')} reçoit un seul e-mail : le devis, son rendez-vous et le bouton « Régler l’acompte de ${esc(eur(s.depositNow))} » (valable 24 h, ensuite le créneau est libéré). Payé : le rendez-vous est confirmé, comme une réservation en ligne.</p>${
    d.rdv?.link && d.rdv.sent ? `<p class="msg msg--warn" style="margin:0 0 12px">Déjà envoyé avec le rendez-vous du ${esc(rdvText(d.rdv.date, d.rdv.time))}. Envoyer de nouveau annule ce lien et bloque le nouveau créneau.</p>` : ''
  }</div>
<div class="btns dsend">${r.email ? `<button name="action" value="envoyer" data-confirm="${esc(`Envoyer le devis à ${r.first || who} (${r.email}) ?`)}">${ico('send')} Envoyer le devis à ${esc(r.first || 'le client')}</button>` : ''}<button name="action" value="apercu"${r.email ? ' class="ghost"' : ''}>${ico('search')} ${r.email ? 'Voir avant l’envoi' : 'Voir le devis'}</button><button name="action" value="garder" class="ghost">${ico('check')} Enregistrer</button><button name="action" value="pdf" class="ghost" formtarget="_blank">${ico('download')} PDF</button></div>
<p class="hint">${r.email ? `« Envoyer » part tout de suite (le devis PDF joint, les boutons « J’accepte ») ; « Voir avant l’envoi » montre d’abord le devis et l’e-mail tels que ${esc(r.first || 'le client')} les recevra.` : 'Ce client n’a pas d’e-mail : voyez le devis, puis le PDF pour l’imprimer ou l’envoyer vous-même.'}</p></section></form>`;
  return page(`Devis ${who}`, '/atelier/devis', body, url, { now });
}

/** « RDV fixé + acompte » (10 December 2026): the quote's appointment, on the day and hour the
 *  workshop set, held in the agenda while its deposit waits (the same booking as the client's own
 *  from its quote: its lines, its discount, its gift card, its deposit); the one sent before with
 *  this quote cancelled first. { link, rdv } for the e-mail, or { error } (nothing made). */
/** the appointment of « RDV fixé + acompte » as its e-mail shows it (its end; its payment page is
 *  made when it leaves), or null (another way, or no day yet) */
function rdvPreview(d, s) {
  if (!d.rdvMode || !d.rdvDate || !d.rdvTime) return null;
  const span = jobSpan(d.rdvDate, d.rdvTime, devisMinutes(d) || 60, { ...R, spill: true });
  const end = span?.end ? paris(span.end) : null;
  return { date: d.rdvDate, time: d.rdvTime, end: end ? `${end.date} ${end.time}` : '', due: s.depositNow, total: s.total, gift: s.gift, url: 'https://checkout.stripe.com/', confirmed: s.gift > 0 && s.depositNow < 0.5, hours: 24 };
}
async function holdQuoteSlot(env, r, d, sums, now) {
  const was = d.rdv?.link ? (await db(env, 'link/get', { id: Number(d.rdv.link) })).link : null;
  if (was && ['paye', 'confirme'].includes(was.status)) return { error: 'Ce devis a déjà son rendez-vous, réglé : changez-le depuis sa fiche.' };
  if (was && ['attente', 'planifie'].includes(was.status)) {
    const c = await atelierCancel(env, was.id);
    if (!c.ok) return { error: c.error || 'Le rendez-vous envoyé avant n’a pas pu être annulé : réessayez.' };
  }
  // (the quote's time of work on its first line: the appointment lasts what the quote says)
  const extra = quoteLines({ lines: d.lines }).map((l, i) => ({ ...l, minutes: i === 0 ? devisMinutes(d) || 60 : 0 }));
  const res = await atelierBooking(
    env,
    {
      customer: { firstName: r.first || '', lastName: r.last || '', email: r.email || '', phone: r.phone || '', vehicle: d.vehicle || r.vehicle || '', plate: d.plate || '', company: d.kind === 'pro' ? d.company || '' : '' },
      config: {},
      extra,
      date: d.rdvDate,
      time: d.rdvTime,
      force: !!d.rdvForce,
      mode: 'deposit',
      canal: 'mail',
      request: r.id,
      remise: sums.off ? { type: 'amount', value: String(sums.off) } : undefined,
      deposit: sums.deposit,
      gift: sums.gift ? d.gift : '',
      hours: 24,
      note: '',
      selfService: true,
      // (the payment page left: the quote's page says until when the slot waits, with its button)
      leave: r.token ? `/devis/?n=${r.id}&t=${r.token}` : '',
    },
    now
  ).catch((err) => ({ error: err.message }));
  if (!res?.ok) return { error: res?.error || 'Le rendez-vous n’a pas pu être bloqué : réessayez.' };
  const { link } = await db(env, 'link/get', { id: res.id }).catch(() => ({}));
  const confirmed = !!res.confirmed;
  return { link: res.id, rdv: { ...rdvPreview(d, sums), due: confirmed ? 0 : Number(link?.due ?? sums.depositNow), url: res.url || '', confirmed, hours: confirmed ? 0 : 24 } };
}

async function devisPost(req, env, id, now) {
  const f = await req.formData();
  const { quote: r, messages = [] } = await db(env, 'quote/get', { id });
  if (!r) return back('/atelier/devis', { err: 'Demande introuvable.' });
  const before = jsonOf(r.devis, null) || {};
  const action = String(f.get('action') || 'garder');
  // « Envoyer » from the preview: the quote as saved, as seen
  const d = action === 'confirmer' ? { ...before } : { ...before, ...devisRead(f) };
  d.number = before.number || devisNumber(r, now);
  const back2 = (q) => back(`/atelier/devis/${id}/rediger`, q);
  // the promotion code and the gift card: checked, their amounts worked out (a wrong one taken off)
  if (d.code || d.gift || before.code || before.gift) {
    const o = await withOffers(env, id, d, before, now);
    Object.assign(d, o.d);
    if (o.error) {
      await db(env, 'quote/devis-save', { id, devis: d });
      return back(`/atelier/devis/${id}/rediger#d-offres`, { err: o.error });
    }
  }
  if (action !== 'garder' && !d.lines?.length) {
    await db(env, 'quote/devis-save', { id, devis: d });
    return back2({ err: 'Ajoutez au moins une prestation.' });
  }
  const sums = devisSums(d);
  // a quote begun here: in the list of quotes, the services written on it
  if (d.lines?.length && (!r.services || r.services === 'Devis rédigé à l’atelier' || (d.blank && (action === 'envoyer' || action === 'confirmer')))) await db(env, 'quote/services', { id, services: d.lines.map((l) => l.label).join(' + ').slice(0, 300) });
  if (action !== 'garder' && sums.total >= 1 && sums.deposit < 1) {
    await db(env, 'quote/devis-save', { id, devis: d });
    return back2({ err: 'L’acompte doit être d’au moins 1 € : il se paie en ligne quand le client réserve depuis le devis.' });
  }
  if (action === 'pdf') {
    const pdf = await quotePdf(env, r, d, now);
    await db(env, 'quote/devis-save', { id, devis: pdf.abby ? { ...d, abby: pdf.abby } : d });
    if (!pdf.ok) return back2({ err: pdf.error });
    return pdfResponse(pdf.bytes, `Devis ${pdf.number || d.number} - ${B.name}.pdf`);
  }
  // « Rédiger le message pour moi »: a new one, written for the client (else from the lines)
  if (action === 'message') {
    const got = await draftFor(env, r, d, messages, { force: true, timeout: 40000 });
    d.message = d.msgAuto = got ? got.message : devisMessage(r, d);
    d.msgAi = got ? got.key : '';
    await db(env, 'quote/devis-save', { id, devis: d });
    return back(`/atelier/devis/${id}/rediger#d-msg`, { ok: got ? `Message rédigé pour ${r.first || 'le client'}, d’après sa demande : relisez-le, ajustez si besoin.` : 'Message rédigé à partir des prestations : relisez-le, ajustez si besoin.' });
  }
  // the message he did not touch: kept when written for the client for these figures, else written
  // again (for the client, else from the lines as they are now)
  if (action !== 'confirmer' && (!d.message || (d.msgAuto && d.message === d.msgAuto)) && !(d.msgAi && d.message && d.msgAi === devisKey(d))) {
    const got = await draftFor(env, r, d, messages, { effort: 'low', timeout: 40000 });
    if (got) {
      d.message = d.msgAuto = got.message;
      d.msgAi = got.key;
    } else if (!d.msgAi || !d.message) {
      d.message = d.msgAuto = devisMessage(r, d);
      d.msgAi = '';
    }
  }
  // written for the client before the prices changed, and not written again: not sent as it is
  if ((action === 'envoyer' || action === 'confirmer') && d.msgAi && d.message && d.message === d.msgAuto && d.msgAi !== devisKey(d)) {
    await db(env, 'quote/devis-save', { id, devis: d });
    return back(`/atelier/devis/${id}/rediger#d-msg`, { err: 'Les prestations ont changé depuis la rédaction du message : relisez-le (les prix y sont cités), ou touchez « Rédiger le message pour moi ».' });
  }
  if (action === 'apercu') {
    await db(env, 'quote/devis-save', { id, devis: d });
    return redirect(`/atelier/devis/${id}/apercu`);
  }
  if (action === 'envoyer' || action === 'confirmer') {
    if (!r.email) return back2({ err: 'Ce client n’a pas d’adresse e-mail.' });
    if (!d.message) return back2({ err: 'Écrivez le message au client.' });
    // « RDV fixé + acompte » (10 December 2026): its day and hour, said before anything is made
    const fixing = !!d.rdvMode;
    if (fixing && (!d.rdvDate || !d.rdvTime)) {
      await db(env, 'quote/devis-save', { id, devis: d });
      return back2({ err: 'Choisissez la date et l’heure du rendez-vous (« RDV fixé + acompte »).' });
    }
    // the quote made in Abby and numbered there (Abby connected), else the space's own PDF
    const pdf = await quotePdf(env, r, d, now, { final: true });
    if (pdf.abby) d.abby = pdf.abby;
    if (!pdf.ok) {
      await db(env, 'quote/devis-save', { id, devis: d });
      return back2({ err: `${pdf.error} Rien n’est parti au client.` });
    }
    if (pdf.number) d.number = pdf.number;
    // its appointment held in the agenda and its deposit's payment page (valid 24 h), for the e-mail
    const held = fixing ? await holdQuoteSlot(env, r, d, sums, now) : null;
    if (held?.error) {
      await db(env, 'quote/devis-save', { id, devis: d });
      return back2({ err: `${held.error} Rien n’est parti au client.` });
    }
    const fd = new FormData();
    fd.set('message', d.message);
    fd.set('montant', String(sums.total));
    if (held) fd.set('rdv', JSON.stringify(held.rdv));
    if (d.accept) fd.set('accepter', '1');
    // (a quote written here: the client books its slot from it, the slots ticked proposed, still free;
    // « Voir mon devis en ligne », the workshop told when the client opens it)
    fd.set('devis', '1');
    fd.set('voir', '1');
    const slots = d.accept ? await proposedSlots(env, d, now) : [];
    if (slots.length) fd.set('creneaux', JSON.stringify(slots));
    // (the PDF attached only when asked for: else the client discovers the quote on its page)
    if (d.attachPdf) fd.set('fichiers', new File([pdf.bytes], `Devis ${d.number} - ${B.name}.pdf`, { type: 'application/pdf' }));
    const res = await atelierFetch(env, 'quote/reply', { method: 'POST', headers: { 'x-request': String(id), 'x-now': String(now) }, body: fd });
    const out = res.ok ? await res.json() : { ok: false, error: 'Erreur du serveur : réessayez.' };
    if (!out.ok) {
      // (its slot freed: nothing reached the client)
      if (held && !held.rdv.confirmed) await atelierCancel(env, held.link).catch(() => {});
      await db(env, 'quote/devis-save', { id, devis: d });
      return back2({ err: held && !held.rdv.confirmed ? `${out.error} Le créneau est libéré.` : out.error });
    }
    // (the quote replaced: no longer the client's; the new one is no longer « blank »)
    await db(env, 'quote/devis-save', { id, devis: { ...d, sent: now, total: sums.total, proposed: slots, prev: undefined, blank: undefined, replaced: d.prev ? [...(d.replaced || []), { number: d.prev.number, total: d.prev.total, sent: d.prev.sent }] : d.replaced, ...(held ? { rdv: { link: held.link, date: d.rdvDate, time: d.rdvTime, due: held.rdv.due, confirmed: held.rdv.confirmed, sent: now } } : {}) } });
    if (held) {
      if (held.rdv.confirmed) await db(env, 'quote/status', { id, status: 'valide', now });
      const when = rdvText(d.rdvDate, d.rdvTime);
      return back(`/atelier/devis/${id}`, { ok: held.rdv.confirmed ? `Devis ${d.number} envoyé à ${r.first || 'votre client'} avec son rendez-vous du ${when}, confirmé : sa carte cadeau règle l’acompte.` : `Devis ${d.number} envoyé à ${r.first || 'votre client'} avec son rendez-vous du ${when} (bloqué dans l’agenda) et le bouton pour régler l’acompte de ${eur(held.rdv.due)}, valable 24 h. Payé : le rendez-vous est confirmé.` });
    }
    // « Devis seul »: already accepted, its appointment agreed: « Validé » (no reminder), then the
    // appointment to block in the calendar, from the quote
    if (!d.accept) await db(env, 'quote/status', { id, status: 'valide', now });
    return back(`/atelier/devis/${id}`, { ok: `Devis ${d.number} envoyé à ${r.first || 'votre client'} (${eur(sums.total)})${slots.length ? `, avec ${slots.length} créneau${slots.length > 1 ? 'x' : ''} proposé${slots.length > 1 ? 's' : ''}` : ''}.${d.accept ? '' : ' Bloquez maintenant son rendez-vous : « Caler le rendez-vous », ci-contre.'}` });
  }
  await db(env, 'quote/devis-save', { id, devis: d });
  return back2({ ok: `Devis enregistré : ${eur(sums.total)}.` });
}

/** the workshop's answer, written here: passed as it is (multipart, files) to the database, which sends it */
async function quoteReplyPost(req, env, id, now) {
  const res = await atelierFetch(env, 'quote/reply', { method: 'POST', headers: { 'content-type': req.headers.get('content-type') || '', 'x-request': String(id), 'x-now': String(now) }, body: await req.arrayBuffer() });
  const out = res.ok ? await res.json() : { ok: false, error: 'Erreur du serveur : réessayez.' };
  if (out.ok) await db(env, 'quote/reply-draft', { id, text: '' });
  return back(`/atelier/devis/${id}`, out.ok ? { ok: 'Message envoyé au client.' } : { err: out.error });
}

/** a photo or a document of a discussion; never run as a page (sandbox, no sniffing) */
async function fileGet(env, id) {
  const res = await atelierFetch(env, `file/raw?id=${id}`, { method: 'GET' });
  if (!res.ok) return new Response('Fichier introuvable', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  const type = res.headers.get('content-type') || 'application/octet-stream';
  const name = decodeURIComponent(res.headers.get('x-name') || 'fichier');
  const inline = /^image\/(jpeg|png|webp|gif|avif)$|^application\/pdf$/.test(type);
  const image = type.startsWith('image/') && inline;
  // anything else than a photo or a PDF is only downloaded, never shown
  return new Response(res.body, { headers: { 'content-type': inline ? type : 'application/octet-stream', 'content-disposition': `${inline ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(name)}`, 'cache-control': 'private, max-age=3600', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex', ...(image ? { 'content-security-policy': "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox" } : {}) } });
}

// ---------------------------------------------------------------- appointments from the calendar
/** the appointments in the calendar between two days, with their booking when known: the ones
 *  booked here or online, and the ones written straight into Google Calendar (never a slot only
 *  held while a client pays, never an all-day event) */
async function calendarBookings(env, from, to) {
  // (the calendar and the appointments of the file asked together: Google answers in 200 ms)
  const [events, list] = await Promise.all([calEvents(env, dayStart(from), dayStart(addDays(to, 1))).catch(() => null), db(env, 'bookings/list', { from: addDays(from, -62), to: addDays(to, 62), limit: 500 })]);
  if (!events) return null;
  const listed = list.bookings;
  const known = Object.fromEntries(listed.map((b) => [b.session, b]));
  const byEvent = Object.fromEntries(listed.filter((b) => b.event).map((b) => [b.event, b]));
  return events
    .filter((e) => e.status !== 'cancelled' && e.start?.dateTime && e.extendedProperties?.private?.solarcarHold !== '1' && e.extendedProperties?.private?.suiteHold !== '1')
    .map((e) => {
      const at = paris(Date.parse(e.start.dateTime));
      const end = paris(Date.parse(e.end.dateTime));
      const p = e.extendedProperties?.private || {};
      // a block after the first one: its appointment, « bloc 2/4 »
      const b = known[p.session] || (p.suiteOf ? byEvent[p.suiteOf] || null : null);
      return { at, end, event: e, b, ...(p.suiteOf ? { part: `bloc ${p.part}`, suite: true } : {}) };
    })
    // a job of several days: on each working day it covers (« jour 2/3 »)
    .flatMap((x) => {
      const parts = spread(Date.parse(x.event.start.dateTime), Date.parse(x.event.end.dateTime));
      return parts.map(([s, e], k) => (parts.length > 1 ? { ...x, at: paris(s), end: paris(e), part: `jour ${k + 1}/${parts.length}` } : x));
    })
    .filter((x) => x.at.date >= from && x.at.date <= to)
    .sort((x, y) => (x.at.date + x.at.time < y.at.date + y.at.time ? -1 : 1))
    .reduce(byDay((x) => x.b?.session || x.event.extendedProperties?.private?.suiteOf || x.event.id, (x) => x.at.date, (y, x) => {
      if (x.end.date + x.end.time > y.end.date + y.end.time) y.end = x.end;
      if (!x.suite) y.suite = false;
    }), [])
    .map(dayParts((x) => x.b?.session || x.event.extendedProperties?.private?.suiteOf || x.event.id, (x) => x.at.date));
}
/** the blocks of one appointment on one day (8-12, 13-16): one entry, from its first start to its
 *  last end; key, day: how an entry is told apart; merge(kept, other) */
const byDay = (key, day, merge) => (out, x) => {
  const k = `${key(x)}|${day(x)}`;
  const kept = out.find((y) => y._k === k);
  if (kept) merge(kept, x);
  else out.push({ ...x, _k: k });
  return out;
};
/** an appointment over several days: « jour 2/3 » on each of its days (its days from its booking,
 *  else from the entries read) */
const dayParts = (key, day) => (x, i, all) => {
  const sp = x.b?.date && x.b?.time ? jobSpan(x.b.date, x.b.time, Number(x.b.minutes) || 60, { ...R, spill: true }) : null;
  const days = sp ? [...new Set(sp.segments.map(([a]) => paris(a).date))] : [...new Set(all.filter((y) => key(y) === key(x)).map(day))].sort();
  const { _k, ...rest } = x;
  return days.length > 1 && days.includes(day(x)) ? { ...rest, part: `jour ${days.indexOf(day(x)) + 1}/${days.length}` } : { ...rest, part: rest.suite || rest.part?.startsWith('bloc') ? undefined : rest.part };
};
/** [start, end] cut into its working days (a job of 3 days: 3 pieces, the weekend skipped) */
function spread(start, end) {
  const first = paris(start).date;
  const last = paris(end - 1).date;
  if (first === last) return [[start, end]];
  const open = R.periods[0][0];
  const close = R.periods[R.periods.length - 1][1];
  const out = [];
  for (let d = first; d <= last && out.length < 40; d = addDays(d, 1)) {
    const s = d === first ? start : zonedToUtc(d, open, R.timeZone);
    const e = d === last ? end : zonedToUtc(d, close, R.timeZone);
    if (e > s && R.days.includes(((new Date(`${d}T12:00:00Z`).getUTCDay() + 6) % 7) + 1)) out.push([s, e]);
  }
  return out.length ? out : [[start, end]];
}

/** once: the bookings made before the client file existed, read back from the calendar and Stripe */
let BACKFILLED = false;
async function backfill(env, now) {
  if ((await db(env, 'setting/get', { key: 'backfilled' })).value) return;
  const today = paris(now).date;
  const events = await bookedEvents(env, env.CALENDAR_WRITE, dayStart(addDays(today, -365)), dayStart(addDays(today, 63))).catch(() => null);
  if (!events) return;
  for (const e of events) {
    const id = e.extendedProperties?.private?.session;
    if (!id || e.status === 'cancelled') continue;
    const s = await getSession(env, id).catch(() => null);
    if (!s || s.payment_status !== 'paid') continue;
    const m = s.metadata || {};
    let c = {};
    try {
      c = JSON.parse(m.customer || '{}');
    } catch {}
    const items = (() => {
      try {
        return JSON.parse(m.config || '{}');
      } catch {
        return {};
      }
    })();
    const q = withDiscount(quote(items), Number(m.discount) || 0);
    if (q.error) continue;
    await db(env, 'booking/add', { now: (s.created || 0) * 1000 || now, session: id, event: e.id, date: m.date, time: m.time, minutes: q.minutes, items: q.items.map((i) => ({ label: i.label, detail: i.detail, price: i.price })), total: q.total, discount: q.discount || 0, code: m.code || '', codeKind: m.code ? m.codeKind || 'parrainage' : '', mode: m.mode, paid: (s.amount_total || 0) / 100, customer: c, live: s.livemode !== false, created: (s.created || 0) * 1000 || now });
  }
  await db(env, 'setting/set', { key: 'backfilled', value: now });
}

const itemsOf = (b) => {
  try {
    return JSON.parse(b.items || '[]');
  } catch {
    return [];
  }
};
const what = (x) => `${x.b ? itemsOf(x.b).map((i) => i.label).join(' + ') : (x.event.summary || '').replace(/^RDV\s+/, '').replace(/\s+—\s+[^—]+$/, '')}${x.part ? ` · ${x.part}` : ''}`;

function apptRow(x, { withDate = true } = {}) {
  const b = x.b;
  // (on a phone: the car and the services under the name, the services column hidden)
  const who = b ? `<a href="${bookingHref(b.session)}">${esc(name(b))}</a>${b.member ? ` ${PREMIUM_TAG}` : ''}<small class="only-s">${esc([b.vehicle, what(x)].filter(Boolean).join(' · '))}</small>${b.phone ? `<small><a href="tel:${esc(tel(b.phone))}">${esc(b.phone)}</a></small>` : ''}` : `${esc((x.event.summary || '').split(' — ').pop())}${x.part ? `<small class="only-s">${esc(x.part)}</small>` : ''}`;
  const money = b ? `${eur(b.total)}<small>payé ${eur(b.paid)}${b.total - b.paid > 0 ? ` · reste ${eur(b.total - b.paid)}` : ''}</small>` : '<span class="dim">voir l’agenda</span>';
  const day = `<b>${esc(dayLabel(x.at.date))}</b><small>${esc(hour(x.at.time))} – ${esc(hour(x.end.time))}</small>`;
  return `<tr>${withDate ? `<td>${b ? `<a href="${bookingHref(b.session)}">${day}</a>` : day}</td>` : ''}<td>${who}</td><td class="hide-s">${esc(what(x))}${b?.code ? `<small>code <span class="code">${esc(b.code)}</span> −${eur(b.discount)}</small>` : ''}</td><td class="n">${money}</td></tr>`;
}

// ---------------------------------------------------------------- the agenda (Google Calendar of SOLAR CAR 37)
/**
 * Every event of the workshop's calendar between two days (Paris), the online bookings joined:
 * { start, end, date, time, endTime, allDay, title, who, hold, online, b }, in time order; null
 * when the calendar cannot be read.
 */
async function agenda(env, from, to) {
  const [events, list] = await Promise.all([calEvents(env, dayStart(from), dayStart(addDays(to, 1))).catch(() => null), db(env, 'bookings/list', { from: addDays(from, -62), to: addDays(to, 62), limit: 500 })]);
  if (!events) return null;
  const listed = list.bookings;
  const known = Object.fromEntries(listed.map((b) => [b.session, b]));
  const byEvent = Object.fromEntries(listed.filter((b) => b.event).map((b) => [b.event, b]));
  return events
    .filter((e) => e.status !== 'cancelled' && (e.start?.dateTime || e.start?.date))
    .map((e) => {
      const p = e.extendedProperties?.private || {};
      const allDay = !e.start.dateTime;
      const start = allDay ? dayStart(e.start.date) : Date.parse(e.start.dateTime);
      const end = allDay ? dayStart(e.end?.date || addDays(e.start.date, 1)) : Date.parse(e.end?.dateTime || e.start.dateTime);
      // (a block after the first one: its appointment; held while its first one is held)
      const b = p.session ? known[p.session] || null : p.suiteOf ? byEvent[p.suiteOf] || null : null;
      const hold = p.solarcarHold === '1' || p.suiteHold === '1';
      const online = p.solarcarHold === '0';
      // « RDV Vitres teintées 3/4 arrière — Léa Petit », « ⏳ Paiement en cours — … — Léa Petit »
      const parts = String(e.summary || 'Occupé')
        .replace(/^⚠ À vérifier — /, '')
        .replace(/^⏳\s*Paiement en cours\s*—\s*/, '')
        .replace(/^RDV\s+/, '')
        .split(' — ');
      const named = (online || hold || b) && parts.length > 1 ? parts.pop() : '';
      const who = b ? name(b) : named;
      const at = paris(start);
      // a car dropped off: shown, never an appointment (worker.js, DROP_OFF)
      const depot = DROP_OFF.test(e.summary || '');
      return { start, end, date: at.date, time: at.time, endTime: paris(end).time, allDay, title: parts.join(' — ').replace(/ \(suite \d+\/\d+\)$/, ''), who, hold, online, depot, b, id: p.suiteOf || e.id, suiteOf: p.suiteOf || '' };
    })
    // a job of several days (« 3 jours »): one entry on each working day it covers, « jour 2/3 »
    .flatMap((x) => {
      const parts = x.allDay ? [[x.start, x.end]] : spread(x.start, x.end);
      return parts.length > 1 ? parts.map(([s, e], k) => ({ ...x, start: s, end: e, date: paris(s).date, time: paris(s).time, endTime: paris(e).time, part: `jour ${k + 1}/${parts.length}`, title: `${x.title} (jour ${k + 1}/${parts.length})` })) : [x];
    })
    .filter((y) => y.date >= from && y.date <= to)
    .reduce(byDay((x) => x.b?.session || x.suiteOf || x.id, (x) => x.date, (y, x) => {
      if (x.end > y.end) {
        y.end = x.end;
        y.endTime = x.endTime;
      }
    }), [])
    .map(dayParts((x) => x.b?.session || x.suiteOf || x.id, (x) => x.date));
}

// ---------------------------------------------------------------- Accueil
const FEED = {
  demande: ['inbox', (e) => `Nouvelle demande · n°${e.request}`, (e) => [name(e), e.text].filter(Boolean).join(' — ')],
  in: ['chat', (e) => `${e.first || 'Le client'} a écrit · n°${e.request}`, (e) => e.text],
  out: ['send', (e) => `Vous avez répondu à ${e.first || 'un client'}`, (e) => e.text],
  note: ['bolt', (e) => `Devis n°${e.request} · ${name(e)}`, (e) => e.text],
  rdv: ['card', (e) => `RDV réservé et payé · ${name(e)}`, (e) => {
    const items = (() => {
      try {
        return JSON.parse(e.text || '[]').map((i) => i.label).join(' + ');
      } catch {
        return '';
      }
    })();
    const [date, time] = String(e.vehicle || '').split(' ');
    return [items, /^\d{4}-\d{2}-\d{2}$/.test(date) ? `le ${dayLabel(date, { weekday: 'short', day: 'numeric', month: 'short' })} à ${hour(time)}` : ''].filter(Boolean).join(' · ');
  }],
};

async function home(env, url, now) {
  const today = paris(now).date;
  const from = `${today.slice(0, 8)}01`;
  const [sum, events, band, visits, list, act, gifts, rv, camp, planned, vir, soc, last] = await Promise.all([
    db(env, 'summary', { from, to: today, now }),
    agenda(env, today, addDays(today, 6)),
    db(env, 'banner/get'),
    env.STATS
      ? report(env, { site: 'site', from, to: today, pfrom: from, pto: today })
          .then((r) => totalsOf(r.totals))
          .catch(() => null)
      : null,
    db(env, 'quotes/list', { now }),
    db(env, 'activity', { limit: 9, now }),
    db(env, 'members/pending').catch(() => ({ n: 0 })),
    db(env, 'followups/due', { upto: addDays(today, -7), from: addDays(today, -30) }).catch(() => ({ due: [] })),
    db(env, 'campaigns/summary', { now }).catch(() => ({ campaign: null })),
    db(env, 'mails/planned').catch(() => ({ asks: [], links: [], gifts: [] })),
    db(env, 'transfers/pending').catch(() => ({ transfers: [] })),
    // « Ma société »: the dials, and what is due soon
    db(env, 'gestion/overview', { now }).catch((err) => (console.error('[gestion] accueil', err.message), null)),
    // a promotion ending today: its e-mails to approve
    db(env, 'lastday/count', { now }).catch((err) => (console.error('[dernier jour] accueil', err.message), null)),
  ]);
  const reviews = rv?.due || [];
  const transfers = (vir?.transfers || []).filter((x) => x.transfer.kind !== 'cheque');
  const lateTransfers = transfers.filter((x) => x.transfer.until <= now).length;
  // (the cheques awaited, 17 December 2026: « en retard » once their day is passed)
  const cheques = (vir?.transfers || []).filter((x) => x.transfer.kind === 'cheque');
  const lateCheques = cheques.filter((x) => x.transfer.until <= now).length;
  const month = new Intl.DateTimeFormat('fr-FR', { month: 'long', timeZone: 'UTC' }).format(new Date(`${from}T12:00:00Z`));
  const qf = sum.quotes;
  const remind = list.quotes.filter((q) => q.remind);
  const dl = list.delays || { remind: 7, close: 14 };
  const timed = (events || []).filter((x) => !x.allDay && !x.hold && !x.depot);
  const todayN = timed.filter((x) => x.date === today).length;

  // the greeting, and what waits, in a few words
  const pills = [
    last?.n && ['#ff7a5c', `Dernier jour ${last.off} : ${last.n} e-mail${last.n > 1 ? 's' : ''} à valider`, '/atelier/dernier-jour'],
    qf.open && ['var(--blue)', `${qf.open} devis à répondre`, '/atelier/devis?statut=nouveau'],
    qf.reply && ['var(--violet)', `${qf.reply} réponse${qf.reply > 1 ? 's' : ''} reçue${qf.reply > 1 ? 's' : ''}`, '/atelier/devis?statut=reponse'],
    remind.length && ['var(--amber)', `${remind.length} à relancer`, '/atelier/devis?statut=relancer'],
    // (one only: straight to it — opened, it leaves the pill)
    list.vus && ['#f472b6', `${list.vus} devis vu${list.vus > 1 ? 's' : ''} sans réponse`, list.vus === 1 && list.quotes.find((q) => q.vu) ? `/atelier/devis/${list.quotes.find((q) => q.vu).id}` : '/atelier/devis?statut=vus'],
    todayN && ['var(--ok)', `${todayN} RDV aujourd’hui`, '/atelier/ecran'],
    gifts.n && ['#e9cd82', `${gifts.n} cadeau${gifts.n > 1 ? 'x' : ''} Premium à remettre`, '/atelier/premium#a-remettre'],
    reviews.length && ['#f5b301', `${reviews.length} suivi${reviews.length > 1 ? 's' : ''} J+7 à envoyer`, '/atelier/suivi'],
    transfers.length && [lateTransfers ? 'var(--amber)' : '#60a5fa', `${transfers.length} virement${transfers.length > 1 ? 's' : ''} attendu${transfers.length > 1 ? 's' : ''}${lateTransfers ? ` (${lateTransfers} en retard)` : ''}`, '/atelier#virements'],
    cheques.length && [lateCheques ? 'var(--amber)' : '#60a5fa', `${cheques.length} chèque${cheques.length > 1 ? 's' : ''} attendu${cheques.length > 1 ? 's' : ''}${lateCheques ? ` (${lateCheques} en retard)` : ''}`, '/atelier#cheques'],
    // « Ma société »: the deadlines of the week (the URSSAF's fifteen days before), the stock run low
    ...(soc?.deadlines || []).filter((x) => (x.days >= -30 || ['du', 'mens'].includes(x.kind)) && x.days <= ({ urssaf: 15, prelevement: 3, du: 30 }[x.kind] || 7) && x.kind !== 'gestion').slice(0, 2).map((x) => x.kind === 'delai' ? ['var(--amber)', 'URSSAF : délai demandé, réponse à noter', x.href] : [x.days <= 3 ? 'var(--err)' : 'var(--amber)', `${x.title}${x.days < 0 ? ' (date passée)' : x.days === 0 ? ' aujourd’hui' : x.days === 1 ? ' demain' : ` (${x.days} jours)`}`, { urssaf: '/atelier/urssaf', prelevement: '/atelier/previsionnel', du: x.href, mens: x.href }[x.kind] || '/atelier/echeances']),
    soc?.stockLow?.length && ['var(--amber)', soc.stockLow.length === 1 ? `Stock bas : ${soc.stockLow[0].name}` : `${soc.stockLow.length} produits à commander`, '/atelier/stock'],
    // the campaign going on: the day's batch to approve, else where it stands
    camp?.campaign && (camp.toApprove ? ['#e9cd82', `${camp.toApprove} e-mail${camp.toApprove > 1 ? 's' : ''} de campagne à valider`, `/atelier/campagnes/${camp.campaign.id}#lot`] : ['var(--ok)', `${camp.campaign.name} : ${camp.counts.envoye}/${camp.counts.total} envoyés${camp.clicked ? ` · ${camp.clicked} clic${camp.clicked > 1 ? 's' : ''}` : ''}`, `/atelier/campagnes/${camp.campaign.id}#qui`]),
  ].filter(Boolean);
  const hello = `<div class="hello"><h1>Bonjour <em>${esc((B.owner || '').split(' ')[0] || '')}</em></h1>
<p class="hello__date">${esc(cap(dayLabel(today, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })))} · ${sum.totalClients} client${sum.totalClients > 1 ? 's' : ''} dans le fichier</p>
<p class="hello__sum">${pills.length ? pills.map(([c, t, href]) => `<a class="pill" href="${href}" style="--c:${c}"><i></i><span>${esc(t)}</span></a>`).join('') : '<span class="pill pill--calm"><i></i>Tout est à jour</span>'}</p></div>`;

  // the appointment of the moment, else the next one
  const cur = nowOf(timed.filter((x) => x.date === today), now, (x) => x.start, (x) => x.end);
  const next = timed.find((x) => x.start > now);
  const what = (x) => `${esc(x.title)}${x.who ? `<small>${x.b ? `<a href="${bookingHref(x.b.session)}">${esc(x.who)}</a>` : esc(x.who)}${x.b?.vehicle ? ` · ${esc(x.b.vehicle)}` : ''}</small>` : ''}`;
  const nowCard = cur
    ? `<section class="card now"><span class="now__k"><i></i>En ce moment</span><p class="now__t">${what(cur)}</p><div><div class="now__when"><span>${esc(hour(cur.time))} – ${esc(hour(cur.endTime))}</span>${now >= cur.end ? `<span class="scr__over">prévu jusqu’à ${esc(hour(cur.endTime))} · toujours en cours</span>` : `<span>fin <time data-until="${cur.end}">${esc(hour(cur.endTime))}</time></span>`}</div>${now >= cur.end ? '<div class="bar is-over" style="margin-top:10px"><i style="width:100%"></i></div>' : `<div class="bar" style="margin-top:10px"><i data-span="${cur.start}-${cur.end}" style="width:${Math.round(((now - cur.start) / (cur.end - cur.start)) * 100)}%"></i></div>`}${cur.b && cur.b.total - cur.b.paid > 0 ? `<p class="dim" style="margin:10px 0 0">Reste à encaisser : <b style="color:var(--gold-2)">${eur(cur.b.total - cur.b.paid)}</b></p>` : ''}${cur.b ? `<div class="now__act">${stageForm(cur.b, '/atelier')}${cur.b.total - cur.b.paid > 0 ? quickPay(cur.b, Math.round((cur.b.total - cur.b.paid) * 100) / 100, '/atelier') : ''}</div>` : ''}</div></section>`
    : next
      ? `<section class="card now"><span class="now__k"><i></i>Prochain rendez-vous</span><p class="now__t">${what(next)}</p><div class="now__when"><span>${esc(dayLabel(next.date, { weekday: 'long', day: 'numeric', month: 'long' }))} · ${esc(hour(next.time))}</span><b data-until="${next.start}">${esc(next.date === today ? 'aujourd’hui' : 'bientôt')}</b></div><a class="btn ghost small now__day" href="/atelier/ecran?date=${esc(next.date)}">${ico('sun')} Voir la journée</a></section>`
      : `<section class="card now"><span class="now__k"><i></i>Agenda</span><p class="now__t">${events === null ? 'Agenda indisponible pour le moment.' : 'Aucun rendez-vous dans les 7 prochains jours.'}<small>Les RDV de l’agenda SOLAR CAR 37 s’affichent ici.</small></p><a class="btn ghost small" href="/atelier/rdv" style="align-self:flex-start">${ico('cal')} Rendez-vous</a></section>`;

  // the quotes, step by step
  const st = (cls, icon, label, n, href, small, hot) => `<a class="st st--${cls}${hot && n ? ' st--hot' : ''}" href="${href}"><span class="st__k">${ico(icon)}${esc(label)}</span><b data-n="${n}">${n}</b><small>${small}</small></a>`;
  const pipe = `<div class="pipe">${[
    st('new', 'inbox', 'À répondre', qf.open, '/atelier/devis?statut=nouveau', 'nouvelles demandes', true),
    st('reply', 'chat', 'Réponse reçue', qf.reply, '/atelier/devis?statut=reponse', 'le client a écrit', true),
    st('sent', 'send', 'En attente', qf.sent + (qf.link || 0), qf.link && !qf.sent ? '/atelier/devis?statut=lien' : '/atelier/devis?statut=envoye', qf.link ? `dont ${qf.link} lien${qf.link > 1 ? 's' : ''} de paiement` : 'devis envoyés, au client de jouer', false),
    st('remind', 'clock', 'À relancer', remind.length, '/atelier/devis?statut=relancer', dl.remind ? `sans nouvelles depuis ${dl.remind} jours` : 'relance désactivée', true),
    st('j7', 'star', 'Suivi J+7', reviews.length, '/atelier/suivi', `RDV honorés : nouvelles, bon d’achat ${R.referral.amount} €, avis`, true),
    st('won', 'check', 'Validés', qf.won.n, '/atelier/devis?statut=valide', `en ${esc(month)}${qf.won.amount ? ` · ${eur(qf.won.amount)}` : ''}`, false),
  ].join('')}</div>`;

  // what to do now: the client wrote, new requests, then the reminders
  const rank = (q) => (q.status === 'reponse' || q.unread ? 0 : q.status === 'nouveau' ? 1 : 2);
  const todo = list.quotes.filter((q) => q.unread || q.status === 'nouveau' || q.status === 'reponse' || q.remind).sort((a, b) => rank(a) - rank(b) || Math.max(b.at, b.last_at || 0) - Math.max(a.at, a.last_at || 0));
  const todoHtml = `<section class="card"><h2>${ico('bolt')} À traiter <a class="right" href="/atelier/devis">Tous les devis</a></h2>${
    todo.length
      ? `<ul class="todo">${todo
          .slice(0, 7)
          .map(
            (q) => `<li><a href="/atelier/devis/${q.id}"><span class="avatar avatar--s" aria-hidden="true">${esc(initials(q))}</span><span><b>${q.unread ? '<span class="dot"></span>' : ''}${esc(name(q))} <span class="dim">n°${q.id}</span></b><span class="dim">${esc(q.last_text && q.last_dir === 'in' && q.status !== 'nouveau' ? `« ${snippet(q.last_text, 90)} »` : [q.vehicle, q.services].filter(Boolean).join(' · ') || 'Demande de devis')}</span></span><span class="todo__side">${q.remind ? remindTag : statusTag(q.status)}${agoHtml(Math.max(q.at, q.last_at || 0), now)}</span></a></li>`
          )
          .join('')}</ul>${todo.length > 7 ? `<p class="dim" style="margin:12px 0 0">Et ${todo.length - 7} autre${todo.length - 7 > 1 ? 's' : ''} dans les devis.</p>` : ''}`
      : `<p class="empty">Rien à traiter. Les nouvelles demandes et les réponses des clients arriveront ici d’elles-mêmes.</p>`
  }</section>`;

  // what just happened
  const feed = act.events
    .map((e) => {
      const kind = e.kind === 'note' && /accept|réservé et payé/i.test(e.text || '') ? 'won' : e.kind;
      const [icon, title, text] = FEED[e.kind] || FEED.note;
      const href = e.request ? `/atelier/devis/${e.request}` : e.client ? `/atelier/clients/${e.client}` : '/atelier/rdv';
      return `<li class="feed--${kind}"><span class="feed__i">${ico(kind === 'won' ? 'check' : icon)}</span><a href="${href}"><b>${esc(title(e))}</b> · ${agoHtml(e.at, now)}<p>${esc(snippet(text(e), 120))}</p></a></li>`;
    })
    .join('');
  const feedHtml = `<section class="card"><h2>${ico('bolt')} En direct <span class="live" data-live-label style="margin-left:auto"><i></i><span>En direct</span></span></h2>${feed ? `<ul class="feed">${feed}</ul>` : '<p class="empty">Les demandes, les messages et les paiements s’afficheront ici au fil de l’eau.</p>'}</section>`;


  // the next seven days
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i))
    .map((date) => {
      const evs = (events || []).filter((x) => x.date === date || (x.allDay && x.start <= dayStart(date) && x.end > dayStart(date)));
      const wd = new Date(`${date}T12:00:00Z`).getUTCDay();
      const off = !R.days.includes(wd) && !evs.length;
      return `<div class="day${date === today ? ' day--today' : ''}${off ? ' day--off' : ''}"><span class="day__h">${esc(dayLabel(date, { weekday: 'short' }).replace('.', ''))} <b>${Number(date.slice(8))}</b></span>${
        evs.length
          ? evs
              .map(
                (x) => `<${x.b ? `a href="/atelier/clients/${x.b.client_id}"` : 'span'} class="ev${x.hold ? ' ev--hold' : x.depot ? ' ev--depot' : x.online ? ' ev--online' : ''}"><b>${x.allDay ? 'Journée' : `${esc(hour(x.time))}${x.hold ? ' · paiement en cours' : x.depot ? ' · dépôt' : ''}`}</b><span>${esc(x.who || x.title)}</span>${x.who ? `<span class="dim">${esc(x.title)}</span>` : ''}</${x.b ? 'a' : 'span'}>`
              )
              .join('')
          : `<span class="day__none">${off ? 'fermé' : 'libre'}</span>`
      }</div>`;
    })
    .join('');
  const weekHtml = `<section class="card"><h2>${ico('cal')} Les 7 prochains jours <a class="right" href="/atelier/rdv">Rendez-vous</a></h2>${events === null ? '<p class="empty">Agenda indisponible pour le moment.</p>' : `<div class="week">${week}</div>`}</section>`;

  // the month in figures
  const fig = (n, label, eurs) => `<div class="fig"><b data-n="${n}"${eurs ? ' data-eur' : ''}>${esc(eurs ? eur(n) : n)}</b><span>${esc(label)}</span></div>`;
  const monthHtml = `<h3>${esc(cap(month))} en chiffres</h3><div class="month">${[
    fig(sum.bookings.n, 'RDV réservés en ligne'),
    fig(sum.requests, 'demandes de devis'),
    fig(sum.clients, 'nouveaux clients'),
    ...(visits ? [fig(visits.visits, 'visites du site')] : []),
  ].join('')}</div>`;

  // the month's money: booked, paid, left, the average, the quotes won; the goal as a gauge
  const [ms, socialCard] = await Promise.all([db(env, 'month/summary', { month: today.slice(0, 7) }), socialToday(env, now, todayN).catch(() => '')]);
  const pct = ms.goal ? Math.min(100, Math.round((ms.ca / ms.goal) * 100)) : 0;
  const moneyCard = `<section class="card ca cockpit"><div class="ca__head"><h2>${ico('gauge')} Chiffre de ${esc(month)}</h2><div class="btns" style="margin:0"><a class="btn small" href="/atelier/briefing">${ico('sun')} Briefing</a><a class="btn ghost small" href="/atelier/gestion">${ico('chart')} Ma société</a></div></div>
${soc?.month ? GESTION.cockpit(soc, ms, month) : ''}<div class="ca__big${soc?.month ? ' ca__big--s' : ''}"><b${soc?.month ? '' : ` data-n="${ms.ca}" data-eur`}>${eur(ms.ca)}</b><span>de prestations sur ${ms.n === 1 ? 'le rendez-vous' : `les ${ms.n} rendez-vous`} de ${esc(month)}${ms.cancelled ? ` (${ms.cancelled} annulé${ms.cancelled > 1 ? 's' : ''} non compté${ms.cancelled > 1 ? 's' : ''})` : ''}</span></div>
${ms.goal ? `<div class="goal"><div class="goal__bar"><i style="width:${pct}%"></i></div><span>${pct} % de l’objectif de ${eur(ms.goal)}</span></div>` : ''}
<div class="kpis">${[
    ['Déjà réglé', eur(ms.paid), `sur les RDV de ${month}`],
    ['Reste à encaisser', eur(ms.left), 'à régler à l’atelier'],
    ['Panier moyen', eur(ms.basket), 'par rendez-vous'],
    ['Devis validés', `${ms.won} sur ${ms.asked}`, `demandes reçues en ${month}`],
  ]
    .map(([k, v, hint]) => `<div><small>${esc(k)}</small><b>${esc(v)}</b><small class="kpi__hint">${esc(hint)}</small></div>`)
    .join('')}</div>
${ms.sources?.length ? `<p class="ca__src"><span>D’où viennent les RDV</span>${ms.sources.map((x) => `<i>${esc(CANAL_NAMES[x.canal] || 'Autre')} <b>${x.n}</b></i>`).join('')}</p>` : ''}
<details class="goalset"><summary>${ms.goal ? 'Changer l’objectif du mois' : 'Fixer un objectif mensuel'}</summary><form method="post" action="/atelier/objectif" class="remise remise--btn"><input name="objectif" inputmode="numeric" value="${ms.goal || ''}" placeholder="ex. 8000" aria-label="Objectif du mois en euros"><button class="small">Enregistrer</button></form></details></section>`;
  const b = band.banner;
  const bandNow = !b ? 'Aucun bandeau prévu.' : now < b.starts ? `Prochain bandeau : du ${dateOf(b.starts)} au ${dateOf(b.expires)}.` : `Affiché jusqu’au ${dateOf(b.expires)}.`;
  const body = `<div class="hero">${hello}${nowCard}</div>
${moneyCard}
${socialCard}
${pipe}
${transfersCard(transfers, now)}
${chequesCard(cheques, now)}
${plannedMails(planned, camp, now)}
<div class="two">${todoHtml}${feedHtml}</div>
${weekHtml}
${monthHtml}
<div class="grid"><section class="card"><h2>${ico('tag')} Bandeau du site</h2>${b ? `<div class="band"><span class="theme theme--${esc(b.theme)}">${esc(THEMES[b.theme] || '')}</span> <b>${esc(b.title)}</b><br>${esc(b.text)}</div>` : ''}<p class="dim">${esc(bandNow)}${sum.promoUses.length ? ` Ce mois-ci : ${sum.promoUses.map((p) => `${esc(p.code)} utilisé ${p.n} fois`).join(', ')}.` : ''}</p><a class="btn ghost small" href="/atelier/codes">Bandeaux et codes</a></section>
<section class="card"><h2>${ico('grid')} Raccourcis</h2><div class="btns"><a class="btn small" href="/atelier/clients/nouveau">${ico('plus')} Ajouter un client</a><a class="btn ghost small" href="/atelier/codes#parrainage">Code de parrainage</a><a class="btn ghost small" href="/atelier/clients.csv">Exporter les clients</a><a class="btn ghost small" href="/atelier/stats">Statistiques</a><a class="btn ghost small" href="/atelier/plus#notifications">${ico('bell')} Notifications</a></div></section></div>`;
  return page('Accueil', '/atelier', body, url, { refresh: true, now });
}

/** « Virements attendus » on the home page (14 December 2026): the deposits asked by bank transfer,
 *  not yet noted as received, the soonest due first; each opens its appointment */
function transfersCard(list, now) {
  if (!list.length) return '';
  const row = (x) => {
    const t = x.transfer;
    const late = t.until <= now;
    const who = [x.first, x.last].filter(Boolean).join(' ') || x.email || 'Client';
    return `<li><a href="${bookingHref(x.session)}#virement"><span class="avatar avatar--s" aria-hidden="true">${esc(initials(x))}</span><span><b>${esc(who)} · ${eur(t.amount)}</b><span class="dim">RDV ${esc(dayLabel(x.date, { weekday: 'short', day: 'numeric', month: 'short' }))} à ${esc(hour(x.time))} · réf. ${esc(t.ref)}</span></span><span class="todo__side">${late ? '<span class="tag tag--warn">en retard</span>' : `<span class="dim">avant le ${esc(dayLabel(paris(t.until).date, { day: 'numeric', month: 'short' }))}</span>`}</span></a></li>`;
  };
  return `<section class="card" id="virements"><h2>${ico('clock')} Virements attendus</h2><p class="dim" style="margin:-6px 0 10px">Dès qu’un virement arrive sur le compte, ouvrez le RDV et touchez « Virement reçu » : il passe confirmé et le client est prévenu.</p><ul class="todo">${list.map(row).join('')}</ul></section>`;
}
/** « Chèques attendus » on the home page (17 December 2026): the deposits asked by cheque, the
 *  soonest due first; past their day, the day they cancel themselves */
function chequesCard(list, now) {
  if (!list.length) return '';
  const row = (x) => {
    const t = x.transfer;
    const late = t.until <= now;
    const who = [x.first, x.last].filter(Boolean).join(' ') || x.email || 'Client';
    return `<li><a href="${bookingHref(x.session)}#cheque"><span class="avatar avatar--s" aria-hidden="true">${esc(initials(x))}</span><span><b>${esc(who)} · ${eur(t.amount)}</b><span class="dim">RDV ${esc(dayLabel(x.date, { weekday: 'short', day: 'numeric', month: 'short' }))} à ${esc(hour(x.time))} · réf. ${esc(t.ref)}</span></span><span class="todo__side">${late ? `<span class="tag tag--warn">annulé tout seul le ${esc(dayLabel(paris(t.cancelAt).date, { day: 'numeric', month: 'short' }))}</span>` : `<span class="dim">avant le ${esc(dayLabel(paris(t.until).date, { day: 'numeric', month: 'short' }))}</span>`}</span></a></li>`;
  };
  return `<section class="card" id="cheques"><h2>${ico('clock')} Chèques attendus</h2><p class="dim" style="margin:-6px 0 10px">Dès qu’un chèque arrive, ouvrez le RDV et touchez « Chèque reçu » : il passe confirmé et le client est prévenu. Pas reçu à temps : le RDV s’annule tout seul le lendemain du délai (le client est prévenu).</p><ul class="todo">${list.map(row).join('')}</ul></section>`;
}

/**
 * « E-mails programmés » on the home page (1 December 2026): what will leave by itself, the soonest
 * first — a deposit asked at a time chosen, a deposit link on its day, a gift card sent to its
 * recipient, and the campaign's e-mails approved for today — each opening its page
 */
function plannedMails(p, camp, now) {
  const today = paris(now).date;
  const when = (ms) => {
    const t = paris(ms);
    const day = t.date === today ? 'aujourd’hui' : t.date === addDays(today, 1) ? 'demain' : dayLabel(t.date, { weekday: 'short', day: 'numeric', month: 'short' });
    return `${day} · ${hour(t.time)}`;
  };
  const rdv = (x) => (x.date ? `RDV ${x.date === today ? 'aujourd’hui' : `du ${dayLabel(x.date, { day: 'numeric', month: 'short' })}`}${x.time ? ` à ${hour(x.time)}` : ''}` : '');
  const rows = [
    ...(p?.asks || []).map((x) => ({ at: x.send_at, href: bookingHref(x.session), what: x.kind === 'acompte' ? 'Demande d’acompte' : 'E-mail', who: name(x), more: rdv(x) })),
    ...(p?.links || []).map((x) => ({ at: zonedToUtc(x.send_on, '08:00', 'Europe/Paris'), href: `/atelier/rdv/lien/${x.id}`, what: `Lien d’acompte (${eur(x.due)})`, who: name(x), more: rdv(x) })),
    ...(p?.gifts || []).map((x) => ({ at: zonedToUtc(x.send_on || today, x.send_time || G.sendTime, 'Europe/Paris'), href: '/atelier/premium#cadeaux', what: `Carte cadeau ${eur(x.amount)}`, who: x.to_name ? `pour ${x.to_name}` : '', more: x.code })),
  ].sort((a, b) => a.at - b.at);
  const c = camp?.campaign;
  const campRow =
    c && camp.approved
      ? `<li><a href="/atelier/campagnes/${c.id}#lot"><time>${c.status === 'pause' ? 'en pause' : `aujourd’hui · ${CR.from} h – ${CR.to} h`}</time><span><b>${esc(c.name)}</b> · ${camp.approved} e-mail${camp.approved > 1 ? 's' : ''} validé${camp.approved > 1 ? 's' : ''} ${c.status === 'pause' ? 'en attente de la reprise' : 'à envoyer, répartis au hasard'}</span><small>${camp.today ? `${camp.today} déjà parti${camp.today > 1 ? 's' : ''} aujourd’hui · ` : ''}Retirer quelqu’un : dans la campagne</small></a></li>`
      : '';
  if (!rows.length && !campRow) return '';
  const shown = rows.slice(0, 8);
  return `<section class="card" id="programmes"><h2>${ico('clock')} E-mails programmés <span class="dim" style="margin-left:auto;font-weight:400;font-size:13px">ils partent tout seuls</span></h2><ul class="prog">${campRow}${shown
    .map((x) => `<li><a href="${esc(x.href)}"><time>${esc(when(x.at))}</time><span><b>${esc(x.what)}</b>${x.who ? ` · ${esc(x.who)}` : ''}</span>${x.more ? `<small>${esc(x.more)}</small>` : ''}</a></li>`)
    .join('')}</ul>${rows.length > shown.length ? `<p class="dim" style="margin:10px 0 0">Et ${rows.length - shown.length} autre${rows.length - shown.length > 1 ? 's' : ''} plus tard.</p>` : ''}</section>`;
}

// ---------------------------------------------------------------- Plus (the other places, the settings)
/** « Sécurité »: the devices signed in (this one, the others: « Déconnecter »), the last sign-in
 *  attempts with where they came from, the wrong codes of the day */
const EVENT = { code: ['Code demandé', 'var(--blue)'], faux: ['Code faux', 'var(--amber)'], blocage: ['Connexion bloquée', 'var(--err)'], refus: ['Refusé', 'var(--dim)'], connexion: ['Connexion', 'var(--ok)'] };
async function securityPage(env, url, now, device) {
  const r = await db(env, 'device/list', { now });
  const dev = (d) => `<li class="secu__d"><div><b>${esc(d.label || 'Appareil')}</b>${d.id === device ? ' <span class="tag tag--ok">cet appareil</span>' : ''}<span class="dim">${esc(d.place || 'lieu inconnu')} · IP ${esc(d.ip || '?')}</span><span class="dim">Connecté le ${esc(whenLong(d.created))} · actif ${esc(when(d.last_seen, now))}</span></div>${d.id === device ? '' : `<form method="post" action="/atelier/securite"><input type="hidden" name="appareil" value="${esc(d.id)}"><button class="small ghost danger" data-confirm="Déconnecter cet appareil ?">Déconnecter</button></form>`}</li>`;
  const ev = (e) => `<li class="secu__e" style="--c:${EVENT[e.kind]?.[1] || 'var(--dim)'}"><i></i><div><b>${esc(EVENT[e.kind]?.[0] || e.kind)}</b> <span class="dim">${esc(whenLong(e.at))}</span><span class="dim">${esc([e.label, e.place, e.ip && `IP ${e.ip}`].filter(Boolean).join(' · '))}</span></div></li>`;
  const others = r.devices.filter((d) => d.id !== device).length;
  const body = `<h1>Sécu<em>rité</em></h1><p class="lead">Qui est connecté à l’espace atelier, et d’où. À chaque nouvel appareil, à chaque code faux, vous recevez une alerte (notification et e-mail).</p>
${r.fails ? `<p class="msg ${r.fails >= 10 ? 'msg--err' : 'msg--warn'}">${ico('bolt')} ${r.fails} code${r.fails > 1 ? 's' : ''} faux en 24 h${r.fails >= 10 ? ' : la connexion est bloquée jusqu’à demain (vos appareils connectés le restent).' : ' (blocage à 10).'}</p>` : ''}
<section class="card"><h2>${ico('user')} Appareils connectés <span class="dim">(${r.devices.length})</span></h2><ul class="secu">${r.devices.map(dev).join('') || '<li class="empty">Aucun.</li>'}</ul>${others ? `<form method="post" action="/atelier/securite" style="margin-top:12px"><input type="hidden" name="tous" value="1"><button class="small danger" data-confirm="Déconnecter tous les autres appareils ? Ils devront redemander un code.">Déconnecter tous les autres appareils</button></form>` : ''}<p class="hint" style="margin:10px 0 0">Le lieu et l’opérateur sont devinés à partir de l’adresse IP : approximatifs (un téléphone en 4G peut apparaître à Paris).</p></section>
<section class="card"><h2>${ico('clock')} Dernières tentatives</h2><ul class="secu">${r.events.map(ev).join('') || '<li class="empty">Rien pour le moment.</li>'}</ul></section>
<section class="card"><h2>${ico('check')} Les bons réflexes</h2><ul class="hint" style="margin:0;padding-left:18px;line-height:1.6"><li>Le code de connexion arrive sur ${esc((env.ATELIER_EMAILS || env.NOTIFY_TO || '').split(',')[0] || 'votre boîte')} : protégez cette boîte avec la validation en deux étapes (application ou clé, pas le SMS).</li><li>Un téléphone perdu : « Déconnecter » ici, tout de suite.</li><li>Un verrouillage (code, Face ID) sur chaque appareil connecté : une connexion dure 30 jours.</li></ul></section>`;
  return page('Sécurité', '/atelier/securite', body, url, { now });
}

/** « Connexions » (27 November 2026): the keys of Abby (the quotes and invoices) and of Claude (the
 *  messages of the quotes), pasted here and kept in the workshop's database, never shown again (only
 *  their end); each one tried at once: Abby says which company the key opens, its SIRET compared */
async function connexionsPage(env, url, now) {
  // (where each key comes from: the worker's own secrets, else the database; then both, tried)
  const [st, live, rib, ribPdf] = await Promise.all([keysState(env), withKeys(env), db(env, 'setting/get', { key: 'rib' }).then((x) => x.value), db(env, 'setting/get', { key: 'rib-pdf' }).then((x) => x.value)]);
  const [me, claude] = await Promise.all([live.ABBY_API_KEY ? abbyMe(live) : null, live.ANTHROPIC_API_KEY ? checkDraftKey(live) : null]);
  const ours = String(B.siret || '').replace(/\s/g, '');
  const where = (k) => (k ? `<p class="dim" style="margin:0 0 10px">Clé enregistrée ${k.from === 'cloudflare' ? 'dans Cloudflare' : 'ici'}, finissant par <b>…${esc(k.end)}</b>${k.at ? `, le ${esc(dateOf(k.at))}` : ''}.</p>` : '');
  const form = (name, label, placeholder, k) => `<form method="post" action="/atelier/connexions" class="keyform"><input type="hidden" name="service" value="${name}"><label for="k-${name}">${k ? 'Remplacer la clé' : label}</label><input id="k-${name}" name="cle" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" data-noemoji placeholder="${esc(placeholder)}" required><div class="btns"><button>${ico('check')} Enregistrer la clé</button></div></form>${k?.from === 'atelier' ? `<form method="post" action="/atelier/connexions" class="inline"><input type="hidden" name="service" value="${name}"><input type="hidden" name="retirer" value="1"><button class="ghost small" data-confirm="Retirer cette clé ?">Retirer la clé</button></form>` : ''}`;
  const EI = { ACTIVE: 'active', PENDING: 'en cours', SUSPENDED: 'suspendue', INACTIVE: 'inactive', ERROR: 'en erreur', REVOKED: 'révoquée', QUEUED: 'en file d’attente', PROCESSING: 'en cours', SUBMITTED: 'envoyée', FAILED: 'échouée', AWAITING_SIE: 'en attente de l’administration' };
  const abbyState = !me
    ? '<p class="msg">Pas encore de clé : dans Abby, Paramètres &gt; Intégrations &gt; créer une clé (formule Plus), puis collez-la ici.</p>'
    : !me.ok
      ? `<p class="msg msg--err" role="alert">${esc(me.error)}</p>`
      : `<p class="msg msg--ok" role="status">${ico('check')}Connecté à Abby : <b>${esc(me.company.name || 'nom commercial pas encore rempli dans Abby')}</b>${me.company.siret ? `, SIRET ${esc(me.company.siret.replace(/(\d{3})(\d{3})(\d{3})(\d{5})/, '$1 $2 $3 $4'))}` : ''}${me.user ? `, compte de ${esc(me.user)}` : ''}.</p>${me.company.siret && ours && me.company.siret !== ours ? `<p class="msg msg--err" role="alert">Ce SIRET n’est pas celui de l’atelier (${esc(B.siret)}, imprimé sur vos devis). Vérifiez-le dans Abby (Paramètres &gt; Entreprise) avant de facturer : une facture au mauvais SIRET est une facture fausse.</p>` : ''}${me.company.test ? '<p class="msg msg--warn">Le compte Abby est en mode test.</p>' : ''}<p class="dim" style="margin:0 0 10px">Facturation électronique : ${me.einvoicing.directory ? `annuaire ${esc(EI[me.einvoicing.directory] || me.einvoicing.directory)}` : me.einvoicing.registration ? `inscription ${esc(EI[me.einvoicing.registration] || me.einvoicing.registration)}` : 'pas encore inscrite (dans Abby : Choisir ma plateforme agréée)'}.${me.einvoicing.directory && me.einvoicing.directory !== 'ACTIVE' ? ' À terminer dans Abby (Choisir ma plateforme agréée : identité, activation) pour recevoir et émettre des factures électroniques.' : ''}</p>`;
  const claudeState = !claude
    ? '<p class="msg">Pas encore de clé : sur console.anthropic.com, API Keys &gt; Create Key (avec un peu de crédit), puis collez-la ici. Sans elle, le message des devis est écrit depuis les lignes.</p>'
    : claude.ok
      ? `<p class="msg msg--ok" role="status">${ico('check')}Clé valable : les messages des devis sont écrits pour chaque client.</p>`
      : `<p class="msg msg--err" role="alert">${esc(claude.error)}</p>`;
  const body = `<a class="crumb" href="/atelier/plus">${ico('back')} Plus d’outils</a><h1><em>Connexions</em></h1><p class="lead">Les clés des services de l’atelier. Collées ici, elles sont gardées dans la base de l’atelier et ne s’affichent plus jamais (seulement leurs 4 derniers caractères).</p>
<section class="card" id="abby"><h2>${ico('doc')} Abby · devis et factures</h2>${where(st.abby)}${abbyState}${me?.ok ? `<form method="post" action="/atelier/connexions/catalogue" style="margin:0 0 14px"><p class="dim" style="margin:0 0 8px">Catalogue Abby : les articles de vitres teintées et de pare-brise reçoivent la description de l’atelier (« Pose d’un film NANO Céramique… », partie avant, partie arrière).</p><button class="ghost small">${ico('bolt')} Mettre à jour les descriptions</button></form>` : ''}${st.abby?.from === 'cloudflare' ? '' : form('abby', 'Clé API Abby', 'Collez la clé créée dans Abby', st.abby)}</section>
${ribCard(rib, ribPdf)}
<section class="card" id="anthropic"><h2>${ico('chat')} Claude · messages des devis</h2>${where(st.anthropic)}${claudeState}${st.anthropic?.from === 'cloudflare' ? '' : form('anthropic', 'Clé API Claude (Anthropic)', 'sk-ant-…', st.anthropic)}</section>
<p class="hint">Une clé collée ici ne passe que par la connexion sécurisée de l’atelier. Ne l’envoyez jamais par e-mail ni par message.</p>`;
  return page('Connexions', '/atelier/connexions', body, url, { now });
}

/** an IBAN's check (ISO 13616: the 4 first characters moved to the end, letters as numbers, mod 97 = 1) */
export const ibanOk = (iban) => {
  const v = String(iban || '').replace(/\s+/g, '').toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(v)) return false;
  const digits = (v.slice(4) + v.slice(0, 4)).replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  let rest = 0;
  for (const d of digits) rest = (rest * 10 + Number(d)) % 97;
  return rest === 1;
};
/** « RIB pour les virements » (14 December 2026): the details sent to a client asked a deposit by
 *  bank transfer, and the RIB's PDF joined to that e-mail */
function ribCard(rib, pdf) {
  const v = rib || {};
  const now = rib?.iban
    ? `<p class="msg msg--ok" role="status">${ico('check')}RIB enregistré : <b>${esc(v.holder)}</b>, IBAN <b>${esc(ibanText(v.iban))}</b>${v.bic ? `, BIC ${esc(v.bic)}` : ''}${v.bank ? ` (${esc(v.bank)})` : ''}.</p>`
    : '<p class="msg">Pas encore de RIB : remplissez-le ici pour proposer l’acompte par virement dans Nouveau RDV.</p>';
  const pdfNow = pdf?.b64
    ? `<p class="dim" style="margin:0 0 10px">${ico('file')} PDF joint aux e-mails : <a href="/atelier/connexions/rib.pdf" target="_blank" rel="noopener">${esc(pdf.name || 'RIB.pdf')}</a> (${Math.max(1, Math.round((pdf.size || 0) / 1024))} Ko).</p>`
    : '<p class="dim" style="margin:0 0 10px">Pas de PDF : ajoutez celui de votre banque (téléchargé depuis votre espace bancaire), il part en pièce jointe.</p>';
  return `<section class="card" id="rib"><h2>${ico('euro')} RIB pour les virements</h2>${now}${pdfNow}
<form method="post" action="/atelier/connexions/rib" enctype="multipart/form-data" class="keyform">
<div class="row"><div><label for="rib-holder">Titulaire du compte</label><input id="rib-holder" name="titulaire" value="${esc(v.holder || B.legalName || B.name)}" required></div><div><label for="rib-bank">Banque</label><input id="rib-bank" name="banque" value="${esc(v.bank || '')}" placeholder="ex. Crédit Agricole"></div></div>
<div class="row"><div><label for="rib-iban">IBAN</label><input id="rib-iban" name="iban" value="${esc(v.iban ? ibanText(v.iban) : '')}" autocomplete="off" autocapitalize="characters" spellcheck="false" data-noemoji placeholder="FR76 …" required></div><div><label for="rib-bic">BIC</label><input id="rib-bic" name="bic" value="${esc(v.bic || '')}" autocomplete="off" autocapitalize="characters" spellcheck="false" data-noemoji placeholder="ex. AGRIFRPP847"></div></div>
<label for="rib-pdf">${pdf?.b64 ? 'Remplacer le PDF du RIB' : 'PDF du RIB'} (1 Mo au plus)</label><input id="rib-pdf" name="pdf" type="file" accept="application/pdf,.pdf">
<div class="btns"><button>${ico('check')} Enregistrer le RIB</button></div></form>
${pdf?.b64 ? `<form method="post" action="/atelier/connexions/rib" class="inline"><input type="hidden" name="retirer_pdf" value="1"><button class="ghost small" data-confirm="Retirer le PDF du RIB ? Les e-mails partiront sans pièce jointe RIB.">Retirer le PDF</button></form>` : ''}
<p class="hint">L’IBAN est vérifié (clé de contrôle) avant d’être enregistré. Il s’affiche dans l’e-mail du client avec la référence à indiquer sur le virement.</p></section>`;
}
async function ribPost(req, env, now) {
  const f = await req.formData();
  const g = (k) => String(f.get(k) ?? '').trim();
  const to = '/atelier/connexions#rib';
  if (f.get('retirer_pdf')) {
    await db(env, 'setting/set', { key: 'rib-pdf', value: null });
    return back(to, { ok: 'PDF du RIB retiré.' });
  }
  const iban = g('iban').replace(/\s+/g, '').toUpperCase();
  const bic = g('bic').replace(/\s+/g, '').toUpperCase();
  if (!g('titulaire')) return back(to, { err: 'Indiquez le titulaire du compte.' });
  if (!ibanOk(iban)) return back(to, { err: 'Cet IBAN n’est pas valable (sa clé de contrôle ne correspond pas) : vérifiez-le sur votre RIB.' });
  if (bic && !/^[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(bic)) return back(to, { err: 'Ce BIC n’est pas valable : 8 ou 11 caractères, ex. AGRIFRPP847.' });
  const file = f.get('pdf');
  let pdfSaved = false;
  if (file && typeof file === 'object' && file.size > 0) {
    if (file.size > 1024 * 1024) return back(to, { err: 'Le PDF fait plus de 1 Mo : prenez celui de votre espace bancaire (souvent moins de 100 Ko).' });
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (String.fromCharCode(...bytes.slice(0, 5)) !== '%PDF-') return back(to, { err: 'Ce fichier n’est pas un PDF.' });
    const name = String(file.name || 'RIB.pdf').replace(/[^\w.() -]/g, '_').slice(0, 80) || 'RIB.pdf';
    await db(env, 'setting/set', { key: 'rib-pdf', value: { name: /\.pdf$/i.test(name) ? name : `${name}.pdf`, b64: b64(bytes), size: file.size, at: now } });
    pdfSaved = true;
  }
  await db(env, 'setting/set', { key: 'rib', value: { holder: g('titulaire').slice(0, 120), iban, bic, bank: g('banque').slice(0, 80), at: now } });
  return back(to, { ok: `RIB enregistré${pdfSaved ? ' avec son PDF' : ''} : l’acompte par virement est prêt dans Nouveau RDV.` });
}

async function morePage(env, url, now) {
  const [{ delays: d }, keys, { subs }] = await Promise.all([db(env, 'quotes/delays', { now }), vapidKeys(env), db(env, 'push/list')]);
  const tile = (href, icon, title, text) => `<a class="tile" href="${href}">${ico(icon)}<span><b>${esc(title)}</b><span>${esc(text)}</span></span></a>`;
  const group = (title, tiles) => `<h2 class="tiles__h">${esc(title)}</h2><div class="tiles">${tiles.join('')}</div>`;
  const body = `<h1>Plus <em>d’outils</em></h1><p class="lead">Tous les espaces de l’atelier, rangés par thème.</p>
${group('Ma société', [
  tile('/atelier/gestion', 'gauge', 'Vue d’ensemble', 'Ce qu’il vous reste, objectif de l’année, rentabilité'),
  tile('/atelier/depenses', 'euro', 'Dépenses', 'Une ligne ou la photo du ticket, charges fixes'),
  tile('/atelier/previsionnel', 'target', 'Prévisionnel', 'L’année à venir, vos cotisations de chaque mois'),
  tile('/atelier/urssaf', 'shield', 'URSSAF et seuils', 'Montant à déclarer, à mettre de côté, TVA'),
  tile('/atelier/echeances', 'bell', 'Échéances', 'CFE, impôts, assurances : rappelées à temps'),
  tile('/atelier/stock', 'layers', 'Stock', 'Films et produits, alerte avant la panne'),
  tile('/atelier/relances', 'users', 'À recontacter', 'Les clients à qui un mot peut rapporter'),
  tile('/atelier/dernier-jour', 'clock', 'Dernier jour d’une remise', 'Un e-mail prêt par personne, validé un par un'),
  tile('/atelier/briefing', 'sun', 'Briefing du jour', 'La journée en cinq écrans, à lire ou à écouter'),
])}
${group('Clients et partenaires', [
  tile('/atelier/clients', 'users', 'Clients', 'Le fichier, les fiches, l’import et l’export'),
  tile('/atelier/appli', 'mobile', 'Appli clients', 'Qui a l’appli, bons de 10 €, QR code et affiche'),
  tile('/atelier/pros', 'briefcase', 'Pros', 'Partenaires, formules, crédit, nouveau pro'),
  tile('/atelier/recherche', 'search', 'Rechercher', 'Nom, plaque, téléphone, code'),
])}
${group('Argent', [
  tile('/atelier/factures', 'doc', 'Factures', 'Une facture sans RDV, rédigée ici, faite dans Abby'),
  tile('/atelier/recettes', 'euro', 'Livre des recettes', 'Chaque encaissement, export Excel, sauvegarde'),
  tile('/atelier/stripe', 'card', 'Paiements Stripe', 'Acomptes en ligne, virements vers votre banque'),
  tile('/atelier/codes', 'tag', 'Codes et promos', 'Bandeau du site, code promo, parrainage'),
  tile('/atelier/premium', 'gift', 'Cartes cadeaux et Premium', 'Vendre une carte, nouveau membre, écrire aux membres'),
])}
${group('Visibilité', [
  tile('/atelier/campagnes', 'mail', 'Campagnes e-mail', 'Une offre à tout le fichier client, carte cadeau à leur nom'),
  tile('/atelier/reseaux', 'video', 'Réseaux sociaux', 'Calendrier, idées et scripts, Metricool, Drive'),
  tile('/atelier/fiche', 'pin', 'Fiche Google', 'La photo de la semaine, publiée le mardi'),
  tile('/atelier/stats', 'chart', 'Statistiques', 'Visites, demandes, réservations'),
])}
${group('Outils', [
  tile('/atelier/agenda', 'cal', 'Agenda', 'La semaine et le mois en couleurs'),
  tile('/atelier/connexions', 'gear', 'Connexions', 'Abby (devis et factures), RIB des virements, Claude (messages des devis)'),
  tile('/atelier/securite', 'bolt', 'Sécurité', 'Appareils connectés, tentatives de connexion, alertes'),
  tile('/atelier/ecran', 'screen', 'Tableau de bord', 'La journée d’un coup d’œil, sur l’écran du bureau'),
  tile('/atelier/clients.csv', 'download', 'Exporter les clients', 'Un fichier pour Excel'),
  tile('/atelier/deconnexion', 'out', 'Se déconnecter', 'Sur cet appareil'),
])}
<section class="card" id="notifications" data-push="${esc(keys.publicKey)}"><h2>${ico('bell')} Notifications</h2>
<p class="dim" style="margin:-6px 0 14px">Nouvelle demande de devis, message d’un client, devis accepté, acompte payé : une notification sur ce téléphone ou cet ordinateur, même l’espace fermé.</p>
<p class="push__state" data-push-state>Pas encore activées sur cet appareil.</p>
<div class="btns"><button type="button" data-push-on>${ico('bell')} Activer sur cet appareil</button><button type="button" class="ghost" data-push-test hidden>Envoyer un essai</button><button type="button" class="ghost" data-push-off hidden>Désactiver ici</button></div>
<p class="hint"><b>iPhone</b> : ouvrez l’espace dans Safari, Partager → « Sur l’écran d’accueil », puis ouvrez-le depuis son icône et touchez « Activer » (iOS 16.4 ou plus récent). <b>Ordinateur</b> : touchez « Activer » et acceptez dans le navigateur.</p>
<p class="dim" style="margin:10px 0 0">${subs.length ? `${subs.length} appareil${subs.length > 1 ? 's' : ''} abonné${subs.length > 1 ? 's' : ''} : ${esc(subs.map((x) => x.label || 'appareil').join(', '))}.` : 'Aucun appareil abonné pour le moment.'}</p></section>
<section class="card" id="affichage"><h2>${ico('bolt')} Affichage sur cet appareil</h2>
<p class="dim" style="margin:-6px 0 14px">Les pages s’enchaînent sans se recharger, avec un mouvement en profondeur. En cas de souci sur cet appareil, coupez-le ici : les pages se chargent alors une à une, comme avant.</p>
<p class="push__state" data-navstate>Pages enchaînées et transitions 3D : activées.</p>
<div class="btns"><button type="button" class="ghost" data-navswitch>Désactiver sur cet appareil</button></div></section>
<form class="card" method="post" action="/atelier/reglages" id="reglages"><h2>${ico('gear')} Suivi des devis</h2>
<p class="dim" style="margin:-6px 0 16px">Comptés depuis votre dernier message, quand le client n’a pas répondu. Un devis passé en « Sans suite » revient tout seul en « Réponse reçue » si le client écrit.</p>
<div class="row"><div><label for="r-relance">« À relancer » après (jours)</label><input id="r-relance" name="relance" type="number" min="0" max="120" step="1" value="${d.remind}"></div><div><label for="r-close">« Sans suite » après (jours, 0 = jamais)</label><input id="r-close" name="sans_suite" type="number" min="0" max="120" step="1" value="${d.close}"></div></div>
<button>Enregistrer</button></form>`;
  return page('Plus', '/atelier/plus', body, url, { now });
}

// ---------------------------------------------------------------- one appointment: what it holds, what is left to pay, services added
const bookingHref = (session) => `/atelier/rdv/r/${encodeURIComponent(session)}`;

async function bookingPage(env, url, session, now) {
  const { booking: kept } = await db(env, 'booking/get', { session });
  if (!kept) return page('Rendez-vous', '/atelier/rdv', '<h1>Rendez-vous introuvable</h1><p><a href="/atelier/rdv">Retour aux rendez-vous</a></p>', url);
  if (kept.paper) return paperPage(url, kept, now);
  // (its invoice's draft deleted in Abby: « Préparer la facture » again)
  const b = await syncInvoice(env, kept).catch(() => kept);
  const items = itemsOf(b);
  const due = Math.max(0, Math.round((b.total - b.paid) * 100) / 100);
  const who = name(b);
  // (the quote brought up to date: made in Abby when it is connected — 12 December 2026)
  const abbyOn = !!(await withKeys(env).catch(() => env)).ABBY_API_KEY;
  // all that hangs on the appointment, read in one journey: a member (the badge, the level, the
  // gifts to hand over), the level this appointment will open (counted on its day: its gift to
  // have ready), a client sent by a partner (its code), the partners with credit to spend on this
  // one, the tools of the day (its photos)
  const [memR, comingR, sent, creditsR, tools, plans] = await Promise.all([
    db(env, 'member/of', { email: b.email, clientId: b.client_id, now }),
    b.member && !b.counted ? db(env, 'member/next-level', { session: b.session }) : null,
    b.code_kind === 'apport' ? db(env, 'pro/by-ref', { code: b.code, session: b.session }) : null,
    due > 0 ? db(env, 'pros/credits', { now }) : null,
    rdvTools(env, b, now),
    db(env, 'mail/plans', { session: b.session }).catch(() => ({})),
  ]);
  const mem = memR.member;
  const coming = comingR ? comingR.tier : null;
  const whoCo = b.company ? `${who} · ${b.company}` : who;
  const credits = creditsR ? creditsR.pros || [] : [];
  const when = `${cap(dayLabel(b.date, { weekday: 'long', day: 'numeric', month: 'long' }))} à ${hour(b.time)}`;
  // every line changed here (11 December 2026: the booking's own too, a client who took all the
  // windows and finally the front ones only), or taken off while another one stays: the line
  // itself opens its form
  const edits = jsonOf(b.edits, []) || [];
  const over = Math.round((b.paid - b.total) * 100) / 100;
  const durs = [...new Set([...DURATIONS, Number(b.minutes) || 0])].filter((m) => m > 0).sort((x, y) => x - y);
  // what the workshop offers (the tint priced for this car): to replace a line, or to add one
  const cata = atelierCatalogue(items);
  const presets = JSON.stringify(Object.fromEntries(cata.flatMap(([, list]) => list).map((x) => [x.id, { label: x.label, detail: x.detail, price: x.price, minutes: x.minutes, kind: x.kind }])));
  const cataSelect = (id, empty) =>
    `<select id="${id}" name="preset" data-preset><option value="">${esc(empty)}</option>${cata
      .map(([group, list]) => `<optgroup label="${esc(group)}">${list.map((x) => `<option value="${esc(x.id)}">${esc(x.label || 'Autre (à écrire)')}${x.price != null ? ` · ${esc(formatEuros(x.price))}` : ''}</option>`).join('')}</optgroup>`)
      .join('')}</select>`;
  const lineHead = (i) =>
    `<span>${esc(i.label)}${i.detail ? `<small>${esc(i.detail)}</small>` : ''}${i.added ? `<small>ajouté à l’atelier le ${esc(dateOf(i.added))}${i.lengthened && i.minutes ? ` · RDV allongé de ${esc(formatDuration(i.minutes))}` : ''}</small>` : i.edited ? `<small>modifié à l’atelier le ${esc(dateOf(i.edited))}</small>` : ''}</span><b>${eur(Number(i.price) || 0)}</b>`;
  const lineForm = (i, n) => `<form method="post" action="${bookingHref(b.session)}/modifier" data-lineform><input type="hidden" name="ligne" value="${n}"><input type="hidden" name="avant" value="${esc(JSON.stringify([i.label, Number(i.price) || 0]))}"><input type="hidden" name="kind" value="">
<label for="l${n}-preset">Remplacer par une prestation du catalogue</label>${cataSelect(`l${n}-preset`, '— Garder, ou choisir dans le catalogue —')}
<label for="l${n}-label">Libellé</label><input id="l${n}-label" name="label" required maxlength="80" value="${esc(i.label)}">
<label for="l${n}-detail">Détail (facultatif)</label><input id="l${n}-detail" name="detail" maxlength="120" value="${esc(i.detail || '')}" placeholder="ex. vitres avant seulement">
<div class="row"><div><label for="l${n}-prix">Prix (€)</label><input id="l${n}-prix" name="prix" inputmode="decimal" required value="${esc(String(Number(i.price) || 0).replace('.', ','))}"></div><div><label for="l${n}-duree">Durée du RDV dans l’agenda</label><select id="l${n}-duree" name="duree">${durs.map((m) => `<option value="${m}"${m === Number(b.minutes) ? ' selected' : ''}>${esc(durationLabel(m))}${m === Number(b.minutes) ? ' (actuelle)' : ''}</option>`).join('')}</select></div></div>
${!i.added && b.discount ? `<label for="l${n}-remise">Remises du RDV (€)</label><input id="l${n}-remise" name="remise" inputmode="decimal" placeholder="vide : elle suit le nouveau prix"><p class="hint" style="margin:-4px 0 12px">${esc(b.code ? `Code ${b.code}` : 'Remise')} : −${eur(b.discount)} aujourd’hui. Vide, elle suit le nouveau prix (un pourcentage au prorata ; un parrainage garde son montant). Sinon, le montant voulu en euros (0 : aucune).</p>` : ''}
<div class="btns"><button class="small">${ico('check')} Enregistrer</button>${items.length > 1 ? `<button class="ghost small" formaction="${bookingHref(b.session)}/retirer" formnovalidate data-confirm="${esc(`Retirer « ${i.label} » du rendez-vous ?`)}">${ico('trash')} Retirer</button>` : ''}</div>
<p class="hint">Le total, le reste à régler et l’agenda suivent (titre, description, durée). Rien ne part au client : ensuite, « Prévenir le client » plus bas, avec l’aperçu de l’e-mail.</p></form>`;
  const lines = items
    .map((i, n) =>
      b.cancelled
        ? `<li>${lineHead(i)}</li>`
        : `<li class="le"><details class="lineedit" id="ligne-${n}"><summary aria-label="Modifier ${esc(i.label)}">${lineHead(i)}<span class="pen" aria-hidden="true">${ico('edit')}</span></summary>${lineForm(i, n)}</details></li>`
    )
    .join('');
  const body = `<a class="crumb" href="/atelier/rdv">${ico('back')} Rendez-vous</a>
<div class="qhead"><span class="avatar" aria-hidden="true">${esc(initials(b))}</span><div><h1>${esc(whoCo)}</h1><span class="dim">${esc([b.vehicle, when].filter(Boolean).join(' · '))}</span></div>${mem?.active ? `${PREMIUM_TAG} ${lvl(mem.tier.id)}` : ''}${b.live ? '' : '<span class="right tag tag--off">test</span>'}</div>
<div class="btns rdvacts">${b.phone ? `<a class="btn small" href="tel:${esc(tel(b.phone))}">${ico('phone')} Appeler</a><a class="btn ghost small" href="sms:${esc(tel(b.phone))}">${ico('chat')} SMS</a>` : ''}${b.client_id ? `<a class="btn ghost small" href="/atelier/clients/${b.client_id}">${ico('user')} Fiche client</a>` : ''}${b.cancelled ? '' : `<a class="btn ghost small" href="#depot">${ico('car')} ${b.depot_at ? `Dépôt ${esc(depotWhen(b.depot_at, b.date))}` : 'Dépôt du véhicule'}</a><a class="btn ghost small" href="#deplacer" data-opendetails>${ico('cal')} Déplacer</a><a class="btn ghost small" href="#annuler" data-opendetails>${ico('trash')} Annuler</a>`}</div>
${mem ? giftsDue(mem, `/atelier/rdv/r/${encodeURIComponent(b.session)}`) : ''}
${coming ? `<div class="giftdue" style="--c:${esc(tierById(coming.id).color)}"><div><b>${ico('gift')} Cadeau à prévoir pour ce RDV · ${lvl(coming.id)}</b><small>${esc(coming.gift)} · sa ${ordinal(coming.visits)} prestation en tant que membre : le niveau s’ouvre le jour du RDV.</small></div></div>` : ''}
${b.member && b.counted < 0 ? '<p class="dim">Ce RDV n’a pas compté pour les niveaux Premium (retiré de l’agenda avant son jour, ou sous le montant minimum).</p>' : ''}
${tools}
${transferCard(b, now)}
<div class="grid"><section class="card"><h2>${ico('cal')} ${esc(when)}</h2>
<ul class="recap recap--edit" data-presets="${esc(presets)}">${lines}</ul>
${b.cancelled ? '' : `<p class="hint" style="margin:6px 0 0">${ico('edit')} Touchez une prestation pour la modifier (libellé, prix, durée) ou la retirer.</p>`}
${b.discount ? `<div class="recap__due"><span>Remises</span><b>−${eur(b.discount)}</b></div>` : ''}
<div class="recap__tot"><span>Total</span><b>${eur(b.total)}</b></div>
${paidRows(b, items)}
<div class="recap__tot recap__left"><span>Reste à régler à l’atelier</span><b>${eur(due)}</b></div>
${over > 0 ? `<p class="msg msg--warn" style="margin-top:12px">Trop-perçu : ${eur(over)} réglés au-delà du nouveau total, à rendre au client (ou à garder en avoir, avec son accord).</p>` : ''}
${edits.length ? `<details class="hist" style="margin-top:12px"><summary class="dim">${ico('clock')} Modifié à l’atelier (${edits.length})</summary><ul class="dim" style="margin:6px 0 0;padding-left:18px;font-size:13px">${edits.map((e) => `<li>${esc(dateOf(e.at))} : ${esc(editText(e))}</li>`).reverse().join('')}</ul></details>` : ''}
${due > 0 ? `<form method="post" action="${bookingHref(b.session)}/cadeau" class="row" style="margin-top:14px;align-items:end"><div><label for="g-code">Régler avec une carte cadeau</label><input id="g-code" name="code" required autocomplete="off" placeholder="CADEAU-XXXX-XXXX" style="text-transform:uppercase"></div><div><label for="g-montant">Montant (€)</label><input id="g-montant" name="montant" inputmode="decimal" placeholder="${esc(String(due).replace('.', ','))}"></div><div><button class="small">${ico('gift')} Déduire</button></div><p class="hint" style="grid-column:1/-1;margin:0">Une seule carte cadeau par rendez-vous : elle ne se cumule pas avec une autre carte ni avec un bon d’achat (avec un code promo, oui).</p></form>` : ''}
${credits.length ? `<form method="post" action="${bookingHref(b.session)}/credit" class="row" style="margin-top:14px;align-items:end"><div><label for="k-pro">Régler avec le crédit d’un partenaire</label><select id="k-pro" name="pro" required><option value="">— Partenaire —</option>${credits.map((p) => `<option value="${p.id}">${esc(p.name)} · ${eur(p.credit)}</option>`).join('')}</select></div><div><label for="k-montant">Montant (€)</label><input id="k-montant" name="montant" inputmode="decimal" placeholder="${esc(String(due).replace('.', ','))}"></div><div><button class="small">${ico('briefcase')} Déduire</button></div></form>` : ''}
${sent?.ok ? `<p class="msg msg--link" style="margin-top:14px">${ico('briefcase')} Client envoyé par <a href="/atelier/pros/${sent.pro.id}">${esc(sent.pro.name)}</a> (code ${esc(sent.pro.ref_code)}) : ${sent.gain ? `${eur(sent.gain.amount)} crédités au partenaire le ${esc(dateOf(sent.gain.at))}.` : b.cancelled ? 'RDV annulé, rien de crédité.' : `${esc(String(sent.rate).replace('.', ','))} % du prix avant remise seront crédités au partenaire quand le RDV sera soldé (ou « Rendu »).`}</p>` : ''}
<div class="btns" style="margin-top:16px">${b.phone ? `<a class="btn small" href="tel:${esc(tel(b.phone))}">${ico('phone')} ${esc(b.phone)}</a>` : ''}${b.client_id ? `<a class="btn ghost small" href="/atelier/clients/${b.client_id}">Fiche client</a>` : ''}</div></section>
<form class="card" method="post" action="${bookingHref(b.session)}/ajout" id="ajout" data-presets="${esc(presets)}"><h2>${ico('plus')} Ajouter une prestation</h2><input type="hidden" name="detail" value=""><input type="hidden" name="kind" value="">
<p class="dim" style="margin:-6px 0 14px">Une prestation demandée en plus : elle s’ajoute au total, et le reste à régler à l’atelier suit.</p>
<label for="a-preset">Prestation du catalogue</label>${cataSelect('a-preset', '— Choisir, ou écrire ci-dessous —')}
<label for="a-label">Libellé</label><input id="a-label" name="label" required placeholder="ex. Lame avant noir brillant">
<div class="row3"><div><label for="a-prix">Prix (€)</label><input id="a-prix" name="prix" inputmode="decimal" required placeholder="37,50"></div><div><label for="a-remise">Remise (%)</label><input id="a-remise" name="remise" inputmode="decimal" placeholder="20"></div><div><label for="a-min">Durée (min)</label><input id="a-min" name="minutes" type="number" min="0" max="600" step="15" placeholder="facultatif"></div></div>
<p class="hint" id="a-net" style="margin:-4px 0 12px"></p>
<div class="checks"><label><input type="checkbox" name="allonger" value="1"> Allonger le RDV dans l’agenda de cette durée</label></div>
<button>${ico('plus')} Ajouter</button>
<p class="hint">Rien ne part au client : ajoutez tout ce qui a été convenu, puis « Prévenir le client » ci-dessous.</p></form></div>
${b.cancelled ? '' : depotCard(b, now)}
${notifyCard(b, items, due, abbyOn)}
${transferWaiting(b) ? '' : depositCard(b, due, plans, now)}`;
  return page(`RDV ${who}`, '/atelier/rdv', body, url, { now });
}

async function bookingChangePost(req, env, session, action, now) {
  const f = await req.formData();
  const g = (k) => String(f.get(k) ?? '').trim();
  let change;
  if (action === 'ajout') {
    const price = Number(g('prix').replace(/\s/g, '').replace(',', '.'));
    const pct = Number(g('remise').replace(',', '.')) || 0;
    if (!g('label')) return back(bookingHref(session), { err: 'Écrivez la prestation ajoutée.' });
    if (!(price >= 0)) return back(bookingHref(session), { err: 'Prix à vérifier.' });
    const net = Math.round(price * (1 - Math.max(0, Math.min(100, pct)) / 100) * 100) / 100;
    change = { add: { label: g('label'), detail: [g('detail'), pct > 0 ? `${eur(price)} − ${String(pct).replace('.', ',')} %` : ''].filter(Boolean).join(' · '), price: net, minutes: Number(g('minutes')) || 0, kind: g('kind') }, lengthen: !!f.get('allonger') };
  } else if (action === 'modifier' || action === 'retirer') {
    // the line as it was shown (the page may be old: another change made meanwhile)
    const { booking: bk } = await db(env, 'booking/get', { session });
    if (!bk) return back('/atelier/rdv', { err: 'Rendez-vous introuvable.' });
    const n = Number(g('ligne'));
    const it = itemsOf(bk)[n];
    if (g('avant') && (!it || g('avant') !== JSON.stringify([it.label, Number(it.price) || 0]))) return back(bookingHref(session), { err: 'Le rendez-vous a changé entre-temps : vérifiez la prestation et recommencez.' });
    const minutes = Number(g('duree')) || 0;
    change = action === 'retirer' ? { remove: n, ...(minutes && minutes !== Number(bk.minutes) ? { minutes } : {}) } : { edit: { index: n, label: g('label'), detail: g('detail'), price: g('prix'), kind: g('kind') }, discount: g('remise'), ...(minutes && minutes !== Number(bk.minutes) ? { minutes } : {}) };
  }
  // a partner's credit (its clients sent) spent on this appointment
  if (action === 'credit') {
    const { booking: bk } = await db(env, 'booking/get', { session });
    if (!bk) return back('/atelier/rdv', { err: 'Rendez-vous introuvable.' });
    const left = Math.max(0, Math.round((bk.total - bk.paid) * 100) / 100);
    const typed = Number(g('montant').replace(/\s/g, '').replace(',', '.')) || left;
    const r = await db(env, 'pro/credit/use', { id: Number(g('pro')), amount: Math.min(typed, left), session, now });
    if (!r.ok) return back(bookingHref(session), { err: r.error });
    if (r.booking) await refreshEvent(env, r.booking);
    return back(bookingHref(session), { ok: `${eur(r.used)} réglés avec le crédit du partenaire : il lui reste ${eur(r.balance)}.` });
  }
  // a gift card given at the workshop: taken off what is left to pay
  if (action === 'cadeau') {
    const { booking: bk } = await db(env, 'booking/get', { session });
    if (!bk) return back('/atelier/rdv', { err: 'Rendez-vous introuvable.' });
    const left = Math.max(0, Math.round((bk.total - bk.paid) * 100) / 100);
    const r = await checkCode(env, g('code'), now);
    if (!r.ok || r.kind !== 'cadeau') return back(bookingHref(session), { err: r.ok ? 'Ce code n’est pas une carte cadeau.' : r.error });
    // one gift card a appointment: never two cards together (a promotion code, yes)
    const rule = await db(env, 'booking/gift-ok', { session, code: r.code });
    if (!rule.ok) return back(bookingHref(session), { err: rule.error });
    const typed = Number(g('montant').replace(/\s/g, '').replace(',', '.')) || left;
    const amount = Math.round(Math.min(typed, left, r.balance) * 100) / 100;
    if (!(amount > 0)) return back(bookingHref(session), { err: 'Rien à déduire.' });
    const used = await db(env, 'gift/use', { code: r.code, amount, ref: `rdv:${session}:${now}`, by: name(bk), where: 'à l’atelier', now });
    if (!used.ok) return back(bookingHref(session), { err: used.error });
    const paidNow = await db(env, 'booking/payment', { session, amount: used.used, ref: `cadeau:${r.code}:${now}`, now });
    if (paidNow.ok) await refreshEvent(env, paidNow.booking);
    return back(bookingHref(session), { ok: `${eur(used.used)} réglés avec la carte ${r.code} : il reste ${eur(used.balance)} dessus.` });
  }
  // « Demander l’acompte » (1 December 2026): the deposit of the appointment itself (taken with
  // everything to pay at the workshop), by e-mail with its payment page: seen first, then sent at
  // once or at the day and time chosen (worker.js sendPlannedMails, every minute)
  if (action === 'acompte-annuler') {
    await db(env, 'mail/plan-cancel', { id: Number(g('plan')), session, now });
    return back(`${bookingHref(session)}#acompte`, { ok: 'Envoi programmé annulé : rien n’est parti au client.' });
  }
  if (action === 'acompte') {
    const { booking: bk } = await db(env, 'booking/get', { session });
    if (!bk) return back('/atelier/rdv', { err: 'Rendez-vous introuvable.' });
    const to = `${bookingHref(session)}#acompte`;
    const deposit = Number(g('montant').replace(/\s/g, '').replace(',', '.')) || 0;
    if (!(deposit > 0)) return back(to, { err: 'Indiquez le montant de l’acompte.' });
    const hours = [2, 6, 24].includes(Number(g('duree'))) ? Number(g('duree')) : 24;
    const opts = { kind: 'acompte', deposit, hours, note: g('note') };
    const envoi = g('envoi');
    // the moment chosen (« Programmer l’envoi »; also for « Voir l’e-mail »: the link's end then)
    const day = g('jour');
    const at = g('heure');
    const when = /^\d{4}-\d{2}-\d{2}$/.test(day) && /^\d{2}:\d{2}$/.test(at) ? zonedToUtc(day, at, R.timeZone) : 0;
    if (envoi === 'voir') {
      const box = Object.assign(Object.create(env), { CAPTURE: [], RESEND_API_KEY: env.RESEND_API_KEY || 're_apercu' });
      const r = await atelierBookingNotify(box, session, { ...opts, dry: true }, when > now ? when : now);
      const m = box.CAPTURE[0];
      if (!r.ok || !m) return back(to, { err: r.error || 'L’aperçu n’a pas pu être fait.' });
      return new Response(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Aperçu de l’e-mail</title></head><body style="margin:0;background:#f4f2ee"><div style="max-width:640px;margin:0 auto;padding:14px 16px 0;font:14px/1.5 Arial,Helvetica,sans-serif;color:#555"><p style="margin:0 0 4px"><b>Aperçu, rien n’est parti.</b> À : ${esc((m.to || []).join(', ') || 'pas d’adresse e-mail')}${when > now ? ` · envoi programmé le ${esc(longDay(day))} à ${esc(hour(at))}` : ''}</p><p style="margin:0 0 10px">Objet : <b style="color:#111">${esc(m.subject || '')}</b> · le bouton de paiement sera actif dans l’e-mail envoyé</p></div>${m.html || ''}</body></html>`, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
    }
    if (!bk.email) return back(to, { err: 'Ce client n’a pas d’adresse e-mail : demandez l’acompte par téléphone.' });
    if (envoi === 'programme') {
      if (!when) return back(to, { err: 'Choisissez le jour et l’heure de l’envoi.' });
      if (when < now + 60000) return back(to, { err: 'Choisissez un moment à venir (dans une minute au moins).' });
      if (when >= zonedToUtc(bk.date, bk.time, R.timeZone)) return back(to, { err: 'L’e-mail doit partir avant le rendez-vous.' });
      const r = await db(env, 'mail/plan', { session, kind: 'acompte', opts: { deposit, hours, note: opts.note }, sendAt: when, now });
      if (!r.ok) return back(to, { err: r.error });
      return back(to, { ok: `Demande d’acompte programmée le ${longDay(day)} à ${hour(at)} : elle partira toute seule à ${bk.email}.` });
    }
    const r = await atelierBookingNotify(env, session, opts, now);
    if (!r.ok) return back(to, { err: r.error });
    const { waiting } = await db(env, 'mail/plans', { session });
    if (waiting) await db(env, 'mail/plan-cancel', { id: waiting.id, session, now });
    await db(env, 'booking/notified', { session, key: updateKey(bk), now });
    return back(to, { ok: `Demande d’acompte envoyée à ${bk.email} : ${eur(deposit)} à régler en ligne sous ${hours} h.` });
  }
  // « Prévenir le client »: the new recap, with a deposit for the services added when asked; or
  // « M'envoyer un aperçu »: that e-mail to the workshop only, no payment page made
  if (action === 'maj') {
    const preview = g('envoi') === 'apercu' ? String(env.ATELIER_EMAILS || env.NOTIFY_TO || '').split(',').map((x) => x.trim()).filter(Boolean) : null;
    const deposit = f.get('acompte') ? Number(g('montant').replace(/\s/g, '').replace(',', '.')) || 0 : 0;
    if (f.get('acompte') && !(deposit > 0)) return back(bookingHref(session), { err: 'Indiquez le montant de l’acompte.' });
    // the quote brought up to date, attached (« Joindre le devis à jour », 11 December 2026): made in
    // Abby (12 December 2026), a draft while seen, numbered there when it leaves to the client
    let quoteFile = null;
    if (f.get('devis')) {
      const { booking: bk } = await db(env, 'booking/get', { session });
      const final = !preview && g('envoi') !== 'voir';
      quoteFile = bk ? await bookingQuote(await withKeys(env), bk, now, { final }).catch((err) => (console.error('[atelier] devis à jour', err.message), null)) : null;
      if (!quoteFile?.ok) return back(`${bookingHref(session)}#prevenir`, { err: `${quoteFile?.error || 'Le devis à jour n’a pas pu être fait.'} Rien n’est parti au client : réessayez, ou décochez « Joindre le devis à jour ».` });
    }
    const files = quoteFile ? [{ filename: quoteFile.filename, content: b64(quoteFile.bytes) }] : [];
    // « Voir l’e-mail »: the e-mail exactly as the client would get it, in its own tab; nothing
    // sent, no payment page made
    if (g('envoi') === 'voir') {
      const box = Object.assign(Object.create(env), { CAPTURE: [], RESEND_API_KEY: env.RESEND_API_KEY || 're_apercu' });
      const r = await atelierBookingNotify(box, session, { deposit, hours: g('duree'), note: g('note'), dry: true, files }, now);
      const m = box.CAPTURE[0];
      if (!r.ok || !m) return back(bookingHref(session), { err: r.error || 'L’aperçu n’a pas pu être fait.' });
      return new Response(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Aperçu de l’e-mail</title></head><body style="margin:0;background:#f4f2ee"><div style="max-width:640px;margin:0 auto;padding:14px 16px 0;font:14px/1.5 Arial,Helvetica,sans-serif;color:#555"><p style="margin:0 0 4px"><b>Aperçu, rien n’est parti.</b> À : ${esc((m.to || []).join(', ') || 'pas d’adresse e-mail')}</p><p style="margin:0 0 10px">Objet : <b style="color:#111">${esc(m.subject || '')}</b>${deposit ? ' · le bouton de paiement de l’acompte sera actif dans l’e-mail envoyé' : ''}</p>${quoteFile ? `<p style="margin:0 0 10px">Pièce jointe : <a href="${bookingHref(session)}/devis.pdf" target="_blank" rel="noopener" style="color:#9a7a2c">${esc(quoteFile.filename)}</a> (le devis à jour${quoteFile.abby ? ', fait dans Abby : son numéro lui est donné à l’envoi' : ''})</p>` : ''}</div>${m.html || ''}</body></html>`, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
    }
    const r = await atelierBookingNotify(env, session, { deposit, hours: g('duree'), note: g('note'), preview, files }, now);
    if (!r.ok) return back(bookingHref(session), { err: r.error });
    // what the client was told: the card waits for the next change (the quote's version with it)
    if (!preview) {
      const { booking: nb } = await db(env, 'booking/get', { session });
      if (nb) await db(env, 'booking/notified', { session, key: updateKey(nb), devis: quoteFile?.version || 0, now });
    }
    return back(bookingHref(session), { ok: preview ? `Aperçu envoyé à ${preview.join(', ')} : rien n’est parti au client.` : `Mise à jour envoyée au client${quoteFile ? `, avec le devis à jour ${quoteFile.number}${quoteFile.abby ? ' (Abby)' : ''}` : ''}${deposit ? `, avec l’acompte de ${eur(deposit)} à régler en ligne` : ''}.` });
  }
  const r = await atelierBookingChange(env, session, change, now);
  if (!r.ok) return back(bookingHref(session), { err: r.error });
  const left = Math.max(0, Math.round((r.booking.total - r.booking.paid) * 100) / 100);
  const over = Math.round((r.booking.paid - r.booking.total) * 100) / 100;
  const d = r.discount || {};
  const said = [
    `${{ ajout: 'Prestation ajoutée', modifier: 'Prestation modifiée', retirer: 'Prestation retirée' }[action]} : total ${eur(r.booking.total)}`,
    d.after !== d.before ? `remises ${d.after ? `recalculées : −${eur(d.after)}` : 'retirées'} (avant −${eur(d.before)})` : '',
    r.shift ? `durée du RDV : ${formatDuration(Number(r.booking.minutes) || 0)}` : '',
    over > 0 ? `trop-perçu de ${eur(over)} à rendre au client` : `reste à régler à l’atelier ${eur(left)}`,
  ].filter(Boolean);
  return back(bookingHref(session), { ok: `${said.join(', ')}.${action === 'ajout' ? '' : ' Pensez à prévenir le client.'}` });
}

/** « Prévenir le client »: the new recap by e-mail, a deposit for the services added if wanted */
/**
 * What was paid, line by line (26 November 2026: « Déjà réglé en ligne 372 € » mixed the deposit
 * paid online with what was paid at the workshop): the deposit of the booking (online, or at the
 * terminal when the appointment was taken), with its rate when it is the usual one; a gift card;
 * then each payment, its way and its day.
 */
function paidRows(b, items) {
  const pays = jsonOf(b.payments, []) || [];
  const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
  const later = r2(pays.reduce((a, p) => a + (Number(p.amount) || 0), 0));
  const gift = r2(b.gift_amount);
  const first = r2((Number(b.paid) || 0) - later - gift);
  // the rate of a deposit, said when it is the usual one, on what was booked then (before the
  // services added at the workshop; the discount counted or not)
  const booked = items.filter((i) => !i.added);
  const gross = r2(booked.reduce((a, i) => a + (Number(i.price) || 0), 0));
  const rate = (amount) => ([gross, r2(gross - (Number(b.discount) || 0))].some((t) => t > 0 && Math.abs(r2(t * R.depositRate) - amount) < 0.02) ? ` (${Math.round(R.depositRate * 100)} %)` : '');
  const row = (label, amount, small = '') => `<div class="recap__due"><span>${label}${small ? ` <small>${small}</small>` : ''}</span><b>${eur(amount)}</b></div>`;
  const out = [];
  if (first > 0.004) {
    const what = b.mode === 'full' ? 'Réglé en ligne à la réservation' : b.mode === 'none' || b.mode === 'tpe' ? 'Déjà réglé' : `Acompte réglé en ligne${rate(first)}`;
    out.push(row(what, first, b.created ? `le ${esc(dateOf(b.created))}` : ''));
  }
  if (gift > 0.004) out.push(row(`Carte cadeau <span class="code">${esc(b.gift || '')}</span>`, gift));
  for (const p of pays) {
    const ref = String(p.ref || '');
    const label =
      ref === 'tpe'
        ? `Acompte réglé au TPE à la réservation${rate(r2(p.amount))}`
        : p.how === 'credit'
          ? 'Crédit partenaire'
          : /^cadeau:/.test(ref)
            ? 'Carte cadeau'
            : HOW[p.how] && !['stripe', 'autre', 'atelier'].includes(p.how)
              ? `Réglé à l’atelier · ${esc(HOW[p.how].toLowerCase())}`
              : ref.startsWith('acompte:')
                ? `Acompte réglé en ligne${rate(r2(p.amount))}`
                : ref.startsWith('cs_')
                  ? 'Acompte des ajouts, réglé en ligne'
                  : 'Réglé';
    out.push(row(label, p.amount, p.at ? `le ${esc(dateOf(p.at))}` : ''));
  }
  if (!out.length) out.push(row('Déjà réglé', 0));
  return out.join('');
}

/** the deposit by transfer of an appointment, still awaited (14 December 2026) */
const transferWaiting = (b) => {
  const t = jsonOf(b.transfer, null);
  return t && !t.received && !b.cancelled ? t : null;
};
const longStamp = (ms) => premier(new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: R.timeZone }).format(new Date(ms)));
/** « Virement attendu » on the appointment's page: what is awaited, by when; « Virement reçu » (the
 *  deposit noted, the appointment confirmed, the client told), its e-mail seen first */
function transferCard(b, now) {
  const t = jsonOf(b.transfer, null);
  if (!t || b.cancelled) return '';
  if (t.kind === 'cheque') return chequeCard(b, t, now);
  if (t.received) return `<p class="dim" style="margin:0 0 14px">${ico('check')} Acompte reçu par virement le ${esc(dateOf(t.received))} : ${eur(t.got || t.amount)} (réf. ${esc(t.ref)}).</p>`;
  const late = t.until <= now;
  return `<form class="card transfer${late ? ' transfer--late' : ''}" method="post" action="${bookingHref(b.session)}/virement" id="virement"><h2>${ico('clock')} Virement attendu</h2>
<p class="${late ? 'msg msg--warn' : 'dim'}" style="margin:${late ? '0 0 12px' : '-6px 0 12px'}">${late ? `Pas encore noté comme reçu, et le délai est passé (${esc(longStamp(t.until))}). Vérifiez votre compte ; sinon appelez le client${b.phone ? ` (<a href="tel:${esc(tel(b.phone))}">${esc(b.phone)}</a>)` : ''}, ou annulez le RDV. Le créneau reste réservé.` : `Le créneau est réservé : le client a jusqu’au ${esc(longStamp(t.until))} pour faire le virement.`}</p>
<ul class="recap"><li><span>Acompte attendu</span><b>${eur(t.amount)}</b></li><li><span>Référence du virement</span><b>${esc(t.ref)}</b></li><li><span>RIB envoyé le</span><b>${esc(dateOf(t.asked))}</b></li></ul>
<div class="row" style="margin-top:12px"><div><label for="v-montant">Montant reçu (€)</label><input id="v-montant" name="montant" inputmode="decimal" value="${esc(String(t.amount).replace('.', ','))}"></div><div></div></div>
<div class="checks"><label><input type="checkbox" name="prevenir" value="1"${b.email ? ' checked' : ' disabled'}> ${b.email ? `Envoyer la confirmation au client (${esc(b.email)})` : 'Ce client n’a pas d’e-mail : prévenez-le par téléphone'}</label></div>
<div class="btns"><button class="ghost" name="envoi" value="voir" formtarget="_blank">${ico('search')} Voir l’e-mail de confirmation</button><button name="envoi" value="recu" data-confirm="${esc(`Noter le virement reçu et confirmer le RDV de ${[b.first, b.last].filter(Boolean).join(' ') || 'ce client'} ?`)}">${ico('check')} Virement reçu : confirmer le RDV</button></div>
<p class="hint">Le virement entre dans le livre des recettes (moyen : virement), le RDV passe confirmé dans l’agenda.</p></form>`;
}
/** « Chèque attendu » on the appointment's page (17 December 2026): how much, to whom, by when, and
 *  when it cancels itself; « Chèque reçu » (the deposit noted, the appointment confirmed, the
 *  client told), its e-mail seen first; « Repousser le délai » (3 working days more) */
function chequeCard(b, t, now) {
  if (t.received) return `<p class="dim" style="margin:0 0 14px">${ico('check')} Acompte reçu par chèque le ${esc(dateOf(t.received))} : ${eur(t.got || t.amount)} (réf. ${esc(t.ref)}).</p>`;
  const late = t.until <= now;
  const who = [b.first, b.last].filter(Boolean).join(' ') || 'ce client';
  return `<form class="card transfer${late ? ' transfer--late' : ''}" method="post" action="${bookingHref(b.session)}/cheque" id="cheque"><h2>${ico('clock')} Chèque attendu</h2>
<p class="${late ? 'msg msg--warn' : 'dim'}" style="margin:${late ? '0 0 12px' : '-6px 0 12px'}">${late ? `Délai passé (${esc(longStamp(t.until))}) : sans « Chèque reçu », le RDV s’annule tout seul le <b>${esc(whenWords(t.cancelAt))}</b>, et le client est prévenu${t.quiet ? ' (sauf par e-mail : il a été enregistré sans envoi)' : ''}. Le client a posté son chèque en retard ? Repoussez le délai.` : `Le créneau est réservé : le chèque doit arriver au plus tard le <b>${esc(longStamp(t.until))}</b>. Sinon, le RDV s’annule tout seul le ${esc(whenWords(t.cancelAt))}${t.quiet ? '' : ' et le client reçoit un e-mail d’annulation'} ; vous êtes prévenu la veille.`}</p>
<ul class="recap"><li><span>Acompte attendu</span><b>${eur(t.amount)}</b></li><li><span>À l’ordre de</span><b>${esc(CHEQUE.payee)}</b></li><li><span>Référence (au dos du chèque)</span><b>${esc(t.ref)}</b></li><li><span>${t.quiet ? 'RDV enregistré le' : 'Demandé par e-mail le'}</span><b>${esc(dateOf(t.asked))}</b></li>${t.delayed ? `<li><span>Délai repoussé</span><b>${t.delayed} fois</b></li>` : ''}</ul>
<div class="row" style="margin-top:12px"><div><label for="c-montant">Montant du chèque (€)</label><input id="c-montant" name="montant" inputmode="decimal" value="${esc(String(t.amount).replace('.', ','))}"></div><div></div></div>
<div class="checks"><label><input type="checkbox" name="prevenir" value="1"${b.email ? ' checked' : ' disabled'}> ${b.email ? `Envoyer la confirmation au client (${esc(b.email)})` : 'Ce client n’a pas d’e-mail : prévenez-le par téléphone'}</label></div>
<div class="btns"><button class="ghost" name="envoi" value="voir" formtarget="_blank">${ico('search')} Voir l’e-mail de confirmation</button><button name="envoi" value="recu" data-confirm="${esc(`Noter le chèque reçu et confirmer le RDV de ${who} ?`)}">${ico('check')} Chèque reçu : confirmer le RDV</button></div>
<div class="btns" style="margin-top:8px"><button class="ghost small" name="envoi" value="delai" data-confirm="${esc(`Laisser 3 jours ouvrés de plus à ${who} pour le chèque ?`)}">${ico('clock')} Repousser le délai (3 jours ouvrés)</button></div>
<p class="hint">Le chèque entre dans le livre des recettes (moyen : chèque), le RDV passe confirmé dans l’agenda. Le délai ne va jamais au-delà de la veille du RDV.</p></form>`;
}
async function transferPost(req, env, session, now) {
  const f = await req.formData();
  const g = (k) => String(f.get(k) ?? '').trim();
  const href = bookingHref(session);
  // (a cheque: 3 working days more)
  if (g('envoi') === 'delai') {
    const r = await atelierChequeDelay(env, session, now).catch((err) => (console.error('[atelier] cheque delai', err.message), { ok: false, error: 'Le délai n’a pas pu être repoussé : réessayez.' }));
    if (!r.ok) return back(`${href}#cheque`, { err: r.error });
    return back(`${href}#cheque`, { ok: `Délai repoussé : le chèque est attendu jusqu’au ${dayWords(r.transfer.until)}. Sans « Chèque reçu », le RDV s’annulera tout seul le ${whenWords(r.transfer.cancelAt)}.` });
  }
  if (g('envoi') === 'voir') {
    const r = await atelierTransferReceived(env, session, { amount: g('montant'), dry: true }, now);
    const m = r.mail;
    if (!r.ok || !m) return back(href, { err: r.error || 'L’aperçu n’a pas pu être fait.' });
    return new Response(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Aperçu de l’e-mail</title></head><body style="margin:0;background:#f4f2ee"><div style="max-width:640px;margin:0 auto;padding:14px 16px 0;font:14px/1.5 Arial,Helvetica,sans-serif;color:#555"><p style="margin:0 0 4px"><b>Aperçu, rien n’est parti.</b> À : ${esc((m.to || []).join(', '))}</p><p style="margin:0 0 10px">Objet : <b style="color:#111">${esc(m.subject || '')}</b></p></div>${m.html || ''}</body></html>`, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
  }
  const r = await atelierTransferReceived(env, session, { amount: g('montant'), mail: !!f.get('prevenir') }, now).catch((err) => (console.error('[atelier] virement', err.message), { ok: false, error: 'L’acompte n’a pas pu être noté : réessayez.' }));
  if (!r.ok) return back(href, { err: r.error });
  const left = Math.max(0, Math.round(((r.booking?.total || 0) - (r.booking?.paid || 0)) * 100) / 100);
  return back(href, { ok: `${r.kind === 'cheque' ? 'Chèque' : 'Virement'} de ${eur(r.amount)} noté : le RDV est confirmé dans l’agenda${r.mailed ? ', confirmation envoyée au client' : ''}. Reste à régler à l’atelier : ${eur(left)}.` });
}

/** « Prévenir le client » (27 November 2026): only when the appointment changed since the client was
 *  last told (services added or taken off, the total); the e-mail seen before it leaves */
function notifyCard(b, items, due, abbyOn = false) {
  const told = jsonOf(b.notified, null);
  const changed = told ? told.key !== updateKey(b) : items.some((i) => i.added || i.edited) || !!(jsonOf(b.edits, []) || []).length;
  const qa = jsonOf(b.quote_abby, null);
  if (!changed) return told ? `<p class="dim" id="prevenir" style="margin:0">${ico('check')} Le client a reçu le récapitulatif à jour le ${esc(dateOf(told.at))}${qa?.number ? `, avec le devis ${esc(qa.number)} (Abby)` : ''}.</p>` : '';
  const added = items.filter((i) => i.added);
  const addedTotal = Math.round(added.reduce((a, i) => a + (Number(i.price) || 0), 0) * 100) / 100;
  const suggest = addedTotal ? Math.min(due, Math.round(addedTotal * R.depositRate * 100) / 100) : 0;
  const payments = (() => {
    try {
      return JSON.parse(b.payments || '[]');
    } catch {
      return [];
    }
  })();
  return `<form class="card" method="post" action="${bookingHref(b.session)}/maj" id="prevenir"><h2>${ico('send')} Prévenir le client</h2>
<p class="dim" style="margin:-6px 0 14px">Le récapitulatif à jour (prestations, total, déjà réglé, reste à régler) par e-mail${b.email ? ` à ${esc(b.email)}` : ' : <b>ce client n’a pas d’e-mail</b>, prévenez-le par téléphone'}.${added.length ? ` Ajouts : ${eur(addedTotal)}.` : ''}</p>
${payments.length ? `<p class="dim" style="margin:-6px 0 14px">${payments.some((p) => /^cadeau:/.test(p.ref)) ? 'Réglé depuis' : 'Acomptes reçus depuis'} : ${payments.map((p) => `${eur(p.amount)} le ${esc(dateOf(p.at))}${/^cadeau:/.test(p.ref) ? ` (carte cadeau ${esc(p.ref.split(':')[1])})` : ''}`).join(', ')}.</p>` : ''}
<div class="checks"><label><input type="checkbox" name="devis" value="1" checked> Joindre le devis à jour (PDF${abbyOn ? ' fait dans Abby, numéroté à l’envoi' : ''}) · <a href="${bookingHref(b.session)}/devis.pdf" target="_blank" rel="noopener">le voir</a></label><label><input type="checkbox" name="acompte" value="1"> Demander un acompte en ligne (facultatif, à vous de voir)</label></div>
<div class="row"><div><label for="m-montant">Montant de l’acompte (€)</label><input id="m-montant" name="montant" inputmode="decimal" value="${suggest ? esc(String(suggest).replace('.', ',')) : ''}" placeholder="${suggest ? '' : 'ex. 20'}"></div><div><label for="m-duree">Lien valable</label><select id="m-duree" name="duree"><option value="24">24 heures</option><option value="6">6 heures</option><option value="2">2 heures</option></select></div></div>
<label for="m-note">Mot pour le client (facultatif, en tête de l’e-mail)</label><textarea id="m-note" name="note" style="min-height:90px" placeholder="Bonjour ${esc(b.first || '')}, comme vu ensemble, ${(jsonOf(b.edits, []) || []).length ? 'votre rendez-vous est mis à jour :' : 'j’ai ajouté'}…"></textarea>
<div class="btns"><button class="ghost" name="envoi" value="voir" formtarget="_blank">${ico('search')} Voir l’e-mail avant l’envoi</button><button name="envoi" value="client"${b.email ? ` data-confirm="${esc(`Envoyer la mise à jour à ${b.first || 'ce client'} (${b.email}) ?`)}"` : ' disabled'}>${ico('send')} Envoyer la mise à jour au client</button></div>
<p class="hint">${added.length ? 'Proposé : 30 % des prestations ajoutées. ' : ''}Payé, l’acompte s’ajoute tout seul au « déjà réglé » et vous recevez une notification.</p></form>`;
}

/**
 * « Demander l’acompte » (1 December 2026): an appointment taken with everything to pay at the
 * workshop, nothing paid yet: its deposit asked by e-mail (the booking, the services, the deposit
 * online, the rest at the vehicle's drop-off), seen first, sent at once or planned (by default the
 * next 8:00). Shown while nothing is paid, or while an e-mail is planned.
 */
/** « mardi 1er décembre » */
const longDay = (date) => dayLabel(date, { weekday: 'long', day: 'numeric', month: 'long' }).replace(/ 1 (\p{L}+)$/u, ' 1er $1');
function depositCard(b, due, plans, now) {
  const waiting = plans?.waiting;
  const last = plans?.last;
  const p = paris(now);
  if (b.cancelled || b.date < p.date) return '';
  if (!waiting && !(due > 0 && !(Number(b.paid) > 0))) return '';
  const opts = (x) => jsonOf(x?.opts, {}) || {};
  const whenOf = (ms) => {
    const z = paris(ms);
    return `${longDay(z.date)} à ${hour(z.time)}`;
  };
  const suggest = Math.round(b.total * R.depositRate * 100) / 100;
  // the next 8:00 (today before 8, else tomorrow), unless the appointment comes first
  const day = p.time < '08:00' ? p.date : addDays(p.date, 1);
  const href = bookingHref(b.session);
  const w = opts(waiting);
  const l = opts(last);
  const status = waiting
    ? `<div class="msg msg--link" style="margin:0 0 14px">${ico('cal')} <b>Envoi programmé le ${esc(whenOf(waiting.send_at))}</b> : acompte de ${eur(Number(w.deposit) || 0)}, lien valable ${Number(w.hours) || 24} h, à ${esc(b.email || '')}.
<form method="post" action="${href}/acompte" target="_blank" class="inline"><input type="hidden" name="montant" value="${esc(String(w.deposit || ''))}"><input type="hidden" name="duree" value="${esc(String(w.hours || 24))}"><input type="hidden" name="note" value="${esc(w.note || '')}"><input type="hidden" name="jour" value="${esc(paris(waiting.send_at).date)}"><input type="hidden" name="heure" value="${esc(paris(waiting.send_at).time)}"><button class="ghost small" name="envoi" value="voir">${ico('search')} Voir l’e-mail</button></form>
<form method="post" action="${href}/acompte-annuler" class="inline"><input type="hidden" name="plan" value="${waiting.id}"><button class="ghost small" data-confirm="Annuler l’envoi programmé ? Rien ne partira au client.">${ico('trash')} Annuler l’envoi</button></form></div>`
    : last
      ? last.status === 'envoye'
        ? `<p class="dim" style="margin:0 0 14px">${ico('check')} Demande d’acompte envoyée le ${esc(whenOf(last.done))} (${eur(Number(l.deposit) || 0)}, lien valable ${Number(l.hours) || 24} h). Pas encore réglé : vous pouvez la renvoyer ci-dessous.</p>`
        : `<p class="msg msg--err" style="margin:0 0 14px">La demande programmée le ${esc(whenOf(last.send_at))} n’est pas partie${last.error ? ` (${esc(last.error)})` : ''} : renvoyez-la ci-dessous.</p>`
      : '';
  return `<details class="card fold" id="acompte"${waiting || last ? ' open' : ''}><summary><h2>${ico('send')} Demander l’acompte · ${eur(suggest)}</h2></summary>
<p class="dim" style="margin:0 0 14px">Par e-mail${b.email ? ` à ${esc(b.email)}` : ' : <b>ce client n’a pas d’e-mail</b>, demandez l’acompte par téléphone'} : la réservation du rendez-vous, le récapitulatif des prestations, l’acompte à régler en ligne et le reste à la réception du véhicule. Le rendez-vous reste dans l’agenda, réglé ou non.</p>
${status}
<form method="post" action="${href}/acompte">
<div class="row"><div><label for="d-montant">Acompte (€)</label><input id="d-montant" name="montant" inputmode="decimal" required value="${esc(String(suggest).replace('.', ','))}"></div><div><label for="d-duree">Lien valable</label><select id="d-duree" name="duree"><option value="24">24 heures</option><option value="6">6 heures</option><option value="2">2 heures</option></select></div></div>
<div class="row"><div><label for="d-jour">Envoi programmé le</label><input id="d-jour" name="jour" type="date" value="${esc(day)}" min="${esc(p.date)}" max="${esc(b.date)}"></div><div><label for="d-heure">à</label><input id="d-heure" name="heure" type="time" value="08:00" step="300"></div></div>
<label for="d-note">Mot pour le client (facultatif : il remplace le texte d’accueil de l’e-mail)</label><textarea id="d-note" name="note" style="min-height:90px" placeholder="Bonjour ${esc(b.first || '')}, comme convenu, voici la réservation de votre rendez-vous…"></textarea>
<div class="btns"><button class="ghost" name="envoi" value="voir" formtarget="_blank">${ico('search')} Voir l’e-mail avant l’envoi</button><button name="envoi" value="programme"${b.email ? ` data-confirm="${esc(`Programmer la demande d’acompte pour ${b.first || 'ce client'} (${b.email}) au jour et à l’heure choisis ?`)}"` : ' disabled'}>${ico('cal')} Programmer l’envoi</button><button class="ghost" name="envoi" value="client"${b.email ? ` data-confirm="${esc(`Envoyer la demande d’acompte à ${b.first || 'ce client'} (${b.email}) maintenant ?`)}"` : ' disabled'}>${ico('send')} Envoyer maintenant</button></div>
<p class="hint">Proposé : ${Math.round(R.depositRate * 100)} % du total. Programmé, l’e-mail part tout seul à l’heure dite (le lien de paiement compte à partir de là) ; programmer à nouveau remplace l’envoi prévu. Payé, l’acompte s’ajoute au « déjà réglé », l’agenda le note et vous recevez une notification.</p></form></details>`;
}

// ---------------------------------------------------------------- Nouveau RDV (taken on the phone)
const LINK_STATUS = { planifie: ['tag--warn', 'Acompte plus tard'], attente: ['tag--warn', 'En attente du paiement'], paye: ['tag--ok', 'Payé · confirmé'], confirme: ['tag--ok', 'Confirmé · à régler sur place'], expire: ['tag--off', 'Lien expiré'], annule: ['tag--off', 'Annulé'] };
const linkTag = (s, mode) => `<span class="tag ${LINK_STATUS[s]?.[0] || 'tag--off'}">${esc(s === 'confirme' && mode === 'tpe' ? 'Confirmé · acompte réglé au TPE' : LINK_STATUS[s]?.[1] || s)}</span>`;
/** « pris par téléphone », « pris par e-mail », « pris à l’atelier » (nothing for the site's) */
const takenLow = (canal) => (CANALS[canal] ? `pris ${CANALS[canal]}` : '');
const EXTRA_ROWS = 6;

/** the form as the booking server reads it (worker.js, atelierBooking) */
/** « Blocs au choix » (28 November 2026): the blocks typed for a big job (a day, from, to), in time
 *  order: { blocks: [[startMs, endMs]], date, time } (the first one), or { blocksError } */
function manualBlocks(f) {
  const [ds, as, zs] = ['bloc_date', 'bloc_de', 'bloc_a'].map((k) => f.getAll(k).map((x) => String(x).trim()));
  const out = [];
  for (let i = 0; i < ds.length; i++) {
    const [d, a, z] = [ds[i], as[i] || '', zs[i] || ''];
    if (!d && !a && !z) continue;
    if (!ymd(d) || !/^\d{2}:\d{2}$/.test(a) || !/^\d{2}:\d{2}$/.test(z)) return { blocksError: 'Un bloc est incomplet : indiquez le jour, l’heure de début et l’heure de fin.' };
    if (z <= a) return { blocksError: `Le bloc du ${dayLabel(d)} finit avant de commencer : vérifiez ses heures.` };
    out.push([zonedToUtc(d, a, R.timeZone), zonedToUtc(d, z, R.timeZone), d, a]);
  }
  if (!out.length) return { blocksError: 'Ajoutez au moins un bloc : le jour, de … à ….' };
  if (out.length > 40) return { blocksError: '40 blocs au plus pour un rendez-vous.' };
  out.sort((x, y) => x[0] - y[0]);
  for (let i = 1; i < out.length; i++) if (out[i][0] < out[i - 1][1]) return { blocksError: 'Deux blocs se chevauchent : vérifiez leurs heures.' };
  return { blocks: out.map(([a, z]) => [a, z]), date: out[0][2], time: out[0][3] };
}
function bookingOf(f) {
  const g = (k) => String(f.get(k) ?? '').trim();
  // « Peugeot 308 (2021) »: the make, the model (or the old single field), the year
  const vehicle = [g('marque'), g('modele') || g('vehicule'), /^(19|20)\d{2}$/.test(g('annee')) ? `(${g('annee')})` : ''].filter(Boolean).join(' ');
  const config = {};
  const extra = [];
  if (g('vt_formule')) config.tint = { vehicle: g('vt_vehicule'), formula: g('vt_formule'), ...(g('vt_lunette') === 'entiere' ? { rearWindow: 'entiere' } : {}), ...(g('pb_film') ? { windshield: g('pb_film'), color: g('pb_couleur') } : {}) };
  else if (g('pb_film')) {
    // the windshield alone: a line of its own (online it comes with a package)
    const film = tint.windshield.films.find((x) => x.id === g('pb_film'));
    const color = film?.iridescent ? tint.windshield.colors.find((x) => x.id === g('pb_couleur')) : null;
    if (film) extra.push({ kind: 'tint', label: `Pare-brise — ${film.label}`, detail: color?.label || '', price: film.price, minutes: windshieldMinutes });
  }
  if (g('feux')) config.lights = { pairs: g('feux') };
  const labels = f.getAll('x_label').map(String);
  const prices = f.getAll('x_prix').map(String);
  const mins = f.getAll('x_min').map(String);
  const presets = f.getAll('x_preset').map(String);
  for (let i = 0; i < Math.max(labels.length, presets.length); i++) {
    const p = atelierExtras.find((x) => x.id === presets[i]);
    const label = (labels[i] || '').trim() || p?.label || '';
    if (!label) continue;
    const typed = (prices[i] ?? '').trim();
    // (a line typed by hand: its kind from its words, as on a quote — a code kept for the window
    // tints applies to « Vitres teintées — … » the same way, 16 December 2026)
    extra.push({ kind: p?.kind || lineKind(label), label, price: typed !== '' ? typed : (p?.price ?? null), minutes: mins[i] === '0' ? 0 : Number(mins[i]) || p?.minutes || 60 });
  }
  return {
    // a social network (or the « autre » typed): its « Nous a connus », when the card has none yet
    customer: { firstName: g('prenom'), lastName: g('nom'), company: g('type') === 'pro' ? g('societe') : '', email: g('email'), phone: g('tel'), vehicle, plate: g('plaque'), source: canalSource[g('canal')] || (g('canal') === 'autre' ? g('canal_autre') : '') },
    config,
    extra,
    date: g('date'),
    time: g('heure'),
    force: !!f.get('force'),
    // (« Acompte programmé »: a deposit online, its link sent on the day agreed)
    mode: g('mode') === 'plustard' ? 'deposit' : g('mode') || 'deposit',
    // « Acompte par virement »: the days the client has to send it (5 at most, 14 December 2026)
    transferDays: Math.max(1, Math.min(5, Number(g('virement_jours')) || 5)),
    // « Joindre le devis (Abby) » to the client's e-mail
    joinQuote: f.get('joindre_devis') === '1',
    // how it was taken: a call, an e-mail, a visit (no default: the workshop says it each time)
    canal: Object.hasOwn(CANALS, g('canal')) ? g('canal') : '',
    // a deposit received at the workshop before the appointment: its amount (empty: the 30 %), how
    tpe: g('tpe'),
    tpeHow: Object.hasOwn(PAID_HOW, g('tpe_moyen')) ? g('tpe_moyen') : 'tpe',
    // « Blocs au choix »: a big job spread by the workshop itself
    ...(g('creneau') === 'blocs' ? manualBlocks(f) : {}),
    // the deposit asked online: 30 %, or the amount chosen
    deposit: ['deposit', 'plustard', 'virement', 'cheque', ''].includes(g('mode')) && g('acompte_choix') === 'montant' && g('acompte_unite') === 'amount' ? Number(g('acompte').replace(/\s|€/g, '').replace(',', '.')) || 0 : 0,
    depositPct: ['deposit', 'plustard', 'virement', 'cheque', ''].includes(g('mode')) && g('acompte_choix') === 'montant' && g('acompte_unite') !== 'amount' ? Math.min(100, Number(g('acompte').replace(/\s|%/g, '').replace(',', '.')) || 0) : 0,
    depositChosen: g('acompte_choix') === 'montant' && ['deposit', 'plustard', 'virement', 'cheque', ''].includes(g('mode')),
    code: g('code'),
    // a gift card (the quote's, or given by the client): spent with this appointment (30 November 2026)
    gift: g('carte'),
    // the member's Premium card, applied by itself unless unticked for this appointment (28 November 2026)
    noPremium: f.has('premium') && !f.getAll('premium').map(String).includes('1'),
    // the workshop's own discount, for an exceptional case: in % or in €
    remise: { type: g('remise_type') === 'amount' ? 'amount' : 'percent', value: g('remise') },
    note: g('note'),
    hours: g('duree'),
    // the quote it answers (« Envoyer un lien de paiement » on the quote)
    request: Number(g('devis')) || 0,
    // an appointment waiting for its payment, changed (« Modifier le rendez-vous », 10 December 2026):
    // its link cancelled when this one goes
    replace: Number(g('remplace')) || 0,
    // « Enregistrer sans envoyer »: in the calendar, nothing to the client
    quiet: f.get('envoi') === 'non',
    // the deposit asked later, on a day agreed with the client
    payOn: g('mode') === 'plustard' && f.get('envoi') !== 'non' ? g('lien_le') || '-' : '',
  };
}

/** « Enregistrer et envoyer » asks first (10 December 2026: a booking sent in one touch, its gift
 *  card forgotten) */
const SEND_ASK = 'Envoyer ce rendez-vous au client maintenant ? Vérifiez avant : la carte cadeau, le code promo, la remise et l’acompte.';
/** the price of what is ticked, for the recap (the same sums as the server's) */
/** the e-mail the client would get for this appointment (a link to pay, the reservation of an
 *  « Acompte programmé », or the confirmation), shown in a page: nothing is created nor sent */
async function bookingPreview(env, b, now) {
  const p = await bookingPrice(env, b, now);
  const page = (body) => new Response(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Aperçu de l’e-mail</title></head><body style="margin:0;background:#ece8e1;font-family:Arial,Helvetica,sans-serif"><div style="position:sticky;top:0;z-index:2;padding:12px 16px;background:#fff4d6;border-bottom:1px solid #e9cd82;font:14px/1.45 Arial,sans-serif;color:#3b3833"><b>Aperçu</b> — rien n’a été envoyé ni enregistré. Touchez « Fermer » (ou fermez cet onglet) pour revenir au rendez-vous.</div>${body}</body></html>`, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'content-security-policy': "default-src 'none'; img-src https: data:; style-src 'unsafe-inline'", 'x-frame-options': 'DENY' } });
  if (!p || p.error || !p.items?.length) return page(`<p style="padding:24px">${esc(p?.error || 'Choisissez d’abord les prestations.')}</p>`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date || '') || !/^\d{2}:\d{2}$/.test(b.time || '')) return page('<p style="padding:24px">Choisissez d’abord la date et l’heure du rendez-vous.</p>');
  if (b.quiet) return page('<p style="padding:24px">« Enregistrer sans envoyer » : le client ne reçoit rien.</p>');
  const c = { ...b.customer, firstName: b.customer.firstName || 'Prénom', email: b.customer.email || 'client@exemple.fr' };
  const q = { items: p.items, total: p.total, minutes: p.minutes, discount: p.discount || 0 };
  const span = jobSpan(b.date, b.time, p.minutes, { ...R, spill: true });
  const start = span?.start || zonedToUtc(b.date, b.time, R.timeZone);
  const end = span?.end || start + p.minutes * 60000;
  const box = { ...env, CAPTURE: [], MAIL_CLIENTS: '1', RESEND_API_KEY: env.RESEND_API_KEY || 're_apercu' };
  const quoteFiles = b.joinQuote ? [{ filename: 'Devis (numéroté à l’envoi) - SOLAR CAR 37.pdf', content: '' }] : [];
  const base = { q, c, date: b.date, time: b.time, start, end, note: b.note, code: b.code, remise: p.remise || 0, canal: b.canal, files: quoteFiles };
  const hours = Math.max(1, Math.min(24, Math.round(Number(b.hours) || 24)));
  const gift = p.gift?.amount > 0 ? p.gift : null;
  // (the files said above the e-mail: the quote is made in Abby only when it leaves)
  const ribPdf = b.mode === 'virement' ? !!(await db(env, 'setting/get', { key: 'rib-pdf' }).catch(() => ({}))).value?.b64 : false;
  const joins = [ribPdf && 'votre RIB (PDF)', b.joinQuote && `le devis (${(await withKeys(env)).ABBY_API_KEY ? 'fait dans Abby, ' : ''}numéroté à l’envoi)`].filter(Boolean);
  if (b.mode === 'virement') {
    const rib = (await db(env, 'setting/get', { key: 'rib' }).catch(() => ({}))).value || { holder: B.name, iban: 'FR76 •••• (à ajouter dans Connexions)' };
    const until = Math.min(now + Math.max(1, Math.min(5, Number(b.transferDays) || 5)) * 86400000, start);
    await sendTransferAsk(box, { ...base, due: p.due, until, ref: transferRef(b.date, c), rib, ribAttached: ribPdf });
  } else if (b.mode === 'cheque') {
    const by = chequeDeadline(paris(now).date, b.date);
    if (!by) return page('<p style="padding:24px">Ce rendez-vous est trop proche pour un acompte par chèque (il faut au moins un jour ouvré pour le recevoir) : choisissez « Acompte en ligne », ou « Acompte déjà reçu » (chèque) si le client le dépose à l’atelier.</p>');
    const { until, cancelAt } = chequeTimes(by, b.date, now);
    await sendChequeAsk(box, { ...base, due: p.due, until, cancelAt, ref: transferRef(b.date, c) });
  } else if ((b.mode === 'deposit' || b.mode === 'full') && b.payOn) await sendDepositLater(box, { ...base, due: p.due, mode: b.mode, payOn: /^\d{4}-\d{2}-\d{2}$/.test(b.payOn) ? b.payOn : addDays(paris(now).date, 1), gift });
  else if ((b.mode === 'deposit' || b.mode === 'full') && p.due >= 0.5) await sendPaymentLink(box, { ...base, due: p.due, mode: b.mode, url: '#apercu', expires: now + hours * 3600000, gift });
  else await sendBookingMails(box, { ...base, mode: b.mode === 'tpe' && p.due > 0 ? 'tpe' : 'none', paid: Math.round(((b.mode === 'tpe' ? p.due : 0) + (gift?.amount || 0)) * 100) / 100, sessionId: 'apercu', clientMail: true, gift });
  const mail = box.CAPTURE.find((m) => [m.to].flat()[0] === c.email) || box.CAPTURE[0];
  if (!mail) return page('<p style="padding:24px">Aucun e-mail pour ce rendez-vous.</p>');
  return page(`<div style="max-width:640px;margin:16px auto;padding:0 8px"><p style="font:13px Arial,sans-serif;color:#6b675f;margin:0 0 8px">Objet : <b style="color:#111">${esc(mail.subject)}</b></p>${joins.length ? `<p style="font:13px Arial,sans-serif;color:#6b675f;margin:0 0 8px">Pièces jointes : ${esc(joins.join(', '))}.</p>` : ''}</div>${String(mail.html).replace(/^[^]*?<body[^>]*>/i, '').replace(/<\/body>[^]*$/i, '')}`);
}

async function bookingPrice(env, b, now) {
  let q = withExtra(quote(b.config), b.extra);
  if (q.error) return { error: q.error === 'Prestation à choisir' ? '' : q.error };
  let codeNote = '';
  let codeOf = null;
  let off = 0;
  // a member of SOLAR CAR Premium, no code typed: the card applies by itself (as when it is created)
  const auto = !b.code && !b.noPremium && b.customer?.email ? (await db(env, 'member/of', { email: b.customer.email, now }).catch(() => ({}))).member : null;
  if (b.code || auto?.active) {
    const r = await checkCode(env, b.code || auto.number, now).catch(() => ({ ok: false, error: 'Code à vérifier' }));
    off = r.ok && r.kind !== 'cadeau' ? discountFor(q, r) : 0;
    // (its name, for the quote written with the appointment)
    if (r.ok && r.kind !== 'cadeau' && off) codeOf = { code: r.code, label: r.kind === 'premium' ? `Carte Premium (${r.code})` : r.kind === 'apport' ? `Code ${r.code} (${r.partner})` : `Code ${r.code}` };
    codeNote = r.ok ? (r.kind === 'cadeau' ? 'Carte cadeau : elle se déduit sur la page du RDV, une fois créé' : r.kind === 'premium' ? `Membre Premium${auto ? ` (${r.code})` : ''} : −${eur(off)}` : r.kind === 'apport' && off ? `Client envoyé par ${r.partner} (code ${r.code}) : −${eur(off)}` : off ? `Code ${r.code} : −${eur(off)}` : `Le code ${r.code} ne s’applique pas à ces prestations`) : r.error;
  }
  // the workshop's own discount, on what the code leaves (worker.js, atelierBooking: the same sums)
  const remise = manualDiscount(q.total - off, b.remise?.type, b.remise?.value);
  if (off + remise) q = withDiscount(q, Math.round((off + remise) * 100) / 100);
  let due = b.mode === 'none' ? 0 : b.mode === 'full' ? q.total : b.mode === 'tpe' ? tpeAmount(b.tpe, q) : b.deposit > 0 ? Math.min(q.total, Math.round(b.deposit * 100) / 100) : b.depositPct > 0 ? Math.round(q.total * b.depositPct) / 100 : q.deposit;
  // the client's gift card (9 December 2026): taken off as worker.js atelierBooking does — online,
  // on what is due now first (all of it covered: confirmed at once); else spent with the booking
  let gift = null;
  let giftNote = '';
  if (b.gift) {
    const g = await checkCode(env, b.gift, now).catch(() => ({ ok: false, error: 'Carte à vérifier' }));
    if (g.ok && g.kind === 'cadeau') gift = { code: g.code, amount: Math.round(Math.min(g.balance, q.total) * 100) / 100 };
    else giftNote = g.ok ? `${referralCode(b.gift)} n’est pas une carte cadeau.` : g.error || 'Carte cadeau à vérifier.';
  }
  const r2 = (n) => Math.round(n * 100) / 100;
  if (gift) {
    if (b.mode === 'deposit' || b.mode === 'full') {
      const rest = r2(Math.max(0, due - gift.amount));
      due = rest < 0.5 ? 0 : rest;
    } else gift.amount = r2(Math.min(gift.amount, q.total - due));
  }
  const left = r2(Math.max(0, q.total - due - (gift?.amount || 0)));
  return { items: q.items.map((i) => ({ label: i.label, detail: i.detail, price: i.price, minutes: i.minutes })), total: q.total, minutes: q.minutes, duration: formatDuration(q.minutes), deposit: q.deposit, due, chosen: b.mode === 'deposit' && (b.deposit > 0 || b.depositPct > 0), discount: q.discount || 0, codeNote, codeOff: off, codeOf, remise, gift, giftNote, left };
}

/** the quote written by itself for an appointment taken without one (10 December 2026): its
 *  lines, its discounts, its deposit and its gift card as the appointment has them (no booking
 *  button: the appointment is taken). Saved in « Devis », linked to the appointment's link */
function autoDevis(b, p) {
  if (!p || p.error || !p.items?.length) return null;
  const r2 = (n) => Math.round(n * 100) / 100;
  const pro = !!b.customer.company;
  const dep =
    b.mode === 'none' ? { acompteType: 'percent', acompte: 0 }
    : b.mode === 'full' ? { acompteType: 'percent', acompte: 100 }
    : b.mode === 'tpe' ? { acompteType: 'amount', acompte: r2(p.due || 0) }
    : b.deposit > 0 ? { acompteType: 'amount', acompte: r2(b.deposit) }
    : b.depositPct > 0 ? { acompteType: 'percent', acompte: b.depositPct }
    : { acompteType: 'percent', acompte: '' };
  return {
    atelier: true,
    auto: true,
    accept: false,
    vehicle: b.customer.vehicle || '',
    plate: String(b.customer.plate || '').toUpperCase().slice(0, 20),
    kind: pro ? 'pro' : 'part',
    company: pro ? String(b.customer.company).slice(0, 120) : '',
    lines: p.items.map((i) => ({ preset: '', label: String(i.label || '').slice(0, 120), detail: String(i.detail || '').slice(0, 200), qty: 1, unit: r2(Number(i.price) || 0), minutes: Number(i.minutes) || 0 })),
    remiseType: 'amount',
    remise: p.remise > 0 ? r2(p.remise) : '',
    ...(p.codeOf ? { code: p.codeOf.code, codeOff: r2(p.codeOff), codeLabel: p.codeOf.label } : {}),
    ...(p.gift?.amount > 0 ? { gift: p.gift.code, giftAmount: r2(p.gift.amount), giftLabel: 'Carte cadeau' } : {}),
    ...dep,
    minutes: p.minutes || '',
    note: '',
  };
}
/** written and linked once the appointment is taken, from its prices worked out before (its gift
 *  card held since); never in the way of the appointment */
async function bookingDevis(env, linkId, b, p, now) {
  try {
    const devis = autoDevis(b, p);
    if (!linkId || !devis) return null;
    return await db(env, 'link/devis', { id: linkId, devis, services: p.items.map((i) => i.label).join(' + '), now });
  } catch (err) {
    console.error('[rdv] devis automatique', err?.message || err);
    return null;
  }
}

/** the word for the client, drafted from the form (the workshop changes it as it likes): the car,
 *  the services, the date, the price, what to pay now and what is left */
function draftNote(b, p, now = Date.now()) {
  if (!p || p.error || !p.items?.length) return '';
  const low = (t) => t.charAt(0).toLowerCase() + t.slice(1);
  const what = p.items.map((i) => {
    const [a, ...rest] = i.label.split(' — ');
    return rest.length ? `${low(a)} (${low(rest.join(' — '))})` : low(a);
  });
  const list = what.length > 1 ? `${what.slice(0, -1).join(', ')} et ${what.at(-1)}` : what[0];
  const when = /^\d{4}-\d{2}-\d{2}$/.test(b.date) && /^\d{2}:\d{2}$/.test(b.time) ? `le ${dayLabel(b.date, { weekday: 'long', day: 'numeric', month: 'long' })} à ${hour(b.time)}` : '';
  const car = b.customer.vehicle ? `votre ${b.customer.vehicle}` : 'votre véhicule';
  const left = p.left ?? Math.round((p.total - p.due) * 100) / 100;
  const card = p.gift?.amount > 0 ? p.gift.amount : 0;
  const later = /^\d{4}-\d{2}-\d{2}$/.test(b.payOn || '') ? dayLabel(b.payOn, { weekday: 'long', day: 'numeric', month: 'long' }) : '';
  const pay = later
    ? `Votre créneau est bien réservé. Comme convenu, le lien de l’acompte (${eur(p.due)}) vous sera envoyé par e-mail le ${later} : il sera à régler sous 24 h pour confirmer le rendez-vous ; le reste, ${eur(left)}, se règle à l’atelier le jour du rendez-vous.`
    : card && (b.mode === 'deposit' || b.mode === 'full') && !(p.due > 0)
      ? `Votre carte cadeau règle ${b.mode === 'full' ? 'le tout' : 'l’acompte'} : votre rendez-vous est confirmé.${left > 0 ? ` Le reste, ${eur(left)}, se règle à l’atelier le jour du rendez-vous.` : ''}`
    : b.mode === 'cheque'
      ? (() => {
          const by = /^\d{4}-\d{2}-\d{2}$/.test(b.date || '') ? chequeDeadline(paris(now).date, b.date) : null;
          return `Pour confirmer ce rendez-vous, il vous suffit de nous faire parvenir un chèque d’acompte de ${eur(p.due)}, à l’ordre de ${CHEQUE.payee}${by ? `, au plus tard le ${dayLabel(by, { weekday: 'long', day: 'numeric', month: 'long' })}` : ''} : par courrier à l’adresse ci-dessous, ou en le déposant à l’atelier. Je vous confirme le rendez-vous dès réception ; sans chèque à cette date, le rendez-vous sera annulé automatiquement. Le reste, ${eur(left)}, se règle à l’atelier le jour du rendez-vous.`;
        })()
    : b.mode === 'virement'
      ? `Pour confirmer ce rendez-vous, il vous suffit de régler l’acompte de ${eur(p.due)} par virement (les coordonnées sont ci-dessous, avec la référence à indiquer) : je vous confirme le rendez-vous dès réception. Le reste, ${eur(left)}, se règle à l’atelier le jour du rendez-vous.`
    : b.mode === 'none'
      ? card ? (left > 0 ? `Le reste, ${eur(left)}, se règle à l’atelier le jour du rendez-vous.` : 'Votre carte cadeau règle tout : rien à payer à l’atelier.') : 'Le règlement se fait à l’atelier, le jour du rendez-vous.'
      : b.mode === 'tpe'
        ? `Votre acompte de ${eur(p.due)} est bien réglé : votre rendez-vous est confirmé.${left > 0 ? ` Le reste, ${eur(left)}, se règle à l’atelier le jour du rendez-vous.` : ''}`
      : b.mode === 'full'
        ? `Pour confirmer ce rendez-vous, il vous suffit de régler les ${eur(p.due)} avec le bouton ci-dessous.`
        : `Pour confirmer ce rendez-vous, il vous suffit de régler l’acompte de ${eur(p.due)} avec le bouton ci-dessous ; le reste, ${eur(left)}, se règle à l’atelier le jour du rendez-vous.`;
  const shade = p.items.some((i) => /teint|pare-brise/i.test(i.label)) ? '\n\nLa teinte se choisit ensemble à l’atelier, le jour du rendez-vous.' : '';
  // (the same words whatever the way it was taken)
  const opening = b.replace ? `Voici votre rendez-vous corrigé : ${when ? `${when.replace(/^le /, 'le ')}` : ''}`.replace(/ : $/, '') : `Comme convenu, ${when ? `je vous réserve ${when}` : 'voici votre rendez-vous'}`;
  const again = b.replace && (b.mode === 'deposit' || b.mode === 'full') && p.due > 0 && !later ? '\n\nLe lien de paiement envoyé précédemment n’est plus valable : merci d’utiliser celui de cet e-mail.' : '';
  const cardLine = card ? ` Votre carte cadeau de ${eur(card)} est déduite : il reste ${eur(Math.round((p.total - card) * 100) / 100)}.` : '';
  return `Bonjour ${b.customer.firstName || ''},\n\n${opening} pour ${car} : ${list}, soit ${eur(p.total)} au total${p.discount ? ` (remise de ${eur(p.discount)} comprise)` : ''}.${cardLine}\n\n${pay}${again}${shade}\n\nÀ très vite,\n${(B.owner || '').split(' ')[0]}`;
}

/** the lengths of a service typed at the workshop: every quarter of an hour, up to 10 h */
// (up to 80 h: a big job, 28 November 2026)
const DURATIONS = [...Array.from({ length: 32 }, (_, k) => (k + 1) * 15), 540, 600, 660, 720, 780, 840, 900, 960, 1080, 1200, 1440, 1680, 1920, 2160, 2400, 2700, 3000, 3300, 3600, 3900, 4200, 4500, 4800];
/** a length as chosen: the time it takes at the workshop (« 16 h »: two days of blocks) */
const durationLabel = (m) => (m === 480 ? '8 h (1 journée)' : formatDuration(m));
function recapHtml(p, mode, b = {}, now = Date.now()) {
  if (!p || p.error || !p.items?.length) return `<p class="empty">${esc(p?.error || 'Choisissez les prestations : le total s’affiche ici.')}</p>`;
  return `<ul class="recap">${p.items.map((i) => `<li><span>${esc(i.label)}${i.detail ? `<small>${esc(i.detail)}</small>` : ''}</span><b>${eur(i.price)}</b></li>`).join('')}</ul>
${p.codeNote ? `<p class="dim" style="margin:8px 0 0">${esc(p.codeNote)}</p>` : ''}${p.remise ? `<ul class="recap"><li><span>Remise</span><b>−${eur(p.remise)}</b></li></ul>` : ''}
<div class="recap__tot"><span>Total · ${esc(p.duration)}</span><b>${eur(p.total)}</b></div>${
    p.gift?.amount > 0 ? `<div class="recap__due"><span>Carte cadeau <span class="code">${esc(p.gift.code)}</span></span><b>−${eur(p.gift.amount)}</b></div><div class="recap__tot"><span>Reste à payer</span><b>${eur(r2m(p.total - p.gift.amount))}</b></div>` : p.giftNote ? `<p class="msg msg--err" style="margin:8px 0">${esc(p.giftNote)}</p>` : ''
  }
<div class="recap__due"><span>${mode === 'none' ? 'Réglé sur place' : mode === 'virement' ? 'Acompte par virement' : mode === 'cheque' ? 'Acompte par chèque' : mode === 'full' ? 'À payer en ligne' : mode === 'tpe' ? (b.tpeHow && b.tpeHow !== 'tpe' ? `Acompte déjà reçu (${PAID_HOW[b.tpeHow] || ''})` : 'Acompte réglé au TPE') : `${b.payOn ? 'Acompte programmé' : 'Acompte en ligne'} (${b.depositPct > 0 ? `${String(b.depositPct).replace('.', ',')} %` : p.chosen ? 'montant choisi' : `${Math.round(R.depositRate * 100)} %`})`}</span><b>${mode === 'none' ? '—' : eur(p.due)}</b></div>${p.gift?.amount > 0 ? `<div class="recap__due"><span>À régler à l’atelier</span><b>${eur(p.left)}</b></div>` : ''}${mode === 'cheque' ? chequeRecap(b, now) : ''}`;
}
/** under the recap of a deposit by cheque: the day it must have arrived, or the appointment too near */
function chequeRecap(b, now) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date || '')) return '<p class="hint" style="margin:8px 0 0">Chèque à recevoir sous 10 jours ouvrés (jamais après la veille du RDV) : la date s’affiche ici une fois le créneau choisi.</p>';
  const by = chequeDeadline(paris(now).date, b.date);
  if (!by) return '<p class="msg msg--err" style="margin:8px 0 0">RDV trop proche pour un chèque : choisissez « Acompte en ligne », ou « Acompte déjà reçu » (chèque) si le client le dépose à l’atelier.</p>';
  const { cancelAt } = chequeTimes(by, b.date, now);
  const near = by < chequeDeadline(paris(now).date, '9999-12-31');
  return `<p class="${near ? 'msg msg--warn' : 'hint'}" style="margin:8px 0 0">Chèque à recevoir au plus tard le <b>${esc(dayLabel(by, { weekday: 'long', day: 'numeric', month: 'long' }))}</b>${near ? ' (la veille du RDV : par la poste, c’est court, le client peut le déposer à l’atelier)' : ''}. Sinon, le RDV s’annule tout seul le ${esc(whenWords(cancelAt))}.</p>`;
}
const r2m = (n) => Math.round(n * 100) / 100;
/** the client's active gift cards under « Carte cadeau » (9 December 2026): one touch fills it in */
const chipOn = (on) => (on ? ' is-on" aria-pressed="true' : '" aria-pressed="false');
const cardChips = (cards, cur = '') =>
  cards?.length
    ? `<p class="hint" style="margin:6px 0 4px">Ses cartes actives (touchez pour l’utiliser) :</p>${cards.map((c) => `<button type="button" class="slot${chipOn(String(cur).toUpperCase() === c.code)}" data-card="${esc(c.code)}">${esc(c.code)} · ${eur(c.balance)}</button>`).join('')}`
    : '';
/** the promotion codes going on under « Code promo » (10 December 2026): one touch fills it in */
const codeChips = (promos, cur = '') =>
  promos?.length
    ? `<p class="hint" style="margin:6px 0 4px">Codes en cours (touchez pour l’appliquer) :</p>${promos.map((p) => `<button type="button" class="slot${chipOn(String(cur).toUpperCase() === p.code)}" data-code="${esc(p.code)}">${esc(p.code)} · ${p.percent ? `−${String(p.percent).replace('.', ',')} %` : `−${eur(p.amount)}`}${p.services ? ` <small>(${esc(String(p.services).split(',').map((x) => codeServices.find((c) => c.id === x)?.label.split(' (')[0] || x).join(', '))})</small>` : ''}</button>`).join('')}`
    : '';

async function bookingForm(env, url, now, values = null, error = '') {
  const f = values || new URLSearchParams();
  // (« Acompte par virement »: the RIB to give; « Joindre le devis »: made in Abby when it is connected)
  const [rib, abbyOn] = await Promise.all([db(env, 'setting/get', { key: 'rib' }).then((r) => r.value).catch(() => null), withKeys(env).then((k) => !!k.ABBY_API_KEY).catch(() => false)]);
  const v = (k, d = '') => esc(f.get(k) ?? d);
  // from a client's card: the client filled in
  if (!values && url.searchParams.get('pro')) {
    const p = (await db(env, 'pro/get', { id: Number(url.searchParams.get('pro')) })).pro;
    if (p) {
      // its own code at −10 % (formula Revente); none for a partner with the formula Apporteur only
      const code = !hasPlan(p, 'revente') ? '' : p.code || (await db(env, 'pro/code', { id: p.id })).code || '';
      const [first, ...rest] = String(p.contact || '').split(' ');
      for (const [k, x] of [['type', 'pro'], ['societe', p.name], ['prenom', first || ''], ['nom', rest.join(' ')], ['tel', p.phone], ['email', p.email], ['code', code]]) f.set(k, x || '');
    }
  }
  if (!values && url.searchParams.get('client')) {
    const c = (await db(env, 'client/get', { id: Number(url.searchParams.get('client')) })).client;
    if (c) {
      const car = splitCar((c.vehicles || '').split(' · ')[0]);
      for (const [k, x] of [['prenom', c.first], ['nom', c.last], ['tel', c.phone], ['email', c.email], ['marque', car.make], ['modele', car.model], ['annee', car.year], ['plaque', c.plate]]) f.set(k, x || '');
    }
  }
  // (the client's active gift cards, shown under « Carte cadeau »: one touch fills it in) — read
  // further down, once the form is filled (from a client card, a quote, or sent back)
  let clientCards = [];
  // from a quote: its number kept with the link (the quote follows: link sent, then validated), and
  // what it says (28 November 2026): the client, the car, its lines with their price, its time on
  // the first line, its discount — the appointment blocked without typing it all again
  if (!values && /^\d+$/.test(url.searchParams.get('devis') || '')) {
    f.set('devis', url.searchParams.get('devis'));
    const { quote: rq } = await db(env, 'quote/get', { id: Number(url.searchParams.get('devis')) }).catch(() => ({}));
    const dv = jsonOf(rq?.devis, null);
    const d0 = dv?.lines?.length ? dv : dv?.prev?.lines?.length ? { ...dv.prev, vehicle: dv.vehicle || dv.prev.vehicle } : null;
    if (rq) {
      for (const [k, x] of [['prenom', rq.first], ['nom', rq.last], ['tel', rq.phone], ['email', rq.email]]) if (!f.get(k) && x) f.set(k, x);
      const car = splitCar(d0?.vehicle || dv?.vehicle || rq.vehicle || '');
      for (const [k, x] of [['marque', car.make], ['modele', car.model], ['annee', car.year], ['plaque', dv?.plate || '']]) if (x) f.set(k, x);
      if (dv?.kind === 'pro' && dv.company) for (const [k, x] of [['type', 'pro'], ['societe', dv.company]]) f.set(k, x);
    }
    if (d0) {
      const total = devisMinutes(d0) || 60;
      const rows = d0.lines.map((l) => ({ label: String(l.label || '').slice(0, 80), price: Math.round((Number(l.qty) || 1) * (Number(l.unit) || 0) * 100) / 100 }));
      // (6 lines at most here: the rest gathered on the last one)
      const kept = rows.length > EXTRA_ROWS ? [...rows.slice(0, EXTRA_ROWS - 1), { label: 'Autres prestations du devis', price: Math.round(rows.slice(EXTRA_ROWS - 1).reduce((a, x) => a + x.price, 0) * 100) / 100 }] : rows;
      for (const k of ['x_preset', 'x_label', 'x_prix', 'x_min']) f.delete(k);
      kept.forEach((x, i) => {
        f.append('x_preset', '');
        f.append('x_label', x.label);
        f.append('x_prix', String(x.price).replace('.', ','));
        f.append('x_min', i ? '0' : String(total));
      });
      const sums = devisSums(d0);
      // its promotion code, when still on (16 December 2026): the code itself, the workshop's own
      // discount beside it; else the whole discount, in euros, as the quote says
      const code = d0.code && sums.codeOff > 0 ? await checkCode(env, d0.code, now).catch(() => null) : null;
      const codeOn = !!(code?.ok && code.kind !== 'cadeau');
      if (codeOn) f.set('code', d0.code);
      const off = codeOn ? sums.remiseOff : sums.off;
      if (off > 0) {
        f.set('remise_type', 'amount');
        f.set('remise', String(off).replace('.', ','));
      }
      // its gift card: spent with the appointment
      if (d0.gift && sums.gift > 0) f.set('carte', d0.gift);
      // its deposit, when chosen apart from the 30 %
      if (String(d0.acompte ?? '').trim() !== '') {
        f.set('acompte_choix', 'montant');
        f.set('acompte_unite', d0.acompteType === 'amount' ? 'amount' : 'percent');
        f.set('acompte', String(d0.acompte).trim());
      }
      // its day, when set with the client (« Devis + RDV fixé »), not past
      if (d0.rdvDate && d0.rdvTime && d0.rdvDate >= paris(now).date) {
        f.set('date', d0.rdvDate);
        f.set('heure', d0.rdvTime);
      }
      f.set('from_quote', d0.number || dv?.number || '');
      f.set('from_quote_total', String(sums.total));
    }
  }
  // from an appointment waiting for its payment (« Modifier le rendez-vous », 10 December 2026): all
  // it was, written again — the client, the services and their prices, the day, the payment, the
  // gift card, the code or the discount as Stripe keeps them
  if (!values && /^\d+$/.test(url.searchParams.get('remplace') || '')) {
    const { link: l } = await db(env, 'link/get', { id: Number(url.searchParams.get('remplace')) }).catch(() => ({}));
    if (l && ['attente', 'planifie'].includes(l.status)) {
      const s0 = /^cs_/.test(l.session) ? await getSession(env, l.session).catch(() => null) : null;
      const m = s0?.metadata || {};
      f.set('remplace', String(l.id));
      if (l.request) f.set('devis', String(l.request));
      for (const [k, x] of [['prenom', l.first], ['nom', l.last], ['tel', l.phone], ['email', l.email]]) if (x) f.set(k, x);
      const car = splitCar(l.vehicle || '');
      for (const [k, x] of [['marque', car.make], ['modele', car.model], ['annee', car.year]]) if (x) f.set(k, x);
      if (l.company) for (const [k, x] of [['type', 'pro'], ['societe', l.company]]) f.set(k, x);
      if (l.canal) f.set('canal', l.canal);
      for (const k of ['x_preset', 'x_label', 'x_prix', 'x_min']) f.delete(k);
      const items = itemsOf(l).slice(0, EXTRA_ROWS);
      items.forEach((i, n) => {
        f.append('x_preset', '');
        f.append('x_label', String(i.label || '').slice(0, 80));
        f.append('x_prix', String(Number(i.price) || 0).replace('.', ','));
        f.append('x_min', n ? '0' : String(Number(l.minutes) || 60));
      });
      f.set('date', l.date);
      f.set('heure', l.time);
      if (l.status === 'planifie') {
        f.set('mode', 'plustard');
        if (l.send_on) f.set('lien_le', l.send_on);
      } else f.set('mode', l.mode === 'full' ? 'full' : 'deposit');
      if (m.code) f.set('code', m.code);
      if (Number(m.remise) > 0) {
        f.set('remise_type', 'amount');
        f.set('remise', String(m.remise).replace('.', ','));
      }
      if (l.gift) f.set('carte', l.gift);
      // (a deposit chosen apart from the 30 %: written again)
      const dep = Math.round(((Number(l.due) || 0) + (Number(l.gift_amount) || 0)) * 100) / 100;
      if (l.mode === 'deposit' && Math.abs(dep - Math.round(l.total * R.depositRate * 100) / 100) > 0.02 && dep < l.total) {
        f.set('acompte_choix', 'montant');
        f.set('acompte_unite', 'amount');
        f.set('acompte', String(dep).replace('.', ','));
      }
    }
  }
  // from an empty hour of the office screen: its day and its hour
  if (!values && ymd(url.searchParams.get('date'))) f.set('date', url.searchParams.get('date'));
  if (!values && /^\d{2}:\d{2}$/.test(url.searchParams.get('heure') || '')) f.set('heure', url.searchParams.get('heure'));
  const devis = /^\d+$/.test(f.get('devis') || '') ? f.get('devis') : '';
  const opt = (list, cur, empty) => `${empty ? `<option value="">${esc(empty)}</option>` : ''}${list.map(([id, label]) => `<option value="${esc(id)}"${String(cur) === String(id) ? ' selected' : ''}>${esc(label)}</option>`).join('')}`;
  const cat = f.get('vt_vehicule') || 'citadine';
  const vehicleCat = bookableVehicles.find((x) => x.id === cat)?.cat || 'citadine';
  const field = (n, label, attrs = '', d = '') => `<div><label for="r-${n}">${label}</label><input id="r-${n}" name="${n}" value="${v(n, d)}" ${attrs}></div>`;
  const extras = Array.from({ length: EXTRA_ROWS }, (_, i) => {
    const pre = f.getAll('x_preset')[i] || '';
    const filled = pre || f.getAll('x_label')[i] || f.getAll('x_prix')[i];
    return `<div class="xrow"${i && !filled ? ' data-xhidden' : ''}><select name="x_preset" aria-label="Prestation ${i + 1}" data-preset>${opt(atelierExtras.map((x) => [x.id, x.label || 'Autre (à écrire)']), pre, '— Autre prestation —')}</select><input name="x_label" placeholder="Libellé" value="${esc(f.getAll('x_label')[i] || '')}" aria-label="Libellé"><input name="x_prix" inputmode="decimal" placeholder="Prix €" value="${esc(f.getAll('x_prix')[i] || '')}" aria-label="Prix en euros"><select name="x_min" aria-label="Durée de la prestation">${opt([['0', 'Sans durée'], ...[...new Set([...DURATIONS, Number(f.getAll('x_min')[i]) || 0])].filter((m) => m > 0).sort((a, b) => a - b).map((m) => [m, durationLabel(m)])], f.getAll('x_min')[i] || '', 'Durée')}</select></div>`;
  }).join('');
  const b = values ? bookingOf(values) : null;
  const price = b ? await bookingPrice(env, b, now) : null;
  if (f.get('email')) clientCards = (await db(env, 'client/cards', { email: f.get('email') }).catch(() => ({ cards: [] }))).cards;
  // the promotion codes going on (the members' ones apply by themselves: not offered)
  const livePromos = ((await db(env, 'codes/list').catch(() => ({}))).promos || []).filter((p) => p.active && !p.members && p.starts <= now && p.expires >= now && !(p.max_uses > 0 && p.uses >= p.max_uses));
  const today = paris(now).date;
  const body = `<a class="crumb" href="/atelier/rdv">${ico('back')} Rendez-vous</a>
<h1>Nouveau <em>rendez-vous</em></h1><p class="lead">Le client reçoit le récapitulatif et, s’il y a un acompte, le lien de paiement : le RDV se confirme tout seul quand il a payé. Pas de prestation (une discussion, un projet) ? <a href="/atelier/rencontre${url.searchParams.get('date') ? `?date=${esc(url.searchParams.get('date'))}${url.searchParams.get('heure') ? `&amp;heure=${esc(url.searchParams.get('heure'))}` : ''}` : ''}">RDV sans prestation</a>.</p>
${devis ? `<p class="msg msg--link">${ico('send')} ${devis && !values && !f.get('remplace') ? `Prérempli d’après le <a href="/atelier/devis/${esc(devis)}">devis n°${esc(devis)}</a>${f.get('from_quote') ? ` (${esc(f.get('from_quote'))}${f.get('from_quote_total') ? `, ${eur(Number(f.get('from_quote_total')))}` : ''})` : ''} : le client, la voiture, les prestations et leurs prix, la durée, la remise${f.get('code') ? ', le code promo' : ''}${f.get('carte') ? ', la carte cadeau' : ''}. Choisissez ${f.get('date') ? 'le paiement (le jour convenu est repris)' : 'le jour, l’heure et le paiement'}, puis envoyez : le devis passera en « ${esc(QUOTE_STATUS.lien)} », puis en « ${esc(QUOTE_STATUS.valide)} » quand le client aura payé.` : `Pour le <a href="/atelier/devis/${esc(devis)}">devis n°${esc(devis)}</a> : il passera en « ${esc(QUOTE_STATUS.lien)} », puis en « ${esc(QUOTE_STATUS.valide)} » quand le client aura payé.`}</p>` : ''}${error ? `<p class="msg msg--err" role="alert">${esc(error)}</p>` : ''}
<form method="post" action="/atelier/rdv/nouveau" id="rdv" class="rdvgrid" novalidate data-presets="${esc(JSON.stringify(Object.fromEntries(atelierExtras.map((x) => [x.id, { label: x.label, price: x.price, minutes: x.minutes }]))))}" data-prices="${esc(JSON.stringify(Object.fromEntries(bookableVehicles.map((x) => [x.id, Object.fromEntries(tintFormulas.map((t) => [t.id, t.price(x.cat)]))]))))}" data-minutes="${price?.minutes || 0}">
${devis ? `<input type="hidden" name="devis" value="${esc(devis)}">` : ''}${/^\d+$/.test(f.get('remplace') || '') ? `<input type="hidden" name="remplace" value="${esc(f.get('remplace'))}"><p class="msg msg--warn" style="grid-column:1/-1">${ico('cal')} Vous modifiez un rendez-vous déjà envoyé : à l’envoi, son lien de paiement est annulé (le créneau et la carte cadeau sont repris) et le client reçoit le rendez-vous corrigé avec un nouveau lien.</p>` : ''}<div>
<p class="seg__q">Rendez-vous pris…</p>
<div class="canalpick" role="radiogroup" aria-label="Rendez-vous pris">${[
    ['seg--3', [['telephone', 'Téléphone', 'le client a appelé', 'phone'], ['mail', 'E-mail', 'le client a écrit', 'mail'], ['atelier', 'Atelier', 'le client est passé', 'home']]],
    ['seg--4 seg--net', [['instagram', 'Instagram', 'message, story', 'insta'], ['facebook', 'Facebook', 'Messenger', 'fb'], ['tiktok', 'TikTok', 'message, vidéo', 'tiktok'], ['autre', 'Autre', 'à préciser', 'dots']]],
  ]
    .map(([cls, list]) => `<div class="seg ${cls}">${list.map(([id, label, hint, icon]) => `<label><input type="radio" name="canal" value="${id}" required${f.get('canal') === id ? ' checked' : ''}><span><b>${ico(icon)} ${label}</b><small>${hint}</small></span></label>`).join('')}</div>`)
    .join('')}<div class="canal-autre">${field('canal_autre', 'Lequel ? (facultatif)', 'placeholder="Snapchat, bouche-à-oreille…" autocomplete="off" maxlength="60"')}</div></div>
<section class="card" id="rdv-client"><h2>${ico('user')} Client</h2>
<div class="clientpick" data-clientpick-box><label for="r-find">Client existant</label><div class="pickbox"><input id="r-find" data-clientpick placeholder="Nom, téléphone, e-mail ou plaque…" autocomplete="off" enterkeyhint="search">${ico('search')}</div><div class="pickres" data-pickres></div><p class="hint" style="margin:6px 0 14px">Tapez deux lettres : touchez le client, sa fiche se remplit (et ses véhicules). Sinon, remplissez un nouveau client ci-dessous. <a href="/atelier/clients">Fichier clients</a></p></div>
${kindBox(f.get('type') === 'pro' ? 'pro' : 'part', field, false).replace('Le devis est pour…', 'Le rendez-vous est pour…').replace('à sa société (SIRET)', 'facturé à sa société')}
<div class="row">${field('prenom', 'Prénom', 'autocomplete="off" required')}${field('nom', 'Nom', 'autocomplete="off"')}</div>
<div class="row">${field('tel', 'Téléphone', 'type="tel" inputmode="tel" autocomplete="off"')}${field('email', 'E-mail (pour le lien de paiement)', 'type="email" inputmode="email" autocomplete="off"')}</div>
<div class="row">${field('marque', 'Marque', 'placeholder="ex. Peugeot" autocomplete="off"')}${field('modele', 'Modèle', 'placeholder="ex. 3008" autocomplete="off"', f.get('vehicule') || '')}</div>
<div class="row">${field('annee', 'Année (facultatif)', 'inputmode="numeric" maxlength="4" placeholder="2021"')}${field('plaque', 'Immatriculation (facultatif)', 'autocomplete="off" style="text-transform:uppercase"')}</div></section>

<section class="card"><h2>${ico('bolt')} Prestations</h2>
<h3>Vitres teintées</h3>
<p class="dim" style="margin:-4px 0 10px">${esc(tintOnQuote.join(', '))} : forfait spécifique, à mettre en « Autre prestation » avec le prix convenu.</p>
<div class="row"><div><label for="r-vt_vehicule">Catégorie du véhicule</label><select id="r-vt_vehicule" name="vt_vehicule">${opt(bookableVehicles.map((x) => [x.id, `${x.label} — ${(x.models || [x.example]).join(', ')}`]), cat)}</select></div>
<div><label for="r-vt_formule">Formule</label><select id="r-vt_formule" name="vt_formule">${opt(tintFormulas.map((x) => [x.id, `${x.label} · ${eur(x.price(vehicleCat))}`]), f.get('vt_formule') || '', '— Pas de vitres —')}</select></div></div>
<div class="row rwrow"><div><label for="r-vt_lunette">Lunette arrière (Tesla Model 3)</label><select id="r-vt_lunette" name="vt_lunette">${opt(rearWindows.map((x) => [x.id, `${x.label} · ${x.extra ? `+${eur(x.extra)}` : 'inclus'}`]), f.get('vt_lunette') || 'mi')}</select></div><div></div></div>
<div class="row"><div><label for="r-pb_film">Pare-brise</label><select id="r-pb_film" name="pb_film">${opt(tint.windshield.films.map((x) => [x.id, `${x.label} · ${eur(x.price)}`]), f.get('pb_film') || '', '— Pas de pare-brise —')}</select></div>
<div class="pbcolor"><label for="r-pb_couleur">Couleur du film irisé</label><select id="r-pb_couleur" name="pb_couleur">${opt(tint.windshield.colors.map((x) => [x.id, x.label]), f.get('pb_couleur') || '')}</select></div></div>
<h3>Feux teintés (vinyle fumé)</h3>
<div><select name="feux" aria-label="Feux teintés">${opt(lightsBooking.pairs.map((x) => [x.id, `${x.label} · ${eur(lightsBooking.material.perPair.max * x.count)}`]), f.get('feux') || '', '— Pas de feux —')}</select></div>
<h3>Autres prestations</h3>
<p class="dim" style="margin:-4px 0 10px">Choisissez dans la liste (prix et durée se remplissent, modifiables) ou écrivez la vôtre. Les prestations sur devis : tapez le prix convenu. La durée, c’est le temps de travail à l’atelier : elle remplit l’agenda à la suite (8 h – 12 h, 13 h – 17 h, puis les jours suivants).</p>
<div class="xhead" aria-hidden="true"><span>Prestation</span><span>Libellé</span><span>Prix</span><span>Durée</span></div>
${extras}<button type="button" class="ghost small" data-addrow>${ico('plus')} Ajouter une prestation</button></section>

<section class="card slotbox"><h2>${ico('cal')} Créneau</h2>
<div class="seg seg--3 seg--mode" role="radiogroup" aria-label="Choix du créneau">${[['agenda', 'Créneaux libres', 'de l’agenda, comme sur le site'], ['libre', 'Date et heure', 'vous tapez le créneau'], ['blocs', 'Blocs au choix', 'gros chantier : vous répartissez les heures']].map(([id, label, hint]) => `<label><input type="radio" name="creneau" value="${id}"${(f.get('creneau') || 'agenda') === id ? ' checked' : ''}><span><b>${label}</b><small>${hint}</small></span></label>`).join('')}</div>
<div id="pick" class="pick" data-today="${today}" aria-live="polite"><p class="dim">Choisissez d’abord les prestations : les créneaux libres dépendent de la durée.</p></div>
<div class="manual"><div class="row"><div><label for="r-date">Date</label><input id="r-date" name="date" type="date" min="${today}" value="${v('date')}" required></div><div><label for="r-heure">Heure</label><input id="r-heure" name="heure" type="time" step="900" value="${v('heure')}" required></div></div>
<div id="slots" class="slots" aria-live="polite"><p class="dim">Choisissez la date : les créneaux libres de vos trois agendas s’affichent ici. Vous pouvez aussi taper l’heure vous-même.</p></div>
<div class="checks"><label><input type="checkbox" name="force" value="1"${f.get('force') ? ' checked' : ''}> Garder ce créneau même s’il chevauche l’agenda</label></div></div>
<div class="blocs" data-blocs><p class="dim" style="margin:0 0 10px">Répartissez les heures du chantier comme vous voulez : chaque bloc s’inscrit dans l’agenda, les trous restent libres pour d’autres clients (ex. 10 h – 12 h puis 13 h – 17 h, et le matin pour un client).</p><div class="blocs__list" data-bloc-list>${(() => {
  const ds = f.getAll('bloc_date');
  const rows = ds.length ? ds.map((d, i) => [d, f.getAll('bloc_de')[i] || '', f.getAll('bloc_a')[i] || '']) : [[f.get('date') || today, '08:00', '12:00'], [f.get('date') || today, '13:00', '17:00']];
  return rows.map(([d, a, z]) => `<div class="bloc"><input type="date" name="bloc_date" value="${esc(d)}" min="${today}" aria-label="Jour du bloc"><input type="time" name="bloc_de" value="${esc(a)}" step="900" aria-label="De"><span aria-hidden="true">→</span><input type="time" name="bloc_a" value="${esc(z)}" step="900" aria-label="À"><button type="button" class="ghost small bloc__x" data-bloc-del aria-label="Retirer ce bloc" title="Retirer ce bloc">${ico('trash')}</button></div>`).join('');
})()}</div><div class="btns" style="margin:10px 0 6px"><button type="button" class="ghost small" data-bloc-add>${ico('plus')} Ajouter un bloc</button><button type="button" class="ghost small" data-bloc-day>${ico('cal')} Ajouter une journée (8 h – 12 h, 13 h – 17 h)</button></div><p class="blocs__sum" data-bloc-sum role="status" aria-live="polite"></p><div class="checks"><label><input type="checkbox" name="force" value="1"> Garder ces blocs même s’ils chevauchent l’agenda</label></div></div></section>

<section class="card"><h2>${ico('card')} Paiement</h2>
<div class="seg seg--pay" role="radiogroup" aria-label="Paiement">${[['deposit', 'Acompte en ligne', 'lien de paiement, tout de suite'], ['virement', 'Acompte par virement', 'RIB par e-mail, confirmé à réception'], ['cheque', 'Acompte par chèque', 'ordre et adresse par e-mail, 10 jours ouvrés'], ['plustard', 'Acompte programmé', 'lien envoyé à une date convenue'], ['full', 'Totalité', 'lien de paiement par e-mail'], ['tpe', 'Acompte déjà reçu', 'CB, virement, espèces, chèque'], ['none', 'Sur place', 'rien avant le RDV']].map(([id, label, hint]) => `<label><input type="radio" name="mode" value="${id}"${(f.get('mode') || 'deposit') === id ? ' checked' : ''}><span><b>${label}</b><small>${hint}</small></span></label>`).join('')}</div>
<div class="depbox"><p class="seg__q">Montant de l’acompte</p><div class="seg seg--2" role="radiogroup" aria-label="Montant de l’acompte">${[['pct', `${Math.round(R.depositRate * 100)} % du total`, price?.deposit ? `soit ${eur(price.deposit)}` : 'calculé tout seul'], ['montant', 'Au choix', 'en % ou en €']].map(([id, label, hint]) => `<label><input type="radio" name="acompte_choix" value="${id}"${(f.get('acompte_choix') || 'pct') === id ? ' checked' : ''}><span><b>${esc(label)}</b><small${id === 'pct' ? ' data-dep30' : ''}>${esc(hint)}</small></span></label>`).join('')}</div>
<div class="depbox__amount"><label for="r-acompte">Acompte demandé</label><div class="remise"><input id="r-acompte" name="acompte" inputmode="decimal" value="${v('acompte')}" placeholder="ex. 50"><select name="acompte_unite" aria-label="Acompte en % ou en €">${opt([['percent', '%'], ['amount', '€']], f.get('acompte_unite') || 'percent')}</select></div></div>
<div class="laterbox"><label for="r-lien">Le lien d’acompte part le (au matin)</label><input id="r-lien" name="lien_le" type="date" min="${addDays(today, 1)}" value="${v('lien_le')}"><p class="hint" style="margin:4px 0 0">Le créneau est bloqué dès maintenant ; le client reçoit un e-mail de réservation, puis le lien ce jour-là, à régler sous 24 h (sinon le RDV est retiré et vous êtes prévenu).</p></div>
<div class="virbox">${rib?.iban ? '' : '<p class="msg msg--warn" style="margin:0 0 10px">Votre RIB n’est pas encore dans l’appli : ajoutez-le dans <a href="/atelier/connexions#rib">Plus → Connexions</a> (titulaire, IBAN, BIC et le PDF), il part dans l’e-mail du client.</p>'}<label for="r-vjours">Virement à recevoir sous</label><select id="r-vjours" name="virement_jours">${opt([5, 4, 3, 2, 1].map((n) => [String(n), `${n} jour${n > 1 ? 's' : ''} (jusqu’au ${dayLabel(addDays(today, n), { weekday: 'short', day: 'numeric', month: 'short' })})`]), f.get('virement_jours') || '5')}</select><p class="hint" style="margin:4px 0 0">Le créneau est réservé tout de suite (« ⏳ Virement attendu » dans l’agenda). Le client reçoit le RDV, l’acompte, votre RIB (et son PDF) avec une référence à indiquer. Dès que le virement arrive : « Virement reçu » sur la fiche du RDV, il reçoit sa confirmation. Pas reçu à temps : une alerte sur l’accueil, rien n’est annulé tout seul.</p></div>
<div class="chqbox"><p class="hint" style="margin:0">Le créneau est réservé tout de suite (« ⏳ Chèque attendu » dans l’agenda). Le client reçoit le RDV, l’acompte, l’ordre (<b>${esc(CHEQUE.payee)}</b>), l’adresse (${esc(CHEQUE.address.slice(1).join(', '))}, ou dépôt à l’atelier) et une référence à noter au dos. Le chèque doit arriver sous <b>10 jours ouvrés</b> (jusqu’au ${esc(dayLabel(chequeDeadline(today, '9999-12-31'), { weekday: 'short', day: 'numeric', month: 'short' }))} pour un RDV pris aujourd’hui ; la veille du RDV s’il est plus tôt). Dès qu’il arrive : « Chèque reçu » sur la fiche du RDV, le client reçoit sa confirmation. Vous êtes prévenu la veille du délai ; pas reçu, le RDV <b>s’annule tout seul</b> le lendemain (le créneau est libéré, le client reçoit un e-mail).</p></div></div>
<div class="row"><div><label for="r-carte">Carte cadeau</label><input id="r-carte" name="carte" value="${v('carte')}" autocomplete="off" style="text-transform:uppercase" placeholder="facultatif : CADEAU-XXXX-XXXX ou bon d’achat"><div class="cardchips" data-cardchips>${cardChips(clientCards, f.get('carte') || '')}</div></div><div><p class="hint" style="margin:24px 0 0">Débitée avec ce RDV : quand le client paie son lien (elle règle l’acompte d’abord), ou tout de suite si rien ne se paie en ligne. Une seule carte ; elle se cumule avec un code promo.</p></div></div>
<div class="row"><div><label for="r-code">Code promo ou parrainage</label><input id="r-code" name="code" value="${v('code')}" autocomplete="off" style="text-transform:uppercase" placeholder="facultatif"><div class="cardchips" data-codechips>${codeChips(livePromos, f.get('code') || '')}</div></div>
<div><label for="r-remise">Remise (cas exceptionnel)</label><div class="remise"><input id="r-remise" name="remise" inputmode="decimal" value="${v('remise')}" placeholder="facultatif"><select name="remise_type" aria-label="Remise en % ou en €">${opt([['percent', '%'], ['amount', '€']], f.get('remise_type') || 'percent')}</select></div></div></div>
<div class="checks" style="margin:-4px 0 12px"><input type="hidden" name="premium" value="0"><label><input type="checkbox" name="premium" value="1"${values && values.has('premium') && !values.getAll('premium').includes('1') ? '' : ' checked'}> Appliquer la carte Premium si le client est membre</label></div><p class="hint" style="margin:-8px 0 14px">Décochez pour ce RDV quand vous lui faites une autre remise : sa remise membre ne s’ajoute pas.</p>
<div class="row"><div class="linkbox"><label for="r-duree">Lien valable</label><select id="r-duree" name="duree">${opt([['2', '2 heures'], ['6', '6 heures'], ['24', '24 heures (le maximum de Stripe)']], f.get('duree') || '24')}</select></div><div class="tpebox"><div class="row"><div><label for="r-tpe">Montant déjà reçu (€)</label><input id="r-tpe" name="tpe" inputmode="decimal" value="${v('tpe')}" placeholder="${price?.deposit ? `vide : 30 %, soit ${eur(price.deposit)}` : 'vide : 30 % du total'}"></div><div><label for="r-tpe_moyen">Reçu par</label><select id="r-tpe_moyen" name="tpe_moyen">${opt(Object.entries(PAID_HOW).map(([k, x]) => [k, x.charAt(0).toUpperCase() + x.slice(1)]), f.get('tpe_moyen') || 'tpe')}</select></div></div><p class="hint" style="margin:-4px 0 0">Plusieurs acomptes (ex. 1 950 € + 774 €) : tapez le total ; il entre dans le livre des recettes avec ce moyen.</p></div></div>
<div class="checks" style="margin:2px 0 12px"><input type="hidden" name="joindre_devis" value="0"><label><input type="checkbox" name="joindre_devis" value="1" data-joinquote${(values && values.has('joindre_devis') ? values.getAll('joindre_devis').includes('1') : ['virement', 'cheque'].includes(f.get('mode') || 'deposit')) ? ' checked' : ''}> Joindre le devis à l’e-mail (${abbyOn ? 'fait et numéroté dans Abby' : 'PDF de l’atelier : Abby n’est pas branché'})</label></div>
<div class="notehead"><label for="r-note">Mot pour le client (en tête de l’e-mail)</label><button type="button" class="ghost small" id="note-auto">↺ Message automatique</button></div><textarea id="r-note" name="note" style="min-height:190px"${f.get('note') ? '' : ' data-auto'} placeholder="Rempli tout seul d’après le rendez-vous : modifiez-le à votre guise.">${v('note')}</textarea></section>
</div>
<div class="rdvbar"><span><small>Total</small><b data-bartotal>${price?.total ? eur(price.total) : '—'}</b></span><button type="submit" data-confirm="${esc(SEND_ASK)}">${ico('send')} Enregistrer et envoyer</button></div>
<aside><section class="card recapcard"><h2>${ico('check')} Récapitulatif</h2><div id="recap">${recapHtml(price, b?.mode || 'deposit', b || {}, now)}</div>
<button style="width:100%;margin-top:16px" data-confirm="${esc(SEND_ASK)}">${ico('send')} Enregistrer et envoyer</button>
<button name="envoi" value="non" class="ghost" style="width:100%;margin-top:8px">${ico('check')} Enregistrer sans envoyer</button>
<button formaction="/atelier/rdv/apercu" formtarget="_blank" class="ghost" style="width:100%;margin-top:8px">${ico('mail')} Aperçu de l’e-mail au client</button>
<p class="hint" style="margin:6px 0 0">« Sans envoyer » : le RDV est noté dans l’agenda, le client ne reçoit rien (pas de lien de paiement : l’acompte se règle à l’atelier).</p>
<p class="hint">Acompte ou totalité : l’e-mail part avec le lien de paiement, le créneau est bloqué dans l’agenda pendant la durée du lien. Acompte par virement : le créneau est réservé, le client reçoit votre RIB, vous confirmez à réception. Acompte par chèque : pareil avec l’ordre et l’adresse ; sans chèque à temps, le RDV s’annule tout seul. Acompte au TPE ou sur place : le RDV est inscrit tout de suite dans l’agenda et le client reçoit sa confirmation.</p></section></aside>
</form>`;
  return page('Nouveau RDV', '/atelier/rdv', body, url, { now });
}

async function linkPage(env, url, id, now) {
  const { link: l } = await db(env, 'link/get', { id });
  if (!l) return page('Rendez-vous', '/atelier/rdv', '<h1>Lien introuvable</h1><p><a href="/atelier/rdv">Retour aux rendez-vous</a></p>', url);
  if (l.status === 'attente' && l.expires && l.expires < now) l.status = 'expire';
  // its blocks still in the agenda? (taken out by hand: « Remettre les blocs dans l'agenda »)
  const inAgenda = await linkInAgenda(env, l).catch(() => null);
  const missing = inAgenda && inAgenda.have < inAgenda.want ? inAgenda : null;
  const agendaCard = missing
    ? `<section class="card" id="agenda" style="border-color:color-mix(in srgb,var(--amber) 55%,transparent)"><h2>${ico('cal')} ${missing.have ? `${missing.want - missing.have} bloc${missing.want - missing.have > 1 ? 's' : ''} sur ${missing.want} manque${missing.want - missing.have > 1 ? 'nt' : ''} dans l’agenda` : 'Ce rendez-vous n’est plus dans l’agenda'}</h2><p class="dim" style="margin:-6px 0 12px">${missing.have ? 'Une partie du créneau a été supprimée de l’agenda' : 'Ses blocs ont été supprimés de l’agenda'} : le créneau n’est plus bloqué, quelqu’un d’autre pourrait le prendre. Le lien de paiement, lui, marche toujours${l.gift ? ', et la carte cadeau reste réservée' : ''}.</p><form method="post" action="/atelier/rdv/lien/${l.id}/agenda"><button>${ico('cal')} Remettre ${missing.want > 1 ? `les ${missing.want} blocs` : 'le créneau'} dans l’agenda</button></form></section>`
    : '';
  const who = name(l);
  const items = itemsOf(l);
  const when = l.date ? `${cap(dayLabel(l.date, { weekday: 'long', day: 'numeric', month: 'long' }))} à ${hour(l.time)}` : '';
  const intl = tel(l.phone).replace(/^0/, '33').replace(/^\+/, '');
  const msg = `Bonjour ${l.first || ''}, voici le lien pour confirmer votre rendez-vous du ${when.toLowerCase()} chez SOLAR CAR 37 (${l.mode === 'full' ? 'règlement' : 'acompte'} de ${eur(l.due)}) : ${l.url}`;
  // the client's gift card paying part of it (1 December 2026)
  const card = Math.round((Number(l.gift_amount) || 0) * 100) / 100;
  const share =
    l.status === 'attente' && l.url
      ? `<section class="card"><h2>${ico('send')} Le lien de paiement</h2><p class="dim" style="margin:-6px 0 12px">Parti par e-mail à ${esc(l.email)}. Vous pouvez aussi l’envoyer par SMS ou WhatsApp.</p>
<input readonly value="${esc(l.url)}" aria-label="Lien de paiement" data-select>
<div class="btns" style="margin:0 0 10px"><a class="btn small" href="/atelier/rdv/nouveau?remplace=${l.id}">${ico('cal')} Modifier le rendez-vous</a></div><p class="hint" style="margin:-4px 0 12px">Une carte cadeau, une remise, une prestation, la date oubliée ou à changer : le formulaire s’ouvre rempli ; à l’envoi, ce lien est annulé et le client reçoit le rendez-vous corrigé.</p>
${l.email ? `<form method="post" action="/atelier/rdv/lien/${l.id}/renvoyer" class="btns" style="margin:0 0 10px"><button class="small" data-confirm="Renvoyer l’e-mail du lien de paiement à ${esc(l.email)} ?">${ico('mail')} Renvoyer l’e-mail au client</button><a class="btn ghost small" href="/atelier/rdv/lien/${l.id}/apercu" target="_blank" rel="noopener">${ico('eye')} Voir l’e-mail</a></form>` : ''}
<div class="btns"><button type="button" class="small ghost" data-copy="${esc(l.url)}">Copier le lien</button>${l.phone ? `<a class="btn ghost small" href="sms:${esc(tel(l.phone))}?&body=${encodeURIComponent(msg)}">${ico('chat')} SMS</a><a class="btn ghost small" href="https://wa.me/${esc(intl)}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">WhatsApp</a>` : ''}</div>
<p class="hint">Valable jusqu’au ${esc(dateOf(l.expires))} à ${esc(hour(paris(l.expires).time))} (<time data-until="${l.expires}">bientôt</time>). Ensuite le créneau se libère tout seul.</p></section>
<form class="card" method="post" action="/atelier/rdv/lien/${l.id}/annuler"><details><summary class="danger-link">${ico('trash')} Annuler ce lien</summary><p class="hint">Le lien ne marche plus et le créneau est libéré dans l’agenda.</p><div class="checks"><label><input type="checkbox" name="confirme" value="1" required> Je confirme</label></div><button class="danger small">Annuler le lien</button></details></form>`
      : l.status === 'planifie'
        ? `<section class="card"><h2>${ico('clock')} Acompte plus tard</h2><div class="btns" style="margin:0 0 10px"><a class="btn small" href="/atelier/rdv/nouveau?remplace=${l.id}">${ico('cal')} Modifier le rendez-vous</a></div><p style="margin:0 0 10px">Le créneau est bloqué dans l’agenda. Le lien d’acompte (${eur(l.due)}) partira par e-mail le <b>${esc(dayLabel(l.send_on, { weekday: 'long', day: 'numeric', month: 'long' }))}</b>, vers 8 h ; sans règlement dans les 24 h, le rendez-vous est retiré et vous êtes prévenu.</p></section>
<form class="card" method="post" action="/atelier/rdv/lien/${l.id}/annuler"><details><summary class="danger-link">${ico('trash')} Annuler ce rendez-vous</summary><p class="hint">Le lien ne partira pas et le créneau est libéré dans l’agenda.</p><div class="checks"><label><input type="checkbox" name="confirme" value="1" required> Je confirme</label></div><button class="danger small">Annuler</button></details></form>`
        : '';
  const body = `<a class="crumb" href="/atelier/rdv">${ico('back')} Rendez-vous</a>
<div class="qhead"><span class="avatar" aria-hidden="true">${esc(initials(l))}</span><div><h1>${esc(l.company ? `${who} · ${l.company}` : who)}</h1><span class="dim">${esc([l.vehicle, takenLow(l.canal)].filter(Boolean).join(' · '))}</span></div><span class="right">${linkTag(l.status, l.mode)}</span></div>
${agendaCard}
<div class="grid"><section class="card"><h2>${ico('cal')} ${esc(when)}</h2><ul class="recap">${items.map((i) => `<li><span>${esc(i.label)}${i.detail ? `<small>${esc(i.detail)}</small>` : ''}</span><b>${eur(i.price)}</b></li>`).join('')}</ul>
<div class="recap__tot"><span>Total · ${esc(formatDuration(l.minutes))}</span><b>${eur(l.total)}</b></div>${
  card > 0 ? `<div class="recap__due"><span>Carte cadeau <span class="code">${esc(l.gift)}</span></span><b>− ${eur(card)}</b></div><div class="recap__tot"><span>Reste à payer</span><b>${eur(Math.max(0, l.total - card))}</b></div>` : ''
}${l.mode !== 'none' ? `<div class="recap__due"><span>${l.mode === 'full' ? 'Totalité en ligne' : l.mode === 'tpe' ? 'Acompte réglé au TPE' : 'Acompte en ligne'}</span><b>${eur(l.due)}</b></div>` : ''}${
  card > 0 ? `<div class="recap__due"><span>À régler à l’atelier</span><b>${eur(Math.max(0, Math.round((l.total - card - l.due) * 100) / 100))}</b></div>` : ''
}
<div class="btns" style="margin-top:16px">${l.phone ? `<a class="btn small" href="tel:${esc(tel(l.phone))}">${ico('phone')} ${esc(l.phone)}</a>` : ''}<a class="btn ghost small" href="/atelier/clients/${l.client_id}">Fiche client</a>${l.request ? `<a class="btn ghost small" href="/atelier/devis/${l.request}">Devis n°${l.request}</a>` : ''}</div>
<form method="post" action="/atelier/rdv/lien/${l.id}/canal" class="canalfix"><label for="k-canal">Rendez-vous pris</label><div class="remise"><select id="k-canal" name="canal">${Object.entries(CANALS).map(([id, t]) => `<option value="${id}"${l.canal === id ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select><button class="ghost small">Corriger</button></div></form></section>
${share ? `<div>${share}</div>` : `<section class="card"><h2>${ico('check')} ${esc(LINK_STATUS[l.status]?.[1] || '')}</h2><p class="dim">${l.status === 'paye' ? 'Le client a payé : le rendez-vous est confirmé dans l’agenda, et il a reçu sa confirmation.' : l.status === 'confirme' ? 'Le rendez-vous est dans l’agenda ; le client a reçu sa confirmation par e-mail.' : l.status === 'expire' ? 'Le client n’a pas payé à temps : le créneau a été libéré. Refaites un rendez-vous pour lui envoyer un nouveau lien.' : 'Le lien a été annulé et le créneau libéré.'}</p>${['expire', 'annule'].includes(l.status) ? `<a class="btn small" href="/atelier/rdv/nouveau?client=${l.client_id}">${ico('plus')} Nouveau RDV pour ${esc(l.first || 'ce client')}</a>` : ''}${['paye', 'confirme'].includes(l.status) && l.session ? `<a class="btn small" href="${bookingHref(l.session)}">${ico('cal')} Ouvrir le RDV (ajouter une prestation)</a>` : ''}</section>`}</div>`;
  return page(`RDV ${who}`, '/atelier/rdv', body, url, { refresh: true, now });
}

// ---------------------------------------------------------------- Rendez-vous
async function appointments(env, url, now) {
  // (once done, known for good: not asked again by this server)
  if (!BACKFILLED) {
    await backfill(env, now).catch((err) => console.error('[atelier] backfill', err.message));
    BACKFILLED = true;
  }
  const today = paris(now).date;
  const [next, past, links, soon] = await Promise.all([
    calendarBookings(env, today, addDays(today, R.horizonDays + 1)),
    db(env, 'bookings/list', { from: addDays(today, -730), to: addDays(today, -1), desc: true, limit: 150 }),
    db(env, 'links/list', { now, limit: 30 }),
    db(env, 'bookings/list', { from: today, to: addDays(today, 90), limit: 200 }),
  ]);
  // online bookings to come that are no longer in the calendar: cancelled by the workshop
  const shown = new Set((next || []).map((x) => x.b?.session).filter(Boolean));
  const gone = next ? soon.bookings.filter((b) => !shown.has(b.session)) : [];
  const nextHtml = next === null ? '<p class="empty">Agenda indisponible pour le moment.</p>' : next.length ? `<table class="appts"><thead><tr><th>Quand</th><th>Client</th><th class="hide-s">Prestations</th><th class="n">Montant</th></tr></thead><tbody>${next.filter((x) => !x.suite && (!x.part || /^jour 1\//.test(x.part))).map((x) => apptRow(x)).join('')}</tbody></table>` : '<p class="empty">Aucun RDV en ligne à venir.</p>';
  const pastRow = (b) => `<tr><td><a href="${bookingHref(b.session)}"><b>${esc(dayLabel(b.date, { day: 'numeric', month: 'short', year: '2-digit' }))}</b><small>${esc(hour(b.time))}</small></a></td><td><a href="/atelier/clients/${b.client_id}">${esc(name(b))}</a>${b.member ? ` ${PREMIUM_TAG}` : ''}${b.live ? '' : ' <span class="tag tag--off">test</span>'}</td><td class="hide-s">${esc(itemsOf(b).map((i) => i.label).join(' + '))}${b.code ? `<small>code <span class="code">${esc(b.code)}</span></small>` : ''}</td><td class="n">${eur(b.total)}<small>payé ${eur(b.paid)}</small></td></tr>`;
  // the links sent lately: waiting first, then the last ones settled (two weeks)
  const shownLinks = links.links.filter((l) => l.status === 'attente' || now - l.created < 14 * DAY);
  const linkRow = (l) => `<tr><td><a href="/atelier/rdv/lien/${l.id}"><b>${esc(name(l))}</b></a><small>${esc([l.vehicle, takenLow(l.canal)].filter(Boolean).join(' · '))}</small></td><td class="hide-s">${l.date ? `<b>${esc(dayLabel(l.date))}</b><small>${esc(hour(l.time))}</small>` : ''}</td><td>${linkTag(l.status === 'attente' && l.expires < now ? 'expire' : l.status, l.mode)}${l.status === 'attente' ? `<small>expire <time data-until="${l.expires}">bientôt</time></small>` : ''}</td><td class="n">${eur(l.total)}${l.mode !== 'none' ? `<small>${l.mode === 'full' ? 'totalité' : l.mode === 'tpe' ? 'acompte TPE' : 'acompte'} ${eur(l.due)}</small>` : '<small>sur place</small>'}</td></tr>`;
  const linksHtml = shownLinks.length ? `<section class="card"><h2>${ico('send')} Pris à l’atelier</h2><table class="appts pris"><tbody>${shownLinks.map(linkRow).join('')}</tbody></table></section>` : '';
  // « Dernier rendez-vous » (27 November 2026): the last appointment begun (today's already started,
  // else the latest past one), found at once, with where it stands (stage, paid, invoice); the two
  // before it under it
  const clock = paris(now).time;
  const lastOnes = [...soon.bookings.filter((b) => b.date === today && b.time <= clock), ...past.bookings].filter((b) => !b.cancelled).slice(0, 3);
  const lastHtml = lastOnes.length
    ? (() => {
        const [b, ...before] = lastOnes;
        const items = itemsOf(b);
        const due = Math.max(0, Math.round((b.total - b.paid) * 100) / 100);
        const inv = jsonOf(b.invoice, null);
        const tags = [
          b.stage ? `<span class="tag tag--${b.stage === 'rendu' ? 'ok' : 'gold'}">${esc(STAGE_LABEL[b.stage] || b.stage)}</span>` : '',
          due > 0 ? `<span class="tag tag--gold">reste ${eur(due)}</span>` : '<span class="tag tag--ok">tout réglé</span>',
          inv?.number ? `<span class="tag tag--ok">facture ${esc(inv.number)}</span>` : `<span class="tag tag--off">${inv ? 'facture en brouillon' : 'pas encore facturé'}</span>`,
        ].join(' ');
        const href = bookingHref(b.session);
        return `<section class="card lastrdv"><h2>${ico('clock')} Dernier rendez-vous</h2><a class="lastrdv__main" href="${href}"><span class="avatar" aria-hidden="true">${esc(initials(b))}</span><span><b>${esc(name(b))}</b><span class="dim">${esc([b.vehicle, `${cap(dayLabel(b.date, { weekday: 'long', day: 'numeric', month: 'long' }))} · ${hour(b.time)}`].filter(Boolean).join(' · '))}</span><span class="dim">${esc(items.map((i) => i.label).join(' + '))} · ${eur(b.total)}</span><span class="lastrdv__tags">${tags}</span></span></a>
<div class="btns" style="margin:12px 0 0"><a class="btn small" href="${href}">${ico('cal')} Ouvrir le rendez-vous</a><a class="btn ghost small" href="${href}/facture">${ico('doc')} ${inv?.number ? 'Voir la facture' : 'Faire la facture'}</a></div>
${before.length ? `<p class="dim lastrdv__before">Juste avant : ${before.map((x) => `<a href="${bookingHref(x.session)}">${esc(name(x))}</a> (${esc(dayLabel(x.date, { day: 'numeric', month: 'short' }))})`).join(' · ')}</p>` : ''}</section>`;
      })()
    : '';
  const body = `<div class="qhead"><h1>Rendez-<em>vous</em></h1><a class="btn right" href="/atelier/rdv/nouveau">${ico('plus')} Nouveau RDV</a></div><p class="lead">Les RDV de l’agenda et ceux pris à l’atelier. Pour en ajouter un : « Nouveau RDV ».</p>
${lastHtml}
${linksHtml}
<section class="card"><h2>À venir</h2>${nextHtml}</section>
${gone.length ? `<section class="card"><h2>Retirés de l’agenda</h2><p class="dim">Réservés et payés en ligne, mais supprimés de l’agenda : pensez au remboursement dans Stripe si le client a annulé.</p><table class="appts"><tbody>${gone.map(pastRow).join('')}</tbody></table></section>` : ''}
<section class="card"><h2>Passés</h2>${past.bookings.length ? `<table class="appts"><tbody>${past.bookings.map(pastRow).join('')}</tbody></table>` : '<p class="empty">Aucun RDV en ligne passé pour l’instant.</p>'}</section>`;
  return page('Rendez-vous', '/atelier/rdv', body, url, { refresh: true, now });
}

// ---------------------------------------------------------------- Appli clients
/** the client app (www.solarcar37.fr/appli/, src/js/appli/): its accounts (booking/appli-store.js),
    who installed it on the home screen, the 10 € voucher given then, the appointments it took */
async function appliPage(env, url, now) {
  const [{ users, counts: k }, push, auto] = await Promise.all([db(env, 'app/list', { now }), db(env, 'app/push-admin', { now }), pushAutoSettings(env)]);
  const f = ['installee', 'pas-installee', 'bon', 'rdv', 'nouveaux'].includes(url.searchParams.get('voir')) ? url.searchParams.get('voir') : '';
  const booked = users.filter((u) => u.booked > 0).length;
  const shown = users.filter((u) => (f === 'installee' ? u.installed : f === 'pas-installee' ? !u.installed : f === 'bon' ? u.giftUsed : f === 'rdv' ? u.booked > 0 : f === 'nouveaux' ? u.created > now - 7 * DAY : true));
  const chip = (key, label, n, c) => `<a href="/atelier/appli${key ? `?voir=${key}` : ''}"${key === f ? ' aria-current="page"' : ''} style="--c:${c}">${key ? '<i></i>' : ''}${esc(label)} <b>${n}</b></a>`;
  const site = siteUrl(env);
  const carsOf = (u) => (u.cars || []).map((c) => [c.label, c.plate].filter(Boolean).join(' — ')).join(' · ');
  const gift = (u) => (!u.gift ? '<span class="tag tag--off">pas encore</span>' : u.giftUsed ? '<span class="tag tag--ok">bon utilisé</span>' : '<span class="tag tag--gold">bon de 10 € disponible</span>');
  const row = (u) => `<tr><td>${u.client_id ? `<a href="/atelier/clients/${u.client_id}"><b>${esc(name(u))}</b></a>` : `<b>${esc(name(u))}</b>`}${u.known ? ' <span class="tag tag--link">déjà client</span>' : ''}<small>${esc(carsOf(u) || 'pas de voiture enregistrée')}</small></td>
<td class="hide-s">${u.phone ? `<a href="tel:${esc(tel(u.phone))}">${esc(u.phone)}</a>` : ''}<small>${esc(u.email)}</small></td>
<td>${u.installed ? `<span class="tag tag--ok">écran d’accueil</span><small>${esc([{ ios: 'iPhone', android: 'Android' }[u.platform], `le ${dateOf(u.installed)}`].filter(Boolean).join(' · '))}</small>` : '<span class="tag tag--off">navigateur seul</span>'}${u.push ? ` <span class="tag tag--link" title="Notifications activées${u.offers ? '' : ' (sans les offres)'}">${ico('bell')} notifications</span>` : ''}</td>
<td>${gift(u)}${u.booked ? `<small>${u.booked} RDV pris dans l’appli</small>` : ''}</td>
<td class="n hide-s">${esc(dateOf(u.created))}<small>vu ${agoHtml(u.last_seen || u.created, now)}</small></td></tr>`;
  const body = `<h1>Appli <em>clients</em></h1>
<p class="lead">Vos clients dans <a href="${esc(site)}/appli/" target="_blank" rel="noopener">l’appli SOLAR CAR 37</a> : un compte par e-mail, rattaché à leur fiche (sans doublon), leur garage, la réservation en ligne. Le bon de 10 € est donné une fois par client, quand l’appli est ouverte depuis l’écran d’accueil.</p>
<div class="figs"><a class="fig" href="/atelier/appli"><b>${k.accounts}</b><span>compte${k.accounts > 1 ? 's' : ''} ouvert${k.accounts > 1 ? 's' : ''}</span></a><a class="fig" href="/atelier/appli?voir=installee"><b>${k.installed}</b><span>appli${k.installed > 1 ? 's' : ''} sur l’écran d’accueil</span></a><a class="fig" href="/atelier/appli?voir=bon"><b>${k.giftsUsed}</b><span>bon${k.giftsUsed > 1 ? 's' : ''} de 10 € utilisé${k.giftsUsed > 1 ? 's' : ''}</span></a><a class="fig" href="/atelier/appli?voir=rdv"><b>${booked}</b><span>client${booked > 1 ? 's' : ''} ayant réservé dans l’appli</span></a><a class="fig" href="#notifs"><b>${push.users}</b><span>avec les notifications</span></a></div>
<details class="fold card"><summary><h2>${ico('mobile')} Faire connaître l’appli : QR code et affiche</h2></summary>
<div class="appqr"><div class="appqr__code" role="img" aria-label="QR code de l’appli">${APPLI_QR}</div><div><p>À scanner avec l’appareil photo du téléphone : il ouvre <b>${esc(site.replace(/^https?:\/\//, ''))}/appli/</b>, le client crée son compte puis ajoute l’appli à son écran d’accueil, et son bon de 10 € s’affiche.</p>
<div class="btns"><a class="btn small" href="${esc(site)}/appli/affiche-appli.pdf" target="_blank" rel="noopener">${ico('download')} L’affiche A4 (PDF)</a><a class="btn ghost small" href="${esc(site)}/appli/qr.svg" target="_blank" rel="noopener">Le QR code seul</a><a class="btn ghost small" href="${esc(site)}/appli/" target="_blank" rel="noopener">Ouvrir l’appli</a></div></div></div></details>
<nav class="chips chips--scroll" aria-label="Filtrer">${chip('', 'Tous', k.accounts, 'var(--dim)')}${chip('installee', 'Installée', k.installed, 'var(--ok)')}${chip('pas-installee', 'Pas encore installée', k.accounts - k.installed, 'var(--amber)')}${chip('bon', 'Bon utilisé', k.giftsUsed, 'var(--gold)')}${chip('rdv', 'Ont réservé', booked, 'var(--blue)')}${chip('nouveaux', 'Cette semaine', k.week, 'var(--violet)')}</nav>
<section class="card">${shown.length ? `<table><thead><tr><th>Client</th><th class="hide-s">Contact</th><th>Appli</th><th>Bon et RDV</th><th class="n hide-s">Inscrit le</th></tr></thead><tbody>${shown.map(row).join('')}</tbody></table>` : `<p class="empty">${f ? 'Personne dans ce filtre pour l’instant.' : 'Aucun compte pour l’instant : affichez le QR code à l’atelier, il fait le reste.'}</p>`}</section>
<p class="dim">${k.active} client${k.active > 1 ? 's ont' : ' a'} ouvert l’appli ces 30 derniers jours.</p>
<section class="card"><h2>${ico('doc')} Leurs documents dans l’appli</h2><p class="dim" style="margin:0">Rien à faire de plus : dans l’onglet « Documents » de son appli, chaque client retrouve tout seul ses <b>certificats</b> (dès qu’ils sont enregistrés, décharge acceptée s’il y en a une), son <b>état des lieux</b>, ses <b>factures validées dans Abby</b> (pas les brouillons) et les <b>photos avant / après</b> de ses rendez-vous. Chaque fichier s’ouvre par un lien sécurisé de quelques heures, réservé à ce client.</p></section>
${appliPushSection(push, auto, url, now)}`;
  return page('Appli clients', '/atelier/appli', body, url, { now });
}

/** « Appli clients » → Notifications: the automatic ones (on or off), a message written to every
 *  client who accepts the offers (seen first on a phone, tried on one phone), what was sent */
const PUSH_SCREENS = [
  ['#/accueil', 'L’accueil de l’appli'],
  ['#/reserver', 'Réserver un créneau'],
  ['#/premium', 'SOLAR CAR Premium'],
  ['#/documents', 'Mes documents'],
  ['#/garage', 'Le garage (simulateur de teinte)'],
];
const PUSH_TEMPLATES = [
  ['Offre du mois', '−15 % sur les vitres teintées', 'Bonjour {prénom}, ce mois-ci, vos vitres teintées à −15 %. Réservez votre créneau dans l’appli : il ne reste que quelques places.', '#/reserver'],
  ['Créneaux libres', 'Des créneaux se libèrent cette semaine', 'Bonjour {prénom}, l’atelier a des disponibilités cette semaine. Vitres, feux, phares : réservez en deux clics.', '#/reserver'],
  ['Nouveauté', 'Nouveau à l’atelier', 'Bonjour {prénom}, découvrez notre nouvelle prestation, à voir dans l’appli.', '#/accueil'],
  ['Premium', 'Passez en SOLAR CAR Premium', 'Bonjour {prénom}, remises sur chaque passage, cadeaux par palier : Premium est rentable dès la première voiture.', '#/premium'],
];
function appliPushSection(p, auto, url, now) {
  const q = (k) => url.searchParams.get(k) || '';
  const kind = { veille: 'Rappel', pret: 'Prêt', bon: 'Bon d’achat', docs: 'Document', offre: 'Message', essai: 'Essai', bienvenue: 'Bienvenue' };
  const first = p.people[0]?.name.split(' ')[0] || 'Léa';
  const msgs = p.msgs.filter((m) => m.kind !== 'bienvenue').slice(0, 15);
  const hh = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }).format(new Date(now));
  return `<section class="card" id="notifs"><h2>${ico('bell')} Notifications sur leur téléphone</h2>
<p class="dim" style="margin-top:0">${p.users ? `<b>${p.users}</b> client${p.users > 1 ? 's ont' : ' a'} activé les notifications (${p.devices} téléphone${p.devices > 1 ? 's' : ''}), dont <b>${p.offers}</b> qui accepte${p.offers > 1 ? 'nt' : ''} les offres.` : 'Personne n’a encore activé les notifications : l’appli le propose à chaque client, sur l’accueil et dans son profil (sur iPhone, une fois l’appli sur l’écran d’accueil).'}${p.waiting ? ` <b>${p.waiting}</b> en cours d’envoi.` : ''}</p>
<details class="fold"${q('auto') ? ' open' : ''}><summary><h3 style="margin:0">Automatiques</h3></summary>
<form method="post" action="/atelier/appli/notifications" class="pushauto"><input type="hidden" name="action" value="auto">
<div class="checks">${PUSH_AUTO.map(([k, l, t]) => `<label><input type="checkbox" name="${k}" value="1"${auto[k] ? ' checked' : ''}> <span><b>${esc(l)}</b><small>${esc(t)}</small></span></label>`).join('')}</div>
<p class="dim">Chaque client choisit aussi dans son appli ce qu’il reçoit (rendez-vous, documents, offres). Rien ne part entre 21 h et 8 h, sauf « Véhicule prêt ».</p>
<button class="btn small ghost">Enregistrer</button></form></details>
<h3>Envoyer un message</h3>
<div class="pushbox"><form method="post" action="/atelier/appli/notifications" data-pushform data-first="${esc(first)}">
<div class="pushtpls">${PUSH_TEMPLATES.map(([l, t, m, u]) => `<button type="button" class="btn ghost small" data-pushtpl data-t="${esc(t)}" data-m="${esc(m)}" data-u="${esc(u)}">${esc(l)}</button>`).join('')}</div>
<label for="pn-t">Titre</label><input id="pn-t" name="titre" maxlength="60" value="${esc(q('t'))}" placeholder="ex. −15 % sur les vitres teintées">
<label for="pn-m">Message <small class="dim" data-pushcount></small></label><textarea id="pn-m" name="message" maxlength="180" style="min-height:96px" placeholder="Bonjour {prénom}, …">${esc(q('m'))}</textarea>
<p class="dim" style="margin:4px 0 10px">{prénom} est remplacé par le prénom de chaque client.</p>
<label for="pn-u">Ouvre dans l’appli</label><select id="pn-u" name="ecran">${PUSH_SCREENS.map(([v, l]) => `<option value="${v}"${q('u') === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>
${p.people.length ? `<div class="row" style="margin-top:12px;align-items:end"><div><label for="pn-e">Essai sur le téléphone de</label><select id="pn-e" name="essai">${p.people.map((x) => `<option value="${x.id}"${q('e') === String(x.id) ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></div><div><button class="btn ghost small" name="action" value="essai">${ico('send')} Envoyer l’essai</button></div></div>` : ''}
${p.offers ? `<div class="checks" style="margin-top:14px"><label><input type="checkbox" name="confirme" value="1"> Je confirme l’envoi à <b>${p.offers} client${p.offers > 1 ? 's' : ''}</b></label></div><button class="btn" name="action" value="envoyer">${ico('bell')} Envoyer à ${p.offers} client${p.offers > 1 ? 's' : ''}</button>${daytime(now) ? '' : '<p class="dim">Il est tard : le message partira demain à partir de 8 h.</p>'}` : '<p class="dim">Le bouton d’envoi apparaît dès qu’un client accepte les offres.</p>'}
</form>
<div class="pushprev" aria-hidden="true"><div class="pushprev__time">${esc(hh)}</div><div class="pushprev__n"><img src="/atelier/icone-180.png?v=2" alt=""><div><b>SOLAR CAR 37 <small>maintenant</small></b><p data-pushprev-t></p><p data-pushprev-m></p></div></div></div></div>
${msgs.length ? `<h3>Derniers envois</h3><table><thead><tr><th>Envoyé</th><th>Notification</th><th class="n">Reçue</th><th class="n">Ouverte</th></tr></thead><tbody>${msgs.map((m) => `<tr><td>${esc(dateOf(m.created))}<small>${esc(kind[m.kind] || m.kind)}</small></td><td><b>${esc(m.title)}</b><small>${esc(m.body)}</small></td><td class="n">${m.sent}${m.targets > m.sent + m.failed ? `<small>sur ${m.targets}</small>` : ''}</td><td class="n">${m.opened}</td></tr>`).join('')}</tbody></table>` : ''}
</section>`;
}

async function appliPushPost(req, env, now) {
  const f = await req.formData();
  const g = (k) => String(f.get(k) ?? '').trim();
  const act = g('action');
  if (act === 'auto') {
    await db(env, 'setting/set', { key: 'appPush', value: Object.fromEntries(PUSH_AUTO.map(([k]) => [k, f.get(k) === '1'])) });
    return back('/atelier/appli?auto=1#notifs', { ok: 'Notifications automatiques enregistrées.' });
  }
  const title = g('titre').slice(0, 60);
  const body = g('message').slice(0, 180);
  const screen = PUSH_SCREENS.some(([v]) => v === g('ecran')) ? g('ecran') : '#/accueil';
  const keep = { t: title, m: body, u: screen, e: g('essai') };
  if (!title) return back('/atelier/appli#notifs', { ...keep, err: 'Écrivez le titre de la notification.' });
  if (act === 'essai') {
    const q = await pushQueue(env, { kind: 'essai', users: [Number(g('essai'))], title, body, url: screen, by: 'atelier' }, now);
    if (!q.targets) return back('/atelier/appli#notifs', { ...keep, err: 'Ce client n’a plus de téléphone avec les notifications.' });
    const r = await pushTick(env, now, { msg: q.id, limit: 6 });
    return back('/atelier/appli#notifs', { ...keep, ...(r.sent ? { ok: `Essai envoyé (${r.sent} téléphone${r.sent > 1 ? 's' : ''}) : regardez l’écran verrouillé.` } : { err: 'L’essai n’est pas parti : le téléphone ne répond plus, ou réessayez dans une minute.' }) });
  }
  if (act === 'envoyer') {
    if (f.get('confirme') !== '1') return back('/atelier/appli#notifs', { ...keep, err: 'Cochez « Je confirme l’envoi » pour envoyer.' });
    const q = await pushQueue(env, { kind: 'offre', audience: 'tous', title, body, url: screen, by: 'atelier' }, now);
    if (!q.targets) return back('/atelier/appli#notifs', { ...keep, err: 'Aucun client n’accepte les offres pour l’instant.' });
    const r = daytime(now) ? await pushTick(env, now, { msg: q.id, limit: 20 }) : { sent: 0 };
    const left = q.targets - r.sent;
    return back('/atelier/appli#notifs', { ok: `Message envoyé à ${q.users} client${q.users > 1 ? 's' : ''}${left > 0 ? ` : ${r.sent} téléphone${r.sent > 1 ? 's' : ''} déjà, les ${left} autres ${daytime(now) ? 'dans les minutes qui suivent' : 'demain à partir de 8 h'}` : ''}.` });
  }
  return back('/atelier/appli#notifs');
}

// ---------------------------------------------------------------- Clients
/** « Client confirmé » from the first appointment or quote validated (booking/store.js), else « Prospect » */
const clientTag = (c) => (c.confirmed ? '<span class="tag tag--ok">Client confirmé</span>' : '<span class="tag tag--gold">Prospect</span>');
async function clients(env, url) {
  const q = url.searchParams.get('q') || '';
  const kind = ['confirme', 'prospect'].includes(url.searchParams.get('statut')) ? url.searchParams.get('statut') : '';
  const sel = { type: url.searchParams.get('type') || '', premium: url.searchParams.get('premium') ? '1' : '', quiet: url.searchParams.get('silence') || '', mail: url.searchParams.get('email') ? '1' : '', sort: url.searchParams.get('tri') || '' };
  const r = await db(env, 'clients/list', { q, kind, ...sel, now: Date.now() });
  const keep = new URLSearchParams([...url.searchParams].filter(([k]) => ['q', 'statut', 'type', 'premium', 'silence', 'email', 'tri'].includes(k) && k !== 'ok' && k !== 'err'));
  const optsOf = (name, list, cur) => `<select name="${name}" aria-label="${name}">${list.map(([v, l]) => `<option value="${v}"${String(cur) === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  const filters = `<form class="card filters" method="get" action="/atelier/clients">${kind ? `<input type="hidden" name="statut" value="${kind}">` : ''}${q ? `<input type="hidden" name="q" value="${esc(q)}">` : ''}
<div class="filters__row">${optsOf('type', [['', 'Particuliers et pros'], ['particulier', 'Particuliers'], ['pro', 'Professionnels']], sel.type)}${optsOf('silence', [['', 'Toute date de contact'], ['3', 'Sans nouvelles depuis 3 mois'], ['6', 'Sans nouvelles depuis 6 mois'], ['12', 'Sans nouvelles depuis 1 an']], sel.quiet)}${optsOf('tri', [['', 'Tri : dernier contact'], ['nom', 'Tri : nom'], ['ca', 'Tri : montant réglé'], ['rdv', 'Tri : nombre de RDV'], ['ancien', 'Tri : les plus anciens']], sel.sort)}</div>
<div class="checks"><label><input type="checkbox" name="premium" value="1"${sel.premium ? ' checked' : ''}> Membres Premium</label><label><input type="checkbox" name="email" value="1"${sel.mail ? ' checked' : ''}> Avec un e-mail</label></div>
<div class="btns"><button class="small">Filtrer</button><a class="btn ghost small" href="/atelier/clients.csv?${keep}">${ico('download')} Exporter cette sélection (${r.clients.length})</a>${[...keep].length ? '<a class="btn ghost small" href="/atelier/clients">Tout effacer</a>' : ''}</div></form>`;
  const chip = (k, label, n, c) => `<a href="/atelier/clients${k || q ? `?${new URLSearchParams({ ...(k ? { statut: k } : {}), ...(q ? { q } : {}) })}` : ''}"${k === kind ? ' aria-current="page"' : ''} style="--c:${c}">${k ? '<i></i>' : ''}${esc(label)} <b>${n}</b></a>`;
  const row = (c) => `<tr><td><a href="/atelier/clients/${c.id}"><b>${esc(name(c))}</b></a> ${clientTag(c)}${c.ctype === 'pro' ? ' <span class="tag tag--pro">Pro</span>' : ''}${c.premium && c.premium_until >= Date.now() ? ` ${PREMIUM_TAG}` : ''}<small>${esc(c.vehicles || '')}</small></td><td>${c.phone ? `<a href="tel:${esc(tel(c.phone))}">${esc(c.phone)}</a>` : ''}<small class="hide-s">${esc(c.email)}</small></td><td class="n hide-s">${c.n_bookings ? `${c.n_bookings} RDV<small>${eur(c.paid)}</small>` : c.n_requests ? `<span class="tag tag--gold">devis</span>` : ''}</td><td class="n hide-s">${esc(dateOf(c.last_seen))}</td></tr>`;
  const body = `<h1>Fichier clients <span class="dim">${r.total}</span></h1>
<form class="search card" method="get" action="/atelier/clients">${kind ? `<input type="hidden" name="statut" value="${kind}">` : ''}<input name="q" type="search" value="${esc(q)}" placeholder="Nom, téléphone, e-mail, véhicule, plaque…" aria-label="Rechercher un client" enterkeyhint="search"><button>Rechercher</button></form>
<nav class="chips" aria-label="Filtrer les clients">${chip('', 'Tous', r.total, 'var(--dim)')}${chip('confirme', 'Clients confirmés', r.confirmed, 'var(--ok)')}${chip('prospect', 'Prospects', r.prospects, 'var(--gold)')}</nav>
<details class="fold card"><summary><h2>${ico('grid')} Trier, filtrer, importer</h2></summary>${filters.replace('<form class="card filters"', '<form class="filters"')}<div class="btns" style="margin:12px 0 0"><a class="btn small" href="/atelier/clients/nouveau">${ico('plus')} Ajouter un client</a><a class="btn ghost small" href="/atelier/clients/import">${ico('file')} Importer un fichier (Excel)</a><a class="btn ghost small" href="/atelier/clients.csv">Télécharger pour Excel</a></div><p class="hint" style="margin:12px 0 0">Chaque réservation et chaque demande de devis s’ajoutent toutes seules ; un client passe de prospect à client confirmé à son premier rendez-vous ou devis validé.</p></details>
<section class="card">${r.clients.length ? `<table><thead><tr><th>Client</th><th>Contact</th><th class="n hide-s">Historique</th><th class="n hide-s">Dernier contact</th></tr></thead><tbody>${r.clients.map(row).join('')}</tbody></table>` : `<p class="empty">${q || kind ? 'Aucun client ne correspond.' : 'Le fichier se remplit avec les prochaines réservations et demandes de devis.'}</p>`}</section>`;
  return page('Clients', '/atelier/clients', body, url);
}

/**
 * « Écrire » from a client's card (21 December 2026): an e-mail written and sent from the space
 * (the phone's mail app opened nothing ready), from a model — the gift card (its amount chosen in
 * advance if wanted), the booking, a quote, the app — or free. Seen first (« Voir l’e-mail »),
 * sent on the workshop's touch only, noted in the client's notes.
 */
async function writePage(env, url, id, values = null, error = '') {
  const { client: c } = await db(env, 'client/get', { id });
  if (!c) return back('/atelier/clients', { err: 'Client introuvable.' });
  const who = name(c);
  const key = Object.hasOwn(WRITE_MODELS, (values?.get('modele') ?? url.searchParams.get('modele')) || '') ? (values?.get('modele') ?? url.searchParams.get('modele')) : 'cadeau';
  const x = WRITE_MODELS[key];
  const first = niceName(c.first || '') || '';
  const subject = values ? String(values.get('objet') ?? '') : x.subject;
  const text = values ? String(values.get('message') ?? '') : `${x.text(first)}${key === 'libre' ? '' : signOff()}`;
  const amount = values ? String(values.get('montant') ?? '') : url.searchParams.get('montant') || '';
  const btn = writeButton(env, key, amount);
  const chips = Object.entries(WRITE_MODELS)
    .map(([k, m]) => `<a href="/atelier/clients/${c.id}/ecrire?modele=${k}"${k === key ? ' aria-current="page"' : ''}>${esc(m.label)}</a>`)
    .join('');
  const body = `<a class="crumb" href="/atelier/clients/${c.id}">${ico('back')} ${esc(who)}</a>
<h1>Écrire à ${esc(who)}</h1>
${error ? `<p class="msg msg--err">${esc(error)}</p>` : ''}
<form class="card" method="post" action="/atelier/clients/${c.id}/ecrire" id="ecrire" enctype="multipart/form-data" style="max-width:720px"><input type="hidden" name="modele" value="${esc(key)}">
${c.email ? `<p class="dim" style="margin:-4px 0 14px">${ico('mail')} À : <b>${esc(c.email)}</b></p>` : `<p class="msg msg--warn" style="margin:0 0 14px">Pas d’adresse e-mail sur sa fiche : <a href="/atelier/clients/${c.id}">ajoutez-la</a>, puis revenez ici.</p>`}
<p class="seg__q">Modèle (le texte se remplit, modifiez-le à votre guise)</p><nav class="chips" aria-label="Modèles" style="margin:0 0 14px">${chips}</nav>
<label for="w-objet">Objet</label><input id="w-objet" name="objet" required maxlength="150" value="${esc(subject)}" placeholder="ex. Votre carte cadeau">
<label for="w-message">Message</label><textarea id="w-message" name="message" required style="min-height:260px">${esc(text)}</textarea>
${btn ? `<p class="hint" style="margin:-4px 0 12px">Sous le message, un bouton « ${esc(btn.label)} » vers <a href="${esc(btn.href)}" target="_blank" rel="noopener">${esc(btn.href.replace(/^https?:\/\//, ''))}</a>.</p>` : ''}
${key === 'cadeau' ? `<div class="row"><div><label for="w-montant">Montant déjà choisi (€)</label><input id="w-montant" name="montant" inputmode="decimal" value="${esc(amount)}" placeholder="facultatif : ex. 150"></div><div><p class="hint" style="margin:24px 0 0">Le client arrive sur la page avec ce montant coché (de ${G.min} à ${formatEuros(G.max)}) : il n’a plus qu’à choisir la finition et à régler.</p></div></div>` : ''}
<label for="w-files">Pièces jointes (facultatif)</label><input id="w-files" name="fichiers" type="file" multiple data-attach data-max="${WRITE_MAX}" data-blocked="${GMAIL_BLOCKED.join(' ')}">
<ul class="attachlist" data-attach-list hidden></ul><p class="hint" data-attach-sum aria-live="polite" style="margin:6px 0 12px">Photos, PDF, vidéos… jusqu’à 25 Mo au total (la limite de Gmail). Vous pouvez en ajouter en plusieurs fois.</p>
<div class="btns" style="margin-top:6px"><button class="ghost" name="envoi" value="voir" formtarget="_blank">${ico('search')} Voir l’e-mail</button>${c.email ? `<button name="envoi" value="envoyer" data-confirm="${esc(`Envoyer cet e-mail à ${who} (${c.email}) ?`)}">${ico('send')} Envoyer</button>` : ''}</div>
<p class="hint">Rien ne part avant « Envoyer ». Vous recevez une copie, comme pour tous les e-mails aux clients, et l’envoi est noté dans les notes de sa fiche. Sa réponse arrive dans votre boîte e-mail.</p></form>`;
  return page(`Écrire à ${who}`, '/atelier/clients', body, url);
}
async function writePost(req, env, url, id, now) {
  // the form goes as it came (its files: up to 25 MB) to the database, which reads it, sends the
  // e-mail and notes it on the card: nothing heavy here, in the front worker
  const res = await atelierFetch(env, 'client/write', { method: 'POST', headers: { 'content-type': req.headers.get('content-type') || '', 'x-client': String(id), 'x-now': String(now) }, body: await req.arrayBuffer() });
  const out = res.ok ? await res.json() : { ok: false, error: 'Erreur du serveur : réessayez.' };
  if (out.gone) return back('/atelier/clients', { err: 'Client introuvable.' });
  if (out.preview) {
    const x = out.preview;
    const files = x.files?.length ? `<p style="margin:0 0 10px">Pièce${x.files.length > 1 ? 's' : ''} jointe${x.files.length > 1 ? 's' : ''} : ${x.files.map((f) => `<b style="color:#111">${esc(f.name)}</b> (${sizeText(f.size)})`).join(' · ')}</p>` : '';
    return new Response(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Aperçu de l’e-mail</title></head><body style="margin:0;background:#f4f2ee"><div style="max-width:640px;margin:0 auto;padding:14px 16px 0;font:14px/1.5 Arial,Helvetica,sans-serif;color:#555"><p style="margin:0 0 4px"><b>Aperçu, rien n’est parti.</b> À : ${esc(x.to || '(pas d’e-mail sur la fiche)')}</p><p style="margin:0 0 10px">Objet : <b style="color:#111">${esc(x.subject)}</b></p>${files}</div>${x.html.replace(/^[^]*?<body[^>]*>/i, '').replace(/<\/body>[^]*$/i, '')}</body></html>`, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
  }
  if (!out.ok) return writePage(env, url, id, out.values ? new Map(Object.entries(out.values)) : null, out.error || 'L’e-mail n’est pas parti : réessayez dans un instant.');
  const joined = out.files ? `, avec ${out.files > 1 ? `${out.files} pièces jointes` : 'sa pièce jointe'}` : '';
  return back(`/atelier/clients/${id}`, { ok: `E-mail envoyé à ${out.email}${joined} : « ${out.subject} ».` });
}

async function clientCard(env, url, id) {
  const [c, app] = id ? await Promise.all([db(env, 'client/get', { id }).then((r) => r.client), db(env, 'app/of-client', { id }).then((r) => r.account).catch(() => null)]) : [null, null];
  if (id && !c) return page('Client', '/atelier/clients', '<h1>Client introuvable</h1><p><a href="/atelier/clients">Retour au fichier</a></p>', url);
  const v = c || {};
  const field = (n, label, value, attrs = '') => `<div><label for="f-${n}">${label}</label><input id="f-${n}" name="${n}" value="${esc(value)}" ${attrs}></div>`;
  const form = `<form class="card" method="post" action="/atelier/clients">${c ? `<input type="hidden" name="id" value="${c.id}">` : ''}
<div class="row">${field('firstName', 'Prénom', v.first, 'autocomplete="off"')}${field('lastName', 'Nom', v.last, 'autocomplete="off"')}</div>
<div class="row">${field('phone', 'Téléphone', v.phone, 'type="tel" autocomplete="off"')}${field('email', 'E-mail', v.email, 'type="email" autocomplete="off"')}</div>
${(() => {
  const list = String(v.vehicles || '').split(' · ').map((t) => t.trim()).filter(Boolean);
  const [first = ''] = list;
  const [car, own] = first.split(' — ');
  // the client's plate (an older card) under its first car, unless it is another car's plate
  const elsewhere = list.slice(1).some((t) => (t.split(' — ')[1] || '').trim().toUpperCase() === String(v.plate || '').toUpperCase());
  const plate = own || (elsewhere ? '' : v.plate);
  const x = splitCar(car);
  return `<div class="row">${field('marque', 'Marque', x.make, 'placeholder="ex. Peugeot" autocomplete="off"')}${field('modele', 'Modèle', x.model, 'placeholder="ex. 308 SW" autocomplete="off"')}</div>
<div class="row">${field('annee', 'Année', x.year, 'inputmode="numeric" maxlength="4" placeholder="facultatif" autocomplete="off"')}${field('plate', 'Immatriculation', (plate || '').trim(), 'style="text-transform:uppercase" placeholder="facultatif" autocomplete="off"')}</div>${c ? `<p class="addcar__link"><a href="#ajout-vehicule" data-addcar>${ico('plus')} Ajouter un autre véhicule</a></p>` : ''}`;
})()}
${field('company', 'Société (client professionnel)', v.company, 'placeholder="facultatif" autocomplete="off"')}
<div class="row">${field('source', 'Nous a connus', v.source, 'placeholder="Instagram, bouche-à-oreille…"')}<div><label for="f-type">Type</label><select id="f-type" name="type">${[['', 'Non précisé'], ['particulier', 'Particulier'], ['pro', 'Professionnel']].map(([k, l]) => `<option value="${k}"${(v.ctype || '') === k ? ' selected' : ''}>${l}</option>`).join('')}</select></div></div>
<div><label for="f-notes">Notes</label><textarea id="f-notes" name="notes" placeholder="Teinte posée, remarques, préférences…">${esc(v.notes)}</textarea></div>
<div class="btns"><button>Enregistrer</button><a class="btn ghost" href="/atelier/clients">Annuler</a></div></form>`;
  if (!c) return page('Nouveau client', '/atelier/clients', `<h1>Ajouter un client</h1>${form}`, url);
  const bookings = c.bookings.length ? `<table><tbody>${c.bookings.map((b) => `<tr><td><a href="${bookingHref(b.session)}"><b>${esc(dayLabel(b.date, { day: 'numeric', month: 'short', year: '2-digit' }))}</b><small>${esc(hour(b.time))}</small></a></td><td>${esc(itemsOf(b).map((i) => i.label).join(' + '))}${b.code ? `<small>code <span class="code">${esc(b.code)}</span> −${eur(b.discount)}</small>` : ''}</td><td class="n">${eur(b.total)}<small>payé ${eur(b.paid)}</small></td></tr>`).join('')}</tbody></table>` : '<p class="empty">Aucun rendez-vous pour le moment.</p>';
  const requests = c.requests.length ? `<ul class="list">${c.requests.map((r) => `<li><a href="/atelier/devis/${r.id}"><b>n°${r.id} · ${esc(dateOf(r.at))}</b> · ${esc(r.services || 'devis')}${r.vehicle ? ` · ${esc(r.vehicle)}` : ''}${r.message ? `<br><span class="dim">${esc(snippet(r.message, 160))}</span>` : ''}</a>${statusTag(r.status || 'nouveau')}</li>`).join('')}</ul>` : '<p class="empty">Aucune demande de devis.</p>';
  // the certificates of fitting: those of its appointments, those made without one (10 December 2026)
  const cars = String(c.vehicles || '').split(' · ').map((t) => t.trim()).filter(Boolean);
  const certTags = (x) => [x.cert ? `<span class="tag tag--${certState(jsonOf(x.cert, null)) === 'conforme' ? 'ok' : 'warn'}">vitres · ${esc(certState(jsonOf(x.cert, null)))}</span>` : '', x.cert_feux ? '<span class="tag tag--gold">feux teintés</span>' : '', x.cert_phares ? `<span class="tag tag--ok">phares · garantie ${HEADLIGHT_YEARS} ans</span>` : ''].filter(Boolean).join(' ');
  const certList = [
    ...c.papers.map((p) => {
      const done = jsonOf(p.cert, null) || jsonOf(p.cert_feux, null) || jsonOf(p.cert_phares, null);
      const day = done ? poseDay(done) : '';
      return { href: bookingHref(`papier-${p.id}`), at: day ? Date.parse(`${day}T12:00:00Z`) : p.created, title: `${p.vehicle || 'Véhicule à préciser'}${p.plate ? ` — ${p.plate}` : ''}`, sub: `sans rendez-vous · ${day ? `pose du ${dayLabel(day, { day: 'numeric', month: 'short', year: 'numeric' })}` : `ouvert le ${dateOf(p.created)}`}`, x: p };
    }),
    ...c.bookings.filter((b) => b.cert || b.cert_feux || b.cert_phares).map((b) => ({ href: `${bookingHref(b.session)}#photos`, at: Date.parse(b.date) || 0, title: b.vehicle || 'Rendez-vous', sub: `rendez-vous du ${dayLabel(b.date, { day: 'numeric', month: 'short', year: 'numeric' })}`, x: b })),
  ].sort((a, b) => b.at - a.at);
  const certs = `<section class="card" id="certificats"><h2>${ico('doc')} Certificats de pose</h2>${
    certList.length ? `<ul class="list">${certList.map((k) => `<li><a href="${k.href}"><b>${esc(k.title)}</b><br><span class="dim">${esc(k.sub)}</span></a><span>${certTags(k.x) || '<span class="tag tag--off">à remplir</span>'}</span></li>`).join('')}</ul>` : ''
  }<form method="post" action="/atelier/clients/${c.id}/certificat"><p class="dim" style="margin:${certList.length ? '12px' : '0'} 0 10px">Une pose sans rendez-vous dans l’agenda : le même certificat qu’après un RDV (PDF, aperçu, envoi au client). La garantie phares + PPF : film garanti ${HEADLIGHT_YEARS} ans.</p>${
    cars.length > 1 ? `<label for="cert-car">Véhicule</label><select id="cert-car" name="vehicule">${cars.map((t, i) => `<option value="${i}">${esc(t)}</option>`).join('')}</select>` : ''
  }<div class="btns"><button class="small" name="doc" value="certificat">${ico('plus')} Certificat vitres teintées</button><button class="ghost small" name="doc" value="feux">${ico('plus')} Certificat feux teintés</button><button class="ghost small" name="doc" value="phares">${ico('plus')} Garantie phares + PPF</button></div></form></section>`;
  const codes = c.codes.length
    ? `<ul class="list">${c.codes.map((k) => `<li><span class="code">${esc(k.code)}</span><span>${k.used ? `<span class="tag tag--gold">utilisé le ${esc(dateOf(k.used))}</span>` : k.expires < Date.now() ? '<span class="tag tag--off">expiré</span>' : `<span class="tag tag--ok">valable jusqu’au ${esc(dateOf(k.expires))}</span>`}</span></li>`).join('')}</ul>`
    : `<form method="post" action="/atelier/clients/${c.id}/code"><p class="dim">Pas encore de code de parrainage.</p><button class="small">Créer son code (${R.referral.amount} € à offrir)</button></form>`;
  const body = `<h1>${esc(name(c))}${c.company ? ` <span class="dim">· ${esc(c.company)}</span>` : ''} ${clientTag(c)}${c.member?.active ? ` ${PREMIUM_TAG} ${lvl(c.member.tier.id)}` : ''}${app ? ` <a class="tag tag--new" href="/atelier/appli" title="Compte ouvert le ${esc(dateOf(app.created))}">${app.installed ? 'Appli installée' : 'Compte appli'}</a>` : ''}</h1><p class="lead">${c.confirmed ? `Client confirmé depuis le ${esc(dateOf(c.confirmed))} · premier contact le ${esc(dateOf(c.created))}` : `Prospect · premier contact le ${esc(dateOf(c.created))}`}${c.origin ? ` · ${esc(c.origin)}` : ''}</p>
${c.member ? giftsDue(c.member, `/atelier/clients/${c.id}`) : ''}
<div class="btns" style="margin:0 0 14px">${c.phone ? `<a class="btn small" href="tel:${esc(tel(c.phone))}">${ico('phone')} Appeler</a><a class="btn ghost small" href="sms:${esc(tel(c.phone))}">${ico('chat')} SMS</a>` : ''}<a class="btn small" href="/atelier/rdv/nouveau?client=${c.id}">${ico('cal')} Nouveau RDV</a><form method="post" action="/atelier/clients/${c.id}/devis" class="inline"><button class="small">${ico('doc')} Nouveau devis</button></form><a class="btn ghost small" href="#certificats">${ico('star')} Certificat de pose</a>${c.email ? `<a class="btn ghost small" href="/atelier/clients/${c.id}/ecrire">Écrire</a>` : ''}${
    !c.confirmed
      ? `<form method="post" action="/atelier/clients/${c.id}/statut" class="inline"><input type="hidden" name="client" value="1"><button class="ghost small">${ico('check')} Passer en client</button></form>`
      : c.client_since && !c.bookings.length
        ? `<form method="post" action="/atelier/clients/${c.id}/statut" class="inline"><input type="hidden" name="client" value="0"><button class="ghost small">Remettre en prospect</button></form>`
        : ''
  }</div>
<div class="grid"><section class="card"><h2>${ico('clock')} Dates</h2><dl class="facts"><div><dt>Inscrit le</dt><dd>${esc(dateOf(c.created))}</dd></div><div><dt>Client depuis</dt><dd>${c.confirmed ? esc(dateOf(c.confirmed)) : 'pas encore (prospect)'}</dd></div><div><dt>Dernier contact</dt><dd>${esc(dateOf(c.last_seen))}</dd></div><div><dt>Type</dt><dd>${c.ctype === 'pro' ? 'Professionnel' : c.ctype === 'particulier' ? 'Particulier' : 'non précisé'}</dd></div>${c.email ? `<div><dt>Campagnes e-mail</dt><dd>${c.news_off ? `désinscrit le ${esc(dateOf(c.news_off))} <form method="post" action="/atelier/clients/${c.id}/offres" class="inline"><input type="hidden" name="off" value="0"><button class="ghost small" style="padding:2px 8px">réinscrire</button></form>` : c.camp_off ? `retiré par vous le ${esc(dateOf(c.camp_off))} <form method="post" action="/atelier/clients/${c.id}/campagnes" class="inline"><input type="hidden" name="off" value="0"><button class="ghost small" style="padding:2px 8px">remettre</button></form>` : `${c.confirmed ? 'reçoit les offres' : 'non (prospect)'} <form method="post" action="/atelier/clients/${c.id}/campagnes" class="inline"><input type="hidden" name="off" value="1"><button class="ghost small" style="padding:2px 8px">ne plus envoyer</button></form>`}</dd></div>` : ''}</dl></section>
${carsCard(c)}<form method="post" action="/atelier/clients/${c.id}/vehicule"><div class="row"><div><label for="v-marque">Marque</label><input id="v-marque" name="marque" required autocomplete="off"></div><div><label for="v-modele">Modèle</label><input id="v-modele" name="modele" autocomplete="off"></div></div><div class="row"><div><label for="v-annee">Année</label><input id="v-annee" name="annee" inputmode="numeric" maxlength="4"></div><div><label for="v-plaque">Immatriculation</label><input id="v-plaque" name="plaque" style="text-transform:uppercase" autocomplete="off"></div></div><button class="small">${ico('plus')} Ajouter ce véhicule</button></form></details></section></div>
<div class="grid"><section class="card"><h2>Rendez-vous</h2>${bookings}</section><section class="card"><h2>Demandes de devis</h2>${requests}</section></div>
${certs}
<details class="card fold" id="modifier"${url.searchParams.get('err') ? ' open' : ''}><summary><h2>${ico('user')} Modifier la fiche</h2></summary>${form.replace('<form class="card" method="post"', '<form method="post"')}</details>
<section class="card" id="parrainage"><h2>Parrainage</h2>${codes}</section>
${memberCard(c)}
${c.gifts?.length ? `<section class="card"><h2>${ico('gift')} Cartes cadeaux achetées</h2><ul class="list">${c.gifts.map((x) => `<li><span><span class="code">${esc(x.code)}</span> · ${eur(x.amount)}${x.to_name ? ` pour ${esc(x.to_name)}` : ''}<br><span class="dim">${esc(dateOf(x.created))} · reste ${eur(x.balance)}</span></span>${giftTag(x, Date.now())}</li>`).join('')}</ul></section>` : ''}
<form class="card" method="post" action="/atelier/clients/${c.id}/supprimer"><h2>Supprimer ce client</h2><p class="dim">Sa fiche et ses demandes sont effacées (droit à l’effacement). Les RDV payés restent, sans son nom, pour la comptabilité.</p><div class="checks"><label><input type="checkbox" name="confirme" value="1" required> Je confirme</label></div><button class="danger small">Supprimer définitivement</button></form>`;
  return page(name(c), '/atelier/clients', body, url);
}

async function clientSave(req, env) {
  const f = await req.formData();
  const g = (k) => String(f.get(k) || '');
  const id = Number(g('id')) || 0;
  // the car of the card (make, model, year, plate): its first car; the others stay (« Véhicules »)
  const car = [[g('marque').trim(), g('modele').trim()].filter(Boolean).join(' '), /^(19|20)\d{2}$/.test(g('annee').trim()) ? `(${g('annee').trim()})` : ''].filter(Boolean).join(' ');
  const first = car ? `${car}${g('plate').trim() ? ` — ${g('plate').trim().toUpperCase()}` : ''}` : '';
  const r = await db(env, 'client/save', { id, client: { ...(f.has('company') ? { company: g('company') } : {}), firstName: g('firstName'), lastName: g('lastName'), email: g('email'), phone: g('phone'), ...(f.has('vehicles') ? { vehicles: g('vehicles') } : { firstVehicle: first }), plate: g('plate'), source: g('source'), notes: g('notes'), type: g('type') } });
  if (!r.ok) return back(id ? `/atelier/clients/${id}` : '/atelier/clients/nouveau', { err: r.error });
  return back(`/atelier/clients/${r.id}`, { ok: 'Fiche enregistrée.' });
}

/** the client file for Excel: semicolons, UTF-8 with its mark, no cell read as a formula */
async function clientsCsv(env, now, url) {
  const p = url?.searchParams || new URLSearchParams();
  const r = await db(env, 'clients/list', { all: true, q: p.get('q') || '', kind: p.get('statut') || '', type: p.get('type') || '', premium: p.get('premium') ? '1' : '', quiet: p.get('silence') || '', mail: p.get('email') ? '1' : '', sort: p.get('tri') || '', now });
  const cell = (v) => {
    let s = String(v ?? '').replace(/\r?\n/g, ' ');
    if (/^[=+\-@\t]/.test(s)) s = `'${s}`;
    return /[;"]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const head = ['Prénom', 'Nom', 'E-mail', 'Téléphone', 'Statut', 'Client confirmé le', 'Véhicule(s)', 'Immatriculation', 'Nous a connus', 'RDV', 'Payé en ligne (€)', 'Demandes de devis', 'Code de parrainage', 'Origine', 'Premier contact', 'Dernier contact', 'Notes'];
  const day = (ms) => (ms ? paris(ms).date.split('-').reverse().join('/') : '');
  const lines = r.clients.map((c) => [c.first, c.last, c.email, c.phone, c.confirmed ? 'Client confirmé' : 'Prospect', day(c.confirmed), c.vehicles, c.plate, c.source, c.n_bookings, String(c.paid || 0).replace('.', ','), c.n_requests, c.referral || '', c.origin, day(c.created), day(c.last_seen), c.notes].map(cell).join(';'));
  return new Response('﻿' + [head.join(';'), ...lines].join('\r\n') + '\r\n', { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="clients-solar-car-37-${paris(now).date}.csv"`, 'cache-control': 'no-store' } });
}

// ---------------------------------------------------------------- a client file imported
/** the columns as the workshop maps them (m0, m1…: missing, the guess) */
const importMap = (src, n) => Array.from({ length: n }, (_, i) => (src.has(`m${i}`) ? String(src.get(`m${i}`)) : null));
const IMPORT_KIND = {
  new: ['tag--ok', 'Nouveau client'],
  update: ['tag--gold', 'Déjà dans l’app : complété'],
  same: ['tag--off', 'Déjà dans l’app, à jour'],
  dup: ['tag--off', 'Doublon dans le fichier'],
  skip: ['tag--off', 'Ignorée'],
};

async function importPage(env, url, now) {
  const token = url.searchParams.get('t') || '';
  if (!token) {
    const body = `<a class="crumb" href="/atelier/clients">${ico('back')} Fichier clients</a>
<h1>Importer un <em>fichier clients</em></h1>
<p class="lead">Votre fichier Excel (.xlsx) ou CSV : une ligne par client, les titres des colonnes sur la première ligne (Nom, Prénom, Téléphone, E-mail, Marque, Modèle, Immatriculation…). Vous voyez un aperçu avant que rien ne soit enregistré.</p>
<form class="card" method="post" action="/atelier/clients/import" enctype="multipart/form-data"><h2>${ico('file')} Le fichier</h2>
<label for="imp-f">Fichier Excel ou CSV</label><input id="imp-f" type="file" name="fichier" required accept=".xlsx,.csv,.txt,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv">
<button>${ico('search')} Voir l’aperçu</button>
<ul class="hint implist"><li><b>Pas de doublon :</b> un client déjà dans l’app (même e-mail, même téléphone, même immatriculation, ou même nom quand les coordonnées manquent) n’est jamais ajouté une deuxième fois ; sa fiche est seulement complétée.</li><li><b>Ce sont des clients :</b> tous ceux du fichier sont comptés comme clients (pas comme prospects), même ceux qui étaient déjà dans l’app.</li><li><b>Rien n’est écrasé :</b> seuls les champs vides d’une fiche sont remplis ; un véhicule nouveau s’ajoute à ses véhicules, les notes s’ajoutent aux siennes.</li><li>Les lignes en double dans le fichier lui-même sont fusionnées.</li><li>5 000 lignes au plus. Un vieux fichier .xls : enregistrez-le en .xlsx depuis Excel.</li></ul></form>`;
    return page('Importer des clients', '/atelier/clients', body, url, { now });
  }
  const p = await db(env, 'clients/import/preview', { token, map: importMap(url.searchParams, 40), now });
  if (!p.ok) return back('/atelier/clients/import', { err: p.error });
  const c = p.counts;
  const opts = (cur) => IMPORT_FIELDS.map(([k, label]) => `<option value="${k}"${cur === k ? ' selected' : ''}>${esc(label)}</option>`).join('');
  const who = (x) => [[x.c.first, x.c.last].filter(Boolean).join(' '), x.c.phone, x.c.email].filter(Boolean);
  const row = (x) => {
    const [cls, label] = IMPORT_KIND[x.kind];
    const more = x.kind === 'update' || x.kind === 'same' ? `<small>avec <a href="/atelier/clients/${x.id}">${esc(x.who)}</a></small>` : x.kind === 'dup' ? `<small>fusionné avec la ligne ${x.first}</small>` : x.kind === 'skip' ? '<small>ni nom, ni téléphone, ni e-mail</small>' : '';
    const [name, ...rest] = who(x);
    return `<tr><td class="n hide-s">${x.line}</td><td><b>${esc(name || '—')}</b><small>${esc(rest.join(' · '))}</small></td><td class="hide-s">${esc([x.c.vehicle, x.c.plate].filter(Boolean).join(' — '))}</td><td><span class="tag ${cls}">${esc(label)}</span>${more}</td></tr>`;
  };
  const hidden = p.map.map((m, i) => `<input type="hidden" name="m${i}" value="${esc(m)}">`).join('');
  const nothing = !c.add && !c.completed && !c.promote;
  const body = `<a class="crumb" href="/atelier/clients/import">${ico('back')} Autre fichier</a>
<h1>Importer <em>${esc(p.name || 'le fichier')}</em></h1>
<p class="lead">Rien n’est encore enregistré. ${p.n} ligne${p.n > 1 ? 's' : ''} lue${p.n > 1 ? 's' : ''} : vérifiez les colonnes et l’aperçu, puis importez.</p>
<div class="figs"><div class="fig"><b>${c.add}</b><span>nouveaux clients</span></div><div class="fig"><b>${c.known}</b><span>déjà dans l’app${c.known ? ` (${c.completed} complété${c.completed > 1 ? 's' : ''})` : ''}</span></div><div class="fig"><b>${c.dup}</b><span>doublon${c.dup > 1 ? 's' : ''} dans le fichier, fusionné${c.dup > 1 ? 's' : ''}</span></div><div class="fig"><b>${c.skip}</b><span>ligne${c.skip > 1 ? 's' : ''} ignorée${c.skip > 1 ? 's' : ''}</span></div></div>
<form class="card" method="get" action="/atelier/clients/import"><input type="hidden" name="t" value="${esc(token)}"><h2>${ico('grid')} Les colonnes du fichier</h2>
<p class="dim" style="margin:-6px 0 14px">Ce que devient chaque colonne. Corrigez si besoin : l’aperçu suit.</p>
<div class="impcols">${p.header.map((h, i) => `<label class="impcol"><b>${esc(h)}</b><small>${esc((p.examples[i] || []).join(' · ') || 'vide')}</small><select name="m${i}" data-autosubmit aria-label="Colonne ${esc(h)}">${opts(p.map[i])}</select></label>`).join('')}</div>
<noscript><button class="ghost small" style="margin-top:12px">Mettre à jour l’aperçu</button></noscript></form>
<section class="card"><h2>${ico('users')} Aperçu</h2><table class="imptable"><thead><tr><th class="hide-s">Ligne</th><th>Client</th><th class="hide-s">Véhicule</th><th>Ce qui se passe</th></tr></thead><tbody>${p.sample.map(row).join('')}</tbody></table>${p.n > p.sample.length ? `<p class="dim" style="margin:10px 0 0">… et ${p.n - p.sample.length} autres lignes, traitées de la même façon.</p>` : ''}</section>
<form class="card" method="post" action="/atelier/clients/import"><input type="hidden" name="t" value="${esc(token)}"><input type="hidden" name="action" value="importer">${hidden}
${nothing ? '<p class="msg msg--ok">Rien à importer : tous ces clients sont déjà dans l’app, à jour.</p>' : `<p class="dim" style="margin:0 0 12px">${c.add} client${c.add > 1 ? 's' : ''} ser${c.add > 1 ? 'ont' : 'a'} ajouté${c.add > 1 ? 's' : ''}${c.completed ? `, ${c.completed} fiche${c.completed > 1 ? 's' : ''} complétée${c.completed > 1 ? 's' : ''}` : ''}${c.promote ? `, ${c.promote} prospect${c.promote > 1 ? 's' : ''} de l’app passe${c.promote > 1 ? 'nt' : ''} en client` : ''} ; tous comptés comme clients, aucun doublon ne sera créé.</p>`}
<div class="btns">${nothing ? '' : `<button>${ico('check')} Importer</button>`}<a class="btn ghost" href="/atelier/clients">Annuler</a></div></form>`;
  return page('Importer des clients', '/atelier/clients', body, url, { now });
}

async function importPost(req, env, now) {
  const f = await req.formData();
  if (f.get('action') === 'importer') {
    const token = String(f.get('t') || '');
    const r = await db(env, 'clients/import/run', { token, map: importMap(f, 40), now });
    if (!r.ok) return back('/atelier/clients/import', { err: r.error });
    const plural = (n, a, b) => `${n} ${n > 1 ? b : a}`;
    return back('/atelier/clients', { ok: `Import terminé : ${plural(r.add, 'client ajouté', 'clients ajoutés')}, ${plural(r.completed, 'fiche complétée', 'fiches complétées')}${r.known - r.completed > 0 ? `, ${plural(r.known - r.completed, 'déjà à jour', 'déjà à jour')}` : ''}${r.promoted ? `, ${plural(r.promoted, 'prospect passé en client', 'prospects passés en client')}` : ''}${r.dup ? `, ${plural(r.dup, 'doublon fusionné', 'doublons fusionnés')}` : ''}${r.skip ? `, ${plural(r.skip, 'ligne ignorée', 'lignes ignorées')}` : ''}. Aucun doublon créé.` });
  }
  const file = f.get('fichier');
  if (!file || typeof file !== 'object' || !file.size) return back('/atelier/clients/import', { err: 'Choisissez un fichier.' });
  if (file.size > 5 * 1024 * 1024) return back('/atelier/clients/import', { err: 'Fichier trop lourd : 5 Mo au plus.' });
  const r = await db(env, 'clients/import/parse', { name: file.name || '', data: b64(new Uint8Array(await file.arrayBuffer())), now });
  if (!r.ok) return back('/atelier/clients/import', { err: r.error });
  return redirect(`/atelier/clients/import?t=${encodeURIComponent(r.token)}`);
}

// ---------------------------------------------------------------- Codes et promos
async function codes(env, url, now) {
  const [list, bands] = await Promise.all([db(env, 'codes/list'), db(env, 'banners/list')]);
  const be = url.searchParams.get('bandeau') ? bands.banners.find((x) => x.id === url.searchParams.get('bandeau')) : null;
  const b = be || {};
  const day = (ms) => (ms ? paris(ms).date : '');
  const editing = url.searchParams.get('modifier') ? list.promos.find((p) => p.code === url.searchParams.get('modifier')) : null;
  const p = editing || {};
  const services = p.services ? p.services.split(',') : codeServices.map((s) => s.id);
  const promoState = (x) => (!x.active ? '<span class="tag tag--off">en pause</span>' : now < x.starts ? '<span class="tag tag--gold">programmé</span>' : now > x.expires ? '<span class="tag tag--off">terminé</span>' : x.max_uses && x.uses >= x.max_uses ? '<span class="tag tag--off">épuisé</span>' : '<span class="tag tag--ok">actif</span>');
  const promoRows = list.promos.length
    ? `<table><thead><tr><th>Code</th><th>Remise</th><th class="hide-s">Période</th><th class="n">Utilisé</th></tr></thead><tbody>${list.promos
        .map(
          (x) => `<tr><td><span class="code">${esc(x.code)}</span>${x.members ? ' <span class="tag tag--premium">membres</span>' : ''}<small>${esc(x.label)}</small></td><td>${x.percent ? `−${esc(x.percent)} %` : `−${eur(x.amount)}`}<small>${esc(x.services ? x.services.split(',').map((s) => codeServices.find((c) => c.id === s)?.label.split(' (')[0] || s).join(', ') : 'toutes les prestations')}</small></td><td class="hide-s">${esc(dateOf(x.starts))} → ${esc(dateOf(x.expires))}</td><td class="n">${x.uses}${x.max_uses ? ` / ${x.max_uses}` : ''}<small>${promoState(x)}</small></td></tr><tr class="acts"><td colspan="4"><form method="post" action="/atelier/codes" class="btns"><input type="hidden" name="code" value="${esc(x.code)}"><input type="hidden" name="active" value="${x.active ? '' : '1'}"><button class="ghost small" name="action" value="promo-active">${x.active ? 'Mettre en pause' : 'Activer'}</button><a class="btn ghost small" href="/atelier/codes?modifier=${encodeURIComponent(x.code)}#promo">Modifier</a></form></td></tr>`
        )
        .join('')}</tbody></table>`
    : '<p class="empty">Aucun code promo.</p>';
  const refRows = list.codes.length
    ? `<table><thead><tr><th>Code</th><th class="hide-s">Client</th><th>État</th></tr></thead><tbody>${list.codes
        .slice(0, 100)
        .map((c) => `<tr><td class="code">${esc(c.code)}</td><td class="hide-s">${c.client_id ? `<a href="/atelier/clients/${c.client_id}">${esc(c.owner)}</a>` : esc(c.owner)}<small>${esc(dateOf(c.created))}</small></td><td>${c.used ? `<span class="tag tag--gold">utilisé le ${esc(dateOf(c.used))}</span><small>${esc(c.used_by)} · ${esc(c.used_where)}</small>` : c.expires < now ? '<span class="tag tag--off">expiré</span>' : `<span class="tag tag--ok">disponible</span><small>jusqu’au ${esc(dateOf(c.expires))}</small>`}</td></tr>`)
        .join('')}</tbody></table>`
    : '<p class="empty">Aucun code de parrainage pour l’instant : ils partent avec l’e-mail envoyé une semaine après chaque RDV, ou se créent ici ou depuis la fiche d’un client.</p>';
  const body = `<h1>Codes et promos</h1>
<section class="card" id="bandeau"><h2>Bandeaux du site</h2><p class="dim">Une banderole animée en haut de toutes les pages du site, affichée toute seule entre ses deux dates (si deux se chevauchent, la plus récente passe devant) ; « en pause » la cache tout de suite. Le bouton mène à la réservation, avec le code déjà rempli.</p>
${bands.banners.length ? `<table><thead><tr><th>Bandeau</th><th class="hide-s">Période</th><th class="n">État</th></tr></thead><tbody>${bands.banners
  .map(
    (x) => `<tr><td><span class="theme theme--${esc(x.theme)}">${esc(THEMES[x.theme] || x.theme)}</span> <b>${esc(x.title || x.text.slice(0, 40))}</b><small>${esc(x.text)}${x.code ? ` · code <span class="code">${esc(x.code)}</span>` : ''}</small></td><td class="hide-s">${esc(dateOf(x.starts))} → ${esc(dateOf(x.expires))}</td><td class="n">${bandState(x, now)}</td></tr><tr class="acts"><td colspan="3"><form method="post" action="/atelier/codes" class="btns"><input type="hidden" name="id" value="${esc(x.id)}"><input type="hidden" name="active" value="${x.active ? '' : '1'}"><button class="ghost small" name="action" value="banner-active">${x.active ? 'Mettre en pause' : 'Activer'}</button><a class="btn ghost small" href="/atelier/codes?bandeau=${encodeURIComponent(x.id)}#bandeau-form">Modifier</a><a class="btn ghost small" href="${esc(siteUrl(env))}/?apercu-bandeau=${encodeURIComponent(x.id)}" target="_blank" rel="noopener">Voir sur le site</a><button class="danger small" name="action" value="banner-delete">Supprimer</button></form></td></tr>`
  )
  .join('')}</tbody></table>` : '<p class="empty">Aucun bandeau.</p>'}
<details class="addbox" id="bandeau-form"${be ? ' open' : ''}><summary class="btn small">${ico('plus')} ${be ? 'Modifier le bandeau' : 'Créer un bandeau'}</summary>
<form method="post" action="/atelier/codes">${be ? `<input type="hidden" name="id" value="${esc(be.id)}">` : ''}
<div class="row"><div><label for="b-theme">Style</label><select id="b-theme" name="theme">${Object.entries(THEMES).map(([k, v]) => `<option value="${k}"${(b.theme || 'classique') === k ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select></div><div><label for="b-title">Titre court</label><input id="b-title" name="title" maxlength="60" value="${esc(b.title || '')}" placeholder="Offre de Noël · −15 %"></div></div>
<label for="b-text">Texte</label><textarea id="b-text" name="text" maxlength="260" required>${esc(b.text || '')}</textarea>
<div class="row3"><div><label for="b-cta">Bouton</label><input id="b-cta" name="cta" maxlength="30" value="${esc(b.cta || 'Réserver')}"></div><div><label for="b-from">Du</label><input id="b-from" name="starts" type="date" value="${esc(day(b.starts))}" required></div><div><label for="b-to">Au (inclus)</label><input id="b-to" name="ends" type="date" value="${esc(day(b.expires))}" required></div></div>
<div class="row"><div><label for="b-code">Code rempli à la réservation</label><input id="b-code" name="code" value="${esc(b.code || '')}" placeholder="NOEL" style="text-transform:uppercase"></div><div class="checks" style="align-items:end;padding-bottom:12px"><label><input type="checkbox" name="active" value="1"${!be || be.active ? ' checked' : ''}> Bandeau actif</label></div></div>
<div class="btns"><button name="action" value="banner-save">${be ? 'Enregistrer' : 'Créer le bandeau'}</button>${be ? '<a class="btn ghost" href="/atelier/codes#bandeau">Annuler</a>' : ''}</div></form></details></section>

<section class="card" id="promo"><h2>Codes promo</h2>${promoRows}
<details class="addbox"${editing ? ' open' : ''}><summary class="btn small">${ico('plus')} ${editing ? `Modifier ${esc(editing.code)}` : 'Créer un code promo'}</summary>
<form method="post" action="/atelier/codes">${editing ? '<input type="hidden" name="update" value="1">' : ''}
<div class="row"><div><label for="p-code">Code</label><input id="p-code" name="code" value="${esc(p.code || '')}" required maxlength="20" placeholder="NOEL, PRINTEMPS27…"${editing ? ' readonly' : ''} style="text-transform:uppercase"></div><div><label for="p-label">Nom (pour vous)</label><input id="p-label" name="label" value="${esc(p.label || '')}" placeholder="Noël 2026"></div></div>
<div class="row3"><div><label for="p-type">Remise</label><select id="p-type" name="type"><option value="percent"${!p.amount ? ' selected' : ''}>en %</option><option value="amount"${p.amount ? ' selected' : ''}>en €</option></select></div><div><label for="p-value">Valeur</label><input id="p-value" name="value" type="number" min="1" max="1000" step="0.5" value="${esc(p.percent || p.amount || '')}" required></div><div><label for="p-max">Utilisations (vide = illimité)</label><input id="p-max" name="maxUses" type="number" min="1" step="1" value="${esc(p.max_uses || '')}"></div></div>
<div class="row"><div><label for="p-from">Du</label><input id="p-from" name="starts" type="date" value="${esc(day(p.starts))}" required></div><div><label for="p-to">Au (inclus)</label><input id="p-to" name="ends" type="date" value="${esc(day(p.expires))}" required></div></div>
<label>Prestations concernées</label><div class="checks">${codeServices.map((s) => `<label><input type="checkbox" name="services" value="${s.id}"${services.includes(s.id) ? ' checked' : ''}> ${esc(s.label)}</label>`).join('')}</div>
<div class="checks"><label><input type="checkbox" name="members" value="1"${p.members ? ' checked' : ''}> Réservé aux membres SOLAR CAR Premium (vérifié avec l’e-mail de leur carte) — à envoyer depuis « Cartes &amp; Premium »</label></div>
<div class="btns"><button name="action" value="promo-save">${editing ? 'Enregistrer' : 'Créer le code'}</button>${editing ? '<a class="btn ghost" href="/atelier/codes#promo">Annuler</a>' : ''}</div></form></details>
<p class="dim">Un code promo se tape dans le même champ que le parrainage, à l’étape du paiement ; un seul code par réservation. Pour une prestation faite sur devis, appliquez la remise vous-même.</p></section>

<section class="card" id="parrainage"><h2>Parrainage</h2><div class="figs"><div class="fig"><b>${list.given}</b><span>codes donnés</span></div><div class="fig"><b>${list.used}</b><span>codes utilisés</span></div><div class="fig"><b>${eur(list.offered)}</b><span>de remises offertes</span></div></div>
<div class="grid"><form method="post" action="/atelier/codes"><h3>Un client utilise un code à l’atelier</h3><label for="u-code">Code</label><input id="u-code" name="code" required autocomplete="off" placeholder="JEAN-7K2QX" style="text-transform:uppercase"><label for="u-client">Client qui en profite</label><input id="u-client" name="client" autocomplete="off" placeholder="Prénom et nom"><div class="btns"><button name="action" value="referral-use">Utiliser</button><button class="ghost" name="action" value="referral-check" formnovalidate>Vérifier seulement</button></div></form>
<form method="post" action="/atelier/codes"><h3>Donner un code à un client</h3><label for="c-first">Prénom du client</label><input id="c-first" name="first" required autocomplete="off"><label for="c-email">E-mail (facultatif)</label><input id="c-email" name="email" type="email" autocomplete="off"><button name="action" value="referral-create">Créer son code</button><p class="dim">Pour un client déjà dans le fichier, créez-le plutôt depuis sa fiche.</p></form></div>
${url.searchParams.get('nouveau') ? `<div class="band"><p class="dim" style="margin:0">Code à donner (SMS, carte…) :</p><p class="big" style="margin:4px 0 0">${esc(url.searchParams.get('nouveau'))}</p></div>` : ''}
${refRows}</section>`;
  return page('Codes et promos', '/atelier/codes', body, url);
}

async function codesPost(req, env, now) {
  const f = await req.formData();
  const g = (k) => String(f.get(k) || '').trim();
  const action = g('action');
  if (action === 'banner-save') {
    const r = await db(env, 'banner/save', { now, id: g('id'), theme: g('theme'), title: g('title'), text: g('text'), cta: g('cta'), code: g('code'), starts: g('starts'), ends: g('ends'), active: !!f.get('active') });
    return back('/atelier/codes', r.ok ? { ok: 'Bandeau enregistré.' } : { err: r.error });
  }
  if (action === 'banner-active') {
    await db(env, 'banner/active', { id: g('id'), active: !!f.get('active') });
    return back('/atelier/codes', { ok: f.get('active') ? 'Bandeau activé.' : 'Bandeau mis en pause.' });
  }
  if (action === 'banner-delete') {
    await db(env, 'banner/delete', { id: g('id') });
    return back('/atelier/codes', { ok: 'Bandeau supprimé.' });
  }
  if (action === 'promo-save') {
    const value = Number(g('value'));
    const r = await db(env, 'promo/save', { now, code: g('code'), label: g('label'), percent: g('type') === 'percent' ? value : 0, amount: g('type') === 'amount' ? value : 0, maxUses: g('maxUses'), starts: g('starts'), ends: g('ends'), services: f.getAll('services').map(String), update: !!f.get('update'), members: !!f.get('members') });
    return r.ok ? back('/atelier/codes', { ok: `Code ${r.code} enregistré.` }) : back('/atelier/codes', { err: r.error });
  }
  if (action === 'promo-active') {
    await db(env, 'promo/active', { code: g('code'), active: !!f.get('active') });
    return back('/atelier/codes', { ok: `Code ${g('code')} ${f.get('active') ? 'activé' : 'mis en pause'}.` });
  }
  if (action === 'referral-use') {
    const who = g('client') || 'client de l’atelier';
    const code = g('code');
    const r = await redeemReferral(env, code, { by: who, ref: `atelier-${now}`, where: 'à l’atelier' }, now);
    return back('/atelier/codes', r.ok ? { ok: `Code ${code.toUpperCase()} utilisé : ${R.referral.amount} € de remise pour ${who}.` } : { err: r.error });
  }
  if (action === 'referral-check') {
    const r = await checkCode(env, g('code'), now);
    if (!r.ok) return back('/atelier/codes', { err: r.error });
    return back('/atelier/codes', { ok: r.kind === 'promo' ? `${r.code} est un code promo actif (${r.percent ? `−${r.percent} %` : `−${r.amount} €`}).` : `Code ${r.code} valable (${r.amount} €, client ${r.owner}) jusqu’au ${dateOf(r.expires)} : pas encore utilisé.` });
  }
  if (action === 'referral-create') {
    if (!g('first')) return back('/atelier/codes', { err: 'Indiquez le prénom du client.' });
    const r = await referralFor(env, { owner: g('first'), email: g('email'), origin: `atelier-${now}` }, now);
    return back('/atelier/codes', { nouveau: r.code, ok: `Code créé pour ${g('first')}.` });
  }
  return back('/atelier/codes', { err: 'Action inconnue.' });
}


// ---------------------------------------------------------------- the professionals (partners)
/** a company of the public directory (recherche-entreprises.api.gouv.fr: free, no key), by its
 *  SIRET or SIREN: { name, legal, address, activity, siret } or null */
const LEGAL_FORMS = { 1000: 'Entrepreneur individuel', 5498: 'EURL', 5499: 'SARL', 5710: 'SAS', 5720: 'SASU', 5599: 'SA', 5202: 'SNC', 6540: 'SCI', 9220: 'Association' };
const NAF = { '45.11Z': 'Commerce de voitures et véhicules légers', '45.19Z': 'Commerce d’autres véhicules automobiles', '45.20A': 'Entretien et réparation de véhicules légers', '45.20B': 'Entretien et réparation d’autres véhicules', '45.31Z': 'Commerce de gros d’équipements automobiles', '45.32Z': 'Commerce de détail d’équipements automobiles', '77.11A': 'Location de courte durée de voitures', '77.11B': 'Location de longue durée de voitures', '49.32Z': 'Transports de voyageurs par taxis', '49.39B': 'Autres transports routiers de voyageurs' };
/** one company of the directory, as the card wants it (the establishment of the SIRET, else the
 *  first one found, else the head office) */
const companyOf = (r, id = '') => {
  const et = (id && (r.matching_etablissements || []).find((e) => e.siret === id)) || (!id && r.matching_etablissements?.[0]) || r.siege || {};
  const nafCode = et.activite_principale || r.activite_principale || '';
  const name = r.nom_raison_sociale || r.nom_complet || '';
  const brand = (et.liste_enseignes || r.siege?.liste_enseignes || [])[0] || '';
  return {
    name: brand && name && brand.toUpperCase() !== name.toUpperCase() ? `${brand} (${name})` : brand || name || r.nom_complet || '',
    legal: LEGAL_FORMS[r.nature_juridique] || '',
    address: et.adresse || r.siege?.adresse || '',
    activity: NAF[nafCode] ? `${NAF[nafCode]} (${nafCode})` : nafCode,
    siret: et.siret || (id.length === 14 ? id : r.siege?.siret || ''),
  };
};
/** the public directory (recherche-entreprises.api.gouv.fr): by SIRET / SIREN (one company), or by
 *  name (8 at most: those of Indre-et-Loire first, else all of France; closed ones left out) */
export async function companySearch(q, fetcher = fetch) {
  const text = String(q || '').trim();
  const id = text.replace(/[\s.]/g, '');
  const isId = /^\d{9}$|^\d{14}$/.test(id);
  if (!isId && text.replace(/\d/g, '').trim().length < 2) return [];
  // the directory limits the shared addresses of Cloudflare (429): tried again twice, a little later
  const ask = async (params) => {
    for (let i = 0; ; i++) {
      const res = await fetcher(`https://recherche-entreprises.api.gouv.fr/search?${new URLSearchParams({ page: '1', ...params })}`, { headers: { accept: 'application/json', 'user-agent': 'solarcar37-atelier' }, signal: AbortSignal.timeout(8000) });
      if (res.status === 429 && i < 2) {
        await new Promise((ok) => setTimeout(ok, i ? 1600 : 700));
        continue;
      }
      if (!res.ok) throw new Error(`annuaire ${res.status}`);
      return (await res.json()).results || [];
    }
  };
  if (isId) {
    const r = (await ask({ q: id, per_page: '1' }))[0];
    console.log('[pros] annuaire SIRET', r ? 'trouvé' : 'rien');
    return r ? [companyOf(r, id)] : [];
  }
  let rows = await ask({ q: text, per_page: '8', departement: '37', etat_administratif: 'A' }).catch((err) => (console.error('[pros] annuaire 37', err.message), []));
  if (!rows.length) rows = await ask({ q: text, per_page: '8', etat_administratif: 'A' });
  console.log('[pros] annuaire', rows.length, 'résultat(s)');
  return rows.map((r) => companyOf(r));
}
export const companyBySiret = async (q, fetcher = fetch) => (/^\d{9}$|^\d{14}$/.test(String(q || '').replace(/[\s.]/g, '')) ? (await companySearch(q, fetcher))[0] || null : null);

const proTerms = async (env) => ({ ...PRO_TERMS, ...((await db(env, 'pros/terms')).terms || {}) });

async function prosPage(env, url, now) {
  const [{ pros }, T] = await Promise.all([db(env, 'pros/list'), proTerms(env)]);
  const card = (p) => `<a class="pro" href="/atelier/pros/${p.id}"><span class="pro__logo">${p.has_logo ? `<img src="/atelier/pros/${p.id}/logo?v=${p.updated}" alt="">` : `<b>${esc(initials({ first: p.name, last: '' }))}</b>`}</span><span><b>${esc(p.name)}</b><small>${esc([p.address.split(' ').slice(-1)[0], p.contact].filter(Boolean).join(' · '))}</small><small>${esc(planText(p, p.discount))}${p.credit > 0 ? ` · crédit ${eur(p.credit)}` : ''}</small></span></a>`;
  const n = (k, label, attrs = '') => `<div><label for="t-${k}">${label}</label><input id="t-${k}" name="${k}" value="${esc(T[k] ?? '')}" ${attrs}></div>`;
  const body = `<h1>Les <em>pros</em></h1><p class="lead">Garages, concessions, loueurs : leur fiche (SIRET, logo, contact) et leur dossier de partenariat en PDF, prêt à remettre.</p>
<div class="btns" style="margin:0 0 18px"><a class="btn" href="/atelier/pros/nouveau">${ico('plus')} Nouveau pro</a></div>
${pros.length ? `<div class="prolist">${pros.map(card).join('')}</div>` : '<section class="card"><p class="empty">Aucun pro pour l’instant : « Nouveau pro », tapez son SIRET, et sa fiche se remplit toute seule.</p></section>'}
<form class="card" method="post" action="/atelier/pros" style="margin-top:22px"><h2>${ico('gear')} Conditions des pros</h2>
<p class="dim" style="margin:-6px 0 14px">Les mêmes pour tous les partenaires, reprises dans chaque dossier.</p>
<div class="row3">${n('discount', 'Remise pro (%)', 'inputmode="decimal"')}${n('volumeDiscount', 'Remise volume (%)', 'inputmode="decimal"')}${n('volumeFrom', 'Volume dès le …e véhicule du mois', 'inputmode="numeric"')}</div>
<div class="row3">${n('travelFrom', 'Déplacement offert dès … véhicules', 'inputmode="numeric"')}${n('kmRate', 'Frais km pour 1 véhicule (€/km)', 'inputmode="decimal" placeholder="ex. 0,60"')}<div></div></div>
<p class="seg__q" style="margin-top:6px">Formule Apporteur (clients envoyés avec le code client du pro)</p>
<div class="row3">${n('refClient', 'Remise du client (%)', 'inputmode="decimal"')}${n('refCredit', 'Crédit du pro (% du prix avant remise)', 'inputmode="decimal"')}${n('refMonths', 'Crédit valable (mois)', 'inputmode="numeric"')}</div>
${n('film', 'Film des vitres teintées (marque, gamme)', 'placeholder="ex. nanocéramique …"')}
<label for="t-filmSpecs">Fiche technique du film (une ligne par point : rejet UV, rejet de chaleur, garantie…)</label><textarea id="t-filmSpecs" name="filmSpecs" data-noemoji style="min-height:96px" placeholder="Rejet des UV : 99 %&#10;Garantie : …">${esc(T.filmSpecs || '')}</textarea>
<button class="small">Enregistrer</button></form>`;
  return page('Pros', '/atelier/pros', body, url, { now });
}

async function proTermsPost(req, env, now) {
  const f = await req.formData();
  const num = (k, d, max) => {
    // (left empty, or not on the form: the default)
    if (String(f.get(k) ?? '').trim() === '') return d;
    const v = Number(String(f.get(k) ?? '').replace(',', '.'));
    return v >= 0 && v <= max ? v : d;
  };
  const set = {
    discount: num('discount', PRO_TERMS.discount, 50),
    volumeDiscount: num('volumeDiscount', PRO_TERMS.volumeDiscount, 60),
    volumeFrom: Math.round(num('volumeFrom', PRO_TERMS.volumeFrom, 100)) || PRO_TERMS.volumeFrom,
    travelFrom: Math.round(num('travelFrom', PRO_TERMS.travelFrom, 50)) || PRO_TERMS.travelFrom,
    kmRate: String(f.get('kmRate') ?? '').trim().slice(0, 12),
    refClient: num('refClient', PRO_TERMS.refClient, 50),
    refCredit: num('refCredit', PRO_TERMS.refCredit, 50),
    refMonths: Math.round(num('refMonths', PRO_TERMS.refMonths, 60)) || PRO_TERMS.refMonths,
    film: String(f.get('film') ?? '').trim().slice(0, 120),
    filmSpecs: String(f.get('filmSpecs') ?? '').replace(/\r\n?/g, '\n').trim().slice(0, 1500),
  };
  await db(env, 'pros/terms', { now, set });
  return back('/atelier/pros', { ok: 'Conditions enregistrées : elles s’appliquent aux prochains dossiers.' });
}

async function proCard(env, url, id, now) {
  let p = id ? (await db(env, 'pro/get', { id })).pro : { discount: 10 };
  const T = await proTerms(env);
  if (id && !p) return page('Pro', '/atelier/pros', '<h1>Fiche introuvable</h1><p><a href="/atelier/pros">Retour aux pros</a></p>', url);
  const qs = url.searchParams;
  let found = '';
  let hits = '';
  const action = id ? `/atelier/pros/${id}` : '/atelier/pros/nouveau';
  const asked = String(qs.get('q') ?? qs.get('siret') ?? '').trim();
  // « Trouver la société »: a SIRET / SIREN fills the card; a name lists the companies to choose from
  if (qs.get('chercher')) {
    p = { ...p, ...Object.fromEntries(['name', 'siret', 'legal', 'address', 'activity', 'contact', 'phone', 'email', 'notes', 'discount'].filter((k) => qs.has(k)).map((k) => [k, qs.get(k)])) };
    try {
      const list = await companySearch(asked);
      const byNumber = /^\d{9}$|^\d{14}$/.test(asked.replace(/[\s.]/g, ''));
      if (list.length && byNumber) {
        const c = list[0];
        p = { ...p, name: c.name || p.name, legal: c.legal || p.legal, address: c.address || p.address, activity: c.activity || p.activity, siret: c.siret || p.siret };
        found = `<p class="msg msg--ok" role="status">${ico('check')} Trouvé dans l’annuaire des entreprises : ${esc(c.name)}. Vérifiez, complétez le contact, puis enregistrez.</p>`;
      } else if (list.length) {
        hits = `<div class="hits">${list.map((c) => `<a class="hit" href="${action}?${new URLSearchParams({ chercher: '1', q: c.siret })}"><b>${esc(c.name)}</b><small>${esc(c.address)}</small><small>SIRET ${esc(c.siret)}${c.activity ? ` · ${esc(c.activity)}` : ''}</small><span class="hit__go">Choisir</span></a>`).join('')}</div>`;
        found = `<p class="msg msg--ok" role="status">${ico('search')} ${list.length} société${list.length > 1 ? 's' : ''} pour « ${esc(asked)} » : touchez la bonne, la fiche se remplit.</p>`;
      } else found = `<p class="msg msg--err" role="alert">${byNumber ? 'Aucune entreprise pour ce numéro : vérifiez le SIRET (14 chiffres) ou le SIREN (9).' : `Aucune société trouvée pour « ${esc(asked)} » : essayez un autre mot du nom, ou le SIRET.`}</p>`;
    } catch (err) {
      console.error('[pros] annuaire', err.message);
      found = '<p class="msg msg--err" role="alert">L’annuaire des entreprises ne répond pas : remplissez la fiche à la main, ou réessayez dans un instant.</p>';
    }
  }
  const v = (k) => esc(p[k] ?? '');
  const field = (k, label, attrs = '') => `<div><label for="p-${k}">${label}</label><input id="p-${k}" name="${k}" value="${v(k)}" ${attrs}></div>`;
  const search = `<form class="card" method="get" action="${action}" data-annuaire data-legal="${esc(JSON.stringify(LEGAL_FORMS))}" data-naf="${esc(JSON.stringify(NAF))}"><h2>${ico('search')} Trouver la société</h2>
<input type="hidden" name="chercher" value="1"><div class="remise remise--btn"><input id="p-q" name="q" value="${esc(asked)}" autocomplete="off" placeholder="SIRET, SIREN ou nom de la société" aria-label="SIRET, SIREN ou nom de la société" enterkeyhint="search"><button class="small">${ico('search')} Rechercher</button></div>
<p class="hint" style="margin:8px 0 0">Le SIRET remplit la fiche tout de suite ; un nom affiche la liste des sociétés (Indre-et-Loire d’abord) : choisissez la bonne. Annuaire officiel des entreprises.</p><p class="hint" data-annuaire-msg aria-live="polite" style="margin:8px 0 0"></p>${hits}</form>`;
  const form = `${search}<form class="card" method="post" action="${action}" enctype="multipart/form-data"><h2>${ico('briefcase')} ${id ? 'La fiche' : 'Nouveau pro'}</h2>
${field('siret', 'SIRET', 'inputmode="numeric" autocomplete="off" placeholder="14 chiffres"')}
${field('name', 'Société', 'required')}
<div class="row">${field('legal', 'Forme juridique')}${field('activity', 'Activité')}</div>
${field('address', 'Adresse')}
<div class="row3">${field('contact', 'Contact (prénom nom)')}${field('phone', 'Téléphone', 'type="tel" inputmode="tel"')}${field('email', 'E-mail', 'type="email" inputmode="email"')}</div>
<div class="row"><div><label for="p-logo">Logo de la société (PNG ou JPG)</label><input id="p-logo" name="logo" type="file" accept="image/png,image/jpeg"></div>${field('discount', 'Remise pro (%)', 'inputmode="decimal"')}</div>
<p class="seg__q" style="margin-top:4px">Formules du partenaire</p>
<input type="hidden" name="formules" value="1"><div class="checks plans">${[
    ['revente', 'Revente', `il amène ses véhicules (ou ceux de ses clients) et refacture : −${String(p.discount ?? 10).replace('.', ',')} % avec son code pro, sa marge`],
    ['apport', 'Apporteur', `il envoie ses clients avec son code client : −${String(T.refClient).replace('.', ',')} % pour eux, ${String(T.refCredit).replace('.', ',')} % crédités sur son compte (${T.refMonths} mois)`],
  ]
    .map(([k, label, hint]) => `<label><input type="checkbox" name="plan" value="${k}"${hasPlan(p, k) ? ' checked' : ''}> <span><b>${label}</b> — ${esc(hint)}</span></label>`)
    .join('')}</div>
<p class="hint plans__none">Aucune case cochée : <b>client pro uniquement</b>. Une société qui fait son propre véhicule et le passe sur sa société : prix public comme un particulier, sans code ni remise, sans espace partenaire.</p>
${p.has_logo ? `<div class="checks"><label><input type="checkbox" name="sans_logo" value="1"> Retirer le logo</label></div>` : ''}
<label for="p-notes">Notes</label><textarea id="p-notes" name="notes" style="min-height:80px">${v('notes')}</textarea>
<button>${ico('check')} Enregistrer</button></form>`;
  let space = '';
  if (id) {
    if (!p.code || !p.ref_code) Object.assign(p, ((x) => ({ code: x.code || p.code || '', ref_code: x.refCode || p.ref_code || '' }))(await db(env, 'pro/code', { id })));
    const m = await db(env, 'pro/month', { id, now });
    const cr = await db(env, 'pro/credit', { id, now });
    const link = p.invite && p.invite_exp > now ? `${url.origin}/pro/invitation/${p.invite}` : '';
    const intl = String(p.phone || '').replace(/\D/g, '').replace(/^0/, '33');
    const say = `Bonjour${p.contact ? ` ${String(p.contact).split(' ')[0]}` : ''}, voici votre accès à l’espace partenaire ${B.name} (convention, carte et code pro, rendez-vous du mois) : ${link}`;
    space = `<section class="card"><h2>${ico('user')} Espace pro</h2>
<dl class="facts">${hasPlan(p, 'revente') ? `<div><dt>Code pro (Revente)</dt><dd><b>${esc(p.code)}</b> · ${p.sign_pro_at ? 'actif' : 'actif dès la signature'}</dd></div>` : ''}${hasPlan(p, 'apport') ? `<div><dt>Code client (Apporteur)</dt><dd><b>${esc(p.ref_code)}</b> · ${p.sign_pro_at ? 'actif' : 'actif dès la signature'}</dd></div><div><dt>Crédit</dt><dd><b>${eur(cr.balance)}</b> disponible${cr.soon ? ` · ${eur(cr.soon)} expire${cr.soon > 1 ? 'nt' : ''} sous 30 jours` : ''}</dd></div>` : ''}<div><dt>Ce mois-ci</dt><dd>${m.n || 0} RDV confirmé${(m.n || 0) > 1 ? 's' : ''} · remise ${esc(m.percent ?? p.discount)} %</dd></div><div><dt>Accès</dt><dd>${p.active ? `Espace créé${p.seen ? ` · vu le ${esc(dateOf(p.seen))}` : ''}` : link ? 'Invitation envoyée, en attente' : 'Pas encore invité'}</dd></div><div><dt>Convention</dt><dd>${p.sign_pro_at ? `Signée par ${esc(p.sign_pro_name)} le ${esc(dateOf(p.sign_pro_at))}` : 'Pas encore signée'}${p.sign_me_at ? ' · contre-signée' : ''}</dd></div></dl>
${link ? `<input readonly value="${esc(link)}" aria-label="Lien d’accès" data-select style="margin-top:12px"><div class="btns"><button type="button" class="small" data-copy="${esc(link)}">Copier le lien</button>${p.phone ? `<a class="btn ghost small" href="sms:${esc(String(p.phone).replace(/[^\d+]/g, ''))}?&body=${encodeURIComponent(say)}">${ico('chat')} SMS</a><a class="btn ghost small" href="https://wa.me/${esc(intl)}?text=${encodeURIComponent(say)}" target="_blank" rel="noopener">WhatsApp</a>` : ''}${p.email ? `<a class="btn ghost small" href="mailto:${esc(p.email)}?subject=${encodeURIComponent(`Votre espace partenaire ${B.name}`)}&body=${encodeURIComponent(say)}">${ico('mail')} E-mail</a>` : ''}<a class="btn ghost small" href="${esc(link)}" target="_blank" rel="noopener">Ouvrir ici</a></div><p class="hint">Valable jusqu’au ${esc(dateOf(p.invite_exp))}. Avec lui, en direct : ouvrez-le sur son téléphone, il choisit son mot de passe (vous ne le voyez pas), signe la convention, et son espace s’installe sur l’écran d’accueil.</p>` : ''}
<div class="btns"><form method="post" action="/atelier/pros/${id}/invitation" class="inline"><button class="${link ? 'ghost ' : ''}small">${ico('send')} ${p.active || link ? 'Nouveau lien d’accès' : 'Créer son accès'}</button></form><a class="btn ghost small" href="/atelier/pros/${id}/convention">Voir la convention</a><a class="btn ghost small" href="/atelier/rdv/nouveau?pro=${id}">${ico('cal')} Nouveau RDV</a></div>
${p.sign_pro_at && !p.sign_me_at ? `<form method="post" action="/atelier/pros/${id}/signer" style="margin-top:16px"><label>Votre contre-signature</label><canvas class="pad" aria-label="Cadre de signature"></canvas><input type="hidden" name="image"><div class="btns"><button class="small">${ico('check')} Contre-signer la convention</button><button type="button" class="ghost small" data-clear>Effacer</button></div></form>` : ''}</section>${creditCard(p, cr, id, now)}`;
  }
  const plain = id && p.plans === 'none';
  if (plain)
    space = `<section class="card"><h2>${ico('briefcase')} Client pro</h2><p class="dim" style="margin:-6px 0 14px">Sans formule partenaire : il paie le prix public, comme un particulier, et ses rendez-vous sont facturés à sa société (raison sociale, SIRET et adresse de cette fiche). Pas de code, pas de remise, pas d’espace partenaire.</p><div class="btns"><a class="btn small" href="/atelier/rdv/nouveau?pro=${id}">${ico('cal')} Nouveau RDV</a>${p.phone ? `<a class="btn ghost small" href="tel:${esc(tel(p.phone))}">${ico('phone')} ${esc(p.phone)}</a>` : ''}${p.email ? `<a class="btn ghost small" href="mailto:${esc(p.email)}">${ico('mail')} E-mail</a>` : ''}</div><p class="hint" style="margin:12px 0 0">Il devient partenaire plus tard ? Cochez une formule ci-contre.</p></section>`;
  const dossier = plain
    ? `${space}<form class="card" method="post" action="/atelier/pros/${id}/supprimer"><details><summary class="danger-link">${ico('trash')} Supprimer cette fiche</summary><div class="checks"><label><input type="checkbox" name="confirme" value="1" required> Je confirme</label></div><button class="danger small">Supprimer</button></details></form>`
    : id
    ? `${space}<form class="card" method="get" action="/atelier/pros/${id}/dossier.pdf" target="_blank"><h2>${ico('download')} Dossier de partenariat</h2>
<p class="dim" style="margin:-6px 0 14px">Un PDF à remettre : vos deux logos, le mot d’accueil, les conditions (remise, volume, déplacement), puis une page par prestation avec prix public, prix pro et prix volume.</p>
<div class="checks">${Object.entries(SHEETS).map(([k, label]) => `<label><input type="checkbox" name="s" value="${k}" checked> ${esc(label)}</label>`).join('')}<label><input type="checkbox" disabled> Detailing (tarifs à venir)</label></div>
<button>${ico('download')} Préparer le dossier PDF</button>
<p class="hint">S’ouvre dans un nouvel onglet : enregistrez-le, imprimez-le ou partagez-le.</p></form>
<form class="card" method="post" action="/atelier/pros/${id}/supprimer"><details><summary class="danger-link">${ico('trash')} Supprimer cette fiche</summary><div class="checks"><label><input type="checkbox" name="confirme" value="1" required> Je confirme</label></div><button class="danger small">Supprimer</button></details></form>`
    : '';
  const head = id ? `<div class="qhead"><span class="avatar avatar--logo" aria-hidden="true">${p.has_logo ? `<img src="/atelier/pros/${id}/logo?v=${p.updated}" alt="">` : esc(initials({ first: p.name, last: '' }))}</span><div><h1>${esc(p.name)}</h1><span class="dim">${esc([p.activity, p.siret ? `SIRET ${p.siret}` : ''].filter(Boolean).join(' · '))}</span></div></div>` : '<h1>Nouveau <em>pro</em></h1>';
  const body = `<a class="crumb" href="/atelier/pros">${ico('back')} Pros</a>
${head}${found}<div class="grid">${id ? `<div>${dossier}</div><div>${form}</div>` : `<div>${form}</div><div></div>`}</div>`;
  return page(id ? p.name : 'Nouveau pro', '/atelier/pros', body, url, { now });
}

// ---------------------------------------------------------------- the book of receipts
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
/** the month asked (?mois=2026-11) or the year (?annee=2026), as moments in Paris */
function recettesSpan(url, now) {
  const year = /^\d{4}$/.test(url.searchParams.get('annee') || '') ? url.searchParams.get('annee') : '';
  if (year) return { key: year, label: `l’année ${year}`, from: zonedToUtcAt(`${year}-01-01`, '00:00'), to: zonedToUtcAt(`${Number(year) + 1}-01-01`, '00:00'), year };
  const month = /^\d{4}-\d{2}$/.test(url.searchParams.get('mois') || '') ? url.searchParams.get('mois') : paris(now).date.slice(0, 7);
  const next = addDays(`${month}-01`, 32).slice(0, 7);
  return { key: month, label: `${MONTHS[Number(month.slice(5)) - 1]} ${month.slice(0, 4)}`, from: zonedToUtcAt(`${month}-01`, '00:00'), to: zonedToUtcAt(`${next}-01`, '00:00'), month };
}
/** a CSV for Excel (« ; », the formulas made harmless) */
const csvCell = (v) => {
  let s = String(v ?? '').replace(/\r?\n/g, ' ');
  if (/^[=+\-@\t]/.test(s) && !/^-?\d/.test(s)) s = `'${s}`;
  return /[;"]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const csvText = (head, rows) => '\uFEFF' + [head, ...rows].map((r) => r.map(csvCell).join(';')).join('\r\n') + '\r\n';
const recettesCsv = (rows) =>
  csvText(
    ['Date', 'Client', 'Prestation', 'Mode de règlement', 'Montant (€)', 'Référence'],
    rows.map((r) => [paris(r.at).date.split('-').reverse().join('/'), r.who, r.what, HOW[r.how] || r.how, String(r.amount.toFixed(2)).replace('.', ','), r.ref])
  );

async function recettesPage(env, url, now) {
  const span = recettesSpan(url, now);
  const yearKey = (span.month || span.year).slice(0, 4);
  const [r, y] = await Promise.all([db(env, 'recettes', { from: span.from, to: span.to }), db(env, 'recettes', { from: zonedToUtcAt(`${yearKey}-01-01`, '00:00'), to: Math.min(zonedToUtcAt(`${Number(yearKey) + 1}-01-01`, '00:00'), now + 86400000) })]);
  const prev = span.month ? addDays(`${span.month}-01`, -1).slice(0, 7) : '';
  const next = span.month ? addDays(`${span.month}-01`, 32).slice(0, 7) : '';
  const rows = r.rows
    .map((x) => `<tr><td>${esc(paris(x.at).date.split('-').reverse().join('/'))}<small>${esc(hour(paris(x.at).time))}</small></td><td><b>${esc(x.who)}</b><small>${esc(x.what)}</small></td><td class="hide-s">${esc(HOW[x.how] || x.how)}</td><td class="n${x.amount < 0 ? ' neg' : ''}">${eur(x.amount)}<small class="show-s">${esc(HOW[x.how] || x.how)}</small></td></tr>`)
    .join('');
  const body = `<div class="pagehead"><h1>Livre des <em>recettes</em></h1><a class="btn ghost small" href="/atelier/recettes.csv?${span.month ? `mois=${span.month}` : `annee=${span.year}`}">${ico('download')} Exporter pour Excel</a></div>
${GESTION.nav('/atelier/recettes')}<p class="lead">Chaque encaissement, dans l’ordre : acomptes payés en ligne, paiements à l’atelier (carte, espèces, chèque, virement), factures sans rendez-vous une fois validées dans Abby, cartes cadeaux vendues, adhésions Premium, et les remboursements en négatif. C’est le registre que doit tenir un micro-entrepreneur.</p>
<div class="monthnav">${span.month ? `<a class="btn ghost small" href="/atelier/recettes?mois=${prev}" aria-label="Mois précédent">‹</a><b>${esc(cap(span.label))}</b><a class="btn ghost small" href="/atelier/recettes?mois=${next}" aria-label="Mois suivant">›</a>` : `<b>${esc(cap(span.label))}</b>`}<a class="btn ghost small" href="/atelier/recettes?annee=${yearKey}">Toute l’année ${yearKey}</a></div>
<div class="figs figs--eur"><div class="fig"><b>${eur(r.total)}</b><span>encaissés en ${esc(span.label)}</span></div>${Object.entries(r.byHow)
    .map(([k, v]) => `<div class="fig"><b>${eur(v)}</b><span>${esc(HOW[k] || k)}</span></div>`)
    .join('')}<div class="fig"><b>${eur(y.total)}</b><span>depuis le 1er janvier ${yearKey} (chiffre d’affaires encaissé)</span></div></div>
<section class="card">${rows ? `<table class="recettes"><thead><tr><th>Date</th><th>Client · prestation</th><th class="hide-s">Mode</th><th class="n">Montant</th></tr></thead><tbody>${rows}</tbody><tfoot><tr><td colspan="2"><b>Total</b></td><td class="hide-s"></td><td class="n"><b>${eur(r.total)}</b></td></tr></tfoot></table>` : '<p class="empty">Aucun encaissement sur cette période.</p>'}</section>
<section class="card"><h2>${ico('download')} Votre copie de sécurité</h2><p class="dim" style="margin:-6px 0 12px">Tout est enregistré dans l’atelier, sur les serveurs de Cloudflare (copiés sur plusieurs machines). Par sécurité, et parce que ce registre se garde 10 ans, l’atelier vous envoie aussi chaque 1er du mois un e-mail avec le livre des recettes du mois passé et une sauvegarde complète (clients, rendez-vous, devis) en fichiers Excel : gardez ces e-mails.</p>
<form method="post" action="/atelier/recettes/sauvegarde"><button class="small">${ico('send')} M’envoyer la sauvegarde maintenant</button></form></section>`;
  return page('Livre des recettes', '/atelier/recettes', body, url, { now });
}

/** the 1st of the month (or on demand): the last month's book of receipts and a backup of the
 *  file (clients, appointments, quotes), e-mailed to the workshop as Excel files — its own copy,
 *  kept in its mailbox */
export async function monthlyBackup(env, now = Date.now(), { force = false } = {}) {
  const month = force ? paris(now).date.slice(0, 7) : paris(now - 86400000).date.slice(0, 7);
  if (!env.RESEND_API_KEY || !env.NOTIFY_TO) return { ok: false, error: 'Envoi d’e-mail non configuré.' };
  if (!force && !(await db(env, 'backup/mark', { month })).ok) return { ok: true, skipped: true };
  const span = recettesSpan(new URL(`https://x/?mois=${month}`), now);
  const year = month.slice(0, 4);
  const [r, ry, cl, bk, qs, ex] = await Promise.all([
    db(env, 'recettes', { from: span.from, to: span.to }),
    db(env, 'recettes', { from: zonedToUtcAt(`${year}-01-01`, '00:00'), to: span.to }),
    db(env, 'clients/list', { all: true, now }),
    db(env, 'bookings/list', { from: '2000-01-01', to: '2100-01-01', all: true, desc: true }),
    db(env, 'quotes/list', { now, all: true }),
    db(env, 'gestion/expenses', { from: `${year}-01-01`, to: `${year}-12-31`, now }),
  ]);
  const spent = Math.round(ex.rows.filter((x) => x.date.startsWith(month)).reduce((a, x) => a + x.amount, 0) * 100) / 100;
  const { dues } = await db(env, 'gestion/dues', { month, ca: r.total, now });
  const day = (ms) => (ms ? paris(ms).date.split('-').reverse().join('/') : '');
  const files = [
    [`livre-des-recettes-${month}.csv`, recettesCsv(r.rows)],
    [`livre-des-recettes-${year}-cumul.csv`, recettesCsv(ry.rows)],
    ...(ex.rows.length ? [[`depenses-${year}.csv`, GESTION.expensesCsv(ex.rows)]] : []),
    [`clients-${month}.csv`, csvText(['Prénom', 'Nom', 'Société', 'E-mail', 'Téléphone', 'Véhicule(s)', 'Immatriculation', 'Nous a connus', 'Notes', 'Premier contact'], (cl.clients || []).map((c) => [c.first, c.last, c.company || '', c.email, c.phone, c.vehicles, c.plate, c.source, c.notes, day(c.created)]))],
    [`rendez-vous-${month}.csv`, csvText(['Date', 'Heure', 'Client', 'Véhicule', 'Prestations', 'Total (€)', 'Réglé (€)', 'Annulé'], (bk.bookings || []).filter((b) => b.live).map((b) => [b.date.split('-').reverse().join('/'), b.time, [b.first, b.last].filter(Boolean).join(' '), b.vehicle, itemsOf(b).map((i) => i.label).join(' + '), String(b.total).replace('.', ','), String(b.paid).replace('.', ','), b.cancelled ? 'oui' : '']))],
    [`devis-${month}.csv`, csvText(['N°', 'Date', 'Client', 'Véhicule', 'Prestations', 'Statut', 'Montant (€)'], (qs.quotes || []).map((q) => [q.id, day(q.at), q.company ? `${q.company} · ${name(q)}` : name(q), q.vehicle, q.services, QUOTE_STATUS[q.status] || q.status, q.amount ? String(q.amount).replace('.', ',') : '']))],
  ];
  const label = span.label;
  const to = env.NOTIFY_TO.split(',').map((x) => x.trim()).filter(Boolean);
  await send(env, {
    to,
    subject: `Livre des recettes — ${label} · sauvegarde de l’atelier`,
    html: mailShell(
      `Livre des recettes — ${label}`,
      `<p style="margin:0 0 12px;font-size:15px;line-height:1.6;color:#111">Encaissé en ${esc(label)} : <b>${esc(eur(r.total))}</b>${Object.entries(r.byHow).length ? ` (${esc(Object.entries(r.byHow).map(([k, v]) => `${HOW[k] || k} ${eur(v)}`).join(' · '))})` : ''}. Depuis le 1er janvier : <b>${esc(eur(ry.total))}</b>.</p>
<p style="margin:0 0 12px;font-size:15px;line-height:1.6;color:#111">Dépenses notées : <b>${esc(eur(spent))}</b>. Cotisations URSSAF à mettre de côté sur ce mois : environ <b>${esc(eur(dues))}</b>. Il vous reste : <b>${esc(eur(r.total - spent - dues))}</b>.</p>
<p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#111">En pièces jointes, à ouvrir avec Excel : le livre des recettes du mois et le cumul de l’année, puis une sauvegarde complète de l’atelier (clients, rendez-vous, devis${ex.rows.length ? ', dépenses' : ''}).</p>
<p style="margin:0;font-size:13px;line-height:1.55;color:#77736b">Gardez cet e-mail : c’est votre copie de sécurité. Le livre des recettes se conserve 10 ans.</p>`
    ),
    attachments: files.map(([filename, text]) => ({ filename, content: b64(new TextEncoder().encode(text)) })),
  });
  return { ok: true, to: to.join(', '), month };
}

// ---------------------------------------------------------------- the social networks
// (the videos are scheduled in Metricool; here: the calendar of what is prepared, the ideas, the shots)
const METRICOOL = 'https://app.metricool.com/planner?blogId=7498375';
const fullCaption = (i) => [i.caption, '📲 Réserve ton créneau, lien en bio. Vouvray (37)', [i.tags, '#solarcar37 #tours #vouvray #touraine'].filter(Boolean).join(' ')].filter(Boolean).join('\n\n');
/** an idea of the bank as an item of the calendar (its script and its caption ready) */
const ideaItem = (idea, date, slot, status = 'idee') =>
  idea
    ? { date, slot, format: idea.format, status, idea: idea.id, title: idea.title, hook: idea.hook, script: [...idea.beats.map((b, i) => `${i + 1}. ${b}`), '', 'À filmer :', ...idea.shots.map((s) => `• ${s}`)].join('\n'), caption: idea.format === 'story' ? '' : fullCaption(idea) }
    : { date, slot, format: 'reel', status };
/** the settings of « Réseaux »: the Drive folder of the rushes, the videos a day */
const socialCfg = async (env) => ({ perDay: PER_DAY, ...((await db(env, 'social/settings', {})).settings || {}) });
const folderOf = (link) => (String(link || '').match(/folders\/([A-Za-z0-9_-]{10,})/) || String(link || '').match(/[?&]id=([A-Za-z0-9_-]{10,})/) || [])[1] || '';
const statusName = (k) => STATUSES.find(([x]) => x === k)?.[1] || '';
/** an item's dot: green scheduled, pale green published, gold being prepared */
const dotOf = (it) => (!it ? 'none' : it.status === 'publie' ? 'pub' : it.status === 'programme' ? 'mc' : 'app');
/** an idea for an empty slot: its kind (the transformation at 10 h…), not used lately */
const suggest = (slotIndex, date, used) => {
  const kinds = [['transfo'], ['conseil', 'jeu'], ['satisf', 'coulisses', 'offre']][slotIndex] || ['transfo'];
  const pool = IDEAS.filter((i) => i.format !== 'story' && kinds.includes(i.cat));
  const start = (Number(date.replace(/-/g, '')) * 7 + slotIndex) % pool.length;
  for (let k = 0; k < pool.length; k++) {
    const idea = pool[(start + k) % pool.length];
    if (!used.has(idea.id)) {
      used.add(idea.id);
      return idea;
    }
  }
  return pool[start];
};

/** the home page's card: today's three videos, the cars to film */
async function socialToday(env, now, cars) {
  const today = paris(now).date;
  const { items } = await db(env, 'social/items', { from: today, to: today });
  const slots = SLOTS.map((s) => {
    const it = items.find((i) => i.slot === s.time && i.format !== 'story');
    if (it) return `<a class="soc__s soc__s--${dotOf(it) === 'app' ? 'app' : dotOf(it)}" href="/atelier/reseaux/contenu/${it.id}"><small>${esc(s.label)} · ${esc(statusName(it.status))}</small><b>${esc(it.title || 'Sans titre')}</b></a>`;
    return `<a class="soc__s" href="/atelier/reseaux#cal"><small>${esc(s.label)} · ${esc(s.role)}</small><b>Rien de prévu</b></a>`;
  });
  return `<section class="card soc"><div class="ca__head"><h2>${ico('video')} Réseaux du jour</h2><a class="btn small" href="/atelier/reseaux">${ico('camera')} ${cars ? `À filmer : ${cars} voiture${cars > 1 ? 's' : ''}` : 'Ouvrir'}</a></div><div class="soc__slots">${slots.join('')}</div></section>`;
}

async function socialPage(env, url, now) {
  const cfg = await socialCfg(env);
  const today = paris(now).date;
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i));
  const [{ items }, { ideas: recent }, todays, files] = await Promise.all([
    db(env, 'social/items', { from: today, to: days.at(-1) }),
    db(env, 'social/recent-ideas', { from: addDays(today, -7) }),
    db(env, 'bookings/list', { from: today, to: today }).catch(() => ({ bookings: [] })),
    folderOf(cfg.drive) ? driveFiles(env, folderOf(cfg.drive), 12).then((f) => ({ ok: true, f }), (err) => ({ ok: false, err: err.message })) : Promise.resolve(null),
  ]);
  const used = new Set([...recent, ...items.map((i) => i.idea).filter(Boolean)]);
  const per = Number(cfg.perDay) || PER_DAY;
  const vids = (d) => items.filter((i) => i.date === d && i.format !== 'story').length;
  const cell = (d, s, si) => {
    const it = items.filter((i) => i.date === d && i.slot === s.time && i.format !== 'story');
    if (it.length) return it.map((i) => `<a class="sc sc--app sc--${esc(i.status)}" href="/atelier/reseaux/contenu/${i.id}"><span><b>${esc(i.title || 'Sans titre')}</b><small>${esc(FORMATS[i.format] || '')} · ${esc(statusName(i.status))}</small></span></a>`).join('');
    const idea = suggest(si, d, used);
    return `<form method="post" action="/atelier/reseaux/planifier" class="sc sc--empty"><input type="hidden" name="date" value="${d}"><input type="hidden" name="slot" value="${s.time}"><input type="hidden" name="idea" value="${esc(idea.id)}"><span><b>Rien de prévu</b><small>Idée : <a href="/atelier/reseaux/idees?cat=${esc(idea.cat)}&amp;idee=${esc(idea.id)}#${esc(idea.id)}">${esc(idea.title)}</a></small></span><span class="sc__go"><button class="small">${ico('plus')} Planifier cette idée</button><a class="btn ghost small" href="/atelier/reseaux/contenu/nouveau?date=${d}&amp;slot=${s.time}">Une autre</a></span></form>`;
  };
  const stories = (d) => {
    const list = items.filter((i) => i.date === d && i.format === 'story');
    return `<span class="sday__st${list.length ? '' : ' is-zero'}">${list.length} stor${list.length > 1 ? 'ies' : 'y'}</span>${list.map((i) => `<a class="sday__story" href="/atelier/reseaux/contenu/${i.id}">${esc(i.title || 'Story')}</a>`).join('')}`;
  };
  // the 14 days at a glance (a dot per slot), the chosen day in full
  const sel = days.includes(url.searchParams.get('jour')) ? url.searchParams.get('jour') : today;
  const dot = (d, s) => dotOf(items.find((i) => i.date === d && i.slot === s.time && i.format !== 'story'));
  const strip = `<div class="sstrip">${days.map((d) => `<a class="sd${d === sel ? ' is-on' : ''}${d === today ? ' is-today' : ''}" href="/atelier/reseaux?jour=${d}#cal"${d === sel ? ' aria-current="date"' : ''}><small>${esc(dayLabel(d, { weekday: 'short' }).replace('.', ''))}</small><b>${esc(d.slice(8).replace(/^0/, ''))}</b><span class="sd__dots">${SLOTS.map((s) => `<i class="sd__dot sd__dot--${dot(d, s)}"></i>`).join('')}</span></a>`).join('')}</div>`;
  const detail = `<div class="sday"><div class="sday__d"><b>${esc(sel === today ? 'Aujourd’hui' : cap(dayLabel(sel, { weekday: 'long', day: 'numeric', month: 'long' })))}</b><small>${vids(sel)}/${per} vidéos prévues</small>${stories(sel)}<a class="sday__add" href="/atelier/reseaux/contenu/nouveau?date=${sel}&amp;slot=&amp;format=story">${ico('plus')} Une story</a></div>${SLOTS.map((s, si) => `<div class="sday__s"><span class="sday__t">${esc(s.label)} · ${esc(s.role)}</span>${cell(sel, s, si)}</div>`).join('')}</div>`;
  // what to film today: each appointment of the day, its shots for the formats that work
  const shotsFor = (b) => {
    const text = itemsOf(b).map((i) => `${i.label} ${i.detail || ''}`).join(' ');
    return SHOTS.filter((s) => s.re.test(text));
  };
  const film = (todays.bookings || []).filter((b) => !b.cancelled && b.live);
  const filmHtml = film.length
    ? film
        .map((b) => `<div class="film"><p class="film__car"><b>${esc(hour(b.time))} · ${esc(b.vehicle || 'Véhicule')}</b> <span class="dim">${esc(name(b))}</span></p>${shotsFor(b).map((s) => `<p class="film__k">${esc(s.label)}</p><ul class="film__shots">${s.shots.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`).join('') || '<p class="dim">Plans de la prestation : arrivée, travail en cours, résultat, remise des clés.</p>'}</div>`)
        .join('')
    : '<p class="empty">Pas de rendez-vous aujourd’hui : une vidéo face caméra (un conseil, une question fréquente) ou des plans des réalisations passées.</p>';
  const head = `<div class="pagehead"><h1>Réseaux <em>sociaux</em></h1><div class="btns"><a class="btn small" href="/atelier/reseaux/idees">${ico('bolt')} Idées et scripts</a>${cfg.drive ? `<a class="btn ghost small" href="${esc(cfg.drive)}" target="_blank" rel="noopener">${ico('file')} Rushs (Drive)</a>` : ''}<a class="btn ghost small" href="${METRICOOL}" target="_blank" rel="noopener">${ico('cal')} Metricool</a><a class="btn ghost small" href="/atelier/reseaux/reglages" aria-label="Réglages">${ico('gear')}</a></div></div>`;
  const drive = files ? `<section class="card"><h2>${ico('file')} Derniers rushs du Drive</h2>${files.ok ? (files.f.length ? `<div class="rushs">${files.f.map((f) => `<a class="rush" href="${esc(f.webViewLink)}" target="_blank" rel="noopener">${f.thumbnailLink ? `<img src="${esc(f.thumbnailLink)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<span class="rush__ico">${ico(/video/.test(f.mimeType) ? 'video' : 'file')}</span>`}<small>${esc(f.name)}</small><small class="dim">${esc(dateOf(Date.parse(f.createdTime)))}</small></a>`).join('')}</div>` : '<p class="empty">Le dossier est vide pour l’instant.</p>') : `<p class="msg msg--warn">Le dossier n’est pas lisible : ${esc(files.err)}. Partagez-le (lecture) avec ${esc(serviceEmail(env))}.</p>`}</section>` : '';
  const body = `${head}<p class="lead">${per} vidéos par jour à vos meilleurs horaires (10 h, 12 h, 18 h), ce qu’il faut filmer avec les voitures du jour, et une idée prête pour chaque créneau vide.</p>
<section class="card"><h2>${ico('camera')} À filmer aujourd’hui</h2><p class="dim" style="margin:-6px 0 12px">Les plans à prendre pendant les rendez-vous du jour. Toujours l’accord du client, et la plaque cachée au montage.</p>${filmHtml}</section>
<section class="card" id="cal"><h2>${ico('cal')} Calendrier des 14 jours</h2>${strip}<p class="sleg"><span><i class="sd__dot sd__dot--app"></i>en préparation</span><span><i class="sd__dot sd__dot--mc"></i>programmé</span><span><i class="sd__dot sd__dot--pub"></i>publié</span><span><i class="sd__dot sd__dot--none"></i>vide</span></p>${detail}<p class="hint" style="margin:12px 0 0">« Planifier cette idée » la met dans le calendrier avec son script et sa légende. Une fois la vidéo programmée dans Metricool, passez-la en « Programmé » : le point devient vert.</p></section>
${drive}`;
  return page('Réseaux sociaux', '/atelier/reseaux', body, url, { now });
}

async function ideasPage(env, url, now) {
  const cat = Object.hasOwn(CATEGORIES, url.searchParams.get('cat') || '') ? url.searchParams.get('cat') : '';
  const list = IDEAS.filter((i) => !cat || i.cat === cat);
  const today = paris(now).date;
  const card = (i) => `<article class="card idea" id="${esc(i.id)}"><p class="idea__k">${esc(CATEGORIES[i.cat])} · ${esc(FORMATS[i.format])}</p><h2>${esc(i.title)}</h2>
<p class="idea__hook">« ${esc(i.hook)} »</p>
<details class="idea__more"${url.searchParams.get('idee') === i.id ? ' open' : ''}><summary>Script, plans à filmer, légende</summary>
<ol class="idea__beats">${i.beats.map((b) => `<li>${esc(b)}</li>`).join('')}</ol>
<p class="idea__s"><b>À filmer :</b> ${esc(i.shots.join(' · '))}</p>
${i.format === 'story' ? '' : `<details class="idea__cap"><summary>La légende</summary><p>${esc(fullCaption(i)).replace(/\n/g, '<br>')}</p><button type="button" class="ghost small" data-copy="${esc(fullCaption(i))}">Copier la légende</button></details>`}
<form method="post" action="/atelier/reseaux/planifier" class="idea__plan"><input type="hidden" name="idea" value="${esc(i.id)}"><input type="date" name="date" value="${today}" aria-label="Jour"><select name="slot" aria-label="Créneau">${SLOTS.map((s) => `<option value="${s.time}">${esc(s.label)} · ${esc(s.role)}</option>`).join('')}</select><button class="small">${ico('plus')} Planifier</button></form></details></article>`;
  const body = `<a class="crumb" href="/atelier/reseaux">${ico('back')} Réseaux</a><h1>Idées <em>et scripts</em></h1><p class="lead">${IDEAS.length} idées prêtes à tourner : l’accroche des 2 premières secondes, le déroulé plan par plan, ce qu’il faut filmer, et la légende avec les hashtags.</p>
<nav class="chips" aria-label="Thèmes"><a href="/atelier/reseaux/idees"${cat ? '' : ' aria-current=page'}>Toutes <b>${IDEAS.length}</b></a>${Object.entries(CATEGORIES).map(([k, v]) => `<a href="/atelier/reseaux/idees?cat=${k}"${cat === k ? ' aria-current=page' : ''}>${esc(v)} <b>${IDEAS.filter((i) => i.cat === k).length}</b></a>`).join('')}</nav>
<section class="card trends"><h2>${ico('bolt')} Ce qui marche en ce moment</h2><ul class="implist">${TRENDS.rules.map((r) => `<li>${esc(r)}</li>`).join('')}</ul><div class="trends__f">${TRENDS.formats.map(([t, d]) => `<p><b>${esc(t)}</b><span>${esc(d)}</span></p>`).join('')}</div><p class="hint" style="margin:10px 0 0">Mis à jour le ${esc(dateOf(Date.parse(`${TRENDS.updated}T12:00:00Z`)))}.</p></section>
<div class="ideas">${list.map(card).join('')}</div>`;
  return page('Idées et scripts', '/atelier/reseaux', body, url, { now });
}

async function socialItemPage(env, url, id, now) {
  let it = id ? (await db(env, 'social/item', { id })).item : null;
  if (id && !it?.id) return back('/atelier/reseaux', { err: 'Contenu introuvable.' });
  const q = url.searchParams;
  if (!it) {
    it = ideaItem(IDEAS.find((x) => x.id === q.get('idea')), q.get('date') || paris(now).date, q.has('slot') ? q.get('slot') : SLOTS[0].time);
    if (Object.hasOwn(FORMATS, q.get('format') || '')) it.format = q.get('format');
  }
  const opt = (list, cur) => list.map(([k, v]) => `<option value="${esc(k)}"${cur === k ? ' selected' : ''}>${esc(v)}</option>`).join('');
  const body = `<a class="crumb" href="/atelier/reseaux">${ico('back')} Réseaux</a><h1>${id ? esc(it.title || 'Contenu') : 'Nouvelle <em>idée</em>'}</h1>
<form class="card" method="post" action="/atelier/reseaux/contenu/${id || 'nouveau'}">
<div class="row3"><div><label for="s-date">Jour</label><input id="s-date" type="date" name="date" value="${esc(it.date || '')}"></div><div><label for="s-slot">Créneau</label><select id="s-slot" name="slot">${opt([...SLOTS.map((s) => [s.time, `${s.label} · ${s.role}`]), ['', 'Autre heure']], it.slot || '')}</select></div><div><label for="s-format">Format</label><select id="s-format" name="format">${opt(Object.entries(FORMATS), it.format)}</select></div></div>
<label for="s-status">Où en est-il ?</label><div class="seg seg--6 status-seg">${STATUSES.map(([k, v]) => `<label><input type="radio" name="status" value="${k}"${(it.status || 'idee') === k ? ' checked' : ''}><span><b>${esc(v)}</b></span></label>`).join('')}</div>
<label for="s-title">Titre</label><input id="s-title" name="title" value="${esc(it.title || '')}" placeholder="ex. Audi A7 : le reflet sur la lunette">
<label for="s-hook">Accroche (le texte des 2 premières secondes)</label><input id="s-hook" name="hook" value="${esc(it.hook || '')}">
<label for="s-script">Script et plans à filmer</label><textarea id="s-script" name="script" style="min-height:170px">${esc(it.script || '')}</textarea>
<div class="msghead"><label for="s-cap">Légende</label>${it.caption ? `<button type="button" class="ghost small" data-copy="${esc(it.caption)}">Copier la légende</button>` : ''}</div><textarea id="s-cap" name="caption" style="min-height:140px">${esc(it.caption || '')}</textarea>
<label for="s-drive">Lien Drive de la vidéo (facultatif)</label><input id="s-drive" name="drive" value="${esc(it.drive || '')}" placeholder="https://drive.google.com/…">
<label for="s-notes">Notes</label><textarea id="s-notes" name="notes" style="min-height:70px">${esc(it.notes || '')}</textarea>
<input type="hidden" name="idea" value="${esc(it.idea || '')}">
<div class="btns"><button>${ico('check')} Enregistrer</button><a class="btn ghost" href="${METRICOOL}" target="_blank" rel="noopener">${ico('cal')} Programmer dans Metricool</a>${it.drive ? `<a class="btn ghost" href="${esc(it.drive)}" target="_blank" rel="noopener">${ico('video')} La vidéo</a>` : ''}</div></form>
${id ? `<form method="post" action="/atelier/reseaux/contenu/${id}/supprimer" class="card"><details><summary class="danger-link">${ico('trash')} Retirer du calendrier</summary><button class="danger small">Retirer</button></details></form>` : ''}`;
  return page(it.title || 'Contenu', '/atelier/reseaux', body, url, { now });
}

async function socialSettingsPage(env, url, now) {
  const cfg = await socialCfg(env);
  const sa = serviceEmail(env);
  const body = `<a class="crumb" href="/atelier/reseaux">${ico('back')} Réseaux</a><h1>Réglages des <em>réseaux</em></h1>
<form class="card" method="post" action="/atelier/reseaux/reglages"><h2>${ico('file')} Google Drive</h2>
<p class="dim" style="margin:-6px 0 12px">Le dossier où vous déposez les rushs depuis le téléphone (l’app Google Drive). Pour que l’atelier affiche les derniers fichiers : dans Drive, partagez le dossier en lecture avec <b>${esc(sa || 'le compte de service de l’atelier')}</b>${sa ? ` <button type="button" class="ghost small" data-copy="${esc(sa)}">Copier l’adresse</button>` : ''}.</p>
<label for="m-drive">Lien du dossier Drive</label><input id="m-drive" name="drive" value="${esc(cfg.drive || '')}" placeholder="https://drive.google.com/drive/folders/…">
<h2 style="margin-top:22px">${ico('clock')} Rythme</h2>
<label for="m-per">Vidéos par jour (hors stories)</label><input id="m-per" name="perDay" type="number" min="1" max="6" value="${esc(String(cfg.perDay || PER_DAY))}">
<button>${ico('check')} Enregistrer</button></form>`;
  return page('Réglages des réseaux', '/atelier/reseaux', body, url, { now });
}

async function socialSettingsPost(req, env, now) {
  const f = await req.formData();
  const g = (k) => String(f.get(k) ?? '').trim();
  await db(env, 'social/settings', { set: { drive: g('drive').slice(0, 400), perDay: Math.max(1, Math.min(6, Number(g('perDay')) || PER_DAY)) }, now });
  // a quick check of the folder
  const folder = folderOf(g('drive'));
  const note = folder ? await driveFiles(env, folder, 1).then(() => ' Dossier Drive lisible ✓', () => ` Dossier Drive pas encore lisible : partagez-le avec ${serviceEmail(env)}.`) : '';
  return back('/atelier/reseaux/reglages', { ok: `Réglages enregistrés.${note}` });
}

// ---------------------------------------------------------------- Stripe: the money paid online
/** « Paiements Stripe »: what is on Stripe (available, pending and when), the payout schedule to
 *  the bank, what Stripe still asks for, the last payments and payouts — to see why a deposit is
 *  long to reach the bank account */
async function stripePage(env, url, now) {
  const cents = (n) => eur((Number(n) || 0) / 100);
  const day = (s) => (s ? dateOf(Number(s) * 1000) : '—');
  const [bal, txs, pays, acct] = await Promise.all([getBalance(env), getBalanceTransactions(env, 15), getPayouts(env, 10), getAccount(env)].map((p) => p.then((x) => ({ ok: true, x })).catch((err) => ({ ok: false, err: err.message }))));
  const failed = [bal, txs, pays, acct].filter((r) => !r.ok);
  const sum = (list) => (list || []).filter((x) => x.currency === 'eur').reduce((a, x) => a + x.amount, 0);
  const sch = acct.ok ? acct.x.settings?.payouts?.schedule || {} : null;
  const WEEK = { monday: 'lundi', tuesday: 'mardi', wednesday: 'mercredi', thursday: 'jeudi', friday: 'vendredi', saturday: 'samedi', sunday: 'dimanche' };
  const schedule = !sch
    ? 'inconnu (Stripe n’a pas répondu)'
    : sch.interval === 'manual'
      ? 'manuel : l’argent reste sur Stripe tant que vous ne lancez pas le virement vous-même'
      : sch.interval === 'weekly'
        ? `un virement par semaine, le ${WEEK[sch.weekly_anchor] || sch.weekly_anchor}`
        : sch.interval === 'monthly'
          ? `un virement par mois, le ${sch.monthly_anchor}`
          : `tous les jours, ${sch.delay_days || '?'} jours après chaque paiement`;
  const due = acct.ok ? [...(acct.x.requirements?.past_due || []), ...(acct.x.requirements?.currently_due || [])] : [];
  const blocked = acct.ok && (acct.x.payouts_enabled === false || acct.x.requirements?.disabled_reason);
  // the verdict, in a few words
  const notes = [];
  if (blocked) notes.push(['err', `Stripe a bloqué les virements vers votre banque${acct.x.requirements?.disabled_reason ? ` (${acct.x.requirements.disabled_reason})` : ''} : ouvrez votre tableau de bord Stripe, il indique ce qu’il manque.`]);
  if (due.length) notes.push(['warn', `Stripe attend des informations (${due.length}) : vérification d’identité, justificatif, compte bancaire… À compléter dans le tableau de bord Stripe, sinon les virements peuvent être bloqués.`]);
  if (sch?.interval === 'manual') notes.push(['warn', 'Vos virements sont en mode manuel : l’argent ne part jamais tout seul vers votre banque. Dans Stripe : Paramètres → Virements → Calendrier → « Quotidien ».']);
  if (sch?.interval === 'weekly' || sch?.interval === 'monthly') notes.push(['warn', `Vos virements sont ${sch.interval === 'weekly' ? 'hebdomadaires' : 'mensuels'} : un acompte peut attendre jusqu’au prochain virement. Pour aller plus vite, dans Stripe : Paramètres → Virements → Calendrier → « Quotidien ».`]);
  if (sch && sch.interval === 'daily' && !blocked && !due.length) notes.push(['ok', `Tout est normal : chaque paiement devient disponible sur Stripe ${sch.delay_days || 'quelques'} jours après, puis part tout seul vers votre banque, qui met en général 1 à 2 jours ouvrés à l’afficher.`]);
  // what can go to the bank at once (Stripe gives « instant_available » to the accounts allowed)
  const instantOpen = bal.ok && Array.isArray(bal.x.instant_available);
  const instant = instantOpen ? sum(bal.x.instant_available) : 0;
  const instantCard = !bal.ok
    ? ''
    : `<section class="card instant" id="instantane"><h2>${ico('bolt')} Virement instantané</h2>${
        !instantOpen
          ? '<p class="dim" style="margin:0">Pas encore ouvert pour votre compte : Stripe l’ouvre de lui-même aux comptes qui ont un peu d’historique. Les virements normaux continuent en attendant.</p>'
          : instant < 100
            ? '<p class="dim" style="margin:0">Rien à virer tout de suite : un paiement par carte devient virable dès que la banque du client l’a confirmé (quelques minutes).</p>'
            : `<p style="margin:0 0 12px"><b class="instant__big">${cents(instant)}</b> peuvent arriver sur votre compte bancaire <b>en moins de 30 minutes</b>, même le week-end. Stripe prend environ 1 % (${cents(Math.round(instant / 100))} pour la totalité) ; le reste suit les virements normaux.</p>
<form method="post" action="/atelier/stripe/instantane" class="row" style="align-items:end"><div><label for="i-amount">Montant (€)</label><input id="i-amount" name="montant" inputmode="decimal" value="${esc(String(instant / 100).replace('.', ','))}" required></div><div><button data-confirm="${esc(`Virer maintenant vers votre compte bancaire ? Frais Stripe : environ 1 % du montant.`)}">${ico('bolt')} Virer maintenant</button></div></form>`
      }</section>`;
  const txRows = txs.ok
    ? (txs.x.data || [])
        .map((t) => `<tr><td>${esc(day(t.created))}<small>${esc(t.description || ({ charge: 'Paiement', payment: 'Paiement', refund: 'Remboursement', payout: 'Virement vers la banque', stripe_fee: 'Frais Stripe' }[t.type] || t.type))}</small></td><td class="n">${cents(t.amount)}<small>frais ${cents(t.fee)}</small></td><td class="n">${t.status === 'available' ? '<span class="tag tag--ok">disponible</span>' : `<span class="tag tag--warn">le ${esc(day(t.available_on))}</span>`}</td></tr>`)
        .join('')
    : '';
  const payRows = pays.ok
    ? (pays.x.data || [])
        .map((p) => `<tr><td>${esc(day(p.created))}<small>${p.automatic ? 'automatique' : 'manuel'}</small></td><td class="n">${cents(p.amount)}</td><td class="n">${p.status === 'paid' ? `<span class="tag tag--ok">arrivé le ${esc(day(p.arrival_date))}</span>` : p.status === 'failed' || p.status === 'canceled' ? `<span class="tag tag--off">${p.status === 'failed' ? 'échoué' : 'annulé'}</span>${p.failure_message ? `<small>${esc(p.failure_message)}</small>` : ''}` : `<span class="tag tag--warn">arrivée prévue le ${esc(day(p.arrival_date))}</span>`}</td></tr>`)
        .join('')
    : '';
  const body = `<h1>Paiements <em>Stripe</em></h1>
<p class="lead">Les acomptes payés en ligne arrivent d’abord sur votre compte Stripe, puis Stripe les vire sur votre compte bancaire. Voici où en est votre argent.</p>
${failed.length ? `<p class="msg msg--err">Stripe n’a pas tout donné : ${esc(failed.map((r) => r.err).join(' · '))}</p>` : ''}
${notes.map(([k, t]) => `<p class="msg msg--${k === 'ok' ? 'ok' : k === 'err' ? 'err' : 'warn'}">${esc(t)}</p>`).join('')}
<div class="figs"><div class="fig"><b>${bal.ok ? cents(sum(bal.x.available)) : '—'}</b><span>disponible sur Stripe (part au prochain virement)</span></div><div class="fig"><b>${bal.ok ? cents(sum(bal.x.pending)) : '—'}</b><span>en attente (bientôt disponible)</span></div><div class="fig"><b>${esc(sch ? (sch.interval === 'daily' ? `${sch.delay_days || '?'} j` : sch.interval === 'manual' ? 'manuel' : sch.interval === 'weekly' ? 'hebdo' : 'mensuel') : '—')}</b><span>délai de virement : ${esc(schedule)}</span></div></div>
${instantCard}
<div class="grid"><section class="card"><h2>${ico('card')} Derniers paiements</h2>${txRows ? `<table><tbody>${txRows}</tbody></table>` : '<p class="empty">Aucun mouvement.</p>'}</section>
<section class="card"><h2>${ico('euro')} Derniers virements vers votre banque</h2>${payRows ? `<table><tbody>${payRows}</tbody></table>` : '<p class="empty">Aucun virement pour l’instant.</p>'}</section></div>
<section class="card"><h2>${ico('clock')} Les délais normaux</h2><ul class="implist"><li><b>Le tout premier virement</b> d’un compte Stripe prend 7 à 14 jours : c’est une sécurité de Stripe, impossible à raccourcir.</li><li><b>Ensuite</b>, chaque paiement par carte devient disponible sur Stripe après le délai indiqué ci-dessus (en général 3 jours ouvrés en Europe), puis le virement met 1 à 2 jours ouvrés à arriver sur votre banque.</li><li>Un paiement du vendredi arrive donc souvent le mercredi ou le jeudi suivant. Les week-ends et jours fériés ne comptent pas.</li><li>Les acomptes payés au TPE de l’atelier ne passent pas par ici : ils suivent les délais de votre banque.</li></ul></section>`;
  return page('Paiements Stripe', '/atelier/plus', body, url, { now });
}

/** the formulas of a partner, in a few words (the list of the pros) */
const planText = (p, discount) => (p.plans === 'none' ? 'Client pro · prix public' : hasPlan(p, 'revente') && hasPlan(p, 'apport') ? `Revente −${String(discount).replace('.', ',')} % · Apporteur` : hasPlan(p, 'apport') ? 'Apporteur' : `Revente −${String(discount).replace('.', ',')} %`);

/** a partner's credit (formula Apporteur): what is left, what ends soon, its moves; spent at the
 *  workshop (outside an appointment: on one, « Régler avec le crédit d'un partenaire »), or given
 *  by hand (a client sent who forgot the code) */
function creditCard(p, cr, id, now) {
  if (!hasPlan(p, 'apport') && !cr.rows.length) return '';
  const row = (r) => {
    const tail = r.kind === 'use' ? '' : r.expires <= now ? ' · expiré' : r.rest < r.amount - 0.004 ? ` · reste ${eur(r.rest)} jusqu’au ${dateOf(r.expires)}` : ` · valable jusqu’au ${dateOf(r.expires)}`;
    return `<li class="credit__row${r.kind === 'use' ? ' is-use' : r.expires <= now || r.rest < 0.005 ? ' is-done' : ''}"><span>${esc(r.label || (r.kind === 'use' ? 'Utilisé' : 'Crédit'))}<small>${esc(dateOf(r.at))}${esc(tail)}</small></span><b>${r.kind === 'use' ? '−' : '+'}${eur(r.amount)}</b></li>`;
  };
  const form = (action, label, btn, note) => `<details class="credit__do"><summary class="btn ghost small">${label}</summary><form method="post" action="/atelier/pros/${id}/credit" class="row" style="align-items:end;margin-top:10px"><input type="hidden" name="action" value="${action}"><div><label for="c-${action}">Montant (€)</label><input id="c-${action}" name="montant" inputmode="decimal" required></div><div><label for="c-${action}-n">Note</label><input id="c-${action}-n" name="note" placeholder="${esc(note)}" maxlength="120"></div><div><button class="small">${btn}</button></div></form></details>`;
  return `<section class="card credit" id="credit"><h2>${ico('euro')} Crédit apporteur</h2>
<div class="credit__big"><b>${eur(cr.balance)}</b><span>disponible chez ${esc(B.name)}${cr.soon ? ` · <em>${eur(cr.soon)} expire${cr.soon > 1 ? 'nt' : ''} sous 30 jours</em>` : ''}</span></div>
<p class="dim" style="margin:0 0 12px">Ses clients envoyés avec le code <b>${esc(p.ref_code || '')}</b> : crédité quand le RDV est soldé (ou « Rendu »). Jamais versé en argent : il se déduit seulement de prestations (ici, sur un RDV, ou en code promo). Total gagné ${eur(cr.earned)} · utilisé ${eur(cr.used)}.</p>
${cr.codes?.length ? `<p class="seg__q" style="margin:14px 0 4px">Codes promo générés avec son crédit</p><ul class="recap credit__list">${cr.codes.map((c) => `<li class="credit__row${c.uses || c.expires <= now ? ' is-done' : ''}"><span><span class="code">${esc(c.code)}</span> ${esc(c.label.replace(/^Code \S+ ?/, ''))}<small>${c.uses ? 'utilisé' : c.expires <= now ? 'expiré' : `à utiliser jusqu’au ${esc(dateOf(c.expires))}`}</small></span><b>${eur(c.amount)}</b>${!c.uses && c.expires > now ? `<form method="post" action="/atelier/pros/${id}/credit" class="inline"><button class="ghost small" name="annuler" value="${esc(c.code)}">Annuler</button></form>` : ''}</li>`).join('')}</ul>` : ''}
${cr.rows.length ? `<p class="seg__q" style="margin:14px 0 4px">Mouvements</p><ul class="recap credit__list">${cr.rows.slice(0, 12).map(row).join('')}</ul>` : '<p class="empty">Aucun client envoyé pour l’instant.</p>'}
<div class="btns">${cr.balance >= 1 ? form('code', 'Générer un code promo', 'Générer', 'pour qui ? (facultatif)') : ''}${cr.balance > 0 ? form('utiliser', 'Utiliser du crédit', 'Déduire', 'ex. lavage offert') : ''}${form('ajouter', `${ico('plus')} Créditer à la main`, 'Créditer', 'ex. client venu sans le code')}</div></section>`;
}

/** bytes to base64, in slices (a logo of 1.5 MB) */
const b64 = (u8) => {
  let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000));
  return btoa(s);
};

async function proSavePost(req, env, id, now) {
  const f = await req.formData();
  const g = (k) => String(f.get(k) ?? '').trim();
  const file = f.get('logo');
  let logo = null;
  if (file && typeof file === 'object' && file.size > 0) {
    if (!/^image\/(png|jpeg)$/.test(file.type)) return back(id ? `/atelier/pros/${id}` : '/atelier/pros/nouveau', { err: 'Le logo doit être en PNG ou en JPG (pas de WebP ni de SVG) : enregistrez-le en PNG et réessayez.' });
    if (file.size > 1.5 * 1024 * 1024) return back(id ? `/atelier/pros/${id}` : '/atelier/pros/nouveau', { err: 'Logo trop lourd : 1,5 Mo au plus.' });
    logo = { logo: b64(new Uint8Array(await file.arrayBuffer())), logoType: file.type };
  }
  // the formulas ticked (the card's boxes; none sent: unchanged)
  // (both unticked: a company client only, at the public price)
  const ticked = f.getAll('plan').map(String);
  const plans = !ticked.length ? (f.get('formules') ? 'none' : '') : ticked.includes('revente') && ticked.includes('apport') ? 'both' : ticked.includes('apport') ? 'apport' : 'revente';
  const r = await db(env, 'pro/save', { now, id, plans, name: g('name'), siret: g('siret'), legal: g('legal'), address: g('address'), activity: g('activity'), contact: g('contact'), phone: g('phone'), email: g('email'), notes: g('notes'), discount: g('discount') || '10', dropLogo: !!f.get('sans_logo'), ...(logo || {}) });
  if (!r.ok) {
    if (r.id && !id) return back(`/atelier/pros/${r.id}`, { err: r.error });
    const q = new URLSearchParams({ err: r.error });
    if (!id) for (const k of ['name', 'siret', 'legal', 'address', 'activity', 'contact', 'phone', 'email', 'notes', 'discount']) q.set(k, g(k));
    return redirect(`${id ? `/atelier/pros/${id}` : '/atelier/pros/nouveau'}?${q}${id ? '' : '&chercher='}`);
  }
  return back(`/atelier/pros/${r.id}`, { ok: id ? 'Fiche enregistrée.' : 'Pro ajouté : préparez son dossier de partenariat ci-contre.' });
}

async function proDossier(env, url, id, now) {
  const { pro } = await db(env, 'pro/get', { id });
  if (!pro) return new Response('Fiche introuvable', { status: 404 });
  let logo = null;
  if (pro.has_logo) {
    const res = await atelierFetch(env, `pro/logo?id=${id}`, { method: 'GET' });
    if (res.ok) logo = new Uint8Array(await res.arrayBuffer());
  }
  // the images (booking/brand.js): only in the worker (Node, for the tests, cannot import them)
  const assets = await import('./brand.js').then((m) => m.PDF_ASSETS).catch(() => ({ logo: null, shades: {} }));
  const terms = { ...(await proTerms(env)), discount: Number(pro.discount) || PRO_TERMS.discount };
  const sheets = url.searchParams.getAll('s');
  const bytes = await proSheetPdf({ ...pro, logo, logoType: pro.logo_type }, { sheets, terms, now, logo: assets.logo ? new Uint8Array(assets.logo) : null, shades: Object.fromEntries(Object.entries(assets.shades || {}).map(([k, v]) => [k, new Uint8Array(v)])) });
  const name = `Partenariat ${B.name} - ${pro.name}.pdf`.replace(/[\\/:*?"<>|]/g, '');
  return new Response(bytes, { headers: { 'content-type': 'application/pdf', 'content-disposition': `inline; filename*=UTF-8''${encodeURIComponent(name)}`, 'cache-control': 'no-store' } });
}

// ---------------------------------------------------------------- Cartes & Premium (content/offers.js)
const PREMIUM_TAG = '<span class="tag tag--premium">Premium</span>';
const tierById = (id) => P.tiers.find((t) => t.id === id) || P.tiers[0];
/** a level as a small neon pill (its colour from content/offers.js) */
const lvl = (id) => {
  const t = tierById(id);
  return `<span class="lvl" style="--c:${esc(t.color)}">${esc(t.label)}</span>`;
};
/** the levels as a lit track (one segment a level after « Membre ») */
const track = (visits) => `<div class="track" aria-hidden="true">${P.tiers
  .slice(1)
  .map((t) => `<i class="${visits >= t.visits ? 'on' : ''}" style="--c:${esc(t.color)}"></i>`)
  .join('')}</div>`;
const ordinal = (n) => (n === 1 ? '1re' : `${n}e`);
const giftTag = (g, now) => (g.expires < now ? '<span class="tag tag--off">expirée</span>' : g.balance < 0.01 ? '<span class="tag tag--off">utilisée</span>' : '<span class="tag tag--ok">active</span>');
const LOOKS = Object.fromEntries(G.looks.map((l) => [l.id, l.label]));

/** the gifts a member is owed (one a level reached), with « Remis »; `named`: the member's name
 *  in the title (the list of every member's gifts) */
function giftsDue(m, retour, named = false) {
  const pending = (m.pending || []).filter((g) => !g.given);
  return pending
    .map((g) => {
      const t = tierById(g.tier);
      return `<div class="giftdue" style="--c:${esc(t.color)}"><div><b>${ico('gift')} ${named ? `${m.client_id ? `<a href="/atelier/clients/${m.client_id}">${esc(name(m))}</a>` : esc(name(m))}` : 'Cadeau Premium à remettre'}${named ? ' ·' : ''} ${lvl(t.id)}</b><small>${esc(t.gift)} · débloqué le ${esc(dateOf(g.reached))}</small></div><form method="post" action="/atelier/premium" class="inline"><input type="hidden" name="action" value="gift-given"><input type="hidden" name="number" value="${esc(m.number)}"><input type="hidden" name="tier" value="${esc(t.id)}"><input type="hidden" name="retour" value="${esc(retour)}"><button class="small">${ico('check')} Remis</button></form></div>`;
    })
    .join('');
}

/** the client's card: SOLAR CAR Premium (level, appointments, renewal) or « Passer Premium » */
function memberCard(c) {
  const m = c.member;
  const hidden = `<input type="hidden" name="action" value="member-add"><input type="hidden" name="retour" value="/atelier/clients/${c.id}"><input type="hidden" name="firstName" value="${esc(c.first)}"><input type="hidden" name="lastName" value="${esc(c.last)}"><input type="hidden" name="email" value="${esc(c.email)}"><input type="hidden" name="phone" value="${esc(c.phone)}">`;
  const pay = `<div class="row" style="align-items:end"><div><label for="pm-amount">Encaissé à l’atelier (€)</label><input id="pm-amount" name="amount" inputmode="decimal" value="${esc(String(P.price).replace('.', ','))}"></div><div class="checks" style="padding-bottom:12px"><label><input type="checkbox" name="welcome" value="1"${c.email ? ' checked' : ' disabled'}> Envoyer l’e-mail de bienvenue${c.email ? '' : ' (pas d’e-mail)'}</label></div></div>`;
  if (!m)
    return `<form class="card" method="post" action="/atelier/premium" id="premium"><h2>${ico('card')} SOLAR CAR Premium</h2><p class="dim">Pas encore membre. −${P.percent} % sur tout pendant ${P.months} mois, un niveau et un cadeau à chaque prestation.</p>${hidden}${pay}<button>${ico('card')} Passer Premium</button></form>`;
  return `<section class="card" id="premium"><h2>${ico('card')} SOLAR CAR Premium ${m.active ? PREMIUM_TAG : '<span class="tag tag--off">expirée</span>'}</h2>
<p style="margin:0 0 6px"><span class="code">${esc(m.number)}</span> · ${lvl(m.tier.id)} · ${m.visits} prestation${m.visits > 1 ? 's' : ''} en tant que membre</p>
${track(m.visits)}
<p class="dim">${m.active ? 'Valable' : 'Expirée'} jusqu’au ${esc(dateOf(m.expires))} · membre depuis le ${esc(dateOf(m.since))} · ${m.news ? 'reçoit les offres membres' : 'ne reçoit pas les offres'}${m.next ? `<br>Prochain niveau : ${lvl(m.next.id)} à la ${ordinal(m.next.visits)} prestation — ${esc(m.next.gift)}` : ''}</p>
${(m.gifts || []).filter((g) => g.given).length ? `<p class="dim">Cadeaux remis : ${m.gifts.filter((g) => g.given).map((g) => `${esc(tierById(g.tier).label)} le ${esc(dateOf(g.given))}`).join(', ')}.</p>` : ''}
<form method="post" action="/atelier/premium"><h3>Renouveler (payé à l’atelier)</h3><p class="dim" style="margin-top:-4px">Un an de plus à partir du ${esc(dateOf(Math.max(Date.now(), m.expires)))} ; son niveau est gardé.</p>${hidden}${pay}<button class="small">Renouveler</button></form></section>`;
}

async function premiumPage(env, url, now) {
  const [gl, ml, cl, mailing] = await Promise.all([db(env, 'gifts/list', { now }), db(env, 'members/list', { now }), db(env, 'codes/list'), db(env, 'members/mailing', { now })]);
  const offers = cl.promos.filter((p) => p.members && p.active && p.expires >= now);
  const pending = ml.members.flatMap((m) => (m.pending || []).map((g) => ({ m, g })));
  const pendingHtml = pending.length ? pending.map(({ m, g }) => giftsDue({ ...m, pending: [g] }, '/atelier/premium', true)).join('') : '<p class="empty">Aucun cadeau à remettre pour l’instant.</p>';
  const memberRows = ml.members.length
    ? `<table><thead><tr><th>Membre</th><th>Niveau</th><th class="hide-s">Carte</th></tr></thead><tbody>${ml.members
        .map(
          (m) => `<tr><td>${m.client_id ? `<a href="/atelier/clients/${m.client_id}"><b>${esc(name(m))}</b></a>` : `<b>${esc(name(m))}</b>`}<small><span class="code">${esc(m.number)}</span>${m.live ? '' : ' · test'}</small></td><td>${lvl(m.tier.id)}<small>${m.visits} prestation${m.visits > 1 ? 's' : ''}${m.pending?.length ? ' · cadeau à remettre' : ''}</small></td><td class="hide-s">${m.active ? `<span class="tag tag--ok">jusqu’au ${esc(dateOf(m.expires))}</span>` : `<span class="tag tag--off">expirée le ${esc(dateOf(m.expires))}</span>`}<small>${m.news ? 'reçoit les offres' : 'sans les offres'} · <form method="post" action="/atelier/premium" class="inline"><input type="hidden" name="action" value="member-news"><input type="hidden" name="number" value="${esc(m.number)}"><input type="hidden" name="on" value="${m.news ? '' : '1'}"><button class="ghost small" style="padding:2px 8px">${m.news ? 'couper' : 'remettre'}</button></form></small></td></tr>`
        )
        .join('')}</tbody></table>`
    : '<p class="empty">Pas encore de membre : la page SOLAR CAR Premium du site les accueille, ou ajoutez-en un ci-dessous.</p>';
  const delivery = (g) => (g.delivery === 'destinataire' ? (g.sent ? `envoyée à ${esc(g.to_email)} le ${esc(dateOf(g.sent))}` : `envoi à ${esc(g.to_email)} prévu le ${esc(g.send_on.split('-').reverse().join('/'))} à ${esc(giftTimeText(g.send_time))}`) : 'remise à l’acheteur');
  const giftRows = gl.gifts.length
    ? `<table><thead><tr><th>Carte</th><th>Solde</th><th class="hide-s">De → pour</th></tr></thead><tbody>${gl.gifts
        .map(
          (g) => `<tr><td><span class="code">${esc(g.code)}</span><small>${esc(LOOKS[g.look] || g.look)} · ${esc(dateOf(g.created))}${g.source === 'site' ? ' · site' : ' · atelier'}${g.live ? '' : ' · test'}</small></td><td><b>${eur(g.available)}</b> / ${eur(g.amount)}<small>${giftTag(g, now)} jusqu’au ${esc(dateOf(g.expires))}</small></td><td class="hide-s">${g.client_id ? `<a href="/atelier/clients/${g.client_id}">${esc([g.buyer_first, g.buyer_last].filter(Boolean).join(' ') || 'acheteur')}</a>` : esc([g.buyer_first, g.buyer_last].filter(Boolean).join(' ') || '—')}${g.to_name ? ` → ${esc(g.to_name)}` : ''}<small>${delivery(g)}${g.note ? ` · ${esc(g.note)}` : ''}</small></td></tr>
<tr class="acts"><td colspan="3"><form method="post" action="/atelier/premium" class="inline"><input type="hidden" name="action" value="gift-debit"><input type="hidden" name="code" value="${esc(g.code)}"><input name="amount" inputmode="decimal" placeholder="montant €" aria-label="Montant à débiter" style="width:110px"><input name="note" placeholder="prestation" aria-label="Pour quelle prestation" style="width:150px"><button class="small"${g.status === 'active' ? '' : ' disabled'}>Débiter</button></form>${g.buyer_email ? ` <form method="post" action="/atelier/premium" class="inline"><input type="hidden" name="action" value="gift-resend"><input type="hidden" name="code" value="${esc(g.code)}"><input type="hidden" name="to" value="acheteur"><button class="ghost small">Renvoyer à l’acheteur</button></form>` : ''}${g.to_email ? ` <form method="post" action="/atelier/premium" class="inline"><input type="hidden" name="action" value="gift-resend"><input type="hidden" name="code" value="${esc(g.code)}"><input type="hidden" name="to" value="destinataire"><button class="ghost small">${g.sent ? 'Renvoyer' : 'Envoyer maintenant'} au destinataire</button></form>` : ''}${(() => {
            const uses = (() => {
              try {
                return JSON.parse(g.uses || '[]');
              } catch {
                return [];
              }
            })();
            return uses.length ? `<small style="display:block;margin-top:6px">Utilisée : ${uses.map((u) => `${eur(u.amount)} le ${esc(dateOf(u.at))}${u.where ? ` (${esc(u.where)}${u.by ? `, ${esc(u.by)}` : ''})` : ''}`).join(' · ')}</small>` : '';
          })()}</td></tr>`
        )
        .join('')}</tbody></table>`
    : '<p class="empty">Aucune carte cadeau pour l’instant : elles s’achètent sur la page « Carte cadeau » du site, ou se créent ci-dessous.</p>';
  const body = `<h1>Cartes &amp; <em>Premium</em></h1>
<p class="lead">Les cartes cadeaux vendues et ce qu’il reste à dépenser dessus, les membres SOLAR CAR Premium, leurs niveaux et les cadeaux à leur remettre.</p>
<div class="figs"><a class="fig" href="#membres"><b>${ml.active}</b><span>membres Premium actifs</span></a><div class="fig"><b>${eur(ml.payments.amount)}</b><span>${ml.payments.n} adhésion${ml.payments.n > 1 ? 's' : ''} encaissée${ml.payments.n > 1 ? 's' : ''}</span></div><a class="fig" href="#cadeaux"><b>${eur(gl.sold.paid)}</b><span>${gl.sold.n} carte${gl.sold.n > 1 ? 's' : ''} cadeau vendue${gl.sold.n > 1 ? 's' : ''}</span></a><div class="fig"><b>${eur(gl.outstanding)}</b><span>encore à dépenser à l’atelier</span></div></div>
<section class="card" id="a-remettre"><h2>${ico('gift')} Cadeaux à remettre</h2><p class="dim" style="margin-top:-6px">Un niveau par prestation : le cadeau se remet le jour du rendez-vous qui l’a débloqué. « Remis » le range.</p>${pendingHtml}</section>
<section class="card" id="membres"><h2>${ico('card')} Membres Premium</h2>${memberRows}
<details class="addbox" id="nouveau-membre-box"><summary class="btn small">${ico('plus')} Ajouter un membre</summary><form method="post" action="/atelier/premium" id="nouveau-membre"><p class="dim" style="margin:0 0 10px">Adhésion payée à l’atelier.</p><input type="hidden" name="action" value="member-add">
<div class="row"><div><label for="nm-first">Prénom</label><input id="nm-first" name="firstName" required autocomplete="off"></div><div><label for="nm-last">Nom</label><input id="nm-last" name="lastName" required autocomplete="off"></div></div>
<div class="row"><div><label for="nm-email">E-mail</label><input id="nm-email" name="email" type="email" autocomplete="off" placeholder="pour sa carte numérique"></div><div><label for="nm-tel">Téléphone</label><input id="nm-tel" name="phone" type="tel" autocomplete="off"></div></div>
<div class="row" style="align-items:end"><div><label for="nm-amount">Encaissé (€)</label><input id="nm-amount" name="amount" inputmode="decimal" value="${esc(String(P.price).replace('.', ','))}"></div><div class="checks" style="padding-bottom:12px"><label><input type="checkbox" name="welcome" value="1" checked> Envoyer l’e-mail de bienvenue</label></div></div>
<button>${ico('card')} Créer sa carte Premium</button><p class="hint">Même e-mail qu’une carte existante : elle est prolongée d’un an.</p></form></details></section>
<form class="card" method="post" action="/atelier/premium" id="ecrire"><h2>${ico('mail')} Écrire aux membres</h2><input type="hidden" name="action" value="offer-send">
<p class="dim" style="margin-top:-6px">Une offre, une avant-première, une nouveauté : un e-mail à chaque membre actif qui accepte les offres (<b>${mailing.members.length}</b> aujourd’hui), « Bonjour Prénom », avec son lien pour ne plus les recevoir. Pour une remise, créez d’abord un code « Réservé aux membres Premium » dans <a href="/atelier/codes#promo">Codes et promos</a>.</p>
<label for="o-subject">Objet de l’e-mail</label><input id="o-subject" name="subject" required maxlength="120" placeholder="Avant-première membres : −20 % sur le ciel étoilé">
<label for="o-title">Titre</label><input id="o-title" name="title" maxlength="80" placeholder="Rien que pour vous">
<label for="o-text">Message</label><textarea id="o-text" name="text" required style="min-height:140px" placeholder="Avant tout le monde, les membres Premium profitent de…"></textarea>
<label for="o-code">Code à mettre en avant</label><select id="o-code" name="code"><option value="">Aucun (simple nouvelle)</option>${offers.map((p) => `<option value="${esc(p.code)}">${esc(p.code)} · ${p.percent ? `−${p.percent} %` : `−${eur(p.amount)}`} · jusqu’au ${esc(dateOf(p.expires))}</option>`).join('')}</select>
<div class="checks"><label><input type="checkbox" name="confirme" value="1"> Je confirme l’envoi à ${mailing.members.length} membre${mailing.members.length > 1 ? 's' : ''}</label></div>
<div class="btns"><button class="ghost" name="envoi" value="apercu">${ico('mail')} M’envoyer un aperçu</button><button name="envoi" value="membres"${mailing.members.length ? '' : ' disabled'}>${ico('send')} Envoyer aux membres</button></div></form>
<section class="card" id="cadeaux"><h2>${ico('gift')} Cartes cadeaux</h2><p class="dim" style="margin-top:-6px">Un client règle avec sa carte : débitez-la ici, ou depuis la page de son RDV (« Régler avec une carte cadeau »). En ligne, elle se déduit toute seule.</p>${giftRows}
<form method="post" action="/atelier/premium" id="nouvelle-carte"><h3>Créer une carte (vendue à l’atelier ou offerte)</h3><input type="hidden" name="action" value="gift-create">
<div class="row3"><div><label for="nc-amount">Montant (€)</label><input id="nc-amount" name="amount" inputmode="decimal" required placeholder="100"></div><div><label for="nc-paid">Encaissé (€)</label><input id="nc-paid" name="paid" inputmode="decimal" placeholder="0 si offerte"></div><div><label for="nc-look">Finition</label><select id="nc-look" name="look">${G.looks.map((l) => `<option value="${esc(l.id)}">${esc(l.label)}</option>`).join('')}</select></div></div>
<div class="row"><div><label for="nc-to">Pour</label><input id="nc-to" name="toName" autocomplete="off" placeholder="Prénom du destinataire"></div><div><label for="nc-from">De la part de</label><input id="nc-from" name="sender" autocomplete="off"></div></div>
<label for="nc-msg">Message (facultatif)</label><textarea id="nc-msg" name="message" maxlength="${G.messageMax}" style="min-height:70px"></textarea>
<div class="row"><div><label for="nc-bfirst">Acheteur : prénom</label><input id="nc-bfirst" name="buyerFirst" autocomplete="off"></div><div><label for="nc-blast">nom</label><input id="nc-blast" name="buyerLast" autocomplete="off"></div></div>
<div class="row"><div><label for="nc-bmail">E-mail de l’acheteur (il reçoit la carte)</label><input id="nc-bmail" name="buyerEmail" type="email" autocomplete="off"></div><div><label for="nc-tmail">E-mail du destinataire (facultatif : envoyée aujourd’hui)</label><input id="nc-tmail" name="toEmail" type="email" autocomplete="off"></div></div>
<input name="note" placeholder="Note pour vous (ex. payée en espèces, jeu concours…)" aria-label="Note" style="margin-top:8px">
<button style="margin-top:12px">${ico('gift')} Créer la carte</button></form></section>`;
  return page('Cartes & Premium', '/atelier/premium', body, url, { now });
}

async function premiumPost(req, env, now) {
  const f = await req.formData();
  const g = (k) => String(f.get(k) ?? '').trim();
  const action = g('action');
  const money = (k) => Math.round((Number(g(k).replace(/\s/g, '').replace(',', '.')) || 0) * 100) / 100;
  const retour = /^\/atelier(\/[\w/-]*)?$/.test(g('retour')) ? g('retour') : '/atelier/premium';
  // made at the counter: real, whatever the mode of the online payments
  const live = true;
  if (action === 'gift-given') {
    const r = await db(env, 'member/gift', { number: g('number'), tier: g('tier'), given: true, now });
    return back(retour, r.ok ? { ok: `Cadeau ${tierById(g('tier')).label} noté comme remis.` } : { err: r.error });
  }
  if (action === 'member-news') {
    const r = await db(env, 'member/news', { number: g('number'), on: g('on') === '1', workshop: true, now });
    return back('/atelier/premium#membres', r.ok ? { ok: g('on') === '1' ? 'Ce membre recevra de nouveau les offres.' : 'Ce membre ne recevra plus les offres.' } : { err: r.error });
  }
  if (action === 'member-add') {
    const r = await db(env, 'member/join', { now, ref: '', amount: money('amount'), firstName: g('firstName'), lastName: g('lastName'), email: g('email'), phone: g('phone'), source: 'atelier', live });
    if (!r.ok) return back(retour, { err: r.error });
    let mailed = false;
    if (f.get('welcome') && r.member.email && env.RESEND_API_KEY) {
      const pub = await db(env, 'member/public', { number: r.member.number, t: r.member.token, now });
      mailed = pub.ok && (await sendPremiumWelcome(env, pub.member, { to: r.member.email, renewed: r.renewed }).then(() => true).catch((err) => (console.error('[mail] premium welcome', err.message), false)));
    }
    return back(retour, { ok: `${r.renewed ? 'Carte prolongée' : 'Carte Premium créée'} : ${r.member.number} pour ${name(r.member)}, jusqu’au ${dateOf(r.member.expires)}${mailed ? ', e-mail de bienvenue envoyé' : ''}.` });
  }
  if (action === 'offer-send') {
    const o = { subject: g('subject'), title: g('title'), text: String(f.get('text') || '').replace(/\r\n?/g, '\n').trim().slice(0, 4000), code: g('code') };
    if (!o.subject || !o.text) return back('/atelier/premium#ecrire', { err: 'Écrivez l’objet et le message.' });
    if (o.code) {
      const p = (await db(env, 'codes/list')).promos.find((x) => x.code === o.code);
      if (!p) return back('/atelier/premium#ecrire', { err: 'Code introuvable.' });
      o.until = p.expires;
    }
    if (g('envoi') === 'apercu') {
      const to = String(env.ATELIER_EMAILS || env.NOTIFY_TO || '').split(',').map((x) => x.trim()).filter(Boolean);
      await sendMembersOffer(env, o, [], to);
      return back('/atelier/premium#ecrire', { ok: `Aperçu envoyé à ${to.join(', ')} : rien n’est parti aux membres.` });
    }
    if (!f.get('confirme')) return back('/atelier/premium#ecrire', { err: 'Cochez la case pour confirmer l’envoi aux membres.' });
    const { members } = await db(env, 'members/mailing', { now });
    const n = await sendMembersOffer(env, o, members).catch((err) => ({ error: err.message }));
    return back('/atelier/premium', n?.error ? { err: `Envoi interrompu : ${n.error}` } : { ok: `Offre envoyée à ${n} membre${n > 1 ? 's' : ''}.` });
  }
  if (action === 'gift-debit') {
    const amount = money('amount');
    if (!(amount > 0)) return back('/atelier/premium#cadeaux', { err: 'Indiquez le montant à débiter.' });
    const r = await db(env, 'gift/use', { code: g('code'), amount, ref: `atelier-${now}`, by: g('note'), where: 'à l’atelier', now });
    return back('/atelier/premium#cadeaux', r.ok ? { ok: `${eur(r.used)} débités de ${g('code')} : il reste ${eur(r.balance)}.` } : { err: r.error });
  }
  if (action === 'gift-resend') {
    const { gift } = await db(env, 'gift/get', { code: g('code'), now });
    if (!gift) return back('/atelier/premium#cadeaux', { err: 'Carte introuvable.' });
    const toRecipient = g('to') === 'destinataire';
    const r = await (toRecipient ? sendGiftRecipient(env, gift, gift.card) : sendGiftBuyer(env, { ...gift, sent: gift.sent || (toRecipient ? now : 0) }, gift.card))
      .then(() => ({ ok: true }))
      .catch((err) => ({ error: err.message }));
    if (r.ok && toRecipient && !gift.sent) await db(env, 'gift/sent', { code: gift.code, now });
    return back('/atelier/premium#cadeaux', r.ok ? { ok: `Carte ${gift.code} envoyée à ${toRecipient ? gift.to_email : gift.buyer_email}.` } : { err: `L’e-mail n’est pas parti : ${r.error}` });
  }
  if (action === 'gift-create') {
    const amount = money('amount');
    if (!(amount >= 1 && amount <= 5000)) return back('/atelier/premium#nouvelle-carte', { err: 'Indiquez le montant de la carte.' });
    const toEmail = g('toEmail').toLowerCase();
    const r = await db(env, 'gift/create', { now, amount, paid: money('paid'), look: g('look'), toName: g('toName'), sender: g('sender'), message: String(f.get('message') || '').slice(0, G.messageMax), delivery: toEmail ? 'destinataire' : 'moi', toEmail, sendOn: paris(now).date, buyer: { firstName: g('buyerFirst'), lastName: g('buyerLast'), email: g('buyerEmail') }, source: 'atelier', note: g('note'), live });
    if (!r.ok) return back('/atelier/premium#nouvelle-carte', { err: r.error });
    const sent = [];
    if (env.RESEND_API_KEY) {
      if (r.row.delivery === 'destinataire' && (await sendGiftRecipient(env, r.row, r.card).then(() => true).catch(() => false))) {
        await db(env, 'gift/sent', { code: r.row.code, now });
        sent.push(r.row.to_email);
      }
      if (r.row.buyer_email && (await sendGiftBuyer(env, { ...r.row, sent: sent.length ? now : 0 }, r.card).then(() => true).catch(() => false))) sent.push(r.row.buyer_email);
    }
    return back('/atelier/premium#cadeaux', { ok: `Carte ${r.row.code} créée (${eur(amount)})${sent.length ? `, envoyée à ${sent.join(' et ')}` : ' : donnez le code au client'}.` });
  }
  return back('/atelier/premium', { err: 'Action inconnue.' });
}

// ---------------------------------------------------------------- the day at the workshop (21 November 2026)
// The day's helpers (the office screen, the appointments): the cars of the day in order, their stage (arrived, in progress, ready, handed
// back), what is left to pay; the check-in, the photos, the tint certificate, the rest taken; the
// money of the day; a week later, the clients to ask for a Google review (by hand).
const STAGES = [
  ['arrive', 'Arrivé', 'car'],
  ['encours', 'En cours', 'bolt'],
  ['pret', 'Prêt', 'check'],
  ['rendu', 'Rendu', 'home'],
];
const STAGE_LABEL = Object.fromEntries(STAGES.map(([k, l]) => [k, l]));
const HOW = { tpe: 'Carte (TPE)', especes: 'Espèces', virement: 'Virement', cheque: 'Chèque', stripe: 'En ligne (Stripe)', atelier: 'À l’atelier', credit: 'Crédit partenaire', autre: 'Autre' };
const jsonOf = (t, d) => {
  try {
    return t ? JSON.parse(t) : d;
  } catch {
    return d;
  }
};
/** the client's cars on its card: theirs (a « + » to add one, « Retirer » when sold) and, greyed,
 *  the ones no longer theirs (put back, or erased for good); ends open on the « add » form */
function carsCard(c) {
  const cars = String(c.vehicles || '').split(' · ').map((x) => x.trim()).filter(Boolean);
  let old = [];
  try {
    old = JSON.parse(c.vehicles_old || '[]');
  } catch {}
  if (!Array.isArray(old)) old = [];
  const act = (k, i, label, aria, cls = 'ghost small') => `<form method="post" action="/atelier/clients/${c.id}/vehicule" class="inline"><button class="${cls}" name="${k}" value="${i}" aria-label="${esc(aria)}" title="${esc(aria)}">${label}</button></form>`;
  const row = (v, small, btns, cls = '') => {
    const [car, plate] = v.split(' — ');
    return `<li${cls ? ` class="${cls}"` : ''}><span class="cars__ico">${ico('car')}</span><span class="cars__name"><span>${esc(car)}</span>${plate ? ` <b class="cars__plate">${esc(plate.trim())}</b>` : ''}${small ? `<small>${esc(small)}</small>` : ''}</span><span class="cars__btns">${btns}</span></li>`;
  };
  return `<section class="card cars" id="vehicules"><div class="cars__head"><h2>${ico('car')} Tous ses véhicules</h2><span class="dim">${cars.length || 'aucun'} actuel${cars.length > 1 ? 's' : ''}</span></div>
${cars.length ? `<ul class="cars__list">${cars.map((v, i) => row(v, i === 0 && cars.length > 1 ? 'véhicule principal' : '', act('retirer', i, 'Retirer', `Retirer ${v} (vendu, plus à lui) : il reste affiché en grisé`))).join('')}</ul>` : '<p class="dim">Aucun véhicule noté.</p>'}
${old.length ? `<p class="cars__old">Anciens véhicules</p><ul class="cars__list">${old.map((o, i) => row(o.v, `plus à lui · retiré le ${dateOf(o.at)}`, act('remettre', i, 'Remettre', `Remettre ${o.v} dans ses véhicules`) + act('effacer', i, ico('trash'), `Effacer ${o.v} définitivement`), 'is-old')).join('')}</ul>` : ''}
<details class="addcar" id="ajout-vehicule"${cars.length ? '' : ' open'}><summary class="btn ghost small">${ico('plus')} Ajouter un véhicule</summary>`;
}

/** « Peugeot 308 SW (2021) » → { make: 'Peugeot', model: '308 SW', year: '2021' } */
const splitCar = (t) => {
  const m = String(t || '').trim().match(/^(.*?)(?:\s*\(((?:19|20)\d{2})\))?$/);
  const [make, ...model] = (m?.[1] || '').split(/\s+/);
  return { make: make || '', model: model.join(' '), year: m?.[2] || '' };
};
const zonedToUtcAt = (date, time) => zonedToUtc(date, time, R.timeZone);
/** the papers offered by an appointment: the tint certificate when it tints windows (or the
 *  windscreen), the lights' one when it tints lights */
const tinted = (b) => itemsOf(b).some((i) => /vitres?\b|pare-brise|lunette|custode|film solaire|3\/4 arri/i.test(`${i.label} ${i.detail || ''}`) && !/nettoyage|lavage|detailing|polissage/i.test(`${i.label} ${i.detail || ''}`));
const lit = (b) => itemsOf(b).some((i) => /feux/i.test(`${i.label} ${i.detail || ''}`));
/** an appointment with its headlights renovated (or a PPF laid on them): the certificate of warranty
 *  of the film is offered (11 December 2026) */
const renovated = (b) => itemsOf(b).some((i) => /r[ée]nov\w*[^,]*(phare|optique)|(phare|optique)[^,]*\bppf\b|\bppf\b[^,]*(phare|optique)/i.test(`${i.label} ${i.detail || ''}`));
/** the column of each certificate of an appointment */
const CERT_COL = { certificat: 'cert', feux: 'cert_feux', phares: 'cert_phares' };
/** the state of the headlights' certificate: its warranty, until when */
const pharesState = (c) => `film garanti ${HEADLIGHT_YEARS} ans, jusqu’au ${dayLabel(warrantyEnd(c), { day: 'numeric', month: 'short', year: 'numeric' })}`;
/** the front threshold of the law (% of light, glass and film together) */
const R_FRONT = glazing.frontMin;
const ymd = (d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d || ''));

/** a certificate in « Papiers et photos »: to fill, else its state, « Modifier », « Aperçu et envoi » */
const certRow = (href, doc, title, c, sub) => `<div class="docs"><div><b>${esc(title)}</b><small>${c ? `pose du ${esc(dayLabel(poseDay(c), { day: 'numeric', month: 'short', year: 'numeric' }))} · ${esc(sub)}` : esc(sub)}</small></div><div class="btns"><a class="btn ${c ? 'ghost ' : ''}small" href="${href}/${doc}">${c ? 'Modifier' : 'Faire le certificat'}</a>${c ? `<a class="btn small" href="${href}/${doc}/apercu">${ico('eye')} Aperçu et envoi</a>` : ''}</div></div>`;
/** the two certificates of a fitting made without an appointment, on their own page */
const certState = (c) => {
  const conf = c && conformity(c);
  return !conf ? '' : conf.open ? 'avant non mesuré' : conf.ok ? 'conforme' : 'non conforme, décharge';
};
function paperPage(url, b, now) {
  const href = bookingHref(b.session);
  const cert = jsonOf(b.cert, null);
  const certF = jsonOf(b.cert_feux, null);
  const certP = jsonOf(b.cert_phares, null);
  const card = b.client_id ? `/atelier/clients/${b.client_id}` : '/atelier/clients';
  const body = `<a class="crumb" href="${card}">${ico('back')} ${esc(name(b))}</a>
<h1>Certificat <em>sans rendez-vous</em></h1><p class="lead">${esc([withCert(b, cert || certF || certP || {}).vehicle, (cert || certF || certP)?.plate || b.plate].filter(Boolean).join(' · ') || 'Véhicule à préciser dans le certificat')} · ouvert le ${esc(dateOf(b.created))}. Les mêmes certificats que depuis un rendez-vous : à remplir, voir, puis envoyer au client.</p>
<section class="card" id="photos"><h2>${ico('doc')} Papiers</h2>
${certRow(href, 'certificat', 'Certificat de pose — vitres teintées', cert, cert ? certState(cert) : 'teinte de chaque vitre, conformité, garanties')}
${certRow(href, 'feux', 'Certificat de pose — feux teintés', certF, certF ? `non conforme, décharge${certF.ackAt ? ' acceptée' : ' à faire accepter'}` : 'feux teintés, décharge signée par le client')}
${certRow(href, 'phares', 'Certificat de garantie — phares + PPF', certP, certP ? pharesState(certP) : `rénovation des phares + film PPF, garanti ${HEADLIGHT_YEARS} ans`)}</section>
<form class="card" method="post" action="${href}/supprimer"><h2>Supprimer ce certificat</h2><p class="dim">Fait par erreur : il disparaît de la fiche du client (rien n’est envoyé).</p><button class="danger small" data-confirm="Supprimer ce certificat ?">Supprimer</button></form>`;
  return page('Certificat sans rendez-vous', '/atelier/clients', body, url, { now });
}
/** a car at the workshop, not finished: « Arrivé » or « En cours » (only « Prêt » or « Rendu » end it,
 *  whatever the hour: the workshop decides, 26 November 2026) */
const atWork = (b) => !!b && !b.cancelled && ['arrive', 'encours'].includes(b.stage);
/** the appointment of the moment among today's: the one of this hour if its car is being worked on,
 *  else a car still being worked on past its hour, else the one of this hour */
function nowOf(list, now, start, end) {
  const timed = list.find((x) => start(x) <= now && now < end(x));
  if (timed && atWork(timed.b)) return timed;
  const over = list.filter((x) => atWork(x.b) && start(x) <= now).sort((a, z) => start(z) - start(a))[0];
  return over || timed || null;
}
/** the stage buttons of an appointment (« Prêt » tells the client by e-mail) */
const stageForm = (b, back = '') => `<form method="post" action="${bookingHref(b.session)}/etape" class="stages">${back ? `<input type="hidden" name="retour" value="${esc(back)}">` : ''}${STAGES.map(([k, label], i) => `<button name="etape" value="${k}" class="stage${b.stage === k ? ' is-on' : ''}${i === STAGES.findIndex(([x]) => x === b.stage) + 1 ? ' stage--next' : ''}"${b.stage === k ? ' aria-pressed="true"' : ''}>${esc(label)}</button>`).join('')}</form>`;
/** « Encaisser » in one gesture, from the day's card: the rest, its way of payment, and the car
 *  handed back at the same time (ticked), then back to the day */
const quickPay = (b, due, back) => `<details class="quickpay"><summary class="btn small">${ico('euro')} Encaisser ${eur(due)}</summary><form method="post" action="${bookingHref(b.session)}/encaisser" class="quickpay__f"><input type="hidden" name="montant" value="${esc(String(due))}"><input type="hidden" name="retour" value="${esc(back)}"><p class="dim" style="margin:0 0 8px">${esc(name(b))} règle <b>${eur(due)}</b> :</p><div class="quickpay__how">${['tpe', 'especes', 'virement', 'cheque'].map((k) => `<button name="moyen" value="${k}">${esc(HOW[k])}</button>`).join('')}</div><div class="checks"><label><input type="checkbox" name="rendu" value="1"${b.stage === 'pret' || b.stage === 'rendu' ? ' checked' : ''}> Et la voiture est rendue</label></div><a class="dim" href="${bookingHref(b.session)}#encaisser">Autre montant, carte cadeau…</a></form></details>`;


/** the tools of an appointment, at the top of its page: its stage, the rest taken, the papers and
 *  the photos, moved, cancelled, the Google review */
async function rdvTools(env, b, now) {
  const href = bookingHref(b.session);
  if (b.cancelled) return `<p class="msg msg--err">${ico('trash')} Rendez-vous annulé le ${esc(dateOf(b.cancelled))}${b.cancel_note ? ` : ${esc(b.cancel_note)}` : ''}.</p>`;
  const due = Math.max(0, Math.round((b.total - b.paid) * 100) / 100);
  const { files } = await db(env, 'rdv/files', { session: b.session });
  const ci = jsonOf(b.checkin, null);
  const cert = jsonOf(b.cert, null);
  const certF = jsonOf(b.cert_feux, null);
  const certP = jsonOf(b.cert_phares, null);
  // a certificate the services did not call for: from « Autre certificat »
  const others = [['certificat', 'vitres teintées', tinted(b) || cert], ['feux', 'feux teintés', lit(b) || certF], ['phares', 'phares + PPF (garantie)', renovated(b) || certP]].filter(([, , shown]) => !shown);
  const pays = jsonOf(b.payments, []);
  const google = (f) => (f.kind !== 'apres' ? '' : f.google_at ? `<span class="thumb__g">${ico('check')} Sur Google</span>` : `<form method="post" action="${href}/photo/${f.id}/google" class="inline thumb__gf"><button class="small thumb__gb" data-confirm="Publier cette photo sur votre fiche Google ?">${ico('pin')} Google</button></form>`);
  const thumbs = (kind) => files.filter((f) => f.kind === kind).map((f) => `<figure class="thumb"><a href="${href}/photo/${f.id}" target="_blank" rel="noopener"><img src="${href}/photo/${f.id}" alt="" loading="lazy"></a>${google(f)}<form method="post" action="${href}/photo/${f.id}/supprimer" class="inline"><button class="ghost small" aria-label="Supprimer la photo">${ico('trash')}</button></form></figure>`).join('');
  return `<section class="card stagebar"><h2>${ico('sun')} Où en est la voiture ?</h2>${stageForm(b)}<p class="hint">« Prêt » envoie au client l’e-mail « Votre véhicule est prêt »${due ? `, avec le reste à régler (${eur(due)})` : ''}.</p></section>
<div class="grid">
<section class="card" id="encaisser"><h2>${ico('euro')} Encaisser</h2>${
    due
      ? `<form method="post" action="${href}/encaisser"><div class="row"><div><label for="e-amount">Montant (€)</label><input id="e-amount" name="montant" inputmode="decimal" value="${esc(String(due).replace('.', ','))}" required></div><div><label for="e-how">Moyen de paiement</label><select id="e-how" name="moyen">${Object.entries(HOW).filter(([k]) => !['stripe', 'autre'].includes(k)).map(([k, l]) => `<option value="${k}">${esc(l)}</option>`).join('')}</select></div></div>
<div class="checks"><label><input type="checkbox" name="rendu" value="1" checked> Véhicule rendu au client</label></div><button>${ico('euro')} Encaisser</button></form>`
      : '<p class="ok" style="margin:0 0 8px"><b>Tout est réglé.</b></p>'
  }${pays.length ? `<p class="dim" style="margin:12px 0 4px">Encaissé :</p><ul class="paylist">${pays.map((p) => `<li><span>${eur(p.amount)} ${esc((HOW[p.how] || (String(p.ref).startsWith('cs_') ? HOW.stripe : '')).toLowerCase())} le ${esc(dateOf(p.at))}</span>${['tpe', 'especes', 'virement', 'cheque'].includes(p.how) ? `<form method="post" action="${href}/encaissement-retirer" class="inline"><input type="hidden" name="ref" value="${esc(p.ref)}"><button class="ghost small paylist__x" data-confirm="Retirer cet encaissement de ${esc(eur(p.amount))} (${esc(HOW[p.how].toLowerCase())}) ? Seulement s’il a été noté par erreur ou compté deux fois." aria-label="Retirer cet encaissement">${ico('trash')}</button></form>` : ''}</li>`).join('')}</ul>` : ''}</section>
<section class="card" id="photos"><h2>${ico('camera')} Papiers et photos</h2>
<div class="docs"><div><b>État des lieux</b><small>${ci ? `fait le ${esc(dateOf(ci.at))}${ci.checks?.length ? ` · ${ci.checks.length} point${ci.checks.length > 1 ? 's' : ''} noté${ci.checks.length > 1 ? 's' : ''}` : ' · rien à signaler'}` : 'à faire à l’arrivée du véhicule'}</small></div><div class="btns"><a class="btn ${ci ? 'ghost ' : ''}small" href="${href}/etat">${ci ? 'Refaire' : 'Faire l’état des lieux'}</a>${ci ? `<a class="btn ghost small" href="${href}/etat.pdf" target="_blank">PDF</a>${b.email ? `<form method="post" action="${href}/envoyer" class="inline"><input type="hidden" name="doc" value="etat"><button class="ghost small">${ico('send')} Au client</button></form>` : ''}` : ''}</div></div>
${tinted(b) || cert ? certRow(href, 'certificat', 'Certificat de pose — vitres teintées', cert, cert ? certState(cert) : 'à remplir en fin de prestation : teinte de chaque vitre, conformité') : ''}
${lit(b) || certF ? certRow(href, 'feux', 'Certificat de pose — feux teintés', certF, certF ? `non conforme, décharge${certF.ackAt ? ' acceptée' : ' à faire accepter'}` : 'à remplir : feux teintés, décharge signée par le client') : ''}
${renovated(b) || certP ? certRow(href, 'phares', 'Certificat de garantie — phares + PPF', certP, certP ? pharesState(certP) : `à remplir : film PPF garanti ${HEADLIGHT_YEARS} ans, rénovation, entretien`) : ''}
${others.length ? `<p class="dim" style="margin:6px 0 10px">Autre certificat : ${others.map(([d, l]) => `<a href="${href}/${d}">${esc(l)}</a>`).join(' · ')}</p>` : ''}
<h3>Avant <small class="dim">${files.filter((f) => f.kind === 'avant').length}</small></h3><div class="thumbs">${thumbs('avant') || '<p class="dim">Pas encore de photo.</p>'}</div>
${(b.stage === 'pret' || b.stage === 'rendu') && !files.some((f) => f.kind === 'apres') ? `<p class="msg msg--warn" style="margin:12px 0 0">${ico('camera')} La voiture est prête : prenez une belle photo (de trois quarts, en pleine lumière, voiture propre). Elle part ensuite sur votre fiche Google d’un geste, avec le bouton « Google » sous la photo.</p>` : ''}
<h3>Après <small class="dim">${files.filter((f) => f.kind === 'apres').length}</small></h3><div class="thumbs">${thumbs('apres') || '<p class="dim">Pas encore de photo.</p>'}</div>
<form method="post" action="${href}/photos" enctype="multipart/form-data" class="photoform"><div class="seg seg--2" role="radiogroup" aria-label="Photos">${[['avant', 'Avant'], ['apres', 'Après']].map(([k, l]) => `<label><input type="radio" name="moment" value="${k}"${(b.stage === 'pret' || b.stage === 'rendu' ? 'apres' : 'avant') === k ? ' checked' : ''}><span><b>${l}</b></span></label>`).join('')}</div>
<input type="file" name="photos" accept="image/*" multiple data-compress aria-label="Photos"><button class="small">${ico('camera')} Ajouter les photos</button></form></section>
</div>
<div class="grid">
<details class="card fold" id="deplacer"><summary><h2>${ico('cal')} Déplacer le rendez-vous</h2></summary><form method="post" action="${href}/deplacer" data-move data-minutes="${Number(b.minutes) || 120}">
<div class="row"><div><label for="d-date">Nouvelle date</label><input id="d-date" name="date" type="date" value="${esc(b.date)}" required></div><div><label for="d-heure">Heure</label><input id="d-heure" name="heure" type="time" step="900" value="${esc(b.time)}" required></div></div>
<div class="slots" data-move-slots aria-live="polite"></div>
<div class="checks"><label><input type="checkbox" name="prevenir" value="1"${b.email ? ' checked' : ' disabled'}> Prévenir le client par e-mail</label><label><input type="checkbox" name="force" value="1"> Garder ce créneau même s’il chevauche l’agenda</label></div>
<label for="d-note">Mot pour le client (facultatif)</label><textarea id="d-note" name="note" style="min-height:70px"></textarea>
<button>${ico('cal')} Déplacer</button></form></details>
<details class="card fold" id="annuler"><summary><h2 class="danger-link">${ico('trash')} Annuler le rendez-vous</h2></summary><form method="post" action="${href}/annuler">
${b.paid > 0 ? `<p class="dim" style="margin:0 0 10px">Déjà réglé : <b>${eur(b.paid)}</b>. Que devient-il ?</p><div class="checks radios">${[['report', `Reporté sur le prochain RDV (prévenu au moins ${R.moveHours} h avant ; noté sur sa fiche)`], ['keep', `Conservé (prévenu trop tard, absent, ou plus de ${R.lateMinutes} min de retard sans prévenir)`], ['refund', 'Remboursé en ligne, à titre de geste (Stripe, automatique)'], ['refundHand', 'Remboursé à l’atelier, à titre de geste (TPE, espèces)']].map(([k, l]) => `<label><input type="radio" name="acompte" value="${k}"${k === (zonedToUtcAt(b.date, b.time) - Date.now() >= R.moveHours * 3600000 ? 'report' : 'keep') ? ' checked' : ''}> ${esc(l)}</label>`).join('')}</div>` : ''}
<div class="checks"><label><input type="checkbox" name="prevenir" value="1"${b.email ? ' checked' : ' disabled'}> Prévenir le client par e-mail</label><label><input type="checkbox" name="confirme" value="1" required> Je confirme l’annulation</label></div>
<label for="x-note">Mot pour le client (facultatif)</label><textarea id="x-note" name="note" style="min-height:70px"></textarea>
<button class="danger">${ico('trash')} Annuler le rendez-vous</button><p class="hint">Le rendez-vous est retiré de l’agenda Google.</p></form></details>
</div>
${b.date <= paris(now).date || b.invoice ? invoiceCard(b) : ''}
${b.stage === 'rendu' || b.date < paris(now).date ? `<section class="card"><h2>${ico('star')} Suivi J+7</h2>${
  !b.email
    ? '<p class="dim" style="margin:0">Pas d’e-mail pour ce client.</p>'
    : `<p class="dim" style="margin:-6px 0 12px">${b.followup_at ? `Envoyé le ${esc(dateOf(b.followup_at))}${b.voucher ? `, avec le bon d’achat <span class="code">${esc(b.voucher)}</span>` : ''}${b.review_at ? ' et l’avis Google' : ''}.` : b.review_skip ? `Écarté du suivi le ${esc(dateOf(b.review_skip))}.` : `Une semaine après : des nouvelles, un bon d’achat de ${R.referral.amount} € et l’avis Google, préparés pour vous dans « Suivi J+7 ». Vous relisez, vous envoyez.`}</p><div class="btns"><a class="btn small${b.followup_at ? ' ghost' : ''}" href="${href}/suivi">${ico('mail')} ${b.followup_at ? 'Revoir le suivi' : 'Préparer le suivi'}</a>${b.review_at ? '' : `<form method="post" action="${href}/avis" class="inline"><button class="ghost small" data-confirm="${esc(`Envoyer seulement la demande d’avis Google à ${b.first || 'ce client'} (${b.email}) ?`)}">${ico('star')} Avis Google seul</button></form>`}${b.review_skip ? `<form method="post" action="${href}/avis-ignorer" class="inline"><input type="hidden" name="annuler" value="1"><button class="ghost small">Remettre dans le suivi</button></form>` : ''}</div>`
}</section>` : ''}`;
}

// ---------------------------------------------------------------- the invoice (Abby, 27 November 2026)
// The invoice of an appointment is made in Abby (the workshop's invoicing software, a plateforme
// agréée): the same lines as the appointment (those of the quote agreed), its discount, the
// deposit and every payment received, said at the foot of the invoice and noted in Abby. First a
// draft (nothing numbered, nothing sent), then « Valider » (its number for good), then, by hand,
// « Envoyer au client » (the e-mail seen first).
const PAY_METHOD = { especes: 'cash', tpe: 'credit_card', virement: 'transfer', cheque: 'cheque', stripe: 'credit_card' };
/** what the invoice of an appointment says: its lines, discount, total, the payments received */
/** the tinted lights fitted, from their certificate: « Feux arrière Fumé 80 % » */
function lightsFitted(b) {
  const cert = jsonOf(b.cert_feux, null);
  const parts = LIGHT_PLACES.filter(([k]) => cert?.places?.[k]).map(([k, label]) => `${label} ${LIGHT_SHADES[cert.places[k]] || ''}`.trim());
  return parts.join(' · ');
}
function invoiceOf(b) {
  const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
  const items = itemsOf(b);
  const ed = jsonOf(b.invoice, null)?.edits || null;
  const shades = certShades(b);
  const lit = lightsFitted(b);
  // the words of each line: as changed here, else the appointment's, with the shades fitted (the
  // certificates) added to the windows and lights; the prices are always the appointment's
  const lines = items.map((i, n) => {
    const e = ed?.lines?.length === items.length ? ed.lines[n] : null;
    const words = isTintLine(i.label) ? tintWords(i.label, i.detail, shades) : /feux/i.test(i.label) ? [i.detail || '', lit].filter(Boolean).join(' · ') : i.detail || '';
    return { label: e?.label || i.label, detail: e ? e.detail : words, qty: 1, unit: r2(i.price) };
  });
  const gross = r2(lines.reduce((a, l) => a + l.unit, 0));
  const discount = r2(b.discount);
  const total = r2(b.total);
  const pays = jsonOf(b.payments, []) || [];
  const later = r2(pays.reduce((a, p) => a + (Number(p.amount) || 0), 0));
  const gift = r2(b.gift_amount);
  const first = r2((Number(b.paid) || 0) - later - gift);
  const booked = items.filter((i) => !i.added);
  const bookedGross = r2(booked.reduce((a, i) => a + (Number(i.price) || 0), 0));
  const rate = (amount) => ([bookedGross, r2(bookedGross - discount)].some((t) => t > 0 && Math.abs(r2(t * R.depositRate) - amount) < 0.02) ? ` (${Math.round(R.depositRate * 100)} %)` : '');
  const out = [];
  if (first > 0.004) {
    const online = b.mode === 'deposit' || b.mode === 'full';
    out.push({ label: b.mode === 'full' ? 'Réglé en ligne par carte bancaire à la réservation' : online ? `Acompte${rate(first)} réglé en ligne par carte bancaire à la réservation` : b.mode === 'tpe' ? 'Réglé par carte bancaire (TPE) à la réservation' : 'Réglé à la réservation', amount: first, at: b.created, method: online || b.mode === 'tpe' ? 'credit_card' : 'other', other: online || b.mode === 'tpe' ? '' : 'Autre' });
  }
  if (gift > 0.004) out.push({ label: `Carte cadeau ${b.gift || ''}`.trim(), amount: gift, at: b.created, method: 'other', other: 'Carte cadeau' });
  for (const p of pays) {
    const ref = String(p.ref || '');
    if (ref === 'tpe') out.push({ label: `Acompte${rate(r2(p.amount))} réglé par carte bancaire (TPE) à la réservation`, amount: r2(p.amount), at: p.at, method: 'credit_card' });
    else if (p.how === 'credit') out.push({ label: 'Crédit partenaire', amount: r2(p.amount), at: p.at, method: 'other', other: 'Crédit partenaire' });
    else if (/^cadeau:/.test(ref)) out.push({ label: 'Carte cadeau', amount: r2(p.amount), at: p.at, method: 'other', other: 'Carte cadeau' });
    else if (ref.startsWith('cs_') || p.how === 'stripe') out.push({ label: 'Réglé en ligne par carte bancaire', amount: r2(p.amount), at: p.at, method: 'credit_card' });
    else out.push({ label: `Réglé à l’atelier ${{ especes: 'en espèces', tpe: 'par carte bancaire (TPE)', virement: 'par virement', cheque: 'par chèque' }[p.how] || ''}`.trim(), amount: r2(p.amount), at: p.at, method: PAY_METHOD[p.how] || 'other', ...(PAY_METHOD[p.how] ? {} : { other: HOW[p.how] || 'Autre' }) });
  }
  // the last payment: « solde » when it ends what was due
  const paid = r2(out.reduce((a, p) => a + p.amount, 0));
  if (out.length > 1 && Math.abs(paid - total) < 0.01) out[out.length - 1].label = out[out.length - 1].label.replace(/^Réglé/, 'Solde réglé');
  const day = (ms) => (ms ? new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: R.timeZone }).format(new Date(ms)) : '');
  const plate = b.plate ? ` (${b.plate})` : '';
  const header = ed?.header != null ? ed.header : [b.vehicle ? `Véhicule : ${b.vehicle}${plate}` : '', b.date ? `Prestation réalisée le ${day(zonedToUtcAt(b.date, b.time || '12:00'))} à l’atelier, ${B.address.street}, ${B.address.postalCode} ${B.address.city}` : ''].filter(Boolean).join('\n');
  const footer = [
    ed?.note || '',
    discount > 0 ? `Remise de ${eur(discount)}${b.code ? ` (code ${b.code})` : ''} déduite du total.` : '',
    ...out.map((p) => `${p.label}${p.at ? ` le ${day(p.at)}` : ''} : ${eur(p.amount)}.`),
    paid >= total - 0.004 && total > 0 ? `Facture acquittée : ${eur(total)} réglés.` : paid > 0 ? `Déjà réglé : ${eur(paid)} · reste à régler : ${eur(r2(total - paid))}.` : '',
  ].filter(Boolean).join('\n');
  const methods = [...new Set(out.map((p) => p.method))];
  const key = JSON.stringify([lines, discount, total, out.map((p) => [p.amount, p.method]), header, footer]);
  return { lines, gross, discount, total, payments: out, paid, due: r2(Math.max(0, total - paid)), header, footer, note: ed?.note || '', edited: !!ed, methods, key };
}
/** the invoice as Abby has it (27 November 2026): its draft deleted there, the appointment can make
 *  one again (the text changed here kept); numbered there, its number written here. `again`
 *  (10 December 2026: « Mettre à jour depuis Abby », its page opened): a numbered one read again
 *  until it is paid (marked « Payée » in Abby: « acquittée » here). b.synced: what changed */
async function syncInvoice(env, b, again = false) {
  const inv = jsonOf(b.invoice, null);
  if (!inv?.id || (inv.number && (!again || inv.paid || inv.cancelled))) return b;
  const live = await withKeys(env);
  if (!live.ABBY_API_KEY) return b;
  const r = await abbyDoc(live, inv.id);
  if (r.status === 404 && !inv.number) {
    const v = inv.edits ? { edits: inv.edits } : null;
    await db(env, 'booking/invoice', { session: b.session, invoice: v });
    return { ...b, invoice: v ? JSON.stringify(v) : '', invoiceGone: true, synced: 'gone' };
  }
  if (!r.ok) return { ...b, synced: r.status === 404 ? 'missing' : 'error' };
  const v = abbyMerged(inv, r.data);
  if (!v) return b;
  await db(env, 'booking/invoice', { session: b.session, invoice: v.inv });
  return { ...b, invoice: JSON.stringify(v.inv), synced: v.what };
}
/** what Abby says of an invoice, written on ours: numbered, paid, cancelled, its total; null: as it was */
function abbyMerged(a, data) {
  const s = abbyInvoiceState(data);
  console.log('[abby] facture relue', a.id, s.state || '(sans état)', s.number || '(sans numéro)');
  if (!s.number || /^draft$/i.test(s.state)) return null;
  const v = { ...a, number: s.number, state: s.state, finalizedAt: a.finalizedAt || Date.now(), ...(s.total != null ? { total: s.total } : {}) };
  if (s.paid && !a.paid) Object.assign(v, { paid: true, paidAt: Date.now() });
  if (s.cancelled) v.cancelled = true;
  const what = s.cancelled && !a.cancelled ? 'cancelled' : s.paid && !a.paid ? 'paid' : !a.number ? 'numbered' : '';
  return what || v.total !== a.total || v.state !== a.state ? { inv: v, what } : null;
}
/** the invoice of an appointment, on its page: to prepare, a draft, or made (its number) */
function invoiceCard(b) {
  const href = bookingHref(b.session);
  const inv = jsonOf(b.invoice, null);
  const done = inv?.number;
  return `<section class="card" id="facture"><h2>${ico('doc')} Facture</h2>${
    !inv?.id
      ? `<p class="dim" style="margin:-6px 0 12px">Faite dans Abby, avec les lignes du rendez-vous (celles du devis convenu), la remise, l’acompte et chaque paiement reçu.</p><a class="btn small" href="${href}/facture">${ico('doc')} ${inv ? 'Reprendre la facture' : 'Préparer la facture'}</a>`
      : !done
        ? `<p class="dim" style="margin:-6px 0 12px">Brouillon dans Abby, pas encore numéroté ni envoyé.</p><a class="btn small" href="${href}/facture">${ico('check')} Voir et valider</a>`
        : `<p style="margin:-6px 0 12px"><b>Facture n° ${esc(inv.number)}</b> · ${eur(inv.total || 0)}${inv.cancelled ? ' · <span class="dim">annulée dans Abby</span>' : inv.paid ? ' · <span class="ok">acquittée</span>' : ''}${inv.sentAt ? ` · envoyée le ${esc(dateOf(inv.sentAt))}` : ''}</p>${inv.paid && Number(b.total) - Number(b.paid) > 0.01 ? `<p class="msg msg--warn" style="margin:-4px 0 12px">Payée dans Abby, mais ${eur(Math.round((Number(b.total) - Number(b.paid)) * 100) / 100)} ne sont pas encore notés ici : <a href="#encaisser">encaissez le solde</a> (espèces, TPE…) pour la caisse et le chiffre du mois.</p>` : ''}<div class="btns"><a class="btn ghost small" href="${href}/facture.pdf" target="_blank" rel="noopener">${ico('download')} PDF</a><a class="btn small" href="${href}/facture">${ico('send')} ${inv.sentAt ? 'Renvoyer' : 'Envoyer'} au client</a></div>`
  }</section>`;
}
/** « Facture »: what will be invoiced, then the draft in Abby, then « Valider », then « Envoyer » */
async function invoicePage(env, url, b, now) {
  const href = bookingHref(b.session);
  const inv = jsonOf(b.invoice, null);
  const x = invoiceOf(b);
  const on = !!env.ABBY_API_KEY;
  const changed = !!inv?.id && !inv.number && inv.key !== x.key;
  const editable = !inv?.number && on && x.lines.length;
  // (not made yet: each line's words, the head and a note to change; the prices are the appointment's)
  const rows = editable
    ? x.lines.map((l, n) => `<li class="invline"><div class="invline__f"><label for="il-${n}">Ligne ${n + 1}</label><input id="il-${n}" name="l_label" value="${esc(l.label)}" required maxlength="250" data-noemoji><textarea name="l_detail" aria-label="Description de la ligne ${n + 1}" data-noemoji placeholder="Description (facultatif) : teintes, finition, détail…" maxlength="1000">${esc(l.detail)}</textarea></div><b>${eur(l.unit)}</b></li>`).join('')
    : x.lines.map((l) => `<li><span>${esc(l.label)}${l.detail ? `<small>${esc(l.detail)}</small>` : ''}</span><b>${eur(l.unit)}</b></li>`).join('');
  const payRows = x.payments.map((p) => `<div class="recap__due"><span>${esc(p.label)}${p.at ? ` <small>le ${esc(dateOf(p.at))}</small>` : ''}</span><b>${eur(p.amount)}</b></div>`).join('');
  const what = `${editable ? `<form class="card" method="post" action="${href}/facture/modifier" id="facture-texte">` : '<section class="card">'}<h2>${ico('doc')} Ce qui est facturé</h2><p class="dim" style="margin:-6px 0 12px">${esc([name(b), b.email, b.vehicle && `${b.vehicle}${b.plate ? ` (${b.plate})` : ''}`, dayLabel(b.date, { weekday: 'long', day: 'numeric', month: 'long' })].filter(Boolean).join(' · '))}</p>
${editable ? `<label for="i-head">En tête de la facture</label><textarea id="i-head" name="entete" data-noemoji maxlength="1000" style="min-height:104px">${esc(x.header)}</textarea>` : ''}
<ul class="recap${editable ? ' recap--inv' : ''}">${rows || '<li><span class="dim">Aucune prestation sur ce rendez-vous.</span></li>'}</ul>
${x.discount ? `<div class="recap__due"><span>Remise${b.code ? ` <small>code ${esc(b.code)}</small>` : ''}</span><b>−${eur(x.discount)}</b></div>` : ''}
<div class="recap__tot"><span>Total</span><b>${eur(x.total)}</b></div>${payRows}
<div class="recap__tot recap__left"><span>${x.due > 0 ? 'Reste à régler' : 'Facture acquittée'}</span><b>${eur(x.due)}</b></div>
${editable ? `<label for="i-note">Mention en plus, au pied de la facture (facultatif)</label><textarea id="i-note" name="mention" data-noemoji maxlength="1000" style="min-height:60px" placeholder="ex. Garantie à vie sur le film et la pose.">${esc(x.note)}</textarea>
<p class="hint">Les prix, la remise et les paiements viennent du rendez-vous : pour les changer, ajoutez ou retirez une prestation sur sa fiche.</p>
<div class="btns"><button class="ghost">${ico('check')} Enregistrer le texte</button>${x.edited ? `<button class="ghost" name="reset" value="1" data-confirm="Revenir au texte du rendez-vous ?">Revenir au texte du rendez-vous</button>` : ''}<button formaction="${href}/facture/brouillon">${ico('doc')} ${inv?.id ? 'Mettre à jour le brouillon' : 'Créer le brouillon dans Abby'}</button></div>` : ''}
<p class="hint">Pas de TVA (TVA non applicable, art. 293 B du CGI). Au pied de la facture : ${esc(x.footer.replace(/\n/g, ' · '))}</p>${editable ? '</form>' : '</section>'}`;
  let act;
  if (!on) act = `<section class="card"><p class="msg msg--err">Abby n’est pas branché : collez sa clé dans <a href="/atelier/connexions">Connexions</a>.</p></section>`;
  else if (!x.lines.length) act = '<section class="card"><p class="msg msg--err">Ajoutez d’abord les prestations du rendez-vous.</p></section>';
  else if (!inv?.id)
    act = `<section class="card"><h2>${ico('doc')} 1. Le brouillon dans Abby</h2><p class="dim" style="margin:-6px 0 12px">Ajustez le texte si besoin (les teintes posées, une finition…), puis « Créer le brouillon dans Abby » : le client est retrouvé dans Abby (ou créé), la facture y est écrite en brouillon. Rien n’est numéroté ni envoyé ; vous la voyez ensuite telle qu’Abby la présente.</p></section>`;
  else if (!inv.number)
    act = `<section class="card"><h2>${ico('check')} 2. Vérifier, puis valider</h2>${changed ? `<p class="msg msg--warn">Le rendez-vous a changé depuis le brouillon : mettez-le à jour avant de valider.</p>` : ''}<div class="btns"><a class="btn ghost" href="${href}/facture.pdf" target="_blank" rel="noopener">${ico('doc')} Voir le brouillon (PDF Abby)</a>${changed ? `<button class="ghost" form="facture-texte" formaction="${href}/facture/brouillon">${ico('bolt')} Mettre à jour le brouillon</button>` : ''}<form method="post" action="${href}/facture/supprimer" class="inline"><button class="ghost" data-confirm="Supprimer ce brouillon (dans Abby aussi) ? Le texte que vous avez changé est gardé.">${ico('trash')} Supprimer le brouillon</button></form></div>
${changed ? '' : `<form method="post" action="${href}/facture/valider" style="margin-top:14px"><div class="checks"><label><input type="checkbox" name="paiements" value="1"${x.paid > 0 ? ' checked' : ' disabled'}> Noter dans Abby les paiements reçus (${eur(x.paid)})${x.due > 0 ? '' : ' : la facture sera acquittée'}</label></div><button data-confirm="Valider la facture ? Abby lui donne son numéro définitif : elle ne pourra plus être modifiée, seulement annulée par un avoir.">${ico('check')} Valider la facture (numéro définitif)</button><p class="hint">Rien n’est envoyé au client à cette étape.</p></form>`}</section>`;
  else {
    const { to, mail } = docMail(b, 'facture', null);
    act = `<section class="card"><h2>${ico('check')} Facture n° ${esc(inv.number)}</h2><p class="dim" style="margin:-6px 0 12px">Validée le ${esc(dateOf(inv.finalizedAt || inv.at))}${inv.paid ? ' · acquittée, paiements notés dans Abby' : inv.payErr ? ` · paiements non notés : ${esc(inv.payErr)}` : ''}${inv.sentAt ? ` · envoyée le ${esc(dateOf(inv.sentAt))}` : ''}.</p>
<div class="pdfview"><iframe src="${href}/facture.pdf#view=FitH" title="Facture (PDF)" loading="lazy"></iframe></div><div class="btns"><a class="btn ghost" href="${href}/facture.pdf" target="_blank" rel="noopener">${ico('download')} Ouvrir le PDF</a></div></section>
<section class="card mailprev"><h2>${ico('send')} L’e-mail au client</h2><p class="mailprev__row"><span>À</span><b>${esc(to || 'pas d’adresse e-mail')}</b></p><p class="mailprev__row"><span>Objet</span><b>${esc(mail.title)}</b></p><p class="mailprev__txt">Bonjour ${esc(mail.c.firstName || '')},<br>${esc(mail.text)}</p><p class="dim" style="margin:6px 0 12px">Pièce jointe : ${esc(mail.files[0].filename)} · <a href="${href}/facture/email" target="_blank" rel="noopener">voir l’e-mail tel qu’il part</a></p>
${to ? `<form method="post" action="${href}/facture/envoyer"><button data-confirm="Envoyer la facture à ${esc(to)} ?">${ico('send')} ${inv.sentAt ? 'Renvoyer' : 'Envoyer'} la facture au client</button></form>` : '<p class="msg msg--err">Ajoutez l’adresse e-mail du client sur sa fiche.</p>'}</section>`;
  }
  const body = `<a class="crumb" href="${href}">${ico('back')} ${esc(name(b))}</a><h1>Facture <em>${inv?.number ? `n° ${esc(inv.number)}` : 'à préparer'}</em></h1><p class="lead">Les lignes sont celles du rendez-vous, c’est-à-dire celles du devis convenu, avec la remise, l’acompte et chaque paiement reçu.</p>
<div class="grid">${what}<div>${act}</div></div>`;
  return page('Facture', '/atelier/rdv', body, url, { now });
}
/** the invoice's steps (POST): the draft (made or written again), « Valider » (its number, the
 *  payments noted), the PDF, the e-mail to the client */
async function invoiceStep(env, b, what, f, now) {
  const href = bookingHref(b.session);
  const inv = jsonOf(b.invoice, null);
  const x = invoiceOf(b);
  const save = (v) => db(env, 'booking/invoice', { session: b.session, invoice: v });
  // the text changed here (each line's words, the head, a note), kept before the draft
  const readEdits = () => {
    const labels = f.getAll('l_label').map((v) => String(v).trim().slice(0, 250));
    const details = f.getAll('l_detail').map((v) => String(v).replace(/\r\n?/g, '\n').trim().slice(0, 1000));
    if (labels.length !== x.lines.length) return null;
    return { lines: labels.map((label, n) => ({ label: label || x.lines[n].label, detail: details[n] ?? '' })), header: String(f.get('entete') ?? '').replace(/\r\n?/g, '\n').trim().slice(0, 1000), note: String(f.get('mention') ?? '').replace(/\r\n?/g, '\n').trim().slice(0, 1000) };
  };
  if (what === 'facture/modifier' || (what === 'facture/brouillon' && f?.has('l_label'))) {
    if (inv?.number) return back(`${href}/facture`, { err: 'Cette facture est déjà validée : son texte ne change plus.' });
    const edits = f.get('reset') ? null : readEdits();
    if (!f.get('reset') && !edits) return back(`${href}/facture`, { err: 'Le rendez-vous a changé pendant la modification : recommencez.' });
    const next = { ...(inv || {}), edits };
    if (!edits) delete next.edits;
    await save(Object.keys(next).length ? next : null);
    if (what === 'facture/modifier') return back(`${href}/facture`, { ok: f.get('reset') ? 'Texte du rendez-vous remis.' : `Texte enregistré.${inv?.id ? ' Mettez à jour le brouillon pour qu’Abby le prenne.' : ''}` });
    return invoiceStep(env, { ...b, invoice: Object.keys(next).length ? JSON.stringify(next) : '' }, what, null, now);
  }
  if (what === 'facture/brouillon') {
    if (inv?.number) return back(`${href}/facture`, { err: 'Cette facture est déjà validée.' });
    if (!x.lines.length) return back(`${href}/facture`, { err: 'Ajoutez d’abord les prestations du rendez-vous.' });
    const c = await abbyContact(env, { abbyId: b.client_abby, first: b.first, last: b.last, email: b.email, phone: b.phone, company: b.company });
    if (!c.ok) return back(`${href}/facture`, { err: c.error });
    if (c.id !== b.client_abby && b.client_id) await db(env, 'client/abby', { id: b.client_id, abby: c.id });
    const d = await abbyDraft(env, c.id, x, inv?.id || '');
    if (d.id && !inv?.id) await save({ ...(inv || {}), id: d.id, contact: c.id, at: now, key: '', total: x.total });
    if (!d.ok) return back(`${href}/facture`, { err: d.error });
    await save({ ...(inv || {}), id: d.id, contact: c.id, at: inv?.at || now, key: x.key, total: x.total, state: 'draft' });
    return back(`${href}/facture`, { ok: `Brouillon ${inv?.id ? 'mis à jour' : 'créé'} dans Abby${c.made ? ` (${b.first || 'le client'} ajouté à vos clients Abby)` : ''} : vérifiez-le, puis validez.${d.warnings?.length ? ` Abby signale : ${d.warnings.join(' ; ')}` : ''}` });
  }
  if (what === 'facture/supprimer') {
    if (inv?.number) return back(`${href}/facture`, { err: 'Une facture validée ne se supprime pas : elle s’annule par un avoir, dans Abby.' });
    if (inv?.id) {
      const del = await abbyDelete(env, inv.id);
      if (!del.ok) return back(`${href}/facture`, { err: del.error });
    }
    await save(inv?.edits ? { edits: inv.edits } : null);
    return back(`${href}/facture`, { ok: 'Brouillon supprimé : vous pouvez en créer un nouveau.' });
  }
  if (what === 'facture/valider') {
    if (!inv?.id) return back(`${href}/facture`, { err: 'Créez d’abord le brouillon.' });
    if (inv.number) return back(`${href}/facture`, { ok: `Facture n° ${inv.number} déjà validée.` });
    if (inv.key !== x.key) return back(`${href}/facture`, { err: 'Le rendez-vous a changé depuis le brouillon : mettez-le à jour avant de valider.' });
    const fin = await abbyFinalize(env, inv.id);
    if (!fin.ok) return back(`${href}/facture`, { err: fin.error });
    const done = { ...inv, number: fin.number, state: fin.state, finalizedAt: now, total: x.total };
    if (f?.get('paiements') && x.payments.length) {
      const p = await abbyPaid(env, inv.id, x.payments);
      if (p.ok) Object.assign(done, { paid: x.due <= 0.004, paidAt: now, state: x.due <= 0.004 ? 'paid' : done.state });
      else done.payErr = p.error;
    }
    await save(done);
    return back(`${href}/facture`, done.payErr ? { err: `Facture n° ${done.number} validée, mais ${done.payErr}` } : { ok: `Facture n° ${done.number} validée${done.paid ? ', acquittée' : ''}. Rien n’est parti au client.` });
  }
  if (what === 'facture/envoyer') {
    if (!inv?.number) return back(`${href}/facture`, { err: 'Validez d’abord la facture.' });
    const bytes = await abbyPdf(env, inv.id);
    if (!bytes) return back(`${href}/facture`, { err: 'Le PDF n’a pas pu être lu dans Abby : réessayez.' });
    const { to, mail } = docMail(b, 'facture', bytes);
    if (!to) return back(`${href}/facture`, { err: 'Ce client n’a pas d’adresse e-mail.' });
    const ok = await sendRdvDocuments(env, mail)
      .then(() => true)
      .catch((err) => (console.error('[mail] facture', err.message), false));
    if (ok) await save({ ...inv, sentAt: now });
    return back(`${href}/facture`, ok ? { ok: `Facture n° ${inv.number} envoyée à ${to}.` } : { err: 'L’e-mail n’est pas parti : réessayez.' });
  }
  return back(href, {});
}

/** the actions of an appointment's day */
// ---------------------------------------------------------------- « Suivi J+7 » (27 November 2026)
/** the voucher of an appointment honoured: R.referral.amount €, for the client or someone close, once,
 *  R.referral.months months; the same code each time it is asked for (store.js, code/create) */
const voucherFor = (env, b, now) => referralFor(env, { owner: [b.first, b.last].filter(Boolean).join(' ') || 'Client', email: b.email, origin: `bon:${b.session}`, clientId: b.client_id }, now);
/** the services of an appointment in words: « vitres teintées (3/4 arrière) et feux teintés (feux arrière) » */
const servicesWords = (b) =>
  itemsOf(b)
    .map((i) => {
      const [n, part] = String(i.label || '').split(' — ');
      return part ? `${n.toLowerCase()} (${part.toLowerCase()})` : n.toLowerCase();
    })
    .filter(Boolean)
    .join(' et ');
/** the message of the « Suivi J+7 », in the workshop's words (adjusted before it leaves) */
export function checkInText(b) {
  const what = servicesWords(b);
  const tint = itemsOf(b).some((i) => /vitres? teint/i.test(i.label || ''));
  return [
    `Bonjour ${b.first || ''},`.replace(' ,', ','),
    `Je tenais à vous écrire pour vous dire merci, sincèrement. Merci pour votre visite à l’atelier, et merci pour la confiance que vous m’avez accordée${b.vehicle ? ` avec votre ${b.vehicle}` : ''}${what ? ` (${what.replace(/ \(([^)]*)\)/g, ' $1')})` : ''}. Pour un artisan comme moi, c’est ce qui donne tout son sens à mon métier.`,
    `Une semaine plus tard, j’aimerais beaucoup savoir : est-ce que ma prestation vous plaît ? Est-ce que tout se passe bien ?${tint ? ' Le petit voile des premiers jours sur les vitres a normalement disparu.' : ''}`,
    `Et s’il y a la moindre chose qui vous chagrine, dites-le-moi, on en parle tranquillement : on reste des humains avant tout, et je cherche constamment à m’améliorer. Il suffit de répondre à cet e-mail, ou de m’appeler au ${B.phone}.`,
    `Pour vous remercier, je vous offre un **bon d’achat de ${eur(R.referral.amount)}**, à valoir pour vous ou pour un proche : votre carte cadeau, à votre nom, est juste en dessous 🎁`,
    'Avec toute ma gratitude, et à très bientôt à l’atelier,',
    signature(),
  ].join('\n\n');
}
/** an e-mail exactly as the client gets it, nothing sent (a new tab) */
const mailPreview = (m, to) =>
  new Response(
    `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Aperçu de l’e-mail</title></head><body style="margin:0;background:#ece8e1;font-family:Arial,Helvetica,sans-serif"><div style="position:sticky;top:0;z-index:2;padding:12px 16px;background:#fff4d6;border-bottom:1px solid #e9cd82;font:14px/1.45 Arial,sans-serif;color:#3b3833"><b>Aperçu</b> — rien n’a été envoyé. Touchez « Fermer » (ou fermez cet onglet) pour revenir.</div><div style="max-width:640px;margin:16px auto;padding:0 8px"><p style="font:13px Arial,sans-serif;color:#6b675f;margin:0 0 8px">À : <b style="color:#111">${esc(to)}</b> · Objet : <b style="color:#111">${esc(m.subject)}</b></p></div>${String(m.html).replace(/^[^]*?<body[^>]*>/i, '').replace(/<\/body>[^]*$/i, '')}</body></html>`,
    { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'content-security-policy': "default-src 'none'; img-src https: data:; style-src 'unsafe-inline'", 'x-frame-options': 'DENY' } }
  );
/** the list: the appointments honoured a week ago (a month back at most) to follow up, then the
 *  last ones sent with their voucher (used, still valid, expired) */
async function followPage(env, url, now) {
  const today = paris(now).date;
  const [{ due }, { sent }] = await Promise.all([db(env, 'followups/due', { upto: addDays(today, -7), from: addDays(today, -30) }), db(env, 'followups/sent', { limit: 30 })]);
  const ago = (d) => {
    const n = Math.round((Date.parse(`${today}T12:00:00Z`) - Date.parse(`${d}T12:00:00Z`)) / DAY);
    return n >= 14 ? `il y a ${Math.floor(n / 7)} semaines` : `il y a ${n} jours`;
  };
  const row = (x) => `<li class="revrow"><a href="${bookingHref(x.session)}/suivi"><span class="avatar avatar--s" aria-hidden="true">${esc(initials(x))}</span><span><b>${esc(name(x))}</b><span class="dim">${esc([x.vehicle, servicesWords(x)].filter(Boolean).join(' · '))}</span><span class="dim">${esc(`RDV du ${dayLabel(x.date, { day: 'numeric', month: 'long' })} · ${ago(x.date)}${x.asked ? ' · avis Google déjà demandé' : ''}`)}</span></span></a><span class="btns revrow__b"><form method="get" action="${bookingHref(x.session)}/suivi" class="inline"><button class="small">${ico('mail')} Préparer l’e-mail</button></form><form method="post" action="${bookingHref(x.session)}/avis-ignorer" class="inline"><input type="hidden" name="retour" value="/atelier/suivi"><button class="ghost small">Écarter</button></form></span></li>`;
  const state = (x) => (!x.voucher ? '' : x.voucher_used ? `bon ${x.voucher} utilisé` : x.voucher_expires && x.voucher_expires < now ? `bon ${x.voucher} expiré` : `bon ${x.voucher} valable jusqu’au ${dateOf(x.voucher_expires)}`);
  const sentRow = (x) => `<li><a href="${bookingHref(x.session)}/suivi"><span class="avatar avatar--s" aria-hidden="true">${esc(initials(x))}</span><span><b>${esc(name(x))}</b><span class="dim">${esc([`envoyé le ${dateOf(x.followup_at)}`, state(x), x.review_at ? 'avis Google proposé' : ''].filter(Boolean).join(' · '))}</span></span></a></li>`;
  const body = `<h1>Suivi <em>J+7</em></h1>
<p class="lead">Une semaine après chaque rendez-vous honoré : prendre des nouvelles, offrir un bon d’achat de ${R.referral.amount} € (pour le client ou un proche, valable ${R.referral.months} mois) et proposer l’avis Google. Chaque e-mail est préparé : vous le relisez, l’ajustez, et c’est vous qui l’envoyez.</p>
<section class="card"><h2>${ico('mail')} À envoyer <span class="dim" style="margin-left:auto;font-weight:500">${due.length}</span></h2>${due.length ? `<ul class="todo">${due.map(row).join('')}</ul>` : '<p class="empty">Rien à envoyer : chaque rendez-vous honoré arrive ici une semaine après.</p>'}</section>
<section class="card"><h2>${ico('check')} Envoyés</h2>${sent.length ? `<ul class="todo">${sent.map(sentRow).join('')}</ul>` : '<p class="empty">Aucun suivi envoyé pour l’instant.</p>'}</section>`;
  return page('Suivi J+7', '/atelier', body, url, { now });
}
/** one follow-up: the message prepared, the voucher, the Google review (ticked unless already asked) */
async function checkInPage(env, url, b, now) {
  const href = bookingHref(b.session);
  if (!b.email) return back(href, { err: 'Ce client n’a pas d’adresse e-mail : appelez-le pour prendre de ses nouvelles.' });
  const [v, { asked }] = await Promise.all([voucherFor(env, b, now).catch(() => null), db(env, 'client/reviewed', { clientId: b.client_id })]);
  const reviewed = !!asked || b.review_at > 0;
  const what = servicesWords(b);
  const sent = b.followup_at ? `<p class="msg msg--ok">${ico('check')} Suivi envoyé le ${esc(dateOf(b.followup_at))}${b.voucher ? `, avec le bon ${esc(b.voucher)}` : ''}. Vous pouvez le renvoyer.</p>` : '';
  const voucher = v?.code
    ? `<div class="giftdue"><div><b>${ico('gift')} ${eur(v.amount)} offerts · <span class="code">${esc(v.code)}</span></b><small>Pour ${esc(b.first || 'le client')} ou un proche, jusqu’au ${esc(dateOf(v.expires))}, comme une carte cadeau : en ligne dans « Carte cadeau » (avec un code promo si besoin), ou à l’atelier.</small></div></div>${v.used ? '<p class="msg msg--warn" style="margin:0">Ce bon a déjà été utilisé : il ne part pas dans l’e-mail.</p>' : '<p class="dim" style="margin:0">Dans l’e-mail : la carte cadeau dorée à son nom, sous le message, avec « Voir ma carte en 3D » et « Réserver avec ce bon ».</p>'}`
    : '<p class="msg msg--warn" style="margin:0">Le bon d’achat n’a pas pu être créé : l’e-mail partira sans lui.</p>';
  const body = `<a class="crumb" href="/atelier/suivi">${ico('back')} Suivi J+7</a>
<h1>Suivi J+7 · <em>${esc(name(b))}</em></h1>
<p class="lead">RDV du ${esc(dayLabel(b.date, { weekday: 'long', day: 'numeric', month: 'long' }))}${b.vehicle ? ` · ${esc(b.vehicle)}` : ''}${what ? ` · ${esc(what)}` : ''}. <a href="${href}">Voir le rendez-vous</a></p>
${sent}<form method="post" action="${href}/suivi">
<section class="card"><h2>${ico('mail')} Le message</h2><p class="dim" style="margin:-6px 0 12px">Préparé pour ${esc(b.first || 'le client')} : relisez, ajustez. Les mots entre **deux étoiles** partent en gras.</p><label for="ci-msg">Message à ${esc(b.email)}</label><textarea id="ci-msg" name="message" style="min-height:300px">${esc(checkInText(b))}</textarea></section>
<section class="card"><h2>${ico('gift')} Le bon d’achat</h2>${voucher}</section>
<section class="card"><h2>${ico('star')} L’avis Google</h2><div class="checks"><label><input type="checkbox" name="avis" value="1" checked> Proposer de laisser un avis sur Google</label></div><p class="hint" style="margin:0">Proposé d’office : chaque avis aide l’atelier à être bien référencé sur Google. Il reste à part du bon d’achat, qui remercie de la visite (Google interdit de récompenser un avis).${reviewed ? ' Déjà proposé à ce client lors d’un autre rendez-vous.' : ''}</p></section>
<div class="btns"><button data-confirm="${esc(`Envoyer le suivi à ${b.first || name(b)} (${b.email}) ?`)}">${ico('send')} Envoyer à ${esc(b.first || 'le client')}</button><button class="ghost" formaction="${href}/suivi/apercu" formtarget="_blank">${ico('search')} Voir l’e-mail</button></div></form>
${b.followup_at || b.review_skip ? '' : `<form method="post" action="${href}/avis-ignorer" style="margin-top:12px"><input type="hidden" name="retour" value="/atelier/suivi"><button class="ghost small">Écarter ce client du suivi</button></form>`}`;
  return page(`Suivi J+7 — ${name(b)}`, '/atelier', body, url, { now });
}

async function rdvDay(req, env, url, session, what, now) {
  const href = bookingHref(session);
  const { booking: b } = await db(env, 'booking/get', { session });
  if (!b) return back('/atelier/rdv', { err: 'Rendez-vous introuvable.' });
  const POST = req.method === 'POST';
  const f = POST && !['etat', 'photos'].includes(what) ? await req.formData() : null;
  const g = (k) => String(f?.get(k) ?? '').trim();
  // the invoice (Abby)
  if (what === 'facture' && !POST) {
    const nb = await syncInvoice(env, b, true).catch(() => b);
    if (nb.invoiceGone && !url.searchParams.get('err')) url.searchParams.set('ok', 'Le brouillon a été supprimé dans Abby : vous pouvez en créer un nouveau.');
    return invoicePage(env, url, nb, now);
  }
  if (what.startsWith('facture/') && what !== 'facture/email' && POST) return invoiceStep(env, b, what, f, now);
  if (what === 'facture.pdf' && !POST) {
    const inv = jsonOf(b.invoice, null);
    const bytes = inv?.id ? await abbyPdf(env, inv.id) : null;
    if (!bytes) return back(`${href}/facture`, { err: 'Le PDF n’a pas pu être lu dans Abby.' });
    return new Response(bytes, { headers: { 'content-type': 'application/pdf', 'content-disposition': `inline; filename*=UTF-8''${encodeURIComponent(`Facture ${inv.number || 'brouillon'} - ${B.name}.pdf`)}`, 'cache-control': 'no-store' } });
  }
  if (what === 'facture/email' && !POST) return docMailPreview(env, b, 'facture');
  if (what === 'etape' && POST) {
    const stage = g('etape') === b.stage ? '' : g('etape');
    const r = await atelierStage(env, session, stage, { mail: true }, now);
    const dest = /^\/atelier(\/(journee|ecran)([?][\w=&-]*)?)?$/.test(g('retour')) ? g('retour') : href;
    const q = new URLSearchParams(r.ok ? { ok: stage === 'pret' ? (r.mailed ? `Prêt : ${b.first || 'le client'} a reçu l’e-mail « votre véhicule est prêt »${r.pushed ? ' et une notification sur son appli' : ''}.` : r.pushed ? `Prêt : ${b.first || 'le client'} a reçu une notification sur son appli (pas d’e-mail : pas d’adresse ou e-mails clients désactivés).` : 'Prêt (pas d’e-mail envoyé : pas d’adresse ou e-mails clients désactivés).') : stage ? `Étape : ${STAGE_LABEL[stage]}.` : 'Étape retirée.' } : { err: r.error });
    return redirect(`${dest}${dest.includes('?') ? '&' : '?'}${q}`);
  }
  if (what === 'encaisser' && POST) {
    const r = await atelierPay(env, session, { amount: g('montant'), how: g('moyen'), done: !!f.get('rendu') }, now);
    const left = Math.max(0, Math.round((r.booking?.total - r.booking?.paid) * 100) / 100);
    const dest = /^\/atelier(\/(journee|ecran)([?][\w=&-]*)?)?$/.test(g('retour')) ? g('retour') : href;
    return redirect(`${dest}${dest.includes('?') ? '&' : '?'}${new URLSearchParams(r.ok ? { ok: `${eur(Number(g('montant').replace(',', '.')) || 0)} encaissés · ${HOW[g('moyen')] || 'autre'} — ${left > 0 ? `reste ${eur(left)}` : 'tout est réglé'}.` } : { err: r.error })}`);
  }
  if (what === 'encaissement-retirer' && POST) {
    const r = await db(env, 'booking/payment/remove', { session, ref: g('ref') });
    if (!r.ok) return back(href, { err: r.error });
    await refreshEvent(env, r.booking).catch(() => {});
    const left = Math.max(0, Math.round((r.booking.total - r.booking.paid) * 100) / 100);
    return back(href, { ok: `Encaissement retiré : ${eur(r.removed.amount)} (${(HOW[r.removed.how] || '').toLowerCase()}). ${left > 0 ? `Reste à régler : ${eur(left)}.` : 'Tout est réglé.'}` });
  }
  if (what === 'deplacer' && POST) {
    const r = await atelierMove(env, session, { date: g('date'), time: g('heure'), force: !!f.get('force'), mail: !!f.get('prevenir'), note: g('note') }, now);
    if (!r.ok) return back(href, { err: r.error });
    return redirect(`/atelier/ecran?${new URLSearchParams({ date: g('date'), ok: `Rendez-vous déplacé au ${dayLabel(g('date'), { weekday: 'long', day: 'numeric', month: 'long' })} à ${hour(g('heure'))}${r.mailed ? ', client prévenu par e-mail' : ''}.` })}`);
  }
  if (what === 'annuler' && POST) {
    if (!f.get('confirme')) return back(href, { err: 'Cochez « Je confirme l’annulation ».' });
    const r = await atelierCancelBooking(env, session, { deposit: g('acompte'), mail: !!f.get('prevenir'), note: g('note') }, now);
    // its drop-off goes with it
    if (r.ok && b.depot_event) {
      await deleteEvent(env, env.CALENDAR_WRITE, b.depot_event).catch(() => {});
      await db(env, 'booking/depot', { session, at: 0, event: '' });
    }
    return back(href, r.ok ? { ok: `Rendez-vous annulé${r.refunded ? `, ${eur(r.refunded)} remboursés en ligne` : ''}${r.mailed ? ', client prévenu' : ''}.` } : { err: r.error });
  }
  // « Suivi J+7 »: the e-mail prepared (news, the voucher, the Google review), adjusted, sent by hand
  if (what === 'suivi' && !POST) return checkInPage(env, url, b, now);
  if ((what === 'suivi' || what === 'suivi/apercu') && POST) {
    if (!b.email) return back(href, { err: 'Ce client n’a pas d’adresse e-mail.' });
    const text = String(f.get('message') ?? '').replace(/\r\n?/g, '\n').trim().slice(0, 5000);
    if (!text) return back(`${href}/suivi`, { err: 'Écrivez le message.' });
    const v = await voucherFor(env, b, now).catch((err) => (console.error('[suivi] bon', err?.message || err), null));
    const review = !!f.get('avis');
    const x = { c: { firstName: b.first, email: b.email }, vehicle: b.vehicle, text, voucher: v?.code && !v.used ? { code: v.code, amount: v.amount, expires: v.expires, name: v.owner || name(b) } : null, review };
    if (what === 'suivi/apercu') {
      const box = { ...env, CAPTURE: [], RESEND_API_KEY: env.RESEND_API_KEY || 're_apercu' };
      await sendCheckIn(box, x);
      return mailPreview(box.CAPTURE[0], b.email);
    }
    const sent = await sendCheckIn(env, x)
      .then(() => true)
      .catch((err) => (console.error('[suivi]', err?.message || err), false));
    if (!sent) return back(`${href}/suivi`, { err: 'L’e-mail n’est pas parti : réessayez dans un instant.' });
    await db(env, 'booking/followup', { session, code: x.voucher?.code || '', review, now });
    return back('/atelier/suivi', { ok: `Suivi envoyé à ${b.first || name(b)}${x.voucher ? `, avec son bon d’achat ${x.voucher.code}` : ''}.` });
  }
  if (what === 'avis-ignorer' && POST) {
    await db(env, 'booking/review-skip', { session, now, undo: !!f.get('annuler') });
    const dest = /^\/atelier(\/(journee|ecran|suivi)([?][\w=&-]*)?)?$/.test(g('retour')) ? g('retour') : href;
    const msg = f.get('annuler') ? `${b.first || 'Ce client'} revient dans le suivi J+7.` : `${b.first || 'Ce client'} est écarté du suivi J+7.`;
    return redirect(`${dest}${dest.includes('?') ? '&' : '?'}${new URLSearchParams({ ok: msg })}${dest === '/atelier' ? '#avis' : ''}`);
  }
  if (what === 'avis' && POST) {
    const r = await atelierReview(env, session, now);
    const dest = /^\/atelier(\/(journee|ecran)([?][\w=&-]*)?)?$/.test(g('retour')) ? g('retour') : href;
    return redirect(`${dest}${dest.includes('?') ? '&' : '?'}${new URLSearchParams(r.ok ? { ok: `Demande d’avis Google envoyée à ${b.first || 'votre client'}.` } : { err: r.error })}`);
  }
  if (what === 'photos' && POST) {
    const form = await req.formData();
    const kind = form.get('moment') === 'apres' ? 'apres' : 'avant';
    let n = 0;
    let err = '';
    for (const file of form.getAll('photos')) {
      if (!file || typeof file !== 'object' || !file.size) continue;
      const r = await db(env, 'rdv/file/add', { session, kind, name: file.name, type: file.type, data: b64(new Uint8Array(await file.arrayBuffer())), now });
      if (r.ok) n++;
      else err = r.error;
    }
    return back(`${href}`, n ? { ok: `${n} photo${n > 1 ? 's' : ''} « ${kind === 'apres' ? 'après' : 'avant'} » ajoutée${n > 1 ? 's' : ''}.${err ? ` ${err}` : ''}` } : { err: err || 'Choisissez au moins une photo.' });
  }
  if (what === 'etat' && !POST) return checkinPage(env, url, b, now);
  if (what === 'etat' && POST) {
    const form = await req.formData();
    const k = (x) => String(form.get(x) ?? '').trim();
    const data = { at: now, km: k('km').replace(/\D/g, '').slice(0, 7), plate: k('plaque').toUpperCase().slice(0, 15), checks: form.getAll('points').map(String).filter((x) => CHECKS.some(([c]) => c === x)), notes: k('notes').slice(0, 1500), sign: /^data:image\/png;base64,/.test(k('image')) ? k('image').slice(0, 250000) : '', signName: k('signataire').slice(0, 80) };
    if (!data.sign) return back(`${href}/etat`, { err: 'Le client signe dans le cadre avant d’enregistrer.' });
    let n = 0;
    for (const file of form.getAll('photos')) {
      if (!file || typeof file !== 'object' || !file.size) continue;
      if ((await db(env, 'rdv/file/add', { session, kind: 'avant', name: file.name, type: file.type, data: b64(new Uint8Array(await file.arrayBuffer())), now })).ok) n++;
    }
    await db(env, 'booking/checkin', { session, data });
    if (!b.stage) await db(env, 'booking/stage', { session, stage: 'arrive', now });
    return back(href, { ok: `État des lieux enregistré${n ? ` avec ${n} photo${n > 1 ? 's' : ''}` : ''} : le bon de dépôt est prêt (PDF).` });
  }
  if (CERT_COL[what] && !POST) return what === 'feux' ? lightsPage(env, url, b, now) : what === 'phares' ? pharesPage(env, url, b, now) : certPage(env, url, b, now);
  if (CERT_COL[what] && POST) {
    const feux = what === 'feux';
    const phares = what === 'phares';
    const old = jsonOf(b[CERT_COL[what]], {}) || {};
    // the client and the car, as checked on the form (filled from the appointment)
    const mail = g('c_email');
    // (with the card as it was: what was only copied from it follows the card later, see certClient)
    const client = { name: g('c_nom').slice(0, 80), phone: g('c_tel').slice(0, 30), email: /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(mail) ? mail.slice(0, 120) : '', card: cardOf(b) };
    // « Date de pose »: the day printed on the certificate (empty: the appointment's day, else today)
    const day = g('pose_le');
    if (day && !poseOk(day, now)) return back(`${href}/${what}`, { err: 'La date de pose n’est pas valide : choisissez un jour (au plus tard dans un an).' });
    const posedOn = day || poseDefault(b, old, now);
    const vehicle = [g('marque'), g('modele')].filter(Boolean).join(' ').slice(0, 80);
    const base = { at: old.at || now, ...(conformity(old).open && !old.v ? {} : { v: 2 }), plate: g('plaque').toUpperCase().slice(0, 15), year: g('annee').replace(/\D/g, '').slice(0, 4), ...(f.has('c_nom') ? { client } : {}), ...(vehicle ? { vehicle } : {}), ...(f.has('pose_le') ? { posedOn } : old.posedOn ? { posedOn: old.posedOn } : {}), notes: g('notes').slice(0, 1000) };
    const clientSign = /^data:image\/png;base64,/.test(g('client_image')) ? g('client_image').slice(0, 200000) : old.clientSign || '';
    const ackAt = f.get('ack') ? old.ackAt || now : 0;
    let cert;
    let waiver;
    if (feux) {
      const places = Object.fromEntries(LIGHT_PLACES.map(([k]) => [k, Object.hasOwn(LIGHT_SHADES, g(`l_${k}`)) ? g(`l_${k}`) : '']));
      if (!Object.values(places).some(Boolean)) return back(`${href}/feux`, { err: 'Indiquez au moins une paire de feux teintés.' });
      cert = { ...base, places, film: Object.hasOwn(LIGHT_FILMS, g('film')) ? g('film') : 'covering', ackAt, clientSign };
      waiver = true;
    } else if (phares) {
      // the headlights under a clear PPF: which optics, renovated first or not, the film (kept for the next)
      const places = Object.fromEntries(HEADLIGHT_PLACES.map(([k]) => [k, !!f.get(`p_${k}`)]));
      if (!Object.values(places).some(Boolean)) return back(`${href}/phares`, { err: 'Cochez au moins un phare.' });
      const ref = g('ref').slice(0, 120);
      if (ref) await db(env, 'setting/set', { key: 'ppfRef', value: ref });
      cert = { ...base, places, renov: !!f.get('renov'), ref };
      waiver = false;
    } else {
      // a group (« Vitres avant ») gives both sides; a window alone (v_…) as before
      const shades = {};
      for (const [grp, , keys] of GROUPS)
        for (const key of keys) {
          const v = f.has(`g_${grp}`) ? g(`g_${grp}`) : g(`v_${key}`);
          shades[key] = key === 'pare_brise' ? (Object.hasOwn(WINDSHIELD, v) ? v : '') : SHADES.includes(v) ? v : '';
        }
      if (!Object.values(shades).some(Boolean)) return back(`${href}/certificat`, { err: 'Indiquez la teinte d’au moins une vitre.' });
      cert = { ...base, shades, iris: shades.pare_brise === 'irise' && Object.hasOwn(IRIS, g('iris')) ? g('iris') : '', measure: measureOf(g('mesure')), ackAt, clientSign };
      waiver = !conformity(cert).ok;
    }
    if (/^data:image\/png;base64,/.test(g('image'))) await db(env, 'setting/set', { key: 'signature', value: g('image').slice(0, 250000) });
    await db(env, 'booking/cert', { session, kind: feux ? 'feux' : phares ? 'phares' : '', cert });
    const page = `${href}/${what}`;
    if (waiver && !ackAt) return back(page, { err: `Enregistré, mais ${feux ? 'les feux teintés ne sont pas conformes' : 'l’avant n’est pas conforme'} : faites lire la décharge au client et cochez « Le client a lu et accepte la décharge ».` });
    if (f.get('envoyer')) return sendDoc(env, href, session, what, now);
    if (g('suite') === 'voir') return redirect(`${page}/apercu`);
    return back(href, { ok: `${phares ? 'Certificat de garantie des phares' : `Certificat de pose${feux ? ' des feux teintés' : ''}`} enregistré : aperçu et envoi depuis ${b.paper ? '« Papiers », ci-dessous' : '« Papiers et photos »'}.` });
  }
  if (/^(certificat|feux|phares)\/apercu$/.test(what) && !POST) return docPreview(env, url, b, what.split('/')[0], now);
  if (/^(certificat|feux|phares)\/email$/.test(what) && !POST) return docMailPreview(env, b, what.split('/')[0]);
  if (what === 'envoyer' && POST) return sendDoc(env, href, session, ['etat', 'feux', 'phares'].includes(g('doc')) ? g('doc') : 'certificat', now);
  if (/^(etat|certificat|feux|phares)\.pdf$/.test(what)) {
    const doc = what.replace('.pdf', '');
    const bytes = await rdvPdf(env, session, doc);
    if (!bytes) return back(href, { err: doc === 'etat' ? 'Faites d’abord l’état des lieux.' : 'Remplissez d’abord le certificat.' });
    return new Response(bytes, { headers: { 'content-type': 'application/pdf', 'content-disposition': `inline; filename*=UTF-8''${encodeURIComponent(`${DOC_NAMES[doc]} ${name(b)}.pdf`)}`, 'cache-control': 'no-store' } });
  }
  return back(href);
}

/** the names of the papers of an appointment (their files) */
const DOC_NAMES = { etat: 'Bon de dépôt', certificat: 'Certificat de pose', feux: 'Certificat de pose feux teintés', phares: 'Certificat de garantie phares', facture: 'Facture' };

/** the PDF of an appointment's check-in or certificate (null when not filled in yet) */
export async function rdvPdf(env, session, doc) {
  const { booking: b } = await db(env, 'booking/get', { session });
  const assets = await import('./brand.js').then((m) => m.PDF_ASSETS).catch(() => ({ logo: null }));
  const logo = assets.logo ? new Uint8Array(assets.logo) : null;
  if (doc === 'etat') {
    const ci = jsonOf(b?.checkin, null);
    if (!ci) return null;
    const photos = [];
    for (const f of (await db(env, 'rdv/files', { session })).files.filter((x) => x.kind === 'avant').slice(0, 18)) {
      const res = await atelierFetch(env, `rdv/file?id=${f.id}`, { method: 'GET' });
      if (res.ok) photos.push({ bytes: new Uint8Array(await res.arrayBuffer()), type: f.type });
    }
    return depositPdf({ ...b, plate: ci.plate || b.plate }, ci, photos, { logo });
  }
  const cert = jsonOf(b?.[CERT_COL[doc]], null);
  if (!cert) return null;
  const sign = (await db(env, 'setting/get', { key: 'signature' })).value || '';
  return ({ feux: lightsCertificatePdf, phares: headlightsCertificatePdf }[doc] || certificatePdf)(b, cert, { logo, sign });
}

/** the e-mail of a paper (its words, its file): the same for the preview and the sending */
function docMail(b, doc, bytes) {
  // the invoice made in Abby: its number in the subject and the file's name
  if (doc === 'facture') {
    const inv = jsonOf(b.invoice, null) || {};
    return {
      to: b.email,
      mail: {
        c: { firstName: b.first, email: b.email },
        vehicle: b.vehicle,
        title: `Votre facture${inv.number ? ` n° ${inv.number}` : ''}`,
        text: `voici votre facture${inv.number ? ` n° ${inv.number}` : ''}${inv.paid ? ', acquittée' : ''}. Merci pour votre confiance, et au plaisir de vous revoir à l’atelier !`,
        files: [{ filename: `Facture ${inv.number || ''} - ${B.name}.pdf`.replace('  ', ' '), content: bytes ? b64(bytes) : '' }],
      },
    };
  }
  const cert = doc === 'etat' ? null : jsonOf(b[CERT_COL[doc]], null);
  const v = cert ? withCert(b, cert) : b;
  const first = v.first !== b.first ? String(v.first || '').split(/\s+/)[0] : b.first;
  const waiver = doc === 'certificat' && cert && !conformity(cert).ok;
  const text = {
    etat: 'voici le bon de dépôt de votre véhicule, avec l’état constaté à son arrivée à l’atelier.',
    certificat: `voici le certificat de pose de vos vitres teintées : la teinte de chaque vitre, la fiche technique du film posé (${tintFilm.brand} ${tintFilm.product})${waiver ? ', la décharge de responsabilité pour l’avant' : ''} et vos garanties à vie. Gardez-le avec les papiers du véhicule.`,
    feux: 'voici le certificat de pose de vos feux teintés, avec le rappel de la réglementation et la décharge de responsabilité. Gardez-le avec les papiers du véhicule.',
    phares: `voici le certificat de garantie de vos phares : ${cert?.renov === false ? 'le film de protection posé' : 'leur rénovation et le film de protection posé'}, garanti ${HEADLIGHT_YEARS} ans (jusqu’au ${dayLabel(warrantyEnd(cert), { day: 'numeric', month: 'long', year: 'numeric' })}), avec les conseils d’entretien. Gardez-le avec les papiers du véhicule.`,
  }[doc];
  return {
    to: v.email || b.email,
    mail: {
      c: { firstName: first, email: v.email || b.email },
      vehicle: v.vehicle,
      title: { etat: 'Votre bon de dépôt', certificat: 'Votre certificat de pose', feux: 'Votre certificat de pose — feux teintés', phares: 'Votre certificat de garantie — phares' }[doc],
      text,
      files: [{ filename: `${DOC_NAMES[doc]} ${B.name}.pdf`, content: bytes ? b64(bytes) : '' }],
    },
  };
}

async function sendDoc(env, href, session, doc, now) {
  const { booking: b } = await db(env, 'booking/get', { session });
  const bytes = await rdvPdf(env, session, doc);
  if (!bytes) return back(href, { err: 'Le document n’est pas encore rempli.' });
  const { to, mail } = docMail(b, doc, bytes);
  if (!to) return back(href, { err: 'Ce client n’a pas d’adresse e-mail.' });
  const ok = await sendRdvDocuments(env, mail)
    .then(() => true)
    .catch((err) => (console.error('[mail] documents', err.message), false));
  return back(href, ok ? { ok: `${doc === 'etat' ? 'Bon de dépôt' : 'Certificat'} envoyé à ${to}.` } : { err: 'L’e-mail n’est pas parti : réessayez.' });
}

/** before it leaves: the certificate as the client gets it (the PDF, the e-mail), then « Envoyer » */
async function docPreview(env, url, b, doc, now) {
  const href = bookingHref(b.session);
  const cert = jsonOf(b[CERT_COL[doc]], null);
  if (!cert) return back(`${href}/${doc}`, { err: 'Remplissez d’abord le certificat.' });
  const { to, mail } = docMail(b, doc, null);
  const conf = doc === 'feux' ? { ok: false } : doc === 'phares' ? { ok: true } : conformity(cert);
  const long = (d) => dayLabel(d, { day: 'numeric', month: 'long', year: 'numeric' });
  const pdf = `${href}/${doc}.pdf`;
  const body = `<a class="crumb" href="${href}">${ico('back')} ${esc(name(b))}</a>
<h1>Aperçu du <em>certificat</em></h1><p class="lead">${
    doc === 'phares'
      ? `Phares + film PPF · posé le ${esc(long(poseDay(cert)))} · <b class="okc">film garanti ${HEADLIGHT_YEARS} ans</b>, jusqu’au ${esc(long(warrantyEnd(cert)))}`
      : `${doc === 'feux' ? 'Feux teintés · posés' : 'Vitres teintées · posées'} le ${esc(long(poseDay(cert)))} · ${conf.open ? '<b>avant non mesuré</b>' : conf.ok ? '<b class="okc">conforme</b>' : '<b class="badc">non conforme</b>, décharge incluse'}${cert.ackAt ? ' (acceptée par le client)' : ''}`
  }. Vérifiez le PDF : c’est exactement ce que recevra le client. Il le retrouve aussi dans l’onglet Documents de son appli SOLAR CAR, s’il l’a installée.</p>
<a class="btn pdfopen" href="${pdf}" target="_blank" rel="noopener">${ico('doc')} Voir le certificat (PDF)</a><p class="hint pdfopen__h">Il s’ouvre dans un nouvel onglet : revenez ici pour l’envoyer.</p>
<div class="pdfview"><iframe src="${pdf}#view=FitH" title="Certificat de pose (PDF)" loading="lazy"></iframe></div>
<div class="btns"><a class="btn ghost" href="${pdf}" target="_blank" rel="noopener">${ico('doc')} Ouvrir le PDF</a><a class="btn ghost" href="${href}/${doc}">Modifier</a></div>
<section class="card mailprev"><h2>${ico('send')} L’e-mail au client</h2>
<p class="mailprev__row"><span>À</span><b>${esc(to || 'pas d’adresse e-mail')}</b></p><p class="mailprev__row"><span>Objet</span><b>${esc(mail.title)}</b></p>
<p class="mailprev__txt">Bonjour ${esc(mail.c.firstName || '')},<br>${esc(mail.text)}</p><p class="dim" style="margin:6px 0 12px">Pièce jointe : ${esc(mail.files[0].filename)} · <a href="${href}/${doc}/email" target="_blank" rel="noopener">voir l’e-mail tel quel</a></p>
${to ? `<form method="post" action="${href}/envoyer"><input type="hidden" name="doc" value="${doc}"><button data-confirm="Envoyer le certificat à ${esc(to)} ?">${ico('send')} Envoyer au client</button></form>` : '<p class="msg msg--err">Ajoutez l’adresse e-mail du client (dans le certificat) pour l’envoyer.</p>'}</section>`;
  return page('Aperçu du certificat', '/atelier/rdv', body, url, { now });
}

/** the certificate's e-mail exactly as it leaves (nothing sent), in its own tab */
async function docMailPreview(env, b, doc) {
  const { to, mail } = docMail(b, doc, null);
  const box = { ...env, CAPTURE: [], RESEND_API_KEY: env.RESEND_API_KEY || 're_apercu' };
  await sendRdvDocuments(box, { ...mail, c: { ...mail.c, email: to || 'client@exemple.fr' } });
  const m = box.CAPTURE[0];
  return new Response(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Aperçu de l’e-mail</title></head><body style="margin:0;background:#ece8e1;font-family:Arial,Helvetica,sans-serif"><div style="position:sticky;top:0;z-index:2;padding:12px 16px;background:#fff4d6;border-bottom:1px solid #e9cd82;font:14px/1.45 Arial,sans-serif;color:#3b3833"><b>Aperçu</b> — rien n’a été envoyé. Le certificat PDF est joint à l’e-mail. Touchez « Fermer » (ou fermez cet onglet) pour revenir.</div><div style="max-width:640px;margin:16px auto;padding:0 8px"><p style="font:13px Arial,sans-serif;color:#6b675f;margin:0 0 8px">À : <b style="color:#111">${esc(to || '—')}</b> · Objet : <b style="color:#111">${esc(m.subject)}</b></p></div>${String(m.html).replace(/^[^]*?<body[^>]*>/i, '').replace(/<\/body>[^]*$/i, '')}</body></html>`, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'content-security-policy': "default-src 'none'; img-src https: data:; style-src 'unsafe-inline'", 'x-frame-options': 'DENY' } });
}

/** the check-in, on the phone at the car: the points, the photos, the client signs */
async function checkinPage(env, url, b, now) {
  const ci = jsonOf(b.checkin, {}) || {};
  const href = bookingHref(b.session);
  const body = `<a class="crumb" href="${href}">${ico('back')} ${esc(name(b))}</a>
<h1>État des <em>lieux</em></h1><p class="lead">${esc([b.vehicle, dayLabel(b.date, { weekday: 'long', day: 'numeric', month: 'long' })].filter(Boolean).join(' · '))}. Faites le tour du véhicule avec le client, prenez les photos, il signe : le bon de dépôt est prêt en PDF.</p>
<form method="post" action="${href}/etat" enctype="multipart/form-data" class="checkin">
<section class="card"><h2>${ico('car')} Le véhicule</h2><div class="row"><div><label for="c-plaque">Immatriculation</label><input id="c-plaque" name="plaque" value="${esc(ci.plate || b.plate || '')}" style="text-transform:uppercase" autocomplete="off"></div><div><label for="c-km">Kilométrage</label><input id="c-km" name="km" inputmode="numeric" value="${esc(ci.km || '')}" placeholder="facultatif"></div></div></section>
<section class="card"><h2>${ico('search')} Ce qu’on constate</h2><p class="dim" style="margin:-6px 0 12px">Cochez ce qui est déjà abîmé à l’arrivée. Rien de coché : « rien à signaler ».</p><div class="checks checks--grid">${CHECKS.map(([k, l]) => `<label><input type="checkbox" name="points" value="${k}"${(ci.checks || []).includes(k) ? ' checked' : ''}> ${esc(l)}</label>`).join('')}</div>
<label for="c-notes">Remarques</label><textarea id="c-notes" name="notes" data-noemoji style="min-height:80px" placeholder="ex. rayure sur la vitre arrière gauche, côté bas">${esc(ci.notes || '')}</textarea></section>
<section class="card"><h2>${ico('camera')} Photos à l’arrivée</h2><input type="file" name="photos" accept="image/*" multiple data-compress aria-label="Photos à l’arrivée"><p class="hint">Les quatre côtés, les vitres, les optiques, et chaque défaut de près. Elles sont rangées sur le rendez-vous (« Avant ») et dans le bon de dépôt.</p></section>
<section class="card"><h2>${ico('check')} Signature du client</h2><label for="c-sign">Nom du client</label><input id="c-sign" name="signataire" value="${esc(ci.signName || name(b))}"><label>Le client signe dans le cadre</label><canvas class="pad" aria-label="Cadre de signature"></canvas><input type="hidden" name="image"><div class="btns"><button>${ico('check')} Enregistrer l’état des lieux</button><button type="button" class="ghost" data-clear>Effacer la signature</button></div><p class="hint">« Le client reconnaît l’état du véhicule décrit ci-dessus au moment du dépôt. »</p></section>
</form>`;
  return page('État des lieux', '/atelier/rdv', body, url, { now });
}

/** what an appointment planned for the windows: the groups booked (« prévu »), the windscreen film */
function plannedTint(b) {
  const t = itemsOf(b)
    .map((i) => `${i.label} ${i.detail || ''}`)
    .join(' ')
    .toLowerCase();
  const groups = new Set();
  if (/complet|3\/4 arri|vitres? arri|custode|lunette/.test(t)) ['arriere', 'custodes', 'lunette'].forEach((g) => groups.add(g));
  if (/complet|vitres? avant|deux vitres avant/.test(t)) groups.add('avant');
  const shades = {};
  let iris = '';
  if (/pare-brise/.test(t)) {
    groups.add('pare_brise');
    shades.pare_brise = /iris/.test(t) ? 'irise' : /athermique/.test(t) ? 'athermique' : /teint[ée]* 50/.test(t) ? '50' : '';
    iris = Object.entries(IRIS).find(([, l]) => t.includes(l.toLowerCase()))?.[0] || '';
  }
  return { groups, shades, iris };
}

/** the client and the car of a certificate, filled from the appointment (and the check-in) */
function whoCard(b, cert, now) {
  const car = splitCar(cert.vehicle || b.vehicle);
  const c = certClient(b, cert);
  return `<section class="card"><h2>${ico('user')} Le client</h2><div class="row"><div><label for="t-nom">Nom</label><input id="t-nom" name="c_nom" value="${esc(c.name || name(b))}" autocomplete="off"></div><div><label for="t-tel">Téléphone</label><input id="t-tel" name="c_tel" type="tel" value="${esc(c.phone)}" autocomplete="off"></div></div><label for="t-mail">E-mail (le certificat lui est envoyé)</label><input id="t-mail" name="c_email" type="email" value="${esc(c.email)}" autocomplete="off"><p class="hint" style="margin:6px 0 0">Repris de la fiche du client : changé sur sa fiche, il suit. Une adresse tapée ici, différente de la fiche, reste celle du certificat.</p></section>
<section class="card"><h2>${ico('car')} Le véhicule</h2><div class="row"><div><label for="t-marque">Marque</label><input id="t-marque" name="marque" value="${esc(car.make)}" autocomplete="off"></div><div><label for="t-modele">Modèle</label><input id="t-modele" name="modele" value="${esc(car.model)}" autocomplete="off"></div></div><div class="row"><div><label for="t-annee">Année</label><input id="t-annee" name="annee" inputmode="numeric" maxlength="4" value="${esc(cert.year || car.year || splitCar(b.vehicle).year)}" placeholder="facultatif"></div><div><label for="t-plaque">Immatriculation</label><input id="t-plaque" name="plaque" value="${esc(cert.plate || jsonOf(b.checkin, {})?.plate || b.plate || '')}" style="text-transform:uppercase" autocomplete="off" placeholder="facultatif"></div></div><label for="t-pose">Date de pose</label><input id="t-pose" name="pose_le" type="date" value="${esc(cert.posedOn || poseDefault(b, cert, now))}" max="${esc(addDays(paris(now).date, 365))}" style="max-width:220px"><p class="hint" style="margin:6px 0 0">Imprimée sur le certificat (« posées le … », signatures, référence).${b.date && !b.paper ? ' D’office, le jour du rendez-vous.' : ''}</p></section>`;
}
/** the day of fitting proposed: the one already printed (a certificate saved before the field), else the
 *  appointment's day, else today */
function poseDefault(b, cert, now) {
  if (cert?.posedOn || cert?.at) return poseDay(cert);
  return ymd(b.date) && !b.paper ? b.date : paris(now).date;
}
/** a day of fitting typed: a real day, not before 2000, a year ahead at most */
function poseOk(d, now) {
  if (!ymd(d)) return false;
  const t = Date.parse(`${d}T12:00:00Z`);
  return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === d && d >= '2000-01-01' && d <= addDays(paris(now).date, 365);
}

/** the waiver read to the client (front below the law, tinted lights): ticked, signed */
const waiverCard = (w, cert, hidden, intro) => `<section class="card waiver" data-waiver${hidden ? ' hidden' : ''}><h2>${ico('bolt')} Non conforme : décharge de responsabilité</h2><p class="dim" style="margin:-4px 0 10px">${esc(intro)}</p>
<h3>Ce que dit la loi, ce que le client risque</h3><ul class="waiver__l waiver__l--risk">${w.risks.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
<h3>Le client déclare</h3><ul class="waiver__l">${w.pledge.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
<label class="waiver__ok"><input type="checkbox" name="ack" value="1"${cert.ackAt ? ' checked' : ''}${hidden ? '' : ' required'} data-ack><span><b>Le client a lu et accepte la décharge</b> (avant la pose)</span></label>
<label>Signature du client, « lu et approuvé »${cert.clientSign ? ' <small class="ok">déjà signée : signez à nouveau pour la remplacer</small>' : ''}</label><canvas class="pad pad--opt" data-out="client_image" aria-label="Signature du client"></canvas><input type="hidden" name="client_image"><button type="button" class="ghost small" data-clear>Effacer</button></section>`;

/** the workshop's signature: once, then on every certificate */
const signCard = (sign) => `<section class="card"><h2>${ico('check')} Votre signature</h2>${sign ? `<p class="ok" style="margin:0 0 8px">Signature enregistrée : elle figure sur chaque certificat.</p><details><summary>Refaire ma signature</summary><canvas class="pad pad--opt" aria-label="Cadre de signature"></canvas><input type="hidden" name="image"><button type="button" class="ghost small" data-clear>Effacer</button></details>` : `<p class="dim" style="margin:-6px 0 8px">Signez une fois : elle sera reprise sur tous les certificats.</p><canvas class="pad pad--opt" aria-label="Cadre de signature"></canvas><input type="hidden" name="image"><button type="button" class="ghost small" data-clear>Effacer</button>`}</section>`;
const certButtons = `<div class="btns"><button name="suite" value="voir">${ico('eye')} Enregistrer et voir le certificat</button><button class="ghost">${ico('check')} Enregistrer</button></div><p class="hint">Rien ne part au client avant l’aperçu : vous l’envoyez de là, d’un geste.</p>`;

/** the tint certificate: the client and the car (filled), the shades by groups (the rear in one go),
 *  the law at the front (conforming, or the waiver signed by the client), the workshop's signature */
async function certPage(env, url, b, now) {
  const cert = jsonOf(b.cert, {}) || {};
  const plan = plannedTint(b);
  const shades = b.cert ? cert.shades || {} : plan.shades;
  const sign = (await db(env, 'setting/get', { key: 'signature' })).value;
  const href = bookingHref(b.session);
  const conf = conformity({ shades, measure: cert.measure });
  const sel = (grp, keys, front) => {
    const cur = shades[keys[0]] || '';
    const mark = (v) => (!front ? '' : vltOf(grp === 'pare_brise' ? 'pare_brise' : 'avant_g', v) >= R_FRONT ? ' · à mesurer' : ' · non conforme');
    const list =
      grp === 'pare_brise'
        ? [['', 'Non teinté'], ...WINDSHIELD_ORDER.map((v) => [v, `${WINDSHIELD[v].replace(/^Film (\S)/, (m, c) => c.toUpperCase())}${mark(v)}`])]
        : [['', grp === 'lunette' ? 'Non teintée' : 'Non teintées'], ...SHADES.map((n) => [n, `${n} %${mark(n)}`])];
    return list.map(([v, l]) => `<option value="${v}"${cur === v ? ' selected' : ''}>${esc(l)}</option>`).join('');
  };
  const groups = GROUPS.map(([g, label, keys, front]) => {
    const split = keys.length > 1 && (shades[keys[0]] || '') !== (shades[keys[1]] || '');
    return `<div class="certg${front ? ' certg--front' : ''}"><label for="g-${g}">${esc(label)}${plan.groups.has(g) ? ' <span class="tag tag--gold">prévu</span>' : ''}${split ? ' <small class="dim">(gauche et droite différentes : la gauche est reprise)</small>' : ''}</label><select id="g-${g}" name="g_${g}"${front ? ' data-front' : ''}${['arriere', 'custodes', 'lunette'].includes(g) ? ' data-rearwin' : ''}${g === 'pare_brise' ? ' data-windshield' : ''}>${sel(g, keys, front)}</select>${
      g === 'pare_brise'
        ? `<div class="certg__iris" data-iris${shades.pare_brise === 'irise' ? '' : ' hidden'}><label for="g-iris">Couleur du film irisé</label><select id="g-iris" name="iris">${Object.entries(IRIS)
            .map(([v, l]) => `<option value="${v}"${(cert.iris || plan.iris) === v ? ' selected' : ''}>${esc(l)}</option>`)
            .join('')}</select></div>`
        : ''
    }</div>`;
  }).join('');
  const openText = `Sans mesure, le certificat dit « conformité non mesurée » : le verre d’origine retient déjà une part de la lumière, et un film à ${R_FRONT} % peut descendre l’ensemble sous ${R_FRONT} %.`;
  const confBox = `<div class="confbox ${conf.open ? 'is-open' : conf.ok ? 'is-ok' : 'is-bad'}" data-conf data-open-s="${esc(openText)}" aria-live="polite"><b data-conf-t>${conf.none ? 'Avant non teinté : conforme' : conf.open ? 'Avant à mesurer' : conf.ok ? 'Mesuré, conforme à l’avant' : 'Non conforme à l’avant'}</b><span data-conf-s>${conf.open ? esc(openText) : conf.ok ? `Pare-brise et vitres avant : ${R_FRONT} % de lumière au minimum, vitre et film ensemble (R316-3). À l’arrière, la teinte est libre.` : `Sous le seuil légal de ${R_FRONT} % : la décharge ci-dessous est à lire et à faire accepter au client avant la pose.`}</span></div>`;
  const body = `<a class="crumb" href="${href}">${ico('back')} ${esc(name(b))}</a>
<h1>Certificat de <em>pose</em></h1><p class="lead">Vitres teintées · ${esc(tintFilm.brand)} ${esc(tintFilm.product)} (${esc(tintFilm.family)}) : la teinte de chaque vitre, la fiche technique du film, la conformité, les garanties à vie. Tout est rempli d’après le rendez-vous : vérifiez, puis voyez le certificat avant de l’envoyer.</p>
<form method="post" action="${href}/certificat" class="cert" data-cert data-min="${R_FRONT}">
${whoCard(b, cert, now)}
<section class="card"><h2>${ico('star')} Les teintes posées</h2>
<label for="t-rear">3/4 arrière d’un coup (vitres arrière, custodes, lunette)</label><select id="t-rear" data-rear><option value="">— choisir —</option>${SHADES.map((n) => `<option value="${n}">${n} %</option>`).join('')}</select>
<div class="certgrid">${groups}</div>
${confBox}
<label for="t-mesure">Mesure à l’avant, vitre et film ensemble, en % (sans elle, le certificat ne dit pas « conforme »)</label><input id="t-mesure" name="mesure" inputmode="decimal" value="${esc(cert.measure ?? '')}" placeholder="ex. 71" data-measure style="max-width:160px">
<p class="hint">Au transmissiomètre, film posé : la mesure figure sur le certificat et fait foi (un film à 70 % sur un verre d’origine déjà teinté peut descendre sous 70 %).</p>
<label for="t-notes">Remarques (facultatif)</label><textarea id="t-notes" name="notes" data-noemoji style="min-height:60px">${esc(cert.notes || '')}</textarea></section>
${waiverCard(GLAZING_WAIVER, cert, conf.ok, 'À lire avec le client avant la pose. Elle figure sur le certificat (page 2), avec sa signature.')}
${signCard(sign)}
${certButtons}
</form>`;
  return page('Certificat de pose', '/atelier/rdv', body, url, { now });
}

/** the certificate of tinted lights: which lights, how dark, the film; never compliant on the road,
 *  the waiver signed by the client */
async function lightsPage(env, url, b, now) {
  const cert = jsonOf(b.cert_feux, {}) || {};
  const sign = (await db(env, 'setting/get', { key: 'signature' })).value;
  const href = bookingHref(b.session);
  const t = itemsOf(b)
    .map((i) => `${i.label} ${i.detail || ''}`)
    .join(' ')
    .toLowerCase();
  const planned = { avant: /feux avant|avant et arri/.test(t), arriere: /feux arri|avant et arri/.test(t) };
  const film = cert.film || (/ppf/.test(t) ? 'ppf' : 'covering');
  const places = cert.places || {};
  const body = `<a class="crumb" href="${href}">${ico('back')} ${esc(name(b))}</a>
<h1>Certificat de pose — <em>feux teintés</em></h1><p class="lead">Les feux teintés ne sont pas conformes pour la voie publique : le certificat le dit, avec la décharge acceptée et signée par le client. Tout est rempli d’après le rendez-vous.</p>
<form method="post" action="${href}/feux" class="cert">
${whoCard(b, cert, now)}
<section class="card"><h2>${ico('star')} Les feux teintés</h2><div class="certgrid">${LIGHT_PLACES.map(([k, label]) => `<div class="certg"><label for="l-${k}">${esc(label)}${planned[k] ? ' <span class="tag tag--gold">prévu</span>' : ''}</label><select id="l-${k}" name="l_${k}"><option value="">Non teintés</option>${Object.entries(LIGHT_SHADES)
    .map(([v, l]) => `<option value="${v}"${places[k] === v ? ' selected' : ''}>${esc(l)}</option>`)
    .join('')}</select></div>`).join('')}<div class="certg"><label for="l-film">Film posé</label><select id="l-film" name="film">${Object.entries(LIGHT_FILMS)
    .map(([v, m]) => `<option value="${v}"${film === v ? ' selected' : ''}>${esc(m.label)}</option>`)
    .join('')}</select></div></div>
<div class="confbox is-bad"><b>Non conforme pour la voie publique</b><span>Les feux sont homologués : un film en change la couleur et l’intensité. La décharge ci-dessous est à faire accepter au client.</span></div>
<label for="t-notes">Remarques (facultatif)</label><textarea id="t-notes" name="notes" data-noemoji style="min-height:60px" placeholder="ex. 3e feu stop teinté aussi">${esc(cert.notes || '')}</textarea></section>
${waiverCard(LIGHTS_WAIVER, cert, false, 'À lire avec le client avant la pose. Elle figure sur le certificat, avec sa signature.')}
${signCard(sign)}
${certButtons}
</form>`;
  return page('Certificat de pose — feux teintés', '/atelier/rdv', body, url, { now });
}

/** the certificate of warranty of headlights renovated under a clear PPF (11 December 2026): which
 *  optics, renovated first or not, the film's make (kept for the next one); the film guaranteed
 *  HEADLIGHT_YEARS years from the day of fitting (content/pricing.js headlightFilm) */
async function pharesPage(env, url, b, now) {
  const cert = jsonOf(b.cert_phares, {}) || {};
  const [sign, ppf] = await Promise.all(['signature', 'ppfRef'].map((key) => db(env, 'setting/get', { key }).then((r) => r.value || '')));
  const href = bookingHref(b.session);
  const places = b.cert_phares ? cert.places || {} : { avant_g: true, avant_d: true };
  const body = `<a class="crumb" href="${href}">${ico('back')} ${esc(name(b))}</a>
<h1>Certificat de garantie — <em>phares + PPF</em></h1><p class="lead">La rénovation des phares protégée par un film PPF transparent : le film est garanti ${HEADLIGHT_YEARS} ans à compter de la date de pose. Tout est rempli d’après ${b.paper ? 'la fiche du client' : 'le rendez-vous'} : vérifiez, puis voyez le certificat avant de l’envoyer.</p>
<form method="post" action="${href}/phares" class="cert">
${whoCard(b, cert, now)}
<section class="card"><h2>${ico('star')} Les phares</h2><div class="checks">${HEADLIGHT_PLACES.map(([k, label]) => `<label><input type="checkbox" name="p_${k}" value="1"${places[k] ? ' checked' : ''}> ${esc(label)}</label>`).join('')}</div>
<div class="checks"><label><input type="checkbox" name="renov" value="1"${cert.renov === false ? '' : ' checked'}> Optiques rénovées avant la pose (ponçage, polissage)</label></div>
<label for="p-ref">Film posé : marque et référence (facultatif)</label><input id="p-ref" name="ref" value="${esc(b.cert_phares ? cert.ref || '' : ppf)}" placeholder="ex. la marque et la gamme du film" autocomplete="off"><p class="hint">Imprimée sur le certificat, et reprise d’office au prochain.</p>
<div class="confbox is-ok"><b>Film garanti ${HEADLIGHT_YEARS} ans</b><span>À compter de la date de pose, contre le jaunissement, les craquelures, les bulles, le décollement et la perte de transparence. Le certificat détaille ce qui est couvert, ce qui ne l’est pas, et l’entretien.</span></div>
<label for="t-notes">Remarques (facultatif)</label><textarea id="t-notes" name="notes" data-noemoji style="min-height:60px">${esc(cert.notes || '')}</textarea></section>
${signCard(sign)}
${certButtons}
</form>`;
  return page('Certificat de garantie — phares', '/atelier/rdv', body, url, { now });
}

// ---------------------------------------------------------------- the search
/** every page of the space, for the search: [address, name, words] */
const PLACES = [
  ...TABS.filter(Boolean).map(([h, l]) => [h, l, '']),
  ...NEW.map(([h, , l, w]) => [h, l, w]),
  ['/atelier/depenses', 'Dépenses', 'achats, charges fixes, tickets, loyer, facture fournisseur'],
  ['/atelier/previsionnel', 'Prévisionnel', 'cotisations, indépendant, SARL, échéancier, trésorerie, revenu estimé'],
  ['/atelier/urssaf', 'URSSAF et seuils', 'cotisations, déclaration, TVA, plafond micro-entreprise'],
  ['/atelier/echeances', 'Échéances', 'CFE, impôts, rappels, assurances'],
  ['/atelier/stock', 'Stock', 'films, produits, commander'],
  ['/atelier/relances', 'Clients à recontacter', 'relancer, relances'],
  ['/atelier/dernier-jour', 'Dernier jour d’une remise', 'relances, promo, NOEL, code, e-mails à valider'],
  ['/atelier/recettes', 'Livre des recettes', 'encaissements, comptabilité, export Excel'],
  ['/atelier/briefing', 'Briefing du jour', 'résumé, écouter'],
  ['/atelier/stripe', 'Paiements Stripe', 'virements, acomptes, banque'],
  ['/atelier/connexions', 'Connexions', 'Abby, RIB, Claude, réglages'],
  ['/atelier/securite', 'Sécurité', 'appareils connectés'],
  ['/atelier/suivi', 'Suivi J+7', 'avis Google, bon d’achat'],
  ['/atelier/plus#notifications', 'Notifications', 'activer sur cet appareil'],
  ['/atelier/clients.csv', 'Exporter les clients', 'Excel'],
];
async function searchPage(env, url, now) {
  const q = String(url.searchParams.get('q') || '').trim().slice(0, 60);
  const [r, soc] = q.length >= 2 ? await Promise.all([db(env, 'search', { q }), db(env, 'gestion/find', { q })]) : [{ clients: [], bookings: [], quotes: [], pros: [] }, { expenses: [], stock: [] }];
  // the pages of the space, by their name (« urssaf », « stock », « nouveau devis »)
  const plain = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const places = q.length >= 2 ? PLACES.filter(([, l, h]) => plain(q).split(/\s+/).every((w) => plain(`${l} ${h}`).includes(w))).slice(0, 5) : [];
  const groups = [
    ['Aller à', places],
    ['Clients', r.clients.map((c) => [`/atelier/clients/${c.id}`, `${c.first} ${c.last}`.trim() || c.email, [c.phone, c.email, [c.vehicles, c.plate].filter(Boolean).join(' · ')].filter(Boolean).join(' · ')])],
    ['Rendez-vous', r.bookings.map((b) => [bookingHref(b.session), `${[b.first, b.last].filter(Boolean).join(' ')} — ${dayLabel(b.date, { day: 'numeric', month: 'short', year: 'numeric' })} à ${hour(b.time)}`, [b.vehicle, eur(b.total), b.cancelled ? 'annulé' : ''].filter(Boolean).join(' · ')])],
    ['Devis', r.quotes.map((x) => [`/atelier/devis/${x.id}`, `${[x.first, x.last].filter(Boolean).join(' ')} — devis n°${x.id}`, [x.vehicle, x.services, QUOTE_STATUS[x.status] || x.status].filter(Boolean).join(' · ')])],
    ['Pros', r.pros.map((p) => [`/atelier/pros/${p.id}`, p.name, [p.contact, p.code, p.siret].filter(Boolean).join(' · ')])],
    ['Dépenses', soc.expenses.map((x) => [`/atelier/depenses/${x.id}`, x.label, [dayLabel(x.date, { day: 'numeric', month: 'short', year: 'numeric' }), x.supplier, eur(x.amount)].filter(Boolean).join(' · ')])],
    ['Stock', soc.stock.map((x) => [`/atelier/stock#s${x.id}`, x.name, [`${String(x.qty).replace('.', ',')} ${x.unit}`, x.supplier].filter(Boolean).join(' · ')])],
  ].filter(([, l]) => l.length);
  if (url.searchParams.get('json')) return new Response(JSON.stringify({ q, groups }), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  const results = groups.map(([t, l]) => `<h3>${esc(t)}</h3><div class="hits">${l.map(([href, title, sub]) => `<a class="hit" href="${esc(href)}"><b>${esc(title)}</b><small>${esc(sub)}</small></a>`).join('')}</div>`).join('');
  const body = `<h1>Rechercher</h1><form method="get" action="/atelier/recherche" class="searchbox" role="search"><input name="q" value="${esc(q)}" placeholder="Un client, une plaque, une dépense, une page…" aria-label="Rechercher" autocomplete="off" autofocus data-search>${ico('search')}</form>
<div data-search-out aria-live="polite">${q.length >= 2 ? results || `<p class="empty">Rien trouvé pour « ${esc(q)} ».</p>` : '<p class="dim">Tapez au moins deux lettres : un nom, une immatriculation (avec ou sans tirets), un numéro de téléphone, un e-mail, un code pro, une dépense, ou le nom d’une page (« urssaf », « stock »).</p>'}</div>`;
  return page('Rechercher', '/atelier/recherche', body, url, { now });
}


// ---------------------------------------------------------------- an appointment with no service (25 November 2026)
// A client comes to talk about a project (« Yann, vendredi 16 h 30, son projet covering »): written
// in the calendar as « RDV Discussion projet covering — Yann », busy (it blocks the slot online), coloured by what it is about;
// no price, no payment, nothing sent to the client.
const MEET_LENGTHS = [[30, '30 min'], [45, '45 min'], [60, '1 h'], [90, '1 h 30'], [120, '2 h']];
async function meetPage(req, env, url, now) {
  const today = paris(now).date;
  if (req.method === 'POST') {
    const f = await req.formData();
    const g = (k) => String(f.get(k) ?? '').trim();
    const date = ymd(g('date')) ? g('date') : today;
    const time = /^\d{2}:\d{2}$/.test(g('heure')) ? g('heure') : '';
    const minutes = MEET_LENGTHS.some(([m]) => String(m) === g('duree')) ? Number(g('duree')) : 30;
    const who = g('client').slice(0, 80);
    const what = g('objet').slice(0, 120);
    const car = [g('vehicule'), g('plaque').toUpperCase()].filter(Boolean).join(' · ').slice(0, 100);
    const email = g('email').slice(0, 120).toLowerCase();
    const quoteId = Number(g('devis')) || 0;
    // (from a quote: back to it, the form kept)
    const again = (err) => back(`/atelier/rencontre?${new URLSearchParams({ ...(quoteId ? { devis: String(quoteId) } : {}), date, heure: time })}`, { err });
    if (!time) return again('Indiquez l’heure du rendez-vous.');
    if (!who) return again('Indiquez le client.');
    if (!what) return again('Indiquez l’objet du rendez-vous (ex. discussion projet covering).');
    const start = zonedToUtcAt(date, time);
    const end = start + minutes * 60000;
    // the confirmation to the client (4 December 2026): asked, and an address to send it to
    const confirm = !!f.get('confirmer') && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
    const mailOf = (dry) => sendMeetingConfirmation(env, { c: { firstName: who.split(' ')[0], email, vehicle: g('vehicule'), plate: g('plaque').toUpperCase() }, date, time, start, end, what, minutes, extra: g('mot').slice(0, 1500), dry });
    if (url.pathname === '/atelier/rencontre/apercu') {
      if (!email) return again('Indiquez l’e-mail du client pour voir la confirmation.');
      return mailPreview(await mailOf(true), email);
    }
    await insertEvent(env, env.CALENDAR_WRITE, {
      summary: `RDV ${what.charAt(0).toUpperCase()}${what.slice(1)} — ${who}`,
      description: [`Client : ${who}`, g('tel') && `Téléphone : ${g('tel')}`, email && `E-mail : ${email}`, car && `Véhicule : ${car}`, `Objet : ${what}`, quoteId && `Devis n°${quoteId}`, g('note') && `\n${g('note').slice(0, 800)}`, '\nRendez-vous sans prestation, noté depuis l’espace atelier (créneau bloqué).'].filter(Boolean).join('\n'),
      colorId: '7',
      start: { dateTime: new Date(start).toISOString(), timeZone: R.timeZone },
      end: { dateTime: new Date(end).toISOString(), timeZone: R.timeZone },
      extendedProperties: { private: { atelierMeet: '1', ...(quoteId ? { request: String(quoteId) } : {}) } },
    });
    const mailed = confirm
      ? await mailOf(false)
          .then(() => true)
          .catch((err) => (console.error('[mail] meeting', err.message), false))
      : false;
    const len = MEET_LENGTHS.find(([m]) => m === minutes)[1];
    const on = `${dayLabel(date, { weekday: 'long', day: 'numeric', month: 'long' })} à ${hour(time)}`;
    const said = `RDV noté le ${on} (${len}) avec ${who} : le créneau est bloqué${mailed ? `, confirmation envoyée à ${email}` : confirm ? ', mais la confirmation n’est pas partie (réessayez depuis le devis, ou prévenez-le par SMS)' : ', rien n’a été envoyé au client'}.`;
    if (quoteId) {
      await db(env, 'quote/note', { id: quoteId, text: `Rendez-vous sans prestation noté le ${on} (${len}) : ${what}.${mailed ? ` Confirmation envoyée à ${email}.` : ''}`, now }).catch(() => {});
      return back(`/atelier/devis/${quoteId}`, { ok: said });
    }
    return redirect(`/atelier/ecran?${new URLSearchParams({ date, ok: said })}`);
  }
  // from a quote (« Il passe voir ? »): the client, the car and a reason written already
  const quoteId = Number(url.searchParams.get('devis')) || 0;
  const q = quoteId ? (await db(env, 'quote/get', { id: quoteId }).catch(() => ({}))).quote : null;
  const pre = q ? { client: name(q), tel: q.phone || '', email: q.email || '', vehicule: q.vehicle || '', plaque: q.plate || '', objet: `Renseignements face au véhicule${q.services ? ` (${String(q.services).slice(0, 60)})` : ''}` } : {};
  const v = (k) => esc(pre[k] || '');
  const date = ymd(url.searchParams.get('date')) ? url.searchParams.get('date') : today;
  const at = /^\d{2}:\d{2}$/.test(url.searchParams.get('heure') || '') ? url.searchParams.get('heure') : '';
  const body = `<a class="crumb" href="${q ? `/atelier/devis/${q.id}` : `/atelier/ecran?date=${date}`}">${ico('back')} ${q ? `Devis n°${q.id}` : 'Tableau de bord'}</a>
<h1>RDV <em>sans prestation</em></h1><p class="lead">Un client vient discuter d’un projet, voir un échantillon, vous montrer sa voiture : le rendez-vous est dans l’agenda et le créneau bloqué, sans prix ni acompte. Il reçoit la confirmation par e-mail si vous le cochez.</p>
<form class="card" method="post" action="/atelier/rencontre" style="max-width:640px">${q ? `<input type="hidden" name="devis" value="${q.id}">` : ''}
<div class="row"><div><label for="p-date">Date</label><input id="p-date" name="date" type="date" value="${date}" required></div><div><label for="p-heure">Heure</label><input id="p-heure" name="heure" type="time" step="900" value="${at}" required></div></div>
<label for="p-duree">Durée</label><select id="p-duree" name="duree">${MEET_LENGTHS.map(([m, l]) => `<option value="${m}"${m === 30 ? ' selected' : ''}>${l}</option>`).join('')}</select>
<label for="p-objet">Objet (le motif, écrit dans l’e-mail)</label><input id="p-objet" name="objet" data-emoji required maxlength="120" placeholder="ex. Discussion projet covering" autocomplete="off" value="${v('objet')}">
${q ? '' : `<div class="clientpick"><label for="p-find">Client du fichier</label><div class="pickbox"><input id="p-find" data-depotpick placeholder="Nom, téléphone ou plaque…" autocomplete="off" enterkeyhint="search">${ico('search')}</div><div class="pickres" data-depotres></div><p class="hint" style="margin:6px 0 14px">Touchez le client : son nom, son téléphone, son e-mail et sa voiture se remplissent.</p></div>`}
<div class="row"><div><label for="p-client">Client</label><input id="p-client" name="client" required autocomplete="off" placeholder="Prénom Nom" value="${v('client')}"></div><div><label for="p-tel">Téléphone</label><input id="p-tel" name="tel" type="tel" inputmode="tel" autocomplete="off" placeholder="facultatif" value="${v('tel')}"></div></div>
<label for="p-mail">E-mail (pour la confirmation)</label><input id="p-mail" name="email" type="email" autocomplete="off" value="${v('email')}">
<div class="row"><div><label for="p-veh">Véhicule</label><input id="p-veh" name="vehicule" autocomplete="off" placeholder="facultatif" value="${v('vehicule')}"></div><div><label for="p-plaque">Immatriculation</label><input id="p-plaque" name="plaque" autocomplete="off" style="text-transform:uppercase" placeholder="facultatif" value="${v('plaque')}"></div></div>
<label for="p-note">Note pour vous (dans l’agenda, pas dans l’e-mail)</label><textarea id="p-note" name="note" style="min-height:70px" placeholder="ex. covering noir satiné, il apporte des photos"></textarea>
<div class="checks"><label><input type="checkbox" name="confirmer" value="1"${!q || q.email ? ' checked' : ''}> Envoyer la confirmation au client par e-mail</label></div>
<label for="p-mot">Un mot en plus dans l’e-mail (facultatif)</label><textarea id="p-mot" name="mot" style="min-height:70px" placeholder="ex. Pensez à apporter les photos du modèle que vous aimez."></textarea>
<p class="hint" style="margin:-4px 0 12px">L’e-mail dit : « Comme convenu, je vous confirme notre rendez-vous à l’atelier [jour] à [heure]. », votre mot, l’objet, la durée, l’adresse et l’itinéraire, et le rendez-vous à ajouter à son agenda.</p>
<div class="btns"><button>${ico('cal')} Noter le rendez-vous</button><button class="ghost" formaction="/atelier/rencontre/apercu" formtarget="_blank">${ico('search')} Voir l’e-mail</button></div></form>`;
  return page('RDV sans prestation', '/atelier/ecran', body, url, { now });
}

// ---------------------------------------------------------------- invoices without an appointment (9 December 2026)
// « Factures »: an invoice written here for a job that had no appointment in the app (a product
// sold, a job agreed on the spot…): the client (of the file, or new), the lines, a discount, the
// payments received, the words; then the same steps as an appointment's invoice in Abby — a draft,
// « Valider » (its number), « Envoyer au client » (its PDF). Abby stays the invoicing software.
const SOLO_HOW = [['tpe', 'Carte bancaire (TPE)'], ['especes', 'Espèces'], ['virement', 'Virement'], ['cheque', 'Chèque'], ['autre', 'Autre']];
const soloHref = (id) => `/atelier/factures/${id}`;
/** what an invoice without an appointment says: its lines, discount, total, payments, words */
function soloOf(d) {
  const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
  const lines = (d.lines || []).filter((l) => l.label).map((l) => ({ label: l.label, detail: l.detail || '', qty: Number(l.qty) || 1, unit: r2(l.unit) }));
  const gross = r2(lines.reduce((a, l) => a + l.qty * l.unit, 0));
  const discount = r2(Math.min(Math.max(0, Number(d.discount) || 0), gross));
  const total = r2(gross - discount);
  const fr = (date) => (date ? date.split('-').reverse().join('/') : '');
  const payments = (d.payments || [])
    .filter((p) => Number(p.amount) > 0)
    .map((p) => ({ label: `Réglé ${{ especes: 'en espèces', tpe: 'par carte bancaire (TPE)', virement: 'par virement', cheque: 'par chèque' }[p.how] || ''}`.trim(), amount: r2(p.amount), date: p.date || '', at: p.date ? zonedToUtcAt(p.date, '12:00') : 0, method: PAY_METHOD[p.how] || 'other', ...(PAY_METHOD[p.how] ? {} : { other: 'Autre' }) }));
  const paid = r2(payments.reduce((a, p) => a + p.amount, 0));
  if (payments.length > 1 && Math.abs(paid - total) < 0.01) payments[payments.length - 1].label = payments[payments.length - 1].label.replace(/^Réglé/, 'Solde réglé');
  const plate = d.plate ? ` (${d.plate})` : '';
  const auto = [d.vehicle ? `Véhicule : ${d.vehicle}${plate}` : '', d.date ? `Prestation réalisée le ${fr(d.date)} à l’atelier, ${B.address.street}, ${B.address.postalCode} ${B.address.city}` : ''].filter(Boolean).join('\n');
  const header = d.header || auto;
  const footer = [
    d.note || '',
    discount > 0 ? `Remise de ${eur(discount)} déduite du total.` : '',
    ...payments.map((p) => `${p.label}${p.date ? ` le ${fr(p.date)}` : ''} : ${eur(p.amount)}.`),
    paid >= total - 0.004 && total > 0 ? `Facture acquittée : ${eur(total)} réglés.` : paid > 0 ? `Déjà réglé : ${eur(paid)} · reste à régler : ${eur(r2(total - paid))}.` : '',
  ]
    .filter(Boolean)
    .join('\n');
  const methods = [...new Set(payments.map((p) => p.method))];
  const key = JSON.stringify([lines, discount, total, payments.map((p) => [p.amount, p.method, p.date]), header, footer]);
  return { lines, gross, discount, total, payments, paid, due: r2(Math.max(0, total - paid)), header, auto, footer, methods, key };
}
const soloName = (d) => [[d.first, d.last].filter(Boolean).join(' '), d.company].filter(Boolean).join(' · ') || 'Client';
/** the state of an invoice in a word, and its colour */
const soloState = (a) => (!a?.id ? ['à faire dans Abby', 'tag--off'] : !a.number ? ['brouillon Abby', 'tag--warn'] : a.cancelled ? ['annulée', 'tag--off'] : a.paid ? [a.sentAt ? 'acquittée · envoyée' : 'acquittée', 'tag--ok'] : a.sentAt ? ['envoyée', 'tag--gold'] : ['validée', 'tag--gold']);

/**
 * « Mettre à jour depuis Abby » (10 December 2026): every invoice not paid yet read again in Abby —
 * made final there (its number), marked « Payée » there (« acquittée » here), cancelled, a draft
 * deleted there. The most recent first, a few at a time (each is a call to Abby).
 */
const SYNC_AT_ONCE = 15;
async function invoicesSync(env, now) {
  if (!env.ABBY_API_KEY) return back('/atelier/factures', { err: 'Abby n’est pas branché : collez sa clé dans Connexions.' });
  const { solo, booked } = await db(env, 'invoices/list');
  const open = (a) => a?.id && !a.paid && !a.cancelled;
  const todo = [...booked.filter((b) => open(jsonOf(b.invoice, null))).map((b) => ({ b })), ...solo.filter((r) => open(jsonOf(r.abby, null))).map((r) => ({ r }))];
  const done = { numbered: [], paid: [], cancelled: [], gone: 0, missing: 0, error: 0 };
  for (const t of todo.slice(0, SYNC_AT_ONCE)) {
    const x = t.b ? await syncInvoice(env, t.b, true).catch(() => ({ synced: 'error' })) : await soloSync(env, t.r, true).catch(() => ({ synced: 'error' }));
    const num = jsonOf(t.b ? x.invoice : x.abby, null)?.number || '';
    if (['numbered', 'paid', 'cancelled'].includes(x.synced)) done[x.synced].push(num);
    else if (x.synced) done[x.synced]++;
  }
  const list = (a) => (a.filter(Boolean).length ? ` (n° ${a.filter(Boolean).join(', ')})` : '');
  const said = [
    done.paid.length ? `${done.paid.length} facture${done.paid.length > 1 ? 's' : ''} acquittée${done.paid.length > 1 ? 's' : ''}${list(done.paid)}` : '',
    done.numbered.length ? `${done.numbered.length} validée${done.numbered.length > 1 ? 's' : ''} dans Abby${list(done.numbered)}` : '',
    done.cancelled.length ? `${done.cancelled.length} annulée${done.cancelled.length > 1 ? 's' : ''}${list(done.cancelled)}` : '',
    done.gone ? `${done.gone} brouillon${done.gone > 1 ? 's' : ''} supprimé${done.gone > 1 ? 's' : ''} dans Abby (à refaire depuis la fiche)` : '',
  ].filter(Boolean);
  if (!todo.length) return back('/atelier/factures', { ok: 'Abby relu : toutes les factures sont déjà à jour (acquittées).' });
  const read = Math.min(todo.length, SYNC_AT_ONCE);
  const failed = done.error + done.missing;
  if (!said.length && failed === read) return back('/atelier/factures', { err: 'Abby n’a pas pu être lu : réessayez dans un moment.' });
  const pl = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;
  const head = said.length ? `Abby relu : ${said.join(', ')}.` : `Abby relu : rien n’a changé (${pl(read, 'facture')} pas encore payée${read > 1 ? 's' : ''} dans Abby).`;
  const more = todo.length > read ? ` Encore ${todo.length - read} à relire : touchez à nouveau « Mettre à jour depuis Abby ».` : '';
  const trouble = failed ? ` ${pl(failed, 'facture')} n’${failed > 1 ? 'ont' : 'a'} pas pu être lue${failed > 1 ? 's' : ''} : réessayez dans un moment.` : '';
  return back('/atelier/factures', { ok: `${head}${more}${trouble}` });
}

async function invoicesPage(env, url, now) {
  const { solo, booked } = await db(env, 'invoices/list');
  const soloRows = solo
    .map((r) => {
      const d = jsonOf(r.data, {});
      const a = jsonOf(r.abby, null);
      const st = soloState(a);
      return `<tr><td><a href="${soloHref(r.id)}"><b>${esc(a?.number ? `N° ${a.number}` : 'Brouillon')}</b></a><small>${esc(soloName(d))}</small></td><td class="hide-s">${esc(d.date ? dateOf(zonedToUtcAt(d.date, '12:00')) : dateOf(r.created))}</td><td class="n">${eur(soloOf(d).total)}</td><td class="n"><span class="tag ${st[1]}">${esc(st[0])}</span></td></tr>`;
    })
    .join('');
  const bookedRows = booked
    .map((b) => {
      const a = jsonOf(b.invoice, null);
      const st = soloState(a);
      return `<tr><td><a href="${bookingHref(b.session)}/facture"><b>${esc(a?.number ? `N° ${a.number}` : 'Brouillon')}</b></a><small>${esc([[b.first, b.last].filter(Boolean).join(' '), b.company].filter(Boolean).join(' · ') || 'Client')}</small></td><td class="hide-s">${esc(dayLabel(b.date, { day: 'numeric', month: 'short', year: 'numeric' }))}</td><td class="n">${eur(a?.total ?? b.total)}</td><td class="n"><span class="tag ${st[1]}">${esc(st[0])}</span></td></tr>`;
    })
    .join('');
  const table = (rows, empty) => (rows ? `<table><thead><tr><th>Facture</th><th class="hide-s">Date</th><th class="n">Total</th><th class="n">État</th></tr></thead><tbody>${rows}</tbody></table>` : `<p class="empty">${empty}</p>`);
  const body = `<div class="pagehead"><h1><em>Factures</em></h1><div class="btns">${env.ABBY_API_KEY ? `<form method="post" action="/atelier/factures/abby" class="inline"><button class="ghost small" title="Relit dans Abby les factures pas encore payées : validées, payées, annulées">${ico('check')} Mettre à jour depuis Abby</button></form>` : ''}<a class="btn small" href="/atelier/factures/nouvelle">${ico('plus')} Nouvelle facture</a></div></div>
<p class="lead">Une facture sans rendez-vous (un produit vendu, un travail convenu sur place…) : rédigée ici, faite dans Abby (brouillon, puis numéro), envoyée au client. Celle d’un rendez-vous se fait depuis sa fiche.</p>
${env.ABBY_API_KEY ? '' : '<p class="msg msg--err">Abby n’est pas branché : collez sa clé dans <a href="/atelier/connexions">Connexions</a> pour faire les factures.</p>'}
<section class="card"><h2>${ico('doc')} Factures sans rendez-vous</h2>${table(soloRows, 'Aucune pour l’instant : « Nouvelle facture ».')}</section>
<section class="card"><h2>${ico('cal')} Factures des rendez-vous</h2>${table(bookedRows, 'Aucune : elles se préparent depuis la fiche de chaque rendez-vous (« Préparer la facture »).')}</section>`;
  return page('Factures', '/atelier/factures', body, url, { now });
}

/** the form read: the client, the car, the day, the lines, the discount, the payments, the words */
function soloRead(f) {
  const g = (k) => String(f.get(k) ?? '').trim();
  const text = (k, max) => String(f.get(k) ?? '').replace(/\r\n?/g, '\n').trim().slice(0, max);
  const num = (v) => Math.round((Number(String(v ?? '').replace(/\s|€/g, '').replace(',', '.')) || 0) * 100) / 100;
  const all = (k) => f.getAll(k).map((v) => String(v));
  const [labels, details, qtys, units] = [all('l_label'), all('l_detail'), all('l_qty'), all('l_unit')];
  const lines = labels
    .map((l, n) => ({ label: l.trim().slice(0, 250), detail: String(details[n] || '').replace(/\r\n?/g, '\n').trim().slice(0, 1000), qty: num(qtys[n]) > 0 ? num(qtys[n]) : 1, unit: num(units[n]) }))
    .filter((l) => l.label);
  const [hows, amounts, dates] = [all('p_how'), all('p_amount'), all('p_date')];
  const payments = hows.map((h, n) => ({ how: SOLO_HOW.some(([k]) => k === h) ? h : 'autre', amount: num(amounts[n]), date: ymd(dates[n]) ? dates[n] : '' })).filter((p) => p.amount > 0);
  return {
    clientId: Number(g('client_id')) || 0,
    first: g('prenom').slice(0, 60),
    last: g('nom').slice(0, 60),
    company: g('societe').slice(0, 120),
    email: g('email').toLowerCase().slice(0, 120),
    phone: g('tel').slice(0, 30),
    vehicle: g('vehicule').slice(0, 80),
    plate: g('plaque').toUpperCase().slice(0, 15),
    date: ymd(g('date')) ? g('date') : '',
    lines,
    discount: num(g('remise')),
    payments,
    header: text('entete', 1000),
    note: text('mention', 1000),
  };
}

async function soloRoute(req, env, url, which, what, now) {
  const isNew = which === 'nouvelle';
  let row = isNew ? null : (await db(env, 'invoice/get', { id: Number(which) })).invoice;
  if (!isNew && !row) return back('/atelier/factures', { err: 'Facture introuvable.' });
  // (a draft deleted in Abby, or numbered there: told here)
  if (row && !what && req.method === 'GET') row = await soloSync(env, row, true).catch(() => row);
  if (what === 'facture.pdf' && req.method === 'GET') {
    const a = jsonOf(row.abby, null);
    const bytes = a?.id ? await abbyPdf(env, a.id) : null;
    if (!bytes) return back(soloHref(row.id), { err: 'Le PDF n’a pas pu être lu dans Abby : réessayez.' });
    return new Response(bytes, { headers: { 'content-type': 'application/pdf', 'content-disposition': `inline; filename="Facture ${a.number || 'brouillon'} - ${B.name}.pdf"`, 'cache-control': 'no-store' } });
  }
  if (req.method === 'GET') return soloPage(env, url, row, now);
  const f = await req.formData();
  return soloStep(env, row, isNew ? 'enregistrer' : what, f, now);
}
/** the draft as Abby has it: deleted there, made again from here; numbered there, its number here;
 *  `again`: a numbered one read again until it is paid (10 December 2026). row.synced: what changed */
async function soloSync(env, row, again = false) {
  const a = jsonOf(row.abby, null);
  if (!a?.id || (a.number && (!again || a.paid || a.cancelled)) || !env.ABBY_API_KEY) return row;
  const r = await abbyDoc(env, a.id);
  if (r.status === 404 && !a.number) {
    await db(env, 'invoice/abby', { id: row.id, abby: null });
    return { ...row, abby: '', gone: true, synced: 'gone' };
  }
  if (!r.ok) return { ...row, synced: r.status === 404 ? 'missing' : 'error' };
  const v = abbyMerged(a, r.data);
  if (!v) return row;
  await db(env, 'invoice/abby', { id: row.id, abby: v.inv });
  return { ...row, abby: JSON.stringify(v.inv), synced: v.what };
}

function soloPage(env, url, row, now) {
  const d = row ? jsonOf(row.data, {}) : { date: paris(now).date, lines: [], payments: [] };
  // (from a client card: « Nouvelle facture » with the client filled in) — the form's own fields
  const a = row ? jsonOf(row.abby, null) : null;
  const x = soloOf(d);
  const on = !!env.ABBY_API_KEY;
  const done = !!a?.number;
  const href = row ? soloHref(row.id) : '/atelier/factures/nouvelle';
  const v = (k) => esc(d[k] || '');
  const cat = catalog();
  const catMap = {};
  for (const c of cat) if (c.label && !catMap[c.label]) catMap[c.label] = { unit: c.unit ?? '', detail: c.detail || '' };
  const lineRow = (l, n) => `<div class="invrow"><div class="invrow__top"><div class="invrow__l"><label for="sl-${n}">Désignation</label><input id="sl-${n}" name="l_label" list="inv-cat" value="${esc(l.label || '')}" maxlength="250" autocomplete="off" data-noemoji placeholder="ex. Rénovation de phares"></div><div class="invrow__q"><label for="sq-${n}">Qté</label><input id="sq-${n}" name="l_qty" inputmode="decimal" value="${esc(String(l.qty || 1).replace('.', ','))}"></div><div class="invrow__u"><label for="su-${n}">Prix unitaire (€)</label><input id="su-${n}" name="l_unit" inputmode="decimal" value="${l.unit ? esc(String(l.unit).replace('.', ',')) : ''}" placeholder="0,00"></div></div><textarea name="l_detail" aria-label="Description de la ligne ${n + 1}" data-noemoji maxlength="1000" placeholder="Description (facultatif)">${esc(l.detail || '')}</textarea></div>`;
  const lines = [...(d.lines || []), ...Array(Math.max(2, 4 - (d.lines || []).length)).fill({})];
  const payRow = (p, n) => `<div class="row3 invpay"><div><label for="pm-${n}">Moyen</label><select id="pm-${n}" name="p_how">${SOLO_HOW.map(([k, l]) => `<option value="${k}"${(p.how || 'tpe') === k ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></div><div><label for="pa-${n}">Montant (€)</label><input id="pa-${n}" name="p_amount" inputmode="decimal" value="${p.amount ? esc(String(p.amount).replace('.', ',')) : ''}" placeholder="0,00"></div><div><label for="pd-${n}">Le</label><input id="pd-${n}" name="p_date" type="date" value="${esc(p.date || paris(now).date)}"></div></div>`;
  const pays = [...(d.payments || []), {}];
  const form = done
    ? ''
    : `<form class="card" method="post" action="${row ? `${href}/enregistrer` : href}" data-invcat="${esc(JSON.stringify(catMap))}"><h2>${ico('doc')} ${row ? 'La facture' : 'Nouvelle facture'}</h2>
<datalist id="inv-cat">${Object.keys(catMap).map((l) => `<option value="${esc(l)}">`).join('')}</datalist>
<input type="hidden" name="client_id" id="p-clientid" value="${d.clientId || ''}">
<div class="clientpick"><label for="p-find">Client du fichier</label><div class="pickbox"><input id="p-find" data-depotpick placeholder="Nom, téléphone ou plaque…" autocomplete="off" enterkeyhint="search">${ico('search')}</div><div class="pickres" data-depotres></div><p class="hint" style="margin:6px 0 14px">Touchez le client : ses coordonnées et sa voiture se remplissent. Sinon, écrivez-les : il est ajouté au fichier.</p></div>
<div class="row"><div><label for="p-prenom">Prénom</label><input id="p-prenom" name="prenom" value="${v('first')}" autocomplete="off"></div><div><label for="p-nom">Nom</label><input id="p-nom" name="nom" value="${v('last')}" autocomplete="off"></div></div>
<label for="p-societe">Société (un pro, facultatif)</label><input id="p-societe" name="societe" value="${v('company')}" autocomplete="off">
<div class="row"><div><label for="p-mail">E-mail (pour l’envoyer)</label><input id="p-mail" name="email" type="email" value="${v('email')}" autocomplete="off"></div><div><label for="p-tel">Téléphone</label><input id="p-tel" name="tel" type="tel" inputmode="tel" value="${v('phone')}" autocomplete="off"></div></div>
<div class="row3"><div><label for="p-veh">Véhicule (facultatif)</label><input id="p-veh" name="vehicule" value="${v('vehicle')}" autocomplete="off"></div><div><label for="p-plaque">Immatriculation</label><input id="p-plaque" name="plaque" value="${v('plate')}" autocomplete="off" style="text-transform:uppercase"></div><div><label for="p-date">Prestation du</label><input id="p-date" name="date" type="date" value="${v('date')}"></div></div>
<h3 style="margin:18px 0 8px">Ce qui est facturé</h3>
${lines.map(lineRow).join('')}
<p class="hint" style="margin:-4px 0 12px">Une prestation du catalogue : son prix se met tout seul. Les lignes vides ne comptent pas ; enregistrez pour en avoir d’autres.</p>
<div class="row"><div><label for="p-remise">Remise (€, facultatif)</label><input id="p-remise" name="remise" inputmode="decimal" value="${d.discount ? esc(String(d.discount).replace('.', ',')) : ''}" placeholder="0"></div><div><label>Total</label><p class="invtot" data-invtot>${eur(x.total)}</p></div></div>
<h3 style="margin:18px 0 8px">Déjà réglé (facultatif)</h3>
${pays.map(payRow).join('')}
<p class="hint" style="margin:-4px 0 12px">Écrit au pied de la facture ; tout réglé : « Facture acquittée ».</p>
<label for="p-entete">En tête de la facture (facultatif)</label><textarea id="p-entete" name="entete" data-noemoji maxlength="1000" style="min-height:70px" placeholder="${esc(x.auto || 'ex. Véhicule : Peugeot 3008 (AB-123-CD)')}">${esc(d.header || '')}</textarea>
<label for="p-mention">Mention au pied (facultatif)</label><textarea id="p-mention" name="mention" data-noemoji maxlength="1000" style="min-height:56px" placeholder="ex. Garantie à vie sur le film et la pose.">${v('note')}</textarea>
<p class="hint">Pas de TVA (TVA non applicable, art. 293 B du CGI), comme les autres factures.</p>
<div class="btns"><button class="ghost" name="suite" value="enregistrer">${ico('check')} Enregistrer</button>${on ? `<button name="suite" value="brouillon">${ico('doc')} ${a?.id ? 'Mettre à jour le brouillon dans Abby' : 'Créer le brouillon dans Abby'}</button>` : ''}</div></form>`;
  const summary = `<section class="card"><h2>${ico('doc')} ${done ? `Facture n° ${esc(a.number)}` : 'Le compte'}</h2><p class="dim" style="margin:-6px 0 12px">${esc([soloName(d), d.email, d.vehicle && `${d.vehicle}${d.plate ? ` (${d.plate})` : ''}`].filter(Boolean).join(' · ') || 'Client à écrire')}</p>
<ul class="recap">${x.lines.map((l) => `<li><span>${esc(l.label)}${l.qty !== 1 ? ` × ${esc(String(l.qty).replace('.', ','))}` : ''}${l.detail ? `<small>${esc(l.detail)}</small>` : ''}</span><b>${eur(l.qty * l.unit)}</b></li>`).join('') || '<li><span class="dim">Aucune ligne pour l’instant.</span></li>'}</ul>
${x.discount ? `<div class="recap__due"><span>Remise</span><b>−${eur(x.discount)}</b></div>` : ''}<div class="recap__tot"><span>Total</span><b>${eur(x.total)}</b></div>${x.payments.map((p) => `<div class="recap__due"><span>${esc(p.label)}${p.date ? ` <small>le ${esc(dateOf(p.at))}</small>` : ''}</span><b>${eur(p.amount)}</b></div>`).join('')}
${x.total ? `<div class="recap__tot recap__left"><span>${x.due > 0 ? 'Reste à régler' : 'Facture acquittée'}</span><b>${eur(x.due)}</b></div>` : ''}</section>`;
  let act = '';
  if (!row) act = '';
  else if (!on) act = `<section class="card"><p class="msg msg--err">Abby n’est pas branché : collez sa clé dans <a href="/atelier/connexions">Connexions</a>.</p></section>`;
  else if (!a?.id)
    act = `<section class="card"><h2>${ico('doc')} 1. Le brouillon dans Abby</h2><p class="dim" style="margin:0">${row.gone ? 'Le brouillon a été supprimé dans Abby. ' : ''}« Créer le brouillon dans Abby », en bas de la facture : le client est retrouvé dans Abby (ou créé), la facture y est écrite en brouillon. Rien n’est numéroté ni envoyé.</p></section>
<form method="post" action="${href}/supprimer" class="card"><button class="ghost small" data-confirm="Supprimer cette facture (rien n’a été fait dans Abby) ?">${ico('trash')} Supprimer</button></form>`;
  else if (!done) {
    const changed = a.key !== x.key;
    act = `<section class="card"><h2>${ico('check')} 2. Vérifier, puis valider</h2>${changed ? '<p class="msg msg--warn">La facture a changé depuis le brouillon : « Mettre à jour le brouillon dans Abby » avant de valider.</p>' : ''}<div class="btns"><a class="btn ghost" href="${href}/facture.pdf" target="_blank" rel="noopener">${ico('doc')} Voir le brouillon (PDF)</a></div>
${changed ? '' : `<form method="post" action="${href}/valider" style="margin-top:14px"><div class="checks"><label><input type="checkbox" name="paiements" value="1"${x.paid > 0 ? ' checked' : ' disabled'}> Noter dans Abby les paiements reçus (${eur(x.paid)})${x.due > 0 ? '' : ' : la facture sera acquittée'}</label></div><button data-confirm="Valider la facture ? Son numéro est donné pour de bon : elle ne pourra plus changer (seulement être annulée par un avoir, dans Abby).">${ico('check')} Valider la facture</button><p class="hint">Valider ne l’envoie pas au client.</p></form>`}
<form method="post" action="${href}/supprimer" style="margin-top:14px"><button class="ghost small" data-confirm="Supprimer le brouillon dans Abby et cette facture ?">${ico('trash')} Supprimer le brouillon</button></form></section>`;
  } else {
    const { to, mail } = docMail({ first: d.first, email: d.email, vehicle: d.vehicle, invoice: row.abby }, 'facture', null);
    act = `<section class="card"><h2>${ico('check')} Facture n° ${esc(a.number)}</h2><p class="dim" style="margin:-6px 0 12px">Validée le ${esc(dateOf(a.finalizedAt || a.at))}${a.paid ? ' · acquittée, paiements notés dans Abby' : a.payErr ? ` · paiements non notés : ${esc(a.payErr)}` : ''}${a.sentAt ? ` · envoyée le ${esc(dateOf(a.sentAt))}` : ''}.</p>
<div class="pdfview"><iframe src="${href}/facture.pdf#view=FitH" title="Facture (PDF)" loading="lazy"></iframe></div><div class="btns"><a class="btn ghost" href="${href}/facture.pdf" target="_blank" rel="noopener">${ico('download')} Ouvrir le PDF</a></div></section>
<section class="card mailprev"><h2>${ico('send')} L’e-mail au client</h2><p class="mailprev__row"><span>À</span><b>${esc(to || 'pas d’adresse e-mail')}</b></p><p class="mailprev__row"><span>Objet</span><b>${esc(mail.title)}</b></p><p class="mailprev__txt">Bonjour ${esc(mail.c.firstName || '')},<br>${esc(mail.text)}</p><p class="dim" style="margin:6px 0 12px">Pièce jointe : la facture (PDF d’Abby).</p>
${to ? `<form method="post" action="${href}/envoyer"><button data-confirm="Envoyer la facture à ${esc(to)} ?">${ico('send')} ${a.sentAt ? 'Renvoyer' : 'Envoyer'} la facture au client</button></form>` : '<p class="msg msg--err">Pas d’adresse e-mail pour ce client.</p>'}</section>`;
  }
  const body = `<a class="crumb" href="/atelier/factures">${ico('back')} Factures</a><h1>Facture <em>${done ? `n° ${esc(a.number)}` : row ? 'à faire' : 'sans rendez-vous'}</em></h1>
<div class="grid">${form || summary}<div>${form ? summary : ''}${act}</div></div>`;
  return page('Facture', '/atelier/factures', body, url, { now });
}

/** the steps: saved (and the draft made in Abby), « Valider », « Envoyer », deleted */
async function soloStep(env, row, what, f, now) {
  const a = row ? jsonOf(row.abby, null) : null;
  if (what === 'enregistrer') {
    const d = soloRead(f);
    if (!d.first && !d.last && !d.company) return back(row ? soloHref(row.id) : '/atelier/factures/nouvelle', { err: 'Indiquez le client (son nom, ou sa société).' });
    const r = await db(env, 'invoice/save', { id: row?.id || 0, data: d, now });
    if (!r.ok) return back(row ? soloHref(row.id) : '/atelier/factures', { err: r.error });
    if (f.get('suite') !== 'brouillon') return back(soloHref(r.id), { ok: `Facture enregistrée (${eur(soloOf(d).total)}).${env.ABBY_API_KEY ? ' « Créer le brouillon dans Abby » quand elle est prête.' : ''}` });
    const { invoice } = await db(env, 'invoice/get', { id: r.id });
    return soloStep(env, invoice, 'brouillon', f, now);
  }
  const href = soloHref(row.id);
  const d = jsonOf(row.data, {});
  const x = soloOf(d);
  const save = (v) => db(env, 'invoice/abby', { id: row.id, abby: v });
  if (what === 'brouillon') {
    if (a?.number) return back(href, { err: 'Cette facture est déjà validée.' });
    if (!x.lines.length || !(x.total > 0)) return back(href, { err: 'Ajoutez au moins une ligne avec son prix.' });
    const c = await abbyContact(env, { abbyId: row.client_abby, first: d.first, last: d.last, email: d.email, phone: d.phone, company: d.company });
    if (!c.ok) return back(href, { err: c.error });
    if (c.id !== row.client_abby && row.client_id) await db(env, 'client/abby', { id: row.client_id, abby: c.id });
    const dr = await abbyDraft(env, c.id, x, a?.id || '');
    if (dr.id && !a?.id) await save({ id: dr.id, contact: c.id, at: now, key: '', total: x.total });
    if (!dr.ok) return back(href, { err: dr.error });
    await save({ ...(a || {}), id: dr.id, contact: c.id, at: a?.at || now, key: x.key, total: x.total, state: 'draft' });
    return back(href, { ok: `Brouillon ${a?.id ? 'mis à jour' : 'créé'} dans Abby${c.made ? ` (${d.first || d.company || 'le client'} ajouté à vos clients Abby)` : ''} : vérifiez-le, puis validez.${dr.warnings?.length ? ` Abby signale : ${dr.warnings.join(' ; ')}` : ''}` });
  }
  if (what === 'valider') {
    if (!a?.id) return back(href, { err: 'Créez d’abord le brouillon dans Abby.' });
    if (a.number) return back(href, { ok: `Facture n° ${a.number} déjà validée.` });
    if (a.key !== x.key) return back(href, { err: 'La facture a changé depuis le brouillon : mettez-le à jour avant de valider.' });
    const fin = await abbyFinalize(env, a.id);
    if (!fin.ok) return back(href, { err: fin.error });
    const done = { ...a, number: fin.number, state: fin.state, finalizedAt: now, total: x.total };
    if (f?.get('paiements') && x.payments.length) {
      const p = await abbyPaid(env, a.id, x.payments.map((q) => ({ ...q, at: q.at || now })));
      if (p.ok) Object.assign(done, { paid: x.due <= 0.004, paidAt: now, state: x.due <= 0.004 ? 'paid' : done.state });
      else done.payErr = p.error;
    }
    await save(done);
    return back(href, done.payErr ? { err: `Facture n° ${done.number} validée, mais ${done.payErr}` } : { ok: `Facture n° ${done.number} validée${done.paid ? ', acquittée' : ''}. Rien n’est parti au client.` });
  }
  if (what === 'envoyer') {
    if (!a?.number) return back(href, { err: 'Validez d’abord la facture.' });
    const bytes = await abbyPdf(env, a.id);
    if (!bytes) return back(href, { err: 'Le PDF n’a pas pu être lu dans Abby : réessayez.' });
    const { to, mail } = docMail({ first: d.first, email: d.email, vehicle: d.vehicle, invoice: row.abby }, 'facture', bytes);
    if (!to) return back(href, { err: 'Pas d’adresse e-mail pour ce client.' });
    const ok = await sendRdvDocuments(env, mail)
      .then(() => true)
      .catch((err) => (console.error('[mail] facture', err.message), false));
    if (ok) await save({ ...a, sentAt: now });
    return back(href, ok ? { ok: `Facture n° ${a.number} envoyée à ${to}.` } : { err: 'L’e-mail n’est pas parti : réessayez.' });
  }
  if (what === 'supprimer') {
    if (a?.number) return back(href, { err: 'Une facture validée ne se supprime pas : elle s’annule par un avoir, dans Abby.' });
    if (a?.id) {
      const del = await abbyDelete(env, a.id);
      if (!del.ok) return back(href, { err: del.error });
    }
    const r = await db(env, 'invoice/delete', { id: row.id });
    return back('/atelier/factures', r.ok ? { ok: 'Facture supprimée.' } : { err: r.error });
  }
  return back(href, {});
}

// ---------------------------------------------------------------- an appointment's drop-off (2 December 2026)
// « Dépôt du véhicule » on the appointment's page: the day and the hour the client leaves the car
// (the evening before, early in the morning), written in the agenda as « Dépôt — … » in free time:
// never an appointment, it blocks no slot (worker.js busyFor, DROP_OFF); changed or taken off here.
/** « la veille à 18 h 00 », « le jour même à 7 h 30 », « lundi 7 déc. à 18 h 00 » */
const depotWhen = (at, rdvDate) => {
  const t = paris(at);
  const day = t.date === rdvDate ? 'le jour même' : t.date === addDays(rdvDate, -1) ? 'la veille' : dayLabel(t.date, { weekday: 'long', day: 'numeric', month: 'short' });
  return `${day} à ${hour(t.time)}`;
};
function depotCard(b, now) {
  const href = bookingHref(b.session);
  const at = b.depot_at ? paris(b.depot_at) : null;
  const date = at ? at.date : addDays(b.date, -1);
  const time = at ? at.time : '18:00';
  return `<form class="card" method="post" action="${href}/depot" id="depot"><h2>${ico('car')} Dépôt du véhicule</h2>
${at ? `<p class="msg msg--link" style="margin:-4px 0 12px">${ico('check')} Dépôt prévu <b>${esc(depotWhen(b.depot_at, b.date))}</b> (${esc(dayLabel(at.date, { weekday: 'long', day: 'numeric', month: 'long' }))}) : noté dans l’agenda.</p>` : `<p class="dim" style="margin:-6px 0 12px">${esc(b.first || 'Le client')} dépose sa voiture la veille ou tôt le matin ? Choisissez le jour et l’heure : c’est noté dans l’agenda (« Dépôt »), sans compter comme un rendez-vous ni bloquer de créneau.</p>`}
<div class="row"><div><label for="dp-date">Jour du dépôt</label><input id="dp-date" name="date" type="date" value="${esc(date)}" max="${esc(b.date)}" required></div><div><label for="dp-heure">Heure</label><input id="dp-heure" name="heure" type="time" step="900" value="${esc(time)}" required></div></div>
<label for="dp-note">Note (facultatif)</label><input id="dp-note" name="note" autocomplete="off" maxlength="200" placeholder="ex. clés dans la boîte aux lettres">
<div class="btns"><button>${ico('car')} ${at ? 'Changer le dépôt' : 'Noter le dépôt'}</button>${at ? `<button class="ghost small" formaction="${href}/depot-retirer" formnovalidate data-confirm="Retirer le dépôt de l’agenda ?">${ico('trash')} Retirer le dépôt</button>` : ''}</div>
<p class="hint">Le créneau reste libre dans l’agenda : un client peut toujours réserver à cette heure-là.</p></form>`;
}
async function bookingDepotPost(req, env, session, what, now) {
  const { booking: b } = await db(env, 'booking/get', { session });
  const href = bookingHref(session);
  if (!b) return back('/atelier/rdv', { err: 'Rendez-vous introuvable.' });
  const cal = env.CALENDAR_WRITE;
  if (what === 'depot-retirer') {
    if (b.depot_event) await deleteEvent(env, cal, b.depot_event).catch(() => {});
    await db(env, 'booking/depot', { session, at: 0, event: '' });
    return back(`${href}#depot`, { ok: 'Dépôt retiré de l’agenda.' });
  }
  const f = await req.formData();
  const g = (k) => String(f.get(k) ?? '').trim();
  const date = ymd(g('date')) ? g('date') : '';
  const time = /^\d{2}:\d{2}$/.test(g('heure')) ? g('heure') : '';
  if (!date || !time) return back(`${href}#depot`, { err: 'Choisissez le jour et l’heure du dépôt.' });
  if (date > b.date) return back(`${href}#depot`, { err: 'Le dépôt se fait avant le rendez-vous (ou le jour même).' });
  const start = zonedToUtcAt(date, time);
  const who = name(b);
  const car = [b.vehicle, b.plate].filter(Boolean).join(' · ');
  const event = {
    summary: `Dépôt — ${[car, who].filter(Boolean).join(' — ')}`.slice(0, 200),
    description: [`Client : ${who}`, b.phone && `Téléphone : ${b.phone}`, car && `Véhicule : ${car}`, `Pour le RDV du ${dayLabel(b.date, { weekday: 'long', day: 'numeric', month: 'long' })} à ${hour(b.time)}.`, g('note') && `\n${g('note').slice(0, 200)}`, '\nNoté depuis l’espace atelier (ne bloque aucun créneau).'].filter(Boolean).join('\n'),
    colorId: '8',
    transparency: 'transparent',
    start: { dateTime: new Date(start).toISOString(), timeZone: R.timeZone },
    end: { dateTime: new Date(start + 30 * 60000).toISOString(), timeZone: R.timeZone },
    extendedProperties: { private: { depotOf: session } },
  };
  // changed: the same event moved (written anew if it was taken out of the agenda by hand)
  let id = b.depot_event;
  const moved = id ? await patchEvent(env, cal, id, { ...event, status: 'confirmed' }).then(() => true).catch(() => false) : false;
  if (!moved) {
    const ev = await insertEvent(env, cal, event).catch((err) => (console.error('[depot]', err.message), null));
    if (!ev) return back(`${href}#depot`, { err: 'L’agenda Google n’a pas répondu : réessayez dans un instant.' });
    id = ev.id;
  }
  await db(env, 'booking/depot', { session, at: start, event: id });
  return back(`${href}#depot`, { ok: `Dépôt noté ${depotWhen(start, b.date)} (${dayLabel(date, { weekday: 'long', day: 'numeric', month: 'long' })}) : dans l’agenda, il ne bloque aucun créneau.` });
}

// ---------------------------------------------------------------- a car dropped off (21 November 2026)
// Written in the calendar as « Dépôt — … », free time (transparent): it never blocks a slot
// (worker.js busyFor, DROP_OFF), and « Ma journée » shows it apart.
async function depotPage(req, env, url, now) {
  const today = paris(now).date;
  if (req.method === 'POST') {
    const f = await req.formData();
    const g = (k) => String(f.get(k) ?? '').trim();
    const date = ymd(g('date')) ? g('date') : today;
    const time = /^\d{2}:\d{2}$/.test(g('heure')) ? g('heure') : '08:00';
    const who = g('client').slice(0, 80);
    const car = [g('vehicule'), g('plaque').toUpperCase()].filter(Boolean).join(' · ').slice(0, 100);
    if (!who && !car) return back('/atelier/depot', { err: 'Indiquez le client ou le véhicule.' });
    const start = zonedToUtcAt(date, time);
    await insertEvent(env, env.CALENDAR_WRITE, {
      summary: `Dépôt — ${[car, who].filter(Boolean).join(' — ')}`,
      description: [who && `Client : ${who}`, g('tel') && `Téléphone : ${g('tel')}`, car && `Véhicule : ${car}`, g('note') && `\n${g('note').slice(0, 800)}`, `\nNoté depuis l’espace atelier (ne bloque aucun créneau).`].filter(Boolean).join('\n'),
      colorId: '8',
      transparency: 'transparent',
      start: { dateTime: new Date(start).toISOString(), timeZone: R.timeZone },
      end: { dateTime: new Date(start + 30 * 60000).toISOString(), timeZone: R.timeZone },
    });
    return redirect(`/atelier/ecran?${new URLSearchParams({ date, ok: `Dépôt noté le ${dayLabel(date, { weekday: 'long', day: 'numeric', month: 'long' })} à ${hour(time)} : il ne bloque aucun créneau.` })}`);
  }
  const date = ymd(url.searchParams.get('date')) ? url.searchParams.get('date') : today;
  const body = `<a class="crumb" href="/atelier/ecran?date=${date}">${ico('back')} Tableau de bord</a>
<h1>Dépôt de <em>véhicule</em></h1><p class="lead">Un client dépose sa voiture la veille, ou tôt le matin : c’est noté dans l’agenda (« Dépôt ») sans bloquer de créneau.</p>
<form class="card" method="post" action="/atelier/depot" style="max-width:640px">
<div class="row"><div><label for="p-date">Date</label><input id="p-date" name="date" type="date" value="${date}" required></div><div><label for="p-heure">Heure</label><input id="p-heure" name="heure" type="time" step="900" value="18:00" required></div></div>
<div class="clientpick"><label for="p-find">Client du fichier</label><div class="pickbox"><input id="p-find" data-depotpick placeholder="Nom, téléphone ou plaque…" autocomplete="off" enterkeyhint="search">${ico('search')}</div><div class="pickres" data-depotres></div><p class="hint" style="margin:6px 0 14px">Touchez le client : son nom, son téléphone et sa voiture se remplissent.</p></div>
<div class="row"><div><label for="p-client">Client</label><input id="p-client" name="client" autocomplete="off" placeholder="Prénom Nom"></div><div><label for="p-tel">Téléphone</label><input id="p-tel" name="tel" type="tel" inputmode="tel" autocomplete="off"></div></div>
<div class="row"><div><label for="p-veh">Véhicule</label><input id="p-veh" name="vehicule" autocomplete="off" placeholder="ex. Peugeot 3008"></div><div><label for="p-plaque">Immatriculation</label><input id="p-plaque" name="plaque" autocomplete="off" style="text-transform:uppercase"></div></div>
<label for="p-note">Note (facultatif)</label><textarea id="p-note" name="note" style="min-height:70px" placeholder="ex. clés dans la boîte aux lettres"></textarea>
<button>${ico('car')} Noter le dépôt</button></form>`;
  return page('Dépôt de véhicule', '/atelier/ecran', body, url, { now });
}


// ---------------------------------------------------------------- the office screen (21 November 2026)
// For the computer of the office, open all day: full screen, the clock, the day as a line of time
// (the cars as blocks, coloured by their stage, the line of « now »), the car of the moment, the next
// one with its countdown, what waits (quotes, answers), the till and the month. It redraws itself
// when something changes (/atelier/live), with a soft chime once the sound is on.
/** the notes of the office screen: a word, an order of film, a car dropped off (their colours) */
const NOTE_KINDS = { note: ['Note', '3', '📝'], commande: ['Commande', '5', '📦'], depot: ['Dépôt', '6', '🚗'] };
const noteKind = (e) => e?.extendedProperties?.private?.atelierNote || (DROP_OFF.test(e?.summary || '') ? 'depot' : '');
/** a note's own words (its tick, its icon, « Commande — » left out), its hour (none: « À faire »),
 *  the anchor that opens it on the screen */
const noteText = (e) => String(e?.summary || '').replace(/^✓\s*/, '').replace(/^(📝|📦|🚗)\s*/u, '').replace(/^(Commande|Dépôt) — /, '');
const noteAt = (e) => (e?.start?.dateTime ? paris(Date.parse(e.start.dateTime)).time : '');
const noteAnchor = (e) => `note-${String(e.id).replace(/[^A-Za-z0-9_-]/g, '')}`;
const noteSummary = (kind, text, done) => `${done ? '✓ ' : ''}${NOTE_KINDS[kind][2]} ${kind === 'note' ? '' : `${NOTE_KINDS[kind][0]} — `}${text}`;
/** a note opened (a tap on it, in the day or in « À faire »): all its words, « Fait », « Modifier »,
 *  « Supprimer »; shown over the screen (:target), closed by « × », a tap beside it or Échap */
function notePop(e, date) {
  const k = Object.hasOwn(NOTE_KINDS, noteKind(e)) ? noteKind(e) : 'note';
  const [label, , icon] = NOTE_KINDS[k];
  const t = noteAt(e);
  const done = e.extendedProperties?.private?.done === '1';
  const act = (what) => `/atelier/ecran/note/${encodeURIComponent(e.id)}/${what}`;
  const hid = `<input type="hidden" name="date" value="${esc(date)}">`;
  return `<div class="notepop" id="${noteAnchor(e)}" role="dialog" aria-modal="true" aria-label="${esc(label)}"><a class="notepop__bg" href="#ferme" aria-label="Fermer" tabindex="-1"></a><div class="card notepop__card notepop__card--${k}">
<p class="notepop__k"><span>${icon} ${esc(label)} · ${t ? esc(hour(t)) : 'À faire'}${done ? ' · <b>fait</b>' : ''}</span><a class="notepop__x" href="#ferme" aria-label="Fermer">×</a></p>
<p class="notepop__t">${esc(noteText(e))}</p>
<div class="btns"><form method="post" action="${act('fait')}">${hid}<button class="small">${ico('check')} ${done ? 'Pas encore fait' : 'Fait'}</button></form><form method="post" action="${act('supprimer')}">${hid}<button class="small danger" data-confirm="Supprimer cette note ?">${ico('trash')} Supprimer</button></form></div>
<details class="notepop__edit"><summary>Modifier la note</summary><form method="post" action="${act('modifier')}" class="notef">${hid}
<div class="seg seg--3" role="radiogroup" aria-label="Type">${Object.entries(NOTE_KINDS).map(([kk, [l]]) => `<label><input type="radio" name="type" value="${kk}"${kk === k ? ' checked' : ''}><span class="notef__k notef__k--${kk}"><b>${esc(l)}</b></span></label>`).join('')}</div>
<textarea name="texte" required maxlength="300" aria-label="Note">${esc(noteText(e))}</textarea>
<div class="row"><div><label>Heure (vide : « À faire »)<input name="heure" type="time" step="900" value="${esc(t)}"></label></div><div style="align-self:end"><button class="small">${ico('check')} Enregistrer</button></div></div></form></details></div></div>`;
}
/** the next working day after `date` (Monday after a Friday) */
const nextWorkday = (date) => {
  let d = addDays(date, 1);
  while (!R.days.includes(((new Date(`${d}T12:00:00Z`).getUTCDay() + 6) % 7) + 1)) d = addDays(d, 1);
  return d;
};

/**
 * The office screen, the day at a glance (one page, no scrolling on a computer): the car now and
 * the next one (its stages, « Encaisser », its papers), the day's agenda (appointments in gold,
 * notes in violet, orders in yellow, cars dropped off in orange), the things to do, what waits
 * (quotes, payments), the cash of the day, the cars ready to give back, and tomorrow.
 */
async function screenPage(env, url, now) {
  const today = paris(now).date;
  const date = ymd(url.searchParams.get('date')) ? url.searchParams.get('date') : today;
  const isToday = date === today;
  const tomorrow = nextWorkday(date);
  const [events, raw, list, cash, ahead, links] = await Promise.all([
    calendarBookings(env, date, date),
    calEvents(env, dayStart(date), dayStart(addDays(date, 1))).catch(() => []),
    db(env, 'quotes/list', { now }),
    db(env, 'day/cash', { from: dayStart(date), to: dayStart(addDays(date, 1)) }),
    calendarBookings(env, tomorrow, tomorrow),
    db(env, 'links/list', { now, limit: 60 }),
  ]);
  const evs = (events || []).filter((x) => !x.b?.cancelled);
  const ms0 = (x) => zonedToUtcAt(x.at.date, x.at.time);
  const ms1 = (x) => zonedToUtcAt(x.end.date, x.end.time);
  // 7 h to 18 h (a car given back at 17 h 30, a note), widened to the day's first and last events
  const h0 = Math.max(0, Math.min(7, ...evs.map((x) => Number(x.at.time.slice(0, 2)))));
  const h1 = Math.min(24, Math.max(18, ...evs.map((x) => (x.end.date > date ? 24 : Number(x.end.time.slice(0, 2)) + (x.end.time.slice(3) > '00' ? 1 : 0)))));
  const from = zonedToUtcAt(date, `${String(h0).padStart(2, '0')}:00`);
  const to = h1 >= 24 ? zonedToUtcAt(addDays(date, 1), '00:00') : zonedToUtcAt(date, `${String(h1).padStart(2, '0')}:00`);
  const pos = (t) => Math.max(0, Math.min(100, ((t - from) / (to - from)) * 100));
  const cars = evs.filter((x) => x.b);
  const cur = isToday ? nowOf(cars, now, ms0, ms1) : null;
  const next = isToday ? cars.find((x) => ms0(x) > now) : cars[0];
  // (an appointment written straight into the calendar, without its booking: shown too when no
  // booked car is there, never « Plus de rendez-vous » while one is still to come)
  const plain = evs.filter((x) => !x.b && !noteKind(x.event));
  const pcur = isToday ? nowOf(plain, now, ms0, ms1) : null;
  const pnext = isToday ? plain.find((x) => ms0(x) > now) : plain[0];
  const label = (x) => (x.b ? name(x.b) : String(x.event.summary || 'Rendez-vous').replace(/^(📝|📦|🚗)\s*/, ''));
  const hours = Array.from({ length: h1 - h0 }, (_, i) => h0 + i);
  const blocks = evs
    .map((x) => {
      const top = pos(ms0(x));
      const h = Math.max(4.5, pos(ms1(x)) - top);
      const kind = noteKind(x.event);
      const cls = x.b ? `stage--${esc(x.b.stage || 'attendu')}` : kind ? `tl__b--${kind}` : 'tl__b--agenda';
      const href = x.b ? bookingHref(x.b.session) : x.event?.extendedProperties?.private?.atelierNote ? `#${noteAnchor(x.event)}` : `/atelier/ecran?date=${date}`;
      const ks = x.b ? kindsOf(x) : [];
      return `<a class="tl__b ${cls}${ks.length ? ' has-k' : ''}" href="${href}"${ks.length ? ` title="${esc(kindNames(ks))}"` : ''} style="top:${top.toFixed(2)}%;height:${h.toFixed(2)}%">${ks.length ? kindBar(ks) : ''}<b>${esc(hour(x.at.time))} · ${esc(label(x))}</b><small>${esc(x.b ? [x.b.vehicle, x.part].filter(Boolean).join(' · ') : kind ? NOTE_KINDS[kind][0] : 'Agenda')}</small></a>`;
    })
    .join('');
  // an empty hour tapped: a new appointment or a note at that hour (a panel over the screen)
  const slots = hours
    .map((h) => {
      const t0 = pos(zonedToUtcAt(date, `${String(h).padStart(2, '0')}:00`));
      const t1 = pos(h + 1 >= 24 ? zonedToUtcAt(addDays(date, 1), '00:00') : zonedToUtcAt(date, `${String(h + 1).padStart(2, '0')}:00`));
      return `<a class="tl__slot" href="#heure-${h}" style="top:${t0.toFixed(2)}%;height:${(t1 - t0).toFixed(2)}%" aria-label="${h} h : nouveau rendez-vous ou note"></a>`;
    })
    .join('');
  const hourPops = hours
    .map((h) => {
      const hh = String(h).padStart(2, '0');
      return `<div class="notepop" id="heure-${h}" role="dialog" aria-modal="true" aria-label="${h} h"><a class="notepop__bg" href="#ferme" aria-label="Fermer" tabindex="-1"></a><div class="card notepop__card notepop__card--hour">
<p class="notepop__k"><span>${esc(cap(dayLabel(date, { weekday: 'long', day: 'numeric', month: 'long' })))} · ${h} h</span><a class="notepop__x" href="#ferme" aria-label="Fermer">×</a></p>
<div class="btns" style="margin:0"><a class="btn" href="/atelier/rdv/nouveau?date=${date}&amp;heure=${hh}:00">${ico('cal')} Nouveau RDV à ${h} h 00</a><a class="btn ghost" href="/atelier/rencontre?date=${date}&amp;heure=${hh}:00">${ico('chat')} Sans prestation</a></div>
<form method="post" action="/atelier/ecran/note" class="notef" style="margin-top:14px"><input type="hidden" name="date" value="${date}">
<div class="seg seg--3" role="radiogroup" aria-label="Type">${Object.entries(NOTE_KINDS).map(([k, [l]], i) => `<label><input type="radio" name="type" value="${k}"${i ? '' : ' checked'}><span class="notef__k notef__k--${k}"><b>${esc(l)}</b></span></label>`).join('')}</div>
<input name="texte" data-emoji required maxlength="300" placeholder="ex. Rendre la Clio de M. Bardin" aria-label="Note">
<div class="row"><div><label>Heure<select name="heure">${['00', '15', '30', '45'].map((m) => `<option value="${hh}:${m}">${h} h ${m}</option>`).join('')}</select></label></div><div style="align-self:end"><button class="small">${ico('check')} Ajouter la note</button></div></div></form></div></div>`;
    })
    .join('');
  // the things to do: the notes of the day without an hour, ticked when done
  const todo = (raw || []).filter((e) => e.status !== 'cancelled' && e.start?.date && e.extendedProperties?.private?.atelierNote);
  const todoHtml = todo.length
    ? `<ul class="todo">${todo
        .map((e) => {
          const k = noteKind(e);
          const done = e.extendedProperties.private.done === '1';
          return `<li class="todo__i todo__i--${esc(k)}${done ? ' is-done' : ''}"><form method="post" action="/atelier/ecran/note/${encodeURIComponent(e.id)}/fait"><input type="hidden" name="date" value="${date}"><button class="todo__tick" aria-label="${done ? 'Pas encore fait' : 'Fait'}">${done ? '✓' : ''}</button></form><a class="todo__t" href="#${noteAnchor(e)}">${esc(noteText(e))}</a><form method="post" action="/atelier/ecran/note/${encodeURIComponent(e.id)}/supprimer"><input type="hidden" name="date" value="${date}"><button class="todo__x" aria-label="Supprimer">×</button></form></li>`;
        })
        .join('')}</ul>`
    : '';
  const noteForm = `<details class="addbox scr__add"><summary class="btn small">${ico('plus')} Note</summary><form method="post" action="/atelier/ecran/note" class="notef"><input type="hidden" name="date" value="${date}">
<div class="seg seg--3" role="radiogroup" aria-label="Type">${Object.entries(NOTE_KINDS).map(([k, [l]], i) => `<label><input type="radio" name="type" value="${k}"${i ? '' : ' checked'}><span class="notef__k notef__k--${k}"><b>${esc(l)}</b></span></label>`).join('')}</div>
<input name="texte" data-emoji required maxlength="300" placeholder="ex. Commander le film Beluga 15 %" aria-label="Note">
<div class="row"><div><label for="n-h">Heure (facultatif)</label><input id="n-h" name="heure" type="time" step="900"></div><div style="align-self:end"><button class="small">${ico('check')} Ajouter</button></div></div>
<p class="hint" style="margin:0">Avec une heure : dans l’agenda du jour. Sans heure : dans « À faire ». Aussi dans Google Agenda, sans bloquer de créneau.</p></form></details>`;
  const q = list.quotes;
  const waiting = [
    [q.filter((x) => x.status === 'nouveau').length, 'devis à répondre', '/atelier/devis?statut=nouveau', 'var(--blue)'],
    [q.filter((x) => x.status === 'reponse' || x.unread).length, 'réponses de clients', '/atelier/devis?statut=reponse', 'var(--violet)'],
    [q.filter((x) => x.remind).length, 'à relancer', '/atelier/devis?statut=relancer', 'var(--amber)'],
  ];
  const till = Object.values(cash.byHow || {}).reduce((a, n) => a + n, 0);
  // the payments asked and not made (shown while they wait)
  const pending = (links.links || []).filter((l) => l.status === 'attente' || l.status === 'planifie');
  const carCard = (x, kind, solo) => {
    const b = x.b;
    const due = Math.max(0, Math.round((b.total - b.paid) * 100) / 100);
    const href = bookingHref(b.session);
    return `<section class="card scr__car${kind === 'cur' ? ' is-cur' : ''}${solo ? ' scr__car--solo' : ''}"><span class="now__k"><i></i>${kind === 'cur' ? 'En ce moment' : isToday ? 'Prochain client' : 'Premier client'}</span>
<p class="scr__who"><a href="${href}">${esc(name(b))}</a>${b.company ? ` <small class="dayrdv__co">${esc(b.company)}</small>` : ''}</p><p class="scr__veh">${esc(b.vehicle || '')}${b.phone ? ` · <a href="tel:${esc(tel(b.phone))}">${esc(b.phone)}</a>` : ''}</p>
<p class="dim">${esc(itemsOf(b).map((i) => i.label).join(' + '))}${x.part ? ` · ${esc(x.part)}` : ''}</p>
<div class="scr__when"><span>${esc(hour(x.at.time))} – ${esc(hour(x.end.time))}</span>${kind === 'cur' && now >= ms1(x) ? `<span class="scr__over">prévu jusqu’à ${esc(hour(x.end.time))} · toujours en cours</span>` : kind === 'cur' ? `<span>fin <time data-until="${ms1(x)}">${esc(hour(x.end.time))}</time></span>` : isToday ? `<b><time data-until="${ms0(x)}">bientôt</time></b>` : ''}</div>
${kind === 'cur' ? (now >= ms1(x) ? '<div class="bar is-over"><i style="width:100%"></i></div>' : `<div class="bar"><i data-span="${ms0(x)}-${ms1(x)}" style="width:${Math.round(((now - ms0(x)) / (ms1(x) - ms0(x))) * 100)}%"></i></div>`) : ''}
<div class="scr__acts">${stageForm(b, `/atelier/ecran?date=${date}`)}${due ? quickPay(b, due, `/atelier/ecran?date=${date}`) : '<p class="scr__due ok">Tout est réglé</p>'}
<div class="btns scr__docs"><a class="btn ghost small" href="${href}/etat">${ico('doc')} État des lieux</a><a class="btn ghost small" href="${href}#photos">${ico('camera')} Photos</a></div></div></section>`;
  };
  const dayNav = `<a class="btn ghost small" href="/atelier/ecran?date=${addDays(date, -1)}" aria-label="Jour précédent">‹</a>${isToday ? '' : '<a class="btn ghost small" href="/atelier/ecran">Aujourd’hui</a>'}<a class="btn ghost small" href="/atelier/ecran?date=${addDays(date, 1)}" aria-label="Jour suivant">›</a>`;
  const tomorrowHtml = (ahead || []).filter((x) => !x.b?.cancelled).length
    ? `<ul class="mini">${ahead
        .filter((x) => !x.b?.cancelled)
        .map((x) => `<li class="mini__i${x.b ? '' : ` mini__i--${noteKind(x.event) || 'agenda'}`}"><b>${esc(hour(x.at.time))}</b><span>${esc(label(x))}${x.b?.vehicle ? ` · ${esc(x.b.vehicle)}` : ''}</span></li>`)
        .join('')}</ul>`
    : '<p class="empty">Rien de prévu.</p>';
  const body = `<div class="scr">
<header class="scr__head"><div><p class="scr__clock" data-clock>${esc(paris(now).time.replace(':', ' h '))}</p><p class="scr__date">${esc(cap(dayLabel(date, { weekday: 'long', day: 'numeric', month: 'long' })))}${isToday ? '' : ' <span class="tag tag--warn">un autre jour</span>'}</p></div>
<div class="btns">${dayNav}${noteForm}${EYE}<button type="button" class="ghost small scr__wide" data-son aria-pressed="false">Son</button><button type="button" class="ghost small scr__wide" data-fullscreen>⛶ Plein écran</button><a class="btn ghost small scr__wide" href="/atelier">Quitter</a></div></header>
<div class="scr__grid"><div class="scr__main">
${cur ? carCard(cur, 'cur', !(next && next !== cur)) : ''}${next && next !== cur ? carCard(next, 'next', !cur) : ''}${!cur && !next ? (pcur || pnext ? `<section class="card scr__car scr__car--solo${pcur ? ' is-cur' : ''}"><span class="now__k"><i></i>${pcur ? 'En ce moment' : isToday ? 'Prochain rendez-vous' : 'Premier rendez-vous'}</span><p class="scr__who">${esc(label(pcur || pnext))}</p><p class="dim">Écrit dans l’agenda</p><div class="scr__when"><span>${esc(hour((pcur || pnext).at.time))} – ${esc(hour((pcur || pnext).end.time))}</span>${isToday && !pcur ? `<b><time data-until="${ms0(pnext)}">bientôt</time></b>` : ''}</div></section>` : `<section class="card scr__car scr__car--solo"><span class="now__k"><i></i>Agenda</span><p class="scr__who">${events === null ? 'Agenda indisponible' : isToday ? 'Plus de rendez-vous aujourd’hui' : 'Pas de rendez-vous ce jour-là'}</p></section>`) : ''}
<section class="card scr__tlcard"><h2>${ico('sun')} La journée <span class="legend legend--mini"><span class="kind kind--vitres"><i></i>RDV</span><span class="kind kind--note"><i></i>Note</span><span class="kind kind--commande"><i></i>Commande</span><span class="kind kind--depot"><i></i>Dépôt</span></span></h2><div class="tl" data-day-from="${from}" data-day-to="${to}">${hours.map((h) => `<span class="tl__h" style="top:${pos(zonedToUtcAt(date, `${String(h).padStart(2, '0')}:00`)).toFixed(2)}%">${h} h</span>`).join('')}${isToday ? `<i class="tl__now" style="top:${pos(now).toFixed(2)}%"${now < from || now > to ? ' hidden' : ''}></i>` : ''}${slots}${blocks || '<p class="empty tl__empty">Rien dans l’agenda ce jour-là. Touchez une heure pour y mettre un RDV ou une note.</p>'}</div></section>
</div><aside class="scr__side">
<section class="card"><h2>${ico('bolt')} À traiter</h2>${waiting.map(([n, l, href, c]) => `<a class="scr__wait" href="${href}" style="--c:${c}"><b>${n}</b><span>${esc(l)}</span></a>`).join('')}</section>
<section class="card"><h2>${ico('euro')} Caisse ${isToday ? 'du jour' : 'de ce jour'}</h2><p class="scr__big">${eur(till)}</p><p class="dim">${Object.entries(cash.byHow || {}).map(([k, v]) => `${esc(HOW[k] || k)} ${eur(v)}`).join(' · ') || 'Rien d’encaissé.'}</p>${(cash.lines || []).length ? `<ul class="mini">${cash.lines.map((l) => `<li class="mini__i"><span>${esc(l.who || 'Client')} : ${eur(l.amount)} (${esc(HOW[l.how] || l.how)})</span></li>`).join('')}</ul>` : ''}</section>
${pending.length ? `<section class="card"><h2>${ico('card')} Acomptes en attente</h2><ul class="mini">${pending.map((l) => `<li class="mini__i"><a href="/atelier/rdv/lien/${l.id}"><b>${esc(name(l))}</b></a><span>${eur(l.due)} · ${l.status === 'planifie' ? `lien le ${esc(dayLabel(l.send_on, { day: 'numeric', month: 'short' }))}` : `expire <time data-until="${l.expires}">bientôt</time>`}</span></li>`).join('')}</ul></section>` : ''}
<section class="card"><h2>${ico('cal')} ${tomorrow === addDays(date, 1) ? 'Demain' : esc(cap(dayLabel(tomorrow, { weekday: 'long' })))}</h2>${tomorrowHtml}</section>
${todo.length ? `<section class="card scr__todo"><h2>${ico('check')} À faire</h2>${todoHtml}</section>` : ''}
</aside></div>${(raw || []).filter((e) => e.status !== 'cancelled' && e.extendedProperties?.private?.atelierNote).map((e) => notePop(e, date)).join('')}${hourPops}</div>`;
  return page('Tableau de bord', '/atelier/ecran', body, url, { now, refresh: true, screen: true });
}

/** a note of the office screen: in the calendar (its colour), never blocking a slot */
async function screenNotePost(req, env, now, id, what) {
  const f = await req.formData();
  const g = (k) => String(f.get(k) ?? '').trim();
  const date = ymd(g('date')) ? g('date') : paris(now).date;
  const backTo = (q = {}) => {
    const params = new URLSearchParams({ ...(date === paris(now).date ? {} : { date }), ...q });
    return redirect(`/atelier/ecran${String(params) ? `?${params}` : ''}`);
  };
  if (id) {
    const ev = await getEvent(env, env.CALENDAR_WRITE, id).catch(() => null);
    if (!ev?.extendedProperties?.private?.atelierNote) return backTo({ err: 'Note introuvable.' });
    if (what === 'supprimer') await deleteEvent(env, env.CALENDAR_WRITE, id).catch(() => {});
    else if (what === 'modifier') {
      const kind = Object.hasOwn(NOTE_KINDS, g('type')) ? g('type') : noteKind(ev) in NOTE_KINDS ? noteKind(ev) : 'note';
      const text = g('texte').replace(/\s+/g, ' ').slice(0, 300);
      if (!text) return backTo({ err: 'Écrivez la note.' });
      const day = ev.start?.date || (ev.start?.dateTime ? paris(Date.parse(ev.start.dateTime)).date : date);
      const time = /^\d{2}:\d{2}$/.test(g('heure')) ? g('heure') : '';
      const start = time ? zonedToUtcAt(day, time) : 0;
      await patchEvent(env, env.CALENDAR_WRITE, id, {
        summary: noteSummary(kind, text, ev.extendedProperties.private.done === '1'),
        colorId: NOTE_KINDS[kind][1],
        ...(time
          ? { start: { dateTime: new Date(start).toISOString(), timeZone: R.timeZone, date: null }, end: { dateTime: new Date(start + 30 * 60000).toISOString(), timeZone: R.timeZone, date: null } }
          : { start: { date: day, dateTime: null, timeZone: null }, end: { date: addDays(day, 1), dateTime: null, timeZone: null } }),
        extendedProperties: { private: { ...ev.extendedProperties.private, atelierNote: kind } },
      }).catch(() => {});
      return backTo({ ok: `Note modifiée${time ? ` (${hour(time)})` : ' (dans « À faire »)'}.` });
    } else {
      const done = ev.extendedProperties.private.done !== '1';
      await patchEvent(env, env.CALENDAR_WRITE, id, { summary: done ? `✓ ${ev.summary}` : String(ev.summary || '').replace(/^✓ /, ''), extendedProperties: { private: { ...ev.extendedProperties.private, done: done ? '1' : '0' } } }).catch(() => {});
    }
    return backTo();
  }
  const kind = Object.hasOwn(NOTE_KINDS, g('type')) ? g('type') : 'note';
  const text = g('texte').replace(/\s+/g, ' ').slice(0, 300);
  if (!text) return backTo({ err: 'Écrivez la note.' });
  const [label, colorId] = NOTE_KINDS[kind];
  const time = /^\d{2}:\d{2}$/.test(g('heure')) ? g('heure') : '';
  const start = time ? zonedToUtcAt(date, time) : 0;
  await insertEvent(env, env.CALENDAR_WRITE, {
    summary: noteSummary(kind, text, false),
    description: 'Noté depuis l’écran du bureau (ne bloque aucun créneau).',
    colorId,
    transparency: 'transparent',
    ...(time ? { start: { dateTime: new Date(start).toISOString(), timeZone: R.timeZone }, end: { dateTime: new Date(start + 30 * 60000).toISOString(), timeZone: R.timeZone } } : { start: { date }, end: { date: addDays(date, 1) } }),
    extendedProperties: { private: { atelierNote: kind } },
  });
  return backTo({ ok: `${label} ajoutée${time ? ` à ${hour(time)}` : ' dans « À faire »'}.` });
}

// ---------------------------------------------------------------- the agenda, week and month (21 November 2026)
// A block a car, coloured by what is done, one colour a service (a booking of several shows them
// all): window tint (gold), lights (red), headlights (blue), covering (teal), detailing (green),
// starry sky (pink), anything else (violet), a car dropped off (grey), the calendar alone (slate).
const KINDS = { vitres: 'Vitres teintées', feux: 'Feux', phares: 'Phares', covering: 'Covering', detailing: 'Detailing', ciel: 'Ciel étoilé', autre: 'Autre prestation', depot: 'Dépôt', agenda: 'Agenda' };
const KIND_RE = [
  ['vitres', /vitres?\b|pare-brise|film solaire/],
  ['feux', /feux|catadioptre/],
  ['phares', /phares/],
  ['covering', /covering|déchrom|dechrom|wrapping/],
  ['detailing', /detailing|polissage|lavage|nettoyage|céramique carrosserie/],
  ['ciel', /\bciel\b/],
];
/** the kinds of a block, in the order of the legend: its services' (else « autre »), a drop-off, the calendar */
const kindsOf = (x) => {
  if (!x.b && DROP_OFF.test(x.event?.summary || '')) return ['depot'];
  const t = (x.b ? itemsOf(x.b).map((i) => `${i.label || ''} ${i.detail || ''}`).join(' ') : `${x.event?.summary || ''} ${x.event?.description || ''}`).toLowerCase();
  const out = KIND_RE.filter(([, re]) => re.test(t)).map(([k]) => k);
  return out.length ? out : [x.b ? 'autre' : 'agenda'];
};
const kindOf = (x) => kindsOf(x)[0];
/** the colours of a block's services, side by side (its left edge), and the dots of a chip */
const kindBar = (ks) => `<span class="kbar" aria-hidden="true">${ks.map((k) => `<i class="kind--${k}"></i>`).join('')}</span>`;
const kindDots = (ks) => ks.map((k) => `<i class="kind--${k}"></i>`).join('');
const kindNames = (ks) => ks.map((k) => KINDS[k]).join(' + ');
const mondayOf = (date) => addDays(date, -((new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7));

async function agendaPage(env, url, now) {
  const today = paris(now).date;
  const date = ymd(url.searchParams.get('date')) ? url.searchParams.get('date') : today;
  const month = url.searchParams.get('vue') === 'mois';
  const legend = `<div class="legend">${Object.entries(KINDS).map(([k, l]) => `<span class="kind kind--${k}"><i></i>${esc(l)}</span>`).join('')}</div>`;
  const href = (x) => (x.b ? bookingHref(x.b.session) : `/atelier/ecran?date=${x.at.date}`);
  const who = (x) => (x.b ? name(x.b) : String(x.event.summary || 'Rendez-vous').replace(/^Dépôt — /, ''));
  if (month) {
    const first = `${date.slice(0, 7)}-01`;
    const start = mondayOf(first);
    const last = addDays(`${addDays(first, 32).slice(0, 7)}-01`, -1);
    const end = addDays(mondayOf(last), 6);
    const evs = ((await calendarBookings(env, start, end)) || []).filter((x) => !x.b?.cancelled);
    const days = [];
    for (let d = start; d <= end; d = addDays(d, 1)) days.push(d);
    const cells = days
      .map((d) => {
        const mine = evs.filter((x) => x.at.date === d);
        return `<a class="mcell${d.slice(0, 7) !== first.slice(0, 7) ? ' is-out' : ''}${d === today ? ' is-today' : ''}" href="/atelier/ecran?date=${d}"><b>${Number(d.slice(8))}</b>${mine
          .slice(0, 4)
          .map((x) => `<span class="chip" title="${esc(kindNames(kindsOf(x)))}"><span class="chip__k">${kindDots(kindsOf(x))}</span>${esc(hour(x.at.time))} ${esc(who(x))}</span>`)
          .join('')}${mine.length > 4 ? `<small>+${mine.length - 4}</small>` : ''}</a>`;
      })
      .join('');
    const prev = addDays(first, -1).slice(0, 7);
    const next = addDays(first, 32).slice(0, 7);
    const body = `<div class="dayhead"><a class="btn ghost small" href="/atelier/agenda?vue=mois&date=${prev}-01" aria-label="Mois précédent">‹</a><div><p class="dim" style="margin:0">Agenda · mois</p><h1>${esc(cap(new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${first}T12:00:00Z`))))}</h1></div><a class="btn ghost small" href="/atelier/agenda?vue=mois&date=${next}-01" aria-label="Mois suivant">›</a><a class="btn ghost small" href="/atelier/agenda?date=${date}">Semaine</a></div>
${legend}<div class="mgrid">${['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'].map((d) => `<span class="mhead">${d}</span>`).join('')}${cells}</div>`;
    return page('Agenda', '/atelier/agenda', body, url, { now, refresh: true });
  }
  const mon = mondayOf(date);
  const sun = addDays(mon, 6);
  const evs = ((await calendarBookings(env, mon, sun)) || []).filter((x) => !x.b?.cancelled);
  const hs = evs.map((x) => Number(x.at.time.slice(0, 2)));
  const he = evs.map((x) => (x.end.date > x.at.date ? 24 : Number(x.end.time.slice(0, 2)) + (x.end.time.slice(3) > '00' ? 1 : 0)));
  const h0 = Math.max(0, Math.min(8, ...hs));
  const h1 = Math.min(24, Math.max(19, ...he));
  const span = (h1 - h0) * 60;
  const mins = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
  const cols = Array.from({ length: 7 }, (_, i) => addDays(mon, i))
    .map((d) => {
      const mine = evs.filter((x) => x.at.date === d);
      const blocks = mine
        .map((x) => {
          const a = mins(x.at.time) - h0 * 60;
          const z = x.end.date > d ? span : mins(x.end.time) - h0 * 60;
          const ks = kindsOf(x);
          return `<a class="wblock kind--${ks[0]}${x.b?.stage === 'rendu' ? ' is-done' : ''}" href="${href(x)}" title="${esc(kindNames(ks))}" style="top:${((a / span) * 100).toFixed(2)}%;height:${(Math.max(18, z - a) / span) * 100}%">${kindBar(ks)}<b>${esc(hour(x.at.time))} ${esc(who(x))}</b><small>${esc(x.b?.vehicle || kindNames(ks))}</small>${ks.length > 1 ? `<span class="wblock__k">${kindDots(ks)}</span>` : ''}</a>`;
        })
        .join('');
      return `<div class="wcol${d === today ? ' is-today' : ''}"><a class="whead" href="/atelier/ecran?date=${d}"><span>${esc(dayLabel(d, { weekday: 'short' }))}</span><b>${Number(d.slice(8))}</b></a><div class="wbody">${blocks}${d === today ? `<i class="wnow" style="top:${(((mins(paris(now).time) - h0 * 60) / span) * 100).toFixed(2)}%"></i>` : ''}</div></div>`;
    })
    .join('');
  const hours = Array.from({ length: h1 - h0 }, (_, i) => `<span style="top:${((i * 60) / span) * 100}%">${h0 + i} h</span>`).join('');
  const body = `<div class="dayhead"><a class="btn ghost small" href="/atelier/agenda?date=${addDays(mon, -7)}" aria-label="Semaine précédente">‹</a><div><p class="dim" style="margin:0">Agenda · semaine</p><h1>${esc(dayLabel(mon, { day: 'numeric', month: 'short' }))} – ${esc(dayLabel(sun, { day: 'numeric', month: 'short' }))}</h1></div><a class="btn ghost small" href="/atelier/agenda?date=${addDays(mon, 7)}" aria-label="Semaine suivante">›</a>${mon !== mondayOf(today) ? '<a class="btn small" href="/atelier/agenda">Cette semaine</a>' : ''}<a class="btn ghost small" href="/atelier/agenda?vue=mois&date=${date}">Mois</a></div>
${legend}<div class="wscroll"><div class="week2"><div class="whours"><span class="whead"></span><div class="wbody">${hours}</div></div>${cols}</div></div>`;
  return page('Agenda', '/atelier/agenda', body, url, { now, refresh: true });
}

// ---------------------------------------------------------------- « Campagnes e-mail » (30 November 2026)
// (content/campaigns.js, booking/store.js campaign/*, booking/mail.js campaignMail, booking/worker.js
// campaignTick): an offer to the whole client file, each e-mail « Bonjour Prénom », a gift card in
// its name, its link to stop the offers; written and tested here, launched by the workshop, then
// sent by itself a few at a time in the daytime
const CAMP_STATUS = { brouillon: ['Brouillon', 'tag--off'], 'en cours': ['En cours', 'tag--ok'], pause: ['En pause', 'tag--warn'], terminee: ['Terminée', 'tag--gold'], arretee: ['Arrêtée', 'tag--err'] };
const campTag = (c) => `<span class="tag ${(CAMP_STATUS[c.status] || CAMP_STATUS.brouillon)[1]}">${esc((CAMP_STATUS[c.status] || CAMP_STATUS.brouillon)[0])}</span>`;
const campHref = (id) => `/atelier/campagnes/${id}`;
/** the workshop's own addresses: the test e-mail */
const shopMails = (env) => String(env.ATELIER_EMAILS || env.NOTIFY_TO || B.email || '').split(',').map((x) => x.trim()).filter(Boolean);
/** a card as it would be made for one client (the preview and the test: never saved) */
const sampleGift = (env, c, who) => (c.gift > 0 ? { code: 'CADEAU-XXXX-XXXX', amount: c.gift, look: c.look, to_name: who, sender: '', expires: c.gift_until || Date.now(), viewUrl: `${String(env.SITE_URL || B.siteUrl).replace(/\/$/, '')}/carte-cadeau/` } : null);
/** how many days the rest takes at its pace: « environ 3 jours (fin vers le 3 déc.) » */
function campaignPace(left, perDay, today, now) {
  if (!left) return '';
  const room = Math.max(0, perDay - today);
  const days = left <= room ? 1 : 1 + Math.ceil((left - room) / perDay);
  const end = addDays(paris(now).date, days - 1 + (room ? 0 : 1));
  return days <= 1 && room ? 'aujourd’hui' : `environ ${days} jour${days > 1 ? 's' : ''} (fin vers le ${dayLabel(end, { day: 'numeric', month: 'long' })})`;
}

async function campaignsPage(env, url, now) {
  const { campaigns } = await db(env, 'campaigns/list', { now });
  const row = (c) => {
    const n = c.counts;
    const done = n.envoye + n.erreur + n.desinscrit + n.annule;
    return `<li><a href="${campHref(c.id)}"><span class="avatar avatar--s" aria-hidden="true">${ico('mail')}</span><span><b>${esc(c.name)}</b> ${campTag(c)}<span class="dim">${esc(
      c.status === 'brouillon' ? `créée le ${dateOf(c.created)}${c.gift > 0 ? ` · carte cadeau de ${eur(c.gift)}` : ''}${c.code ? ` · code ${c.code}` : ''}` : `${n.envoye} e-mail${n.envoye > 1 ? 's' : ''} envoyé${n.envoye > 1 ? 's' : ''} sur ${n.total}${n.attente ? ` · ${n.attente} à venir` : ''} · lancée le ${dateOf(c.launched)}`
    )}</span>${c.status !== 'brouillon' && n.total ? `<span class="bar" style="margin-top:8px;max-width:340px"><i style="width:${Math.round((done / n.total) * 100)}%"></i></span>` : ''}</span></a></li>`;
  };
  const body = `<h1>Campagnes <em>e-mail</em></h1>
<p class="lead">Une offre à tout votre fichier client : chaque e-mail commence par « Bonjour Prénom », porte sa carte cadeau à son nom et son lien pour ne plus recevoir les offres. Vous relisez, vous vous envoyez un essai, vous lancez ; chaque matin vous validez le lot du jour : les e-mails partent ensuite tout seuls, répartis au hasard sur toute la journée, de ${CR.from} h à ${CR.to} h. Jamais d’envoi massif d’un coup, pour rester loin des spams.</p>
<section class="card"><h2>${ico('mail')} Vos campagnes</h2>${campaigns.length ? `<ul class="todo">${campaigns.map(row).join('')}</ul>` : '<p class="empty">Aucune campagne pour l’instant.</p>'}
<form method="post" action="/atelier/campagnes/nouvelle" style="margin-top:14px"><button class="ghost">${ico('plus')} Nouvelle campagne</button></form></section>
<section class="card"><h2>${ico('check')} Qui reçoit les campagnes</h2><ul class="hint" style="margin:0;padding-left:18px;line-height:1.6"><li><b>Vos clients</b> : un rendez-vous, un devis validé, ou marqués « client » (votre fichier importé compris), avec une adresse e-mail.</li><li><b>Jamais les prospects</b> qui ont seulement demandé un devis : la loi (CNIL) demande leur accord avant de leur envoyer une offre.</li><li>Pas ceux qui ont cliqué « Ne plus recevoir nos offres » ; chaque adresse une seule fois ; les pros seulement si vous cochez la case.</li></ul></section>`;
  return page('Campagnes e-mail', '/atelier/campagnes', body, url, { now });
}

async function campaignPage(env, url, id, now) {
  const [r, { promos }] = await Promise.all([db(env, 'campaign/get', { id, now, show: url.searchParams.get('voir') || '', q: url.searchParams.get('q') || '' }), db(env, 'codes/list')]);
  const c = r.campaign;
  if (!c) return back('/atelier/campagnes', { err: 'Campagne introuvable.' });
  const n = r.counts;
  const a = r.audience;
  const draft = c.status === 'brouillon';
  const href = campHref(c.id);
  const day = (ms) => (ms ? paris(ms).date : '');
  const live = promos.filter((p) => p.active && p.expires > now);
  const promoOpt = (p) => `<option value="${esc(p.code)}"${p.code === c.code ? ' selected' : ''}>${esc(p.code)} · ${p.percent ? `−${p.percent} %` : `−${eur(p.amount)}`} · jusqu’au ${esc(dateOf(p.expires))}</option>`;
  const ended = c.status === 'terminee' || c.status === 'arretee';
  const left = draft ? a.count : n.attente;
  // the message: written while a draft; still changeable while it goes (the next e-mails take it)
  const form = `<form class="card" method="post" action="${href}/enregistrer" id="message"><h2>${ico('doc')} 1 · Le message</h2>
${draft ? '' : '<p class="msg msg--warn" style="margin-top:-4px">La campagne est lancée : un changement vaut pour les e-mails qui ne sont pas encore partis.</p>'}
<div class="row"><div><label for="cp-name">Nom de la campagne (pour vous)</label><input id="cp-name" name="name" value="${esc(c.name)}" maxlength="80"></div><div><label for="cp-subject">Objet de l’e-mail</label><input id="cp-subject" name="subject" value="${esc(c.subject)}" maxlength="150" required></div></div>
<label for="cp-title">Titre dans l’e-mail</label><input id="cp-title" name="title" value="${esc(c.title)}" maxlength="90">
<label for="cp-text">Message (avant la carte cadeau)</label><textarea id="cp-text" name="text" required style="min-height:240px">${esc(c.text)}</textarea>
<p class="hint" style="margin-top:-6px">{prénom} devient le prénom de chaque client ; **entre deux étoiles** : en gras.</p>
<label for="cp-outro">Fin du message (après la carte et les boutons)</label><textarea id="cp-outro" name="outro" style="min-height:110px">${esc(c.outro)}</textarea>
<div class="row3"><div><label for="cp-code">Code promo mis en avant</label><select id="cp-code" name="code"><option value="">Aucun</option>${live.map(promoOpt).join('')}${c.code && !live.some((p) => p.code === c.code) ? `<option value="${esc(c.code)}" selected>${esc(c.code)} (pas encore actif ou terminé)</option>` : ''}</select></div>
<div><label for="cp-gift">Carte cadeau offerte (€)</label><input id="cp-gift" name="gift" inputmode="decimal" value="${c.gift ? esc(String(c.gift).replace('.', ',')) : '0'}" placeholder="0 = aucune"></div>
<div><label for="cp-until">Carte valable jusqu’au</label><input id="cp-until" name="until" type="date" value="${esc(day(c.gift_until))}" min="${esc(paris(now).date)}"></div></div>
<div class="row3"><div><label for="cp-look">Finition de la carte</label><select id="cp-look" name="look">${G.looks.map((l) => `<option value="${esc(l.id)}"${l.id === c.look ? ' selected' : ''}>${esc(l.label)}</option>`).join('')}</select></div>
<div><label for="cp-day">E-mails par jour, au plus</label><input id="cp-day" name="perDay" inputmode="numeric" value="${esc(String(c.per_day))}"></div>
<div class="checks" style="align-items:end;padding-bottom:12px"><label><input type="checkbox" name="pros" value="1"${c.pros ? ' checked' : ''}${draft ? '' : ' disabled'}> Envoyer aussi aux pros</label></div></div>
<p class="hint">Chaque client reçoit <b>sa propre carte cadeau</b>, à son nom, créée au moment où son e-mail part (une seule par client) ; elle se cumule avec le code promo et se règle en ligne ou à l’atelier. Rythme : avec Resend gratuit, 100 e-mails par jour au total (devis et confirmations compris) : gardez-en ${Math.min(60, c.per_day)} au plus pour la campagne ; avec un forfait payant, vous pouvez monter.</p>
<div class="btns"><button>${ico('check')} Enregistrer</button><a class="btn ghost" href="${href}/apercu" target="_blank" rel="noopener">${ico('eye')} Voir l’e-mail</a></div></form>`;
  const audienceHtml = draft
    ? `<section class="card" id="destinataires"><h2>${ico('users')} 2 · Les destinataires</h2>
<div class="figs"><div class="fig"><b>${a.count}</b><span>client${a.count > 1 ? 's' : ''} recevront l’e-mail</span></div><div class="fig"><b>${eur(a.count * (c.gift || 0))}</b><span>en cartes cadeaux, si toutes servent</span></div><div class="fig"><b>${esc(campaignPace(a.count, c.per_day, r.today, now) || '—')}</b><span>pour tout envoyer, à ${c.per_day} par jour</span></div></div>
<p class="dim" style="margin:0 0 10px">Laissés de côté : ${[
        a.prospects ? `<b>${a.prospects}</b> prospect${a.prospects > 1 ? 's' : ''} (devis seulement : il faut leur accord, CNIL)` : '',
        a.off ? `<b>${a.off}</b> désinscrit${a.off > 1 ? 's' : ''}` : '',
        a.pros ? `<b>${a.pros}</b> pro${a.pros > 1 ? 's' : ''} (case non cochée)` : '',
        a.doubles ? `<b>${a.doubles}</b> adresse${a.doubles > 1 ? 's' : ''} en double` : '',
        a.invalid ? `<b>${a.invalid}</b> adresse${a.invalid > 1 ? 's' : ''} mal écrite${a.invalid > 1 ? 's' : ''}` : '',
        a.noEmail ? `<b>${a.noEmail}</b> client${a.noEmail > 1 ? 's' : ''} sans e-mail` : '',
        a.excluded ? `<b>${a.excluded}</b> retiré${a.excluded > 1 ? 's' : ''} par vous` : '',
        a.aside ? `<b>${a.aside}</b> retiré${a.aside > 1 ? 's' : ''} d’une campagne précédente (pour de bon : « remettre » sur sa fiche client)` : '',
      ]
        .filter(Boolean)
        .join(' · ') || 'personne.'}</p>
<details class="addbox"><summary class="btn small ghost">${ico('users')} Voir la liste (${a.rows.length})</summary><form method="post" action="${href}/retirer" data-stay><table><thead><tr><th>Client</th><th class="hide-s">E-mail</th><th></th></tr></thead><tbody>${a.rows
        .map(
          (x) =>
            `<tr${x.excluded ? ' style="opacity:.5"' : ''}><td><a href="/atelier/clients/${x.id}"><b>${esc(name(x))}</b></a>${x.pro ? ' <span class="tag tag--pro">pro</span>' : ''}<small class="hide-l">${esc(x.email)}</small></td><td class="hide-s">${esc(x.email)}</td><td class="n">${x.excluded ? `<button class="ghost small" formaction="${href}/remettre" name="client" value="${x.id}">Remettre</button>` : `<button class="ghost small" name="client" value="${x.id}">Retirer</button>`}</td></tr>`
        )
        .join('')}</tbody></table></form></details></section>`
    : '';
  const launch = draft
    ? `<section class="card" id="envoi"><h2>${ico('send')} 3 · Essai, puis lancement</h2>
<form method="post" action="${href}/essai" class="inline"><p class="dim" style="margin:0 0 10px">L’e-mail tel que vos clients le recevront (avec votre prénom), envoyé à ${esc(shopMails(env).join(', '))}. Obligatoire avant le lancement, et après chaque modification.</p><button class="ghost">${ico('mail')} M’envoyer un essai</button>${c.tested ? ` <span class="tag tag--ok">essai envoyé le ${esc(dateOf(c.tested))}</span>` : ''}</form>
<form method="post" action="${href}/lancer" style="margin-top:18px"><div class="checks"><label><input type="checkbox" name="confirme" value="1" required> J’ai relu l’essai : je lance l’envoi à ${a.count} client${a.count > 1 ? 's' : ''}</label></div>
<button${c.tested && a.count ? '' : ' disabled'}>${ico('send')} Lancer la campagne</button>${c.tested ? '' : ' <span class="tag tag--warn">envoyez-vous d’abord un essai</span>'}<p class="hint">Lancer ne fait partir aucun e-mail : chaque jour, l’appli prépare le lot du jour (${c.per_day} clients au plus). Vous le relisez, vous retirez qui vous voulez (le suivant prend sa place), vous validez ; ensuite seulement, il part, réparti au hasard sur toute la journée de ${CR.from} h à ${CR.to} h. Pause possible à tout moment.</p></form>
<form method="post" action="${href}/supprimer" style="margin-top:14px" onsubmit="return confirm('Supprimer ce brouillon ?')"><button class="ghost small">${ico('trash')} Supprimer ce brouillon</button></form></section>`
    : '';
  const done = n.envoye + n.erreur + n.desinscrit + n.annule;
  const stateOf = (x) => ({ envoye: ['envoyé', 'tag--ok'], envoi: ['en cours', 'tag--new'], valide: ['validé', 'tag--gold'], attente: ['à venir', 'tag--off'], erreur: ['erreur', 'tag--err'], desinscrit: ['désinscrit', 'tag--off'], annule: ['retiré', 'tag--off'] })[x.status] || [x.status, 'tag--off'];
  const who = (x) => `<a href="/atelier/clients/${x.client_id}"><b>${esc(name(x))}</b></a><small>${esc(x.email)}</small>`;
  const takeOff = (x) => `<button class="ghost small" name="client" value="${x.client_id}">Retirer</button>`;
  // the day's batch: read, someone taken off (the next one comes in), approved; nothing leaves before
  const bt = r.batch;
  const lot =
    bt && !ended
      ? `<section class="card" id="lot"><h2>${ico('check')} Le lot du jour</h2>
${bt.valide ? `<p class="msg msg--ok">${ico('check')} ${bt.valide} e-mail${bt.valide > 1 ? 's' : ''} validé${bt.valide > 1 ? 's' : ''} : ${c.status === 'pause' ? 'en pause, ils partiront à la reprise' : `ils partent un à un, répartis au hasard jusqu’à ${CR.to} h`}.</p>` : ''}
${
  bt.rows.length
    ? `<p class="dim" style="margin:0 0 10px">Les <b>${bt.rows.length}</b> prochains clients de la liste. Retirez ceux à qui vous ne voulez pas l’envoyer (pour de bon : ni cette campagne ni les suivantes) : la ligne s’en va sans que la page bouge, le suivant de la liste arrive en bas. <b>Rien ne part tant que vous n’avez pas validé.</b></p>
<form method="post" action="${href}/retirer" data-stay><input type="hidden" name="retour" value="lot"><table><thead><tr><th>Client</th><th class="n"></th></tr></thead><tbody>${bt.rows.map((x) => `<tr><td>${who(x)}${x.ctype === 'pro' ? ' <span class="tag tag--pro">pro</span>' : ''}</td><td class="n">${takeOff(x)}</td></tr>`).join('')}</tbody></table></form>
<form method="post" action="${href}/valider" style="margin-top:14px">${bt.rows.map((x) => `<input type="hidden" name="ids" value="${x.client_id}">`).join('')}<button>${ico('send')} Valider ces ${bt.rows.length} envoi${bt.rows.length > 1 ? 's' : ''}</button></form>`
    : bt.valide
      ? ''
      : `<p class="empty">${n.attente ? `Plafond du jour atteint (${c.per_day} e-mails) : le prochain lot sera prêt demain matin, une notification vous le dira.` : 'Plus personne en attente.'}</p>`
}
${bt.approved.length ? `<details class="addbox"><summary class="btn small ghost">Voir les ${bt.valide} validés</summary><form method="post" action="${href}/retirer" data-stay><input type="hidden" name="retour" value="lot"><table><tbody>${bt.approved.map((x) => `<tr><td>${who(x)}</td><td class="n">${takeOff(x)}</td></tr>`).join('')}</tbody></table></form></details>` : ''}</section>`
      : '';
  const progress = !draft
    ? `<section class="card" id="suivi"><h2>${ico('chart')} Envoi</h2>
${c.status === 'pause' && c.last_error ? `<p class="msg msg--err">Mise en pause toute seule : le service d’e-mails a refusé plusieurs envois (${esc(c.last_error.slice(0, 160))}). Avec Resend gratuit, c’est souvent la limite de 100 e-mails par jour : reprenez demain, ou baissez le nombre par jour.</p>` : c.last_error ? `<p class="msg msg--warn">Dernier envoi refusé, réessayé au prochain passage : ${esc(c.last_error.slice(0, 160))}</p>` : ''}
<div class="figs"><div class="fig"><b>${n.envoye}</b><span>envoyé${n.envoye > 1 ? 's' : ''} sur ${n.total}</span></div><div class="fig"><b>${n.attente + n.valide}</b><span>à venir${n.attente ? ` · ${esc(campaignPace(n.attente + n.valide, c.per_day, r.today, now))}` : ''}</span></div><a class="fig" href="${href}?voir=clic#qui"><b>${r.clicked}</b><span>ont cliqué${n.envoye ? ` · ${Math.round((r.clicked / n.envoye) * 100)} % des envoyés` : ''}</span></a><div class="fig"><b>${r.gifts.used}</b><span>carte${r.gifts.used > 1 ? 's' : ''} utilisée${r.gifts.used > 1 ? 's' : ''}${r.gifts.spent ? ` · ${eur(r.gifts.spent)}` : ''}</span></div><div class="fig"><b>${r.off}</b><span>désinscription${r.off > 1 ? 's' : ''}</span></div></div>
<div class="bar" style="margin:0 0 14px"><i style="width:${n.total ? Math.round((done / n.total) * 100) : 0}%"></i></div>
<p class="dim" style="margin:0 0 12px">${c.status === 'en cours' ? `En cours : chaque jour, le lot du jour (${c.per_day} au plus) attend votre validation, puis part réparti au hasard de ${CR.from} h à ${CR.to} h (${r.today} envoyé${r.today > 1 ? 's' : ''} aujourd’hui).` : c.status === 'pause' ? 'En pause : rien ne part tant que vous ne reprenez pas.' : c.status === 'terminee' ? `Terminée le ${esc(dateOf(c.done))}.` : `Arrêtée le ${esc(dateOf(c.done))} : ce qui n’était pas parti est annulé.`}${n.erreur ? ` ${n.erreur} e-mail${n.erreur > 1 ? 's' : ''} en erreur.` : ''}</p>
<div class="btns">${c.status === 'en cours' ? `<form method="post" action="${href}/pause" class="inline"><button class="ghost">Mettre en pause</button></form>` : ''}${c.status === 'pause' ? `<form method="post" action="${href}/reprendre" class="inline"><button>${ico('send')} Reprendre</button></form>` : ''}${n.erreur && c.status !== 'arretee' ? `<form method="post" action="${href}/erreurs" class="inline"><button class="ghost">Remettre les ${n.erreur} en erreur dans la liste</button></form>` : ''}${!ended ? `<form method="post" action="${href}/arreter" class="inline" onsubmit="return confirm('Arrêter pour de bon ? Les e-mails pas encore partis sont annulés.')"><button class="ghost">Arrêter la campagne</button></form>` : ''}<a class="btn ghost" href="${href}/apercu" target="_blank" rel="noopener">${ico('eye')} Voir l’e-mail</a></div></section>`
    : '';
  // « Qui a reçu l'e-mail »: a snapshot, by state, with a search; live (the page redraws itself)
  const L = r.list;
  const chip = (k, label, count, col) => `<a href="${href}?${new URLSearchParams({ voir: k, ...(L.q ? { q: L.q } : {}) })}#qui"${k === L.show ? ' aria-current="page"' : ''} style="--c:${col}"><i></i>${esc(label)} <b>${count}</b></a>`;
  const listHtml = !draft
    ? `<section class="card" id="qui"><h2>${ico('users')} Qui a reçu l’e-mail <span class="live" data-live-label style="margin-left:auto"><i></i><span>En direct</span></span></h2>
<nav class="chips chips--scroll" aria-label="Filtrer les envois">${chip('envoye', 'Envoyés', n.envoye + n.envoi, 'var(--ok)')}${chip('clic', 'Ont cliqué', r.clicked, '#f472b6')}${chip('sansclic', 'Pas encore cliqué', Math.max(0, n.envoye - r.clicked), 'var(--dim)')}${chip('valide', 'Validés', n.valide, 'var(--gold)')}${chip('attente', 'À venir', n.attente, 'var(--dim)')}${chip('utilisees', 'Cartes utilisées', r.gifts.used, 'var(--gold-2)')}${n.erreur ? chip('erreur', 'Erreurs', n.erreur, 'var(--err)') : ''}${n.desinscrit ? chip('desinscrit', 'Désinscrits', n.desinscrit, 'var(--dim)') : ''}${n.annule ? chip('annule', 'Retirés', n.annule, 'var(--dim)') : ''}${chip('tous', 'Tous', n.total, 'var(--blue)')}</nav>
<p class="hint" style="margin:-4px 0 10px">« A cliqué » : le client a touché « Réserver en ligne », « Demander un devis » ou « Voir ma carte en 3D » dans son e-mail. L’ouverture seule n’est pas suivie (pas de pixel espion, CNIL ; et les iPhone ouvrent tout seuls les e-mails).</p>
<form class="search" method="get" action="${href}" style="margin:0 0 12px"><input type="hidden" name="voir" value="${esc(L.show)}"><input name="q" type="search" value="${esc(L.q)}" placeholder="Nom ou e-mail" aria-label="Rechercher un client"><button class="small">Rechercher</button></form>
${
  L.rows.length
    ? `<form method="post" action="${href}/remettre" data-stay><input type="hidden" name="retour" value="qui"><table><thead><tr><th>Client</th><th class="hide-s">Carte cadeau</th><th class="n">Quand</th></tr></thead><tbody>${L.rows
        .map((x) => {
          const st = stateOf(x);
          const used = x.gift && x.gift_amount && x.balance < x.gift_amount - 0.001;
          const CLICK = { reserver: 'Réserver', devis: 'Devis', carte: 'Voir ma carte' };
          const clicked = x.clicked ? `<small style="color:#f472b6">👆 a cliqué : ${esc(String(x.clicks || '').split(',').filter(Boolean).map((k) => CLICK[k] || k).join(', '))} · ${esc(`${dateOf(x.clicked)} ${hour(paris(x.clicked).time)}`)}${x.clicks_n > 1 ? ` · ${x.clicks_n} clics` : ''}</small>` : '';
          return `<tr><td>${who(x)} <span class="tag ${st[1]}">${esc(st[0])}</span>${clicked}${x.error ? `<small>${esc(x.error)}</small>` : ''}${x.status === 'annule' && !ended ? ` <button class="ghost small" name="client" value="${x.client_id}">Remettre</button>` : ''}</td><td class="hide-s">${x.gift ? `<span class="code">${esc(x.gift)}</span>${used ? ` <span class="tag tag--gold">utilisée · ${eur(x.gift_amount - x.balance)}</span>` : ''}` : '—'}</td><td class="n">${esc(x.at && x.status !== 'attente' ? `${dateOf(x.at)} ${hour(paris(x.at).time)}` : '')}</td></tr>`;
        })
        .join('')}</tbody></table></form>${L.rows.length >= 1000 ? '<p class="hint">Les 1 000 premiers : affinez avec la recherche.</p>' : ''}`
    : `<p class="empty">${L.q ? 'Personne ne correspond à cette recherche.' : L.show === 'envoye' ? 'Aucun e-mail parti pour l’instant : validez le lot du jour, il part ensuite au fil de la journée.' : L.show === 'clic' ? 'Personne n’a encore cliqué sur un bouton de l’e-mail.' : 'Personne dans cette liste.'}</p>`
}</section>`
    : '';
  // the e-mail to one person at once (1 December 2026): out of the day's batch, its card made
  const nowCard = !draft && !ended
    ? `<form class="card" method="post" action="${href}/maintenant" id="maintenant"><h2>${ico('send')} Envoyer tout de suite à quelqu’un</h2><p class="dim" style="margin:-6px 0 12px">L’e-mail part maintenant, sans attendre le lot du jour, avec sa carte cadeau${c.gift ? ` de ${eur(c.gift)}` : ''} à son nom. Un client du fichier : son adresse suffit. Sinon, son prénom (il est ajouté au fichier).</p>
<label for="cn-email">Adresse e-mail</label><input id="cn-email" name="email" type="email" inputmode="email" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(url.searchParams.get('email') || '')}" placeholder="client@exemple.fr" required>
<div class="row"><div><label for="cn-prenom">Prénom (si pas encore client)</label><input id="cn-prenom" name="prenom" autocomplete="off" value="${esc(url.searchParams.get('prenom') || '')}"></div><div><label for="cn-nom">Nom</label><input id="cn-nom" name="nom" autocomplete="off" value="${esc(url.searchParams.get('nom') || '')}"></div></div>
<div class="btns"><button data-confirm="Envoyer l’e-mail de la campagne maintenant à cette adresse ?">${ico('send')} Envoyer maintenant</button><a class="btn ghost" href="${href}/apercu" target="_blank" rel="noopener">${ico('eye')} Voir l’e-mail</a></div></form>`
    : '';
  const body = `<a class="crumb" href="/atelier/campagnes">${ico('back')} Campagnes</a>
<div class="qhead"><h1>${esc(c.name)}</h1>${campTag(c)}</div>
${lot}${progress}${nowCard}${listHtml}${ended ? '' : form}${audienceHtml}${launch}`;
  return page(c.name, '/atelier/campagnes', body, url, { now, refresh: !draft });
}

/** the e-mail as a client gets it (the first one of the list, its card as it will be made) */
async function campaignPreview(env, id, now) {
  const r = await db(env, 'campaign/get', { id, now });
  const c = r.campaign;
  if (!c) return back('/atelier/campagnes', { err: 'Campagne introuvable.' });
  const x = r.audience?.rows.find((y) => !y.excluded) || { first: 'Prénom', last: 'Nom', email: 'client@exemple.fr', id: 0 };
  const m = campaignMail(env, c, { clientId: x.id, email: x.email, first: x.first, last: x.last, token: 'apercu', gift: sampleGift(env, c, [niceName(x.first), niceName(x.last)].filter(Boolean).join(' ')) });
  return mailPreview(m, x.email);
}

async function campaignPost(req, env, id, what, now) {
  const f = await req.formData();
  const g = (k) => String(f.get(k) ?? '').trim();
  const href = campHref(id);
  if (what === 'enregistrer') {
    const fields = { name: g('name'), subject: g('subject'), title: g('title'), text: String(f.get('text') || ''), outro: String(f.get('outro') || ''), code: g('code'), gift: Number(g('gift').replace(/\s/g, '').replace(',', '.')) || 0, look: g('look'), giftUntilDate: g('until'), perDay: Number(g('perDay')) || 60, pros: !!f.get('pros') };
    const r = await db(env, 'campaign/save', { id, fields, now });
    return back(`${href}#message`, r.ok ? { ok: r.retest ? 'Enregistré. Le message a changé : renvoyez-vous un essai avant de lancer.' : 'Enregistré.' } : { err: r.error });
  }
  if (what === 'essai') {
    const r = await db(env, 'campaign/get', { id, now });
    const c = r.campaign;
    if (!c) return back('/atelier/campagnes', { err: 'Campagne introuvable.' });
    const to = shopMails(env);
    if (!to.length || !env.RESEND_API_KEY) return back(`${href}#envoi`, { err: 'Envoi d’e-mail non configuré.' });
    const [first, ...rest] = String(B.owner || '').split(' ');
    const m = { ...campaignMail(env, c, { clientId: 0, email: to[0], first, last: rest.join(' '), token: '', gift: sampleGift(env, c, [niceName(first), niceName(rest.join(' '))].filter(Boolean).join(' ')) }, { test: true }), to };
    const ok = await sendCampaignBatch(env, [m])
      .then((o) => o.ok.length > 0)
      .catch((err) => (console.error('[campagne] essai', err.message), false));
    if (ok) await db(env, 'campaign/tested', { id, now });
    return back(`${href}#envoi`, ok ? { ok: `Essai envoyé à ${to.join(', ')} : regardez-le sur votre téléphone, puis lancez.` } : { err: 'L’essai n’est pas parti : réessayez dans un instant.' });
  }
  if (what === 'lancer') {
    if (!f.get('confirme')) return back(`${href}#envoi`, { err: 'Cochez la case pour confirmer le lancement.' });
    const r = await db(env, 'campaign/launch', { id, now });
    return back(`${href}#lot`, r.ok ? { ok: `Campagne lancée pour ${r.n} client${r.n > 1 ? 's' : ''}. Voici le lot du jour : relisez-le, retirez qui vous voulez, puis validez. Rien ne part avant.` } : { err: r.error });
  }
  if (what === 'retirer' || what === 'remettre') {
    const r = await db(env, 'campaign/exclude', { id, clientId: Number(g('client')), on: what === 'retirer', now });
    const to = { lot: '#lot', qui: '#qui' }[g('retour')] || '#destinataires';
    return back(`${href}${to}`, r.ok ? { ok: what === 'retirer' ? (to === '#lot' ? 'Retiré pour de bon (ni cette campagne ni les suivantes) : le suivant de la liste arrive en bas.' : 'Client retiré de cette campagne et des suivantes.') : 'Client remis dans la campagne (et les suivantes).' } : { err: r.error });
  }
  // the day's batch approved: exactly the clients shown
  if (what === 'valider') {
    const r = await db(env, 'campaign/approve', { id, ids: f.getAll('ids').map(Number), now });
    return back(`${href}#lot`, r.ok ? { ok: `${r.n} envoi${r.n > 1 ? 's' : ''} validé${r.n > 1 ? 's' : ''} : ils partent un à un, répartis au hasard jusqu’à ${CR.to} h.` } : { err: r.error });
  }
  // the e-mail to one person at once (« Envoyer tout de suite »)
  if (what === 'maintenant') {
    const who = { email: g('email'), first: g('prenom'), last: g('nom') };
    const r = await campaignSendNow(env, id, who, now).catch((err) => (console.error('[campagne] maintenant', err.message), { error: 'L’e-mail n’est pas parti : réessayez dans un instant.' }));
    if (r.ok) return back(`${href}#maintenant`, { ok: `E-mail de la campagne envoyé à ${r.first ? `${r.first} (${r.to})` : r.to}, avec sa carte cadeau.` });
    return back(`${href}#maintenant`, { err: r.error, email: who.email, prenom: who.first, nom: who.last });
  }
  if (what === 'pause' || what === 'reprendre' || what === 'arreter') {
    const r = await db(env, 'campaign/state', { id, status: { pause: 'pause', reprendre: 'en cours', arreter: 'arretee' }[what], now });
    return back(href, r.ok ? { ok: { pause: 'Campagne en pause : plus rien ne part.', reprendre: 'C’est reparti : les e-mails partent au prochain passage.', arreter: 'Campagne arrêtée.' }[what] } : { err: r.error });
  }
  if (what === 'erreurs') {
    const r = await db(env, 'campaign/retry', { id, now });
    return back(href, r.ok ? { ok: `${r.n} e-mail${r.n > 1 ? 's' : ''} remis dans la file.` } : { err: r.error });
  }
  if (what === 'supprimer') {
    const r = await db(env, 'campaign/delete', { id, now });
    return back(r.ok ? '/atelier/campagnes' : href, r.ok ? { ok: 'Brouillon supprimé.' } : { err: r.error });
  }
  return back(href, {});
}

// ---------------------------------------------------------------- « Ma société » (booking/gestion-page.js)
const LASTDAY = lastDayPages({ page, esc, eur, ico, back, paris, dayLabel, hour });
const GESTION = gestionPages({ page, esc, eur, ico, back, paris, dayLabel, hour, name, cap, csvText, atelierFetch, b64, agenda, bookingHref, kindNames });
