// The site's icons (2 December 2026): the official shield, unchanged, large on a dark tile — what
// Google shows next to the site's name in its results (in a small circle), the browser tab, the
// home screen of a phone. Before, the shield sat small on a transparent background and blurred
// at 16 px.
//   - favicon.ico (16, 32 and 48 px inside), favicon-32/48/96/192.png: a rounded dark tile
//   - apple-touch-icon.png (180), icon-192/512.png (installed site): the full square (the phone
//     rounds it itself), the shield inside the safe zone of a « maskable » icon
// The shield stays inside the circle Google crops to (its corners at under half the width from the
// centre). Usage: node scripts/favicons.mjs
import path from 'node:path';
import fs from 'node:fs';
import sharp from 'sharp';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const pub = path.join(root, 'public');
const src = path.join(root, 'design/logo/official/solar-car-logo-officiel.png');
// the shield in the official file (as measured by scripts/logo-assets.mjs)
const SHIELD = { left: 296, top: 0, width: 642, height: 772 };
const M = 1024; // master size

const shield = await sharp(src).extract(SHIELD).trim().png().toBuffer();

/** the dark tile, a soft gold light behind the shield; `rounded`: corners for the tab icons */
const tile = (rounded) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${M}" height="${M}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c1d22"/><stop offset="1" stop-color="#07080a"/></linearGradient>
    <radialGradient id="glow" cx=".5" cy=".46" r=".5"><stop offset="0" stop-color="#c9922a" stop-opacity=".28"/><stop offset="1" stop-color="#c9922a" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="${M}" height="${M}" rx="${rounded ? M * 0.22 : 0}" fill="url(#bg)"/>
  <rect width="${M}" height="${M}" rx="${rounded ? M * 0.22 : 0}" fill="url(#glow)"/>
</svg>`);

async function master(rounded, scale) {
  const h = Math.round(M * scale);
  const s = await sharp(shield).resize({ height: h }).png().toBuffer();
  const { width: w } = await sharp(s).metadata();
  return sharp(tile(rounded))
    .composite([{ input: s, left: Math.round((M - w) / 2), top: Math.round((M - h) / 2) }])
    .png()
    .toBuffer();
}

// the tab icons: rounded, the shield at 72 % of the height; the installed icons: full square,
// 66 % (inside the 80 % safe circle of a maskable icon)
const roundM = await master(true, 0.72);
const squareM = await master(false, 0.66);
const size = (buf, n) => {
  const img = sharp(buf).resize(n, n, { kernel: 'lanczos3' });
  return (n <= 48 ? img.sharpen({ sigma: 0.5 }) : img).png({ compressionLevel: 9 }).toBuffer();
};

const files = {};
for (const n of [16, 32, 48, 96, 192]) files[n] = await size(roundM, n);
for (const n of [32, 48, 96, 192]) fs.writeFileSync(path.join(pub, `favicon-${n}.png`), files[n]);
for (const [name, n] of [
  ['apple-touch-icon.png', 180],
  ['icon-192.png', 192],
  ['icon-512.png', 512],
])
  fs.writeFileSync(path.join(pub, name), await size(squareM, n));

// favicon.ico: three PNG images (16, 32, 48), for the browsers and robots that ask /favicon.ico
const sizes = [16, 32, 48];
const head = Buffer.alloc(6 + 16 * sizes.length);
head.writeUInt16LE(0, 0);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(sizes.length, 4);
let offset = head.length;
sizes.forEach((n, i) => {
  const e = 6 + 16 * i;
  head.writeUInt8(n, e);
  head.writeUInt8(n, e + 1);
  head.writeUInt8(0, e + 2);
  head.writeUInt8(0, e + 3);
  head.writeUInt16LE(1, e + 4);
  head.writeUInt16LE(32, e + 6);
  head.writeUInt32LE(files[n].length, e + 8);
  head.writeUInt32LE(offset, e + 12);
  offset += files[n].length;
});
fs.writeFileSync(path.join(pub, 'favicon.ico'), Buffer.concat([head, ...sizes.map((n) => files[n])]));
console.log('wrote favicon.ico (16, 32, 48), favicon-32/48/96/192.png, apple-touch-icon.png, icon-192/512.png');
