import { THREE, Engine } from './engine.js';
import { Workshop, shopU } from './workshop.js';
import { Env } from './env.js';
import { LIGHTS, KEYS } from './lights.js';
import { gateU, lampU, makeGate, makeDust, makeRays } from './fx.js';
import { Cars, PAINTS } from './cars.js';
import { asset } from './asset.js';
import { makeFoam } from './foam.js';

const V = THREE.Vector3;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const r3 = (v) => Math.round(v * 1000) / 1000;

/** what the car shows, eased in time (each scene asks for its own values) */
export const FX = {
  rear: 0.72, front: 0.75, wind: 0.8, irid: 0,
  smoke: 0, brake: 0, tail: 1, head: 0, headSmoke: 0, clear: 1,
  wash: 0, washIn: 0, line: -10, dull: 0, swirl: 0, ceramic: 0.7, shine: 0.5, beads: 0,
  carbon: -10, stars: 0, roof: 0, drop: 0, livery: 1,
  rays: 0, rejV: 0, rejIR: 0, rejUV: 0,
  gate: 0, gateX: -9, lamp: 0, car: 1, wet: 0,
  goldRear: 0, goldFront: 0, goldWind: 0,
};
const GOLD = [['goldRear', ['rear']], ['goldFront', ['frontL', 'frontR']], ['goldWind', ['wind']]];
// positions along the car: never eased from "nowhere" (±10), they would cross the whole room
const JUMP = { line: 9, carbon: 9, gateX: 8 };

/** a value that follows its target like a camera on a dolly: starts softly, settles softly */
class Spring {
  constructor(x) {
    this.x = x;
    this.v = 0;
    this.t = x;
  }
  step(w, dt) {
    const f = 1 + 2 * dt * w;
    const a = dt * w * w;
    const d = 1 / (f + dt * a);
    const x = (f * this.x + dt * this.v + dt * a * this.t) * d;
    this.v = (this.v + a * (this.t - this.x)) * d;
    this.x = x;
  }
  set(x) {
    this.x = this.t = x;
    this.v = 0;
  }
}

/** the six real steps of a detailing, in order: 0 dirty, 1 foam, 2 rinsed, 3 decontamination,
 * 4 rinsed, 5 polished, 6 protected */
export function washAt(k, time) {
  const o = { side: -9, flow: time };
  o.dirt = (1 - ss(0.9, 1.7, k)) * ss(0, 0.02, k);
  o.foam = 0; // the paint's own foam: replaced by the thick coat of foam.js
  o.laid = ss(0.12, 0.95, k);
  o.foamTop = k > 1.1 ? lerp(1.75, -0.4, ss(1.1, 1.95, k)) : 9;
  o.rinseY = k > 1.1 && k < 2.05 ? lerp(1.7, -0.1, ss(1.1, 1.95, k)) : 9;
  o.suds = ss(0.45, 1, k) * (1 - ss(1.9, 2.7, k));
  o.iron = ss(2.15, 2.8, k) * (1 - ss(3.1, 3.8, k));
  o.wet = ss(1, 1.4, k) * (1 - ss(4, 4.5, k)) * 0.9;
  o.floor = ss(0.6, 1.3, k) * (1 - ss(4.2, 5, k)); // the floor under water
  o.ceramic = ss(5.05, 5.8, k);
  o.sweep = k > 5 && k < 6 ? k - 5 : 0;
  o.tyre = o.rims = ss(5.5, 6, k);
  return o;
}

export class World {
  constructor(canvas, tier, over) {
    this.eng = new Engine(canvas, tier, over);
    const E = this.eng;
    const T = E.tier;
    this.scene = E.scene;
    this.time = 0;
    this.frame = 0;
    this.env = new Env(E.renderer, T.envSize);
    this.shop = new Workshop(this);
    this.gate = makeGate();
    this.dust = makeDust(T.dust);
    this.rays = makeRays(Math.min(110, T.dust));
    this.root = new THREE.Group(); // what a page adds to the room (photos, the light map)
    this.root.name = 'page';
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x222222, 0);
    this.scene.add(this.gate, this.dust, this.rays, this.root, this.hemi);
    this.gate.visible = this.rays.visible = false;
    this.cars = new Cars(this.scene, tier === 'ultra' || tier === 'high' ? 'high' : 'low', Math.min(8, E.renderer.capabilities.getMaxAnisotropy()));
    this.light = { ...LIGHTS.eteint };
    this.lightT = { ...LIGHTS.atelier };
    this.fx = { ...FX };
    this.fxT = { ...FX };
    this.opt = { colors: null, film: [180, 400], stars: null, starMix: null, gateC: '#ffc27a', raysOn: 'rear' };
    // camera: angle around the car, distance, height, target, lens, place in the picture
    this.c = Object.fromEntries(['a', 'r', 'y', 'x', 'z', 'lx', 'ly', 'lz', 'fov', 'ox', 'oy', 'roll'].map((k) => [k, new Spring(0)]));
    this.pace = { cam: 3.1, light: 3, fx: 5 };
    this.inside = 0; // the camera is in the cabin
    this.water = 0; // on the floor, while the car is washed
    this.dullK = 1; // the state of the varnish, back after the washing
    this.pointer = { x: new Spring(0), y: new Spring(0), nx: 0, ny: 0 };
    this.orbit = { a: new Spring(0), y: new Spring(0) };
    this.sway = 1;
    this.tweens = new Map();
    this.fade = new Spring(1); // 1: black
    this.warp = 0;
    this.envDirty = 3;
    this.sun = new V(0.62, 0.6, 0.5).normalize();
    this.lampP = new V(1, 2, 2.4);
    this.lampT = new V(1, 2, 2.4);
    this.ray = new THREE.Raycaster();
    this.calm = false; // reduced motion asked by the visitor
    this.rested = 0;
    this.last = {};
    this.place([6.5, 1.2, 2.6], [0, 1, 0], 40);
    this.snap();
  }
  async load(quality = 'hd') {
    await this.shop.load(asset(`/monde/${quality}/`));
    this.envDirty = 3;
  }
  resize(w, h) {
    this.eng.resize(w, h);
    this.rays.userData.u.uAsp.value = w / h;
    this.wake();
  }
  wake() {
    this.rested = 0;
  }

  // ------------------------------------------------------------ camera
  /** where the camera must go: position, target, lens (vertical angle of the 16:9 or 9:16 picture) */
  place(p, l, fov, { ox = 0, oy = 0, roll = 0, inside = 0 } = {}) {
    const c = this.c;
    const a = Math.atan2(p[2], p[0]);
    // the shorter way around the car
    c.a.t = a + Math.round((c.a.x - a) / (Math.PI * 2)) * Math.PI * 2;
    c.r.t = Math.hypot(p[0], p[2]);
    c.x.t = p[0];
    c.z.t = p[2];
    c.y.t = p[1];
    [c.lx.t, c.ly.t, c.lz.t] = l;
    c.fov.t = fov;
    c.ox.t = ox;
    c.oy.t = oy;
    c.roll.t = roll;
    this.insideT = inside;
  }
  snap() {
    for (const s of Object.values(this.c)) s.set(s.t);
    this.inside = this.insideT || 0;
    this.wake();
  }

  // ------------------------------------------------------------ cars and paint
  async showCar(id, { gate = true, onProgress } = {}) {
    this.wanted = id;
    const car = await this.cars.load(id, onProgress);
    if (this.wanted !== id || this.cars.current === car) return car;
    const first = !this.cars.current;
    try {
      await this.eng.renderer.compileAsync(car.group, this.eng.camera, this.scene);
    } catch { /* compiled at the first picture instead */ }
    if (this.wanted !== id) return car;
    this.cars.put(car);
    this.aimed = null;
    this.last = {};
    this.applyFx(true);
    if (gate && !first && !this.calm) {
      this.cars.sweep(-3.6);
      this.tween('swap', 0, 1, 1.5, (k) => {
        const x = lerp(-3.6, 3.6, ss(0, 1, k));
        this.cars.sweep(x);
        this.swapX = x;
        this.swapP = ss(0, 0.12, k) * (1 - ss(0.88, 1, k));
        if (k >= 1) this.cars.finish();
      });
    } else this.cars.finish();
    this.foot = this.foot || [...car.foot];
    this.wake();
    return car;
  }
  /**
   * The colour of the body: a name of PAINTS, 'stock' (the model's own) or a film's look
   * { color, metalness, roughness, coat, coatRough }. It is laid along the car like a film.
   */
  paint(look, { sweep = true, key } = {}) {
    const id = key || (typeof look === 'string' ? look : JSON.stringify(look));
    this.wantPaint = { look, id };
    const car = this.cars.current;
    if (!car || car.paintId === id) return;
    const full = (l) => {
      const o = typeof l === 'string' ? PAINTS[l] || car.stock[0] : l;
      return { color: new THREE.Color(o.color), metalness: o.metalness ?? 0, roughness: o.roughness ?? 0.4, coat: o.coat ?? 1, coatRough: o.coatRough ?? 0.03 };
    };
    const to = full(look);
    const commit = (l) => {
      car.paint.forEach((m, i) => {
        // the model's own colours can differ from panel to panel
        m.color.copy(look === 'stock' ? car.stock[i].color : l.color);
        m.metalness = l.metalness;
        m.roughness = l.roughness;
        m.clearcoat = l.coat;
        m.clearcoatRoughness = Math.max(0.0525, l.coatRough);
      });
      car.setWrap({ amount: 0, x: -10 });
      car.setRims?.(look?.rims);
      this.wake();
    };
    // a change asked while the previous one is still being laid: that one is finished first
    if (car.laying) commit(car.laying);
    car.paintId = id;
    if (!sweep || this.calm) {
      this.tweens.delete('paint');
      car.laying = null;
      commit(to);
      return;
    }
    car.laying = to;
    const [x0, x1] = [car.box.min.x - 0.1, car.box.max.x + 0.1];
    this.tween('paint', 0, 1, 1.25, (k) => {
      car.setWrap({ amount: 1, x: lerp(x0, x1, ss(0, 1, k)), film: { color: to.color, roughness: to.roughness, metalness: to.metalness, coat: to.coat, coatRough: to.coatRough } });
      if (k >= 1) {
        commit(to);
        car.laying = null;
      }
    });
  }

  // ------------------------------------------------------------ time
  tween(name, from, to, dur, f, delay = 0) {
    this.tweens.set(name, { t: -delay, from, to, dur, f });
    f(from);
    this.wake();
  }
  /** the tubes light up one after the other, from the back of the room */
  ignite(dur = 1.5) {
    if (this.calm) return (shopU.uIgn.value = 9.6);
    this.tween('ignite', 0, 1, dur, (k) => (shopU.uIgn.value = lerp(0, 9.6, k)));
  }
  /** a cut: the picture goes dark, `f` changes the shot, the light comes back */
  cut(f) {
    if (this.calm) return f();
    this.tween('cut', 0, 1, 0.62, (k) => {
      const t = this.tweens.get('cut');
      this.fadeNow = k < 0.45 ? ss(0, 0.42, k) : 1 - ss(0.5, 1, k);
      if (k >= 0.45 && t && !t.done) {
        t.done = true;
        f();
      }
      if (k >= 1) this.fadeNow = 0;
    });
  }

  applyLight(L) {
    const u = shopU;
    u.uShopOn.value = 1;
    u.uHex.value = L.hex;
    u.uVio.value = L.vio;
    u.uIns.value = L.ins;
    u.uDay.value = L.day;
    u.uT.value = this.time;
    this.scene.environmentIntensity = L.envI;
    const h = this.hemi;
    const n = clamp((L.neutral - 0.22) / 0.5);
    h.intensity = (L.hex * 1.5 * Math.min(1, u.uIgn.value / 6) + L.vio * 0.5 + L.ins * 1.3 + L.day * 0.25) * L.hemi * (1 + 0.28 * n);
    h.color.setRGB(0.93 * L.hex + 0.35 * L.vio + L.ins, 0.95 * L.hex + 0.12 * L.vio + L.ins, L.hex + L.vio + 0.96 * L.ins).multiplyScalar(1 / Math.max(0.2, L.hex + L.vio + L.ins));
    h.color.lerp(WHITE, L.neutral);
    h.groundColor.setRGB(0.05, 0.035, 0.03);
    const g = this.shop.floorU;
    if (g) {
      const f = this.fx;
      g.uWet.value = Math.max(L.wet, f.wet, this.water);
      g.uRain.value = L.rain;
      if (this.foot) g.uFoot.value.set(this.foot[0], this.foot[1], f.car);
      const box = this.cars.current?.box;
      if (box) g.uTail.value.set(box.min.x + 0.15, 0.8, box.max.z * 0.72);
      g.uRed.value = (f.tail * 0.12 + f.brake * 0.9) * (1 - 0.7 * f.smoke) * f.car;
      g.uBeam.value = f.head * f.car;
    }
    this.dust.visible = L.dust > 0.004;
    this.dust.userData.u.uP.value = L.dust;
    const P = this.eng.post;
    for (const k of ['bloom', 'exposure', 'vignette', 'sat', 'ca']) P[k] = L[k];
  }

  applyFx(force) {
    const c = this.cars.current;
    if (!c) return;
    const f = this.fx;
    const s = this.last;
    const ch = (k, v) => {
      if (!force && s[k] === v) return false;
      s[k] = v;
      return true;
    };
    if (ch('rear', r3(f.rear))) c.setRearVLT(f.rear);
    if (ch('front', r3(f.front))) c.setFrontVLT(f.front);
    if (ch('wind', `${r3(f.wind)}|${r3(f.irid)}|${this.opt.colors}|${this.opt.film}`)) c.setWindshield({ vlt: f.wind, irid: f.irid < 0.004 ? 0 : f.irid, colors: this.opt.colors, film: this.opt.film });
    if (ch('smoke', r3(f.smoke))) c.setTailSmoke(f.smoke);
    if (ch('tail', r3(f.tail))) c.setTailOn(f.tail);
    if (ch('brake', r3(f.brake))) c.setBrake(f.brake);
    const w = f.wash;
    const g = f.washIn; // how much of the washing shows
    const washing = w > 0.001 && g > 0.001;
    const flowing = washing && w < 4.4;
    if (ch('wash', `${r3(w)}|${r3(g)}|${flowing ? this.frame : 0}|${r3(f.dull)}|${r3(f.ceramic)}|${r3(f.shine)}`)) {
      const still = { dirt: 0.75 * f.dull * (1 - f.swirl), side: -9, ceramic: f.ceramic * (1 - 0.6 * f.dull), tyre: f.shine, rims: f.shine };
      const o = washing ? washAt(w, this.time) : still;
      this.water = washing ? o.floor * g : 0;
      if (washing) {
        for (const k of ['iron', 'wet', 'sweep', 'suds']) o[k] *= g;
        for (const k of ['dirt', 'ceramic', 'tyre', 'rims']) o[k] = lerp(still[k], o[k], g);
        if (c.paintU) c.foam ??= makeFoam(c, this.cars.active);
      }
      c.setDetailing(o);
      c.foam?.set(washing ? { amount: g, laid: o.laid, top: o.foamTop, suds: o.suds, purple: ss(2.3, 2.9, w), flow: this.time } : {});
    }
    if (c.paintU && ch('line', `${r3(f.line)}|${r3(w)}|${r3(g)}|${r3(this.dullK)}|${r3(f.swirl)}|${r3(f.dull)}`)) {
      // before the polishing: dull and scratched (dull: how much; swirl: circles in the varnish)
      const line = washing ? (w < 4.08 ? 10 : w > 4.97 ? -10 : lerp(2.6, -2.6, ss(4.08, 4.97, w))) : f.line;
      c.setPolish(line, 1);
      c.paintU.uSwirl.value = washing ? 1 : f.swirl;
      c.paintU.uDullK.value = washing ? g : this.dullK;
      c.paintU.uDullCoat.value = 0.0525 + (washing ? 0.1 : 0.7 * f.dull * (1 - 0.8 * f.swirl));
    }
    if (c.paintU && ch('beads', r3(f.beads))) c.paintU.uBeads.value = f.beads;
    if (ch('carbon', r3(f.carbon))) c.setCarbon(f.carbon);
    if (ch('stars', r3(f.stars))) c.setStars(f.stars, 0.84);
    if (this.opt.stars && ch('starCfg', JSON.stringify(this.opt.stars))) c.setStarlight(this.opt.stars);
    if (ch('starMix', String(this.opt.starMix || ''))) c.setSkyColors(this.opt.starMix);
    if (ch('drop', r3(f.drop))) c.setWindowDrop('R', f.drop);
    if (ch('clear', r3(f.clear))) c.setHeadlightClear(f.clear);
    if (ch('head', r3(f.head))) c.setHeadlights(f.head);
    if (ch('headSmoke', r3(f.headSmoke))) c.setHeadSmoke(f.headSmoke);
    if (ch('roof', r3(f.roof))) this.cars.setRoof(f.roof);
    if (c.livery && ch('livery', r3(f.livery))) {
      c.livery.visible = f.livery > 0.01;
      c.livery.children.forEach((m) => (m.material.opacity = f.livery));
    }
    // in the cabin, the windows no longer mirror the room
    if (ch('inside', this.inside)) for (const g of c.glassKeep) {
      const k = 1 - 0.94 * this.inside;
      g.m.envMapIntensity = g.env * k;
      g.m.specularIntensity = g.spec * k;
      g.m.clearcoat = g.coat * k;
    }
    // the windows a price or a paragraph speaks of, lit in gold
    for (const [k, list] of GOLD) if (ch(k, r3(f[k]))) for (const g of list) c.materials.glass[g]?.emissive?.setRGB(1, 0.62, 0.2).multiplyScalar(0.3 * f[k]);
    this.cars.slot.visible = f.car > 0.5;
  }

  // ------------------------------------------------------------ one picture
  /** moves everything forward by `dt` seconds; true while something still changes */
  step(dt) {
    dt = Math.min(dt, 0.05);
    this.frame++;
    this.time += dt * (this.calm ? 0.25 : 1);
    let busy = 0;
    const near = (a, b, e) => Math.abs(a - b) < e;
    for (const [name, t] of this.tweens) {
      t.t += dt;
      const k = clamp(t.t / t.dur);
      if (t.t >= 0) t.f(lerp(t.from, t.to, k));
      if (k >= 1) this.tweens.delete(name);
      busy = 1;
    }
    const kl = 1 - Math.exp(-this.pace.light * dt);
    for (const k of KEYS) {
      const a = this.light[k];
      const b = this.lightT[k];
      if (a === b) continue;
      this.light[k] = near(a, b, 0.0015) ? b : lerp(a, b, kl);
      busy = 1;
    }
    const kf = 1 - Math.exp(-this.pace.fx * dt);
    for (const k in this.fx) {
      const a = this.fx[k];
      const b = this.fxT[k];
      if (a === b) continue;
      const j = JUMP[k];
      if (k === 'wash' || k === 'washIn') continue; // below
      this.fx[k] = near(a, b, 0.0008) || (j && (Math.abs(a) >= j || Math.abs(b) >= j)) ? b : lerp(a, b, k === 'line' || k === 'carbon' ? Math.min(1, kf * 2) : kf);
      busy = 1;
    }
    if (this.washing(dt)) busy = 1;
    const car = this.cars.current;
    if (car && this.foot) for (let i = 0; i < 2; i++) this.foot[i] = near(this.foot[i], car.foot[i], 0.002) ? car.foot[i] : lerp(this.foot[i], car.foot[i], kl);

    // camera
    const w = this.calm ? 9 : this.pace.cam;
    for (const [k, s] of Object.entries(this.c)) {
      if (near(s.x, s.t, 1e-4) && Math.abs(s.v) < 1e-4) {
        if (s.x !== s.t) s.set(s.t);
        continue;
      }
      s.step(k === 'ox' || k === 'oy' ? w * 1.2 : w, dt);
      busy = 1;
    }
    const P = this.pointer;
    const O = this.orbit;
    for (const s of [P.x, P.y, O.a, O.y]) {
      if (near(s.x, s.t, 2e-4) && Math.abs(s.v) < 2e-4) {
        if (s.x !== s.t) s.set(s.t);
        continue;
      }
      s.step(s === O.a || s === O.y ? 7 : 5, dt);
      busy = 1;
    }
    this.aim();
    if (this.fx.lamp > 0.004) {
      const d = this.lampP.distanceTo(this.lampT);
      if (d > 0.002) {
        this.lampP.lerp(this.lampT, 1 - Math.exp(-9 * dt));
        busy = 1;
      }
    }
    // things that keep moving by themselves
    if (this.fx.rays > 0.01 || (this.fx.stars > 0.05 && this.inside) || (this.fx.washIn > 0 && this.fx.wash > 0.02 && this.fx.wash < 4.4) || this.hold) busy = 1;
    if (this.onStep?.(dt, this)) busy = 1;
    return !!busy;
  }

  /**
   * The stages of the washing. A step to the next one is played (the foam is laid, rinsed…); a long
   * way, or coming to the washing and leaving it, is a short dissolve: they never run backwards.
   */
  washing(dt) {
    const f = this.fx;
    const to = this.fxT.wash;
    const played = this.tweens.has('wash');
    const way = Math.abs(to - f.wash);
    if (this.dullK < 1) this.dullK = Math.min(1, this.dullK + dt / 0.4);
    if (!played && (to <= 0.001 || (f.wash > 0.001 && way > 2.2))) {
      if (f.washIn > 0) f.washIn = Math.max(0, f.washIn - dt / 0.28);
      if (f.washIn > 0) return true;
      if (f.wash === 0 && to <= 0.001) return this.dullK < 1;
      f.wash = to > 0.001 ? Math.max(0.05, to - 0.9) : 0;
      this.dullK = 0;
      return true;
    }
    let busy = this.dullK < 1;
    if (f.washIn < 1) {
      if (!played && f.washIn === 0) f.wash = Math.max(0.05, to - 0.9); // comes in with the step under way
      f.washIn = Math.min(1, f.washIn + dt / 0.35);
      busy = true;
    }
    if (!played && f.wash !== to) {
      const most = dt * Math.max(1.1, (way - 0.6) * 5);
      f.wash = way <= most ? to : f.wash + Math.sign(to - f.wash) * most;
      busy = true;
    }
    return busy;
  }

  /** the foam and its shaders, ready before the visitor starts the washing (drawn once, in a few pixels) */
  prepareWash() {
    const c = this.cars.current;
    if (!c?.paintU || c.foam) return;
    c.foam = makeFoam(c, this.cars.active);
    const r = this.eng.renderer;
    const t = this.eng.target(8, 8, { depthBuffer: true });
    c.foam.warm(true);
    r.setRenderTarget(t);
    r.render(this.scene, this.eng.camera);
    r.setRenderTarget(null);
    c.foam.warm(false);
    t.dispose();
  }

  aim() {
    const c = this.c;
    const P = this.pointer;
    const O = this.orbit;
    const pos = new V();
    const look = new V(c.lx.x, c.ly.x, c.lz.x);
    if (this.inside) pos.set(c.x.x, c.y.x, c.z.x);
    else {
      const a = c.a.x + O.a.x;
      pos.set(Math.cos(a) * c.r.x, c.y.x + O.y.x, Math.sin(a) * c.r.x);
      // between the walls (in front of the car, the door is wide open)
      const side = lerp(2.9, 5.6, ss(4.6, 7, pos.x));
      pos.z = clamp(pos.z, -side, side);
      pos.y = clamp(pos.y, 0.16, 2.8);
    }
    const dist = pos.distanceTo(look);
    const dir = look.clone().sub(pos).normalize();
    const right = new V().crossVectors(dir, UP).normalize();
    const k = (this.inside ? 0.05 : 0.055 * dist) * this.sway;
    pos.addScaledVector(right, P.x.x * k);
    pos.y = Math.max(0.14, pos.y - P.y.x * k * 0.6);
    this.eng.view(pos, look, c.fov.x + this.warp * 10, c.roll.x + P.x.x * 0.005 * this.sway, c.ox.x, c.oy.x);
  }

  draw(rest = false) {
    const E = this.eng;
    this.applyLight(this.light);
    this.applyFx();
    const f = this.fx;
    E.begin(rest);
    E.camera.updateMatrixWorld();
    this.dust.userData.u.uTime.value = this.time;
    this.dust.userData.u.uScale.value = E.ph * 0.9;
    // the gate
    const gp = Math.max(f.gate, this.tweens.has('swap') ? this.swapP || 0 : 0);
    const gx = this.tweens.has('swap') ? this.swapX : f.gateX;
    gateU.uGateC.value.set(this.opt.gateC);
    gateU.uGateX.value = gx;
    gateU.uGateP.value = gp;
    gateU.uGateT.value = this.time;
    this.gate.visible = gp > 0.004;
    this.gate.position.x = gx;
    // the lamp held by the visitor
    lampU.uLampI.value = f.lamp;
    lampU.uLampP.value.copy(this.lampP);
    // the sun's rays
    const car = this.cars.current;
    this.rays.visible = f.rays > 0.01 && !!car;
    if (this.rays.visible) {
      const u = this.rays.userData.u;
      u.uP.value = f.rays;
      u.uTime.value = this.time;
      u.uS.value.copy(this.sun);
      u.uRej.value.set(f.rejV, f.rejIR, f.rejUV);
      const key = `${car.id}|${this.opt.raysOn}`;
      if (this.aimed !== key) {
        this.aimed = key;
        this.rays.userData.aim(this.opt.raysOn === 'wind' ? car.windPts : car.rearPts, this.sun);
      }
    }
    car?.update(this.time, E.ph, E.camera.fov);
    // what the car reflects follows the lights
    const u = shopU;
    const sig = [u.uHex.value, u.uVio.value, u.uIns.value, u.uDay.value, Math.min(6, u.uIgn.value) / 6].map((v) => Math.round(v * 50)).join();
    if (this.envDirty > 0 || (sig !== this.envSig && this.frame % E.tier.envEvery === 0) || (rest && sig !== this.envSig)) {
      this.envSig = sig;
      this.scene.environment = this.env.update();
      if (this.envDirty > 0) this.envDirty--;
    }
    const p = E.post;
    p.warp = this.warp;
    p.fade = clamp(Math.max(this.fade.x, this.fadeNow || 0));
    this.shop.frame(E.camera);
    E.draw(this.time, this.shop.floor);
  }

  /** the pointer over the page (-1…1): the camera leans, the lamp follows */
  point(nx, ny) {
    this.pointer.nx = nx;
    this.pointer.ny = ny;
    this.pointer.x.t = this.calm ? 0 : nx;
    this.pointer.y.t = this.calm ? 0 : ny;
    this.ray.setFromCamera({ x: nx, y: -ny }, this.eng.camera);
    const o = this.ray.ray;
    const d = Math.max(0.6, o.origin.distanceTo(new V(0, 0.8, 0)) * 0.62);
    this.lampT.copy(o.origin).addScaledVector(o.direction, d);
    this.lampT.y = clamp(this.lampT.y + 0.35, 0.5, 2.75);
    this.wake();
  }
}
const UP = new V(0, 1, 0);
const WHITE = new THREE.Color(1, 1, 1);
export { THREE, LIGHTS, PAINTS, shopU };
