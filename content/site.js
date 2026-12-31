/**
 * SOLAR CAR 37 — all business copy, contact details and SEO settings.
 *
 * Fields set to null are unknown and are simply not rendered (and kept out of the
 * structured data) until you fill them in. Never invent them: search engines and customers
 * rely on them. Run `npm run check` to list what is still missing.
 */

import { priceText as P, quoteTerms } from './pricing.js';
import { glazing as G } from './regulation.js';
import { bookingRules } from './booking.js';
// long-form sections and extra FAQ of the service pages (one file per page)
import * as detailingMore from './sections/detailing-carrosserie.js';
import * as starsMore from './sections/ciel-etoile.js';
import * as coveringMore from './sections/covering-dechromage.js';
import * as tintMore from './sections/vitres-teintees.js';
import * as lightsMore from './sections/feux-arriere-teintes.js';
import * as headlightsMore from './sections/renovation-phares.js';
import * as dechromage from './sections/dechromage.js';

export const business = {
  name: 'SOLAR CAR 37',
  // Used for canonical URLs, sitemap and social cards. The domain comes back from local.fr at
  // the end of the year; until then the preview runs on GitHub Pages (noindex).
  siteUrl: 'https://www.solarcar37.fr',
  tagline: 'Vitres teintées, detailing & lumière automobile',
  department: 'Indre-et-Loire',
  departmentCode: '37',
  region: 'Centre-Val de Loire',
  // Legal status: SOLAR CAR 37 is the trade name of an individual entrepreneur (EI,
  // micro-entreprise). The law asks for the name followed by "EI" on documents.
  legalName: 'Nicolas MALAGA EI',
  legalForm: 'Entrepreneur individuel (EI), micro-entreprise',
  owner: 'Nicolas MALAGA',
  phone: '06 12 04 57 00',
  // WhatsApp (16 December 2026): the same mobile number, international form without « + » or spaces
  // (wa.me link: the conversation opens in WhatsApp, the first message written); null: no link
  whatsapp: '33612045700',
  whatsappText: 'Bonjour, je souhaite un renseignement pour mon véhicule.',
  email: 'contact@solarcar37.fr',
  emailAlt: null, // a second address to display (none: only contact@ is public)
  address: {
    street: '395 rue des Entrepreneurs',
    postalCode: '37210',
    city: 'Vouvray',
  },
  // GPS point of the workshop: the national address point (BAN) of 395 rue des Entrepreneurs,
  // ZA de l'Étang Vignon (same point as the 3D map, scripts/map/common.py).
  geo: { lat: 47.436104, lng: 0.797154 },
  // Opening hours (schema.org form). Displayed as "Lundi au vendredi, 8 h – 12 h et 13 h – 17 h".
  openingHours: [
    { days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '08:00', closes: '12:00' },
    { days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '13:00', closes: '17:00' },
  ],
  hoursText: 'Du lundi au vendredi, de 8 h à 12 h et de 13 h à 17 h',
  // Exceptional closures (leave, public holidays that fall on an opening day): the same dates as
  // on the Google profile (docs/SEO-LOCAL.md: the profile and the site say the same thing). Only
  // dates the workshop has confirmed (the four below: confirmed on 8 December 2026).
  //   from, to: the first and the last day closed (YYYY-MM-DD, both included; a single day: the
  //             same date twice, or `from` alone);
  //   label:    optional, shown in brackets after the dates, so written as inside a sentence
  //             (« lundi de Pâques », « Ascension »).
  // The pages announce the next one beside the opening hours (« Fermé du 23 décembre au 3 janvier
  // inclus »), from `closureNoticeDays` days before its first day until its last day. The choice
  // is made in the visitor's browser, from the day in Paris (src/js/closures.js): the line comes
  // and goes by itself, the site does not have to be rebuilt. Every entry is also given to the
  // search engines (specialOpeningHoursSpecification). An entry that is over can be deleted.
  closures: [
    { from: '2026-12-23', to: '2027-01-03' },
    { from: '2027-03-29', to: '2027-03-29', label: 'lundi de Pâques' },
    { from: '2027-05-06', to: '2027-05-06', label: 'Ascension' },
    { from: '2027-05-17', to: '2027-05-17', label: 'lundi de Pentecôte' },
  ],
  closureNoticeDays: 30,
  social: {
    instagram: 'https://www.instagram.com/solarcar37/',
    tiktok: 'https://www.tiktok.com/@solarcar37',
    // the workshop's Facebook page (16 December 2026, given by the workshop): its address is the
    // numbered one Facebook gives a page until it chooses a name (facebook.com/<name>)
    facebook: 'https://www.facebook.com/profile.php?id=61596911910789',
  },
  // Google: the business profile. Paste the share link of your Google profile (Maps > Partager)
  // in `profileUrl` and, if you have it, the review link (Profil > Demander des avis) in
  // `reviewUrl`. Until then the buttons open a Google Maps search for the workshop.
  google: {
    profileUrl: 'https://share.google/rkXPZBv7bJ7LOOoW4',
    reviewUrl: 'https://g.page/r/CV6TtSL2JvXAEAE/review',
    // Live reviews (the latest Google gives, up to 5, refreshed on every visit). Needs the
    // Place ID of the profile (Google "Place ID Finder") and a Maps JavaScript API key with
    // the Places API (New) enabled, restricted to the site's domain (HTTP referrers).
    // The pages ask the Places API (New) directly (src/js/reviews.js, one small request); the
    // Maps JavaScript library is only loaded if that request is refused: keep both APIs on the key.
    // same profile as the review link above (both carry the place's CID 0xc0f526f622b5935e)
    placeId: 'ChIJoTNtbwnN_EcRXpO1IvYm9cA',
    // the profile's permanent Google Maps address (its CID 0xc0f526f622b5935e, in decimal): cited
    // in the structured data so that Google ties the site to the profile without doubt
    mapsUrl: 'https://maps.google.com/?cid=13904062263162409822',
    // browser key: public by design, restricted in Google Cloud to the site's addresses
    // (solarcar37.fr, www.solarcar37.fr, kerozenyt.github.io/Site-Solar-Car) and to the Maps
    // JavaScript API + Places API (New), with a daily cap on Places requests
    mapsApiKey: 'AIzaSyAHeg4iZqC3g-4-6Elj9s5pMYDF5P5MYj0',
  },
  // Instagram: the latest posts (5) on the home page, refreshed by the feed service. Instagram
  // no longer offers a public feed: connect the account to a feed service (e.g. Behold,
  // behold.so, "JSON feed") and paste the feed URL in `feedUrl`. Until then the block links to
  // the profile. Also reads a JSON shaped like the Instagram API answer ({ data: [...] }).
  instagramFeed: { feedUrl: null, count: 5 },
  // Towns close to the workshop, quoted in the "Accès" section (real places, no doorway pages).
  nearby: ['Tours', 'Rochecorbon', 'Vernou-sur-Brenne', 'Montlouis-sur-Loire', 'Saint-Pierre-des-Corps', 'Parçay-Meslay', 'Monnaie', 'Saint-Cyr-sur-Loire', 'Amboise'],
  siret: '890 162 761 00039',
  // For the quotes (booking/devis.js), told by the workshop on 19/11/2026: registered at the
  // Répertoire des métiers (now in the RNE: SIREN + RM + department); professional insurance at
  // Abeille Assurances, Tours Nord agency (address from a directory, to be confirmed); the quote
  // is valid one month. The consumer mediator is still to choose (mandatory on the quotes).
  rm: '890 162 761 RM 37',
  insurance: { name: 'Abeille Assurances', where: 'agence de Tours Nord, 50 avenue André Maginot, 37100 Tours', area: 'France' },
  mediator: null,
  quoteValidMonths: 1,
  priceRange: '€€',
  // The quote form (/contact/) goes to the site's own server (content/booking.js → api,
  // /api/demande): one e-mail to the workshop with the photos, answering it writes to the client,
  // and an acknowledgment to the client (booking/mail.js). `formEndpoint` is only used when there
  // is no such server: FormSubmit (formsubmit.co, free, no account) forwards each request by
  // e-mail; its alias of contact@solarcar37.fr, activated on www.solarcar37.fr on 17/11/2026, is
  // https://formsubmit.co/6bb4ebd41a3a47ac2b9774aaa2f26386. When both are missing the form opens
  // the visitor's e-mail app.
  formEndpoint: null,
  // Online booking: content/booking.js (the site's own booking page and server)
  // Visit statistics (docs/STATISTIQUES.md), without cookie: each page sends its view and the
  // visitor's actions to the booking server (`endpoint`), read on its /stats page.
  // `cloudflareToken`: Cloudflare Web Analytics (cookieless; real page speed, countries), added to
  // the production build only, and allowed by the Content-Security-Policy, when set. Off since 16
  // December 2026: the token in place since 17 November (4a0b5421…) belongs to no Web Analytics
  // site of the account (only kerozia.fr and solarhome37.fr), records nothing, and each visit
  // ended on two errors in the browser's console (the measure refused by Cloudflare: CORS), seen
  // by the Kerozia audit. To put it back: add www.solarcar37.fr in Cloudflare → Web Analytics, then
  // its token here (docs/STATISTIQUES.md). The site's own counter (`endpoint`) is untouched.
  stats: {
    endpoint: 'https://solarcar37-reservation.contact-solarcar37.workers.dev/api/stats',
    cloudflareToken: null,
    // Cloudflare's network added its own copy of that script to pages without ours (seen on 10
    // December): the Content-Security-Policy keeps allowing Cloudflare's script, so that such a
    // copy is never blocked (a blocked script is a console error too). false: not allowed.
    cloudflareAllow: true,
  },
  // Advertising measurement (docs/PUBLICITE.md): Meta pixel and Google Ads tag, loaded only after
  // the visitor accepts the cookie banner. Everything stays off (no banner, no script) while both
  // ids are null. `metaPixelId`: the dataset id of the Events Manager (digits only).
  // `googleAdsId`: 'AW-…' of the Google Ads account; `googleAdsLabels`: the label of each
  // conversion action created in Google Ads (the part after the slash of "AW-…/label").
  ads: {
    metaPixelId: '1158194300124151',
    googleAdsId: null,
    googleAdsLabels: { devis: null, rdv: null, cadeau: null, appel: null },
  },
};

// Header menu. `services: true` = a "Nos prestations" drop-down listing the service pages.
// Header menu: two drop-downs, each page with a line that says what it holds (24 November 2026).
// `services: true` = the service pages; `menu` = the other pages (« Réalisations » only when there
// are some: scripts/render.mjs). « Devis », « Prendre RDV » and the « Premium+ » button stand
// beside them (src/templates/pages.js, header).
export const nav = [
  { label: 'Nos prestations', services: true },
  { label: 'Tarifs', href: '/tarifs/' },
  {
    label: 'L’atelier',
    id: 'atelier',
    menu: [
      { label: 'L’atelier à Vouvray', short: 'Où nous trouver, les horaires, le plan d’accès', href: '/atelier-vouvray/' },
      { label: 'Réalisations', short: 'Nos derniers chantiers, en photos', href: '/realisations/' },
      { label: 'Guides pratiques', short: 'La loi, les teintes, les prix : tout comprendre avant de choisir', href: '/guides/' },
      { label: 'Actualités', short: 'Nouveautés, fermetures et lettre d’information', href: '/actualites/' },
      { label: 'Carte cadeau', short: 'De 20 à 1 000 €, à offrir pour toutes les prestations', href: '/carte-cadeau/' },
      { label: 'SOLAR CAR Premium+', short: '−10 % toute l’année, rentable dès la première voiture', href: '/premium/' },
      { label: 'Zones d’intervention', short: 'Tours, Amboise, Blois… le trajet depuis chez vous', href: '/zones-intervention/' },
      { label: 'Contact', short: 'Une question, un projet : nous vous répondons', href: '/contact/' },
    ],
  },
];

/** Home page. The tour chapters are matched to content/flight.js by id. */
export const home = {
  seo: {
    // « Tours » in the title since 30 December 2026: Google shows this page, 4th or 5th, on
    // « vitres teintées tours » (reading of 28 December, docs/SEO-SUIVI.md), and its title did not
    // hold the word. « film solaire automobile » and « esthétique automobile » stay in the H1, the
    // workshop's real place (Vouvray) in the description and on the page. 65 characters.
    title: 'Vitres teintées et film solaire auto près de Tours | SOLAR CAR 37',
    description:
      `Esthétique automobile à Vouvray, près de Tours : vitres teintées dès ${P.tintFrom}, feux fumés, phares ${P.headlights} la paire, detailing, covering, ciel étoilé. RDV en ligne.`,
  },
  // the film at the top of the page (timings and video files: content/film.js)
  film: {
    label: 'Film : nos prestations sur une Porsche 911 GT3 RS',
    loading: 'Chargement de la vidéo',
    hint: 'Faites défiler : la vidéo avance avec vous',
    // the way past the film, to the services and their prices
    skip: 'Voir les prix',
    // said on the film, small and all along: its pictures are computed, not filmed
    said: 'Images de synthèse',
  },
  // chapters of the film (and of the 3D tour, kept on /design/visite-3d/)
  tour: {
    label: 'Visite de l’atelier en vol continu',
    skip: 'Aller aux prestations',
    loading: 'Préparation du studio 3D',
    chapters: {
      hero: {
        kicker: 'Atelier à Vouvray, près de Tours (37)',
        // the H1 reads « SOLAR CAR 37 — Vitres teintées, film solaire & esthétique automobile près
        // de Tours »: the words people search for, under the name (the page title says the same);
        // detailing, covering and the rest are named in the text just below
        brand: 'SOLAR CAR 37',
        title: 'Vitres teintées, film solaire & esthétique automobile près de Tours',
        text: 'Vitres teintées, feux fumés, detailing, covering et déchromage, ciel étoilé, rénovation de phares : un atelier dédié à Vouvray, près de Tours.',
        ctas: [
          // online booking (window tint, tinted lights): /reservation/, content/booking.js
          { label: 'Prendre RDV', href: '/reservation/', primary: true },
          { label: 'Demander un devis', href: '/contact/' },
          // jumps into the film, to the first service (the template adds its second)
          { label: 'Découvrir l’expérience', href: '#chapitre-detailing', tour: 'detailing' },
        ],
        quick: 'Accès direct',
        hint: 'Faites défiler : la caméra entre dans l’atelier',
        side: 'left',
      },
      tint: {
        kicker: '01. Vitres teintées',
        title: 'Des films solaires *posés dans les règles*',
        text: 'Plus d’intimité, moins de chaleur et d’UV : de 70 % à 5 % de lumière. À l’avant, la loi veut au moins 70 % de lumière, vitre et film compris. Nous faisons le point avec vous, zone par zone.',
        readout: 'vlt',
        // `linkHint`: what the visitor finds behind the link, and only what is there
        link: { label: 'Découvrir les vitres teintées', href: '/vitres-teintees/' },
        linkHint: 'Simulateur · tarifs · questions fréquentes',
        side: 'left',
      },
      tail: {
        kicker: '02. Feux arrière teintés',
        title: 'Un regard plus sombre, *une teinte choisie ensemble*',
        text: 'Film fumé coupé sur mesure, du voile léger au noir profond. Avant la pose, nous vous disons quelle teinte choisir et ce que dit la loi.',
        link: { label: 'Découvrir les feux teintés', href: '/feux-arriere-teintes/' },
        linkHint: 'Tarifs · réalisations · questions fréquentes',
        side: 'right',
      },
      detailing: {
        kicker: '03. Detailing carrosserie',
        title: 'Le brillant d’origine, *panneau par panneau*',
        text: 'On lave, on décontamine, on polit les micro-rayures, puis on protège. La ligne qui avance sépare la peinture terne de la peinture corrigée.',
        link: { label: 'Découvrir le detailing', href: '/detailing-carrosserie/' },
        linkHint: `Forfaits dès ${P.detailingFrom()} · comparatif · questions fréquentes`,
        side: 'left',
      },
      covering: {
        kicker: '04. Covering & déchromage',
        title: 'Une nouvelle couleur, *sans toucher à la peinture*',
        text: 'Covering complet ou partiel : brillant, satiné, mat ou effet carbone, et chromes passés au noir. Changez de style sans repeindre. Et revenez à la teinte d’origine quand vous le voulez.',
        link: { label: 'Découvrir le covering', href: '/covering-dechromage/' },
        linkHint: 'Offres · nuanciers à l’atelier · devis',
        side: 'left',
      },
      stars: {
        kicker: '05. Ciel étoilé',
        title: 'Une nuit étoilée *au-dessus de vos têtes*',
        text: 'Des centaines de points de fibre optique dans le pavillon. Une lumière douce, que vous réglez. L’habitacle devient une nuit d’été.',
        link: { label: 'Découvrir le ciel étoilé', href: '/ciel-etoile/' },
        linkHint: 'Simulateur · tarifs · questions fréquentes',
        side: 'left',
      },
      headlights: {
        kicker: '06. Rénovation de phares',
        title: 'Des optiques claires *comme au premier jour*',
        text: 'Ponçage, polissage, puis protection anti-UV. Les phares jaunis redeviennent clairs, et vous voyez mieux la nuit.',
        readout: 'beforeAfter',
        link: { label: 'Découvrir la rénovation de phares', href: '/renovation-phares/' },
        linkHint: 'Tarifs · déroulé · questions fréquentes',
        side: 'right',
      },
      final: {
        kicker: 'SOLAR CAR 37',
        title: 'Prenez rendez-vous *à l’atelier*',
        text: 'Vitres ou feux teintés : choisissez votre créneau en ligne. Pour les autres prestations, décrivez votre véhicule : le devis est gratuit, avec une réponse sous 48\u00a0h ouvrées.',
        ctas: [
          { label: 'Prendre RDV', href: '/reservation/', primary: true },
          { label: 'Demander un devis', href: '/contact/' },
        ],
        contact: true,
        side: 'left',
      },
    },
  },
  intro: {
    title: 'Un atelier, six savoir-faire',
    text: 'SOLAR CAR 37 fait tout sous un même toit : films solaires, feux teintés, detailing, covering et déchromage, ciels étoilés et phares. Chaque voiture est traitée au cas par cas. Vous avez un devis gratuit avant tout travail.',
  },
  process: {
    title: 'Comment se déroule *une prestation*',
    steps: [
      { title: 'Votre demande', text: 'Par le site, par téléphone ou par message : dites-nous quelle voiture, et ce que vous voulez faire.' },
      { title: 'Devis gratuit', text: `Vous l’avez ${quoteTerms.reply}, avec un prix précis. Nous vous aidons à choisir la teinte et la finition, et nous vous rappelons la loi.` },
      { title: 'Intervention à l’atelier', text: 'Votre voiture est prise en charge dans un local propre et bien éclairé, fait pour ces travaux.' },
      { title: 'Restitution', text: 'Nous vérifions tout avec vous. Puis nous vous donnons nos conseils pour que le résultat dure.' },
    ],
  },
  law: {
    title: 'Vitres teintées : ce que dit la loi',
    points: [
      `Depuis le ${G.since}, le pare-brise et les vitres latérales avant doivent laisser passer au moins ${G.frontMin} % de la lumière, mesurés sur la vitre et son film ensemble (${G.decree}).`,
      'Une vitre d’origine ne laisse déjà pas passer toute la lumière : un film annoncé à 70 % fait en général descendre l’ensemble sous ce seuil.',
      'La lunette arrière et les vitres latérales arrière peuvent être teintées plus fortement (véhicule équipé de deux rétroviseurs extérieurs).',
      `En cas d’infraction : amende forfaitaire de ${G.fine} €, retrait de ${G.points} points et immobilisation possible du véhicule.`,
      'Dérogations limitées : véhicules blindés homologués et transport d’une personne atteinte d’une affection listée par l’arrêté du 18 octobre 2016.',
    ],
    note: 'Toutes les teintes sont possibles à l’arrière. Pour l’avant, même avec votre accord, la règle des 70 % s’applique. Nous vous aidons à choisir une teinte faite pour la route.',
  },
  faq: [
    {
      q: 'Le devis est-il gratuit ?',
      a: `Oui. Décrivez votre voiture dans le formulaire, par téléphone ou sur WhatsApp au 06 12 04 57 00, et ajoutez quelques photos : nous répondons ${quoteTerms.reply}. Les prix de toutes les prestations sont sur la page Tarifs.`,
    },
    {
      q: 'Peut-on teinter les vitres avant de sa voiture ?',
      a: `Depuis 2017, le pare-brise et les vitres avant doivent laisser passer au moins ${G.frontMin} % de la lumière, film compris. Or un film vendu à 70 % fait en général passer l’ensemble sous ce seuil. À l’arrière, vitres et lunette se teintent librement. Même avec votre accord, la règle reste la règle : nous vous aidons à choisir une teinte faite pour la route.`,
    },
    {
      q: 'Combien de temps dure la pose de vitres teintées ?',
      a: `Un créneau de ${bookingRules.jobMinutes / 60} heures à l’atelier : vous repartez avec la voiture le jour même. Seule la lunette d’une Tesla Model 3 teintée en entier demande la journée.`,
    },
    {
      q: 'Les feux arrière teintés sont-ils autorisés ?',
      a: 'Les feux sont homologués. Un film change la lumière qu’ils émettent : des feux teintés ne sont pas conformes sur la voie publique, à l’avant comme à l’arrière. Avant la pose, nous vous disons ce que dit la loi et quelle teinte choisir.',
    },
    {
      q: 'Qu’est-ce qu’une correction de peinture ?',
      a: 'C’est un polissage, en une ou plusieurs étapes. Il retire une fine couche de vernis et efface les micro-rayures, les hologrammes et le voile terne. La peinture retrouve son éclat, puis on la protège.',
    },
    {
      q: 'Comment est installé un ciel étoilé ?',
      a: 'On dépose le ciel de toit. On y passe les fibres optiques une à une, puis on les relie à un boîtier de lumière. Selon le kit, vous réglez la force de la lumière, et parfois la couleur et les effets.',
    },
    {
      q: 'Pourquoi rénover des phares jaunis ?',
      a: 'Un phare jauni éclaire moins : vous voyez moins bien, et on vous voit moins bien. La rénovation retire la couche abîmée et protège le phare des UV. Elle coûte bien moins cher qu’un phare neuf.',
    },
  ],
  servicesTitle: 'Six savoir-faire, *un seul atelier*',
  ctaBand: {
    title: 'Un projet pour *votre véhicule* ?',
    text: `Dites-nous ce que vous souhaitez : le devis est gratuit, avec une réponse ${quoteTerms.reply}.`,
    cta: { label: 'Demander un devis', href: '/contact/' },
  },
};

/** Service pages. `still` refers to a chapter still rendered from the 3D tour. */
export const services = [
  {
    slug: 'vitres-teintees',
    shortName: 'Vitres teintées',
    // a few words for the cross-links between pages (never the same sentence everywhere)
    tagline: 'Intimité, fraîcheur, UV filtrés',
    // several wordings: the four guides on window film each get their own
    simPitch: [
      'Choisissez votre type de véhicule et vos vitres : le prix s’affiche aussitôt.',
      'Citadine, berline, SUV, utilitaire : voyez le tarif de votre catégorie en deux clics.',
      'Vitres arrière, vitres avant ou toutes les vitres : le simulateur affiche le prix.',
      'Voyez sur la photo quelles vitres sont comprises, et leur prix, avant de réserver.',
    ],
    // header photo: a real job (content/realisations.js), used once its web version exists
    heroPhoto: 'porsche-panamera-vitres-teintees',
    chapter: 'tint',
    // photo of the card on the home page (« Un atelier, six savoir-faire »)
    cardPhoto: { id: 'porsche-panamera-vitres-teintees', focus: '50% 62%' },
    still: 'tint',
    name: 'Vitres teintées',
    short: 'Films solaires posés sur mesure : plus d’intimité, moins de chaleur et d’UV. Avec un conseil clair sur la loi.',
    seo: {
      // « vitres teintées Tours »: this page alone since 14 December 2026. The Tours page
      // (/vitres-teintees-tours/) is merged into it (301, content/redirects.js): Search Console
      // showed the two pages and the home page sharing the same searches, none of them ranking.
      // « Tours » first, the workshop's real place right after it.
      title: `Vitres teintées Tours dès ${P.tintFrom}, pose à Vouvray | SOLAR CAR 37`,
      description:
        `Vitres teintées près de Tours : atelier à Vouvray, à 11 min du centre. 3/4 arrière dès ${P.tintFrom}, film nano-céramique garanti à vie, réservation en ligne.`,
    },
    h1: 'Vitres teintées *et films solaires*',
    intro:
      'Un film solaire de qualité change le quotidien à bord : moins de chaleur, moins d’éblouissement, des passagers et des objets à l’abri des regards, et une protection contre les UV. Chez SOLAR CAR 37, nous découpons et posons le film sur mesure, vitre par vitre, en respectant la réglementation française.',
    benefits: [
      { title: 'Intimité', text: 'Habitacle et bagages à l’abri des regards à l’arrière.' },
      { title: 'Confort thermique', text: 'Une partie de l’énergie solaire est réfléchie ou absorbée avant d’entrer.' },
      { title: 'Protection UV', text: 'Peau et sellerie mieux protégées du rayonnement.' },
      { title: 'Esthétique', text: 'Une ligne plus homogène, de la teinte légère au très sombre.' },
    ],
    steps: [
      'Choix de la teinte et point sur la réglementation, zone par zone',
      'Nettoyage et préparation minutieuse des vitrages',
      'Découpe et mise en forme du film sur mesure',
      'Pose, marouflage et contrôle final',
      'Conseils pour les jours qui suivent la pose (séchage, nettoyage)',
    ],
    law: [
      `Pare-brise et vitres latérales avant : ${G.frontMin} % de lumière transmise minimum depuis le ${G.since}, mesurés sur la vitre et son film ensemble.`,
      'Un film annoncé à 70 % ne suffit donc pas à rester conforme : posé sur une vitre d’origine, l’ensemble descend en général autour de 60 %.',
      'Vitres latérales arrière et lunette : teinte plus forte possible.',
      `Sanction : ${G.fine} € d’amende, ${G.points} points retirés, immobilisation possible ; dérogations limitées (véhicules blindés homologués, affections listées par l’arrêté du 18 octobre 2016).`,
    ],
    faq: [
      {
        q: 'Quelle teinte choisir pour l’arrière ?',
        a: 'Plus le pourcentage est bas, plus la vitre est sombre : 50 % reste léger, 25 % offre une bonne intimité, 5 % correspond à une teinte « limousine ». Nous vous montrons les échantillons avant la pose.',
      },
      {
        q: 'Un film clair à l’avant sert-il à quelque chose ?',
        a: `Un film très clair filtre une partie de la chaleur et des UV sans assombrir la vitre. À l’avant, c’est la transmission du vitrage complet (vitre + film) qui doit rester d’au moins ${G.frontMin} % : elle se vérifie sur le véhicule.`,
      },
      {
        q: 'Peut-on poser un film sur le pare-brise ?',
        a: `Techniquement oui (film athermique ${P.windshield('athermique')}, film irisé ${P.windshield('irise')}), mais le pare-brise doit laisser passer au moins ${G.frontMin} % de la lumière, film compris. Un film annoncé à 70 % posé sur un pare-brise d’origine donne en général moins que ce seuil : la conformité dépend du film et du vitrage, et ne peut pas être promise sans mesure. Un film plus foncé n’est pas autorisé sur route. Le film irisé (effet caméléon bleu-violet, bleu, jaune doré ou rouge) réduit lui aussi la transmission : sa référence et sa transmission figurent sur le devis.`,
      },
      {
        // the words customers type (Keyword Planner, 6 December 2026): answered once, with facts
        // already on this page (film on the inner face, nano-ceramic only, infrared)
        q: 'Vitres teintées, vitres fumées, film anti-chaleur : est-ce la même chose ?',
        a: 'Oui : ces trois expressions désignent un film solaire posé sur la face intérieure de la vitre. « Vitres fumées » se dit plutôt d’une teinte sombre, choisie pour l’intimité à l’arrière. « Film anti-chaleur » insiste sur le confort : le film nano-céramique que nous posons agit sur l’infrarouge, la part du rayonnement solaire qui chauffe l’habitacle, et même une teinte claire apporte du confort.',
      },
      {
        q: 'Puis-je baisser mes vitres juste après la pose ?',
        a: 'Il faut laisser le film sécher quelques jours avant de manœuvrer les vitres. Nous vous donnons le délai exact selon le film et la saison.',
      },
    ],
  },
  {
    slug: 'feux-arriere-teintes',
    shortName: 'Feux teintés',
    tagline: 'Un regard plus sombre',
    chapter: 'tail',
    // photo of the card on the home page (« Un atelier, six savoir-faire »)
    cardPhoto: { id: 'porsche-cayenne-feux-arriere-fonces', focus: '50% 56%' },
    // the page header: a real job (content/realisations.js); the price table stays below it
    heroPhoto: 'porsche-cayenne-feux-arriere-fonces',
    still: 'tail',
    name: 'Feux arrière teintés',
    short: 'Film fumé sur mesure pour vos feux arrière, du voile léger au noir profond.',
    seo: {
      title: `Feux teintés à Vouvray (Tours) : ${P.lightsPair} | SOLAR CAR 37`,
      description:
        `Film fumé 50 % ou 80 % sur vos feux, posé à Vouvray près de Tours : ${P.lightsPair} la paire, pose comprise, réservation en ligne. PPF teinté sur devis.`,
    },
    h1: 'Feux arrière *teintés*',
    intro:
      'Un film fumé sur les feux arrière donne immédiatement plus de caractère à l’arrière d’une voiture. Nous choisissons avec vous l’intensité, découpons le film à la forme exacte de vos optiques et le posons sans bulles ni débords.',
    benefits: [
      { title: 'Sur mesure', text: 'Découpe adaptée à la forme exacte de chaque optique.' },
      { title: 'Plusieurs intensités', text: 'Du voile léger qui harmonise au fumé profond.' },
      { title: 'Deux matériaux', text: 'Covering vinyle fumé ou PPF teinté, plus épais : nous vous expliquons la différence.' },
      { title: 'Réversible', text: 'Un film se dépose proprement si vous changez d’avis.' },
    ],
    steps: [
      'Choix de l’intensité et rappel du cadre réglementaire',
      'Nettoyage et dégraissage des optiques',
      'Découpe et thermoformage du film',
      'Pose, finition des bords et contrôle de l’allumage',
    ],
    law: [
      'Les feux sont des dispositifs homologués : un film modifie la lumière émise, et des feux teintés ne sont pas conformes pour circuler sur la voie publique, à l’avant comme à l’arrière.',
      'Un feu filmé peut être relevé au contrôle technique ou lors d’un contrôle routier. Nous vous expliquons ce cadre avant la pose.',
    ],
    faq: [
      {
        q: 'Les feux restent-ils visibles ?',
        a: 'Plus le film est foncé, plus la lumière est atténuée. Nous vérifions l’allumage après la pose et vous déconseillons les teintes qui rendraient vos feux peu visibles.',
      },
      {
        q: 'Le film est-il réversible ?',
        a: 'Un film de qualité se retire en principe sans abîmer l’optique ; nous vous indiquons les précautions selon le matériau posé.',
      },
    ],
  },
  {
    slug: 'detailing-carrosserie',
    shortName: 'Detailing',
    tagline: 'Le brillant d’origine',
    heroCta: { label: 'Voir les forfaits', href: '#forfaits' },
    chapter: 'detailing',
    heroPhoto: 'bmw-m2-detailing-lustrage',
    // photo of the card on the home page (« Un atelier, six savoir-faire »)
    cardPhoto: { id: 'bmw-m2-detailing-lustrage', focus: '50% 66%' },
    still: 'detailing',
    name: 'Detailing carrosserie',
    short: 'Lavage, polissage, correction et protection : le brillant d’origine.',
    seo: {
      // « detailing Tours »: this page alone since 14 December 2026 (/detailing-tours/ merged into it)
      title: 'Detailing Tours : polissage et céramique à Vouvray | SOLAR CAR 37',
      description: `Detailing à Vouvray, près de Tours, dès ${P.detailingFrom()} : décontamination, lustrage, polissage anti micro-rayures et hologrammes, protection céramique.`,
    },
    // the words people type (« polissage voiture », « lustrage », « céramique »), 30 December 2026
    h1: 'Detailing voiture\u00a0: *polissage, lustrage et céramique*',
    intro:
      'Avec le temps et les lavages, le vernis se couvre de micro-rayures et d’hologrammes qui ternissent la teinte. Le detailing consiste à nettoyer en profondeur, corriger ces défauts par polissage, puis protéger la peinture pour qu’elle garde sa profondeur.',
    benefits: [
      { title: 'Décontamination', text: 'Retrait des particules incrustées que le lavage ne retire pas.' },
      { title: 'Correction', text: 'Polissage en une ou plusieurs étapes contre micro-rayures et hologrammes.' },
      { title: 'Protection', text: 'Une couche protectrice adaptée à votre usage et à vos attentes.' },
      { title: 'Finitions', text: 'Jantes, plastiques, joints et vitrages traités avec le même soin.' },
    ],
    steps: [
      'Inspection de la peinture sous éclairage et mesure des défauts',
      'Lavage manuel et décontamination',
      'Polissage / correction panneau par panneau',
      'Protection de la peinture',
      'Contrôle final et conseils de lavage',
    ],
    law: null,
    faq: [
      {
        q: 'Le polissage abîme-t-il le vernis ?',
        a: 'Une correction retire une très fine épaisseur de vernis. C’est pour cela qu’elle se fait avec méthode, après inspection, et sans excès.',
      },
      {
        q: 'Combien de temps dure le résultat ?',
        a: 'Cela dépend de la protection appliquée et de la façon dont la voiture est lavée ensuite. Nous vous donnons des conseils d’entretien à la restitution.',
      },
    ],
  },
  {
    slug: 'covering-dechromage',
    shortName: 'Covering',
    tagline: 'Une couleur sans repeindre',
    chapter: 'covering',
    heroPhoto: 'mclaren-720s-covering-noir-satine',
    // photo of the card on the home page (« Un atelier, six savoir-faire »)
    cardPhoto: { id: 'mclaren-720s-covering-noir-satine-34', focus: '50% 50%' },
    still: 'covering',
    // « Covering » alone: the déchromage has its own page (/dechromage/), listed right after it in
    // the menu, the footer and the quote form (the address stays /covering-dechromage/)
    name: 'Covering',
    short: 'Covering complet ou partiel : 3M™, Avery Dennison, TeckWrap, Oracal…, choix sur nuancier à l’atelier.',
    seo: {
      // « covering Tours »: this page alone since 14 December 2026 (/covering-tours/ merged into it)
      // (65 characters at most: Google cuts longer titles)
      title: 'Covering voiture Tours, toit noir, à Vouvray | SOLAR CAR 37',
      description: `Covering voiture près de Tours : complet dès ${P.coveringFrom}, ou partiel. Brillant, satiné, mat ou carbone. Films 3M™, Avery Dennison, TeckWrap, Oracal.`,
    },
    h1: 'Covering automobile *près de Tours*',
    intro:
      'Changer la couleur ou la finition de votre véhicule sans le repeindre : un film adhésif posé sur la carrosserie, en totalité ou sur quelques éléments, et des chromes passés au noir. Films 3M™, Avery Dennison, TeckWrap, Oracal, APA, Ravoony… : un très large choix de couleurs et de finitions, dans nos nuanciers à l’atelier de Vouvray, sur rendez-vous.',
    benefits: [
      { title: 'Réversible', text: 'Le film se pose sur la peinture d’origine et se retire par un professionnel quand vous voulez changer.' },
      { title: 'Des centaines de teintes', text: 'Six marques de films et leurs nuanciers à l’atelier : satiné, mat, métallisé, nacré, reflets changeants, carbone.' },
      { title: 'Partiel ou complet', text: 'Un toit noir, des rétroviseurs contrastés ou toute la carrosserie : au choix.' },
      { title: 'Chromes au noir', text: 'Le déchromage donne une ligne plus sobre sans remplacer les pièces.' },
    ],
    steps: [
      'Choix du film sur nuancier, à la lumière du jour, et étude du véhicule',
      'Lavage, décontamination et dégraissage des surfaces',
      'Démontage des éléments qui gênent une pose propre (selon le véhicule)',
      'Pose panneau par panneau, rentrés et finitions des bords',
      'Remontage, contrôle et conseils d’entretien',
    ],
    law: null,
    faq: [
      {
        q: 'Combien coûte un covering complet ?',
        a: `À partir de ${P.coveringFrom} à l’atelier SOLAR CAR 37 de Vouvray, près de Tours. Le montant exact dépend du véhicule, des démontages et du film choisi. Le devis est gratuit, avec une réponse ${quoteTerms.reply}.`,
      },
      {
        q: 'Quelle différence entre un covering complet et partiel ?',
        a: 'Le covering complet, ou total covering, habille toutes les surfaces peintes visibles de la carrosserie. Le partiel ne concerne que quelques éléments (toit, capot, coques de rétroviseurs, becquet…), souvent pour créer un contraste. Il se chiffre élément par élément, sur devis.',
      },
      {
        q: 'Comment choisir entre brillant, satiné et mat ?',
        a: 'Le brillant se rapproche d’une peinture d’origine, le satiné adoucit les reflets, le mat les supprime presque et souligne les lignes. Un mat demande un entretien plus attentif. Nous vous montrons les échantillons en extérieur avant de choisir : l’écran ne rend pas fidèlement une finition.',
      },
      {
        q: 'Qu’est-ce que le déchromage ?',
        a: 'C’est l’habillage des pièces chromées (calandre, entourages de vitres, baguettes…) avec un film noir brillant, satiné ou mat. Seules les pièces réellement chromées de votre véhicule sont concernées ; il se combine avec un covering complet ou partiel.',
      },
      {
        q: 'Quelles marques de films posez-vous ?',
        a: 'Nous travaillons avec plusieurs fabricants de films de covering : 3M™, Avery Dennison, TeckWrap, Oracal, APA et Ravoony, entre autres. Chaque marque a ses teintes, ses finitions et ses effets : les nuanciers sont à l’atelier, et nous les parcourons avec vous sur rendez-vous pour choisir sur l’échantillon réel, à la lumière du jour.',
      },
      {
        q: 'Comment entretenir un véhicule covering ?',
        a: 'Lavage à la main ou sans brosses, produits doux, pas de lustrage ni de cire abrasive sur un film mat ou satiné, pas de jet haute pression de près sur les bords. Nous vous remettons les conseils adaptés à votre film à la restitution.',
      },
      {
        q: 'Le film peut-il être retiré ?',
        a: 'Oui : un film de covering est conçu pour être retiré par un professionnel. Sur une peinture d’origine en bon état, la dépose se fait en principe proprement ; une peinture refaite, écaillée ou fragile peut être abîmée. C’est pourquoi nous vérifions l’état de la peinture avant toute pose.',
      },
      {
        q: 'Comment obtenir un devis ?',
        a: 'Décrivez votre projet dans le formulaire de devis (véhicule, zones, référence du nuancier si vous l’avez choisie) ou appelez l’atelier. Le devis est gratuit, et nous répondons sous 48\u00a0h ouvrées. La faisabilité et le tarif sont confirmés après étude du véhicule.',
      },
    ],
  },
  {
    slug: 'ciel-etoile',
    shortName: 'Ciel étoilé',
    tagline: 'Une nuit étoilée à bord',
    simPitch: 'Composez votre ciel : densité, deux couleurs, scintillement, étoiles filantes.',
    chapter: 'stars',
    heroPhoto: 'bmw-serie-2-ciel-etoile',
    // photo of the card on the home page (« Un atelier, six savoir-faire »)
    cardPhoto: { id: 'bmw-serie-2-ciel-etoile', focus: '50% 22%' },
    still: 'stars',
    name: 'Ciel étoilé',
    short: 'Ciel de toit en fibre optique : une nuit étoilée au-dessus de vos têtes.',
    seo: {
      title: 'Ciel étoilé voiture à Vouvray, près de Tours | SOLAR CAR 37',
      description: P.starlight
        ? `Ciel étoilé en fibre optique posé à Vouvray, près de Tours, de ${P.starlight} : densité, bicolore, scintillement, étoiles filantes. Configurateur 3D et devis.`
        : 'Ciel étoilé en fibre optique posé à Vouvray, près de Tours : densité, bicolore, scintillement, étoiles filantes, constellation. Configurateur 3D et devis.',
    },
    h1: 'Ciel étoilé *en fibre optique*',
    heroCta: { label: 'Composer mon ciel', href: '#ciel' },
    intro:
      'Popularisé par les berlines de prestige, le ciel étoilé transforme l’habitacle : des centaines de points lumineux dispersés dans le pavillon créent une ambiance de nuit d’été, douce et apaisante.',
    benefits: [
      { title: 'Ambiance', text: 'Une lumière d’ambiance douce qui ne gêne pas la conduite.' },
      { title: 'Personnalisation', text: 'Densité des étoiles, intensité et effets selon le kit choisi.' },
      { title: 'Intégration', text: 'Fibres insérées dans le ciel de toit, boîtier dissimulé.' },
      { title: 'Valorisation', text: 'Un détail qui marque à chaque trajet de nuit.' },
    ],
    steps: [
      'Choix du kit, de la densité et des effets',
      'Dépose du ciel de toit',
      'Perçage et insertion des fibres une à une',
      'Raccordement du boîtier lumineux et repose',
      'Essais et réglages avec vous',
    ],
    law: null,
    faq: [
      {
        q: 'Le ciel étoilé est-il compatible avec un toit ouvrant ?',
        a: 'Cela dépend du véhicule : nous étudions la configuration du pavillon au moment du devis.',
      },
      {
        q: 'Peut-on régler la luminosité ?',
        a: 'Oui, l’intensité se règle, et selon le kit, la couleur et certains effets aussi.',
      },
    ],
  },
  {
    slug: 'renovation-phares',
    shortName: 'Phares',
    tagline: 'Des optiques claires',
    chapter: 'headlights',
    // photo of the card on the home page (« Un atelier, six savoir-faire »): the before / after
    // of a real job (content/realisations.js)
    cardPhoto: { id: 'volvo-xc90-phares-avant-apres', focus: '50% 50%' },
    // the page header: the same before / after, the headlight cut in two
    heroPhoto: 'volvo-xc90-phares-avant-apres',
    // the scene under the title is made of the same photos: the header then goes without its own
    heroBare: true,
    still: 'headlights',
    name: 'Rénovation de phares',
    short: 'Phares jaunis, ternes ou opaques : ponçage, polissage et protection anti-UV.',
    seo: {
      title: `Rénovation de phares Tours : ${P.headlights}, à Vouvray | SOLAR CAR 37`,
      description:
        `Phares jaunis ou opaques : ponçage, polissage et protection à Vouvray (37), près de Tours. Rénovation des deux phares ${P.headlights}, option céramique ${P.headlightsCeramic}.`,
    },
    h1: 'Rénovation *de phares*',
    intro:
      'Les optiques en polycarbonate jaunissent et s’opacifient avec les UV et les années. Résultat : un éclairage moins efficace et une voiture qui paraît plus âgée qu’elle ne l’est. La rénovation retire la couche abîmée et protège l’optique.',
    benefits: [
      { title: 'Sécurité', text: 'Un faisceau plus net : vous voyez mieux et êtes mieux vu.' },
      { title: 'Esthétique', text: 'Des optiques claires qui rajeunissent toute la face avant.' },
      { title: 'Protection', text: 'Une protection anti-UV pour ralentir le retour du jaunissement.' },
      { title: 'Économie', text: 'Bien moins coûteux que le remplacement des blocs optiques.' },
    ],
    steps: [
      'Protection de la carrosserie autour des optiques',
      'Ponçage progressif de la couche oxydée',
      'Polissage jusqu’à la transparence',
      'Application d’une protection anti-UV',
    ],
    law: [
      'Des optiques très opacifiées réduisent l’efficacité de l’éclairage et peuvent être signalées lors du contrôle technique.',
    ],
    faq: [
      {
        q: 'Combien de temps tient une rénovation ?',
        a: 'La durée dépend de l’exposition au soleil et de l’entretien ; la protection anti-UV appliquée en fin de rénovation la prolonge.',
      },
      {
        q: 'Faut-il démonter les phares ?',
        a: 'Dans la plupart des cas, non : la rénovation se fait optiques en place, la carrosserie autour étant protégée.',
      },
    ],
  },
];

// the long-form sections of each service page, and their questions added to its FAQ
const more = { 'detailing-carrosserie': detailingMore, 'ciel-etoile': starsMore, 'covering-dechromage': coveringMore, 'vitres-teintees': tintMore, 'feux-arriere-teintes': lightsMore, 'renovation-phares': headlightsMore };
for (const s of services) {
  const x = more[s.slug];
  if (!x) continue;
  s.sections = x.sections;
  s.faq = [...s.faq, ...(x.faq || [])];
}
// Déchromage: its own page, part of the covering savoir-faire (`sub`: not a card of its own on
// the home page, listed everywhere else: menu, footer, related links, quote form)
services.splice(services.findIndex((s) => s.slug === 'covering-dechromage') + 1, 0, {
  ...dechromage.page,
  sub: 'covering-dechromage',
  still: 'covering',
  heroCta: { label: 'Voir les finitions', href: '#finitions-dechromage' },
  sections: dechromage.sections,
  law: null,
});

/** Local page: where the workshop is, how to get there, opening hours. */
export const atelierPage = {
  // the front of the building (a real photo): at the top of the page of the workshop and beside its
  // address on the other pages. `note`: what its sign says to whoever arrives
  photo: {
    id: 'porsche-911-devant-atelier',
    alt: 'La façade de l’atelier SOLAR CAR 37 à Vouvray, avec son panneau et sa flèche ; devant, une Porsche 911',
    focus: '50% 57%',
    note: 'Suivez la flèche : derrière le bâtiment.',
  },
  seo: {
    title: 'Atelier SOLAR CAR 37 à Vouvray : accès, horaires, itinéraire',
    description:
      'SOLAR CAR 37, 395 rue des Entrepreneurs, 37210 Vouvray, à 13 km de Tours. Ouvert du lundi au vendredi, 8 h – 12 h et 13 h – 17 h. Carte et itinéraire.',
  },
  kicker: 'L’atelier',
  h1: 'Votre atelier de vitres teintées et de detailing à Vouvray, près de Tours',
  intro:
    'SOLAR CAR 37 vous accueille dans son atelier de Vouvray, à 13 km de Tours : un espace dédié à la pose de films solaires, au detailing et à la personnalisation de votre véhicule.',
  access:
    'Facile d’accès depuis Tours et l’est de l’agglomération, l’atelier reçoit les conducteurs de toute la Touraine. Pour être sûr d’être accueilli dans les meilleures conditions, appelez-nous ou envoyez votre demande avant de passer : nous convenons ensemble d’un créneau.',
  faq: [
    {
      q: 'Où se trouve l’atelier SOLAR CAR 37 ?',
      a: 'Au 395 rue des Entrepreneurs, 37210 Vouvray (Indre-et-Loire), à 13 km de Tours.',
    },
    {
      q: 'Quels sont vos horaires d’ouverture ?',
      a: 'Du lundi au vendredi, de 8 h à 12 h et de 13 h à 17 h.',
    },
    {
      q: 'Faut-il prendre rendez-vous ?',
      a: 'Oui, de préférence : appelez le 06 12 04 57 00 ou envoyez votre demande de devis, nous fixons ensemble la date de prise en charge du véhicule.',
    },
  ],
};

/** Google reviews: links only — no rating or review is ever displayed without coming from Google. */
// Partner brands (as given by SOLAR CAR 37). Shown as wordmarks in the site's style; a `logo`
// (single-colour SVG or PNG on a transparent background, in public/img/partners/) is shown
// instead, painted in the site's gold. Official logos taken from each brand's own website
// (assets-src/partners/, `node scripts/partner-logos.mjs`); 3M: Simple Icons drawing (CC0).
export const partners = {
  title: 'Nos marques partenaires',
  text: 'Films, outillage et produits professionnels : nous travaillons avec des marques reconnues, choisies pour leur qualité et leur tenue dans le temps.',
  brands: [
    { name: 'Milwaukee', logo: '/img/partners/milwaukee.png' },
    { name: 'TeckWrap', logo: '/img/partners/teckwrap.png' },
    { name: 'RUPES', logo: '/img/partners/rupes.png' },
    { name: '3M', logo: '/img/partners/3m.png' },
    { name: 'Avery Dennison', logo: '/img/partners/avery-dennison.png' },
    // no official Oracal logo to download (Orafol publishes none): the name in gold
    { name: 'Oracal', logo: null },
    { name: 'APA', logo: '/img/partners/apa.png' },
    { name: 'Ravoony', logo: '/img/partners/ravoony.png' },
    { name: 'Solar Screen', logo: '/img/partners/solar-screen.png' },
    { name: 'Tego', logo: '/img/partners/tego.png' },
    { name: 'STEK', logo: '/img/partners/stek.png' },
    { name: 'Protector', logo: '/img/partners/protector.png' },
    { name: 'Koch-Chemie', logo: '/img/partners/koch-chemie.png' },
    { name: 'Polytop', logo: '/img/partners/polytop.png' },
  ],
};

export const reviews = {
  title: 'Votre avis compte',
  text: 'Vous êtes venu à l’atelier ? Partagez votre expérience sur Google : votre avis aide d’autres conducteurs de Touraine à nous trouver. Et pour vous faire une idée avant de venir, lisez les avis de nos clients.',
};

export const contactPage = {
  seo: {
    title: 'Contact et devis : atelier de Vouvray (Tours) | SOLAR CAR 37',
    description:
      'Devis vitres teintées, feux, detailing, covering, ciel étoilé, phares : 06 12 04 57 00 ou contact@solarcar37.fr. Atelier : 395 rue des Entrepreneurs, Vouvray.',
  },
  h1: 'Demander un devis',
  intro: `Décrivez votre véhicule et la prestation souhaitée. Le devis est gratuit, et nous répondons ${quoteTerms.reply}.`,
  // shown after a request sent with attachments (the form service brings the visitor back here)
  thanks: {
    title: 'Demande envoyée | SOLAR CAR 37',
    h1: 'Merci, votre demande est envoyée',
    text: `Nous l’étudions et vous répondons ${quoteTerms.reply} avec un devis détaillé, par e-mail ou par téléphone.`,
    next: ['Gardez votre téléphone à portée : nous pouvons vous appeler pour préciser un détail.', 'Le créneau de rendez-vous éventuel est confirmé par l’atelier : ce n’est pas une réservation automatique.'],
  },
};

export const legalPage = {
  seo: {
    title: 'Mentions légales et confidentialité | SOLAR CAR 37',
    description: 'Mentions légales de SOLAR CAR 37 (Vouvray, Indre-et-Loire) : éditeur, hébergement, tarifs indicatifs, médiation et politique de confidentialité du site.',
  },
  // Host details are required by French law (LCEN). The public site (www.solarcar37.fr) is served
  // by Cloudflare Pages since 17 November 2026; GitHub Pages only serves the noindex preview.
  // Name and address as written in Cloudflare's own terms (checked 6 December 2026); change this
  // if the site moves to another host.
  host: { name: 'Cloudflare, Inc. (Cloudflare Pages)', address: '101 Townsend Street, San Francisco, CA 94107, États-Unis', phone: null },
  publisher: 'Nicolas MALAGA', // directeur de la publication
  // Consumer mediator (mandatory for services sold to private customers, Code de la consommation
  // L612-1): { name, url, address }. Unknown for now: the page shows « à compléter ».
  mediator: null,
  // How long quote requests are kept: the durations of the CNIL reference framework for
  // commercial management (référentiel « gestion des activités commerciales »). To be adjusted
  // if the workshop keeps them for a shorter time.
  retention:
    '3 ans à compter du dernier contact pour une demande restée sans suite ; pour les clients, la durée de la relation commerciale, puis le temps imposé par la loi pour les pièces comptables (10 ans pour les factures)',
};
