/**
 * Guide « Entretenir ses vitres teintées : les premiers jours et après » (1 December 2026).
 *
 * Facts from content/pricing.js (tintFilm.care, tintFilm.warranty, the specs « de la fiche technique
 * du fabricant »), content/sections/vitres-teintees.js (the fitting, the care, the FAQ on bubbles and
 * on the rear window defroster) and content/site.js (address, hours, phone). The film's maker is not
 * named, as on the window tint page. What the guides /guides/film-nano-ceramique/ and
 * /guides/choisir-teinte-vitres/ already say (film technology, shades, the care list in four lines)
 * is linked, not repeated. FAQ answers are plain text.
 */
export const guide = {
  slug: 'entretien-vitres-teintees',
  title: 'Entretenir ses vitres teintées : les premiers jours et après',
  seo: {
    title: 'Vitres teintées : entretien après la pose | SOLAR CAR 37',
    description:
      'Séchage du film, quand baisser les vitres, premier nettoyage, produits à éviter, dégivrage, bulles, garantie : bien entretenir ses vitres teintées.',
  },
  kicker: 'Vitres teintées',
  updated: '2026-12-01',
  published: '2026-12-01',
  service: 'vitres-teintees',
  still: 'tint',
  photo: { id: 'mercedes-a45-vitres-teintees', focus: '50% 60%', alt: 'Mercedes-AMG A 45 blanche de profil, vitres arrière teintées à l’atelier SOLAR CAR 37' },
  intro:
    'Un film solaire bien posé demande peu d’entretien. Les premiers jours comptent pourtant : le film doit sécher, et quelques gestes simples évitent une rayure ou un décollement que la garantie ne couvrirait pas. Voici le calendrier après la pose, puis les bonnes habitudes pour les années qui suivent.',
  sections: [
    {
      h2: 'Pourquoi le film a besoin de quelques jours',
      p: [
        'Le film est posé sur la face intérieure de chaque vitre, avec une solution de pose qui permet de l’ajuster au millimètre. La raclette chasse ensuite l’eau et l’air vers les bords : c’est le marouflage. Il reste pourtant un peu d’eau entre le film et le verre, qui s’évacue d’elle-même au fil des jours.',
        'Tant que cette eau n’est pas partie, l’adhérence du film n’est pas complète. Par temps froid ou humide, le séchage prend plus longtemps qu’en été : en hiver, un peu de patience est normale.',
      ],
    },
    {
      h2: 'Le calendrier après la pose',
      p: ['Les grandes étapes, du jour de la pose au premier nettoyage :'],
      table: {
        caption: 'Repères généraux : le délai exact, adapté au film et à la saison, vous est donné à la restitution',
        head: ['Quand', 'Ce que vous pouvez faire', 'Ce qu’il vaut mieux éviter'],
        rows: [
          ['Le jour de la pose', 'Repartir et rouler normalement, vitres fermées', 'Baisser une vitre, même de quelques centimètres'],
          ['Les 3 à 4 premiers jours', 'Laisser le film sécher, sans y toucher', 'Baisser les vitres, appuyer sur le film, essuyer la face intérieure'],
          ['Jusqu’au 7e jour', 'Utiliser les vitres une fois le délai de séchage passé', 'Nettoyer la face intérieure, même pour une trace'],
          ['Ensuite', 'Nettoyer avec une microfibre douce et un produit sans ammoniaque', 'Grattoir, lame, éponge abrasive, produit ammoniaqué'],
        ],
      },
    },
    {
      h2: 'Quand baisser les vitres ?',
      p: [
        'La consigne générale est de ne pas descendre les vitres pendant 3 à 4 jours, le temps que le film sèche. En descendant, la vitre glisse contre ses joints : un bord de film encore mal fixé pourrait accrocher et se soulever. Le délai exact vous est donné à la restitution ; il peut être un peu plus long par temps froid.',
        'Pendant ces quelques jours, les oublis viennent souvent d’un réflexe. Quelques précautions simples :',
      ],
      list: [
        'si votre voiture a un bouton qui verrouille les vitres arrière, activez-le, surtout avec des enfants à bord ;',
        'méfiez-vous de l’ouverture confort : sur certains modèles, garder le bouton de la clé enfoncé baisse toutes les vitres ;',
        'au péage, au parking à badge ou au drive, ouvrez la portière plutôt que la vitre.',
      ],
    },
    {
      h2: 'Bulles, gouttelettes, voile : ce qui est normal',
      p: [
        'Les premiers jours, un léger voile ou de petites gouttelettes peuvent apparaître sous le film. C’est l’eau de pose qui s’évacue : ils disparaissent seuls, plus ou moins vite selon la température. Ne cherchez pas à les chasser avec le doigt, une carte ou une raclette : vous risqueriez de marquer le film ou de le décoller en bordure.',
        'En revanche, une bulle qui reste visible après le délai indiqué, un bord qui se soulève ou une poussière gênante sous le film doivent être signalés à l’atelier. Ces défauts de pose sont couverts par la garantie.',
      ],
    },
    {
      h2: 'Le premier nettoyage, puis les suivants',
      p: [
        'Attendez 7 jours avant de nettoyer la face intérieure des vitres teintées. Ensuite, un chiffon microfibre doux suffit, avec de l’eau savonneuse ou un produit pour vitres sans ammoniaque. Vaporisez plutôt le produit sur la microfibre que directement sur le film, surtout près des bords, puis essuyez sans appuyer et terminez avec une microfibre sèche.',
        'L’extérieur se lave comme d’habitude, à la main ou en station : le film est côté habitacle, à l’abri des rouleaux et du jet haute pression.',
      ],
    },
    {
      h2: 'Les produits et objets à éviter',
      p: ['La plupart des dégâts sur un film viennent d’un mauvais produit ou d’un objet dur. À bannir sur la face qui porte le film :'],
      list: [
        '*les produits ammoniaqués* : certains nettoyants pour vitres en contiennent, vérifiez l’étiquette ;',
        '*les produits abrasifs*, crèmes à récurer et éponges grattantes ;',
        '*le grattoir et les lames*, même pour une étiquette ou une trace tenace ;',
        '*les ventouses et autocollants* : support de téléphone, pare-soleil pour enfants ou vignette ne se collent pas sur le film, ils risquent de le marquer ou de l’abîmer au retrait.',
      ],
    },
    {
      h2: 'La lunette arrière et son dégivrage',
      p: [
        'Le film se pose sur la face intérieure de la lunette, par-dessus les filaments chauffants : le dégivrage continue de fonctionner. Si vous avez un doute sur son usage pendant les jours de séchage, posez la question à la restitution.',
        'Le givre se gratte à l’extérieur, sur la face sans film. À l’intérieur, jamais de grattoir : la buée se traite avec la ventilation et une microfibre propre. Et si un ancien film doit un jour être retiré de la lunette, confiez la dépose à l’atelier : elle demande une attention particulière pour préserver les filaments.',
      ],
    },
    {
      h2: 'Ceinture, bagues, chargement : les rayures du quotidien',
      p: [
        'Le film est solide, mais il reste un film. La garantie ne couvre pas les rayures, coupures ou arrachements dus à l’usage. Les causes les plus courantes sont faciles à éviter :',
      ],
      list: [
        'accompagnez la ceinture quand elle s’enroule : la boucle métallique peut frapper la vitre ou la custode ;',
        'attention aux bagues, montres et clés quand vous posez la main sur la vitre ;',
        'ne chargez rien contre la lunette ou les vitres arrière : cartons, objets longs, matériel ;',
        'un chien sur la banquette peut rayer le film avec ses griffes : une housse ou une grille aide.',
      ],
    },
    {
      h2: 'La garantie : ce qu’elle couvre, ce qu’elle exclut',
      p: [
        'Le film et la pose sont garantis à vie, pour toute la durée où vous détenez le véhicule. En cas de défaut couvert, la vitre est reprise ou le film remplacé gratuitement à l’atelier, sur présentation du certificat de pose : gardez-le avec les papiers de la voiture. Cette garantie s’ajoute aux garanties légales.',
        'Elle couvre, pour le film, le décollement, les bulles ou cloques, le délaminage, les craquelures, la décoloration et le virage au violet ; pour la pose, une bulle ou un décollement en bordure apparus après la pose, un défaut de découpe, une poussière gênante sous le film.',
        'Elle exclut les rayures dues à l’usage, un nettoyage abrasif, ammoniaqué ou au grattoir, le bris ou le remplacement de la vitre, un accident, le vandalisme ou l’intervention d’un tiers, et l’usure des joints et des lève-vitres. Le film lui-même est présenté dans notre guide sur le [film nano-céramique](/guides/film-nano-ceramique/).',
      ],
    },
    {
      h2: 'Vos vitres teintées à l’atelier de Vouvray, près de Tours',
      p: [
        'SOLAR CAR 37 pose les films solaires au 395 rue des Entrepreneurs, 37210 Vouvray, dans la zone d’activités de l’Étang Vignon, à une dizaine de kilomètres de Tours. L’atelier est ouvert du lundi au vendredi, de 8 h à 12 h et de 13 h à 17 h. Une question pendant le séchage ? Appelez le 06 12 04 57 00 : l’atelier qui a posé le film vous répond.',
        'La pose des vitres teintées se [réserve en ligne](/reservation/), et la teinte se choisit sur place, échantillons en main. Accès et plan sont sur la page de [l’atelier](/atelier-vouvray/) ; vous venez de l’agglomération ? Voyez aussi la page [vitres teintées à Tours](/vitres-teintees/#atelier-touraine).',
      ],
    },
  ],
  faq: [
    {
      q: 'J’ai baissé une vitre le lendemain de la pose : que faire ?',
      a: 'Remontez-la sans toucher au film et laissez-le sécher. Regardez ensuite le bord haut de la vitre : si le film s’est décalé, soulevé ou plissé, appelez l’atelier, nous regarderons la vitre avec vous.',
    },
    {
      q: 'Puis-je passer la voiture au lavage automatique après la pose ?',
      a: 'Oui, vitres fermées : le film est posé côté habitacle, à l’abri des rouleaux et du jet haute pression. Ce qui doit attendre, c’est le nettoyage de la face intérieure des vitres, 7 jours après la pose.',
    },
    {
      q: 'Quel produit utiliser pour nettoyer des vitres teintées ?',
      a: 'Une microfibre douce avec de l’eau savonneuse, ou un nettoyant pour vitres sans ammoniaque. Jamais de produit abrasif, d’éponge grattante ni de grattoir sur la face qui porte le film.',
    },
    {
      q: 'Une bulle apparaît des mois après la pose : est-ce couvert ?',
      a: 'Oui. Les bulles ou cloques du film, comme une bulle ou un décollement en bordure apparus après la pose, sont couverts par la garantie à vie. La vitre est reprise ou le film remplacé gratuitement à l’atelier, sur présentation du certificat de pose.',
    },
    {
      q: 'Peut-on coller un pare-soleil ou un support de téléphone sur une vitre teintée ?',
      a: 'Pas sur le film. Une ventouse ou un autocollant risque de le marquer ou de l’abîmer quand on le retire. Une fois les vitres teintées, un pare-soleil à ventouse devient d’ailleurs souvent inutile à l’arrière.',
    },
  ],
};
