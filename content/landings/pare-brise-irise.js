/**
 * « pare-brise-irise » (content/landings.js), written on 14 December 2026 at the workshop's request
 * (« la page exprès de pare-brise ») : the iridescent (« caméléon ») windshield film had no page of
 * its own, only a line on /vitres-teintees/ and in the price guide. A page of the job, not a page
 * for Tours (`local: false`), for the searches « pare-brise irisé », « film pare-brise irisé »,
 * « pare-brise caméléon », their price and their legality.
 *
 * Facts from the pages already on line only: content/pricing.js (`tint.windshield`: the films, their
 * prices, the four colours; the iridescent film's transmission is a typical value, never quoted as
 * a measurement), content/regulation.js (the 70 % rule, glass and film together; the reminder),
 * content/booking.js (the windshield film is booked online with a window tint package, in the same
 * 2-hour slot; on its own, the workshop books it), content/sections/vitres-teintees.js (how a film
 * is fitted, its care), content/site.js and content/zones-data.js (address, hours, Tours 13,1 km,
 * 11 min). The photo is a real job: the grey BMW M2 (content/realisations.js, `bmw-m2-grise`).
 * No brand, no warranty, no heat figure, no promise of legality: none is validated for this film.
 * The workshop is in Vouvray: nothing here may read as if it were in Tours.
 *
 * FAQ answers are plain text (no *emphasis*, no links).
 */
import { tint, priceText } from '../pricing.js';
import { glazing as G, glazingReminder } from '../regulation.js';

const irise = priceText.windshield('irise');
const athermique = priceText.windshield('athermique');
const colors = tint.windshield.colors.map((c) => c.label);
const colorList = `${colors.slice(0, -1).join(', ').toLowerCase()} ou ${colors.at(-1).toLowerCase()}`;
// the four colours of the film, as the workshop offers them (content/pricing.js)
const colorItems = tint.windshield.colors.map((c) => ({
  title: c.label,
  text: [
    c.id === 'bleu-violet'
      ? 'Le reflet de la BMW M2 en photo sur cette page : violet de trois quarts, bleu vu de côté.'
      : `Un reflet ${c.label.toLowerCase()} qui change d’intensité avec l’angle et la lumière.`,
  ],
}));

export const landing = {
  slug: 'pare-brise-irise',
  service: 'vitres-teintees',
  name: 'Pare-brise irisé',
  // a page of the job itself, listed with the services; not one of the pages written for Tours
  local: false,
  // its price, in the structured data of the page
  price: tint.windshield.films.find((f) => f.id === 'irise').price,
  // the quote request says which film (src/js/main.js reads `forfait`)
  forfait: 'pare-brise-irise',
  // the job of the photo first, then the other window tint jobs
  jobFirst: 'bmw-m2-grise',
  jobsTitle: 'Vitres et pare-brise : des voitures passées par l’atelier',
  seo: {
    title: 'Pare-brise irisé : film caméléon près de Tours | SOLAR CAR 37',
    description: `Film irisé à effet caméléon sur votre pare-brise, posé à Vouvray, à 13 km de Tours : ${colorList}, ${irise}. Ce que dit la loi.`,
  },
  kicker: 'Film de pare-brise · Vouvray, près de Tours',
  h1: 'Pare-brise irisé : *le film à effet caméléon*',
  lead: `Un film transparent posé à l’intérieur du pare-brise, qui renvoie des reflets colorés changeant avec l’angle et la lumière. À l’atelier SOLAR CAR 37, à Vouvray (13,1 km du centre de Tours), il se pose en ${colorList}, pour ${irise}, seul ou avec vos vitres teintées.`,
  photo: {
    id: 'bmw-m2-grise-pare-brise-irise',
    alt: 'BMW M2 grise de trois quarts avant, pare-brise irisé aux reflets bleus et violets',
    focus: '50% 52%',
  },
  proof: [`Film irisé ${irise}, pose comprise`, `${colors.length} couleurs : ${colorList}`, 'Avec des vitres teintées : réservation en ligne'],
  sections: [
    {
      type: 'prose',
      id: 'pare-brise-irise-principe',
      kicker: 'Le principe',
      title: 'Un pare-brise irisé, *qu’est-ce que c’est ?*',
      text: [
        'C’est un film, pas un verre : une fine pellicule transparente découpée à la forme du pare-brise et posée sur sa face intérieure, côté habitacle. Vu de l’extérieur, il renvoie une partie de la lumière en reflets colorés, qui glissent d’une teinte à l’autre quand on tourne autour de la voiture : c’est l’effet « caméléon » qui lui donne son nom.',
        'Sur la BMW M2 en photo, le même film paraît violet de trois quarts avant et bleu vu de côté. Le reflet dépend aussi du ciel, du soleil et de la couleur de la carrosserie : c’est un effet vivant, jamais tout à fait le même d’une heure à l’autre.',
        'Le film irisé se choisit pour son allure. Si vous cherchez avant tout du confort sous le soleil, sans reflet coloré, le film athermique est l’autre film de pare-brise de l’atelier, à ' + athermique + '.',
      ],
      note: 'Les couleurs se prévisualisent sur une voiture en 3D dans le [simulateur des vitres teintées](/vitres-teintees/#simulateur), pare-brise compris.',
    },
    {
      type: 'blocks',
      id: 'pare-brise-irise-couleurs',
      kicker: 'Nuancier',
      title: `${colors.length} couleurs *au choix*`,
      lead: 'La couleur se choisit avec vous, à la réservation ou à l’atelier. Le prix ne change pas d’une couleur à l’autre.',
      items: colorItems,
    },
    {
      type: 'prose',
      id: 'pare-brise-irise-loi',
      kicker: 'Ce que dit la loi',
      title: 'Pare-brise irisé : *est-ce légal ?*',
      text: [
        glazingReminder,
        `C’est le point à connaître avant de choisir : le seuil de ${G.frontMin} % concerne le pare-brise et son film ensemble. Un film irisé est clair, mais il s’ajoute au verre d’origine, qui ne laisse déjà pas passer toute la lumière : sur la plupart des voitures, l’ensemble passe sous ${G.frontMin} %. Seule une mesure sur le véhicule, film posé, permet de conclure ; personne ne peut promettre la conformité sans elle.`,
        // the official wording, read on service-public.gouv.fr (F19459) on 25 December 2026
        'La lumière n’est pas la seule condition : d’après Service-Public, le pare-brise ne doit provoquer « aucune déformation des objets vus par transparence ni aucune modification de leurs couleurs ». Les textes officiels sont en bas de notre [guide de la loi sur les vitres teintées](/guides/vitres-teintees-loi/).',
        'Nous vous le disons avant la pose, et la décision vous revient. Le film reste côté habitacle : le pare-brise lui-même n’est ni percé ni modifié.',
      ],
    },
    {
      type: 'prose',
      id: 'pare-brise-irise-prix',
      kicker: 'Tarif',
      title: `Le prix : *${irise}*, pose comprise`,
      text: [
        `Le film irisé coûte ${irise}, quelle que soit la couleur. Il fait l’objet d’une ligne à part : il s’ajoute à un forfait de vitres teintées, ou se pose seul.`,
        'Avec des vitres teintées, il se réserve en ligne : choisissez votre forfait, ajoutez le film de pare-brise et sa couleur, puis le créneau. Vitres et pare-brise se posent pendant le même rendez-vous de 2 heures.',
        'Seul, le pare-brise se réserve avec l’atelier : envoyez une demande de devis ou appelez le 06 12 04 57 00, et nous fixons le créneau ensemble.',
      ],
      points: [`Film irisé : *${irise}*`, `Film athermique, sans reflet coloré : ${athermique}`, 'Le prix des vitres teintées dépend de la voiture : voyez-le dans le [simulateur](/vitres-teintees/#simulateur)'],
    },
    {
      type: 'steps',
      id: 'pare-brise-irise-pose',
      kicker: 'Déroulé',
      title: 'Comment se pose *un film de pare-brise*',
      lead: 'Les mêmes gestes que pour des vitres teintées, sur la plus grande vitre de la voiture, et la plus bombée.',
      items: [
        {
          title: 'Couleur et conseil',
          text: `Nous choisissons la couleur avec vous et reparlons de la règle des ${G.frontMin} %, avant toute chose.`,
        },
        {
          title: 'Nettoyage minutieux',
          text: 'La face intérieure du pare-brise est lavée, angles et bords de joints compris : une poussière oubliée sous le film resterait visible ensuite.',
        },
        {
          title: 'Découpe et thermoformage',
          text: 'Le film est découpé à la forme du pare-brise, puis mis en forme à la chaleur sur sa face extérieure, pour épouser la courbure sans pli.',
        },
        {
          title: 'Application et marouflage',
          text: 'Il est appliqué sur la face intérieure avec une solution de pose qui permet de l’ajuster, puis la raclette chasse l’eau et l’air vers les bords.',
        },
        {
          title: 'Contrôle et restitution',
          text: 'Le pare-brise est inspecté à la lumière avant que vous repartiez, et nous vous donnons les précautions des jours suivants, le temps que le film sèche.',
        },
      ],
    },
    {
      type: 'prose',
      id: 'pare-brise-irise-depuis-tours',
      kicker: 'Venir de Tours',
      title: 'Un atelier à Vouvray, *à 13 km de Tours*',
      text: [
        'L’atelier SOLAR CAR 37 se trouve à Vouvray, 395 rue des Entrepreneurs, au nord-est de l’agglomération : 13,1 km du centre de Tours par la route, environ 11 minutes sans bouchons. Il est ouvert du lundi au vendredi, de 8 h à 12 h et de 13 h à 17 h ; le plan d’accès est sur la page de [l’atelier](/atelier-vouvray/).',
        'Pour un pare-brise seul, [décrivez votre voiture](/contact/?prestation=vitres-teintees&forfait=pare-brise-irise) (modèle, année, couleur de film souhaitée) ou appelez le 06 12 04 57 00. Pour un pare-brise avec des vitres teintées, la [réservation en ligne](/reservation/) affiche le prix de votre voiture et les créneaux libres.',
      ],
    },
  ],
  faq: [
    {
      q: 'Combien coûte un pare-brise irisé ?',
      a: `Le film irisé coûte ${irise}, pose comprise, quelle que soit la couleur. Il s’ajoute à un forfait de vitres teintées ou se pose seul.`,
    },
    {
      q: 'Un pare-brise irisé est-il légal ?',
      a: `Le pare-brise doit laisser passer au moins ${G.frontMin} % de la lumière, verre et film ensemble. Un film irisé est clair, mais il s’ajoute au verre : sur la plupart des voitures, l’ensemble passe sous ce seuil. Seule une mesure sur le véhicule, film posé, permet de conclure. Le pare-brise ne doit pas non plus modifier les couleurs de ce que l’on voit au travers. En dessous du seuil : amende de ${G.fine} € et retrait de ${G.points} points.`,
    },
    {
      q: 'Quelles couleurs de film irisé proposez-vous ?',
      a: `${colors.length} couleurs : ${colorList}. Le reflet change avec l’angle et la lumière, et le prix est le même pour toutes.`,
    },
    {
      q: 'Peut-on réserver un pare-brise irisé en ligne ?',
      a: 'Oui, avec des vitres teintées : ajoutez le film de pare-brise et sa couleur à votre forfait dans la réservation en ligne. Pour un pare-brise seul, envoyez une demande de devis ou appelez le 06 12 04 57 00.',
    },
    {
      q: 'Combien de temps dure la pose ?',
      a: 'Le pare-brise se pose dans un créneau de 2 heures, le même que des vitres teintées quand les deux sont faits ensemble.',
    },
    {
      q: 'Le film se pose-t-il à l’intérieur ou à l’extérieur ?',
      a: 'À l’intérieur, côté habitacle. Il est seulement mis en forme à la chaleur sur la face extérieure avant la pose, pour épouser la courbure du pare-brise.',
    },
    {
      q: 'Comment entretenir un pare-brise filmé ?',
      a: 'Après le délai de séchage indiqué à la pose, nettoyez la face intérieure avec une microfibre douce et de l’eau savonneuse, ou un produit pour vitres sans ammoniaque. Pas de grattoir ni d’éponge abrasive, et pas de ventouse sur le film.',
    },
  ],
};

