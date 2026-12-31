/**
 * Black lacquer under the hexagon ceiling of the workshop, drawn by the graphics card: no picture,
 * no 3D model, no library. Scratched, it only gives a haze where fine lines light up; polished, it
 * is a mirror. Two ways to use it:
 *  - one panel that the hand polishes (`rub`): the black hood of the home page (capot.js);
 *  - the same panel in bands, each with its own finish: the four detailing packages (forfaits.js).
 *    `axis` 0: from the top of the picture down; 1: from left to right; 2: across the panel itself,
 *    with a strip of masking tape of half-width `uTape` between two bands.
 *
 * The scratches follow the rule of a real inspection lamp: only those that lie across the way to a
 * light shine. Without it, this would be a scratch card.
 *
 * What keeps it light on a phone: the shape of the panel is found once per size (a hidden picture
 * holds the distance to it), scratches and drops are drawn once, and each picture then only looks a
 * few points up. Nothing is drawn while nothing moves.
 */
import { graphics } from './gl.js';

export const FLAT = `#version 300 es
in vec2 a;out vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}`;
export const HEAD = `#version 300 es
precision highp float;precision highp sampler2D;in vec2 v;out vec4 o;`;

/** the ceiling: white tubes in hexagons, a violet line all around (as in the workshop) */
export const CEILING = `
const float HR=.5;const vec3 WHITE=vec3(1.,.99,.97),VIOLET=vec3(.30,.07,1.);
uniform vec4 uCeil;uniform vec2 uHalf,uSlide;uniform float uTube;
float hexEdge(vec2 p){vec2 s=vec2(1.7320508,3.)*HR;vec2 a=mod(p+.5*s,s)-.5*s,b=mod(p,s)-.5*s;vec2 g=abs(dot(a,a)<dot(b,b)?a:b);return .8660254*HR-max(g.x,dot(g,vec2(.5,.8660254)));}
float box(vec2 p,vec2 h){vec2 q=abs(p)-h;return length(max(q,0.))+min(max(q.x,q.y),0.);}
float tube(float d,float w,float f){float h=max(w*.5,f*.5);return(1.-smoothstep(h-f*.5,h+f*.5,abs(d)))*min(1.,w/(2.*h));}
vec3 above(vec2 q,float b,float px){float f=max(px,1e-4)+b,k=box(q,uHalf),e=hexEdge(q),i=1.-smoothstep(-f*.5,f*.5,k);
  return WHITE*(4.6*tube(e,uTube,f)+.035*exp(-e*12.))*i+VIOLET*(4.2*tube(k,uTube*1.1,f)+.07*exp(-abs(k)*9.));}`;

/** the panel: a soft dome, two creases that converge, a nose that dives, the gap of the wing */
export const PANEL = `
uniform vec2 uRes,uAt;uniform vec3 uCam,uF,uR,uU;uniform vec4 uShape,uCrease,uGap;
vec3 ray(vec2 f){vec2 s=(f-.5*uRes)/uRes.y-uAt;return normalize(uF+uR*s.x+uU*s.y);}
float metal(vec2 p){float y=-uShape.x*p.x*p.x-uShape.y*p.y*p.y,u=abs(p.x)-(uCrease.x-uCrease.y*p.y),w=uCrease.z;
  y-=uShape.z*.5*(u+sqrt(u*u+w*w));y+=.0022*exp(-pow((u+w*1.2)/(w*1.6),2.));float f=max(0.,p.y-uCrease.w);y-=uShape.w*f*f;
  if(uGap.w>0.){float g=p.x-uGap.x-uGap.y*p.y;y-=.0062*exp(-pow(g/.0052,2.));}return y;}
vec3 normal(vec2 p){float s=p.x<0.?-1.:1.,u=abs(p.x)-(uCrease.x-uCrease.y*p.y),w=uCrease.z,l=(u+w*1.2)/(w*1.6),
  du=-uShape.z*.5*(1.+u/sqrt(u*u+w*w))-.0022*exp(-l*l)*2.*l/(w*1.6);
  vec2 g=vec2(-2.*uShape.x*p.x+du*s,-2.*uShape.y*p.y+du*uCrease.y-2.*uShape.w*max(0.,p.y-uCrease.w));
  if(uGap.w>0.){float k=p.x-uGap.x-uGap.y*p.y,e=.0062*exp(-pow(k/.0052,2.))*2.*k/(.0052*.0052);g+=e*vec2(1.,-uGap.y);}
  return normalize(vec3(-g.x,1.,-g.y));}`;

// once per size: how far the panel is behind (or before) the flat plane, on 16 bits
const FIND = `${HEAD}${PANEL}
void main(){vec3 d=ray(gl_FragCoord.xy);if(d.y>-.03){o=vec4(1.);return;}
  float t0=min(-uCam.y/d.y,6.),t=t0;for(int i=0;i<9;i++){vec2 q=uCam.xz+d.xz*t;t=min((metal(q)-uCam.y)/d.y,6.);}
  float e=clamp((t-t0)*.5+.5,0.,1.)*65535.;o=vec4(floor(e/256.)/255.,mod(floor(e),256.)/255.,0.,1.);}`;

// A scratch is a thin arc. Its colour says its direction (doubled angle) and how deep it is. They
// come in sheaves, as a dirty sponge leaves them; drawn four times to repeat without a seam.
export const SCRATCH_V = `#version 300 es
uniform vec4 uS,uL;out vec3 c;out float w,e;
float h(float n){return fract(sin(n*12.9898+3.7)*43758.5453);}
void main(){int k=gl_InstanceID/4,f=gl_InstanceID%4;float j=float(k),g=floor(j/14.),W=uS.x;bool deep=j>=uS.y;
  float x=h(g+.1)*W,y=h(g+.7)*W,R=uL.x+h(g+.3)*h(g+.9)*uL.y,t=h(g+.5)*6.2832,l=min(1.7,(uL.z+h(g+.2)*uL.w)/R),b=50.+h(g+.4)*110.;
  float J=j*1.37;x+=(h(J+.1)-.5)*uS.w;y+=(h(J+.2)-.5)*uS.w;R+=(h(J+.3)-.5)*60.;t+=(h(J+.4)-.5)*uS.z;l*=.25+h(J+.5)*.8;b=min(225.,b*(.4+h(J+.6)*1.1));w=.55+h(J+.7)*.75;
  if(deep){x=h(J+.1)*W;y=h(J+.2)*W;R=500.+h(J+.3)*2400.;t=h(J+.4)*6.2832;l=(90.+h(J+.5)*380.)/R;b=252.;w=1.2+h(J+.6)*.8;}
  float i=float(gl_VertexID/2)/12.,s=float(gl_VertexID%2)*2.-1.,a=t+l*i,m=t+l*.5,q=w*.5+1.;
  vec2 p=vec2(x,y)-R*vec2(cos(m),sin(m))+(R+s*q)*vec2(cos(a),sin(a));
  p+=vec2(f%2,f/2)*W*vec2(x<W*.5?1.:-1.,y<W*.5?1.:-1.);
  float d=2.*(a+1.5707963);c=vec3(.5+.5*cos(d),.5+.5*sin(d),b/255.);e=s*q;gl_Position=vec4(p/W*2.-1.,0.,1.);}`;
export const SCRATCH_F = `#version 300 es
precision highp float;in vec3 c;in float w,e;out vec4 o;void main(){o=vec4(c,clamp(w*.5+.5-abs(e),0.,1.)*min(1.,w));}`;

// one cell of the ceiling, for the many looks the scratches take at it
export const CELL = `${HEAD}${CEILING}
void main(){vec2 q=v*vec2(.8660254,1.5);float e=hexEdge(q);o=vec4(tube(e,.05,.055),tube(e,.05,.12),0.,1.);}`;

// where the hand went: one stroke, soft at its edge, never erased by the next (MAX)
export const TRACE_V = `#version 300 es
in vec2 a;uniform vec4 uL;uniform vec3 uK;out vec2 p;void main(){vec2 d=uL.zw-uL.xy;float l=length(d);vec2 t=l>.01?d/l:vec2(1.,0.),n=vec2(-t.y,t.x);
  float r=uK.z*1.1;p=mix(uL.xy-t*r,uL.zw+t*r,a.x*.5+.5)+n*r*a.y;vec2 q=p/uK.xy*2.-1.;gl_Position=vec4(q.x,-q.y,0.,1.);}`;
export const TRACE_F = `#version 300 es
precision highp float;in vec2 p;uniform vec4 uL;uniform vec3 uK;out vec4 o;
void main(){vec2 e=uL.zw-uL.xy;float d=length(p-uL.xy-e*clamp(dot(p-uL.xy,e)/max(dot(e,e),1e-4),0.,1.))/uK.z;o=vec4(1.-smoothstep(.42,1.,d),0.,0.,1.);}`;

const PICTURE = `${HEAD}${CEILING}${PANEL}
uniform sampler2D tFind,tScratch,tCell,tTrace,tNoise,tDrops;
uniform vec3 uBlack,uTint;uniform vec2 uEnd;uniform vec4 uDull,uClear,uScr,uLamp,uFrom;uniform float uFade,uLampSize,uVeil,uTurn;
#if BANDS
uniform vec4 uBand[BANDS];uniform vec2 uLamps[BANDS];uniform float uAxis,uTape;
#endif
vec4 noise(vec2 p){return texture(tNoise,p/64.);}
float leds(vec2 d,float R,float b){float l=length(d),a=mod(atan(d.y,d.x)+.5235988,1.0471976)-.5235988,e=min(l,length(l*vec2(cos(a),sin(a))-vec2(R*.7,0.)));
  return mix(1.-smoothstep(R*.17,R*.27,e),.62*(1.-smoothstep(R*.45,R*1.55,l)),b);}
void main(){
  vec2 fr=gl_FragCoord.xy;vec3 d=ray(fr);vec4 e=texelFetch(tFind,ivec2(fr),0);
  if(d.y>-.03){o=vec4(uBlack,1.);return;}
  float t=min(-uCam.y/d.y,6.)+((floor(e.r*255.+.5)*256.+floor(e.g*255.+.5))/65535.*2.-1.);
  float far=1.-smoothstep(uEnd.x,uEnd.y,t);if(far<=0.){o=vec4(uBlack,1.);return;}
  vec3 P=uCam+d*t;vec2 p=P.xz;
  // how far the polishing went here, from 0 (as it comes) to 1 (a mirror), and water on it
  float level=0.,water=0.;vec2 at=uLamp.xy;
#if BANDS
  float along=uAxis>1.5?p.x:mix(1.-v.y,v.x,uAxis);for(int i=0;i<BANDS;i++)if(along>=uBand[i].x){level=uBand[i].z;water=uBand[i].w;at=uLamps[i];}
#else
  level=texture(tTrace,v).r;vec2 asp=uRes/max(uRes.x,uRes.y);float wave=1.-smoothstep(uFrom.z-.28,uFrom.z,distance(vec2(v.x,1.-v.y)*asp,uFrom.xy*asp));level=max(level,uFrom.z>0.?wave:0.);
  level=smoothstep(.16,.84,level+(noise(p*vec2(60.,340.)).b-.5)*.34*(1.-abs(2.*level-1.)));
#endif
  float dull=pow(1.-level,1.7)*uVeil;
  vec4 n1=noise(p*210.),n2=noise(p*38.);
  vec3 n=normal(p);vec2 w=(n1.rg-.5)*.0040*mix(.10,1.3,dull)+(n2.rg-.5)*.0052*mix(.75,1.1,dull);n=normalize(n+vec3(w.x,0.,w.y));
  float ct=cos(uTurn),st=sin(uTurn);mat2 turn=mat2(ct,-st,st,ct);
  vec3 h=reflect(d,n);vec2 q=turn*(p+h.xz*((uCeil.w-P.y)/max(h.y,.02)))+uSlide-uCeil.xy;
  float px=min(length(fwidth(q))*.62,.35),near=smoothstep(.02,.34,h.y),fres=.55+.45*pow(1.-max(dot(-d,n),0.),3.);
  vec3 soft=above(q,.115,px),wide=above(q,.42,px);
  // the inspection lamp, a disc on the panel at uLamp.xy
  vec2 dl=at-p;float rl=length(dl);vec3 lamp=vec3(1.,.95,.86)*uLamp.z;
  vec3 c=mix(above(q,0.,px)+above(q,.055,px)*uClear.x+soft*uClear.y+wide*uClear.z,soft*uDull.x+wide*uDull.y+uDull.w*vec3(.95,.97,1.08),dull);
  if(level<.995){
    float g=0.,in_=1.-smoothstep(-.1,.1,box(q,uHalf));vec3 web=vec3(0.);
    for(int k=0;k<LAYERS;k++){vec3 s=texture(tScratch,k==0?p*uScr.x:p.yx*uScr.x*.61+.37).rgb;vec2 D=s.rg*2.-1.;float L=length(D);if(L<.12)continue;D/=L;
      // each finish takes away the scratches it can: the deepest stay the longest
      float f=pow(s.b,uScr.y)*min(1.,L*1.6)*(k==0?1.:.75)*smoothstep(level-.09,level+.09,s.b)*mix(1.,.45,level);if(f<.004)continue;
      vec2 cs=vec2(sqrt(max(0.,.5+.5*D.x)),sqrt(max(0.,.5-.5*D.x))*(D.y<0.?-1.:1.)),di=turn*vec2(-cs.y,cs.x)/vec2(.8660254,1.5),Q=q/vec2(.8660254,1.5);float l=0.;
      if(in_>0.)for(int j=0;j<6;j++){float a=.03+.022*float(j*j+j);vec2 z=di*a;vec2 A=textureLod(tCell,Q+z,0.).rg,B=textureLod(tCell,Q-z,0.).rg;float y=clamp((a-.05)*1.8,0.,1.);l+=(mix(A.r,A.g,y)+mix(B.r,B.g,y))*exp(-a*uScr.z);}
      g+=l*f;
      if(uLamp.z>0.){float along_=dot(dl,cs),ac=abs(dot(dl,vec2(-cs.y,cs.x)));web+=lamp*f*exp(-along_*along_/(uLampSize*uLampSize*2.2))*(3.2*exp(-ac*13.)+.55*exp(-ac*4.));}}
    c+=WHITE*g*in_*uDull.z+web;
  }
  c*=near*fres;
  if(uLamp.z>0.){float k=mix(1.,.35,dull);c+=lamp*(4.4*k*leds(dl,uLampSize,smoothstep(0.,.55,dull))+.5*exp(-rl*rl/(uLampSize*uLampSize*.9))+dull*(.09*exp(-rl*16.)+.012*exp(-rl*4.))+.04*exp(-rl*34.));}
  c+=uTint*(.35+.9*wide*near)*mix(1.,1.25,dull);
  c+=dull*WHITE*pow(noise(p*900.).b,16.)*.10*(.15+wide);
  // drops of water: the paint seen through them, darker; a small window of light on the side of the ceiling,
  // the light they gather on the other side, their shadow on the paint. (Longer than wide: a drop stands up.)
  float wet=water*(1.-smoothstep(uEnd.x*.5,uEnd.x*.74,t));
  if(wet>.08){for(int k=0;k<2;k++){vec2 u=k==0?p*vec2(7.2,5.2)+.31:p*vec2(3.1,2.25);float some=k==0?wet*.42:wet;
    vec4 a=texture(tDrops,u);float under_=textureLod(tDrops,u-vec2(.002,.010),1.5).a*step(textureLod(tDrops,u-vec2(.002,.010),0.).b,some);
    c*=1.-.6*under_;float cover=smoothstep(.35,.65,a.a)*step(a.b,some);if(cover<.01)continue;
    vec2 g=a.xy*2.-1.;float l=min(length(g),1.),shine=.16+2.1*wide.g*near+uLamp.z*exp(-rl*7.)*.6;
    vec3 w=above(q-turn*g*.22,.10,.05)*near*.26+vec3(.004,.0045,.006);
    w+=WHITE*shine*(1.5*smoothstep(.30,.10,length((g-vec2(-.20,-.50))*vec2(1.,1.5)))+.55*smoothstep(.30,1.,dot(g,vec2(.34,.94)))*smoothstep(1.02,.84,l));
    w*=1.-.8*smoothstep(.70,.98,l)*(1.-smoothstep(-.2,.7,g.y));c=mix(c,w,cover);}}
  if(uGap.w>0.)c*=smoothstep(.0018,.0034,abs(p.x-uGap.x-uGap.y*p.y));
#if BANDS
  if(uTape>0.){float e=9.;for(int i=1;i<BANDS;i++)e=min(e,abs(p.x-uBand[i].x));float a=fwidth(p.x)*.8;
    float crepe=.84+.22*noise(vec2(p.x*220.,p.y*900.)).r+.10*noise(p*vec2(90.,260.)).g;c*=1.-.55*(1.-smoothstep(uTape,uTape+.011,e));
    c=mix(c,vec3(.74,.50,.17)*((.10+.80*wide+.30*soft)*near+.012)*crepe,1.-smoothstep(uTape-a,uTape+a,e));}
#endif
  c*=far*uFade;c=pow(1.-exp(-c*1.5),vec3(1./2.2));vec2 z=(v-.5)*vec2(.9,.75);c*=clamp(1.-dot(z,z)*1.05,0.,1.);
  c+=(noise(fr*.754877666+.5).a-.5)*.012;o=vec4(max(c,uBlack),1.);}`;

const sub = (a, b) => a.map((x, i) => x - b[i]);
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const unit = (a) => {
  const l = Math.hypot(...a);
  return a.map((x) => x / l);
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** the hood seen from the driver's side, for a phone held upright */
export const HOOD = {
  uCam: [-0.55, 0.62, 0.95], target: [0.02, 0, -0.05], focal: 1, roll: 0.25, uAt: [0, 0],
  uShape: [0.16, 0.07, 0.17, 1.5], uCrease: [0.3, 0.13, 0.01, 0.4], uGap: [-0.36, 0.06, 0, 1],
  uCeil: [0.1, -0.9, 0, 1], uHalf: [1.55, 2.7], uTube: 0.032, uEnd: [2, 3.2],
  uBlack: [0.0275, 0.0314, 0.0392], uTint: [0.0022, 0.0025, 0.0034],
  uDull: [0.12, 0.05, 0.95, 0.005], uClear: [0.07, 0.018, 0.006, 0], uScr: [1.15, 1.3, 3, 0],
  uLamp: [0, 0, 0, 0], uLampSize: 0.02, uVeil: 1, uTurn: 0,
};

/** scratches (count of sheaves, spread, shape of the arcs) */
const WEAR = { sheaves: 760, deep: 46, turn: 1.5, spread: 230, arcs: [900, 3200, 60, 210] };

function drops(size) {
  // place in the drop (r, g), its order (b: how much water it takes to be there), inside (a)
  const px = new Uint8Array(size * size * 4).fill(128);
  for (let i = 3; i < px.length; i += 4) px[i] = 0;
  let s = 5;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const placed = [];
  const put = (x, y, R, order) => {
    const away = (o) => {
      const dx = Math.abs(o.x - x);
      const dy = Math.abs(o.y - y);
      return Math.hypot(Math.min(dx, size - dx), Math.min(dy, size - dy)) > (o.R + R) * 1.16 + 1;
    };
    if (!placed.every(away)) return;
    placed.push({ x, y, R });
    const a = r() * 6.28;
    const e = 0.03 + r() * 0.05;
    for (let j = -Math.ceil(R * 1.2); j <= R * 1.2; j++)
      for (let k = -Math.ceil(R * 1.2); k <= R * 1.2; k++) {
        const at = Math.atan2(j, k);
        const l = Math.hypot(j, k) / (R * (1 + e * Math.sin(2 * at + a) + 0.025 * Math.sin(3 * at + a * 3)));
        const o = ((Math.round(y + j + size) % size) * size + (Math.round(x + k + size) % size)) * 4;
        const inside = Math.min(1, Math.max(0, (1 - l) * R + 0.5)); // a soft edge, half a dot wide
        if (inside <= px[o + 3] / 255) continue;
        px[o] = 127.5 + (127.5 * Math.max(-1, Math.min(1, k / R)));
        px[o + 1] = 127.5 + (127.5 * Math.max(-1, Math.min(1, j / R)));
        px[o + 2] = order;
        px[o + 3] = inside * 255;
      }
  };
  for (let i = 0; i < 26; i++) put(r() * size, r() * size, size * (0.026 + r() * 0.02), 20 + r() * 180);
  for (let i = 0; i < 170; i++) put(r() * size, r() * size, size * (0.011 + r() * 0.013), 20 + r() * 180);
  for (let i = 0; i < 900; i++) put(r() * size, r() * size, size * (0.0045 + r() * r() * 0.006), 20 + r() * 180);
  return px;
}

let shop;
/**
 * The lacquer, compiled once per page. null without a graphics card. `layers`: how many times the
 * scratches are looked at (one is enough on a phone).
 */
export async function lacquer({ software = false, layers = 2, scratch = 1536, wear = WEAR } = {}) {
  const kit = graphics({ software });
  if (!kit) return null;
  if (shop) return shop;
  const { gl } = kit;
  const T = { find: 0, scratch: 1, cell: 2, trace: 3, noise: 4, drops: 5 };
  const pictures = new Map();
  let made;
  const make = async () => {
    const lines = kit.program(SCRATCH_V, SCRATCH_F);
    const cell = kit.program(FLAT, CELL);
    const find = kit.program(FLAT, FIND);
    const stroke = kit.program(TRACE_V, TRACE_F);
    if (!(await kit.ready(lines, cell, find, stroke))) return null;
    const tScratch = kit.texture(scratch, scratch, { repeat: true, mip: true });
    const f = kit.into(tScratch, scratch, scratch, () => {
      gl.clearColor(0.5, 0.5, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      lines.set({ uS: [scratch, wear.sheaves * 14, wear.turn, wear.spread], uL: wear.arcs });
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 26, (wear.sheaves * 14 + wear.deep) * 4);
      gl.disable(gl.BLEND);
    });
    gl.deleteFramebuffer(f);
    gl.bindTexture(gl.TEXTURE_2D, tScratch);
    gl.generateMipmap(gl.TEXTURE_2D);
    const tCell = kit.texture(128, 224, { repeat: true });
    gl.deleteFramebuffer(kit.into(tCell, 128, 224, () => (cell.set({ uHalf: [9, 9], uTube: 0.05 }), kit.quad())));
    const grain = new Uint8Array(64 * 64 * 4);
    let s = 11;
    for (let i = 0; i < grain.length; i++) grain[i] = ((s = (s * 16807) % 2147483647) >> 8) & 255;
    return { find, stroke, tScratch, tCell, tNoise: kit.texture(64, 64, { data: grain, repeat: true }), tDrops: null };
  };
  const picture = async (bands) => {
    if (!pictures.has(bands)) pictures.set(bands, kit.program(FLAT, PICTURE.replace(/BANDS/g, bands).replace(/LAYERS/g, layers)));
    const p = pictures.get(bands);
    return (await kit.ready(p)) ? p : null;
  };
  made = await make();
  if (!made) return null;
  const panels = new Set();
  kit.on('lost', () => (made = null));
  kit.on('restored', async () => {
    pictures.clear();
    made = await make();
    for (const p of panels) await p.again();
  });

  shop = {
    kit,
    /** a panel drawn in `canvas`. `bands`: 0 for one panel polished by the hand, else how many */
    async panel(canvas, look = {}, { bands = 0 } = {}) {
      const ctx = canvas.getContext('2d', { alpha: false });
      let picture_ = await picture(bands);
      if (!picture_) return null;
      let set = {};
      let frames = new Map(); // one hidden picture of the shape per size
      const TW = 256;
      const TH = 512;
      let trace;
      let frame;
      const strokes = [];
      const blank = () => {
        trace = kit.texture(TW, TH);
        frame = kit.into(trace, TW, TH, () => (gl.clearColor(0, 0, 0, 1), gl.clear(gl.COLOR_BUFFER_BIT)));
      };
      blank();
      const paint = ([x0, y0, x1, y1, r, W, H]) =>
        kit.into(
          trace,
          TW,
          TH,
          () => {
            gl.enable(gl.BLEND);
            gl.blendEquation(gl.MAX);
            made.stroke.set({ uL: [x0, y0, x1, y1], uK: [W, H, r] });
            kit.quad();
            gl.blendEquation(gl.FUNC_ADD);
            gl.disable(gl.BLEND);
          },
          frame
        );
      const shape = (w, h) => {
        const key = `${w} ${h}`;
        if (!frames.has(key)) {
          if (frames.size > 3) {
            const [old, t] = frames.entries().next().value;
            gl.deleteTexture(t);
            frames.delete(old);
          }
          const t = kit.texture(w, h, { near: true });
          gl.deleteFramebuffer(kit.into(t, w, h, () => (made.find.set({ ...set, uRes: [w, h] }), kit.quad())));
          frames.set(key, t);
        }
        return frames.get(key);
      };
      const panel = {
        /** the panel, its camera, its light */
        look(o) {
          const l = { ...HOOD, ...set, ...o };
          const f = unit(sub(l.target, l.uCam));
          const r = unit(cross(f, [0, 1, 0]));
          const u = cross(r, f);
          const c = Math.cos(l.roll);
          const n = Math.sin(l.roll);
          set = { ...l, uF: f.map((x) => x * l.focal), uR: r.map((x, i) => x * c - u[i] * n), uU: u.map((x, i) => x * c + r[i] * n) };
          for (const t of frames.values()) gl.deleteTexture(t);
          frames.clear();
          return panel;
        },
        /** the point of the panel under a point of the frame (0…1, from the top left) */
        under(x, y, W, H) {
          const s = [((x - 0.5) * W) / H - set.uAt[0], 0.5 - y - set.uAt[1]];
          const d = unit(set.uF.map((v, i) => v + set.uR[i] * s[0] + set.uU[i] * s[1]));
          if (d[1] > -0.03) return null;
          const [a, b, c, e] = set.uShape;
          const [ca, cb, cw, cn] = set.uCrease;
          let t = Math.min(-set.uCam[1] / d[1], 6);
          let p;
          for (let i = 0; i < 9; i++) {
            p = [set.uCam[0] + d[0] * t, set.uCam[2] + d[2] * t];
            const u = Math.abs(p[0]) - (ca - cb * p[1]);
            const f = Math.max(0, p[1] - cn);
            const m = -a * p[0] * p[0] - b * p[1] * p[1] - c * 0.5 * (u + Math.sqrt(u * u + cw * cw)) - e * f * f;
            t = Math.min((m - set.uCam[1]) / d[1], 6);
          }
          return p;
        },
        /** the hand goes from one point to the next, in points of a frame W × H; r: half its width */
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
        draw(w, h, { bands: list, lamps, axis = 0, ...o } = {}) {
          if (!made || !picture_ || !kit.alive) return false;
          if (list?.some((b) => b[3] > 0)) made.tDrops ||= kit.texture(512, 512, { data: drops(512), repeat: true, mip: true });
          const find = shape(w, h);
          kit.show(ctx, w, h, () => {
            picture_.set({
              ...set, uRes: [w, h], uSlide: [0, 0], uFade: 1, uFrom: [0.5, 0.5, 0, 0], uTape: 0, ...o,
              tFind: { t: find, u: T.find }, tScratch: { t: made.tScratch, u: T.scratch }, tCell: { t: made.tCell, u: T.cell },
              tTrace: { t: trace, u: T.trace }, tNoise: { t: made.tNoise, u: T.noise }, tDrops: { t: made.tDrops || made.tNoise, u: T.drops },
              ...(list ? { uBand: { each: 4, all: list.flat() }, uLamps: { each: 2, all: (lamps || list.map(() => [9, 9])).flat() }, uAxis: axis } : {}),
            });
            kit.quad();
          });
          return true;
        },
        async again() {
          frames = new Map();
          picture_ = await picture(bands);
          blank();
          strokes.forEach(paint);
          panel.onagain?.();
        },
        free() {
          panels.delete(panel);
          if (!kit.alive) return;
          for (const t of frames.values()) gl.deleteTexture(t);
          gl.deleteTexture(trace);
          gl.deleteFramebuffer(frame);
        },
      };
      panels.add(panel);
      return panel.look(look);
    },
  };
  return shop;
}
