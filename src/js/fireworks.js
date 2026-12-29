/**
 * New Year (content/themes.js, look « nouvel-an »), on one canvas in `.saison-fx` (fixed, under the
 * header, never in the way: pointer-events none):
 *   - a fireworks show of about ten seconds when a visitor arrives (once a visit; ?feux=1 shows it
 *     again): gold, rose, violet, cyan, emerald; open bursts, rings, gold willows that fall slowly,
 *     and crackling ones that end in white glitter;
 *   - then now and then (every 14 to 26 s) one or two bursts, only while the top of the page is on
 *     screen: nothing over the text being read further down;
 *   - light confetti falling all the time, like the Christmas snow (src/js/snow.js).
 *
 * Light on purpose, like the snow: started once the page has loaded and is idle, never before its
 * main picture; fewer sparks and confetti on a phone; paused while the tab is hidden; nothing at all
 * for the visitors who asked their device to reduce motion (the CSS hides the layer for them too).
 */

const KEY = 'sc37-feux';
const GOLD = ['#f6e3a6', '#e9cd82', '#d4a943', '#fff3d1'];
const FESTIVE = ['#ff5f8f', '#b26bff', '#4fd1ff', '#3ee6a0', '#ff9f43'];
const CONFETTI = ['#e9cd82', '#f6e3a6', '#ff5f8f', '#b26bff', '#4fd1ff', '#3ee6a0', '#ffffff'];

export function startFireworks() {
  const host = document.querySelector('.saison-fx');
  if (!host || host.dataset.fx || document.documentElement.dataset.saison !== 'nouvel-an') return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  host.dataset.fx = '1';
  // the show: once a visit (the first page seen); ?feux=1 shows it again (preview)
  let show = /[?&]feux=1\b/.test(location.search);
  try {
    if (!sessionStorage.getItem(KEY)) show = true;
    sessionStorage.setItem(KEY, '1');
  } catch {}
  const go = () => {
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    const canvas = document.createElement('canvas');
    canvas.className = 'saison-fx__feux';
    host.append(canvas);
    const g = canvas.getContext('2d');
    const rnd = (a, b) => a + Math.random() * (b - a);
    const any = (list) => list[Math.floor(Math.random() * list.length)];
    let W = 0;
    let H = 0;
    let phone = false;
    let confetti = [];
    const piece = (y) => ({ x: rnd(0, W), y: y ?? rnd(-H, 0), w: rnd(5, 9), h: rnd(3, 5), c: any(CONFETTI), vy: rnd(28, 55), sway: rnd(10, 30), ph: rnd(0, 6.3), fq: rnd(0.4, 1.1), rot: rnd(0, 6.3), spin: rnd(-2.5, 2.5), flip: rnd(0, 6.3), fs: rnd(3, 7), a: rnd(0.55, 0.9) });
    const resize = () => {
      W = innerWidth;
      H = innerHeight;
      phone = W < 760;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      // how many confetti: by the screen's area, fewer on a phone (about a third of the snow)
      const n = Math.round(Math.min(55, Math.max(16, (W * H) / (phone ? 24000 : 26000))));
      if (confetti.length > n) confetti.length = n;
      while (confetti.length < n) confetti.push(piece(rnd(0, H)));
    };
    resize();

    // ---- fireworks
    /** a soft round glow of one colour, drawn once into a small sprite (cheaper than a shadow) */
    const glows = new Map();
    const glow = (c) => {
      if (!glows.has(c)) {
        const size = 32;
        const sp = document.createElement('canvas');
        sp.width = sp.height = size;
        const x = sp.getContext('2d');
        const grad = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.2, c);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        x.fillStyle = grad;
        x.fillRect(0, 0, size, size);
        glows.set(c, sp);
      }
      return glows.get(c);
    };
    const rockets = [];
    const sparks = [];
    const flashes = [];
    const queue = [];
    /** a burst at (x, y): its kind and colour drawn by chance, gold one time in three */
    const burst = (x, y) => {
      const kind = any(['peony', 'peony', 'ring', 'willow', 'crackle']);
      const main = kind === 'willow' || Math.random() < 0.3 ? any(GOLD) : any(FESTIVE);
      const second = Math.random() < 0.4 ? any(FESTIVE) : null;
      const r = (phone ? 95 : 150) * rnd(0.85, 1.15);
      const n = Math.round((phone ? 48 : 80) * (kind === 'ring' ? 0.7 : 1));
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + (kind === 'ring' ? 0 : rnd(-0.06, 0.06));
        // the air (drag below) stops a spark after about v / drag: the burst opens to r
        const drag = kind === 'willow' ? 1.6 : 2.2;
        const v = r * drag * (kind === 'ring' ? 1 : rnd(0.7, 1.05));
        sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag, grav: kind === 'willow' ? 34 : 60, life: kind === 'willow' ? rnd(2.2, 2.9) : rnd(1.1, 1.7), age: 0, c: second && k % 2 ? second : Math.random() < 0.18 ? '#ffffff' : main, w: rnd(2, 3), crackle: kind === 'crackle' });
      }
      flashes.push({ x, y, c: main, age: 0 });
    };
    /** a rocket rising from the bottom to (x, y), where it bursts */
    const launch = (x, y) => rockets.push({ x: x + rnd(-30, 30), y: H + 10, tx: x, ty: y, speed: (H + 10 - y) / rnd(0.5, 0.75) });
    const spot = () => [W * rnd(0.12, 0.88), H * rnd(0.14, 0.4)];
    let clock = 0;
    if (show) {
      // the show: about ten seconds, now and then two bursts together, and a final of three
      const n = phone ? 9 : 14;
      for (let i = 0; i < n; i++) {
        queue.push(0.2 + i * 0.68 + rnd(-0.12, 0.12));
        if (i % 4 === 2) queue.push(0.35 + i * 0.68);
      }
      const end = queue[queue.length - 1];
      queue.push(end + 0.15, end + 0.3);
      queue.sort((a, b) => a - b);
    }
    let encore = clock + (show ? 14 : 3) + rnd(0, 8);

    let t0 = performance.now();
    let raf = 0;
    const frame = (t) => {
      // on a phone, the confetti alone: thirty pictures a second are plenty (the bursts keep them all)
      if (phone && t - t0 < 30 && !sparks.length && !rockets.length && !flashes.length) {
        raf = requestAnimationFrame(frame);
        return;
      }
      const dt = Math.min(0.05, (t - t0) / 1000);
      t0 = t;
      clock += dt;
      while (queue.length && clock >= queue[0]) {
        queue.shift();
        launch(...spot());
      }
      // now and then, only near the top of the page
      if (clock >= encore) {
        encore = clock + rnd(14, 26);
        if (scrollY < H * 0.6) {
          launch(...spot());
          if (Math.random() < 0.5) queue.push(clock + rnd(0.3, 0.7)), queue.sort((a, b) => a - b);
        }
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      // confetti
      g.globalCompositeOperation = 'source-over';
      for (const p of confetti) {
        p.y += p.vy * dt;
        p.ph += p.fq * dt;
        p.rot += p.spin * dt;
        p.flip += p.fs * dt;
        if (p.y - 10 > H) Object.assign(p, piece(-10 - rnd(0, 40)));
        const c = Math.cos(p.rot);
        const s = Math.sin(p.rot);
        // turning over: the piece narrows and widens as it falls
        const f = Math.cos(p.flip);
        g.setTransform(dpr * c, dpr * s, -dpr * s * f, dpr * c * f, dpr * (p.x + Math.sin(p.ph) * p.sway), dpr * p.y);
        g.globalAlpha = p.a * (0.55 + 0.45 * Math.abs(f));
        g.fillStyle = p.c;
        g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.globalCompositeOperation = 'lighter';
      // the light of each burst, a short glow
      for (let i = flashes.length - 1; i >= 0; i--) {
        const f = flashes[i];
        f.age += dt;
        if (f.age > 0.35) {
          flashes.splice(i, 1);
          continue;
        }
        const k = 1 - f.age / 0.35;
        const rad = (phone ? 70 : 110) * (0.6 + f.age);
        const grad = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, rad);
        grad.addColorStop(0, f.c);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        g.globalAlpha = 0.28 * k;
        g.fillStyle = grad;
        g.fillRect(f.x - rad, f.y - rad, rad * 2, rad * 2);
      }
      // rockets: a small gold head and its tail
      g.lineCap = 'round';
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.y -= r.speed * dt;
        r.x += (r.tx - r.x) * Math.min(1, dt * 4);
        g.globalAlpha = 0.85;
        g.strokeStyle = '#f6e3a6';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(r.x, r.y + 14);
        g.lineTo(r.x, r.y);
        g.stroke();
        if (r.y <= r.ty) {
          rockets.splice(i, 1);
          burst(r.x, r.ty);
        }
      }
      // sparks: drawn as short streaks along their way
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.age += dt;
        if (s.age >= s.life) {
          sparks.splice(i, 1);
          // a crackling burst ends in white glitter
          if (s.crackle && Math.random() < 0.5) for (let k = 0; k < 2; k++) sparks.push({ x: s.x, y: s.y, vx: rnd(-40, 40), vy: rnd(-40, 40), drag: 3, grav: 20, life: rnd(0.2, 0.4), age: 0, c: '#ffffff', w: 1.2, crackle: false });
          continue;
        }
        const drag = Math.exp(-s.drag * dt);
        s.vx *= drag;
        s.vy = s.vy * drag + s.grav * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        const k = 1 - s.age / s.life;
        const a = k * (0.75 + 0.25 * Math.sin(s.age * 38 + i));
        g.globalAlpha = a * 0.9;
        g.strokeStyle = s.c;
        g.lineWidth = s.w * (0.45 + 0.55 * k);
        g.beginPath();
        g.moveTo(s.x - s.vx * 0.05, s.y - s.vy * 0.05);
        g.lineTo(s.x, s.y);
        g.stroke();
        // the bright head, with its glow
        const size = s.w * (3 + 3 * k);
        g.globalAlpha = a;
        g.drawImage(glow(s.c), s.x - size / 2, s.y - size / 2, size, size);
      }
      g.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    let timer = 0;
    addEventListener(
      'resize',
      () => {
        clearTimeout(timer);
        timer = setTimeout(resize, 200);
      },
      { passive: true }
    );
    // a hidden tab draws nothing (and picks up where it was)
    document.addEventListener('visibilitychange', () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) {
        t0 = performance.now();
        raf = requestAnimationFrame(frame);
      }
    });
  };
  const idle = () => ('requestIdleCallback' in window ? requestIdleCallback(go, { timeout: 2500 }) : setTimeout(go, 600));
  if (document.readyState === 'complete') idle();
  else addEventListener('load', idle, { once: true });
}
