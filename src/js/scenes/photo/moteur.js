/**
 * The heavy work on the photo, away from the page: this file is both the module that the page
 * imports (to know its address, and to work without a Worker where there is none) and the Worker
 * itself. The photo comes in once; then loops give outlines, and outlines give films.
 */
import { find } from './vitre.js';
import { skyOf, tint } from './film.js';

export const here = import.meta.url;
let photo;
let sky;
export const jobs = {
  photo(p) {
    photo = p;
    sky = skyOf(p);
  },
  find: ({ stroke, again }) => find(photo, stroke, again),
  tint: ({ p }) => tint(photo, p, sky),
};

if (typeof document === 'undefined') {
  onmessage = ({ data: [name, v] }) => {
    let r = null;
    try {
      r = jobs[name](v);
    } catch (e) {
      console.warn('[photo]', e);
    }
    postMessage(r, r?.layers?.map((l) => l.buffer) || []);
  };
  postMessage('ready');
}
