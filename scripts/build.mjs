// Production build: bundles JS/CSS with content hashes, copies static files, renders pages.
import fs from 'node:fs';
import path from 'node:path';
import * as esbuild from 'esbuild';
import { renderSite } from './render.mjs';
import { rebase, markPreview } from './rebase.mjs';
import { redirects } from '../content/redirects.js';
import { business } from '../content/site.js';
import { addBeacon, applyCsp, htaccessBlock, writeHeadersFile, writeSecurityTxt } from './security.mjs';
import { writeFicheGoogle } from './fiche-google.mjs';
import { splitLarge } from './media-parts.mjs';
import { spaceAll } from './lib/espaces.mjs';
import { ownStyles } from './styles.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const out = path.join(root, 'dist');
const dev = process.argv.includes('--dev');

/** `import css from './x.css?texte'`: styles carried by the script that needs them (a window few
 *  visitors open), as text, instead of weighing on every page */
const carried = {
  name: 'css-texte',
  setup(b) {
    b.onResolve({ filter: /\.css\?texte$/ }, (a) => ({ path: path.join(a.resolveDir, a.path.slice(0, -6)), namespace: 'css-texte' }));
    b.onLoad({ filter: /.*/, namespace: 'css-texte' }, async (a) => {
      const res = await esbuild.build({ entryPoints: [a.path], bundle: true, write: false, metafile: true, minify: true, target: ['es2020', 'safari15'], external: ['/img/*'] });
      return { contents: res.outputFiles[0].text.trim(), loader: 'text', watchFiles: Object.keys(res.metafile.inputs).map((f) => path.resolve(f)) };
    });
  },
};

export async function bundle({ outdir = out, minify = true, hash = true, watch = false } = {}) {
  const opts = {
    // the client app (www.solarcar37.fr/appli/) has its own script and style sheet
    entryPoints: { main: 'src/js/main.js', styles: 'src/styles/site.css', appli: 'src/js/appli/main.js', 'appli-styles': 'src/styles/appli.css' },
    absWorkingDir: root,
    bundle: true,
    splitting: true,
    format: 'esm',
    target: ['es2020', 'safari15'],
    outdir: path.join(outdir, 'assets'),
    entryNames: hash ? '[name]-[hash]' : '[name]',
    chunkNames: hash ? 'chunks/[name]-[hash]' : 'chunks/[name]',
    assetNames: hash ? 'files/[name]-[hash]' : 'files/[name]',
    loader: { '.woff2': 'file' },
    plugins: [carried],
    // (pictures named in a style sheet stay where they are, in public/img/)
    external: ['/img/*'],
    publicPath: '/assets',
    minify,
    metafile: true,
    legalComments: 'linked',
    logLevel: 'warning',
  };
  if (watch) return esbuild.context(opts);
  return esbuild.build(opts);
}

export function assetsFrom(meta, outdir = out) {
  const rel = (p) => '/' + path.relative(outdir, path.join(root, p)).split(path.sep).join('/');
  let js;
  let css;
  let appliJs;
  let appliCss;
  // fonts used by the first screen, preloaded (text, italic serif of the titles, mono of the labels)
  const FIRST = ['geist-latin-wght-normal', 'instrument-serif-latin-400-italic', 'geist-mono-latin-wght-normal'];
  const fonts = [];
  // the wide sans of the home page's title (its letters only), preloaded on that page only
  let titleFont;
  for (const [file, info] of Object.entries(meta.outputs)) {
    if (file.includes('/archivo-titre-') && file.endsWith('.woff2')) titleFont = rel(file);
    if (info.entryPoint === 'src/js/main.js') js = rel(file);
    if (file.endsWith('.css') && info.entryPoint === 'src/styles/site.css') css = rel(file);
    if (info.entryPoint === 'src/js/appli/main.js') appliJs = rel(file);
    if (file.endsWith('.css') && info.entryPoint === 'src/styles/appli.css') appliCss = rel(file);
    const i = FIRST.findIndex((f) => file.includes(`/${f}-`) && file.endsWith('.woff2'));
    if (i >= 0) fonts[i] = rel(file);
  }
  return { js, css, fonts: fonts.filter(Boolean), font: fonts[0], titleFont, appliJs, appliCss, passage: passage() };
}

/** the small script that carries a photo from one page to the next, written in the <head> of the pages */
const passage = () => esbuild.transformSync(fs.readFileSync(path.join(root, 'src/js/passage.js'), 'utf8'), { minify: true, target: ['es2020', 'safari15'] }).code.trim();

export function copyDir(src, dst) {
  if (!fs.existsSync(src)) return;
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name);
    const d = path.join(dst, e.name);
    if (e.isDirectory()) {
      fs.mkdirSync(d, { recursive: true });
      copyDir(s, d);
    } else fs.copyFileSync(s, d);
  }
}

/** 301s from the previous site's pages (content/redirects.js), for the usual hosts */
function writeRedirects(dir, csp) {
  const site = 'https://www.solarcar37.fr';
  fs.writeFileSync(
    path.join(dir, '_redirects'),
    // (the same page with its trailing slash is left to the host, which adds it itself: a rule
    // for it could loop)
    // (Cloudflare Pages: plain 301, its rules come before the files; Netlify's « 301! » is refused there)
    // (each moved page also with a trailing slash, 14 December 2026: /feux-teintes/ went through
    // the host's own 308 to /feux-teintes first, two hops for Google)
    ['# Cloudflare Pages / Netlify: pages of the previous site (content/redirects.js)', ...redirects.filter((r) => r.to !== r.from + '/').flatMap((r) => [`${r.from} ${r.to} 301`, `${r.from}/ ${r.to} 301`]), ''].join('\n')
  );
  fs.writeFileSync(
    path.join(dir, '.htaccess'),
    [
      '# Apache / OVH: https and www, then the pages of the previous site (content/redirects.js)',
      'RewriteEngine On',
      'RewriteCond %{HTTPS} off [OR]',
      'RewriteCond %{HTTP_HOST} !^www\\. [NC]',
      'RewriteRule ^ https://www.solarcar37.fr%{REQUEST_URI} [L,R=301]',
      // (NE: a « #commune » of the target stays a fragment, not %23)
      ...redirects.map((r) => `RewriteRule ^${r.from.slice(1).replace(/[.+-]/g, (c) => '\\' + c)}${r.to === r.from + '/' ? '' : '/?'}$ ${r.to} [L,R=301${r.to.includes('#') ? ',NE' : ''}]`),
      'ErrorDocument 404 /404.html',
      '',
      ...htaccessBlock(csp),
      '',
    ].join('\n')
  );
  // hosts without redirect rules (GitHub Pages): a page at each old address that moves on
  for (const r of redirects) {
    const file = path.join(dir, r.from.slice(1) + '.html');
    if (fs.existsSync(file) || fs.existsSync(path.join(dir, r.from.slice(1), 'index.html')) && r.to === r.from + '/') continue;
    fs.writeFileSync(
      file,
      `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Page déplacée</title><link rel="canonical" href="${site}${r.to}"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=${r.to}"></head><body><p>Cette page a déménagé : <a href="${r.to}">continuer</a>.</p></body></html>\n`
    );
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  const res = await bundle({ minify: !dev });
  copyDir(path.join(root, 'public'), out);
  // the film's largest versions, cut for hosts that limit the size of a file (scripts/media-parts.mjs)
  const cut = splitLarge(out);
  if (Object.keys(cut).length) console.log('cut', Object.entries(cut).map(([f, n]) => `${f} (${n} parts)`).join(', '));
  // the photos sent to the Google Business Profile, one a week (booking/fiche-google.js)
  console.log('fiche-google', await writeFicheGoogle(out), 'photos');
  const assets = assetsFrom(res.metafile);
  const pages = await renderSite(out, assets);
  console.log('espaces', spaceAll(out), 'pages');
  // each page carries the part of the style sheet it can use (STYLES=fichier: it keeps the link)
  if (!dev && process.env.STYLES !== 'fichier') {
    const s = ownStyles(out, assets.css, res.metafile.outputs);
    console.log('styles', s.pages, 'pages,', Math.round(s.least / 1024), 'to', Math.round(s.most / 1024), 'KB each instead of', Math.round(s.whole / 1024));
  }
  // sub-folder hosting (GitHub Pages preview): SITE_BASE=/Site-Solar-Car/ ; PREVIEW=1 = noindex
  const base = process.env.SITE_BASE || '/';
  if (base !== '/') console.log('base', base, rebase(out, base).files, 'files');
  if (process.env.PREVIEW) markPreview(out);
  // Cloudflare Web Analytics (production, when configured), then the Content-Security-Policy in
  // every page, then the host files that carry the full headers
  addBeacon(out, business);
  const csp = applyCsp(out, business);
  if (!process.env.PREVIEW) {
    writeRedirects(out, csp);
    writeHeadersFile(out, csp);
    writeSecurityTxt(out, business);
  }
  const size = (f) => (fs.statSync(path.join(out, f)).size / 1024).toFixed(1) + ' KB';
  const list = (v) => [].concat(v).map((f) => `${f} (${size(f)})`).join(', ');
  console.log('assets', Object.fromEntries(Object.entries(assets).map(([k, v]) => [k, k === 'passage' ? `${(v.length / 1024).toFixed(1)} KB in each page` : list(v)])));
  console.log('pages', pages.length, pages.join(', '));
}
