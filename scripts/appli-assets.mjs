// The pictures of the client app (www.solarcar37.fr/appli/), drawn by the browser:
//   public/appli/icon-512.png, icon-192.png, icon-180.png, icon-maskable-512.png
//       its icon on a phone's home screen: the shield over a gold horizon (the app's own look)
//   public/appli/qr.svg
//       the QR code of https://www.solarcar37.fr/appli/ (shown on a computer by the app itself)
//   public/appli/og.jpg
//       1200 × 630, its share image: the app's first screen in a phone, the 10 € offered
//   public/appli/affiche-appli.pdf, affiche-appli.png
//       the A4 poster for the workshop: scan, install, 10 € offered
//
// Run after a build (it reads dist/): npm run build && node scripts/appli-assets.mjs && npm run build
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import QRCode from 'qrcode';
import sharp from 'sharp';
import { serve } from './serve.mjs';
import { business } from '../content/site.js';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const dist = path.join(root, 'dist');
const out = path.join(root, 'public', 'appli');
const PORT = 4622;
const URL_APP = 'https://www.solarcar37.fr/appli/';
if (!fs.existsSync(path.join(dist, 'appli', 'index.html'))) throw new Error('Run « npm run build » first: this script reads dist/.');
fs.mkdirSync(out, { recursive: true });

// the app's style sheet and fonts, from the built page
const html = fs.readFileSync(path.join(dist, 'appli', 'index.html'), 'utf8');
const css = html.match(/<link rel="stylesheet" href="([^"]+)">/)[1];
const fontLinks = [...html.matchAll(/<link rel="preload" href="([^"]+\.woff2)"[^>]*>/g)].map((m) => m[0]).join('');
const doc = (body, extra = '') => `<!doctype html><html lang="fr"><head><meta charset="utf-8">${fontLinks}<link rel="stylesheet" href="${css}"><style>
html,body{margin:0;background:#050608;min-height:0}
body{font-family:var(--font);color:var(--ink)}
${extra}</style></head><body>${body}</body></html>`;

// ---------------------------------------------------------------- the QR code (dark on light: any phone reads it)
const qrSvg = await QRCode.toString(URL_APP, { type: 'svg', margin: 0, errorCorrectionLevel: 'Q', color: { dark: '#0b0b0d', light: '#0000' } });
fs.writeFileSync(path.join(out, 'qr.svg'), qrSvg.replace('<svg ', '<svg role="img" aria-label="QR code de l’appli SOLAR CAR 37" '));
console.log('public/appli/qr.svg');
// the same QR code for the workshop's space (/atelier/appli), drawn inside its page
fs.writeFileSync(
  path.join(root, 'booking', 'assets', 'appli-qr.js'),
  `// The QR code of ${URL_APP} (made by scripts/appli-assets.mjs): the « Appli clients » page of the\n// workshop's space draws it\nexport default ${JSON.stringify(qrSvg.replace(/\n/g, ''))};\n`
);
console.log('booking/assets/appli-qr.js');

// ---------------------------------------------------------------- the icon
// the full square (the phone rounds it itself); the shield inside the 80 % safe circle of a
// « maskable » icon, so it can be cut round or square
const icon = (s, shield = 0.56) => `<div class="ic" style="width:${s}px;height:${s}px">
  <div class="ic__grid"></div><div class="ic__sun"></div><div class="ic__ring"></div>
  <img src="/img/brand/embleme-512.webp" alt="" style="height:${Math.round(s * shield)}px">
</div>`;
const iconCss = `.ic{position:relative;overflow:hidden;display:grid;place-items:center;
  background:radial-gradient(70% 55% at 50% 38%,rgba(227,194,122,.30),rgba(227,194,122,0) 70%),radial-gradient(60% 50% at 85% 100%,rgba(90,130,255,.20),rgba(0,0,0,0) 70%),linear-gradient(180deg,#17181d,#050608 78%)}
.ic__grid{position:absolute;left:-50%;right:-50%;bottom:-6%;height:46%;transform:perspective(40vw) rotateX(68deg);transform-origin:50% 100%;
  background-image:linear-gradient(rgba(227,194,122,.55) 2px,transparent 2px),linear-gradient(90deg,rgba(227,194,122,.45) 2px,transparent 2px);background-size:8.5% 22%;
  -webkit-mask-image:linear-gradient(to top,#000 20%,transparent 95%);opacity:.55}
.ic__sun{position:absolute;left:12%;right:12%;top:63%;height:2px;background:linear-gradient(90deg,transparent,#f1dca2,transparent);box-shadow:0 0 18px 4px rgba(227,194,122,.55)}
.ic__ring{position:absolute;inset:13%;border-radius:50%;border:2px solid rgba(227,194,122,.22);box-shadow:inset 0 0 40px rgba(227,194,122,.12)}
.ic img{position:relative;filter:drop-shadow(0 0 24px rgba(227,194,122,.55)) drop-shadow(0 8px 14px rgba(0,0,0,.8))}`;

// ---------------------------------------------------------------- the share image and the poster
const qrTile = (px) => `<div class="qr" style="width:${px}px;height:${px}px">${qrSvg.replace('<svg ', `<svg width="${px - 40}" height="${px - 40}" `)}</div>`;
const shareCss = `.qr{display:grid;place-items:center;background:#f6f3ec;border-radius:28px;box-shadow:0 0 0 2px rgba(227,194,122,.9),0 0 60px rgba(227,194,122,.45)}
.phone{position:relative;width:330px;height:714px;border-radius:52px;padding:12px;background:linear-gradient(145deg,#3a3b40,#0d0e10 40%,#26272b);box-shadow:0 0 0 2px #4a4b50,0 40px 90px -20px rgba(0,0,0,.9),0 0 120px -10px rgba(227,194,122,.35)}
.phone img{display:block;width:100%;height:100%;object-fit:cover;object-position:top;border-radius:41px}
.phone::after{content:'';position:absolute;left:50%;top:22px;width:96px;height:28px;margin-left:-48px;border-radius:20px;background:#000}
.k{margin:0;font:600 18px/1.3 var(--mono);letter-spacing:.2em;text-transform:uppercase;color:var(--gold)}
h1 em,h2 em{font-family:var(--serif);font-style:italic;font-weight:400;color:var(--gold)}
.big10{font:800 1em/1 var(--wide);font-stretch:118%;background:linear-gradient(180deg,#fff8e1,#e3c27a 55%,#a87c30);-webkit-background-clip:text;background-clip:text;color:transparent}`;

const og = (shotUrl) =>
  doc(
    `<div class="og"><div class="ax-bg"><div class="ax-aurora"><i></i><i></i><i></i><i></i></div><div class="ax-horizon"><div class="ax-grid"></div></div></div>
  <div class="og__text"><p class="k">L’appli officielle · Vouvray</p><h1>Votre voiture.<br><em>Votre atelier.</em><br>Dans la poche.</h1>
  <p class="og__gift"><span class="big10">10 €</span> offerts à l’installation</p>
  <img class="og__logo" src="/img/brand/logo-horizontal-clair-400.webp" alt=""></div>
  <div class="og__phone"><div class="phone" style="transform:scale(.8) rotate(-4deg)"><img src="${shotUrl}" alt=""></div></div></div>`,
    `${shareCss}.og{position:relative;width:1200px;height:630px;overflow:hidden;display:grid;grid-template-columns:1fr 420px;align-items:center;padding-left:72px;box-sizing:border-box}
.og .ax-bg{position:absolute}.og .ax-aurora i,.og .ax-grid{animation:none}
.og__text{position:relative;z-index:1}
.og h1{margin:16px 0 22px;font:650 66px/.98 var(--font);letter-spacing:-.04em}
.og__gift{margin:0;font:600 30px/1.2 var(--font);color:var(--ink-2)}.og__gift .big10{font-size:50px;margin-right:6px}
.og__logo{width:170px;margin-top:34px;display:block}
.og__phone{position:relative;z-index:1;display:grid;place-items:center;height:630px}`
  );

const poster = (shotUrl) =>
  doc(
    `<div class="pa"><div class="ax-bg"><div class="ax-aurora"><i></i><i></i><i></i><i></i></div><div class="ax-horizon"><div class="ax-grid"></div></div></div>
  <header class="pa__top"><img src="/img/brand/logo-horizontal-clair-400.webp" alt=""><span>Atelier de Vouvray</span></header>
  <p class="k">L’appli officielle</p>
  <h1>Votre voiture.<br><em>Votre atelier.</em><br>Dans la poche.</h1>
  <div class="pa__mid">
    <div class="phone" style="transform:rotate(-3deg)"><img src="${shotUrl}" alt=""></div>
    <div class="pa__scan">
      <p class="pa__gift"><span class="big10">10 €</span><span>offerts<br>à l’installation</span></p>
      ${qrTile(270)}
      <p class="pa__url">solarcar37.fr/appli</p>
    </div>
  </div>
  <ol class="pa__steps">
    <li><b>1</b><span><strong>Scannez</strong> le QR code avec l’appareil photo</span></li>
    <li><b>2</b><span><strong>Ajoutez l’appli</strong> à votre écran d’accueil</span></li>
    <li><b>3</b><span><strong>Ouvrez-la</strong> : votre bon de 10 € s’affiche</span></li>
  </ol>
  <ul class="pa__feat"><li>Réservez en 30 s</li><li>Votre voiture en 3D</li><li>Vos rendez-vous</li><li>Premium −10 %</li></ul>
  <footer class="pa__foot">${business.address?.street || '395 rue des Entrepreneurs'}, ${business.address?.postalCode || '37210'} ${business.address?.city || 'Vouvray'} · ${business.phone || '06 12 04 57 00'}<br><small>Bon de 10 € valable 6 mois sur une prestation réservée dans l’appli ou à l’atelier, un par client.</small></footer>
</div>`,
    `${shareCss}@page{size:A4;margin:0}
.pa{position:relative;width:210mm;height:297mm;overflow:hidden;box-sizing:border-box;padding:12mm 16mm 10mm;display:flex;flex-direction:column;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.pa .ax-bg{position:absolute}.pa .ax-aurora i,.pa .ax-grid,.pa .ax-grain{animation:none}
.pa>*:not(.ax-bg){position:relative;z-index:1}
.pa__top{display:flex;align-items:center;justify-content:space-between;margin-bottom:6mm}
.pa__top img{width:52mm}.pa__top span{font:600 11pt var(--mono);letter-spacing:.2em;text-transform:uppercase;color:var(--ink-2)}
.pa .k{font-size:12pt}
.pa h1{margin:3mm 0 0;font:650 38pt/.96 var(--font);letter-spacing:-.04em}
.pa__mid{display:grid;grid-template-columns:62mm 1fr;gap:8mm;align-items:center;margin:7mm 0 7mm}
.pa .phone{width:206px;height:446px;border-radius:34px;padding:8px;justify-self:center}
.pa .phone img{border-radius:27px}.pa .phone::after{top:15px;width:60px;height:18px;margin-left:-30px}
.pa__scan{display:grid;justify-items:center;gap:5mm}
.pa__gift{margin:0;display:flex;align-items:center;gap:4mm;font:600 17pt/1.1 var(--font);color:var(--ink)}
.pa__gift .big10{font-size:46pt}
.pa__url{margin:0;font:600 13pt var(--mono);letter-spacing:.1em;color:var(--gold-2)}
.pa__steps{list-style:none;margin:0;padding:0;display:grid;gap:2.6mm}
.pa__steps li{display:flex;align-items:center;gap:4mm;padding:2.6mm 4.5mm;border-radius:4.5mm;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);font-size:12.5pt;color:var(--ink-2)}
.pa__steps strong{color:var(--ink)}
.pa__steps b{flex:none;width:8.5mm;height:8.5mm;border-radius:50%;display:grid;place-items:center;font:800 13pt var(--wide);color:#140e03;background:var(--gold-grad)}
.pa__feat{list-style:none;margin:5mm 0 4mm;padding:0;display:flex;flex-wrap:wrap;gap:3mm;justify-content:center}
.pa__feat li{padding:2mm 4.5mm;border-radius:99px;border:1px solid rgba(227,194,122,.45);color:var(--gold-2);font:600 10.5pt var(--font)}
.pa__foot{margin-top:auto;text-align:center;font-size:11pt;color:var(--ink-2);line-height:1.5}
.pa__foot small{font-size:8.5pt;color:var(--dim)}`
  );

// ---------------------------------------------------------------- drawing
const tmp = path.join(dist, '__appli');
fs.mkdirSync(tmp, { recursive: true });
const server = await serve(dist, PORT);
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
// WebGL in software, for the 3D car of the app's first screen
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const save = (name, file) => console.log(path.relative(root, file), `${(fs.statSync(file).size / 1024).toFixed(0)} KB`);
const open = async (name, body, viewport, scale = 1) => {
  fs.writeFileSync(path.join(tmp, `${name}.html`), body);
  const p = await browser.newPage({ viewport, deviceScaleFactor: scale });
  await p.goto(`http://localhost:${PORT}/__appli/${name}.html`, { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  return p;
};
try {
  // the app's first screen, as a phone shows it (its 3D car drawn, the boot screen gone)
  const app = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await app.goto(`http://localhost:${PORT}/appli/`, { waitUntil: 'networkidle' });
  await app.waitForSelector('.ax-stage.is-ready', { timeout: 60000 });
  await app.waitForTimeout(4500);
  fs.writeFileSync(path.join(tmp, 'ecran.png'), await app.screenshot());
  await app.close();

  for (const [file, s, shield] of [
    ['icon-512.png', 512, 0.56],
    ['icon-maskable-512.png', 512, 0.5],
  ]) {
    const p = await open('icon', doc(icon(s, shield), iconCss), { width: s, height: s });
    await p.screenshot({ path: path.join(out, file) });
    await p.close();
    save(file, path.join(out, file));
  }
  for (const n of [192, 180]) {
    const file = path.join(out, `icon-${n}.png`);
    await sharp(path.join(out, 'icon-512.png')).resize(n, n, { kernel: 'lanczos3' }).png({ compressionLevel: 9 }).toFile(file);
    save(file, file);
  }

  let p = await open('og', og('/__appli/ecran.png'), { width: 1200, height: 630 });
  await p.screenshot({ path: path.join(out, 'og.jpg'), type: 'jpeg', quality: 84 });
  await p.close();
  save('og', path.join(out, 'og.jpg'));

  p = await open('affiche', poster('/__appli/ecran.png'), { width: 794, height: 1123 }, 2);
  await p.pdf({ path: path.join(out, 'affiche-appli.pdf'), format: 'A4', printBackground: true, preferCSSPageSize: true });
  await p.screenshot({ path: path.join(out, 'affiche-appli.png') });
  await p.close();
  save('affiche pdf', path.join(out, 'affiche-appli.pdf'));
  save('affiche png', path.join(out, 'affiche-appli.png'));
} finally {
  await browser.close();
  server.close();
  fs.rmSync(tmp, { recursive: true, force: true });
}
