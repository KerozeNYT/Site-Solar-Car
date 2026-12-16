// The client app's service worker (www.solarcar37.fr/appli/, scope /appli/): the app opens at
// once and even without network (its last version), the 3D cars stay on the phone.
//   - the page: network first (always the latest), the saved copy when offline
//   - /assets/ (names with a hash, never changed): saved on first use
//   - /models/, /img/, the fonts: the saved copy at once, refreshed in the background
//   - the booking server (/api/, another address) and Stripe: never touched
const VERSION = 'appli-v1';
const SHELL = '/appli/';

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(VERSION)
      .then((c) => c.addAll([SHELL, '/appli/manifest.webmanifest', '/appli/icon-192.png', '/img/brand/embleme-256.webp']))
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
  if (url.pathname.startsWith('/assets/')) return e.respondWith(saved(req));
  // a 3D model's parts are asked by range by some browsers: left to the network
  if (req.headers.has('range')) return;
  if (/^\/(models|img|appli)\//.test(url.pathname)) e.respondWith(refreshed(req, e));
});
