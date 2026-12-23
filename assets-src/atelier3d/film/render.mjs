// node render.mjs still <w> <h> t1,t2,…  |  node render.mjs seq <dir> <w> <h> <fps> <from> <to>   (LIGHT=atelier-1024)
import { bundle, SITE } from '../maquette/esb.mjs';
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const D = path.dirname(new URL(import.meta.url).pathname); process.chdir(D);
const js = `out/page-${process.pid}.js`; await bundle('page.js', js);
const LIGHT = process.env.LIGHT || 'atelier-1024';
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]);
  if (u === '/') return r.setHeader('content-type', 'text/html'), r.end(`<!doctype html><style>*{margin:0}canvas{display:block;width:100vw;height:100vh}</style><canvas></canvas><script type=module src=/${js}></script>`);
  u = u.replace(/^\/atelier\//, `/${LIGHT}/`);
  const f = [path.join(D, u), SITE + '/public' + u, SITE + u].find((x) => fs.existsSync(x)); if (!f) return r.writeHead(404), r.end();
  r.setHeader('content-type', u.endsWith('.js') ? 'text/javascript' : u.endsWith('.webp') ? 'image/webp' : 'application/octet-stream'); fs.createReadStream(f).pipe(r); }).listen(0);
const [mode, ...a] = process.argv.slice(2);
const [w, h] = (mode === 'still' ? a : a.slice(1)).map(Number);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: w, height: h } }); p.setDefaultTimeout(240000);
p.on('console', (m) => /error|warn/i.test(m.type()) && console.log('  >', m.text().slice(0, 700))); p.on('pageerror', (e) => console.log('  !', e.message, (e.stack || '').slice(0, 400)));
await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => window.ready);
const save = (url, f) => { fs.writeFileSync(f + '.part', Buffer.from(url.split(',')[1], 'base64')); fs.renameSync(f + '.part', f); };
const T0 = Date.now();
if (mode === 'still') for (const t of a[2].split(',').map(Number)) { const t0 = Date.now(); save(await p.evaluate((t) => window.still(t), t), `out/s${h > w ? 'v' : ''}${t.toFixed(2)}.jpg`); console.log(t, Date.now() - t0, 'ms'); }
else { const dir = a[0], fps = +a[3], from = +a[4], to = +a[5]; fs.mkdirSync(dir, { recursive: true }); let n = 0;
  await p.evaluate((t) => window.renderFrame(t), from / fps);
  for (let i = from; i < to; i++) { const f = `${dir}/f${String(i).padStart(4, '0')}.jpg`; if (fs.existsSync(f)) continue; save(await p.evaluate((t) => window.frame(t), i / fps), f); if (++n % 24 === 0) console.log(i, ((Date.now() - T0) / n / 1000).toFixed(2), 's/image'); } }
console.log('fini', ((Date.now() - T0) / 1000).toFixed(0), 's'); await b.close(); srv.close(); fs.unlinkSync(js);
