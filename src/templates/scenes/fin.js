import { esc } from '../pages.js';
import { nb } from './commun.js';
import { CORNERS, onScreen } from '../../js/scenes/plafond.js';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const minutes = (t) => t.split(':').reduce((h, m) => h * 60 + Number(m), 0);
/** thousandths of the width of the hexagon, as the drawing places them */
const at = (x, y) => onScreen(x, y).map((v, i) => Math.round(v * (i ? -1000 : 1000))).join(' ');

/** Home page, last screen: the ceiling goes out, the phone number stays lit (content/scenes/fin.js,
 *  src/js/scenes/fin.js). It takes the place of the closing band. Without JavaScript or without a
 *  graphics card, only the last hexagon is there, lit, and the hours of the week are written. */
export function finScene(ctx, { tel, chat, rating, address }) {
  const c = ctx.scenes.fin;
  const b = ctx.business;
  if (!c?.on) return '';
  const hours = b.openingHours.map((x) => [x.days.map((d) => DAYS.indexOf(d)), minutes(x.opens), minutes(x.closes)]);
  const spokes = CORNERS.map(([x, y]) => `M${at(x, y)}L${at(2 * x, 2 * y)}`).join('');
  return `<section class="fin" data-scene="fin" data-scene-hand data-heures="${esc(JSON.stringify(hours))}" aria-labelledby="fin-title">
    <canvas class="scene__canvas" aria-hidden="true"></canvas>
    <div class="fin__in">
      <h2 class="giant fin__titre" id="fin-title">${nb(c.title).replace('en partant', 'en&nbsp;partant')}</h2>
      <div class="fin__hex">
        <svg viewBox="-526 -632 1052 1149" aria-hidden="true"><radialGradient id="fin-verre" gradientUnits="userSpaceOnUse" cx="0" cy="-150" r="820"><stop offset=".6" stop-color="#4a4b50"/><stop offset="1" stop-color="#4a4b50" stop-opacity="0"/></radialGradient><path class="fin__eteints" stroke="url(#fin-verre)" d="${spokes}"/><path class="fin__allume" d="M${CORNERS.map(([x, y]) => at(x, y)).join('L')}Z"/></svg>
        <a class="fin__tel" href="${esc(tel)}">${esc(b.phone).replace(/ /g, '&nbsp;')}</a>
        <p class="fin__devis">${nb(c.quote)}</p>
      </div>
      <div class="fin__suite">
        <p class="fin__ouvre">${nb(c.open.replace('{heures}', b.hoursText.replace(/^D/, 'd')))}</p>
        <p class="fin__lieu">${esc(address)}</p>
        <div class="fin__actes"><a class="btn btn--primary" href="${esc(c.ask.href)}">${esc(c.ask.label)}</a>${chat ? `<a class="btn btn--ghost" href="${esc(chat)}" rel="noopener" target="_blank">${esc(c.chat)}</a>` : ''}<a class="btn btn--ghost" href="${esc(c.book.href)}">${esc(c.book.label)}</a></div>
        ${rating}
      </div>
      <p class="simu">${esc(c.said)}</p>
    </div>
  </section>`;
}
