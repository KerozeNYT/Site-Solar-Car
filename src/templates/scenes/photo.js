import { esc, whatsappHref } from '../pages.js';
import { glazing } from '../../../content/regulation.js';
import { carPrice, carWord, euros, nb } from './commun.js';

// the edge of the rear window of the photo, found by the tool itself (src/js/scenes/photo/vitre.js)
// from a loop as loose as the one drawn first (src/js/scenes/photo.js): the same 64 points
const TAPE =
  'M946 640L928 628L910 616L892 603L874 591L855 580L837 568L818 557L799 546L780 536L760 527L739 522L717 519L696 518L674 518L652 519L630 520L609 522L587 524L565 525L543 526L522 528L500 530L478 532L457 534L435 537L414 542L425 560L439 577L454 593L470 607L487 622L503 636L519 651L535 666L550 681L566 696L582 711L597 727L612 743L628 758L644 772L662 784L684 782L706 780L727 777L749 774L770 770L792 767L813 763L835 759L856 756L878 752L899 748L921 744L942 738L963 733L983 726L1003 717L1022 706L1016 692L999 678L981 665L964 653Z';

/** a drawing of 24 × 24, in the colour of the text beside it */
const icon = (d) => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="${d}"/></svg>`;
const ICON = {
  take: icon('M4 8.5A1.5 1.5 0 0 1 5.5 7h2.2L9 4.8h6L16.3 7h2.2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5zM12 9.4a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8z'),
  choose: icon('M5.5 4.5h13A1.5 1.5 0 0 1 20 6v12a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18V6a1.5 1.5 0 0 1 1.5-1.5zM4.3 16.7l4.7-4.7 4 4 2.3-2.3 4.4 4.4M15.2 7.9a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6z'),
  live: icon('M4.5 6.5h9.3a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5H4.5A1.5 1.5 0 0 1 3 16V8a1.5 1.5 0 0 1 1.5-1.5zM15.3 10.5L21 7.8v8.4l-5.7-2.7'),
  close: icon('M5.5 5.5l13 13M18.5 5.5l-13 13'),
  undo: icon('M8 5L4 9l4 4M4.5 9H14a5 5 0 0 1 0 10h-3.5'),
  bare: icon('M12 5C7 5 3.5 9.5 2.5 12c1 2.5 4.5 7 9.5 7s8.5-4.5 9.5-7C20.5 9.5 17 5 12 5zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'),
  keep: icon('M12 4v11M7.5 10.8L12 15.3l4.5-4.5M5 19.5h14'),
};

/** a car from the side, its front windows or its rear ones in gold */
const car = (side) => `<svg class="essai__car" viewBox="0 0 120 44" aria-hidden="true">
    <path d="M4 31v-6c0-3.4 2-5.5 5.5-6.2L22 9.5C25.5 6.9 30 5.5 35 5.5h21c7 0 12.5 2.3 18 6.5l9 6.6 19 3c8 1.4 13 3.9 13.5 8.4v3c0 1.6-1 2.5-2.5 2.5h-6.5a9.5 9.5 0 0 0-19 0h-54a9.5 9.5 0 0 0-19 0H7c-2 0-3-1-3-4.5z"/>
    <circle cx="24" cy="35.5" r="6.2"/><circle cx="97" cy="35.5" r="6.2"/>
    <path${side === 'rear' ? ' class="is-on"' : ''} d="M20.5 18.6L28 12c2-1.7 4.5-2.5 7.5-2.5H46v9.1z"/>
    <path${side === 'front' ? ' class="is-on"' : ''} d="M50 9.5h6c5.5 0 10 1.8 14.5 5.3l5 3.8H50z"/>
    <path class="is-edge${side === 'rear' ? ' is-on' : ''}" d="M13.5 16l8.3-6.2"/><path class="is-edge${side === 'front' ? ' is-on' : ''}" d="M70 9.6l10.5 7.7"/>
  </svg>`;

/** the six glasses in front of the lit hexagons of the workshop: radio buttons, one finger slides along */
function glasses(shades, legend, first = 25) {
  let light = 'M600-9V22M600 108v31';
  for (let x = 0; x < 600; x += 100) light += `M${x}-9V22l50 24v38l-50 24v31M${x + 50} 46l50-24M${x + 50} 84l50 24`;
  return `<fieldset class="verres"><legend class="visually-hidden">${nb(legend)}</legend>
    ${`<svg viewBox="0 0 600 130" preserveAspectRatio="none" aria-hidden="true"><path d="${light}"/></svg>`.repeat(2)}
    ${[...shades]
      .sort((a, b) => b - a)
      .map((s) => `<label style="--o:${(1 - (s / 100) ** (1 / 2.2)).toFixed(3)}"><input type="radio" name="verre" value="${s}"${s === first ? ' checked' : ''}><i></i><span>${s}&nbsp;%</span></label>`)
      .join('')}
    <b aria-hidden="true"></b>
  </fieldset>`;
}

/**
 * The tint on the visitor's own photo (src/js/scenes/photo.js): a real photo of the workshop, the
 * golden tape around its rear window, and the ways to bring one's own picture. Those need
 * JavaScript, which shows them; until then, the way to the quote form is there.
 */
export function photoScene(ctx) {
  const c = ctx.scenes.photo;
  if (!c?.on) return '';
  const T = ctx.pricing.tint;
  const { photo: p, camera: v } = c;
  const chat = whatsappHref(ctx.business, p.chat[1]);
  const both = ([a, b]) => `<span class="only-touch">${nb(a)}</span><span class="only-mouse">${nb(b)}</span>`;
  const line = `<p class="essai__line">${nb(c.line)
    .replace('{shade}', '<strong data-shade></strong>')
    .replace('{car}', carWord())
    .replace('{price}', `<strong>${carPrice('rear', `dès\u00a0${euros(Math.min(...Object.values(T.rearPackage)))}`)}</strong>`)}</p>`;
  const file = (name, i, cls, extra = '') =>
    `<label class="btn ${cls} photo__btn">${i}<span>${esc(name)}</span><input class="visually-hidden" type="file" accept="image/*"${extra} data-photo-file></label>`;
  const act = (id, name, i) => `<button type="button" data-act="${id}">${i}<span>${esc(name)}</span></button>`;
  const shut = `<button class="essai__close" type="button" aria-label="${esc(c.close)}">${ICON.close}</button>`;
  // (on the whole screen there is neither header nor bar: the one golden button is here)
  const quote = (name) => `<a class="btn btn--gold essai__go" href="/contact/?prestation=vitres-teintees" data-act="quote">${esc(name)}</a>`;
  const title = (t, small, role = 'status') => `<p class="essai__title${small ? ' essai__title--s' : ''}" role="${role}">${t}</p>`;

  // <noscript>: there the photo goes with the quote form, so the lead and « rien ne nous est envoyé » would not be true
  return `<section id="ma-photo" class="photo" data-scene="photo" data-scene-hand aria-labelledby="ma-photo-title">
    <figure class="photo__shot">
      <div class="photo__frame">
        <picture><source type="image/avif" srcset="/img/scenes/photo-m2.avif"><img src="/img/scenes/photo-m2.webp" width="1080" height="1420" alt="${esc(c.alt)}" loading="lazy" decoding="async"></picture>
        <svg viewBox="0 0 1080 1420" aria-hidden="true"><path d="${TAPE}"/><path d="${TAPE}"/><path d="${TAPE}"/></svg>
      </div>
      <figcaption class="simu">${nb(c.credit)}</figcaption>
    </figure>
    <div class="container photo__text">
      <h2 class="giant" id="ma-photo-title">${nb(c.title)}</h2>
      <p class="photo__lead">${both([c.lead, c.leadMouse])}</p>
      <div class="photo__ways" hidden>
        ${file(c.take, ICON.take, 'btn--primary photo__touch', ' capture="environment"')}
        ${file(c.choose, ICON.choose, 'btn--ghost photo__touch')}
        ${file(c.choose, ICON.choose, 'btn--primary photo__mouse')}
        <span class="photo__drop only-mouse">${esc(c.drop)}</span>
        ${v.on ? `<button class="photo__live" type="button" data-photo-live hidden>${ICON.live}<span>${esc(c.live)}</span></button>` : ''}
      </div>
      <p class="photo__without">${nb(c.without[0])} <a href="/contact/?prestation=vitres-teintees">${esc(c.without[1])}</a>.</p>
      <p class="photo__private">${nb(c.private)}</p>
      <noscript><style>.photo__lead,.photo__private{display:none}.photo__without{margin-top:18px}</style></noscript>
    </div>
    <template data-box="photo"><dialog class="essai" aria-label="${esc(p.name)}" data-step="wait">
      <div class="essai__stage" tabindex="0" role="group" aria-label="${esc(p.stage)}" aria-describedby="essai-keys"><div class="essai__world"></div><canvas aria-hidden="true"></canvas></div>
      <p class="essai__big" aria-hidden="true"></p>
      <p class="essai__said simu" data-simu="${esc(c.simu)}" data-bare="${esc(p.bare)}" hidden></p>
      ${shut}
      <div class="essai__panel">
        <div data-for="wait">${title(nb(p.wait))}</div>
        <div data-for="bad">${title(nb(p.unreadable), true, 'alert')}${file(p.other, ICON.choose, 'btn--ghost')}${chat ? `<a class="btn btn--ghost" href="${esc(chat)}" rel="noopener" target="_blank">${esc(p.chat[0])}</a>` : ''}</div>
        <div data-for="loop"><svg class="essai__hint" viewBox="0 0 88 60" aria-hidden="true"><path d="M17 43l12-22c1.5-2.6 3.5-4 7-4h21c4 0 6.5 1.2 9 4l8 12v10z"/><path pathLength="1" d="M24 12C10 20 4 40 12 48s54 8 68 0 2-30-12-37S40 6 22 14"/></svg><div>${title(both(p.loop))}<p class="essai__note">${both(p.loopNote)}</p><p class="essai__note essai__keys" id="essai-keys">${nb(p.keys)}</p></div></div>
        <div data-for="side">${title(nb(p.side))}<div class="essai__sides">${['front', 'rear'].map((s) => `<button type="button" data-side="${s}">${car(s)}<b>${esc(p[s][0])}</b><small>${esc(p[s][1])}</small></button>`).join('')}</div><p class="essai__note">${nb(p.again)}</p></div>
        <div data-for="law">${title(nb(p.law))}<p class="essai__note">${nb(p.lawNote.replaceAll('{min}', glazing.frontMin)).replace('au-dessus', '<span style="white-space:nowrap">$&</span>')}</p><button class="btn btn--ghost" type="button" data-act="next">${esc(p.lawNext)}</button></div>
        <div data-for="shade">
          <div class="essai__acts">${act('undo', p.undo, ICON.undo)}${act('bare', p.bare, ICON.bare)}${act('keep', p.keep, ICON.keep)}</div>
          ${glasses(T.shades, c.glasses)}
          ${line}
          <p class="essai__note"><span class="essai__full">${nb(c.same)} ${nb(p.adds)}</span><span class="essai__brief">${nb(c.brief)}</span></p>
          ${quote(p.send)}
        </div>
      </div>
      <p class="essai__more">${nb(p.more)}</p>
      <div class="essai__kept" hidden><p>${nb(p.hold)}</p><img alt="${esc(p.stage)}"><button class="btn btn--ghost" type="button">${esc(c.close)}</button></div>
    </dialog></template>
    ${v.on ? `<template data-box="camera"><dialog class="essai essai--camera" aria-label="${esc(v.name)}" data-step="wait">
      <div class="essai__stage"><div class="essai__pane"><video playsinline muted aria-label="${esc(v.pane)}"></video><div class="essai__glass"><span>${esc(v.bare)}</span><span>${nb(v.film)} <b data-shade></b></span></div></div><canvas aria-hidden="true"></canvas></div>
      <p class="essai__big" aria-hidden="true"></p>
      <p class="essai__said simu">${esc(c.simu)}</p>
      ${shut}
      <div class="essai__panel">
        <div data-for="wait">${title(nb(v.wait), true)}</div>
        <div data-for="bad">${title('', true, 'alert')}<button class="btn btn--ghost" type="button" data-act="again" hidden>${esc(v.again)}</button>${file(v.choose, ICON.choose, 'btn--ghost')}</div>
        <div data-for="shade">
          ${glasses(T.shades, c.glasses)}
          ${line}
          <p class="essai__note">${nb(c.brief)} ${nb(v.night)}</p>
          ${quote(v.quote)}
        </div>
      </div>
      <p class="essai__more">${nb(v.lower)}</p>
      <script type="application/json">${JSON.stringify({ slept: v.slept, refused: v.refused, busy: v.busy, missing: v.missing }).replace(/ (?=[:;!?])/g, '\u00a0')}</script>
    </dialog></template>` : ''}
  </section>`;
}
