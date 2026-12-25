/**
 * « Dernier jour » (25 December 2026, docs/ATELIER.md): the day a promotion ends, one e-mail ready
 * for each person it can still help — the quotes sent without a booking, the clients who touched the
 * campaign's e-mail without booking — with a button to the calendar, the discount already on it.
 * The workshop reads each one, changes its words, sends it or passes: nothing leaves by itself.
 *
 * In the database (booking/store.js, class Atelier: `s`): `lastDaySchema`, `lastDayRoute`; the pages:
 * booking/dernier-jour-page.js; the e-mail: booking/mail.js lastDayMail.
 *
 * Left out: a client who stopped the offers, one who booked since, a quote with its appointment
 * already set, a quote with the code already written on it (its discount stays after the last day:
 * « dernier jour » would not be true), an address already written to for this promotion.
 */
import { business as B } from '../content/site.js';
import { bookingRules as R } from '../content/booking.js';

const DAY = 86400000;
const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const parisDay = (ms) => new Intl.DateTimeFormat('en-CA', { timeZone: R.timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
const clip = (v, n) => String(v ?? '').trim().slice(0, n);
const siteOf = (env) => String(env.SITE_URL || B.siteUrl).replace(/\/$/, '');
const lower1 = (t) => String(t).replace(/^(\p{Lu})(?=\p{Ll})/u, (c) => c.toLowerCase());

export function lastDaySchema(x) {
  // promo: « NOEL@2026-12-25 » (the same code may come back another year); key: « d12 » (a quote),
  // « c45 » (a client); state: '' (its words changed), envoi, envoye, passe
  x("CREATE TABLE IF NOT EXISTS lastday (promo TEXT NOT NULL, key TEXT NOT NULL, email TEXT NOT NULL DEFAULT '', who TEXT NOT NULL DEFAULT '', state TEXT NOT NULL DEFAULT '', subject TEXT NOT NULL DEFAULT '', body TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (promo, key))");
}

/** « −15 % » or « −20 € » */
export const offText = (p) => (p.percent > 0 ? `−${String(p.percent).replace('.', ',')} %` : `−${String(round2(p.amount)).replace('.', ',')} €`);

/** what a line of a quote is, for a code kept to some services (booking/worker.js quoteLines) */
const kindOf = (label) => (/vitres? teint|pare-brise/i.test(label) ? 'tint' : /feux/i.test(label) ? 'lights' : 'other');

/** the total of a quote with the promotion on it, as its page counts it (booking/worker.js
 *  quoteOffer): the code on the lines it covers, then the quote's own discount. 0: nothing covered */
export function withPromo(pub, promo) {
  const lines = (pub.lines || []).map((l) => ({ kind: kindOf(l.label), price: round2(l.qty * l.unit) }));
  const gross = round2(lines.reduce((a, l) => a + l.price, 0));
  const base = round2(lines.filter((l) => !promo.services.length || promo.services.includes(l.kind)).reduce((a, l) => a + l.price, 0));
  if (!base) return { off: 0, after: round2(pub.total) };
  const off = promo.percent > 0 ? round2((base * promo.percent) / 100) : Math.min(base, round2(promo.amount));
  return { off, after: Math.max(0, round2(gross - off - Math.min(gross - off, round2(pub.discount)))) };
}

/** the public promotion whose last day is today (never the members' one, nor a code used once) */
export function lastDayPromo(s, now) {
  const today = parisDay(now);
  const p = s
    .all('SELECT code, label, percent, amount, services, expires FROM promos WHERE active = 1 AND members = 0 AND max_uses = 0 AND starts <= ? AND expires >= ? AND expires < ? ORDER BY percent DESC, amount DESC', now, now, now + 2 * DAY)
    .find((x) => (x.percent > 0 || x.amount > 0) && parisDay(x.expires) === today);
  return p ? { ...p, services: String(p.services || '').split(',').filter(Boolean), id: `${p.code}@${today}` } : null;
}

/** a price agreed without a quote written (no lines): one line of it, for the code to be counted on
 *  (a code kept to some services: only when it covers all of them) */
const oneLine = (pub, promo) => {
  const names = String(pub.services || '').split(/,\s*/).filter(Boolean);
  const all = !promo.services.length || (names.length > 0 && names.every((n) => promo.services.includes(kindOf(n))));
  const lines = [{ label: names.join(', ') || 'Votre prestation', detail: '', qty: 1, unit: round2(pub.amount), minutes: 0 }];
  return { lines, sums: all && pub.amount > 0 ? withPromo({ lines, discount: 0, total: pub.amount }, { ...promo, services: [] }) : { off: 0, after: 0 } };
};

/**
 * The quote of a « rappel » e-mail on the client's page (GET /api/devis): no lines, no calendar, so
 * the code cannot be typed there. Its price with the discount is given to the page while the
 * promotion runs, and after it for a client who accepted in time. `peek`: the workshop trying the
 * button before sending. { pub: what changes on the page, off, was, after } or null.
 */
export function lastDayOffer(s, pub, now, peek = false) {
  if (!pub?.ok || pub.lines.length || pub.booked) return null;
  const row = s.one("SELECT promo FROM lastday WHERE key = ? AND state IN ('envoye', 'envoi') ORDER BY at DESC LIMIT 1", `d${pub.n}`);
  let promo = null;
  if (row) {
    const [code, day] = row.promo.split('@');
    const p = s.one('SELECT code, percent, amount, services, expires FROM promos WHERE code = ?', code);
    const at = pub.status === 'valide' ? s.one('SELECT status_at FROM requests WHERE id = ?', pub.n)?.status_at || now : now;
    if (p && parisDay(p.expires) === day && at <= p.expires) promo = { ...p, services: String(p.services || '').split(',').filter(Boolean) };
  } else if (peek) promo = lastDayPromo(s, now);
  if (!promo) return null;
  const label = `Code ${promo.code} (${offText(promo)})`;
  const { lines, sums } = oneLine(pub, promo);
  if (!sums.off) return { label, was: round2(pub.amount), after: 0, pub: { services: `${pub.services ? `${pub.services} · ` : ''}${label}` } };
  return { label, was: round2(pub.amount), after: sums.after, pub: { lines, promo: { code: promo.code, label, off: sums.off }, discount: sums.off, total: sums.after, amount: sums.after } };
}

const carOf = (t) => String(t || '').split(' — ')[0].replace(/\s*[([]?(19|20)\d{2}[)\]]?\s*$/, '').trim();

/** everyone the last day may help, each address once; what was sent, passed, left out */
export function lastDayList(s, now) {
  const promo = lastDayPromo(s, now);
  if (!promo) return { promo: null, todo: [], sent: [], passed: [], kept: [] };
  const rows = new Map(s.all('SELECT * FROM lastday WHERE promo = ?', promo.id).map((r) => [r.key, r]));
  // one sent (or being sent): its address is done, whatever quote it was about
  const done = new Set([...rows.values()].filter((r) => ['envoye', 'envoi'].includes(r.state)).map((r) => r.email));
  const seen = new Set();
  const todo = [];
  const passed = [];
  const kept = [];
  const site = siteOf(s.env);
  const code = encodeURIComponent(promo.code);
  const add = (x) => {
    if (seen.has(x.email) || done.has(x.email)) return;
    seen.add(x.email);
    const row = rows.get(x.key);
    (row?.state === 'passe' ? passed : todo).push({ ...x, subject: row?.subject || '', body: row?.body || '' });
  };

  const quotes = s.all(
    `SELECT r.id, r.at, r.status, r.status_at, r.last_at, r.amount, r.services, r.vehicle, r.token, r.viewed_at, r.views,
      c.id AS client, c.first, c.last, c.phone, lower(trim(c.email)) AS mail, c.email,
      (SELECT text FROM messages m WHERE m.request_id = r.id AND m.dir IN ('in', 'out') ORDER BY m.at DESC, m.id DESC LIMIT 1) AS last_text,
      (SELECT dir FROM messages m WHERE m.request_id = r.id AND m.dir IN ('in', 'out') ORDER BY m.at DESC, m.id DESC LIMIT 1) AS last_dir,
      (SELECT MAX(at) FROM messages m WHERE m.request_id = r.id AND m.dir IN ('in', 'out')) AS talk_at,
      (SELECT MIN(at) FROM messages m WHERE m.request_id = r.id AND m.dir = 'out') AS first_out,
      (SELECT MAX(at) FROM messages m WHERE m.request_id = r.id AND m.dir = 'in') AS last_in
     FROM requests r JOIN clients c ON c.id = r.client_id
     WHERE r.status IN ('envoye', 'reponse', 'sans_suite') AND trim(c.email) <> '' AND c.news_off = 0 AND MAX(r.at, r.last_at) > ? AND COALESCE(r.devis, '') NOT LIKE '%"auto":true%'
      AND NOT EXISTS (SELECT 1 FROM bookings b WHERE b.client_id = c.id AND b.live = 1 AND b.created > r.at)
     ORDER BY CASE r.status WHEN 'envoye' THEN 0 WHEN 'reponse' THEN 1 ELSE 2 END, MAX(r.at, r.last_at) DESC LIMIT 200`,
    now - 120 * DAY
  );
  for (const q of quotes) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(q.mail)) continue;
    // closed: only the ones who never answered (one who did has most likely said no), the last
    // words 60 days back at most (an old quote closed by itself this morning is an old quote)
    if (q.status === 'sans_suite' && ((q.first_out && q.last_in > q.first_out) || !q.first_out || now - Math.max(q.at, q.talk_at || 0) > 60 * DAY)) continue;
    const r = q.token ? q : s.ready(s.request(q.id));
    const pub = s.route('quote/public', { n: q.id, t: r.token }, now);
    if (!pub.ok || pub.booked || pub.seul || pub.rdv) continue;
    const who = [q.first, q.last].filter(Boolean).join(' ') || q.email;
    if (pub.promo) {
      kept.push({ id: q.id, who, code: pub.promo.code, total: pub.total });
      continue;
    }
    const link = `${site}/devis/?n=${q.id}&t=${r.token}`;
    const services = String(q.services || '').split(/,\s*/).filter(Boolean);
    const kinds = pub.lines.length ? pub.lines.map((l) => kindOf(l.label)) : services.map(kindOf);
    if (promo.services.length && !kinds.some((k) => promo.services.includes(k))) continue;
    const sums = pub.lines.length ? withPromo(pub, promo) : null;
    // agenda: the quote's own calendar, the code on it; reservation: no price to book from, but the
    // window tints and the lights are booked on the site; rappel: accepted, the date fixed together
    const mode = pub.bookable && sums?.off ? 'agenda' : kinds.length && kinds.every((k) => k !== 'other') ? 'reservation' : 'rappel';
    add({
      key: `d${q.id}`,
      kind: 'devis',
      group: q.status === 'sans_suite' ? 'ferme' : q.last_dir === 'in' ? 'ecrit' : 'attente',
      id: q.id,
      client: q.client,
      first: q.first,
      last: q.last,
      who,
      phone: q.phone,
      email: q.mail,
      car: carOf(pub.vehicle || q.vehicle),
      services: pub.lines.length ? pub.lines.map((l) => lower1(l.label)).join(', ') : services.map(lower1).join(', '),
      number: pub.number,
      total: round2(pub.total),
      after: sums?.off ? sums.after : mode === 'rappel' ? oneLine(pub, promo).sums.after : 0,
      remise: round2(pub.discount),
      asked: q.at,
      lastDir: q.last_dir || '',
      lastText: clip(q.last_text, 400),
      lastAt: q.talk_at || q.at,
      viewed: q.viewed_at || 0,
      mode,
      href: mode === 'agenda' ? `${link}&choix=1&code=${code}` : mode === 'reservation' ? `${site}/reservation/?code=${code}` : `${link}&rappel=1`,
      view: pub.lines.length ? `${link}&code=${code}` : '',
    });
  }

  // the clients who touched a button of the campaign's e-mail with this code, and neither booked
  // nor asked for a quote since
  const clicks = s.all(
    `SELECT x.campaign, x.client_id, x.at, x.clicked, x.clicks, x.gift, k.first, k.last, k.phone, lower(trim(k.email)) AS mail, k.vehicles
     FROM campaign_sends x JOIN campaigns c ON c.id = x.campaign JOIN clients k ON k.id = x.client_id
     WHERE c.code = ? AND x.status = 'envoye' AND x.clicked > 0 AND x.at > ? AND k.news_off = 0 AND k.camp_off = 0 AND trim(k.email) <> ''
      AND NOT EXISTS (SELECT 1 FROM bookings b WHERE b.client_id = k.id AND b.live = 1 AND b.created > x.at)
      AND NOT EXISTS (SELECT 1 FROM requests r WHERE r.client_id = k.id AND r.at > x.at)
     ORDER BY x.clicked DESC LIMIT 100`,
    promo.code,
    now - 60 * DAY
  );
  for (const x of clicks) {
    const g = x.gift ? s.one('SELECT * FROM gifts WHERE code = ? AND live = 1 AND balance > 0.009 AND expires > ?', x.gift, now) : null;
    add({
      key: `c${x.client_id}`,
      kind: 'client',
      group: 'clic',
      id: x.client_id,
      client: x.client_id,
      campaign: x.campaign,
      first: x.first,
      last: x.last,
      who: [x.first, x.last].filter(Boolean).join(' ') || x.mail,
      phone: x.phone,
      email: x.mail,
      car: carOf(String(x.vehicles || '').split(' · ')[0]),
      services: '',
      clicked: x.clicked,
      clicks: x.clicks,
      gift: g ? { ...g, viewUrl: s.publicCard(g, now).viewUrl } : null,
      mode: 'reservation',
      href: `${site}/reservation/?code=${code}${g ? `&cadeau=${encodeURIComponent(g.code)}` : ''}`,
      view: '',
    });
  }
  // (in the order they are read: the quotes waiting, the clients who clicked, those who wrote last, the closed ones)
  const rank = { attente: 0, clic: 1, ecrit: 2, ferme: 3 };
  todo.sort((a, b) => rank[a.group] - rank[b.group]);
  const sent = [...rows.values()].filter((r) => ['envoye', 'envoi'].includes(r.state)).sort((a, b) => b.at - a.at).map((r) => ({ key: r.key, who: r.who, email: r.email, state: r.state, at: r.at }));
  return { promo, todo, passed, sent, kept };
}

/** the words of an e-mail, before the workshop changes them. The price is never in them: the
 *  client discovers it on the quote's page (as in every quote e-mail) */
export function lastDayWords(x, promo, now) {
  const off = offText(promo);
  const xmas = /-12-2[0-6]$/.test(parisDay(now));
  const what = xmas ? 'la remise de Noël' : 'notre remise';
  if (x.kind === 'client') {
    return {
      subject: `{prénom}, dernier jour pour profiter de vos ${off}`,
      body: [
        'Bonjour {prénom},',
        `C’est **aujourd’hui le dernier jour** pour profiter de ${what} : **${off}** ${promo.services.length ? '' : 'sur toutes nos prestations '}avec le code **${promo.code}**, jusqu’à ce soir, 23 h 59.`,
        `Il suffit de réserver avant ce soir ; votre rendez-vous, lui, peut avoir lieu plus tard, même dans plusieurs mois. Avec le bouton « Réserver en ligne », la remise est déjà appliquée${x.gift ? ', et votre carte cadeau aussi' : ''}.`,
      ].join('\n\n'),
    };
  }
  const car = x.car ? `votre ${x.car}` : 'votre véhicule';
  const how = {
    agenda: 'Pour en profiter, il suffit de réserver votre rendez-vous en ligne avant ce soir, 23 h 59. Le bouton ci-dessous ouvre notre agenda avec la remise déjà appliquée : vous choisissez la date qui vous arrange, même dans plusieurs semaines, et l’acompte confirme votre rendez-vous.',
    reservation: 'Pour en profiter, il suffit de réserver votre rendez-vous en ligne avant ce soir, 23 h 59. Le bouton ci-dessous ouvre notre agenda avec la remise déjà appliquée : vous choisissez votre véhicule, la prestation et la date qui vous arrange, même dans plusieurs semaines.',
    rappel: 'Pour en profiter, il suffit de nous donner votre accord avant ce soir, 23 h 59, avec le bouton ci-dessous ou en répondant à cet e-mail. La remise est déjà appliquée. Nous vous appelons ensuite pour fixer ensemble la date qui vous arrange, même dans plusieurs semaines.',
  }[x.mode];
  return {
    subject: `Dernier jour : ${off} sur votre projet${x.car ? ` ${x.car}` : ''}`,
    body: [`Bonjour ${clip(x.first, 60)},`.replace(' ,', ','), `Nous revenons vers vous au sujet de ${car}${x.services ? ` (${x.services})` : ''} : c’est **aujourd’hui le dernier jour** pour profiter de ${what}, **${off}** avec le code **${promo.code}**.`, how].join('\n\n'),
  };
}

const find = (r, key) => r.todo.find((x) => x.key === key) || r.passed.find((x) => x.key === key) || null;
const full = (s, x, promo, now) => {
  const w = lastDayWords(x, promo, now);
  // the key of its link to stop the offers (made once, as for a campaign)
  let token = s.one('SELECT mail_token FROM clients WHERE id = ?', x.client)?.mail_token || '';
  if (!token) {
    token = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
    s.run('UPDATE clients SET mail_token = ? WHERE id = ?', token, x.client);
  }
  const refs = x.kind === 'devis' ? String(s.one('SELECT refs FROM requests WHERE id = ?', x.id)?.refs || '').split(/\s+/).filter(Boolean) : [];
  return { ...x, subject: x.subject || w.subject, body: x.body || w.body, changed: !!(x.subject || x.body), token, refs };
};
const save = (s, promo, x, set, now) => {
  s.run('INSERT INTO lastday (promo, key, email, who, at) VALUES (?, ?, ?, ?, ?) ON CONFLICT (promo, key) DO NOTHING', promo.id, x.key, x.email, x.who, now);
  for (const [k, v] of Object.entries(set)) s.run(`UPDATE lastday SET ${k} = ? WHERE promo = ? AND key = ?`, v, promo.id, x.key);
};

export function lastDayRoute(s, path, b, now) {
  // the end of a sending is noted even if midnight has just passed: found by its promotion's id
  if (path === 'lastday/done') {
    const row = s.one('SELECT * FROM lastday WHERE promo = ? AND key = ?', clip(b.promo, 60), clip(b.key, 20));
    if (!row) return { ok: false };
    if (!b.ok) {
      s.run("UPDATE lastday SET state = '' WHERE promo = ? AND key = ?", row.promo, row.key);
      return { ok: true };
    }
    s.run("UPDATE lastday SET state = 'envoye', at = ? WHERE promo = ? AND key = ?", now, row.promo, row.key);
    const id = Number(row.key.slice(1)) || 0;
    if (row.key[0] === 'd') {
      // (its status stays: a question of the client still waiting for its answer is still « Réponse reçue »)
      s.addMessage(id, { at: now, dir: 'out', via: 'atelier', text: clip(b.text, 10000) });
      s.addMessage(id, { at: now + 1, dir: 'note', text: `Relance « dernier jour » envoyée : ${clip(b.subject, 200)}` });
    } else {
      s.route('client/note', { id, text: `E-mail « ${clip(b.subject, 150)} » envoyé depuis l’atelier (dernier jour).` }, now);
      s.route('gestion/touch', { client: id, kind: 'ecrit' }, now);
    }
    return { ok: true };
  }
  if (path === 'lastday/page') return lastDayOffer(s, s.route('quote/public', { n: b.n, t: b.t }, now), now, b.peek === true) || {};
  const r = lastDayList(s, now);
  switch (path) {
    case 'lastday/list':
      return r;
    // the home page, the notification: how many wait
    case 'lastday/count':
      return r.promo ? { n: r.todo.length, sent: r.sent.length, off: offText(r.promo), code: r.promo.code } : { n: 0 };
    // once, the morning of the last day: the workshop told on its phone
    case 'lastday/ask': {
      if (!r.promo || s.setting('lastday:told', '') === r.promo.id) return { n: 0 };
      s.set('lastday:told', r.promo.id);
      const by = {};
      for (const x of r.todo) by[`${x.group}:${x.mode}`] = (by[`${x.group}:${x.mode}`] || 0) + 1;
      return { n: r.todo.length, kept: r.kept.length, by, off: offText(r.promo), code: r.promo.code };
    }
    case 'lastday/get': {
      if (!r.promo) return { promo: null };
      const x = find(r, clip(b.key, 20));
      const at = r.todo.findIndex((y) => y.key === x?.key);
      const next = r.todo[at + 1] || r.todo.find((y) => y.key !== x?.key) || null;
      return { promo: r.promo, x: x && full(s, x, r.promo, now), at: at + 1, left: r.todo.length, sent: r.sent.length, wasSent: !x && r.sent.some((y) => y.key === clip(b.key, 20)), next: next && { key: next.key, first: next.first, who: next.who } };
    }
    case 'lastday/edit':
    case 'lastday/pass':
    case 'lastday/take': {
      if (!r.promo) return { ok: false, over: true, error: 'La remise est terminée : cet e-mail n’a plus lieu d’être.' };
      const x = find(r, clip(b.key, 20));
      if (!x) return { ok: false, gone: true, error: 'Cette personne n’est plus dans la liste (déjà écrit, ou rendez-vous pris).' };
      if (path === 'lastday/pass') {
        save(s, r.promo, x, { state: b.on === false ? '' : 'passe', at: now }, now);
        return { ok: true };
      }
      const w = lastDayWords(x, r.promo, now);
      const subject = b.subject === undefined ? x.subject || w.subject : String(b.subject).replace(/\s+/g, ' ').trim().slice(0, 150);
      const body = b.body === undefined ? x.body || w.body : String(b.body).replace(/\r\n?/g, '\n').trim().slice(0, 5000);
      if (!subject || !body) return { ok: false, error: 'L’objet et le message ne peuvent pas être vides.' };
      // (only what the workshop changed is kept)
      save(s, r.promo, x, { subject: subject === w.subject ? '' : subject, body: body === w.body ? '' : body }, now);
      if (path === 'lastday/edit') return { ok: true };
      // taken: a second touch, another phone finds it gone
      save(s, r.promo, x, { state: 'envoi', at: now }, now);
      return { ok: true, promo: r.promo, x: full(s, { ...x, subject, body }, r.promo, now) };
    }
  }
  return { ok: false, error: 'Inconnu' };
}
