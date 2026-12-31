// Advertising measurement (docs/PUBLICITE.md): the cookie banner, then the Meta pixel and the
// Google Ads tag once the visitor accepts. Nothing is loaded before that, nor when refused.
// The question is asked once the visitor has gone past the first screen: that one keeps its title,
// its price and its buttons.
// The site's events (window.sc37Events, `sc37:event`: see main.js) become the ads' conversions.

const KEY = 'sc37-cookies';
// a choice is kept 6 months, then asked again (CNIL recommendation)
const KEEP = 182 * 24 * 3600 * 1000;

function readChoice() {
  try {
    const c = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (c && (c.v === 'oui' || c.v === 'non') && Date.now() - c.at < KEEP) return c.v;
  } catch {}
  return null;
}
function saveChoice(v) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ v, at: Date.now() }));
  } catch {}
}

/** a conversion is counted once per payment, even when its page is shown again */
function firstTime(id) {
  if (!id) return true;
  try {
    const k = `sc37-conv-${id}`;
    if (localStorage.getItem(k)) return false;
    localStorage.setItem(k, '1');
  } catch {}
  return true;
}

function script(src) {
  const s = document.createElement('script');
  s.async = true;
  s.src = src;
  document.head.appendChild(s);
}

function loadMeta(id) {
  if (window.fbq) return;
  // Meta's loader, written out (no inline script: the Content-Security-Policy forbids them)
  const f = (window.fbq = function () {
    f.callMethod ? f.callMethod.apply(f, arguments) : f.queue.push(arguments);
  });
  if (!window._fbq) window._fbq = f;
  f.push = f;
  f.loaded = true;
  f.version = '2.0';
  f.queue = [];
  script('https://connect.facebook.net/fr_FR/fbevents.js');
  window.fbq('init', id);
  window.fbq('track', 'PageView');
}

function loadGoogle(id) {
  if (window.gtag) return;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () {
    window.dataLayer.push(arguments);
  };
  window.gtag('js', new Date());
  window.gtag('config', id);
  script(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`);
}

/** one site event → the matching Meta event and Google Ads conversion */
function send(cfg, ev) {
  const fbq = cfg.meta && window.fbq;
  const gtag = cfg.gads && window.gtag;
  const money = ev.value ? { value: Number(ev.value), currency: 'EUR' } : {};
  const gconv = (label, extra = {}) => {
    if (gtag && cfg.labels?.[label]) gtag('event', 'conversion', { send_to: `${cfg.gads}/${cfg.labels[label]}`, ...money, ...extra });
  };
  switch (ev.name) {
    case 'appel':
      fbq?.('track', 'Contact', { content_name: 'telephone' });
      gconv('appel');
      break;
    case 'whatsapp':
    case 'instagram':
      fbq?.('track', 'Contact', { content_name: ev.name });
      break;
    case 'demande_envoyee':
      fbq?.('track', 'Lead', { content_name: 'devis' });
      gconv('devis');
      break;
    case 'rdv_confirme':
      if (!firstTime(ev.id)) break;
      fbq?.('track', 'Schedule', { content_name: ev.service || 'rendez-vous', ...money }, ev.id ? { eventID: `rdv-${ev.id}` } : undefined);
      gconv('rdv', ev.id ? { transaction_id: ev.id } : {});
      break;
    case 'cadeau_achete':
      if (!firstTime(ev.id)) break;
      fbq?.('track', 'Purchase', { content_name: 'carte cadeau', content_type: 'product', ...money }, ev.id ? { eventID: `cadeau-${ev.id}` } : undefined);
      gconv('cadeau', ev.id ? { transaction_id: ev.id } : {});
      break;
    case 'simulateur_3d':
      // people who played with a simulator: a warm audience to show the ads to again
      fbq?.('trackCustom', 'Simulateur3D', { content_name: ev.service || ev.sim || '' });
      break;
  }
}

function start(cfg) {
  if (cfg.meta) loadMeta(cfg.meta);
  if (cfg.gads) loadGoogle(cfg.gads);
  // pages worth an audience of their own (retargeting): the gift card and the booking
  if (window.fbq && /^\/(carte-cadeau|reservation)\/$/.test(location.pathname)) {
    window.fbq('track', 'ViewContent', { content_name: location.pathname.slice(1, -1) });
  }
  // the events of this page that happened before the choice, then the next ones
  for (const ev of window.sc37Events || []) send(cfg, ev);
  addEventListener('sc37:event', (e) => send(cfg, e.detail));
}

function banner(cfg, onChoice) {
  document.querySelector('.cookie-bar')?.remove();
  const bar = document.createElement('div');
  bar.className = 'cookie-bar';
  bar.setAttribute('role', 'dialog');
  bar.setAttribute('aria-label', 'Cookies');
  bar.innerHTML = `<p class="cookie-bar__text"><b>Cookies.</b> Avec votre accord, nous utilisons ${[cfg.meta && 'le pixel Meta', cfg.gads && 'Google Ads'].filter(Boolean).join(' et ')} pour mesurer nos publicités et les montrer aux personnes intéressées. <a href="/mentions-legales/#confidentialite">En savoir plus</a></p>
<div class="cookie-bar__actions"><button type="button" class="btn btn--ghost" data-choice="non">Refuser</button><button type="button" class="btn btn--primary" data-choice="oui">Accepter</button></div>`;
  bar.addEventListener('click', (e) => {
    const b = e.target.closest('[data-choice]');
    if (!b) return;
    saveChoice(b.dataset.choice);
    bar.remove();
    onChoice(b.dataset.choice);
  });
  document.body.appendChild(bar);
}

export function startAds(cfg) {
  if (!cfg || !(cfg.meta || cfg.gads)) return;
  // no ads tags for automated browsers (page tests, robots)
  if (navigator.webdriver) return;
  let started = false;
  const go = (v) => {
    if (v === 'oui' && !started) {
      started = true;
      start(cfg);
    }
    // a withdrawn consent stops the tags at the next page (they are no longer loaded)
  };
  const choice = readChoice();
  if (choice) go(choice);
  else {
    const past = () => {
      if (scrollY < innerHeight * 0.8) return;
      removeEventListener('scroll', past);
      if (!document.querySelector('.cookie-bar')) banner(cfg, go);
    };
    addEventListener('scroll', past, { passive: true });
  }
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-cookie-prefs]')) banner(cfg, go);
  });
}
