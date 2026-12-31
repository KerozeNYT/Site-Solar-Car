/**
 * « Photos en relief » (asked by the workshop on 30 December 2026: « toutes les photos du site
 * peuvent avoir un effet 3D ? »). Every real photo becomes a window: the car stands out from the
 * wall, the field and the sky when the page scrolls, when the mouse moves, when the phone tilts.
 *
 * The photo itself is never touched: the <img> stays in the page (search engines, no script, no
 * graphics card, reduced motion, data saver) and a canvas of the same size is laid over it once it
 * nears the screen. At rest, seen from the front, the canvas shows exactly the photo.
 *
 * How: scripts/relief.py prepares, once and offline, one small file per photo (about 10 KB,
 * public/img/relief/<photo>.webp): what lies behind the car | the outline of the car | the depth of
 * the car above the depth of the background. The fragment shader below looks for the point of each
 * surface that a slightly displaced eye would see. Nothing is invented on the car; the thin strip of
 * background that appears along its outline is filled from what surrounds it.
 *
 * One WebGL2 context for the whole page (phones allow very few), drawn then copied into the canvas of
 * each photo on screen. Nothing is drawn while nothing moves.
 */
import { createGovernor } from './perf.js';

const VERTEX = `#version 300 es
in vec2 a;out vec2 v;void main(){v=a*.5+.5;v.y=1.-v.y;gl_Position=vec4(a,0.,1.);}`;

// Q: the photo, R: its relief file, F: the part of the photo in the frame (corner, size), E: the eye
// (sideways, up and down, forwards), T: a tile of the relief file in pixels, S: a car stands out
const FRAGMENT = `#version 300 es
precision highp float;
in vec2 v;out vec4 o;
uniform sampler2D Q,R;uniform vec4 F;uniform vec3 E;uniform vec2 T;uniform float S,X;
vec2 fold(vec2 q){return 1.-abs(1.-mod(q,2.));}
vec4 tile(vec2 q,vec2 at,vec2 size){return texture(R,(at+clamp(fold(q)*size,vec2(.5),size-.5))/vec2(textureSize(R,0)));}
float ground(vec2 q){return tile(q,S>.5?vec2(2.*T.x,.5*T.y):vec2(0.),.5*T).r-.5;}
float body(vec2 q){return tile(q,vec2(2.*T.x,0.),.5*T).r-.5;}
float outline(vec2 q){return tile(q,vec2(T.x,0.),T).r;}
void main(){
  vec2 p=F.xy+v*F.zw,k=E.xy+E.z*(p-F.xy-.5*F.zw),b=p,f=p;
  for(int i=0;i<6;i++)b=mix(b,p+k*ground(b),i<3?1.:.6);
  vec3 c=texture(Q,fold(b),X).rgb;
  if(S>.5){
    for(int i=0;i<4;i++)f=p+k*body(f);
    float a=smoothstep(.1,.9,outline(f)),l=length(k);
    if(a<1.&&l>1e-5){
      vec2 n=k/l*vec2(.004);
      float h=max(outline(b),max(outline(b+n),outline(b-n)));
      c=mix(c,tile(b,vec2(0.),T).rgb,smoothstep(.02,.3,h)*smoothstep(0.,.006,l));
    }
    c=mix(c,texture(Q,fold(f),X).rgb,a);
  }
  o=vec4(c,1.);
}`;

/** the shared painter: textures in, one picture out */
export function createPainter({ software = false } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, failIfMajorPerformanceCaveat: !software });
  if (!gl) return null;
  let u = null;
  let alive = true;
  const build = () => {
    const shader = (type, source) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, source);
      gl.compileShader(s);
      return s;
    };
    const program = gl.createProgram();
    gl.attachShader(program, shader(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAGMENT));
    gl.bindAttribLocation(program, 0, 'a');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    u = Object.fromEntries(['Q', 'R', 'F', 'E', 'T', 'S', 'X'].map((n) => [n, gl.getUniformLocation(program, n)]));
    gl.uniform1i(u.Q, 0);
    gl.uniform1i(u.R, 1);
    return true;
  };
  if (!build()) return null;
  const texture = (source, unit, mip) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source);
    if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  const painter = {
    canvas,
    limit: gl.getParameter(gl.MAX_TEXTURE_SIZE),
    get alive() {
      return alive;
    },
    /** the photo and its relief file, sent to the graphics card */
    load(photo, relief, ratio) {
      const subject = relief.width / relief.height > ratio * 1.6;
      return {
        photo: texture(photo, 0, true),
        relief: texture(relief, 1, false),
        ratio,
        subject,
        tile: subject ? [relief.width / 2.5, relief.height] : [relief.width * 2, relief.height * 2],
      };
    },
    free(scene) {
      gl.deleteTexture(scene.photo);
      gl.deleteTexture(scene.relief);
    },
    /** draws `scene` in a frame of w × h pixels. `eye` { x, y, z }: how far it has moved, 1 = the
     * photo's own shift of `strength` (part of the frame's width); `focus`: object-position (0…1) */
    draw(scene, w, h, eye, strength, zoom, focus) {
      if (canvas.width < w) canvas.width = w;
      if (canvas.height < h) canvas.height = h;
      const r = w / h;
      const fw = Math.min(1, r / scene.ratio) / zoom;
      const fh = Math.min(1, scene.ratio / r) / zoom;
      const inside = (size, at) => (1 - size * zoom) * at + (size * (zoom - 1)) / 2;
      gl.viewport(0, 0, w, h);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, scene.photo);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, scene.relief);
      gl.uniform4f(u.F, inside(fw, focus[0]), inside(fh, focus[1]), fw, fh);
      gl.uniform3f(u.E, eye.x * strength * fw, eye.y * strength * fw * scene.ratio, eye.z * strength);
      gl.uniform2f(u.T, scene.tile[0], scene.tile[1]);
      gl.uniform1f(u.S, scene.subject ? 1 : 0);
      gl.uniform1f(u.X, -0.6);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    lose: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  };
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    alive = false;
    painter.onlost?.();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    alive = build();
    if (alive) painter.onrestored?.();
  });
  return painter;
}

/** the relief file that goes with the version of the photo the browser chose:
 * …/porsche-911-detailing-960.webp, …-wide-1600.webp, …-phone.avif */
export const reliefName = (src) => (/\/realisations\/([a-z0-9-]+?)(?:-(?:320|640|960|1280|1600))?\.(?:webp|avif)(?:$|\?)/.exec(src) || [])[1];

/** a picture of the site, decoded away from the page's own thread. The photo is already in the
 * browser's cache (the page shows it): asked again by its address, it keeps its real size, which an
 * <img> with a srcset does not give */
export async function decoded(address) {
  const answer = await fetch(address, { cache: 'force-cache' });
  if (!answer.ok) throw new Error(`${address} ${answer.status}`);
  return createImageBitmap(await answer.blob());
}

const clamp = (x, a = -1, b = 1) => Math.min(b, Math.max(a, x));

/**
 * The phone in the hand is the eye: tilted, it looks a little more to the side. `onLook(x, y)` from
 * -1 to 1 around the way the phone is usually held, which is learnt slowly. Android gives the sensor
 * without asking; an iPhone only answers when this is called from a tap, and stays quiet otherwise.
 * Returns the function that stops it, or null when there is no sensor.
 */
export async function followTilt(onLook, { range = 16 } = {}) {
  const Sensor = window.DeviceOrientationEvent;
  if (!Sensor) return null;
  if (typeof Sensor.requestPermission === 'function') {
    try {
      if ((await Sensor.requestPermission()) !== 'granted') return null;
    } catch {
      return null;
    }
  }
  let rest = null;
  let seen = false;
  const read = (e) => {
    if (e.beta == null || e.gamma == null) return;
    seen = true;
    const angle = screen.orientation?.angle ?? 0;
    let side = e.gamma;
    let front = e.beta;
    if (angle === 90) [side, front] = [e.beta, -e.gamma];
    else if (angle === 270) [side, front] = [-e.beta, e.gamma];
    // picked up, put down, turned over: start again from there
    if (!rest || Math.abs(side - rest.side) > 50 || Math.abs(front - rest.front) > 50) rest = { side, front };
    rest.side += (side - rest.side) * 0.004;
    rest.front += (front - rest.front) * 0.004;
    onLook(clamp((side - rest.side) / range), clamp((front - rest.front) / range));
  };
  addEventListener('deviceorientation', read);
  const stop = () => removeEventListener('deviceorientation', read);
  await new Promise((ok) => setTimeout(ok, 800));
  if (seen) return stop;
  stop();
  return null;
}

const soft = (t) => 1 - (1 - clamp(t, 0, 1)) ** 3;
const idle = (fn) => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 700 }) : setTimeout(fn, 60));

const STRENGTH = 0.08; // the farthest point moves by half of it, on each side: 4 % of the frame's width
const WAKE = 1100; // ms: the photo takes its relief

/**
 * Gives its relief to each <img> of `images` as it nears the screen. Returns null without a graphics
 * card (the photos stay as they are), else { add, watch, focusOn, askTilt, tilting, stop }.
 */
export function startRelief(images, { software = false } = {}) {
  if (!('createImageBitmap' in window) || !('IntersectionObserver' in window)) return null;
  const painter = createPainter({ software });
  if (!painter) return null;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  // photos kept ready on the graphics card; dots drawn for one photo, at most
  const live = fine ? 6 : 4;
  const dots = fine ? 1.6e6 : 1.1e6;
  // on a phone the picture is drawn lighter while it moves, then once more in full when it rests
  const light = fine ? 1 : 0.72;
  const photos = new Map();
  const near = new Set();
  let scale = 1;
  let raf = 0;
  let last = 0;
  let mouse = null;
  let tilt = null;
  let stage = null;
  let stopped = false;

  const governor = createGovernor(
    [
      { budget: 28, apply: () => (scale = 0.78) },
      { budget: 32, apply: () => (scale = 0.6) },
      { budget: 40, apply: () => stop() },
    ],
    { samples: 40 }
  );

  const wake = () => {
    if (!raf && !stopped) raf = requestAnimationFrame(frame);
  };

  // ------------------------------------------------------------- one photo
  async function prepare(p) {
    if (p.scene || p.busy || p.failed || !painter.alive || stopped) return;
    const { img } = p;
    if (!img.complete || !img.naturalWidth) return; // its « load » calls again
    const src = img.currentSrc || img.src;
    const name = reliefName(src);
    if (!name) return void (p.failed = true);
    p.busy = true;
    try {
      const [relief, photo] = await Promise.all([decoded(`/img/relief/${name}.webp`), decoded(src)]);
      await new Promise((ok) => idle(ok));
      const current = (img.currentSrc || img.src) === src;
      if (painter.alive && !stopped && current && near.has(p) && Math.max(relief.width, photo.width) <= painter.limit) {
        // room for this one: the farthest photo gives its place back
        const kept = [...photos.values()].filter((x) => x.scene);
        if (kept.length >= live) {
          const far = (x) => {
            const b = x.img.getBoundingClientRect();
            return Math.hypot(b.left + b.width / 2 - innerWidth / 2, b.top + b.height / 2 - innerHeight / 2) + (stage && !stage.contains(x.img) ? 1e6 : 0);
          };
          release(kept.sort((a, b) => far(b) - far(a))[0]);
        }
        p.scene = painter.load(photo, relief, photo.width / photo.height);
        p.dots = photo.width * photo.height;
        p.src = src;
        place(p);
      }
      relief.close();
      photo.close();
    } catch (err) {
      p.failed = true;
      console.warn('[relief] photo kept flat', err);
    }
    p.busy = false;
    if (p.scene) wake();
    else if (!p.failed && near.has(p)) prepare(p);
  }

  function release(p) {
    if (p.scene && painter.alive) painter.free(p.scene);
    p.scene = null;
    p.shown = false;
    p.start = 0;
    if (p.canvas) {
      p.canvas.width = p.canvas.height = 0; // Safari only gives the memory of a thrown-away canvas back much later
      p.canvas.remove();
    }
    p.canvas = null;
  }

  /** the canvas lies exactly over the photo, wherever the page put it */
  function place(p) {
    const { img } = p;
    const css = getComputedStyle(img);
    if (!p.canvas) {
      const beside = img.closest('picture') || img;
      // laid out from the photo's own box: what grows above in the page moves both together
      if (getComputedStyle(beside.parentElement).position === 'static') beside.parentElement.style.position = 'relative';
      p.canvas = document.createElement('canvas');
      p.canvas.className = 'relief';
      p.canvas.setAttribute('aria-hidden', 'true');
      p.canvas.hidden = true;
      p.ctx = p.canvas.getContext('2d', { alpha: false });
      beside.after(p.canvas);
      // a page header slowly zooms out (hero-drift): the canvas takes over from where it is
      p.from = css.transform === 'none' ? 1 : new DOMMatrix(css.transform).a;
    }
    const w = img.offsetWidth;
    const h = img.offsetHeight;
    if (!w || !h) return;
    Object.assign(p.canvas.style, { left: `${img.offsetLeft}px`, top: `${img.offsetTop}px`, width: `${w}px`, height: `${h}px`, borderRadius: css.borderRadius });
    const at = css.objectPosition.split(' ').map((x) => (x.endsWith('%') ? parseFloat(x) / 100 : 0.5));
    p.focus = css.objectFit === 'cover' ? [at[0] ?? 0.5, at[1] ?? 0.5] : [0.5, 0.5];
    p.w = w;
    p.h = h;
    size(p);
  }
  function size(p) {
    const density = Math.min(devicePixelRatio || 1, 3, Math.sqrt(Math.min(p.dots, p.limit || dots) / (p.w * p.h))) * scale;
    const w = Math.max(1, Math.round(p.w * density));
    const h = Math.max(1, Math.round(p.h * density));
    if (p.canvas.width !== w || p.canvas.height !== h) {
      p.canvas.width = w;
      p.canvas.height = h;
    }
    p.density = scale;
    p.last = null;
  }

  /** where the eye is for this photo, then its picture; true while something still moves */
  function step(p, now, dt) {
    const box = p.img.getBoundingClientRect();
    const vw = innerWidth;
    const vh = innerHeight;
    if (box.bottom < -40 || box.top > vh + 40 || box.right < -40 || box.left > vw + 40 || !box.width) return false;
    if (p.density !== scale) size(p);
    // it takes its relief once a good part of it is on screen, not at its first line
    if (!p.start) {
      const seen = (Math.min(box.bottom, vh) - Math.max(box.top, 0)) / Math.min(box.height, vh);
      if (seen < 0.3 || (Math.min(box.right, vw) - Math.max(box.left, 0)) / Math.min(box.width, vw) < 0.2) return false;
      p.start = now;
    }
    const age = now - p.start;
    const relief = soft(age / WAKE);
    // the frame goes by: what is far stays behind, and the eye comes a little closer
    const down = clamp((box.top + box.height / 2 - vh / 2) / (vh / 2 + box.height / 2));
    const side = clamp((box.left + box.width / 2 - vw / 2) / (vw / 2 + box.width / 2));
    let x = p.stage ? 0 : -side * 0.5;
    let y = p.stage ? 0 : -down;
    if (mouse) {
      x += clamp((mouse.x - box.left - box.width / 2) / (vw * 0.5));
      y += clamp((mouse.y - box.top - box.height / 2) / (vh * 0.5)) * 0.8;
    }
    if (tilt) {
      x -= tilt.x;
      y -= tilt.y;
    }
    // without a mouse, the first look slides sideways: that is what gives the depth away
    const swing = p.stage ? 7000 : WAKE * 1.7;
    if (!mouse && age < swing) x -= p.stage ? Math.sin((age / swing) * Math.PI * 2) * (1 - age / swing) * (tilt ? 0.3 : 1) : 1 - soft(age / swing);
    const ease = 1 - Math.exp(-dt / 90);
    p.x += (clamp(x) - p.x) * ease;
    // the scroll itself is followed without delay, the rest is smoothed
    p.y += (clamp(y) - p.y) * (mouse || tilt ? ease : 1);
    const settling = (age < swing && !mouse) || age < WAKE || Math.abs(clamp(x) - p.x) + Math.abs(clamp(y) - p.y) > 0.002;
    // full screen: the strip slides, each photo is a window going by
    const eye = { x: (p.x - (p.stage ? side * 1.6 : 0)) * relief, y: p.y * relief, z: (p.stage ? 0 : down * 0.9) * relief };
    const zoom = p.from + (1 + p.strength - p.from) * relief;
    // drawn again only for a change that can be seen (about a sixth of a pixel)
    const key = `${Math.round(eye.x * 64)} ${Math.round(eye.y * 64)} ${Math.round(eye.z * 32)} ${Math.round(zoom * 1000)}`;
    const changed = key !== p.last;
    p.still = changed ? 0 : p.still + dt;
    const rest = !p.sharp && p.still > 110;
    if (changed || rest) {
      p.last = key;
      p.sharp = light === 1 || rest;
      const { width: w, height: h } = p.canvas;
      const k = p.sharp ? 1 : light;
      const dw = Math.round(w * k);
      const dh = Math.round(h * k);
      // a photo wider than the screen: a turned phone also looks along it
      const focus = p.pan ? [clamp(p.focus[0] - eye.x * p.pan, 0, 1), p.focus[1]] : p.focus;
      painter.draw(p.scene, dw, dh, eye, p.strength, zoom, focus);
      p.ctx.drawImage(painter.canvas, 0, painter.canvas.height - dh, dw, dh, 0, 0, w, h);
      if (!p.shown) {
        p.shown = true;
        p.canvas.hidden = false;
      }
    }
    return settling || changed || !p.sharp;
  }

  function frame(now) {
    raf = 0;
    const dt = last ? Math.min(64, now - last) : 16;
    let moving = false;
    if (painter.alive) for (const p of near) if (p.scene && (!stage || stage.contains(p.img))) moving = step(p, now, dt) || moving;
    if (moving && last) governor.sample(now - last);
    last = moving ? now : 0;
    if (moving) wake();
  }

  function stop() {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(raf);
    sight.disconnect();
    sizes?.disconnect();
    for (const p of photos.values()) release(p);
    painter.lose();
  }

  // ------------------------------------------------------------- when
  const watch = (img, seen) => {
    const p = photos.get(img);
    if (!p) return;
    if (seen) {
      near.add(p);
      prepare(p);
    } else near.delete(p);
    wake();
  };
  const sight = new IntersectionObserver((entries) => entries.forEach((en) => watch(en.target, en.isIntersecting)), { rootMargin: '45% 0px' });
  const sizes =
    'ResizeObserver' in window
      ? new ResizeObserver((entries) => {
          for (const en of entries) {
            const p = photos.get(en.target);
            if (!p?.scene) continue;
            // the page chose another version of the photo (a window made wider): start again with it
            if ((p.img.currentSrc || p.img.src) !== p.src) {
              release(p);
              prepare(p);
            } else place(p);
          }
          wake();
        })
      : null;

  /** `strength` of the relief, `pan` along a cropped photo, `limit` of dots; `stage`: a photo of the
   * full-screen view (galerie.js), which says itself when it is near (`watch`) */
  function add(img, { strength = Number(img.dataset.relief) || STRENGTH, pan = 0, limit = 0, stage: onStage = false } = {}) {
    if (photos.has(img) || stopped) return;
    const p = { img, strength, pan, limit, stage: onStage, x: 0, y: 0, start: 0, still: 0, from: 1 };
    photos.set(img, p);
    // loaded late, or replaced by another photo of the same car (thumbnails of a card)
    img.addEventListener('load', () => {
      if (p.scene && (img.currentSrc || img.src) !== p.src) release(p);
      p.failed = false;
      if (near.has(p)) prepare(p);
    });
    if (!onStage) sight.observe(img);
    sizes?.observe(img);
  }
  images.forEach((img) => add(img));

  // (capture: the full-screen strip scrolls too, and a scroll does not bubble)
  addEventListener('scroll', wake, { passive: true, capture: true });
  addEventListener('resize', wake, { passive: true });
  if (fine) {
    addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType !== 'mouse') return;
        mouse = { x: e.clientX, y: e.clientY };
        wake();
      },
      { passive: true }
    );
    document.documentElement.addEventListener('pointerleave', () => {
      mouse = null;
      wake();
    });
  }
  painter.onlost = () => {
    for (const p of photos.values()) {
      p.scene = null;
      release(p);
    }
  };
  painter.onrestored = () => near.forEach(prepare);

  let tilting = null;
  const askTilt = async () => {
    tilting ||= await followTilt((x, y) => {
      tilt = { x, y };
      if (near.size) wake();
    });
    return !!tilting;
  };
  if (!fine) askTilt();

  return {
    add,
    watch,
    /** only the photos inside `el` are drawn (the full-screen view over the page); null: all */
    focusOn(el) {
      stage = el;
      wake();
    },
    forget(img) {
      const p = photos.get(img);
      if (!p) return;
      sizes?.unobserve(img);
      sight.unobserve(img);
      near.delete(p);
      release(p);
      photos.delete(img);
    },
    askTilt,
    get tilting() {
      return !!tilting;
    },
    get stopped() {
      return stopped;
    },
    stop,
  };
}
