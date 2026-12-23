import { THREE } from './engine.js';

/*
 * The snow foam of the washing: a thick coat over everything outside (paint, windows, lights,
 * grilles, wheels), laid from the nose to the tail as the lance goes by, which slides down in
 * trails and leaves with the rinse; and the suds that run off onto the floor. The coat re-uses the
 * meshes of the car, a few millimetres out; it is only drawn while there is foam.
 */
const NOISE = /* glsl */ `
  float fh(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float fn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(mix(fh(i), fh(i + vec3(1, 0, 0)), f.x), mix(fh(i + vec3(0, 1, 0)), fh(i + vec3(1, 1, 0)), f.x), f.y),
               mix(mix(fh(i + vec3(0, 0, 1)), fh(i + vec3(1, 0, 1)), f.x), mix(fh(i + vec3(0, 1, 1)), fh(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
`;
/* a bump from a height in metres, as three.js does for its bump maps, but from the height itself */
const BUMP = /* glsl */ `
  { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
    float det = dot(sx, r1); vec3 g = sign(det) * (dFdx(fH) * r1 + dFdy(fH) * r2); normal = normalize(abs(det) * normal - g); }
`;

function material(u, { vertex, before, bump = true }) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, transparent: true, depthWrite: false });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 fP; varying vec3 fN; uniform mat4 uCarInv;\n${NOISE}`)
      .replace('#include <project_vertex>', `${vertex}\n#include <project_vertex>`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 fP; varying vec3 fN;\nuniform float uAmount, uFront, uTop, uFlow, uSuds, uPurple; uniform vec2 uHalf;\n${NOISE}`)
      .replace('#include <map_fragment>', `float fH = 0.;\n${before}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${bump ? BUMP : ''}`);
  };
  return m;
}

const COAT = {
  vertex: /* glsl */ `
    fN = normalize(mat3(uCarInv) * mat3(modelMatrix) * objectNormal);
    fP = (uCarInv * modelMatrix * vec4(transformed, 1.)).xyz;
    #ifdef TURNED
      fN = -fN; // this mesh of the model faces the wrong way
    #endif
    transformed += (transpose(mat3(modelMatrix)) * (transpose(mat3(uCarInv)) * fN)) * (.003 + .007 * fn(fP * vec3(11., 6., 11.))) / dot(modelMatrix[0].xyz, modelMatrix[0].xyz);`,
  before: /* glsl */ `
    float side = 1. - smoothstep(.35, .85, abs(fN.y));
    // lumps: round on the flat panels, drawn out downwards on the flanks
    vec3 s = vec3(fP.x, fP.y * mix(1., .34, side) + uFlow * .012 * side, fP.z);
    float a = fn(s * 10.) * .5 + fn(s * 24. + 3.) * .3 + fn(s * 55. + 7.) * .2;
    float fine = fn(fP * 130.);
    // what slides: narrow trails, longer and longer, thinner at the top of the flanks
    float run = fn(vec3(fP.x * 30., fP.y * 1.5 + uFlow * .07, fP.z * 30.));
    float drip = fn(vec3(fP.x * 44. + 9., fP.y * 2.2 + uFlow * .5, fP.z * 44.));
    float cover = a + (run - .5) * .42 * side + .17;
    #ifdef PANE
      cover -= .1 + .16 * smoothstep(.4, .7, run); // it slides faster on the glass
    #endif
    // laid from the nose to the tail, taken away from the roof to the sills
    cover += (smoothstep(-.34, .12, fP.x - uFront + (a - .5) * .7) - 1.) * 1.1;
    float top = uTop + .22 * drip;
    cover -= smoothstep(-.12, .1, fP.y - top) * (1.05 - .55 * smoothstep(.6, .8, run) * smoothstep(.75, .1, fP.y - top));
    float k = smoothstep(.36, .56, cover);
    // lace: at the edges the foam breaks into bubbles
    float edge = 4. * k * (1. - k);
    k = clamp(k + edge * (fine - .5) * 1.1, 0., 1.);
    if (k * uAmount < .01) discard;
    float thick = smoothstep(.4, .85, cover);
    fH = (.034 * a + .003 * fine) * k;
    // the hollows are darker, the thin film is a little blue
    diffuseColor.rgb = mix(vec3(.60, .67, .77), vec3(.97, .98, 1.), .3 + .7 * thick) * (.62 + .38 * smoothstep(.22, .68, a)) * (.93 + .07 * fine);
    diffuseColor.a = k * uAmount * (.72 + .28 * thick);`,
};

const SUDS = {
  vertex: /* glsl */ `
    fN = vec3(0., 1., 0.);
    fP = vec3(position.x, 0., position.y);`,
  before: /* glsl */ `
    // from the sills outwards: thick against the car, then islands, then lace
    vec2 q = abs(fP.xz) - uHalf; float sd = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .22;
    float a = fn(fP * 5. + 2.) * .5 + fn(fP * 13. + uFlow * .02) * .3 + fn(fP * 34.) * .2;
    float fine = fn(fP * 120.);
    float reach = mix(.02, .62, uSuds);
    float cover = a + .24 * (1. - smoothstep(-.2, reach * .7, sd)) - .05 - .5 * smoothstep(reach * .2, reach * 1.5, sd + (a - .5) * .6);
    float k = smoothstep(.5, .64, cover); float edge = 4. * k * (1. - k); k = clamp(k + edge * (fine - .5) * 1.3, 0., 1.);
    k *= smoothstep(0., .25, uSuds);
    if (k < .01) discard;
    fH = (.04 * a + .004 * fine) * k;
    diffuseColor.rgb = mix(vec3(.95, .97, 1.), vec3(.62, .36, .74), uPurple * smoothstep(.35, .6, fn(fP * 7. + 5.))) * (.56 + .44 * smoothstep(.36, .74, a)) * (.9 + .1 * fine);
    diffuseColor.a = k * mix(.95, .6, smoothstep(0., reach * 1.4, sd));`,
};

export function makeFoam(car, planes) {
  const box = car.box;
  const u = {
    uCarInv: car.paintU.uCarInv, uAmount: { value: 0 }, uFront: { value: -9 }, uTop: { value: 9 }, uFlow: { value: 0 }, uSuds: { value: 0 }, uPurple: { value: 0 },
    uHalf: { value: new THREE.Vector2((box.max.x - box.min.x) / 2 - 0.12, (box.max.z - box.min.z) / 2 - 0.12) },
  };
  const kinds = {};
  const coat = (pane, turned) => {
    const key = `${pane ? 'PANE' : ''}|${turned ? 'TURNED' : ''}`;
    if (kinds[key]) return kinds[key];
    const m = (kinds[key] = material(u, COAT));
    m.defines = { ...m.defines, ...(pane ? { PANE: '' } : {}), ...(turned ? { TURNED: '' } : {}) };
    if (pane || turned) m.side = THREE.DoubleSide;
    m.clippingPlanes = planes;
    m.envMapIntensity = 0.85;
    return m;
  };
  const suds = material(u, SUDS);
  suds.envMapIntensity = 0.7;

  // ---- which meshes: large enough, outside the cabin, above the floor
  car.group.updateMatrixWorld(true);
  const glass = new Set(Object.values(car.materials.glass));
  const panes = new Set();
  const inv = car.group.matrixWorld.clone().invert();
  const b = new THREE.Box3();
  const size = new THREE.Vector3();
  const skin = [];
  const skip = /^(plate|shadow|spill|floorFx|spray|stars|starExtras|beam)/;
  car.group.traverse((o) => {
    if (!o.isMesh || !o.visible || skip.test(o.name) || skip.test(o.parent?.name || '') || o.parent === car.livery || !o.geometry.attributes.normal) return;
    const m = [].concat(o.material)[0];
    const pane = glass.has(m);
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    b.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).applyMatrix4(inv);
    b.getSize(size);
    const inside = b.max.y < box.max.y - 0.07 && Math.max(b.max.z, -b.min.z) < box.max.z - 0.2 && b.min.x > box.min.x + 0.6 && b.max.x < box.max.x - 0.95;
    const n = (o.geometry.index?.count || o.geometry.attributes.position.count) / 3;
    if (!pane && (inside || size.length() < 0.3 || b.max.y < 0.2 || n > 30000)) return;
    if (m.transparent) panes.add(m);
    skin.push([o, pane, faces(o, inv) < -0.35]);
  });
  const layers = skin.map(([o, pane, turned]) => {
    const s = new THREE.Mesh(o.geometry, coat(pane, turned));
    s.name = 'mousse';
    s.renderOrder = 4;
    s.visible = false;
    s.raycast = () => {};
    o.add(s);
    return s;
  });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(uSize(box, 'x'), uSize(box, 'z'), 1, 1), suds);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set((box.min.x + box.max.x) / 2, 0.007, (box.min.z + box.max.z) / 2);
  floor.renderOrder = 1;
  floor.layers.set(1);
  floor.visible = false;
  floor.name = 'mousse-sol';
  car.group.add(floor);

  let on = false;
  const show = (yes) => {
    if (yes === on) return;
    on = yes;
    for (const s of layers) s.visible = yes;
    // the panes hide what is behind them, so that no foam shows inside the car
    for (const m of panes) m.depthWrite = yes;
  };
  return {
    count: layers.length,
    /** everything drawn, nothing seen: to prepare the shaders */
    warm(yes) {
      u.uAmount.value = u.uSuds.value = 0;
      show(yes);
      floor.visible = yes;
    },
    /** amount: 0 to 1, all of it; laid: 0 to 1 along the car; top: height still covered (m); suds: on the floor */
    set({ amount = 0, laid = 0, top = 9, suds: sol = 0, purple = 0, flow = 0 }) {
      show(amount > 0.004 && laid > 0.002 && top > -0.3);
      u.uAmount.value = amount;
      u.uFront.value = THREE.MathUtils.lerp(box.max.x + 0.5, box.min.x - 0.6, laid);
      u.uTop.value = top;
      u.uFlow.value = flow;
      u.uSuds.value = sol;
      u.uPurple.value = purple;
      floor.visible = sol > 0.004;
    },
  };
}
/** does a mesh face outwards (up to 1) or towards the inside of the car (down to -1) */
function faces(o, inv) {
  const p = o.geometry.attributes.position;
  const n = o.geometry.attributes.normal;
  const M = inv.clone().multiply(o.matrixWorld);
  const N = new THREE.Matrix3().getNormalMatrix(M);
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  let sum = 0;
  let len = 1e-6;
  for (let i = 0, k = Math.max(1, Math.floor(p.count / 160)); i < p.count; i += k) {
    a.fromBufferAttribute(p, i).applyMatrix4(M);
    a.y -= 0.5;
    a.x *= 0.3;
    sum += b.fromBufferAttribute(n, i).applyMatrix3(N).normalize().dot(a);
    len += a.length();
  }
  return sum / len;
}
const uSize = (box, k) => box.max[k] - box.min[k] + 3.4;
