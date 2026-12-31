/** Helpers shared by the simulators. */
import { carry } from '../or.js';

export const fmt = (n) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n);
/** "100 à 120 €" */
export const fmtRange = (a, b) => (a === b ? fmt(a) : `${a} à ${fmt(b)}`);

/** current form values: radios/selects as strings, checkboxes as booleans, `opt` as a Set */
export function readForm(form) {
  const out = { opt: new Set() };
  for (const el of form.elements) {
    if (!el.name) continue;
    if (el.type === 'radio') {
      if (el.checked) out[el.name] = el.value;
    } else if (el.type === 'checkbox') {
      if (el.name === 'opt') {
        if (el.checked) out.opt.add(el.value);
      } else out[el.name] = el.checked;
    } else out[el.name] = el.value;
  }
  return out;
}

/**
 * Remember a simulator's settings on this device, so a visitor who leaves (to the quote form,
 * another page) finds them again. Kept 14 days; storage may be unavailable (private mode):
 * then nothing is remembered and nothing breaks.
 */
const KEEP_MS = 14 * 24 * 3600 * 1000;
export function saveForm(form, key) {
  try {
    const values = [...form.elements].filter((el) => el.name).map((el) => [el.name, el.type === 'checkbox' || el.type === 'radio' ? (el.checked ? el.value : null) : el.value]);
    localStorage.setItem(key, JSON.stringify({ at: Date.now(), values }));
  } catch {
    /* storage unavailable */
  }
}
export function restoreForm(form, key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null');
    if (!saved || Date.now() - saved.at > KEEP_MS) return false;
    const checked = new Set(saved.values.filter(([, v]) => v !== null).map(([n, v]) => `${n}=${v}`));
    for (const el of form.elements) {
      if (!el.name) continue;
      if (el.type === 'checkbox' || el.type === 'radio') el.checked = checked.has(`${el.name}=${el.value}`);
      else {
        const v = saved.values.find(([n]) => n === el.name);
        if (v && v[1] !== null) el.value = v[1];
      }
    }
    return true;
  } catch {
    return false;
  }
}
export function forgetForm(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    /* storage unavailable */
  }
}

/** vehicle label for a category id */
export const vehicleLabel = (types, id) => types.find((v) => v.id === id)?.label || id;

/** the sections whose last change was made by the visitor, not written there by a scene */
const byHand = new WeakMap();
/** point the "Demander ce devis" link at the contact form, prefilled with the configuration; what the
 *  visitor has just set goes with the quote button of the bar too (src/js/or.js) */
export function setQuote(section, { prestation, vehicle, config }) {
  const a = section.querySelector('[data-quote]');
  if (!a) return;
  const q = new URLSearchParams({ prestation });
  if (vehicle) q.set('vehicule', vehicle);
  if (config) q.set('config', config);
  a.href = `/contact/?${q}`;
  if (!byHand.has(section)) {
    byHand.set(section, false);
    for (const e of ['input', 'change']) section.addEventListener(e, (ev) => byHand.set(section, ev.isTrusted), true);
  }
  if (byHand.get(section)) carry(a.href);
}

/**
 * Smoothly eases numeric values towards their targets and calls apply() while they move,
 * so every change on the panel glides on the car instead of snapping.
 */
export function easer(viewer, initial, apply, rate = 7) {
  const cur = { ...initial };
  const tgt = { ...initial };
  apply(cur);
  viewer.addTicker((dt) => {
    let changed = false;
    let moving = false;
    for (const k in tgt) {
      const d = tgt[k] - cur[k];
      if (d === 0) continue;
      changed = true;
      if (Math.abs(d) < 0.003) cur[k] = tgt[k];
      else {
        cur[k] += d * (1 - Math.exp(-dt * rate));
        moving = true;
      }
    }
    if (changed) apply(cur);
    return moving || changed;
  });
  return {
    cur,
    tgt,
    set(values, instant = false) {
      Object.assign(tgt, values);
      if (instant) {
        Object.assign(cur, values);
        apply(cur);
      }
      viewer.invalidate();
    },
  };
}

/** bring the 3D view back on screen when an animation starts while it is scrolled away */
export function revealView(section) {
  const el = section.querySelector('[data-sim-view]');
  if (!el) return;
  const r = el.getBoundingClientRect();
  const seen = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
  if (seen > r.height * 0.6) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
}

/** small caption over the 3D view ("Avant", "Étape 2/5"…); returns a setter, '' hides it */
export function stateBadge(section) {
  const el = document.createElement('p');
  el.className = 'sim__state';
  el.hidden = true;
  section.querySelector('[data-sim-view]').append(el);
  return (text) => {
    el.hidden = !text;
    el.textContent = text;
  };
}

/** time-based animation through the viewer loop; resolves when done, cancel() stops it */
export function play(viewer, duration, step) {
  let t = 0;
  let stop = false;
  let done;
  const finished = new Promise((r) => (done = r));
  const remove = viewer.addTicker((dt) => {
    if (stop) return false;
    t = Math.min(duration, t + dt);
    step(t / duration, t);
    if (t >= duration) {
      remove();
      done(true);
      return true;
    }
    return true;
  });
  return {
    finished,
    cancel() {
      stop = true;
      remove();
      done(false);
    },
  };
}
