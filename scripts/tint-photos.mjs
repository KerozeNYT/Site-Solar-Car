// Web files of the window tint simulator visuals (content/tint-photos.js explains the naming):
//   assets-src/vitres/<vehicle>-<angle>-<windows>.*  ->  public/img/vitres/…-960.webp, -1600.webp
// and public/img/vitres/manifest.json, read by the page. When the cut-out version of a picture
// exists (assets-src/vitres-detoure/, made by scripts/tint-cutout.py: the car alone, transparent
// around it, its shadow on the ground), it is the one used: the car stands on the page itself.
//   node scripts/tint-photos.mjs
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import sharp from 'sharp';
import { tintPhotos } from '../content/tint-photos.js';
import { tintVehicles } from '../content/pricing.js';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const src = path.join(root, 'assets-src/vitres');
const cut = path.join(root, 'assets-src/vitres-detoure');
const cutFiles = fs.existsSync(cut) ? fs.readdirSync(cut) : [];
const out = path.join(root, 'public/img/vitres');
fs.mkdirSync(out, { recursive: true });
const files = fs.existsSync(src) ? fs.readdirSync(src) : [];
const ANGLES = ['34', 'profil'];
const WINDOWS = ['arriere', 'avant', 'complet'];

const manifest = { credit: tintPhotos.credit || '', cars: {} };
const missing = [];
for (const v of tintVehicles) {
  let size = null;
  let complete = true;
  for (const angle of ANGLES)
    for (const win of WINDOWS) {
      const name = `${v.id}-${angle}-${win}`;
      const file = files.find((f) => f.replace(/\.(png|jpe?g|webp)$/i, '') === name);
      if (!file) {
        missing.push(name);
        complete = false;
        continue;
      }
      const cutFile = cutFiles.find((f) => f.replace(/\.(png|webp)$/i, '') === name);
      const input = cutFile ? path.join(cut, cutFile) : path.join(src, file);
      const meta = await sharp(input).metadata();
      size ??= { w: meta.width, h: meta.height };
      for (const w of [960, 1600]) await sharp(input).rotate().resize({ width: Math.min(w, meta.width) }).webp({ quality: 84, alphaQuality: 90, effort: 6 }).toFile(path.join(out, `${name}-${w}.webp`));
    }
  if (complete) manifest.cars[v.id] = size;
}
// the pictures' version (a fingerprint of the web files): added to their addresses (?v=), so that a
// browser that kept the previous pictures (cached a week, public/_headers) loads the new ones
const hash = crypto.createHash('sha1');
for (const f of fs.readdirSync(out).filter((f) => f.endsWith('.webp') || f.endsWith('.jpg')).sort()) hash.update(f).update(fs.readFileSync(path.join(out, f)));
manifest.v = hash.digest('hex').slice(0, 10);
fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify(manifest));
console.log(`${Object.keys(manifest.cars).length}/${tintVehicles.length} véhicules complets.`, missing.length ? `Manque ${missing.length} image(s) : ${missing.slice(0, 12).join(', ')}${missing.length > 12 ? '…' : ''}` : 'Tout est là : le mode simple s’affiche.');
