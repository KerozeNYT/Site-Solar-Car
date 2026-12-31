/** What the templates of the drawn scenes share (src/templates/scenes/). */
import { esc, rich } from '../pages.js';

/** « à partir de 190 € » with its spaces kept together */
export const nb = (t) => rich(t).replace(/ (\d[\d  ]*) €/g, '&nbsp;$1&nbsp;€').replace(/(\d) (%|h|min|km)\b/g, '$1&nbsp;$2');
/** 1490 → « 1 490 € » */
export const euros = (n) => `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f')}\u00a0€`;

/** the still picture of a scene: a tall one for phones, a wide one for the others (scripts/scenes-fixes.mjs);
 *  `tall`: when the first one is taken */
export const stillOf = (id, alt, tall = '(max-aspect-ratio: 1/1)') => {
  const source = (shape, w, h, type, media) => `<source${media ? ` media="${media}"` : ''}${type === 'avif' ? ' type="image/avif"' : ''} srcset="/img/scenes/${id}-${shape}.${type}" width="${w}" height="${h}">`;
  return `<picture class="scene__still">${source('tall', 780, 1688, 'avif', tall)}${source('tall', 780, 1688, 'webp', tall)}${source('wide', 1600, 1000, 'avif')}<img src="/img/scenes/${id}-wide.webp" width="1600" height="1000" alt="${esc(alt)}" loading="lazy" decoding="async"></picture>`;
};

/** said on every drawn picture; a photo of the workshop says « Vraie photo » */
export const simu = (text = 'Simulation') => `<p class="simu">${esc(text)}</p>`;

/** the golden masking tape: a name, a word about it, a price. `tag`: the element (a, button, p…) */
export const tape = ({ name, note = '', price = '', from = false, tag = 'p', attrs = '', cls = '' }) =>
  `<${tag} class="tape${cls ? ` ${cls}` : ''}"${attrs ? ` ${attrs}` : ''}><b class="tape__name">${esc(name)}</b>${note ? ` <span class="tape__note">${esc(note)}</span>` : ''}${price ? ` <span class="tape__price">${from ? '<small>dès</small> ' : ''}${esc(price)}</span>` : ''}</${tag}>`;

const CARS = '/guides/prix-vitres-teintees-tours/#modeles';
/** the words « votre voiture », which open the choice of the car (src/js/voiture.js); without
 *  JavaScript they lead to the table of the cars */
export const carWord = (text = 'votre voiture') =>
  `<a class="mot" href="${CARS}" data-voiture-open><span data-voiture>${esc(text)}</span></a>`;
/** a window tint price that follows the car: « dès 210 € », then « 220 € ». `zone`: rear, front, all */
export const carPrice = (zone, text) => `<span data-voiture-prix="${zone}">${esc(text)}</span>`;
/** the same two in a text of content/: « Vitres arrière de [votre voiture](/guides/
 *  prix-vitres-teintees-tours/#modeles) : [dès 210 €](rear) » (docs/SCENES.md) */
export const carMarks = (html) =>
  html
    .replaceAll(`[votre voiture](${CARS})`, carWord())
    .replace(/\[([^\]]+)\]\((rear|front|all)\)/g, '<span data-voiture-prix="$2">$1</span>');
