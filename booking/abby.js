/**
 * Abby (abby.fr): the invoicing software of the workshop, a plateforme agréée for electronic
 * invoicing (27 November 2026). Its API (https://api.app-abby.com, a Bearer key made in Abby,
 * Paramètres > Intégrations, formule Plus) makes the quotes and invoices written in the workshop's
 * space; Abby numbers them, keeps them and sends them on to the tax administration's network.
 *
 * The keys of the services the space uses (Abby, Claude) come from the worker's secrets
 * (ABBY_API_KEY, ANTHROPIC_API_KEY) or, pasted in the space (« Connexions »), from its database:
 * never shown again, only their last four characters.
 */
import { db } from './store.js';

export const ABBY_API = 'https://api.app-abby.com';
const KEYS = { abby: 'ABBY_API_KEY', anthropic: 'ANTHROPIC_API_KEY' };
const SETTING = (name) => `cle:${name}`;

// the keys read from the database, for a minute (a server keeps them between requests)
let kept = null;
export const forgetKeys = () => (kept = null);

/** env with the keys pasted in the space where the worker has none (its own secrets first) */
export async function withKeys(env) {
  if (!env?.ATELIER || Object.values(KEYS).every((k) => env[k])) return env;
  if (!kept || kept.at < Date.now() - 60000) {
    const read = await Promise.all(Object.keys(KEYS).map((n) => db(env, 'setting/get', { key: SETTING(n) }).then((r) => r.value?.key || '').catch(() => '')));
    kept = { at: Date.now(), ...Object.fromEntries(Object.keys(KEYS).map((n, i) => [n, read[i]])) };
  }
  const out = Object.create(env);
  for (const [n, k] of Object.entries(KEYS)) if (!env[k] && kept[n]) out[k] = kept[n];
  return out;
}

/** where each key comes from, and its end (never the key): { abby: { from, end, at }, … } */
export async function keysState(env) {
  const out = {};
  for (const [n, k] of Object.entries(KEYS)) {
    if (env[k]) out[n] = { from: 'cloudflare', end: String(env[k]).trim().slice(-4) };
    else {
      const v = await db(env, 'setting/get', { key: SETTING(n) }).then((r) => r.value).catch(() => null);
      out[n] = v?.key ? { from: 'atelier', end: v.key.slice(-4), at: v.at } : null;
    }
  }
  return out;
}

/** a key as pasted, tidied: the spaces and line breaks a copy adds (a phone wraps a long key),
 *  invisible characters, quotes around it, « Bearer » before it, taken away */
export const cleanKey = (key) =>
  String(key || '')
    .replace(/[\s\u200b-\u200d\u2060\ufeff]+/g, '')
    .replace(/^bearer(?=["'«»“”‘’`A-Za-z0-9])/i, '')
    .replace(/^["'«»“”‘’`]+|["'«»“”‘’`]+$/g, '');

/** a key pasted in the space, kept (or taken away with an empty one) */
export async function saveKey(env, name, key, now = Date.now()) {
  if (!KEYS[name]) return { ok: false, error: 'Clé inconnue.' };
  const k = cleanKey(key);
  if (k && k.length < 16) return { ok: false, error: `Cette clé est trop courte (${k.length} caractères) : copiez-la en entier.` };
  if (k && k.length > 8000) return { ok: false, error: 'Ce texte est bien trop long pour une clé : copiez seulement la clé.' };
  if (k && /[^\x21-\x7e]/.test(k)) return { ok: false, error: 'Cette clé contient des caractères inattendus (accents, symboles) : copiez-la à nouveau, depuis Abby.' };
  await db(env, 'setting/set', { key: SETTING(name), value: k ? { key: k, at: now } : null });
  forgetKeys();
  return { ok: true };
}

/** a call to Abby: { ok, status, data } (data: the JSON answered, or the error's message) */
export async function abby(env, method, path, body, { timeout = 20000 } = {}) {
  const key = String(env.ABBY_API_KEY || '').trim();
  if (!key) return { ok: false, status: 0, data: { message: 'Pas de clé Abby.' } };
  const res = await fetch(`${ABBY_API}${path}`, {
    method,
    headers: { authorization: `Bearer ${key}`, accept: 'application/json', ...(body ? { 'content-type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(timeout),
  }).catch((err) => ({ ok: false, status: 0, json: async () => ({ message: err?.name === 'TimeoutError' ? 'Abby ne répond pas.' : 'Abby injoignable.' }) }));
  const data = await res.json().catch(() => null);
  if (!res.ok) console.error('[abby]', method, path, res.status, JSON.stringify(data)?.slice(0, 400));
  return { ok: res.ok, status: res.status, data };
}

/** the account the key opens: its company, its user, where electronic invoicing stands */
export async function abbyMe(env) {
  const r = await abby(env, 'GET', '/v2/company/me');
  if (!r.ok) return { ok: false, status: r.status, error: r.status === 401 || r.status === 403 ? 'Abby refuse cette clé (formule Plus nécessaire, ou clé révoquée).' : r.data?.message || 'Abby n’a pas répondu.' };
  const c = r.data?.company || {};
  const u = r.data?.user || {};
  const e = r.data?.eInvoicing || {};
  return {
    ok: true,
    company: { name: c.commercialName || '', siret: String(c.siret || '').replace(/\s/g, ''), city: c.city || '', test: !!c.isInTestMode },
    user: [u.firstname, u.lastname].filter(Boolean).join(' '),
    einvoicing: { directory: e.directoryLineStatus || null, registration: e.registrationStatus || null, mandate: e.mandatStatus || null },
  };
}

// ---------------------------------------------------------------- the invoices (27 November 2026)
const cents = (n) => Math.round((Number(n) || 0) * 100);
const said = (r, what) => r.data?.message ? `${what} : ${Array.isArray(r.data.message) ? r.data.message.join(', ') : r.data.message}` : `${what} (Abby a répondu ${r.status || 'rien'}).`;

/** the client in Abby: the one linked to the card, else the one with the same e-mail, else made
 *  now (a first invoice); { ok, id, made } */
export async function abbyContact(env, c) {
  if (c.abbyId) return { ok: true, id: c.abbyId };
  const email = String(c.email || '').trim().toLowerCase();
  if (email) {
    const found = await abby(env, 'GET', `/contacts?${new URLSearchParams({ page: '1', limit: '20', search: email })}`);
    const hit = (found.data?.docs || []).find((x) => (x.emails || []).some((e) => String(e).toLowerCase() === email));
    if (hit?.id) return { ok: true, id: hit.id };
  }
  const first = String(c.first || '').trim();
  const last = String(c.last || '').trim();
  const body = {
    firstname: (first || last || c.company || 'Client').slice(0, 80),
    lastname: (last || (first ? '' : c.company) || first || 'Client').slice(0, 80) || '-',
    ...(email ? { emails: [email] } : {}),
    ...(c.phone ? { phone: String(c.phone).replace(/\s+/g, '') } : {}),
    ...(c.company ? { jobTitle: String(c.company).slice(0, 80) } : {}),
  };
  const r = await abby(env, 'POST', '/contact', body);
  return r.ok && r.data?.id ? { ok: true, id: r.data.id, made: true } : { ok: false, error: said(r, 'Le client n’a pas pu être créé dans Abby') };
}

/** an invoice's content written into a draft of Abby: its lines (in cents, net, no VAT: franchise),
 *  its discount, its notes, the ways it was paid */
/** a line of the workshop as a line of Abby: net, no VAT (franchise), a craft service, a set price */
const lineOf = (l) => ({
  designation: String(l.label).slice(0, 250),
  ...(l.detail ? { description: String(l.detail).slice(0, 1000) } : {}),
  unitPrice: cents(l.unit),
  quantity: Number(l.qty) || 1,
  quantityUnit: 'fixed_rate',
  type: 'commercial_or_craft_services',
  vatCode: 'FR_00HT',
});
/** the name of the « other » ways an invoice was paid: « Carte cadeau », « Crédit partenaire »… */
export const otherMethod = (inv) =>
  [...new Set((inv.payments || []).filter((p) => p.method === 'other').map((p) => String(p.other || p.label || '').trim()).filter(Boolean))].join(', ').slice(0, 100) || 'Autre';
async function fillDraft(env, id, inv) {
  const lines = inv.lines.map(lineOf);
  const l = await abby(env, 'PATCH', `/v2/billing/invoice/${id}/lines`, { lines, ...(inv.discount > 0 ? { discount: { mode: 'AMOUNT', amount: cents(inv.discount) } } : {}) });
  if (!l.ok) return { ok: false, status: l.status, error: said(l, 'Les lignes n’ont pas pu être écrites dans Abby') };
  // (« other », a gift card or a partner's credit: Abby wants its name — 10 December 2026, refused
  // without it: « otherPaymentMethod should not be blank »)
  const other = otherMethod(inv);
  const g = await abby(env, 'PATCH', `/v2/billing/invoice/${id}/general-informations`, {
    ...(inv.header ? { headerNote: inv.header } : {}),
    ...(inv.footer ? { footerNote: inv.footer } : {}),
    ...(inv.methods?.length ? { paymentMethods: inv.methods } : {}),
    ...(inv.methods?.includes('other') ? { otherPaymentMethod: other } : {}),
  });
  if (!g.ok) return { ok: false, error: said(g, 'Les informations de la facture n’ont pas pu être écrites dans Abby') };
  return { ok: true, invoice: g.data };
}

/** a draft invoice in Abby for this client (made, or the one already there written again) */
export async function abbyDraft(env, contactId, inv, draftId = '') {
  let id = draftId;
  if (!id) {
    const r = await abby(env, 'POST', `/v2/billing/invoice/${contactId}`);
    if (!r.ok || !r.data?.id) return { ok: false, error: said(r, 'Le brouillon de facture n’a pas pu être créé dans Abby') };
    id = r.data.id;
  }
  let f = await fillDraft(env, id, inv);
  // the draft deleted in Abby meanwhile: a new one
  if (!f.ok && draftId && f.status === 404) return abbyDraft(env, contactId, inv, '');
  if (!f.ok) return { ...f, id };
  const t = f.invoice?.total || {};
  return { ok: true, id, total: (t.amountWithTaxAfterDiscount ?? t.amountWithoutTaxAfterDiscount ?? null) != null ? (t.amountWithTaxAfterDiscount ?? t.amountWithoutTaxAfterDiscount) / 100 : null, warnings: (f.invoice?.warnings || []).map((w) => w.message || w.code).filter(Boolean) };
}

/** the draft made final: its number, for good (it can no longer be changed, only cancelled by a credit note) */
export async function abbyFinalize(env, id) {
  const r = await abby(env, 'PATCH', `/v2/billing/invoice/${id}/finalize`);
  if (!r.ok) return { ok: false, error: said(r, 'La facture n’a pas pu être validée dans Abby') };
  return { ok: true, number: r.data?.number || '', state: r.data?.state || 'finalized' };
}

/** what was paid, written on the invoice in Abby (it becomes « payée » when it is all) */
export async function abbyPaid(env, id, payments) {
  if (!payments.length) return { ok: true };
  const r = await abby(env, 'POST', `/v2/accounting-billing/invoice/${id}/reconciliate`, {
    payments: payments.map((p) => ({ amount: cents(p.amount), receivedAt: new Date(p.at || Date.now()).toISOString(), method: p.method, ...(p.other ? { otherMethod: p.other } : {}) })),
  });
  return r.ok ? { ok: true } : { ok: false, error: said(r, 'Les paiements n’ont pas pu être notés dans Abby') };
}

/** the invoice's PDF, as Abby makes it */
export async function abbyPdf(env, id) {
  const key = String(env.ABBY_API_KEY || '').trim();
  if (!key) return null;
  const res = await fetch(`${ABBY_API}/v2/billing/${id}/download`, { headers: { authorization: `Bearer ${key}`, accept: 'application/pdf' }, signal: AbortSignal.timeout(25000) }).catch(() => null);
  if (!res?.ok) {
    console.error('[abby] pdf', res?.status);
    return null;
  }
  const type = res.headers.get('content-type') || '';
  // (a link to the file rather than the file: followed)
  if (/json/.test(type)) {
    const j = await res.json().catch(() => null);
    const url = j?.url || j?.link || j?.data?.url;
    if (!url) return null;
    const f = await fetch(url, { signal: AbortSignal.timeout(25000) }).catch(() => null);
    return f?.ok ? new Uint8Array(await f.arrayBuffer()) : null;
  }
  return new Uint8Array(await res.arrayBuffer());
}

// ---------------------------------------------------------------- the catalogue (27 November 2026)
/** the products of Abby's catalogue (every page, 100 at a time) */
export async function abbyProducts(env) {
  const out = [];
  for (let page = 1; page <= 5; page++) {
    const r = await abby(env, 'GET', `/v2/catalog?${new URLSearchParams({ page: String(page), limit: '100' })}`);
    if (!r.ok) return { ok: false, error: said(r, 'Le catalogue d’Abby n’a pas pu être lu') };
    out.push(...(r.data?.docs || []));
    if (!r.data?.hasNextPage) break;
  }
  return { ok: true, products: out };
}

/** a product's description written again (the rest as it is: Abby replaces the whole product) */
export async function abbyDescribe(env, p, description) {
  const body = {
    type: p.type,
    unit: p.unit,
    designation: p.designation,
    vatCode: p.vatCode,
    amountInCents: p.unitPrice,
    description,
    ...(p.reference ? { reference: p.reference } : {}),
    ...(p.purchasePrice != null ? { purchasePrice: p.purchasePrice } : {}),
    ...(p.productMargin != null ? { productMargin: p.productMargin } : {}),
    ...(p.taxesIncluded != null ? { taxesIncluded: p.taxesIncluded } : {}),
    ...(p.isDeliveryOfGood != null ? { isDeliveryOfGood: p.isDeliveryOfGood } : {}),
    ...(p.stock != null ? { stock: p.stock } : {}),
  };
  const r = await abby(env, 'PUT', `/v2/catalog/product/${p.id}`, body);
  return r.ok ? { ok: true } : { ok: false, error: said(r, `« ${p.designation} » n’a pas pu être mis à jour`) };
}

// ---------------------------------------------------------------- the quotes (27 November 2026)
/** a quote (« devis ») in Abby for this client, written from the editor of the space: made, or the
 *  draft already there written again; q { lines, discount { mode, amount }, header, footer,
 *  emittedAt, expiredAt (ms) }. Returns { ok, id } */
export async function abbyEstimate(env, contactId, q, draftId = '') {
  let id = draftId;
  if (!id) {
    const r = await abby(env, 'POST', `/v2/billing/estimate/${contactId}`, { estimateType: 'estimate' });
    if (!r.ok || !r.data?.id) return { ok: false, error: said(r, 'Le devis n’a pas pu être créé dans Abby') };
    id = r.data.id;
  }
  const l = await abby(env, 'PATCH', `/v2/billing/${id}/lines`, { lines: q.lines.map(lineOf), ...(q.discount ? { discount: q.discount } : {}) });
  // the draft deleted in Abby meanwhile: a new one
  if (!l.ok && draftId && l.status === 404) return abbyEstimate(env, contactId, q, '');
  if (!l.ok) return { ok: false, id, error: said(l, 'Les lignes du devis n’ont pas pu être écrites dans Abby') };
  const g = await abby(env, 'PATCH', `/v2/billing/estimate/${id}/general-informations`, { ...(q.header ? { headerNote: q.header } : {}), ...(q.footer ? { footerNote: q.footer } : {}) });
  if (!g.ok) return { ok: false, id, error: said(g, 'Les informations du devis n’ont pas pu être écrites dans Abby') };
  const t = await abby(env, 'PATCH', `/v2/billing/estimate/${id}/timeline`, { emittedAt: Math.floor(q.emittedAt / 1000), paymentDelay: 'at_reception', expiredAt: Math.floor(q.expiredAt / 1000) });
  if (!t.ok) return { ok: false, id, error: said(t, 'La validité du devis n’a pas pu être écrite dans Abby') };
  return { ok: true, id };
}

/** a document of Abby (a quote) made final: its number for good */
export async function abbyFinalizeDoc(env, id) {
  const r = await abby(env, 'PATCH', `/v2/billing/${id}/finalize`);
  if (!r.ok) return { ok: false, error: said(r, 'Le devis n’a pas pu être validé dans Abby') };
  return { ok: true, number: r.data?.number || '', state: r.data?.state || 'finalized' };
}

/** an invoice of Abby as it stands (10 December 2026): its number, its state, paid or not (made
 *  final in Abby, marked « Payée » there), cancelled, its total (EUR, null when not said) */
export function abbyInvoiceState(d) {
  const state = String(d?.state ?? d?.status ?? '').trim();
  const st = state.toLowerCase();
  const t = d?.total || {};
  const c = t.amountWithTaxAfterDiscount ?? t.amountWithoutTaxAfterDiscount ?? null;
  const left = d?.remainingAmount ?? d?.amountRemaining ?? d?.total?.remainingAmount ?? null;
  return {
    number: String(d?.number || ''),
    state,
    paid: ['paid', 'payee', 'payée', 'acquitted', 'settled'].includes(st) || d?.isPaid === true || (!/partial/.test(st) && st !== 'draft' && left === 0),
    cancelled: /cancel|annul/.test(st),
    total: c != null && Number.isFinite(Number(c)) ? Number(c) / 100 : null,
  };
}

/** a document of Abby as it stands (a draft deleted there: { ok: false, status: 404 }) */
export const abbyDoc = (env, id) => abby(env, 'GET', `/v2/billing/${id}`);
/** a draft deleted in Abby (a document numbered cannot be: Abby refuses) */
export async function abbyDelete(env, id) {
  const r = await abby(env, 'DELETE', `/v2/billing/${id}`);
  return r.ok || r.status === 404 ? { ok: true } : { ok: false, error: said(r, 'Le brouillon n’a pas pu être supprimé dans Abby') };
}
