/**
 * The prices, the free slots and the quote form, offered as tools to the assistant that lives in a
 * browser (WebMCP: Chrome and Edge on trial at the end of 2026, the browser of ChatGPT). A visitor
 * who asks theirs « combien pour ma Golf ? » gets the price of content/pricing.js, not a guess.
 *
 * Nothing here books, pays or sends: the visitor does, on the page. What an assistant sends is never
 * trusted: only the values known here go on, and the booking server recomputes every price anyway.
 * Loaded by main.js where a browser has these tools; the others never fetch it.
 */
import { quote, bookableVehicles, tintFormulas, lightsBooking, bookingRules, formatDuration, itemName } from '../../content/booking.js';
import { vatNote } from '../../content/pricing.js';
import { glazing, lightsRule } from '../../content/regulation.js';
import { find } from './voiture-liste.js';

const ids = (list) => list.map((x) => x.id);
const oneOf = (value, list) => (ids(list).includes(value) ? value : undefined);
const said = (list, text) => list.map((x) => `${x.id} : ${text(x)}`).join(' ; ');

const job = {
  voiture: { type: 'string', maxLength: 60, description: 'Marque et modèle, par exemple « Golf 7 » ou « Peugeot 308 SW »' },
  categorie: { type: 'string', enum: ids(bookableVehicles), description: `À la place du modèle. ${said(bookableVehicles, (v) => v.models.join(', '))}` },
  vitres: { type: 'string', enum: ids(tintFormulas), description: said(tintFormulas, (f) => `${f.label} (${f.text})`) },
  feux: { type: 'string', enum: ids(lightsBooking.pairs), description: `Feux fumés, en option. ${said(lightsBooking.pairs, (p) => p.label)}` },
};

/** what is asked, in the words of the booking: { config, car } or { erreur } */
function read(input) {
  const i = input && typeof input === 'object' ? input : {};
  const hits = typeof i.voiture === 'string' ? find(i.voiture.slice(0, 60), 3) : [];
  // a car that is known keeps its own category, and « sur devis » when it is; a make alone (« Peugeot »)
  // is not a car: no price under the name of a model that nobody said
  const car = hits[0]?.sure ? hits[0] : null;
  const type = car ? car.type : oneOf(i.categorie, bookableVehicles);
  const config = {};
  if (i.vitres) {
    if (!type && hits.length) return { erreur: `Modèle à préciser (${hits.map((c) => c.name).join(', ')}…), ou donnez sa catégorie.` };
    if (!type) return { erreur: 'Voiture inconnue ici. Donnez sa catégorie, ou appelez l’atelier au 06 12 04 57 00.' };
    if (!oneOf(type, bookableVehicles)) return { erreur: `${car.name} : sur devis, gratuit, réponse sous 48 h ouvrées.` };
    config.tint = { vehicle: type, formula: oneOf(i.vitres, tintFormulas) };
  }
  if (i.feux) config.lights = { pairs: oneOf(i.feux, lightsBooking.pairs) };
  return { config, car: car?.name };
}

/** the law goes with the price: « 100 € les vitres avant, toutes les teintes » is not an answer without it */
function rule({ tint, lights }) {
  const said = [
    tint && tint.formula !== 'rear' && `À l’avant, la loi demande au moins ${glazing.frontMin} % de lumière, vitre et film compris : un film foncé n’y est pas autorisé pour circuler.`,
    lights && `${lightsRule} Le client signe une décharge avant la pose.`,
  ].filter(Boolean);
  return said.length ? { regle: said.join(' ') } : {};
}

function price(input) {
  const { erreur, config, car } = read(input);
  if (erreur) return { erreur };
  const q = quote(config);
  if (q.error) return { erreur: q.error };
  return {
    ...(car && { voiture: car }),
    lignes: q.items.map((x) => ({ prestation: itemName(x.label), detail: x.detail, prix_eur: x.price })),
    total_eur: q.total,
    duree: formatDuration(q.minutes),
    acompte_eur: q.deposit,
    ...rule(config),
    note: `Pose comprise, même prix pour toutes les teintes. ${vatNote}. Prix confirmé à l’atelier, à Vouvray, près de Tours.`,
  };
}

const tools = (form) => [
  {
    name: 'calculer_prix',
    title: 'Calculer un prix',
    description: 'Prix et durée de la pose de vitres teintées et de feux fumés chez SOLAR CAR 37, à Vouvray, près de Tours. Les prix des autres prestations (detailing, phares, covering, ciel étoilé) sont sur la page /tarifs/.',
    inputSchema: { type: 'object', properties: job, additionalProperties: false },
    annotations: { readOnlyHint: true },
    execute: price,
  },
  {
    name: 'voir_creneaux',
    title: 'Voir les créneaux libres',
    description: 'Créneaux libres de l’atelier pour des vitres teintées ou des feux fumés. Ne réserve rien : le visiteur réserve et règle lui-même sur la page /reservation/.',
    inputSchema: {
      type: 'object',
      properties: { ...job, a_partir_du: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$', description: 'Date, AAAA-MM-JJ' } },
      required: ['a_partir_du'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true },
    async execute(input, { signal } = {}) {
      const { erreur, config } = read(input);
      const q = erreur ? { error: erreur } : quote(config);
      if (q.error) return { erreur: q.error };
      if (!/^\d{4}-\d{2}-\d{2}$/.test(input.a_partir_du)) return { erreur: 'Date à donner sous la forme AAAA-MM-JJ.' };
      const res = await fetch(`${bookingRules.api}/api/slots?config=${encodeURIComponent(JSON.stringify(config))}&from=${input.a_partir_du}&days=14`, { signal }).catch(() => null);
      const days = res?.ok ? (await res.json()).slots : null;
      if (!days) return { erreur: 'Agenda indisponible pour le moment. L’atelier répond au 06 12 04 57 00.' };
      return {
        creneaux: days.slice(0, 8).map((d) => ({ date: d.date, heures: d.times })),
        ...(!days.length && { note: 'Aucun créneau libre dans les 14 jours qui suivent cette date. Essayez une date plus tardive, ou appelez l’atelier au 06 12 04 57 00.' }),
        duree: formatDuration(q.minutes),
        ...rule(config),
        pour_reserver: `${location.origin}/reservation/`,
      };
    },
  },
  form && {
    name: 'preparer_devis',
    title: 'Préparer une demande de devis',
    description: 'Remplit sous les yeux du visiteur la prestation, la voiture et le message du formulaire de devis. N’envoie rien : le visiteur ajoute ses coordonnées, relit, puis envoie lui-même.',
    inputSchema: {
      type: 'object',
      properties: {
        prestations: { type: 'array', items: { type: 'string', enum: [...form.querySelectorAll('[name="prestations"]')].map((x) => x.value) }, minItems: 1 },
        voiture: { type: 'string', maxLength: 80, description: 'Marque, modèle et année' },
        message: { type: 'string', maxLength: 600 },
      },
      required: ['prestations', 'voiture'],
      additionalProperties: false,
    },
    execute(input) {
      const boxes = [...form.querySelectorAll('[name="prestations"]')];
      const wanted = new Set(Array.isArray(input?.prestations) ? input.prestations : []);
      if (!boxes.some((box) => wanted.has(box.value))) return { erreur: `Prestation inconnue. À choisir parmi : ${boxes.map((box) => box.value).join(', ')}.` };
      for (const box of boxes) if (box.checked !== wanted.has(box.value)) box.click();
      for (const [name, text, max] of [['vehicule', input?.voiture, 80], ['message', input?.message, 600]]) {
        const field = form.elements[name];
        if (!field || typeof text !== 'string') continue;
        field.value = text.slice(0, max);
        field.dispatchEvent(new Event('input', { bubbles: true }));
      }
      form.scrollIntoView({ block: 'start' });
      return { envoye: false, reste_a_faire: 'Le visiteur saisit son nom, son téléphone et son e-mail, puis envoie. Devis gratuit, réponse sous 48 h ouvrées.' };
    },
  },
].filter(Boolean);

/** the browser keeps them as long as the page lives; how many it took */
export async function offerTools(host) {
  const all = Promise.allSettled(tools(document.querySelector('form#devis')).map(async (t) => host.registerTool(t)));
  document.modelContext?.waitForToolsUntil?.(all);
  return (await all).filter((r) => r.status === 'fulfilled').length;
}
