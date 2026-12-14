/**
 * The text of each job's own page (/realisations/<slug>/), « ce que nous avons fait » (2 December
 * 2026): one file per job in content/realisations-texts/<id>.js (`export const text = { h2, p }`),
 * keyed here by the job's id (content/realisations.js).
 *
 * What is said of the job itself comes only from its entry and its photos (the car, the work, what
 * the pictures show); how the work is done comes from the service pages. Nothing invented: no shade,
 * number of stars, time or wish of the client that the workshop did not give. Paragraphs accept
 * [links](/path/) and *emphasis*.
 */
import { text as t_mclaren_720s } from './realisations-texts/mclaren-720s.js';
import { text as t_porsche_panamera } from './realisations-texts/porsche-panamera.js';
import { text as t_volvo_xc90_renovation_phares } from './realisations-texts/volvo-xc90-renovation-phares.js';
import { text as t_bmw_serie_2_ciel_etoile } from './realisations-texts/bmw-serie-2-ciel-etoile.js';
import { text as t_bmw_m2_noire } from './realisations-texts/bmw-m2-noire.js';
import { text as t_audi_s1_ciel_etoile } from './realisations-texts/audi-s1-ciel-etoile.js';
import { text as t_porsche_cayenne_coupe } from './realisations-texts/porsche-cayenne-coupe.js';
import { text as t_bmw_m2_violet } from './realisations-texts/bmw-m2-violet.js';
import { text as t_bmw_m2_grise } from './realisations-texts/bmw-m2-grise.js';
import { text as t_audi_a7_sportback } from './realisations-texts/audi-a7-sportback.js';
import { text as t_porsche_911 } from './realisations-texts/porsche-911.js';
import { text as t_bmw_or_chrome } from './realisations-texts/bmw-or-chrome.js';
import { text as t_mercedes_c63_break } from './realisations-texts/mercedes-c63-break.js';
import { text as t_audi_a6_allroad } from './realisations-texts/audi-a6-allroad.js';
import { text as t_mercedes_a45 } from './realisations-texts/mercedes-a45.js';
import { text as t_mercedes_classe_a } from './realisations-texts/mercedes-classe-a.js';
import { text as t_mazda_3 } from './realisations-texts/mazda-3.js';
import { text as t_porsche_cayenne_feux } from './realisations-texts/porsche-cayenne-feux.js';
import { text as t_peugeot_206_feux } from './realisations-texts/peugeot-206-feux.js';

export const jobTexts = {
  'mclaren-720s': t_mclaren_720s,
  'porsche-panamera': t_porsche_panamera,
  'volvo-xc90-renovation-phares': t_volvo_xc90_renovation_phares,
  'bmw-serie-2-ciel-etoile': t_bmw_serie_2_ciel_etoile,
  'bmw-m2-noire': t_bmw_m2_noire,
  'audi-s1-ciel-etoile': t_audi_s1_ciel_etoile,
  'porsche-cayenne-coupe': t_porsche_cayenne_coupe,
  'bmw-m2-violet': t_bmw_m2_violet,
  'bmw-m2-grise': t_bmw_m2_grise,
  'audi-a7-sportback': t_audi_a7_sportback,
  'porsche-911': t_porsche_911,
  'bmw-or-chrome': t_bmw_or_chrome,
  'mercedes-c63-break': t_mercedes_c63_break,
  'audi-a6-allroad': t_audi_a6_allroad,
  'mercedes-a45': t_mercedes_a45,
  'mercedes-classe-a': t_mercedes_classe_a,
  'mazda-3': t_mazda_3,
  'porsche-cayenne-feux': t_porsche_cayenne_feux,
  'peugeot-206-feux': t_peugeot_206_feux,
};
