/**
 * Guide « Covering ou peinture : que choisir ? ». No price, no lifespan, no warranty. Facts on the
 * covering from content/covering.js, content/sections/covering-dechromage.js,
 * content/sections/dechromage.js, content/realisations.js and content/site.js; what is said of
 * paint stays at the level of safe generalities (it is a body shop's job, not the workshop's).
 */
export const guide = {
  slug: 'covering-ou-peinture',
  title: 'Covering ou peinture : que choisir ?',
  seo: {
    title: 'Covering ou peinture : que choisir ? | SOLAR CAR 37',
    description:
      'Changer la couleur de sa voiture : réversibilité, peinture d’origine, finitions, entretien, revente. Le comparatif covering ou peinture pour bien choisir.',
  },
  kicker: 'Covering',
  updated: '2026-12-01',
  published: '2026-12-01',
  service: 'covering-dechromage',
  still: 'covering',
  photo: {
    id: 'bmw-m2-covering-violet-34',
    focus: '60% 50%',
    alt: 'BMW M2 en covering violet brillant, de trois quarts avant devant l’atelier SOLAR CAR, jantes bronze',
  },
  intro:
    'Pour changer la couleur d’une voiture, deux voies existent : la repeindre, ou l’habiller d’un film. Elles ne répondent pas tout à fait aux mêmes projets. Voici ce qui les distingue concrètement, pour choisir selon votre voiture et votre usage.',
  sections: [
    {
      h2: 'Deux façons de changer de couleur',
      p: [
        'Une peinture recouvre la carrosserie d’une nouvelle couche, après préparation et ponçage de l’existant : la teinte d’origine disparaît pour de bon. Ce travail relève d’un carrossier-peintre.',
        'Un covering habille la carrosserie d’un film vinyle adhésif. La peinture d’origine reste dessous, intacte, et réapparaît le jour où le film est retiré. C’est le métier de l’atelier, détaillé sur notre page [covering et déchromage](/covering-dechromage/) : covering complet, partiel ou simples accents.',
      ],
    },
    {
      h2: 'La réversibilité, première différence',
      p: [
        'Avec un film, rien n’est définitif. Le jour où vous voulez revenir à la teinte d’origine, avant une revente ou la fin d’une location par exemple, un professionnel retire le film à chaud, sans forcer, puis nettoie les éventuelles traces de colle.',
        'Une condition : que la peinture soit saine au moment de la pose. Une peinture écaillée, refaite récemment ou fragile peut être abîmée lors de la dépose. C’est pour cela que nous la contrôlons avant de proposer un covering.',
        'Une peinture, elle, ne revient pas en arrière : retrouver la couleur d’origine suppose de repeindre une nouvelle fois.',
      ],
    },
    {
      h2: 'Ce que devient la peinture d’origine',
      p: [
        'Sous le film, la peinture d’origine est à l’abri du soleil et des petites agressions du quotidien. Après un covering partiel, les zones restées couvertes peuvent même paraître un peu plus fraîches que celles restées exposées.',
        'Le jour où le film est retiré, un [detailing](/detailing-carrosserie/) ravive la peinture retrouvée et atténue cette différence d’aspect.',
      ],
    },
    {
      h2: 'Des finitions propres au film',
      p: [
        'Le film ouvre des choix qu’une peinture classique reproduit difficilement. La finition (High Gloss, brillant, satiné ou mat) et l’effet (métallisé, nacré, reflets changeants, carbone) se combinent : un satiné peut être métallisé, un brillant peut changer de teinte selon l’angle.',
      ],
      list: [
        'la texture *carbone*, qui reproduit le tissage d’une pièce composite, parfois avec un léger relief au toucher ;',
        'les films *chromés*, comme l’or miroir d’une BMW passée par l’atelier, spectaculaires mais délicats ;',
        'les *color flip*, dont la teinte change réellement entre le soleil, l’ombre et l’éclairage artificiel ;',
        'les satinés et les mats, dans des centaines de teintes chez les six marques que nous posons : 3M™, Avery Dennison, TeckWrap, Oracal, APA et Ravoony.',
      ],
    },
    {
      h2: 'Les limites du covering',
      p: [
        'Un covering décoratif change la couleur ou la finition. Il ne remplace pas un film de protection de peinture (PPF), plus épais et conçu contre les gravillons et les rayures : ce sont deux produits différents.',
        'Il ne cache pas non plus les défauts. Le film épouse la surface : un sillon profond, un impact ou un enfoncement restent visibles, parfois davantage sous un film brillant. Ces défauts se réparent avant la pose. Un film ne reproduit jamais exactement une peinture non plus : pour approcher une teinte précise, on cherche la référence la plus proche sur nuancier.',
        'Enfin, un film vieillit. Les fabricants publient une durabilité dans la fiche technique de chaque gamme : c’est leur valeur annoncée, pas un engagement de l’atelier. Le toit et le capot, à plat face au soleil, vieillissent plus vite que les portières, et une voiture rangée au garage garde son film plus longtemps qu’une voiture dehors toute l’année.',
      ],
    },
    {
      h2: 'Le comparatif, point par point',
      p: ['Les grandes différences entre les deux solutions, résumées :'],
      table: {
        caption: 'Changer la couleur d’une voiture : covering ou peinture',
        head: ['', 'Covering', 'Peinture'],
        rows: [
          ['Réversibilité', 'Le film se retire à chaud ; la teinte d’origine réapparaît', 'Définitive : revenir en arrière suppose de repeindre'],
          ['Peinture d’origine', 'Conservée sous le film, à l’abri du soleil', 'Poncée puis recouverte'],
          ['État requis', 'Peinture saine, défauts réparés avant la pose', 'Défauts repris pendant la préparation'],
          ['Finitions', 'Brillant, satiné, mat, métallisé, nacré, *color flip*, carbone, chrome', 'Large choix de teintes ; carbone et chrome miroir difficiles à reproduire'],
          ['Gravillons', 'Pas de protection dédiée : c’est le rôle d’un PPF', 'Pas de protection dédiée non plus'],
          ['Panneau abîmé', 'Se refait seul, avec la même référence de film', 'Retouche ou peinture du panneau, avec raccord de teinte'],
          ['Entretien', 'Lavage doux ; satiné et mat sans cire ni polissage', 'Lavage doux ; un vernis brillant se polit'],
          ['Revente', 'Garder le film ou le retirer avant la vente', 'La nouvelle teinte reste définitivement'],
          ['Qui s’en charge', 'Un poseur de films, comme l’atelier', 'Un carrossier-peintre'],
        ],
      },
    },
    {
      h2: 'Entretien : des gestes proches, des produits différents',
      p: [
        'Une peinture brillante se lave, se polit pour effacer les micro-rayures, puis se protège, d’une cire, d’un scellant ou d’un [traitement céramique](/traitement-ceramique/) : notre guide [polissage, céramique ou cire](/guides/polissage-ceramique-cire/) détaille ces étapes.',
        'Un covering se lave avec des gestes tout aussi doux : shampoing doux, gant microfibre, séchage par tamponnage, lance haute pression éloignée et jamais braquée sur un bord de film. Les portiques à rouleaux sont à éviter. Mais un film ne se traite pas comme un vernis :',
      ],
      list: [
        'un *brillant* montre les micro-rayures de lavage comme le ferait une peinture ;',
        'un *satiné* ne se polit pas : une cire ou un produit lustrant y laisserait des zones plus brillantes que le reste ;',
        'un *mat* demande des produits sans cire ni agent brillant, et une intervention rapide sur les fientes, la sève ou les gouttes de carburant, qui peuvent marquer la surface.',
      ],
    },
    {
      h2: 'Revente, assurance et carte grise',
      p: [
        'Avec un covering, deux options au moment de vendre : céder la voiture avec son film, ou le faire retirer pour que l’acheteur retrouve la teinte d’origine, restée dessous. Gardez la facture et quelques photos avant et après la pose : elles servent auprès de l’assureur, en cas de vol et à la revente.',
        'Votre contrat d’assurance peut vous demander de signaler les modifications du véhicule. Que la couleur change par un film ou par une peinture, un appel ou un courriel à votre assureur, en précisant la nouvelle teinte, évite toute discussion en cas de sinistre.',
        'Côté carte grise, d’après les informations publiées à ce sujet, la couleur ne figure pas parmi les rubriques du certificat d’immatriculation français. Nous ne sommes pas juristes et les règles évoluent : vérifiez la situation sur service-public.fr ou auprès de l’ANTS.',
      ],
    },
    {
      h2: 'Alors, covering ou peinture ?',
      p: ['La peinture reste la voie logique quand la carrosserie est abîmée et doit de toute façon être reprise, ou quand vous voulez un changement définitif. Le covering, lui, a du sens si vous voulez :'],
      list: [
        'changer de couleur tout en gardant la possibilité de revenir en arrière ;',
        'protéger une peinture d’origine saine plutôt que la recouvrir ;',
        'une finition que la peinture rend mal : satiné, mat, carbone, chrome, reflets changeants ;',
        'ne changer qu’une partie de la voiture : toit, capot, rétroviseurs, becquet ;',
        'rendre une voiture en location dans son état d’origine, si votre contrat autorise la pose.',
      ],
    },
    {
      h2: 'Votre covering à l’atelier de Vouvray, près de Tours',
      p: [
        'Pour trancher, rien ne remplace les nuanciers. À l’atelier, l’échantillon est présenté contre votre carrosserie, sur une aile ou une portière, puis regardé dehors, en plein jour et à l’ombre. Apportez des photos de voitures dont la teinte vous plaît : elles orientent la recherche.',
        'L’atelier est au 395 rue des Entrepreneurs, zone d’activité de l’Étang Vignon, à Vouvray (37210), à l’est de Tours. Il reçoit sur rendez-vous du lundi au vendredi, de 8 h à 12 h et de 13 h à 17 h. Pour en parler, [présentez-nous votre projet](/contact/?prestation=covering-dechromage) ou appelez le 06 12 04 57 00.',
      ],
    },
  ],
  faq: [
    {
      q: 'Un covering abîme-t-il la peinture ?',
      a: 'Sur une peinture d’origine saine, non : le film la recouvre et la met à l’abri du soleil et des petites agressions. Le risque concerne les peintures écaillées, refaites récemment ou fragiles, qui peuvent être abîmées lors de la dépose. Nous contrôlons la peinture avant de proposer la pose.',
    },
    {
      q: 'Peut-on poser un covering sur une voiture déjà repeinte ?',
      a: 'Cela dépend de l’état et de l’âge de la peinture. Une peinture refaite récemment ou fragile peut être abîmée le jour où le film est retiré. Signalez-nous toute reprise de peinture, même partielle : nous la vérifions avant de décider.',
    },
    {
      q: 'Le covering protège-t-il des gravillons ?',
      a: 'Pas comme un film de protection de peinture. Le covering décoratif change la couleur ou la finition ; le PPF, plus épais, est conçu contre les gravillons et les rayures. Ce sont deux produits différents, à ne pas confondre au moment de choisir.',
    },
    {
      q: 'Peut-on revenir à la couleur d’origine après un covering ?',
      a: 'Oui, c’est son principal atout. Un professionnel retire le film à chaud, puis nettoie les traces de colle. La teinte d’origine réapparaît, à condition que la peinture ait été saine au moment de la pose.',
    },
    {
      q: 'Un panneau rayé se répare-t-il facilement ?',
      a: 'Oui. Après un accrochage, le panneau concerné peut être habillé de nouveau avec la même référence, sans reprendre toute la voiture. Selon l’âge du covering et le lot de film, une légère différence de teinte avec les panneaux voisins reste possible : conservez la référence exacte posée.',
    },
  ],
};
