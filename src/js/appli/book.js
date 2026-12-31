import { bookingRules as R, quote, amountDue, bookableVehicles, tintFormulas, rearWindows, holdsRearWindow, lightsBooking, itemName } from '../../../content/booking.js';
import { jobSpan, utcToZoned } from '../../../booking/schedule.js';
import { getMe, getToken, call, refreshMe, render, filmHtml, paintFilm, toast, go, esc, euros, dayLabel, hour, icon, plateHtml, selectedCar, typeLabel, standalone } from './main.js';
import { confetti, tap, countUp } from './fx.js';

/**
 * Booking in the clients' app (#/reserver): the car of the garage, the services priced as they
 * are chosen (content/booking.js, the figures the server checks), a free slot of the workshop's
 * calendar, then the deposit (or the total) on Stripe's page, the welcome voucher or a gift card
 * taken off first. The appointment goes on the account's own file (booking/worker.js, `app`),
 * and the payment comes back here (?paye=…), where the confirmation is shown.
 */
const DAY = 86400000;
const KEY = 'sc37-appli-book';
const keep = {
  get() {
    try {
      return JSON.parse(sessionStorage.getItem(KEY) || 'null');
    } catch {
      return null;
    }
  },
  set(v) {
    try {
      sessionStorage.setItem(KEY, JSON.stringify(v));
    } catch {}
  },
};
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const API = JSON.parse(document.getElementById('ax-data')?.textContent || '{}').api;

let B = null; // the booking being made
const fresh = () => ({ step: 1, car: null, tint: false, formula: '', rearWindow: 'mi', lights: false, pairs: '', slot: null, mode: 'deposit', gift: null, note: '', shade: 0 });

function config() {
  const c = {};
  if (B.tint && B.formula) c.tint = { vehicle: B.car?.type, formula: B.formula, ...(holdsRearWindow(B.formula) && vehicleOf()?.wholeRear ? { rearWindow: B.rearWindow } : {}) };
  if (B.lights && B.pairs) c.lights = { pairs: B.pairs };
  return c;
}
const vehicleOf = () => bookableVehicles.find((v) => v.id === B.car?.type);
const q = () => quote(config());

/** the gift codes the client may pay with: the welcome voucher first, then the other cards */
function giftsOf(me) {
  const out = [];
  if (me.gift?.open) out.push({ code: me.gift.code, label: 'Bon de bienvenue', balance: me.gift.balance, expires: me.gift.expires });
  for (const c of me.cards || []) if (c.balance > 0.009) out.push({ code: c.code, label: c.label, balance: c.balance, expires: c.expires });
  return out;
}

export function bookScreen() {
  const me = getMe();
  if (!B) {
    B = keep.get() || fresh();
    // a car of the garage already known: straight to the services
    const car = selectedCar();
    if (!B.car && car?.type) {
      B.car = { ...car };
      B.step = 2;
    }
    if (B.gift == null) B.gift = giftsOf(me)[0]?.code || '';
  }
  const shade = Number(sessionStorage.getItem('sc37-appli-shade')) || 0;
  if (shade) {
    sessionStorage.removeItem('sc37-appli-shade');
    B.shade = shade;
    B.tint = true;
    B.formula = B.formula || 'rear';
  }
  draw();
}

const STEPS = ['Voiture', 'Prestation', 'Créneau', 'Paiement'];
function head() {
  return `<div class="ax-bookhead ax-in">
    <button class="ax-icon-btn" type="button" data-bk="back" aria-label="Retour"${B.step === 1 ? ' hidden' : ''}>${icon.back}</button>
    <ol class="ax-progress">${STEPS.map((s, i) => `<li class="${i + 1 < B.step ? 'is-done' : i + 1 === B.step ? 'is-on' : ''}"><span>${i + 1 < B.step ? icon.check : i + 1}</span><em>${s}</em></li>`).join('')}</ol>
  </div>`;
}
function totalBar(label, disabled) {
  const r = q();
  // no price yet: where the client is, in the words of the site's own bar (src/js/booking.js)
  return `<div class="ax-totalbar is-on"><div><small>${r.error ? `Étape ${B.step} sur ${STEPS.length}` : `${Math.round(r.minutes / 60 * 10) / 10} h à l’atelier`}</small><b data-total>${r.error ? STEPS[B.step - 1] : euros(r.total)}</b></div><button class="ax-btn ax-btn--gold" type="button" data-bk="next"${disabled ? ' disabled' : ''}><span>${label}</span>${icon.arrow}</button></div>`;
}

function draw() {
  keep.set(B);
  const me = getMe();
  if (B.step === 1) {
    const cars = (me.cars || []).filter((c) => c.label);
    if (!B.car && cars.length === 1) B.car = { ...cars[0] };
    render(
      `<section class="ax-screen ax-book">
        ${head()}
        <div class="ax-in"><p class="ax-kicker">Réserver</p><h1 class="ax-title ax-title--md">Pour quelle <em>voiture</em> ?</h1></div>
        ${cars.length ? `<div class="ax-choices ax-in">${cars.map((c) => `<button type="button" class="ax-choice${B.car?.id === c.id ? ' is-on' : ''}" data-car="${esc(c.id)}"><i class="ax-choice__paint" style="--c:${esc(c.color)}"></i><span><b>${esc(c.label)}</b><small>${c.plate ? esc(c.plate) : ''}${c.type ? ` · ${esc(typeLabel(c.type))}` : ''}</small></span>${icon.check}</button>`).join('')}</div>` : ''}
        ${
          B.car && !B.car.type
            ? `<section class="ax-card ax-in"><p class="ax-kicker">Quel type de véhicule ?</p><p class="ax-muted">Il fixe le prix des vitres teintées.</p><div class="ax-chips">${bookableVehicles.map((v) => `<button type="button" class="ax-chip" data-vtype="${v.id}">${esc(v.label)}<small>${esc(v.example)}</small></button>`).join('')}</div></section>`
            : ''
        }
        ${
          !cars.length
            ? `<section class="ax-card ax-form ax-in"><label class="ax-field"><span>Marque et modèle</span><input name="label" data-newcar placeholder="Peugeot 3008" maxlength="60"></label><p class="ax-kicker">Type de véhicule</p><div class="ax-chips">${bookableVehicles.map((v) => `<button type="button" class="ax-chip${B.car?.type === v.id ? ' is-on' : ''}" data-vtype="${v.id}">${esc(v.label)}<small>${esc(v.example)}</small></button>`).join('')}</div></section>`
            : `<button class="ax-btn ax-btn--quiet ax-in" type="button" data-go="#/garage">${icon.plus}Une autre voiture : l’ajouter au garage</button>`
        }
        ${totalBar('Continuer', !(B.car?.type && B.car?.label))}
      </section>`,
      { stage: 'off', tab: 'reserver' }
    );
    return;
  }
  if (B.step === 2) {
    const v = vehicleOf();
    const r = q();
    const preview = B.shade || 20;
    render(
      `<section class="ax-screen ax-book">
        ${head()}
        <div class="ax-in ax-book__car"><span class="ax-choice__paint" style="--c:${esc(B.car.color)}"></span><b>${esc(B.car.label)}</b>${B.car.plate ? plateHtml(B.car.plate, 'ax-plate--mini') : ''}<button class="ax-link" type="button" data-bk="car">Changer</button></div>
        <section class="ax-card ax-svc ax-in${B.tint ? ' is-on' : ''}">
          <button class="ax-svc__head" type="button" data-svc="tint" aria-expanded="${B.tint}"><span class="ax-svc__ic">${icon.drop}</span><span><b>Vitres teintées</b><small>Films NANO céramique · garantis à vie</small></span><span class="ax-switch" aria-hidden="true"></span></button>
          <div class="ax-svc__body"${B.tint ? '' : ' hidden'}>
            <div class="ax-choices">${tintFormulas.map((f) => `<button type="button" class="ax-choice${B.formula === f.id ? ' is-on' : ''}" data-formula="${f.id}"><span><b>${esc(f.label)}</b><small>${esc(f.text)}</small></span><b class="ax-choice__price">${euros(f.price(v.cat))}</b></button>`).join('')}</div>
            ${
              v.wholeRear && holdsRearWindow(B.formula)
                ? `<p class="ax-kicker">Lunette arrière</p><div class="ax-seg">${rearWindows.map((w) => `<button type="button" class="${B.rearWindow === w.id ? 'is-on' : ''}" data-rw="${w.id}">${esc(w.label)}${w.extra ? ` +${euros(w.extra)}` : ''}</button>`).join('')}</div>`
                : ''
            }
            ${B.formula && B.formula !== 'front' ? `<p class="ax-kicker">Aperçu de la teinte</p>${filmHtml(preview, { small: true })}<div class="ax-seg">${[50, 35, 20, 5].map((t) => `<button type="button" class="${preview === t ? 'is-on' : ''}" data-shade="${t}">${t} %</button>`).join('')}</div><p class="ax-fine">Un aperçu : la teinte se choisit avec vous, à l’atelier, sur de vrais échantillons.</p>` : ''}
          </div>
        </section>
        <section class="ax-card ax-svc ax-in${B.lights ? ' is-on' : ''}">
          <button class="ax-svc__head" type="button" data-svc="lights" aria-expanded="${B.lights}"><span class="ax-svc__ic">${icon.bolt}</span><span><b>Feux teintés</b><small>${esc(lightsBooking.material.label)} · ${euros(lightsBooking.material.perPair.max)} la paire</small></span><span class="ax-switch" aria-hidden="true"></span></button>
          <div class="ax-svc__body"${B.lights ? '' : ' hidden'}>
            <div class="ax-choices">${lightsBooking.pairs.map((p) => `<button type="button" class="ax-choice${B.pairs === p.id ? ' is-on' : ''}" data-pairs="${p.id}"><span><b>${esc(p.label)}</b><small>${p.count} paire${p.count > 1 ? 's' : ''} · ${p.count} h</small></span><b class="ax-choice__price">${euros(lightsBooking.material.perPair.max * p.count)}</b></button>`).join('')}</div>
          </div>
        </section>
        <a class="ax-card ax-other ax-in" href="/contact/"><span class="ax-svc__ic">${icon.doc}</span><span><b>Une autre prestation ?</b><small>Covering, detailing, ciel étoilé, rénovation de phares, PPF : demandez votre devis.</small></span>${icon.arrow}</a>
        ${totalBar('Choisir un créneau', !!r.error)}
      </section>`,
      { stage: 'off', tab: 'reserver' }
    );
    return;
  }
  if (B.step === 3) {
    render(
      `<section class="ax-screen ax-book">
        ${head()}
        <div class="ax-in"><p class="ax-kicker">${esc(q().items.map((i) => itemName(i.label)).join(' + '))}</p><h1 class="ax-title ax-title--md">Votre <em>créneau</em></h1><p class="ax-muted">Les places libres de l’atelier, en direct. Déposez la voiture à l’heure choisie.</p></div>
        <div class="ax-days ax-in" data-days><div class="ax-skel"></div><div class="ax-skel"></div><div class="ax-skel"></div><div class="ax-skel"></div><div class="ax-skel"></div></div>
        <section class="ax-card ax-times ax-in" data-times hidden></section>
        ${totalBar('Continuer', !B.slot)}
      </section>`,
      { stage: 'off', tab: 'reserver' }
    );
    loadDays();
    return;
  }
  // step 4: the recap and the payment
  const r = q();
  const gifts = giftsOf(me);
  if (B.gift && !gifts.some((g) => g.code === B.gift)) B.gift = '';
  const span = jobSpan(B.slot.date, B.slot.time, r.minutes, R);
  const end = span ? utcToZoned(span.end, R.timeZone).time : '';
  const early = span && span.start - Date.now() < 14 * DAY;
  render(
    `<section class="ax-screen ax-book">
      ${head()}
      <div class="ax-in"><p class="ax-kicker">Récapitulatif</p><h1 class="ax-title ax-title--md">${esc(dayLabel(B.slot.date))}<br><em>${esc(hour(B.slot.time))} – ${esc(hour(end))}</em></h1></div>
      <section class="ax-card ax-recap ax-in">
        <div class="ax-recap__car"><span class="ax-choice__paint" style="--c:${esc(B.car.color)}"></span><b>${esc(B.car.label)}</b>${B.car.plate ? plateHtml(B.car.plate, 'ax-plate--mini') : ''}</div>
        <ul class="ax-lines">${r.items.map((i) => `<li><span><b>${esc(itemName(i.label))}</b><small>${esc(i.detail)}</small></span><b>${euros(i.price)}</b></li>`).join('')}</ul>
        <div class="ax-lines__total"><span>Total</span><b>${euros(r.total)}</b></div>
      </section>
      <section class="ax-card ax-in">
        <p class="ax-kicker">Je règle maintenant</p>
        <div class="ax-seg ax-seg--big" role="radiogroup">
          <button type="button" role="radio" class="${B.mode === 'deposit' ? 'is-on' : ''}" aria-checked="${B.mode === 'deposit'}" data-mode="deposit"><b>Acompte ${Math.round(R.depositRate * 100)} %</b><small>${euros(r.deposit)}</small></button>
          <button type="button" role="radio" class="${B.mode === 'full' ? 'is-on' : ''}" aria-checked="${B.mode === 'full'}" data-mode="full"><b>Tout</b><small>${euros(r.total)}</small></button>
        </div>
        ${
          gifts.length
            ? `<p class="ax-kicker ax-gap">Bon d’achat ou carte cadeau</p><div class="ax-choices">${gifts.map((g) => `<button type="button" class="ax-choice ax-choice--gift${B.gift === g.code ? ' is-on' : ''}" data-gift="${esc(g.code)}"><span class="ax-svc__ic">${icon.gift}</span><span><b>${esc(g.label)}</b><small>${esc(g.code)}</small></span><b class="ax-choice__price">−${euros(g.balance)}</b></button>`).join('')}<button type="button" class="ax-choice${!B.gift ? ' is-on' : ''}" data-gift=""><span><b>Ne pas l’utiliser cette fois</b></span></button></div>`
            : ''
        }
        <div class="ax-pay" data-pay></div>
      </section>
      <section class="ax-card ax-form ax-in">
        <label class="ax-field"><span>Un mot pour l’atelier <small>(facultatif)</small></span><textarea name="note" rows="2" maxlength="400" placeholder="Une question, une précision sur la voiture…" data-note>${esc(B.note)}</textarea></label>
        <label class="ax-check"><input type="checkbox" data-terms><span class="ax-check__ui">${icon.check}</span><span>J’accepte les <a href="/conditions-reservation/">conditions de réservation</a> : l’acompte réserve le créneau ; il est reporté si vous prévenez 72 h avant.</span></label>
        ${early ? `<label class="ax-check"><input type="checkbox" data-early><span class="ax-check__ui">${icon.check}</span><span>Je demande que la prestation soit réalisée à cette date, avant la fin du délai de rétractation de 14 jours.</span></label>` : ''}
        <p class="ax-error" data-error role="alert"></p>
      </section>
      <div class="ax-totalbar is-on ax-totalbar--pay"><div><small data-pay-label>À payer maintenant</small><b data-pay-now></b></div><button class="ax-btn ax-btn--gold" type="button" data-bk="pay"><span data-pay-btn>Payer</span>${icon.lock}</button></div>
    </section>`,
    { stage: 'off', tab: 'reserver' }
  );
  payLine();
}

/** what is paid now: the deposit (or the total), less the voucher or the card */
function payLine() {
  const r = q();
  const me = getMe();
  const g = giftsOf(me).find((x) => x.code === B.gift);
  const due = amountDue(r, B.mode);
  // (the whole card goes on the booking, up to its total: on the deposit first, the rest on the day)
  const used = g ? Math.round(Math.min(g.balance, r.total) * 100) / 100 : 0;
  let now = Math.round(Math.max(0, due - used) * 100) / 100;
  if (now < 0.5) now = 0;
  const left = Math.max(0, Math.round((r.total - now - used) * 100) / 100);
  $('[data-pay]').innerHTML = `<dl class="ax-lines ax-lines--sum"><div><dt>${B.mode === 'full' ? 'Total' : `Acompte ${Math.round(R.depositRate * 100)} %`}</dt><dd>${euros(due)}</dd></div>${g ? `<div class="is-gift"><dt>${esc(g.label)}</dt><dd>−${euros(used)}</dd></div>` : ''}<div class="is-now"><dt>Payé maintenant</dt><dd>${euros(now)}</dd></div><div><dt>Le jour du rendez-vous</dt><dd>${left ? euros(left) : 'rien'}</dd></div></dl>`;
  const el = $('[data-pay-now]');
  countUp(el, now, { dur: 600, format: (n) => euros(Math.round(n * 100) / 100) });
  $('[data-pay-btn]').textContent = now ? `Payer ${euros(now)}` : 'Confirmer mon rendez-vous';
  $('[data-pay-label]').textContent = now ? 'À payer maintenant' : 'Réglé par votre bon';
}

// --------------------------------------------------------------- the free days
const months = new Map(); // config|from -> slots
async function slotsFrom(from, days = 42) {
  const key = `${JSON.stringify(config())}|${from}`;
  if (!months.has(key)) {
    months.set(
      key,
      fetch(`${API}/api/slots?config=${encodeURIComponent(JSON.stringify(config()))}&from=${from}&days=${days}`)
        .then(async (res) => {
          const j = await res.json();
          if (!res.ok) throw new Error(j.error || 'Créneaux indisponibles.');
          return j.slots || [];
        })
        .catch((err) => {
          months.delete(key);
          throw err;
        })
    );
  }
  return months.get(key);
}
const addDay = (d, n) => new Date(Date.parse(`${d}T12:00:00Z`) + n * DAY).toISOString().slice(0, 10);
const paris = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date());
let shownDays = [];
async function loadDays(more = false) {
  const box = $('[data-days]');
  const from = more && shownDays.length ? addDay(shownDays.at(-1).date, 1) : paris();
  try {
    const list = (await slotsFrom(from)).filter((d) => d.times?.length);
    if (!box.isConnected) return;
    shownDays = more ? [...shownDays, ...list] : list;
    const last = addDay(paris(), R.horizonDays);
    if (!shownDays.length && !more) {
      box.innerHTML = `<p class="ax-muted">Aucun créneau libre dans les six prochaines semaines.</p>`;
      if (from < last) return loadDays(true);
      return;
    }
    let month = '';
    box.innerHTML =
      shownDays
        .map((d) => {
          const m = dayLabel(d.date, { month: 'long' });
          const label = m !== month ? `<span class="ax-day__m">${esc(m)}</span>` : '';
          month = m;
          return `${label}<button type="button" class="ax-day${B.slot?.date === d.date ? ' is-on' : ''}" data-day="${d.date}"><small>${esc(dayLabel(d.date, { weekday: 'short' }).replace('.', ''))}</small><b>${Number(d.date.slice(8))}</b><i>${d.times.length} créneau${d.times.length > 1 ? 'x' : ''}</i></button>`;
        })
        .join('') + (addDay(shownDays.at(-1)?.date || from, 1) < last ? `<button type="button" class="ax-day ax-day--more" data-bk="more">Plus<br>tard</button>` : '');
    const pick = B.slot && shownDays.find((d) => d.date === B.slot.date);
    if (pick) showTimes(pick.date);
    else if (!more && shownDays[0]) showTimes(shownDays[0].date, false);
  } catch (err) {
    box.innerHTML = `<p class="ax-error">${esc(err.message)}</p><button class="ax-btn ax-btn--ghost ax-btn--sm" type="button" data-bk="retry">Réessayer</button>`;
  }
}
function showTimes(date, scroll = true) {
  const d = shownDays.find((x) => x.date === date);
  const box = $('[data-times]');
  if (!d || !box) return;
  for (const b of $$('[data-day]')) b.classList.toggle('is-on', b.dataset.day === date);
  const r = q();
  box.hidden = false;
  box.innerHTML = `<p class="ax-kicker">${esc(dayLabel(date))}</p><div class="ax-timegrid">${d.times
    .map((t) => {
      const sp = jobSpan(date, t, r.minutes, R);
      const end = sp ? utcToZoned(sp.end, R.timeZone).time : '';
      return `<button type="button" class="ax-time${B.slot?.date === date && B.slot?.time === t ? ' is-on' : ''}" data-time="${t}" data-date="${date}"><b>${esc(hour(t))}</b><small>→ ${esc(hour(end))}</small></button>`;
    })
    .join('')}</div>`;
  if (scroll) $(`[data-day="${date}"]`)?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
}

// --------------------------------------------------------------- the actions
document.addEventListener('click', async (e) => {
  if (!B || !location.hash.startsWith('#/reserver')) return;
  const t = e.target.closest('[data-bk], [data-car], [data-vtype], [data-svc], [data-formula], [data-rw], [data-shade], [data-pairs], [data-day], [data-time], [data-mode], [data-gift]');
  if (!t) return;
  tap();
  const me = getMe();
  if (t.dataset.car) {
    B.car = { ...me.cars.find((c) => c.id === t.dataset.car) };
    return draw();
  }
  if (t.dataset.vtype) {
    const label = $('[data-newcar]')?.value.trim();
    B.car = { ...(B.car || { id: '', label: label || '', plate: '', color: '#0d0e10', tint: 0 }), type: t.dataset.vtype, ...(label ? { label } : {}) };
    // the kind kept in the garage, for next time
    const cars = (me.cars || []).map((c) => (c.id === B.car.id ? { ...c, type: B.car.type } : c));
    if (!B.car.id && B.car.label) cars.push({ label: B.car.label, plate: '', type: B.car.type, color: B.car.color, tint: 0 });
    if (B.car.label) call('profil', { method: 'POST', body: { cars } }).then((j) => refreshMe()).catch(() => {});
    return draw();
  }
  if (t.dataset.svc) {
    B[t.dataset.svc] = !B[t.dataset.svc];
    if (B.tint && !B.formula) B.formula = 'rear';
    if (B.lights && !B.pairs) B.pairs = 'rear';
    B.slot = null;
    return draw();
  }
  if (t.dataset.formula) {
    B.formula = t.dataset.formula;
    B.slot = null;
    return draw();
  }
  if (t.dataset.rw) {
    B.rearWindow = t.dataset.rw;
    B.slot = null;
    return draw();
  }
  if (t.dataset.shade) {
    B.shade = Number(t.dataset.shade);
    for (const b of $$('[data-shade]')) b.classList.toggle('is-on', b === t);
    paintFilm(t.closest('.ax-svc__body'), B.shade);
    keep.set(B);
    return;
  }
  if (t.dataset.pairs) {
    B.pairs = t.dataset.pairs;
    B.slot = null;
    return draw();
  }
  if (t.dataset.day) return showTimes(t.dataset.day);
  if (t.dataset.time) {
    B.slot = { date: t.dataset.date, time: t.dataset.time };
    for (const b of $$('[data-time]')) b.classList.toggle('is-on', b === t);
    const next = $('[data-bk="next"]');
    if (next) next.disabled = false;
    keep.set(B);
    return;
  }
  if (t.dataset.mode) {
    B.mode = t.dataset.mode;
    for (const b of $$('[data-mode]')) {
      b.classList.toggle('is-on', b === t);
      b.setAttribute('aria-checked', String(b === t));
    }
    keep.set(B);
    return payLine();
  }
  if (t.dataset.gift != null) {
    B.gift = t.dataset.gift;
    for (const b of $$('[data-gift]')) b.classList.toggle('is-on', b === t);
    keep.set(B);
    return payLine();
  }
  const a = t.dataset.bk;
  if (a === 'back') {
    B.step = Math.max(1, B.step - 1);
    return draw();
  }
  if (a === 'car') {
    B.step = 1;
    return draw();
  }
  if (a === 'more') return loadDays(true);
  if (a === 'retry') return loadDays();
  if (a === 'next') {
    if (B.step === 1 && !(B.car?.type && B.car?.label)) {
      const label = $('[data-newcar]')?.value.trim();
      if (label && B.car?.type) B.car.label = label;
      else return toast('Choisissez la voiture et son type.', 'err');
    }
    if (B.step === 2 && q().error) return toast(q().error, 'err');
    if (B.step === 3 && !B.slot) return toast('Choisissez un créneau.', 'err');
    B.step++;
    return draw();
  }
  if (a === 'pay') return pay(t);
});
document.addEventListener('input', (e) => {
  if (B && e.target.matches('[data-note]')) {
    B.note = e.target.value;
    keep.set(B);
  }
});

// the payment page opened from here: { session, date, time, at } (kept on the phone: an installed app on an
// iPhone opens it in another window)
const PENDING = 'sc37-appli-pending';
const pending = {
  get() {
    try {
      return JSON.parse(localStorage.getItem(PENDING) || 'null');
    } catch {
      return null;
    }
  },
  set(v) {
    try {
      v ? localStorage.setItem(PENDING, JSON.stringify(v)) : localStorage.removeItem(PENDING);
    } catch {}
  },
};
/** back from that page without having paid: it is closed, its slot and its voucher free again */
async function leavePayment() {
  const session = pending.get()?.session;
  if (!session) return;
  const j = await fetch(`${API}/api/checkout/annule`, { method: 'POST', body: JSON.stringify({ session }), signal: AbortSignal.timeout?.(8000) })
    .then((res) => res.json())
    .catch(() => null);
  // (paid after all: kept, `pendingCheck` finds the appointment)
  if (j?.ok) pending.set(null);
  await refreshMe().catch(() => {});
}

async function pay(btn) {
  const me = getMe();
  const err = $('[data-error]');
  err.textContent = '';
  if (!$('[data-terms]').checked) return (err.textContent = 'Acceptez les conditions de réservation pour continuer.');
  const early = $('[data-early]');
  if (early && !early.checked) return (err.textContent = 'Votre rendez-vous a lieu dans moins de 14 jours : cochez la demande de réalisation à cette date.');
  if (String(me.phone || '').replace(/\D/g, '').length < 9) return (err.textContent = 'Ajoutez votre téléphone dans votre profil (pour vous joindre le jour du rendez-vous).');
  btn.disabled = true;
  btn.classList.add('is-busy');
  const note = [B.shade && B.tint ? `Teinte envisagée : ${B.shade} % (aperçu de l’appli)` : '', B.note.trim()].filter(Boolean).join('. ');
  const customer = { firstName: me.first, lastName: me.last, email: me.email, phone: me.phone, vehicle: B.car.label, plate: B.car.plate || '', message: note, source: { channels: ['Autre'], other: 'Appli SOLAR CAR' } };
  try {
    const res = await fetch(`${API}/api/checkout`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ config: config(), date: B.slot.date, time: B.slot.time, mode: B.mode, customer, gift: B.gift || '', consent: { terms: true, early: !!early?.checked }, replaces: pending.get()?.session || '', back: `${location.origin}/appli/`, app: getToken() }),
    });
    const j = await res.json().catch(() => ({}));
    if (res.ok && j.url) {
      pending.set({ session: j.session, date: B.slot.date, time: B.slot.time, at: Date.now() });
      return location.assign(j.url);
    }
    // (the first payment went through after all: its appointment)
    if (j.paid && (await pendingCheck())) return;
    if (res.status === 409) {
      B.slot = null;
      B.step = 3;
      months.clear();
      toast(j.error || 'Ce créneau vient d’être pris : choisissez-en un autre.', 'err');
      return draw();
    }
    if (j.gift) {
      B.gift = '';
      await refreshMe().catch(() => {});
    }
    if (res.status === 401) return go('#/connexion');
    err.textContent = j.error || 'Le paiement n’a pas pu s’ouvrir. Réessayez dans un instant.';
  } catch {
    err.textContent = 'Connexion impossible : vérifiez votre réseau et réessayez.';
  }
  if (btn.isConnected) {
    btn.disabled = false;
    btn.classList.remove('is-busy');
  }
}

// --------------------------------------------------------------- back from the payment
/** ?paye=<session> (paid, or confirmed by the voucher) or ?annule=1: true when a screen was drawn */
export async function bookReturn() {
  const p = new URLSearchParams(location.search);
  const id = p.get('paye');
  const cancelled = p.has('annule');
  if (!id && !cancelled) return pendingCheck();
  history.replaceState(null, '', `${location.pathname}${location.hash || '#/accueil'}`);
  if (cancelled) {
    await leavePayment();
    if (await pendingCheck()) return true;
    B = keep.get();
    if (B?.slot) B.step = 4;
    if (getMe()) {
      location.hash = '#/reserver';
      bookScreen();
      toast(B.slot ? 'Paiement interrompu : rien n’a été débité. Votre créneau est toujours sélectionné.' : 'Paiement interrompu : rien n’a été débité.');
      return true;
    }
    return false;
  }
  pending.set(null);
  let b = null;
  try {
    const res = await fetch(`${API}/api/booking?session=${encodeURIComponent(id)}`);
    b = await res.json();
    if (!res.ok) throw new Error(b.error);
  } catch {
    b = null;
  }
  B = null;
  try {
    sessionStorage.removeItem(KEY);
  } catch {}
  if (getToken()) await refreshMe().catch(() => {});
  done(b);
  return true;
}
/** a payment made in the phone's other window (an installed app on iPhone): the appointment seen on the account */
async function pendingCheck() {
  const pend = pending.get();
  if (!pend || !getToken()) return false;
  if (Date.now() - pend.at > 2 * 3600000) {
    pending.set(null);
    return false;
  }
  const me = await refreshMe().catch(() => null);
  const r = me?.rdv?.upcoming?.find((x) => x.date === pend.date && x.time === pend.time);
  if (!r) return false;
  pending.set(null);
  B = null;
  sessionStorage.removeItem(KEY);
  done({ paid: true, date: r.date, time: r.time, items: r.items.map((label) => ({ label })), total: r.total, remaining: r.left, minutes: 120 });
  return true;
}
/** the payment button ready again (nothing is closed here: the client may be in its bank's app, paying) */
function payReady() {
  const btn = $('[data-bk="pay"]');
  if (!btn) return;
  btn.disabled = false;
  btn.classList.remove('is-busy');
}
document.addEventListener('visibilitychange', async () => {
  if (!document.hidden && pending.get() && !(await pendingCheck())) payReady();
});
// back with the browser's arrow, the screen as it was left
addEventListener('pageshow', async (e) => {
  if (!e.persisted || !$('[data-bk="pay"]')) return;
  await leavePayment();
  if (!(await pendingCheck())) payReady();
});

function done(b) {
  if (!b?.paid) {
    render(
      `<section class="ax-screen ax-done"><div class="ax-done__ring is-warn">${icon.lock}</div><h1 class="ax-title ax-title--md">Paiement <em>non finalisé</em></h1><p class="ax-lead">${b ? 'Le paiement n’a pas abouti : aucun rendez-vous n’a été retenu.' : 'La réservation ne peut pas être affichée pour le moment. Si votre paiement est passé, vous avez reçu un reçu par e-mail et l’atelier vous confirme le rendez-vous.'}</p><button class="ax-btn ax-btn--gold" type="button" data-go="#/reserver"><span>Choisir un créneau</span>${icon.arrow}</button></section>`,
      { stage: 'off', chrome: !!getMe() }
    );
    return;
  }
  const span = jobSpan(b.date, b.time, b.minutes || 120, R);
  const end = span ? utcToZoned(span.end, R.timeZone).time : '';
  const inApp = standalone() || !!getMe();
  render(
    `<section class="ax-screen ax-done">
      <div class="ax-done__ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" pathLength="100"/><path d="m38 62 15 15 30-32" pathLength="100"/></svg></div>
      <p class="ax-kicker ax-in">C’est réservé</p>
      <h1 class="ax-title ax-in">${esc(dayLabel(b.date))}<br><em>${esc(hour(b.time))}${end ? ` – ${esc(hour(end))}` : ''}</em></h1>
      <section class="ax-card ax-in">
        <ul class="ax-lines">${(b.items || []).map((i) => `<li><span><b>${esc(itemName(i.label))}</b>${i.detail ? `<small>${esc(i.detail)}</small>` : ''}</span>${i.price != null ? `<b>${euros(i.price)}</b>` : ''}</li>`).join('')}</ul>
        <dl class="ax-lines ax-lines--sum">${b.gift?.amount ? `<div class="is-gift"><dt>Bon ou carte cadeau</dt><dd>−${euros(b.gift.amount)}</dd></div>` : ''}${b.amount != null ? `<div><dt>Payé en ligne</dt><dd>${euros(b.amount)}</dd></div>` : ''}<div class="is-now"><dt>À régler à l’atelier</dt><dd>${b.remaining ? euros(b.remaining) : 'rien'}</dd></div></dl>
      </section>
      <p class="ax-muted ax-in">La confirmation vous a été envoyée par e-mail. À très vite à l’atelier !</p>
      <div class="ax-ctas ax-in">
        <button class="ax-btn ax-btn--ghost" type="button" data-act="ics" data-date="${esc(b.date)}" data-time="${esc(b.time)}" data-items="${esc((b.items || []).map((i) => itemName(i.label)).join(' + '))}">${icon.cal}Ajouter à mon agenda</button>
        ${getMe() ? `<button class="ax-btn ax-btn--gold" type="button" data-go="#/accueil"><span>Retour à l’accueil</span>${icon.arrow}</button>` : `<p class="ax-fine">${inApp ? '' : 'Vous pouvez fermer cette fenêtre (« OK » ou « Terminé » en haut) pour revenir à l’appli.'}</p>`}
      </div>
    </section>`,
    { stage: 'off', chrome: false }
  );
  setTimeout(() => confetti({ y: innerHeight * 0.28, count: 180 }), 450);
  tap(30);
}
