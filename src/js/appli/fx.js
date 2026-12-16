/**
 * The app's effects (src/js/appli/main.js): the gold dust drifting behind the screens, the
 * confetti of a booking or of the welcome voucher, the holographic cards that follow the finger
 * (and the phone's tilt), the amounts that count up, a short vibration under the finger.
 * Everything stops when the app is hidden, and stays still for « Réduire les animations ».
 */
export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** a short vibration (Android), for a choice made */
export const tap = (ms = 8) => {
  try {
    navigator.vibrate?.(ms);
  } catch {}
};

/** the gold dust: a few dozen motes rising slowly, twinkling, with a little parallax */
export function dust(canvas) {
  const g = canvas.getContext('2d');
  let w = 0;
  let h = 0;
  let dpr = 1;
  const motes = [];
  const resize = () => {
    dpr = Math.min(2, devicePixelRatio || 1);
    w = innerWidth;
    h = innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const n = Math.round(Math.min(70, (w * h) / 14000));
    while (motes.length < n) motes.push(mote(true));
    motes.length = n;
  };
  const mote = (anywhere) => ({
    x: Math.random(),
    y: anywhere ? Math.random() : 1.05,
    z: 0.25 + Math.random() * 0.75,
    r: 0.4 + Math.random() * 1.4,
    p: Math.random() * Math.PI * 2,
    s: 0.4 + Math.random() * 1.2,
    hue: Math.random() < 0.82 ? 0 : 1,
  });
  let raf = 0;
  let last = performance.now();
  let sy = 0;
  addEventListener('scroll', () => (sy = scrollY), { passive: true });
  const draw = (now) => {
    raf = 0;
    if (document.hidden) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    for (const m of motes) {
      m.y -= dt * 0.012 * m.s * m.z;
      m.x += Math.sin(now / 4000 + m.p) * dt * 0.002;
      if (m.y < -0.05) Object.assign(m, mote(false));
      const tw = 0.45 + 0.55 * Math.sin(now / 700 * m.s + m.p);
      const x = m.x * w;
      const y = ((m.y * h - sy * 0.25 * m.z) % (h + 40) + h + 40) % (h + 40) - 20;
      const r = m.r * m.z;
      const grd = g.createRadialGradient(x, y, 0, x, y, r * 5);
      const c = m.hue ? '143,184,255' : '241,220,162';
      grd.addColorStop(0, `rgba(${c},${0.55 * tw * m.z})`);
      grd.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = grd;
      g.beginPath();
      g.arc(x, y, r * 5, 0, Math.PI * 2);
      g.fill();
    }
    if (!still()) raf = requestAnimationFrame(draw);
  };
  const go = () => {
    if (!raf) raf = requestAnimationFrame(draw);
  };
  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => !document.hidden && go());
  resize();
  go();
}

/** a burst of gold and ivory confetti from a point of the screen (the booking done, the voucher) */
export function confetti({ x = innerWidth / 2, y = innerHeight * 0.4, count = 140 } = {}) {
  if (still()) return;
  const c = document.createElement('canvas');
  c.className = 'ax-confetti';
  c.setAttribute('aria-hidden', 'true');
  document.body.append(c);
  const dpr = Math.min(2, devicePixelRatio || 1);
  c.width = innerWidth * dpr;
  c.height = innerHeight * dpr;
  const g = c.getContext('2d');
  const colors = ['#e3c27a', '#f1dca2', '#fff6dc', '#b88a3b', '#8fb8ff'];
  const bits = Array.from({ length: count }, () => {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.1;
    const v = 6 + Math.random() * 11;
    return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.4, w: 5 + Math.random() * 6, h: 2 + Math.random() * 4, c: colors[(Math.random() * colors.length) | 0], life: 1 };
  });
  const t0 = performance.now();
  const step = (now) => {
    const t = (now - t0) / 1000;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, innerWidth, innerHeight);
    for (const b of bits) {
      b.vy += 0.32;
      b.vx *= 0.985;
      b.vy *= 0.985;
      b.x += b.vx;
      b.y += b.vy;
      b.r += b.vr;
      g.save();
      g.globalAlpha = Math.max(0, 1 - t / 2.6);
      g.translate(b.x, b.y);
      g.rotate(b.r);
      g.scale(1, Math.abs(Math.cos(b.r * 2)));
      g.fillStyle = b.c;
      g.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
      g.restore();
    }
    if (t < 2.7) requestAnimationFrame(step);
    else c.remove();
  };
  requestAnimationFrame(step);
}

/** a holographic card: it leans toward the finger (or the phone's tilt), its foil and its glare follow */
export function holo(el) {
  if (!el || el.dataset.holo) return;
  el.dataset.holo = '1';
  let raf = 0;
  let tx = 0;
  let ty = 0;
  let x = 0;
  let y = 0;
  let touching = false;
  const set = () => {
    raf = 0;
    x += (tx - x) * 0.14;
    y += (ty - y) * 0.14;
    el.style.setProperty('--rx', `${(-y * 12).toFixed(2)}deg`);
    el.style.setProperty('--ry', `${(x * 16).toFixed(2)}deg`);
    el.style.setProperty('--gx', `${(50 + x * 45).toFixed(1)}%`);
    el.style.setProperty('--gy', `${(50 + y * 45).toFixed(1)}%`);
    el.style.setProperty('--hue', `${(x * 90 + y * 60).toFixed(1)}deg`);
    if (Math.abs(tx - x) + Math.abs(ty - y) > 0.002) raf = requestAnimationFrame(set);
  };
  const aim = (nx, ny) => {
    tx = Math.max(-1, Math.min(1, nx));
    ty = Math.max(-1, Math.min(1, ny));
    if (!raf) raf = requestAnimationFrame(set);
  };
  el.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect();
    touching = true;
    aim(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
  });
  el.addEventListener('pointerleave', () => {
    touching = false;
    aim(0, 0);
  });
  if (still()) return;
  // the phone's tilt, where it is given without asking (Android)
  addEventListener('deviceorientation', (e) => {
    if (touching || e.gamma == null || !el.isConnected) return;
    aim((e.gamma || 0) / 30, ((e.beta || 0) - 45) / 30);
  });
  // a slow sway otherwise, so the foil lives
  const t0 = performance.now();
  const sway = (now) => {
    if (!el.isConnected) return;
    if (!touching && !document.hidden) aim(Math.sin((now - t0) / 2400) * 0.35, Math.cos((now - t0) / 3100) * 0.25);
    setTimeout(() => requestAnimationFrame(sway), 120);
  };
  requestAnimationFrame(sway);
}

/** an amount that counts up to its value (« 10 € ») */
export function countUp(el, to, { dur = 1100, format = (n) => String(Math.round(n)) } = {}) {
  if (!el) return;
  if (still()) {
    el.textContent = format(to);
    return;
  }
  const t0 = performance.now();
  const step = (now) => {
    const k = Math.min(1, (now - t0) / dur);
    el.textContent = format(to * (1 - Math.pow(1 - k, 3)));
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/** the light that follows the finger on the glass cards and buttons (CSS --mx / --my) */
export function glassLight(root) {
  root.addEventListener(
    'pointermove',
    (e) => {
      const el = e.target.closest?.('.ax-card, .ax-btn, .ax-tile, .ax-choice');
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    },
    { passive: true }
  );
}
