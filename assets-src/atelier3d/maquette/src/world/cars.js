import { THREE } from './engine.js';
import vehicles from '@site/content/vehicles.js';
import { loadCarModel } from '@site/src/js/tour/car-model.js';
import { injectCeil } from './fx.js';

const BODY = { coupe: 'coupe', citadine: 'citadine', berline: 'berline', break: 'break', suv: 'suv', utilitaire: 'utilitaire' };
export const MODEL_KB = { coupe: 5938, citadine: 3789, berline: 1946, break: 2662, suv: 1536, utilitaire: 3174 };

/* Les voitures : chargées à la demande, gardées en mémoire, échangées par le portique lumineux */
export class Cars {
  constructor(scene, quality) {
    this.scene = scene;
    this.quality = quality;
    this.cache = new Map();
    this.current = null;
    this.id = null;
    this.slot = new THREE.Group();
    scene.add(this.slot);
    // deux plans de coupe permanents : le portique (échange) et le toit (ciel étoilé)
    this.cutIn = new THREE.Plane(new THREE.Vector3(1, 0, 0), 100);
    this.cutOut = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 100);
    this.roof = new THREE.Plane(new THREE.Vector3(0, -1, 0), 100);
    this.active = [this.cutIn, this.roof];
    this.leaving = [this.cutOut, this.roof];
  }
  credit(id) {
    return vehicles[BODY[id] || id]?.config?.credit;
  }
  async load(id, onProgress) {
    if (this.cache.has(id)) return this.cache.get(id);
    const job = (async () => {
      const cfg = { ...vehicles[id].config };
      cfg.model = window.__glb ? cfg.model.replace(/^\//, '') : cfg.model.replace(/^.*\/([^/]+)\.glb.*$/, 'm/$1.bin');
      const car = await loadCarModel(cfg, { quality: this.quality, starCount: 1720, onProgress: (e) => onProgress?.(e.loaded, MODEL_KB[id] * 1024) });
      const lights = [];
      const mats = new Set();
      const hide = [];
      car.group.traverse((o) => {
        if (o.isLight) lights.push(o);
        if (o.name === 'spill' || o.name === 'floorFx' || o.name === 'beam') o.layers.set(1);
        if (o.isSprite || o.name === 'shadow') hide.push(o);
        if (o.isMesh || o.isPoints) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => mats.add(m));
      });
      lights.concat(hide).forEach((l) => l.removeFromParent()); // halos et ombre refaits dans ce monde
      const sz = car.box.getSize(new THREE.Vector3());
      car.foot = [sz.x / 2 - 0.12, sz.z / 2 - 0.06];
      car.mats = [...mats];
      for (const m of mats) {
        if (m.isMeshStandardMaterial) {
          m.clippingPlanes = this.active;
          if (m.isMeshPhysicalMaterial && (m.clearcoat > 0.3 || m.transparent)) injectCeil(m, m.transparent ? (Object.values(car.materials.glass).includes(m) ? 0.8 : 0.22) : 1);
          else if (!m.transparent) injectCeil(m, 1, true);
        }
      }
      // points d'impact sur les vitres arrière (réels, pris sur les triangles du modèle)
      car.glassPts = this.sample(car, car.materials.glass.rear, 260);
      car.windPts = this.sample(car, car.materials.glass.wind, 200);
      car.id = id;
      car.setHeadlightClear(1);
      car.setHeadlights(0.0);
      car.setBrake(0);
      car.setPolish(-10, 1);
      return car;
    })();
    this.cache.set(id, job);
    job.catch(() => this.cache.delete(id));
    return job;
  }
  sample(car, mat, n) {
    const out = [];
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), e = new THREE.Vector3(), f = new THREE.Vector3();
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
    if (!tris.length) return out;
    for (let i = 0; i < n; i++) {
      const r = ((i + 0.5) / n) * sum;
      let lo = 0, hi = tris.length - 1;
      while (lo < hi) {
        const q = (lo + hi) >> 1;
        if (tris[q].s < r) lo = q + 1;
        else hi = q;
      }
      out.push({ p: tris[lo].m, n: tris[lo].k });
    }
    return out;
  }
  setPlanes(car, planes) {
    for (const m of car.mats) if (m.isMeshStandardMaterial) m.clippingPlanes = planes;
  }
  /** affiche une voiture ; avec portique : l'ancienne s'efface derrière la ligne, la nouvelle apparaît */
  put(car) {
    if (this.old) this.finish();
    if (this.current === car) return;
    this.old = this.current;
    this.current = car;
    this.id = car.id;
    this.slot.add(car.group);
    this.setPlanes(car, this.active);
    if (this.old) this.setPlanes(this.old, this.leaving);
  }
  /** x : position du portique, de l'arrière (-3) vers l'avant (+3) */
  sweep(x) {
    // la nouvelle voiture existe derrière la ligne, l'ancienne devant
    this.cutIn.normal.set(-1, 0, 0);
    this.cutIn.constant = x;
    this.cutOut.normal.set(1, 0, 0);
    this.cutOut.constant = -x;
  }
  finish() {
    if (this.old) this.slot.remove(this.old.group);
    this.old = null;
    this.cutIn.constant = 100;
    this.cutOut.constant = 100;
  }
  setRoof(k) {
    // plan incliné qui efface le toit d'avant en arrière
    if (k <= 0) return this.roof.normal.set(0, -1, 0), (this.roof.constant = 100);
    this.roof.normal.set(-0.42, -0.9, 0).normalize();
    this.roof.constant = THREE.MathUtils.lerp(2.3, -0.2, k);
  }
}
