// Security and caching rules of the built site, written for every kind of host:
// - a Content-Security-Policy <meta> in each page (works everywhere, GitHub Pages included);
// - `_headers` (Netlify, Cloudflare Pages) and the headers block of `.htaccess` (Apache, OVH):
//   the full policy (frame-ancestors, HSTS, Permissions-Policy… cannot be set from a page),
//   long caching of the hashed files, compression;
// - /.well-known/security.txt (RFC 9116): whom to write to about a security problem.
// The policy lists only what the site really loads: its own files, the form service and, when
// configured, Google (live reviews), the Instagram feed, the booking page and the statistics. Each inline
// script of the pages is allowed by its hash (there is one: the class set before the first paint).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { bookingRules } from '../content/booking.js';

const origin = (u) => {
  try {
    return u ? new URL(u).origin : null;
  } catch {
    return null;
  }
};

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

/** sha256 of every inline <script> that runs (JSON-LD data blocks are not scripts) */
function inlineHashes(files) {
  const set = new Set();
  for (const f of files) {
    const s = fs.readFileSync(f, 'utf8');
    for (const m of s.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/g)) {
      const attrs = m[1] || '';
      if (/\ssrc=/.test(attrs) || /type="application\/(ld\+)?json"/.test(attrs) || !m[2].trim()) continue;
      set.add(`'sha256-${crypto.createHash('sha256').update(m[2], 'utf8').digest('base64')}'`);
    }
  }
  return [...set].sort();
}

/** the directives, from what content/site.js turns on */
export function policy(business, hashes) {
  const form = origin(business.formEndpoint);
  const google = !!(business.google?.placeId && business.google?.mapsApiKey);
  const insta = origin(business.instagramFeed?.feedUrl);
  // the booking server (content/booking.js; BOOKING_API overrides it for local tests)
  const booking = origin(process.env.BOOKING_API ?? bookingRules.api);
  // visit statistics (docs/STATISTIQUES.md): the booking server, and Cloudflare Web Analytics on
  // the production build when its token is set
  const stats = origin(process.env.BOOKING_API ? `${process.env.BOOKING_API}/api/stats` : business.stats?.endpoint);
  // (or allowed without ours: content/site.js `cloudflareAllow`, the copy Cloudflare's network may add)
  const beacon = !process.env.PREVIEW && (!!business.stats?.cloudflareToken || business.stats?.cloudflareAllow === true);
  // advertising tags (content/site.js `ads`), loaded after the visitor's consent
  const meta = !!business.ads?.metaPixelId;
  const gads = !!business.ads?.googleAdsId;
  const osm = business.liveMap !== false && !!business.geo;
  // frames: the ads' tags, and the interactive map of /atelier-vouvray/ (OpenStreetMap's embed, 16 December 2026)
  const frames = [...(gads ? ['https://td.doubleclick.net', 'https://www.googletagmanager.com'] : []), osm && 'https://www.openstreetmap.org'].filter(Boolean);
  const G = gads ? ['https://www.googletagmanager.com', 'https://www.googleadservices.com', 'https://googleads.g.doubleclick.net', 'https://www.google.com'] : [];
  const d = {
    'default-src': ["'self'"],
    // 'wasm-unsafe-eval': the 3D models are compressed (meshopt), decoded by WebAssembly
    'script-src': ["'self'", ...hashes, "'wasm-unsafe-eval'", google && 'https://maps.googleapis.com', beacon && 'https://static.cloudflareinsights.com', meta && 'https://connect.facebook.net', ...G],
    // style attributes (photo framing, logo masks) and the styles Google adds to its widgets
    'style-src': ["'self'", "'unsafe-inline'", google && 'https://fonts.googleapis.com'],
    // blob: textures of the 3D models; booking: the photos of a client's appointments in the app
    // (/appli/, its signed links); Google: authors' photos; Instagram: the CDN of the feed
    'img-src': ["'self'", 'data:', 'blob:', booking, google && 'https://*.googleusercontent.com', google && 'https://maps.gstatic.com', google && 'https://maps.googleapis.com', insta && 'https:', meta && 'https://www.facebook.com', ...G, gads && 'https://www.google.fr'],
    'font-src': ["'self'", google && 'https://fonts.gstatic.com'],
    // the film is read into memory (blob:) and the 3D textures decoded from blob: URLs
    'connect-src': ["'self'", 'blob:', form, booking, stats, google && 'https://maps.googleapis.com', google && 'https://places.googleapis.com', insta, beacon && 'https://cloudflareinsights.com', meta && 'https://www.facebook.com', meta && 'https://connect.facebook.net', ...G, gads && 'https://pagead2.googlesyndication.com'],
    'media-src': ["'self'", 'blob:'],
    'worker-src': ["'self'", 'blob:'],
    'frame-src': frames.length ? frames : ["'none'"],
    'manifest-src': ["'self'"],
    // the quote form posted without JavaScript goes to the booking server (/api/demande)
    'form-action': ["'self'", form, booking],
    'base-uri': ["'self'"],
    'object-src': ["'none'"],
  };
  return Object.entries(d)
    .map(([k, v]) => `${k} ${[...new Set(v.filter(Boolean))].join(' ')}`)
    .join('; ');
}

/** injects the <meta> policy in every page; returns the policy for the response headers */
export function applyCsp(dir, business) {
  const html = walk(dir).filter((f) => f.endsWith('.html'));
  const csp = policy(business, inlineHashes(html));
  const tag = `<meta http-equiv="Content-Security-Policy" content="${csp.replace(/"/g, '&quot;')}">`;
  for (const f of html) {
    const s = fs.readFileSync(f, 'utf8');
    if (s.includes('http-equiv="Content-Security-Policy"')) continue;
    // right after the charset, before anything the policy governs
    const out = s.includes('<meta charset="utf-8">') ? s.replace('<meta charset="utf-8">', `<meta charset="utf-8">\n${tag}`) : s.replace(/<head>/i, `<head>\n${tag}`);
    fs.writeFileSync(f, out);
  }
  return csp;
}

// headers that a page cannot set itself; the same set for every host
export function securityHeaders(csp) {
  return {
    // frame-ancestors and upgrade-insecure-requests only work as a header
    'Content-Security-Policy': `${csp}; frame-ancestors 'none'; upgrade-insecure-requests`,
    // one year of HTTPS only (subdomains not included: the domain's other services, e-mail
    // webmail for instance, are not checked here; add includeSubDomains once they all use HTTPS)
    'Strict-Transport-Security': 'max-age=31536000',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(self), microphone=(), geolocation=(), payment=(), usb=(), accelerometer=(self), gyroscope=(self), magnetometer=(), display-capture=(), browsing-topics=()',
    'Cross-Origin-Opener-Policy': 'same-origin',
  };
}

// hashed file names never change: cached for a year; pictures, films and 3D models keep their
// name when they are replaced: a week (then checked again); pages: kept a minute, so that a page asked
// for when the finger touches its link (src/js/passage.js) is there when the finger lifts, on the
// iPhones and Firefox, which know no « speculation rules »; then checked at every visit
export const CACHE = {
  hashed: 'public, max-age=31536000, immutable',
  media: 'public, max-age=604800, stale-while-revalidate=86400',
  page: 'public, max-age=60, must-revalidate',
};
const MEDIA_DIRS = ['img', 'stills', 'video', 'models', 'map'];

/** Netlify / Cloudflare Pages */
export function writeHeadersFile(dir, csp) {
  const h = securityHeaders(csp);
  const block = (p, entries) => [p, ...Object.entries(entries).map(([k, v]) => `  ${k}: ${v}`)].join('\n');
  fs.writeFileSync(
    path.join(dir, '_headers'),
    [
      '# Netlify / Cloudflare Pages: security headers and caching (scripts/security.mjs)',
      block('/*', h),
      block('/assets/*', { 'Cache-Control': CACHE.hashed }),
      ...MEDIA_DIRS.map((d) => block(`/${d}/*`, { 'Cache-Control': CACHE.media })),
      // the pages: every address of the site that ends with a slash
      block('/', { 'Cache-Control': CACHE.page }),
      block('/*/', { 'Cache-Control': CACHE.page }),
      // Cloudflare Pages: its technical addresses (….pages.dev, test deploys) are never indexed;
      // only www.solarcar37.fr is
      block('https://:project.pages.dev/*', { 'X-Robots-Tag': 'noindex' }),
      block('https://:version.:project.pages.dev/*', { 'X-Robots-Tag': 'noindex' }),
      '',
    ].join('\n\n')
  );
}

/** Apache / OVH: lines added to .htaccess (headers, caching, compression, types) */
export function htaccessBlock(csp) {
  const h = securityHeaders(csp);
  const q = (v) => `"${v.replace(/"/g, '\\"')}"`;
  return [
    '# security headers and caching (scripts/security.mjs)',
    '<IfModule mod_headers.c>',
    ...Object.entries(h).map(([k, v]) => `  Header always set ${k} ${q(v)}`),
    // by file name rather than by folder: works on every Apache version (2.2 included)
    '  <FilesMatch "\\.(webp|jpe?g|png|ico|svg|mp4|glb|json|webmanifest)$">',
    `    Header set Cache-Control ${q(CACHE.media)}`,
    '  </FilesMatch>',
    // esbuild names: main-ABCD1234.js, chunks/x-ABCD1234.js, files/font-ABCD1234.woff2
    '  <FilesMatch "-[A-Z0-9]{8}\\.(js|css|woff2)$">',
    `    Header set Cache-Control ${q(CACHE.hashed)}`,
    '  </FilesMatch>',
    '  <FilesMatch "\\.html$">',
    `    Header set Cache-Control ${q(CACHE.page)}`,
    '  </FilesMatch>',
    '</IfModule>',
    'AddType application/manifest+json .webmanifest',
    'AddType model/gltf-binary .glb',
    'AddType font/woff2 .woff2',
    'AddType image/webp .webp',
    'AddDefaultCharset utf-8',
    '<IfModule mod_deflate.c>',
    '  AddOutputFilterByType DEFLATE text/html text/css text/javascript application/javascript application/json application/manifest+json application/xml image/svg+xml text/plain',
    '</IfModule>',
  ];
}

/** /.well-known/security.txt (RFC 9116), valid one year from the build */
export function writeSecurityTxt(dir, business) {
  const expires = new Date(Date.now() + 365 * 864e5).toISOString().replace(/\.\d+Z$/, 'Z');
  const site = business.siteUrl.replace(/\/$/, '');
  fs.mkdirSync(path.join(dir, '.well-known'), { recursive: true });
  fs.writeFileSync(
    path.join(dir, '.well-known', 'security.txt'),
    [`Contact: mailto:${business.email}`, `Expires: ${expires}`, 'Preferred-Languages: fr, en', `Canonical: ${site}/.well-known/security.txt`, ''].join('\n')
  );
}

/** Cloudflare Web Analytics (cookieless), production build only: its script in every page, before
 *  the policy is computed (content/site.js, business.stats.cloudflareToken) */
export function addBeacon(dir, business) {
  const token = business.stats?.cloudflareToken;
  if (!token || process.env.PREVIEW) return 0;
  const tag = `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='${JSON.stringify({ token }).replace(/'/g, '&#39;')}'></script>`;
  let n = 0;
  for (const f of walk(dir).filter((x) => x.endsWith('.html'))) {
    const s = fs.readFileSync(f, 'utf8');
    if (!s.includes('</body>') || s.includes('cloudflareinsights')) continue;
    fs.writeFileSync(f, s.replace('</body>', `${tag}\n</body>`));
    n++;
  }
  return n;
}
