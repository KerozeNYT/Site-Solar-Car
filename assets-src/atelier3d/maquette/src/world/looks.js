import { THREE } from './engine.js';

/* Les mondes. Chaque univers est une liste de réglages ; passer de l'un à l'autre, c'est les
   mélanger. Couleurs en hexadécimal, angles en degrés. */
const base = {
  top: '#020309', hor: '#2a1206', low: '#060403', sunCol: '#ffa95c', sunAz: 208, sunEl: 7, sunR: 0.2, sunP: 7, moon: 1, corona: 1, stars: 0.55, aurora: 0, aurA: '#7b2dff', aurB: '#19d3ff', neb: 0, nebCol: '#3a5bff', haze: 0.34,
  amp: 1, inner: 9, drive: 0, wave: 0.22, base: '#0a0a0e', topC: '#0d0d12', line: '#ff8a2a', lineP: 0.55, grid: 0.3, fogD: 0.013, fogC: '#0d0603',
  floorC: '#050506', refl: 0.95, rough: 0.35, wet: 0, rain: 0, soft: 0, gloss: 1, shade: 1,
  ceilP: 0, ceilC: '#ffffff', ceilX: 0, ceilV: 1, gap: 0.92,
  key: 0.25, keyC: '#ffd9b0', rimL: 1.2, rimLC: '#ff9a4a', rimR: 0.6, rimRC: '#6f8cff', envI: 1, sunL: 1.2, hemi: 0.12, envFloor: '#0a0502',
  dust: 0.5, dustC: '#ffc890', streaks: 0, streakC: '#ffd0a0', streakC2: '#ff7a2a', rainP: 0, tunnel: 0, tunC: '#ffb066', tunC2: '#ff5a1f', open: 1, speed: 0,
  word: 0, wordC: '#ffffff', wordC2: '#ff8a2a',
  bloom: 0.85, exposure: 1, vignette: 0.4, sat: 1.05, ca: 0.012, ink: 0,
  shop: 0, hex: 0, vio: 0, ins: 0, day: 0,
};
const mk = (o) => ({ ...base, ...o });

export const LOOKS = {
  // 1. l'éclipse : la voiture à contre-jour, la couronne derrière elle
  eclipse: mk({ ceilP: 0.34, ceilV: 0, ceilC: '#ffc890', rimL: 2.4, rimR: 1.3, key: 0.4 }),
  // chargement : la lune arrive devant le soleil
  avant: mk({ ceilP: 0.12, ceilV: 0, ceilC: '#ffc890', moon: 0.35, corona: 0.55, sunP: 5, exposure: 0.9, lineP: 0.3 }),
  // 2. le zénith : plein soleil, sol sombre, ambiance chauffée à blanc puis refroidie
  zenith: mk({ top: '#1a2f55', hor: '#ff9a45', low: '#2a1206', sunCol: '#ffd9a0', sunAz: 152, sunEl: 33, sunR: 0.085, sunP: 16, moon: 0, corona: 1.1, stars: 0, haze: 0.8, base: '#23130a', topC: '#2b170c', line: '#ffb066', lineP: 0.5, grid: 0.35, fogC: '#5a2c10', fogD: 0.012, floorC: '#140a06', key: 0.7, keyC: '#ffe6c4', rimL: 1.6, rimLC: '#ffb977', rimR: 1.2, rimRC: '#ffcf9a', sunL: 3.2, hemi: 0.5, envFloor: '#2a140a', dust: 0.9, dustC: '#ffd9a0', bloom: 0.6, vignette: 0.3, exposure: 0.92 }),
  frais: mk({ ceilP: 0.4, ceilV: 0, ceilC: '#d8ebff', top: '#020611', hor: '#0b2036', low: '#03060b', sunCol: '#ffd9a0', sunAz: 152, sunEl: 33, sunR: 0.085, sunP: 9, moon: 0.93, corona: 0.75, stars: 0.35, haze: 0.4, base: '#070b12', topC: '#0a1019', line: '#5fb4ff', lineP: 0.5, grid: 0.4, fogC: '#050d18', fogD: 0.013, floorC: '#04060a', key: 0.55, keyC: '#cfe4ff', rimL: 1.3, rimLC: '#8fc6ff', rimR: 0.8, rimRC: '#ffd9a0', sunL: 1.1, hemi: 0.2, envFloor: '#04070c', dust: 0.4, dustC: '#bfe0ff', bloom: 0.75, vignette: 0.4 }),
  // pare-brise irisé : aurore
  aurore: mk({ ceilP: 0.35, ceilV: 0, ceilC: '#c9b8ff', gap: 0, top: '#03021a', hor: '#1a0b46', low: '#04030f', sunCol: '#b48cff', sunAz: 200, sunEl: -14, corona: 0, stars: 1, aurora: 1.15, haze: 0.4, base: '#0a0818', topC: '#0d0a20', line: '#8a5bff', lineP: 0.7, grid: 0.45, fogC: '#0a0628', floorC: '#05040f', key: 0.5, keyC: '#c9b8ff', rimL: 1.6, rimLC: '#8a5bff', rimR: 1.4, rimRC: '#19d3ff', sunL: 0, hemi: 0.2, envFloor: '#070416', dustC: '#c7b2ff', bloom: 0.95 }),
  // 3. rouge : la nuit, la route, les feux
  rouge: mk({ ceilP: 0.3, ceilV: 0, ceilC: '#ff8a7a', gap: 0, top: '#040001', hor: '#2c0204', low: '#060001', sunCol: '#ff2a16', sunAz: 0, sunEl: -20, corona: 0, stars: 0.15, haze: 0.42, amp: 0.8, inner: 6.4, drive: 1, wave: 0.08, base: '#0b0304', topC: '#0e0405', line: '#ff1f14', lineP: 0.95, grid: 0.35, fogC: '#120002', fogD: 0.02, floorC: '#050202', refl: 1.1, rough: 0.22, wet: 0.25, key: 0.3, keyC: '#ffd7d0', rimL: 1.1, rimLC: '#ff4a34', rimR: 1.1, rimRC: '#ff4a34', sunL: 0, hemi: 0.06, envFloor: '#0a0202', dust: 0.35, dustC: '#ff8a7a', streaks: 0.75, streakC: '#ffb0a0', streakC2: '#ff2414', speed: 9, tunnel: 0.0, bloom: 1.0, vignette: 0.5 }),
  // 4. l'eau : un studio blanc bleuté, clair
  eau: mk({ gap: 0, top: '#7d93ad', hor: '#dfe8f2', low: '#aebccb', sunCol: '#ffffff', sunAz: 40, sunEl: 60, sunR: 0.3, sunP: 2.4, corona: 0.25, moon: 0, stars: 0, haze: 1.2, amp: 0.55, inner: 10, wave: 0.3, base: '#8fa2b8', topC: '#b9c8d8', line: '#ffffff', lineP: 0.35, grid: 0.12, fogC: '#c9d6e4', fogD: 0.026, floorC: '#5b6d82', refl: 0.75, rough: 0.12, wet: 1, rain: 0.6, soft: 0.6, ceilP: 0.75, ceilC: '#ffffff', key: 1.6, keyC: '#ffffff', rimL: 1.2, rimLC: '#ffffff', rimR: 1.2, rimRC: '#eaf3ff', sunL: 1.6, hemi: 1.1, envFloor: '#7388a0', dust: 0.0, rainP: 0.55, bloom: 0.35, vignette: 0.12, exposure: 0.8, ink: 1 }),
  // 5. chroma : tout prend la couleur du film
  chroma: mk({ gap: 0, top: '#101216', hor: '#3a4048', low: '#14161a', sunCol: '#ffffff', sunAz: 60, sunEl: 20, corona: 0, stars: 0, haze: 0.9, amp: 1.25, inner: 7.5, wave: 0.7, base: '#22262c', topC: '#30353d', line: '#ffffff', lineP: 0.35, grid: 0.2, fogC: '#1c2026', fogD: 0.022, floorC: '#0f1114', refl: 0.9, rough: 0.2, ceilP: 0.85, key: 1.1, rimL: 1.5, rimLC: '#ffffff', rimR: 1.5, rimRC: '#ffffff', sunL: 0.8, hemi: 0.4, envFloor: '#16181c', dust: 0.2, dustC: '#ffffff', bloom: 0.45, vignette: 0.32 }),
  // 6. la nuit étoilée
  nuit: mk({ gap: 0, top: '#01020a', hor: '#050a20', low: '#010208', sunCol: '#9fc6ff', sunEl: -30, corona: 0, stars: 2, neb: 1, nebCol: '#4a66ff', haze: 0.25, amp: 0.6, base: '#05070f', topC: '#070a14', line: '#6f9bff', lineP: 0.5, grid: 0.3, fogC: '#02040c', floorC: '#020308', key: 0.12, keyC: '#a9c4ff', rimL: 0.8, rimLC: '#6f9bff', rimR: 0.8, rimRC: '#b48cff', sunL: 0, hemi: 0.05, envFloor: '#010206', dust: 0.5, dustC: '#cfe0ff', bloom: 0.9, vignette: 0.35 }),
  // 7. le phare dans la brume, avant l'aube
  phare: mk({ ceilP: 0.3, ceilV: 0, ceilC: '#dbeaff', gap: 0.3, top: '#050a12', hor: '#1c2a38', low: '#070a0e', sunCol: '#ffd9a0', sunAz: 180, sunEl: -9, corona: 0.2, stars: 0.12, haze: 1.1, amp: 0.7, inner: 8, base: '#0b0f14', topC: '#0f141b', line: '#bfe0ff', lineP: 0.22, grid: 0.14, fogC: '#16202b', fogD: 0.05, floorC: '#06080b', refl: 1, rough: 0.2, wet: 0.5, key: 0.55, keyC: '#dbeaff', rimL: 1.2, rimLC: '#bcd6f2', rimR: 1.0, rimRC: '#ffe0b0', sunL: 0.1, hemi: 0.22, envFloor: '#070a0e', dust: 0.9, dustC: '#dcebff', bloom: 1.0, vignette: 0.42 }),
  // 8. l'atelier : le plafond d'hexagones, l'aube dorée
  atelier: mk({ top: '#0a0a14', hor: '#8a3f14', low: '#0c0604', sunCol: '#ffbe7a', sunAz: 196, sunEl: 3.2, sunR: 0.13, sunP: 8, moon: 0, corona: 1, stars: 0.12, haze: 0.55, amp: 1.05, inner: 9.5, line: '#ffb066', lineP: 0.6, grid: 0.4, fogC: '#331406', fogD: 0.014, floorC: '#080504', ceilP: 0.9, ceilC: '#fff4e4', key: 0.9, rimL: 1.3, rimR: 0.8, rimRC: '#ffd9a0', sunL: 1.3, hemi: 0.2, dust: 0.6, bloom: 0.75 }),
  // --- LE GARAGE : l'atelier réel, un éclairage par prestation (hexagones, cadre violet, chevrons et projecteurs, jour)
  g: mk({ shop: 1, hex: 1, vio: 1, ins: 0, day: 0.35, corona: 0, stars: 0, moon: 0, sunP: 0, sunL: 0, key: 0, rimL: 0, rimR: 0, hemi: 0.22, dust: 0.16, dustC: '#cfd8ff', bloom: 0.3, vignette: 0.3, exposure: 1.4, sat: 1.04, ca: 0.008 }),

  // pages : univers calmes
  galerie: mk({ top: '#030407', hor: '#14100b', low: '#040405', sunEl: 4, sunAz: 180, sunR: 0.09, moon: 1, corona: 0.8, stars: 0.5, amp: 0.9, inner: 5.2, drive: 1, lineP: 0.45, grid: 0.22, fogC: '#080604', fogD: 0.021, bloom: 0.6, key: 0.4, ink: 0 }),
  carte: mk({ top: '#02040a', hor: '#0a1420', low: '#020409', sunAz: 120, sunEl: 12, moon: 1, corona: 0.55, stars: 0.6, amp: 0, inner: 60, lineP: 0, grid: 0, fogC: '#03060b', fogD: 0.006, floorC: '#03050a', refl: 0.2, dust: 0.2, bloom: 0.8, vignette: 0.5 }),
  calme: mk({ top: '#020306', hor: '#160c06', sunEl: 9, sunR: 0.15, corona: 0.8, lineP: 0.4, grid: 0.25, fogC: '#080503', bloom: 0.7, dust: 0.4 }),
  or: mk({ top: '#050304', hor: '#3a1c07', sunEl: 6, sunR: 0.17, corona: 1.1, line: '#ffc36b', lineP: 0.7, grid: 0.4, fogC: '#120803', key: 1.2, bloom: 0.9 }),
};

const G = LOOKS.g;
Object.assign(LOOKS, {
  g_nuit: { ...G, hex: 0, vio: 0.95, ins: 0, day: 0.004, bloom: 0.55, exposure: 1.5 },
  g_travail: { ...G, hex: 1, vio: 0.7, ins: 1, day: 0.4, bloom: 0.38 },
  g_jour: { ...G, hex: 0.35, vio: 0.4, ins: 0, day: 1.5 },
  g_violet: { ...G, hex: 0.05, vio: 1.6, ins: 0, day: 0.02, bloom: 0.6 },
  g_sombre: { ...G, hex: 0.13, vio: 0.75, ins: 0, day: 0.012, bloom: 0.55, exposure: 1.75 },
});

const COLORS = ['top', 'hor', 'low', 'sunCol', 'aurA', 'aurB', 'nebCol', 'base', 'topC', 'line', 'fogC', 'floorC', 'ceilC', 'keyC', 'rimLC', 'rimRC', 'envFloor', 'dustC', 'streakC', 'streakC2', 'tunC', 'tunC2', 'wordC', 'wordC2'];
export const parse = (l) => {
  const o = { ...l };
  for (const k of COLORS) if (!(o[k] instanceof THREE.Color)) o[k] = new THREE.Color(o[k]);
  return o;
};
const parsed = {};
for (const k in LOOKS) parsed[k] = parse(LOOKS[k]);
export const look = (name) => parsed[name];
export const clone = (l) => {
  const o = { ...l };
  for (const k of COLORS) o[k] = l[k].clone();
  return o;
};
export function mix(a, b, t, out) {
  for (const k in a) {
    if (a[k] instanceof THREE.Color) out[k].copy(a[k]).lerp(b[k], t);
    else if (k === 'sunAz') {
      let d = ((b[k] - a[k] + 540) % 360) - 180;
      out[k] = a[k] + d * t;
    } else out[k] = a[k] + (b[k] - a[k]) * t;
  }
  return out;
}
