/**
 * Texts and switches of the drawn scenes, one file each (content/scenes/<name>.js; their HTML in
 * src/templates/scenes/, their code in src/js/scenes/, their looks in src/styles/scenes/).
 * `on: false`: the scene is not in the page at all, and what it replaced comes back.
 */
import capot from './scenes/capot.js';
import forfaits from './scenes/forfaits.js';
import teinte from './scenes/teinte.js';
import photo from './scenes/photo.js';
import phares from './scenes/phares.js';
import ciel from './scenes/ciel.js';
import film from './scenes/film.js';
import bandes from './scenes/bandes.js';
import vrais from './scenes/vrais.js';
import fin from './scenes/fin.js';

export const scenes = { capot, forfaits, teinte, photo, phares, ciel, film, bandes, vrais, fin };
