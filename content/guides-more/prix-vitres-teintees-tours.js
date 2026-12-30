/**
 * More of the guide « prix-vitres-teintees-tours » (content/guides.js): long-form sections and questions added on
 * 30 November 2026, merged into the guide by content/guides.js (`after`: the heading of the
 * existing section they follow, else at the end).
 *
 * Facts come from content/pricing.js, content/regulation.js, content/booking.js and
 * content/offers.js only. The film's maker is not named (as on the window tint page); its data
 * sheet figures are given as the maker's. Paragraphs and list items accept [links](/path/) and
 * *emphasis*; FAQ answers are plain text.
 */
import { priceText as P, tint, vehicleTypes } from '../pricing.js';
import { glazing as G } from '../regulation.js';
import { giftCard, premium } from '../offers.js';
import { bookingRules } from '../booking.js';

/** 1000 -> « 1 000 » */
const big = (n) => n.toLocaleString("fr-FR");
// NEW sections only, in the order they should appear after the existing ones; `after` (optional) = the exact h2 of the existing section to insert after, else appended at the end
export const sections = [
  {
    h2: 'Le tableau des prix : arrière seul ou voiture complète',
    after: 'Nos tarifs indicatifs',
    p: [
      'Deux forfaits couvrent l’essentiel des demandes : le « 3/4 arrière » (vitres des portes arrière, custodes et lunette) et le forfait complet, qui ajoute les deux vitres avant. Le pare-brise n’est compris dans aucun des deux : il se chiffre à part.',
      'La [Tesla Model 3](/vitres-teintees-tesla-model-3/) a ses propres lignes : sa grande lunette remonte jusqu’au toit vitré, et vous choisissez de la teinter jusqu’à la bande foncée d’usine, soit environ la moitié, ou en entier. Feux, phares, pare-brise, ciel étoilé : [tous nos tarifs](/tarifs/) sont réunis sur une page.',
    ],
    table: {
      caption: 'Vitres teintées : prix nets, film nano-céramique et pose compris (TVA non applicable, art. 293 B du CGI)',
      head: ['Véhicule', '3/4 arrière', 'Complet (avec les 2 vitres avant)'],
      rows: [
        ...vehicleTypes.map((v) => [v.label, tint.rearPackage[v.id] + ' €', tint.rearPackage[v.id] + tint.frontWithRear + ' €']),
        ['Tesla Model 3, lunette jusqu’à la teinte d’origine', `${tint.rearPackage.berline} €`, `${tint.rearPackage.berline + tint.frontWithRear} €`],
        ['Tesla Model 3, lunette entière', `${tint.rearPackage.berline + tint.wholeRearWindow} €`, `${tint.rearPackage.berline + tint.frontWithRear + tint.wholeRearWindow} €`],
      ],
    },
  },
  {
    h2: 'Dans quelle catégorie entre votre voiture ?',
    after: 'Nos tarifs indicatifs',
    p: ['La catégorie dépend du nombre, de la taille et de la forme des vitres, pas de la marque. Quelques repères :'],
    list: [
      'petite citadine et citadine : Fiat 500, Peugeot 208, Renault Clio, Audi A3, BMW Série 1 ;',
      'berline : BMW Série 3, Peugeot 508, et les coupés à grande lunette comme l’Audi A5 Coupé ;',
      'coupé / cabriolet : les petits modèles, comme la BMW Série 2 Coupé, l’Audi TT ou la Mini Cabrio ;',
      'break : Audi A6 Avant, Peugeot 308 SW, BMW Série 3 Touring ;',
      'monospace, SUV et 4×4 : Renault Espace, BMW X5, Peugeot 3008, Volkswagen Tiguan ;',
      'utilitaire : Volkswagen Transporter, Renault Trafic, Mercedes Vito.',
    ],
  },
  {
    h2: 'Custodes, pare-brise, Tesla : les autres options',
    after: 'Vitres avant et pare-brise',
    p: ['Certaines demandes sortent des deux forfaits :'],
    list: [
      `les deux vitres avant et les deux petites vitres de custode, sans le reste de l’arrière : ${tint.frontQuarters} €, quel que soit le véhicule ;`,
      `le film de pare-brise irisé, à effet caméléon bleu-violet, bleu, jaune doré ou rouge : ${P.windshield('irise')} ; comme le film athermique, il reste soumis à la règle des ${G.frontMin} %, à vérifier par une mesure (voir la page [pare-brise irisé](/pare-brise-irise/)) ;`,
      `la lunette entière de la Tesla Model 3 : ${tint.wholeRearWindow} € de plus que le forfait berline, et la voiture reste la journée à l’atelier ;`,
      'une seule vitre, par exemple après le remplacement d’une vitre cassée : sur devis, dans la teinte des autres ;',
      'le toit vitré et le Peugeot RCZ : un forfait spécifique, établi sur devis, qui ne se réserve pas en ligne.',
    ],
  },
  {
    h2: 'Ce que comprend le prix',
    after: 'Ce qui fait varier le prix',
    p: ['Le prix affiché couvre tout le travail sur les vitres traitées :'],
    list: [
      'le film : un [nano-céramique](/guides/film-nano-ceramique/), le seul que nous posons, sans métal, qui rejette 85 % des infrarouges quelle que soit la teinte ;',
      'le nettoyage et le dégraissage de chaque vitre, joints compris ;',
      'la découpe à la forme exacte de chaque vitre, et la mise en forme à la chaleur des vitrages bombés, la lunette en particulier ;',
      'la pose, le marouflage et le contrôle de chaque vitre à la lumière avant de vous rendre la voiture ;',
      'le certificat de pose remis à la fin : la teinte de chaque vitre, la fiche technique du film, les conseils d’entretien ;',
      'la garantie à vie sur le film et sur la pose, pour toute la durée où vous gardez le véhicule.',
    ],
  },
  {
    h2: 'Pourquoi une pose très bon marché peut coûter plus cher',
    after: 'Ce qui fait varier le prix',
    p: [
      'Un prix bas se fait souvent sur le film : beaucoup de centres posent encore des films métallisés, moins chers à l’achat. Avant de comparer deux prix, demandez donc la référence du film, ses valeurs (lumière transmise, rejet de chaleur, UV) et ce que couvre la garantie, car une économie au départ peut coûter cher ensuite :',
    ],
    list: [
      'un film bas de gamme qui se décolore et vire au violet avec les années ;',
      'un film métallisé qui gêne le GPS, le téléphone ou le badge de télépéage ;',
      'des bulles ou un bord qui se décolle, à reprendre à vos frais faute de garantie ;',
      'pour refaire, la dépose de l’ancien film et de sa colle, qui allonge l’intervention ;',
      `à l’avant, un film trop foncé : ${G.fine} € d’amende et ${G.points} points en moins.`,
    ],
  },
  {
    h2: 'Acompte et réservation en ligne',
    p: [
      'Les vitres teintées se réservent sur la [page de réservation](/reservation/) : véhicule, forfait, film de pare-brise éventuel, puis le jour et l’heure ; le total s’affiche avant de payer. La teinte se choisit avec nous le jour du rendez-vous.',
      `Pour bloquer le créneau, vous réglez un acompte de ${Math.round(bookingRules.depositRate * 100)} % du total, ou la totalité si vous préférez ; le reste se règle à l’atelier. Un empêchement ? Prévenez-nous au moins ${bookingRules.moveHours} h avant : nous fixons une nouvelle date et l’acompte est conservé. En cas d’absence ou d’annulation de dernière minute, il n’est pas remboursé.`,
    ],
    list: [
      'du lundi au vendredi, quatre départs par jour : 8 h, 10 h, 13 h et 15 h ;',
      'une seule voiture par créneau : la pose prend environ deux heures, pare-brise compris ;',
      'la lunette entière d’une Tesla Model 3 demande la journée : dépôt à 8 h, restitution à 17 h ;',
      'un rendez-vous se réserve de 48 h à environ six mois à l’avance.',
    ],
  },
  {
    h2: 'Offrir des vitres teintées : la carte cadeau',
    p: [
      `La [carte cadeau](/carte-cadeau/) s’achète sur le site ou à l’atelier, de ${giftCard.min} € à ${big(giftCard.max)} € : ${giftCard.amounts.join(', ')} € ou le montant de votre choix. Valable ${giftCard.months} mois à compter de l’achat, elle se dépense sur toutes nos prestations, en une ou plusieurs fois ; pour des vitres teintées, son code se saisit au paiement de la réservation en ligne.`,
      `Pour vous-même, la carte [SOLAR CAR Premium](/premium/) coûte ${String(premium.price).replace('.', ',')} € par an et donne −${premium.percent} % sur toutes les prestations. Elle se combine avec une carte cadeau, pas avec un code promo ni un code de parrainage.`,
    ],
  },
  {
    h2: 'Vous venez de Tours ?',
    p: [
      'L’atelier est à Vouvray, dans la zone d’activités de l’Étang Vignon, à 13 km de Tours : on rejoint la rive droite de la Loire, on suit le quai jusqu’à Vouvray, puis la route de Monnaie jusqu’à la zone. Les prix sont les mêmes, sans supplément de distance, et vous repartez avec la voiture le jour même.',
      'Le trajet détaillé et les questions des conducteurs tourangeaux sont sur la page [vitres teintées à Tours](/vitres-teintees/#atelier-touraine).',
    ],
  },
];
// NEW FAQ entries only (3 to 5), plain text: no markdown, no links
export const faq = [
  {
    q: 'Combien coûtent des vitres teintées sur un SUV ?',
    a: `Le forfait 3/4 arrière (vitres latérales arrière, custodes et lunette) est à ${tint.rearPackage.suv} € pour un monospace, un SUV ou un 4×4, et à ${tint.rearPackage.suv + tint.frontWithRear} € avec les deux vitres avant. Film nano-céramique et pose compris, toutes les teintes au même prix.`,
  },
  {
    q: 'Le pare-brise est-il compris dans le forfait complet ?',
    a: `Non. Le forfait complet couvre les vitres latérales et la lunette. Le film de pare-brise se chiffre à part : ${P.windshield('athermique')} en film athermique, ${P.windshield('irise')} en film irisé. La règle des ${G.frontMin} % de lumière s’applique au pare-brise, film compris : seule une mesure, film posé, permet de la vérifier.`,
  },
  {
    q: 'La garantie est-elle comprise dans le prix ?',
    a: 'Oui. Le film et la pose sont garantis à vie, pour toute la durée où vous gardez le véhicule : décollement, bulles, délaminage, craquelures ou virage de la teinte au violet. En cas de défaut couvert, la vitre est reprise ou le film remplacé gratuitement à l’atelier, sur présentation du certificat de pose.',
  },
  {
    q: 'Y a-t-il un supplément quand on vient de Tours ?',
    a: 'Non : les prix sont les mêmes, sans supplément de distance. L’atelier est à Vouvray, à 13 km de Tours, et la pose se fait dans la journée.',
  },
];
