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
    'vitres-teintees': () => teinteScene(ctx) + (process.env.ESSAI_PHOTO ? photoScene(ctx) : ''),
    'renovation-phares': () => pharesScene(ctx),
    'ciel-etoile': () => cielScene(ctx),
    'covering-dechromage': () => filmScene(ctx),
  }[s.slug];
  return scene ? scene() : '';
}

/** the long-form section whose whole content is already in the scene of its page */
export const heldByScene = (ctx, id) => id === 'forfaits' && !!ctx.scenes.forfaits?.on;
