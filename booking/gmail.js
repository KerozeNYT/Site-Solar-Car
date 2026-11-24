/**
 * The workshop's Gmail, read by the workshop's space (docs/ATELIER.md, « Devis » tab): the replies
 * written to a client straight from Gmail, and the client's answers, are brought into the quote's
 * discussion, and the status follows (« Devis envoyé » at the first reply sent from Gmail).
 *
 *   POST /atelier/gmail/connexion   opens Google's consent page (gmail.readonly, offline)
 *   GET  /atelier/gmail/retour      Google's answer: the refresh token is kept (state signed)
 *   POST /atelier/gmail/sync        reads Gmail now (button « Actualiser »)
 *   POST /atelier/gmail/deconnexion forgets the token
 *   and on each page of the space (at most once a minute), and with the daily e-mails' cron.
 *
 * Only the e-mails exchanged with the e-mail address of a client whose quote is open are read:
 * « in:sent to:<client> » (written from Gmail) and « from:<client> » (the client's answers), after
 * the date of the request. Each one comes into the discussion once (its Message-ID).
 *
 * Environment: GOOGLE_OAUTH_CLIENT_ID, GOOGLE_OAUTH_CLIENT_SECRET (secrets, the OAuth client of the
 * Google Cloud project, also used by the Google profile robot), redirect URI
 * https://atelier.solarcar37.fr/atelier/gmail/retour; ATELIER_SECRET signs the consent's state.
 */
import { db } from './store.js';
import { notify } from './push.js';

const SCOPE = 'https://www.googleapis.com/auth/gmail.readonly';
const AUTH = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN = 'https://oauth2.googleapis.com/token';
const API = 'https://gmail.googleapis.com/gmail/v1/users/me';
const enc = new TextEncoder();

export const gmailReady = (env) => !!(env.GOOGLE_OAUTH_CLIENT_ID && env.GOOGLE_OAUTH_CLIENT_SECRET && env.ATELIER_SECRET && env.ATELIER);
const redirectUri = (url) => `${url.origin}/atelier/gmail/retour`;

async function sign(env, text) {
  const k = await crypto.subtle.importKey('raw', enc.encode(env.ATELIER_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(text)))].map((b) => b.toString(16).padStart(2, '0')).join('');
}
function same(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

/** the consent page of Google; the state is signed and valid 20 minutes */
export async function consentUrl(env, url, now) {
  const state = `${now}.${await sign(env, `gmail:${now}`)}`;
  return `${AUTH}?${new URLSearchParams({ client_id: env.GOOGLE_OAUTH_CLIENT_ID, redirect_uri: redirectUri(url), response_type: 'code', scope: SCOPE, access_type: 'offline', prompt: 'consent', include_granted_scopes: 'true', state })}`;
}

async function token(env, form) {
  const res = await fetch(TOKEN, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: env.GOOGLE_OAUTH_CLIENT_ID, client_secret: env.GOOGLE_OAUTH_CLIENT_SECRET, ...form }) });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) {
    const e = new Error(`Google a refusé la connexion (${j.error || res.status})`);
    e.revoked = j.error === 'invalid_grant';
    throw e;
  }
  return j;
}
async function gget(access, path) {
  const res = await fetch(`${API}${path}`, { headers: { authorization: `Bearer ${access}` } });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Gmail ${res.status} ${j.error?.message || ''}`.trim());
  return j;
}

/** GET /atelier/gmail/retour: the code exchanged for a refresh token, kept in the workshop's
 *  database; returns { ok, email } or { ok: false, error } */
export async function callback(env, url, now) {
  const [t, s] = String(url.searchParams.get('state') || '').split('.');
  if (!/^\d{13}$/.test(t || '') || now - Number(t) > 20 * 60000 || !same(s || '', await sign(env, `gmail:${t}`))) return { ok: false, error: 'Lien expiré : recommencez depuis l’onglet Devis.' };
  if (url.searchParams.get('error')) return { ok: false, error: 'Connexion annulée sur la page de Google.' };
  const j = await token(env, { grant_type: 'authorization_code', code: url.searchParams.get('code') || '', redirect_uri: redirectUri(url) }).catch((err) => ({ error: err.message }));
  if (j.error) return { ok: false, error: j.error };
  if (!j.refresh_token) return { ok: false, error: 'Google n’a pas donné d’accès durable : recommencez (il faut accepter toutes les autorisations).' };
  if (!String(j.scope || SCOPE).includes(SCOPE)) return { ok: false, error: 'Autorisation incomplète : cochez l’accès à Gmail sur la page de Google, puis recommencez.' };
  const profile = await gget(j.access_token, '/profile').catch(() => ({}));
  await db(env, 'setting/set', { key: 'gmail', value: { refresh: j.refresh_token, email: profile.emailAddress || '', at: now, lastSync: 0, error: '' } });
  return { ok: true, email: profile.emailAddress || '' };
}

/** the state shown in the space: { connected, email, lastSync, error } (never the token) */
export async function gmailState(env) {
  const g = (await db(env, 'setting/get', { key: 'gmail' })).value;
  return g?.refresh ? { connected: true, email: g.email, lastSync: g.lastSync || 0, error: g.error || '' } : { connected: false };
}
export const disconnect = (env) => db(env, 'setting/set', { key: 'gmail', value: null });

const b64 = (s) => {
  const bin = atob(String(s || '').replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
};
const header = (m, name) => (m.payload?.headers || []).find((h) => h.name.toLowerCase() === name)?.value || '';
/** the text of an e-mail: its text part (else its HTML without tags), without the quoted earlier
 *  messages */
export function textOf(m) {
  let plain = '';
  let html = '';
  (function walk(p) {
    if (!p) return;
    if (p.mimeType === 'text/plain' && p.body?.data && !plain) plain = b64(p.body.data);
    else if (p.mimeType === 'text/html' && p.body?.data && !html) html = b64(p.body.data);
    for (const c of p.parts || []) walk(c);
  })(m.payload);
  let t = plain || html.replace(/<(br|\/p|\/div)[^>]*>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
  if (!t) t = m.snippet || '';
  t = t.replace(/\r\n?/g, '\n');
  // the earlier messages quoted under the reply
  const cut = t.search(/\n[^\n]*(Le .{3,120}a écrit\s*:|On .{3,120}wrote:|-----\s*Original Message|De\s*:.{3,200}\nEnvoyé\s*:)/i);
  if (cut > 0) t = t.slice(0, cut);
  return t
    .split('\n')
    .filter((l) => !/^\s*>/.test(l))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, 10000);
}

/**
 * Reads Gmail for the open quotes (at most once a minute unless `force`): the new e-mails go into
 * their discussion. Cloudflare allows a page about fifty calls in all (Gmail, the database, the
 * pushes): one search for twelve clients at a time (« from:(a OR b …) »), and at most 10 e-mails
 * opened a time; the rest on the next visit. Every e-mail opened is remembered (its Gmail id),
 * never opened again.
 * Returns { imported, checked, more } or { off } / { skipped } / { error }.
 */
const MAX_OPEN = 10;
const GROUP = 12;
export async function gmailSync(env, now = Date.now(), { force = false, maxOpen = MAX_OPEN, staleAfter = 60000 } = {}) {
  if (!gmailReady(env)) return { off: true };
  const g = (await db(env, 'setting/get', { key: 'gmail' })).value;
  if (!g?.refresh) return { off: true };
  if (!force && g.lastSync && now - g.lastSync < staleAfter) return { skipped: true };
  await db(env, 'setting/set', { key: 'gmail', value: { ...g, lastSync: now } });
  const seen = new Set(Array.isArray(g.seen) ? g.seen : []);
  try {
    // the access token kept for its hour (one call to Google less each minute)
    let access = g.access && g.accessUntil > now + 60000 ? g.access : '';
    if (!access) {
      const t = await token(env, { grant_type: 'refresh_token', refresh_token: g.refresh });
      access = t.access_token;
      g.access = access;
      g.accessUntil = now + (Number(t.expires_in) || 3600) * 1000;
    }
    const { requests } = await db(env, 'gmail/open', { now });
    // the clients (an address, its open quotes, the latest first)
    const byEmail = new Map();
    for (const r of requests) {
      const e = String(r.email || '').toLowerCase();
      if (!/^[^\s()"<>,;:]+@[^\s()"<>,;:]+$/.test(e)) continue;
      if (!byEmail.has(e)) byEmail.set(e, []);
      byEmail.get(e).push(r);
    }
    for (const rs of byEmail.values()) rs.sort((x, y) => y.at - x.at);
    const known = new Set(requests.flatMap((r) => r.known || []));
    // an e-mail of a client: to its latest quote asked before it (else its first one)
    const quoteOf = (email, at) => {
      const rs = byEmail.get(email) || [];
      return rs.find((r) => r.at - 60000 <= at) || rs.at(-1);
    };
    const emails = [...byEmail.keys()];
    const items = [];
    let opened = 0;
    let more = false;
    groups: for (let i = 0; i < emails.length; i += GROUP) {
      const group = emails.slice(i, i + GROUP);
      const after = Math.floor((Math.min(...group.flatMap((e) => byEmail.get(e).map((r) => r.at))) - 60000) / 1000);
      const who = group.length > 1 ? `(${group.join(' OR ')})` : group[0];
      for (const [dir, q] of [
        ['out', `in:sent to:${who} after:${after}`],
        ['in', `from:${who} after:${after}`],
      ]) {
        const list = await gget(access, `/messages?${new URLSearchParams({ q, maxResults: '40' })}`);
        for (const { id } of list.messages || []) {
          if (known.has(`gmail:${id}`) || seen.has(id)) continue;
          if (opened >= maxOpen) {
            more = true;
            break groups;
          }
          opened++;
          seen.add(id);
          const m = await gget(access, `/messages/${encodeURIComponent(id)}?format=full`);
          const msgid = header(m, 'message-id');
          const at = Number(m.internalDate) || now;
          const addrs = (dir === 'in' ? header(m, 'from') : `${header(m, 'to')},${header(m, 'cc')}`).toLowerCase();
          const email = group.find((e) => addrs.includes(e));
          const r = email && !(msgid && known.has(msgid)) ? quoteOf(email, at) : null;
          if (!r) continue;
          known.add(`gmail:${id}`);
          if (msgid) known.add(msgid);
          items.push({ requestId: r.id, dir, gid: id, msgid, at, text: textOf(m) });
        }
      }
    }
    const res = items.length ? await db(env, 'gmail/import', { now, items }) : { imported: 0 };
    // a client's answer found in Gmail: told to the workshop's devices (a few at a time)
    for (const x of (res.incoming || []).slice(0, 2)) await notify(env, { title: `Message de ${x.who}`, body: x.text || '', url: `/atelier/devis/${x.n}`, tag: `devis-${x.n}` }, now);
    await db(env, 'setting/set', { key: 'gmail', value: { ...g, lastSync: more ? now - 50000 : now, error: '', seen: [...seen].slice(-1500) } });
    return { imported: res.imported, checked: requests.length, more };
  } catch (err) {
    console.error('[gmail]', err.message);
    // a revoked access: shown in the space, to connect again; Cloudflare's limit of calls: tried
    // again on the next visit, without alarming anyone
    const limit = /too many subrequests/i.test(err.message);
    // (a refused access token: asked again next time)
    const stale = /^Gmail 401/.test(err.message) ? { access: '', accessUntil: 0 } : {};
    await db(env, 'setting/set', { key: 'gmail', value: err.revoked ? null : { ...g, ...stale, lastSync: now, seen: [...seen].slice(-1500), error: limit || stale.accessUntil === 0 ? '' : err.message.slice(0, 200) } });
    return { error: err.message };
  }
}
