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
  find: ({ stroke, again, small }) => find(photo, stroke, again, small),
  tint: ({ p }) => tint(photo, p, sky),
  forget() {
    photo = null;
  },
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
    // once for nothing, while the visitor looks at the photo: the real loop is answered ten times faster
    if (name === 'photo') jobs.tint({ p: jobs.find({ stroke: Array.from({ length: 40 }, (_, i) => [v.w * (0.5 + 0.12 * Math.cos(i * 0.157)), v.h * (0.5 + 0.06 * Math.sin(i * 0.157))]) }) || [[0, 0], [9, 0], [9, 9]] });
  };
  postMessage('ready');
}
