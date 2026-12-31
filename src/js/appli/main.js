import { tintVehicles } from '../../../content/pricing.js';
import { itemName } from '../../../content/booking.js';
import { premium, tierOf, nextTier } from '../../../content/offers.js';
import { dust, confetti, holo, countUp, glassLight, tap, still } from './fx.js';
import { bookScreen, bookReturn } from './book.js';
import { docsScreen, loadDocs, docsState, forget as forgetDocs, docIcon } from './docs.js';
import { notifCard, paintNotifCard, inviteWanted, inviteCard, syncPush, forgetPush, clearBadge } from './notifs.js';
import { createVitrine } from './vitrine.js';

/**
 * The clients' app, www.solarcar37.fr/appli/ (docs/APPLI.md): an account opened with a code
 * e-mailed (on the client's own file at the workshop, never a second one), the garage of the
 * client's cars, the welcome voucher of 10 € unlocked when the app is opened from the home screen,
 * the appointments booked here (booking/appli.js on the booking server), Premium. Above the
 * welcome and home screens, the vitrine of the workshop's real jobs (vitrine.js).
 * Screens drawn here, under the hash (#/accueil…), with the View Transitions of the browser.
 */
const D = JSON.parse(document.getElementById('ax-data')?.textContent || '{}');
const API = D.api;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (s = '') => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const euros = (n) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: Number.isInteger(Math.round(Number(n) * 100) / 100) ? 0 : 2, maximumFractionDigits: 2 }).format(Number(n) || 0);
export const dayLabel = (date, o = { weekday: 'long', day: 'numeric', month: 'long' }) => new Intl.DateTimeFormat('fr-FR', { ...o, timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`)).replace(/\b1 (?=[a-zéû])/, '1er ');
export const hour = (t) => String(t || '').replace(/^0/, '').replace(':00', '\u00a0h').replace(':', '\u00a0h\u00a0');
const longDate = (ms) => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' }).format(new Date(ms)).replace(/\b1 (?=[a-zéû])/, '1er ');
const todayParis = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date());
const daysTo = (date) => Math.round((Date.parse(`${date}T12:00:00Z`) - Date.parse(`${todayParis()}T12:00:00Z`)) / 86400000);

// ------------------------------------------------------------------ what the phone keeps
const LS = {
  get(k, d = null) {
    try {
      const v = localStorage.getItem(k);
      return v == null ? d : JSON.parse(v);
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {}
  },
  del(k) {
    try {
      localStorage.removeItem(k);
    } catch {}
  },
};
const K = { token: 'sc37-appli-token', me: 'sc37-appli-me', email: 'sc37-appli-email', car: 'sc37-appli-car', pending: 'sc37-appli-pending' };
let token = LS.get(K.token);
let me = token ? LS.get(K.me) : null;

export const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const UA = navigator.userAgent;
const ios = /iphone|ipad|ipod/i.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const android = /android/i.test(UA);
const phone = ios || android;
const platform = () => (ios ? (/ipad/i.test(UA) ? 'iPad' : 'iPhone') : android ? 'Android' : 'Ordinateur');

// ------------------------------------------------------------------ the booking server
export async function call(path, { method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch(`${API}/api/appli/${path}`, { method, headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new Error('Pas de connexion : vérifiez votre réseau et réessayez.');
  }
  const j = await res.json().catch(() => ({}));
  if (res.status === 401 && j.signedOut && token) {
    signOut();
    throw new Error('Votre session a expiré : reconnectez-vous.');
  }
  if (!res.ok || j.ok === false) throw Object.assign(new Error(j.error || 'Une erreur est survenue : réessayez dans un instant.'), { data: j, status: res.status });
  return j;
}
function setMe(m) {
  me = m;
  LS.set(K.me, m);
  paintAvatar();
}
addEventListener('ax-me', (e) => e.detail && setMe(e.detail));
function signIn(t, m) {
  token = t;
  LS.set(K.token, t);
  setMe(m);
}
function signOut() {
  token = null;
  me = null;
  LS.del(K.token);
  LS.del(K.me);
  forgetDocs();
  paintAvatar();
}
export const getMe = () => me;
export const getToken = () => token;
export async function refreshMe() {
  if (!token) return null;
  const j = await call('moi');
  setMe(j.me);
  return me;
}

// ------------------------------------------------------------------ the vitrine (the stage)
// (the 3D car that stood here was taken off on 16 December 2026: the real jobs instead)
const stageEl = $('[data-stage]');
let vit = null;
export function stageMode(mode) {
  // made the first time it is shown: a client going straight to « Réserver » loads no photo
  if (mode !== 'off' && !vit) vit = createVitrine(stageEl, D.showcase || [], { start: me ? Math.floor(Math.random() * (D.showcase?.length || 1)) : 0 });
  const on = mode !== 'off' && vit?.size > 0;
  document.body.dataset.stage = on ? mode : 'off';
  stageEl.inert = !on;
}
export const catOf = (type) => tintVehicles.find((v) => v.id === type)?.cat || 'berline';
export const typeLabel = (type) => tintVehicles.find((v) => v.id === type)?.label || '';
/** a car without a make and model takes its type's name (« Break »): picking the type, the colour
    and the plate is enough */
const named = (c) => ({ ...c, label: String(c.label || '').trim() || typeLabel(c.type) });
const filled = (c) => !!(String(c.label || '').trim() || c.type || c.plate);
// ------------------------------------------------------------------ the screens
const view = $('[data-view]');
const dock = $('[data-dock]');
const top = $('[data-top]');
const toastEl = $('[data-toast]');
let toastT = 0;
export function toast(text, kind = '') {
  toastEl.textContent = text;
  toastEl.className = `ax-toast is-on${kind ? ` is-${kind}` : ''}`;
  clearTimeout(toastT);
  toastT = setTimeout(() => (toastEl.className = 'ax-toast'), 3800);
}
export function go(hash) {
  if (location.hash === hash) route();
  else location.hash = hash;
}
/** draw a screen: its HTML, its stage, the dock; the entrance of its parts one after the other */
export function render(html, { stage: mode = 'off', tab = '', chrome = true } = {}) {
  const swap = () => {
    view.innerHTML = html;
    stageMode(mode);
    dock.hidden = !chrome;
    top.hidden = !chrome;
    document.body.classList.toggle('is-chrome', chrome);
    for (const a of $$('a', dock)) a.classList.toggle('is-on', a.dataset.tab === tab);
    moveGlow(tab);
    $$('.ax-in', view).forEach((el, i) => el.style.setProperty('--i', i));
    scrollTo(0, 0);
    for (const el of $$('[data-holo]', view)) holo(el);
  };
  // the screen that leaves: moved (not copied) into a layer of its own at the same place, which
  // fades out with a blur while the new one comes in (the swap stays synchronous: each screen wires
  // its fields right after render())
  if (view.childElementCount && !still()) {
    const r = view.getBoundingClientRect();
    const ghost = document.createElement('div');
    ghost.className = 'ax-view ax-ghost';
    ghost.setAttribute('aria-hidden', 'true');
    ghost.inert = true;
    ghost.style.cssText = `top:${r.top}px;left:${r.left}px;width:${r.width}px`;
    ghost.append(...view.childNodes);
    document.body.append(ghost);
    setTimeout(() => ghost.remove(), 420);
  }
  swap();
}
function moveGlow(tab) {
  const a = $(`a[data-tab="${tab}"]`, dock);
  const g = $('[data-dock-glow]');
  if (!a) {
    g.style.opacity = '0';
    return;
  }
  requestAnimationFrame(() => {
    g.style.opacity = '1';
    g.style.transform = `translateX(${a.offsetLeft + a.offsetWidth / 2 - g.offsetWidth / 2}px)`;
  });
}
function paintAvatar() {
  const el = $('[data-avatar]');
  if (el) el.textContent = me ? `${(me.first || '?')[0]}${(me.last || '')[0] || ''}`.toUpperCase() : '';
}

/** the bottom sheet (install guide, confirmations) */
export function sheet(html) {
  const s = $('[data-sheet]');
  $('[data-sheet-panel]').innerHTML = `<span class="ax-sheet__grip" aria-hidden="true"></span>${html}`;
  s.hidden = false;
  requestAnimationFrame(() => s.classList.add('is-open'));
  $('[data-sheet-panel] button, [data-sheet-panel] a')?.focus({ preventScroll: true });
}
export function closeSheet() {
  const s = $('[data-sheet]');
  s.classList.remove('is-open');
  setTimeout(() => s.classList.contains('is-open') || (s.hidden = true), 320);
}

// ------------------------------------------------------------------ small parts
export const icon = {
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
  share: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M5 11v8.5a1.5 1.5 0 0 0 1.5 1.5h11a1.5 1.5 0 0 0 1.5-1.5V11"/></svg>',
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/></svg>',
  phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 3.5h2.6l1.4 4.2-2 1.4a12 12 0 0 0 6.3 6.3l1.4-2 4.2 1.4v2.6a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2z"/></svg>',
  pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/></svg>',
  insta: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".8"/></svg>',
  cal: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/></svg>',
  drop: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5s6 6.4 6 10.5a6 6 0 0 1-12 0c0-4.1 6-10.5 6-10.5z"/></svg>',
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4l-5.3 3 1.2-6L3.4 9.3l6-.7z"/></svg>',
  gift: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="8.5" width="17" height="12" rx="2"/><path d="M3.5 12.5h17M12 8.5v12M12 8.5S10.5 4 8 4.6C6 5.1 6.6 8.5 12 8.5zm0 0s1.5-4.5 4-3.9c2 .5 1.4 3.9-4 3.9z"/></svg>',
  lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>',
  out: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4.5h4a1.5 1.5 0 0 1 1.5 1.5v12a1.5 1.5 0 0 1-1.5 1.5h-4M10 16.5 14.5 12 10 7.5M14.5 12H4"/></svg>',
  bolt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 3 5 13.5h6L10 21l8-10.5h-6z"/></svg>',
  car: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 15.5 5.6 10a2 2 0 0 1 1.9-1.4h9a2 2 0 0 1 1.9 1.4l1.6 5.5M3.5 15.5h17v3a1 1 0 0 1-1 1h-1.5a1 1 0 0 1-1-1v-1h-10v1a1 1 0 0 1-1 1H4.5a1 1 0 0 1-1-1z"/></svg>',
  doc: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 3.5h7l4 4v12a1 1 0 0 1-1 1h-10a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1z"/><path d="M13.5 3.5v4h4M9 12.5h6M9 16h6"/></svg>',
};
export const plateHtml = (plate, cls = '') => `<span class="ax-plate ${cls}"><i>F</i><b>${esc(plate || 'AB-123-CD')}</b><u>37</u></span>`;
const mapsUrl = () => (ios ? `https://maps.apple.com/?daddr=${encodeURIComponent(`SOLAR CAR 37, ${D.address}`)}` : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`SOLAR CAR 37, ${D.address}`)}`);
const tel = () => `tel:${String(D.phone || '').replace(/\s/g, '')}`;

/** the welcome voucher drawn as a holographic card */
function voucherCard(g, { locked = false } = {}) {
  const amount = g?.amount ?? me?.giftAmount ?? 10;
  return `<div class="ax-holo${locked ? ' is-locked' : ''}${g && !g.open ? ' is-spent' : ''}" data-holo>
    <div class="ax-holo__foil"></div><div class="ax-holo__glare"></div>
    <div class="ax-holo__in">
      <div class="ax-holo__head"><img src="/img/brand/embleme-128.webp" width="30" height="30" alt=""><span>Bon de bienvenue</span><em>${locked ? icon.lock : g && !g.open ? 'Utilisé' : 'Actif'}</em></div>
      <p class="ax-holo__amount"><b data-count="${amount}">${amount}</b><small>€</small></p>
      <p class="ax-holo__code">${locked ? 'Débloqué à l’ouverture depuis l’écran d’accueil' : g ? esc(g.code) : ''}</p>
      <div class="ax-holo__foot"><span>${locked ? 'SOLAR CAR 37 · Vouvray' : g?.open ? `Valable jusqu’au ${esc(longDate(g.expires))}` : g ? 'Merci, à bientôt !' : ''}</span><span class="ax-holo__chip"></span></div>
    </div>
  </div>`;
}

// ------------------------------------------------------------------ welcome (signed out)
function welcome() {
  render(
    `<section class="ax-screen ax-welcome">
      <div class="ax-spacer"></div>
      <div class="ax-hero ax-in">
        <p class="ax-kicker"><span class="ax-pulse"></span>L’appli officielle · Atelier de Vouvray</p>
        <h1 class="ax-title">Votre voiture.<br><em>Votre atelier.</em><br>Dans la poche.</h1>
        <p class="ax-lead">Réservez en quelques secondes sur les créneaux libres, retrouvez vos rendez-vous, vos factures et vos garanties : tout l’atelier, au même endroit.</p>
      </div>
      <div class="ax-card ax-gift-teaser ax-in">
        ${voucherCard(null, { locked: !standalone() })}
        <p><b>10 € offerts</b> sur votre prochaine prestation, dès que vous ouvrez l’appli depuis votre écran d’accueil.</p>
      </div>
      <div class="ax-tiles ax-in">
        <div class="ax-tile">${icon.bolt}<b>Réservez en 30 s</b><span>Les vrais créneaux de l’atelier</span></div>
        <div class="ax-tile">${icon.doc}<b>Vos garanties</b><span>Factures et certificats, toujours sur vous</span></div>
        <div class="ax-tile">${icon.cal}<b>Vos rendez-vous</b><span>Date, reste à payer, itinéraire</span></div>
        <div class="ax-tile">${icon.star}<b>Premium</b><span>−${premium.percent} % toute l’année</span></div>
      </div>
      <div class="ax-ctas ax-in">
        <button class="ax-btn ax-btn--gold" type="button" data-go="#/inscription"><span>Créer mon compte</span>${icon.arrow}</button>
        <button class="ax-btn ax-btn--ghost" type="button" data-go="#/connexion">J’ai déjà un compte</button>
      </div>
      ${standalone() ? '' : installCard()}
      <p class="ax-fine ax-in">Pas de mot de passe : un code vous est envoyé par e-mail. Déjà client ? Votre compte est relié à votre fiche de l’atelier, sans doublon.</p>
    </section>`,
    { stage: 'tall', chrome: false }
  );
}
function installCard() {
  return `<button class="ax-card ax-install ax-in" type="button" data-act="install">
    <span class="ax-install__icon"><img src="/appli/icon-192.png" width="48" height="48" alt=""></span>
    <span class="ax-install__text"><b>Installer l’appli</b><small>${ios ? 'En 3 gestes, depuis Safari' : android ? 'En un geste, sans passer par un store' : 'Sur votre téléphone : scannez le QR code'}</small></span>
    ${icon.arrow}
  </button>`;
}

// ------------------------------------------------------------------ install guide
let deferred = null;
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferred = e;
});
addEventListener('appinstalled', () => {
  deferred = null;
  toast('Appli installée : ouvrez-la depuis votre écran d’accueil pour débloquer vos 10 €.', 'ok');
});
function installGuide() {
  if (deferred) {
    deferred.prompt();
    deferred.userChoice.finally(() => (deferred = null));
    return;
  }
  const steps = ios
    ? [
        [icon.share, 'Touchez <b>Partager</b>', 'l’icône en bas de Safari (ou en haut sur iPad)'],
        [icon.plus, 'Choisissez <b>Sur l’écran d’accueil</b>', 'faites défiler la liste si besoin, puis <b>Ajouter</b>'],
        [icon.gift, 'Ouvrez <b>SOLAR CAR</b>', 'depuis votre écran d’accueil : vos 10 € s’y débloquent'],
      ]
    : android
      ? [
          ['<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="19" r="1.6"/></svg>', 'Touchez le <b>menu ⋮</b>', 'en haut à droite du navigateur'],
          [icon.plus, '<b>Installer l’application</b>', 'ou « Ajouter à l’écran d’accueil »'],
          [icon.gift, 'Ouvrez <b>SOLAR CAR</b>', 'depuis votre écran d’accueil : vos 10 € s’y débloquent'],
        ]
      : null;
  sheet(
    steps
      ? `<h2 class="ax-h2">Installer l’appli</h2><p class="ax-muted">Gratuite, sans store, elle prend moins de place qu’une photo.</p>
        <ol class="ax-steps">${steps.map(([ic, a, b], i) => `<li style="--i:${i}"><span class="ax-steps__ic">${ic}</span><span><b class="ax-steps__n">${i + 1}</b>${a}<small>${b}</small></span></li>`).join('')}</ol>
        ${ios ? '<p class="ax-fine">Sur iPhone, l’appli installée garde ses propres données : connectez-vous une fois dedans (un code par e-mail, 10 secondes).</p>' : ''}
        <button class="ax-btn ax-btn--gold" type="button" data-close>J’ai compris</button>`
      : `<h2 class="ax-h2">Sur votre téléphone</h2><p class="ax-muted">Scannez ce code avec l’appareil photo de votre téléphone : l’appli s’ouvre, prête à installer.</p>
        <div class="ax-qr"><img src="/appli/qr.svg" width="220" height="220" alt="QR code de www.solarcar37.fr/appli/"></div>
        <p class="ax-fine">Ou ouvrez <b>www.solarcar37.fr/appli</b> sur votre téléphone.</p>
        <button class="ax-btn ax-btn--ghost" type="button" data-close>Fermer</button>`
  );
}

// ------------------------------------------------------------------ sign-up and sign-in
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const COLORS = [
  ['Noir', '#0d0e10'],
  ['Blanc', '#f0f0ec'],
  ['Gris', '#5d6168'],
  ['Argent', '#b7bbc1'],
  ['Bleu nuit', '#12204a'],
  ['Bleu', '#1f4fa0'],
  ['Rouge', '#9e141a'],
  ['Vert', '#1d3a29'],
  ['Beige', '#c6b08a'],
  ['Orange', '#d2691e'],
  ['Jaune', '#dcae0a'],
  ['Bordeaux', '#541022'],
];
const MODELS = [...new Set(tintVehicles.flatMap((v) => v.models || []))];
export const cleanPlate = (v) => String(v || '').toUpperCase().replace(/[^A-Z0-9 -]/g, '').slice(0, 12);
const fmtPlate = (v) => {
  const p = cleanPlate(v).replace(/[\s-]/g, '');
  return /^[A-Z]{2}\d{3}[A-Z]{2}$/.test(p) ? `${p.slice(0, 2)}-${p.slice(2, 5)}-${p.slice(5)}` : cleanPlate(v).trim();
};
/** the fields of a car (the garage, the sign-up): its name, its plate, its kind, its paint */
export function carFields(c, { tint = true } = {}) {
  return `<label class="ax-field"><span>Marque et modèle</span><input name="label" list="ax-models" value="${esc(c.label)}" placeholder="Peugeot 3008" maxlength="60" autocomplete="off"></label>
    <datalist id="ax-models">${MODELS.map((m) => `<option value="${esc(m)}">`).join('')}</datalist>
    <label class="ax-field ax-field--plate"><span>Plaque</span><span class="ax-plate ax-plate--input"><i>F</i><input name="plate" value="${esc(c.plate)}" placeholder="AB-123-CD" maxlength="12" autocapitalize="characters" autocomplete="off" spellcheck="false"><u>37</u></span></label>
    <fieldset class="ax-field"><legend>Type de véhicule</legend><div class="ax-chips">${tintVehicles.map((v) => `<button type="button" class="ax-chip${c.type === v.id ? ' is-on' : ''}" data-type="${v.id}" aria-pressed="${c.type === v.id}">${esc(v.label)}<small>${esc(v.example)}</small></button>`).join('')}</div></fieldset>
    <fieldset class="ax-field"><legend>Couleur</legend><div class="ax-swatches">${COLORS.map(([n, hex]) => `<button type="button" class="ax-swatch${c.color === hex ? ' is-on' : ''}" data-color="${hex}" style="--c:${hex}" aria-label="${n}" aria-pressed="${c.color === hex}"></button>`).join('')}<label class="ax-swatch ax-swatch--custom" style="--c:${esc(c.color || '#1b1d22')}" aria-label="Autre couleur"><input type="color" name="color" value="${esc(c.color || '#1b1d22')}"></label></div></fieldset>
    ${
      tint
        ? `<fieldset class="ax-field"><legend>Vitres arrière aujourd’hui</legend><div class="ax-seg" role="radiogroup">${[0, 70, 50, 35, 20, 5].map((t) => `<button type="button" role="radio" class="${Number(c.tint) === t ? 'is-on' : ''}" data-tint="${t}" aria-checked="${Number(c.tint) === t}">${t ? `${t} %` : 'Origine'}</button>`).join('')}</div></fieldset>`
        : ''
    }`;
}
/** the car fields wired: each change shown at once on the car's card (vcard) */
export function wireCar(root, c, onChange) {
  const changed = () => {
    paintVcard(c);
    onChange?.(c);
  };
  root.addEventListener('input', (e) => {
    const t = e.target;
    if (t.name === 'label') c.label = t.value;
    if (t.name === 'plate') c.plate = cleanPlate(t.value);
    if (t.name === 'color') {
      c.color = t.value;
      t.closest('label').style.setProperty('--c', t.value);
      $$('[data-color]', root).forEach((b) => b.classList.remove('is-on'));
    }
    changed();
  });
  root.addEventListener('change', (e) => {
    if (e.target.name === 'plate') {
      e.target.value = c.plate = fmtPlate(e.target.value);
      changed();
    }
  });
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-type], [data-color], [data-tint]');
    if (!b) return;
    tap();
    if (b.dataset.type) c.type = b.dataset.type;
    if (b.dataset.color) c.color = b.dataset.color;
    if (b.dataset.tint != null) c.tint = Number(b.dataset.tint);
    const group = b.parentElement;
    for (const x of group.children) {
      const on = x === b;
      x.classList.toggle('is-on', on);
      x.setAttribute(x.getAttribute('role') === 'radio' ? 'aria-checked' : 'aria-pressed', String(on));
    }
    changed();
  });
}

/** the car's card (the garage, the sign-up): its paint as a glow, its name, its type, its plate,
    its windows; drawn again at each change of the fields */
// the glow of the paint on the card: a black one lifted to gunmetal (a black glow would not show)
const glow = (hex) => {
  const m = /^#([0-9a-f]{6})$/i.exec(String(hex || ''));
  if (!m) return '#3a404b';
  const n = parseInt(m[1], 16);
  return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255 < 0.1 ? '#3a404b' : `#${m[1]}`;
};
const colorName = (hex) => COLORS.find(([, h]) => h.toLowerCase() === String(hex || '').toLowerCase())?.[0] || 'Sur mesure';
function vcardIn(c, { tint = c.tint } = {}) {
  const name = String(c.label || '').trim() || typeLabel(c.type) || 'Votre voiture';
  return `<span class="ax-vcard__paint" aria-hidden="true"></span><span class="ax-vcard__sheen" aria-hidden="true"></span>
    <span class="ax-vcard__top"><span class="ax-kicker">${icon.car}Ma voiture</span>${c.type ? `<em>${esc(typeLabel(c.type))}</em>` : ''}</span>
    <b class="ax-vcard__name">${esc(name)}</b>
    <span class="ax-vcard__foot">
      ${plateHtml(c.plate, c.plate ? '' : 'is-empty')}
      <span class="ax-vcard__reads"><span><small>Couleur</small><b><i style="--c:${esc(c.color || '#1b1d22')}"></i>${esc(colorName(c.color))}</b></span><span><small>Vitres</small><b>${Number(tint) > 0 ? `${Number(tint)} %` : 'd’origine'}</b></span></span>
    </span>`;
}
function vcard(c, o) {
  return `<div class="ax-vcard ax-in" data-vcard style="--c:${esc(c.color || '#1b1d22')};--g:${esc(glow(c.color))}">${vcardIn(c, o)}</div>`;
}
function paintVcard(c, o) {
  const el = $('[data-view] [data-vcard]');
  if (!el) return;
  el.style.setProperty('--c', c.color || '#1b1d22');
  el.style.setProperty('--g', glow(c.color));
  el.innerHTML = vcardIn(c, o);
}

/** the tint shown as a sample of film held over a photo, as at the workshop: the part seen
    through it darkens with the shade (a preview: the real shade is chosen on real samples) */
const FILM = { 0: 0.04, 70: 0.34, 50: 0.54, 35: 0.7, 20: 0.83, 5: 0.94 };
export function filmHtml(v, { small = false } = {}) {
  return `<div class="ax-film${small ? ' ax-film--sm' : ''}" data-film>
    <img class="ax-film__photo" src="/img/realisations/porsche-911-detailing-960.webp" alt="" loading="lazy" decoding="async">
    <span class="ax-film__clear">Sans film</span>
    <div class="ax-film__pane" data-film-pane style="--shade:${FILM[v] ?? FILM[0]}">
      <span class="ax-film__glare" aria-hidden="true"></span>
      <span class="ax-film__label"><b data-film-v>${v ? `${v} %` : 'Origine'}</b><small data-film-t>${v ? 'Film NANO céramique' : 'Vitre d’origine'}</small></span>
    </div>
  </div>`;
}
export function paintFilm(root, v) {
  const pane = $('[data-film-pane]', root);
  if (!pane) return;
  pane.style.setProperty('--shade', String(FILM[v] ?? FILM[0]));
  $('[data-film-v]', pane).textContent = v ? `${v} %` : 'Origine';
  $('[data-film-t]', pane).textContent = v ? 'Film NANO céramique' : 'Vitre d’origine';
}

const su = { step: 1, first: '', last: '', phone: '', email: LS.get(K.email, ''), car: { label: '', plate: '', type: '', color: '#0d0e10', tint: 0 }, sent: 0 };
function signup() {
  const step = su.step;
  const dots = [1, 2, 3].map((n) => `<span class="${n < step ? 'is-done' : n === step ? 'is-on' : ''}"></span>`).join('');
  const head = `<div class="ax-stepper ax-in"><button class="ax-icon-btn" type="button" data-act="su-back" aria-label="Retour">${icon.back}</button><div class="ax-stepper__dots">${dots}</div><span class="ax-stepper__n">${step}/3</span></div>`;
  let body = '';
  if (step === 1) {
    body = `<div class="ax-in"><p class="ax-kicker">Créer mon compte</p><h1 class="ax-title ax-title--md">Faisons <em>connaissance</em></h1><p class="ax-lead">Déjà venu à l’atelier ? Avec le même e-mail ou le même téléphone, votre compte rejoint votre fiche client.</p></div>
      <form class="ax-card ax-form ax-in" data-form="su1" novalidate>
        <div class="ax-row"><label class="ax-field"><span>Prénom</span><input name="first" value="${esc(su.first)}" autocomplete="given-name" required maxlength="60"></label><label class="ax-field"><span>Nom</span><input name="last" value="${esc(su.last)}" autocomplete="family-name" required maxlength="60"></label></div>
        <label class="ax-field"><span>Téléphone</span><input name="phone" type="tel" value="${esc(su.phone)}" autocomplete="tel" inputmode="tel" required placeholder="06 12 34 56 78"></label>
        <label class="ax-field"><span>E-mail</span><input name="email" type="email" value="${esc(su.email)}" autocomplete="email" inputmode="email" required placeholder="vous@exemple.fr"></label>
        <p class="ax-error" data-error role="alert"></p>
        <button class="ax-btn ax-btn--gold" type="submit"><span>Continuer</span>${icon.arrow}</button>
      </form>`;
  } else if (step === 2) {
    body = `<div class="ax-in"><p class="ax-kicker">Votre garage</p><h1 class="ax-title ax-title--md">Votre <em>voiture</em></h1><p class="ax-lead">Son type fixe le prix des vitres teintées ; sa couleur et sa plaque aident à la reconnaître à l’atelier.</p></div>
      ${vcard(su.car)}
      <form class="ax-card ax-form ax-in" data-form="su2" novalidate>
        ${carFields(su.car)}
        <p class="ax-error" data-error role="alert"></p>
        <button class="ax-btn ax-btn--gold" type="submit"><span>Recevoir mon code</span>${icon.arrow}</button>
        <button class="ax-btn ax-btn--quiet" type="button" data-act="su-skip">Plus tard</button>
      </form>`;
  } else {
    body = codeForm(su.email, 'su');
  }
  render(`<section class="ax-screen ax-auth">${head}${body}</section>`, { stage: 'off', chrome: false });
  if (step === 2) wireCar($('[data-form="su2"]'), su.car);
  if (step === 3) wireCode('su');
}
function codeForm(email, kind) {
  return `<div class="ax-in"><p class="ax-kicker">Vérification</p><h1 class="ax-title ax-title--md">Votre <em>code</em></h1><p class="ax-lead">Nous venons de l’envoyer à <b>${esc(email)}</b>. Il est valable 15 minutes.</p></div>
    <form class="ax-card ax-form ax-in" data-form="code" data-kind="${kind}" novalidate>
      <label class="ax-otp"><input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="\\d{6}" maxlength="6" aria-label="Code à 6 chiffres" required><span class="ax-otp__boxes" aria-hidden="true">${'<i></i>'.repeat(6)}</span></label>
      <p class="ax-error" data-error role="alert"></p>
      <button class="ax-btn ax-btn--gold" type="submit"><span>Valider</span>${icon.check}</button>
      <p class="ax-fine">Rien reçu ? Regardez dans les indésirables. <button class="ax-link" type="button" data-act="resend" disabled>Renvoyer un code <span data-wait></span></button></p>
    </form>`;
}
let resendT = 0;
function wireCode(kind) {
  const f = $('[data-form="code"]');
  const input = f.elements.code;
  const boxes = $$('.ax-otp__boxes i', f);
  const paint = () => {
    const v = input.value.replace(/\D/g, '').slice(0, 6);
    if (v !== input.value) input.value = v;
    boxes.forEach((b, i) => {
      b.textContent = v[i] || '';
      b.classList.toggle('is-on', i === Math.min(v.length, 5) && document.activeElement === input);
      b.classList.toggle('is-full', !!v[i]);
    });
    if (v.length === 6) f.querySelector('[type="submit"]').click(); // (requestSubmit: iOS 16 and later only)
  };
  input.addEventListener('input', paint);
  input.addEventListener('focus', paint);
  input.addEventListener('blur', paint);
  setTimeout(() => input.focus(), 350);
  // the next code: after 45 s
  const btn = $('[data-act="resend"]', f);
  const wait = $('[data-wait]', f);
  clearInterval(resendT);
  const tick = () => {
    const left = Math.max(0, 45 - Math.round((Date.now() - su.sent) / 1000));
    btn.disabled = left > 0;
    wait.textContent = left ? `(${left} s)` : '';
    if (!left) clearInterval(resendT);
  };
  tick();
  resendT = setInterval(tick, 1000);
  btn.dataset.kind = kind;
}
async function askCode(email, signup) {
  await call('code', { method: 'POST', body: { email, ...(signup ? { signup } : {}) } });
  su.sent = Date.now();
  LS.set(K.email, email);
}
async function checkCode(email, code) {
  const j = await call('verifier', { method: 'POST', body: { email, code, standalone: standalone() } });
  signIn(j.token, j.me);
  return j;
}

const li = { step: 1, email: LS.get(K.email, '') };
function login() {
  const head = `<div class="ax-stepper ax-in"><button class="ax-icon-btn" type="button" data-act="li-back" aria-label="Retour">${icon.back}</button><div class="ax-stepper__dots"><span class="${li.step === 1 ? 'is-on' : 'is-done'}"></span><span class="${li.step === 2 ? 'is-on' : ''}"></span></div><span class="ax-stepper__n">${li.step}/2</span></div>`;
  const body =
    li.step === 1
      ? `<div class="ax-in"><p class="ax-kicker">Connexion</p><h1 class="ax-title ax-title--md">Bon <em>retour</em></h1><p class="ax-lead">Votre e-mail, et c’est tout : nous vous envoyons un code à 6 chiffres.</p></div>
        <form class="ax-card ax-form ax-in" data-form="li1" novalidate>
          <label class="ax-field"><span>E-mail</span><input name="email" type="email" value="${esc(li.email)}" autocomplete="email" inputmode="email" required placeholder="vous@exemple.fr"></label>
          <p class="ax-error" data-error role="alert"></p>
          <button class="ax-btn ax-btn--gold" type="submit"><span>Recevoir mon code</span>${icon.arrow}</button>
          <button class="ax-btn ax-btn--quiet" type="button" data-go="#/inscription">Pas encore de compte ? Le créer</button>
        </form>`
      : codeForm(li.email, 'li');
  render(`<section class="ax-screen ax-auth">${head}${body}</section>`, { stage: 'off', chrome: false });
  if (li.step === 2) wireCode('li');
}

async function afterSignIn(j) {
  if (j.how) toast(j.how === 'email' ? 'Nous vous avons reconnu : votre compte est relié à votre fiche client.' : 'Nous vous avons reconnu grâce à votre téléphone : compte relié à votre fiche.', 'ok');
  else toast(`Bienvenue ${j.me.first} !`, 'ok');
  if (standalone()) await unlock();
  go('#/accueil');
}

/** opened from the home screen: the app counts as installed, and the welcome voucher comes (once) */
async function unlock() {
  if (!token || !standalone() || (me?.installed && me?.gift)) return;
  try {
    const j = await call('installee', { method: 'POST', body: { platform: platform() } });
    setMe(j.me);
    if (j.fresh && j.me.gift) celebrate(j.me.gift);
  } catch {}
}
function celebrate(g) {
  sheet(`<div class="ax-celebrate">
    <p class="ax-kicker">Appli installée</p>
    <h2 class="ax-title ax-title--md">Vos <em>${euros(g.amount)}</em> sont là</h2>
    ${voucherCard(g)}
    <p class="ax-muted">Il se déduit tout seul quand vous réservez dans l’appli, jusqu’au ${esc(longDate(g.expires))}. Il vaut aussi à l’atelier : donnez simplement son code.</p>
    <button class="ax-btn ax-btn--gold" type="button" data-act="book-gift"><span>Réserver avec mon bon</span>${icon.arrow}</button>
    <button class="ax-btn ax-btn--quiet" type="button" data-close>Plus tard</button>
  </div>`);
  holo($('[data-sheet-panel] [data-holo]'));
  countUp($('[data-sheet-panel] [data-count]'), g.amount);
  setTimeout(() => confetti({ y: innerHeight * 0.55 }), 250);
  tap(30);
}

// ------------------------------------------------------------------ home
export function selectedCar() {
  const cars = me?.cars || [];
  return cars.find((c) => c.id === LS.get(K.car)) || cars[0] || null;
}
function home() {
  const car = selectedCar();
  const cars = me.cars || [];
  const next = me.rdv?.upcoming?.[0];
  const g = me.gift;
  const hello = new Date().getHours() < 18 ? 'Bonjour' : 'Bonsoir';
  const giftBlock = g
    ? `<section class="ax-card ax-voucher ax-in">${voucherCard(g)}${g.open ? `<div class="ax-voucher__go"><button class="ax-btn ax-btn--gold" type="button" data-act="book-gift"><span>L’utiliser</span>${icon.arrow}</button><button class="ax-btn ax-btn--ghost" type="button" data-act="copy" data-copy="${esc(g.code)}">Copier le code</button></div>` : ''}</section>`
    : `<section class="ax-card ax-voucher ax-in">${voucherCard(null, { locked: true })}<div class="ax-voucher__go">${standalone() ? `<button class="ax-btn ax-btn--gold" type="button" data-act="unlock"><span>Débloquer mes 10 €</span>${icon.arrow}</button>` : `<button class="ax-btn ax-btn--gold" type="button" data-act="install"><span>Installer et débloquer 10 €</span>${icon.arrow}</button>`}</div></section>`;
  const rdv = next
    ? `<section class="ax-card ax-next ax-in">
        <div class="ax-next__count"><b>${daysTo(next.date) <= 0 ? 'Auj.' : `J-${daysTo(next.date)}`}</b><span>${daysTo(next.date) === 1 ? 'demain' : daysTo(next.date) <= 0 ? '' : 'jours'}</span></div>
        <div class="ax-next__main">
          <p class="ax-kicker">Prochain rendez-vous</p>
          <h2 class="ax-h2">${esc(dayLabel(next.date))}<br><em>${esc(hour(next.time))}</em></h2>
          <ul class="ax-next__items">${next.items.map((i) => `<li>${esc(itemName(i))}</li>`).join('')}</ul>
          <p class="ax-muted">${next.left > 0 ? `Reste à régler à l’atelier : <b>${euros(next.left)}</b>` : 'Tout est réglé.'}</p>
          <div class="ax-next__go"><a class="ax-btn ax-btn--ghost ax-btn--sm" href="${mapsUrl()}" target="_blank" rel="noopener">${icon.pin}Itinéraire</a><button class="ax-btn ax-btn--ghost ax-btn--sm" type="button" data-act="ics" data-date="${esc(next.date)}" data-time="${esc(next.time)}" data-items="${esc(next.items.map(itemName).join(' + '))}">${icon.cal}Agenda</button></div>
        </div>
      </section>`
    : `<section class="ax-card ax-next ax-next--none ax-in"><div class="ax-next__main"><p class="ax-kicker">Rendez-vous</p><h2 class="ax-h2">Rien de prévu <em>pour l’instant</em></h2><p class="ax-muted">Les créneaux de l’atelier, en direct : 8 h, 10 h, 13 h ou 15 h.</p><button class="ax-btn ax-btn--gold ax-btn--sm" type="button" data-go="#/reserver"><span>Trouver un créneau</span>${icon.arrow}</button></div></section>`;
  const cards = (me.cards || []).length
    ? `<section class="ax-card ax-in"><p class="ax-kicker">Mes cartes et bons</p><ul class="ax-list">${me.cards.map((c) => `<li><span class="ax-list__ic">${icon.gift}</span><span><b>${esc(c.label)}</b><small>${esc(c.code)} · jusqu’au ${esc(longDate(c.expires))}</small></span><b class="ax-list__v">${euros(c.balance)}</b></li>`).join('')}</ul></section>`
    : '';
  const past = (me.rdv?.past || []).length
    ? `<section class="ax-card ax-in"><p class="ax-kicker">Historique</p><ul class="ax-list">${me.rdv.past.slice(0, 6).map((r) => `<li><span class="ax-list__ic">${icon.check}</span><span><b>${esc(r.items.map(itemName).join(' + ') || 'Prestation')}</b><small>${esc(dayLabel(r.date, { day: 'numeric', month: 'long', year: 'numeric' }))}${r.vehicle ? ` · ${esc(r.vehicle)}` : ''}</small></span><b class="ax-list__v">${euros(r.total)}</b></li>`).join('')}</ul><button class="ax-link" type="button" data-go="#/documents">${icon.doc}<span>Factures, certificats et photos dans <b>Mes documents</b></span>${icon.arrow}</button></section>`
    : '';
  render(
    `<section class="ax-screen ax-home">
      <div class="ax-spacer"></div>
      <header class="ax-hello ax-in"><p class="ax-kicker">${esc(new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Paris' }).format(new Date()).replace(/ 1 (?=[a-zéû])/, ' 1er '))}</p><h1 class="ax-title ax-title--md">${hello} <em>${esc(me.first)}</em></h1>${cars.length ? '' : `<button class="ax-btn ax-btn--ghost ax-btn--sm" type="button" data-go="#/garage">${icon.plus}Ajouter ma voiture</button>`}</header>
      ${cars.length > 1 ? `<div class="ax-carpick ax-in" role="group" aria-label="La voiture de mes réservations">${cars.map((c) => `<button type="button" class="ax-carpick__b${c.id === car?.id ? ' is-on' : ''}" data-pick="${esc(c.id)}" aria-pressed="${c.id === car?.id}"><i style="--c:${esc(c.color)}"></i>${esc(c.label)}</button>`).join('')}</div>` : ''}
      ${rdv}
      ${inviteWanted() ? inviteCard() : ''}
      ${giftBlock}
      <div class="ax-quick ax-in">
        <button type="button" data-go="#/reserver">${icon.cal}<span>Réserver</span></button>
        <button type="button" data-act="try-tint">${icon.drop}<span>Tester une teinte</span></button>
        <button type="button" data-go="#/premium">${icon.star}<span>Premium</span></button>
        <a href="${mapsUrl()}" target="_blank" rel="noopener">${icon.pin}<span>Itinéraire</span></a>
        <a href="${tel()}">${icon.phone}<span>Appeler</span></a>
        <a href="${esc(D.instagram)}" target="_blank" rel="noopener">${icon.insta}<span>Instagram</span></a>
      </div>
      <div data-home-docs>${homeDocs()}</div>
      ${cards}
      ${past}
      <p class="ax-fine ax-in">SOLAR CAR 37 · ${esc(D.address)} · ${esc(D.hours)}</p>
    </section>`,
    { stage: 'mid', tab: 'accueil' }
  );
  countUp($('.ax-voucher [data-count]'), g?.balance ?? me.giftAmount ?? 10);
  loadDocs()
    .then(() => {
      const el = $('[data-view] [data-home-docs]');
      if (el && !el.childElementCount) el.innerHTML = homeDocs();
    })
    .catch(() => {});
}

/** the home's card of the documents: how many, the guarantees, the last one in (its « Nouveau ») */
function homeDocs() {
  const d = docsState();
  if (!d?.count) return '';
  const last = d.visits.flatMap((v) => v.docs).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
  const g = d.guarantees?.length || 0;
  return `<section class="ax-card ax-homedocs">
    <button type="button" class="ax-homedocs__go" data-go="#/documents">
      <span class="ax-homedocs__stack" aria-hidden="true"><i></i><i></i><i>${docIcon.shield}</i></span>
      <span class="ax-homedocs__txt"><span class="ax-kicker">Mes documents${d.fresh ? ` <i class="ax-new">${d.fresh > 1 ? `${d.fresh} nouveaux` : 'Nouveau'}</i>` : ''}</span><b>${d.count} document${d.count > 1 ? 's' : ''}${g ? ` · ${g} garantie${g > 1 ? 's' : ''} active${g > 1 ? 's' : ''}` : ''}</b>${last ? `<small>Dernier : ${esc(last.title)}</small>` : ''}</span>
      <span class="ax-homedocs__arrow">${icon.arrow}</span>
    </button>
  </section>`;
}

// ------------------------------------------------------------------ garage
let draft = null; // the cars being edited
let editing = null; // the id of the car shown
let trying = null; // a shade tried in the simulator (not saved)
function garage({ tryTint = false } = {}) {
  if (!draft) draft = structuredClone(me.cars || []);
  if (!draft.length) draft.push({ id: `n${Date.now().toString(36).slice(-6)}`, label: '', plate: '', type: '', color: '#0d0e10', tint: 0, isNew: true });
  const car = draft.find((c) => c.id === editing) || draft.find((c) => c.id === selectedCar()?.id) || draft[0];
  editing = car.id;
  trying = tryTint ? 20 : null;
  const dirty = JSON.stringify(draft.map(({ isNew, ...c }) => c)) !== JSON.stringify(me.cars || []);
  const shade = trying ?? (Number(car.tint) || 0);
  render(
    `<section class="ax-screen ax-garage">
      <div class="ax-in"><p class="ax-kicker">Mon garage</p><h1 class="ax-title ax-title--md">${draft.length > 1 ? 'Mes <em>voitures</em>' : 'Ma <em>voiture</em>'}</h1></div>
      <div class="ax-garage__strip ax-in">
        ${draft.map((c) => `<button type="button" class="ax-carcard${c.id === car.id ? ' is-on' : ''}" data-edit="${esc(c.id)}"><i style="--c:${esc(c.color)}"></i><b>${esc(c.label || 'Nouvelle voiture')}</b><small>${esc(c.plate || typeLabel(c.type) || 'à compléter')}</small></button>`).join('')}
        ${draft.length < 6 ? `<button type="button" class="ax-carcard ax-carcard--add" data-act="car-add">${icon.plus}<b>Ajouter</b></button>` : ''}
      </div>
      ${vcard(car)}
      <section class="ax-card ax-sim ax-in" data-sim>
        <div class="ax-sim__head"><p class="ax-kicker">${icon.drop} Simulateur de teinte</p><span class="ax-sim__v" data-sim-v>${shade ? `${shade} %` : 'Origine'}</span></div>
        ${filmHtml(shade)}
        <input class="ax-range" type="range" min="0" max="5" step="1" value="${Math.max(0, [0, 70, 50, 35, 20, 5].indexOf(shade))}" data-sim-range aria-label="Teinte des vitres arrière">
        <div class="ax-range__ticks" aria-hidden="true"><span>Origine</span><span>70</span><span>50</span><span>35</span><span>20</span><span>5 %</span></div>
        <p class="ax-muted" data-sim-text>${simText(shade)}</p>
        <button class="ax-btn ax-btn--gold ax-btn--sm" type="button" data-act="book-tint"${trying ? '' : ' hidden'}><span>Réserver cette teinte</span>${icon.arrow}</button>
      </section>
      <form class="ax-card ax-form ax-in" data-form="car" novalidate>
        <div class="ax-form__head"><p class="ax-kicker">Fiche du véhicule</p>${draft.length > 1 || !car.isNew ? `<button class="ax-link ax-link--danger" type="button" data-act="car-del">Retirer</button>` : ''}</div>
        ${carFields(car)}
        <p class="ax-error" data-error role="alert"></p>
      </form>
      <div class="ax-savebar${dirty ? ' is-on' : ''}" data-savebar><button class="ax-btn ax-btn--gold" type="button" data-act="car-save"><span>Enregistrer mon garage</span>${icon.check}</button></div>
    </section>`,
    { stage: 'off', tab: 'garage' }
  );
  const bar = $('[data-savebar]');
  wireCar($('[data-form="car"]'), car, () => {
    bar.classList.add('is-on');
    const card = $(`[data-edit="${CSS.escape(car.id)}"]`);
    if (card) card.innerHTML = `<i style="--c:${esc(car.color)}"></i><b>${esc(car.label || 'Nouvelle voiture')}</b><small>${esc(car.plate || typeLabel(car.type) || 'à compléter')}</small>`;
  });
  const range = $('[data-sim-range]');
  range.addEventListener('input', () => {
    const v = [0, 70, 50, 35, 20, 5][Number(range.value)];
    trying = v || null;
    $('[data-sim-v]').textContent = v ? `${v} %` : 'Origine';
    $('[data-sim-text]').textContent = simText(v);
    $('[data-act="book-tint"]').hidden = !v;
    paintFilm($('[data-sim]'), v);
    tap(4);
  });
  // from « Tester une teinte » on the home screen: straight to the simulator
  if (tryTint) requestAnimationFrame(() => $('[data-sim]')?.scrollIntoView({ block: 'center', behavior: still() ? 'auto' : 'smooth' }));
}
const simText = (v) =>
  !v
    ? 'Faites glisser : le film s’assombrit, comme les échantillons de l’atelier. À l’avant, la loi impose 70 % minimum.'
    : v >= 50
      ? 'Une teinte légère : moins de chaleur et d’éblouissement, presque invisible de l’extérieur.'
      : v >= 20
        ? 'Le choix le plus courant : intimité à l’arrière, look affirmé, chaleur filtrée.'
        : 'Effet limousine : intimité totale à l’arrière (autorisé sur les vitres arrière).';
async function saveGarage() {
  const cars = draft
    .map(named)
    .filter((c) => c.label)
    .map(({ isNew, ...c }) => ({ ...c, id: /^[a-z0-9]{4,12}$/.test(c.id) ? c.id : undefined }));
  const missing = draft.find((c) => !named(c).label);
  if (missing && draft.length > 1) {
    editing = missing.id;
    toast('Choisissez le type de chaque voiture, ou retirez-la.', 'err');
    return garage();
  }
  const j = await call('profil', { method: 'POST', body: { cars } });
  setMe(j.me);
  draft = null;
  const shown = me.cars.find((c) => c.label === cars.find((x) => x.id === editing)?.label);
  if (shown) LS.set(K.car, shown.id);
  editing = shown?.id || null;
  toast('Garage enregistré.', 'ok');
  tap(14);
  garage();
}

// ------------------------------------------------------------------ Premium
function premiumScreen() {
  const m = me.member;
  const active = m?.active;
  const visits = m?.visits || 0;
  const tier = tierOf(visits);
  const next = nextTier(visits);
  const breakEven = Math.ceil(premium.price / (premium.percent / 100));
  render(
    `<section class="ax-screen ax-premium">
      <div class="ax-in"><p class="ax-kicker">${icon.star} ${esc(premium.name)}</p><h1 class="ax-title ax-title--md">${active ? `Niveau <em style="--t:${tier.color}">${esc(tier.label)}</em>` : `−${premium.percent} % <em>toute l’année</em>`}</h1></div>
      <div class="ax-pcard ax-in${active ? ' is-member' : ''}" data-holo style="--t:${active ? tier.color : '#e3c27a'}">
        <div class="ax-holo__foil"></div><div class="ax-holo__glare"></div>
        <div class="ax-pcard__in">
          <div class="ax-pcard__top"><img src="/img/brand/embleme-128.webp" width="34" height="34" alt=""><span>SOLAR CAR<br><b>PREMIUM</b></span><em>${active ? esc(tier.label) : 'Membre'}</em></div>
          <p class="ax-pcard__num">${active ? esc(m.number) : '•••• •••• ••••'}</p>
          <div class="ax-pcard__bottom"><span>${esc(`${me.first} ${me.last}`)}</span><span>${active ? `Expire ${esc(new Intl.DateTimeFormat('fr-FR', { month: '2-digit', year: '2-digit', timeZone: 'Europe/Paris' }).format(new Date(m.expires)))}` : `${euros(premium.price)} / an`}</span></div>
        </div>
      </div>
      ${
        active
          ? `<section class="ax-card ax-in"><p class="ax-kicker">Progression</p>${next ? `<p class="ax-lead">Encore <b>${next.visits - visits}</b> prestation${next.visits - visits > 1 ? 's' : ''} pour <b style="color:${next.color}">${esc(next.label)}</b> : ${esc(next.gift.charAt(0).toLowerCase() + next.gift.slice(1))}.</p>` : '<p class="ax-lead">Vous avez atteint le plus haut niveau. Merci pour votre fidélité.</p>'}<div class="ax-meter"><span style="--p:${next ? Math.round((visits / next.visits) * 100) : 100}%;--t:${tier.color}"></span></div><a class="ax-btn ax-btn--gold" href="/premium/carte/?n=${encodeURIComponent(m.number)}&t=${encodeURIComponent(m.token)}"><span>Ouvrir mon espace Premium</span>${icon.arrow}</a></section>`
          : `<section class="ax-card ax-in"><ul class="ax-perks"><li>${icon.check}<span><b>−${premium.percent} % sur tout</b>, toute l’année, dans l’appli comme à l’atelier</span></li><li>${icon.check}<span>Rentabilisée dès <b>${euros(breakEven)}</b> de prestation : une pose de vitres teintées la rembourse déjà</span></li><li>${icon.check}<span>Un cadeau à chaque visite, ${premium.tiers.length - 1} niveaux à débloquer</span></li><li>${icon.check}<span><b>${euros(premium.price)}</b> pour un an, sans renouvellement automatique</span></li></ul><a class="ax-btn ax-btn--gold" href="/premium/"><span>Devenir membre</span>${icon.arrow}</a></section>`
      }
      <section class="ax-card ax-in"><p class="ax-kicker">Les ${premium.tiers.length} niveaux</p>
        <ol class="ax-tiers">${premium.tiers.map((t) => `<li class="${active && visits >= t.visits ? 'is-done' : ''}${active && t.id === tier.id ? ' is-now' : ''}" style="--t:${t.color}"><span class="ax-tiers__dot"></span><span><b>${esc(t.label)}</b><small>${t.visits ? `${t.visits}${t.visits > 1 ? 'e' : 're'} prestation` : 'Dès l’adhésion'}</small><em>${esc(t.gift || (t.perks || []).join(' · '))}</em></span></li>`).join('')}</ol>
      </section>
    </section>`,
    { stage: 'off', tab: 'premium' }
  );
}

// ------------------------------------------------------------------ profile
function profile() {
  render(
    `<section class="ax-screen ax-profile">
      <div class="ax-profile__id ax-in"><span class="ax-avatar ax-avatar--xl"><span>${esc(`${(me.first || '?')[0]}${(me.last || '')[0] || ''}`.toUpperCase())}</span></span><div><h1 class="ax-title ax-title--sm">${esc(me.first)} <em>${esc(me.last)}</em></h1><p class="ax-muted">${esc(me.email)}</p><p class="ax-fine">Client depuis ${esc(longDate(me.since))}${me.installed ? ' · appli installée' : ''}</p></div></div>
      <form class="ax-card ax-form ax-in" data-form="profile" novalidate>
        <p class="ax-kicker">Mes coordonnées</p>
        <div class="ax-row"><label class="ax-field"><span>Prénom</span><input name="first" value="${esc(me.first)}" autocomplete="given-name" maxlength="60"></label><label class="ax-field"><span>Nom</span><input name="last" value="${esc(me.last)}" autocomplete="family-name" maxlength="60"></label></div>
        <label class="ax-field"><span>Téléphone</span><input name="phone" type="tel" value="${esc(me.phone)}" autocomplete="tel" inputmode="tel"></label>
        <p class="ax-error" data-error role="alert"></p>
        <button class="ax-btn ax-btn--gold" type="submit"><span>Enregistrer</span>${icon.check}</button>
      </form>
      ${notifCard()}
      <section class="ax-card ax-in">
        <p class="ax-kicker">L’atelier</p>
        <ul class="ax-list ax-list--links">
          <li><a href="${tel()}"><span class="ax-list__ic">${icon.phone}</span><span><b>${esc(D.phone)}</b><small>${esc(D.hours)}</small></span></a></li>
          <li><a href="${mapsUrl()}" target="_blank" rel="noopener"><span class="ax-list__ic">${icon.pin}</span><span><b>${esc(D.address)}</b><small>Itinéraire</small></span></a></li>
          <li><a href="${esc(D.instagram)}" target="_blank" rel="noopener"><span class="ax-list__ic">${icon.insta}</span><span><b>@solarcar37</b><small>Nos réalisations</small></span></a></li>
          <li><a href="/contact/"><span class="ax-list__ic">${icon.doc}</span><span><b>Demander un devis</b><small>Covering, detailing, ciel étoilé, phares…</small></span></a></li>
        </ul>
      </section>
      ${standalone() ? '' : installCard()}
      <button class="ax-btn ax-btn--ghost ax-in" type="button" data-act="logout">${icon.out}Se déconnecter</button>
      <p class="ax-fine ax-in"><a href="/conditions-reservation/">Conditions de réservation</a> · <a href="/mentions-legales/">Mentions légales</a></p>
    </section>`,
    { stage: 'off', tab: '' }
  );
  paintNotifCard();
}

// ------------------------------------------------------------------ the router
const NEEDS_ME = new Set(['accueil', 'reserver', 'garage', 'documents', 'premium', 'profil']);
function route() {
  const r = location.hash.replace(/^#\/?/, '').split('?')[0];
  // a sheet left open (the voucher, the install guide) closes with the page it was opened on
  if ($('[data-sheet]').classList.contains('is-open')) closeSheet();
  if (NEEDS_ME.has(r) && !me) return go(r === 'reserver' ? '#/connexion' : '#/bienvenue');
  if (!r) return go(me ? '#/accueil' : '#/bienvenue');
  if (r !== 'garage') draft = null;
  switch (r) {
    case 'bienvenue':
      return me ? go('#/accueil') : welcome();
    case 'inscription':
      return me ? go('#/accueil') : signup();
    case 'connexion':
      return me ? go('#/accueil') : login();
    case 'accueil':
      return home();
    case 'reserver':
      return bookScreen();
    case 'garage':
      return garage();
    case 'documents':
      return docsScreen();
    case 'premium':
      return premiumScreen();
    case 'profil':
      return profile();
    default:
      return go(me ? '#/accueil' : '#/bienvenue');
  }
}
addEventListener('hashchange', route);

// ------------------------------------------------------------------ the actions
function fail(form, msg) {
  const e = $('[data-error]', form);
  if (e) e.textContent = msg || '';
  if (msg) tap(40);
}
async function busy(btn, fn) {
  if (btn?.classList.contains('is-busy')) return;
  btn?.classList.add('is-busy');
  if (btn) btn.disabled = true;
  try {
    await fn();
  } finally {
    if (btn?.isConnected) {
      btn.classList.remove('is-busy');
      btn.disabled = false;
    }
  }
}
document.addEventListener('submit', (e) => {
  const f = e.target.closest('[data-form]');
  if (!f) return;
  e.preventDefault();
  const btn = $('button[type="submit"]', f);
  const v = (n) => String(f.elements[n]?.value || '').trim();
  fail(f, '');
  const kind = f.dataset.form;
  if (kind === 'su1') {
    Object.assign(su, { first: v('first'), last: v('last'), phone: v('phone'), email: v('email').toLowerCase() });
    if (!su.first || !su.last) return fail(f, 'Votre prénom et votre nom.');
    if (su.phone.replace(/\D/g, '').length < 9) return fail(f, 'Votre numéro de téléphone, pour vous joindre le jour du rendez-vous.');
    if (!EMAIL.test(su.email)) return fail(f, 'Votre adresse e-mail : le code y sera envoyé.');
    su.step = 2;
    tap();
    return signup();
  }
  if (kind === 'su2') {
    if (filled(su.car) && !su.car.type) return fail(f, 'Le type de votre voiture (il fixe le prix des vitres teintées).');
    return busy(btn, async () => {
      try {
        await askCode(su.email, { first: su.first, last: su.last, phone: su.phone, cars: filled(su.car) ? [named(su.car)] : [] });
        su.step = 3;
        signup();
      } catch (err) {
        fail(f, err.message);
      }
    });
  }
  if (kind === 'li1') {
    li.email = v('email').toLowerCase();
    if (!EMAIL.test(li.email)) return fail(f, 'Votre adresse e-mail.');
    return busy(btn, async () => {
      try {
        await askCode(li.email);
        li.step = 2;
        login();
      } catch (err) {
        fail(f, err.message);
      }
    });
  }
  if (kind === 'code') {
    const code = v('code');
    if (code.length !== 6) return fail(f, 'Les 6 chiffres reçus par e-mail.');
    // the 6th digit sends the form: once per code (a focus coming back would send it again)
    if (f.dataset.sent === code) return;
    f.dataset.sent = code;
    const email = f.dataset.kind === 'su' ? su.email : li.email;
    return busy(btn, async () => {
      try {
        const j = await checkCode(email, code);
        su.step = 1;
        li.step = 1;
        await afterSignIn(j);
      } catch (err) {
        delete f.dataset.sent;
        f.elements.code.value = '';
        f.elements.code.dispatchEvent(new Event('input'));
        if (err.data?.noAccount) {
          su.email = email;
          su.step = 1;
          toast('Aucun compte avec cette adresse : créons-le, en 20 secondes.');
          return go('#/inscription');
        }
        fail(f, err.message);
        f.classList.remove('is-shake');
        void f.offsetWidth;
        f.classList.add('is-shake');
      }
    });
  }
  if (kind === 'profile') {
    return busy(btn, async () => {
      try {
        const j = await call('profil', { method: 'POST', body: { first: v('first'), last: v('last'), phone: v('phone') } });
        setMe(j.me);
        toast('Coordonnées enregistrées.', 'ok');
        tap(14);
      } catch (err) {
        fail(f, err.message);
      }
    });
  }
});

document.addEventListener('click', async (e) => {
  const t = e.target.closest('[data-go], [data-act], [data-close], [data-pick], [data-edit]');
  if (!t) return;
  if (t.matches('[data-close]')) return closeSheet();
  if (t.dataset.go) {
    tap();
    if (t.closest('[data-sheet]')) closeSheet();
    return go(t.dataset.go);
  }
  if (t.dataset.pick) {
    tap();
    LS.set(K.car, t.dataset.pick);
    return home();
  }
  if (t.dataset.edit) {
    tap();
    editing = t.dataset.edit;
    return garage();
  }
  const act = t.dataset.act;
  if (act === 'install') return installGuide();
  if (act === 'su-back') {
    if (su.step > 1) {
      su.step--;
      return signup();
    }
    return go('#/bienvenue');
  }
  if (act === 'li-back') {
    if (li.step > 1) {
      li.step = 1;
      return login();
    }
    return go('#/bienvenue');
  }
  if (act === 'su-skip') {
    su.car.label = '';
    return busy(t, async () => {
      try {
        await askCode(su.email, { first: su.first, last: su.last, phone: su.phone, cars: [] });
        su.step = 3;
        signup();
      } catch (err) {
        fail(t.closest('form'), err.message);
      }
    });
  }
  if (act === 'resend') {
    const f = t.closest('form');
    return busy(t, async () => {
      try {
        const kind = t.dataset.kind;
        await askCode(kind === 'su' ? su.email : li.email, kind === 'su' ? { first: su.first, last: su.last, phone: su.phone, cars: filled(su.car) ? [named(su.car)] : [] } : null);
        toast('Nouveau code envoyé.', 'ok');
        wireCode(kind);
      } catch (err) {
        fail(f, err.message);
      }
    });
  }
  if (act === 'unlock') return busy(t, unlock).then(() => home());
  if (act === 'copy') {
    try {
      await navigator.clipboard.writeText(t.dataset.copy);
      toast('Code copié.', 'ok');
    } catch {
      toast(t.dataset.copy);
    }
    return;
  }
  if (act === 'book-gift') {
    closeSheet();
    return go('#/reserver');
  }
  if (act === 'try-tint') {
    tap();
    if (location.hash !== '#/garage') history.pushState(null, '', '#/garage');
    return garage({ tryTint: true });
  }
  if (act === 'book-tint') {
    sessionStorage.setItem('sc37-appli-shade', String(trying || ''));
    return go('#/reserver');
  }
  if (act === 'car-add') {
    const c = { id: `n${Date.now().toString(36).slice(-6)}`, label: '', plate: '', type: '', color: '#0d0e10', tint: 0, isNew: true };
    draft.push(c);
    editing = c.id;
    tap();
    return garage();
  }
  if (act === 'car-del') {
    draft = draft.filter((c) => c.id !== editing);
    editing = draft[0]?.id || null;
    tap(14);
    garage();
    $('[data-savebar]')?.classList.add('is-on');
    return;
  }
  if (act === 'car-save') {
    return busy(t, async () => {
      try {
        await saveGarage();
      } catch (err) {
        toast(err.message, 'err');
      }
    });
  }
  if (act === 'logout') {
    return busy(t, async () => {
      // this phone receives nothing more for this account
      await forgetPush();
      await call('deconnexion', { method: 'POST', body: {} }).catch(() => {});
      signOut();
      go('#/bienvenue');
    });
  }
  if (act === 'ics') return ics(t.dataset.date, t.dataset.time, t.dataset.items);
});

/** the appointment in the phone's calendar */
export function ics(date, time, items, minutes = 120) {
  const start = new Date(`${date}T${time}:00`);
  // (Paris time read on the phone, which is in France for nearly every client)
  const end = new Date(start.getTime() + minutes * 60000);
  const stamp = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const text = (s) => String(s).replace(/[\\,;]/g, (c) => '\\' + c);
  const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SOLAR CAR 37//Appli//FR', 'BEGIN:VEVENT', `UID:${date}-${time.replace(':', '')}@solarcar37.fr`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`, `SUMMARY:${text(`SOLAR CAR 37, ${items}`)}`, `LOCATION:${text(D.address)}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([body], { type: 'text/calendar' }));
  a.download = 'rendez-vous-solar-car-37.ics';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// ------------------------------------------------------------------ start
async function start() {
  dust($('[data-dust]'));
  glassLight(document.body);
  paintAvatar();
  // the vitrine behind the screens moves up a little as they scroll over it
  addEventListener(
    'scroll',
    () => {
      document.body.style.setProperty('--sy', String(Math.min(1, scrollY / (innerHeight * 0.5))));
    },
    { passive: true }
  );
  // (the booking server's address given to the service worker: the notifications touched are counted there)
  if ('serviceWorker' in navigator) navigator.serviceWorker.register(`/appli/sw.js?api=${encodeURIComponent(API || '')}`, { scope: '/appli/' }).catch(() => {});
  clearBadge();
  // signed in on this phone, its details not kept yet: read before the first screen
  if (token && !me) await refreshMe().catch(() => {});
  // back from the payment page (?paye=… or ?annule=1)
  const handled = await bookReturn();
  if (token) {
    refreshMe()
      .then(() => {
        unlock();
        loadDocs().catch(() => {});
        syncPush().catch(() => {});
        // a screen drawn with the copy kept on the phone: drawn again with the fresh details
        if (!handled && ['', '#/accueil', '#/premium'].includes(location.hash)) route();
      })
      .catch(() => {});
  }
  if (!handled) route();
  const boot = $('[data-boot]');
  boot.classList.add('is-out');
  setTimeout(() => boot.remove(), 700);
  // the app shown again (back from the payment's window, from another app): fresh details
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    clearBadge();
    if (!token) return;
    refreshMe()
      .then(() => {
        const r = location.hash;
        if (r === '#/accueil' || r === '') home();
      })
      .catch(() => {});
  });
}
start();
