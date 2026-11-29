// The message of a quote written for the client by Claude (booking/redaction.js): from the request
// and the quote, ready when the quote opens, written again when its figures change, never more
// than one smiley, signed; without the key (or when the call fails) the message from the lines.
// Claude is answered here (api.anthropic.com faked): nothing leaves.
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import worker from '../worker.js';
import { Atelier, db } from '../store.js';
import { installFakes } from './fakes.mjs';
import { fakeDO } from './fake-do.mjs';
import { fakeStats } from './fake-stats.mjs';
import { oneSmiley, finishDraft, DRAFT_MODEL } from '../redaction.js';
import { devisFacts, devisKey, devisGuess } from '../atelier.js';

const SELF = 'https://atelier.solarcar37.fr';
const CAR = 'contact.solarcar37@gmail.com';
const HOME = 'contact.solarhome37@gmail.com';
const PERSO = 'perso@group.calendar.google.com';
const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const env = {
  ALLOWED_ORIGINS: 'https://www.solarcar37.fr',
  CALENDAR_WRITE: CAR,
  CALENDARS_BUSY: `${CAR},${HOME},${PERSO}`,
  GOOGLE_SERVICE_ACCOUNT: JSON.stringify({ client_email: 'booking@x.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }), token_uri: 'https://oauth2.googleapis.com/token' }),
  STRIPE_SECRET_KEY: 'sk_test_x',
  STRIPE_WEBHOOK_SECRET: 'whsec_test',
  RESEND_API_KEY: 're_test',
  NOTIFY_TO: CAR,
  MAIL_FROM: 'SOLAR CAR 37 <reservation@solarcar37.fr>',
  MAIL_CLIENTS: '1',
  SITE_URL: 'https://www.solarcar37.fr',
  ATELIER_SECRET: 'secret-de-test',
  ANTHROPIC_API_KEY: 'sk-ant-test',
  STATS: fakeStats(),
  ATELIER: fakeDO(Atelier, () => env),
};
const { mails } = installFakes({ CAR, HOME, PERSO });

// Claude, faked: each call recorded; `next` answers it (a text, a status, a stop reason)
const calls = [];
let next = null;
const abbyCalls = [];
let abbySiret = '89016276100039';
const SIG = 'Nicolas MALAGA\nSOLAR CAR 37\n06 12 04 57 00';
const base = globalThis.fetch;
globalThis.fetch = async (input, init = {}) => {
  const url = new URL(typeof input === 'string' ? input : input.url);
  // Abby, faked: its account (the company the key opens)
  if (url.host === 'api.app-abby.com') {
    const req = input instanceof Request ? input : new Request(input, init);
    abbyCalls.push({ path: url.pathname, auth: req.headers.get('authorization') });
    if (req.headers.get('authorization') !== 'Bearer abby-cle-de-test-123456789') return new Response(JSON.stringify({ message: 'Unauthorized' }), { status: 401, headers: { 'content-type': 'application/json' } });
    if (url.pathname === '/v2/company/me') return new Response(JSON.stringify({ company: { commercialName: 'SOLAR CAR 37', siret: abbySiret, city: 'Vouvray', isInTestMode: false }, user: { firstname: 'Nicolas', lastname: 'MALAGA' }, eInvoicing: { directoryLineStatus: null, registrationStatus: null, mandatStatus: null } }), { headers: { 'content-type': 'application/json' } });
    return new Response('{}', { status: 404, headers: { 'content-type': 'application/json' } });
  }
  if (url.host !== 'api.anthropic.com') return base(input, init);
  // the model's card (a key checked)
  if (url.pathname.startsWith('/v1/models/')) return new Response(JSON.stringify({ id: url.pathname.split('/').pop(), type: 'model', display_name: 'Claude', created_at: '2026-01-01T00:00:00Z' }), { headers: { 'content-type': 'application/json' } });
  const req = input instanceof Request ? input : new Request(input, init);
  calls.push({ path: url.pathname, headers: Object.fromEntries(req.headers), body: JSON.parse(await req.text()) });
  const n = calls.length;
  const a = typeof next === 'function' ? next(n) : next || {};
  if (a.status) return new Response(JSON.stringify({ type: 'error', error: { type: 'api_error', message: 'boom' } }), { status: a.status, headers: { 'content-type': 'application/json', 'x-should-retry': 'false' } });
  const text = a.text ?? `Bonjour Louis,\n\nRavi de vous retrouver ! 😊 Pour votre Audi A4 break, le forfait complet est à **330 €**. 🚗\n\nNous posons un film nanocéramique Beluga, **garanti à vie**, avec des teintes de 5 % à 70 %.\n\nComptez environ 2 h à l’atelier. Le devis est joint, valable un mois : réservez votre créneau avec le bouton ci-dessous, avec un acompte de **99 €** (n°${n}).\n\nAu plaisir de vous revoir,\n\nBien cordialement,\nNicolas`;
  return new Response(JSON.stringify({ id: `msg_${n}`, type: 'message', role: 'assistant', model: DRAFT_MODEL, content: [{ type: 'thinking', thinking: '', signature: 's' }, { type: 'text', text }], stop_reason: a.stop || 'end_turn', stop_sequence: null, usage: { input_tokens: 900, output_tokens: 300 } }), { headers: { 'content-type': 'application/json' } });
};

let cookie = '';
const go = (path, { method = 'GET', form, ctx } = {}) => worker.fetch(new Request(`${SELF}${path}`, { method, body: form ? (form instanceof FormData ? form : new URLSearchParams(form)) : undefined, redirect: 'manual', headers: { origin: method === 'GET' ? undefined : SELF, cookie } }), env, ctx);
// the editor's form as the page would send it
const formOf = (page, change = {}) => {
  const f = new FormData();
  const un = (v) => v.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  const form = page.slice(page.indexOf('<form method="post" data-devis') >= 0 ? page.indexOf('<form method="post" data-devis') : page.indexOf('data-devis'));
  for (const m of form.matchAll(/<textarea\b([^>]*)>([\s\S]*?)<\/textarea>|<(input|select)\b([^>]*)>/g)) {
    const attrs = m[1] ?? m[4];
    const name = attrs.match(/name="([^"]+)"/)?.[1];
    if (!name || (/type="(checkbox|radio)"/.test(attrs) && !/ checked/.test(attrs))) continue;
    let v = '';
    if (m[1] !== undefined) v = m[2];
    else if (m[3] === 'select') {
      const end = form.indexOf('</select>', m.index);
      v = form.slice(m.index, end).match(/<option value="([^"]*)" selected>/)?.[1] ?? '';
    } else v = attrs.match(/value="([^"]*)"/)?.[1] ?? '';
    f.append(name, un(v));
  }
  for (const [k, v] of Object.entries(change)) {
    if (Array.isArray(v)) {
      f.delete(k);
      v.forEach((x) => f.append(k, x));
    } else f.set(k, v);
  }
  return f;
};
const textarea = (page) => page.match(/<textarea id="d-msg"[^>]*>([\s\S]*?)<\/textarea>/)[1].replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
const LOUIS = 'Bonjour,\n\nJe souhaiterais obtenir un devis pour la pose de vitres teintées sur mon véhicule.\n\nPourriez-vous m’indiquer vos tarifs pour une prestation complète, ainsi que les différentes teintes disponibles ?\n\nMerci d’avance pour votre retour.';
const ask = async (who, ctx) => {
  const r = await worker.fetch(new Request(`${SELF}/api/demande`, { method: 'POST', body: JSON.stringify({ v: 2, consent: true, make: 'Audi', model: 'A4 break', year: '2020', services: 'Vitres teintées', wish: 'Après-midi (13 h – 17 h)', source: { channels: ['client'], other: '' }, message: LOUIS, ...who }), headers: { origin: 'https://www.solarcar37.fr', 'content-type': 'text/plain;charset=UTF-8' } }), env, ctx);
  assert.equal(r.status, 200, await r.clone().text());
  return (await db(env, 'quotes/list', {})).quotes.find((q) => q.email === who.email);
};

test('one smiley in a message, never more, never none; signed once, closed by « Bien cordialement, »', () => {
  assert.equal(oneSmiley('Bonjour,\n\nMerci ! 😊 Super 🙂.\n\nBien cordialement,'), 'Bonjour,\n\nMerci ! 😊 Super.\n\nBien cordialement,');
  assert.equal(oneSmiley('Bonjour,\n\nMerci !\n\nÀ bientôt.\n\nBien cordialement,'), 'Bonjour,\n\nMerci !\n\nÀ bientôt. 😊\n\nBien cordialement,');
  assert.equal(oneSmiley('Film Beluga™, 👍🏻 parfait 👍'), 'Film Beluga™, 👍🏻 parfait');
  const t = finishDraft('Bonjour Louis,\n\nVotre devis est prêt 😊\n\nBien cordialement,\nNicolas MALAGA\nSOLAR CAR 37', SIG);
  assert.equal(t, `Bonjour Louis,\n\nVotre devis est prêt 😊\n\nBien cordialement,\n\n${SIG}`);
  assert.equal(finishDraft('Bonjour,\n\nÀ très bientôt !', SIG), `Bonjour,\n\nÀ très bientôt ! 😊\n\nBien cordialement,\n\n${SIG}`);
});

test('what Claude writes from: the client’s words, the price of each line, the deposit, the time, the film and its shades, the rule at the front, how they know us', () => {
  const r = { id: 27, first: 'Louis', last: 'Trinquier', vehicle: 'Audi A4 break B9.4 2020', services: 'Vitres teintées', wish: 'Après-midi (13 h – 17 h)', source: 'Déjà client', message: LOUIS };
  const g = devisGuess(r, LOUIS);
  const d = { vehicle: r.vehicle, lines: g.lines, accept: true, remiseType: 'percent', remise: '', acompteType: 'percent', acompte: '', minutes: '' };
  const f = devisFacts(r, d, [{ dir: 'in', at: Date.now(), text: LOUIS }]);
  assert.equal(f.salutation, 'Bonjour Louis,');
  // « Déjà client » ticked, but no appointment nor quote validated in the file: never came
  assert.equal(f.client.deja_venu_a_l_atelier, false);
  assert.equal(f.client.nous_a_connus, undefined);
  assert.equal(devisFacts({ ...r, source: 'Google, Déjà client' }, d, []).client.nous_a_connus, 'Google');
  const known = devisFacts({ ...r, came: 2 }, d, []);
  assert.equal(known.client.deja_venu_a_l_atelier, true);
  assert.equal(known.client.nous_a_connus, 'Déjà client');
  assert.equal(f.vehicule, 'Audi A4 break B9.4 de 2020');
  assert.match(f.demande.message_du_client, /différentes teintes disponibles/);
  assert.equal(f.demande.moment_souhaite, 'Après-midi (13 h – 17 h)');
  // (29 November 2026: never a price for Claude — the client discovers it on the quote's page)
  assert.equal(f.devis.lignes[0].prix, undefined);
  assert.doesNotMatch(JSON.stringify(f.devis), /€/);
  assert.match(f.devis.lignes[0].ce_que_c_est, /toutes les vitres latérales et la lunette arrière/);
  assert.equal(f.devis.acompte_a_la_reservation, undefined);
  assert.match(f.devis.temps_a_l_atelier, /2 h/);
  assert.equal(f.devis.bouton_de_reservation, true);
  const notes = f.a_savoir.join('\n');
  assert.match(notes, /BELUGA/);
  assert.match(notes, /5 %, 15 %, 25 %, 35 %, 50 %, 70 %/);
  assert.match(notes, /au moins 70 % de la lumière, vitre et film compris/);
  assert.match(notes, /garantis à vie/);
  // the rear only: the complete set offered as an option, at its price
  const rear = devisFacts(r, { ...d, lines: [{ ...g.lines[0], preset: 'vt-rear-break', label: 'Vitres teintées — Arrière', unit: 280 }] }, []);
  assert.match(rear.a_savoir.join('\n'), /sans prix : les vitres avant en plus \(le forfait complet hors pare-brise\)/);
  assert.doesNotMatch(rear.a_savoir.join('\n'), /€/);
  // the figures: the same quote, the same key; a price changed, another
  assert.equal(devisKey(d), devisKey({ ...d, lines: g.lines.map((l) => ({ ...l, qty: '1', minutes: 0 })) }));
  assert.notEqual(devisKey(d), devisKey({ ...d, lines: [{ ...g.lines[0], unit: 350 }] }));
});

test('a request from the site: its message written for the client meanwhile, in the editor when the quote opens; the figures changed: written again; untouched and the same: kept', async () => {
  await go('/atelier/connexion/code', { method: 'POST' });
  const code = mails.at(-1).subject.match(/(\d{6})$/)[1];
  cookie = (await go('/atelier/connexion', { method: 'POST', form: { code } })).headers.get('set-cookie').split(';')[0];
  const waits = [];
  const ctx = { waitUntil: (p) => waits.push(p) };
  const q = await ask({ firstName: 'Louis', lastName: 'Trinquier', email: 'louis.trinquier@example.com', phone: '0659920001' }, ctx);
  await Promise.all(waits);
  assert.equal(calls.length, 1);
  const c = calls[0];
  assert.equal(c.path, '/v1/messages');
  assert.equal(c.body.model, 'claude-opus-5-5');
  assert.equal(c.body.fallbacks, 'default');
  assert.match(c.headers['anthropic-beta'], /server-side-fallback-2026-07-01/);
  assert.equal(c.body.output_config.effort, 'medium');
  assert.match(c.body.system, /exactement un smiley/);
  assert.match(c.body.system, /jamais venu à l’atelier, sauf si « deja_venu_a_l_atelier » est vrai/);
  assert.match(c.body.messages[0].content, /"deja_venu_a_l_atelier": false/);
  assert.match(c.body.system, /\*\*deux astérisques\*\*/);
  assert.match(c.body.messages[0].content, /"salutation": "Bonjour Louis,"/);
  assert.match(c.body.messages[0].content, /différentes teintes disponibles/);
  // the workshop's key, and only it
  assert.equal(c.headers.authorization, 'Bearer sk-ant-test');

  // the quote opens on it: one smiley, signed, untouched (msg_auto), its figures (msg_ai)
  let p = await (await go(`/atelier/devis/${q.id}/rediger`)).text();
  let m = textarea(p);
  assert.match(m, /^Bonjour Louis,\n\nRavi de vous retrouver ! 😊 Pour votre Audi A4 break, le forfait complet est à \*\*330 €\*\*\.\n/);
  assert.doesNotMatch(m, /🚗/);
  assert.ok(m.endsWith(`Bien cordialement,\n\n${SIG}`));
  assert.match(p, /data-dai data-dwho="Louis"/);
  assert.doesNotMatch(p, /data-dpending/);
  assert.match(p, /name="msg_ai" value="k[0-9a-z]+"/);
  assert.match(p, /les points importants en gras/);
  assert.equal(calls.length, 1);

  // the page asks for it again, nothing changed: the one kept, no call
  let j = await (await go(`/atelier/devis/${q.id}/message`, { method: 'POST', form: formOf(p) })).json();
  assert.equal(j.ok, true);
  assert.equal(j.message, m);
  assert.equal(calls.length, 1);
  // a price changed: written again (quickly: low effort), with the new figures
  j = await (await go(`/atelier/devis/${q.id}/message`, { method: 'POST', form: formOf(p, { l_unit: ['360', '', ...Array(28).fill('')] }) })).json();
  assert.equal(calls.length, 2);
  assert.equal(calls[1].body.output_config.effort, 'low');
  assert.doesNotMatch(calls[1].body.messages[0].content, /"prix"|360/);
  assert.match(j.message, /\(n°2\)/);
  assert.notEqual(j.ai, '');

  // saved untouched with the figures it was written for: kept as it is, no call
  const f = formOf(p);
  f.set('action', 'garder');
  await go(`/atelier/devis/${q.id}/rediger`, { method: 'POST', form: f });
  assert.equal(calls.length, 2);
  p = await (await go(`/atelier/devis/${q.id}/rediger`)).text();
  assert.equal(textarea(p), m);

  // « Voir avant l’envoi »: the e-mail in bold, as the client gets it (no stars)
  const pv = await (await go(`/atelier/devis/${q.id}/apercu`)).text();
  const mail = pv.slice(pv.indexOf('mailprev__body'), pv.indexOf('mailprev__file'));
  assert.match(mail, /<strong>330 €<\/strong>/);
  assert.doesNotMatch(mail, /\*\*/);
  // « Rédiger le message pour moi »: a new one, whatever is kept
  const g = formOf(p);
  g.set('action', 'message');
  await go(`/atelier/devis/${q.id}/rediger`, { method: 'POST', form: g });
  assert.equal(calls.length, 3);
  p = await (await go(`/atelier/devis/${q.id}/rediger`)).text();
  assert.match(textarea(p), /\(n°3\)/);
});

test('without the key, refused or failing: the message written from the lines; one written for the client before the prices changed is never sent as it is', async () => {
  const waits = [];
  const ctx = { waitUntil: (p) => waits.push(p) };
  // Claude fails (500): the editor keeps the message from the lines, asks again once open
  next = { status: 500 };
  const q = await ask({ firstName: 'Sarah', lastName: 'Panne', email: 'sarah.panne@example.com', phone: '0659920002' }, ctx);
  await Promise.all(waits);
  let p = await (await go(`/atelier/devis/${q.id}/rediger`)).text();
  assert.match(textarea(p), /^Bonjour Sarah,\n\nMerci beaucoup pour votre demande concernant votre Audi A4 break, et pour la confiance que vous nous accordez/);
  assert.match(p, /data-dpending/);
  assert.match(p, /✍️ Rédaction du message pour Sarah…/);
  let j = await (await go(`/atelier/devis/${q.id}/message`, { method: 'POST', form: formOf(p) })).json();
  assert.equal(j.ok, true);
  assert.equal(j.ai, '');
  assert.match(j.message, /^Bonjour Sarah,/);
  // refused: the same
  next = { stop: 'refusal' };
  j = await (await go(`/atelier/devis/${q.id}/message`, { method: 'POST', form: formOf(p) })).json();
  assert.equal(j.ai, '');
  // written for her, then the key gone and a price changed: kept, the page says to read it again,
  // « Envoyer » refuses it as it is
  next = null;
  j = await (await go(`/atelier/devis/${q.id}/message`, { method: 'POST', form: formOf(p) })).json();
  assert.ok(j.ai);
  const key = env.ANTHROPIC_API_KEY;
  delete env.ANTHROPIC_API_KEY;
  try {
    const changed = { message: j.message, msg_auto: j.message, msg_ai: j.ai, l_unit: ['390', '', ...Array(28).fill('')] };
    const s = await (await go(`/atelier/devis/${q.id}/message`, { method: 'POST', form: formOf(p, changed) })).json();
    assert.deepEqual(s, { ok: false, stale: true });
    const f = formOf(p, { ...changed, action: 'envoyer' });
    const sent = mails.length;
    const res = await go(`/atelier/devis/${q.id}/rediger`, { method: 'POST', form: f });
    assert.equal(mails.length, sent);
    const flash = decodeURIComponent(res.headers.get('location') || '') + (res.headers.get('set-cookie') || '');
    assert.match(flash, /rediger/);
    // the editor without the key: no « rédaction », the message from the lines
    const q2 = await ask({ firstName: 'Paul', lastName: 'Sanscle', email: 'paul.sanscle@example.com', phone: '0659920003' });
    p = await (await go(`/atelier/devis/${q2.id}/rediger`)).text();
    assert.doesNotMatch(p, /data-dai|data-dpending/);
    assert.match(textarea(p), /^Bonjour Paul,\n\nMerci beaucoup pour votre demande/);
  } finally {
    env.ANTHROPIC_API_KEY = key;
  }
});

test('a message written beforehand for the request (« demande »): in the editor while the quote is the one guessed from the request, kept when saved untouched, no call', async () => {
  const q = await ask({ firstName: 'Louis', lastName: 'Avance', email: 'louis.avance@example.com', phone: '0659920004' });
  const seed = `Bonjour Louis,\n\nÉcrit pour vous 😊 : **330 €**.\n\nBien cordialement,\n\n${SIG}`;
  await db(env, 'quote/draft-save', { id: q.id, draft: { key: 'demande', message: seed, at: Date.now() } });
  const before = calls.length;
  let p = await (await go(`/atelier/devis/${q.id}/rediger`)).text();
  assert.equal(textarea(p), seed);
  assert.doesNotMatch(p, /data-dpending/);
  const f = formOf(p);
  f.set('action', 'garder');
  await go(`/atelier/devis/${q.id}/rediger`, { method: 'POST', form: f });
  p = await (await go(`/atelier/devis/${q.id}/rediger`)).text();
  assert.equal(textarea(p), seed);
  assert.equal(calls.length, before);
});

test('« Connexions »: the keys of Abby and Claude pasted in the space, never shown again, tried at once; the SIRET Abby knows compared with the workshop’s', async () => {
  const key = env.ANTHROPIC_API_KEY;
  delete env.ANTHROPIC_API_KEY;
  try {
    let p = await (await go('/atelier/connexions')).text();
    assert.match(p, /Abby · devis et factures/);
    assert.match(p, /Pas encore de clé : dans Abby, Paramètres &gt; Intégrations/);
    assert.match(p, /Pas encore de clé : sur console.anthropic.com/);
    assert.match(await (await go('/atelier/plus')).text(), /href="\/atelier\/connexions"/);
    // too short, or accented: refused, said why
    let r = await go('/atelier/connexions', { method: 'POST', form: { service: 'abby', cle: 'abc123' } });
    assert.match(new URL(r.headers.get('location'), SELF).searchParams.get('err'), /trop courte \(6 caractères\)/);
    r = await go('/atelier/connexions', { method: 'POST', form: { service: 'abby', cle: 'clé-avec-accent-123456789' } });
    assert.match(new URL(r.headers.get('location'), SELF).searchParams.get('err'), /caractères inattendus/);
    // a long key cut by line breaks and spaces (a phone's copy), in quotes, « Bearer » before: tidied
    const { cleanKey } = await import('../abby.js');
    assert.equal(cleanKey(' Bearer "abby-cle-de-\n test-\u200b123456789" '), 'abby-cle-de-test-123456789');
    assert.equal(cleanKey(`eyJ${'a'.repeat(900)}\r\n.${'b'.repeat(300)}`).length, 1204);
    // Abby: the key kept, tried: the company, its SIRET, the user
    r = await go('/atelier/connexions', { method: 'POST', form: { service: 'abby', cle: '  abby-cle-de-\ntest-123456789 ' } });
    assert.match(new URL(r.headers.get('location'), SELF).searchParams.get('ok'), /Clé enregistrée/);
    p = await (await go('/atelier/connexions')).text();
    assert.match(p, /Connecté à Abby : <b>SOLAR CAR 37<\/b>, SIRET 890 162 761 00039, compte de Nicolas MALAGA/);
    assert.match(p, /Clé enregistrée ici, finissant par <b>…6789<\/b>/);
    assert.match(p, /Remplacer la clé/);
    assert.match(p, /Retirer la clé/);
    assert.doesNotMatch(p, /abby-cle-de-test/);
    assert.doesNotMatch(p, /n’est pas celui de l’atelier/);
    assert.equal(abbyCalls.at(-1).auth, 'Bearer abby-cle-de-test-123456789');
    // another SIRET in Abby: said in red
    abbySiret = '12345678900011';
    p = await (await go('/atelier/connexions')).text();
    assert.match(p, /Ce SIRET n’est pas celui de l’atelier/);
    // Claude: the key pasted, checked (the model's card, free), then used for the drafts
    await go('/atelier/connexions', { method: 'POST', form: { service: 'anthropic', cle: 'sk-ant-colle-ici-123456' } });
    p = await (await go('/atelier/connexions')).text();
    assert.match(p, /Clé valable : les messages des devis sont écrits pour chaque client/);
    assert.doesNotMatch(p, /sk-ant-colle-ici/);
    const before = calls.length;
    const q = await ask({ firstName: 'Clara', lastName: 'Collee', email: 'clara.collee@example.com', phone: '0659920005' });
    const ed = await (await go(`/atelier/devis/${q.id}/rediger`)).text();
    assert.match(ed, /data-dai/);
    await (await go(`/atelier/devis/${q.id}/message`, { method: 'POST', form: formOf(ed) })).json();
    assert.equal(calls.length, before + 1);
    assert.equal(calls.at(-1).headers.authorization, 'Bearer sk-ant-colle-ici-123456');
    // taken away: back to « no key »
    await go('/atelier/connexions', { method: 'POST', form: { service: 'anthropic', retirer: '1' } });
    p = await (await go('/atelier/connexions')).text();
    assert.match(p, /Pas encore de clé : sur console.anthropic.com/);
  } finally {
    env.ANTHROPIC_API_KEY = key;
    abbySiret = '89016276100039';
  }
});
