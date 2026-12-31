/**
 * What the shaders of the drawn scenes share: a full picture, and the hexagon ceiling of the workshop.
 * Apart from vernis.js, so that a page with a film does not download the whole lacquer.
 */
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
