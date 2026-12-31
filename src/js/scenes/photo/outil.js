/**
 * « Essayez sur votre voiture »: the visitor's own photo on the whole screen. A finger goes around a
 * window, a golden tape follows it, then snaps on the edge of the glass (vitre.js); once it is said
 * to be a rear window, a film comes down on it (film.js) and six glasses give its shade. A front
 * window stays clear, and the law is told.
 *
 * The photo is read on this device, worked on in a Worker of this page (moteur.js), and leaves only
 * if the visitor shares it, keeps it, or sends the quote form with it.
 *
 * Nothing is drawn at rest: `wake()` asks for one picture, and for the next one only while something
 * moves by itself.
 */
import { clamp, smooth } from '../stage.js';
import { openBox } from './boite.js';
import { layersFor } from './film.js';
import { glasses } from './verres.js';
import { area, box, closed, even, inside } from './vitre.js';

const { hypot, max, min } = Math;
const N = 96;
const pause = (ms) => new Promise((ok) => setTimeout(ok, ms));
const sheetOf = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

// ------------------------------------------------------------------ the engine
let engine;
/** called as soon as a hand is on a button: the Worker is there before the photo */
export const ready = () => (engine ||= startEngine());

async function startEngine() {
  const { here, jobs } = await import('./moteur.js');
  try {
    const worker = new Worker(here, { type: 'module' });
    await new Promise((ok, no) => {
      worker.onmessage = ok;
      worker.onerror = no;
      setTimeout(no, 6000);
    });
    const waiting = []; // it answers in the order it is asked
    worker.onmessage = ({ data }) => waiting.shift()?.(data);
    worker.onerror = () => waiting.splice(0).forEach((f) => f(null));
    return (name, v, give = []) =>
      new Promise((ok) => {
        waiting.push(ok);
        worker.postMessage([name, v], give);
        setTimeout(ok, 15000, null); // (a phone short of memory stops a Worker without a word)
      });
  } catch {
    // no Worker here: the same work in the page, after the picture that shows the tape
    return (name, v) => pause(30).then(() => jobs[name](v)).catch(() => null);
  }
}

/** the photo on a canvas of `most` dots a side at most, the right way up (never at its own size:
 *  48 million dots do not fit on a phone) */
async function read(file, most) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise((ok, no) => {
      img.onload = ok;
      img.onerror = no;
      img.src = url;
    });
    const [w, h] = [img.naturalWidth, img.naturalHeight];
    if (!w) throw new Error('no size');
    const k = min(1, most / max(w, h));
    const c = sheetOf(Math.round(w * k), Math.round(h * k));
    const g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, 0, 0, c.width, c.height);
    return c;
  } finally {
    URL.revokeObjectURL(url);
  }
}

// ------------------------------------------------------------------ what a hand may draw
/** the elastic band around the points */
function band(p) {
  p = p.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (l) => {
    const h = [];
    for (const q of l) {
      while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (q[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (q[0] - h.at(-2)[0]) <= 0) h.pop();
      h.push(q);
    }
    return h.slice(0, -1);
  };
  return [...half(p), ...half(p.reverse())];
}
/** the loop that was meant: the stroke itself, or the band around it when the glass was scribbled
 *  over or only three sides were followed. null: a tap, a line */
function loopOf(line, scale) {
  if (line.length < 4) return null;
  const all = band(line);
  const whole = Math.abs(area(all));
  const [a, b, c, d] = box(line);
  if (whole * scale * scale < 420 || min(c - a, d - b) * scale < 12) return null;
  const own = closed(line);
  return Math.abs(area(own)) > whole * 0.72 ? own : all;
}
/** the points of b in the order of those of a: same way round, same start */
function follow(a, b) {
  if (area(a) * area(b) < 0) b = b.slice().reverse();
  let at = 0;
  let least = Infinity;
  for (let k = 0; k < N; k++) {
    let far = 0;
    for (let i = 0; i < N; i += 8) far += (a[i][0] - b[(i + k) % N][0]) ** 2 + (a[i][1] - b[(i + k) % N][1]) ** 2;
    if (far < least) [at, least] = [k, far];
  }
  return [...b.slice(at), ...b.slice(0, at)];
}
const middle = ([a, b, c, d]) => [(a + c) / 2, (b + d) / 2];

// ------------------------------------------------------------------ the tool
export async function open(file, { box: template, calm, onFile, inApp }) {
  const starting = ready();
  let gone = false;
  let tidy = () => {};
  const { dialog, close, $, step } = openBox(template, () => {
    gone = true;
    starting.then((run) => run('forget'));
    removeEventListener('resize', sized);
    tidy();
  });
  const stage = $('.essai__stage');
  const world = $('.essai__world');
  const panel = $('.essai__panel');
  const ink = stage.lastElementChild;
  const pen = ink.getContext('2d');
  const said = $('.essai__said');
  const dots = min(devicePixelRatio || 1, 2);
  $('input[type=file]').addEventListener('change', (e) => {
    const other = e.target.files[0];
    if (!other) return;
    close();
    onFile(other);
  });

  let W = 0;
  let H = 0;
  const measure = () => {
    [W, H] = [stage.clientWidth, stage.clientHeight];
    ink.width = W * dots;
    ink.height = H * dots;
  };
  measure();
  let photo;
  try {
    await pause(60); // « votre photo arrive » is on the screen before the reading, which may hold it
    photo = await read(file, clamp(max(W, H) * (devicePixelRatio || 1) * 1.6, 1280, 2048));
  } catch {
    return step('bad');
  }
  if (gone) return;
  const run = await starting;
  {
    const { data } = photo.getContext('2d').getImageData(0, 0, photo.width, photo.height);
    run('photo', { data, w: photo.width, h: photo.height }, [data.buffer]);
  }
  world.append(photo);
  // around a photo that does not fill the screen: its own light, not a black band
  const haze = sheetOf(16, 16);
  haze.className = 'essai__haze';
  haze.getContext('2d').drawImage(photo, 0, 0, 16, 16);
  stage.prepend(haze);

  // ---------------------------------------------------------------- pictures, when asked
  const view = { x: 0, y: 0, s: 1 }; // from the dots of the photo to the points of the screen
  const panes = []; // { line, tape, light, side, canvas, layers, x, y, fall }
  let stroke = null; // under the finger, in dots of the photo
  let ring = null; // the circle of the keyboard: { x, y, r }
  let T = 0.25;
  let vlt = '25';
  let asked = 0;
  let anew = false;
  const moves = new Map();
  const wake = () => (asked ||= requestAnimationFrame(picture));
  /** something that moves by itself for `ms`; the same name again takes the place of the first */
  const play = (name, ms, f, ease = (t) => smooth(0, 1, t)) =>
    new Promise((done) => {
      if (calm) f(1);
      else moves.set(name, { ms, f, ease, done, t0: 0 });
      wake();
      if (calm) done();
    });
  function picture(now) {
    asked = 0;
    for (const [name, m] of moves) {
      m.t0 ||= now;
      const t = clamp((now - m.t0) / m.ms);
      m.f(t < 1 ? m.ease(t) : 1);
      if (t < 1) continue;
      moves.delete(name);
      m.done();
    }
    if (gone) return;
    if (anew) for (const w of panes) if (w.canvas) paint(w);
    anew = false;
    world.style.transform = `translate(${view.x}px,${view.y}px) scale(${view.s})`;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, ink.width, ink.height);
    pen.setTransform(dots * view.s, 0, 0, dots * view.s, dots * view.x, dots * view.y);
    for (const w of panes) if (w.tape > 0) tape(w.line, w.tape, true, w.light);
    if (stroke) tape(stroke, 1);
    if (ring) tape(circle(), 0.9, true);
    if (moves.size) wake();
  }
  function tape(p, alpha, shut, light = 0) {
    pen.beginPath();
    pen.moveTo(...p[0]);
    // through the middles: a finger gives few points
    for (let i = 1; i < p.length; i++) pen.quadraticCurveTo(...p[i - 1], (p[i - 1][0] + p[i][0]) / 2, (p[i - 1][1] + p[i][1]) / 2);
    pen.lineTo(...p.at(-1));
    if (shut) pen.closePath();
    pen.lineJoin = pen.lineCap = 'round';
    const one = (colour, width, down = 0) => {
      pen.translate(0, down / view.s);
      pen.strokeStyle = colour;
      pen.lineWidth = width / view.s;
      pen.stroke();
      pen.translate(0, -down / view.s);
    };
    pen.globalAlpha = alpha;
    one('rgba(0,0,0,.42)', 7.5, 2);
    one('#e8b955', 5);
    one('rgba(255,247,219,.55)', 1.1, -0.8);
    if (light > 0 && light < 1) {
      let l = 0;
      p.forEach((q, i) => (l += hypot(q[0] - p.at(i - 1)[0], q[1] - p.at(i - 1)[1])));
      pen.setLineDash([l * 0.16, l]);
      pen.lineDashOffset = l * (0.16 - light * 1.16);
      one('rgba(255,253,244,.95)', 5);
      pen.setLineDash([]);
    }
    pen.globalAlpha = 1;
  }

  // ---------------------------------------------------------------- where the photo stands
  /** what the words leave of the screen: above them on a phone, beside them on a wide screen */
  const room = () => {
    const r = panel.getBoundingClientRect();
    return r.left > 60 ? [r.left, H] : [W, r.top];
  };
  const least = () => min(room()[0] / photo.width, room()[1] / photo.height);
  /** no empty side as long as the photo is larger than its room */
  const hold = ({ x, y, s }) => {
    const [w, h] = room();
    const side = (at, size, free) => (size <= free ? (free - size) / 2 : clamp(at, free - size, 0));
    return { s, x: side(x, photo.width * s, w), y: side(y, photo.height * s, h) };
  };
  const fit = ([a, b, c, d]) => {
    const [w, h] = room();
    const s = clamp(min(w / (c - a), h / (d - b)), least(), max(least(), 1.4));
    return hold({ s, x: w / 2 - ((a + c) / 2) * s, y: h / 2 - ((b + d) / 2) * s });
  };
  const whole = () => fit([0, 0, photo.width, photo.height]);
  const at = ([x, y], s) => hold({ s, x: room()[0] / 2 - x * s, y: room()[1] / 2 - y * s });
  /** the first view, a little closer than the whole photo on a phone: its windows are small under a finger */
  const first = () => {
    const { s } = whole();
    return at([photo.width / 2, photo.height / 2], s * clamp(560 / (photo.width * s), 1, 1.35));
  };
  const wider = ([a, b, c, d], kx, ky = kx) => [a - (c - a) * kx, b - (d - b) * ky, c + (c - a) * kx, d + (d - b) * ky];
  /** the car around the windows already done, half way to the middle of the photo: its other windows
   *  are on that side, and the next loop needs them on the screen */
  const aroundPanes = () => {
    const all = panes.map((w) => box(w.line));
    if (!all.length) return first();
    const b = [min(...all.map((b) => b[0])), min(...all.map((b) => b[1])), max(...all.map((b) => b[2])), max(...all.map((b) => b[3]))];
    const { s } = fit(all.length > 1 ? wider(b, 0.14, 0.4) : wider(b, 0.75, 1));
    const [x, y] = middle(b);
    const free = max(0, room()[0] / s - b[2] + b[0]) * 0.35;
    return at([x + clamp((photo.width / 2 - x) / 2, -free, free), y], s);
  };
  const fly = (to, ms = 620) => {
    const from = { ...view };
    play('view', ms, (t) => {
      for (const k in view) view[k] = from[k] + (to[k] - from[k]) * t;
    });
  };
  let byKey = false;
  const above = () => dialog.style.setProperty('--panel', `${panel.offsetHeight}px`);
  const go = (name) => {
    if (dialog.dataset.step === name) return;
    const hand = document.activeElement;
    step(name);
    above();
    // the button that was pressed is gone, or the circle of the keyboard is laid: on to what comes next
    if (byKey || (panel.contains(hand) && !hand.offsetParent)) ($(`[data-for=${name}] input:checked`) || $(`[data-for=${name}] button`))?.focus({ preventScroll: true });
    byKey = false;
  };

  // ---------------------------------------------------------------- a window
  let turn = 0;
  const forget = (w) => {
    w?.canvas?.remove();
    const i = panes.indexOf(w);
    if (i >= 0) panes.splice(i, 1);
  };
  async function around(line) {
    const loop = loopOf(line, view.s);
    stroke = null;
    if (!loop) {
      // a tap: the photo comes closer there, or goes back. A line: the photo follows it, as it would
      // follow a finger that pulls it. And the little drawing shows the gesture again
      const [s, [a, b, c, d], from, to] = [first().s, box(line), line[0], line.at(-1)];
      if (max(c - a, d - b) * view.s < 14) fly(view.s > s * 1.4 ? first() : at(from, s * 1.9), 460);
      else fly(hold({ s: view.s, x: view.x + (to[0] - from[0]) * view.s, y: view.y + (to[1] - from[1]) * view.s }), 340);
      dialog.classList.remove('is-hint');
      void dialog.offsetWidth;
      dialog.classList.add('is-hint');
      return wake();
    }
    const mine = ++turn;
    const old = () => mine !== turn || gone;
    // the same window again: the finger is followed more closely, and its side is known
    const same = panes.find((w) => inside(w.line, ...middle(box(loop))) || inside(loop, ...middle(box(w.line))));
    for (const w of [...panes]) if (w === same || !w.canvas) forget(w);
    const w = { line: even(loop), tape: 1, light: 0, fall: 0, side: same?.side };
    panes.push(w);
    const small = Math.sqrt(Math.abs(area(loop))) * view.s < 85;
    // the question comes at once, and the window closer: its edges are looked for meanwhile
    if (!w.side) go('side');
    fly(fit(wider(box(loop), 0.35)), 640);
    wake();
    w.film = (async () => {
      const [edge] = await Promise.all([run('find', { stroke: loop, again: !!same, small }), pause(calm ? 0 : 260)]);
      if (old()) return null;
      // (no edge found: the tape stays where the finger put it)
      if (edge) {
        const film = run('tint', { p: edge });
        const from = w.line;
        const to = follow(from, edge);
        // it snaps on the edge, a hair too far, then back
        await play('snap', 460, (u) => (w.line = from.map(([x, y], i) => [x + (to[i][0] - x) * u, y + (to[i][1] - y) * u])), (u) => 1 - (1 - u) ** 3 * Math.cos(u * 5.2));
        navigator.vibrate?.(12);
        play('light', 700, (t) => (w.light = t), (t) => t);
        return film;
      }
      return run('tint', { p: w.line });
    })();
    if (w.side) cover(w);
  }

  /** the film comes down on a rear window */
  async function cover(w) {
    w.side = 'rear';
    const f = await w.film;
    if (gone || !panes.includes(w)) return;
    if (!f) return step('bad');
    w.canvas = sheetOf(f.w, f.h);
    w.canvas.style.cssText = `left:${f.x}px;top:${f.y}px`;
    Object.assign(w, { x: f.x, y: f.y });
    w.layers = f.layers.map((d) => {
      const c = sheetOf(f.w, f.h);
      c.getContext('2d').putImageData(new ImageData(d, f.w, f.h), 0, 0);
      return c;
    });
    world.append(w.canvas);
    go('shade');
    said.hidden = false;
    fly(aroundPanes(), 760);
    const down = play(`fall${turn}`, 860, (t) => {
      w.fall = t;
      paint(w);
    });
    await down;
    play(`tape${turn}`, 420, (t) => (w.tape = 1 - t));
    touched();
  }
  /** the film of one window, at the shade of the moment */
  function paint(w) {
    const { width, height } = w.canvas;
    const g = w.canvas.getContext('2d');
    const edge = height * w.fall;
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, width, height);
    g.save();
    g.beginPath();
    g.rect(0, 0, width, edge);
    g.clip();
    stack(g, w, 0, 0);
    if (w.fall < 1) {
      // its wet edge, on the way down
      const thick = max(6, height * 0.09);
      const shine = g.createLinearGradient(0, edge - thick, 0, edge);
      shine.addColorStop(0, 'rgba(255,255,255,0)');
      shine.addColorStop(0.8, 'rgba(255,255,255,.14)');
      shine.addColorStop(1, 'rgba(255,255,255,.75)');
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = shine;
      g.fillRect(0, edge - thick, width, thick);
    }
    g.restore();
  }
  const stack = (g, w, x, y) => {
    layersFor(T).forEach((a, i) => {
      g.globalAlpha = a;
      if (a) g.drawImage(w.layers[i], x, y);
    });
    g.globalAlpha = 1;
  };
  const bare = (on) => {
    world.classList.toggle('is-bare', on);
    said.textContent = said.dataset[on ? 'bare' : 'simu'];
    $('[data-act=bare]').setAttribute('aria-pressed', on);
  };

  // ---------------------------------------------------------------- the hand
  const hands = new Map();
  let pinch = null;
  let still = 0;
  let held = false;
  let from;
  const spot = (e) => [(e.clientX - view.x) / view.s, (e.clientY - view.y) / view.s];
  const grip = () => {
    const [a, b] = [...hands.values()];
    return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, d: hypot(a[0] - b[0], a[1] - b[1]) || 1 };
  };
  const zoom = (x, y, k) => {
    const s = clamp(view.s * k, least(), max(least() * 2, 3));
    view.x = x - (x - view.x) * (s / view.s);
    view.y = y - (y - view.y) * (s / view.s);
    view.s = s;
    wake();
  };
  stage.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    stage.setPointerCapture(e.pointerId);
    hands.set(e.pointerId, [e.clientX, e.clientY]);
    moves.delete('view');
    ring = null;
    clearTimeout(still);
    if (hands.size > 1) {
      stroke = null;
      if (held) bare((held = false));
      pinch = grip();
    } else {
      from = [e.clientX, e.clientY];
      stroke = [spot(e)];
      dialog.classList.add('is-drawing');
      // a finger that stays: the same photo without its film
      if (panes.some((w) => w.canvas))
        still = setTimeout(() => {
          held = true;
          stroke = null;
          bare(true);
          wake();
        }, 240);
    }
    wake();
  });
  stage.addEventListener('pointermove', (e) => {
    if (!hands.has(e.pointerId)) return;
    hands.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinch) {
      if (hands.size < 2) return;
      const now = grip();
      view.x += now.x - pinch.x;
      view.y += now.y - pinch.y;
      zoom(now.x, now.y, now.d / pinch.d);
      pinch = now;
    } else if (stroke) {
      if (hypot(e.clientX - from[0], e.clientY - from[1]) > 7) clearTimeout(still);
      const all = e.getCoalescedEvents?.() || [];
      for (const c of all.length ? all : [e]) stroke.push(spot(c));
      wake();
    }
  });
  const lift = (e) => {
    if (!hands.delete(e.pointerId) || hands.size) return;
    clearTimeout(still);
    dialog.classList.remove('is-drawing');
    if (pinch) {
      pinch = null;
      fly(hold(view), 240);
    } else if (held) bare((held = false));
    else if (stroke && e.type === 'pointerup') around(stroke);
    else stroke = null;
    wake();
  };
  stage.addEventListener('pointerup', lift);
  stage.addEventListener('pointercancel', lift);
  stage.addEventListener('contextmenu', (e) => e.preventDefault());
  stage.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      moves.delete('view');
      if (e.shiftKey || (e.deltaX && !e.ctrlKey)) {
        view.x -= e.deltaX || e.deltaY;
        view.y -= e.deltaX ? e.deltaY : 0;
      } else zoom(e.clientX, e.clientY, Math.exp(-clamp(e.deltaY, -120, 120) * (e.ctrlKey ? 0.01 : 0.0016)));
      Object.assign(view, hold(view));
      wake();
    },
    { passive: false }
  );
  // a circle for the keyboard: the arrows move it, + and - size it, Enter lays it on the window
  const begin = () => {
    const [w, h] = room();
    ring ||= { x: (w / 2 - view.x) / view.s, y: (h / 2 - view.y) / view.s, r: (min(w, h) * 0.08) / view.s };
    wake();
  };
  const circle = () => Array.from({ length: 48 }, (_, i) => [ring.x + ring.r * 1.5 * Math.cos(i * 0.1309), ring.y + ring.r * Math.sin(i * 0.1309)]);
  stage.addEventListener('keydown', (e) => {
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    const size = { '+': 1.12, '=': 1.12, '-': 1 / 1.12 }[e.key];
    if (e.key === 'Enter' && ring) {
      const line = circle();
      ring = null;
      byKey = true;
      around([...line, line[0]]);
    } else if (way || size || e.key === 'Enter') {
      begin();
      const far = (e.shiftKey ? 40 : 12) / view.s;
      if (way) Object.assign(ring, { x: clamp(ring.x + way[0] * far, 0, photo.width), y: clamp(ring.y + way[1] * far, 0, photo.height) });
      if (size) ring.r = clamp(ring.r * size, 14 / view.s, photo.height / 2);
      wake();
    } else return;
    e.preventDefault();
  });
  stage.addEventListener('focus', () => stage.matches(':focus-visible') && begin());
  stage.addEventListener('blur', () => ring && ((ring = null), wake()));

  // ---------------------------------------------------------------- the buttons
  for (const b of dialog.querySelectorAll('[data-side]'))
    b.addEventListener('click', () => {
      const w = panes.at(-1);
      if (!w || w.canvas) return;
      if (b.dataset.side === 'rear') return cover(w);
      // in front, no shade is shown: the glass stays as it is, and the law is said
      go('law');
      fly(fit(wider(box(w.line), 0.35)), 420);
    });
  const settle = () => {
    go(panes.some((w) => w.canvas) ? 'shade' : 'loop');
    fly(aroundPanes());
    said.hidden = !panes.length;
  };
  const acts = {
    next() {
      forget(panes.at(-1));
      settle();
    },
    undo() {
      turn++;
      forget(panes.at(-1));
      settle();
      touched();
    },
    keep,
    quote: send,
  };
  dialog.addEventListener('click', (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (acts[act]) acts[act](e);
  });
  const look = $('[data-act=bare]');
  look.addEventListener('pointerdown', (e) => {
    look.setPointerCapture(e.pointerId);
    bare(true);
  });
  for (const n of ['pointerup', 'pointercancel']) look.addEventListener(n, () => bare(false));
  look.addEventListener('click', (e) => e.detail || bare(!world.classList.contains('is-bare'))); // the keyboard

  // ---------------------------------------------------------------- the picture to keep or to send
  // made as soon as the shade stays still: sharing it must follow the tap at once
  let later = 0;
  let shot = null;
  function touched() {
    clearTimeout(later);
    shot = null;
    if (panes.some((w) => w.canvas)) later = setTimeout(() => (shot = develop()), 450);
  }
  function develop() {
    const foot = Math.round(max(photo.width, photo.height) * 0.036);
    const c = sheetOf(photo.width, photo.height + foot);
    const g = c.getContext('2d');
    g.fillStyle = '#07080a';
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(photo, 0, 0);
    for (const w of panes) if (w.canvas) stack(g, w, w.x, w.y);
    // said on the picture itself, wherever it goes
    g.font = `500 ${Math.round(foot * 0.46)}px ${getComputedStyle(dialog).fontFamily}`;
    g.textBaseline = 'middle';
    g.fillStyle = '#f3f0ea';
    g.fillText(`${said.dataset.simu}. Vitres arrière en ${vlt}\u00a0%.`, foot * 0.6, photo.height + foot * 0.53);
    g.textAlign = 'right';
    g.fillStyle = '#e3c27a';
    g.fillText('solarcar37.fr', c.width - foot * 0.6, photo.height + foot * 0.53);
    return new Promise((ok) =>
      c.toBlob(
        (b) => {
          c.width = c.height = 0; // one per shade tried: Safari would keep them all, and has little room
          ok(new File([b], `simulation-vitres-${vlt}.jpg`, { type: 'image/jpeg' }));
        },
        'image/jpeg',
        0.9
      )
    );
  }
  const taken = () => (shot ||= develop());
  async function keep() {
    const image = await taken();
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [image] })) {
      try {
        return await navigator.share({ files: [image] });
      } catch (e) {
        if (e.name === 'AbortError') return;
      }
    }
    const url = URL.createObjectURL(image);
    if (inApp) {
      // these browsers neither share nor download: the picture itself, under the finger
      const kept = $('.essai__kept');
      kept.hidden = false;
      kept.querySelector('img').src = url;
      kept.onclick = (e) => e.target.tagName !== 'IMG' && (kept.hidden = true);
      return;
    }
    Object.assign(document.createElement('a'), { href: url, download: image.name }).click();
    setTimeout(() => URL.revokeObjectURL(url), 20000);
  }
  async function send(e) {
    e.preventDefault();
    const q = new URLSearchParams({ prestation: 'vitres-teintees', config: `Vitres arrière en ${vlt}\u00a0%, essayées sur ma photo.` });
    const to = e.target.closest('a').pathname;
    try {
      const [m, image] = await Promise.all([import('../../sim-image.js'), taken()]);
      await m.keepImage(image);
      q.set('image', 'simulation');
    } catch {
      // nothing can be kept in this browser: the words go without the picture, and the form says so
      q.set('image', 'absente');
    }
    location.href = `${to}?${q}`;
  }

  // ---------------------------------------------------------------- it begins
  function sized() {
    if (gone || (stage.clientWidth === W && stage.clientHeight === H)) return;
    measure();
    above();
    if (photo) fly(aroundPanes(), 200);
  }
  addEventListener('resize', sized);
  // closed: the photo gives its memory back at once (Safari waits, and several photos would fill it)
  tidy = () => {
    clearTimeout(later);
    setTimeout(() => [...dialog.querySelectorAll('canvas'), ...panes.flatMap((w) => w.layers || [])].forEach((c) => (c.width = c.height = 0)), 1500);
  };
  glasses(
    dialog,
    (t, near) => {
      [T, vlt] = [t, near];
      anew = true; // painted once per picture, however fast the finger
      wake();
      touched();
    },
    calm
  );
  bare(false);
  go('loop');
  // the whole photo first, then closer
  Object.assign(view, calm ? first() : whole());
  wake();
  pause(calm ? 0 : 420).then(() => hands.size || panes.length || fly(first(), 700));
}
