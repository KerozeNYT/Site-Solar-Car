// Renders every HTML page, the sitemap, robots.txt, llms.txt and the web manifest into `out`.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { partsMap } from './media-parts.mjs';
import { pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

/** Fresh import (cache-busted) so the dev server picks up content edits. */
async function load(rel) {
  const url = pathToFileURL(path.join(root, rel)).href + `?v=${Date.now()}`;
  return import(url);
}

export async function renderSite(out, assets) {
  const site = await load('content/site.js');
  const car = (await load('content/car.js')).default;
  const T = await load('src/templates/pages.js');
  const styleTile = await load('src/templates/styletile.js');
  // the client app (www.solarcar37.fr/appli/)
  const A = await load('src/templates/appli.js');
  const flight = await load('content/flight.js');
  const { film } = await load('content/film.js');
  // the drawn scenes: their texts and switches (src/js/scenes/, src/templates/scenes/)
  const { scenes } = await load('content/scenes.js');
  const { simulateurPage } = await load('src/templates/simulateur.js');
  const { simulateur } = await load('content/simulateur.js');
  const pricing = await load('content/pricing.js');
  const regulation = await load('content/regulation.js');
  const B = await load('content/booking.js');
  // what the booking page offers (content/booking.js, prices from content/pricing.js)
  const booking = {
    // BOOKING_API: a local booking server for tests (booking/dev-server.mjs)
    bookingRules: { ...B.bookingRules, api: process.env.BOOKING_API ?? B.bookingRules.api },
    tintFormulas: B.tintFormulas,
    bookableVehicles: B.bookableVehicles,
    rearWindows: B.rearWindows,
    lightsBooking: B.lightsBooking,
    windshieldMinutes: B.windshieldMinutes,
    headlightMinutes: B.atelierExtras.find((x) => x.id === 'phares').minutes,
    howHeard: B.howHeard,
    windshieldFilms: pricing.tint.windshield.films,
    windshieldColors: pricing.tint.windshield.colors,
  };
  const vehicles = (await load('content/vehicles.js')).default;
  const { guides, guidesPage } = await load('content/guides.js');
  const { guideKeys } = await load('content/guides-cles.js');
  // the news of the workshop (/actualites/, 16 December 2026)
  const { news, newsPage } = await load('content/news.js');
  const { zones, zonePages, zonesPage, zonesListed, zonesDefaults, zonesRivers, zonesBase } = await load('content/zones.js');
  const { models } = await load('content/models.js');
  // a service's own page for Tours (« detailing Tours », « covering Tours »), content/landings.js
  const { landings } = await load('content/landings.js');
  const { realisations: allJobs, realisationsPage, jobSlug } = await load('content/realisations.js');
  // the text of each job's page (« ce que nous avons fait »)
  const { jobTexts } = await load('content/realisations-texts.js');
  const { tarifs, tarifLines } = await load('content/tarifs.js');
  const { tableau } = await load('content/voitures.js');
  const { modelsLines } = await load('src/templates/scenes/voiture.js');
  const { mergedPages, mergedUntil } = await load('content/redirects.js');
  // a job photo is published only once scripts/photos.mjs has written its web versions; a job
  // without any published photo (or before / after) is left out
  const published = (p) => p.src || fs.existsSync(path.join(root, 'public', 'img', 'realisations', `${p.id}-1280.webp`));
  // `wide`: a 16:9 crop exists for page headers (scripts/photos.mjs, "wide")
  const wide = (p) => fs.existsSync(path.join(root, 'public', 'img', 'realisations', `${p.id}-wide-1600.webp`));
  const realisations = allJobs
    .map((r) => ({ ...r, slug: jobSlug(r), story: jobTexts[r.id] || null, photos: (r.photos || []).filter(published).map((p) => ({ ...p, wide: wide(p) })) }))
    .filter((r) => r.photos.length || r.beforeAfter);
  // every distinct 3D model credit (tour car + simulator cars)
  const credits = [...new Map([car, ...Object.values(vehicles).map((v) => v.config)].filter((c) => c?.credit).map((c) => [c.credit.text, c.credit])).values()];
  const flightTotal = flight.beats.reduce((a, b) => a + b.vh, 0);
  // scroll position (vh from the top of the tour) where each chapter starts
  const flightAt = {};
  flight.beats.reduce((acc, b) => {
    if (b.chapter && !(b.chapter in flightAt)) flightAt[b.chapter] = acc;
    return acc + b.vh;
  }, 0);
  // the gallery exists only with real jobs: then it gets its page, menu link and sitemap entry
  // « Réalisations » in the menu only when there are some
  const nav = site.nav.map((n) => (n.menu ? { ...n, menu: n.menu.filter((x) => x.href !== '/realisations/' || realisations.length) } : n));
  // every photo with a web version (realisations and illustrations): pages use one only once it exists
  const photoDir = path.join(root, 'public', 'img', 'realisations');
  const photoIds = new Set(fs.existsSync(photoDir) ? fs.readdirSync(photoDir).filter((f) => f.endsWith('-1280.webp')).map((f) => f.slice(0, -'-1280.webp'.length)) : []);
  const ogIds = new Set(fs.existsSync(photoDir) ? fs.readdirSync(photoDir).filter((f) => f.endsWith('-og.jpg')).map((f) => f.slice(0, -'-og.jpg'.length)) : []);
  // how the header photos sit in the whole photo: a phone shows all of it, a wide screen its 16:9 cut (same
  // sums as scripts/photos.mjs, from the same settings); [left, top, width, ratio], in widths of the photo
  // (all are 3 by 4)
  const photoCuts = {};
  for (const j of JSON.parse(fs.readFileSync(path.join(root, 'assets-src', 'photos', 'photos.json'), 'utf8'))) {
    if (!j.wide) continue;
    const H = 4 / 3;
    const band = 1600 / ((900 * 0.75) / j.wide.h);
    photoCuts[j.id] = [[0, 0, 1, 0.75], Array.isArray(j.wide) ? [j.wide[0], j.wide[1] * H, j.wide[2], 16 / 9] : [1 - band, j.wide.y * H, band, 16 / 9]].map((c) => c.map((n) => +n.toFixed(4)));
  }
  // composed by hand from two photos: its cuts were measured
  photoCuts['volvo-xc90-phares-avant-apres'] = [[0, 0, 1, 0.75], [-0.4875, 0.2687, 1.45, 1.7778]];
  // BOOKING_API: the statistics go to the local booking server too
  const business = process.env.BOOKING_API ? { ...site.business, stats: { ...site.business.stats, endpoint: `${process.env.BOOKING_API}/api/stats` } } : site.business;
  // the film files cut into parts at build time (scripts/media-parts.mjs)
  film.parts = partsMap(path.join(root, 'public'));
  const ctx = { ...site, business, nav, photoIds, photoCuts, ogIds, car, assets, film, flightTotal, flightAt, pricing, credits, guides, guidesPage, guideKeys, zones, models, zonesPage, zonesListed, zonesDefaults, zonesRivers, zonesBase, realisations, realisationsPage, booking, landings, news, newsPage, scenes };

  // the photos of the full-screen view (src/js/galerie.js), job after job; `large: false` keeps one out
  const front = site.atelierPage.photo;
  const shots = JSON.stringify([
    ...realisations.flatMap((r) =>
      r.photos.filter((p) => p.id && p.large !== false).map((p) => ({ id: p.id, alt: p.alt || r.vehicle, focus: p.focus, car: r.vehicle, what: r.finish, service: r.service, page: `/realisations/${r.slug}/`, flat: fs.existsSync(path.join(root, 'public/img/relief', `${p.id}.webp`)) ? undefined : true }))
    ),
    // the last one: the building itself
    { id: front.id, alt: front.alt, focus: front.focus, car: `L’atelier, à ${business.address.city}`, what: front.note, page: '/atelier-vouvray/', go: 'Venir à l’atelier' },
  ]);
  ctx.galerie = `/assets/galerie-${crypto.createHash('sha1').update(shots).digest('hex').slice(0, 8).toUpperCase()}.json`;
  fs.mkdirSync(path.join(out, 'assets'), { recursive: true });
  fs.writeFileSync(path.join(out, ctx.galerie), shots);

  const pages = [
    ['index.html', T.homePage(ctx)],
    ['contact/index.html', T.contactPage(ctx)],
    ['contact/merci/index.html', T.thanksPage(ctx)],
    ['mentions-legales/index.html', T.legalPage(ctx)],
    ['reservation/index.html', T.reservationPage(ctx)],
    ['reservation/confirmee/index.html', T.reservationDonePage(ctx)],
    ['devis/index.html', T.quoteAcceptPage(ctx)],
    ['conditions-reservation/index.html', T.bookingTermsPage(ctx)],
    // the gift card and SOLAR CAR Premium (content/offers.js; sold through the booking server)
    ['carte-cadeau/index.html', T.giftPage(ctx)],
    ['carte-cadeau/merci/index.html', T.giftDonePage(ctx)],
    ['carte-cadeau/voir/index.html', T.giftViewPage(ctx)],
    ['premium/index.html', T.premiumPage(ctx)],
    ['premium/bienvenue/index.html', T.premiumDonePage(ctx)],
    ['premium/carte/index.html', T.premiumCardPage(ctx)],
    // the client app: account, garage, 10 € voucher, booking (src/js/appli/)
    ['appli/index.html', A.appliPage(ctx)],
    ['404.html', T.notFoundPage(ctx)],
    ['design/style-tile/index.html', styleTile.styleTilePage(ctx)],
    ['design/visite-3d/index.html', T.tourDemoPage(ctx)],
    // a service page « en chapitres », to look at before it replaces anything (noindex)
    ...Object.entries(T.CHAPTER_PLANS).map(([slug, plan]) => [`${plan.path.slice(1)}index.html`, T.servicePage(ctx, site.services.find((x) => x.slug === slug), { chapters: plan })]),
    ...site.services.map((s) => [`${s.slug}/index.html`, T.servicePage(ctx, s)]),
    ['tarifs/index.html', T.tarifsPage(ctx)],
    ...(scenes.teinte?.on ? [[`${simulateur.path.slice(1)}index.html`, simulateurPage(ctx)]] : []),
    ['atelier-vouvray/index.html', T.atelierPage(ctx)],
    ['guides/index.html', T.guidesIndexPage(ctx)],
    ['actualites/index.html', T.newsPage(ctx)],
    ...guides.map((g) => [`guides/${g.slug}/index.html`, T.guidePage(ctx, g)]),
    ...(realisations.length ? [['realisations/index.html', T.realisationsPage(ctx)]] : []),
    // one page per job (its photos, what was done, the same service for your car)
    ...realisations.map((r) => [`realisations/${r.slug}/index.html`, T.jobPage(ctx, r)]),
    ['zones-intervention/index.html', T.zonesIndexPage(ctx)],
    // a town merged into a service page (Tours, 14 December 2026) has no page of its own
    ...zonePages.map((z) => [`${z.slug}/index.html`, T.zonePage(ctx, z)]),
    // one page for a car model with its own packages (content/models.js)
    ...models.map((m) => [`${m.slug}/index.html`, T.modelPage(ctx, m)]),
    ...landings.map((l) => [`${l.slug}/index.html`, T.landingPage(ctx, l)]),
  ];
  const today = new Date().toISOString().slice(0, 10);
  // sitemap <lastmod> = the day a page's main content last changed, not the build date:
  // content/lastmod.json keeps a fingerprint of each page's <main> (commit it with the content)
  const manifestFile = path.join(root, 'content', 'lastmod.json');
  let manifest = {};
  try {
    manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
  } catch {
    /* first build */
  }
  const before = JSON.stringify(manifest);
  for (const [rel, html] of pages) {
    const file = path.join(out, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, html);
    const url = '/' + rel.replace(/index\.html$/, '');
    const main = html.match(/<main[\s\S]*<\/main>/)?.[0] || html;
    const hash = crypto.createHash('sha1').update(main).digest('hex').slice(0, 16);
    if (manifest[url]?.hash !== hash) manifest[url] = { hash, date: today };
  }
  // pages that no longer exist leave the manifest
  const built = new Set(pages.map(([rel]) => '/' + rel.replace(/index\.html$/, '')));
  const sorted = Object.fromEntries(Object.entries(manifest).filter(([u]) => built.has(u)).sort(([a], [b]) => a.localeCompare(b)));
  if (JSON.stringify(sorted) !== before) fs.writeFileSync(manifestFile, JSON.stringify(sorted, null, 1) + '\n');
  const changedOn = (u) => manifest[u]?.date || today;

  const base = site.business.siteUrl.replace(/\/$/, '');
  // [path, priority, image id] — images help the pages surface in Google Images
  const urls = [
    ['/', '1.0', 'hero'],
    ...site.services.map((s) => [`/${s.slug}/`, '0.9', s.still]),
    ...models.map((m) => [`/${m.slug}/`, '0.8', null]),
    ...landings.map((l) => [`/${l.slug}/`, '0.8', null]),
    ['/tarifs/', '0.9', null],
    ...(scenes.teinte?.on ? [[simulateur.path, '0.8', null]] : []),
    ['/atelier-vouvray/', '0.8', 'final'],
    ['/contact/', '0.8', null],
    // online booking, once its server is deployed (content/booking.js `api`)
    ...(booking.bookingRules.api ? [['/reservation/', '0.8', null], ['/conditions-reservation/', '0.2', null], ['/carte-cadeau/', '0.7', null], ['/premium/', '0.7', null]] : []),
    ...(realisations.length ? [['/realisations/', '0.7', null]] : []),
    ...realisations.map((r) => [`/realisations/${r.slug}/`, '0.5', null]),
    ['/actualites/', '0.6', null],
    ['/guides/', '0.6', null],
    ...guides.map((g) => [`/guides/${g.slug}/`, '0.6', g.still, g.updated]),
    ['/zones-intervention/', '0.6', null],
    // only the town pages Google is asked to index (content/zones.js, INDEXED)
    ...zones.filter((z) => z.index).map((z) => [`/${z.slug}/`, '0.6', null]),
    ['/mentions-legales/', '0.2', null],
  ];
  // the pictures of each page in the sitemap (Google Images): its share image (a real job's
  // photo when the page has one) and, for the gallery, every published job photo
  const htmlOf = Object.fromEntries(pages.map(([rel, html]) => ['/' + rel.replace(/index\.html$/, ''), html]));
  const xml = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const imagesOf = (u, still) => {
    const html = htmlOf[u] || '';
    const og = html.match(/<meta property="og:image" content="([^"]+)"/)?.[1];
    // only a picture the page really shows (the generic share image is not on the page)
    const stem = og?.split('/').pop().replace(/(-wide)?(-\d+|-og)?\.jpg$/, '');
    const main = html.match(/<main[\s\S]*<\/main>/)?.[0] || '';
    const list = [og && stem && main.includes(`/${stem}-`) ? og : null];
    // the home page: the opening picture of the film
    if (u === '/') list.push(`${base}/img/film/hero-1600.jpg`);
    // every job photo the page shows (gallery, home, service and town pages)
    for (const m of main.matchAll(/\/img\/realisations\/([a-z0-9-]+?)-(?:960|1280)\.webp/g)) if (photoIds.has(m[1])) list.push(`${base}/img/realisations/${m[1]}-1280.webp`);
    // the real headlights of the scene, before and after
    if (u === '/renovation-phares/') for (const m of main.matchAll(/\/img\/scenes\/phares-(?:avant|apres)-pc\.webp/g)) list.push(base + m[0]);
    return [...new Set(list.filter(Boolean))];
  };
  fs.writeFileSync(
    path.join(out, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls
      .map(
        ([u, pr, img, mod]) =>
          `  <url><loc>${base}${u}</loc><lastmod>${[mod, changedOn(u)].filter(Boolean).sort().pop()}</lastmod><priority>${pr}</priority>${imagesOf(u, img).map((i) => `<image:image><image:loc>${xml(i)}</image:loc></image:image>`).join('')}</url>`
      )
      .join('\n')}\n</urlset>\n`
  );
  // for a while, the addresses merged in December 2026, so that search engines find their redirects
  // (content/redirects.js, mergedPages)
  const oldOnes = today < mergedUntil ? mergedPages : [];
  if (oldOnes.length)
    fs.writeFileSync(
      path.join(out, 'sitemap-anciennes-adresses.xml'),
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${oldOnes.map((x) => `  <url><loc>${base}${x.from}</loc><lastmod>${x.on}</lastmod></url>`).join('\n')}\n</urlset>\n`
    );
  fs.writeFileSync(
    path.join(out, 'robots.txt'),
    `User-agent: *\nAllow: /\nDisallow: /design/\n\nSitemap: ${base}/sitemap.xml\n${oldOnes.length ? `Sitemap: ${base}/sitemap-anciennes-adresses.xml\n` : ''}`
  );
  // llms.txt (llmstxt.org, 7 December 2026): the site in one plain page for the AI assistants
  // that read it — who the workshop is, where, when, and one line per page that matters. Only
  // what the pages themselves say (names, descriptions, prices of content/pricing.js); no
  // search engine has said it uses the file: it costs nothing and promises nothing.
  const biz = site.business;
  const plain = (t) => String(t || '').replace(/\*/g, '').replace(/\s+/g, ' ').trim();
  const line = (name, u, text) => `- [${plain(name)}](${base}${u})${text ? `: ${plain(text)}` : ''}`;
  fs.writeFileSync(
    path.join(out, 'llms.txt'),
    [
      `# ${biz.name}`,
      '',
      `> ${plain(site.home.seo.description)}`,
      '',
      `${biz.name} est un atelier indépendant situé ${biz.address.street}, ${biz.address.postalCode} ${biz.address.city} (${biz.department}, France), près de Tours. ${biz.hoursText}, sur rendez-vous. Téléphone : ${biz.phone}. E-mail : ${biz.email}.`,
      '',
      'Les prix affichés sur le site sont ceux de l’atelier. « À partir de » ou « dès » annonce un prix de départ, que le devis précise ; une prestation « sur devis » n’a pas de prix public. Le devis est gratuit, avec une réponse sous 48 h ouvrées. Les règles de droit citées (vitres teintées, feux) sont celles de la réglementation française.',
      '',
      '## Prestations',
      ...site.services.map((x) => line(x.name, `/${x.slug}/`, x.seo.description)),
      ...models.map((m) => line(`Vitres teintées ${m.name}`, `/${m.slug}/`, m.seo?.description)),
      ...landings.map((l) => line(l.local === false ? l.name : `${l.name} près de Tours`, `/${l.slug}/`, l.seo.description)),
      '',
      // every price in plain lines (content/tarifs.js): what an assistant asked « combien ? » needs
      `## Tarifs (${pricing.vatNote}, pose comprise)`,
      ...tarifLines.map((t) => `- ${plain(t)}`),
      '',
      '## Ce que dit la loi en France',
      `- Vitres : ${plain(regulation.glazingReminder)} À l’arrière, la teinte est libre si la voiture a deux rétroviseurs extérieurs.`,
      `- Feux teintés : ${plain(regulation.lightsRule)} Le client signe une décharge avant la pose.`,
      '',
      // which category a car belongs to, model by model: « combien pour une Golf ? »
      `## ${tableau.title} (vitres teintées)`,
      `${plain(tableau.caption)}.`,
      ...modelsLines.map((t) => `- ${plain(t)}`),
      `- ${plain(tableau.note)}`,
      '',
      '## Informations pratiques',
      line('Tous les tarifs', '/tarifs/', tarifs.seo.description),
      line('Simulateur de vitres teintées', '/simulateur-vitres-teintees/', 'les six teintes, de 70 % à 5 %, vues de jour puis de nuit, et le prix selon la voiture'),
      line('L’atelier : adresse, horaires, itinéraire', '/atelier-vouvray/', site.atelierPage?.seo?.description),
      ...(booking.bookingRules.api ? [line('Réservation en ligne', '/reservation/', 'vitres teintées et feux teintés, créneaux et prix affichés')] : []),
      line('Contact et demande de devis', '/contact/'),
      line('Zones d’intervention', '/zones-intervention/', 'les communes d’Indre-et-Loire d’où viennent nos clients, avec distance et temps de trajet'),
      ...(realisations.length ? [line('Réalisations', '/realisations/', 'des véhicules passés par l’atelier, en photos')] : []),
      line('Actualités', '/actualites/', 'les nouveautés de l’atelier (prestations, fermetures, réalisations, guides) et la lettre d’information'),
      '',
      '## Guides',
      ...guides.map((g) => line(g.title, `/guides/${g.slug}/`, g.seo?.description)),
      '',
      '## Optional',
      line('Mentions légales', '/mentions-legales/'),
      line('Plan du site (XML)', '/sitemap.xml'),
      '',
    ].join('\n')
  );
  fs.writeFileSync(
    path.join(out, 'site.webmanifest'),
    JSON.stringify(
      {
        name: site.business.name,
        short_name: 'SOLAR CAR 37',
        lang: 'fr',
        start_url: '/',
        display: 'standalone',
        background_color: '#07080a',
        theme_color: '#07080a',
        icons: [
          // the shield inside the safe zone: also fit to be cut round or square by the phone (scripts/favicons.mjs)
          { src: '/icon-192.png?v=2', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
          { src: '/icon-512.png?v=2', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
      null,
      2
    )
  );
  // the client app (src/templates/appli.js): its own scope, /appli/, so the site's pages and the
  // payment open over it (with a button to come back) instead of replacing it
  fs.mkdirSync(path.join(out, 'appli'), { recursive: true });
  fs.writeFileSync(
    path.join(out, 'appli', 'manifest.webmanifest'),
    JSON.stringify(
      {
        name: 'SOLAR CAR 37',
        short_name: 'SOLAR CAR',
        description: 'Réservez à l’atelier SOLAR CAR 37 de Vouvray, retrouvez vos rendez-vous et votre voiture en 3D. 10 € offerts à l’installation.',
        lang: 'fr',
        dir: 'ltr',
        // relative to this file (/appli/): right on the domain and in the preview's sub-folder
        id: './',
        start_url: './?source=ecran-accueil',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#050608',
        theme_color: '#050608',
        categories: ['lifestyle', 'shopping'],
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'Réserver', url: './#/reserver', icons: [{ src: 'icon-192.png', sizes: '192x192' }] },
          { name: 'Mon garage', url: './#/garage', icons: [{ src: 'icon-192.png', sizes: '192x192' }] },
        ],
      },
      null,
      2
    )
  );
  // « Mon espace Premium », installable on a member's phone (src/templates/pages.js, premiumCardPage)
  fs.mkdirSync(path.join(out, 'premium'), { recursive: true });
  fs.writeFileSync(
    path.join(out, 'premium', 'manifest.webmanifest'),
    JSON.stringify(
      {
        name: 'SOLAR CAR Premium',
        short_name: 'Premium',
        description: 'Votre carte SOLAR CAR Premium, vos rendez-vous, vos niveaux et vos offres.',
        lang: 'fr',
        // relative to this file (/premium/): right on the domain and in the preview's sub-folder
        id: './carte/',
        start_url: './carte/',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#050506',
        theme_color: '#050506',
        icons: [
          { src: '../img/cartes/premium-icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '../img/cartes/premium-icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '../img/cartes/premium-icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      null,
      2
    )
  );
  return pages.map(([rel]) => rel);
}
