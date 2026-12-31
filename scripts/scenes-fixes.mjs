/**
 * The still pictures of the drawn scenes (public/img/scenes/): what stays for whoever asked for
 * less motion, without JavaScript or without a graphics card. Drawn by the scenes' own code
 * (src/js/scenes/vernis.js) in a browser, then written as WebP, each under 90 KB, and as AVIF, a third
 * lighter or more: the one that nearly every browser takes.
 *
 *   node scripts/scenes-fixes.mjs [name…]     (needs Playwright and sharp)
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import * as esbuild from 'esbuild';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const out = path.join(root, 'public', 'img', 'scenes');
const need = (name) => {
  try {
    return createRequire(import.meta.url)(name);
  } catch {
    return createRequire('/opt/node22/lib/node_modules/')(name);
  }
};
const { chromium } = need('playwright');
const sharp = need('sharp');
/** the best quality that keeps the file light */
async function light(png, limit = 88 * 1024) {
  for (let quality = 80; ; quality -= 4) {
    const file = await sharp(png).webp({ quality, effort: 6, smartSubsample: true }).toBuffer();
    if (file.length <= limit || quality <= 30) return [file, quality];
  }
}
fs.mkdirSync(out, { recursive: true });
const { outputFiles } = await esbuild.build({ entryPoints: [path.join(root, 'src/js/scenes/fixes.js')], bundle: true, format: 'iife', globalName: 'F', write: false, target: 'es2022' });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('pageerror', (e) => console.error(e.message));
// the scenes ask for their files (the car, the emblem of the plate) as on the site
await page.route('http://scenes/**', (r) => {
  const file = path.join(root, 'public', new URL(r.request().url()).pathname);
  if (r.request().url() === 'http://scenes/') return r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>fixes</title>' });
  return fs.existsSync(file) ? r.fulfill({ path: file }) : r.fulfill({ status: 404, body: '' });
});
await page.goto('http://scenes/');
await page.addScriptTag({ content: outputFiles[0].text });
const asked = process.argv.slice(2);
for (const name of await page.evaluate(() => Object.keys(F.fixes))) {
  if (asked.length && !asked.includes(name)) continue;
  for (const [shape, w, h] of [['tall', 780, 1688], ['wide', 1600, 1000]]) {
    const data = await page.evaluate(([n, s, a, b]) => F.draw(n, s, a, b), [name, shape, w, h]);
    const file = path.join(out, `${name}-${shape}.webp`);
    const [picture, quality] = await light(Buffer.from(data.split(',')[1], 'base64'));
    fs.writeFileSync(file, picture);
    const avif = await sharp(Buffer.from(data.split(',')[1], 'base64')).avif({ quality: 48, effort: 6 }).toBuffer();
    fs.writeFileSync(file.replace(/webp$/, 'avif'), avif);
    console.log(path.relative(root, file), Math.round(picture.length / 1024), 'Ko', 'q', quality, '| AVIF', Math.round(avif.length / 1024), 'Ko');
  }
}
await browser.close();
