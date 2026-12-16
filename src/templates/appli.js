import { esc } from './pages.js';
import { appliVehicles as vehicles } from '../../content/vehicles.js';

/**
 * The clients' app, www.solarcar37.fr/appli/ (docs/APPLI.md): one page of its own, without the
 * site's header and footer, installable on the phone's home screen (its manifest and service
 * worker: scripts/render.mjs, public/appli/sw.js). The screens are drawn by src/js/appli/main.js
 * over a 3D stage (src/js/appli/scene.js) and an aurora drawn in CSS (src/styles/appli.css).
 */
export function appliPage(ctx) {
  const b = ctx.business;
  const a = b.address || {};
  const url = `${String(ctx.siteUrl || b.siteUrl || 'https://www.solarcar37.fr').replace(/\/$/, '')}/appli/`;
  const title = 'L’appli SOLAR CAR 37 : votre voiture, vos rendez-vous, 10 € offerts';
  const description = 'Installez l’appli SOLAR CAR 37 : 10 € offerts sur votre prochaine prestation, votre voiture en 3D, vos rendez-vous à l’atelier de Vouvray réservés en quelques secondes, votre carte Premium.';
  // what the screens need (read by src/js/appli/main.js; a data block, never run)
  const data = {
    api: ctx.booking?.bookingRules?.api || '',
    name: b.name,
    phone: b.phone,
    email: b.email,
    address: [a.street, `${a.postalCode || ''} ${a.city || ''}`.trim()].filter(Boolean).join(', '),
    geo: b.geo || null,
    instagram: b.social?.instagram || b.instagram || 'https://www.instagram.com/solarcar37/',
    hours: b.hoursText || '',
    credits: [...new Map(Object.values(vehicles).map((v) => v.config?.credit).filter(Boolean).map((c) => [c.text, c])).values()],
  };
  const fonts = (ctx.assets.fonts || [ctx.assets.font]).filter(Boolean);
  return `<!doctype html>
<html lang="fr" class="ax-html">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(url)}">
<meta name="robots" content="index, follow">
<meta name="theme-color" content="#050608">
<meta name="color-scheme" content="dark">
<meta property="og:type" content="website">
<meta property="og:locale" content="fr_FR">
<meta property="og:site_name" content="${esc(b.name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(url)}og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="SOLAR CAR">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="format-detection" content="telephone=no">
<link rel="manifest" href="/appli/manifest.webmanifest">
<link rel="icon" href="/favicon.ico?v=2" sizes="16x16 32x32 48x48">
<link rel="icon" href="/appli/icon-192.png" sizes="192x192" type="image/png">
<link rel="apple-touch-icon" href="/appli/icon-180.png">
${fonts.map((f) => `<link rel="preload" href="${f}" as="font" type="font/woff2" crossorigin>`).join('\n')}
<link rel="preload" href="/img/brand/embleme-256.webp" as="image">
<link rel="stylesheet" href="${ctx.assets.appliCss}">
</head>
<body class="ax">
<div class="ax-bg" aria-hidden="true">
  <div class="ax-aurora"><i></i><i></i><i></i><i></i></div>
  <div class="ax-horizon"><div class="ax-grid"></div></div>
  <canvas class="ax-dust" data-dust></canvas>
  <div class="ax-grain"></div>
</div>

<div class="ax-stage" data-stage aria-hidden="true">
  <img class="ax-stage__still" src="/img/brand/embleme-256.webp" width="120" height="120" alt="">
  <div class="ax-hud" data-hud>
    <span class="ax-hud__c ax-hud__c--tl"></span><span class="ax-hud__c ax-hud__c--tr"></span><span class="ax-hud__c ax-hud__c--bl"></span><span class="ax-hud__c ax-hud__c--br"></span>
    <div class="ax-hud__tag" data-hud-tag></div>
    <div class="ax-hud__read" data-hud-read></div>
    <div class="ax-hud__hint" data-hud-hint>Faites-la tourner du doigt</div>
  </div>
  <div class="ax-load" data-load hidden><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="27" class="ax-load__track"/><circle cx="32" cy="32" r="27" class="ax-load__bar" data-load-bar pathLength="100"/></svg><span data-load-text>0 %</span></div>
</div>

<header class="ax-top" data-top hidden>
  <a class="ax-top__brand" href="#/accueil" aria-label="Accueil"><img src="/img/brand/embleme-128.webp" width="34" height="34" alt=""><span>SOLAR CAR<b>37</b></span></a>
  <button class="ax-avatar" type="button" data-go="#/profil" aria-label="Mon profil"><span data-avatar></span></button>
</header>

<main class="ax-view" id="contenu" data-view tabindex="-1">
  <noscript><div class="ax-card ax-noscript"><h1>L’appli SOLAR CAR 37</h1><p>Activez JavaScript pour utiliser l’appli, ou réservez sur <a href="/reservation/">www.solarcar37.fr/reservation/</a>.</p></div></noscript>
</main>

<nav class="ax-dock" data-dock hidden aria-label="Navigation de l’appli">
  <span class="ax-dock__glow" data-dock-glow aria-hidden="true"></span>
  <a href="#/accueil" data-tab="accueil"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 10.5 12 4l8.5 6.5V20a1 1 0 0 1-1 1H15v-6h-6v6H4.5a1 1 0 0 1-1-1z"/></svg><span>Accueil</span></a>
  <a href="#/reserver" data-tab="reserver"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4M12 13v4M10 15h4"/></svg><span>Réserver</span></a>
  <a href="#/garage" data-tab="garage"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 15.5 5.6 10a2 2 0 0 1 1.9-1.4h9a2 2 0 0 1 1.9 1.4l1.6 5.5M3.5 15.5h17v3a1 1 0 0 1-1 1h-1.5a1 1 0 0 1-1-1v-1h-10v1a1 1 0 0 1-1 1H4.5a1 1 0 0 1-1-1z"/><circle cx="7.5" cy="15.5" r=".6"/><circle cx="16.5" cy="15.5" r=".6"/></svg><span>Garage</span></a>
  <a href="#/documents" data-tab="documents"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2 19 6v5.6c0 4.4-3 8-7 9.4-4-1.4-7-5-7-9.4V6z"/><path d="M9 10.5h6M9 13.5h4"/></svg><span>Documents</span></a>
  <a href="#/premium" data-tab="premium"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4l-5.3 3 1.2-6L3.4 9.3l6-.7z"/></svg><span>Premium</span></a>
</nav>

<div class="ax-sheet" data-sheet hidden><div class="ax-sheet__scrim" data-close></div><div class="ax-sheet__panel" role="dialog" aria-modal="true" data-sheet-panel></div></div>
<div class="ax-toast" data-toast role="status" aria-live="polite"></div>

<div class="ax-boot" data-boot aria-hidden="true">
  <div class="ax-boot__logo"><svg viewBox="0 0 120 120" class="ax-boot__ring"><circle cx="60" cy="60" r="54" pathLength="100"/></svg><img src="/img/brand/embleme-256.webp" width="88" height="88" alt=""></div>
  <p class="ax-boot__name">SOLAR CAR <b>37</b></p>
</div>
<script type="application/json" id="ax-data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
<script type="module" src="${ctx.assets.appliJs}"></script>
</body>
</html>
`;
}
