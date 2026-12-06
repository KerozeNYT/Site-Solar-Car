// Page de test de l'accueil (design/accueil-tests/LISEZMOI.md) : hors du site, rien n'y mène.
(() => {
  const N = 139;            // pictures of the film, one every 8 frames (3 a second)
  const PER_S = 3;
  const DURATION = 46.125;
  const HOLD = 0.15;        // screens before the film starts moving
  const RATE = 0.12;        // screens of scroll for a second of film
  const section = document.querySelector('[data-film]');
  const stage = section.querySelector('[data-stage]');
  const canvas = section.querySelector('[data-canvas]');
  const ctx = canvas.getContext('2d');
  const loadEl = section.querySelector('[data-load]');
  const progressEl = section.querySelector('[data-progress]');
  const chapters = [...section.querySelectorAll('.chapter')].map((el) => ({ el, id: el.dataset.id, from: +el.dataset.from, to: +el.dataset.to, first: el.classList.contains('is-first'), last: el.classList.contains('is-last') }));
  const tabs = [...section.querySelectorAll('[data-tab]')];
  const tall = matchMedia('(max-aspect-ratio: 2/3)').matches;
  const url = (i) => `f/${tall ? 't' : 'w'}-${String(i + 1).padStart(3, '0')}.webp`;
  canvas.width = tall ? 720 : 1280;
  canvas.height = tall ? 1280 : 720;
  section.style.setProperty('--screens', (HOLD + DURATION * RATE + 1).toFixed(2));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const mo = (b) => `${(b / 1e6).toFixed(1).replace('.', ',')} Mo`;

  // ------------------------------------------------------------- the pictures
  // kept compressed (a few MB in all); decoded only around the picture on screen, so the memory
  // stays small whatever the phone
  const blobs = new Array(N).fill(null);
  const bitmaps = new Map();
  const decoding = new Set();
  let got = 0;
  let bytes = 0;
  let startBytes = 0;
  let cur = 0;              // picture on screen (float)
  const AHEAD = 12;
  const BACK = 8;
  const KEEP = 22;
  const anchor = (i) => i % 16 === 0; // a few pictures always ready: a jump shows something at once
  const toBitmap = self.createImageBitmap
    ? (b) => createImageBitmap(b)
    : (b) => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = URL.createObjectURL(b); });

  function wanted() {
    const c = Math.round(cur);
    for (let d = 0; d <= AHEAD; d++) {
      for (const i of d ? [c + d, c - d] : [c]) {
        if (i < 0 || i >= N || (i < c && c - i > BACK)) continue;
        if (blobs[i] && !bitmaps.has(i) && !decoding.has(i)) return i;
      }
    }
    for (let i = 0; i < N; i += 16) if (blobs[i] && !bitmaps.has(i) && !decoding.has(i)) return i;
    return -1;
  }
  function pump() {
    while (decoding.size < 3) {
      const i = wanted();
      if (i < 0) break;
      decoding.add(i);
      toBitmap(blobs[i]).then((bm) => { bitmaps.set(i, bm); }, () => {}).finally(() => { decoding.delete(i); dirty = true; wake(); pump(); });
    }
    const c = Math.round(cur);
    for (const [i, bm] of bitmaps) if (Math.abs(i - c) > KEEP && !anchor(i)) { bm.close?.(); bitmaps.delete(i); }
  }

  let started = false;      // the first scroll: the rest of the pictures
  const queue = [];
  let fetching = 0;
  function next() {
    while (fetching < 6 && queue.length) {
      // nearest to the picture on screen first
      let k = 0;
      if (started) for (let j = 1; j < queue.length; j++) if (Math.abs(queue[j] - cur) < Math.abs(queue[k] - cur)) k = j;
      const i = queue.splice(k, 1)[0];
      fetching++;
      fetch(url(i)).then((r) => (r.ok ? r.blob() : Promise.reject(new Error(r.status)))).then((b) => {
        blobs[i] = b;
        got++;
        bytes += b.size;
        loadEl.textContent = `Images : ${got} / ${N} · ${mo(bytes)}`;
        if (!started) startBytes = bytes;
        report();
        pump();
      }, () => {}).finally(() => { fetching--; next(); });
    }
  }
  function report() {
    document.querySelector('[data-w-start]').textContent = mo(startBytes || bytes);
    document.querySelector('[data-w-total]').textContent = got === N ? mo(bytes) : `${mo(bytes)} (en cours)`;
  }
  // at once: one picture in 4 (35 pictures); at the first scroll: all the others
  for (let i = 0; i < N; i += 8) queue.push(i);
  for (let i = 4; i < N; i += 8) queue.push(i);
  const startAll = () => {
    if (started) return;
    started = true;
    for (let i = 0; i < N; i++) if (!blobs[i] && !queue.includes(i) && i % 4) queue.push(i);
    next();
  };

  // ------------------------------------------------------------- scroll <-> film
  let vh = 1;
  let top = 0;
  const measure = () => { vh = stage.clientHeight || innerHeight; top = section.getBoundingClientRect().top + scrollY; };
  const timeAt = (y) => clamp(((y - top) / vh - HOLD) / RATE, 0, DURATION - 0.05);
  const scrollFor = (t) => top + (HOLD + t * RATE) * vh;
  const glide = matchMedia('(pointer: fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.25 : 0;
  let t = 0;
  let dirty = true;
  let lastNow = 0;
  let drawn = '';

  function draw() {
    const x = clamp(cur, 0, N - 1);
    let lo = -1;
    let hi = -1;
    for (let i = Math.floor(x); i >= 0; i--) if (bitmaps.has(i)) { lo = i; break; }
    for (let i = Math.ceil(x); i < N; i++) if (bitmaps.has(i)) { hi = i; break; }
    if (lo < 0 && hi < 0) return;
    if (lo < 0) lo = hi;
    if (hi < 0) hi = lo;
    const a = hi === lo ? 0 : (x - lo) / (hi - lo);
    const key = `${lo}-${hi}-${a.toFixed(3)}`;
    if (key === drawn) return;
    drawn = key;
    ctx.globalAlpha = 1;
    ctx.drawImage(bitmaps.get(lo), 0, 0, canvas.width, canvas.height);
    if (a > 0.004) { ctx.globalAlpha = a; ctx.drawImage(bitmaps.get(hi), 0, 0, canvas.width, canvas.height); ctx.globalAlpha = 1; }
  }
  let activeTab = null;
  function copy() {
    for (const c of chapters) {
      const o = clamp(Math.min(c.first ? 1 : (t - c.from) / 0.6, c.last ? 1 : (c.to - t) / 0.6));
      c.el.style.opacity = o.toFixed(3);
      c.el.style.transform = `translateY(${((1 - o) * 14).toFixed(1)}px)`;
      c.el.style.visibility = o > 0.01 ? 'visible' : 'hidden';
    }
    const on = chapters.find((c) => c.id && t >= c.from - 0.4 && t <= c.to + 0.4)?.id || null;
    if (on !== activeTab) {
      activeTab = on;
      for (const b of tabs) {
        const yes = b.dataset.tab === on;
        b.setAttribute('aria-current', yes ? 'true' : 'false');
        if (yes) b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
      }
    }
    progressEl.style.transform = `scaleX(${(t / DURATION).toFixed(4)})`;
  }

  let running = false;
  function frame(now) {
    const target = timeAt(scrollY);
    const dt = lastNow ? Math.min(0.1, (now - lastNow) / 1000) : 0;
    lastNow = now;
    const before = t;
    if (!glide || Math.abs(target - t) > 6) t = target;
    else {
      t += (target - t) * (1 - Math.exp(-dt / glide));
      if (Math.abs(target - t) < 0.004) t = target;
    }
    // while the film moves, two pictures dissolve into each other; once it rests, it settles on
    // the nearest whole picture: a still frame is always sharp, never a double exposure
    let want = t * PER_S;
    if (t === target) {
      const whole = Math.min(N - 1, Math.round(want));
      want = Math.abs(cur - whole) < 0.01 ? whole : cur + (whole - cur) * (dt ? 1 - Math.exp(-dt / 0.09) : 1);
    }
    if (want !== cur || t !== before || dirty) {
      cur = want;
      pump();
      draw();
      copy();
      dirty = false;
    }
    if (t !== target || decoding.size || cur !== Math.min(N - 1, Math.round(t * PER_S))) requestAnimationFrame(frame);
    else { running = false; lastNow = 0; }
  }
  function wake() {
    if (running) return;
    running = true;
    requestAnimationFrame(frame);
  }
  addEventListener('scroll', () => { if (scrollY > top + 2) startAll(); wake(); }, { passive: true });
  addEventListener('resize', () => { measure(); dirty = true; wake(); });
  for (const b of tabs)
    b.addEventListener('click', () => {
      const c = chapters.find((x) => x.id === b.dataset.tab);
      startAll();
      measure();
      scrollTo({ top: scrollFor(c.from + 1.2), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
  measure();
  copy();
  next();
  wake();
})();
