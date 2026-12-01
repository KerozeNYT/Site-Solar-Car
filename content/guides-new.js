/**
 * Guides written after the first eight (1 December 2026): one file each in content/guides-new/
 * (`export const guide`), with the fields of content/guides.js plus `published` (their first day
 * online) and an optional `table` per section. Facts from the service pages, content/pricing.js,
 * content/covering.js and content/booking.js only: covering and detailing are priced on quote.
 */
import { guide as g0 } from './guides-new/covering-voiture-prix.js';
import { guide as g1 } from './guides-new/covering-ou-peinture.js';
import { guide as g2 } from './guides-new/toit-noir-covering.js';
import { guide as g3 } from './guides-new/detailing-voiture-etapes.js';
import { guide as g4 } from './guides-new/entretien-vitres-teintees.js';
import { guide as g5 } from './guides-new/proteger-voiture-hiver.js';

export const newGuides = [g0, g1, g2, g3, g4, g5];
