/**
 * « covering-tours » (content/landings.js), written on 1 December 2026 from the service page, content/covering.js,
 * content/pricing.js, content/booking.js and content/zones-data.js only: on quote, no price.
 * The workshop is in Vouvray: nothing here may read as if it were in Tours.
 */
/**
 * Local page « covering Tours » (/covering-tours/): also aimed at « covering voiture Tours »,
 * « déchromage Tours », « toit noir Tours ».
 *
 * Facts from content/covering.js (finishes, effects, the six brands, preparation),
 * content/sections/covering-dechromage.js (complete / partial, door frames, roof, care, durability
 * as the makers' claim, registration and insurance), content/sections/dechromage.js (parts,
 * finishes, exhaust tips and radar sensors left out), content/pricing.js and content/booking.js
 * (covering and déchromage on quote, never booked online), content/site.js (`business`),
 * content/zones-data.js (Tours 13,1 km by road, 11 min without traffic; Saint-Cyr-sur-Loire
 * 13 min, Saint-Pierre-des-Corps 12 min, Chambray-lès-Tours 15 min, Joué-lès-Tours 16 min,
 * Montlouis-sur-Loire 9 min) and content/realisations.js (McLaren 720S, BMW M2 violet, Audi A6
 * Allroad, Mercedes Classe A, BMW or chromé). No price, no lifespan, no warranty, no duration of
 * the work.
 *
 * FAQ answers are plain text (no *emphasis*, no links).
 */
export const landing = {
  slug: 'covering-tours',
  service: 'covering-dechromage',
  name: 'Covering',
  seo: {
    title: 'Covering voiture Tours, toit noir, déchromage | SOLAR CAR 37',
    description:
      'Covering voiture pour Tours, à Vouvray (13 km) : couleur complète, toit noir, rétroviseurs, déchromage. Brillant, satiné, mat ou carbone, sur devis.',
  },
  kicker: 'Covering · Vouvray, près de Tours',
  h1: 'Covering Tours : *votre atelier à Vouvray*',
  lead: 'Couleur complète, toit noir, rétroviseurs contrastés ou chromes passés au noir : l’atelier SOLAR CAR 37 habille votre voiture à Vouvray, à 13,1 km du centre de Tours. Les nuanciers se consultent sur rendez-vous, et chaque projet est chiffré sur devis.',
  photo: {
    id: 'bmw-m2-covering-violet-34',
    alt: 'BMW M2 en covering violet brillant devant l’atelier de Vouvray, jantes bronze',
    focus: '60% 50%',
  },
  proof: ['Atelier à 13,1 km du centre de Tours', 'Nuanciers de six marques sur place', 'Du lundi au vendredi, sur rendez-vous'],
  sections: [
    {
      type: 'prose',
      id: 'covering-depuis-tours',
      kicker: 'Venir de Tours',
      title: 'Choisir sa teinte à Vouvray, *à 11 minutes de Tours*',
      text: [
        'Un covering se choisit sur l’échantillon, pas sur un écran : le premier rendez-vous a donc lieu à l’atelier, zone d’activités de l’Étang Vignon à Vouvray, 395 rue des Entrepreneurs. Depuis le centre de Tours, comptez 13,1 km et environ 11 minutes sans bouchons, par l’A10, le quai de la Loire puis la route de Monnaie.',
        'De Saint-Cyr-sur-Loire, les quais de la rive droite y mènent en 13 minutes environ ; de Saint-Pierre-des-Corps, de Chambray-lès-Tours ou de Joué-lès-Tours, l’A10 en 12 à 16 minutes. Montlouis-sur-Loire, de l’autre côté du fleuve, est à 9 minutes. Plan d’accès : page de [l’atelier](/atelier-vouvray/).',
        'Sur place, les nuanciers 3M™, Avery Dennison, TeckWrap, Oracal, APA et Ravoony se parcourent avec vous ; l’échantillon est tenu contre votre carrosserie, puis regardé dehors, au soleil et à l’ombre. L’atelier est ouvert du lundi au vendredi, de 8 h à 12 h et de 13 h à 17 h. La durée d’immobilisation, qui dépend des surfaces, des démontages et du film, est écrite sur le devis.',
      ],
    },
    {
      type: 'blocks',
      id: 'covering-total-partiel',
      kicker: 'Total ou partiel',
      title: 'Toute la voiture *ou quelques éléments*',
      lead: 'Chaque zone se décide à part, avec sa propre référence de film, et le devis reprend exactement ce que vous retenez.',
      items: [
        {
          title: 'Covering complet',
          text: ['Ailes, portières, capot, hayon, boucliers et bas de caisse changent de teinte ou de finition, la peinture d’origine restant dessous. Les encadrements de portes, visibles portière ouverte, sont une option étudiée selon la voiture.'],
        },
        {
          title: 'Toit noir',
          text: ['Un toit noir brillant affine la silhouette et prolonge visuellement des vitres teintées ; satiné, mat ou carbone sont aussi possibles. À plat face au soleil, le toit est la zone la plus exposée : le film se choisit en conséquence.'],
        },
        {
          title: 'Rétroviseurs et capot',
          text: ['Des coques de rétroviseurs contrastées suffisent parfois à personnaliser une voiture discrète ; un capot mat ou carbone durcit la face avant.'],
        },
        {
          title: 'Becquet et bas de caisse',
          text: ['Becquet, lame avant, jupes latérales ou diffuseur en noir ou en carbone soulignent les lignes basses sans toucher au reste.'],
        },
        {
          title: 'Filets et accents',
          text: ['Bandes sur le capot, liseré sur le bouclier, filets le long des bas de caisse : de petites touches qui changent une silhouette.'],
        },
        {
          title: 'Les chromes',
          text: ['Calandre, entourages de vitres, baguettes et logos : c’est le déchromage, présenté plus bas.'],
        },
      ],
    },
    {
      type: 'compare',
      id: 'finitions-covering',
      kicker: 'Finitions',
      title: 'Brillant, satiné ou mat : *ce qui change au quotidien*',
      lead: 'La finition décrit la surface du film ; l’effet, métallisé, nacré, color flip ou carbone, s’y ajoute.',
      caption: 'Repères généraux : tout dépend de la référence, vérifiée sur échantillon à l’atelier.',
      head: ['', 'Brillant', 'Satiné', 'Mat'],
      rows: [
        ['Rendu', 'Reflets nets, proche d’une peinture d’usine', 'Reflets adoucis, teinte plus dense', 'Aucun reflet : volumes et arêtes ressortent'],
        ['Ce qui se voit le plus', 'Les micro-rayures de lavage, comme sur un vernis', 'Moins de traces que le brillant', 'Les marques de doigts'],
        ['Entretien', 'Les mêmes gestes doux qu’un vernis', 'Ni cire ni produit lustrant : il ne se polit pas', 'Produits sans cire ni agent brillant'],
        ['En déchromage (noir)', 'Proche du noir laqué d’usine', 'Adoucit les reflets sans les éteindre', 'L’effet le plus radical'],
      ],
      note: 'Les effets ont leurs contraintes : un métallisé ou un nacré se pose dans le même sens sur tous les panneaux, un color flip se juge sous plusieurs lumières, et les films chromés sont les plus délicats à poser comme à entretenir.',
    },
    {
      type: 'prose',
      id: 'dechromage-tours',
      kicker: 'Déchromage',
      title: 'Faire disparaître *les chromes*',
      text: [
        'Le déchromage, ou chrome delete, habille de film les pièces chromées : calandre, entourages de vitres, baguettes, logos, coques de rétroviseurs, inserts de diffuseur, barres de toit. Elles passent au noir brillant, satiné ou mat, en carbone ou dans une autre teinte, et le chrome d’origine reste intact dessous.',
        'Il se fait seul ou avec un covering : les pièces déjà démontées pour la pose se déchroment dans la foulée, sur un même devis. Deux exceptions : les sorties d’échappement, trop chaudes pour un film adhésif, et la zone d’un capteur radar logé dans une calandre ou un logo. Tout le détail est sur la page [déchromage](/dechromage/).',
      ],
    },
    {
      type: 'steps',
      id: 'deroule-covering',
      kicker: 'Déroulé',
      title: 'Du nuancier à *la restitution*',
      lead: 'Les étapes s’adaptent à chaque véhicule ; leur durée totale est confirmée au devis.',
      items: [
        {
          title: 'Votre demande',
          text: 'Par le [formulaire de devis](/contact/?prestation=covering-dechromage) ou au 06 12 04 57 00 : modèle, année, zones à habiller, teinte repérée.',
        },
        {
          title: 'Nuancier et étude',
          text: 'Deux ou trois références voisines comparées contre votre carrosserie, et l’état de la peinture vérifié : une peinture refaite ou écaillée peut souffrir d’une future dépose.',
        },
        {
          title: 'Devis',
          text: 'Surfaces, démontages, référence exacte du film et durée d’immobilisation. Gardez la référence : elle resservira si un panneau doit être refait.',
        },
        {
          title: 'Préparation et démontage',
          text: 'Lavage, décontamination et dégraissage, puis dépose de ce qui gêne selon la voiture (poignées, feux, logos, joints), pour replier le film derrière les bords.',
        },
        {
          title: 'Pose et post-chauffe',
          text: 'Pose panneau par panneau, puis chauffe des bords et des zones étirées pour figer le film : c’est ce qui évite qu’un bord se soulève.',
        },
        {
          title: 'Remontage et contrôle',
          text: 'Chaque bord est vérifié à la lumière, et vous repartez avec les consignes d’entretien de votre film.',
        },
      ],
    },
    {
      type: 'blocks',
      id: 'entretien-covering',
      kicker: 'Entretien',
      title: 'Faire durer *le film*',
      lead: 'Il n’existe pas de durée unique : chaque fabricant publie une durabilité pour ses gammes, qui reste sa valeur annoncée et non un engagement de l’atelier.',
      items: [
        {
          title: 'Le premier lavage',
          text: ['La colle prend encore quelques jours : le délai avant le premier lavage, propre au film, vous est donné à la restitution. Ensuite, lavage à la main ou au jet sans contact, jamais aux rouleaux.'],
        },
        {
          title: 'Les bords',
          text: ['Lance haute pression à distance, jamais braquée sur un bord de film. En hiver, pas de grattoir sur des entourages de vitres déchromés.'],
        },
        {
          title: 'Les taches',
          text: ['Fientes, sève, insectes et carburant autour de la trappe marquent un film, un mat plus encore : retirez-les sans attendre.'],
        },
        {
          title: 'Le stationnement',
          text: ['Au garage ou sous abri, un film tient plus longtemps que dehors toute l’année ; toit et capot vieillissent plus vite que les portières.'],
        },
      ],
    },
    {
      type: 'prose',
      id: 'realisations-covering',
      kicker: 'Réalisations',
      title: 'Des coverings *sortis de l’atelier*',
      text: [
        'Dans nos [réalisations](/realisations/), la plus spectaculaire est une *McLaren 720S* arrivée orange et repartie en noir satiné, pare-chocs déposé pour replier le film sur les bords. Suivent une *BMW M2* violet brillant sur jantes bronze, une *Audi A6 Allroad* vert kaki mat, une *Mercedes Classe A* grise relevée de filets orange et une *BMW* en or chromé.',
        'Pour votre projet, [décrivez votre voiture](/contact/?prestation=covering-dechromage) : nous revenons vers vous avec un devis détaillé. Les marques et le nuancier 3M™ Série 2080 en ligne sont sur la page [covering](/covering-dechromage/).',
      ],
    },
  ],
  faq: [
    {
      q: 'Où faire un covering près de Tours ?',
      a: 'À l’atelier SOLAR CAR 37, 395 rue des Entrepreneurs à Vouvray, zone de l’Étang Vignon : 13,1 km du centre de Tours, environ 11 minutes sans bouchons. L’atelier reçoit sur rendez-vous, du lundi au vendredi.',
    },
    {
      q: 'Quel est le prix d’un covering voiture ?',
      a: 'Il est établi sur devis, après avoir vu la voiture : il dépend du véhicule, des surfaces habillées, des démontages et du film. Un toit seul et une carrosserie complète avec encadrements de portes ne représentent pas le même travail.',
    },
    {
      q: 'Peut-on faire uniquement le toit en noir ?',
      a: 'Oui. Le toit peut être habillé seul, en noir brillant, satiné, mat ou carbone, tout comme les rétroviseurs, le capot ou le becquet. Chaque zone a sa propre référence de film.',
    },
    {
      q: 'Le déchromage peut-il se faire avec le covering ?',
      a: 'Oui, et c’est souvent plus simple : les pièces démontées pour le covering se déchroment dans la foulée. Le même rendez-vous peut aussi inclure des vitres teintées arrière, avec un seul devis pour l’ensemble.',
    },
    {
      q: 'Le film abîme-t-il la peinture d’origine ?',
      a: 'Sur une peinture d’origine saine, un professionnel le retire en principe proprement. Une peinture refaite, écaillée ou fragile peut souffrir de la dépose : son état est donc vérifié avant toute pose.',
    },
    {
      q: 'Faut-il refaire la carte grise après un changement de couleur ?',
      a: 'D’après les sources que nous avons consultées, le certificat d’immatriculation français ne mentionne pas la couleur : un covering ne devrait donc imposer aucune démarche. Nous ne sommes pas juristes : vérifiez sur service-public.fr ou auprès de l’ANTS, et prévenez votre assureur.',
    },
    {
      q: 'Combien de temps tient un covering ?',
      a: 'Cela dépend du film, de sa teinte, de l’exposition, du stationnement et de l’entretien. Chaque fabricant publie une durabilité pour ses gammes : c’est sa valeur, pas une garantie de l’atelier. Nous vous indiquons celle du film retenu.',
    },
  ],
};
