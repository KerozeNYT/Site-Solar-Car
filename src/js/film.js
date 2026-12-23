import { indexEnd, openFrames, parseMp4 } from './film-frames.js';
import { asset } from './monde/asset.js';

/**
 * Home film: the scroll moves the video forward and back (content/film.js, section [data-film]).
 * - Once the page has loaded and the visitor shows a sign (a touch, the mouse, a key, a scroll,
 *   or three seconds on the page), a light version (540p, about 4 MB) is downloaded and kept in
 *   memory: the film answers the scroll within a second or two; the sharpest one the screen can
 *   show and the device can hold (1080p, 1440p or 4K, or the 9:16 film on tall screens, 720p on
 *   phones unless the connection is fast and the phone has memory) follows at the first scroll,
 *   and takes over with a cross-fade. Until the visitor scrolls, the opening image stays on screen: it is
 *   the film's first picture at full sharpness, the video would show it softer. The film is decoded picture by picture and drawn on a canvas (src/js/film-frames.js,
 *   WebCodecs): the picture follows the scroll at the screen's refresh rate, both ways. Where the
 *   browser cannot do that, the <video> element is moved by seeking (some 20 pictures a second);
 *   the encoding (scripts/film-assets.mjs) has short key-frame intervals, no B-frames.
 * - The video time follows the scroll: exactly under the finger (the touch scroll has its own
 *   momentum); with a mouse, a little behind the wheel (pace.glide), so the picture keeps
 *   moving gently after the last notch and settles. The chapters (copy, links) and the tabs
 *   follow the video time, so the words always match the picture.
 * - Before the video is there, each chapter shows its own image: the page reads the same.
 */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export function startFilm(section) {
  const template = section.querySelector('[data-video]'); // replaced by the film once loaded
  const stage = section.querySelector('[data-stage]');
  const progressEl = section.querySelector('[data-progress]');
  const loading = section.querySelector('[data-loading]');
  const pct = section.querySelector('[data-loading-pct]');
  const tabs = [...section.querySelectorAll('[data-tab]')];
  const tabBar = section.querySelector('.film__tabs ul');
  const duration = Number(section.dataset.duration);
  const start = Number(section.dataset.start) || 0;
  const end = duration - 0.05;
  const chapters = [...section.querySelectorAll('[data-chapter]')].map((el, i, all) => ({
    el,
    id: el.dataset.chapter,
    copy: el.querySelector('.chapter__copy'),
    from: Number(el.dataset.from),
    to: Number(el.dataset.to),
    scroll: Number(el.dataset.scroll) || 0,
    first: i === 0,
    last: i === all.length - 1,
  }));
  // figures that follow the picture: [second, value] keys, numbers interpolated, words switched
  const readouts = [...section.querySelectorAll('[data-film-readout]')].map((el) => ({ el, keys: JSON.parse(el.dataset.filmReadout) }));
  const readoutAt = (keys, t) => {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      const [t0, v0] = keys[i - 1];
      const [t1, v1] = keys[i];
      if (t <= t1) return typeof v0 === 'number' ? Math.round(v0 + ((t - t0) / (t1 - t0)) * (v1 - v0)) : t - t0 < t1 - t - 0 ? v0 : v1;
    }
    return keys[keys.length - 1][1];
  };
  // Which version: tall screens (phones, tablets upright) get the centre of the picture in 9:16
  // over their whole height (a 16:9 film stretched to their height would be enlarged and soft);
  // then the lightest version that still has a pixel for every pixel of the screen (width drawn,
  // the video covering the stage, × pixel density): 1080p on most computers, 1440p or 4K on
  // large and Retina screens. Phones stop at the 720p version (11 MB instead of 22) unless the
  // browser reports a fast connection. Data saver or a 2G link: the light version only.
  const c = navigator.connection;
  const fast = !!c && !c.saveData && c.effectiveType === '4g' && (c.downlink || 0) >= 10;
  const tall = matchMedia('(max-aspect-ratio: 2/3)').matches && !!section.dataset.tallSrcset;
  const parse = (set = '') =>
    set
      .split(',')
      .map((x) => x.trim().split(/\s+/))
      .filter((x) => x[0])
      .map(([src, w]) => ({ src, w: parseInt(w, 10) || 0 }))
      .sort((a, b) => a.w - b.w);
  // the chosen version first, then the smaller ones: tried in turn if a device cannot play it
  const pickSharp = () => {
    const list = parse(tall ? section.dataset.tallSrcset : section.dataset.wideSrcset);
    if (!list.length) return [];
    const r = stage.getBoundingClientRect();
    const w = r.width || innerWidth;
    const h = r.height || innerHeight;
    const need = (tall ? Math.max(w, (h * 9) / 16) : Math.max(w, (h * 16) / 9)) * Math.min(devicePixelRatio || 1, 3);
    // the film is kept in memory and decoded picture by picture: the largest versions only where
    // the device has room for them (5 December 2026). Computers: 4K with 8 GB and 8 cores at least,
    // 1080p at most with 4 GB or less, else 1440p (also where the browser says nothing of the
    // memory, Safari); phones: 1080p only on a fast connection with 6 GB at least, else 720p
    const mem = navigator.deviceMemory || 0;
    const cores = navigator.hardwareConcurrency || 0;
    const cap = tall ? (fast && mem >= 6 ? 1080 : 720) : mem && mem <= 4 ? 1920 : mem >= 8 && cores >= 8 ? Infinity : 2560;
    let top = 0;
    list.forEach((t, k) => {
      if (t.w <= cap) top = k;
    });
    let i = list.findIndex((t) => t.w >= need * 0.9);
    i = i < 0 ? top : Math.min(i, top);
    return list.slice(0, i + 1).reverse();
  };
  const frugal = !!c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ''));
  const preview = tall ? section.dataset.srcPreviewTall : section.dataset.srcPreview;
  const sharps = frugal && preview ? [] : pickSharp();
  const light = preview || sharps[sharps.length - 1]?.src;

  // ------------------------------------------------------------- scroll <-> time
  // The first pace.hold screens keep the opening still. Then either one steady rate
  // (pace.rate screens per second of film), or each chapter gets the same scroll length
  // (pace.chapter screens, the opening and the closing their own) and the passages between
  // chapters are crossed quickly (pace.gap). Points (time, units) of a piecewise linear curve,
  // units in screen heights.
  const pace = JSON.parse(section.dataset.pace || '{}');
  const curve = [[start, 0]];
  let units = 0;
  if (pace.rate) curve.push([end, (units = (end - start) * pace.rate)]);
  else chapters.forEach((c, i) => {
    const a = Math.max(start, c.from);
    const b = c.last ? end : Math.min(end, c.to);
    if (i > 0) curve.push([a, (units += pace.gap ?? 0.08)]);
    units += c.first ? pace.opening ?? 0.45 : c.last ? pace.closing ?? 0.5 : c.scroll || (pace.chapter ?? 0.55);
    curve.push([b, units]);
  });
  const total = units;
  const lerpCurve = (x, from, to) => {
    for (let i = 1; i < curve.length; i++) {
      const [x0, y0] = [curve[i - 1][from], curve[i - 1][to]];
      const [x1, y1] = [curve[i][from], curve[i][to]];
      if (x <= x1 || i === curve.length - 1) return x1 === x0 ? y1 : y0 + ((clamp((x - x0) / (x1 - x0))) * (y1 - y0));
    }
    return curve[curve.length - 1][to];
  };
  let top = 0;
  let screen = innerHeight;
  const measure = () => {
    top = section.getBoundingClientRect().top + scrollY;
    screen = stage.clientHeight || innerHeight;
    stage.style.setProperty('--fit', Math.min(1, (stage.clientWidth * 16) / 9 / screen).toFixed(4));
  };
  measure();
  const hold = () => (pace.hold ?? 0.45) * screen;
  const timeAt = (y) => lerpCurve(clamp((y - top - hold()) / screen, 0, total), 1, 0);
  const scrollFor = (t) => top + hold() + lerpCurve(clamp(t, start, end), 0, 1) * screen;

  // ------------------------------------------------------------- chapters at a given time
  const FADE = 0.35;
  let activeTab = null;
  // phones: the picture is no wider than the screen and stands a little higher, over the words
  // (--lift: 1, src/styles/monde.css). It takes back the whole stage at the end of the film: the
  // living workshop goes on from that very picture.
  const phone = matchMedia('(max-width: 760px) and (max-aspect-ratio: 2/3)');
  let lifted = '';
  const lift = (t) => {
    const k = clamp((end - 0.2 - t) / 2.6);
    const v = phone.matches ? (k * k * (3 - 2 * k)).toFixed(3) : '';
    if (v === lifted) return;
    lifted = v;
    if (v) stage.style.setProperty('--lift', v);
    else stage.style.removeProperty('--lift');
  };
  function apply(t) {
    lift(t);
    let active = null;
    let best = 0;
    for (const c of chapters) {
      const rise = c.first ? 1 : (t - c.from) / FADE;
      const fall = c.last ? 1 : (c.to - t) / FADE;
      const o = t < c.from && !c.first ? 0 : t > c.to && !c.last ? 0 : clamp(Math.min(rise, fall));
      c.el.classList.toggle('is-visible', o > 0.01);
      c.el.toggleAttribute('inert', o < 0.5);
      c.el.style.setProperty('--o', o.toFixed(3));
      if (c.copy) {
        c.copy.style.opacity = o.toFixed(3);
        c.copy.style.transform = `translate3d(0, ${((1 - o) * 22).toFixed(1)}px, 0)`;
      }
      if (o > best) {
        best = o;
        active = c.id;
      }
    }
    for (const c of chapters) c.el.classList.toggle('is-active', c.id === active);
    if (active && section.dataset.at !== active) section.dataset.at = active;
    progressEl.style.transform = `scaleX(${clamp((t - start) / (end - start)).toFixed(4)})`;
    for (const r of readouts) {
      const v = String(readoutAt(r.keys, t));
      if (r.el.textContent !== v) r.el.textContent = v;
    }
    // the tab of the service on screen (none during the opening and the closing)
    const tab = tabs.find((a) => a.dataset.tab === active) || null;
    if (tab !== activeTab) {
      for (const a of tabs) a.toggleAttribute('aria-current', a === tab);
      activeTab = tab;
      // phones: the bar scrolls sideways to keep the current tab in sight
      if (tab && tabBar && tabBar.scrollWidth > tabBar.clientWidth) {
        const li = tab.parentElement;
        tabBar.scrollTo({ left: li.offsetLeft - (tabBar.clientWidth - li.offsetWidth) / 2, behavior: 'smooth' });
      }
    }
  }

  // ------------------------------------------------------------- the picture
  // 1. the light version answers the scroll within a second or two; 2. the sharp one (phone or
  // computer) downloads behind it and takes over with a cross-fade, at the same moment. The
  // opening image (the film's first picture, from the 4K master) stays over them until the
  // visitor scrolls: sharper than any video frame.
  // A view shows the film at a given time: { el, show(t, force), ready(t), close() }.
  let view = null;
  let loaded = false; // a version of the film is on the stage, under the opening image
  let ready = false; // the film is shown
  let sharp = null; // the sharp version while it downloads: { el, frames, on, since }
  let rate = Infinity; // bytes a second, measured on the light version
  let gone = false; // the visitor went to another page without leaving the site (router.js)
  let stopDownload = null;
  const show = () => {
    if (ready || !loaded) return;
    ready = true;
    section.classList.add('is-ready');
    loading.hidden = true;
  };
  // a jump (a tab) far beyond what has arrived: the still picture of the chapter meanwhile
  const hide = () => {
    ready = false;
    section.classList.remove('is-ready');
  };
  // files cut into parts for the host (scripts/media-parts.mjs): { '/video/x.mp4': 2 }
  const cutParts = (() => {
    try {
      return JSON.parse(section.dataset.parts || '{}');
    } catch {
      return {};
    }
  })();
  /** the whole file in memory, with its progress: put back together from its parts when it was
   *  cut (the whole file is tried if a part is missing, e.g. on the local dev server) */
  async function blobOf(url, onProgress) {
    const key = Object.keys(cutParts).find((k) => url.endsWith(k));
    if (key) {
      const n = cutParts[key];
      try {
        const parts = [];
        for (let i = 1; i <= n; i++) parts.push(await blobOfOne(asset(`${url}.p${i}`), (k) => onProgress?.((i - 1 + k) / n)));
        return new Blob(parts, { type: 'video/mp4' });
      } catch {
        /* the whole file below */
      }
    }
    return blobOfOne(url, onProgress);
  }
  async function blobOfOne(url, onProgress) {
    const res = await fetch(url);
    if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
    const total = Number(res.headers.get('content-length')) || 0;
    const reader = res.body.getReader();
    const parts = [];
    let got = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value);
      got += value.length;
      if (total) onProgress?.(got / total);
    }
    return new Blob(parts, { type: 'video/mp4' });
  }
  /** true once the first picture is decoded, false if the browser gives up on the file */
  const playable = (v) =>
    new Promise((resolve) => {
      if (v.readyState >= 2) return resolve(true);
      v.addEventListener('loadeddata', () => resolve(true), { once: true });
      v.addEventListener('error', () => resolve(false), { once: true });
    });
  /** the <video> element moved by seeking (a blob in memory, or the file on the network) */
  async function videoView(source, cls) {
    const v = template.cloneNode();
    v.removeAttribute('data-video');
    v.className = cls;
    const url = source instanceof Blob ? URL.createObjectURL(source) : source;
    v.src = url;
    v.load();
    if (!(await playable(v))) {
      if (url !== source) URL.revokeObjectURL(url);
      return null;
    }
    const seekTo = (t, force) => {
      if (v.readyState >= 1 && (force || (!v.seeking && Math.abs(v.currentTime - t) > 1 / 120))) v.currentTime = t;
    };
    return {
      el: v,
      video: v,
      show: seekTo,
      ready: (t) =>
        new Promise((resolve) => {
          v.addEventListener('seeked', resolve, { once: true });
          seekTo(t, true);
        }),
      close: () => url !== source && URL.revokeObjectURL(url),
    };
  }
  /** a file in memory, as viewOf reads it */
  const inMemory = async (blob) => ({ buffer: await blob.arrayBuffer(), whole: async () => blob });
  /**
   * The best view of a file: its pictures decoded on a canvas, else the <video> element.
   * file: { buffer, have, whole }, whole() resolving to the complete file (`have`: how much of it
   * is there, for a file still downloading).
   */
  async function viewOf(file, cls) {
    const canvas = document.createElement('canvas');
    canvas.className = cls;
    canvas.setAttribute('aria-hidden', 'true');
    let frames = null;
    let dead = false;
    const fallBack = async () => {
      // the decoder failed on this device: the same file, in the video element (the chapters'
      // still pictures until it is there)
      dead = true;
      const blob = await file.whole().catch(() => null);
      const v = blob && (await videoView(blob, cls));
      if (!v || view?.el !== canvas) return;
      canvas.replaceWith(v.el);
      v.el.classList.toggle('is-on', canvas.classList.contains('is-on'));
      view = v;
      frames?.close();
      v.show(current, true);
    };
    try {
      frames = await openFrames(file.buffer, canvas, { have: file.have, onError: fallBack });
    } catch (err) {
      console.warn('[film] decoding', err);
    }
    if (!frames) return videoView(await file.whole(), cls);
    const reach = (t) => (dead ? -Infinity : frames.reach(t));
    return { el: canvas, reach, show: (t) => frames.show(reach(t)), ready: (t) => frames.ready(reach(t)), close: () => frames.close() };
  }
  /** put a view on the stage, its picture at the current time, before it shows */
  async function mount(v, before) {
    before.after(v.el);
    // (a file still downloading: asked again as its first pictures arrive)
    const more = v.reach && setInterval(() => v.show(current), 60);
    const ok = await Promise.race([v.ready(current).then(() => true, () => false), new Promise((r) => setTimeout(() => r(false), 8000))]);
    clearInterval(more);
    if (!ok) {
      v.el.remove();
      v.close();
    }
    return ok;
  }
  async function load() {
    let file = null;
    const t0 = performance.now();
    const progress = (k) => pct && (pct.textContent = `${Math.round(k * 100)} %`);
    try {
      if (typeof VideoDecoder === 'undefined') file = await inMemory(await blobOf(light, progress));
      else {
        // shown while it downloads (23 December 2026): the picture follows the first scroll as soon
        // as the first ones are there, instead of waiting for the last byte (5.9 MB on a phone)
        file = await streamOf(light, progress);
        stopDownload = file.stop;
      }
    } catch (err) {
      console.warn('[film] direct playback', err);
    }
    if (gone) return file?.stop?.();
    let first = file ? await viewOf(file, 'tour__video').catch(() => null) : null;
    // (a <video> of the file in memory is what viewOf gives, or tried, where the decoder is missing)
    const triedVideo = !!file && (!first || !!first.video);
    if (first && !(await mount(first, template))) first = null;
    // the decoded pictures were too slow to come (a slow device): the same file, already in
    // memory, in the <video> element. Until 13 December 2026 this case downloaded the film a
    // second time from the network (3.6 MB more; Google's measure of the home page counted 7.7 MB)
    if (!first && file && !triedVideo) {
      const blob = await file.whole().catch(() => null);
      first = blob && (await videoView(blob, 'tour__video'));
      if (first && !(await mount(first, template))) first = null;
    }
    // played from the network only if the download failed or the file in memory is refused
    // (seeking a little slower)
    if (!first) {
      first = await videoView(light, 'tour__video');
      if (!first || !(await mount(first, template))) return;
    }
    template.remove();
    if (gone) return first.close();
    view = first;
    loaded = true;
    if (file) {
      const blob = await file.whole().catch(() => null);
      if (gone) return;
      if (blob) rate = blob.size / Math.max(0.05, (performance.now() - t0) / 1000);
      else {
        // the connection dropped on the way: what has arrived stays, the file is asked again
        const again = await blobOf(light, progress).then(inMemory).then((f) => viewOf(f, 'tour__video')).catch(() => null);
        if (gone) return again?.close();
        if (!again || !(await mount(again, view.el))) return;
        view.el.remove();
        view.close();
        view = again;
      }
    }
    // the sharp version, quietly in the background, once the visitor starts the film (the first
    // scroll), on computers as on phones since 5 December 2026: a visit that stays on the first
    // screen never downloads it (25 to 44 MB were fetched in the first seconds of every visit on
    // a computer, in the way of the page); if the device cannot play it (decoder, memory), the
    // next smaller one; if none, the light version stays and the film works
    await engaged;
    // the version the connection can bring in time: the light one just measured it
    const cap = rate < 1e6 ? 1920 : rate < 2.5e6 ? 2560 : Infinity;
    const list = sharps.filter((x) => tall || x.w <= cap);
    for (const { src } of list.length ? list : sharps.slice(-1)) {
      if (src === light) return;
      if (typeof VideoDecoder !== 'undefined') {
        const r = await streamSharp(src);
        if (r === 'done') return;
        if (r === 'lost') return; // the connection dropped: the light version stays
        continue; // this device cannot decode it: the next smaller one
      }
      const b = await blobOf(src).catch(() => null);
      if (!b) return;
      const hd = await viewOf(await inMemory(b), 'tour__video tour__video--hd');
      if (!hd || !(await mount(hd, view.el))) continue;
      hd.el.classList.add('is-on');
      replaceBy(hd);
      return;
    }
  }
  function replaceBy(hd) {
    const old = view;
    view = hd;
    setTimeout(() => {
      old.el.remove();
      old.close();
    }, 900);
  }
  /**
   * The sharp version shown while it downloads (23 December 2026): each picture replaces the
   * light one as soon as it has arrived, instead of the whole film waiting for its last byte.
   * Resolves to 'done' (downloaded, the light version is gone), 'lost' or 'unplayable'.
   */
  async function streamSharp(src) {
    const canvas = document.createElement('canvas');
    canvas.className = 'tour__video tour__video--hd';
    canvas.setAttribute('aria-hidden', 'true');
    let failed = false;
    const drop = (why) => {
      sharp = null;
      canvas.remove();
      frames?.close();
      return why;
    };
    let frames = null;
    let file;
    try {
      file = await streamOf(src);
      stopDownload = file.stop;
      if (gone) return file.stop(), drop('lost');
      frames = await openFrames(file.buffer, canvas, { have: file.have, onError: () => ((failed = true), drop()) });
    } catch (err) {
      console.warn('[film] sharp version', err);
      return drop('lost');
    }
    if (!frames) return file.stop(), drop('unplayable');
    view.el.after(canvas);
    sharp = { el: canvas, frames, on: false, since: 0 };
    const complete = await file.done.then(() => true, () => false);
    if (failed) return 'unplayable';
    if (!complete) return drop('lost');
    // everything is there: it takes over for good once its picture is up
    await Promise.race([frames.ready(current).catch(() => {}), new Promise((r) => setTimeout(r, 4000))]);
    if (failed) return 'unplayable';
    sharp = null;
    canvas.classList.add('is-on');
    replaceBy({ el: canvas, show: (t) => frames.show(t), ready: (t) => frames.ready(t), close: () => frames.close() });
    return 'done';
  }
  /** a file read into memory as it downloads: resolved once its index is there */
  async function streamOf(url, onProgress) {
    const key = Object.keys(cutParts).find((k) => url.endsWith(k));
    let urls = key ? Array.from({ length: cutParts[key] }, (_, i) => asset(`${url}.p${i + 1}`)) : [url];
    const stop = new AbortController();
    const open = async (u) => {
      const res = await fetch(u, { signal: stop.signal });
      if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
      return res.body.getReader();
    };
    let reader = await open(urls[0]).catch((err) => {
      if (!key) throw err;
      urls = [url]; // the whole file if it is not cut (the local dev server)
      return open(url);
    });
    let head = new Uint8Array(0);
    let all = null;
    let got = 0;
    let part = 0;
    /** one more piece of the file; false at its end */
    const more = async () => {
      const { done, value } = await reader.read();
      if (done) {
        if (++part >= urls.length) return false;
        reader = await open(urls[part]);
        return true;
      }
      if (all) {
        const piece = value.subarray(0, all.length - got);
        all.set(piece, got);
        got += piece.length;
        onProgress?.(got / all.length);
      } else {
        const joined = new Uint8Array(head.length + value.length);
        joined.set(head);
        joined.set(value, head.length);
        head = joined;
      }
      return true;
    };
    while (!indexEnd(head)) if (!(await more())) throw new Error('mp4: no index');
    if (indexEnd(head) < 0) throw new Error('mp4: index at the end');
    const m = parseMp4(head.buffer);
    let size = 0;
    for (let i = 0; i < m.count; i++) size = Math.max(size, m.offset[i] + m.size[i]);
    all = new Uint8Array(size);
    got = Math.min(head.length, size);
    all.set(head.subarray(0, got));
    const done = (async () => {
      while (await more());
      if (got < size) throw new Error('mp4: cut short');
    })();
    done.catch(() => {});
    const whole = () => done.then(() => new Blob([all], { type: 'video/mp4' }));
    return { buffer: all.buffer, have: () => got, done, whole, stop: () => stop.abort() };
  }
  // the first scroll (a tab, a link to a chapter, the keyboard: all of them scroll)
  // (the visitor's own: not the few pixels the promotion band scrolls the page by to make its
  // room without a jump, marked `band-roll` by src/js/main.js)
  const engaged = new Promise((resolve) => {
    const band = () => document.documentElement.classList.contains('band-roll');
    if (scrollY > 0 && !band()) return resolve();
    const go = () => {
      if (band()) return;
      removeEventListener('scroll', go);
      resolve();
    };
    addEventListener('scroll', go, { passive: true });
  });
  // the download waits for the page itself (text, images), then for a sign of the visitor: a
  // touch, the mouse, the wheel, a key, a scroll, or PRESENCE_MS on the page. The opening image
  // stays on screen until the first scroll anyway, so nothing changes for the eye; but a visit
  // that leaves at once (or a robot, or a measuring tool) no longer downloads the 3.6 MB of the
  // light film, and the first screen never shares the connection with it (13 December 2026;
  // before, the download started as soon as the page had loaded)
  const PRESENCE_MS = 3000;
  const idle = (fn) => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 2000 }) : setTimeout(fn, 300));
  const signs = ['pointerdown', 'pointermove', 'touchstart', 'wheel', 'keydown', 'scroll'];
  const bandRoll = () => document.documentElement.classList.contains('band-roll');
  // a page opened lower down (a link to a chapter, the back button) is already a sign
  let present = scrollY > 0 && !bandRoll();
  let armed = false;
  let started = false;
  let timer = 0;
  const begin = () => {
    if (started) return;
    started = true;
    clearTimeout(timer);
    for (const t of signs) removeEventListener(t, onSign, true);
    load();
  };
  function onSign(e) {
    // (the page itself: not a carousel placing its first picture, nor the few pixels the promotion
    // band scrolls the page by, see `engaged` above)
    if (e.type === 'scroll' && (e.target !== document || bandRoll())) return;
    present = true;
    if (armed) begin();
  }
  for (const t of signs) addEventListener(t, onSign, { capture: true, passive: true });
  const arm = () => {
    armed = true;
    if (present) begin();
    else timer = setTimeout(begin, PRESENCE_MS);
  };
  if (document.readyState === 'complete') idle(arm);
  else addEventListener('load', () => idle(arm), { once: true });
  // iPhone: a video must have been started once by a touch before it accepts seeking
  const unlock = () => {
    if (!view) return; // nothing loaded yet: at the next touch
    const v = view.video;
    if (v) v.play().then(() => v.pause(), () => {});
    removeEventListener('touchstart', unlock);
  };
  addEventListener('touchstart', unlock, { passive: true });

  // ------------------------------------------------------------- the loop
  let current = timeAt(scrollY);
  let applied = current;
  // with a mouse (and motion allowed): the picture glides after the wheel
  const glide = matchMedia('(pointer: fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches ? pace.glide || 0 : 0;
  let last = 0;
  function seek(now = performance.now()) {
    if (!ready || !view) return;
    if (sharp) {
      // the sharp picture where it has arrived, the light one elsewhere
      const there = sharp.frames.covers(current);
      if (there) sharp.frames.show(current);
      const on = sharp.on ? there : there && sharp.frames.covers(Math.min(end, current + 0.5)) && sharp.frames.at(current);
      if (on !== sharp.on) {
        sharp.on = on;
        sharp.since = now;
        sharp.el.classList.toggle('is-on', on);
      }
      if (on && now - sharp.since > 900) return; // fully covered: the light one rests
    }
    view.show(current);
  }
  let running = false;
  let visible = false;
  function frame(now) {
    const target = timeAt(scrollY);
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    // the picture follows the scroll, gliding behind the wheel with a mouse; long jumps (tabs,
    // keyboard) cut straight there
    if (!glide || Math.abs(target - current) > 6) current = target;
    else {
      current += (target - current) * (1 - Math.exp(-dt / glide));
      if (Math.abs(target - current) < 0.003) current = target;
    }
    if (current !== applied) apply((applied = current));
    // the film takes over from the opening image as soon as the picture moves (while it
    // downloads: where its pictures have arrived)
    const behind = view?.reach ? current - view.reach(current) : 0;
    if (!ready && loaded && current > start + 0.01 && behind < 0.3) show();
    else if (ready && behind > 1.5) hide();
    seek();
    // while the video is loading and the visitor has gone past the opening, say so
    if (!ready) loading.hidden = current < start + 0.8;
    if (visible) requestAnimationFrame(frame);
    else running = false;
  }
  const wake = () => {
    if (running || !visible) return;
    running = true;
    last = 0;
    requestAnimationFrame(frame);
  };
  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    wake();
  }).observe(section);
  addEventListener('resize', () => {
    measure();
    wake();
  });
  apply(current);

  // ------------------------------------------------------------- tabs and in-page links
  section.addEventListener('click', (e) => {
    const a = e.target.closest('[data-film-at]');
    if (!a) return;
    e.preventDefault();
    measure();
    const y = scrollFor(Number(a.dataset.filmAt));
    const far = Math.abs(y - scrollY) > innerHeight * 3;
    scrollTo({ top: y, behavior: far || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    history.replaceState(null, '', a.getAttribute('href'));
  });
  // arriving with #chapitre-… in the address: go to that moment of the film
  const hash = location.hash.match(/^#chapitre-(.+)$/);
  if (hash) {
    const a = section.querySelector(`[data-tab="${CSS.escape(hash[1])}"]`);
    if (a) requestAnimationFrame(() => scrollTo({ top: scrollFor(Number(a.dataset.filmAt)) }));
  }
  section.classList.add('is-live');

  // another page takes the place of this one: the film stops, its memory is given back
  addEventListener(
    'monde:depart',
    () => {
      gone = true;
      visible = false;
      stopDownload?.();
      sharp?.frames?.close();
      view?.close();
      sharp = view = null;
      for (const t of signs) removeEventListener(t, onSign, true);
      clearTimeout(timer);
    },
    { once: true }
  );
}
