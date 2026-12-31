/**
 * Where a seasonal effect lives (snow.js, fireworks.js): over the top of a page, never over a scene nor
 * over the text being read. On an ordinary page it fills the screen and fades as soon as the visitor goes
 * down; on a page whose scene begins higher than that, it only fills what is above the scene and goes away
 * with it. Then it draws nothing any more: the phone is at rest. It comes back with the top of the page. A
 * hidden tab draws nothing either.
 */
let mark = null; // seen: the effect is on

/** gives the effect its place, and says how high it is (0: this page has no room for it). To call again
 *  when the window changes */
export function sky(host, canvas) {
  const scene = document.querySelector('main [data-scene]');
  const top = scene ? Math.round(scene.getBoundingClientRect().top + scrollY) : Infinity;
  const above = top < innerHeight * 1.7;
  const H = above ? Math.min(top, innerHeight) : innerHeight;
  if (!mark) {
    mark = document.createElement('i');
    mark.className = 'page-top page-top--saison';
    mark.setAttribute('aria-hidden', 'true');
    document.body.prepend(mark);
  }
  mark.style.height = above ? `${Math.max(0, H - 60)}px` : '';
  host.style.cssText = above ? `position: absolute; bottom: auto; height: ${H}px` : '';
  canvas.style.webkitMaskImage = canvas.style.maskImage = above ? 'linear-gradient(#000 calc(100% - 56px), transparent)' : '';
  return H < 170 ? 0 : H;
}

export function overTheTop(canvas, start, stop) {
  let there = false;
  let timer = 0;
  const set = () => {
    clearTimeout(timer);
    canvas.classList.toggle('is-out', !there);
    if (document.hidden) stop();
    else if (there) start();
    else timer = setTimeout(stop, 700);
  };
  new IntersectionObserver((all) => {
    there = all[all.length - 1].isIntersecting;
    set();
  }).observe(mark);
  document.addEventListener('visibilitychange', set);
}
