/**
 * Each page carries its own styles (30 December 2026).
 *
 * The style sheet of the site weighs 209 KB and no page uses more than half of it. A visitor who
 * arrived from Google waited for the page, then for that whole file, before seeing anything. Here,
 * once the pages are written, each one receives in its <head> the rules it can use, and nothing else
 * to wait for.
 *
 * A rule stays when every class, id and attribute it names is written in the page, or is a word of
 * the scripts that page can load (what they create or switch on later: « is-open », `dataset.choix`,
 * `slot--${kind}`…). In doubt, it stays. The whole file is still written in /assets/.
 *
 * STYLES=fichier npm run build : the pages keep their link to the whole file (private previews).
 */
import fs from 'node:fs';
import path from 'node:path';

const NESTED = /^@(media|supports|container|layer|scope|starting-style)\b/;

/** the pieces of script that a page loads only when it holds something (src/js/main.js); a drawn scene
 *  (src/js/scenes/<name>.js) goes with `data-scene="<name>"`. Any other piece counts for every page */
const ONLY = {
  'src/js/film.js': 'data-film',
  'src/js/tour/index.js': 'data-tour',
  'src/js/booking.js': 'data-booking',
  'src/js/gift.js': 'data-gift',
  'src/js/premium.js': 'data-premium',
  'src/js/card3d.js': 'data-card3d',
  'src/js/quote-accept.js': 'data-quote-accept',
  'src/js/tint-simple.js': 'data-tint-simple',
  'src/js/sim/index.js': 'data-sim',
  'src/js/galerie.js': 'data-galerie',
  'src/js/instagram.js': 'data-insta',
  'src/js/scenes/index.js': 'data-scene',
};
const needs = (source) => ONLY[source] || (/^src\/js\/scenes\/(\w+)\.js$/.exec(source) || []).slice(1).map((name) => `data-scene="${name}"`)[0];

/** a style sheet as a tree: { head, inner } (@media…), { head, body } (rules, @font-face…), { head, line } */
export function parse(css) {
  let i = 0;
  const string = (q) => {
    i++;
    while (i < css.length && css[i] !== q) i += css[i] === '\\' ? 2 : 1;
    i++;
  };
  /** moves to the first of `ends` outside strings and brackets */
  const until = (ends) => {
    let deep = 0;
    while (i < css.length) {
      const c = css[i];
      if (c === '"' || c === "'") {
        string(c);
        continue;
      }
      if (c === '\\') {
        i += 2;
        continue;
      }
      if (!deep && ends.includes(c)) return;
      if (c === '(' || c === '[' || c === '{') deep++;
      if (c === ')' || c === ']' || c === '}') deep--;
      i++;
    }
  };
  const block = () => {
    const out = [];
    while (i < css.length) {
      if (/\s/.test(css[i])) {
        i++;
        continue;
      }
      if (css.startsWith('/*', i)) {
        i = css.indexOf('*/', i) + 2;
        continue;
      }
      if (css[i] === '}') {
        i++;
        return out;
      }
      const from = i;
      until('{;');
      const head = css.slice(from, i).trim();
      const line = css[i] !== '{';
      i++;
      if (line) out.push({ head, line });
      else if (NESTED.test(head)) out.push({ head, inner: block() });
      else {
        const start = i;
        until('}');
        out.push({ head, body: css.slice(start, i) });
        i++;
      }
    }
    return out;
  };
  return block();
}

const print = (list) => list.map((n) => (n.line ? `${n.head};` : `${n.head}{${n.inner ? print(n.inner) : n.body}}`)).join('');

/** « a, b(c, d) » → ['a', 'b(c, d)'] */
function list(text) {
  const out = [];
  let deep = 0;
  let from = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"' || c === "'") while (text[++i] !== c) if (text[i] === '\\') i++;
    if (c === '\\') i++;
    if (c === '(' || c === '[') deep++;
    else if (c === ')' || c === ']') deep--;
    else if (c === ',' && !deep) {
      out.push(text.slice(from, i));
      from = i + 1;
    }
  }
  return [...out, text.slice(from)].map((s) => s.trim()).filter(Boolean);
}

/** can this selector ever match? `has(name)`: this class, id or attribute may exist in the page */
export function possible(selector, has) {
  let rest = '';
  for (let i = 0; i < selector.length; ) {
    // :is() and :where() need one of their choices; what :not(), :has()… say is not looked at
    const m = /^:([\w-]+)\(/.exec(selector.slice(i));
    if (!m || selector[i - 1] === ':') {
      rest += selector[i++];
      continue;
    }
    const from = i + m[0].length;
    let deep = 1;
    for (i = from; deep; i++) deep += selector[i] === '(' ? 1 : selector[i] === ')' ? -1 : 0;
    if (/^(is|where)$/.test(m[1]) && !list(selector.slice(from, i - 1)).some((s) => possible(s, has))) return false;
  }
  for (const m of rest.matchAll(/\[([\w-]+)[^\]]*\]|[.#]((?:\\.|[\w-])+)/g)) if (!has((m[1] || m[2]).replaceAll('\\', ''))) return false;
  return true;
}

/** everything a script can name: its words, `dataset.unMot` as « data-un-mot », and the beginnings
 *  and ends of the names it builds (« slot--${kind} », "is-" + state, « ${name}--on ») */
export function wordsOf(script, found = { words: new Set(), starts: new Set(), ends: new Set() }) {
  for (const m of script.matchAll(/[A-Za-z_][\w-]*/g)) found.words.add(m[0]);
  for (const m of script.matchAll(/\bdataset\.(\w+)/g)) found.words.add('data-' + m[1].replace(/[A-Z]/g, (c) => '-' + c.toLowerCase()));
  for (const m of script.matchAll(/([A-Za-z_][\w-]*-)(?:\$\{|["'`]\s*\+)/g)) found.starts.add(m[1]);
  for (const m of script.matchAll(/(?:\}|\+\s*["'`])(-[\w-]*\w)/g)) found.ends.add(m[1]);
  return found;
}

/** the names written in a page: classes, ids, attributes, and the words of its small scripts */
function namesOf(html) {
  const names = new Set();
  for (const m of html.matchAll(/\s(?:class|id)=(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)) for (const c of (m[1] ?? m[2] ?? m[3]).split(/\s+/)) names.add(c);
  for (const m of html.matchAll(/\s([a-z][\w:-]*)(?=[=\s/>])/g)) names.add(m[1]);
  for (const m of html.matchAll(/<script(?![^>]*ld\+json)[^>]*>([\s\S]*?)<\/script>/g)) for (const w of wordsOf(m[1]).words) names.add(w);
  return names;
}

function pagesIn(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const file = path.join(dir, e.name);
    return e.isDirectory() ? (['assets', 'img', 'models', 'stills', 'video', 'map'].includes(e.name) ? [] : pagesIn(file)) : e.name.endsWith('.html') ? [file] : [];
  });
}

/** `outputs`: what esbuild wrote (metafile), to know which script loads which.
 *  @returns {{ pages: number, whole: number, least: number, most: number }} sizes in bytes */
export function ownStyles(out, cssHref, outputs) {
  const link = `<link rel="stylesheet" href="${cssHref}">`;
  const css = fs.readFileSync(path.join(out, cssHref), 'utf8');
  const tree = parse(css);
  if (print(tree).length < css.replace(/\/\*[\s\S]*?\*\//g, '').trim().length * 0.995) throw new Error('styles.mjs: the style sheet was not read whole');

  // Safari never takes an italic file for a text that is not italic: the words in Instrument Serif,
  // of which the site only has the italic, would fall back to another font there
  const upright = (nodes) => nodes.flatMap((n) => (n.inner ? upright(n.inner) : n.body && /(^|[;{\s])font(-family)?:[^;]*--font-serif/.test(n.body) && !n.body.includes('italic') ? [n.head] : []));
  if (upright(tree).length) throw new Error(`styles.mjs: say « font-style: italic » with --font-serif: ${upright(tree).join(' | ')}`);

  /** the scripts a page can load, from src/js/main.js on, those loaded on demand included (the client
   *  app has its own styles) */
  const start = Object.keys(outputs).find((f) => outputs[f].entryPoint === 'src/js/main.js');
  // (a condition of ONLY that main.js no longer reads would take away styles that serve)
  const said = wordsOf(fs.readFileSync(start, 'utf8')).words;
  for (const [file, mark] of Object.entries(ONLY)) if (!said.has(mark)) throw new Error(`styles.mjs: src/js/main.js no longer loads ${file} on « ${mark} »`);
  const reach = (html) => {
    const seen = new Set();
    const go = (file) => {
      if (seen.has(file) || !outputs[file] || !file.endsWith('.js')) return;
      seen.add(file);
      for (const i of outputs[file].imports) {
        const mark = i.kind === 'dynamic-import' && needs(outputs[i.path]?.entryPoint);
        if (!mark || html.includes(mark)) go(i.path);
      }
    };
    go(start);
    return [...seen].sort();
  };
  const known = new Map();
  /** may this name come from one of these scripts? */
  const fromScripts = (files) => {
    const key = files.join();
    if (!known.has(key)) {
      const found = wordsOf('');
      for (const f of files) wordsOf(fs.readFileSync(f, 'utf8'), found);
      const starts = [...found.starts].filter((s) => s.length > 2);
      const ends = [...found.ends].filter((s) => s.length > 2);
      const names = new Map();
      known.set(key, {
        words: found.words,
        has(name) {
          if (!names.has(name)) names.set(name, found.words.has(name) || starts.some((s) => name.startsWith(s)) || ends.some((s) => name.endsWith(s)));
          return names.get(name);
        },
      });
    }
    return known.get(key);
  };

  const sizes = [];
  for (const file of pagesIn(out)) {
    const html = fs.readFileSync(file, 'utf8');
    if (!html.includes(link)) continue;
    const names = namesOf(html);
    const scripts = fromScripts(reach(html));
    const has = (name) => names.has(name) || scripts.has(name);
    const kept = (nodes) =>
      nodes.flatMap((n) => {
        if (n.inner) {
          const inner = kept(n.inner);
          return inner.length ? [{ ...n, inner }] : [];
        }
        if (n.line || n.head[0] === '@') return [n];
        const head = list(n.head).filter((s) => possible(s, has));
        return head.length ? [{ ...n, head: head.join(',') }] : [];
      });
    const own = kept(tree);
    // the movements that a rule kept, or a script, starts by its name
    const used = new Set(print(own.filter((n) => !/^@(-webkit-)?keyframes/.test(n.head))).match(/[A-Za-z_][\w-]*/g));
    const text = print(own.filter((n) => !/^@(-webkit-)?keyframes/.test(n.head) || used.has(n.head.split(/\s+/)[1]) || scripts.words.has(n.head.split(/\s+/)[1])));
    if (/<\/style/i.test(text)) throw new Error('styles.mjs: « </style » in the styles');
    fs.writeFileSync(file, html.replace(link, () => `<style data-styles="${cssHref}">${text}</style>`));
    sizes.push(text.length);
  }
  return { pages: sizes.length, whole: css.length, least: Math.min(...sizes), most: Math.max(...sizes) };
}
