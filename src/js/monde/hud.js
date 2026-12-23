/*
 * The instruments around the page: the chevrons of the workshop's walls as a progress rail, the
 * light switches of its four circuits, the free visit, the name of the car on show.
 */
const h = (html) => {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
};
const CIRCUITS = [
  ['hex', 'Hexagones', 1.05],
  ['vio', 'Cadre violet', 1],
  ['ins', 'Projecteurs', 0.8],
  ['day', 'Lumière du jour', 1],
];
const ICON = {
  light: '<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" d="m12 2.8 4.9 2.8v5.6L12 14l-4.9-2.8V5.6zM12 17v4M7.2 16.2 5 19.6M16.8 16.2l2.2 3.4"/></svg>',
  visit: '<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" d="M12 3 4 7.5v9L12 21l8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9"/></svg>',
  seat: '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" d="M8 4c2.200-.6 3.600.4 3.800 2.400l.8 7.100H8.200L6.600 6.300C6.300 5 6.900 4.300 8 4zM8.200 13.500 9 18h8.400c.9 0 1.600-.7 1.600-1.600 0-1-.7-1.700-1.700-1.800l-4.700-.6"/></svg>',
};

export function startHud(d) {
  const html = document.documentElement;
  const el = h(`<div class="hud" data-hud role="region" aria-label="L’atelier en 3D">
    <nav class="hud__rail" aria-label="Parties de la page"></nav>
    <div class="hud__dock">
      <button type="button" class="hud__btn" data-lights aria-expanded="false" aria-controls="hud-lights">${ICON.light}<span>Éclairage</span></button>
      <button type="button" class="hud__btn" data-visit>${ICON.visit}<span>Explorer l’atelier</span></button>
      <div class="hud__lights glass" id="hud-lights" hidden>
        <p class="console__k">Les lumières de l’atelier</p>
        ${CIRCUITS.map(([k, label]) => `<button type="button" class="switch" role="switch" aria-checked="true" data-k="${k}"><i></i><span>${label}</span></button>`).join('')}
        <button type="button" class="console__mini" data-auto>Éclairage automatique</button>
      </div>
    </div>
    <div class="hud__visit" hidden>
      <p><b>Visite libre</b><span class="only-mouse">Glissez pour tourner, molette pour approcher</span><span class="only-touch">Glissez pour tourner autour de la voiture</span></p>
      <button type="button" class="hud__btn" data-seat aria-pressed="false">${ICON.seat}<span>Monter à bord</span></button>
      <button type="button" class="btn btn--primary btn--sm" data-leave>Revenir à la page</button>
    </div>
    <p class="hud__credit" data-credit></p>
  </div>`);
  document.body.append(el);

  // ---- the lights
  const panel = el.querySelector('.hud__lights');
  const bulb = el.querySelector('[data-lights]');
  const auto = el.querySelector('[data-auto]');
  const sw = [...panel.querySelectorAll('.switch')];
  const show = () => {
    const L = d.lights || d.world.lightT;
    for (const s of sw) s.setAttribute('aria-checked', String(L[s.dataset.k] > 0.32));
    auto.disabled = !d.lights;
  };
  const open = (on) => {
    panel.hidden = !on;
    bulb.setAttribute('aria-expanded', String(on));
    if (on) show();
  };
  bulb.addEventListener('click', () => open(panel.hidden));
  document.addEventListener('click', (e) => !panel.hidden && !e.target.closest('.hud__dock') && open(false));
  el.addEventListener('keydown', (e) => e.key === 'Escape' && !panel.hidden && (open(false), bulb.focus()));
  panel.addEventListener('click', (e) => {
    const s = e.target.closest('.switch');
    if (!s) return;
    const L = d.world.lightT;
    d.lights ||= Object.fromEntries(CIRCUITS.map(([k, , v]) => [k, L[k] > 0.32 ? v : 0]));
    const c = CIRCUITS.find((x) => x[0] === s.dataset.k);
    d.lights[c[0]] = d.lights[c[0]] ? 0 : c[2];
    if (c[0] === 'hex' && d.lights.hex) d.world.ignite(1.1);
    d.apply();
    show();
  });
  auto.addEventListener('click', () => {
    d.lights = null;
    d.apply();
    show();
  });

  // ---- the free visit
  const v = el.querySelector('.hud__visit');
  const seat = el.querySelector('[data-seat]');
  const visit = el.querySelector('[data-visit]');
  const others = () => [document.getElementById('contenu'), document.querySelector('.site-footer'), document.querySelector('.site-header'), document.querySelector('.action-bar')].filter(Boolean);
  const go = (on) => {
    d.visit(on);
    v.hidden = !on;
    open(false);
    others().forEach((x) => (x.inert = on));
    seat.setAttribute('aria-pressed', 'false');
    seat.hidden = d.world.cars.current?.id !== 'coupe';
    (on ? v.querySelector('[data-leave]') : visit).focus({ preventScroll: true });
  };
  visit.addEventListener('click', () => go(true));
  v.querySelector('[data-leave]').addEventListener('click', () => go(false));
  addEventListener('keydown', (e) => e.key === 'Escape' && d.visiting && go(false));
  seat.addEventListener('click', () => {
    const on = !d.v.inside;
    d.v.inside = on ? 1 : 0;
    if (on) {
      d.v.a = Math.PI;
      d.v.e = d.tall ? 0.72 : 0.45;
    }
    seat.setAttribute('aria-pressed', String(on));
    seat.querySelector('span').textContent = on ? 'Descendre' : 'Monter à bord';
    d.apply();
  });

  // ---- the rail: one chevron for each part of the page
  const rail = el.querySelector('.hud__rail');
  d.rail = () => {
    rail.replaceChildren(
      ...d.stations.map((s, i) => {
        const title = (s.el.querySelector('h1, h2')?.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60);
        const b = h('<button type="button" class="hud__chev"><svg viewBox="0 0 14 20" width="11" height="16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="m3 2.500 7 7.500-7 7.500"/></svg><span></span></button>');
        b.querySelector('span').textContent = title || (i ? 'Suite' : 'Haut de page');
        b.addEventListener('click', () => {
          const y = i ? s.el.getBoundingClientRect().top + scrollY + Math.min(0, (s.el.offsetHeight - innerHeight) / 2) - 0 : 0;
          scrollTo({ top: Math.max(0, i ? Math.max(y, s.el.getBoundingClientRect().top + scrollY - 40) : 0), behavior: d.calm ? 'auto' : 'smooth' });
        });
        s.chev = b;
        return b;
      })
    );
  };
  d.onStation = (st) => {
    let past = true;
    for (const s of d.stations) {
      if (s === st) past = false;
      s.chev?.classList.toggle('is-past', past);
      s.chev?.toggleAttribute('aria-current', s === st);
    }
    credit();
  };

  // ---- the car's credit (its author's licence asks for it wherever the car is shown)
  const c = el.querySelector('[data-credit]');
  const foot = document.querySelector('.site-footer__credit');
  const plain = (t) => t.replace(/\s+/g, ' '); // the pages have French non-breaking spaces
  const credit = () => {
    const car = d.world.cars.current;
    const text = car?.credit?.text || car?.credit;
    // on a job's page: the car of the photos is the customer's, the one in 3D is ours
    const inside = d.page.hero === 'stars/hero';
    const near = d.page.sky ? ', avec un ciel aux couleurs proches de celles des photos' : inside ? '' : ', dans une teinte proche de celle des photos';
    const note = d.page.job ? `En 3D : ${inside ? 'l’habitacle d’une' : 'une'} voiture de démonstration${near}.` : '';
    if (!text || c.dataset.t === text + note) return;
    c.dataset.t = text + note;
    c.innerHTML = note ? '<span class="hud__note"></span>' : '';
    if (note) c.firstChild.textContent = note;
    c.append(text);
    // at the foot of the page too (phones): the cars seen during the visit, one after the other
    if (foot && !plain(foot.textContent).includes(plain(text))) foot.append(document.createElement('br'), text);
  };
  setInterval(credit, 1500);
  credit();
  d.rail();
  if (d.active) d.onStation(d.active);
  html.classList.add('has-hud');
  return el;
}
