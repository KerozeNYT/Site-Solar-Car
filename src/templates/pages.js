import fs from 'node:fs';
import path from 'node:path';
import { simFor, tintPicturesQuery } from './sims.js';
import { bandesScene, capotScene, finScene, firstOfScene, heldByScene, sceneFor, vraisScene } from './scenes/index.js';
import { priceText, vatNote } from '../../content/pricing.js';
import { coveringPage as CP, FINISHES, EFFECTS } from '../../content/covering.js';
import { filmTravel } from '../../content/film.js';
import { films as coveringFilms, ranges as filmRanges } from '../../content/films/index.js';
import { siteThemes } from '../../content/themes.js';
import { giftCard, premium, offerEuros } from '../../content/offers.js';
import { pick as pickServices } from '../../content/zones-services.js';
import { chaptersCss, chaptersJs } from './chapters-assets.js';
import { brefs, brefWhere } from '../../content/bref.js';
import { tarifs, eur } from '../../content/tarifs.js';
import { glazing, glazingPenalty, roadStatus } from '../../content/regulation.js';
import { simulateur } from '../../content/simulateur.js';
import { tours as fromTours } from '../../content/from-tours.js';
import { carMarks, carPrice } from './scenes/commun.js';
import { carField, modelsTable } from './scenes/voiture.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');

/**
 * Static HTML templates. Every page is rendered at build time from content/*.js so search
 * engines get complete, semantic HTML; JavaScript only adds the 3D tour and small comforts.
 */

export const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** a title from the content: escaped, *mot* set in the italic serif (<em>) */
export const rich = (s = '') => esc(s).replace(/\*([^*]+)\*/g, '<em>$1</em>');
/** the same title as plain text (meta tags, labels) */
export const plain = (s = '') => String(s).replace(/\*([^*]+)\*/g, '$1');

const abs = (site, p) => site.siteUrl.replace(/\/$/, '') + p;
const telHref = (phone) => 'tel:' + String(phone).replace(/[^\d+]/g, '').replace(/^0/, '+33');

function addressLine(b) {
  const a = b.address || {};
  return [a.street, [a.postalCode, a.city].filter(Boolean).join(' ')].filter(Boolean).join(', ');
}

/** the same, to be read: the postcode never leaves the town at the end of a line */
function addressShown(b) {
  const a = b.address || {};
  return [esc(a.street || ''), [a.postalCode, a.city].filter(Boolean).map(esc).join('&nbsp;')].filter(Boolean).join(', ');
}

/** +33 6 12 04 57 00 */
export const intlPhone = (phone) => String(phone).replace(/[^\d]/g, '').replace(/^0/, '+33 ').replace(/^(\+33 )(\d)(\d{2})(\d{2})(\d{2})(\d{2})$/, '$1$2 $3 $4 $5 $6');

const fullAddress = (b) => `${b.name}, ${addressLine(b)}`;
const enc = encodeURIComponent;
/** Google Maps / Waze / Apple Plans links to the workshop (no API key, no cookie on our side). */
export function placeLinks(b) {
  const q = enc(fullAddress(b));
  const a = enc(addressLine(b));
  return {
    maps: b.google?.profileUrl || `https://www.google.com/maps/search/?api=1&query=${q}`,
    review: b.google?.reviewUrl || b.google?.profileUrl || `https://www.google.com/maps/search/?api=1&query=${q}`,
    google: `https://www.google.com/maps/dir/?api=1&destination=${q}`,
    waze: `https://waze.com/ul?q=${a}&navigate=yes`,
    apple: `https://maps.apple.com/?daddr=${a}`,
  };
}

// small brand glyphs (inline SVG, currentColor)
const ICONS = {
  instagram:
    '<svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20"><path fill="currentColor" d="M12 7.3A4.7 4.7 0 1 0 16.7 12 4.7 4.7 0 0 0 12 7.3Zm0 7.8A3.1 3.1 0 1 1 15.1 12 3.1 3.1 0 0 1 12 15.1Zm6-8a1.1 1.1 0 1 1-1.1-1.1A1.1 1.1 0 0 1 18 7.1ZM21.1 8.2a5.4 5.4 0 0 0-1.5-3.8 5.4 5.4 0 0 0-3.8-1.5c-1.5-.1-6-.1-7.5 0a5.4 5.4 0 0 0-3.8 1.5A5.4 5.4 0 0 0 2.9 8.2c-.1 1.5-.1 6 0 7.5a5.4 5.4 0 0 0 1.5 3.8 5.4 5.4 0 0 0 3.8 1.5c1.5.1 6 .1 7.5 0a5.4 5.4 0 0 0 3.8-1.5 5.4 5.4 0 0 0 1.5-3.8c.1-1.5.1-6 0-7.5Zm-1.9 9.1a3.1 3.1 0 0 1-1.7 1.7c-1.2.5-4 .4-5.5.4s-4.3.1-5.5-.4a3.1 3.1 0 0 1-1.7-1.7c-.5-1.2-.4-4-.4-5.3s-.1-4.1.4-5.3a3.1 3.1 0 0 1 1.7-1.7c1.2-.5 4-.4 5.5-.4s4.3-.1 5.5.4a3.1 3.1 0 0 1 1.7 1.7c.5 1.2.4 4 .4 5.3s.1 4.1-.4 5.3Z"/></svg>',
  facebook:
    '<svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20"><path fill="currentColor" d="M13.5 21v-7.6h2.6l.4-3h-3V8.5c0-.9.3-1.5 1.6-1.5h1.6V4.3a21 21 0 0 0-2.4-.1c-2.4 0-4 1.4-4 4.1v2.1H7.7v3h2.6V21Z"/></svg>',
  tiktok:
    '<svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20"><path fill="currentColor" d="M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.1v12.4a2.6 2.6 0 1 1-2.6-2.6 2.5 2.5 0 0 1 .8.1V9.7a5.8 5.8 0 0 0-.8-.1 5.7 5.7 0 1 0 5.7 5.7V9a7.3 7.3 0 0 0 4.3 1.4V7.3a4.3 4.3 0 0 1-3.2-1.5Z"/></svg>',
  google:
    '<svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20"><path fill="currentColor" d="M21.6 10.2H12v3.9h5.5a4.7 4.7 0 0 1-2 3.1v2.6h3.3a10 10 0 0 0 2.8-7.6 11.7 11.7 0 0 0 0-2Zm-9.6 11.8a9.8 9.8 0 0 0 6.8-2.5l-3.3-2.6a6.1 6.1 0 0 1-9.1-3.2H3v2.6A10 10 0 0 0 12 22ZM6.4 13.7a6 6 0 0 1 0-3.8V7.3H3a10 10 0 0 0 0 9ZM12 6a5.5 5.5 0 0 1 3.8 1.5l2.9-2.9A9.7 9.7 0 0 0 12 2a10 10 0 0 0-9 5.3l3.4 2.6A6 6 0 0 1 12 6Z"/></svg>',
  phone:
    '<svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20"><path fill="currentColor" d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.2 11.4 11.4 0 0 0 3.6.6 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1 11.4 11.4 0 0 0 .6 3.6 1 1 0 0 1-.3 1Z"/></svg>',
  route:
    '<svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20"><path fill="currentColor" d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 14.5 9 2.5 2.5 0 0 1 12 11.5Z"/></svg>',
  mail:
    '<svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20"><path fill="currentColor" d="M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2Zm0 4-8 5-8-5V6l8 5 8-5Z"/></svg>',
  whatsapp:
    '<svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20"><path fill="currentColor" d="M12 2.2a9.7 9.7 0 0 0-8.4 14.6L2.3 21.7l5-1.3A9.7 9.7 0 1 0 12 2.2Zm0 1.8a7.9 7.9 0 1 1-4.2 14.6l-.3-.2-2.7.7.7-2.6-.2-.3A7.9 7.9 0 0 1 12 4Zm-3.3 3.9c-.2 0-.5.1-.7.3-.3.3-1 .9-1 2.3s1 2.7 1.2 2.9c.1.2 2 3.1 4.9 4.2 2.4 1 2.9.8 3.4.7.5 0 1.7-.7 1.9-1.3.2-.7.2-1.2.2-1.3-.1-.2-.3-.2-.5-.3l-1.9-.9c-.3-.1-.5-.2-.7.1l-.8 1c-.2.2-.3.2-.6.1-.3-.2-1.2-.5-2.2-1.4-.8-.7-1.4-1.6-1.5-1.9-.2-.3 0-.4.1-.6l.4-.5.3-.5c.1-.2 0-.3 0-.5l-.9-2.1c-.2-.5-.4-.5-.6-.5h-.9Z"/></svg>',
  calendar:
    '<svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20"><path fill="currentColor" d="M8 2a1 1 0 0 1 1 1v1h6V3a1 1 0 1 1 2 0v1h1.5A2.5 2.5 0 0 1 21 6.5v12a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 18.5v-12A2.5 2.5 0 0 1 5.5 4H7V3a1 1 0 0 1 1-1Zm11 8H5v8.5c0 .3.2.5.5.5h13c.3 0 .5-.2.5-.5V10Zm-4 2.7a1 1 0 0 1 0 1.4l-3 3a1 1 0 0 1-1.4 0l-1.5-1.5a1 1 0 1 1 1.4-1.4l.8.8 2.3-2.3a1 1 0 0 1 1.4 0Z"/></svg>',
  photo:
    '<svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20"><path fill="currentColor" d="M9.2 4a2 2 0 0 0-1.7.9L6.6 6H4.5A2.5 2.5 0 0 0 2 8.5v9A2.5 2.5 0 0 0 4.5 20h15a2.5 2.5 0 0 0 2.5-2.5v-9A2.5 2.5 0 0 0 19.5 6h-2.1l-.9-1.1A2 2 0 0 0 14.8 4H9.2ZM12 8.5a4.25 4.25 0 1 1 0 8.5 4.25 4.25 0 0 1 0-8.5Zm0 2a2.25 2.25 0 1 0 0 4.5 2.25 2.25 0 0 0 0-4.5Z"/></svg>',
};
// the actions of the header and of the bar of the phones: one stroke, all of the same weight
const drawn = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const LINE = {
  phone: drawn('<path d="M5.6 3.6h2.9l1.9 4.6-2.3 1.7a12.8 12.8 0 0 0 6 6l1.7-2.3 4.6 1.9v2.9a2.1 2.1 0 0 1-2.3 2.1A16.7 16.7 0 0 1 3.5 5.9a2.1 2.1 0 0 1 2.1-2.3Z"/>'),
  chat: drawn('<path d="m3.7 20.3 1.2-4.2a8.5 8.5 0 1 1 3.1 3.1l-4.3 1.1Z"/><path fill="currentColor" stroke="none" d="M9.6 7.9c-.2-.4-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.3.3-.9.9-.9 2.1s.9 2.4 1 2.6c.1.2 1.8 2.8 4.4 3.8 2.1.9 2.6.7 3 .6.5 0 1.5-.6 1.7-1.2.2-.6.2-1 .2-1.1-.1-.2-.3-.2-.5-.4l-1.7-.8c-.2-.1-.4-.1-.6.1l-.7.9c-.1.2-.3.2-.5.1-.3-.2-1.1-.4-2-1.3-.7-.6-1.2-1.4-1.4-1.7-.1-.2 0-.4.1-.5l.4-.4.2-.4v-.5L9.6 7.9Z"/>'),
  quote: drawn('<path d="M6.6 3.5h7.3l4.6 4.6v10.3a2.1 2.1 0 0 1-2.1 2.1H6.6a2.1 2.1 0 0 1-2.1-2.1V5.6a2.1 2.1 0 0 1 2.1-2.1Z"/><path d="M13.7 3.7v4.6h4.6M8.2 12.5h7M8.2 16.2h4.6"/>'),
  calendar: drawn('<rect x="3.8" y="5" width="16.4" height="15.3" rx="2.6"/><path d="M3.8 9.8h16.4M8.2 2.9v4M15.8 2.9v4m-6.7 7.9 2.1 2.1 3.9-4.1"/>'),
  route: drawn('<path d="M12 21.2s6.7-6.3 6.7-11.3a6.7 6.7 0 1 0-13.4 0c0 5 6.7 11.3 6.7 11.3Z"/><circle cx="12" cy="9.7" r="2.4"/>'),
};
/** the WhatsApp conversation with the workshop (content/site.js `whatsapp`), its first words written */
export const whatsappHref = (b, text = b.whatsappText) => (b.whatsapp ? `https://wa.me/${b.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ''}` : '');
const SOCIAL_NAMES = { instagram: 'Instagram', tiktok: 'TikTok', facebook: 'Facebook' };
function socialLinks(b, cls = 'social') {
  const items = Object.entries(b.social || {}).filter(([, v]) => v);
  if (!items.length) return '';
  return `<ul class="${cls}">${items
    .map(([k, v]) => `<li><a href="${esc(v)}" rel="noopener" target="_blank" aria-label="${esc(b.name)} sur ${SOCIAL_NAMES[k] || k}">${ICONS[k] || ''}<span>${SOCIAL_NAMES[k] || k}</span></a></li>`)
    .join('')}</ul>`;
}

/** Location phrase for titles: the city once known, otherwise the department. */
export function placeLabel(b) {
  return b.address?.city ? `${b.address.city} (${b.departmentCode})` : `${b.department} (${b.departmentCode})`;
}

// ------------------------------------------------------------------------- structured data
/**
 * The exceptional closures of content/site.js (`business.closures`), checked and in order of date.
 * A wrong entry stops the build: a closure announced on the wrong day is worse than none.
 */
export function closuresOf(b) {
  // a real day of the calendar (« 2027-02-30 » is refused)
  const day = (d) => {
    if (typeof d !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
    const t = new Date(`${d}T12:00:00Z`);
    return !Number.isNaN(t.getTime()) && t.toISOString().slice(0, 10) === d;
  };
  const list = (b.closures || []).map((c) => ({ from: c.from, to: c.to ?? c.from, label: c.label || '' }));
  for (const c of list) {
    if (!day(c.from) || !day(c.to)) throw new Error(`content/site.js, closures : date illisible (${JSON.stringify(c)}), attendu AAAA-MM-JJ`);
    if (c.to < c.from) throw new Error(`content/site.js, closures : la fin (${c.to}) précède le début (${c.from})`);
  }
  list.sort((a, c) => (a.from < c.from ? -1 : a.from > c.from ? 1 : 0));
  list.forEach((c, i) => {
    if (i && c.from <= list[i - 1].to) throw new Error(`content/site.js, closures : ${list[i - 1].from} – ${list[i - 1].to} et ${c.from} – ${c.to} se chevauchent`);
  });
  return list;
}
/** what src/js/closures.js needs to announce the next closure: on <body> (page()), nothing when the list is empty */
function closuresAttr(b) {
  const list = closuresOf(b);
  return list.length ? ` data-closures="${esc(JSON.stringify({ days: b.closureNoticeDays ?? 30, list: list.map((c) => [c.from, c.to, c.label]) }))}"` : '';
}

/**
 * The workshop as schema.org data. `AutomotiveBusiness` since 7 December 2026: `AutoBodyShop`
 * means a body repair shop, which the workshop is not (window tint, covering, detailing, lights).
 * `brief`: the same business without its catalogue of offers, for the pages of a service, whose
 * `provider` would otherwise be a bare reference that no search engine follows to another page.
 */
function localBusiness(ctx, brief = false) {
  const b = ctx.business;
  const links = placeLinks(b);
  const data = {
    '@context': 'https://schema.org',
    '@type': 'AutomotiveBusiness',
    '@id': abs(b, '/#entreprise'),
    name: b.name,
    description: ctx.home.seo.description,
    url: abs(b, '/'),
    logo: abs(b, '/img/brand/logo-officiel-480.png'),
    // (real photos: the front of the building, then a car seen to at the workshop)
    image: [`${ctx.atelierPage.photo.id}-1280.webp`, `${ctx.atelierPage.photo.id}-og.jpg`, 'porsche-panamera-vitres-teintees-wide-1600.jpg'].map((f) => abs(b, `/img/realisations/${f}`)),
    slogan: b.tagline,
    hasMap: links.maps,
    priceRange: b.priceRange || undefined,
    currenciesAccepted: 'EUR',
    areaServed: [
      { '@type': 'AdministrativeArea', name: `${b.department} (${b.departmentCode})` },
      ...(b.address?.city ? [{ '@type': 'City', name: b.address.city }] : []),
      ...[...new Set([...(b.nearby || []), ...mainTowns(ctx, 60, 30).map((z) => z.town)])].map((n) => ({ '@type': 'City', name: n })),
    ],
    knowsAbout: ctx.services.map((s) => s.name),
    ...(brief
      ? {}
      : {
          makesOffer: ctx.services.map((s) => ({
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: s.name, url: abs(b, `/${s.slug}/`) },
            ...offerPrice(ctx, s.slug),
          })),
          hasOfferCatalog: offerCatalog(ctx),
        }),
  };
  if (b.legalName) data.legalName = b.legalName;
  if (b.phone) data.telephone = intlPhone(b.phone);
  if (b.email) data.email = b.email;
  if (b.siret) data.identifier = { '@type': 'PropertyValue', propertyID: 'SIRET', value: b.siret.replace(/\s/g, '') };
  if (b.phone || b.email)
    data.contactPoint = {
      '@type': 'ContactPoint',
      contactType: 'customer service',
      telephone: b.phone ? intlPhone(b.phone) : undefined,
      email: b.email || undefined,
      areaServed: 'FR',
      availableLanguage: 'French',
    };
  const a = b.address || {};
  if (a.street || a.city) {
    data.address = {
      '@type': 'PostalAddress',
      streetAddress: a.street || undefined,
      postalCode: a.postalCode || undefined,
      addressLocality: a.city || undefined,
      addressRegion: b.region,
      addressCountry: 'FR',
    };
  }
  if (b.geo) data.geo = { '@type': 'GeoCoordinates', latitude: b.geo.lat, longitude: b.geo.lng };
  if (b.openingHours)
    data.openingHoursSpecification = b.openingHours.map((h) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: h.days,
      opens: h.opens,
      closes: h.closes,
    }));
  // the exceptional closures, each with its dates. « Closed all day » is written the way Google
  // documents it for a business: opens and closes both at 00:00.
  const closed = closuresOf(b);
  if (closed.length)
    data.specialOpeningHoursSpecification = closed.map((c) => ({
      '@type': 'OpeningHoursSpecification',
      validFrom: c.from,
      validThrough: c.to,
      opens: '00:00',
      closes: '00:00',
    }));
  const same = [...new Set([...Object.values(b.social || {}), b.google?.mapsUrl, b.google?.profileUrl].filter(Boolean))];
  if (b.google?.mapsUrl) data.hasMap = b.google.mapsUrl;
  if (same.length) data.sameAs = same;
  return data;
}

/** price (or range) of a service as schema.org fields, from content/pricing.js */
function offerPrice(ctx, slug) {
  const P = ctx.pricing;
  const spec = (min, max) => ({
    priceSpecification: { '@type': 'PriceSpecification', priceCurrency: 'EUR', minPrice: min, maxPrice: max },
  });
  if (slug === 'vitres-teintees') {
    const v = Object.values(P.tint.rearPackage);
    // the dearest: a van, or a Tesla Model 3 with its whole rear window
    return spec(Math.min(P.tint.frontOnly, ...v), Math.max(...v, P.tint.rearPackage.berline + P.tint.wholeRearWindow) + P.tint.frontWithRear);
  }
  if (slug === 'feux-arriere-teintes') return spec(P.lights.perPair.min, P.lights.perPair.max * 2);
  if (slug === 'renovation-phares') return spec(P.headlights.renovation, P.headlights.renovation + P.headlights.options.reduce((a, o) => a + o.price, 0));
  if (slug === 'ciel-etoile' && P.starlight.range.validated) return spec(P.starlight.range.min, P.starlight.range.max);
  return {};
}

/**
 * Every package and its price (1 December 2026), as one catalogue per service: the window tint by
 * package and type of vehicle, the tinted lights, the headlights and their option; the services on
 * quote listed without a price (content/pricing.js, content/booking.js).
 */
function offerCatalog(ctx) {
  const b = ctx.business;
  const P = ctx.pricing;
  const B = ctx.booking;
  const svc = (slug) => ctx.services.find((s) => s.slug === slug);
  const offer = (name, price, slug) => ({
    '@type': 'Offer',
    name,
    ...(price != null ? { price: String(price), priceCurrency: 'EUR' } : {}),
    itemOffered: { '@type': 'Service', name, url: abs(b, `/${slug}/`) },
  });
  // a starting price (« à partir de »), or a range: the quote sets the exact amount
  const offerFrom = (name, min, slug, max) => ({
    ...offer(name, null, slug),
    priceSpecification: { '@type': 'PriceSpecification', priceCurrency: 'EUR', minPrice: String(min), ...(max ? { maxPrice: String(max) } : {}) },
  });
  const catalog = (slug, items) => (svc(slug) && items.length ? { '@type': 'OfferCatalog', name: svc(slug).name, url: abs(b, `/${slug}/`), itemListElement: items } : null);
  const tint = B?.tintFormulas
    ? [
        ...B.tintFormulas
          .filter((f) => ['rear', 'full'].includes(f.id))
          .flatMap((f) => P.vehicleTypes.filter((v) => f.price(v.id) != null).map((v) => offer(`Vitres teintées ${f.label} : ${v.label}`, f.price(v.id), 'vitres-teintees'))),
        ...B.tintFormulas.filter((f) => !['rear', 'full'].includes(f.id)).map((f) => offer(`Vitres teintées : ${f.label}`, f.price(), 'vitres-teintees')),
        ...P.tint.windshield.films.filter((x) => x.id !== 'teinte50').map((x) => offer(`Film pare-brise ${x.label}`, x.price, 'vitres-teintees')),
      ]
    : [];
  const lights = (B?.lightsBooking?.pairs || []).map((p) => offer(`Feux teintés (vinyle fumé) : ${p.label}`, P.lights.perPair.max * p.count, 'feux-arriere-teintes'));
  const phares = [offer('Rénovation de phares (les deux)', P.headlights.renovation, 'renovation-phares'), ...P.headlights.options.map((o) => offer(`Rénovation de phares + ${o.label.toLowerCase()}`, P.headlights.renovation + o.price, 'renovation-phares'))];
  const detailing = P.detailing.packages.map((p) => offerFrom(`Detailing : ${p.label}`, p.from, 'detailing-carrosserie'));
  const sky = P.starlight.range;
  const list = [
    catalog('vitres-teintees', tint),
    catalog('feux-arriere-teintes', lights),
    catalog('renovation-phares', phares),
    catalog('detailing-carrosserie', detailing),
    catalog('covering-dechromage', [offerFrom(P.covering.full.label, P.covering.full.from, 'covering-dechromage'), offer(P.covering.partial.label, null, 'covering-dechromage')]),
    catalog('dechromage', [offerFrom(P.covering.dechromage.label, P.covering.dechromage.from, 'dechromage')]),
    catalog('ciel-etoile', [sky.validated ? offerFrom('Ciel étoilé', sky.min, 'ciel-etoile', sky.max) : offer('Ciel étoilé', null, 'ciel-etoile')]),
  ].filter(Boolean);
  return { '@type': 'OfferCatalog', name: `Prestations ${b.name}`, itemListElement: list };
}

const faqLd = (faq) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
});

const breadcrumbLd = (b, items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: abs(b, it.path) })),
});

/** service pages that carry a 3D simulator (src/templates/sims.js) */
const SIMS = new Set(['vitres-teintees', 'ciel-etoile']);

const ld = (obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`;

// ------------------------------------------------------------------------- shared chrome
// <head> of every page. The speculation rules ask Chrome / Edge to fetch a page of the site as
// soon as the visitor hovers its link (or presses it on a phone): the next page opens at once.
// The inline scripts are allowed by their hash in the Content-Security-Policy (scripts/security.mjs).
// The seasonal look (content/themes.js): data-saison on <html>, set before the first paint from the
// day in Paris, or ?apercu-theme=<id> (kept for the visit; « aucun » goes back to the dates).
// A look without dates (content/themes.js) is only seen in preview.
const themeScript = `<script>(function(d,T){var id,q=/[?&]apercu-theme=([a-z-]+)/.exec(location.search);try{if(q){if(q[1]==='aucun')sessionStorage.removeItem('sc37-theme');else sessionStorage.setItem('sc37-theme',q[1])}id=sessionStorage.getItem('sc37-theme')}catch(e){}if(!id){var t=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());for(var i=0;i<T.length;i++)if(t>=T[i][1]&&t<=T[i][2])id=T[i][0]}for(var j=0;j<T.length;j++)if(T[j][0]===id){d.documentElement.setAttribute('data-saison',id);var m=d.querySelector('meta[name="theme-color"]');if(m)m.content=T[j][3]}})(document,${JSON.stringify(siteThemes.map((t) => [t.id, t.starts || '~', t.ends || '', t.color]))})</script>`;
// The promotion band (src/js/main.js, showBand) seen on a previous page is kept in the browser for
// twelve hours with its height: its room is made here, before the first paint, so that nothing
// jumps when it is shown again (not once closed, nor past its end, nor on another screen width).
const bandScript = `<script>(function(d){try{if(/\\/(reservation\\/confirmee|devis)\\//.test(location.pathname)||/[?&]apercu-bandeau=/.test(location.search))return;var k=JSON.parse(localStorage.getItem('sc37-band-kept')),n=Date.now();if(!k||!k.b||!k.h||n-k.t>432e5||k.b.ends<n||k.w!==innerWidth||sessionStorage.getItem('sc37-band')===k.b.id)return;var e=d.documentElement;e.style.setProperty('--band-h',k.h+'px');e.classList.add('has-band')}catch(e){}})(document)</script>`;
function head(ctx, { title, description, path, image = '/stills/og.jpg', preload = '', noindex = false, extra = '', manifest = '/site.webmanifest', touchIcon = '/apple-touch-icon.png?v=2', tete = false }) {
  const b = ctx.business;
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(abs(b, path))}">
${noindex ? '<meta name="robots" content="noindex, follow">' : '<meta name="robots" content="index, follow, max-image-preview:large">'}
<meta name="theme-color" content="#07080a">
<meta property="og:type" content="website">
<meta property="og:locale" content="fr_FR">
<meta property="og:site_name" content="${esc(b.name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(abs(b, path))}">
<meta property="og:image" content="${esc(abs(b, image))}">
<meta property="og:image:width" content="${/-1600\.jpg$/.test(image) ? 1600 : 1200}">
<meta property="og:image:height" content="${/-1600\.jpg$/.test(image) ? 900 : 630}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico?v=2" sizes="16x16 32x32 48x48">
<link rel="icon" href="/favicon-48.png?v=2" sizes="48x48" type="image/png">
<link rel="icon" href="/favicon-96.png?v=2" sizes="96x96" type="image/png">
<link rel="icon" href="/favicon-192.png?v=2" sizes="192x192" type="image/png">
<link rel="apple-touch-icon" href="${touchIcon}">
<link rel="manifest" href="${manifest}">
${preload}
${(ctx.assets.fonts || [ctx.assets.font]).map((f) => `<link rel="preload" href="${f}" as="font" type="font/woff2" crossorigin>`).join('\n')}
<link rel="stylesheet" href="${ctx.assets.css}">
${tete ? '<link rel="expect" href="#tete" blocking="render">\n' : ''}<script>(function(d){var c=d.documentElement.classList,n=navigator.connection;c.add('js');if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&!(n&&(n.saveData||/2g|3g/.test(n.effectiveType||'')))&&!/[?&]static\\b/.test(location.search))c.add('tour-live')})(document)</script>
${ctx.assets.passage ? `<script>${ctx.assets.passage}</script>` : ''}
${themeScript}
${bandScript}
<script type="speculationrules">{"prefetch":[{"where":{"and":[{"href_matches":"/*"},{"not":{"href_matches":"/design/*"}}]},"eagerness":"moderate"}]}</script>
${extra}
</head>`;
}

const CHEVRON = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="m6 9 6 6 6-6"/></svg>';

/** the logo of each seasonal look (content/themes.js), hidden and never downloaded outside its
 *  dates (loading="lazy" + display: none); the Christmas one is taller (room for the hat) */
const NOEL_PAD = { 'logo-horizontal': 0.2, 'logo-officiel': 0.1 };
function seasonLogos(name, widths, sizes, w, h, altPrefix) {
  return siteThemes
    .filter((t) => t.logo !== false)
    .map((t) => {
      const hh = t.id === 'noel' ? Math.round(h * (1 + NOEL_PAD[name])) : h;
      return `<img class="logo-saison logo-saison--${t.id}" src="/img/brand/${name}-${t.id}-${widths[0]}.webp" srcset="${widths.map((x) => `/img/brand/${name}-${t.id}-${x}.webp ${x}w`).join(', ')}" sizes="${sizes}" width="${w}" height="${hh}" alt="${altPrefix}SOLAR CAR 37" loading="lazy" decoding="async">`;
    })
    .join('');
}

/** what SOLAR CAR Premium is worth, said honestly from content/offers.js and content/pricing.js:
 *  the price of services that pays the card back (its price / its discount), and whether the
 *  cheapest window tint already does (« rentable dès la première voiture ») */
export function premiumMath(ctx) {
  const breakEven = Math.ceil(premium.price / (premium.percent / 100));
  const tintFrom = Math.min(...Object.values(ctx.pricing?.tint?.rearPackage || { x: Infinity }));
  return { breakEven, tintFrom, tintSaves: Math.round(tintFrom * premium.percent) / 100, firstCar: (tintFrom * premium.percent) / 100 >= premium.price };
}
/** the sums of the Premium card, done honestly: what it takes off, when it has paid for itself;
 *  the workshop's own prices on the page of the tinted windows */
function premiumSums(ctx, slug) {
  const m = premiumMath(ctx);
  const T = ctx.pricing.tint;
  const e = (n) => `${String(Math.round(n * 100) / 100).replace('.', ',')} €`;
  const rows =
    slug === 'vitres-teintees'
      ? [
          ['3/4 arrière, au premier prix', m.tintFrom],
          ['3/4 arrière d’une berline', T.rearPackage.berline],
          ['Toutes les vitres d’un SUV', T.rearPackage.suv + T.frontWithRear],
        ].filter(([, v]) => v > 0)
      : [
          ['Une prestation de 250 €', 250],
          ['Une prestation de 400 €', 400],
          ['Une prestation de 700 €', 700],
        ];
  const table = rows
    .map(([label, v]) => {
      const save = Math.round(v * premium.percent) / 100;
      const paid = save >= premium.price;
      return `<li><span>${esc(label)}</span><b>${e(v)}</b><i>−${e(save)}</i><em${paid ? ' class="is-paid"' : ''}>${paid ? `carte remboursée, +${e(save - premium.price)}` : `il reste ${e(premium.price - save)} à rattraper`}</em></li>`;
    })
    .join('');
  return `<ul class="pp__calc" aria-label="Exemples avec la carte">${table}</ul><p>En plus, un cadeau à chaque visite (dès ${esc(offerEuros(premium.countFrom))}) : microfibre et parfum, carte cadeau de 50 €, vitres avant offertes, feux teintés offerts…</p>`;
}

/**
 * The end of a page (30 December 2026): the brands the workshop works with, the gift card and the
 * Premium card, on one line (three rows on a phone), each leading to its page. They were three tall
 * blocks, and a window that slid over the page. `gift`: the question that leads to the gift card;
 * `slug`: the service, for the examples of the Premium card.
 */
export function extrasBlock(ctx, { gift = 'Un cadeau pour un passionné d’automobile ?', slug = '' } = {}) {
  const m = premiumMath(ctx);
  const euros = (n) => `${String(Math.round(n * 100) / 100).replace('.', ',')} €`;
  const names = (ctx.partners?.brands || []).map((x) => x.name);
  const paid = slug === 'vitres-teintees' && m.firstCar ? `Remboursée dès la première voiture : une pose à l’arrière (dès ${euros(m.tintFrom)}) suffit.` : `Remboursée dès ${euros(m.breakEven)} de prestation.`;
  const cell = (href, title, text, more = '', id = '') => `<li${id ? ` id="${id}"` : ''}><a href="${href}"><span>${title}</span><i aria-hidden="true">→</i></a><p>${text}</p>${more}</li>`;
  return `<section class="extras" aria-label="Nos marques, la carte cadeau et la carte Premium">
  <div class="container"><ul class="extras__row">
    ${names.length ? cell('/atelier-vouvray/#marques', esc(ctx.partners.title), `Films, outillage et produits professionnels : ${esc(names.slice(0, -1).join(', '))} et ${esc(names[names.length - 1])}.`) : ''}
    ${cell('/carte-cadeau/', 'Carte cadeau SOLAR CAR 37', `${gift} De ${eurosFr(giftCard.min)} à ${eurosFr(giftCard.max)}, sur toutes les prestations de l’atelier, en une ou plusieurs fois, pendant ${giftCard.months} mois. À imprimer, ou envoyée par e-mail le jour choisi.`)}
    ${cell('/premium/', `${esc(premium.name)}<b class="premium-plus">+</b>`, `${offerEuros(premium.price)} par an, −${premium.percent} % sur toutes les prestations, toute l’année. ${paid}`, `<details class="extras__more"><summary>Des exemples et les cadeaux</summary>${premiumSums(ctx, slug)}</details>`, slug ? `premium-${slug}` : '')}
  </ul></div>
</section>`;
}

/** « Premium+ » in the menu: a link like the others, and a small card on hover that says why */
function premiumLink(ctx, current) {
  const m = premiumMath(ctx);
  const euros = (n) => `${String(n).replace('.', ',')} €`;
  return `<li class="site-nav__premium" style="--i:${ctx.nav.length}"><a href="/premium/"${current === '/premium/' ? ' aria-current="page"' : ''} aria-describedby="premium-pop"><span>Premium<b class="premium-plus">+</b></span><small>−${premium.percent} % toute l’année</small></a>
<div class="premium-pop" id="premium-pop" role="tooltip"><p class="premium-pop__k">${esc(premium.name)}</p><p class="premium-pop__big">${esc(offerEuros(premium.price))}<small> / an</small></p><ul><li><b>−${premium.percent} %</b> sur toutes les prestations, toute l’année</li><li>Rentabilisée dès <b>${euros(m.breakEven)}</b> de prestation${m.firstCar ? ` : une pose de vitres teintées (dès ${euros(m.tintFrom)}) la rembourse <b>dès la première voiture</b>` : ''}</li><li>Un cadeau à chaque visite (dès ${esc(offerEuros(premium.countFrom))}) : carte cadeau de 50 €, vitres avant offertes…</li></ul><span class="premium-pop__go">Découvrir la carte →</span></div></li>`;
}

/** where « Devis » and « Prendre RDV » lead, for the service of the page (`bar`, see actionBar) */
const quoteHref = (bar) => `/contact/${bar?.quote ? `?prestation=${bar.quote}` : ''}`;
// (a service priced on quote goes along too: the booking page then leads to its form)
const bookHref = (bar) => `/reservation/${bar?.book === true ? '' : bar?.book || bar?.quote ? `?prestation=${bar.book || bar.quote}` : ''}`;

/**
 * The header. On a phone, the logo and the menu: the actions are under the thumb (actionBar). From
 * 761 px wide, the phone, WhatsApp, « Devis » by its outline and « Prendre RDV » in gold beside them.
 * On the page of a service that is not booked online (detailing, covering, starlight ceiling,
 * headlights), the golden button, still the last one, is « Devis gratuit », as in the bar of a phone.
 * Without JavaScript the menu opens by its address (#menu-principal, :target).
 */
function header(ctx, current = '', bar = {}) {
  const b = ctx.business;
  const here = (href) => (current === href ? ' aria-current="page"' : '');
  const items = ctx.nav
    .map((n, idx) => {
      if (!n.services && !n.menu) return `<li style="--i:${idx}"${n.wide ? ' class="site-nav__wide"' : ''}><a href="${n.href}"${here(n.href)}>${esc(n.label)}</a></li>`;
      // a drop-down: the service pages with their price, or the other pages of the site; each with its line
      const pages = n.services ? ctx.services.map((s) => ({ href: `/${s.slug}/`, label: s.name, short: s.short, price: quickPrice(ctx, s.slug) })) : n.menu;
      const id = `menu-${n.id || 'prestations'}`;
      const inside = pages.some((p) => current === p.href || (p.href === '/guides/' && current.startsWith('/guides/')));
      const links = pages.map((p, i) => `<li style="--i:${i}"><a href="${p.href}"${here(p.href)}><strong>${esc(p.label)}</strong>${p.price || ''}<span>${esc(p.short)}</span></a></li>`).join('');
      return `<li class="site-nav__group${inside ? ' is-current' : ''}" style="--i:${idx}" data-submenu><button class="site-nav__trigger" type="button" aria-expanded="false" aria-controls="${id}">${esc(n.label)} ${CHEVRON}</button><ul class="site-nav__sub" id="${id}">${links}</ul></li>`;
    })
    .join('');
  // online booking (content/booking.js): « Prendre RDV » beside « Devis »
  const book = !!ctx.booking?.bookingRules.api;
  const onQuote = !book || !!(bar?.quote && !bar.book);
  const quoteLink = `<a class="btn btn--${onQuote ? 'gold' : 'ghost'} btn--sm site-header__quote" href="${esc(quoteHref(bar))}"${here('/contact/')}>Devis${onQuote ? ' gratuit' : ''}</a>`;
  const bookLink = book ? `<a class="btn btn--${onQuote ? 'ghost' : 'gold'} btn--sm site-header__book" href="${esc(bookHref(bar))}"${here('/reservation/')}>Prendre RDV</a>` : '';
  const where = `<li class="site-nav__where" style="--i:${ctx.nav.length + 1}"><p>${addressShown(b)}${b.hoursText ? `<br>${esc(b.hoursText)}` : ''}</p><p><a href="${esc(placeLinks(b).google)}" rel="noopener" target="_blank">Itinéraire</a>${b.phone ? `<a href="${telHref(b.phone)}">${esc(b.phone)}</a>` : ''}</p></li>`;
  return `<a class="skip-link" href="#contenu">Aller au contenu</a>
<header class="site-header" data-header>
  <a class="site-header__logo" href="/" aria-label="${esc(b.name)}, accueil"><img class="logo-base" src="/img/brand/logo-horizontal-clair-200.webp" srcset="/img/brand/logo-horizontal-clair-200.webp 200w, /img/brand/logo-horizontal-clair-400.webp 400w" sizes="114px" width="114" height="44" alt="${esc(b.name)}">${seasonLogos('logo-horizontal', [200, 400], '114px', 114, 44, '')}</a>
  <nav class="site-nav" aria-label="Navigation principale">
    <button class="site-nav__toggle" type="button" aria-expanded="false" aria-controls="menu-principal" data-nav-toggle><span class="site-nav__bars" aria-hidden="true"></span><span class="visually-hidden">Menu</span></button>
    <noscript><a class="site-nav__toggle" href="#menu-principal"><span class="site-nav__bars" aria-hidden="true"></span><span class="visually-hidden">Menu</span></a><a class="site-nav__toggle site-nav__toggle--shut" href="#contenu"><span class="site-nav__bars" aria-hidden="true"></span><span class="visually-hidden">Fermer le menu</span></a></noscript>
    <ul class="site-nav__list" id="menu-principal">${items}${premiumLink(ctx, current)}${where}<noscript><li class="site-nav__close"><a href="#contenu">Fermer le menu</a></li></noscript></ul>
  </nav>
  <div class="site-header__acts"${onQuote ? '' : ' data-or="btn--gold btn--ghost"'}>
    ${b.phone ? `<a class="site-header__act site-header__phone" href="${telHref(b.phone)}" aria-label="Appeler l’atelier : ${esc(b.phone)}">${LINE.phone}<span>${esc(b.phone)}</span></a>` : ''}
    ${b.whatsapp ? `<a class="site-header__act site-header__chat" href="${esc(whatsappHref(b, chatWords(bar)))}" rel="noopener" target="_blank" aria-label="Écrire sur WhatsApp">${LINE.chat}<span>WhatsApp</span></a>` : ''}
    ${onQuote ? bookLink : quoteLink}
    ${onQuote ? quoteLink : bookLink}
  </div>
</header>`;
}

function contactLines(b, { compact = false } = {}) {
  const rows = [];
  const addr = addressShown(b);
  if (addr) rows.push(`<li><span class="label">Adresse</span> ${addr}</li>`);
  if (b.phone) rows.push(`<li><span class="label">Téléphone</span> <a href="${telHref(b.phone)}">${esc(b.phone)}</a></li>`);
  if (b.whatsapp) rows.push(`<li><span class="label">WhatsApp</span> <a href="${esc(whatsappHref(b))}" rel="noopener" target="_blank">Écrire sur WhatsApp</a></li>`);
  if (b.email) rows.push(`<li><span class="label">E-mail</span> <a href="mailto:${esc(b.email)}">${esc(b.email)}</a>${b.emailAlt && !compact ? `<br><a href="mailto:${esc(b.emailAlt)}">${esc(b.emailAlt)}</a>` : ''}</li>`);
  // [data-hours]: src/js/closures.js adds the next exceptional closure there
  if (b.hoursText && !compact) rows.push(`<li data-hours><span class="label">Horaires</span> ${esc(b.hoursText)}</li>`);
  if (!rows.length && !compact)
    rows.push(`<li class="todo">Coordonnées de l’atelier à compléter (adresse, téléphone, e-mail).</li>`);
  return rows.length ? `<ul class="contact-lines">${rows.join('')}</ul>` : '';
}

/** the advertising tags' settings (content/site.js `ads`), read by src/js/ads.js; nothing when off */
function adsOn(b) {
  return !!(b.ads?.metaPixelId || b.ads?.googleAdsId);
}
function adsAttr(b) {
  if (!adsOn(b)) return '';
  const a = b.ads;
  return ` data-ads="${esc(JSON.stringify({ meta: a.metaPixelId || null, gads: a.googleAdsId || null, labels: a.googleAdsLabels || {} }))}"`;
}

function footer(ctx) {
  const b = ctx.business;
  const links = placeLinks(b);
  const credit = ctx.car.credit
    ? `<p class="site-footer__credit">${ctx.car.credit.url ? `<a href="${esc(ctx.car.credit.url)}" rel="noopener">${esc(ctx.car.credit.text)}</a>` : esc(ctx.car.credit.text)}</p>`
    : '';
  return `<footer class="site-footer">
  <div class="saison-horizon" aria-hidden="true"><span class="saison-horizon__sun"></span><span class="saison-horizon__grid"></span><span class="saison-horizon__palms"><img src="/img/saisons/palmier-1.svg" alt="" width="610" height="780" loading="lazy" decoding="async"><img src="/img/saisons/palmier-3.svg" alt="" width="580" height="600" loading="lazy" decoding="async"><img src="/img/saisons/palmier-2.svg" alt="" width="630" height="690" loading="lazy" decoding="async"></span></div>
  <div class="container site-footer__grid">
    <div>
      <a class="site-footer__logo" href="/" aria-label="${esc(b.name)}, accueil"><img class="logo-base" src="/img/brand/logo-officiel-clair-240.webp" srcset="/img/brand/logo-officiel-clair-240.webp 240w, /img/brand/logo-officiel-clair-480.webp 480w" sizes="132px" width="132" height="142" alt="Logo ${esc(b.name)}" loading="lazy">${seasonLogos('logo-officiel', [240, 480], '132px', 132, 142, 'Logo ')}</a>
      <p class="site-footer__tag">${esc(b.tagline)} à ${esc(b.address.city)}, près de Tours (${esc(b.departmentCode)}).</p>
      ${contactLines(b)}
      ${socialLinks(b, 'social social--footer')}
    </div>
    <nav aria-label="Prestations">
      <h2 class="site-footer__title">Prestations</h2>
      <ul>${ctx.services.map((s) => `<li><a href="/${s.slug}/">${esc(s.name)}</a></li>`).join('')}${jobPages(ctx).map((l) => `<li><a href="/${esc(l.slug)}/">${esc(l.name)}</a></li>`).join('')}</ul>
    </nav>
    ${ctx.zones?.length ? `<nav aria-label="Zones d’intervention">
      <h2 class="site-footer__title">Zones d’intervention</h2>
      <ul class="site-footer__zones">${[...ctx.zones].filter((z) => z.minutes <= 60 && (z.index || z.merged)).sort((a, c) => c.population - a.population).slice(0, 10).map((z) => `<li><a href="${esc(z.href)}">${z.merged ? `Vitres teintées ${esc(z.town)}` : esc(z.town)}</a></li>`).join('')}<li><a href="${ctx.zonesPage.path}">Toutes les communes</a></li></ul>
    </nav>` : ''}
    <nav aria-label="Informations">
      <h2 class="site-footer__title">Informations</h2>
      <ul><li><a href="/tarifs/">Tarifs</a></li>${ctx.scenes.teinte?.on ? '<li><a href="/simulateur-vitres-teintees/">Simulateur de teinte</a></li>' : ''}<li><a href="/contact/">Contact &amp; devis</a></li><li><a href="/atelier-vouvray/">L’atelier à ${esc(b.address?.city || '')}</a></li><li><a href="/guides/">Guides pratiques</a></li><li><a href="/actualites/">Actualités</a></li><li><a href="/carte-cadeau/">Carte cadeau</a></li><li><a href="/premium/">${esc(premium.name)}</a></li><li><a href="${esc(links.maps)}" rel="noopener" target="_blank">Nos avis Google</a></li><li><a href="/mentions-legales/">Mentions légales</a></li>${adsOn(b) ? '<li><button type="button" class="site-footer__cookies" data-cookie-prefs>Gérer les cookies</button></li>' : ''}</ul>
    </nav>
  </div>
  <div class="container site-footer__bottom">
    <p>© <span data-year>${new Date().getFullYear()}</span> ${esc(b.name)}${b.siret ? ` · SIRET ${esc(b.siret)}` : ''} · ${esc(vatNote)}</p>
    ${credit}
  </div>
</footer>`;
}

/**
 * The bar of the phones: the four ways to the workshop, under the thumb on every page, from the
 * first screen, during the home film too. The main action of the page is the last one, alone in
 * gold. `bar`, from the page:
 *   book   « Prendre RDV » as the main action, for this service of the online booking ('vitres',
 *          'feux', or true for the booking page as it opens); otherwise the quote
 *   quote  the service the quote form opens on
 *   what   the service named in the first words of the WhatsApp message
 *   route  the way to the workshop in place of WhatsApp (the pages about the place)
 *   false  no bar (the page has its own: quote form, online booking)
 * content/site.js `whatsappBar: false` puts the way to the workshop back everywhere.
 */
const chatWords = (bar) => (bar?.what ? `Bonjour, je souhaite un renseignement (${bar.what}). Ma voiture : ` : undefined);
function actionBar(ctx, bar = {}) {
  if (bar === false) return '';
  const b = ctx.business;
  const online = !!ctx.booking?.bookingRules?.api;
  const chat = b.whatsapp && b.whatsappBar !== false && !bar.route;
  const act = (href, icon, label, attrs = '') => `<a href="${esc(href)}"${attrs}>${icon}<span>${label}</span></a>`;
  const out = ' rel="noopener" target="_blank"';
  const gold = ' class="action-bar__main"';
  const book = bar.book && online;
  return `<nav class="action-bar" aria-label="Actions rapides"${book ? ' data-or="action-bar__main"' : ''}>
  ${b.phone ? act(telHref(b.phone), LINE.phone, 'Appeler') : ''}
  ${chat ? act(whatsappHref(b, chatWords(bar)), LINE.chat, 'WhatsApp', out) : act(placeLinks(b).google, LINE.route, 'Itinéraire', out)}
  ${book ? act(quoteHref(bar), LINE.quote, 'Devis') : online ? act(bookHref(bar), LINE.calendar, 'RDV', ' aria-label="Prendre RDV"') : ''}
  ${book ? act(bookHref(bar), LINE.calendar, 'Prendre RDV', gold) : act(quoteHref(bar), LINE.quote, 'Devis gratuit', gold)}
</nav>`;
}

/** The workshop: address, hours, live map and directions (home, services, contact, atelier). */
// the access plan (scripts/map/plan.py): two drawn pictures, labels laid over them in the page's fonts
const PLAN = (() => {
  try {
    return JSON.parse(fs.readFileSync(path.join(ROOT, 'content/plan.json'), 'utf8'));
  } catch {
    return null;
  }
})();

/** the route of the access plan, as drawn in public/map/plan.svg (its gold line, 5 wide): a light
 *  runs along it, over the picture (the page's own SVG, same 1600 × 1100 frame) */
const PLAN_ROUTE = (() => {
  try {
    const svg = fs.readFileSync(path.join(ROOT, 'public/map/plan.svg'), 'utf8');
    return (svg.match(/<path d="([^"]+)" fill="none" stroke="#e3c27a" stroke-width="5"/) || [])[1] || '';
  } catch {
    return '';
  }
})();

/**
 * Access plan: the way from the centre of Tours to the workshop (overview), and the arrival in
 * the business park (zoom). Sharp at any size: drawn shapes (SVG) and the page's own text.
 */
function accessPlan(ctx) {
  const b = ctx.business;
  const links = placeLinks(b);
  if (!PLAN) return '';
  const at = (p) => `left:${p.x}%;top:${p.y}%`;
  const street = (b.address?.street || '').replace(/^(\d+)\s+/, '$1 ');
  const places = PLAN.places
    .map((p) => `<span class="plan__place plan__place--${p.kind}${p.align !== 'middle' ? ` plan__place--${p.align}` : ''}${p.minor ? ' plan__place--minor' : ''}" style="${at(p)}">${esc(p.name)}</span>`)
    .join('');
  const streets = PLAN.streets
    .map((p) => `<span class="plan__street${/Entrepreneurs/.test(p.name) ? ' plan__street--home' : ''}" style="${at(p)};--a:${p.angle}deg">${esc(p.name.replace(/'/g, '’'))}</span>`)
    .join('');
  const pin = (cls, p) => `<span class="plan__pin ${cls}" style="${at(p)}" aria-hidden="true"><i></i></span>`;
  const { km } = fromTours;
  return `<div class="visit__map plan">
      <figure class="plan__view plan__view--overview" data-route-map>
        <img src="/map/plan.svg" width="1600" height="1100" loading="lazy" decoding="async" alt="Plan d’accès : de Tours centre à l’atelier ${esc(b.name)}, ${esc(street)} à ${esc(b.address?.city || '')}, ${km} km en passant la Loire puis par la rive nord jusqu’à Vouvray">
        ${PLAN_ROUTE ? `<svg class="plan__anim" viewBox="0 0 1600 1100" aria-hidden="true" focusable="false"><path class="map-streak" d="${PLAN_ROUTE}" pathLength="1"/><g class="map-car"><circle class="map-car__glow" r="18"/><circle class="map-car__dot" r="7"/><animateMotion dur="6s" begin="indefinite" fill="freeze" calcMode="spline" keyTimes="0;1" keyPoints="0;1" keySplines=".45 0 .25 1" path="${PLAN_ROUTE}"/></g></svg>` : ''}
        <div class="plan__labels" aria-hidden="true">
          ${places}
          <span class="plan__start" style="${at(PLAN.start)}"><span>Départ · Tours centre</span></span>
          ${pin('plan__pin--overview', PLAN.workshop)}
          <span class="plan__tag" style="${at(PLAN.workshop)}"><b>${esc(b.name)}</b><span>${km} km depuis Tours</span></span>
          <span class="plan__scale" style="--w:${(PLAN.scale.overview * 2).toFixed(2)}"><i></i>2 km</span>
          <span class="plan__north">N</span>
        </div>
      </figure>
      <figure class="plan__view plan__view--zoom">
        <img src="/map/plan-zoom.svg" width="1000" height="1000" loading="lazy" decoding="async" alt="Zoom sur l’arrivée : l’atelier au ${esc(street)}, dans la zone d’activités de l’Étang Vignon à ${esc(b.address?.city || '')}">
        <div class="plan__labels" aria-hidden="true">
          ${streets}
          ${pin('plan__pin--zoom', PLAN.zoomWorkshop)}
          <span class="plan__scale" style="--w:${PLAN.scale.zoom.toFixed(2)}"><i></i>100 m</span>
        </div>
        <figcaption class="plan__caption"><b>Arrivée</b> ${esc(street)}<span class="plan__caption-more"> · ZA de l’Étang Vignon</span></figcaption>
      </figure>
      <a class="visit__map-open btn btn--sm" href="${esc(links.maps)}" rel="noopener" target="_blank">${ICONS.route} Ouvrir dans Google Maps</a>
      <p class="plan__credits">Données © contributeurs OpenStreetMap, Overture Maps, IGN</p>
    </div>`;
}

/** how to come from Tours, for the service of the page (content/sections, `local: true`): it is read with
 *  the address, in one place, instead of a section of its own a little higher */
const localOf = (s) => (s.sections || []).find((x) => x.local) || null;
const withoutLocal = (s) => ({ ...s, sections: (s.sections || []).filter((x) => !x.local) });

/** `quiet`: on the page of a form, whose own button is the one golden action; `front`: the photo of the
 *  building beside the address (with the maps, on a phone only: it takes the place of the second one);
 *  `local`: how to come (localOf), whose title is then the title of the block */
export function visitBlock(ctx, { title = 'L’atelier', id = 'atelier', headingLevel = 2, map = true, quiet = false, front = true, local = null } = {}) {
  const b = ctx.business;
  const links = placeLinks(b);
  const H = `h${headingLevel}`;
  // the towns around: with `local`, only when its text names none of them
  const near = (b.nearby || []).slice(1, 6);
  const nearWords = local
    ? near.some((n) => local.text.join(' ').includes(n)) ? '' : `Facile d’accès aussi depuis ${near.slice(0, -1).join(', ')} et ${near.at(-1)}.`
    : `À ${fromTours.km} km de Tours, facile d’accès depuis ${near.join(', ')}…`;
  const [first, ...rest] = (local?.text || []).map((t) => `<p>${inline(t)}</p>`);
  const says = local
    ? `<div class="visit__local reveal-up" id="${esc(local.id)}">
      <p class="kicker">${esc(local.kicker || '')}</p>
      <${H} id="${id}-title">${rich(local.title)}</${H}>
      ${first}${chars(local.text.slice(1)) > FOLD_TEXT ? foldText(rest.join(''), plain(local.title)) : rest.join('')}
    </div>`
    : '';
  return `<section class="section visit" id="${id}" aria-labelledby="${id}-title">
  <div class="container visit__grid${local ? ` visit__grid--local${chars(local.text) > 900 ? ' visit__grid--long' : ''}` : ''}">
    ${says}
    <div class="visit__info reveal-up">
      ${local ? '' : `<p class="kicker">${esc(b.address?.city || '')} · ${esc(b.department)} (${esc(b.departmentCode)})</p>
      <${H} id="${id}-title">${esc(title)}</${H}>`}
      <address class="visit__address">${esc(b.name)}<br>${esc(b.address?.street || '')}<br>${esc(b.address?.postalCode || '')} ${esc(b.address?.city || '')}</address>
      ${b.hoursText ? `<p class="visit__hours" data-hours><span class="label">Horaires</span> ${esc(b.hoursText)}</p>` : ''}
      ${near.length && nearWords ? `<p class="visit__near">${esc(nearWords)}</p>` : ''}
      <div class="visit__actions">
        <a class="btn btn--${quiet ? 'ghost' : 'primary'}" href="${esc(links.google)}" rel="noopener" target="_blank">${ICONS.route} Itinéraire</a>
        ${b.phone ? `<a class="btn btn--ghost" href="${telHref(b.phone)}">${ICONS.phone} ${esc(b.phone)}</a>` : ''}
      </div>
      <p class="visit__apps">Ouvrir dans <a href="${esc(links.maps)}" rel="noopener" target="_blank">Google Maps</a> · <a href="${esc(links.waze)}" rel="noopener" target="_blank">Waze</a> · <a href="${esc(links.apple)}" rel="noopener" target="_blank">Plans</a></p>
    </div>
    ${front ? facade(ctx, map ? ' visit__photo--tel' : '') : ''}
    ${map ? accessPlan(ctx) : ''}
  </div>
</section>`;
}

/**
 * Width / height of a partner logo (public/img/partners/, made by scripts/partner-logos.mjs),
 * read from the PNG header or the SVG viewBox; null when unknown.
 */
function logoRatio(logo) {
  try {
    const buf = fs.readFileSync(path.join(ROOT, 'public', logo));
    if (/\.png$/i.test(logo)) return buf.readUInt32BE(16) / buf.readUInt32BE(20);
    const vb = /viewBox="\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(buf.toString('utf8'));
    return vb ? Number(vb[1]) / Number(vb[2]) : null;
  } catch {
    return null;
  }
}

/** Partner brands: an accessible list, doubled into a slow scrolling band (logos when supplied). */
function partnersBlock(ctx) {
  const p = ctx.partners;
  if (!p?.brands?.length) return '';
  // logos are drawn in ivory through a CSS mask (any single-colour SVG / transparent PNG), all with
  // about the same area so that a long thin wordmark and a compact one weigh the same
  const size = (logo) => {
    const r = logoRatio(logo);
    if (!r) return '';
    const w = Math.min(132, Math.sqrt(2300 * r), 46 * r);
    return `;--w:${Math.round(w)}px;--h:${Math.round(w / r)}px`;
  };
  return `<section class="section brands" id="marques" aria-labelledby="marques-title">
  <div class="container">
    <div class="brands__head reveal-up"><h2 id="marques-title">${esc(p.title)}</h2><p>${esc(p.text)}</p></div>
    <ul class="brands__list">${p.brands.map((x) => `<li>${x.logo ? `<i class="brands__logo" style="--logo:url(${esc(x.logo)})${size(x.logo)}" role="img" aria-label="${esc(x.name)}"></i>` : `<span>${esc(x.name)}</span>`}</li>`).join('')}</ul>
  </div>
</section>`;
}

/** the rating line at the top of a page: a link to the Google reviews, filled at the visit with
 *  Google's own rating and number of reviews (src/js/reviews.js, showRating); never a figure of ours */
function ratingLine(ctx, tag = 'p') {
  const b = ctx.business;
  const live = b.google?.placeId && b.google?.mapsApiKey;
  const attrs = live ? ` data-rating data-place="${esc(b.google.placeId)}" data-key="${esc(b.google.mapsApiKey)}"` : '';
  return `<${tag} class="rating-line"><a href="${esc(placeLinks(b).maps)}" target="_blank" rel="noopener"${attrs}><span>Voir nos avis Google</span></a></${tag}>`;
}

/** Google reviews: links to the real profile, never a made-up rating. */
function reviewsBlock(ctx) {
  const b = ctx.business;
  const r = ctx.reviews;
  const links = placeLinks(b);
  const live = b.google?.placeId && b.google?.mapsApiKey;
  return `<section class="section reviews" aria-labelledby="avis-title"${live ? ` data-reviews data-place="${esc(b.google.placeId)}" data-key="${esc(b.google.mapsApiKey)}"` : ''}>
  <div class="container reviews__inner reveal-up">
    <div class="reviews__badge" aria-hidden="true">${ICONS.google}</div>
    <div>
      <h2 id="avis-title">${esc(r.title)}</h2>
      <p>${esc(r.text)}</p>
      <div class="ctas">
        <a class="btn btn--primary" href="${esc(links.review)}" rel="noopener" target="_blank">Laisser un avis Google</a>
        <a class="btn btn--ghost" href="${esc(links.maps)}" rel="noopener" target="_blank">Lire les avis</a>
      </div>
    </div>
    <div class="reviews__social">
      <p class="kicker">Suivez l’atelier</p>
      ${socialLinks(b, 'social social--big')}
    </div>
  </div>
  ${live ? '<div class="container reviews__live" data-reviews-list hidden></div>' : ''}
</section>`;
}

/** Instagram: a sentence and the link to the profile. Once a feed is set up, its latest posts too,
 *  under their title: both are shown while they load, and go if the feed does not answer
 *  (src/js/main.js). */
function instagramBlock(ctx) {
  const b = ctx.business;
  const url = b.social?.instagram;
  if (!url) return '';
  const handle = `@${url.replace(/\/+$/, '').split('/').pop()}`;
  const feed = b.instagramFeed?.feedUrl;
  const n = b.instagramFeed?.count || 5;
  return `<section class="section insta" aria-label="Instagram ${esc(handle)}"${feed ? ` data-insta="${esc(feed)}" data-count="${n}"` : ''}>
  <div class="container">
    <div class="insta__head reveal-up">
      <div>
        <p class="kicker">Instagram ${esc(handle)}</p>
        ${feed ? '<h2 data-insta-live hidden>Les dernières sorties d’atelier</h2>' : ''}
        <p>Vitres teintées, feux, detailing, ciel étoilé : les voitures qui passent à l’atelier, en photos et en vidéos.</p>
      </div>
      <a class="btn btn--primary" href="${esc(url)}" rel="noopener" target="_blank">${ICONS.instagram} Suivre ${esc(handle)}</a>
    </div>
    ${feed ? `<ul class="insta__grid" data-insta-list data-insta-live aria-busy="true" hidden>${'<li class="insta__item is-skel"></li>'.repeat(n)}</ul>` : ''}
  </div>
</section>`;
}

function page(ctx, opts, body) {
  // the home page's main action is the appointment, as in the film's first screen
  const bar = opts.bar ?? (opts.path === '/' ? { book: true } : undefined);
  // a page made for its own form or its own purchase: the gold is for its button, not for the bar
  const form = /^\/(contact|reservation|devis|carte-cadeau|premium)\//.test(opts.path);
  return `${head(ctx, { ...opts, tete: body.includes('id="tete"') })}
<body class="${[opts.bodyClass, bar === false && 'no-bar', form && 'has-form'].filter(Boolean).join(' ')}"${ctx.business.stats?.endpoint ? ` data-stats="${esc(ctx.business.stats.endpoint)}"` : ''}${ctx.booking?.bookingRules?.api ? ` data-api="${esc(ctx.booking.bookingRules.api)}"` : ''}${adsAttr(ctx.business)}${closuresAttr(ctx.business)}${ctx.galerie && /work__media|job__shot|data-vue|guide__media|visit__photo/.test(body) ? ` data-galerie="${ctx.galerie}"` : ''}>
<div class="ambient" aria-hidden="true"></div>
${header(ctx, opts.path, bar)}
<main id="contenu">
${body}
</main>
${footer(ctx)}
${actionBar(ctx, bar)}
<div class="saison-fx" aria-hidden="true"></div>
<script type="module" src="${ctx.assets.js}"></script>
</body>
</html>
`;
}

/**
 * What reassures at the moment of paying (the booking page): a panel in the site's own manner
 * (a small drawn card with its padlock, the sentence about Stripe, the card schemes every French
 * Stripe account takes: CB, Visa, Mastercard, then three facts of the booking: an encrypted
 * connection, Stripe's receipt by e-mail, the appointment confirmed at once). Its own layout and wording on purpose: not the dashed
 * « Paiement 100 % sécurisé » frame seen elsewhere. Another scheme (American Express…) is added
 * here only once the workshop's Stripe account is known to accept it. Visa's wordmark: Simple
 * Icons (CC0); CB and Mastercard drawn here.
 */
const CARD_MARKS = [
  {
    name: 'CB (Cartes Bancaires)',
    svg: `<defs><linearGradient id="pay-cb" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#2f9e58"/><stop offset="0.45" stop-color="#2f86b5"/><stop offset="1" stop-color="#1a2a6c"/></linearGradient></defs><rect width="48" height="32" rx="5" fill="url(#pay-cb)"/><path fill="#fff" d="M23 8h-8a8 8 0 0 0 0 16h8v-6.7h-7.8v-2.6H23zM25 8h12.4a3.6 3.6 0 0 1 0 7.2H25zM25 16.8h12.4a3.6 3.6 0 0 1 0 7.2H25z"/>`,
  },
  {
    name: 'Visa',
    svg: `<rect width="48" height="32" rx="5" fill="#fff"/><svg x="6" y="-2" width="36" height="36" viewBox="0 0 24 24"><path fill="#1434cb" d="M9.112 8.262L5.97 15.758H3.92L2.374 9.775c-.094-.368-.175-.503-.461-.658C1.447 8.864.677 8.627 0 8.479l.046-.217h3.3a.904.904 0 01.894.764l.817 4.338 2.018-5.102zm8.033 5.049c.008-1.979-2.736-2.088-2.717-2.972.006-.269.262-.555.822-.628a3.66 3.66 0 011.913.336l.34-1.59a5.207 5.207 0 00-1.814-.333c-1.917 0-3.266 1.02-3.278 2.479-.012 1.079.963 1.68 1.698 2.04.756.367 1.01.603 1.006.931-.005.504-.602.725-1.16.734-.975.015-1.54-.263-1.992-.473l-.351 1.642c.453.208 1.289.39 2.156.398 2.037 0 3.37-1.006 3.377-2.564m5.061 2.447H24l-1.565-7.496h-1.656a.883.883 0 00-.826.55l-2.909 6.946h2.036l.405-1.12h2.488zm-2.163-2.656l1.02-2.815.588 2.815zm-8.16-4.84l-1.603 7.496H8.34l1.605-7.496z"/></svg>`,
  },
  {
    name: 'Mastercard',
    svg: `<rect width="48" height="32" rx="5" fill="#fff"/><circle cx="18.5" cy="16" r="9" fill="#eb001b"/><circle cx="29.5" cy="16" r="9" fill="#f79e1b"/><path fill="#ff5f00" d="M24 8.876a9 9 0 0 1 0 14.248 9 9 0 0 1 0-14.248z"/>`,
  },
];
const paySafe = () =>
  `<div class="paysafe">
            <div class="paysafe__head">
              <svg class="paysafe__art" viewBox="0 0 92 64" width="92" height="64" aria-hidden="true"><defs><linearGradient id="pay-card" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2c2820"/><stop offset="0.55" stop-color="#121210"/><stop offset="1" stop-color="#30291b"/></linearGradient><linearGradient id="pay-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f8eab9"/><stop offset="0.5" stop-color="#d4a94f"/><stop offset="1" stop-color="#f2da96"/></linearGradient></defs><g transform="rotate(-7 40 32)"><rect x="4" y="8" width="72" height="46" rx="7" fill="url(#pay-card)" stroke="url(#pay-gold)" stroke-width="1.2"/><rect x="12" y="19" width="13" height="10" rx="2.2" fill="url(#pay-gold)"/><path d="M12 24h13M18.5 19v10" stroke="#7d5f22" stroke-width="0.7" opacity="0.75"/><path d="M31 20.5a6 6 0 0 1 0 7M34.2 18.5a9.5 9.5 0 0 1 0 11" fill="none" stroke="#e9cd82" stroke-width="1.1" stroke-linecap="round" opacity="0.85"/><g fill="#d6cdb9" opacity="0.8"><circle cx="13.5" cy="38.5" r="1.15"/><circle cx="17" cy="38.5" r="1.15"/><circle cx="20.5" cy="38.5" r="1.15"/><circle cx="24" cy="38.5" r="1.15"/><circle cx="30.5" cy="38.5" r="1.15"/><circle cx="34" cy="38.5" r="1.15"/><circle cx="37.5" cy="38.5" r="1.15"/><circle cx="41" cy="38.5" r="1.15"/></g><rect x="12" y="44.5" width="24" height="2.2" rx="1.1" fill="#9a927f" opacity="0.55"/></g><circle cx="70" cy="45" r="14.5" fill="#0d0e11" stroke="url(#pay-gold)" stroke-width="1.4"/><g transform="translate(62.4 37.2) scale(0.635)"><path fill="url(#pay-gold)" d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5zm-3 8V7a3 3 0 0 1 6 0v3z"/></g></svg>
              <p class="paysafe__text"><b>Paiement <em class="title-em">sécurisé</em></b><span>Traité par Stripe : aucune donnée bancaire ne passe par ce site.</span></p>
            </div>
            <div class="paysafe__row">
              <ul class="paysafe__cards" aria-label="Cartes bancaires acceptées">${CARD_MARKS.map((c) => `<li><svg viewBox="0 0 48 32" width="48" height="32" role="img" aria-label="${esc(c.name)}">${c.svg}</svg></li>`).join('')}</ul>
              <p class="paysafe__also">Apple Pay · Google Pay</p>
            </div>
            <ul class="paysafe__points"><li>Connexion chiffrée</li><li>Reçu par e-mail</li><li>Rendez-vous confirmé aussitôt</li></ul>
          </div>`;

/** the gift card, in a line under a service, a car model or a town (internal links to /carte-cadeau/,
 *  which otherwise only the home page and the menu point to) */
const GIFT_WORDS = {
  'vitres-teintees': 'des vitres teintées',
  'feux-arriere-teintes': 'des feux teintés',
  'detailing-carrosserie': 'un detailing',
  'covering-dechromage': 'un covering',
  dechromage: 'un déchromage',
  'ciel-etoile': 'un ciel étoilé',
  'renovation-phares': 'une rénovation de phares',
};
const giftFor = (s) => `Envie d’offrir ${GIFT_WORDS[s.slug] || 'une prestation'} à un proche ?`;
const giftLine = (what) =>
  `<section class="section section--gift" aria-label="Carte cadeau"><div class="container container--narrow"><p class="gift-line">${what} La <a href="/carte-cadeau/">carte cadeau SOLAR CAR 37</a>, de ${eurosFr(giftCard.min)} à ${eurosFr(giftCard.max)}, se dépense sur toutes les prestations de l’atelier, en une ou plusieurs fois, pendant ${giftCard.months} mois.</p></div></section>`;

/** call-to-action links; `tour` = a chapter to jump to: `jump(id)` gives the attribute (the film's
 *  second, data-film-at, or the 3D tour's scroll position, data-tour-at) */
const ctaLinks = (ctas = [], jump = () => '') =>
  ctas.length
    ? `<div class="ctas">${ctas
        .map((c) => {
          const at = c.tour ? jump(c.tour) : '';
          return `<a class="btn ${c.primary ? 'btn--primary' : 'btn--ghost'}" href="${c.href}"${c.href.startsWith('#') ? ' data-scroll' : ''}${at}>${esc(c.label)}${c.tour ? ' <span class="btn__arrow" aria-hidden="true">↓</span>' : ''}</a>`;
        })
        .join('')}</div>`
    : '';

/** a picture across the screen of a phone is asked for at 960 px, never more: at three dots per point nobody
 *  sees the difference, and it weighs 40 % less */
const forPhones = (sizes) => (sizes === '100vw' ? '(min-width: 761px) 100vw, 70vw' : sizes.replace(/, 100vw$/, ', 70vw'));
const still = (id, alt, { sizes = '100vw', eager = false, cls = '' } = {}) =>
  `<img class="${cls}" src="/stills/${id}-960.webp" srcset="/stills/${id}-960.webp 960w, /stills/${id}-1600.webp 1600w" sizes="${forPhones(sizes)}" width="1600" height="900" alt="${esc(alt)}" ${eager ? 'fetchpriority="high" decoding="async"' : 'loading="lazy" decoding="async"'}>`;

/** a real photo prepared by scripts/photos.mjs (public/img/realisations/<id>-320|960|1280.webp) */
const RP = '/img/realisations/';
/** photos that have their relief file (public/img/relief/<id>.webp, made by scripts/relief.py):
 * src/js/relief.js gives them depth */
const reliefIds = new Set(fs.existsSync(path.join(ROOT, 'public/img/relief')) ? fs.readdirSync(path.join(ROOT, 'public/img/relief')).map((f) => f.replace(/\.webp$/, '')) : []);
const photo = (p, { sizes = '100vw', eager = false, cls = '' } = {}) =>
  `<img class="${cls}"${reliefIds.has(p.id) ? ' data-relief' : ''} src="${RP}${p.id}-960.webp" srcset="${RP}${p.id}-960.webp 960w, ${RP}${p.id}-1280.webp 1280w" sizes="${forPhones(sizes)}" width="1200" height="1600" alt="${esc(p.alt || '')}"${p.focus ? ` style="object-position:${esc(p.focus)}"` : ''} ${eager ? 'fetchpriority="high" decoding="async"' : 'loading="lazy" decoding="async"'}>`;

/** the job (content/realisations.js) a published photo belongs to, with the photo itself */
const jobOf = (ctx, photoId) => {
  for (const r of ctx.realisations || []) {
    const p = (r.photos || []).find((x) => x.id === photoId);
    if (p) return { job: r, photo: p };
  }
  return null;
};
/** the header photos also have AVIF files, half the weight (scripts/photos-avif.mjs) */
const photoFiles = new Set(fs.existsSync(path.join(ROOT, 'public/img/realisations')) ? fs.readdirSync(path.join(ROOT, 'public/img/realisations')) : []);
const inAvif = (id, wide = false) => photoFiles.has(`${id}${wide ? '-wide-1600' : '-960'}.avif`);
/** the whole photo as a phone shows it at the top of a page */
const phoneSource = (id) => (inAvif(id) ? `<source type="image/avif" media="(max-width: 760px)" srcset="${RP}${id}-960.avif" width="1200" height="1600">` : '');
/** page header photo: its 16:9 crop on wide screens, the full photo on phones; `scene`: the page has a
 *  scene, which is its picture on a phone (nothing is then fetched for the header there) */
// (an upright photo: a phone takes the file of 960 px, sharp enough and half the weight; a computer shows it 942 px wide at most)
const HAUT = '(max-width: 760px) 80vw, 942px';
const heroPicture = (p, { scene = false } = {}) => {
  const none = scene ? '<source media="(max-width: 760px)" srcset="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==">' : '';
  const phone = none || phoneSource(p.id);
  if (!p.wide) return phone ? `<picture>${phone}${photo(p, { eager: true, sizes: HAUT })}</picture>` : photo(p, { eager: true, sizes: HAUT });
  const wide = (type, ext) => `<source${type} media="(min-width: 761px)" srcset="${RP}${p.id}-wide-960.${ext} 960w, ${RP}${p.id}-wide-1600.${ext} 1600w" sizes="100vw" width="1600" height="900">`;
  return `<picture>${inAvif(p.id, true) ? wide(' type="image/avif"', 'avif') : ''}${wide('', 'webp')}${phone}${photo(p, { eager: true, sizes: HAUT })}</picture>`;
};
/** the cuts of a header photo in the whole photo (« left top width ratio », phones | wide screens), for the
 *  passage from a card (src/js/passage.js); worked out by scripts/render.mjs from the settings of the cuts */
const cadre = (ctx, p) => (p?.wide && ctx.photoCuts?.[p.id] ? ` data-cadre="${ctx.photoCuts[p.id].map((c) => c.join(' ')).join('|')}"` : '');
/** the box of a header photo: on a computer a photo taken upright keeps to the right, whole enough to see the
 *  car; `focusWide` (content/realisations.js): what the wide cut shows when it is itself cut in height */
const heroBox = (ctx, p) =>
  `class="service-hero__media${p && !p.wide ? ' service-hero__media--haut' : ''}"${p?.wide && p.focusWide ? ` style="--large:${esc(p.focusWide)}"` : ''}${cadre(ctx, p)}`;
const heroPreload = (p, { scene = false } = {}) => {
  const line = (media, href, set, sizes, avif) =>
    `<link rel="preload" as="image"${avif ? ' type="image/avif"' : ''}${media ? ` media="${media}"` : ''} href="${href}"${set ? ` imagesrcset="${set}" imagesizes="${sizes}"` : ''} fetchpriority="high">`;
  const two = `${RP}${p.id}-960.webp 960w, ${RP}${p.id}-1280.webp 1280w`;
  const phone = scene ? [] : [inAvif(p.id) ? line('(max-width: 760px)', `${RP}${p.id}-960.avif`, '', '', true) : line('(max-width: 760px)', `${RP}${p.id}-960.webp`, two, HAUT)];
  const avif = p.wide && inAvif(p.id, true);
  const ext = avif ? 'avif' : 'webp';
  const large = p.wide
    ? line('(min-width: 761px)', `${RP}${p.id}-wide-1600.${ext}`, `${RP}${p.id}-wide-960.${ext} 960w, ${RP}${p.id}-wide-1600.${ext} 1600w`, '100vw', avif)
    : line('(min-width: 761px)', `${RP}${p.id}-1280.webp`, two, HAUT);
  return [large, ...phone].join('\n');
};
/** a real photo for a card or a page when its web version exists ({ id, focus, alt }), else the
 * 3D still (`fallback`) */
const realOr = (ctx, p, fallback, opts = {}) =>
  p && ctx.photoIds?.has(p.id) ? photo({ ...p, alt: opts.alt ?? p.alt ?? '' }, opts) : fallback();
/** the photo at the top of a guide: half of a wide screen, the first screen of a phone */
const guidePhoto = (ctx, x, cle) => {
  const img = realOr(ctx, cle?.head ? { ...x.photo, ...cle.head } : x.photo, () => still(x.still, x.title, { eager: true }), { eager: true, sizes: '(min-width: 1000px) 46vw, (min-width: 761px) 100vw, 80vw' });
  const phone = x.photo && phoneSource(x.photo.id);
  return phone ? `<picture>${phone}${img}</picture>` : img;
};
/** a header of the same make as the one of a guide, for a page that is no guide: `top` (title, price), the
 *  real photo and what it shows, `intro`. The photo is half of a wide screen, the first screen of a phone */
const photoHead = (ctx, p, { top, note, intro }) => {
  const img = photo(p, { eager: true, sizes: '(min-width: 1000px) 46vw, (min-width: 761px) 100vw, 80vw' });
  const phone = phoneSource(p.id);
  return `<header class="guide__head guide__head--page" id="tete">
    <div class="guide__top">
      ${top}
    </div>
    <div class="guide__media">${phone ? `<picture>${phone}${img}</picture>` : img}<p class="guide__note">${esc(note)}</p></div>
    <div class="guide__intro">
      ${intro}
    </div>
  </header>`;
};
/** the front of the building, beside the address */
const facade = (ctx, cls = '') => {
  const p = ctx.atelierPage.photo;
  if (!p || !ctx.photoIds?.has(p.id)) return '';
  return `<figure class="visit__photo${cls}">${photo(p, { sizes: '(min-width: 900px) 660px, 100vw' })}<figcaption>${esc(p.note)}</figcaption></figure>`;
};
/** share image (16:9 JPEG) of a header photo, else the 3D still */
const shareImage = (hero, s) => (hero?.wide ? `${RP}${hero.id}-wide-1600.jpg` : `/stills/${s.still}-1600.jpg`);

function ctaBand(ctx) {
  const c = ctx.home.ctaBand;
  return `<section class="cta-band">
  <div class="container cta-band__inner">
    <div><h2>${rich(c.title)}</h2><p>${esc(c.text)}</p></div>
    <a class="btn btn--primary" href="${c.cta.href}">${esc(c.cta.label)}</a>
  </div>
</section>`;
}

function faqBlock(faq, title = 'Questions fréquentes') {
  const item = (f) => `<details class="faq__item"><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`;
  // on a phone: the first seven, the others on demand (all shown on a wide screen)
  const cut = faq.length > 9 ? 7 : faq.length;
  const rest = faq.slice(cut);
  return `<section class="faq section" aria-labelledby="faq-title">
  <div class="container container--narrow">
    <h2 id="faq-title">${esc(title)}</h2>
    ${faq.slice(0, cut).map(item).join('\n    ')}
    ${rest.length ? foldText(rest.map(item).join('\n    '), '', `Voir les ${rest.length} autres questions`) : ''}
  </div>
</section>`;
}

// ------------------------------------------------------------------------- home
/** image of a film chapter (public/img/film/, extracted by scripts/film-assets.mjs) */
const filmStill = (id, alt, { eager = false } = {}) =>
  `<picture>${eager ? `<source type="image/avif" media="(max-aspect-ratio: 2/3)" srcset="/img/film/${id}-tall-720.avif 720w, /img/film/${id}-tall-1080.avif 1080w" sizes="max(100vw, 56.25vh)" width="1080" height="1920">` : ''}<source media="(max-aspect-ratio: 2/3)" srcset="/img/film/${id}-tall-720.webp 720w, /img/film/${id}-tall-1080.webp 1080w" sizes="max(100vw, 56.25vh)" width="1080" height="1920"><img src="/img/film/${id}-960.webp" srcset="/img/film/${id}-960.webp 960w, /img/film/${id}-1600.webp 1600w, /img/film/${id}-2560.webp 2560w" sizes="max(100vw, 177.7vh)" width="1600" height="900" alt="${esc(alt)}" ${eager ? 'fetchpriority="high" decoding="async"' : 'loading="lazy" decoding="async"'}></picture>`;

/**
 * The chapters laid over the home film (or the 3D tour demo): kicker (numbered in the order
 * shown), title (h1 for the first), text, links. `image(id, i)` gives the chapter's picture,
 * `jump(id)` the attribute of the in-page links to a chapter, `attrs(id)` extra attributes,
 * `prices` the way to the prices on the first screen of a phone.
 */
function chapterArticles(ctx, order, { image, jump, attrs = () => '', hint = null, tour = false, extra = () => '', prices = '' }) {
  const { home, services, business: b } = ctx;
  const ch = home.tour.chapters;
  let n = 0;
  return order
    .map((id, i) => {
      const c = ch[id];
      const H = i === 0 ? 'h1' : 'h2';
      const numbered = /^\d+\. /.test(c.kicker);
      const kicker = numbered ? `${String(++n).padStart(2, '0')}. ${c.kicker.replace(/^\d+\. /, '')}` : c.kicker;
      const link = c.link
        ? `<p class="chapter__link"><a class="btn btn--primary chapter__cta" href="${c.link.href}">${esc(c.link.label)} <span class="chapter__arrow" aria-hidden="true">→</span></a>${c.linkHint ? `<span class="chapter__hint">${esc(c.linkHint)}</span>` : ''}</p>`
        : '';
      const readout =
        tour && c.readout === 'vlt'
          ? `<p class="readout" aria-live="off"><span class="readout__label">Transmission lumineuse arrière</span> <span class="readout__value" data-readout="vlt">70</span><span class="readout__unit"> %</span></p>`
          : tour && c.readout === 'beforeAfter'
            ? `<p class="readout readout--ba" aria-live="off"><span class="readout__label">Optiques</span> <span class="readout__value" data-readout="beforeAfter">Avant</span></p>`
            : '';
      const contact = c.contact ? contactLines(b, { compact: true }) : '';
      // the brand: « SOLAR CAR » and the « 37 » apart, for their two type faces (the text stays « SOLAR CAR 37 »)
      const brandParts = c.brand && /^(.*\S)\s+(\d+)$/.exec(c.brand);
      const brand = brandParts ? `<span class="titre-nom">${esc(brandParts[1])}</span> <span class="titre-37">${esc(brandParts[2])}</span>` : esc(c.brand);
      const heading = c.brand ? `<span class="chapter__brand">${brand}</span> <span class="chapter__line">${esc(plain(c.title))}</span>` : rich(c.title);
      const quick = c.quick
        ? `<nav class="hero-quick" aria-label="Accès direct aux prestations"><span class="hero-quick__label">${esc(c.quick)}</span><ul>${services.map((s) => `<li><a href="/${s.slug}/">${esc(s.shortName || s.name)}${quickPrice(ctx, s.slug)}</a></li>`).join('')}</ul></nav>`
        : '';
      const hintText = c.hint ? hint || c.hint : '';
      const hintHtml = hintText ? `<p class="hero-hint" aria-hidden="true"><span class="hero-hint__mouse"></span>${esc(hintText)}</p>` : '';
      return `<article class="chapter chapter--${c.side || 'left'}${i === 0 ? ' is-active' : ''}" data-chapter="${id}" id="chapitre-${id}"${attrs(id)}>
        <div class="chapter__still">${image(id, i)}</div>
        <div class="chapter__copy"${i === 0 ? ' id="tete"' : ''}>
          <p class="kicker">${esc(kicker)}</p>
          <${H} class="chapter__title${c.brand ? ' chapter__title--brand' : ''}">${heading}</${H}>
          <p class="chapter__text">${esc(c.text)}</p>
          ${readout}${extra(id)}${contact}${i === 0 && c.brand ? `<div class="hero-acts">${ctaLinks(c.ctas, jump)}${prices}${ratingLine(ctx)}</div>` : ctaLinks(c.ctas, jump)}${quick}${link}${hintHtml}${i === 0 && tour ? '<p class="tour__opt-in" data-tour-start hidden><button type="button" class="btn btn--ghost btn--sm">Lancer la visite 3D</button> <span>(données mobiles : quelques Mo)</span></p>' : ''}
        </div>
      </article>`;
    })
    .join('\n      ');
}

/** The 3D tour (studio flight driven by the scroll): now on a demo page, it renders the stills. */
function tourSection(ctx) {
  const { home, business: b } = ctx;
  const ch = home.tour.chapters;
  const altFor = {
    hero: `Façade de l’atelier ${b.name} de nuit, porte ouverte sur le studio éclairé et la voiture`,
    tint: 'Voiture de sport dans le studio : lunette et vitres arrière teintées, vitres avant claires',
    tail: 'Arrière de la voiture avec feux arrière teintés par film fumé',
    detailing: 'Flanc de la voiture pendant le polissage : peinture terne à droite, corrigée à gauche',
    stars: 'Pavillon intérieur de la voiture illuminé par un ciel étoilé en fibre optique',
    covering: 'Rendu 3D : la voiture du studio habillée d’un film argent métallisé mat, vue de trois quarts avant',
    headlights: 'Phares avant rénovés et allumés, optiques redevenues transparentes',
    final: `Vue aérienne de nuit de l’atelier ${b.name}, de ses abords et de la route`,
  };
  const order = Object.keys(ch);
  const jump = (id) => (ctx.flightAt[id] != null ? ` data-tour-at="${ctx.flightAt[id] + 22}"` : '');
  const chapters = chapterArticles(ctx, order, { image: (id, i) => still(id, altFor[id] || '', { eager: i === 0 }), jump, tour: true });
  return `<section class="tour" id="visite" aria-label="${esc(home.tour.label)}" style="--travel:${ctx.flightTotal}" data-tour>
    <div class="tour__stage" data-stage>
      <canvas class="tour__canvas" aria-hidden="true" data-canvas></canvas>
      <div class="tour__chapters">
      ${chapters}
      </div>
      <div class="tour__hud">
        <div class="tour__track">
        <div class="tour__progress" aria-hidden="true"><span data-progress></span></div>
        <nav class="tour__marks" aria-label="Chapitres de la visite">${order
          .filter((id) => ctx.flightAt[id] != null)
          .map((id) => {
            const at = id === 'hero' ? 0 : ctx.flightAt[id] + 22;
            const name = (ch[id].kicker || '').replace(/^\d+\. /, '');
            return `<a href="#chapitre-${id}" data-scroll data-tour-at="${at}" style="left:${((at / ctx.flightTotal) * 100).toFixed(2)}%" title="${esc(name)}"><span class="visually-hidden">${esc(name)}</span></a>`;
          })
          .join('')}</nav>
        </div>
        <p class="tour__label" aria-hidden="true"><span data-chapter-index>01</span> / 0${order.length} <span class="tour__name" data-chapter-name></span></p>
      </div>
      <p class="tour__loading" data-loading hidden><span class="tour__spinner" aria-hidden="true"></span><span>${esc(home.tour.loading)}</span> <span data-loading-pct></span></p>
      <a class="tour__skip btn btn--ghost btn--sm" href="#prestations" data-scroll>${esc(home.tour.skip)} <span aria-hidden="true">↓</span></a>
    </div>
  </section>`;
}

/**
 * The home film (content/film.js): a video moved by the scroll (src/js/film.js), the service
 * chapters over it at their moment, a bar of tabs to jump to each service. Without JavaScript
 * or with reduced motion: the chapters one under the other over their images.
 */
function filmSection(ctx) {
  const { home, film } = ctx;
  const byId = Object.fromEntries(film.chapters.map((c) => [c.id, c]));
  const order = film.chapters.map((c) => c.id).filter((id) => home.tour.chapters[id]);
  const at = (id) => (byId[id] ? Math.max(film.start, byId[id].from + 0.45).toFixed(2) : null);
  const jump = (id) => (at(id) ? ` data-film-at="${at(id)}"` : '');
  const chapters = chapterArticles(ctx, order, {
    image: (id, i) => filmStill(id, byId[id].alt || '', { eager: i === 0 }),
    jump,
    attrs: (id) => ` data-from="${byId[id].from}" data-to="${byId[id].to}"${byId[id].scroll ? ` data-scroll="${byId[id].scroll}"` : ''}`,
    hint: home.film.hint,
    // on a phone, « Voir les prix » is on the first screen, under the thumb; it goes up under the
    // header when the film starts (.tour__skip), where a computer has it from the start
    prices: `<a class="btn btn--primary hero-prices" href="#prestations" data-scroll>${esc(home.film.skip)} <span class="btn__arrow" aria-hidden="true">↓</span></a>`,
    // a figure that follows the picture (content/film.js `readout`: keys [second, value])
    extra: (id) => {
      const r = byId[id].readout;
      if (!r) return '';
      return `<p class="readout${typeof r.keys[0][1] === 'string' ? ' readout--ba' : ''}" aria-live="off"><span class="readout__label">${esc(r.label)}</span> <span class="readout__value" data-film-readout="${esc(JSON.stringify(r.keys))}">${esc(String(r.keys[0][1]))}</span>${r.unit ? `<span class="readout__unit"> ${esc(r.unit)}</span>` : ''}</p>`;
    },
  });
  const tabs = film.chapters
    .filter((c) => c.tab)
    .map((c) => `<li><a href="#chapitre-${c.id}" data-film-at="${at(c.id)}" data-tab="${c.id}">${esc(c.tab)}</a></li>`)
    .join('');
  return `<section class="tour film is-opening" id="visite" aria-label="${esc(home.film.label)}" style="--travel:${Math.round(filmTravel(film) * 100)};--travel-tel:${Math.round(filmTravel(film) * 100 * (film.pace.phone || 1))}" data-film data-duration="${film.duration}" data-start="${film.start}" data-pace="${esc(JSON.stringify(film.pace))}" data-src-preview="${film.sources.preview}" data-wide-srcset="${film.sources.wide.map((v) => `${v.src} ${v.w}w`).join(', ')}" data-src-preview-tall="${film.sources.previewTall}" data-tall-srcset="${film.sources.tall.map((v) => `${v.src} ${v.w}w`).join(', ')}"${film.parts && Object.keys(film.parts).length ? ` data-parts="${esc(JSON.stringify(film.parts))}"` : ''}>
    <div class="tour__stage" data-stage>
      <video class="tour__video" muted playsinline preload="none" disablepictureinpicture aria-hidden="true" tabindex="-1" data-video></video>
      <div class="tour__chapters">
      ${chapters}
      </div>
      <div class="tour__hud film__hud">
        <nav class="film__tabs" aria-label="Prestations présentées dans la vidéo"><ul>${tabs}</ul></nav>
        <div class="tour__progress" aria-hidden="true"><span data-progress></span></div>
      </div>
      <p class="tour__loading" data-loading hidden><span class="tour__spinner" aria-hidden="true"></span><span>${esc(home.film.loading)}</span> <span data-loading-pct></span></p>
      <p class="film__said">${esc(home.film.said)}</p>
      <a class="tour__skip btn btn--ghost btn--sm" href="#prestations" data-scroll>${esc(home.film.skip)} <span class="btn__arrow" aria-hidden="true">↓</span></a>
    </div>
  </section>`;
}

/** The 3D tour on its own page (noindex): a showcase, and the scene `npm run stills` films. */
export function tourDemoPage(ctx) {
  const body = `
  ${tourSection(ctx)}
  <section class="section" id="prestations"><div class="container"><p><a href="/">Retour à l’accueil</a></p></div></section>`;
  return page(ctx, { title: `Visite 3D de l’atelier | ${ctx.business.name}`, description: ctx.home.seo.description, path: '/design/visite-3d/', noindex: true, bodyClass: 'page-home' }, body);
}

export function homePage(ctx) {
  const { home, services, business: b } = ctx;
  // the drawn scenes (src/templates/scenes/); one that is switched off gives its old block back
  const deck = bandesScene(ctx, { title: home.servicesTitle, price: (slug) => priceHint(ctx, slug), alt: (id) => jobOf(ctx, id)?.photo.alt || '' });
  const real = vraisScene(ctx, { title: 'Nos dernières réalisations', price: priceHint(ctx, 'renovation-phares'), photo, link: (r) => `/realisations/${r.slug}/` });
  const end = finScene(ctx, { tel: telHref(b.phone), chat: b.whatsapp && whatsappHref(b), rating: ratingLine(ctx), icons: ICONS, address: addressLine(b) });
  const cards = () => `<section class="section intro" id="prestations" aria-labelledby="prestations-title">
    <div class="container">
      <div class="section-head"><h2 id="prestations-title">${rich(home.servicesTitle)}</h2></div>
      <ul class="service-grid">${services
        .filter((s) => !s.sub)
        .map(
          (s) =>
            `<li class="service-card"><a href="/${s.slug}/" class="service-card__link"><div class="service-card__media">${realOr(ctx, s.cardPhoto, () => still(s.still, '', { sizes: '(min-width: 960px) 33vw, (min-width: 600px) 50vw, 100vw' }), { alt: '', sizes: '(min-width: 960px) 33vw, (min-width: 600px) 50vw, 100vw' })}</div><div class="service-card__body"><h3>${esc(s.name)}</h3><p class="service-card__price">${esc(cardPrice(ctx, s.slug))}</p><p>${esc(s.short)}</p></div></a></li>`
        )
        .join('')}</ul>
      <p class="service-grid__all"><a class="btn btn--ghost" href="/tarifs/">Voir tous les tarifs</a></p>
    </div>
  </section>`;
  const folded = (title, inner) => `<details class="faq__item"><summary><h3>${esc(plain(title))}</h3></summary>${inner}</details>`;

  const body = `
  ${filmSection(ctx)}
  ${deck || cards()}
  ${capotScene(ctx)}
  ${real || realisationsBlock(ctx)}

  <section class="section maison" aria-label="${esc(home.intro.title)}"><div class="container"><p class="maison__dit">${esc(home.intro.text)}</p></div></section>
  ${visitBlock(ctx, { title: `Votre atelier à ${b.address?.city || b.department}, près de Tours` })}
  ${reviewsBlock(ctx)}

  <section class="section savoir" aria-labelledby="law-title">
    <div class="container savoir__grid">
      <div class="savoir__dit">
        <h2 id="law-title">${esc(home.law.title)}</h2>
        <p>${esc(home.law.note)}</p>
        <p><a href="/vitres-teintees/">En savoir plus sur les vitres teintées</a></p>
        ${toursLine(ctx)}
      </div>
      <div class="faq savoir__plis">
        <h2 id="faq-title">Questions fréquentes</h2>
        ${folded(home.process.title, `<ol class="savoir__etapes">${home.process.steps.map((s) => `<li><b>${esc(s.title)}</b> ${esc(s.text)}</li>`).join('')}</ol>`)}
        ${folded('La loi, point par point', `<ul class="savoir__points">${home.law.points.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`)}
        ${home.faq.map((f) => folded(f.q, `<p>${esc(f.a)}</p>`)).join('\n        ')}
      </div>
    </div>
  </section>

  ${extrasBlock(ctx)}
  ${instagramBlock(ctx)}
  ${end || ctaBand(ctx)}`;

  // the first image of the film, the one each screen shape will show (see filmStill)
  const poster =
    `<link rel="preload" as="image" href="/img/film/hero-1600.webp" imagesrcset="/img/film/hero-960.webp 960w, /img/film/hero-1600.webp 1600w, /img/film/hero-2560.webp 2560w" imagesizes="max(100vw, 177.7vh)" media="(min-aspect-ratio: 2/3)" fetchpriority="high">` +
    // (phones: AVIF, 40 % lighter; a browser that cannot read it leaves this line and takes the WebP)
    `<link rel="preload" as="image" type="image/avif" href="/img/film/hero-tall-720.avif" imagesrcset="/img/film/hero-tall-720.avif 720w, /img/film/hero-tall-1080.avif 1080w" imagesizes="max(100vw, 56.25vh)" media="(max-aspect-ratio: 2/3)" fetchpriority="high">`;
  return page(
    ctx,
    {
      title: home.seo.title,
      description: home.seo.description,
      path: '/',
      bodyClass: 'page-home',
      // the share card: the last picture of the film (scripts/film-assets.mjs)
      image: '/img/film/og.jpg',
      // the letters of « SOLAR CAR » in the title (src/fonts/), wanted on the first screen
      preload: poster + (ctx.assets.titleFont ? `\n<link rel="preload" href="${ctx.assets.titleFont}" as="font" type="font/woff2" crossorigin>` : ''),
      extra: [ld(localBusiness(ctx)), ld(faqLd(home.faq)), ld({ '@context': 'https://schema.org', '@type': 'WebSite', name: b.name, url: abs(b, '/'), inLanguage: 'fr-FR', publisher: { '@id': abs(b, '/#entreprise') } })].join('\n'),
    },
    body
  );
}

// ------------------------------------------------------------------------- service
/** Structured prices, only for grids validated by the business (never the example prices). */
// ------------------------------------------------------------------------- rich service sections
/** text with *emphasis* and [internal links](/path/) */
/** the pages of one job of a service (content/landings.js, `local: false`); the pages written for
 *  Tours were merged into their service page on 14 December 2026 */
const jobPages = (ctx) => (ctx.landings || []).filter((l) => l.local === false);
/** « a, b et c » */
const frList = (items) => (items.length > 1 ? `${items.slice(0, -1).join(', ')} et ${items[items.length - 1]}` : items.join(''));
const inline = (t = '') => carMarks(rich(t)).replace(/\[([^\]]+)\]\((\/[^)\s]*)\)/g, '<a href="$2">$1</a>');
const cell = (v) => (v === true ? '<span class="yes" aria-label="oui">✓</span>' : v === false ? '<span class="no">non</span>' : inline(String(v)));

/** what a visitor in a hurry, and an AI engine, must find at once on a service page (content/bref.js) */
const brefOf = (slug) => brefs[slug] || null;

/** the line under the title: the price first, what it covers, the time, then the Google rating, as
 *  Google gives it at the visit: all of it above the bar of a phone, even a short one */
// (`zone`: « Dès 210 € les vitres arrière » becomes « 220 € les vitres arrière, à confirmer » once the
// visitor's car is said, src/js/voiture.js: those last words take the place of what follows the comma)
const keyLine = (price, note, zone) => {
  if (!zone) return `<strong>${esc(price)}</strong> <span>${esc(note)}</span>`;
  const [what, more] = note.split(', ');
  return `<strong data-voiture-prix="${zone}">${esc(price)}</strong> <span>${esc(what)}${more ? `<span class="sans-voiture">, ${esc(more)}</span>` : ''}<span class="avec-voiture sans-devis">, à confirmer</span></span>`;
};
const heroKey = (ctx, B) =>
  B ? `<ul class="hero-key"><li class="hero-key__price">${keyLine(B.key.price, B.key.note, B.key.zone)}</li><li class="hero-key__time">${esc(B.key.time)}</li>${ratingLine(ctx, 'li')}</ul>` : ratingLine(ctx);

/** the bar at the bottom of a phone, for that service */
const barOf = (B) => (B ? { book: B.book, quote: B.quote, what: B.what } : undefined);

/** the menu of a long page: its main sections, one tap away; it follows the reading on wide screens
 *  (src/js/main.js, data-page-toc) */
const pageToc = (B) =>
  B?.toc ? `<nav class="page-toc" aria-label="Sur cette page" data-page-toc><ul>${B.toc.map(([label, id]) => `<li><a href="#${esc(id)}" data-scroll>${esc(label)}</a></li>`).join('')}</ul></nav>` : '';

/** « En bref »: the answer in one paragraph that stands on its own, then the facts, one per line */
const brefBlock = (B, more) =>
  B
    ? `<section class="section bref" id="en-bref" aria-labelledby="bref-title">
      <div class="container bref__grid">
        <div class="bref__text">
          <h2 id="bref-title">${rich(B.title)}</h2>
          <p class="bref__answer">${esc(B.answer)}</p>
          ${more ? foldText(`<p class="bref__more">${esc(more)}</p>`, plain(B.title), 'En savoir plus') : ''}
        </div>
        <dl class="bref__facts">${[...B.facts, brefWhere].map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${inline(v)}</dd></div>`).join('')}</dl>
      </div>
    </section>`
    : '';

/** a call to action between two sections: the step that fits what has just been read, and a second way */
function askStrip(ctx, B, a) {
  const b = ctx.business;
  const online = !!ctx.booking?.bookingRules?.api;
  const chat = b.whatsapp && b.whatsappBar !== false;
  const quote = (cls) => `<a class="btn ${cls}" href="/contact/?prestation=${esc(B.quote)}">Demander un devis</a>`;
  const photoChat = (cls) => `<a class="btn ${cls}" href="${esc(whatsappHref(b, `Bonjour, voici une photo de ma voiture (${B.what}) : `))}" rel="noopener" target="_blank">${ICONS.whatsapp} Envoyer une photo</a>`;
  const call = b.phone ? `<a class="btn btn--ghost" href="${telHref(b.phone)}">${ICONS.phone} Appeler</a>` : '';
  const buttons =
    a.main === 'book' && online
      ? `<a class="btn btn--primary" href="/reservation/${B.book ? `?prestation=${esc(B.book)}` : ''}">Prendre RDV</a>${call}`
      : a.main === 'chat' && chat
        ? `${photoChat('btn--primary')}${quote('btn--ghost')}`
        : `${quote('btn--primary')}${chat ? photoChat('btn--ghost') : call}`;
  return `<aside class="ask" aria-label="${esc(a.title)}"><div class="container"><div class="ask__in"><div><p class="ask__title">${esc(a.title)}</p><p>${esc(a.text)}</p></div><div class="ctas">${buttons}</div></div></div></aside>`;
}

/** the Google reviews of the moment, on a service page: only what Google gives at the visit
 *  (src/js/reviews.js, showReviews), under their title; without an answer (or without JavaScript), a
 *  sentence and the link to the profile, and no title over nothing */
function reviewsBand(ctx) {
  const b = ctx.business;
  if (!(b.google?.placeId && b.google?.mapsApiKey)) return '';
  return `<section class="section section--tight reviews reviews--band" id="avis-google" aria-label="Avis Google de nos clients" data-reviews data-place="${esc(b.google.placeId)}" data-key="${esc(b.google.mapsApiKey)}">
    <div class="container reviews--band__head"><h2 data-reviews-title hidden>Ce que disent nos clients</h2><p>Pour vous faire une idée avant de venir, <a href="${esc(placeLinks(b).maps)}" rel="noopener" target="_blank">lisez les avis de nos clients sur Google</a>.</p></div>
    <div class="container reviews__live" data-reviews-list hidden></div>
  </section>`;
}

/** what is folded on a phone and shown in full on a wide screen (src/styles/main.css, .fold;
 *  src/js/main.js opens it there): the text is in the page in both cases */
const foldText = (html, about = '', label = 'Lire la suite') =>
  `<details class="fold fold--text" data-fold><summary><span class="fold__more">${esc(label)}</span><span class="fold__less">Replier</span>${about ? `<span class="visually-hidden"> : ${esc(about)}</span>` : ''}</summary><div class="fold__in">${html}</div></details>`;
/** from this many characters on, a section is folded on phones (about one screen of text) */
const FOLD_TEXT = 340;
const FOLD_BLOCKS = 760;
const chars = (l) => l.join('').length;
/** « Citadine (ex. Audi A3) »: what is between brackets at the end of a cell, on a line of its own */
const cellNote = (t) => inline(t).replace(/ \(([^()]+)\)$/, ' <small>($1)</small>');

/**
 * The long-form sections of a service page (content: `sections` of a service), between the
 * simulator and the benefits. `between(id)` gives what is shown after the section `id` (a call to
 * action, the photos of jobs). Types:
 * - prose    { id, kicker?, title, text: [], points? }        a few paragraphs, an optional list
 * - blocks   { id, title, lead?, items: [{ title, text: [] }] } short explanations side by side
 * - packages { id, title, lead?, items: [{ id, label, tagline?, includes: [], forWho?, price? }], note? }
 * - compare  { id, title, lead?, caption?, head: [], rows: [[label, ...cells]], note? }  ✓ / — / text
 * - steps    { id, title, lead?, items: [{ title, text }] }   the work, step by step
 * Text accepts *emphasis* and [links](/path/).
 */
function richSections(ctx, s, between = () => '') {
  if (!s.sections) return '';
  return s.sections
    .map((x, i) => {
      if (heldByScene(ctx, x.id)) return between(x.id); // told by the scene at the top of the page
      const paper = i % 2 === 0 ? ' section--paper' : '';
      const head = `${x.kicker ? `<p class="kicker">${esc(x.kicker)}</p>` : ''}<h2 id="${x.id}-title">${rich(x.title)}</h2>${x.lead ? `<p class="lead">${inline(x.lead)}</p>` : ''}`;
      const note = x.note ? `<p class="rich__note">${inline(x.note)}</p>` : '';
      let inner = '';
      if (x.type === 'prose') {
        // on a phone: the first paragraph and the points to remember, the rest on demand
        const [first, ...rest] = x.text.map((t) => `<p>${inline(t)}</p>`);
        const more = chars(x.text.slice(1)) > FOLD_TEXT ? foldText(rest.join(''), plain(x.title)) : rest.join('');
        inner = `<div class="container container--narrow">${head}${first || ''}${more}${x.points ? `<ul class="checklist">${x.points.map((t) => `<li>${inline(t)}</li>`).join('')}</ul>` : ''}${note}</div>`;
      } else if (x.type === 'blocks') {
        // on a phone: one line per explanation, its text on demand
        const long = chars(x.items.flatMap((b) => b.text)) > FOLD_BLOCKS;
        const text = (b) => b.text.map((t) => `<p>${inline(t)}</p>`).join('');
        inner = `<div class="container"><div class="section-head">${head}</div><div class="cov-films__grid${long ? ' is-folded' : ''}">${x.items
          .map((b) => (long ? `<details class="cov-films__block fold fold--item" data-fold><summary><h3>${rich(b.title)}</h3></summary><div class="fold__in">${text(b)}</div></details>` : `<div class="cov-films__block"><h3>${rich(b.title)}</h3>${text(b)}</div>`))
          .join('')}</div>${note}</div>`;
      } else if (x.type === 'packages')
        inner = `<div class="container"><div class="section-head">${head}</div><ul class="cov-offers__list packages-list">${x.items
          .map(
            (p) => `<li class="cov-offer" id="forfait-${p.id}">
          <p class="kicker">${esc(p.kicker || 'Forfait')}</p>
          <h3>${esc(p.label)}</h3>
          ${p.tagline ? `<p>${inline(p.tagline)}</p>` : ''}
          ${foldText(`<ul class="checklist">${p.includes.map((t) => `<li>${inline(t)}</li>`).join('')}</ul>`, p.label, 'Ce qui est compris')}
          ${p.forWho ? `<p class="package__for"><strong>Pour qui :</strong> ${inline(p.forWho)}</p>` : ''}
          <p class="cov-offer__price"><span>Tarif</span> <strong>${esc(p.price || 'Sur devis')}</strong></p>
          ${p.href ? `<a class="btn btn--primary btn--sm" href="${esc(p.href)}">${esc(p.cta || 'Réserver')}</a>` : `<a class="btn btn--ghost btn--sm" href="/contact/?prestation=${s.slug}&amp;forfait=${p.id}">Demander un devis</a>`}
        </li>`
          )
          .join('')}</ul>${note}</div>`;
      else if (x.type === 'compare') {
        const cells = x.rows.flatMap((r) => r.slice(1));
        const prices = cells.every((v) => v === false || /€$/.test(String(v)));
        const shades = x.rows.every((r) => /^\d+\s%$/.test(String(r[0])));
        const kind = prices ? ' compare--prices' : shades ? ' compare--cards' : ' compare--slide';
        const swatch = (v) => (shades ? `<span class="shade" style="--d:${(1 - parseInt(v, 10) / 100).toFixed(2)}" aria-hidden="true"></span>` : '');
        const slides = `<p class="slide-hint" aria-hidden="true">Faites glisser pour ${shades ? 'voir les autres teintes' : 'comparer'} <span>→</span></p>`;
        const long = !prices && !shades && x.rows.length > 7;
        // (`types`: the category of the visitor's car, on each line of the window tint prices)
        const table = `<div class="compare${kind}"${kind === ' compare--slide' ? ` data-glisse role="group" aria-labelledby="${x.id}-title"` : ''}><table class="compare__table">${x.caption ? `<caption><span>${inline(x.caption)}</span></caption>` : ''}<thead><tr>${x.head.map((h, j) => `${j || h ? `<th scope="col"${j === 0 ? ' class="compare__corner"' : ''}>${cellNote(h)}</th>` : '<td class="compare__corner"></td>'}`).join('')}</tr></thead><tbody${shades ? ' data-glisse' : ''}>${x.rows
          .map((r, i) => `<tr${x.types ? ` data-voiture-type="${x.types[i]}"` : ''}><th scope="row">${swatch(r[0])}${cellNote(r[0])}</th>${r.slice(1).map((v, j) => `<td data-label="${esc(plain(x.head[j + 1] || ''))}">${cell(v)}</td>`).join('')}</tr>`)
          .join('')}</tbody></table></div>${prices ? '' : slides}`;
        const after = `${note}${x.id === 'grille-tarifs' ? townLinks(ctx) : ''}`;
        inner = `<div class="container"><div class="section-head">${head}</div>${long ? foldText(table, plain(x.title), 'Ouvrir le comparatif') : table}${prices && x.note?.length > FOLD_TEXT ? foldText(after, plain(x.title), 'Précisions sur les prix et les trajets') : after}</div>`;
      } else if (x.type === 'steps')
        inner = `<div class="container container--narrow">${head}<ol class="rich-steps" data-glisse aria-labelledby="${x.id}-title">${x.items.map((st) => `<li><h3>${rich(st.title)}</h3><p>${inline(st.text)}</p></li>`).join('')}</ol><p class="slide-hint" aria-hidden="true">Faites glisser pour voir les ${x.items.length} étapes <span>→</span></p>${note}</div>`;
      return `<section class="section rich rich--${x.type}${paper}" id="${x.id}" aria-labelledby="${x.id}-title">${inner}</section>${between(x.id)}`;
    })
    .join('\n');
}

/** what is shown between the sections of a service page: its calls to action and, once, the jobs
 *  and the reviews (`proof`); `works` is that block, `at` says whether the page places it there */
const betweenSections = (ctx, B, works = '') => (id) =>
  !B ? '' : `${B.proof === id ? works : ''}${(B.asks || []).filter((a) => a.after === id).map((a) => askStrip(ctx, B, a)).join('')}`;

// ------------------------------------------------------------------------- a service page in chapters (trial)
/**
 * The same service page, « en chapitres » (a trial at a hidden address, noindex): a table of
 * contents that follows the reading, the long sections folded (everything stays in the HTML),
 * real photos between two chapters. `chapters`: [{ label, at }] (`at` = the id the chapter starts
 * at); `bands`: { <section id>: [photo ids] } = the photos shown after that section.
 */
export const CHAPTER_PLANS = {
  'vitres-teintees': {
    path: '/design/vitres-teintees-chapitres/',
    chapters: [
      { label: 'Prix', at: 'simulateur' },
      { label: 'Le film', at: 'notre-film-nano-ceramique' },
      { label: 'Teintes', at: 'teintes' },
      { label: 'La loi', at: 'loi-vitres-teintees' },
      { label: 'Bénéfices', at: 'avantages-film-solaire' },
      { label: 'La pose', at: 'pose-vitres-teintees' },
      { label: 'Réalisations', at: 'works-vitres-teintees' },
      { label: 'Questions', at: 'faq-title' },
    ],
    bands: {
      'grille-tarifs': ['porsche-cayenne-coupe-vitres-teintees-34', 'porsche-cayenne-coupe-vitres-teintees'],
      teintes: ['audi-a7-sportback-vitres-teintees', 'audi-a7-sportback-vitres-teintees-profil'],
      'avantages-film-solaire': ['mercedes-c63-break-vitres-teintees', 'mercedes-a45-vitres-teintees'],
    },
  },
};

const chapterNav = (plan) =>
  `<nav class="chapnav" aria-label="Sommaire de la page" data-chapnav><ol>${plan.chapters.map((c) => `<li><a href="#${esc(c.at)}" data-scroll>${esc(c.label)}</a></li>`).join('')}</ol><span class="chapnav__bar" aria-hidden="true"></span></nav>`;

/** real photos of the jobs between two chapters, each job named under them with its page */
function chapterBand(ctx, ids) {
  const shots = ids.map((id) => jobOf(ctx, id)).filter(Boolean);
  if (!shots.length) return '';
  const jobs = [...new Map(shots.map((x) => [x.job.id, x.job])).values()];
  return `<figure class="chap-band">
      <div class="chap-band__strip">${shots.map((x) => `<div class="chap-band__shot">${photo(x.photo, { sizes: '(min-width: 761px) 50vw, 86vw' })}</div>`).join('')}</div>
      <figcaption class="container">${jobs.map((r) => `<span>${r.slug ? `<a href="/realisations/${esc(r.slug)}/">${esc(r.vehicle)}</a>` : esc(r.vehicle)}${r.finish ? ` · ${esc(r.finish)}` : ''}</span>`).join('')}</figcaption>
    </figure>`;
}

/** what stays folded until asked for (the text is in the page all the same) */
const foldMore = (html, label = 'Lire la suite') =>
  html ? `<details class="chap-more"><summary><span class="chap-more__more">${esc(label)}</span><span class="chap-more__less">Replier</span></summary>${html}</details>` : '';

function chapterSections(ctx, s, plan) {
  if (!s.sections) return '';
  return s.sections
    .map((x, i) => {
      const paper = i % 2 === 0 ? ' section--paper' : '';
      const head = `${x.kicker ? `<p class="kicker">${esc(x.kicker)}</p>` : ''}<h2 id="${x.id}-title">${rich(x.title)}</h2>${x.lead ? `<p class="lead">${inline(x.lead)}</p>` : ''}`;
      const note = x.note ? `<p class="rich__note">${inline(x.note)}</p>` : '';
      const band = plan.bands?.[x.id] ? chapterBand(ctx, plan.bands[x.id]) : '';
      let inner = '';
      if (x.type === 'prose') {
        // the first paragraph and the points to remember; the rest on demand
        const [first, ...rest] = x.text;
        inner = `<div class="container container--narrow">${head}<p>${inline(first)}</p>${x.points ? `<ul class="checklist">${x.points.map((t) => `<li>${inline(t)}</li>`).join('')}</ul>` : ''}${foldMore(rest.map((t) => `<p>${inline(t)}</p>`).join(''))}${note}</div>`;
      } else if (x.type === 'blocks')
        inner = `<div class="container"><div class="section-head">${head}</div><div class="chap-acc">${x.items.map((b, j) => `<details class="chap-acc__item"${j === 0 ? ' open' : ''}><summary><h3>${rich(b.title)}</h3></summary><div class="chap-acc__body">${b.text.map((t) => `<p>${inline(t)}</p>`).join('')}</div></details>`).join('')}</div>${note}</div>`;
      else if (x.type === 'compare') {
        // a table whose rows are shades (« 15 % ») reads as one card per shade on a phone
        const shades = x.rows.every((r) => /^\d+ %$/.test(String(r[0])));
        const swatch = (v) => `<span class="chap-swatch" style="--d:${(1 - parseInt(v, 10) / 100).toFixed(2)}" aria-hidden="true"></span>`;
        const table = `<div class="compare${shades ? ' compare--cards' : ''}"><table class="compare__table">${x.caption ? `<caption><span>${inline(x.caption)}</span></caption>` : ''}<thead><tr>${x.head.map((h, j) => `<th scope="col"${j === 0 ? ' class="compare__corner"' : ''}>${inline(h)}</th>`).join('')}</tr></thead><tbody>${x.rows
          .map((r) => `<tr><th scope="row">${shades ? swatch(r[0]) : ''}${inline(r[0])}</th>${r.slice(1).map((v, j) => `<td data-label="${esc(plain(x.head[j + 1] || ''))}">${cell(v)}</td>`).join('')}</tr>`)
          .join('')}</tbody></table></div>`;
        const towns = x.id === 'grille-tarifs' ? townLinks(ctx) : '';
        inner = `<div class="container"><div class="section-head">${head}</div>${table}${towns ? foldMore(note + towns, 'Précisions sur les prix, trajet depuis votre commune') : note}</div>`;
      } else if (x.type === 'steps')
        inner = `<div class="container"><div class="section-head">${head}</div><ol class="chap-steps">${x.items.map((st) => `<li><h3>${rich(st.title)}</h3><p>${inline(st.text)}</p></li>`).join('')}</ol>${note}</div>`;
      else return richSections(ctx, { ...s, sections: [x] }) + band;
      return `<section class="section rich rich--${x.type}${paper}" id="${x.id}" aria-labelledby="${x.id}-title">${inner}</section>${band}`;
    })
    .join('\n');
}

function offersFor(ctx, slug) {
  const { tint, vehicleTypes, lights, headlights, starlight, detailing, covering } = ctx.pricing;
  const ttc = { '@type': 'PriceSpecification', priceCurrency: 'EUR' };
  // starting prices (30 December 2026): « à partir de », the quote sets the exact amount
  if (slug === 'detailing-carrosserie')
    return {
      offers: { '@type': 'AggregateOffer', priceCurrency: 'EUR', lowPrice: String(Math.min(...detailing.packages.map((p) => p.from))), offerCount: String(detailing.packages.length), description: 'Prix de départ, du forfait Essentiel au forfait Signature céramique ; le montant exact est fixé par un devis gratuit' },
      hasOfferCatalog: { '@type': 'OfferCatalog', name: 'Forfaits de detailing', itemListElement: detailing.packages.map((p) => ({ '@type': 'Offer', name: p.label, description: p.text, priceCurrency: 'EUR', priceSpecification: { ...ttc, minPrice: String(p.from) } })) },
    };
  if (slug === 'dechromage')
    return { offers: { '@type': 'Offer', name: covering.dechromage.label, priceCurrency: 'EUR', priceSpecification: { ...ttc, minPrice: String(covering.dechromage.from) }, description: 'Prix de départ ; le montant exact dépend des pièces et est fixé par un devis gratuit' } };
  if (slug === 'feux-arriere-teintes')
    return {
      offers: { '@type': 'AggregateOffer', priceCurrency: 'EUR', lowPrice: String(lights.perPair.min), highPrice: String(lights.perPair.max), offerCount: '2', description: 'Film fumé, la paire de feux, pose comprise' },
    };
  if (slug === 'renovation-phares')
    return {
      offers: [
        { '@type': 'Offer', name: 'Rénovation des deux phares', price: String(headlights.renovation), priceCurrency: 'EUR', priceSpecification: { ...ttc, price: headlights.renovation } },
        ...headlights.options.map((o) => ({ '@type': 'Offer', name: `Option : ${o.label}`, price: String(o.price), priceCurrency: 'EUR', priceSpecification: { ...ttc, price: o.price } })),
      ],
    };
  if (slug === 'ciel-etoile' && starlight.range.validated)
    return {
      offers: { '@type': 'AggregateOffer', priceCurrency: 'EUR', lowPrice: String(starlight.range.min), highPrice: String(starlight.range.max), description: 'Ciel étoilé en fibre optique : fourchette selon le véhicule et la configuration, montant fixé par devis ; utilitaires sur devis' },
    };
  if (slug !== 'vitres-teintees' || !tint.validated) return {};
  const offer = (name, price) => ({ '@type': 'Offer', name, price: String(price), priceCurrency: tint.currency, availability: 'https://schema.org/InStock', priceSpecification: { ...ttc, price } });
  const items = [
    ...vehicleTypes.map((v) => offer(`Vitres teintées 3/4 arrière : ${v.label}`, tint.rearPackage[v.id])),
    ...vehicleTypes.map((v) => offer(`Vitres teintées véhicule complet : ${v.label}`, tint.rearPackage[v.id] + tint.frontWithRear)),
    offer('Vitres teintées 3/4 arrière : Tesla Model 3, lunette entière', tint.rearPackage.berline + tint.wholeRearWindow),
    offer('Vitres teintées véhicule complet : Tesla Model 3, lunette entière', tint.rearPackage.berline + tint.frontWithRear + tint.wholeRearWindow),
    offer('Vitres avant seules', tint.frontOnly),
  ];
  const prices = items.map((o) => Number(o.price));
  return {
    offers: { '@type': 'AggregateOffer', priceCurrency: tint.currency, lowPrice: String(Math.min(...prices)), highPrice: String(Math.max(...prices)), offerCount: String(items.length) },
    hasOfferCatalog: { '@type': 'OfferCatalog', name: 'Tarifs de pose de films teintés', itemListElement: items },
  };
}

/** the two buttons under a service page's title (s.cta overrides: { label, href } for the second) */
/** the main towns with a page (content/zones.js): within `minutes` of the workshop, the `n` most
 *  populated, nearest first. Every list of towns outside /zones-intervention/ goes through here:
 *  with some eighty pages, a list of all of them in a paragraph or in the structured data of
 *  every page is a link farm, not a help */
function mainTowns(ctx, minutes, n) {
  return (ctx.zones || [])
    .filter((z) => z.minutes <= minutes)
    .sort((a, c) => c.population - a.population)
    .slice(0, n)
    .sort((a, c) => a.roadKm - c.roadKm);
}

/** under the price list of the window tint page, the way to the main towns' pages
 *  (content/zones.js): the town whose page is about window tinting first by its search
 *  (« vitres teintées Tours »), the others by their name and their distance, then the full list */
function townLinks(ctx) {
  const zones = ctx.zones || [];
  if (!zones.length) return '';
  const link = (z) => `<a href="${esc(z.href)}">${esc(z.town)}</a> (${String(z.roadKm).replace('.', ',')} km)`;
  // the town pages in Google (content/zones.js, INDEXED), nearest first; Tours is this page itself
  const shown = zones.filter((z) => z.index).sort((a, c) => a.roadKm - c.roadKm);
  const more = zones.length > shown.length ? ` · <a href="${ctx.zonesPage.path}">les ${zones.length} communes, avec le trajet</a>` : '';
  return `<p class="rich__note">Depuis votre commune, le trajet jusqu’à l’atelier : ${shown.map(link).join(' · ')}${more}.</p>`;
}

/** « près de Tours » in the main heading of a service page, on a line of its own under the title
 *  (the heading says the place as the page's title does), unless it names the place already */
const h1Place = (s) => (/Tours|Vouvray/i.test(s.h1) ? '' : ' <span class="h1-place">près de Tours</span>');

/** what reassures, under the buttons of a service page: facts of the price list, of the booking
 *  server and of the road from Tours (content/zones-data.js); the reviews are Google's own (a
 *  link, never a figure of ours) */
function heroProof(ctx, s) {
  const tours = (ctx.zones || []).find((z) => z.town === 'Tours');
  const online = ctx?.booking?.bookingRules.api && ['vitres-teintees', 'feux-arriere-teintes'].includes(s.slug);
  const items = [
    s.slug === 'vitres-teintees' && 'Film nano-céramique garanti à vie',
    // « devis gratuit » is already beside the price on the pages that start with a quote
    quoted(ctx, s.slug) ? !/devis gratuit/i.test(brefOf(s.slug)?.key.time || '') && 'Devis gratuit' : 'Prix affichés',
    quoted(ctx, s.slug) && 'Réponse sous 48 h ouvrées',
    online && 'Réservation en ligne',
    tours && `À ${fromTours.km} km de Tours`,
  ].filter(Boolean);
  return `<ul class="hero-proof">${items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
}

function heroCtas(s, ctx) {
  // window tint and tinted lights are booked online once the booking server is there
  const book = ctx?.booking?.bookingRules.api && { 'vitres-teintees': 'vitres', 'feux-arriere-teintes': 'feux' }[s.slug];
  // tinted lights: a price table (no simulator since 9 December 2026)
  const prices = s.slug === 'feux-arriere-teintes';
  if (book) return `<a class="btn btn--primary" href="/reservation/?prestation=${book}">Prendre RDV</a><a class="btn btn--ghost" href="${prices ? '#tarifs' : '#simulateur'}" data-scroll>${prices ? 'Voir les tarifs' : 'Simuler et voir le prix'}</a>`;
  const quote = `<a class="btn btn--primary" href="/contact/?prestation=${s.slug}">Demander un devis</a>`;
  if (prices) return `${quote}<a class="btn btn--ghost" href="#tarifs" data-scroll>Voir les tarifs</a>`;
  if (s.heroCta) return `${quote}<a class="btn btn--ghost" href="${esc(s.heroCta.href)}" data-scroll>${esc(s.heroCta.label)}</a>`;
  if (s.slug === 'renovation-phares') return `${quote}<a class="btn btn--ghost" href="#tarifs" data-scroll>Voir les tarifs</a>`;
  return `<a class="btn btn--primary" href="#simulateur" data-scroll>Simuler et voir le prix</a><a class="btn btn--ghost" href="/contact/?prestation=${s.slug}">Demander un devis</a>`;
}

/**
 * The top of a service page: its title, its price, its photo, then its menu (`toc`). When the page has
 * a scene (src/templates/scenes/), the scene comes right under the title: on a phone the header is then
 * short and without its photo (src/styles/scenes/tete.css), the scene is the picture of the first
 * screen; the sentence and what reassures come after it, at every size.
 */
function serviceTop(ctx, s, { media, acts, toc, scene = '', cls = '' }) {
  const b = ctx.business;
  const B = brefOf(s.slug);
  const lead = `<p class="lead">${esc(B?.lead || s.intro)}</p>`;
  const proof = heroProof(ctx, s);
  return `<header class="service-hero${cls}" id="tete">
      ${s.heroBare && scene ? '' : media}
      <div class="container service-hero__copy">
        <nav class="breadcrumb" aria-label="Fil d’Ariane"><ol><li><a href="/">Accueil</a></li><li aria-current="page">${esc(s.name)}</li></ol></nav>
        <p class="kicker">${esc(b.name)} · ${esc(placeLabel(b))}</p>
        <h1${s.h1.length > 24 ? ` class="h1--deux${/\*[^*]{27,}\*/.test(s.h1) ? ' h1--long' : ''}"` : ''}>${rich(s.h1)}${h1Place(s)}</h1>
        ${heroKey(ctx, B)}
        ${scene ? '' : lead}
        ${s.heroBare && scene ? '' /* its button is in the scene, on the same screen */ : `<div class="ctas">${acts}</div>`}
        ${scene ? '' : proof}
      </div>
    </header>
    ${scene ? `${scene}\n    <div class="container service-suite">${lead}${proof}</div>\n    ${toc}` : toc}`;
}

export function servicePage(ctx, s, { chapters = null } = {}) {
  if (s.slug === 'covering-dechromage') return coveringServicePage(ctx, s);
  // a real job photo for the header when one is published (content/realisations.js), else the 3D still
  const heroJob = s.heroPhoto ? jobOf(ctx, s.heroPhoto) : null;
  const hero = heroJob?.photo || null;
  const b = ctx.business;
  const others = ctx.services.filter((o) => o.slug !== s.slug);
  // « Bon à savoir », unless a section of the page already says it
  const law = s.law && !(s.sections || []).some((x) => /^loi-|-consequences$/.test(x.id))
    ? `<section class="section section--paper" aria-labelledby="law-${s.slug}"><div class="container container--narrow">
        <h2 id="law-${s.slug}">Bon à savoir</h2>
        <ul class="checklist">${s.law.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
      </div></section>`
    : '';
  const serviceLd = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: s.name,
    serviceType: s.name,
    description: s.seo.description,
    provider: { '@id': abs(b, '/#entreprise') },
    areaServed: [{ '@type': 'City', name: b.address?.city }, { '@type': 'City', name: 'Tours' }, { '@type': 'AdministrativeArea', name: `${b.department} (${b.departmentCode})` }],
    url: abs(b, `/${s.slug}/`),
    image: abs(b, shareImage(hero, s)),
    ...offersFor(ctx, s.slug),
  };
  const B = brefOf(s.slug);
  // the simulators come first (window tint, starlight): « En bref » follows them; elsewhere it opens the page
  const simFirst = ['vitres-teintees', 'ciel-etoile'].includes(s.slug);
  const scene = chapters ? '' : sceneFor(ctx, s, inline);
  // (the job of the header is not shown twice; its before / after is, unless the scene is made of it)
  const works = `${realisationsBlock(ctx, { service: s.slug, title: `${s.name} : nos réalisations`, exclude: heroJob?.job.beforeAfter && !(s.heroBare && scene) ? null : heroJob?.job.id })}${chapters ? '' : reviewsBand(ctx)}`;
  const body = `
  <article class="service${scene ? ` service--scene${s.heroBare ? ' service--nu' : ''}` : ' service--photo'}">
    ${serviceTop(ctx, s, {
      scene,
      media: `<div ${heroBox(ctx, hero)}>${hero ? `${heroPicture(hero, { scene })}<p class="service-hero__credit">${esc(heroJob.job.vehicle)} · réalisation ${esc(b.name)}</p>` : still(s.still, `${s.name}, ${b.name}`, { eager: true })}</div>`,
      acts: heroCtas(s, ctx),
      toc: chapters ? chapterNav(chapters) : pageToc(B),
    })}
    ${simFirst ? '' : brefBlock(B, s.intro)}
    ${simFor(ctx, s.slug)}
    ${simFirst ? brefBlock(B, s.intro) : ''}
    ${chapters ? chapterSections(ctx, s, chapters) : richSections(ctx, withoutLocal(s), betweenSections(ctx, B, works))}

    ${
      B && !chapters
        ? '' // « En bref » and the sections already say it (29 December 2026)
        : `<section class="section" aria-labelledby="benefits-${s.slug}">
      <div class="container">
        <h2 id="benefits-${s.slug}">Ce que vous y gagnez</h2>
        <ul class="benefits">${s.benefits.map((x) => `<li><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p></li>`).join('')}</ul>
      </div>
    </section>`
    }
    ${
      (s.sections || []).some((x) => x.type === 'steps')
        ? '' // the page already tells the work step by step
        : `<section class="section section--paper" aria-labelledby="steps-${s.slug}">
      <div class="container container--narrow">
        <h2 id="steps-${s.slug}">Déroulé de la prestation</h2>
        <ol class="numbered">${s.steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
      </div>
    </section>`
    }
    ${law}
    ${B?.proof && !chapters ? '' : works}
    ${faqBlock(s.faq)}
  </article>

  ${guideFor(ctx, s.slug)}
  ${visitBlock(ctx, { title: `${s.name} à ${b.address?.city || b.department}, près de Tours`, id: 'atelier', map: false, local: chapters ? null : localOf(s) })}
  <section class="section related" aria-labelledby="related-title">
    <div class="container">
      <h2 id="related-title">Nos autres prestations</h2>
      <ul class="related__list">${others.map((o) => `<li><a href="/${o.slug}/"><strong>${esc(o.name)}</strong><span>${esc(o.tagline || o.short)}</span></a></li>`).join('')}</ul>
      ${alsoLine(ctx)}
    </div>
  </section>
  ${extrasBlock(ctx, { gift: giftFor(s), slug: s.slug })}
  ${ctaBand(ctx)}${chapters ? `\n<script>${chaptersJs}</script>` : ''}`;
  const title = s.seo.title;
  return page(
    ctx,
    {
      // the trial « en chapitres »: its own hidden address, out of the index, no structured data
      title: chapters ? `${plain(s.name)}, version en chapitres (essai) | ${b.name}` : title,
      description: s.seo.description,
      path: chapters ? chapters.path : `/${s.slug}/`,
      noindex: !!chapters,
      image: shareImage(hero, s),
      bodyClass: chapters ? 'page-service page-chapters' : 'page-service',
      bar: barOf(B),
      extra: chapters ? `<style>${chaptersCss}</style>` : [ld(localBusiness(ctx, true)), ld(serviceLd), ld(faqLd(s.faq)), ld(breadcrumbLd(b, [{ name: 'Accueil', path: '/' }, { name: s.name, path: `/${s.slug}/` }]))].join('\n'),
      preload: `${
        s.heroBare && scene
          ? ''
          : hero
            ? heroPreload(hero, { scene })
            : `<link rel="preload" as="image" href="/stills/${s.still}-1600.webp" imagesrcset="/stills/${s.still}-960.webp 960w, /stills/${s.still}-1600.webp 1600w" imagesizes="${forPhones('100vw')}" fetchpriority="high">`
      }${scene ? firstOfScene(s.slug) : ''}`,
    },
    body
  );
}

// ------------------------------------------------------------------------- a car model
/** /vitres-teintees-<model>/ (content/models.js): the model's packages and prices, the law, the
 *  work, as the long-form sections of a service page; booked online like any window tint */
export function modelPage(ctx, m) {
  const b = ctx.business;
  const tours = (ctx.zones || []).find((z) => z.town === 'Tours');
  const img = (w) => `/img/vitres/${m.image.id}-${w}.webp${tintPicturesQuery()}`;
  const book = m.offers[0].href;
  const online = !!ctx.booking?.bookingRules.api;
  const serviceLd = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: `Vitres teintées ${m.name}`,
    serviceType: 'Vitres teintées',
    description: m.seo.description,
    provider: { '@id': abs(b, '/#entreprise') },
    areaServed: [{ '@type': 'City', name: b.address?.city }, { '@type': 'City', name: 'Tours' }, { '@type': 'AdministrativeArea', name: `${b.department} (${b.departmentCode})` }],
    url: abs(b, `/${m.slug}/`),
    image: abs(b, img(1600)),
    offers: m.offers.map((o) => ({ '@type': 'Offer', name: o.name, price: String(o.price), priceCurrency: 'EUR', url: abs(b, online ? o.href : `/${m.slug}/`) })),
  };
  const proof = ['Film nano-céramique garanti à vie', 'Prix affichés', online && 'Réservation en ligne', tours && `À ${fromTours.km} km de Tours`].filter(Boolean);
  const B = brefOf(m.slug);
  const body = `
  <article class="service service--photo">
    <header class="service-hero" id="tete">
      <div class="service-hero__media service-hero__media--rendu"><img src="${img(1600)}" srcset="${img(960)} 960w, ${img(1600)} 1600w" sizes="100vw" width="${m.image.w}" height="${m.image.h}" alt="${esc(m.image.alt)}" fetchpriority="high" decoding="async"><p class="service-hero__credit">Rendu 3D indicatif</p></div>
      <div class="container service-hero__copy">
        <nav class="breadcrumb" aria-label="Fil d’Ariane"><ol><li><a href="/">Accueil</a></li><li><a href="/vitres-teintees/">Vitres teintées</a></li><li aria-current="page">${esc(m.name)}</li></ol></nav>
        <p class="kicker">${esc(m.kicker)} · ${esc(placeLabel(b))}</p>
        <h1>${rich(m.h1)}${h1Place(m)}</h1>
        ${heroKey(ctx, B)}
        <p class="lead">${esc(m.lead)}</p>
        <div class="ctas">${online ? `<a class="btn btn--primary" href="${esc(book)}">Prendre RDV</a>` : `<a class="btn btn--primary" href="/contact/?prestation=vitres-teintees">Demander un devis</a>`}<a class="btn btn--ghost" href="#${m.sections[0].id}" data-scroll>Voir les deux forfaits</a></div>
        <ul class="hero-proof">${proof.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      </div>
    </header>
    ${pageToc(B)}
    ${richSections(ctx, withoutLocal(m), betweenSections(ctx, B))}
    ${realisationsBlock(ctx, { service: 'vitres-teintees', title: 'Vitres teintées : nos réalisations' })}
    ${reviewsBand(ctx)}
    ${faqBlock(m.faq)}
  </article>
  ${visitBlock(ctx, { title: `Vitres teintées ${m.name} à ${b.address?.city || b.department}, près de Tours`, id: 'atelier', map: false, local: localOf(m) })}
  ${servicesList(ctx, `/${m.slug}/`)}
  ${extrasBlock(ctx, { gift: `Un proche roule en ${esc(m.name)} ?` })}
  ${ctaBand(ctx)}`;
  return page(
    ctx,
    {
      title: m.seo.title,
      description: m.seo.description,
      path: `/${m.slug}/`,
      image: `/img/vitres/${m.image.id}-og.jpg${tintPicturesQuery()}`,
      bodyClass: 'page-service',
      bar: barOf(B) || { book: 'vitres', quote: 'vitres-teintees', what: `vitres teintées ${m.name}` },
      extra: [ld(localBusiness(ctx, true)), ld(serviceLd), ld(faqLd(m.faq)), ld(breadcrumbLd(b, [{ name: 'Accueil', path: '/' }, { name: 'Vitres teintées', path: '/vitres-teintees/' }, { name: m.name, path: `/${m.slug}/` }]))].join('\n'),
      preload: `<link rel="preload" as="image" href="${img(1600)}" imagesrcset="${img(960)} 960w, ${img(1600)} 1600w" imagesizes="100vw" fetchpriority="high">`,
    },
    body
  );
}

// ------------------------------------------------------------------------- covering & déchromage
/** frDate for an ISO day (2026-10-13 -> 13 octobre 2026) */
const frDay = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).replace(/^1 /, '1er ');

function coveringServicePage(ctx, s) {
  const b = ctx.business;
  const heroJob = s.heroPhoto ? jobOf(ctx, s.heroPhoto) : null;
  const hero = heroJob?.photo || null;
  // the job shown in full under the header (content/covering.js, feature)
  const F = CP.feature;
  const fJob = F && (ctx.realisations || []).find((r) => r.id === F.job);
  const fPhoto = (id) => fJob?.photos.find((p) => p.id === id);
  const fMain = fJob && fPhoto(F.main);
  const feature = fMain
    ? `<section class="section cov-feature" aria-labelledby="feature-title">
      <div class="container">
        <div class="cov-feature__grid">
          <figure class="cov-feature__main">${photo(fMain, { sizes: '(min-width: 900px) 56vw, 100vw' })}</figure>
          <div class="cov-feature__copy">
            <p class="kicker">${esc(F.kicker)}</p>
            <h2 id="feature-title">${rich(F.title)}</h2>
            ${F.text.map((t) => `<p>${esc(t)}</p>`).join('')}
            <dl class="cov-feature__facts">${F.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
            <a class="btn btn--primary" href="/contact/?prestation=${s.slug}">${esc(F.cta)}</a>
          </div>
        </div>
        <ul class="cov-feature__strip" data-glisse aria-labelledby="feature-title">${F.strip
          .map((x) => ({ ...x, p: fPhoto(x.id) }))
          .filter((x) => x.p)
          .map((x) => `<li><figure>${photo(x.p, { sizes: '(min-width: 900px) 45vw, 100vw' })}<figcaption>${esc(x.caption)}</figcaption></figure></li>`)
          .join('')}</ul>
      </div>
    </section>`
    : '';
  const others = ctx.services.filter((o) => o.slug !== s.slug);
  const works = (ctx.realisations || []).filter((r) => r.service === s.slug);
  const insta = b.social?.instagram;
  const B = brefOf(s.slug);
  const range = filmRanges[0];
  const verified = [...new Set(coveringFilms.map((f) => f.verified))].sort().pop();
  const offers = CP.offers.items
    .map(
      (o) => `<li class="cov-offer" id="offre-${o.id}">
        <h3>${esc(o.title)}</h3>
        <p>${esc(o.text)}</p>
        ${foldText(`<ul class="checklist">${o.points.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`, o.title, 'Voir le détail')}
        <p class="cov-offer__price"><span>Tarif</span> <strong>${esc(o.price || CP.offers.price)}</strong></p>
        ${o.more ? `<a class="btn btn--primary btn--sm" href="${esc(o.more.href)}">${esc(o.more.label)}</a> ` : ''}<a class="btn btn--ghost btn--sm" href="/contact/?prestation=${o.id === 'dechromage' ? 'dechromage' : s.slug}">Demander un devis</a>
      </li>`
    )
    .join('');
  const table = `<details class="cov-refs">
          <summary>Les ${coveringFilms.length} références du nuancier (${esc(range.label)})</summary>
          <div class="cov-refs__scroll"><table>
            <caption><span>Références proposées à l’atelier, vérifiées sur le site de 3M France le ${esc(frDay(verified))}. Couleurs d’aperçu approximatives : le choix se fait sur l’échantillon réel.</span></caption>
            <thead><tr><th scope="col">Référence</th><th scope="col">Nom officiel</th><th scope="col">Teinte</th><th scope="col">Finition</th><th scope="col">Effet</th><th scope="col">Fiche</th></tr></thead>
            <tbody>${coveringFilms
              .map(
                (f) =>
                  `<tr><th scope="row"><i class="swatch" style="background:${f.preview}" aria-hidden="true"></i> ${esc(f.code)}</th><td lang="en">${esc(f.name)}</td><td>${esc(f.label)}</td><td>${esc(FINISHES[f.finish]?.label || f.finish)}</td><td>${esc(f.effects.map((e) => EFFECTS[e]?.label || e).join(', ') || 'aucun')}</td><td><a href="${esc(f.source)}" rel="noopener" target="_blank">3M France<span class="visually-hidden"> : ${esc(f.code)}</span></a></td></tr>`
              )
              .join('')}</tbody>
          </table></div>
        </details>`;
  const serviceLd = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: s.name,
    serviceType: 'Covering automobile et déchromage',
    description: s.seo.description,
    provider: { '@id': abs(b, '/#entreprise') },
    areaServed: [{ '@type': 'City', name: b.address?.city }, { '@type': 'City', name: 'Tours' }, { '@type': 'AdministrativeArea', name: `${b.department} (${b.departmentCode})` }],
    url: abs(b, `/${s.slug}/`),
    image: abs(b, shareImage(hero, s)),
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Covering et déchromage',
      itemListElement: CP.offers.items.map((o) => {
        const min = { complet: ctx.pricing.covering.full.from, dechromage: ctx.pricing.covering.dechromage.from }[o.id];
        return { '@type': 'Offer', ...(min ? { priceCurrency: 'EUR', priceSpecification: { '@type': 'PriceSpecification', priceCurrency: 'EUR', minPrice: String(min) } } : {}), itemOffered: { '@type': 'Service', name: o.title, description: o.text } };
      }),
    },
  };
  const scene = sceneFor(ctx, s, inline);
  const body = `
  <article class="service service--covering${scene ? ' service--scene' : ''}">
    ${serviceTop(ctx, s, {
      scene,
      cls: ' service-hero--light',
      media: `<div ${heroBox(ctx, hero)}>${hero ? `${heroPicture(hero, { scene })}<p class="service-hero__credit">${esc(heroJob.job.vehicle)} · réalisation ${esc(b.name)}</p>` : `${still(s.still, CP.heroAlt, { eager: true })}<p class="service-hero__credit">Rendu 3D indicatif</p>`}</div>`,
      acts: `<a class="btn btn--primary" href="/contact/?prestation=${s.slug}">Demander un devis</a><a class="btn btn--ghost" href="#offres-title" data-scroll>Voir les offres</a>`,
      toc: pageToc(B),
    })}
    ${brefBlock(B, s.intro)}
    ${feature}

    <section class="section cov-offers" aria-labelledby="offres-title">
      <div class="container">
        <div class="section-head"><h2 id="offres-title">${esc(CP.offers.title)}</h2><p class="lead">${esc(CP.offers.priceNote)}</p></div>
        <ul class="cov-offers__list">${offers}</ul>
      </div>
    </section>

    <section class="section section--paper cov-films" aria-labelledby="films-title">
      <div class="container">
        <h2 id="films-title">${esc(CP.films.title)}</h2>
        <div class="cov-films__grid is-folded">${CP.films.blocks.map((x) => `<details class="cov-films__block fold fold--item" data-fold><summary><h3>${esc(x.title)}</h3></summary><div class="fold__in">${x.text.map((t) => `<p>${esc(t)}</p>`).join('')}</div></details>`).join('')}</div>
        ${table}
      </div>
    </section>
    ${
      works.length
        ? realisationsBlock(ctx, { service: s.slug, title: CP.works.title, exclude: fMain ? F.job : null })
        : `<section class="section section--tight" aria-labelledby="works-cov"><div class="container container--narrow"><h2 id="works-cov">${esc(CP.works.title)}</h2><p>${esc(CP.works.empty)}</p>${insta ? `<p><a class="btn btn--ghost" href="${esc(insta)}" rel="noopener" target="_blank">Voir l’atelier sur Instagram</a></p>` : ''}</div></section>`
    }
    ${reviewsBand(ctx)}
    ${richSections(ctx, withoutLocal(s), betweenSections(ctx, B))}

    <section class="section section--paper" aria-labelledby="steps-${s.slug}">
      <div class="container container--narrow">
        <h2 id="steps-${s.slug}">Déroulé de la prestation</h2>
        <ol class="numbered">${s.steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
      </div>
    </section>
    ${faqBlock(s.faq)}
  </article>

  ${visitBlock(ctx, { title: `${s.name} à ${b.address?.city || b.department}, près de Tours`, id: 'atelier', map: false, local: localOf(s) })}
  <section class="section related" aria-labelledby="related-title">
    <div class="container">
      <h2 id="related-title">Nos autres prestations</h2>
      <ul class="related__list">${others.map((o) => `<li><a href="/${o.slug}/"><strong>${esc(o.name)}</strong><span>${esc(o.tagline || o.short)}</span></a></li>`).join('')}</ul>
      ${alsoLine(ctx)}
    </div>
  </section>
  ${extrasBlock(ctx, { gift: giftFor(s), slug: s.slug })}
  <section class="cta-band">
    <div class="container cta-band__inner">
      <div><h2>Un projet de covering ou de déchromage ?</h2><p>Décrivez votre véhicule et votre idée : le devis est gratuit, avec une réponse sous 48\u00a0h ouvrées.</p></div>
      <a class="btn btn--primary" href="/contact/?prestation=${s.slug}">Demander un devis</a>
    </div>
  </section>`;
  return page(
    ctx,
    {
      title: s.seo.title,
      description: s.seo.description,
      path: `/${s.slug}/`,
      image: shareImage(hero, s),
      bodyClass: 'page-service page-covering',
      bar: barOf(B),
      extra: [ld(localBusiness(ctx, true)), ld(serviceLd), ld(faqLd(s.faq)), ld(breadcrumbLd(b, [{ name: 'Accueil', path: '/' }, { name: s.name, path: `/${s.slug}/` }]))].join('\n'),
      preload: `${
        hero
          ? heroPreload(hero, { scene })
          : `<link rel="preload" as="image" href="/stills/${s.still}-1600.webp" imagesrcset="/stills/${s.still}-960.webp 960w, /stills/${s.still}-1600.webp 1600w" imagesizes="${forPhones('100vw')}" fetchpriority="high">`
      }${scene ? firstOfScene(s.slug) : ''}`,
    },
    body
  );
}

/** "Bon à savoir" teaser linking a service page to its guide */
function guideFor(ctx, slug) {
  const related = (ctx.guides || []).filter((x) => x.service === slug);
  const g = related[0];
  if (!g) return '';
  const more = related.slice(1);
  return `<section class="section section--tight guide-teaser">
  <div class="container container--narrow">
    <a class="guide-teaser__card reveal-up" href="/guides/${g.slug}/">
      <span class="kicker">Guide · ${esc(g.kicker)}</span>
      <strong>${esc(g.title)}</strong>
      <span class="guide-teaser__more">Lire le guide <span aria-hidden="true">→</span></span>
    </a>
    ${more.length ? `<ul class="guide-teaser__list">${more.map((m) => `<li><a href="/guides/${m.slug}/">${esc(m.title)}</a></li>`).join('')}</ul>` : ''}
  </div>
</section>`;
}

// ------------------------------------------------------------------------- contact
/** a required form field: label with its star, the control, the red line shown when it is missing */
const field = (id, label, open, error, tag = 'input') =>
  `<label for="${id}">${esc(label)} <span class="req" aria-hidden="true">*</span></label>${open} aria-describedby="err-${id}">${tag === 'textarea' ? '</textarea>' : ''}<p class="form__error" id="err-${id}" data-error-for="${id}" hidden>${esc(error)}</p>`;

/** what each service's box of the quote form suggests writing in the message (its placeholder) */
const MESSAGE_HINTS = {
  'vitres-teintees': 'ex. les 3/4 arrière, une teinte moyenne',
  'feux-arriere-teintes': 'ex. les deux feux arrière, fumé léger',
  'detailing-carrosserie': 'ex. micro-rayures sur le capot, peinture noire',
  'covering-dechromage': 'ex. toit et rétroviseurs en noir brillant',
  dechromage: 'ex. entourages de vitres et calandre en noir satiné',
  'ciel-etoile': 'ex. environ 450 étoiles, blanc chaud, toit sans ouverture',
  'renovation-phares': 'ex. les deux phares jaunis, avec la protection céramique',
};

/** the quickest ways to the workshop, above the quote form: call, WhatsApp, online booking */
function quickContact(ctx) {
  const b = ctx.business;
  const online = !!ctx.booking?.bookingRules?.api;
  const items = [
    b.phone && `<li><a href="${telHref(b.phone)}">${ICONS.phone}<span><strong>Appeler</strong><small>${esc(b.phone)}</small></span></a></li>`,
    b.whatsapp && `<li><a href="${esc(whatsappHref(b))}" rel="noopener" target="_blank">${ICONS.whatsapp}<span><strong>WhatsApp</strong><small>Envoyer une photo</small></span></a></li>`,
    online && `<li><a href="/reservation/">${ICONS.calendar}<span><strong>Prendre RDV</strong><small>Vitres et feux</small></span></a></li>`,
  ].filter(Boolean);
  return `<ul class="quick-contact">${items.join('')}</ul>`;
}

/**
 * The quote form (29 December 2026: shorter). Six answers are asked for: the service, the car, first
 * name, last name, phone, e-mail; the message, the photos and the rest are optional (src/js/main.js
 * writes a line in place of an empty message: the server, booking/store.js, wants one). The service
 * comes first, the visitor's details last. No box to tick for the personal data: a quote is sent
 * at the visitor's request (article 6.1.b of the GDPR), the notice stands above the button.
 */
export function contactPage(ctx) {
  const { contactPage: c, business: b, services } = ctx;
  // the site's server when there is one (booking/store.js: e-mails to the workshop and to the
  // visitor), otherwise the form service of content/site.js
  const api = ctx.booking?.bookingRules?.api;
  const action = api ? `${api}/api/demande` : b.formEndpoint || '';
  const formsubmit = !api && /formsubmit\.co/.test(b.formEndpoint || '');
  const step = (n, text) => `<legend><span class="booking__num">${n}</span> ${text}</legend>`;
  const body = `
  <section class="section page-intro page-intro--tight">
    <div class="container">
      <nav class="breadcrumb" aria-label="Fil d’Ariane"><ol><li><a href="/">Accueil</a></li><li aria-current="page">Contact</li></ol></nav>
      <h1>${esc(c.h1)}</h1>
      <p class="lead">${esc(c.intro)}</p>
      ${quickContact(ctx)}
    </div>
  </section>
  <section class="section section--tight quote" aria-label="Formulaire de devis">
    <div class="container contact-grid">
      <form class="form quote-form" id="devis" data-form action="${esc(action)}" method="post"${api ? ' enctype="multipart/form-data"' : ''} novalidate>
        <div class="form__summary" role="alert" data-form-summary hidden></div>
        <fieldset class="booking__step" data-required-group aria-describedby="err-presta">
          ${step(1, 'Que souhaitez-vous ?')}
          <div class="chips">${services.map((s) => `<label class="chip"><input type="checkbox" name="prestations" value="${s.slug}"${MESSAGE_HINTS[s.slug] ? ` data-hint="${esc(MESSAGE_HINTS[s.slug])}"` : ''}><span>${esc(s.name)}</span></label>`).join('')}<label class="chip"><input type="checkbox" name="prestations" value="autre"><span>Autre demande</span></label></div>
          <p class="form__error" id="err-presta" data-error-for="prestations" hidden>Choisissez au moins une prestation (ou « Autre demande »).</p>
          ${api ? '<p class="quote-form__book" data-book-hint hidden>Vitres et feux teintés se réservent aussi en ligne, prix et créneaux affichés : <a href="/reservation/">prendre RDV directement</a>.</p>' : ''}
        </fieldset>
        <fieldset class="booking__step">
          ${step(2, 'Votre véhicule')}
          ${field('f-car', 'Marque, modèle et année', '<input id="f-car" name="vehicule" autocomplete="off" placeholder="ex. Peugeot 308 SW, 2019" maxlength="80" required', 'Indiquez votre véhicule, par exemple « Peugeot 308 SW, 2019 ».')}
          <label for="f-msg">Quelques précisions <span class="optional">(facultatif)</span></label>
          <textarea id="f-msg" name="message" rows="3" placeholder="ex. ce que vous souhaitez, la teinte, la date idéale"></textarea>
          <div class="upload">
            <input id="f-files" name="attachment" type="file" accept="image/*,.pdf" multiple data-max-mb="10" aria-describedby="hint-files">
            <label for="f-files">${ICONS.photo}<span><strong data-files-label>Ajouter des photos</strong><small id="hint-files">Du véhicule, de l’élément à traiter… (facultatif)</small></span></label>
          </div>
        </fieldset>
        <fieldset class="booking__step">
          ${step(3, 'Vos coordonnées')}
          <div class="form__row form__row--2 form__row--pair">
            <div>${field('f-first', 'Prénom', '<input id="f-first" name="prenom" autocomplete="given-name" maxlength="60" required', 'Indiquez votre prénom.')}</div>
            <div>${field('f-last', 'Nom', '<input id="f-last" name="nom" autocomplete="family-name" maxlength="60" required', 'Indiquez votre nom.')}</div>
          </div>
          <div class="form__row form__row--2">
            <div>${field('f-phone', 'Téléphone', '<input id="f-phone" name="telephone" type="tel" autocomplete="tel" inputmode="tel" pattern="[0-9+\\(\\)\\.\\s\\-]{10,20}" required', 'Indiquez un numéro de téléphone, par exemple 06 12 34 56 78.')}</div>
            <div>${field('f-email', 'E-mail', '<input id="f-email" name="email" type="email" autocomplete="email" required', 'Indiquez une adresse e-mail valide, par exemple prenom.nom@exemple.fr.')}</div>
          </div>
          ${howHeardField(ctx, 'f-connu-autre')}
          <details class="gift-field quote-form__more" data-form-more>
            <summary><span class="gift-field__icon" aria-hidden="true"></span>Une date en tête, un code promo ou une carte ?</summary>
            <div class="gift-field__body">
              <div class="form__row form__row--2 form__row--pair">
                <div><label for="f-date">À partir du</label><input id="f-date" name="date_souhaitee" type="date"></div>
                <div><label for="f-slot">Moment</label><select id="f-slot" name="moment"><option value="">Indifférent</option><option>Matin (8 h – 12 h)</option><option>Après-midi (13 h – 17 h)</option></select></div>
              </div>
              <p class="form__hint">Atelier ouvert du lundi au vendredi. Ce n’est pas une réservation : nous vous confirmons le créneau.</p>
              <div class="referral" data-code-field>
                <label for="f-code">Code promo, parrainage, carte Premium ou carte cadeau</label>
                <div class="referral__row"><input id="f-code" name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="20" placeholder="ex. JEAN-7K2QX, PREMIUM-…"><button class="btn btn--ghost" type="button" data-code-check>Vérifier</button></div>
                <p class="form__hint">Un seul code de remise par demande ; une carte cadeau se déduit à l’atelier. La remise est appliquée à votre devis si le code est valable le jour où vous envoyez la demande.</p>
                <p class="referral__status" data-code-status aria-live="polite"></p>
                <p class="referral__deadline" data-code-deadline hidden></p>
              </div>
            </div>
          </details>
        </fieldset>
        <div class="visually-hidden" aria-hidden="true"><label for="f-piege">Laissez ce champ vide</label><input type="text" id="f-piege" name="${formsubmit ? '_honey' : '_gotcha'}" tabindex="-1" autocomplete="off"></div>
        ${formsubmit ? '<input type="hidden" name="_subject" value="Nouvelle demande de devis"><input type="hidden" name="_template" value="table">' : ''}
        <div class="quote-form__send">
          <button class="btn btn--primary btn--lg" type="submit">Envoyer ma demande</button>
          <p class="form__hint">Vos informations servent uniquement à répondre à votre demande : <a href="/mentions-legales/#confidentialite">confidentialité</a>.</p>
          <p class="form__status" role="status" aria-live="polite" data-form-status></p>
        </div>
      </form>
      <div class="quote-done" data-quote-done tabindex="-1" hidden>
        <span class="quote-done__mark" aria-hidden="true"><svg viewBox="0 0 24 24" width="30" height="30"><path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="m5 12.5 4.6 4.5L19 7.5"/></svg></span>
        <h2>${esc(c.thanks.h1)}</h2>
        <p data-done-mail hidden>Un e-mail de confirmation vient de partir vers <b data-done-address></b>. S’il n’arrive pas, regardez dans les indésirables.</p>
        <ol class="quote-done__steps">
          <li><b>Nous étudions votre demande</b><span>Vos photos et vos précisions servent à calculer le prix juste.</span></li>
          <li><b>Vous recevez votre devis détaillé</b><span>Sous 48\u00a0h ouvrées, par e-mail ou par téléphone.</span></li>
          <li><b>Vous choisissez votre date</b><span>Rien n’est réservé tant que vous n’avez pas dit oui.</span></li>
        </ol>
        <div class="ctas">${b.whatsapp ? `<a class="btn btn--ghost" href="${esc(whatsappHref(b, 'Bonjour, je viens d’envoyer une demande de devis sur le site. Voici des photos : '))}" rel="noopener" target="_blank">Envoyer d’autres photos</a>` : ''}<a class="btn btn--ghost" href="/realisations/">Voir nos réalisations</a></div>
      </div>
      <div class="contact-card">
        <h2>L’atelier</h2>
        <p>${esc(b.name)}, ${esc(b.address?.city || '')} (${esc(b.departmentCode)})</p>
        ${contactLines(b)}
        ${socialLinks(b, 'social')}
      </div>
    </div>
  </section>
  ${visitBlock(ctx, { title: 'Venir à l’atelier', quiet: true })}`;
  return page(ctx, { title: c.seo.title, description: c.seo.description, path: '/contact/', bodyClass: 'page-contact', bar: false, extra: ld(localBusiness(ctx)) }, body);
}

// ------------------------------------------------------------------------- legal
export function legalPage(ctx) {
  const { legalPage: l, business: b } = ctx;
  const todo = (v, label) => (v ? esc(v) : `<span class="todo">${esc(label)} à compléter</span>`);
  const body = `
  <section class="section page-intro">
    <div class="container container--narrow prose">
      <h1>Mentions légales</h1>
      <h2>Éditeur du site</h2>
      <p><strong>${esc(b.name)}</strong>${b.legalName ? `, nom commercial de ${esc(b.legalName)}` : ''}<br>${b.legalForm ? `${esc(b.legalForm)}<br>` : ''}${todo(addressLine(b), 'Adresse du siège')}<br>SIRET : ${todo(b.siret, 'SIRET')}<br>${esc(vatNote)}<br>Téléphone : ${todo(b.phone, 'Téléphone')}<br>E-mail : ${todo(b.email, 'E-mail')}</p>
      <p>Directeur de la publication : ${todo(l.publisher, 'Nom')}</p>
      <h2>Hébergement</h2>
      <p>${todo(l.host?.name, 'Hébergeur')}<br>${todo(l.host?.address, 'Adresse de l’hébergeur')}</p>
      <h2>Propriété intellectuelle</h2>
      <p>Les textes, visuels et le logo de ${esc(b.name)} sont protégés. Les marques et logos des fabricants cités (films, outillage, produits) ainsi que les marques et modèles de véhicules apparaissant sur le site appartiennent à leurs propriétaires respectifs ; la présence d’un véhicule n’implique aucun partenariat avec son constructeur.</p>
      ${(ctx.credits || []).length ? `<p>Modèles 3D utilisés sur le site :</p><ul>${ctx.credits.map((c) => `<li>${c.url ? `<a href="${esc(c.url)}" rel="noopener">${esc(c.text)}</a>` : esc(c.text)}</li>`).join('')}</ul>` : ''}
      <h2>Tarifs</h2>
      <p>Les prix affichés sur le site et dans les simulateurs sont indicatifs et confirmés par un devis après examen du véhicule. Les rendus 3D sont des simulations : ils ne valent ni mesure ni garantie de résultat.</p>
      <h2>Médiation de la consommation</h2>
      <p>En cas de litige, adressez d’abord une réclamation écrite à l’atelier${b.email ? ` (${esc(b.email)})` : ''} : la plupart des difficultés se règlent ainsi. Si la réclamation n’aboutit pas, vous pouvez recourir gratuitement à un médiateur de la consommation (articles L611-1 et suivants du Code de la consommation), dans l’année qui suit votre réclamation écrite.</p>
      ${l.mediator ? `<p>Médiateur de l’atelier : <strong>${esc(l.mediator.name)}</strong>${l.mediator.address ? `, ${esc(l.mediator.address)}` : ''}${l.mediator.url ? `, saisine en ligne : <a href="${esc(l.mediator.url)}" rel="noopener">${esc(l.mediator.url.replace(/^https?:\/\//, '').replace(/\/$/, ''))}</a>` : ''}.</p>` : ''}
      <h2 id="confidentialite">Données personnelles</h2>
      <p><strong>Responsable du traitement :</strong> ${esc(b.owner || b.name)}, ${esc(b.name)}${b.email ? `, ${esc(b.email)}` : ''}.</p>
      <p><strong>Données et finalité :</strong> les informations saisies dans le formulaire (identité, coordonnées, véhicule, prestation, message et éventuelles photos) servent uniquement à répondre à votre demande de devis ou de rendez-vous et à son suivi. Elles ne sont ni vendues ni cédées. N’envoyez que les photos utiles à la demande (inutile, par exemple, de joindre une carte grise complète).</p>
      ${ctx.scenes?.photo?.on ? `<p><strong>Essai d’une teinte sur votre photo${ctx.scenes.photo.camera.on ? ' ou avec la caméra' : ''} :</strong> tout se passe sur votre appareil. La photo choisie${ctx.scenes.photo.camera.on ? ' et l’image de la caméra ne nous sont pas envoyées ; la caméra ne s’allume qu’à votre demande et son image n’est pas enregistrée' : ' ne nous est pas envoyée'}. Si vous touchez « ${esc(ctx.scenes.photo.photo.send)} », l’image obtenue est gardée par votre navigateur pour être jointe au formulaire de devis, où vous pouvez la retirer. Elle ne nous parvient que si vous envoyez ce formulaire, puis elle est effacée du navigateur. Sans envoi, elle n’est plus reprise après une heure.</p>` : ''}
      <p><strong>Base légale :</strong> les mesures précontractuelles prises à votre demande (article 6.1.b du RGPD).</p>
      <p><strong>Fichier clients :</strong> vos demandes de devis et vos réservations en ligne sont aussi enregistrées dans le fichier clients de l’atelier (hébergé par Cloudflare), réservé à l’atelier, pour le suivi de vos demandes et de vos rendez-vous. Une fiche sans nouveau contact pendant 3 ans est effacée automatiquement.</p>
      <p><strong>Destinataires :</strong> l’atelier${ctx.booking?.bookingRules?.api ? ' et ses prestataires techniques, chacun pour sa part. Le formulaire de devis est transmis au serveur du site (hébergé par Cloudflare), qui envoie votre demande par e-mail à l’atelier et vous en adresse un accusé de réception. Les e-mails du site (accusé de réception d’une demande, confirmation et rappel d’un rendez-vous) passent par le service d’envoi Resend (Resend, Inc.), prestataire établi hors de l’Union européenne, qui ne les utilise pas à d’autres fins. Un rendez-vous pris en ligne est inscrit dans l’agenda Google de l’atelier (Google Ireland Ltd) avec votre nom, vos coordonnées, votre véhicule et votre message. Le paiement en ligne se fait chez Stripe (Stripe Payments Europe, Ltd), qui reçoit vos coordonnées, le détail du rendez-vous et vos données bancaires ; l’atelier n’a jamais accès à ces dernières.' : b.formEndpoint && /formsubmit\.co/.test(b.formEndpoint) ? ' uniquement. Le formulaire est acheminé par le service FormSubmit (formsubmit.co), prestataire établi hors de l’Union européenne, qui transmet votre demande par e-mail à l’atelier sans la publier.' : ' uniquement.'}</p>
      ${b.google?.placeId && b.google?.mapsApiKey ? '<p>Les avis Google affichés sur le site sont chargés depuis Google Maps Platform (Google Ireland Ltd) au moment de la visite ; Google reçoit alors l’adresse IP du visiteur.</p>' : ''}
      ${b.liveMap !== false && b.geo ? '<p>La carte interactive de la page « L’atelier » est chargée depuis OpenStreetMap (OpenStreetMap Foundation, Royaume-Uni) quand elle s’affiche ; ce service reçoit alors l’adresse IP du visiteur.</p>' : ''}
      ${ctx.booking?.bookingRules?.api ? '<p><strong>Lettre d’information :</strong> si vous vous y inscrivez (page « Actualités »), votre adresse e-mail est enregistrée dans le fichier clients de l’atelier, une fois l’inscription confirmée par le lien de l’e-mail reçu, pour vous envoyer les nouveautés et les offres de l’atelier (base légale : votre consentement, article 6.1.a du RGPD). Chaque lettre comporte un lien pour vous désinscrire en un clic ; sans confirmation, l’adresse est effacée sous 7 jours.</p>' : ''}
      ${b.instagramFeed?.feedUrl ? '<p>Les dernières publications Instagram sont chargées depuis le service de flux qui les met à disposition ; ce service reçoit alors l’adresse IP du visiteur.</p>' : ''}
      <p><strong>Durée de conservation :</strong> ${l.retention ? esc(l.retention) : 'le temps nécessaire pour répondre à votre demande et en assurer le suivi'}.</p>
      <p><strong>Votre voiture :</strong> si vous l’indiquez pour voir ses prix, elle est gardée dans votre navigateur pendant 90 jours. Elle n’est pas envoyée tant que vous ne validez pas un formulaire ou n’ouvrez pas le message WhatsApp préparé pour vous, où son nom est écrit. « L’oublier » l’efface. La teinte choisie sur le site est gardée le temps de la visite et proposée dans le message du formulaire.</p>
      <p><strong>Vos droits :</strong> vous pouvez demander l’accès à vos données, leur rectification, leur effacement, la limitation du traitement, vous y opposer ou demander leur portabilité en écrivant${b.email ? ` à ${esc(b.email)}` : ' à l’atelier'}. Si vous estimez que vos droits ne sont pas respectés, vous pouvez adresser une réclamation à la CNIL (<a href="https://www.cnil.fr" rel="noopener">cnil.fr</a>).</p>
      ${b.stats?.endpoint ? `<h3>Mesure d’audience</h3>
      <p>Le site compte ses visites <strong>sans cookie</strong> et sans rien enregistrer sur votre appareil. À chaque page vue, il transmet à son serveur (hébergé par Cloudflare) l’adresse de la page, le nom du site d’où vous arrivez, le type d’écran (téléphone ou ordinateur) et, le cas échéant, l’action effectuée (appel, demande de devis, simulateur…) ; avec une demande de devis ou une réservation, il compte aussi vos réponses à « Comment nous avez-vous connus ? ». Ni votre adresse IP ni aucun identifiant ne sont conservés : ces données servent uniquement à établir des statistiques de fréquentation, sont réservées à l’atelier et effacées au bout de 25 mois (base légale : l’intérêt légitime de l’atelier à connaître la fréquentation de son site, article 6.1.f du RGPD).${b.stats.cloudflareToken ? ' Le service Cloudflare Web Analytics (Cloudflare, Inc.) mesure aussi, sans cookie, la fréquentation et la vitesse d’affichage des pages ; il reçoit pour cela l’adresse IP du visiteur, sans l’utiliser pour le suivre.' : ''}</p>
      <p data-stats-optout><a href="?stats=off#confidentialite">Ne plus compter mes visites sur cet appareil</a></p>` : ''}
      ${adsOn(b) ? `<h3>Cookies publicitaires</h3>
      <p>Si vous les acceptez dans le bandeau « Cookies », le site charge ${[b.ads.metaPixelId && 'le pixel Meta (Meta Platforms Ireland Ltd)', b.ads.googleAdsId && 'la balise Google Ads (Google Ireland Ltd)'].filter(Boolean).join(' et ')}. ${b.ads.metaPixelId && b.ads.googleAdsId ? 'Ces services déposent des cookies et reçoivent' : 'Ce service dépose des cookies et reçoit'} l’adresse de la page, votre adresse IP et les actions effectuées (appel, demande de devis, rendez-vous ou carte cadeau réglés, avec leur montant), pour mesurer l’efficacité des publicités de l’atelier et les montrer à des personnes susceptibles d’être intéressées. Aucune coordonnée saisie dans les formulaires ne ${b.ads.metaPixelId && b.ads.googleAdsId ? 'leur' : 'lui'} est transmise. Sans votre accord, rien n’est chargé (base légale : votre consentement, article 6.1.a du RGPD). Votre choix est conservé 6 mois sur cet appareil ; vous pouvez le changer à tout moment avec « Gérer les cookies », en bas de chaque page.</p>` : '<p>Ce site n’utilise aucun cookie publicitaire.</p>'}
      <p>Les polices de caractères sont hébergées sur le site lui-même.</p>
    </div>
  </section>`;
  return page(ctx, { title: l.seo.title, description: l.seo.description, path: '/mentions-legales/', bodyClass: 'page-legal' }, body);
}

// ------------------------------------------------------------------------- atelier (local page)
/**
 * The interactive map of the workshop (16 December 2026): OpenStreetMap's own embed, loaded when
 * scrolled to (loading="lazy"), beside the drawn access plan. OpenStreetMap receives the visitor's
 * IP address when it loads (said in the privacy notice); the CSP allows this one frame
 * (scripts/security.mjs). content/site.js `liveMap: false` takes it away.
 */
function liveMap(ctx) {
  const b = ctx.business;
  if (b.liveMap === false || !b.geo) return '';
  const { lat, lng } = b.geo;
  const f = (n) => n.toFixed(5);
  const bbox = [lng - 0.011, lat - 0.0055, lng + 0.011, lat + 0.0055].map(f).join(',');
  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${f(lat)},${f(lng)}`;
  const big = `https://www.openstreetmap.org/?mlat=${f(lat)}&mlon=${f(lng)}#map=17/${f(lat)}/${f(lng)}`;
  return `<section class="section section--tight live-map" aria-labelledby="carte-title">
  <div class="container">
    <h2 id="carte-title">Carte interactive</h2>
    <p>Zoomez et déplacez la carte pour situer l’atelier, ${esc(b.address?.street || '')}, dans la zone d’activités de l’Étang Vignon.</p>
    <div class="live-map__frame"><iframe src="${esc(src)}" title="Carte OpenStreetMap : ${esc(b.name)}, ${esc(b.address?.street || '')} à ${esc(b.address?.city || '')}" width="1200" height="420" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe></div>
    <p class="live-map__links"><a href="${esc(big)}" rel="noopener" target="_blank">Agrandir la carte</a> · Carte © contributeurs <a href="https://www.openstreetmap.org/copyright" rel="noopener" target="_blank">OpenStreetMap</a></p>
  </div>
</section>`;
}

export function atelierPage(ctx) {
  const { atelierPage: a, business: b, services } = ctx;
  const body = `
  ${photoHead(ctx, a.photo, {
    top: `<nav class="breadcrumb" aria-label="Fil d’Ariane"><ol><li><a href="/">Accueil</a></li><li aria-current="page">L’atelier</li></ol></nav>
      <p class="kicker"><span>${esc(a.kicker)} · ${esc(b.address?.city || '')} (${esc(b.address?.postalCode || '')})</span></p>
      <h1>${esc(a.h1)}</h1>
      <p class="guide__key">${keyLine(`À ${fromTours.km}\u00a0km`, 'du centre de Tours')}</p>`,
    note: a.photo.note,
    intro: `<p class="lead">${esc(a.intro)}</p>`,
  })}
  ${visitBlock(ctx, { title: 'Adresse, horaires et itinéraire', id: 'acces', front: false })}
  ${liveMap(ctx)}
  <section class="section section--paper">
    <div class="container container--narrow prose">
      <h2>Venir depuis Tours et la Touraine</h2>
      <p>${esc(a.access)}</p>
      ${(b.nearby || []).length ? `<p>Nos clients viennent notamment de ${esc(b.nearby.slice(0, -1).join(', '))} et ${esc(b.nearby[b.nearby.length - 1])}.</p>` : ''}
    </div>
  </section>
  <section class="section" aria-labelledby="atelier-services">
    <div class="container">
      <h2 id="atelier-services">Ce que nous faisons à l’atelier</h2>
      <ul class="related__list">${services.map((s) => `<li><a href="/${s.slug}/"><strong>${esc(s.name)}</strong><span>${esc(s.tagline || s.short)}</span></a></li>`).join('')}</ul>
    </div>
  </section>
  ${partnersBlock(ctx)}
  ${reviewsBlock(ctx)}
  ${faqBlock(a.faq, 'Questions pratiques')}
  ${ctaBand(ctx)}`;
  return page(
    ctx,
    {
      title: a.seo.title,
      description: a.seo.description,
      path: '/atelier-vouvray/',
      image: ctx.ogIds?.has(a.photo.id) ? `${RP}${a.photo.id}-og.jpg` : '/stills/hero-1600.jpg',
      bodyClass: 'page-atelier',
      bar: { route: true },
      extra: [ld(localBusiness(ctx)), ld(faqLd(a.faq)), ld(breadcrumbLd(b, [{ name: 'Accueil', path: '/' }, { name: 'L’atelier', path: '/atelier-vouvray/' }]))].join('\n'),
    },
    body
  );
}

// ------------------------------------------------------------------------- prices (29 December 2026)
/**
 * /tarifs/: every price of the workshop on one page (content/tarifs.js): the board of the first
 * screen, one block per service, what is priced on quote, three complete examples, the deposit.
 */
export function tarifsPage(ctx) {
  const { business: b, services } = ctx;
  const online = !!ctx.booking?.bookingRules?.api;
  const T = tarifs;
  const figure = (p) => (p == null ? '<span class="tarif__quote">Sur devis</span>' : Array.isArray(p) ? `${eur(p[0]).replace(/\u00a0€$/, '')} à ${eur(p[1])}` : eur(p));
  const photoOf = (x) => {
    if (x.service) return services.find((s) => s.slug === x.service)?.cardPhoto;
    return (ctx.landings || []).find((l) => l.slug === x.job)?.photo;
  };
  const button = (x, cls) => (x && (!x.online || online) ? `<a class="btn ${cls}" href="${esc(x.href)}"${x.href.includes('#') && x.href.startsWith('#') ? ' data-scroll' : ''}>${esc(x.label)}</a>` : '');
  const block = (x) => {
    const pic = photoOf(x);
    return `<section class="section tarif" id="${esc(x.id)}" aria-labelledby="${esc(x.id)}-title">
    <div class="container tarif__grid">
      <div class="tarif__head">
        ${pic ? `<div class="tarif__photo">${realOr(ctx, pic, () => '', { alt: '', sizes: '(min-width: 900px) 420px, 96px' })}</div>` : ''}
        <h2 id="${esc(x.id)}-title">${rich(x.title)}</h2>
        <p>${esc(x.text)}</p>
      </div>
      <div class="tarif__body">
        ${x.models ? modelsTable() : `<table class="price-table tarif__table${x.head.length > 2 ? ' tarif__table--two' : ''}">
          <caption>${esc(x.caption)}</caption>
          <thead><tr>${x.head.map((h, i) => `<th scope="col"${i ? ' class="num"' : ''}>${esc(h)}</th>`).join('')}</tr></thead>
          <tbody>${x.rows.map((r) => `<tr><th scope="row">${inline(r.name)}${r.small ? `<small>${esc(r.small)}</small>` : ''}</th>${r.prices.map((p) => `<td class="num">${figure(p)}</td>`).join('')}</tr>`).join('')}</tbody>
        </table>`}
        ${x.more ? `<ul class="tarif__more">${x.more.map(([n, p]) => `<li><span>${esc(n)}</span> <strong>${esc(p)}</strong></li>`).join('')}</ul>` : ''}
        ${x.note ? `<p class="price-note">${esc(x.note)}</p>` : ''}
        <div class="ctas">${button(x.main, 'btn--primary')}${button(x.page, 'btn--ghost')}</div>
      </div>
    </div>
  </section>`;
  };
  const body = `
  <section class="section page-intro tarifs-top">
    <div class="container tarifs-top__grid">
      <div class="tarifs-top__text">
        <nav class="breadcrumb" aria-label="Fil d’Ariane"><ol><li><a href="/">Accueil</a></li><li aria-current="page">Tarifs</li></ol></nav>
        <h1>${rich(T.h1)}</h1>
        <p class="lead">${esc(T.lead)}</p>
        <div class="ctas tarifs-top__ctas">${online ? '<a class="btn btn--primary" href="/reservation/">Prendre RDV</a>' : ''}<a class="btn ${online ? 'btn--ghost' : 'btn--primary'}" href="/contact/">Demander un devis</a></div>
      </div>
      <ul class="board" aria-label="Les prix en bref">${T.board
        .map((r) => `<li><a href="#${esc(r.to)}" data-scroll${r.car ? ' data-voiture-open' : ''}><span class="board__name">${esc(r.name)}</span><span class="board__price">${r.car ? carPrice(r.car, r.price) : esc(r.price)}</span><span class="board__time">${r.car ? `<span class="mot" data-voiture>selon votre voiture</span><span class="sans-devis"> · ${esc(r.time)}</span>` : esc(r.time)}</span></a></li>`)
        .join('')}</ul>
    </div>
  </section>
  ${pageToc(T)}
  ${T.blocks.map(block).join('\n  ')}
  <section class="section section--paper" id="sur-devis" aria-labelledby="sur-devis-title">
    <div class="container">
      <div class="section-head"><h2 id="sur-devis-title">${rich(T.onQuote.title)}</h2><p class="lead">${esc(T.onQuote.text)}</p></div>
      <ul class="quote-cards">${T.onQuote.items
        .map((x) => `<li><h3><a href="${esc(x.href)}">${esc(x.name)}</a></h3><p><span class="quote-cards__label">Ce qui fait le prix</span> ${esc(x.why)}</p><a class="quote-cards__cta" href="/contact/?prestation=${esc(x.quote)}">Demander un devis<span class="visually-hidden"> : ${esc(x.name)}</span> <span aria-hidden="true">→</span></a></li>`)
        .join('')}</ul>
      ${b.whatsapp && b.whatsappBar !== false ? `<p class="quote-cards__chat"><a class="btn btn--ghost" href="${esc(whatsappHref(b, 'Bonjour, voici ma voiture en photo, pour un devis : '))}" rel="noopener" target="_blank">${ICONS.whatsapp} Envoyer une photo</a></p>` : ''}
    </div>
  </section>
  <section class="section" aria-labelledby="exemples-title">
    <div class="container">
      <div class="section-head"><h2 id="exemples-title">${rich(T.examples.title)}</h2><p class="lead">${esc(T.examples.text)}</p></div>
      <ul class="examples">${T.examples.items
        .map((x) => `<li><p class="examples__car">${esc(x.label)}</p><p class="examples__what">${esc(x.what)}</p><p class="examples__total">${eur(x.total)}</p>${x.lines.length > 1 ? `<p class="examples__sum">${x.lines.map(eur).join(' + ')}</p>` : ''}<p class="examples__time">Un rendez-vous de ${esc(x.time)}, ${eur(x.deposit)} d’acompte</p></li>`)
        .join('')}</ul>
    </div>
  </section>
  <section class="section section--paper" id="reserver" aria-labelledby="reserver-title">
    <div class="container container--narrow">
      <h2 id="reserver-title">${rich(T.rules.title)}</h2>
      <dl class="rules">${T.rules.items.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${inline(v)}</dd></div>`).join('')}</dl>
    </div>
  </section>
  ${reviewsBand(ctx)}
  ${faqBlock(T.faq, 'Questions sur les prix')}
  ${ctaBand(ctx)}`;
  return page(
    ctx,
    {
      title: T.seo.title,
      description: T.seo.description,
      path: T.path,
      bodyClass: 'page-tarifs',
      bar: { book: true },
      extra: [ld(localBusiness(ctx)), ld(faqLd(T.faq)), ld(breadcrumbLd(b, [{ name: 'Accueil', path: '/' }, { name: 'Tarifs', path: T.path }]))].join('\n'),
    },
    body
  );
}

// ------------------------------------------------------------------------- news (16 December 2026)
/**
 * /actualites/: the news of the workshop (content/news.js), its latest jobs and guides, and the
 * sign-up form of the lettre d'information (booking/worker.js /api/lettre: double opt-in).
 */
export function newsPage(ctx) {
  const { newsPage: n, news, business: b } = ctx;
  const today = new Date().toISOString().slice(0, 10);
  const items = news.filter((x) => !x.until || x.until >= today);
  const api = ctx.booking?.bookingRules?.api;
  // (content/realisations.js lists the jobs newest first)
  const works = (ctx.realisations || []).slice(0, 3);
  const guides = [...(ctx.guides || [])].filter((g) => g.updated).sort((a, c) => c.updated.localeCompare(a.updated)).slice(0, 4);
  const body = `
  <section class="section page-intro">
    <div class="container container--narrow">
      <nav class="breadcrumb" aria-label="Fil d’Ariane"><ol><li><a href="/">Accueil</a></li><li aria-current="page">Actualités</li></ol></nav>
      <h1>${esc(n.h1)}</h1>
      <p class="lead">${esc(n.intro)}</p>
      ${api ? '<p><a class="btn btn--ghost btn--sm" href="#lettre">Recevoir la lettre d’information</a></p>' : ''}
    </div>
  </section>
  <section class="section section--tight" aria-label="Les nouvelles">
    <div class="container container--narrow">
      <ol class="news-list">${items
        .map(
          (x) => `<li><article class="news-item reveal-up">
        <p class="news-item__date"><time datetime="${x.date}">${frDate(x.date)}</time></p>
        <h2>${esc(x.title)}</h2>
        <p>${esc(x.text)}</p>
        ${x.href ? `<p><a class="news-item__more" href="${esc(x.href)}">${esc(x.cta || 'En savoir plus')} <span aria-hidden="true">→</span></a></p>` : ''}
      </article></li>`
        )
        .join('')}</ol>
    </div>
  </section>
  ${works.length ? `<section class="section works-block" aria-labelledby="news-works">
  <div class="container">
    <div class="section-head"><h2 id="news-works">Les derniers chantiers</h2></div>
    ${worksList(ctx, works, { story: false })}
    <p><a class="btn btn--ghost" href="/realisations/">Voir toutes les réalisations</a></p>
  </div>
</section>` : ''}
  ${guides.length ? `<section class="section section--tight" aria-labelledby="news-guides">
    <div class="container container--narrow">
      <h2 id="news-guides">Guides mis à jour</h2>
      <ul class="news-guides">${guides.map((g) => `<li><a href="/guides/${g.slug}/">${esc(g.title)}</a> <span>mis à jour le ${frDate(g.updated)}</span></li>`).join('')}</ul>
      <p><a class="btn btn--ghost" href="/guides/">Tous les guides</a></p>
    </div>
  </section>` : ''}
  ${api ? `<section class="section section--paper newsletter" id="lettre" aria-labelledby="lettre-title">
    <div class="container container--narrow">
      <h2 id="lettre-title">Lettre d’information</h2>
      <p>Les nouveautés de l’atelier, ses offres et ses dates de fermeture, par e-mail. Quelques lettres par an, pas plus.</p>
      <form class="form newsletter__form" action="${esc(api)}/api/lettre" method="post">
        <label for="lettre-email">Votre adresse e-mail</label>
        <div class="newsletter__row"><input id="lettre-email" name="email" type="email" autocomplete="email" inputmode="email" required maxlength="120" placeholder="prenom.nom@exemple.fr"><button class="btn btn--primary" type="submit">M’inscrire</button></div>
        <div class="visually-hidden" aria-hidden="true"><label for="lettre-piege">Laissez ce champ vide</label><input type="text" id="lettre-piege" name="_gotcha" tabindex="-1" autocomplete="off"></div>
        <p class="form__hint">Un e-mail vous demande de confirmer votre inscription. Chaque lettre comporte un lien pour vous désinscrire en un clic. Votre adresse ne sert qu’à cela (voir <a href="/mentions-legales/#confidentialite">confidentialité</a>).</p>
      </form>
    </div>
  </section>` : ''}
  ${ctaBand(ctx)}`;
  return page(
    ctx,
    {
      title: n.seo.title,
      description: n.seo.description,
      path: '/actualites/',
      bodyClass: 'page-news',
      extra: ld(breadcrumbLd(b, [{ name: 'Accueil', path: '/' }, { name: 'Actualités', path: '/actualites/' }])),
    },
    body
  );
}

// ------------------------------------------------------------------------- guides
const frDate = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).replace(/^1 /, '1er ');

export function guidesIndexPage(ctx) {
  const { guidesPage: g, guides, business: b } = ctx;
  const large = largeCards(guides.length);
  const body = `
  <section class="section page-intro">
    <div class="container">
      <nav class="breadcrumb" aria-label="Fil d’Ariane"><ol><li><a href="/">Accueil</a></li><li aria-current="page">Guides</li></ol></nav>
      <h1>${esc(g.h1)}</h1>
      <p class="lead">${esc(g.intro)}</p>
    </div>
  </section>
  <section class="section section--tight">
    <div class="container">
      <ul class="guide-grid">${guides
        .map(
          // the first card's picture is the page's main one: loaded at once, first
          (x, i) => `<li class="guide-card reveal-up${large(i) && ` ${large(i)}`}"><a href="/guides/${x.slug}/">
          <div class="guide-card__media">${((sizes) => realOr(ctx, x.photo, () => still(x.still, '', { sizes, eager: i === 0 }), { alt: '', sizes, eager: i === 0 }))(large(i) ? LARGE : '(min-width: 1040px) 33vw, (min-width: 700px) 50vw, 100vw')}</div>
          <div class="guide-card__body"><p class="kicker">${esc(x.kicker)}</p><h2>${esc(x.title)}</h2><p>${esc(x.summary || x.seo.description)}</p><span class="service-card__more">Lire <span aria-hidden="true">→</span></span></div>
        </a></li>`
        )
        .join('')}</ul>
    </div>
  </section>
  ${ctaBand(ctx)}`;
  return page(
    ctx,
    {
      title: g.seo.title,
      description: g.seo.description,
      path: '/guides/',
      bodyClass: 'page-guides',
      extra: ld(breadcrumbLd(b, [{ name: 'Accueil', path: '/' }, { name: 'Guides', path: '/guides/' }])),
    },
    body
  );
}

/** the service's pitch under a guide; with several wordings, each guide of the service its own */
function pitchFor(ctx, service, guide) {
  const p = service.simPitch;
  if (!Array.isArray(p)) return p;
  const i = (ctx.guides || []).filter((g) => g.service === service.slug).findIndex((g) => g.slug === guide.slug);
  return p[Math.max(0, i) % p.length];
}

/** share image of a guide: its photo's share card, else the 3D still */
const guideImage = (ctx, x) => (x.photo && ctx.ogIds?.has(x.photo.id) ? `${RP}${x.photo.id}-og.jpg` : `/stills/${x.still}-1600.jpg`);

export function guidePage(ctx, x) {
  const { business: b, services, guides } = ctx;
  const service = services.find((s) => s.slug === x.service);
  const others = guides.filter((o) => o.slug !== x.slug);
  const cle = ctx.guideKeys?.[x.slug]; // the short answer (content/guides-cles.js)
  // text with [links](/path/) and *emphasis*; an optional short table (caption, head, rows)
  // French spacing: a no-break space before ; : ! ? and inside « », so that no line starts with one
  const txt = (t) => inline(String(t).replace(/ ([;:!?»])/g, '\u00a0$1').replace(/« /g, '«\u00a0'));
  const table = (t) =>
    t ? `<div class="table-wrap"><table class="price-table">${t.caption ? `<caption><span>${txt(t.caption)}</span></caption>` : ''}<thead><tr>${t.head.map((h) => (h ? `<th scope="col">${txt(h)}</th>` : '<td></td>')).join('')}</tr></thead><tbody>${t.rows.map((r) => `<tr><th scope="row">${txt(r[0])}</th>${r.slice(1).map((c) => `<td>${txt(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '';
  // an id per heading (« Le principe : la fibre optique » -> « le-principe-la-fibre-optique »), so a
  // long guide opens on a table of contents whose links jump to each section
  const anchor = (h, i) =>
    h.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `partie-${i + 1}`;
  const ids = x.sections.map((sec, i) => anchor(sec.h2, i));
  ids.forEach((id, i) => { if (ids.indexOf(id) !== i) ids[i] = `${id}-${i + 1}`; });
  const toc =
    x.sections.length >= 5
      ? `<nav class="guide__brief guide__toc" aria-labelledby="guide-toc"><p class="guide__brief-title" id="guide-toc">Au sommaire</p><ol>${x.sections.map((sec, i) => `<li><a href="#${ids[i]}">${esc(sec.h2)}</a></li>`).join('')}${x.sources ? '<li><a href="#sources-officielles">Sources officielles</a></li>' : ''}${x.faq?.length ? '<li><a href="#faq-title">Questions fréquentes</a></li>' : ''}</ol></nav>`
      : '';
  // the official pages a guide relies on ({ list: [{ label, by, url }], note }), after its text
  const sources = x.sources
    ? `<section class="guide__sources" aria-labelledby="sources-officielles"><h2 id="sources-officielles">Sources officielles</h2><ul>${x.sources.list.map((o) => `<li><a href="${esc(o.url)}" rel="noopener" target="_blank">${esc(o.label)}</a> <span>${esc(o.by)}</span></li>`).join('')}</ul>${x.sources.note ? `<p>${esc(x.sources.note)}</p>` : ''}</section>`
    : '';
  const section = (sec, i) =>
    `<h2 id="${ids[i]}">${esc(sec.h2)}</h2>${(sec.p || []).map((t) => `<p>${txt(t)}</p>`).join('')}${sec.list ? `<ul>${sec.list.map((t) => `<li>${txt(t)}</li>`).join('')}</ul>` : ''}${table(sec.table)}${sec.models ? modelsTable({ title: false }) : ''}`;
  const article = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: x.title,
    description: x.seo.description,
    image: abs(b, guideImage(ctx, x)),
    datePublished: x.published || x.updated,
    dateModified: x.updated,
    inLanguage: 'fr-FR',
    author: { '@type': 'Organization', name: b.name, url: abs(b, '/') },
    publisher: { '@id': abs(b, '/#entreprise') },
    mainEntityOfPage: abs(b, `/guides/${x.slug}/`),
    about: service ? { '@type': 'Service', name: service.name, url: abs(b, `/${service.slug}/`) } : undefined,
  };
  const body = `
  <article class="guide">
    <header class="guide__head" id="tete">
      <div class="guide__top">
        <nav class="breadcrumb" aria-label="Fil d’Ariane"><ol><li><a href="/">Accueil</a></li><li><a href="/guides/">Guides</a></li><li aria-current="page">${esc(x.title)}</li></ol></nav>
        <p class="kicker"><span>${esc(x.kicker)}</span></p>
        <h1>${txt(x.title).replace(' ce que ', ' ce\u00a0que ')}</h1>
        ${cle ? `<p class="guide__key">${keyLine(cle.key, cle.note, cle.zone)}</p>` : ''}
        ${cle?.go ? `<p class="guide__go"><a class="btn btn--primary" href="${cle.go[1]}">${esc(cle.go[0])}</a></p>` : ''}
      </div>
      <div class="guide__media">${guidePhoto(ctx, x, cle)}</div>
      <div class="guide__intro">
        <p class="lead">${esc(x.intro)}</p>
        <p class="guide__by">Publié par <a href="/atelier-vouvray/">l’atelier ${esc(b.name)}</a>, à ${esc(b.address?.city || '')}, près de Tours. Mis à jour le <time datetime="${x.updated}">${frDate(x.updated)}</time>.</p>
      </div>
    </header>
    <div class="section section--tight">
      <div class="container container--narrow prose">
        ${x.brief?.length ? `<aside class="guide__brief" aria-labelledby="guide-brief"><p class="guide__brief-title" id="guide-brief">En bref</p><ul>${x.brief.map((t) => `<li>${txt(t)}</li>`).join('')}</ul></aside>` : ''}
        ${toc}
        ${x.sections.map(section).join('\n        ')}
        ${sources}
        ${service ? `<div class="guide__cta"><p><strong><a href="/${esc(service.slug)}/">${esc(service.name)} près de Tours</a>, à l’atelier de ${esc(b.address?.city || '')}.</strong> ${SIMS.has(service.slug) ? esc(pitchFor(ctx, service, x) || 'Essayez le simulateur et obtenez votre tarif en direct.') : esc(`${service.tagline || service.name} : tarifs, déroulé et questions fréquentes sur la page de la prestation.`)}</p><div class="ctas">${SIMS.has(service.slug) ? `<a class="btn btn--primary" href="${service.slug === 'vitres-teintees' ? simulateur.path : `/${service.slug}/#simulateur`}">Ouvrir le simulateur</a>` : `<a class="btn btn--primary" href="/${service.slug}/">Voir la prestation</a>`}<a class="btn btn--ghost" href="/contact/?prestation=${service.slug}">Demander un devis</a></div></div>` : ''}
      </div>
    </div>
    ${x.faq?.length ? faqBlock(x.faq) : ''}
  </article>
  ${service ? realisationsBlock(ctx, { service: service.slug, title: `${service.shortName || service.name} : des réalisations de l’atelier` }) : ''}
  <section class="section related" aria-labelledby="more-guides">
    <div class="container">
      <h2 id="more-guides">Autres guides</h2>
      <ul class="related__list">${others.map((o) => `<li><a href="/guides/${o.slug}/"><strong>${esc(o.title)}</strong><span>${esc(o.kicker)}</span></a></li>`).join('')}</ul>
    </div>
  </section>
  ${ctaBand(ctx)}`;
  return page(
    ctx,
    {
      title: x.seo.title,
      description: x.seo.description,
      path: `/guides/${x.slug}/`,
      bar: barOf(brefOf(x.service)),
      image: guideImage(ctx, x),
      bodyClass: 'page-guide',
      extra: [
        ld(article),
        x.faq?.length ? ld(faqLd(x.faq)) : '',
        ld(breadcrumbLd(b, [{ name: 'Accueil', path: '/' }, { name: 'Guides', path: '/guides/' }, { name: x.title, path: `/guides/${x.slug}/` }])),
      ].join('\n'),
    },
    body
  );
}

// ------------------------------------------------------------------------- realisations
/** width and height of a picture of public/ (WebP, JPEG or PNG), read from its header; null when
 *  unknown. Written on <img> so that the page does not move while it loads. */
function imageSize(src) {
  try {
    const buf = fs.readFileSync(path.join(ROOT, 'public', src.replace(/^\//, '')));
    if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') {
      const kind = buf.toString('ascii', 12, 16);
      if (kind === 'VP8 ') return [buf.readUInt16LE(26) & 0x3fff, buf.readUInt16LE(28) & 0x3fff];
      if (kind === 'VP8L') {
        const b = buf.readUInt32LE(21);
        return [(b & 0x3fff) + 1, ((b >> 14) & 0x3fff) + 1];
      }
      if (kind === 'VP8X') return [buf.readUIntLE(24, 3) + 1, buf.readUIntLE(27, 3) + 1];
    }
    if (buf.readUInt32BE(0) === 0x89504e47) return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
    if (buf[0] === 0xff && buf[1] === 0xd8) {
      for (let i = 2; i < buf.length - 9; ) {
        if (buf[i] !== 0xff) return null;
        const m = buf[i + 1];
        if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return [buf.readUInt16BE(i + 7), buf.readUInt16BE(i + 5)];
        i += 2 + buf.readUInt16BE(i + 2);
      }
    }
  } catch {
    /* not found */
  }
  return null;
}
const sizeAttrs = (src) => {
  const wh = imageSize(src);
  return wh ? ` width="${wh[0]}" height="${wh[1]}"` : '';
};

/** before / after comparison of two real photos (same angle, same light) */
function beforeAfter(ba, caption = '') {
  return `<figure class="ba" data-ba>
      <div class="ba__frame" style="--pos:50%">
        <img class="ba__img" src="${esc(ba.after)}"${sizeAttrs(ba.after)} alt="Après : ${esc(ba.alt || '')}" loading="lazy" decoding="async">
        <img class="ba__img ba__before" src="${esc(ba.before)}"${sizeAttrs(ba.before)} alt="Avant : ${esc(ba.alt || '')}" loading="lazy" decoding="async">
        <span class="ba__tag ba__tag--before" aria-hidden="true">Avant</span><span class="ba__tag ba__tag--after" aria-hidden="true">Après</span>
        <span class="ba__handle" aria-hidden="true"></span>
        <input class="ba__range" type="range" min="0" max="100" value="50" aria-label="Comparer avant et après${ba.alt ? ` : ${esc(ba.alt)}` : ''}">
      </div>
      ${caption ? `<figcaption>${caption}</figcaption>` : ''}
    </figure>`;
}

/** one job: photos or a before / after, the car, the work, a link to ask for the same. The short
 * story (`text`) is only told on /realisations/: elsewhere the card stays short (no repeated copy) */
function realisationCard(ctx, r, { story = true, eager = false, sizes = '(min-width: 900px) 33vw, 100vw', cls = '' } = {}) {
  const s = ctx.services.find((x) => x.slug === r.service);
  const shots = r.photos || [];
  const media = r.beforeAfter
    ? beforeAfter(r.beforeAfter)
    : shots[0]
      ? `<div class="work__media">${photo({ ...shots[0], alt: shots[0].alt || r.vehicle }, { sizes, cls: 'work__img', eager })}${
          shots.length > 1
            ? `<div class="work__thumbs" role="group" aria-label="Autres photos">${shots
                .map(
                  (p, i) =>
                    `<a href="${RP}${p.id}-1280.webp" data-work-photo="${p.id}" data-alt="${esc(p.alt || r.vehicle)}" data-focus="${esc(p.focus || '')}"${i === 0 ? ' aria-current="true"' : ''}><img src="${RP}${p.id}-320.webp" alt="" width="96" height="128" loading="lazy" decoding="async"${p.focus ? ` style="object-position:${esc(p.focus)}"` : ''}><span class="visually-hidden">Photo ${i + 1}</span></a>`
                )
                .join('')}</div>`
            : ''
        }</div>`
      : '';
  return `<li class="work${cls && ` ${cls}`}" id="realisation-${esc(r.id)}" data-service="${esc(r.service)}">
      ${media}
      <div class="work__body">
        <p class="kicker">${esc(s?.shortName || s?.name || '')}${r.date ? ` · ${esc(r.date)}` : ''}</p>
        <h3>${r.slug ? `<a href="/realisations/${esc(r.slug)}/">${esc(r.vehicle)}</a>` : esc(r.vehicle)}</h3>
        ${r.finish ? `<p class="work__finish">${esc(r.finish)}</p>` : ''}
        ${story && r.text ? `<p>${esc(r.text)}</p>` : ''}
        <a class="work__cta" href="/contact/?prestation=${esc(r.service)}">Demander une prestation similaire&nbsp;<span aria-hidden="true">→</span></a>
      </div>
    </li>`;
}

/** which cards of a long list take two columns, so that its last row is full: `large-3` on three columns,
 *  `large-2` on two (main.css). The first one; if a second one is wanted, one near the middle, on the
 *  other side of its row */
function largeCards(n) {
  const three = (3 - (n % 3)) % 3;
  const middle = three === 2 ? 3 * Math.round(n / 6) : -1;
  return (i) => [(i === 0 && three) || i === middle ? 'large-3' : '', i === 0 && n % 2 ? 'large-2' : ''].filter(Boolean).join(' ');
}
/** the width of their photos */
const LARGE = '(min-width: 1040px) 440px, (min-width: 700px) 54vw, 100vw';

/** the cards of a few jobs. Three share a row on a wide screen; one or two would leave a hole in it:
 *  a single job is a wide card (photo on the left, text beside it), two jobs share the width
 *  (`works--one`, `works--two`, main.css) */
function worksList(ctx, jobs, opts = {}) {
  const wide = {
    1: { cls: ' works--one', sizes: '(min-width: 1300px) 720px, (min-width: 761px) 54vw, 100vw' },
    2: { cls: ' works--two', sizes: '(min-width: 1300px) 620px, (min-width: 761px) 46vw, 100vw' },
  }[jobs.length];
  return `<ul class="works${wide?.cls || ''}">${jobs.map((r) => realisationCard(ctx, r, { ...opts, sizes: wide?.sizes })).join('')}</ul>`;
}

/** latest jobs (all, or one service); nothing at all while there is none */
function realisationsBlock(ctx, { service = null, limit = 3, title = 'Nos dernières réalisations', exclude = null, first = null } = {}) {
  // `first`: a job shown before the others (a page illustrated by its photo)
  const all = (ctx.realisations || []).filter((r) => (!service || r.service === service) && r.id !== exclude);
  const list = [...all.filter((r) => r.id === first), ...all.filter((r) => r.id !== first)].slice(0, limit);
  if (!list.length) return '';
  return `<section class="section works-block" aria-labelledby="works-${service || 'all'}">
  <div class="container">
    <div class="section-head"><h2 id="works-${service || 'all'}">${esc(title)}</h2></div>
    ${worksList(ctx, list, { story: false })}
    <p><a class="btn btn--ghost" href="/realisations/">Voir toutes les réalisations</a></p>
  </div>
</section>`;
}

export function realisationsPage(ctx) {
  const p = ctx.realisationsPage;
  const b = ctx.business;
  const used = ctx.services.filter((s) => ctx.realisations.some((r) => r.service === s.slug));
  const large = largeCards(ctx.realisations.length);
  const body = `
  <section class="section page-intro">
    <div class="container">
      <nav class="breadcrumb" aria-label="Fil d’Ariane"><ol><li><a href="/">Accueil</a></li><li aria-current="page">Réalisations</li></ol></nav>
      <h1>${esc(p.h1)}</h1>
      <p class="lead">${esc(p.intro)}</p>
      ${used.length > 1 ? `<div class="works-filter" role="group" aria-label="Filtrer par prestation" data-works-filter><button type="button" aria-pressed="true" data-filter="">Toutes</button>${used.map((s) => `<button type="button" aria-pressed="false" data-filter="${s.slug}">${esc(s.shortName || s.name)}</button>`).join('')}</div>` : ''}
      <h2 class="visually-hidden">Véhicules passés par l’atelier</h2>
      <ul class="works works--page" data-works>${ctx.realisations.map((r, i) => realisationCard(ctx, r, { eager: i === 0, cls: large(i), ...(large(i) && { sizes: LARGE }) })).join('')}</ul>
    </div>
  </section>
  ${ctaBand(ctx)}`;
  return page(ctx, { title: p.seo.title, description: p.seo.description, path: '/realisations/', extra: ld(breadcrumbLd(b, [{ name: 'Accueil', path: '/' }, { name: 'Réalisations', path: '/realisations/' }])) }, body);
}

/** under a list of the services: the pages it leaves out (a job with its own page, a car model, the
 *  prices), so that every page of the site leads to them in one line (30 December 2026) */
function alsoLine(ctx, here = '') {
  const pages = [
    ['/traitement-ceramique/', 'traitement céramique voiture'],
    ['/pare-brise-irise/', 'pare-brise irisé'],
    ...(ctx.models || []).map((m) => [`/${m.slug}/`, `vitres teintées ${m.name}`]),
    ['/tarifs/', 'tous les tarifs de l’atelier'],
  ].filter(([u]) => u !== here);
  return `<p class="related__more">À voir aussi : ${frList(pages.map(([u, t]) => `<a href="${u}">${esc(t)}</a>`))}.</p>`;
}

/** every service with its price, then the line above: the end of a page that is not a service itself */
const servicesList = (ctx, here) => `<section class="section related" aria-labelledby="related-title">
    <div class="container">
      <h2 id="related-title">Toutes nos prestations</h2>
      <ul class="related__list">${ctx.services.map((s) => `<li><a href="/${s.slug}/"><strong>${esc(s.name)}</strong><span><em class="zone-price">${esc(priceHint(ctx, s.slug))}</em></span></a></li>`).join('')}</ul>
      ${alsoLine(ctx, here)}
    </div>
  </section>`;

/** the home page's way to the service pages for the searches with « Tours » (14 December 2026: the
 *  pages written for Tours are merged into them), the words people type in the links themselves */
function toursLine(ctx) {
  const tours = (ctx.zones || []).find((z) => z.town === 'Tours');
  const svc = (slug, words) => ctx.services.some((x) => x.slug === slug) && `<a href="/${slug}/">${words}</a>`;
  const links = [svc('vitres-teintees', 'vitres teintées à Tours'), svc('detailing-carrosserie', 'detailing à Tours'), (ctx.landings || []).some((l) => l.slug === 'traitement-ceramique') && '<a href="/traitement-ceramique/">traitement céramique à Tours</a>', svc('covering-dechromage', 'covering à Tours'), svc('renovation-phares', 'rénovation de phares à Tours')].filter(Boolean);
  if (!links.length) return '';
  return `<p><b>Vous venez de Tours ?</b> Nos pages ${frList(links)} donnent le détail de la prestation et le trajet jusqu’à l’atelier de Vouvray${tours ? `, à ${esc(timeFr(tours.minutes))} du centre` : ''}. Les prix sont réunis sur la page <a href="/tarifs/">tarifs</a>.</p>`;
}

/**
 * A service's own page for Tours (content/landings.js, 1 December 2026: « detailing Tours »,
 * « covering Tours »): the same structure as a car model's page — a real job's photo, the
 * sections, the jobs of that service, the questions — its text written for Tours only.
 */
export function landingPage(ctx, l) {
  const b = ctx.business;
  const s = ctx.services.find((x) => x.slug === l.service) || { slug: l.service, name: l.name };
  const hero = l.photo ? jobOf(ctx, l.photo.id)?.photo : null;
  const heroP = hero ? { ...hero, alt: l.photo.alt || hero.alt, focus: l.photo.focus || hero.focus } : null;
  const tours = (ctx.zones || []).find((z) => z.town === 'Tours');
  const towns = mainTowns(ctx, 30, 20).map((z) => z.town);
  const serviceLd = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: l.local === false ? l.name : `${l.name} près de Tours`,
    serviceType: s.name,
    description: l.seo.description,
    provider: { '@id': abs(b, '/#entreprise') },
    areaServed: [{ '@type': 'City', name: 'Tours' }, ...towns.filter((t) => t !== 'Tours').map((t) => ({ '@type': 'City', name: t })), { '@type': 'AdministrativeArea', name: `${b.department} (${b.departmentCode})` }],
    url: abs(b, `/${l.slug}/`),
    ...(heroP ? { image: abs(b, `${RP}${heroP.id}-1280.webp`) } : {}),
    // `price`: the price of the job; `from`: its starting price (the quote sets the exact amount)
    ...(l.price ? { offers: { '@type': 'Offer', price: String(l.price), priceCurrency: 'EUR' } } : l.from ? { offers: { '@type': 'Offer', priceCurrency: 'EUR', priceSpecification: { '@type': 'PriceSpecification', priceCurrency: 'EUR', minPrice: String(l.from) } } } : {}),
  };
  // a page for Tours says so in its name; the page of a job keeps its plain name
  const label = l.local === false ? l.name : `${l.name} près de Tours`;
  const proof = [...(l.proof || []), tours && `À ${fromTours.km} km de Tours`].filter(Boolean);
  const first = l.sections?.[0];
  const B = brefOf(l.slug);
  const body = `
  <article class="service service--photo">
    <header class="service-hero" id="tete">
      <div ${heroBox(ctx, heroP)}>${heroP ? heroPicture(heroP) : `${still(s.still || 'hero', '', { eager: true })}<p class="service-hero__credit">Image de synthèse</p>`}</div>
      <div class="container service-hero__copy">
        <nav class="breadcrumb" aria-label="Fil d’Ariane"><ol><li><a href="/">Accueil</a></li><li><a href="/${esc(s.slug)}/">${esc(s.name)}</a></li><li aria-current="page">${esc(label)}</li></ol></nav>
        <p class="kicker">${esc(l.kicker)}</p>
        <h1>${rich(l.h1)}</h1>
        ${heroKey(ctx, B)}
        <p class="lead">${esc(B?.lead || l.lead)}</p>
        <div class="ctas"><a class="btn btn--primary" href="/contact/?prestation=${esc(s.slug)}${l.forfait ? `&amp;forfait=${esc(l.forfait)}` : ''}">Demander un devis</a>${first ? `<a class="btn btn--ghost" href="#${esc(first.id)}" data-scroll>${esc(first.type === 'packages' ? 'Voir les forfaits' : 'En savoir plus')}</a>` : ''}</div>
        <ul class="hero-proof">${proof.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      </div>
    </header>
    ${pageToc(B)}
    ${brefBlock(B, l.lead)}
    ${richSections(ctx, { ...withoutLocal(l), slug: s.slug }, betweenSections(ctx, B))}
    ${realisationsBlock(ctx, { service: s.slug, title: l.jobsTitle || `${l.name} : nos réalisations`, first: l.jobFirst })}
    ${reviewsBlock(ctx)}
    ${faqBlock(l.faq, `${label} : vos questions`)}
  </article>
  ${visitBlock(ctx, { title: `${l.name} à ${b.address?.city || b.department}, à quelques minutes de Tours`, id: 'atelier', map: false, local: localOf(l) })}
  ${servicesList(ctx, `/${l.slug}/`)}
  ${extrasBlock(ctx, { gift: 'Un passionné d’automobile à Tours ?' })}
  ${ctaBand(ctx)}`;
  return page(
    ctx,
    {
      title: l.seo.title,
      description: l.seo.description,
      path: `/${l.slug}/`,
      ...(heroP?.wide ? { image: `${RP}${heroP.id}-wide-1600.jpg`, preload: heroPreload(heroP) } : {}),
      bodyClass: 'page-service',
      bar: barOf(B) || { quote: s.slug, what: l.name.toLowerCase() },
      extra: [ld(localBusiness(ctx, true)), ld(serviceLd), ld(faqLd(l.faq)), ld(breadcrumbLd(b, [{ name: 'Accueil', path: '/' }, { name: s.name, path: `/${s.slug}/` }, { name: label, path: `/${l.slug}/` }]))].join('\n'),
    },
    body
  );
}

/**
 * One job's own page (1 December 2026): its photos, what was done and on which car (its own words,
 * content/realisations.js), then the service in short — price, time, booking, guarantee — from the
 * price list and the booking rules only (nothing is said of this job that its entry does not say),
 * the same service for your car, the other jobs of that service.
 */
const lcFirst = (t) => t.charAt(0).toLowerCase() + t.slice(1);
/** text with [links](/path/) and *emphasis*, a no-break space before ; : ! ? and inside « » */
const frText = (t) => inline(String(t).replace(/ ([;:!?»])/g, '\u00a0$1').replace(/« /g, '«\u00a0'));
/** a title that fits (≤ 62 characters with « | SOLAR CAR 37 »), the town in it when there is room */
const fitTitle = (options) => options.find((t) => t.length <= 62) || options.at(-1);
/** a description cut at a word, ≤ 155 characters */
const fitDesc = (t, n = 155) => (t.length <= n ? t : `${t.slice(0, t.lastIndexOf(' ', n - 1)).replace(/[,;:]$/, '')}…`);
export function jobPage(ctx, r) {
  const b = ctx.business;
  const s = ctx.services.find((x) => x.slug === r.service) || { slug: r.service, name: r.finish, shortName: r.finish };
  const short = s.shortName || s.name;
  const shots = r.photos || [];
  const first = shots[0];
  const tours = (ctx.zones || []).find((z) => z.town === 'Tours');
  const rules = ctx.booking?.bookingRules;
  const bookWord = rules?.api && { 'vitres-teintees': 'vitres', 'feux-arriere-teintes': 'feux' }[s.slug];
  const price = priceHint(ctx, s.slug);
  const hours = (m) => (m % 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${m / 60} h`);
  const time =
    s.slug === 'vitres-teintees' && rules
      ? `Un créneau de ${hours(rules.jobMinutes)}`
      : s.slug === 'feux-arriere-teintes' && ctx.booking?.lightsBooking
        ? `Environ ${hours(ctx.booking.lightsBooking.minutesPerPair)} par paire de feux`
        : s.slug === 'renovation-phares' && ctx.booking?.headlightMinutes
          ? `Environ ${hours(ctx.booking.headlightMinutes)}`
          : 'Confirmée au devis, selon le véhicule';
  const guide = (ctx.guides || []).find((g) => g.service === s.slug);
  // the job before and the job after in the gallery: every job page is linked from two others at
  // least (some had three links in the whole site, and Google had not read them; 30 December 2026)
  const all = ctx.realisations || [];
  const at = all.findIndex((x) => x.slug === r.slug);
  const beside = all.length > 2 ? [all[(at - 1 + all.length) % all.length], all[(at + 1) % all.length]] : [];
  const facts = [
    ['Prestation', `<a href="/${esc(s.slug)}/">${esc(s.name)}</a>`],
    ['Prix', price === 'sur devis' ? 'Sur devis, selon le véhicule' : `${esc(price.charAt(0).toUpperCase() + price.slice(1))}${{ 'covering-dechromage': ', partiel sur devis', 'feux-arriere-teintes': '', 'renovation-phares': '' }[s.slug] ?? ', selon le véhicule'} (<a href="/tarifs/">tous nos tarifs</a>)`],
    ['Immobilisation', esc(time)],
    s.slug === 'vitres-teintees' && ['Film', 'Nano-céramique, garanti à vie'],
    ['Rendez-vous', bookWord ? `<a href="/reservation/?prestation=${bookWord}">En ligne</a>, ou par téléphone` : `<a href="/contact/?prestation=${esc(s.slug)}">Devis gratuit</a>, réponse sous 48\u00a0h ouvrées`],
    ['Où', `À l’atelier de ${esc(b.address?.city || '')}${tours ? `, à ${fromTours.km} km de Tours` : ''}`],
  ].filter(Boolean);
  const title = fitTitle([
    `${r.vehicle} : ${lcFirst(r.finish)}, près de Tours | ${b.name}`,
    `${r.vehicle} : ${lcFirst(r.finish)} | ${b.name}`,
    `${r.vehicle} : ${lcFirst(short)} près de Tours | ${b.name}`,
    `${r.vehicle} : ${lcFirst(short)} | ${b.name}`,
  ]);
  const description = fitDesc(`${r.vehicle}, ${lcFirst(r.finish)} : ${r.text || ''} À l’atelier ${b.name} de ${b.address?.city || ''}, près de Tours.`.replace(/\s+/g, ' '));
  const gallery = [
    ...(r.beforeAfter ? [beforeAfter(r.beforeAfter, esc(r.beforeAfter.alt || ''))] : []),
    ...shots.slice(first?.wide ? 1 : 0).map((p) => `<figure class="job__shot${p === first ? ' job__shot--tete' : ''}">${photo({ ...p, alt: p.alt || r.vehicle }, { sizes: '(min-width: 900px) 45vw, 100vw' })}<figcaption>${esc(p.alt || '')}</figcaption></figure>`),
  ];
  const cta = bookWord ? `<a class="btn btn--primary" href="/reservation/?prestation=${bookWord}">Prendre RDV</a>` : `<a class="btn btn--primary" href="/contact/?prestation=${esc(s.slug)}">Demander un devis</a>`;
  const workLd = {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: `${r.finish}, ${r.vehicle}`,
    description: r.text || undefined,
    url: abs(b, `/realisations/${r.slug}/`),
    image: shots.map((p) => abs(b, `${RP}${p.id}-1280.webp`)),
    creator: { '@id': abs(b, '/#entreprise') },
    about: { '@type': 'Service', name: s.name, url: abs(b, `/${s.slug}/`), provider: { '@id': abs(b, '/#entreprise') } },
  };
  const body = `
  <article class="service service--photo job">
    <header class="service-hero" id="tete">
      <div ${heroBox(ctx, first)}>${first ? heroPicture({ ...first, alt: first.alt || r.vehicle }) : ''}</div>
      <div class="container service-hero__copy">
        <nav class="breadcrumb" aria-label="Fil d’Ariane"><ol><li><a href="/">Accueil</a></li><li><a href="/realisations/">Réalisations</a></li><li aria-current="page">${esc(r.vehicle)}</li></ol></nav>
        <p class="kicker">${esc(short)} · ${esc(placeLabel(b))}</p>
        <h1${r.vehicle.length <= 18 ? ' class="h1--suite"' : ''}>${esc(r.vehicle.replace(/ (\S{1,2})$/, '\u00a0$1'))} <em>${esc(lcFirst(r.finish))}</em></h1>
        ${r.text ? `<p class="lead">${esc(r.text)}</p>` : ''}
        <div class="ctas">${cta}<a class="btn btn--ghost" href="/${esc(s.slug)}/">${esc(s.name)} : la prestation</a></div>
      </div>
    </header>
    ${gallery.length ? `<section class="section section--paper" aria-labelledby="job-photos"><div class="container"><h2 id="job-photos" class="visually-hidden">Photos</h2><div class="job__shots">${gallery.join('')}</div></div></section>` : ''}
    ${
      r.story
        ? `<section class="section" aria-labelledby="job-story"><div class="container container--narrow job__story"><p class="kicker">La réalisation</p><h2 id="job-story">${rich(r.story.h2)}</h2>${r.story.p.map((t) => `<p>${frText(t)}</p>`).join('')}</div></section>`
        : ''
    }
    <section class="section${r.story ? ' section--paper' : ''}" aria-labelledby="job-brief">
      <div class="container container--narrow">
        <p class="kicker">La prestation en bref</p>
        <h2 id="job-brief">${esc(s.name)} : <em>le même travail</em> sur votre voiture</h2>
        <dl class="job__facts">${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('')}</dl>
        <p>${guide ? `Avant de vous décider : notre guide « <a href="/guides/${esc(guide.slug)}/">${esc(guide.title)}</a> ». ` : ''}Toutes les photos de l’atelier sont dans nos <a href="/realisations/">réalisations</a>.</p>
        <div class="ctas">${cta}</div>
      </div>
    </section>
    ${realisationsBlock(ctx, { service: s.slug, exclude: r.id, title: `Autres réalisations : ${lcFirst(short)}` })}
    ${
      beside.length
        ? `<nav class="job__beside" aria-label="Autres véhicules passés par l’atelier"><div class="container">${beside
            .map((x, i) => `<a href="/realisations/${esc(x.slug)}/"><span class="job__beside-way">${i ? 'Véhicule suivant' : 'Véhicule précédent'}</span><strong>${esc(x.vehicle)}</strong><span>${esc(x.finish || '')}</span></a>`)
            .join('')}</div></nav>`
        : ''
    }
  </article>
  ${ctaBand(ctx)}`;
  return page(
    ctx,
    {
      title,
      description,
      path: `/realisations/${r.slug}/`,
      bar: barOf(brefOf(s.slug)),
      // the share picture (16:9 JPEG) of a photo with a wide crop, else the site's default
      ...(first?.wide ? { image: `${RP}${first.id}-wide-1600.jpg` } : {}),
      bodyClass: 'page-service page-job',
      extra: [ld(workLd), ld(breadcrumbLd(b, [{ name: 'Accueil', path: '/' }, { name: 'Réalisations', path: '/realisations/' }, { name: r.vehicle, path: `/realisations/${r.slug}/` }]))].join('\n'),
      preload: first?.wide ? heroPreload(first) : '',
    },
    body
  );
}

/** after a request sent with attachments (FormSubmit redirects the visitor here) */
export function thanksPage(ctx) {
  const t = ctx.contactPage.thanks;
  const b = ctx.business;
  const body = `
  <section class="section page-intro">
    <div class="container container--narrow">
      <p class="kicker">Devis</p>
      <h1>${esc(t.h1)}</h1>
      <p class="lead">${esc(t.text)}</p>
      <ul class="checklist">${t.next.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
      <p>Une question en attendant ? ${b.phone ? `<a href="${telHref(b.phone)}">${esc(b.phone)}</a>` : ''}${b.phone && b.email ? ' · ' : ''}${b.email ? `<a href="mailto:${esc(b.email)}">${esc(b.email)}</a>` : ''}</p>
      <div class="ctas"><a class="btn btn--primary" href="/">Retour à l’accueil</a><a class="btn btn--ghost" href="/atelier-vouvray/">Venir à l’atelier</a></div>
    </div>
  </section>`;
  return page(ctx, { title: t.title, description: ctx.contactPage.seo.description, path: '/contact/merci/', noindex: true }, body);
}

export function notFoundPage(ctx) {
  const body = `
  <section class="section page-intro">
    <div class="container container--narrow">
      <h1>Page introuvable</h1>
      <p class="lead">Cette page n’existe pas ou a été déplacée.</p>
      <div class="ctas"><a class="btn btn--primary" href="/">Retour à l’accueil</a><a class="btn btn--ghost" href="/contact/">Nous contacter</a></div>
    </div>
  </section>`;
  return page(ctx, { title: `Page introuvable | ${ctx.business.name}`, description: ctx.home.seo.description, path: '/404.html', noindex: true }, body);
}

// ------------------------------------------------------------------------- local pages (towns)
const DIRS = ['au nord', 'au nord-est', 'à l’est', 'au sud-est', 'au sud', 'au sud-ouest', 'à l’ouest', 'au nord-ouest'];
const dirFrom = (bearing) => DIRS[Math.round(bearing / 45) % 8];
const kmFr = (n) => String(n).replace('.', ',');
/** the drive from a town in the list of towns: Tours has one figure on every page (content/from-tours.js) */
const kmOf = (z) => (z.town === 'Tours' ? fromTours.km : kmFr(z.roadKm));
const deTown = (t) => (/^[AEIOUYÉÈ]/i.test(t) ? `d’${t}` : /^Le /.test(t) ? `du ${t.slice(3)}` : `de ${t}`);

/** short price line per service, from content/pricing.js */
function priceHint(ctx, slug) {
  const P = ctx.pricing;
  const f = (n) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n);
  if (slug === 'vitres-teintees') return `dès ${f(Math.min(...Object.values(P.tint.rearPackage)))}`;
  if (slug === 'feux-arriere-teintes') return P.lights.perPair.min === P.lights.perPair.max ? `${f(P.lights.perPair.max)} la paire` : `${P.lights.perPair.min} à ${f(P.lights.perPair.max)} la paire`;
  if (slug === 'renovation-phares') return `${f(P.headlights.renovation)} les deux phares`;
  if (slug === 'ciel-etoile' && P.starlight.range.validated) return `de ${P.starlight.range.min} à ${f(P.starlight.range.max)}`;
  // starting prices: the exact amount is set by a quote
  if (slug === 'detailing-carrosserie') return `dès ${f(Math.min(...P.detailing.packages.map((p) => p.from)))}`;
  if (slug === 'covering-dechromage') return `complet dès ${f(P.covering.full.from)}`;
  if (slug === 'dechromage') return `dès ${f(P.covering.dechromage.from)}`;
  return 'sur devis';
}
/** the price on the direct links of the home page's first screen (phones: the row slides sideways);
 *  nothing for a service priced on quote */
const quickPrice = (ctx, slug) => {
  const p = priceHint(ctx, slug);
  if (p === 'sur devis') return '';
  return ` <small>${esc(slug === 'ciel-etoile' ? `dès ${eur(ctx.pricing.starlight.range.min)}` : p.replace(' les deux phares', '').replace(' la paire', ''))}</small>`;
};
/** the same line, with its capital, on the cards of the home page */
const cardPrice = (ctx, slug) => priceHint(ctx, slug).replace(/^./, (c) => c.toUpperCase());
/** a range or a starting price is published, but the exact price is set by a quote */
const ON_QUOTE = { 'ciel-etoile': 'starlight', 'detailing-carrosserie': 'detailing', 'covering-dechromage': 'covering', dechromage: 'covering' };
const quoted = (ctx, slug) => priceHint(ctx, slug) === 'sur devis' || !!ctx.pricing[ON_QUOTE[slug]]?.quote;

/** minutes → « 12 min », « 1 h 22 » */
const timeFr = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`);
/** « de Tours », « d’Amboise », « du Mans » (for « près de… ») and « de Tours » after « conducteurs » */
const ofTown = (t) => deTown(t);

/**
 * The map of a town page: the real route from the town to the workshop (scripts/map/towns.py),
 * the rivers of the area, the other towns, drawn as an SVG in the page (nothing downloaded). The
 * view fits the route; the drawing is in tenths of a kilometre.
 */
function routeMap(ctx, z) {
  const b = ctx.business;
  const lat0 = z.lat;
  const kx = 111.32 * Math.cos((lat0 * Math.PI) / 180);
  const ky = 110.574;
  const P = ([lon, lat]) => [lon * kx, -lat * ky];
  const shop = [b.geo.lng, b.geo.lat];
  const pts = [...(z.route || []), [z.lon, z.lat], shop].map(P);
  let x0 = Math.min(...pts.map((p) => p[0]));
  let x1 = Math.max(...pts.map((p) => p[0]));
  let y0 = Math.min(...pts.map((p) => p[1]));
  let y1 = Math.max(...pts.map((p) => p[1]));
  // room around the route, at least 7 km across, 16:10
  const pad = Math.max(1.2, 0.16 * Math.max(x1 - x0, y1 - y0));
  x0 -= pad;
  x1 += pad;
  y0 -= pad;
  y1 += pad;
  let w = Math.max(7, x1 - x0);
  let h = Math.max(4.4, y1 - y0);
  if (w / h < 1.6) w = h * 1.6;
  else h = w / 1.6;
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  x0 = cx - w / 2;
  y0 = cy - h / 2;
  const S = 1000 / w; // drawing units per km: the drawing is always 1000 wide
  const W = 1000;
  const H = Math.round(h * S);
  const X = (p) => ((p[0] - x0) * S).toFixed(1);
  const Y = (p) => ((p[1] - y0) * S).toFixed(1);
  const inside = (p, m = 0.08) => p[0] > x0 - w * m && p[0] < x0 + w * (1 + m) && p[1] > y0 - h * m && p[1] < y0 + h * (1 + m);
  const d = (line) => line.map((p, i) => `${i ? 'L' : 'M'}${X(p)} ${Y(p)}`).join('');
  // the labels never overlap: each one takes a box, the next ones go elsewhere or are left out
  const boxes = [];
  const fits = (x, y, w, h) => x > 6 && x + w < W - 6 && y > 6 && y + h < H - 6 && !boxes.some((q) => x < q[0] + q[2] && q[0] < x + w && y < q[1] + q[3] && q[1] < y + h);
  const take = (x, y, w, h) => boxes.push([x, y, w, h]);
  /** a label at (px, py), on the right of the point, else on its left; null when there is no room */
  const label = (px, py, text, size, gap) => {
    const w = text.length * size * 0.56;
    const h = size * 1.1;
    for (const side of [1, -1]) {
      const x = side > 0 ? px + gap : px - gap - w;
      const y = py - h * 0.72;
      if (fits(x, y, w, h)) {
        take(x, y, w, h);
        return { x: side > 0 ? px + gap : px - gap, anchor: side > 0 ? 'start' : 'end' };
      }
    }
    return null;
  };
  const start = P([z.lon, z.lat]);
  const end = P(shop);
  const sx = Number(X(start));
  const sy = Number(Y(start));
  const ex = Number(X(end));
  const ey = Number(Y(end));
  take(sx - 12, sy - 12, 24, 24);
  take(ex - 16, ey - 16, 32, 32);
  // the workshop first, then the town, each on the side with more room
  const prefer = (px) => (px > W * 0.6 ? -1 : 1);
  const place = (px, py, text, size, gap) => {
    const w = text.length * size * 0.56;
    const h = size * 1.1;
    for (const side of [prefer(px), -prefer(px)]) {
      for (const dy of [0, -26, 26]) {
        const x = side > 0 ? px + gap : px - gap - w;
        const y = py + dy - h * 0.72;
        if (fits(x, y, w, h)) {
          take(x, y, w, h);
          return { x: side > 0 ? px + gap : px - gap, y: py + dy, anchor: side > 0 ? 'start' : 'end' };
        }
      }
    }
    return { x: px + gap, y: py, anchor: 'start' };
  };
  // the scale, bottom right
  take(W - 40 - 160, H - 70, 170, 60);
  const endLabel = place(ex, ey, 'Atelier SOLAR CAR 37', 26, 20);
  const startLabel = place(sx, sy, z.town, 26, 16);
  // the background, faint (scripts/map/base.py): woods, vineyards, built-up areas, then the roads,
  // the smaller ones only on the closer maps; each shape simplified to the drawing (a unit is
  // about w / 1000 km), the ones too small to see left out
  const base = ctx.zonesBase || {};
  const simplify = (pts, eps) => {
    if (pts.length < 3) return pts;
    const keep = new Uint8Array(pts.length);
    keep[0] = keep[pts.length - 1] = 1;
    const stack = [[0, pts.length - 1]];
    while (stack.length) {
      const [a, b] = stack.pop();
      const [ax, ay] = pts[a];
      const [bx, by] = pts[b];
      const dx = bx - ax;
      const dy = by - ay;
      const len = Math.hypot(dx, dy) || 1;
      let far = -1;
      let at = -1;
      for (let i = a + 1; i < b; i++) {
        const dist = Math.abs(dy * (pts[i][0] - ax) - dx * (pts[i][1] - ay)) / len;
        if (dist > far) [far, at] = [dist, i];
      }
      if (far > eps) {
        keep[at] = 1;
        stack.push([a, at], [at, b]);
      }
    }
    return pts.filter((_, i) => keep[i]);
  };
  const px = (q) => [(q[0] * kx - x0) * S, (-q[1] * ky - y0) * S];
  // the wide maps (Blois, Angers): coarser shapes, the small ones left out (a light page)
  const coarse = w > 80 ? 3.5 : w > 30 ? 2 : 1;
  const m = 0.04;
  const inView = (q) => q[0] > -W * m && q[0] < W * (1 + m) && q[1] > -H * m && q[1] < H * (1 + m);
  const dd = (pts, close) => pts.map((q, i) => `${i ? 'L' : 'M'}${Math.round(q[0])} ${Math.round(q[1])}`).join('') + (close ? 'Z' : '');
  const shapes = (polys, minArea) => {
    const out = [];
    for (const poly of polys || []) {
      const pts = poly.map(px);
      let bx0 = Infinity;
      let by0 = Infinity;
      let bx1 = -Infinity;
      let by1 = -Infinity;
      for (const [x, y] of pts) {
        bx0 = Math.min(bx0, x);
        bx1 = Math.max(bx1, x);
        by0 = Math.min(by0, y);
        by1 = Math.max(by1, y);
      }
      if (bx1 < -W * m || bx0 > W * (1 + m) || by1 < -H * m || by0 > H * (1 + m) || (bx1 - bx0) * (by1 - by0) < minArea * coarse * coarse) continue;
      // a ring ends where it starts: simplified as two halves, cut at its farthest point
      let k = 0;
      let kd = -1;
      for (let i = 1; i < pts.length; i++) {
        const dist = Math.hypot(pts[i][0] - pts[0][0], pts[i][1] - pts[0][1]);
        if (dist > kd) [kd, k] = [dist, i];
      }
      const s = [...simplify(pts.slice(0, k + 1), 1.2 * coarse), ...simplify(pts.slice(k), 1.2 * coarse).slice(1)];
      if (s.length > 3) out.push(dd(s, true));
    }
    return out.join('');
  };
  const ways = (lines) => {
    const out = [];
    for (const line of lines || []) {
      let run = [];
      const flush = () => {
        if (run.length > 1) out.push(dd(simplify(run, coarse)));
        run = [];
      };
      for (const q of line.map(px)) {
        if (inView(q)) run.push(q);
        else {
          if (run.length) run.push(q);
          flush();
        }
      }
      flush();
    }
    return out.join('');
  };
  const roadKinds = ['motorway', 'trunk', 'primary', ...(w <= 70 ? ['secondary'] : []), ...(w <= 24 ? ['tertiary'] : [])];
  const backdrop = [
    ['rm-wood', shapes(base.wood, 30)],
    ['rm-vine', shapes(base.vine, 12)],
    ['rm-urban', shapes(base.urban, 14)],
    ...roadKinds
      .slice()
      .reverse()
      .map((k) => [`rm-road rm-road--${k}`, ways(base.roads?.[k])]),
  ]
    .filter(([, d]) => d)
    .map(([cls, d]) => `<path class="${cls}" d="${d}"/>`)
    .join('');
  // rivers: only the stretches in view
  const rivers = [];
  const labels = [];
  for (const [name, lines] of Object.entries(ctx.zonesRivers || {})) {
    let best = null;
    for (const raw of lines) {
      let run = [];
      const flush = () => {
        if (run.length > 1) {
          rivers.push(`<path class="rm-river${name === 'Loire' ? ' rm-river--loire' : ''}" d="${d(run)}"/>`);
          if (!best || run.length > best.length) best = run;
        }
        run = [];
      };
      for (const q of raw) {
        const p = P(q);
        if (inside(p)) run.push(p);
        else {
          if (run.length) run.push(p);
          flush();
        }
      }
      flush();
    }
    if (best && best.length > 4 && ['Loire', 'Cher', 'Indre', 'Maine', 'Vienne', 'Loir', 'Sarthe', 'Clain', 'Creuse', 'Sauldre'].includes(name)) {
      for (const f of [0.32, 0.6, 0.15, 0.8]) {
        const m = best[Math.floor(best.length * f)];
        if (!inside(m, -0.06)) continue;
        const at = label(Number(X(m)), Number(Y(m)) - 12, name, 24, 0);
        if (at) {
          labels.push(`<text class="rm-river-label" x="${at.x.toFixed(1)}" y="${(Number(Y(m)) - 12).toFixed(1)}" text-anchor="${at.anchor}">${esc(name)}</text>`);
          break;
        }
      }
    }
  }
  // the other towns of the pages, in view: a dot and the name, where there is room
  const others = [];
  for (const o of (ctx.zones || []).filter((o) => o.town !== z.town && inside(P([o.lon, o.lat]), -0.04)).sort((a, c) => c.population - a.population)) {
    if (others.length >= 8) break;
    const p = P([o.lon, o.lat]);
    const px = Number(X(p));
    const py = Number(Y(p));
    if (!fits(px - 6, py - 6, 12, 12)) continue;
    const at = label(px, py, o.town, 21, 10);
    if (!at) continue;
    take(px - 6, py - 6, 12, 12);
    others.push(`<g class="rm-town"><circle cx="${px}" cy="${py}" r="5"/><text x="${at.x.toFixed(1)}" y="${py}" dy="7" text-anchor="${at.anchor}">${esc(o.town.replace(/'/g, '’'))}</text></g>`);
  }
  const route = d((z.route || []).map(P));
  const rid = `trajet-${String(z.slug || z.town).normalize('NFD').replace(/[^\w]+/g, '-').toLowerCase()}`;
  // scale: a round length near a seventh of the width
  const step = [1, 2, 5, 10, 20, 25, 50].find((k) => k * S >= W / 7) || 50;
  const time = timeFr(z.minutes);
  return `<figure class="route-map" data-route-map>
        <svg viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="carte-titre carte-desc" preserveAspectRatio="xMidYMid meet">
          <title id="carte-titre">Trajet ${esc(deTown(z.town))} à l’atelier SOLAR CAR 37, à Vouvray</title>
          <desc id="carte-desc">${esc(kmFr(z.roadKm))} km par la route, environ ${esc(time)} sans bouchons.</desc>
          <defs><clipPath id="carte-cadre"><rect width="${W}" height="${H}" rx="18"/></clipPath>
            <pattern id="rm-vignes" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="9" height="9" fill="#15140f"/><path d="M0 4.5H9" class="rm-vine-row"/></pattern>
            <radialGradient id="rm-lueur" cx="${((ex / W) * 100).toFixed(1)}%" cy="${((ey / H) * 100).toFixed(1)}%" r="55%"><stop offset="0" stop-color="#e3c27a" stop-opacity=".13"/><stop offset="1" stop-color="#e3c27a" stop-opacity="0"/></radialGradient>
            <radialGradient id="rm-vignette" cx="50%" cy="50%" r="75%"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient></defs>
          <g clip-path="url(#carte-cadre)">
            <rect class="rm-bg" width="${W}" height="${H}"/>
            ${backdrop}
            <rect width="${W}" height="${H}" fill="url(#rm-lueur)"/>
            ${rivers.join('')}
            ${labels.join('')}
            ${others.join('')}
            <path class="rm-route-glow" d="${route}" pathLength="1"/>
            <path class="rm-route" id="${rid}" d="${route}" pathLength="1"/>
            <path class="map-streak" d="${route}" pathLength="1"/>
            <g class="map-car"><circle class="map-car__glow" r="16"/><circle class="map-car__dot" r="6.5"/><animateMotion dur="${Math.min(9, Math.max(4, 2.5 + z.minutes / 12)).toFixed(1)}s" begin="indefinite" fill="freeze" calcMode="spline" keyTimes="0;1" keyPoints="0;1" keySplines=".45 0 .25 1"><mpath href="#${rid}"/></animateMotion></g>
            <circle class="rm-pulse" cx="${ex}" cy="${ey}" r="13"/>
            <g class="rm-start"><circle cx="${sx}" cy="${sy}" r="9"/><text x="${startLabel.x.toFixed(1)}" y="${startLabel.y.toFixed(1)}" dy="9" text-anchor="${startLabel.anchor}">${esc(z.town)}</text></g>
            <g class="rm-end"><circle cx="${ex}" cy="${ey}" r="13"/><circle class="rm-end__dot" cx="${ex}" cy="${ey}" r="5"/><text x="${endLabel.x.toFixed(1)}" y="${endLabel.y.toFixed(1)}" dy="9" text-anchor="${endLabel.anchor}">Atelier SOLAR CAR 37</text></g>
            <g class="rm-scale" transform="translate(${W - 40 - step * S} ${H - 34})"><path d="M0 0H${(step * S).toFixed(1)}"/><text x="${((step * S) / 2).toFixed(1)}" y="-10" text-anchor="middle">${step} km</text></g>
            <rect width="${W}" height="${H}" fill="url(#rm-vignette)" pointer-events="none"/>
          </g>
        </svg>
        <figcaption>Le trajet ${esc(deTown(z.town))} à l’atelier : ${esc(kmFr(z.roadKm))} km, environ ${esc(time)} sans bouchons. Tracé et fond de carte : réseau routier OpenStreetMap (Overture Maps).</figcaption>
      </figure>`;
}

export function zonePage(ctx, z) {
  const { business: b, services, zonesPage: zp } = ctx;
  const D = ctx.zonesDefaults || {};
  const town = z.town;
  const dir = dirFrom(z.bearing);
  const from = deTown(town);
  const P = ctx.pricing;
  const R = ctx.booking?.bookingRules;
  const time = timeFr(z.minutes);
  const route = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(`${town}, France`)}&destination=${encodeURIComponent(addressLine(b))}`;
  // the A10 is named « L’Aquitaine » in the road data
  const roadName = (r) => (r.refs?.includes('A10') || r.name === 'L\'Aquitaine' ? `l’A10 (${r.name.replace(/^L'/, 'L’')})` : r.refs?.includes('A85') ? `l’A85 (${r.name})` : r.refs?.includes('A11') ? `l’A11 (${r.name})` : r.name);
  const eur = (n) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n);
  const rear = Object.values(P.tint.rearPackage);
  const hourFr = (t) => `${Number(t.slice(0, 2))} h${t.slice(3) === '00' ? '' : ` ${t.slice(3)}`}`;
  const tours = (ctx.zones || []).find((o) => o.town === 'Tours');
  const vars = {
    town,
    ofTown: ofTown(town),
    km: kmFr(z.roadKm),
    crow: kmFr(z.crowKm),
    time,
    roundTrip: timeFr(Math.round((z.minutes * 2) / 5) * 5),
    dir,
    priceFrom: eur(Math.min(...rear)),
    priceTo: eur(Math.max(...rear)),
    front: eur(P.tint.frontWithRear),
    shadeMin: Math.min(...P.tint.shades),
    shadeMax: Math.max(...P.tint.shades),
    starts: (R?.starts || []).map(hourFr).join(', '),
    firstStart: R?.starts?.[0] ? hourFr(R.starts[0]) : '8 h',
    deposit: Math.round((R?.depositRate || 0) * 100),
    move: R?.moveHours ?? '',
    notice: R?.noticeHours ?? '',
    vat: vatNote,
    phone: b.phone,
    toursTime: tours ? timeFr(tours.minutes) : '',
    // the other services (content/zones-services.js)
    lights: priceText.lightsPair,
    headlights: priceText.headlights,
    headlightsCeramic: priceText.headlightsCeramic,
    starlight: priceText.starlight || 'sur devis',
    detailing: priceText.detailingFrom('essentiel'),
    eclat: priceText.detailingFrom('eclat'),
    signature: priceText.detailingFrom('signature'),
    covering: priceText.coveringFrom,
    dechromage: priceText.dechromageFrom,
    irise: priceText.windshield('irise'),
    athermique: priceText.windshield('athermique'),
  };
  const fill = (text) => String(text).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
  const pick = (list, max) => fill(list.find((t) => fill(t).length <= max) || list[list.length - 1]);
  const online = !!R?.api;
  // three other services, told in this town's words (content/zones-services.js); the index in
  // ctx.zones (Tours included) keeps each page's choice as it was
  const told = pickServices(Math.max(0, ctx.zones.indexOf(z)), z.minutes);
  const toldHref = (x) => x.href;
  const names = told.items.map((x) => x.name);
  const toldTitle = fill(told.heading.replace('{A}', names[0][0].toUpperCase() + names[0].slice(1)).replace('{a}', names[0]).replace('{b}', names[1]).replace('{c}', names[2]));
  const prose = (t) => inline(fill(t).replace(/ ([;:!?»])/g, '\u00a0$1').replace(/« /g, '«\u00a0'));
  const included = z.included || D.included || [];
  const about = z.about;
  const faq = [
    {
      q: `Quelle distance entre ${town} et l’atelier ?`,
      a: `${kmFr(z.roadKm)} km par la route depuis le centre ${from} (${kmFr(z.crowKm)} km à vol d’oiseau), environ ${time} sans bouchons : l’atelier est ${dir} ${from}, à Vouvray, ${b.address.street}.`,
    },
    ...(z.faq || []).map(([q, a]) => ({ q: fill(q), a: fill(a) })),
  ];
  // the towns nearest to this one (as the crow flies between the two centres)
  const gap = (o) => Math.hypot((o.lon - z.lon) * 75, (o.lat - z.lat) * 111);
  // (and the next three pages of the list, so that a town far from the others, Angers or Loches,
  // is linked from more than its few neighbours)
  // (only the towns with a page of their own: content/zones.js, INDEXED)
  const pages = ctx.zones.filter((o) => o.index);
  const ring = [1, 2, 3].map((k) => pages[(pages.indexOf(z) + k) % pages.length]).filter((o) => o && o.slug !== z.slug);
  const others = [...new Set([...pages.filter((o) => o.slug !== z.slug).sort((a, c) => gap(a) - gap(c)).slice(0, 6), ...ring])];
  // two real jobs of the workshop, different on each town page (one window tinting job, one
  // other service); shown as the workshop's work, never as a job done for this town
  const i = Math.max(0, ctx.zones.indexOf(z));
  const jobs = ctx.realisations || [];
  const tintJobs = jobs.filter((r) => r.service === 'vitres-teintees');
  const otherJobs = jobs.filter((r) => r.service !== 'vitres-teintees');
  const picked = [tintJobs[i % (tintJobs.length || 1)], otherJobs[i % (otherJobs.length || 1)]].filter(Boolean);
  const top = `<nav class="breadcrumb" aria-label="Fil d’Ariane"><ol><li><a href="/">Accueil</a></li><li><a href="${zp.path}">Zones d’intervention</a></li><li aria-current="page">${esc(town)}</li></ol></nav>
      <p class="kicker"><span>${esc(fill(z.kicker || D.kicker))}</span></p>
      <h1>${esc(fill(z.h1 || D.h1))}</h1>
      <ul class="hero-key"><li class="hero-key__price">${keyLine(`Dès ${vars.priceFrom}`, 'les vitres arrière', 'rear')}</li><li class="hero-key__time">${esc(time)} de route</li></ul>`;
  const intro = `<p class="lead">${esc(fill(z.lead))}</p>
      <div class="ctas">${online ? '<a class="btn btn--primary" href="/reservation/?prestation=vitres">Prendre RDV</a>' : '<a class="btn btn--primary" href="/contact/?prestation=vitres-teintees">Demander un devis</a>'}<a class="btn btn--ghost" href="/vitres-teintees/#${ctx.scenes.teinte?.on ? 'six-teintes' : 'simulateur'}">Voir les teintes et le prix</a><a class="btn btn--ghost" href="${esc(route)}" rel="noopener" target="_blank">${ICONS.route} Itinéraire depuis ${esc(town)}</a></div>
      ${ratingLine(ctx)}`;
  // its photo: a real job, told as what it is
  const head = z.head && jobOf(ctx, z.head);
  const body = `
  ${
    head
      ? photoHead(ctx, head.photo, { top, note: `${head.job.vehicle}, vitres teintées à l’atelier`, intro })
      : `<section class="section page-intro">
    <div class="container">
      ${top}
      ${intro}
    </div>
  </section>`
  }
  <section class="section" aria-labelledby="zone-prix">
    <div class="container container--narrow">
      <h2 id="zone-prix">${esc(fill(z.priceTitle || D.priceTitle))}</h2>
      <p>${esc(fill(z.priceIntro || D.priceIntro))}</p>
      <table class="price-table">
        <caption>Vitres teintées : prix par type de voiture, film et pose compris</caption>
        <thead><tr><th scope="col">Voiture</th><th scope="col" class="num">3/4 arrière</th><th scope="col" class="num">Toutes les vitres</th></tr></thead>
        <tbody>${P.vehicleTypes
          .filter((v) => P.tint.rearPackage[v.id])
          .map((v) => `<tr data-voiture-type="${P.tintVehicles.filter((t) => t.cat === v.id && t.id !== 'tesla').map((t) => t.id).join(' ')}"><th scope="row">${esc(v.label)}${v.examples ? `<small>${esc(v.examples)}</small>` : ''}</th><td class="num">${eur(P.tint.rearPackage[v.id])}</td><td class="num">${eur(P.tint.rearPackage[v.id] + P.tint.frontWithRear)}</td></tr>`)
          .join('')}<tr data-voiture-type="tesla"><th scope="row"><a href="/vitres-teintees-tesla-model-3/">Tesla Model 3</a><small>lunette jusqu’à la teinte d’origine · entière</small></th><td class="num">${eur(P.tint.rearPackage.berline)} · ${eur(P.tint.rearPackage.berline + P.tint.wholeRearWindow)}</td><td class="num">${eur(P.tint.rearPackage.berline + P.tint.frontWithRear)} · ${eur(P.tint.rearPackage.berline + P.tint.frontWithRear + P.tint.wholeRearWindow)}</td></tr></tbody>
      </table>
      <p class="price-note">« 3/4 arrière » : vitres latérales arrière et lunette. « Toutes les vitres » : avec les deux vitres avant, hors pare-brise. Prix indicatifs (${esc(vatNote)}), les mêmes d’où que vous veniez, confirmés à la réservation. <a href="/vitres-teintees/">Toutes les options : pare-brise, vitres avant seules, teintes</a>.</p>
    </div>
  </section>
  <section class="section section--paper" aria-labelledby="trajet-title">
    <div class="container">
      <h2 id="trajet-title">Venir ${esc(from)} à l’atelier</h2>
      <div class="zone-trip">
        <div class="zone-trip__text">
          ${z.intro ? `<p>${esc(fill(z.intro))}</p>` : ''}
          <p>Environ <strong>${kmFr(z.roadKm)} km</strong> par la route depuis le centre ${esc(from)}, soit <strong>${esc(time)}</strong> sans bouchons. Les principales étapes :</p>
          <ol class="route-steps">${z.roads.map((r) => `<li><strong>${esc(roadName(r).replace(/'/g, '’'))}</strong><span>${kmFr(r.km)} km</span></li>`).join('')}<li><strong>${esc(b.address.street)}</strong><span>ZA de l’Étang Vignon, ${esc(b.address.postalCode)} Vouvray</span></li></ol>
          <p class="price-note">Itinéraire indicatif (réseau routier OpenStreetMap), temps estimé aux vitesses habituelles de chaque route. ${esc(b.hoursText)} : <a href="/atelier-vouvray/">plan d’accès et horaires</a>.</p>
        </div>
        ${z.route?.length ? routeMap(ctx, z) : ''}
      </div>
    </div>
  </section>
  ${
    about
      ? `<section class="section" aria-labelledby="zone-about">
    <div class="container container--narrow">
      <h2 id="zone-about">${esc(fill(about.title))}</h2>
      ${[].concat(about.text).map((t) => `<p>${esc(fill(t))}</p>`).join('')}
    </div>
  </section>`
      : ''
  }
  ${
    z.withIncluded
      ? `<section class="section section--paper" aria-labelledby="zone-compris">
    <div class="container">
      <h2 id="zone-compris">${esc(fill(z.includedTitle || D.includedTitle))}</h2>
      <ul class="benefits">${included.map(([t, x]) => `<li><h3>${esc(fill(t))}</h3><p>${esc(fill(x))}</p></li>`).join('')}</ul>
    </div>
  </section>`
      : ''
  }
  <section class="section" aria-labelledby="zone-services">
    <div class="container">
      <h2 id="zone-services">${esc(toldTitle)}</h2>
      <div class="zone-more">
        <p class="zone-more__lead">${prose(told.opening)}</p>
        ${told.items.map((x) => `<article class="zone-more__item"><h3><a href="${esc(toldHref(x))}">${esc(x.name[0].toUpperCase() + x.name.slice(1))}</a></h3><p>${prose(x.text)}</p></article>`).join('\n        ')}
      </div>
      <h3 class="zone-more__all">Toutes les prestations de l’atelier</h3>
      <ul class="related__list">${services.map((s) => `<li><a href="/${s.slug}/"><strong>${esc(s.name)}</strong><span><em class="zone-price">${esc(priceHint(ctx, s.slug))}</em></span></a></li>`).join('')}</ul>
      ${alsoLine(ctx)}
    </div>
  </section>
  ${
    picked.length
      ? `<section class="section works-block" aria-labelledby="zone-works">
    <div class="container">
      <div class="section-head"><h2 id="zone-works">Des réalisations de l’atelier</h2></div>
      ${worksList(ctx, picked)}
      <p><a class="btn btn--ghost" href="/realisations/">Voir toutes les réalisations</a></p>
    </div>
  </section>`
      : ''
  }
  ${reviewsBlock(ctx)}
  ${giftLine(`Un cadeau pour un proche ${esc(from)} ?`)}
  ${faqBlock(faq, `Venir ${from}, questions fréquentes`)}
  <section class="section related" aria-labelledby="zones-near">
    <div class="container">
      <h2 id="zones-near">Nous accueillons aussi les conducteurs de…</h2>
      <ul class="zone-links">${others.map((o) => `<li><a href="/${o.slug}/">${esc(o.town)} <span>${kmFr(o.roadKm)} km · ${esc(timeFr(o.minutes))}</span></a></li>`).join('')}<li><a href="${zp.path}">Toutes les communes</a></li></ul>
    </div>
  </section>
  ${ctaBand(ctx)}`;
  const path = `/${z.slug}/`;
  const serviceLd = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: `Vitres teintées près ${from}`,
    serviceType: 'Pose de films solaires sur vitres automobiles',
    provider: { '@id': abs(b, '/#entreprise') },
    areaServed: { '@type': 'City', name: town },
    offers: { '@type': 'AggregateOffer', priceCurrency: 'EUR', lowPrice: Math.min(...rear), highPrice: Math.max(...rear) + P.tint.frontWithRear },
    url: abs(b, path),
  };
  return page(
    ctx,
    {
      // titles under 65 characters, descriptions under 160: the first of each list that fits
      title: z.title ? fill(z.title) : pick(D.titles, 65),
      description: z.description ? fill(z.description) : pick(D.descriptions, 160),
      path,
      // only the towns of content/zones.js INDEXED are in Google (14 December 2026)
      noindex: !z.index,
      image: head && ctx.ogIds?.has(head.photo.id) ? `${RP}${head.photo.id}-og.jpg` : '/stills/hero-1600.jpg',
      bodyClass: 'page-zone',
      bar: { book: 'vitres', quote: 'vitres-teintees', what: `vitres teintées, je viens ${from}` },
      extra: [ld(localBusiness(ctx)), ld(serviceLd), ld(faqLd(faq)), ld(breadcrumbLd(b, [{ name: 'Accueil', path: '/' }, { name: 'Zones d’intervention', path: zp.path }, { name: town, path }]))].join('\n'),
    },
    body
  );
}

export function zonesIndexPage(ctx) {
  const { business: b, zonesPage: zp } = ctx;
  const sorted = [...ctx.zones].sort((a, c) => a.roadKm - c.roadKm);
  // three bands by driving time, so that a visitor finds their own town among some eighty
  const bands = [
    ['Autour de Vouvray : à moins de 20 minutes', (z) => z.minutes < 20],
    ['En Touraine : de 20 à 40 minutes', (z) => z.minutes >= 20 && z.minutes < 40],
    ['Plus loin : 40 minutes et plus', (z) => z.minutes >= 40],
  ];
  const where = (z) => `${kmOf(z)} km · ${esc(timeFr(z.minutes))} · ${esc(dirFrom((z.bearing + 180) % 360).replace(/^(au|à l’) ?/, ''))} de l’atelier`;
  const card = (z) => `<li><a href="${esc(z.href)}"><strong>${esc(z.town)}</strong><span>${where(z)}</span></a></li>`;
  // the towns without a page of their own (16 December 2026): their trip told here, at the
  // address their old page now moves to (/zones-intervention/#<anchor>, content/redirects.js)
  const fill = (z, t) => String(t).replace(/\{(\w+)\}/g, (_, k) => ({ km: kmFr(z.roadKm), crow: kmFr(z.crowKm), time: timeFr(z.minutes), dir: dirFrom(z.bearing) })[k] ?? '');
  const route = (z) => `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(`${z.town}, France`)}&destination=${encodeURIComponent(addressLine(b))}`;
  const trip = (z) => `<article class="zone-trip-card" id="${esc(z.anchor)}">
          <h3>${esc(z.town)}</h3>
          <p class="zone-trip-card__meta">${where(z)}</p>
          ${z.intro ? `<p>${esc(fill(z, z.intro))}</p>` : ''}
          <p class="zone-trip-card__route"><a href="${esc(route(z))}" rel="noopener" target="_blank">${ICONS.route} Itinéraire depuis ${esc(z.town)}</a></p>
        </article>`;
  const body = `
  <section class="section page-intro">
    <div class="container container--narrow">
      <nav class="breadcrumb" aria-label="Fil d’Ariane"><ol><li><a href="/">Accueil</a></li><li aria-current="page">Zones d’intervention</li></ol></nav>
      <h1>${esc(zp.h1)}</h1>
      <p class="lead">${esc(zp.intro)}</p>
    </div>
  </section>
  <section class="section section--tight">
    <div class="container">
      ${bands
        .map(([title, test]) => [title, sorted.filter(test)])
        .filter(([, list]) => list.length)
        .map(([title, list]) => {
          const pages = list.filter((z) => !z.folded);
          const folded = list.filter((z) => z.folded);
          return `<h2 class="zone-grid__title">${esc(title)}</h2>
      ${pages.length ? `<ul class="zone-grid">${pages.map(card).join('')}</ul>` : ''}
      ${folded.length ? `<div class="zone-trips">
        ${folded.map(trip).join('\n        ')}
      </div>` : ''}`;
        })
        .join('\n      ')}
      ${
        ctx.zonesListed?.length
          ? `<h2 class="zone-grid__title">Les autres communes autour de l’atelier</h2>
      <ul class="zone-grid zone-grid--plain">${[...ctx.zonesListed]
        .sort((a, c) => a.roadKm - c.roadKm)
        .map((z) => `<li><strong>${esc(z.town)}</strong><span>${kmFr(z.roadKm)} km · ${esc(timeFr(z.minutes))} · ${esc(dirFrom((z.bearing + 180) % 360).replace(/^(au|à l’) ?/, ''))} de l’atelier</span></li>`)
        .join('')}</ul>`
          : ''
      }
    </div>
  </section>
  ${visitBlock(ctx, { title: 'L’atelier, à Vouvray', id: 'atelier' })}
  ${ctaBand(ctx)}`;
  return page(
    ctx,
    {
      title: zp.seo.title,
      description: zp.seo.description,
      path: zp.path,
      bodyClass: 'page-zones',
      extra: [ld(localBusiness(ctx)), ld(breadcrumbLd(b, [{ name: 'Accueil', path: '/' }, { name: 'Zones d’intervention', path: zp.path }]))].join('\n'),
    },
    body
  );
}


/** « Comment nous avez-vous connus ? » (optional): boxes to tick, « Autre » opens a short text */
function howHeardField(ctx, id) {
  const opts = ctx.booking?.howHeard || [];
  if (!opts.length) return '';
  // one line, one answer (29 December 2026; six boxes to tick before): the phone's own list
  return `<div class="form__row how-heard" data-how-heard>
          <label for="${id}-choix">Comment nous avez-vous connus ? <span class="optional">(facultatif)</span></label>
          <select id="${id}-choix" name="connu"><option value="">Choisir…</option>${opts.map((o) => `<option value="${esc(o)}"${o === 'Autre' ? ' data-how-other' : ''}>${esc(o)}</option>`).join('')}</select>
          <div class="how-heard__other" data-how-text hidden><label class="visually-hidden" for="${id}">Précisez</label><input id="${id}" name="connu_autre" maxlength="120" autocomplete="off" placeholder="Précisez : salon, flyer, passage devant l’atelier…"></div>
        </div>`;
}

// ------------------------------------------------------------------------- online booking
// (content/booking.js: what can be booked; src/js/booking.js: the steps; booking/: the server)

const BOOKING_INTRO = 'Vitres teintées et feux teintés : choisissez votre prestation et votre créneau, puis réglez un acompte de 30 % ou la totalité. Paiement sécurisé par Stripe, rendez-vous confirmé aussitôt.';

/** the service named in the address is open before the first image, so that the steps under it do not
 *  jump (src/js/booking.js ticks it a moment later) */
const openNamed = `<script>for(const[a,b]of[['vitres','tint'],['feux','lights']])if(new RegExp('[?&]prestation=[^&]*'+a).test(location.search))document.querySelector('[data-block='+b+']').hidden=!1</script>`;

/** The booking page: a form that works step by step (the script fills prices and free slots). */
/** a page that lives by its script: what it says when the script does not arrive (src/js/main.js, `lost`) and, with
 *  `to`, without JavaScript */
export const lostNote = (b, to) => {
  const call = b.phone ? `, ou appelez le <a href="${telHref(b.phone)}">${esc(b.phone)}</a>` : '';
  return `<p class="notice" role="alert" data-lost hidden>Cette partie de la page n’a pas pu se charger. <a href="./">Rechargez la page</a>${call}.</p>${to ? `<noscript><p class="notice">Pour ${to}, activez JavaScript${call}.</p></noscript>` : ''}`;
};
export function reservationPage(ctx) {
  const b = ctx.business;
  const { bookingRules: R, tintFormulas, bookableVehicles, rearWindows, lightsBooking, windshieldFilms, windshieldColors } = ctx.booking;
  const open = !!R.api;
  // what the law says of each windscreen film, by the rule of the tint page: the note of the film
  // chosen is shown under the choices, and a line in the summary for a film that may not be used on
  // the road (src/js/booking.js). The iridescent film's own figure is a typical one: never quoted.
  const shields = windshieldFilms.map((f) => ({ ...f, road: roadStatus('windshield', f.vlt, { typical: f.iridescent }) }));
  const shieldNote = ({ id, road }) =>
    `<p class="road road--${road.id}" data-shield-note="${esc(id)}" hidden><strong>${esc(road.label)}</strong> ${esc(road.note.replace(/\.$/, ''))}${road.id === 'no' ? `. Sous ce seuil : ${esc(glazingPenalty)}` : ''} (<a href="/vitres-teintees/#loi-vitres-teintees">ce que dit la loi</a>).</p>`;
  const shieldLine = (f) => `<p class="road road--no" data-shield-line="${esc(f.id)}" hidden>Pare-brise à ${f.vlt} % : non autorisé sur la voie publique (${glazing.fine} €, ${glazing.points} points).</p>`;
  // the services asked for by a quote, by the name their pages give in the address (src/js/booking.js)
  const quoteOnly = Object.fromEntries(Object.values(brefs).filter((x) => !x.book && !x.quote.includes('&')).map((x) => [x.quote, x.what]));
  const radio = (name, value, label, extra = '', checked = false) =>
    `<label class="pick"><input type="radio" name="${name}" value="${esc(String(value))}"${checked ? ' checked' : ''}><span class="pick__body">${label}${extra}</span></label>`;
  const body = `
  <section class="section page-intro page-intro--tight">
    <div class="container">
      <nav class="breadcrumb" aria-label="Fil d’Ariane"><ol><li><a href="/">Accueil</a></li><li aria-current="page">Réserver</li></ol></nav>
      <h1>Réserver en ligne</h1>
      <p class="lead">${esc(BOOKING_INTRO)}</p>
      ${open ? '' : `<p class="notice" role="status">La réservation en ligne ouvre très bientôt. En attendant, <a href="/contact/">demandez votre rendez-vous</a>${b.phone ? ` ou appelez le <a href="${telHref(b.phone)}">${esc(b.phone)}</a>` : ''}.</p>`}
    </div>
  </section>
  <section class="section section--tight">
    <div class="container booking" data-booking data-api="${esc(R.api)}">
      ${lostNote(b, 'réserver en ligne')}
      <form class="booking__steps form" novalidate>
        <fieldset class="booking__step" data-step="service">
          <legend><span class="booking__num">1</span> Votre prestation</legend>
          <div class="booking__services">
            <label class="pick pick--big"><input type="checkbox" name="svc" value="tint"><span class="pick__body"><b>Vitres teintées</b><small>Films nano-céramique, de 70 % à 5 % de lumière</small></span></label>
            <label class="pick pick--big"><input type="checkbox" name="svc" value="lights"><span class="pick__body"><b>Feux teintés</b><small>Vinyle fumé, ${esc(String(lightsBooking.material.perPair.max))} € la paire</small></span></label>
          </div>
          <p class="booking__others" data-others="${esc(JSON.stringify(quoteOnly))}"><b>Covering, detailing, phares, ciel étoilé</b> : demandez votre <a href="/contact/">devis gratuit</a>, réponse sous 48\u00a0h ouvrées.</p>
          <div class="booking__block" data-block="tint" hidden>
            <p class="booking__label">Votre véhicule</p>
            ${carField({ hint: 'Écrivez son nom, ou choisissez sa catégorie.', small: true })}
            <div class="picks picks--vehicles">${bookableVehicles.map((v) => radio('vehicle', v.id, `<b>${esc(v.label)}</b>`, `<small>${v.wholeRear ? 'lunette en partie ou entière' : `ex. ${esc((v.models || [v.example]).join(', '))}`}</small>`)).join('')}</div>
            <p class="form__hint">Prix confirmé à l’atelier, une fois la voiture vue. ${esc(ctx.pricing.tintOnQuote.join(", "))} : forfait spécifique, <a href="/contact/">sur devis</a>.</p>
            <p class="booking__label">Formule</p>
            <div class="picks picks--formulas">${tintFormulas.map((f) => radio('formula', f.id, `<b>${esc(f.label)}</b><small>${esc(f.text)}</small>`, `<span class="pick__meta"><span data-formula-price="${f.id}"></span></span>`)).join('')}</div>
            <div data-rearwindow hidden>
              <p class="booking__label">Lunette arrière de la Tesla Model 3</p>
              <div class="picks picks--formulas">${rearWindows.map((r, i) => radio('rearWindow', r.id, `<b>${esc(r.label)}</b><small>${esc(r.text)}</small>`, `<span class="pick__meta">${r.extra ? `+${r.extra} €` : 'inclus'}</span>`, i === 0)).join('')}</div>
              <p class="form__hint">La lunette de la Model 3 remonte jusqu’au toit vitré : on la teinte jusqu’à la bande foncée d’origine (créneau de 2 h), ou en entier (la journée : dépôt à 8 h, restitution à 17 h). <a href="/vitres-teintees-tesla-model-3/">Les deux forfaits en détail</a>.</p>
            </div>
            <p class="form__hint">La teinte se choisit avec vous à l’atelier, le jour du rendez-vous, en comparant les films sur votre voiture.</p>
            <p class="form__hint" data-front-note hidden>Vitres avant : la loi demande au moins ${glazing.frontMin} % de lumière, vitre et film compris (<a href="/vitres-teintees/#loi-vitres-teintees">le détail</a>). Notre film le plus clair laisse passer 70 %, et la vitre d’origine en retient déjà une partie : une mesure sur votre voiture dit si la pose est possible.</p>
            <p class="booking__label">Pare-brise <span class="optional">(en option, dans le même créneau)</span></p>
            <div class="picks picks--windshield">${radio('windshield', '', '<b>Sans</b>', '', true)}${windshieldFilms.map((f) => radio('windshield', f.id, `<b>${esc(f.label)}</b>`, `<span class="pick__meta">+${f.price} €</span>`)).join('')}</div>
            <div class="road-notes" aria-live="polite">${shields.map(shieldNote).join('')}</div>
            <div class="picks picks--colors" data-iridescent hidden>${windshieldColors.map((c, i) => radio('color', c.id, `<i class="swatch" style="background:${esc(c.swatch)}"></i><b>${esc(c.label)}</b>`, '', i === 0)).join('')}</div>
          </div>
          <div class="booking__block" data-block="lights" hidden>
            <p class="booking__label">Feux à teinter</p>
            <div class="picks">${lightsBooking.pairs.map((p, i) => radio('pairs', p.id, `<b>${esc(p.label)}</b>`, `<span class="pick__meta">${lightsBooking.material.perPair.max * p.count} €</span>`, i === 0)).join('')}</div>
            <p class="form__hint">La teinte (fumé léger ou foncé) se choisit avec vous le jour du rendez-vous. PPF teinté (plus épais, protège des petits impacts) : <a href="/feux-arriere-teintes/">sur devis</a>.</p>
            <div class="road-notes"><p class="road road--no"><strong>Non conforme sur la voie publique.</strong> Un film modifie la lumière d’un feu homologué : contravention, immobilisation de la voiture et contre-visite au contrôle technique sont possibles. Vous signez une décharge à l’atelier avant la pose.</p></div>
          </div>
          ${openNamed}
        </fieldset>

        <fieldset class="booking__step" data-step="slot" disabled>
          <legend><span class="booking__num">2</span> Date et heure</legend>
          <div class="cal" data-cal>
            <div class="cal__head"><button type="button" class="cal__nav" data-cal-prev aria-label="Mois précédent">‹</button><p class="cal__month" data-cal-month aria-live="polite"></p><button type="button" class="cal__nav" data-cal-next aria-label="Mois suivant">›</button></div>
            <div class="cal__grid" data-cal-grid role="group" aria-label="Choisir un jour"></div>
            <p class="cal__status" data-cal-status role="status"></p>
          </div>
          <div class="times" data-times hidden>
            <p class="booking__label" data-times-title tabindex="-1"></p>
            <div class="times__groups" data-times-list></div>
          </div>
        </fieldset>

        <fieldset class="booking__step" data-step="contact" disabled>
          <legend><span class="booking__num">3</span> Vos coordonnées</legend>
          <div class="form__row form__row--2 form__row--pair">
            <div><label for="b-first">Prénom <span class="req" aria-hidden="true">*</span></label><input id="b-first" name="firstName" autocomplete="given-name" required></div>
            <div><label for="b-last">Nom <span class="req" aria-hidden="true">*</span></label><input id="b-last" name="lastName" autocomplete="family-name" required></div>
          </div>
          <div class="form__row form__row--2">
            <div><label for="b-email">E-mail <span class="req" aria-hidden="true">*</span></label><input id="b-email" name="email" type="email" autocomplete="email" required></div>
            <div><label for="b-phone">Téléphone <span class="req" aria-hidden="true">*</span></label><input id="b-phone" name="phone" type="tel" autocomplete="tel" inputmode="tel" required></div>
          </div>
          <div class="form__row form__row--2 form__row--pair">
            <div><label for="b-make">Marque <span class="req" aria-hidden="true">*</span></label><input id="b-make" name="carMake" placeholder="ex. Peugeot" autocomplete="off" required></div>
            <div><label for="b-vehicle">Modèle <span class="req" aria-hidden="true">*</span></label><input id="b-vehicle" name="carModel" placeholder="ex. 308 SW" autocomplete="off" required></div>
          </div>
          <div class="form__row form__row--2 form__row--pair">
            <div><label for="b-year">Année <span class="optional">(option)</span></label><input id="b-year" name="carYear" inputmode="numeric" maxlength="4" pattern="(19|20)[0-9]{2}" placeholder="ex. 2021" autocomplete="off"></div>
            <div><label for="b-plate">Plaque <span class="optional">(option)</span></label><input id="b-plate" name="plate" autocomplete="off" placeholder="AB-123-CD" style="text-transform:uppercase"></div>
          </div>
          <div class="form__row"><label for="b-msg">Un message pour l’atelier <span class="optional">(facultatif)</span></label><textarea id="b-msg" name="message" rows="3"></textarea></div>
          ${howHeardField(ctx, 'b-connu-autre')}
        </fieldset>

        <fieldset class="booking__step" data-step="pay" disabled>
          <legend><span class="booking__num">4</span> Paiement</legend>
          <div class="form__row referral" data-referral>
            <label for="b-code">Code promo, parrainage ou carte Premium <span class="optional">(facultatif)</span></label>
            <div class="referral__row"><input id="b-code" name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="20" placeholder="ex. JEAN-7K2QX, PREMIUM-…"><button class="btn btn--ghost" type="button" data-referral-apply>Appliquer</button></div>
            <p class="form__hint">Un seul code par réservation : code promo, code de parrainage et carte Premium ne se cumulent pas.</p>
            <p class="referral__status" data-referral-status aria-live="polite"></p>
            <p class="referral__deadline" data-code-deadline hidden></p>
          </div>
          <details class="form__row gift-field" data-gift-field>
            <summary><span class="gift-field__icon" aria-hidden="true"></span>Vous avez une carte cadeau ?</summary>
            <div class="gift-field__body">
              <label for="b-gift">Code de la carte cadeau</label>
              <div class="referral__row"><input id="b-gift" name="gift" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="20" placeholder="CADEAU-····-····"><button class="btn btn--ghost" type="button" data-gift-apply>Appliquer</button></div>
              <p class="form__hint">Elle se cumule avec un code : c’est un moyen de paiement. Le solde reste sur la carte.</p>
              <p class="referral__status" data-gift-status aria-live="polite"></p>
            </div>
          </details>
          <div class="picks picks--pay">
            <label class="pick pick--big"><input type="radio" name="mode" value="deposit" checked><span class="pick__body"><b>Acompte de 30 %<span data-priced hidden> : <span data-pay-deposit></span></span></b><small data-mode-note="deposit">Le reste<span data-priced hidden>, <span data-pay-rest></span>,</span> se règle à l’atelier</small><small class="pick__gift" data-gift-note="deposit" hidden></small></span></label>
            <label class="pick pick--big"><input type="radio" name="mode" value="full"><span class="pick__body"><b>Totalité<span data-priced hidden> : <span data-pay-total></span></span></b><small data-mode-note="full">Plus rien à régler le jour du rendez-vous</small><small class="pick__gift" data-gift-note="full" hidden></small></span></label>
          </div>
          <label class="check"><input type="checkbox" name="terms" required> <span>J’accepte les <a href="/conditions-reservation/" target="_blank" rel="noopener">conditions de réservation</a> : passé le délai de rétractation de 14 jours, l’acompte n’est pas remboursé, mais il est conservé pour une nouvelle date si je préviens au moins ${R.moveHours} h avant ; en cas de retard, je préviens l’atelier (sans nouvelles au-delà de ${R.lateMinutes} minutes, le rendez-vous ne peut pas être maintenu).</span></label>
          <label class="check" data-early hidden><input type="checkbox" name="early"> <span>Je demande que la prestation soit réalisée à la date choisie, avant la fin du délai de rétractation de 14 jours.</span></label>
          <p class="form__summary" role="alert" data-error hidden></p>
          <button class="btn btn--primary btn--lg booking__pay" type="submit" disabled data-pay>Payer <span data-pay-amount></span></button>
          ${paySafe()}
        </fieldset>
      </form>

      <aside class="booking__summary" aria-label="Récapitulatif" data-summary>
        <div class="booking__preview"><img data-preview data-v="${esc(tintPicturesQuery())}" alt="" width="960" height="600" loading="lazy" decoding="async" hidden></div>
        <h2 class="booking__title">Récapitulatif</h2>
        <ul class="booking__items" data-items><li class="booking__empty">Choisissez une prestation.</li></ul>
        ${shields.filter((f) => f.road.id === 'no').map(shieldLine).join('')}
        <p class="road road--no" data-lights-line hidden>Feux teintés : non conformes sur la voie publique, décharge à signer avant la pose.</p>
        <dl class="booking__totals">
          <div data-priced hidden><dt>Durée</dt><dd data-duration></dd></div>
          <div data-discount-row hidden><dt data-discount-label>Remise</dt><dd data-discount></dd></div>
          <div data-priced hidden><dt>Total</dt><dd data-total></dd></div>
          <div data-priced hidden><dt>Acompte 30 %</dt><dd data-deposit></dd></div>
          <div data-gift-row hidden><dt>Carte cadeau</dt><dd data-gift-amount></dd></div>
          <div class="booking__now" data-now-row hidden><dt>À payer maintenant</dt><dd data-now></dd></div>
          <div><dt>Rendez-vous</dt><dd data-when>à choisir</dd></div>
        </dl>
        <p class="booking__where">${esc(b.name)} · ${esc(addressLine(b))}</p>
      </aside>
      <div class="action-bar book-bar" data-book-bar>
        <p class="book-bar__sum"><b data-bar-main>Étape 1 sur 4</b><small data-bar-info>Votre prestation</small></p>
        <p class="book-bar__help" data-bar-help>${b.phone ? `<a href="${telHref(b.phone)}" aria-label="Appeler l’atelier">${LINE.phone}</a>` : ''}${b.whatsapp ? `<a href="${esc(whatsappHref(b))}" rel="noopener" target="_blank" aria-label="Écrire sur WhatsApp">${LINE.chat}</a>` : ''}</p>
        <button class="btn btn--primary" type="button" data-bar-next hidden></button>
      </div>
    </div>
  </section>`;
  return page(
    ctx,
    {
      title: `Réserver vitres ou feux teintés près de Tours | ${b.name}`,
      description: `Réservez en ligne vos vitres ou feux teintés à l’atelier ${b.name} de Vouvray, près de Tours : créneau en direct, acompte de 30 %, paiement sécurisé.`,
      path: '/reservation/',
      noindex: !open,
      bar: false,
    },
    body
  );
}

/** After the payment: what was booked, read from the server (Stripe session). */
/** /devis/?n=12&t=…: the client accepts a quote from the button of its e-mail (src/js/quote-accept.js) */
export function quoteAcceptPage(ctx) {
  const b = ctx.business;
  const body = `
  <section class="section page-intro">
    <div class="container container--narrow booking-done" data-quote-accept data-api="${esc(ctx.booking?.bookingRules?.api || '')}">
      <p class="kicker">Devis</p>
      <h1 data-qa-title>Votre devis</h1>
      <p class="lead" data-qa-lead>Chargement de votre devis…</p>
      ${lostNote(b)}
      <noscript><p class="lead">Pour accepter votre devis ici, activez JavaScript ; ou répondez simplement à notre e-mail${b.phone ? `, ou appelez le <a href="${telHref(b.phone)}">${esc(b.phone)}</a>` : ''}.</p></noscript>
      <div class="booking-done__card" data-qa-card hidden>
        <ul class="booking__items" data-qa-items></ul>
        <p class="qa-files" data-qa-files hidden><a class="btn btn--ghost btn--sm" data-qa-pdf href="#" download>Télécharger le devis (PDF)</a><a class="btn btn--ghost btn--sm" data-qa-print href="#" target="_blank" rel="noopener">Imprimer</a></p>
        <div class="ctas"><button class="btn btn--primary" type="button" data-qa-book hidden>Choisir mon rendez-vous</button><button class="btn btn--primary" type="button" data-qa-accept hidden>J’accepte ce devis</button></div>
        <p class="qa-alt" data-qa-alt hidden><button class="link-btn" type="button" data-qa-accept-only>Accepter sans réserver maintenant : l’atelier vous appelle pour fixer la date</button></p>
      </div>
      <div class="booking-done__card qa-slots" data-qa-slots hidden>
        <h2>Choisissez votre rendez-vous</h2>
        <p class="dim" data-qa-slots-lead>Chargement des créneaux libres…</p>
        <details class="form__row gift-field qa-codes" data-qa-codes>
          <summary><span class="gift-field__icon" aria-hidden="true"></span>Un code promo ou une carte cadeau ?</summary>
          <div class="gift-field__body">
            <label for="qa-code">Code promo</label>
            <div class="referral__row"><input id="qa-code" data-qa-code autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="20" placeholder="Votre code"></div>
            <label for="qa-gift">Carte cadeau ou bon d’achat</label>
            <div class="referral__row"><input id="qa-gift" data-qa-gift autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="20" placeholder="CADEAU-····-····"><button class="btn btn--ghost" type="button" data-qa-apply>Appliquer</button></div>
            <p class="form__hint">Un code promo et une carte cadeau se cumulent (une seule carte par rendez-vous). La carte se déduit de l’acompte, le solde reste dessus.</p>
            <p class="referral__status" data-qa-codes-msg aria-live="polite"></p>
          </div>
        </details>
        <div class="cal" data-qa-cal>
          <div class="cal__head"><button type="button" class="cal__nav" data-cal-prev aria-label="Mois précédent">‹</button><p class="cal__month" data-cal-month aria-live="polite"></p><button type="button" class="cal__nav" data-cal-next aria-label="Mois suivant">›</button></div>
          <div class="cal__grid" data-cal-grid role="group" aria-label="Choisir un jour"></div>
          <p class="cal__status" data-cal-status role="status"></p>
        </div>
        <div class="times" data-qa-times hidden>
          <p class="booking__label" data-qa-times-title tabindex="-1"></p>
          <div class="times__groups" data-qa-times-list></div>
        </div>
        <div data-qa-pay hidden>
          <p class="qa-chosen" data-qa-chosen></p>
          <ul class="booking__items qa-sum" data-qa-sum hidden></ul>
          <label class="check"><input type="checkbox" data-qa-terms> <span>J’accepte les <a href="/conditions-reservation/" target="_blank" rel="noopener">conditions de réservation</a> : passé le délai de rétractation de 14 jours, l’acompte n’est pas remboursé, mais il est conservé pour une nouvelle date si je préviens au moins ${ctx.booking?.bookingRules?.moveHours || 72} h avant ; en cas de retard, je préviens l’atelier.</span></label>
          <label class="check" data-qa-early hidden><input type="checkbox"> <span>Je demande que la prestation soit réalisée à la date choisie, avant la fin du délai de rétractation de 14 jours.</span></label>
          <div class="ctas"><button class="btn btn--primary" type="button" data-qa-go>Payer l’acompte</button></div>
          <p class="dim" data-qa-msg role="alert"></p>
        </div>
      </div>
      <p>Une question, une remarque ? Répondez simplement à notre e-mail : votre message arrive directement à l’atelier. Ou ${b.phone ? `appelez le <a href="${telHref(b.phone)}">${esc(b.phone)}</a>` : ''}${b.phone && b.email ? ', ou écrivez à ' : ''}${b.email ? `<a href="mailto:${esc(b.email)}">${esc(b.email)}</a>` : ''}.</p>
    </div>
  </section>`;
  return page(ctx, { title: 'Votre devis | SOLAR CAR 37', description: 'Accepter votre devis SOLAR CAR 37.', path: '/devis/', noindex: true }, body);
}

export function reservationDonePage(ctx) {
  const b = ctx.business;
  const body = `
  <section class="section page-intro">
    <div class="container container--narrow booking-done" data-booking-done data-api="${esc(ctx.booking.bookingRules.api)}" data-address="${esc(addressLine(b))}" data-name="${esc(b.name)}">
      <p class="kicker">Réservation</p>
      <h1 data-done-title>Votre réservation</h1>
      <p class="lead" data-done-lead>Vérification du paiement…</p>
      ${lostNote(b)}
      <div class="booking-done__card" data-done-card hidden>
        <p class="booking-done__when" data-done-when></p>
        <ul class="booking__items" data-done-items></ul>
        <dl class="booking__totals" data-done-totals></dl>
        <p class="booking__where">${esc(b.name)} · ${esc(addressLine(b))}</p>
        <div class="ctas"><button type="button" class="btn btn--primary" data-done-ics>Ajouter à mon agenda</button><a class="btn btn--ghost" href="${esc(placeLinks(b).google)}" rel="noopener" target="_blank">${ICONS.route} Itinéraire</a></div>
      </div>
      <p>Une question ? ${b.phone ? `<a href="${telHref(b.phone)}">${esc(b.phone)}</a>` : ''}${b.phone && b.email ? ' · ' : ''}${b.email ? `<a href="mailto:${esc(b.email)}">${esc(b.email)}</a>` : ''}</p>
    </div>
  </section>`;
  return page(ctx, { title: `Réservation | ${b.name}`, description: BOOKING_INTRO, path: '/reservation/confirmee/', noindex: true }, body);
}

/** The terms of online booking (deposit, cancellation, withdrawal). */
export function bookingTermsPage(ctx) {
  const b = ctx.business;
  const R = ctx.booking.bookingRules;
  const pct = Math.round(R.depositRate * 100);
  const body = `
  <section class="section page-intro">
    <div class="container container--narrow prose">
      <nav class="breadcrumb" aria-label="Fil d’Ariane"><ol><li><a href="/">Accueil</a></li><li><a href="/reservation/">Réserver</a></li><li aria-current="page">Conditions de réservation</li></ol></nav>
      <h1>Conditions de réservation en ligne</h1>
      <p class="lead">Ces conditions s’appliquent aux rendez-vous pris sur ce site pour la pose de vitres teintées et de feux teintés à l’atelier ${esc(b.name)}, ${esc(addressLine(b))}, ainsi qu’aux <a href="#cartes-cadeaux">cartes cadeaux</a> et à <a href="#premium">${esc(premium.name)}</a>.</p>
      <h2>Prix et rendez-vous</h2>
      <p>Les prix affichés sont des prix nets : l’atelier, en micro-entreprise, ne facture pas de TVA (${esc(vatNote)}). Ils correspondent au véhicule et à la prestation choisis lors de la réservation. Le rendez-vous est confirmé dès le paiement en ligne accepté : il est alors réservé pour vous dans l’agenda de l’atelier. Si le véhicule présenté ne correspond pas à celui indiqué, ou si son état ne permet pas la pose (ancien film à retirer, vitre endommagée), l’atelier vous propose un ajustement du prix avant toute intervention ; si vous le refusez, les sommes versées vous sont remboursées.</p>
      <h2>Acompte ou paiement complet</h2>
      <p>À la réservation, vous réglez soit un acompte de ${pct} % du prix total, soit la totalité. Le solde éventuel se règle à l’atelier le jour du rendez-vous. Le paiement en ligne est traité par Stripe ; ${esc(b.name)} n’a jamais accès à vos données bancaires. Un reçu vous est envoyé par e-mail.</p>
      <h2>Annulation et report</h2>
      <ul>
        <li>Votre acompte réserve votre créneau : <strong>passé le délai de rétractation de 14 jours, il n’est pas remboursable</strong>.</li>
        <li>Un empêchement ? Prévenez-nous <strong>au moins ${R.moveHours} heures avant</strong> le rendez-vous : nous choisissons ensemble une nouvelle date, et votre acompte (ou votre paiement complet) est conservé pour ce nouveau rendez-vous.</li>
        <li>Annulation à moins de ${R.moveHours} heures du rendez-vous, ou absence sans prévenir : l’acompte reste acquis à l’atelier, qui avait bloqué ce créneau pour vous ; le reste d’un paiement complet vous est remboursé.</li>
        <li><strong>Ponctualité</strong> : votre créneau vous est réservé, et un autre client arrive souvent juste après vous. Un imprévu, un bouchon ? Ça arrive à tout le monde : prévenez-nous simplement par téléphone ou par message, et nous nous organisons. Sans nouvelles de votre part au-delà de ${R.lateMinutes} minutes de retard, nous ne pourrons malheureusement pas maintenir le rendez-vous, et l’acompte sera conservé.</li>
        <li>Ces règles s’appliquent sous réserve du droit de rétractation d’une réservation faite en ligne (ci-dessous).</li>
        <li>Si l’atelier doit annuler ou déplacer votre rendez-vous, vous choisissez une nouvelle date ou le remboursement intégral.</li>
      </ul>
      <p>Pour annuler ou déplacer un rendez-vous : ${b.phone ? `<a href="${telHref(b.phone)}">${esc(b.phone)}</a>` : ''}${b.phone && b.email ? ' ou ' : ''}${b.email ? `<a href="mailto:${esc(b.email)}">${esc(b.email)}</a>` : ''}.</p>
      <h2>Droit de rétractation</h2>
      <p>Une réservation faite en ligne vous donne un délai de rétractation de 14 jours à compter de sa confirmation (articles L221-18 et suivants du Code de la consommation). Pendant ce délai, vous pouvez annuler sans motif et être intégralement remboursé. Si votre rendez-vous a lieu avant la fin de ce délai, vous demandez expressément, lors de la réservation, que la prestation soit réalisée à la date choisie ; une fois la prestation entièrement réalisée, vous ne pouvez plus exercer ce droit (article L221-28).</p>
      <p>Pour vous rétracter, envoyez-nous une déclaration claire${b.email ? ` à <a href="mailto:${esc(b.email)}">${esc(b.email)}</a>` : ''} (vous pouvez utiliser le modèle ci-dessous, sans obligation). Nous vous remboursons dans les 14 jours, par le même moyen de paiement.</p>
      <div class="note"><p><strong>Formulaire de rétractation</strong> (à compléter et renvoyer uniquement si vous souhaitez vous rétracter)</p>
      <p>À l’attention de ${esc(b.name)}${b.legalName ? `, ${esc(b.legalName)}` : ''}, ${esc(b.address.street)}, ${esc(b.address.postalCode)} ${esc(b.address.city)}${b.email ? `, ${esc(b.email)}` : ''} :<br>
      Je vous notifie par la présente ma rétractation du contrat portant sur la prestation de services ci-dessous :<br>
      Réservé le : …<br>Nom du client : …<br>Adresse du client : …<br>Signature du client (uniquement en cas de notification du présent formulaire sur papier) : …<br>Date : …</p></div>
      <h2>Réglementation</h2>
      <p>À l’avant, la loi impose qu’au moins ${glazing.frontMin} % de la lumière traverse le vitrage complet, film compris. Le respect de ce seuil dépend du film et de la vitre d’origine : il se mesure sur la voiture.${(ctx.booking.windshieldFilms || []).filter((f) => f.vlt < glazing.frontMin).map((f) => ` Un film de pare-brise à ${f.vlt} % est en dessous : il n’est pas autorisé sur la voie publique, et la page de réservation le dit au moment du choix.`).join('')} Voir <a href="/vitres-teintees/#loi-vitres-teintees">ce que dit la loi sur les vitres teintées</a>.</p>
      <p>Des feux teintés ne sont pas conformes pour circuler sur la voie publique : contravention, immobilisation du véhicule et contre-visite au contrôle technique sont possibles. Le client en est informé et signe une décharge avant la pose.</p>
      <h2>Parrainage</h2>
      <p>Après son rendez-vous, chaque client reçoit un code de parrainage personnel : il donne ${R.referral.amount} € de remise sur une prestation de l’atelier, à offrir à un proche ou à garder pour une autre voiture. Il se saisit à l’étape du paiement de la réservation en ligne, ou se donne à l’atelier. Il s’utilise une seule fois, pendant ${R.referral.months} mois ; il n’est ni cumulable avec un autre code, ni remboursable, ni échangeable contre de l’argent. La remise est déduite du total, et l’acompte de ${pct} % porte sur le montant restant.</p>
      <h2 id="codes-promo">Codes promo</h2>
      <p>Les conditions de chaque code promo (remise, prestations concernées, dates et nombre d’utilisations) sont annoncées avec le code, sur le site ou dans la publicité. Sauf mention contraire, un code est valable pour une réservation en ligne réglée (acompte ou totalité) ou une demande de devis envoyée entre sa date de début (0 h) et sa date de fin (23 h 59, heure de Paris), quelle que soit la date du rendez-vous. Vitres teintées et feux teintés : le code se saisit à l’étape du paiement de la réservation en ligne, la remise est déduite du total et l’acompte de ${pct} % porte sur le montant restant. Autres prestations (detailing, ciel étoilé, covering, déchromage, rénovation de phares…) : le code s’indique dans la <a href="/contact/">demande de devis</a>, et la remise s’applique au prix du devis établi pour cette demande. Un seul code par réservation ou par devis : un code promo ne se cumule ni avec un autre code promo, ni avec un code de parrainage. Il n’est ni remboursable, ni échangeable contre de l’argent.</p>
      <h2 id="cartes-cadeaux">Cartes cadeaux</h2>
      <p>La carte cadeau ${esc(b.name)} s’achète sur ce site, de ${eurosFr(giftCard.min)} à ${eurosFr(giftCard.max)}, ou à l’atelier. Elle est valable <strong>${giftCard.months} mois à compter de l’achat</strong> (la date de fin est indiquée sur la carte et dans l’e-mail), sur toutes les prestations de l’atelier, en une ou plusieurs fois : le montant de chaque prestation est déduit, et le solde reste disponible jusqu’à la date de fin. Elle se saisit à l’étape du paiement de la réservation en ligne (vitres et feux teintés) ou se donne à l’atelier pour les autres prestations ; si la prestation coûte plus que le solde, la différence se règle normalement. La carte cadeau est un moyen de paiement : elle se cumule avec un code promo, un code de parrainage ou la carte ${esc(premium.name)}. Elle n’est pas échangeable contre de l’argent, ni remboursable hors délai de rétractation, et le solde non utilisé à la date de fin est perdu. Vous disposez d’un délai de rétractation de 14 jours après l’achat : une carte qui n’a pas encore servi vous est alors intégralement remboursée. Une carte perdue ou un e-mail égaré : contactez l’atelier, qui vous la renvoie.</p>
      <h2 id="premium">${esc(premium.name)}</h2>
      <p>L’adhésion à ${esc(premium.name)} coûte <strong>${esc(offerEuros(premium.price))}</strong> et vaut <strong>${premium.months} mois à compter du paiement</strong>. Elle n’est pas renouvelée automatiquement et ne donne lieu à aucun prélèvement : un e-mail vous prévient ${premium.remindDays} jours avant la fin, et vous renouvelez si vous le souhaitez (une adhésion renouvelée avant la fin s’ajoute à la période en cours).</p>
      <ul>
        <li><strong>Carte nominative</strong> : elle profite à son titulaire, qui réserve et règle la prestation, pour le véhicule de son choix. Elle ne se prête pas et ne se cède pas. En ligne, le numéro de carte se saisit dans le champ « Code », en réservant avec l’adresse e-mail de la carte ; à l’atelier et sur devis, il suffit de donner son nom.</li>
        <li><strong>−${premium.percent} % sur toutes les prestations</strong> pendant la durée de l’adhésion. Comme tout code, la carte ne se cumule ni avec un code promo ni avec un code de parrainage : un seul par réservation ou par devis. Elle se combine avec une carte cadeau.</li>
        <li><strong>Niveaux et cadeaux</strong> : chaque prestation d’au moins ${esc(offerEuros(premium.countFrom))} (remise déduite) réalisée en tant que membre ouvre le niveau suivant (${premium.tiers.slice(1).map((t) => esc(t.label)).join(', ')}) et son cadeau, tel qu’annoncé sur la page ${esc(premium.name)} au moment de l’adhésion. La prestation compte le jour du rendez-vous ; un rendez-vous annulé ne compte pas. Le cadeau est remis lors du rendez-vous qui le débloque ou lors du passage suivant ; il n’est ni échangeable ni remboursable. ${premium.tiers.some((t) => t.freeYear) ? `Au niveau ${esc(premium.tiers.find((t) => t.freeYear).label)}, l’adhésion est prolongée gratuitement de ${premium.months} mois. ` : ''}Les niveaux restent acquis d’une adhésion à la suivante.</li>
        <li><strong>Offres des membres</strong> : quelques e-mails par an (avant-premières, codes réservés aux membres). Un lien dans chaque e-mail permet de ne plus les recevoir, à tout moment.</li>
      </ul>
      <p>Vous disposez d’un délai de rétractation de 14 jours après l’adhésion : si vous n’avez encore profité d’aucune remise ni d’aucun cadeau, l’adhésion vous est intégralement remboursée.</p>
      <h2>Médiation</h2>
      <p>En cas de litige, adressez d’abord une réclamation écrite à l’atelier. Si elle n’aboutit pas, vous pouvez recourir gratuitement au médiateur de la consommation${ctx.legalPage?.mediator ? ` : ${esc(ctx.legalPage.mediator.name)}${ctx.legalPage.mediator.url ? ` (<a href="${esc(ctx.legalPage.mediator.url)}" rel="noopener">${esc(ctx.legalPage.mediator.url.replace(/^https?:\/\//, '').replace(/\/$/, ''))}</a>)` : ''}` : ''}, dans l’année qui suit votre réclamation (voir les <a href="/mentions-legales/">mentions légales</a>).</p>
    </div>
  </section>`;
  return page(ctx, { title: `Conditions de réservation | ${b.name}`, description: `Acompte de ${pct} %, annulation, report et droit de rétractation pour les rendez-vous pris en ligne à l’atelier ${b.name}.`, path: '/conditions-reservation/', noindex: !R.api }, body);
}


// ------------------------------------------------------------------------- gift card & SOLAR CAR Premium
// (content/offers.js: amounts, finishes, price, levels; src/js/card3d.js: the 3D card; src/js/gift.js
// and src/js/premium.js: the forms and the pages that read the booking server; booking/: the server)

/** the thickness of a card: a few layers between its two faces, seen when it leans */
const CARD_LAYERS = [-1.3, -0.45, 0.45, 1.3].map((z) => `<i class="card3d__layer" style="--z:${z}px"></i>`).join('');
const FLIP_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M4 12a8 8 0 0 1 13.7-5.6L20 8.7M20 4v4.7h-4.7M20 12a8 8 0 0 1-13.7 5.6L4 15.3M4 20v-4.7h4.7"/></svg>';
const flipButton = (label = 'Retourner la carte') => `<button class="card3d-flip" type="button" data-card-flip aria-pressed="false">${FLIP_ICON}<span>${esc(label)}</span></button>`;
/** « 100 », « 72,50 » (the amount on the card, without its sign) */
const cardAmount = (n) => new Intl.NumberFormat('fr-FR', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }).format(n).replace(/\u202f/g, ' ');
/** « 1 000 € » (French spacing, for the text of the pages) */
const eurosFr = (n) => `${cardAmount(n)} €`;
/** the day a card bought today would end (the purchase page; the script sets it again in the browser) */
const giftUntil = () => {
  const d = new Date();
  d.setMonth(d.getMonth() + giftCard.months);
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' }).replace(/^1 /, '1er ');
};

/**
 * The gift card in 3D (front: the amount and the recipient; back: the message, the sender, the
 * code, the validity). Every field is a [data-c] the scripts fill in (src/js/card3d.js, set()).
 */
export function giftCardHtml(ctx, { amount = 100, look = 'or', to = '', sender = '', message = '', code = 'CADEAU-····-····', until = giftUntil(), flipped = false, flip = true, cls = '', hint = '' } = {}) {
  const amt = cardAmount(amount);
  const site = ctx.business.siteUrl.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
  // flip: false = a picture of the card (in a link, a teaser): it moves, it does not turn over
  const attrs = flip ? `role="group" aria-label="Carte cadeau ${esc(ctx.business.name)}"` : 'aria-hidden="true"';
  const lazy = flip ? '' : 'loading="lazy" ';
  return `<div class="card3d-stage${cls ? ` ${cls}` : ''}" data-card3d${flip ? '' : '="static"'}>
  <div class="card3d card3d--gift card3d--look-${esc(look)}${flipped ? ' is-flipped' : ''}" data-look="${esc(look)}" ${attrs}>
    <div class="card3d__tilt"><div class="card3d__flip">${CARD_LAYERS}
      <div class="card3d__face card3d__face--front"${flipped ? ' aria-hidden="true"' : ''}>
        <span class="card3d__pattern" aria-hidden="true"></span><span class="card3d__ribbon" aria-hidden="true"></span>
        <img class="card3d__logo" src="/img/brand/logo-horizontal-clair-400.webp" width="400" height="154" alt="${esc(ctx.business.name)}" ${lazy}decoding="async">
        <p class="card3d__kicker">Carte cadeau</p>
        <p class="card3d__amount"><span class="foil" data-c="amount" data-len="${amt.length}">${esc(amt)}</span><span class="card3d__cur foil">€</span></p>
        <p class="card3d__to"><span class="card3d__label">Pour</span><span class="card3d__name" data-c="to" data-empty="Vous ?">${esc(to || 'Vous ?')}</span></p>
        <img class="card3d__seal" src="/img/brand/embleme-256.webp" width="256" height="256" alt="" ${lazy}decoding="async">
        <span class="card3d__sheen" aria-hidden="true"></span>
      </div>
      <div class="card3d__face card3d__face--back"${flipped ? '' : ' aria-hidden="true"'}>
        <span class="card3d__pattern" aria-hidden="true"></span><span class="card3d__stripe" aria-hidden="true"></span>
        <p class="card3d__message" data-c="message" data-empty="Un petit mot pour accompagner votre cadeau…">${esc(message || 'Un petit mot pour accompagner votre cadeau…')}</p>
        <p class="card3d__from"><span class="card3d__label">De la part de</span><span class="card3d__name" data-c="sender" data-empty="…">${esc(sender || '…')}</span></p>
        <p class="card3d__code"><span class="card3d__label">Code</span><span data-c="code">${esc(code)}</span></p>
        <p class="card3d__valid"><span>Valable jusqu’au <span data-c="until">${esc(until)}</span></span><span>${esc(site)}</span></p>
        <span class="card3d__sheen" aria-hidden="true"></span>
      </div>
    </div></div>
  </div>
  ${flip ? flipButton() : ''}${hint ? `<p class="card3d-hint">${esc(hint)}</p>` : ''}
</div>`;
}

/**
 * The SOLAR CAR Premium card in 3D: black brushed metal for every member, lit by the neon of the
 * member's level (content/offers.js, premium.tiers: --lvl). Front: the level, the number, the
 * name, the dates; back: what the card gives, the workshop.
 */
export function premiumCardHtml(ctx, { name = '', number = 'PREMIUM-····-····', since = '', until = '', tier = premium.tiers[0], flipped = false, flip = true, cls = '', hint = '' } = {}) {
  const b = ctx.business;
  const attrs = flip ? `role="group" aria-label="Carte ${esc(premium.name)}"` : 'aria-hidden="true"';
  const lazy = flip ? '' : 'loading="lazy" ';
  return `<div class="card3d-stage card3d-stage--premium${cls ? ` ${cls}` : ''}" data-card3d${flip ? '' : '="static"'}>
  <div class="card3d card3d--premium${flipped ? ' is-flipped' : ''}" data-tier="${esc(tier.id)}" style="--lvl:${esc(tier.color)}" ${attrs}>
    <div class="card3d__tilt"><div class="card3d__flip">${CARD_LAYERS}
      <div class="card3d__face card3d__face--front"${flipped ? ' aria-hidden="true"' : ''}>
        <span class="card3d__pattern" aria-hidden="true"></span><span class="card3d__neon" aria-hidden="true"></span>
        <img class="card3d__logo" src="/img/brand/logo-horizontal-clair-400.webp" width="400" height="154" alt="${esc(b.name)}" ${lazy}decoding="async">
        <p class="card3d__lvl"><i aria-hidden="true"></i><span data-c="tier">${esc(tier.label)}</span></p>
        <span class="card3d__chip" aria-hidden="true"></span>
        <p class="card3d__word foil">Premium</p>
        <p class="card3d__number engraved" data-c="number">${esc(number)}</p>
        <p class="card3d__holder"><span class="card3d__label">Membre</span><span class="card3d__name engraved" data-c="name" data-empty="Votre nom">${esc(name || 'Votre nom')}</span></p>
        <p class="card3d__dates"><span><span class="card3d__label">Depuis</span><span data-c="since" data-empty="··/··">${esc(since || '··/··')}</span></span><span><span class="card3d__label">Valable</span><span data-c="until" data-empty="··/··">${esc(until || '··/··')}</span></span></p>
        <span class="card3d__sheen" aria-hidden="true"></span>
      </div>
      <div class="card3d__face card3d__face--back"${flipped ? '' : ' aria-hidden="true"'}>
        <span class="card3d__pattern" aria-hidden="true"></span><span class="card3d__stripe" aria-hidden="true"></span>
        <p class="card3d__perks"><b>−${premium.percent} %</b> sur toutes les prestations, toute l’année<br>Offres réservées aux membres<br>Un cadeau à chaque niveau</p>
        <p class="card3d__sign"><span class="card3d__label">Carte nominative</span><span class="card3d__name" data-c="name" data-empty="Votre nom">${esc(name || 'Votre nom')}</span></p>
        <p class="card3d__valid"><span data-c="number">${esc(number)}</span><span>${esc(b.phone || '')}</span></p>
        <img class="card3d__seal" src="/img/brand/embleme-256.webp" width="256" height="256" alt="" ${lazy}decoding="async">
        <span class="card3d__sheen" aria-hidden="true"></span>
      </div>
    </div></div>
  </div>
  ${flip ? flipButton() : ''}${hint ? `<p class="card3d-hint">${esc(hint)}</p>` : ''}
</div>`;
}

/** where a gift card can be spent: every service of the site */
const giftServicesList = (ctx) =>
  `<ul class="offer-services">${ctx.services
    .filter((s) => !s.sub)
    .map((s) => `<li><a href="/${s.slug}/"><b>${esc(s.name)}</b><span>${esc(s.short)}</span></a></li>`)
    .join('')}</ul>`;

const GIFT_FAQ = (ctx) => [
  { q: 'Combien de temps la carte est-elle valable ?', a: `${giftCard.months} mois à compter de l’achat. La date de fin est écrite au dos de la carte et dans l’e-mail.` },
  { q: 'Sur quoi peut-on l’utiliser ?', a: `Sur toutes les prestations de l’atelier : ${ctx.services.filter((s) => !s.sub).map((s) => s.name.toLowerCase()).join(', ')}. Pour les vitres et les feux teintés, elle se saisit directement en réservant en ligne ; pour le reste, il suffit de donner le code à l’atelier.` },
  { q: 'Peut-on l’utiliser en plusieurs fois ?', a: 'Oui. Le montant de la prestation est déduit de la carte, et le solde reste disponible pour une prochaine fois, jusqu’à la date de fin.' },
  { q: 'Et si la prestation coûte plus que la carte ?', a: 'La carte est déduite, et la différence se règle comme d’habitude : en ligne au moment de réserver, ou à l’atelier.' },
  { q: 'Se cumule-t-elle avec un code promo ou la carte Premium ?', a: 'Oui : la carte cadeau est un moyen de paiement, pas une remise. Elle se combine avec un code promo, un code de parrainage ou la carte Premium.' },
  { q: 'Quand le destinataire la reçoit-il ?', a: 'À vous de choisir : vous la recevez tout de suite pour l’imprimer ou la transférer vous-même, ou nous l’envoyons directement au destinataire le jour et à l’heure que vous indiquez, à la minute près.' },
  { q: 'Et si le code est perdu ?', a: `Pas d’inquiétude : contactez l’atelier${ctx.business.phone ? ` au ${ctx.business.phone}` : ''}, nous vous renvoyons la carte.` },
];

/** /carte-cadeau/: choose, personalise and buy a gift card (src/js/gift.js, startGift) */
export function giftPage(ctx) {
  const b = ctx.business;
  const api = ctx.booking?.bookingRules?.api || '';
  const faq = GIFT_FAQ(ctx);
  const first = 100;
  const step = (n, title, inner, extra = '') => `<fieldset class="offer-step"${extra}><legend><span class="offer-step__num">0${n}</span>${title}</legend>${inner}</fieldset>`;
  const body = `
  <section class="section page-intro offer-intro">
    <div class="container">
      <nav class="breadcrumb" aria-label="Fil d’Ariane"><ol><li><a href="/">Accueil</a></li><li aria-current="page">Carte cadeau</li></ol></nav>
      <p class="kicker">Carte cadeau</p>
      <h1>Un cadeau <em>pour sa voiture</em></h1>
      <p class="lead">Vitres teintées, feux fumés, detailing, ciel étoilé… La carte cadeau ${esc(b.name)} s’imprime ou s’envoie par e-mail. Elle s’utilise sur toutes nos prestations, en une ou plusieurs fois, pendant un an.</p>
      <ul class="offer-points"><li>Toutes les prestations</li><li>Valable ${giftCard.months} mois</li><li>En une ou plusieurs fois</li><li>Imprimable ou envoyée le jour J</li></ul>
    </div>
  </section>
  <section class="section section--tight">
    <div class="container offer" data-gift data-api="${esc(api)}">
      <div class="offer__stage">
        ${giftCardHtml(ctx, { amount: first, hint: 'Touchez la carte pour la retourner : le message est au dos.' })}
      </div>
      ${lostNote(b, 'acheter une carte cadeau en ligne')}
      <form class="form offer__form" novalidate>
        ${step(1, 'Le montant', `<div class="amounts">${giftCard.amounts.map((a) => `<label class="amount"><input type="radio" name="amount" value="${a}"${a === first ? ' checked' : ''}><span>${esc(offerEuros(a))}</span></label>`).join('')}<label class="amount"><input type="radio" name="amount" value="libre"><span>Autre</span></label></div>
          <div class="amount-free" data-free hidden><label for="g-free">Montant libre <span class="optional">(de ${eurosFr(giftCard.min)} à ${eurosFr(giftCard.max)})</span></label><div class="input-eur"><input id="g-free" name="free" inputmode="decimal" autocomplete="off" placeholder="80"><span aria-hidden="true">€</span></div></div>`)}
        ${step(2, 'La finition', `<div class="looks">${giftCard.looks.map((l, i) => `<label class="look"><input type="radio" name="look" value="${esc(l.id)}"${i === 0 ? ' checked' : ''}><span class="look__body"><i class="look__swatch look__swatch--${esc(l.id)}" aria-hidden="true"></i><b>${esc(l.label)}</b><small>${esc(l.text)}</small></span></label>`).join('')}</div>`)}
        ${step(3, 'Le petit mot', `<div class="form__row form__row--2"><div><label for="g-to">Pour</label><input id="g-to" name="to" maxlength="40" autocomplete="off" placeholder="Prénom du destinataire"></div><div><label for="g-sender">De la part de</label><input id="g-sender" name="sender" maxlength="60" autocomplete="off" placeholder="Vos prénoms, la famille…"></div></div>
          <div class="form__row"><label for="g-msg">Message <span class="optional">(facultatif)</span></label><textarea id="g-msg" name="message" rows="3" maxlength="${giftCard.messageMax}" placeholder="Joyeux anniversaire ! Pour que ta voiture brille autant que toi."></textarea><p class="form__hint"><span data-count>0</span> / ${giftCard.messageMax} caractères · écrit au dos de la carte</p></div>`)}
        ${step(4, 'L’envoi', `<div class="picks picks--pay offer-picks"><label class="pick pick--big"><input type="radio" name="delivery" value="moi" checked><span class="pick__body"><b>Je l’offre moi-même</b><small>Vous recevez la carte par e-mail tout de suite, à imprimer ou à transférer.</small></span></label><label class="pick pick--big"><input type="radio" name="delivery" value="destinataire"><span class="pick__body"><b>Envoyée au destinataire</b><small>Nous l’envoyons par e-mail le jour et à l’heure que vous choisissez.</small></span></label></div>
          <div class="offer-recipient" data-recipient hidden><div class="form__row"><label for="g-to-email">E-mail du destinataire</label><input id="g-to-email" name="toEmail" type="email" autocomplete="off" placeholder="prenom@exemple.fr"></div>
          <div class="form__row form__row--2 offer-when"><div><label for="g-date">Jour d’envoi</label><input id="g-date" name="sendOn" type="date"></div><div><label for="g-time">Heure d’envoi</label><input id="g-time" name="sendTime" type="time" step="300" value="${esc(giftCard.sendTime)}"></div></div>
          <p class="form__hint" data-time-hint>Heure de Paris : au réveil, à minuit pile ou pendant le repas de fête, c’est vous qui choisissez.</p></div>`)}
        ${step(5, 'Vos coordonnées', `<div class="form__row form__row--2"><div><label for="g-first">Prénom <span class="req" aria-hidden="true">*</span></label><input id="g-first" name="firstName" autocomplete="given-name" required></div><div><label for="g-last">Nom <span class="req" aria-hidden="true">*</span></label><input id="g-last" name="lastName" autocomplete="family-name" required></div></div>
          <div class="form__row form__row--2"><div><label for="g-email">E-mail <span class="req" aria-hidden="true">*</span></label><input id="g-email" name="email" type="email" autocomplete="email" required></div><div><label for="g-phone">Téléphone <span class="optional">(facultatif)</span></label><input id="g-phone" name="phone" type="tel" autocomplete="tel" inputmode="tel"></div></div>
          <p class="form__hint">Le reçu et la carte arrivent à cette adresse. Elle ne sert à rien d’autre.</p>`)}
        <label class="check"><input type="checkbox" name="terms" required> <span>J’accepte les <a href="/conditions-reservation/#cartes-cadeaux" target="_blank" rel="noopener">conditions des cartes cadeaux</a> : valable ${giftCard.months} mois, en une ou plusieurs fois, ni échangeable contre de l’argent, ni remboursable une fois passé le délai de rétractation de 14 jours ou dès la première utilisation.</span></label>
        <p class="form__summary" role="alert" data-error hidden></p>
        <button class="btn btn--primary btn--lg offer__pay" type="submit" data-pay disabled>Offrir<span data-gift-total> · ${esc(offerEuros(first))}</span></button>
        <p class="booking__secure">${api ? 'Paiement sécurisé par Stripe (carte, Apple Pay, Google Pay). Aucune donnée bancaire ne passe par ce site.' : `La vente en ligne ouvre très bientôt : en attendant, la carte s’achète à l’atelier${b.phone ? ` (${esc(b.phone)})` : ''}.`}</p>
      </form>
    </div>
  </section>

  <section class="section section--paper offer-how" aria-labelledby="gift-how">
    <div class="container">
      <p class="kicker">Comment ça marche</p>
      <h2 id="gift-how">Un cadeau <em>simple</em>, du début à la fin</h2>
      <ol class="offer-steps">
        <li><h3>Vous composez la carte</h3><p>Le montant, la finition, un petit mot : la carte prend forme sous vos yeux.</p></li>
        <li><h3>Elle arrive par e-mail</h3><p>Chez vous tout de suite, à imprimer ou à transférer ; ou chez le destinataire le jour J, à l’heure que vous choisissez.</p></li>
        <li><h3>Il ou elle se fait plaisir</h3><p>En réservant en ligne avec le code, ou en passant à l’atelier. Le solde reste sur la carte pour la fois suivante.</p></li>
      </ol>
    </div>
  </section>

  <section class="section" aria-labelledby="gift-where">
    <div class="container">
      <p class="kicker">Valable sur tout</p>
      <h2 id="gift-where">Toutes nos prestations, <em>au choix</em></h2>
      <p class="lead">La carte se dépense comme on veut, à l’atelier de ${esc(b.address?.city || 'Vouvray')}, près de Tours.</p>
      ${giftServicesList(ctx)}
    </div>
  </section>

  ${faqBlock(faq)}

  <section class="section offer-cross">
    <div class="container offer-cross__inner">
      <div><p class="kicker">Et pour vous ?</p><h2>${esc(premium.name)}</h2><p>−${premium.percent} % sur toutes les prestations toute l’année, des offres réservées aux membres et un cadeau à chaque prestation. Pour ceux qui reviennent.</p><a class="btn btn--ghost" href="/premium/">Découvrir le club</a></div>
      ${premiumCardHtml(ctx, { flip: false, cls: 'card3d-stage--mini' })}
    </div>
  </section>`;
  return page(
    ctx,
    {
      title: `Carte cadeau auto à Vouvray, près de Tours | ${b.name}`,
      description: `Carte cadeau ${b.name} de ${eurosFr(giftCard.min)} à ${eurosFr(giftCard.max)}, valable ${giftCard.months} mois sur toutes les prestations : vitres teintées, detailing, covering… Imprimable ou envoyée le jour J.`,
      path: '/carte-cadeau/',
      image: '/img/cartes/og-cadeau.jpg',
      bodyClass: 'page-offer',
      extra: [ld(faqLd(faq)), ld(breadcrumbLd(b, [{ name: 'Accueil', path: '/' }, { name: 'Carte cadeau', path: '/carte-cadeau/' }]))].join('\n'),
    },
    body
  );
}

const contactLine = (b) => `${b.phone ? `<a href="${telHref(b.phone)}">${esc(b.phone)}</a>` : ''}${b.phone && b.email ? ' · ' : ''}${b.email ? `<a href="mailto:${esc(b.email)}">${esc(b.email)}</a>` : ''}`;

/** /carte-cadeau/merci/?session=…: the card revealed after the payment (src/js/gift.js, startGiftDone) */
export function giftDonePage(ctx) {
  const b = ctx.business;
  const body = `
  <section class="section page-intro">
    <div class="container container--narrow offer-done" data-gift-done data-api="${esc(ctx.booking?.bookingRules?.api || '')}">
      <p class="kicker">Carte cadeau</p>
      <h1 data-done-title>Merci <em>beaucoup</em></h1>
      <p class="lead" data-done-lead>Vérification du paiement…</p>
      ${lostNote(b)}
      <div class="offer-done__card" data-done-card hidden>
        ${giftCardHtml(ctx, { cls: 'card3d-stage--reveal', hint: 'Touchez la carte pour voir le message et le code.' })}
        <div class="offer-done__code"><span class="kicker">Code de la carte</span><p class="offer-code" data-done-code></p><button class="btn btn--ghost btn--sm" type="button" data-copy>Copier le code</button></div>
        <p class="offer-done__next" data-done-next></p>
        <div class="ctas"><a class="btn btn--primary" data-done-view href="#">Voir et imprimer la carte</a><a class="btn btn--ghost" data-done-book href="/reservation/">Réserver avec cette carte</a></div>
      </div>
      <p class="offer-done__help">Une question ? ${contactLine(b)}</p>
    </div>
  </section>`;
  return page(ctx, { title: `Votre carte cadeau | ${b.name}`, description: 'Votre carte cadeau SOLAR CAR 37.', path: '/carte-cadeau/merci/', noindex: true, bodyClass: 'page-offer' }, body);
}

/** /carte-cadeau/voir/?c=&t=: the card itself, its balance, printing (src/js/gift.js, startGiftView) */
export function giftViewPage(ctx) {
  const b = ctx.business;
  const body = `
  <section class="section page-intro">
    <div class="container container--narrow offer-done offer-view" data-gift-view data-api="${esc(ctx.booking?.bookingRules?.api || '')}">
      <p class="kicker">Carte cadeau</p>
      <h1 data-view-title>Votre carte <em>cadeau</em></h1>
      <p class="lead" data-view-lead>Chargement de la carte…</p>
      ${lostNote(b)}
      <div data-view-card hidden>
        ${giftCardHtml(ctx, { cls: 'card3d-stage--view' })}
        <dl class="offer-facts" data-view-facts></dl>
        <div class="ctas offer-view__actions"><a class="btn btn--primary" data-view-book href="/reservation/">Réserver avec cette carte</a><button class="btn btn--ghost" type="button" data-print>Imprimer la carte</button></div>
        <p class="form__hint">Vitres et feux teintés : la carte se saisit à l’étape du paiement de la réservation. Detailing, ciel étoilé, covering, phares : donnez simplement le code à l’atelier.</p>
      </div>
      <p class="offer-done__help">Une question ? ${contactLine(b)}</p>
    </div>
  </section>`;
  return page(ctx, { title: `Carte cadeau | ${b.name}`, description: 'Votre carte cadeau SOLAR CAR 37.', path: '/carte-cadeau/voir/', noindex: true, bodyClass: 'page-offer page-gift-view' }, body);
}

/** the levels as a dashboard: six lights along a circuit, lit one after the other (src/js/premium.js) */
function levelsTrack({ current = -1, compact = false } = {}) {
  const tiers = premium.tiers;
  return `<ol class="levels${compact ? ' levels--compact' : ''}" data-levels style="--n:${tiers.length}">${tiers
    .map((t, i) => {
      const prev = tiers[Math.max(0, i - 1)].color;
      const next = tiers[Math.min(tiers.length - 1, i + 1)].color;
      const state = current < 0 ? '' : i < current ? ' is-past' : i === current ? ' is-current' : ' is-next';
      const when = t.visits ? `${t.visits}${t.visits === 1 ? 're' : 'e'} prestation` : 'Dès l’adhésion';
      return `<li class="level${state}" style="--c:${esc(t.color)};--p:${esc(prev)};--nx:${esc(next)};--i:${i}"><span class="level__node" aria-hidden="true"><span>${String(i).padStart(2, '0')}</span></span><div class="level__text"><p class="level__when">${esc(when)}</p><h3 class="level__name">${esc(t.label)}</h3><p class="level__gift">${esc(t.gift || '−' + premium.percent + ' % toute l’année et les offres des membres')}</p></div></li>`;
    })
    .join('')}</ol>`;
}

/** the price that pays the card back: « dès 200 € de prestations » */
const premiumPayback = () => Math.ceil((premium.price * 100) / premium.percent);

const PREMIUM_FAQ = (ctx) => [
  { q: 'La carte est-elle valable pour mes proches ?', a: `Elle profite à son titulaire : c’est vous qui réservez et qui réglez, pour la voiture de votre choix (la vôtre, celle de votre conjoint, de votre enfant…). Elle ne se prête pas : un proche qui vient seul ne bénéficie pas de vos −${premium.percent} %, mais il a mieux : votre code de parrainage personnel lui offre ${ctx.booking.bookingRules.referral.amount} € sur sa première prestation.` },
  { q: 'Comment profiter des −10 % ?', a: 'En ligne : saisissez votre numéro de carte (PREMIUM-…) dans le champ « Code » à l’étape du paiement, en réservant avec l’e-mail de votre carte. À l’atelier ou sur devis : donnez simplement votre nom, nous vous reconnaissons.' },
  { q: 'Les −10 % se cumulent-ils avec un code promo ?', a: 'Un seul code par réservation : vous choisissez le plus avantageux, carte Premium ou code promo. Une carte cadeau, elle, se combine avec tout : c’est un moyen de paiement.' },
  { q: 'Comment fonctionnent les niveaux ?', a: `Chaque prestation de ${offerEuros(premium.countFrom)} ou plus (remise déduite) faite en tant que membre vous fait passer au niveau suivant, de ${premium.tiers[0].label} à ${premium.tiers.slice(1).map((t) => t.label).join(', ')}. Elle compte le jour du rendez-vous. Le cadeau du niveau vous est remis lors du rendez-vous qui le débloque, et vos niveaux restent acquis quand vous renouvelez.` },
  { q: 'Que se passe-t-il au bout d’un an ?', a: `Rien d’automatique : aucun prélèvement. Nous vous prévenons par e-mail ${premium.remindDays} jours avant la fin, et vous renouvelez si vous le souhaitez, avec la même adresse e-mail.` },
  { q: 'Quelles offres vais-je recevoir ?', a: 'Quelques e-mails par an, pas plus : avant-premières, codes réservés aux membres, nouveautés de l’atelier. Un lien dans chaque e-mail permet de ne plus les recevoir.' },
];

/** /premium/: the club, its levels and the form to join (src/js/premium.js, startPremium) */
export function premiumPage(ctx) {
  const b = ctx.business;
  const api = ctx.booking?.bookingRules?.api || '';
  const faq = PREMIUM_FAQ(ctx);
  const perk = (icon, title, text) => `<li class="perk"><span class="perk__icon" aria-hidden="true">${icon}</span><h3>${title}</h3><p>${text}</p></li>`;
  const I = (d) => `<svg viewBox="0 0 24 24" width="26" height="26"><path fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" d="${d}"/></svg>`;
  const body = `
  <section class="section page-intro club-hero">
    <div class="container club-hero__grid">
      <div class="club-hero__text">
        <nav class="breadcrumb" aria-label="Fil d’Ariane"><ol><li><a href="/">Accueil</a></li><li aria-current="page">${esc(premium.name)}</li></ol></nav>
        <p class="kicker">${esc(premium.name)}</p>
        <h1>Le club de ceux qui <em>reviennent</em></h1>
        <p class="lead">Notre façon de remercier ceux qui nous confient leur voiture, encore et encore : −${premium.percent} % sur toutes les prestations, toute l’année, des offres réservées aux membres, et un cadeau à chaque prestation.</p>
        <div class="ctas"><a class="btn btn--primary" href="#adhesion">Devenir membre</a><a class="btn btn--ghost" href="#niveaux">Voir les niveaux</a></div>
      </div>
      ${premiumCardHtml(ctx, { cls: 'card3d-stage--hero', hint: 'Touchez la carte pour la retourner.' })}
    </div>
  </section>

  <section class="section section--tight" id="avantages" aria-labelledby="perks-title">
    <div class="container">
      <h2 id="perks-title" class="visually-hidden">Les avantages</h2>
      <ul class="perks">
        ${perk(I('M5 19 19 5M7.5 9a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Zm9 9a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z'), `−${premium.percent} % sur tout, toute l’année`, 'Vitres et feux teintés, detailing, ciel étoilé, covering, phares : en ligne comme à l’atelier, sur chaque prestation.')}
        ${perk(I('M4 6h16v12H4zM4 7l8 6 8-6'), 'Les offres des membres', 'Avant-premières, codes réservés et nouveautés de l’atelier, par e-mail. Quelques fois par an, jamais plus.')}
        ${perk(I('M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-1.6-3.4-5.4-3-4.8-.6.4 1.3 4.8.6 4.8.6Zm0 0c1.6-3.4 5.4-3 4.8-.6-.4 1.3-4.8.6-4.8.6Z'), 'Un cadeau à chaque prestation', `${premium.tiers.length - 1} niveaux à débloquer, de ${esc(premium.tiers[1].label)} à ${esc(premium.tiers.at(-1).label)}, chacun avec son cadeau, remis à l’atelier.`)}
        ${perk(I('M7 3h10a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Zm4 15h2'), 'Votre espace membre', 'Une page privée, dont le lien vous arrive par e-mail : votre carte, vos rendez-vous, vos cadeaux et vos offres. À poser sur l’écran d’accueil du téléphone, si vous le souhaitez.')}
      </ul>
    </div>
  </section>

  <section class="section section--paper club-levels" id="niveaux" aria-labelledby="levels-title">
    <div class="container">
      <p class="kicker">Les niveaux</p>
      <h2 id="levels-title">Un palier par <em>prestation</em></h2>
      <p class="lead">Chaque prestation en tant que membre (dès ${esc(offerEuros(premium.countFrom))}) allume le niveau suivant, et son cadeau vous attend à l’atelier. Vos niveaux restent acquis d’une année sur l’autre.</p>
      ${levelsTrack()}
    </div>
  </section>

  <section class="section club-split" aria-label="Vos proches et le prix">
    <div class="container club-split__grid">
      <div class="club-family">
        <p class="kicker">Et vos proches ?</p>
        <h2>Une carte à <em>votre nom</em></h2>
        <p>La carte Premium est personnelle : elle vaut pour vous, et pour toutes vos voitures. Pour vos proches, vous avez mieux qu’une carte partagée : votre <strong>code de parrainage</strong>, qui leur offre <strong>${ctx.booking.bookingRules.referral.amount} €</strong> sur leur première prestation. Il vous attend dans votre espace Premium.</p>
      </div>
      <div class="price-card">
        <p class="price-card__name">${esc(premium.name)}</p>
        <p class="price-card__price"><span>${esc(offerEuros(premium.price))}</span> par an</p>
        <ul class="price-card__terms"><li>Sans engagement</li><li>Aucun renouvellement automatique</li><li>Carte numérique envoyée aussitôt</li></ul>
        <p class="price-card__note">Avec −${premium.percent} %, la carte est remboursée dès ${premiumPayback()} € de prestations.</p>
        <a class="btn btn--ghost" href="#adhesion">Devenir membre</a>
      </div>
    </div>
  </section>

  <section class="section section--paper club-join" id="adhesion" aria-labelledby="join-title">
    <div class="container club-join__grid" data-premium data-api="${esc(api)}">
      <div class="club-join__stage">
        ${premiumCardHtml(ctx, { hint: 'Votre nom s’inscrit sur la carte.' })}
      </div>
      ${lostNote(b, 'adhérer en ligne')}
      <form class="form club-join__form" novalidate>
        <p class="kicker">Adhésion</p>
        <h2 id="join-title">Rejoindre le <em>club</em></h2>
        <div class="form__row form__row--2"><div><label for="p-first">Prénom <span class="req" aria-hidden="true">*</span></label><input id="p-first" name="firstName" autocomplete="given-name" required></div><div><label for="p-last">Nom <span class="req" aria-hidden="true">*</span></label><input id="p-last" name="lastName" autocomplete="family-name" required></div></div>
        <div class="form__row form__row--2"><div><label for="p-email">E-mail <span class="req" aria-hidden="true">*</span></label><input id="p-email" name="email" type="email" autocomplete="email" required></div><div><label for="p-phone">Téléphone <span class="req" aria-hidden="true">*</span></label><input id="p-phone" name="phone" type="tel" autocomplete="tel" inputmode="tel" required></div></div>
        <p class="form__hint">Utilisez l’e-mail de vos réservations : c’est à lui que la carte est reliée. Déjà membre ? La même adresse renouvelle votre carte pour un an.</p>
        <label class="check"><input type="checkbox" name="nonews"> <span>Je ne souhaite pas recevoir les offres réservées aux membres.</span></label>
        <label class="check"><input type="checkbox" name="terms" required> <span>J’accepte les <a href="/conditions-reservation/#premium" target="_blank" rel="noopener">conditions de SOLAR CAR Premium</a> : ${esc(offerEuros(premium.price))} pour ${premium.months} mois, carte nominative, sans renouvellement automatique.</span></label>
        <p class="form__summary" role="alert" data-error hidden></p>
        <button class="btn btn--primary btn--lg offer__pay" type="submit" data-pay disabled>Devenir membre · ${esc(offerEuros(premium.price))}</button>
        <p class="booking__secure">${api ? 'Paiement unique sécurisé par Stripe (carte, Apple Pay, Google Pay). Votre carte arrive aussitôt par e-mail.' : `L’adhésion en ligne ouvre très bientôt${b.phone ? ` : en attendant, appelez le ${esc(b.phone)}` : ''}.`}</p>
      </form>
    </div>
  </section>

  ${faqBlock(faq)}

  <section class="section offer-cross">
    <div class="container offer-cross__inner">
      <div><p class="kicker">Pour offrir</p><h2>La carte <em>cadeau</em></h2><p>Un proche passionné de belles voitures ? Offrez-lui la prestation de son choix, de ${eurosFr(giftCard.min)} à ${eurosFr(giftCard.max)}, envoyée le jour J.</p><a class="btn btn--ghost" href="/carte-cadeau/">Offrir une carte cadeau</a></div>
      ${giftCardHtml(ctx, { flip: false, cls: 'card3d-stage--mini', to: 'Julie', amount: 150 })}
    </div>
  </section>`;
  return page(
    ctx,
    {
      title: `${premium.name} : −${premium.percent} % toute l’année | ${b.name}`,
      description: `${premium.name} : −${premium.percent} % sur toutes les prestations pendant un an, des offres réservées aux membres, un cadeau à chaque prestation. ${offerEuros(premium.price)} par an.`,
      path: '/premium/',
      image: '/img/cartes/og-premium.jpg',
      bodyClass: 'page-offer page-premium',
      extra: [ld(faqLd(faq)), ld(breadcrumbLd(b, [{ name: 'Accueil', path: '/' }, { name: premium.name, path: '/premium/' }]))].join('\n'),
    },
    body
  );
}

/** /premium/bienvenue/?session=…: the new member's card revealed (src/js/premium.js, startPremiumDone) */
export function premiumDonePage(ctx) {
  const b = ctx.business;
  const body = `
  <section class="section page-intro">
    <div class="container container--narrow offer-done" data-premium-done data-api="${esc(ctx.booking?.bookingRules?.api || '')}">
      <p class="kicker">${esc(premium.name)}</p>
      <h1 data-done-title>Bienvenue au <em>club</em></h1>
      <p class="lead" data-done-lead>Vérification du paiement…</p>
      ${lostNote(b)}
      <div class="offer-done__card" data-done-card hidden>
        ${premiumCardHtml(ctx, { cls: 'card3d-stage--reveal' })}
        <div class="offer-done__code"><span class="kicker">Votre numéro de membre</span><p class="offer-code" data-done-code></p><button class="btn btn--ghost btn--sm" type="button" data-copy>Copier le numéro</button></div>
        <p class="offer-done__next" data-done-next></p>
        <div class="offer-referral" data-done-referral hidden><p class="kicker">Pour vos proches</p><p data-referral-text></p><p class="offer-code offer-code--small" data-referral-code></p></div>
        <div class="ctas"><a class="btn btn--primary" data-done-app href="/premium/carte/">Ouvrir mon espace Premium</a><a class="btn btn--ghost" data-done-book href="/reservation/">Réserver avec ma carte</a></div>
      </div>
      <p class="offer-done__help">Une question ? ${contactLine(b)}</p>
    </div>
  </section>`;
  return page(ctx, { title: `Bienvenue | ${premium.name}`, description: `Votre carte ${premium.name}.`, path: '/premium/bienvenue/', noindex: true, bodyClass: 'page-offer page-premium' }, body);
}

/**
 * /premium/carte/: « Mon espace Premium », a small app a member puts on the home screen
 * (/premium/manifest.webmanifest): the card, the appointments, the levels, the members' offers,
 * the referral code (src/js/premium.js, startPremiumCard). The link of the e-mail (?n=&t=) is kept
 * on the device.
 */
export function premiumCardPage(ctx) {
  const b = ctx.business;
  const body = `
  <section class="section page-intro pm-app" data-premium-card data-api="${esc(ctx.booking?.bookingRules?.api || '')}">
    <div class="container pm-app__wrap">
      <p class="pm-loading" data-pm-loading role="status">Chargement de votre carte…</p>
      ${lostNote(b)}

      <div class="pm-login" data-pm-login hidden>
        <p class="kicker">Espace membre</p>
        <h1>Connexion à mon <em>espace</em></h1>
        <p class="lead">Pas de mot de passe : indiquez l’e-mail de votre carte ${esc(premium.name)}, nous vous envoyons un code à 6 chiffres.</p>
        <form class="form pm-login__form" data-pm-find novalidate>
          <div class="form__row"><label for="pm-email">E-mail de la carte</label><input id="pm-email" name="email" type="email" autocomplete="email" required></div>
          <button class="btn btn--primary" type="submit">Recevoir mon code</button>
        </form>
        <form class="form pm-login__form" data-pm-code novalidate hidden>
          <div class="form__row"><label for="pm-code">Code reçu par e-mail</label><input id="pm-code" name="code" inputmode="numeric" autocomplete="one-time-code" pattern="\d{6}" maxlength="6" required placeholder="123456" class="pm-login__code"></div>
          <button class="btn btn--primary" type="submit">Se connecter</button>
          <p class="form__hint">Valable 10 minutes. Sur le téléphone qui a reçu l’e-mail, son bouton ouvre aussi votre espace directement. <button class="linklike" type="button" data-pm-resend>Renvoyer un code</button> · <button class="linklike" type="button" data-pm-other>Changer d’adresse</button></p>
        </form>
        <p class="pm-login__status" data-pm-find-status role="status"></p>
        <p class="form__hint">Pas encore membre ? <a href="/premium/">Découvrir ${esc(premium.name)}</a>.</p>
      </div>

      <div class="pm-main" data-pm-main hidden>
        <header class="pm-head">
          <p class="kicker">Mon espace Premium</p>
          <h1>Bonjour <em data-pm-first></em></h1>
          <p class="pm-head__status" data-pm-status></p>
        </header>
        ${premiumCardHtml(ctx, { cls: 'card3d-stage--app', hint: 'Touchez la carte pour la retourner.' })}
        <div class="ctas pm-ctas"><a class="btn btn--primary" data-pm-book href="/reservation/">Réserver avec ma carte</a><button class="btn btn--ghost" type="button" data-pm-copy>Copier mon numéro</button></div>

        <section class="pm-block pm-block--level" aria-labelledby="pm-level-title">
          <h2 id="pm-level-title" class="pm-block__title">Mon niveau</h2>
          <div class="pm-level" data-pm-level></div>
          ${levelsTrack({ current: 0, compact: true })}
        </section>

        <section class="pm-block" aria-labelledby="pm-rdv-title">
          <h2 id="pm-rdv-title" class="pm-block__title">Mes rendez-vous</h2>
          <div data-pm-bookings></div>
        </section>

        <section class="pm-block" aria-labelledby="pm-gifts-title" data-pm-gifts-block hidden>
          <h2 id="pm-gifts-title" class="pm-block__title">Mes cadeaux</h2>
          <ul class="pm-gifts" data-pm-gifts></ul>
        </section>

        <section class="pm-block" aria-labelledby="pm-offers-title">
          <h2 id="pm-offers-title" class="pm-block__title">Mes offres membres</h2>
          <div data-pm-offers></div>
        </section>

        <section class="pm-block pm-block--family" aria-labelledby="pm-family-title" data-pm-referral hidden>
          <h2 id="pm-family-title" class="pm-block__title">Vos proches</h2>
          <p data-pm-referral-text></p>
          <div class="pm-referral"><span class="offer-code offer-code--small" data-pm-referral-code></span><button class="btn btn--ghost btn--sm" type="button" data-pm-referral-copy>Copier</button><button class="btn btn--ghost btn--sm" type="button" data-pm-share hidden>Partager</button></div>
        </section>

        <section class="pm-block pm-block--renew" data-pm-renew hidden aria-labelledby="pm-renew-title">
          <h2 id="pm-renew-title" class="pm-block__title" data-pm-renew-title>Votre carte arrive à échéance</h2>
          <p data-pm-renew-text></p>
          <a class="btn btn--primary" href="/premium/#adhesion">Renouveler pour un an · ${esc(offerEuros(premium.price))}</a>
        </section>

        <aside class="pm-install" data-pm-install hidden>
          <p class="pm-install__title">Gardez votre carte sur votre téléphone</p>
          <p data-pm-install-text></p>
          <button class="btn btn--ghost btn--sm" type="button" data-pm-install-btn hidden>Ajouter à l’écran d’accueil</button>
        </aside>

        <p class="pm-foot">Une question ? ${contactLine(b)}<br><button class="pm-logout" type="button" data-pm-logout>Se déconnecter de cet appareil</button></p>
      </div>
    </div>
  </section>`;
  return page(
    ctx,
    {
      title: `Espace membre Premium | ${b.name}`,
      description: `Votre carte ${premium.name}, vos rendez-vous, vos niveaux et vos offres.`,
      path: '/premium/carte/',
      noindex: true,
      bodyClass: 'page-offer page-premium page-app',
      manifest: '/premium/manifest.webmanifest',
      touchIcon: '/img/cartes/premium-icon-180.png',
      extra: `<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-title" content="Premium">\n<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">`,
    },
    body
  );
}

/** a small teaser of the two cards (home page, before the call to action) */
function offersTeaser(ctx) {
  return `<section class="section offers-teaser" aria-labelledby="offers-title">
    <div class="container">
      <div class="section-head"><p class="kicker">Cartes</p><h2 id="offers-title">Pour offrir, ou pour <em>revenir</em></h2></div>
      <ul class="offers-teaser__grid">
        <li><a class="offers-teaser__card" href="/carte-cadeau/">${giftCardHtml(ctx, { flip: false, cls: 'card3d-stage--mini', to: 'Julie', amount: 150 })}<span class="offers-teaser__text"><b>La carte cadeau</b><span>De ${eurosFr(giftCard.min)} à ${eurosFr(giftCard.max)}, sur toutes nos prestations, imprimable ou envoyée le jour J.</span><span class="service-card__more">Offrir <span aria-hidden="true">→</span></span></span></a></li>
        <li><a class="offers-teaser__card" href="/premium/">${premiumCardHtml(ctx, { flip: false, cls: 'card3d-stage--mini' })}<span class="offers-teaser__text"><b>${esc(premium.name)}</b><span>−${premium.percent} % toute l’année, les offres des membres et un cadeau à chaque prestation.</span><span class="service-card__more">Découvrir le club <span aria-hidden="true">→</span></span></span></a></li>
      </ul>
    </div>
  </section>`;
}

// shared with the pages that have their own file (simulateur.js)
export { breadcrumbLd, ctaBand, faqBlock, faqLd, inline, ld, localBusiness, page, realisationsBlock };
