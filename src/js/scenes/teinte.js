/**
 * Window tint page and /simulateur-vitres-teintees/: one car in the workshop, six glasses under the
 * thumb, by day from outside, then at night from the back seat.
 *
 * The choice of a glass is plain HTML and CSS (radio buttons, styles/scenes/teinte.css): the pictures are
 * laid on one another and their opacity is the shade. This file adds the hand that slides, the passage
 * from the day to the night (--q, 0 to 1) and the film pulled over the rear window (--bord), the shape of
 * the visitor's car, and what is chosen, kept for the booking and for the photo tool:
 * sessionStorage « sc37-teinte » and the event « sc37:teinte » ({ vlt, from }).
 */
import { kept, shapeOf } from '../voiture-connue.js';
import { carry, tell } from '../or.js';

const KEY = 'sc37-teinte';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** the shade chosen in this visit (« 25 »), or null */
export function chosenShade() {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null; // no storage: this page only
  }
}
/** another car in the drawing: the pictures of its shape, shown once they are there */
export async function dress(boxes, type, calm) {
  if (boxes[0].dataset.auto === type) return;
  for (const b of boxes) {
    b.dataset.auto = type;
    b.classList.add('is-swap');
  }
  await new Promise((r) => setTimeout(r, calm ? 0 : 240));
  if (boxes[0].dataset.auto !== type) return; // another one was asked for meanwhile
  for (const el of boxes.flatMap((b) => [...b.querySelectorAll('source, img')])) {
    const at = el.matches('img') ? 'src' : 'srcset';
    el.setAttribute(at, el.getAttribute(at).replace(/teinte-.+?(?=(-(film|avant|reflet))?-[pg]\.|-feux\.)/, `teinte-${type}`));
  }
  await Promise.all(boxes.map((b) => b.querySelector('img').decode?.().catch(() => {})));
  if (boxes[0].dataset.auto === type) boxes.forEach((b) => b.classList.remove('is-swap'));
}

export async function start(sec, { calm = false } = {}) {
  const stage = sec.querySelector('.teinte__stage');
  const glasses = [...sec.querySelectorAll('[name="teinte"]')];
  const acts = [...sec.querySelectorAll('[name="acte"]')];
  let used = false;
  const gesture = () => {
    if (used) return;
    used = true;
    dispatchEvent(new CustomEvent('sc37:scene', { detail: 'teinte' }));
  };

  // ---- the shade
  let onto = () => {}; // the glass already dark, on the page of the tool
  const show = (vlt) => {
    const glass = glasses.find((g) => g.value === String(vlt));
    if (!glass) return;
    glass.checked = true;
    sec.dataset.teinte = glass.value;
    onto(glass.value);
  };
  const choose = (vlt) => {
    if (sec.dataset.teinte === String(vlt)) return;
    show(vlt);
    gesture();
    try {
      sessionStorage.setItem(KEY, String(vlt));
    } catch {
      // kept in this page only
    }
    said(vlt);
  };
  /** the WhatsApp message and the other tools of the page know the shade */
  const said = (vlt) => {
    tell(`arrière en ${vlt}\u00a0%`);
    dispatchEvent(new CustomEvent('sc37:teinte', { detail: { vlt: +vlt, from: 'teinte' } }));
  };
  sec.addEventListener('change', (e) => e.target.name === 'teinte' && choose(e.target.value));
  addEventListener('sc37:teinte', (e) => e.detail?.from !== 'teinte' && show(e.detail?.vlt));

  // ---- the hand: one pass sideways, over the glasses or anywhere on the picture
  const slide = (el, go) => {
    let from = null;
    let on = false;
    el.addEventListener('pointerdown', (e) => {
      // (a second finger: a zoom)
      from = e.button || !e.isPrimary ? null : [e.clientX, e.clientY];
      on = false;
    });
    el.addEventListener('pointermove', (e) => {
      if (!from) return;
      const dx = Math.abs(e.clientX - from[0]);
      if (!on && (dx < 7 || dx < Math.abs(e.clientY - from[1]))) return;
      if (!on) el.setPointerCapture?.(e.pointerId);
      on = true;
      go(e.clientX, from);
    });
    for (const end of ['pointerup', 'pointercancel']) el.addEventListener(end, () => (from = null));
    el.addEventListener('dragstart', (e) => e.preventDefault());
  };
  const across = (el, x) => {
    const box = el.getBoundingClientRect();
    return clamp((x - box.left) / box.width);
  };
  const strip = sec.querySelector('.teinte__verres');
  const over = (box) => (x) => choose(glasses[Math.min(glasses.length - 1, Math.floor(across(box, x) * glasses.length))].value);
  slide(strip, over(strip));
  // on the car: the glass under the finger where they run below it from edge to edge (a phone); where they
  // stand beside it (a computer), from the shade in place, one glass for each sixth of the car
  const day = sec.querySelector('.teinte__vue--jour');
  slide(day, (x, from) => {
    const car = day.querySelector('.teinte__auto').getBoundingClientRect();
    if (strip.getBoundingClientRect().right > car.left + car.width / 2) return over(strip)(x);
    from.shade ??= glasses.findIndex((g) => g.checked);
    choose(glasses[clamp(from.shade + Math.round(((x - from[0]) / car.width) * glasses.length), 0, glasses.length - 1)].value);
  });
  slide(sec.querySelector('.teinte__vue--nuit'), (x) => {
    held = true;
    edge = clamp(across(sec.querySelector('.teinte__lunette'), x), 0.06, 0.94) * 100;
    gesture();
    draw();
  });

  // ---- from the day to the night
  let q = 0; // 0 the workshop, 1 the street
  let film = 0; // 0 not yet laid, 1 half the window covered
  let edge = 100; // where it ends, in % of the window
  let held = false; // the hand has placed it
  let night = false;
  let goal = 0;
  let laid = 0;
  let last = 0;
  let asked = 0;
  const live = () => !calm && getComputedStyle(stage).position === 'sticky';
  const draw = () => {
    sec.style.setProperty('--q', q.toFixed(3));
    sec.style.setProperty('--bord', edge.toFixed(2));
    sec.dataset.acte = q > 0.9 ? 'nuit' : 'jour';
  };
  /** where the scroll of the page has brought the scene; what has begun ends by itself, soon: whoever stops
   *  scrolling is left with the car in the light or with the street, not with the dark between the two */
  const read = () => {
    const box = sec.getBoundingClientRect();
    const p = clamp((parseFloat(getComputedStyle(stage).top) - box.top) / (box.height - stage.offsetHeight));
    const s = clamp((p - 0.12) / 0.38);
    night = night ? s > 0.1 : s >= 0.26;
    goal = night ? 1 : s;
    const f = clamp((p - 0.5) / 0.3);
    laid = laid === 1 ? +(f > 0.15) : f >= 0.4 ? 1 : f;
  };
  const step = (now) => {
    asked = 0;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    const near = (v, to, up, down) => (v < to ? Math.min(to, v + up * dt) : Math.max(to, v - down * dt));
    q = near(q, goal, q < 0.5 ? 1.15 : 0.6, 1.7);
    // the film comes once we are inside
    if (q < 0.5) held = false;
    film = near(film, q > 0.97 ? laid : q < 0.5 ? 0 : film, 0.9, 1.6);
    if (!held) edge = 100 - 50 * film * film * (3 - 2 * film);
    draw();
    if (q !== goal || (q > 0.97 && film !== laid && !held)) wake();
    else last = 0;
  };
  const wake = () => (asked ||= requestAnimationFrame(step));
  if (acts.length) {
    // the page of the tool: a button chooses the act; it opens on the one that is checked
    const act = (at) => {
      goal = +acts.some((a) => a.checked && a.value === 'nuit');
      laid = 1;
      if (at) [q, film, edge] = [goal, goal, 50];
      at ? draw() : wake();
    };
    sec.addEventListener('change', (e) => {
      if (e.target.name !== 'acte') return;
      gesture();
      act(calm);
    });
    act(true);
  } else if (live()) {
    const follow = () => {
      read();
      if (q !== goal || (film !== laid && !held)) wake();
    };
    addEventListener('scroll', follow, { passive: true });
    addEventListener('resize', follow, { passive: true });
    draw(); // the picture under the hand is the one that is seen
    follow();
  } else {
    edge = 50;
    sec.style.setProperty('--bord', 50);
  }

  // ---- the page of the tool: a film on a glass already dark, what each lets through is multiplied
  const two = document.querySelector('[data-usine]');
  if (two) {
    const range = two.querySelector('[type="range"]');
    const films = two.querySelector('.teinte__verres');
    const lit = () => {
      const [glass, film] = [+range.value, +two.querySelector(':checked').value];
      const all = Math.round((glass * film) / 100);
      for (const [name, v] of [['--a', glass], ['--b', film]]) two.style.setProperty(name, (1 - (v / 100) ** (1 / 2.2)).toFixed(3));
      for (const el of two.querySelectorAll('[data-u]')) el.textContent = `${{ vitre: glass, film, total: all }[el.dataset.u]}\u00a0%`;
    };
    onto = (v) => {
      two.querySelector(`[value="${v}"]`).checked = true;
      lit();
    };
    two.addEventListener('input', (e) => (e.target === range ? lit() : choose(e.target.value)));
    slide(films, over(films));
    slide(two.querySelector('.usine__vue'), (x) => {
      range.value = +range.min + across(two.querySelector('.usine__vue'), x) * (range.max - range.min);
      lit();
    });
    onto(glasses.find((g) => g.checked).value);
    // this sentence and the price below follow the same shade: only the one in use is read aloud
    const said = two.querySelector('[aria-live]');
    const price = document.querySelector('[data-tsim-form] [aria-live]');
    document.addEventListener('focusin', (e) => {
      const here = two.contains(e.target);
      said.setAttribute('aria-live', here ? 'polite' : 'off');
      price?.setAttribute('aria-live', here ? 'off' : 'polite');
    });
  }
  const before = chosenShade();
  if (before) (show(before), said(before));
  // the page was kept by the browser, and the shade changed on another one
  addEventListener('pageshow', (e) => {
    const vlt = e.persisted && chosenShade();
    if (vlt && vlt !== sec.dataset.teinte) (show(vlt), said(vlt));
  });

  // ---- the visitor's car: its shape in the drawing, its category in the links to the booking; a car
  // whose price is on quote is not booked online
  const shapes = JSON.parse(sec.dataset.formes);
  const car = (c) => {
    const quote = c?.type === 'devis';
    const rdv = (formula) => `/reservation/?prestation=vitres&formule=${formula}${shapes[c?.type] ? `&vehicule=${c.type}` : ''}`;
    // (a formula chosen in « Votre prix », src/js/tint-simple.js, stays on the button of the bar)
    carry(rdv(new URLSearchParams(document.querySelector('.action-bar a[href^="/reservation/"]')?.search).get('formule') || 'rear'));
    for (const a of document.querySelectorAll('[data-teinte-rdv]')) {
      a.setAttribute('href', quote ? '/contact/?prestation=vitres-teintees' : rdv('rear'));
      a.textContent = quote ? 'Demander un devis' : 'Prendre RDV';
    }
    const shape = c && shapeOf(c);
    if (!shapes[shape]) return;
    sec.querySelector('[data-forme]').textContent = shapes[shape];
    dress([...sec.querySelectorAll('[data-auto]')], shape, calm);
  };
  addEventListener('sc37:voiture', (e) => car(e.detail));
  const mine = kept();
  if (mine) car(mine);
}
