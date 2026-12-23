import { THREE, Engine, TIERS } from './engine.js';
import { skyU, makeSkyMaterial, Env } from './atmos.js';
import { hexU, makeField, makeFloor } from './hexfield.js';
import { ceilU, gateU, makeCeiling, makeGate, makeTunnel, makeStreaks, makeDust, makeRain, makePhotons, makeWord } from './fx.js';
import { look, clone, mix } from './looks.js';
import { Cars } from './cars.js';
import { Garage, shopU } from './garage.js';

const V = THREE.Vector3;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const damp = (a, b, l, dt) => lerp(a, b, 1 - Math.exp(-l * dt));
export { clamp, lerp, ss, damp };

/** réglages de la voiture et des effets, tous amortis dans le temps */
export const FX0 = {
  rear: 0.72, front: 0.75, wind: 0.8, irid: 0, iridCol: null,
  smoke: 0, brake: 0, tail: 1, blink: 0,
  wash: 0, polishX: 10,
  wrap: 0, wrapX: 10, film: null, dechrome: 0,
  stars: 0, roof: 0, starCfg: null, drop: 0,
  clear: 1, head: 0, headSmoke: 0,
  photons: 0, rejV: 0.3, rejIR: 0, rejUV: 0,
  gate: 0, gateX: -9, gateC: '#ffb066',
  car: 1, spin: 0,
};
const FXN = ['rear', 'front', 'wind', 'irid', 'smoke', 'brake', 'tail', 'wash', 'wrap', 'wrapX', 'stars', 'roof', 'drop', 'clear', 'head', 'headSmoke', 'photons', 'rejV', 'rejIR', 'rejUV', 'gate', 'gateX', 'polishX'];

export class World {
  constructor(canvas, tier) {
    this.eng = new Engine(canvas, tier);
    const E = this.eng;
    const T = E.tier;
    this.time = 0;
    this.flow = 0;
    this.scene = E.scene;
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 40), makeSkyMaterial());
    this.sky.frustumCulled = false;
    this.sky.renderOrder = -10;
    this.scene.add(this.sky);
    this.field = makeField(T.field);
    this.floor = makeFloor(E);
    this.ceil = makeCeiling();
    this.ceil.position.y = ceilU.uCeilH.value;
    this.gate = makeGate();
    this.tunnel = makeTunnel();
    this.streaks = makeStreaks(T.streaks);
    this.dust = makeDust(T.dust);
    this.rain = makeRain(T.rain);
    this.photons = makePhotons(T.streaks);
    this.word = makeWord();
    this.word.visible = false;
    this.root = new THREE.Group(); // éléments des pages (galerie, carte, cartes 3D…)
    this.scene.add(this.field, this.floor, this.ceil, this.gate, this.tunnel, this.streaks, this.dust, this.rain, this.photons, this.word, this.root);
    this.sun = new THREE.DirectionalLight(0xffffff, 0);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x222222, 0);
    this.scene.add(this.sun, this.sun.target, this.hemi);
    this.env = new Env(E.renderer, T.envSize);
    this.cars = new Cars(this.scene, tier === 'ultra' || tier === 'high' ? 'high' : 'low');

    this.garage = new Garage(this);

    this.look = clone(look('avant'));
    this.lookT = clone(look('avant'));
    this.fx = { ...FX0 };
    this.fxT = { ...FX0 };
    this.cam = { p: new V(7.5, 0.9, 4), l: new V(0, 0.9, 0), fov: 34, roll: 0, ox: 0, oy: 0 };
    this.camT = { p: new V(7.5, 0.9, 4), l: new V(0, 0.9, 0), fov: 34, roll: 0, ox: 0, oy: 0, fixed: false };
    this.k = { cam: 4.5, look: 3.2, fx: 6 };
    this.pointer = { x: 0, y: 0, tx: 0, ty: 0, on: 0, world: new V(0, 0, 0) };
    this.warp = 0;
    this.flash = 0;
    this.fade = 0;
    this.pulseT = 9;
    this.pulseA = 0;
    this.shake = 0;
    this.sweeping = null;
    this.frame = 0;
    this.envDirty = 6;
    this.sunDir = new V();
    this.ray = new THREE.Raycaster();
    this.fogCar = 0;
    this.calm = false; // mouvement réduit
  }
  resize(w, h) {
    this.eng.resize(w, h);
    this.floor.material.uniforms.uRes.value.set(this.eng.pw, this.eng.ph);
    const asp = w / h;
    this.streaks.userData.u.uAsp.value = asp;
    this.photons.userData.u.uAsp.value = asp;
  }

  /** adapte un plan de caméra au format de l'écran (téléphone en hauteur, tablette, ordinateur) */
  fit(shot) {
    const a = this.eng.w / this.eng.h;
    const out = this.camT;
    out.p.copy(shot.p);
    out.l.copy(shot.l);
    let fov = shot.fov;
    const want = Math.tan((fov * Math.PI) / 360) * 1.6 * (shot.fill ?? 0.66);
    const have = Math.tan((fov * Math.PI) / 360) * a;
    if (have < want) {
      const max = shot.fixed ? 100 : Math.min(58, fov * 1.45);
      const need = (Math.atan(want / a) * 360) / Math.PI;
      const nf = Math.min(max, need);
      const m = Math.max(1, want / (Math.tan((nf * Math.PI) / 360) * a));
      fov = nf;
      if (!shot.fixed && m > 1) {
        const d = out.p.clone().sub(out.l);
        d.x *= m;
        d.z *= m;
        d.y *= 1 + (m - 1) * 0.6;
        out.p.copy(out.l).add(d);
      }
    }
    out.p.y = Math.max(0.16, out.p.y);
    if (this.garage.group.visible && !shot.fixed) {
      out.p.x = clamp(out.p.x, -8, 10.3);
      out.p.y = Math.min(2.75, out.p.y);
      if (out.p.x > 4.2) out.p.z = clamp(out.p.z, -2.95, 6.1); // devant : on reste entre les murs du hangar
    }
    out.fov = fov;
    out.roll = shot.roll || 0;
    const wide = a > 1.05;
    out.ox = wide ? shot.ox ?? 0 : 0;
    out.oy = wide ? shot.oy ?? 0 : shot.my ?? -0.17;
    return out;
  }
  /** place tout de suite la caméra (début, passage dans l'habitacle) */
  snap() {
    const { cam, camT } = this;
    cam.p.copy(camT.p);
    cam.l.copy(camT.l);
    for (const k of ['fov', 'roll', 'ox', 'oy']) cam[k] = camT[k];
  }
  pulse(a = 1) {
    this.pulseT = 0;
    this.pulseA = a;
  }

  async showCar(id, { sweep = true, onProgress } = {}) {
    this.wanted = id;
    const car = await this.cars.load(id, onProgress);
    if (this.wanted !== id) return car;
    if (this.cars.current === car) return car;
    const first = !this.cars.current;
    await this.eng.renderer.compileAsync?.(car.group, this.eng.camera, this.scene).catch(() => {});
    if (this.wanted !== id) return car;
    this.cars.put(car);
    this.aimed = null;
    this.applyFx(true);
    if (sweep && !first && !this.calm) {
      this.sweeping = { t: 0 };
      this.cars.sweep(-3.6);
    } else this.cars.finish();
    this.envDirty = 4;
    return car;
  }

  applyLook(L) {
    const s = skyU;
    s.uTop.value.copy(L.top);
    s.uHor.value.copy(L.hor);
    s.uLow.value.copy(L.low);
    s.uSunCol.value.copy(L.sunCol);
    const az = (L.sunAz * Math.PI) / 180;
    const el = (L.sunEl * Math.PI) / 180;
    this.sunDir.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
    s.uSunDir.value.copy(this.sunDir);
    s.uSunR.value = L.sunR;
    s.uSunP.value = L.sunP;
    s.uMoon.value = L.moon;
    s.uCorona.value = L.corona;
    s.uStars.value = L.stars;
    s.uAurora.value = L.aurora;
    s.uAurA.value.copy(L.aurA);
    s.uAurB.value.copy(L.aurB);
    s.uNeb.value = L.neb;
    s.uNebCol.value.copy(L.nebCol);
    s.uHaze.value = L.haze;
    const h = hexU;
    h.uAmp.value = L.amp;
    h.uInner.value = L.inner;
    h.uDrive.value = L.drive;
    h.uWave.value = this.calm ? 0 : L.wave;
    h.uBase.value.copy(L.base);
    h.uTopC.value.copy(L.topC);
    h.uLine.value.copy(L.line);
    h.uLineP.value = L.lineP;
    h.uGrid.value = L.grid;
    h.uFogD.value = L.fogD;
    h.uFogC.value.copy(L.fogC);
    h.uGap.value = L.gap;
    h.uGapD.value.set(Math.cos(az), Math.sin(az));
    const f = this.floor.material.uniforms;
    f.uFloorC.value.copy(L.floorC);
    f.uRefl.value = L.refl;
    f.uRough.value = L.rough;
    f.uWet.value = L.wet;
    f.uRain.value = L.rain;
    f.uSoft.value = L.soft;
    f.uGloss.value = L.gloss;
    ceilU.uCeilP.value = L.ceilP;
    ceilU.uCeilC.value.copy(L.ceilC);
    ceilU.uCeilX.value = L.ceilX;
    ceilU.uCeilV.value = L.ceilV;
    this.ceil.visible = L.ceilP * L.ceilV > 0.004;
    const e = this.env;
    e.key.uP.value = L.key * 5;
    e.key.uC.value.copy(L.keyC);
    e.rimL.uP.value = L.rimL * 7;
    e.rimL.uC.value.copy(L.rimLC);
    e.rimR.uP.value = L.rimR * 7;
    e.rimR.uC.value.copy(L.rimRC);
    e.u.uFloor.value.copy(L.envFloor);
    this.scene.environmentIntensity = L.envI;
    this.sun.position.copy(this.sunDir).multiplyScalar(20);
    this.sun.intensity = L.sunL * ss(-0.04, 0.05, this.sunDir.y) * (1 - 0.85 * ss(0.7, 1, L.moon));
    this.sun.color.copy(L.sunCol);
    this.hemi.intensity = L.hemi;
    this.hemi.color.copy(L.hor).lerp(L.keyC, 0.5);
    this.hemi.groundColor.copy(L.floorC);
    const set = (m, p, a, b) => {
      m.visible = p > 0.004;
      const u = m.userData.u;
      u.uP.value = p;
      if (a) u.uC.value.copy(a);
      if (b) u.uC2.value.copy(b);
    };
    set(this.dust, L.dust, L.dustC);
    set(this.streaks, L.streaks, L.streakC, L.streakC2);
    set(this.rain, L.rainP, null);
    set(this.tunnel, L.tunnel, L.tunC, L.tunC2);
    this.tunnel.userData.u.uOpen.value = L.open;
    // l'atelier réel ou le monde ouvert : jamais les deux
    const shop = L.shop > 0.5 && !!this.garage.floor;
    shopU.uShopOn.value = shop ? 1 : 0;
    shopU.uHex.value = shop ? L.hex : 0;
    shopU.uVio.value = shop ? L.vio : 0;
    shopU.uIns.value = shop ? L.ins : 0;
    shopU.uDay.value = shop ? L.day : 0;
    shopU.uT.value = this.time;
    this.garage.group.visible = shop;
    this.sky.visible = this.field.visible = this.floor.visible = !shop;
    this.env.shop(shop, this.garage.pano);
    if (shop) {
      this.ceil.visible = false;
      this.hemi.intensity = (L.hex * 1.5 + L.vio * 0.5 + L.ins * 1.3 + L.day * 0.25) * L.hemi;
      this.hemi.color.setRGB(0.93 * L.hex + 0.35 * L.vio + L.ins, 0.95 * L.hex + 0.12 * L.vio + L.ins, L.hex + L.vio + 0.96 * L.ins).multiplyScalar(1 / Math.max(0.2, L.hex + L.vio + L.ins));
      this.hemi.groundColor.setRGB(0.05, 0.035, 0.03);
      const g = this.garage.floorU;
      g.uFoot.value.copy(this.floor.material.uniforms.uFoot.value);
      g.uWet.value = L.wet;
      g.uRain.value = L.rain;
      const box = this.cars.current?.box;
      if (box) g.uTail.value.set(box.min.x + 0.15, 0.8, box.max.z * 0.72);
      g.uRed.value = this.fx.tail * 0.12 + this.fx.brake * 0.9;
      g.uBeam.value = this.fx.head;
    }
    const P = this.eng.post;
    P.bloom = L.bloom;
    P.exposure = L.exposure;
    P.vignette = L.vignette;
    P.sat = L.sat;
  }

  applyFx(force) {
    const c = this.cars.current;
    if (!c) return;
    const f = this.fx;
    const s = (this.last ||= {});
    const ch = (k, v) => {
      if (!force && s[k] === v) return false;
      s[k] = v;
      return true;
    };
    const r3 = (v) => Math.round(v * 1000) / 1000;
    if (ch('rear', r3(f.rear))) c.setRearVLT(f.rear);
    if (ch('front', r3(f.front))) c.setFrontVLT(f.front);
    if (ch('wind', `${r3(f.wind)}|${r3(f.irid)}|${f.iridCol}`)) c.setWindshield({ vlt: f.wind, irid: f.irid < 0.004 ? 0 : f.irid, colors: f.iridCol, film: f.iridFilm || [180, 400] });
    if (ch('smoke', r3(f.smoke))) c.setTailSmoke(f.smoke);
    if (ch('tail', r3(f.tail))) c.setTailOn(f.tail);
    if (ch('brake', r3(f.brake))) c.setBrake(f.brake);
    if (ch('wash', r3(f.wash) + '|' + (f.wash > 0 && f.wash < 6 ? this.frame : 0))) c.setDetailing(washAt(f.wash, this.time));
    if (ch('pol', r3(f.polishX))) c.setPolish(f.polishX, -1);
    if (ch('wrap', `${r3(f.wrap)}|${r3(f.wrapX)}|${f.film?.id}`)) c.setWrap({ amount: f.wrap, x: f.wrapX, film: f.film?.look });
    if (ch('stars', r3(f.stars))) c.setStars(f.stars);
    if (ch('starCfg', JSON.stringify(f.starCfg)) && f.starCfg) c.setStarlight(f.starCfg);
    if (ch('drop', r3(f.drop))) c.setWindowDrop('R', f.drop);
    if (ch('clear', r3(f.clear))) c.setHeadlightClear(f.clear);
    if (ch('head', r3(f.head))) c.setHeadlights(f.head);
    if (ch('headSmoke', r3(f.headSmoke))) c.setHeadSmoke(f.headSmoke);
    if (ch('roof', r3(f.roof))) this.cars.setRoof(f.roof);
    this.cars.slot.visible = f.car > 0.5;
    const ft = this.floor.material.uniforms.uFoot.value;
    ft.x = damp(ft.x, c.foot[0], 6, 0.016);
    ft.y = damp(ft.y, c.foot[1], 6, 0.016);
    ft.z = damp(ft.z, f.car > 0.5 ? 1 : 0, 6, 0.016);
  }

  update(dt) {
    dt = Math.min(dt, 0.05);
    this.frame++;
    const calm = this.calm ? 0.25 : 1;
    this.time += dt * calm;
    const { cam, camT } = this;
    // réglages, amortis
    mix(this.look, this.lookT, 1 - Math.exp(-this.k.look * dt), this.look);
    const kf = 1 - Math.exp(-this.k.fx * dt);
    for (const k of FXN) this.fx[k] = Math.abs(this.fx[k] - this.fxT[k]) < 1e-4 ? this.fxT[k] : lerp(this.fx[k], this.fxT[k], kf);
    for (const k of ['iridCol', 'iridFilm', 'film', 'starCfg', 'car']) this.fx[k] = this.fxT[k];
    if (this.fxT.wrapX <= -9) this.fx.wrapX = this.fxT.wrapX;
    if (this.fxT.polishX <= -9 || this.fxT.polishX >= 9) this.fx.polishX = this.fxT.polishX;
    // caméra : interpolation autour de la voiture (jamais à travers)
    const kc = 1 - Math.exp(-this.k.cam * dt);
    if (this.inside || camT.fixed) {
      cam.p.lerp(camT.p, kc);
    } else {
      const a0 = Math.atan2(cam.p.z, cam.p.x);
      const a1 = Math.atan2(camT.p.z, camT.p.x);
      const r0 = Math.hypot(cam.p.x, cam.p.z);
      const r1 = Math.hypot(camT.p.x, camT.p.z);
      let d = a1 - a0;
      d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2;
      const r = lerp(r0, r1, kc);
      const a = a0 + d * kc;
      cam.p.set(Math.cos(a) * r, lerp(cam.p.y, camT.p.y, kc), Math.sin(a) * r);
    }
    cam.l.lerp(camT.l, kc);
    for (const k of ['fov', 'roll', 'ox', 'oy']) cam[k] = lerp(cam[k], camT[k], kc);
    // pointeur : la caméra respire avec la souris ou l'inclinaison
    const P = this.pointer;
    P.x = damp(P.x, P.tx, 3.5, dt);
    P.y = damp(P.y, P.ty, 3.5, dt);
    const dist = cam.p.distanceTo(cam.l);
    const sway = this.inside ? 0.03 : 0.045 * dist;
    const dir = cam.l.clone().sub(cam.p).normalize();
    const right = new V().crossVectors(dir, new V(0, 1, 0)).normalize();
    const pos = cam.p.clone().addScaledVector(right, P.x * sway + Math.sin(this.time * 0.31) * 0.012 * dist * calm);
    pos.y = Math.max(0.14, pos.y - P.y * sway * 0.6 + Math.sin(this.time * 0.43) * 0.006 * dist * calm);
    this.eng.view(pos, cam.l, cam.fov + this.warp * 16, cam.roll + P.x * 0.006, cam.ox, cam.oy);

    // vitesse, défilement
    const L = this.look;
    this.flow += (L.speed + this.warp * 60) * dt * calm;
    hexU.uFlow.value = this.flow;
    this.tunnel.userData.u.uFlow.value = this.flow;
    this.streaks.userData.u.uFlow.value = this.flow * 2.2;
    this.streaks.userData.u.uSpeed.value = L.speed * 0.4 + this.warp * 14;
    this.dust.userData.u.uFlow.value = this.flow;
    this.dust.userData.u.uScale.value = this.eng.ph * 0.9;
    skyU.uTime.value = hexU.uTime.value = this.time;
    ceilU.uCeilT.value = gateU.uGateT.value = this.time;
    this.applyLook(L);
    this.warp = damp(this.warp, this.warpT || 0, 5, dt);
    if (this.warp > 0.02) {
      this.streaks.visible = true;
      this.streaks.userData.u.uP.value = Math.max(L.streaks, this.warp * 1.1);
    }

    // onde dans le sol
    this.pulseT += dt * 0.55;
    this.pulseA *= Math.exp(-dt * 0.9);
    hexU.uPulseT.value = this.pulseT;
    hexU.uPulseA.value = this.pulseT < 2 ? this.pulseA : 0;
    // point du sol sous le pointeur
    P.on = damp(P.on, P.want || 0, 4, dt);
    if (P.on > 0.01 && this.frame % 2 === 0) {
      this.ray.setFromCamera({ x: P.nx || 0, y: P.ny || 0 }, this.eng.camera);
      const o = this.ray.ray;
      if (o.direction.y < -0.02) {
        const t = -o.origin.y / o.direction.y;
        if (t < 60) P.world.lerp(new V(o.origin.x + o.direction.x * t, 0, o.origin.z + o.direction.z * t), 0.25);
      }
    }
    hexU.uPointer.value.set(P.world.x, P.on, P.world.z);

    // échange de voiture par le portique
    let gx = this.fx.gateX;
    let gp = this.fx.gate;
    gateU.uGateC.value.set(this.fxT.gateC);
    if (this.sweeping) {
      const s = this.sweeping;
      s.t += dt / 1.5;
      gx = lerp(-3.6, 3.6, ss(0, 1, s.t));
      gp = Math.max(gp, ss(0, 0.12, s.t) * (1 - ss(0.88, 1, s.t)));
      this.cars.sweep(gx);
      if (s.t >= 1) {
        this.sweeping = null;
        this.cars.finish();
      }
    }
    gateU.uGateX.value = gx;
    gateU.uGateP.value = gp;
    this.gate.visible = gp > 0.004;
    this.gate.position.x = gx;

    // photons
    const pu = this.photons.userData.u;
    const pOn = this.fx.photons;
    this.photons.visible = pOn > 0.01 && !!this.cars.current;
    pu.uP.value = pOn;
    pu.uS.value.copy(this.sunDir);
    pu.uRej.value.set(this.fx.rejV, this.fx.rejIR, this.fx.rejUV);
    const car = this.cars.current;
    if (this.photons.visible) {
      const key = car.id + '|' + (this.photonGlass || 'rear') + '|' + Math.round(L.sunAz) + '|' + Math.round(L.sunEl);
      if (this.aimed !== key && this.frame % 6 === 0) {
        this.aimed = key;
        this.photons.userData.aim(this.photonGlass === 'wind' ? car.windPts : car.glassPts, this.sunDir);
      }
    }
    this.applyFx();
    car?.update(this.time, this.eng.ph, this.eng.camera.fov);

    // grand mot
    const w = this.word.userData.u;
    w.uP.value = L.word;
    w.uC.value.copy(L.wordC);
    w.uC2.value.copy(L.wordC2);
    this.word.visible = L.word > 0.01;

    this.onUpdate?.(dt, this);

    // reflets de la carrosserie
    const every = this.eng.tier.envEvery;
    const u = shopU;
    const sig = u.uShopOn.value ? [u.uHex.value, u.uVio.value, u.uIns.value, u.uDay.value, Math.min(6, u.uIgn.value) / 6].map((v) => Math.round(v * 60)).join() : null;
    if (this.envDirty > 0 || (this.frame % every === 0 && sig !== this.envSig) || (sig === null && this.frame % every === 0)) {
      this.envSig = sig;
      this.scene.environment = this.env.update();
      this.envDirty--;
    }
    const post = this.eng.post;
    post.warp = this.warp;
    post.ca = L.ca + this.warp * 0.15;
    this.flash = damp(this.flash, 0, 3.4, dt);
    post.flash = this.flash;
    this.fade = damp(this.fade, this.fadeT || 0, 7, dt);
    post.fade = this.fade;
    this.floor.material.uniforms.uMirrorOn.value = this.eng.mirror && !this.eng.noMirror ? 1 : 0;
    const inShop = this.garage.group.visible;
    if (inShop) this.garage.frame(this.eng.camera);
    this.eng.render(this.time, inShop ? this.garage.floor : this.floor);
  }
}

/** les six étapes réelles du detailing, dans l'ordre : lavage, décontamination, polissage, céramique, finitions */
function washAt(k, time) {
  // k : 0 sale → 1 mousse → 2 rincée → 3 décontamination → 4 rincée → 5 polie → 6 protégée
  const o = { side: -9, flow: time };
  o.dirt = (1 - ss(0.9, 1.7, k)) * ss(0, 0.05, k);
  o.foam = ss(0.25, 0.9, k) * (1 - ss(1.15, 1.95, k));
  o.foamTop = lerp(1.7, 0.0, ss(1.1, 1.9, k));
  o.rinseY = k > 1.1 && k < 2.05 ? lerp(1.7, -0.1, ss(1.1, 1.95, k)) : 9;
  o.floorFoam = ss(0.5, 1, k) * (1 - ss(2, 2.6, k));
  o.iron = ss(2.15, 2.8, k) * (1 - ss(3.1, 3.8, k));
  o.floorIron = ss(2.6, 3, k) * (1 - ss(3.4, 4, k)) * 0.8;
  o.wet = ss(1, 1.4, k) * (1 - ss(4, 4.5, k)) * 0.9;
  o.floorWet = o.wet;
  o.ceramic = ss(5.05, 5.8, k);
  o.sweep = k > 5 && k < 6 ? k - 5 : 0;
  o.tyre = o.rims = ss(5.5, 6, k);
  return o;
}
export { THREE, TIERS, look, clone, mix, washAt };
