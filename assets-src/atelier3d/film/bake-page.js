import { World, THREE, look, clone, FX0, washAt } from '../maquette/src/world/world.js';
import { injectCeil } from '../maquette/src/world/fx.js';
import { shopU } from '../maquette/src/world/garage.js';
import { TIERS } from '../maquette/src/world/engine.js';
import { createPath, createEffects } from '@site/src/js/tour/flight.js';
import { track } from '@site/src/js/tour/math.js';
import { drawPlate, loadEmblem } from '@site/src/js/plate-art.js';
import { addLivery } from '@site/scripts/film/livery.js';
import vehicles from '@site/content/vehicles.js';
import * as TL from './timeline.js';
window.__glb = true;
const q = new URLSearchParams(location.search);
Object.assign(TIERS.ultra, { dpr: 1, msaa: 4, mirror: 0.75, envEvery: 1, envSize: 192, bloom: 6, dust: 900 });
const cv = document.querySelector('canvas');
const w = new World(cv, 'ultra');
w.eng.fixed = true;
w.calm = true;
// blanc de la carrosserie : la lumière diffuse reste presque neutre, le violet vient des reflets
const apply = w.applyLook.bind(w), WHITE = new THREE.Color(1, 1, 1);
w.applyLook = (L) => { apply(L); w.hemi.color.lerp(WHITE, 0.72 - 0.5 * (w.insideCar || 0)); w.hemi.intensity *= 1.28 - 0.28 * (w.insideCar || 0); };
const cfg = vehicles.coupe.config;
let paintU = null;
const init = (async () => {
  w.resize(innerWidth, innerHeight);
  await w.garage.load();
  await w.showCar('coupe', { sweep: false });
  const car = w.cars.current;
  car.setPaint('#eeeeea');
  car.group.traverse((o) => {
    if (o.name === 'Object_53' || o.name === 'beam') o.visible = false;
    if (!o.isMesh) return;
    for (const m of [].concat(o.material)) if (m?.userData?.uniforms?.uCarbonX) { m.metalness = 0.02; m.roughness = 0.24; paintU ||= m.userData.uniforms; }
  });
  paintU.uSwirl.value = 0; paintU.uDullCoat.value = 0.75;
  // jantes noir satiné
  car.group.traverse((o) => {
    if (!o.isMesh || !(cfg.parts.rims || []).includes(o.name)) return;
    for (const m of [].concat(o.material)) { m.color?.set('#17181a'); m.map = null; m.metalness = 0.35; m.roughness = 0.42; m.needsUpdate = true; }
  });
  const body = [];
  car.group.traverse((o) => o.isMesh && cfg.paint.materials.includes(o.name) && body.push(o));
  const lv = await addLivery(w.cars.slot, car.group, body, { fontUrl: '/node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2', anisotropy: 8 });
  lv.group.traverse((o) => o.isMesh && injectCeil(o.material, 1));
  // fond de porte : le lettrage d'usine comble des découpes de la tôle ; en 4K, un filet noir passait
  // dans les joints. Une peau peinte, 4 mm derrière la porte, les ferme.
  for (const [name, side] of [['Object_78', 1], ['Object_62', -1]]) {
    const o = car.group.getObjectByName(name); if (!o) continue;
    car.group.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(o), sd = Math.sign((bb.min.z + bb.max.z) / 2) || side;
    const x0 = bb.min.x - 0.14, x1 = bb.max.x + 0.05, y0 = bb.min.y - 0.02, y1 = bb.max.y + 0.02, nx = 60, ny = 14;
    const ray = new THREE.Raycaster(), pts = [], hits = [...body, o];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      ray.set(new THREE.Vector3(x0 + ((x1 - x0) * i) / nx, y0 + ((y1 - y0) * j) / ny, sd * 3), new THREE.Vector3(0, 0, -sd));
      const h = ray.intersectObjects(hits, false)[0]; pts.push(h && Math.abs(h.point.z) > 0.6 ? h.point.z : null);
    }
    const ok = pts.filter((v) => v !== null).sort((m, n) => m - n), med = ok[ok.length >> 1];
    const g = new THREE.PlaneGeometry(1, 1, nx, ny), P = g.attributes.position;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const k = j * (nx + 1) + i; let z = 9;
      for (let b = -2; b <= 2; b++) for (let c = -2; c <= 2; c++) { const v = pts[(j + b) * (nx + 1) + i + c]; if (j + b >= 0 && j + b <= ny && i + c >= 0 && i + c <= nx && v !== null && v !== undefined && Math.abs(v) > Math.abs(med) - 0.05 && Math.abs(v) < Math.abs(med) + 0.16) z = Math.min(z, Math.abs(v)); }
      P.setXYZ(k, x0 + ((x1 - x0) * i) / nx, y0 + ((y1 - y0) * j) / ny, sd * ((z > 8 ? Math.abs(med) - 0.03 : z) - 0.007));
    }
    g.computeVertexNormals(); if (g.attributes.normal.getZ(0) * sd < 0) { const id = g.index; for (let i = 0; i < id.count; i += 3) { const t0 = id.getX(i); id.setX(i, id.getX(i + 1)); id.setX(i + 1, t0); } g.computeVertexNormals(); }
    g.setAttribute('carbonMask', new THREE.BufferAttribute(new Float32Array(P.count), 1));
    const mesh = new THREE.Mesh(g, o.material); mesh.name = 'patch'; w.cars.slot.add(mesh); mesh.updateMatrixWorld(true);
    const inv = w.cars.slot.matrixWorld.clone().invert(); g.applyMatrix4(inv);
    console.warn('fond de porte', name, sd, ok.length, med?.toFixed(3), bb.min.toArray().map((v) => v.toFixed(2)).join(), bb.max.toArray().map((v) => v.toFixed(2)).join());
  }
  { // la plaque SOLAR CAR 37 aussi à l'avant, comme dans le film actuel
    const ray = new THREE.Raycaster(new THREE.Vector3(4, 0.36, 0), new THREE.Vector3(-1, 0, 0));
    const ms = []; car.group.traverse((o) => o.isMesh && o.visible && !o.material?.transparent && ms.push(o));
    car.group.updateMatrixWorld(true);
    let best = null; for (const y of [0.3, 0.33, 0.36, 0.39, 0.42]) { ray.ray.origin.y = y; const h = ray.intersectObjects(ms, false)[0]; if (h && (!best || h.point.x > best.point.x)) best = h; }
    console.warn('plaque avant', best?.point.toArray().map((v) => v.toFixed(3)).join());
    const rear = car.group.getObjectByName('plate');
    if (rear && best) { const f = rear.clone(); f.name = 'plateFront'; f.position.set(best.point.x + 0.02, 0.36, 0); f.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)); car.group.add(f); }
  }
  window.__bake = { lv, slot: w.cars.slot, car };
  car.setStarlight({ count: 1100, twinkle: true });
  w.lookT = clone(look('g')); w.look = clone(look('g'));
  Object.assign(w.lookT, { dust: 0.1, ca: 0.0015, sat: 1.04, vignette: 0.32 });
  Object.assign(w.fxT, FX0); w.fx = { ...w.fxT };
  for (let i = 0; i < 40; i++) w.applyFx();
  return car;
})();
const eff = createEffects(TL.fx);
const cam = {};
let paths = {};
const pathOf = (keys) => ({ p: createPath(keys), ox: track(keys.map((k) => [k.t, k.ox || 0])), oy: track(keys.map((k) => [k.t, k.oy || 0])) });
window.renderFrame = async (t, o = {}) => {
  const car = await init;
  const tall = innerHeight > innerWidth;
  const P = (paths[tall] ||= pathOf(tall ? TL.tall : TL.wide));
  P.p.sample(t, cam);
  if (o.cam) { cam.pos.set(...o.cam.slice(0, 3)); cam.look.set(...o.cam.slice(3, 6)); cam.fov = o.cam[6]; cam.roll = 0; }
  const e = { ...eff(t), ...(o.fx || {}) };
  const sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const inside = sm(35.5, 36.9, t) * (1 - sm(41.6, 42.7, t));
  for (const L of [w.look, w.lookT]) Object.assign(L, { hex: e.hex, vio: e.vio, ins: e.ins, day: e.day, exposure: e.exposure, bloom: e.bloom, wet: 0, dust: 0.1, ca: 0, sat: 1.05, vignette: 0.3, envI: 1.35 - 0.8 * inside, hemi: e.hemi }, o.look || {});
  shopU.uIgn.value = e.ign;
  w.inside = true; w.insideCar = inside;
  for (const f of [w.fx, w.fxT]) Object.assign(f, { wash: 0, polishX: 10, rear: e.rear, smoke: e.tailSmoke, tail: e.tail, brake: e.brake, drop: e.drop, stars: e.stars, clear: e.headClear, head: e.headlights });
  for (const c of [w.cam, w.camT]) { c.p.copy(cam.pos); c.l.copy(cam.look); c.fov = cam.fov; c.roll = (cam.roll || 0) * 0.35; c.ox = o.ox ?? P.ox(t); c.oy = P.oy(t); c.fixed = true; }
  // lavage et polissage : posés à la main, la boucle du monde ne les touche pas
  w.last ||= {};
  w.last.wash = '0|0'; w.last.pol = 10;
  const pol = t > 6 && t < 12.5;
  car.setDetailing({ dirt: 0.75 * e.dull, side: -9, ceramic: 1 - 0.6 * e.dull, tyre: 0.5, rims: 0.5 });
  paintU.uDullCoat.value = 0.0525 + 0.7 * e.dull;
  car.setPolish(pol ? e.polishX : -10, 1);
  car.setCarbon(e.carbonX <= 0.905 ? -10 : e.carbonX);
  for (const m of Object.values(car.materials.glass)) { if (!m?.isMaterial) continue; m.userData.v0 ??= [m.envMapIntensity, m.specularIntensity ?? 1, m.clearcoat ?? 0]; const g = 1 - 0.94 * inside; m.envMapIntensity = m.userData.v0[0] * g; m.specularIntensity = m.userData.v0[1] * g; m.clearcoat = m.userData.v0[2] * g; }
  w.time = t + 3;
  w.envDirty = 2;
  w.update(0);
  return w.eng.renderer.info.render.calls;
};
window.frameData = (q2 = 0.95) => cv.toDataURL('image/jpeg', q2);
window.still = async (t, o) => { await window.renderFrame(t, o); await window.renderFrame(t, o); return window.frameData(0.93); };
window.frame = async (t) => { await window.renderFrame(t); return window.frameData(0.96); };
init.then(() => (window.ready = true), (e) => console.error('init', e.stack));

window.bake = async () => {
  await init; const { lv, slot, car } = window.__bake; const out = { plate: null, parts: [] }; const chunks = [];
  let off = 0; const push = (arr) => { const u = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength); const at = off; chunks.push(u); off += u.byteLength; const pad = (4 - (off % 4)) % 4; if (pad) { chunks.push(new Uint8Array(pad)); off += pad; } return at; };
  const add = (mesh, kind, tex) => { mesh.updateMatrixWorld(true); let g = mesh.geometry.clone(); g.applyMatrix4(mesh.matrixWorld); const n = g.attributes.position.count; if (!n) return;
    const p = new Float32Array(g.attributes.position.array); const nn = new Int8Array(n * 4); const uv = new Uint16Array(n * 2);
    for (let i = 0; i < n; i++) { for (let a = 0; a < 3; a++) nn[i * 4 + a] = Math.round(Math.max(-1, Math.min(1, g.attributes.normal.array[i * 3 + a])) * 127); if (g.attributes.uv) for (let a = 0; a < 2; a++) uv[i * 2 + a] = Math.round(Math.max(0, Math.min(1, g.attributes.uv.array[i * 2 + a])) * 65535); }
    const o = { kind, tex, n, p: push(p), nn: push(nn), uv: push(uv) }; if (g.index) { const ix = new Uint16Array(g.index.array); o.ix = push(ix); o.ni = ix.length; } out.parts.push(o); };
  const texs = []; lv.group.children.forEach((d) => { let i = texs.indexOf(d.material.map); if (i < 0) i = texs.push(d.material.map) - 1; add(d, 'livery', i); });
  slot.traverse((o) => { if (o.name === 'patch') add(o, 'patch'); });
  const f = car.group.getObjectByName('plateFront'); if (f) out.plate = f.position.toArray();
  const buf = new Uint8Array(off); let k = 0; for (const c of chunks) { buf.set(c, k); k += c.byteLength; }
  let b = ''; for (let i = 0; i < buf.length; i += 8192) b += String.fromCharCode(...buf.subarray(i, i + 8192));
  return { meta: out, bin: btoa(b), tex: texs.map((t) => t.image.toDataURL('image/webp', 0.92)), size: texs.map((t) => [t.image.width, t.image.height]) };
};
