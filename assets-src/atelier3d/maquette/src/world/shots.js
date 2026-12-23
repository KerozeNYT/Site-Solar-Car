/* Les plans de caméra. k : 0 → 1 pendant le chapitre. Mètres, voiture à l'origine, nez vers +x. */
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
const path = (keys) => (k) => {
  let i = 0;
  while (i < keys.length - 2 && k > keys[i + 1].k) i++;
  const a = keys[i], b = keys[i + 1] || a;
  const t = ease(Math.min(1, Math.max(0, (k - a.k) / (b.k - a.k || 1))));
  const v = (n, j) => lerp(a[n][j], b[n][j], t);
  return { ...a, p: [v('p', 0), v('p', 1), v('p', 2)], l: [v('l', 0), v('l', 1), v('l', 2)], fov: lerp(a.fov, b.fov, t), roll: lerp(a.roll || 0, b.roll || 0, t), ox: lerp(a.ox || 0, b.ox || 0, t), oy: lerp(a.oy || 0, b.oy || 0, t), my: lerp(a.my ?? -0.17, b.my ?? -0.17, t) };
};
export const SHOTS = {
  hero: path([{ k: 0, p: [7.6, 0.55, 3.9], l: [0, 1.05, 0], fov: 32, ox: 0.0, oy: 0.06 }, { k: 1, p: [5.6, 0.5, 4.0], l: [0, 0.95, 0], fov: 36, ox: 0.1 }]),
  tint: path([{ k: 0, p: [-3.4, 1.5, 5.0], l: [-0.2, 0.95, 0.2], fov: 41, ox: 0.16 }, { k: 1, p: [-4.6, 1.75, 3.7], l: [-0.4, 0.95, 0], fov: 41, ox: 0.16 }]),
  wind: path([{ k: 0, p: [6.2, 1.7, 3.0], l: [0.6, 0.95, 0], fov: 31, ox: 0.17 }, { k: 1, p: [6.4, 1.8, 0.6], l: [0.6, 0.95, 0], fov: 30, ox: 0.17 }]),
  tail: path([{ k: 0, p: [-6.0, 0.7, 2.2], l: [-1.4, 0.75, 0], fov: 32, ox: -0.14 }, { k: 1, p: [-5.6, 0.62, -1.5], l: [-1.4, 0.75, 0], fov: 32, ox: -0.14 }]),
  wash: path([{ k: 0, p: [4.6, 1.3, 4.6], l: [0.1, 0.75, 0], fov: 39, ox: 0.15 }, { k: 1, p: [2.2, 1.0, 5.8], l: [0.1, 0.75, 0], fov: 39, ox: 0.15 }]),
  wrap: path([{ k: 0, p: [4.9, 1.25, -4.4], l: [0, 0.7, 0], fov: 34, ox: -0.13 }, { k: 1, p: [1.6, 1.0, -6.2], l: [0, 0.65, 0], fov: 34, ox: -0.13 }]),
  cabin: path([{ k: 0, p: [-0.1, 0.98, 0.1], l: [-0.5, 1.35, 0.0], fov: 78, fixed: true, my: -0.05 }, { k: 1, p: [-0.2, 0.9, -0.02], l: [-0.35, 1.4, -0.1], fov: 84, fixed: true, my: -0.05 }]),
  head: path([{ k: 0, p: [4.4, 0.85, -2.2], l: [1.5, 0.62, -0.3], fov: 32, ox: 0.15 }, { k: 1, p: [6.2, 0.7, -1.6], l: [1.2, 0.7, -0.2], fov: 32, ox: 0.15 }]),
  shop: path([{ k: 0, p: [7.2, 1.6, -4.6], l: [0, 0.95, 0], fov: 36, ox: -0.12 }, { k: 1, p: [8.4, 2.4, -3.0], l: [0, 1.0, 0], fov: 38, ox: -0.12 }]),
};

/* Les mêmes chapitres filmés dans l'atelier : la caméra reste dans la pièce (ou dans l'ouverture du hangar). */
export const GSHOTS = {
  hero: path([{ k: 0, p: [6.9, 1.35, -2.35], l: [-0.3, 1.12, 0.1], fov: 42, ox: 0.15, oy: 0.02, fill: 0.72 }, { k: 1, p: [4.9, 1.2, -2.7], l: [-0.2, 0.98, 0.1], fov: 46, ox: 0.16, fill: 0.72 }]),
  tint: path([{ k: 0, p: [-3.7, 1.6, 2.75], l: [-0.2, 0.98, 0.0], fov: 52, ox: 0.2 }, { k: 1, p: [-2.2, 1.5, 2.95], l: [-0.1, 0.95, 0.0], fov: 58, ox: 0.2 }]),
  tail: path([{ k: 0, p: [-5.3, 1.25, 2.5], l: [-1.0, 0.85, 0], fov: 42, ox: -0.15 }, { k: 1, p: [-5.6, 1.0, -1.5], l: [-1.2, 0.85, 0], fov: 42, ox: -0.15 }]),
  wash: path([{ k: 0, p: [4.3, 1.35, 2.7], l: [-0.1, 0.85, 0], fov: 50, ox: 0.19 }, { k: 1, p: [2.1, 1.1, 2.98], l: [0.2, 0.82, 0.2], fov: 58, ox: 0.2 }]),
  wrap: path([{ k: 0, p: [4.6, 1.45, -2.75], l: [0, 0.9, 0], fov: 50, ox: 0.19 }, { k: 1, p: [2.6, 1.25, -2.98], l: [0.1, 0.85, 0], fov: 57, ox: 0.2 }]),
  cabin: path([{ k: 0, p: [-0.62, 1.0, 0.0], l: [0.4, 1.16, 0.0], fov: 74, fixed: true, my: -0.05 }, { k: 1, p: [-0.5, 0.95, 0.0], l: [0.1, 1.3, 0.02], fov: 82, fixed: true, my: -0.05 }]),
  head: path([{ k: 0, p: [4.7, 0.95, 1.9], l: [1.0, 0.7, 0.1], fov: 42, ox: -0.15 }, { k: 1, p: [6.4, 0.85, 1.2], l: [0.9, 0.75, 0], fov: 38, ox: -0.15 }]),
  shop: path([{ k: 0, p: [5.6, 1.7, 2.7], l: [-0.3, 1.1, 0], fov: 44, ox: 0.16 }, { k: 1, p: [9.6, 2.0, 0.9], l: [0, 1.25, 0], fov: 34, ox: 0.14 }]),
};
