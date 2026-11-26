/**
 * Abby (abby.fr): the invoicing software of the workshop, a plateforme agréée for electronic
 * invoicing (27 November 2026). Its API (https://api.app-abby.com, a Bearer key made in Abby,
 * Paramètres > Intégrations, formule Plus) makes the quotes and invoices written in the workshop's
 * space; Abby numbers them, keeps them and sends them on to the tax administration's network.
 *
 * The keys of the services the space uses (Abby, Claude) come from the worker's secrets
 * (ABBY_API_KEY, ANTHROPIC_API_KEY) or, pasted in the space (« Connexions »), from its database:
 * never shown again, only their last four characters.
 */
import { db } from './store.js';

export const ABBY_API = 'https://api.app-abby.com';
const KEYS = { abby: 'ABBY_API_KEY', anthropic: 'ANTHROPIC_API_KEY' };
const SETTING = (name) => `cle:${name}`;

// the keys read from the database, for a minute (a server keeps them between requests)
let kept = null;
export const forgetKeys = () => (kept = null);

/** env with the keys pasted in the space where the worker has none (its own secrets first) */
export async function withKeys(env) {
  if (!env?.ATELIER || Object.values(KEYS).every((k) => env[k])) return env;
  if (!kept || kept.at < Date.now() - 60000) {
    const read = await Promise.all(Object.keys(KEYS).map((n) => db(env, 'setting/get', { key: SETTING(n) }).then((r) => r.value?.key || '').catch(() => '')));
    kept = { at: Date.now(), ...Object.fromEntries(Object.keys(KEYS).map((n, i) => [n, read[i]])) };
  }
  const out = Object.create(env);
  for (const [n, k] of Object.entries(KEYS)) if (!env[k] && kept[n]) out[k] = kept[n];
  return out;
}

/** where each key comes from, and its end (never the key): { abby: { from, end, at }, … } */
export async function keysState(env) {
  const out = {};
  for (const [n, k] of Object.entries(KEYS)) {
    if (env[k]) out[n] = { from: 'cloudflare', end: String(env[k]).trim().slice(-4) };
    else {
      const v = await db(env, 'setting/get', { key: SETTING(n) }).then((r) => r.value).catch(() => null);
      out[n] = v?.key ? { from: 'atelier', end: v.key.slice(-4), at: v.at } : null;
    }
  }
  return out;
}

/** a key as pasted, tidied: the spaces and line breaks a copy adds (a phone wraps a long key),
 *  invisible characters, quotes around it, « Bearer » before it, taken away */
export const cleanKey = (key) =>
  String(key || '')
    .replace(/[\s\u200b-\u200d\u2060\ufeff]+/g, '')
    .replace(/^bearer(?=["'«»“”‘’`A-Za-z0-9])/i, '')
    .replace(/^["'«»“”‘’`]+|["'«»“”‘’`]+$/g, '');

/** a key pasted in the space, kept (or taken away with an empty one) */
export async function saveKey(env, name, key, now = Date.now()) {
  if (!KEYS[name]) return { ok: false, error: 'Clé inconnue.' };
  const k = cleanKey(key);
  if (k && k.length < 16) return { ok: false, error: `Cette clé est trop courte (${k.length} caractères) : copiez-la en entier.` };
  if (k && k.length > 8000) return { ok: false, error: 'Ce texte est bien trop long pour une clé : copiez seulement la clé.' };
  if (k && /[^\x21-\x7e]/.test(k)) return { ok: false, error: 'Cette clé contient des caractères inattendus (accents, symboles) : copiez-la à nouveau, depuis Abby.' };
  await db(env, 'setting/set', { key: SETTING(name), value: k ? { key: k, at: now } : null });
  forgetKeys();
  return { ok: true };
}

/** a call to Abby: { ok, status, data } (data: the JSON answered, or the error's message) */
export async function abby(env, method, path, body, { timeout = 20000 } = {}) {
  const key = String(env.ABBY_API_KEY || '').trim();
  if (!key) return { ok: false, status: 0, data: { message: 'Pas de clé Abby.' } };
  const res = await fetch(`${ABBY_API}${path}`, {
    method,
    headers: { authorization: `Bearer ${key}`, accept: 'application/json', ...(body ? { 'content-type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(timeout),
  }).catch((err) => ({ ok: false, status: 0, json: async () => ({ message: err?.name === 'TimeoutError' ? 'Abby ne répond pas.' : 'Abby injoignable.' }) }));
  const data = await res.json().catch(() => null);
  if (!res.ok) console.error('[abby]', method, path, res.status, JSON.stringify(data)?.slice(0, 400));
  return { ok: res.ok, status: res.status, data };
}

/** the account the key opens: its company, its user, where electronic invoicing stands */
export async function abbyMe(env) {
  const r = await abby(env, 'GET', '/v2/company/me');
  if (!r.ok) return { ok: false, status: r.status, error: r.status === 401 || r.status === 403 ? 'Abby refuse cette clé (formule Plus nécessaire, ou clé révoquée).' : r.data?.message || 'Abby n’a pas répondu.' };
  const c = r.data?.company || {};
  const u = r.data?.user || {};
  const e = r.data?.eInvoicing || {};
  return {
    ok: true,
    company: { name: c.commercialName || '', siret: String(c.siret || '').replace(/\s/g, ''), city: c.city || '', test: !!c.isInTestMode },
    user: [u.firstname, u.lastname].filter(Boolean).join(' '),
    einvoicing: { directory: e.directoryLineStatus || null, registration: e.registrationStatus || null, mandate: e.mandatStatus || null },
  };
}
