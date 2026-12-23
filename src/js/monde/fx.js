import { THREE } from './engine.js';
import { SHOP_GLSL, shopU } from './workshop.js';
import { HEX_GLSL } from './glsl.js';

const rnd = (() => {
  let s = 20261223;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
})();

/* The light gate: a hexagon of light that crosses the car (car swapped, film laid, scan) */
export const gateU = { uGateX: { value: -9 }, uGateP: { value: 0 }, uGateC: { value: new THREE.Color(0xffc27a) }, uGateT: { value: 0 } };

/* The inspection lamp: the light the visitor moves with the mouse or the finger. Seen in the
   varnish as a small bright tube, it draws the circles of every scratch around itself. */
export const lampU = { uLampP: { value: new THREE.Vector3(0, 2, 3) }, uLampI: { value: 0 } };

/**
 * The exact reflection of the workshop's tubes in a car material (varnish, glass, satin parts),
 * the gate's and the lamp's. `strength`: how much of it.
 */
export function injectTubes(mat, strength = 1) {
  if (mat.userData.tubes) return;
  mat.userData.tubes = true;
  const prev = mat.onBeforeCompile;
  const key = mat.customProgramCacheKey?.bind(mat);
  mat.onBeforeCompile = (sh, r) => {
    prev?.call(mat, sh, r);
    Object.assign(sh.uniforms, gateU, shopU, lampU);
    sh.vertexShader = sh.vertexShader
      .replace('void main() {', 'varying vec3 vCW; varying vec3 vCN;\nvoid main() {')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvCW = (modelMatrix * vec4(transformed, 1.)).xyz; vCN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader
      .replace('void main() {', `varying vec3 vCW; varying vec3 vCN;\nuniform float uGateX, uGateP, uLampI; uniform vec3 uGateC, uLampP;\n${SHOP_GLSL}\nvoid main() {`)
      .replace(
        '#include <opaque_fragment>',
        `{
          vec3 cN = normalize(vCN); vec3 cV = normalize(cameraPosition - vCW); if (dot(cN, cV) < 0.) cN = -cN;
          #if defined(USE_CLEARCOAT) && defined(TILT)
            cN = normalize(cN + tiltW);
          #endif
          vec3 cR = reflect(-cV, cN); float cF = .045 + .955 * pow(1. - max(dot(cN, cV), 0.), 5.);
          float cc = ${strength.toFixed(2)}; float cr = 0.; vec3 cF3 = vec3(cF); float shopK = 1.;
          #ifdef USE_CLEARCOAT
            cc *= material.clearcoat; cr = material.clearcoatRoughness;
          #else
            ${mat.transparent ? '' : 'cr = material.roughness; shopK = 1. - smoothstep(.35, .7, cr); { vec3 f0 = mix(vec3(.04), diffuseColor.rgb, metalnessFactor); cF3 = f0 + (max(vec3(1. - cr), f0) - f0) * pow(1. - max(dot(cN, cV), 0.), 5.); }'}
          #endif
          vec3 add = vec3(0.);
          outgoingLight += shopTubes(vCW, cR, .0015 + cr * cr * .7 + (fwidth(cR.x) + fwidth(cR.z)) * .3) * cF3 * cc * shopK;
          if (uGateP > .001) {
            float t = (uGateX - vCW.x) / (abs(cR.x) < 1e-3 ? 1e-3 : cR.x);
            if (t > 0.) { vec3 q = vCW + cR * t; float rr = length(q.yz - vec2(1., 0.)); add += uGateC * uGateP * 16. * exp(-pow((rr - 2.3) / (.12 + cr), 2.)); }
            float dx = abs(vCW.x - uGateX); add += uGateC * uGateP * (exp(-dx * 26.) * 9. + exp(-dx * 5.) * .35) / max(cF, .05) * .3;
          }
          if (uLampI > .001) {
            vec3 lv = uLampP - vCW; float ld = length(lv); lv /= ld; float a = max(dot(cR, lv), 0.);
            float s = max(cr * cr * 2.2, .0009); float s2 = s * 9. + .012;
            add += vec3(1., .98, .93) * uLampI * (exp((a - 1.) / s) * .054 / s + exp((a - 1.) / s2) * .022 / s2) / (1. + ld * ld * .12) * step(0., dot(cN, lv));
          }
          outgoingLight += add * cF * cc;
          if (!(dot(outgoingLight, vec3(1.)) < 1e4)) outgoingLight = vec3(0.); // a degenerate normal in a model
        }
        #include <opaque_fragment>`
      );
  };
  mat.customProgramCacheKey = () => (key ? key() : '') + '|tubes' + strength + mat.transparent;
  mat.needsUpdate = true;
}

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
  const ring = new THREE.Mesh(hexTube(1.9, 0.016), mat);
  const ring2 = new THREE.Mesh(hexTube(2.02, 0.005), mat);
  ring.position.y = ring2.position.y = 1;
  const veil = new THREE.Mesh(
    new THREE.CircleGeometry(1.9, 6, Math.PI / 6),
    new THREE.ShaderMaterial({
      uniforms: gateU,
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 vP; uniform vec3 uGateC; uniform float uGateP, uGateT; ${HEX_GLSL}
        void main(){ vec4 h = hexCell(vP * 5.); float e = hexEdge(h.xy); float r = length(vP) / 1.9; float scan = exp(-pow(fract(vP.y * .4 - uGateT * .5) * 4., 2.));
          float a = (exp(-e * 14.) * .10 + .02 + scan * .05) * (.35 + r * r); gl_FragColor = vec4(uGateC * a * uGateP * 1.3, 1.); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
    })
  );
  veil.rotation.y = Math.PI / 2;
  veil.position.y = 1;
  veil.renderOrder = 8;
  g.add(ring, ring2, veil);
  g.name = 'gate';
  return g;
}

/* Dust floating in the light */
export function makeDust(n) {
  const g = new THREE.BufferGeometry();
  const p = new Float32Array(n * 3);
  const s = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    p.set([rnd() * 15 - 4.3, rnd() * 3, rnd() * 6 - 3], i * 3);
    s[i] = rnd();
  }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('aS', new THREE.BufferAttribute(s, 1));
  const u = { uTime: { value: 0 }, uP: { value: 0 }, uC: { value: new THREE.Color(0xcfd8ff) }, uScale: { value: 800 } };
  const m = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: `attribute float aS; varying float vA; uniform float uTime, uScale;
        void main(){ vec3 p = position; float t = uTime * (.12 + aS * .2);
          p.x += sin(t + aS * 40.) * .4; p.y = mod(p.y + uTime * .03 * (.4 + aS), 3.); p.z += cos(t * .8 + aS * 70.) * .3;
          vec4 mv = viewMatrix * vec4(p, 1.); float d = -mv.z; vA = smoothstep(.35, 1.4, d) * smoothstep(12., 6., d) * (.25 + .75 * pow(.5 + .5 * sin(uTime * (.4 + aS * 1.4) + aS * 90.), 2.)) * smoothstep(3., 2.5, p.y) * smoothstep(0., .3, p.y);
          gl_PointSize = clamp(uScale * (.004 + aS * aS * .01) / d, 1.2, 30.); gl_Position = projectionMatrix * mv; }`,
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

/* The sun's rays on the real windows of the model: each grain of light is either turned back or
   let through, in the proportions of the film (light, infrared heat, UV). */
export function makeRays(n) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, -1, 0, 1, 1, 0, 0, 1, 0], 3));
  g.setAttribute('aHit', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('aN', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3));
  const s = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) s.set([rnd(), i % 3, rnd()], i * 3);
  g.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 3));
  g.instanceCount = 0;
  const u = { uTime: { value: 0 }, uP: { value: 0 }, uS: { value: new THREE.Vector3(0, 1, 0) }, uRej: { value: new THREE.Vector3(0, 0, 0) }, uN: { value: new THREE.Vector3(0, 1, 0) }, uAsp: { value: 1 } };
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: `attribute vec3 aHit, aN, aS; varying vec3 vC; varying float vA; varying vec2 vQ; uniform float uTime, uAsp; uniform vec3 uS, uRej, uN;
        void main(){ float cyc = uTime * .34 + aS.x * 9.; float t = fract(cyc); float it = floor(cyc);
          float dice = fract(aS.z + it * .6180339); float rej = aS.y < .5 ? uRej.x : aS.y < 1.5 ? uRej.y : uRej.z;
          bool bounce = dice < rej; vec3 dir = -uS; vec3 refl = reflect(dir, normalize(mix(aN, uN, .9)));
          float L = 5.; float len = .62; vec3 a, b;
          float s = (t - .55) / .55 * L; vec3 dd = s < 0. ? dir : (bounce ? refl : dir);
          float e = s < 0. ? s : s * (bounce ? .7 : .42); a = aHit + dd * e; b = a - dd * min(len, abs(e) + .02);
          vC = aS.y < .5 ? vec3(1., .93, .8) : aS.y < 1.5 ? vec3(1., .3, .08) : vec3(.55, .3, 1.);
          vA = s < 0. ? smoothstep(-L, -L * .5, s) : (bounce ? exp(-s * 1.15) * 1.1 : exp(-s * 2.9) * .8);
          vA += exp(-pow(s * 9., 2.)) * (bounce ? 1.2 : .2);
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
  m.name = 'rays';
  m.userData.u = u;
  /** aims at points of the real windows turned towards the sun */
  m.userData.aim = (points, S) => {
    const hit = g.attributes.aHit;
    const nor = g.attributes.aN;
    const ok = points.filter((q) => q.n.dot(S) > 0.08);
    if (!ok.length) return (g.instanceCount = 0);
    u.uN.value.set(0, 0, 0);
    for (const q of ok) u.uN.value.add(q.n);
    u.uN.value.normalize();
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
