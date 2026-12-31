/**
 * What a film does to a window in a photo. A window shows two lights: the sky it reflects, and what
 * comes through it. The film only holds back the second one: seen = reflection + T × (photo −
 * reflection), counted in light, not in screen values.
 *
 * Computed once per window at three strengths, laid one over the other in the page (outil.js): the
 * shades in between are a matter of opacity, so sliding along them costs nothing.
 */
import { box } from './vitre.js';

/** the strengths computed; the photo itself is 1 */
export const STEPS = [0.5, 0.25, 0.05];
/** opacity of each layer for a film that lets T through (0…1) */
export const layersFor = (T) => STEPS.map((s, i) => Math.min(1, Math.max(0, ((STEPS[i - 1] || 1) - T) / ((STEPS[i - 1] || 1) - s))));
/** the same film over a moving picture (the camera): one black sheet, exact for a pure transmission */
export const sheet = (T) => 1 - T ** (1 / 2.2);

const { ceil, floor, max, min, sqrt } = Math;
const LINEAR = Float32Array.from({ length: 256 }, (_, i) => (i / 255) ** 2.2);
const SCREEN = Uint8Array.from({ length: 4097 }, (_, i) => Math.round(255 * (i / 4096) ** (1 / 2.2)));
const smooth = (a, b, x) => {
  const t = min(1, max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** the brightest light of the photo (its sky), from one dot out of forty */
export function skyOf({ data }) {
  const count = new Uint32Array(256);
  let n = 0;
  for (let i = 0; i < data.length; i += 164, n++) count[(data[i] * 54 + data[i + 1] * 183 + data[i + 2] * 19) >> 8]++;
  let v = 255;
  for (let s = 0; v > 0 && (s += count[v]) < n * 0.03; ) v--;
  return LINEAR[v];
}

/** how much of each dot of the outline's box is glass (0…255), its edge softened over about 1 % */
function cover(p, x0, y0, w, h) {
  const soft = max(0.8, sqrt(w * h) * 0.006);
  const m = new Uint8ClampedArray(w * h);
  // the line crossed by each row, then the distance to the closest side for the dots near it
  const near = ceil(soft + 1);
  const mark = new Float32Array(w * h).fill(near);
  for (let i = 0; i < p.length; i++) {
    const [ax, ay] = [p[i][0] - x0, p[i][1] - y0];
    const [bx, by] = [p[(i + 1) % p.length][0] - x0, p[(i + 1) % p.length][1] - y0];
    const dx = bx - ax;
    const dy = by - ay;
    const l = dx * dx + dy * dy || 1;
    for (let y = max(0, floor(min(ay, by) - near)); y < min(h, max(ay, by) + near); y++)
      for (let x = max(0, floor(min(ax, bx) - near)); x < min(w, max(ax, bx) + near); x++) {
        const t = min(1, max(0, ((x - ax) * dx + (y - ay) * dy) / l));
        const d = Math.hypot(x - ax - t * dx, y - ay - t * dy);
        if (d < mark[y * w + x]) mark[y * w + x] = d;
      }
  }
  for (let y = 0; y < h; y++) {
    const at = [];
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [ay, by] = [p[i][1] - y0, p[j][1] - y0];
      if (ay > y !== by > y) at.push(((p[j][0] - p[i][0]) * (y - ay)) / (by - ay) + p[i][0] - x0);
    }
    at.sort((a, b) => a - b);
    for (let k = 0; k + 1 < at.length; k += 2) for (let x = max(0, ceil(at[k])); x < min(w, at[k + 1]); x++) m[y * w + x] = 255 * smooth(0, soft, mark[y * w + x]);
  }
  return m;
}

/**
 * The window `p` under the film at each strength of STEPS.
 * @returns {{ x: number, y: number, w: number, h: number, layers: Uint8ClampedArray[] }} its place in the photo, its pictures (RGBA)
 */
export function tint({ data, w: W, h: H }, p, sky) {
  const [a, b, c, d] = box(p);
  const x0 = max(0, floor(a) - 1);
  const y0 = max(0, floor(b) - 1);
  const w = min(W, ceil(c) + 1) - x0;
  const h = min(H, ceil(d) + 1) - y0;
  const m = cover(p, x0, y0, w, h);
  // glass sends back about a tenth of the light of the sky
  const most = max(0.02, sky * 0.12);
  // the part of each dot that is a reflection: a sky is grey and light, what is seen through the
  // window has more colour. Taken on small squares: the grain of the photo must not show
  const q = max(2, ceil(max(w, h) / 160));
  const cw = ceil(w / q) + 1;
  const ch = ceil(h / q) + 1;
  const part = new Float32Array(cw * ch);
  for (let y = 0; y < ch; y++)
    for (let x = 0; x < cw; x++) {
      let r = 0;
      let g = 0;
      let l = 0;
      for (let j = -1; j < 2; j++)
        for (let i = -1; i < 2; i++) {
          const o = (min(H - 1, max(0, y0 + y * q + ((j * q) >> 1))) * W + min(W - 1, max(0, x0 + x * q + ((i * q) >> 1)))) * 4;
          r += LINEAR[data[o]] / 9;
          g += LINEAR[data[o + 1]] / 9;
          l += LINEAR[data[o + 2]] / 9;
        }
      const hi = max(r, g, l);
      const lo = min(r, g, l);
      part[y * cw + x] = 0.07 + 0.45 * (1 - smooth(0.25, 0.75, (hi - lo) / (hi + 0.02))) * smooth(0.03, 0.5, hi);
    }
  const layers = STEPS.map(() => new Uint8ClampedArray(w * h * 4));
  for (let y = 0; y < h; y++) {
    const cy = floor(y / q);
    const t = y / q - cy;
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!m[i]) continue;
      const o = ((y0 + y) * W + x0 + x) * 4;
      const cx = floor(x / q);
      const u = x / q - cx;
      const k = cy * cw + cx;
      const f = (part[k] * (1 - u) + part[k + 1] * u) * (1 - t) + (part[k + cw] * (1 - u) + part[k + cw + 1] * u) * t;
      // red, green, blue: reflected (r…), then what comes through (v…)
      let r0 = LINEAR[data[o]];
      let r1 = LINEAR[data[o + 1]];
      let r2 = LINEAR[data[o + 2]];
      let v0 = r0;
      let v1 = r1;
      let v2 = r2;
      r0 = (r0 * f * most) / (r0 * f + most);
      r1 = (r1 * f * most) / (r1 * f + most);
      r2 = (r2 * f * most) / (r2 * f + most);
      v0 -= r0;
      v1 -= r1;
      v2 -= r2;
      const grey = v0 * 0.2126 + v1 * 0.7152 + v2 * 0.0722;
      for (let e = 0; e < STEPS.length; e++) {
        const T = STEPS[e];
        const l = layers[e];
        const less = 0.25 * (1 - T);
        // a neutral film, very slightly cold
        l[i * 4] = SCREEN[min(4096, (r0 + T * (v0 + (grey - v0) * less)) * (1 - 0.056 * (1 - T)) * 4096) | 0];
        l[i * 4 + 1] = SCREEN[min(4096, (r1 + T * (v1 + (grey - v1) * less)) * 4096) | 0];
        l[i * 4 + 2] = SCREEN[min(4096, (r2 + T * (v2 + (grey - v2) * less)) * (1 + 0.032 * (1 - T)) * 4096) | 0];
        l[i * 4 + 3] = m[i];
      }
    }
  }
  return { x: x0, y: y0, w, h, layers };
}
