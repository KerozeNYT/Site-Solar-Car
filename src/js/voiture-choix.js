/**
 * The choice of the visitor's car (voiture.js): one field, in the wide letters of the scenes. At each
 * letter the car of the workshop takes the shape of the first answer (« golf », then « golf sw »: the
 * roof stretches), its name and its price come on the golden tape; the other answers follow. Nothing
 * typed: the ten shapes. A car that is not in the list keeps the name typed and takes a shape.
 * Loaded when it opens, with the list (voiture-liste.js), the drawings (silhouettes.js) and its styles.
 */
import css from '../styles/scenes/voiture-choix.css?texte';
import { tintVehicles } from '../../content/pricing.js';
import { alsoSaid, car, setCar, prices, euros } from './voiture.js';
import { find, ofShape } from './voiture-liste.js';
import { SHAPES, silhouette, wheelOf } from './silhouettes.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;
const esc = (t) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
/** « Série » as « serie », letter for letter */
const flat = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const cost = (c) => (prices(c.type) ? euros(prices(c.type).rear) : 'sur devis');
/** the drawing of a car: its shape, or the closest one when its price is on quote */
const drawn = (c) => (c.type !== 'devis' ? c.type : /Tesla/.test(c.name) ? 'tesla' : /Smart/.test(c.name) ? 'petite-citadine' : 'coupe');

/** the hexagon ceiling of the workshop, seen from the ground: a honeycomb in perspective, thinner and
 *  darker as it goes away; drawn wide and faint, then thin and bright (a glow without any filter) */
function ceiling() {
  const rows = ['', '', '', ''];
  const at = (x, z) => `${Math.round(520 + (520 * x) / z)} ${Math.round(200 - 598 / z)}`;
  for (let j = 0; j < 11; j++)
    for (let i = -9 - j; i < 10 + j; i++) {
      const x = 1.074 * (i + (j % 2) / 2);
      const z = 0.9 + 0.93 * j;
      for (const [u, v] of [[0, j ? -0.62 : -0.4], [0.537, 0.31], [-0.537, 0.31]]) rows[j < 1 ? 0 : j < 2 ? 1 : j < 4 ? 2 : 3] += `M${at(x, z)}L${at(x + u, z + v)}`;
    }
  return [[7, 0.05], [3.4, 0.1], [1, 1]].map(([wide, faint]) => rows.map((d, k) => `<path d="${d}" stroke-width="${[11, 7, 4.4, 2.6][k] * wide}" opacity="${faint}"/>`).join('')).join('');
}

/** the large drawing: from one shape to another, its outline moves point by point */
function stage(el) {
  el.innerHTML = silhouette('citadine')
    .replace('viewBox="0 0 1040 424"', 'viewBox="-60 -250 1160 672" preserveAspectRatio="xMidYMax slice"')
    .replace('<path', `<g class="auto__ceiling">${ceiling()}</g><path`);
  const all = (x) => el.querySelectorAll(`.sil__${x}`);
  const [body, light, front, rear] = ['body', 'light', 'front', 'rear'].map((x) => all(x)[0]);
  const points = ([top, , , a, b, r]) => [...top.match(/-?\d+/g).map(Number), a, b, r];
  let shown = 'citadine';
  let at = points(SHAPES[shown]);
  let frame = 0;
  const draw = () => {
    const d = `M${at[0]} ${at[1]}c${at.slice(2, 50).map((n) => n.toFixed(1)).join(' ')}`;
    light.setAttribute('d', d);
    body.setAttribute('d', `${d}z`);
    const r = at[52];
    for (const [name, set] of Object.entries(wheelOf(r)))
      all(name).forEach((el, i) => {
        for (const [k, v] of Object.entries({ cx: at[50 + i], cy: 420 - r, ...set })) el.setAttribute(k, v);
      });
  };
  return (type, now) => {
    if (type === shown) return;
    shown = type;
    cancelAnimationFrame(frame);
    const from = at;
    const to = points(SHAPES[type]);
    const start = performance.now();
    el.classList.add('is-turning');
    const step = (t) => {
      const k = calm || now ? 1 : Math.min(1, Math.max(0, (t - start) / 380));
      at = to.map((n, i) => n + (from[i] - n) * (1 - k) ** 3);
      draw();
      if (k < 1) return (frame = requestAnimationFrame(step));
      front.setAttribute('d', SHAPES[type][1]);
      rear.setAttribute('d', SHAPES[type][2]);
      el.classList.remove('is-turning');
    };
    step(start);
  };
}

let box;
let show;
let opener;
function build() {
  document.head.append(Object.assign(document.createElement('style'), { textContent: css }));
  box = document.createElement('dialog');
  box.className = 'auto';
  box.setAttribute('aria-labelledby', 'auto-titre');
  // (the lacquer, lit from above: one gradient for all the drawings)
  box.innerHTML = `<svg class="auto__lacquer" aria-hidden="true"><linearGradient id="laque" x2="0" y2="1"><stop stop-color="#3b4250"/><stop offset=".5" stop-color="#1b1f27"/><stop offset="1" stop-color="#0c0e12"/></linearGradient><linearGradient id="neon" gradientUnits="userSpaceOnUse" x1="0" y1="-150" x2="0" y2="132"><stop stop-color="#f2f4f8"/><stop offset="1" stop-color="#8b93a3" stop-opacity="0"/></linearGradient></svg><form class="auto__form">
<div class="auto__head"><h2 id="auto-titre" tabindex="-1" autofocus>Votre voiture</h2><button type="button" class="auto__close" aria-label="Fermer"></button></div>
<div class="auto__field giant"><span class="auto__ghost" aria-hidden="true"><i></i><b></b></span><input id="auto-nom" type="text" aria-label="Marque et modèle" aria-describedby="auto-prix" autocomplete="off" autocorrect="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" maxlength="40" placeholder="Golf, 3008…"></div>
<p class="auto__note" id="auto-prix">Prix des vitres arrière teintées, pose comprise, confirmé à l’atelier.</p>
<p role="status"></p>
<div class="auto__found"><div><button type="button" class="auto__best" data-i="0"><span class="auto__stage" aria-hidden="true"></span><span class="tape"><span class="auto__name"><b></b><small></small></span><span class="tape__price"></span><span class="auto__go"></span></span></button>
<p class="auto__detail"></p></div>
<div><ul class="auto__list"></ul><button type="button" class="auto__other">Pas la vôtre ? Choisissez sa forme</button></div></div>
<fieldset class="auto__shapes"><legend></legend>${tintVehicles
    .map((v, i) => `<button type="button" data-type="${v.id}" style="--i:${i}">${silhouette(v.id)}<b>${v.label}</b><small>${v.wholeRear ? '' : [...v.models].sort((a, b) => a.length - b.length)[0]}</small><span class="auto__price">${cost({ type: v.id })}</span></button>`)
    .join('')}</fieldset>
<p class="auto__foot"><span>Gardée 90 jours ici, jamais envoyée sans vous.</span> <button type="button" class="auto__forget">L’oublier</button></p>
</form>`;
  document.body.append(box);
  const $ = (s) => box.querySelector(s);
  const form = $('form');
  const input = $('input');
  const said = $('[role="status"]');
  const turn = stage($('.auto__stage'));
  let found = [];
  let timer = 0;

  /** state: '' (nothing typed), found, none (not in the list), known (the car already said) */
  show = (state, cars = find(input.value, 7)) => {
    const typed = input.value.trim();
    const [first, ...others] = (found = cars);
    const was = form.dataset.state;
    state ||= first ? 'found' : typed.length > 1 ? 'none' : '';
    form.dataset.state = state;
    input.parentNode.style.setProperty('--n', input.value.length || 1);
    // the end of the word, in grey behind the letters typed
    const rest = first && typed.length > 1 && state === 'found' ? [first.model, first.name].find((n) => flat(n).startsWith(flat(input.value))) : '';
    $('.auto__ghost i').textContent = rest ? input.value : '';
    $('.auto__ghost b').textContent = rest && rest.length < 15 ? rest.slice(input.value.length) : '';
    if (first) {
      const p = prices(first.type);
      turn(drawn(first), !/found|known/.test(was));
      $('.auto__name b').textContent = first.model;
      $('.auto__name').classList.toggle('is-long', first.model.length > 14);
      $('.auto__name small').textContent = [first.make, alsoSaid(first)].filter(Boolean).join(' · ');
      $('.tape__price').textContent = cost(first);
      $('.auto__detail').textContent = p ? `Vitres arrière teintées, pose comprise. ${euros(p.all)} avec les deux vitres avant. Prix confirmé à l’atelier.` : 'Pour cette voiture, le prix se fait sur devis, gratuit.';
    }
    form.classList.toggle('is-only', !others.length);
    $('.auto__list').innerHTML = others
      .map((c, i) => `<li><button type="button" data-i="${i + 1}">${silhouette(drawn(c))}<span class="auto__name"><b>${esc(c.model)}</b><small>${esc([c.make, alsoSaid(c)].filter(Boolean).join(' · '))}</small></span><span class="auto__price">${cost(c)}</span></button></li>`)
      .join('');
    $('legend').textContent = state === 'none' ? 'Sa forme' : 'Ou sa forme';
    input.placeholder = state === 'known' ? 'Une autre ?' : 'Golf, 3008…';
    // read out once the typing rests; seen when the car is not in the list
    clearTimeout(timer);
    const say = () => (said.textContent = state === 'none' ? `« ${typed} » n’est pas dans notre liste. Sa forme suffit pour voir le prix.` : state === 'found' ? `${found.length > 1 ? `${found.length} voitures. ` : ''}${first.name}, ${cost(first)}.` : '');
    if (state === 'found') timer = setTimeout(say, 700);
    else say();
  };
  const pick = (c) => {
    box.close();
    setCar(c);
  };
  input.addEventListener('input', () => show());
  box.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (e.target === box || b?.className === 'auto__close') box.close(); // the cross, or beside the window
    else if (!b) return;
    else if (b.dataset.i) form.dataset.state === 'known' ? box.close() : pick(found[b.dataset.i]);
    else if (b.dataset.type) pick(ofShape(b.dataset.type, input.value.trim().length > 1 ? input.value : ''));
    else if (b.className === 'auto__forget') pick(null);
    else if (b.className === 'auto__other') {
      show('none', []);
      said.textContent = 'Sa forme suffit pour voir le prix.';
      $('[data-type]').focus();
    }
  });
  box.addEventListener('keydown', (e) => {
    const way = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!way) return;
    const all = [input, ...box.querySelectorAll('[data-i], [data-type]')].filter((x) => x.offsetParent);
    const to = all[all.indexOf(document.activeElement) + way];
    if (!to) return;
    e.preventDefault();
    to.focus();
  });
  // « Entrée », « OK »: the first car; not in the list, the shapes (on a phone they come out from under
  // the keyboard). No button of this form may submit it, or that key would press it
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (found[0]) form.dataset.state === 'known' ? box.close() : pick(found[0]);
    else if (matchMedia('(pointer: fine)').matches) $('[data-type]').focus();
    else input.blur();
  });
  box.addEventListener('close', () => {
    root.classList.remove('has-dialog');
    opener?.focus({ preventScroll: true });
  });
  // above the keyboard of a phone: the window is as high as what is still seen
  const fit = () => box.style.setProperty('--vue', `${Math.round(visualViewport.height)}px`);
  window.visualViewport?.addEventListener('resize', fit);
  return input;
}

let field;
export function openChoice(from) {
  field ||= build();
  opener = from;
  const c = car();
  field.value = '';
  // the car already said is there, on its tape
  if (c) show('known', [{ ...c, model: c.short, make: c.name.endsWith(c.short) ? c.name.slice(0, -c.short.length).trim() : '' }]);
  else show('', []);
  root.classList.add('has-dialog');
  box.showModal();
  box.scrollTop = 0;
  // (the keyboard of a phone hides the shapes: it only comes when the field is touched)
  if (matchMedia('(pointer: fine)').matches) field.focus();
}
