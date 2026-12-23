import { THREE } from './engine.js';
import vehicles from '../../../content/vehicles.js';
import { loadCarModel } from '../tour/car-model.js';
import { injectTubes } from './fx.js';
import { asset } from './asset.js';

export const MODEL_KB = { coupe: 5693, citadine: 3582, berline: 1842, break: 2530, suv: 1467, utilitaire: 3007 };

/* Paints of the workshop's cars. `white`: the car of the home film. */
export const PAINTS = {
  white: { color: '#eeeeea', metalness: 0.02, roughness: 0.24 },
  black: { color: '#08090b', metalness: 0.25, roughness: 0.3 },
  night: { color: '#0a1433', metalness: 0.5, roughness: 0.3 },
  grey: { color: '#50555c', metalness: 0.62, roughness: 0.32 },
  silver: { color: '#a9adb2', metalness: 0.7, roughness: 0.3 },
  red: { color: '#7c0a10', metalness: 0.35, roughness: 0.28 },
};

/** The added pieces of the coupé (SOLAR CAR markings, closed door bottoms, front plate), computed
 * beforehand from the car's real panels (docs/MONDE-3D.md). */
async function dressCoupe(car, cfg, aniso) {
  const T = new THREE.TextureLoader();
  const [meta, bin, t0, t1] = await Promise.all([
    fetch(asset('/monde/coupe.json')).then((r) => r.json()),
    fetch(asset('/monde/coupe.bin')).then((r) => r.arrayBuffer()),
    T.loadAsync(asset('/monde/marquage-0.webp')),
    T.loadAsync(asset('/monde/marquage-1.webp')),
  ]);
  const paint = car.paint[0];
  for (const n of ['Object_78', 'Object_62', 'Object_3']) {
    const o = car.group.getObjectByName(n);
    if (!o) continue;
    if (!o.geometry.attributes.carbonMask) o.geometry.setAttribute('carbonMask', new THREE.BufferAttribute(new Float32Array(o.geometry.attributes.position.count), 1));
    o.material = paint;
  }
  const hide = car.group.getObjectByName('Object_53');
  if (hide) hide.visible = false;
  const mats = [t0, t1].map((t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = aniso;
    return new THREE.MeshPhysicalMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, roughness: 0.42, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.0525, envMapIntensity: 1.1 });
  });
  car.livery = new THREE.Group();
  for (const p of meta.parts) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bin, p.p, p.n * 3), 3));
    g.setAttribute('normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Int8Array(bin, p.nn, p.n * 4), 4), 3, 0, true));
    g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(bin, p.uv, p.n * 2), 2, true));
    if (p.ix !== undefined) g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin, p.ix, p.ni), 1));
    if (p.kind === 'patch') {
      g.setAttribute('carbonMask', new THREE.BufferAttribute(new Float32Array(p.n), 1));
      car.group.add(new THREE.Mesh(g, paint));
    } else {
      const m = new THREE.Mesh(g, mats[p.tex]);
      m.renderOrder = 2;
      car.livery.add(m);
    }
  }
  car.group.add(car.livery);
  const rims = new Set();
  car.group.traverse((o) => {
    if (!o.isMesh || !(cfg.parts.rims || []).includes(o.name)) return;
    for (const m of [].concat(o.material)) {
      m.map = null;
      m.needsUpdate = true;
      rims.add(m);
    }
  });
  // black, or the colour of the wheels of the job the page tells about
  car.setRims = ({ color = '#17181a', metalness = 0.35, roughness = 0.42 } = {}) => rims.forEach((m) => (m.color?.set(color), Object.assign(m, { metalness, roughness })));
  car.setRims();
  const rear = car.group.getObjectByName('plate');
  if (rear && meta.plate) {
    const f = rear.clone();
    f.position.set(...meta.plate);
    f.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0));
    car.group.add(f);
  }
}

/* the height of the front plate's centre (metres): the show plate over the model's own */
const FRONT_PLATE = { citadine: { y: 0.405, scale: 1.04 }, berline: { y: 0.42 }, break: { y: 0.36 }, suv: { y: 0.56 }, utilitaire: { y: 0.52, scale: 1.2 } };

/** the SOLAR CAR plate at the front too: against the part that stands out the most there */
function frontPlate(car, { y, scale = 1 }) {
  const rear = car.group.getObjectByName('plate');
  if (!rear) return;
  car.group.updateMatrixWorld(true);
  const solid = [];
  car.group.traverse((o) => o.isMesh && o.visible && o.parent !== rear && !o.material?.transparent && solid.push(o));
  const ray = new THREE.Raycaster();
  const X = [];
  for (const z of [-0.2, -0.1, 0, 0.1, 0.2])
    for (const dy of [-0.035, 0.035]) {
      ray.set(new THREE.Vector3(car.box.max.x + 1, y + dy, z), new THREE.Vector3(-1, 0, 0));
      const h = ray.intersectObjects(solid, false)[0];
      if (h) X.push(h.point.x);
    }
  if (!X.length) return;
  const f = rear.clone();
  f.name = 'plate-front';
  f.position.set(Math.max(...X) + 0.008, y, 0);
  f.scale.setScalar(scale);
  f.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0));
  car.group.add(f);
}

/* the part of the ceiling in sight from the seats (metres, in the car): constellations, shooting stars */
const SKY = { x: [-0.08, -0.31], z: [-0.25, 0.16] };
/* a fibre seen from the seats: a sharp point and its halo */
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

/* the whole star in front of the lining: seen at a low angle, the lining would cut its halo */
const NEAR = ['gl_Position = projectionMatrix * mv;', `gl_Position = projectionMatrix * mv;
        vec4 q = projectionMatrix * vec4(mv.xyz * 0.92, 1.0);
        gl_Position.z = q.z / q.w * gl_Position.w;`];

/**
 * The starry sky of the coupé: the stars stay on the lining (none on the sun visors, the seats
 * or the pillars), so the number asked for is the number seen.
 */
function lining(car) {
  car.setSkyColors = () => {};
  car.group.traverse((o) => {
    if (o.name !== 'stars' || !o.isPoints) return;
    const A = o.geometry.attributes;
    const p = A.position;
    const top = {};
    const row = (i) => Math.round(p.getX(i) * 20);
    for (let i = 0; i < p.count; i++) top[row(i)] = Math.max(top[row(i)] ?? -9, p.getY(i));
    const keep = [];
    for (let i = 0; i < p.count; i++) if (p.getX(i) <= -0.05 && p.getY(i) >= top[row(i)] - 0.045) keep.push(i);
    for (const k of Object.keys(A)) {
      const n = A[k].itemSize;
      const from = A[k].array;
      const to = new Float32Array(keep.length * n);
      keep.forEach((i, j) => to.set(from.subarray(i * n, i * n + n), j * n));
      o.geometry.setAttribute(k, new THREE.BufferAttribute(to, n));
    }
    const U = o.material.uniforms;
    const look = (m) => Object.assign(m, { fragmentShader: STAR, vertexShader: m.vertexShader.replace(...NEAR) });
    look(o.material);
    U.uSize.value = 2.1;
    U.uBoost.value = 1.5;
    // a constellation: larger fibres, and the others a little lower so that it can be read
    const [constellation, shooting] = car.group.getObjectByName('starExtras')?.children || [];
    for (const [q, size, boost] of [[constellation, 1.45, 1.8], [shooting, 1.5, 1]]) {
      if (!q) continue;
      look(q.material);
      q.material.uniforms.uSize.value = size;
      q.material.uniforms.uBoost.value = boost;
    }
    const set = car.setStarlight;
    car.setStarlight = (opt) => {
      set(opt);
      U.uBoost.value = opt.constellation ? 0.8 : 1.5;
    };
    // the colours of the fibres: the usual whites, or those of the job the page tells about
    const own = o.geometry.attributes.aColor.array.slice();
    const c = new THREE.Color();
    car.setSkyColors = (list) => {
      const col = o.geometry.attributes.aColor;
      if (!list) col.array.set(own);
      else
        for (let i = 0; i < col.count; i++) {
          c.set(list[Math.floor(((i * 0.61803) % 1) * list.length)]);
          col.setXYZ(i, c.r, c.g, c.b);
        }
      col.needsUpdate = true;
    };
  });
}

/* The cars: loaded on demand, kept in memory, swapped by the light gate */
export class Cars {
  constructor(scene, quality, aniso) {
    this.quality = quality;
    this.aniso = aniso;
    this.cache = new Map();
    this.current = null;
    this.slot = new THREE.Group();
    this.slot.name = 'cars';
    scene.add(this.slot);
    // two permanent cutting planes: the gate (swap) and the roof (starlight seen from above)
    this.cutIn = new THREE.Plane(new THREE.Vector3(1, 0, 0), 100);
    this.cutOut = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 100);
    this.roof = new THREE.Plane(new THREE.Vector3(0, -1, 0), 100);
    this.active = [this.cutIn, this.roof];
    this.leaving = [this.cutOut, this.roof];
  }
  load(id, onProgress) {
    if (this.cache.has(id)) return this.cache.get(id);
    const job = (async () => {
      const base = vehicles[id].config;
      const cfg = { ...base, model: asset(base.model) };
      const car = await loadCarModel(cfg, { quality: this.quality, starCount: 1720, skyArea: SKY, onProgress: (e) => onProgress?.(e.loaded / (MODEL_KB[id] * 1024)) });
      lining(car);
      const mats = new Set();
      const drop = [];
      const each = (o, f) => [].concat(o.material).forEach((m) => m && f(m));
      const paint = new Set();
      car.group.traverse((o) => {
        if (o.isLight || o.isSprite || o.name === 'shadow') drop.push(o); // halos and shadow come from this world
        if (o.name === 'spill' || o.name === 'floorFx') o.layers.set(1);
        if (o.name === 'beam') drop.push(o);
        if (o.isMesh) each(o, (m) => m.userData?.uniforms?.uCarbonX && paint.add(m));
      });
      drop.forEach((o) => o.removeFromParent());
      car.paint = [...paint];
      car.paintU = car.paint[0]?.userData.uniforms;
      // the varnish's scratches also bend the reflections of the tubes (fx.js)
      for (const m of car.paint) m.defines = { ...m.defines, TILT: '' };
      car.stock = car.paint.map((m) => ({ color: m.color.clone(), metalness: m.metalness, roughness: m.roughness }));
      if (car.paintU) {
        car.paintU.uDullCoat.value = 0.0525;
        car.paintU.uGlint.value = 5;
      }
      if (id === 'coupe') await dressCoupe(car, cfg, this.aniso);
      else if (FRONT_PLATE[id]) frontPlate(car, FRONT_PLATE[id]);
      car.group.traverse((o) => {
        if (o.isMesh || o.isPoints) each(o, (m) => mats.add(m));
      });
      car.mats = [...mats];
      const glass = Object.values(car.materials.glass);
      for (const m of mats) {
        if (!m.isMeshStandardMaterial) continue;
        m.clippingPlanes = this.active;
        if (m.isMeshPhysicalMaterial && (m.clearcoat > 0.3 || m.transparent)) injectTubes(m, m.transparent && !m.map ? (glass.includes(m) ? 0.8 : 0.22) : 1);
        else if (!m.transparent) injectTubes(m, 1);
      }
      car.glassKeep = glass.map((m) => ({ m, env: m.envMapIntensity, spec: m.specularIntensity ?? 1, coat: m.clearcoat ?? 0 }));
      const sz = car.box.getSize(new THREE.Vector3());
      car.foot = [sz.x / 2 - 0.12, sz.z / 2 - 0.06];
      car.rearPts = sample(car, car.materials.glass.rear, 260);
      car.windPts = sample(car, car.materials.glass.wind, 200);
      car.id = id;
      car.credit = base.credit;
      car.setHeadlightClear(1);
      car.setHeadlights(0);
      car.setBrake(0);
      car.setPolish(-10, 1);
      return car;
    })();
    this.cache.set(id, job);
    job.catch(() => this.cache.delete(id));
    return job;
  }
  setPlanes(car, planes) {
    for (const m of car.mats) if (m.isMeshStandardMaterial) m.clippingPlanes = planes;
  }
  /** shows a car; with the gate, the old one goes on one side of the line, the new one comes on the other */
  put(car) {
    if (this.old) this.finish();
    if (this.current === car) return;
    this.old = this.current;
    this.current = car;
    this.slot.add(car.group);
    this.setPlanes(car, this.active);
    if (this.old) this.setPlanes(this.old, this.leaving);
  }
  /** x: the gate's place, from the rear (-3) to the nose (+3) */
  sweep(x) {
    this.cutIn.normal.set(-1, 0, 0);
    this.cutIn.constant = x;
    this.cutOut.normal.set(1, 0, 0);
    this.cutOut.constant = -x;
  }
  finish() {
    if (this.old) this.slot.remove(this.old.group);
    this.old = null;
    this.cutIn.normal.set(1, 0, 0);
    this.cutIn.constant = 100;
    this.cutOut.constant = 100;
  }
  setRoof(k) {
    if (k <= 0) {
      this.roof.normal.set(0, -1, 0);
      this.roof.constant = 100;
      return;
    }
    this.roof.normal.set(-0.42, -0.9, 0).normalize();
    this.roof.constant = THREE.MathUtils.lerp(2.3, -0.2, k);
  }
}

/** points spread over a real pane of the model, with the side it faces (the sun's rays hit them) */
function sample(car, mat, n) {
  const [a, b, c, e, f] = Array.from({ length: 5 }, () => new THREE.Vector3());
  const tris = [];
  let sum = 0;
  car.group.updateMatrixWorld(true);
  const mid = car.box.getCenter(new THREE.Vector3());
  car.group.traverse((o) => {
    if (!o.isMesh || o.material !== mat) return;
    const p = o.geometry.attributes.position;
    const ix = o.geometry.index;
    const N = ix ? ix.count : p.count;
    for (let i = 0; i < N; i += 3) {
      a.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(o.matrixWorld);
      b.fromBufferAttribute(p, ix ? ix.getX(i + 1) : i + 1).applyMatrix4(o.matrixWorld);
      c.fromBufferAttribute(p, ix ? ix.getX(i + 2) : i + 2).applyMatrix4(o.matrixWorld);
      const nn = e.subVectors(b, a).cross(f.subVectors(c, a));
      const area = nn.length() / 2;
      if (area < 1e-7) continue;
      const k = nn.clone().normalize();
      const m = a.clone().add(b).add(c).divideScalar(3);
      if (k.dot(m.clone().sub(mid)) < 0) k.negate();
      sum += area;
      tris.push({ m, k, s: sum });
    }
  });
  if (!tris.length) return [];
  return Array.from({ length: n }, (_, i) => {
    const r = ((i + 0.5) / n) * sum;
    let lo = 0;
    let hi = tris.length - 1;
    while (lo < hi) {
      const q = (lo + hi) >> 1;
      if (tris[q].s < r) lo = q + 1;
      else hi = q;
    }
    return { p: tris[lo].m, n: tris[lo].k };
  });
}
