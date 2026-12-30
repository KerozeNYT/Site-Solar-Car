/**
 * More of the guide « polissage-ceramique-cire » (content/guides.js): long-form sections and questions added on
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
    h2: 'Avant de polir : examiner la peinture',
    after: 'D’où viennent les micro-rayures',
    p: [
      'Une peinture terne ne se juge pas d’un coup d’œil. À l’atelier, la carrosserie est d’abord examinée sous un éclairage qui révèle les micro-rayures, les hologrammes, les traces gravées et les éléments repeints. Nous vous montrons alors ce que le polissage peut corriger, et ce qu’il ne corrigera pas.',
      'Avant une correction, une jauge d’épaisseur aide, selon le véhicule, à repérer les panneaux repeints ou déjà polis et à estimer la marge de vernis disponible. Cette marge n’est pas illimitée : sur une voiture récente, le vernis ne mesure souvent que quelques dizaines de microns, et chaque passe en consomme un peu. Sur un élément déjà repeint ou très poli, préserver le vernis passe avant le dernier reflet.',
    ],
  },
  {
    h2: 'Lustrage, polissage, correction : ne pas confondre',
    after: 'Le polissage corrige',
    p: [
      'Ces mots sont souvent employés l’un pour l’autre. Le « lustrage » désigne en général une passe légère qui ravive la brillance, parfois avec un produit qui comble les micro-rayures plus qu’il ne les retire. Le polissage, ou correction de peinture, nivelle réellement le vernis.',
      'Un polissage en une étape (« one step ») ravive les reflets et atténue une partie des micro-rayures. Une correction en plusieurs étapes enchaîne une phase de correction puis une phase de finition : elle retire la majorité des micro-rayures et des hologrammes, selon l’épaisseur du vernis.',
      'Les hologrammes ne viennent d’ailleurs pas seulement des lavages : une polisseuse mal maîtrisée en laisse aussi. C’est pourquoi nous commençons par une zone d’essai, pour retenir la méthode la moins agressive qui donne le résultat attendu. Sur un devis, demandez toujours combien d’étapes de polissage sont prévues.',
    ],
  },
  {
    h2: 'Polissage, cire, scellant ou céramique : le comparatif',
    after: 'La protection préserve',
    p: ['Le polissage agit dans le vernis ; la cire, le scellant et la céramique se posent dessus. Ce tableau résume ce que l’on peut attendre de chacun.'],
    table: {
      caption: 'Repères indicatifs : la tenue réelle dépend du produit, du stationnement et de l’entretien',
      head: ['', 'Polissage', 'Cire', 'Scellant', 'Céramique'],
      rows: [
        ['Rôle', 'Corriger : niveler le vernis', 'Protéger, avec une brillance chaude', 'Protéger, plus résistant que la cire', 'Protéger : une couche dure et hydrophobe'],
        ['Micro-rayures', 'Retirées en grande partie, selon le vernis', 'Ne les retire pas', 'Ne les retire pas', 'Ne les retire pas : elle les fige sous la couche'],
        ['Vernis retiré', 'Une épaisseur infime', 'Aucun', 'Aucun', 'Aucun'],
        ['Tenue', 'Tant que les lavages restent doux', 'Quelques semaines', 'De l’ordre de quelques mois', 'Plus longue, selon le produit et l’entretien'],
        ['Gravillons, rayures franches', 'Ne protège pas', 'Aucune protection', 'Aucune protection', 'Aucune protection : seul un film de protection (PPF) est conçu pour les impacts'],
      ],
    },
  },
  {
    h2: 'Quel forfait pour quelle voiture ?',
    after: 'Dans quel ordre ?',
    p: [
      'Le bon niveau se décide une fois la peinture examinée : polir un vernis qui n’en a pas besoin n’apporte rien. Les teintes foncées sont les plus exigeantes : c’est sur un noir, comme celui de la BMW M2 présentée dans nos [réalisations](/realisations/), que les traces de lavage se voient le plus. Le détail de chaque forfait est sur la page [detailing carrosserie](/detailing-carrosserie/) ; en résumé :',
    ],
    list: [
      '*Essentiel* : prélavage, lavage, décontamination et finitions, sans polissage, avec une protection légère ; pour une peinture en bon état, peu marquée, ou un grand nettoyage de saison ;',
      '*Éclat* : un polissage en une étape, puis un scellant ; pour une peinture un peu terne ou légèrement micro-rayée ;',
      '*Correction* : un polissage en plusieurs étapes, puis un scellant ; pour un vernis voilé par les rouleaux de lavage ou d’anciens polissages, surtout sur une teinte foncée ;',
      '*Signature céramique* : une correction adaptée à l’état, puis un revêtement céramique ; pour une voiture que vous gardez longtemps, une peinture neuve à protéger dès le départ, ou des lavages plus simples au quotidien.',
    ],
  },
  {
    h2: 'Voiture neuve ou d’occasion : par où commencer ?',
    p: [
      'Sur une voiture neuve ou une peinture impeccable, une céramique peut se poser sans polissage, après lavage, décontamination et dégraissage, si l’examen sous éclairage le confirme. C’est l’occasion de protéger le vernis dès le départ, avant que les lavages ne le marquent.',
      'Une voiture d’occasion a souvent un passé : lavages aux rouleaux, éléments repeints, parfois un ancien polissage. L’inspection et, selon le véhicule, la mesure d’épaisseur disent alors quels panneaux peuvent être corrigés, et jusqu’où. La protection vient ensuite, sur un vernis remis à niveau.',
    ],
  },
  {
    h2: 'Préparer une voiture avant de la vendre',
    p: [
      'Pour une voiture à vendre, pensez au forfait Éclat : le polissage en une étape ravive les reflets et redonne de la profondeur à la teinte, sans engager une correction complète.',
      `Pensez aussi aux optiques : des phares jaunis vieillissent toute la face avant. Leur rénovation est une prestation distincte, à ${P.headlights} les deux phares (voir notre [guide des phares jaunis](/guides/phares-jaunis-renovation/)). Et si la voiture porte un [covering](/covering-dechromage/), vous pouvez la vendre avec, ou faire retirer le film : un detailing ravive ensuite la peinture d’origine restée dessous.`,
    ],
  },
  {
    h2: 'Après une céramique : l’entretien au quotidien',
    p: [
      'Une céramique rend le lavage plus simple, elle ne le supprime pas. Les premiers jours, le revêtement continue de durcir : nous vous donnons à la restitution la consigne exacte du produit posé (la pose elle-même est décrite sur la page [traitement céramique](/traitement-ceramique/)). Ensuite, quelques habitudes suffisent à garder le résultat :',
    ],
    list: [
      'lavage à la main, méthode des deux seaux : l’un pour le shampoing, l’autre pour rincer le gant ;',
      'gant microfibre propre et shampoing au pH neutre, du toit vers les bas de caisse ;',
      'séchage avec une microfibre épaisse ou par soufflage, sans raclette ;',
      'pas de portique à rouleaux : en station, la haute pression sans contact, lance tenue à distance de la peinture et des joints ;',
      'fientes, sève, insectes et calcaire retirés sans attendre, avec un produit adapté et une microfibre humide, sans frotter à sec.',
    ],
  },
  {
    h2: 'Combiner le detailing avec d’autres prestations',
    p: [
      `Jantes, pneus et vitres extérieures sont nettoyés dans tous les forfaits ; une céramique pour les jantes ou les vitres est proposée en option. La rénovation des phares se prévoit à part, avec son option céramique (${P.headlightsCeramic}).`,
      'À l’atelier de Vouvray, près de Tours, plusieurs savoir-faire peuvent figurer sur le même devis : un detailing et des [vitres teintées](/vitres-teintees/), par exemple. Avant un covering, les défauts profonds se traitent d’abord : le film épouse la surface et ne cache ni un sillon ni un impact de gravillon.',
      `Vous prévoyez plusieurs prestations dans l’année ? La carte [SOLAR CAR Premium](/premium/) donne −${premium.percent} % sur toutes les prestations pendant la durée de l’adhésion.`,
    ],
  },
];
// NEW FAQ entries only (3 to 5), plain text: no markdown, no links
export const faq = [
  {
    q: 'Une rayure qui accroche l’ongle peut-elle disparaître au polissage ?',
    a: 'Rarement. Une rayure qui accroche l’ongle est en général plus profonde que les micro-rayures de lavage : le polissage peut l’atténuer, rarement l’effacer. Si l’apprêt ou le métal apparaît, elle a traversé le vernis et relève de la retouche ou de la carrosserie.',
  },
  {
    q: 'Quand peut-on laver la voiture après une céramique ?',
    a: 'En règle générale, ni pluie ni lavage pendant les premières 24 heures, puis ni shampoing ni produit pendant une semaine environ, le temps que le revêtement durcisse. La consigne exacte dépend du produit posé : nous vous la donnons à la restitution.',
  },
  {
    q: 'Combien coûte un polissage ou un traitement céramique ?',
    a: `À l’atelier SOLAR CAR 37 de Vouvray, un polissage en une étape (forfait Éclat) commence à ${P.detailingFrom('eclat')}, une correction en plusieurs étapes à ${P.detailingFrom('correction')} et le forfait Signature céramique à ${P.detailingFrom('signature')}. Le montant exact dépend de l’état de la peinture et du gabarit du véhicule : il est confirmé après examen de la carrosserie, par un devis gratuit.`,
  },
  {
    q: 'Peut-on polir ou cirer un covering mat ou satiné ?',
    a: 'Non. Un film satiné ne se polit pas, et une cire ou un produit lustrant y laisserait des zones plus brillantes que le reste. Un mat demande des produits sans cire ni agent brillant. Certaines protections sont formulées pour les films : demandez-nous si elles conviennent à votre référence.',
  },
];
