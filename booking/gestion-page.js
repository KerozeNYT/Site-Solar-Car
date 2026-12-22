/**
 * « Ma société » (22 December 2026, docs/ATELIER.md): the pages of the workshop's management.
 *
 *   /atelier/gestion         the year at a glance: what is received, spent, due to the URSSAF, what
 *                            is left; the months, the goal, what each service brings an hour, the
 *                            weeks to fill, the appointments not settled
 *   /atelier/depenses        the expenses: written in a line or from a receipt's photo, the regular
 *                            ones, by category, exported for Excel
 *   /atelier/previsionnel    the year ahead: what will come in, go out, the contributions of the
 *                            self-employed regime (booking/previsionnel.js), their schedule
 *   /atelier/urssaf          the turnover to declare, what to put aside, the thresholds, the settings
 *   /atelier/echeances       the deadlines (legal ones computed, the workshop's own)
 *   /atelier/stock           films and products: what is left, the alert, received, used
 *   /atelier/relances        the clients to contact again
 *   /atelier/briefing        the day in a few full screens, read aloud on demand
 *
 * The figures come from booking/gestion-store.js (the sums: booking/gestion.js). `gestionPages(ui)`
 * takes the space's own tools (page, esc, eur, ico…: booking/atelier.js).
 */
import { bookingRules as R } from '../content/booking.js';
import { db } from './store.js';
import { addDays, frenchHolidays, zonedToUtc } from './schedule.js';
import { CATS, MONTHS, SHORT, fr, limitsOf, catName, catIcon, amountOf, quickExpense, round2 } from './gestion.js';
import { AFTER, goodsOf } from './previsionnel.js';
import { draftOn } from './redaction.js';
import { readTicket, stripeFeesOf } from './gestion-jobs.js';

const PAID = [['carte', 'Carte'], ['prelevement', 'Prélèvement'], ['virement', 'Virement'], ['especes', 'Espèces'], ['cheque', 'Chèque'], ['stripe', 'Retenu par Stripe'], ['autre', 'Autre']];
const paidName = (k) => PAID.find(([x]) => x === k)?.[1] || 'Autre';
const EVERY = [['mois', 'Chaque mois'], ['trimestre', 'Chaque trimestre'], ['an', 'Chaque année']];
const everyName = { mois: 'par mois', trimestre: 'par trimestre', an: 'par an' };
const ymd = (d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d || ''));
const ym = (d) => /^\d{4}-(0[1-9]|1[0-2])$/.test(String(d || ''));
const num = (v) => {
  const n = Number(String(v ?? '').replace(/[\s\u00a0\u202f€%]/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
};
const dec = (n) => String(round2(n)).replace('.', ',');
const plural = (n, one, many = `${one}s`) => `${n} ${n > 1 ? many : one}`;
const pct = (n) => `${Math.round(n * 100)} %`;
const URSSAF = 'https://www.autoentrepreneur.urssaf.fr';

/** the round figures of an axis: the top of the scale and its lines */
export function scaleOf(max) {
  if (!(max > 0)) return { top: 1000, step: 250 };
  const raw = max / 4;
  const p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((k) => k * p).find((s) => s >= raw);
  return { top: step * Math.ceil(max / step - 1e-9), step };
}

export function gestionPages(ui) {
  const { page, esc, eur, ico, back, paris, dayLabel, hour, name, cap, csvText, atelierFetch, b64, agenda, bookingHref, kindNames } = ui;
  const flat = (n) => eur(Math.round(Number(n) || 0));
  const day = (d, o) => esc(dayLabel(d, o || { day: 'numeric', month: 'short' }));
  const monthName = (k) => `${MONTHS[Number(k.slice(5, 7)) - 1]} ${k.slice(0, 4)}`;
  const inDays = (n) => (n < 0 ? `en retard de ${plural(-n, 'jour')}` : n === 0 ? 'aujourd’hui' : n === 1 ? 'demain' : `dans ${n} jours`);

  const NAV = [
    ['/atelier/gestion', 'Vue d’ensemble'],
    ['/atelier/depenses', 'Dépenses'],
    ['/atelier/previsionnel', 'Prévisionnel'],
    ['/atelier/urssaf', 'URSSAF et seuils'],
    ['/atelier/echeances', 'Échéances'],
    ['/atelier/stock', 'Stock'],
    ['/atelier/relances', 'À recontacter'],
    ['/atelier/recettes', 'Recettes'],
  ];
  const nav = (at) => `<nav class="chips chips--scroll" aria-label="Ma société">${NAV.map(([h, l]) => `<a href="${h}"${h === at ? ' aria-current="page"' : ''}>${l}</a>`).join('')}</nav>`;

  // ---------------------------------------------------------------- the dials of the dashboard
  /** a dial like a car's: 240° from the left, its needle on value / max; `red`: where its red zone
   *  starts (0-1). The figure is text (« Masquer les chiffres » hides it) */
  function dial({ value, max, red = 0, label, big, sub, cls = '', href = '' }) {
    const share = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
    const at = (deg, r) => [100 + r * Math.sin((deg * Math.PI) / 180), 100 - r * Math.cos((deg * Math.PI) / 180)].map((n) => n.toFixed(1)).join(' ');
    const arc = (a, z, r) => `M${at(a, r)}A${r} ${r} 0 ${z - a > 180 ? 1 : 0} 1 ${at(z, r)}`;
    const ticks = Array.from({ length: 25 }, (_, i) => {
      const a = -120 + i * 10;
      const main = i % 3 === 0;
      return `<path class="dial__t${main ? ' is-main' : ''}${red && i / 24 >= red ? ' is-red' : ''}" d="M${at(a, main ? 70 : 74)}L${at(a, 79)}"/>`;
    }).join('');
    const tag = href ? 'a' : 'div';
    return `<${tag} class="dial ${cls}"${href ? ` href="${href}"` : ''}><svg viewBox="0 0 200 158" aria-hidden="true"><path class="dial__bg" d="${arc(-120, 120, 88)}"/>${red ? `<path class="dial__red" d="${arc(-120 + 240 * red, 120, 88)}"/>` : ''}<path class="dial__on" pathLength="100" stroke-dasharray="${(share * 100).toFixed(1)} 100" d="${arc(-120, 120, 88)}"/>${ticks}<g class="dial__n" style="transform:rotate(${(-120 + 240 * share).toFixed(1)}deg)"><path d="M97.4 108 99.4 34h1.2l2 74z"/></g><circle class="dial__hub" cx="100" cy="100" r="8.5"/></svg><span class="dial__r"><b>${big}</b><small>${label}</small></span>${sub ? `<span class="dial__s">${sub}</span>` : ''}</${tag}>`;
  }

  /** received − spent − contributions = what is left */
  const flow = ({ ca, out, dues, rate, words = 'Encaissé' }) => {
    const net = round2(ca - out - dues);
    return `<div class="flow"><div><small>${words}</small><b>${eur(ca)}</b></div><i>−</i><div><small>Dépenses</small><b>${eur(out)}</b></div><i>−</i><div><small>Cotisations (${dec(rate)} %)</small><b>${eur(dues)}</b></div><i>=</i><div class="flow__net${net < 0 ? ' is-neg' : ''}"><small>Il vous reste</small><b>${eur(net)}</b></div></div>`;
  };

  /** the home page's dials: the month, the year against the VAT threshold, what is left */
  function cockpit(o, ms, month) {
    if (!o?.month) return '';
    const m = o.month;
    const net = round2(m.ca - m.out - m.dues);
    const vat = o.gauges[0];
    const max = ms.goal || Math.max(1000, Math.ceil((ms.ca * 1.25) / 500) * 500);
    return `<div class="dials">${dial({ cls: 'dial--big', value: ms.ca, max, label: ms.goal ? `sur ${flat(ms.goal)} visés` : `prestations de ${esc(month)}`, big: `<span data-n="${Math.round(ms.ca)}" data-eur>${flat(ms.ca)}</span>`, sub: ms.goal ? `${Math.round((ms.ca / ms.goal) * 100)} % de l’objectif du mois` : 'Fixez un objectif : l’aiguille le vise' })}${dial({ cls: `dial--s${net < 0 ? ' dial--bad' : ''}`, value: Math.max(0, net), max: Math.max(m.ca, 1), label: 'il vous reste', big: flat(net), sub: `sur ${flat(m.ca)} encaissés`, href: '/atelier/gestion' })}${dial({ cls: `dial--s dial--${vat.state}`, value: vat.value, max: o.gauges[1].max, red: vat.max / o.gauges[1].max, label: `encaissés en ${o.year}`, big: flat(vat.value), sub: `TVA à partir de ${flat(vat.max)}`, href: '/atelier/urssaf#seuils' })}</div>
${flow({ ca: m.ca, out: m.out, dues: m.dues, rate: o.rate })}`;
  }

  // ---------------------------------------------------------------- the months of the year
  // (the forecast draws it too: `next` names the hatched bars, `sums` adds what is left in the end)
  function monthsChart(o, { title = 'Mois par mois', id = 'mois', next = 'Déjà réservé', words = 'déjà réservés', sums = null, note = '' } = {}) {
    const rows = o.months.map((m, i) => ({ ...m, spent: round2(m.out + m.dues), was: o.before[i]?.ca || 0, net: round2((sums ? m.ca + m.booked : m.ca) - m.out - m.dues), sum: sums?.[i].sum }));
    const { top, step } = scaleOf(Math.max(...rows.map((m) => Math.max(m.ca + m.booked, m.spent))));
    const lines = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
    const h = (n) => `${Math.max(0, (n / top) * 100).toFixed(2)}%`;
    const cur = o.today.slice(0, 7);
    const col = (m) => {
      const label = cap(MONTHS[Number(m.key.slice(5)) - 1]);
      return `<a class="mch__m${m.key === cur ? ' is-now' : ''}" href="/atelier/recettes?mois=${m.key}" aria-label="${esc(label)} : ${sums ? `${esc(eur(m.ca + m.booked))} ${m.past ? 'encaissés' : words}` : `${esc(eur(m.ca))} encaissés`}, ${esc(eur(m.spent))} sortis"><span class="mch__bars"><span class="mch__b mch__b--in" style="height:${h(m.ca)}"></span>${m.booked > 0 ? `<span class="mch__b mch__b--next" style="height:${h(m.booked)};bottom:calc(${h(m.ca)} + ${m.ca > 0 ? 2 : 0}px)"></span>` : ''}<span class="mch__b mch__b--out" style="height:${h(m.spent)}"></span></span><span class="mch__l">${esc(label.slice(0, 1))}<em>${esc(SHORT[Number(m.key.slice(5)) - 1].slice(1))}</em></span><span class="mch__tip" role="tooltip"><b>${esc(label)}</b>${sums && !m.past ? '' : `<span><i class="k k--in"></i>${eur(m.ca)} encaissés</span>`}${m.booked > 0 ? `<span><i class="k k--next"></i>${eur(m.booked)} ${words}</span>` : ''}<span><i class="k k--out"></i>${eur(m.spent)} sortis</span><span>Reste ${eur(m.net)}</span>${m.was ? `<span class="dim">${Number(o.year) - 1} : ${eur(m.was)}</span>` : ''}</span></a>`;
    };
    const table = `<details class="mch__t"><summary>Voir le tableau</summary><div class="tscroll"><table><thead><tr><th>Mois</th><th class="n">Encaissé</th><th class="n">Dépenses</th><th class="n">Cotisations</th><th class="n">Reste</th>${sums ? '<th class="n">Cumul</th>' : ''}</tr></thead><tbody>${rows.map((m) => `<tr><td>${esc(cap(MONTHS[Number(m.key.slice(5)) - 1]))}${sums && m.past ? '<small>réel</small>' : ''}</td><td class="n">${eur(sums ? m.ca + m.booked : m.ca)}</td><td class="n">${eur(m.out)}</td><td class="n">${eur(m.dues)}</td><td class="n">${eur(m.net)}</td>${sums ? `<td class="n">${eur(m.sum)}</td>` : ''}</tr>`).join('')}</tbody></table></div></details>`;
    return `<section class="card" id="${id}"><h2>${ico('chart')} ${esc(title)}, ${esc(o.year)}</h2>${note ? `<p class="dim" style="margin:-6px 0 16px">${esc(note)}</p>` : ''}<div class="mch__k"><span><i class="k k--in"></i>Encaissé</span>${next ? `<span><i class="k k--next"></i>${esc(next)}</span>` : ''}<span><i class="k k--out"></i>Sorti (dépenses et cotisations)</span></div><div class="mch"><div class="mch__grid" aria-hidden="true">${lines.map((v) => `<span style="bottom:${h(v)}"><em>${flat(v)}</em></span>`).join('')}</div><div class="mch__cols">${rows.map(col).join('')}</div></div>${table}</section>`;
  }

  // ---------------------------------------------------------------- the weeks to fill
  /** how full the four weeks to come are: working hours taken by the agenda */
  async function weeksCard(env, today) {
    const monday = addDays(today, -((new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7));
    const events = await agenda(env, today, addDays(monday, 27)).catch(() => null);
    if (!events) return '';
    const at = (d, t) => zonedToUtc(d, t, R.timeZone);
    const weeks = Array.from({ length: 4 }, (_, w) => {
      let open = 0;
      let taken = 0;
      let free = 0;
      for (let i = 0; i < 7; i++) {
        const d = addDays(monday, w * 7 + i);
        if (d < today || !R.days.includes(i + 1) || frenchHolidays(Number(d.slice(0, 4))).has(d)) continue;
        const busy = events.filter((x) => !x.depot && (x.date === d || (x.allDay && x.start <= at(d, '08:00') && x.end > at(d, '08:00')))).map((x) => (x.allDay ? [at(d, '00:00'), at(addDays(d, 1), '00:00')] : [x.start, x.end])).sort((a, z) => a[0] - z[0]);
        for (const [a, z] of R.periods) {
          const [p0, p1] = [at(d, a), at(d, z)];
          open += p1 - p0;
          let cur = p0;
          for (const [s, e] of busy) {
            const [x0, x1] = [Math.max(cur, s), Math.min(p1, e)];
            if (x1 > x0) {
              taken += x1 - x0;
              cur = x1;
            }
          }
        }
        for (const t of R.starts) {
          const s = at(d, t);
          if (!busy.some(([a, z]) => a < s + 2 * 3600000 && z > s)) free++;
        }
      }
      return { from: addDays(monday, w * 7), share: open ? taken / open : null, free };
    }).filter((w) => w.share !== null);
    if (!weeks.length) return '';
    const low = weeks.slice(0, 3).filter((w) => w.share < 0.5);
    return `<section class="card" id="remplissage"><h2>${ico('cal')} Semaines à remplir <a class="right" href="/atelier/agenda">Agenda</a></h2><ul class="hb">${weeks
      .map((w) => `<li><a href="/atelier/agenda?date=${w.from}"><span class="hb__l">Semaine du ${day(w.from)}<small>${w.free ? `${plural(w.free, 'créneau libre', 'créneaux libres')}` : 'complet'}</small></span><span class="hb__t"><i class="${w.share >= 0.8 ? 'is-ok' : w.share < 0.5 ? 'is-low' : ''}" style="width:${pct(w.share).replace(' ', '')}"></i></span><b>${pct(w.share)}</b></a></li>`)
      .join('')}</ul>${low.length ? `<p class="hint">Un creux se remplit avec ceux qui vous connaissent déjà : <a href="/atelier/relances">les clients à recontacter</a>, ou <a href="/atelier/campagnes">une campagne</a>.</p>` : ''}</section>`;
  }

  // ---------------------------------------------------------------- the year at a glance
  const setup = (st) =>
    st.ready
      ? ''
      : `<a class="setup" href="/atelier/urssaf#reglages">${ico('gear')}<span><b>Réglez votre gestion en une minute</b><span>Votre régime, versement libératoire, ce que vous avez encaissé avant l’atelier : tant que ce n’est pas fait, les cotisations et les seuils sont une estimation.</span></span></a>`;

  const adviceCard = (list) =>
    list.length
      ? `<section class="card"><h2>${ico('bolt')} Ce qui mérite votre attention</h2><ul class="adv">${list.map((a) => `<li class="adv--${a.tone}"><a href="${esc(a.href)}">${ico(a.icon)}<span><b>${esc(a.title)}</b><span>${esc(a.text)}</span></span><em>${esc(a.act)}</em></a></li>`).join('')}</ul></section>`
      : '';

  function goalCard(o) {
    const g = o.goalPlan;
    const y = o.goalYear;
    const l = limitsOf(y, o.settings.tiBase === 'reel' ? 0 : goodsOf(o.settings, y));
    const warn = g.goal > l.micro ? `Au-dessus du plafond micro-entreprise (${flat(l.micro)}) : parlez-en à un comptable avant d’y arriver.` : g.goal > l.vat ? `Cet objectif dépasse le seuil de TVA (${flat(l.vat)}) : il faudra facturer la TVA. Vos clients particuliers ne la récupèrent pas, donc prévoyez vos prix en conséquence.` : '';
    const line = (v, t) => `<div><b>${v}</b><small>${t}</small></div>`;
    return `<section class="card" id="objectif"><h2>${ico('target')} Objectif ${esc(y)}</h2>${
      g.goal
        ? `<div class="plan">${line(flat(g.month), 'à encaisser par mois')}${g.cars ? line(esc(dec(g.carsWeek)), `voitures par semaine, à ${flat(o.basket)} en moyenne`) : line(flat(g.week), 'par semaine travaillée')}${line(flat(g.dues), 'de cotisations sur l’année')}${line(flat(g.net), `pour vous, soit ${flat(g.netMonth)} par mois`)}</div>
<p class="hint">Calculé avec ${dec(g.rate)} % de cotisations${g.ti ? ' (régime des indépendants)' : ''}, ${flat(g.spent)} de dépenses sur l’année ${o.fixedYear ? `(dont ${flat(o.fixedYear)} de charges fixes)` : '(au rythme des 90 derniers jours)'} et ${o.settings.weeks} semaines travaillées. <a href="/atelier/previsionnel?annee=${esc(y)}">Voir le prévisionnel ${esc(y)}</a></p>${warn ? `<p class="msg msg--warn" style="margin:12px 0 0">${esc(warn)}</p>` : ''}`
        : `<p class="dim" style="margin:-6px 0 12px">Donnez un chiffre à encaisser sur l’année : l’atelier le traduit en euros par mois, en voitures par semaine, et vous dit ce qu’il vous en restera.</p>`
    }<form method="post" action="/atelier/gestion/objectif" class="row goalform"><input type="hidden" name="annee" value="${esc(y)}"><div><label for="g-goal">À encaisser en ${esc(y)} (€)</label><input id="g-goal" name="objectif" inputmode="numeric" value="${g.goal || ''}" placeholder="ex. 60000"></div><div><label for="g-weeks">Semaines travaillées</label><input id="g-weeks" name="semaines" type="number" min="20" max="52" value="${o.settings.weeks}"></div><div class="goalform__b"><button class="small">${g.goal ? 'Recalculer' : 'Faire le plan'}</button></div></form></section>`;
  }

  function servicesCard(o) {
    const list = o.services.filter((x) => x.ca > 0);
    if (!list.length) return '';
    const top = Math.max(...list.map((x) => x.hourly), 1);
    return `<section class="card" id="services"><h2>${ico('clock')} Ce que rapporte une heure</h2><p class="dim" style="margin:-6px 0 12px">Vos rendez-vous des 12 derniers mois, au temps prévu dans l’agenda, avant dépenses et cotisations.</p><ul class="hb">${list
      .map((x) => `<li><span><span class="hb__l">${esc(x.name)}<small>${plural(x.n, 'voiture')} · ${flat(x.ca)}</small></span><span class="hb__t"><i style="width:${((x.hourly / top) * 100).toFixed(1)}%"></i></span><b>${x.hourly ? `${flat(x.hourly)}<small>/h</small>` : '—'}</b></span></li>`)
      .join('')}</ul></section>`;
  }

  const unpaidCard = (u) =>
    u.n
      ? `<section class="card" id="impayes"><h2>${ico('euro')} Rendez-vous passés sans solde noté <span class="right">${eur(u.total)}</span></h2><p class="dim" style="margin:-6px 0 10px">Payé le jour même mais jamais noté, ou vraiment dû : ouvrez le rendez-vous et touchez « Encaisser ».</p>${[u.rows.slice(0, 6), u.rows.slice(6)].map((l, i) => (l.length ? `${i ? `<details class="more"><summary>Voir les ${l.length} autres</summary>` : ''}<ul class="todo">${l
          .map((r) => `<li><a href="${bookingHref(r.session)}"><span><b>${esc(name(r))}</b><span class="dim">${day(r.date, { day: 'numeric', month: 'short', year: 'numeric' })}${r.vehicle ? ` · ${esc(r.vehicle)}` : ''}</span></span><span class="todo__side"><b>${eur(r.total - r.paid)}</b></span></a></li>`)
          .join('')}</ul>${i ? '</details>' : ''}` : '')).join('')}${u.n > u.rows.length ? `<p class="dim">Et ${u.n - u.rows.length} de plus.</p>` : ''}</section>`
      : '';

  const deadlineRow = (d) => `<li class="ech${d.days < 0 ? ' ech--late' : d.days <= 7 ? ' ech--soon' : ''}"><span class="ech__d"><b>${Number(d.date.slice(8))}</b><small>${esc(SHORT[Number(d.date.slice(5, 7)) - 1])}</small></span><span class="ech__t">${d.href ? `<a href="${d.href}">${esc(d.title)}</a>` : `<b>${esc(d.title)}</b>`}<small>${esc(inDays(d.days))}${d.every ? ` · revient ${esc({ mois: 'chaque mois', trimestre: 'chaque trimestre', an: 'chaque année' }[d.every])}` : ''}</small></span></li>`;

  async function overviewPage(env, url, now) {
    const o = await db(env, 'gestion/overview', { year: url.searchParams.get('annee') || '', now });
    const past = Number(o.year) < Number(o.thisYear);
    const future = Number(o.year) > Number(o.thisYear);
    const [vat, vatMax] = o.gauges;
    const net = round2(o.ca - o.out - o.dues);
    const goal = o.plan.goal;
    const m = o.month;
    const p = o.periods.find((x) => !x.open && !x.done && x.ca > 0) || (o.ti ? null : o.periods[0]);
    const pay = o.ti?.next;
    const weeks = past || future ? '' : await weeksCard(env, o.today);
    const next = o.deadlines.slice(0, 4);
    const trend = m && m.prevSoFar > 0 ? Math.round(((m.ca - m.prevSoFar) / m.prevSoFar) * 100) : null;
    const top = goal || Math.max(o.forecast, vat.max * 0.6, 1000);
    const body = `<div class="pagehead"><h1>Ma <em>société</em></h1><div class="btns"><a class="btn small" href="/atelier/depenses#ajouter">${ico('plus')} Dépense</a><a class="btn ghost small" href="/atelier/briefing">${ico('sun')} Briefing</a></div></div>
${nav('/atelier/gestion')}${setup(o.settings)}
<section class="card cockpit"><div class="ca__head"><h2>${ico('gauge')} L’année ${esc(o.year)}</h2><div class="yearnav"><a href="/atelier/gestion?annee=${Number(o.year) - 1}" aria-label="Année précédente">‹</a><b>${esc(o.year)}</b><a href="/atelier/gestion?annee=${Number(o.year) + 1}" aria-label="Année suivante">›</a></div></div>
<div class="dials">${dial({ cls: 'dial--big', value: o.received, max: top, label: goal ? `sur ${flat(goal)} visés` : 'encaissés', big: `<span data-n="${Math.round(o.received)}" data-eur>${flat(o.received)}</span>`, sub: past ? 'année terminée' : future ? 'l’année n’a pas commencé' : `fin d’année à ce rythme : ${flat(o.forecast)}` })}${dial({ cls: `dial--s${net < 0 ? ' dial--bad' : ''}`, value: Math.max(0, net), max: Math.max(o.ca, 1), label: 'il vous reste', big: flat(net), sub: 'après dépenses et cotisations' })}${dial({ cls: `dial--s dial--${vat.state}`, value: vat.value, max: vatMax.max, red: vat.max / vatMax.max, label: 'seuil de TVA', big: vat.left > 0 ? flat(vat.left) : 'dépassé', sub: vat.left > 0 ? 'de marge avant la TVA' : `au-delà de ${flat(vat.max)}`, href: '/atelier/urssaf#seuils' })}</div>
${flow({ ca: o.ca, out: o.out, dues: o.dues, rate: o.ti?.start && o.ca > 0 ? round2((o.dues / o.ca) * 100) : o.rate })}${o.outside ? `<p class="hint">Plus ${eur(o.outside)} encaissés hors de l’atelier en ${esc(o.year)}, comptés pour les seuils.</p>` : ''}</section>
${
  m
    ? `<div class="grid"><section class="card"><h2>${ico('euro')} ${esc(cap(monthName(m.key)))}</h2><ul class="recap"><li><span>Encaissé${trend !== null ? `<small>${trend >= 0 ? '+' : '−'}${Math.abs(trend)} % par rapport au mois dernier à la même date</small>` : ''}</span><b>${eur(m.ca)}</b></li><li><span>Encore à encaisser<small>rendez-vous à venir ce mois-ci</small></span><b>${eur(m.booked)}</b></li><li><span>Dépenses${m.ahead ? `<small>et ${eur(m.ahead)} de charges fixes d’ici la fin du mois</small>` : ''}</span><b>${eur(m.out)}</b></li><li><span>Cotisations à mettre de côté</span><b>${eur(m.dues)}</b></li></ul><div class="recap__tot"><span>Il vous reste</span><b>${eur(m.ca - m.out - m.dues)}</b></div></section>
${o.ti?.start ? `<section class="card"><h2>${ico('shield')} URSSAF <a class="right" href="/atelier/previsionnel?annee=${esc(o.year)}">L’année ${esc(o.year)}</a></h2><ul class="recap"><li><span>${o.ti.start.paid ? 'Cotisations payées' : 'À payer'}<small>${o.ti.start.paid ? `le ${day2(o.ti.start.paid)}` : o.ti.start.debt.state === 'demande' ? `délai demandé le ${day2(o.ti.start.debt.asked)}, réponse attendue` : o.ti.start.debt.state === 'accorde' ? esc(planWords(o.ti.start.debt)) : !o.ti.start.by ? 'montant estimé' : o.ti.start.by < o.today ? `<span class="warn">date limite passée depuis le ${day2(o.ti.start.by)}</span>` : `avant le ${day2(o.ti.start.by)}`}</small></span><b>${eur(o.ti.start.debt.left || o.ti.start.amount)}</b></li></ul><p class="hint">Indépendant depuis le ${esc(fr(o.ti.start.from))} : plus de déclaration chaque mois. <a href="/atelier/previsionnel?annee=${Number(o.year) + 1}">Préparer ${Number(o.year) + 1}</a>.</p></section></div>` : !p ? `<section class="card"><h2>${ico('shield')} URSSAF <a class="right" href="/atelier/previsionnel">Prévisionnel</a></h2><ul class="recap">${pay ? `<li><span>Prochain prélèvement<small>le ${day2(pay.date)}</small></span><b>${eur(pay.amount)}</b></li>` : ''}${o.ti?.drift ? `<li><span>Cotisations de l’année<small>au rythme actuel</small></span><b>${eur(o.ti.drift.total)}</b></li><li><span>Demandées par l’URSSAF<small>selon votre prévisionnel</small></span><b>${eur(o.ti.drift.asked)}</b></li>` : ''}</ul><p class="hint">L’écart se règle après votre déclaration de revenus : <a href="/atelier/previsionnel#ajustement">voir l’ajustement</a>.</p></section></div>` : `<section class="card"><h2>${ico('shield')} URSSAF <a class="right" href="/atelier/urssaf">Déclarer</a></h2><ul class="recap"><li><span>${esc(cap(p.label))}<small>${p.done ? 'déclaré' : p.open ? 'période en cours' : `à déclarer avant le ${day(p.due, { day: 'numeric', month: 'long' })}`}</small></span><b>${eur(p.ca)}</b></li><li><span>À payer dessus</span><b>${eur(p.due2.total)}</b></li></ul><p class="hint">Mettez cette somme de côté dès l’encaissement : elle n’est pas à vous.</p></section></div>`}`
    : ''
}
${adviceCard(past ? [] : o.advice)}
${monthsChart(o)}
<div class="grid">${goalCard(o)}${servicesCard(o)}</div>
<div class="grid">${weeks}<section class="card"><h2>${ico('bell')} Prochaines échéances <a class="right" href="/atelier/echeances">Toutes</a></h2>${next.length ? `<ul class="echs">${next.map(deadlineRow).join('')}</ul>` : '<p class="empty">Rien dans l’année qui vient.</p>'}</section></div>
${past ? '' : unpaidCard(o.unpaid)}`;
    return page('Ma société', '/atelier/gestion', body, url, { now });
  }

  // ---------------------------------------------------------------- the expenses
  const catSelect = (id, v, auto) => `<select id="${id}" name="cat">${auto ? `<option value="">Automatique</option>` : ''}${CATS.map(([k, l]) => `<option value="${k}"${v === k ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  const howSelect = (id, v) => `<select id="${id}" name="how">${PAID.map(([k, l]) => `<option value="${k}"${v === k ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  const ticketInput = (id) => `<label for="${id}">Photo du ticket (facultatif)</label><input id="${id}" name="ticket" type="file" accept="image/*" data-compress>`;

  async function expensesPage(env, url, now) {
    const today = paris(now).date;
    const year = /^20\d{2}$/.test(url.searchParams.get('annee') || '') ? url.searchParams.get('annee') : '';
    const month = ym(url.searchParams.get('mois')) ? url.searchParams.get('mois') : today.slice(0, 7);
    const q = String(url.searchParams.get('q') || '').trim().slice(0, 60);
    const cat = CATS.some(([k]) => k === url.searchParams.get('cat')) ? url.searchParams.get('cat') : '';
    const span = q ? ['2000-01-01', '2100-01-01'] : year ? [`${year}-01-01`, `${year}-12-31`] : [`${month}-01`, addDays(`${addDays(`${month}-01`, 32).slice(0, 7)}-01`, -1)];
    const r = await db(env, 'gestion/expenses', { from: span[0], to: span[1], cat, q, now });
    const label = q ? `« ${q} »` : year ? `l’année ${year}` : monthName(month);
    const here = q ? `q=${encodeURIComponent(q)}` : year ? `annee=${year}` : `mois=${month}`;
    const prev = addDays(`${month}-01`, -1).slice(0, 7);
    const next = addDays(`${month}-01`, 32).slice(0, 7);
    const cats = Object.entries(r.byCat).sort((a, z) => z[1] - a[1]);
    const top = Math.max(...cats.map(([, v]) => v), 1);
    const plans = r.plans;
    const on = plans.filter((p) => p.active);
    const monthly = round2(on.reduce((a, p) => a + p.amount / { mois: 1, trimestre: 3, an: 12 }[p.every], 0));
    const stripe = !!env.STRIPE_SECRET_KEY && !year && !q && month < today.slice(0, 7) && !r.rows.some((x) => x.ref === `stripe-${month}`);
    const rows = r.rows
      .map((x) => `<li><a href="/atelier/depenses/${x.id}">${ico(catIcon(x.cat))}<span><b>${esc(x.label)}</b><span class="dim">${day(x.date, { day: 'numeric', month: 'short', ...(q || year ? { year: 'numeric' } : {}) })} · ${esc([x.supplier && x.supplier !== x.label ? x.supplier : '', catName(x.cat), paidName(x.how), x.plan ? 'charge fixe' : ''].filter(Boolean).join(' · '))}</span></span>${x.ticket ? `<span class="tag tag--gold">ticket</span>` : ''}<b class="exp__n">${eur(x.amount)}</b></a></li>`)
      .join('');
    const read = draftOn(env);
    const body = `<div class="pagehead"><h1>Vos <em>dépenses</em></h1><a class="btn ghost small" href="/atelier/depenses.csv?${here}">${ico('download')} Exporter pour Excel</a></div>
${nav('/atelier/depenses')}
<form class="card" method="post" action="/atelier/depenses" enctype="multipart/form-data" id="ajouter" data-expense><h2>${ico('plus')} Noter une dépense</h2>
<label for="e-quick">En une ligne</label><input id="e-quick" name="vite" class="quick" placeholder="45,90 essence" autocomplete="off" enterkeyhint="done">
<p class="hint" style="margin:-6px 0 12px">Le montant et ce que c’est : la catégorie se trouve toute seule.</p>
${ticketInput('e-ticket')}
${read ? `<p class="ticketread" data-ticket hidden><button type="button" class="ghost small" data-ticket-go>${ico('search')} Lire le ticket</button><span class="hint" data-ticket-say aria-live="polite">La photo est lue par Claude (Anthropic), qui remplit le formulaire. Vous vérifiez, puis vous enregistrez.</span></p>` : ''}
<details class="more" data-expense-more><summary>Détailler (fournisseur, date, catégorie…)</summary>
<div class="row"><div><label for="e-amount">Montant payé (€)</label><input id="e-amount" name="montant" inputmode="decimal" placeholder="45,90"></div><div><label for="e-label">Quoi</label><input id="e-label" name="label" maxlength="120" placeholder="ex. rouleau de film 15 %"></div></div>
<div class="row"><div><label for="e-sup">Fournisseur</label><input id="e-sup" name="supplier" maxlength="80" list="e-sups"><datalist id="e-sups">${r.suppliers.map((x) => `<option value="${esc(x)}">`).join('')}</datalist></div><div><label for="e-cat">Catégorie</label>${catSelect('e-cat', '', true)}</div></div>
<div class="row"><div><label for="e-date">Date</label><input id="e-date" name="date" type="date" value="${today}" max="${today}"></div><div><label for="e-how">Payé par</label>${howSelect('e-how', 'carte')}</div></div>
<label for="e-note">Note</label><input id="e-note" name="note" maxlength="500"></details>
<button>${ico('check')} Enregistrer</button></form>
<div class="monthnav">${q ? `<b>Recherche ${esc(label)}</b><a class="btn ghost small" href="/atelier/depenses">Effacer</a>` : year ? `<b>${esc(cap(label))}</b><a class="btn ghost small" href="/atelier/depenses">Ce mois-ci</a>` : `<a class="btn ghost small" href="/atelier/depenses?mois=${prev}" aria-label="Mois précédent">‹</a><b>${esc(cap(label))}</b><a class="btn ghost small" href="/atelier/depenses?mois=${next}" aria-label="Mois suivant">›</a><a class="btn ghost small" href="/atelier/depenses?annee=${month.slice(0, 4)}">Toute l’année ${month.slice(0, 4)}</a>`}</div>
<div class="grid"><section class="card"><h2>${ico('doc')} ${eur(r.total)}<span class="dim" style="font-weight:400">${cat ? esc(catName(cat).toLowerCase()) : `dépensés, ${esc(label)}`}</span></h2>${cats.length ? `<ul class="hb hb--s">${cats.map(([k, v]) => `<li><a href="/atelier/depenses?${here}${cat === k ? '' : `&cat=${k}`}"><span class="hb__l">${esc(catName(k))}</span><span class="hb__t"><i style="width:${((Math.max(0, v) / top) * 100).toFixed(1)}%"></i></span><b>${eur(v)}</b></a></li>`).join('')}</ul>` : '<p class="empty">Rien de noté sur cette période.</p>'}${stripe ? `<form method="post" action="/atelier/depenses/stripe" style="margin-top:14px"><input type="hidden" name="mois" value="${month}"><button class="ghost small">${ico('card')} Ajouter les frais Stripe de ce mois</button></form>` : ''}</section>
<section class="card" id="fixes"><h2>${ico('clock')} Charges fixes ${on.length ? `<span class="right">${eur(monthly)} par mois</span>` : ''}</h2>${
      plans.length
        ? `<ul class="recap">${plans.map((p) => `<li${p.active ? '' : ' class="is-off"'}><details class="lineedit" style="width:100%"><summary><span>${esc(p.label)}<small>${esc(catName(p.cat))} · ${p.active ? `le ${Number(p.starts.slice(8))}${p.every === 'an' ? ` ${esc(MONTHS[Number(p.starts.slice(5, 7)) - 1])}` : ''}, ${esc(everyName[p.every])}` : 'arrêtée'}</small></span><b>${eur(p.amount)}</b><span class="pen">${ico('edit')}</span></summary><form method="post" action="/atelier/depenses/fixes/${p.id}" class="row" style="align-items:end"><div><label for="p-${p.id}">Nouveau montant (€)</label><input id="p-${p.id}" name="montant" inputmode="decimal" value="${esc(dec(p.amount))}"></div><div class="btns"><button class="small">Enregistrer</button>${p.active ? `<button class="ghost small" name="stop" value="1">Arrêter</button>` : `<button class="ghost small" name="reprendre" value="1">Reprendre</button><button class="danger small" name="supprimer" value="1" data-confirm="Retirer cette charge ? Les dépenses déjà notées restent.">Retirer</button>`}</div></form></details></li>`).join('')}</ul>`
        : '<p class="dim" style="margin:-6px 0 12px">Loyer, assurance, téléphone, abonnements… Notez-les une fois : ils s’ajoutent tout seuls le jour du prélèvement.</p>'
    }<details class="more"${plans.length ? '' : ' open'}><summary>Ajouter une charge fixe</summary><form method="post" action="/atelier/depenses/fixes"><div class="row"><div><label for="f-label">Quoi</label><input id="f-label" name="label" required maxlength="120" placeholder="ex. loyer de l’atelier"></div><div><label for="f-amount">Montant (€)</label><input id="f-amount" name="montant" required inputmode="decimal" placeholder="ex. 650"></div></div><div class="row"><div><label for="f-every">Tous les…</label><select id="f-every" name="every">${EVERY.map(([k, l]) => `<option value="${k}">${esc(l)}</option>`).join('')}</select></div><div><label for="f-starts">Un prélèvement passé ou à venir</label><input id="f-starts" name="starts" type="date" required value="${today}"></div></div><div class="row"><div><label for="f-cat">Catégorie</label>${catSelect('f-cat', '', true)}</div><div><label for="f-how">Payé par</label>${howSelect('f-how', 'prelevement')}</div></div><p class="hint" style="margin:0 0 12px">Une date passée ajoute aussi les échéances depuis ce jour-là : pratique pour rattraper l’année.</p><button class="small">${ico('check')} Ajouter</button></form></details></section></div>
<section class="card"><form method="get" action="/atelier/depenses" class="expsearch" role="search"><input name="q" value="${esc(q)}" placeholder="Chercher une dépense" aria-label="Chercher une dépense"><button class="ghost small">${ico('search')} Chercher</button></form>${rows ? `<ul class="exps">${rows}</ul>` : `<p class="empty">${q ? 'Rien trouvé.' : 'Aucune dépense sur cette période.'}</p>`}</section>`;
    return page('Dépenses', '/atelier/depenses', body, url, { now });
  }

  /** the form of an expense: { values, file } */
  async function expenseForm(req) {
    const f = await req.formData();
    const g = (k) => String(f.get(k) ?? '').trim();
    const quick = g('vite') ? quickExpense(g('vite')) : { amount: 0, label: '' };
    const file = f.get('ticket');
    return {
      values: { amount: amountOf(g('montant')) || quick.amount, label: g('label') || quick.label, supplier: g('supplier'), cat: g('cat'), date: ymd(g('date')) ? g('date') : '', how: g('how'), note: g('note') },
      file: file && typeof file === 'object' && file.size > 0 ? file : null,
    };
  }
  async function addTicket(env, id, file, now) {
    if (!file) return '';
    const r = await db(env, 'gestion/expense/file', { id, name: file.name, type: file.type, data: b64(new Uint8Array(await file.arrayBuffer())), now });
    return r.ok ? '' : ` ${r.error}`;
  }
  async function expensePost(req, env, now) {
    const { values, file } = await expenseForm(req);
    const r = await db(env, 'gestion/expense/save', { ...values, now });
    if (!r.ok) return back('/atelier/depenses#ajouter', { err: r.error });
    const bad = r.same ? '' : await addTicket(env, r.id, file, now);
    const m = (r.date || paris(now).date).slice(0, 7);
    return back(`/atelier/depenses?mois=${m}`, { [bad ? 'err' : 'ok']: `Dépense notée : ${eur(r.amount)}, ${catName(r.cat).toLowerCase()}.${bad}` });
  }
  async function expensePage(env, url, id, now) {
    const { expense: x } = await db(env, 'gestion/expense', { id });
    if (!x) return back('/atelier/depenses', { err: 'Dépense introuvable.' });
    const body = `<a class="crumb" href="/atelier/depenses?mois=${x.date.slice(0, 7)}">${ico('back')} Dépenses</a><h1>${esc(x.label)}</h1>
<div class="grid"><form class="card" method="post" action="/atelier/depenses/${id}" enctype="multipart/form-data"><h2>${ico('edit')} Modifier</h2>
<div class="row"><div><label for="x-amount">Montant payé (€)</label><input id="x-amount" name="montant" inputmode="decimal" required value="${esc(dec(x.amount))}"></div><div><label for="x-date">Date</label><input id="x-date" name="date" type="date" required value="${x.date}"></div></div>
<label for="x-label">Quoi</label><input id="x-label" name="label" maxlength="120" value="${esc(x.label)}">
<div class="row"><div><label for="x-sup">Fournisseur</label><input id="x-sup" name="supplier" maxlength="80" value="${esc(x.supplier)}"></div><div><label for="x-cat">Catégorie</label>${catSelect('x-cat', x.cat)}</div></div>
<div class="row"><div><label for="x-how">Payé par</label>${howSelect('x-how', x.how)}</div><div><label for="x-note">Note</label><input id="x-note" name="note" maxlength="500" value="${esc(x.note)}"></div></div>
${ticketInput('x-ticket')}
<div class="btns"><button>${ico('check')} Enregistrer</button></div></form>
<section class="card"><h2>${ico('doc')} Ticket</h2>${x.ticket ? `<a href="/atelier/depenses/${id}/ticket" target="_blank" rel="noopener"><img class="ticket" src="/atelier/depenses/${id}/ticket?v=${x.updated || x.created}" alt="Photo du ticket" loading="lazy"></a>` : '<p class="empty">Pas de photo. Gardez aussi l’original : un justificatif se conserve 10 ans.</p>'}
<form method="post" action="/atelier/depenses/${id}/supprimer" style="margin-top:16px"><button class="danger small" data-confirm="Supprimer cette dépense${x.ticket ? ' et sa photo' : ''} ?">${ico('trash')} Supprimer la dépense</button></form></section></div>`;
    return page(x.label, '/atelier/depenses', body, url, { now });
  }

  // ---------------------------------------------------------------- the URSSAF, the thresholds
  function gaugeCard(o) {
    const scale = (g) => Math.max(g.max * 1.1, g.forecast, g.value);
    return `<section class="card" id="seuils"><h2>${ico('gauge')} Vos seuils ${esc(o.year)}</h2><p class="dim" style="margin:-6px 0 14px">${eur(o.received)} encaissés depuis le 1er janvier${o.outside ? ` (dont ${eur(o.outside)} hors de l’atelier)` : ''}. À ce rythme, l’année finit vers ${flat(o.forecast)}.</p><ul class="seuils">${o.gauges
      .map((g) => {
        const s = scale(g);
        return `<li class="seuil seuil--${g.state}"><div class="seuil__h"><b>${esc(g.label)}</b><span>${flat(g.value)} sur ${flat(g.max)}</span></div><div class="seuil__b"><i style="width:${Math.min(100, (g.value / s) * 100).toFixed(1)}%"></i>${g.forecast > g.value ? `<em style="left:${Math.min(100, (g.forecast / s) * 100).toFixed(1)}%" title="Fin d’année à ce rythme"></em>` : ''}<u style="left:${((g.max / s) * 100).toFixed(1)}%"></u></div><p>${esc(g.words)}</p></li>`;
      })
      .join('')}</ul></section>`;
  }
  async function urssafPage(env, url, now) {
    const o = await db(env, 'gestion/urssaf', { now });
    const st = o.settings;
    const cur = o.periods.find((x) => x.open);
    const ti = o.plan?.ti && o.plan.year === o.year ? o.plan : null; // the self-employed regime has begun
    const pay = ti?.payments.find((x) => x.date >= o.today);
    // the period to declare: the oldest one ended, not done, with its day still near (else the last)
    const wait = o.periods.filter((p) => !p.open && !p.done && !p.before && p.due >= addDays(o.today, -60));
    const p = wait.at(-1) || null;
    const lines = (d) => `<ul class="recap">${d.lines.map(([l, rate, n]) => `<li><span>${esc(l)}<small>${esc(dec(rate))} %</small></span><b>${eur(n)}</b></li>`).join('')}</ul><div class="recap__tot"><span>Total</span><b>${eur(d.total)}</b></div>`;
    const x = ti?.start && { ...ti.start, lines: ti.ti.lines };
    const due = x && !p ? owedCard(x, o.year, o.today, true) : p
      ? `<section class="card declare${p.late ? ' declare--late' : ''}"><span class="now__k"><i></i>${p.late ? 'En retard' : 'À déclarer'}</span><h2>${esc(cap(p.label))}</h2><p class="declare__by">Avant le ${day(p.due, { weekday: 'long', day: 'numeric', month: 'long' })} (${esc(inDays(Math.round((Date.parse(p.due) - Date.parse(o.today)) / 86400000)))})</p>
<div class="declare__n"><small>Chiffre d’affaires à déclarer</small><b>${eur(p.due2.base)}</b><button type="button" class="ghost small" data-copy="${p.due2.base}">Copier</button></div>${lines(p.due2)}
<p class="hint">Calculé sur le livre des recettes. Ajoutez ce que vous auriez encaissé sans le noter dans l’atelier.</p>${o.unpaid.n ? `<p class="msg msg--warn" style="margin:14px 0 0">${plural(o.unpaid.n, 'rendez-vous passé', 'rendez-vous passés')} sans solde noté (${eur(o.unpaid.total)}). S’ils ont été payés, notez-les avant de déclarer : <a href="/atelier/gestion#impayes">voir la liste</a>.</p>` : ''}
<div class="btns" style="margin-top:16px"><a class="btn" href="${URSSAF}" target="_blank" rel="noopener">Ouvrir le site de l’URSSAF</a><form method="post" action="/atelier/urssaf/declare" class="inline"><input type="hidden" name="periode" value="${p.key}"><input type="hidden" name="ca" value="${p.due2.base}"><input type="hidden" name="montant" value="${p.due2.total}"><button class="ghost">${ico('check')} C’est déclaré</button></form></div></section>`
      : `<section class="card declare declare--ok"><span class="now__k"><i></i>À jour</span><h2>Rien à déclarer pour le moment</h2><p class="dim" style="margin:0">${cur ? `Prochaine déclaration : ${esc(cur.label)}, à partir du ${day(cur.to, { day: 'numeric', month: 'long' })} et avant le ${day(cur.due, { day: 'numeric', month: 'long' })}.` : 'Au régime des indépendants, vous ne déclarez plus chaque mois : vos cotisations suivent votre prévisionnel, puis votre déclaration de revenus.'}</p></section>`;
    const past = o.periods.filter((x) => !x.open);
    const now2 = x
      ? `<section class="card"><h2>${ico('cal')} Travailleur indépendant</h2><ul class="recap"><li><span>Encaissé depuis le ${esc(fr(x.from))}${x.sure ? '' : '<small>noté dans l’atelier seulement</small>'}</span><b>${eur(x.ca)}</b></li></ul><p class="dim" style="margin:12px 0 14px">Vous ne déclarez plus chaque mois. En ${Number(o.year) + 1}, l’URSSAF prélève un forfait jusqu’en mai, puis suit votre déclaration d’avril.</p><a class="btn small" href="/atelier/previsionnel?annee=${Number(o.year) + 1}">Préparer ${Number(o.year) + 1}</a></section>`
      : cur
      ? `<section class="card"><h2>${ico('shield')} En cours : ${esc(cur.label)}</h2><p class="dim" style="margin:-6px 0 12px">${eur(cur.ca)} encaissés jusqu’ici. À mettre de côté dès maintenant :</p>${lines(cur.due2)}</section>`
      : `<section class="card"><h2>${ico('shield')} Vos cotisations ${esc(o.year)}</h2>${pay ? `<div class="declare__n"><small>Prochain prélèvement, le ${day2(pay.date)}</small><b>${eur(pay.amount)}</b></div>` : ''}<p class="dim" style="margin:0 0 14px">${eur(ti ? ti.ti.total : 0)} prévus sur l’année.</p><a class="btn small" href="/atelier/previsionnel">Ouvrir le prévisionnel</a></section>`;
    const coming = o.plan && !ti ? `<a class="setup" href="/atelier/previsionnel?annee=${esc(o.plan.year)}">${ico('shield')}<span><b>Le ${esc(fr(st.tiFrom))}, vous passez au régime des indépendants</b><span>Jusque-là, vous déclarez comme avant. Vos chiffres se préparent dans le prévisionnel.</span></span></a>` : '';
    const rate = (id, k, label, hint) => `<div><label for="${id}">${label}</label><input id="${id}" name="${k}" inputmode="decimal" value="${esc(dec(st[k]))}">${hint ? `<p class="hint" style="margin:-6px 0 12px">${hint}</p>` : ''}</div>`;
    const body = `<div class="pagehead"><h1>URSSAF et <em>seuils</em></h1></div>${nav('/atelier/urssaf')}
${coming}<div class="grid">${due}${now2}</div>
${gaugeCard(o)}
${past.length ? `<section class="card"><h2>${ico('doc')} Vos déclarations</h2><div class="tscroll"><table><thead><tr><th>Période</th><th class="n">Encaissé</th><th class="n">Cotisations</th><th></th></tr></thead><tbody>${past
      .map((x) => `<tr><td>${esc(cap(x.label))}<small>avant le ${day(x.due, { day: 'numeric', month: 'short', year: 'numeric' })}</small></td><td class="n">${eur(x.ca)}${x.done && Math.abs(x.done.ca - x.due2.base) >= 1 ? `<small class="warn">déclaré : ${eur(x.done.ca)}</small>` : ''}</td><td class="n">${eur(x.done ? x.done.amount : x.due2.total)}</td><td class="n">${x.done ? `<form method="post" action="/atelier/urssaf/declare" class="inline"><input type="hidden" name="periode" value="${x.key}"><input type="hidden" name="annuler" value="1"><button class="ghost small" title="Remettre à faire" data-confirm="Remettre cette période à déclarer ?">${ico('check')} Déclaré</button></form>` : `<form method="post" action="/atelier/urssaf/declare" class="inline"><input type="hidden" name="periode" value="${x.key}"><input type="hidden" name="ca" value="${x.due2.base}"><input type="hidden" name="montant" value="${x.due2.total}"><button class="ghost small">Marquer déclaré</button></form>`}</td></tr>`)
      .join('')}</tbody></table></div><p class="hint">Un montant qui a changé depuis votre déclaration est signalé : un paiement noté en retard se corrige sur le site de l’URSSAF.${past.some((x) => x.before) ? ' Les périodes d’avant le 22 décembre 2026 ne sont pas suivies : cochez-les si vous voulez les garder en mémoire.' : ''}</p></section>` : ''}
<form class="card" method="post" action="/atelier/urssaf/reglages" id="reglages"><h2>${ico('gear')} Réglages${st.ready ? '' : ' <span class="tag tag--warn">à vérifier une fois</span>'}</h2>
<p class="seg__q">Votre régime</p><div class="seg seg--2" role="radiogroup">${[['ti', 'Travailleur indépendant', 'cotisations sur un revenu estimé, ajustées après la déclaration'], ['micro', 'Micro-entreprise', 'un pourcentage de ce que vous encaissez']].map(([k, l, t]) => `<label><input type="radio" name="regime" value="${k}"${(st.regime === 'ti') === (k === 'ti') ? ' checked' : ''}><span><b>${l}</b><small>${t}</small></span></label>`).join('')}</div>
<label for="u-ti">Indépendant depuis le</label><input id="u-ti" name="ti_date" type="date" min="2020-01-01" max="2040-12-31" value="${esc(st.tiFrom)}"><p class="hint" style="margin:-6px 0 14px">La date de début de votre compte URSSAF d’indépendant. Avant elle, tout reste compté en micro-entreprise, avec les réglages ci-dessous. Vos revenus et vos prélèvements se règlent dans <a href="/atelier/previsionnel">Prévisionnel</a>.</p>
<p class="seg__q">En micro-entreprise, vous déclarez votre chiffre d’affaires</p><div class="seg seg--2" role="radiogroup">${[['mois', 'Chaque mois', 'avant la fin du mois suivant'], ['trimestre', 'Chaque trimestre', '30 avril, 31 juillet, 31 octobre, 31 janvier']].map(([k, l, t]) => `<label><input type="radio" name="freq" value="${k}"${st.freq === k ? ' checked' : ''}><span><b>${l}</b><small>${t}</small></span></label>`).join('')}</div>
<p class="seg__q">Versement libératoire de l’impôt sur le revenu</p><div class="seg seg--2" role="radiogroup">${[['0', 'Non', 'l’impôt se paie à part, avec vos revenus'], ['1.7', 'Oui', '1,7 % payé avec les cotisations']].map(([k, l, t]) => `<label><input type="radio" name="vl" value="${k}"${(Number(st.vl) > 0) === (k !== '0') ? ' checked' : ''}><span><b>${l}</b><small>${t}</small></span></label>`).join('')}</div>
<label for="u-out">Encaissé en ${esc(o.year)} hors de l’atelier (€)</label><input id="u-out" name="outside" inputmode="decimal" value="${o.outside ? esc(dec(o.outside)) : ''}" placeholder="ex. 12500"><p class="hint" style="margin:-6px 0 12px">Ce que vous avez encaissé en ${esc(o.year)} avant d’utiliser l’atelier, ou à côté. Sans ce chiffre, vos seuils sont trop optimistes.</p>
<details class="more"><summary>Les taux (en % de ce que vous encaissez)</summary><div class="row">${rate('u-social', 'social', 'Cotisations sociales', 'Prestations de services artisanales : 21,2 %. Avec l’ACRE, mettez votre taux réduit.')}${rate('u-cfp', 'cfp', 'Formation professionnelle')}</div><div class="row">${rate('u-cma', 'cma', 'Chambre de métiers', 'Non due si votre chiffre d’affaires d’il y a deux ans est sous 5 000 € : mettez 0.')}<div></div></div></details>
<button>${ico('check')} Enregistrer</button></form>
<section class="card"><h2>${ico('search')} D’où viennent ces chiffres</h2><p class="dim" style="margin:0">Taux et seuils relevés le 22 décembre 2026 sur les sites de l’État, pour un artisan en prestations de services : <a href="https://www.economie.gouv.fr/entreprises/gerer-sa-micro-entreprise/micro-entreprises-quel-est-le-montant-de-vos-cotisations-sociales" target="_blank" rel="noopener">cotisations</a>, <a href="https://www.impots.gouv.fr/professionnel/questions/en-tant-que-micro-entrepreneur-puis-je-etre-redevable-de-la-tva" target="_blank" rel="noopener">TVA</a>, <a href="https://www.impots.gouv.fr/professionnel/questions/pour-rester-micro-entrepreneur-quel-montant-de-chiffre-daffaires-ou-de" target="_blank" rel="noopener">plafond micro</a>. La loi de finances 2027 peut les changer : le montant affiché par l’URSSAF au moment de déclarer fait foi.</p></section>`;
    return page('URSSAF et seuils', '/atelier/urssaf', body, url, { now });
  }

  // ---------------------------------------------------------------- the forecast of a year
  const day2 = (d) => day(d, { day: 'numeric', month: 'long' });
  const payWords = (st) => (st.tiPay === 'trimestre' ? 'chaque trimestre, le 5' : `chaque mois, le ${Number(st.tiDay) === 20 ? 20 : 5}`);
  const OFFICIAL = {
    first: 'https://bpifrance-creation.fr/encyclopedie/statut-du-dirigeant-son-conjoint/regime-social-independants-precisions/cotisations',
    mixed: 'https://bofip.impots.gouv.fr/bofip/1799-PGP.html/identifiant=BOI-BIC-DECLA-10-10-20-20260819',
    rates: 'https://bpifrance-creation.fr/encyclopedie/statut-du-dirigeant-son-conjoint/regime-social-independants-precisions/comparaison',
    delay: 'https://bpifrance-creation.fr/encyclopedie/prevenir-traiter-difficultes/traitement-difficultes/difficultes-reglement-echeances',
    adapt: 'https://www.urssaf.fr/accueil/independant/comprendre-payer-cotisations/adapter-cotisations-revenus.html',
    days: 'https://www.urssaf.fr/accueil/independant/comprendre-payer-cotisations/calendrier-paiement-cotisations.html',
    pass: 'https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000055159295',
  };
  // the share of goods sold: what the form offers, and its words
  const GOODS = [[0, 'Tout en prestations'], [10, '10 % de vente'], [20, '20 % de vente'], [25, '1/4 vente, 3/4 prestations'], [33.33, '1/3 vente, 2/3 prestations'], [40, '40 % de vente'], [50, 'Moitié vente, moitié prestations'], [60, '60 % de vente'], [66.67, '2/3 vente, 1/3 prestations'], [75, '3/4 vente, 1/4 prestations'], [80, '80 % de vente'], [90, '90 % de vente'], [100, 'Tout en vente']];
  const goodsShare = (v) => ({ 33.33: 1 / 3, 66.67: 2 / 3 })[v] ?? Math.min(1, Math.max(0, v / 100));
  const out = (href, text) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`;

  /** the year of the change, what the Urssaf asks for it: to pay, a delay asked for, month by month, paid */
  function owedCard(x, y, today, link = false) {
    const d = x.debt;
    const late = (d.state === 'du' && x.by < today) || d.late.length > 0;
    const n = (date) => Math.round((Date.parse(date) - Date.parse(today)) / 86400000);
    const long = (date) => day(date, { day: 'numeric', month: 'long', year: 'numeric' });
    const top = { paye: 'Payé', accorde: late ? 'Mensualité en retard' : 'Délai accordé', demande: 'Délai demandé', du: late ? 'Date limite passée' : 'À payer' }[d.state] || 'Estimation';
    const soon = d.late[0] || d.next;
    const by = {
      paye: `Réglées le ${long(x.paid || today)}`,
      accorde: soon ? `${late ? 'À payer ou à cocher' : 'Prochaine mensualité'} : ${eur(soon.amount)} le ${day2(soon.date)} (${esc(inDays(n(soon.date)))})` : '',
      demande: `Demandé le ${day2(d.asked || today)}. Date limite d’origine\u00a0: ${day2(x.by || today)}`,
      du: `Date limite : ${day(x.by || today, { weekday: 'long', day: 'numeric', month: 'long' })} (${esc(inDays(n(x.by || today)))})`,
    }[d.state] || 'Le montant forfaitaire d’un début d’activité : notez celui de votre échéancier URSSAF';
    // (one button, one thing said to the server)
    const act = (what, label, { more = '', cls = 'ghost', confirm = '' } = {}) => `<form method="post" action="/atelier/previsionnel/du" class="inline"><input type="hidden" name="annee" value="${esc(y)}"><input type="hidden" name="${what}" value="1">${more}<button class="${cls}"${confirm ? ` data-confirm="${confirm}"` : ''}>${label}</button></form>`;
    const site = '<a class="btn" href="https://www.urssaf.fr" target="_blank" rel="noopener">';
    const msg = {
      du: late ? '<p class="msg msg--warn" style="margin:14px 0 0">Réglez au plus vite : c’est le délai qui compte pour les majorations. Si la somme ne passe pas en une fois, demandez un délai de paiement dans votre espace URSSAF avant de laisser courir.</p>' : '',
      demande: '<p class="msg msg--warn" style="margin:14px 0 0">Tant que l’URSSAF n’a pas accepté, la somme reste due en entier. Surveillez sa réponse dans votre espace : l’atelier vous le rappelle chaque semaine.</p>',
    }[d.state] || '';
    const given = d.state === 'accorde'
      ? `<div class="seuil__b" style="--sc:var(--ok);margin:0 0 6px"><i style="width:${Math.round(((d.total - d.left) / d.total) * 100)}%"></i></div><p class="hint" style="margin:0 0 12px">${d.done} mensualité${d.done > 1 ? 's' : ''} sur ${d.n} ${d.done > 1 ? 'payées' : 'payée'}, ${eur(d.total - d.left)} sur ${eur(d.total)}${d.more ? ` (dont ${eur(d.more)} en plus du montant de départ)` : ''}.</p>
<ul class="mens">${d.plan.map((p) => `<li class="${p.paid ? 'is-ok' : p.date < today ? 'is-late' : p.i === d.next?.i ? 'is-next' : ''}"><span><b>${eur(p.amount)}</b><small>${day(p.date, { day: 'numeric', month: 'long', year: 'numeric' })}</small></span>${act('mensualite', p.paid ? `${ico('check')} Payée` : 'C’est payé', { cls: `${!p.paid && p.i === soon?.i ? '' : 'ghost '}small`, more: `<input type="hidden" name="numero" value="${p.i}">${p.paid ? '<input type="hidden" name="annuler" value="1">' : ''}`, confirm: p.paid ? 'Remettre cette mensualité à payer ?' : '' })}</li>`).join('')}</ul>`
      : '';
    const grant = d.state === 'demande' && !link
      ? `<form method="post" action="/atelier/previsionnel/du" id="accorde" class="grant"><h3>L’URSSAF a accepté ?</h3><p class="hint" style="margin:0 0 12px">Recopiez son échéancier : l’atelier suivra chaque mensualité.</p><input type="hidden" name="annee" value="${esc(y)}"><input type="hidden" name="accorde" value="1"><div class="row"><div><label for="du-t">Total accordé (€)</label><input id="du-t" name="total" inputmode="decimal" required value="${esc(dec(x.amount))}"></div><div><label for="du-k">Nombre de mensualités</label><input id="du-k" name="nombre" type="number" min="1" max="36" required placeholder="ex. 6"></div></div><label for="du-p">Première mensualité le</label><input id="du-p" name="premiere" type="date" required><button>${ico('check')} Créer le suivi</button></form>`
      : '';
    const fix = d.state === 'accorde' && !link
      ? `<details class="more"><summary>Corriger les dates ou les montants</summary><form method="post" action="/atelier/previsionnel/du"><input type="hidden" name="annee" value="${esc(y)}"><input type="hidden" name="corriger" value="${d.n}">${d.plan.map((p) => `<div class="row"><div><label for="du-d${p.i}">Mensualité ${p.i}</label><input id="du-d${p.i}" name="d${p.i}" type="date" required value="${esc(p.date)}"></div><div><label for="du-a${p.i}">Montant (€)</label><input id="du-a${p.i}" name="a${p.i}" inputmode="decimal" required value="${esc(dec(p.amount))}"></div></div>`).join('')}<button class="small">${ico('check')} Enregistrer</button></form></details>`
      : '';
    const btns = {
      paye: act('annuler', 'Remettre à payer', { cls: 'ghost small', confirm: 'Remettre ces cotisations à payer ?' }),
      du: `${site}Payer sur urssaf.fr</a>${act('paye', `${ico('check')} C’est payé`)}${act('demande', 'J’ai demandé un délai')}`,
      demande: `${site}Voir la réponse sur urssaf.fr</a>${act('refuse', 'Délai refusé', { confirm: 'Remettre la somme à payer tout de suite ?' })}${act('paye', `${ico('check')} C’est payé`, { confirm: 'Noter toute la somme comme payée ?' })}`,
      accorde: `${act('paye', `${ico('check')} Tout est payé`, { cls: 'ghost small', confirm: 'Noter tout le reste comme payé ?' })}${link ? '' : act('refuse', 'Supprimer ce suivi', { cls: 'ghost small', confirm: 'Supprimer les mensualités et revenir au délai demandé ?' })}`,
    }[d.state] || `${site}Voir sur urssaf.fr</a>`;
    return `<section class="card declare${d.state === 'paye' ? ' declare--ok' : late ? ' declare--late' : ''}" id="a-payer"><span class="now__k"><i></i>${top}</span><h2>Vos cotisations ${esc(y)}</h2><p class="declare__by">${by}</p>
<div class="declare__n"><small>${d.state === 'accorde' ? 'Reste à payer' : x.noted ? 'Demandé par l’URSSAF' : 'Forfait estimé'}</small><b>${eur(d.state === 'accorde' ? d.left : x.amount)}</b>${d.state === 'du' ? `<button type="button" class="ghost small" data-copy="${x.amount}">Copier</button>` : ''}</div>${given}${d.state !== 'accorde' && x.lines?.length ? `<details class="more" data-wide${d.state === 'demande' ? '' : ' open'}><summary>Le détail</summary><ul class="recap">${x.lines.filter(([, v]) => v).map(([l, v]) => `<li><span>${esc(l)}</span><b>${eur(v)}</b></li>`).join('')}</ul></details>` : ''}
${msg}${grant}${fix}${d.state === 'accorde' ? `<p class="hint">Payez aussi vos cotisations de l’année en cours à leur date. La remise de la majoration de 5 % est en principe accordée quand l’échéancier est respecté : demandez-la à la fin (${out(OFFICIAL.delay, 'Bpifrance Création')}).</p>` : ''}
<div class="btns" style="margin-top:16px">${btns}${link ? `<a class="btn ghost${d.state === 'accorde' ? ' small' : ''}" href="/atelier/previsionnel?annee=${esc(y)}">L’année ${esc(y)}</a>` : ''}</div></section>`;
  }
  /** the monthly payments in a few words: « 210 € par mois jusqu’au 5 juin 2027 » */
  const planWords = (d) => {
    const wait = d.plan.filter((p) => !p.paid);
    const [a, z] = [wait[0], wait.at(-1)];
    return !a ? '' : wait.length === 1 ? `${eur(a.amount)} le ${fr(a.date)}` : `${wait.every((p) => Math.abs(p.amount - a.amount) < 1) ? `${eur(a.amount)} par mois` : `${wait.length} mensualités`} jusqu’au ${fr(z.date)}`;
  };
  const yearHead = (y, more = '') => `<div class="pagehead"><h1>Prévisionnel <em>${esc(y)}</em></h1><div class="btns">${more}<a class="btn ghost small" href="/atelier/previsionnel.csv?annee=${esc(y)}">${ico('download')} Exporter pour Excel</a><div class="yearnav"><a href="/atelier/previsionnel?annee=${Number(y) - 1}" aria-label="Année précédente">‹</a><b>${esc(y)}</b><a href="/atelier/previsionnel?annee=${Number(y) + 1}" aria-label="Année suivante">›</a></div></div></div>`;
  /** the year of the change of regime: the amount asked, what the year leaves, what comes next */
  function startPage(o, url, now) {
    const { plan, year: y, settings: st } = o;
    const x = { ...plan.start, lines: plan.ti.lines };
    const typed = st.ti[y]?.outside;
    const next = Number(y) + 1;
    const since = fr(x.from);
    const form = `<form class="card" method="post" action="/atelier/previsionnel/du" id="chiffres"><h2>${ico('edit')} Vos chiffres ${esc(y)}</h2><input type="hidden" name="annee" value="${esc(y)}">
<div class="row"><div><label for="du-n">Demandé par l’URSSAF (€)</label><input id="du-n" name="montant" inputmode="decimal" required value="${x.noted ? esc(dec(x.amount)) : ''}" placeholder="ex. ${plan.ti.total}"></div><div><label for="du-d">Date limite</label><input id="du-d" name="date" type="date" required value="${esc(x.by)}"></div></div>
<label for="du-o">Encaissé hors de l’atelier depuis le ${esc(since)} (€)</label><input id="du-o" name="outside" inputmode="decimal" value="${typed === undefined || typed === null ? '' : esc(dec(typed))}" placeholder="ex. 9000, ou 0"><p class="hint" style="margin:-6px 0 12px">Ce que vous avez encaissé sans le noter dans l’atelier${x.known > x.from ? `, dont le premier encaissement date du ${day(x.known, { day: 'numeric', month: 'long' })}` : ''}. Mettez 0 s’il ne manque rien.</p>
<button>${ico('check')} Enregistrer</button></form>`;
    const more = x.sure
      ? Math.abs(x.gap) <= 50
        ? 'D’après vos encaissements, ce montant est juste : pas de complément à prévoir.'
        : x.gap > 0
          ? `D’après vos encaissements depuis le ${since} (${eur(x.ca)}), prévoyez environ <b>${flat(x.gap)}</b> de complément. L’atelier garde le montant de l’URSSAF dans ses calculs : à vous de mettre ce complément de côté.`
          : `D’après vos encaissements depuis le ${since} (${eur(x.ca)}), l’URSSAF devrait vous rendre environ <b>${flat(-x.gap)}</b>.`
      : 'Indiquez ce que vous avez encaissé hors de l’atelier (ci-dessus) : il vous dira si un complément est à prévoir.';
    const body = `${yearHead(y)}
${nav('/atelier/previsionnel')}
<div class="grid">${owedCard(x, y, o.today)}<div style="min-width:0">${form}
<section class="card" id="suite"><h2>${ico('cal')} Et ensuite ?</h2><ol class="steps"><li><b>De janvier à mai ${next}</b>, vous payez le forfait de début d’activité, sans rapport avec vos encaissements.</li><li><b>En avril ${next}</b>, vous déclarez ${esc(y)} avec vos impôts.</li><li><b>L’URSSAF recalcule alors ${esc(y)}</b> sur vos vrais revenus. ${more}</li></ol><div class="btns" style="margin-top:14px"><a class="btn small" href="/atelier/previsionnel?annee=${next}">Préparer ${next}</a></div></section></div></div>
<section class="card" id="resultat"><h2>${ico('euro')} Ce qu’il vous reste en ${esc(y)}</h2>${flow({ ca: plan.ca, out: plan.out, dues: plan.dues, rate: plan.ca > 0 ? round2((plan.dues / plan.ca) * 100) : 0 })}<p class="hint">${o.today.startsWith(y) ? 'À ce jour. ' : ''}Cotisations : ${eur(x.amount)} pour l’URSSAF${x.micro ? `, plus ${eur(x.micro)} de micro-entreprise avant le ${esc(since)}` : ''}.</p></section>
${monthsChart({ ...o, months: o.months.map((m) => ({ ...m, booked: 0 })), before: [] }, { title: 'La trésorerie, mois par mois', id: 'tresorerie', next: '', sums: o.months, note: x.debt.state === 'demande' ? `Les ${eur(x.amount)} n’y sont pas encore : leur date dépend de la réponse de l’URSSAF.` : x.debt.last > `${y}-12-31` ? `Les cotisations sont au mois où elles se paient : vos mensualités de ${next} sont dans la trésorerie ${next}.` : 'Les cotisations sont au mois où elles se paient.' })}`;
    return page(`Prévisionnel ${y}`, '/atelier/gestion', body, url, { now });
  }
  async function forecastPage(env, url, now) {
    const o = await db(env, 'gestion/previsionnel', { year: url.searchParams.get('annee') || '', now });
    const { plan, settings: st, year: y } = o;
    if (plan.start) return startPage(o, url, now);
    const ti = plan.ti;
    const goods = st.tiBase === 'reel' ? 0 : plan.goods || 0;
    const [sold, served] = [Math.round(plan.ca * goods), Math.round(plan.ca) - Math.round(plan.ca * goods)];
    const typed = st.ti[y] || {};
    const line = (v, t) => `<div><b>${v}</b><small>${t}</small></div>`;
    const pays = plan.payments;
    const next = pays.find((p) => p.date >= o.today);
    const usual = pays.find((p) => p.date >= o.today && !p.date.startsWith(`${y}-11`)) || pays[0];
    // (after the return of April, the payments are worked out again)
    const after = pays.find((p) => Number(p.date.slice(5, 7)) >= AFTER);
    const step = after && usual && usual.date < after.date && Math.abs(after.amount - usual.amount) >= 5 ? after : null;
    const rest = round2(plan.ca - plan.out - o.dues);
    const hero = ti
      ? `<section class="card declare"><span class="now__k"><i></i>Travailleur indépendant</span><h2>Vos cotisations ${esc(y)}</h2><p class="declare__by">${esc(cap(payWords(st)))}${next ? ` : prochain prélèvement le ${day2(next.date)}` : ''}</p>
<div class="declare__n"><small>${st.tiPay === 'trimestre' ? 'À prévoir chaque trimestre' : 'À prévoir chaque mois'}${step ? ' jusqu’en mai' : ''}${usual?.called ? ' (votre échéancier URSSAF)' : ', estimation'}</small><b>${eur(usual?.amount || 0)}</b></div>
<ul class="recap">${step ? `<li><span>À partir de ${esc(MONTHS[Number(step.date.slice(5, 7)) - 1])}<small>recalculé après votre déclaration d’avril</small></span><b>${eur(step.amount)}</b></li>` : ''}${o.owed?.next ? `<li><span>Plus votre mensualité ${esc(o.owed.year)}<small>${esc(planWords(o.owed))}</small></span><b>${eur(o.owed.next.amount)}</b></li>` : ''}<li><span>Dues sur l’année<small>dont ${eur(ti.cfp)} de formation professionnelle, en novembre</small></span><b>${eur(ti.total)}</b></li>${ti.sarl ? `<li><span>Part de l’atelier<small>au prorata des revenus</small></span><b>${eur(ti.mine)}</b></li><li><span>Part de la SARL</span><b>${eur(ti.total - ti.mine)}</b></li>` : ''}</ul>
<details class="more" data-wide open><summary>Le détail des cotisations</summary><p class="dim">Calculées sur ${eur(ti.base)}${st.tiBase === 'reel' ? ` : ${eur(ti.own + ti.sarl)} de revenus avant cotisations, moins l’abattement de 26 %` : ti.sarl ? ` : ${eur(ti.own)} pour l’atelier (après l’abattement forfaitaire) et ${eur(ti.sarl)} de SARL, moins 26 %` : goods ? ` : 29 % de vos ventes (${eur(sold)}) et 50 % de vos prestations (${eur(served)})` : ', la moitié de ce que vous encaissez'}.</p><ul class="recap">${ti.lines.map(([l, n]) => `<li><span>${esc(l)}</span><b>${eur(n)}</b></li>`).join('')}</ul></details></section>`
      : `<section class="card declare"><span class="now__k"><i></i>Micro-entreprise</span><h2>Vos cotisations ${esc(y)}</h2><div class="declare__n"><small>${dec(plan.rate)} % de ce que vous encaissez, sur l’année</small><b>${eur(o.dues)}</b></div><p class="hint">En ${esc(y)}, l’atelier vous compte en micro-entreprise : chaque période se déclare dans <a href="/atelier/urssaf">URSSAF</a>. Le régime des indépendants ${st.regime === 'ti' && st.tiFrom ? `commence le ${esc(fr(st.tiFrom))}` : 'se choisit dans <a href="/atelier/urssaf#reglages">les réglages</a>'}.</p></section>`;
    const radio = (n, k, l, t, on) => `<label><input type="radio" name="${n}" value="${k}"${on ? ' checked' : ''}><span><b>${l}</b><small>${t}</small></span></label>`;
    const form = `<form class="card" method="post" action="/atelier/previsionnel" id="chiffres"><h2>${ico('edit')} Vos chiffres ${esc(y)}</h2><input type="hidden" name="annee" value="${esc(y)}">
<label for="pv-ca">Ce que l’atelier va encaisser (€)</label><input id="pv-ca" name="ca" inputmode="numeric" required value="${plan.ca || ''}" placeholder="ex. 45000"><p class="hint" style="margin:-6px 0 12px">${plan.caFrom === 'objectif' ? 'C’est aussi votre objectif de l’année.' : 'Proposé d’après votre rythme des derniers mois : corrigez-le, il devient votre objectif.'}</p>
<label for="pv-out">Vos dépenses, hors cotisations (€)</label><input id="pv-out" name="out" inputmode="numeric" value="${typed.out ?? ''}" placeholder="${plan.outFrom === 'saisi' ? '' : `${plan.out} d’après vos dépenses notées`}"><p class="hint" style="margin:-6px 0 12px">Laissez vide pour suivre vos dépenses notées et vos charges fixes.</p>
${ti ? `<label for="pv-sarl">Ce que la SARL va vous verser (€)</label><input id="pv-sarl" name="sarl" inputmode="numeric" value="${typed.sarl ?? ''}" placeholder="0"><p class="hint" style="margin:-6px 0 12px">Aucune rémunération prévue : laissez vide. Sinon, celle de l’année, cotisations comprises, plus la part des dividendes au-delà de 10 % du capital.</p>
<label for="pv-goods">Ventes et prestations</label><select id="pv-goods" name="goods">${(GOODS.some(([v]) => Math.abs(goodsShare(v) - (plan.goods || 0)) < 0.002) ? GOODS : [...GOODS, [Math.round(plan.goods * 10000) / 100, `${dec(plan.goods * 100)} % de vente`]]).map(([v, l]) => `<option value="${v}"${Math.abs(goodsShare(v) - (plan.goods || 0)) < 0.002 ? ' selected' : ''}>${l}</option>`).join('')}</select><p class="hint" style="margin:-6px 0 12px">Au forfait, l’État retient 29 % des ventes et 50 % des prestations. Ce partage doit être celui de vos factures.</p>
<p class="seg__q">Impôt sur les revenus de l’atelier</p><div class="seg seg--2" role="radiogroup">${radio('base', 'forfait', 'Au forfait', 'l’État retient une part fixe de vos encaissements', st.tiBase !== 'reel')}${radio('base', 'reel', 'Au réel', 'encaissé moins dépenses, avec un comptable', st.tiBase === 'reel')}</div>
<p class="seg__q">Vos prélèvements URSSAF</p><div class="seg" role="radiogroup">${radio('pay', '5', 'Le 5', 'chaque mois', st.tiPay !== 'trimestre' && Number(st.tiDay) !== 20)}${radio('pay', '20', 'Le 20', 'chaque mois', st.tiPay !== 'trimestre' && Number(st.tiDay) === 20)}${radio('pay', 'trimestre', 'Le trimestre', 'février, mai, août, novembre', st.tiPay === 'trimestre')}</div>` : ''}
<button>${ico('check')} Calculer</button></form>`;
    const l = limitsOf(y, goods);
    const warn = plan.ca > l.micro ? `À ${flat(plan.ca)}, vous dépassez le plafond du forfait (${flat(l.micro)}) et la franchise de TVA : parlez-en à un comptable avant d’y arriver.` : plan.ca > l.vat ? `À ${flat(plan.ca)}, vous dépassez la franchise de TVA (${flat(l.vat)}) : il faudra la facturer, et ce calcul n’en tient pas compte.` : '';
    const result = `<section class="card" id="resultat"><h2>${ico('euro')} Ce qu’il vous reste en ${esc(y)}</h2>${flow({ ca: plan.ca, out: plan.out, dues: o.dues, rate: plan.rate, words: 'Prévu' })}<p class="hint">Soit ${flat(rest / 12)} par mois pour vous, avant l’impôt sur le revenu${ti?.sarl ? ' et sans compter la SARL' : ''}.${o.arrears.length ? ` Les ${eur(o.arrears.reduce((a, p) => a + p.amount, 0))} de mensualités ${esc(o.arrears[0].year)} sont déjà comptés dans ${esc(o.arrears[0].year)}.` : ''}</p>${warn ? `<p class="msg msg--warn" style="margin:12px 0 0">${esc(warn)}</p>` : ''}
<div class="tscroll" style="margin-top:14px"><table><thead><tr><th>Si vous encaissez</th><th class="n">Encaissé</th><th class="n">Cotisations</th><th class="n">Reste</th></tr></thead><tbody>${o.cases.map((c) => `<tr><td>${c.k === 1 ? '<b>Comme prévu</b>' : c.k < 1 ? '20 % de moins' : '20 % de plus'}</td><td class="n">${eur(c.ca)}</td><td class="n">${eur(c.dues)}</td><td class="n">${eur(c.rest)}</td></tr>`).join('')}</tbody></table></div></section>`;
    const mix = ti && goods
      ? `<section class="card" id="partage"><h2>${ico('layers')} Ventes et prestations ${esc(y)}</h2><div class="plan">${line(eur(sold), `de marchandises vendues (${pct(goods)})`)}${line(eur(served), `de prestations (${pct(1 - goods)})`)}${o.services > ti.total ? line(eur(o.services - ti.total), 'de cotisations en moins que tout en prestations') : ''}${line(flat(l.vat), 'encaissés avant la TVA')}</div><p class="msg msg--warn" style="margin:0 0 14px">Ce partage ne se choisit pas : il se constate sur vos factures. Si l’administration le refuse, tout est recompté en prestations : environ ${eur(Math.max(0, o.services - ti.total))} de cotisations en plus, et la TVA dès ${flat(limitsOf(y).vat)}.</p><ul class="steps"><li><b>Compte en vente</b> : ce que le client vous achète, facturé à son prix sur sa propre ligne (ampoules, feux neufs, produits d’entretien, accessoires).</li><li><b>Compte en prestation</b> : la pose, la teinte, le nettoyage, la rénovation, tout ce qui est votre temps.</li><li><b>À faire confirmer</b> : le film et le vinyle que vous posez. La règle admet une activité mixte quand on fournit la matière principale et la main-d’œuvre, mais elle cite le bâtiment, pas l’automobile (${out(OFFICIAL.mixed, 'BOFiP')}). Demandez une réponse écrite à votre service des impôts des entreprises.</li><li><b>Sur chaque facture</b>, une ligne fournitures et une ligne main-d’œuvre, à des prix cohérents avec vos achats : c’est votre preuve.</li></ul></section>`
      : '';
    const send = ti
      ? `<section class="card" id="estimer"><h2>${ico('send')} En avril ${esc(y)}, avec vos impôts</h2><p class="dim" style="margin:-6px 0 14px">Deux chiffres à donner : ce que vous avez encaissé en ${Number(y) - 1}, et ce que vous pensez encaisser en ${esc(y)}.</p>
<ol class="steps"><li><b>Déclarez ${Number(y) - 1}</b> sur ${out('https://www.impots.gouv.fr', 'impots.gouv.fr')} :<div class="declare__n"><small>Encaissé en ${Number(y) - 1}${o.today.startsWith(String(Number(y) - 1)) ? ', à ce jour' : ''}</small><b>${flat(o.last)}</b><button type="button" class="ghost small" data-copy="${Math.round(o.last)}">Copier</button></div>${o.was ? `<div class="declare__n"><small>Dont depuis le ${esc(fr(o.was.from))}, comme indépendant</small><b>${flat(o.was.ca)}</b><button type="button" class="ghost small" data-copy="${Math.round(o.was.ca)}">Copier</button></div>` : ''}<span class="hint">Il manque des encaissements d’avant l’atelier ? Ajoutez-les ${o.was ? `<a href="/atelier/previsionnel?annee=${Number(y) - 1}#chiffres">dans l’année ${Number(y) - 1}</a>` : 'dans <a href="/atelier/urssaf#reglages">les réglages</a>'}.</span></li><li><b>Estimez ${esc(y)}</b> :<div class="declare__n"><small>Chiffre d’affaires estimé</small><b>${eur(plan.ca)}</b><button type="button" class="ghost small" data-copy="${Math.round(plan.ca)}">Copier</button></div>${goods ? `<div class="declare__n"><small>Dont ventes de marchandises</small><b>${eur(sold)}</b><button type="button" class="ghost small" data-copy="${sold}">Copier</button></div><div class="declare__n"><small>Dont prestations de services</small><b>${eur(served)}</b><button type="button" class="ghost small" data-copy="${served}">Copier</button></div>` : ''}<span class="hint">L’estimation se fait aussi à tout moment sur ${out('https://www.urssaf.fr', 'urssaf.fr')} : « Cotisations et paiements », « Revenus », « Réévaluer les cotisations ». Si le site demande un revenu et non un chiffre d’affaires, donnez celui-ci :</span><div class="declare__n"><small>Atelier${st.tiBase === 'reel' ? ' (encaissé moins dépenses)' : ' (après l’abattement forfaitaire)'}</small><b>${eur(ti.own)}</b><button type="button" class="ghost small" data-copy="${Math.round(ti.own)}">Copier</button></div>${ti.sarl ? `<div class="declare__n"><small>SARL (avant l’abattement de 26 %)</small><b>${eur(ti.sarl)}</b><button type="button" class="ghost small" data-copy="${Math.round(ti.sarl)}">Copier</button></div>` : ''}</li><li><b>Notez le nouveau montant</b> de l’URSSAF dans l’échéancier ci-après : l’atelier s’en sert à la place de son estimation.</li></ol><p class="hint">Une hésitation sur la case à remplir ? Demandez à l’URSSAF ou à votre comptable avant de valider.</p></section>`
      : '';
    const called = Object.keys(st.calls).filter((k) => k.startsWith(`${y}-`) && Number(st.calls[k]) > 0).sort();
    const plan12 = ti
      ? `<section class="card" id="echeancier"><h2>${ico('cal')} Échéancier ${esc(y)} <span class="right">${eur(pays.reduce((a, p) => a + p.amount, 0))}</span></h2><ul class="pays">${pays.map((p) => `<li class="${p.date < o.today ? 'is-past' : ''}${p === next ? 'is-next' : ''}"><small>${day(p.date)}</small><b>${eur(p.amount)}</b>${p.called ? '<em>URSSAF</em>' : ''}</li>`).join('')}</ul>
<form method="post" action="/atelier/previsionnel/appel"><input type="hidden" name="annee" value="${esc(y)}"><div class="row"><div><label for="pv-m">À partir de</label><select id="pv-m" name="mois">${pays.map((p) => `<option value="${p.date.slice(0, 7)}"${p === (next || pays[0]) ? ' selected' : ''}>${esc(cap(MONTHS[Number(p.date.slice(5, 7)) - 1]))}</option>`).join('')}</select></div><div><label for="pv-a">Montant demandé par l’URSSAF (€)</label><input id="pv-a" name="montant" inputmode="decimal" required placeholder="ex. 310"></div></div><div class="btns"><button class="small">${ico('check')} Noter ce montant</button>${called.length ? `<button class="ghost small" name="effacer" value="1" formnovalidate data-confirm="Revenir aux montants estimés pour toute l’année ?">Revenir à l’estimation</button>` : ''}</div></form></section>`
      : '';
    const d = o.drift;
    const adjust = ti
      ? `<section class="card" id="ajustement"><h2>${ico('gauge')} L’ajustement</h2>${
          d
            ? `<div class="plan">${line(eur(d.asked), 'de cotisations demandées sur l’année')}${line(eur(d.total), `dues si l’année finit à ${flat(d.ca)}`)}</div><p class="msg ${Math.abs(d.gap) <= 100 ? 'msg--ok' : d.gap > 0 ? 'msg--warn' : 'msg--ok'}" style="margin:0">${Math.abs(d.gap) <= 100 ? 'Vos cotisations suivent votre activité : rien à changer.' : d.gap > 0 ? `À ce rythme, il manquera environ ${eur(d.gap)}, à payer après votre déclaration. Mettez cette somme de côté, ou refaites l’estimation à l’URSSAF pour l’étaler.` : `À ce rythme, vous aurez payé environ ${eur(-d.gap)} de trop sur l’année. L’URSSAF vous les rend après votre déclaration, ou refaites l’estimation pour baisser vos prochains prélèvements.`}</p>`
            : `<p class="dim" style="margin:-6px 0 12px">Dès le 1er janvier ${esc(y)}, l’atelier compare ici ce que vous payez à ce que vous devrez vraiment, d’après vos encaissements.</p>`
        }<ol class="steps"><li><b>De janvier à mai ${esc(y)}</b>, vous payez ${plan.second ? 'le forfait de début d’activité (deuxième année), sans rapport avec vos encaissements' : `sur vos revenus ${Number(y) - 2}`}.</li>${o.was ? `<li><b>L’année ${Number(y) - 1}</b> est aussi recalculée au printemps. ${o.was.sure ? (Math.abs(o.was.gap) <= 50 ? 'D’après vos encaissements, rien à ajouter.' : o.was.gap > 0 ? `D’après vos encaissements, environ ${flat(o.was.gap)} de complément, non compris dans cet échéancier.` : `D’après vos encaissements, environ ${flat(-o.was.gap)} à vous rendre.`) : `<a href="/atelier/previsionnel?annee=${Number(y) - 1}#chiffres">Complétez vos encaissements ${Number(y) - 1}</a> pour savoir si un complément est à prévoir.`}</li>` : ''}<li><b>Après votre déclaration d’avril ${esc(y)}</b>, les prélèvements suivent votre estimation.</li><li><b>En avril ${Number(y) + 1}</b>, vous déclarez ce que vous avez vraiment encaissé en ${esc(y)}.</li><li><b>Ensuite</b>, l’URSSAF recalcule ${esc(y)} : elle vous rend le trop-payé ou étale ce qui manque, et ajuste ${Number(y) + 1}.</li></ol></section>`
      : '';
    const check = ti
      ? `<section class="card" id="confirmer"><h2>${ico('shield')} À confirmer avant de vous y fier</h2><ul class="steps"><li><b>L’arrêt de la micro-entreprise.</b> Vous êtes indépendant depuis le ${esc(fr(st.tiFrom))} : si vous avez continué à déclarer chaque mois sur autoentrepreneur.urssaf.fr, demandez à l’URSSAF de rectifier, sinon vous payez deux fois.</li><li><b>Votre échéancier ${esc(y)}.</b> Dès qu’il apparaît sur urssaf.fr, notez son montant dans l’échéancier ci-dessus : l’atelier s’en sert à la place de son estimation${plan.second ? `, faite sur le ${out(OFFICIAL.first, 'forfait des deux premières années')}` : ''}.</li><li><b>Les taux ${esc(y)}.</b> ${Number(y) >= 2027 ? `Ceux de ${esc(y)} n’étaient pas publiés le 22 décembre 2026 : ce sont ceux de 2026 (${out(OFFICIAL.rates, 'barème')}), avec le ${out(OFFICIAL.pass, 'plafond 2027')} de la Sécurité sociale.` : `Ceux du ${out(OFFICIAL.rates, 'barème 2026')}.`}</li></ul><p class="hint">Aussi sur le site de l’URSSAF : ${out(OFFICIAL.adapt, 'adapter ses cotisations')} et ${out(OFFICIAL.days, 'les dates de paiement')}. L’échéancier de l’URSSAF fait toujours foi.</p></section>`
      : '';
    const debt = o.owed ? `<a class="setup" href="/atelier/previsionnel?annee=${esc(o.owed.year)}">${ico('bell')}<span><b>${eur(o.owed.left)} à payer pour ${esc(o.owed.year)}</b><span>${o.owed.state === 'demande' ? 'Délai demandé, réponse attendue. Les mensualités s’ajouteront à vos cotisations de l’année.' : o.owed.state === 'accorde' ? `${o.owed.late.length ? '<span class="warn">Mensualité en retard.</span> ' : ''}${esc(cap(planWords(o.owed)))}, en plus de vos cotisations ${esc(y)}.` : o.owed.by < o.today ? `Date limite passée depuis le ${esc(fr(o.owed.by))} : réglez-les au plus vite sur urssaf.fr, puis cochez « C’est payé ».` : `Avant le ${esc(fr(o.owed.by))}, sur urssaf.fr.`}</span></span></a>` : '';
    const body = `${yearHead(y)}
${nav('/atelier/previsionnel')}${debt}
<div class="grid">${hero}${form}</div>
${result}
${mix}
${ti ? `<div class="grid">${send}${plan12}</div>` : ''}
${monthsChart({ ...o, months: o.months.map((m) => (m.past ? { ...m, booked: 0 } : { ...m, ca: 0, booked: m.ca })), before: [] }, { title: 'La trésorerie, mois par mois', next: 'Prévu', words: 'prévus', id: 'tresorerie', sums: o.months, note: `${o.shaped ? `Répartie comme en ${Number(y) - 1}, vos mois forts et vos mois creux compris.` : 'Répartie en douze mois égaux : l’atelier suivra la forme de vos saisons dès qu’il aura une année complète.'}${ti?.sarl ? ' Cotisations : la part de l’atelier.' : ''}${o.arrears.length ? ` Vos mensualités ${esc(o.arrears[0].year)} y sont comprises (${eur(o.arrears.reduce((a, p) => a + p.amount, 0))}).` : ''}` })}
<div class="grid">${adjust}${check}</div>`;
    return page(`Prévisionnel ${y}`, '/atelier/gestion', body, url, { now });
  }

  // ---------------------------------------------------------------- the deadlines
  async function deadlinesPage(env, url, now) {
    const { rows, settings: st, today } = await db(env, 'gestion/deadlines', { now });
    const row = (d) =>
      deadlineRow(d).replace(
        '</li>',
        `${d.note ? `<p class="ech__n">${esc(d.note)}</p>` : ''}<form method="post" action="/atelier/echeances/fait" class="ech__f"><input type="hidden" name="key" value="${esc(d.key)}">${d.kind === 'urssaf' ? `<a class="btn ghost small" href="/atelier/urssaf">Déclarer</a>` : d.kind === 'delai' ? `<a class="btn ghost small" href="${d.href}#a-payer">Noter la réponse</a>` : d.kind === 'prelevement' ? `<a class="btn ghost small" href="/atelier/previsionnel#echeancier">Voir</a>` : `<button class="ghost small">${ico('check')} ${d.kind === 'du' || d.kind === 'mens' ? 'C’est payé' : 'Fait'}</button>`}${d.id ? `<button class="ghost small" name="supprimer" value="1" aria-label="Supprimer" data-confirm="Supprimer cette échéance ?">${ico('trash')}</button>` : ''}</form></li>`
      );
    const near = rows.filter((d) => d.days <= 31);
    const far = rows.filter((d) => d.days > 31);
    const body = `<div class="pagehead"><h1>Vos <em>échéances</em></h1></div>${nav('/atelier/echeances')}
<section class="card"><h2>${ico('bell')} D’ici un mois</h2>${near.length ? `<ul class="echs">${near.map(row).join('')}</ul>` : '<p class="empty">Rien d’ici un mois.</p>'}</section>
${far.length ? `<section class="card"><h2>${ico('cal')} Plus tard</h2><ul class="echs">${far.map(row).join('')}</ul></section>` : ''}
<div class="grid"><form class="card" method="post" action="/atelier/echeances"><h2>${ico('plus')} Ajouter une échéance</h2><label for="d-title">Quoi</label><input id="d-title" name="title" required maxlength="120" placeholder="ex. assurance de l’atelier, contrôle technique"><div class="row"><div><label for="d-date">Date</label><input id="d-date" name="date" type="date" required min="${today}"></div><div><label for="d-every">Revient</label><select id="d-every" name="every"><option value="">Une seule fois</option>${EVERY.map(([k, l]) => `<option value="${k}">${esc(l)}</option>`).join('')}</select></div></div><label for="d-note">Note</label><input id="d-note" name="note" maxlength="400" placeholder="ex. numéro de contrat, préavis de 2 mois"><button class="small">${ico('check')} Ajouter</button></form>
<form class="card" method="post" action="/atelier/echeances/alertes"><h2>${ico('bell')} Rappels</h2><p class="dim" style="margin:-6px 0 14px">Sur les appareils où les notifications de l’atelier sont activées (<a href="/atelier/plus#notifications">les activer</a>).</p><div class="checks" style="flex-direction:column"><label><input type="checkbox" name="alerts" value="1"${st.alerts ? ' checked' : ''}> Une semaine avant, la veille et le jour même, et quand un stock passe sous l’alerte</label><label><input type="checkbox" name="brief" value="1"${st.brief ? ' checked' : ''}> Chaque matin, le résumé de la journée</label></div><button class="small">Enregistrer</button></form></div>`;
    return page('Échéances', '/atelier/echeances', body, url, { now });
  }

  // ---------------------------------------------------------------- the stock
  const KIND = [['films', 'Films et vinyles'], ['produits', 'Produits et consommables'], ['outils', 'Outillage']];
  const stockFields = (k, id) => `<label for="s-name-${id}">Produit</label><input id="s-name-${id}" name="name" required maxlength="80" value="${esc(k.name || '')}" placeholder="ex. film 15 %, rouleau de 1,52 m">
<div class="row"><div><label for="s-kind-${id}">Famille</label><select id="s-kind-${id}" name="kind">${KIND.map(([v, l]) => `<option value="${v}"${k.kind === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></div><div><label for="s-unit-${id}">Compté en</label><input id="s-unit-${id}" name="unit" maxlength="12" list="s-units" value="${esc(k.unit || 'm')}"></div></div>
<div class="row"><div><label for="s-qty-${id}">Quantité en stock</label><input id="s-qty-${id}" name="qty" inputmode="decimal" value="${esc(dec(k.qty || 0))}"></div><div><label for="s-low-${id}">M’alerter à</label><input id="s-low-${id}" name="low" inputmode="decimal" value="${k.low ? esc(dec(k.low)) : ''}" placeholder="ex. 5"></div></div>
<div class="row"><div><label for="s-job-${id}">Utilisé par voiture (en moyenne)</label><input id="s-job-${id}" name="per_job" inputmode="decimal" value="${k.per_job ? esc(dec(k.per_job)) : ''}" placeholder="ex. 2,5"></div><div><label for="s-cost-${id}">Prix d’achat à l’unité (€)</label><input id="s-cost-${id}" name="cost" inputmode="decimal" value="${k.cost ? esc(dec(k.cost)) : ''}"></div></div>
<div class="row"><div><label for="s-sup-${id}">Fournisseur</label><input id="s-sup-${id}" name="supplier" maxlength="80" value="${esc(k.supplier || '')}"></div><div><label for="s-ref-${id}">Référence</label><input id="s-ref-${id}" name="ref" maxlength="60" value="${esc(k.ref || '')}"></div></div>`;
  async function stockPage(env, url, now) {
    const r = await db(env, 'gestion/stock', { now });
    const card = (k) => {
      const low = k.low > 0 && k.qty <= k.low;
      const full = Math.max(k.low * 4, k.qty, 1);
      const cars = k.per_job > 0 ? Math.floor(k.qty / k.per_job) : null;
      const use = k.per_job > 0 ? k.per_job : 1;
      return `<section class="card stk${low ? ' stk--low' : ''}" id="s${k.id}"><div class="stk__h"><h2>${esc(k.name)}</h2>${low ? '<span class="tag tag--warn">à commander</span>' : ''}</div><p class="dim">${esc([KIND.find(([v]) => v === k.kind)?.[1], k.ref, k.supplier].filter(Boolean).join(' · '))}</p>
<div class="stk__n"><b>${esc(dec(k.qty))}</b> <span>${esc(k.unit)}${cars !== null ? ` · encore ${plural(cars, 'voiture')}` : ''}</span></div><div class="stk__b"><i style="width:${Math.min(100, (k.qty / full) * 100).toFixed(1)}%"></i>${k.low ? `<u style="left:${Math.min(100, (k.low / full) * 100).toFixed(1)}%"></u>` : ''}</div>
<form method="post" action="/atelier/stock/${k.id}/mouvement" class="stk__f" data-stay><button class="ghost small" name="use" value="${use}">− ${esc(dec(use))} ${esc(k.unit)}${k.per_job > 0 ? ' (une voiture)' : ''}</button></form>
<details class="more"><summary>J’en ai reçu, ou utilisé une autre quantité</summary><form method="post" action="/atelier/stock/${k.id}/mouvement"><div class="row"><div><label for="m-q-${k.id}">Quantité (${esc(k.unit)})</label><input id="m-q-${k.id}" name="qty" inputmode="decimal" required></div><div><label for="m-p-${k.id}">Payé (€), si reçu</label><input id="m-p-${k.id}" name="paid" inputmode="decimal" placeholder="noté dans les dépenses"></div></div><div class="btns"><button class="small" name="sens" value="recu">${ico('plus')} Reçu</button><button class="ghost small" name="sens" value="utilise">Utilisé</button></div></form></details>
<details class="more"><summary>Modifier</summary><form method="post" action="/atelier/stock">${`<input type="hidden" name="id" value="${k.id}">`}${stockFields(k, k.id)}<div class="btns"><button class="small">${ico('check')} Enregistrer</button></div></form><form method="post" action="/atelier/stock/${k.id}/supprimer" style="margin-top:10px"><button class="danger small" data-confirm="Retirer « ${esc(k.name)} » du stock ?">${ico('trash')} Retirer</button></form></details></section>`;
    };
    const body = `<div class="pagehead"><h1>Votre <em>stock</em></h1></div>${nav('/atelier/stock')}
<datalist id="s-units"><option value="m"><option value="rouleaux"><option value="pièces"><option value="L"></datalist>
${r.items.length ? `${r.value ? `<p class="lead">${eur(r.value)} de marchandise sur l’étagère.</p>` : ''}<div class="stks">${r.items.map(card).join('')}</div>` : `<p class="lead">Notez vos films et vos produits : l’atelier vous dit combien de voitures il vous reste à faire avec, et vous prévient avant la panne.</p>`}
<div class="grid"><form class="card" method="post" action="/atelier/stock" id="ajouter"><h2>${ico('plus')} Ajouter un produit</h2>${stockFields({}, 'new')}<button class="small">${ico('check')} Ajouter</button></form>${r.moves.length ? `<section class="card"><h2>${ico('clock')} Derniers mouvements</h2><ul class="recap">${r.moves.map((m) => `<li><span>${esc(m.name)}<small>${esc(m.why)} · ${day(paris(m.at).date)}</small></span><b>${m.delta > 0 ? '+' : '−'}${esc(dec(Math.abs(m.delta)))} ${esc(m.unit)}</b></li>`).join('')}</ul></section>` : ''}</div>`;
    return page('Stock', '/atelier/stock', body, url, { now });
  }

  // ---------------------------------------------------------------- the clients to contact again
  const RELANCE = {
    devis: ['Devis restés sans suite', 'Le prix, le moment, un oubli : une question simple suffit parfois à relancer.', ''],
    feux: ['Vitres faites, pas encore les feux', 'La suite logique, sur une voiture que vous connaissez déjà.', 'feux'],
    vitres: ['Feux ou phares faits, vitres pas encore', 'Ils savent ce que vaut votre travail.', 'vitres'],
    an: ['Venus il y a environ un an', 'Le bon moment pour prendre des nouvelles du film et de la voiture.', 'nouvelles'],
    revoir: ['Pas revus depuis six mois', 'Un mot suffit à revenir dans leur tête.', 'nouvelles'],
  };
  const tel = (p) => String(p || '').replace(/[^\d+]/g, '');
  async function relancesPage(env, url, now) {
    const r = await db(env, 'gestion/relances', { now });
    const row = (x) => {
      const model = RELANCE[x.kind][2];
      const write = x.kind === 'devis' ? `<a class="btn small" href="/atelier/devis/${x.quote}">${ico('chat')} Ouvrir le devis</a>` : x.email ? `<a class="btn small" href="/atelier/clients/${x.id}/ecrire?modele=${model}">${ico('send')} Écrire</a>` : '';
      return `<li class="rel"><div class="rel__w"><a href="/atelier/clients/${x.id}"><b>${esc(name(x))}</b></a>${x.pro ? ' <span class="tag tag--link">pro</span>' : ''}<small>${esc([x.vehicle, x.kind === 'devis' ? x.services : kindNames(x.did.filter((k) => k !== 'autre')), x.kind === 'devis' ? `devis fermé il y a ${plural(x.days, 'jour')}` : `venu le ${dayLabel(x.date, { day: 'numeric', month: 'long', year: 'numeric' })}`].filter(Boolean).join(' · '))}</small></div><span class="rel__v">${x.kind === 'devis' ? eur(x.value) : x.spent ? `<small>déjà dépensé</small> ${flat(x.spent)}` : ''}</span><div class="btns">${write}${x.phone ? `<a class="btn ghost small" href="tel:${esc(tel(x.phone))}" aria-label="Appeler">${ico('phone')}</a><a class="btn ghost small" href="sms:${esc(tel(x.phone))}" aria-label="SMS">${ico('chat')}</a>` : ''}<form method="post" action="/atelier/relances/vu" class="inline" data-stay><input type="hidden" name="client" value="${x.id}"><button class="ghost small" title="Ne plus le proposer pendant 90 jours">Fait</button></form></div></li>`;
    };
    const groups = Object.entries(RELANCE)
      .map(([k, [t, d]]) => [t, d, r.rows.filter((x) => x.kind === k)])
      .filter(([, , l]) => l.length);
    const body = `<div class="pagehead"><h1>À <em>recontacter</em></h1></div>${nav('/atelier/relances')}
<p class="lead">${r.n ? `${plural(r.n, 'client')} à qui un mot peut rapporter, sans rendez-vous prévu et jamais désinscrit de vos e-mails. Rien ne part tout seul : vous relisez et vous envoyez.` : 'Personne à recontacter pour le moment. La liste se remplit au fil des semaines.'}</p>
${groups.map(([t, d, l]) => `<section class="card"><h2>${esc(t)} <span class="right dim">${l.length}</span></h2><p class="dim" style="margin:-6px 0 8px">${esc(d)}</p><ul class="rels">${l.slice(0, 40).map(row).join('')}</ul>${l.length > 40 ? `<p class="dim">Et ${l.length - 40} de plus, affichés à mesure.</p>` : ''}</section>`).join('')}
<p class="hint">Un client à qui vous écrivez d’ici, ou que vous marquez « Fait », quitte la liste pendant 90 jours.</p>`;
    return page('À recontacter', '/atelier/relances', body, url, { now });
  }

  // ---------------------------------------------------------------- the day in a few full screens
  async function briefingPage(env, url, now) {
    const today = paris(now).date;
    const [o, events, sum] = await Promise.all([db(env, 'gestion/overview', { now }), agenda(env, today, addDays(today, 6)).catch(() => null), db(env, 'summary', { from: `${today.slice(0, 8)}01`, to: today, now })]);
    const cars = (events || []).filter((x) => x.date === today && !x.allDay && !x.hold && !x.depot);
    const next = (events || []).find((x) => x.date > today && !x.allDay && !x.hold && !x.depot);
    const due = round2(cars.reduce((a, x) => a + (x.b ? Math.max(0, x.b.total - x.b.paid) : 0), 0));
    const q = sum.quotes;
    const ech = o.deadlines.filter((d) => d.days <= 14).slice(0, 4);
    const m = o.month;
    const net = round2(m.ca - m.out - m.dues);
    const spoken = (n) => `${Math.round(n)} euros`;
    const slides = [
      {
        k: cap(dayLabel(today, { weekday: 'long', day: 'numeric', month: 'long' })),
        big: cars.length ? `${plural(cars.length, 'voiture')} aujourd’hui` : 'Pas de voiture aujourd’hui',
        html: cars.length ? `<ul class="brl">${cars.slice(0, 5).map((x) => `<li><b>${esc(hour(x.time))}</b><span>${esc(x.title)}<small>${esc([x.who, x.b?.vehicle].filter(Boolean).join(' · '))}</small></span></li>`).join('')}</ul>` : `<p>${next ? `Prochain rendez-vous : ${esc(dayLabel(next.date, { weekday: 'long', day: 'numeric', month: 'long' }))} à ${esc(hour(next.time))}${next.who ? `, ${esc(next.who)}` : ''}.` : 'Rien dans les sept prochains jours.'} Une bonne journée pour relancer, filmer, ranger le stock.</p>`,
        say: cars.length ? `Bonjour. ${plural(cars.length, 'voiture')} aujourd’hui. ${cars.slice(0, 5).map((x) => `${hour(x.time).replace(/ h 00$/, ' heures').replace(' h ', ' heures ')}, ${x.title}${x.who ? `, pour ${x.who}` : ''}`).join('. ')}.` : 'Bonjour. Pas de voiture aujourd’hui.',
        href: '/atelier/ecran', act: 'Ouvrir la journée',
      },
      {
        k: 'À encaisser aujourd’hui',
        big: due > 0 ? eur(due) : cars.length ? 'Tout est réglé' : 'Rien aujourd’hui',
        html: `<p>${m.ca > 0 ? `${eur(m.ca)} déjà encaissés en ${esc(MONTHS[Number(today.slice(5, 7)) - 1])}.` : 'Le mois commence.'} ${o.unpaid.n ? `Et ${eur(o.unpaid.total)} à régulariser sur ${plural(o.unpaid.n, 'ancien rendez-vous', 'anciens rendez-vous')}.` : ''}</p>`,
        say: `${due > 0 ? `${spoken(due)} à encaisser aujourd’hui.` : 'Rien à encaisser aujourd’hui.'} ${o.unpaid.n ? `${spoken(o.unpaid.total)} restent à régulariser.` : ''}`,
        href: o.unpaid.n ? '/atelier/gestion#impayes' : '/atelier/recettes', act: o.unpaid.n ? 'Voir les anciens' : 'Voir les recettes',
      },
      {
        k: 'Vos devis',
        big: q.open + q.reply ? `${q.open + q.reply} à traiter` : 'Tout est répondu',
        html: `<p>${[q.open ? plural(q.open, 'nouvelle demande', 'nouvelles demandes') : '', q.reply ? plural(q.reply, 'réponse de client', 'réponses de clients') : '', o.quotes.n ? `${eur(o.quotes.amount)} de devis en attente d’un oui` : ''].filter(Boolean).join(', ') || 'Aucun devis en attente'}.</p>`,
        say: q.open + q.reply ? `${q.open + q.reply} devis à traiter.` : 'Tous les devis ont une réponse.',
        href: '/atelier/devis', act: 'Ouvrir les devis',
      },
      {
        k: 'À ne pas oublier',
        big: ech.length || o.stockLow.length ? plural(ech.length + o.stockLow.length, 'point') : 'Rien d’urgent',
        html: `<ul class="brl">${[...ech.map((d) => [inDays(d.days), d.title]), ...o.stockLow.slice(0, 3).map((x) => ['stock bas', x.name])].map(([a, b]) => `<li><b>${esc(a)}</b><span>${esc(b)}</span></li>`).join('')}</ul>`,
        say: ech.length ? `À ne pas oublier : ${ech.map((d) => `${d.title}, ${inDays(d.days)}`).join('. ')}.` : 'Aucune échéance proche.',
        href: '/atelier/echeances', act: 'Voir les échéances',
      },
      {
        k: `Il vous reste, en ${MONTHS[Number(today.slice(5, 7)) - 1]}`,
        big: eur(net),
        html: `<p>Une fois retirés ${eur(m.out)} de dépenses et ${eur(m.dues)} de cotisations.${o.plan.goal ? ` L’année finit vers ${flat(o.forecast)}, pour ${flat(o.plan.goal)} visés.` : ''}</p>`,
        say: `Il vous reste ${spoken(net)} ce mois-ci, dépenses et cotisations retirées. Bonne journée.`,
        href: '/atelier/gestion', act: 'Ouvrir ma société',
      },
    ];
    const body = `<div class="brief" data-brief><div class="brief__top"><div class="brief__p" aria-hidden="true">${slides.map(() => '<i></i>').join('')}</div><div class="brief__a"><button type="button" class="ghost small" data-brief-say hidden>${ico('chat')} <span>Écouter</span></button><a class="btn ghost small" href="/atelier">Fermer</a></div></div><div class="brief__v" tabindex="0" aria-label="Briefing du jour">${slides.map((s) => `<section class="brief__s" data-say="${esc(s.say)}"><p class="brief__k">${esc(s.k)}</p><h1>${s.big}</h1><div class="brief__h">${s.html}</div><a class="btn" href="${s.href}">${esc(s.act)}</a></section>`).join('')}</div></div>`;
    return page('Briefing', '/atelier', body, url, { now });
  }

  // ---------------------------------------------------------------- the routes
  const CSV = (text, file) => new Response(text, { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="${file}"`, 'cache-control': 'no-store' } });
  const expensesCsv = (rows) => csvText(['Date', 'Achat', 'Fournisseur', 'Catégorie', 'Payé par', 'Montant (€)', 'Ticket', 'Note'], rows.map((x) => [x.date.split('-').reverse().join('/'), x.label, x.supplier, catName(x.cat), paidName(x.how), String(x.amount.toFixed(2)).replace('.', ','), x.ticket ? 'oui' : '', x.note]));

  async function route(req, env, url, path, now) {
    const post = req.method === 'POST';
    const get = req.method === 'GET';
    const form = async () => {
      const f = await req.formData();
      return (k) => String(f.get(k) ?? '').trim();
    };
    if (path === '/atelier/gestion' && get) return overviewPage(env, url, now);
    if (path === '/atelier/briefing' && get) return briefingPage(env, url, now);
    if (path === '/atelier/gestion/objectif' && post) {
      const g = await form();
      const year = /^20\d{2}$/.test(g('annee')) ? g('annee') : paris(now).date.slice(0, 4);
      const goal = Math.max(0, Math.min(5000000, Math.round(num(g('objectif')))));
      await db(env, 'gestion/settings', { set: { goals: { [year]: goal }, weeks: Math.max(20, Math.min(52, Math.round(num(g('semaines'))) || 46)) } });
      return back(`/atelier/gestion?annee=${year}#objectif`, { ok: goal ? `Objectif ${year} enregistré : ${flat(goal)}.` : `Objectif ${year} retiré.` });
    }
    // the expenses
    if (path === '/atelier/depenses' && get) return expensesPage(env, url, now);
    if (path === '/atelier/depenses' && post) return expensePost(req, env, now);
    if (path === '/atelier/depenses.csv' && get) {
      const year = /^20\d{2}$/.test(url.searchParams.get('annee') || '') ? url.searchParams.get('annee') : '';
      const month = ym(url.searchParams.get('mois')) ? url.searchParams.get('mois') : paris(now).date.slice(0, 7);
      const q = String(url.searchParams.get('q') || '').slice(0, 60);
      const r = await db(env, 'gestion/expenses', q ? { q, now } : { from: year ? `${year}-01-01` : `${month}-01`, to: year ? `${year}-12-31` : `${month}-31`.replace(/-31$/, `-${addDays(`${addDays(`${month}-01`, 32).slice(0, 7)}-01`, -1).slice(8)}`), now });
      return CSV(expensesCsv(r.rows), `depenses-${q ? 'recherche' : year || month}.csv`);
    }
    if (path === '/atelier/depenses/lire' && post) {
      const f = await req.formData();
      const file = f.get('ticket');
      const say = (o) => new Response(JSON.stringify(o), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
      if (!file || typeof file !== 'object' || !/^image\/(jpeg|png|webp)$/.test(file.type)) return say({ ok: false, error: 'Choisissez d’abord la photo du ticket.' });
      if (file.size > 4 * 1024 * 1024) return say({ ok: false, error: 'Photo trop lourde (4 Mo au plus).' });
      return say(await readTicket(env, { data: b64(new Uint8Array(await file.arrayBuffer())), type: file.type }));
    }
    if (path === '/atelier/depenses/stripe' && post) {
      const month = (await form())('mois');
      if (!ym(month)) return back('/atelier/depenses', { err: 'Mois inconnu.' });
      const r = await stripeFeesOf(env, month, now).catch((err) => (console.error('[gestion] frais Stripe', err.message), { ok: false, error: 'Stripe n’a pas répondu : réessayez.' }));
      return back(`/atelier/depenses?mois=${month}`, !r.ok ? { err: r.error } : { ok: r.same ? 'Les frais Stripe de ce mois sont déjà notés.' : r.amount ? `Frais Stripe ajoutés : ${eur(r.amount)}.` : 'Aucuns frais Stripe ce mois-là.' });
    }
    if (path === '/atelier/depenses/fixes' && post) {
      const g = await form();
      const r = await db(env, 'gestion/plan/save', { label: g('label'), amount: amountOf(g('montant')), every: g('every'), starts: g('starts'), cat: g('cat'), how: g('how'), now });
      return back('/atelier/depenses#fixes', r.ok ? { ok: `Charge fixe ajoutée.${r.written ? ` ${plural(r.written, 'échéance passée notée', 'échéances passées notées')}.` : ' Elle s’ajoutera toute seule le jour venu.'}` } : { err: r.error });
    }
    const fx = path.match(/^\/atelier\/depenses\/fixes\/(\d+)$/);
    if (fx && post) {
      const g = await form();
      const r = await db(env, 'gestion/plan/change', { id: Number(fx[1]), amount: amountOf(g('montant')), stop: !!g('stop'), restart: !!g('reprendre'), remove: !!g('supprimer'), now });
      return back('/atelier/depenses#fixes', r.ok ? { ok: r.stopped ? 'Charge arrêtée : elle ne s’ajoute plus.' : r.removed ? 'Charge retirée. Les dépenses déjà notées restent.' : 'Charge mise à jour, à partir de la prochaine échéance.' } : { err: r.error });
    }
    const ex = path.match(/^\/atelier\/depenses\/(\d+)(\/supprimer|\/ticket)?$/);
    if (ex) {
      const id = Number(ex[1]);
      if (get && ex[2] === '/ticket') {
        const res = await atelierFetch(env, `gestion/ticket?id=${id}`, { method: 'GET' });
        return res.ok ? new Response(res.body, { headers: { 'content-type': res.headers.get('content-type') || 'image/jpeg', 'cache-control': 'private, max-age=86400', 'x-content-type-options': 'nosniff' } }) : new Response('', { status: 404 });
      }
      if (get && !ex[2]) return expensePage(env, url, id, now);
      if (post && ex[2] === '/supprimer') {
        const r = await db(env, 'gestion/expense/delete', { id });
        return back('/atelier/depenses', r.ok ? { ok: 'Dépense supprimée.' } : { err: r.error });
      }
      if (post && !ex[2]) {
        const { values, file } = await expenseForm(req);
        const r = await db(env, 'gestion/expense/save', { ...values, id, now });
        if (!r.ok) return back(`/atelier/depenses/${id}`, { err: r.error });
        const bad = await addTicket(env, id, file, now);
        return back(`/atelier/depenses/${id}`, bad ? { err: `Dépense enregistrée.${bad}` } : { ok: 'Dépense enregistrée.' });
      }
    }
    // the forecast
    if (path === '/atelier/previsionnel' && get) return forecastPage(env, url, now);
    if (path === '/atelier/previsionnel.csv' && get) {
      const o = await db(env, 'gestion/previsionnel', { year: url.searchParams.get('annee') || '', now });
      const n = (v) => String(round2(v).toFixed(2)).replace('.', ',');
      const cell = (l, v) => [l, '', '', '', '', n(v)];
      return CSV(csvText(['Mois', 'Encaissé (€)', 'Dépenses (€)', 'Cotisations (€)', 'Reste (€)', 'Cumul (€)'], [...o.months.map((m) => [`${cap(MONTHS[Number(m.key.slice(5)) - 1])}${m.past ? ' (réel)' : ''}`, n(m.ca), n(m.out), n(m.dues), n(m.rest), n(m.sum)]), ...(o.plan.ti ? [[], cell('Revenu estimé de l’atelier', o.plan.ti.own), cell('Versé par la SARL', o.plan.ti.sarl), cell('Base des cotisations', o.plan.ti.base), ...o.plan.ti.lines.map(([l, v]) => cell(l, v)), cell('Total des cotisations', o.plan.ti.total)] : [])]), `previsionnel-${o.year}.csv`);
    }
    if (path === '/atelier/previsionnel' && post) {
      const g = await form();
      const year = /^20\d{2}$/.test(g('annee')) ? g('annee') : paris(now).date.slice(0, 4);
      const n = (k) => Math.max(0, Math.min(5000000, Math.round(num(g(k)))));
      if (!n('ca')) return back(`/atelier/previsionnel?annee=${year}#chiffres`, { err: 'Indiquez ce que l’atelier va encaisser (ex. 45000).' });
      const { settings: st } = await db(env, 'gestion/settings');
      const set = { goals: { [year]: n('ca') }, ti: { [year]: { ...(st.ti[year] || {}), out: g('out') === '' ? null : n('out'), ...(g('pay') ? { sarl: n('sarl'), goods: goodsShare(num(g('goods'))) } : {}) } } };
      if (g('pay')) Object.assign(set, { tiBase: g('base') === 'reel' ? 'reel' : 'forfait', tiPay: g('pay') === 'trimestre' ? 'trimestre' : 'mois', tiDay: g('pay') === '20' ? 20 : 5 });
      await db(env, 'gestion/settings', { set });
      return back(`/atelier/previsionnel?annee=${year}`, { ok: `Prévisionnel ${year} recalculé.` });
    }
    // the year of the change: the amount asked and its day, what was received outside, paid or not
    if (path === '/atelier/previsionnel/du' && post) {
      const g = await form();
      const year = /^20\d{2}$/.test(g('annee')) ? g('annee') : paris(now).date.slice(0, 4);
      const here = `/atelier/previsionnel?annee=${year}`;
      const { settings: st } = await db(env, 'gestion/settings');
      const was = st.owed[year] || {};
      // what happens to it: a delay asked for, refused, granted, its payments, paid
      const n = Math.max(0, Math.min(36, Math.round(num(g('corriger')))));
      const what = g('mensualite') ? { do: 'tick', i: num(g('numero')), undo: !!g('annuler') } : g('demande') ? { do: 'ask' } : g('refuse') ? { do: 'drop' } : g('accorde') ? { do: 'plan', total: round2(num(g('total'))), n: num(g('nombre')), first: g('premiere') } : n ? { do: 'edit', rows: Array.from({ length: n }, (_, i) => ({ date: g(`d${i + 1}`), amount: round2(num(g(`a${i + 1}`))) })) } : g('paye') ? { do: 'pay' } : g('annuler') ? { do: 'unpay' } : null;
      if (what) {
        const r = await db(env, 'gestion/debt', { ...what, year, now });
        if (!r.ok) return back(`${here}${what.do === 'plan' ? '#accorde' : ''}`, { err: r.error });
        const d = r.debt;
        const ok = {
          ask: 'Délai noté : l’atelier vous rappelle chaque semaine de regarder la réponse.',
          drop: d.state === 'demande' ? 'Suivi supprimé : le délai est de nouveau en attente de réponse.' : 'Délai refusé : la somme est à payer tout de suite.',
          plan: `Suivi créé : ${planWords(d)}.`,
          edit: `Échéancier corrigé : ${eur(d.total)} en tout.`,
          tick: what.undo ? 'Mensualité remise à payer.' : d.state === 'paye' ? `Bravo, c’est soldé : ${eur(d.total)} payés pour ${year}.` : `Mensualité payée. Reste ${eur(d.left)}.`,
          pay: `C’est noté : ${eur(d.total)} payés pour ${year}.`,
          unpay: 'Remis à payer.',
        }[what.do];
        return back(here, { ok });
      }
      const amount = round2(num(g('montant')));
      if (!(amount > 0) || amount > 200000) return back(`${here}#chiffres`, { err: 'Indiquez le montant demandé par l’URSSAF (ex. 1500).' });
      if (!ymd(g('date'))) return back(`${here}#chiffres`, { err: 'Indiquez la date limite de paiement.' });
      await db(env, 'gestion/settings', { set: { owed: { [year]: { ...was, amount, by: g('date') } }, ti: { [year]: { ...(st.ti[year] || {}), outside: g('outside') === '' ? null : Math.max(0, round2(num(g('outside')))) } } } });
      return back(here, { ok: `Année ${year} enregistrée.` });
    }
    // the amount the Urssaf really asks for, from a month on
    if (path === '/atelier/previsionnel/appel' && post) {
      const g = await form();
      const month = ym(g('mois')) ? g('mois') : '';
      const year = month.slice(0, 4) || paris(now).date.slice(0, 4);
      const { settings: st } = await db(env, 'gestion/settings');
      if (g('effacer')) {
        await db(env, 'gestion/settings', { set: { calls: Object.fromEntries(Object.keys(st.calls).filter((k) => k.startsWith(`${year}-`)).map((k) => [k, 0])) } });
        return back(`/atelier/previsionnel?annee=${year}#echeancier`, { ok: 'L’échéancier revient à l’estimation.' });
      }
      const amount = round2(num(g('montant')));
      if (!month || !(amount > 0) || amount > 100000) return back(`/atelier/previsionnel?annee=${year}#echeancier`, { err: 'Indiquez le montant demandé par l’URSSAF (ex. 310).' });
      await db(env, 'gestion/settings', { set: { calls: { [month]: amount } } });
      return back(`/atelier/previsionnel?annee=${year}#echeancier`, { ok: `Noté : ${eur(amount)} à partir de ${MONTHS[Number(month.slice(5)) - 1]}.` });
    }
    // the URSSAF
    if (path === '/atelier/urssaf' && get) return urssafPage(env, url, now);
    if (path === '/atelier/urssaf/declare' && post) {
      const g = await form();
      const r = await db(env, 'gestion/urssaf/done', { period: g('periode'), ca: num(g('ca')), amount: num(g('montant')), undo: !!g('annuler'), now });
      return back('/atelier/urssaf', r.ok ? { ok: g('annuler') ? 'Période remise à déclarer.' : 'Déclaration notée. Pensez au paiement sur le site de l’URSSAF.' } : { err: r.error });
    }
    if (path === '/atelier/urssaf/reglages' && post) {
      const g = await form();
      const rate = (k, d) => (g(k) === '' ? d : Math.max(0, Math.min(60, round2(num(g(k))))));
      const year = paris(now).date.slice(0, 4);
      if (g('regime') === 'ti' && !ymd(g('ti_date'))) return back('/atelier/urssaf#reglages', { err: 'Indiquez depuis quel jour vous êtes indépendant.' });
      await db(env, 'gestion/settings', { set: { ready: true, regime: g('regime') === 'ti' ? 'ti' : 'micro', tiFrom: ymd(g('ti_date')) ? g('ti_date') : '', freq: g('freq') === 'trimestre' ? 'trimestre' : 'mois', vl: g('vl') === '1.7' ? 1.7 : 0, social: rate('social', 21.2), cfp: rate('cfp', 0.3), cma: rate('cma', 0.48), outside: { [year]: Math.max(0, round2(num(g('outside')))) } } });
      return back('/atelier/urssaf', { ok: 'Réglages enregistrés : tous les calculs les suivent.' });
    }
    // the deadlines
    if (path === '/atelier/echeances' && get) return deadlinesPage(env, url, now);
    if (path === '/atelier/echeances' && post) {
      const g = await form();
      const r = await db(env, 'gestion/deadline/save', { title: g('title'), date: g('date'), every: g('every'), note: g('note'), now });
      return back('/atelier/echeances', r.ok ? { ok: 'Échéance ajoutée.' } : { err: r.error });
    }
    if (path === '/atelier/echeances/fait' && post) {
      const g = await form();
      const r = await db(env, 'gestion/deadline/done', { key: g('key'), remove: !!g('supprimer'), now });
      return back('/atelier/echeances', r.ok ? { ok: r.next ? `C’est noté. Prochaine fois : ${dayLabel(r.next, { day: 'numeric', month: 'long', year: 'numeric' })}.` : g('supprimer') ? 'Échéance supprimée.' : 'C’est noté.' } : { err: r.error });
    }
    if (path === '/atelier/echeances/alertes' && post) {
      const g = await form();
      await db(env, 'gestion/settings', { set: { alerts: !!g('alerts'), brief: !!g('brief') } });
      return back('/atelier/echeances', { ok: 'Rappels enregistrés.' });
    }
    // the stock
    if (path === '/atelier/stock' && get) return stockPage(env, url, now);
    if (path === '/atelier/stock' && post) {
      const g = await form();
      const r = await db(env, 'gestion/stock/save', { id: Number(g('id')) || 0, name: g('name'), kind: g('kind'), ref: g('ref'), supplier: g('supplier'), unit: g('unit'), qty: num(g('qty')), low: num(g('low')), cost: num(g('cost')), per_job: num(g('per_job')), now });
      return back('/atelier/stock', r.ok ? { ok: 'Stock enregistré.' } : { err: r.error });
    }
    const sk = path.match(/^\/atelier\/stock\/(\d+)\/(mouvement|supprimer)$/);
    if (sk && post) {
      const id = Number(sk[1]);
      if (sk[2] === 'supprimer') {
        await db(env, 'gestion/stock/delete', { id });
        return back('/atelier/stock', { ok: 'Produit retiré du stock.' });
      }
      const g = await form();
      const qty = Math.abs(num(g('qty') || g('use')));
      const got = g('sens') === 'recu';
      const r = await db(env, 'gestion/stock/move', { id, delta: got ? qty : -qty, paid: got ? amountOf(g('paid')) : 0, now });
      return back('/atelier/stock', r.ok ? { ok: `${r.name} : il reste ${dec(r.qty)} ${r.unit}.${r.spent ? ` ${eur(r.spent)} notés dans les dépenses.` : ''}${r.low ? ' À commander.' : ''}` } : { err: r.error });
    }
    // the clients to contact again
    if (path === '/atelier/relances' && get) return relancesPage(env, url, now);
    if (path === '/atelier/relances/vu' && post) {
      const r = await db(env, 'gestion/touch', { client: Number((await form())('client')), kind: 'fait', now });
      return back('/atelier/relances', r.ok ? { ok: 'Mis de côté pour 90 jours.' } : { err: r.error });
    }
    return null;
  }
  return { route, cockpit, nav, expensesCsv };
}
