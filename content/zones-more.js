/**
 * Fifty more local pages (December 2026), nearest first: the communes around Vouvray and of the
 * Touraine, then the larger towns an hour or so away (Vendôme, Saumur, Châtellerault, Le Mans,
 * Poitiers, Orléans). Same shape and same rule as the entries of content/zones.js: every page has
 * its own lead, its own account of the trip and its own questions.
 *
 * The trip of each page was written from its computed route (scripts/map/towns.py: the roads in
 * driving order, the communes crossed, the rivers passed), not from memory; what is said of a
 * place is a fact anyone can check (a castle, an appellation, a viaduct). A town more than half
 * an hour away says in its first sentence that the workshop is in Vouvray. After a new run of
 * towns.py, read the diff of content/zones-data.js against these words: they name the roads.
 */
export default [
  {
    slug: 'chancay',
    town: 'Chançay',
    lead: 'Chançay est à {time} de l’atelier SOLAR CAR 37 : {km} km par la route de Vaugondy, à travers le plateau, sans passer par le bourg de Vouvray. Le prix des vitres teintées est affiché par type de voiture, dès {priceFrom}, film et pose compris.',
    intro: 'Depuis la rue de la Mairie, la route de Launay monte sur le plateau. La route de Vaugondy file ensuite vers l’ouest, puis la route de Veau-Baillou et la rue de l’Étang-Vignon mènent à la zone d’activités : on arrive à l’atelier par l’est.',
    about: {
      title: 'Du côté de Valmer, dans l’appellation Vouvray',
      text: ['Chançay, connue pour le château de Valmer et ses jardins, fait partie de l’appellation Vouvray, comme la commune de l’atelier. Entre les deux, quelques kilomètres de plateau : ni ville, ni Loire à traverser.'],
    },
    faq: [['Par où arrive-t-on depuis Chançay ?', 'Par l’est : la route de Vaugondy rejoint la rue de l’Étang-Vignon sans descendre dans le bourg de Vouvray. {km} km, environ {time}.']],
  },
  {
    slug: 'la-ville-aux-dames',
    town: 'La Ville-aux-Dames',
    lead: 'À La Ville-aux-Dames, seule la Loire vous sépare de l’atelier SOLAR CAR 37 : {crow} km à vol d’oiseau, {km} km par le pont, environ {time}. Vitres teintées dès {priceFrom}, film nano-céramique garanti à vie.',
    intro: 'L’avenue Jeanne-d’Arc conduit vers l’est jusqu’au pont qui franchit la Loire entre Montlouis et Vouvray. Sur l’autre rive, la route d’Amboise, la rue Victor-Hugo puis la route de Monnaie montent à la zone d’activités de l’Étang Vignon, au nord du bourg.',
    about: {
      title: 'La commune aux rues de femmes, face à Vouvray',
      text: ['À La Ville-aux-Dames, les rues portent des noms de femmes : l’avenue Jeanne-d’Arc, justement, ouvre le trajet. Entre Loire et Cher, la commune est l’une des plus proches de l’atelier : un seul pont, pas d’autoroute, et l’on ne traverse pas Tours.'],
    },
    faq: [['Faut-il passer par Tours depuis La Ville-aux-Dames ?', 'Non : on part vers l’est et l’on passe la Loire par le pont qui relie Montlouis à Vouvray. {km} km en tout, environ {time}.']],
  },
  {
    slug: 'chanceaux-sur-choisille',
    town: 'Chanceaux-sur-Choisille',
    lead: 'Chanceaux-sur-Choisille et l’atelier SOLAR CAR 37 sont sur le même plateau, au nord de la Loire : {km} km de routes de campagne, environ {time}. Six teintes au même prix, dès {priceFrom} le 3/4 arrière.',
    intro: 'De la rue de la Mairie, la route de Vernou part vers l’est. La rue de la Roche-Deniau puis la route de Villesetier prolongent la traversée du plateau jusqu’à la route de Monnaie, que l’on descend vers le sud jusqu’à la zone de l’Étang Vignon.',
    about: {
      title: 'Tout droit vers l’est, sans descendre à Tours',
      text: ['Depuis la vallée de la Choisille, le trajet reste au nord de l’agglomération : pas de boulevard, pas de quai, pas de pont. On arrive à l’atelier par le nord, par la même route que les conducteurs de Monnaie.'],
    },
    faq: [['Le trajet depuis Chanceaux-sur-Choisille passe-t-il par Tours ?', 'Non. La route de Vernou et la route de Villesetier traversent le plateau au nord de Tours : {km} km, environ {time}.']],
  },
  {
    slug: 'noizay',
    town: 'Noizay',
    lead: 'De Noizay, on file vers l’ouest : l’atelier SOLAR CAR 37 est à {km} km, environ {time}, par Vernou-sur-Brenne et le bourg de Vouvray. Les prix des vitres teintées sont affichés, de {priceFrom} à {priceTo} pour le 3/4 arrière.',
    intro: 'La rue de la République puis la route de Vernou mènent à Vernou-sur-Brenne, que l’on traverse par la rue du Professeur-Debré. La route continue vers Vouvray ; dans le bourg, la rue Victor-Hugo rejoint la route de Monnaie, qui monte à la zone de l’Étang Vignon.',
    about: {
      title: 'Le village de Poulenc, dans l’appellation Vouvray',
      text: ['Noizay, où le compositeur Francis Poulenc avait sa maison, appartient comme Vernou et Vouvray à l’appellation Vouvray. Les trois bourgs se suivent sur la rive droite de la Loire : on reste du même côté du fleuve du début à la fin.'],
    },
    faq: [['Faut-il traverser la Loire depuis Noizay ?', 'Non : Noizay, Vernou-sur-Brenne et Vouvray sont sur la rive droite. Le trajet fait {km} km, environ {time}, et passe par le bourg de Vouvray.']],
  },
  {
    slug: 'reugny',
    town: 'Reugny',
    lead: 'Reugny, dans la vallée de la Brenne, est à {km} km de l’atelier SOLAR CAR 37 : environ {time}, par Chançay et le plateau. Le créneau se réserve en ligne, avec un acompte de {deposit} %.',
    intro: 'La rue Nationale descend la vallée jusqu’à Chançay. Là, la route de Launay monte sur le plateau, puis la route de Vaugondy et la route de Veau-Baillou conduisent à la rue de l’Étang-Vignon : l’atelier est au bout, dans la zone d’activités.',
    about: {
      title: 'De la Vallière à l’Étang Vignon',
      text: ['Reugny garde le château de la Vallière, celui de la famille de Louise de La Vallière. De là à l’atelier, le chemin évite les grands axes : la vallée de la Brenne jusqu’à Chançay, puis le plateau, sans passer par le bourg de Vouvray.'],
    },
    faq: [['Quelle route prendre depuis Reugny ?', 'La rue Nationale jusqu’à Chançay, puis la route de Launay et la route de Vaugondy : {km} km, environ {time}, sans traverser Vouvray.']],
  },
  {
    slug: 'cerelles',
    town: 'Cerelles',
    lead: 'Depuis Cerelles, au nord de Tours, l’atelier SOLAR CAR 37 est à {km} km, environ {time}, par Langennerie et les petites routes du plateau. Film nano-céramique garanti à vie, prix affichés avant de venir.',
    intro: 'La rue de la Gravelle et la rue de la Choisille mènent à l’avenue de Langennerie. Le chemin de la Chute rejoint ensuite la route de Vernou ; la rue de la Roche-Deniau et la route de Villesetier traversent le plateau jusqu’à la route de Monnaie, que l’on suit vers le sud jusqu’à l’atelier.',
    about: {
      title: 'De la Choisille à l’Étang Vignon, par le plateau',
      text: ['Cerelles est dans la vallée de la Choisille, au nord de l’agglomération. Le trajet le plus court ne prend ni l’autoroute ni les boulevards de Tours-Nord : des routes de campagne, et une arrivée par le nord de Vouvray.'],
    },
    faq: [['Vaut-il mieux prendre l’autoroute depuis Cerelles ?', 'Ce n’est pas nécessaire : par Langennerie et la route de Villesetier, le trajet fait {km} km, environ {time}, sans péage ni traversée de Tours.']],
  },
  {
    slug: 'larcay',
    town: 'Larçay',
    lead: 'De Larçay, sur le Cher, deux rivières à passer et l’on est à l’atelier SOLAR CAR 37 : {km} km, environ {time}, par Véretz et Montlouis. Vitres teintées dès {priceFrom}, six teintes au même prix.',
    intro: 'La rue Nationale longe le Cher vers l’est jusqu’à Véretz. La rue du Docteur-Herpin part alors vers le nord : on passe le Cher, puis le plateau, jusqu’à la Loire, que l’on franchit en face de Vouvray. La route d’Amboise et la route de Monnaie mènent ensuite à la zone de l’Étang Vignon.',
    about: {
      title: 'Du castellum aux coteaux de Vouvray',
      text: ['Larçay conserve un castellum gallo-romain au-dessus du Cher. Le trajet vers l’atelier tourne le dos à Tours : on file vers l’est, puis vers le nord, entre Cher et Loire, sans autoroute ni boulevard.'],
    },
    faq: [['Faut-il passer par Tours depuis Larçay ?', 'Non : par Véretz et le pont de la Loire en face de Vouvray, le trajet fait {km} km, environ {time}, sans entrer dans l’agglomération.']],
  },
  {
    slug: 'nouzilly',
    town: 'Nouzilly',
    lead: 'De Nouzilly, tout est au sud : Monnaie d’abord, puis l’atelier SOLAR CAR 37, à {km} km, environ {time}. Les prix sont nets et affichés, de {priceFrom} à {priceTo} pour le 3/4 arrière.',
    intro: 'Depuis la rue Paul-Boivinet, une route de campagne rejoint Monnaie par la rue de Fontenay. On traverse le bourg par la rue Nationale, puis la rue Rabelais ouvre la route de Monnaie, qui file plein sud jusqu’à la zone d’activités de l’Étang Vignon.',
    about: {
      title: 'Une ligne droite par Monnaie',
      text: ['La commune du centre de recherche de l’INRAE est au nord de Monnaie, en Gâtine tourangelle. Aucune rivière à passer, aucune ville à traverser en dehors de Monnaie : on arrive à l’atelier par le nord.'],
    },
    faq: [['Peut-on réserver un créneau l’après-midi depuis Nouzilly ?', 'Oui : les poses commencent à {starts}, du lundi au vendredi. Comptez {time} de route et environ deux heures de pose.']],
  },
  {
    slug: 'azay-sur-cher',
    town: 'Azay-sur-Cher',
    lead: 'D’Azay-sur-Cher, l’atelier SOLAR CAR 37 est à {km} km au nord, environ {time} : on suit le Cher jusqu’à Véretz, puis on gagne la Loire, que l’on traverse en face de Vouvray. Film nano-céramique garanti à vie.',
    intro: 'La D976 longe le Cher vers l’ouest, par la route de Bléré et la rue des Isles, jusqu’à Véretz. La rue du Docteur-Herpin part alors vers le nord ; après le pont de la Loire, la route d’Amboise et la route de Monnaie conduisent à la zone de l’Étang Vignon.',
    about: {
      title: 'Du prieuré du Grais aux vignes de Vouvray',
      text: ['Azay-sur-Cher, la commune du prieuré Saint-Jean-du-Grais, est sur la rive gauche du Cher. Deux rivières à passer, donc, mais aucune ville : le trajet contourne Tours par l’est.'],
    },
    faq: [['Où passe-t-on le Cher et la Loire depuis Azay-sur-Cher ?', 'Le Cher à Véretz, la Loire quelques kilomètres plus au nord, en face de Vouvray. {km} km en tout, environ {time}.']],
  },
  {
    slug: 'mettray',
    town: 'Mettray',
    lead: 'De Mettray, l’atelier SOLAR CAR 37 est à {km} km à l’est, environ {time} : on traverse Tours-Nord par le boulevard Abel-Gance, puis on longe la Loire jusqu’à Vouvray. Vitres teintées dès {priceFrom}.',
    intro: 'La rue des Bourgetteries et la route de Mettray mènent à Tours-Nord, que l’on traverse d’ouest en est par l’avenue du Danemark, l’avenue des Compagnons-d’Emmaüs et le boulevard Abel-Gance. Le boulevard descend vers la Loire : le quai de la Loire conduit à Vouvray, la route de Monnaie à l’atelier.',
    about: {
      title: 'Par Tours-Nord, sans passer le fleuve',
      text: ['Mettray, au nord-ouest de Tours, est connue pour son ancienne colonie agricole. Le trajet ne passe pas la Loire : Mettray et Vouvray sont du même côté du fleuve, et l’on ne descend à son bord que pour les derniers kilomètres.'],
    },
    faq: [['Faut-il traverser la Loire depuis Mettray ?', 'Non : on reste sur la rive droite. Par Tours-Nord et le quai de la Loire, le trajet fait {km} km, environ {time} hors heures de pointe.']],
  },
  {
    slug: 'villedomer',
    town: 'Villedômer',
    lead: 'Villedômer est à {km} km de l’atelier SOLAR CAR 37, environ {time} : la D910 jusqu’à Monnaie, puis la route de Monnaie jusqu’à Vouvray. La réservation se fait en ligne, de {notice} h à six mois à l’avance.',
    intro: 'La route du Viaduc rejoint la D910, l’ancienne route de Paris à Tours, que l’on suit vers le sud-ouest jusqu’à Monnaie. Dans le bourg, la rue Nationale puis la rue Rabelais mènent à la route de Monnaie : encore quelques kilomètres vers le sud, et l’on arrive à la zone de l’Étang Vignon.',
    about: {
      title: 'Sous le viaduc, puis la grande route',
      text: ['Le viaduc ferroviaire de Villedômer donne son nom à la première route du trajet. Le reste se fait sur un axe large et direct, sans entrer dans l’agglomération tourangelle ; on arrive à l’atelier par le nord.'],
    },
    faq: [['Quel est le trajet depuis Villedômer ?', 'La route du Viaduc, la D910 jusqu’à Monnaie, puis la route de Monnaie vers le sud : {km} km, environ {time}.']],
  },
  {
    slug: 'la-membrolle-sur-choisille',
    town: 'La Membrolle-sur-Choisille',
    lead: 'Depuis La Membrolle-sur-Choisille, l’atelier SOLAR CAR 37 est à {km} km, environ {time} : on descend vers la Loire par Saint-Cyr et la Tranchée, puis on suit les quais de la rive droite jusqu’à Vouvray. Prix affichés par type de voiture.',
    intro: 'La route du Mans puis le boulevard Charles-de-Gaulle, à Saint-Cyr-sur-Loire, mènent à l’avenue de la Tranchée, qui descend vers le fleuve. On ne le traverse pas : le quai Paul-Bert, le quai de Marmoutier et le quai de la Loire le longent vers l’est jusqu’à Vouvray.',
    about: {
      title: 'De la Choisille à la Loire',
      text: ['La Membrolle est au nord-ouest de Tours, dans la vallée de la Choisille. Une fois au bord de la Loire, il ne reste que les quais, toujours sur la même rive, avant la montée vers la zone de l’Étang Vignon.'],
    },
    faq: [['Passe-t-on le pont Wilson depuis La Membrolle-sur-Choisille ?', 'Non : au bas de la Tranchée, on tourne vers l’est sans traverser la Loire. Quais Paul-Bert et de Marmoutier, puis quai de la Loire : {km} km, environ {time}.']],
  },
  {
    slug: 'saint-antoine-du-rocher',
    town: 'Saint-Antoine-du-Rocher',
    lead: 'De Saint-Antoine-du-Rocher, l’atelier SOLAR CAR 37 est à {km} km vers le sud-est, environ {time}, par Chanceaux-sur-Choisille et le plateau. Film nano-céramique garanti à vie, créneau réservé en ligne.',
    intro: 'La rue du Gué-des-Prés puis la route de Tours conduisent à Chanceaux-sur-Choisille, que l’on traverse par la rue du 8-Mai et la rue de la Mairie. La route de Vernou, la rue de la Roche-Deniau et la route de Villesetier franchissent ensuite le plateau jusqu’à la route de Monnaie.',
    about: {
      title: 'Par les villages, pas par la ville',
      text: ['Le trajet passe au nord de Tours, de village en village : aucune voie rapide, aucun pont. C’est un peu plus long en minutes qu’en kilomètres ; prévoyez {time} pour être à l’heure à votre créneau.'],
    },
    faq: [['À quelle heure partir de Saint-Antoine-du-Rocher pour le créneau de {firstStart} ?', 'Le trajet prend environ {time}, par des routes de campagne. Partez avec quelques minutes de marge : la voiture est prise à l’heure.']],
  },
  {
    slug: 'auzouer-en-touraine',
    town: 'Auzouer-en-Touraine',
    lead: 'Auzouer-en-Touraine est à {km} km de l’atelier SOLAR CAR 37, environ {time}, par Villedômer, la D910 et Monnaie. Le forfait 3/4 arrière va de {priceFrom} à {priceTo}, film et pose compris.',
    intro: 'On gagne d’abord Villedômer, d’où la route du Viaduc rejoint la D910. La grande route file vers Monnaie ; on y prend la rue Nationale, la rue Rabelais, puis la route de Monnaie, plein sud, jusqu’à la zone d’activités de l’Étang Vignon.',
    about: {
      title: 'Par l’ancienne nationale, sans autoroute',
      text: ['Auzouer est au sud de Château-Renault. Le trajet suit l’ancienne nationale de Paris à Tours sur près de sept kilomètres ; le reste, ce sont des routes de campagne et la traversée de Monnaie.'],
    },
    faq: [['Le trajet depuis Auzouer-en-Touraine passe-t-il par l’autoroute ?', 'Non : il suit la D910 jusqu’à Monnaie, puis la route de Monnaie. {km} km, environ {time}, sans péage.']],
  },
  {
    slug: 'poce-sur-cisse',
    town: 'Pocé-sur-Cisse',
    lead: 'Pocé-sur-Cisse est sur la bonne rive : celle de Vouvray. L’atelier SOLAR CAR 37 est à {km} km en descendant la Loire, environ {time}, sans passer le pont d’Amboise ni entrer dans Tours. Vitres teintées dès {priceFrom}.',
    intro: 'La route d’Amboise et la route de la Gare mènent à Nazelles-Négron, où le boulevard Anatole-France rejoint la D952, près du pont d’Amboise. De là, la route d’Amboise suit le fleuve vers l’ouest, par la Frillière, jusqu’à Vouvray ; la route de Monnaie monte ensuite à la zone de l’Étang Vignon.',
    about: {
      title: 'La Cisse, puis la Loire',
      text: ['Pocé est au bord de la Cisse, juste au nord d’Amboise. Le pont d’Amboise, vous le laissez à gauche : toute la route se fait sur la rive droite, face à Lussault puis à Montlouis, jusqu’à l’entrée de Vouvray.'],
    },
    faq: [['Faut-il traverser Amboise depuis Pocé-sur-Cisse ?', 'Non : on rejoint la D952 à Nazelles-Négron sans passer le pont. Le trajet fait {km} km, environ {time}.']],
  },
  {
    slug: 'athee-sur-cher',
    town: 'Athée-sur-Cher',
    lead: 'Depuis Athée-sur-Cher, l’atelier SOLAR CAR 37 est à {km} km, environ {time} : la D976 jusqu’à Véretz, puis le Cher et la Loire à passer. Le prix ne change pas avec la teinte : {priceFrom} à {priceTo} pour le 3/4 arrière.',
    intro: 'La rue de la Chesnaye rejoint la D976, que l’on suit vers l’ouest, à travers Azay-sur-Cher, jusqu’à Véretz. On y quitte la vallée du Cher par la rue du Docteur-Herpin, vers le nord ; la Loire se passe en face de Vouvray, et la route de Monnaie mène à l’atelier.',
    about: {
      title: 'Par la route du Cher',
      text: ['Athée est au sud du Cher, entre Bléré et Tours. Le trajet ne passe ni par l’une ni par l’autre : il suit la rivière vers l’aval, puis coupe vers le nord, entre Cher et Loire.'],
    },
    faq: [['Combien de temps prévoir au total depuis Athée-sur-Cher ?', 'Environ {time} de route à l’aller, deux heures de pose, autant de route au retour : la voiture est rendue dans la demi-journée.']],
  },
  {
    slug: 'charge',
    town: 'Chargé',
    lead: 'Chargé touche Amboise par l’est : l’atelier SOLAR CAR 37 est à {km} km, environ {time}, une fois la Loire passée au pont d’Amboise. Film nano-céramique garanti à vie, film et pose.',
    intro: 'Le quai des Violettes puis le quai Charles-Guinot longent la Loire jusqu’au pied du château d’Amboise. On traverse le fleuve par le pont du Maréchal-Leclerc, et la route d’Amboise file sur la rive droite vers l’ouest, par la Frillière, jusqu’à Vouvray.',
    about: {
      title: 'Les quais d’Amboise, puis la rive d’en face',
      text: ['Depuis Chargé, on entre dans Amboise par les quais et l’on en ressort aussitôt par le pont. Le reste du trajet est celui des Amboisiens : la rive droite, sans passer par Tours, et une arrivée à Vouvray par l’est.'],
    },
    faq: [['Où passe-t-on la Loire depuis Chargé ?', 'À Amboise, par le pont du Maréchal-Leclerc. Le trajet complet fait {km} km, environ {time}.']],
  },
  {
    slug: 'saint-ouen-les-vignes',
    town: 'Saint-Ouen-les-Vignes',
    lead: 'De Saint-Ouen-les-Vignes, l’atelier SOLAR CAR 37 est à {km} km, environ {time} : on descend sur Pocé-sur-Cisse et Nazelles, puis la rive droite de la Loire mène à Vouvray. Le créneau se réserve en ligne et se déplace jusqu’à {move} h avant.',
    intro: 'La rue Jean-Antoine-Genty et la route de Saint-Ouen-les-Vignes descendent vers Pocé-sur-Cisse. Par la route de la Gare et le boulevard Anatole-France, on atteint la D952 en face d’Amboise ; la route d’Amboise longe alors la Loire vers l’ouest jusqu’à Vouvray.',
    about: {
      title: 'Du vallon au bord de Loire',
      text: ['Saint-Ouen-les-Vignes est en retrait de la Loire, au nord d’Amboise. Une fois sur la route du bord de Loire, le trajet ne quitte plus la rive droite : pas de pont, pas d’autoroute.'],
    },
    faq: [['Le trajet depuis Saint-Ouen-les-Vignes passe-t-il par Amboise ?', 'Il passe en face, sur l’autre rive : on reste côté Nazelles-Négron. {km} km, environ {time}.']],
  },
  {
    slug: 'la-croix-en-touraine',
    town: 'La Croix-en-Touraine',
    lead: 'La Croix-en-Touraine, face à Bléré sur le Cher, est à {km} km de l’atelier SOLAR CAR 37 : environ {time}, par la vallée du Cher puis le pont de la Loire en face de Vouvray. Vitres teintées dès {priceFrom}.',
    intro: 'La rue de Tours et la rue des Caves quittent le bourg vers l’ouest. La route suit la vallée du Cher par Dierre et Saint-Martin-le-Beau, puis rejoint la Loire, que l’on franchit entre Montlouis et Vouvray ; la route d’Amboise et la route de Monnaie conduisent à la zone de l’Étang Vignon.',
    about: {
      title: 'La rive droite du Cher, puis celle de la Loire',
      text: ['La Croix est déjà du bon côté du Cher : pas besoin de le traverser. Il ne reste qu’un pont, celui de la Loire, et l’on arrive à Vouvray sans être entré ni dans Amboise ni dans Tours.'],
    },
    faq: [['Faut-il passer par Amboise depuis La Croix-en-Touraine ?', 'Non : le trajet suit la vallée du Cher jusqu’à Saint-Martin-le-Beau, puis gagne le pont de la Loire. {km} km, environ {time}.']],
  },
  {
    slug: 'limeray',
    town: 'Limeray',
    lead: 'Limeray, en amont d’Amboise, partage sa rive avec Vouvray : l’atelier SOLAR CAR 37 est à {km} km vers l’ouest, environ {time}, sans un seul pont. Six teintes, de {shadeMin} à {shadeMax} %, au même prix.',
    intro: 'Une route de campagne mène à la D952, que l’on rejoint face à Amboise par la rue de Blois. La route d’Amboise suit ensuite le fleuve vers l’ouest, passe la Frillière et entre dans Vouvray ; la route de Monnaie monte alors vers la zone de l’Étang Vignon.',
    about: {
      title: 'D’un vignoble à l’autre',
      text: ['Limeray est une commune viticole de l’appellation Touraine-Amboise ; l’atelier est dans celle de Vouvray. Entre les deux, la rive droite, et la Loire à votre gauche tout le long.'],
    },
    faq: [['Y a-t-il un pont à passer depuis Limeray ?', 'Aucun : Limeray et Vouvray sont sur la rive droite de la Loire. {km} km, environ {time}.']],
  },
  {
    slug: 'saint-etienne-de-chigny',
    town: 'Saint-Étienne-de-Chigny',
    lead: 'De Saint-Étienne-de-Chigny, on descend au bord de la Loire et on ne la quitte plus : l’atelier SOLAR CAR 37 est à {km} km en amont, environ {time}, par les quais de la rive droite. Vitres teintées dès {priceFrom}.',
    intro: 'La route du Moulin-Glabert et la rue Joseph-Thierry descendent vers le fleuve. On prend alors la route du bord de Loire vers l’est : quai des Bateliers, quai de la Guignière, quai des Maisons-Blanches, quais de Saint-Cyr et de Portillon, quai Paul-Bert, quai de Marmoutier, enfin quai de la Loire jusqu’à Vouvray.',
    about: {
      title: 'De quai en quai, face à Tours',
      text: ['Le trajet passe devant Luynes, Fondettes, Saint-Cyr-sur-Loire et Tours sans jamais changer de rive. À Vouvray, la route de Monnaie quitte le bord de l’eau et monte à la zone de l’Étang Vignon.'],
    },
    faq: [['Faut-il prendre un pont depuis Saint-Étienne-de-Chigny ?', 'Non : la commune est sur la rive droite, comme Vouvray. Le trajet fait {km} km, environ {time}, presque entièrement au bord de la Loire.']],
  },
  {
    slug: 'savonnieres',
    town: 'Savonnières',
    lead: 'De Savonnières, au bord du Cher, l’atelier SOLAR CAR 37 est à {km} km, environ {time} : la rocade passe le Cher, le pont Mirabeau passe la Loire, et la rive droite mène à Vouvray. Prix affichés, de {priceFrom} à {priceTo} pour le 3/4 arrière.',
    intro: 'La route de Tours puis la route de Savonnières longent le Cher vers l’est. Par la route des Vallées, on rejoint la rocade, qui franchit la rivière ; l’avenue Proudhon, la rue des Tanneurs et l’avenue André-Malraux suivent alors la Loire jusqu’au pont Mirabeau. Sur l’autre rive, les quais conduisent à Vouvray.',
    about: {
      title: 'Des grottes pétrifiantes aux caves de tuffeau',
      text: ['Savonnières est connue pour ses grottes pétrifiantes ; Vouvray, pour ses caves creusées dans le tuffeau. Entre les deux, le trajet longe trois fois l’eau : le Cher, la Loire côté Tours, puis la Loire côté Vouvray.'],
    },
    faq: [['Combien de rivières à passer depuis Savonnières ?', 'Deux : le Cher par la rocade, puis la Loire au pont Mirabeau. {km} km en tout, environ {time} hors heures de pointe.']],
  },
  {
    slug: 'semblancay',
    town: 'Semblançay',
    lead: 'Semblançay est à {km} km de l’atelier SOLAR CAR 37, environ {time} : la route du Mans descend jusqu’à la Loire, et les quais font le reste jusqu’à Vouvray. Film nano-céramique garanti à vie, créneau réservé en ligne.',
    intro: 'Par l’avenue de la Source et la route de la Pailletterie, on rejoint la route du Mans, que l’on suit vers Tours à travers La Membrolle-sur-Choisille. Le boulevard Charles-de-Gaulle puis l’avenue de la Tranchée descendent au fleuve ; le quai Paul-Bert, le quai de Marmoutier et le quai de la Loire mènent à Vouvray.',
    about: {
      title: 'De l’ancienne baronnie à la Loire',
      text: ['Semblançay fut la baronnie de Jacques de Beaune, surintendant des finances de François Ier ; il en reste les ruines du château. Le trajet suit la route du Mans sur près de huit kilomètres avant les boulevards de Saint-Cyr.'],
    },
    faq: [['Faut-il prendre l’autoroute depuis Semblançay ?', 'Non : la route du Mans mène directement à Saint-Cyr-sur-Loire, puis aux quais. {km} km, environ {time}, sans péage.']],
  },
  {
    slug: 'monts',
    town: 'Monts',
    lead: 'De Monts, dans la vallée de l’Indre, l’atelier SOLAR CAR 37 est à {km} km, environ {time} : on rejoint Chambray, l’A10 traverse Tours et passe la Loire, et le quai mène à Vouvray. Vitres teintées dès {priceFrom}.',
    intro: 'La rue du Val-de-l’Indre et la rue du Viaduc quittent le bourg ; la route de la Maugerie puis la route du Ripault conduisent vers le nord-est jusqu’à l’avenue du Grand Sud, à Chambray-lès-Tours. On y prend l’A10 : elle franchit le Cher et la Loire, et l’on en sort sur la rive droite, face au quai de la Loire.',
    about: {
      title: 'De l’Indre à la Loire',
      text: ['Monts est sur l’Indre, que la voie ferrée franchit par un long viaduc. Le trajet vers Vouvray change de vallée : le plateau jusqu’à Chambray, puis sept kilomètres d’autoroute par-dessus le Cher et la Loire.'],
    },
    faq: [['Où prend-on l’A10 depuis Monts ?', 'À Chambray-lès-Tours, au bout de l’avenue du Grand Sud. Le trajet complet fait {km} km, environ {time} sans bouchons.']],
  },
  {
    slug: 'civray-de-touraine',
    town: 'Civray-de-Touraine',
    lead: 'Depuis Civray-de-Touraine, entre Bléré et Chenonceaux, l’atelier SOLAR CAR 37 est à {km} km, environ {time}. On suit le Cher vers l’aval, puis on passe la Loire en face de Vouvray. Le créneau se réserve en ligne, avec un acompte de {deposit} %.',
    intro: 'La rue Nationale puis la rue de Chenonceau mènent à La Croix-en-Touraine, que l’on traverse par la rue de Tours et la rue des Caves. La route continue le long du Cher par Dierre et Saint-Martin-le-Beau, puis gagne le pont de la Loire, entre Montlouis et Vouvray.',
    about: {
      title: 'Voisine de Chenonceau, sur la rive droite du Cher',
      text: ['Civray est la commune voisine du château de Chenonceau. Le trajet reste sur la rive droite du Cher jusqu’au bout, sans entrer dans Bléré ni dans Amboise ; un seul pont, celui de la Loire.'],
    },
    faq: [['Faut-il traverser le Cher depuis Civray-de-Touraine ?', 'Non : Civray est sur la rive droite du Cher, et le trajet y reste jusqu’à la Loire. {km} km, environ {time}.']],
  },
  {
    slug: 'truyes',
    town: 'Truyes',
    lead: 'De Truyes, la route de Loches à Tours vous amène à l’A10 : l’atelier SOLAR CAR 37 est à {km} km, environ {time}. Prix nets affichés, dès {priceFrom}, film et pose compris.',
    intro: 'On rejoint la D943, la route de Loches à Tours, que l’on suit vers le nord jusqu’à Chambray-lès-Tours, où elle devient l’avenue de la République. L’A10 traverse ensuite l’agglomération, passe le Cher puis la Loire ; on la quitte sur la rive droite pour le quai de la Loire, vers Vouvray.',
    about: {
      title: 'Voie rapide, autoroute, quai',
      text: ['Truyes est au bord de l’Indre, en face de Cormery. Presque tout le trajet se fait sur des routes larges : une douzaine de kilomètres de D943, sept d’autoroute, puis le quai le long de la Loire.'],
    },
    faq: [['Le trajet depuis Truyes passe-t-il par le centre de Tours ?', 'Non : l’A10 traverse l’agglomération sans passer par les rues du centre. On la prend à Chambray et on la quitte après la Loire : {km} km, environ {time} sans bouchons.']],
  },
  {
    slug: 'cormery',
    town: 'Cormery',
    lead: 'Cormery, son abbaye, ses macarons… et, à {km} km au nord, l’atelier SOLAR CAR 37 : environ {time} par la D943 et l’A10. Le film nano-céramique est garanti à vie, les prix sont affichés par type de voiture.',
    intro: 'La rue Nationale sort du bourg et rejoint la D943, que l’on suit jusqu’à l’avenue de la République, à Chambray-lès-Tours. On y prend l’A10 : sept kilomètres plus loin, après le Cher et la Loire, on la quitte pour le boulevard Abel-Gance et le quai de la Loire, jusqu’à Vouvray.',
    about: {
      title: 'Aller, pose, retour : une matinée',
      text: ['Avec {time} de route et deux heures de pose, une matinée suffit : en partant pour le créneau de {firstStart}, vous êtes de retour à Cormery pour le déjeuner. Seule consigne ensuite : ne pas descendre les vitres pendant quelques jours, le temps que le film sèche.'],
    },
    faq: [['Peut-on faire l’aller-retour dans la matinée depuis Cormery ?', 'Oui : environ {roundTrip} de route aller-retour et deux heures de pose. Le premier créneau commence à {firstStart}.']],
  },
  {
    slug: 'cinq-mars-la-pile',
    town: 'Cinq-Mars-la-Pile',
    lead: 'De Cinq-Mars-la-Pile, la Loire sert de fil conducteur : l’atelier SOLAR CAR 37 est à {km} km en amont, environ {time}, toujours sur la rive droite. Vitres teintées de {priceFrom} à {priceTo} selon la voiture.',
    intro: 'La rue de Tours rejoint la route du bord de Loire, que l’on suit vers l’est par Luynes, Fondettes et Saint-Cyr-sur-Loire : quai des Bateliers, quai des Maisons-Blanches, quai de Portillon, quai Paul-Bert. Passé Tours, le quai de Marmoutier et le quai de la Loire mènent à Vouvray.',
    about: {
      title: 'De la Pile aux caves de Vouvray',
      text: ['La Pile, cette tour gallo-romaine qui domine le coteau, a donné son nom à la commune. On part de là pour une trentaine de kilomètres au bord du même fleuve, sans pont ni autoroute.'],
    },
    faq: [['Quel est le trajet le plus direct depuis Cinq-Mars-la-Pile ?', 'La rive droite de la Loire, de quai en quai, jusqu’à Vouvray : {km} km, environ {time} hors heures de pointe, sans péage.']],
  },
  {
    slug: 'sorigny',
    town: 'Sorigny',
    lead: 'À Sorigny, l’A10 a son échangeur : dix-huit kilomètres d’autoroute plus loin, vous êtes au bord de la Loire, à quelques minutes de l’atelier SOLAR CAR 37. {km} km en tout, environ {time}. Vitres teintées dès {priceFrom}.',
    intro: 'La rue de Monts puis la route de Monts conduisent à l’échangeur de l’A10. L’autoroute file vers le nord, traverse l’agglomération tourangelle et passe le Cher puis la Loire ; on la quitte juste après, pour le boulevard Abel-Gance et le quai de la Loire, jusqu’à Vouvray.',
    about: {
      title: 'Presque tout par l’autoroute',
      text: ['Sur les {km} km du trajet, près de dix-huit se font sur l’A10 : c’est pourquoi Sorigny, plus loin que bien d’autres communes, n’est qu’à {time} de l’atelier. Aux heures de pointe, la traversée de Tours peut demander quelques minutes de plus.'],
    },
    faq: [['Combien de temps depuis Sorigny aux heures de pointe ?', 'Comptez {time} sans bouchons. Le matin, l’A10 est chargée dans la traversée de Tours : pour le créneau de {firstStart}, partez avec de la marge.']],
  },
  {
    slug: 'saint-branchs',
    town: 'Saint-Branchs',
    lead: 'Saint-Branchs est à {km} km de l’atelier SOLAR CAR 37, plein nord : environ {time}, par Veigné, Chambray et l’A10. Le prix dépend de la voiture, pas de la teinte : dès {priceFrom}.',
    intro: 'On gagne d’abord Veigné : l’avenue de Couzières mène à l’ancienne nationale 10, que l’on suit jusqu’à l’avenue du Grand Sud, à Chambray-lès-Tours. On y prend l’A10, qui passe le Cher et la Loire ; le quai de la Loire, sur la rive droite, conduit ensuite à Vouvray.',
    about: {
      title: 'Trois temps : la campagne, la ville, le fleuve',
      text: ['Le trajet commence par six kilomètres de plateau jusqu’à la vallée de l’Indre, continue par les avenues du sud de l’agglomération et l’autoroute, et finit le long de la Loire. Comptez une demi-journée avec les deux heures de pose.'],
    },
    faq: [['Y a-t-il un supplément quand on vient de Saint-Branchs ?', 'Non : les prix sont ceux de la grille, d’où que vous veniez, de {priceFrom} à {priceTo} pour le 3/4 arrière ({vat}).']],
  },
  {
    slug: 'neuille-pont-pierre',
    town: 'Neuillé-Pont-Pierre',
    lead: 'Neuillé-Pont-Pierre a son entrée sur l’A28 : l’atelier SOLAR CAR 37 est à {km} km, environ {time}, presque tout par l’autoroute. Vitres teintées dès {priceFrom}, film nano-céramique garanti à vie.',
    intro: 'La rue de Paris mène à l’A28, que l’on suit vers Tours sur dix-sept kilomètres, jusqu’à l’A10. On quitte l’autoroute au nord de Tours, avant la Loire : la route de Vernou, la rue de la Roche-Deniau et la route de Villesetier traversent le plateau jusqu’à la route de Monnaie, qui descend vers la zone de l’Étang Vignon.',
    about: {
      title: 'Par le nord, sans voir la Loire',
      text: ['Depuis Neuillé-Pont-Pierre, le trajet ne descend jamais dans la vallée : l’A28, deux kilomètres d’A10, puis le plateau, au nord de Vouvray. On arrive à l’atelier par le nord, par la route de Monnaie.'],
    },
    faq: [['Où quitte-t-on l’autoroute en venant de Neuillé-Pont-Pierre ?', 'Au nord de Tours, peu après la jonction de l’A28 et de l’A10, sans passer la Loire. Il reste environ sept kilomètres de plateau : {km} km en tout, {time}.']],
  },
  {
    slug: 'artannes-sur-indre',
    town: 'Artannes-sur-Indre',
    lead: 'D’Artannes-sur-Indre, l’atelier SOLAR CAR 37 est à {km} km, environ {time} : Ballan-Miré, la rocade, puis l’A10 jusqu’au bord de la Loire. Six teintes au choix, de {shadeMin} à {shadeMax} %, au même prix.',
    intro: 'La route de Ballan monte vers le nord jusqu’à Ballan-Miré, où l’on prend la rocade. Elle rejoint l’A10, qui traverse Tours et passe le Cher puis la Loire ; à la sortie, le boulevard Abel-Gance et le quai de la Loire mènent à Vouvray.',
    about: {
      title: 'De la vallée du Lys aux coteaux de Vouvray',
      text: ['Artannes est au cœur de la vallée de l’Indre chère à Balzac, à quelques kilomètres de Saché. Pour l’atelier, on quitte la vallée par le plateau de Ballan ; le reste du trajet se fait sur voie rapide et autoroute.'],
    },
    faq: [['Le trajet depuis Artannes-sur-Indre passe-t-il par Joué-lès-Tours ?', 'Il la contourne par la rocade, entre Ballan-Miré et l’A10. Le trajet complet fait {km} km, environ {time} sans bouchons.']],
  },
  {
    slug: 'montrichard',
    withIncluded: true,
    town: 'Montrichard',
    lead: 'L’atelier SOLAR CAR 37 n’est pas à Montrichard : il est à Vouvray, près de Tours, à {km} km, environ {time} par Amboise et la rive droite de la Loire. Les prix sont affichés avant de partir, de {priceFrom} à {priceTo} pour le 3/4 arrière.',
    intro: 'La D115 quitte la vallée du Cher vers le nord-ouest et traverse la forêt d’Amboise ; on entre dans la ville par l’avenue Léonard-de-Vinci. Le pont du Maréchal-Leclerc franchit la Loire, puis la route d’Amboise suit la rive droite vers l’ouest jusqu’à Vouvray.',
    about: {
      title: 'Du Cher à la Loire, par Amboise',
      text: ['Montrichard Val de Cher, au pied de son donjon, est en Loir-et-Cher ; l’atelier, en Indre-et-Loire. Aller, deux heures de pose, retour : comptez environ {roundTrip} de route en tout, et la voiture repart le jour même.'],
    },
    faq: [
      ['Y a-t-il un atelier SOLAR CAR 37 dans la vallée du Cher ?', 'Non : l’atelier unique est à Vouvray, 395 rue des Entrepreneurs. Depuis Montrichard, la route passe par Amboise : {km} km, environ {time}.'],
      ['Peut-on déplacer le rendez-vous en cas d’empêchement ?', 'Oui : prévenez {move} h avant et le rendez-vous est déplacé.'],
    ],
  },
  {
    slug: 'onzain',
    town: 'Onzain',
    lead: 'L’atelier SOLAR CAR 37 n’est pas à Onzain : il est à Vouvray, à {km} km en aval, environ {time} par la levée de la Loire. Même rive, pas de pont, pas d’autoroute. Vitres teintées dès {priceFrom}, film garanti à vie.',
    intro: 'L’avenue de la République et l’avenue du Général-de-Gaulle descendent vers la Loire, où l’on prend la D952 vers l’ouest. La route suit la levée, passe en face d’Amboise, puis continue par la route d’Amboise et la Frillière jusqu’à Vouvray ; la route de Monnaie monte alors à l’atelier.',
    about: {
      title: 'En face de Chaumont, sur la route de Tours',
      text: ['Onzain, aujourd’hui Veuzain-sur-Loire, regarde le château de Chaumont de l’autre côté du fleuve. La D952 est l’ancienne grande route de Blois à Tours : {km} km presque entièrement au bord de l’eau, sans changer de rive.'],
    },
    faq: [
      ['Vaut-il mieux prendre l’A10 depuis Onzain ?', 'Le trajet le plus direct reste la D952, sur la rive droite : {km} km, environ {time}, sans péage.'],
      ['Y a-t-il un atelier SOLAR CAR 37 en Loir-et-Cher ?', 'Non : l’atelier unique est à Vouvray, en Indre-et-Loire. Les prix sont les mêmes d’où que vous veniez.'],
    ],
  },
  {
    slug: 'azay-le-rideau',
    town: 'Azay-le-Rideau',
    lead: 'D’Azay-le-Rideau, l’atelier SOLAR CAR 37 est à {km} km, environ {time} : la route de Tours, l’A85 puis l’A10, et l’on sort au bord de la Loire, à quelques minutes de Vouvray. Prix affichés, dès {priceFrom}.',
    intro: 'La route de Tours (D751) quitte Azay vers le nord-est et rejoint l’A85. Une dizaine de kilomètres plus loin, on passe sur l’A10, qui traverse l’agglomération tourangelle, le Cher et la Loire. On la quitte sur la rive droite : le quai de la Loire mène à Vouvray, la route de Monnaie à l’atelier.',
    about: {
      title: 'L’A85, puis l’A10',
      text: ['Entre Azay-le-Rideau, son château sur l’Indre, et Vouvray, sur son coteau, plus de vingt kilomètres se font sur autoroute. Le film posé à l’atelier est sans métal : il ne gêne ni le badge de télépéage, ni le GPS.'],
    },
    faq: [['Combien de temps faut-il depuis Azay-le-Rideau ?', 'Environ {time} sans bouchons pour {km} km, dont une bonne moitié sur autoroute. Avec deux heures de pose, comptez une demi-journée.']],
  },
  {
    slug: 'montoire-sur-le-loir',
    withIncluded: true,
    town: 'Montoire-sur-le-Loir',
    lead: 'L’atelier SOLAR CAR 37 n’est pas à Montoire-sur-le-Loir : il est à Vouvray, près de Tours, à {km} km au sud, environ {time} par Château-Renault. Vous connaissez le prix avant de partir : {priceFrom} à {priceTo} pour le 3/4 arrière, film et pose compris.',
    intro: 'La D9 quitte la vallée du Loir vers le sud, par Saint-Arnoult et Authon, jusqu’à Château-Renault. On y prend la D910, l’ancienne route de Paris à Tours, jusqu’à Monnaie ; la rue Rabelais puis la route de Monnaie descendent alors plein sud vers la zone d’activités de l’Étang Vignon.',
    about: {
      title: 'Du Loir à la Loire, sans autoroute',
      text: ['Le trajet se fait entièrement par les départementales, sans péage, et ne traverse qu’une ville, Château-Renault. Aller, pose de deux heures, retour : environ {roundTrip} de route, et la voiture repart le jour même.'],
    },
    faq: [
      ['Faut-il passer par Tours en venant de Montoire-sur-le-Loir ?', 'Non : on arrive par le nord, par Monnaie, sans entrer dans l’agglomération ni passer la Loire. {km} km, environ {time}.'],
      ['Y a-t-il un atelier SOLAR CAR 37 dans le Vendômois ?', 'Non : l’atelier unique est à Vouvray (Indre-et-Loire), 395 rue des Entrepreneurs. Cette page donne le trajet et les prix à ceux qui font la route.'],
    ],
  },
  {
    slug: 'vendome',
    withIncluded: true,
    town: 'Vendôme',
    title: 'Vitres teintées Vendôme : à {time} par la N10 | SOLAR CAR 37',
    h1: 'Vitres teintées Vendôme : l’atelier est à {time} par la N10',
    lead: 'L’atelier SOLAR CAR 37 n’est pas à Vendôme : il est à Vouvray, près de Tours, à {km} km, environ {time} par la N10 et Château-Renault. Si vous faites la route, c’est pour un film nano-céramique garanti à vie, des prix affichés et un créneau réservé pour votre seule voiture.',
    intro: 'On quitte Vendôme par le faubourg Saint-Lubin et la route de Tours, puis la N10 file vers le sud-ouest sur une vingtaine de kilomètres. En Indre-et-Loire, elle prend le nom de D910, passe Château-Renault et mène à Monnaie ; la rue Rabelais et la route de Monnaie descendent ensuite vers la zone de l’Étang Vignon, au nord de Vouvray.',
    about: {
      title: 'Une seule route, de Vendôme à Monnaie',
      text: [
        'Le trajet tient en une ligne : la grande route de Paris à Tours, sans autoroute ni péage, puis la route de Monnaie. On arrive à l’atelier par le nord, sans entrer dans Tours.',
        'Comptez environ {roundTrip} de route aller-retour et deux heures de pose : en partant pour le créneau de {firstStart}, vous êtes rentré avant midi.',
      ],
    },
    faq: [
      ['Faut-il passer par Tours pour venir de Vendôme ?', 'Non : on quitte la D910 à Monnaie, au nord de Tours, et la route de Monnaie mène directement à l’atelier. {km} km, environ {time}.'],
      ['Y a-t-il un atelier SOLAR CAR 37 à Vendôme ?', 'Non : l’atelier unique est à Vouvray (Indre-et-Loire), 395 rue des Entrepreneurs. Les prix sont ceux de la grille, sans supplément de distance.'],
    ],
  },
  {
    slug: 'sainte-maure-de-touraine',
    town: 'Sainte-Maure-de-Touraine',
    lead: 'L’atelier SOLAR CAR 37 est à Vouvray, pas à Sainte-Maure-de-Touraine : {km} km plus au nord, mais {time} seulement, car l’A10 fait presque tout le chemin. Vitres teintées dès {priceFrom}, film nano-céramique garanti à vie.',
    intro: 'La rue de Chinon mène à l’échangeur de l’A10. L’autoroute remonte vers le nord, traverse l’agglomération tourangelle, passe le Cher puis la Loire ; on la quitte aussitôt après, pour le boulevard Abel-Gance et le quai de la Loire, qui longe le fleuve jusqu’à Vouvray.',
    about: {
      title: 'Du plateau de Sainte-Maure au coteau de Vouvray',
      text: ['La ville du fromage de chèvre est au sud de la Touraine, Vouvray au nord-est de Tours : l’autoroute relie les deux en une demi-heure environ. Si vos vitres avant sont teintées ce jour-là, ne les descendez pas au péage du retour : le film doit sécher quelques jours.'],
    },
    faq: [['Peut-on passer au télépéage avec des vitres teintées ?', 'Oui : le film posé à l’atelier est sans métal, il ne gêne ni le badge de télépéage, ni le GPS, ni le téléphone.']],
  },
  {
    slug: 'chateau-du-loir',
    withIncluded: true,
    town: 'Château-du-Loir',
    lead: 'L’atelier SOLAR CAR 37 n’est pas à Château-du-Loir : il est à Vouvray, près de Tours, à {km} km, environ {time} par l’A28. Les prix sont affichés avant de partir, le film nano-céramique est garanti à vie, et le créneau se réserve en ligne.',
    intro: 'On rejoint l’A28 à quelques kilomètres de la ville et on la suit vers le sud sur une quarantaine de kilomètres, jusqu’à sa jonction avec l’A10. On quitte l’autoroute presque aussitôt, au nord de Tours : la route de Vernou, la rue de la Roche-Deniau et la route de Villesetier traversent le plateau jusqu’à la route de Monnaie et la zone de l’Étang Vignon.',
    about: {
      title: 'De la vallée du Loir au plateau de Vouvray',
      text: ['Château-du-Loir, aujourd’hui Montval-sur-Loir, est en Sarthe, à la limite de la Touraine. L’autoroute met Vouvray à {time} : avec deux heures de pose, vous êtes de retour avant midi si vous prenez le créneau de {firstStart}.'],
    },
    faq: [
      ['Faut-il traverser Tours en venant de Château-du-Loir ?', 'Non : on sort de l’autoroute au nord de Tours et l’on rejoint Vouvray par le plateau, sans passer la Loire. {km} km, environ {time}.'],
      ['Y a-t-il un atelier SOLAR CAR 37 en Sarthe ?', 'Non : l’atelier unique est à Vouvray (Indre-et-Loire). Les prix sont ceux de la grille, sans supplément de distance.'],
    ],
  },
  {
    slug: 'chinon',
    withIncluded: true,
    town: 'Chinon',
    lead: 'L’atelier SOLAR CAR 37 n’est pas à Chinon : il est à Vouvray, de l’autre côté de Tours, à {km} km, environ {time}. Si vous faites la route, c’est pour un film nano-céramique garanti à vie, posé sur rendez-vous, à un prix connu d’avance : {priceFrom} à {priceTo} pour le 3/4 arrière.',
    intro: 'Par le quai Charles-VII et l’avenue François-Mitterrand, on prend la route de Tours (D751), qui traverse la forêt de Chinon jusqu’à Azay-le-Rideau. Elle rejoint ensuite l’A85, puis l’A10, qui passe le Cher et la Loire ; sur la rive droite, le quai de la Loire mène à Vouvray.',
    about: {
      title: 'De la Vienne à la Loire',
      text: ['Chinon, sa forteresse et ses vignes sont à l’ouest de la Touraine ; Vouvray et les siennes, à l’est. Comptez environ {roundTrip} de route aller-retour et deux heures de pose : une demi-journée, et la voiture repart le jour même.'],
    },
    faq: [
      ['Pourquoi venir de Chinon jusqu’à Vouvray ?', 'Parce que le film est garanti à vie, que le prix est connu avant de partir et que le créneau vous est réservé. Si un atelier plus proche vous convient, c’est très bien aussi : cette page vous donne simplement de quoi comparer.'],
      ['Y a-t-il un atelier SOLAR CAR 37 dans le Chinonais ?', 'Non : l’atelier unique est à Vouvray, 395 rue des Entrepreneurs, à {time} de Chinon.'],
    ],
  },
  {
    slug: 'descartes',
    withIncluded: true,
    town: 'Descartes',
    lead: 'L’atelier SOLAR CAR 37 n’est pas à Descartes : il est à Vouvray, au nord-est de Tours, à {km} km, environ {time} par Sainte-Maure et l’A10. Prix affichés avant de partir, film nano-céramique garanti à vie, créneau réservé en ligne.',
    intro: 'On quitte la ville vers le nord par la route de La Celle-Saint-Avant, puis par Draché, jusqu’à l’échangeur de l’A10 à Sainte-Maure-de-Touraine. L’autoroute traverse l’agglomération tourangelle, passe le Cher et la Loire, et l’on en sort sur la rive droite, à quelques minutes de Vouvray.',
    about: {
      title: 'Depuis le sud de la Touraine',
      text: ['Descartes, la ville natale du philosophe, est aux confins de la Touraine et du Poitou ; Vouvray, de l’autre côté de Tours. Aller, deux heures de pose, retour : environ {roundTrip} de route, et la voiture repart le jour même. Les prix sont ceux de la grille, sans supplément de distance.'],
    },
    faq: [
      ['Que se passe-t-il si un défaut apparaît après la pose ?', 'Le film est garanti à vie, film et pose : il suffit de revenir à Vouvray. Les premiers jours, un léger voile ou de petites gouttelettes peuvent apparaître sous le film : c’est normal, ils disparaissent seuls.'],
      ['Y a-t-il un atelier SOLAR CAR 37 dans le sud de la Touraine ?', 'Non : l’atelier unique est à Vouvray, 395 rue des Entrepreneurs, à {time} de Descartes.'],
    ],
  },
  {
    slug: 'vineuil',
    withIncluded: true,
    town: 'Vineuil',
    lead: 'L’atelier SOLAR CAR 37 n’est ni à Vineuil ni à Blois : il est à Vouvray, près de Tours, à {km} km, environ {time} par l’A10. Le film nano-céramique y est garanti à vie, et vous connaissez le prix avant de prendre la route : dès {priceFrom}.',
    intro: 'La D956 franchit la Loire à Blois ; par l’avenue des Déportés et le boulevard des Cités-Unies, on gagne l’A10, direction Tours, pour une cinquantaine de kilomètres. On la quitte au nord de Tours, avant la Loire : le plateau se traverse par la route de Vernou et la route de Villesetier, jusqu’à la route de Monnaie.',
    about: {
      title: 'Par l’A10, comme depuis Blois',
      text: ['Depuis Vineuil, il faut d’abord traverser la Loire pour rejoindre l’autoroute ; ensuite, le trajet est celui des Blésois. Comptez environ {roundTrip} de route aller-retour et deux heures de pose : une demi-journée.'],
    },
    faq: [
      ['L’A10 est-elle à péage entre Blois et Tours ?', 'Oui. Le film posé à l’atelier est sans métal et ne gêne pas le badge de télépéage ; si vos vitres avant viennent d’être teintées, ne les descendez pas au péage du retour.'],
      ['Y a-t-il un atelier SOLAR CAR 37 près de Blois ?', 'Non : l’atelier unique est à Vouvray (Indre-et-Loire), 395 rue des Entrepreneurs, à {time} de Vineuil.'],
    ],
  },
  {
    slug: 'bourgueil',
    withIncluded: true,
    town: 'Bourgueil',
    lead: 'L’atelier SOLAR CAR 37 n’est pas à Bourgueil : il est à Vouvray, à l’est de Tours, à {km} km, environ {time} par l’A85. Vitres teintées de {priceFrom} à {priceTo} selon la voiture, film nano-céramique garanti à vie.',
    intro: 'L’avenue Jean-Causeret et l’avenue du Général-de-Gaulle mènent à l’A85, que l’on suit vers l’est sur plus de quarante kilomètres, jusqu’au sud de Tours. L’A10 prend le relais : elle traverse l’agglomération, passe le Cher et la Loire, et l’on en sort sur la rive droite, vers le quai de la Loire et Vouvray.',
    about: {
      title: 'D’une appellation à l’autre',
      text: ['Bourgueil et Vouvray sont deux vignobles de la même rive de la Loire, de part et d’autre de Tours. Par l’autoroute, {time} les séparent ; aller, pose de deux heures et retour tiennent dans une demi-journée.'],
    },
    faq: [
      ['Quel créneau choisir en venant de Bourgueil ?', 'Les poses commencent à {starts}, du lundi au vendredi. Avec {time} de route, chacun de ces créneaux permet de rentrer dans la journée.'],
      ['Y a-t-il un atelier SOLAR CAR 37 à Bourgueil ?', 'Non : l’atelier unique est à Vouvray, 395 rue des Entrepreneurs.'],
    ],
  },
  {
    slug: 'chatellerault',
    withIncluded: true,
    town: 'Châtellerault',
    h1: 'Vitres teintées Châtellerault : l’atelier est à {time} par l’A10',
    lead: 'Autant le dire d’emblée : l’atelier SOLAR CAR 37 n’est pas à Châtellerault. Il est à Vouvray, près de Tours, à {km} km par l’A10, environ {time} sans bouchons. Ce qui peut justifier la route : un film nano-céramique garanti à vie, des prix affichés et un créneau réservé en ligne.',
    intro: 'Depuis le boulevard Blossac, l’avenue Jean-Jaurès et l’avenue Louis-Ripault mènent à l’A10. L’autoroute file vers le nord sur plus de soixante kilomètres, passe Sainte-Maure-de-Touraine, traverse Tours, le Cher et la Loire ; on la quitte juste après le fleuve, et le quai de la Loire mène à Vouvray.',
    about: {
      title: 'Presque tout le trajet sur l’A10',
      text: ['Sur les {km} km, une douzaine seulement se font hors autoroute : la sortie de Châtellerault, puis le bord de Loire jusqu’à Vouvray. Comptez environ {roundTrip} aller-retour, plus deux heures de pose ; le créneau est réservé avec un acompte de {deposit} %, le poste vous attend.'],
    },
    faq: [
      ['Pourquoi faire la route de Châtellerault jusqu’à Vouvray ?', 'Pour un film garanti à vie, film et pose, un prix connu d’avance ({priceFrom} à {priceTo} pour le 3/4 arrière) et un rendez-vous pris en ligne. Comparez avec un atelier plus proche : l’important est de choisir en connaissance de cause.'],
      ['Y a-t-il un atelier SOLAR CAR 37 dans la Vienne ?', 'Non : l’atelier unique est à Vouvray (Indre-et-Loire), 395 rue des Entrepreneurs.'],
    ],
  },
  {
    slug: 'la-fleche',
    withIncluded: true,
    town: 'La Flèche',
    lead: 'L’atelier SOLAR CAR 37 n’est pas à La Flèche : il est à Vouvray, près de Tours, à {km} km, environ {time} par Le Lude, Château-la-Vallière et l’A28. Un trajet à faire en connaissance de cause : les prix sont affichés, le film est garanti à vie.',
    intro: 'La route du Lude descend vers le sud-est jusqu’au Lude, puis la route de Château-la-Vallière continue vers la Touraine. À Neuillé-Pont-Pierre, on prend l’A28 pour dix-sept kilomètres ; on quitte l’autoroute au nord de Tours, et le plateau se traverse par la route de Villesetier jusqu’à la route de Monnaie.',
    about: {
      title: 'Par la route du Lude',
      text: ['L’essentiel du trajet se fait sur route, à travers la campagne du Lude et de Château-la-Vallière : c’est ce qui explique les {time}. Comptez environ {roundTrip} aller-retour et deux heures de pose : une journée à organiser, ou une demi-journée en partant tôt.'],
    },
    faq: [
      ['Peut-on venir de La Flèche et repartir dans la demi-journée ?', 'Oui, en prenant le créneau de {firstStart} ou un créneau de milieu de journée : environ {roundTrip} de route aller-retour et deux heures de pose.'],
      ['Y a-t-il un atelier SOLAR CAR 37 à La Flèche ?', 'Non : l’atelier unique est à Vouvray (Indre-et-Loire), 395 rue des Entrepreneurs.'],
    ],
  },
  {
    slug: 'saumur',
    withIncluded: true,
    town: 'Saumur',
    title: 'Vitres teintées Saumur : à {time} par l’A85 | SOLAR CAR 37',
    h1: 'Vitres teintées Saumur : l’atelier est à {time} par l’A85',
    lead: 'L’atelier SOLAR CAR 37 n’est pas à Saumur : il est à Vouvray, près de Tours, à {km} km, environ {time} sans bouchons, presque tout par l’A85. Si vous faites la route, c’est pour un film nano-céramique garanti à vie, des prix affichés avant de partir et un créneau réservé pour votre seule voiture.',
    intro: 'L’avenue du Maréchal-Foch mène au pont du Cadre-Noir, qui franchit la Loire vers le nord ; la route de Vernantes rejoint ensuite l’A85. L’autoroute suit la vallée vers l’est sur une soixantaine de kilomètres, puis l’A10 traverse Tours, le Cher et la Loire. On en sort sur la rive droite : le quai de la Loire conduit à Vouvray.',
    about: {
      title: 'D’Anjou en Touraine, par le Val de Loire',
      text: [
        'De Saumur à Vouvray, on remonte la Loire d’Anjou en Touraine. Comptez environ {roundTrip} de route aller-retour et deux heures de pose : une demi-journée en partant pour le créneau de {firstStart}.',
        'Pendant ces deux heures, le film est mis en forme et posé vitre par vitre ; chaque vitre est inspectée à la lumière avant que vous repartiez.',
      ],
    },
    faq: [
      ['Pourquoi venir de Saumur jusqu’à Vouvray ?', 'Pour la garantie à vie sur le film et la pose, pour des prix connus avant de partir ({priceFrom} à {priceTo} pour le 3/4 arrière) et pour un rendez-vous pris en ligne. Si un atelier plus proche vous convient, comparez : cette page vous en donne les éléments.'],
      ['Y a-t-il un atelier SOLAR CAR 37 à Saumur ?', 'Non : l’atelier unique est à Vouvray (Indre-et-Loire), 395 rue des Entrepreneurs, à {time} de Saumur.'],
    ],
  },
  {
    slug: 'le-mans',
    withIncluded: true,
    town: 'Le Mans',
    title: 'Vitres teintées Le Mans : à {time} par l’A28 | SOLAR CAR 37',
    kicker: 'Le Mans · {km} km · {time} par l’A28',
    h1: 'Vitres teintées Le Mans : à {time} par l’A28, un film garanti à vie',
    lead: 'Disons-le tout de suite : l’atelier SOLAR CAR 37 n’est pas au Mans. Il est à Vouvray, près de Tours, à {km} km par l’A28, environ {time} sans bouchons. Certains font la route pour des raisons précises : un film nano-céramique garanti à vie, des prix affichés avant de partir et un créneau réservé en ligne.',
    intro: 'On quitte Le Mans par l’est : l’avenue Bollée, puis la route de Paris, jusqu’à l’A28. L’autoroute descend vers le sud sur près de quatre-vingts kilomètres et rejoint l’A10 au nord de Tours. On sort presque aussitôt, avant la Loire : la route de Vernou, la rue de la Roche-Deniau et la route de Villesetier mènent à la route de Monnaie, puis à la zone de l’Étang Vignon.',
    about: {
      title: 'Une heure d’A28, deux heures de pose',
      text: [
        'Comptez environ {roundTrip} de route aller-retour, plus deux heures de pose : une demi-journée bien remplie. Le créneau est réservé avec un acompte de {deposit} %, et l’on peut le déplacer en prévenant {move} h avant.',
        'L’A28 est à péage : le film, sans métal, ne gêne pas le badge. Si vos vitres avant sont teintées ce jour-là, gardez-les fermées au retour, le temps que le film sèche.',
      ],
    },
    faq: [
      ['Pourquoi faire la route du Mans jusqu’à Vouvray ?', 'Pour un film nano-céramique garanti à vie, film et pose, un prix connu avant de partir ({priceFrom} à {priceTo} pour le 3/4 arrière) et un rendez-vous réservé pour votre seule voiture. Un atelier plus proche peut très bien faire l’affaire : comparez, puis décidez.'],
      ['Y a-t-il un atelier SOLAR CAR 37 au Mans ?', 'Non : l’atelier unique est à Vouvray (Indre-et-Loire), 395 rue des Entrepreneurs. Cette page s’adresse aux conducteurs manceaux prêts à faire {time} de route.'],
    ],
  },
  {
    slug: 'romorantin-lanthenay',
    withIncluded: true,
    town: 'Romorantin-Lanthenay',
    lead: 'L’atelier SOLAR CAR 37 n’est pas à Romorantin-Lanthenay : il est à Vouvray, près de Tours, à {km} km, environ {time} par l’A85. Avant de prendre la route, vous connaissez le prix : {priceFrom} à {priceTo} pour le 3/4 arrière, film nano-céramique garanti à vie et pose compris.',
    intro: 'L’avenue de Villefranche et l’avenue Pierre-Mendès-France mènent à l’A85, que l’on suit vers l’ouest sur près de soixante-quinze kilomètres, le long de la vallée du Cher. Au sud de Tours, on rejoint l’A10, qui traverse l’agglomération et passe le Cher puis la Loire ; le quai de la Loire mène ensuite à Vouvray.',
    about: {
      title: 'De la Sologne aux coteaux de la Loire',
      text: ['Entre la capitale de la Sologne et Vouvray, il y a toute la vallée du Cher. Comptez environ {roundTrip} de route aller-retour et deux heures de pose. Les prix sont ceux de la grille, sans supplément de distance.'],
    },
    faq: [
      ['Peut-on faire l’aller-retour depuis Romorantin dans la journée ?', 'Oui : environ {roundTrip} de route en tout et deux heures de pose. La voiture repart le jour même ; seule consigne, ne pas descendre les vitres pendant quelques jours.'],
      ['Y a-t-il un atelier SOLAR CAR 37 en Sologne ?', 'Non : l’atelier unique est à Vouvray (Indre-et-Loire), 395 rue des Entrepreneurs.'],
    ],
  },
  {
    slug: 'poitiers',
    withIncluded: true,
    town: 'Poitiers',
    title: 'Vitres teintées Poitiers : à {time} par l’A10 | SOLAR CAR 37',
    h1: 'Vitres teintées Poitiers : l’atelier est à {time} par l’A10',
    lead: 'L’atelier SOLAR CAR 37 n’est pas à Poitiers : il est à Vouvray, près de Tours, à {km} km au nord, environ {time} sans bouchons par l’A10. Cette page donne le trajet et les prix à ceux qui envisagent la route pour un film nano-céramique garanti à vie.',
    intro: 'Le boulevard Chasseigne et l’avenue de Paris conduisent à l’A10, au nord de la ville. L’autoroute file vers Tours sur près de cent kilomètres, par Châtellerault et Sainte-Maure-de-Touraine ; elle traverse l’agglomération tourangelle, le Cher et la Loire. On la quitte juste après le fleuve, pour le quai de la Loire et Vouvray.',
    about: {
      title: 'Cent kilomètres d’A10, puis la Loire',
      text: [
        'Comptez environ {roundTrip} de route aller-retour et deux heures de pose : une journée à organiser, ou une grosse demi-journée en partant pour le créneau de {firstStart}. Le créneau se réserve de {notice} h à six mois à l’avance : à votre arrivée, le poste est prêt pour votre voiture.',
        'Au retour, si vos vitres avant viennent d’être teintées, gardez-les fermées au péage : le film sèche pendant quelques jours.',
      ],
    },
    faq: [
      ['Pourquoi venir de Poitiers jusqu’à Vouvray ?', 'Pour la garantie à vie, film et pose, des prix connus avant de partir et un créneau réservé en ligne. Si un atelier poitevin vous convient, tant mieux : comparez les films, les garanties et les prix, puis choisissez.'],
      ['Y a-t-il un atelier SOLAR CAR 37 à Poitiers ?', 'Non : l’atelier unique est à Vouvray (Indre-et-Loire), 395 rue des Entrepreneurs.'],
    ],
  },
  {
    slug: 'orleans',
    withIncluded: true,
    town: 'Orléans',
    title: 'Vitres teintées Orléans : à {time} par l’A10 | SOLAR CAR 37',
    kicker: 'Orléans · {km} km · {time} par l’A10',
    h1: 'Vitres teintées Orléans : à {time} par l’A10, un film garanti à vie',
    lead: 'Pas de malentendu : l’atelier SOLAR CAR 37 n’est pas à Orléans. Il est à Vouvray, près de Tours, à {km} km par l’A10, environ {time} sans bouchons. Si vous envisagez la route, voici le trajet, les prix et ce qui est compris.',
    intro: 'Depuis les boulevards, la rue du Faubourg-Saint-Jean mène vers l’ouest jusqu’à l’A10. L’autoroute file vers le sud-ouest sur une centaine de kilomètres, passe au nord de Blois, et l’on en sort au nord de Tours, avant la Loire. La route de Vernou, la rue de la Roche-Deniau et la route de Villesetier traversent alors le plateau jusqu’à la route de Monnaie.',
    about: {
      title: 'Cent kilomètres d’autoroute : ce qu’il faut prévoir',
      text: [
        'Comptez environ {roundTrip} de route aller-retour, plus deux heures de pose. Les poses commencent à {starts} : un créneau de milieu de journée évite de partir à l’aube.',
        'L’A10 est à péage sur ce trajet. Les prix de l’atelier, eux, sont ceux de la grille, sans supplément de distance ; l’acompte de {deposit} % versé en ligne bloque le créneau.',
      ],
    },
    faq: [
      ['Pourquoi faire la route d’Orléans jusqu’à Vouvray ?', 'Pour un film nano-céramique garanti à vie (film et pose), des prix affichés ({priceFrom} à {priceTo} pour le 3/4 arrière) et un rendez-vous réservé en ligne. C’est une vraie distance : comparez d’abord avec les ateliers de l’Orléanais.'],
      ['Y a-t-il un atelier SOLAR CAR 37 à Orléans ?', 'Non : l’atelier unique est à Vouvray (Indre-et-Loire), 395 rue des Entrepreneurs. Cette page s’adresse aux conducteurs orléanais prêts à faire {time} de route.'],
    ],
  },
];
