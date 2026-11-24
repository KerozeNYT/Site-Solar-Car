// www.solarcar37.fr/devis/?n=12&t=…: the client's quote, from the button of its e-mail. The link
// only shows the quote (a mail scanner that opens links never accepts nor books anything). A quote
// written in the workshop's space: its lines, then « Choisir mon rendez-vous » — the free slots for
// its length, the booking terms, and the deposit paid on Stripe (the appointment confirmed once
// paid); or accepted only (the workshop calls back). Booking server: GET /api/devis,
// GET /api/devis/creneaux, POST /api/devis/reserver, POST /api/devis/accepter.
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
const euros = (n) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }).format(n);
const dayLabel = (date) => {
  const s = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`));
  return s.charAt(0).toUpperCase() + s.slice(1);
};
const hourLabel = (t) => t.replace(/^0/, '').replace(':', ' h ');
/** « Dépôt du véhicule : lundi 14 décembre à 8 h 00 — restitution : mardi 15 décembre, à partir de 10 h 00 » */
const handOver = (date, time, ends) => {
  const e = ends?.[time];
  if (!e) return `${dayLabel(date)} à ${hourLabel(time)}`;
  const [ed, et] = e.split(' ');
  return `Dépôt du véhicule : ${dayLabel(date)} à ${hourLabel(time)} — restitution : ${ed === date ? 'le même jour' : dayLabel(ed)}, à partir de ${hourLabel(et)}`;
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

export function startQuoteAccept(box) {
  const api = box.dataset.api;
  const q = new URLSearchParams(location.search);
  const n = q.get('n') || '';
  const t = q.get('t') || '';
  // the e-mail's two buttons: « … je choisis mon créneau » (the slots at once), « … rappelez-moi »
  // (its button shown first; never accepted without a click: a mail scanner opens links)
  const want = q.get('choix') === '1' ? 'slots' : q.get('rappel') === '1' ? 'call' : '';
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

  fetch(`${api}/api/devis?n=${n}&t=${t}`)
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
          const what = el('span', null, `${l.qty > 1 ? `${String(l.qty).replace('.', ',')} × ` : ''}${l.label}`);
          if (l.detail) what.append(el('small', null, l.detail));
          li.append(what, el('strong', null, euros(Math.round(l.qty * l.unit * 100) / 100)));
          items.append(li);
        }
        if (info.discount) row('Remise', `− ${euros(info.discount)}`);
        if (info.minutes > 0) row('Temps de travail', workLabel(info.minutes), false);
        row('Total', euros(info.total));
      } else {
        if (info.services) row('Prestation(s)', info.services);
        if (info.amount) row('Montant', euros(info.amount));
      }
      card.hidden = false;
      if (info.booked) return done('Rendez-vous réservé', 'Ce devis a déjà son rendez-vous : vous avez reçu la confirmation par e-mail. À bientôt à l’atelier !');
      if (info.status === 'valide' && !info.bookable) return done('Devis accepté', 'Ce devis est déjà accepté : nous vous appelons pour fixer la date du rendez-vous.');
      const hello = info.firstName ? `${info.firstName}, ce` : 'Ce';
      // written in the space: booked here, the deposit paid online
      if (info.bookable) {
        lead.textContent = `${hello} devis vous convient ? Choisissez votre rendez-vous et réglez l’acompte de ${euros(info.deposit)} : il est confirmé tout de suite. Le reste, ${euros(Math.round((info.total - info.deposit) * 100) / 100)}, se règle à l’atelier.`;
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

  // the free slots for the quote's length, four weeks at a time; then the terms and the payment
  function slotsBox(info) {
    const wrap = $('[data-qa-slots]');
    const list = $('[data-qa-days]');
    const more = $('[data-qa-more]');
    const pay = $('[data-qa-pay]');
    const msg = $('[data-qa-msg]');
    const go = $('[data-qa-go]');
    const early = $('[data-qa-early]');
    let chosen = null;
    let next = '';
    wrap.hidden = false;
    wrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
    go.textContent = `Payer l’acompte de ${euros(info.deposit)}`;
    const load = async (from) => {
      more.hidden = true;
      $('[data-qa-slots-lead]').textContent = 'Chargement des créneaux libres…';
      try {
        const res = await fetch(`${api}/api/devis/creneaux?n=${n}&t=${t}${from ? `&from=${from}` : ''}`);
        const j = await res.json();
        if (!j.ok) throw new Error(j.error);
        const days = (j.slots || []).filter((d) => d.times?.length);
        $('[data-qa-slots-lead]').textContent = !days.length
          ? 'Pas de créneau libre sur ces dates : voyez les suivantes, ou appelez-nous.'
          : info.minutes >= DAY
            ? `Une journée de travail ou plus (${workLabel(info.minutes)}) : vous déposez le véhicule à 8 h le matin. Touchez un jour : la restitution s’affiche, et le créneau vous est réservé pendant le paiement.`
            : 'Touchez une heure d’arrivée : le créneau vous est réservé pendant le paiement.';
        for (const d of days) {
          const g = el('div', 'times__group');
          g.append(el('p', null, dayLabel(d.date)));
          const l = el('div', 'times__list');
          for (const time of d.times) {
            const b = el('button', 'times__btn', spanLabel(d.date, time, d.ends));
            b.type = 'button';
            b.addEventListener('click', () => {
              for (const x of list.querySelectorAll('.times__btn.is-on')) x.classList.remove('is-on');
              b.classList.add('is-on');
              chosen = { date: d.date, time };
              $('[data-qa-chosen]').textContent = handOver(d.date, time, d.ends);
              // within the 14 days of withdrawal: the client asks for it to be done that day
              early.hidden = Date.parse(`${d.date}T12:00:00Z`) - Date.now() >= 14 * 86400000;
              pay.hidden = false;
              msg.textContent = '';
              pay.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            });
            l.append(b);
          }
          g.append(l);
          list.append(g);
        }
        next = addDays(j.from, 28);
        more.hidden = false;
      } catch (err) {
        $('[data-qa-slots-lead]').textContent = err.message || 'Les créneaux n’ont pas pu être chargés : réessayez, ou appelez-nous.';
      }
    };
    more.addEventListener('click', () => load(next));
    go.addEventListener('click', async () => {
      if (!chosen) return;
      if (!$('[data-qa-terms]').checked) return (msg.textContent = 'Cochez les conditions de réservation pour continuer.');
      const earlyBox = early.querySelector('input');
      if (!early.hidden && !earlyBox.checked) return (msg.textContent = 'Cochez la demande de réalisation à la date choisie pour continuer.');
      go.disabled = true;
      go.textContent = 'Un instant…';
      try {
        const res = await fetch(`${api}/api/devis/reserver`, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ n: Number(n), t, date: chosen.date, time: chosen.time, consent: { terms: true, early: !early.hidden && earlyBox.checked } }) });
        const j = await res.json();
        if (!j.ok || !j.url) throw new Error(j.error || 'La réservation n’a pas abouti.');
        location.href = j.url;
      } catch (err) {
        go.disabled = false;
        go.textContent = `Payer l’acompte de ${euros(info.deposit)}`;
        msg.textContent = `${err.message} Réessayez, ou appelez-nous.`;
      }
    });
    load('');
  }
}
