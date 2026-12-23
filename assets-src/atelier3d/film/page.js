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
/* the whole star in front of the lining: seen at a low angle, the lining would cut its halo */
const NEAR = ['gl_Position = projectionMatrix * mv;', `gl_Position = projectionMatrix * mv;
        vec4 q = projectionMatrix * vec4(mv.xyz * 0.92, 1.0);
        gl_Position.z = q.z / q.w * gl_Position.w;`];
const SKY = { size: 2.3, boost: 1.5, dim: 0.84 };
const STAR = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main(){
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float halo = pow(max(0.0, 1.0 - d), 3.0);
    float core = smoothstep(0.4, 0.08, d);
    vec3 c = mix(vColor, vec3(max(vColor.r, max(vColor.g, vColor.b))), core * 0.35);
    gl_FragColor = vec4(c * (core * 1.7 + halo * 0.62) * vAlpha * 1.6, max(core, halo) * vAlpha);
  }`;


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
    const mesh = new THREE.Mesh(g, o.material); w.cars.slot.add(mesh); mesh.updateMatrixWorld(true);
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
    if (rear && best) { const f = rear.clone(); f.position.set(best.point.x + 0.02, 0.36, 0); f.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)); car.group.add(f); }
  }
  { // le ciel étoilé : une pointe nette et son halo, seulement sur la garniture, garniture plus sombre
    car.group.traverse((o) => {
      if (o.name !== 'stars' || !o.isPoints) return;
      const A = o.geometry.attributes, p = A.position, top = {}, row = (i) => Math.round(p.getX(i) * 20), keep = [];
      for (let i = 0; i < p.count; i++) top[row(i)] = Math.max(top[row(i)] ?? -9, p.getY(i));
      for (let i = 0; i < p.count; i++) if (p.getX(i) <= -0.05 && p.getY(i) >= top[row(i)] - 0.045) keep.push(i);
      for (const k of Object.keys(A)) { const n = A[k].itemSize, to = new Float32Array(keep.length * n); keep.forEach((i, j) => to.set(A[k].array.subarray(i * n, i * n + n), j * n)); o.geometry.setAttribute(k, new THREE.BufferAttribute(to, n)); }
      o.material.fragmentShader = STAR; o.material.vertexShader = o.material.vertexShader.replace(...NEAR); o.material.uniforms.uSize.value = SKY.size; o.material.uniforms.uBoost.value = SKY.boost;
      console.warn('étoiles', keep.length);
    });
    const set = car.setStars; car.setStars = (v) => set(v, SKY.dim);
  }
  car.setStarlight({ count: 1400, twinkle: true });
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
