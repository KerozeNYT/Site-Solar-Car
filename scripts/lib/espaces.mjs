// French spacing, written into the finished pages (scripts/build.mjs) so that the texts of content/
// stay typed with plain spaces: a no-break space before ; : ! ? » % €, after «, inside a number
// (1 200), before its unit or its month. On a phone, no line starts with a colon or a euro sign.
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
          // « 25 décembre » : the day stays with its month
          .replace(/(\d|1er) (?=(?:janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre)(?![\wà-ÿ]))/g, '$1\u00a0'),
  );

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
        const done = spacing(html);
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
