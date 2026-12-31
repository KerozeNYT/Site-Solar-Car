/**
 * Where each drawn scene stands in the pages. A scene switched off (content/scenes/<name>.js,
 * `on: false`) gives nothing, and what it replaces comes back by itself.
 */
import { capotScene } from './capot.js';
import { forfaitsScene } from './forfaits.js';
import { teinteScene } from './teinte.js';
import { photoScene } from './photo.js';
import { pharesScene } from './phares.js';
import { cielScene } from './ciel.js';
import { filmScene } from './film.js';
import { bandesScene } from './bandes.js';
import { vraisScene } from './vrais.js';
import { finScene } from './fin.js';

export { capotScene, bandesScene, vraisScene, finScene, teinteScene, photoScene };

/** the scene of a service page, right under its header; `inline`: text with *emphasis* and links */
export function sceneFor(ctx, s, inline) {
  const section = (id) => (s.sections || []).find((x) => x.id === id);
  const scene = {
    'detailing-carrosserie': () => forfaitsScene(ctx, section('forfaits'), inline),
    'vitres-teintees': () => teinteScene(ctx),
    'renovation-phares': () => pharesScene(ctx),
    'ciel-etoile': () => cielScene(ctx),
    'covering-dechromage': () => filmScene(ctx),
  }[s.slug];
  return scene ? scene() : '';
}

/** the long-form section whose whole content is already in the scene of its page */
export const heldByScene = (ctx, id) => id === 'forfaits' && !!ctx.scenes.forfaits?.on;

/** the picture that opens each scene: on a phone it is on the first screen, it is asked for at once.
 *  [file, screens], AVIF when the scene has it (the browsers that do not know it skip the line) */
const PHONE = '(max-width: 760px)';
const FIRST = {
  'detailing-carrosserie': [['/img/scenes/forfaits-tall.avif', PHONE]],
  'ciel-etoile': [['/img/realisations/audi-s1-ciel-etoile-1280.webp', PHONE]],
  // (the same cuts as src/templates/scenes/phares.js, which is the first picture of the page at every size)
  'renovation-phares': [
    ['/img/scenes/phares-apres-tel.avif', '(max-width: 599px)'],
    ['/img/scenes/phares-apres-pc.avif', '(min-width: 600px)'],
  ],
  'covering-dechromage': [['/img/scenes/film-tall.avif', '(max-width: 599px)']],
  // (the condition of src/templates/scenes/teinte.js)
  'vitres-teintees': [['/img/scenes/teinte-salle-p.avif', '(max-width: 699px) and (orientation: portrait)']],
};
export const firstOfScene = (slug) =>
  (FIRST[slug] || []).map(([file, media]) => `\n<link rel="preload" as="image" media="${media}" type="image/${file.split('.').pop()}" href="${file}" fetchpriority="high">`).join('');
