// Page de test de l'accueil (design/accueil-tests/LISEZMOI.md) : hors du site, rien n'y mène.
(() => {
  const section = document.querySelector('[data-wipe]');
  const stage = section.querySelector('[data-stage]');
  const canvas = section.querySelector('[data-before]');
  const glint = section.querySelector('[data-glint]');
  const spots = [...section.querySelectorAll('.spot')];
  const pctEl = section.querySelector('[data-pct]');
  const barEl = section.querySelector('[data-bar]');
  const allBtn = section.querySelector('[data-all]');
  const resetBtn = section.querySelector('[data-reset]');
  const ctx = canvas.getContext('2d');
  const tallMq = matchMedia('(max-aspect-ratio: 3/4)');
  const fine = matchMedia('(pointer: fine)').matches;
  if (fine) section.querySelector('[data-hint-text]').textContent = 'Passez la souris sur la voiture';

  // the tracking mask: a tiny copy of what is still dusty (white) or clean (black)
  const mask = document.createElement('canvas');
  const mctx = mask.getContext('2d', { willReadFrequently: true });
  let tall = tallMq.matches;
  let img = null;       // the « avant » picture on the canvas
  let brush = null;     // soft round brush, canvas pixels
  let g = null;         // geometry: stage rect, cover scale and offsets
  let done = false;
  let auto = 0;         // how far the scroll has wiped (canvas x)
  let bytes = 0;

  // the car's box in the picture (fractions): what « révélée » counts
  const box = () => (tall ? [0.03, 0.37, 0.97, 0.63] : [0.22, 0.24, 0.84, 0.72]);
  const pos = () => (tall ? [0.5, 0.55] : [0.55, 0.5]);

  function measure() {
    const r = stage.getBoundingClientRect();
    const s = Math.max(r.width / canvas.width, r.height / canvas.height);
    const [px, py] = pos();
    g = { r, s, ox: (r.width - canvas.width * s) * px, oy: (r.height - canvas.height * s) * py };
    // brush: about a palm on a phone, a cloth on a computer
    const R = Math.max(46, Math.min(120, Math.min(r.width, r.height) * 0.11)) / s;
    brush = document.createElement('canvas');
    brush.width = brush.height = Math.ceil(R * 2);
    const b = brush.getContext('2d');
    const grad = b.createRadialGradient(R, R, R * 0.15, R, R, R);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(0.55, 'rgba(0,0,0,0.75)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    b.fillStyle = grad;
    b.fillRect(0, 0, brush.width, brush.height);
    brush.R = R;
    for (const el of spots) {
      const [x, y, side] = (tall ? el.dataset.tall : el.dataset.wide).split(',');
      el.dataset.side = side;
      el.dataset.x = x;
      el.dataset.y = y;
      el.style.transform = `translate(${(g.ox + x * canvas.width * s).toFixed(1)}px, ${(g.oy + y * canvas.height * s).toFixed(1)}px)`;
    }
  }

  async function load() {
    tall = tallMq.matches;
    const need = Math.max(innerWidth, tall ? 0 : (innerHeight * 16) / 9) * Math.min(devicePixelRatio || 1, 2);
    const file = tall ? (need > 800 ? 'avant-tall-1080' : 'avant-tall-720') : need > 1400 ? 'avant-wide-1920' : 'avant-wide-1280';
    const res = await fetch(`img/${file}.webp`);
    const blob = await res.blob();
    bytes = blob.size;
    const im = new Image();
    im.src = URL.createObjectURL(blob);
    await im.decode();
    img = im;
    canvas.width = im.naturalWidth;
    canvas.height = im.naturalHeight;
    mask.width = tall ? 45 : 80;
    mask.height = tall ? 80 : 45;
    dust();
    const after = section.querySelector('.wipe__after img');
    const w = document.querySelector('[data-weight]');
    const weigh = () => {
      const e = performance.getEntriesByName(after.currentSrc)[0];
      const total = bytes + (e?.encodedBodySize || e?.transferSize || bytes * 1.5);
      w.textContent = `${(total / 1e6).toFixed(2).replace('.', ',')} Mo`;
    };
    after.complete ? weigh() : after.addEventListener('load', weigh, { once: true });
  }

  /** the dust back on (first load, « Recommencer », a rotated screen) */
  function dust() {
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);
    mctx.globalCompositeOperation = 'source-over';
    mctx.fillStyle = '#fff';
    mctx.fillRect(0, 0, mask.width, mask.height);
    auto = -1;
    done = false;
    section.classList.remove('is-done', 'is-touched');
    for (const el of spots) el.classList.remove('is-on');
    resetBtn.hidden = true;
    allBtn.hidden = false;
    measure();
    count();
  }

  function stamp(x, y) {
    const R = brush.R;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.drawImage(brush, x - R, y - R);
    const k = mask.width / canvas.width;
    mctx.fillStyle = '#000';
    mctx.beginPath();
    mctx.arc(x * k, y * k, R * k * 0.8, 0, 6.3);
    mctx.fill();
  }

  // ------------------------------------------------------------- the hand
  let last = null;
  const queue = [];
  let idle = 0;
  function touch(cx, cy, fresh) {
    if (!img || done) return;
    const x = (cx - g.r.left - g.ox) / g.s;
    const y = (cy - g.r.top - g.oy) / g.s;
    queue.push([x, y, fresh]);
    glint.style.transform = `translate3d(${(cx - g.r.left).toFixed(1)}px, ${(cy - g.r.top).toFixed(1)}px, 0)`;
    glint.classList.add('is-on');
    clearTimeout(idle);
    idle = setTimeout(() => glint.classList.remove('is-on'), 180);
    if (!section.classList.contains('is-touched')) section.classList.add('is-touched');
    wake();
  }
  stage.addEventListener('pointermove', (e) => e.pointerType !== 'touch' && touch(e.clientX, e.clientY, false), { passive: true });
  stage.addEventListener('pointerleave', () => (last = null), { passive: true });
  // a finger: it wipes while it scrolls too (the stage is pinned, the finger moves over it)
  stage.addEventListener('touchstart', (e) => { g.r = stage.getBoundingClientRect(); for (const t of e.changedTouches) touch(t.clientX, t.clientY, true); }, { passive: true });
  stage.addEventListener('touchmove', (e) => { for (const t of e.changedTouches) touch(t.clientX, t.clientY, false); }, { passive: true });
  stage.addEventListener('touchend', () => (last = null), { passive: true });

  // ------------------------------------------------------------- the scroll
  const clamp = (v) => Math.min(1, Math.max(0, v));
  function scrollWipe() {
    const r = section.getBoundingClientRect();
    const p = clamp(-r.top / Math.max(1, r.height - innerHeight));
    const k = clamp((p - 0.06) / 0.72);
    const eased = k * k * (3 - 2 * k);
    const feather = canvas.width * 0.16;
    const edge = -feather + eased * (canvas.width + feather * 2.2);
    if (edge <= auto + canvas.width * 0.004) return p;
    // a slanted band: everything left of the edge is clean, soft over `feather`
    const grad = ctx.createLinearGradient(edge - feather, 0, edge, 0);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.transform(1, 0, -0.22, 1, canvas.height * 0.11, 0);
    ctx.fillStyle = grad;
    ctx.fillRect(-canvas.width, 0, edge + canvas.width, canvas.height);
    ctx.restore();
    const km = mask.width / canvas.width;
    mctx.fillStyle = '#000';
    mctx.fillRect(0, 0, Math.max(0, (edge - feather * 0.6) * km), mask.height);
    auto = edge;
    return p;
  }

  // ------------------------------------------------------------- how much is clean
  let lastCount = 0;
  function count() {
    const d = mctx.getImageData(0, 0, mask.width, mask.height).data;
    const [x0, y0, x1, y1] = box();
    let clean = 0;
    let n = 0;
    for (let y = Math.floor(y0 * mask.height); y < y1 * mask.height; y++)
      for (let x = Math.floor(x0 * mask.width); x < x1 * mask.width; x++) {
        n++;
        if (d[(y * mask.width + x) * 4] < 128) clean++;
      }
    const pct = n ? clean / n : 0;
    pctEl.textContent = `${Math.round(pct * 100)} %`;
    barEl.style.transform = `scaleX(${pct.toFixed(3)})`;
    for (const el of spots) {
      const mx = Math.min(mask.width - 1, Math.floor(el.dataset.x * mask.width));
      const my = Math.min(mask.height - 1, Math.floor(el.dataset.y * mask.height));
      if (d[(my * mask.width + mx) * 4] < 128) el.classList.add('is-on');
    }
    if (pct >= 0.9 && !done) finish();
  }
  function finish() {
    done = true;
    section.classList.add('is-done');
    for (const el of spots) el.classList.add('is-on');
    pctEl.textContent = '100 %';
    barEl.style.transform = 'scaleX(1)';
    allBtn.hidden = true;
    resetBtn.hidden = false;
    glint.classList.remove('is-on');
  }
  allBtn.addEventListener('click', finish);
  resetBtn.addEventListener('click', () => {
    scrollTo({ top: section.offsetTop, behavior: 'auto' });
    dust();
  });

  // ------------------------------------------------------------- the loop (only while there is work)
  let running = false;
  function frame(now) {
    let worked = false;
    if (img && !done) {
      const before = auto;
      scrollWipe();
      if (auto !== before) worked = true;
      while (queue.length) {
        const [x, y, fresh] = queue.shift();
        if (fresh || !last) stamp(x, y);
        else {
          const dist = Math.hypot(x - last[0], y - last[1]);
          const steps = Math.max(1, Math.ceil(dist / (brush.R * 0.35)));
          for (let i = 1; i <= steps; i++) stamp(last[0] + ((x - last[0]) * i) / steps, last[1] + ((y - last[1]) * i) / steps);
        }
        last = [x, y];
        worked = true;
      }
      if (worked && now - lastCount > 160) {
        lastCount = now;
        count();
      }
    }
    if (worked) requestAnimationFrame(frame);
    else {
      running = false;
      if (img && !done) count();
    }
  }
  const wake = () => {
    if (running) return;
    running = true;
    requestAnimationFrame(frame);
  };
  addEventListener('scroll', wake, { passive: true });
  let resizeT = 0;
  addEventListener('resize', () => {
    clearTimeout(resizeT);
    resizeT = setTimeout(() => {
      if (!img) return;
      // another orientation: the other picture, dusty again; else only the geometry
      if (tallMq.matches !== tall) load();
      else measure();
    }, 150);
  });
  load().then(wake).catch(() => section.classList.add('is-done'));
})();
