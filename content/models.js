/**
 * Pages for one car model (/vitres-teintees-<model>/): what the visitor searches for (« vitres
 * teintées Tesla Model 3 »), its packages and prices, rendered by src/templates/pages.js
 * (`modelPage`) with the long-form sections of a service page (`richSections`).
 *
 * Prices come from content/pricing.js and content/booking.js only (the Tesla Model 3: the
 * « berline » packages, its rear window tinted up to the factory tint, or whole for
 * `tint.wholeRearWindow` more; as supplied by SOLAR CAR 37 on 26 November 2026). Facts about the
 * law come from content/regulation.js. Nothing here may promise more than the tint page does
 * (content/sections/vitres-teintees.js): same film, same guarantee, same front-window rule.
 *
 * FAQ answers are plain text (no *emphasis*, no links): faqBlock escapes them.
 */
import { tint } from './pricing.js';
import { bookingRules, tintFormulas, rearWindows, formatEuros } from './booking.js';
import { glazing } from './regulation.js';

const eur = (n) => formatEuros(n);
const rear = tintFormulas.find((f) => f.id === 'rear');
const full = tintFormulas.find((f) => f.id === 'full');
const hours = (m) => (m % 60 ? `${Math.floor(m / 60)} h ${m % 60}` : `${m / 60} h`);

// the Tesla Model 3: the « berline » category, and what the whole rear window adds
const T3 = {
  rearMi: rear.price('berline'),
  fullMi: full.price('berline'),
  rearWhole: rear.price('berline') + tint.wholeRearWindow,
  fullWhole: full.price('berline') + tint.wholeRearWindow,
};
const mi = rearWindows.find((r) => r.id === 'mi');
const whole = rearWindows.find((r) => r.id === 'entiere');
const book = (formula, rw) => `/reservation/?prestation=vitres&vehicule=tesla&formule=${formula}&lunette=${rw}`;

export const models = [
  {
    slug: 'vitres-teintees-tesla-model-3',
    vehicle: 'tesla',
    name: 'Tesla Model 3',
    seo: {
      title: 'Vitres teintées Tesla Model 3 près de Tours | SOLAR CAR 37',
      description: `Tesla Model 3 : vitres teintées à Vouvray près de Tours. ${eur(T3.rearMi)} l’arrière, ${eur(T3.rearWhole)} lunette entière, ${eur(T3.fullMi)} ou ${eur(T3.fullWhole)} toutes les vitres. Réservation en ligne.`,
    },
    kicker: 'Vitres teintées · Tesla',
    h1: 'Vitres teintées *Tesla Model 3*',
    lead: `La grande lunette de la Model 3 remonte jusqu’au toit vitré : nous la teintons jusqu’à la bande foncée d’origine (${eur(T3.rearMi)} l’arrière), ou en entier (${eur(T3.rearWhole)}). Film nano-céramique garanti à vie, posé à Vouvray, à quelques minutes de Tours.`,
    // the prices of the page as offers (structured data)
    offers: [
      { name: `${rear.label}, ${mi.short}`, price: T3.rearMi, href: book('rear', 'mi') },
      { name: `${full.label}, ${mi.short}`, price: T3.fullMi, href: book('full', 'mi') },
      { name: `${rear.label}, ${whole.short}`, price: T3.rearWhole, href: book('rear', 'entiere') },
      { name: `${full.label}, ${whole.short}`, price: T3.fullWhole, href: book('full', 'entiere') },
    ],
    image: { id: 'tesla-34-complet', alt: 'Tesla Model 3 de trois quarts arrière, les vitres latérales et la lunette mises en évidence en doré (rendu 3D)', w: 1536, h: 1024 },
    sections: [
      {
        type: 'packages',
        id: 'tesla-forfaits',
        kicker: 'Deux forfaits',
        title: 'La lunette de la Model 3\u00a0: *deux façons* de la teinter',
        lead: 'Sur la Model 3, la lunette arrière est une grande vitre qui monte jusqu’au toit, et sa partie haute est déjà foncée d’usine. Vous choisissez jusqu’où la teinter ; le reste du forfait est le même.',
        items: [
          {
            id: 'standard',
            kicker: 'Forfait 1',
            label: mi.label,
            tagline: 'Le forfait berline : la lunette est teintée jusqu’à la bande foncée d’usine, soit environ la moitié de la vitre.',
            includes: ['Vitres des portes arrière', 'Custodes arrière', 'Lunette jusqu’à la teinte d’origine', `Avec les 2 vitres avant : ${eur(T3.fullMi)} au lieu de ${eur(T3.rearMi)}`, `Un créneau de ${hours(bookingRules.jobMinutes)}`],
            price: `${eur(T3.rearMi)} · ${eur(T3.fullMi)} complet`,
            href: book('rear', 'mi'),
            cta: 'Réserver ce forfait',
          },
          {
            id: 'entiere',
            kicker: 'Forfait 2',
            label: whole.label,
            tagline: 'Toute la grande lunette est filmée, jusqu’au toit, pour une vitre arrière teintée d’un seul tenant.',
            includes: ['Vitres des portes arrière', 'Custodes arrière', 'Lunette arrière entière', `Avec les 2 vitres avant : ${eur(T3.fullWhole)} au lieu de ${eur(T3.rearWhole)}`, 'La journée à l’atelier : dépôt à 8 h, restitution à 17 h'],
            price: `${eur(T3.rearWhole)} · ${eur(T3.fullWhole)} complet`,
            href: book('rear', 'entiere'),
            cta: 'Réserver ce forfait',
          },
        ],
        note: `Prix nets (TVA non applicable, art. 293 B du CGI), film et pose compris, toutes les teintes au même prix. Le toit vitré n’est pas compris : il se chiffre [sur devis](/contact/?prestation=vitres-teintees).`,
      },
      {
        type: 'compare',
        id: 'tesla-prix',
        kicker: 'Tarifs',
        title: 'Les prix pour une *Tesla Model 3*',
        caption: 'Vitres teintées sur Tesla Model 3, film nano-céramique posé',
        head: ['Formule', 'Lunette jusqu’à la teinte d’origine', 'Lunette entière'],
        rows: [
          [`${rear.label} (vitres arrière, custodes, lunette)`, eur(T3.rearMi), eur(T3.rearWhole)],
          [`${full.label} (avec les 2 vitres avant)`, eur(T3.fullMi), eur(T3.fullWhole)],
          ['2 vitres avant seules', eur(tint.frontOnly), 'sans objet'],
          ['2 vitres avant et 2 custodes', eur(tint.frontQuarters), 'sans objet'],
        ],
        note: `Le prix ne dépend pas de la teinte : de ${Math.min(...tint.shades)} % à ${Math.max(...tint.shades)} %, il reste le même. Les deux forfaits se réservent en ligne, avec un acompte de ${Math.round(bookingRules.depositRate * 100)} % ; le reste se règle à l’atelier. [Comparer avec les autres véhicules](/vitres-teintees/#grille-tarifs).`,
      },
      {
        type: 'prose',
        id: 'tesla-loi',
        kicker: 'La loi',
        title: 'Vitres avant d’une Model 3\u00a0: *ce qui est permis*',
        text: [
          `À l’avant, le pare-brise et les deux vitres latérales doivent laisser passer au moins ${glazing.frontMin} % de la lumière, vitre et film compris. Une vitre d’origine n’en laisse déjà pas passer la totalité : seul un film très clair convient, et nous le vérifions sur votre voiture avant de le poser.`,
          'À l’arrière, aucune limite : vitres des portes, custodes et lunette peuvent être aussi foncées que vous le souhaitez, la voiture ayant ses deux rétroviseurs extérieurs. [Ce que dit la loi en détail](/guides/vitres-teintees-loi/).',
        ],
      },
      {
        type: 'steps',
        id: 'tesla-pose',
        title: 'La pose sur une *Model 3*',
        lead: `Forfait 1 : un créneau de ${hours(bookingRules.jobMinutes)}. Forfait 2, lunette entière : la journée, dépôt à 8 h et restitution à 17 h. À l’atelier de Vouvray, réservé en ligne ou par téléphone.`,
        items: [
          { title: 'Le choix de la teinte', text: 'Nous comparons les films sur votre voiture, à la lumière du jour, et vous confirmez le forfait : lunette jusqu’à la teinte d’origine ou lunette entière.' },
          { title: 'La préparation', text: 'Les vitres sont nettoyées et dégraissées, joints compris, pour que le film accroche jusque sur les bords.' },
          { title: 'La découpe et la pose', text: 'Le film nano-céramique est découpé à la forme de chaque vitre, puis chauffé pour épouser la courbe de la grande lunette sans plis ni bulles.' },
          { title: 'Le contrôle', text: 'Chaque vitre est inspectée à la lumière avant que vous repartiez, et nous vous expliquons les précautions des jours suivants, le temps que le film sèche.' },
        ],
      },
      {
        type: 'prose',
        id: 'tesla-tours',
        local: true, // read with the address, lower on the page (src/templates/pages.js, visitBlock)
        kicker: 'Vouvray, Tours, Indre-et-Loire',
        title: 'Votre Model 3 teintée à Vouvray, *près de Tours*',
        text: [
          'Les Tesla sont teintées dans notre atelier de la zone d’activités de l’Étang Vignon, à Vouvray (395 rue des Entrepreneurs), à quelques minutes de Tours par la rive nord de la Loire. Nos clients viennent de toute l’agglomération : [trouvez le trajet depuis votre commune](/zones-intervention/).',
          'Le film est le même que pour toutes nos vitres teintées : un [nano-céramique](/guides/film-nano-ceramique/), sans métal, qui filtre la chaleur et les UV, garanti à vie. Pour les autres véhicules, voyez la page [vitres teintées](/vitres-teintees/).',
        ],
      },
    ],
    faq: [
      {
        q: 'Combien coûte la teinte des vitres d’une Tesla Model 3 ?',
        a: `${eur(T3.rearMi)} pour l’arrière avec la lunette teintée jusqu’à la bande d’origine, ${eur(T3.rearWhole)} avec la lunette entière. Avec les deux vitres avant en plus : ${eur(T3.fullMi)} ou ${eur(T3.fullWhole)}. Film et pose compris, toutes les teintes au même prix.`,
      },
      {
        q: 'Quelle différence entre les deux forfaits ?',
        a: 'Seulement la lunette arrière. Elle monte jusqu’au toit et sa partie haute est déjà foncée d’usine : le premier forfait la teinte jusqu’à cette bande, soit environ la moitié ; le second filme toute la vitre. Les vitres des portes arrière et les custodes sont teintées dans les deux cas.',
      },
      {
        q: 'Peut-on teinter les vitres avant d’une Model 3 ?',
        a: `Oui, avec un film très clair : la loi impose qu’à l’avant, vitre et film compris, au moins ${glazing.frontMin} % de la lumière passe. Nous vérifions sur votre voiture que le film choisi le permet.`,
      },
      {
        q: 'Le toit vitré est-il compris ?',
        a: 'Non. Les forfaits couvrent les vitres latérales, les custodes et la lunette. Le toit vitré se chiffre sur devis.',
      },
      {
        q: 'Combien de temps faut-il laisser la voiture ?',
        a: `${hours(bookingRules.jobMinutes)} pour le forfait lunette jusqu’à la teinte d’origine. Avec la lunette entière, comptez la journée : vous déposez la voiture à 8 h et la récupérez à 17 h. Nous vous expliquons ensuite les précautions des jours suivants, le temps que le film sèche.`,
      },
    ],
  },
];
