import { THREE } from './engine.js';
import { HEX_GLSL, NOISE_GLSL, TERRAIN_GLSL, HEX_R, HEX_SX, HEX_SZ } from './glsl.js';
import { skyU } from './atmos.js';

/* Le monde physique : un sol d'hexagones qui reflète tout, et un relief de colonnes hexagonales
   autour de la voiture. Les deux partagent les mêmes réglages, donc ils bougent ensemble. */
export const hexU = {
  uTime: { value: 0 },
  uFlow: { value: 0 }, // défilement (m) : la voiture « roule »
  uAmp: { value: 1 },
  uInner: { value: 8 },
  uDrive: { value: 0 }, // 0 : cirque autour, 1 : vallée le long de la route
  uWave: { value: 0.25 },
  uPulseT: { value: 0 },
  uPulseA: { value: 0 },
  uBase: { value: new THREE.Color(0x07070a) }, // matière
  uLine: { value: new THREE.Color(0xff8a2a) }, // arêtes lumineuses
  uLineP: { value: 0.5 },
  uGrid: { value: 0.25 }, // joints du sol
  uFogD: { value: 0.012 },
  uFogC: { value: new THREE.Color(0x120a05) },
  uPointer: { value: new THREE.Vector3(0, 0, 0) },
  uGloss: { value: 1 },
  uTopC: { value: new THREE.Color(0x0c0c10) },
  uGap: { value: 0.9 },
  uGapD: { value: new THREE.Vector2(-1, 0) },
};

const FOG = /* glsl */ `
  uniform float uFogD; uniform vec3 uFogC, uSunDir, uSunCol, uHor; uniform float uCorona;
  vec3 fogCol(vec3 v){ float s = pow(max(0., dot(normalize(vec3(v.x, 0., v.z)), normalize(vec3(uSunDir.x, 0., uSunDir.z)))), 5.); return uFogC + uHor * s * 1.3 + uSunCol * s * .1 * uCorona; }
  float fogA(float d){ return 1. - exp(-pow(d * uFogD, 1.5)); }
`;

export function makeField(radius) {
  // prisme hexagonal à arêtes biseautées, sans fond
  const pos = [];
  const nor = [];
  const top = [];
  const bev = 0.035;
  const R0 = HEX_R * 0.985;
  const V = (i, r) => {
    const a = (Math.PI / 3) * i + Math.PI / 6;
    return [Math.cos(a) * r, Math.sin(a) * r];
  };
  const tri = (a, b, c, n) => {
    pos.push(...a, ...b, ...c);
    for (let k = 0; k < 3; k++) nor.push(...n);
    top.push(a[3] ?? 0);
  };
  const push = (p, n, t) => {
    pos.push(p[0], p[1], p[2]);
    nor.push(n[0], n[1], n[2]);
    top.push(t);
  };
  for (let i = 0; i < 6; i++) {
    const [x0, z0] = V(i, R0);
    const [x1, z1] = V(i + 1, R0);
    const [a0, b0] = V(i, R0 - bev);
    const [a1, b1] = V(i + 1, R0 - bev);
    const n = [(x0 + x1) / 2, 0, (z0 + z1) / 2];
    const l = Math.hypot(n[0], n[2]);
    n[0] /= l;
    n[2] /= l;
    // dessus
    push([0, 1, 0], [0, 1, 0], 1);
    push([a1, 1, b1], [0, 1, 0], 1);
    push([a0, 1, b0], [0, 1, 0], 1);
    // biseau (y codé : 1 = haut, 0.999 = haut - biseau)
    const bn = [n[0] * 0.7, 0.7, n[2] * 0.7];
    push([a0, 1, b0], bn, 2);
    push([a1, 1, b1], bn, 2);
    push([x1, 1, z1], bn, 3);
    push([a0, 1, b0], bn, 2);
    push([x1, 1, z1], bn, 3);
    push([x0, 1, z0], bn, 3);
    // flanc
    push([x0, 1, z0], n, 3);
    push([x1, 1, z1], n, 3);
    push([x1, 0, z1], n, 0);
    push([x0, 1, z0], n, 3);
    push([x1, 0, z1], n, 0);
    push([x0, 0, z0], n, 0);
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('aTop', new THREE.Float32BufferAttribute(top, 1));
  const off = [];
  const nx = Math.ceil(radius / HEX_SX);
  const nz = Math.ceil(radius / HEX_SZ);
  for (let i = -nx; i <= nx; i++)
    for (let j = -nz; j <= nz; j++)
      for (const s of [0, 0.5]) {
        const x = (i + s) * HEX_SX;
        const z = (j + s) * HEX_SZ;
        if (Math.hypot(x, z) < radius && Math.hypot(x, z) > 4) off.push(x, z);
      }
  g.setAttribute('aOff', new THREE.InstancedBufferAttribute(new Float32Array(off), 2));
  g.instanceCount = off.length / 2;
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...hexU, uSunDir: skyU.uSunDir, uSunCol: skyU.uSunCol, uHor: skyU.uHor, uTopSky: skyU.uTop, uCorona: skyU.uCorona, uMoon: skyU.uMoon },
    vertexShader: /* glsl */ `
      attribute vec2 aOff; attribute float aTop;
      ${NOISE_GLSL} ${TERRAIN_GLSL}
      varying vec3 vW, vN; varying float vT, vH, vRnd, vY;
      void main(){
        float sx = ${HEX_SX.toFixed(6)};
        float fl = mod(uFlow, sx);
        float id = floor(uFlow / sx);
        vec2 w = aOff - vec2(fl, 0.);
        vec2 cell = aOff + vec2(id * sx, 0.);
        float h = terrain(cell, w);
        vec3 p = position;
        float y = p.y > .5 ? h - (aTop > 2.5 ? .035 : 0.) : -.2;
        vec3 q = vec3(p.x + w.x, y, p.z + w.y);
        vW = q; vN = normal; vT = aTop; vH = h; vRnd = h21(cell * .713); vY = h - y;
        gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.);
        if (h < .012) gl_Position = vec4(0., 0., -9., 1.); // à plat : c'est le sol qui prend le relais
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vW, vN; varying float vT, vH, vRnd, vY;
      uniform vec3 uBase, uTopC, uLine, uTopSky; uniform float uLineP, uTime, uMoon, uPulseT, uPulseA; ${FOG}
      void main(){
        vec3 N = normalize(vN); vec3 V = cameraPosition - vW; float d = length(V); V /= d;
        vec3 L = normalize(uSunDir + vec3(0., .16, 0.));
        float nl = max(dot(N, L), 0.);
        vec3 H = normalize(L + V);
        float sp = pow(max(dot(N, H), 0.), 60.) * 2.2;
        float fr = pow(1. - max(dot(N, V), 0.), 4.);
        float lum = mix(1., .3, smoothstep(.6, 1., uMoon));
        vec3 c = uBase * (.4 + .6 * N.y);
        c = mix(c, uTopC, step(.5, vT) * step(vT, 1.5));
        c += (uBase + .02) * uSunCol * nl * 1.7 * lum + uSunCol * sp * .5 * lum;
        c += mix(uHor * 1.4, uTopSky, .5 + .5 * N.y) * fr * .75;
        // arêtes : lumière qui coule sur les colonnes, plus vive près du haut
        float edge = smoothstep(1.4, 2.4, vT) * smoothstep(.06, .0, vY);
        float br = .35 + .65 * smoothstep(.55, 1., sin(vRnd * 90. + uTime * .7 + vH));
        float rd = length(vW.xz); float ring = exp(-pow((rd - uPulseT * 34.) * .3, 2.)) * uPulseA;
        c += uLine * edge * uLineP * (br + ring * 6.);
        c += uLine * exp(-vY * 2.3) * step(vT, .5 + 3.) * (1. - step(.5, vT) * step(vT, 1.5)) * uLineP * .035 * (br + ring * 5.);
        c = mix(c, fogCol(-V), fogA(d));
        gl_FragColor = vec4(c, 1.);
      }`,
    toneMapped: false,
  });
  const m = new THREE.Mesh(g, mat);
  m.frustumCulled = false;
  m.name = 'field';
  return m;
}

export function makeFloor(engine) {
  const g = new THREE.PlaneGeometry(620, 620, 1, 1);
  g.rotateX(-Math.PI / 2);
  const u = {
    ...hexU,
    uSunDir: skyU.uSunDir, uSunCol: skyU.uSunCol, uHor: skyU.uHor, uCorona: skyU.uCorona, uTopSky: skyU.uTop,
    tMirror: { value: engine.mirror?.texture || null },
    uMirrorOn: { value: engine.mirror ? 1 : 0 },
    uRes: { value: new THREE.Vector2(1, 1) },
    uRefl: { value: 0.9 },
    uRough: { value: 0.35 },
    uWet: { value: 0 },
    uRain: { value: 0 },
    uFloorC: { value: new THREE.Color(0x050506) },
    uSoft: { value: 0 }, // 1 : sol de studio clair, sans joints
    uFoot: { value: new THREE.Vector3(2.1, 0.86, 1) },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u,
    extensions: { derivatives: true },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */ `
      varying vec3 vW; uniform sampler2D tMirror; uniform vec2 uRes; uniform vec3 uFloorC, uLine, uPointer, uTopSky;
      uniform float uRefl, uRough, uWet, uRain, uLineP, uGrid, uMirrorOn, uSoft, uGloss; uniform vec3 uFoot; ${NOISE_GLSL} ${HEX_GLSL} ${TERRAIN_GLSL} ${FOG}
      vec2 ripple(vec2 p, float t){
        vec2 acc = vec2(0.);
        for (int k = 0; k < 2; k++) {
          vec2 q = p * (1.6 + float(k) * .9) + float(k) * 13.7; vec2 i = floor(q), f = fract(q) - .5;
          float h = h21(i + float(k) * 5.); float ti = fract(t * (.7 + h * .5) + h * 7.);
          vec2 o = (vec2(h21(i + 2.3), h21(i + 8.1)) - .5) * .5; vec2 d = f - o; float l = length(d) + 1e-4;
          float w = sin((l - ti * .55) * 46.) * exp(-abs(l - ti * .55) * 22.) * (1. - ti);
          acc += d / l * w;
        }
        return acc;
      }
      void main(){
        vec2 p = vW.xz + vec2(uFlow, 0.);
        vec4 hc = hexCell(p); float e = hexEdge(hc.xy);
        float d = distance(cameraPosition, vW); vec3 V = (cameraPosition - vW) / d;
        float aa = fwidth(e) + 1e-4; float far = smoothstep(.5, .05, aa);
        float seam = (1. - smoothstep(.007, .007 + aa * 1.4, e)) * far;
        float rnd = h21(hc.zw * .713);
        // petites variations de brillance d'une dalle à l'autre
        vec2 tilt = (vec2(h21(hc.zw + 1.7), h21(hc.zw + 4.1)) - .5) * .012 * (1. - uSoft) * far;
        float grain = vn(p * 3.1) * .5 + vn(p * 9.7) * .5;
        vec2 nrm = tilt + (grain - .5) * .006 * uRough;
        float rd = length(vW.xz);
        if (uRain > .001) nrm += ripple(vW.xz, uTime) * .09 * uRain * smoothstep(26., 4., d);
        if (uWet > .001) nrm += vec2(vn(p * 1.3 + uTime * .4) - .5, vn(p * 1.3 + 9. - uTime * .33) - .5) * .05 * uWet;
        float fres = mix(.14, 1., pow(1. - max(V.y, 0.), 3.2));
        vec3 c = uFloorC * (1. + (rnd - .5) * .5 * (1. - uSoft));
        vec3 refl;
        if (uMirrorOn > .5) {
          vec2 uv = gl_FragCoord.xy / uRes; uv.y = 1. - uv.y; 
          uv += nrm * vec2(1., 1.6) * min(3., 14. / d);
          float lod = clamp(uRough * (1.2 + grain * 1.6 + smoothstep(4., 40., d) * 1.5), 0., 5.);
          refl = textureLod(tMirror, uv, lod).rgb;
        } else refl = fogCol(-V) * .8 + uTopSky * .3;
        c += min(refl, vec3(14.)) * fres * uRefl * (.72 + rnd * .28 * (1. - uSoft) + .28 * uSoft) * uGloss * (1. - seam * .8);
        // joints lumineux
        float glow = exp(-e * 22.) * far;
        float br = .16 + .84 * smoothstep(.62, 1., sin(rnd * 90. + uTime * .55)) + .4 * smoothstep(.55, .8, vn(hc.zw * .16 + uTime * .12));
        float ring = exp(-pow((rd - uPulseT * 34.) * .35, 2.)) * uPulseA;
        float pd = length(vW.xz - uPointer.xz); float ptr = exp(-pd * pd * .55) * uPointer.y;
        float near = smoothstep(46., 3., rd);
        c += uLine * uGrid * ((seam * 1.6 + glow * .22) * (br * near + ring * 7. + ptr * 5.) + ring * .08 + ptr * .05);
        // ombre de contact sous la voiture
        vec2 fq = abs(vW.xz) - uFoot.xy + .3; float sd = length(max(fq, 0.)) + min(max(fq.x, fq.y), 0.) - .3;
        float ao = mix(1., clamp(1. - .97 * exp(-max(sd, 0.) * 5.5) * (sd < 0. ? 1. : .86), 0., 1.), uFoot.z);
        c *= mix(ao, 1., .0);
        c = mix(c, fogCol(-V), fogA(d));
        gl_FragColor = vec4(c, 1.);
      }`,
    toneMapped: false,
  });
  const m = new THREE.Mesh(g, mat);
  m.frustumCulled = false;
  m.name = 'floor';
  m.renderOrder = -1;
  return m;
}
