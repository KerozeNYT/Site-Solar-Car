import * as THREE from 'three';

/*
 * Le moteur : une image HDR, son halo (bloom maison en cascade), et une image finale
 * (courbe de tons, couleurs, traînées de vitesse, vignette, grain). Le sol se reflète grâce à une
 * seconde caméra, sous le sol. Tout est réglable par niveau d'appareil, et le moteur baisse
 * lui-même la qualité si l'image ralentit.
 */
export const TIERS = {
  ultra: { dpr: 1.75, msaa: 4, bloom: 6, mirror: 0.6, field: 58, envEvery: 2, envSize: 128, dust: 1800, streaks: 520, rain: 2600 },
  high: { dpr: 1.4, msaa: 4, bloom: 5, mirror: 0.42, field: 46, envEvery: 3, envSize: 96, dust: 1100, streaks: 340, rain: 1500 },
  mobile: { dpr: 1.5, msaa: 2, bloom: 5, mirror: 0.34, field: 34, envEvery: 4, envSize: 64, dust: 700, streaks: 220, rain: 900 },
  lite: { dpr: 1, msaa: 0, bloom: 4, mirror: 0, field: 26, envEvery: 8, envSize: 64, dust: 300, streaks: 120, rain: 400 },
};

export function pickTier() {
  const q = /[?&]q=(\w+)/.exec(location.search)?.[1];
  if (TIERS[q]) return q;
  const touch = matchMedia('(pointer: coarse)').matches;
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 8;
  if (touch) return mem <= 3 || cores <= 4 && /Android/.test(navigator.userAgent) ? 'lite' : 'mobile';
  return cores >= 8 && mem >= 8 ? 'ultra' : 'high';
}

const quadGeo = new THREE.BufferGeometry();
quadGeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
quadGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
const FS_VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';

class Pass {
  constructor(frag, uniforms, extra = {}) {
    this.mat = new THREE.ShaderMaterial({ vertexShader: FS_VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...extra });
    this.mesh = new THREE.Mesh(quadGeo, this.mat);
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

export class Engine {
  constructor(canvas, tierName) {
    this.tierName = tierName;
    this.tier = { ...TIERS[tierName] };
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, depth: false, powerPreference: 'high-performance' }));
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.NoToneMapping;
    r.localClippingEnabled = true;
    r.autoClear = true;
    r.setClearColor(0x000000, 1);
    r.info.autoReset = false;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.03, 900);
    this.camera.layers.enable(1); // calque 1 : ce que le sol ne reflète pas
    this.scene.add(this.camera);
    this.mirrorCam = new THREE.PerspectiveCamera();
    this.mirrorMat = new THREE.Matrix4();
    this.fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.w = this.h = 1;
    this.offset = [0, 0];
    this.offsetNow = [0, 0];
    this.post = { bloom: 0.6, exposure: 1, vignette: 0.35, warp: 0, ca: 0.0, sat: 1, fade: 0, flash: 0, lift: new THREE.Color(0, 0, 0) };
    this.buildTargets();
    this.buildPost();
    this.onTier = null;
    this.frames = [];
  }

  rt(w, h, opts = {}) {
    return new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: THREE.HalfFloatType, depthBuffer: false, stencilBuffer: false, ...opts });
  }

  buildTargets() {
    this.main = this.rt(4, 4, { samples: this.tier.msaa, depthBuffer: true });
    this.mirror = this.tier.mirror ? this.rt(4, 4, { depthBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }) : null;
    this.levels = Array.from({ length: this.tier.bloom }, () => this.rt(4, 4));
  }

  buildPost() {
    // cascade : on réduit l'image en étages (13 lectures), puis on remonte en les additionnant
    this.down = new Pass(
      /* glsl */ `
      varying vec2 vUv; uniform sampler2D tex; uniform vec2 px; uniform float first; uniform float thr;
      vec3 s(vec2 o){ vec3 c = texture2D(tex, vUv + o * px).rgb; return min(c, vec3(40.)); }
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
      varying vec2 vUv; uniform sampler2D tex, bloomT; uniform float bloom, exposure, vignette, warp, ca, sat, fade, flash, time, aspect; uniform vec2 focus; uniform vec3 flashCol;
      vec3 aces(vec3 v){
        v = mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777) * v;
        vec3 a = v*(v+.0245786)-.000090537, b = v*(.983729*v+.4329510)+.238081; v = a/b;
        return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v, 0., 1.);
      }
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
      vec3 pick(vec2 uv){ return texture2D(tex, uv).rgb; }
      void main(){
        vec2 d = vUv - focus; vec2 uv = vUv;
        vec3 c;
        if (warp > .002) {
          // traînées : l'image étirée depuis le point de fuite
          vec3 acc = vec3(0.); float w = 0.; float j = h(vUv * 917. + time);
          for (int i = 0; i < 9; i++) { float t = (float(i) + j) / 9.; float k = 1. - warp * .22 * t; float g = 1. - t * .55;
            vec2 q = focus + d * k; float a = warp * .006 * t;
            acc += vec3(texture2D(tex, q + d * a).r, texture2D(tex, q).g, texture2D(tex, q - d * a).b) * g; w += g; }
          c = acc / w;
        } else {
          vec2 a = d * dot(d, d) * ca;
          c = vec3(pick(uv + a).r, pick(uv).g, pick(uv - a).b);
        }
        c += texture2D(bloomT, uv).rgb * bloom;
        c += flashCol * flash;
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
        tex: { value: null }, bloomT: { value: null }, bloom: { value: 0.6 }, exposure: { value: 1 }, vignette: { value: 0.3 }, warp: { value: 0 }, ca: { value: 0 }, sat: { value: 1 }, fade: { value: 0 }, flash: { value: 0 },
        flashCol: { value: new THREE.Color(1, 0.8, 0.55) }, time: { value: 0 }, aspect: { value: 1 }, focus: { value: new THREE.Vector2(0.5, 0.5) },
      }
    );
  }

  resize(w, h) {
    this.w = w;
    this.h = h;
    const dpr = Math.min(devicePixelRatio || 1, this.tier.dpr) * (this.scale || 1);
    const r = this.renderer;
    r.setPixelRatio(dpr);
    r.setSize(w, h, false);
    const W = Math.floor(w * dpr);
    const H = Math.floor(h * dpr);
    this.pw = W;
    this.ph = H;
    this.main.setSize(W, H);
    if (this.mirror) this.mirror.setSize(Math.max(8, (W * this.tier.mirror) | 0), Math.max(8, (H * this.tier.mirror) | 0));
    let x = W;
    let y = H;
    for (const l of this.levels) {
      x = Math.max(2, x >> 1);
      y = Math.max(2, y >> 1);
      l.setSize(x, y);
    }
    this.camera.aspect = w / h;
    this.applyOffset();
  }
  applyOffset() {
    const { w, h } = this;
    const [x, y] = this.offset;
    if (Math.abs(x) + Math.abs(y) > 1e-4) this.camera.setViewOffset(w, h, -x * w, -y * h, w, h);
    else this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
  }

  /** caméra : position, point visé, champ, roulis, décalage du sujet dans l'image */
  view(pos, look, fov, roll, ox, oy) {
    const c = this.camera;
    c.position.copy(pos);
    c.up.set(0, 1, 0);
    c.lookAt(look);
    if (roll) c.rotateZ(roll);
    c.fov = fov;
    this.offset[0] = ox;
    this.offset[1] = oy;
    this.applyOffset();
    c.updateMatrixWorld();
  }

  renderMirror(floor) {
    const c = this.camera;
    const m = this.mirrorCam;
    if (!this.mirror || c.position.y < 0.02) return;
    // la même vue, retournée sous le plan y = 0
    const e = c.matrixWorld.elements;
    m.matrixAutoUpdate = false;
    m.matrixWorld.copy(c.matrixWorld);
    const me = m.matrixWorld.elements;
    // réflexion du repère de la caméra (y -> -y), puis l'axe vertical retourné pour garder un repère direct
    me[1] = -e[1]; me[5] = -e[5]; me[9] = -e[9]; me[13] = -e[13];
    me[4] = -me[4]; me[5] = -me[5]; me[6] = -me[6];
    m.matrixWorldInverse.copy(m.matrixWorld).invert();
    m.projectionMatrix.copy(c.projectionMatrix);
    // l'image de cette caméra est retournée de haut en bas : corrigé dans la matrice
    const p = m.projectionMatrix.elements;
    p[9] = -p[9]; // décalage optique vertical
    // plan de coupe oblique : rien sous le sol
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.0).applyMatrix4(m.matrixWorldInverse);
    const cp = new THREE.Vector4(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const q = new THREE.Vector4((Math.sign(cp.x) + p[8]) / p[0], (Math.sign(cp.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]);
    cp.multiplyScalar(2 / cp.dot(q));
    p[2] = cp.x; p[6] = cp.y; p[10] = cp.z + 1; p[14] = cp.w;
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

  render(time, floor) {
    const r = this.renderer;
    r.info.reset();
    this.renderMirror(floor);
    r.setRenderTarget(this.main);
    r.clear();
    r.render(this.scene, this.camera);
    // halo
    const n = this.levels.length;
    let src = this.main;
    for (let i = 0; i < n; i++) {
      this.down.u.tex.value = src.texture;
      this.down.u.px.value.set(1 / src.width, 1 / src.height);
      this.down.u.first.value = i === 0 ? 1 : 0;
      this.down.render(r, this.fsCam, this.levels[i]);
      src = this.levels[i];
    }
    const ac = r.autoClear;
    r.autoClear = false;
    for (let i = n - 1; i > 0; i--) {
      this.up.u.tex.value = this.levels[i].texture;
      this.up.u.px.value.set(1.0 / this.levels[i].width, 1.0 / this.levels[i].height);
      this.up.u.amt.value = 0.92;
      this.up.render(r, this.fsCam, this.levels[i - 1]);
    }
    r.autoClear = ac;
    const u = this.final.u;
    const P = this.post;
    u.tex.value = this.main.texture;
    u.bloomT.value = this.levels[0].texture;
    u.bloom.value = P.bloom;
    u.exposure.value = P.exposure;
    u.vignette.value = P.vignette;
    u.warp.value = P.warp;
    u.ca.value = P.ca;
    u.sat.value = P.sat;
    u.fade.value = P.fade;
    u.flash.value = P.flash;
    u.time.value = time % 100;
    u.aspect.value = this.w / this.h;
    u.focus.value.set(0.5 + this.offset[0], 0.5 - this.offset[1]);
    this.final.render(r, this.fsCam, null);
  }

  /** l'image ralentit : on allège, par paliers, sans jamais rien couper de visible d'un coup */
  adapt(dt) {
    if (this.fixed || document.hidden) return;
    this.frames.push(dt);
    if (this.frames.length < 70) return;
    const s = this.frames.sort((a, b) => a - b);
    const mid = s[35];
    this.frames = [];
    const slow = mid > 1 / 38;
    const fine = mid < 1 / 57;
    this.scale = this.scale || 1;
    if (slow && this.scale > 0.62) {
      this.scale = Math.max(0.6, this.scale - 0.14);
      this.resize(this.w, this.h);
    } else if (slow && this.mirror && !this.noMirror) {
      this.noMirror = true;
      this.onTier?.('sol');
    } else if (fine && this.scale < 1 && !this.settled) {
      this.settled = true;
    }
  }
}
export { THREE, Pass };
