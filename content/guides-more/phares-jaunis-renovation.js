/**
 * More of the guide « phares-jaunis-renovation » (content/guides.js): long-form sections and questions added on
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
    h2: 'Phares jaunis et contrôle technique : la rénovation suffit-elle ?',
    after: 'Ce que vous y perdez',
    p: [
      'Des optiques très opacifiées réduisent l’efficacité de l’éclairage et peuvent être signalées lors du contrôle technique. Lorsque le jaunissement ne touche que la surface, la rénovation rend au plastique sa transparence et au faisceau sa netteté : vous voyez mieux la route, et les autres usagers vous voient mieux.',
      'Elle ne corrige pas, en revanche, un défaut situé à l’intérieur du phare (voir plus bas). Si votre contrôle approche, montrez-nous les optiques avant : nous vous disons ce qu’une rénovation peut améliorer, sans pouvoir préjuger de l’avis du contrôleur.',
    ],
  },
  {
    h2: 'Rénovation simple ou avec traitement céramique ?',
    after: 'Comment se déroule une rénovation',
    p: [
      'Les deux formules suivent les mêmes étapes et se terminent par une protection anti-UV. Le traitement céramique ajoute une couche de protection sur l’optique : c’est l’option à envisager si la voiture dort dehors, au soleil, car c’est la protection finale qui fait durer le résultat.',
    ],
    table: {
      caption: 'Les deux formules, pour les deux phares',
      head: ['Critère', 'Rénovation', 'Rénovation + céramique'],
      rows: [
        ['Prix', P.headlights, `${P.headlights}, option céramique ${P.headlightsCeramic}`],
        ['Temps à l’atelier', 'environ 1 h 30', 'environ 1 h 45'],
        ['Étapes', 'ponçage à l’eau, polissage, protection anti-UV', 'les mêmes, plus la couche céramique'],
        ['Pour quelle voiture', 'garée le plus souvent à l’abri', 'qui dort dehors, exposée au soleil'],
      ],
    },
  },
  {
    h2: 'Kit de rénovation ou atelier : ce qui compte vraiment',
    after: 'Quand faut-il remplacer plutôt que rénover ?',
    p: [
      'Que l’on rénove ses phares soi-même avec un kit ou qu’on les confie à l’atelier, le principe est le même : retirer la couche oxydée, rendre au plastique sa transparence, puis le protéger. Ce sont des étapes qui demandent surtout du temps et de la méthode : à l’atelier, nous y consacrons environ 1 h 30 pour les deux phares.',
      'À l’atelier, tout commence par un diagnostic de l’optique, pour vérifier que le défaut est bien en surface : c’est ce qui évite de poncer un phare qui devrait être remplacé. Ensuite, avec ou sans kit, le résultat se joue sur quatre points :',
    ],
    list: [
      'protéger la peinture et les joints autour du phare, pour que le ponçage ne touche que l’optique ;',
      'poncer progressivement, à l’eau, du grain le plus gros au plus fin, jusqu’à atteindre le plastique sain ;',
      'polir jusqu’à effacer toutes les traces du ponçage ;',
      'ne jamais laisser le polycarbonate sans protection : c’est la couche finale qui ralentit le retour du jaunissement.',
    ],
  },
  {
    h2: 'Faire durer le résultat',
    p: [
      'Le soleil continue d’agir sur une optique rénovée. La tenue du résultat dépend surtout de l’exposition de la voiture et de l’entretien des phares : nous ne vous promettons donc pas un nombre d’années, mais quelques gestes simples aident.',
    ],
    list: [
      'lavez les optiques sans produit abrasif ;',
      'ne les frottez jamais à sec ;',
      'garez la voiture à l’abri quand c’est possible : une voiture qui dort dehors, plein sud, voit le jaunissement revenir plus vite qu’une voiture garée à couvert ;',
      'si elle reste dehors, choisissez le traitement céramique, qui ajoute une couche de protection sur l’optique ;',
      'pour la peinture, notre guide [polissage, céramique ou cire](/guides/polissage-ceramique-cire/) détaille les protections possibles.',
    ],
  },
  {
    h2: 'Teinter des phares jaunis : une fausse bonne idée',
    p: [
      'Poser un film fumé sur des phares ternis peut sembler un moyen rapide d’en changer l’allure. Nous le déconseillons : les phares éclairent la route, et un film sombre réduit leur puissance, donc votre visibilité de nuit. Comme tout dispositif d’éclairage homologué, un phare filmé peut aussi devenir non conforme pour circuler sur la voie publique.',
      'Face à une optique jaunie, la bonne réponse est de lui rendre sa clarté. Si c’est l’allure de feux fumés qui vous tente, elle concerne plutôt l’arrière de la voiture, avec les précautions détaillées dans notre guide sur les [feux teintés et la loi](/guides/feux-teintes-legal/).',
    ],
  },
  {
    h2: 'Rénover ses phares avant de vendre sa voiture',
    p: [
      'Des phares jaunes vieillissent toute la face avant et pèsent sur l’impression d’un acheteur. Pour une fraction du prix d’un bloc optique neuf, une rénovation redonne à la voiture un regard net, à l’image du phare de Volvo XC90 photographié avant et après en tête de ce guide.',
      'Elle se combine volontiers avec un [detailing de la carrosserie](/detailing-carrosserie/) : décontamination, polissage et protection rendent à la peinture ses reflets. Le detailing est chiffré sur devis, après examen de la peinture. Avant de mettre la voiture en vente, montrez-la-nous : nous vous disons ce qui vaut la peine d’être fait.',
    ],
  },
  {
    h2: 'Ce que comprend le prix',
    p: [
      `Le tarif de ${P.headlights} couvre les deux phares et l’ensemble de l’intervention. C’est un prix net (TVA non applicable) ; comme tous nos tarifs, il est indicatif et confirmé après un coup d’œil aux optiques. Il comprend :`,
    ],
    list: [
      'le diagnostic des optiques avec vous, avant de commencer : si le défaut vient de l’intérieur du phare, nous vous le disons, et vous ne payez pas une rénovation inutile ;',
      'la protection de la carrosserie et des joints autour des phares ;',
      'le ponçage progressif, le polissage et la protection anti-UV finale ;',
      `en option seulement, le traitement céramique (${P.headlightsCeramic}).`,
    ],
  },
  {
    h2: 'Rénover ses phares près de Tours',
    p: [
      'Les phares sont rénovés à l’atelier SOLAR CAR 37, 395 rue des Entrepreneurs, dans la zone d’activités de l’Étang Vignon à Vouvray, à une dizaine de kilomètres de Tours et facile d’accès depuis l’est de l’agglomération. La page de l’[atelier de Vouvray](/atelier-vouvray/) donne la carte, l’itinéraire et les horaires.',
      'La rénovation ne se réserve pas en ligne : appelez-nous ou [décrivez votre véhicule](/contact/) avant de passer, et nous convenons ensemble d’un créneau. Elle peut se faire le même jour que la pose de vitres teintées. Pour l’offrir, notre [carte cadeau](/carte-cadeau/), de 20 à 1 000 €, vaut pour toutes les prestations de l’atelier.',
    ],
  },
];
// NEW FAQ entries only (3 to 5), plain text: no markdown, no links
export const faq = [
  {
    q: 'Combien coûte la rénovation de phares jaunis ?',
    a: `${P.headlights} pour les deux phares, ponçage, polissage et protection anti-UV compris. Le traitement céramique est proposé en option : ${P.headlightsCeramic}.`,
  },
  {
    q: 'Combien de temps dure une rénovation de phares ?',
    a: 'Environ 1 h 30 pour les deux phares, et environ 1 h 45 avec le traitement céramique.',
  },
  {
    q: 'Faut-il démonter les phares pour les rénover ?',
    a: 'Dans la plupart des cas, non : la rénovation se fait optiques en place, la peinture et les joints autour étant protégés.',
  },
  {
    q: 'La rénovation améliore-t-elle vraiment l’éclairage ?',
    a: 'Quand le jaunissement est en surface, oui : la couche opaque absorbe et disperse la lumière, et la retirer rend au faisceau sa netteté. Si l’éclairage reste faible à cause d’un défaut intérieur, comme un réflecteur terni, il faut réparer ou remplacer le bloc.',
  },
  {
    q: 'Peut-on rénover des phares très jaunes ou mats ?',
    a: 'Dans la majorité des cas, oui : le jaunissement, l’aspect mat et les microfissures de surface viennent de la couche extérieure abîmée, que le ponçage retire jusqu’au plastique sain. Une optique fendue, en revanche, se remplace.',
  },
];
