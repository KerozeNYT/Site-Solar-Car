// The still pictures of the 3D workshop (the first picture of every page, docs/MONDE-3D.md), written
// for the web from the PNG files drawn by the world itself:
//   node scripts/monde-images.mjs <folder of <view>.png (1920 × 1080) and <view>-tall.png (1080 × 1920)>
// Each view: AVIF in two sizes per shape, and one WebP per shape for the browsers without AVIF.
// A view that no page of dist/ uses any more is named at the end (nothing is deleted).
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const from = process.argv[2];
if (!from) {
  console.error('usage: node scripts/monde-images.mjs <folder of PNG files>');
  process.exit(1);
}
const out = path.resolve('public/monde/vues');
fs.mkdirSync(out, { recursive: true });

const used = new Set();
const walk = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith('.html')) for (const m of fs.readFileSync(p, 'utf8').matchAll(/monde\/vues\/([a-z0-9-]+?)-1280\./g)) used.add(m[1]);
  }
};
walk('dist');

const AVIF = { quality: 54, effort: 4, chromaSubsampling: '4:2:0' };
const jobs = [];
for (const v of [...used].sort())
  for (const tall of [false, true]) {
    const src = path.join(from, `${v}${tall ? '-tall' : ''}.png`);
    if (!fs.existsSync(src)) {
      console.log('no picture for', path.basename(src));
      continue;
    }
    for (const [w, ext] of tall ? [[1080, 'avif'], [720, 'avif'], [720, 'webp']] : [[1920, 'avif'], [1280, 'avif'], [1280, 'webp']]) {
      const file = path.join(out, `${v}${tall ? '-tall' : ''}-${w}.${ext}`);
      if (fs.existsSync(file) && fs.statSync(file).mtimeMs > fs.statSync(src).mtimeMs) continue;
      jobs.push(() => {
        const img = sharp(src).removeAlpha().resize(w);
        return (ext === 'avif' ? img.avif(AVIF) : img.webp({ quality: 78, effort: 6 })).toFile(file);
      });
    }
  }
const t0 = Date.now();
const n = jobs.length;
await Promise.all([0, 1, 2].map(async () => { while (jobs.length) await jobs.shift()(); }));
const files = fs.readdirSync(out);
const size = files.reduce((s, f) => s + fs.statSync(path.join(out, f)).size, 0);
console.log(`${used.size} views, ${n} files written in ${Math.round((Date.now() - t0) / 1000)} s, ${(size / 2 ** 20).toFixed(1)} MiB in all`);
const old = files.filter((f) => !used.has(f.replace(/(-tall)?-\d+\.(avif|webp)$/, '')));
if (old.length) console.log('no longer used:', old.join(' '));
