/**
 * Guide « Detailing automobile : c’est quoi, étape par étape » (1 December 2026).
 *
 * Facts from content/pricing.js (detailing.steps, detailing.packages and their starting prices, 30
 * December 2026), content/sections/detailing-carrosserie.js (the four forfaits, the steps, the
 * FAQ), content/site.js (address, hours, phone) and content/realisations.js (photo). The comparison of protections, the inspection in detail, the new / used car
 * question and the care after a ceramic coating belong to /guides/polissage-ceramique-cire/:
 * linked, not repeated. FAQ answers are plain text.
 */
import { priceText as P } from '../pricing.js';

export const guide = {
  slug: 'detailing-voiture-etapes',
  title: 'Detailing automobile : c’est quoi, étape par étape',
  seo: {
    title: 'Detailing auto : c’est quoi, les étapes | SOLAR CAR 37',
    description:
      `Detailing automobile : la différence avec un lavage, les étapes (décontamination, polissage, protection) et quatre forfaits dès ${P.detailingFrom()}, près de Tours.`,
  },
  kicker: 'Detailing',
  updated: '2026-12-01',
  published: '2026-12-01',
  service: 'detailing-carrosserie',
  still: 'detailing',
  photo: { id: 'porsche-911-detailing', focus: '50% 84%', alt: 'Porsche 911 orange après un detailing extérieur, devant l’atelier SOLAR CAR 37 de Vouvray' },
  intro:
    'Le mot « detailing » s’emploie partout, parfois pour un simple lavage soigné. Il désigne pourtant un travail précis : nettoyer la voiture en profondeur, corriger la peinture si elle en a besoin, puis la protéger. Voici ce qu’il recouvre, comment il se déroule à l’atelier, étape par étape, et quel forfait correspond à votre voiture.',
  sections: [
    {
      h2: 'Le detailing, c’est quoi ?',
      p: [
        'Le detailing consiste à remettre une carrosserie dans le meilleur état possible, élément par élément. On la nettoie en profondeur, on retire ce que le lavage laisse en place, on corrige par polissage les micro-rayures et les hologrammes qui ternissent la teinte, puis on protège la peinture pour qu’elle garde sa profondeur.',
        'Le mot vient de l’anglais *detail* : au lieu de passer un coup d’éponge sur l’ensemble, on traite chaque zone avec la méthode qui lui convient. Jantes, pneus, joints, plastiques extérieurs, vitrages et optiques font partie du travail, au même titre que les panneaux peints.',
      ],
    },
    {
      h2: 'Lavage ou detailing : ce qui change',
      p: [
        'Un lavage, même soigné, retire la saleté posée sur la carrosserie. Le detailing va plus loin sur trois points : il décontamine le vernis, il le corrige si besoin, et il le protège.',
      ],
      table: {
        caption: 'Repères généraux : le contenu exact d’un detailing est fixé au devis',
        head: ['', 'Lavage classique', 'Detailing'],
        rows: [
          ['Objectif', 'Retirer la saleté du moment', 'Remettre la peinture en état, puis la protéger'],
          ['Premier contact', 'Souvent une brosse ou une éponge, d’emblée', 'Après une mousse active qui emporte une partie de la saleté sans frotter'],
          ['Particules incrustées', 'Restent fixées dans le vernis', 'Retirées par décontamination ferreuse et argile'],
          ['Micro-rayures, hologrammes', 'Inchangés, parfois aggravés par les rouleaux', 'Atténués ou retirés par polissage, selon le forfait'],
          ['Protection', 'Aucune protection durable', 'Protection légère, scellant ou céramique, selon le forfait'],
          ['Jantes, joints, vitrages', 'Un passage rapide', 'Repris un à un en finition'],
        ],
      },
    },
    {
      h2: 'Avant de commencer : regarder la peinture',
      p: [
        'Un detailing sérieux commence sans eau ni machine. La carrosserie est examinée sous un éclairage qui révèle micro-rayures, hologrammes, traces gravées et éléments repeints. Avant une correction, une jauge d’épaisseur aide aussi, selon le véhicule, à repérer les panneaux repeints ou déjà polis.',
        'Cet examen sert à vous dire, avant de commencer, ce que le polissage corrigera et ce qu’il ne corrigera pas. Ce qu’il révèle, et la marge de vernis dont dispose une peinture, sont détaillés dans notre guide [polissage, céramique ou cire](/guides/polissage-ceramique-cire/).',
      ],
    },
    {
      h2: 'Étape 1 : nettoyer sans rayer',
      p: [
        'Tant que du sable ou de la boue restent sur la carrosserie, chaque passage de gant risque de les traîner sur le vernis. Le nettoyage suit donc un ordre pensé pour limiter les frottements :',
      ],
      list: [
        '*le prélavage à la mousse active* : la mousse recouvre la carrosserie, puis coule le long des panneaux jusqu’au sol en emportant une bonne partie de la saleté, sans frotter ;',
        '*les jantes* : nettoyées avant la carrosserie, pour ne pas projeter leur saleté sur des panneaux déjà propres ;',
        '*le lavage manuel* : au gant microfibre, du toit vers les bas de caisse, les zones les plus sales en dernier ;',
        '*le rinçage* : soigné, pour ne laisser ni shampoing ni saleté avant l’étape suivante.',
      ],
    },
    {
      h2: 'Étape 2 : décontaminer ce que le lavage laisse',
      p: [
        'Une peinture qui sort du lavage peut encore accrocher sous les doigts. En cause : de fines particules fixées dans le vernis, comme la poussière de frein ou la limaille, que le shampoing ne retire pas.',
        'Le décontaminant ferreux s’en charge : au contact des particules métalliques, il vire au violet et ruisselle sur la carrosserie en les dissolvant. Si besoin, un détachant traite les points de goudron, puis la barre d’argile retire les derniers résidus. Un rinçage haute pression à l’eau claire, du toit vers le bas, emporte le tout au sol.',
        'La peinture devient alors lisse au toucher : c’est la condition d’un polissage propre et d’une protection qui accroche bien.',
      ],
    },
    {
      h2: 'Étape 3 : corriger, seulement si la peinture le demande',
      p: [
        'Le polissage retire une très fine épaisseur de vernis pour en niveler la surface : c’est ce qui efface les micro-rayures et les hologrammes. Il n’est donc jamais systématique. Le forfait Essentiel s’en passe entièrement.',
        'Quand il est prévu, les joints, les plastiques bruts et les arêtes fragiles sont d’abord protégés. La polisseuse travaille ensuite panneau par panneau. Une zone d’essai permet de retenir la méthode la moins agressive qui donne le résultat attendu : une étape pour le forfait Éclat, plusieurs pour Correction, selon l’état pour Signature céramique.',
      ],
    },
    {
      h2: 'Étape 4 : protéger, puis finir',
      p: [
        'Après un polissage, la carrosserie est dégraissée : les résidus de polish sont retirés pour que la protection accroche au vernis, et non à un film gras. Vient ensuite la protection prévue au forfait (protection légère, scellant ou [revêtement céramique](/traitement-ceramique/)), avec le temps de séchage qu’elle demande.',
        'Les finitions font la différence à la livraison : jantes lustrées, brillant sur les pneus, joints, vitrages et optiques repris un à un. Un dernier contrôle sous la lumière permet de vérifier chaque élément. À la restitution, nous vous expliquons comment laver la voiture pour garder le résultat.',
      ],
    },
    {
      h2: 'Les quatre forfaits, et pour quelle voiture',
      p: [
        'Les forfaits suivent tous le même ordre : nettoyer, décontaminer, corriger si besoin, protéger. Chacun reprend le précédent et va un peu plus loin. Jantes, pneus et vitres extérieures sont nettoyés dans tous ; l’intérieur est en option.',
      ],
      table: {
        caption: 'Contenu indicatif, ajusté au devis selon le véhicule et l’état de la peinture',
        head: ['', 'Essentiel', 'Éclat', 'Correction', 'Signature céramique'],
        rows: [
          ['Prix, à partir de', ...['essentiel', 'eclat', 'correction', 'signature'].map((id) => P.detailingFrom(id))],
          ['Polissage', 'Aucun', 'Une étape', 'Plusieurs étapes', 'Selon l’état'],
          ['Micro-rayures retirées', 'Aucune', 'Une partie', 'La majorité, selon le vernis', 'Selon l’état'],
          ['Protection', 'Légère', 'Scellant', 'Scellant', 'Revêtement céramique'],
          ['Pour quelle voiture', 'Peinture en bon état, peu marquée, ou grand nettoyage de saison', 'Peinture un peu terne, légèrement micro-rayée, ou voiture à vendre', 'Vernis voilé par les rouleaux ou d’anciens polissages, surtout sur une teinte foncée', 'Voiture gardée longtemps, peinture neuve à protéger, lavages plus simples au quotidien'],
        ],
      },
    },
    {
      h2: 'Prix et durée d’un detailing',
      p: [
        `À l’atelier, le forfait Essentiel commence à ${P.detailingFrom('essentiel')}, Éclat à ${P.detailingFrom('eclat')}, Correction à ${P.detailingFrom('correction')} et Signature céramique à ${P.detailingFrom('signature')}.`,
        'Un même forfait ne demande pas le même travail sur une citadine peu marquée et sur un grand SUV au vernis voilé. Le montant exact dépend donc de l’état de la peinture et du gabarit du véhicule. Le *devis est gratuit*, et le prix est confirmé après examen de la carrosserie.',
        'Il en va de même pour la durée d’immobilisation. Un Essentiel est bien plus rapide qu’une correction en plusieurs étapes suivie d’une céramique, qui demande en plus un temps de séchage. Elle figure sur le devis, et nous convenons ensemble du jour où vous déposez la voiture.',
        'Un detailing ne fait pas de miracle sur tout : une rayure qui accroche l’ongle peut être atténuée, rarement effacée, et un éclat de gravillon qui a traversé le vernis relève de la retouche ou de la carrosserie.',
      ],
    },
    {
      h2: 'Un detailing à l’atelier de Vouvray, près de Tours',
      p: [
        'SOLAR CAR 37 réalise ses detailings au 395 rue des Entrepreneurs, 37210 Vouvray, dans la zone d’activités de l’Étang Vignon, à 13 km de Tours. Polissage et céramique se font sur place, dans un local propre et bien éclairé. L’atelier est ouvert du lundi au vendredi, de 8 h à 12 h et de 13 h à 17 h.',
        'Le detailing ne se réserve pas en ligne. Pour [demander un devis](/contact/?prestation=detailing-carrosserie), indiquez le modèle, l’année, la couleur et l’usage de la voiture, les défauts remarqués et le forfait qui vous intéresse, ou appelez l’atelier au 06 12 04 57 00. Des voitures passées entre nos mains sont présentées dans nos [réalisations](/realisations/), et notre page [detailing près de Tours](/detailing-carrosserie/#detailing-pres-de-tours) s’adresse aux conducteurs de l’agglomération.',
      ],
    },
  ],
  faq: [
    {
      q: 'Combien coûte un detailing ?',
      a: `De ${P.detailingFrom('essentiel')} pour un Essentiel à ${P.detailingFrom('signature')} pour un forfait Signature céramique, en prix de départ, à l’atelier SOLAR CAR 37 de Vouvray, près de Tours. Le montant exact dépend de l’état de la peinture et du gabarit du véhicule. Le devis est gratuit.`,
    },
    {
      q: 'Peut-on faire un detailing sans polissage ?',
      a: 'Oui, c’est le forfait Essentiel : prélavage à la mousse active, lavage manuel, décontamination ferreuse, argile, jantes, vitres extérieures et protection légère en finition. Il convient à une peinture en bon état ou à un grand nettoyage de saison.',
    },
    {
      q: 'Pourquoi le produit devient-il violet sur la carrosserie ?',
      a: 'C’est le décontaminant ferreux. Il vire au violet au contact des particules métalliques fixées dans le vernis, comme la poussière de frein ou la limaille, et les dissout. Plus la couleur est marquée, plus il y en avait. Il est ensuite rincé à l’eau claire.',
    },
    {
      q: 'L’intérieur est-il compris ?',
      a: 'Les forfaits portent sur l’extérieur : carrosserie, jantes, pneus, vitres extérieures, joints et plastiques extérieurs. Le nettoyage de l’intérieur est proposé en option avec chacun d’eux.',
    },
    {
      q: 'Les phares jaunis sont-ils traités pendant un detailing ?',
      a: 'Les optiques sont nettoyées en finition, mais la rénovation des phares jaunis est une prestation distincte, avec son propre ponçage et sa protection. Elle peut être prévue sur le même devis.',
    },
  ],
};
