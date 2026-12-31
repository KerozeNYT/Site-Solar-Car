/**
 * Covering page: a black panel wears a film; the hand takes its corner and lifts it, the black
 * lacquer is under it, intact.
 *
 * The film is a real sheet, not a page that curls: its section is the curve of a thin strip that is
 * pulled off (tight where it leaves the panel, almost straight towards the hand), softer on one side
 * than on the other, so that it winds like a ribbon. The lacquer mirrors it, and both look at the same
 * hexagon ceiling. No picture, no 3D model, no library.
 */
import { graphics } from './gl.js';
import { CEILING, HEAD, PANEL } from './vernis.js';
import { clamp, onDemand, smooth } from './stage.js';

const FLAT = `#version 300 es
in vec2 a;out vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}`;

// The sheet in its own frame: its corner is the origin, it lies on the negative side of both axes.
// uPeel: the way it comes off (unit vector), the length lifted at the corner, how much its front bows.
// uBend: softness, angle, twist, sag. uForm: cone, lip, slant, folds. All in parts of the length lifted.
const SHEET = `
uniform vec4 uCorner,uPeel,uBend,uForm;uniform vec2 uSize;
float outline(vec2 m){vec2 q=abs(m+.5*uSize)-.5*uSize+.012;return length(max(q,0.))+min(max(q.x,q.y),0.)-.012;}
vec2 across(){return vec2(-uPeel.y,uPeel.x);}
float front(float t){t/=uPeel.z;return uPeel.z*(uPeel.w*t*t-1.);}
float reach(float t){vec2 n=uPeel.xy+1e-4,e=(-uSize*step(n,vec2(0.))-uPeel.xy*front(t)-across()*t)/n;return max(min(e.x,e.y),0.);}
vec2 bow(float t){t/=uPeel.z;return vec2(uPeel.z*uBend.x*exp(uForm.x*t),clamp(uBend.y+uBend.z*t-uBend.w*t*t,.02,2.95));}
float angle(float s,float t){vec2 b=bow(t);t=s/uPeel.z;return b.y-4.*atan(tan(b.y*.25)*exp(-s/b.x))+uForm.y*t*t;}
vec2 world(vec2 m){return uCorner.xy+uCorner.zw*m.x+vec2(-uCorner.w,uCorner.z)*m.y;}
// how much of the ceiling the good side still sees at b, where the film leans by a, past its own raised end
float open(vec2 b,float a,float L,float t){vec2 w=bow(t);float h=.5*w.y,e=exp(-L/w.x)*tan(.5*h),q=1./(1.+e*e),A=L-2.*w.x*((1.-e*e)*q-cos(h)),B=2.*w.x*(sin(h)-2.*e*q);
  b=vec2(cos(w.y)*A+sin(w.y)*B,sin(w.y)*A-cos(w.y)*B)-b;h=length(b);return h<1e-3?1.:mix(1.,.5+.5*dot(b/h,vec2(cos(a),sin(a))),smoothstep(0.,.05,L));}`;

const FILM_V = `#version 300 es
${PANEL}${SHEET}
uniform vec2 uSpan;uniform float uMirror;out vec3 P,N;out vec2 M;out float O,S;
vec3 at(float s,float t){vec2 b=vec2(min(s,0.),0.),n=uPeel.xy;float k=max(s,0.)/uPeel.z,a=0.;
  if(s>0.){for(float i=.5;i<14.;i++){float w=i/14.;a=angle(s*w*w,t);b+=vec2(cos(a),sin(a))*w*s/7.;}a=angle(s,t);}
  vec2 m=n*(front(t)+s)+across()*t;float r=length(m)/uPeel.z,g=atan(dot(m,across()),-dot(m,n));
  b+=vec2(-sin(a),cos(a))*uForm.w*uPeel.z*k*r*exp(-r*2.4)*sin(g*9.+.6);
  vec2 w=world(n*(front(t)+b.x)+across()*(t+uForm.z*k*k*uPeel.z));return vec3(w.x,metal(w)+b.y,w.y);}
void main(){
  int i=uMirror>.5?47-gl_InstanceID:gl_InstanceID;float u=float(i+(gl_VertexID&1))/48.,t=mix(uSpan.x,uSpan.y,float(gl_VertexID>>1)/64.),L=reach(t),s=(L+.035)*(exp(2.6*u)-1.)/12.4637-.015;
  P=at(s,t);N=normalize(cross(at(s,t+.002)-P,at(s+.002,t)-P));M=uPeel.xy*(front(t)+s)+across()*t;S=s;
  vec2 b=vec2(dot(P.xz-uCorner.xy,world(uPeel.xy)-uCorner.xy)-front(t),P.y-metal(P.xz));O=open(b,s>0.?angle(s,t):0.,L,t);
  vec3 p=P;if(uMirror>.5)p.y=2.*metal(P.xz)-P.y;
  p-=uCam;float f=length(uF),z=dot(p,uF)/f;gl_Position=vec4((vec2(dot(p,uR),dot(p,uU))*f/z+uAt)*vec2(uRes.y/uRes.x,1.)*2.*z,0.,z);}`;

// Light. uFinish: how much of a sharp, a soft, a wide look at the ceiling the film gives, and its grain
const LIGHT = `
uniform vec3 uFilm,uShade,uSpec;uniform vec4 uFinish,uRoom;uniform sampler2D tNoise;
vec2 waves(vec2 p,float k){vec2 a=p*vec2(31.,37.);return k*vec2(sin(a.x+1.7*sin(a.y*.7)),sin(a.y+1.3*sin(a.x*.8+2.)))+(texture(tNoise,p*3.1).rg-.5)*k*.9;}
vec2 seen(vec3 P,vec3 h){return P.xz+h.xz*((uCeil.w-P.y)/max(h.y,.02))+uSlide-uCeil.xy;}
// what the way h meets from P: the ceiling, a soft light at the back of the workshop or, under the horizon, the panel itself
vec3 meets(vec3 P,vec3 h,float b,vec4 below){
  float up=abs(h.y),low=step(h.y,0.);vec2 q=seen(vec3(P.x,P.y*(1.-2.*low),P.z),vec3(h.x,up,h.z));
  float px=min(length(fwidth(q))*.62,.35);vec3 c=b>0.?above(q,b,px):above(q,0.,px)+.07*above(q,.055,px)+.02*above(q,.115,px)+.01*above(q,.42,px);
  return c*smoothstep(.02,.34,up)*mix(1.,below.a,low)+WHITE*uRoom.w*step(.01,below.a)*pow(max(dot(h,uRoom.xyz),0.),9.)+below.rgb*low;}
float wide(vec3 P,vec3 n){return above(seen(P,normalize(n+vec3(0.,.35,0.))),.5,.2).g*max(n.y,0.);}
vec3 body(vec3 P,vec3 n,vec3 d,float light){float co=max(dot(-d,n),0.),up=max(n.y,0.);return mix(uShade,uFilm,co*co)*(.03+light*(.10+.25*up*up+2.6*wide(P,n)));}
vec3 shine(vec3 P,vec3 n,vec3 d,vec4 below){vec3 h=reflect(d,n),r=vec3(0.);
  if(uFinish.x>0.)r+=uFinish.x*meets(P,h,0.,below);if(uFinish.y>0.)r+=uFinish.y*meets(P,h,.115,below);if(uFinish.z>0.)r+=uFinish.z*meets(P,h,.42,below);
  return r*uSpec*(1.+1.6*pow(1.-max(dot(-d,n),0.),4.));}
vec3 done(vec3 c,vec2 v){c=pow(1.-exp(-max(c,0.)*1.5),vec3(1./2.2));v=(v-.5)*vec2(.9,.75);return c*clamp(1.-dot(v,v)*1.05,0.,1.)+(texture(tNoise,(gl_FragCoord.xy*.754877666+.5)/64.).a-.5)*.012;}`;

const FILM_F = `${HEAD.replace('in vec2 v;', '')}${CEILING}${PANEL}${SHEET}${LIGHT}
in vec3 P,N;in vec2 M;in float O,S;uniform float uMirror,uLoose;
void main(){
  float e=outline(M),w=max(fwidth(e),1e-5),a=1.-smoothstep(-.7,.7,e/w);if(a<=0.||uMirror*(.004-S)>0.)discard;
  vec3 eye=uCam;if(uMirror>.5)eye.y=2.*metal(P.xz)-eye.y;
  vec3 d=normalize(P-eye),n=normalize(N),c;float side=dot(n,-d);a*=clamp(abs(side)/max(fwidth(side),1e-5)*1.2,0.,1.);
  vec2 j=waves(world(M),uFinish.w)+uLoose*smoothstep(0.,.25,S)*vec2(sin(M.x*11.+2.*sin(M.y*6.)),sin(M.y*9.+1.6*sin(M.x*7.)));n=normalize(n+vec3(j.x,0.,j.y));
  if(side>0.)c=body(P,n,d,O)+shine(P,n,d,vec4(uFilm*.2,.32));
  else{
    // the white back: satin, crossed by the fine channels that let the air out
    n=-n;vec3 h=reflect(d,n);float up=.5+.5*n.y,low=step(h.y,0.),k=1.+2.*pow(1.-max(dot(-d,n),0.),3.);
    c=vec3(.93,.92,.89)*(.06+.62*up*up*up+.09*(1.-n.y*n.y)+7.*wide(P,n)*up);
    vec2 q=seen(vec3(P.x,P.y*(1.-2.*low),P.z),vec3(h.x,abs(h.y),h.z)),z=abs(fract(vec2(M.x+M.y,M.x-M.y)*110.)-.5);float px=min(length(fwidth(q))*.62,.5),x=hexEdge(q),g=min(z.x,z.y);
    c+=WHITE*(.55*tube(x,uTube*2.,.09+px)+.05*tube(x,uTube*2.,.5+px))*smoothstep(.02,.4,abs(h.y))*(1.-.55*low)*k+WHITE*uRoom.w*.5*pow(max(dot(h,uRoom.xyz),0.),4.);
    c*=1.-.09*(1.-smoothstep(.03,.12,g))*(1.-smoothstep(.08,.35,fwidth(g)));}
  c+=(1.-smoothstep(0.,1.4,abs(e+w)/w))*(uMirror>.5?.1:1.)*(.04+1.1*wide(P,vec3(0.,1.,0.)));
  if(uMirror>.5){c=sqrt(c/(1.+c));o=vec4(c*a,a);return;}
  o=vec4(done(c,gl_FragCoord.xy/uRes)*a,a);}`;

// once per size: how far the panel is behind (or before) the flat plane, on 16 bits
const FIND = `${HEAD}${PANEL}
void main(){vec3 d=ray(gl_FragCoord.xy);if(d.y>-.03){o=vec4(1.);return;}
  float t0=min(-uCam.y/d.y,6.),t=t0;for(int i=0;i<9;i++){vec2 q=uCam.xz+d.xz*t;t=min((metal(q)-uCam.y)/d.y,6.);}
  float e=clamp((t-t0)*.5+.5,0.,1.)*65535.;o=vec4(floor(e/256.)/255.,mod(floor(e),256.)/255.,0.,1.);}`;

// the panel: black lacquer, a mirror, and what is left of the film on it
const PLATE = `${HEAD}${CEILING}${PANEL}${SHEET}${LIGHT}
uniform sampler2D tFind,tMirror;
void main(){
  const vec3 black=vec3(.0275,.0314,.0392);
  vec2 fr=gl_FragCoord.xy;vec3 d=ray(fr);vec4 e=texelFetch(tFind,ivec2(fr),0);if(d.y>-.03){o=vec4(black,1.);return;}
  float t=min(-uCam.y/d.y,6.)+((floor(e.r*255.+.5)*256.+floor(e.g*255.+.5))/65535.*2.-1.);
  vec3 P=uCam+d*t,n=normal(P.xz);vec2 p=P.xz-uCorner.xy,m=vec2(dot(p,uCorner.zw),dot(p,vec2(-uCorner.w,uCorner.z)));
  float s=dot(m,across()),x=dot(m,uPeel.xy)-front(s),ed=outline(m),w=max(fwidth(ed),1e-5),on=(1.-smoothstep(.8,2.2,x/max(fwidth(x),1e-5)))*(1.-smoothstep(-.7,.7,ed/w));
  vec2 j=waves(P.xz,mix(.0009,uFinish.w,on)),g=1./uRes;n=normalize(n+vec3(j.x,0.,j.y));
  // the raised film in the mirror of the panel
  vec4 i=.25*(texture(tMirror,v+g*vec2(1.,.4))+texture(tMirror,v+g*vec2(-.4,1.))+texture(tMirror,v+g*vec2(-1.,-.4))+texture(tMirror,v+g*vec2(.4,-1.)));
  vec3 f=i.a>0.?i.rgb/i.a:vec3(0.),h=reflect(d,n);f*=f;f/=max(1.-f,.02);float fz=pow(1.-max(dot(-d,n),0.),3.);
  vec2 q=seen(P,h);float px=min(length(fwidth(q))*.62,.35),near=smoothstep(.02,.34,h.y);vec3 far=above(q,.42,px);
  vec3 c=mix((above(q,0.,px)+above(q,.055,px)*.07+above(q,.115,px)*.018+far*.006)*near*(.55+.45*fz),f*(.115+.6*fz),i.a)+vec3(.003,.0038,.0066)*(.35+.9*far*near);
  if(on>0.)c=mix(c,body(P,n,d,open(vec2(min(x,0.),0.),0.,reach(s),s))+mix(shine(P,n,d,vec4(0.)),f*uSpec*.3,i.a)+.7*(.04+1.1*wide(P,vec3(0.,1.,0.)))*(1.-smoothstep(0.,1.4,abs(ed/w+1.))),on);
  o=vec4(max(done(c*(1.-smoothstep(4.,6.,t)),v),black),1.);}`;

const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const unit = (a) => a.map((x) => x / Math.hypot(...a));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** the five films of the workshop's own jobs: colour, colour in the shade, light sent back, finish */
export const SKINS = {
  violet: { uFilm: [0.13, 0.016, 0.19], uShade: [0.028, 0.006, 0.075], uSpec: [0.46, 0.44, 0.5], uFinish: [1, 0, 0, 0.0016] },
  or: { uFilm: [0.3, 0.12, 0.007], uShade: [0.09, 0.028, 0.001], uSpec: [0.95, 0.55, 0.13], uFinish: [0.03, 0.62, 0.6, 0.001] },
  kaki: { uFilm: [0.2, 0.24, 0.125], uShade: [0.08, 0.1, 0.05], uSpec: [0.5, 0.52, 0.42], uFinish: [0, 0.03, 0.45, 0.001] },
  noir: { uFilm: [0.012, 0.0125, 0.014], uShade: [0.006, 0.006, 0.007], uSpec: [0.5, 0.5, 0.52], uFinish: [0, 0.24, 0.16, 0.001] },
  orange: { uFilm: [0.85, 0.17, 0.008], uShade: [0.42, 0.05, 0.002], uSpec: [0.4, 0.4, 0.42], uFinish: [1, 0, 0, 0.0016] },
};
const CORNER = [0.2, -0.012, 0.2];
/** how the film stands when `l` of it is lifted at the corner: the further, the more it folds over */
export const stand = (l, more) => {
  const far = Math.min(1, 0.5 / l);
  return { l, way: Math.PI / 4, bow: 0.19, soft: 0.31 * far, angle: Math.min(2.93, 2.18 * smooth(-0.05, 0.2, l) + Math.max(0, l - 0.24) * 2), twist: 0.2, sag: 0.06, cone: 0.36 * far, lip: -0.3 * far, slant: 0, folds: 0, loose: 0, ...more };
};
/** where the lifted corner is: how far behind its place, how high above the panel */
const tip = (p) => {
  let [x, y] = [0, 0];
  for (let i = 0.5; i < 14; i++) {
    const w = i / 14;
    const a = p.angle - 4 * Math.atan(Math.tan(p.angle / 4) * Math.exp((-w * w) / p.soft)) + p.lip * w ** 4;
    x += Math.cos(a) * w;
    y += Math.sin(a) * w;
  }
  return [p.l * (1 - x / 7), (p.l * y) / 7];
};

/** the camera of a stage W × H, with the corner of the film at x, y (points of the stage) */
export function lookOf(W, H, x, y) {
  const uCam = [0.16, 0.985, 0.7528];
  const f = unit(uCam).map((c) => -c);
  const uR = unit([-f[2], 0, f[0]]);
  const u = cross(uR, f);
  const F = 1.73 * (W / H) ** 0.36;
  const uAt = [0, 0];
  // from a place in the air to the stage, and back at a given height
  const at = (p) => {
    const v = p.map((c, i) => c - uCam[i]);
    return [W / 2 + ((dot(v, uR) * F) / dot(v, f) + uAt[0]) * H, H / 2 - ((dot(v, u) * F) / dot(v, f) + uAt[1]) * H];
  };
  const [a, b] = at(CORNER);
  uAt[0] = (x - a) / H;
  uAt[1] = (b - y) / H;
  const under = (px, py, y) => {
    const [p, q] = [(px - W / 2) / H - uAt[0], (H / 2 - py) / H - uAt[1]];
    const d = f.map((c, i) => c * F + uR[i] * p + u[i] * q);
    const k = (y - uCam[1]) / d[1];
    return [uCam[0] + d[0] * k, uCam[2] + d[2] * k];
  };
  return { uCam, uF: f.map((c) => c * F), uR, uU: u, uAt, at, under };
}

/** everything the graphics card needs; `draw` puts one picture in `canvas` */
export async function sheet(kit, canvas) {
  const { gl } = kit;
  const ctx = canvas.getContext('2d', { alpha: false });
  let find, plate, lift, tNoise, tFind, tMirror;
  let size = '';
  const make = async () => {
    [find, plate, lift] = [kit.program(FLAT, FIND), kit.program(FLAT, PLATE), kit.program(FILM_V, FILM_F)];
    const grain = new Uint8Array(16384);
    for (let i = 0, s = 11; i < 16384; i++) grain[i] = ((s = (s * 16807) % 2147483647) >> 8) & 255;
    tNoise = kit.texture(64, 64, { data: grain, repeat: true });
    size = '';
    return kit.ready(find, plate, lift);
  };
  if (!(await make())) throw new Error('context lost');
  return {
    make,
    /** p: how the film stands (null: the bare lacquer); slide: how far the ceiling is shifted */
    draw(w, h, look, p, skin, slide = [0, 0]) {
      if (!kit.alive) return;
      const bare = !p;
      p ??= stand(9);
      const set = {
        ...skin, uCam: look.uCam, uF: look.uF, uR: look.uR, uU: look.uU, uAt: look.uAt, uRes: [w, h],
        uShape: [0.16, 0.14, 0, 9], uCrease: [9, 0, 0.012, 9], uGap: [0, 0, 0, 0], uCeil: [0.25, -0.75, 0, 1], uHalf: [2.2, 3], uTube: 0.024, uSlide: slide,
        uRoom: [-0.8, 0.22, -0.56, 0.3], tNoise: { t: tNoise, u: 2 }, uSize: [4, 2.4], uCorner: [CORNER[0], CORNER[2], 1, 0],
        uPeel: [Math.cos(p.way), Math.sin(p.way), p.l, p.bow], uBend: [p.soft, p.angle, p.twist, p.sag], uForm: [p.cone, p.lip, p.slant, p.folds], uLoose: p.loose,
        uSpan: p.span || [-1.6 * p.l, 1.6 * p.l],
      };
      const now = [w, h, ...look.uAt].join();
      if (now !== size) {
        size = now;
        gl.deleteTexture(tFind);
        gl.deleteTexture(tMirror);
        tFind = kit.texture(w, h, { near: true });
        tMirror = kit.texture(w >> 1, h >> 1);
        gl.deleteFramebuffer(kit.into(tFind, w, h, () => (find.set(set), kit.quad())));
      }
      const film = (uMirror) => {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        lift.set({ ...set, uMirror });
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 130, 48);
        gl.disable(gl.BLEND);
      };
      gl.clearColor(0, 0, 0, 0);
      gl.deleteFramebuffer(kit.into(tMirror, w >> 1, h >> 1, () => (gl.clear(gl.COLOR_BUFFER_BIT), bare || film(1))));
      kit.show(ctx, w, h, () => {
        plate.set({ ...set, tFind: { t: tFind, u: 0 }, tMirror: { t: tMirror, u: 1 } });
        kit.quad();
        bare || film(0);
      });
    },
  };
}

/** lifted by itself at the corner; held up by the button */
const REST = 0.24;
const HIGH = 0.46;

export async function start(sec, { software = false, calm = false } = {}) {
  const pick = [...sec.querySelectorAll('.vinyle__films input')];
  const bar = document.querySelector('.action-bar a[href*="/contact/?prestation="]');
  const chosen = () => pick.findIndex((i) => i.checked);
  const say = () => (sec.dataset.choix = pick[chosen()].value);
  let used = false;
  const touched = () => {
    if (!used) dispatchEvent(new CustomEvent('sc37:scene', { detail: 'film' }));
    used = true;
  };
  say();
  let cover = () => {};
  sec.addEventListener('change', () => {
    touched();
    say();
    cover();
    // the quote button of the bottom bar knows the film
    if (!bar) return;
    const to = new URL(bar.href);
    to.searchParams.set('config', new URL(sec.querySelector(`[data-vraie="${sec.dataset.choix}"] .btn`).href).searchParams.get('config'));
    bar.href = to.pathname + to.search;
  });

  const kit = graphics({ software });
  if (!kit) throw new Error('no graphics card');
  const stage = sec.querySelector('.vinyle__stage');
  const grip = sec.querySelector('.vinyle__grip');
  const canvas = sec.querySelector('canvas');
  grip.hidden = false;
  const film = await sheet(kit, canvas);

  // the film: what is lifted, which way, how much it leans aside; and the speed of each
  const now = { l: calm ? REST : 0.02, way: Math.PI / 4, slant: 0 };
  const speed = { l: 0, way: 0, slant: 0 };
  let on = SKINS[pick[chosen()].value];
  let step = 'rest';
  let t = 0;
  let last = 0;
  let from = 0;
  let after;
  let up = false;
  let hand = null;
  let pulled = false;
  let mouse = null;
  let look;
  let limit;
  let size = '';

  /** what must be lifted, and which way, for the corner to be at x, y of the stage */
  const hold = (x, y) => {
    let [a, b, goal] = [0.03, 1.3];
    for (let i = 0; i < 13; i++) {
      const l = (a + b) / 2;
      const [back, high] = tip(stand(l));
      const [gx, gz] = look.under(x, y, CORNER[1] + high);
      const [dx, dz] = [CORNER[0] - gx, CORNER[2] - gz];
      const way = Math.PI / 4 + clamp((Math.atan2(dz, dx) - Math.PI / 4) * 0.6, -0.5, 0.5);
      const more = dx * Math.cos(way) + dz * Math.sin(way) - back;
      if (more > 0) a = l;
      else b = l;
      goal = { l, way, slant: clamp((dx * Math.sin(way) - dz * Math.cos(way)) / l, -0.5, 0.5) };
    }
    return goal;
  };
  const corner = (p) => {
    const [back, high] = tip(p);
    const [c, s] = [Math.cos(p.way), Math.sin(p.way)];
    return look.at([CORNER[0] - c * back - s * p.slant * p.l, CORNER[1] + high, CORNER[2] - s * back + c * p.slant * p.l]);
  };
  const measure = () => {
    const is = [view.w, view.h, grip.offsetLeft + grip.offsetWidth, grip.offsetTop + grip.offsetHeight];
    if (is.join() === size) return;
    size = is.join();
    look = lookOf(...is);
    // let go before two thirds of the way across, it lies down again; after, it comes off
    const [x, y] = corner(stand(REST));
    limit = hold(x - Math.min(0.6 * view.w, 0.75 * view.h) * 0.66, y - 0.06 * view.h).l;
  };
  const go = (what) => ([step, t] = [what, 0]);
  /** the film chosen comes down on the panel */
  const lay = () => {
    on = SKINS[pick[chosen()].value];
    speed.l = speed.way = speed.slant = 0;
    Object.assign(now, { l: calm ? REST : 0.012, way: Math.PI / 4, slant: 0 });
    go(calm ? 'rest' : 'laid');
    view.wake();
  };
  /** the one after it in the strip */
  const following = () => {
    pick[(chosen() + 1) % pick.length].checked = true;
    say();
    lay();
  };
  /** the film leaves; `then`: what comes next */
  const leave = (then) => {
    from = now.l;
    hand = null;
    up = false;
    grip.setAttribute('aria-pressed', 'false');
    after = then;
    if (calm) then();
    else go('off');
    view.wake();
  };
  cover = () => (step === 'rest' || step === 'held' ? leave(lay) : step === 'off' ? (after = lay) : lay());

  /** one picture's worth of movement; true while it moves by itself */
  const move = (dt, end) => {
    if (step === 'rest' || step === 'held') {
      const near = mouse && step === 'rest' && !up ? 1 - Math.hypot(mouse[0] - end[0], mouse[1] - end[1]) / 260 : 0;
      const goal = hand?.at ? hold(...hand.at) : { l: up ? HIGH : REST + 0.05 * clamp(near * 2), way: Math.PI / 4, slant: 0 };
      if (calm) return Object.assign(now, goal), false;
      const [w, d] = hand?.at ? [26, 0.9] : [10.5, 0.44];
      let busy = !!hand?.at;
      for (const k in goal) {
        for (let i = 0; i < 2; i++) {
          speed[k] += (w * w * (goal[k] - now[k]) - 2 * d * w * speed[k]) * (dt / 2);
          now[k] += speed[k] * (dt / 2);
        }
        if (Math.abs(goal[k] - now[k]) + Math.abs(speed[k]) * 0.1 > 0.0012) busy = true;
      }
      now.l = Math.max(0.012, now.l);
      return busy;
    }
    t += dt / { off: after === lay ? 0.42 : 0.6, bare: 0.7, laid: 1.45 }[step];
    if (step === 'off') now.l = from + (2.6 - from) * Math.min(1, t) ** 1.7;
    if (t < 1) return true;
    if (step === 'laid') go('rest');
    else if (step === 'bare') following();
    else if (after === lay) lay();
    else go('bare');
    return true;
  };
  /** the film as it stands: held, flying off, or coming down on the panel under the squeegee */
  const pose = () => {
    if (step === 'bare') return null;
    if (step !== 'laid') return stand(now.l, { way: now.way, slant: now.slant, folds: hand?.at ? 0.018 : 0, lip: -0.3 * Math.min(1, 0.5 / now.l) - clamp(speed.l * 0.12, -0.4, 0.4) });
    const s = smooth(0.24, 1, t);
    const l = (1.25 + 0.55 * (view.w / view.h)) * (1 - s) + 0.012;
    return stand(l, { way: 0.2 + 0.585 * s * s, angle: 0.3 + 1.1 * (1 - smooth(0, 0.34, t)), soft: Math.min(0.31, 0.12 / l), twist: 0, sag: 0, cone: 0, lip: 0, bow: 0.02 + 0.1 * s, loose: 0.035 * (1 - s * s), span: [-1.9, 1.9] });
  };

  const view = onDemand(
    stage,
    canvas,
    ({ w, h, moving, now: clock }) => {
      measure();
      const dt = moving && last ? Math.min(0.034, (clock - last) / 1000) : 0.016;
      last = moving ? clock : 0;
      const busy = moving && move(dt, corner(stand(now.l, { way: now.way, slant: now.slant })));
      if (!moving) {
        const k = Math.min(1.5, Math.sqrt(2.6e6 / (w * h)));
        [w, h] = [Math.round(w * k), Math.round(h * k)];
      }
      // the light slides on the film as the page goes by, and with the mouse
      const roll = calm ? 0 : clamp(1 - (stage.getBoundingClientRect().top + view.h) / (2 * view.h)) - 0.5;
      film.draw(w, h, look, pose(), on, [mouse && !calm ? (mouse[0] / view.w - 0.5) * 0.12 : 0, roll * 0.3]);
      sec.classList.add('is-live');
      if (!busy) last = 0;
      return busy;
    },
    { patient: software, giveUp: () => still() }
  );

  // the hand: it takes the film anywhere, the corner follows it. A finger that goes up or down
  // scrolls the page as usual (touch-action: pan-y)
  const place = (e) => {
    const box = stage.getBoundingClientRect();
    return [e.clientX - box.left, e.clientY - box.top];
  };
  const listen = {
    pointerdown(e) {
      if (step !== 'rest' || e.button || e.target.closest('label, a')) return;
      pulled = false;
      hand = { id: e.pointerId, start: place(e), tip: corner(stand(now.l, now)) };
    },
    pointermove(e) {
      const p = place(e);
      if (e.pointerType === 'mouse') mouse = p;
      if (hand?.id === e.pointerId) {
        const [x, y] = [p[0] - hand.start[0], p[1] - hand.start[1]];
        if (!hand.at && Math.hypot(x, y) > 5) {
          stage.setPointerCapture(hand.id);
          step = 'held';
          pulled = true;
          touched();
        }
        if (step === 'held') hand.at = [hand.tip[0] + x, hand.tip[1] + y];
      }
      view.wake();
    },
    pointerup(e) {
      if (hand?.id !== e.pointerId) return;
      if (step === 'held') {
        hand = null;
        up = false;
        step = 'rest';
        if (now.l > limit) leave(following);
      }
      hand = null;
      view.wake();
    },
    pointerleave() {
      mouse = null;
      view.wake();
    },
  };
  listen.pointercancel = listen.pointerup;
  for (const n in listen) stage.addEventListener(n, listen[n]);
  grip.addEventListener('click', () => {
    if (pulled || step !== 'rest') return;
    touched();
    up = !up;
    grip.setAttribute('aria-pressed', up);
    view.wake();
  });

  const still = () => {
    for (const n in listen) stage.removeEventListener(n, listen[n]);
    removeEventListener('scroll', view.wake);
    grip.hidden = true;
    cover = () => {};
    sec.classList.remove('is-live');
  };
  kit.on('restored', () => film.make().then(view.wake));
  addEventListener('scroll', view.wake, { passive: true });
}

/** for the tests by eye */
export async function drawFilm({ w, h, l, more, skin = 'violet', at = [0.78, 0.68], slide }) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const one = await sheet(graphics({ software: true }), canvas);
  const k = Math.min(1.5, Math.sqrt(2.6e6 / (w * h)));
  one.draw(Math.round(w * k), Math.round(h * k), lookOf(w, h, at[0] * w, at[1] * h), l ? stand(l, more) : null, SKINS[skin], slide);
  return canvas;
}
