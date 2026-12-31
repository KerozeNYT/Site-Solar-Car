/**
 * The clients' app (www.solarcar37.fr/appli/, docs/APPLI.md), the server's side: the addresses
 * /api/appli/… called by the app. The database's side is booking/appli-store.js.
 *
 *   POST /api/appli/code       { email, signup?: { first, last, phone, cars, news } } → a 6-digit
 *                               code e-mailed (always « ok »: the page never tells whether an
 *                               address has an account)
 *   POST /api/appli/verifier   { email, code, standalone, device } → { token, me, created, how }
 *   GET  /api/appli/moi        (Authorization: Bearer <token>) → { me }
 *   POST /api/appli/profil     { first?, last?, phone?, cars?, prefs? } → { me }
 *   POST /api/appli/installee  { platform } → { me, fresh } (the welcome voucher, once per client)
 *   POST /api/appli/deconnexion
 *   GET  /api/appli/documents, POST /api/appli/documents/vus   « Mes documents » (étape 2)
 *   GET  /api/appli/push, POST /api/appli/push/abonner | desabonner   the notifications (étape 3),
 *   POST /api/appli/push/renouveler | ouverte   (from the service worker, without a session)
 *
 * The phone keeps a random key (its session); the database keeps only its SHA-256.
 */
import { db, monthsAfter, atelierFetch } from './store.js';
import { sendAppCode } from './mail.js';
import { conformity, poseDay, warrantyEnd, groupRows, HEADLIGHT_YEARS } from './rdv-docs.js';
import { abbyPdf, withKeys } from './abby.js';
import { vapidKeys } from './push.js';
import { pushQueue, pushTick, openedId } from './appli-push.js';
import { utcToZoned } from './schedule.js';
import { bookingRules as R } from '../content/booking.js';
import { premier } from './cheque.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const clean = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const list = (s) => (s || '').split(',').map((x) => x.trim()).filter(Boolean);
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const today = (now) => utcToZoned(now, R.timeZone).date;

export function appCors(req, env) {
  const origin = req.headers.get('origin') || '';
  return list(env.ALLOWED_ORIGINS).includes(origin)
    ? { 'access-control-allow-origin': origin, vary: 'origin', 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'content-type, authorization', 'access-control-max-age': '600' }
    : { vary: 'origin' };
}
const json = (data, status, headers) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });

/** the SHA-256 of a session key (what the database keeps) */
export async function sessionHash(token) {
  const t = String(token || '');
  if (!/^[A-Za-z0-9_-]{40,60}$/.test(t)) return '';
  return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`appli:${t}`)));
}
async function codeHash(env, email, code) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(env.ATELIER_SECRET || env.STRIPE_WEBHOOK_SECRET || 'solarcar37')), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`appli:${String(email).toLowerCase()}:${code}`)));
}
const bearer = (req) => (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '').trim();
const newToken = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(33)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const deviceOf = (ua) => (/iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Macintosh|Mac OS X/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'PC Windows' : 'Autre');

async function body(req) {
  try {
    return JSON.parse((await req.text()).slice(0, 8000)) || {};
  } catch {
    return {};
  }
}

/** the client of the app's key, for a booking (booking/worker.js checkout); null if none */
export async function appClientOf(env, token, now) {
  const session = await sessionHash(token);
  if (!session || !env.ATELIER) return null;
  const r = await db(env, 'app/client', { session, now }).catch(() => null);
  return r?.ok ? r.client : null;
}

/** the /api/appli/… requests; undefined for another address */
export async function appApi(req, env, url, now) {
  if (!url.pathname.startsWith('/api/appli/')) return undefined;
  const h = appCors(req, env);
  // a document opened from the app (a signed link: no Origin on a page opened in a new tab)
  if (url.pathname === '/api/appli/doc' && req.method === 'GET') return docFile(req, env, url, h);
  if (!h['access-control-allow-origin']) return json({ ok: false, error: 'Origine refusée' }, 403, h);
  if (!env.ATELIER) return json({ ok: false, error: 'Indisponible pour le moment.' }, 503, h);
  const what = url.pathname.slice('/api/appli/'.length);
  const day = today(now);

  if (what === 'code' && req.method === 'POST') {
    const b = await body(req);
    const email = clean(b.email, 120).toLowerCase();
    if (!EMAIL.test(email)) return json({ ok: false, error: 'Adresse e-mail à vérifier.' }, 400, h);
    const s = b.signup;
    if (s) {
      if (!clean(s.first, 60) || !clean(s.last, 60)) return json({ ok: false, error: 'Prénom et nom à indiquer.' }, 400, h);
      if (String(s.phone || '').replace(/\D/g, '').length < 9) return json({ ok: false, error: 'Numéro de téléphone à vérifier.' }, 400, h);
    }
    const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0');
    const r = await db(env, 'app/code-new', { email, hash: await codeHash(env, email, code), data: s || {}, now });
    if (!r.ok) return json(r, 429, h);
    if (!r.wait) {
      if (!env.RESEND_API_KEY) console.log('[appli] code (sans e-mail)', email, code);
      else await sendAppCode(env, { email, first: r.first || clean(s?.first, 60), code, signup: !!s }).catch((err) => console.error('[appli] code', err.message));
    }
    return json({ ok: true }, 200, h);
  }

  if (what === 'verifier' && req.method === 'POST') {
    const b = await body(req);
    const email = clean(b.email, 120).toLowerCase();
    const code = String(b.code || '').replace(/\D/g, '');
    if (!EMAIL.test(email) || code.length !== 6) return json({ ok: false, error: 'Les 6 chiffres du code, reçus par e-mail.' }, 400, h);
    const token = newToken();
    const r = await db(env, 'app/code-check', { email, hash: await codeHash(env, email, code), session: await sessionHash(token), standalone: !!b.standalone, device: deviceOf(req.headers.get('user-agent') || ''), now, today: day });
    if (!r.ok) return json(r, 400, h);
    return json({ ok: true, token, me: r.me, created: r.created, how: r.how }, 200, h);
  }

  // the service worker of the app (no session there): the phone's new push address, a
  // notification touched
  if (what === 'push/renouveler' && req.method === 'POST') {
    const b = await body(req);
    return json(await db(env, 'app/push-renew', { old: String(b.old || ''), sub: b.sub || {}, now }), 200, h);
  }
  if (what === 'push/ouverte' && req.method === 'POST') {
    const id = await openedId(env, (await body(req)).o);
    if (id) await db(env, 'app/push-opened', { id, now });
    return json({ ok: true }, 200, h);
  }

  // the other addresses: signed in only
  const session = await sessionHash(bearer(req));
  if (!session) return json({ ok: false, error: 'Connectez-vous.', signedOut: true }, 401, h);
  if (what === 'moi' && req.method === 'GET') {
    const r = await db(env, 'app/me', { session, now, today: day });
    return json(r, r.ok ? 200 : 401, h);
  }
  if (what === 'profil' && req.method === 'POST') {
    const b = await body(req);
    const r = await db(env, 'app/profile', { session, profile: b, now, today: day });
    return json(r, r.ok ? 200 : r.signedOut ? 401 : 400, h);
  }
  if (what === 'installee' && req.method === 'POST') {
    const b = await body(req);
    const r = await db(env, 'app/installed', { session, platform: clean(b.platform, 20) || deviceOf(req.headers.get('user-agent') || ''), expires: monthsAfter(now, 6), now, today: day });
    return json(r, r.ok ? 200 : 401, h);
  }
  if (what === 'documents' && req.method === 'GET') {
    const r = await db(env, 'app/docs', { session, now });
    if (!r.ok) return json(r, 401, h);
    return json({ ok: true, ...(await docsOf(env, r, url.origin, now)) }, 200, h);
  }
  if (what === 'documents/vus' && req.method === 'POST') {
    const r = await db(env, 'app/docs-seen', { session, now });
    return json(r, r.ok ? 200 : 401, h);
  }
  // the notifications: the server's public key (to subscribe), this account's phones, its choices
  if (what === 'push' && req.method === 'GET') {
    const r = await db(env, 'app/push-state', { session, now });
    if (!r.ok) return json(r, 401, h);
    return json({ ok: true, key: (await vapidKeys(env)).publicKey, devices: r.devices, prefs: r.prefs }, 200, h);
  }
  if (what === 'push/abonner' && req.method === 'POST') {
    const b = await body(req);
    const r = await db(env, 'app/push-add', { session, sub: b.sub || {}, device: deviceOf(req.headers.get('user-agent') || ''), now });
    if (!r.ok) return json(r, r.signedOut ? 401 : 400, h);
    // a phone newly subscribed: a first notification at once (it shows that all works)
    if (r.fresh) {
      const q = await pushQueue(env, { kind: 'bienvenue', key: `bienvenue:${r.pushId}`, pushIds: [r.pushId], title: 'Notifications activées', body: 'Vous serez prévenu ici la veille de vos rendez-vous, quand votre véhicule est prêt et quand un document arrive dans votre coffre. À bientôt à l’atelier !', url: '#/accueil' }, now).catch(() => ({}));
      if (q.id) await pushTick(env, now, { msg: q.id, limit: 2 });
    }
    return json({ ok: true, devices: r.devices, fresh: r.fresh }, 200, h);
  }
  if (what === 'push/desabonner' && req.method === 'POST') {
    const b = await body(req);
    const r = await db(env, 'app/push-remove', { session, endpoint: String(b.endpoint || ''), now });
    return json(r, r.ok ? 200 : 401, h);
  }
  if (what === 'deconnexion' && req.method === 'POST') {
    await db(env, 'app/logout', { session });
    return json({ ok: true }, 200, h);
  }
  return json({ ok: false, error: 'Adresse inconnue.' }, 404, h);
}

// ------------------------------------------------------------------ « Mes documents » (16 December 2026)
// What the workshop made for the client, in the app: the certificates (tint, lights, headlights
// under a PPF), the check-in signed when the car was dropped off, the invoices validated in Abby,
// the photos before and after. Each file goes through a link signed for DOC_HOURS hours, so a page
// opened in a new tab (the PDF, which carries no key) still reaches it; the owner is checked again
// when the file is asked.

const DOC_HOURS = 6;
const jsonOf = (v, fallback) => {
  try {
    return v ? JSON.parse(v) : fallback;
  } catch {
    return fallback;
  }
};
const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const parisDay = (ms) => utcToZoned(ms, R.timeZone).date;
const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function docSig(env, text) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(env.ATELIER_SECRET || env.STRIPE_WEBHOOK_SECRET || 'solarcar37')), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64url(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`appli-doc:${text}`))).slice(0, 32);
}
const DOC_KINDS = new Set(['certificat', 'feux', 'phares', 'etat', 'facture', 'photo']);
const REF = /^[\w-]{1,120}$/;
/** the link of a file of client `c` (kind, ref), valid DOC_HOURS hours */
async function docLink(env, origin, c, kind, ref, now) {
  const e = Math.ceil((now + DOC_HOURS * 3600000) / 1000);
  const q = new URLSearchParams({ c: String(c), k: kind, r: String(ref), e: String(e) });
  q.set('s', await docSig(env, `${c}.${kind}.${ref}.${e}`));
  return `${origin}/api/appli/doc?${q}`;
}

/** a certificate the client may see: filled in, and its waiver accepted when the law asks for one */
export function certShown(kind, c) {
  if (!c || typeof c !== 'object' || !c.at) return false;
  if (kind === 'phares') return true;
  if (kind === 'feux') return !!c.ackAt;
  if (!Object.values(c.shades || {}).some(Boolean)) return false;
  return conformity(c).ok || !!c.ackAt;
}
/** an invoice the client may see: numbered (validated) in Abby, not cancelled */
const invoiceShown = (a) => !!(a && a.id && a.number && !a.cancelled);
const carOfDoc = (vehicle, plate) => ({ label: String(vehicle || '').trim(), plate: String(plate || '').trim() });
const longFr = (d) => premier(new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${d}T12:00:00Z`)));

/** the documents of the client, shaped for the app: visits (each with its files and photos), the
 *  guarantees still running, and how many are new since the client last looked */
export async function docsOf(env, r, origin, now) {
  const c = r.clientId;
  // (no origin: the list without its links, for the notifications of new documents)
  const link = (kind, ref) => (origin ? docLink(env, origin, c, kind, ref, now) : '');
  const visits = [];
  const guarantees = [];
  const certDocs = async (ref, row, vehicle, plate, date) => {
    const out = [];
    const tint = jsonOf(row.cert, null);
    if (certShown('certificat', tint)) {
      const rows = groupRows(tint).filter((x) => x.on).map((x) => `${x.label} : ${x.text}`);
      const day = poseDay(tint);
      out.push({ kind: 'certificat', title: 'Certificat de pose', what: 'Vitres teintées', sub: rows.join(' · '), date: day, at: Number(tint.at) || 0, badge: 'Garantie à vie', car: carOfDoc(tint.vehicle || vehicle, tint.plate || plate), file: `Certificat de pose - vitres teintées.pdf`, url: await link('certificat', ref) });
      guarantees.push({ kind: 'certificat', title: 'Vitres teintées', text: 'Film et pose garantis à vie', since: day, until: null, car: carOfDoc(tint.vehicle || vehicle, tint.plate || plate) });
    }
    const lights = jsonOf(row.cert_feux, null);
    if (certShown('feux', lights)) out.push({ kind: 'feux', title: 'Certificat de pose', what: 'Feux teintés', sub: `Posés le ${longFr(poseDay(lights))}`, date: poseDay(lights), at: Number(lights.at) || 0, badge: '', car: carOfDoc(lights.vehicle || vehicle, lights.plate || plate), file: 'Certificat de pose - feux teintés.pdf', url: await link('feux', ref) });
    const heads = jsonOf(row.cert_phares, null);
    if (certShown('phares', heads)) {
      const end = warrantyEnd(heads);
      out.push({ kind: 'phares', title: 'Certificat de garantie', what: 'Phares + film PPF', sub: `Film garanti ${HEADLIGHT_YEARS} ans, jusqu’au ${longFr(end)}`, date: poseDay(heads), at: Number(heads.at) || 0, badge: `Garanti ${HEADLIGHT_YEARS} ans`, car: carOfDoc(heads.vehicle || vehicle, heads.plate || plate), file: 'Certificat de garantie - phares.pdf', url: await link('phares', ref) });
      if (end >= parisDay(now)) guarantees.push({ kind: 'phares', title: 'Phares + film PPF', text: `Film garanti jusqu’au ${longFr(end)}`, since: poseDay(heads), until: end, car: carOfDoc(heads.vehicle || vehicle, heads.plate || plate) });
    }
    return out;
  };

  const shots = new Map();
  for (const p of r.photos || []) {
    if (!shots.has(p.session)) shots.set(p.session, { avant: [], apres: [] });
    shots.get(p.session)[p.kind]?.push(p.id);
  }
  for (const b of r.bookings || []) {
    const items = jsonOf(b.items, []).map((i) => String(i?.label || '')).filter(Boolean);
    const docs = b.live ? await certDocs(b.session, b, b.vehicle, '', b.date) : [];
    const ci = b.live ? jsonOf(b.checkin, null) : null;
    if (ci) docs.push({ kind: 'etat', title: 'État des lieux', what: 'Bon de dépôt', sub: 'L’état du véhicule à son arrivée, photos et signature', date: b.date, at: Number(ci.at) || 0, badge: '', car: carOfDoc(ci.vehicle || b.vehicle, ci.plate), file: 'Bon de dépôt.pdf', url: await link('etat', b.session) });
    const inv = jsonOf(b.invoice, null);
    if (invoiceShown(inv)) docs.push({ kind: 'facture', title: `Facture n° ${inv.number}`, what: items.join(' + ') || 'Prestation', sub: '', amount: round2(inv.total), paid: !!inv.paid, date: inv.finalizedAt ? parisDay(inv.finalizedAt) : b.date, at: Number(inv.finalizedAt) || 0, badge: inv.paid ? 'Acquittée' : '', car: carOfDoc(b.vehicle, ''), file: `Facture ${inv.number} - SOLAR CAR 37.pdf`, url: await link('facture', b.session) });
    const ph = shots.get(b.session) || { avant: [], apres: [] };
    const photos = { avant: await Promise.all(ph.avant.slice(0, 12).map((id) => link('photo', id))), apres: await Promise.all(ph.apres.slice(0, 12).map((id) => link('photo', id))) };
    if (!docs.length && !photos.avant.length && !photos.apres.length) continue;
    visits.push({ key: b.session, date: b.date, items, car: carOfDoc(b.vehicle, docs.find((d) => d.car.plate)?.car.plate), docs, photos });
  }
  for (const p of r.papers || []) {
    const docs = await certDocs(`papier-${p.id}`, p, p.vehicle, p.plate, parisDay(p.created));
    if (docs.length) visits.push({ key: `papier-${p.id}`, date: docs[0].date, items: docs.map((d) => d.what), car: carOfDoc(p.vehicle, p.plate), docs, photos: { avant: [], apres: [] } });
  }
  for (const i of r.invoices || []) {
    const a = jsonOf(i.abby, null);
    if (!invoiceShown(a)) continue;
    const d = jsonOf(i.data, {});
    const lines = (d.lines || []).map((l) => String(l?.label || l?.title || '').split('\n')[0].trim()).filter(Boolean);
    const day = a.finalizedAt ? parisDay(a.finalizedAt) : parisDay(i.created);
    visits.push({ key: `facture-${i.id}`, date: day, items: lines.slice(0, 3), car: carOfDoc(d.vehicle, d.plate), docs: [{ kind: 'facture', title: `Facture n° ${a.number}`, what: lines.slice(0, 2).join(' + ') || 'Prestation', sub: '', amount: round2(a.total), paid: !!a.paid, date: day, at: Number(a.finalizedAt) || i.created, badge: a.paid ? 'Acquittée' : '', car: carOfDoc(d.vehicle, d.plate), file: `Facture ${a.number} - SOLAR CAR 37.pdf`, url: await link('facture', `facture-${i.id}`) }], photos: { avant: [], apres: [] } });
  }
  const newest = (x, y) => (x < y ? 1 : x > y ? -1 : 0);
  visits.sort((x, y) => newest(x.date, y.date));
  guarantees.sort((x, y) => newest(x.since, y.since));
  for (const v of visits) for (const d of v.docs) d.fresh = d.at > r.seen;
  const all = visits.flatMap((v) => v.docs);
  return { visits, guarantees, count: all.length, fresh: all.filter((d) => d.fresh).length, seen: r.seen, hours: DOC_HOURS };
}

/** a file through its signed link: checked (signature, time, owner), then made or read */
async function docFile(req, env, url, h) {
  const q = url.searchParams;
  const c = Number(q.get('c')) || 0;
  const kind = q.get('k') || '';
  const ref = q.get('r') || '';
  const e = Number(q.get('e')) || 0;
  const page = (title, text, status) =>
    new Response(`<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#050608;color:#f3efe6;font:16px/1.5 system-ui,sans-serif;text-align:center;padding:24px"><div><p style="color:#e3c27a;letter-spacing:.2em;font-size:12px;text-transform:uppercase">SOLAR CAR 37</p><h1 style="font-size:22px;margin:8px 0">${title}</h1><p style="color:#b9b3a6">${text}</p></div></body></html>`, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', ...h } });
  if (!c || !DOC_KINDS.has(kind) || !REF.test(ref) || !e) return page('Lien incomplet', 'Ouvrez le document depuis l’appli SOLAR CAR.', 400);
  const sig = await docSig(env, `${c}.${kind}.${ref}.${e}`);
  if (sig !== q.get('s')) return page('Lien incorrect', 'Ouvrez le document depuis l’appli SOLAR CAR.', 403);
  if (e * 1000 < Date.now()) return page('Lien expiré', 'Pour votre sécurité, ce lien ne dure que quelques heures : rouvrez le document depuis l’appli SOLAR CAR.', 410);
  const own = await db(env, 'app/doc-owner', { clientId: c, kind, ref }).catch(() => null);
  if (!own?.ok) return page('Document introuvable', 'Ce document n’est plus disponible. Une question ? Appelez l’atelier.', 404);
  const name = q.get('n') || '';
  const headers = (type, filename, cache = 'private, max-age=600') => ({ 'content-type': type, 'cache-control': cache, ...(filename ? { 'content-disposition': `${q.get('dl') ? 'attachment' : 'inline'}; filename*=UTF-8''${encodeURIComponent(filename)}` } : {}), 'x-content-type-options': 'nosniff', ...h, ...(h['access-control-allow-origin'] ? { 'access-control-expose-headers': 'content-disposition' } : {}) });
  if (kind === 'photo') {
    const res = await atelierFetch(env, `rdv/file?id=${Number(ref)}`, { method: 'GET' });
    if (!res.ok) return page('Photo introuvable', 'Cette photo n’est plus disponible.', 404);
    return new Response(res.body, { headers: headers(res.headers.get('content-type') || 'image/jpeg', '', 'private, max-age=21600') });
  }
  if (kind === 'facture') {
    let a = null;
    const solo = /^facture-(\d+)$/.exec(ref);
    if (solo) a = jsonOf((await db(env, 'invoice/get', { id: Number(solo[1]) })).invoice?.abby, null);
    else a = jsonOf((await db(env, 'booking/get', { session: ref })).booking?.invoice, null);
    if (!invoiceShown(a)) return page('Facture introuvable', 'Cette facture n’est plus disponible. Une question ? Appelez l’atelier.', 404);
    const bytes = await abbyPdf(await withKeys(env), a.id).catch(() => null);
    if (!bytes) return page('Facture momentanément indisponible', 'Réessayez dans un instant.', 503);
    return new Response(bytes, { headers: headers('application/pdf', name || `Facture ${a.number} - SOLAR CAR 37.pdf`) });
  }
  const { booking: b } = await db(env, 'booking/get', { session: ref });
  if (!b) return page('Document introuvable', 'Ce document n’est plus disponible.', 404);
  if (kind !== 'etat' && !certShown(kind, jsonOf(b[{ certificat: 'cert', feux: 'cert_feux', phares: 'cert_phares' }[kind]], null))) return page('Document introuvable', 'Ce certificat n’est pas encore prêt.', 404);
  const { rdvPdf } = await import('./atelier.js');
  const bytes = await rdvPdf(env, ref, kind).catch((err) => (console.error('[appli] doc', kind, err.message), null));
  if (!bytes) return page('Document momentanément indisponible', 'Réessayez dans un instant.', 503);
  const names = { certificat: 'Certificat de pose - vitres teintées', feux: 'Certificat de pose - feux teintés', phares: 'Certificat de garantie - phares', etat: 'Bon de dépôt' };
  return new Response(bytes, { headers: headers('application/pdf', name || `${names[kind]} - SOLAR CAR 37.pdf`) });
}
