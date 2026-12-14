/**
 * New Year (content/themes.js, look « nouvel-an »): a few small gold fireworks over the top of the
 * page for about six seconds when a visitor arrives, then nothing more for the rest of the visit.
 * Drawn on one canvas in `.saison-fx` (fixed, under the header, never in the way: pointer-events
 * none), which is removed once the last spark is out.
 *
 * Light on purpose, like the Christmas snow (src/js/snow.js): started once the page has loaded and
 * is idle, never before its main picture; fewer sparks on a phone; paused while the tab is hidden;
 * nothing at all for the visitors who asked their device to reduce motion. Colours: the site's
 * gold, champagne and white, so the site keeps its black and gold character.
 */

const KEY = 'sc37-feux';
const COLOURS = ['#e9cd82', '#f6e3a6', '#fff6e2', '#d4a943', '#ffffff'];

export function startFireworks() {
  const host = document.querySelector('.saison-fx');
  if (!host || host.dataset.fx || document.documentElement.dataset.saison !== 'nouvel-an') return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // once a visit (the first page seen); ?feux=1 shows them again (preview)
  const again = /[?&]feux=1\b/.test(location.search);
  try {
    if (!again && sessionStorage.getItem(KEY)) return;
    sessionStorage.setItem(KEY, '1');
  } catch {}
  host.dataset.fx = '1';
  const go = () => {
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    const canvas = document.createElement('canvas');
    canvas.className = 'saison-fx__feux';
    host.append(canvas);
    const g = canvas.getContext('2d');
    const W = innerWidth;
    const H = innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    const phone = W < 760;
    const rnd = (a, b) => a + Math.random() * (b - a);
    // the bursts: when (s), where (share of the width, height), how big; a rocket rises to each
    const BURSTS = phone ? 4 : 6;
    const plan = Array.from({ length: BURSTS }, (_, i) => ({
      at: 0.25 + i * 0.75 + rnd(-0.12, 0.12),
      x: W * (0.15 + ((i * 0.37 + 0.11) % 0.7)),
      y: H * rnd(0.16, 0.36),
      r: (phone ? 80 : 130) * rnd(0.85, 1.15),
      colour: COLOURS[i % COLOURS.length],
      done: false,
    }));
    const rockets = [];
    const sparks = [];
    const burst = (b) => {
      const n = phone ? 44 : 70;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + rnd(-0.05, 0.05);
        // the air (drag 2.2 a second, below) stops a spark after about v / 2.2: the burst opens to r
        const v = b.r * 2.2 * rnd(0.8, 1.05);
        sparks.push({ x: b.x, y: b.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(1.1, 1.6), age: 0, colour: Math.random() < 0.25 ? '#ffffff' : b.colour, size: rnd(1.2, 2.2) });
      }
    };
    let t0 = performance.now();
    let clock = 0;
    let raf = 0;
    const frame = (t) => {
      const dt = Math.min(0.05, (t - t0) / 1000);
      t0 = t;
      clock += dt;
      for (const b of plan)
        if (!b.done && clock >= b.at) {
          b.done = true;
          rockets.push({ x: b.x + rnd(-20, 20), y: H + 10, b, speed: (H + 10 - b.y) / 0.55 });
        }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      // a short trail: the last frame fades instead of being wiped
      g.globalCompositeOperation = 'destination-out';
      g.fillStyle = 'rgba(0, 0, 0, 0.28)';
      g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'lighter';
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.y -= r.speed * dt;
        r.x += (r.b.x - r.x) * Math.min(1, dt * 4);
        g.globalAlpha = 0.8;
        g.fillStyle = '#f6e3a6';
        g.beginPath();
        g.arc(r.x, r.y, 1.6, 0, Math.PI * 2);
        g.fill();
        if (r.y <= r.b.y) {
          rockets.splice(i, 1);
          burst(r.b);
        }
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.age += dt;
        if (s.age >= s.life) {
          sparks.splice(i, 1);
          continue;
        }
        // air slows them down, gravity pulls them
        const drag = Math.exp(-2.2 * dt);
        s.vx *= drag;
        s.vy = s.vy * drag + 60 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        const k = 1 - s.age / s.life;
        g.globalAlpha = k * (0.75 + 0.25 * Math.sin(s.age * 40 + i));
        g.fillStyle = s.colour;
        g.beginPath();
        g.arc(s.x, s.y, s.size * (0.6 + 0.4 * k), 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 1;
      if (plan.every((b) => b.done) && !rockets.length && !sparks.length) {
        canvas.classList.add('is-out');
        setTimeout(() => canvas.remove(), 700);
        return;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    // a hidden tab draws nothing (and picks up where it was)
    document.addEventListener('visibilitychange', () => {
      cancelAnimationFrame(raf);
      if (!document.hidden && canvas.isConnected) {
        t0 = performance.now();
        raf = requestAnimationFrame(frame);
      }
    });
  };
  const idle = () => ('requestIdleCallback' in window ? requestIdleCallback(go, { timeout: 2500 }) : setTimeout(go, 600));
  if (document.readyState === 'complete') idle();
  else addEventListener('load', idle, { once: true });
}
