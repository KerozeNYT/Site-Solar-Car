import * as THREE from 'three';

/*
 * The engine of the living workshop: an HDR picture, its halo (a cascade of blurs) and a final
 * picture (tone curve, colours, vignette, grain). The floor mirrors the scene through a second
 * camera under it.
 *
 * Two paces. While something moves, the 3D is drawn at a resolution the device keeps up with
 * (`scale`, adapted to the real time between frames). As soon as everything rests, the same view
 * is drawn again at the screen's full resolution, moved by a fraction of a pixel each time, and
 * averaged: the picture settles into a perfectly clean one, then nothing more is computed (no
 * battery spent on a still picture).
 */
export const TIERS = {
  // `px`: most pixels of the final picture; `move`: most pixels drawn while moving
  ultra: { dpr: 2, px: 8.4e6, move: 3.7e6, msaa: 4, bloom: 6, mirror: 0.6, envEvery: 2, envSize: 128, dust: 900, still: 24 },
  high: { dpr: 2, px: 5.2e6, move: 2.2e6, msaa: 4, bloom: 5, mirror: 0.45, envEvery: 3, envSize: 96, dust: 600, still: 16 },
  mobile: { dpr: 2, px: 2.4e6, move: 1.2e6, msaa: 2, bloom: 5, mirror: 0.36, envEvery: 4, envSize: 64, dust: 320, still: 12 },
  lite: { dpr: 1.25, px: 1.1e6, move: 0.7e6, msaa: 0, bloom: 4, mirror: 0, envEvery: 8, envSize: 64, dust: 120, still: 8 },
};

export function pickTier() {
  const q = /[?&]q=(\w+)/.exec(location.search)?.[1];
  if (TIERS[q]) return q;
  const touch = matchMedia('(pointer: coarse)').matches;
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 8;
  if (touch) return mem <= 3 || (cores <= 4 && /Android/.test(navigator.userAgent)) ? 'lite' : 'mobile';
  return cores >= 8 && mem >= 8 ? 'ultra' : 'high';
}

const quad = new THREE.BufferGeometry();
quad.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
quad.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';

class Pass {
  constructor(frag, uniforms, extra = {}) {
    this.mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...extra });
    this.mesh = new THREE.Mesh(quad, this.mat);
    this.mesh.frustumCulled = false;
    this.scene = new THREE.Scene();
    this.scene.add(this.mesh);
  }
  get u() {
    return this.mat.uniforms;
  }
  render(r, cam, target) {
    r.setRenderTarget(target);
    r.render(this.scene, cam);
  }
}

// a spread of sub-pixel positions (Halton 2, 3)
const halton = (i, b) => {
  let f = 1;
  let r = 0;
  while (i > 0) {
    f /= b;
    r += f * (i % b);
    i = Math.floor(i / b);
  }
  return r;
};

export class Engine {
  constructor(canvas, tierName, over = {}) {
    this.tierName = tierName;
    this.tier = { ...TIERS[tierName], ...over };
    this.fixed = Object.keys(over).length > 0; // chosen by hand (tests): nothing adapts
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, depth: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!over.keep }));
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.NoToneMapping;
    r.localClippingEnabled = true;
    r.autoClear = true;
    r.setClearColor(0x000000, 1);
    r.info.autoReset = false;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.03, 200);
    this.camera.layers.enable(1); // layer 1: what the floor does not mirror
    this.scene.add(this.camera);
    this.mirrorCam = new THREE.PerspectiveCamera();
    this.flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.w = this.h = 1;
    this.scale = 1;
    this.offset = [0, 0];
    this.post = { bloom: 0.35, exposure: 1.4, vignette: 0.3, ca: 0, sat: 1.04, fade: 0, warp: 0 };
    this.samples = 0; // how many pictures the resting average holds
    this.frames = [];
    this.spent = this.stalls = this.crawls = 0; // adapt()
    this.buildTargets();
    this.buildPost();
  }

  target(w, h, opts = {}) {
    return new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: THREE.HalfFloatType, depthBuffer: false, stencilBuffer: false, ...opts });
  }

  buildTargets() {
    this.main = this.target(4, 4, { samples: this.tier.msaa, depthBuffer: true });
    this.mirror = this.tier.mirror ? this.target(4, 4, { depthBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }) : null;
    this.levels = Array.from({ length: this.tier.bloom }, () => this.target(4, 4));
    this.sum = this.target(4, 4); // the resting average
  }

  buildPost() {
    this.down = new Pass(
      /* glsl */ `
      varying vec2 vUv; uniform sampler2D tex; uniform vec2 px; uniform float first; uniform float thr;
      vec3 s(vec2 o){ vec3 c = texture2D(tex, vUv + o * px).rgb; return dot(c, vec3(1.)) >= 0. ? min(c, vec3(40.)) : vec3(0.); }
      vec3 k(vec3 c){ return c / (1. + max(c.r, max(c.g, c.b))); }
      void main(){
        vec3 a=s(vec2(-2,2)),b=s(vec2(0,2)),c=s(vec2(2,2)),d=s(vec2(-2,0)),e=s(vec2(0)),f=s(vec2(2,0)),g=s(vec2(-2,-2)),h=s(vec2(0,-2)),i=s(vec2(2,-2)),j=s(vec2(-1,1)),l=s(vec2(1,1)),m=s(vec2(-1,-1)),n=s(vec2(1,-1));
        vec3 o;
        if (first > .5) {
          vec3 q0=k((j+l+m+n)*.25),q1=k((a+b+d+e)*.25),q2=k((b+c+e+f)*.25),q3=k((d+e+g+h)*.25),q4=k((e+f+h+i)*.25);
          o = q0*.5 + (q1+q2+q3+q4)*.125; o = o / max(1e-4, 1. - max(o.r, max(o.g, o.b)));
          float l1 = max(o.r, max(o.g, o.b)); float kn = clamp((l1 - thr) / thr, 0., 1.); o *= kn * kn * .9 + .02;
        } else o = e*.125 + (a+c+g+i)*.03125 + (b+d+f+h)*.0625 + (j+l+m+n)*.125;
        gl_FragColor = vec4(max(o, 0.), 1.);
      }`,
      { tex: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 }, thr: { value: 0.9 } }
    );
    this.up = new Pass(
      /* glsl */ `
      varying vec2 vUv; uniform sampler2D tex; uniform vec2 px; uniform float amt;
      vec3 s(float x, float y){ return texture2D(tex, vUv + vec2(x, y) * px).rgb; }
      void main(){
        vec3 o = s(0.,0.)*4. + (s(-1.,0.)+s(1.,0.)+s(0.,1.)+s(0.,-1.))*2. + s(-1.,1.)+s(1.,1.)+s(-1.,-1.)+s(1.,-1.);
        gl_FragColor = vec4(o / 16. * amt, 1.);
      }`,
      { tex: { value: null }, px: { value: new THREE.Vector2() }, amt: { value: 1 } },
      { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true }
    );
    this.final = new Pass(
      /* glsl */ `
      varying vec2 vUv; uniform sampler2D tex, halo; uniform float bloom, exposure, vignette, ca, sat, fade, time, aspect, warp, soft; uniform vec2 focus, px;
      vec3 aces(vec3 v){
        v = mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777) * v;
        vec3 a = v*(v+.0245786)-.000090537, b = v*(.983729*v+.4329510)+.238081; v = a/b;
        return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v, 0., 1.);
      }
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
      void main(){
        vec2 d = vUv - focus; vec2 uv = vUv; vec3 c;
        if (warp > .002) { // a flight between two places: the picture drawn out from its centre
          vec3 acc = vec3(0.); float w = 0.; float j = h(vUv * 917. + time);
          for (int i = 0; i < 8; i++) { float t = (float(i) + j) / 8.; float k = 1. - warp * .2 * t; float g = 1. - t * .55; acc += texture2D(tex, focus + d * k).rgb * g; w += g; }
          c = acc / w;
        } else if (ca > .0001) { vec2 a = d * dot(d, d) * ca; c = vec3(texture2D(tex, uv + a).r, texture2D(tex, uv).g, texture2D(tex, uv - a).b); }
        else c = texture2D(tex, uv).rgb;
        if (soft > .01) { // drawn below the screen's resolution: the edges crisped back
          vec3 n = texture2D(tex, uv + vec2(0., px.y)).rgb + texture2D(tex, uv - vec2(0., px.y)).rgb + texture2D(tex, uv + vec2(px.x, 0.)).rgb + texture2D(tex, uv - vec2(px.x, 0.)).rgb;
          vec3 hi = max(c, n * .25); c = clamp(c + (c - n * .25) * soft, c * .6, hi * 1.5);
        }
        c += texture2D(halo, uv).rgb * bloom;
        c *= exposure;
        c = aces(c * 1.15);
        float l = dot(c, vec3(.2126,.7152,.0722));
        c = mix(vec3(l), c, sat);
        vec2 v = (vUv - .5) * vec2(min(aspect, 1.6) * .8, 1.);
        c *= 1. - vignette * smoothstep(.18, 1.05, dot(v, v) * 2.4);
        c = mix(c, vec3(0.), fade);
        c = pow(max(c, 0.), vec3(1. / 2.2));
        c += (h(vUv * 731. + fract(time) * 17.) - .5) * .009;
        gl_FragColor = vec4(c, 1.);
      }`,
      {
        tex: { value: null }, halo: { value: null }, bloom: { value: 0.4 }, exposure: { value: 1 }, vignette: { value: 0.3 }, ca: { value: 0 }, sat: { value: 1 }, fade: { value: 0 }, warp: { value: 0 }, soft: { value: 0 },
        time: { value: 0 }, aspect: { value: 1 }, focus: { value: new THREE.Vector2(0.5, 0.5) }, px: { value: new THREE.Vector2(1, 1) },
      },
      { blending: THREE.CustomBlending, blendSrc: THREE.ConstantAlphaFactor, blendDst: THREE.OneMinusConstantAlphaFactor, blendAlpha: 1, transparent: true }
    );
    this.copy = new Pass('varying vec2 vUv; uniform sampler2D tex; void main(){ gl_FragColor = vec4(texture2D(tex, vUv).rgb, 1.); }', { tex: { value: null } });
  }

  /** the canvas always has the screen's resolution (within the budget); the 3D follows `scale` */
  resize(w, h) {
    this.w = w;
    this.h = h;
    const t = this.tier;
    const dpr = Math.min(window.devicePixelRatio || 1, t.dpr, Math.sqrt(t.px / Math.max(1, w * h)));
    const r = this.renderer;
    r.setPixelRatio(dpr);
    r.setSize(w, h, false);
    this.cw = Math.floor(w * dpr);
    this.ch = Math.floor(h * dpr);
    this.moveCap = Math.min(1, Math.sqrt(t.move / (this.cw * this.ch)));
    this.sum.setSize(this.cw, this.ch);
    this.samples = 0;
    this.still?.dispose();
    this.still = null;
    this.size(this.moveCap * this.scale);
  }
  size(s) {
    this.s = s;
    const W = Math.max(2, Math.round(this.cw * s));
    const H = Math.max(2, Math.round(this.ch * s));
    if (this.main.width === W && this.main.height === H) return;
    this.main.setSize(W, H);
    if (this.mirror) this.mirror.setSize(Math.max(8, (W * this.tier.mirror) | 0), Math.max(8, (H * this.tier.mirror) | 0));
    let x = W;
    let y = H;
    for (const l of this.levels) {
      x = Math.max(2, x >> 1);
      y = Math.max(2, y >> 1);
      l.setSize(x, y);
    }
  }

  /**
   * The camera frames a picture of a given shape (16:9, or 9:16 on a tall screen) that covers the
   * window, like a photo with `object-fit: cover`: the posters, the home film and the live 3D line
   * up on every screen. `ox`, `oy`: where the subject sits in that picture.
   */
  view(pos, look, fov, roll, ox, oy) {
    const c = this.camera;
    c.position.copy(pos);
    c.up.set(0, 1, 0);
    c.lookAt(look);
    if (roll) c.rotateZ(roll);
    c.fov = fov;
    const { w, h } = this;
    const R = w >= h ? 16 / 9 : 9 / 16;
    const fw = Math.max(w, h * R);
    const fh = fw / R;
    c.aspect = R;
    this.frame = { fw, fh, x: (fw - w) / 2, y: (fh - h) / 2 };
    this.offset[0] = ox;
    this.offset[1] = oy;
    c.updateMatrixWorld();
  }
  place(jx, jy) {
    const { fw, fh, x, y } = this.frame;
    const px = this.w / this.pw;
    this.camera.setViewOffset(fw, fh, x - this.offset[0] * fw + jx * px, y - this.offset[1] * fh + jy * px, this.w, this.h);
  }

  drawMirror(floor) {
    const c = this.camera;
    const m = this.mirrorCam;
    if (!this.mirror || this.noMirror || c.position.y < 0.02) return;
    const e = c.matrixWorld.elements;
    m.matrixAutoUpdate = false;
    m.matrixWorld.copy(c.matrixWorld);
    const me = m.matrixWorld.elements;
    // the camera's frame reflected (y -> -y), then its vertical axis turned to keep it direct
    me[1] = -e[1];
    me[5] = -e[5];
    me[9] = -e[9];
    me[13] = -e[13];
    me[4] = -me[4];
    me[5] = -me[5];
    me[6] = -me[6];
    m.matrixWorldInverse.copy(m.matrixWorld).invert();
    m.projectionMatrix.copy(c.projectionMatrix);
    const p = m.projectionMatrix.elements;
    p[9] = -p[9];
    // oblique near plane: nothing below the floor
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0).applyMatrix4(m.matrixWorldInverse);
    const cp = new THREE.Vector4(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const q = new THREE.Vector4((Math.sign(cp.x) + p[8]) / p[0], (Math.sign(cp.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]);
    cp.multiplyScalar(2 / cp.dot(q));
    p[2] = cp.x;
    p[6] = cp.y;
    p[10] = cp.z + 1;
    p[14] = cp.w;
    m.projectionMatrixInverse.copy(m.projectionMatrix).invert();
    const vis = floor.visible;
    floor.visible = false;
    this.renderer.setRenderTarget(this.mirror);
    this.renderer.clear();
    const upd = m.matrixWorldAutoUpdate;
    m.matrixWorldAutoUpdate = false;
    this.renderer.render(this.scene, m);
    m.matrixWorldAutoUpdate = upd;
    floor.visible = vis;
  }

  /** chooses the picture to draw: `rest`, it does not change any more and is averaged with the
   * previous ones, at the screen's resolution; otherwise the live one */
  begin(rest = false) {
    this.rest = rest;
    if (rest) {
      this.still ||= this.target(this.cw, this.ch, { depthBuffer: true });
      this.pw = this.cw;
      this.ph = this.ch;
      const i = this.samples + 1;
      this.place(halton(i, 2) - 0.5, halton(i, 3) - 0.5);
    } else {
      this.samples = 0;
      this.size(this.moveCap * this.scale);
      this.pw = this.main.width;
      this.ph = this.main.height;
      this.place(0, 0);
    }
  }
  draw(time, floor) {
    const r = this.renderer;
    const rest = this.rest;
    const into = rest ? this.still : this.main;
    r.info.reset();
    this.drawMirror(floor);
    r.setRenderTarget(into);
    r.clear();
    r.render(this.scene, this.camera);
    const n = this.levels.length;
    let src = into;
    for (let i = 0; i < n; i++) {
      this.down.u.tex.value = src.texture;
      this.down.u.px.value.set(1 / src.width, 1 / src.height);
      this.down.u.first.value = i === 0 ? 1 : 0;
      this.down.render(r, this.flat, this.levels[i]);
      src = this.levels[i];
    }
    const ac = r.autoClear;
    r.autoClear = false;
    for (let i = n - 1; i > 0; i--) {
      this.up.u.tex.value = this.levels[i].texture;
      this.up.u.px.value.set(1 / this.levels[i].width, 1 / this.levels[i].height);
      this.up.u.amt.value = 0.92;
      this.up.render(r, this.flat, this.levels[i - 1]);
    }
    const u = this.final.u;
    const P = this.post;
    u.tex.value = into.texture;
    u.halo.value = this.levels[0].texture;
    for (const k of ['bloom', 'exposure', 'vignette', 'ca', 'sat', 'fade', 'warp']) u[k].value = P[k];
    u.soft.value = rest ? 0 : Math.max(0, 1 - this.s) * 0.5;
    u.px.value.set(1 / this.pw, 1 / this.ph);
    u.time.value = rest ? this.samples * 0.137 : time % 100;
    u.aspect.value = this.w / this.h;
    u.focus.value.set(0.5 + this.offset[0], 0.5 - this.offset[1]);
    this.final.mat.blendAlpha = rest ? 1 / (this.samples + 1) : 1;
    this.final.render(r, this.flat, rest ? this.sum : null);
    if (rest) {
      this.samples++;
      this.copy.u.tex.value = this.sum.texture;
      this.copy.render(r, this.flat, null);
    }
    r.autoClear = ac;
  }

  /** the pictures come too slowly: less resolution first, then the floor's mirror. True when nothing
   *  helps: the still pictures do better */
  adapt(dt) {
    if (this.fixed || document.hidden) return false;
    // a stall (a shader compiled, a tab switched) says nothing about the steady pace; five in a row do
    if (dt > 0.25) {
      this.stalls = dt < 3 ? this.stalls + 1 : 0;
      if (this.stalls < 5) return false;
      this.stalls = this.spent = 0;
      this.frames = [];
      return this.crawl();
    }
    this.stalls = 0;
    this.frames.push(dt);
    this.spent += dt;
    const n = this.frames.length;
    if (n < 40 && (n < 12 || this.spent < 1.6)) return false;
    const mid = this.frames.sort((a, b) => a - b)[n >> 1];
    this.frames = [];
    this.spent = 0;
    if (mid > 1 / 12) return this.crawl();
    this.crawls = 0;
    if (mid > (this.held ? 1 / 27 : 1 / 40)) {
      this.quick = 0;
      this.full ??= this.scale;
      this.top = Math.min(this.top || 1, this.scale - 0.02);
      if (this.scale > 0.52) this.scale = Math.max(0.5, this.scale * (mid > 1 / 24 ? 0.75 : 0.87));
      else if (!this.held && mid < 1 / 27) {
        // thirty pictures a second whatever the resolution: a phone or a laptop that saves its battery
        // holds the pace there. The resolution is given back
        this.held = true;
        this.scale = this.top = this.full;
      } else if (this.mirror && !this.noMirror) this.noMirror = true;
    } else if (mid < 1 / 55 && this.scale < (this.top || 1)) {
      // steadily quick: a little sharper again
      if ((this.quick = (this.quick || 0) + 1) > 2) {
        this.quick = 0;
        this.scale = Math.min(this.top || 1, this.scale * 1.08);
      }
    }
    return false;
  }
  /** a long moment under twelve pictures a second: less, then the least of everything, then true */
  crawl() {
    this.quick = 0;
    this.crawls++;
    if (this.crawls < 2) {
      this.scale = Math.max(0.5, this.scale * 0.75);
      return false;
    }
    if (this.least) return true;
    this.crawls = 0;
    this.least = this.noMirror = true;
    this.scale = this.top = 0.5;
    return false;
  }
  dispose() {
    for (const t of [this.main, this.still, this.mirror, this.sum, ...this.levels]) t?.dispose();
    this.renderer.dispose();
  }
}
export { THREE, Pass };
