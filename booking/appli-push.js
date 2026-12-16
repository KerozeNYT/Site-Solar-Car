/**
 * The notifications of the clients' app (www.solarcar37.fr/appli/, docs/APPLI.md, étape 3, 16
 * December 2026). The same machinery as the workshop's own notifications (booking/push.js: the
 * server's VAPID key, each message encrypted for its phone); the phones, the messages and their
 * queue are in the database (booking/appli-store.js, tables app_push, app_push_msgs, app_push_out).
 *
 *   - automatic, each one switched on or off in the workshop's tab « Appli clients »:
 *       veille   the evening before an appointment (18:00–20:00), its day, time and work
 *       pret     the car ready (« Prêt » in Ma journée), at once
 *       docs     a new certificate, check-in or validated invoice in « Mes documents » (8:00–20:00,
 *                10 minutes after it is made: time to correct it)
 *       bon      a voucher or gift card that ends within 14 days (10:00–12:00)
 *   - by hand from the workshop: a message to every client who accepts the offers, a test to one
 *   - the client's choices in the app (prefs rdv, docs, news) let each kind through or not
 *
 * Sent in small batches (Cloudflare's limit of calls per run): every minute by the server's clock,
 * at once for the urgent ones; nothing between 21:00 and 8:00 but « prêt » and the tests.
 */
import { db } from './store.js';
import { vapidKeys, sendPush } from './push.js';
import { docsOf } from './appli.js';
import { utcToZoned, addDays } from './schedule.js';
import { bookingRules as R } from '../content/booking.js';
import { business as B } from '../content/site.js';

const MIN = 60000;
/** the automatic notifications, all on until the workshop switches one off */
export const AUTO = [
  ['veille', 'Rappel la veille', 'La veille du rendez-vous, entre 18 h et 20 h : le jour, l’heure, la prestation.'],
  ['pret', 'Véhicule prêt', 'Dès que vous passez le rendez-vous à « Prêt » dans Ma journée (avec l’e-mail).'],
  ['docs', 'Nouveau document', 'Un certificat, un état des lieux ou une facture validée arrive dans « Mes documents ».'],
  ['bon', 'Bon d’achat qui expire', 'Deux semaines avant la fin d’un bon d’achat ou d’une carte cadeau non utilisé.'],
];
export async function autoSettings(env) {
  const v = (await db(env, 'setting/get', { key: 'appPush' }).catch(() => ({}))).value || {};
  return Object.fromEntries(AUTO.map(([k]) => [k, v[k] !== false]));
}

const paris = (now) => utcToZoned(now, R.timeZone);
/** daytime in Paris (8:00 to 20:59): the time the clients may be disturbed */
export const daytime = (now) => {
  const h = Number(paris(now).time.slice(0, 2));
  return h >= 8 && h < 21;
};
const where = () => [B.address?.street, B.address?.city].filter(Boolean).join(', ') || '395 rue des Entrepreneurs, Vouvray';

// ------------------------------------------------------------------ « opened »: a signed number
const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function openSig(env, id) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(env.ATELIER_SECRET || env.STRIPE_WEBHOOK_SECRET || 'solarcar37')), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64url(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`appli-push:${id}`))).slice(0, 16);
}
/** « 12.xxxx » sent back by the phone when the notification is touched: the sending it was, or 0 */
export async function openedId(env, o) {
  const m = /^(\d{1,12})\.([\w-]{16})$/.exec(String(o || ''));
  return m && (await openSig(env, m[1])) === m[2] ? Number(m[1]) : 0;
}

/** the client's first name in a message written by the workshop: « Bonjour {prénom} » */
const personal = (text, first) =>
  String(text || '')
    .replace(/\{pr[ée]nom\}/gi, first || '')
    // (no first name: « Bonjour , » → « Bonjour, »; the French space before ! ? : kept)
    .replace(/\s+([,.])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();

/**
 * The next notifications of the queue sent (`limit` at most; `msg`: only this message's). Never
 * throws; returns { sent, gone, retry, left }.
 */
export async function pushTick(env, now = Date.now(), { limit = 8, msg = 0 } = {}) {
  const out = { sent: 0, gone: 0, retry: 0, left: 0 };
  if (!env.ATELIER) return out;
  try {
    const due = await db(env, 'app/push-due', { now, limit, msg, quiet: !daytime(now) });
    out.left = due.left || 0;
    if (!due.rows?.length) return out;
    const keys = await vapidKeys(env);
    const results = await Promise.all(
      due.rows.map(async (r) => {
        const message = {
          title: personal(r.title, r.first),
          body: personal(r.body, r.first),
          url: `/appli/${/^#\//.test(r.url) ? r.url : '#/accueil'}`,
          tag: `${r.kind}-${r.msg_id}`,
          o: `${r.id}.${await openSig(env, r.id)}`,
          ...(r.badge ? { badge: r.badge } : {}),
        };
        const ttl = r.until ? Math.max(60, (r.until - now) / 1000) : 2 * 86400;
        const res = await sendPush(env, keys, r, message, now, { ttl: Math.min(ttl, 4 * 86400), urgency: ['pret', 'essai', 'bienvenue'].includes(r.kind) ? 'high' : 'normal' });
        if (res === 'ok') out.sent++;
        else if (res === 'gone') out.gone++;
        else out.retry++;
        return { id: r.id, r: res };
      })
    );
    await db(env, 'app/push-done', { now, results });
  } catch (err) {
    console.error('[appli push]', err.message);
  }
  return out;
}

/** a message to the phones of some accounts (users, clientId, audience, pushIds) put in the queue */
export const pushQueue = (env, m, now = Date.now()) => db(env, 'app/push-enqueue', { ...m, now });

/** « Prêt » in Ma journée: the client told on the app at once (if it has the app, notifications on) */
export async function pushReady(env, b, now = Date.now()) {
  if (!env.ATELIER || !b?.client_id) return 0;
  if (!(await autoSettings(env)).pret) return 0;
  const due = Math.max(0, Math.round(((Number(b.total) || 0) - (Number(b.paid) || 0)) * 100) / 100);
  const q = await pushQueue(
    env,
    {
      kind: 'pret',
      key: `pret:${b.session}`,
      clientId: b.client_id,
      title: 'Votre véhicule est prêt',
      body: `${b.vehicle ? `${String(b.vehicle).trim()} : ` : ''}vous pouvez venir le récupérer à l’atelier, ${where()}.${due > 0.009 ? ` Reste à régler : ${String(due).replace('.', ',')} €.` : ''}`,
      url: '#/accueil',
      until: now + 12 * 3600000,
    },
    now
  ).catch(() => ({}));
  if (!q.targets) return 0;
  const r = await pushTick(env, now, { msg: q.id, limit: 6 });
  return r.sent;
}

/** the new documents of each client whose notifications are on: one notification per client
 *  (2 calls to the database, plus one per client told: 8 at most a run, the others the next one) */
async function docsScan(env, now) {
  const { users = [] } = await db(env, 'app/push-docs', { now });
  const marks = [];
  let n = 0;
  for (const u of users) {
    // (no links signed here: only what is shown, and when)
    const d = await docsOf(env, { clientId: u.clientId, seen: 0, ...u }, null, now);
    const docs = d.visits.flatMap((v) => v.docs.map((x) => ({ ...x, key: `${v.key}:${x.kind}` })));
    // the first time: what is there already is taken as known (nothing old announced)
    if (!Array.isArray(u.pushed)) {
      marks.push({ userId: u.id, keys: docs.map((x) => x.key) });
      continue;
    }
    const known = new Set(u.pushed);
    // (made in the last 7 days only: an old paper attached later is not news)
    const fresh = docs.filter((x) => !known.has(x.key) && x.at && x.at < now - 10 * MIN && x.at > now - 7 * 1440 * MIN);
    if (!fresh.length || n >= 8) continue;
    const certs = fresh.filter((x) => x.kind !== 'facture' && x.kind !== 'etat');
    const inv = fresh.find((x) => x.kind === 'facture');
    const title = fresh.length > 1 ? `${fresh.length} nouveaux documents` : certs.length ? `Votre ${certs[0].title.toLowerCase()} est arrivé` : inv ? 'Votre facture est disponible' : 'Votre état des lieux est disponible';
    const body = fresh.length > 1 ? `${fresh.map((x) => x.title).join(', ')} : dans votre coffre « Mes documents ».` : `${fresh[0].title}${fresh[0].what ? ` · ${fresh[0].what}` : ''}. ${certs.length && fresh[0].badge ? `${fresh[0].badge}. ` : ''}Retrouvez-le dans « Mes documents ».`;
    await pushQueue(env, { kind: 'docs', key: `docs:${u.id}:${fresh.map((x) => x.key).join('|')}`.slice(0, 160), users: [u.id], title, body, url: '#/documents', badge: fresh.length }, now);
    marks.push({ userId: u.id, keys: fresh.map((x) => x.key) });
    n++;
  }
  if (marks.length) await db(env, 'app/push-docs-mark', { marks });
  return n;
}

/**
 * Every minute (booking/worker.js, the cron of each minute): the automatic notifications at their
 * time (checked every 10 minutes, each one once thanks to its key), then the queue.
 */
export async function pushJobs(env, now = Date.now()) {
  if (!env.ATELIER) return {};
  const out = {};
  const z = paris(now);
  const [h, m] = z.time.split(':').map(Number);
  if (m % 10 === 4 && h >= 8 && h < 20) {
    const on = await autoSettings(env);
    try {
      if (on.veille && h >= 18) out.veille = (await db(env, 'app/push-reminders', { day: addDays(z.date, 1), where: where(), until: now + 15 * 3600000, now })).n;
      if (on.bon && h >= 10 && h < 12) out.bon = (await db(env, 'app/push-gifts', { now })).n;
      if (on.docs) out.docs = await docsScan(env, now);
    } catch (err) {
      console.error('[appli push] jobs', err.message);
    }
  }
  const t = await pushTick(env, now, { limit: 10 });
  if (t.sent || t.gone || t.retry) out.tick = t;
  return out;
}
