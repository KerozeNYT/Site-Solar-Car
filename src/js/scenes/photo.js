/**
 * « Essayez sur votre voiture »: the tint on the visitor's own photo, or live through the camera.
 * This file is only the way in: the buttons, and a golden tape laid by an invisible finger around
 * the rear window of a real photo of the workshop. The rest comes on a touch, full screen:
 *   photo/outil.js    the photo: a loop around a window, the tint, the picture to keep
 *   photo/camera.js   the phone as a window
 * The photo and the camera stay on the device: nothing here talks to a server.
 */
import { clamp, smooth } from './stage.js';

/** the browsers inside the social apps: they give no camera to a page, or never answer */
const IN_APP = /Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|Snapchat|Pinterest|LinkedInApp|Line\//i;

export async function start(sec, { calm = false } = {}) {
  const $ = (s) => sec.querySelector(s);
  const inApp = IN_APP.test(navigator.userAgent);
  const box = (name) => $(`template[data-box="${name}"]`);
  // the tool is fetched as soon as a hand is on a button: it is there before the photo
  const tool = () => import('./photo/outil.js');
  const camera = () => import('./photo/camera.js');
  let counted = false;
  const count = () => counted || ((counted = true), dispatchEvent(new CustomEvent('sc37:scene', { detail: 'photo' })));
  const open = async (file) => {
    if (!file) return;
    count();
    try {
      (await tool()).open(file, { box: box('photo'), calm, inApp, onFile: open });
    } catch (e) {
      // the line dropped: the way to the quote form, which takes photos, comes back
      console.warn('[photo]', e);
      sec.classList.remove('is-live');
    }
  };
  for (const input of sec.querySelectorAll('input[type=file]')) {
    input.addEventListener('change', () => {
      open(input.files[0]);
      input.value = ''; // the same photo can be chosen again
    });
    for (const e of ['pointerdown', 'focus']) input.closest('label').addEventListener(e, () => tool().then((m) => m.ready()), { once: true, capture: true });
  }

  const live = $('[data-photo-live]');
  if (live) live.hidden = !navigator.mediaDevices?.getUserMedia || !matchMedia('(pointer: coarse)').matches || inApp;
  live?.addEventListener('pointerdown', camera, { once: true });
  live?.addEventListener('click', async () => {
    count();
    (await camera()).open({ box: box('camera'), calm, onFile: open });
  });

  // a photo dropped on the section, with a mouse
  const over = (on) => sec.classList.toggle('is-over', on);
  sec.addEventListener('dragover', (e) => {
    if (![...e.dataTransfer.items].some((i) => i.kind === 'file')) return;
    e.preventDefault();
    over(true);
  });
  sec.addEventListener('dragleave', (e) => e.relatedTarget && sec.contains(e.relatedTarget) ? 0 : over(false));
  sec.addEventListener('drop', (e) => {
    e.preventDefault();
    over(false);
    open(e.dataTransfer.files[0]);
  });

  $('.photo__ways').hidden = false;
  sec.classList.add('is-live');
  if (!calm) lay($('.photo__frame'));
}

// a loop as a finger draws it, and the outline the tool found from it (the path of the page)
const LOOSE =
  '978 582 957 564 937 547 916 530 894 515 871 500 848 487 823 477 797 469 771 463 744 461 717 462 691 464 664 467 637 470 610 471 583 472 556 473 530 473 503 474 476 476 449 479 423 485 399 497 379 514 363 536 358 562 359 588 367 614 382 636 400 656 420 674 441 691 462 707 484 722 506 738 528 753 550 769 572 784 594 800 617 814 641 826 666 836 692 843 718 847 745 848 772 847 799 845 825 841 852 837 878 832 905 827 931 822 957 816 984 810 1009 802 1033 790 1053 772 1066 749 1071 723 1069 696 1058 672 1043 650 1026 629';

/** the tape, once: drawn by a hand, then tightened on the edge of the glass */
function lay(frame) {
  const paths = [...frame.querySelectorAll('path')];
  const points = (t) => t.match(/\d+ \d+/g).map((p) => p.split(' ').map(Number));
  const tight = points(paths[0].getAttribute('d'));
  const loose = points(LOOSE);
  const n = tight.length;
  const write = (p, end) => paths.forEach((el) => el.setAttribute('d', `M${p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}${end}`));
  const at = (t) => {
    if (t < 0) return write(loose.slice(0, 2), '');
    if (t < 1.5) {
      // a hand starts slowly, runs, slows down
      const f = smooth(0, 1, t / 1.5) * (n - 1);
      const i = Math.min(n - 2, Math.floor(f));
      const [a, b] = [loose[i], loose[i + 1]];
      return write([...loose.slice(0, i + 1), [a[0] + (b[0] - a[0]) * (f - i), a[1] + (b[1] - a[1]) * (f - i)]], '');
    }
    // the tape lets go of the finger and snaps on the edge, a hair too far, then back
    const u = clamp((t - 1.62) / 0.55);
    const s = u && 1 - (1 - u) ** 3 * Math.cos(u * 5.2);
    write(loose.map(([x, y], i) => [x + (tight[i][0] - x) * s, y + (tight[i][1] - y) * s]), u ? 'Z' : '');
  };
  at(-1);
  frame.classList.add('is-bare');
  const io = new IntersectionObserver(
    (seen) => {
      if (!seen.at(-1).isIntersecting) return;
      io.disconnect();
      frame.classList.remove('is-bare');
      let t0 = 0;
      const step = (now) => {
        t0 ||= now;
        const t = (now - t0) / 1000 - 0.25;
        at(t);
        if (t < 2.2) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    },
    { threshold: 0.7 }
  );
  io.observe(frame);
}
