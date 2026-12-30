// The client app's service worker (www.solarcar37.fr/appli/, scope /appli/): the app opens at
// once and even without network (its last version), the 3D cars stay on the phone.
//   - the page: network first (always the latest), the saved copy when offline
//   - /assets/ (names with a hash, never changed): saved on first use
//   - /models/, /img/, the fonts: the saved copy at once, refreshed in the background
//   - the booking server (/api/, another address) and Stripe: never touched
//   - the notifications (étape 3): shown, touched (counted, then the app opens on the right
//     screen), and the phone's new push address handed back to the booking server
const VERSION = 'appli-v1';
const SHELL = '/appli/';
// the booking server's address, given when the app registers this file (sw.js?api=…)
const API = (() => {
  try {
    const a = new URL(self.location.href).searchParams.get('api') || '';
    return /^https?:\/\/[^/]+$/.test(a) ? a : '';
  } catch {
    return '';
  }
})();

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(VERSION)
      .then((c) => c.addAll([SHELL, '/appli/manifest.webmanifest', '/appli/icon-192.png', '/Site-Solar-Car/img/brand/embleme-256.webp']))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('appli-') && k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const fresh = async (req) => {
  const cache = await caches.open(VERSION);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(SHELL, res.clone());
    return res;
  } catch {
    return (await cache.match(SHELL)) || Response.error();
  }
};
const saved = async (req) => {
  const cache = await caches.open(VERSION);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) cache.put(req, res.clone());
  return res;
};
const refreshed = async (req, e) => {
  const cache = await caches.open(VERSION);
  const hit = await cache.match(req);
  const update = fetch(req)
    .then((res) => {
      if (res.ok) cache.put(req, res.clone());
      return res;
    })
    .catch(() => hit);
  if (hit) {
    e.waitUntil(update);
    return hit;
  }
  return update;
};

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // the app's page (with or without its #/route and ?paye=…): network first
  if (req.mode === 'navigate') {
    if (url.pathname === SHELL || url.pathname === '/appli/index.html') e.respondWith(fresh(req));
    return;
  }
  if (url.pathname.startsWith('/Site-Solar-Car/assets/')) return e.respondWith(saved(req));
  // a 3D model's parts are asked by range by some browsers: left to the network
  if (req.headers.has('range')) return;
  if (/^\/(models|img|appli)\//.test(url.pathname)) e.respondWith(refreshed(req, e));
});

// ---- the notifications ----------------------------------------------------------------
// the booking server sends {title, body, url: '/appli/#/…', tag, o: 'id.sig', badge?}
self.addEventListener('push', (e) => {
  let m = {};
  try {
    m = e.data ? e.data.json() : {};
  } catch {
    m = { body: e.data ? e.data.text() : '' };
  }
  const title = String(m.title || 'SOLAR CAR 37').slice(0, 80);
  const url = typeof m.url === 'string' && m.url.startsWith('/appli/') ? m.url : '/appli/';
  const shown = self.registration.showNotification(title, {
    body: String(m.body || '').slice(0, 240),
    icon: '/appli/icon-192.png',
    badge: '/appli/badge-96.png',
    tag: String(m.tag || 'solarcar37'),
    renotify: true,
    lang: 'fr',
    timestamp: Date.now(),
    data: { url, o: String(m.o || '') },
  });
  // the number on the app's icon (new documents), where the phone shows one
  const badge = Number(m.badge) > 0 && self.navigator && 'setAppBadge' in self.navigator ? self.navigator.setAppBadge(Number(m.badge)).catch(() => {}) : null;
  e.waitUntil(Promise.all([shown, badge]));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const { url = '/appli/', o = '' } = e.notification.data || {};
  const counted = API && o ? fetch(`${API}/api/appli/push/ouverte`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ o }), keepalive: true }).catch(() => {}) : null;
  const opened = self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (wins) => {
    const app = wins.find((w) => new URL(w.url).pathname.startsWith('/appli/'));
    if (app) {
      // the app already open: it goes to the screen, then comes to the front
      app.postMessage({ type: 'push-open', url });
      try {
        await app.focus();
      } catch {}
      return;
    }
    return self.clients.openWindow(url);
  });
  e.waitUntil(Promise.all([counted, opened]));
});

// the phone changed its push address (it happens, rarely): the new one replaces the old
self.addEventListener('pushsubscriptionchange', (e) => {
  const old = e.oldSubscription ? e.oldSubscription.endpoint : '';
  const renew = (async () => {
    let sub = e.newSubscription;
    if (!sub && e.oldSubscription) sub = await self.registration.pushManager.subscribe(e.oldSubscription.options).catch(() => null);
    if (!sub || !API) return;
    await fetch(`${API}/api/appli/push/renouveler`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ old, sub: sub.toJSON() }) }).catch(() => {});
  })();
  e.waitUntil(renew);
});
