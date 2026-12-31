/**
 * Guides (articles) — practical answers to the questions customers type into Google.
 * Each guide links to its service page; keep the facts precise and dated (`updated`).
 *
 * Fields: slug (URL /guides/<slug>/), title (H1), seo, kicker, updated (YYYY-MM-DD),
 * service (related service slug), still (image id in /stills), intro, sections [{ h2, p: [],
 * list?: [] }], faq [{ q, a }].
 */
import { priceText as P, tint, vehicleTypes } from './pricing.js';
import { glazing as G, glazingSources } from './regulation.js';
import * as moreLoi from './guides-more/vitres-teintees-loi.js';
import * as moreFeux from './guides-more/feux-teintes-legal.js';
import * as morePhares from './guides-more/phares-jaunis-renovation.js';
import * as moreCiel from './guides-more/ciel-etoile-voiture.js';
import * as morePolissage from './guides-more/polissage-ceramique-cire.js';
import * as morePrix from './guides-more/prix-vitres-teintees-tours.js';
import * as moreTeinte from './guides-more/choisir-teinte-vitres.js';
import * as moreFilm from './guides-more/film-nano-ceramique.js';
import { newGuides } from './guides-new.js';

export const guidesPage = {
  seo: {
    title: 'Guides vitres teintées, covering, detailing | SOLAR CAR 37',
    description:
      'Vitres teintées et loi, covering, detailing, feux fumés, phares jaunis, ciel étoilé : les réponses claires de l’atelier SOLAR CAR 37, près de Tours.',
  },
  h1: 'Guides pratiques',
  intro:
    'Les questions que l’on nous pose le plus souvent à l’atelier, avec des réponses claires : ce que dit la loi, comment se déroule une intervention, ce qu’il faut savoir avant de se lancer.',
};

const baseGuides = [
  {
    slug: 'vitres-teintees-loi',
    title: 'Vitres teintées : ce que dit la loi en France',
    seo: {
      // the words people type (Search Console, December 2026): « loi vitres teintées », « pourcentage », « amende »
      title: `Loi vitres teintées ${G.lawYear} : ${G.frontMin} % à l’avant, amende ${G.fine} €`,
      description: `Loi sur les vitres teintées : ${G.frontMin} % de lumière minimum au pare-brise et aux vitres avant, sinon ${G.fine} € et ${G.points} points. Vitres arrière libres, dérogations, contrôle.`,
    },
    kicker: 'Réglementation',
    published: '2026-10-13',
    updated: '2026-12-30',
    service: 'vitres-teintees',
    sources: { list: glazingSources, note: 'Règle, amende et retrait de points relus sur Service-Public le 30 décembre 2026.' },
    brief: [
      `À l’avant (pare-brise, vitres conducteur et passager) : au moins ${G.frontMin} % de lumière, vitre et film mesurés ensemble.`,
      'À l’arrière (vitres latérales et lunette) : aucun pourcentage imposé, avec deux rétroviseurs extérieurs.',
      `En dessous du seuil à l’avant : amende forfaitaire de ${G.fine} € et retrait de ${G.points} points.`,
      'Lors d’un contrôle, l’agent n’a pas besoin d’appareil de mesure : ce qu’il constate suffit.',
      'Pour la teinte elle-même : notre guide pour [choisir son pourcentage](/guides/choisir-teinte-vitres/), et les [prix des vitres teintées](/vitres-teintees/).',
    ],
    photo: { id: 'audi-a7-sportback-vitres-teintees', focus: '50% 60%', alt: 'Audi A7 Sportback grise aux vitres arrière teintées, devant l’atelier SOLAR CAR 37' },
    still: 'tint',
    intro:
      'Teinter ses vitres est légal, à condition de respecter une règle simple pour l’avant du véhicule. Voici ce que prévoit la réglementation française et comment choisir une teinte en connaissance de cause.',
    sections: [
      {
        h2: 'Quel pourcentage de teinte à l’avant ? La règle des 70 %',
        p: [
          'Depuis le 1er janvier 2017 (décret n° 2016-448 du 13 avril 2016), le pare-brise et les vitres latérales avant, côté conducteur et côté passager, doivent laisser passer au moins 70 % de la lumière visible.',
          'Ce taux se mesure sur l’ensemble vitre + film : une vitre d’origine ne laisse déjà pas passer 100 % de la lumière, si bien qu’un film même clair peut faire descendre l’ensemble sous la barre des 70 %. C’est pour cela que nous vous conseillons avant toute pose à l’avant.',
        ],
      },
      {
        h2: 'Vitres arrière : aucun pourcentage imposé',
        p: [
          'Les vitres latérales arrière et la lunette arrière ne sont pas concernées par cette règle, à condition que le véhicule dispose de deux rétroviseurs extérieurs : vous pouvez choisir la teinte que vous voulez, jusqu’aux films les plus sombres (5 % de transmission).',
          'C’est la configuration la plus demandée : « 3/4 arrière » teinté pour l’intimité et le confort des passagers, vitres avant laissées claires.',
        ],
      },
      {
        h2: 'Quelle amende pour des vitres avant trop teintées ?',
        p: ['Rouler avec des vitres avant ou un pare-brise sous le seuil des 70 % est une contravention de 4e classe. Le conducteur s’expose à :'],
        list: [
          `une amende forfaitaire de ${G.fine} €, ramenée à ${G.finePaidEarly} € si elle est réglée dans les 15 jours, portée à ${G.finePaidLate} € passé 45 jours (15 jours de plus pour qui paie en ligne) ;`,
          `jusqu’à ${G.fineMax} € si l’affaire est jugée ;`,
          `un retrait de ${G.points} points sur le permis de conduire ;`,
          'une possible immobilisation du véhicule.',
        ],
      },
      {
        h2: 'Dérogations : raisons médicales et véhicules blindés',
        p: [
          'Les dérogations sont limitées : elles concernent les véhicules blindés homologués, et les véhicules transportant une personne atteinte de l’une des affections listées par l’arrêté du 18 octobre 2016 (protoporphyrie érythropoïétique, porphyrie érythropoïétique congénitale, xeroderma pigmentosum). Une simple gêne à la lumière ne suffit pas.',
          'En dehors de ces cas, une teinte plus sombre à l’avant n’est pas autorisée sur la voie publique, même si le client l’accepte : son accord ne remplace pas la règle. Nous vous conseillons une solution adaptée à un usage routier.',
        ],
      },
      {
        h2: 'Bien choisir sa teinte',
        list: [
          '70 % : voile très léger ; à l’avant, même ce film fait en général descendre l’ensemble vitre + film sous le seuil légal ;',
          '50 % à 35 % : teinte visible, confort thermique, la route reste très lisible ;',
          '25 % à 15 % : intimité nette, le choix le plus courant à l’arrière ;',
          '5 % : noir profond, intimité maximale.',
        ],
        p: ['Le simulateur de notre page vitres teintées affiche le prix de votre catégorie de véhicule en deux clics. Les teintes, elles, se comparent d’abord à l’écran, dans le [simulateur de vitres teintées](/simulateur-vitres-teintees/), puis à l’atelier, échantillons posés sur votre vitre.'],
      },
    ],
    faq: [
      {
        q: 'Puis-je teinter mes vitres arrière en 5 % ?',
        a: 'Oui. Les vitres latérales arrière et la lunette arrière ne sont soumises à aucun seuil minimal de transmission lumineuse.',
      },
      {
        q: 'Le film est-il visible au contrôle technique ?',
        a: 'Le contrôle technique vérifie notamment l’état et la visibilité à travers le pare-brise. À l’avant, respectez le seuil de 70 % : c’est la règle que les forces de l’ordre contrôlent sur la route, avec ou sans appareil de mesure.',
      },
    ],
  },
  {
    slug: 'feux-teintes-legal',
    title: 'Feux arrière teintés : est-ce légal ?',
    seo: {
      title: 'Feux arrière teintés ou fumés : est-ce légal ? | SOLAR CAR 37',
      description:
        'Film fumé sur les feux : homologation, visibilité, contrôle technique, réversibilité. Ce qu’il faut savoir avant de teinter vos feux.',
    },
    kicker: 'Réglementation',
    published: '2026-10-13',
    updated: '2026-12-09',
    service: 'feux-arriere-teintes',
    brief: [
      'Les feux sont homologués : un film change la lumière qu’ils émettent, et des feux teintés ne sont pas conformes sur la voie publique.',
      'Plus le film est foncé, plus le risque est élevé : feux stop et clignotants doivent rester bien visibles, de jour comme de nuit.',
      'Un feu altéré peut être relevé au contrôle technique ou lors d’un contrôle routier ; en principe, un film de qualité se retire sans abîmer l’optique.',
      `À l’atelier : fumé 50 % ou 80 %, ${P.lightsPair} la paire en covering, pose comprise. Voir les [tarifs des feux teintés](/feux-arriere-teintes/#tarifs).`,
    ],
    photo: { id: 'peugeot-206-feux-arriere-fonces', focus: '50% 50%', alt: 'Peugeot 206 blanche aux feux arrière foncés, vue de trois quarts arrière' },
    still: 'tail',
    intro:
      'Les feux fumés donnent un regard plus sombre et plus homogène à la voiture. Ils touchent pourtant à un élément de sécurité : voici les règles à connaître avant de vous décider.',
    sections: [
      {
        h2: 'Des feux homologués, qui doivent rester visibles',
        p: [
          'Les dispositifs d’éclairage et de signalisation d’un véhicule sont homologués : leur couleur et leur intensité lumineuse sont encadrées. Un film posé sur un feu modifie la lumière qu’il émet : le feu n’est plus conforme pour circuler sur la voie publique.',
          'Plus le film est foncé, plus le risque est élevé : un feu stop ou un clignotant doit rester parfaitement perceptible de jour comme de nuit.',
        ],
      },
      {
        h2: 'Arrière ou avant : pas le même enjeu',
        p: [
          'Les feux avant éclairent la route : réduire leur puissance dégrade votre visibilité de nuit. C’est pourquoi nous déconseillons les films sombres sur les phares. À l’arrière, un fumé léger change l’allure sans éteindre le feu, mais le principe de conformité reste le même.',
        ],
      },
      {
        h2: 'Contrôle technique et contrôles routiers',
        p: [
          'Un feu dont la couleur ou l’intensité est altérée peut être relevé lors du contrôle technique ou d’un contrôle routier.',
        ],
      },
      {
        h2: 'Nos recommandations',
        list: [
          'privilégier un fumé 50 % plutôt qu’un 80 % si le véhicule circule beaucoup de nuit ;',
          'vérifier la visibilité feux allumés et au freinage : nous le faisons avec vous à l’atelier, après la pose ;',
          'retenir qu’une photo montre une allure : elle ne prouve pas qu’un feu filmé reste conforme.',
        ],
        p: [`À l’atelier, le covering fumé est facturé ${P.lightsPair} la paire de feux selon le véhicule ; le PPF teinté, plus épais, est chiffré sur devis.`],
      },
    ],
    faq: [
      {
        q: 'Le film fumé est-il réversible ?',
        a: 'En principe oui : un film de qualité se dépose sans abîmer l’optique, par exemple avant une revente. Nous vous indiquons les précautions selon le matériau.',
      },
    ],
  },
  {
    slug: 'phares-jaunis-renovation',
    title: 'Phares jaunis ou opaques : pourquoi et comment les rénover',
    seo: {
      title: `Phares jaunis : causes et rénovation à ${P.headlights} | SOLAR CAR 37`,
      description:
        `Pourquoi les optiques jaunissent, ce que change une rénovation (ponçage, polissage, protection), quand remplacer le phare. Les deux phares : ${P.headlights}.`,
    },
    kicker: 'Entretien',
    published: '2026-10-13',
    updated: '2026-12-09',
    service: 'renovation-phares',
    brief: [
      'Les optiques en plastique jaunissent quand leur vernis anti-UV d’origine s’use : le polycarbonate s’oxyde et se voile.',
      'Une rénovation ponce la couche abîmée, polit l’optique, puis la protège de nouveau.',
      `À l’atelier : ${P.headlights} les deux phares, protection céramique en option (${P.headlightsCeramic}). Voir la [rénovation de phares](/renovation-phares/).`,
    ],
    // the before / after of a real job (content/realisations.js, Volvo XC90), framed wide for the guide
    photo: { id: 'volvo-xc90-phares-avant-apres-large', focus: '50% 50%', alt: 'Phare avant de Volvo XC90 coupé en deux : jauni et voilé avant rénovation, clair et transparent après' },
    still: 'headlights',
    intro:
      'Avec les années, la plupart des optiques de phares en plastique jaunissent et se voilent. Bonne nouvelle : dans la majorité des cas, une rénovation leur rend leur transparence pour une fraction du prix d’un phare neuf.',
    sections: [
      {
        h2: 'Pourquoi les phares jaunissent',
        p: [
          'Les optiques modernes sont en polycarbonate, protégé en usine par un vernis anti-UV. Soleil, intempéries, lavages et projections usent ce vernis : le plastique s’oxyde, jaunit, devient mat et peut se microfissurer en surface.',
        ],
      },
      {
        h2: 'Ce que vous y perdez',
        list: [
          'un éclairage moins puissant et plus diffus, donc une moins bonne visibilité de nuit ;',
          'davantage d’éblouissement pour les autres usagers, la lumière étant dispersée ;',
          'un aspect vieilli de toute la face avant ;',
          'une optique très dégradée peut être relevée au contrôle technique.',
        ],
      },
      {
        h2: 'Comment se déroule une rénovation',
        list: [
          'nettoyage et protection de la carrosserie autour du phare ;',
          'ponçage progressif à l’eau pour retirer la couche oxydée ;',
          'polissage jusqu’à retrouver une transparence complète ;',
          'application d’une protection pour ralentir le retour du jaunissement.',
        ],
        p: [
          `À l’atelier, la rénovation des deux phares est à ${P.headlights}. Le traitement céramique en option (${P.headlightsCeramic}) ajoute une couche de protection sur l’optique.`,
        ],
      },
      {
        h2: 'Quand faut-il remplacer plutôt que rénover ?',
        p: [
          'La rénovation traite la surface extérieure de l’optique. Si la buée ou l’humidité est à l’intérieur du phare, si le réflecteur est abîmé ou si l’optique est fendue, il faut réparer ou remplacer le bloc : nous vous le disons avant d’intervenir.',
        ],
      },
    ],
    faq: [
      {
        q: 'Combien de temps tient une rénovation de phares ?',
        a: 'Cela dépend de l’exposition au soleil et de l’entretien. La couche de protection finale est ce qui fait durer le résultat : c’est l’intérêt du traitement céramique proposé en option.',
      },
    ],
  },
  {
    slug: 'ciel-etoile-voiture',
    title: 'Ciel étoilé dans la voiture : comment ça marche, combien ça coûte ?',
    seo: {
      // the price range once the workshop has validated it (content/pricing.js), else no figure
      title: P.starlight ? `Ciel étoilé voiture : prix (${P.starlight}) et pose | SOLAR CAR 37` : 'Ciel étoilé voiture : fonctionnement et options | SOLAR CAR 37',
      description: P.starlight
        ? `Ciel étoilé voiture en fibre optique : de ${P.starlight} posé à Vouvray, près de Tours (utilitaires sur devis). Pose pas à pas, options, photos, simulateur 3D.`
        : 'Fibre optique, générateur LED, scintillement, étoiles filantes, constellation : comment se pose un ciel étoilé dans le pavillon d’une voiture.',
    },
    kicker: 'Personnalisation',
    published: '2026-10-13',
    updated: '2026-12-14',
    service: 'ciel-etoile',
    brief: [
      'Chaque étoile est la pointe d’une fibre optique, éclairée par un générateur à LED caché dans le pavillon.',
      ...(P.starlight ? [`Prix : de ${P.starlight} posé à l’atelier, selon la voiture et les options ; utilitaires sur devis.`] : []),
      'La pose se fait à Vouvray, près de Tours : voir la prestation [ciel étoilé](/ciel-etoile/) et son simulateur 3D.',
      'Deux voitures passées à l’atelier, en photos : la [BMW Série 2](/realisations/bmw-serie-2-ciel-etoile/) et l’[Audi S1](/realisations/audi-s1-ciel-etoile/).',
    ],
    photo: { id: 'audi-s1-ciel-etoile', focus: '50% 32%', alt: 'Ciel étoilé en fibre optique dans le pavillon d’une Audi S1, étoiles blanches, violettes et rouges' },
    still: 'stars',
    intro:
      'Ciel étoilé, toit étoilé ou plafond étoilé : popularisé par les voitures de grand luxe, il transforme le pavillon en voûte céleste. Voici comment il est conçu et posé dans une voiture, les options à choisir et ce qu’il coûte, avec les réponses de l’atelier SOLAR CAR 37, près de Tours.',
    sections: [
      {
        h2: 'Le principe : la fibre optique',
        p: [
          'Chaque étoile est l’extrémité d’une fibre optique. Toutes les fibres partent d’un petit générateur à LED dissimulé dans le pavillon ou derrière un garnissage : c’est lui qui produit la lumière, sa couleur et ses effets.',
        ],
      },
      {
        h2: 'La pose, étape par étape',
        list: [
          'dépose du ciel de toit (le garnissage du pavillon) ;',
          'perçage des points d’étoiles selon la densité et le motif choisis ;',
          'passage des fibres, collage, puis coupe au ras du garnissage ;',
          'repose du ciel de toit, raccordement électrique du générateur et réglages.',
        ],
        p: [
          'Le garnissage étant percé, l’opération n’est pas réversible à l’identique : mieux vaut bien choisir sa configuration, d’où notre simulateur 3D.',
        ],
      },
      {
        h2: 'Les options',
        list: [
          'densité : de quelques centaines à plus d’un millier d’étoiles ;',
          'couleur unie ou bicolore ;',
          'scintillement, pour des étoiles qui vibrent doucement ;',
          'étoiles filantes, qui traversent le ciel par intermittence ;',
          'constellation reproduite fidèlement (Grande Ourse, Orion…).',
        ],
      },
      {
        h2: 'Le prix',
        p: [
          P.starlight
            ? `Comptez de ${P.starlight} pour un ciel étoilé posé à l’atelier ; pour un utilitaire, le prix est établi sur devis. Le montant dépend du véhicule, de la surface du pavillon et des options : il est fixé par un devis. Configurez votre ciel dans le [simulateur 3D](/ciel-etoile/#simulateur), puis envoyez-le : l’atelier vous répond avec un chiffrage précis.`
            : 'Le tarif dépend du véhicule, de la surface du pavillon et des options : il est établi sur devis. Configurez votre ciel dans le simulateur, puis envoyez-le : l’atelier vous répond avec un chiffrage précis.',
        ],
      },
    ],
    faq: [
      ...(P.starlight
        ? [
            {
              q: 'Combien coûte un ciel étoilé dans une voiture ?',
              a: `De ${P.starlight} à l’atelier SOLAR CAR 37, selon le véhicule, la surface du pavillon et les options retenues ; pour un utilitaire, le prix est établi sur devis. Le montant exact vous est donné par devis, à partir de votre configuration.`,
            },
          ]
        : []),
      {
        q: 'Le ciel étoilé gêne-t-il la conduite de nuit ?',
        a: 'L’intensité se règle : l’ambiance reste douce et ne doit pas éblouir le conducteur.',
      },
    ],
  },
  {
    slug: 'polissage-ceramique-cire',
    title: 'Polissage, lustrage, céramique ou cire : que faut-il à votre peinture ?',
    seo: {
      // « lustrage voiture » is the word customers type (Keyword Planner, December 2026)
      title: 'Polissage ou lustrage voiture, céramique, cire | SOLAR CAR 37',
      description:
        'Lustrage, polissage, cire, scellant ou céramique : ce que chacun corrige ou protège sur une peinture terne ou micro-rayée, et dans quel ordre les faire.',
    },
    kicker: 'Detailing',
    published: '2026-10-13',
    updated: '2026-12-09',
    brief: [
      'Le polissage corrige : il retire une très fine épaisseur de vernis pour effacer micro-rayures et hologrammes.',
      'Le « lustrage » désigne le plus souvent une passe légère qui ravive la brillance : à l’atelier, c’est le forfait Éclat, un polissage en une étape.',
      'Cire, scellant et céramique protègent : quelques semaines pour une cire, quelques mois pour un scellant, plus longtemps pour une céramique.',
      `L’ordre : décontaminer, polir, puis protéger. À l’atelier, les [forfaits de detailing](/detailing-carrosserie/) commencent à ${P.detailingFrom()} et le [traitement céramique](/traitement-ceramique/) à ${P.detailingFrom('signature')}.`,
    ],
    service: 'detailing-carrosserie',
    photo: { id: 'bmw-m2-detailing-lustrage-avant', focus: '50% 68%', alt: 'BMW M2 noire après detailing : reflets nets sur le capot et les ailes' },
    still: 'detailing',
    intro:
      'Une peinture qui a perdu son éclat n’est souvent pas « usée » : elle est couverte de micro-rayures. Polissage et protection sont deux étapes différentes, et complémentaires.',
    sections: [
      {
        h2: 'D’où viennent les micro-rayures',
        p: [
          'Lavages aux rouleaux, éponges chargées de grains, chiffons secs : chaque frottement raye très légèrement le vernis. Au soleil ou sous un éclairage LED, ces rayures dessinent des cercles autour des reflets, les fameux « hologrammes », et la peinture paraît voilée.',
        ],
      },
      {
        h2: 'Le polissage corrige',
        p: [
          'Le polissage retire une très fine épaisseur de vernis pour niveler la surface : les micro-rayures disparaissent et les reflets redeviennent nets, comme un miroir. Selon l’état de la peinture, il se fait en une ou plusieurs étapes.',
          'Une rayure qui a traversé le vernis ne se polit pas : elle relève de la retouche ou de la carrosserie. Nous mesurons et examinons la peinture avant de proposer un forfait.',
        ],
      },
      {
        h2: 'La protection préserve',
        list: [
          'la cire : brillance chaude, protection de quelques semaines ;',
          'le scellant synthétique : plus résistant, de l’ordre de quelques mois ;',
          'le revêtement céramique : une couche dure et hydrophobe qui protège plus longtemps et facilite le lavage, selon le produit et l’entretien.',
        ],
        p: [
          'Aucune protection ne rend une peinture inrayable : elle la rend plus résistante et plus facile à entretenir. Un lavage doux reste indispensable.',
        ],
      },
      {
        h2: 'Dans quel ordre ?',
        p: [
          'Toujours décontaminer (lavage, décontaminant ferreux, argile), puis polir, puis protéger : une céramique posée sur une peinture micro-rayée figerait les défauts sous la couche.',
          `Nos forfaits suivent cet ordre : Essentiel dès ${P.detailingFrom('essentiel')}, Éclat dès ${P.detailingFrom('eclat')}, Correction dès ${P.detailingFrom('correction')} et Signature céramique dès ${P.detailingFrom('signature')}. Le devis, gratuit, fixe le montant exact après examen du véhicule.`,
        ],
      },
    ],
    faq: [
      {
        q: 'Le polissage abîme-t-il la peinture ?',
        a: 'Réalisé avec méthode, il retire une épaisseur infime de vernis. C’est pourquoi on ne repolit pas une voiture à chaque lavage : une protection prend ensuite le relais.',
      },
    ],
  },
  {
    slug: 'prix-vitres-teintees-tours',
    title: 'Prix des vitres teintées près de Tours : ce qui fait le tarif',
    seo: {
      title: `Prix vitres teintées près de Tours : dès ${P.tintFrom} | SOLAR CAR 37`,
      description: `Tarifs de pose de films solaires à Vouvray, près de Tours : 3/4 arrière dès ${P.tintFrom} selon la catégorie, vitres avant, pare-brise. Ce qui fait varier le prix.`,
    },
    kicker: 'Tarifs',
    published: '2026-10-13',
    updated: '2026-12-31',
    service: 'vitres-teintees',
    brief: [
      `Forfait 3/4 arrière (vitres arrière et lunette) : de ${Math.min(...Object.values(tint.rearPackage))} à ${Math.max(...Object.values(tint.rearPackage))} € selon la catégorie du véhicule, film et pose compris.`,
      `Deux vitres avant : ${P.tintFrontOnly} seules, ${P.tintFrontWithRear} ajoutées au forfait arrière.`,
      'Toutes les teintes sont au même prix ; un seul film posé, nano-céramique, garanti à vie.',
      'Votre prix exact en deux clics, puis la réservation en ligne, avec le trajet depuis la ville : [vitres teintées à Tours](/vitres-teintees/).',
    ],
    photo: { id: 'porsche-cayenne-coupe-vitres-teintees-34', focus: '50% 64%', alt: 'Porsche Cayenne Coupé aux vitres arrière teintées devant la campagne tourangelle' },
    still: 'tint',
    intro:
      'Combien coûte la pose de vitres teintées ? À l’atelier, le prix dépend d’abord de la catégorie du véhicule et des vitres traitées, pas de la teinte. Voici nos tarifs indicatifs et ce qui peut les faire varier.',
    sections: [
      {
        h2: 'Nos tarifs indicatifs',
        p: ['Forfait « 3/4 arrière » (vitres latérales arrière et lunette), film posé, prix nets (TVA non applicable) :'],
        list: vehicleTypes.map((v) => `${v.label} : ${tint.rearPackage[v.id]} € ;`),
      },
      {
        h2: 'Vitres avant et pare-brise',
        p: [
          `Les deux vitres avant seules coûtent ${P.tintFrontOnly} ; ajoutées au forfait arrière, elles comptent ${P.tintFrontWithRear}. Le film de pare-brise est chiffré à part (${P.windshield('athermique')} pour le film athermique).`,
          'À l’avant, la règle des 70 % de lumière transmise s’applique au vitrage complet, film compris : nous faisons le point avec vous avant toute pose (voir notre guide sur la loi).',
        ],
      },
      {
        h2: 'Ce qui fait varier le prix',
        list: [
          'la catégorie du véhicule : nombre, taille et forme des vitres ;',
          'la lunette arrière : une grande lunette très bombée demande plus de temps de mise en forme du film ;',
          'un ancien film à déposer : il allonge l’intervention, nous le précisons sur le devis ;',
          'les vitres traitées : arrière seul, véhicule complet, pare-brise.',
        ],
        p: ['La teinte, elle, ne change pas le prix : 5 %, 15 %, 25 %, 35 %, 50 % ou 70 % sont au même tarif.'],
      },
      {
        h2: 'Obtenir votre prix exact',
        p: [
          'Le simulateur de la page vitres teintées affiche le tarif de votre catégorie en direct, selon les vitres choisies. Le devis confirme ensuite le prix après un coup d’œil au véhicule.',
          'Vous hésitez entre deux teintes ? Le prix est le même : comparez-les dans le [simulateur de vitres teintées](/simulateur-vitres-teintees/), de jour puis de nuit.',
        ],
      },
    ],
    faq: [
      { q: 'Le prix dépend-il de la teinte choisie ?', a: 'Non : toutes les teintes proposées sont au même prix. Le tarif dépend de la catégorie du véhicule et des vitres traitées.' },
      { q: 'Combien coûtent les vitres avant ?', a: `${P.tintFrontOnly} seules, ou ${P.tintFrontWithRear} avec le forfait arrière. Attention à la règle des 70 % à l’avant, film compris.` },
    ],
  },
  {
    slug: 'choisir-teinte-vitres',
    title: 'Vitres teintées : quel pourcentage de teinte choisir, 5, 15, 25, 35 ou 50 % ?',
    seo: {
      title: 'Pourcentage vitres teintées : 5, 15, 25 ou 35 % ? | SOLAR CAR 37',
      description: 'Pourcentage de teinte des vitres : ce que veut dire 5, 15, 25, 35 ou 50 %, le rendu de chaque teinte, la vision de nuit et la règle des 70 % à l’avant.',
    },
    kicker: 'Conseils',
    published: '2026-10-13',
    updated: '2026-12-09',
    service: 'vitres-teintees',
    brief: [
      'Le pourcentage est la part de lumière qui traverse le film : plus le chiffre est bas, plus la vitre est sombre.',
      '15 % à 25 % : le choix le plus courant à l’arrière ; 5 % : noir profond ; 35 % à 50 % : teinte visible, route très lisible.',
      `À l’avant, la loi impose au moins ${G.frontMin} % de lumière, film compris : voir [ce que dit la loi](/guides/vitres-teintees-loi/).`,
      'Le prix ne dépend pas de la teinte : voir les [prix des vitres teintées](/vitres-teintees/) par catégorie de véhicule.',
    ],
    photo: { id: 'mercedes-c63-break-vitres-teintees', focus: '50% 62%', alt: 'Mercedes-AMG C 63 Break blanche aux vitres arrière noires : un contraste marqué' },
    still: 'tint',
    intro:
      'Le pourcentage d’un film teinté n’est pas une intensité de « noir » : c’est la part de lumière visible qui le traverse. Plus le chiffre est bas, plus la vitre est sombre. Voici comment choisir.',
    sections: [
      {
        h2: 'Que veut dire le pourcentage d’une vitre teintée ?',
        p: [
          'Un film à 15 % laisse passer environ 15 % de la lumière visible ; un film à 50 % en laisse passer la moitié. Posé sur une vitre, le film s’ajoute à la teinte d’origine du verre : le vitrage complet est donc toujours un peu plus sombre que le chiffre du film seul.',
        ],
      },
      {
        h2: 'Le rendu de chaque teinte',
        p: ['Du film le plus foncé au plus clair. Pour les voir l’un après l’autre, de jour puis de nuit : le [simulateur de vitres teintées](/simulateur-vitres-teintees/).'],
        list: [
          '5 % : noir profond, intérieur quasiment invisible de l’extérieur ;',
          '15 % : forte intimité, le choix le plus courant à l’arrière ;',
          '25 % : sombre, avec un peu plus de visibilité vers l’extérieur la nuit ;',
          '35 % : teinte bien visible, ambiance plus claire à bord ;',
          '50 % : teinte légère, surtout pour l’esthétique et l’éblouissement ;',
          '70 % : voile très léger.',
        ],
      },
      {
        h2: 'Visibilité de nuit et marche arrière',
        p: [
          'Plus la lunette est sombre, moins on voit à travers la nuit, en particulier en marche arrière. Les vitres arrière ne sont pas soumises à un seuil, à condition que le véhicule dispose de deux rétroviseurs extérieurs : pensez à votre usage (stationnement de nuit, routes non éclairées) avant de choisir le plus foncé.',
        ],
      },
      {
        h2: 'La chaleur ne dépend pas que de la teinte',
        p: [
          'Le pourcentage décrit la lumière visible, pas la chaleur. Un film clair de technologie céramique peut filtrer davantage d’infrarouges qu’un film plus sombre simplement teinté. Pour le confort thermique, c’est la technologie du film qui compte, plus que sa couleur.',
        ],
      },
      {
        h2: 'À l’avant : la règle des 70 %',
        p: [
          `Le pare-brise et les vitres latérales avant doivent laisser passer au moins ${G.frontMin} % de la lumière, vitre et film ensemble. Un film à 70 % posé sur une vitre d’origine fait en général descendre l’ensemble sous ce seuil : à l’avant, seule une mesure sur le véhicule permet de conclure.`,
        ],
      },
    ],
    faq: [
      { q: 'Quelle teinte pour l’intimité sans trop assombrir ?', a: 'Le 15 % à 25 % à l’arrière est le compromis le plus demandé : bonne intimité, visibilité correcte vers l’extérieur.' },
      { q: 'Peut-on voir le rendu avant la pose ?', a: 'Oui : à l’atelier, nous vous montrons les échantillons de chaque teinte, posés sur votre vitre et à la lumière du jour. Nos réalisations donnent aussi une idée du rendu sur des voitures comparables.' },
    ],
  },
  {
    slug: 'film-nano-ceramique',
    title: 'Film nano-céramique : comment il filtre la chaleur',
    seo: {
      title: 'Film nano-céramique : principe et intérêt | SOLAR CAR 37',
      description: 'Film teinté, métallisé ou nano-céramique : comment chacun agit sur la lumière et la chaleur, et pourquoi le pourcentage de teinte ne dit pas tout.',
    },
    kicker: 'Technologie',
    published: '2026-10-13',
    updated: '2026-12-09',
    service: 'vitres-teintees',
    brief: [
      'Un film nano-céramique filtre une partie des infrarouges, donc de la chaleur, grâce à des particules céramiques.',
      'Il ne contient pas de métal : il ne gêne ni le téléphone, ni le GPS, ni le télépéage.',
      'D’après la fiche technique du fabricant, le film posé à l’atelier rejette 85 % des infrarouges, de la teinte la plus claire à la plus sombre.',
      'C’est le seul film que nous posons : voir les [prix des vitres teintées](/vitres-teintees/).',
    ],
    photo: { id: 'porsche-panamera-vitres-teintees-arriere', focus: '50% 68%', alt: 'Arrière d’une Porsche Panamera noire, lunette teintée' },
    still: 'tint',
    intro:
      'Tous les films solaires ne se valent pas. À teinte égale, un film nano-céramique et un film simplement teinté n’ont pas le même effet sur la chaleur. Voici les différences, sans jargon.',
    sections: [
      {
        h2: 'Trois grandes familles de films',
        list: [
          'film teinté dans la masse : il assombrit la vitre en absorbant la lumière ; c’est le plus simple ;',
          'film métallisé : de fines couches métalliques réfléchissent une partie de l’énergie solaire ; il peut gêner certaines ondes (téléphone, GPS, télépéage) ;',
          'film nano-céramique : des particules céramiques filtrent une partie du rayonnement infrarouge, sans métal, donc sans gêner les ondes.',
        ],
      },
      {
        h2: 'Pourquoi la céramique pour la chaleur',
        p: [
          'Une grande partie de la chaleur du soleil arrive sous forme d’infrarouges, invisibles. Les particules céramiques sont choisies pour en filtrer une part tout en laissant passer la lumière visible voulue : un film céramique clair peut ainsi améliorer le confort sans assombrir beaucoup la vitre.',
        ],
      },
      {
        h2: 'Lire une fiche technique',
        list: [
          'transmission lumineuse (en %) : la teinte, ce que voit l’œil ;',
          'rejet d’énergie solaire totale : la part de la chaleur du soleil qui n’entre pas ;',
          'rejet des infrarouges et des UV : à lire selon la longueur d’onde indiquée.',
        ],
        p: ['Ces valeurs varient d’une référence à l’autre : nous vous indiquons la référence posée et ses caractéristiques sur le devis.'],
      },
      {
        h2: 'Et la loi ?',
        p: [
          `La technologie ne change rien à la règle : à l’avant, le vitrage complet doit laisser passer au moins ${G.frontMin} % de la lumière, film compris. À l’arrière, la teinte est libre (véhicule équipé de deux rétroviseurs extérieurs).`,
        ],
      },
    ],
    faq: [
      { q: 'Un film céramique clair chauffe-t-il moins qu’un film foncé ?', a: 'Cela peut être le cas : la chaleur dépend surtout de la technologie du film, pas seulement de sa teinte. Comparez les fiches techniques des références proposées.' },
      { q: 'Le film céramique gêne-t-il le téléphone ou le GPS ?', a: 'Non, il ne contient pas de couche métallique, contrairement aux films métallisés.' },
    ],
  },
];

/**
 * The long-form additions of 29 November 2026 (content/guides-more/<slug>.js): each new section
 * goes after the existing one whose heading is its `after`, in order, else at the end; the new
 * questions follow the existing ones. The guide keeps its first date (`published`, written in the
 * guide itself: without it, each update moved the date given to Google) and takes the
 * day of the additions as its last update.
 */
const MORE = {
  'vitres-teintees-loi': moreLoi,
  'feux-teintes-legal': moreFeux,
  'phares-jaunis-renovation': morePhares,
  'ciel-etoile-voiture': moreCiel,
  'polissage-ceramique-cire': morePolissage,
  'prix-vitres-teintees-tours': morePrix,
  'choisir-teinte-vitres': moreTeinte,
  'film-nano-ceramique': moreFilm,
};
const MORE_DAY = '2026-11-30';

function withMore(g) {
  const more = MORE[g.slug];
  if (!more) return g;
  const sections = [...g.sections];
  for (const { after, ...sec } of more.sections) {
    // after the existing section of that heading and the additions already placed behind it
    let at = after ? sections.findIndex((x) => x.h2 === after) : -1;
    if (at < 0) {
      sections.push(sec);
      continue;
    }
    while (sections[at + 1]?.added === after) at += 1;
    sections.splice(at + 1, 0, { ...sec, added: after });
  }
  return {
    ...g,
    published: g.published || g.updated,
    updated: MORE_DAY > g.updated ? MORE_DAY : g.updated,
    sections: sections.map(({ added, ...x }) => x),
    faq: [...g.faq, ...(more.faq || [])],
  };
}

// the guides written after (content/guides-new.js), one file each
export const guides = [...baseGuides.map(withMore), ...newGuides];
