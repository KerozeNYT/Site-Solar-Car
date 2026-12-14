/**
 * Photos sent to the Google Business Profile by the booking server, one a week
 * (booking/fiche-google.js, docs/FICHE-GOOGLE-AUTO.md).
 *
 * The queue is the gallery of real jobs (content/realisations.js): add a job there and its
 * photos join the queue on the next build. The order takes the first photo of each job, then the
 * second photo of each job, and so on: a job added at the top of content/realisations.js has its
 * first photo sent the following week, and two photos of the same car never follow each other.
 * The build writes each photo as a JPG (Google takes neither WebP nor AVIF) with the list in
 * /fiche-google/photos.json; the server sends the first one of the list it has not sent yet.
 *
 * Only genuine photos, already prepared by scripts/photos.mjs (plates covered, metadata
 * stripped): never a 3D render or a generated picture (forbidden on a Business Profile).
 */
import { realisations, jobSlug } from './realisations.js';

/**
 * Already on the profile: sent by hand with Claude navigateur on 16 November 2026 (folder
 * « 1-maintenant », docs/fiche-google/PROMPT-CLAUDE-NAVIGATEUR.md), or the same photo in another
 * crop. Never sent again.
 */
export const sentByHand = [
  'porsche-panamera-vitres-teintees',
  'porsche-cayenne-coupe-vitres-teintees-34',
  'audi-a7-sportback-vitres-teintees',
  'volvo-xc90-phares-avant-apres',
  'bmw-m2-detailing-lustrage',
  // sent in its square crop (mclaren-720s-covering-carre)
  'mclaren-720s-covering-noir-satine',
  'bmw-m2-covering-violet',
  'bmw-serie-2-ciel-etoile',
  'mazda-3-detailing',
  'bmw-covering-or-chrome',
  'mclaren-720s-covering-pose',
  'audi-s1-ciel-etoile',
];

/**
 * Already used by a Google post planned in Metricool (« Nouveautés », Tuesday 9:30 and Friday 17:30,
 * created on 30 November 2026): id → day of the post. Every photo of the queue is in one, in the
 * same order, from 1 December 2026 to 19 February 2027. They stay in /fiche-google/photos.json with
 * `metricool: day`, and the robot never sends them (booking/fiche-google.js): the same photo twice
 * on the profile would be a double. Not planned again as gallery photos either (14 December 2026:
 * 22 gallery photos planned in Metricool by mistake, the same ones, set back to drafts). A photo
 * added to the gallery later is not in this list: plan it in Metricool and add it here.
 */
export const inMetricool = {
  'mclaren-720s-covering-noir-satine-avant': '2026-12-01',
  'porsche-panamera-vitres-teintees-arriere': '2026-12-04',
  'bmw-serie-2-ciel-etoile-habitacle': '2026-12-08',
  'bmw-m2-detailing-lustrage-avant': '2026-12-11',
  'audi-s1-ciel-etoile-violet': '2026-12-15',
  'porsche-cayenne-coupe-vitres-teintees': '2026-12-18',
  'bmw-m2-covering-violet-34': '2026-12-22',
  'audi-a7-sportback-vitres-teintees-profil': '2026-12-29',
  'porsche-911-detailing': '2027-01-05',
  'mercedes-c63-break-vitres-teintees': '2027-01-08',
  'audi-a6-allroad-covering-kaki': '2027-01-12',
  'mercedes-a45-vitres-teintees': '2027-01-15',
  'mercedes-classe-a-covering': '2027-01-19',
  'mazda-3-detailing-profil': '2027-01-22',
  'porsche-cayenne-feux-arriere-fonces': '2027-01-26',
  'peugeot-206-feux-arriere-fonces': '2027-01-29',
  'mclaren-720s-covering-noir-satine-34': '2027-02-02',
  'bmw-m2-detailing-lustrage-arriere': '2027-02-05',
  'bmw-m2-covering-violet-profil': '2027-02-09',
  'porsche-911-detailing-arriere': '2027-02-12',
  'audi-a6-allroad-covering-kaki-arriere': '2027-02-16',
  'mercedes-classe-a-covering-34': '2027-02-19',
};

/**
 * Real photos that are not in the gallery, sent after its photos (same `alt` as on the site):
 * { id, service, alt }. Empty since the Peugeot 206 joined the gallery (24 November 2026).
 */
export const extra = [];

/**
 * Google's photo category, read from the photo's description: inside the workshop, in front of
 * it, during the work, or a photo of a job (ADDITIONAL).
 */
export function categoryOf(alt = '') {
  if (/dans l’atelier/i.test(alt)) return 'INTERIOR';
  if (/pendant la pose/i.test(alt)) return 'AT_WORK';
  if (/devant (l’atelier|la porte de l’atelier|le bardage)/i.test(alt)) return 'EXTERIOR';
  return 'ADDITIONAL';
}

/**
 * The queue: [{ id, service, category, description }], in sending order. `published(id)` says
 * whether the web version of a photo exists (the build passes a check of public/img/realisations).
 */
export function queue(published = () => true) {
  const skip = new Set(sentByHand);
  const jobs = [...realisations.map((r) => r.photos.map((p) => ({ ...p, service: r.service, job: jobSlug(r), vehicle: r.vehicle, finish: r.finish, text: r.text }))), ...extra.map((p) => [p])]
    .map((photos) => photos.filter((p) => !skip.has(p.id) && published(p.id)))
    .filter((photos) => photos.length);
  const out = [];
  const seen = new Set();
  for (let round = 0; jobs.some((photos) => photos.length > round); round++) {
    for (const photos of jobs) {
      const p = photos[round];
      if (!p || seen.has(p.id)) continue;
      seen.add(p.id);
      out.push({ id: p.id, service: p.service, category: categoryOf(p.alt), description: p.alt, ...(p.job ? { job: p.job, vehicle: p.vehicle || '', finish: p.finish || '', text: p.text || '' } : {}), ...(inMetricool[p.id] ? { metricool: inMetricool[p.id] } : {}) });
    }
  }
  return out;
}

/**
 * The post that can go with the photo of the week (14 December 2026, booking/fiche-google.js): a
 * Google post (« Nouveautés ») with the same photo, a few lines taken from the job of the site,
 * and the button « En savoir plus » to the job's page. OFF: the Google posts are planned in
 * Metricool (two a week, seen in its planner), so the robot only sends the photo. On only with
 * FICHE_POSTS = "1" in booking/wrangler.toml, and only if Metricool stops planning Google posts.
 */

const ATELIER = 'Une réalisation de l’atelier SOLAR CAR 37, à Vouvray, près de Tours.';
const sentence = (s) => {
  const t = String(s || '').trim();
  return t && !/[.!?…]$/.test(t) ? `${t}.` : t;
};

/**
 * The post of a photo of the queue: { summary, url }. `again`: a post about the same job went out
 * already (its second or third photo): the photo's own caption leads, the job is named after it.
 * No phone number in the words (Google refuses those posts); the button's link carries
 * ?utm_source=fiche-google, so its visits count as « Fiche Google » in the statistics.
 */
export function postFor(photo, { again = false, site = 'https://www.solarcar37.fr' } = {}) {
  const root = String(site).replace(/\/$/, '');
  const head = [photo.vehicle, photo.finish].filter(Boolean).join(' · ');
  const lines = !photo.job
    ? [sentence(photo.description), ATELIER]
    : again
      ? [sentence(photo.description), `${head} : ${ATELIER[0].toLowerCase()}${ATELIER.slice(1)}`]
      : [head, sentence(photo.text) || sentence(photo.description), ATELIER];
  const path = photo.job ? `/realisations/${photo.job}/` : photo.service ? `/${photo.service}/` : '/';
  return { summary: lines.filter(Boolean).join('\n\n').slice(0, 1500), url: `${root}${path}?utm_source=fiche-google` };
}
