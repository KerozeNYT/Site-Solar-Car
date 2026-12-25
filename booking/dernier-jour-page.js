/**
 * « Dernier jour » of a promotion, the pages (booking/dernier-jour.js, docs/ATELIER.md):
 *
 *   /atelier/dernier-jour              who the e-mails are for: the quotes waiting, the clients who
 *                                      clicked, those who wrote last, the closed quotes; what left
 *   /atelier/dernier-jour/:key         one e-mail as it will arrive, its words to change, « Envoyer »
 *                                      or « Passer »: the next one comes
 *   /atelier/dernier-jour/:key/email   the e-mail alone (shown in the page's frame)
 */
import { db } from './store.js';
import { lastDayMail, send } from './mail.js';
import { offText } from './dernier-jour.js';

const plural = (n, one, many = `${one}s`) => `${n} ${n > 1 ? many : one}`;
const HERE = '/atelier/dernier-jour';
const MODE = {
  agenda: ['tag--ok', 'réserve dans l’agenda'],
  reservation: ['tag--ok', 'réserve dans l’agenda'],
  rappel: ['tag--gold', 'accepte, vous rappelez'],
};
const GROUPS = [
  ['attente', 'Devis en attente de réponse', 'Ils ont leur devis et n’ont pas encore réservé.'],
  ['clic', 'Clients intéressés par l’offre', 'Ils ont touché un bouton de l’e-mail de la campagne, sans réserver depuis.'],
  ['ecrit', 'Ils vous ont écrit en dernier', 'Lisez leur message avant d’envoyer : une réponse à leur question vaut peut-être mieux.'],
  ['ferme', 'Devis classés sans suite', 'Ils n’ont jamais répondu ; le dernier message a moins de deux mois.'],
];

export function lastDayPages(ui) {
  const { page, esc, eur, ico, back, paris, dayLabel, hour } = ui;
  const when = (ms) => {
    const p = paris(ms);
    return `${dayLabel(p.date, { day: 'numeric', month: 'long' })}`;
  };
  const time = (ms) => hour(paris(ms).time);
  const price = (x) => (x.after ? `<s class="dim">${eur(x.total)}</s> ${eur(x.after)}` : x.total ? eur(x.total) : '');
  const sub = (x) =>
    [
      x.car,
      x.kind === 'devis' ? x.services : '',
      x.kind === 'devis' ? `${x.lastDir === 'in' ? 'vous a écrit' : 'dernier message de votre part'} le ${when(x.lastAt)}` : `a cliqué le ${when(x.clicked)}`,
      x.viewed ? 'devis vu' : '',
    ].filter(Boolean).join(' · ');

  async function listPage(env, url, now) {
    const r = await db(env, 'lastday/list', { now });
    if (!r.promo)
      return page('Dernier jour', HERE, `<div class="pagehead"><h1>Dernier <em>jour</em></h1></div>
<section class="card"><p class="empty">Aucune remise ne se termine aujourd’hui.</p><p class="hint">Le dernier jour d’un code promo, cette page prépare un e-mail pour chaque devis en attente et chaque client intéressé, avec un bouton vers l’agenda, remise déjà appliquée. Vous les validez un par un. <a href="/atelier/codes">Voir les codes et promos</a></p></section>`, url, { now });
    const off = offText(r.promo);
    const row = (x, passed) => `<li class="rel"><div class="rel__w"><a href="${HERE}/${x.key}"><b>${esc(x.who)}</b></a> <span class="tag ${MODE[x.mode][0]}">${MODE[x.mode][1]}</span>${x.remise > 0 ? ' <span class="tag tag--warn">a déjà une remise</span>' : ''}${x.subject || x.body ? ' <span class="tag tag--link">texte modifié</span>' : ''}<small>${esc(sub(x))}</small></div><span class="rel__v">${price(x)}</span><div class="btns"><a class="btn small${passed ? ' ghost' : ''}" href="${HERE}/${x.key}">${ico('search')} Lire l’e-mail</a></div></li>`;
    const groups = GROUPS.map(([k, t, d]) => [t, d, r.todo.filter((x) => x.group === k)]).filter(([, , l]) => l.length);
    const body = `<div class="pagehead"><h1>Dernier jour <em>${esc(off)}</em></h1></div>
<p class="lead">${r.todo.length ? `${plural(r.todo.length, 'e-mail prêt', 'e-mails prêts')}, un par personne. Vous lisez, vous envoyez ou vous passez, et le suivant arrive. Rien ne part sans vous.` : 'Plus aucun e-mail à valider.'}</p>
<div class="btns" style="margin:0 0 18px">${r.todo.length ? `<a class="btn" href="${HERE}/${r.todo[0].key}">${ico('send')} Commencer</a>` : ''}<span class="pill" style="--c:#ff7a5c"><i></i><span>Code ${esc(r.promo.code)}, jusqu’à ce soir ${esc(time(r.promo.expires))}</span></span>${r.sent.length ? `<span class="pill" style="--c:var(--ok)"><i></i><span>${plural(r.sent.length, 'envoyé')}</span></span>` : ''}</div>
${groups.map(([t, d, l]) => `<section class="card"><h2>${esc(t)} <span class="right dim">${l.length}</span></h2><p class="dim" style="margin:-6px 0 8px">${esc(d)}</p><ul class="rels">${l.map((x) => row(x)).join('')}</ul></section>`).join('')}
${r.passed.length ? `<details class="fold card"><summary><h2>Passés <span class="dim">${r.passed.length}</span></h2></summary><ul class="rels">${r.passed.map((x) => row(x, true)).join('')}</ul></details>` : ''}
${r.sent.length ? `<section class="card"><h2>Envoyés <span class="right dim">${r.sent.length}</span></h2><ul class="rels">${r.sent.map((x) => `<li class="rel"><div class="rel__w"><a href="${x.key[0] === 'd' ? '/atelier/devis/' : '/atelier/clients/'}${esc(x.key.slice(1))}"><b>${esc(x.who)}</b></a><small>${esc(x.email)}</small></div><span class="rel__v">${x.state === 'envoye' ? `à ${esc(time(x.at))}` : '<span class="tag tag--warn">envoi non confirmé</span>'}</span></li>`).join('')}</ul></section>` : ''}
${r.kept.length ? `<section class="card"><h2>Pas d’e-mail pour eux <span class="right dim">${r.kept.length}</span></h2><p class="dim" style="margin:-6px 0 8px">La remise est déjà écrite sur leur devis : elle y reste après ce soir, donc « dernier jour » ne serait pas vrai.</p><ul class="rels">${r.kept.map((x) => `<li class="rel"><div class="rel__w"><a href="/atelier/devis/${x.id}"><b>${esc(x.who)}</b></a><small>code ${esc(x.code)} sur le devis</small></div><span class="rel__v">${eur(x.total)}</span></li>`).join('')}</ul></section>` : ''}
<p class="hint">Jamais dans cette liste : un client désinscrit de vos offres, ou qui a déjà pris rendez-vous depuis. Une adresse ne reçoit qu’un seul de ces e-mails.</p>`;
    return page('Dernier jour', HERE, body, url, { now });
  }

  async function onePage(env, url, key, now, error = '') {
    const r = await db(env, 'lastday/get', { key, now });
    if (!r.promo) return back(HERE, { err: 'La remise est terminée.' });
    const x = r.x;
    if (!x) return back(HERE, r.wasSent ? { ok: 'Cet e-mail est déjà parti.' } : { err: 'Cette personne n’est plus dans la liste (déjà écrit, ou rendez-vous pris).' });
    const first = x.first || x.who;
    const passed = !r.at;
    const card = x.kind === 'devis' ? `/atelier/devis/${x.id}` : `/atelier/clients/${x.id}`;
    // (the workshop's own look at the page: « atelier=1 », not counted as the client's)
    const test = `${x.href}${x.href.includes('/devis/') ? '&atelier=1' : ''}`;
    const facts = [
      ['E-mail', esc(x.email)],
      x.car && ['Véhicule', esc(x.car)],
      x.services && ['Prestation', esc(x.services)],
      ['Prix', !x.total ? (x.kind === 'devis' ? 'aucun prix noté dans l’atelier' : '') : x.after ? `${eur(x.total)} → <b>${eur(x.after)}</b> avec ${esc(r.promo.code)}` : eur(x.total)],
      ['Le bouton', x.mode === 'agenda' ? 'ouvre l’agenda sur son devis, remise appliquée' : x.mode === 'reservation' ? 'ouvre la réservation en ligne, remise appliquée' : `ouvre son devis${x.after ? ', remise appliquée' : ` avec le code ${esc(r.promo.code)}`} ; il accepte, vous l’appelez pour la date`],
    ].filter((f) => f && f[1]);
    // (the first button of the form is the one « Entrée » presses in the subject: it only shows, never sends)
    const body = `<a class="crumb" href="${HERE}">${ico('back')} Dernier jour ${esc(offText(r.promo))}</a>
<div class="pagehead"><h1>${esc(x.who)}</h1>${passed ? '' : `<span class="dim">${r.at} sur ${r.left}</span>`}</div>
${error ? `<p class="msg msg--err">${esc(error)}</p>` : ''}
${x.remise > 0 && x.after ? `<p class="msg msg--warn">Ce devis a déjà une remise de ${eur(x.remise)}. Avec ${esc(r.promo.code)} en plus, le client paiera ${eur(x.after)}. Si vous ne voulez pas cumuler, touchez « Passer ».</p>` : ''}
${x.mode === 'reservation' && x.total > 0 ? `<p class="msg msg--warn">Son prix de ${eur(x.total)} n’est pas réservable depuis son devis : le bouton ouvre la réservation du site, aux tarifs du site moins ${esc(offText(r.promo).slice(1))}.</p>` : ''}
${x.lastDir === 'in' && x.lastText ? `<section class="card"><h2>Son dernier message <span class="right dim">${esc(when(x.lastAt))}</span></h2><p style="white-space:pre-line;margin:0 0 10px">${esc(x.lastText)}</p><a class="btn ghost small" href="${card}">${ico('chat')} Ouvrir la discussion</a></section>` : ''}
<form class="card lastday" method="post" action="${HERE}/${x.key}"><button class="lastday__enter" name="geste" value="voir" tabindex="-1" aria-hidden="true">Voir</button>
<ul class="recap">${facts.map(([k, v]) => `<li><span>${k}</span><span>${v}</span></li>`).join('')}</ul>
<div class="btns lastday__go"><button name="geste" value="envoyer">${ico('send')} Envoyer à ${esc(first)}</button>${passed ? `<button class="ghost" name="geste" value="remettre">Remettre dans la liste</button>` : `<button class="ghost" name="geste" value="passer">Passer</button>`}<a class="btn ghost" href="${esc(test)}" target="_blank" rel="noopener">Essayer le bouton</a></div>
<details class="fold"><summary>${ico('file')} Modifier le texte</summary>
<label for="ld-objet">Objet</label><input id="ld-objet" name="objet" required maxlength="150" value="${esc(x.subject)}">
<label for="ld-message">Message (avant le bouton)</label><textarea id="ld-message" name="message" required style="min-height:240px">${esc(x.body)}</textarea>
<p class="hint">Entre deux étoiles (**comme ceci**), le texte est en gras. {prénom} devient le prénom.</p>
<button class="ghost small" name="geste" value="voir">Voir avec mes changements</button></details></form>
<section class="card"><p class="dim" style="margin:0 0 10px">Objet : <b>${esc(lastDayMail(env, x, r.promo).subject)}</b></p>
<iframe class="lastday__mail" data-fit src="${HERE}/${x.key}/email" sandbox="allow-same-origin" title="L’e-mail tel qu’il arrivera" loading="eager"></iframe></section>
<p class="hint"><a href="${card}">${x.kind === 'devis' ? 'Ouvrir la discussion' : 'Ouvrir la fiche du client'}</a>${x.phone ? ` · <a href="tel:${esc(String(x.phone).replace(/[^\d+]/g, ''))}">Appeler le ${esc(x.phone)}</a>` : ''}</p>`;
    return page(`Dernier jour · ${x.who}`, HERE, body, url, { now });
  }

  async function mailOnly(env, key, now) {
    const r = await db(env, 'lastday/get', { key, now });
    const html = r.x ? lastDayMail(env, r.x, r.promo).html : '<!doctype html><html lang="fr"><body><p>Cet e-mail n’est plus dans la liste.</p></body></html>';
    return new Response(html.replace('<head>', '<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'), {
      headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow', 'content-security-policy': "default-src 'none'; img-src https: data:; style-src 'unsafe-inline'; frame-ancestors 'self'", 'x-frame-options': 'SAMEORIGIN' },
    });
  }

  async function post(req, env, url, key, now) {
    const f = await req.formData();
    const g = (k) => (f.has(k) ? String(f.get(k)) : undefined);
    const what = g('geste');
    const at = (k) => (k ? `${HERE}/${k}` : HERE);
    if (what === 'voir') {
      const r = await db(env, 'lastday/edit', { key, subject: g('objet'), body: g('message'), now });
      return back(r.gone || r.over ? HERE : at(key), r.ok ? { ok: 'Aperçu à jour. Rien n’est parti.' } : { err: r.error });
    }
    // (the next one, looked up before this one leaves the list)
    const { next } = await db(env, 'lastday/get', { key, now });
    if (what === 'passer' || what === 'remettre') {
      const r = await db(env, 'lastday/pass', { key, on: what === 'passer', now });
      return what === 'remettre' ? back(at(key), r.ok ? { ok: 'Remis dans la liste.' } : { err: r.error }) : back(at(r.ok && next?.key), r.ok ? { ok: next ? 'Passé. Voici le suivant.' : 'Passé. C’était le dernier.' } : { err: r.error });
    }
    if (what !== 'envoyer') return back(at(key));
    if (!env.RESEND_API_KEY) return back(at(key), { err: 'Envoi d’e-mail non configuré.' });
    const r = await db(env, 'lastday/take', { key, subject: g('objet'), body: g('message'), now });
    if (!r.ok) return back(r.gone || r.over ? HERE : at(key), { err: r.error });
    const m = lastDayMail(env, r.x, r.promo);
    try {
      await send(env, m);
    } catch (err) {
      console.error('[dernier jour] envoi', err.message);
      await db(env, 'lastday/done', { promo: r.promo.id, key, ok: false, now });
      const full = /\b429\b|quota|limit/i.test(err.message);
      return back(at(key), { err: full ? 'Pas parti : la limite d’e-mails du jour est atteinte (100 par jour avec Resend gratuit).' : 'L’e-mail n’est pas parti : réessayez dans un instant.' });
    }
    await db(env, 'lastday/done', { promo: r.promo.id, key, ok: true, subject: m.subject, text: m.text, now });
    return back(at(next?.key), { ok: `Envoyé à ${r.x.first || r.x.who}. ${next ? 'Voici le suivant.' : 'C’était le dernier : bravo.'}` });
  }

  async function route(req, env, url, path, now) {
    if (path !== HERE && !path.startsWith(`${HERE}/`)) return null;
    if (path === HERE) return req.method === 'GET' ? listPage(env, url, now) : back(HERE);
    const m = path.match(/^\/atelier\/dernier-jour\/([dc]\d+)(\/email)?$/);
    if (!m) return back(HERE);
    if (req.method === 'POST' && !m[2]) return post(req, env, url, m[1], now);
    return m[2] ? mailOnly(env, m[1], now) : onePage(env, url, m[1], now);
  }
  return { route };
}
