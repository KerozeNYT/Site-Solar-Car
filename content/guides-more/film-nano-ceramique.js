/**
 * More of the guide « film-nano-ceramique » (content/guides.js): long-form sections and questions added on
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
    h2: 'Que veut dire « nano-céramique » ?',
    after: 'Trois grandes familles de films',
    p: [
      'Le mot décrit ce que contient le film : un polyester multicouche dans lequel sont dispersées des particules céramiques de taille nanométrique. Ce sont elles qui filtrent une part du rayonnement infrarouge, sans aucune couche de métal.',
      'La différence se voit. Un film teinté dans la masse assombrit la vitre mais agit moins sur la chaleur, à teinte égale. Un film métallisé renvoie l’énergie grâce au métal, avec un reflet miroir. Le nano-céramique garde un aspect neutre et peu réfléchissant : la vitre paraît teintée, pas chromée.',
      'À l’atelier, nous ne posons que ce type de film, un nano-céramique haut de gamme, en six teintes, de 70 % à 5 %. Elles se comparent à l’atelier, échantillons en main ; le prix pour votre véhicule s’affiche dans le simulateur de la page [vitres teintées](/vitres-teintees/).',
    ],
  },
  {
    h2: 'IRR et TSER : deux chiffres, deux choses différentes',
    after: 'Lire une fiche technique',
    p: ['Deux sigles reviennent sur toutes les fiches techniques de films solaires. Ils ne mesurent pas la même chose :'],
    list: [
      'IRR (rejet infrarouge) : la part des infrarouges arrêtée par le film. Sur notre film, 85 %, quelle que soit la teinte : ce sont les particules céramiques qui travaillent, pas la couleur ;',
      'TSER (rejet d’énergie solaire totale) : la part de toute l’énergie du soleil qui n’entre pas, lumière visible comprise. Elle augmente quand la teinte fonce, puisqu’un film plus sombre arrête aussi davantage de lumière : de 43 % en teinte 70 % jusqu’à 67 % en teinte 5 %.',
    ],
  },
  {
    h2: 'Teinte par teinte : ce que garde le film',
    after: 'Lire une fiche technique',
    p: [
      'Pour les infrarouges, la teinte ne change rien : un film clair garde le même rejet infrarouge qu’un noir profond. Pour l’énergie totale, chaque cran plus foncé ajoute quelques points. Choisissez donc la teinte pour l’intimité, le rendu et la visibilité de nuit ; notre guide pour [choisir sa teinte](/guides/choisir-teinte-vitres/) les détaille une à une.',
      `Toutes ces valeurs sont celles du film seul : sur la voiture, elles varient avec le vitrage d’origine (verre teinté d’usine, épaisseur). À l’avant, où vitre et film doivent laisser passer ensemble au moins ${G.frontMin} % de la lumière, même la teinte 70 % fait en général descendre le vitrage sous ce seuil.`,
      'Le détail, teinte par teinte, d’après le fabricant. Le nom de la teinte est arrondi : la lumière réellement transmise par le film seul figure dans la deuxième colonne.',
    ],
    table: {
      caption: 'Notre film : valeurs indicatives de la fiche technique du fabricant, film seul',
      head: ['Teinte (référence)', 'Lumière visible transmise', 'Énergie solaire rejetée (TSER)', 'Infrarouges rejetés (IRR)', 'UV bloqués'],
      rows: [
        ['70 % (230 C)', '70 %', '43 %', '85 %', '99 %'],
        ['50 % (250 C)', '54 %', '50 %', '85 %', '> 99 %'],
        ['35 % (265 C)', '40 %', '54 %', '85 %', '> 99 %'],
        ['25 % (275 C)', '24 %', '60 %', '85 %', '> 99 %'],
        ['15 % (285 C)', '16 %', '63 %', '85 %', '> 99 %'],
        ['5 % (295 C)', '5 %', '67 %', '85 %', '99 %'],
      ],
    },
  },
  {
    h2: 'Les UV filtrés, même en teinte claire',
    after: 'Lire une fiche technique',
    p: [
      'Le film bloque 99 % des UV dans la teinte la plus claire comme dans la plus foncée, et plus de 99 % dans les teintes intermédiaires, d’après le fabricant. Une teinte 70 %, à peine perceptible, bloque donc autant d’UV qu’un 5 %.',
      'Pour les passagers, c’est une peau mieux protégée sur les longs trajets, appréciable pour les enfants assis à l’arrière. Pour la voiture, des sièges, des plastiques et un tableau de bord qui vieillissent moins vite au soleil.',
    ],
  },
  {
    h2: 'Téléphone, GPS, télépéage : aucune gêne',
    after: 'Lire une fiche technique',
    p: [
      'Les couches de métal d’un film métallisé peuvent gêner les ondes qui traversent la vitre : réception du téléphone, GPS, radio, badge de télépéage, et même certaines clés mains libres.',
      'Le nano-céramique ne contient pas de métal : aucune gêne pour le téléphone, le GPS, la radio ou le télépéage. Vous teintez la lunette et les vitres arrière sans vous soucier de la réception de vos appareils, et sans effet miroir sur les vitres.',
    ],
  },
  {
    h2: 'Une teinte qui ne vire pas, garantie à vie',
    p: [
      'Avec les années, certains films bas de gamme se décolorent et tirent vers le violet. La teinte du nano-céramique reste stable, et la garantie couvre expressément la décoloration et le virage au violet.',
      'Le film et la pose sont garantis à vie, pour toute la durée où vous gardez le véhicule. En cas de défaut couvert, la vitre est reprise ou le film remplacé gratuitement à l’atelier, sur présentation du certificat de pose. La garantie couvre :',
    ],
    list: [
      'pour le film : décollement ou perte d’adhérence, bulles ou cloques, délaminage, craquelures, décoloration ou virage de la teinte ;',
      'pour la pose : bulle ou décollement en bordure apparus après la pose, défaut de découpe, poussière ou impureté gênante sous le film.',
    ],
  },
  {
    h2: 'Les premiers jours et l’entretien',
    p: ['Un film bien traité dure. La garantie ne couvre d’ailleurs ni les rayures et coupures dues à l’usage (bagues, boucles de ceinture, chargement, animaux), ni un nettoyage avec un produit abrasif ou ammoniaqué, ni le bris ou le remplacement de la vitre. Les bons réflexes, repris sur le certificat de pose :'],
    list: [
      'ne descendez pas les vitres pendant 3 à 4 jours, le temps que le film sèche ;',
      'un léger voile ou de petites gouttelettes peuvent apparaître quelques jours : c’est l’eau de pose qui s’évacue, ils disparaissent seuls ;',
      'attendez 7 jours avant le premier nettoyage, puis utilisez une microfibre douce et un produit sans ammoniaque ;',
      'jamais de grattoir ni d’éponge abrasive sur les vitres teintées.',
    ],
  },
  {
    h2: 'Voir le film avant de choisir, à Vouvray',
    p: [
      `Une fiche technique ne remplace pas l’œil. À l’atelier de Vouvray, près de Tours, nous comparons les teintes sur votre voiture, à la lumière du jour. Le prix ne dépend pas de la teinte : le 3/4 arrière démarre à ${P.tintFrom} selon la catégorie, film nano-céramique et pose compris.`,
      'Pour la suite : tous les [prix des vitres teintées](/guides/prix-vitres-teintees-tours/), l’accès à [l’atelier](/atelier-vouvray/), ou directement la [réservation en ligne](/reservation/).',
    ],
  },
];
// NEW FAQ entries only (3 to 5), plain text: no markdown, no links
export const faq = [
  {
    q: 'Quel film nano-céramique posez-vous ?',
    a: 'Un film nano-céramique haut de gamme : un polyester multicouche à particules nanocéramiques, sans métal. C’est le seul film que nous posons, en six teintes, de 70 % à 5 %. Sa référence et sa fiche technique vous sont remises avec le devis.',
  },
  {
    q: 'Le rejet de chaleur change-t-il avec la teinte ?',
    a: 'Le rejet infrarouge, non : 85 % pour toutes les teintes de notre film. L’énergie solaire totale rejetée augmente quand la teinte fonce : 43 % en teinte 70 %, jusqu’à 67 % en teinte 5 %, d’après la fiche du fabricant pour le film seul.',
  },
  {
    q: 'Un film nano-céramique clair protège-t-il des UV ?',
    a: 'Oui : d’après le fabricant, notre film bloque 99 % des UV en teinte 70 %, la plus claire, et plus de 99 % dans les teintes intermédiaires. Le filtrage des UV ne dépend pas seulement de la noirceur du film.',
  },
  {
    q: 'Le film peut-il virer au violet avec le temps ?',
    a: 'Le nano-céramique garde une teinte stable. Une décoloration ou un virage au violet serait de toute façon couvert : le film et la pose sont garantis à vie, tant que vous gardez le véhicule.',
  },
  {
    q: 'Combien coûte un film nano-céramique posé ?',
    a: `C’est le seul film que nous posons : le prix affiché est le sien, pose comprise, à partir de ${P.tintFrom} pour le 3/4 arrière selon la catégorie du véhicule. Toutes les teintes sont au même prix.`,
  },
];
