/**
 * « Ma société » in the database (booking/store.js, class Atelier): `gestionSchema` at start,
 * `gestionRoute` for the « gestion/… » paths. The sums are in booking/gestion.js, the pages in
 * booking/gestion-page.js.
 *
 *   expenses / expense_files / expense_plans   the money spent, its receipts (photos), the regular
 *                                              ones (rent, insurance…), written by themselves on their day
 *   urssaf        the periods declared (the money received then, what was paid)
 *   deadlines     the workshop's own deadlines (the legal ones are computed, gestion.js)
 *   stock / stock_moves   the films and products: what is left, the alert, the moves
 *   touches       a client contacted again, or put aside (« Clients à recontacter »)
 */
import { bookingRules as R } from '../content/booking.js';
import { zonedToUtc, addDays, utcToZoned } from './schedule.js';
import { START, round2, settingsOf, rateOf, dueOn, periodOf, periodSpan, periodBefore, occurrences, CATS, guessCat, serviceOf, serviceStats, paceOf, forecastOf, gauges, goalPlan, legalDeadlines, nextDate, advice, debtOf, debtPays, splitDebt } from './gestion.js';
import { isTi, isStart, tiOn, tiYear, paymentsOf, flatDues, partOf, goodsOf } from './previsionnel.js';

const DAY = 86400000;
const clip = (s, n) => String(s ?? '').trim().slice(0, n);
const isDay = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) && !Number.isNaN(Date.parse(`${s}T12:00:00Z`));
const HOWS = ['carte', 'virement', 'prelevement', 'especes', 'cheque', 'stripe', 'autre'];
const EVERY = ['mois', 'trimestre', 'an'];
const day = (now) => utcToZoned(now, R.timeZone).date;
const startOf = (date) => zonedToUtc(date, '00:00', R.timeZone);
const list = (s) => {
  try {
    const v = JSON.parse(s || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
};

export function gestionSchema(x) {
  x("CREATE TABLE IF NOT EXISTS expenses (id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, amount REAL NOT NULL DEFAULT 0, label TEXT NOT NULL DEFAULT '', supplier TEXT NOT NULL DEFAULT '', cat TEXT NOT NULL DEFAULT 'divers', how TEXT NOT NULL DEFAULT 'carte', note TEXT NOT NULL DEFAULT '', plan INTEGER NOT NULL DEFAULT 0, ref TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL, updated INTEGER NOT NULL DEFAULT 0)");
  x('CREATE INDEX IF NOT EXISTS expenses_date ON expenses (date)');
  x("CREATE TABLE IF NOT EXISTS expense_files (id INTEGER PRIMARY KEY AUTOINCREMENT, expense_id INTEGER NOT NULL, name TEXT NOT NULL DEFAULT '', type TEXT NOT NULL DEFAULT '', size INTEGER NOT NULL DEFAULT 0, data BLOB, at INTEGER NOT NULL)");
  x('CREATE INDEX IF NOT EXISTS expense_files_expense ON expense_files (expense_id)');
  x("CREATE TABLE IF NOT EXISTS expense_plans (id INTEGER PRIMARY KEY AUTOINCREMENT, label TEXT NOT NULL DEFAULT '', supplier TEXT NOT NULL DEFAULT '', cat TEXT NOT NULL DEFAULT 'divers', amount REAL NOT NULL DEFAULT 0, how TEXT NOT NULL DEFAULT 'prelevement', every TEXT NOT NULL DEFAULT 'mois', starts TEXT NOT NULL, ends TEXT NOT NULL DEFAULT '', last TEXT NOT NULL DEFAULT '', active INTEGER NOT NULL DEFAULT 1, created INTEGER NOT NULL)");
  x("CREATE TABLE IF NOT EXISTS urssaf (period TEXT PRIMARY KEY, ca REAL NOT NULL DEFAULT 0, amount REAL NOT NULL DEFAULT 0, at INTEGER NOT NULL)");
  x("CREATE TABLE IF NOT EXISTS deadlines (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL DEFAULT '', date TEXT NOT NULL, every TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL)");
  x("CREATE TABLE IF NOT EXISTS stock (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL DEFAULT '', kind TEXT NOT NULL DEFAULT 'films', ref TEXT NOT NULL DEFAULT '', supplier TEXT NOT NULL DEFAULT '', unit TEXT NOT NULL DEFAULT 'm', qty REAL NOT NULL DEFAULT 0, low REAL NOT NULL DEFAULT 0, cost REAL NOT NULL DEFAULT 0, per_job REAL NOT NULL DEFAULT 0, note TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL, updated INTEGER NOT NULL DEFAULT 0)");
  x("CREATE TABLE IF NOT EXISTS stock_moves (id INTEGER PRIMARY KEY AUTOINCREMENT, stock_id INTEGER NOT NULL, delta REAL NOT NULL DEFAULT 0, why TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL)");
  x('CREATE INDEX IF NOT EXISTS stock_moves_stock ON stock_moves (stock_id, at)');
  x("CREATE TABLE IF NOT EXISTS touches (id INTEGER PRIMARY KEY AUTOINCREMENT, client_id INTEGER NOT NULL, kind TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL)");
  x('CREATE INDEX IF NOT EXISTS touches_client ON touches (client_id, at)');
}

const cfg = (s) => settingsOf(s.setting('gestion', null));
/** the expenses of a whole year: the regular ones, the others at the pace of the last 90 days */
function spentYearOf(s, today) {
  const fixedYear = round2(s.all('SELECT amount, every FROM expense_plans WHERE active = 1').reduce((a, p) => a + p.amount * ({ mois: 12, trimestre: 4, an: 1 }[p.every] || 12), 0));
  const loose = s.one("SELECT COALESCE(SUM(amount), 0) AS n, MIN(date) AS d FROM expenses WHERE plan = 0 AND cat <> 'outils' AND date > ? AND date <= ?", addDays(today, -90), today);
  const days = loose.d ? Math.max(30, Math.round((Date.parse(`${today}T12:00:00Z`) - Date.parse(`${loose.d}T12:00:00Z`)) / DAY) + 1) : 90;
  return { fixedYear, spentYear: round2(fixedYear + (loose.n / days) * 365) };
}
/** taxed on the real profit, the flat-rate ceiling no longer counts (the VAT's always do) */
const ceilings = (st, year, list) => (isTi(st, year) && st.tiBase === 'reel' ? list.filter((g) => g.key !== 'micro') : list);
/** received outside the app in a year, what is typed since the change of regime included */
const outsideOf = (st, y) => Math.max(Number(st.outside[y]) || 0, Number(st.ti[y]?.outside) || 0);
const spentIn = (s, from, to) => round2(s.one('SELECT COALESCE(SUM(amount), 0) AS n FROM expenses WHERE date >= ? AND date < ?', from, to).n);
const yearRows = (s, y, now) => allRows(s, `${y}-01-01`, `${Number(y) + 1}-01-01`, now);
/** the workshop's income of a year in the self-employed regime, since the change: { ca, out } */
function tiIncome(s, st, y, now) {
  const from = isStart(st, y) ? st.tiFrom : `${y}-01-01`;
  const end = `${Number(y) + 1}-01-01`;
  return { own: between(yearRows(s, y, now), from, end), ca: round2(between(yearRows(s, y, now), from, end) + (isStart(st, y) ? Number(st.ti[y]?.outside) || 0 : outsideOf(st, y))), out: spentIn(s, from, end) };
}
/**
 * The year of the change: micro-social until the day before, then what the Urssaf asks for (the
 * flat amount of a beginning, or the one written by the workshop). `start`: since when, received
 * since, the amount to pay; `real`: what the year is worth on the income received so far, known only
 * when nothing is missing (`sure`): the app was not there on the day of the change.
 */
function startPlan(s, st, year, now) {
  const from = st.tiFrom;
  const rows = yearRows(s, year, now);
  const { own, ca, out } = tiIncome(s, st, year, now);
  const before = round2(between(rows, `${year}-01-01`, from));
  const flat = flatDues(year, partOf(st, year));
  const o = st.owed[year] || {};
  const amount = Number(o.amount) > 0 ? round2(o.amount) : flat.total;
  const seen = allRows(s, `${Number(year) - 1}-01-01`, `${Number(year) + 1}-01-01`, now).map((r) => r.at);
  const known = seen.length ? day(Math.min(...seen)) : day(now);
  const typed = st.ti[year]?.outside;
  const sure = (typed !== undefined && typed !== null) || known <= addDays(from, 7);
  const real = tiYear(st, year, { ca, out, sarl: st.ti[year]?.sarl, goods: goodsOf(st, year) }).total;
  const micro = dueOn(before, st).total;
  const all = round2(own + before + outsideOf(st, year));
  const dues = round2(micro + amount);
  const rate = ca > 0 ? round2((amount / ca) * 100) : 0;
  return {
    year: String(year), ca: all, caFrom: 'reel', out: spentIn(s, `${year}-01-01`, `${Number(year) + 1}-01-01`), outFrom: 'reel', dues, rate,
    ti: { own: flat.base, sarl: 0, base: flat.base, share: 1, lines: amount === flat.total ? flat.lines : [], total: amount, cfp: flat.cfp, mine: amount, rate },
    payments: debtPays(o).map((p) => ({ ...p, called: true, owed: true })),
    start: { from, ca, own, before, micro, amount, noted: Number(o.amount) > 0, by: o.by || '', paid: o.paid || '', debt: debtOf(o, day(now)), known, sure, real, gap: round2(real - amount) },
  };
}
/** what a year is planned with (its goal, else the pace; the expenses typed, else the usual ones)
 *  and the contributions it makes: { ca, caFrom, out, outFrom, ti: null in the micro-social regime } */
function planOf(s, st, year, now, over = {}) {
  if (isStart(st, year)) return startPlan(s, st, year, now);
  const today = day(now);
  const v = st.ti[year] || {};
  const goal = Number(over.ca ?? st.goals[year]) || 0;
  const ca = goal || Math.round((paceOf(allRows(s, addDays(today, -200), addDays(today, 1), now), now) * 365) / 100) * 100;
  const typed = v.out !== undefined && v.out !== null;
  const out = typed ? Number(v.out) || 0 : Math.round(spentYearOf(s, today).spentYear);
  const goods = over.goods ?? goodsOf(st, year);
  const ti = isTi(st, year) ? tiYear(st, year, { ca, out, sarl: v.sarl, goods }) : null;
  let first = 0;
  if (ti && isStart(st, Number(year) - 1)) {
    // (the second year: the flat base of a beginning until the return of the spring)
    const flat = flatDues(year);
    first = flat.total - flat.cfp;
  } else if (ti) {
    // (then the income of the year before last, brought to a whole year)
    const old = String(Number(year) - 2);
    const was = tiIncome(s, st, old, now);
    const part = partOf(st, old);
    if (was.ca > 0) {
      const y = tiYear(st, year, { ca: was.ca / part, out: was.out / part, sarl: st.ti[old]?.sarl, goods: goodsOf(st, old) });
      first = y.total - y.cfp;
    }
  }
  return { year: String(year), ca, caFrom: goal ? 'objectif' : 'rythme', out, outFrom: typed ? 'saisi' : 'rythme', goods, ti, rate: ti ? ti.rate : rateOf(st), payments: ti ? paymentsOf(st, year, ti, first) : [], second: !!ti && isStart(st, Number(year) - 1), start: null };
}
/** what is to put aside on what a month received; the year of the change is cut at its day */
function duesOf(st, plan, rows, key, ca) {
  if (!plan.ti) return dueOn(ca, st).total;
  if (!plan.start) return Math.round((Math.max(0, ca) * plan.rate) / 100);
  const from = plan.start.from;
  const after = `${key}-01` >= from ? ca : key < from.slice(0, 7) ? 0 : between(rows, from, `${addDays(`${key}-01`, 32).slice(0, 7)}-01`);
  return dueOn(ca - after, st).total + Math.round((Math.max(0, after) * plan.rate) / 100);
}
/** the year going on against its plan: what the contributions become at the present pace */
function driftOf(s, plan, { received, forecast, spent, daysLeft }, st, now) {
  if (!plan.ti || plan.start || plan.year !== day(now).slice(0, 4)) return null;
  const out = Math.round(spent + (spentYearOf(s, day(now)).spentYear * daysLeft) / 365);
  const real = tiYear(st, plan.year, { ca: forecast, out, sarl: st.ti[plan.year]?.sarl, goods: plan.goods });
  const asked = round2(plan.payments.reduce((a, p) => a + p.amount, 0));
  return { ca: forecast, received, out, total: real.total, asked, paid: round2(plan.payments.filter((p) => p.date <= day(now)).reduce((a, p) => a + p.amount, 0)), gap: round2(real.total - asked) };
}
/** the amount of the year of the change still to pay, and where it stands: { year, ...debtOf } or null */
function owedOf(st, now) {
  for (const [year, o] of Object.entries(st.owed)) {
    const d = isStart(st, year) ? debtOf(o, day(now)) : null;
    if (d?.left > 0) return { year, ...d };
  }
  return null;
}
/**
 * What happens to that amount: a delay asked for (`ask`), refused or its plan taken away (`drop`),
 * granted (`plan`: total, n, first), its payments corrected (`edit`: rows), one of them paid or not
 * (`tick`: i, undo), everything paid (`pay`), or to pay again (`unpay`).
 */
function debtDo(s, b, now) {
  const st = cfg(s);
  const year = String(b.year || '');
  const was = st.owed[year];
  const today = day(now);
  if (!(was?.amount > 0)) return { ok: false, error: 'Notez d’abord le montant demandé par l’URSSAF.' };
  const keep = (o) => {
    s.set('gestion', { ...st, owed: { ...st.owed, [year]: o } });
    return { ok: true, debt: debtOf(o, today) };
  };
  const plan = was.plan || [];
  const okPay = (p) => isDay(p.date) && p.amount > 0 && p.amount <= 200000;
  if (b.do === 'ask') return keep({ ...was, asked: isDay(b.date) && b.date <= today ? b.date : today });
  if (b.do === 'drop') return keep(plan.length ? { ...was, plan: [], asked: was.asked || today } : { ...was, asked: '' });
  if (b.do === 'pay') return keep({ ...was, paid: today });
  if (b.do === 'unpay') return keep({ ...was, paid: '', plan: plan.length && plan.every((p) => p.paid) ? plan.map((p, i) => (i === plan.length - 1 ? { ...p, paid: '' } : p)) : plan });
  if (b.do === 'plan') {
    const n = Math.round(Number(b.n) || 0);
    if (!(b.total > 0) || b.total > 200000) return { ok: false, error: 'Indiquez le total accordé (ex. 1500).' };
    if (n < 1 || n > 36) return { ok: false, error: 'Indiquez le nombre de mensualités (de 1 à 36).' };
    if (!isDay(b.first)) return { ok: false, error: 'Indiquez la date de la première mensualité.' };
    return keep({ ...was, paid: '', plan: splitDebt(round2(b.total), n, b.first) });
  }
  if (b.do === 'edit') {
    const rows = (b.rows || []).map((p, i) => ({ date: p.date, amount: round2(p.amount), paid: plan[i]?.paid || '' }));
    if (!plan.length || rows.length !== plan.length || !rows.every(okPay)) return { ok: false, error: 'Chaque mensualité a besoin d’une date et d’un montant.' };
    return keep({ ...was, plan: rows.sort((a, z) => a.date.localeCompare(z.date)) });
  }
  if (b.do === 'tick') {
    const i = Number(b.i) - 1;
    if (!plan[i]) return { ok: false, error: 'Mensualité introuvable.' };
    const next = plan.map((p, k) => (k === i ? { ...p, paid: b.undo ? '' : today } : p));
    return keep({ ...was, plan: next, paid: next.every((p) => p.paid) ? today : '' });
  }
  return { ok: false, error: 'Action inconnue.' };
}
/**
 * Settings handed over once by the server (env.GESTION_SEED, a JSON text: { id, set }), for figures
 * that have no place in the code: written once per `id`, never over an amount already marked paid.
 */
export function seedGestion(s) {
  if (!s.env.GESTION_SEED) return;
  try {
    const { id, set } = JSON.parse(s.env.GESTION_SEED);
    if (!id || !set || s.setting('gestion_seed') === id) return;
    const st = cfg(s);
    const ti = { ...st.ti };
    for (const [y, v] of Object.entries(set.ti || {})) ti[y] = { ...(ti[y] || {}), ...v };
    const owed = { ...st.owed };
    for (const [y, v] of Object.entries(set.owed || {})) if (!owed[y]?.paid) owed[y] = { ...(owed[y] || {}), ...v };
    s.set('gestion', { ...st, ...set, ti, owed });
    s.set('gestion_seed', id);
    console.log('[gestion] réglages remis', id);
  } catch (err) {
    console.error('[gestion] réglages remis', err.message);
  }
}
const catOk = (k) => CATS.some(([x]) => x === k);

/** the regular expenses whose day has come: written in the list (each day once) */
function writePlans(s, now) {
  const today = day(now);
  let n = 0;
  for (const p of s.all('SELECT * FROM expense_plans WHERE active = 1')) {
    const dates = occurrences(p, p.last, today);
    for (const date of dates) {
      s.run('INSERT INTO expenses (date, amount, label, supplier, cat, how, plan, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', date, p.amount, p.label, p.supplier, p.cat, p.how, p.id, now);
      n++;
    }
    if (dates.length) s.run('UPDATE expense_plans SET last = ? WHERE id = ?', dates.at(-1), p.id);
  }
  return n;
}
/** the regular expenses to come between two days (both included) */
function plansAhead(s, from, to) {
  let sum = 0;
  for (const p of s.all('SELECT * FROM expense_plans WHERE active = 1')) sum += occurrences(p, addDays(from, -1) > (p.last || '') ? addDays(from, -1) : p.last, to).length * p.amount;
  return round2(sum);
}

/** what is received (the book of receipts) and spent, month by month */
function yearData(s, year, rows) {
  const keys = Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, '0')}`);
  const bounds = [...keys.map((k) => startOf(`${k}-01`)), startOf(`${Number(year) + 1}-01-01`)];
  const months = keys.map((key) => ({ key, ca: 0, n: 0, out: 0, booked: 0 }));
  for (const r of rows) {
    if (r.at < bounds[0] || r.at >= bounds[12]) continue;
    const i = bounds.findIndex((t, k) => r.at >= t && r.at < bounds[k + 1]);
    months[i].ca = round2(months[i].ca + r.amount);
    months[i].n++;
  }
  const byCat = {};
  for (const e of s.all('SELECT substr(date, 1, 7) AS m, cat, SUM(amount) AS sum FROM expenses WHERE substr(date, 1, 4) = ? GROUP BY m, cat', String(year))) {
    const x = months.find((k) => k.key === e.m);
    if (x) x.out = round2(x.out + e.sum);
    byCat[e.cat] = round2((byCat[e.cat] || 0) + e.sum);
  }
  return { year: String(year), months, byCat, ca: round2(months.reduce((a, m) => a + m.ca, 0)), out: round2(months.reduce((a, m) => a + m.out, 0)) };
}

const allRows = (s, from, to, now) => s.route('recettes', { from: startOf(from), to: startOf(to) }, now).rows;
const between = (rows, from, to) => {
  const [a, z] = [startOf(from), startOf(to)];
  return round2(rows.filter((r) => r.at >= a && r.at < z).reduce((t, r) => t + r.amount, 0));
};

/** the periods to declare: the last ones, what was received, what is due, whether it is done */
function periods(s, st, rows, now, n = 6) {
  const done = Object.fromEntries(s.all('SELECT * FROM urssaf').map((r) => [r.period, r]));
  const today = day(now);
  const first = rows.length ? day(Math.min(...rows.map((r) => r.at))) : today;
  const out = [];
  let key = periodOf(today, st.freq);
  for (let i = 0; i < n; i++, key = periodBefore(key)) {
    const p = periodSpan(key);
    if (tiOn(st, p.from)) continue;
    // (the period of the change stops the day before)
    if (tiOn(st, addDays(p.to, -1))) p.to = st.tiFrom;
    if (out.length > 1 && p.to <= first) break;
    const ca = between(rows, p.from, p.to);
    const d = done[key];
    out.push({ ...p, ca, due2: dueOn(ca, st), open: p.to > today, done: d ? { ca: d.ca, amount: d.amount, at: d.at } : null, late: !d && p.due < today && p.due >= START, before: !d && p.due < START });
  }
  return out;
}
function deadlinesOf(s, st, now) {
  const today = day(now);
  const done = Object.fromEntries(s.all('SELECT period FROM urssaf').map((r) => [r.period, true]));
  const own = s.all('SELECT * FROM deadlines ORDER BY date').map((d) => ({ key: `d${d.id}`, id: d.id, date: d.date, title: d.title, note: d.note, every: d.every, href: '', kind: 'perso' }));
  const years = [today.slice(0, 4), String(Number(today.slice(0, 4)) + 1)].filter((y) => isTi(st, y));
  return [...own, ...legalDeadlines(today, st, done, years.flatMap((y) => planOf(s, st, y, now).payments))].map((d) => ({ ...d, days: Math.round((Date.parse(`${d.date}T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) / DAY) })).sort((a, z) => a.date.localeCompare(z.date));
}
const lowStock = (s) => s.all('SELECT id, name, qty, low, unit FROM stock WHERE low > 0 AND qty <= low ORDER BY qty / low, name');

/** the appointments passed with something left to pay */
function unpaidOf(s, today) {
  const rows = s.all("SELECT b.session, b.date, b.total, b.paid, b.vehicle, c.first, c.last, c.company FROM bookings b LEFT JOIN clients c ON c.id = b.client_id WHERE b.live = 1 AND b.cancelled = 0 AND b.date < ? AND b.total - b.paid > 0.01 ORDER BY b.date DESC", today);
  return { n: rows.length, total: round2(rows.reduce((a, r) => a + r.total - r.paid, 0)), rows: rows.slice(0, 30) };
}
/** the quotes sent, not settled: how many, how much; the share won of those settled in 180 days */
function quotesOf(s, now) {
  const wait = s.one("SELECT COUNT(*) AS n, COALESCE(SUM(amount), 0) AS amount FROM requests WHERE status IN ('envoye', 'reponse', 'lien') AND amount > 0");
  const by = Object.fromEntries(s.all("SELECT status, COUNT(*) AS n FROM requests WHERE status IN ('valide', 'sans_suite') AND status_at > ? GROUP BY status", now - 180 * DAY).map((r) => [r.status, r.n]));
  const all = (by.valide || 0) + (by.sans_suite || 0);
  return { n: wait.n, amount: round2(wait.amount), rate: all >= 5 ? Math.round(((by.valide || 0) / all) * 100) : 0 };
}

/**
 * The clients to contact again: already come, nothing booked, not unsubscribed, not contacted for
 * 90 days. `kind`: feux (window tint done, never the lights), vitres (the reverse), an (about a
 * year ago), revoir (not seen for six months), devis (a quote left without an answer).
 */
export function relancesOf(s, now) {
  const today = day(now);
  const skip = new Set(s.all('SELECT DISTINCT client_id FROM touches WHERE at > ?', now - 90 * DAY).map((r) => r.client_id));
  const coming = new Set(s.all('SELECT DISTINCT client_id FROM bookings WHERE live = 1 AND cancelled = 0 AND date >= ?', today).map((r) => r.client_id));
  // (those who asked for no offer, by their card or by the same address on another one)
  const off = new Set(s.all("SELECT DISTINCT lower(trim(email)) AS e FROM clients WHERE news_off > 0 AND trim(email) <> ''").map((r) => r.e));
  const no = (c) => off.has(String(c.email || '').trim().toLowerCase());
  const by = new Map();
  for (const b of s.all("SELECT b.client_id, b.date, b.items, b.total, b.vehicle, c.first, c.last, c.email, c.phone, c.vehicles, c.company, c.ctype FROM bookings b JOIN clients c ON c.id = b.client_id WHERE b.live = 1 AND b.cancelled = 0 AND b.date < ? AND c.news_off = 0 AND c.camp_off = 0 ORDER BY b.date", today)) {
    if (no(b) || skip.has(b.client_id) || coming.has(b.client_id) || (!b.email && !b.phone)) continue;
    const x = by.get(b.client_id) || { id: b.client_id, first: b.first, last: b.last, email: b.email, phone: b.phone, company: b.company, pro: b.ctype === 'pro', n: 0, spent: 0, did: new Set() };
    x.n++;
    x.spent = round2(x.spent + b.total);
    x.date = b.date;
    x.vehicle = b.vehicle || b.vehicles;
    for (const i of list(b.items)) x.did.add(serviceOf(`${i.label || ''} ${i.detail || ''}`));
    by.set(b.client_id, x);
  }
  const rows = [];
  for (const x of by.values()) {
    const days = Math.round((Date.parse(`${today}T12:00:00Z`) - Date.parse(`${x.date}T12:00:00Z`)) / DAY);
    const kind = days >= 335 && days <= 420 ? 'an' : days >= 180 ? 'revoir' : days >= 14 && x.did.has('vitres') && !x.did.has('feux') ? 'feux' : days >= 14 && (x.did.has('feux') || x.did.has('phares')) && !x.did.has('vitres') ? 'vitres' : '';
    if (kind) rows.push({ ...x, did: [...x.did], days, kind });
  }
  for (const q of s.all("SELECT r.id AS quote, r.client_id AS id, r.amount, r.vehicle, r.services, r.status_at, c.first, c.last, c.email, c.phone, c.company, c.ctype FROM requests r JOIN clients c ON c.id = r.client_id WHERE r.status = 'sans_suite' AND r.amount > 0 AND r.status_at BETWEEN ? AND ? AND c.news_off = 0 AND c.camp_off = 0 ORDER BY r.amount DESC", now - 180 * DAY, now - 14 * DAY)) {
    if (no(q) || skip.has(q.id) || coming.has(q.id) || by.has(q.id) || rows.some((x) => x.id === q.id)) continue;
    rows.push({ id: q.id, quote: q.quote, first: q.first, last: q.last, email: q.email, phone: q.phone, company: q.company, pro: q.ctype === 'pro', vehicle: q.vehicle, services: q.services, date: day(q.status_at), days: Math.round((now - q.status_at) / DAY), kind: 'devis', value: round2(q.amount), did: [], n: 0, spent: 0 });
  }
  rows.sort((a, z) => (z.value || 0) - (a.value || 0) || a.days - z.days);
  return { rows, n: rows.length };
}

/** everything « Ma société » shows, in one reading */
function overview(s, b, now) {
  writePlans(s, now);
  const st = cfg(s);
  const today = day(now);
  const thisYear = today.slice(0, 4);
  const year = /^20\d{2}$/.test(String(b.year || '')) ? String(b.year) : thisYear;
  const first = String(Math.min(Number(year), Number(thisYear)) - 1);
  const rows = allRows(s, `${first}-01-01`, `${Number(thisYear) + 1}-01-01`, now);
  const mine = planOf(s, st, year, now);
  const rate = mine.rate;
  const data = yearData(s, year, rows);
  for (const m of data.months) m.dues = duesOf(st, mine, rows, m.key, m.ca);
  const before = yearData(s, String(Number(year) - 1), rows);
  const outside = outsideOf(st, year);
  // what is already booked in the year, still to receive (by the month of the appointment)
  for (const r of s.all('SELECT substr(date, 1, 7) AS m, SUM(total - paid) AS due FROM bookings WHERE live = 1 AND cancelled = 0 AND date >= ? AND substr(date, 1, 4) = ? AND total > paid GROUP BY m', today, year)) {
    const x = data.months.find((k) => k.key === r.m);
    if (x) x.booked = round2(r.due);
  }
  const booked = round2(data.months.reduce((a, m) => a + m.booked, 0));
  const pace = paceOf(rows, now);
  const daysLeft = year === thisYear ? Math.round((Date.parse(`${thisYear}-12-31T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) / DAY) : Number(year) > Number(thisYear) ? 365 : 0;
  const received = round2(data.ca + outside);
  const forecast = forecastOf({ received, booked, pace, daysLeft });
  const month = today.slice(0, 7);
  const cur = data.months.find((m) => m.key === month) || null;
  // the month before, up to the same day: is it better?
  const prevMonth = addDays(`${month}-01`, -1).slice(0, 7);
  const sameDay = addDays(`${prevMonth}-01`, Math.min(Number(today.slice(8)), Number(addDays(`${month}-01`, -1).slice(8))));
  const prevSoFar = between(rows, `${prevMonth}-01`, sameDay);
  const ago = addDays(today, -365);
  const past = s.all('SELECT items, total, minutes FROM bookings WHERE live = 1 AND cancelled = 0 AND date > ? AND date <= ? AND total > 0', ago, today).map((x) => ({ ...x, items: list(x.items) }));
  const services = serviceStats(past);
  const basket = past.length ? round2(past.reduce((a, x) => a + x.total, 0) / past.length) : 0;
  const unpaid = unpaidOf(s, today);
  const quotes = quotesOf(s, now);
  const relances = relancesOf(s, now);
  // the regular expenses of a whole year, and the average of the others (the last 90 days)
  const { fixedYear, spentYear } = spentYearOf(s, today);
  const goal = Number(st.goals[year]) || 0;
  const plan = goalPlan({ goal, basket, weeks: st.weeks, rate, fixed: mine.out });
  // (from November on, the goal to set is the next year's)
  const goalYear = year === thisYear && Number(today.slice(5, 7)) >= 11 ? String(Number(year) + 1) : year;
  const ahead = planOf(s, st, goalYear, now);
  const planned = { ...goalPlan({ goal: Number(st.goals[goalYear]) || 0, basket, weeks: st.weeks, rate: ahead.rate, fixed: ahead.out }), rate: ahead.rate, ti: !!ahead.ti };
  const drift = driftOf(s, mine, { received, forecast, spent: data.out, daysLeft }, st, now);
  const gs = ceilings(st, year, gauges(year, received, forecast, goodsOf(st, year)));
  const stockLow = lowStock(s);
  const per = periods(s, st, rows, now, 2);
  const out = {
    today, year, thisYear, settings: st, rate, months: data.months, before: before.months.map((m) => ({ key: m.key, ca: m.ca, out: m.out })), byCat: data.byCat,
    ca: data.ca, out: data.out, outside, received, booked, forecast, pace: round2(pace * 30.4), dues: mine.ti ? round2(data.months.reduce((a, m) => a + m.dues, 0)) : dueOn(data.ca, st).total, ti: mine.ti && { total: mine.ti.total, mine: mine.ti.mine, sarl: mine.ti.sarl, next: mine.payments.find((p) => p.date >= today && !p.owed) || null, drift, start: mine.start },
    month: cur ? { ...cur, ahead: plansAhead(s, addDays(today, 1), addDays(`${addDays(`${month}-01`, 32).slice(0, 7)}-01`, -1)), prevSoFar } : null,
    services, basket, jobs: past.length, unpaid, quotes, relances: { n: relances.n }, plan, goalYear, goalPlan: planned, spentYear, fixedYear, gauges: gs, stockLow, periods: per,
    deadlines: deadlinesOf(s, st, now), stock: s.one('SELECT COUNT(*) AS n FROM stock').n, plans: s.one('SELECT COUNT(*) AS n FROM expense_plans WHERE active = 1').n,
  };
  out.advice = advice({ owed: owedOf(st, now), ti: { todo: ahead.ti && !ahead.start && st.ti[goalYear]?.out === undefined ? goalYear : '', gap: drift?.gap || 0 }, year, unpaid, quotes, services, relances, basket, gauges: gs, plan, goalYear: Number(goalYear) >= Number(thisYear) ? goalYear : '', goalPlan: planned, received, forecast, spentMonth: cur ? cur.out : 1, today, stockLow });
  return out;
}

/** an expense written or changed; { ok, id } or { ok: false, error } */
function saveExpense(s, v, now) {
  const amount = round2(v.amount);
  const label = clip(v.label, 120);
  const supplier = clip(v.supplier, 80);
  if (!(Math.abs(amount) > 0) || Math.abs(amount) > 200000) return { ok: false, error: 'Indiquez le montant (ex. 45,90).' };
  if (!label && !supplier) return { ok: false, error: 'Indiquez ce que vous avez payé (ex. rouleau de film).' };
  if (/\burssaf\b/i.test(`${label} ${supplier}`)) return { ok: false, error: 'Les cotisations URSSAF ne se notent pas ici : elles sont déjà comptées dans l’onglet « URSSAF », calculées sur vos encaissements.' };
  const date = isDay(v.date) ? v.date : day(now);
  const cat = catOk(v.cat) ? v.cat : guessCat(label, supplier) || 'divers';
  const how = HOWS.includes(v.how) ? v.how : 'carte';
  const id = Number(v.id) || 0;
  if (id) {
    if (!s.one('SELECT id FROM expenses WHERE id = ?', id)) return { ok: false, error: 'Dépense introuvable.' };
    s.run('UPDATE expenses SET date = ?, amount = ?, label = ?, supplier = ?, cat = ?, how = ?, note = ?, updated = ? WHERE id = ?', date, amount, label || supplier, supplier, cat, how, clip(v.note, 500), now, id);
    return { ok: true, id, date, amount, cat };
  }
  s.run('INSERT INTO expenses (date, amount, label, supplier, cat, how, note, ref, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', date, amount, label || supplier, supplier, cat, how, clip(v.note, 500), clip(v.ref, 60), now);
  return { ok: true, id: s.one('SELECT last_insert_rowid() AS id').id, date, amount, cat };
}

/** a receipt's photo, as it is (store.js handle: « gestion/ticket ») */
export function expenseFile(s, id) {
  const f = s.one('SELECT type, data FROM expense_files WHERE expense_id = ? ORDER BY id DESC LIMIT 1', Number(id) || 0);
  return f?.data ? new Response(f.data, { headers: { 'content-type': f.type || 'image/jpeg' } }) : new Response('not found', { status: 404 });
}

export function gestionRoute(s, path, b, now) {
  switch (path) {
    case 'gestion/overview':
      return overview(s, b, now);
    case 'gestion/settings': {
      if (b.set) {
        const st = cfg(s);
        s.set('gestion', { ...st, ...b.set, goals: { ...st.goals, ...(b.set.goals || {}) }, owed: { ...st.owed, ...(b.set.owed || {}) }, outside: { ...st.outside, ...(b.set.outside || {}) }, ti: { ...st.ti, ...(b.set.ti || {}) }, calls: { ...st.calls, ...(b.set.calls || {}) }, done: { ...st.done, ...(b.set.done || {}) }, told: { ...st.told, ...(b.set.told || {}) } });
      }
      return { settings: cfg(s) };
    }
    // ------------------------------------------------ the expenses
    case 'gestion/expenses': {
      writePlans(s, now);
      const q = clip(b.q, 60).toLowerCase();
      const cat = catOk(b.cat) ? b.cat : '';
      const rows = s.all(
        `SELECT e.*, EXISTS (SELECT 1 FROM expense_files f WHERE f.expense_id = e.id) AS ticket FROM expenses e WHERE e.date BETWEEN ? AND ? ${cat ? 'AND e.cat = ?' : ''} ${q ? "AND lower(e.label || ' ' || e.supplier || ' ' || e.note) LIKE ?" : ''} ORDER BY e.date DESC, e.id DESC LIMIT 2000`,
        ...[isDay(b.from) ? b.from : '2000-01-01', isDay(b.to) ? b.to : '2100-01-01', ...(cat ? [cat] : []), ...(q ? [`%${q}%`] : [])]
      );
      const byCat = {};
      for (const r of rows) byCat[r.cat] = round2((byCat[r.cat] || 0) + r.amount);
      return { rows, byCat, total: round2(rows.reduce((a, r) => a + r.amount, 0)), plans: s.all('SELECT * FROM expense_plans ORDER BY active DESC, amount DESC'), suppliers: s.all("SELECT supplier, COUNT(*) AS n FROM expenses WHERE supplier <> '' GROUP BY lower(supplier) ORDER BY n DESC LIMIT 40").map((r) => r.supplier) };
    }
    case 'gestion/expense':
      return { expense: s.one('SELECT e.*, EXISTS (SELECT 1 FROM expense_files f WHERE f.expense_id = e.id) AS ticket FROM expenses e WHERE e.id = ?', Number(b.id) || 0) };
    case 'gestion/expense/save': {
      // (the same fees twice: once only — the Stripe fees of a month)
      if (b.ref && s.one('SELECT id FROM expenses WHERE ref = ?', clip(b.ref, 60))) return { ok: true, same: true };
      // the same expense twice within a minute (a button touched twice)
      const twin = !b.id && s.one('SELECT id, cat FROM expenses WHERE amount = ? AND label = ? AND created > ?', round2(b.amount), clip(b.label, 120) || clip(b.supplier, 80), now - 20000);
      if (twin) return { ok: true, id: twin.id, cat: twin.cat, amount: round2(b.amount), same: true };
      return saveExpense(s, b, now);
    }
    case 'gestion/expense/delete': {
      const id = Number(b.id) || 0;
      if (!s.one('SELECT id FROM expenses WHERE id = ?', id)) return { ok: false, error: 'Dépense introuvable.' };
      s.run('DELETE FROM expense_files WHERE expense_id = ?', id);
      s.run('DELETE FROM expenses WHERE id = ?', id);
      return { ok: true };
    }
    case 'gestion/expense/file': {
      const type = /^image\/(jpeg|png|webp)$/.test(String(b.type)) ? String(b.type) : '';
      let bytes = null;
      try {
        bytes = Uint8Array.from(atob(String(b.data || '')), (ch) => ch.charCodeAt(0));
      } catch {}
      if (!type || !bytes?.length) return { ok: false, error: 'Photo du ticket illisible.' };
      if (bytes.length > 1.8 * 1024 * 1024) return { ok: false, error: 'Photo du ticket trop lourde (1,8 Mo au plus).' };
      const id = Number(b.id) || 0;
      if (!s.one('SELECT id FROM expenses WHERE id = ?', id)) return { ok: false, error: 'Dépense introuvable.' };
      s.run('DELETE FROM expense_files WHERE expense_id = ?', id);
      s.run('INSERT INTO expense_files (expense_id, name, type, size, data, at) VALUES (?, ?, ?, ?, ?, ?)', id, clip(b.name, 120), type, bytes.length, bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), now);
      return { ok: true };
    }
    // a regular expense: written on its day from `starts` on (the days already passed too)
    case 'gestion/plan/save': {
      const amount = round2(b.amount);
      const label = clip(b.label, 120);
      if (!(amount > 0)) return { ok: false, error: 'Indiquez le montant de la charge.' };
      if (!label) return { ok: false, error: 'Indiquez le nom de la charge (ex. loyer).' };
      if (/\burssaf\b/i.test(label)) return { ok: false, error: 'Les cotisations URSSAF sont déjà comptées dans l’onglet « URSSAF ».' };
      if (!isDay(b.starts)) return { ok: false, error: 'Indiquez la date du prochain prélèvement.' };
      if (b.starts < addDays(day(now), -800)) return { ok: false, error: 'Date trop ancienne : deux ans en arrière au plus.' };
      const every = EVERY.includes(b.every) ? b.every : 'mois';
      const cat = catOk(b.cat) ? b.cat : guessCat(label, b.supplier) || 'divers';
      s.run('INSERT INTO expense_plans (label, supplier, cat, amount, how, every, starts, ends, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', label, clip(b.supplier, 80), cat, amount, HOWS.includes(b.how) ? b.how : 'prelevement', every, b.starts, isDay(b.ends) ? b.ends : '', now);
      return { ok: true, written: writePlans(s, now) };
    }
    case 'gestion/plan/change': {
      const p = s.one('SELECT * FROM expense_plans WHERE id = ?', Number(b.id) || 0);
      if (!p) return { ok: false, error: 'Charge introuvable.' };
      if (b.stop) {
        s.run('UPDATE expense_plans SET active = 0 WHERE id = ?', p.id);
        return { ok: true, stopped: true };
      }
      if (b.restart) {
        // (the days while it was stopped: not written)
        s.run('UPDATE expense_plans SET active = 1, last = ? WHERE id = ?', day(now) > p.last ? day(now) : p.last, p.id);
        return { ok: true };
      }
      if (b.remove) {
        s.run('DELETE FROM expense_plans WHERE id = ?', p.id);
        return { ok: true, removed: true };
      }
      const amount = round2(b.amount);
      if (!(amount > 0)) return { ok: false, error: 'Indiquez le montant de la charge.' };
      s.run('UPDATE expense_plans SET amount = ? WHERE id = ?', amount, p.id);
      return { ok: true };
    }
    // ------------------------------------------------ the URSSAF
    case 'gestion/urssaf': {
      const st = cfg(s);
      const today = day(now);
      const y = today.slice(0, 4);
      const rows = allRows(s, `${Number(y) - 1}-01-01`, `${Number(y) + 1}-01-01`, now);
      const data = yearData(s, y, rows);
      const received = round2(data.ca + outsideOf(st, y));
      const pace = paceOf(rows, now);
      const daysLeft = Math.round((Date.parse(`${y}-12-31T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) / DAY);
      const booked = s.one('SELECT COALESCE(SUM(total - paid), 0) AS n FROM bookings WHERE live = 1 AND cancelled = 0 AND date >= ? AND substr(date, 1, 4) = ? AND total > paid', today, y).n;
      const forecast = forecastOf({ received, booked, pace, daysLeft });
      const plans = [y, String(Number(y) + 1)].filter((k) => isTi(st, k)).map((k) => planOf(s, st, k, now));
      return { today, year: y, settings: st, plan: plans[0] || null, rate: rateOf(st), periods: periods(s, st, rows, now, st.freq === 'trimestre' ? 6 : 13), received, outside: outsideOf(st, y), forecast, owed: owedOf(st, now), gauges: ceilings(st, y, gauges(y, received, forecast, goodsOf(st, y))), unpaid: unpaidOf(s, today) };
    }
    // what to put aside on a month's receipts (the backup of the month)
    case 'gestion/dues': {
      const st = cfg(s);
      const year = clip(b.month || b.year, 4);
      const p = planOf(s, st, year, now);
      return { rate: p.rate, dues: duesOf(st, p, yearRows(s, year, now), clip(b.month, 7) || `${year}-12`, Number(b.ca) || 0) };
    }
    // the forecast of a year: its figures, the contributions, the payments, month by month
    case 'gestion/previsionnel': {
      const st = cfg(s);
      const today = day(now);
      const y0 = today.slice(0, 4);
      const year = /^20\d{2}$/.test(String(b.year || '')) ? String(b.year) : Number(today.slice(5, 7)) >= 11 ? String(Number(y0) + 1) : y0;
      const plan = planOf(s, st, year, now);
      const rows = allRows(s, `${Number(year) - 1}-01-01`, `${Number(year) + 1}-01-01`, now);
      const data = yearData(s, year, rows);
      const before = yearData(s, String(Number(year) - 1), rows);
      // (the shape of the year before when it is known, else twelve equal months)
      const known = before.months.filter((m) => m.ca > 0).length >= 10 && before.ca > 0;
      const share = plan.ti ? plan.ti.share : 1;
      // (what is left to pay of the year of the change, when its payments fall in this one)
      const arrears = Object.entries(st.owed).filter(([y, x]) => y !== year && isStart(st, y) && x?.plan?.length).flatMap(([y, x]) => debtPays(x).filter((p) => p.date.startsWith(year)).map((p) => ({ ...p, year: y })));
      let sum = 0;
      const months = data.months.map((m, i) => {
        // (the year of the change is told as it was, never spread)
        const past = m.key < today.slice(0, 7) || !!plan.start;
        const ca = past ? m.ca : Math.round(plan.ca * (known ? Math.max(0, before.months[i].ca) / before.months.reduce((a, x) => a + Math.max(0, x.ca), 0) : 1 / 12));
        const out = past ? m.out : Math.round(plan.out / 12);
        const dues = (plan.start && m.key <= plan.start.from.slice(0, 7) ? duesOf(st, { ...plan, rate: 0 }, rows, m.key, m.ca) : 0) + (plan.ti ? Math.round(plan.payments.filter((p) => p.date.startsWith(m.key)).reduce((a, p) => a + p.amount, 0) * share) : dueOn(ca, st).total) + round2(arrears.filter((p) => p.date.startsWith(m.key)).reduce((a, p) => a + p.amount, 0));
        const rest = round2(ca - out - dues);
        sum = round2(sum + rest);
        return { key: m.key, past, ca, out, dues, rest, sum };
      });
      const daysLeft = Math.round((Date.parse(`${y0}-12-31T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) / DAY);
      const received = round2(data.ca + outsideOf(st, year));
      const booked = s.one('SELECT COALESCE(SUM(total - paid), 0) AS n FROM bookings WHERE live = 1 AND cancelled = 0 AND date >= ? AND substr(date, 1, 4) = ? AND total > paid', today, year).n;
      const forecast = forecastOf({ received, booked, pace: paceOf(rows, now), daysLeft });
      // the same year, one fifth less or more
      const cases = plan.start ? [] : [0.8, 1, 1.2].map((k) => {
        const p = planOf(s, st, year, now, { ca: Math.round(plan.ca * k) });
        const dues = p.ti ? p.ti.mine : dueOn(p.ca, st).total;
        return { k, ca: p.ca, dues, total: p.ti ? p.ti.total : dues, rest: round2(p.ca - p.out - dues) };
      });
      const last = round2(before.ca + outsideOf(st, String(Number(year) - 1)));
      // (the year of the change, seen from the next one; the same turnover without any goods sold)
      const was = plan.second ? planOf(s, st, String(Number(year) - 1), now).start : null;
      const services = plan.ti && plan.goods > 0 && st.tiBase !== 'reel' ? planOf(s, st, year, now, { goods: 0 }).ti.total : 0;
      return { today, year, thisYear: y0, last, was, services, owed: owedOf(st, now), arrears, settings: st, plan, dues: plan.start ? plan.dues : plan.ti ? plan.ti.mine : dueOn(plan.ca, st).total, months, shaped: known, cases, drift: driftOf(s, plan, { received, forecast, spent: data.out, daysLeft }, st, now) };
    }
    case 'gestion/urssaf/done': {
      const key = /^\d{4}-(\d{2}|T[1-4])$/.test(String(b.period)) ? String(b.period) : '';
      if (!key) return { ok: false, error: 'Période inconnue.' };
      if (b.undo) {
        s.run('DELETE FROM urssaf WHERE period = ?', key);
        return { ok: true };
      }
      if (periodSpan(key).to > day(now)) return { ok: false, error: 'Cette période n’est pas terminée : attendez son dernier jour pour déclarer.' };
      s.run('INSERT OR REPLACE INTO urssaf (period, ca, amount, at) VALUES (?, ?, ?, ?)', key, round2(b.ca), round2(b.amount), now);
      return { ok: true };
    }
    case 'gestion/debt':
      return debtDo(s, b, now);
    // ------------------------------------------------ the deadlines
    case 'gestion/deadlines':
      return { today: day(now), rows: deadlinesOf(s, cfg(s), now), settings: cfg(s) };
    case 'gestion/deadline/save': {
      const title = clip(b.title, 120);
      if (!title) return { ok: false, error: 'Indiquez l’échéance (ex. assurance, contrôle technique).' };
      if (!isDay(b.date)) return { ok: false, error: 'Indiquez la date.' };
      s.run('INSERT INTO deadlines (title, date, every, note, created) VALUES (?, ?, ?, ?, ?)', title, b.date, EVERY.includes(b.every) ? b.every : '', clip(b.note, 400), now);
      return { ok: true };
    }
    // done: a yearly one comes back at its next date; a computed one is ticked
    case 'gestion/deadline/done': {
      const key = clip(b.key, 40);
      const own = /^d(\d+)$/.exec(key);
      if (own) {
        const d = s.one('SELECT * FROM deadlines WHERE id = ?', Number(own[1]));
        if (!d) return { ok: false, error: 'Échéance introuvable.' };
        const next = b.remove ? '' : nextDate(d.date, d.every);
        if (next) s.run('UPDATE deadlines SET date = ? WHERE id = ?', next, d.id);
        else s.run('DELETE FROM deadlines WHERE id = ?', d.id);
        return { ok: true, next };
      }
      if (/^cotis-/.test(key)) return { ok: false, error: 'Un prélèvement se suit dans « Prévisionnel ».' };
      if (/^urssaf-/.test(key)) return { ok: false, urssaf: true, error: 'La déclaration se coche dans « URSSAF ».' };
      if (/^delai-/.test(key)) return { ok: false, error: 'Notez la réponse de l’URSSAF dans « Prévisionnel ».' };
      const du = /^(?:du-(\d{4})|mens-(\d{4})-(\d+))$/.exec(key);
      if (du) return debtDo(s, du[1] ? { do: 'pay', year: du[1] } : { do: 'tick', year: du[2], i: du[3] }, now);
      if (!/^[a-z]+-\d{4}$/.test(key)) return { ok: false, error: 'Échéance inconnue.' };
      s.set('gestion', { ...cfg(s), done: { ...cfg(s).done, [key]: now } });
      return { ok: true };
    }
    // ------------------------------------------------ the stock
    case 'gestion/stock':
      return { items: s.all('SELECT * FROM stock ORDER BY (low > 0 AND qty <= low) DESC, kind, name'), moves: s.all('SELECT m.*, k.name, k.unit FROM stock_moves m JOIN stock k ON k.id = m.stock_id ORDER BY m.at DESC, m.id DESC LIMIT 12'), value: round2(s.one('SELECT COALESCE(SUM(qty * cost), 0) AS n FROM stock').n) };
    case 'gestion/stock/save': {
      const name = clip(b.name, 80);
      if (!name) return { ok: false, error: 'Indiquez le nom du produit (ex. film 15 % 3M).' };
      const n = (v) => Math.max(0, Math.min(1e6, Math.round((Number(v) || 0) * 100) / 100));
      const v = [name, ['films', 'produits', 'outils'].includes(b.kind) ? b.kind : 'films', clip(b.ref, 60), clip(b.supplier, 80), clip(b.unit, 12) || 'm', n(b.qty), n(b.low), n(b.cost), n(b.per_job), clip(b.note, 300)];
      const id = Number(b.id) || 0;
      if (id) {
        const old = s.one('SELECT qty FROM stock WHERE id = ?', id);
        if (!old) return { ok: false, error: 'Produit introuvable.' };
        s.run('UPDATE stock SET name = ?, kind = ?, ref = ?, supplier = ?, unit = ?, qty = ?, low = ?, cost = ?, per_job = ?, note = ?, updated = ? WHERE id = ?', ...v, now, id);
        if (Math.abs(old.qty - n(b.qty)) > 0.004) s.run('INSERT INTO stock_moves (stock_id, delta, why, at) VALUES (?, ?, ?, ?)', id, round2(n(b.qty) - old.qty), 'inventaire', now);
        return { ok: true, id };
      }
      s.run('INSERT INTO stock (name, kind, ref, supplier, unit, qty, low, cost, per_job, note, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', ...v, now);
      return { ok: true, id: s.one('SELECT last_insert_rowid() AS id').id };
    }
    // used, or received (its price written in the expenses at the same time)
    case 'gestion/stock/move': {
      const k = s.one('SELECT * FROM stock WHERE id = ?', Number(b.id) || 0);
      const delta = round2(b.delta);
      if (!k) return { ok: false, error: 'Produit introuvable.' };
      if (!delta) return { ok: false, error: 'Indiquez la quantité.' };
      const qty = Math.max(0, round2(k.qty + delta));
      const paid = delta > 0 ? round2(b.paid) : 0;
      s.run('UPDATE stock SET qty = ?, cost = ?, updated = ? WHERE id = ?', qty, paid > 0 ? round2(paid / delta) : k.cost, now, k.id);
      s.run('INSERT INTO stock_moves (stock_id, delta, why, at) VALUES (?, ?, ?, ?)', k.id, round2(qty - k.qty), delta > 0 ? 'reçu' : 'utilisé', now);
      if (paid > 0) saveExpense(s, { amount: paid, label: `${k.name} (${String(delta).replace('.', ',')} ${k.unit})`, supplier: k.supplier, cat: k.kind }, now);
      return { ok: true, qty, name: k.name, unit: k.unit, low: k.low > 0 && qty <= k.low, spent: paid };
    }
    case 'gestion/stock/delete':
      s.run('DELETE FROM stock_moves WHERE stock_id = ?', Number(b.id) || 0);
      s.run('DELETE FROM stock WHERE id = ?', Number(b.id) || 0);
      return { ok: true };
    // ------------------------------------------------ the clients to contact again
    case 'gestion/relances':
      return relancesOf(s, now);
    case 'gestion/touch':
      if (!s.one('SELECT id FROM clients WHERE id = ?', Number(b.client) || 0)) return { ok: false, error: 'Client introuvable.' };
      s.run('INSERT INTO touches (client_id, kind, at) VALUES (?, ?, ?)', Number(b.client), clip(b.kind, 20), now);
      return { ok: true };
    // the search of the space (« / »): expenses and stock
    case 'gestion/find': {
      const q = `%${clip(b.q, 60).toLowerCase()}%`;
      return {
        expenses: s.all("SELECT id, date, amount, label, supplier FROM expenses WHERE lower(label || ' ' || supplier || ' ' || note) LIKE ? ORDER BY date DESC LIMIT 6", q),
        stock: s.all("SELECT id, name, qty, unit, supplier FROM stock WHERE lower(name || ' ' || ref || ' ' || supplier) LIKE ? ORDER BY name LIMIT 6", q),
      };
    }
    // every morning (worker.js): the regular expenses of the day written, what to tell the workshop:
    // a deadline 7 days before and the day before, the stock that has just run low, the day's brief
    case 'gestion/morning': {
      const written = writePlans(s, now);
      const st = cfg(s);
      const today = day(now);
      const say = [];
      const told = {};
      if (st.alerts) {
        for (const d of deadlinesOf(s, st, now)) {
          // (a contribution taken every month: said the day before, nothing more)
          // (an answer awaited: once a week, the day to look at it)
          const late = ['du', 'mens'].includes(d.kind) && d.days < 0; // (still to pay: said again every week)
          const step = late ? `retard${Math.floor(-d.days / 7)}` : ['prelevement', 'mens'].includes(d.kind) ? (d.days === 1 ? 1 : -1) : d.kind === 'delai' ? (d.days === 0 ? 0 : -1) : d.days === 0 ? 0 : d.days === 1 ? 1 : d.days > 1 && d.days <= 7 ? 7 : -1;
          const key = `${d.key}@${d.date}:${step}`;
          if (step < 0 || st.told[key] || (step !== 0 && d.kind === 'gestion')) continue;
          told[key] = now;
          say.push({ title: late ? (d.kind === 'mens' ? 'Mensualité à payer, ou à cocher' : 'Date de paiement dépassée') : step === 0 ? 'À faire aujourd’hui' : step === 1 ? (d.kind === 'prelevement' ? 'Prélèvement demain' : d.kind === 'mens' ? 'Mensualité demain' : 'Échéance demain') : `Échéance dans ${d.days} jours`, body: d.title, url: ['du', 'mens', 'delai'].includes(d.kind) ? d.href : d.kind === 'urssaf' ? '/atelier/urssaf' : d.kind === 'prelevement' ? '/atelier/previsionnel' : '/atelier/echeances', tag: `echeance-${d.key}` });
        }
        for (const k of lowStock(s)) {
          const key = `stock:${k.id}:${today.slice(0, 7)}`;
          if (st.told[key]) continue;
          told[key] = now;
          say.push({ title: 'Stock bas', body: `${k.name} : il reste ${String(k.qty).replace('.', ',')} ${k.unit}.`, url: '/atelier/stock', tag: `stock-${k.id}` });
        }
      }
      let brief = null;
      if (st.brief && !st.told[`brief:${today}`]) {
        told[`brief:${today}`] = now;
        const cars = s.one('SELECT COUNT(*) AS n, COALESCE(SUM(MAX(0, total - paid)), 0) AS due FROM bookings WHERE live = 1 AND cancelled = 0 AND date = ?', today);
        brief = { cars: cars.n, due: round2(cars.due), quotes: s.one("SELECT COUNT(*) AS n FROM requests WHERE status IN ('nouveau', 'reponse')").n };
      }
      // (the notifications of more than 60 days ago: forgotten)
      if (Object.keys(told).length) s.set('gestion', { ...st, told: { ...Object.fromEntries(Object.entries(st.told).filter(([, t]) => t > now - 60 * DAY)), ...told } });
      return { written, say: say.slice(0, 5), brief };
    }
    default:
      return { error: 'unknown' };
  }
}
