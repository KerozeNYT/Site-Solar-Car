/**
 * Window tint: one car, six glasses under the thumb, by day from outside, then at night from the back seat
 * (src/templates/scenes/teinte.js, src/js/scenes/teinte.js). On /vitres-teintees/ the scroll of the page tells
 * it; on /simulateur-vitres-teintees/ two buttons choose the act (content/simulateur.js).
 *
 * What a shade looks like is said in the words of content/sections/vitres-teintees.js (`shadeLook`) and of the
 * guide « choisir-teinte-vitres » (table « Depuis l’habitacle, de nuit »): change them together. Prices come
 * from content/pricing.js, the time from content/booking.js, the law from content/regulation.js.
 */
import { glazing as G } from '../regulation.js';

export default {
  on: true,
  // the shade shown first, and the car (an id of content/pricing.js `tintVehicles`)
  first: 25,
  car: 'citadine',
  // the ten drawn cars (scripts/teinte-voitures.py): a shape, never « your » model
  shapes: {
    'petite-citadine': 'une petite citadine',
    citadine: 'une compacte',
    berline: 'une berline',
    cabriolet: 'un cabriolet',
    coupe: 'un coupé',
    break: 'un break',
    monospace: 'un monospace',
    suv: 'un SUV',
    tesla: 'une berline électrique',
    utilitaire: 'un van',
  },
  day: {
    title: 'Six teintes, *même prix.*',
    said: 'Simulation sur',
    law: `À l’avant, la loi demande au moins ${G.frontMin} % de lumière, vitre et film compris.`,
    clear: 'Ces vitres restent donc claires.',
    notes: {
      70: 'Très léger, à peine perceptible.',
      50: 'Voile léger : la voiture garde un aspect clair.',
      35: 'Teinte franche, intérieur visible en plein jour.',
      25: 'Foncé : l’intérieur se devine de près.',
      15: 'Très foncé : à peine une silhouette en s’approchant de la vitre.',
      5: 'Noir profond : l’habitacle reste invisible en plein jour.',
    },
  },
  night: {
    title: 'Et la nuit, *en marche arrière ?*',
    said: 'Simulation. La même rue, avec et sans film.',
    without: 'sans film',
    with: 'avec film',
    notes: {
      70: 'Aucune gêne visuelle.',
      50: 'Presque aucune différence.',
      35: 'Luminosité proche de l’origine.',
      25: 'Vision confortable, un peu plus claire qu’en 15 %.',
      15: 'Plus sombre dès le crépuscule.',
      5: 'On distingue surtout les éclairages.',
    },
    advice: 'Vous roulez beaucoup de nuit ? Plutôt 25 à 35 %.',
  },
  sure: 'Prix confirmé à l’atelier.',
};
