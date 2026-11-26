/**
 * Google Calendar for the booking server, through a service account (no user sign-in): the
 * calendars are shared with its address (docs/RESERVATION.md). Plain fetch and Web Crypto: runs
 * on Cloudflare Workers and Node 20+.
 *   env.GOOGLE_SERVICE_ACCOUNT: the JSON key of the service account (secret)
 */
import { db } from './store.js';
import { zonedToUtc } from './schedule.js';

const API = 'https://www.googleapis.com/calendar/v3';
const SCOPE = 'https://www.googleapis.com/auth/calendar';

const b64url = (buf) => {
  const bytes = buf instanceof ArrayBuffer ? new Uint8Array(buf) : new TextEncoder().encode(buf);
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

async function signingKey(pem) {
  const der = Uint8Array.from(atob(pem.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '')), (c) => c.charCodeAt(0));
  return crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
}

let cached = null; // { token, exp } (the calendar)
const tokens = {}; // other scopes (the Drive)
let asking = null; // the calendar's token being asked for (several readers at once: one request)
const KEPT = 'google:jeton';

/**
 * An access token for the service account (kept until a minute before it expires). The calendar's
 * one is kept in the workshop's database too: a server just started (they come and go) takes it
 * from there, 20 ms, instead of asking Google again, 200 ms (26 November 2026).
 */
export async function accessToken(env, scope = SCOPE) {
  const kept = scope === SCOPE ? cached : tokens[scope];
  if (kept && kept.exp > Date.now() + 60000) return kept.token;
  if (scope !== SCOPE) return freshToken(env, scope);
  asking ||= (async () => {
    if (env.ATELIER) {
      const saved = await db(env, 'setting/get', { key: KEPT }).then((r) => r.value).catch(() => null);
      if (saved?.token && saved.exp > Date.now() + 120000) return (cached = saved).token;
    }
    const token = await freshToken(env, scope);
    if (env.ATELIER) db(env, 'setting/set', { key: KEPT, value: cached }).catch(() => {});
    return token;
  })().finally(() => (asking = null));
  return asking;
}
async function freshToken(env, scope) {
  const sa = JSON.parse(env.GOOGLE_SERVICE_ACCOUNT);
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = b64url(JSON.stringify({ iss: sa.client_email, scope, aud: sa.token_uri || 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', await signingKey(sa.private_key), new TextEncoder().encode(`${head}.${claim}`));
  const res = await fetch(sa.token_uri || 'https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${claim}.${b64url(sig)}` }),
  });
  if (!res.ok) throw new Error(`google token ${res.status}`);
  const j = await res.json();
  const fresh = { token: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000 };
  if (scope === SCOPE) cached = fresh;
  else tokens[scope] = fresh;
  return fresh.token;
}

/** the service account's address (to share a calendar or a Drive folder with it) */
export const serviceEmail = (env) => {
  try {
    return JSON.parse(env.GOOGLE_SERVICE_ACCOUNT).client_email || '';
  } catch {
    return '';
  }
};

/** the latest files of a Drive folder shared with the service account (the rushes of the
 *  workshop's videos): name, type, date, links, thumbnail */
export async function driveFiles(env, folderId, n = 24) {
  const token = await accessToken(env, 'https://www.googleapis.com/auth/drive.readonly');
  const q = new URLSearchParams({ q: `'${folderId.replace(/'/g, '')}' in parents and trashed = false`, orderBy: 'createdTime desc', pageSize: String(n), fields: 'files(id,name,mimeType,createdTime,thumbnailLink,webViewLink,size)', supportsAllDrives: 'true', includeItemsFromAllDrives: 'true' });
  const res = await fetch(`https://www.googleapis.com/drive/v3/files?${q}`, { headers: { authorization: `Bearer ${token}` } });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j?.error?.message || `drive ${res.status}`);
  return j.files || [];
}

async function call(env, method, path, body) {
  const res = await fetch(API + path, {
    method,
    headers: { authorization: `Bearer ${await accessToken(env)}`, ...(body ? { 'content-type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const j = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new Error(`google ${method} ${path.split('?')[0]} ${res.status} ${j?.error?.message || ''}`);
  if (method !== 'GET') await mirror(env, method, path, j);
  return j;
}

// ---------------------------------------------------------------- the agenda kept in the database
// (booking/calendar-cache.js) Every event written to the workshop's calendar from here — a note, a
// booking, its blocks, a move, a deletion — is written to the copy kept in the database at once,
// so that the pages read from the copy show it straight away.

/** the instants an event covers [start, end] (an all-day event: its days, in the workshop's time) */
export function spanOf(e, timeZone = 'Europe/Paris') {
  const at = (t) => (t?.dateTime ? Date.parse(t.dateTime) : t?.date ? zonedToUtc(t.date, '00:00', timeZone) : NaN);
  const a = at(e?.start);
  const z = at(e?.end);
  return [a, Number.isFinite(z) ? Math.max(a, z) : a];
}
/** the version of an event (Google's etag; else its whole text, folded) */
export function versionOf(e) {
  if (e?.etag) return e.etag;
  let h = 5381;
  const t = JSON.stringify(e);
  for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0;
  return `h${(h >>> 0).toString(36)}`;
}
async function mirror(env, method, path, j) {
  const m = path.match(/^\/calendars\/([^/?]+)\/events(?:\/([^/?]+))?(?:\?|$)/);
  if (!m || !env.ATELIER || !env.CALENDAR_WRITE || env.CAL_CACHE === 'off' || decodeURIComponent(m[1]) !== env.CALENDAR_WRITE) return;
  const id = m[2] ? decodeURIComponent(m[2]) : '';
  if (['quickAdd', 'import', 'watch'].includes(id)) return;
  const now = Date.now();
  const gone = method === 'DELETE' || j?.status === 'cancelled';
  const ev = !gone && j?.id && (j.start?.dateTime || j.start?.date) ? j : null;
  if (!gone && !ev) return;
  const [t0, t1] = ev ? spanOf(ev) : [0, 0];
  await db(env, gone ? 'cal/gone' : 'cal/put', gone ? { id: id || j?.id, now } : { event: ev, t0, t1, etag: versionOf(ev), now }).catch((err) => console.error('[agenda] copie', err.message));
}

/** every event of a calendar between two instants, all the pages of the answer: { items, complete } */
export async function listAllEvents(env, calendar, fromMs, toMs, maxPages = 8) {
  const items = [];
  let token = '';
  let list = null;
  for (let n = 0; n < maxPages; n++) {
    const q = new URLSearchParams({ timeMin: new Date(fromMs).toISOString(), timeMax: new Date(toMs).toISOString(), singleEvents: 'true', orderBy: 'startTime', maxResults: '250', ...(token ? { pageToken: token } : {}) });
    list = await call(env, 'GET', `/calendars/${enc(calendar)}/events?${q}`);
    items.push(...(list?.items || []));
    token = list?.nextPageToken || '';
    if (!token) return { items, complete: true, etag: list?.etag || '' };
  }
  return { items, complete: false, etag: '' };
}

/** busy intervals [[startMs, endMs]] of several calendars between two instants */
export async function busyIntervals(env, calendars, fromMs, toMs) {
  const j = await call(env, 'POST', '/freeBusy', {
    timeMin: new Date(fromMs).toISOString(),
    timeMax: new Date(toMs).toISOString(),
    items: calendars.map((id) => ({ id })),
  });
  const out = [];
  for (const id of calendars) {
    const c = j.calendars?.[id];
    // a calendar the service account cannot see: never offer a slot that might be taken
    if (!c || c.errors?.length) throw new Error(`calendar not readable: ${id.slice(0, 12)}…`);
    for (const b of c.busy || []) out.push([Date.parse(b.start), Date.parse(b.end)]);
  }
  return out;
}

const enc = encodeURIComponent;
export const insertEvent = (env, calendar, event) => call(env, 'POST', `/calendars/${enc(calendar)}/events`, event);
export const patchEvent = (env, calendar, id, event) => call(env, 'PATCH', `/calendars/${enc(calendar)}/events/${enc(id)}`, event);
export const deleteEvent = (env, calendar, id) => call(env, 'DELETE', `/calendars/${enc(calendar)}/events/${enc(id)}`);
export const getEvent = (env, calendar, id) => call(env, 'GET', `/calendars/${enc(calendar)}/events/${enc(id)}`);

/** the slots held while a visitor pays (tagged with a private property) */
export async function heldEvents(env, calendar, fromMs, toMs) {
  const q = new URLSearchParams({ privateExtendedProperty: 'solarcarHold=1', timeMin: new Date(fromMs).toISOString(), timeMax: new Date(toMs).toISOString(), singleEvents: 'true', maxResults: '100' });
  const j = await call(env, 'GET', `/calendars/${enc(calendar)}/events?${q}`);
  return j.items || [];
}

/**
 * A job in the calendar as it is worked: one event per half-day block (8-12, 13-17), the first one
 * carrying the appointment (its session, its payment), the others « suites » pointing to it
 * (suiteOf): 7 h of work take 7 h of the agenda (8-12 and 13-16), the lunch break left free.
 * blocksOf(span): the blocks to write (one for a job within a half-day).
 */
export function blocksOf(span) {
  return span.segments?.length ? span.segments : [[span.start, span.end]];
}
/** the suites of a first block: written after it (same title, colour), held while it is held */
export async function addSuites(env, calendar, first, blocks, body, timeZone) {
  const n = blocks.length;
  for (let k = 1; k < n; k++) {
    const [a, z] = blocks[k];
    await call(env, 'POST', `/calendars/${enc(calendar)}/events`, {
      summary: `${body.summary} (suite ${k + 1}/${n})`,
      description: body.description || '',
      colorId: body.colorId,
      start: { dateTime: new Date(a).toISOString(), timeZone },
      end: { dateTime: new Date(z).toISOString(), timeZone },
      extendedProperties: { private: { suiteOf: first.id, part: `${k + 1}/${n}`, ...(body.hold ? { suiteHold: '1' } : {}) } },
    });
  }
}
/** the suites of a first block (none for a job of one day) */
export async function suitesOf(env, calendar, firstId) {
  if (!firstId) return [];
  const q = new URLSearchParams({ privateExtendedProperty: `suiteOf=${firstId}`, singleEvents: 'true', maxResults: '50' });
  const j = await call(env, 'GET', `/calendars/${enc(calendar)}/events?${q}`).catch(() => ({}));
  return (j.items || []).filter((e) => e.status !== 'cancelled');
}
/** the suites taken away (the appointment cancelled, moved, freed) */
export async function dropSuites(env, calendar, firstId) {
  for (const e of await suitesOf(env, calendar, firstId)) await call(env, 'DELETE', `/calendars/${enc(calendar)}/events/${enc(e.id)}`).catch(() => {});
}
/** the suites following their first block (confirmed: its title and colour, no longer held) */
export async function patchSuites(env, calendar, firstId, { summary, colorId, description }) {
  for (const e of await suitesOf(env, calendar, firstId)) {
    const p = e.extendedProperties?.private || {};
    await call(env, 'PATCH', `/calendars/${enc(calendar)}/events/${enc(e.id)}`, {
      ...(summary ? { summary: `${summary} (suite ${p.part || ''})` } : {}),
      ...(colorId ? { colorId } : {}),
      ...(description != null ? { description } : {}),
      extendedProperties: { private: { suiteOf: firstId, part: p.part || '' } },
    }).catch(() => {});
  }
}

/** the appointments booked online (confirmed holds) between two instants */
export async function bookedEvents(env, calendar, fromMs, toMs) {
  const q = new URLSearchParams({ privateExtendedProperty: 'solarcarHold=0', timeMin: new Date(fromMs).toISOString(), timeMax: new Date(toMs).toISOString(), singleEvents: 'true', maxResults: '100' });
  const j = await call(env, 'GET', `/calendars/${enc(calendar)}/events?${q}`);
  return j.items || [];
}

/** every event of a calendar between two instants, in time order (the workshop's agenda) */
export async function listEvents(env, calendar, fromMs, toMs) {
  const q = new URLSearchParams({ timeMin: new Date(fromMs).toISOString(), timeMax: new Date(toMs).toISOString(), singleEvents: 'true', orderBy: 'startTime', maxResults: '250' });
  const j = await call(env, 'GET', `/calendars/${enc(calendar)}/events?${q}`);
  return j.items || [];
}

/** for tests: forget the cached token */
export const resetToken = () => {
  cached = null;
  asking = null;
  for (const k of Object.keys(tokens)) delete tokens[k];
};
