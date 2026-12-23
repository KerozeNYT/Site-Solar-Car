import { THREE } from './engine.js';
import { NOISE_GLSL } from './glsl.js';

/* The SOLAR CAR 37 workshop, rebuilt from its photos. Its light is computed beforehand (Blender,
   Cycles), one circuit at a time: hexagons, violet frame, chevrons and spotlights, daylight. Here
   the circuits are only dosed, the reflections added and the floor tiles drawn. */
export const shopU = {
  uHex: { value: 0 }, uVio: { value: 0 }, uIns: { value: 0 }, uDay: { value: 0 },
  uHexC: { value: new THREE.Color(0.9, 0.96, 1.0) },
  uVioC: { value: new THREE.Color(0.3, 0.07, 1.0) },
  uInsC: { value: new THREE.Color(1.0, 0.97, 0.92) },
  uDayC: { value: new THREE.Color(0.8, 0.9, 1.0) },
  uIgn: { value: 9 }, // tubes lighting up one after the other (distance from the back wall)
  uT: { value: 0 },
  uShopOn: { value: 0 },
};
const ROOM = { X0: -4.35, X1: 4.45, Z: 3.05, LY: 3.0, FX: 3.82, FZ: 2.45, R: 0.76, Z0: -3.45, Z1: 6.6, HX: 10.9 };
const f = (x) => Number(x).toFixed(4);

/** the tubes seen in a reflection: ceiling (hexagons, frame) and walls (chevrons), computed exactly */
export const SHOP_GLSL = /* glsl */ `
  uniform float uHex, uVio, uIns, uDay, uIgn, uT, uShopOn; uniform vec3 uHexC, uVioC, uInsC, uDayC; const vec3 uVioL = vec3(.30, .14, .62);
  float igni(float x){ float d = (x + 4.4); float k = smoothstep(d, d + .35, uIgn); return k * (1. - step(k, .98) * step(.35, fract(sin(floor(uT * 26.) + floor(x * 3.)) * 437.5))); }
  float segD(vec2 p, vec2 a, vec2 b){ vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)); }
  float hexLine(vec2 p){ // p = (x, z) ; côtés parallèles à x
    vec2 q = p.yx / ${f(ROOM.R)}; vec2 hs = vec2(1.7320508, 3.);
    vec2 a = mod(q + hs * .5, hs) - hs * .5; vec2 b = mod(q, hs) - hs * .5;
    vec2 g = abs(dot(a, a) < dot(b, b) ? a : b);
    return (.8660254 - max(g.x, dot(g, vec2(.5, .8660254)))) * ${f(ROOM.R)};
  }
  float lineI(float d, float w, float b){ float s = w + b; return smoothstep(s, max(0., w - b), d) * w / s; }
  vec3 shopTubes(vec3 P, vec3 R, float b){
    vec3 c = vec3(0.);
    if (R.y > .02) {
      float t = (${f(ROOM.LY)} - P.y) / R.y; vec2 q = P.xz + R.xz * t;
      if (t > 0. && t < 30.) {
        float bb = b * t + .004; vec2 aq = abs(q) - vec2(${f(ROOM.FX)}, ${f(ROOM.FZ)}); float inside = max(aq.x, aq.y);
        float on = igni(q.x);
        c += uHexC * uHex * lineI(hexLine(q), .02, bb) * smoothstep(.03, -.03, inside) * on * 21.;
        c += (uVioC * 24. + 1.2) * uVio * lineI(abs(inside), .02, bb);
      }
    }
    if (uIns > .003 && abs(R.z) > .02) {
      float zw = sign(R.z) * ${f(ROOM.Z - 0.05)}; float t = (zw - P.z) / R.z; vec3 q = P + R * t;
      if (t > 0. && q.y > 0. && q.y < 3.2 && q.x < 3.6 && q.x > -4.2) {
        float bb = b * t + .004; float x = mod(q.x + 3.55, 1.47); float d = 9.;
        for (int k = 0; k < 2; k++) { float o = x - float(k) * -1.47; d = min(d, min(segD(vec2(o, q.y), vec2(0., 2.62), vec2(.6, 1.42)), segD(vec2(o, q.y), vec2(.6, 1.42), vec2(0., .22)))); }
        c += uInsC * uIns * lineI(d, .017, bb) * 18. * smoothstep(0., .25, q.y) * smoothstep(3.6, 3.1, q.x) * smoothstep(-4.2, -3.8, q.x);
        float fx = abs(mod(q.x + 2.82 + .735, 1.47) - .735); vec2 fd = max(abs(vec2(fx, q.y - 2.57)) - vec2(.085, .05), 0.);
        c += uInsC * uIns * exp(-dot(fd, fd) / (.0004 + bb * bb)) * 30. * .013 / (.013 + bb * bb * 3.);
      }
    }
    return c;
  }
  // reflection corrected for the position: the box of the room, seen from where the environment was taken
  vec3 boxDir(vec3 P, vec3 R){
    vec3 mn = vec3(${f(ROOM.X0)}, -.02, ${f(-ROOM.Z)}), mx = vec3(${f(ROOM.HX)}, 3.35, ${f(ROOM.Z)});
    vec3 a = (mx - P) / R, b = (mn - P) / R; vec3 m = max(a, b); float t = min(min(m.x, m.y), m.z);
    return P + R * max(t, 0.) - vec3(0., .95, 0.);
  }
`;

const PANO_VERT = 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';

export class Workshop {
  constructor(world) {
    this.world = world;
    this.group = new THREE.Group();
    this.group.name = 'workshop';
    world.scene.add(this.group);
    this.parts = {};
  }
  async load(base) {
    if (this.ready) return this.ready;
    const T = new THREE.TextureLoader();
    const tex = async (u, o = {}) => {
      const t = await T.loadAsync(u);
      t.colorSpace = THREE.NoColorSpace;
      t.flipY = o.flip ?? true;
      t.generateMipmaps = o.mip ?? false;
      t.minFilter = o.mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
      if (o.wrap) t.wrapS = THREE.RepeatWrapping;
      t.anisotropy = o.aniso ?? 1;
      return t;
    };
    this.ready = (async () => {
      const [meta, bin, lmA, lmD, fA, fD, sh, p0, p1, p2, p3] = await Promise.all([
        fetch(`${base}atelier.json`).then((r) => r.json()),
        fetch(`${base}atelier.bin`).then((r) => r.arrayBuffer()),
        tex(`${base}lm.webp`), tex(`${base}lm-jour.webp`), tex(`${base}sol.webp`), tex(`${base}sol-jour.webp`), tex(`${base}ombre.webp`),
        ...['hex', 'vio', 'insp', 'day'].map((n) => tex(`${base}env-${n}.webp`, { wrap: true })),
      ]);
      this.meta = meta;
      this.build(meta, bin, lmA, lmD);
      this.buildFloor(fA, fD, sh, meta);
      this.buildEnv([p0, p1, p2, p3], meta);
      this.buildDecals();
      return this;
    })();
    return this.ready;
  }

  build(meta, bin, lmA, lmD) {
    const s = meta.scale;
    const mat = (this.mat = new THREE.ShaderMaterial({
      uniforms: { ...shopU, tA: { value: lmA }, tD: { value: lmD }, uK: { value: new THREE.Vector4(...meta.k) }, uEnv: { value: null }, uFogC: { value: new THREE.Color(0, 0, 0) } },
      vertexShader: /* glsl */ `
        attribute vec2 aUv; attribute vec4 aCol, aMat; varying vec3 vP, vN, vC; varying vec2 vU; varying vec4 vM;
        void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normal; vU = aUv; vC = pow(aCol.rgb, vec3(2.2)); vM = vec4(aCol.a, aMat.xyz * vec3(1., 255., 255.)); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: /* glsl */ `
        varying vec3 vP, vN, vC; varying vec2 vU; varying vec4 vM; uniform sampler2D tA, tD; uniform vec4 uK; uniform samplerCube uEnv;
        ${NOISE_GLSL} ${SHOP_GLSL}
        void main(){ // caisse masquée : au premier plan du film, elle prend trop de place
          if (vP.x < -4.05 && cameraPosition.x < -3.9 && distance(cameraPosition, vP) < .75) discard; // la caméra passe à travers le mur du fond
          if (vP.x > 2.42 && vP.x < 2.98 && vP.z > 2.42 && vP.z < 2.8 && vP.y > .008 && vP.y < .46) discard;
          vec3 N = normalize(vN); vec3 V = normalize(cameraPosition - vP); float rough = vM.x, metal = vM.y; int pat = int(vM.z + .5), grp = int(vM.w + .5);
          vec3 alb = vC; vec3 lm = texture2D(tA, vU).rgb; float ld = texture2D(tD, vU).r;
          lm = lm * lm * uK.xyz; ld = ld * ld * uK.w;
          float d = distance(cameraPosition, vP); float occ = 1.;
          if (pat == 1) { // peinture noire au rouleau
            vec2 q = abs(N.x) > .5 ? vP.zy : vP.xy; float n = vn(q * vec2(34., 9.)) * .5 + vn(q * 90.) * .5; float big = fbm(q * 1.4);
            alb *= .82 + .36 * big; rough = .5 + .22 * n; N = normalize(N + (abs(N.x) > .5 ? vec3(0., n - .5, big - .5) : vec3(big - .5, n - .5, 0.)) * .012);
          } else if (pat == 2) { // film noir froissé, tendu entre les solives
            vec2 q = vP.xz; vec2 e = vec2(.012, 0.); 
            #define FOIL(p) (fbm(p * vec2(2.2, 7.)) * .8 + abs(vn(p * vec2(9., 31.)) - .5) * .5 + vn(p * vec2(23., 70.)) * .16)
            float h0 = FOIL(q); vec2 g = vec2(FOIL(q + e.xy) - h0, FOIL(q + e.yx) - h0) / e.x; N = normalize(vec3(g.x * .11, -1., g.y * .11)); rough = .2;
          } else if (pat == 3) { float n = vn(vP.xz * vec2(40., 6.) + vP.y * 30.); alb *= .5 + .5 * n; }
          else if (pat == 4) { // bardage nervuré
            float u = abs(N.x) > .5 ? vP.z : vP.x; float aa = fwidth(u) * 1.2; float r = fract(u / .25) * .25; float rib = smoothstep(0., .012 + aa, r) * smoothstep(.052 + aa, .04, r); float s2 = smoothstep(0., .006 + aa, abs(fract(u / .25 + .5) * .25 - .125) ); 
            float side = (1. - smoothstep(0., .012 + aa, abs(r - .006))) - (1. - smoothstep(0., .012 + aa, abs(r - .046))); vec3 tn = abs(N.x) > .5 ? vec3(0., 0., 1.) : vec3(1., 0., 0.); N = normalize(N + tn * side * .6 * smoothstep(.05, .01, aa)); alb *= 1. - .18 * abs(side) * smoothstep(.06, .01, aa); alb *= .94 + .1 * vn(vP.xy * .8 + vP.z);
          } else if (pat == 6) { float k = fract((vP.x + vP.y) * 9.); alb = mix(vec3(.012), alb, smoothstep(.48, .52, k)); }
          else if (pat == 7) { // volet roulant : lames et petites fentes de jour
            float l = fract(vP.y / .045); alb *= .7 + .5 * l; vec2 h = vec2(fract(vP.z / .034), l); float hole = step(.2, h.x) * step(h.x, .8) * step(.86, h.y); alb = mix(alb, vec3(0.), hole);
            gl_FragColor = vec4(alb * (uHexC * uHex * lm.r + uVioC * uVio * lm.g + uInsC * uIns * lm.b) + uDayC * hole * uDay * 2.4, 1.); return; }
          vec3 L = uHexC * uHex * lm.r * min(1., uIgn / 6.) + uVioL * uVio * lm.g * 2.6 + uInsC * uIns * lm.b + uDayC * uDay * ld; L = L / (1. + max(L.r, max(L.g, L.b)) * .16);
          vec3 c = alb * (1. - metal) * L;
          float nv = max(dot(N, V), 0.); vec3 F0 = mix(vec3(.04), alb, metal); vec3 F = F0 + (max(vec3(1. - rough), F0) - F0) * pow(1. - nv, 5.);
          vec3 R = reflect(-V, N); vec3 bd = boxDir(vP, R);
          vec3 env = textureLod(uEnv, bd, pat == 1 ? 4.6 : rough * 6.5).rgb; float lum = dot(L, vec3(.33));
          occ = clamp(lum * 5. + .25, 0., 1.);
          if (pat != 2) { if (rough < .55 && pat != 1) env += shopTubes(vP + N * .02, R, .02 + rough * rough * .8) * (1. - smoothstep(.3, .55, rough)); }
          else { // film noir : presque noir, avec des éclats fins là où les plis renvoient les tubes
            vec2 q = vP.xz; float r1 = vn(q * vec2(3.1, 26.) + fbm(q * 2.) * 4.), r2 = vn(q * vec2(17., 5.) + 7. + fbm(q * 3.1) * 5.); float gl = pow(r1, 12.) * 1.3 + pow(r2, 13.) * .9; float soft = pow(fbm(q * vec2(2.5, 6.)), 2.);
            c *= .14; env = env * .2 + (uHexC * uHex * lm.r * min(1., uIgn / 6.) + uVioC * uVio * lm.g * 3. + uInsC * uIns * lm.b * .5 + uDayC * uDay * ld * .5) * (gl + soft * .02); F = vec3(.06 + .22 * pow(1. - nv, 4.)); occ = .8; }
          c += env * F * occ;
          if (grp > 0) { // tubes et projecteurs
            float on = grp == 1 ? uHex * igni(vP.x) : grp == 2 ? uVio : grp == 5 ? uDay : uIns; vec3 e = grp == 1 ? uHexC * 7. : grp == 2 ? uVioC * 8. + vec3(.75, .55, .9) : grp == 5 ? uDayC * 2.6 : uInsC * (grp == 4 ? 11. : 6.5);
            float core = grp == 5 ? 1. : .55 + .45 * nv; if (grp == 5 && vP.x > 5.) { float s = smoothstep(.2, 4.5, vP.y); e = mix(vec3(.42, .5, .3), vec3(.85, .93, 1.), smoothstep(.1, .24, s + .06 * fbm(vP.zy * 2.))) * 2.6; }
            c = c * (1. - min(on, 1.) * .7) + e * on * core; }
          gl_FragColor = vec4(c, 1.);
        }`,
      toneMapped: false,
    }));
    for (const [name, o] of Object.entries(meta.objects)) {
      const g = new THREE.BufferGeometry();
      const stride = 24;
      const i16 = new THREE.InterleavedBuffer(new Int16Array(bin, o.v, (o.nv * stride) / 2), stride / 2);
      const p = new Float32Array(o.nv * 3);
      const src = new Int16Array(bin, o.v, (o.nv * stride) / 2);
      for (let k = 0; k < o.nv; k++) for (let a = 0; a < 3; a++) p[k * 3 + a] = src[k * (stride / 2) + a] * s;
      g.setAttribute('position', new THREE.BufferAttribute(p, 3));
      const i8 = new THREE.InterleavedBuffer(new Int8Array(bin, o.v, o.nv * stride), stride);
      const u8 = new THREE.InterleavedBuffer(new Uint8Array(bin, o.v, o.nv * stride), stride);
      const u16 = new THREE.InterleavedBuffer(new Uint16Array(bin, o.v, (o.nv * stride) / 2), stride / 2);
      void i16;
      g.setAttribute('normal', new THREE.InterleavedBufferAttribute(i8, 3, 8, true));
      g.setAttribute('aUv', new THREE.InterleavedBufferAttribute(u16, 2, 6, true));
      g.setAttribute('aCol', new THREE.InterleavedBufferAttribute(u8, 4, 16, true));
      g.setAttribute('aMat', new THREE.InterleavedBufferAttribute(u8, 4, 20, true));
      g.setIndex(new THREE.BufferAttribute(o.wide ? new Uint32Array(bin, o.i, o.ni) : new Uint16Array(bin, o.i, o.ni), 1));
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mat);
      m.name = name;
      this.group.add(m);
      this.parts[name] = m;
    }
  }

  buildFloor(tA, tD, tS, meta) {
    const E = this.world.eng;
    const [x0, x1, z0, z1] = meta.room.FB;
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
    g.rotateX(-Math.PI / 2);
    g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
    const u = (this.floorU = {
      ...shopU, tA: { value: tA }, tD: { value: tD }, tS: { value: tS }, uK: { value: new THREE.Vector4(...meta.kf) }, uFB: { value: new THREE.Vector4(x0, x1, z0, z1) }, uEnv: { value: null },
      tMirror: { value: E.mirror?.texture || null }, uMirrorOn: { value: E.mirror ? 1 : 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uFoot: { value: new THREE.Vector3(2.1, 0.86, 1) }, uWet: { value: 0 }, uRain: { value: 0 }, uRed: { value: 0 }, uTail: { value: new THREE.Vector3(-2.25, 0.8, 0.7) }, uBeam: { value: 0 },
    });
    const m = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: u,
        vertexShader: 'varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: /* glsl */ `
          varying vec3 vP; uniform sampler2D tA, tD, tS, tMirror; uniform vec4 uK, uFB; uniform vec2 uRes; uniform vec3 uFoot, uTail; uniform samplerCube uEnv; uniform float uMirrorOn, uWet, uRain, uRed, uBeam;
          ${NOISE_GLSL} ${SHOP_GLSL}
          const float A = .1155;
          // dalles clipsées : losanges (cubes en trompe-l'œil) remplis de nervures, comme au sol de l'atelier
          vec4 tile(vec2 p, float aa, out vec2 nrm){
            vec2 hs = vec2(1.7320508, 3.) * A; vec2 a = mod(p, hs) - hs * .5; vec2 b = mod(p - hs * .5, hs) - hs * .5; vec2 g = dot(a, a) < dot(b, b) ? a : b; vec2 id = p - g;
            float an = atan(g.x, g.y); float k = floor((an + 3.14159265) / 2.0943951); float c0 = -3.14159265 + k * 2.0943951;
            vec2 e1 = vec2(sin(c0), cos(c0)), e2 = vec2(sin(c0 + 2.0943951), cos(c0 + 2.0943951));
            // coordonnées dans le losange (e1, e2)
            float det = e1.x * e2.y - e1.y * e2.x; vec2 uv = vec2(g.x * e2.y - g.y * e2.x, e1.x * g.y - e1.y * g.x) / det / A;
            float w = aa / A; float N = 7.; float s = fract(uv.y * N); float wn = w * N;
            float slot = smoothstep(.30 - wn * .5, .30 + wn * .5, s) * smoothstep(.80 + wn * .5, .80 - wn * .5, s);
            float ends = smoothstep(.05, .05 + w, uv.x) * smoothstep(.95, .95 - w, uv.x) * smoothstep(.02, .02 + w, abs(uv.x - .5) - .0);
            slot *= ends; float edge = 1. - smoothstep(0., .02 + w, min(min(uv.x, uv.y), min(1. - uv.x, 1. - uv.y)));
            float far = smoothstep(1.6, .5, wn); slot = mix(.44, slot, far); edge *= smoothstep(.5, .1, w);
            vec2 t = normalize(vec2(-e1.y, e1.x)); nrm = t * ((s > .3 && s < .55) ? 1. : (s > .7 && s < .95) ? -1. : 0.) * far * .22;
            return vec4(slot, edge, h21(id * 7.3 + k), far);
          }
          vec2 ripple(vec2 p, float t){ vec2 acc = vec2(0.); for (int k = 0; k < 2; k++) { vec2 q = p * (1.9 + float(k)) + float(k) * 13.7; vec2 i = floor(q), f = fract(q) - .5; float h = h21(i + float(k) * 5.); float ti = fract(t * (.8 + h * .5) + h * 7.); vec2 d = f - (vec2(h21(i + 2.3), h21(i + 8.1)) - .5) * .5; float l = length(d) + 1e-4; float w = sin((l - ti * .55) * 46.) * exp(-abs(l - ti * .55) * 22.) * (1. - ti); acc += d / l * w; } return acc; }
          void main(){
            vec2 luv = (vP.xz - uFB.xz) / (uFB.yw - uFB.xz); vec3 lm = texture2D(tA, luv).rgb; float ld = texture2D(tD, luv).r;
            { // ombre de la caisse masquée : reprise sur les dalles voisines
              float bu = (vP.x - 2.15) / 1.1; float bk = step(0., bu) * step(bu, 1.) * smoothstep(2.1, 2.2, vP.z) * step(vP.z, 3.05);
              if (bk > 0.) { vec2 la = (vec2(2.15, vP.z) - uFB.xz) / (uFB.yw - uFB.xz), lb = (vec2(3.25, vP.z) - uFB.xz) / (uFB.yw - uFB.xz);
                lm = mix(lm, mix(texture2D(tA, la).rgb, texture2D(tA, lb).rgb, bu), bk); ld = mix(ld, mix(texture2D(tD, la).r, texture2D(tD, lb).r, bu), bk); } }
            lm = lm * lm * uK.xyz; ld = ld * ld * uK.w;
            float d = distance(cameraPosition, vP); vec3 V = (cameraPosition - vP) / d; float aa = length(fwidth(vP.xz)) * .7;
            // ombre calculée de la voiture, mise à ses dimensions
            vec2 sp = vP.xz / vec2(uFoot.x / 2.13, uFoot.y / .86); vec2 suv = sp / vec2(7.2, 4.4) + .5; vec2 sh = vec2(1.);
            if (suv.x > 0. && suv.x < 1. && suv.y > 0. && suv.y < 1.) { float ed = smoothstep(0., .08, min(min(suv.x, 1. - suv.x), min(suv.y, 1. - suv.y))); sh = mix(vec2(1.), texture2D(tS, suv).rg, ed); } sh = mix(vec2(1.), sh, uFoot.z);
            vec3 L = uHexC * uHex * lm.r * min(1., uIgn / 6.) * sh.x + uVioL * uVio * lm.g * 2.6 * mix(sh.y, 1., .35) + uInsC * uIns * lm.b * sh.y + uDayC * uDay * ld * mix(sh.y, 1., .3);
            // feux arrière et phares sur le sol
            vec2 q1 = vP.xz - vec2(uTail.x, uTail.z), q2 = vP.xz - vec2(uTail.x, -uTail.z); float back = smoothstep(.15, -.5, vP.x - uTail.x);
            L += vec3(1., .035, .02) * uRed * back * (1. / (.3 + dot(q1, q1) * 1.5) + 1. / (.3 + dot(q2, q2) * 1.5)) * .55;
            float bx = vP.x + uTail.x; if (uBeam > .001 && bx > 0.) { float sp2 = .42 + bx * .3; float bz = min(abs(vP.z - uTail.z * .9), abs(vP.z + uTail.z * .9)); L += vec3(.86, .94, 1.) * uBeam * exp(-pow(bz / sp2, 2.) * 1.6) * smoothstep(.2, 1.4, bx) * (3.2 / (1. + bx * bx * .10)); }
            vec3 c; float rough; vec2 nr = vec2(0.); float refl; 
            bool shop = vP.x < ${f(ROOM.X1 + 0.07)};
            if (shop) {
              vec4 t = tile(vP.xz, aa, nr); vec2 ap = abs(vP.xz); bool ring = max(ap.x / 3.6, ap.y / 2.0) < 1. && max(ap.x / 2.8, ap.y / 1.2) > 1.;
              vec3 alb = ring ? vec3(.70, .40, .05) : vec3(.030, .030, .034); float dirt = fbm(vP.xz * 2.3) * .5 + fbm(vP.xz * 11.) * .5;
              alb *= (.8 + .4 * dirt) * (.93 + .14 * t.z); alb *= mix(1., .09, t.x); alb *= 1. - .18 * t.y;
              vec2 sm = abs(fract(vP.xz / .4 + .5) - .5) * .4; float seam = 1. - smoothstep(.0012, .0012 + aa * 1.2, min(sm.x, sm.y)); alb *= 1. - .55 * seam * smoothstep(.03, .004, aa);
              c = alb * L; rough = .42 + .2 * dirt; refl = (1. - t.x * .85) * .5;
            } else {
              float n = fbm(vP.xz * 1.1); float n2 = fbm(vP.xz * 7. + 4.); vec3 alb = vec3(.27, .265, .25) * (.62 + .55 * n + .25 * n2); alb *= 1. - .25 * smoothstep(.55, .75, fbm(vP.xz * .7 + 9.));
              // seen from far outside, the slab in front of the door stays in the shade: the eye goes to the
              // workshop. Nearer (the last picture of the film, on phones), it keeps the look of the film
              alb *= mix(1., .05 + .16 * smoothstep(7.2, 4.5, vP.x), smoothstep(6.2, 7.4, cameraPosition.x));
              c = alb * L; rough = .28 + .4 * n; refl = mix(1., .22, smoothstep(6.2, 7.4, cameraPosition.x)); nr = (vec2(n2, n) - .5) * .03;
            }
            float wet = uWet * (shop ? smoothstep(.25, .6, fbm(vP.xz * 1.1 + 3.) + uWet * .35) : .3 * smoothstep(3., 0., vP.x - 4.5));
            if (uRain > .001) nr += ripple(vP.xz, uT) * .5 * uRain; 
            nr = mix(nr, nr * .18 + (vec2(vn(vP.xz * 3. + uT * .5), vn(vP.xz * 3. + 9. - uT * .4)) - .5) * .03, wet); rough = mix(rough, .05, wet); c *= 1. - .35 * wet; refl = mix(refl, 1., wet);
            vec3 N = normalize(vec3(nr.x, 1., nr.y)); float nv = max(dot(N, V), 0.); float F = .04 + (max(1. - rough, .04) - .04) * pow(1. - nv, 5.); F = mix(F, .05 + .95 * pow(1. - nv, 5.), wet);
            vec3 R = reflect(-V, N); vec3 env = textureLod(uEnv, boxDir(vP, R), rough * 6.).rgb * .9 + shopTubes(vP, R, .015 + rough * rough * .55) * .8;
            if (uMirrorOn > .5) {
              vec2 uv = gl_FragCoord.xy / uRes; uv.y = 1. - uv.y; uv += nr * vec2(.5, .8) * min(1.5, 6. / d) * .35; float lod = clamp(rough * 7.5, 0., 5.5);
              vec3 mi = (textureLod(tMirror, uv, lod).rgb + textureLod(tMirror, uv + vec2(0., .012 * rough * 3.), lod).rgb + textureLod(tMirror, uv - vec2(0., .012 * rough * 3.), lod).rgb) / 3.; env = min(mi, vec3(10.));
            }
            c += env * F * refl * mix(1., .35 + .65 * sh.x, .8);
            gl_FragColor = vec4(c, 1.);
          }`,
        toneMapped: false,
      })
    );
    m.name = 'sol';
    this.floor = m;
    this.group.add(m);
  }

  /** l'environnement reflété : quatre panoramas (un par circuit), dosés comme les lumières */
  buildEnv(p, meta) {
    const env = this.world.env;
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(50, 48, 32),
      new THREE.ShaderMaterial({
        uniforms: { ...shopU, p0: { value: p[0] }, p1: { value: p[1] }, p2: { value: p[2] }, p3: { value: p[3] }, uK: { value: new THREE.Vector4(...meta.kp) }, uAdd: { value: new THREE.Color(0, 0, 0) } },
        vertexShader: PANO_VERT,
        fragmentShader: `varying vec3 vDir; uniform sampler2D p0, p1, p2, p3; uniform vec4 uK; ${SHOP_GLSL}
          vec3 g(sampler2D t, vec2 u, float k){ vec3 c = texture2D(t, u).rgb; return c * c * k; }
          void main(){ vec3 d = normalize(vDir); vec2 u = vec2(atan(d.z, d.x) / 6.2831853 + .5, asin(clamp(d.y, -1., 1.)) / 3.14159265 + .5);
            vec3 c = g(p0, u, uK.x) * uHex * min(1., uIgn / 6.) + g(p1, u, uK.y) * uVio + g(p2, u, uK.z) * uIns + g(p3, u, uK.w) * uDay; gl_FragColor = vec4(c, 1.); }`,
        side: THREE.BackSide, depthWrite: false, toneMapped: false,
      })
    );
    m.name = 'pano';
    m.position.copy(env.cube.position);
    env.scene.add(m);
    this.pano = m;
  }

  buildDecals() {
    // la plaque « Premium partner » au-dessus de la fenêtre, comme dans l'atelier
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 340;
    const g = c.getContext('2d');
    g.fillStyle = '#0c0d10';
    g.fillRect(0, 0, 512, 340);
    g.textAlign = 'center';
    g.fillStyle = '#d9dbe0';
    g.font = '600 34px Archivo, Arial, sans-serif';
    g.fillText('PREMIUM PARTNER', 256, 96);
    g.fillStyle = '#ffffff';
    g.font = '700 64px Archivo, Arial, sans-serif';
    g.fillText('SOLAR CAR', 256, 190);
    g.fillStyle = 'rgba(255,255,255,.45)';
    g.fillRect(96, 226, 320, 3);
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.265), new THREE.ShaderMaterial({ uniforms: { ...shopU, t: { value: t } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec2 vUv; uniform sampler2D t; ${SHOP_GLSL} void main(){ vec3 c = texture2D(t, vUv).rgb; gl_FragColor = vec4(c * c * (uHexC * uHex * .5 + uVioC * uVio * .8 + uInsC * uIns * .5 + uDayC * uDay * .2) + .001, 1.); }` }));
    m.position.set(-4.35 + 0.0295, 1.56 + 0.57 + 0.4, 0.07);
    m.rotation.y = Math.PI / 2;
    this.group.add(m);
  }

  /** montre ou cache les parois selon la place de la caméra (comme sur un plateau de tournage) */
  frame(cam) {
    const p = cam.position;
    const P = this.parts;
    if (!P.wL) return;
    P.wL.visible = p.z > -ROOM.Z + 0.05;
    P.wR.visible = p.z < ROOM.Z - 0.05;
    P.wE.visible = p.x > ROOM.X0 + 0.05;
    P.ceil.visible = p.y < 3.3;
    const cube = this.world.env.cubeRT.texture;
    this.mat.uniforms.uEnv.value = cube;
    const u = this.floorU;
    u.uEnv.value = cube;
    u.uRes.value.set(this.world.eng.pw, this.world.eng.ph);
    u.uMirrorOn.value = this.world.eng.mirror && !this.world.eng.noMirror ? 1 : 0;
  }
}
