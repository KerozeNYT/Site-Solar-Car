/**
 * Seasonal looks of the whole site (colours, buttons, logo, decoration), each between two days in
 * Paris, inclusive (from `starts` 00:00 to `ends` 23:59). The page picks the look itself as it
 * opens, before anything is drawn (inline script in the <head>, src/templates/pages.js): no rebuild
 * is needed on the day it changes. Outside these dates, the usual black and gold.
 *
 * id: the look, styled in src/styles/main.css (« seasonal looks »), logos in public/img/brand
 * (*-neon-*, *-noel-*, made by scripts/logo-saisons.mjs).
 *   - 'neon': sunset and neon lights (pink, orange, violet, cyan), palms and a sun over a grid at
 *     the foot of the page: an original drawing for the release of GTA 6, no image, logo or
 *     lettering of the game. Taken off on 20 November 2026 at the workshop's request (back to the
 *     black and gold); its styles stay in main.css, to put it back: an entry below
 *     { id: 'neon', label: 'Néon', starts, ends, color: '#0b0613' }
 *   - 'noel': red and gold, falling snow, garland lights under the header, a Santa hat on the logo
 *   - 'nouvel-an': the usual black and gold kept (the site keeps its character), a gold sparkle
 *     before the small titles, gold lights twinkling under the header, and a few gold fireworks for
 *     a few seconds when a visitor arrives (once a visit, src/js/fireworks.js; nothing for those
 *     who asked their device to reduce motion). The usual logo. Prepared on 14 December 2026,
 *     confirmed by the workshop on 15 December 2026: from 1 January 2027 at midnight (Paris) to
 *     10 January 2027 at 23:59, with the band « Bonne année 2027 » (content/promos.js).
 *
 * logo: false = the usual logo for that look (no seasonal logo files).
 *
 * color: the browser's bar on phones (meta theme-color).
 *
 * Preview whatever the date: …/?apercu-theme=noel; …/?apercu-theme=aucun goes back to
 * the dates (the choice is kept for the visit).
 */
export const siteThemes = [
  { id: 'noel', label: 'Noël', starts: '2026-12-01', ends: '2026-12-31', color: '#0b0708' },
  // confirmed on 15 December 2026 (docs/NOUVEL-AN-2027.md): right after Christmas, no rebuild needed
  { id: 'nouvel-an', label: 'Nouvel An', starts: '2027-01-01', ends: '2027-01-10', color: '#0b0a08', logo: false },
];
