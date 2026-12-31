/**
 * The front of a real car, painted black, under the hexagon ceiling of the workshop: the hood that
 * the visitor polishes on the home page (capot.js). Drawn by the graphics card without a library.
 * The shape comes from public/models/capot.bin (scripts/capot-voiture.mjs); the paint, the
 * scratches and the ceiling follow the same rules as the lacquer of vernis.js.
 *
 * « Audi A5 Sportback S Line - 2021 » by Unn Tech, CC BY 4.0: the credit stays on the page.
 *
 * World: metres, the ground at 0, the nose of the car towards +z (2.69), its middle at x = 0.
 */
import { graphics } from './gl.js';
import { CEILING, CELL, FLAT, HEAD, SCRATCH_F, SCRATCH_V, TRACE_F, TRACE_V } from './vernis.js';
import { drawPlate, loadEmblem } from '../plate-art.js';

/** the part of the ground that remembers where the hand went: x, z, width, length */
const AREA = [-1.12, 0.3, 2.24, 2.5];

/* The hood and the front wings are one smooth sheet: a polished paint shows every corner of a mesh, this
   sheet has none. Its normals, seen from above, are a cubic spline on a small grid whose columns follow
   the creases of the panel. Rows: every 6 cm from the windscreen to the nose. */
export const SHEET = { z0: 0.95, dz: 0.06, rows: 31, cols: 38, wide: 1.02 };
/** the weights of the four knots around, t in 0…1 */
export const cubic = (t) => [(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t ** 2 + 4) / 6, (-3 * t ** 3 + 3 * t ** 2 + 3 * t + 1) / 6, t ** 3 / 6];
/** the column at a distance x from the middle of the car: around the crease (c), the edge of the hood (v to g), the wing */
export const knots = (c, v, g) => [[0, 0], [c - 0.01, 6], [c + 0.005, 8], [c + 0.02, 10], [c + 0.06, 13], [v - 0.01, 19], [v + 0.005, 21], [g - 0.006, 23], [g + 0.006, 25], [g + 0.1, 31], [SHEET.wide, 36]];
const MAP = [340, 560]; // the picture of these normals, a dot every 3 mm; its third number: the gap along the hood
function normalsOf({ lines, normals }) {
  const { dz, rows, cols, wide } = SHEET;
  const out = new Float32Array(MAP[0] * MAP[1] * 4);
  for (let y = 0; y < MAP[1]; y++) {
    const p = ((y + 0.5) / MAP[1]) * (rows - 3);
    const k = Math.min(rows - 4, Math.floor(p));
    const b = cubic(p - k);
    const here = (list, i) => b[0] * list[i * rows + k] + b[1] * list[i * rows + k + 1] + b[2] * list[i * rows + k + 2] + b[3] * list[i * rows + k + 3];
    const row = [0, 1].map((r) => Array.from({ length: cols }, (_, i) => here(normals, r * cols + i)));
    const K = knots(here(lines, 0), here(lines, 1), here(lines, 2));
    let i = 1;
    for (let x = 0; x < MAP[0]; x++) {
      const at = ((x + 0.5) / MAP[0]) * wide;
      while (i < K.length - 1 && at > K[i][0]) i++;
      const u = K[i - 1][1] + ((K[i][1] - K[i - 1][1]) * (at - K[i - 1][0])) / (K[i][0] - K[i - 1][0]);
      const c = Math.min(cols - 4, Math.floor(u));
      const q = cubic(u - c);
      const o = (y * MAP[0] + x) * 4;
      for (let r = 0; r < 2; r++) out[o + r] = q[0] * row[r][c] + q[1] * row[r][c + 1] + q[2] * row[r][c + 2] + q[3] * row[r][c + 3];
      out[o + 2] = Math.exp(-(((at - here(lines, 2)) / 0.0045) ** 2));
    }
  }
  return out;
}

const CAR_V = `#version 300 es
layout(location=0) in vec3 a;layout(location=1) in vec2 n;layout(location=2) in vec2 k;
uniform mat4 uView;uniform vec3 uMin,uSize;uniform float uSide;out vec3 P,N;out float A;flat out int K;
void main(){P=uMin+a*uSize;vec2 e=n*2.-1.;vec3 m=vec3(e,1.-abs(e.x)-abs(e.y));if(m.z<0.)m.xy=(1.-abs(m.yx))*vec2(m.x<0.?-1.:1.,m.y<0.?-1.:1.);
  N=normalize(m);P.x*=uSide;N.x*=uSide;A=k.y/15.;K=int(k.x+.5);gl_Position=uView*vec4(P,1.);}`;

// what the ceiling and the walls send in a direction; the light goes on from the windscreen to the nose
const SHOP = `${CEILING}
uniform vec3 uCam,uTint;uniform vec2 uOn;uniform float uFade;
// (the same ceiling as vernis.js, its tubes a little softer: they are seen from further)
vec3 lit(vec2 q,float b,float px){float f=max(px,1e-4)+b,k=box(q,uHalf),e=hexEdge(q),i=1.-smoothstep(-f*.5,f*.5,k);
  return (WHITE*(3.4*tube(e,uTube,f)+.03*exp(-e*11.))*i+VIOLET*(2.5*tube(k,uTube*1.3,f)+.08*exp(-abs(k)*8.)))*smoothstep(uOn.x,uOn.x-uOn.y,q.y)*uFade;}
vec3 walls(vec3 h){float y=h.y;return (vec3(.0007,.0008,.0011)+vec3(.0056,.0056,.0078)*smoothstep(-.02,.30,y)*(1.-.8*smoothstep(.30,.85,y))*(.35+.65*smoothstep(-.9,.9,h.x+h.z*.4))+vec3(.005,.0013,.0135)*exp(-pow((y-.24)*7.,2.)))*uFade;}`;

const CAR_F = `${HEAD.replace('in vec2 v;', 'in vec3 P,N;in float A;flat in int K;')}${SHOP}
uniform sampler2D tScratch,tCell,tTrace,tNoise,tSheet;
uniform vec4 uArea,uDull,uClear,uScr,uFrom;uniform float uVeil,uLed,uWake;
vec4 noise(vec2 p){return texture(tNoise,p/64.);}
void main(){
  vec3 n=normalize(N),d=normalize(P-uCam);if(dot(n,d)>0.)n=-n;
  float gap=0.;if(K==0){vec3 s=texture(tSheet,vec2(abs(P.x)/SHEET_X,(P.z-SHEET_Z)/SHEET_L)).rgb;gap=s.z;n=normalize(mix(n,vec3(P.x<0.?-s.x:s.x,sqrt(max(0.,1.-dot(s.xy,s.xy))),s.y),smoothstep(.30,.50,n.y)));}
  float f=pow(1.-max(dot(-d,n),0.),5.),alpha=1.;vec3 c=vec3(0.);
  if(K<2){
    // how far the polishing went here, from 0 (as it comes) to 1 (a mirror)
    vec2 p=P.xz,m=vec2((p.x-uArea.x)/uArea.z,1.-(p.y-uArea.y)/uArea.w);
    float level=m.y<1.&&m.y>0.?texture(tTrace,m).r:0.;
    level=max(level,uFrom.w*(1.-smoothstep(uFrom.z-.45,uFrom.z,distance(p,uFrom.xy))));
    level=smoothstep(.16,.84,level+(noise(p*vec2(46.,300.)).b-.5)*.30*(1.-abs(2.*level-1.)));
    float dull=pow(1.-level,1.7)*uVeil,flat_=smoothstep(.35,.7,n.y);
    // the skin of the paint
    vec4 n1=noise(p*150.),n2=noise(p*30.);n=normalize(n+vec3(n1.r-.5,0.,n1.g-.5)*.0030*mix(.1,1.3,dull)+vec3(n2.r-.5,0.,n2.g-.5)*.0026);
    vec3 h=reflect(d,n);vec2 q=p+h.xz*((uCeil.w-P.y)/max(h.y,.02))-uCeil.xy+uSlide;
    float px=min(length(fwidth(q))*.62,.5),near0=smoothstep(uOn.x,uOn.x-uOn.y,q.y),near=smoothstep(.015,.16,h.y)*mix(.25,1.,A),fres=.46+.54*f;
    vec3 soft=lit(q,.16,px),wide=lit(q,.55,px);
    c=mix(lit(q,0.,px)+lit(q,.07,px)*uClear.x+soft*uClear.y+wide*uClear.z,soft*uDull.x+wide*uDull.y+uDull.w*vec3(.95,.97,1.08)*uFade*near0,dull);
    // scratches: only those that lie across the way to a light shine
    if(level<.995&&flat_>0.){
      float g=0.,in_=1.-smoothstep(-.1,.1,box(q,uHalf));in_*=smoothstep(uOn.x,uOn.x-uOn.y,q.y);
      if(in_>0.)for(int k=0;k<LAYERS;k++){vec3 s=texture(tScratch,k==0?p*uScr.x:p.yx*uScr.x*.61+.37).rgb;vec2 D=s.rg*2.-1.;float L=length(D);if(L<.1)continue;D/=L;
        float w=pow(s.b,uScr.y)*min(1.,L*1.7)*(k==0?1.:.75)*smoothstep(level-.09,level+.09,s.b)*mix(1.,.45,level);if(w<.004)continue;
        vec2 cs=vec2(sqrt(max(0.,.5+.5*D.x)),sqrt(max(0.,.5-.5*D.x))*(D.y<0.?-1.:1.)),di=vec2(-cs.y,cs.x)/vec2(.8660254,1.5),Q=q/vec2(.8660254,1.5);float l=0.;
        for(int j=0;j<6;j++){float a=.03+.026*float(j*j+j);vec2 z=di*a,X=textureLod(tCell,Q+z,0.).rg,Y=textureLod(tCell,Q-z,0.).rg;float y=clamp((a-.05)*1.8,0.,1.);l+=(mix(X.r,X.g,y)+mix(Y.r,Y.g,y))*exp(-a*uScr.z);}
        g+=l*w;}
      c+=WHITE*g*in_*uDull.z*flat_*uFade;
    }
    c=c*near*fres+walls(h)*mix(.35,1.,A)*(.5+2.2*f);
    c+=uTint*(.25+.8*wide*near)*mix(1.,1.3,dull)*uFade;c*=1.-.93*gap;
  }else if(K==2){
    vec3 h=reflect(d,n);vec2 q=P.xz+h.xz*((uCeil.w-P.y)/max(h.y,.02))-uCeil.xy+uSlide;float px=min(length(fwidth(q))*.62,.5);
    c=lit(q,0.,px)*smoothstep(.015,.16,h.y)*(.085+.9*f)+walls(h)*.5;
  }else if(K==3){
    // the daytime lights
    float e=max(dot(-d,n),0.);c=vec3(.93,.97,1.08)*(uLed*(.55+.45*e)*smoothstep(uWake,uWake-.05,abs(P.x))+.02*uFade);
  }else if(K==6){
    vec3 h=reflect(d,n);vec2 q=P.xz+h.xz*((uCeil.w-P.y)/max(h.y,.02))-uCeil.xy+uSlide;float px=min(length(fwidth(q))*.62,.5);
    c=lit(q,.01,px)*smoothstep(.015,.16,h.y)*(.05+.95*f);alpha=.10+.5*f;
  }else{
    vec3 h=reflect(d,n);vec2 q=P.xz+h.xz*((uCeil.w-P.y)/max(h.y,.02))-uCeil.xy+uSlide;float px=min(length(fwidth(q))*.62,.5),o=A*A;
    c=K==4?(lit(q,.05,px)*smoothstep(.015,.16,h.y)*o+walls(h)*3.*A)*.5:(lit(q,.30,px)*smoothstep(-.05,.3,h.y)*(.05+.3*f)+walls(h)*(.8+1.5*f))*o;
    // the light of the lamps on what surrounds them
    if(P.z>1.9){vec3 l=vec3(P.x<0.?-.74:.74,.77,2.40)-P;c+=vec3(.9,.95,1.05)*uLed*.0009*max(0.,.35+dot(n,normalize(l)))/(dot(l,l)+.006)*(.3+.7*A);}
  }
  c=pow(1.-exp(-c*1.5),vec3(1./2.2));o=vec4(c,alpha);}`
  .replace('SHEET_X', SHEET.wide.toFixed(4)).replace('SHEET_Z', SHEET.z0.toFixed(4)).replace('SHEET_L', (SHEET.dz * (SHEET.rows - 3)).toFixed(4));

// the ground of the workshop: tiles, the ceiling very dim in them, the shadow of the car, its lamps
const GROUND_V = `#version 300 es
in vec2 a;uniform mat4 uView;out vec3 P;void main(){P=vec3(a.x*5.,0.,1.6+a.y*5.5);gl_Position=uView*vec4(P,1.);}`;
const GROUND_F = `${HEAD.replace('in vec2 v;', 'in vec3 P;')}${SHOP}
uniform sampler2D tNoise;uniform vec3 uBlack;uniform float uLed;
void main(){vec3 d=normalize(P-uCam),h=vec3(d.x,-d.y,d.z);vec2 p=P.xz,q=p+h.xz*(uCeil.w/max(h.y,.05))-uCeil.xy+uSlide;
  vec2 j=abs(fract(p*2.+vec2(0.,.5))-.5)*.5;float w=fwidth(p.x)+fwidth(p.y),line=1.-smoothstep(.004,.004+w,min(j.x,j.y)-.0);line*=.004/(.004+w*.5)+.25;
  float px=min(length(fwidth(q))*.62,.6),grain=texture(tNoise,p*3.1).b,f=pow(1.-h.y,5.);
  vec3 c=lit(q,.30,px)*(.020+.25*f)*(.7+.6*grain)+vec3(.0045,.0046,.0058)*uFade*(.75+.5*grain);
  c*=1.-.7*line;
  // under the car: nothing
  float s=box(p-vec2(0.,.2),vec2(.80,2.1));c*=smoothstep(-.05,1.15,s);
  // in front of the lamps
  for(int i=0;i<2;i++){vec3 l=vec3(i==0?-.74:.74,.72,2.62)-P;float r=dot(l,l);c+=vec3(.9,.95,1.08)*uLed*(.0125*l.y/(r*sqrt(r))*exp(-max(p.y-3.2,0.)*.9)*smoothstep(2.35,3.7,p.y)+.00035*exp(-r*.5))*(1.-.5*line)*(.75+.5*grain);}
  c*=(1.-smoothstep(2.2,4.6,length((p-vec2(0.,1.6))*vec2(1.,.8))));
  o=vec4(max(pow(1.-exp(-c*1.5),vec3(1./2.2)),uBlack),1.);}`;

const PLATE_V = `#version 300 es
in vec2 a;uniform mat4 uView;out vec2 v;out vec3 P;void main(){v=a*.5+.5;P=vec3(a.x*.26,.532+a.y*.055,2.700-abs(a.x)*.012+a.y*-.004);gl_Position=uView*vec4(P,1.);}`;
const PLATE_F = `${HEAD.replace('in vec2 v;', 'in vec2 v;in vec3 P;')}
uniform sampler2D tPlate;uniform float uFade,uLed;void main(){vec4 t=texture(tPlate,vec2(v.x,1.-v.y));if(t.a<.5)discard;vec3 c=pow(t.rgb,vec3(2.2))*(.42*uFade+.05*uLed);o=vec4(pow(1.-exp(-c*1.5),vec3(1./2.2)),1.);}`;

// the glow of the lights, the grain of a photo
const LAST = `${HEAD}
uniform sampler2D tShot,tNoise;uniform vec2 uRes;uniform vec3 uBlack;uniform vec4 uGlow[2];uniform float uLed,uBloom;
void main(){vec3 c=texture(tShot,v).rgb;
  vec3 b=max(textureLod(tShot,v,2.6).rgb-.4,0.)*.28+max(textureLod(tShot,v,4.2).rgb-.16,0.)*.6;c+=b*uBloom;
  for(int i=0;i<2;i++){vec2 e=(gl_FragCoord.xy-uGlow[i].xy)/uGlow[i].z;float r=length(e*vec2(.8,1.));c+=vec3(.72,.82,1.)*uGlow[i].w*uLed*(.13*exp(-r*2.4)+.10*exp(-abs(e.y)*26.)*exp(-abs(e.x)*1.1));}
  vec2 z=(v-.5)*vec2(.7,.55);c*=clamp(1.-dot(z,z)*.8,0.,1.);
  c+=(texture(tNoise,(gl_FragCoord.xy*.754877666+.5)/64.).a-.5)*.012;o=vec4(max(c,uBlack),1.);}`;

const sub = (a, b) => a.map((x, i) => x - b[i]);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => {
  const l = Math.hypot(...a);
  return a.map((x) => x / l);
};

export const PAINT = {
  uCeil: [0, 0.6, 0, 2.47], uHalf: [1.55, 2.9], uTube: 0.034, uSlide: [0, 0], uOn: [9, 1],
  uBlack: [0.0275, 0.0314, 0.0392], uTint: [0.0022, 0.0025, 0.0036], uFade: 1, uLed: 3,
  uDull: [0.1, 0.05, 1, 0.004], uClear: [0.09, 0.02, 0.006, 0], uScr: [0.62, 1.25, 3, 0], uVeil: 1,
  uFrom: [0, 0, 0, 0], uBloom: 1, uWake: 2,
};

async function unpack(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`no car (${r.status})`);
  const raw = new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const long = new DataView(raw.buffer).getUint32(0, true);
  const note = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + long)));
  let at = 4 + long;
  const n = note.points;
  const stream = (wide, m = n) => {
    const out = new Uint16Array(m);
    let last = 0;
    for (let i = 0; i < m; i++) {
      const z = raw[at + i] + (wide ? raw[at + m + i] * 256 : 0);
      out[i] = last += z & 1 ? -(z + 1) / 2 : z / 2;
    }
    at += wide ? 2 * m : m;
    return out;
  };
  const [x, y, z, u, v] = [0, 0, 0, 0, 0].map(() => stream(true));
  const [k, a] = [stream(false), stream(false)];
  const sheet = {
    lines: Float32Array.from(stream(true, 3 * SHEET.rows), (q) => (q / 16383) * SHEET.wide),
    normals: Float32Array.from(stream(true, 2 * SHEET.cols * SHEET.rows), (q) => (q / 16383) * 2 - 1),
  };
  const up = 65535 / (2 ** note.bits - 1);
  const turn = 65535 / (2 ** note.normals - 1);
  const data = new Uint16Array(n * 6);
  for (let i = 0; i < n; i++) data.set([x[i] * up, y[i] * up, z[i] * up, u[i] * turn, v[i] * turn, k[i] + a[i] * 256], i * 6);
  const m = note.corners;
  const index = new Uint16Array(m);
  let high = 0;
  for (let i = 0; i < m; i++) {
    const d = raw[at + i] + raw[at + m + i] * 256;
    index[i] = high - d;
    if (!d) high++;
  }
  return { ...note, data, index, sheet: normalsOf(sheet) };
}

let making;
/** the car, made once per page; null without a graphics card. `layers`: how many times the scratches are looked at */
export const bodywork = (o) => (making ??= build(o));

async function build({ software = false, layers = 2, file = '/models/capot.bin' } = {}) {
  const kit = graphics({ software });
  if (!kit) return null;
  const { gl } = kit;
  const [car, emblem] = await Promise.all([unpack(file), loadEmblem()]);
  await document.fonts?.load?.('800 96px Archivo').catch(() => {});
  const plate = drawPlate({ emblem });
  // the points of the body that the hand can reach, for `under`
  const reach = [];
  {
    const [from, n] = [0, car.groups[1][0] + car.groups[1][1]]; // the hood, then the rest of the paint
    const p = (i) => [0, 1, 2].map((r) => car.min[r] + (car.data[i * 6 + r] / 65535) * car.size[r]);
    for (let t = from; t < from + n; t += 3) {
      const [a, b, c] = [p(car.index[t]), p(car.index[t + 1]), p(car.index[t + 2])];
      const e1 = sub(b, a);
      const e2 = sub(c, a);
      const f = cross(e1, e2);
      if (Math.abs(f[1]) > 0.35 * Math.hypot(...f)) reach.push(...a, ...e1, ...e2);
    }
  }

  let made;
  const make = async () => {
    const lines = kit.program(SCRATCH_V, SCRATCH_F);
    const cell = kit.program(FLAT, CELL);
    const stroke = kit.program(TRACE_V, TRACE_F);
    const body = kit.program(CAR_V, CAR_F.replace(/LAYERS/g, layers));
    const ground = kit.program(GROUND_V, GROUND_F);
    const sign = kit.program(PLATE_V, PLATE_F);
    const last = kit.program(FLAT, LAST);
    if (!(await kit.ready(lines, cell, stroke, body, ground, sign, last))) return null;
    // the shape
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, car.data, gl.STATIC_DRAW);
    [[3, gl.UNSIGNED_SHORT, true, 0], [2, gl.UNSIGNED_SHORT, true, 6], [2, gl.UNSIGNED_BYTE, false, 10]].forEach(([n, type, norm, at], i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, type, norm, 12, at);
    });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, car.index, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    // the scratches: short arcs in sheaves, as a dirty sponge leaves them
    const S = 1024;
    const wear = { sheaves: 700, deep: 26, turn: 1.7, spread: 110, arcs: [46, 170, 46, 130] };
    const tScratch = kit.texture(S, S, { repeat: true, mip: true });
    gl.deleteFramebuffer(
      kit.into(tScratch, S, S, () => {
        gl.clearColor(0.5, 0.5, 0, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        lines.set({ uS: [S, wear.sheaves * 14, wear.turn, wear.spread], uL: wear.arcs });
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 26, (wear.sheaves * 14 + wear.deep) * 4);
        gl.disable(gl.BLEND);
      })
    );
    gl.bindTexture(gl.TEXTURE_2D, tScratch);
    gl.generateMipmap(gl.TEXTURE_2D);
    const tCell = kit.texture(128, 224, { repeat: true });
    gl.deleteFramebuffer(kit.into(tCell, 128, 224, () => (cell.set({ uHalf: [9, 9], uTube: 0.05 }), kit.quad())));
    const tSheet = kit.texture(...MAP, { data: car.sheet, float: true });
    const grain = new Uint8Array(64 * 64 * 4);
    let s = 11;
    for (let i = 0; i < grain.length; i++) grain[i] = ((s = (s * 16807) % 2147483647) >> 8) & 255;
    return { stroke, body, ground, sign, last, vao, tScratch, tCell, tSheet, tNoise: kit.texture(64, 64, { data: grain, repeat: true }), tPlate: kit.texture(plate.width, plate.height, { data: plate, mip: true }) };
  };
  made = await make();
  if (!made) return null;

  const panels = new Set();
  kit.on('lost', () => (made = null));
  kit.on('restored', async () => {
    made = await make();
    for (const p of panels) p.again();
  });

  return {
    kit,
    car(canvas) {
      const ctx = canvas.getContext('2d', { alpha: false });
      const strokes = [];
      const TW = 288;
      const TH = 320;
      let trace;
      let frame;
      let view;
      let frames = new Map(); // where a picture is drawn, per size
      const blank = () => {
        trace = kit.texture(TW, TH);
        frame = kit.into(trace, TW, TH, () => (gl.clearColor(0, 0, 0, 1), gl.clear(gl.COLOR_BUFFER_BIT)));
      };
      blank();
      const paint = (s) =>
        kit.into(
          trace,
          TW,
          TH,
          () => {
            gl.enable(gl.BLEND);
            gl.blendEquation(gl.MAX);
            made.stroke.set({ uL: [s[0] - AREA[0], s[1] - AREA[1], s[2] - AREA[0], s[3] - AREA[1]], uK: [AREA[2], AREA[3], s[4]] });
            kit.quad();
            gl.blendEquation(gl.FUNC_ADD);
            gl.disable(gl.BLEND);
          },
          frame
        );
      const shot = (w, h) => {
        const key = `${w} ${h}`;
        let f = frames.get(key);
        if (!f) {
          if (frames.size > 2) {
            const [old, o] = frames.entries().next().value;
            o.free();
            frames.delete(old);
          }
          const many = gl.createFramebuffer();
          const [rc, rd] = [gl.createRenderbuffer(), gl.createRenderbuffer()];
          const n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
          gl.bindRenderbuffer(gl.RENDERBUFFER, rc);
          gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA8, w, h);
          gl.bindRenderbuffer(gl.RENDERBUFFER, rd);
          gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, w, h);
          gl.bindFramebuffer(gl.FRAMEBUFFER, many);
          gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rc);
          gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rd);
          const t = kit.texture(w, h, { mip: true });
          const one = gl.createFramebuffer();
          gl.bindFramebuffer(gl.FRAMEBUFFER, one);
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
          gl.bindFramebuffer(gl.FRAMEBUFFER, null);
          f = { many, one, t, free: () => (gl.deleteFramebuffer(many), gl.deleteFramebuffer(one), gl.deleteRenderbuffer(rc), gl.deleteRenderbuffer(rd), gl.deleteTexture(t)) };
          frames.set(key, f);
        }
        return f;
      };
      const panel = {
        /** where the camera stands, what it looks at, how long its lens is (in parts of the shorter side), its shift */
        look({ cam, target, focal, shift = [0, 0] }, w, h) {
          const f = unit(sub(target, cam));
          const r = unit(cross(f, [0, 1, 0]));
          const u = cross(r, f);
          const [fx, fy] = w < h ? [focal, (focal * w) / h] : [(focal * h) / w, focal];
          const [n, z] = [0.4, 16];
          const eye = [r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot(r, cam), -dot(u, cam), dot(f, cam), 1];
          const lens = [fx, 0, 0, 0, 0, fy, 0, 0, -shift[0], -shift[1], -(z + n) / (z - n), -1, 0, 0, (-2 * z * n) / (z - n), 0];
          const m = Array(16).fill(0);
          for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) m[j * 4 + i] += lens[k * 4 + i] * eye[j * 4 + k];
          view = { cam, f, r, u, fx, fy, shift, m };
          return panel;
        },
        /** a point of the world in the frame (0…1, from the top left) */
        at(p) {
          const q = [0, 1, 3].map((i) => view.m[i] * p[0] + view.m[4 + i] * p[1] + view.m[8 + i] * p[2] + view.m[12 + i]);
          return [0.5 + q[0] / q[2] / 2, 0.5 - q[1] / q[2] / 2];
        },
        /** the point (x, z) of the body under a point of the frame (0…1), and whether it is on the body; beside
         *  the car, at the height of the hood */
        under(x, y) {
          const { cam, f, r, u, fx, fy, shift } = view;
          const [a, b] = [(2 * x - 1 - shift[0]) / fx, (1 - 2 * y - shift[1]) / fy];
          const d = [0, 1, 2].map((i) => f[i] + r[i] * a + u[i] * b);
          let near = Infinity;
          for (const side of [1, -1])
            for (let i = 0; i < reach.length; i += 9) {
              // (the other half of the car is the same one in a mirror: the ray goes through the mirror)
              const [dx, ox] = [d[0] * side, cam[0] * side - reach[i]];
              const [e1x, e1y, e1z, e2x, e2y, e2z] = [reach[i + 3], reach[i + 4], reach[i + 5], reach[i + 6], reach[i + 7], reach[i + 8]];
              const hx = d[1] * e2z - d[2] * e2y;
              const hy = d[2] * e2x - dx * e2z;
              const hz = dx * e2y - d[1] * e2x;
              const det = e1x * hx + e1y * hy + e1z * hz;
              if (Math.abs(det) < 1e-9) continue;
              const oy = cam[1] - reach[i + 1];
              const oz = cam[2] - reach[i + 2];
              const s = (ox * hx + oy * hy + oz * hz) / det;
              if (s < 0 || s > 1) continue;
              const qx = oy * e1z - oz * e1y;
              const qy = oz * e1x - ox * e1z;
              const qz = ox * e1y - oy * e1x;
              const t = (dx * qx + d[1] * qy + d[2] * qz) / det;
              if (t < 0 || s + t > 1) continue;
              const l = (e2x * qx + e2y * qy + e2z * qz) / det;
              if (l > 0 && l < near) near = l;
            }
          const l = near < 90 ? near : d[1] < -0.02 ? (0.86 - cam[1]) / d[1] : 0;
          return l > 0 ? [cam[0] + d[0] * l, cam[2] + d[2] * l, near < 90] : null;
        },
        /** the hand goes from (x0, z0) to (x1, z1) on the body; r: half its width, in metres */
        rub(...stroke) {
          strokes.push(stroke);
          if (made) paint(stroke);
        },
        strokes,
        wipe() {
          strokes.length = 0;
          if (made) kit.into(trace, TW, TH, () => (gl.clearColor(0, 0, 0, 1), gl.clear(gl.COLOR_BUFFER_BIT)), frame);
        },
        /** one picture of w × h dots */
        draw(w, h, o = {}) {
          if (!made || !kit.alive) return false;
          const set = { ...PAINT, ...o, uCam: view.cam, uView: { m: view.m } };
          const f = shot(w, h);
          const [n0, noise] = [car.groups, { t: made.tNoise, u: 4 }];
          gl.bindFramebuffer(gl.FRAMEBUFFER, f.many);
          gl.viewport(0, 0, w, h);
          gl.clearColor(...PAINT.uBlack, 1);
          gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
          gl.enable(gl.DEPTH_TEST);
          made.body.set({ ...set, uMin: car.min, uSize: car.size, uArea: AREA, tScratch: { t: made.tScratch, u: 1 }, tCell: { t: made.tCell, u: 2 }, tTrace: { t: trace, u: 3 }, tNoise: noise, tSheet: { t: made.tSheet, u: 5 } });
          gl.bindVertexArray(made.vao);
          const part = (from, n) => {
            for (const side of [1, -1]) {
              made.body.set({ uSide: side });
              gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, from * 2);
            }
          };
          part(0, n0[6][0]);
          gl.bindVertexArray(null);
          made.sign.set({ ...set, tPlate: { t: made.tPlate, u: 5 } });
          kit.quad();
          made.ground.set({ ...set, tNoise: noise });
          kit.quad();
          gl.bindVertexArray(made.vao);
          gl.useProgram(made.body.p);
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
          gl.depthMask(false);
          part(...n0[6]);
          gl.depthMask(true);
          gl.disable(gl.BLEND);
          gl.bindVertexArray(null);
          gl.disable(gl.DEPTH_TEST);
          gl.bindFramebuffer(gl.READ_FRAMEBUFFER, f.many);
          gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, f.one);
          gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
          gl.bindFramebuffer(gl.FRAMEBUFFER, null);
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, f.t);
          gl.generateMipmap(gl.TEXTURE_2D);
          const glow = [-0.76, 0.76].flatMap((x) => {
            const [X, Y] = panel.at([x, 0.79, 2.34]);
            return [X * w, (1 - Y) * h, Math.min(w, h) * 0.2, 1];
          });
          kit.show(ctx, w, h, () => {
            made.last.set({ uRes: [w, h], uBlack: set.uBlack, uLed: set.uLed, uBloom: set.uBloom, uGlow: { each: 4, all: glow }, tShot: { t: f.t, u: 0 }, tNoise: noise });
            kit.quad();
          });
          return true;
        },
        again() {
          frames = new Map();
          blank();
          strokes.forEach(paint);
          panel.onagain?.();
        },
        free() {
          panels.delete(panel);
          if (!kit.alive) return;
          for (const f of frames.values()) f.free();
          gl.deleteTexture(trace);
          gl.deleteFramebuffer(frame);
        },
      };
      panels.add(panel);
      return panel;
    },
  };
}
