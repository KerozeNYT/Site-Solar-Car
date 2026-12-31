import { bookingRules as R, quote, amountDue, formatDuration, formatEuros, withDiscount, referralCode, discountFor, bookableVehicles, holdsRearWindow, itemName } from '../../content/booking.js';
import { jobSpan, utcToZoned } from '../../booking/schedule.js';
import { deadlineText, runCountdown } from './countdown.js';
import { isGiftCode } from '../../content/offers.js';
import { sayWrong, wrong } from './champs.js';
import { kept, shadeNote } from './voiture-connue.js';

/**
 * Online booking (/reservation/): 1. the service, priced as it is chosen (content/booking.js, the
 * same figures the server checks); 2. a free slot, read from the booking server (booking/,
 * Google Calendar); 3. contact details; 4. a deposit of 30 % or the total, paid on Stripe's page.
 * Back from that page without having paid, the visitor finds the slot they had chosen, free again.
 */
const DAY = 86400000;
// the site may live in a sub-folder (GitHub Pages preview): the part of the address before /reservation/
const base = () => location.pathname.slice(0, location.pathname.indexOf('reservation/')) || '/';
const pad = (n) => String(n).padStart(2, '0');
const dateLabel = (date, opts = { weekday: 'long', day: 'numeric', month: 'long' }) => new Intl.DateTimeFormat('fr-FR', { ...opts, timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`)).replace(/\b1 (?=[a-zéû])/, '1er ');
const hour = (t) => t.replace(/^0/, '').replace(':', '\u00a0h\u00a0');
const store = {
  get(k) {
    try {
      return JSON.parse(sessionStorage.getItem(k) || 'null');
    } catch {
      return null;
    }
  },
  set(k, v) {
    try {
      sessionStorage.setItem(k, JSON.stringify(v));
    } catch {
      /* private browsing: nothing kept */
    }
  },
};

export function startBooking(root) {
  const api = root.dataset.api;
  const form = root.querySelector('form');
  const $ = (s) => root.querySelector(s);
  const $$ = (s) => [...root.querySelectorAll(s)];
  const steps = Object.fromEntries($$('[data-step]').map((f) => [f.dataset.step, f]));
  const value = (name) => form.elements[name]?.value ?? '';
  let said = kept(); // the visitor's car, said on another page or on this one
  const checked = (name) => $$(`input[name="${name}"]:checked`).map((i) => i.value);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let slot = null; // { date, time }
  let lastKey = '';
  let lastQuote = null; // the price shown
  let referral = null; // a code checked by the server: { code, kind, label, amount | percent, services }
  let gift = null; // a gift card checked by the server: { code, balance, expires }
  let freeing = null; // a payment page left halfway, being closed: the server is asked nothing else before
  let back = false; // its slot is being looked for again: the payment waits
  let moves = 0; // the days, hours and lengths chosen since: what the visitor does wins
  const priced = (c) => {
    const q = quote(c);
    return withDiscount(q, discountFor(q, referral));
  };
  const round2 = (n) => Math.round(n * 100) / 100;
  /** what the gift card pays and what is left to pay now, for a mode (the server's own sums,
   *  booking/worker.js): the card goes first, up to the total; under 0,50 € nothing is asked */
  const withGift = (q, mode) => {
    const g = gift && !q.error ? round2(Math.min(gift.balance, q.total)) : 0;
    let now = q.error ? 0 : Math.max(0, round2(amountDue(q, mode) - g));
    if (now < 0.5) now = 0;
    return { g, now, rest: q.error ? 0 : Math.max(0, round2(q.total - g - now)) };
  };

  // ------------------------------------------------------------- the configuration
  function config() {
    const svc = checked('svc');
    const c = {};
    if (svc.includes('tint')) {
      c.tint = { vehicle: value('vehicle'), formula: value('formula') };
      // a rear window that runs into the roof (Tesla Model 3): up to the factory tint, or whole
      if (wholeRear(c.tint.vehicle) && holdsRearWindow(c.tint.formula)) c.tint.rearWindow = value('rearWindow') || 'mi';
      if (value('windshield')) {
        c.tint.windshield = value('windshield');
        if (c.tint.windshield === 'irise') c.tint.color = value('color');
      }
    }
    if (svc.includes('lights')) c.lights = { pairs: value('pairs') };
    return c;
  }

  const wholeRear = (id) => !!bookableVehicles.find((v) => v.id === id)?.wholeRear;

  function refresh(calendar = true) {
    const svc = checked('svc');
    $('[data-block="tint"]').hidden = !svc.includes('tint');
    $('[data-block="lights"]').hidden = !svc.includes('lights');
    const formula = value('formula');
    $('[data-front-note]').hidden = !['full', 'front', 'front-quarters'].includes(formula);
    $('[data-iridescent]').hidden = value('windshield') !== 'irise';
    // the price of each package for the chosen vehicle
    const vehicle = value('vehicle');
    $('[data-rearwindow]').hidden = !(wholeRear(vehicle) && holdsRearWindow(formula));
    for (const el of $$('[data-formula-price]')) {
      const q = vehicle ? quote({ tint: { vehicle, formula: el.dataset.formulaPrice, rearWindow: value('rearWindow') } }) : null;
      el.textContent = q && !q.error ? formatEuros(q.items[0].price) : '';
    }
    const c = config();
    const q = priced(c);
    // the windscreen film chosen: what the law says of it, and a line in the summary for a film
    // that may not be used on the road (the texts are in the page: content/regulation.js)
    for (const el of $$('[data-shield-note]')) el.hidden = el.dataset.shieldNote !== value('windshield');
    for (const el of $$('[data-shield-line]')) el.hidden = el.dataset.shieldLine !== c.tint?.windshield;
    $('[data-lights-line]').hidden = !svc.includes('lights');
    // the words that need an amount, and the lines of the summary, wait for the price
    for (const el of $$('[data-priced]')) el.hidden = !!q.error;
    // the summary
    const items = $('[data-items]');
    items.innerHTML = '';
    if (q.error) {
      const li = document.createElement('li');
      li.className = 'booking__empty';
      li.textContent = !svc.length ? 'Choisissez une prestation.' : c.tint && !vehicle && said?.type === 'devis' ? `Vitres de votre ${said.short || said.name} : prix sur devis` : q.error;
      items.append(li);
    } else
      for (const i of q.items) {
        const li = document.createElement('li');
        li.innerHTML = '<span><b></b><small></small></span><span class="booking__price"></span>';
        li.querySelector('b').textContent = itemName(i.label);
        li.querySelector('small').textContent = i.detail;
        li.querySelector('.booking__price').textContent = formatEuros(i.price);
        items.append(li);
      }
    $('[data-duration]').textContent = q.error ? '' : formatDuration(q.minutes);
    $('[data-discount-row]').hidden = !q.discount;
    $('[data-discount-label]').textContent = referral?.kind === 'promo' || referral?.kind === 'apport' ? `Code ${referral.code}` : referral?.kind === 'premium' ? 'Carte Premium' : 'Parrainage';
    // a code that covers none of the chosen services
    if (referral && !q.error && !q.discount) {
      codeStatus.textContent = `Le code ${referral.code} ne s’applique pas à ces prestations.`;
      codeStatus.classList.replace('is-ok', 'is-error');
    } else if (referral && q.discount) {
      codeStatus.textContent = codeText(referral);
      codeStatus.classList.replace('is-error', 'is-ok');
    }
    $('[data-discount]').textContent = q.discount ? `−${formatEuros(q.discount)}` : '';
    $('[data-total]').textContent = q.error ? '' : formatEuros(q.total);
    $('[data-deposit]').textContent = q.error ? '' : formatEuros(q.deposit);
    $('[data-pay-deposit]').textContent = q.error ? '' : formatEuros(q.deposit);
    $('[data-pay-rest]').textContent = q.error ? '' : formatEuros(q.total - q.deposit);
    $('[data-pay-total]').textContent = q.error ? '' : formatEuros(q.total);
    $('[data-pay-amount]').textContent = q.error ? '' : formatEuros(amountDue(q, value('mode')));
    // a gift card: what it pays, what is left to pay now (for each way of paying)
    const pay = withGift(q, value('mode'));
    $('[data-gift-row]').hidden = !pay.g;
    $('[data-gift-amount]').textContent = pay.g ? `−${formatEuros(pay.g)}` : '';
    $('[data-now-row]').hidden = !gift || !!q.error;
    $('[data-now]').textContent = pay.now ? formatEuros(pay.now) : 'rien';
    for (const mode of ['deposit', 'full']) {
      const p = withGift(q, mode);
      const note = $(`[data-gift-note="${mode}"]`);
      const plain = $(`[data-mode-note="${mode}"]`);
      const on = !!p.g && !q.error;
      note.hidden = !on;
      plain.hidden = on;
      if (on) note.textContent = `Carte cadeau : −${formatEuros(p.g)} · ${p.now ? `${formatEuros(p.now)} à payer maintenant` : 'rien à payer maintenant'}${p.rest ? `, ${formatEuros(p.rest)} à l’atelier` : ''}`;
    }
    const btnLabel = $('[data-pay]');
    if (gift && !q.error) {
      btnLabel.dataset.label ||= btnLabel.innerHTML;
      btnLabel.innerHTML = pay.now ? `Payer <span data-pay-amount>${formatEuros(pay.now)}</span>` : 'Confirmer le rendez-vous <span data-pay-amount></span>';
    } else if (btnLabel.dataset.label) {
      btnLabel.innerHTML = btnLabel.dataset.label;
      delete btnLabel.dataset.label;
      $('[data-pay-amount]').textContent = q.error ? '' : formatEuros(amountDue(q, value('mode')));
    }
    // a picture of the chosen tint
    const img = $('[data-preview]');
    if (c.tint && vehicle && formula) {
      const view = formula === 'full' ? 'complet' : formula === 'rear' ? 'arriere' : 'avant';
      const src = `${base()}img/vitres/${vehicle}-34-${view}-960.webp${img.dataset.v || ''}`;
      if (!img.src.endsWith(src)) img.src = src;
      img.alt = `Aperçu : ${q.items?.[0]?.detail || ''}, formule ${q.items?.[0]?.label.replace('Vitres teintées — ', '') || ''}`;
      img.hidden = false;
    } else img.hidden = true;
    // steps: the slots once the service is complete (and the server is there)
    steps.slot.disabled = !!q.error || !api;
    const key = q.error ? '' : String(q.minutes);
    if (key !== lastKey) {
      lastKey = key;
      moves++;
      if (slot) setSlot(null);
      if (key && api) {
        if (calendar) loadMonth(firstMonth());
      } else {
        $('[data-cal-grid]').innerHTML = '';
        $('[data-times]').hidden = true;
        $('[data-cal-status]').textContent = !api ? 'La réservation en ligne ouvre très bientôt : en attendant, demandez votre rendez-vous depuis la page Contact.' : 'Choisissez d’abord votre prestation.';
      }
    }
    steps.contact.disabled = steps.pay.disabled = !slot;
    $('[data-pay]').disabled = !slot || !!q.error || back;
    // another category than the one of the car said: its name steps back
    root.classList.toggle('is-other-car', !!c.tint?.vehicle && !!said && said.type !== c.tint.vehicle);
    // a car whose price is on quote: its answer and its button only, no category to pay it at the price of another
    root.classList.toggle('is-quote-car', !!c.tint && !vehicle && said?.type === 'devis');
    store.set('booking', { c, svc, mode: value('mode'), slot });
    lastQuote = q;
    syncBar();
    return q;
  }

  // ------------------------------------------------------------- the bar of the phones
  // within thumb reach: the price so far, and the next thing to do; tucked away once the payment
  // button (or the footer) is on screen
  const bar = $('[data-book-bar]');
  const contactFields = ['firstName', 'lastName', 'email', 'phone', 'carMake', 'carModel'];
  const missing = () => contactFields.map((n) => form.elements[n]).find((i) => !i.value.trim() || !i.checkValidity());
  function syncBar() {
    if (!bar) return;
    const q = lastQuote;
    const at = !q || q.error ? 'service' : !slot ? 'slot' : missing() ? 'contact' : 'pay';
    bar.dataset.at = at;
    const next = $('[data-bar-next]');
    next.hidden = at === 'service';
    $('[data-bar-help]').hidden = at !== 'service';
    $('[data-bar-main]').textContent = at === 'service' ? 'Étape 1 sur 4' : formatEuros(q.total);
    $('[data-bar-info]').textContent =
      at === 'service'
        ? 'Votre prestation'
        : slot
          ? `${new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${slot.date}T12:00:00Z`)).replace(/\b1 (?=[a-zéû])/, '1er ')}, ${hour(slot.time)}`
          : `${formatDuration(q.minutes)} à l’atelier`;
    next.textContent = { slot: 'Choisir la date', contact: 'Mes coordonnées', pay: 'Paiement' }[at] || '';
  }
  if (bar) {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    $('[data-bar-next]').addEventListener('click', () => {
      const at = bar.dataset.at;
      steps[at]?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
      if (at === 'contact') missing()?.focus({ preventScroll: true });
    });
    steps.contact.addEventListener('input', syncBar);
    if ('IntersectionObserver' in window) {
      const seen = new Set();
      const io = new IntersectionObserver((entries) => {
        for (const en of entries) en.isIntersecting ? seen.add(en.target) : seen.delete(en.target);
        bar.classList.toggle('is-hidden', seen.size > 0);
      });
      for (const el of [$('[data-pay]'), document.querySelector('.site-footer')]) if (el) io.observe(el);
    }
  }

  // ------------------------------------------------------------- the calendar
  const now = Date.now();
  const firstAllowed = utcToZoned(now + R.noticeHours * 3600000, R.timeZone).date;
  const lastAllowed = utcToZoned(now + R.horizonDays * DAY, R.timeZone).date;
  const firstMonth = () => firstAllowed.slice(0, 7);
  let month = firstMonth();
  let monthData = null; // { 'YYYY-MM-DD': [times] }
  let request = 0;

  // the months already asked for, kept a few minutes (the server checks the slot again when it is
  // booked): { 'minutes|YYYY-MM': { at, promise } }. The next months are asked for in advance, so
  // that turning a page of the calendar shows its free days at once.
  const months = new Map();
  const KEEP = 3 * 60000;
  const AHEAD = 2;
  function monthSlots(m, fresh = false) {
    const key = `${lastKey}|${m}`;
    const had = months.get(key);
    if (had && !fresh && Date.now() - had.at < KEEP) return had.promise;
    const [y, mo] = m.split('-').map(Number);
    const days = new Date(Date.UTC(y, mo, 0)).getUTCDate();
    const from = `${m}-01` < firstAllowed ? firstAllowed : `${m}-01`;
    const count = days - Number(from.slice(8)) + 1;
    const entry = { at: Date.now(), done: false, data: null };
    const asked = `${api}/api/slots?config=${encodeURIComponent(JSON.stringify(config()))}&from=${from}&days=${count}`;
    entry.promise = Promise.resolve(freeing)
      .then(() => fetch(asked))
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        entry.done = true;
        entry.data = data;
        return data;
      })
      .catch((err) => {
        if (months.get(key) === entry) months.delete(key);
        throw err;
      });
    months.set(key, entry);
    return entry.promise;
  }
  /** the next months asked for quietly, one after the other */
  function prefetch(m) {
    let next = m;
    let chain = Promise.resolve();
    for (let i = 0; i < AHEAD; i++) {
      next = nextMonth(next);
      if (next > lastAllowed.slice(0, 7)) break;
      const n = next;
      chain = chain.then(() => monthSlots(n).catch(() => {}));
    }
  }

  /** a month of the calendar: true once its free days are shown */
  async function loadMonth(m, autoAdvance = true, fresh = false) {
    month = m;
    const id = ++request;
    $('[data-cal-status]').classList.remove('is-error', 'is-note');
    const [y, mo] = m.split('-').map(Number);
    $('[data-cal-month]').textContent = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, mo - 1, 15)));
    // already there: drawn at once, no « Recherche… » in between
    const had = months.get(`${lastKey}|${m}`);
    const ready = !fresh && had?.done && Date.now() - had.at < KEEP;
    if (!ready) {
      $('[data-cal-status]').textContent = 'Recherche des créneaux libres…';
      renderGrid(null);
    }
    let data;
    try {
      data = ready ? had.data : await monthSlots(m, fresh);
    } catch (err) {
      if (id !== request) return false;
      $('[data-cal-status]').textContent = `Les créneaux ne peuvent pas être affichés pour le moment (${err instanceof TypeError ? 'connexion' : err.message || 'connexion'}). Réessayez dans un instant, ou appelez l’atelier.`;
      return false;
    }
    if (id !== request) return false;
    monthData = Object.fromEntries(data.slots.map((d) => [d.date, d.times]));
    // the first month with a free slot
    if (autoAdvance && !data.slots.length && `${m}-01` < lastAllowed.slice(0, 7) + '-01') return loadMonth(nextMonth(m), true);
    renderGrid(monthData);
    const n = data.slots.length;
    $('[data-cal-status]').textContent = n ? `${n} jour${n > 1 ? 's' : ''} avec des créneaux libres ce mois-ci.` : 'Aucun créneau libre ce mois-ci.';
    prefetch(m);
    return true;
  }
  const nextMonth = (m) => {
    const [y, mo] = m.split('-').map(Number);
    return mo === 12 ? `${y + 1}-01` : `${y}-${pad(mo + 1)}`;
  };
  const prevMonth = (m) => {
    const [y, mo] = m.split('-').map(Number);
    return mo === 1 ? `${y - 1}-12` : `${y}-${pad(mo - 1)}`;
  };

  function renderGrid(data) {
    const grid = $('[data-cal-grid]');
    const [y, mo] = month.split('-').map(Number);
    const first = new Date(Date.UTC(y, mo - 1, 1));
    const lead = (first.getUTCDay() + 6) % 7;
    const days = new Date(Date.UTC(y, mo, 0)).getUTCDate();
    const cells = ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => `<span class="cal__dow" aria-hidden="true" title="${['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'][i]}">${d}</span>`);
    for (let i = 0; i < lead; i++) cells.push('<span></span>');
    for (let d = 1; d <= days; d++) {
      const date = `${month}-${pad(d)}`;
      const times = data?.[date];
      const on = slot?.date === date;
      cells.push(
        times
          ? `<button type="button" class="cal__day${on ? ' is-on' : ''}" data-date="${date}" aria-pressed="${on}" aria-label="${dateLabel(date)}, ${times.length} créneau${times.length > 1 ? 'x' : ''}">${d}</button>`
          : `<span class="cal__day is-off" aria-hidden="true">${d}</span>`
      );
    }
    grid.innerHTML = cells.join('');
    $('[data-cal-prev]').disabled = month <= firstMonth();
    $('[data-cal-next]').disabled = month >= lastAllowed.slice(0, 7);
  }

  function showTimes(date, goThere = true) {
    const times = monthData?.[date] || [];
    const title = $('[data-times-title]');
    $('[data-times]').hidden = false;
    title.textContent = `Heure d’arrivée le ${dateLabel(date)}`;
    const groups = [
      ['Matin', times.filter((t) => t < '12:00')],
      ['Après-midi', times.filter((t) => t >= '12:00')],
    ].filter(([, l]) => l.length);
    $('[data-times-list]').innerHTML = groups
      .map(([label, l]) => `<div class="times__group"><p>${label}</p><div class="times__list">${l.map((t) => `<button type="button" class="times__btn${slot?.date === date && slot?.time === t ? ' is-on' : ''}" data-time="${t}" data-date="${date}" aria-pressed="${slot?.date === date && slot?.time === t}">${hour(t)}</button>`).join('')}</div></div>`)
      .join('');
    for (const b of $$('.cal__day[data-date]')) {
      b.classList.toggle('is-on', b.dataset.date === date);
      b.setAttribute('aria-pressed', String(b.dataset.date === date));
    }
    if (!goThere) return;
    // the hours come next: for the keyboard, for a screen reader, and whole on the screen
    title.focus({ preventScroll: true });
    $('[data-times]').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'nearest' });
  }

  function setSlot(s, again = false) {
    slot = s;
    if (s && !again) dispatchEvent(new CustomEvent('sc37:step', { detail: 'resa_creneau' })); // statistics (main.js)
    const q = quote(config());
    if (s && !q.error) {
      const span = jobSpan(s.date, s.time, q.minutes, R);
      const end = utcToZoned(span.end, R.timeZone).time;
      $('[data-when]').textContent = `${dateLabel(s.date)}, ${hour(s.time)} – ${hour(end)}`;
      // within the 14 days of the right of withdrawal: the visitor asks for the work on that date
      const early = span.start - Date.now() < 14 * DAY;
      $('[data-early]').hidden = !early;
      form.elements.early.required = early;
    } else {
      $('[data-when]').textContent = 'à choisir';
      $('[data-early]').hidden = true;
    }
    for (const b of $$('.times__btn')) {
      const on = !!s && b.dataset.time === s.time && b.dataset.date === s.date;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', String(on));
    }
    steps.contact.disabled = steps.pay.disabled = !s;
    $('[data-pay]').disabled = !s || back;
    if (!s) $('[data-times]').hidden = true;
    syncBar();
  }

  root.addEventListener('click', (e) => {
    if (e.target.closest('.cal__day[data-date], .times__btn, [data-cal-prev], [data-cal-next]')) moves++;
    const day = e.target.closest('.cal__day[data-date]');
    if (day) return showTimes(day.dataset.date);
    const t = e.target.closest('.times__btn');
    if (t) {
      setSlot({ date: t.dataset.date, time: t.dataset.time });
      steps.contact.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
      return;
    }
    if (e.target.closest('[data-cal-prev]')) loadMonth(prevMonth(month), false);
    if (e.target.closest('[data-cal-next]')) loadMonth(nextMonth(month), false);
  });
  form.addEventListener('change', (e) => {
    if (['firstName', 'lastName', 'email', 'phone', 'carMake', 'carModel', 'carYear', 'plate', 'message', 'terms', 'early', 'connu', 'connu_autre'].includes(e.target.name)) return;
    if (e.target.name === 'code') return applyCode();
    if (e.target.name === 'gift') return applyGift();
    refresh();
  });

  // ------------------------------------------------------------- referral code
  const codeStatus = $('[data-referral-status]');
  const until = (ms) => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', timeZone: R.timeZone }).format(new Date(ms)).replace(/\b1 (?=[a-zéû])/, '1er ');
  const codeText = (j) =>
    j.kind === 'premium'
      ? `Carte Premium${j.owner ? ` de ${j.owner}` : ''} : −${j.percent} % sur toute la réservation. Réservez avec l’e-mail de la carte.`
      : j.kind === 'apport'
        ? `Code partenaire ${j.code}${j.partner ? ` (${j.partner})` : ''} : −${j.percent} % sur votre réservation.`
        : j.kind === 'promo'
        ? `Code ${j.code} : ${j.percent ? `−${j.percent} %` : `${formatEuros(j.amount)} de remise`}, valable jusqu’au ${until(j.expires)}${j.members ? ' · réservé aux membres Premium : réservez avec l’e-mail de votre carte' : ''}.`
        : `Code de ${j.owner} : ${formatEuros(j.amount)} de remise, déduits du total.`;
  // a promo code: its deadline and the time left under the field (to the second on the last day);
  // at the end of the offer the discount goes (the server would refuse the code)
  const deadline = $('[data-code-deadline]');
  let stopCountdown = null;
  function hideDeadline() {
    stopCountdown?.();
    stopCountdown = null;
    if (deadline) deadline.hidden = true;
  }
  function showDeadline(j) {
    hideDeadline();
    if (!deadline || j.kind !== 'promo' || !(j.expires > Date.now())) return;
    const end = j.expires + 1;
    deadline.hidden = false;
    deadline.innerHTML = `Réservation à faire avant le <b>${deadlineText(end)}</b> · <span role="timer"></span>`;
    stopCountdown = runCountdown(deadline.querySelector('[role=timer]'), end, () => {
      referral = null;
      deadline.textContent = '';
      deadline.hidden = true;
      codeStatus.textContent = `L’offre ${j.code} s’est terminée le ${deadlineText(end)} : le code n’est plus accepté.`;
      codeStatus.classList.remove('is-ok');
      codeStatus.classList.add('is-error');
      refresh();
    });
  }
  let checking = null; // the code being checked (the field's change and the button come together)
  async function applyCode() {
    const input = form.elements.code;
    const code = referralCode(input.value);
    input.value = code;
    // a gift card typed here: it is a means of payment, it goes to its own field
    if (isGiftCode(code)) return moveToGift(code);
    if (code && (checking === code || referral?.code === code)) return;
    codeStatus.classList.remove('is-ok', 'is-error');
    referral = null;
    hideDeadline();
    store.set('booking-code', code);
    if (!code) {
      codeStatus.textContent = '';
      return refresh();
    }
    if (!api) {
      codeStatus.textContent = 'Votre code servira dès l’ouverture de la réservation en ligne.';
      return refresh();
    }
    codeStatus.textContent = 'Vérification du code…';
    checking = code;
    try {
      await freeing;
      const res = await fetch(`${api}/api/code?code=${encodeURIComponent(code)}`);
      const j = await res.json();
      if (j.ok && j.kind === 'cadeau') {
        checking = null;
        return moveToGift(j.code || code);
      }
      if (j.ok) {
        referral = j;
        codeStatus.textContent = codeText(j);
        codeStatus.classList.add('is-ok');
        showDeadline(j);
      } else {
        codeStatus.textContent = j.error || 'Ce code n’est pas reconnu.';
        codeStatus.classList.add('is-error');
      }
    } catch {
      codeStatus.textContent = 'Le code n’a pas pu être vérifié : réessayez dans un instant.';
      codeStatus.classList.add('is-error');
    }
    checking = null;
    refresh();
  }
  $('[data-referral-apply]').addEventListener('click', () => applyCode());
  form.elements.code.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      applyCode();
    }
  });

  // ------------------------------------------------------------- gift card
  const giftBox = $('[data-gift-field]');
  const giftStatus = $('[data-gift-status]');
  function moveToGift(code) {
    form.elements.code.value = '';
    codeStatus.textContent = 'C’est une carte cadeau : elle est passée dans le champ « Carte cadeau », juste en dessous.';
    codeStatus.classList.remove('is-error');
    codeStatus.classList.add('is-ok');
    store.set('booking-code', '');
    if (referral) {
      referral = null;
      hideDeadline();
    }
    giftBox.open = true;
    form.elements.gift.value = code;
    applyGift();
  }
  let giftChecking = null;
  async function applyGift() {
    const input = form.elements.gift;
    const code = referralCode(input.value);
    input.value = code;
    if (code && (giftChecking === code || gift?.code === code)) return;
    giftStatus.classList.remove('is-ok', 'is-error');
    gift = null;
    store.set('booking-gift', code);
    if (!code) {
      giftStatus.textContent = '';
      return refresh();
    }
    if (!api) {
      giftStatus.textContent = 'Votre carte servira dès l’ouverture de la réservation en ligne.';
      return refresh();
    }
    giftStatus.textContent = 'Vérification de la carte…';
    giftChecking = code;
    try {
      await freeing;
      const res = await fetch(`${api}/api/code?code=${encodeURIComponent(code)}`);
      const j = await res.json();
      if (j.ok && j.kind === 'cadeau') {
        if (!(j.balance > 0)) throw Object.assign(new Error(), { msg: 'Cette carte cadeau est entièrement utilisée.' });
        gift = { code: j.code || code, balance: Number(j.balance) || 0, expires: j.expires };
        const end = gift.expires ? new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: R.timeZone }).format(new Date(gift.expires)).replace(/\b1 (?=[a-zéû])/, '1er ') : '';
        giftStatus.textContent = `Carte cadeau : ${formatEuros(gift.balance)} disponibles${end ? `, valable jusqu’au ${end}` : ''}. Le solde restera sur la carte.`;
        giftStatus.classList.add('is-ok');
      } else if (j.ok) {
        // a promotion, a referral or a Premium code typed here: back to its own field
        giftStatus.textContent = '';
        input.value = '';
        giftChecking = null;
        form.elements.code.value = code;
        return applyCode();
      } else {
        giftStatus.textContent = j.error || 'Cette carte n’est pas reconnue.';
        giftStatus.classList.add('is-error');
      }
    } catch (err) {
      giftStatus.textContent = err?.msg || 'La carte n’a pas pu être vérifiée : réessayez dans un instant.';
      giftStatus.classList.add('is-error');
    }
    giftChecking = null;
    refresh();
  }
  $('[data-gift-apply]').addEventListener('click', () => applyGift());
  form.elements.gift.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      applyGift();
    }
  });

  // ------------------------------------------------------------- payment
  const fail = sayWrong(form);
  // While Stripe's page is open, the slot and the gift card are held. A visitor who comes back without
  // having paid (its arrow, the browser's, the page loaded again) finds them as they left them: that page
  // is closed, what it held is freed, and the slot is looked for again in the agenda. Its number stays in
  // the tab until then: sent with the next payment (`replaces`) when the server could not be asked before.
  const pending = () => store.get('booking-pending') || '';
  async function leavePayment() {
    const session = pending();
    if (!session || !api) return { ok: true };
    const j = await fetch(`${api}/api/checkout/annule`, { method: 'POST', body: JSON.stringify({ session }), signal: AbortSignal.timeout?.(9000) })
      .then((res) => res.json())
      .catch(() => ({}));
    if (j.ok || j.paid) store.set('booking-pending', '');
    return j.paid ? { paid: session } : j;
  }
  /** paid after all: said by the calendar, with the page of the appointment; nothing is paid twice */
  function sayPaid(session) {
    store.set('booking-pending', '');
    setSlot(null);
    fail('');
    const link = document.createElement('a');
    link.href = `${base()}reservation/confirmee/?session=${encodeURIComponent(session)}`;
    link.textContent = 'Voir votre rendez-vous';
    const status = $('[data-cal-status]');
    status.replaceChildren('Votre paiement est passé\u00a0: votre rendez-vous est confirmé. ', link);
    status.classList.add('is-note');
    steps.slot.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  }
  /** back without having paid: `was`, the slot of that payment (none: what it held is only freed) */
  async function comeBack(was) {
    freeing = leavePayment();
    if (!was) return;
    const at = moves;
    back = true;
    setSlot(was, true);
    $('[data-pay]').classList.add('is-busy');
    fail('Un instant, nous vérifions votre créneau.', null, true);
    months.clear();
    const m = was.date.slice(0, 7) < firstMonth() ? firstMonth() : was.date.slice(0, 7);
    let shown = await loadMonth(m, false);
    const j = await freeing;
    const free = () => !!monthData?.[was.date]?.includes(was.time);
    // (freed a second ago: the agenda may still say it is taken)
    if (moves === at && shown && j.ok && !free()) {
      await new Promise((then) => setTimeout(then, 1500));
      if (moves === at) shown = await loadMonth(m, false, true);
    }
    back = false;
    $('[data-pay]').classList.remove('is-busy');
    $('[data-pay]').disabled = !slot || !!lastQuote?.error;
    if (j.paid) return sayPaid(j.paid);
    if (moves !== at) return fail('');
    if (!j.ok) return fail('Paiement interrompu. Vous pouvez le reprendre ci-dessous.', null, true);
    if (!shown) return fail('Paiement interrompu\u00a0: rien n’a été débité. Vous pouvez le reprendre ci-dessous.', null, true);
    if (free()) {
      showTimes(was.date, false);
      return fail('Paiement interrompu\u00a0: rien n’a été débité. Votre créneau est toujours libre, vous pouvez reprendre le paiement.', null, true);
    }
    fail('');
    setSlot(null);
    renderGrid(monthData);
    if (monthData[was.date]) showTimes(was.date, false);
    const status = $('[data-cal-status]');
    status.textContent = `Paiement interrompu\u00a0: rien n’a été débité. Votre créneau a été pris entre-temps\u00a0: choisissez-en un autre. ${status.textContent}`;
    status.classList.add('is-error');
    steps.slot.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  }
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    fail('');
    const q = refresh();
    if (q.error || !slot) return fail(q.error || 'Choisissez un créneau.');
    for (const name of ['firstName', 'lastName', 'email', 'phone', 'carModel']) {
      const el = form.elements[name];
      if (wrong(el)) return fail(wrong(el), el);
    }
    const { terms, early } = form.elements;
    if (!terms.checked) return fail('Acceptez les conditions de réservation pour continuer.', terms);
    if (early.required && !early.checked) return fail('Votre rendez-vous a lieu dans moins de 14 jours\u00a0: cochez cette demande pour continuer.', early);
    const field = (n) => form.elements[n].value;
    // « Peugeot 308 SW (2021) »: the make, the model and the year, as one line for the workshop
    const year = /^(19|20)\d{2}$/.test(field('carYear')) ? ` (${field('carYear')})` : '';
    const customer = { firstName: field('firstName'), lastName: field('lastName'), email: field('email'), phone: field('phone'), vehicle: `${[field('carMake'), field('carModel')].filter(Boolean).join(' ')}${year}`, plate: field('plate').toUpperCase(), message: field('message') };
    // « Comment nous avez-vous connus ? » (optional)
    customer.source = { channels: [value('connu')].filter(Boolean), other: field('connu_autre') };
    store.set('booking-contact', { ...customer, carMake: field('carMake'), carModel: field('carModel'), carYear: field('carYear') });
    const btn = $('[data-pay]');
    btn.disabled = true;
    btn.classList.add('is-busy');
    try {
      const res = await fetch(`${api}/api/checkout`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ config: config(), date: slot.date, time: slot.time, mode: value('mode'), customer, code: referral?.code || '', gift: gift?.code || '', consent: { terms: true, early: form.elements.early.checked }, replaces: pending(), back: location.origin + location.pathname }),
      });
      const j = await res.json().catch(() => ({}));
      if (res.ok && j.url) {
        store.set('booking-pending', j.session || '');
        dispatchEvent(new CustomEvent('sc37:step', { detail: 'resa_paiement' }));
        return location.assign(j.url);
      }
      if (j.paid) {
        btn.classList.remove('is-busy');
        return sayPaid(j.paid);
      }
      // the slot has just been taken: the calendar again, on the other hours of that day
      if (res.status === 409) {
        btn.classList.remove('is-busy');
        const day = slot.date;
        setSlot(null);
        await loadMonth(day.slice(0, 7), false, true);
        if (monthData?.[day]) showTimes(day);
        const status = $('[data-cal-status]');
        status.textContent = `${j.error || 'Ce créneau vient d’être pris\u00a0: choisissez-en un autre.'} ${status.textContent}`;
        status.classList.add('is-error');
        return steps.slot.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
      }
      // the gift card is no longer valid (spent meanwhile, expired): dropped, the price as it is
      if (j.gift) {
        gift = null;
        giftStatus.textContent = j.error || '';
        giftStatus.classList.remove('is-ok');
        giftStatus.classList.add('is-error');
        giftBox.open = true;
        refresh();
      }
      // the code is no longer valid (used meanwhile, expired): the full price again
      if (j.code) {
        referral = null;
        hideDeadline();
        codeStatus.textContent = j.error || '';
        codeStatus.classList.remove('is-ok');
        codeStatus.classList.add('is-error');
        refresh();
      }
      fail(j.error || 'Le paiement n’a pas pu s’ouvrir. Réessayez dans un instant.');
    } catch {
      fail('Connexion impossible avec le service de réservation. Vérifiez votre connexion et réessayez.');
    }
    btn.disabled = false;
    btn.classList.remove('is-busy');
  });

  // ------------------------------------------------------------- start: from a link or a cancelled payment
  const p = new URLSearchParams(location.search);
  // (the browser's arrow, or the page loaded again, while a payment page is open: a cancelled payment too)
  const left = p.has('annule') || (!!pending() && ['reload', 'back_forward'].includes(performance.getEntriesByType('navigation')[0]?.type));
  const saved = left ? store.get('booking') : null;
  const setRadio = (name, v) => {
    const el = v != null && root.querySelector(`input[name="${name}"][value="${CSS.escape(String(v))}"]`);
    if (el) el.checked = true;
  };
  const svc = saved?.svc || (p.get('prestation') || '').split(',').map((x) => ({ vitres: 'tint', feux: 'lights' })[x] || x);
  for (const s of svc) setRadio('svc', s);
  // come from a page whose service is priced on quote: its form, said first
  const others = $('[data-others]');
  const asked = JSON.parse(others.dataset.others)[p.get('prestation')];
  if (asked) {
    others.querySelector('b').textContent = asked[0].toUpperCase() + asked.slice(1);
    others.querySelector('a').href = `/contact/${location.search}`;
    others.classList.add('is-asked');
    $('.booking__services').before(others);
  }
  const t = saved?.c?.tint;
  // the car said on another page (src/js/voiture.js), when the address names no other
  setRadio('vehicle', t?.vehicle || p.get('vehicule') || said?.type);
  setRadio('formula', t?.formula || p.get('formule'));
  setRadio('rearWindow', t?.rearWindow || p.get('lunette'));
  if (t?.windshield) setRadio('windshield', t.windshield);
  if (t?.color) setRadio('color', t.color);
  const l = saved?.c?.lights;
  setRadio('pairs', l?.pairs || p.get('feux'));
  if (saved?.mode) setRadio('mode', saved.mode);
  // what is already known is written where nothing is: the car, the shade chosen in the scene of the
  // windows. `written`: what the visitor has not changed can still follow another choice
  const written = {};
  const offer = (name, v) => {
    const el = form.elements[name];
    if (!el.value || el.value === written[name]) el.value = written[name] = v;
  };
  const sayCar = (c) => {
    // (« Lada Niva », typed and not in our list: its first word is the make)
    const [first, ...rest] = c.shape ? [''] : c.name.split(' ');
    offer('carMake', c.make || first);
    offer('carModel', c.make ? c.model : rest.join(' '));
  };
  let shade = shadeNote();
  const sayShade = () => {
    // (the shade is the one of the rear windows: nothing to say for the two front ones alone)
    const windows = checked('svc').includes('tint') && value('formula') !== 'front';
    if (windows && shade) offer('message', shade);
    // written once: erased by the visitor, it does not come back
    if (windows) shade = '';
    else if (written.message && form.elements.message.value === written.message) {
      shade = written.message;
      form.elements.message.value = '';
    }
  };
  steps.service.addEventListener('change', sayShade);
  /** the make and the model follow the category: another one ticked, or the car forgotten, and what was
   *  written from the car said is taken off (never what the visitor has typed) */
  const follow = () => {
    if (said && (value('vehicle') || said.type) === said.type) sayCar(said);
    // (the Tesla category is one car: the Model 3)
    else if (value('vehicle') === 'tesla') {
      offer('carMake', 'Tesla');
      offer('carModel', 'Model 3');
    } else for (const name of ['carMake', 'carModel']) offer(name, '');
  };
  steps.service.addEventListener('change', (e) => e.target.name === 'vehicle' && follow());
  // chosen on this page: its category is ticked (none for a car on quote)
  addEventListener('sc37:voiture', ({ detail: c }) => {
    said = c;
    if (c) for (const el of $$('input[name="vehicle"]')) el.checked = el.value === c.type;
    follow();
    refresh();
  });
  const contact = saved ? store.get('booking-contact') : null;
  if (contact?.source) {
    if (form.elements.connu) form.elements.connu.value = contact.source.channels?.[0] || '';
    if (form.elements.connu_autre) form.elements.connu_autre.value = contact.source.other || '';
    const t = root.querySelector('[data-how-text]');
    if (t) t.hidden = !(contact.source.channels || []).includes('Autre');
  }
  if (contact) for (const [k, v] of Object.entries(contact)) {
    if (k === 'source') continue;
    const el = form.elements[k];
    if (el && 'value' in el && !(el instanceof RadioNodeList)) el.value = v;
  }
  follow();
  sayShade();
  // a referral code from the gift card's link (?code=…) or kept from a cancelled payment
  const code = p.get('code') || (saved ? store.get('booking-code') : '');
  // a gift card from its e-mail or its page (?cadeau=…), or kept from a cancelled payment
  const giftCode = p.get('cadeau') || (saved ? store.get('booking-gift') : '');
  const was = saved?.slot;
  if (was) refresh(false);
  comeBack(was);
  if (!was) refresh();
  if (left && !was) fail('Paiement interrompu\u00a0: rien n’a été débité. Choisissez votre prestation et votre créneau pour réserver.', null, true);
  if (code) {
    form.elements.code.value = code;
    applyCode();
  }
  if (giftCode) {
    giftBox.open = true;
    form.elements.gift.value = giftCode;
    applyGift();
  }
  // back on the page with the browser's arrow (the law, the terms, Stripe): the choices found again
  // by the browser get their notes and their price, and the payment button is ready again
  addEventListener('pageshow', (e) => {
    if (e.persisted && pending()) {
      // (Safari empties the fields « autocomplete=off » of a page it keeps)
      const c = store.get('booking-contact') || {};
      for (const n of ['carMake', 'carModel', 'carYear', 'plate']) form.elements[n].value ||= c[n] || '';
      form.elements.code.value ||= referral?.code || '';
      form.elements.gift.value ||= gift?.code || '';
      comeBack(slot);
    }
    $('[data-pay]').classList.toggle('is-busy', back);
    refresh();
  });
  root.classList.add('is-live');
}

/** /reservation/confirmee/: the booking as the server sees it, and an .ics for the visitor's agenda */
export async function startBookingDone(root) {
  const api = root.dataset.api;
  const id = new URLSearchParams(location.search).get('session');
  const $ = (s) => root.querySelector(s);
  const lead = $('[data-done-lead]');
  if (!api || !id) {
    lead.textContent = 'Aucune réservation à afficher.';
    return;
  }
  let b;
  try {
    const res = await fetch(`${api}/api/booking?session=${encodeURIComponent(id)}`);
    b = await res.json();
    if (!res.ok) throw new Error(b.error);
  } catch {
    lead.textContent = 'Votre réservation ne peut pas être affichée pour le moment. Si votre paiement est passé, vous avez reçu un reçu par e-mail ; l’atelier vous confirme le rendez-vous.';
    return;
  }
  if (!b.paid) {
    $('[data-done-title]').textContent = 'Paiement non finalisé';
    lead.innerHTML = `Le paiement n’a pas abouti : aucun rendez-vous n’a été retenu. <a href="${base()}reservation/">Choisir un créneau</a>.`;
    return;
  }
  const span = jobSpan(b.date, b.time, b.minutes, R);
  const end = utcToZoned(span.end, R.timeZone).time;
  $('[data-done-title]').textContent = 'Rendez-vous confirmé';
  dispatchEvent(new CustomEvent('sc37:paid', { detail: { name: 'rdv_confirme', id, value: Number(b.total) || 0, service: b.items.map((i) => i.label).join(' + ') } }));
  lead.textContent = b.amount ? 'Merci ! Votre créneau est réservé à l’atelier. Un reçu de paiement vous a été envoyé par e-mail.' : 'Merci ! Votre créneau est réservé à l’atelier, réglé avec votre carte cadeau. La confirmation vous a été envoyée par e-mail.';
  $('[data-done-when]').textContent = `${dateLabel(b.date)} · ${hour(b.time)} – ${hour(end)}`;
  $('[data-done-items]').innerHTML = b.items.map((i) => `<li><span><b>${itemName(i.label).replace(/</g, '&lt;')}</b><small>${(i.detail || '').replace(/</g, '&lt;')}</small></span><span class="booking__price">${formatEuros(i.price)}</span></li>`).join('');
  const codeLabel = b.codeKind === 'promo' ? `Code ${String(b.code).replace(/</g, '&lt;')}` : b.codeKind === 'premium' ? 'Carte Premium' : 'Parrainage';
  const giftPaid = Number(b.gift?.amount) || 0;
  $('[data-done-totals]').innerHTML = `${b.discount ? `<div><dt>${b.code ? `${codeLabel}${b.remise ? ' et remise' : ''}` : 'Remise'}</dt><dd>−${formatEuros(b.discount)}</dd></div>` : ''}<div><dt>Total</dt><dd>${formatEuros(b.total)}</dd></div>${giftPaid ? `<div><dt>Carte cadeau</dt><dd>${formatEuros(giftPaid)}</dd></div>` : ''}${b.amount || !giftPaid ? `<div><dt>Payé en ligne</dt><dd>${formatEuros(b.amount)}</dd></div>` : ''}<div><dt>À régler à l’atelier</dt><dd>${b.remaining ? formatEuros(b.remaining) : 'rien'}</dd></div>`;
  $('[data-done-card]').hidden = false;
  $('[data-done-ics]').addEventListener('click', () => {
    const stamp = (ms) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const text = (s) => s.replace(/[\\,;]/g, (c) => '\\' + c).replace(/\n/g, '\\n');
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//SOLAR CAR 37//Reservation//FR',
      'BEGIN:VEVENT',
      `UID:${id}@solarcar37.fr`,
      `DTSTAMP:${stamp(Date.now())}`,
      `DTSTART:${stamp(span.start)}`,
      `DTEND:${stamp(span.end)}`,
      `SUMMARY:${text(`${root.dataset.name}, ${b.items.map((i) => itemName(i.label)).join(' + ')}`)}`,
      `LOCATION:${text(root.dataset.address)}`,
      `DESCRIPTION:${text(`${b.gift?.amount ? `Carte cadeau : ${formatEuros(b.gift.amount)}. ` : ''}Réglé en ligne : ${formatEuros(b.amount)}. Reste à régler : ${formatEuros(b.remaining)}.`)}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    a.download = 'rendez-vous-solar-car-37.ics';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
}
