/**
 * More of the guide « feux-teintes-legal » (content/guides.js): long-form sections and questions added on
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
    h2: 'Film, vernis ou peinture : ce qui est posé sur le feu',
    after: 'Des feux homologués, qui doivent rester visibles',
    p: [
      'À l’atelier, nous ne peignons pas les optiques et n’y pulvérisons pas de vernis teinté : nous posons un film transparent légèrement foncé, découpé à la forme exacte du feu, posé à sec ou à l’eau selon le matériau, puis chauffé pour épouser ses courbes. Le feu garde sa forme, ses ampoules et sa couleur rouge ou orange ; seul le verre, vu de l’extérieur, paraît plus sombre.',
      'Le grand avantage d’un film, c’est qu’il se retire. Il ne change rien, en revanche, à la règle rappelée plus haut : un feu filmé émet moins de lumière, et ce sont justement sa couleur et son intensité que l’homologation encadre.',
    ],
  },
  {
    h2: 'Faut-il retirer le film avant le contrôle technique ?',
    after: 'Contrôle technique et contrôles routiers',
    p: [
      'Nous ne pouvons pas vous promettre qu’un feu filmé passera un contrôle sans remarque : un film atténue toujours la lumière, et plus il est foncé, plus le risque d’être relevé augmente. Après la pose, nous allumons les feux avec vous pour juger leur visibilité ; ce contrôle à l’œil ne prouve pas la conformité. Tarifs et déroulé sont sur la page [feux arrière teintés](/feux-arriere-teintes/).',
      'Si un contrôle approche et que vous préférez présenter des feux d’origine, le film se dépose à chaud, sans forcer, puis l’optique est nettoyée. Prévenez-nous : nous vous indiquons les précautions à prendre selon le matériau posé, vinyle ou PPF.',
    ],
  },
  {
    h2: 'Vinyle fumé ou PPF teinté : quelle différence ?',
    p: [
      'L’atelier pose deux films sur les feux. Les deux foncent l’optique de la même façon ; ce qui change, c’est leur matière, leur épaisseur et la manière de les commander. Le vinyle fumé est le choix le plus courant pour donner un regard plus sombre à l’arrière ; le PPF teinté s’adresse à ceux qui veulent aussi protéger la surface de leurs feux.',
    ],
    table: {
      caption: 'Les deux films posés sur les feux à l’atelier',
      head: ['Critère', 'Vinyle fumé (covering)', 'PPF teinté'],
      rows: [
        ['Matière', 'film vinyle teinté, fin et souple', 'film de protection en polyuréthane (TPU), plus épais'],
        ['Rôle', 'foncer le feu', 'foncer le feu et protéger sa surface des petits impacts'],
        ['Pose', 'découpé à la forme de l’optique, puis chauffé', 'plus délicate sur des optiques très bombées'],
        ['Prix', `${P.lightsPair} la paire, pose comprise`, 'sur devis, selon la voiture'],
        ['Commande', 'réservation en ligne, seul ou avec des vitres teintées', 'devis avec le modèle et l’année du véhicule ; propriétés précisées selon la référence posée'],
      ],
    },
  },
  {
    h2: 'Fumé 50 % ou 80 % : ce qui change sur la route',
    p: [
      'L’intensité se choisit à l’atelier, le jour de la pose, voiture sous les yeux : même en réservant en ligne, vous n’avez pas à trancher à l’avance. Voici ce qui distingue les deux teintes :',
    ],
    list: [
      '*fumé 50 %* : l’optique paraît voilée sans être noire et le feu reste bien lumineux ; c’est notre conseil pour une voiture qui roule souvent de nuit, ou dont les feux sont déjà petits ;',
      '*fumé 80 %* : feux éteints, l’optique prend un noir profond ; allumée, sa lumière est nettement plus atténuée. Nous le réservons aux feux assez puissants, et le risque de non-conformité grandit avec la teinte ;',
      'dans les deux cas, la carrosserie change le rendu : sur une voiture noire, les feux fumés se fondent dans la ligne de l’arrière et le rouge ne ressort plus qu’allumé ; sur une voiture blanche, ils tranchent nettement, comme le montrent nos [réalisations](/realisations/).',
    ],
  },
  {
    h2: 'La pose de feux fumés, étape par étape',
    p: ['Comptez environ une heure par paire de feux. Voici comment elle se déroule à l’atelier :'],
    list: [
      'avant tout, nous regardons vos feux ensemble, comparons les deux intensités et faisons le point sur le cadre réglementaire ;',
      'les optiques sont lavées puis dégraissées, joints compris : une simple trace de cire ou de silicone empêcherait le film d’accrocher sur les bords ;',
      'le film est découpé un peu plus grand que le feu, posé, puis chauffé pour épouser les courbes de l’optique sans plis ni bulles ;',
      'les bords sont recoupés au ras du joint ;',
      'nous allumons enfin les feux, les clignotants et les feux stop pour vérifier le rendu avec vous avant de vous rendre la voiture.',
    ],
  },
  {
    h2: 'Entretenir des feux filmés',
    p: [
      'Un feu filmé se lave comme le reste de la carrosserie. Deux précautions suffisent : au nettoyeur haute pression, gardez la lance à distance des bords du film, et n’utilisez pas de produit abrasif sur l’optique.',
    ],
  },
  {
    h2: 'Feux fumés et vitres teintées le même jour',
    p: [
      'Les deux se combinent volontiers : des feux fumés donnent à l’arrière une allure plus homogène, surtout avec des [vitres teintées](/vitres-teintees/) ou une carrosserie foncée.',
      'Ils se réservent ensemble, en un seul rendez-vous. La pose des vitres occupe en général un créneau de 2 h, allongé d’une heure par paire de feux : pour des vitres teintées complètes et les feux arrière, comptez environ 3 h.',
      `Une différence à garder en tête : à l’arrière, la teinte des vitres est libre si la voiture a deux rétroviseurs extérieurs, alors qu’un feu reste un dispositif homologué, quel que soit le film. À l’avant, les vitres doivent laisser passer au moins ${G.frontMin} % de la lumière, film compris : notre [guide sur la loi des vitres teintées](/guides/vitres-teintees-loi/) détaille cette règle.`,
    ],
  },
  {
    h2: 'Faire teinter ses feux près de Tours',
    p: [
      'Les feux sont filmés à l’atelier SOLAR CAR 37, 395 rue des Entrepreneurs, dans la zone d’activités de l’Étang Vignon à Vouvray, à une dizaine de kilomètres de Tours. Nous vous recevons du lundi au vendredi, de 8 h à 12 h et de 13 h à 17 h.',
      `Le vinyle fumé se [réserve en ligne](/reservation/) à ${P.lightsPair} la paire, à partir de 48 h à l’avance. Pour le PPF teinté, [demandez un devis](/contact/) en indiquant le modèle et l’année de la voiture : nous vous répondons avec un chiffrage.`,
    ],
  },
];
// NEW FAQ entries only (3 to 5), plain text: no markdown, no links
export const faq = [
  {
    q: 'Combien de temps faut-il pour teinter des feux ?',
    a: 'Environ une heure par paire de feux. Avec des vitres teintées le même jour, le créneau des vitres s’allonge d’une heure par paire : comptez environ 3 h pour des vitres complètes et les feux arrière.',
  },
  {
    q: 'Faut-il choisir la teinte des feux au moment de réserver ?',
    a: 'Non. La réservation en ligne fixe le matériau, le vinyle fumé, et les feux à traiter ; l’intensité, fumé 50 % ou 80 %, se choisit à l’atelier le jour de la pose, voiture sous les yeux.',
  },
  {
    q: 'Un feu fumé reste-t-il visible au freinage ?',
    a: 'Plus le film est foncé, plus la lumière est atténuée. Après la pose, nous allumons les feux, les clignotants et les feux stop pour vérifier le rendu avec vous, et nous vous déconseillons les teintes qui rendraient vos feux peu visibles.',
  },
  {
    q: 'Peut-on voir le rendu avant de se décider ?',
    a: 'Oui, à l’atelier : nous comparons les deux intensités, fumé 50 % et 80 %, sur vos feux avant la pose, et nos réalisations montrent le rendu sur d’autres voitures. Cela aide à choisir, sans prouver qu’un feu filmé reste conforme pour circuler sur la voie publique.',
  },
  {
    q: 'Existe-t-il un film qui protège aussi les feux ?',
    a: 'Oui, le PPF teinté : ce film en polyuréthane, plus épais que le vinyle, est conçu pour protéger la surface des petits impacts. Ses propriétés exactes dépendent de la référence posée et sont précisées sur le devis.',
  },
];
