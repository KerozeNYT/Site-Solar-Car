/**
 * The news of the workshop (/actualites/, 16 December 2026): what changed at SOLAR CAR 37, newest
 * first. Only facts the workshop confirmed (docs/CHANGELOG.md has the day of each): never an
 * invented event, offer or photo.
 *
 * Each item:
 *   date   the day it happened or was announced (YYYY-MM-DD), shown « 14 décembre 2026 »;
 *   until  optional: the last day it is worth reading (a closure): gone from the page after it
 *          (at the next build of the site);
 *   title, text: plain words; `href` + `cta`: where to read more on the site.
 *
 * The page also lists, by itself, the latest jobs (content/realisations.js) and the guides
 * updated last (content/guides.js), and the sign-up form of the lettre d'information.
 */
import { business } from './site.js';
import { priceText, quoteTerms } from './pricing.js';
import { giftCard, premium } from './offers.js';

const num = (n) => String(n).replace('.', ',');
const closure = business.closures?.[0];

export const newsPage = {
  seo: {
    title: 'Actualités de l’atelier, Vouvray | SOLAR CAR 37',
    description:
      'Les nouveautés de SOLAR CAR 37 à Vouvray, près de Tours : nouvelles prestations, fermetures, réalisations et guides. Inscrivez-vous à la lettre d’information.',
  },
  h1: 'Actualités de l’atelier',
  intro: 'Nouvelles prestations, dates de fermeture, derniers chantiers et guides : ce qui se passe à l’atelier de Vouvray.',
};

export const news = [
  {
    date: '2026-12-30',
    title: 'Detailing, covering, déchromage : les prix sont affichés',
    text: `Detailing dès ${priceText.detailingFrom()}, covering complet dès ${priceText.coveringFrom}, déchromage dès ${priceText.dechromageFrom} : tous les tarifs de l’atelier tiennent maintenant sur une page. Le devis est gratuit, avec une réponse ${quoteTerms.reply}.`,
    href: '/tarifs/',
    cta: 'Voir tous les tarifs',
  },
  {
    date: '2026-12-14',
    title: 'Nouveau : le pare-brise irisé',
    text: `Le film à effet caméléon pour le pare-brise. Ses reflets changent de couleur selon l’angle. Quatre teintes au choix, la règle des 70 % expliquée et un prix affiché : ${priceText.windshield('irise')}, pose comprise.`,
    href: '/pare-brise-irise/',
    cta: 'Découvrir le pare-brise irisé',
  },
  ...(closure?.from === '2026-12-23'
    ? [
        {
          date: '2026-12-08',
          until: closure.to,
          title: 'Fermeture de fin d’année',
          text: 'L’atelier ferme du mercredi 23 décembre au dimanche 3 janvier inclus. Il rouvre le lundi 4 janvier à 8 h. Le formulaire de devis reste ouvert pendant la fermeture.',
          href: '/contact/',
          cta: 'Demander un devis',
        },
      ]
    : []),
  {
    date: '2026-12-01',
    title: 'Chaque chantier a sa page',
    text: 'Photos, travail réalisé, prestation et prix : chaque réalisation de l’atelier a désormais sa propre page. De quoi voir le rendu sur une voiture proche de la vôtre.',
    href: '/realisations/',
    cta: 'Voir les réalisations',
  },
  {
    date: '2026-12-01',
    title: 'Six nouveaux guides',
    text: 'Prix du covering, covering ou peinture, toit noir, detailing étape par étape, entretien des vitres teintées, voiture en hiver. Six guides pour préparer votre projet.',
    href: '/guides/',
    cta: 'Lire les guides',
  },
  {
    date: '2026-11-18',
    title: 'Carte cadeau et SOLAR CAR Premium',
    text: `La carte cadeau se commande en ligne, de ${giftCard.min} à ${num(giftCard.max).replace(/(\d)(\d{3})$/, '$1 $2')} €. Elle part le jour choisi et reste valable ${giftCard.months} mois. Pour les habitués, ${premium.name} : ${num(premium.price)} € par an, −${premium.percent} % sur tout.`,
    href: '/carte-cadeau/',
    cta: 'Offrir une carte cadeau',
  },
];
