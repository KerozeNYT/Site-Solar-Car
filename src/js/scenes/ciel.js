/**
 * Starlight page: the roof of a real car under a dark veil, open on one half. The photo of the workshop is
 * there from the start, untouched; the veil hides its stars, each under a dot of the cloth around it
 * (scripts/etoiles.py read their places in the photo). The hand that passes opens it: the fibres light
 * where they are and the seats take their light. The page that scrolls does the same; at two thirds they
 * all come.
 *
 * « Le vôtre » is drawn over the same roof, as many stars and in the colour asked. Plain 2D drawing: no
 * graphics card needed, nothing drawn at rest.
 */
import { clamp, followHand, onDemand } from './stage.js';
import { createGovernor } from '../perf.js';
import { carry, tell } from '../or.js';
import { restoreForm, saveForm } from '../sim/util.js';

const CODE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
/** the size of a star (its light falls under a tenth), in thousandths of the width of its photo */
const SIZES = [2, 3, 4, 5.4, 7.4, 10, 14, 19];
/** a fibre lights: its glare falls in that time (ms) */
const LIFE = 640;
/** how far the light goes by itself, from left to right: at first (as the veil of the CSS), then at rest */
const [FIRST, HALF] = [0.42, 0.56];
/** the photo shows about four fifths of the roof: that many of the stars asked are drawn */
const PART = 0.8;
const KEY = 'simulateur:starlight';

const layer = (w, h, c = document.createElement('canvas')) => {
  [c.width, c.height] = [Math.ceil(w), Math.ceil(h)]; // (this also empties it)
  const g = c.getContext('2d');
  g.imageSmoothingQuality = 'medium';
  return g;
};
/** a row of round lights, one per list of steps [place, colour] */
const discs = (lists) => {
  const g = layer(64 * lists.length, 64);
  lists.forEach((steps, i) => {
    const r = g.createRadialGradient(64 * i + 32, 32, 0, 64 * i + 32, 32, 32);
    steps.forEach(([at, c]) => r.addColorStop(at, c));
    g.fillStyle = r;
    g.fillRect(64 * i, 0, 64, 64);
  });
  return g.canvas;
};
/** points of light, one per colour: a white core, a glow of that colour */
const lights = (tints) => discs(tints.map((t) => [[0, '#fff'], [0.13, '#fff'], [0.24, `#${t}c0`], [0.46, `#${t}38`], [0.72, `#${t}0c`], [0.97, `#${t}00`]]));

/** one sky: the photo and its stars */
async function read(sec, id) {
  const real = sec.querySelector(`[data-ciel-photo="${id}"]`);
  real.loading = 'eager';
  const [{ t, v, r, s }] = await Promise.all([fetch(`/img/scenes/ciel-${id}.json`).then((r) => r.json()), real.decode()]);
  /** a point, in parts of the width of the photo */
  const point = (s, i) => [0, 2].map((k) => (CODE.indexOf(s[i + k]) * 64 + CODE.indexOf(s[i + k + 1])) / 4096);
  const stars = Array.from({ length: s.length / 5 }, (_, i) => {
    const [[x, y], c] = [point(s, i * 5), CODE.indexOf(s[i * 5 + 4])];
    return { x, y, r: SIZES[c >> 3] / 1000, c: c & 7 };
  });
  return { id, real, tints: t, veil: v, edge: Array.from({ length: r.length / 4 }, (_, i) => point(r, i * 4)), stars };
}

export async function start(sec, { software = false, calm = false } = {}) {
  const $ = (s) => sec.querySelector(s);
  const [stage, roof, canvas, count, state, said, toggle] = ['.ciel__stage', '.ciel__roof', 'canvas', '[data-ciel-count]', '[data-ciel-status]', '[data-ciel-said]', '[data-ciel-switch]'].map($);
  const g = canvas.getContext('2d', { alpha: false });
  const dot = discs([[[0.7, '#000'], [1, '#0000']]]);
  const opening = discs([[[0, '#0009'], [0.4, '#0005'], [1, '#0000']]]);
  const known = {};
  const sky = (id) =>
    (known[id] ??= read(sec, id).catch((err) => {
      delete known[id];
      throw err;
    }));
  // the same sheets serve again for each sky: an iPhone also counts the memory of the canvases thrown away
  const sheets = {};
  const sheet = (name, w, h) => layer(w, h, (sheets[name] ??= document.createElement('canvas')));

  // ---------------------------------------------------------------- the sky shown
  let now = 0;
  let on = await sky(sec.dataset.sky);
  let own = false; // « le vôtre »
  let at; // where the photo stands in the canvas
  let P, C, L, S, V; // the photo; the same, a dot on each star; the light of the stars alone; what is lit of it; the veil
  let K; // « le vôtre », once nothing moves in it
  let when, dying, tint, kept; // for each star: the time it lights, the time it goes out, its colour, whether it is there to stay
  let points; // the points of light, one per colour
  let lit = 0;
  let glow = 0;
  let whole = false; // all lit: the photo itself
  let tired = false; // the device cannot follow: the photo alone
  let from = null; // the picture before, while it fades
  let hand = [HALF, 0.3]; // where the light spreads from

  /** the square around a star, in the canvas */
  const round = (s, k, more = 0) => {
    const r = (s.r * k + more / 1000) * at.s;
    return [at.x + s.x * at.s - r, at.y + s.y * at.s - r, 2 * r, 2 * r];
  };
  const black = (a) => `rgba(4,5,8,${a})`;
  /** a tint that is not the same on the roof (`top`) and on the seats (`low`) */
  const shade = (g, k, top, low, ink) => {
    const f = g.createLinearGradient(0, at.y * k, 0, (at.y + at.t) * k);
    f.addColorStop(on.veil[2], ink(top));
    f.addColorStop(on.veil[3], ink(low));
    return f;
  };
  const place = () => {
    const [w, h] = [canvas.width, canvas.height];
    const [iw, ih] = [on.real.naturalWidth, on.real.naturalHeight];
    const [px, py] = getComputedStyle(on.real).objectPosition.split(' ').map((v) => parseFloat(v) / 100);
    const k = Math.max(w / iw, h / ih);
    at = { w, h, s: iw * k, t: ih * k, x: (w - iw * k) * px, y: (h - ih * k) * py };
    [P, C, L] = ['P', 'C', 'L'].map((n) => sheet(n, w, h));
    K = null;
    P.drawImage(on.real, at.x, at.y, iw * k, ih * k);
    // the cloth of the roof, a hole on each star; the holes take the colour left around them, from close and
    // from further. Nothing goes over the edge of the roof: the seats stay sharp. (A cloth almost black is
    // first made brighter, `on.veil[4]` times twice: eight bits are too few to average it.)
    const R = sheet('R', w, h);
    for (const g of [C, R]) {
      g.drawImage(P.canvas, 0, 0);
      g.beginPath();
      for (const [x, y] of on.edge) g.lineTo(at.x + x * at.s, at.y + y * at.s);
    }
    R.globalCompositeOperation = 'lighter';
    for (let i = 0; i < on.veil[4]; i++) R.drawImage(R.canvas, 0, 0);
    R.globalCompositeOperation = 'destination-in';
    R.fill();
    R.globalCompositeOperation = 'destination-out';
    for (const s of on.stars) R.drawImage(dot, ...round(s, 1.7, 5));
    const M = sheet('M', w / 4, h / 4);
    M.globalCompositeOperation = 'destination-over';
    let near = R.canvas;
    for (const [part, coats] of [[4, 0], [16, 3], [64, 6]]) {
      const [f, full] = ['f', 'F'].map((n) => sheet(n + part, w / part, h / part));
      f.drawImage(near, 0, 0, f.canvas.width, f.canvas.height);
      near = f.canvas;
      // (thin where there were many stars: several coats)
      full.drawImage(near, 0, 0);
      for (let i = 0; i < coats; i++) full.drawImage(full.canvas, 0, 0);
      M.drawImage(full.canvas, 0, 0, w / 4, h / 4);
    }
    R.globalAlpha = 0.6;
    R.globalCompositeOperation = 'source-atop';
    R.drawImage(M.canvas, 0, 0, w, h);
    R.globalAlpha = 1;
    R.globalCompositeOperation = 'destination-over';
    R.drawImage(M.canvas, 0, 0, w, h);
    C.save();
    C.clip();
    C.fillRect(0, 0, w, h);
    C.globalCompositeOperation = 'lighter';
    C.globalAlpha = 0.5 ** on.veil[4];
    C.drawImage(R.canvas, 0, 0);
    C.restore();
    if (own) {
      // the visitor's sky: the same car at night, without the colour of the light it had in the photo
      C.fillStyle = shade(C, 1, 0.8, 0.5, black);
      C.fillRect(0, 0, w, h);
      C.globalCompositeOperation = 'saturation';
      C.fillStyle = '#888';
      C.fillRect(0, 0, w, h);
      return;
    }
    L.drawImage(P.canvas, 0, 0);
    L.globalCompositeOperation = 'difference';
    L.drawImage(C.canvas, 0, 0);
  };
  /** the veil, open around the stars already uncovered: not the same on the roof and on the seats */
  const cover = () => {
    if (own) return;
    S = sheet('S', at.w, at.h);
    V = sheet('V', at.w / 8, at.h / 8);
    V.fillStyle = shade(V, 1 / 8, on.veil[0], on.veil[1], black);
    V.fillRect(0, 0, at.w, at.h);
    V.globalCompositeOperation = 'destination-out';
    kept.forEach((k, i) => k && uncover(i));
  };
  /** the light of that star, and the veil a little open around it */
  const uncover = (i) => {
    const s = on.stars[i];
    const box = round(s, 1.5, 3);
    S.globalCompositeOperation = 'source-over';
    S.drawImage(dot, ...box);
    S.globalCompositeOperation = 'source-atop';
    const [x, y, n] = [Math.max(0, Math.floor(box[0])), Math.max(0, Math.floor(box[1])), Math.ceil(box[2]) + 1];
    S.drawImage(L.canvas, x, y, n, n, x, y, n, n);
    V.drawImage(opening, ...round(s, 0, 90).map((v) => v / 8));
  };
  /** how far a star is from the left, for the light that goes by itself: a slanted edge, never a straight one */
  const rank = (s, i) => (at.x + s.x * at.s) / at.w + (((i * 7) % 23) / 23 - 0.5) * 0.14 + ((at.y + s.y * at.s) / at.h - 0.3) * 0.16;
  /** the veil, closed or open on one half (`part`); `same`: over the photo already there */
  const night = (part = 0, same = false) => {
    const n = on.stars.length;
    [when, dying, kept] = [new Float64Array(n), new Float64Array(n), new Uint8Array(n)];
    tint = on.stars.map((s) => s.c);
    points = lights(own ? TINTS : on.tints);
    if (!same) place();
    if (part) on.stars.forEach((s, i) => (kept[i] = +(rank(s, i) < part)));
    cover();
    lit = kept.reduce((a, b) => a + b, 0);
    glow = lit / n;
    front = part;
  };

  // ---------------------------------------------------------------- « le vôtre »
  const steps = count.dataset.steps.split(' ').map(Number);
  const inks = [...sec.querySelectorAll('[name="ciel-teinte"]')];
  const TINTS = inks.map((i) => i.value.slice(1));
  const ink = () => Math.max(0, inks.findIndex((i) => i.checked));
  const inkName = () => inks[ink()].closest('label').textContent.trim();
  const number = () => `${String(steps[count.value]).replace(/\B(?=\d{3}$)/, '\u202f')} étoiles`;
  const say = () => {
    count.setAttribute('aria-valuetext', number());
    said.textContent = `${number()}, ${inkName().toLowerCase()}.`;
  };
  let later = [];
  const mine = () => {
    K = null;
    const [n, c] = [Math.min(on.stars.length, Math.round(steps[count.value] * PART)), ink()];
    on.stars.forEach((s, i) => {
      const there = when[i] && !dying[i];
      if (i >= n) {
        if (there) dying[i] = now;
      } else if (!there || tint[i] !== c) {
        // from the bottom of the screen, where the thumb is
        const far = Math.hypot(at.x + s.x * at.s - at.w / 2, at.y + s.y * at.s - at.h) / Math.hypot(at.w, at.h);
        const t = now + (calm ? 0 : 60 + far * 620 + Math.random() * 120);
        // (a star that changes colour keeps the old one until the wave is there)
        if (there) later.push([t, i, c]);
        else tint[i] = c;
        [when[i], dying[i]] = [t, 0];
      }
    });
  };

  // ---------------------------------------------------------------- the hand
  let used = false;
  const gesture = () => {
    if (used) return;
    used = true;
    dispatchEvent(new CustomEvent('sc37:scene', { detail: 'ciel' }));
  };
  /**
   * The hand goes from a to b (dots of the canvas): the fibres above and below it light, the near ones
   * first, so that one pass across the roof is enough. Those already lit glare again, close to it.
   */
  const pass = (ax, ay, bx, by, reach) => {
    let some = false;
    on.stars.forEach((s, i) => {
      const there = when[i] || kept[i];
      if (there ? calm || now - when[i] < LIFE * 0.8 : own) return;
      const tall = there ? reach : at.h * 0.9;
      const [x, y, dx, dy] = [(at.x + s.x * at.s - ax) / reach, (at.y + s.y * at.s - ay) / tall, (bx - ax) / reach, (by - ay) / tall];
      const u = clamp((x * dx + y * dy) / (dx * dx + dy * dy || 1));
      const d = Math.hypot(x - u * dx, y - u * dy);
      if (d > 1) return;
      when[i] = now + (calm ? 0 : d * (there ? 90 : 420) + Math.random() * 90);
      some = true;
    });
    hand = [bx / at.w, by / at.h];
    return some;
  };
  const follow = followHand(
    (x0, y0, x1, y1, how) => {
      const box = roof.getBoundingClientRect();
      const k = at.w / box.width;
      const reach = how === 'touch' ? Math.min(62, box.width * 0.16) : box.width * 0.07;
      pass((x0 - box.left) * k, (y0 - box.top) * k, (x1 - box.left) * k, (y1 - box.top) * k, reach * k);
    },
    () => view.wake()
  );
  /** all of them, from one point outwards */
  const flood = (x, y, time = 900) => {
    const tall = at.h / at.w;
    const far = Math.max(...[[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => Math.hypot(a - x, (b - y) * tall)));
    on.stars.forEach((s, i) => {
      if (when[i] || kept[i]) return;
      const d = Math.hypot((at.x + s.x * at.s) / at.w - x, ((at.y + s.y * at.s) / at.h - y) * tall) / far;
      when[i] = now + (calm ? 0 : d * time + Math.random() * 90);
    });
  };

  // ---------------------------------------------------------------- what the page does
  let since = 0; // when the scene came on screen; -1: the visitor has chosen, nothing more by itself
  let front = 0;
  /** the light reaches one half when the scene arrives; the page that scrolls carries it on */
  const advance = () => {
    if (own || whole || calm || since < 0) return false;
    const box = stage.getBoundingClientRect();
    if (!since && box.top < innerHeight * 0.7) since = now + 300;
    const u = since ? clamp((now - since) / 1300) : 0;
    const track = sec.offsetHeight - box.height;
    const p = track > 40 ? clamp((parseFloat(getComputedStyle(stage).top) - sec.getBoundingClientRect().top) / track) : 0;
    const to = FIRST + (HALF - FIRST) * u * (2 - u) + (u === 1 ? p * 0.34 : 0);
    if (to > front) {
      front = to;
      on.stars.forEach((s, i) => {
        if (!when[i] && !kept[i] && rank(s, i) < front) when[i] = now + Math.random() * 180;
      });
      if (!used) hand = [front, 0.3];
    }
    return !!since && u < 1;
  };

  // ---------------------------------------------------------------- the drawing
  // a device that stays really slow gets a softer picture, then the photo alone. (Thirty pictures a second, which is
  // all an iPhone gives when it saves its battery, are enough here: hence these budgets.)
  const governor = createGovernor(
    [
      { budget: 50, apply: () => ([canvas.width, canvas.height] = [canvas.width, canvas.height].map((v) => Math.round(v * 0.7))) },
      { budget: 90, apply: () => view.stop(rest) },
    ],
    { samples: 24 }
  );
  let last = 0; // the time of the picture before, if something was moving
  const paint = (frame) => {
    if (last && !software) governor.sample(frame.now - last);
    if (tired) return false;
    const gone = Math.min(100, frame.now - now);
    now = frame.now;
    if (at.w !== canvas.width || at.h !== canvas.height) (place(), cover());
    let busy = follow.follow();
    busy = advance() || busy;
    const n = on.stars.length;
    const flares = [];
    let coming = 0;
    later = later.filter(([t, i, c]) => t > now || ((tint[i] = c), false));
    for (let i = 0; i < n; i++) {
      if (!when[i] && !kept[i]) continue;
      coming++;
      const age = when[i] ? now - when[i] : LIFE;
      if (age < 0) {
        busy = true;
        continue;
      }
      if (!own && !kept[i] && (calm || age > 70)) {
        kept[i] = 1;
        lit++;
        uncover(i);
      }
      if (age < LIFE && !calm) {
        busy = true;
        flares.push([i, 1 - age / LIFE, kept[i] ? 1 : age / 70]);
      }
    }
    if (own) busy = drawOwn() || busy;
    else {
      // two thirds of the way: the others come by themselves, from where the hand is
      if (!whole && coming > n * 0.67 && coming < n) {
        flood(...hand);
        busy = true;
      }
      const goal = lit / n;
      glow += (goal - glow) * (calm ? 1 : 1 - Math.exp(-gone / 150));
      if (Math.abs(goal - glow) > 0.004) busy = true;
      else glow = goal;
      if (!whole && glow === 1) {
        fade();
        done(true);
      }
      g.globalCompositeOperation = 'copy';
      g.drawImage(whole ? P.canvas : C.canvas, 0, 0);
      if (!whole) {
        g.globalCompositeOperation = 'source-over';
        g.globalAlpha = 1 - 0.2 * glow - 0.8 * glow ** 4;
        g.drawImage(V.canvas, 0, 0, at.w, at.h);
        g.globalAlpha = 1;
        g.globalCompositeOperation = 'lighter';
        g.drawImage(S.canvas, 0, 0);
      }
    }
    g.globalCompositeOperation = 'lighter';
    for (const [i, k, open] of flares) {
      g.globalAlpha = Math.min(1, k * k * (own ? 0.8 : 1) * open);
      g.drawImage(points, 64 * tint[i], 0, 64, 64, ...round(on.stars[i], 1.9 + 1.6 * k, 3));
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    if (from) {
      const u = (now - from.at) / 420;
      if (u < 1) {
        g.globalAlpha = 1 - u;
        g.drawImage(from.c, 0, 0, canvas.width, canvas.height);
        g.globalAlpha = 1;
        busy = true;
      } else from = null;
    }
    sec.classList.add('is-live');
    last = busy ? now : 0;
    return busy;
  };
  /** the stars asked, over the roof under its veil; the seats take their colour */
  const drawOwn = () => {
    g.globalCompositeOperation = 'copy';
    if (K) return void g.drawImage(K, 0, 0);
    let busy = later.length > 0;
    let sum = 0;
    const c = on.stars.map((s, i) => {
      if (!when[i]) return 0;
      let a = calm || kept[i] ? 1 : clamp((now - when[i]) / 90);
      if (dying[i]) {
        a = calm ? 0 : 1 - (now - dying[i]) / 260;
        if (a <= 0) return (when[i] = dying[i] = kept[i] = 0);
      }
      if (a < 1) busy = true;
      else kept[i] = 1;
      sum += a;
      return a;
    });
    g.drawImage(C.canvas, 0, 0);
    g.globalCompositeOperation = 'color-dodge';
    const k = 0.8 * Math.sqrt(sum / (steps[steps.length - 1] * PART));
    const t = TINTS[ink()];
    g.fillStyle = shade(g, 1, k / 4, k, (k) => `rgb(${[0, 2, 4].map((j) => Math.round(parseInt(t.slice(j, j + 2), 16) * k)).join(',')})`);
    g.fillRect(0, 0, at.w, at.h);
    g.globalCompositeOperation = 'lighter';
    c.forEach((a, i) => {
      if (!a) return;
      g.globalAlpha = a;
      g.drawImage(points, 64 * tint[i], 0, 64, 64, ...round(on.stars[i], 1.5, 1.6));
    });
    if (!busy) K = copy('K');
    return busy;
  };
  const name = () => $(`.ciel__on[data-for="${on.id}"]`).textContent;
  const done = (all) => {
    whole = all;
    sec.classList.toggle('is-lit', all || tired);
    toggle.textContent = all ? 'Éteindre' : 'Allumer';
    if (all && used) state.textContent = name();
  };
  /** the photo alone: no veil, no drawing */
  const rest = () => {
    tired = true;
    follow.stop();
    if (own) {
      own = false;
      sec.dataset.sky = on.id;
      $('[name="ciel"]').checked = true;
      quote();
    }
    sec.classList.remove('is-live');
    sec.classList.add('is-tired');
    done(true);
  };

  // ---------------------------------------------------------------- the choices
  const ask = $('[data-ciel-quote]');
  const quote = () => {
    const car = name().slice(13, -1);
    const said = own ? `${steps[count.value]} étoiles, couleur ${inkName().toLowerCase()}` : `ciel ${on.id}`;
    const to = new URL(ask.href);
    to.searchParams.set('config', `Ciel étoilé : ${said}${own ? '' : `, comme sur ${/^[AEIOUYÉH]/.test(car) ? 'l’' : 'la '}${car}`}`);
    ask.setAttribute('href', to.pathname + to.search);
    ask.textContent = `Devis ${own ? number() : `ciel ${on.id}`}`;
    carry(ask.href);
    tell(said);
  };
  /** the picture as it is */
  const copy = (name) => {
    const c = sheet(name, canvas.width, canvas.height);
    c.drawImage(canvas, 0, 0);
    return c.canvas;
  };
  const fade = () => {
    if (!calm) from = { c: copy('before'), at: now };
  };
  let turn = 0;
  const choose = async (id) => {
    const mark = ++turn;
    const next = await sky(id === 'own' ? 'multicolore' : id).catch(() => null);
    // (the choice shows at once, the sky right after)
    await new Promise((ok) => requestAnimationFrame(() => setTimeout(ok)));
    if (mark !== turn) return;
    // no network: the sky on screen stays the one chosen
    if (!next) return void ($(`[name="ciel"][value="${sec.dataset.sky}"]`).checked = true);
    now = performance.now();
    if (!tired) fade();
    [on, own, since, later] = [next, id === 'own', -1, []];
    sec.dataset.sky = id;
    quote();
    if (tired) return done(true);
    night();
    done(false);
    if (own) {
      say();
      mine();
      state.textContent = `Simulation. ${said.textContent}`;
    } else flood(0.5, 1, 1000);
    view.wake();
  };
  sec.addEventListener('change', (e) => {
    if (e.target.name !== 'ciel') return;
    gesture();
    choose(e.target.value);
  });
  // a sky about to be chosen is already on its way
  $('.ciel__skies').addEventListener('pointerover', (e) => {
    const id = e.target.closest('label')?.querySelector('input').value;
    if (id) sky(id === 'own' ? 'multicolore' : id).catch(() => {});
  });
  sec.addEventListener('input', (e) => {
    if (e.target !== count && e.target.name !== 'ciel-teinte') return;
    now = performance.now();
    say();
    mine();
    quote();
    keep();
    view.wake();
  });
  toggle.addEventListener('click', () => {
    now = performance.now();
    if (whole) {
      fade();
      since = -1;
      night(0, true);
      done(false);
    } else flood(...hand);
    gesture();
    view.wake();
  });
  // a touch without a move: the light starts from there
  roof.addEventListener('click', (e) => {
    if (tired) return;
    const box = roof.getBoundingClientRect();
    const [x, y] = [(e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height];
    now = performance.now();
    pass(x * at.w, y * at.h, x * at.w, y * at.h, at.w * 0.12);
    if (!own && !whole) flood(x, y);
    gesture();
    view.wake();
  });

  // ---------------------------------------------------------------- the 3D, folded below
  // it has the same number of stars and the same first colour: each hands its settings to the other
  const fold = document.querySelector('[data-ciel-3d]');
  const form = fold?.querySelector('[data-sim-form]');
  const keep = () => {
    if (!form) return;
    restoreForm(form, KEY);
    form.elements.count.value = count.value;
    form.querySelector(`[name="c1"][value="${inks[ink()].value}"]`).checked = true;
    saveForm(form, KEY);
    form.dispatchEvent(new Event('input', { bubbles: true }));
  };
  if (form && restoreForm(form, KEY)) {
    count.value = form.elements.count.value;
    const c = inks.find((i) => i.value === form.querySelector('[name="c1"]:checked')?.value);
    if (c) c.checked = true;
  }
  const open = () => fold && (fold.open = true);
  document.addEventListener('click', (e) => e.target.closest?.('a[href$="#simulateur"]') && open(), true);
  if (location.hash === '#simulateur') {
    open();
    fold?.scrollIntoView();
  }

  // ---------------------------------------------------------------- the first picture
  say();
  const view = onDemand(roof, canvas, paint, { sharp: 2.2e6, patient: true });
  night(calm ? HALF : FIRST);
  done(false);
  addEventListener('scroll', () => (own || whole ? 0 : view.wake()), { passive: true });
  // back from the quote: the browser has kept the choice
  const { value } = $('[name="ciel"]:checked');
  if (value !== sec.dataset.sky) choose(value);
}
