/**
 * The message of a quote written for the client who asked (26 November 2026): Claude writes it
 * from the request (the client's own words, their car, their questions, how they know us) and the
 * quote being sent (its lines, prices, time, deposit), in Nicolas's voice: warm, human, short but
 * complete, the important things in **bold**, one smiley. Never sent on its own: it fills the
 * message of the quote editor, which Nicolas reads and sends himself.
 *
 * Needs the secret ANTHROPIC_API_KEY on the worker; without it (or when the call fails, is refused
 * or takes too long) the message is the one written from the lines (devisMessage, atelier.js).
 */
import Anthropic from '@anthropic-ai/sdk';

export const DRAFT_MODEL = 'claude-opus-5-5';

/** the drafts can be written (a key is there) */
export const draftOn = (env) => !!String(env?.ANTHROPIC_API_KEY || '').trim();

const SYSTEM = `Tu écris pour Nicolas Malaga, artisan et gérant de SOLAR CAR 37, un atelier de Vouvray (près de Tours) : vitres teintées, feux teintés, covering, déchromage, detailing, rénovation de phares, ciel étoilé. Tu rédiges le message de l’e-mail qui accompagne un devis envoyé à un client. Le devis PDF est joint ; le message est la première chose que le client lit, et c’est souvent ce qui lui donne envie de venir.

Ce que Nicolas attend de ce message :
- Il est écrit pour cette demande-là, jamais un modèle. Il répond à ce que le client a demandé, avec ce qu’il a dit lui-même : sa voiture, ses questions, ce qu’il a précisé, le moment qu’il préfère. Une question posée reçoit une vraie réponse, claire.
- Le client n’est jamais venu à l’atelier, sauf si « deja_venu_a_l_atelier » est vrai : alors seulement, on peut se réjouir de le retrouver ou de le revoir. Sinon, pas de « retrouver », « revoir » ni « à nouveau ».
- Il est chaleureux et humain, comme un artisan qui aime son métier et écrit lui-même à son client : simple, sincère, direct. Pas de ton commercial, pas de formules toutes faites ni de superlatifs. Vouvoiement. Nicolas parle au nom de l’atelier avec « nous ».
- Il est court mais complet : environ 90 à 160 mots hors signature, en 3 à 5 petits paragraphes. Pas de liste à puces, pas de titre.
- Les choses importantes sont en gras, entre **deux astérisques** : le prix de chaque prestation (et le total s’il y en a plusieurs), l’acompte, et une ou deux informations clés pour ce client. Cinq passages en gras au plus.
- Il contient exactement un smiley (😊 ou 🙂 le plus souvent), là où il vient naturellement.

Les faits viennent seulement des données fournies. N’invente jamais un prix, une durée, une teinte, une marque, une disponibilité ou une promesse. L’atelier ne facture pas de TVA : n’écris jamais « TTC » ni « HT ». Ne cite pas d’autre prix que ceux du devis et l’option éventuellement indiquée dans les données.

Dans tes mots, le message dit : ce que comprend le devis et son prix ; le temps à prévoir à l’atelier ; que le devis est joint et valable un mois ; comment réserver (avec les boutons de réservation : le client choisit son créneau en ligne grâce aux boutons sous le message, règle l’acompte à la réservation, et le solde le jour du rendez-vous à l’atelier). Le délai pour prévenir en cas d’empêchement peut être omis s’il alourdit le message. Si « bouton_de_reservation » est faux (« situation » le dit) : le client a déjà accepté et son rendez-vous est fixé ; le message accompagne le devis pour qu’il l’ait, et ne parle ni de bouton, ni de réservation en ligne, ni d’acompte à régler.

Commence par la salutation donnée dans les données, seule sur sa ligne. Termine par une phrase chaleureuse (rester disponible, avoir hâte de s’occuper de sa voiture…), puis « Bien cordialement, » seul sur la dernière ligne. N’écris pas la signature : elle est ajoutée ensuite. Réponds seulement avec le texte du message, en texte brut ; la seule mise en forme permise est **…**.`;

// a smiley (a pictograph, with its variation selector and joiners), the space before it
const EMOJI = /[ \u00a0]?(\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*)/gu;
const NOT_SMILEY = /^[\u00a9\u00ae\u2122]$/;

/** one smiley, never more, never none: the first kept, a 😊 added at the end of the paragraph
 *  before the closing when there was none */
export function oneSmiley(text) {
  let seen = false;
  const out = String(text || '').replace(EMOJI, (m, e) => (NOT_SMILEY.test(e) ? m : seen ? '' : ((seen = true), m)));
  if (seen) return out;
  const parts = out.split(/\n{2,}/);
  const at = Math.max(0, parts.findLastIndex((p, i) => i > 0 && !/^bien cordialement/i.test(p.trim())));
  parts[at] = `${parts[at].replace(/\s+$/, '')} 😊`;
  return parts.join('\n\n');
}

/** the message as it leaves: tidy, one smiley, closed by « Bien cordialement, » and the signature */
export function finishDraft(text, signature) {
  let t = String(text || '')
    .replace(/\r\n?/g, '\n')
    .replace(/^```[a-z]*\n?|\n?```$/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  // a signature written anyway: taken off, it is added below as it should be
  if (/bien cordialement,?/i.test(t)) t = t.replace(/(bien cordialement),?[\s\S]*$/i, 'Bien cordialement,');
  else {
    t = t.replace(/(\n+(Nicolas( MALAGA)?|SOLAR CAR 37|0\d( ?\d\d){4}))+\s*$/i, '').trim();
    t = `${t.replace(/\n+\s*(cordialement|bien à vous)[ ,.!]*$/i, '')}\n\nBien cordialement,`;
  }
  return signature ? `${oneSmiley(t)}\n\n${signature}` : oneSmiley(t);
}

/**
 * The message written by Claude for these facts (atelier.js, devisFacts): its text, signed, or null
 * when it cannot be written (no key, refused, cut short, too long to come, an error).
 * opts: { effort: 'low' | 'medium', timeout (ms), signature, fetch (tests) }
 */
export async function writeDraft(env, facts, opts = {}) {
  if (!draftOn(env)) return null;
  // (only the workshop's key: none read from elsewhere)
  const client = new Anthropic({ apiKey: String(env.ANTHROPIC_API_KEY).trim(), authToken: null, baseURL: 'https://api.anthropic.com', timeout: opts.timeout || 45000, maxRetries: 1, ...(opts.fetch ? { fetch: opts.fetch } : {}) });
  try {
    const res = await client.beta.messages.create({
      model: DRAFT_MODEL,
      max_tokens: 8000,
      // a request declined by this model: written by the next one instead
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: opts.effort || 'medium' },
      system: opts.system || SYSTEM,
      messages: [{ role: 'user', content: `${opts.intro || 'Voici la demande du client et le devis qui part avec ton message.'}\n\n${JSON.stringify(facts, null, 1)}` }],
    });
    if (res.stop_reason !== 'end_turn' && res.stop_reason !== 'stop_sequence') {
      console.error('[redaction] stopped', res.stop_reason, res.stop_details?.category || '');
      return null;
    }
    const text = res.content.filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
    if (text.length < 80) return null;
    return finishDraft(text, opts.signature || '');
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) console.error('[redaction] clé refusée');
    else if (err instanceof Anthropic.RateLimitError) console.error('[redaction] trop de demandes');
    else if (err instanceof Anthropic.APIError) console.error('[redaction] erreur', err.status, err.message);
    else console.error('[redaction]', err?.message || err);
    return null;
  }
}

/** the key works (a free call: the model's card): { ok } or { ok: false, error } */
export async function checkDraftKey(env, opts = {}) {
  if (!draftOn(env)) return { ok: false, error: 'Pas de clé Claude.' };
  const client = new Anthropic({ apiKey: String(env.ANTHROPIC_API_KEY).trim(), authToken: null, baseURL: 'https://api.anthropic.com', timeout: 15000, maxRetries: 0, ...(opts.fetch ? { fetch: opts.fetch } : {}) });
  try {
    await client.models.retrieve(DRAFT_MODEL);
    return { ok: true };
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) return { ok: false, error: 'Anthropic refuse cette clé.' };
    if (err instanceof Anthropic.PermissionDeniedError) return { ok: false, error: 'Cette clé n’a pas accès au modèle (crédit ou droits).' };
    if (err instanceof Anthropic.APIError) return { ok: false, error: `Anthropic a répondu ${err.status}.` };
    return { ok: false, error: 'Anthropic injoignable.' };
  }
}

/** the first answer to a request, before any quote (27 November 2026): no price agreed yet,
 *  sometimes a range; the same voice as the quotes */
export const SYSTEM_REPLY = `Tu écris pour Nicolas Malaga, artisan et gérant de SOLAR CAR 37, un atelier de Vouvray (près de Tours) : vitres teintées, feux teintés, covering, déchromage, detailing, rénovation de phares, ciel étoilé. Tu rédiges sa réponse par e-mail à une demande de devis, AVANT tout devis : ce message n’est pas un devis, il n’y a pas de bouton de réservation ni d’acompte.

Ce que Nicolas attend de ce message :
- Il est écrit pour cette demande-là, jamais un modèle : il répond à ce que le client a demandé, avec ce qu’il a dit lui-même (sa voiture, ses questions, ce qu’il a précisé). Une question posée reçoit une vraie réponse, claire.
- Il est chaleureux et humain, comme un artisan qui aime son métier et écrit lui-même à son client : simple, sincère, direct. Pas de ton commercial ni de formules toutes faites. Vouvoiement. Nicolas parle au nom de l’atelier avec « nous ».
- Il est court : environ 60 à 120 mots hors signature, en 3 ou 4 petits paragraphes. Pas de liste à puces, pas de titre.
- Les choses importantes en gras, entre **deux astérisques** (la fourchette de prix s’il y en a une, une information clé). Trois passages en gras au plus.
- Exactement un smiley (😊 ou 🙂 le plus souvent), là où il vient naturellement.
- Le client n’est jamais venu à l’atelier, sauf si « deja_venu_a_l_atelier » est vrai.

Le prix : si une « fourchette » est donnée, donne-la telle quelle et explique simplement de quoi dépend le prix final (le véhicule, l’état, les finitions choisies…), puis que le devis exact suivra. Sans fourchette, ne cite AUCUN prix ni montant. N’invente rien : ni prix, ni durée, ni teinte, ni disponibilité, ni promesse. L’atelier ne facture pas de TVA : jamais « TTC » ni « HT ».

Si « a_demander » est donné, demande exactement ces informations-là, toutes, simplement et dans une phrase naturelle (pas de liste). Sinon, si des informations manquent pour chiffrer (le modèle exact, l’année, des photos, la teinte souhaitée, l’état…), demande-les simplement, une ou deux au plus. Propose de passer à l’atelier ou d’appeler pour en parler.

Commence par la salutation donnée dans les données, seule sur sa ligne. Termine par une phrase chaleureuse, puis « Bien cordialement, » seul sur la dernière ligne. N’écris pas la signature : elle est ajoutée ensuite. Réponds seulement avec le texte du message, en texte brut ; la seule mise en forme permise est **…**.`;
