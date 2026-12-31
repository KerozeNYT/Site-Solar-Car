// French spacing, written into the finished pages (scripts/build.mjs) so that the texts of content/
// stay typed with plain spaces: a no-break space before ; : ! ? » % €, after «, inside a number
// (1 200), before its unit or its month. On a phone, no line starts with a colon or a euro sign.
// In the titles, the hyphenated words stay whole (keepWhole).
// Tags, scripts, styles and form fields are left as they are; the dates of content/lastmod.json are
// worked out before (scripts/render.mjs): a space changes no page's date.
import fs from 'node:fs';
import path from 'node:path';

export const spacing = (html) =>
  html.replace(/<!--[\s\S]*?-->|<(script|style|textarea|title)\b[\s\S]*?<\/\1>|<\/?[a-zA-Z!](?:"[^"]*"|'[^']*'|[^'">])*>|[^<]+/g, (part) =>
    part[0] === '<'
      ? part
      : part
          .replace(/ (?=[;:!?»%€](?![\w-]))/g, '\u00a0')
          .replace(/« /g, '«\u00a0')
          .replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u00a0')
          .replace(/(\d) (?=(?:km|h|min|mm|cm|ans|mois)(?![\wà-ÿ]))/g, '$1\u00a0')
          .replace(/n° (?=\d)/g, 'n°\u00a0')
          // « l’atelier est / à 15 min », and the names cut in two: « La / Riche », « AMG C / 63 »
          .replace(/ à (?=\d+\u00a0min)/g, ' à\u00a0')
          // « de 13 h / à 17 h »
          .replace(/(\d\u00a0h) à[ \u00a0](?=\d+\u00a0h)/g, '$1\u00a0à\u00a0')
          .replace(/(^|[\s(«’])La Riche(?![\wà-ÿ])/g, '$1La\u00a0Riche')
          .replace(/(AMG [A-Z]) (?=\d)/g, '$1\u00a0')
          // « 25 décembre » : the day stays with its month
          .replace(/(\d|1er) (?=(?:janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre)(?![\wà-ÿ]))/g, '$1\u00a0'),
  );

/** the narrowest screen, in pixels, whose line holds a run of n characters in a title (measured on
 *  phones, where an h1 is 38 px high and an h2 30 px); 0 = every phone */
const holds = (n, tag) => (tag === 'h1' ? (n <= 15 ? 0 : n <= 16 ? 340 : n <= 21 ? 400 : 460) : tag === 'h2' ? (n <= 19 ? 0 : n <= 21 ? 340 : 400) : 0);
/** « efface-t-il », « rendez-vous »: a browser may end a line on their hyphen, and a title then reads
 *  « rendez- / vous ». Each hyphenated word of a title (h1 to h4) goes in a <span class="nb"> that
 *  does not break (src/styles/main.css). The text itself does not change, for the search engines
 *  neither. A long name (« Saint-Pierre-des-Corps : ») does not fit on the line of a small phone: its
 *  class says from which width it stays whole (`nb-340`, `nb-400`, `nb-460`). What counts is the whole
 *  run up to the plain spaces around the word, with the colon and its no-break space. */
export const keepWhole = (html) =>
  html.replace(/<!--[\s\S]*?-->|<(script|style|textarea|title|template)\b[\s\S]*?<\/\1>|<(h[1-4])\b(?:"[^"]*"|[^">])*>[\s\S]*?<\/\2>/g, (part, skip, tag) => {
    if (!tag) return part;
    const read = (h) => h.replace(/<br\b[^>]*>/g, ' ').replace(/<(?:"[^"]*"|[^">])*>/g, '').replace(/&#?\w+;/g, '_');
    return part.replace(/<(?:"[^"]*"|[^">])*>|&#?\w+;|[^<&]+/g, (x, at) =>
      x[0] === '<' || x[0] === '&'
        ? x
        : x.replace(/[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)+/gu, (word, i) => {
            const before = read(part.slice(0, at + i)).match(/[^ \n\t]*$/)[0];
            const after = read(part.slice(at + i + word.length)).match(/^[^ \n\t]*/)[0];
            const from = holds(before.length + word.length + after.length, tag);
            return `<span class="nb${from ? ` nb-${from}` : ''}">${word}</span>`;
          }),
    );
  });

/** every page of the site, except the client app and the design tests; returns how many changed */
export function spaceAll(out) {
  let n = 0;
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const f = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (!/^(appli|design)$/.test(path.relative(out, f))) walk(f);
      } else if (e.name === 'index.html' || e.name === '404.html') {
        const html = fs.readFileSync(f, 'utf8');
        const done = keepWhole(spacing(html));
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
