/**
 * The outline of a car window, found from the loop a finger draws around it. No trained model, no
 * library: a few kilobytes of arithmetic, run away from the page's own thread (moteur.js).
 *
 * A finger loop is loose: it passes outside the window, cuts the corners, trembles. So it is taken at
 * four distances (a little outside itself, on itself, inside, further inside). From each one a closed
 * path is pulled to the edges of the picture, turns being paid for: a window has straight or softly
 * bent sides and a few corners, a reflection zigzags. The path that explains best both the edges and
 * the gesture is kept.
 *
 * Points are [x, y] in the pixels of the photo.
 */
const { abs, ceil, cos, floor, hypot, log, max, min, PI, round, sign, sin, sqrt } = Math;
const N = 96; // points of an outline
const within = (v, a, b) => (v < a ? a : v > b ? b : v);

// ------------------------------------------------------------------ geometry of closed lines
export const area = (p) => p.reduce((s, [x, y], i) => s + (p.at(i - 1)[0] * y - x * p.at(i - 1)[1]) / 2, 0);
export const box = (p) => p.reduce(([a, b, c, d], [x, y]) => [min(a, x), min(b, y), max(c, x), max(d, y)], [1e9, 1e9, -1e9, -1e9]);
export const inside = (p, x, y) => p.reduce((c, [ax, ay], i) => { const [bx, by] = p.at(i - 1); return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !c : c; }, false);
const size = (p) => sqrt(abs(area(p)));

/** n points at equal steps along the closed line */
export function even(p, n = N) {
  const at = [0];
  p.forEach(([x, y], i) => at.push(at[i] + hypot(p[(i + 1) % p.length][0] - x, p[(i + 1) % p.length][1] - y)));
  const total = at[p.length] || 1;
  let i = 0;
  return Array.from({ length: n }, (_, k) => {
    const t = (k * total) / n;
    while (at[i + 1] < t) i++;
    const u = (t - at[i]) / (at[i + 1] - at[i] || 1);
    const [a, b] = [p[i], p[(i + 1) % p.length]];
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  });
}
/** the same line, its small bends taken off (`kept`: corners that stay) */
function soften(p, times = 1, kept) {
  for (; times > 0; times--)
    p = p.map((q, i) => (kept?.has(i) ? q : [0, 1].map((k) => (p.at(i - 1)[k] + 2 * q[k] + p[(i + 1) % p.length][k]) / 4)));
  return p;
}
/** only its slow curves: `h` turns of a circle (1: an ellipse) */
function round_(p, h) {
  const r = even(p);
  const out = r.map(() => [0, 0]);
  for (let k = -h; k <= h; k++) {
    let a = 0;
    let b = 0;
    r.forEach(([x, y], n) => {
      const c = cos((-2 * PI * k * n) / N);
      const s = sin((-2 * PI * k * n) / N);
      a += (x * c - y * s) / N;
      b += (x * s + y * c) / N;
    });
    out.forEach((q, n) => {
      const c = cos((2 * PI * k * n) / N);
      const s = sin((2 * PI * k * n) / N);
      q[0] += a * c - b * s;
      q[1] += a * s + b * c;
    });
  }
  return out;
}
/** at each point, the way out of the line */
function outward(p, reach) {
  const way = sign(area(p)) || 1;
  return p.map((_, i) => {
    const [a, b] = [p.at(i - reach), p[(i + reach) % p.length]];
    const l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [((b[1] - a[1]) / l) * way, ((a[0] - b[0]) / l) * way];
  });
}
/** where the segments ab and cd cross, or null */
function crossing(a, b, c, d) {
  const w = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]);
  if (!w) return null;
  const u = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / w;
  const v = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / w;
  return u > 0 && u < 1 && v > 0 && v < 1 ? [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u] : null;
}
/** the two ends of a stroke that went past its own beginning are cut off */
export function closed(g) {
  const q = floor(g.length * 0.3);
  for (let i = 0; i < q; i++)
    for (let j = g.length - 2; j > g.length - q; j--) if (crossing(g[i], g[i + 1], g[j], g[j + 1])) return g.slice(i + 1, j + 1);
  return g;
}
/** a line that crosses itself keeps its larger side */
function unknot(p) {
  for (let t = 0; t < 8; t++) {
    let cut = null;
    for (let i = 0; i < p.length && !cut; i++)
      for (let j = i + 2; j < p.length && !cut; j++) {
        const x = i || j < p.length - 1 ? crossing(p[i], p[i + 1], p[j], p[(j + 1) % p.length]) : null;
        if (x) cut = [[x, ...p.slice(i + 1, j + 1)], [x, ...p.slice(j + 1), ...p.slice(0, i + 1)]];
      }
    if (!cut) break;
    p = size(cut[0]) > size(cut[1]) ? cut[0] : cut[1];
  }
  return p;
}
/** sharp corners, smooth sides */
function finish(p) {
  p = even(p);
  const bend = p.map((q, i) => {
    const u = [q[0] - p.at(i - 3)[0], q[1] - p.at(i - 3)[1]];
    const v = [p[(i + 3) % N][0] - q[0], p[(i + 3) % N][1] - q[1]];
    return abs(Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]));
  });
  const corners = new Set(bend.flatMap((b, i) => (b > 0.62 && [-3, -2, -1, 1, 2, 3].every((d) => (d < 0 ? bend.at((i + d) % N) < b : bend[(i + d) % N] <= b)) ? [i] : [])));
  return soften(p, 5, corners);
}

// ------------------------------------------------------------------ the picture around the loop
// logarithmic lightness: what happens in the dark glass counts as much as what happens on the paint
const LIGHT = Float32Array.from({ length: 256 }, (_, i) => (log(1 + i / 20) / log(1 + 255 / 20)) * 100);

/** a piece of the photo brought to `res` dots at most: lightness and two colour differences */
function piece(img, [x0, y0, x1, y1], res) {
  x0 = within(floor(x0), 0, img.w - 8);
  y0 = within(floor(y0), 0, img.h - 8);
  x1 = within(ceil(x1), x0 + 8, img.w);
  y1 = within(ceil(y1), y0 + 8, img.h);
  const k = min(res / max(x1 - x0, y1 - y0), 2.5);
  const w = max(8, round((x1 - x0) * k));
  const h = max(8, round((y1 - y0) * k));
  const [L, A, B] = [0, 1, 2].map(() => new Float32Array(w * h));
  const d = img.data;
  const s = max(1, round(1 / k)); // averaged when the photo is larger, in between its dots when it is smaller
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      const fx = within(x0 + (x + 0.5) / k - 0.5, 0, img.w - 1.001);
      const fy = within(y0 + (y + 0.5) / k - 0.5, 0, img.h - 1.001);
      const ix = floor(fx);
      const iy = floor(fy);
      const add = (px, py, p) => {
        const o = (min(py, img.h - 1) * img.w + min(px, img.w - 1)) * 4;
        r += d[o] * p;
        g += d[o + 1] * p;
        b += d[o + 2] * p;
      };
      if (s > 1) for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) add(ix + i, iy + j, 1 / (s * s));
      else {
        const u = fx - ix;
        const v = fy - iy;
        add(ix, iy, (1 - u) * (1 - v));
        add(ix + 1, iy, u * (1 - v));
        add(ix, iy + 1, (1 - u) * v);
        add(ix + 1, iy + 1, u * v);
      }
      const i = y * w + x;
      L[i] = LIGHT[round(r * 0.299 + g * 0.587 + b * 0.114)];
      A[i] = (r - g) * 0.28;
      B[i] = (b - (r + g) * 0.5) * 0.22;
    }
  return { x0, y0, k, w, h, L, A, B };
}
/** two box filters one after the other: close to a gaussian, and as fast for a wide one */
function blur(src, w, h, sigma) {
  const r = max(1, round(sqrt(sigma * sigma * 4 + 1) / 2 - 0.5));
  const n = 2 * r + 1;
  let a = src;
  const b = new Float32Array(src.length);
  const t = new Float32Array(src.length);
  const line = (from, to, start, step, count) => {
    let s = 0;
    for (let i = -r; i <= r; i++) s += from[start + within(i, 0, count - 1) * step];
    for (let i = 0; i < count; i++) {
      to[start + i * step] = s / n;
      s += from[start + min(i + r + 1, count - 1) * step] - from[start + max(i - r, 0) * step];
    }
  };
  for (let p = 0; p < 2; p++) {
    for (let y = 0; y < h; y++) line(a, t, y * w, 1, w);
    for (let x = 0; x < w; x++) line(t, b, x, w, h);
    a = b;
  }
  return b;
}
/** edges: at each dot, how much the picture changes in every direction (a structure tensor), fine and wide */
function edges(z) {
  const { w, h } = z;
  const [X, Y, Z] = [0, 1, 2].map(() => new Float32Array(w * h));
  for (const [sigma, weight] of [[0, 0.5], [1.2, 1], [2.4, 1.6]])
    for (const c of ['L', 'A', 'B']) {
      const s = sigma ? blur(z[c], w, h, sigma) : z[c];
      for (let y = 1; y < h - 1; y++)
        for (let i = y * w + 1, e = i + w - 2; i < e; i++) {
          const gx = (s[i + 1] - s[i - 1]) * 2 + s[i + 1 - w] - s[i - 1 - w] + s[i + 1 + w] - s[i - 1 + w];
          const gy = (s[i + w] - s[i - w]) * 2 + s[i + w - 1] - s[i - w - 1] + s[i + w + 1] - s[i - w + 1];
          X[i] += weight * gx * gx;
          Y[i] += weight * gy * gy;
          Z[i] += weight * gx * gy;
        }
    }
  // what an ordinary edge is worth here
  const count = new Uint32Array(400);
  for (let i = 0; i < X.length; i += 3) count[min(399, floor(sqrt(X[i] + Y[i]) * 2))]++;
  let q = 0;
  for (let s = 0; q < 399 && (s += count[q]) < (X.length / 3) * 0.72; ) q++;
  return Object.assign(z, { X, Y, Z, usual: max(4, (q / 2) * 1.3) });
}

// ------------------------------------------------------------------ the best closed path
/**
 * Around the line `q`, each point may move along its way out, from −band to +band (parts of the
 * window's size), in M steps. The closed path that crosses the strongest edges is searched for, a
 * turn costing more than a straight line, and a hollow more than a bump (circular Viterbi search
 * whose states are the place and the step that led to it: two rounds, the middle one kept).
 */
function pull(z, q, { band, M, K = 4, stay, inner }) {
  const { w, h, X, Y, Z, usual } = z;
  const S = size(q);
  const out = outward(round_(q, 8), 2);
  const n = 2 * K + 1;
  const [px, py, extra] = [0, 1, 2].map(() => new Float32Array(N * M));
  for (let i = 0; i < N; i++)
    for (let j = 0; j < M; j++) {
      const t = (j / (M - 1)) * 2 - 1;
      px[i * M + j] = q[i][0] + out[i][0] * t * band * S;
      py[i * M + j] = q[i][1] + out[i][1] * t * band * S;
      extra[i * M + j] = stay * t * t + inner * t;
    }
  const F = M * n;
  const [cost, dx, dy] = [0, 1, 2].map(() => new Float32Array(N * F));
  for (let i = 0; i < N; i++) {
    const before = ((i + N - 1) % N) * M;
    for (let j = 0; j < M; j++) {
      const x = px[i * M + j];
      const y = py[i * M + j];
      const off = x < 1 || y < 1 || x > w - 2 || y > h - 2;
      const o = off ? 0 : round(y) * w + round(x);
      for (let k = 0; k < n; k++) {
        const from = j + k - K;
        const c = (i * M + j) * n + k;
        if (from < 0 || from >= M) {
          cost[c] = 1e3;
          continue;
        }
        let u = x - px[before + from];
        let v = y - py[before + from];
        const l = 1 / (sqrt(u * u + v * v) || 1);
        u *= l;
        v *= l;
        const e = off ? 0 : sqrt(max(0, v * v * X[o] - 2 * u * v * Z[o] + u * u * Y[o]));
        cost[c] = 1 - e / (e + usual);
        dx[c] = u;
        dy[c] = v;
      }
    }
  }
  const back = new Int8Array(2 * N * F);
  let was = new Float32Array(F);
  let now = new Float32Array(F);
  for (let t = 0; t < 2 * N; t++) {
    const b = (t % N) * F;
    const a = ((t + N - 1) % N) * F;
    for (let j = 0; j < M; j++)
      for (let k = 0; k < n; k++) {
        const from = j + k - K;
        const c = j * n + k;
        if (from < 0 || from >= M) {
          now[c] = 1e6;
          continue;
        }
        const u = dx[b + c];
        const v = dy[b + c];
        const r = from * n;
        let best = 1e9;
        let which = 0;
        for (let m = 0; m < n; m++) {
          const s = was[r + m];
          if (s >= best) continue;
          const g = dx[a + r + m];
          const f = dy[a + r + m];
          let turn = (1 - u * g - v * f) * 1.6;
          if (turn > 0.55) turn = 0.55;
          if (g * v - f * u < 0) turn *= 1.7;
          if (s + turn < best) {
            best = s + turn;
            which = m;
          }
        }
        now[c] = best + cost[b + c] + extra[(t % N) * M + j];
        back[t * F + c] = which;
      }
    [was, now] = [now, was];
  }
  let c = 0;
  for (let i = 1; i < F; i++) if (was[i] < was[c]) c = i;
  const pts = [];
  let paid = 0;
  for (let t = 2 * N - 1; t >= 0; t--) {
    const j = floor(c / n);
    const i = t % N;
    if (t >= N / 2 && t < 1.5 * N) {
      pts[i] = [px[i * M + j], py[i * M + j]];
      paid += cost[i * F + c] / N;
    }
    c = (j + (c % n) - K) * n + back[t * F + c];
  }
  return { p: unknot(pts), paid };
}

// ------------------------------------------------------------------ which path is the window
/** how weak the weakest eighth of its sides is: 0 a clean edge all around, 1 nothing */
function weak(z, p) {
  const { w, h, X, Y, Z, usual } = z;
  const q = even(p, 64);
  const e = q.map(([x, y], i) => {
    const [a, b] = [q.at(i - 2), q[(i + 2) % 64]];
    const l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [u, v] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    const o = within(round(y), 0, h - 1) * w + within(round(x), 0, w - 1);
    const s = sqrt(max(0, v * v * X[o] - 2 * u * v * Z[o] + u * u * Y[o]));
    return s / (s + usual);
  });
  const five = e.map((_, i) => (e.at(i - 2) + e.at(i - 1) + e[i] + e[(i + 1) % 64] + e[(i + 2) % 64]) / 5);
  return 1 - five.sort((a, b) => a - b)[8];
}
/** is the gesture a loop around this path, always at about the same distance, corners cut?
 *  [how much the distance varies, the distance], parts of the window's size */
function gesture(p, loop) {
  const S = size(p);
  let best = [9, 0];
  for (const h of [1, 2, 3]) {
    const a = round_(p, h);
    const out = outward(a, 2);
    const d = a.map(([x, y], i) => {
      let m = 1e9;
      let s = 0;
      for (const [lx, ly] of loop) {
        const e = (lx - x) ** 2 + (ly - y) ** 2;
        if (e < m) [m, s] = [e, (lx - x) * out[i][0] + (ly - y) * out[i][1]];
      }
      return s / S;
    });
    const mean = d.reduce((x, y) => x + y) / N;
    const varies = sqrt(d.reduce((x, y) => x + (y - mean) ** 2, 0) / N);
    if (varies < best[0]) best = [varies, mean];
  }
  return best;
}
// how much each clue counts, learnt on 46 windows traced by hand (736 simulated loops, each photo
// judged with the clues learnt on the others)
const CLUES = [-0.381, -1.425, 0.136, -0.321, 0.155];

/** the paths a stroke may mean, each with its clues: [weak, varies, away, paid, deep] */
export function paths(img, stroke, again = false, { deeps = again ? [-0.03, 0.04] : [-0.1, 0, 0.08, 0.16], band = again ? 0.1 : 0.17, stay = 0.08, inner = 0.01, fine = 0.06, prefer = 0.25, res = 300 } = {}) {
  const loop = soften(even(closed(stroke)), again ? 1 : 3);
  const S = size(loop);
  const [a, b, c, d] = box(loop);
  const m = S * 0.33;
  const z = edges(piece(img, [a - m, b - m, c + m, d + m], res));
  const there = loop.map(([x, y]) => [(x - z.x0) * z.k, (y - z.y0) * z.k]);
  const out = outward(round_(there, 5), 3);
  const way = sign(area(there));
  return deeps.flatMap((deep) => {
    let q = there.map(([x, y], i) => [x - out[i][0] * deep * S * z.k, y - out[i][1] * deep * S * z.k]);
    if (deep > 0.1) q = unknot(q);
    q = soften(even(q));
    if (sign(area(q)) !== way) return [];
    const { p, paid } = pull(z, q, { band, M: 38, stay, inner });
    // a second, finer pass, which prefers the inner edge of the seal
    const f = finish(pull(z, soften(even(p)), { band: fine, M: 28, stay: 0, inner: prefer }).p);
    return { p: f.map(([x, y]) => [x / z.k + z.x0, y / z.k + z.y0]), clues: [weak(z, f), ...gesture(f, there), paid, deep] };
  });
}

/**
 * The window inside a finger's loop: an outline of 96 points, or null.
 * @param {{ data: Uint8ClampedArray, w: number, h: number }} img
 * @param {number[][]} stroke  the finger's path
 * @param {boolean} again  the same window drawn a second time: the finger is followed more closely
 * @param {boolean} small  a small window on the screen: the finger passes further from its edges
 */
export function find(img, stroke, again, small) {
  let best = null;
  let most = -1e9;
  for (const { p, clues } of paths(img, stroke, again, small && !again ? { deeps: [0, 0.1, 0.2, 0.3] } : {})) {
    const note = clues.reduce((s, c, i) => s + c * CLUES[i], 0);
    if (note > most) [best, most] = [p, note];
  }
  return best;
}
