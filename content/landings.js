/**
 * A service's own page for Tours (1 December 2026): « detailing Tours », « covering Tours », the
 * searches a competitor answers with a page of its own. Rendered by src/templates/pages.js
 * (`landingPage`), linked from the service page and from /vitres-teintees-tours/.
 *
 * One file per page in content/landings/ (`export const landing`): slug, service (the service
 * page's slug), name, seo { title, description }, kicker, h1, lead, photo { id of a real job's
 * photo, alt, focus }, proof (short facts under the buttons), sections (the rich sections of a
 * service page: prose, blocks, packages, steps, compare), faq (plain text answers).
 *
 * Facts come from the service pages, content/pricing.js and content/booking.js only: detailing and
 * covering are priced on quote (no figure until the workshop validates one).
 */
import { landing as detailing } from './landings/detailing-tours.js';
import { landing as covering } from './landings/covering-tours.js';

export const landings = [detailing, covering];
