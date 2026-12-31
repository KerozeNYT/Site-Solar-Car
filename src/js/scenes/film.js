/**
 * Covering page: a black panel wears a film; the hand goes across, the film lifts along with it, and
 * the black lacquer is under it, intact.
 *
 * The film is a real sheet, not a page that curls: its section is the curve of a thin strip that is
 * pulled off (tight where it leaves the panel, almost straight towards the hand), softer on one side
 * than on the other, so that it winds like a ribbon. The lacquer mirrors it, and both look at the same
 * hexagon ceiling. No picture, no 3D model, no library.
 *
 * What keeps it light on a phone: the panel is a plain dome (the way of a pixel meets it in one
 * formula), the ceiling is read once for all its blurs, and a pixel only computes what it shows: the
 * good side of the film, its back, or the lacquer.
 */
import { graphics } from './gl.js';
import { CEILING, FLAT, HEAD } from './glsl.js';
import { clamp, onDemand, smooth } from './stage.js';
import { carry, tell } from '../or.js';

const PANEL = `
uniform vec2 uRes,uAt;uniform vec3 uCam,uF,uR,uU;const vec2 DOME=vec2(.16,.14),CORNER=vec2(.2),SIZE=vec2(4.,2.4);
float metal(vec2 p){return-dot(DOME,p*p);}`;

// The sheet in its own frame: its corner is the origin, it lies on the negative side of both axes.
// uPeel: the way it comes off (unit vector), the length lifted at the corner, how much its front bows.
// uBend: softness, angle, twist, sag. uForm: cone, lip, slant. All in parts of the length lifted.
// front(t): where the film leaves the panel, on the line t; reach(t): how much of it is lifted there.
// angle: how it leans. open: how much of the ceiling its good side still sees at b, past its own
// raised end.
const SHEET = `
uniform vec4 uPeel,uBend;uniform vec3 uForm;
vec2 across(){return vec2(-uPeel.y,uPeel.x);}
float front(float t){t/=uPeel.z;return uPeel.z*(uPeel.w*t*t-1.);}
float reach(float t){vec2 n=uPeel.xy+1e-4,e=(-SIZE*step(n,vec2(0.))-uPeel.xy*front(t)-across()*t)/n;return max(min(e.x,e.y),0.);}
vec2 bow(float t){t/=uPeel.z;return vec2(uPeel.z*uBend.x*exp(uForm.x*t),clamp(uBend.y+uBend.z*t-uBend.w*t*t,.02,2.95));}
float angle(float s,float t){vec2 b=bow(t);t=s/uPeel.z;return b.y-4.*atan(tan(b.y*.25)*exp(-s/b.x))+uForm.y*t*t;}
float open(vec2 b,float a,float L,float t){vec2 w=bow(t);float h=.5*w.y,e=exp(-L/w.x)*tan(.5*h),q=1./(1.+e*e),A=L-2.*w.x*((1.-e*e)*q-cos(h)),B=2.*w.x*(sin(h)-2.*e*q);
b=vec2(cos(w.y)*A+sin(w.y)*B,sin(w.y)*A-cos(w.y)*B)-b;h=length(b);h=h<1e-3?1.:mix(1.,.5+.5*dot(b/h,vec2(cos(a),sin(a))),smoothstep(0.,.05,L));return h*h;}`;

// the mesh of the raised film: the place P and the slope across the bend (T); the slope along it, where
// everything happens, is computed for each pixel (the glue lets go softly: 1-exp), so that the
// reflections flow without a facet
const FILM_V = `#version 300 es
${PANEL}${SHEET}
uniform vec2 uSpan;uniform float uMirror;out vec3 P,T;out vec2 M;out float O;
vec3 at(float s,float t){vec2 b=vec2(min(s,0.),0.),n=uPeel.xy;float k=max(s,0.)/uPeel.z,a=0.;
if(s>0.)for(float i=.5;i<14.;i++){float w=i/14.;a=angle(s*w*w,t);b+=vec2(cos(a),sin(a))*w*s/7.;}
n=CORNER+n*(front(t)+b.x)+across()*(t+uForm.z*k*k*uPeel.z);return vec3(n.x,metal(n)+b.y,n.y);}
void main(){
int i=uMirror>.5?31-gl_InstanceID:gl_InstanceID;float u=float(i+(gl_VertexID&1))/32.,t=mix(uSpan.x,uSpan.y,float(gl_VertexID>>1)/140.),L=reach(t),s=(L+.035)*(exp(2.6*u)-1.)/12.4637-.015;
P=at(s,t);T=(at(s,t+.002)-P)*500.;M=uPeel.xy*(front(t)+s)+across()*t;
O=open(vec2(dot(P.xz-CORNER,uPeel.xy)-front(t),P.y-metal(P.xz)),s>0.?angle(s,t):0.,L,t);
vec3 p=P;if(uMirror>.5)p.y=2.*metal(P.xz)-P.y;
p-=uCam;float f=length(uF),z=dot(p,uF)/f;gl_Position=vec4((vec2(dot(p,uR),dot(p,uU))*f/z+uAt)*vec2(uRes.y/uRes.x,1.)*2.*z,0.,z);}`;

// Light. uFinish: the weight of four looks at the ceiling, from sharp to very soft; uGrain: how much
// the surface waves (fine: the paint and the glue; wide: the slack of a film being laid). sky: those looks at the place q, px wide on the picture; too small to be drawn,
// the tubes melt into one light. shine: what the way h brings back: the ceiling, a soft light at the
// back of the workshop (ROOM) or, under the horizon, the panel itself (below). outline: how far from the
// edge of the film.
const LIGHT = `
uniform vec3 uFilm,uShade,uSpec;uniform vec4 uFinish;uniform float uGrain;const vec4 ROOM=vec4(-.8,.22,-.56,.3);
float outline(vec2 m){return box(m+.5*SIZE,.5*SIZE-.012)-.012;}
vec2 waves(vec2 p){p*=vec2(31.,37.);return vec2(sin(p.x+1.7*sin(p.y*.7)),sin(p.y+1.3*sin(p.x*.8+2.)));}
vec2 seen(vec3 P,vec3 h){return P.xz+h.xz*((1.-P.y)/max(h.y,.02))+uSlide;}
vec3 sky(vec2 q,vec4 k,float px){float e=hexEdge(q),b=box(q,uHalf);vec4 f=max(px,1e-4)+vec4(0.,.055,.115,.42),h=max(vec4(uTube),f)*.5,g=min(vec4(1.),uTube*.5/h),l=h-f*.5,r=h+f*.5;
return WHITE*dot(k,(mix((1.-smoothstep(l,r,vec4(e)))*g*4.6,vec4(.25),smoothstep(.45,1.2,f))+.035*exp(-e*12.))*(1.-smoothstep(-f*.5,f*.5,vec4(b))))
+VIOLET*dot(k,(1.-smoothstep(l,r,vec4(abs(b))))*g*4.2+.07*exp(-abs(b)*9.));}
float dome(vec3 P,vec3 n){return .13*(1.-smoothstep(-.35,.35,box(seen(P,normalize(n+vec3(0.,.35,0.))),uHalf)))*max(n.y,0.);}
vec3 body(vec3 P,vec3 n,float g,float light){float up=max(n.y,0.);g=1.-g;return mix(uShade,uFilm,g*g)*(.03+light*(.10+.25*up*up+2.6*dome(P,n)));}
vec3 shine(vec2 q,float px,vec3 h,float g,vec4 below){float low=step(h.y,0.);
return(sky(q,uFinish,px)*smoothstep(.02,.34,abs(h.y))*mix(1.,below.a,low)+dot(uFinish,vec4(1.))*(below.rgb*low+WHITE*ROOM.w*step(.01,below.a)*pow(max(dot(h,ROOM.xyz),0.),9.)))*uSpec*(1.+1.6*g*g*g*g);}
vec3 done(vec3 c,vec2 v){c=pow(1.-exp(-max(c,0.)*1.5),vec3(1./2.2));v=(v-.5)*vec2(.9,.75);return c*clamp(1.-dot(v,v)*1.05,0.,1.)+(fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5)*.012;}`;

// the raised film: its good side, or its white back, satin, crossed by the fine channels that let the
// air out. F: which side is seen. w: how wide the cut edge is smoothed (at the crest of the bend one
// dot covers a long piece of film: never more than .004)
const FILM_F = `${HEAD.replace('in vec2 v;', '')}${CEILING}${PANEL}${SHEET}${LIGHT}
in vec3 P,T;in vec2 M;in float O;uniform float uMirror,uLoose;
void main(){
float e=outline(M),w=clamp(fwidth(e),1e-5,.004),a=1.-smoothstep(-.7,.7,e/w),t=dot(M,across()),S=dot(M,uPeel.xy)-front(t),A=S>0.?angle(S,t)*(1.-exp(-S*200.)):0.;
vec3 eye=uCam,n=normalize(cross(T,vec3(uPeel.x,-2.*dot(DOME*P.xz,uPeel.xy),uPeel.y)*cos(A)+vec3(0.,sin(A),0.))),c;if(uMirror>.5)eye.y=2.*metal(P.xz)-eye.y;
vec3 d=normalize(P-eye);float F=gl_FrontFacing==uMirror>.5?1.:-1.;
vec2 j=uGrain*waves(M)+uLoose*smoothstep(0.,.25,S)*waves(M*.3);n=normalize(n+vec3(j.x,0.,j.y))*F;
vec3 h=reflect(d,n);float low=step(h.y,0.),g=1.-max(dot(-d,n),0.);vec2 q=seen(vec3(P.x,P.y*(1.-2.*low),P.z),vec3(h.x,abs(h.y),h.z)),z=(M.x+vec2(M.y,-M.y))*110.;
float px=max(length(fwidth(q))*.62,smoothstep(.62,.94,g)),fine=fwidth(z.x);if(a<=0.||uMirror*(.004-S)>0.)discard;
if(F>0.)c=body(P,n,g,O)+shine(q,px,h,g,vec4(uFilm*.2,.32));
else{
float up=.5+.5*n.y,x=hexEdge(q);z=abs(fract(z)-.5);px=min(px,.5);
c=vec3(.93,.92,.89)*(.06+1.15*up*up+.09*(1.-n.y*n.y)+4.*dome(P,n)*up)
+WHITE*(.6*tube(x,uTube*2.,.15+px)+.05*tube(x,uTube*2.,.5+px))*smoothstep(.02,.4,abs(h.y))*(1.-low*min(1.,.55+uLoose*30.))*(1.+2.*g*g*g)+WHITE*ROOM.w*.5*pow(max(dot(h,ROOM.xyz),0.),4.);
c*=(1.-.09*(1.-smoothstep(.03,.12,min(z.x,z.y)))*(1.-smoothstep(.08,.35,fine)))*mix(1.,.16+1.5*exp(e*6.),min(1.,uLoose*30.));}
c+=(1.-smoothstep(0.,1.4,abs(e+w)/w))*(uMirror>.5?.1:1.)*(.04+1.1*dome(P,vec3(0.,1.,0.)));
if(uMirror>.5)c=sqrt(c/(1.+c));else c=done(c,gl_FragCoord.xy/uRes);
o=vec4(c*a,a);}`;

// The panel: black lacquer, a mirror (of the ceiling, and of the raised film: tMirror), and what is left
// of the film on it. Where the raised film (tFilm) hides it, nothing is computed. uRub: the squeegee,
// a golden card edged with felt, that presses the film where it meets the panel.
const PLATE = `${HEAD}${CEILING}${PANEL}${SHEET}${LIGHT}
uniform sampler2D tFilm,tMirror;uniform float uRub;
void main(){
vec2 s=(gl_FragCoord.xy-.5*uRes)/uRes.y-uAt;vec3 d=normalize(uF+uR*s.x+uU*s.y),c=vec3(0.);
float b=d.y+2.*dot(DOME,uCam.xz*d.xz),e=uCam.y-metal(uCam.xz),k=b*b-4.*dot(DOME,d.xz*d.xz)*e,t=k>0.&&b<0.?2.*e/(sqrt(k)-b):9.;
vec3 P=uCam+d*t,n=normalize(vec3(2.*DOME*P.xz,1.).xzy),h=reflect(d,n);vec2 q=seen(P,h),m=P.xz-CORNER;
float y=dot(m,across()),x=dot(m,uPeel.xy)-front(y),l=outline(m),w=max(fwidth(l),1e-5),px=length(fwidth(q))*.62,on=(1.-smoothstep(.8,2.2,x/max(fwidth(x),1e-5)))*(1.-smoothstep(-.7,.7,l/w));
vec4 up=texelFetch(tFilm,ivec2(gl_FragCoord.xy),0),i=texture(tMirror,v);
if(up.a<.996&&t<6.){
if(i.a>0.){vec2 r=1./uRes;i=.25*(texture(tMirror,v+r*vec2(1.,.4))+texture(tMirror,v+r*vec2(-.4,1.))+texture(tMirror,v+r*vec2(-1.,-.4))+texture(tMirror,v+r*vec2(.4,-1.)));}
vec3 f=i.a>0.?i.rgb/i.a:c;f*=f;f/=max(1.-f,.02);float g=1.-max(dot(-d,n),0.),z=g*g*g;
if(on<1.)c=mix(sky(q,vec4(1.,.07,.018,.006),px)*smoothstep(.02,.34,h.y)*(.55+.45*z),f*(.115+.6*z),i.a)+vec3(.003,.0038,.0066)*(.35+dome(P,n));
if(on>0.){vec2 j=uGrain*waves(m);n=normalize(n+vec3(j.x,0.,j.y));h=reflect(d,n);
c=mix(c,body(P,n,g,open(vec2(min(x,0.),0.),0.,reach(y),y))+mix(shine(seen(P,h),px,h,g,vec4(0.)),f*uSpec*.3,i.a)+.7*(.04+1.1*dome(P,n))*(1.-smoothstep(0.,1.4,abs(l/w+1.))),on);}
c=done(c*(1.-smoothstep(4.,6.,t)),v);}
c=up.rgb+(1.-up.a)*max(c,vec3(.0275,.0314,.0392));
if(uRub>0.){float z=dot(m,uPeel.xy)+uPeel.z+.05;w=fwidth(z)+fwidth(y)+1e-5;l=box(vec2(z,y),vec2(.035,.086))-.012;d=mix(vec3(.62,.3,.05),vec3(.012),smoothstep(.02,.024,z));
d=done(d*(.16+4.*dome(P,n))+sky(q,vec4(0.,.12,.4,.5),px)*(.02+d*.75)+.13*(1.-smoothstep(0.,1.4,abs(l+w)/w)),v);
c=mix(c*(1.-uRub*.75*exp(-max(l,0.)*26.)),d,uRub*(1.-smoothstep(-.5,.5,l/w)));}
o=vec4(c,1.);}`;

const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const unit = (a) => a.map((x) => x / Math.hypot(...a));

/** the five films of the workshop's own jobs: colour, colour in the shade, light sent back, finish */
const skin = (uFilm, uShade, uSpec, uFinish, uGrain = 0.001) => ({ uFilm, uShade, uSpec, uFinish, uGrain });
export const SKINS = {
  violet: skin([0.13, 0.016, 0.19], [0.028, 0.006, 0.075], [0.46, 0.44, 0.5], [1, 0.07, 0.02, 0.01], 0.0016),
  or: skin([0.3, 0.12, 0.007], [0.09, 0.028, 0.001], [0.95, 0.55, 0.13], [0.03, 0, 0.62, 0.6]),
  kaki: skin([0.2, 0.24, 0.125], [0.08, 0.1, 0.05], [0.5, 0.52, 0.42], [0, 0, 0.03, 0.45]),
  noir: skin([0.012, 0.0125, 0.014], [0.006, 0.006, 0.007], [0.5, 0.5, 0.52], [0, 0, 0.24, 0.16]),
  orange: skin([0.85, 0.17, 0.008], [0.42, 0.05, 0.002], [0.4, 0.4, 0.42], [1, 0.07, 0.02, 0.01], 0.0016),
};

/** how the film stands when `l` of it is lifted at the corner: the further, the more it folds over */
export const stand = (l, more) => {
  const far = Math.min(1, 0.5 / l);
  return { l, way: Math.PI / 4, bow: 0.19, soft: 0.31 * far, angle: Math.min(2.93, 2.18 * smooth(-0.05, 0.2, l) + Math.max(0, l - 0.24) * 2), twist: 0.2, sag: 0.06, cone: 0.7 * far, lip: 0.5 * far, slant: 0, loose: 0, rub: 0, ...more };
};
/** a new film comes down on the panel, then the squeegee presses it: t from 0 to 1, on a stage of that ratio */
export const laid = (t, ratio) => {
  const s = smooth(0.24, 1, t);
  const l = (0.6 + 0.9 * ratio) * (1 - s) + 0.012;
  return stand(l, { way: 0.2 + 0.585 * s * s, angle: 0.13 + 1.2 * (1 - smooth(0, 0.36, t)), soft: Math.min(0.31, 0.12 / l), twist: 0, sag: 0, cone: 0, lip: 0, bow: 0.02 + 0.1 * s, loose: 0.035 * (1 - s * s), span: [-1.9, 1.9], rub: smooth(0.2, 0.3, t) * (1 - smooth(0.92, 1, t)) });
};

/** the camera of a stage W × H: the corner of the film (flat) at x, y, its lifted part about `size` wide */
export function lookOf(W, H, x, y, size) {
  const uCam = [0.16, 0.985, 0.7528];
  const f = unit(uCam).map((c) => -c);
  const uR = unit([-f[2], 0, f[0]]);
  const uU = [-uR[2] * f[1], uR[2] * f[0] - uR[0] * f[2], uR[0] * f[1]];
  const F = (4.3 * size) / H;
  const v = [0.2, -0.012, 0.2].map((c, i) => c - uCam[i]);
  const uAt = [(x - W / 2) / H - (dot(v, uR) * F) / dot(v, f), (H / 2 - y) / H - (dot(v, uU) * F) / dot(v, f)];
  return {
    uCam, uF: f.map((c) => c * F), uR, uU, uAt,
    /** the place of the panel under a point of the stage, from the corner of the film, backwards */
    under(px, py) {
      const [p, q] = [(px - W / 2) / H - uAt[0], (H / 2 - py) / H - uAt[1]];
      const d = f.map((c, i) => c * F + uR[i] * p + uU[i] * q);
      const k = (0.05 - uCam[1]) / d[1];
      return [0.2 - uCam[0] - d[0] * k, 0.2 - uCam[2] - d[2] * k];
    },
  };
}

/** everything the graphics card needs; `draw` puts one picture in `canvas` */
export async function sheet(kit, canvas) {
  const { gl } = kit;
  const ctx = canvas.getContext('2d', { alpha: false });
  let plate, lift, seen, size;
  const make = async () => {
    [plate, lift] = [kit.program(FLAT, PLATE), kit.program(FILM_V, FILM_F)];
    seen = [{}, {}];
    size = 0;
    return kit.ready(plate, lift);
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
        uHalf: [2.2, 3], uTube: 0.024, uSlide: [slide[0] - 0.25, slide[1] + 0.75],
        uPeel: [Math.cos(p.way), Math.sin(p.way), p.l, p.bow], uBend: [p.soft, p.angle, p.twist, p.sag], uForm: [p.cone, p.lip, p.slant], uLoose: p.loose,
        uSpan: p.span || [-1.6 * p.l, 1.6 * p.l],
      };
      // the raised film, as the eye sees it (0), then as the lacquer mirrors it (1), half as large; its
      // edges are smoothed by the graphics card (four samples a dot), then copied into a texture
      seen.forEach((s, uMirror) => {
        const [a, b] = [w >> uMirror, h >> uMirror];
        if (size !== w * 1e4 + h) {
          gl.deleteTexture(s.t);
          s.t = kit.texture(a, b);
          gl.bindRenderbuffer(gl.RENDERBUFFER, (s.m ??= gl.createRenderbuffer()));
          gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, gl.RGBA8, a, b);
        }
        kit.into(s.t, a, b, () => {
          gl.bindFramebuffer(gl.FRAMEBUFFER, (s.n ??= gl.createFramebuffer()));
          gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, s.m);
          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
          if (!bare) {
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            lift.set({ ...set, uMirror });
            gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 282, 32);
            gl.disable(gl.BLEND);
          }
          gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, s.f);
          gl.blitFramebuffer(0, 0, a, b, 0, 0, a, b, gl.COLOR_BUFFER_BIT, gl.NEAREST);
        }, (s.f ??= gl.createFramebuffer()));
      });
      size = w * 1e4 + h;
      kit.show(ctx, w, h, () => {
        plate.set({ ...set, uRub: p.rub, tFilm: { t: seen[0].t, u: 0 }, tMirror: { t: seen[1].t, u: 1 } });
        kit.quad();
      });
    },
  };
}

/**
 * The length lifted: by itself, held up by the button; let go past FREE (two thirds of the way, the
 * speed of the hand counts) the film comes off, before, it lies down again; at ALL, it comes off in the hand
 */
const REST = 0.24;
const HIGH = 0.38;
const FREE = 0.4;
const ALL = 0.5;

export async function start(sec, { software = false, calm = false } = {}) {
  const pick = [...sec.querySelectorAll('.vinyle__films input')];
  const chosen = () => pick.findIndex((i) => i.checked);
  const say = () => (sec.dataset.choix = pick[chosen()].value);
  let used = false;
  const touched = () => {
    if (!used) dispatchEvent(new CustomEvent('sc37:scene', { detail: 'film' }));
    used = true;
  };
  say();
  let cover = () => {};
  // the quote and the WhatsApp message know the film
  const take = () => {
    carry(sec.querySelector(`[data-vraie="${sec.dataset.choix}"] .btn`).getAttribute('href'));
    tell(sec.querySelector(`[for="film-${sec.dataset.choix}"] b`).textContent.toLowerCase());
  };
  sec.addEventListener('change', () => {
    touched();
    say();
    cover();
    take();
  });
  // found again as it was left (the browser's arrow, a page reloaded)
  if (!pick[chosen()].defaultChecked) take();

  const kit = graphics({ software });
  if (!kit) throw new Error('no graphics card');
  const stage = sec.querySelector('.vinyle__stage');
  const grip = sec.querySelector('.vinyle__grip');
  const canvas = sec.querySelector('canvas');
  grip.hidden = false;
  const film = await sheet(kit, canvas);

  // the film: what is lifted, which way, how much it leans aside, how its free end falls (or is held
  // up by the hand); and the speed of each
  const flat = { l: calm ? REST : 0.012, way: Math.PI / 4, slant: 0, lip: 0.5 };
  // it starts as in the still picture, then takes a small breath
  const now = { ...flat, l: REST };
  const speed = { l: 0.6, way: 0, slant: 0, lip: 0 };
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
  // how far the ceiling is shifted: nothing in the still picture
  const light = [0, 0];
  // 1: the still picture fades into the drawing; 2: it moves
  let ready = 0;
  let look, at;

  /** the film lifted up to that point of the stage: its bent edge passes there */
  const upTo = (x, y) => {
    const [a, b] = look.under(x, Math.min(y, at[1] * 0.92));
    const way = Math.PI / 4 + clamp((Math.atan2(b, a) - Math.PI / 4) * 0.6, -0.5, 0.5);
    return { l: clamp(a * Math.cos(way) + b * Math.sin(way), 0.012, 1.6), way, slant: clamp(a * Math.sin(way) - b * Math.cos(way), -0.35, 0.35), lip: -0.25 };
  };
  const measure = () => {
    // the button is as large as the lifted corner, and its lower right angle is the corner itself
    const size = grip.offsetWidth;
    at = [grip.offsetLeft + size, grip.offsetTop + grip.offsetHeight];
    look = lookOf(view.w, view.h, ...at, size);
  };
  const go = (what) => ([step, t] = [what, 0]);
  /** the film chosen comes down on the panel */
  const lay = () => {
    on = SKINS[pick[chosen()].value];
    Object.assign(speed, { l: 0, way: 0, slant: 0, lip: 0 });
    Object.assign(now, flat);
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
  cover = () => (step === 'rest' ? leave(lay) : step === 'off' ? (after = lay) : lay());

  /** one picture's worth of movement; true while it moves by itself */
  const move = (dt) => {
    if (step === 'rest') {
      const goal = hand?.at ? upTo(...hand.at) : { ...flat, lip: up ? 0.1 : 0.5, l: up ? HIGH : REST + (calm ? 0 : light[1] / 3 + (mouse && grip.matches(':hover') ? 0.05 : 0)) };
      // the hand landed before the bent edge: the film goes with it from there; beyond: it catches it up
      if (hand?.at) goal.l = clamp(goal.l + hand.gap * (hand.gap < 0 ? Math.exp(-Math.abs(hand.at[0] - hand.x) / 90) : 1), 0.012, 1.6);
      if (calm) return Object.assign(now, goal), false;
      const [w, d] = hand?.at ? [26, 0.9] : [10.5, 0.44];
      let busy = false;
      for (const k in goal) {
        for (let i = 0; i < 2; i++) {
          speed[k] += (w * w * (goal[k] - now[k]) - 2 * d * w * speed[k]) * (dt / 2);
          now[k] += speed[k] * (dt / 2);
        }
        if (Math.abs(goal[k] - now[k]) + Math.abs(speed[k]) * 0.1 > 0.0012) busy = true;
      }
      now.l = Math.max(0.012, now.l);
      if (hand?.at && now.l > ALL) leave(following);
      return busy;
    }
    t += dt / { off: after === lay ? 0.42 : 0.6, bare: 0.7, laid: 1.6 }[step];
    if (step === 'off') {
      // out of the picture, whatever its shape
      now.l = from + (1.1 + 0.9 * (view.w / view.h) - from) * Math.min(1, t) ** 1.7;
      now.lip += (-0.3 - now.lip) * dt * 9;
    }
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
    if (step === 'laid') return laid(t, view.w / view.h);
    return stand(now.l, { way: now.way, slant: now.slant, lip: now.lip * Math.min(1, 0.5 / now.l) - clamp(speed.l * 0.12, -0.4, 0.4) });
  };

  const view = onDemand(
    stage,
    canvas,
    ({ w, h, moving, now: clock }) => {
      measure();
      const dt = moving && last ? Math.min(0.034, (clock - last) / 1000) : 0.016;
      last = moving ? clock : 0;
      let busy = false;
      if (hand) ready = 2;
      if (moving && ready > 1) {
        busy = move(dt);
        // the light slides on the film with the mouse, and as the page goes by: the corner lifts a little more
        if (!calm)
          [mouse ? (mouse[0] / view.w - 0.5) * 0.12 : 0, clamp(0.5 - stage.getBoundingClientRect().top / view.h / 2) * 0.3 - 0.15].forEach((to, i) => {
            to -= light[i];
            light[i] += to * dt * 6;
            if (Math.abs(to) > 0.001) busy = true;
          });
      }
      film.draw(w, h, look, pose(), on, light);
      if (!ready) {
        ready = 1;
        sec.classList.add('is-live');
        setTimeout(() => ((ready = 2), view.wake()), 500);
      }
      if (!busy) last = 0;
      return busy;
    },
    { patient: software, giveUp: () => still() }
  );

  // the hand goes across, anywhere on the picture. A finger that goes up or down scrolls the page as
  // usual (touch-action: pan-y)
  const place = (e) => {
    const box = stage.getBoundingClientRect();
    return [e.clientX - box.left, e.clientY - box.top];
  };
  const listen = {
    pointerdown(e) {
      pulled = false;
      // a second finger: a zoom, the film goes back
      if (!e.isPrimary) return hand && listen.pointerup({ pointerId: hand.id });
      if (!ready || step !== 'rest' || e.button || e.target.closest('label, a')) return;
      const [x, y] = place(e);
      hand = { id: e.pointerId, x, gap: now.l - upTo(x, y).l };
    },
    pointermove(e) {
      const p = place(e);
      if (e.pointerType === 'mouse') mouse = p;
      if (hand?.id === e.pointerId && (hand.at || Math.abs(p[0] - hand.x) > 6)) {
        if (!hand.at) {
          stage.setPointerCapture(hand.id);
          pulled = true;
          touched();
        }
        hand.at = p;
      }
      view.wake();
    },
    pointerup(e) {
      if (hand?.id !== e.pointerId) return;
      const held = hand.at;
      hand = null;
      if (held) up = false;
      if (held && now.l + speed.l * 0.1 > FREE) leave(following);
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

  // a slow device: the still picture comes back, the hand does nothing any more (no step it knows)
  const still = () => {
    step = '';
    hand = null;
    cover = () => {};
    grip.hidden = true;
    sec.classList.remove('is-live');
  };
  kit.on('restored', () => film.make().then(view.wake));
  addEventListener('scroll', view.wake, { passive: true });
}
