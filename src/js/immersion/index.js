/**
 * « L'atelier vous suit » (content/immersion.js): the 3D studio of the tour, live under every
 * page. Loaded by src/js/main.js once the page has loaded and the browser is idle, never before;
 * drawn only when something moves (scroll, pointer, a change of page), so a page left alone costs
 * nothing.
 *
 * - One visit, one car: the car and its paint are drawn when the visit starts (never the same as
 *   the visit before), the light follows the hour in Vouvray. The visitor may change them from
 *   the dock, or step into the scene (« Explorer en 3D »: the page fades, the car turns under the
 *   finger).
 * - The camera follows the page: each kind of page has a track of shots; the scroll moves the
 *   camera along it and the car shows the service of the page (glass darkening, lights smoked…).
 * - From page to page: the last picture and the camera's place are kept for the visit; the next
 *   page shows that picture at once (inline script of the <head>, src/templates/pages.js), the
 *   scene comes back at the same place and the camera travels to its new track.
 */
import * as THREE from 'three';
import { createStage } from '../tour/stage.js';
import { createPath } from '../tour/flight.js';
import { track, clamp } from '../tour/math.js';
import { createGovernor, BUDGET } from '../perf.js';
import vehicles from '../../../content/vehicles.js';
import { immersion as CFG } from '../../../content/immersion.js';

// the car the shots were written for (content/immersion.js), and how far the camera may go
const REF = { L: 4.57, W: 1.9, H: 1.3 };
const ROOM = { x: 8.3, z: 5.8, y: 4.6 };
const KEY = { visit: 'sc37-visite', last: 'sc37-derniere', count: 'sc37-visites', cam: 'sc37-cam', view: 'sc37-vue', pref: 'sc37-immersion' };
const BASE = { rearVLT: 0.7, frontVLT: 0.75, tailSmoke: 0, brake: 0, polishX: 10, wrapX: -10, stars: 0, headClear: 1, headlights: 0, windowL: 0 };

const read = (store, key) => {
  try {
    return JSON.parse(store.getItem(key));
  } catch {
    return null;
  }
};
const write = (store, key, value) => {
  try {
    store.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
  } catch {}
};

/** the car and the paint of this visit: kept while the visit lasts, another one next time (on a
 *  phone, among the lighter models: the others come with « Autre voiture ») */
function drawVisit(phone) {
  const kept = read(sessionStorage, KEY.visit);
  if (kept && CFG.cars.some((c) => c.id === kept.car) && CFG.paints.some((p) => p.id === kept.paint)) return kept;
  const last = read(localStorage, KEY.last) || {};
  const pick = (list, not) => {
    const pool = list.filter((x) => x.id !== not);
    return (pool.length ? pool : list)[Math.floor(Math.random() * (pool.length || list.length))].id;
  };
  const n = (Number(read(localStorage, KEY.count)) || 0) + 1;
  const visit = { car: pick(phone ? CFG.cars.filter((c) => !c.heavy) : CFG.cars, last.car), paint: pick(CFG.paints, last.paint), n };
  write(localStorage, KEY.count, String(n));
  write(localStorage, KEY.last, { car: visit.car, paint: visit.paint });
  write(sessionStorage, KEY.visit, visit);
  return visit;
}

/** the light of the hour in Vouvray */
function moodNow() {
  const h = Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: 'Europe/Paris' }).format(new Date()));
  const list = [...CFG.moods].sort((a, b) => a.from - b.from);
  return list.filter((m) => m.from <= h).pop() || list[list.length - 1];
}

const trackOf = (path) => (CFG.pages.find(([re]) => re.test(path)) || [null, 'tour'])[1];

/** shots written for the reference car, fitted to this one (longer, taller, wider) and kept in the room */
function fitter(box) {
  const L = box.max.x - box.min.x;
  const W = box.max.z - box.min.z;
  const H = box.max.y - box.min.y;
  const cx = (box.max.x + box.min.x) / 2;
  const cz = (box.max.z + box.min.z) / 2;
  const sx = L / REF.L;
  const sy = H / REF.H;
  const sz = W / REF.W;
  const far = Math.max(sx, sy, sz, 1);
  const axis = (v, half0, half, s) => (Math.abs(v) <= half0 ? v * s : Math.sign(v) * (half + (Math.abs(v) - half0) * far));
  const point = ([x, y, z]) => [clamp(cx + axis(x, REF.L / 2, L / 2, sx), -ROOM.x, ROOM.x), Math.min(y * sy, ROOM.y), clamp(cz + axis(z, REF.W / 2, W / 2, sz), -ROOM.z, ROOM.z)];
  return { point, along: (v) => (Math.abs(v) > 9 ? v : cx + v * sx), centre: new THREE.Vector3(cx, H * 0.42, cz), L, W, H };
}

const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export async function startImmersion(host, { reduceMotion = false } = {}) {
  const html = document.documentElement;
  const phone = matchMedia('(max-width: 760px)').matches;
  const weak = (navigator.hardwareConcurrency || 4) <= 4 || (navigator.deviceMemory || 8) <= 4;
  const quality = phone || weak ? 'low' : 'high';
  // no glide (reduced motion; ?immersion-fixe=1 for the pictures of the tests)
  const instant = reduceMotion || /[?&]immersion-fixe=1/.test(location.search);
  // behind the copy the room is soft and dimmed (src/styles/main.css): drawn with fewer points, a
  // quarter of the work on a phone; at full sharpness in « Explorer en 3D »
  const DPR = { page: phone ? 0.6 : 0.8, explore: phone ? 1.25 : 1.5 };
  let visit = drawVisit(phone);
  const mood = moodNow();
  const trackDef = CFG.tracks[trackOf(location.pathname)] || CFG.tracks.tour;
  const fxTracks = Object.fromEntries(Object.entries(trackDef.fx || {}).map(([k, v]) => [k, track(v)]));

  // ------------------------------------------------------------------ the scene
  let stage = null;
  let canvas = null;
  let fit = null;
  let path = null;
  let simOn = false; // a simulator's own 3D is on screen: this one rests behind it
  let gone = false;

  /** where the camera is, around the car: angle, distance, height; what it looks at */
  const cur = { a: 0, r: 6, y: 1.3, look: new THREE.Vector3(), fov: 46, off: 0 };
  const to = { a: 0, r: 6, y: 1.3, look: new THREE.Vector3(), fov: 46, off: 0 };
  const par = { x: 0, y: 0, tx: 0, ty: 0 }; // the pointer leans the camera a little
  let explore = null; // { a, r, y } while the visitor turns the car by hand
  const sample = {};
  const _pos = new THREE.Vector3();
  const _look = new THREE.Vector3();

  const setPose = (o, p, l, fov) => {
    o.a = Math.atan2(p[2], p[0]);
    o.r = Math.hypot(p[0], p[2]);
    o.y = p[1];
    o.look.set(l[0], l[1], l[2]);
    o.fov = fov;
  };

  async function mount(carId) {
    const c = document.createElement('canvas');
    c.className = 'immersion__canvas';
    c.setAttribute('aria-hidden', 'true');
    const st = await createStage(c, {
      quality,
      maxDpr: explore ? DPR.explore : DPR.page,
      carConfig: vehicles[carId].config,
      signTexture: '/img/brand/enseigne.webp',
      exterior: false,
    });
    if (quality === 'low') st.setMirror(false);
    // the light of the hour
    st.renderer.toneMappingExposure = mood.exposure;
    const hemi = st.scene.children.find((o) => o.isHemisphereLight);
    if (hemi) {
      hemi.color.set(mood.sky);
      hemi.intensity = mood.fill;
    }
    return [c, st];
  }

  function dress() {
    const car = stage.car;
    const paint = CFG.paints.find((p) => p.id === visit.paint) || CFG.paints[0];
    car.setPaint?.(paint.color);
    fit = fitter(car.box);
    path = createPath(trackDef.shots.map((id, i) => ({ t: i, p: fit.point(CFG.shots[id].p), l: fit.point(CFG.shots[id].l), fov: CFG.shots[id].fov })));
  }

  /** the covering laid on the car of the covering pages: another paint of the list, satin */
  const film = () => {
    const i = CFG.paints.findIndex((p) => p.id === visit.paint);
    return { color: CFG.paints[(i + 3) % CFG.paints.length].color, roughness: 0.42, metalness: 0.15, coat: 0.3, coatRough: 0.4 };
  };

  const progress = () => clamp(scrollY / Math.max(1, html.scrollHeight - innerHeight));

  function aim() {
    const p = progress();
    // what the car shows at this point of the page
    const car = stage.car;
    const e = { ...BASE };
    for (const k in fxTracks) e[k] = fxTracks[k](p);
    car.setRearVLT?.(e.rearVLT);
    car.setFrontVLT?.(e.frontVLT);
    car.setTailSmoke?.(e.tailSmoke);
    car.setBrake?.(e.brake);
    car.setPolish?.(fit.along(e.polishX), -1);
    car.setWindowDrop?.('L', e.windowL);
    car.setStars?.(e.stars);
    car.setHeadlightClear?.(e.headClear);
    car.setHeadlights?.(e.headlights);
    car.setWrap?.({ amount: e.wrapX > -9 ? 1 : 0, x: fit.along(e.wrapX), film: film() });
    // where the camera goes
    if (explore) {
      to.a = explore.a;
      to.r = explore.r;
      to.y = explore.y;
      to.look.copy(fit.centre);
      to.fov = 40;
      to.off = 0;
      return;
    }
    path.sample(p * (trackDef.shots.length - 1), sample);
    setPose(to, [sample.pos.x, sample.pos.y, sample.pos.z], [sample.look.x, sample.look.y, sample.look.z], sample.fov);
    // on a wide screen the copy is on the left: the car sits on the right
    to.off = innerWidth >= 1000 ? 0.16 : 0;
  }

  /** one step towards the target; true while the camera still moves */
  function step(dt) {
    const k = instant ? 1 : 1 - Math.exp(-dt * (explore ? 7 : 2.6));
    const da = wrapAngle(to.a - cur.a);
    cur.a += da * k;
    cur.r += (to.r - cur.r) * k;
    cur.y += (to.y - cur.y) * k;
    cur.fov += (to.fov - cur.fov) * k;
    cur.off += (to.off - cur.off) * k;
    const dl = cur.look.distanceTo(to.look);
    cur.look.lerp(to.look, k);
    par.x += (par.tx - par.x) * Math.min(1, dt * 3);
    par.y += (par.ty - par.y) * Math.min(1, dt * 3);
    const a = cur.a + par.x * 0.03;
    _pos.set(Math.cos(a) * cur.r, Math.max(0.3, cur.y - par.y * 0.05), Math.sin(a) * cur.r);
    _look.copy(cur.look);
    stage.setView({ pos: _pos, look: _look, fov: cur.fov, offsetX: cur.off });
    return Math.abs(da) * cur.r + Math.abs(to.r - cur.r) + Math.abs(to.y - cur.y) + dl + Math.abs(par.tx - par.x) + Math.abs(par.ty - par.y) > 0.004;
  }

  // ------------------------------------------------------------------ drawn only when it moves
  const gov = createGovernor([
    { apply: () => stage.setMirror(false), budget: BUDGET.scenery },
    {
      apply: () => {
        DPR.page *= 0.75;
        DPR.explore = Math.min(DPR.explore, 1);
        stage.setMaxDpr(explore ? DPR.explore : DPR.page);
      },
      budget: BUDGET.reflections,
    },
  ]);
  const film3d = document.querySelector('[data-film], [data-tour]');
  /** the home film fills the screen: nothing of the scene shows */
  const covered = () => {
    if (!film3d) return false;
    const r = film3d.getBoundingClientRect();
    return r.top <= 0 && r.bottom >= innerHeight;
  };
  let raf = 0;
  let last = 0;
  let until = 0;
  let drawn = 0; // pictures drawn since the start (read by the tests: none while nothing moves)
  function frame(now) {
    raf = 0;
    if (gone || !stage) return;
    const dt = last ? Math.min(0.25, (now - last) / 1000) : 1 / 60;
    const moving = step(dt);
    if (!covered() && !simOn && !document.hidden) {
      stage.render(now / 1000);
      drawn++;
      if (last) gov.sample((now - last));
    }
    last = now;
    if (moving || now < until) raf = requestAnimationFrame(frame);
    else last = 0;
  }
  const wake = (ms = 300) => {
    until = Math.max(until, performance.now() + ms);
    if (!raf && !gone && stage) raf = requestAnimationFrame(frame);
  };
  const onScroll = () => {
    if (!stage) return;
    aim();
    wake();
  };

  // ------------------------------------------------------------------ start
  [canvas, stage] = await mount(visit.car);
  dress();
  host.prepend(canvas);
  let stableH = 0;
  const size = () => {
    const w = host.clientWidth || innerWidth;
    // the toolbar of a phone coming and going is not a new screen
    const h = Math.max(host.clientHeight || innerHeight, innerHeight);
    if (stableH && Math.abs(h - stableH) < 130 && stage.state.w === w) return;
    stableH = h;
    stage.resize(w, h);
    wake();
  };
  size();
  aim();
  // the camera starts where the page before left it (the same car), else at the door
  const kept = read(sessionStorage, KEY.cam);
  if (kept && kept.car === visit.car && Array.isArray(kept.l)) {
    cur.a = kept.a;
    cur.r = kept.r;
    cur.y = kept.y;
    cur.look.fromArray(kept.l);
    cur.fov = kept.fov;
    cur.off = kept.off || 0;
  } else {
    setPose(cur, fit.point(CFG.shots.porte.p), fit.point(CFG.shots.porte.l), CFG.shots.porte.fov);
    cur.off = to.off;
  }
  step(0);
  stage.render(0);
  html.classList.add('immersion-live');
  wake(1200);

  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', size);
  document.addEventListener('visibilitychange', () => !document.hidden && wake());
  if (matchMedia('(hover: hover) and (pointer: fine)').matches && !reduceMotion)
    addEventListener(
      'pointermove',
      (e) => {
        par.tx = (e.clientX / innerWidth) * 2 - 1;
        par.ty = (e.clientY / innerHeight) * 2 - 1;
        wake(200);
      },
      { passive: true }
    );
  // a simulator draws its own 3D (src/js/sim): while it is on screen this scene rests on its last
  // picture, and comes back once the page has scrolled past it
  const sims = [...document.querySelectorAll('[data-sim]')];
  if (sims.length && 'IntersectionObserver' in window) {
    const seen = new Set();
    const update = () => {
      simOn = [...seen].some((el) => el.classList.contains('is-ready'));
      if (!simOn) wake();
    };
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) e.isIntersecting ? seen.add(e.target) : seen.delete(e.target);
        update();
      },
      { threshold: 0.2 }
    );
    for (const el of sims) io.observe(el);
    addEventListener('sc37:sim', update);
    addEventListener('sc37:sim-lost', update);
  }

  // ------------------------------------------------------------------ from page to page
  let savedAt = 0;
  function remember() {
    if (gone || !stage || performance.now() - savedAt < 400) return;
    savedAt = performance.now();
    try {
      stage.render(performance.now() / 1000);
      const w = Math.min(960, canvas.width);
      const h = Math.round((w * canvas.height) / canvas.width);
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      c.getContext('2d').drawImage(canvas, 0, 0, w, h);
      write(sessionStorage, KEY.view, c.toDataURL('image/jpeg', 0.74));
      write(sessionStorage, KEY.cam, { car: visit.car, a: cur.a, r: cur.r, y: cur.y, l: cur.look.toArray(), fov: cur.fov, off: cur.off });
    } catch {}
  }
  addEventListener('pageswap', remember);
  addEventListener('pagehide', remember);
  // back from the browser's page cache: drawn again
  addEventListener('pageshow', (e) => e.persisted && wake(600));

  function stop() {
    gone = true;
    cancelAnimationFrame(raf);
    html.classList.remove('immersion-live', 'immersion-explore');
    html.removeAttribute('data-immersion');
    try {
      sessionStorage.removeItem(KEY.view);
      sessionStorage.removeItem(KEY.cam);
    } catch {}
    canvas?.remove();
    stage?.renderer.dispose();
  }
  const onLost = (ev) => {
    ev.preventDefault();
    console.warn('[immersion] 3D context lost: back to the drawn backdrop');
    stop();
    dock.remove();
  };
  canvas.addEventListener('webglcontextlost', onLost);

  // ------------------------------------------------------------------ the dock
  const carName = () => CFG.cars.find((c) => c.id === visit.car)?.name || '';
  const paintOf = () => CFG.paints.find((p) => p.id === visit.paint) || CFG.paints[0];
  const dock = document.createElement('div');
  dock.className = 'immersion-dock';
  dock.innerHTML = `<button type="button" class="immersion-dock__main" aria-expanded="false" aria-controls="immersion-panel"><span class="immersion-dock__dot" aria-hidden="true"></span><span class="immersion-dock__txt"><small>Dans l’atelier ${mood.when}</small><b data-im-name></b></span></button>
<div class="immersion-dock__panel" id="immersion-panel" hidden>
<p class="immersion-dock__lead">Visite n°${visit.n} : à chaque visite, une autre voiture vous attend dans l’atelier. Elle vous suit de page en page.</p>
<div class="immersion-dock__paints" role="group" aria-label="Peinture">${CFG.paints.map((p) => `<button type="button" data-im-paint="${p.id}" title="${p.label}" aria-label="${p.label}" style="--c:${p.color}"></button>`).join('')}</div>
<div class="immersion-dock__btns"><button type="button" data-im-next>Autre voiture</button><button type="button" data-im-explore>Explorer en 3D</button></div>
<button type="button" class="immersion-dock__off" data-im-off>Couper la 3D</button></div>`;
  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'immersion-back';
  back.hidden = true;
  back.textContent = 'Revenir à la page';
  const pad = document.createElement('div');
  pad.className = 'immersion-pad';
  pad.hidden = true;
  document.body.append(pad, dock, back);
  const mainBtn = dock.querySelector('.immersion-dock__main');
  const panel = dock.querySelector('.immersion-dock__panel');
  const label = () => {
    dock.querySelector('[data-im-name]').textContent = `${carName()} · ${paintOf().label}`;
    dock.style.setProperty('--paint', paintOf().color);
    for (const b of dock.querySelectorAll('[data-im-paint]')) b.setAttribute('aria-pressed', String(b.dataset.imPaint === visit.paint));
  };
  label();
  const openPanel = (on) => {
    panel.hidden = !on;
    mainBtn.setAttribute('aria-expanded', String(on));
  };
  // the dock says who is in the bay when the visit starts, then keeps to its round dot (it opens
  // again under the pointer or the finger): never in the way of the page
  const first = !kept;
  if (first) setTimeout(() => dock.classList.add('is-mini'), phone ? 4500 : 6500);
  else dock.classList.add('is-mini');
  mainBtn.addEventListener('click', () => openPanel(panel.hidden));
  const keep = () => {
    write(sessionStorage, KEY.visit, visit);
    write(localStorage, KEY.last, { car: visit.car, paint: visit.paint });
  };
  dock.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b || gone) return;
    if (b.dataset.imPaint) {
      visit = { ...visit, paint: b.dataset.imPaint };
      keep();
      stage.car.setPaint?.(paintOf().color);
      label();
      aim();
      wake(400);
    } else if ('imNext' in b.dataset) {
      // the next car of the list takes the bay: the scene is built again around it
      b.disabled = true;
      b.textContent = 'La voiture arrive…';
      const i = CFG.cars.findIndex((c) => c.id === visit.car);
      const next = CFG.cars[(i + 1) % CFG.cars.length].id;
      try {
        const [c2, s2] = await mount(next);
        const old = [canvas, stage];
        old[0].removeEventListener('webglcontextlost', onLost);
        visit = { ...visit, car: next };
        keep();
        [canvas, stage] = [c2, s2];
        dress();
        old[0].replaceWith(canvas);
        old[1].renderer.dispose();
        old[1].renderer.forceContextLoss?.();
        canvas.addEventListener('webglcontextlost', onLost);
        stableH = 0;
        size();
        aim();
        label();
        wake(1200);
      } catch (err) {
        console.warn('[immersion] car not loaded', err);
      }
      b.disabled = false;
      b.textContent = 'Autre voiture';
    } else if ('imExplore' in b.dataset) setExplore(true);
    else if ('imOff' in b.dataset) {
      write(localStorage, KEY.pref, 'off');
      stop();
      dock.remove();
      pad.remove();
      back.remove();
    }
  });

  // ------------------------------------------------------------------ « Explorer en 3D »
  function setExplore(on) {
    // a step back, a little above: the whole car in the picture
    explore = on ? { a: cur.a, r: clamp(Math.max(cur.r, fit.L * 1.18), fit.L * 0.75, 7.2), y: clamp(Math.max(cur.y, fit.H * 1.05), 0.5, 3.4) } : null;
    html.classList.toggle('immersion-explore', on);
    stage.setMaxDpr(on ? DPR.explore : DPR.page);
    pad.hidden = !on;
    back.hidden = !on;
    openPanel(false);
    aim();
    wake(900);
    if (on) back.focus({ preventScroll: true });
    else mainBtn.focus({ preventScroll: true });
  }
  back.addEventListener('click', () => setExplore(false));
  addEventListener('keydown', (e) => e.key === 'Escape' && explore && setExplore(false));
  let drag = null;
  pad.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, y: e.clientY };
    pad.setPointerCapture(e.pointerId);
  });
  pad.addEventListener('pointermove', (e) => {
    if (!drag || !explore) return;
    explore.a = wrapAngle(explore.a + (e.clientX - drag.x) * 0.0062);
    explore.y = clamp(explore.y + (e.clientY - drag.y) * 0.012, 0.35, 3.6);
    drag = { x: e.clientX, y: e.clientY };
    aim();
    wake();
  });
  const drop = () => (drag = null);
  pad.addEventListener('pointerup', drop);
  pad.addEventListener('pointercancel', drop);
  pad.addEventListener(
    'wheel',
    (e) => {
      if (!explore) return;
      e.preventDefault();
      explore.r = clamp(explore.r + e.deltaY * 0.004, fit.L * 0.62, 7.6);
      aim();
      wake();
    },
    { passive: false }
  );

  const api = {
    stop,
    get visit() {
      return visit;
    },
    get drawn() {
      return drawn;
    },
  };
  window.__immersion = api;
  return api;
}
