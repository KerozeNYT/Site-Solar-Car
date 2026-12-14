/**
 * A service's own page for Tours (1 December 2026): « detailing Tours », « covering Tours », the
 * searches a competitor answers with a page of its own. Rendered by src/templates/pages.js
 * (`landingPage`), linked from the service page.
 *
 * 14 December 2026: the two pages for Tours (/detailing-tours/, /covering-tours/), like the window
 * tint one (/vitres-teintees-tours/), are merged into their service page, redirected there (301,
 * content/redirects.js). Search Console (16 November – 14 December) showed the home page, the
 * service page and the page for Tours sharing the same searches, none of them on the first page:
 * one strong page per service. Their road from Tours and their questions moved to the service
 * pages (content/from-tours.js); the files are in the repository's history (commit before
 * this date). The shape below stays for the pages of one job (`local: false`).
 *
 * One file per page in content/landings/ (`export const landing`): slug, service (the service
 * page's slug), name, seo { title, description }, kicker, h1, lead, photo { id of a real job's
 * photo, alt, focus }, proof (short facts under the buttons), sections (the rich sections of a
 * service page: prose, blocks, packages, steps, compare), faq (plain text answers), jobsTitle
 * (optional: the heading of the jobs shown under the page, when they are not all of that kind),
 * jobFirst (optional: the id of the job shown first under the page), forfait (optional: the
 * `forfait` the quote request is sent with, read by src/js/main.js),
 * local (optional, `false`: a page of one job of the service, not written for Tours).
 * Since 7 December 2026 a service may have such a page for one of its jobs (the ceramic coating,
 * /traitement-ceramique/; the iridescent windshield film, /pare-brise-irise/, 14 December; `local: false`): it is listed with the services, not with the pages
 * for Tours, and each page keeps one main search of its own.
 *
 * Facts come from the service pages, content/pricing.js and content/booking.js only: detailing and
 * covering are priced on quote (no figure until the workshop validates one).
 */
import { landing as ceramic } from './landings/traitement-ceramique.js';
import { landing as iridescent } from './landings/pare-brise-irise.js';

export const landings = [ceramic, iridescent];
