// www.solarcar37.fr/devis/?n=12&t=…: the client's quote, from the button of its e-mail. The link
// only shows the quote (a mail scanner that opens links never accepts nor books anything). A quote
// written in the workshop's space: its lines, then « Choisir mon rendez-vous » — the free slots for
// its length, the booking terms, and the deposit paid on Stripe (the appointment confirmed once
// paid); or accepted only (the workshop calls back). Booking server: GET /api/devis,
// GET /api/devis/creneaux, POST /api/devis/reserver, POST /api/devis/accepter; back from the payment
// page without having paid (&annule=1), POST /api/checkout/annule: the slot is free again, and chosen again.
import { bookingRules, itemName } from '../../content/booking.js';
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
const euros = (n) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }).format(n);
const dayLabel = (date) => {
  const s = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`)).replace(/\b1 (?=[a-zéû])/, '1er ');
  return s.charAt(0).toUpperCase() + s.slice(1);
};
const hourLabel = (t) => t.replace(/^0/, '').replace(':', '\u00a0h\u00a0');
/** « Dépôt du véhicule : lundi 14 décembre à 8 h 00. Restitution : mardi 15 décembre, à partir de 10 h 00 » */
const handOver = (date, time, ends) => {
  const e = ends?.[time];
  if (!e) return `${dayLabel(date)} à ${hourLabel(time)}`;
  const [ed, et] = e.split(' ');
  return `Dépôt du véhicule\u00a0: ${dayLabel(date).toLowerCase()} à ${hourLabel(time)}. Restitution\u00a0: ${ed === date ? 'le même jour' : dayLabel(ed).toLowerCase()}, à partir de ${hourLabel(et)}`;
};
/** a start and its end: « 8 h 00 – 15 h 00 », or « 15 h 00 → mar. 9, 9 h 00 » (a long job) */
const spanLabel = (date, time, ends) => {
  const e = ends?.[time];
  if (!e) return hourLabel(time);
  const [ed, et] = e.split(' ');
  return ed === date ? `${hourLabel(time)} – ${hourLabel(et)}` : `${hourLabel(time)} → ${new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${ed}T12:00:00Z`))}, ${hourLabel(et)}`;
};
/** the work time, as the workshop set it: « 2 h », « 1 journée (8 h – 17 h) », « 10 h, sur 2 jours » */
const DAY = 480;
const workLabel = (m) => {
  const h = `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}`;
  if (m < DAY) return h;
  if (m === DAY) return '1 journée (8 h – 17 h)';
  return `${h}, sur ${Math.ceil(m / DAY)} jours`;
};
const addDays = (date, n) => new Date(Date.parse(`${date}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
/** today in Paris (YYYY-MM-DD) */
const parisDay = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const nextMonth = (m) => {
  const [y, mo] = m.split('-').map(Number);
  return mo === 12 ? `${y + 1}-01` : `${y}-${String(mo + 1).padStart(2, '0')}`;
};
const prevMonth = (m) => {
  const [y, mo] = m.split('-').map(Number);
  return mo === 1 ? `${y - 1}-12` : `${y}-${String(mo - 1).padStart(2, '0')}`;
};
/** how far ahead an appointment can be taken (content/booking.js, bookingRules.horizonDays) */
const HORIZON = bookingRules.horizonDays;
/** the payment page opened from here, for this tab: { n, date, time, code, gift } */
const opened = {
  get() {
    try {
      return JSON.parse(sessionStorage.getItem('devis-paiement') || 'null');
    } catch {
      return null;
    }
  },
  set(v) {
    try {
      v ? sessionStorage.setItem('devis-paiement', JSON.stringify(v)) : sessionStorage.removeItem('devis-paiement');
    } catch {
      /* private browsing: nothing kept */
    }
  },
};

export function startQuoteAccept(box) {
  const api = box.dataset.api;
  const q = new URLSearchParams(location.search);
  const n = q.get('n') || '';
  const t = q.get('t') || '';
  // the e-mail's two buttons: « … je choisis mon créneau » (the slots at once), « … rappelez-moi »
  // (its button shown first; never accepted without a click: a mail scanner opens links)
  // back from the payment page without having paid: its own arrow (&annule=1), the browser's, or the
  // page loaded again
  const was = opened.get()?.n === n ? opened.get() : null;
  const left = q.has('annule') || (!!was && ['reload', 'back_forward'].includes(performance.getEntriesByType('navigation')[0]?.type));
  opened.set(null);
  const want = left || q.get('choix') === '1' ? 'slots' : q.get('rappel') === '1' ? 'call' : '';
  // a slot proposed in the e-mail, touched there (« …&creneau=2026-12-02T08:00 »): chosen on the
  // calendar at once, still to be paid to be booked
  const pre = left && was ? ['', was.date, was.time] : want === 'slots' ? /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})$/.exec(q.get('creneau') || '') : null;
  const $ = (s) => box.querySelector(s);
  const title = $('[data-qa-title]');
  const lead = $('[data-qa-lead]');
  const card = $('[data-qa-card]');
  const done = (heading, text) => {
    title.textContent = heading;
    lead.textContent = text;
  };
  const invalid = () => done('Lien de devis non valable', 'Ce lien est incomplet ou n’est plus valable. Appelez-nous, ou répondez à notre e-mail : nous confirmons votre devis avec vous.');
  if (!api || !/^\d+$/.test(n) || !/^[0-9a-f]{32}$/.test(t)) return invalid();

  // « J'accepte ce devis » alone: the workshop calls back to fix the date
  const accept = async (btn, label) => {
    btn.disabled = true;
    btn.textContent = 'Envoi…';
    try {
      const res = await fetch(`${api}/api/devis/accepter`, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ n: Number(n), t }) });
      const j = await res.json();
      if (!j.ok) throw new Error(j.error || String(res.status));
      for (const x of box.querySelectorAll('[data-qa-book], [data-qa-accept], [data-qa-alt], [data-qa-slots]')) x.hidden = true;
      done(`Merci${j.firstName ? ` ${j.firstName}` : ''} !`, j.already ? 'Ce devis était déjà accepté : nous vous appelons pour fixer la date du rendez-vous.' : 'Votre devis est accepté. L’atelier est prévenu et vous appelle pour fixer la date du rendez-vous.');
    } catch {
      btn.disabled = false;
      btn.textContent = label;
      lead.textContent = 'L’envoi n’a pas abouti : réessayez dans un instant, ou appelez-nous.';
    }
  };

  // the payment page left is closed first, its slot and its gift card freed: the quote would still say that
  // the appointment waits for its deposit (as it does when that page cannot be closed)
  // ({ ok } once closed, { paid } when it is paid after all; null: the line cut, tried twice)
  const leave = () =>
    fetch(`${api}/api/checkout/annule`, { method: 'POST', body: JSON.stringify({ n: Number(n), t }), signal: AbortSignal.timeout?.(9000) })
      .then((r) => r.json())
      .catch(() => null);
  let closed = null;
  const freed = left && leave().then((j) => j || new Promise((r) => setTimeout(r, 1500)).then(leave));
  // (the workshop's own copy of the e-mail: « atelier=1 », never counted as the client's visit)
  Promise.resolve(freed)
    .then((j) => {
      closed = j;
      // (not closed: the page loaded again tries once more)
      if (left && !j?.ok && !j?.paid) opened.set(was);
      return fetch(`${api}/api/devis?n=${n}&t=${t}${q.get('atelier') === '1' ? '&atelier=1' : ''}`);
    })
    .then((r) => r.json())
    .then((info) => {
      if (!info.ok) return invalid();
      title.textContent = 'Votre devis';
      const items = card.querySelector('[data-qa-items]');
      const row = (k, v, strong = true) => {
        const li = el('li');
        li.append(el('span', null, k), el(strong ? 'strong' : 'span', null, v));
        items.append(li);
      };
      if (info.number) row('Devis', info.number);
      if (info.vehicle) row('Véhicule', info.vehicle);
      if (info.lines?.length) {
        for (const l of info.lines) {
          const li = el('li');
          const what = el('span', null, `${l.qty > 1 ? `${String(l.qty).replace('.', ',')} × ` : ''}${itemName(l.label)}`);
          // (a window tint's words: one line each, as on the quote)
          if (l.detail) {
            const sm = el('small', null, l.detail);
            sm.style.whiteSpace = 'pre-line';
            what.append(sm);
          }
          li.append(what, el('strong', null, euros(Math.round(l.qty * l.unit * 100) / 100)));
          items.append(li);
        }
        // a promotion code written on the quote, the workshop's own discount (30 November 2026)
        if (info.promo) row(info.promo.label, `− ${euros(info.promo.off)}`);
        const own = Math.round((info.discount - (info.promo?.off || 0)) * 100) / 100;
        if (own > 0) row('Remise', `− ${euros(own)}`);
        if (info.minutes > 0) row('Temps de travail', workLabel(info.minutes), false);
        row('Total', euros(info.total));
        // its gift card, under the total
        if (info.gift) {
          row(`${info.gift.label} ${info.gift.code}`, `− ${euros(info.gift.amount)}`, false);
          row('Reste à payer', euros(Math.round((info.total - info.gift.amount) * 100) / 100));
        }
      } else {
        if (info.services) row('Prestation(s)', info.services);
        if (info.amount) row('Montant', euros(info.amount));
      }
      card.hidden = false;
      // the quote as a PDF: to keep, to print (a quote written in the space)
      if (info.number) {
        const pdf = `${api}/api/devis/pdf?n=${n}&t=${t}`;
        $('[data-qa-pdf]').href = pdf;
        $('[data-qa-print]').href = `${pdf}&inline=1`;
        $('[data-qa-files]').hidden = false;
      }
      if (info.booked) return done('Rendez-vous réservé', 'Ce devis a déjà son rendez-vous : vous avez reçu la confirmation par e-mail. À bientôt à l’atelier !');
      // (paid a moment ago: the booking server is told by Stripe within seconds)
      if (closed?.paid) return done('Rendez-vous réservé', 'Votre paiement est passé : la confirmation arrive par e-mail. À bientôt à l’atelier !');
      // « RDV fixé + acompte »: the appointment set by the workshop, held until its deposit is paid
      if (info.rdv) {
        const pay = el('a', 'btn btn--primary', `Régler l’acompte de ${euros(info.rdv.due)}`);
        pay.href = info.rdv.url;
        card.querySelector('.ctas').append(pay);
        const rest = Math.max(0, Math.round((info.total - info.rdv.due - (info.gift?.amount || 0)) * 100) / 100);
        return done('Votre rendez-vous', `${info.firstName ? `${info.firstName}, votre` : 'Votre'} rendez-vous du ${dayLabel(info.rdv.date).toLowerCase()} à ${hourLabel(info.rdv.time)} vous est réservé : réglez l’acompte de ${euros(info.rdv.due)} pour le confirmer.${rest > 0 ? ` Le reste, ${euros(rest)}, se règle à l’atelier.` : ''}`);
      }
      // « Devis seul »: its appointment already agreed with the workshop
      if (info.seul) return done('Votre devis', `${info.firstName ? `${info.firstName}, voici` : 'Voici'} votre devis. Votre rendez-vous est bien noté de notre côté : à bientôt à l’atelier !`);
      if (info.status === 'valide' && !info.bookable) return done('Devis accepté', 'Ce devis est déjà accepté : nous vous appelons pour fixer la date du rendez-vous.');
      const hello = info.firstName ? `${info.firstName}, ce` : 'Ce';
      // written in the space: booked here, the deposit paid online
      if (info.bookable) {
        const giftPart = info.gift ? Math.min(info.gift.amount, info.deposit) : 0;
        const nowDue = Math.round((info.deposit - giftPart) * 100) / 100;
        lead.textContent = info.gift
          ? `${hello} devis vous convient ? Choisissez votre rendez-vous : ${nowDue > 0 ? `votre carte cadeau règle ${euros(giftPart)} de l’acompte, il reste ${euros(nowDue)} à payer en ligne` : 'votre carte cadeau règle l’acompte, rien à payer en ligne'}, et il est confirmé tout de suite. Le reste se règle à l’atelier.`
          : `${hello} devis vous convient ? Choisissez votre rendez-vous et réglez l’acompte de ${euros(info.deposit)} : il est confirmé tout de suite. Le reste, ${euros(Math.round((info.total - info.deposit) * 100) / 100)}, se règle à l’atelier.`;
        const book = $('[data-qa-book]');
        book.hidden = false;
        $('[data-qa-alt]').hidden = false;
        $('[data-qa-accept-only]').addEventListener('click', (e) => accept(e.currentTarget, e.currentTarget.textContent));
        book.addEventListener('click', () => {
          card.querySelector('.ctas').hidden = true;
          $('[data-qa-alt]').hidden = true;
          slotsBox(info);
        });
        if (want === 'slots') book.click();
        if (want === 'call') {
          const only = $('[data-qa-accept-only]');
          lead.textContent = `${hello} devis vous convient ? Confirmez-le ci-dessous : nous vous appelons pour fixer la date du rendez-vous. Vous pouvez aussi choisir votre créneau vous-même.`;
          only.classList.remove('link-btn');
          only.classList.add('btn', 'btn--primary');
          only.scrollIntoView({ block: 'center' });
        }
        return;
      }
      lead.textContent = `${hello} devis vous convient ? Confirmez-le ici : nous vous appelons ensuite pour fixer la date du rendez-vous.`;
      const btn = $('[data-qa-accept]');
      btn.hidden = false;
      btn.addEventListener('click', () => accept(btn, 'J’accepte ce devis'));
    })
    .catch(() => done('Votre devis', 'Le devis n’a pas pu être chargé pour le moment : réessayez dans un instant, ou appelez-nous.'));

  // the free slots for the quote's length, as a calendar: one month at a time, the days with a
  // free slot to touch (the others greyed: past, closed or full), then that day's times; then the
  // terms and the payment
  function slotsBox(info) {
    const wrap = $('[data-qa-slots]');
    const pay = $('[data-qa-pay]');
    const msg = $('[data-qa-msg]');
    const go = $('[data-qa-go]');
    const early = $('[data-qa-early]');
    const grid = $('[data-cal-grid]');
    const status = $('[data-cal-status]');
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const prev = $('[data-cal-prev]');
    const next = $('[data-cal-next]');
    const timesBox = $('[data-qa-times]');
    let chosen = null;
    let picked = ''; // the day shown under the calendar
    let monthData = {}; // { 'YYYY-MM-DD': { times, ends } }
    let request = 0;
    const first = parisDay();
    const last = addDays(first, HORIZON);
    // (the slot of the e-mail: its month first; one gone by, or too far, forgotten)
    const preDay = pre && pre[1] >= first && pre[1] <= last ? pre[1] : '';
    let preDone = !preDay;
    let month = (preDay || first).slice(0, 7);
    wrap.hidden = false;
    wrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
    // a promotion code and / or a gift card (one of each, 30 November 2026): the sums worked out by
    // the server (POST /api/devis/prix), shown above the payment, sent with the slot chosen
    const codeIn = $('[data-qa-code]');
    const giftIn = $('[data-qa-gift]');
    const codesMsg = $('[data-qa-codes-msg]');
    const sum = $('[data-qa-sum]');
    let offer = null;
    const clean = (v) => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 20);
    const payLabel = () => (offer ? (offer.dueNow > 0 ? `Payer l’acompte de ${euros(offer.dueNow)}` : 'Confirmer mon rendez-vous') : `Payer l’acompte de ${euros(info.deposit)}`);
    const showSum = () => {
      sum.textContent = '';
      sum.hidden = !offer;
      if (!offer) return;
      const line = (k, v, strong) => {
        const li = el('li');
        li.append(el('span', null, k), el(strong ? 'strong' : 'span', null, v));
        sum.append(li);
      };
      if (offer.code) line(`${offer.code.label} (${offer.code.code})`, `− ${euros(offer.code.off)}`);
      line('Total', euros(offer.total), true);
      line('Acompte', euros(offer.deposit));
      if (offer.gift) line(`${offer.gift.label || 'Carte cadeau'} ${offer.gift.code}`, `− ${euros(offer.gift.amount)}`);
      line('À payer maintenant', offer.dueNow > 0 ? euros(offer.dueNow) : 'rien : la carte le couvre', true);
      line('Reste à régler à l’atelier', euros(Math.max(0, Math.round((offer.total - offer.dueNow - (offer.gift?.amount || 0)) * 100) / 100)));
    };
    async function applyCodes() {
      const code = clean(codeIn.value);
      const gift = clean(giftIn.value);
      codeIn.value = code;
      giftIn.value = gift;
      codesMsg.classList.remove('is-ok', 'is-error');
      if (!code && !gift) {
        offer = null;
        codesMsg.textContent = '';
      } else {
        codesMsg.textContent = 'Vérification…';
        let j;
        try {
          j = await (await fetch(`${api}/api/devis/prix`, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ n: Number(n), t, code, gift }) })).json();
        } catch {
          j = { ok: false, error: 'La vérification n’a pas pu se faire : réessayez dans un instant.' };
        }
        // a gift card typed as the code: to its own field
        if (!j.ok && j.move) {
          codeIn.value = '';
          giftIn.value = j.move;
          return applyCodes();
        }
        if (!j.ok) {
          offer = null;
          codesMsg.textContent = j.error || 'Ce code n’est pas reconnu.';
          codesMsg.classList.add('is-error');
          (j.field === 'gift' ? giftIn : codeIn).focus();
        } else {
          offer = j;
          codesMsg.textContent = [j.code ? `Code ${j.code.code} : − ${euros(j.code.off)}.` : '', j.gift ? `Carte ${j.gift.code} : ${euros(j.gift.amount)} déduits.` : ''].filter(Boolean).join(' ');
          codesMsg.classList.add('is-ok');
        }
      }
      showSum();
      if (!go.disabled) go.textContent = payLabel();
    }
    $('[data-qa-apply]').addEventListener('click', () => applyCodes());
    for (const input of [codeIn, giftIn])
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          applyCodes();
        }
      });
    // the code and the card written on the quote by the workshop: there already, not to change
    if (info.promo || info.gift) {
      if (info.promo) {
        codeIn.value = info.promo.code;
        codeIn.readOnly = true;
      }
      if (info.gift) {
        giftIn.value = info.gift.code;
        giftIn.readOnly = true;
      }
      $('[data-qa-codes]').open = true;
      applyCodes();
    }
    // from a link (?code=NOEL, ?cadeau=…), or typed before the payment page was left: typed in, and checked
    else if (was?.code || was?.gift || q.get('code') || q.get('cadeau')) {
      codeIn.value = was?.code || q.get('code') || '';
      giftIn.value = was?.gift || q.get('cadeau') || '';
      $('[data-qa-codes]').open = true;
      applyCodes();
    }
    go.textContent = payLabel();
    $('[data-qa-slots-lead]').textContent =
      info.minutes >= DAY
        ? `Une journée de travail ou plus (${workLabel(info.minutes)}) : vous déposez le véhicule à 8 h le matin. Touchez un jour libre du calendrier : la restitution s’affiche, et le créneau vous est réservé pendant le paiement.`
        : 'Touchez un jour libre du calendrier, puis une heure d’arrivée : le créneau vous est réservé pendant le paiement.';

    // the months already asked for, kept a few minutes (the slot is checked again when booked);
    // the next two asked for in advance, so that turning a page shows its free days at once
    const months = new Map();
    const KEEP = 3 * 60000;
    const monthSlots = (m) => {
      const had = months.get(m);
      if (had && Date.now() - had.at < KEEP) return had;
      const [y, mo] = m.split('-').map(Number);
      const inMonth = new Date(Date.UTC(y, mo, 0)).getUTCDate();
      const from = `${m}-01` < first ? first : `${m}-01`;
      const entry = { at: Date.now(), data: null };
      entry.promise = fetch(`${api}/api/devis/creneaux?n=${n}&t=${t}&from=${from}&days=${inMonth - Number(from.slice(8)) + 1}`)
        .then((res) => res.json())
        .then((j) => {
          if (!j.ok) throw new Error(j.error);
          entry.data = Object.fromEntries((j.slots || []).filter((d) => d.times?.length).map((d) => [d.date, d]));
          return entry.data;
        })
        .catch((err) => {
          if (months.get(m) === entry) months.delete(m);
          throw err;
        });
      months.set(m, entry);
      return entry;
    };
    const prefetch = (m) => {
      let chain = Promise.resolve();
      for (let i = 0, x = m; i < 2; i++) {
        x = nextMonth(x);
        if (x > last.slice(0, 7)) break;
        const k = x;
        chain = chain.then(() => monthSlots(k).promise.catch(() => {}));
      }
    };

    const load = async (m, advance) => {
      month = m;
      const id = ++request;
      status.classList.remove('is-error');
      const [y, mo] = m.split('-').map(Number);
      $('[data-cal-month]').textContent = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, mo - 1, 15)));
      const entry = monthSlots(m);
      // already there: drawn at once, no « Recherche… » in between
      if (!entry.data) {
        monthData = {};
        render();
        status.textContent = 'Recherche des créneaux libres…';
      }
      try {
        const data = entry.data || (await entry.promise);
        if (id !== request) return;
        monthData = data;
      } catch (err) {
        if (id !== request) return;
        status.textContent = (!(err instanceof TypeError) && err.message) || 'Les créneaux n’ont pas pu être chargés : réessayez, ou appelez-nous.';
        return;
      }
      const days = Object.keys(monthData);
      // the first month with a free day
      if (advance && !days.length && m < last.slice(0, 7)) return load(nextMonth(m), true);
      render();
      status.textContent = days.length ? `${days.length} jour${days.length > 1 ? 's' : ''} avec des créneaux libres ce mois-ci. Les jours grisés sont complets ou fermés.` : 'Aucun créneau libre ce mois-ci : voyez le mois suivant, ou appelez-nous.';
      prefetch(m);
      if (!preDone && m === preDay.slice(0, 7)) {
        preDone = true;
        const b = monthData[preDay] ? (showDay(preDay, false), timesBox.querySelector(`.times__btn[data-time="${pre[2]}"]`)) : null;
        const cut = closed?.ok ? 'Paiement interrompu\u00a0: rien n’a été débité.' : 'Paiement interrompu.';
        if (left && b) {
          b.click();
          msg.textContent = `${cut} Votre créneau est toujours libre\u00a0: cochez les conditions pour reprendre le paiement.`;
          pay.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'end' });
        } else if (left) {
          status.textContent = `${cut} ${closed?.ok ? 'Votre créneau a été pris entre-temps\u00a0: choisissez-en un autre.' : 'Votre créneau reste retenu quelques minutes\u00a0: rechargez la page pour le reprendre, ou choisissez-en un autre.'} ${status.textContent}`;
          status.classList.add('is-error');
          $('[data-qa-cal]').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' });
        } else if (b) {
          b.click();
          status.textContent = 'Le créneau proposé dans notre e-mail est sélectionné : cochez les conditions et réglez l’acompte pour le réserver. Vous pouvez aussi en choisir un autre.';
        } else {
          status.textContent = monthData[preDay] ? 'L’heure proposée dans notre e-mail vient d’être prise : choisissez-en une autre ce jour-là, ou un autre jour.' : 'Le créneau proposé dans notre e-mail n’est plus libre : choisissez un autre jour dans le calendrier.';
          if (!days.length && m < last.slice(0, 7)) return load(nextMonth(m), true);
        }
      }
    };

    function render() {
      const [y, mo] = month.split('-').map(Number);
      const lead = (new Date(Date.UTC(y, mo - 1, 1)).getUTCDay() + 6) % 7;
      const inMonth = new Date(Date.UTC(y, mo, 0)).getUTCDate();
      const cells = ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((x, i) => `<span class="cal__dow" aria-hidden="true" title="${['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'][i]}">${x}</span>`);
      for (let i = 0; i < lead; i++) cells.push('<span></span>');
      for (let d = 1; d <= inMonth; d++) {
        const date = `${month}-${String(d).padStart(2, '0')}`;
        const day = monthData[date];
        const on = picked === date;
        cells.push(
          day
            ? `<button type="button" class="cal__day${on ? ' is-on' : ''}" data-date="${date}" aria-pressed="${on}" aria-label="${dayLabel(date)}, ${day.times.length} créneau${day.times.length > 1 ? 'x' : ''}">${d}</button>`
            : `<span class="cal__day is-off" aria-hidden="true">${d}</span>`
        );
      }
      grid.innerHTML = cells.join('');
      prev.disabled = month <= first.slice(0, 7);
      next.disabled = month >= last.slice(0, 7);
    }

    function showDay(date, chosenHere = true) {
      const day = monthData[date];
      if (!day) return;
      picked = date;
      render();
      timesBox.hidden = false;
      const title = $('[data-qa-times-title]');
      title.textContent = info.minutes >= DAY ? `Le ${dayLabel(date).toLowerCase()}` : `Heure d’arrivée le ${dayLabel(date).toLowerCase()}`;
      const list = $('[data-qa-times-list]');
      list.textContent = '';
      for (const [label, keep] of [
        ['Matin', (x) => x < '12:00'],
        ['Après-midi', (x) => x >= '12:00'],
      ]) {
        const ts = day.times.filter(keep);
        if (!ts.length) continue;
        const g = el('div', 'times__group');
        g.append(el('p', null, label));
        const l = el('div', 'times__list times__list--spans');
        for (const time of ts) {
          const on = chosen?.date === date && chosen?.time === time;
          const b = el('button', `times__btn${on ? ' is-on' : ''}`, spanLabel(date, time, day.ends));
          b.type = 'button';
          b.dataset.time = time;
          b.setAttribute('aria-pressed', String(on));
          b.addEventListener('click', () => {
            for (const x of list.querySelectorAll('.times__btn')) {
              x.classList.toggle('is-on', x === b);
              x.setAttribute('aria-pressed', String(x === b));
            }
            chosen = { date, time };
            $('[data-qa-chosen]').textContent = handOver(date, time, day.ends);
            // within the 14 days of withdrawal: the client asks for it to be done that day
            early.hidden = Date.parse(`${date}T12:00:00Z`) - Date.now() >= 14 * 86400000;
            pay.hidden = false;
            msg.textContent = '';
            pay.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          });
          l.append(b);
        }
        g.append(l);
        list.append(g);
      }
      if (!chosenHere) return;
      // the hours come next: for the keyboard, for a screen reader, and whole on the screen
      title.focus({ preventScroll: true });
      timesBox.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'nearest' });
    }

    grid.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-date]');
      if (b) showDay(b.dataset.date);
    });
    prev.addEventListener('click', () => load(prevMonth(month), false));
    next.addEventListener('click', () => load(nextMonth(month), false));
    go.addEventListener('click', async () => {
      if (!chosen) return;
      if (!$('[data-qa-terms]').checked) return (msg.textContent = 'Cochez les conditions de réservation pour continuer.');
      const earlyBox = early.querySelector('input');
      if (!early.hidden && !earlyBox.checked) return (msg.textContent = 'Cochez la demande de réalisation à la date choisie pour continuer.');
      go.disabled = true;
      go.textContent = 'Un instant…';
      try {
        const res = await fetch(`${api}/api/devis/reserver`, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ n: Number(n), t, date: chosen.date, time: chosen.time, code: offer?.code?.code || '', gift: offer?.gift?.code || '', consent: { terms: true, early: !early.hidden && earlyBox.checked } }) });
        const j = await res.json();
        if (j.taken) {
          // taken meanwhile: that month asked for again, on the other hours of that day
          const { date } = chosen;
          chosen = null;
          picked = '';
          months.delete(date.slice(0, 7));
          await load(date.slice(0, 7), false);
          timesBox.hidden = pay.hidden = true;
          if (monthData[date]) showDay(date);
          status.textContent = `${j.error || 'Ce créneau vient d’être pris\u00a0: choisissez-en un autre.'} ${status.textContent}`;
          status.classList.add('is-error');
          go.disabled = false;
          go.textContent = payLabel();
          return $('[data-qa-cal]').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' });
        }
        if (!j.ok || !j.url) throw new Error(j.error || 'La réservation n’a pas abouti.');
        opened.set({ n, ...chosen, code: offer?.code?.code || '', gift: offer?.gift?.code || '' });
        location.href = j.url;
      } catch (err) {
        go.disabled = false;
        go.textContent = payLabel();
        msg.textContent = `${err instanceof TypeError ? 'Connexion impossible.' : err.message} Réessayez, ou appelez-nous.`;
      }
    });
    // back with the browser's arrow, the page as it was left (its button still waiting): loaded again, as
    // with the arrow of the payment page
    addEventListener('pageshow', (e) => e.persisted && go.disabled && location.reload());
    load(month, !preDay);
  }
}
