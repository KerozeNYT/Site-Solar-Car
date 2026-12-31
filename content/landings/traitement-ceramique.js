/**
 * « traitement-ceramique » (content/landings.js), written on 7 December 2026: the page of the
 * ceramic coating, the searches « traitement céramique voiture », « protection céramique
 * voiture », « céramique voiture » (Keyword Planner, 6 December 2026: 590 to 1 000 a month in
 * France) having no page of their own. A page of the job, not a page for Tours (`local: false`):
 * « traitement céramique tours » has no measured volume (docs/SEO-SUIVI.md). /detailing-tours/ (merged into /detailing-carrosserie/ on 14 December 2026)
 * stays the page of « detailing Tours »; the guide « polissage, céramique ou cire » stays the
 * comparison.
 *
 * Facts from the pages already on line only: content/sections/detailing-carrosserie.js (forfait
 * Signature céramique, steps, care, questions), content/guides-more/polissage-ceramique-cire.js
 * (what a ceramic does and does not, new or used car), content/pricing.js (`detailing`: the
 * starting price of the forfait; `headlights`: the ceramic option of the headlight renovation),
 * content/site.js (`business`: address, hours, phone), content/zones-data.js (Tours 13,1 km by
 * road, 11 min without traffic) and content/booking.js (only window tint and tinted lights are
 * booked online). No product, no brand, no lifespan, no warranty: none is validated.
 * The workshop is in Vouvray: nothing here may read as if it were in Tours.
 *
 * To be read by the workshop before it goes on line (it describes its own work).
 *
 * FAQ answers are plain text (no *emphasis*, no links).
 */
import { priceText, quoteTerms, detailing } from '../pricing.js';

/** the starting price of the forfait Signature céramique */
const from = priceText.detailingFrom('signature');

export const landing = {
  slug: 'traitement-ceramique',
  service: 'detailing-carrosserie',
  name: 'Traitement céramique',
  // a page of the job itself, listed with the services; not one of the pages written for Tours
  local: false,
  // the starting price, in the structured data of the page
  from: detailing.packages.find((p) => p.id === 'signature').from,
  // the jobs shown under the page are detailing jobs: not all of them received a ceramic
  jobsTitle: 'Detailing : des voitures passées par l’atelier',
  seo: {
    title: 'Traitement céramique voiture à Vouvray (Tours) | SOLAR CAR 37',
    description: `Traitement céramique voiture à Vouvray, à 13 km de Tours, dès ${from} : peinture corrigée, puis protégée par un revêtement céramique. Devis gratuit.`,
  },
  kicker: 'Protection céramique · Vouvray, près de Tours',
  h1: 'Traitement céramique voiture *près de Tours*',
  lead: 'Un revêtement céramique scelle le vernis sous une couche dure et hydrophobe : la peinture garde sa brillance et se lave plus simplement. À l’atelier SOLAR CAR 37, à Vouvray (13 km du centre de Tours), il se pose après une correction adaptée à l’état de la peinture.',
  photo: {
    id: 'porsche-911-detailing',
    alt: 'Porsche 911 après detailing devant l’atelier SOLAR CAR 37 de Vouvray',
    focus: '50% 84%',
  },
  proof: ['Correction, puis céramique, sur place', 'Réponse sous 48\u00a0h ouvrées', 'Du lundi au vendredi, 8 h – 12 h et 13 h – 17 h'],
  sections: [
    {
      type: 'prose',
      id: 'ceramique-principe',
      kicker: 'Le principe',
      title: 'Un traitement céramique, *qu’est-ce que c’est ?*',
      text: [
        'C’est une protection : un revêtement posé sur le vernis de la carrosserie, qui forme en durcissant une couche dure et hydrophobe. Il prend la place de la cire ou du scellant, avec une tenue plus longue, qui dépend du produit et de l’entretien.',
        'Ce n’est pas une correction. La céramique ne retire aucune micro-rayure : elle fige la peinture dans l’état où elle la trouve. C’est pourquoi on parle aussi de « protection céramique », et pourquoi le travail commence toujours avant elle, par l’examen de la peinture et, si besoin, par un polissage.',
      ],
      note: 'Cire, scellant, céramique, polissage : le comparatif complet est dans notre guide [polissage, céramique ou cire](/guides/polissage-ceramique-cire/).',
    },
    {
      type: 'blocks',
      id: 'ceramique-apports',
      kicker: 'À savoir avant',
      title: 'Ce qu’elle apporte, *et ce qu’elle ne fait pas*',
      lead: 'Une céramique tient ses promesses quand on lui demande ce qu’elle sait faire. Voici les deux côtés, dits avant le devis.',
      items: [
        {
          title: 'Des lavages plus simples',
          text: ['La surface résiste mieux aux salissures et aux produits agressifs. Le lavage devient plus simple ; il ne disparaît pas.'],
        },
        {
          title: 'Une brillance scellée',
          text: ['Posée sur un vernis corrigé, elle scelle le résultat : reflets nets, teinte profonde, tant que les lavages restent doux.'],
        },
        {
          title: 'Pas un bouclier',
          text: ['Un gravillon ou une rayure franche la traverse. Seul un film de protection de peinture (PPF) est conçu pour encaisser les impacts.'],
        },
        {
          title: 'Pas une gomme',
          text: ['Sur un vernis marqué, les micro-rayures resteraient visibles sous le revêtement, aussi longtemps que lui. D’où la correction qui la précède.'],
        },
      ],
    },
    {
      type: 'steps',
      id: 'ceramique-pose',
      kicker: 'Déroulé',
      title: 'Comment se pose *une céramique*',
      lead: 'Le revêtement lui-même vient en dernier. L’essentiel du temps passe dans ce qui le précède.',
      items: [
        {
          title: 'Examen sous éclairage',
          text: 'La carrosserie est regardée avec vous sous une lumière qui révèle micro-rayures, hologrammes et éléments repeints. Selon le véhicule, une jauge mesure l’épaisseur de peinture.',
        },
        {
          title: 'Lavage et décontamination',
          text: 'Mousse active, lavage manuel, décontaminant ferreux puis argile : la peinture doit être lisse au toucher avant toute chose.',
        },
        {
          title: 'Correction, selon l’état',
          text: 'Une ou plusieurs étapes de polissage, après une zone d’essai qui permet de retenir la méthode la moins agressive. Sur une peinture neuve ou impeccable, cette étape peut être inutile.',
        },
        {
          title: 'Dégraissage',
          text: 'Les résidus de polish sont retirés sur toute la carrosserie : le revêtement doit accrocher au vernis, pas à un film gras.',
        },
        {
          title: 'Pose du revêtement',
          text: 'La céramique est appliquée sur les surfaces peintes, dans un local propre et bien éclairé.',
        },
        {
          title: 'Séchage et restitution',
          text: 'Le temps de séchage est respecté avant de vous rendre la voiture, avec les consignes pour les premières semaines.',
        },
      ],
    },
    {
      type: 'prose',
      id: 'forfait-signature-ceramique',
      kicker: 'Notre forfait',
      title: 'Le forfait *Signature céramique*',
      text: [
        'À l’atelier, le traitement céramique est le quatrième forfait de detailing, le plus complet : la peinture est corrigée selon son état, puis scellée par le revêtement.',
      ],
      points: [
        'Lavage et décontamination complets',
        'Correction adaptée à l’état : une ou plusieurs étapes de polissage',
        'Dégraissage soigné de toute la carrosserie',
        '*Revêtement céramique* sur les surfaces peintes',
        'Jantes, pneus et vitres extérieures nettoyés',
        'Consignes d’entretien pour les premières semaines',
      ],
      note: `Le forfait commence à *${from}*. Le montant exact dépend de l’état de la peinture et du gabarit du véhicule ; il est confirmé après examen de la carrosserie, comme la durée d’immobilisation. Les trois autres forfaits sont sur la page [detailing carrosserie](/detailing-carrosserie/).`,
    },
    {
      type: 'prose',
      id: 'ceramique-neuve-occasion',
      kicker: 'Bien choisir',
      title: 'Voiture neuve ou d’occasion : *par où commencer ?*',
      text: [
        'Sur une voiture neuve ou une peinture impeccable, la céramique peut se poser sans polissage, après lavage, décontamination et dégraissage, si l’examen sous éclairage le confirme. C’est le bon moment pour protéger le vernis, avant que les lavages ne le marquent.',
        'Une voiture d’occasion a souvent un passé : rouleaux de lavage, éléments repeints, parfois un ancien polissage. L’inspection dit alors quels panneaux peuvent être corrigés, et jusqu’où : sur une voiture récente, le vernis ne mesure souvent que quelques dizaines de microns. La céramique vient ensuite, sur un vernis remis à niveau.',
      ],
    },
    {
      type: 'blocks',
      id: 'ceramique-autres-surfaces',
      kicker: 'Au-delà de la peinture',
      title: 'Jantes, vitres, phares : *la céramique en option*',
      items: [
        {
          title: 'Jantes et vitres',
          text: ['Une céramique pour les jantes ou pour les vitres est proposée en option du forfait. Précisez-le dans votre demande de devis.'],
        },
        {
          title: 'Phares',
          text: [`Après une [rénovation de phares](/renovation-phares/), le traitement céramique des optiques est une option à ${priceText.headlightsCeramic}.`],
        },
        {
          title: 'Covering',
          text: ['Un film mat ou satiné ne se traite pas comme une peinture. Certaines protections sont formulées pour les films : demandez-nous si elles conviennent à votre référence.'],
        },
      ],
    },
    {
      type: 'blocks',
      id: 'ceramique-entretien',
      kicker: 'Après la pose',
      title: 'Les premiers jours, *puis au quotidien*',
      lead: 'Le revêtement continue de durcir après la restitution. La consigne exacte dépend du produit posé : elle vous est donnée en main propre.',
      items: [
        {
          title: 'Les premières 24 heures',
          text: ['En règle générale, ni pluie ni lavage.'],
        },
        {
          title: 'La première semaine',
          text: ['Ni shampoing ni produit, le temps que la couche durcisse.'],
        },
        {
          title: 'Ensuite, à la main',
          text: ['Deux seaux, un gant microfibre propre, un shampoing au pH neutre, du toit vers les bas de caisse. Pas de portique à rouleaux.'],
        },
        {
          title: 'Les taches, sans attendre',
          text: ['Fientes, sève, insectes et calcaire attaquent le vernis au soleil, même protégé : retirez-les vite, sans frotter à sec.'],
        },
      ],
    },
    {
      type: 'prose',
      id: 'ceramique-depuis-tours',
      local: true, // read with the address, lower on the page (src/templates/pages.js, visitBlock)
      kicker: 'Venir de Tours',
      title: 'Un atelier à Vouvray, *à 13 km de Tours*',
      text: [
        'L’atelier SOLAR CAR 37 se trouve à Vouvray, 395 rue des Entrepreneurs, au nord-est de l’agglomération : 13 km du centre de Tours par la route, environ 11 minutes sans bouchons. Il est ouvert du lundi au vendredi, de 8 h à 12 h et de 13 h à 17 h ; le plan d’accès est sur la page de [l’atelier](/atelier-vouvray/).',
        'Un traitement céramique ne se réserve pas en ligne. [Décrivez votre voiture](/contact/?prestation=detailing-carrosserie&forfait=signature) (modèle, année, couleur, défauts remarqués) ou appelez le 06 12 04 57 00 : nous convenons d’un rendez-vous pour examiner la peinture, et le prix, la durée et le jour du dépôt sont fixés à ce moment-là.',
        'Vous hésitez entre un polissage seul et une céramique ? La page [detailing](/detailing-carrosserie/#comparatif-forfaits) présente les quatre forfaits côte à côte.',
      ],
    },
  ],
  faq: [
    {
      q: 'Combien coûte un traitement céramique ?',
      a: `À partir de ${from} à l’atelier SOLAR CAR 37 de Vouvray, près de Tours, dans le forfait Signature céramique, qui comprend la correction de la peinture. Le montant exact dépend de l’état du vernis et du gabarit de la voiture. Le devis est gratuit, avec une réponse ${quoteTerms.reply}.`,
    },
    {
      q: 'Combien de temps tient une céramique ?',
      a: 'Plus longtemps qu’une cire, qui tient quelques semaines, ou qu’un scellant, de l’ordre de quelques mois. Nous n’annonçons pas de durée chiffrée : elle dépend du produit posé, du stationnement et surtout de la façon dont la voiture est lavée ensuite.',
    },
    {
      q: 'Faut-il polir la voiture avant un traitement céramique ?',
      a: 'Sur un vernis marqué, oui : les micro-rayures resteraient visibles sous le revêtement. Sur une peinture neuve ou impeccable, la céramique peut se poser sans polissage, après lavage, décontamination et dégraissage, si l’examen sous éclairage le confirme.',
    },
    {
      q: 'La céramique protège-t-elle des rayures et des gravillons ?',
      a: 'Non. Elle résiste mieux aux salissures et aux produits agressifs et rend le lavage plus simple, mais un gravillon ou une rayure franche la traverse. Seul un film de protection de peinture (PPF) est conçu pour les impacts.',
    },
    {
      q: 'Quand peut-on laver la voiture après la pose ?',
      a: 'En règle générale, ni pluie ni lavage pendant les premières 24 heures, puis ni shampoing ni produit pendant une semaine environ. La consigne exacte dépend du produit posé : nous vous la donnons à la restitution.',
    },
    {
      q: 'Combien de temps faut-il laisser la voiture ?',
      a: 'Cela dépend de l’état du vernis : une correction en plusieurs étapes suivie d’une céramique demande plus de temps qu’une peinture neuve, et le revêtement a besoin de son temps de séchage. La durée figure sur le devis.',
    },
    {
      q: 'Peut-on réserver un traitement céramique en ligne ?',
      a: 'Non : la réservation en ligne concerne les vitres et les feux teintés. Envoyez votre demande par le formulaire de devis ou appelez le 06 12 04 57 00 pour convenir d’un rendez-vous d’examen de la peinture.',
    },
  ],
};
