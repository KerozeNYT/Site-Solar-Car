/**
 * The road from Tours and its neighbours to the workshop, said the same way on the service pages
 * that took over the pages written for Tours (14 December 2026: /vitres-teintees-tours/,
 * /detailing-tours/ and /covering-tours/ merged into /vitres-teintees/, /detailing-carrosserie/
 * and /covering-dechromage/, content/redirects.js). Distances and times come from the road network
 * (content/zones-data.js, scripts/map/towns.py): nothing typed by hand, nothing that lets anyone
 * believe the workshop is elsewhere than in Vouvray.
 */
import data from './zones-data.js';
import { bookingRules } from './booking.js';

const min = (town) => data[town].minutes;

/** the workshop from the centre of Tours: { km: '13', minutes: 11 }. ONE figure for this journey on
 *  every page (30 December 2026), rounded to the kilometre: the road network says 13.1 km
 *  (content/zones-data.js), the drawn access plan 13.2 (content/plan.json, it leaves from another
 *  street of the centre). The other towns keep their tenths, on their own pages. */
export const tours = { km: String(Math.round(data.Tours.roadKm)), minutes: min('Tours') };

/** where the workshop is, then the drive from the centre of Tours */
export const where = `L’atelier SOLAR CAR 37 n’est pas dans Tours même, mais à Vouvray, au nord-est de l’agglomération : zone d’activités de l’Étang Vignon, 395 rue des Entrepreneurs. Depuis le centre de Tours, comptez ${tours.km} km et environ ${tours.minutes} minutes sans bouchons, par l’A10, le quai de la Loire puis la route de Monnaie.`;

/** the drive from the towns around Tours */
export const neighbours = `De Saint-Cyr-sur-Loire, les quais de la rive droite y mènent en ${min('Saint-Cyr-sur-Loire')} minutes environ ; de Saint-Pierre-des-Corps, de Chambray-lès-Tours ou de Joué-lès-Tours, l’A10 en ${min('Saint-Pierre-des-Corps')} à ${min('Joué-lès-Tours')} minutes. Montlouis-sur-Loire, sur l’autre rive, est à ${min('Montlouis-sur-Loire')} minutes, et Tours-Nord se trouve déjà du même côté de la Loire que l’atelier.`;

/** the start times of the online slots, « 8 h, 10 h, 13 h et 15 h » (content/booking.js) */
const hours = bookingRules.starts.map((t) => t.replace(/^0/, '').replace(':00', ' h').replace(':', ' h '));
export const starts = hours.length > 1 ? `${hours.slice(0, -1).join(', ')} et ${hours[hours.length - 1]}` : hours.join('');

/** « Où faire … près de Tours ? »: the answer, plain text (FAQ answers carry no links) */
export const whereAnswer = (then) => `À l’atelier SOLAR CAR 37, 395 rue des Entrepreneurs à Vouvray, dans la zone de l’Étang Vignon : ${tours.km} km du centre de Tours par la route, environ ${tours.minutes} minutes sans bouchons, par l’A10 puis le quai de la Loire. ${then}`;
