// The workshop behind the pages (docs/MONDE-3D.md): written into the finished HTML, so that the
// page templates stay as they are. On every page: the fixed layer (a still picture of the first
// scene, the canvas over it), and on every part of the page the scene it asks for (`data-scene`,
// src/js/monde/scenes.js), the side its text stands on, and whether it takes the full width.
import fs from 'node:fs';
import path from 'node:path';
import { SCENES, KINDS, pageOf, shotName, stillOf } from '../../src/js/monde/scenes.js';
import { SHOTS } from '../../src/js/monde/shots.js';

// these keep their own look: the client app, the design tests, the pages of a payment under way
const LEFT_OUT = /^\/(appli|design)\//;
const WIDE = /\b(works-block|brands|reviews|insta|visit|related|cta-band|cov-feature|cov-films|offers-teaser|live-map|offer-cross|club-\w+|offer-how|intro|process|gallery)\b/;

const attr = (tag, name) => (tag.match(new RegExp(`\\b${name}="([^"]*)"`)) || [])[1] || '';
/** the side of the text: opposite the car */
export function sideOf(name) {
  const s = SHOTS[shotName(SCENES[name])]?.w;
  return !s || Math.abs(s.ox || 0) < 0.05 ? 'center' : s.ox > 0 ? 'left' : 'right';
}

export function dress(html, pagePath) {
  if (LEFT_OUT.test(pagePath) || !html.includes('<main id="contenu"')) return html;
  const P = pageOf(pagePath);
  const home = pagePath === '/';
  let n = 0;
  let last = P.hero || 'home/live';
  // a guide: its text is laid on a sheet too
  if (/^\/guides\/./.test(pagePath)) html = html.replace('<div class="section section--tight">', '<section class="section section--tight guide__text">').replace(/(<\/div>\s*<\/div>)(\s*<section class="faq section"|\s*<\/article>)/, (m, x, y) => x.replace(/<\/div>\s*$/, '</section>') + y);
  const pick = (tag, kind) => {
    const id = attr(tag, 'id');
    const cls = attr(tag, 'class');
    if (kind === 'hero') return P.hero;
    if (id && P.ids?.[id]) return P.ids[id];
    for (const [c, s] of Object.entries(P.cls || {})) if (new RegExp(`\\b${c}\\b`).test(cls)) return s;
    if (/\bprocess\b/.test(cls) && P.ids?.process) return P.ids.process;
    if (/\blaw\b/.test(cls) && P.ids?.law) return P.ids.law;
    for (const [c, s] of KINDS) if (new RegExp(`\\b${c}\\b`).test(cls)) return s;
    if (/\bsection--gift\b/.test(cls)) return last; // one line: the scene before goes on
    return P.seq[n++ % P.seq.length];
  };
  const a = html.indexOf('<main id="contenu"');
  const b = html.indexOf('</main>', a);
  let main = html.slice(a, b);
  let depth = 0;
  let first = true;
  main = main.replace(/<(\/?)(section|header)\b([^>]*)>/g, (all, close, name, rest, at, text) => {
    if (close) {
      depth--;
      return all;
    }
    const top = depth++ === 0;
    const cls = attr(rest, 'class');
    if (!top || (name === 'header' && !/service-hero|page-intro/.test(cls)) || /\bfilm\b/.test(cls)) return all;
    const box = (text.slice(at + all.length, at + all.length + 300).match(/^\s*<div class="([^"]*)"/) || [])[1] || '';
    // legal texts, the follow-up of a quote: read on a sheet from the first line
    const hero = !home && first && !/\b(prose|booking-done)\b/.test(box);
    first = false;
    const scene = pick(rest, hero ? 'hero' : '') || last;
    last = scene;
    let side = sideOf(scene);
    const list = scene === 'home/live'; // the list of services: words in the air, the car beside
    const wide = !list && (WIDE.test(cls) || /\b(offer|booking)(?![\w-])/.test(box) || side === 'center');
    if (hero && side === 'center') side = 'left';
    // its controls come with the 3D: their place is kept from the start
    if (hero && P.console) rest = rest.replace(/class="/, 'class="has-console ');
    return `<${name}${rest} data-scene="${scene}" data-side="${side}"${hero ? ' data-hero' : ''}${wide && !hero ? ' data-wide' : ''}${list || (/\bworks-block\b/.test(cls) && !hero) ? ' data-bare' : ''}>`;
  });
  // a long title in the opening: smaller letters
  main = main.replace(/<h1(?![^>]*data-long)([^>]*)>([\s\S]*?)<\/h1>/, (all, at, t) => (t.replace(/<[^>]+>/g, '').replace(/&[^;]+;/g, ' ').trim().length > 34 ? `<h1${at} data-long>${t}</h1>` : all));
  // in the titles, a short word with a hyphen (Mercedes-AMG, pare-brise, au-dessus) stays on one line
  main = main.replace(/<(h[1-3])([^>]*)>([\s\S]*?)<\/\1>/g, (all, h, at, t) => `<${h}${at}>${t.replace(/<[^>]+>|[^\s<>-]+(?:-[^\s<>-]+)+/g, (w) => (w[0] === '<' || w.length > 12 ? w : `<span class="nb">${w}</span>`))}</${h}>`);
  // the still picture under the canvas: what the page shows first, and all there is without 3D
  // (home page: it waits behind the film, whose first picture comes first)
  const v = stillOf(P);
  const set = (shape, sizes, ext) => sizes.map((w) => `/monde/vues/${v}${shape}-${w}.${ext} ${w}w`).join(', ');
  const wideSet = set('', [1280, 1920], 'avif');
  const tallSet = set('-tall', [720, 1080], 'avif');
  const wideSizes = 'max(100vw, 177.7vh)';
  const tallSizes = 'max(100vw, 56.25vh)';
  const layer = `<div class="monde" data-monde aria-hidden="true"><picture class="monde__still"><source media="(max-aspect-ratio: 1/1)" type="image/avif" srcset="${tallSet}" sizes="${tallSizes}"><source media="(max-aspect-ratio: 1/1)" srcset="/monde/vues/${v}-tall-720.webp"><source type="image/avif" srcset="${wideSet}" sizes="${wideSizes}"><img src="/monde/vues/${v}-1280.webp" alt="" width="2560" height="1440"${home ? ' loading="lazy" fetchpriority="low"' : ' fetchpriority="high"'} decoding="async"></picture><canvas class="monde__canvas"></canvas><span class="monde__shade"></span><span class="monde__grain"></span></div>`;
  let head = html.slice(0, a);
  head = head.replace(/<body class="([^"]*)"/, (m, c) => `<body class="${c} monde-on"`).replace(/(<body[^>]*>)/, `$1\n${layer}`);
  if (!head.includes('monde-on')) head = head.replace(/<body/, '<body class="monde-on"');
  // the real photo of the header becomes a small print: the first picture is the workshop's
  if (P.hero && !home) {
    head = head.replace(/<link rel="preload" as="image"[^>]*>\n?/g, '');
    head = head.replace(
      '<link rel="stylesheet"',
      `<link rel="preload" as="image" type="image/avif" href="/monde/vues/${v}-1280.avif" imagesrcset="${wideSet}" imagesizes="${wideSizes}" media="(min-aspect-ratio: 1/1)" fetchpriority="high">\n<link rel="preload" as="image" type="image/avif" href="/monde/vues/${v}-tall-720.avif" imagesrcset="${tallSet}" imagesizes="${tallSizes}" media="(max-aspect-ratio: 1/1)" fetchpriority="high">\n<link rel="stylesheet"`
    );
    main = main.replace(/(service-hero__media">[\s\S]*?<img[^>]*?) fetchpriority="high"/, '$1 loading="lazy"').replace(/(service-hero__media">[\s\S]*?<img[^>]*?) loading="eager"/, '$1');
  }
  return head + main + html.slice(b);
}

/**
 * French spacing in every text of the page: a no-break space before ; : ! ? » % €, after «, inside
 * a number (1 200) and before its unit, so that no line starts with a colon or a euro sign.
 * Tags, scripts and styles are left as they are.
 */
export const spacing = (html) =>
  html.replace(/<!--[\s\S]*?-->|<(script|style|textarea|title)\b[\s\S]*?<\/\1>|<\/?[a-zA-Z!](?:"[^"]*"|'[^']*'|[^'">])*>|[^<]+/g, (part) =>
    part[0] === '<'
      ? part
      : part
          .replace(/ (?=[;:!?»%€](?![\w-]))/g, '\u00a0')
          .replace(/« /g, '«\u00a0')
          .replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u00a0')
          .replace(/(\d) (?=(?:km|h|min|mm|cm|ans|mois)(?![\wà-ÿ]))/g, '$1\u00a0')
          .replace(/n° (?=\d)/g, 'n°\u00a0'),
  );

/** every page of the finished site */
export function dressAll(out) {
  let n = 0;
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const f = path.join(dir, e.name);
      if (e.isDirectory()) walk(f);
      else if (e.name === 'index.html' || e.name === '404.html') {
        const p = '/' + path.relative(out, e.name === '404.html' ? f : dir).split(path.sep).join('/');
        const url = p === '/' ? '/' : p.replace(/\/?$/, '/');
        const html = fs.readFileSync(f, 'utf8');
        const done = LEFT_OUT.test(url) ? html : spacing(dress(html, url));
        if (done !== html) {
          fs.writeFileSync(f, done);
          n++;
        }
      }
    }
  };
  walk(out);
  return n;
}
