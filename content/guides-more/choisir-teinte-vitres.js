/**
 * More of the guide « choisir-teinte-vitres » (content/guides.js): long-form sections and questions added on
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
    h2: 'Vitres déjà surteintées d’usine : partir d’un verre foncé',
    after: 'Que veut dire le pourcentage d’une vitre teintée ?',
    p: [
      'Si vos vitres arrière sont déjà foncées d’origine, le film vient s’ajouter à cette teinte : à pourcentage égal, la vitre paraîtra plus sombre que sur une voiture aux vitres claires. Pour obtenir un rendu donné, un film plus clair peut donc suffire.',
      'Le film garde tout son intérêt côté confort : une vitre surteintée d’usine assombrit la vue, mais n’agit pas toujours beaucoup sur la chaleur. Cas particulier, la [Tesla Model 3](/vitres-teintees-tesla-model-3/) : le haut de sa grande lunette est déjà foncé d’usine, et nous la teintons soit jusqu’à cette bande, soit en entier.',
    ],
  },
  {
    h2: 'Teinte par teinte : intimité, vision de nuit et chaleur',
    after: 'Le rendu de chaque teinte',
    p: [
      'Chaque teinte vue sous trois angles : ce que les autres voient, ce que vous voyez une fois la nuit tombée, et la part de l’énergie du soleil que le film garde dehors.',
    ],
    table: {
      caption: 'Notre film nano-céramique : énergie solaire rejetée d’après la fiche technique du fabricant, pour le film seul ; sur le véhicule, les valeurs varient avec le vitrage d’origine.',
      head: ['Teinte', 'Intimité à l’arrière', 'Depuis l’habitacle, de nuit', 'Énergie solaire rejetée'],
      rows: [
        ['5 %', 'Maximale', 'On distingue surtout les éclairages', '67 %'],
        ['15 %', 'Très forte', 'Plus sombre dès le crépuscule', '63 %'],
        ['25 %', 'Forte', 'Un peu plus clair qu’en 15 %', '60 %'],
        ['35 %', 'Moyenne', 'Luminosité proche de l’origine', '54 %'],
        ['50 %', 'Légère', 'Presque aucune différence', '50 %'],
        ['70 %', 'Quasi nulle', 'Aucune gêne visuelle', '43 %'],
      ],
    },
  },
  {
    h2: 'Quelle teinte selon votre usage ?',
    after: 'Visibilité de nuit et marche arrière',
    p: ['Avant de regarder les échantillons, pensez à la façon dont vous utilisez la voiture. Nos repères pour les vitres arrière :'],
    list: [
      '*enfants à l’arrière* : 15 % à 35 % ; le soleil est atténué, les enfants voient encore dehors, et le film filtre les UV quelle que soit la teinte ;',
      '*matériel ou bagages à bord* : 5 % ou 15 % ; ce qui ne se voit pas attire moins l’attention, un argument pour les professionnels, utilitaires compris ;',
      '*beaucoup de route de nuit* : 25 % à 35 % ; la lunette reste plus lisible en marche arrière qu’avec un 5 % ou un 15 %, et l’éblouissement des phares dans le rétroviseur est adouci ;',
      '*un chien sur la banquette* : quelle que soit la teinte, ses griffes peuvent rayer le film, posé côté habitacle, et ces rayures ne sont pas couvertes par la garantie ;',
      '*le look avant tout* : sur une carrosserie blanche, des vitres noires donnent le contraste le plus marqué, comme sur ce [break Mercedes-AMG C 63](/realisations/mercedes-c63-break-vitres-teintees/) ; sur une teinte foncée, elles affinent la silhouette ; voyez nos [réalisations](/realisations/) ;',
      '*du confort sans assombrir* : 50 % ou 70 %, contre le soleil rasant et la chaleur, sans changer l’aspect de la voiture.',
    ],
  },
  {
    h2: 'Chaleur et UV : ce que filtre notre film',
    after: 'La chaleur ne dépend pas que de la teinte',
    p: [
      'À l’atelier, nous posons un seul film, un nano-céramique. Sur la fiche technique du fabricant, le rejet des infrarouges, la part du rayonnement qui chauffe l’habitacle, est de 85 % pour toutes les teintes, du 70 % au 5 %. Les UV sont bloqués à 99 % au moins, là encore quelle que soit la teinte.',
      'Ce qui change avec le pourcentage, c’est l’énergie solaire totale rejetée, d’après la même fiche : 43 % pour le film à 70 %, jusqu’à 67 % pour le 5 %. Une vitre plus foncée garde donc un peu plus de chaleur dehors, mais un film clair n’est pas pour autant inefficace contre le soleil.',
      'En pratique, choisissez la teinte pour l’intimité et le rendu, pas pour la chaleur seule. Le fonctionnement des particules céramiques est expliqué dans notre guide sur le [film nano-céramique](/guides/film-nano-ceramique/).',
    ],
  },
  {
    h2: 'Arrière foncé, avant d’origine : la combinaison la plus demandée',
    after: 'À l’avant : la règle des 70 %',
    p: [
      'La configuration que l’on nous demande le plus : le forfait 3/4 arrière (vitres des portes arrière, custodes et lunette) dans une teinte foncée, les vitres avant laissées d’origine. Passagers, sièges enfants et coffre sont à l’abri des regards, et le conducteur garde la même vision sur les côtés.',
      `Pour traiter aussi l’avant contre la chaleur, seul un film très clair est envisageable, et seulement si la mesure sur votre voiture montre que le vitrage reste au-dessus de ${G.frontMin} %. Les deux vitres avant s’ajoutent alors au forfait arrière pour ${P.tintFrontWithRear}. Les règles vitre par vitre sont détaillées dans notre guide [vitres teintées et loi](/guides/vitres-teintees-loi/).`,
      'Toutes les teintes étant au même prix, le budget n’entre pas dans le choix : le tarif dépend seulement du véhicule et des vitres traitées.',
    ],
  },
  {
    h2: 'Comparer les teintes à l’atelier, près de Tours',
    p: [
      'Les photos de nos réalisations permettent un premier tri ; pour décider, rien ne vaut l’échantillon posé sur votre propre vitre. Nous les comparons avec vous à l’atelier de la ZA de l’Étang Vignon, à Vouvray, à 13 km de Tours, ouvert du lundi au vendredi, de 8 h à 12 h et de 13 h à 17 h. Accès et plan sont sur la page de [l’atelier](/atelier-vouvray/), et les vitres teintées se [réservent en ligne](/reservation/).',
      'Quelques conseils pour bien comparer :',
    ],
    list: [
      'regardez chaque échantillon depuis l’extérieur, à quelques pas, puis assis à l’arrière : ce sont deux rendus différents ;',
      'comparez à la lumière du jour, qui montre la teinte telle qu’elle sera ;',
      'pensez à vos trajets de nuit et à vos manœuvres de parking, pas seulement au rendu en plein soleil ;',
      'si vos vitres sont surteintées d’usine, jugez sur votre vitre, pas sur un verre clair.',
    ],
  },
];
// NEW FAQ entries only (3 to 5), plain text: no markdown, no links
export const faq = [
  {
    q: 'Faut-il choisir la teinte au moment de réserver ?',
    a: 'Non. Vous réservez le véhicule et la formule ; la teinte se choisit avec nous le jour du rendez-vous, échantillons en main. Elle ne change pas le prix : toutes les teintes sont au même tarif.',
  },
  {
    q: 'La teinte va-t-elle virer au violet avec les années ?',
    a: 'Pas avec le film nano-céramique que nous posons : sa teinte reste neutre et stable dans le temps. La décoloration et le virage au violet font partie des défauts couverts par sa garantie à vie, valable pendant toute la durée de détention du véhicule.',
  },
  {
    q: 'Peut-on changer de teinte plus tard ?',
    a: 'Oui. L’ancien film se retire à l’atelier avec ses résidus de colle, puis un nouveau film peut être posé dans la teinte voulue. Sur la lunette, la dépose demande une attention particulière pour préserver les filaments du dégivrage. Cette dépose allonge l’intervention et figure sur le devis.',
  },
  {
    q: 'Une teinte plus foncée protège-t-elle mieux des UV ?',
    a: 'Non : avec notre film, les UV sont bloqués à 99 % au moins dans toutes les teintes, du plus clair au plus foncé. Une teinte claire protège donc elle aussi la peau des passagers, les sièges et le tableau de bord.',
  },
];
