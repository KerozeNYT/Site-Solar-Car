/**
 * « detailing-tours » (content/landings.js), written on 1 December 2026 from the service page, content/covering.js,
 * content/pricing.js, content/booking.js and content/zones-data.js only: on quote, no price.
 * The workshop is in Vouvray: nothing here may read as if it were in Tours.
 */
/**
 * Local page « detailing Tours » (/detailing-tours/): also aimed at « polissage Tours »,
 * « lavage esthétique Tours ». « Traitement céramique » has its own page since 7 December 2026
 * (content/landings/traitement-ceramique.js), linked from here.
 *
 * Facts from content/sections/detailing-carrosserie.js (forfaits, steps, care, limits of
 * polishing), content/pricing.js (`detailing`: no validated price, everything « sur devis »),
 * content/site.js (`business`: address, hours, phone), content/zones-data.js (Tours 13,1 km by
 * road, 11 min without traffic; Saint-Cyr-sur-Loire 13 min, Saint-Pierre-des-Corps 12 min,
 * Chambray-lès-Tours 15 min, Joué-lès-Tours 16 min, Montlouis-sur-Loire 9 min),
 * content/realisations.js (BMW M2, Porsche 911, Mazda 3) and content/booking.js (only window
 * tint and tinted lights are booked online). No price, no duration, no warranty.
 *
 * FAQ answers are plain text (no *emphasis*, no links).
 */
export const landing = {
  slug: 'detailing-tours',
  service: 'detailing-carrosserie',
  name: 'Detailing',
  seo: {
    title: 'Detailing Tours : polissage et céramique | SOLAR CAR 37',
    description:
      'Detailing pour Tours à Vouvray (13 km) : lavage esthétique, polissage, correction de peinture et traitement céramique. Quatre forfaits, sur devis.',
  },
  kicker: 'Detailing · Vouvray, près de Tours',
  h1: 'Detailing Tours : *votre atelier à Vouvray*',
  lead: 'Lavage esthétique, polissage, correction de peinture ou traitement céramique : l’atelier SOLAR CAR 37 vous reçoit sur rendez-vous à Vouvray, à 13,1 km du centre de Tours. Quatre forfaits, chiffrés sur devis une fois la peinture examinée.',
  photo: {
    id: 'bmw-m2-detailing-lustrage-avant',
    alt: 'BMW M2 noire après detailing devant l’atelier de Vouvray, reflets nets sur le capot et les ailes',
    focus: '50% 77%',
  },
  proof: ['Atelier à 13,1 km du centre de Tours', 'Du lundi au vendredi, 8 h – 12 h et 13 h – 17 h', 'Sur rendez-vous, devis détaillé'],
  sections: [
    {
      type: 'prose',
      id: 'detailing-depuis-tours',
      kicker: 'Venir de Tours',
      title: 'De Tours à l’atelier : *trajet, horaires, dépôt*',
      text: [
        'L’atelier n’est pas dans Tours même, mais à Vouvray, au nord-est de l’agglomération : zone d’activités de l’Étang Vignon, 395 rue des Entrepreneurs. Depuis le centre de Tours, comptez 13,1 km et environ 11 minutes sans bouchons, par l’A10, le quai de la Loire puis la route de Monnaie.',
        'De Saint-Cyr-sur-Loire, les quais de la rive droite y mènent en 13 minutes environ ; de Saint-Pierre-des-Corps, de Chambray-lès-Tours ou de Joué-lès-Tours, l’A10 en 12 à 16 minutes. Montlouis-sur-Loire, sur l’autre rive, est à 9 minutes, et Tours-Nord se trouve déjà du même côté de la Loire que l’atelier.',
        'L’atelier est ouvert du lundi au vendredi, de 8 h à 12 h et de 13 h à 17 h. Un detailing ne se réserve pas en ligne : nous convenons d’un rendez-vous pour examiner la peinture, et le forfait, le prix, la durée d’immobilisation et le jour du dépôt sont fixés à ce moment-là. Le plan d’accès est sur la page de [l’atelier](/atelier-vouvray/).',
      ],
    },
    {
      type: 'packages',
      id: 'forfaits-detailing',
      kicker: 'Forfaits',
      title: 'Quatre forfaits, *du lavage à la céramique*',
      lead: 'Chaque niveau reprend le précédent et ajoute une étape. Le bon niveau se choisit voiture sous les yeux : polir un vernis sain n’apporte rien.',
      items: [
        {
          id: 'essentiel',
          kicker: 'Sans polissage',
          label: 'Essentiel',
          tagline: 'Le lavage esthétique extérieur, fait dans les règles, sans toucher au vernis.',
          includes: [
            'Prélavage à la mousse active, avant tout contact',
            'Lavage manuel au gant, de haut en bas',
            'Décontamination ferreuse, puis argile',
            'Jantes décontaminées, pneus ravivés',
            'Vitres extérieures, joints et plastiques extérieurs',
            'Protection légère pour finir',
          ],
          forWho: 'une peinture saine et peu marquée, ou le grand nettoyage de saison.',
        },
        {
          id: 'eclat',
          kicker: 'Polissage en une étape',
          label: 'Éclat',
          tagline: 'L’Essentiel, plus un polissage « one step » qui redonne des reflets à la teinte.',
          includes: [
            'Tout le forfait Essentiel',
            'Polissage en une étape, élément par élément',
            'Une partie des micro-rayures atténuée',
            'Dégraissage, puis scellant (sealant)',
          ],
          forWho: 'une teinte devenue terne, un vernis légèrement micro-rayé, ou une voiture à vendre.',
        },
        {
          id: 'correction',
          kicker: 'Polissage en plusieurs étapes',
          label: 'Correction',
          tagline: 'Une vraie *correction de peinture* : une phase de correction, puis une de finition.',
          includes: [
            'Lavage et décontamination complets',
            'Inspection sous éclairage, mesure d’épaisseur selon le véhicule',
            'Polissage en plusieurs étapes',
            'La majorité des micro-rayures et hologrammes retirée, selon le vernis',
            'Dégraissage, puis scellant',
          ],
          forWho: 'un vernis voilé par les rouleaux de lavage ou un ancien polissage, surtout sur une teinte foncée.',
        },
        {
          id: 'signature',
          kicker: 'Correction + céramique',
          label: 'Signature céramique',
          tagline: 'La peinture corrigée selon son état, puis scellée sous un *revêtement céramique*.',
          includes: [
            'Lavage et décontamination complets',
            'Correction en une ou plusieurs étapes, selon l’état',
            'Dégraissage de toute la carrosserie',
            'Revêtement céramique sur les surfaces peintes',
            'Temps de séchage respecté, consignes pour les premières semaines',
          ],
          forWho: 'une voiture gardée longtemps, une peinture neuve à protéger d’emblée, ou des lavages plus simples ensuite.',
        },
      ],
      note: 'Tous les forfaits sont *sur devis* : le prix dépend de l’état de la peinture et du gabarit du véhicule. L’intérieur se traite en option. Le comparatif complet est sur la page [detailing carrosserie](/detailing-carrosserie/).',
    },
    {
      type: 'steps',
      id: 'deroule-detailing',
      kicker: 'Déroulé',
      title: 'De votre demande à *la restitution*',
      lead: 'Pour un forfait Essentiel, l’étape du polissage est simplement sautée.',
      items: [
        {
          title: 'Votre demande',
          text: 'Par le [formulaire de devis](/contact/?prestation=detailing-carrosserie) ou au 06 12 04 57 00 : modèle, année, couleur, défauts remarqués et forfait envisagé.',
        },
        {
          title: 'Examen sous éclairage',
          text: 'La lumière révèle micro-rayures, hologrammes et éléments repeints ; avant une correction, une jauge mesure si besoin l’épaisseur de peinture. Prix, durée et date de dépôt sont alors confirmés.',
        },
        {
          title: 'Lavage et décontamination',
          text: 'Mousse active avant tout contact, lavage au gant de haut en bas, décontaminant ferreux et argile : la peinture doit être lisse avant d’être polie.',
        },
        {
          title: 'Polissage',
          text: 'Une zone d’essai permet de retenir la méthode la moins agressive qui donne le résultat voulu : une étape pour Éclat, plusieurs pour Correction, selon l’état pour Signature.',
        },
        {
          title: 'Protection',
          text: 'La carrosserie est dégraissée, puis vient la protection prévue au forfait (légère, scellant ou céramique), avec le temps de séchage nécessaire.',
        },
        {
          title: 'Contrôle et restitution',
          text: 'Jantes, vitres et plastiques repris, contrôle sous lumière, puis conseils de lavage pour garder le résultat.',
        },
      ],
    },
    {
      type: 'prose',
      id: 'polissage-ou-ceramique',
      kicker: 'Bien choisir',
      title: 'Polissage ou céramique : *ce que fait chacun*',
      text: [
        'Le *polissage* agit dans le vernis : il en retire une épaisseur infime pour niveler micro-rayures et hologrammes, et rend profondeur et reflets. Le mot « lustrage » désigne souvent une passe plus légère, qui ravive la brillance sans vraiment corriger : sur un devis, demandez combien d’étapes de polissage sont prévues.',
        'Le *traitement céramique* se pose au-dessus. Il ne corrige rien : il fige l’état de la peinture sous une couche qui résiste mieux aux salissures et simplifie les lavages. Sur un vernis voilé, les micro-rayures resteraient visibles dessous, d’où la correction qui ouvre le forfait Signature. Sur une peinture neuve ou impeccable, en revanche, la céramique peut se poser sans polissage, si l’examen le confirme.',
        'Deux limites à connaître. Sur une voiture récente, le vernis ne mesure souvent que quelques dizaines de microns : une rayure qui accroche l’ongle sera atténuée plus qu’effacée. Et ni l’un ni l’autre n’arrête un gravillon : seul un film de protection de peinture (PPF) est conçu pour les impacts.',
      ],
      note: 'Pour aller plus loin : la page [traitement céramique](/traitement-ceramique/) et notre guide [polissage, céramique ou cire](/guides/polissage-ceramique-cire/).',
    },
    {
      type: 'blocks',
      id: 'entretien-detailing',
      kicker: 'Après le detailing',
      title: 'Garder le résultat *au quotidien*',
      lead: 'Un vernis corrigé peut se rayer de nouveau dès le premier lavage brutal. Quelques habitudes suffisent, avec ou sans céramique.',
      items: [
        {
          title: 'Deux seaux, un gant',
          text: ['Shampoing au pH neutre dans un seau, rinçage du gant microfibre dans l’autre, du haut vers le bas ; séchage à la microfibre épaisse ou par soufflage, jamais à la raclette.'],
        },
        {
          title: 'Pas de rouleaux',
          text: ['Les portiques à brosses sont l’une des premières causes de micro-rayures. En station, préférez la haute pression sans contact, lance tenue à distance.'],
        },
        {
          title: 'Après une céramique',
          text: ['En règle générale, ni pluie ni lavage pendant 24 heures, ni shampoing pendant une semaine environ. La consigne exacte, propre au produit, vous est donnée à la restitution.'],
        },
        {
          title: 'Fientes, sève, insectes',
          text: ['Au soleil, ils attaquent le vernis, même protégé : retirez-les vite avec un produit adapté et une microfibre humide, sans frotter à sec.'],
        },
      ],
    },
    {
      type: 'prose',
      id: 'realisations-detailing',
      kicker: 'Réalisations',
      title: 'Des voitures *passées par l’atelier*',
      text: [
        'Trois detailings extérieurs figurent dans nos [réalisations](/realisations/), photographiés devant l’atelier : une *BMW M2* noire, au noir profond et sans voile, dont le capot reflète les nuages ; une *Porsche 911* d’un orange éclatant et uniforme, du capot aux ailes arrière ; une *Mazda 3* gris clair, nette sur le bardage sombre de l’atelier. Le noir reste la teinte la plus exigeante : la moindre trace de lavage s’y voit.',
        'Pour un devis, [présentez-nous votre voiture](/contact/?prestation=detailing-carrosserie) ; pour l’offrir, la [carte cadeau](/carte-cadeau/) se dépense sur toutes nos prestations. Et pour les vitres, voyez la page [vitres teintées pour Tours](/vitres-teintees-tours/).',
      ],
    },
  ],
  faq: [
    {
      q: 'Où faire un detailing près de Tours ?',
      a: 'À l’atelier SOLAR CAR 37, 395 rue des Entrepreneurs à Vouvray, dans la zone de l’Étang Vignon : 13,1 km du centre de Tours par la route, environ 11 minutes sans bouchons, par l’A10 puis le quai de la Loire.',
    },
    {
      q: 'Peut-on réserver un detailing en ligne ?',
      a: 'Non : la réservation en ligne concerne les vitres et les feux teintés. Un detailing se chiffre après examen de la peinture : envoyez votre demande par le formulaire de devis ou appelez le 06 12 04 57 00 pour convenir d’un rendez-vous.',
    },
    {
      q: 'Combien coûte un detailing ou un traitement céramique ?',
      a: 'Tout est sur devis. Le prix dépend de l’état du vernis, du forfait et du gabarit de la voiture : une citadine peu marquée ne demande pas le travail d’un grand SUV foncé voilé par les rouleaux. Il est confirmé après examen de la carrosserie.',
    },
    {
      q: 'Combien de temps faut-il laisser la voiture ?',
      a: 'Cela dépend du forfait et de l’état du vernis : un Essentiel est bien plus court qu’une correction suivie d’une céramique, qui demande aussi un temps de séchage. La durée figure sur le devis, et le jour du dépôt se fixe avec vous.',
    },
    {
      q: 'Le lavage intérieur est-il compris ?',
      a: 'Les forfaits portent sur l’extérieur : carrosserie, jantes, pneus, vitres, joints et plastiques. L’intérieur est proposé en option avec chacun d’eux ; précisez-le dans votre demande.',
    },
    {
      q: 'Le polissage efface-t-il les rayures profondes ?',
      a: 'Il retire surtout les défauts de surface, micro-rayures de lavage et hologrammes. Une rayure qui accroche l’ongle est atténuée, rarement effacée ; si l’apprêt ou le métal apparaît, c’est un travail de retouche ou de carrosserie.',
    },
  ],
};
