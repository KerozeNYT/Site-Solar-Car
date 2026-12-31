/**
 * The phone as a car window: the picture of its back camera inside a door, and a tinted glass over
 * it. The glass never closes completely: over its edge, the same view without film, to compare. It
 * goes up by itself like an electric window, then a finger lowers it and raises it.
 *
 * By day only: in the dark a phone brightens its picture, and a dark film would look clearer than it
 * is. The picture stays in the <video>: nothing is recorded, copied or sent. The camera goes off with
 * the box, with the page (hidden or left), and after a minute without a touch.
 */
import { clamp, smooth } from '../stage.js';
import { openBox } from './boite.js';
import { sheet } from './film.js';
import { glasses } from './verres.js';

const IDLE = 60000;
const GAP = 0.23; // how far the glass stays down, in parts of the window

async function camera() {
  const ask = (video) => navigator.mediaDevices.getUserMedia({ audio: false, video });
  try {
    return await ask({ facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30, max: 30 } });
  } catch (e) {
    if (e.name === 'OverconstrainedError') return ask(true);
    throw e;
  }
}

export function open({ box, calm, onFile }) {
  let stream = null;
  let gone = false;
  let idle = 0;
  const { dialog, close, $, step } = openBox(box, () => {
    gone = true;
    off();
    removeEventListener('pagehide', off);
    removeEventListener('resize', size);
    document.removeEventListener('visibilitychange', hidden);
  });
  const stage = $('.essai__stage');
  const pane = $('.essai__pane');
  const video = $('video');
  const glass = $('.essai__glass');
  const frame = $('.essai__stage > canvas');
  const say = JSON.parse($('script').textContent);

  // ---------------------------------------------------------------- on, off
  function off() {
    clearTimeout(idle);
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
    video.srcObject = null;
  }
  const go = (name) => {
    step(name);
    size();
  };
  const bad = (why) => {
    off();
    if (gone) return;
    $('[data-for=bad] .essai__title').textContent = say[why];
    $('[data-act=again]').hidden = why !== 'slept' && why !== 'busy';
    go('bad');
  };
  const hidden = () => document.hidden && stream && bad('slept');
  const touched = () => {
    clearTimeout(idle);
    if (stream) idle = setTimeout(() => bad('slept'), IDLE);
  };
  async function on() {
    go('wait');
    // some browsers never answer; if the visitor was only reading the question, the picture still comes
    const late = setTimeout(() => dialog.dataset.step === 'wait' && bad('missing'), 20000);
    try {
      const s = await camera();
      if (gone || document.hidden) return s.getTracks().forEach((t) => t.stop());
      stream = s;
      s.getVideoTracks()[0].addEventListener('ended', () => stream === s && bad('slept'));
      video.srcObject = s;
      await video.play();
    } catch (e) {
      return bad({ NotAllowedError: 'refused', SecurityError: 'refused', NotReadableError: 'busy', AbortError: 'busy' }[e.name] || 'missing');
    } finally {
      clearTimeout(late);
    }
    go('shade');
    place(1);
    glide(GAP, 1300);
    touched();
  }

  // ---------------------------------------------------------------- the door around the window
  function size() {
    const [W, H] = [stage.clientWidth, stage.clientHeight];
    const r = $('.essai__panel').getBoundingClientRect();
    dialog.style.setProperty('--panel', `${r.height}px`);
    // above the words on a phone, beside them on a wide screen
    const [w, h] = r.left > 60 ? [r.left, H] : [W, r.top];
    // (the label and the cross are on the door, above the glass, when there is room)
    const [x0, y0, x1, y1] = [15, h > 400 ? 68 : 14, w - 15, h - 30];
    pane.style.cssText = `left:${x0}px;top:${y0}px;width:${x1 - x0}px;height:${y1 - y0}px`;
    const dots = Math.min(devicePixelRatio || 1, 2);
    frame.width = W * dots;
    frame.height = H * dots;
    const g = frame.getContext('2d');
    g.scale(dots, dots);
    // the back door from inside: its rear pillar leans, its corners are round
    const lean = Math.min((x1 - x0) * 0.13, 70);
    const hole = (grow) => {
      const [a, b, c, d] = [x0 - grow, y0 - grow, x1 + grow, y1 + grow];
      const p = new Path2D();
      p.moveTo(a + lean + 60, b);
      p.arcTo(c, b, c, b + 40, 30 + grow);
      p.arcTo(c, d, c - 24, d, 20 + grow);
      p.arcTo(a, d, a + lean * 0.1, d - 60, 20 + grow);
      p.arcTo(a + lean, b, a + lean + 60, b, 48 + grow);
      p.closePath();
      return p;
    };
    const door = new Path2D();
    door.rect(0, 0, W, H);
    door.addPath(hole(0));
    const line = (grow, width, colour, blur = 0, shade = '') => {
      g.shadowBlur = blur * dots;
      g.shadowColor = shade || 'transparent';
      g.lineWidth = width;
      g.strokeStyle = colour;
      g.stroke(hole(grow));
    };
    // the shadow of the door on the glass
    g.save();
    g.clip(hole(0));
    line(5, 8, '#000', 24, 'rgba(0,0,0,.9)');
    g.restore();
    // the door, the daylight that spreads on it, more on its sill
    g.save();
    g.clip(door, 'evenodd');
    g.fillStyle = '#0c0d11';
    g.fillRect(0, 0, W, H);
    line(0, 10, '#2a2f37', 46, 'rgba(196,212,232,.5)');
    const sill = g.createLinearGradient(0, y1, 0, h);
    sill.addColorStop(0, 'rgba(214,226,240,.3)');
    sill.addColorStop(1, 'rgba(214,226,240,0)');
    g.shadowColor = 'transparent';
    g.fillStyle = sill;
    g.fillRect(0, y1, W, h - y1);
    // the rubber seal, and the thin light along it
    line(4, 9, '#050607');
    line(9, 1, 'rgba(226,236,248,.3)');
    g.restore();
  }

  // ---------------------------------------------------------------- the glass, up and down
  let at = 1;
  let asked = 0;
  const place = (y) => {
    at = y;
    glass.style.transform = `translateY(${y * 100}%)`;
  };
  const glide = (to, ms) => {
    cancelAnimationFrame(asked);
    const from = at;
    let t0 = 0;
    const next = (now) => {
      t0 ||= now;
      const t = calm ? 1 : clamp((now - t0) / ms);
      place(from + (to - from) * smooth(0, 1, t));
      if (t < 1) asked = requestAnimationFrame(next);
    };
    asked = requestAnimationFrame(next);
  };
  let hand = null;
  stage.addEventListener('pointerdown', (e) => {
    if (dialog.dataset.step !== 'shade' || hand) return;
    stage.setPointerCapture(e.pointerId);
    cancelAnimationFrame(asked);
    hand = { id: e.pointerId, y: e.clientY, at, far: 0 };
  });
  stage.addEventListener('pointermove', (e) => {
    if (hand?.id !== e.pointerId) return;
    const far = e.clientY - hand.y;
    hand.far = Math.max(hand.far, Math.abs(far));
    if (hand.far > 5) {
      dialog.classList.add('is-known');
      place(clamp(hand.at + far / pane.clientHeight, GAP, 1));
    }
  });
  const lift = (e) => {
    if (hand?.id !== e.pointerId) return;
    // a tap: all the way, like the button of the door
    if (hand.far <= 5 && e.type === 'pointerup') {
      dialog.classList.add('is-known');
      glide(at > 0.6 ? GAP : 1, 900);
    }
    hand = null;
  };
  stage.addEventListener('pointerup', lift);
  stage.addEventListener('pointercancel', lift);

  // ---------------------------------------------------------------- the buttons
  let vlt = '25';
  glasses(
    dialog,
    (T, near) => {
      vlt = near;
      glass.style.setProperty('--o', sheet(T).toFixed(3));
    },
    calm
  );
  dialog.addEventListener('pointerdown', touched, true);
  $('[data-act=again]').addEventListener('click', on);
  $('[data-act=quote]').addEventListener('click', (e) => {
    const q = new URLSearchParams({ prestation: 'vitres-teintees', config: `Vitres arrière en ${vlt}\u00a0%, vues à travers la caméra.` });
    e.currentTarget.href = `${e.currentTarget.pathname}?${q}`;
  });
  $('input[type=file]').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    close();
    onFile(file);
  });
  addEventListener('pagehide', off);
  addEventListener('resize', size);
  document.addEventListener('visibilitychange', hidden);
  on();
}
