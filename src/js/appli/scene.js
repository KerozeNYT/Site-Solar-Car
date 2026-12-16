import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { loadCarModel } from '../tour/car-model.js';
import { drawPlate, loadEmblem } from '../plate-art.js';
import { appliVehicles as vehicles } from '../../../content/vehicles.js';

/**
 * The clients' app's 3D stage (www.solarcar37.fr/appli/): the client's own car, in its paint,
 * its plate and its window tint, on a holographic turntable mirrored in a dark floor. The car
 * « materialises » behind a gold laser when it comes; the windows darken the same way when a
 * shade is tried. A transparent canvas over the page's aurora (src/styles/appli.css): drawn only
 * while it is on screen and the app in front, at a reduced pixel ratio, to spare batteries.
 */
const GOLD = new THREE.Color('#e3c27a');
const NOT_BODY = new Set(['beam', 'shadow', 'stars', 'starExtras', 'floorFx', 'spray', 'spill', 'tailPoint']);
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
/** the car's window tint in the app: 0 = none (the factory glass), else the film's percentage */
export const vltOf = (pct) => (Number(pct) > 0 ? Number(pct) / 100 : 0.74);

export function createStage(host, { onProgress, onReady } = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'ax-stage__canvas';
  canvas.setAttribute('aria-hidden', 'true');
  host.prepend(canvas);
  const low = (navigator.hardwareConcurrency || 4) <= 4 || matchMedia('(max-width: 420px)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !low, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.localClippingEnabled = true;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.9;
  pmrem.dispose();

  // lights: a warm key, a gold rim from behind, a cold fill
  const key = new THREE.DirectionalLight(0xfff1d6, 1.4);
  key.position.set(3, 6, 4);
  const rim = new THREE.DirectionalLight(GOLD, 2.2);
  rim.position.set(-4, 2.5, -5);
  const fill = new THREE.DirectionalLight(0x8fb8ff, 0.7);
  fill.position.set(-5, 1, 3);
  scene.add(key, rim, fill, new THREE.HemisphereLight(0xffffff, 0x1a1408, 0.35));

  // ------------------------------------------------------------- the turntable
  const turntable = new THREE.Group();
  scene.add(turntable);
  const floorU = { uTime: { value: 0 }, uPulse: { value: 0 } };
  // the dark floor over the reflection: opaque at the centre, gone at the edge
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(4.2, 96),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: floorU,
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 vP; uniform float uTime;
        void main(){
          float r = length(vP) / 4.2;
          float a = smoothstep(1.0, 0.35, r) * 0.78;
          gl_FragColor = vec4(0.012, 0.014, 0.018, a);
        }`,
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.002;
  floor.renderOrder = 2;
  // the holographic rings, laid over the floor (additive): they turn, pulse, and a sweep goes round
  const rings = new THREE.Mesh(
    new THREE.CircleGeometry(3.6, 128),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { ...floorU, uGold: { value: GOLD } },
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 vP; uniform float uTime; uniform float uPulse; uniform vec3 uGold;
        float line(float x, float w){ return smoothstep(w, 0.0, abs(x)); }
        void main(){
          float r = length(vP);
          float ang = atan(vP.y, vP.x);
          float rim = line(r - 3.05, 0.018) * 0.9 + line(r - 3.25, 0.006) * 0.5 + line(r - 2.55, 0.004) * 0.35;
          // dashes on the outer ring, turning slowly
          float dash = step(0.5, fract((ang + uTime * 0.12) * 18.0 / 6.2831)) * line(r - 3.42, 0.012) * 0.55;
          // the sweep: a bright arc going round
          float s = fract((ang / 6.2831) - uTime * 0.18);
          float sweep = pow(s, 14.0) * smoothstep(3.3, 1.2, r) * smoothstep(0.6, 1.6, r) * 0.32;
          // a pulse leaving the centre (a car arriving, a shade tried)
          float p = line(r - uPulse * 3.6, 0.09) * (1.0 - uPulse) * 1.6;
          // a fine radial grid
          float grid = line(fract(ang * 12.0 / 6.2831) - 0.5, 0.012) * smoothstep(3.0, 1.0, r) * smoothstep(0.9, 1.5, r) * 0.08;
          float glow = smoothstep(2.9, 0.0, r) * 0.05;
          float v = rim + dash + sweep + p + grid + glow;
          gl_FragColor = vec4(uGold * v, v);
        }`,
    })
  );
  rings.rotation.x = -Math.PI / 2;
  rings.position.y = 0.004;
  rings.renderOrder = 3;
  scene.add(floor, rings);

  // the laser of the materialisation: a sheet of gold light across the car, bright at its foot
  // and its top (a scanner's frame)
  const laser = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: { uGold: { value: GOLD } },
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 vU; uniform vec3 uGold;
        void main(){
          float ex = smoothstep(0.0, 0.1, vU.x) * smoothstep(1.0, 0.9, vU.x);
          float sheet = smoothstep(1.0, 0.45, vU.y) * 0.17;
          float foot = smoothstep(0.03, 0.0, vU.y) * 1.1;
          float top = smoothstep(0.012, 0.0, abs(vU.y - 0.985)) * 0.6;
          float a = ex * (sheet + foot + top);
          gl_FragColor = vec4(mix(uGold, vec3(1.0, 0.95, 0.82), foot) * a, a);
        }`,
    })
  );
  laser.rotation.y = Math.PI / 2;
  laser.visible = false;
  laser.renderOrder = 5;
  turntable.add(laser);
  const clip = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);

  const camera = new THREE.PerspectiveCamera(26, 1, 0.05, 80);
  const look = new THREE.Vector3(0, 0.62, 0);

  // ------------------------------------------------------------- the cars
  const models = new Map(); // category -> Promise<{ api, mirror }>
  let current = null; // { cat, api, mirror, box }
  let want = null;
  let emblem = null;
  function load(cat) {
    if (!models.has(cat)) {
      const def = vehicles[cat] || vehicles.berline;
      const p = loadCarModel(def.config, { quality: low ? 'low' : 'medium', onProgress: (e) => e.total && onProgress?.(e.loaded / e.total) }).then((api) => {
        // no beams on the floor (the glow of the lamps stays)
        api.group.traverse((o) => {
          if (o.name === 'beam') o.visible = false;
        });
        api.setPolish(10, -1);
        api.setHeadlights(1);
        api.setTailOn?.(1);
        const mirror = api.group.clone(true);
        mirror.scale.y = -1;
        mirror.traverse((o) => {
          if (NOT_BODY.has(o.name) || o.isSprite || o.isPoints) o.visible = false;
        });
        const box = new THREE.Box3().setFromObject(api.group, true);
        return { cat, api, mirror, box };
      });
      p.catch(() => models.delete(cat));
      models.set(cat, p);
    }
    return models.get(cat);
  }
  const materialsOf = (g) => {
    const out = new Set();
    g.traverse((o) => {
      if (o.isMesh) for (const m of [].concat(o.material)) m && out.add(m);
    });
    return out;
  };
  function setClipping(entry, on) {
    for (const m of materialsOf(entry.api.group)) {
      m.clippingPlanes = on ? [clip] : null;
      m.needsUpdate = true;
    }
  }

  /** the plate of the car: the client's own registration, in gold on navy */
  async function plateOf(entry, text) {
    const p = entry.api.group.getObjectByName('plate');
    const face = p?.children?.[1];
    if (!face?.material) return;
    const t = String(text || '').trim().toUpperCase() || 'SOLAR CAR 37';
    if (face.userData.text === t) return;
    face.userData.text = t;
    try {
      await document.fonts?.load('800 96px Archivo');
    } catch {}
    emblem = emblem || (await loadEmblem());
    const c = drawPlate({ emblem, text: t, sub: t === 'SOLAR CAR 37' ? 'VITRES TEINTÉES · DETAILING · VOUVRAY' : 'SOLAR CAR 37 · VOUVRAY' });
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const old = face.material.map;
    face.material.map = face.material.emissiveMap = tex;
    face.material.needsUpdate = true;
    old?.dispose?.();
    invalidate();
  }

  // tint: animated from the shade shown to the one asked for
  const tint = { rear: 0.74, front: 0.8, fromR: 0.74, fromF: 0.8, toR: 0.74, toF: 0.8, t0: 0, dur: 0 };
  function applyTint(now) {
    if (!current) return false;
    const k = tint.dur ? Math.min(1, (now - tint.t0) / tint.dur) : 1;
    const e = ease(k);
    tint.rear = tint.fromR + (tint.toR - tint.fromR) * e;
    tint.front = tint.fromF + (tint.toF - tint.fromF) * e;
    current.api.setRearVLT(tint.rear);
    current.api.setFrontVLT(tint.front);
    return k < 1;
  }
  function setTint(rearPct, { front = null, animate = true } = {}) {
    tint.fromR = tint.rear;
    tint.fromF = tint.front;
    tint.toR = vltOf(rearPct);
    tint.toF = front == null ? 0.8 : vltOf(front);
    tint.t0 = performance.now();
    tint.dur = animate && !still ? 900 : 0;
    if (animate) pulse();
    applyTint(tint.t0);
    invalidate();
  }

  // the arrival of a car: cut by a plane moving from the rear to the nose, behind the laser
  const reveal = { on: false, t0: 0, dur: 1500 };
  function startReveal(entry) {
    if (still) return;
    const b = entry.box;
    reveal.on = true;
    reveal.t0 = performance.now();
    reveal.from = b.min.x - 0.05;
    reveal.to = b.max.x + 0.05;
    clip.constant = reveal.from;
    setClipping(entry, true);
    const h = b.max.y + 0.25;
    laser.scale.set(b.max.z - b.min.z + 0.6, h, 1);
    laser.position.y = h / 2;
    laser.visible = true;
    pulse();
  }
  function stepReveal(now) {
    if (!reveal.on || !current) return false;
    const k = Math.min(1, (now - reveal.t0) / reveal.dur);
    const x = reveal.from + (reveal.to - reveal.from) * ease(k);
    clip.constant = x;
    laser.position.x = x;
    if (k >= 1) {
      reveal.on = false;
      laser.visible = false;
      setClipping(current, false);
    }
    return true;
  }

  let pulseT0 = -1e9;
  function pulse() {
    pulseT0 = performance.now();
    invalidate();
  }

  /** show a car: { cat, color, tint, plate, front } */
  async function show(car) {
    const cat = vehicles[car.cat] ? car.cat : 'berline';
    want = cat;
    const entry = await load(cat);
    if (want !== cat) return;
    if (current?.cat !== cat) {
      if (current) turntable.remove(current.api.group, current.mirror);
      current = entry;
      turntable.add(entry.api.group, entry.mirror);
      frame();
      startReveal(entry);
    }
    entry.api.setPaint(car.color || '#1b1d22');
    tint.rear = tint.toR = vltOf(car.tint);
    tint.front = tint.toF = car.front ? vltOf(car.front) : 0.8;
    tint.dur = 0;
    applyTint(performance.now());
    await plateOf(entry, car.plate);
    onReady?.();
    invalidate();
  }

  // ------------------------------------------------------------- camera, turntable, drawing
  let w = 1;
  let h = 1;
  function frame() {
    const b = current?.box;
    const len = b ? b.max.x - b.min.x : 4.6;
    const vf = THREE.MathUtils.degToRad(camera.fov);
    const aspect = w / h;
    const hf = 2 * Math.atan(Math.tan(vf / 2) * aspect);
    // the car's length fits across the screen (a portrait phone), never too close on a wide one
    const r = (len / 2) * 1.04;
    const dist = Math.min(14, Math.max(7.2, r / Math.sin(Math.min(hf, vf * 1.4) / 2)));
    const elev = 0.19;
    camera.position.set(0, Math.sin(elev) * dist + 0.4, Math.cos(elev) * dist);
    look.y = b ? (b.max.y - b.min.y) * 0.42 : 0.62;
    camera.lookAt(look);
  }
  function resize() {
    const r = host.getBoundingClientRect();
    w = Math.max(1, r.width);
    h = Math.max(1, r.height);
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, low ? 1.5 : 1.75));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    frame();
    invalidate();
  }
  new ResizeObserver(resize).observe(host);

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let angle = -0.62;
  let vel = 0;
  let spin = !still;
  let dragging = false;
  let lastX = 0;
  let lastT = 0;
  let idleSince = 0;
  let turn = null;
  host.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    dragging = true;
    turn = null;
    lastX = e.clientX;
    lastT = performance.now();
    vel = 0;
    host.setPointerCapture?.(e.pointerId);
    invalidate();
  });
  host.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const now = performance.now();
    const dx = e.clientX - lastX;
    angle += dx * 0.0085;
    vel = (dx * 0.0085) / Math.max(8, now - lastT);
    lastX = e.clientX;
    lastT = now;
    invalidate();
  });
  const up = () => {
    if (!dragging) return;
    dragging = false;
    idleSince = performance.now();
  };
  host.addEventListener('pointerup', up);
  host.addEventListener('pointercancel', up);

  let visible = true;
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    invalidate();
  }).observe(host);
  document.addEventListener('visibilitychange', () => invalidate());

  let raf = 0;
  let last = performance.now();
  const t0 = performance.now();
  function tick(now) {
    raf = 0;
    if (!visible || document.hidden || host.closest('[hidden]')) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    let moving = false;
    if (turn && !dragging) {
      const k = turn.dur ? Math.min(1, (now - turn.t0) / turn.dur) : 1;
      angle = turn.from + (turn.to - turn.from) * ease(k);
      if (k >= 1) turn = null;
      moving = true;
    } else if (!dragging) {
      if (Math.abs(vel) > 0.00002) {
        angle += vel * dt * 1000;
        vel *= Math.pow(0.04, dt);
        moving = true;
      } else if (spin && now - idleSince > 2200) {
        angle += dt * 0.22;
        moving = true;
      }
    } else moving = true;
    turntable.rotation.y = angle;
    const pk = (now - pulseT0) / 1400;
    floorU.uPulse.value = pk >= 0 && pk < 1 ? pk : 0;
    floorU.uTime.value = (now - t0) / 1000;
    if (stepReveal(now)) moving = true;
    if (applyTint(now)) moving = true;
    current?.api.update?.((now - t0) / 1000, h, camera.fov);
    renderer.render(scene, camera);
    // the rings keep turning while shown (a light shader); a still screen asks for nothing
    if (moving || !still) raf = requestAnimationFrame(tick);
  }
  function invalidate() {
    if (!raf) raf = requestAnimationFrame((n) => {
      last = Math.min(last, n);
      tick(n);
    });
  }
  resize();

  return {
    show,
    setTint,
    setPaint(color) {
      current?.api.setPaint(color || '#1b1d22');
      invalidate();
    },
    async setPlate(text) {
      if (current) await plateOf(current, text);
    },
    pulse,
    spin(on) {
      spin = on && !still;
      invalidate();
    },
    /** turn the car to an angle (its side, when a shade is tried), the shortest way */
    turnTo(a) {
      const d = ((((a - angle) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      turn = { from: angle, to: angle + d, t0: performance.now(), dur: still ? 0 : 1100 };
      vel = 0;
      idleSince = performance.now() + 1500;
      invalidate();
    },
    invalidate,
    resize,
    preload: (cat) => load(vehicles[cat] ? cat : 'berline').catch(() => {}),
  };
}
