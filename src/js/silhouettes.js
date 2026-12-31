/**
 * The ten shapes of the window tint prices, seen from the side: drawn for this site, no make, all at
 * the same scale (1 unit = 0.5 cm, the ground at 420). Used by the choice of the car (voiture-choix.js)
 * and, at build time, by the table of the models (src/templates/scenes/voiture.js).
 *
 * One shape: its outline from the front bumper to the rear one, the front windows, the rear windows
 * (those of the « vitres arrière » price), then the two wheels: where they are and their radius.
 * Every outline has the same eight curves (bumper, bonnet, windscreen, roof, rear screen, boot, tail,
 * bumper): one shape can turn into another by moving its numbers.
 */
export const SHAPES = {
  'petite-citadine': [
    'M140 376c-14-26-13-58-2-82 28-68 112-68 174-90 40-15 76-44 118-61 82-33 246-31 334-12 16 20 35 39 53 56 19 18 37 35 52 53 15 19 27 38 33 60 8 30 4 56-6 76',
    'M352 217c60-49 134-79 214-79l50 1-5 71z',
    'M654 144c60 0 94 28 104 62l-96 3z',
    266, 784, 60,
  ],
  citadine: [
    'M97 376c-15-24-15-44-11-64 8-98 176-83 245-100 42-11 82-43 122-60 91-39 283-25 379-6 18 19 39 33 58 46 20 14 37 27 48 46 8 24 4 46 14 66 6 26 2 50-8 72',
    'M388 222c36-40 90-73 194-74l-18 68z',
    'M609 148c51-2 97 1 135 6l28 56-171 4zM762 158c22 10 44 32 56 50l-26 1z',
    251, 805, 65,
  ],
  berline: [
    'M59 376c-17-32-11-70-2-103 74-65 181-37 268-59 56-14 97-62 170-73 93-13 177-11 247 13 58 20 98 44 147 53 28 5 56 7 82 15 11 24 7 54 17 82 8 26 4 50-6 72',
    'M398 226c26-40 80-74 176-75l-28 71z',
    'M600 150c50-1 90 4 122 12l16 56-152 4zM738 167c28 11 50 25 56 35 2 8-10 14-42 16z',
    196, 788, 66,
  ],
  cabriolet: [
    'M77 376c-17-24-17-44-11-66 18-89 179-67 247-86 24-7 44-21 65-32 98-51 170-53 278-48 120 7 114 48 202 75 30 9 63 8 94 17 11 20 19 44 22 68 3 25 1 50-8 72',
    'M400 232c40-48 106-68 232-64l-8 61z',
    'M652 172c42 8 72 34 84 53l-94 3z',
    240, 790, 66,
  ],
  coupe: [
    'M86 376c-16-31-12-71-4-102 93-68 187-31 273-56 57-16 102-58 162-68 85-13 159-10 221 14 54 22 88 42 120 48 26 5 54 3 80 9 12 23 8 55 20 81 10 26 6 50-2 74',
    'M432 228c34-40 100-68 206-68l-22 63z',
    'M662 162c54 4 94 26 112 45-2 9-12 12-28 13l-96 2z',
    224, 780, 67,
  ],
  break: [
    'M42 376c-13-23-11-43-9-65 7-113 180-82 256-99 36-9 91-47 130-62 102-40 336-29 449-10 22 15 46 29 67 44 21 15 39 30 49 48 10 26 4 52 16 78 8 24 6 44-2 66',
    'M370 217c40-45 96-71 188-72l-24 66z',
    'M584 146c50-3 100-1 136 3l24 58-169 5zM740 151c68 7 112 33 138 56l-106 1z',
    193, 809, 67,
  ],
  monospace: [
    'M58 376c-16-31-16-61-10-88 20-89 115-75 184-100 63-22 111-56 182-76 90-26 403-33 491-8 14 21 28 39 41 57 14 17 25 34 32 53 8 26 4 48 10 72 8 30 10 62 0 90',
    'M262 199c34-27 74-47 122-62l-38 67zM408 131c42-12 92-18 156-18l-20 86-174 5z',
    'M601 113c59-2 119 0 167 4l23 74-199 6zM790 119c44 1 78 7 90 21 16 20 26 36 26 44l-94 6z',
    226, 825, 66,
  ],
  suv: [
    'M57 368c-19-44-13-90-5-134 74-61 188-30 268-56 62-21 97-78 185-90 115-14 277-8 379 10 15 19 33 35 49 51 17 16 32 31 43 49 10 30 2 64 14 102 10 28 8 48-2 68',
    'M384 197c32-55 90-93 182-95l-30 89z',
    'M594 102c50-2 100-1 138 3l32 75-184 8zM752 107c54 3 86 25 104 51-6 14-18 19-72 21z',
    199, 797, 73,
  ],
  tesla: [
    'M73 376c-19-26-23-53-22-85 64-59 150-47 228-68 47-13 97-46 146-63 91-31 185-35 277-22 72 10 143 32 211 60 21 9 42 14 63 24 12 28 2 60 14 88 4 26-6 46-24 66',
    'M374 228c42-46 108-76 204-77l-28 71z',
    'M605 150c55 1 107 8 151 18l-8 47-160 6zM774 173c38 11 60 21 64 26-6 8-32 12-68 14z',
    204, 807, 67,
  ],
  utilitaire: [
    'M27 370c-25-40-19-108 1-146 25-54 103-54 149-81 52-31 98-81 157-97 96-24 516-22 622-8 15 26 28 55 38 86 9 30 17 62 21 94 5 32 8 64 8 94 4 24 0 42-9 58',
    'M202 171c50-53 104-109 238-111l-11 106z',
    'M486 60l245 0 0 99-247 2zM767 60l129 4c10 28 16 60 16 93l-142 0z',
    175, 834, 68,
  ],
};
SHAPES.devis = SHAPES.coupe;

/** a wheel is three circles: the tyre, the rim, ten spokes (the dashes of a wide stroke) */
export const wheelOf = (r) => ({
  tyre: { r: r + 7 },
  rim: { r: r - 13 },
  spokes: { r: r / 2 - 8, 'stroke-width': r - 16, 'stroke-dasharray': [0.36, 0.64].map((x) => ((r / 2 - 8) * x * Math.PI) / 5).join(' ') },
});
const wheel = (x, r) =>
  Object.entries(wheelOf(r))
    .map(([name, set]) => `<circle class="sil__${name}" cx="${x}" cy="${420 - r}"${Object.entries(set).map(([k, v]) => ` ${k}="${v}"`).join('')}/>`)
    .join('');
/** the drawing of a shape (src/styles/scenes/voiture.css, .sil): said beside it, never read out */
export function silhouette(type, cls = '') {
  const [top, front, rear, a, b, r] = SHAPES[type];
  return `<svg class="sil${cls && ` ${cls}`}" viewBox="0 0 1040 424" aria-hidden="true" focusable="false"><path class="sil__body" d="${top}z"/><path class="sil__front" d="${front}"/><path class="sil__rear" d="${rear}"/>${wheel(a, r)}${wheel(b, r)}<path class="sil__light" d="${top}"/></svg>`;
}
