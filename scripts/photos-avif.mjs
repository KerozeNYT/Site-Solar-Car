// The header photo of a page in AVIF, half the weight of the WebP: what a phone shows first on a guide,
// a job or a service without a scene, and what a computer shows across the whole page
// (src/templates/pages.js, heroPicture). Without the AVIF file a page shows the WebP, as before.
//
//   node scripts/photos-avif.mjs            the header photos of the built site (dist/) that have none yet
//   node scripts/photos-avif.mjs <id> …     these ones, again
//
// Made from the WebP files of public/img/realisations/: the originals are not in the repository.
// About ten seconds a file.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const dir = path.join(root, 'public', 'img', 'realisations');
const asked = process.argv.slice(2);

/** the photo at the top of each page of the built site */
function heads() {
  const ids = new Set();
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const f = path.join(d, e.name);
      if (e.isDirectory()) walk(f);
      else if (e.name === 'index.html') {
        const box = /<div class="(?:service-hero__media|guide__media)[^>]*>([\s\S]*?)<\/div>/.exec(fs.readFileSync(f, 'utf8'));
        const id = box && /\/img\/realisations\/([\w-]+?)-(?:wide-)?\d+\./.exec(box[1]);
        if (id) ids.add(id[1]);
      }
    }
  };
  walk(path.join(root, 'dist'));
  return [...ids];
}

for (const id of asked.length ? asked : heads()) {
  const files = [
    ['-1280.webp', '-960.avif', { width: 960 }, 48],
    ['-wide-1600.webp', '-wide-960.avif', { width: 960 }, 52],
    ['-wide-1600.webp', '-wide-1600.avif', {}, 52],
  ];
  for (const [from, to, size, quality] of files) {
    const src = path.join(dir, id + from);
    const out = path.join(dir, id + to);
    if (!fs.existsSync(src) || (!asked.length && fs.existsSync(out))) continue;
    await sharp(src).resize(size).avif({ quality, effort: 6 }).toFile(out);
    console.log(`${id}${to}: ${Math.round(fs.statSync(out).size / 1024)} KB (${from} ${Math.round(fs.statSync(src).size / 1024)} KB)`);
  }
}
