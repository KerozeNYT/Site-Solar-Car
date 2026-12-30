import { call, render, getMe, esc, euros, dayLabel, icon, toast, sheet, closeSheet, plateHtml } from './main.js';
import { tap, countUp, still } from './fx.js';
import { itemName } from '../../../content/booking.js';

/**
 * « Mes documents » of the clients' app (#/documents, 16 December 2026): the safe of the client's
 * papers, made at the workshop (booking/appli.js docsOf): the guarantees still running at the top
 * (a shield that fills with them), then each visit (its day, its work, its car) with its files
 * (certificates, check-in, invoice) and its photos before / after, compared with a slider. Each file
 * is a link signed for a few hours: opened in the phone's own viewer, or shared / saved (Fichiers,
 * AirDrop, mail) from its sheet. The list is read again on each visit of the screen; the « Nouveau »
 * marks go once it has been seen.
 */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

let docs = null; // the last list read { visits, guarantees, count, fresh, at }
let loading = null;
let filter = 'tout';
const files = new Map(); // url -> File, ready to share (read when a sheet opens)

export const docsState = () => docs;

/** read the list (at most once a minute unless forced); the dock's badge follows */
export async function loadDocs({ force = false } = {}) {
  if (!getMe()) return null;
  if (!force && docs && Date.now() - docs.at < 60000) return docs;
  if (!loading)
    loading = call('documents')
      .then((j) => {
        docs = { ...j, at: Date.now() };
        badge();
        return docs;
      })
      .finally(() => (loading = null));
  return loading;
}
/** the number of new files on the dock's « Documents » */
export function badge() {
  const a = $('.ax-dock a[data-tab="documents"]');
  if (!a) return;
  let b = $('.ax-dock__badge', a);
  const n = docs?.fresh || 0;
  if (!n) return b?.remove();
  if (!b) {
    b = document.createElement('i');
    b.className = 'ax-dock__badge';
    a.append(b);
  }
  b.textContent = n > 9 ? '9+' : String(n);
}
export const forget = () => {
  docs = null;
  files.clear();
  badge();
};

const KIND = {
  certificat: { label: 'Certificat', ic: 'shield', tone: 'gold' },
  feux: { label: 'Certificat', ic: 'shield', tone: 'gold' },
  phares: { label: 'Garantie', ic: 'shield', tone: 'gold' },
  etat: { label: 'État des lieux', ic: 'clip', tone: 'blue' },
  facture: { label: 'Facture', ic: 'receipt', tone: 'ok' },
};
const ic = {
  shield: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2 19 6v5.6c0 4.4-3 8-7 9.4-4-1.4-7-5-7-9.4V6z"/><path d="m8.8 12.2 2.2 2.2 4.4-4.6"/></svg>',
  clip: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="4.5" width="14" height="16.5" rx="2"/><path d="M9 4.5V3.5h6v1M8.5 10h7M8.5 13.5h7M8.5 17h4"/></svg>',
  receipt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5h12v17l-2-1.3-2 1.3-2-1.3-2 1.3-2-1.3-2 1.3z"/><path d="M9 8h6M9 11.5h6M9 15h3.5"/></svg>',
  photo: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5.5" width="17" height="14" rx="2.5"/><circle cx="12" cy="12.5" r="3.4"/><path d="M8.5 5.5 10 3.5h4l1.5 2"/></svg>',
  open: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4.5h5.5V10M19.5 4.5 11 13M18 14v4.5a1 1 0 0 1-1 1H5.5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1H10"/></svg>',
  inf: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 15.5c-2 0-3.5-1.6-3.5-3.5S5 8.5 7 8.5c3.5 0 6.5 7 10 7 2 0 3.5-1.6 3.5-3.5S19 8.5 17 8.5c-3.5 0-6.5 7-10 7z"/></svg>',
};
export const docIcon = ic;
const fullDate = (d) => dayLabel(d, { day: 'numeric', month: 'long', year: 'numeric' });
const shortDate = (d) => dayLabel(d, { day: 'numeric', month: 'short', year: 'numeric' });
const carText = (car) => [car?.label, car?.plate].filter(Boolean).join(' · ');
const allDocs = () => (docs?.visits || []).flatMap((v) => v.docs.map((d) => ({ ...d, visit: v })));

/** the share of a guarantee of ten years already run (the ring), 1 for a lifetime one */
function ran(g) {
  if (!g.until) return 1;
  const a = Date.parse(`${g.since}T12:00:00Z`);
  const b = Date.parse(`${g.until}T12:00:00Z`);
  return Math.max(0.02, Math.min(1, (b - Date.now()) / (b - a)));
}

/** the years still covered, in the ring: « 10 ans » */
function yearsLeft(g) {
  const y = Math.max(0, Math.ceil((Date.parse(`${g.until}T12:00:00Z`) - Date.now()) / (365.25 * 86400000)));
  return `<span class="ax-ring__y">${y}<small>${y > 1 ? 'ans' : 'an'}</small></span>`;
}

function vault() {
  const gs = docs.guarantees || [];
  const n = gs.length;
  return `<section class="ax-card ax-vault ax-in${n ? '' : ' is-empty'}">
    <div class="ax-vault__shield" aria-hidden="true">
      <svg viewBox="0 0 120 132" class="ax-vault__svg"><defs><linearGradient id="axvg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f7e7b8"/><stop offset=".5" stop-color="#e3c27a"/><stop offset="1" stop-color="#8a6526"/></linearGradient></defs>
        <path class="ax-vault__edge" d="M60 6 108 24v38c0 30-21 54-48 64C33 116 12 92 12 62V24z"/>
        <path class="ax-vault__fill" d="M60 18 97 32v30c0 23-16 42-37 50-21-8-37-27-37-50V32z"/>
        <path class="ax-vault__tick" d="m42 64 12 12 25-26"/>
      </svg>
      <span class="ax-vault__scan"></span>
    </div>
    <div class="ax-vault__txt">
      <p class="ax-kicker">Garanties actives</p>
      <p class="ax-vault__n"><b data-count>${n}</b><span>${n > 1 ? 'garanties' : 'garantie'}</span></p>
      <p class="ax-muted">${n ? 'Gardées ici : présentez simplement l’appli à l’atelier.' : 'Vos certificats de garantie arrivent ici après votre passage à l’atelier.'}</p>
    </div>
    ${
      n
        ? `<ul class="ax-vault__list">${gs
            .map(
              (g) => `<li><span class="ax-ring" style="--p:${ran(g).toFixed(3)}">${g.until ? yearsLeft(g) : ic.inf}</span><span><b>${esc(g.title)}</b><small>${esc(g.text)}${carText(g.car) ? ` · ${esc(carText(g.car))}` : ''}</small></span></li>`
            )
            .join('')}</ul>`
        : ''
    }
  </section>`;
}

function docRow(d) {
  const k = KIND[d.kind] || KIND.certificat;
  const meta = d.kind === 'facture' ? `${euros(d.amount)} · ${d.paid ? 'acquittée' : 'à régler'} · ${shortDate(d.date)}` : `${esc(d.what)} · ${shortDate(d.date)}`;
  return `<li><button type="button" class="ax-doc ax-doc--${k.tone}" data-doc="${esc(d.url)}">
    <span class="ax-doc__ic">${ic[k.ic]}</span>
    <span class="ax-doc__main"><b>${esc(d.title)}</b><small>${meta}</small><span class="ax-doc__tags">${d.fresh ? '<i class="ax-new">Nouveau</i>' : ''}${d.badge ? `<i class="ax-doc__badge">${esc(d.badge)}</i>` : ''}</span></span>
    <span class="ax-doc__go">${icon.arrow}</span>
  </button></li>`;
}

function compare(v) {
  const a = v.photos.avant;
  const p = v.photos.apres;
  if (a.length && p.length)
    return `<div class="ax-compare" data-compare style="--x:50%">
      <img src="${esc(p[0])}" alt="Après" loading="lazy" decoding="async">
      <div class="ax-compare__before"><img src="${esc(a[0])}" alt="Avant" loading="lazy" decoding="async"></div>
      <span class="ax-compare__line" aria-hidden="true"><i></i></span>
      <span class="ax-compare__tag ax-compare__tag--a">Avant</span><span class="ax-compare__tag ax-compare__tag--p">Après</span>
      <input type="range" min="0" max="100" value="50" aria-label="Comparer avant et après">
    </div>${a.length + p.length > 2 ? `<div class="ax-thumbs">${[...a.map((u) => [u, 'Avant']), ...p.map((u) => [u, 'Après'])].map(([u, l]) => `<a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" alt="${l}" loading="lazy" decoding="async"><span>${l}</span></a>`).join('')}</div>` : ''}`;
  const one = a.length ? a : p;
  if (!one.length) return '';
  const l = a.length ? 'Avant' : 'Après';
  return `<div class="ax-thumbs">${one.map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" alt="${l}" loading="lazy" decoding="async"><span>${l}</span></a>`).join('')}</div>`;
}

function visitCard(v) {
  const ds = v.docs.filter((d) => filter === 'tout' || (filter === 'certificats' ? d.kind !== 'facture' : filter === 'factures' ? d.kind === 'facture' : false));
  const photos = (filter === 'tout' || filter === 'photos') && (v.photos.avant.length || v.photos.apres.length);
  if (!ds.length && !photos) return '';
  const [y, m, d] = v.date.split('-');
  return `<article class="ax-card ax-visit ax-in">
    <header class="ax-visit__head">
      <span class="ax-visit__day"><b>${Number(d)}</b><small>${esc(dayLabel(v.date, { month: 'short' }).replace('.', ''))}</small><small>${y}</small></span>
      <span><p class="ax-kicker">${esc(fullDate(v.date))}</p><h3 class="ax-visit__title">${esc(v.items.map(itemName).join(' + ') || 'Passage à l’atelier')}</h3>${carText(v.car) ? `<small class="ax-muted">${icon.car}${esc(carText(v.car))}</small>` : ''}</span>
    </header>
    ${ds.length ? `<ul class="ax-docs__list">${ds.map(docRow).join('')}</ul>` : ''}
    ${photos ? `<div class="ax-visit__photos"><p class="ax-kicker">${ic.photo}Photos de l’atelier</p>${compare(v)}</div>` : ''}
  </article>`;
}

function skeleton() {
  return `<section class="ax-card ax-vault ax-in is-loading"><div class="ax-skel ax-skel--shield"></div><div class="ax-vault__txt"><div class="ax-skel"></div><div class="ax-skel ax-skel--big"></div><div class="ax-skel"></div></div></section>${'<article class="ax-card ax-visit ax-in is-loading"><div class="ax-skel ax-skel--row"></div><div class="ax-skel ax-skel--row"></div></article>'.repeat(2)}`;
}

function list() {
  const vs = (docs?.visits || []).map(visitCard).filter(Boolean);
  if (!docs?.visits?.length)
    return `<section class="ax-card ax-docs__empty ax-in">
      <span class="ax-docs__holo" aria-hidden="true">${ic.receipt}${ic.shield}${ic.photo}</span>
      <h2 class="ax-h2">Votre coffre est <em>prêt</em></h2>
      <p class="ax-muted">Après chaque passage à l’atelier, vous retrouvez ici votre facture, votre certificat de garantie, l’état des lieux et les photos avant / après de votre voiture. Plus besoin de chercher un e-mail ou un papier.</p>
      <button class="ax-btn ax-btn--gold" type="button" data-go="#/reserver"><span>Réserver un créneau</span>${icon.arrow}</button>
    </section>`;
  return vs.length ? vs.join('') : `<p class="ax-muted ax-docs__none ax-in">Rien dans cette catégorie pour l’instant.</p>`;
}

function counts() {
  const all = allDocs();
  const photos = (docs?.visits || []).reduce((n, v) => n + v.photos.avant.length + v.photos.apres.length, 0);
  return { tout: all.length + (photos ? 1 : 0), certificats: all.filter((d) => d.kind !== 'facture').length, factures: all.filter((d) => d.kind === 'facture').length, photos };
}

function paint() {
  const view = $('[data-docs-body]');
  if (!view) return;
  const c = counts();
  view.innerHTML = `${vault()}
    <div class="ax-filters ax-in"${c.tout ? '' : ' hidden'} role="tablist" aria-label="Filtrer">${[
      ['tout', 'Tout'],
      ['certificats', 'Certificats'],
      ['factures', 'Factures'],
      ['photos', 'Photos'],
    ]
      .map(([k, l]) => `<button type="button" role="tab" class="ax-filter${filter === k ? ' is-on' : ''}" aria-selected="${filter === k}" data-filter="${k}">${l}${k !== 'tout' && c[k] ? ` <small>${c[k]}</small>` : ''}</button>`)
      .join('')}</div>
    <div class="ax-docs__visits">${list()}</div>`;
  $$('.ax-in', view).forEach((el, i) => el.style.setProperty('--i', i + 2));
  countUp($('.ax-vault [data-count]', view), docs.guarantees?.length || 0, { dur: 900 });
}

/** the screen */
export function docsScreen() {
  const me = getMe();
  render(
    `<section class="ax-screen ax-docs">
      <header class="ax-hello ax-in"><p class="ax-kicker">${ic.shield}Coffre-fort numérique</p><h1 class="ax-title ax-title--md">Mes <em>documents</em></h1><p class="ax-muted">Factures, certificats de garantie, états des lieux et photos de vos passages à l’atelier${me?.first ? `, ${esc(me.first)}` : ''}.</p></header>
      <div data-docs-body>${docs ? '' : skeleton()}</div>
      <p class="ax-fine ax-in">Chaque document s’ouvre par un lien sécurisé, valable quelques heures. Une question sur une facture ou une garantie ? Appelez l’atelier.</p>
    </section>`,
    { stage: 'off', tab: 'documents' }
  );
  if (docs) paint();
  loadDocs({ force: true })
    .then(() => {
      if (location.hash !== '#/documents') return;
      paint();
      // seen: the marks stay on this screen, gone on the next visit and on the badge
      if (docs.fresh) {
        call('documents/vus', { method: 'POST', body: {} }).catch(() => {});
        docs = { ...docs, fresh: 0 };
        badge();
      }
    })
    .catch((err) => {
      if (location.hash !== '#/documents') return;
      if (!docs) $('[data-docs-body]').innerHTML = `<section class="ax-card ax-in"><p class="ax-kicker">Hors ligne</p><p class="ax-muted">${esc(err.message)}</p><button class="ax-btn ax-btn--ghost ax-btn--sm" type="button" data-go="#/documents">Réessayer</button></section>`;
      else toast(err.message, 'err');
    });
}

/** a file's sheet: what it is, « Ouvrir » (the phone's viewer), « Enregistrer ou partager » */
function docSheet(url) {
  const d = allDocs().find((x) => x.url === url);
  if (!d) return;
  const k = KIND[d.kind] || KIND.certificat;
  const canShare = !!navigator.canShare && !!window.File;
  sheet(`<div class="ax-docsheet">
    <div class="ax-paper ax-paper--${k.tone}" aria-hidden="true">
      <span class="ax-paper__ic">${ic[k.ic]}</span>
      <span class="ax-paper__lines"><i></i><i></i><i></i><i></i></span>
      <span class="ax-paper__seal">SOLAR CAR 37</span>
      <span class="ax-paper__shine"></span>
    </div>
    <p class="ax-kicker">${esc(k.label)} · ${esc(fullDate(d.date))}</p>
    <h2 class="ax-title ax-title--sm">${esc(d.title)}</h2>
    <p class="ax-muted">${esc(d.what)}${d.kind === 'facture' ? ` · <b>${euros(d.amount)}</b> · ${d.paid ? 'acquittée' : 'à régler à l’atelier'}` : ''}</p>
    ${d.sub ? `<p class="ax-docsheet__sub">${esc(d.sub)}</p>` : ''}
    ${d.car?.label || d.car?.plate ? `<div class="ax-docsheet__car">${d.car.plate ? plateHtml(d.car.plate, 'ax-plate--mini') : ''}<span>${esc(d.car.label || '')}</span></div>` : ''}
    ${d.badge ? `<p class="ax-docsheet__badge">${ic.shield}${esc(d.badge)}</p>` : ''}
    <a class="ax-btn ax-btn--gold" href="${esc(d.url)}" target="_blank" rel="noopener" data-open-doc><span>Ouvrir le PDF</span>${ic.open}</a>
    ${canShare ? `<button class="ax-btn ax-btn--ghost" type="button" data-share-doc="${esc(d.url)}" disabled><span>Préparation…</span>${icon.share}</button>` : `<a class="ax-btn ax-btn--ghost" href="${esc(d.url)}&dl=1" download="${esc(d.file)}"><span>Télécharger</span>${icon.share}</a>`}
    <button class="ax-btn ax-btn--quiet" type="button" data-close>Fermer</button>
  </div>`);
  if (canShare) prepare(d);
}
/** the file read in advance, so « Enregistrer ou partager » opens the share sheet right on the tap */
async function prepare(d) {
  const btn = () => $(`[data-share-doc="${CSS.escape(d.url)}"]`);
  try {
    let f = files.get(d.url);
    if (!f) {
      const res = await fetch(d.url);
      if (!res.ok) throw new Error(res.status === 410 ? 'Lien expiré : rouvrez l’écran Documents.' : 'Document momentanément indisponible.');
      const blob = await res.blob();
      f = new File([blob], d.file, { type: blob.type || 'application/pdf' });
      files.set(d.url, f);
    }
    const b = btn();
    if (!b) return;
    if (!navigator.canShare({ files: [f] })) {
      b.outerHTML = `<a class="ax-btn ax-btn--ghost" href="${esc(d.url)}&dl=1" download="${esc(d.file)}"><span>Télécharger</span>${icon.share}</a>`;
      return;
    }
    b.disabled = false;
    b.firstElementChild.textContent = 'Enregistrer ou partager';
  } catch (err) {
    const b = btn();
    if (b) {
      b.firstElementChild.textContent = 'Partage indisponible';
      b.title = err.message;
    }
  }
}

function wireCompare(el) {
  const input = $('input', el);
  const set = () => el.style.setProperty('--x', `${input.value}%`);
  input.addEventListener('input', set);
  // the finger (or the mouse) drags the line; a vertical move still scrolls the page (touch-action)
  let drag = false;
  const at = (e) => {
    const r = el.getBoundingClientRect();
    input.value = String(Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100)));
    set();
  };
  el.addEventListener('pointerdown', (e) => {
    drag = true;
    el.dataset.touched = '1';
    el.setPointerCapture?.(e.pointerId);
    at(e);
  });
  el.addEventListener('pointermove', (e) => drag && at(e));
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(ev, () => (drag = false));
  // a short sweep the first time the comparison comes on screen, to show it moves
  if (still() || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(
    (es) => {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const step = (t) => {
        const k = Math.min(1, (t - t0) / 1600);
        if (document.activeElement === input || el.dataset.touched) return;
        input.value = String(50 + Math.sin(k * Math.PI * 2) * 22 * (1 - k));
        set();
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    },
    { threshold: 0.6 }
  );
  io.observe(el);
}

// the screen's gestures
document.addEventListener('click', async (e) => {
  const f = e.target.closest('[data-filter]');
  if (f) {
    tap();
    filter = f.dataset.filter;
    return paint();
  }
  const d = e.target.closest('[data-doc]');
  if (d) {
    tap();
    return docSheet(d.dataset.doc);
  }
  const s = e.target.closest('[data-share-doc]');
  if (s) {
    const file = files.get(s.dataset.shareDoc);
    if (!file) return;
    try {
      await navigator.share({ files: [file], title: file.name });
      closeSheet();
    } catch (err) {
      if (err?.name !== 'AbortError') toast('Partage impossible : utilisez « Ouvrir le PDF ».', 'err');
    }
    return;
  }
  if (e.target.closest('[data-open-doc]')) tap();
});
new MutationObserver(() => {
  for (const el of $$('[data-compare]:not([data-wired])')) {
    el.dataset.wired = '1';
    wireCompare(el);
  }
}).observe(document.body, { childList: true, subtree: true });
