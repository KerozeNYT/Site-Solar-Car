/**
 * Guide « Prix d’un covering de voiture ». The only figures are the workshop's starting prices
 * (content/pricing.js, 30 December 2026): the full wrap and the chrome delete; a partial wrap has
 * no public price. Facts from content/covering.js,
 * content/sections/covering-dechromage.js, content/sections/dechromage.js,
 * content/realisations.js and content/site.js only.
 */
import { priceText as P, quoteTerms } from '../pricing.js';

export const guide = {
  slug: 'covering-voiture-prix',
  title: `Prix d’un covering de voiture : dès ${P.coveringFrom}, et ce qui le fait varier`,
  seo: {
    title: `Covering voiture : quel prix ? Dès ${P.coveringFrom} | SOLAR CAR 37`,
    description: `Un covering complet commence à ${P.coveringFrom} à l’atelier, près de Tours. Surfaces, démontages, peinture, film : ce qui fait varier le prix, et le devis.`,
  },
  kicker: 'Covering',
  updated: '2026-12-30',
  published: '2026-12-01',
  service: 'covering-dechromage',
  still: 'covering',
  photo: {
    id: 'mclaren-720s-covering-pose',
    focus: '50% 39%',
    alt: 'McLaren 720S pendant la pose à l’atelier : pare-chocs avant déposé, film noir posé sur la carrosserie orange d’origine',
  },
  intro:
    `À l’atelier SOLAR CAR 37, un covering complet commence à ${P.coveringFrom}. Le montant change ensuite d’une voiture à l’autre : deux modèles de même taille peuvent demander un travail très différent. Voici ce qui pèse dans un devis de covering, et ce que vous pouvez préparer pour l’avoir juste du premier coup.`,
  sections: [
    {
      h2: 'Combien coûte un covering de voiture ?',
      p: [
        `Un *covering complet* commence à *${P.coveringFrom}* à l’atelier SOLAR CAR 37 de Vouvray, près de Tours. Un covering partiel se chiffre élément par élément. Un [déchromage](/dechromage/) seul commence à ${P.dechromageFrom}. Le devis est gratuit, avec une réponse ${quoteTerms.reply}.`,
        'Un covering ne se vend pas au mètre de film. Son prix dépend du véhicule, des surfaces habillées, des démontages et du film choisi : le montant exact est donc fixé après étude du véhicule.',
        'Une carrosserie aux grands panneaux lisses se pose plus simplement qu’une carrosserie très découpée, avec prises d’air, becquet intégré et arêtes vives. Sur ces formes complexes, quelques raccords peuvent être nécessaires, et leur emplacement se décide avant la pose. Le devis traduit ce temps de travail, zone par zone.',
      ],
    },
    {
      h2: 'Les surfaces : tout, une partie ou de simples accents',
      p: ['Premier critère, et le plus évident : ce que vous voulez habiller. Le devis suit exactement ce que vous retenez.'],
      list: [
        'le *covering complet* : ailes, portières, capot, hayon, boucliers et bas de caisse, soit toutes les surfaces peintes visibles ;',
        'les *encadrements de portes* : une option à part entière, pour que l’ancienne couleur ne réapparaisse pas portière ouverte ; ils ajoutent des démontages et du temps de pose ;',
        'le *covering partiel* : toit, capot, coques de rétroviseurs, becquet, chaque zone dans sa propre référence de film ;',
        'les *accents* : deux bandes sur le capot, un liseré sur le bouclier, des filets le long des bas de caisse, comme sur cette [Mercedes Classe A](/realisations/mercedes-classe-a-covering/).',
      ],
    },
    {
      h2: 'Les démontages, le poste que l’on ne voit pas',
      p: [
        'Pour qu’un film tienne et ne laisse pas deviner l’ancienne teinte, il doit se replier sur les bords des éléments au lieu de s’arrêter en surface. Selon le véhicule, cela suppose de déposer des poignées, des feux, des logos ou des joints, parfois un pare-chocs entier.',
        'Sur la McLaren 720S passée de l’orange au noir satiné, visible dans nos [réalisations](/realisations/), le pare-chocs avant a été déposé pour cette raison. C’est du temps d’atelier qui ne se voit plus une fois la voiture remontée, mais qui compte dans le devis.',
        'Sur un véhicule ancien, des clips fragilisés peuvent aussi devoir être remplacés au remontage. Nous vous le signalons avant de commencer.',
      ],
    },
    {
      h2: 'L’état de la peinture, vérifié avant la pose',
      p: [
        'Le film épouse la surface sur laquelle il est posé. Une micro-rayure peut disparaître dessous, mais un sillon profond, un impact de gravillon ou un enfoncement restent visibles, parfois davantage sous un film brillant. Ces défauts se réparent avant la pose.',
        'La peinture compte aussi pour plus tard. Une peinture écaillée, refaite récemment ou fragile peut être abîmée le jour où le film sera retiré. Nous la contrôlons avant de vous proposer la pose, et nous vous signalons lors de l’étude du véhicule ce qui doit être repris.',
        'La préparation, elle, fait partie de toute pose : lavage, décontamination et dégraissage des surfaces, puis contrôle de chaque panneau. C’est elle qui fait la tenue du film.',
      ],
    },
    {
      h2: 'Le film : finition, effet et référence',
      p: [
        'Nous posons les films de six fabricants : 3M™, Avery Dennison, TeckWrap, Oracal, APA et Ravoony. Chacun a ses gammes, ses finitions et ses effets, et toutes les références ne demandent pas le même travail.',
      ],
      list: [
        'la finition décrit la surface : High Gloss (brillant miroir), brillant, satiné ou mat ;',
        'l’effet décrit ce que contient le film : métallisé, nacré, reflets changeants (*color flip*) ou texture carbone ;',
        'un métallisé, un nacré ou un color flip se pose dans le même sens sur tous les panneaux, idéalement avec un film d’un même lot, pour un rendu homogène ;',
        'les films chromés, comme l’or miroir d’une BMW passée par l’atelier, s’étirent moins et révèlent le moindre défaut : ce sont les plus délicats à poser.',
      ],
    },
    {
      h2: 'Film coulé ou calandré : à vérifier sur le devis',
      p: [
        'Un film *coulé* est obtenu en étalant la matière en couche très fine, puis en la séchant : il garde ses dimensions une fois posé et épouse creux et galbes sans chercher à revenir à sa forme initiale. La gamme 3M™ Série 2080, par exemple, est un film coulé.',
        'Un film *calandré*, laminé entre des rouleaux, est plus rigide et tend à se rétracter avec le temps. Il convient aux surfaces planes et aux usages courts, beaucoup moins à une carrosserie entière. Pour comparer deux propositions, regardez donc la marque, la gamme et le type de film avant le montant.',
      ],
    },
    {
      h2: 'Covering total ou partiel : deux projets différents',
      p: [
        'Le covering complet est la façon la plus nette de changer la couleur d’une voiture, et la plus exigeante en démontage. C’est aussi celle qui mobilise le plus de film et de temps de pose.',
        'Le covering partiel ne porte que sur quelques éléments : un toit noir brillant, un capot mat, des coques de rétroviseurs carbone. Chaque zone se chiffre séparément, ce qui permet d’ajuster le projet à votre budget : commencer par le toit et les rétroviseurs, ajouter le capot plus tard.',
        'Le [déchromage](/dechromage/) de la calandre, des entourages de vitres et des baguettes se combine avec l’un comme avec l’autre. Les pièces déjà démontées pour le covering se traitent dans la foulée, et l’ensemble figure sur un seul devis.',
      ],
    },
    {
      h2: 'Combien de temps la voiture reste à l’atelier',
      p: [
        'La durée d’immobilisation dépend des mêmes critères que le prix : le véhicule, les surfaces, les démontages et le film. Un toit ou des rétroviseurs ne demandent pas le même temps qu’un covering complet avec encadrements de portes.',
        'Nous ne donnons donc pas de durée type à l’avance : elle est confirmée au devis, et la date de dépôt est convenue avec vous. Après la pose, la colle continue de prendre pendant quelques jours ; le délai avant le premier lavage, variable selon le film, vous est précisé à la restitution.',
      ],
    },
    {
      h2: 'Ce que le devis doit préciser',
      p: ['Un devis de covering se lit ligne par ligne. Avant de le signer, ou pour comparer deux propositions, vérifiez qu’il indique :'],
      list: [
        'les zones habillées, une par une, et si les encadrements de portes sont compris ;',
        'les éléments démontés pour la pose ;',
        'la marque, la gamme et la référence exacte du film, qui resservira en cas de réparation d’un panneau ;',
        'la durée d’immobilisation ;',
        'les défauts de peinture relevés lors de l’étude du véhicule, s’il y en a.',
      ],
    },
    {
      h2: 'Votre devis de covering à l’atelier de Vouvray, près de Tours',
      p: [
        'Plus votre demande est complète, plus le devis est juste dès le départ. Indiquez le modèle, la version et l’année du véhicule, les zones à habiller, la teinte ou la référence qui vous tente, et joignez quelques photos de la voiture, défauts éventuels compris. Signalez aussi une peinture déjà refaite, ou une voiture en location : c’est alors votre contrat qui décide de ce qui est permis.',
        'L’atelier est au 395 rue des Entrepreneurs, dans la zone d’activité de l’Étang Vignon, à Vouvray (37210), à l’est de Tours. Il vous reçoit sur rendez-vous du lundi au vendredi, de 8 h à 12 h et de 13 h à 17 h, pour voir la voiture et parcourir les nuanciers ensemble. Le prix définitif est fixé une fois le véhicule vu, et le devis est valable un mois.',
        'Les finitions, les marques posées et le déroulé de la pose sont détaillés sur la page [covering et déchromage](/covering-dechromage/). Pour commencer, [demandez votre devis de covering](/contact/?prestation=covering-dechromage) ou appelez le 06 12 04 57 00.',
      ],
    },
  ],
  faq: [
    {
      q: 'Quel est le prix d’un covering complet ?',
      a: `À partir de ${P.coveringFrom} à l’atelier SOLAR CAR 37 de Vouvray, près de Tours. Le montant exact dépend du véhicule, des démontages et du film choisi : deux voitures de même taille peuvent demander un travail très différent. Un devis gratuit le fixe après étude du véhicule.`,
    },
    {
      q: 'Le film choisi change-t-il le prix ?',
      a: 'Oui, il fait partie des critères du devis, avec la marque, la gamme et l’effet. Un noir satiné uni et un film chromé ne se posent pas de la même façon : les films chromés, qui s’étirent moins et montrent le moindre défaut, sont les plus délicats. La référence retenue figure sur le devis.',
    },
    {
      q: 'Peut-on commencer par un covering partiel et compléter plus tard ?',
      a: 'Oui. Chaque zone a sa propre référence : vous pouvez habiller le toit et les rétroviseurs, puis ajouter le capot ou le becquet ensuite. Gardez la référence exacte posée. Selon le temps écoulé et le lot de film, une légère différence de teinte entre deux zones voisines reste possible.',
    },
    {
      q: 'Faut-il penser à la dépose du film dès le départ ?',
      a: 'Si vous comptez retrouver un jour la teinte d’origine, avant une revente ou la restitution d’une voiture en location, oui. La dépose est une intervention à part entière : un professionnel retire le film à chaud, sans forcer, puis nettoie les éventuelles traces de colle.',
    },
    {
      q: 'Peut-on regrouper covering, déchromage et vitres teintées ?',
      a: 'Oui, et c’est souvent plus simple : les pièces démontées pour le covering se déchroment dans la foulée, et un même rendez-vous peut inclure la pose de vitres teintées arrière. L’ensemble figure sur un seul devis.',
    },
  ],
};
