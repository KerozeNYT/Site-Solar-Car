import { THREE } from './engine.js';
import { NOISE_GLSL } from './glsl.js';

/* Le ciel : dégradé, soleil, lune qui passe devant, couronne, étoiles, aurore, nébuleuse, brume.
   Un seul shader, utilisé trois fois : fond de scène, reflet du sol, reflets sur la carrosserie. */
export const skyU = {
  uTime: { value: 0 },
  uTop: { value: new THREE.Color(0x020308) },
  uHor: { value: new THREE.Color(0x1a0d05) },
  uLow: { value: new THREE.Color(0x050403) },
  uSunDir: { value: new THREE.Vector3(-1, 0.12, 0).normalize() },
  uSunCol: { value: new THREE.Color(0xffb066) },
  uSunR: { value: 0.12 }, // rayon apparent (tangente)
  uSunP: { value: 6 }, // puissance du disque
  uMoon: { value: 0.0 }, // 0 : lune loin, 1 : éclipse totale
  uCorona: { value: 1 },
  uStars: { value: 0 },
  uAurora: { value: 0 },
  uAurA: { value: new THREE.Color(0x7b2dff) },
  uAurB: { value: new THREE.Color(0x19d3ff) },
  uNeb: { value: 0 },
  uNebCol: { value: new THREE.Color(0x3a5bff) },
  uHaze: { value: 0.35 }, // épaisseur de la brume d'horizon
  uEnvBoost: { value: 0 },
};

const SKY_FRAG = /* glsl */ `
  varying vec3 vDir;
  uniform float uTime, uSunR, uSunP, uMoon, uCorona, uStars, uAurora, uNeb, uHaze, uEnvBoost;
  uniform vec3 uTop, uHor, uLow, uSunDir, uSunCol, uAurA, uAurB, uNebCol;
  ${NOISE_GLSL}
  float starLayer(vec3 d, float s, float dens){
    vec3 a = abs(d); vec2 p; float f;
    if (a.y >= a.x && a.y >= a.z) { p = d.xz / a.y; f = d.y > 0. ? 0. : 1.; }
    else if (a.x >= a.z) { p = d.zy / a.x; f = d.x > 0. ? 2. : 3.; }
    else { p = d.xy / a.z; f = d.z > 0. ? 4. : 5.; }
    p = p * s + f * 37.;
    vec2 i = floor(p), q = fract(p) - .5;
    float h = h21(i); if (h > dens) return 0.;
    vec2 o = vec2(h21(i + 7.1), h21(i + 3.7)) - .5; q -= o * .7;
    float tw = .65 + .35 * sin(uTime * (1. + h21(i + 1.3) * 2.5) + h * 700.);
    float m = pow(h21(i + 9.2), 6.) * 3. + .25;
    return exp(-dot(q, q) * 260.) * tw * m;
  }
  void main(){
    vec3 d = normalize(vDir);
    float y = d.y;
    float up = smoothstep(0., .75, max(y, 0.));
    vec3 c = mix(uHor, uTop, pow(up, .55));
    // brume lumineuse sur l'horizon
    float hz = exp(-abs(y) / (uHaze * .22 + .012));
    vec3 S = normalize(uSunDir);
    vec3 R = normalize(cross(vec3(0., 1., 0.), S)); vec3 U = cross(S, R);
    float cs = dot(d, S);
    float side = pow(max(0., dot(normalize(vec3(d.x, 0., d.z)), normalize(vec3(S.x, 0., S.z)))) * .5 + .5, 6.);
    c += uHor * hz * (.6 + side * 2.2) + uSunCol * hz * side * .16 * uCorona;
    c = mix(c, uLow, smoothstep(.0, -.12, y));
    if (uStars > .001) {
      float s = starLayer(d, 34., .34) + starLayer(d.zxy, 62., .3) * .75;
      if (uStars > 1.) s += starLayer(d.yzx, 110., .42) * .7 * (uStars - 1.);
      c += vec3(.86, .92, 1.1) * s * 2.6 * min(uStars, 1.) * smoothstep(-.02, .2, y + (uStars > 1. ? 1. : 0.));
    }
    if (uNeb > .001) {
      // voie lactée : une bande de bruit inclinée
      vec3 ax = normalize(vec3(.35, .55, .76));
      float b = dot(d, ax);
      vec2 p = vec2(atan(d.z, d.x) * 2.2, b * 5.);
      float n = fbm(p * 1.7 + 3.) ; float n2 = fbm(p * 4.1 - 9.);
      float band = exp(-b * b * 9.);
      c += (uNebCol * (n * n * 1.7) + vec3(1., .55, .32) * pow(n2, 3.) * 1.3) * band * uNeb;
      c *= 1. - band * smoothstep(.45, .8, n2) * .5 * uNeb;
    }
    if (uAurora > .001 && y > -.05) {
      float a = atan(d.z, d.x);
      float w = 0.; vec3 ac = vec3(0.);
      for (int i = 0; i < 3; i++) {
        float fi = float(i);
        float base = .16 + fi * .13 + .1 * sin(a * (1.6 + fi * .7) + uTime * (.12 + fi * .05) + fi * 2.1) + .05 * sin(a * 5.3 - uTime * .22 + fi);
        float h = (y - base);
        float ray = .55 + .45 * vn(vec2(a * 26. + fi * 9. + uTime * .3, uTime * .25));
        float cur = smoothstep(-.012, .02, h) * exp(-max(h, 0.) * (5.5 - fi)) * ray;
        ac += mix(uAurA, uAurB, clamp(h * 3.4 + fi * .22, 0., 1.)) * cur;
      }
      c += ac * uAurora * 1.25;
    }
    // soleil, lune, couronne
    if (cs > 0.) {
      vec2 p = vec2(dot(d, R), dot(d, U)) / cs;
      float r = length(p); float a = atan(p.y, p.x);
      float px = fwidth(r) * 1.2 + 1e-4;
      vec2 mo = vec2(1., .42) * uSunR * 2.6 * (1. - uMoon);
      float mr = uSunR * mix(.985, 1.035, smoothstep(.7, 1., uMoon));
      float md = length(p - mo);
      float moon = 1. - smoothstep(mr - px, mr + px, md);
      moon *= step(.001, uMoon);
      float disc = 1. - smoothstep(uSunR - px, uSunR + px, r);
      float limb = sqrt(max(0., 1. - pow(r / uSunR, 2.)));
      vec3 sun = uSunCol * uSunP * (.55 + .6 * limb);
      // couronne : halo + rayons lents
      float k = r / uSunR;
      float rays = .55 + .45 * vn(vec2(a * 5. + 11., uTime * .06)) + .35 * vn(vec2(a * 17., uTime * .11 + 4.));
      float cor = (pow(max(k, .98), -5.5) * 1.5 + pow(max(k, .98), -2.4) * .2) * mix(1., rays, smoothstep(1., 2.2, k));
      float tot = smoothstep(.82, 1., uMoon);
      vec3 cc = mix(uSunCol, vec3(1., .93, .86), .5 * tot * smoothstep(1.6, 1., k));
      c += cc * cor * uCorona * mix(.42, 1.15, tot) * smoothstep(-.2, -.02, y);
      // chromosphère : fil rouge-orangé au bord de la lune
      float rim = exp(-pow((k - 1.02) / .035, 2.)) * tot;
      c += vec3(1., .33, .1) * rim * 2.6 * uCorona;
      // anneau de diamant : l'instant juste avant et après la totalité
      float dia = exp(-pow((uMoon - .955) / .022, 2.));
      vec2 dp = p + normalize(mo + 1e-5) * uSunR * 1.0;
      c += vec3(1., .95, .86) * dia * (exp(-dot(dp, dp) / (uSunR * uSunR * .02)) * 60. + exp(-length(dp) / (uSunR * .8)) * 1.6);
      float cut = smoothstep(-.03, -.018, y);
      c = mix(c, sun, disc * (1. - moon) * cut);
      vec3 mc = uTop * .25 + vec3(.0015);
      c = mix(c, mc + uSunCol * .012 * vn(p * 90.), moon * smoothstep(.02, .3, uMoon) * (1. - smoothstep(uSunR * 2.4, uSunR * 3.2, r) * .0) * cut);
    }
    c *= 1. + uEnvBoost;
    gl_FragColor = vec4(max(c, 0.), 1.);
  }`;

export function makeSkyMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: skyU,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position * 50., 1.); gl_Position = p.xyww; }',
    fragmentShader: SKY_FRAG,
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: true,
    toneMapped: false,
  });
}

/* L'environnement reflété par la voiture : le même ciel, plus un plafond de néons hexagonaux,
   filmés dans un cube puis adoucis (PMREM). Mis à jour par étapes pour rester fluide. */
export class Env {
  constructor(renderer, size) {
    this.r = renderer;
    this.pm = new THREE.PMREMGenerator(renderer);
    this.scene = new THREE.Scene();
    const geo = new THREE.SphereGeometry(1, 48, 32);
    this.sky = new THREE.Mesh(geo, makeSkyMaterial());
    this.sky.frustumCulled = false;
    this.scene.add(this.sky);
    this.u = { uCeil: { value: 0 }, uCol: { value: new THREE.Color(0xffffff) }, uFloor: { value: new THREE.Color(0x050403) }, uStrip: { value: 0 }, uStripCol: { value: new THREE.Color(0xffffff) } };
    // sol sombre et boîtes à lumière
    const floor = new THREE.Mesh(new THREE.CircleGeometry(60, 24), new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 vP; uniform vec3 uFloor; void main(){ float d = length(vP); gl_FragColor = vec4(uFloor * exp(-d * .05), exp(-d * .035)); }', transparent: true, side: THREE.DoubleSide }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.9;
    this.scene.add(floor);
    const box = (w, h, p, look, u) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 vUv; uniform float uP; uniform vec3 uC; void main(){ vec2 q = smoothstep(vec2(0.), vec2(.18), vUv) * smoothstep(vec2(1.), vec2(.82), vUv); float a = q.x * q.y; gl_FragColor = vec4(uC * uP * a, a); }', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      m.position.set(...p);
      m.lookAt(...look);
      this.scene.add(m);
      return m;
    };
    this.key = { uP: { value: 0 }, uC: { value: new THREE.Color(0xffffff) } };
    this.rimL = { uP: { value: 0 }, uC: { value: new THREE.Color(0xffffff) } };
    this.rimR = { uP: { value: 0 }, uC: { value: new THREE.Color(0xffffff) } };
    box(9, 3.2, [0, 6.5, 0], [0, 0, 0], this.key);
    box(12, 1.1, [0, 1.6, 8], [0, 1, 0], this.rimR);
    box(12, 1.1, [0, 1.6, -8], [0, 1, 0], this.rimL);
    this.cubeRT = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    this.cube = new THREE.CubeCamera(0.1, 200, this.cubeRT);
    this.cube.position.set(0, 0.9, 0);
    this.scene.add(this.cube);
    this.rt = null;
    this.tick = 0;
    this.open = [this.sky, floor, ...this.scene.children.filter((o) => o.isMesh && o !== this.sky && o !== floor)];
  }
  /** dans l'atelier, on reflète la vraie pièce (panoramas) ; dehors, le ciel */
  shop(on, pano) {
    if (this.isShop === on) return;
    this.isShop = on;
    for (const o of this.open) o.visible = !on;
    if (pano) pano.visible = on;
  }
  update(force) {
    this.sky.position.copy(this.cube.position);
    const mir = this.r.autoClear;
    this.cube.update(this.r, this.scene);
    this.rt = this.pm.fromCubemap(this.cubeRT.texture, this.rt);
    this.r.autoClear = mir;
    return this.rt.texture;
  }
}
/**
 * SOLAR CAR side script on the GT3 RS, in place of the factory « GT3 RS » door decal: a slim
 * satin-graphite stripe along the bottom of each door, the « SOLAR CAR » wordmark set in the
 * logo's typeface (Archivo, widest and heaviest cut) at its rear end, and a hairline of the
 * emblem's gold under the letters. Discreet, as a decal the workshop would have laid itself.
 *
 * The artwork is drawn on a canvas, then projected onto the body (DecalGeometry) on both sides:
 * it follows the curve of the doors and sits under the same clearcoat look as the paint.
 *
 * Car space: metres, the car at the origin, nose towards +x, its right-hand side towards +z.
 */
