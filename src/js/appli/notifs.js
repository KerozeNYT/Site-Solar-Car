import { call, getMe, esc, icon, toast, standalone } from './main.js';
import { tap } from './fx.js';

/**
 * The notifications of the clients' app (étape 3, 16 December 2026). The phone subscribes to the
 * booking server's Web Push (its public key from GET /api/appli/push, the subscription kept with
 * POST push/abonner); the server sends the reminder the day before, « votre véhicule est prêt »,
 * a document arrived, a voucher that runs out, and the workshop's offers (booking/appli-push.js).
 * Here: the « Notifications » card of the profile (this phone, and the 3 kinds the client wants),
 * the invitation on the home screen of the installed app, the subscription kept fresh at each
 * start, and the phone forgotten at sign-out. The service worker (public/appli/sw.js) shows them.
 *
 * On iPhone, a web app receives notifications only once installed on the home screen (iOS 16.4+).
 */
const $ = (s, r = document) => r.querySelector(s);
const KEEP = 'sc37-appli-push'; // this phone: { endpoint, key, at }; { later } the invite put off; { off } turned off by the client
const UA = navigator.userAgent;
const ios = /iphone|ipad|ipod/i.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const android = /android/i.test(UA);
const kept = () => {
  try {
    return JSON.parse(localStorage.getItem(KEEP) || '{}') || {};
  } catch {
    return {};
  }
};
const keep = (v) => {
  try {
    localStorage.setItem(KEEP, JSON.stringify({ ...kept(), ...v }));
  } catch {}
};

let serverKey = ''; // the booking server's public key, read before the button is touched
let mine = null; // this phone's subscription (null: none)

/** 'ok' | 'ios-install' (iPhone, not installed yet) | 'blocked' (refused in the phone's settings) | 'no' */
export function pushSupport() {
  const has = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  if (!has) return ios && !standalone() ? 'ios-install' : 'no';
  if (Notification.permission === 'denied') return 'blocked';
  return 'ok';
}

const b64u = {
  from: (s) => {
    const b = atob(String(s).replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((String(s).length + 3) % 4));
    return Uint8Array.from(b, (c) => c.charCodeAt(0));
  },
  to: (buf) => (buf ? btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : ''),
};

/** the service worker, ready (never waits more than 4 s) */
function worker() {
  return Promise.race([navigator.serviceWorker.ready, new Promise((_, no) => setTimeout(() => no(new Error('no worker')), 4000))]);
}
async function current() {
  if (pushSupport() !== 'ok') return null;
  const reg = await worker();
  mine = await reg.pushManager.getSubscription();
  return mine;
}
const isOn = () => !!mine && typeof Notification !== 'undefined' && Notification.permission === 'granted';

async function readKey() {
  if (serverKey) return serverKey;
  const j = await call('push');
  serverKey = j.key || '';
  return serverKey;
}
async function send(sub) {
  const j = await call('push/abonner', { method: 'POST', body: { sub: sub.toJSON() } });
  keep({ endpoint: sub.endpoint, key: serverKey, at: Date.now(), later: 0, off: 0 });
  return j;
}

/** turned on from a touch: the phone's question, the subscription, the server told (a first
 *  notification « Notifications activées » arrives at once) */
export async function enablePush() {
  if (pushSupport() !== 'ok') throw new Error('Les notifications ne sont pas possibles ici.');
  // the phone's question first, straight from the touch (iPhone asks for it)
  const perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
  if (perm !== 'granted') throw Object.assign(new Error(perm === 'denied' ? 'Notifications refusées : vous pouvez les autoriser dans les réglages du téléphone.' : 'Notifications non activées.'), { soft: perm !== 'denied' });
  const [reg, key] = await Promise.all([worker(), readKey()]);
  let sub = await reg.pushManager.getSubscription();
  if (sub && b64u.to(sub.options?.applicationServerKey) !== key) {
    await sub.unsubscribe().catch(() => {});
    sub = null;
  }
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u.from(key) });
  mine = sub;
  return send(sub);
}

/** turned off on this phone: the server forgets it, the phone too (off: by the client's own
 *  choice, the home's invitation not shown again) */
export async function disablePush({ off = false } = {}) {
  const sub = mine || (await current().catch(() => null));
  if (!sub) return;
  await call('push/desabonner', { method: 'POST', body: { endpoint: sub.endpoint } }).catch(() => {});
  await sub.unsubscribe().catch(() => {});
  mine = null;
  keep({ endpoint: '', at: 0, ...(off ? { off: 1 } : {}) });
}

/** at sign-out: this phone receives nothing more for this account */
export async function forgetPush() {
  await disablePush().catch(() => {});
  serverKey = '';
}

/** at each start (signed in): the subscription told again once a day, renewed if the server's key
 *  changed; the server's key read ahead for the button */
export async function syncPush() {
  if (!getMe() || pushSupport() !== 'ok') return;
  const sub = await current().catch(() => null);
  readKey().catch(() => {});
  if (!sub || Notification.permission !== 'granted') return;
  const k = kept();
  const key = await readKey().catch(() => '');
  if (key && b64u.to(sub.options?.applicationServerKey) !== key) {
    // a new key on the server: a new subscription (granted already, no question)
    await sub.unsubscribe().catch(() => {});
    mine = await (await worker()).pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u.from(key) }).catch(() => null);
    if (mine) await send(mine).catch(() => {});
    return;
  }
  if (k.endpoint !== sub.endpoint || Date.now() - (k.at || 0) > 86400000) await send(sub).catch(() => {});
}

// ---------------------------------------------------------------- the profile's card
const KINDS = [
  { k: 'rdv', t: 'Mes rendez-vous', s: 'Le rappel la veille, « votre véhicule est prêt », un bon d’achat qui expire bientôt' },
  { k: 'docs', t: 'Mes documents', s: 'Une facture ou un certificat arrive dans votre coffre' },
  { k: 'news', t: 'Offres et nouveautés', s: 'Remises, nouvelles prestations, ventes privées : rarement, et aussi par e-mail' },
];
const bell = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16.5V11a6 6 0 1 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/></svg>';

function phoneState() {
  const sup = pushSupport();
  if (sup === 'ios-install')
    return `<div class="ax-notif__state"><span class="ax-notif__ic is-off">${bell}</span><span><b>Dans l’appli installée</b><small>Sur iPhone, les notifications arrivent une fois l’appli ajoutée à l’écran d’accueil.</small></span></div><button class="ax-btn ax-btn--ghost ax-btn--sm" type="button" data-act="install">Installer l’appli${icon.arrow}</button>`;
  if (sup === 'blocked')
    return `<div class="ax-notif__state"><span class="ax-notif__ic is-off">${bell}</span><span><b>Bloquées sur ce téléphone</b><small>${ios ? 'Réglages › Notifications › SOLAR CAR 37 › Autoriser les notifications.' : android ? 'Appui long sur l’icône de l’appli › Infos › Notifications › Autoriser.' : 'Autorisez-les pour ce site dans les réglages du navigateur.'}</small></span></div>`;
  if (sup === 'no') return `<div class="ax-notif__state"><span class="ax-notif__ic is-off">${bell}</span><span><b>Pas sur ce navigateur</b><small>Installez l’appli sur votre téléphone pour être prévenu.</small></span></div>`;
  return `<label class="ax-toggle ax-notif__main"><input type="checkbox" data-push-phone${isOn() ? ' checked' : ''}><span class="ax-toggle__ui"></span><span><b>${isOn() ? 'Activées sur ce téléphone' : 'Activer sur ce téléphone'}</b><small>${isOn() ? 'Vous êtes prévenu ici, même appli fermée.' : 'Un rappel la veille, votre véhicule prêt, vos documents : sans ouvrir vos e-mails.'}</small></span></label>`;
}

/** the « Notifications » card (profile): this phone, then the 3 kinds */
export function notifCard() {
  const p = getMe()?.prefs || {};
  return `<section class="ax-card ax-notif ax-in" data-notif>
    <p class="ax-kicker">Notifications</p>
    <div data-notif-phone>${phoneState()}</div>
    <p class="ax-notif__sub">Je veux être prévenu de</p>
    ${KINDS.map((x) => `<label class="ax-toggle ax-toggle--sm"><input type="checkbox" data-pref="${x.k}"${p[x.k] !== false ? ' checked' : ''}><span class="ax-toggle__ui"></span><span><b>${x.t}</b><small>${x.s}</small></span></label>`).join('')}
  </section>`;
}
/** drawn again once this phone's subscription is known (it is read in the background) */
export function paintNotifCard() {
  current()
    .catch(() => null)
    .then(() => {
      const el = $('[data-view] [data-notif-phone]');
      if (el) el.innerHTML = phoneState();
    });
  readKey().catch(() => {});
}

// ---------------------------------------------------------------- the home's invitation
/** shown in the installed app, notifications never asked (or put off more than 3 weeks ago) */
export function inviteWanted() {
  if (!getMe() || !standalone() || pushSupport() !== 'ok' || isOn()) return false;
  const k = kept();
  if (k.off || (Notification.permission === 'granted' && k.endpoint)) return false;
  return Date.now() - (k.later || 0) > 21 * 86400000;
}
export function inviteCard() {
  const first = getMe()?.first || '';
  return `<section class="ax-card ax-invite ax-in" data-invite>
    <div class="ax-invite__phone" aria-hidden="true">
      <div class="ax-invite__n"><img src="/appli/icon-192.png" width="34" height="34" alt=""><span><b>SOLAR CAR 37 <i>maintenant</i></b><em>Votre véhicule est prêt${first ? `, ${esc(first)}` : ''} ✨</em><small>Il vous attend à l’atelier. À tout à l’heure !</small></span></div>
      <div class="ax-invite__n ax-invite__n--2"><img src="/appli/icon-192.png" width="34" height="34" alt=""><span><b>SOLAR CAR 37 <i>hier, 18:04</i></b><em>Demain à 9 h : votre rendez-vous</em></span></div>
    </div>
    <p class="ax-kicker">Restez prévenu</p>
    <h2 class="ax-h2">Activez les <em>notifications</em></h2>
    <p class="ax-muted">Un rappel la veille, un message quand votre véhicule est prêt, vos factures et certificats dès qu’ils arrivent. Jamais de spam.</p>
    <div class="ax-invite__go"><button class="ax-btn ax-btn--gold" type="button" data-act="push-on"><span>Activer</span>${bell}</button><button class="ax-btn ax-btn--ghost" type="button" data-act="push-later">Plus tard</button></div>
  </section>`;
}

// ---------------------------------------------------------------- the touches
async function turnOn(btn) {
  try {
    await enablePush();
    tap(18);
    toast('Notifications activées : une première arrive dans un instant.', 'ok');
    return true;
  } catch (err) {
    if (!err.soft) toast(err.message || 'Activation impossible : réessayez.', 'err');
    return false;
  } finally {
    if (btn?.isConnected) btn.disabled = false;
  }
}

document.addEventListener('click', async (e) => {
  const t = e.target.closest('[data-act="push-on"], [data-act="push-later"]');
  if (!t) return;
  const card = t.closest('[data-invite]');
  if (t.dataset.act === 'push-later') {
    keep({ later: Date.now() });
    card?.classList.add('is-gone');
    setTimeout(() => card?.remove(), 400);
    return;
  }
  t.disabled = true;
  if (await turnOn(t)) {
    card?.classList.add('is-gone');
    setTimeout(() => card?.remove(), 400);
  }
});

document.addEventListener('change', async (e) => {
  const phone = e.target.closest('[data-push-phone]');
  if (phone) {
    phone.disabled = true;
    if (phone.checked) {
      if (!(await turnOn())) phone.checked = false;
    } else {
      await disablePush({ off: true });
      toast('Notifications coupées sur ce téléphone.');
    }
    phone.disabled = false;
    const el = $('[data-view] [data-notif-phone]');
    if (el) el.innerHTML = phoneState();
    return;
  }
  const pref = e.target.closest('[data-pref]');
  if (!pref) return;
  const k = pref.dataset.pref;
  pref.disabled = true;
  try {
    const j = await call('profil', { method: 'POST', body: { prefs: { [k]: pref.checked } } });
    window.dispatchEvent(new CustomEvent('ax-me', { detail: j.me }));
    tap(8);
    toast(pref.checked ? 'C’est noté : vous serez prévenu.' : 'C’est noté : plus de messages de ce type.', 'ok');
  } catch (err) {
    pref.checked = !pref.checked;
    toast(err.message, 'err');
  } finally {
    pref.disabled = false;
  }
});

// a notification touched while the app is open: its screen
if ('serviceWorker' in navigator)
  navigator.serviceWorker.addEventListener('message', (e) => {
    const d = e.data || {};
    if (d.type !== 'push-open' || typeof d.url !== 'string') return;
    const hash = new URL(d.url, location.href).hash;
    if (hash && hash !== location.hash) location.hash = hash;
  });

/** the number on the app's icon goes once the app is opened */
export function clearBadge() {
  if ('clearAppBadge' in navigator) navigator.clearAppBadge().catch(() => {});
}
