/*
 * The director: which scene behind which part of the page, the camera that travels with the
 * scroll, the pointer, the lights the visitor switches, and when to draw. One world for the whole
 * visit: going from page to page only changes the list of parts (router.js).
 */
import { World, LIGHTS, FX, clamp, lerp, ss, shopU } from './world.js';
import { SHOTS } from './shots.js';
import { SCENES, pageOf } from './scenes.js';
import { filmLook, washRun } from './looks.js';
import { pickTier } from './engine.js';

const html = document.documentElement;
const D2R = Math.PI / 180;
const INTERACTIVE = 'a, button, input, label, select, textarea, summary, iframe, video, [contenteditable], .glass, .hud, .site-header, .site-footer, .console, .sim__panel, .tsim__panel, .ba, .flow, dialog';

export class Director {
  constructor(root) {
    this.root = root;
    this.canvas = root.querySelector('canvas');
    this.S = { zone: 'rear' };
    this.lights = null; // the circuits chosen by the visitor: { hex, vio, ins, day }
    this.stations = [];
    this.page = pageOf(location.pathname);
    this.ready = false;
    this.running = false;
    this.loop = this.loop.bind(this);
  }

  async start() {
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tier = pickTier();
    html.classList.toggle('monde-lite', tier === 'lite');
    this.world = new World(this.canvas, tier, window.__monde || {});
    const w = this.world;
    w.calm = this.calm;
    w.onWake = () => this.wake();
    w.wake = () => {
      w.rested = 0;
      this.wake();
    };
    this.size();
    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.stop();
      html.classList.remove('monde-live');
    });
    // a phone takes the graphics back when the page waits behind another one, then returns them:
    // the renderer sends everything again with the next picture
    this.canvas.addEventListener('webglcontextrestored', () => {
      if (!this.ready) return;
      w.envDirty = 12;
      w.snap();
      w.step(0.016);
      w.draw(false);
      requestAnimationFrame(() => {
        html.classList.add('monde-live');
        w.wake();
      });
    });
    await w.load(tier === 'ultra' || tier === 'high' ? 'hd' : 'sd');
    this.listen();
    this.collect();
    this.pick(true);
    const s = this.active?.scene || SCENES['g/front'];
    await w.showCar(this.carOf(s), { gate: false });
    this.apply(true);
    w.snap();
    Object.assign(w.light, w.lightT);
    Object.assign(w.fx, w.fxT);
    shopU.uIgn.value = 9.6;
    w.fade.set(0);
    if (this.washes()) w.prepareWash();
    w.step(0.016);
    w.draw(false);
    this.ready = true;
    // the live picture takes the place of the still one, framed exactly like it
    requestAnimationFrame(() => {
      html.classList.add('monde-live');
      this.enter(this.active, true);
      this.wake();
      dispatchEvent(new CustomEvent('monde:pret'));
    });
    return this;
  }

  size() {
    const box = this.root.getBoundingClientRect();
    const w = Math.round(box.width) || innerWidth;
    const h = Math.round(box.height) || innerHeight;
    if (this.vw === w && this.vh === h) return;
    this.vw = w;
    this.vh = h;
    this.tall = h > w;
    this.world.resize(w, h);
  }

  // ------------------------------------------------------------ the parts of the page
  collect() {
    this.stations = [...document.querySelectorAll('main [data-scene]')]
      .filter((el) => SCENES[el.dataset.scene])
      .map((el) => ({ el, name: el.dataset.scene, scene: SCENES[el.dataset.scene] }));
    this.measure();
    this.rail?.();
    if (this.ready && this.washes()) setTimeout(() => this.world.prepareWash(), 2600); // once the camera has arrived
  }
  /** does the page wash a car */
  washes() {
    return this.stations.some((s) => /^(wash|cera\/steps)/.test(s.name));
  }
  measure() {
    for (const s of this.stations) {
      const r = s.el.getBoundingClientRect();
      s.top = r.top + scrollY;
      s.bottom = r.bottom + scrollY;
    }
    this.filmEnd = null;
    const film = document.querySelector('[data-film].is-live');
    if (film) {
      const r = film.getBoundingClientRect();
      this.filmEnd = r.bottom + scrollY - innerHeight;
    }
  }
  /** the visitor leaves for another page: the camera is on its way before the text arrives */
  leave(path) {
    this.page = pageOf(path);
    this.S = { zone: 'rear' };
    this.peeked = this.page.hero || (path === '/' ? 'home/live' : 'g/front');
    if (this.visiting) this.visit(false);
    this.apply();
  }
  /** the page has changed (router.js): new parts, the camera flies to the first one */
  setPage(path) {
    this.page = pageOf(path);
    this.S = { zone: 'rear' };
    this.active = null;
    this.peeked = null;
    this.collect();
    this.pick(true);
  }

  /** the part in the middle of the screen */
  pick(force) {
    if (this.gone) return;
    const mid = scrollY + innerHeight * 0.5;
    let best = null;
    let d = Infinity;
    for (const s of this.stations) {
      const e = mid < s.top ? s.top - mid : mid > s.bottom ? mid - s.bottom : 0;
      if (e < d) (d = e), (best = s);
      if (!e) break;
    }
    if (!best) return;
    best.k = clamp((mid - s0(best)) / Math.max(1, s1(best) - s0(best)));
    const changed = this.active !== best;
    this.active = best;
    if (changed) {
      this.S.hoverTint = undefined;
      html.dataset.side = best.el.dataset.side || 'left';
      html.dataset.scene = best.name;
      html.dataset.at = best.el.hasAttribute('data-hero') ? 'hero' : best.el.hasAttribute('data-wide') ? 'wide' : best.el.dataset.side || 'left';
      if (this.ready) this.enter(best, force);
      this.onStation?.(best);
    }
    this.wake();
  }

  // ------------------------------------------------------------ what the scene asks for
  carOf(scene) {
    if (this.S.car) return this.S.car;
    return scene.car || this.page.car || 'coupe';
  }
  paintOf(scene, k) {
    if (scene.film) return scene.film(k);
    if (this.S.film) return this.S.film;
    // (a job's or a guide's page keeps its own colour through the scenes)
    return (this.page.own && this.page.paint) || scene.paint || this.page.paint || 'white';
  }
  scene() {
    const of = (name) => ({ scene: SCENES[name], k: 0.5, name });
    if (this.peeked) return of(this.peeked);
    return this.S.choice && this.active?.scene.choice ? of(this.S.choice) : this.active;
  }
  /** the service pointed at in the home page's list (null: the part's own view) */
  choose(name) {
    if (this.S.choice === name) return;
    this.S.choice = name && SCENES[name] ? name : null;
    this.S.p = this.calm ? 1 : 0;
    if (!this.active?.scene.choice) return;
    this.apply();
    // what the service does, played once on the car
    if (!this.calm) this.world.tween('choice', 0, 1, 3.4, (v) => {
      this.S.p = v;
      this.apply();
    });
  }
  /** the camera of a scene at `k`: its place, moved a little around the car as the page scrolls */
  shot(scene, k) {
    const name = typeof scene.shot === 'function' ? scene.shot(this.S) : scene.shot;
    const s = SHOTS[name] || SHOTS.front;
    const v = this.tall ? s.t : s.w;
    const q = this.calm || scene.choice ? 0 : k - 0.5;
    const a = (s.d?.[0] || 0) * q * D2R * (this.tall ? 0.7 : 1);
    const [c, n] = [Math.cos(a), Math.sin(a)];
    const r = 1 + ((s.d?.[2] || 0) * q) / Math.max(1, Math.hypot(v.p[0], v.p[2]));
    const p = [(v.p[0] * c - v.p[2] * n) * r, v.p[1] + (s.d?.[1] || 0) * q, (v.p[0] * n + v.p[2] * c) * r];
    // a narrow window (a tablet, a small laptop) keeps the subject in the free half
    const asp = this.vw / this.vh;
    // (the header's text is wider than a sheet: the car stands a little further away)
    const more = this.active?.el.hasAttribute('data-hero') ? 1.28 : 1;
    const ox = this.tall ? v.ox || 0 : (v.ox || 0) * more * clamp((asp - 1) / 0.6, 0, 1);
    return { p, l: v.l, fov: v.fov, ox, oy: v.oy || 0, inside: s.inside || 0, name };
  }
  apply(first) {
    const st = this.scene();
    if (!st || !this.world || this.gone) return;
    const w = this.world;
    const { scene } = st;
    const k = st.k ?? 0;
    // camera
    const sh = this.visiting ? this.visitShot() : this.shot(scene, k);
    const setCam = () => w.place(sh.p, sh.l, sh.fov, sh);
    if ((w.insideT || 0) !== sh.inside && !first && !this.calm) {
      // into or out of the cabin: a cut, the light goes down and comes back
      if (this.cutting !== sh.inside) {
        this.cutting = sh.inside;
        w.cut(() => {
          this.cutting = null;
          const now = this.visiting ? this.visitShot() : this.shot(this.scene().scene, this.scene().k ?? 0);
          w.place(now.p, now.l, now.fov, now);
          w.snap();
          Object.assign(w.light, w.lightT);
          Object.assign(w.fx, w.fxT);
        });
      }
    } else if (this.cutting === null || this.cutting === undefined) setCam();
    // lights: the scene's, or the circuits the visitor switched on
    // (the visitor walks alone in the workshop: its everyday lights, the cabin's once aboard)
    const seated = this.visiting && this.v.inside;
    const L = { ...LIGHTS[seated ? 'habitacle' : this.visiting ? 'atelier' : scene.light || 'atelier'] };
    if (this.lights) {
      const u = this.lights;
      const n = u.hex + u.vio + u.ins + u.day;
      Object.assign(L, { hex: u.hex, vio: u.vio * 1.05, ins: u.ins, day: u.day * 1.2, exposure: n > 1 ? 1.2 : u.hex || u.ins ? 1.3 : n ? 1.6 : 1.4, hemi: sh.inside ? 1.2 : 0.78 });
    }
    // under the finger of a phone the text comes over the picture: a little calmer
    Object.assign(w.lightT, L);
    // the car
    const S = this.S;
    Object.assign(w.fxT, FX, scene.fx?.(k, S) || {});
    w.fxT.washIn = w.fxT.wash > 0.001 ? 1 : 0;
    if (this.visiting) Object.assign(w.fxT, { stars: seated ? 1 : w.fxT.stars, head: Math.max(w.fxT.head, seated ? 0 : 0.3) });
    const paint = this.paintOf(scene, k);
    const look = typeof paint === 'string' ? filmLook(paint) : paint;
    w.fxT.livery = paint === 'white' ? 1 : 0;
    const id = this.carOf(scene);
    if (this.ready && w.wanted !== id) {
      html.classList.add('monde-car-loading');
      w.showCar(id)
        .then(() => w.paint(filmLook(this.paintOf(this.scene().scene, this.scene().k ?? 0)) || 'stock', { sweep: false }))
        .catch((e) => console.warn('[monde] voiture', e))
        .finally(() => html.classList.remove('monde-car-loading'));
    } else w.paint(look, { sweep: !first, key: typeof paint === 'string' ? paint : paint.id });
    // starlight, iridescent film
    const O = w.opt;
    const sky = scene.stars ? { twinkle: true, ...scene.stars(k) } : S.stars || { count: 1000, twinkle: true };
    if (JSON.stringify(sky) !== JSON.stringify(O.stars)) O.stars = sky;
    O.starMix = this.page.sky || null;
    const wind = scene.irid ? this.iridList?.[scene.irid(k)] : S.irid || this.iridList?.[0];
    if (wind) {
      O.colors = wind.colors;
      O.film = wind.film;
    }
    O.raysOn = 'rear';
    w.wake();
  }
  /** what happens once when a scene arrives */
  enter(st, first) {
    const w = this.world;
    if (!st || !w || this.calm) return this.apply(first);
    const kind = st.scene.enter;
    this.apply(first);
    if (first && kind && !this.S.touched) {
      const S = this.S;
      if (kind === 'tint') {
        // the windows take their film
        S.tint = 70;
        this.apply();
        this.later(900, () => this.emit('tint', 5));
      } else if (kind === 'head') {
        S.clear = 0;
        this.apply();
        this.later(700, () => w.tween('clear', 0, 100, 2.2, (v) => this.emit('clear', Math.round(v * 100) / 100, true)));
      } else if (kind === 'tail') {
        S.smoke = 0;
        this.apply();
        this.later(800, () => this.emit('smoke', 0.5));
      } else if (kind === 'wind') {
        w.fx.irid = 0;
      } else if (kind === 'stars') {
        w.fx.stars = 0;
      }
    }
  }
  later(ms, f) {
    const p = this.page;
    setTimeout(() => this.page === p && !this.S.touched && f(), ms);
  }
  /** a value of the console, changed by the page itself (the console shows it) */
  emit(key, value, quiet) {
    this.S[key] = value;
    this.onState?.(key, value, quiet);
    this.apply();
  }
  /** a value changed by the visitor */
  set(key, value) {
    this.S.touched = true;
    this.world?.tweens.delete('clear');
    this.world?.tweens.delete('wash');
    if (this.S[key] === value) return;
    this.S[key] = value;
    this.apply();
  }
  /** plays the six steps of a detailing one after the other */
  playWash(onStage) {
    if (!this.ready) return;
    this.S.touched = true;
    washRun(this, onStage);
  }
  /** shows a scene of another part or page behind the menu, the list of services… (null: back) */
  peek(name) {
    if (this.peeked === name) return;
    this.peeked = name && SCENES[name] ? name : null;
    this.apply();
  }

  // ------------------------------------------------------------ the visit: the workshop alone
  visitShot() {
    const v = this.v;
    if (v.inside) {
      const s = SHOTS.sky;
      const c = this.tall ? s.t : s.w;
      const a = v.a;
      const p = [-0.45, 0.98, 0.02];
      return { p, l: [p[0] + Math.cos(a) * Math.cos(v.e), p[1] + Math.sin(v.e), p[2] + Math.sin(a) * Math.cos(v.e)], fov: c.fov, ox: 0, oy: 0, inside: 1 };
    }
    const r = v.r;
    return { p: [Math.cos(v.a) * r, v.y, Math.sin(v.a) * r], l: [0, 0.9, 0], fov: this.tall ? 66 : 52, ox: 0, oy: this.tall ? -0.04 : 0, inside: 0 };
  }
  visit(on) {
    if (this.visiting === on) return;
    const w = this.world;
    if (on) {
      const c = w.c;
      this.v = { a: w.inside ? 0.4 : c.a.x, r: clamp(w.inside ? 4.8 : c.r.x, 3.4, 6.2), y: clamp(w.inside ? 1.3 : c.y.x, 0.5, 2.5), e: 0.5, inside: 0 };
    }
    this.visiting = on;
    html.classList.toggle('is-visiting', on);
    this.apply();
  }

  // ------------------------------------------------------------ events
  listen() {
    let raf = 0;
    const onScroll = () => {
      if (!raf)
        raf = requestAnimationFrame(() => {
          raf = 0;
          // the visitor scrolls: the camera goes back to its own path
          const O = this.world.orbit;
          if (!this.dragging) O.a.t = O.y.t = 0;
          this.pick();
          if (!this.visiting) this.apply();
        });
    };
    addEventListener('scroll', onScroll, { passive: true });
    const re = () => {
      this.size();
      this.measure();
      this.pick();
      this.apply();
    };
    addEventListener('resize', re);
    // the page grows (photos, reviews, an answer opened)
    this.grow = new ResizeObserver(() => {
      this.measure();
      this.wake();
    });
    this.grow.observe(document.body);
    document.addEventListener('visibilitychange', () => !document.hidden && this.wake());

    const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
    let d = null;
    addEventListener(
      'pointermove',
      (e) => {
        if (d) {
          const dx = (e.clientX - d.x) / this.vw;
          const dy = (e.clientY - d.y) / this.vh;
          if (!d.on && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) {
            d.on = true;
            this.dragging = true;
            html.classList.add('is-turning');
          }
          if (d.on) this.turn(d, dx, dy);
        }
        if (mouse || e.pointerType === 'mouse') this.world.point((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
      },
      { passive: true }
    );
    addEventListener('pointerdown', (e) => {
      if (e.button || !(e.target instanceof Element) || e.target.closest(INTERACTIVE)) return;
      if (!this.visiting && !e.target.closest('main [data-scene], .monde')) return;
      // a text being selected is left alone
      if (e.pointerType === 'mouse' && e.target.closest('h1, h2, h3, p, li, td, th')) return;
      const O = this.world.orbit;
      d = { x: e.clientX, y: e.clientY, a: O.a.t, h: O.y.t, v: this.v && { ...this.v }, touch: e.pointerType !== 'mouse' };
    });
    const end = () => {
      if (d?.on) {
        this.dragging = false;
        html.classList.remove('is-turning');
        html.classList.add('has-turned');
      }
      d = null;
    };
    addEventListener('pointerup', end);
    addEventListener('pointercancel', end);
    addEventListener(
      'wheel',
      (e) => {
        if (!this.visiting || this.v.inside) return;
        this.v.r = clamp(this.v.r * (1 + Math.sign(e.deltaY) * 0.07), 2.7, 7.4);
        this.apply();
      },
      { passive: true }
    );
    // leaning a phone moves the camera a little
    if (!mouse && 'DeviceOrientationEvent' in window && typeof DeviceOrientationEvent.requestPermission !== 'function') {
      let b0 = null;
      addEventListener('deviceorientation', (e) => {
        if (e.gamma == null) return;
        b0 ??= e.beta;
        b0 += (e.beta - b0) * 0.02;
        const x = clamp(e.gamma / 28, -1, 1);
        const y = clamp((e.beta - b0) / 28, -1, 1);
        const P = this.world.pointer;
        if (Math.abs(P.x.t - x) + Math.abs(P.y.t - y) < 0.03) return;
        P.x.t = x;
        P.y.t = y;
        this.wake();
      });
    }
  }
  turn(d, dx, dy) {
    const O = this.world.orbit;
    if (this.visiting) {
      const v = this.v;
      v.a = d.v.a + dx * (v.inside ? -2.4 : 4.4);
      if (v.inside) v.e = clamp(d.v.e + dy * 1.6, -0.35, 1.35);
      else v.y = clamp(d.v.y + dy * 2.6, 0.25, 2.75);
      this.apply();
      return;
    }
    O.a.t = d.a + dx * 3.6;
    if (!d.touch) O.y.t = clamp(d.h + dy * 1.8, -1.1, 1.4);
    this.wake();
  }

  // ------------------------------------------------------------ drawing
  /** nothing to draw while something opaque covers the workshop (the home film, a closed tab) */
  covered() {
    return document.hidden || this.off || (this.filmEnd !== null && this.filmEnd !== undefined && scrollY < this.filmEnd - innerHeight * 0.6);
  }
  wake() {
    if (this.running || !this.ready || this.covered()) return;
    this.running = true;
    this.prev = 0;
    requestAnimationFrame(this.loop);
  }
  stop() {
    this.running = false;
    this.off = true;
  }
  /** the device cannot follow, even with the least of everything: the still pictures again, as without
   *  3D, for the rest of the visit (index.js) */
  resign() {
    if (this.visiting) this.visit(false);
    this.stop();
    this.gone = true;
    this.ready = false;
    html.classList.remove('monde-live', 'has-hud');
    html.classList.add('monde-off');
    this.onResign?.();
    setTimeout(() => this.world.eng.renderer.forceContextLoss(), 1200); // once the canvas has faded
  }
  loop(now) {
    if (!this.running) return;
    if (this.covered()) {
      this.running = false;
      return;
    }
    const dt = this.prev ? (now - this.prev) / 1000 : 1 / 60;
    this.prev = now;
    const w = this.world;
    const E = w.eng;
    if (w.step(dt)) {
      w.rested = 0;
      w.draw(false);
      if (E.adapt(dt)) return this.resign();
    } else {
      w.rested += dt;
      // everything has settled: the same view, drawn again finer and finer, then nothing
      if (w.rested > 0.12) {
        const most = dt > 0.08 ? Math.min(8, E.tier.still) : E.tier.still;
        if (E.samples < most) w.draw(true);
        else {
          this.running = false;
          return;
        }
      }
    }
    requestAnimationFrame(this.loop);
  }
}
/** the part's progress starts when its top reaches the middle of the screen */
const s0 = (s) => s.top;
const s1 = (s) => s.bottom;
export { ss, lerp };
