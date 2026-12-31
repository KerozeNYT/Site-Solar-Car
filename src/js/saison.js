/**
 * Where a seasonal effect lives (snow.js, fireworks.js): over the top of a page. It fades as soon as
 * the visitor goes down, then draws nothing any more: nothing passes over the text being read nor
 * over a scene, and the phone is at rest. It comes back with the top of the page. A hidden tab draws
 * nothing either.
 */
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
  const mark = document.createElement('i');
  mark.className = 'page-top page-top--saison';
  mark.setAttribute('aria-hidden', 'true');
  document.body.prepend(mark);
  new IntersectionObserver((all) => {
    there = all[all.length - 1].isIntersecting;
    set();
  }).observe(mark);
  document.addEventListener('visibilitychange', set);
}
