/**
 * Home page, last screen: the ceiling of the workshop comes in fully lit, seen from afar. Its tubes
 * go out one after the other as they climb the screen, while the camera comes closer to the one
 * hexagon that stays, around the phone number. A hand that passes over a dead tube wakes it for a
 * moment. A picture is drawn only when a tube or the camera changes: nothing runs once it is night.
 *
 * It also writes when the workshop opens next (ouverture.js), even where nothing is drawn.
 */
import { graphics } from './gl.js';
import { clamp, followHand, onDemand } from './stage.js';
import { openingText } from './ouverture.js';
import { FLAT, TILT, onScreen } from './plafond.js';

/** the tubes are found by the middle of each: column x / (√3 / 4), row y / (3 / 4) */
const [COLS, ROWS] = [64, 32];
const [DX, DY] = [Math.sqrt(3) / 4, 0.75];

const PICTURE = `#version 300 es
precision highp float;uniform vec2 uRes;uniform vec4 uHex;uniform sampler2D uTubes;out vec4 o;
const float H=.8660254,W=.029;
float far(vec2 p,vec2 a,vec2 b){vec2 e=b-a;return length(p-a-e*clamp(dot(p-a,e),0.,1.));}
float on(vec2 m){return texelFetch(uTubes,ivec2(round(m/vec2(.5*H,.75)))+ivec2(${COLS / 2},${ROWS / 2}),0).r;}
float body(float d,float px){float x=min(1.,d/W);return(1.-smoothstep(W-px,W+px,d))*(2.+1.4*sqrt(1.-x*x));}
float glow(float d){float k=max(0.,1.-d*1.05);return(.0125/(d*d+.024)+1.7*exp(-d*13.))*k*k;}
void main(){vec2 s=(gl_FragCoord.xy-uHex.xy)/uHex.z*1.7320508;float y=s.y/(${FLAT}+${TILT}*s.y);vec2 p=vec2(s.x*(1.-${TILT}*y),y);
  vec2 g=vec2(2.*H,3.),a=round(p/g)*g,b=(floor(p/g)+.5)*g,c=dot(p-a,p-a)<dot(p-b,p-b)?a:b,q=p-c,u=vec2(H,-.5);
  float px=1.7320508/uHex.z,near=9.,lit=0.,light=0.;
  for(int i=0;i<6;i++){vec2 v=vec2(u.x*.5-u.y*H,u.x*H+u.y*.5);
    float d=far(q,u,v),e=far(q,v,2.*v),l=on(c+.5*(u+v)),m=on(c+1.5*v);
    light+=l*glow(d)+m*glow(e);lit=max(lit,max(l*l*body(d,px),m*m*body(e,px)));near=min(near,min(d,e));u=v;}
  float r=length(p),dim=smoothstep(4.4,.9,r),x=min(1.,near/W),side=sqrt(1.-x*x);
  vec3 white=vec3(1.,.985,.955),col=vec3(.0021,.0024,.0032)*dim+white*light*.021;
  vec3 tube=vec3(.0052,.0058,.0074)*(.35+.65*side)*dim+white*light*(.016*side+.075*pow(side,12.));
  col=mix(col,tube,1.-smoothstep(W-px,W+px,near))+white*lit*(r<1.05?uHex.w:1.);
  col*=smoothstep(0.,1.,(uRes.y-gl_FragCoord.y)/uHex.z*2.6)*smoothstep(0.,1.,gl_FragCoord.y/uHex.z*4.);
  col=pow(1.-exp(-col*1.55),vec3(1./2.2));
  o=vec4(max(col,vec3(.0275,.0314,.0392))+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.011,1.);}`;

/** how bright a tube is, `t` seconds after it was told to go out: it blinks once, then its glass fades */
const fading = (t) => (t < 0 ? 1 : t < 0.06 ? 0.3 : t < 0.12 ? 0.85 : 0.42 * Math.exp(-(t - 0.12) / 0.13));
/** how much smaller the ceiling is when it comes in */
const AFAR = 0.3;

export async function start(sec, { software = false, calm = false } = {}) {
  const says = sec.querySelector('.fin__ouvre');
  const closed = JSON.parse(document.body.dataset.closures || '{}').list;
  says.textContent = openingText(JSON.parse(sec.dataset.heures), closed) || says.textContent;
  if (calm) return;

  const kit = graphics({ software });
  if (!kit) throw new Error('no graphics card');
  const { gl } = kit;
  const picture = kit.program('#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}', PICTURE);
  await kit.ready(picture);
  const levels = new Uint8Array(COLS * ROWS * 4).fill(255);
  const memory = kit.texture(COLS, ROWS, { data: levels, near: true });
  const hex = sec.querySelector('.fin__hex');
  const tel = sec.querySelector('.fin__tel');
  const canvas = sec.querySelector('canvas');
  const ctx = canvas.getContext('2d', { alpha: false });

  // every tube but the six that stay, by its middle. `out`: when it is told to go out (0: not yet)
  const tubes = [];
  for (let r = -ROWS / 2; r < ROWS / 2; r++)
    for (let c = -COLS / 2; c < COLS / 2; c++) {
      if (r % 2 ? !(c % 2) : c % 2 || !((c + r) % 4)) continue;
      const [x, y] = [c * DX, r * DY];
      if (Math.hypot(x, y) > 0.9) tubes.push({ at: onScreen(x, y), far: Math.hypot(x, y), cell: ((r + ROWS / 2) * COLS + c + COLS / 2) * 4, out: 0, chance: Math.random() });
    }

  let place; // the middle of the hexagon in the section and its width, in the page
  let zoom = AFAR;
  let night = 0; // when the last tubes were told to go out
  let hot = 0; // the number under the hand
  let last = 0;
  let drawn = '';
  const measure = () => {
    const [a, b] = [hex, sec].map((el) => el.getBoundingClientRect());
    place = { x: a.left - b.left + a.width / 2, y: a.top - b.top + a.height * 0.55, w: a.width / 1.0526 };
  };
  const hand = followHand(
    (x0, y0, x1, y1) => {
      if (!night) return;
      const box = sec.getBoundingClientRect();
      const [x, y] = [(x1 - box.left - place.x) / place.w, (box.top + place.y - y1) / place.w];
      for (const t of tubes) if (Math.hypot(t.at[0] - x, t.at[1] - y) < 0.2) t.out = performance.now() + 260;
    },
    () => view.wake()
  );
  const view = onDemand(
    sec,
    canvas,
    ({ w, h, now }) => {
      const top = sec.getBoundingClientRect().top;
      const down = hand.follow();
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      // the camera follows the page, then finishes by itself
      if (!night && top < innerHeight * 0.26) {
        night = now;
        dispatchEvent(new CustomEvent('sc37:scene', { detail: 'fin' }));
      }
      const aim = night ? 1 : AFAR + 0.34 * clamp(0.95 - top / innerHeight) ** 1.5;
      zoom += (aim - zoom) * (1 - Math.exp(-dt / (night ? 0.34 : 0.14)));
      if (Math.abs(aim - zoom) < 0.0006) zoom = aim;
      sec.classList.toggle('is-nuit', !!night);
      const near = place.w * zoom;
      let moving = zoom !== aim;
      let changed = false;
      for (const t of tubes) {
        if (!t.out) {
          if (night) t.out = now + 40 + 1000 * clamp(1.1 - t.far / 8) * (0.45 + 0.55 * t.chance);
          else if (top + place.y - t.at[1] * near < innerHeight * (0.22 + 0.4 * t.chance)) t.out = now + 160 * t.chance;
        }
        const f = t.out ? fading((now - t.out) / 1000) : 1;
        const level = f > 0.004 ? Math.ceil(255 * f) : 0;
        if (level && t.out) moving = true;
        if (levels[t.cell] !== level) {
          levels[t.cell] = level;
          changed = true;
        }
      }
      const want = tel.matches(':hover, :focus-visible') ? 1 : 0;
      hot += (want - hot) * 0.2;
      if (Math.abs(want - hot) < 0.01) hot = want;
      moving ||= hot !== want;
      last = moving ? now : 0;
      const state = [w, h, hot, zoom].join();
      if (changed || state !== drawn) {
        drawn = state;
        const k = w / view.w;
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, memory);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, COLS, ROWS, gl.RGBA, gl.UNSIGNED_BYTE, levels);
        kit.show(ctx, w, h, () => {
          picture.set({ uRes: [w, h], uHex: [place.x * k, h - place.y * k, near * k, 1 + hot * 0.6], uTubes: { t: memory, u: 0 } });
          kit.quad();
        });
      }
      return down || moving;
    },
    { patient: software, sharp: 1.7e6, giveUp: () => still() }
  );
  const still = () => {
    hand.stop();
    removeEventListener('scroll', view.wake);
    sec.classList.add('is-tired');
  };
  kit.on('lost', () => (view.stop(), still()));
  measure();
  new ResizeObserver(() => (measure(), view.wake())).observe(sec);
  addEventListener('scroll', view.wake, { passive: true });
  sec.classList.add('is-live');
  view.wake();
}
