/**
 * The short answer of each guide, right under its title (31 December 2026): what the reader came for,
 * in one line, and where to go next. `key`: the figure or the answer; `note`: what it covers;
 * `go`: [label, address]; `zone`: the price becomes the one of the visitor's car, once it is said
 * (src/js/voiture.js); `head`: another photo than the guide's own, when that one does not stand a
 * tall frame. Every figure comes from content/pricing.js, content/regulation.js or the guide itself.
 * A guide without a line here simply opens on its first paragraph.
 */
import { tint, headlights, starlight, detailing, covering, quoteTerms, formatPrice } from './pricing.js';
import { glazing as G } from './regulation.js';

const e = (n) => formatPrice(n).replace(/\u202f/g, '\u00a0');
const rear = Object.values(tint.rearPackage);
const packages = `Dès ${e(detailing.packages.find((p) => p.id === 'essentiel').from)}`;
const wrap = `Dès ${e(covering.full.from)}`;
const shades = ['Essayer les teintes', '/simulateur-vitres-teintees/'];

export const guideKeys = {
  'vitres-teintees-loi': { key: `${G.frontMin} % à l’avant`, note: 'au moins ; libre à l’arrière', go: shades },
  'feux-teintes-legal': { key: 'Un risque', note: 'le film change la lumière du feu', go: ['Voir les feux teintés', '/feux-arriere-teintes/#tarifs'] },
  'phares-jaunis-renovation': { key: `${e(headlights.renovation)} les deux`, note: 'polissage et protection', go: ['Voir la rénovation', '/renovation-phares/'], head: { id: 'volvo-xc90-phares-avant-apres', focus: '50% 47%' } },
  'ciel-etoile-voiture': { key: `${starlight.range.min} à ${e(starlight.range.max).replace('1490', '1\u00a0490')}`, note: 'posé, selon la voiture', go: ['Composer mon ciel', '/ciel-etoile/#ciel'] },
  'polissage-ceramique-cire': { key: packages, note: 'quatre forfaits', go: ['Comparer les forfaits', '/detailing-carrosserie/#forfaits'] },
  'prix-vitres-teintees-tours': { key: `${Math.min(...rear)} à ${e(Math.max(...rear))}`, zone: 'rear', note: 'les vitres arrière, posées', go: ['Trouver mon prix', '#modeles'] },
  'choisir-teinte-vitres': { key: '15 à 25 %', note: 'le plus courant à l’arrière', go: shades },
  'film-nano-ceramique': { key: '85 %', note: 'des infrarouges, selon le fabricant', go: shades },
  'covering-voiture-prix': { key: wrap, note: 'le covering complet', go: ['Voir les offres', '/covering-dechromage/#offres-title'] },
  'covering-ou-peinture': { key: wrap, note: 'le covering complet', go: ['Voir le covering', '/covering-dechromage/'], head: { id: 'bmw-m2-covering-violet', focus: '70% 60%', alt: 'BMW M2 en covering violet brillant, vue de l’avant devant l’atelier SOLAR CAR' } },
  'toit-noir-covering': { key: 'Devis gratuit', note: `réponse ${quoteTerms.reply}`, go: ['Voir le covering', '/covering-dechromage/'] },
  'detailing-voiture-etapes': { key: packages, note: 'quatre forfaits', go: ['Comparer les forfaits', '/detailing-carrosserie/#forfaits'] },
  'entretien-vitres-teintees': { key: '3 à 4 jours', note: 'sans baisser les vitres' },
  'proteger-voiture-hiver': { key: packages, note: 'le forfait Essentiel', go: ['Voir les forfaits', '/detailing-carrosserie/#forfaits'] },
};
