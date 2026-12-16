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
 *
 * The phone keeps a random key (its session); the database keeps only its SHA-256.
 */
import { db, monthsAfter } from './store.js';
import { sendAppCode } from './mail.js';
import { utcToZoned } from './schedule.js';
import { bookingRules as R } from '../content/booking.js';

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
  if (what === 'deconnexion' && req.method === 'POST') {
    await db(env, 'app/logout', { session });
    return json({ ok: true }, 200, h);
  }
  return json({ ok: false, error: 'Adresse inconnue.' }, 404, h);
}
