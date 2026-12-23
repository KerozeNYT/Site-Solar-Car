import { SHOP_GLSL, shopU } from './garage.js';
import { THREE } from './engine.js';
import { HEX_GLSL, NOISE_GLSL } from './glsl.js';
import { skyU } from './atmos.js';

const rnd = (() => {
  let s = 20261223;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
})();

/* Le plafond de néons hexagonaux de l'atelier : un plan lumineux, et son reflet exact calculé
   dans le vernis de la voiture (les lignes glissent sur la carrosserie quand la caméra bouge). */
export const ceilU = {
  uCeilP: { value: 0 },
  uCeilV: { value: 1 },
  uCeilC: { value: new THREE.Color(0xffffff) },
  uCeilH: { value: 3.4 },
  uCeilX: { value: 0 },
  uCeilT: { value: 0 },
  uCeilS: { value: 1.35 },
};
export const CEIL_GLSL = /* glsl */ `
  uniform float uCeilP, uCeilH, uCeilX, uCeilT, uCeilS; uniform vec3 uCeilC;
  float ceilCell(vec2 id){ return fract(sin(dot(id, vec2(27.17, 61.7))) * 4375.5); }
  float ceilLight(vec2 p, float w, out float glow){
    vec2 q = p / uCeilS; vec2 hs = vec2(1.7320508, 3.);
    vec2 a = mod(q, hs) - hs * .5; vec2 b = mod(q - hs * .5, hs) - hs * .5;
    vec2 g = dot(a, a) < dot(b, b) ? a : b; vec2 id = q - g;
    vec2 ag = abs(g); float e = .8660254 - max(ag.x, dot(ag, vec2(.5, .8660254)));
    float el = length(id * uCeilS * vec2(.29, .5));
    float on = smoothstep(1.55, 1.15, el);
    float flow = .72 + .28 * sin(id.x * 1.3 - uCeilT * 1.1 + ceilCell(id) * 2.);
    glow = exp(-e * 7.) * on * flow;
    return smoothstep(.034 + w, max(0., .034 - w), e) * on * flow / (1. + w * 6.);
  }
`;

export function makeCeiling() {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 20),
    new THREE.ShaderMaterial({
      uniforms: ceilU,
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec3 vW; uniform float uCeilV; ${CEIL_GLSL}
        void main(){ float g; vec2 p = vW.xz - vec2(uCeilX, 0.); float w = min(.2, fwidth(p.x) + fwidth(p.y)); float l = ceilLight(p, w * .5, g);
          vec3 c = uCeilC * (l * 6. + g * .16) * uCeilP * uCeilV; gl_FragColor = vec4(c, 1.); }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      toneMapped: false,
    })
  );
  m.rotation.x = Math.PI / 2;
  m.name = 'ceiling';
  m.renderOrder = 6;
  return m;
}

/** ajoute au matériau le reflet analytique du plafond (et du portique lumineux) */
export function injectCeil(mat, strength = 1, shopOnly = false) {
  if (mat.userData.ceil) return;
  mat.userData.ceil = true;
  const prev = mat.onBeforeCompile;
  const key = mat.customProgramCacheKey?.bind(mat);
  mat.onBeforeCompile = (sh, r) => {
    prev?.call(mat, sh, r);
    Object.assign(sh.uniforms, ceilU, gateU, shopU);
    sh.vertexShader = sh.vertexShader
      .replace('void main() {', 'varying vec3 vCW; varying vec3 vCN;\nvoid main() {')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvCW = (modelMatrix * vec4(transformed, 1.)).xyz; vCN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader
      .replace('void main() {', `varying vec3 vCW; varying vec3 vCN;\nuniform float uGateX, uGateP; uniform vec3 uGateC;\n${CEIL_GLSL}\n${SHOP_GLSL}\nvoid main() {`)
      .replace(
        '#include <opaque_fragment>',
        `{
          vec3 cN = normalize(vCN); vec3 cV = normalize(cameraPosition - vCW); if (dot(cN, cV) < 0.) cN = -cN;
          vec3 cR = reflect(-cV, cN); float cF = .045 + .955 * pow(1. - max(dot(cN, cV), 0.), 5.);
          float cc = ${strength.toFixed(2)}; float cr = 0.; vec3 cF3 = vec3(cF); float shopK = 1.;
          #ifdef USE_CLEARCOAT
            cc *= material.clearcoat; cr = material.clearcoatRoughness;
          #else
            ${mat.transparent ? '' : 'cr = material.roughness; shopK = 1. - smoothstep(.35, .7, cr); { vec3 f0 = mix(vec3(.04), diffuseColor.rgb, metalnessFactor); cF3 = f0 + (max(vec3(1. - cr), f0) - f0) * pow(1. - max(dot(cN, cV), 0.), 5.); }'}
          #endif
          vec3 add = vec3(0.);
          ${shopOnly ? 'cc *= step(.5, uShopOn);' : ''}
          if (uShopOn > .5) { outgoingLight += shopTubes(vCW, cR, .0015 + cr * cr * .7 + (fwidth(cR.x) + fwidth(cR.z)) * .3) * cF3 * cc * shopK; }
          else if (uCeilP > .001 && cR.y > .02) {
            float t = (uCeilH - vCW.y) / cR.y; vec2 q = vCW.xz + cR.xz * t - vec2(uCeilX, 0.);
            if (t > 0. && t < 40.) { float g; vec2 fw = fwidth(q); float l = ceilLight(q, min(.45, (fw.x + fw.y) * .35 + cr * .8), g); add += uCeilC * (l * 21. + g * 1.1) * uCeilP * min(1., 9. / t); }
          }
          if (uGateP > .001) { // portique : bande verticale de lumière qui passe
            float t = (uGateX - vCW.x) / (abs(cR.x) < 1e-3 ? 1e-3 : cR.x);
            if (t > 0.) { vec3 q = vCW + cR * t; float rr = length(q.yz - vec2(1., 0.)); add += uGateC * uGateP * 16. * exp(-pow((rr - 2.3) / (.12 + cr), 2.)); }
            float dx = abs(vCW.x - uGateX); add += uGateC * uGateP * (exp(-dx * 26.) * 9. + exp(-dx * 5.) * .35) / max(cF, .05) * .3;
          }
          outgoingLight += add * cF * cc;
        }
        #include <opaque_fragment>`
      );
  };
  mat.customProgramCacheKey = () => (key ? key() : '') + '|ceil' + strength + shopOnly + mat.transparent;
  mat.needsUpdate = true;
}

/* Le portique : un hexagone de lumière qui traverse la voiture (film posé, polissage, scan) */
export const gateU = { uGateX: { value: -9 }, uGateP: { value: 0 }, uGateC: { value: new THREE.Color(0xffb066) }, uGateT: { value: 0 } };
function hexTube(R, r, seg = 6) {
  const pts = [];
  for (let i = 0; i <= seg; i++) {
    const a = (Math.PI / 3) * i + Math.PI / 6;
    pts.push(new THREE.Vector3(0, Math.sin(a) * R, Math.cos(a) * R));
  }
  const path = new THREE.CurvePath();
  for (let i = 0; i < seg; i++) path.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
  return new THREE.TubeGeometry(path, seg * 8, r, 6, true);
}
export function makeGate() {
  const g = new THREE.Group();
  const mat = new THREE.ShaderMaterial({
    uniforms: gateU,
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'varying vec3 vW; uniform vec3 uGateC; uniform float uGateP, uGateT; void main(){ float a = atan(vW.y - 1., vW.z); float s = .7 + .3 * sin(a * 6. + uGateT * 5.); gl_FragColor = vec4(uGateC * 9. * s * uGateP, uGateP); }',
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  const ring = new THREE.Mesh(hexTube(2.35, 0.018), mat);
  ring.position.y = 1.0;
  const ring2 = new THREE.Mesh(hexTube(2.5, 0.006), mat);
  ring2.position.y = 1.0;
  const film = new THREE.Mesh(
    new THREE.CircleGeometry(2.35, 6, Math.PI / 6),
    new THREE.ShaderMaterial({
      uniforms: gateU,
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 vP; uniform vec3 uGateC; uniform float uGateP, uGateT; ${HEX_GLSL}
        void main(){ vec4 h = hexCell(vP * 5.); float e = hexEdge(h.xy); float r = length(vP) / 2.35; float scan = exp(-pow(fract(vP.y * .4 - uGateT * .5) * 4., 2.));
          float a = (exp(-e * 14.) * .10 + .02 + scan * .05) * (.35 + r * r); gl_FragColor = vec4(uGateC * a * uGateP * 1.3, 1.); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
    })
  );
  film.rotation.y = Math.PI / 2;
  film.position.y = 1.0;
  film.renderOrder = 8;
  g.add(ring, ring2, film);
  g.name = 'gate';
  return g;
}

/* Le tunnel d'hexagones : des anneaux espacés le long de l'axe, qui défilent avec la vitesse */
export function makeTunnel(n = 26, step = 7) {
  const geo = new THREE.InstancedBufferGeometry().copy(hexTube(5.4, 0.035));
  const id = new Float32Array(n).map((_, i) => i - n / 2);
  geo.setAttribute('aI', new THREE.InstancedBufferAttribute(id, 1));
  geo.instanceCount = n;
  const u = { uTime: skyU.uTime, uFlow: { value: 0 }, uP: { value: 0 }, uC: { value: new THREE.Color(0xffb066) }, uC2: { value: new THREE.Color(0xff5a1f) }, uOpen: { value: 1 } };
  const m = new THREE.Mesh(
    geo,
    new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: `attribute float aI; varying float vF; varying float vK; uniform float uFlow, uTime, uOpen;
        void main(){ float L = ${(n * step).toFixed(1)}; float x = mod(aI * ${step.toFixed(1)} - uFlow + L * .5, L) - L * .5;
          float tw = x * .012 * (1. - uOpen); float s = mix(1., 1.25 + .1 * sin(x * .3 + uTime), 1. - uOpen);
          vec3 p = position; p.yz *= s; float c = cos(tw), q = sin(tw); p.yz = mat2(c, -q, q, c) * p.yz; p.y += 2.1; p.x += x;
          vF = smoothstep(L * .48, L * .2, abs(x)); vK = fract(aI * .37 + .2);
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      fragmentShader: 'varying float vF; varying float vK; uniform vec3 uC, uC2; uniform float uP; void main(){ gl_FragColor = vec4(mix(uC, uC2, vK) * 4.5 * uP * vF, 1.); }',
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    })
  );
  m.frustumCulled = false;
  m.name = 'tunnel';
  m.userData.u = u;
  return m;
}

/* Traînées de lumière : elles filent le long de l'axe de la route */
export function makeStreaks(n) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, -1, 0, 1, 1, 0, 0, 1, 0], 3));
  const a = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const ang = rnd() * Math.PI * 2;
    const r = 3.2 + Math.pow(rnd(), 0.6) * 22;
    a.set([rnd() * 160 - 80, Math.max(0.02, Math.abs(Math.sin(ang)) * r * 0.7 * (rnd() < 0.3 ? 0.02 : 1)), Math.cos(ang) * r, rnd()], i * 4);
  }
  g.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 4));
  g.instanceCount = n;
  const u = { uFlow: { value: 0 }, uSpeed: { value: 0 }, uP: { value: 0 }, uC: { value: new THREE.Color(0xffd0a0) }, uC2: { value: new THREE.Color(0xff7a2a) }, uAsp: { value: 1 } };
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: `attribute vec4 aP; varying float vX; varying float vS; varying float vY; uniform float uFlow, uSpeed, uAsp;
        void main(){ float k = .8 + aP.w * .9; float x = mod(aP.x - uFlow * k, 160.) - 80.; float len = .5 + uSpeed * (.35 + aP.w * .6);
          vec4 A = projectionMatrix * viewMatrix * vec4(x, aP.y, aP.z, 1.); vec4 B = projectionMatrix * viewMatrix * vec4(x + len, aP.y, aP.z, 1.);
          if (A.w < .1 || B.w < .1) { gl_Position = vec4(0., 0., -9., 1.); return; }
          vec4 P = mix(A, B, position.x); vec2 d = normalize((B.xy / B.w - A.xy / A.w) * vec2(uAsp, 1.) + 1e-6); vec2 nn = vec2(-d.y, d.x) / vec2(uAsp, 1.);
          float w = .0022 + .012 / P.w; P.xy += nn * position.y * w * P.w; vX = position.x; vY = position.y; vS = aP.w * smoothstep(80., 40., abs(x)); gl_Position = P; }`,
      fragmentShader: 'varying float vX; varying float vS; varying float vY; uniform vec3 uC, uC2; uniform float uP; void main(){ float a = (1. - vX) * smoothstep(0., .06, vX) * (1. - vY * vY); gl_FragColor = vec4(mix(uC2, uC, vS) * a * vS * uP * 3.4, 1.); }',
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
    })
  );
  m.frustumCulled = false;
  m.name = 'streaks';
  m.layers.set(1);
  m.userData.u = u;
  return m;
}

/* Poussières dans la lumière */
export function makeDust(n) {
  const g = new THREE.BufferGeometry();
  const p = new Float32Array(n * 3);
  const s = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    p.set([rnd() * 26 - 13, rnd() * 7, rnd() * 22 - 11], i * 3);
    s[i] = rnd();
  }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('aS', new THREE.BufferAttribute(s, 1));
  const u = { uTime: skyU.uTime, uFlow: { value: 0 }, uP: { value: 0 }, uC: { value: new THREE.Color(0xffc890) }, uScale: { value: 800 }, uUp: { value: 0.1 } };
  const m = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: `attribute float aS; varying float vA; uniform float uTime, uFlow, uScale, uUp;
        void main(){ vec3 p = position; float t = uTime * (.12 + aS * .2);
          p.x = mod(p.x - uFlow * .5 + sin(t + aS * 40.) * .4 + 13., 26.) - 13.; p.y = mod(p.y + uTime * uUp * (.4 + aS), 7.); p.z += cos(t * .8 + aS * 70.) * .5;
          vec4 mv = viewMatrix * vec4(p, 1.); float d = -mv.z; vA = smoothstep(.35, 1.4, d) * smoothstep(20., 8., d) * (.25 + .75 * pow(.5 + .5 * sin(uTime * (.4 + aS * 1.4) + aS * 90.), 2.)) * smoothstep(7., 5.6, p.y);
          gl_PointSize = clamp(uScale * (.006 + aS * aS * .016) / d, 1.2, 46.); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: 'varying float vA; uniform vec3 uC; uniform float uP; void main(){ float r = length(gl_PointCoord - .5) * 2.; float a = exp(-r * r * 4.) - .018; if (a < 0.) discard; gl_FragColor = vec4(uC * a * vA * uP, 1.); }',
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    })
  );
  m.frustumCulled = false;
  m.layers.set(1);
  m.name = 'dust';
  m.userData.u = u;
  return m;
}

/* Pluie fine autour de la voiture (monde de l'eau) */
export function makeRain(n) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
  const a = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) a.set([rnd() * 30 - 15, rnd() * 12, rnd() * 30 - 15, rnd()], i * 4);
  g.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 4));
  g.instanceCount = n;
  const u = { uTime: skyU.uTime, uP: { value: 0 }, uC: { value: new THREE.Color(0xcfe3ff) } };
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: `attribute vec4 aP; varying float vA; varying float vY; uniform float uTime;
        void main(){ float v = 7. + aP.w * 5.; float y = mod(aP.y - uTime * v, 12.); vec3 p = vec3(aP.x - y * .06, y, aP.z);
          vec4 mv = viewMatrix * vec4(p, 1.); float d = -mv.z; mv.x += position.x * (.0022 + d * .0007); mv.y += position.y * (.28 + aP.w * .3);
          float car = smoothstep(1.1, 1.3, length(p.xz * vec2(.42, 1.0))); vA = smoothstep(.8, 2.5, d) * smoothstep(22., 9., d) * (.3 + aP.w * .7) * max(car, step(1.4, y)); vY = position.y; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: 'varying float vA; varying float vY; uniform vec3 uC; uniform float uP; void main(){ gl_FragColor = vec4(uC, vA * uP * (.15 + .85 * vY) * .5); }',
      transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    })
  );
  m.frustumCulled = false;
  m.layers.set(1);
  m.name = 'rain';
  m.userData.u = u;
  return m;
}

/* Les photons : des grains de lumière partent du soleil, frappent les vraies vitres du modèle,
   et sont renvoyés ou traversent selon les chiffres du film (lumière, infrarouge, UV). */
export function makePhotons(n) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, -1, 0, 1, 1, 0, 0, 1, 0], 3));
  g.setAttribute('aHit', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('aN', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3));
  const s = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) s.set([rnd(), i % 3, rnd()], i * 3);
  g.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 3));
  g.instanceCount = 0;
  const u = { uTime: skyU.uTime, uP: { value: 0 }, uS: { value: new THREE.Vector3(0, 1, 0) }, uRej: { value: new THREE.Vector3(0, 0, 0) }, uAsp: { value: 1 } };
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: `attribute vec3 aHit, aN, aS; varying vec3 vC; varying float vA; varying vec2 vQ; uniform float uTime, uAsp; uniform vec3 uS, uRej;
        void main(){ float cyc = uTime * .42 + aS.x * 9.; float t = fract(cyc); float it = floor(cyc);
          float dice = fract(aS.z + it * .6180339); float rej = aS.y < .5 ? uRej.x : aS.y < 1.5 ? uRej.y : uRej.z;
          bool bounce = dice < rej; vec3 dir = -uS; vec3 refl = reflect(dir, aN); 
          float L = 7.; float len = .5; vec3 a, b;
          float s = (t - .55) / .55 * L; vec3 dd = s < 0. ? dir : (bounce ? refl : dir);
          float e = s < 0. ? s : s * (bounce ? .7 : .42); a = aHit + dd * e; b = a - dd * min(len, abs(e) + .02);
          vC = aS.y < .5 ? vec3(1., .93, .8) : aS.y < 1.5 ? vec3(1., .3, .08) : vec3(.55, .3, 1.);
          vA = s < 0. ? smoothstep(-L, -L * .5, s) : (bounce ? exp(-s * .9) * 1.6 : exp(-s * 2.6));
          vA += exp(-pow(s * 9., 2.)) * (bounce ? 2.5 : .3);
          vec4 A = projectionMatrix * viewMatrix * vec4(b, 1.); vec4 B = projectionMatrix * viewMatrix * vec4(a, 1.);
          if (A.w < .1 || B.w < .1) { gl_Position = vec4(0., 0., -9., 1.); return; }
          vec4 P = mix(A, B, position.x); vec2 d = normalize((B.xy / B.w - A.xy / A.w) * vec2(uAsp, 1.) + 1e-6); vec2 nn = vec2(-d.y, d.x) / vec2(uAsp, 1.);
          P.xy += nn * position.y * (.0011 + .006 / P.w) * P.w; vQ = position.xy; gl_Position = P; }`,
      fragmentShader: 'varying vec3 vC; varying float vA; varying vec2 vQ; uniform float uP; void main(){ float a = vQ.x * vQ.x * (1. - vQ.y * vQ.y); gl_FragColor = vec4(vC * a * vA * uP * 3.2, 1.); }',
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
    })
  );
  m.frustumCulled = false;
  m.layers.set(1);
  m.renderOrder = 7;
  m.name = 'photons';
  m.userData.u = u;
  /** tire les points d'impact sur les vitres réelles tournées vers le soleil */
  m.userData.aim = (points, S) => {
    const hit = g.attributes.aHit;
    const nor = g.attributes.aN;
    const ok = points.filter((q) => q.n.dot(S) > 0.08);
    if (!ok.length) return (g.instanceCount = 0);
    for (let i = 0; i < n; i++) {
      const q = ok[Math.floor(rnd() * ok.length)];
      hit.setXYZ(i, q.p.x, q.p.y, q.p.z);
      nor.setXYZ(i, q.n.x, q.n.y, q.n.z);
    }
    hit.needsUpdate = nor.needsUpdate = true;
    g.instanceCount = n;
    return ok.length;
  };
  return m;
}

/* Un grand mot dans l'espace, derrière la voiture : lettres lumineuses sur un plan courbe */
export function makeWord() {
  const cv = document.createElement('canvas');
  cv.width = 2048;
  cv.height = 512;
  const tex = new THREE.CanvasTexture(cv);
  tex.anisotropy = 8;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  const u = { t: { value: tex }, uP: { value: 0 }, uC: { value: new THREE.Color(0xffffff) }, uC2: { value: new THREE.Color(0xff8a2a) }, uIn: { value: 0 }, uTime: skyU.uTime, uLine: { value: 0 } };
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 0.25, 64, 1),
    new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; vec3 p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }',
      fragmentShader: `varying vec2 vUv; uniform sampler2D t; uniform float uP, uIn, uTime, uLine; uniform vec3 uC, uC2; ${NOISE_GLSL}
        void main(){ float n = vn(vUv * vec2(26., 7.)); float cut = smoothstep(uIn * 1.35 - .12, uIn * 1.35 - .3, vUv.x + n * .12);
          vec4 q = texture2D(t, vUv + vec2(0., (1. - cut) * .05 * (n - .5))); float a = mix(q.r, q.g, uLine) * cut;
          float edge = smoothstep(.0, .12, uIn * 1.35 - .22 - vUv.x) ; vec3 c = mix(uC2 * 5., mix(uC2, uC, smoothstep(0., .9, vUv.y)), edge);
          a *= uP; gl_FragColor = vec4(c * a, a); }`,
      transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    })
  );
  m.renderOrder = -0.5;
  m.name = 'word';
  m.userData.u = u;
  m.userData.set = (text, stretch = 125) => {
    if (m.userData.text === text) return;
    m.userData.text = text;
    const c = cv.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#000';
    c.fillRect(0, 0, 2048, 512);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    let size = 420;
    const font = () => (c.font = `800 ${size}px "SC Display", Archivo, "Arial Black", sans-serif`);
    try {
      c.fontStretch = 'expanded';
    } catch {
      /* ancien navigateur : largeur normale */
    }
    font();
    const w = c.measureText(text).width;
    size = Math.min(420, (size * 1960) / w);
    font();
    c.fillStyle = '#f00';
    c.fillText(text, 1024, 268);
    c.globalCompositeOperation = 'lighter';
    c.strokeStyle = '#0f0';
    c.lineWidth = Math.max(2, size * 0.012);
    c.strokeText(text, 1024, 268);
    tex.needsUpdate = true;
  };
  return m;
}
