/**
 * The front of the car that the visitor polishes on the home page (src/js/scenes/carrosserie.js):
 * a small file made from public/models/a5.glb.
 *
 *   node scripts/capot-voiture.mjs        writes public/models/capot.bin
 *
 * « Audi A5 Sportback S Line - 2021 » by Unn Tech, CC BY 4.0 (content/cars/a5.js): the credit must
 * stay on the page. The maker's badge and the number plate are left out (the bars of the grille close
 * the hole of the badge); the workshop's plate is drawn by the scene.
 *
 * What it does: keeps what the cameras of the scene can see; refines the painted panels and smooths
 * their normals; describes the hood and the front wings as one smooth sheet (a mirror shows every
 * corner of a mesh); keeps one half of the car, the scene draws it twice; measures how much of the
 * ceiling each point sees; packs everything on few bytes.
 *
 * The file is gzip. Inside: the length of a JSON note (4 bytes), the note, then the streams it
 * describes. Every stream holds differences with the previous value, zigzag, low bytes then high
 * bytes: that is what gzip likes.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { TALL, WIDE, between } from '../src/js/scenes/capot.js';
import { SHEET, cubic, knots } from '../src/js/scenes/carrosserie.js';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const [HOOD, PAINT, GLASS, LIGHT, METAL, DARK, LENS] = [0, 1, 2, 3, 4, 5, 6];
// from where the scene looks, on its whole way, and a little around (the camera follows the mouse)
const VIEWS = [TALL, WIDE].flatMap(({ face, hood }) => [0, 0.35, 0.7, 1].flatMap((k) => [[0, 0], [-0.17, 0.09], [0.17, -0.09]].map(([x, y]) => {
  const v = between(face, hood, k);
  return { ...v, cam: [v.cam[0] + x, v.cam[1] + y, v.cam[2]] };
})));

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(path.join(root, 'public/models/a5.glb'));

const unit = (a) => {
  const l = Math.hypot(...a) || 1;
  return a.map((x) => x / l);
};
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** what a part is made of; null: left out */
function kindOf(node, m) {
  const name = node.getName();
  const base = m.getBaseColorFactor();
  const [metal, rough] = [m.getMetallicFactor(), m.getRoughnessFactor()];
  if (m.getName() === 'paint') return PAINT;
  if (/^win_/.test(name)) return GLASS;
  if (/^head_lens/.test(name)) return LENS;
  if (name === 'head_leds') return LIGHT;
  if (name === 'tail_leds') return null;
  if (m.getAlphaMode() === 'BLEND') return LENS;
  if (Math.abs(base[0] - 0.133) < 0.01 && rough < 0.1) return null; // the badge
  if (base[0] > 0.5 && base[1] < 0.1) return null; // red details
  if (m.getEmissiveFactor()[2] > 0.9) return null;
  if (metal < 0.05 && base[0] > 0.9 && rough < 0.6) return null; // the number plate
  return base[0] > 0.3 && base[0] < 0.9 && metal > 0.7 && rough < 0.25 ? METAL : DARK;
}

// ---------------------------------------------------------------- the parts, in metres
const parts = [];
for (const node of doc.getRoot().listNodes()) {
  const mesh = node.getMesh();
  if (!mesh) continue;
  const w = node.getWorldMatrix();
  for (const prim of mesh.listPrimitives()) {
    const kind = kindOf(node, prim.getMaterial());
    const P = prim.getAttribute('POSITION');
    const N = prim.getAttribute('NORMAL');
    const pos = new Float32Array(P.getCount() * 3);
    const nor = new Float32Array(P.getCount() * 3);
    const e = [];
    for (let i = 0; i < P.getCount(); i++) {
      P.getElement(i, e);
      for (let r = 0; r < 3; r++) pos[i * 3 + r] = w[r] * e[0] + w[4 + r] * e[1] + w[8 + r] * e[2] + w[12 + r];
      N.getElement(i, e);
      nor.set(unit([0, 1, 2].map((r) => w[r] * e[0] + w[4 + r] * e[1] + w[8 + r] * e[2])), i * 3);
    }
    parts.push({ name: node.getName(), kind, pos, nor, idx: Uint32Array.from(prim.getIndices().getArray()) });
  }
}

// ---------------------------------------------------------------- the grille, without the badge
/** the separate pieces of a part: lists of triangles, with the box they fill */
function pieces({ pos, idx }) {
  const at = new Map();
  const up = [];
  const find = (x) => {
    while (up[x] !== x) x = up[x] = up[up[x]];
    return x;
  };
  const place = (i) => {
    const k = [0, 1, 2].map((r) => Math.round(pos[i * 3 + r] * 1e4)).join();
    if (!at.has(k)) at.set(k, up.push(up.length) - 1);
    return at.get(k);
  };
  const first = [];
  for (let t = 0; t < idx.length; t += 3) {
    const q = [place(idx[t]), place(idx[t + 1]), place(idx[t + 2])];
    up[find(q[0])] = find(q[1]);
    up[find(q[1])] = find(q[2]);
    first.push(q[0]);
  }
  const out = new Map();
  first.forEach((q, k) => {
    const r = find(q);
    if (!out.has(r)) out.set(r, { t: [], min: [9, 9, 9], max: [-9, -9, -9] });
    const o = out.get(r);
    o.t.push(k);
    for (let c = 0; c < 3; c++) for (let a = 0; a < 3; a++) ((o.min[a] = Math.min(o.min[a], pos[idx[k * 3 + c] * 3 + a])), (o.max[a] = Math.max(o.max[a], pos[idx[k * 3 + c] * 3 + a])));
  });
  return [...out.values()].map((o) => ({ ...o, mid: o.min.map((x, a) => (x + o.max[a]) / 2) }));
}
{
  const inBadge = (o) => Math.abs(o.mid[0]) < 0.16 && o.min[1] > 0.63 && o.max[1] < 0.77 && o.max[1] - o.min[1] > 0.04 && o.min[2] > 2.5;
  const grille = parts.find((p) => p.kind === DARK && pieces(p).filter(inBadge).length > 5);
  if (!grille) throw new Error('grille not found');
  const all = pieces(grille);
  const pos = [...grille.pos];
  const nor = [...grille.nor];
  const idx = [];
  const add = (o, [dx, dy, dz]) => {
    for (const k of o.t)
      for (let c = 0; c < 3; c++) {
        const i = grille.idx[k * 3 + c] * 3;
        if (!dx && !dy && !dz) idx.push(i / 3);
        else {
          idx.push(pos.length / 3);
          pos.push(grille.pos[i] + dx, grille.pos[i + 1] + dy, grille.pos[i + 2] + dz);
          nor.push(grille.nor[i], grille.nor[i + 1], grille.nor[i + 2]);
        }
      }
  };
  for (const o of all) if (!inBadge(o)) add(o, [0, 0, 0]);
  // the bars of the rows below, one and two rows higher
  const bar = (x, y) => all.find((o) => Math.abs(o.mid[0] - x) < 0.01 && Math.abs(o.mid[1] - y) < 0.005);
  for (const [x, y, move] of [[0, 0.629, [0, 0.053, -0.021]], [0, 0.629, [0, 0.106, -0.051]], [0.1, 0.655, [-0.003, 0.053, -0.025]], [-0.1, 0.655, [0.003, 0.053, -0.025]]]) add(bar(x, y), move);
  Object.assign(grille, { pos: Float32Array.from(pos), nor: Float32Array.from(nor), idx: Uint32Array.from(idx) });
  // the round lamps of the lower grilles are not lit
  const leds = parts.find((p) => p.kind === LIGHT);
  leds.idx = leds.idx.filter((_, k) => leds.pos[leds.idx[k - (k % 3)] * 3 + 1] > 0.6);
}

// ---------------------------------------------------------------- painted panels
/** cuts each triangle in four, `levels` times, then evens out the normals, never across a crease */
function smoothPanels(pos0, idx0, { levels = 2, crease = 28, sigma = 3, passes = 400 } = {}) {
  const at = new Map();
  const P = [];
  const id = [];
  for (let i = 0; i < pos0.length / 3; i++) {
    const p = [pos0[i * 3], pos0[i * 3 + 1], pos0[i * 3 + 2]];
    const k = p.map((x) => Math.round(x * 2e4)).join();
    if (!at.has(k)) at.set(k, P.push(p) - 1);
    id.push(at.get(k));
  }
  let T = [];
  for (let t = 0; t < idx0.length; t += 3) {
    const [a, b, c] = [id[idx0[t]], id[idx0[t + 1]], id[idx0[t + 2]]];
    if (a !== b && b !== c && a !== c) T.push([a, b, c]);
  }
  const cos = Math.cos((crease * Math.PI) / 180);
  /** the normal at each corner of each triangle: the faces around that turn by less than the crease */
  const corners = () => {
    const F = T.map(([a, b, c]) => cross(P[b].map((x, r) => x - P[a][r]), P[c].map((x, r) => x - P[a][r])));
    const U = F.map(unit);
    const around = P.map(() => []);
    T.forEach((t, k) => t.forEach((i) => around[i].push(k)));
    return T.map((t, k) =>
      t.map((i) => {
        const n = [0, 0, 0];
        for (const j of around[i]) if (dot(U[k], U[j]) > cos) for (let r = 0; r < 3; r++) n[r] += F[j][r];
        return unit(n);
      })
    );
  };
  let N = corners();
  for (let l = 0; l < levels; l++) {
    const middles = new Map();
    // the middle of an edge, lifted on the surface that its two normals describe
    const middle = (a, b, na, nb) => {
      const k = a < b ? a * 1e6 + b : b * 1e6 + a;
      if (middles.has(k)) return middles.get(k);
      const m = [0, 1, 2].map((r) => (P[a][r] + P[b][r]) / 2);
      const lift = (p, n) => {
        const d = dot([m[0] - p[0], m[1] - p[1], m[2] - p[2]], n);
        return m.map((x, r) => x - d * n[r]);
      };
      const [A, B] = [lift(P[a], na), lift(P[b], nb)];
      const i = P.push(dot(na, nb) > 0.9 ? m.map((x, r) => 0.25 * x + 0.375 * (A[r] + B[r])) : m) - 1;
      middles.set(k, i);
      return i;
    };
    const out = [];
    T.forEach((t, k) => {
      const n = N[k];
      const [ab, bc, ca] = [middle(t[0], t[1], n[0], n[1]), middle(t[1], t[2], n[1], n[2]), middle(t[2], t[0], n[2], n[0])];
      out.push([t[0], ab, ca], [ab, t[1], bc], [ca, bc, t[2]], [ab, bc, ca]);
    });
    T = out;
    N = corners();
  }
  // one vertex per place, two or more only where the panel is creased
  const own = P.map(() => []);
  const VP = [];
  const VN = [];
  const I = [];
  T.forEach((t, k) =>
    t.forEach((i, c) => {
      let v = own[i].find((j) => dot(VN[j], N[k][c]) > 0.966);
      if (v === undefined) {
        v = VP.push(P[i]) - 1;
        VN.push(N[k][c]);
        own[i].push(v);
      }
      I.push(v);
    })
  );
  const near = VP.map(() => new Set());
  for (let t = 0; t < I.length; t += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) (near[I[t + a]].add(I[t + b]), near[I[t + b]].add(I[t + a]));
  const first = new Int32Array(VP.length + 1);
  near.forEach((s, i) => (first[i + 1] = first[i] + s.size));
  const nb = new Int32Array(first[VP.length]);
  const w0 = new Float32Array(nb.length);
  near.forEach((s, i) => {
    let k = first[i];
    for (const j of s) {
      nb[k] = j;
      w0[k++] = 1 / (0.004 + Math.hypot(...VP[i].map((x, r) => x - VP[j][r])));
    }
  });
  let cur = Float32Array.from(VN.flat());
  let next = new Float32Array(cur.length);
  const s2 = ((sigma * Math.PI) / 180) ** 2;
  for (let p = 0; p < passes; p++) {
    for (let i = 0; i < VP.length; i++) {
      const [x, y, z] = [cur[i * 3], cur[i * 3 + 1], cur[i * 3 + 2]];
      let X = 0;
      let Y = 0;
      let Z = 0;
      let W = 0;
      for (let k = first[i]; k < first[i + 1]; k++) {
        const j = nb[k] * 3;
        const [a, b, c] = [cur[j], cur[j + 1], cur[j + 2]];
        const w = w0[k] * Math.exp(-((a - x) ** 2 + (b - y) ** 2 + (c - z) ** 2) / s2);
        X += a * w;
        Y += b * w;
        Z += c * w;
        W += w;
      }
      const g = W > 0 ? 0.6 / W : 0;
      const f = W > 0 ? 0.4 : 1;
      next.set(unit([x * f + X * g, y * f + Y * g, z * f + Z * g]), i * 3);
    }
    [cur, next] = [next, cur];
  }
  return { pos: Float32Array.from(VP.flat()), nor: cur, idx: Uint32Array.from(I) };
}

// ---------------------------------------------------------------- the hood, without a corner
/** least squares: the coefficients of the spline that goes near `y` (samples at places `at`, in knots; weights `w`), a little stiff */
function fit(at, y, w, n, stiff) {
  const A = Array.from({ length: n }, () => new Float64Array(n));
  const B = y[0].map(() => new Float64Array(n));
  at.forEach((p, i) => {
    if (!w[i]) return;
    const k = Math.min(n - 4, Math.max(0, Math.floor(p)));
    const b = cubic(p - k);
    for (let r = 0; r < 4; r++) {
      for (let s = 0; s < 4; s++) A[k + r][k + s] += w[i] * b[r] * b[s];
      y[i].forEach((v, j) => (B[j][k + r] += w[i] * b[r] * v));
    }
  });
  for (let k = 0; k + 2 < n; k++) [1, -2, 1].forEach((a, r) => [1, -2, 1].forEach((b, s) => (A[k + r][k + s] += stiff * a * b)));
  for (let k = 0; k < n; k++) A[k][k] += 1e-9;
  // Gauss
  for (let k = 0; k < n; k++)
    for (let r = k + 1; r < n; r++) {
      const f = A[r][k] / A[k][k];
      if (!f) continue;
      for (let s = k; s < n; s++) A[r][s] -= f * A[k][s];
      for (const b of B) b[r] -= f * b[k];
    }
  return B.map((b) => {
    const x = new Float64Array(n);
    for (let k = n - 1; k >= 0; k--) {
      let s = b[k];
      for (let j = k + 1; j < n; j++) s -= A[k][j] * x[j];
      x[k] = s / A[k][k];
    }
    return x;
  });
}

/** the hood and the front wings as one smooth sheet: the lines of its creases, and its normals on a grid that
 *  follows them (SHEET, in carrosserie.js) */
function sheetOf({ pos, nor, idx }) {
  const { z0, dz, rows, cols, wide } = SHEET;
  // from above, every 2 mm: the highest panel, both halves of the car on one
  const D = 0.002;
  const W = Math.round(wide / D);
  const H = Math.round(((rows - 3) * dz) / D);
  const N = new Float32Array(W * H * 3);
  for (const side of [1, -1]) {
    const top = new Float32Array(W * H).fill(-1);
    const one = new Float32Array(W * H * 3);
    for (let t = 0; t < idx.length; t += 3) {
      const q = [0, 1, 2].map((c) => {
        const i = idx[t + c] * 3;
        return [(pos[i] * side) / D, (pos[i + 2] - z0) / D, pos[i + 1], nor[i] * side, nor[i + 1], nor[i + 2]];
      });
      if (q[0][4] + q[1][4] + q[2][4] < 0.5) continue;
      const area = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (q[1][1] - q[0][1]);
      if (Math.abs(area) < 1e-9) continue;
      const [x0, x1] = [Math.max(0, Math.floor(Math.min(...q.map((a) => a[0])))), Math.min(W - 1, Math.ceil(Math.max(...q.map((a) => a[0]))))];
      const [y0, y1] = [Math.max(0, Math.floor(Math.min(...q.map((a) => a[1])))), Math.min(H - 1, Math.ceil(Math.max(...q.map((a) => a[1]))))];
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const b = ((x + 0.5 - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (y + 0.5 - q[0][1])) / area;
          const c = ((q[1][0] - q[0][0]) * (y + 0.5 - q[0][1]) - (x + 0.5 - q[0][0]) * (q[1][1] - q[0][1])) / area;
          const a = 1 - b - c;
          if (a < -1e-4 || b < -1e-4 || c < -1e-4) continue;
          const h = a * q[0][2] + b * q[1][2] + c * q[2][2];
          const o = y * W + x;
          if (h > top[o]) {
            top[o] = h;
            for (let r = 0; r < 3; r++) one[o * 3 + r] = a * q[0][3 + r] + b * q[1][3 + r] + c * q[2][3 + r];
          }
        }
    }
    for (let i = 0; i < N.length; i++) N[i] += one[i];
  }
  const ok = (o) => N[o * 3 + 1] > 0.2;
  const get = (o, r) => N[o * 3 + r] / Math.hypot(N[o * 3], N[o * 3 + 1], N[o * 3 + 2]);
  // the creases: where the normal jumps, row after row
  const seen = [];
  for (let y = 0; y < H; y++) {
    const z = z0 + (y + 0.5) * D;
    const jump = (from, to, sign) => {
      let best = [0, 0];
      for (let x = Math.max(3, Math.round(from / D)); x < Math.min(W - 3, to / D); x++) {
        if (!ok(y * W + x - 3) || !ok(y * W + x + 3)) continue;
        const j = sign * (get(y * W + x + 3, 0) - get(y * W + x - 3, 0));
        if (j > best[1]) best = [x * D, j];
      }
      return best;
    };
    const edge = z > 2.56 ? [0, 0] : jump(0.44, 0.93, 1);
    const g = edge[1] > 0.45 ? edge[0] : null;
    const v = g ? jump(g - 0.055, g - 0.004, -1) : null;
    const c = g && z > 1.36 ? jump(0.17, Math.min(0.43, g - 0.1), 1) : null;
    seen.push({ z, g, v: v && v[1] > 0.12 ? v[0] : null, c: c && c[1] > 0.14 ? c[0] : null });
  }
  const row = (z) => (z - z0) / dz;
  const curve = (key) => {
    let w = seen.map((s) => (s[key] === null ? 0 : 1));
    let coef;
    for (let k = 0; k < 12; k++) {
      [coef] = fit(seen.map((s) => row(s.z)), seen.map((s) => [s[key] ?? 0]), w, rows, 3);
      w = seen.map((s) => (s[key] === null ? 0 : 1 / (1 + ((s[key] - value(coef, row(s.z))) / 0.003) ** 2)));
    }
    return coef;
  };
  const value = (coef, p) => {
    const k = Math.min(rows - 4, Math.max(0, Math.floor(p)));
    return cubic(p - k).reduce((s, b, r) => s + b * coef[k + r], 0);
  };
  const lines = ['c', 'v', 'g'].map(curve);
  // the normals along the creases: first from back to front, then across
  const STEP = 8; // samples in a column
  const first = -2 * STEP;
  const count = (cols - 2) * STEP - first;
  const at = seen.map((s) => row(s.z));
  const long = [];
  for (let i = 0; i < count; i++) {
    const u = (i + first + 0.5) / STEP;
    const w = [];
    const y = seen.map((s, j) => {
      const K = knots(...lines.map((l) => value(l, at[j])));
      const a = Math.abs(u);
      let k = 1;
      while (k < K.length - 1 && a > K[k][1]) k++;
      const x = K[k - 1][0] + ((K[k][0] - K[k - 1][0]) * (a - K[k - 1][1])) / (K[k][1] - K[k - 1][1]);
      const o = j * W + Math.min(W - 1, Math.max(0, Math.floor(x / D)));
      const good = x < wide && ok(o) && inPanel(x, s.z);
      w.push(good ? 1 : 0);
      return good ? [get(o, 0) * Math.sign(u), get(o, 2)] : null;
    });
    // where the sheet has ended: its last value, held loosely
    const known = y.flatMap((v, j) => (v ? [j] : []));
    if (known.length) y.forEach((v, j) => v || ((y[j] = y[j < known[0] ? known[0] : known.at(-1)]), (w[j] = 0.01)));
    long.push(known.length ? fit(at, y, w, rows, 0.6) : null);
  }
  // (the coefficients are the values themselves, averaged around each knot: a spline made that way never
  // swings on the sides of a crease, a mirror would show it)
  const out = [0, 1].map((r) =>
    Array.from({ length: rows }, (_, k) =>
      Array.from({ length: cols }, (_, i) => {
        const near = long.slice(Math.max(0, (i - 1.5) * STEP - first), (i - 0.5) * STEP - first).filter(Boolean);
        return near.length ? near.reduce((t, l) => t + l[r][k], 0) / near.length : 0;
      })
    )
  );
  return { lines, normals: out };
}
/** the headlights and the bumper are other pieces: the front edge of the wing, x at z */
const inPanel = (x, z) => z < 2.565 && (z < 2.03 || x < 0.945 - (z - 2.03) * 0.93 - 0.012);

// ---------------------------------------------------------------- one half, light enough
/** keeps x ≥ 0, cutting what crosses the middle of the car */
function half({ pos, nor, idx }) {
  const V = [];
  const seen = new Map();
  const I = [];
  const add = (v) => {
    const k = v.map((x) => Math.round(x * 1e5)).join();
    if (!seen.has(k)) seen.set(k, V.push(v) - 1);
    return seen.get(k);
  };
  const get = (i) => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]];
  const flat = (v) => (v[0] < 1e-6 ? [0, v[1], v[2], ...unit([0, v[4], v[5]])] : v);
  for (let t = 0; t < idx.length; t += 3) {
    const v = [get(idx[t]), get(idx[t + 1]), get(idx[t + 2])];
    const poly = [];
    for (let k = 0; k < 3; k++) {
      const [a, b] = [v[k], v[(k + 1) % 3]];
      if (a[0] >= 0) poly.push(flat(a));
      if (a[0] >= 0 !== b[0] >= 0) {
        const s = a[0] / (a[0] - b[0]);
        poly.push(flat(a.map((x, r) => (r ? x + (b[r] - x) * s : 0))));
      }
    }
    for (let k = 1; k + 1 < poly.length; k++) {
      const f = [add(poly[0]), add(poly[k]), add(poly[k + 1])];
      if (f[0] !== f[1] && f[1] !== f[2] && f[0] !== f[2]) I.push(...f);
    }
  }
  return { pos: Float32Array.from(V.flatMap((v) => v.slice(0, 3))), nor: Float32Array.from(V.flatMap((v) => unit(v.slice(3)))), idx: Uint32Array.from(I) };
}
function lighter(g, { error, weight }) {
  const lock = new Uint8Array(g.pos.length / 3);
  for (let i = 0; i < lock.length; i++) if (g.pos[i * 3] === 0) lock[i] = 1;
  // (errors are given in parts of the size of the mesh)
  const size = MeshoptSimplifier.getScale(g.pos, 3);
  const [idx] = MeshoptSimplifier.simplifyWithAttributes(g.idx, g.pos, 3, g.nor, 3, [weight, weight, weight], lock, 0, error / size, []);
  return { ...g, idx };
}

const scene = [];
let sheet;
for (const p of parts) {
  if (p.kind === null) continue;
  if (p.kind !== PAINT) {
    scene.push({ kind: p.kind, ...lighter(half(p), p.kind === GLASS ? { error: 0.0011, weight: 0.09 } : { error: 0.0022, weight: 0.012 }) });
    continue;
  }
  const g = smoothPanels(p.pos, p.idx);
  // the hood and the two front wings are one piece: from side to side, in front of the windscreen
  const list = pieces(g);
  const of = (test) => Uint32Array.from(list.filter(test).flatMap((o) => o.t.flatMap((k) => [...g.idx.subarray(k * 3, k * 3 + 3)])));
  const isHood = (o) => o.min[2] > 0.8 && o.max[0] - o.min[0] > 1.8 && o.min[1] > 0.7;
  const hood = { ...g, idx: of(isHood) };
  sheet = sheetOf(hood);
  scene.push({ kind: HOOD, ...lighter(half(hood), { error: 0.0013, weight: 0.02 }) });
  scene.push({ kind: PAINT, ...lighter(half({ ...g, idx: of((o) => !isHood(o)) }), { error: 0.0014, weight: 0.06 }) });
}

// ---------------------------------------------------------------- what the cameras see
const W = 1200;
const H = 1200;
const all = [];
scene.forEach((p, s) => {
  for (let t = 0; t < p.idx.length; t += 3) for (const side of [1, -1]) all.push([s, t, side]);
});
const seen = scene.map((p) => new Uint8Array(p.idx.length / 3));
for (const { cam, target } of VIEWS) {
  const f = unit(target.map((x, i) => x - cam[i]));
  const r = unit(cross(f, [0, 1, 0]));
  const u = cross(r, f);
  const Z = new Float32Array(W * H).fill(1e9);
  const who = new Int32Array(W * H).fill(-1);
  const across = [];
  for (const clear of [false, true])
    all.forEach(([s, t, side], k) => {
      const p = scene[s];
      if ((p.kind === LENS) !== clear) return;
      const q = [0, 1, 2].map((c) => {
        const i = p.idx[t + c] * 3;
        const d = [p.pos[i] * side - cam[0], p.pos[i + 1] - cam[1], p.pos[i + 2] - cam[2]];
        const z = dot(d, f);
        return [W / 2 + ((dot(d, r) / z) * 1.75 * W) / 2, H / 2 - ((dot(d, u) / z) * 1.75 * W) / 2, z];
      });
      if (q.some((x) => x[2] < 0.3)) return;
      const area = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (q[1][1] - q[0][1]);
      if (Math.abs(area) < 1e-9) return;
      const [x0, x1] = [Math.max(0, Math.floor(Math.min(...q.map((a) => a[0])))), Math.min(W - 1, Math.ceil(Math.max(...q.map((a) => a[0]))))];
      const [y0, y1] = [Math.max(0, Math.floor(Math.min(...q.map((a) => a[1])))), Math.min(H - 1, Math.ceil(Math.max(...q.map((a) => a[1]))))];
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const b = ((x + 0.5 - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (y + 0.5 - q[0][1])) / area;
          const c = ((q[1][0] - q[0][0]) * (y + 0.5 - q[0][1]) - (x + 0.5 - q[0][0]) * (q[1][1] - q[0][1])) / area;
          if (b < 0 || c < 0 || b + c > 1) continue;
          const z = q[0][2] * (1 - b - c) + q[1][2] * b + q[2][2] * c;
          const o = y * W + x;
          if (z >= Z[o]) continue;
          if (clear) across.push(k);
          else [Z[o], who[o]] = [z, k];
        }
    });
  for (const k of [...who, ...across]) if (k >= 0) seen[all[k][0]][all[k][1] / 3] = 1;
}

// ---------------------------------------------------------------- how much of the ceiling each point sees
const tri = [];
for (const p of parts) for (let t = 0; t < p.idx.length; t += 3) tri.push([0, 1, 2].flatMap((c) => [...p.pos.subarray(p.idx[t + c] * 3, p.idx[t + c] * 3 + 3)]));
const order = Uint32Array.from(tri.keys());
const mid = tri.map((t) => [0, 1, 2].map((r) => (t[r] + t[3 + r] + t[6 + r]) / 3));
const nodes = [];
(function grow(a, b) {
  const min = [9, 9, 9];
  const max = [-9, -9, -9];
  for (let i = a; i < b; i++) for (let k = 0; k < 9; k++) ((min[k % 3] = Math.min(min[k % 3], tri[order[i]][k])), (max[k % 3] = Math.max(max[k % 3], tri[order[i]][k])));
  const me = nodes.push({ min, max, a, b, left: -1, right: -1 }) - 1;
  if (b - a > 6) {
    const axis = [0, 1, 2].sort((x, y) => max[y] - min[y] - (max[x] - min[x]))[0];
    order.subarray(a, b).sort((x, y) => mid[x][axis] - mid[y][axis]);
    const m = (a + b) >> 1;
    nodes[me].left = grow(a, m);
    nodes[me].right = grow(m, b);
  }
  return me;
})(0, order.length);
/** true if something of the car stands in the way */
function blocked(o, d, far) {
  const stack = [0];
  while (stack.length) {
    const n = nodes[stack.pop()];
    let t0 = 0;
    let t1 = far;
    for (let r = 0; r < 3 && t0 <= t1; r++) {
      const [a, b] = [(n.min[r] - o[r]) / d[r], (n.max[r] - o[r]) / d[r]];
      t0 = Math.max(t0, Math.min(a, b));
      t1 = Math.min(t1, Math.max(a, b));
    }
    if (t0 > t1) continue;
    if (n.left >= 0) {
      stack.push(n.left, n.right);
      continue;
    }
    for (let i = n.a; i < n.b; i++) {
      const t = tri[order[i]];
      const e1 = [t[3] - t[0], t[4] - t[1], t[5] - t[2]];
      const e2 = [t[6] - t[0], t[7] - t[1], t[8] - t[2]];
      const h = cross(d, e2);
      const det = dot(e1, h);
      if (Math.abs(det) < 1e-12) continue;
      const s = [o[0] - t[0], o[1] - t[1], o[2] - t[2]];
      const u = dot(s, h) / det;
      if (u < 0 || u > 1) continue;
      const q = cross(s, e1);
      const v = dot(d, q) / det;
      if (v < 0 || u + v > 1) continue;
      const l = dot(e2, q) / det;
      if (l > 1e-4 && l < far) return true;
    }
  }
  return false;
}
const RAYS = Array.from({ length: 48 }, (_, i) => {
  const z = Math.sqrt((i + 0.5) / 48);
  const a = i * 2.399963;
  const s = Math.sqrt(1 - z * z);
  return [Math.cos(a) * s, Math.sin(a) * s, z];
});
function open(p, n) {
  const t = unit(Math.abs(n[1]) < 0.9 ? cross([0, 1, 0], n) : cross([1, 0, 0], n));
  const b = cross(n, t);
  const o = p.map((x, r) => x + n[r] * 0.004);
  let free = 0;
  for (const q of RAYS) {
    const d = [0, 1, 2].map((r) => t[r] * q[0] + b[r] * q[1] + n[r] * q[2] || 1e-7);
    if (!blocked(o, d, 1.2)) free++;
  }
  return free / RAYS.length;
}

// ---------------------------------------------------------------- packing
// opaque parts first, then the glass that is drawn over them
const kinds = [HOOD, PAINT, GLASS, LIGHT, METAL, DARK, LENS];
const V = [];
const I = [];
const groups = {};
for (const kind of kinds) {
  const from = I.length;
  scene.forEach((p, s) => {
    if (p.kind !== kind) return;
    const at = new Map();
    for (let t = 0; t < p.idx.length; t += 3)
      if (seen[s][t / 3])
        for (let c = 0; c < 3; c++) {
          const i = p.idx[t + c];
          if (!at.has(i)) at.set(i, V.push({ p: [...p.pos.subarray(i * 3, i * 3 + 3)], n: [...p.nor.subarray(i * 3, i * 3 + 3)], kind }) - 1);
          I.push(at.get(i));
        }
  });
  groups[kind] = [from, I.length - from];
}
// the order of the triangles that the graphics card and gzip prefer
const idx = Uint32Array.from(I);
for (const [from, n] of Object.values(groups)) if (n) idx.set(reordered(idx.slice(from, from + n)), from);
/** triangles in cache order, with the same vertices */
function reordered(list) {
  const own = new Map();
  const back = [];
  const local = list.map((i) => (own.has(i) ? own.get(i) : (own.set(i, back.push(i) - 1), own.get(i))));
  const [remap] = MeshoptEncoder.reorderMesh(local, true, true);
  const inverse = new Uint32Array(back.length);
  remap.forEach((to, i) => to !== 0xffffffff && (inverse[to] = back[i]));
  return local.map((i) => inverse[i]);
}
const min = [0, 1, 2].map((r) => Math.min(...V.map((v) => v.p[r])));
min[0] = 0;
const size = [0, 1, 2].map((r) => Math.max(...V.map((v) => v.p[r])) - min[r]);
const BITS = { p: 14, n: 12, of: { [HOOD]: 10, [PAINT]: 12, [GLASS]: 12 } };
const oct = (n) => {
  const s = Math.abs(n[0]) + Math.abs(n[1]) + Math.abs(n[2]);
  const [x, y] = [n[0] / s, n[1] / s];
  return n[2] >= 0 ? [x, y] : [(1 - Math.abs(y)) * (x < 0 ? -1 : 1), (1 - Math.abs(x)) * (y < 0 ? -1 : 1)];
};
/** a point on whole numbers */
const whole = (v) => {
  // a normal on 12 bits where the ceiling is seen in it, on 8 bits elsewhere
  const step = 2 ** (BITS.n - (BITS.of[v.kind] ?? 8));
  const normal = oct(v.n).map((x) => Math.min(2 ** BITS.n - 1, Math.round(((x * 0.5 + 0.5) * (2 ** BITS.n - 1)) / step) * step));
  return [...v.p.map((x, r) => Math.round(((x - min[r]) / size[r]) * (2 ** BITS.p - 1))), ...normal, v.kind];
};
const place = new Map();
const verts = [];
for (let k = 0; k < idx.length; k++) {
  const q = whole(V[idx[k]]);
  const key = q.join();
  if (!place.has(key)) place.set(key, verts.push({ q, ...V[idx[k]] }) - 1);
  idx[k] = place.get(key);
}
if (verts.length > 65535) throw new Error('too many points');
const streams = { x: [], y: [], z: [], u: [], v: [], k: [], a: [] };
for (const v of verts) {
  ['x', 'y', 'z', 'u', 'v', 'k'].forEach((s, i) => streams[s].push(v.q[i]));
  streams.a.push(Math.round(open(v.p, v.n) * 15));
}
const bytes = [];
const pack = (list, wide) => {
  const lo = Buffer.alloc(list.length);
  const hi = Buffer.alloc(list.length);
  let last = 0;
  list.forEach((x, i) => {
    const d = x - last;
    last = x;
    const z = d < 0 ? -2 * d - 1 : 2 * d;
    lo[i] = z & 255;
    hi[i] = z >> 8;
  });
  bytes.push(lo, ...(wide ? [hi] : []));
};
for (const k of ['x', 'y', 'z', 'u', 'v']) pack(streams[k], true);
for (const k of ['k', 'a']) pack(streams[k], false);
// the sheet: its lines (0…1 over its width), then its normals (-1…1), along the car
pack(sheet.lines.flatMap((l) => [...l].map((x) => Math.round((x / SHEET.wide) * 16383))), true);
pack(sheet.normals.flatMap((g) => [...g[0]].flatMap((_, i) => g.map((row) => Math.round((Math.min(1, Math.max(-1, row[i])) * 0.5 + 0.5) * 16383)))), true);
// triangles: how far back the point was first met
let high = 0;
const back = [...idx].map((i) => {
  const d = high - i;
  if (d === 0) high++;
  return d;
});
bytes.push(Buffer.from(back.map((d) => d & 255)), Buffer.from(back.map((d) => d >> 8)));
const note = Buffer.from(JSON.stringify({ points: verts.length, corners: idx.length, min, size, bits: BITS.p, normals: BITS.n, groups: kinds.map((k) => groups[k]) }));
const head = Buffer.alloc(4);
head.writeUInt32LE(note.length);
const file = path.join(root, 'public/models/capot.bin');
fs.writeFileSync(file, zlib.gzipSync(Buffer.concat([head, note, ...bytes]), { level: 9 }));
console.log(path.relative(root, file), (fs.statSync(file).size / 1024).toFixed(1), 'Ko ;', verts.length, 'points,', idx.length / 3, 'triangles (une moitié) ;', kinds.map((k) => ['capot et ailes', 'peinture', 'vitres', 'feux', 'métal', 'noir', 'optiques'][k] + ' ' + groups[k][1] / 3).join(', '));
