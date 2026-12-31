/**
 * Feux arrière teintés (/feux-arriere-teintes/): long-form sections and extra FAQ, rendered
 * between the simulator and the benefits (src/templates/pages.js, `richSections`).
 *
 * Facts used here come from content/pricing.js (`lights`: smoked vinyl 120 € the pair, booked
 * online; tinted PPF on quote), content/booking.js (`lightsBooking`: 1 h a pair, booked online)
 * and content/regulation.js (`lightsRule`), and agree with the guide « Feux arrière teintés :
 * est-ce légal ? » (content/guides.js). No promise of conformity, lifespan or warranty may be added
 * here: a film changes the light of a homologated device.
 *
 * FAQ answers are plain text (no *emphasis*, no links): faqBlock escapes them.
 */
import { lights, priceText } from '../pricing.js';
import { lightsBooking } from '../booking.js';

const vinyl = lights.materials.find((m) => m.id === 'covering');
const ppf = lights.materials.find((m) => m.id === 'ppf');
const eur = (n) => `${n} €`;
const hours = (m) => (m % 60 ? `${Math.floor(m / 60)} h ${m % 60}` : `${m / 60} h`);

export const sections = [
  {
    type: 'prose',
    id: 'feux-teintes-principe',
    kicker: 'Feux fumés',
    title: 'Des feux teintés, *comment ça marche*',
    text: [
      'Des feux teintés, ou feux fumés, ce sont des optiques sur lesquelles on pose un film transparent légèrement foncé. Le feu garde sa forme, sa couleur rouge ou orange et ses ampoules : seul le verre, vu de l’extérieur, paraît plus sombre. L’arrière de la voiture gagne une allure plus homogène, surtout sur une carrosserie foncée ou des vitres teintées.',
      'Ce n’est ni une peinture ni un vernis teinté pulvérisé sur l’optique : le film se découpe à la forme exacte du feu, se pose à sec ou à l’eau selon le matériau et se chauffe pour épouser les courbes. Il peut se retirer, par exemple avant une revente.',
      `L’atelier propose deux intensités, ${lights.shades.map((s) => s.label.toLowerCase()).join(' et ')}, et deux matériaux : un vinyle fumé, réservable en ligne à ${eur(vinyl.perPair.min)} la paire, et un PPF teinté, plus épais, chiffré sur devis.`,
    ],
  },
  {
    type: 'blocks',
    id: 'feux-teintes-materiaux',
    title: 'Vinyle fumé ou PPF teinté : *deux films, deux usages*',
    lead: 'Les deux films foncent le feu de la même façon. Ce qui change, c’est leur épaisseur, leur tenue et leur prix.',
    items: [
      {
        title: vinyl.label,
        text: [
          `${vinyl.text} C’est le choix le plus courant pour donner un regard plus sombre à l’arrière : ${eur(vinyl.perPair.min)} la paire de feux, pose comprise, environ ${hours(lightsBooking.minutesPerPair)} par paire.`,
          'Il se réserve en ligne, seul ou avec des vitres teintées : le créneau s’allonge alors d’une heure par paire.',
        ],
      },
      {
        title: ppf.label,
        text: [
          `${ppf.text}`,
          'Plus délicat à poser sur des optiques très bombées, il est chiffré après avoir vu les feux de la voiture : demandez un devis avec le modèle et l’année.',
        ],
      },
    ],
  },
  {
    type: 'blocks',
    id: 'feux-teintes-intensite',
    title: 'Fumé 50 % ou 80 % : *lequel choisir*',
    lead: 'L’intensité se choisit à l’atelier, voiture sous les yeux : nous comparons les deux teintes sur vos feux avant la pose.',
    items: [
      {
        title: 'Fumé 50 %',
        text: ['Un voile qui harmonise l’arrière sans éteindre les feux : c’est l’intensité que nous conseillons pour une voiture qui roule beaucoup de nuit, ou dont les feux sont déjà petits.'],
      },
      {
        title: 'Fumé 80 %',
        text: ['Un noir plus profond, très marqué feux éteints. La lumière est nettement plus atténuée : à réserver aux optiques assez puissantes, en sachant que le risque d’être relevé lors d’un contrôle augmente avec la teinte.'],
      },
    ],
  },
  {
    type: 'steps',
    id: 'feux-teintes-pose',
    title: 'Comment se passe *la pose*',
    lead: `Comptez environ ${hours(lightsBooking.minutesPerPair)} par paire de feux, à l’atelier de Vouvray.`,
    items: [
      { title: 'Choix et cadre légal', text: 'Nous regardons les feux de la voiture avec vous, comparons les deux intensités et rappelons ce que dit la réglementation avant de poser quoi que ce soit.' },
      { title: 'Nettoyage et dégraissage', text: 'Les optiques sont lavées puis dégraissées, joints compris : une trace de cire ou de silicone suffit à empêcher le film d’accrocher sur les bords.' },
      { title: 'Découpe et thermoformage', text: 'Le film est découpé un peu plus grand que le feu, posé, puis chauffé pour épouser les courbes de l’optique sans plis ni bulles.' },
      { title: 'Finition et contrôle', text: 'Les bords sont recoupés au ras du joint, puis nous allumons les feux, les clignotants et les feux stop pour vérifier le rendu avec vous.' },
    ],
  },
  {
    type: 'prose',
    id: 'feux-teintes-entretien',
    title: 'Entretien et dépose : *ce qu’il faut savoir*',
    text: [
      'Un feu filmé se lave comme le reste de la carrosserie. Au nettoyeur haute pression, gardez la lance à distance des bords du film ; évitez les produits abrasifs sur l’optique.',
      'Le jour où vous voulez retrouver vos feux d’origine, avant une revente ou un contrôle par exemple, le film se retire à chaud, sans forcer, puis l’optique est nettoyée. Nous vous indiquons les précautions selon le matériau posé.',
    ],
  },
  {
    type: 'prose',
    id: 'feux-teintes-tours',
    local: true, // read with the address, lower on the page (src/templates/pages.js, visitBlock)
    kicker: 'Vouvray, Tours, Indre-et-Loire',
    title: 'Feux teintés à Vouvray, *pour Tours et l’Indre-et-Loire*',
    text: [
      'Les feux sont filmés dans notre atelier de la zone d’activités de l’Étang Vignon, à Vouvray (395 rue des Entrepreneurs), à quelques minutes de Tours par la rive nord de la Loire. Nos clients viennent de toute l’agglomération : [trouvez le trajet depuis votre commune](/zones-intervention/).',
      'Des feux fumés se combinent volontiers avec des [vitres teintées](/vitres-teintees/) le même jour : un seul créneau, allongé d’une heure par paire de feux. Pour l’avant, une [rénovation des phares](/renovation-phares/) redonne de la clarté aux optiques jaunies plutôt que de les foncer.',
      `Le vinyle fumé se [réserve en ligne](/reservation/?prestation=feux) à ${priceText.lightsPair} la paire ; pour le PPF teinté, [demandez un devis](/contact/?prestation=feux-arriere-teintes).`,
    ],
  },
];

export const faq = [
  {
    q: 'Combien coûtent des feux arrière teintés ?',
    a: `${eur(vinyl.perPair.min)} la paire de feux en vinyle fumé, pose comprise, réservable en ligne. Le PPF teinté, plus épais, est chiffré sur devis selon la voiture.`,
  },
  {
    q: 'Combien de temps dure la pose ?',
    a: `Environ ${hours(lightsBooking.minutesPerPair)} par paire de feux. Avec des vitres teintées le même jour, le créneau s’allonge d’autant.`,
  },
  {
    q: 'Des feux fumés passent-ils au contrôle technique ?',
    a: 'Un feu teinté n’est pas conforme pour circuler sur la voie publique : il peut être relevé au contrôle technique ou lors d’un contrôle routier, et le risque augmente avec la teinte. Nous vous l’expliquons avant la pose, vous signez une décharge, et le film peut être retiré.',
  },
  {
    q: 'Peut-on teinter les feux avant ?',
    a: 'Les feux avant éclairent la route : les foncer réduit votre visibilité de nuit, c’est pourquoi nous déconseillons les films sombres sur les phares. Pour des phares jaunis, une rénovation leur rend leur clarté.',
  },
];
