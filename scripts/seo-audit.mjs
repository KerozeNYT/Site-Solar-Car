// Technical and on-page audit of the site (what a Screaming Frog crawl and a Yoast pass would
// report): reads the built pages of `dist/` and, with --live <origin>, crawls the site online.
//   npm run build && node scripts/seo-audit.mjs [--live https://www.solarcar37.fr] [--json out.json]
// Prints a summary; --json writes every page's details (titles, lengths, links, structured data).
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const opt = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const dist = path.resolve(opt('--dist') || path.join(root, 'dist'));
const live = opt('--live')?.replace(/\/$/, '') || null;
const jsonOut = opt('--json');

const strip = (s) =>
  String(s || '')
    .replace(/<(script|style|svg|template)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#39;|&rsquo;|&#8217;/g, '’')
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
const attr = (tag, name) => tag.match(new RegExp(`\\s${name}\\s*=\\s*"([^"]*)"`, 'i'))?.[1] ?? null;
const unesc = (s) => (s == null ? s : s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'"));

/** everything the audit needs from one HTML page */
export function readPage(html) {
  const head = html.match(/<head[\s\S]*?<\/head>/i)?.[0] || '';
  const main = html.match(/<main[\s\S]*<\/main>/i)?.[0] || html.match(/<body[\s\S]*<\/body>/i)?.[0] || '';
  const meta = (key, val) => {
    const tag = [...head.matchAll(/<meta\b[^>]*>/gi)].map((m) => m[0]).find((t) => attr(t, key)?.toLowerCase() === val);
    return tag ? unesc(attr(tag, 'content')) : null;
  };
  const canonicalTag = [...head.matchAll(/<link\b[^>]*>/gi)].map((m) => m[0]).find((t) => attr(t, 'rel') === 'canonical');
  const ld = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => {
    try {
      return JSON.parse(m[1]);
    } catch (e) {
      return { '@type': 'INVALID_JSON', error: e.message };
    }
  });
  const imgs = [...html.matchAll(/<img\b[^>]*>/gi)].map((m) => ({
    src: attr(m[0], 'src'),
    alt: attr(m[0], 'alt'),
    lazy: attr(m[0], 'loading') === 'lazy',
    // the two photos of a before / after slider fill a frame whose ratio the style sheet fixes
    // (.ba__frame, 4 / 3): they cannot move the page, with or without attributes
    // an image without an address yet (the visitor's own photo, in its closed box) moves nothing
    sized: (attr(m[0], 'width') != null && attr(m[0], 'height') != null) || /\bba__img\b/.test(attr(m[0], 'class') || '') || attr(m[0], 'src') == null,
  }));
  const links = [...html.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/gi)]
    .map((m) => ({ href: unesc(attr(m[0], 'href')), text: strip(m[1]) || attr(m[0], 'aria-label') || '', inMain: false, raw: m[0] }))
    .filter((l) => l.href);
  const mainHrefs = new Set([...main.matchAll(/<a\b[^>]*>/gi)].map((m) => unesc(attr(m[0], 'href'))));
  for (const l of links) l.inMain = mainHrefs.has(l.href);
  const assets = [
    ...[...html.matchAll(/<(?:img|source|video|script|link)\b[^>]*>/gi)].flatMap((m) => {
      const t = m[0];
      const out = [attr(t, 'src'), attr(t, 'poster')];
      if (/^<link/i.test(t) && /stylesheet|preload|icon|manifest|modulepreload/i.test(attr(t, 'rel') || '')) out.push(attr(t, 'href'));
      for (const set of [attr(t, 'srcset'), attr(t, 'imagesrcset')]) if (set && !set.startsWith('data:')) out.push(...set.split(',').map((s) => s.trim().split(/\s+/)[0]));
      return out;
    }),
  ]
    .filter(Boolean)
    .map(unesc);
  const text = strip(main);
  const firstP = strip(main.match(/<p\b[^>]*>([\s\S]*?)<\/p>/i)?.[1] || '');
  return {
    lang: attr(html.match(/<html\b[^>]*>/i)?.[0] || '', 'lang'),
    title: strip(head.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || ''),
    description: meta('name', 'description'),
    robots: meta('name', 'robots'),
    canonical: canonicalTag ? unesc(attr(canonicalTag, 'href')) : null,
    ogTitle: meta('property', 'og:title'),
    ogImage: meta('property', 'og:image'),
    h1: [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) => strip(m[1])),
    h2: [...main.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi)].map((m) => strip(m[1])),
    words: text ? text.split(' ').length : 0,
    firstP,
    imgs,
    links,
    assets,
    ld,
    ldTypes: ld.flatMap((d) => (Array.isArray(d) ? d : [d])).flatMap((d) => d['@type'] || []),
  };
}

const normPath = (p) => {
  let s = p.split('#')[0].split('?')[0];
  if (s.endsWith('/index.html')) s = s.slice(0, -10);
  return s || '/';
};
const dupes = (pages, key) => {
  const by = new Map();
  for (const p of pages) {
    const v = (typeof key === 'function' ? key(p) : p[key]) || '';
    if (!v) continue;
    by.set(v, [...(by.get(v) || []), p.path]);
  }
  return [...by.entries()].filter(([, l]) => l.length > 1).map(([value, paths]) => ({ value, paths }));
};

// ------------------------------------------------------------------------------------ dist
function auditDist() {
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
  const files = walk(dist);
  const fileSet = new Set(files.map((f) => '/' + path.relative(dist, f).split(path.sep).join('/')));
  const sitemap = fs.readFileSync(path.join(dist, 'sitemap.xml'), 'utf8');
  const origin = sitemap.match(/<loc>(https?:\/\/[^/<]+)/)?.[1] || '';
  const inSitemap = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).filter((u) => !/\.(jpg|webp|png)$/.test(u)).map((u) => u.slice(origin.length) || '/');
  const redirects = fs.existsSync(path.join(dist, '_redirects'))
    ? fs
        .readFileSync(path.join(dist, '_redirects'), 'utf8')
        .split('\n')
        .filter((l) => l.trim() && !l.startsWith('#'))
        .map((l) => l.trim().split(/\s+/))
        .map(([from, to, code]) => ({ from, to, code }))
    : [];
  const redirectFrom = new Set(redirects.map((r) => r.from));
  const exists = (p) => fileSet.has(p) || fileSet.has(p.replace(/\/$/, '') + '/index.html') || fileSet.has(p + 'index.html');

  const pages = files
    .filter((f) => f.endsWith('.html'))
    .map((f) => {
      const rel = '/' + path.relative(dist, f).split(path.sep).join('/');
      const p = normPath(rel);
      return { path: p, file: rel, ...readPage(fs.readFileSync(f, 'utf8')) };
    });
  const byPath = new Map(pages.map((p) => [p.path, p]));
  const indexable = inSitemap.map((p) => byPath.get(p)).filter(Boolean);
  const missingFromDist = inSitemap.filter((p) => !byPath.has(p));

  const issues = [];
  const add = (level, type, where, detail) => issues.push({ level, type, where, detail });
  const inbound = new Map(pages.map((p) => [p.path, new Set()]));
  const extLinks = new Map();
  for (const p of pages) {
    for (const l of p.links) {
      const h = l.href;
      if (/^(mailto:|tel:|sms:|javascript:|#|data:)/i.test(h)) continue;
      let u;
      try {
        u = new URL(h, origin + p.path);
      } catch {
        add('error', 'lien invalide', p.path, h);
        continue;
      }
      if (u.origin !== origin) {
        extLinks.set(u.href, [...(extLinks.get(u.href) || []), p.path]);
        continue;
      }
      const target = normPath(u.pathname);
      if (redirectFrom.has(target) || redirectFrom.has(target.replace(/\/$/, ''))) add('warn', 'lien interne vers une adresse redirigée', p.path, h);
      else if (!exists(u.pathname)) add('error', 'lien interne cassé', p.path, h);
      else if (byPath.has(target) && target !== p.path) inbound.get(target)?.add(p.path);
      else if (!u.pathname.endsWith('/') && !path.extname(u.pathname) && byPath.has(target + '/')) add('warn', 'lien interne sans barre finale (redirection)', p.path, h);
    }
    for (const a of new Set(p.assets)) {
      if (/^(data:|blob:|https?:\/\/)/i.test(a) && !a.startsWith(origin)) continue;
      const u = new URL(a, origin + p.path);
      if (!fileSet.has(decodeURIComponent(u.pathname))) add('error', 'fichier manquant (image, script, style)', p.path, a);
    }
    if (p.ld.some((d) => d['@type'] === 'INVALID_JSON')) add('error', 'données structurées illisibles', p.path, '');
  }

  for (const p of indexable) {
    const self = origin + p.path;
    if (!p.title) add('error', 'titre manquant', p.path, '');
    else if (p.title.length > 70) add('warn', 'titre de plus de 70 caractères', p.path, `${p.title.length} : ${p.title}`);
    if (!p.description) add('error', 'description manquante', p.path, '');
    else if (p.description.length > 165) add('warn', 'description de plus de 165 caractères', p.path, `${p.description.length}`);
    else if (p.description.length < 110) add('warn', 'description de moins de 110 caractères', p.path, `${p.description.length} : ${p.description}`);
    if (p.h1.length !== 1) add('error', `${p.h1.length} H1`, p.path, p.h1.join(' | '));
    if (p.canonical !== self) add('error', 'adresse canonique différente de la page', p.path, String(p.canonical));
    if (/noindex/i.test(p.robots || '')) add('error', 'noindex sur une page du plan du site', p.path, p.robots);
    if (p.lang !== 'fr') add('warn', 'langue de la page', p.path, String(p.lang));
    if (!p.ogImage) add('warn', 'image de partage manquante', p.path, '');
    const noAlt = p.imgs.filter((i) => i.alt == null).length;
    if (noAlt) add('warn', 'images sans attribut alt', p.path, `${noAlt}`);
    const unsized = p.imgs.filter((i) => !i.sized).length;
    if (unsized) add('info', 'images sans largeur ni hauteur (décalages possibles)', p.path, `${unsized}`);
    if (!inbound.get(p.path)?.size && p.path !== '/') add('error', 'page orpheline (aucun lien interne)', p.path, '');
    if (p.words < 250) add('info', 'page courte', p.path, `${p.words} mots`);
  }
  for (const d of dupes(indexable, 'title')) add('error', 'titre en double', d.paths.join(' , '), d.value);
  for (const d of dupes(indexable, 'description')) add('error', 'description en double', d.paths.join(' , '), d.value);
  for (const d of dupes(indexable, (p) => p.h1[0])) add('warn', 'H1 en double', d.paths.join(' , '), d.value);
  for (const p of pages) if (!inSitemap.includes(p.path) && !/noindex/i.test(p.robots || '') && !redirects.some((r) => p.file === r.from + '.html')) add('warn', 'page indexable absente du plan du site', p.path, p.title);
  for (const m of missingFromDist) add('error', 'adresse du plan du site sans page', m, '');

  // click depth from the home page (links of the whole page: menu and footer count)
  const depth = new Map([['/', 0]]);
  const queue = ['/'];
  while (queue.length) {
    const cur = queue.shift();
    for (const l of byPath.get(cur)?.links || []) {
      let u;
      try {
        u = new URL(l.href, origin + cur);
      } catch {
        continue;
      }
      if (u.origin !== origin) continue;
      const t = normPath(u.pathname);
      if (byPath.has(t) && !depth.has(t)) {
        depth.set(t, depth.get(cur) + 1);
        queue.push(t);
      }
    }
  }
  for (const p of indexable) {
    p.depth = depth.get(p.path) ?? null;
    p.inbound = inbound.get(p.path)?.size || 0;
    if (p.depth == null) add('error', 'page inaccessible depuis l’accueil', p.path, '');
    else if (p.depth > 3) add('warn', 'page à plus de 3 clics de l’accueil', p.path, `${p.depth}`);
  }
  return { origin, pages, indexable, issues, redirects, extLinks, inSitemap };
}

// ------------------------------------------------------------------------------------ live
async function pool(items, n, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: n }, async () => {
      while (i < items.length) {
        const k = i++;
        out[k] = await fn(items[k], k);
      }
    })
  );
  return out;
}
async function hop(url, method = 'GET') {
  for (let t = 0; t < 3; t++) {
    try {
      const r = await fetch(url, { method, redirect: 'manual', headers: { 'user-agent': 'Mozilla/5.0 (compatible; solarcar37-seo-audit)' }, signal: AbortSignal.timeout(25000) });
      const body = method === 'GET' && /text\/html|xml|text\/plain/.test(r.headers.get('content-type') || '') ? await r.text() : (await r.body?.cancel(), '');
      return { url, status: r.status, location: r.headers.get('location'), headers: Object.fromEntries(r.headers), body };
    } catch (e) {
      if (t === 2) return { url, status: 0, error: e.cause?.code || e.message, headers: {}, body: '' };
      await new Promise((s) => setTimeout(s, 800 * (t + 1)));
    }
  }
}
async function chain(url) {
  const hops = [];
  let cur = url;
  for (let i = 0; i < 6; i++) {
    const r = await hop(cur);
    hops.push({ url: cur, status: r.status });
    if (r.status >= 300 && r.status < 400 && r.location) cur = new URL(r.location, cur).href;
    else return { hops, final: r };
  }
  return { hops, final: null };
}

async function auditLive(d) {
  const issues = [];
  const add = (level, type, where, detail) => issues.push({ level, type, where, detail });
  const sm = await hop(`${live}/sitemap.xml`);
  const urls = [...sm.body.matchAll(/<url><loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const liveSet = new Set(urls.map((u) => u.slice(live.length) || '/'));
  for (const p of d.inSitemap) if (!liveSet.has(p)) add('info', 'page de cette branche pas encore en ligne', p, '');
  for (const p of liveSet) if (!d.inSitemap.includes(p)) add('warn', 'page en ligne absente de cette branche', p, '');
  const robots = await hop(`${live}/robots.txt`);

  const pages = await pool(urls, 6, async (u) => {
    const t0 = Date.now();
    const r = await hop(u);
    return { url: u, path: u.slice(live.length) || '/', status: r.status, ms: Date.now() - t0, bytes: r.body.length, headers: r.headers, ...(r.status === 200 ? readPage(r.body) : {}) };
  });
  const targets = new Map(); // absolute url -> pages that reference it
  for (const p of pages) {
    if (p.status !== 200) {
      add('error', `page du plan du site en ${p.status}`, p.path, p.headers.location || '');
      continue;
    }
    if (/noindex/i.test(p.headers['x-robots-tag'] || '') || /noindex/i.test(p.robots || '')) add('error', 'noindex en ligne', p.path, p.headers['x-robots-tag'] || p.robots);
    if (p.canonical !== p.url) add('error', 'adresse canonique en ligne différente', p.path, String(p.canonical));
    if (!/br|gzip|zstd/.test(p.headers['content-encoding'] || '')) add('warn', 'page servie sans compression', p.path, '');
    const local = d.pages.find((x) => x.path === p.path);
    if (local && local.title !== p.title) add('info', 'titre différent entre cette branche et le site en ligne', p.path, `en ligne : ${p.title} | branche : ${local.title}`);
    for (const h of [...p.links.map((l) => l.href), ...p.assets]) {
      if (/^(mailto:|tel:|sms:|javascript:|#|data:|blob:)/i.test(h)) continue;
      let u;
      try {
        u = new URL(h, p.url);
      } catch {
        continue;
      }
      if (u.origin !== live) continue;
      u.hash = '';
      targets.set(u.href, [...(targets.get(u.href) || []), p.path]);
    }
  }
  const list = [...targets.keys()].filter((u) => !urls.includes(u));
  const checked = await pool(list, 8, async (u) => {
    let r = await hop(u, 'HEAD');
    if (r.status === 405 || r.status === 0) r = await hop(u, 'GET');
    return { url: u, status: r.status, location: r.location, from: [...new Set(targets.get(u))].slice(0, 3) };
  });
  for (const c of checked) {
    if (c.status >= 400 || c.status === 0) add('error', `lien ou fichier en ${c.status}`, c.from.join(' , '), c.url);
    else if (c.status >= 300) add('warn', `lien interne redirigé (${c.status})`, c.from.join(' , '), `${c.url} → ${c.location}`);
  }

  // host and protocol variants, old addresses, unknown address
  const host = new URL(live).host;
  const bare = host.replace(/^www\./, '');
  const variants = [];
  for (const v of [`http://${bare}/`, `http://${host}/`, `https://${bare}/`, `http://${bare}/vitres-teintees/`, `https://${bare}/vitres-teintees/`]) {
    const c = await chain(v);
    variants.push({ from: v, hops: c.hops.map((h) => `${h.status} ${h.url}`) });
    const last = c.hops[c.hops.length - 1];
    if (last.status !== 200 || !last.url.startsWith(live)) add('error', 'variante d’adresse qui n’arrive pas sur le site', v, JSON.stringify(c.hops));
    else if (c.hops.length > 2) add('warn', 'variante d’adresse en plusieurs redirections', v, c.hops.map((h) => `${h.status} ${h.url}`).join(' → '));
  }
  const old = [];
  for (const r of d.redirects.filter((r) => r.code === '301')) {
    const c = await chain(live + r.from);
    const last = c.hops[c.hops.length - 1];
    const ok = [301, 308].includes(c.hops[0].status) && last.status === 200 && new URL(last.url).pathname === r.to.split('#')[0];
    old.push({ from: r.from, to: r.to, hops: c.hops.map((h) => h.status).join(' → '), ok });
    if (!ok) add('error', 'ancienne adresse mal redirigée', r.from, `${c.hops.map((h) => `${h.status} ${h.url}`).join(' → ')} (attendu ${r.to})`);
    else if (c.hops.length > 2) add('warn', 'ancienne adresse en plusieurs redirections', r.from, c.hops.map((h) => `${h.status} ${h.url}`).join(' → '));
  }
  const nf = await hop(`${live}/cette-page-n-existe-pas-${Date.now()}/`);
  if (nf.status !== 404) add('error', 'une adresse inconnue ne répond pas 404', nf.url, `${nf.status}`);
  return { issues, pages, variants, old, robots: robots.body, sitemapUrls: urls.length, notFound: nf.status, checkedCount: checked.length };
}

// ------------------------------------------------------------------------------------ report
const d = auditDist();
const group = (issues) => {
  const by = new Map();
  for (const i of issues) by.set(`${i.level}|${i.type}`, [...(by.get(`${i.level}|${i.type}`) || []), i]);
  return [...by.entries()].sort((a, b) => 'error warn info'.indexOf(a[0].split('|')[0]) - 'error warn info'.indexOf(b[0].split('|')[0]));
};
const print = (title, issues) => {
  console.log(`\n== ${title}`);
  if (!issues.length) console.log('rien à signaler');
  for (const [k, list] of group(issues)) {
    const [level, type] = k.split('|');
    console.log(`[${level}] ${type} : ${list.length}`);
    for (const i of list.slice(0, 8)) console.log(`    ${i.where}${i.detail ? ` — ${String(i.detail).slice(0, 200)}` : ''}`);
    if (list.length > 8) console.log(`    … et ${list.length - 8} autres`);
  }
};
console.log(`dist : ${d.pages.length} pages HTML, ${d.indexable.length} dans le plan du site (${d.origin}), ${d.extLinks.size} liens externes distincts`);
print('Pages construites (dist)', d.issues);
let l = null;
if (live) {
  l = await auditLive(d);
  console.log(`\nen ligne : ${l.sitemapUrls} adresses dans le plan du site, ${l.checkedCount} liens et fichiers internes vérifiés, page inconnue → ${l.notFound}`);
  for (const v of l.variants) console.log(`    ${v.hops.join(' → ')}`);
  console.log(`    anciennes adresses : ${l.old.filter((o) => o.ok).length}/${l.old.length} redirigées correctement`);
  print('Site en ligne', l.issues);
}
if (jsonOut) {
  const slim = (p) => ({ path: p.path, title: p.title, titleLen: p.title?.length, description: p.description, descLen: p.description?.length, h1: p.h1, h2: p.h2, words: p.words, firstP: p.firstP, depth: p.depth, inbound: p.inbound, ldTypes: p.ldTypes, imgs: p.imgs?.length, noAlt: p.imgs?.filter((i) => i.alt == null).length, linksOut: p.links?.filter((x) => x.inMain && x.href.startsWith('/')).length });
  fs.writeFileSync(
    jsonOut,
    JSON.stringify(
      {
        date: new Date().toISOString().slice(0, 10),
        dist: { pages: d.indexable.map(slim), issues: d.issues, external: [...d.extLinks.keys()] },
        live: l && { issues: l.issues, variants: l.variants, old: l.old, robots: l.robots, pages: l.pages.map((p) => ({ path: p.path, status: p.status, ms: p.ms, bytes: p.bytes, cache: p.headers['cache-control'], encoding: p.headers['content-encoding'], title: p.title })) },
      },
      null,
      1
    )
  );
  console.log(`\ndétail écrit dans ${jsonOut}`);
}
process.exitCode = d.issues.some((i) => i.level === 'error') || l?.issues.some((i) => i.level === 'error') ? 1 : 0;
