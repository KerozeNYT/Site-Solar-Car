/**
 * More of the guide « ciel-etoile-voiture » (content/guides.js): long-form sections and questions added on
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
    h2: 'Fibre optique ou LED : quelle différence ?',
    after: 'Le principe : la fibre optique',
    p: [
      'La question revient souvent, et la réponse est simple : dans un ciel étoilé, les deux travaillent ensemble. Les LED se trouvent dans le générateur, la source de lumière installée hors de la vue ; la fibre optique conduit cette lumière jusqu’au tissu du pavillon. Une étoile n’est donc pas une petite ampoule, mais la pointe d’une fibre.',
      'Conséquence pratique : aucun fil électrique n’aboutit aux étoiles, et le garnissage ne reçoit que de la lumière. Tout ce qui se règle, la teinte, la luminosité et les animations, se passe dans le générateur.',
      'C’est aussi ce qui donne le rendu recherché : des centaines de points fins, sans spot ni bandeau lumineux apparent au plafond. C’est ce montage, une fibre par étoile insérée dans le ciel de toit d’origine, que nous posons à l’atelier.',
    ],
  },
  {
    // added on 14 December 2026: the names people type (« toit étoilé », « plafond étoilé », « starlight »)
    h2: 'Toit étoilé, plafond étoilé, « starlight » : d’où vient l’idée ?',
    after: 'Le principe : la fibre optique',
    p: [
      'Ciel étoilé, toit étoilé, plafond étoilé ou « starlight » : ces noms désignent la même chose, des points de lumière répartis dans le ciel de toit, la garniture qui habille le pavillon. Rolls-Royce en a fait l’une de ses options les plus connues, sous le nom de Starlight Headliner, ce qui explique le mot anglais que l’on croise souvent.',
      'Le principe, une fibre optique par étoile et un générateur caché, n’est pas réservé aux voitures de grand luxe : il se pose dans le ciel de toit d’origine d’une citadine, d’une berline, d’un coupé ou d’un SUV. C’est ce que montrent la [BMW Série 2](/realisations/bmw-serie-2-ciel-etoile/) et l’[Audi S1](/realisations/audi-s1-ciel-etoile/) passées à l’atelier.',
    ],
  },
  {
    h2: 'Le ciel de toit est-il abîmé par la pose ?',
    after: 'La pose, étape par étape',
    p: [
      'Le ciel étoilé se pose dans le garnissage d’origine de votre voiture : il est déposé, travaillé hors de l’habitacle, puis remis en place, comme chaque garniture démontée. Chaque fibre est collée au dos du garnissage et coupée au ras du tissu, si bien que seule sa pointe affleure.',
      'Une fois posé, il s’entretient simplement : un dépoussiérage léger à la microfibre sèche suffit. Évitez de détremper le tissu ou d’y frotter un produit agressif, car le revêtement du ciel de toit est collé sur son support et l’humidité ne lui réussit pas.',
      'Avant le moindre perçage, nous vérifions trois points avec vous :',
    ],
    list: [
      'l’état du garnissage : les fibres s’y fixent, donc s’il se décolle ou s’affaisse, nous vous en parlons avant de commencer ;',
      'l’emplacement des airbags rideaux, souvent logés le long des bords du pavillon : ces zones restent sans fibre ni perçage ;',
      'les équipements du pavillon (plafonnier, poignées, pare-soleil, console de toit), démontés puis remontés selon le véhicule, et dont le tracé des étoiles tient compte.',
    ],
  },
  {
    h2: 'Couleurs, intensité, commande : ce qui se règle',
    after: 'Les options',
    p: [
      'Le configurateur propose six teintes : blanc pur, blanc chaud, bleu glacier, violet, ambre et rouge. En bicolore, deux d’entre elles se partagent le pavillon. Le choix se fait souvent en regardant l’habitacle : sur la [BMW Série 2 passée à l’atelier](/realisations/bmw-serie-2-ciel-etoile/), les étoiles s’accordent à l’éclairage d’ambiance bleu de l’habitacle ; sur une [Audi S1](/realisations/audi-s1-ciel-etoile/), le pavillon mêle des étoiles blanches, violettes et rouges. Les photos des deux voitures sont sur leur page.',
      'L’intensité va de douce à maximale. Pour rouler de nuit, une lumière modérée garde l’ambiance sans attirer l’œil vers le plafond ; la pleine puissance se savoure plutôt une fois la voiture arrêtée.',
      'Au quotidien, vous allumez, éteignez et dosez la lumière ; couleurs et animations se pilotent aussi lorsque le kit le permet. Le mode de commande (télécommande, application ou interrupteur) dépend du matériel retenu : il figure sur le devis, et nous vous montrons comment vous en servir lors des essais, à la restitution.',
    ],
  },
  {
    // added on 14 December 2026: « prix ciel étoilé voiture », what moves the figure inside the range
    h2: 'Ce qui fait varier le prix d’un ciel étoilé',
    after: 'Le prix',
    p: [
      P.starlight
        ? `La fourchette de ${P.starlight} couvre la plupart des voitures. Ce qui place votre devis plus près du bas ou du haut :`
        : 'Le devis dépend de plusieurs points :',
    ],
    list: [
      'la taille du pavillon : une citadine ou un coupé demande moins de fibres qu’un break ou un SUV pour la même densité ;',
      'le nombre d’étoiles, de 150 à 1 200 dans le simulateur : chaque étoile est une fibre posée à la main ;',
      'les options : deux couleurs, scintillement, étoiles filantes ou constellation, selon le kit retenu ;',
      'le toit : un toit ouvrant ou panoramique, son cadre et les équipements du pavillon (plafonnier, poignées, console) changent la surface à habiller et le démontage ;',
      'le mode de commande du kit (télécommande, application ou interrupteur), indiqué sur le devis.',
    ],
  },
  {
    // added on 9 December 2026: many searches are for a kit; same facts as the sections above
    h2: 'Kit à poser soi-même ou pose en atelier ?',
    after: 'Le prix',
    p: [
      'Des kits de fibre optique se vendent au détail, et le principe de la pose reste le même : déposer le ciel de toit, le percer point par point, coller chaque fibre, la couper au ras du tissu, puis raccorder le générateur. Le matériel n’est donc qu’une partie du travail : l’essentiel se joue dans la dépose du garnissage et dans plusieurs centaines de perçages, qui sont définitifs.',
      'Avant de vous lancer seul, posez-vous les trois questions que nous réglons avant le moindre trou : le garnissage est-il assez sain pour retenir les fibres, où passent les airbags rideaux le long du pavillon, et quels équipements (plafonnier, poignées, pare-soleil, console de toit) faut-il démonter puis remonter ?',
      'À l’atelier, la densité, le tracé et l’éventuelle constellation sont validés avec vous avant le perçage, et les essais se font ensemble à la restitution. Les photos de la [BMW Série 2](/realisations/bmw-serie-2-ciel-etoile/) et de l’[Audi S1](/realisations/audi-s1-ciel-etoile/) montrent le résultat, allumé.',
    ],
  },
  {
    h2: 'Quelles voitures, et combien d’étoiles ?',
    p: [
      'Le simulateur couvre toutes les catégories, du coupé à l’utilitaire. Sur le véhicule réel, la faisabilité dépend surtout de la construction du pavillon. Un toit ouvrant ou panoramique et son cadre occupent une partie de la surface : les étoiles se placent sur le garnissage restant, et le rideau comme le mécanisme doivent continuer à fonctionner normalement. Un coupé à toit fixe se traite comme les autres voitures ; un cabriolet à capote souple s’étudie au cas par cas.',
      'La densité se raisonne ensuite sur la surface réellement habillée. Le simulateur va de 150 à 1 200 étoiles ; voici quelques repères pour choisir.',
    ],
    table: {
      caption: 'Repères de densité selon la taille du pavillon, d’après les nombres d’étoiles du simulateur',
      head: ['', 'Ciel léger (150 à 300)', 'Ciel équilibré (450 à 600)', 'Ciel dense (800 à 1 200)'],
      rows: [
        ['Rendu', 'Points espacés, beaucoup de noir entre eux', 'Ciel régulier, rempli sans être chargé', 'Voûte serrée, proche d’une Voie lactée'],
        ['Petit pavillon (coupé, citadine)', 'Adapté', 'Adapté', 'À doser : le ciel se densifie vite'],
        ['Grand pavillon (break, SUV, utilitaire)', 'Peut sembler clairsemé', 'Adapté', 'Adapté'],
        ['Avec une constellation', 'Elle se détache nettement', 'Elle reste bien lisible', 'Elle se fait plus discrète'],
      ],
    },
  },
  {
    h2: 'Préparer votre demande de devis',
    p: [
      'La pose demande de déposer le ciel de toit : elle se fait donc à [l’atelier de Vouvray](/atelier-vouvray/), à une dizaine de kilomètres au nord-est de Tours, et la date de prise en charge se convient ensemble. Le devis reprend toute la configuration (nombre d’étoiles, couleurs, effets, kit et mode de commande) ainsi que la durée d’immobilisation, qui dépend du modèle et des équipements à démonter.',
      'Pour un chiffrage précis dès le premier échange, joignez à votre [demande de devis](/contact/) :',
    ],
    list: [
      'la configuration composée dans le [simulateur du ciel étoilé](/ciel-etoile/), ou une simple description de l’ambiance souhaitée ;',
      'le modèle et l’année du véhicule ;',
      'une photo du pavillon, et du toit ouvrant ou panoramique s’il y en a un ;',
      'la constellation qui vous tente, le cas échéant : son emplacement se valide avec vous avant le perçage.',
    ],
  },
  {
    h2: 'Offrir un ciel étoilé',
    p: [
      `Un ciel étoilé fait un beau cadeau, mais il se compose avec la voiture sous les yeux : densité, couleurs et constellation se décident avant le perçage. Le plus simple est d’offrir une [carte cadeau](/carte-cadeau/) : de ${giftCard.min} à ${big(giftCard.max)} €, elle se dépense sur toutes les prestations de l’atelier, ciel étoilé compris, en une ou plusieurs fois, pendant ${giftCard.months} mois.`,
      'Le bénéficiaire compose ensuite son ciel dans le simulateur et nous l’envoie avec sa demande de devis. S’il souhaite aussi un habitacle plus intime, des vitres teintées à l’arrière peuvent figurer sur le même devis.',
    ],
  },
];
// NEW FAQ entries only (3 to 5), plain text: no markdown, no links
export const faq = [
  {
    q: 'Peut-on poser un kit de ciel étoilé soi-même ?',
    a: 'Le principe est le même qu’en atelier : déposer le ciel de toit, le percer point par point, coller puis couper chaque fibre, raccorder le générateur. Les perçages sont définitifs et les airbags rideaux longent souvent les bords du pavillon : ce sont les deux points à ne pas improviser. À l’atelier, le tracé est validé avec vous avant le premier trou.',
  },
  {
    q: 'Ciel étoilé, toit étoilé, plafond étoilé : est-ce la même chose ?',
    a: 'Oui : les trois noms, comme le mot anglais « starlight », désignent des points de lumière en fibre optique répartis dans le ciel de toit de la voiture, éclairés par un générateur à LED caché.',
  },
  {
    q: 'Où faire poser un ciel étoilé près de Tours ?',
    a: 'À l’atelier SOLAR CAR 37, 395 rue des Entrepreneurs à Vouvray, à 13 km du centre de Tours (environ 11 minutes sans bouchons). Il est ouvert du lundi au vendredi, de 8 h à 12 h et de 13 h à 17 h. La pose se fait sur devis : envoyez votre configuration depuis le simulateur ou décrivez votre projet.',
  },
  {
    q: 'Peut-on voir le rendu avant la pose ?',
    a: 'Oui : le simulateur permet de composer votre pavillon (nombre d’étoiles, couleurs, intensité, scintillement, étoiles filantes, constellation) et de comparer le rendu allumé et éteint. La configuration part ensuite avec votre demande de devis ; la disponibilité de chaque option dépend du kit posé et figure sur le devis.',
  },
  {
    q: 'Un ciel étoilé convient-il à un SUV ou à un utilitaire ?',
    a: 'Le simulateur couvre toutes les catégories, du coupé à l’utilitaire. Sur un grand pavillon, prévoyez assez d’étoiles : un ciel léger peut y sembler clairsemé, alors qu’une densité équilibrée ou dense le remplit. Comme pour toute voiture, la faisabilité se confirme après étude du toit et de ses équipements.',
  },
  {
    q: 'Peut-on réserver la pose d’un ciel étoilé en ligne ?',
    a: 'Non : la réservation en ligne concerne les vitres et les feux teintés. Le ciel étoilé est établi sur devis. Envoyez votre configuration ou décrivez votre projet, nous revenons vers vous avec un chiffrage, puis la date de prise en charge se fixe ensemble.',
  },
  {
    q: 'À quoi ressemble le pavillon quand le ciel est éteint ?',
    a: 'Chaque fibre est coupée au ras du garnissage et seule sa pointe affleure. Les points restent présents sur le tissu, même éteints, et le demeurent si vous cessez d’utiliser le ciel. C’est pourquoi la densité et le tracé sont validés avec vous avant le perçage.',
  },
];
