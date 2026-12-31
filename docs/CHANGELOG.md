# Journal des changements

## 31 décembre 2026 — Site : le geste du métier sur chaque page (en préparation, pas en ligne)

- **Le principe** : l'écran devient la matière de l'atelier. Un passage du doigt ou de la souris, ou la page qui défile, et une vitre s'assombrit, un film se soulève, un phare redevient clair, un ciel s'allume. Le prix est à côté, une vraie photo suit. Ce qui est dessiné porte le mot « Simulation ». Sans carte graphique, sur un appareil lent, avec « réduire les animations » ou sans JavaScript, une image fixe prend la place du dessin et tout reste lisible. Chaque scène s'éteint avec un mot (`on: false`).
- **Accueil** : après le film, six bandes, une par prestation, avec leur prix. La voiture de la bande ouverte sort de son cadre. Ensuite, une voiture dans le noir : le pouce polit son capot. Puis le vrai phare du Volvo XC90, trois vraies voitures, et pour finir le plafond de l'atelier allumé autour du numéro de téléphone.
- **Vitres teintées** : la page s'ouvre sur six verres, de 70 à 5 %. On glisse, les vitres arrière changent de teinte, de jour sous le plafond de l'atelier, puis de nuit vues de la banquette. Les vitres avant restent claires, la règle des 70 % est écrite dessous. « Votre prix » montre les dix catégories d'un coup d'œil.
- **Nouvelle page « Simulateur de vitres teintées »** (`/simulateur-vitres-teintees/`) : de nuit, de jour, ou sur la photo de sa propre voiture. Vitres déjà foncées d'usine, loi teinte par teinte, huit réponses courtes. Gratuite, sans compte.
- **« Essayez sur votre voiture. »** : le visiteur prend ou choisit une photo, entoure une vitre arrière du doigt, et la teinte se pose dessus. L'image part avec sa demande de devis, ou reste sur son téléphone. Aucune teinte n'est montrée sur une vitre avant ni sur un pare-brise. En plein jour, la caméra peut aussi servir de vitre teintée. La photo reste sur l'appareil tant que le devis n'est pas envoyé.
- **Votre voiture, dite une seule fois** : « Golf » ou « 3008 », et ses prix s'affichent partout, jusque dans la réservation, le devis et le message WhatsApp. 475 modèles, dont 16 sur devis, et un tableau « Dans quelle catégorie entre votre voiture ? » lisible par Google. Gardée 90 jours dans le navigateur, « L'oublier » l'efface. L'outil de l'atelier lit la même liste.
- **Covering** : un panneau noir laqué, un film que la main soulève, la laque intacte dessous. Cinq films, ceux que l'atelier a posés, chacun avec sa vraie voiture.
- **Detailing** : les quatre forfaits en quatre reflets, des rayures aux gouttes d'eau, avec leurs prix.
- **Phares** : « Rallumez la route. » Les deux vraies photos du Volvo XC90, recalées l'une sur l'autre. Seule la route est dessinée, et la légende le dit.
- **Ciel étoilé** : le toit de l'Audi S1, chaque étoile à sa place exacte, relevée sur la photo. « Le vôtre » : nombre d'étoiles et couleur, repris dans le devis. Le configurateur 3D est gardé, replié dessous.
- **Guides** : la question, la réponse en une ligne et une vraie photo dès le premier écran.
- **Vraies photos en tête** : la façade de l'atelier à côté de l'adresse, une voiture teintée en haut de chaque page de commune. Sur dix pages, « Venir de Tours » et le bloc d'adresse ne font plus qu'un.
- **D'une page à l'autre** : la photo touchée grandit jusqu'à devenir l'en-tête de sa page, puis revient dans sa carte au retour (accueil, réalisations, guides). On ne voit jamais deux fois la voiture pendant le trajet.
- **Sur téléphone** : Appeler, WhatsApp, Devis et Prendre RDV en bas de tous les écrans, un seul bouton doré à la fois, un menu plein écran avec les prix. Les pages avec une scène ont un en-tête court : titre, prix, durée, avis.
- **Sur ordinateur** : le numéro, WhatsApp, « Devis » et « Prendre RDV » sont dans l'en-tête de toutes les pages. Le bouton doré est « Devis » sur les prestations faites sur devis (detailing, covering, déchromage, ciel étoilé, phares), et pour une voiture elle-même sur devis.
- **Fond noir** : la fumée, les traits de lumière et les lignes en perspective derrière les textes sont partis. Quand personne ne touche la page, plus rien ne bouge et le téléphone ne calcule presque plus rien, sauf en haut des pages pendant les looks de saison. La neige et les confettis ne tombent plus que là.
- **Fin des pages de prestations** : les marques, la carte cadeau et Premium tiennent sur une ligne, avec leurs liens. Les logos des marques sont sur la page de l'atelier. Les avis Google se font glisser au doigt et ne défilent plus seuls.
- **Bandeau des cookies** : il arrive une fois le premier écran passé, pour ne plus couvrir le titre, le prix et les boutons. Les deux réponses ont le même poids. Rien n'est chargé avant « Accepter », comme avant.
- **Clavier** : le menu du téléphone s'ouvre au clavier, et même sans JavaScript. Les listes à faire glisser se déplacent avec les flèches.
- **Vitesse** : chaque page n'emporte que ses propres styles (57 à 131 Ko, contre 287 pour tout le site), les lignes ne bougent plus quand les polices arrivent, et le film d'accueil s'arrête de télécharger quand on l'a dépassé (9 Mo au lieu de 25). Sur téléphone, la photo d'en-tête arrive avant les scripts : 1,3 s au lieu de 2,4 s sur une ligne lente pour le guide de la loi.
- **Safari** : les 82 pages, les scènes, la réservation et l'essai sur photo passés sous son moteur (WebKit). Le grand prix des en-têtes y perdait sa police, corrigé. Reste à essayer sur un vrai iPhone.
- **Assistants des navigateurs** : les prix, les créneaux libres et le formulaire de devis leur sont proposés comme outils. Ils ne réservent rien et n'envoient rien à la place du visiteur. Quand le modèle n'est pas sûr (« Peugeot »), l'outil le demande au lieu de deviner un prix.
- **Serveur de réservation à mettre en ligne avant le site, ou en même temps** : il reçoit les nouveaux noms de statistiques et la liste des voitures. Une demande « hors pare-brise » n'ajoute plus de film de pare-brise au devis préparé.
- Technique : mode d'emploi dans `docs/SCENES.md`. Textes : `content/scenes/`, `content/simulateur.js`, `content/voitures.js`, `content/guides-cles.js`. Dessins : `src/js/scenes/`, `src/templates/scenes/`, `src/styles/scenes/`. Construction : `scripts/styles.mjs` (styles par page), `scripts/polices-attente.py`, `scripts/scenes-fixes.mjs`.

## 31 décembre 2026 — Site : relecture complète avant la mise en ligne (prêt, en attente de l'accord de l'atelier)

- **Bouton doré** : après un réglage dans un simulateur, le bouton doré de l'en-tête et de la barre du téléphone ouvre la réservation ou le devis avec ce choix déjà rempli. Sur un guide ou une réalisation, il mène à la prestation dont parle la page.
- **Acompte et droit de rétractation** : le délai de 14 jours est dit au même endroit que l'acompte, sur la page de réservation, dans la case à cocher, les conditions, la carte cadeau et l'e-mail de confirmation.
- **Feux teintés** : « non conformes sur la voie publique, décharge à signer », avant de payer et avec les mots du papier signé à l'atelier. Le site disait « peuvent ne plus être conformes, surtout à l'avant ».
- **Vitres avant** : la loi demande 70 % vitre et film compris. Le site le dit à la réservation, et que la mesure sur la voiture décide.
- **Certificat de teinte** (serveur de réservation) : sans mesure à l'avant, il porte « Conformité non mesurée » et plus « Conforme ».
- **Garantie du film** : les mots du certificat partout (à vie, film et pose, tant que la voiture est à vous).
- **Politique de confidentialité** : les prestataires techniques sont cités avec l'atelier.
- **Formulaires** : ce qui manque est écrit sous le champ (réservation, carte cadeau, Premium, contact). Quand un créneau vient d'être pris, le calendrier rouvre ce jour-là avec les heures qui restent.
- **Connexion coupée** : si un fichier de la page n'arrive pas, elle le dit et donne le téléphone. Le film de l'accueil reprend tout seul. Rien de ce que le visiteur a tapé ne passe dans l'adresse de la page.
- **Réservation sur téléphone** : les heures du jour choisi s'affichent au-dessus de la barre, elles passaient dessous.
- **Devis sans scripts** (serveur de réservation) : quand les scripts du site n'arrivent pas, le navigateur envoie le formulaire tout seul. Le serveur le refusait depuis sa version courte, faute de marque et de modèle séparés. Il lit maintenant la voiture sur une ligne et la demande part.
- **Photos d'en-tête sur ordinateur** : une photo prise en hauteur reste sur la moitié droite, nette, au lieu d'être étirée sur tout l'écran.
- **Titres, dates, heures** : un nom de voiture ou de commune, « 13 h à 17 h » et « à 17 min » ne se coupent plus en bout de ligne. « 1er janvier » au lieu de « 1 janvier », aussi dans les e-mails.
- **Lecture et accès** : zones à toucher plus grandes, listes qui glissent accessibles au clavier, thèmes contrastés de Windows, pages lisibles une fois imprimées, éclat doré au toucher d'un lien.
- **Guide du film nano-céramique** : le tableau ne porte plus les références du fabricant.
- **Après Noël** : le code NOEL, terminé le 25 décembre, ne sert plus d'exemple dans les champs « code promo ». La page de la carte cadeau ne parle plus du sapin.
- **Mentions légales** : la ligne « Médiateur de la consommation à compléter » ne s'affiche plus. Elle reviendra avec le nom, une fois le médiateur choisi (`legalPage.mediator`, `content/site.js`).
- **Nuancier du covering** : sur téléphone, la phrase au-dessus du tableau des 29 références reste dans l'écran.
- **Feux teintés, la même règle partout** : la page des feux, la page Tarifs, les deux guides et les deux réalisations disent comme la réservation : un feu teinté n'est pas conforme sur la voie publique, à l'avant comme à l'arrière, et une décharge se signe avant la pose.
- **Ce que Google lit** : la description de la page Feux teintés annonçait le PPF à 120 €. Ce prix est celui du film fumé, le PPF est sur devis. Les prix des vitres transmis à Google vont de 100 à 420 €, la lunette entière de la Tesla Model 3 comprise.
- **Défilement rapide** : un bloc ne se cache plus que juste avant d'arriver à l'écran. Quand on lançait la page d'un coup de pouce, l'écran restait vide un tiers à la moitié du temps, il ne l'est plus. Les robots qui lisent sans faire défiler voient tous les textes.
- **Film de l'accueil sur téléphone** : la vitre avant paraissait noire pendant que le texte rappelle les 70 % de la loi. Elle est claire, on voit le volant au travers, et la petite vitre arrière reste foncée.
- **Prix fixes** : les pages des réalisations n'écrivent plus « selon le véhicule » à côté d'un prix qui ne change pas (phares, feux).
- **Assistants IA** : `llms.txt`, le résumé du site pour ChatGPT et les autres, porte une partie « Ce que dit la loi en France » (vitres, feux, amende).
- **Assistants des navigateurs** : l'outil des prix et celui des créneaux donnent la règle avec le prix (70 % à l'avant, feux teintés non conformes).
- Technique : `src/js/or.js` et `src/js/champs.js` (nouveaux), `src/js/{main,booking,film,gift,premium,quote-accept,card3d}.js`, `src/templates/pages.js` (`lostNote`, `heroClass`, `reservationPage`), `src/styles/main.css`, `scripts/lib/espaces.mjs` (`keepWhole`, `spacing`), `booking/{rdv-docs,mail,cheque,pro-sheet,atelier,worker}.js`. Tests du serveur : 303 dans la version prête, 304 dans la nouvelle. Contrôles : 78 pages à sept tailles d'écran, 81 sous le moteur de Safari.

## 30 décembre 2026 — Site : photos en relief, plein écran, passage d'une page à l'autre (en préparation, pas en ligne)

- **Photos en relief** : sur toutes les vraies photos, la voiture se détache du décor quand la page défile, quand la souris bouge ou quand le téléphone s'incline. La photo n'est jamais modifiée : au repos, vue de face, c'est exactement elle. Sans carte graphique, avec « réduire les animations » ou l'économie de données, elle reste à plat.
- **Plein écran** : une touche sur une photo l'ouvre aussi grande que l'écran, puis on glisse d'une voiture à l'autre (36 photos). « Un devis pour ma voiture » et « Voir ce travail » restent sous le pouce. Retour, Échap et la croix referment.
- **D'une page à l'autre** : la photo de la carte touchée grandit et devient l'en-tête de la page suivante.
- Une photo où un visage dépasse du toit (Classe A) n'est pas proposée en grand (`large: false`, `content/realisations.js`). L'avant/après du phare reste à plat.
- **Corrigé** : la voiture 3D de secours (affichée quand un modèle ne se charge pas) n'avait plus de carrosserie.
- Technique : `scripts/relief.py` prépare un petit fichier par photo (`public/img/relief/`, 10 Ko environ), `src/js/relief.js` (moteur), `src/js/galerie.js` (plein écran), `scripts/render.mjs` (liste des photos). Mode d'emploi : `docs/PHOTOS-EN-RELIEF.md`.

## 30 décembre 2026 — Site : dix défauts corrigés avant la mise en ligne

- **Film pare-brise « Teinté 50 % » à la réservation** : il se choisissait sans aucun avertissement. La loi s'affiche maintenant sous le choix (non autorisé sur la voie publique, amende de 135 €, retrait de 3 points), avec un lien vers la règle, et une ligne le rappelle dans le récapitulatif. Les films « Athermique 70 % » et « Irisé » ont aussi leur note. L'option reste proposée : à l'atelier de décider.
- **Réservation sans prestation choisie** : plus de phrase à trous (« Le reste, , se règle à l'atelier ») ni de tirets à la place des montants.
- **Film de l'accueil** : le chapitre du detailing annonçait un simulateur qui n'existe pas. Il annonce ses forfaits, dès 190 €.
- **Boutons dorés** : « Tout sur le déchromage » (page Covering) et « Prendre RDV » (menu de la page Réservation) avaient un texte clair, difficile à lire. Tous les boutons dorés ont maintenant un contraste d'au moins 4,5, mesuré page par page, sauf l'habillage de Noël, qui s'arrête le 31 décembre.
- **Clio, 208, Audi A3** : « Petite citadine, citadine » sur la page Tarifs, les mêmes mots qu'à la réservation. Aucun prix ne change.
- **Distance de Tours** : 13 km partout, on lisait aussi 13,1 et 13,2 km. Les autres communes gardent la leur au dixième.
- **Réalisations** : seule, une réalisation occupe toute la ligne, la photo à gauche et le texte à droite. À deux, elles se la partagent. La grille de trois colonnes laissait un trou. Rien ne change sur téléphone.
- **Avis Google et Instagram** : quand l'un ou l'autre ne répond pas, il reste une phrase et le lien, plus de grand titre au-dessus d'un vide.
- **Tirets longs** : remplacés dans les 72 textes où un visiteur en voyait encore (pied de page, film, simulateurs, page d'un devis, appli clients). Les libellés enregistrés par la réservation gardent le leur, le site le remplace à l'affichage.
- **Titres** : un mot composé n'est plus coupé en bout de ligne (« efface- / t-il », « rendez- / vous »). Exception : les mots trop longs pour un petit téléphone, surtout des noms de communes.
- **Page du pare-brise irisé** : une phrase annonçait un aperçu des couleurs en 3D, retiré du site le 9 décembre. Elle est enlevée.
- Technique : `content/regulation.js` (`roadStatus`, `glazingPenalty`), `content/from-tours.js` (`tours`), `content/tarifs.js`, `content/site.js` (`linkHint`), `src/templates/pages.js` (`reservationPage`, `worksList`, `reviewsBand`, `instagramBlock`), `src/js/booking.js`, `scripts/lib/espaces.mjs` (`keepWhole`), `src/styles/main.css`.

## 30 décembre 2026 — Site : tarifs réunis, devis court, pages allégées, vitesse, liens (prêt, en attente de l'accord de l'atelier)

- **Page « Tarifs »** : tous les prix de l'atelier au même endroit, dans le menu et le pied de page, avec trois exemples calculés comme la réservation. Les prix sont aussi sur les cartes de l'accueil.
- **Six prix de départ, donnés par l'atelier le 30 décembre** : detailing Essentiel 190 €, Éclat 390 €, Correction 590 €, Signature céramique 790 €, covering complet 2 800 €, déchromage 120 €, toujours écrits « à partir de » ou « dès ». Ils sont sur les pages, les cartes, « Tarifs », les guides, les communes, les réalisations, `llms.txt` et les données lues par Google. Restent sur devis : covering partiel, feux en PPF teinté, ciel étoilé d'un utilitaire, vitre seule, toit vitré.
- **Devis gratuit, réponse sous 48 h ouvrées** : dit sur les pages, le formulaire, la page de remerciement et l'e-mail de confirmation (ce dernier demande la mise à jour du serveur de réservation).
- **Photos d'iPhone** : depuis iOS 26.4, un iPhone envoie ses photos en HEIC, un format que beaucoup d'ordinateurs n'ouvrent pas. Le formulaire de devis les convertit en JPEG avant l'envoi.
- **Devis** : 6 réponses obligatoires au lieu de 10. La prestation d'abord, puis le véhicule, puis les coordonnées. Le message, les photos et le code sont facultatifs. La case d'accord devient une phrase d'information.
- **WhatsApp** : un bouton dans la barre du téléphone (à la place d'« Itinéraire ») et « Envoyer une photo » au milieu des pages de prestations. Un seul réglage remet « Itinéraire » (`whatsappBar`, `content/site.js`).
- **Pages de prestations** : prix et durée dès le premier écran, « En bref » (une réponse complète et les faits un par ligne), boutons au milieu de la page, longs textes repliés sur téléphone. Deux blocs qui répétaient la page ont été retirés (« Ce que vous y gagnez », et « Bon à savoir » sur les vitres et les phares).
- **Réservation sur téléphone** : les étapes d'abord, le récapitulatif avant le paiement, une barre avec le prix et l'étape suivante.
- **Accueil sur téléphone** : le nom en haut, la voiture dégagée, les boutons en bas.
- **Sur un PC portable** : le nom « SOLAR CAR 37 » de l'accueil n'est plus coupé par le menu (défaut déjà en ligne, écrans de moins de 800 px de haut), les boutons et les liens tiennent chacun sur une ligne. Sur les prestations, le prix et les boutons sont dans le premier écran.
- **Vitesse** : police du titre, photos d'ouverture et icônes allégées ; les animations s'arrêtent quand rien ne bouge à l'écran.
- **Référencement** : titre de l'accueil avec « près de Tours », grands titres du detailing et de la céramique avec les mots tapés, chaque page mène aux prestations, au traitement céramique, au pare-brise irisé, à la Tesla Model 3 et aux tarifs. Un plan du site temporaire aide Google à relire les 67 adresses fusionnées en décembre.
- **Guide de la loi** : relu sur Service-Public le 30 décembre, avec la réponse pour 2027.
- **Statistiques** : clics WhatsApp, formulaires commencés, créneaux choisis et paiements ouverts (demande une mise à jour du serveur de réservation).
- **Deux retouches** : la première lettre du bandeau d'offre n'est plus effacée sur un téléphone réglé sur « réduire les animations » ; la page du pare-brise irisé dit la règle sur les couleurs vues au travers.
- Technique : `content/tarifs.js`, `content/bref.js` (nouveaux), `src/templates/pages.js`, `src/js/main.js`, `src/js/booking.js`, `src/styles/main.css`, `content/redirects.js` (`mergedPages`), `scripts/render.mjs`, `booking/stats.js` (`CONTACTS`). Mesures et suite : docs/SEO-SUIVI.md (28 au 30 décembre).

## 30 décembre 2026 — Atelier : le code promo sur un prix convenu, et tous les codes sur un devis

- **« Juste un message », prix convenu et créneau en ligne** : un champ « Code promo, pro ou parrainage ». Le prix après remise et l'acompte s'affichent en direct, le client voit le code et la remise sur sa page. Même champ sur la carte « Réservation en ligne ».
- **Éditeur de devis** : « Un autre code (le taper)… », pour les codes de professionnels, de partenaires, les parrainages et les cartes Premium. Seules les promotions en cours étaient proposées.
- **Codes proposés d'un doigt** : celui de la demande, celui de la société du client, sa carte Premium, les promotions.
- **Promotion terminée** : acceptée si la demande a été faite à temps.
- **Corrigé** : un code mis par l'atelier est maintenant inscrit sur le rendez-vous. Il compte pour le mois du professionnel et pour le partenaire, et un parrainage est marqué utilisé.
- Technique : `booking/codes.js` (nouveau), `store.js`, `atelier.js`, `atelier-look.js`, `worker.js`. Tests : `booking/test/codes.test.mjs` (6).

## 25 décembre 2026 — Site : la loi sur les vitres relue aux textes, « Assistant IA » dans les provenances

- **Guide « Vitres teintées : ce que dit la loi »** : un agent peut verbaliser sans appareil de mesure (le guide disait le contraire) ; amende à 90 €, 135 €, 375 € ou 750 € selon le cas ; chiffres nationaux de 2025 ; liste « Sources officielles » en bas de page.
- **« À 13 km de Tours » partout** : le site disait tantôt « une dizaine de kilomètres », tantôt 10 km. Mesuré par la route : 13 km.
- **Guides signés** : « Publié par l'atelier SOLAR CAR 37, à Vouvray, près de Tours » sous le chapeau. Huit guides donnaient à Google leur date de mise à jour comme date de publication : corrigé (13 octobre 2026).
- **Traitement céramique** : 8 pages y mènent dans leur texte, contre 2. Trois réalisations (break C 63, Classe A, BMW Série 2) gagnent aussi un lien.
- **« Comment nous avez-vous connus ? »** : nouvelle réponse « Assistant IA (ChatGPT, Gemini…) ». Les statistiques ont une nouvelle source, « Assistants IA ».
- **Page « L'atelier à Vouvray » sur téléphone** : la carte rendait la page deux fois trop large, le menu, « Devis », « RDV » et la barre du bas sortaient de l'écran (en ligne depuis le 16 décembre). Corrigé.
- **Accueil sur un téléphone réglé sur « réduire les animations »** : le texte d'accueil n'est plus coupé à droite.
- **Textes sur téléphone** : aucune ligne ne commence plus par « : », « ? » ou « € » (127 cas), la date des 14 guides et la phrase de consentement du devis ne se coupent plus en deux colonnes, l'adresse reste dans sa colonne.
- Technique : `content/regulation.js` (`glazingSources`), `src/templates/pages.js` (`guidePage`), `booking/stats.js` (`ASSISTANT`), `content/booking.js` (`howHeard`), `scripts/lib/espaces.mjs` (nouveau : espaces insécables, au moment de construire les pages), `src/styles/main.css`. Mise en ligne : le serveur de réservation d'abord, le site ensuite. Mesures et suite : docs/SEO-SUIVI.md (25 décembre).

## 25 décembre 2026 — Atelier : « Dernier jour » d'une remise, les e-mails à valider un par un

- **Le dernier jour d'un code promo, un e-mail est prêt pour chaque personne** : devis en attente, clients qui ont cliqué dans la campagne sans réserver, ceux qui ont écrit en dernier, devis classés sans réponse.
- **Le bouton « Réserver avec −15 % »** ouvre l'agenda sur le devis du client, la remise déjà appliquée. Sans durée connue (covering, ciel étoilé…), le client voit son prix remisé, accepte, et l'atelier l'appelle.
- **Rien ne part tout seul** : vous lisez l'e-mail tel qu'il arrivera, vous changez le texte si besoin, « Envoyer » ou « Passer », et le suivant arrive. Une notification à l'atelier le matin, une pastille à l'accueil.
- **Laissés de côté** : désinscrits, rendez-vous déjà pris, adresse déjà écrite, et devis où le code est déjà écrit (leur remise reste après ce soir).
- Technique : `booking/dernier-jour.js`, `booking/dernier-jour-page.js` (nouveaux), `mail.js` (`lastDayMail`), `store.js`, `worker.js` (`lastDayTick`), `atelier.js`, `atelier-look.js`. Tests : `booking/test/dernier-jour.test.mjs` (9).

## 23 décembre 2026 — Maquette « Le site dans l'atelier en 3D » (mise de côté, jamais en ligne)

- L'atelier a choisi de garder l'univers du site actuel. La maquette complète (atelier en 3D derrière les pages, film d'accueil V6 en 4K) n'est plus dans les fichiers, mais reste dans l'historique de la branche `claude/wizardly-edison-1ljyw7`, au commit `e4c0d78` : `docs/MONDE-3D.md`, `docs/FILM-V6.md`, `assets-src/atelier3d/`, `public/monde/`, `src/js/monde/`.
- Pour la retrouver : `git checkout e4c0d78`.

## 22 décembre 2026 — Atelier : suivi d'un délai de paiement URSSAF

- **« J'ai demandé un délai »** sur la carte des cotisations de l'année du changement : la somme n'est plus dite en retard, l'atelier rappelle chaque semaine de regarder la réponse. « Délai refusé » la remet à payer.
- **Accordé** : total, nombre de mensualités, première date → une liste à cocher, ce qui est payé, ce qu'il reste. Dates et montants se corrigent un par un.
- **Partout** : rappel la veille de chaque mensualité (puis chaque semaine si elle n'est pas cochée), pastille d'accueil, échéances, conseils, et le prévisionnel de l'année suivante (« plus votre mensualité », trésorerie).
- Technique : `gestion.js` (`debtOf`, `debtPays`, `splitDebt`), `gestion-store.js` (`gestion/debt`), `gestion-page.js` (`owedCard`), `atelier.js`, `atelier-look.js`. Tests : `booking/test/previsionnel.test.mjs` (11).

## 22 décembre 2026 — Atelier : indépendant depuis une date, ventes et prestations

- **Le passage en travailleur indépendant se règle au jour près**, même en cours d'année : avant ce jour, micro-entreprise ; après, plus de déclaration du mois. Réglage « Indépendant depuis le ».
- **L'année du changement** a sa page : montant demandé par l'URSSAF, date limite, détail, « C'est payé », ce qu'il reste sur l'année. Tant que ce n'est pas payé : rappel à l'accueil, dans les échéances, les conseils et le prévisionnel, puis une notification par semaine.
- **Le forfait des deux premières années** remplace, de janvier à mai, l'estimation sur les revenus d'il y a deux ans (la case « encaissé il y a deux ans » disparaît).
- **Ventes et prestations** : le partage de l'année se choisit dans « Prévisionnel ». Il change les cotisations, les montants à déclarer en avril et les seuils de TVA et de micro-entreprise, avec la règle à respecter et ce qu'il coûterait s'il était refusé.
- **Accueil** : un montant dans une pastille ne la coupe plus en morceaux.
- Technique : `booking/previsionnel.js` (`partOf`, `flatDues`, `goods`), `gestion.js` (`limitsOf`, `gauges`), `gestion-store.js` (`startPlan`, `duesOf`, `seedGestion`), `gestion-page.js` (`startPage`), `atelier.js`, `store.js`. Tests : `booking/test/previsionnel.test.mjs` (10). Détail et sources : docs/ATELIER.md.

## 22 décembre 2026 — « Prévisionnel 2027 » : le régime des travailleurs indépendants

- **Nouvelle page « Prévisionnel »** dans « Ma société » : encaissements, dépenses et rémunération de la SARL prévus → cotisations de l'année et de chaque mois, ce qu'il reste, trois scénarios, trésorerie mois par mois, export Excel.
- **En avril, avec les impôts** : l'encaissé de l'année finie et l'estimation de l'année en cours, prêts à copier. Rappel dans les échéances. Le montant que l'URSSAF demande vraiment se note, il remplace l'estimation.
- **Début d'année** : jusqu'à la déclaration d'avril, les prélèvements suivent les revenus d'il y a deux ans ; le reste se répartit de juin à décembre.
- **L'ajustement** : en cours d'année, l'atelier compare les cotisations demandées à celles que l'activité réelle donnera, et prévient de l'écart.
- **Partout dans l'atelier** : à partir de 2027, « Il vous reste », l'objectif, les échéances (prélèvement rappelé la veille), l'accueil et la sauvegarde du mois suivent ce régime. 2026 reste en micro-entreprise. Un réglage permet d'y revenir.
- Technique : `booking/previsionnel.js` (nouveau), `gestion.js`, `gestion-store.js`, `gestion-page.js`, `atelier.js`, `atelier-look.js`. Tests : `booking/test/previsionnel.test.mjs` (6). Détail et sources : docs/ATELIER.md.

## 22 décembre 2026 — « Ma société » : la gestion dans l'espace atelier

- **Nouvel onglet « Ma société »** : ce qui reste vraiment (encaissé − dépenses − cotisations), mois par mois, marge avant la TVA, conseils tirés des chiffres, rentabilité à l'heure par prestation, objectif de l'année en voitures par semaine.
- **Dépenses** : une ligne suffit (« 45,90 essence »), photo du ticket, charges fixes qui s'écrivent seules, frais Stripe, export Excel.
- **URSSAF et seuils** : le montant à déclarer, la date limite, la somme à prévoir ; seuils de TVA et plafond micro-entreprise surveillés.
- **Échéances**, **stock de films** (« − une voiture », alerte), **clients à recontacter** (rien ne part tout seul) avec trois nouveaux modèles dans « Écrire ».
- **Accueil** : deux cadrans de plus (il vous reste, encaissé de l'année), échéances et stock bas en pastilles, **briefing** du jour en plein écran, à lire ou à écouter.
- **Recherche** : trouve aussi les pages, les dépenses et le stock ; prête à écrire dès l'ouverture avec « / ».
- **Corrigé** : les paiements des factures sans rendez-vous manquaient au livre des recettes ; la sauvegarde du mois s'arrêtait à 500 rendez-vous ; petits chiffres gris du livre des recettes ; « Déjà réglé » au lieu d'« Encaissé » pour les RDV du mois ; menu « Nouveau » coupé sur un écran bas.
- Sauvegarde du 1er du mois : le fichier des dépenses s'ajoute quand il y en a.
- Technique : `booking/gestion.js`, `gestion-store.js`, `gestion-page.js`, `gestion-jobs.js` (nouveaux), `store.js`, `atelier.js`, `atelier-look.js`, `write.js`, `stripe.js`, `worker.js`. Tests : `booking/test/gestion.test.mjs` (18). Détail : docs/ATELIER.md.

## 21 décembre 2026 — « Écrire » : pièces jointes

- **Pièces jointes** dans « Écrire à … » (fiche client) : photos, PDF, vidéos, tout type sauf ceux que Gmail refuse (.exe, .bat, .js…), **jusqu'à 25 Mo au total** (la limite de Gmail).
- Ajoutées **en plusieurs fois** (le téléphone ne garde sinon que le dernier choix), **liste** avec le poids de chacune et le total (« 2 fichiers · 4,5 Mo sur 25 Mo »), **« × »** pour en retirer une. Au-delà de 25 Mo ou avec un type refusé : message en rouge, l'envoi est bloqué.
- **« Voir l'e-mail »** liste les pièces jointes (noms et poids) sans les transférer ; pendant l'envoi : « Envoi en cours (… Mo) : gardez la page ouverte ».
- Message après l'envoi : « E-mail envoyé à …, avec 2 pièces jointes » ; la note de la fiche nomme les fichiers.
- Technique : `booking/write.js` (nouveau : modèles, limites, types refusés par Gmail), `store.js` (`client/write` : le formulaire lu et l'e-mail envoyé par la base), `mail.js` (`jsonWithFiles` : fichiers encodés directement dans l'envoi, sans copie), `atelier.js`, `atelier-look.js`. Test : `booking/test/atelier.test.mjs`.

## 21 décembre 2026 — Fiche client : « Écrire » prépare l'e-mail dans l'appli

- **Le bouton « Écrire » de la fiche client** ouvrait l'appli Mail du téléphone (lien `mailto:`), rien n'était préparé. Il ouvre maintenant **« Écrire à … » dans l'espace atelier**.
- **Modèles** (le texte se remplit avec le prénom, modifiable) : **Carte cadeau** (par défaut : comment ça marche, 20 à 1 000 €, valable 12 mois, envoi possible à la personne le jour choisi ; bouton « Choisir ma carte cadeau »), **Prendre RDV en ligne**, **Demander un devis**, **L'appli**, **Message libre**.
- **Carte cadeau : « Montant déjà choisi »** facultatif : le bouton du mail emmène le client sur la page avec ce montant coché (`?montant=`).
- **« Voir l'e-mail »** (rien ne part), puis **« Envoyer »** (avec confirmation) : e-mail aux couleurs de l'atelier, réponse du client sur l'adresse de l'atelier, copie à l'atelier, note sur la fiche. Sans e-mail sur la fiche : avertissement, pas de bouton « Envoyer ».
- Technique : `mail.js` (`sendClientMessage`), `atelier.js` (`WRITE_MODELS`, `writePage`, `writePost`, route `/atelier/clients/:id/ecrire`). Test : `booking/test/atelier.test.mjs`.

## 17 décembre 2026 — Acompte par chèque dans Nouveau RDV

- **Nouveau mode de paiement « Acompte par chèque »** dans Nouveau RDV (à côté du virement). Le créneau est **réservé tout de suite** dans l'agenda, en jaune : « ⏳ Chèque attendu — … ».
- **E-mail au client** (« … : acompte par chèque », badge « En attente de votre chèque ») : le RDV, l'acompte (30 % ou au choix), et le cadre « Chèque de l'acompte » : montant, **à l'ordre de SOLAR CAR 37**, **adresse** (SOLAR CAR 37, 395 rue des Entrepreneurs, 37210 Vouvray, ou dépôt à l'atelier), **référence à noter au dos** (ex. « SC37 1801 MARTIN ») et date limite. Il dit clairement que **sans chèque reçu à cette date, le RDV est annulé automatiquement**. Le devis peut être joint (case cochée d'office, comme pour le virement).
- **Délai : 10 jours ouvrés** après la prise du RDV (lundi au vendredi, jours fériés non comptés), jamais après la veille du RDV. Le récapitulatif affiche la date (avertissement quand c'est la veille du RDV) ; un RDV trop proche (moins d'un jour ouvré) est refusé pour ce mode.
- **La veille du délai** : alerte à l'atelier (notification + e-mail « Chèque attendu au plus tard le … »).
- **Pas reçu : annulation automatique** le lendemain du délai à 10 h (le soir même à 18 h si le RDV est le lendemain) : RDV retiré de l'agenda, créneau libéré, e-mail d'annulation au client (« nous n'avons pas reçu votre chèque… »), notification + e-mail à l'atelier « RDV annulé (chèque non reçu) ». Une annulation par heure au plus, les suivantes l'heure d'après (limite de Cloudflare). Pas de rappel « veille du RDV » tant que le chèque est attendu.
- **Fiche du RDV, carte « Chèque attendu »** : montant modifiable, « Voir l'e-mail de confirmation », **« Chèque reçu : confirmer le RDV »** (livre des recettes, moyen chèque ; RDV confirmé dans l'agenda ; confirmation au client) et **« Repousser le délai (3 jours ouvrés) »** pour un client qui a posté en retard.
- **Accueil** : pastille « N chèque(s) attendu(s) » et carte « Chèques attendus » (date limite, ou date d'annulation une fois le délai passé).
- Technique : `booking/cheque.js` (nouveau : délais, jours ouvrés), `worker.js` (`atelierTransferBooking` / `atelierTransferReceived` / `transferAlerts` gèrent `kind: 'cheque'`, `atelierChequeDelay`), `mail.js` (`sendChequeAsk`), `atelier.js`, `atelier-look.js`. Test : `booking/test/abby.test.mjs`.

## 16 décembre 2026 — Appli clients : plus de voiture 3D, la vitrine des réalisations

À la demande de l'atelier, toutes les voitures 3D qui tournaient sont retirées de l'appli clients
(`/appli/`). Le site n'est pas touché (film d'accueil et visite 3D gardés).

- **Vitrine** (bienvenue et accueil) : 8 vraies réalisations en plein écran, l'une après l'autre
  comme des stories (fondu, lent zoom, barres de progression dorées), légende avec la prestation, la
  voiture, la finition et « Voir la réalisation ». Toucher / glisser pour changer, doigt posé = pause,
  pas de défilement avec « Réduire les animations ». Sur ordinateur : la photo au centre, la même
  floutée sur toute la largeur. Photos lues seulement quand il faut (la première préchargée).
- **Garage et inscription** : la voiture devient une **carte** (halo de sa peinture, nom, type,
  plaque, couleur, vitres), redessinée à chaque saisie.
- **Simulateur de teinte** (garage, et aperçu dans la réservation) : un échantillon de film posé sur
  la photo de la 911 de l'atelier, qui s'assombrit de « Origine » à 5 %.
- Accueil : le choix de la voiture (plusieurs voitures) passe sous « Bonjour » ; textes « 3D »
  remplacés (« Vos garanties »), crédits des modèles 3D retirés du profil.
- Affiche A4 de l'atelier et image de partage refaites avec la vitrine (`public/appli/affiche-appli.pdf`,
  `.png`, `og.jpg`, par `scripts/appli-assets.mjs`) : « Votre voiture en 3D » devient « Vos garanties ».
- Technique : `src/js/appli/vitrine.js` (nouveau), `src/js/appli/scene.js` supprimé (plus de
  three.js dans l'appli), `src/templates/appli.js` (`SHOWCASE`), `src/js/appli/main.js`, `book.js`,
  `src/styles/appli.css`.

## 16 décembre 2026 — Appli clients, étape 3 : notifications

Le client est prévenu sur son téléphone, même appli fermée. Mode d'emploi : `docs/APPLI.md` →
« Notifications ».

- **Automatiques** (chacune activable dans l'atelier) : le rappel la veille (18 h – 20 h), « votre
  véhicule est prêt » dès **Prêt** dans Ma journée (avec le reste à régler), un document arrivé dans
  « Mes documents » (10 minutes après, groupés), un bon d'achat ou une carte cadeau qui expire dans
  2 semaines. Rien entre 21 h et 8 h sauf « prêt » ; chacune une seule fois.
- **Depuis l'atelier** (onglet « Appli clients », partie « Notifications sur leur téléphone ») :
  4 modèles, `{prénom}`, aperçu écran verrouillé, essai sur un téléphone, envoi à ceux qui acceptent
  les offres après confirmation (par lots de 10 par minute), suivi reçues / ouvertes. Cloche
  « notifications » sur chaque client concerné ; le message « Prêt » dit si la notification est
  partie.
- **Côté client** : invitation sur l'accueil de l'appli installée, carte « Notifications » du profil
  (ce téléphone + rendez-vous / documents / offres), notification touchée → le bon écran, pastille
  sur l'icône pour les documents, téléphone oublié à la déconnexion. iPhone : dans l'appli ajoutée à
  l'écran d'accueil (iOS 16.4+).
- **Sécurité** : chiffrées pour chaque téléphone, signées VAPID (clé existante de l'atelier, aucun
  secret ajouté), envoyées seulement aux services de Google, Apple, Mozilla, Microsoft ; « ouverte »
  signé ; téléphone en 410 oublié.
- **Serveur** : `booking/appli-push.js` (nouveau), tables `app_push`, `app_push_msgs`,
  `app_push_out` (`booking/appli-store.js`), `booking/push.js` (durée de vie, urgence, « réessayer »),
  cron de chaque minute (`booking/worker.js`). Le serveur de dev garde les notifications pour lui
  (`/dev/pushes`).
- Tests : `booking/test/appli-push.test.mjs` (chiffrement relu avec la clé du téléphone, VAPID,
  adresses refusées, prêt, veille, documents, bon, nuit, essai, envoi, 410, 503, renouvellement).
  `npm run test:booking` : 255 / 255.

## 16 décembre 2026 — Note Google : texte visible et nom lu identiques (WCAG 2.5.3)

Kerozia (axe-core, règle `label-content-name-mismatch`) signalait le lien de la note Google en
haut des pages (`a[data-rating]`) : les morceaux affichés étaient collés (« 5,0305 avis Google »
pour les outils) alors que le nom lu à voix haute dit « 5,0 305 avis Google, note de 5,0 sur 5 ».
Des espaces entre la note, les étoiles et le nombre d'avis (`src/js/reviews.js`, `showRating`)
règlent le défaut sans rien changer à l'écran (le lien est une boîte flex). Vérifié avec axe 4.14
et les mêmes critères que Kerozia (WCAG 2.0 à 2.2, A et AA), note Google simulée : aucun défaut
sur l'accueil.

## 16 décembre 2026 — Page Facebook, DNSSEC actif, NIS2 validé

- **Page Facebook** de l'atelier ajoutée (`content/site.js`, `social.facebook`) : bouton
  « Facebook » avec son icône dans « Suivez l'atelier » (accueil), le pied de page et le contact,
  et dans `sameAs` des données structurées. Kerozia reconnaît maintenant 3 réseaux (Instagram,
  TikTok, Facebook). Pas de YouTube ni de LinkedIn : l'atelier n'y publie pas.
- **DNSSEC actif** (Cloudflare + DS chez OVH, key tag 2371) et **validation NIS2** faite par
  l'atelier : notés dans `docs/SECURITE.md`, avec la précaution à prendre avant de toucher aux
  serveurs DNS.
- Search Console dans Adspirer : abandonné (abonnement payant). Médiateur de la consommation :
  pas encore choisi, rien d'affiché.
- **DMARC en quarantaine** (`p=none` → `p=quarantine`, Cloudflare DNS), avec l'accord de
  l'atelier, après contrôle des e-mails réellement envoyés au nom du domaine (tous `dmarc=pass`) :
  les rapports DMARC partaient chez Brevo (reste de local.fr) et ne pouvaient pas être lus. Ils
  arrivent désormais dans Cloudflare (DMARC Management, activé par l'atelier ; Brevo retiré).
  Détails et retour arrière : `docs/SECURITE.md`.

## 16 décembre 2026 — Appli clients, étape 2 : « Mes documents »

Le client retrouve dans l'appli (`/appli/#/documents`) tout ce que l'atelier a fait pour lui, sans
rien à faire de plus à l'atelier. Mode d'emploi : `docs/APPLI.md` → « Mes documents ».

- **Ce qui y arrive** : certificats de pose vitres teintées (garantie à vie), de garantie phares +
  PPF (10 ans), de feux teintés (décharge acceptée), état des lieux (bon de dépôt), factures
  **validées** dans Abby (rendez-vous et onglet Factures), photos avant / après. Jamais un
  brouillon, une facture annulée, un certificat dont la décharge reste à accepter, ni rien d'un
  autre client.
- **Écran** : bouclier animé des garanties actives (anneau des années restantes pour les phares),
  filtres, chaque passage avec son sceau de date, sa voiture, ses fichiers et un comparateur avant /
  après sous le doigt. Une fiche par document : **Ouvrir le PDF** ou **Enregistrer ou partager**
  (feuille de partage du téléphone). Pastille « Nouveau » sur l'onglet et carte « Mes documents »
  sur l'accueil.
- **Sécurité** : chaque fichier par un lien signé (HMAC) de 6 heures ; à chaque ouverture, la
  signature, l'heure et le propriétaire sont vérifiés.
- **Serveur** : `booking/appli.js` (`docsOf`, `/api/appli/doc`), `booking/appli-store.js`
  (`app/docs`, `app/docs-seen`, `app/doc-owner`), `rdvPdf` exporté de `booking/atelier.js`. Les
  photos viennent de l'adresse du serveur (`img-src` de la CSP élargi à elle).
- **Atelier** : l'onglet « Appli clients » et l'aperçu d'un certificat rappellent que le client le
  retrouve dans son appli.
- **Corrigé au passage** : le code à 6 chiffres ne part plus deux fois quand le champ reprend le
  focus.
- Tests : `booking/test/appli-docs.test.mjs` (liste, masqués, garanties, fichiers, lien truqué,
  expiré, autre client, facture annulée). `npm run test:booking` : 244 / 244.

## 16 décembre 2026 — Communes cachées fusionnées dans « Zones d'intervention »

Les 64 pages de communes en « noindex » (hors des 14 de `INDEXED`) ne sont plus construites.
Kerozia les comptait comme « 18 pages exclues de Google » (les 18 que son passage de 100 pages
avait vues) : c'était la seule ligne sous 100.

- **`/zones-intervention/`** : dans chaque tranche de temps, les communes qui gardent leur page
  (cartes liens) puis un bloc par commune fusionnée : distance, temps, direction, le trajet décrit
  (le texte `intro` de la commune, propre à chacune) et « Itinéraire depuis … » (Google Maps). Le
  bloc a une ancre (`#rochecorbon`) et s'encadre en or quand on y arrive.
- **301** : `/vitres-teintees-<commune>` et `/vitres-teintees-<commune>/` →
  `/zones-intervention/#<commune>` (`zonesFolded`, `content/zones.js` → `content/redirects.js`) ;
  `.htaccess` avec `NE` pour garder le `#` ; `scripts/seo-audit.mjs` compare le chemin sans le `#`.
- **Liens** : « Nous accueillons aussi… » des pages communes ne propose plus que les 14 pages
  restantes ; le pied de page n'en listait déjà pas d'autres. Les textes des communes fusionnées
  restent dans `content/zones-more.js` / `content/zones.js` : une commune ajoutée à `INDEXED`
  retrouve sa page, et sa redirection disparaît.
- Plan du site inchangé (69 adresses) ; `npm run check` et `node scripts/seo-audit.mjs` : rien à
  signaler.

## 16 décembre 2026 — Appli clients SOLAR CAR, étape 1

Une appli pour les clients, sur `www.solarcar37.fr/appli/`, à ajouter à l'écran d'accueil du
téléphone (pas de magasin d'applications). Mode d'emploi : `docs/APPLI.md`.

- **Compte** : prénom, nom, téléphone, e-mail, puis la voiture (type, marque et modèle, plaque,
  teinte déjà posée). Connexion par un code à 6 chiffres envoyé par e-mail (15 minutes, 5 essais,
  6 codes par heure au plus), sans mot de passe. Jamais de doublon : le compte se range sur la fiche
  client de son e-mail, sinon sur celle du même téléphone avec les mêmes prénom et nom, sinon une
  fiche neuve (origine « Appli SOLAR CAR »). La page ne dit jamais si une adresse a déjà un compte.
- **Bon d'achat de 10 €** : débloqué au premier lancement depuis l'écran d'accueil, une fois par
  client, valable 6 mois, à son nom. C'est une carte cadeau de l'atelier (source « appli ») :
  déduite de l'acompte en ligne, ou du solde à l'atelier.
- **Réservation** : vitres teintées et feux, sur les créneaux libres de l'agenda, avec le bon
  d'achat déduit et l'acompte payé par Stripe ; les rendez-vous à venir dans « Accueil ». Les autres
  prestations passent par une demande de devis.
- **Garage** : jusqu'à 4 voitures, chacune en 3D avec un simulateur de teinte.
- **Premium** : les paliers et le bouton vers l'offre (paiement unique, sans renouvellement
  automatique).
- **Design** : voiture en 3D qui tourne au-dessus d'un horizon doré, aurore, grain, bon d'achat
  holographique qui suit l'inclinaison du téléphone, transitions entre les écrans, confettis à
  l'ouverture du bon. Sans 3D (vieux téléphone, économie d'énergie) : l'emblème à la place.
- **Installable** : manifeste (`/appli/manifest.webmanifest`, raccourcis Réserver et Mon garage),
  fonctionne hors ligne (`public/appli/sw.js`), icônes, QR code (`/appli/qr.svg`), affiche A4 à
  imprimer (`/appli/affiche-appli.pdf`). Le tout se refait avec `node scripts/appli-assets.mjs`.
- **Atelier** : onglet « Appli clients » (`/atelier/appli`, dans « Plus » sur téléphone) : comptes,
  installées sur l'écran d'accueil, bons utilisés, clients qui ont réservé, filtres, QR code et
  affiche. La fiche client porte l'étiquette « Appli installée » ou « Compte appli ».
- Serveur : `booking/appli.js` (`/api/appli/…`), `booking/appli-store.js` (tables `app_users`,
  `app_codes`, `app_sessions`), e-mail `sendAppCode`, tests `booking/test/appli.test.mjs`.
  Page : `src/templates/appli.js`, `src/js/appli/`, `src/styles/appli.css`.
- **Sans la Porsche** (à la demande de l'atelier) : l'accueil de l'appli montre une Audi A5 Sportback
  noire, et les coupés et cabriolets des clients s'affichent en A5 Sportback
  (`content/vehicles.js` → `appliVehicles`). Affiche et aperçu refaits. Le site garde la Porsche
  (film d'accueil, visite 3D).
- Étapes suivantes : factures et certificats dans l'appli, notifications.

## 16 décembre 2026 — Audit Kerozia : WhatsApp, actualités, lettre d'information, carte, lisibilité

Rapport Kerozia du 16 décembre (97/100, 1er sur 8) : chaque ligne où un concurrent faisait mieux est
reprise, sauf ce qui dépend de l'atelier (réseaux sociaux, DNS, pages des communes).

- **Titre de l'accueil** : « Vitres teintées & film solaire automobile, Vouvray | SOLAR CAR 37 » et
  grand titre « Vitres teintées, film solaire & esthétique automobile près de Tours » (le métier
  « film solaire automobile » en entier dans les deux). Titres trop longs ou trop courts corrigés
  (covering 68 → 59 caractères, page « Votre devis »).
- **WhatsApp** : lien « Écrire sur WhatsApp » (wa.me, même numéro de portable, premier message
  écrit) dans les coordonnées, donc en bas de chaque page et sur la page contact
  (`content/site.js` → `whatsapp`, `whatsappText` ; `null` le retire).
- **Actualités** (`/actualites/`, `content/news.js`) : les nouveautés vérifiées de l'atelier
  (pare-brise irisé, fermeture de fin d'année jusqu'au 3 janvier puis retirée d'elle-même au build
  suivant, une page par réalisation, six guides, carte cadeau et Premium), les trois derniers
  chantiers, les guides mis à jour. Dans le menu « L'atelier », le pied de page, le plan du site et
  `llms.txt`.
- **Lettre d'information** : formulaire en bas de `/actualites/` (`#lettre`). Double confirmation :
  un e-mail « Confirmez votre inscription » (bouton), puis une page avec un bouton (un lien ouvert
  par l'antivirus d'une messagerie n'inscrit personne). L'adresse n'entre dans le fichier clients
  qu'après ce bouton (fiche « lettre d'information », `news_optin`) ; elle reçoit alors les
  campagnes e-mail comme un client, et s'en désinscrit par le lien de chaque e-mail. Champ piège,
  un e-mail par adresse toutes les 10 minutes (3 au plus), 40 inscriptions par jour au plus,
  formulaires d'autres sites refusés, adresses non confirmées effacées après 7 jours. Notification
  « Nouvel inscrit » sur le téléphone de l'atelier. Serveur : `booking/worker.js` (`/api/lettre`,
  `/api/lettre/confirmer`), `booking/store.js` (`lettre/ask`, `lettre/confirm`, table
  `lettre_wait`), e-mail `booking/mail.js` (`sendLettreConfirm`), tests
  `booking/test/lettre.test.mjs`. Mentions légales : paragraphe « Lettre d'information ».
- **Carte interactive** OpenStreetMap sur `/atelier-vouvray/`, sous le plan d'accès dessiné
  (chargée seulement quand on y arrive ; autorisée par la Content-Security-Policy ; mentionnée dans
  les mentions légales ; `liveMap: false` la retire).
- **Lisibilité de l'accueil** 72 → 83 (Kandel-Moles, comme Kerozia) : textes des chapitres, de
  l'intro, des étapes, de la loi et des questions réécrits en phrases courtes et mots simples, sans
  rien changer au fond.
- **Note Google** en haut des pages : le nom lu par les lecteurs d'écran commence par le texte
  affiché (« 5,0 305 avis Google, note de 5,0 sur 5 »), les étoiles sont décoratives (WCAG 2.5.3).
- **Script Cloudflare Web Analytics retiré** (`cloudflareToken: null`) : son jeton n'appartient à
  aucun site Web Analytics du compte et chaque visite finissait sur deux erreurs dans la console.
  La Content-Security-Policy continue d'autoriser le script de Cloudflare
  (`cloudflareAllow: true`) au cas où son réseau ajoute le sien (`docs/STATISTIQUES.md`).
- Photos avant / après : largeur et hauteur écrites sur les images.
- Reste à l'atelier : DMARC en « quarantine » et DNSSEC (nom de domaine), au moins deux réseaux
  sociaux de plus (Facebook, YouTube…), la décision sur les 64 pages de communes cachées.

## 16 décembre 2026 — Recherche dans les devis et « Prendre RDV » prérempli depuis un devis

- **Barre de recherche** en haut de l'onglet Devis. Elle filtre la liste pendant que vous tapez. Avec Entrée, elle cherche dans **toutes** les demandes, pas seulement celles affichées. Elle trouve un devis par le nom (avec ou sans accents, prénom ou nom dans n'importe quel ordre), la société, l'e-mail, le téléphone (même avec des espaces), la plaque, la voiture, la prestation ou le numéro de devis (« n°12 », « D-202612-0012 »). Les filtres par statut gardent la recherche, et la croix ✕ l'efface.
- **Bouton « Prendre RDV »** en haut de chaque devis, juste sous le nom du client. Il ouvre Nouveau RDV avec le devis prérempli : le client, la voiture et sa plaque, les prestations et leurs prix, la durée, la remise, le code promo (s'il est encore valable), la carte cadeau, l'acompte demandé et le jour convenu (s'il n'est pas passé). Un seul encadré en haut du formulaire rappelle d'où vient le préremplissage. Le total, le récapitulatif et le message s'affichent tout de suite. Il reste à choisir le jour, l'heure et le paiement, puis à envoyer.
- Une fois le RDV pris, le bouton devient **« Voir le RDV du … »**.
- Nouveau RDV : une ligne libre nommée « Vitres teintées … » ou « Feux … » est maintenant reconnue comme telle. Les codes promo réservés aux vitres (NOEL, etc.) s'y appliquent comme sur le devis, ce qui donne le même total des deux côtés.

## 15 décembre 2026 — « Vu sans réponse » s'efface quand vous ouvrez le devis

- Un devis « vu sans réponse » (le client a regardé son devis sans répondre) **sort de la liste dès que vous l'ouvrez** dans l'atelier. Avant, il y restait jusqu'à ce que vous écriviez au client. Cela vaut pour la pastille rose de l'accueil, le filtre « Vus, sans réponse » et l'étiquette 👀 Vu.
- Si le client **regarde à nouveau** son devis, il revient dans la liste et vous recevez une nouvelle notification.
- **Un seul devis vu** : la pastille de l'accueil ouvre directement ce devis, sans passer par la liste.
- Si vous ouvrez le devis depuis l'appli, la notification « … regarde son devis » est aussi **retirée du téléphone**. Si vous ouvrez le devis en touchant la notification, elle disparaît d'elle-même, comme avant.
- L'étiquette 👀 Vu (grise) et « Devis consulté : N fois » restent sur le devis, pour l'historique.
- Tests : le test « RDV fixé + acompte » prend maintenant un jour libre dans l'agenda. Sa date fixe tombait sur un créneau déjà pris par un autre test.

## 15 décembre 2026 — Nouvel An programmé, IndexNow laissé à Cloudflare

- **Nouvel An 2027 confirmé par l'atelier** : le look `nouvel-an` (noir et or, feux d'artifice à l'arrivée, confettis, guirlande de couleur) prend le relais de Noël le **1er janvier à minuit** et dure jusqu'au **10 janvier** inclus (`content/themes.js`), avec le bandeau « Bonne année 2027 » sans code, bouton « Prendre rendez-vous » (`content/promos.js`, `bannerSeeds`, `nouvel-an-2027`). Aperçu à toute date : `?apercu-theme=nouvel-an&feux=1` et `?apercu-bandeau=nouvel-an-2027`.
- **Promo pare-brise irisé à 180 €** : l'atelier ne la lance pas pour le moment ; tout reste préparé et éteint (`docs/PROMO-PARE-BRISE-IRISE.md`).
- **IndexNow** : l'envoi quotidien du serveur de réservation est coupé (plus de `INDEXNOW_KEY` dans `booking/wrangler.toml`). Les Crawler Hints de Cloudflare, actifs sur la zone depuis le 8 décembre, préviennent déjà IndexNow de chaque page modifiée ; les deux ensemble étaient refusés (429 « trop de demandes » le 14 et le 15 décembre). Le fichier de clé reste en ligne.
- Le rappel du 28 décembre (Resend, mise en ligne sur solarcar37.fr) est supprimé : tout est fait depuis le 17 novembre. Reste à faire par l'atelier avant le 1er janvier : la validation OVH du titulaire du domaine (`docs/MIGRATION-DOMAINE.md`).

## 14 décembre 2026 — Plan SEO : une page par prestation pour Tours, 14 communes dans Google

- **Pages Tours fusionnées** dans les pages principales (choix de l'atelier) : `/vitres-teintees-tours/` → `/vitres-teintees/`, `/detailing-tours/` → `/detailing-carrosserie/`, `/covering-tours/` → `/covering-dechromage/` (301, avec et sans barre finale). Chaque page reprend une partie « Venir de Tours » (trajet calculé sur la route, horaires, créneaux) et les questions « Où faire … près de Tours ? » (`content/from-tours.js`).
- **Titres** : « Tours » et le prix en tête, l'atelier à Vouvray juste après, pour les vitres teintées, le detailing, le covering et la rénovation de phares. La ligne « Vous venez de Tours ? » de l'accueil renvoie vers ces quatre pages ; tous les liens internes vers les anciennes adresses sont repris.
- **Note Google** (chiffre de Google à la visite, jamais le nôtre) en haut de l'accueil et de toutes les pages de prestations, comme sur les pages communes.
- **Communes** : 14 pages restent dans Google (agglomération de Tours, Amboise, Montlouis, Loches, Blois, Vendôme, Chinon) ; les 64 autres restent en ligne, en « noindex », hors du plan du site (`INDEXED`, `content/zones.js`). Les liens entre communes et sous la grille de prix vont aux pages indexées.
- **Guides** : dans l'encadré de fin, le nom de la prestation devient un lien « … près de Tours ».
- Relevé Search Console du 14 décembre, vérification point par point de l'analyse et ce qui n'est pas suivi (marque du film, prix du covering, note en données structurées) : `docs/SEO-SUIVI.md`.

## 14 décembre 2026 — Acompte par virement dans Nouveau RDV, devis Abby joint au choix

- **Nouveau mode de paiement « Acompte par virement »** dans Nouveau RDV, à côté de l'acompte en ligne. Le créneau est **réservé tout de suite** dans l'agenda, en jaune : « ⏳ Virement attendu — … ». La fiche client est créée ou mise à jour comme d'habitude.
- **E-mail au client** : le RDV, l'acompte (30 % ou au choix), et le cadre « Virement de l'acompte » avec bénéficiaire, IBAN, BIC, banque, **référence à indiquer** (ex. « SC37 1301 MARTIN ») et date limite. Le **PDF du RIB** est joint. Sur téléphone, chaque libellé est au-dessus de sa valeur, et l'IBAN ne se coupe qu'entre ses groupes de 4.
- **Délai au choix** : 5, 4, 3, 2 ou 1 jour, avec la date affichée dans la liste. S'il est dépassé, l'atelier reçoit **une alerte** (notification + e-mail « Virement pas reçu »). **Rien n'est annulé tout seul.**
- **« Virement reçu : confirmer le RDV »** sur la fiche du RDV (montant modifiable, « Voir l'e-mail de confirmation » avant) :
  - l'acompte entre dans le livre des recettes, moyen « virement » ;
  - le RDV passe confirmé dans l'agenda (titre « RDV … », couleur confirmée, « Acompte reçu par virement le … ») ;
  - le client reçoit sa confirmation.
- **Accueil** : la pastille « N virement(s) attendu(s) » (« en retard » si le délai est passé) et la carte « Virements attendus », chaque ligne ouvrant son RDV.
- **Plus → Connexions → « RIB pour les virements »** : titulaire, IBAN (sa clé de contrôle est vérifiée), BIC, banque, et le PDF du RIB (1 Mo au plus), à voir ou à retirer. Sans RIB, le mode virement le dit et renvoie vers cette carte.
- **« Joindre le devis à l'e-mail »**, une case présente dans **tous** les modes de Nouveau RDV. Elle est cochée d'office pour le virement, décochée pour les autres modes. Le devis est **fait et numéroté dans Abby**, puis joint en PDF. Sans clé Abby, l'atelier joint son propre PDF. L'aperçu de l'e-mail liste les pièces jointes, sans rien numéroter.
- L'e-mail d'atelier « Nouveau RDV — … » se termine par « · virement attendu » pour ce mode.

## 14 décembre 2026 — Nouvel An et promo pare-brise irisé : préparés, rien d'allumé

- **Maquette du Nouvel An** : un look `nouvel-an` qui garde le noir et or (étincelle ✦ devant les petits titres, lumières dorées sous l'en-tête, petits feux d'artifice dorés six secondes à l'arrivée, une fois par visite) et un style de bandeau « Nouvel An ». **Sans dates** : visible seulement en aperçu (`?apercu-theme=nouvel-an&feux=1`). À programmer au 1er janvier après validation : `docs/NOUVEL-AN-2027.md`.
- Un bandeau **sans code** n'affiche plus de compte à rebours (un message n'est pas une offre).
- **Promo pare-brise irisé à 180 €** : questions à trancher, mécanisme proposé, règle des 30 jours sur les prix barrés et textes prêts (bandeau, post Google, Reel) dans `docs/PROMO-PARE-BRISE-IRISE.md`. Rien n'est actif.

## 14 décembre 2026 — Pare-brise irisé, ciel étoilé, Tours et pages des communes

- **Nouvelle page `/pare-brise-irise/`** : le film à effet caméléon (bleu-violet, bleu, jaune doré, rouge), ce que dit la loi (70 % à l'avant), le prix (350 €, athermique 290 €), le déroulé, l'accès depuis Tours et 7 questions. Photos **réelles** : trois images du Reel « 3 films, 1 M2 » de l'atelier (BMW M2 grise : pare-brise irisé, vitres teintées, feux fumés), devenues la réalisation `/realisations/bmw-m2-grise-vitres-teintees/`. Liens depuis `/vitres-teintees/` et le guide des prix ; le bouton « Demander un devis » préremplit « Pare-brise irisé ».
- **Guide du ciel étoilé** (position 10 sur « ciel étoilé voiture ») : sommaire cliquable (tous les guides de plus de cinq parties en ont un désormais), les autres noms cherchés (toit étoilé, plafond étoilé, « starlight »), ce qui fait varier le prix dans la fourchette, deux questions (« est-ce la même chose ? », « où le faire poser près de Tours ? »), date de mise à jour.
- **Tours** : `/vitres-teintees/` vise maintenant « vitres teintées voiture » (titre sans « Tours »), pour ne plus disputer « vitres teintées Tours » à `/vitres-teintees-tours/`. Celle-ci reçoit une vraie photo (l'Audi A7 devant l'atelier) et deux questions (« vitre teintée ou film solaire ? », « à quelle heure venir de Tours ? ») ; l'accueil y renvoie avec les mots « vitres teintées à Tours », « detailing à Tours », « covering à Tours ».
- **Pages des 79 communes** : chacune présente aussi trois autres prestations (feux teintés, phares, ciel étoilé, detailing, covering, déchromage, pare-brise irisé), avec leur prix quand il est publié. Le trio, l'ordre, la formulation (quatre versions par prestation), le titre et la phrase d'ouverture (selon la durée du trajet) changent d'une commune à l'autre : 79 blocs tous différents (`content/zones-services.js`). Le texte propre à chaque commune (trajet, lieu, questions) reste en place.

## 14 décembre 2026 — Fiche Google : tout dans Metricool, sans doublon

- Le robot de la fiche Google est **en pause** (`FICHE_ROBOT = "pause"`) : ce qui part sur la fiche se programme dans Metricool.
- 22 photos de galerie programmées dans Metricool (lundi et jeudi) étaient **les mêmes** que les 22 posts Google déjà prévus (mardi et vendredi, du 1er décembre au 19 février) : la McLaren du 1er décembre revenait le 17. Repassées en brouillons, rien ne part en double.
- `inMetricool` (`content/fiche-google.js`) : chaque photo de la file avec le jour de son post Google ; `/fiche-google/photos.json` les marque, le robot ne les envoie jamais. Test : `booking/test/fiche.test.mjs` (225 tests du serveur au vert).

## 14 décembre 2026 — Fiche Google : un post avec la photo du mardi (éteint : les posts sont dans Metricool)

- **Éteint le jour même, avant son premier passage** : 18 posts Google sont déjà programmés dans Metricool (deux par semaine jusqu'au 19 février 2027), là où l'atelier les voit. Le robot ne publie que la photo ; le post ne se rallume qu'avec `FICHE_POSTS = "1"` (`booking/wrangler.toml`).

- Chaque mardi, le robot de la fiche Google publie, avec la photo de la semaine, un **post** qui la présente : la voiture et la prestation, la phrase de la réalisation, « Une réalisation de l'atelier SOLAR CAR 37, à Vouvray, près de Tours », et le bouton « En savoir plus » vers la page de la réalisation (`?utm_source=fiche-google`). Une autre photo d'une voiture déjà présentée commence par sa légende.
- La photo est notée avant le post : un post refusé ne fait jamais repartir la photo, et l'atelier reçoit un e-mail. Si Google ne peut pas lire la photo pour le post, le post part sans photo.
- La page de suivi du robot montre le texte du prochain post ; `/fiche-google/photos.json` porte maintenant la voiture, la finition, le texte et la page de chaque réalisation.
- Détails : `docs/FICHE-GOOGLE-AUTO.md`. Tests : `booking/test/fiche.test.mjs` (223 tests du serveur au vert).

## 14 décembre 2026 — Statistiques : d'où viennent les visites comptées « Publicité »

- Le bilan de novembre compte 35 % des visites en « Publicité », alors que l'atelier n'a **jamais** fait de publicité (aucune dépense sur Google Ads ni Meta, aucune publication boostée sur TikTok ou Instagram, vérifié le 13 décembre 2026). Le compteur range une visite en « Publicité » quand l'adresse d'arrivée porte un identifiant de clic d'annonce (`gclid`, `gbraid`, `wbraid`, `ttclid`) ou `utm_medium=cpc` ; aucun lien du site n'en porte. Il n'avait gardé ni l'identifiant ni le site d'origine : impossible de savoir qui les ajoute.
- Désormais les pages envoient le **nom** des identifiants trouvés (jamais leur valeur), et chaque visite « Publicité » garde ce nom (ou le `utm_medium`) et le site d'origine. Le tableau de bord les affiche sous les sources : « Publicité : ce qui l'a signalé, et d'où ». Une fois l'origine connue, ces visites seront reclassées à la bonne source (les chiffres de novembre ne peuvent pas l'être).
- Le serveur comprend l'ancien format (pages encore en cache) et le nouveau.

## 13 décembre 2026 — Annuaires, Bing et IA : fiche identité, IndexNow

- **`docs/ANNUAIRES.md`** : la fiche identité à copier-coller dans tous les annuaires (nom `SOLAR CAR 37`, adresse, téléphone, horaires, fermetures, prestations et prix du site, trois descriptions de 139, 421 et 658 caractères) ; le pas-à-pas de Bing Webmaster Tools, Bing Places, Apple Business Connect et PagesJaunes ; la question du nom de la fiche Google (« Solar Car Tours (37) ») ; 25 questions à poser chaque mois à ChatGPT, Gemini, Claude et Copilot, avec un tableau de relevé.
- **Sorank : non**. Ce n'est pas un service d'annuaires mais un outil d'articles écrits par une IA et d'échange de liens entre clients, deux pratiques sanctionnées par Google ; la mesure des citations par les IA se fait à la main (`docs/ANNUAIRES.md`, section 4).
- **IndexNow** : le serveur de réservation signale chaque jour à 16 h UTC à Bing (et aux autres moteurs IndexNow) les pages du plan du site dont le contenu a changé la veille ou le jour même (`booking/indexnow.js`, tests `booking/test/indexnow.test.mjs`). Clé publique : `public/6085490731f158d18a826f1d97de8548.txt` et `INDEXNOW_KEY` dans `booking/wrangler.toml`.

## 13 décembre 2026 — Audit Kerozia : poids de l'accueil, champ du formulaire, titres

Audit Kerozia du 13 décembre 2026 (97/100 ; 3 points « importants », 1 « à améliorer »), chaque point vérifié sur le site avant correction.

- **« Page d'accueil très lourde (7,7 Mo) »** : ce n'étaient pas les images (déjà en WebP, 136 Ko en tout) mais le film d'accueil. Deux changements dans `src/js/film.js` :
  - la version légère du film (3,6 Mo) ne se télécharge plus dès la fin du chargement, mais au premier signe du visiteur (doigt, souris, molette, clavier, défilement) ou après 3 secondes sur la page. L'image d'ouverture restait de toute façon à l'écran jusqu'au premier défilement : rien ne change à l'œil. Une visite qui repart aussitôt, un robot ou un outil de mesure ne télécharge plus le film ; la mesure de Google (PageSpeed) ne le compte donc plus. Le film lui-même pèse toujours 3,6 Mo pour qui le regarde ;
  - si le décodage image par image tarde plus de 8 secondes (appareil lent), le lecteur vidéo prend le film déjà en mémoire au lieu de le retélécharger (3,6 Mo de plus jusqu'ici ; c'est l'explication la plus probable des 7,7 Mo mesurés par Google, soit deux fois le film plus la page).
  - Vérifié dans Chromium : sans geste, rien pendant 3 s puis le film ; souris à 0,3 s, film à 0,6 s ; défilement à la molette et au doigt, film affiché image par image ; décodage bloqué, lecteur vidéo sur le film en mémoire, un seul téléchargement. Lighthouse sur une copie locale : accueil 0,7 Mo sans compression (au lieu de 4 Mo).
- **« Des champs de formulaire n'ont pas d'intitulé » (`_gotcha`, /contact/)** : c'est le champ piège anti-robots, invisible. Il a maintenant son intitulé (« Laissez ce champ vide ») et est caché à tous dans un bloc `aria-hidden` ; il piège toujours les robots.
- **« Esthétique automobile » absent du titre de l'accueil** : titre « Vitres teintées & esthétique automobile, Vouvray | SOLAR CAR 37 » (63 caractères), titre principal « SOLAR CAR 37 — Vitres teintées & esthétique automobile près de Tours », description qui commence par « Esthétique automobile à Vouvray, près de Tours » (157 caractères). Detailing, covering et les autres prestations restent nommés juste en dessous.
- **Titre trop long (page Tesla Model 3, 68 caractères)** : « Vitres teintées Tesla Model 3 près de Tours | SOLAR CAR 37 » (58) ; le prix reste dans la description.
- Non repris : « requêtes de blocage du rendu » et « CSS inutilisé » (0,2 s chacune au mieux selon Google, note de vitesse déjà à 99/100).

## 12 décembre 2026 — Logo des e-mails lisible en mode sombre, devis à jour d'un RDV fait dans Abby

- **Logo des e-mails** : sur iPhone en mode sombre, Gmail inverse les couleurs du message mais pas les images. Le bandeau noir devenait clair, et le texte blanc « SOLAR CAR » disparaissait (blanc sur blanc). Le logo a maintenant **son propre fond noir arrondi** dans l'image : il reste lisible dans tous les cas. En mode normal, rien ne change. Tous les e-mails clients sont concernés : RDV, devis, cartes, campagne.
- **Devis à jour d'un RDV fixé, fait dans Abby** : dans « Prévenir le client », le devis joint n'est plus le PDF de l'atelier. C'est un **nouveau devis Abby**, avec son numéro Abby et la mise en page Abby. Il contient les prestations du moment, la remise, le déjà réglé et le reste à payer, et la mention « Devis mis à jour pour votre rendez-vous du … : il remplace le devis N° … ».
- **Brouillon tant qu'on regarde** : « le voir », « Voir l'e-mail » et l'aperçu envoyé à l'atelier montrent un brouillon Abby, sans numéro. Le devis n'est **validé dans Abby qu'au moment d'« Envoyer la mise à jour au client »**. Si Abby refuse, rien ne part au client.
- Renvoyé sans changement, c'est le même devis : pas de doublon dans Abby. Si le RDV change encore, un nouveau devis Abby est fait, et il remplace le précédent. Sur la fiche RDV : « Le client a reçu le récapitulatif à jour le …, avec le devis D-… (Abby) ».
- Les autres devis passaient déjà par Abby : éditeur de devis, aperçu, relance, « RDV fixé + acompte ». Sans clé Abby, l'atelier refait son propre PDF, comme avant.

## 11 décembre 2026 — RDV fixé : remplacer par une prestation du catalogue, devis à jour joint à l'e-mail

- Dans « Modifier » d'une prestation, une liste **« Remplacer par une prestation du catalogue »** remplit le libellé, le détail et le prix. Les vitres sont au prix du véhicule du RDV : pour un SUV, « 2 vitres avant » est à 100 €. Le catalogue contient aussi le pare-brise, les feux teintés et les autres prestations. C'est le cas d'un client qui avait pris « vitres complètes » et ne fait finalement que l'avant.
- « Ajouter une prestation » propose le **même catalogue complet**. Avant, il ne proposait que les prestations atelier : phares, detailing…
- Une prestation remplacée reste celle réservée au départ, donc **la remise suit**. Par exemple, avec le code NOEL −15 %, la remise passe de 52,50 € à 15 €. **L'acompte déjà réglé est conservé** et déduit du nouveau total.
- **Devis à jour en PDF** : dans « Prévenir le client », la case « Joindre le devis à jour » est cochée d'office, et un lien « le voir » ouvre le PDF. Le devis porte la mention « Devis mis à jour pour votre rendez-vous du … : il remplace le précédent ». Il donne les nouvelles prestations, les remises, le total, ce qui est déjà réglé et le reste à payer, avec la mention « votre rendez-vous est maintenu ». Il garde le numéro du devis d'origine suivi de -2, -3… à chaque envoi. Sans devis d'origine, son numéro reprend le jour et l'heure du RDV.
- L'aperçu de l'e-mail affiche la pièce jointe, et l'e-mail précise que le devis à jour est joint. Rien ne part sans le bouton « Envoyer la mise à jour au client ».

## 11 décembre 2026 — RDV déjà fixé : modifier ou retirer les prestations d'origine, puis prévenir le client

- Sur la fiche d'un RDV, **chaque prestation se touche pour s'ouvrir** (crayon) : libellé, détail, prix et durée du RDV dans l'agenda. Avant, seules les prestations ajoutées à l'atelier pouvaient se retirer ; maintenant celles réservées au départ aussi (ex. « vitres complètes » qui deviennent « vitres avant »). La dernière prestation ne se retire pas : on la modifie, ou on annule le RDV.
- **Le total et le reste à régler suivent**, ce qui est déjà payé ne bouge pas. Si le client a déjà payé plus que le nouveau total, la fiche affiche le **trop-perçu** à rendre (ou à garder en avoir avec son accord).
- **La remise suit** : un pourcentage (code promo, Premium, partenaire) est recalculé au prorata, un parrainage garde son montant. Un champ « Remises du RDV » permet de taper le montant voulu (0 : aucune).
- **L'agenda Google suit** : titre (« RDV Vitres teintées Avant — … »), durée (blocs replacés), et un encadré « Prestations modifiées à l'atelier » sous la description (toutes les lignes, nouveau total, déjà réglé, reste ou trop-perçu, et chaque changement avec sa date).
- **Rien ne part tout seul** : la carte « Prévenir le client » réapparaît, avec « Voir l'e-mail avant l'envoi ». L'e-mail dit « avec les prestations modifiées » et montre le trop-perçu s'il y en a un. L'historique des changements reste visible sur la fiche (« Modifié à l'atelier »).
- Une page restée ouverte pendant qu'un autre changement est fait est refusée (« Le rendez-vous a changé entre-temps ») : rien n'est modifié deux fois.

## 11 décembre 2026 — Certificat de garantie « Phares + PPF » : film garanti 10 ans

- **Nouveau certificat** pour la rénovation de phares protégée par un film PPF transparent. Il est proposé dans « Papiers et photos » sur un RDV de rénovation de phares, et sur la fiche client (« Garantie phares + PPF ») pour une pose sans RDV.
- **Formulaire** : client et véhicule (repris de la fiche), date de pose, optiques traitées (phares avant gauche et droit cochés d'office, feux arrière au choix), « Optiques rénovées avant la pose », marque et référence du film (facultatif, reprise d'office au certificat suivant), remarques.
- **PDF « Certificat de garantie »** : le film posé, les optiques traitées, l'encadré « Garantie 10 ans — Sur le film de protection, valable du … au … inclus », ce que le film couvre (jaunissement, craquelures, bulles, décollement, perte de transparence), ce que la garantie ne couvre pas, les conditions (film remplacé gratuitement à l'atelier sur présentation du certificat), l'entretien, la signature de l'atelier. Référence GP-AAAAMMJJ-PLAQUE.
- Même aperçu et même envoi que les autres certificats : e-mail « Votre certificat de garantie — phares » avec le PDF joint, rien ne part sans l'aperçu. Les textes de la garantie sont dans `content/pricing.js` (`headlightFilm`).
- Sur la fiche d'un RDV, un lien discret « Autre certificat » permet de faire un certificat que les prestations du RDV ne prévoyaient pas (vitres, feux, phares).

## 11 décembre 2026 — Pages locales : 50 communes de plus (79 pages en tout)

- **50 nouvelles pages « Vitres teintées <commune> »**, chacune avec son accroche, son trajet (les routes de l'itinéraire calculé, dans l'ordre), sa section et ses questions : les neuf communes jusque-là seulement listées (Chançay, Chanceaux-sur-Choisille, Reugny, Noizay, Larçay, Azay-sur-Cher, Mettray, Pocé-sur-Cisse, Limeray), 28 communes de Touraine (La Ville-aux-Dames, La Membrolle-sur-Choisille, Cerelles, Nouzilly, Saint-Antoine-du-Rocher, Villedômer, Auzouer-en-Touraine, Saint-Ouen-les-Vignes, Athée-sur-Cher, Chargé, Truyes, Cormery, La Croix-en-Touraine, Civray-de-Touraine, Semblançay, Savonnières, Monts, Sorigny, Saint-Branchs, Artannes-sur-Indre, Neuillé-Pont-Pierre, Cinq-Mars-la-Pile, Saint-Étienne-de-Chigny, Azay-le-Rideau, Sainte-Maure-de-Touraine, Chinon, Bourgueil, Descartes) et 13 villes plus loin (Montrichard, Onzain, Vendôme, Montoire-sur-le-Loir, Château-du-Loir, Vineuil, Romorantin-Lanthenay, Saumur, Châtellerault, La Flèche, Le Mans, Poitiers, Orléans). Les villes à plus d'une demi-heure disent dès la première phrase que l'atelier est à Vouvray.
- **Pas 100 de plus** (demande de l'atelier) : au-delà, il ne reste que des villages où personne ne cherche « vitres teintées + nom du village », et des dizaines de pages presque vides feraient déclasser tout le site (pages satellites). 16 communes de plus sont listées sans page sur `/zones-intervention/` (Lussault-sur-Loire, Villandry, Chenonceaux, Saint-Aignan, Loudun…).
- `/zones-intervention/` : les 79 communes sont rangées en trois groupes (moins de 20 min, 20 à 40 min, 40 min et plus).
- **Blois corrigé** : 66 km et 42 min (au lieu de 54 km et 36 min). L'ancien itinéraire quittait l'A10 par un portail de service du péage de Monnaie, où il n'y a pas de sortie ; le texte du trajet est réécrit. Les 28 autres pages existantes ne changent pas (mêmes distances, mêmes routes).
- **Téléphone** : sur toutes les pages de communes, le tableau des prix dépassait de l'écran de 23 px (ligne Tesla Model 3, deux prix sur une ligne) et la page glissait de côté. Les deux prix passent sur deux lignes sous 520 px.
- Listes de communes plafonnées ailleurs : 16 liens (au lieu de toutes les pages) sous les prix de `/vitres-teintees/`, 30 communes dans les données structurées de l'atelier, 20 dans celles des pages « … à Tours ». Pied de page inchangé (10 communes).
- Technique : `content/zones-more.js` (les 50 pages), `content/zones.js` (liste simple, Blois), `mainTowns` et les trois groupes dans `src/templates/pages.js`. Cartes : `scripts/map/overture.py` prend la dernière version d'Overture Maps (celle du 23 septembre n'existe plus) et sait ne lire que les lignes d'une zone ; `scripts/map/towns.py` couvre du Mans à Poitiers et d'Angers à Orléans, part du carrefour le plus proche relié à l'atelier, et ignore les voies de service qui touchent une autoroute ; `scripts/map/base.py` allège le fond de carte au-delà de 75 km. `content/zones-data.js`, `zones-rivers.js` (Sarthe, Clain, Creuse, Sauldre…) et `zones-base.js` (3,4 Mo, lu à la construction seulement) sont régénérés.

## 11 décembre 2026 — Réservation : panneau « Paiement sécurisé » sous le bouton « Payer »

- Sur `/reservation/`, la ligne de texte grise sous le bouton « Payer » devient un panneau au style du site : liseré doré, petite carte bancaire dessinée avec son cadenas, titre « Paiement *sécurisé* », « Traité par Stripe : aucune donnée bancaire ne passe par ce site. », les logos des cartes acceptées (CB, Visa, Mastercard), « Apple Pay · Google Pay », puis trois repères : connexion chiffrée, reçu par e-mail, rendez-vous confirmé aussitôt. Un reflet traverse le panneau de temps en temps (coupé si l'appareil demande moins d'animations).
- Deux versions dans la journée avant celle-ci : un cadre en pointillés « Paiement 100 % sécurisé » (commit 7e642be), trop proche de l'encadré d'un concurrent, puis un panneau plus simple (054dca8) ; l'atelier a demandé plus de dessin.
- American Express n'y figure pas : rien ne permet de vérifier d'ici que le compte Stripe de l'atelier l'accepte. Il s'ajoute dans `CARD_MARKS` (`src/templates/pages.js`) une fois la chose confirmée dans Stripe (Paramètres → Moyens de paiement → Cartes).
- Technique : `paySafe()` dans `src/templates/pages.js`, styles `.paysafe` dans `src/styles/main.css`. Dessins en SVG dans la page, aucune image ni script en plus. Les pages carte cadeau et Premium gardent leur ligne de texte.

## 10 décembre 2026 — Fenêtre Premium réduite sur téléphone, page d'essai « en chapitres », constat Cloudflare

- **Fenêtre Premium sur téléphone** : la carte qui glisse à mi-page (vitres teintées, detailing, covering, déchromage, ciel étoilé) devient une ligne fine au-dessus de la barre « Appeler / Itinéraire / Devis » : l'offre, « Voir la carte », la croix. 54 px de haut au lieu de 177 px (mesuré sur un écran de 390 px). Elle descend avec la barre au-dessus du pied de page. Sur ordinateur, rien ne change.
- **Page d'essai « vitres teintées en chapitres »** : `/design/vitres-teintees-chapitres/` (adresse cachée, `noindex`, hors plan du site, hors données structurées). Même contenu que `/vitres-teintees/`, présenté autrement : sommaire collé sous l'en-tête qui suit la lecture (Prix, Le film, Teintes, La loi, Bénéfices, La pose, Réalisations, Questions) avec une ligne d'avancement ; explications en blocs à déplier ; suite des longs textes sous « Lire la suite » (tout reste dans le HTML) ; trois bandes de photos de réalisations entre les chapitres (Cayenne Coupé, A7 Sportback, C 63 Break et A 45), chacune avec le lien vers sa page ; sur téléphone, les étapes de la pose, les teintes et les réalisations se font glisser de côté. 25 écrans de téléphone au lieu de 31, 18 images au lieu de 12. La page actuelle `/vitres-teintees/` n'est pas touchée.
- Technique : `servicePage(ctx, s, { chapters })` et `CHAPTER_PLANS` dans `src/templates/pages.js` ; styles et script de l'essai dans la page elle-même (`src/templates/chapters-assets.js`), rien n'est ajouté à la feuille de style ni au script du site tant que le format n'est pas retenu.
- **Cloudflare Web Analytics** : constat, sans changement durable. Aucune mesure n'est enregistrée pour `www.solarcar37.fr` depuis le 17 novembre (le compte ne liste que `solarhome37.fr`, le réglage « rum » de la zone est sur `off`). Le script a été retiré une vingtaine de minutes (commit 7cb64c0) puis remis : sans lui, le réseau de Cloudflare injecte son propre script avec le même jeton, que la Content-Security-Policy bloquait alors (erreur dans la console). Le jeton d'API de l'atelier ne peut pas créer le site Web Analytics : la réparation se fait dans le tableau de bord, marche à suivre dans `docs/STATISTIQUES.md`. Le compteur de visites du site (page `/stats` du serveur de réservation) n'est pas concerné.

## 10 décembre 2026 — Certificat de pose : l'e-mail suit la fiche du client, et la date de pose au choix

- **Bug corrigé (Max Roucheau)** : le certificat gardait l'adresse e-mail (et le téléphone) tapés au premier enregistrement ; changer l'e-mail sur la fiche du client ne changeait pas l'envoi. Désormais le certificat suit la fiche : l'adresse, le téléphone et le nom repris de la fiche sont ceux de la fiche **actuelle** (formulaire, PDF, aperçu, envoi). Une adresse tapée exprès sur le certificat, différente de la fiche, reste celle du certificat. Les certificats déjà faits suivent la fiche pour l'e-mail et le téléphone (leur nom ne change pas).
- **Date de pose** : nouveau champ « Date de pose » dans les deux certificats (vitres et feux), sous le véhicule. D'office : le jour du rendez-vous (aujourd'hui pour un certificat sans RDV ; pour un certificat déjà fait, le jour qu'il imprimait). Elle est imprimée partout sur le PDF (« posées le … », signatures, référence CP-AAAAMMJJ-…) et affichée sur la fiche du RDV (« pose du … »), la fiche du client et l'aperçu. Un jour qui n'existe pas ou à plus d'un an est refusé, rien n'est changé.
- Décharge acceptée après la date de pose choisie (certificat rempli après coup) : le PDF dit « Décharge acceptée avant la pose du … » plutôt qu'une date postérieure à la pose.

## 10 décembre 2026 — Certificat sans RDV depuis la fiche client, et devis « RDV fixé + acompte » en un seul e-mail

- **Certificat de pose sans rendez-vous** : sur la fiche d'un client, nouvelle carte « Certificats de pose » (bouton « Certificat de pose » en haut de la fiche) : « Certificat vitres teintées » ou « Certificat feux teintés », pour une pose qui n'était pas dans l'agenda. Le véhicule se choisit quand le client en a plusieurs ; le formulaire est le même qu'après un RDV (prérempli avec le client et le véhicule), avec le même PDF, le même aperçu et le même envoi. Le certificat a sa petite page (« Papiers ») et peut être supprimé. La carte liste aussi les certificats faits sur les RDV du client. Rien n'est créé dans l'agenda ni dans le chiffre du mois.
- **Devis « RDV fixé + acompte »** : troisième choix dans l'éditeur de devis (« Avec le devis »), à côté de « Il réserve en ligne » et « Devis seul ». Vous choisissez la date et l'heure (au choix, même hors horaires en cochant « Garder ce créneau »). À l'envoi, le créneau (la durée du devis) est bloqué dans l'agenda et le client reçoit **un seul e-mail** : le message, « Voir mon devis en ligne », l'encadré « Votre rendez-vous » (la date, l'adresse) et le bouton « Régler l'acompte de X € » (valable 24 h ; ensuite le créneau est libéré). Payé : le rendez-vous est confirmé et le devis passe en « Validé », comme une réservation en ligne. Carte cadeau, code promo et remise du devis comptent ; une carte qui couvre l'acompte confirme tout de suite.
- Renvoyer ce devis avec une autre date annule le premier créneau et son lien ; un devis dont l'acompte est déjà réglé ne se renvoie plus (le rendez-vous se change depuis sa fiche). Si l'e-mail ne part pas, le créneau est libéré.
- Le message proposé dit la date (« Comme convenu, nous vous réservons le **vendredi 22 janvier à 9 h** : pour confirmer ce rendez-vous, il vous suffit de régler l'acompte… »). L'aperçu du devis et « Voir l'e-mail exact » montrent le rendez-vous et le bouton.
- La page du devis du client (www.solarcar37.fr/devis/) montre le rendez-vous réservé et le bouton « Régler l'acompte » tant que le lien est valable ; une fois expiré, le client peut de nouveau choisir lui-même un créneau.
- Sur une demande, nouvelle tuile « Devis + RDV fixé + acompte » qui ouvre l'éditeur dans ce mode.

## 10 décembre 2026 — Factures : « Mettre à jour depuis Abby », et la carte cadeau acceptée par Abby

- **Bug corrigé** : le brouillon de facture d'un RDV réglé en partie avec une carte cadeau (ou un crédit partenaire, ou « Autre » sur une facture sans RDV) était refusé par Abby (« Les informations de la facture n'ont pas pu être écrites dans Abby : Validation failed »). Abby demande le nom du moyen de paiement « autre » (`otherPaymentMethod`) : il est maintenant envoyé (« Carte cadeau », « Crédit partenaire », « Autre »). Ce n'étaient pas les prestations ajoutées sur la facture.
- **« Mettre à jour depuis Abby »** (onglet Factures) : relit dans Abby les factures pas encore payées (celles des RDV et celles sans RDV) et met l'appli à jour : validée dans Abby (son numéro, son total), marquée « Payée » dans Abby (« acquittée » ici), annulée, brouillon supprimé dans Abby (à refaire depuis la fiche). 15 factures par appui, les plus récentes d'abord.
- La page d'une facture relit aussi Abby à l'ouverture, jusqu'à ce qu'elle soit payée (avant : seulement tant qu'elle était en brouillon).
- Sur la fiche du RDV : une facture payée dans Abby alors que le solde n'est pas noté dans l'appli le dit (« Payée dans Abby, mais 260 € ne sont pas encore notés ici : encaissez le solde »), pour la caisse et le chiffre du mois.
- Liste des factures : « acquittée » passe avant « envoyée » ; « annulée » quand Abby l'a annulée.

## 10 décembre 2026 — Nouveau RDV : confirmation avant l'envoi, « Modifier le rendez-vous », devis rédigé tout seul, codes et cartes à toucher

- **Confirmation avant l'envoi** : « Enregistrer et envoyer » (et le bouton du bas) demandent d'abord « Envoyer ce rendez-vous au client maintenant ? Vérifiez avant : la carte cadeau, le code promo, la remise et l'acompte. » Rien ne part sans ce deuxième « OK ». (Cas de Lucas Échevin, envoyé sans sa carte ni sa remise.)
- **« Modifier le rendez-vous »** sur la page d'un RDV en attente de paiement (ou d'acompte programmé) : le formulaire « Nouveau RDV » s'ouvre rempli (client, prestations, prix, date, heure, mode, code, remise, carte). « Enregistrer et envoyer » annule l'ancien lien (le créneau et la carte sont libérés), crée le nouveau et envoie au client le rendez-vous corrigé : « Voici votre rendez-vous corrigé… Le lien de paiement envoyé précédemment n'est plus valable : merci d'utiliser celui de cet e-mail. » Déjà payé entre-temps : rien n'est remplacé.
- **Devis rédigé automatiquement** : un RDV créé depuis « Nouveau RDV » sans devis crée sa fiche dans « Devis » (numéro D-AAAAMM-NNNN), avec les prestations, leurs prix, la remise, le code promo, la carte cadeau et l'acompte du RDV, reliée au rendez-vous (« Lien de paiement envoyé », puis « Validé » au paiement). Rien n'est envoyé en plus au client ; le devis peut être ouvert, téléchargé ou envoyé ensuite. Corrigé avec « Modifier le rendez-vous » : le même devis est réécrit (pas de doublon). Un RDV qui répond déjà à un devis (ou à une demande du client) n'en crée pas d'autre. Ces devis ne comptent pas dans les demandes de devis du mois ni dans le taux de transformation.
- **Codes promo et cartes cadeaux à toucher** : sous « Code promo », les codes en cours (ex. « NOEL · −15 % ») ; sous « Carte cadeau », les cartes actives du client, aussi quand son e-mail est tapé à la main. Un toucher remplit le champ et recalcule le récapitulatif, un second toucher l'enlève. Les codes réservés aux membres Premium (appliqués tout seuls) et les codes épuisés ne sont pas proposés.

## 9 décembre 2026 — Guides : réponse courte en tête, réalisations, titres calés sur les recherches

Suite à la lecture de l'export Search Console du 16 novembre au 7 décembre (détail dans
`docs/SEO-SUIVI.md`, « Lecture du 9 décembre »).

- **« En bref » en tête de huit guides** (loi, pourcentage de teinte, prix, film nano-céramique,
  feux teintés, phares jaunis, ciel étoilé, polissage) : trois ou quatre lignes qui donnent la
  réponse et les prix déjà publiés, avec un lien vers la prestation. Champ `brief` dans
  `content/guides.js`, rendu par `guidePage` (`src/templates/pages.js`).
- **Réalisations de l'atelier sous chaque guide** : les voitures de la même prestation, en photos,
  avec le lien vers leur page (les guides ne menaient pas aux pages des réalisations).
- **Ciel étoilé** (premier sujet du site dans Google) : liens vers la prestation, le simulateur, la
  BMW Série 2 et l'Audi S1 ; « près de Tours » dans la description ; section et question « Kit à
  poser soi-même ou pose en atelier ? » ; grand titre « comment ça marche, combien ça coûte ? ».
- **Loi** : titre « Loi vitres teintées : 70 % à l'avant, amende 135 € », intertitres en forme de
  questions (pourcentage à l'avant, amende, vitres arrière, dérogations). Chiffres de
  `content/regulation.js`, inchangés.
- **Pourcentage de teinte** : le mot « pourcentage » dans le titre et le premier intertitre.
- **Polissage** : « lustrage » dans le titre et le grand titre (c'est le mot que tapent les clients).
- **Tesla Model 3** : « près de Tours » au lieu de « à Tours » dans le titre (l'atelier est à Vouvray).
- Guide des feux : la recommandation qui citait « une simulation » parle maintenant d'une photo
  (le simulateur des feux a été retiré le même jour).

## 9 décembre 2026 — Simulateurs 3D des vitres teintées et des feux teintés retirés

Demande de l'atelier : trop gadget, lents à charger, pas assez de voitures. Le simulateur 3D du
ciel étoilé reste.

- **Vitres teintées** : le simulateur photo seul (type de véhicule, vitres en doré, prix aussitôt).
  Plus de bouton « Simulateur 3D » ni « Voir en 3D ».
- **Feux teintés** : à la place du simulateur, un bloc « Tarifs des feux teintés » (vinyle fumé
  arrière, avant, les deux ; PPF teinté sur devis ; rappel de la réglementation ; « Prendre RDV »).
  Le bouton du haut de page devient « Voir les tarifs ». Des images des deux intensités viendront
  de l'atelier.
- Textes mis à jour partout où ces simulateurs étaient cités (guides loi, feux, prix, teinte, film,
  FAQ, page Peugeot 206, descriptions pour Google) : les teintes se comparent à l'atelier,
  échantillons posés sur la vitre.
- Retirés : `src/js/sim/tint.js`, `src/js/sim/lights.js`, les aperçus `sim-tint-*` et `sim-lights-*`.
  `scripts/render-tint-shades.mjs` (teintes du dossier partenaire) ne peut plus tourner tel quel :
  ses six images sont conservées dans `booking/assets/`.

## 9 décembre 2026 — Nouveau RDV : les cartes cadeaux du client à toucher, déduites partout

- « Nouveau RDV » pour un client du fichier : sous « Carte cadeau », ses cartes actives (code · solde) ; un toucher remplit le champ, plus besoin de chercher le code (au choix du client, ou ouvert depuis sa fiche ou un devis).
- La carte se déduit tout de suite : le récapitulatif montre la carte, le reste à payer, l'acompte en ligne (la carte le règle d'abord) et ce qui reste à l'atelier ; le message rédigé dit « Votre carte cadeau de 20 € est déduite : il reste 337 € » et des montants justes ; l'aperçu de l'e-mail aussi. Une carte inconnue est signalée.

## 9 décembre 2026 — Pare-brise irisé : couleur « Bleu »

- Film irisé de pare-brise : nouvelle couleur « Bleu » (après « Bleu-violet »), même film et même tarif (350 €). Partout où les couleurs sont proposées : simulateur du site, réservation en ligne, Nouveau RDV, devis, certificat de pose, guide des prix.

## 9 décembre 2026 — Onglet « Factures » : une facture sans RDV, rédigée dans l'appli

- Nouvel onglet « Factures » (dans « Plus » sur le téléphone, et « Nouveau → Nouvelle facture ») : une facture sans rendez-vous (un produit vendu, un travail convenu sur place…), rédigée ici au lieu d'aller dans Abby. Le client du fichier (ou un nouveau, ajouté au fichier), le véhicule, le jour de la prestation, les lignes (désignation, description, quantité, prix ; une prestation du catalogue met son prix toute seule), une remise, ce qui est déjà réglé (moyen, montant, jour), l'en-tête et une mention. Le total se calcule en direct.
- Ensuite, les mêmes étapes qu'une facture de RDV : « Créer le brouillon dans Abby » (le client retrouvé ou créé dans Abby), « Voir le brouillon (PDF) », « Valider la facture » (son numéro pour de bon, les paiements notés dans Abby : acquittée), « Envoyer la facture au client » (son PDF Abby). Sans TVA (art. 293 B du CGI), comme les autres.
- La liste : les factures sans RDV et celles des RDV (faites depuis leur fiche), avec leur numéro, leur total et leur état (à faire, brouillon Abby, validée, acquittée, envoyée).

## 8 décembre 2026 — Fermetures exceptionnelles annoncées sous les horaires

Mise en ligne le 8 décembre 2026 (accord de l'atelier).

Raison : la fiche Google enregistre des fermetures exceptionnelles (du 23 décembre 2026 au
3 janvier 2027, puis les 29 mars, 6 mai et 17 mai 2027) et le site n'affichait que les horaires
habituels. Règle de `docs/SEO-LOCAL.md` : la fiche et le site disent la même chose.

- **Liste des fermetures** dans `content/site.js` (`closures` : premier jour, dernier jour,
  libellé facultatif ; `closureNoticeDays` : 30). Dates lues sur la fiche le 8 décembre et
  confirmées par l'atelier le même jour, avant la mise en ligne. Une date illisible, une fin
  avant le début ou deux fermetures qui se chevauchent arrêtent le build (`closuresOf`,
  `src/templates/pages.js`).
- **La prochaine fermeture s'affiche sous les horaires**, partout où ils sont affichés : pied de
  page (toutes les pages), carte « Nous joindre » de `/contact/`, bloc « L'atelier » (accueil,
  prestations, `/atelier-vouvray/`, `/contact/`, `/zones-intervention/`). De 30 jours avant le
  premier jour jusqu'au dernier jour, puis plus rien : « Fermé du 23 décembre au 3 janvier
  inclus », « Fermé jusqu'au 3 janvier inclus » pendant la fermeture, « Fermé le 6 mai
  (Ascension) », « Fermé aujourd'hui (Ascension) ».
- **Le choix se fait dans le navigateur du visiteur**, d'après le jour à Paris
  (`src/js/closures.js`, appelé en tête de `src/js/main.js`) : le site n'a pas à être reconstruit
  pour que l'annonce paraisse ou disparaisse. La liste voyage dans `<body data-closures>` ; les
  lignes d'horaires portent `data-hours`. Aucun script en ligne ajouté : la politique CSP ne
  change pas. Sans JavaScript, les horaires habituels restent affichés, sans l'annonce.
- **Données structurées** : `specialOpeningHoursSpecification` sur l'entreprise, à côté de
  `openingHoursSpecification` (une entrée par fermeture, `validFrom`, `validThrough`, `opens` et
  `closes` à 00:00, la forme que Google documente pour « fermé toute la journée »).
- **Vérifié** dans Chrome (horloge simulée) : affichage et disparition à 11 dates entre le
  22 novembre 2026 et le 18 mai 2027, minuit à Paris compris, navigateur réglé sur Los Angeles et
  Auckland ; aucun décalage de mise en page ajouté (CLS 0 avec et sans la ligne sur l'accueil,
  `/contact/` et `/atelier-vouvray/`, téléphone et ordinateur).
- `content/lastmod.json` : les 15 pages dont le contenu principal porte les horaires.
- La réservation n'est pas touchée : ses créneaux viennent de l'agenda Google, et elle ferme déjà
  les jours fériés (`booking/schedule.js`).

## 8 décembre 2026 — Ciel étoilé : fourchette de prix ; premier relevé Search Console

Relevé et mesures : `docs/SEO-SUIVI.md` (« Relevé Search Console du 8 décembre 2026 »).

- **Ciel étoilé : de 990 à 1 490 €, utilitaires sur devis** (fourchette validée par l'atelier le
  8 décembre). `content/pricing.js` (`starlight.range`, `quoteOnly`), guide
  `/guides/ciel-etoile-voiture/` (titre, description, section « Le prix », question fréquente),
  page `/ciel-etoile/` (section prix, description, question fréquente, données structurées),
  simulateur (`src/templates/sims.js`, `src/js/sim/starlight.js` : « Sur devis » pour un
  utilitaire), lignes de prix courtes (`priceHint`, `src/templates/pages.js`). Le montant exact
  reste fixé par devis. Raison : le guide est la page la plus vue du site dans Google
  (1 697 impressions en 20 jours, position 10) et presque personne ne clique (3 clics).
- **« Film solaire »** dans l'introduction de `/vitres-teintees-tours/` et dans la phrase de prix
  des pages de communes (`content/zones.js`) : « pose film solaire tours » était en position 54
  et la page n'employait pas le mot.
- **Search Console** se relève par le navigateur de l'atelier (export vers Google Sheets) : le
  branchement dans Adspirer est réservé à leur formule payante. `docs/PROMPT-MASTER-SEO.md`.

## 7 décembre 2026 — Vitesse : emblème du décor retiré, avis Google sans la bibliothèque Maps

En ligne le 7 décembre 2026 (accord de l'atelier). Mesures : `docs/SEO-SUIVI.md`.

- **L'emblème qui tournait en arrière-plan est retiré.** Il obligeait le navigateur à redessiner
  une grande surface à chaque image (sur le poste de mesure, sans carte graphique : 21 – 24 images
  par seconde avec, 57 – 60 sans, mobile simulé). `src/templates/pages.js` (`CREST`),
  `src/js/ambient.js` (`buildCrest`), `src/styles/main.css` (bloc « crest »),
  `public/img/saisons/bonnet.svg`. Le voile, le reflet, la poussière et la neige de saison restent.
  Pour le remettre : annuler le commit `f315cdf`.
- **Note et avis Google** : demandés directement à Google (Places API (New), une requête) au lieu
  de charger la bibliothèque Maps (8 scripts, environ 340 Ko) sur les 34 pages concernées. La
  bibliothèque reste en secours : garder « Maps JavaScript API » et « Places API (New) » sur la
  clé. `src/js/reviews.js`, `content/site.js`.
- **Contrôle SEO** (`scripts/seo-audit.mjs`) : les photos avant/après, dont le cadre a un format
  fixe, ne sont plus signalées « sans dimensions ».

## 7 décembre 2026 — Référencement : les six actions du relevé du 6 décembre

En ligne le 7 décembre 2026 (accord de l'atelier). Détail et mesures : `docs/SEO-SUIVI.md`.

- **Bandeau promotionnel sans saut de page** (CLS mobile de 0,11 à 0 sur les pages témoins, mesuré
  avec le bandeau de Noël). Sa place est faite d'un coup, le défilement décalé d'autant dans la
  même image, puis la page remonte pour le montrer ; sur les pages suivantes de la visite, la place
  est réservée avant le premier affichage (script dans l'en-tête de chaque page, bandeau gardé
  douze heures dans le navigateur). `src/js/main.js` (`bandRoll`, `showBand`), `src/styles/main.css`,
  `src/templates/pages.js` (`bandScript`). Le film de l'accueil ignore ce défilement
  (`src/js/film.js`, classe `band-roll`) : la version nette attend toujours le premier vrai
  défilement du visiteur.
- **Correction du bandeau après la mise en ligne** : Lighthouse relevait encore 0,124 sur
  `/reservation/`, deux passages sur trois. Quand le navigateur est occupé, le premier pas du
  glissement tombait dans la même image que la mise en place, et Chrome comptait toute la hauteur
  du bandeau. `bandRoll.glide` laisse maintenant passer une image avant de bouger, et `hide` retire
  la place dans une image à part. Mesuré sur le site après correction : CLS 0 sur les sept pages
  témoins (cinq passages sur `/reservation/`).
- **Pages « Tours » mieux liées** : `/covering-tours/` et `/detailing-tours/` dans le pied de page,
  sur l'accueil et sur la page des zones.
- **Données structurées** : `AutomotiveBusiness` à la place de `AutoBodyShop` ; l'entreprise décrite
  sur les pages de prestations (`localBusiness(ctx, true)`).
- **Mots des clients** : « vitres fumées », « film anti-chaleur », « phares opaques », « lustrage »,
  là où ils sont exacts.
- **Nouvelle page `/traitement-ceramique/`** (`content/landings/traitement-ceramique.js`,
  `local: false` : listée avec les prestations). Faits déjà présents sur le site uniquement, « sur
  devis ». À relire par l'atelier.
- **`llms.txt`** produit au build (`scripts/render.mjs`).

## 6 décembre 2026 — Logo des e-mails rétabli

- Le logo en tête des e-mails (clients, atelier, notifications) ne s'affichait plus : son adresse
  (`R.api/atelier/logo.png`, l'adresse technique workers.dev) renvoyait vers atelier.solarcar37.fr,
  et le robot d'images des messageries (proxy de Gmail…) ne suit pas toujours une redirection ni
  les contrôles du domaine. L'adresse technique sert de nouveau elle-même le logo et les icônes
  (`BRAND_ASSET`, booking/atelier.js) ; le reste de l'espace atelier y renvoie toujours vers
  atelier.solarcar37.fr. Les e-mails déjà envoyés retrouvent leur logo.

## 6 décembre 2026 — Pages de test de l'accueil retirées

- Les deux prototypes (« chiffon magique », « film poids plume ») n'ont pas été retenus par
  l'atelier : `/design/accueil-tests/` est retiré du site, avec ses sources. L'accueil garde son
  film, allégé au lancement le 5 décembre.

## 6 décembre 2026 — Deux pages de test pour l'accueil (adresse cachée)

- `/design/accueil-tests/` : deux prototypes à essayer en conditions réelles, sans toucher à
  l'accueil. v1 « Le chiffon magique » : la voiture poussiéreuse, essuyée au doigt ou à la souris,
  deux images (environ 0,2 Mo). v2 « Le film poids plume » : le film actuel en 139 images légères
  sur un canvas (1 Mo à l'arrivée, environ 4 Mo en tout), sans vidéo à décoder.
- Pages cachées : rien n'y mène, `robots.txt` interdit `/design/`, `noindex`. Détails et commandes : `design/accueil-tests/LISEZMOI.md`.

## 5 décembre 2026 — Film d'accueil plus léger au lancement

- La version nette du film n'est plus téléchargée dès l'arrivée sur un ordinateur (25 à 44 Mo dans
  les premières secondes de chaque visite) : elle part au premier défilement, comme sur téléphone.
  Une visite qui reste sur le premier écran ne charge que la version légère (4 Mo).
- Taille de la version nette selon l'appareil : 4K seulement avec 8 Go de mémoire et 8 cœurs au
  moins, 1080p au plus avec 4 Go ou moins, sinon 1440p ; téléphones : 1080p seulement en connexion
  rapide avec 6 Go au moins, sinon 720p.

## 5 décembre 2026 — La note Google en haut des pages des villes et des pages Tours

- Sous les boutons des 26 pages des communes et des pages detailing / covering Tours : « 5,0 ★★★★★
  304 avis Google », chargés en direct depuis Google à la visite (src/js/reviews.js, showRating),
  lien vers les avis. Sans réponse de Google, le lien « Voir nos avis Google » reste. Jamais un
  chiffre écrit par le site.
- Une seule demande à Google par page : la ligne du haut et le bloc d'avis plus bas la partagent.
  Elle part une fois la page chargée (plus seulement quand on descend jusqu'aux avis).

## 4 décembre 2026 — RDV sans prestation depuis un devis, avec confirmation au client

- Page d'un devis : bouton « RDV sans prestation » (à côté de « RDV + lien d'acompte » / « Caler le rendez-vous ») : le client, son e-mail et un motif sont déjà remplis ; date, heure, durée (30 min par défaut). Le créneau est bloqué dans l'agenda, sans prix ni acompte.
- La confirmation au client (cochée d'office quand il a un e-mail) : « Comme convenu, je vous confirme notre rendez-vous à l'atelier [jour] à [heure]. », un mot en plus au choix, l'objet, la durée, l'adresse et l'itinéraire, et le rendez-vous à ajouter à son agenda (.ics). « Voir l'e-mail » avant (rien ne part). Le RDV est noté dans la discussion du devis.
- La page « RDV sans prestation » du menu « Nouveau » propose aussi l'envoi de la confirmation.

## 2 décembre 2026 — Dépôt du véhicule depuis le RDV

- Page d'un RDV : bouton « Dépôt du véhicule » en haut, et un encadré pour choisir le jour et l'heure (par défaut la veille à 18 h). Noté dans l'agenda comme « Dépôt — voiture · plaque — client », en temps libre : ce n'est pas un rendez-vous, il ne bloque aucun créneau. Changer l'heure déplace le même dépôt ; « Retirer le dépôt » l'enlève ; annuler le RDV retire aussi son dépôt.

## 2 décembre 2026 — Réalisations : un texte « ce que nous avons fait » sur chaque page

- Les 18 pages de réalisation ont leur texte (environ 300 à 350 mots, section « La réalisation »
  entre les photos et « La prestation en bref ») : ce qui a été fait sur la voiture, d'après sa
  fiche et ses photos seulement, puis la façon de travailler de l'atelier pour cette prestation,
  avec les mots que l'on cherche (le modèle, la prestation, Tours, Vouvray). Un angle différent
  pour chaque voiture d'une même prestation. Rien d'inventé : ni teinte posée, ni nombre
  d'étoiles, ni durée, ni marque du film de vitres teintées. Les pages passent d'environ 230 à
  540 mots. Textes : content/realisations-texts/<id>.js.

## 2 décembre 2026 — Icône du site (Google, onglets, téléphone)

- Le blason officiel, en grand, sur une tuile noire avec une légère lueur dorée : c'est l'icône que
  Google affiche à côté de « SOLAR CAR 37 » dans ses résultats (dans un rond), celle de l'onglet du
  navigateur et de l'écran d'accueil du téléphone. Avant : petit blason sur fond transparent, flou
  en 16 px. Fichiers : favicon.ico (16, 32, 48), favicon-32/48/96/192.png, apple-touch-icon.png,
  icon-192/512.png (« maskable »), faits par scripts/favicons.mjs.
- Adresses versionnées (?v=2) : les navigateurs et Google reprennent la nouvelle icône sans attendre.

## 1er décembre 2026 — SEO 2027 : réalisations, pages Tours, catalogue, six guides

Après l'analyse des concurrents de Tours (L'Atelier du Detailing 37, Sunglass Auto, AM Custom Car,
Zelyts) : SOLAR CAR est le seul à afficher ses prix et la réservation en ligne, et compte
304 avis Google à 5,0. Ce qui manquait : une page par chantier, des pages « detailing Tours » et
« covering Tours », plus de guides.

- **Une page par réalisation** (`/realisations/<slug>/`, 18 pages) : toutes les photos, ce qui a été
  fait, la prestation en bref (prix, immobilisation, réservation, garantie, d'après le catalogue),
  les autres réalisations du même service. Les cartes des réalisations mènent à leur page.
- **Pages Tours** : `/detailing-tours/` et `/covering-tours/` (environ 1 400 mots chacune) :
  venir de Tours (distances et temps de `content/zones-data.js`), forfaits, déroulé, entretien,
  réalisations, avis Google, questions. Sur devis, aucun prix inventé. Le grand titre dit
  « votre atelier à Vouvray » : rien ne laisse croire que l'atelier est à Tours. Reliées depuis
  leur page de service et depuis la page vitres teintées Tours.
- **Six guides** : prix du covering, covering ou peinture, toit noir en covering, detailing étape
  par étape, entretenir ses vitres teintées, protéger sa voiture en hiver (1 650 à 1 750 mots).
- **Données structurées** : catalogue détaillé des prestations (vitres teintées par forfait et
  type de véhicule, feux, phares, detailing, covering, déchromage, ciel étoilé).
- Le site passe de 66 à 92 pages ; aucun lien cassé.

## 1er décembre 2026 — Demander l'acompte d'un RDV, envoi programmé

- Page d'un RDV pris « tout sur place », rien encore réglé : encadré « Demander l'acompte » (30 % proposé, modifiable). L'e-mail au client reprend la réservation du rendez-vous, le récapitulatif des prestations, l'acompte à régler en ligne (Stripe) et le reste à régler à la réception du véhicule, avec les conditions de réservation et le droit de rétractation.
- « Voir l'e-mail avant l'envoi » (rien ne part), puis « Programmer l'envoi » (jour et heure, par défaut le prochain 8 h) ou « Envoyer maintenant ». Programmé, l'e-mail part tout seul à la minute dite ; le lien de paiement compte à partir de l'envoi. L'envoi prévu se voit sur la page du RDV, s'annule ou se remplace.
- Rien ne part si, entre-temps, le RDV est annulé ou passé, ou si un règlement est arrivé : l'atelier est prévenu.
- Payé : l'acompte s'ajoute au « déjà réglé » (« Acompte réglé en ligne (30 %) »), l'agenda note « Règlements depuis la réservation », notification « Acompte reçu ». Le RDV reste dans l'agenda, réglé ou non.

## 1er décembre 2026 — Accueil, lot du jour sans saut de page, story de Noël

- Accueil : les 6 tuiles de suivi des devis tiennent sur une ligne (« Validés » n'est plus seul sur une deuxième ligne depuis l'ajout de « Suivi J+7 ») ; 3 + 3 sur tablette.
- Campagnes : « Retirer » (lot du jour, validés, liste des destinataires) et « Remettre » ne rechargent plus la page en haut de la liste : la ligne s'efface, la page reste où elle était (la ligne suivante prend la place, une liste ouverte reste ouverte), un petit message confirme ; le suivant de la liste arrive en bas.
- Campagnes : les e-mails validés le matin partent tous avant 19 h (un passage en retard par hasard rattrape, quelques e-mails à la fois au plus) ; avant, il pouvait en rester un pour le lendemain.
- RDV avec carte cadeau et acompte en ligne (Clément) : la page du RDV en attente montre la carte (− 20 €), le reste à payer (337 €), l'acompte en ligne et ce qui reste à l'atelier ; l'e-mail au client montre la carte et « À régler à l'atelier » la déduit (avant : 269,90 € écrit au lieu de 249,90 €). Annuler le lien rend tout de suite la carte, pour refaire le RDV avec.
- Accueil : carte « E-mails programmés », ce qui partira tout seul, le plus proche d'abord : demandes d'acompte programmées (« Demander l'acompte »), liens d'acompte programmés (« Acompte plus tard »), cartes cadeaux envoyées à leur destinataire à une date, et les e-mails de campagne validés du jour (9 h – 19 h) ; chaque ligne ouvre sa page.
- Page d'un RDV en attente de paiement : « Renvoyer l'e-mail au client » (le même lien de paiement, les montants du jour, carte cadeau comprise, le nom corrigé) et « Voir l'e-mail » avant (rien ne part).
- RDV en attente de paiement dont les blocs ont été supprimés de l'agenda à la main : la page le dit (« Ce rendez-vous n'est plus dans l'agenda », ou « 1 bloc sur 2 manque ») et « Remettre les blocs dans l'agenda » les réécrit (le premier repris dans la corbeille de Google s'il y est encore, sinon recréé), même lien de paiement, carte cadeau toujours réservée ; payé, le RDV s'inscrit sur ces blocs.
- Aperçus d'e-mail (« Voir l'e-mail », « Aperçu de l'e-mail au client », suivi J+7, campagne, demande d'acompte, mise à jour de RDV, certificats) : ouverts par-dessus la page avec « Fermer » en haut, au lieu d'une nouvelle fenêtre (dans l'appli posée sur l'écran d'accueil du téléphone, elle n'avait pas de retour : il fallait fermer l'appli).
- Campagne : « Envoyer tout de suite à quelqu'un » (une adresse ; un client du fichier, ou un nouveau avec son prénom, ajouté au fichier) : l'e-mail part à l'instant avec sa carte cadeau, compté avec les autres ; jamais deux fois, jamais à quelqu'un qui a demandé à ne plus recevoir les offres.
- Appli : le message après un formulaire (« … envoyé », « Enregistré ») reste affiché quand la page se met à jour toute seule juste après.
- Devis : « Classer sans suite » d'un geste, à côté de « Envoyer la relance » (liste « À relancer » et page du devis) et sur la page de chaque devis en cours : plus de relance ; si le client répond un jour, la demande revient toute seule en « Réponse reçue ».
- Story Instagram/TikTok de Noël (1080 × 1920, 16 s) : le site en mode Noël dans un téléphone, la carte cadeau Noël, puis « −15 % avec le code NOEL ».

## 30 novembre 2026 — Campagnes e-mail, et la fiche Google via Metricool

- Nouvel onglet « Campagnes e-mail » : une offre à tout le fichier client, « Bonjour Prénom », une carte cadeau à son nom dans chaque e-mail, essai obligatoire, puis envoi tout seul (quelques e-mails toutes les 10 minutes de 9 h à 19 h, 60 par jour par défaut), pause, arrêt, suivi des cartes utilisées.
- Noël 2026 prêt en brouillon : −15 % avec NOEL jusqu'au 25 décembre + carte cadeau de 20 € au nom de chaque client, cumulable, valable jusqu'au 28 février 2027.
- Seulement les clients (jamais les prospects, CNIL), lien « Ne plus recevoir nos offres » dans chaque e-mail (et en un clic dans Gmail), interrupteur sur la fiche du client.
- Le lot du jour validé par l'atelier : notification à 7 h 30, « Retirer » (le suivant prend la place), « Valider » d'un geste ; rien ne part avant. « Qui a reçu l'e-mail » en direct, avec recherche ; pastilles sur l'accueil.
- Une seule carte cadeau par prestation : jamais deux cartes, ni une carte avec un bon d'achat J+7 ; toujours cumulable avec un code promo (en ligne et à l'atelier).
- Code NOEL et bandeau de Noël valables dès le 30 novembre (jour du lancement de la campagne), jusqu'au 25 décembre 23 h 59.
- Campagne : qui a cliqué (Réserver, Devis, Voir ma carte), le % de clics, « Ont cliqué » / « Pas encore cliqué » ; robots et vérificateurs de liens ignorés ; pas de pixel d'ouverture (CNIL, iPhone).
- En ligne : un code promo + une carte cadeau, cumulables ; le bon d'achat J+7 devient une carte cadeau de même code (case « Carte cadeau »).
- Panne du soir (quota gratuit de lectures de la base dépassé, Cloudflare) : index sur les envois de campagne et les cartes cadeaux, « En direct » ne relit plus les envois ni tous les messages ; la base ne lit plus que ce qu'il faut.
- Devis : « Code promo » et « Carte cadeau » dans l'éditeur (les cartes du client proposées) ; total, carte et reste à payer sur l'aperçu, le PDF, Abby et la page du client ; la carte débitée quand il réserve et paie (ou avec « Nouveau RDV »).
- Campagne Noël : 80 e-mails par jour (au lieu de 60), répartis au hasard sur toute la journée de 9 h à 19 h (un passage toutes les 5 minutes), au lieu de paquets le matin.
- Campagnes : un client « Retiré » l'est pour de bon (ni cette campagne ni les suivantes) ; « remettre » ou « ne plus envoyer » sur sa fiche client. Les 11 retirés de Noël 2026 le sont aussi.
- Page du devis (« Choisir mon rendez-vous ») : « Un code promo ou une carte cadeau ? » ; le total, l'acompte et ce qui reste à payer se recalculent ; la carte se déduit de l'acompte (RDV confirmé tout de suite si elle le couvre) ; un code et une carte au plus.
- Fiche Google : l'accès de Google à son API refusé ; 22 publications (photo + texte) programmées dans Metricool, mardi et vendredi, du 1er décembre au 19 février (docs/fiche-google/METRICOOL.md).

## 30 novembre 2026 — SEO, semaine 1 : maillage, titre Tesla, guides longs

- Carte cadeau : une ligne et un lien en bas de chaque prestation, de la page Tesla et de chaque commune (environ 30 pages ; avant, seuls l'accueil et le menu y menaient).
- Communes : chaque page donne les 6 communes les plus proches et les 2 suivantes de la liste, pour que les communes éloignées (Blois, Angers, Loches…) reçoivent aussi des liens.
- Page Tesla Model 3 : titre raccourci (« Vitres teintées Tesla Model 3 à Tours dès 270 € »), il n'est plus coupé par Google.
- Les 8 guides passent de 240-500 mots à environ 1 400-1 650 mots (1 570-1 820 avec la FAQ) : calcul et contrôle du taux, vitre par vitre, vitres d'usine, voiture achetée trop teintée ; vinyle ou PPF, 50 ou 80 %, pose et entretien des feux ; et autant pour les phares, le ciel étoilé, le polissage, les prix, le choix de la teinte et le film. Un tableau et une douzaine de liens internes par guide, des questions en plus dans chaque FAQ.
- Les chiffres des guides (prix, carte cadeau, Premium, acompte, délais) viennent du catalogue du site : ils suivent tout changement de prix. La marque du film n'est pas citée ; ses valeurs sont données comme celles de la fiche technique du fabricant.
- Guides : liens, italique et tableaux dans le texte, espaces insécables devant « ; : ! ? » ; date de publication et date de mise à jour distinctes dans les données structurées.
- Hors site : affiche A5 avec QR code vers l'avis Google, et consignes pour inscrire l'atelier sur Apple Business Connect, Bing Places, PagesJaunes et Facebook.

## 29 novembre 2026 — Simulateur : les voitures posées sur le fond du site

- Les 60 visuels du simulateur photo (10 véhicules, 2 vues, 3 choix de vitres) sont détourés : la voiture seule, avec une ombre douce au sol, posée directement sur le fond du site ; plus de cadre ni de fond studio.
- Changer seulement les vitres : les nouvelles apparaissent sur la même voiture, sans effet de transparence ; changer de voiture ou de vue : fondu.
- La page Tesla Model 3 et son image de partage utilisent la voiture détourée ; l’aperçu de la page de réservation aussi.
- Les adresses des images portent leur version (?v=…) : un navigateur qui avait gardé les anciennes images (en mémoire une semaine) charge tout de suite les nouvelles.
- Outil : scripts/tint-cutout.py (détourage BiRefNet, une image par processus, environ 9 Go de mémoire chacune), puis scripts/tint-photos.mjs qui préfère les images détourées (assets-src/vitres-detoure/).

## 29 novembre 2026 — Vu par le client, relances sans bouton

- E-mail de devis : de la gratitude, chaleureux, aucun prix ; le bouton « Voir mon devis en ligne » pour le découvrir. PDF joint seulement si coché ; la page du devis le fait télécharger ou imprimer.
- Chaque devis : « Voir mon devis en ligne » ; quand le client l'ouvre, une notification, une note dans la discussion, le badge « 👀 Vu » et le filtre « Vus, sans réponse ». Votre copie Gmail ne compte pas ; pas de pixel de suivi dans l'e-mail (CNIL).
- Relances de devis : seulement prendre la température, sans « J'accepte » ni bouton de réservation.
- Nouveau RDV : la carte Premium du client appliquée ou non, au choix, pour ce RDV.

## 28 novembre 2026 — Quatre chemins par demande, devis seul, gros chantiers en blocs

- Chaque demande : « Juste un message », « Devis seul », « Devis + son créneau », « RDV + lien d'acompte ».
- Devis seul : aucun bouton dans l'e-mail, le devis passe en « Validé ». Les créneaux précis ne sont plus proposés d'office.
- Devis prérempli : un prix seulement pour les vitres, le pare-brise et les feux teintés ; le reste se rédige.
- Nouveau RDV : prérempli d'après le devis ; durées jusqu'à 80 h ; « Blocs au choix » pour répartir un gros chantier à la main ; « Acompte déjà reçu » (CB, virement, espèces, chèque).
- Suivi J+7 : message très chaleureux, carte cadeau à son nom dans l'e-mail, et en 3D sur le site.

## 27 novembre 2026 — Suivi J+7, et la revue de l'application

- Accueil : tuile « Suivi J+7 » à côté des devis. Chaque RDV honoré y arrive une semaine après, avec un e-mail préparé (nouvelles, bon d'achat de 20 € pour le client ou un proche, 6 mois, une fois, et le lien d'avis Google à part), à relire, ajuster et envoyer. L'e-mail automatique d'une semaine après est arrêté.
- Abby : la recherche du client envoie la page demandée par Abby (elle échouait : un contact pouvait être créé en double).
- Revue des pages : heures et « demain » à l'heure de Paris, onglet RDV lisible sur téléphone, écran du bureau avec les RDV écrits dans l'agenda, montants dans les boutons, « Bilan d'octobre », rappel des teintes « … % » avant l'envoi d'un devis, détail des vitres ligne par ligne sur la page du devis.

## 27 novembre 2026 — Devis : deux chemins, et des rendez-vous proposés dans l'e-mail

- Une demande s'ouvre sur deux choix : « Il me manque des infos » (un message sans devis, avec les questions cochées : modèle, photos, vitres, teinte, état, disponibilités) ou « Je fais le devis ».
- Éditeur de devis : « Rendez-vous proposés dans l'e-mail », les prochains créneaux libres pour la durée du devis, trois cochés d'avance, quatre au plus ; vérifiés encore à l'envoi.
- E-mail du devis : un bouton par créneau ; le client le touche, le créneau est choisi sur la page du devis, il paie l'acompte et c'est réservé. Puis « Choisir mon créneau dans l’agenda » et « rappelez-moi ». Aperçu et relance aussi.

## 26 novembre 2026 — Tesla Model 3 : la lunette entière prend la journée

- Forfait 1 (lunette jusqu’à la teinte d’origine), arrière ou complet : un créneau de 2 h, comme les autres véhicules.
- Forfait 2 (lunette entière), arrière ou complet : la journée complète bloquée dans l’agenda (8 h – 17 h). En ligne, seul le départ à 8 h est proposé ; avec des feux teintés en plus, la première heure du lendemain matin s’ajoute.
- Application atelier, « Créneaux libres de l’agenda » : une prestation d’une journée ou plus ne propose que 8 h, comme le site et les devis (toute autre heure reste possible avec « Date et heure au choix »).
- Page Tesla, page de réservation : la durée de chaque forfait est écrite (2 h ; la journée, dépôt à 8 h, restitution à 17 h).

## 26 novembre 2026 — Tesla Model 3 : deux forfaits, partout, et une page dédiée

- Prix (fournis par l’atelier) : forfait 1, lunette teintée jusqu’à la bande foncée d’origine (environ la moitié) : 270 € l’arrière, 320 € avec les vitres avant ; forfait 2, lunette entière : 370 € l’arrière, 420 € complet. Vitres avant seules 100 €, avant + custodes 150 € (comme les autres véhicules).
- Réservation en ligne : « Tesla Model 3 » dans la liste des véhicules, avec le choix « Lunette arrière » (jusqu’à la teinte d’origine, inclus / entière, +100 €) pour les formules 3/4 arrière et Complet.
- Simulateur photo et grilles de prix (page vitres teintées, 3D, 28 pages de communes) : la Tesla a ses prix, avec un lien vers sa page.
- Application atelier : nouveau RDV (choix de la lunette, affiché seulement pour la Tesla), catalogue des devis (lignes « lunette entière »), et une demande « Tesla Model 3 » reconnue comme telle.
- Espace pro : « 3/4 arrière, lunette entière » et « Complet, lunette entière » dans la liste ; la fiche tarifs PDF des pros a ses 4 lignes Tesla.
- Nouvelle page /vitres-teintees-tesla-model-3/ : les deux forfaits (bouton de réservation sur chacun), le tableau des prix, les vitres avant et la loi, la pose, l’atelier près de Tours, 5 questions ; données structurées (4 offres, FAQ, fil d’Ariane) ; dans le plan du site.
- Restent sur devis : Peugeot RCZ et toits vitrés.

## 26 novembre 2026 — Devis : un message écrit pour chaque client

- Le message du devis est écrit par Claude pour la demande du client : ses mots, ses questions (par exemple les teintes disponibles), sa voiture, le moment qu’il préfère, s’il est déjà client ; chaleureux, court mais complet, les points importants en gras, un smiley, la signature.
- Écrit dès que la demande arrive du site, prêt quand le devis s’ouvre ; sinon « ✍️ Rédaction du message pour … » sous le champ, quelques secondes.
- Réécrit quand les prestations changent (tant qu’il n’a pas été touché) ; « Rédiger le message pour moi » en donne un nouveau.
- Jamais envoyé seul ; un message dont les prix ont changé depuis n’est pas envoyé tel quel. Sans clé (secret `ANTHROPIC_API_KEY`) ou en cas de panne : le message écrit depuis les lignes, comme avant.
- Demande n°27 (Louis Trinquier, Audi A4 break) : son message est déjà prérempli.
## 26 novembre 2026 — Search Console : 4 anciennes adresses redirigées

- Relevé du 26 novembre (rapport du 23) : 56 pages indexées, les 53 pages importantes du plan du site toutes « sur Google ».
- Quatre adresses de l’ancien site renvoyaient une erreur 404 : elles mènent maintenant à la bonne page (redirection 301, qui transmet leur ancienneté) : /covering et /stickage-publicitaire → covering et déchromage ; /eclairage-d-ambiance-interieur et /changement-tissus-ciel-de-toit → ciel étoilé.
- « Exclue par la balise noindex » : seulement l’espace atelier (atelier.solarcar37.fr), privé, volontairement exclu. Rien à corriger.
- Les autres 404 (/cdn-cgi/l/email-protection, « /* ») et les adresses « bloquées par robots.txt » (/design/, ancienne /mentions-legales) sont normales ou anciennes : elles sortiront seules du rapport.

## 26 novembre 2026 — Calendrier : changer de mois sans attendre

- Réservation en ligne et page du devis : les deux mois suivants sont chargés en avance, pendant que le client regarde le mois affiché. En passant de décembre à janvier, les jours libres apparaissent tout de suite (moins d’un dixième de seconde au lieu d’environ une seconde).
- Un mois déjà vu se réaffiche aussitôt (gardé 3 minutes) ; le créneau est de toute façon revérifié au moment de réserver, et s’il vient d’être pris, le mois est rechargé sans lui.

## 26 novembre 2026 — Choisir son créneau dans un calendrier

- Page du devis (le client choisit son rendez-vous) : la longue liste de jours et d’heures est remplacée par un calendrier du mois, comme sur la page de réservation. Les jours libres se touchent ; les jours complets, fermés ou passés sont grisés. Un jour touché → ses créneaux (« 8 h 00 – 10 h 00 », « 13 h 00 – 15 h 00 »…), le matin et l’après-midi séparés. Flèches pour le mois suivant ; à l’ouverture, le premier mois qui a un jour libre.
- Application atelier, nouveau RDV (« Créneaux libres de l’agenda ») : la bande de jours devient le même calendrier du mois, avec le nombre de créneaux libres sous chaque jour.
- Page de réservation du site : elle était déjà en calendrier, rien ne change.
- Serveur : les créneaux d’un devis se demandent pour un mois entier (jusqu’à 42 jours d’un coup).
- Page du devis : les deux cases à cocher (conditions, délai de rétractation) sont l’une sous l’autre.

## 26 novembre 2026 — Carte cadeau : l'heure d'envoi au choix

- « Envoyée au destinataire » : à côté du jour, un champ « Heure d’envoi » (8:00 proposé). Au réveil, à minuit pile le jour de Noël, pendant le repas : la carte part à la minute choisie (heure de Paris).
- Le serveur regarde chaque minute (plus seulement le matin) ; aujourd’hui à une heure déjà passée, elle part dès le paiement.
- L’heure apparaît partout : e-mail de l’acheteur (« le mercredi 24 décembre à 19 h 30 »), page de remerciement, description du paiement, notification de vente et liste des cartes dans l’atelier (« envoi à … prévu le 24/12 à 19 h 30 »).
- Les cartes déjà vendues sans heure partent à 8 h, comme avant.

## 26 novembre 2026 — Atelier : pages enchaînées, transitions 3D, défilement fluide

- **Cause principale des lenteurs trouvée, et corrigée** : la base de l’atelier (Durable Object) tournait à Ashburn (États-Unis), à 95 ms de Paris pour chaque lecture, et une page en faisait 5 à 10. Elle a été déplacée à Francfort (17 ms, Union européenne) le 26 novembre au matin, avec l’accord de l’atelier (`booking/move.js`) : 882 lignes dans 24 tables, 3,9 Mo, copiées ligne à ligne, chaque morceau relu et comparé à l’arrivée ; comptes, octets par table et compteurs d’identifiants identiques des deux côtés. L’ancienne base est gardée intacte (elle répond « déplacée »).
- **Moins d’allers-retours** : les lectures demandées ensemble partent en un seul voyage ; le compteur de l’onglet Devis arrive avec la session ; Gmail n’est plus lu par les pages (il l’est chaque minute) ; le jeton Google Agenda est gardé dans la base. `/atelier/live` : 193 → 100 ms.
- **Défilement** : plus de flou calculé derrière chaque panneau (15 images par seconde sur ordinateur et tablette en paysage) ; un verre fumé plus dense à la place, même aspect.
- **Pages enchaînées** : un lien ou un formulaire ne recharge plus toute la page ; le contenu demandé remplace celui affiché, le cadre (rail, barre, dock) et le garage restent en place. La page est demandée dès que le doigt touche le lien ; une page vue il y a un instant revient aussitôt puis se met à jour derrière. Réglable par appareil : Plus d’outils → « Affichage sur cet appareil ».
- **Agenda gardé dans la base** : l’accueil, le tableau de bord, les rendez-vous et l’agenda lisent une copie de Google Agenda rafraîchie chaque minute (au lieu de 300 à 400 ms d’attente de Google à chaque page) ; ce que l’appli écrit dans l’agenda y est écrit au même moment ; un changement fait directement dans Google Agenda apparaît en moins d’une minute, et les écrans ouverts se redessinent tout seuls.
- **Transitions 3D** : la page qui part recule dans le garage ou pivote comme un panneau, la nouvelle arrive bloc par bloc, en relief ; le sens suit le geste (onglet voisin, plus profond, retour). Le marqueur de l’onglet glisse d’un onglet à l’autre ; le garage fait un pas avec la page ; sur ordinateur une lumière chaude suit la souris.

## 25 novembre 2026 — RDV sans prestation, certificats de pose, espèces comptées deux fois

- **RDV sans prestation** (Nouveau → « RDV sans prestation », ou une heure vide du tableau de bord) : date, heure, durée, objet, client ; dans l’agenda, créneau bloqué, sans prix ni paiement, rien n’est envoyé au client.
- **Certificat de pose vitres teintées** refait : prérempli d’après le RDV, teintes par groupes (3/4 arrière d’un coup, avant, arrière, custodes, lunette, pare-brise dont irisé), « conforme » à 70 % à l’avant, sinon « non conforme » avec le rappel de la loi et une décharge cochée et signée par le client ; fiche technique Solarscreen BELUGA ; aperçu (PDF et e-mail) avant l’envoi.
- **Certificat de pose feux teintés** : proposé quand le RDV comprend des feux ; non conforme pour la voie publique, décharge signée.
- **Espèces comptées deux fois** : un même encaissement (même moyen, même montant, dans les 10 minutes) ne compte qu’une fois ; un encaissement noté par erreur se retire d’un geste ; le doublon existant a été retiré.

## 25 novembre 2026 — Devis envoyés : la date de la relance sous chaque devis

- Sous chaque devis envoyé (liste des devis), tant que la relance n’est pas due : « Relance le mardi 1 décembre à 14 h 32 (J+7) : le message sera prêt, vous confirmez l’envoi. » Le jour venu, les boutons « Voir la relance » et « Envoyer la relance » prennent sa place.

## 24 novembre 2026 — « Virement instantané » depuis l’appli

- Plus d’outils → Paiements Stripe : une carte « Virement instantané » montre ce qui peut partir tout de suite vers le compte bancaire (le solde « instant_available » de Stripe), avec un montant modifiable et le bouton « Virer maintenant » (confirmation demandée). L’argent arrive en général en moins de 30 minutes, même le week-end ; Stripe prend environ 1 %. Un double clic ne fait qu’un virement.
- Si Stripe n’a pas encore ouvert le virement instantané au compte (comptes récents), ou si la banque ne le prend pas, la carte le dit ; les virements normaux continuent.

## 24 novembre 2026 — Site : deux menus déroulants

- Le menu du haut tient en deux menus déroulants, chaque page avec sa ligne d’explication : « Nos prestations » (les 7 prestations) et « L’atelier » (L’atelier à Vouvray, Réalisations, Guides pratiques, Carte cadeau, SOLAR CAR Premium+, Zones d’intervention, Contact). Les guides se trouvent sans descendre en bas de la page. À côté : Premium+, Devis, Prendre RDV.

## 24 novembre 2026 — Noël : un peu plus de déco

- En décembre (look « noel », ou l’aperçu ?apercu-theme=noel) : la carte cadeau montrée en image (accueil « Pour offrir, ou pour revenir », bas des pages) prend sa finition Noël (rouge) au lieu de l’or ou du carbone ; la carte qu’on compose sur /carte-cadeau/ la prenait déjà.
- Le blason doré qui tourne en fond porte un bonnet de Noël (public/img/saisons/bonnet.svg, le même que sur le logo), qui tourne avec lui.
- Un flocon devant les petits titres (au lieu du trait).

## 24 novembre 2026 — Site : menu allégé, bouton Premium+, « rentable dès la première voiture »

- Menu du haut allégé : Nos prestations (les guides rangés en bas de la liste), Réalisations, L’atelier, Carte cadeau ; « Contact » quitte la barre (le bouton Devis y mène, le pied de page le garde).
- Nouveau bouton « ✦ Premium+ −10 % » à côté de Devis et Prendre RDV : contour aux couleurs néon des niveaux qui tourne, une petite carte au survol (19,99 € / an, −10 % toute l’année, rentabilisée dès 200 €, une pose de vitres la rembourse dès la première voiture, un cadeau à chaque visite) ; en tête du menu sur téléphone.
- Pages Vitres teintées, Detailing, Covering, Déchromage, Ciel étoilé (pas les feux ni les phares) : un encart Premium+ avec la carte, les comptes exacts (ex. 3/4 arrière 210 € → −21 €, carte remboursée +1,01 €) et les cadeaux ; une petite carte glisse en bas de l’écran une fois par visite, à mi-page (fermable). Tous les chiffres viennent du prix et de la remise de la carte : ils suivent tout seuls si le prix change.

## 24 novembre 2026 — Site : des cartes plus travaillées, animées

- Pages « Vitres teintées à … » : la carte du trajet a un vrai fond (zones bâties, bois, vignes de Vouvray en hachures dorées, routes de l’autoroute aux petites routes selon l’échelle ; Overture Maps / OpenStreetMap, cuit par scripts/map/base.py dans content/zones-base.js), une lueur autour de l’atelier, un halo qui respire ; le trajet se dessine quand la carte arrive à l’écran, puis une lumière et un point le parcourent.
- Plan d’accès (page de l’atelier) : la même lumière et le même point parcourent le trajet de Tours à l’atelier.
- « Réduire les animations » du téléphone respecté (tracé fixe, rien ne bouge).
- Feux arrière teintés : « 120 € la paire » (plus « 120 à 120 € »).
- Page de Tours : « le détail rue par rue est juste au-dessus » (il était écrit « plus bas »).
## 24 novembre 2026 — Feux arrière teintés : de vraies photos

- En-tête de la page /feux-arriere-teintes/ : le Porsche Cayenne noir aux feux fumés (vraie réalisation) remplace l’image 3D ; version large pour ordinateur (voiture à droite du titre, feux bien visibles), version téléphone, et image de partage (réseaux sociaux, Google).
- Deux réalisations ajoutées à la galerie, filtre « Feux teintés » : Porsche Cayenne et Peugeot 206. La 206 apparaît dans « nos réalisations » en bas de la page feux.
- L’autocollant d’une autre entreprise sur la lunette du Cayenne est flouté (comme les autres photos du site).
- La 206 n’est plus une photo « hors galerie » de la fiche Google : elle est dans la file d’envoi avec le Cayenne (une seule fois chacune).
- Le simulateur 3D reste juste en dessous.

## 24 novembre 2026 — Réalisations : une photo du RDV sur la fiche Google en un geste

- Quand la voiture est « Prête » (ou rendue) et qu’il n’y a pas encore de photo « après », la fiche du RDV le rappelle : une belle photo (de trois quarts, en pleine lumière, voiture propre).
- Sous chaque photo « après » : bouton « Google » (confirmation demandée) → la photo part sur la fiche Google, avec sa légende (« Vitres teintées 3/4 arrière sur BMW Série 1 — SOLAR CAR 37, Vouvray »). Ensuite elle est marquée « Sur Google » et ne repart jamais deux fois.
- Le robot de la fiche Google doit être connecté (Plus d’outils → Fiche Google) ; tant que Google n’a pas ouvert l’accès à son API, le bouton le dit clairement.

## 24 novembre 2026 — Tableau de bord : toucher une heure vide

- Dans « La journée », toucher une heure (même vide) ouvre un petit panneau : « Nouveau RDV à 14 h 00 » (le formulaire s’ouvre avec le jour et l’heure déjà remplis) ou une note à cette heure (Note, Commande, Dépôt ; 14 h, 14 h 15, 14 h 30 ou 14 h 45). Échap ou un clic à côté le ferme.

## 24 novembre 2026 — Gmail lu toutes les minutes, en arrière-plan

- Gmail est lu toutes les minutes par le serveur, même application fermée : les réponses des clients et celles écrites depuis Gmail arrivent dans leur devis (et la notification part) sans rien ouvrir.
- Les pages ne patientent plus pour Gmail (plus rapides) ; elles ne le lisent elles-mêmes que si la lecture automatique n’a pas eu lieu depuis 5 minutes.
- Bouton « Lire Gmail maintenant » dans la carte Gmail de la page Devis.
- Les liens d’acompte programmés partent toujours à l’heure pile (à :23).
- Aucun coût : c’est compris dans l’offre gratuite de Cloudflare.

## 24 novembre 2026 — Relance de devis en un clic

- Un devis envoyé sans nouvelles depuis 7 jours passe « À relancer » (le nombre dans le filtre et dans « À traiter »), et une notification le dit le matin (une fois par devis).
- Sous chaque devis à relancer (liste « À relancer » et fiche du devis) : « Voir la relance » (l’e-mail exact, avec un bouton « Envoyer » dans l’aperçu) et « Envoyer la relance » (confirmation demandée). Rien ne part tout seul.
- Le message de relance, dans le style de l’atelier : « Nous revenons vers vous concernant notre devis du 17 novembre pour votre Mini Countryman (vitres teintées — 3/4 arrière, 280 €)… », le devis PDF rejoint, le bouton pour réserver (ou « J’accepte ce devis » si le devis n’a pas été rédigé dans l’atelier), « Bien cordialement », la signature. Pour l’écrire autrement : il est aussi prérempli dans « Répondre ».
- Les messages de devis et de relance n’écrivent plus « TTC » (pas de TVA : le PDF le dit déjà).

## 24 novembre 2026 — Gmail : plus d’erreur « Too many subrequests »

- La lecture de Gmail restait sous la limite de Cloudflare (une cinquantaine d’appels par page) : une seule recherche pour 12 clients à la fois, au plus 10 e-mails ouverts par passage, la suite au passage suivant (10 s plus tard) ; chaque e-mail ouvert est retenu et n’est plus jamais rouvert.
- Si la limite était quand même atteinte, plus de message d’erreur rouge : la lecture reprend à la visite suivante.

## 24 novembre 2026 — Sécurité de l’espace atelier

- Chaque connexion est un appareil enregistré : page « Sécurité » (Plus d’outils) avec les appareils connectés (appareil, navigateur, lieu approximatif, opérateur, adresse IP, connecté le, actif il y a…), « Déconnecter » un appareil ou tous les autres ; « Se déconnecter » met vraiment fin à la session (même cookie copié). Après cette mise à jour, chaque appareil se reconnecte une fois.
- Alertes : l’e-mail du code dit qui l’a demandé (appareil, lieu, IP, heure) ; nouvel appareil connecté → e-mail + notification ; code faux → notification (et e-mail au premier essai d’une adresse IP par quart d’heure) ; connexion d’un appareil connu → notification.
- Code de connexion : tout code reçu depuis moins de 10 minutes marche (demandé sur l’ordinateur puis sur le téléphone : les deux marchent) ; 5 codes au plus par quart d’heure ; les codes faux se recomptent à zéro après une connexion réussie ; compteurs remis à zéro le 24 novembre au soir.
- Plus de 10 codes faux en 24 h : la connexion est bloquée 24 h (aucun code envoyé ni vérifié), alerte envoyée ; les appareils déjà connectés le restent.
- Relais Gmail : seul le verdict d’authentification écrit par Cloudflare en tête du message compte ; un « dkim=pass » écrit par l’expéditeur lui-même n’est jamais cru (un faux e-mail « de l’atelier » ne part jamais au client).
- Formulaire de devis du site : l’accusé de réception ne reprend plus le texte ni les liens du visiteur, un seul par adresse et par jour, aucun au-delà de 30 demandes en une heure.
- L’espace atelier ne répond que sur atelier.solarcar37.fr (l’adresse technique workers.dev y renvoie) ; HTTPS imposé (HSTS).

## 24 novembre 2026 — Message des devis dans le style de Nicolas, mots importants en gras

- Le message prérempli du devis suit le style de Nicolas : « Bonjour Monsieur Martin, Merci pour votre message et votre demande concernant votre Mini Countryman de 2023. Pour la pose de film teinté sur l’ensemble de la partie arrière… le tarif est de 280 € TTC. » ; « nous » ; plus de puces ; chaque prestation dans ses mots avec son prix (feux, phares, covering, déchromage, detailing, ciel étoilé, pare-brise, ligne libre) ; total si plusieurs ; film nano-céramique, choix de la teinte, forfait complet proposé quand seul l’arrière est demandé, « Nos films sont garantis à vie. » ; temps à l’atelier ; acompte et réservation en ligne ; « Bien cordialement », Nicolas MALAGA, SOLAR CAR 37, téléphone.
- « Le message commence par… » : Bonjour Prénom, Bonjour Monsieur Nom ou Bonjour Madame Nom.
- Dans l’e-mail au client, les mots importants sont en gras : le véhicule, les vitres (partie arrière, custodes, lunette…), les prestations, les prix, « garantis à vie ». Et tout ce qui est écrit **entre deux étoiles** (les étoiles ne s’affichent pas).

## 24 novembre 2026 — Tableau de bord : retour à l’ancienne disposition, notes qui s’ouvrent

- Retour à la disposition d’avant : à gauche la voiture du moment (en large : infos à gauche, étapes, « Encaisser », état des lieux et photos à droite) et « La journée » en grand dessous ; à droite À traiter, Caisse du jour, Acomptes en attente (seulement s’il y en a), Demain (tous les RDV du lendemain), À faire (seulement s’il y a des notes).
- « La journée » va de 7 h à 18 h (une voiture rendue ou une note à 17 h 30 se voit).
- « Voitures à rendre » retiré.
- Une note (dans la journée ou dans « À faire ») s’ouvre d’un clic : le texte en entier, « Fait », « Supprimer », « Modifier la note » (texte, type, heure ; sans heure : dans « À faire »). Échap ou un clic à côté la ferme. Notes jusqu’à 300 caractères.

## 24 novembre 2026 — Devis prérempli depuis la demande

- Une nouvelle demande s’ouvre directement sur son devis (liste des devis, notification) : la demande du client en haut (son message, ses photos), puis le devis déjà rempli.
- Le modèle du véhicule donne sa catégorie (Mini Countryman → citadine, 308 SW → break, Trafic → utilitaire…) et la demande donne la prestation du catalogue (vitres 3/4 arrière, complet, 2 vitres avant, custodes ; feux avant / arrière ; rénovation de phares ; covering ; déchromage ; detailing ; ciel étoilé), avec son prix, la quantité 1 et son temps de travail. Un bandeau dit ce qui a été reconnu.
- « Client et véhicule » du devis : Marque, Modèle, Année et Immatriculation dans leurs propres champs (remplis d’après la demande).
- Bouton « Envoyer le devis à … » directement sur le devis (avec confirmation) ; « Voir avant l’envoi » reste là.
- Le message suit en direct les prestations, le temps de travail et l’acompte (tant qu’il n’est pas retouché) : plus de « 0 € » ; « j’ai tout préparé avec soin » retiré ; la teinte : le client décide, conseil sans obligation, rappel de la loi (70 % à l’avant) ; « Comptez… » d’après le temps de travail (une journée : dépôt 8 h, retour 17 h ; plus : retour le lendemain à partir de …).
- Fiche de la demande : « Faire le devis » en premier, le simple message replié.
- « Prochain rendez-vous » : compté en jours du calendrier (jeudi, vu un mardi soir : « après-demain », plus « demain »).
- Devis réservé en ligne : 8 h de travail ou plus → départ à 8 h uniquement (10 h : 8 h – 12 h, 13 h – 17 h, puis le lendemain 8 h – 10 h) ; le temps de travail s’affiche dans le récap du client.

## 24 novembre 2026 — Agenda : une couleur par prestation

- Un RDV à plusieurs prestations montre toutes ses couleurs (barre à gauche + pastilles) dans l’agenda semaine, le mois et le tableau de bord : doré vitres teintées, rouge feux, bleu phares, turquoise covering, vert detailing, rose ciel étoilé, violet autre.
- Les événements ajoutés à la main dans Google Agenda prennent aussi la couleur de ce qui est écrit dedans.

## Le tableau de bord remplace « Ma journée » (24 novembre 2026)

- **« Tableau de bord »** (l'écran du bureau, « Bureau » dans la barre du bas) : toute la journée sur
  un seul écran d'ordinateur, sans défiler ; sur téléphone, en une colonne.
  - à gauche : la voiture en cours (ou la prochaine) avec ses étapes, « Encaisser », état des lieux,
    photos ; dessous, **« À faire »** (les notes sans heure, à cocher ou supprimer) ;
  - au centre : **la journée** — RDV en doré (couleur de l'étape), **notes en violet, commandes en
    jaune, dépôts en orange** ;
  - à droite : à traiter (devis), caisse du jour (qui a payé quoi), **voitures à rendre**, **acomptes
    en attente** (liens envoyés, acomptes programmés), **demain** (le prochain jour ouvré).
  - **« + Note »** : note, commande ou dépôt, avec ou sans heure ; écrite aussi dans Google Agenda
    (à sa couleur), sans bloquer de créneau. ‹ › pour voir un autre jour.
- **« Ma journée » retirée** : ses liens mènent au tableau de bord ; « Le mois » retiré de l'écran.

## Acompte programmé, aperçu de l'e-mail, devis à deux boutons, mêmes mots pour tous (24 novembre 2026)

- **Paiement en 5 choix** : Acompte en ligne, **Acompte programmé** (le lien part à la date convenue),
  Totalité, Acompte au TPE, Sur place. L'acompte : 30 % du total, ou **au choix en % ou en €**.
- **« Aperçu de l'e-mail au client »** : l'e-mail exact (réservation, lien de paiement ou confirmation)
  s'ouvre dans un onglet ; rien n'est envoyé ni enregistré.
- **Devis** : une ligne, « + Ajouter une prestation », colonnes titrées (Qté…) ; temps de travail en heures
  (calculé d'après les lignes, ou choisi) ; « Pour quoi ? » retiré (la liste reprend les prestations).
  L'e-mail a **deux boutons** : « J'accepte et je choisis mon créneau » (l'agenda s'ouvre) et « J'accepte
  ce devis, rappelez-moi ». Le client voit « Dépôt du véhicule … — restitution … à partir de … ».
  Aperçu du devis : les deux boutons, et « Voir l'e-mail exact ».
- **7 h de prestations = 7 h dans Google Agenda** : un bloc par demi-journée, même dans une journée
  (8 h – 12 h et 13 h – 16 h), la pause de midi laissée libre ; dans l'appli, une seule ligne par jour.

- **Nouveau RDV → « Envoyer le lien d'acompte plus tard »** (date convenue avec le client) : le créneau
  est bloqué tout de suite (« ⏳ Acompte le 1 déc. » dans l'agenda), le client reçoit un e-mail
  « Votre créneau est réservé » ; le jour choisi, vers 8 h, le lien part (24 h pour régler). Payé :
  le RDV est confirmé comme d'habitude. Pas réglé : le RDV est retiré de l'agenda, et l'atelier est
  prévenu (notification et e-mail). Une tâche tourne chaque heure pour ça.
- **Créneaux affichés avec leur fin** : « 8 h 00 – 15 h 00 » pour 6 h (page du devis du client et
  « Nouveau RDV »), « 15 h 00 → mar. 9, 9 h 00 » quand la prestation continue le lendemain. En ligne,
  une prestation qui tient dans une journée n'est proposée qu'aux heures où elle se termine le jour
  même ; plus longue qu'une journée, elle continue sur les jours suivants (avant : aucun créneau).
- **Confirmations identiques pour tous** : plus de « Suite à notre échange sur Instagram » ni de
  « Nouveau rendez-vous pris par un autre moyen » ; « Comme convenu, je vous réserve… », « Votre
  rendez-vous est confirmé », « Nouveau rendez-vous ».

## L'agenda rempli par demi-journées ; « Enregistrer sans envoyer » ; copie de chaque e-mail (24 novembre 2026)

- **Durée = le temps de travail à l'atelier**, en heures (jusqu'à 40 h ; plus de « 2 jours, 3 jours ») :
  la prestation remplit l'agenda à la suite, 8 h – 12 h puis 13 h – 17 h, puis les jours ouvrés
  suivants (week-end et jours fériés sautés). Une prestation qui ne tient pas en fin de journée
  continue le lendemain matin.
- **Google Agenda : un événement par demi-journée** (8 h – 12 h, 13 h – 17 h), « (suite 2/6) »… au lieu
  d'un bandeau sur plusieurs jours ; ils se déplacent, se confirment et s'annulent ensemble. Dans
  l'appli : « bloc 3/6 » sur chaque journée, une seule ligne dans la liste des RDV.
- Une heure hors des horaires (ex. 17 h 30) est refusée, sauf « Garder ce créneau » coché (c'est ce
  qui donnait des RDV « 17 h 30 → 3 h 30 »).
- **Nouveau RDV : « Enregistrer sans envoyer »** : le RDV est noté dans l'agenda, le client ne reçoit
  rien (pas de lien de paiement).
- **Copie de chaque e-mail envoyé** à un client ou un partenaire, dans la boîte de l'atelier.
- L'événement Google n'indique plus « Nous a connus » ni « Pris par … » : « Rendez-vous pris le … ».
## Audit SEO complet et corrections (24 novembre 2026)

- **Audit** : 51 adresses explorées depuis l'accueil (toutes à 2 clics au plus), aucun titre ni
  description en double, un seul H1 par page, canonical, langue, images avec texte alternatif,
  redirections http → https et sans www → www en place. Lighthouse (mobile) sur 5 pages clés :
  performance 95 à 100, accessibilité 100, bonnes pratiques 96, SEO 100.
- **Cloudflare** : « Email Address Obfuscation » coupé (il réécrivait les adresses e-mail en un
  lien `/cdn-cgi/l/email-protection` qui répond 404 aux robots) ; « Early Hints » activé.
- **Pages trop courtes étoffées** : feux arrière teintés (700 → 1 550 mots :
  `content/sections/feux-arriere-teintes.js`) et rénovation de phares (470 → 1 060 mots :
  `content/sections/renovation-phares.js`), avec questions en plus ; chiffres lus dans la grille
  de prix et les règles de réservation.
- **5 communes de plus** avec leur page : Notre-Dame-d'Oé, Véretz, Saint-Martin-le-Beau, Esvres,
  Langeais (29 pages en tout).
- **Données structurées** : la zone desservie de l'entreprise reprend toutes les communes à moins
  d'une heure (25 lieux).
- Titres et descriptions trop longs raccourcis (carte cadeau, réservation, Premium) ; « total
  covering » et « wrapping » nommés sur la page covering.

## Pages locales : 24 communes (dont Blois et Angers), trajet réel et carte sur chaque page (23 novembre 2026)

- **16 pages de plus** (24 en tout) : Rochecorbon, Vernou-sur-Brenne, Parçay-Meslay, Monnaie,
  La Riche, Nazelles-Négron, Fondettes, Château-Renault, Luynes, Ballan-Miré, Montbazon, Veigné,
  Bléré, Loches, Blois et Angers ; 14 communes de plus listées sur `/zones-intervention/` (distance,
  temps). Chaque page : titre et grand titre « Vitres teintées <commune> », grille de prix, trajet
  réel avec ses étapes et une **carte dessinée du trajet** (rivières, communes voisines), un texte
  et des questions propres à la commune, prestations, réalisations, avis Google, communes voisines.
- **Trajets** (`scripts/map/towns.py`) : réseau routier OpenStreetMap (Overture) étendu d'Angers à
  Blois ; temps de trajet sans bouchons, tracé simplifié pour la carte, rivières de la zone
  (`content/zones-rivers.js`) ; les étapes affichées sont les huit plus longs tronçons nommés.
- **Honnêteté** : Angers, Blois et Loches disent dès la première phrase que l'atelier n'est pas
  chez eux, avec le vrai temps de route ; aucune page ne laisse croire à une adresse ailleurs qu'à
  Vouvray (pages satellites et pratique trompeuse évitées).
- **Pages différentes** : texte, questions, trajet et carte propres à chaque commune ; le bloc
  « Ce qui est compris » seulement sur Tours et les communes éloignées ; ressemblance moyenne entre
  deux pages 32 %, environ un tiers du texte de chaque page n'existe sur aucune autre.
- Pied de page : les dix plus grandes communes à moins d'une heure ; `/zones-intervention/` avec
  le temps de trajet.

## Référencement : page « vitres teintées Tours » renforcée, ville dans les titres (23 novembre 2026)

Plan validé par l'atelier après l'analyse des concurrents (SolarShield, à Trélazé près d'Angers,
ressort sur « vitres teintées Tours » avec une page dédiée et 214 avis Google).

- **Page Tours** (`/vitres-teintees-tours/`, `content/zones.js` → `FOCUS`) : devenue une vraie page
  « vitres teintées Tours » (plus de 1 000 mots, contre 480) : titre et grand titre sur cette
  recherche, grille de prix par type de voiture, ce qui est compris (film nano-céramique garanti à
  vie, 2 h, 4 créneaux par jour, acompte de 30 %), avis Google, quatre questions de plus, bouton
  « Réserver un créneau ». Tous les chiffres viennent de `content/pricing.js` et
  `content/booking.js`. Texte propre à cette page : une autre ville aura le sien, jamais une copie.
- **Pages de prestation** : « près de Tours » dans le grand titre (une petite ligne sous le titre),
  et une ligne de confiance sous les boutons (garantie à vie, prix affichés, réservation en ligne,
  distance depuis Tours, lien vers les avis Google ; jamais de note affichée par le site).
- **Page vitres teintées** : sous la grille de prix, les liens vers les pages des communes
  (« Vitres teintées Tours » en premier).
- Reste du plan : `docs/SEO-LOCAL.md` (fiche Google, avis, annuaires : côté atelier) ; pages par
  réalisation et par modèle, prix « à partir de » du detailing, du covering et du ciel étoilé,
  guides de prix, communes en plus (dont Blois) : à faire avec les éléments de l'atelier.

## Audit de l'atelier, 3e lot (23 novembre 2026)

- **Fiche d'un RDV** : en haut, « Appeler », « SMS », « Fiche client », « Déplacer », « Annuler » (ouvrent
  directement la bonne section) ; « Avis Google » n'apparaît qu'une fois la voiture rendue (ou le
  lendemain).
- **Liste des RDV sur téléphone** : la voiture et les prestations sous le nom ; le nom ouvre le RDV ;
  dates sur une ligne ; intro d'une ligne.
- **Liste des devis** : intro d'une ligne, filtres sur une seule ligne qui défile, cartes moins
  serrées (statut, date et prix sous le nom) ; les boutons de glissement ne transparaissent plus ;
  la carte Gmail n'apparaît que quand la connexion est possible.
- **Agenda sur téléphone** : 3 jours à l'écran, on glisse jour par jour, aujourd'hui en premier,
  les heures restent à gauche.
- **Codes et promos, Cartes & Premium** : « Créer un bandeau », « Créer un code promo », « Ajouter un
  membre » repliés derrière un bouton (ouverts quand on modifie).
- **Dépôt de véhicule** : recherche dans le fichier clients, nom, téléphone et voiture remplis.

## Audit de l'atelier, 2e lot : les pages de tous les jours plus courtes (23 novembre 2026)

- **Nouveau RDV** : intro d'une ligne ; « Rendez-vous pris… » reprend le dernier choix de l'appareil ;
  un client choisi se résume en une carte (nom, téléphone, e-mail, « Modifier la fiche ») au lieu de
  8 champs ; une seule ligne « Autre prestation » et « + Ajouter une prestation » ; la couleur du film
  irisé n'apparaît qu'avec un pare-brise ; sur téléphone, une barre en bas avec le **total** et
  **« Enregistrer »** toujours à portée de pouce.
- **Page d'un devis sur téléphone** : la discussion et « Répondre » d'abord, le reste ensuite ; un
  bouton **« Appeler »** en haut.
- **Fiche client** : « Appeler », « SMS », « Nouveau RDV », « Nouveau devis » en haut, puis les RDV et
  les devis ; le formulaire de la fiche est replié (« Modifier la fiche »).
- **Fichier clients** : la recherche en premier ; filtres, import et export repliés ; numéros sur une
  ligne.
- **Idées et scripts** : chaque idée repliée (titre et accroche), « Script, plans à filmer, légende »
  à ouvrir : la page passe de 18 000 à 8 000 px.
- **Rédiger le devis** : la première ligne reprend la demande et le prix déjà donné.
- Accueil : les montants du mois une seule fois (plus de deux « reste à encaisser » différents).

## Audit de l'atelier, 1er lot : bugs et gestes du quotidien (23 novembre 2026)

- **Encaisser en un geste** depuis « Ma journée » et l'accueil (« En ce moment ») : « Encaisser 224 € »
  ouvre 4 gros boutons (Carte (TPE), Espèces, Virement, Chèque), avec « Et la voiture est rendue »
  (coché quand elle est prête) ; on revient sur la journée. « Autre montant, carte cadeau… » mène à
  la fiche du RDV.
- **L'étape suivante ressort** (Arrivé → En cours → Prêt → Rendu) en doré ; « En ce moment » sur
  l'accueil a ses étapes et son bouton « Encaisser », comme l'écran du bureau.
- **Les RDV écrits directement dans Google Agenda** apparaissent aussi dans « Ma journée », l'agenda,
  l'écran du bureau et la liste des RDV (avant : seulement sur l'accueil).
- Le créneau choisi dans « Nouveau RDV » est lisible (doré) ; les messages (« 224 € encaissés ·
  Carte (TPE) — tout est réglé. ») ne se coupent plus en colonnes.
- Boutons d'au moins 44 px de haut sur téléphone et tablette ; les pages s'affichent sans
  animation de glissement.
- Accueil : le nom du client ouvre son RDV ; « 2 RDV aujourd'hui » ouvre « Ma journée ».
- Statistiques et Fiche Google : un bouton « ‹ Atelier » pour revenir (l'appli installée n'a pas de
  bouton retour) ; barre de gauche : « Plus d'outils ».
- Textes techniques retirés (Gmail, médiateur) ; l'écran du bureau ne déborde plus.

## Garder une voiture plusieurs jours : « 2 jours », « 3 jours »… (23 novembre 2026) — remplacé le 24 novembre (durée en heures, blocs)

- Dans « Durée » (autres prestations de « Nouveau RDV », réservation en ligne d'un prix convenu) :
  après « 8 h (1 journée) », **« 2 jours », « 3 jours », « 4 jours », « 5 jours »**. Ce sont des jours
  ouvrés de 8 h à 17 h, à partir du jour et de l'heure choisis ; le week-end et les jours fériés
  sont sautés (un jeudi pour 3 jours : jeudi, vendredi, lundi jusqu'à 17 h).
- L'agenda est bloqué sur toute la période (plus de créneau en ligne ces jours-là), la voiture
  apparaît chaque jour dans « Ma journée », l'écran du bureau et l'accueil avec « jour 2/3 », et
  l'e-mail du client indique « 8 h 00 → lundi 7 décembre, 17 h 00 ».
- Les durées de 8 h 15 à 10 h, qui ne tenaient pas dans une journée, sont retirées de la liste.

## Nouveau RDV : l'acompte au choix ; « Durée » pour les autres prestations (23 novembre 2026)

- Paiement **« Acompte en ligne »** : sous le choix, **« 30 % du total »** (calculé tout seul) ou
  **« Montant au choix »** (on tape la somme, au moins 1 €). Le récapitulatif, le lien Stripe et
  l'e-mail au client prennent ce montant (« Régler 100 € et confirmer »).
- **Autres prestations** : la case « Min. » devient une liste **« Durée »** (15 min à 10 h, « 1 h 30 »…),
  avec des titres de colonnes sur ordinateur (Prestation, Libellé, Prix, Durée). La durée sert à
  trouver un créneau assez long dans l'agenda. Sur téléphone, prix et durée côte à côte.

## Prix convenu sans devis rédigé : le client réserve son créneau et paie l'acompte (23 novembre 2026)

- Dans la réponse à une demande de devis, avec un **montant** et le bouton « J'accepte ce devis » :
  nouveau cadre **« Le client réserve en ligne »** (prestation convenue, durée du rendez-vous devinée
  d'après la demande, acompte facultatif, 30 % si vide). Le client qui accepte voit la prestation et
  le prix, choisit son créneau dans l'agenda (de la bonne durée) et paie l'acompte : le rendez-vous
  est confirmé, la demande passe en « Validé », sans appel.
- Pour une demande déjà envoyée (ou déjà acceptée) : carte **« Réservation en ligne »** sur la page du
  devis, pour l'ouvrir sans renvoyer d'e-mail, avec **« Copier le lien »** et **« Par SMS »** ; elle se
  modifie ou se retire. Un devis rédigé et envoyé garde la main (ses lignes).
- Dans l'e-mail du client, quand il peut réserver en ligne (prix convenu ou devis rédigé), le bouton
  devient **« J'accepte et je choisis mon rendez-vous »**, avec « Choisissez votre rendez-vous dans
  notre agenda et réglez l'acompte en ligne : il est confirmé tout de suite » (validé sur un e-mail
  test). Sans réservation en ligne : « J'accepte ce devis », l'atelier rappelle.

## « Masquer les chiffres » : le mode discret devant les clients (23 novembre 2026)

- Un bouton **œil** en haut de chaque page (téléphone), tout en haut de la barre de gauche
  (ordinateur, tablette : « Masquer les chiffres », au-dessus de la recherche) et sur l'écran du
  bureau : touché, **tous les montants en euros sont remplacés par •••**, sans rien laisser deviner,
  pas même le nombre de chiffres (chiffre du mois, encaissé,
  caisse du jour, montants des RDV, des devis, des clients…), sur toutes les pages, jusqu'à ce qu'on le
  touche à nouveau. Le réglage est gardé sur l'appareil (le téléphone et l'écran du bureau se règlent
  chacun) et s'applique avant l'affichage de la page : aucun montant n'apparaît, même un instant.

## Devis : l'acompte choisi devis par devis (23 novembre 2026)

- Dans l'éditeur de devis, **« Acompte à la réservation »** : en % ou en €, avec le montant calculé en
  direct (« le client règle 150 €, reste 250 € à l'atelier »). Laissé vide : 30 % comme d'habitude ;
  au moins 1 €, jamais plus que le total.
- Le montant choisi est repris partout : l'aperçu, le PDF, le message pré-rédigé (« un acompte de
  150 € » ou « de 50 % (200 €) »), la page du devis en ligne, et le paiement Stripe quand le client
  réserve son créneau depuis le devis. Les e-mails et l'agenda disent alors « acompte » sans « 30 % ».

## Réseaux sociaux : calendrier éditorial ; menu « + » rangé (23 novembre 2026)

- **Menu « + » raccourci** à 5 entrées (RDV, devis, client, dépôt, idée de vidéo) et « Tout le reste » ;
  la page « Plus » est rangée par thème (Clients et partenaires, Argent, Visibilité, Outils).
- **Onglet « Réseaux sociaux »** pour le rythme de 3 vidéos par jour aux meilleurs horaires (10 h la
  transformation, 12 h le conseil ou le jeu, 18 h l'atelier) :
  - **calendrier des 14 jours** : un point par créneau (or en préparation, vert programmé, vert pâle
    publié, vide), le détail du jour avec ses vidéos et ses stories ; les vidéos se programment toujours
    dans Metricool (bouton direct), sans liaison automatique (l'API Metricool demande l'offre Advanced) ;
  - **chaque créneau vide propose une idée** du bon thème, pas déjà prise dans la semaine : « Planifier
    cette idée » la met au calendrier avec son script plan par plan et sa légende (hashtags compris) ;
  - **« À filmer aujourd'hui »** : pour chaque voiture du jour, les plans à prendre selon la prestation
    (vitres, feux, phares, detailing…), avec le rappel de l'accord du client et de la plaque cachée ;
  - **idées et scripts** : 33 idées (transformations, satisfaisant, conseils, jeux, coulisses, offres),
    chacune avec son accroche des 2 premières secondes, son déroulé, ses plans et sa légende à copier ;
    « Ce qui marche en ce moment » : les règles et formats qui marchent sur les réels ;
  - **fiche d'un contenu** : jour, créneau, format (réel, story, publication, carrousel), où il en est
    (idée → à tourner → tourné → monté → programmé → publié), script, légende, lien Drive ;
  - **réglages** : le lien du dossier Drive des rushs (les derniers fichiers s'affichent une fois le
    dossier partagé avec le compte de service), le nombre de vidéos par jour.
- **Accueil** : carte « Réseaux du jour » (les 3 vidéos du jour et les voitures à filmer).

## Pros : deux formules, Revente et Apporteur ; véhicules vendus ; RDV venus des réseaux (22 novembre 2026)

- **Formule Revente** (inchangée) : le code pro PRO-… donne −10 % (−15 % dès le 11e véhicule du mois)
  sur les véhicules que le pro amène et refacture.
- **Formule Apporteur** : chaque pro a aussi un code client (ex. AUTOPLUS) à donner à ses clients :
  −5 % pour eux, et 5 % du prix avant remise crédités sur le compte du pro quand le RDV est soldé (ou
  « Rendu ») ; rien si le RDV est annulé. Crédit valable 12 mois, jamais versé en argent : il se
  déduit de prestations (sur un RDV à l'atelier, en réservant depuis l'espace pro, ou en générant un
  code promo du montant voulu, en une fois, pour soi ou un proche ; refusé au-delà du crédit ; un code
  pas encore utilisé s'annule et le crédit revient). Les deux formules sont cochées par défaut sur la
  fiche du pro ; les taux et la durée se règlent dans « Conditions des pros ». Convention et dossier
  PDF mis à jour (article daté pour les pros qui avaient déjà signé).
- **Clients → Importer un fichier (Excel)** : un .xlsx ou un .csv, colonnes reconnues par leur titre
  (corrigeables), aperçu avant d'importer. Aucun doublon : un client déjà dans l'app (même e-mail,
  même téléphone, même immatriculation avec le même nom, ou même nom sans coordonnées) est seulement
  complété (champs vides, véhicule nouveau, notes ajoutées), rien n'est écrasé ; les doublons du
  fichier sont fusionnés ; le même fichier réimporté n'ajoute rien. Tout ce qui est importé compte
  comme **client** (pas prospect), depuis sa date de première visite si le fichier la donne ; la
  première liste importée est passée en clients. Sur la fiche d'un prospect : « Passer en client ».
- **Rédiger un devis dans l'app** : « Nouveau devis » en haut de l'onglet Devis et dans le menu « + »
  (client du fichier trouvé par son nom, un pro, ou un nouveau client ; « Un particulier » ou « Un
  professionnel » : société, SIRET et adresse à part, le PDF au nom de la société « à l'attention
  de » son contact, la fiche client passée en « Professionnel »), depuis une demande de devis
  (« Rédiger le devis ») ou une fiche client (« Nouveau devis », à côté de « Nouveau RDV ») : prestations du catalogue (prix publics remplis tout seuls) ou
  écrites à la main, quantités, remise en % ou en €, durée, remarque ; total en direct ; « Voir le
  PDF » (booking/devis.js, numéro D-AAAAMM-NNNN, mentions légales) ; « Envoyer » : le même e-mail
  que les réponses aux devis, PDF joint, bouton « J'accepte ce devis » ; la demande passe en « Devis
  envoyé » avec son montant. Le brouillon se garde. La ligne « Médiateur : à compléter » n'apparaît
  plus sur les PDF (rappel dans l'app tant qu'il n'est pas choisi).
- **Devis accepté → le client réserve seul** : le bouton « J'accepte ce devis » ouvre la page du
  devis (www.solarcar37.fr/devis/) avec ses lignes, sa remise, son total ; « Choisir mon rendez-vous »
  montre les créneaux libres pour la durée du devis, puis les conditions et le paiement de l'acompte
  sur Stripe : le rendez-vous est confirmé au paiement, le devis passe en « Validé » (canal « Devis
  en ligne »). « Accepter sans réserver » reste possible (l'atelier rappelle).
- **Livre des recettes** (Plus → Livre des recettes) : chaque encaissement dans l'ordre (acomptes en
  ligne, TPE, espèces, chèque, virement, paiements en ligne après coup, cartes cadeaux vendues,
  adhésions Premium, remboursements en négatif ; jamais une carte cadeau dépensée ni un crédit pro),
  par mois ou par année, totaux par mode, chiffre encaissé depuis le 1er janvier, export Excel.
- **Sauvegarde** : chaque 1er du mois, un e-mail à l'atelier avec le livre des recettes du mois
  passé, le cumul de l'année et une sauvegarde (clients, rendez-vous, devis) en fichiers Excel ; un
  bouton « M'envoyer la sauvegarde maintenant ».
- **Paiements Stripe** (Plus → Paiements Stripe) : disponible et en attente sur Stripe, calendrier
  des virements vers la banque (quotidien, délai ; manuel, hebdo, mensuel signalés), informations
  que Stripe attend, derniers paiements (disponibles le…) et derniers virements (arrivés le…).
- **Rétractation** : l'e-mail du lien de paiement (réservation par téléphone ou e-mail) rappelle le
  droit de rétractation de 14 jours ; les conditions de réservation ont le formulaire type.
- **Acompte et ponctualité** : l'acompte réserve le créneau et n'est pas remboursé ; prévenu au moins
  72 h avant, le rendez-vous est déplacé et l'acompte conservé pour la nouvelle date ; au-delà de
  15 minutes de retard sans prévenir, le rendez-vous peut être annulé, l'acompte conservé. Sur le
  site (conditions, case à cocher), les devis PDF, les e-mails de rendez-vous (confirmation, lien de
  paiement, déplacement, réservation pro) et l'annulation à l'atelier (« Reporté » coché d'office à
  plus de 72 h, « Conservé » sinon).
- **Devis** : adresse en champs (adresse, complément, code postal, ville) ; message au client
  pré-rédigé à partir des prestations, chaleureux (film nanocéramique Beluga, garantie à vie, teinte
  choisie ensemble…), « Rédiger le message pour moi », et réécrit tant qu'il n'est pas retouché.
- **Aperçu du devis avant l'envoi** : « Voir le devis avant l'envoi » montre l'e-mail et le devis
  (en page, lisible sur téléphone) tels que le client les recevra ; « Envoyer » ou « Modifier ».
- **Société d'un client pro** : champ « Société » sur la fiche client ; « Nouveau RDV » et « Nouveau
  devis » : « Un particulier » / « Un professionnel » ; le nom du contact sans « (Société) » ; la
  société dans l'agenda Google, « Ma journée », la fiche RDV, l'e-mail « Nouveau RDV » ; les
  réservations depuis l'espace pro aussi.
- **Téléphone** : plus d'espace en bas des pages (rien caché sous la barre du bas) ; les choix à
  cocher ne font plus déborder la page (Nouveau RDV, devis) ; en-tête de « Ma journée » qui passe
  à la ligne.
- **Client pro sans formule** : sur la fiche d'un pro, aucune formule cochée = client pro uniquement
  (une société qui fait son propre véhicule) : prix public, pas de code, pas d'espace partenaire ni
  de dossier ; « Nouveau RDV » prérempli avec sa société.
- **Fiche client** : « + Ajouter un véhicule » ; un véhicule retiré (vendu) reste affiché en grisé
  avec sa date, à remettre ou à effacer.
- **Nouveau RDV** : pris via Instagram, Facebook, TikTok ou Autre (à préciser) ; « D'où viennent les
  RDV » sur la carte du chiffre du mois, avec une légende sous chaque chiffre.

## Espace atelier : la journée, les papiers, l'écran du bureau, l'agenda, les pros (21 novembre 2026)

- **Ma journée** (/atelier/journee) : les voitures du jour, Arrivé / En cours / Prêt (e-mail « votre
  véhicule est prêt ») / Rendu ; état des lieux, photos, certificat, encaisser ; caisse du jour ;
  suivis J+7 avec « Demander un avis Google » (l'e-mail de J+7 n'a plus de lien d'avis).
- **Fiche RDV** : encaisser (TPE, espèces, virement, chèque), déplacer (créneaux libres, e-mail),
  annuler (acompte reporté / remboursé Stripe / remboursé à l'atelier / conservé, e-mail), photos
  avant/après compressées dans le navigateur.
- **État des lieux** (points, photos, signature du client) → bon de dépôt PDF ; **certificat de pose**
  (teinte par vitre, schéma, film nanocéramique gamme Beluga, garanties à vie, entretien, loi des 70 %)
  → PDF envoyé au client. Textes du film et des garanties : `content/pricing.js` (`tintFilm`).
- **Recherche** (nom, plaque, téléphone, e-mail, code pro, « / »), **chiffre du mois** et objectif sur
  l'accueil, **écran du bureau** (/atelier/ecran : plein écran, frise du jour, son), **agenda**
  semaine/mois en couleurs par prestation, **dépôt de véhicule** (non bloquant), gestes sur téléphone
  (glisser un devis, tirer pour actualiser).
- **Fiche client** : type particulier/pro, dates, plusieurs véhicules, filtres et tri, export de la
  sélection. **Réservation du site et Nouveau RDV** : Marque / Modèle / Année / Immatriculation.
- **Espace pro** : réservation de 1 à 5 véhicules à la suite sur les créneaux libres, à l'atelier ou
  chez le pro, remise appliquée (10 %, 15 % dès le 11e du mois), atelier prévenu.

## Nouveau RDV : téléphone, e-mail ou atelier ; acompte réglé au TPE ; nouveaux e-mails clients (19 novembre 2026)

- « Rendez-vous pris… » : **Téléphone**, **E-mail** ou **Atelier**, à cocher à chaque fois (plus de
  choix par défaut). Repris dans l'e-mail « Nouveau RDV » (« pris par e-mail · acompte payé en
  ligne »), l'agenda, la liste des RDV et les e-mails au client : « Suite à notre appel
  téléphonique » / « Suite à notre échange par e-mail » / « Suite à votre venue à l'atelier ».
  Une erreur se corrige sur la page du RDV (« Rendez-vous pris » → Corriger), agenda compris.
- Paiement : **Acompte au TPE** (déjà réglé en CB à l'atelier) en plus du lien Stripe et de « Sur
  place » : montant tapé, ou 30 % si vide ; le RDV est confirmé tout de suite, « Acompte réglé au
  TPE » dans l'agenda, l'e-mail atelier et la page du RDV, « Acompte réglé à l'atelier » pour le client.
- E-mails des clients (lien de paiement, confirmation, mise à jour, rappel de la veille) : nouveau
  design — bandeau noir, état du RDV, date en grand, prestations avec prix, encadré doré (déjà réglé
  en doré, reste à régler en doré et en gras), bouton en haut ; 600 px au plus, net sur PC et téléphone.

## Carte cadeau et SOLAR CAR Premium (18 novembre 2026)

- **Carte cadeau** en ligne (`/carte-cadeau/`) : 50, 100, 150, 250 € ou montant libre, 3 finitions en
  3D, envoi au destinataire le jour choisi, valable 12 mois, dépensée en ligne (seule ou avec un
  paiement Stripe, la part de la carte mise de côté pendant le paiement) ou à l'atelier, en
  plusieurs fois.
- **SOLAR CAR Premium** (`/premium/`) : 19,99 € par an sans renouvellement automatique, −10 % sur tout,
  un niveau et un cadeau par prestation de 80 € ou plus, comptée le jour du RDV s'il n'est pas
  annulé (Ignition → Infini, 9 niveaux ; Hyper envoie une carte cadeau de 50 € toute seule), offres
  réservées aux membres par
  e-mail, « Mon espace Premium » installable sur le téléphone, code de parrainage pour les proches.
- Espace atelier : onglet **Cartes & Premium**, badge Premium et niveau (clients, RDV), « Régler avec
  une carte cadeau », codes promo réservés aux membres, −10 % automatique au « Nouveau RDV ».
- Tâche du matin (7 h UTC) : cartes programmées et rappels Premium ; le bilan mensuel y passe le 1er.
  Détails : `docs/CARTES.md`.

## Espace atelier : modifier un RDV confirmé (prestations ajoutées) (18 novembre 2026)

- Chaque RDV a sa page (Rendez-vous → la date) : prestations, remises, déjà réglé, **reste à régler à
  l'atelier**. « Ajouter une prestation » : prix, remise en %, durée (le RDV peut être allongé dans
  l'agenda), récapitulatif mis à jour envoyé au client si coché ; retrait d'une prestation ajoutée.

## Réservation : vitres 2 h + feux 1 h la paire ; un « Dépôt » ne bloque rien (18 novembre 2026)

- Les durées s'additionnent : vitres teintées 2 h, feux 1 h la paire (complet + feux arrière : 8 h-11 h).
- Un événement « Dépôt » (dépôt du véhicule) ou marqué « Disponible » dans l'agenda SOLAR CAR ne
  bloque plus de créneau (`busyFor`, `DROP_OFF` dans `booking/worker.js`) ; l'accueil de l'atelier
  le montre à part, jamais comme « prochain RDV ».

## Nouveau rendez-vous : « Par téléphone » ou « À l'atelier » (18 novembre 2026)

- Choix en haut du formulaire, repris dans l'e-mail « Nouveau RDV » (« pris par téléphone · acompte
  payé en ligne »), l'agenda (« Pris à l'atelier le … »), la liste des RDV et le message au client ;
  les RDV du site restent « réservés en ligne ». Un RDV pris sur place sans e-mail du client envoie
  quand même « Nouveau RDV » à l'atelier.

## Nouveau rendez-vous : remise exceptionnelle en % ou en € ; journaux du serveur (18 novembre 2026)

- « Nouveau rendez-vous » (au téléphone ou à l'atelier, plus seulement « par téléphone ») : champ
  **Remise** en % ou en €, sans créer de code promo, cumulable avec un code ; ligne « Remise » dans
  le récapitulatif, l'e-mail, l'agenda et la page de confirmation du site. Message automatique
  neutre (« Merci pour votre confiance ! »).
- Workers Logs activés (3 jours) pour contrôler les parcours de réservation.

## Accueil : nouveau titre « Contraste » (18 novembre 2026)

- « SOLAR / CAR » en capitales très larges et grasses (Archivo, ivoire) et un « 37 » géant en
  italique Instrument Serif doré (rose pendant le thème Néon), choisi parmi six pistes
  (`design/titre/`, variante B). Le titre reste le vrai h1 « SOLAR CAR 37 ». La police Archivo est
  préchargée sur l'accueil seulement (`titleFont`, `scripts/build.mjs`).

## Espace atelier : notifications sur l'iPhone et l'ordinateur (17 novembre 2026)

- Réglages → Notifications → « Activer sur cet appareil » : nouvelle demande de devis, message
  d'un client, devis accepté, RDV ou acompte payé, même l'espace fermé (iPhone : l'espace posé sur
  l'écran d'accueil, iOS 16.4+). Web Push signé et chiffré par le serveur lui-même
  (`booking/push.js`), sans service extérieur. Tests : `booking/test/push.test.mjs`.

## Réservation : trois modèles connus pour chaque catégorie de véhicule (17 novembre 2026)

- Page de réservation et « Nouveau RDV » de l'espace atelier : chaque catégorie montre trois
  modèles courants (ex. Citadine : Audi A3, Mercedes Classe A, BMW Série 1), pour que le client
  trouve la sienne. Liste : `models` dans `content/pricing.js` (`example` reste la voiture photographiée
  du simulateur).

## Noël : une vraie chute de neige sur les pages (17 novembre 2026)

- Thème Noël (1er-31 décembre, `content/themes.js`) : flocons à six branches et flocons ronds sur
  trois profondeurs, qui tombent en se balançant, par-dessus les pages (sous l'en-tête, sans gêner
  les clics). `src/js/snow.js` : une seule toile, lancée une fois la page chargée, moins de flocons
  sur téléphone, en pause quand l'onglet est caché, rien pour les visiteurs qui réduisent les
  animations. Aperçu : `?apercu-theme=noel`.

## Réservation : 4 créneaux par jour, 8 h, 10 h, 13 h, 15 h (17 novembre 2026)

- Sur le site comme dans l'espace atelier, les départs ne sont plus proposés tous les quarts
  d'heure mais à 8 h, 10 h, 13 h et 15 h : une voiture par créneau, plus de matinée coupée par un
  départ à 9 h 45. La durée réelle reste vérifiée : un travail de plus de 2 h prend aussi le
  créneau suivant. Dans l'espace, « Date et heure au choix » permet toujours une autre heure.
- **2 h par rendez-vous** : vitres teintées (toutes les formules), pare-brise, feux, seuls ou
  ensemble, prennent un créneau de 2 h ; une voiture qui demande plus se rallonge à la main dans
  l'agenda, et les créneaux libres suivent. La page de réservation n'affiche plus de durée par
  formule (« pare-brise : dans le même créneau »). Les autres prestations de l'espace atelier
  (phares, ciel étoilé…) gardent leur durée, ajoutée aux 2 h.
- **Feux teintés seuls : 1 h la paire**, et ils bouchent les trous : quand un créneau de 2 h est
  déjà en partie pris (voiture rallongée 8 h-11 h), l'heure qui reste (11 h-12 h) est proposée pour
  des feux ; un créneau entier reste à son départ fixe (pas de 9 h sur une matinée vide).
- Réglages : `starts`, `jobMinutes` et `fill` dans `content/booking.js` ; tests `booking/test/schedule.test.mjs`.

## Espace atelier : rendez-vous pris par téléphone, lien de paiement de l'acompte (17 novembre 2026)

- « + Nouveau → Rendez-vous par téléphone » : fiche du client, prestations aux prix du site (vitres
  par catégorie et formule, pare-brise, feux, et rénovation de phares, ciel étoilé, detailing,
  covering… à prix tapé), récapitulatif calculé à mesure, créneaux libres des trois agendas.
- Acompte 30 % ou totalité : e-mail au client avec le lien Stripe (2 h à 24 h), créneau bloqué
  pendant ce temps, lien à copier ou à envoyer par SMS / WhatsApp, annulable ; payé : RDV confirmé
  dans l'agenda et e-mails comme une réservation en ligne. « Sur place » : RDV inscrit tout de suite.
- Créneau : « Créneaux libres de l'agenda » sur un mois, comme la page de réservation du site, ou
  « Date et heure au choix » ; mot pour le client rédigé tout seul d'après le rendez-vous.
- Nouvelle icône de l'application (blason dans un engrenage noir sur fond or).
- Tests : `booking/test/rdv.test.mjs` (4 scénarios).

## Espace atelier vivant : le garage du site en fond, accueil en direct, suivi automatique des devis (17 novembre 2026)

- **Décor** : le garage de nuit du site sous chaque page (néons du plafond, sol mouillé, fumée,
  poussière, balayage de lumière), aux couleurs de l'habillage saisonnier ; panneaux de verre fumé ;
  barre à gauche sur ordinateur, barre en bas et bouton « + » sur téléphone ; « + Nouveau ».
- **Accueil** : RDV en cours (avancement, reste à encaisser) ou prochain (compte à rebours), suivi
  des devis en 5 cases, « À traiter », fil « En direct », les 7 prochains jours de l'agenda SOLAR CAR
  37 (tous les RDV, pas seulement ceux réservés en ligne), le mois en chiffres.
- **En direct** : mise à jour toute seule toutes les 30 s (`/atelier/live`), notifications à l'écran
  (nouvelle demande, message d'un client, devis accepté, RDV payé), jamais pendant une saisie.
- **Statuts des devis** : nouveau statut « Réponse reçue » (le client a écrit après le devis) ;
  « à relancer » après 7 jours sans nouvelles (message de relance prêt) ; « Sans suite » tout seul
  après 14 jours, et retour automatique si le client répond ; délais réglables (Réglages).
- Essai : `DEMO=1 npm run booking:dev`. Tests : `booking/test/discussion.test.mjs` (nouveau scénario),
  `booking/test/gmail.test.mjs`. Plan de la suite : `docs/ATELIER-PLAN.md`.

## Espace atelier aux couleurs de l'atelier ; discussions de devis liées à Gmail (17 novembre 2026)

- **Allure** : noir, or et ivoire du site, polices Geist et Instrument Serif, logo SOLAR CAR en
  en-tête, icône de l'écusson (application sur l'écran d'accueil), barre d'onglets en bas sur
  téléphone, bulles de discussion. Le logo apparaît aussi en tête de tous les e-mails.
- **Devis** : un onglet, une discussion par demande (photos affichées), réponse depuis l'atelier
  (montant, pièces jointes, bouton « J'accepte ce devis ») ou depuis Gmail (relais
  `devis@reponse.solarcar37.fr`, en service une fois la règle Cloudflare créée). Statuts
  automatiques : Devis envoyé à la première réponse, Validé quand le client accepte (page
  `/devis/` du site) ou réserve en ligne la même prestation ; Sans suite à la main.
- Les demandes portent un numéro (« Demande de devis n°12 — … »).
- Essais : `booking/test/discussion.test.mjs` (9 scénarios), `booking/test/mime.test.mjs`.

## Demandes de devis par le serveur du site : e-mails propres, accusé de réception (17 novembre 2026)

- Le formulaire de devis n'utilise plus FormSubmit : il envoie la demande au serveur de
  réservation, qui l'écrit dans le fichier clients et envoie deux e-mails depuis
  reservation@solarcar37.fr. À l'atelier : « Prénom Nom via SOLAR CAR 37 », objet « Demande de
  devis — véhicule · prestation », photos jointes ; « Répondre » écrit au client, avec sa demande
  citée en français (plus d'e-mail en anglais, de tableau « Name / Value » ni de publicité). Au
  client : un accusé de réception avec le récapitulatif, même objet (la réponse de l'atelier arrive
  en conversation séparée : Resend remplace l'identifiant des e-mails).
- Essai réel le 17 novembre 2026 : les deux e-mails arrivent en boîte de réception (SPF, DKIM et
  DMARC valides), photo jointe.
- Une même demande n'est envoyée qu'une fois (30 minutes côté serveur, 15 côté site) ; si l'e-mail
  à l'atelier ne part pas, rien n'est gardé et le visiteur peut renvoyer.
- Photos allégées dans le navigateur avant l'envoi (2 000 px) ; le formulaire marche aussi sans
  JavaScript ; mentions légales : le serveur et le service d'envoi Resend à la place de FormSubmit.
- Tests : `booking/test/quote.test.mjs` (7 scénarios) ; en local, les e-mails attrapés se lisent sur
  `http://localhost:8787/dev/mails`.

## Formulaire de devis : une demande = un e-mail ; Cloudflare Web Analytics (17 novembre 2026)

- FormSubmit : le formulaire envoie à l'alias aléatoire de contact@solarcar37.fr (e-mail
  d'activation) au lieu de l'adresse. Il ne sert qu'au formulaire de devis (`/contact/`).
- Avant l'activation, FormSubmit garde chaque demande et la transmet après le clic sur
  « Activate Form » ; le site affichait pourtant « L'envoi n'a pas abouti, réessayez », et chaque
  nouvel essai arrivait en un exemplaire de plus (5 copies d'une même demande et 4 e-mails
  d'activation le 17 novembre). Cette réponse compte maintenant comme un envoi réussi : le
  visiteur voit le message de remerciement et ne renvoie rien. Une demande identique renvoyée
  dans les 15 minutes reste bloquée comme avant.
- Cloudflare Web Analytics : jeton dans `content/site.js`, script ajouté par le build de
  production et autorisé par la Content-Security-Policy (plus d'erreur dans la console) ;
  l'installation automatique de Cloudflare reste à couper (`docs/STATISTIQUES.md`).

## Habillage saisonnier : Néon jusqu'au 30 novembre, Noël en décembre (17 novembre 2026)

- Tout le site change d'habit selon la date (jour à Paris), sans reconstruction : `content/themes.js`
  (dates), un petit script en tête de page pose `data-saison` sur `<html>` avant l'affichage.
  Hors des dates, le noir et or habituel. Aperçu : `?apercu-theme=neon`, `?apercu-theme=noel`,
  `?apercu-theme=aucun` (retour aux dates).
- **Néon** (17-30 novembre, sortie de GTA 6) : couleurs coucher de soleil (rose, orange, violet,
  cyan), boutons dégradé coucher de soleil avec halo néon, boutons secondaires cyan, mots en
  italique des titres en dégradé, surtitres cyan, liseré néon sous l'en-tête, néons du fond rose et
  cyan, logo recoloré (blason en coucher de soleil, nom blanc vers rose), et en bas de chaque page un
  soleil rayé sur une grille néon entre des palmiers. Dessin original : aucune image, aucun logo,
  aucune police du jeu.
- **Noël** (1er-31 décembre) : boutons rouge laqué, guirlande lumineuse qui scintille sous
  l'en-tête, neige qui tombe, bord de neige sur le pied de page, bonnet de Noël sur le logo.
- Logos : `node scripts/logo-saisons.mjs` (dérivés des logos `*-clair-*`, rien de redessiné) ;
  palmiers : `node scripts/saisons-decor.mjs`. Le logo d'une saison n'est téléchargé que pendant
  sa saison.
- Les couleurs dorées du CSS passent par `--accent-rgb` (même rendu hors saison).
- Mouvements (grille, neige, guirlande) coupés si l'appareil demande moins d'animations.

## Noël jusqu'au 24 décembre, compte à rebours, code dans le devis, annulation à 72 h, agenda à 6 mois (17 novembre 2026)

- NOEL : −15 % sur toutes les prestations, réservations et demandes de devis du 1er au 24 décembre
  à 23 h 59, illimité ; bandeau Noël sur ces dates. Réécrit une fois dans la base de l'atelier
  (`rev` dans `content/promos.js`).
- Compte à rebours : « Jusqu'au 24 décembre à 23 h 59 », « Plus que 7 jours », puis le dernier jour
  les heures, minutes et secondes ; dans le bandeau, sous le code de la réservation et du devis. À
  minuit, le bandeau s'en va et la remise disparaît de la page.
- Demande de devis : champ « Code de parrainage ou code promo » ; le code est vérifié, son état le
  jour de la demande est écrit dans l'e-mail et dans le fichier clients.
- Réservation : « Code de parrainage ou code promo », un seul code (rappel sous le champ).
- Annulation remboursée au moins 72 h avant (au lieu de 48 h) ; créneaux proposés environ 6 mois à
  l'avance (au lieu de 2).
- Statistiques : « Publicité » compte aussi les annonces TikTok (`ttclid`) et les liens d'annonce en
  `utm_medium=cpc` (Instagram, Facebook).
- Conditions de réservation : section Codes promo.

## Tableau de bord des statistiques, bilan mensuel (15 novembre 2026)

- Page `/stats` refaite dans le style « garage de nuit » du site : fond animé (lueurs dorées, sol
  de garage en perspective), cartes en verre avec un reflet qui suit le pointeur, polices du site
  (Geist, Geist Mono, Instrument Serif) servies par le serveur, chiffres qui défilent, apparition
  des cartes au défilement ; tout s'arrête si l'appareil demande moins d'animations.
- Phrase de bilan en tête (en hausse, en baisse, stable) ; courbe des visites avec la période
  précédente et lecture point par point (souris, doigt, flèches du clavier) ; tendances dans chaque
  chiffre clé ; « Sur 100 visites » ; « Mois par mois » sur 12 mois ; appareils ; pages classées.
  Couleurs des données (ambre et bleu) vérifiées pour le daltonisme et le contraste sur fond noir.
- Bilan mensuel par e-mail le 1er de chaque mois (`booking/stats-report.js`, cron Cloudflare) :
  mois écoulé contre mois précédent et même mois un an plus tôt ; rien avant la première visite du
  site public. Aperçu dans le navigateur (`/stats/bilan`), envoi d'essai réussi.
- Nouvelle source « Publicité (Google Ads) » : clics d'annonce reconnus au `gclid`
  (seule sa présence est transmise) ou à `utm_medium=cpc`.
- Tests : 17 (dont le bilan mensuel et le cron) ; captures téléphone et ordinateur, page vide et
  remplie, e-mail ; vérification en ligne (page, polices, bilan, réservation).

## Statistiques de visite (14 novembre 2026)

- Chaque page envoie sa vue et les actions des visiteurs (appel, e-mail, clic « devis »,
  simulateur 3D, itinéraire, demande envoyée) au serveur de réservation, sans cookie, sans
  adresse IP ni identifiant conservés. Une visite = une arrivée depuis l'extérieur ; source
  (moteurs, fiche Google, accès direct, réseaux sociaux, autres sites), téléphone ou ordinateur.
  Robots, outils de test et appareils désactivés (`?stats=off`) exclus.
- RDV payés comptés par le serveur à la confirmation Stripe, avec le montant.
- Base SQLite d'un Durable Object Cloudflare (`booking/stats.js`), effacement après 25 mois.
- Page `/stats?cle=…` (`booking/stats-page.js`) : visites, pages vues, demandes, RDV, appels,
  taux de contact, évolution par jour / semaine / mois, sources, pages, appareils, comparaison
  avec la période précédente et avec l'ancien site local.fr. Sans script, CSP stricte, non
  indexée ; testée sur téléphone et ordinateur, thème clair et sombre.
- Aperçu GitHub Pages et paiements de test comptés à part (« Aperçu »).
- Mentions légales : paragraphe « Mesure d'audience » et lien pour ne plus être compté.
- Cloudflare Web Analytics prêt pour le build de production (`business.stats.cloudflareToken`,
  CSP adaptée), à activer à la mise en ligne.
- Serveur redéployé et vérifié en ligne (créneaux, comptage, page protégée par la clé).
  Tests : `npm run test:booking` (16 tests), visites réelles simulées dans Chromium.

## Optimisation complète (13 novembre 2026)

### Sécurité
- Content-Security-Policy dans chaque page (balise meta, valable aussi sur GitHub Pages) :
  seuls le site, FormSubmit et Google (avis) sont autorisés ; le script en ligne de l'en-tête
  l'est par son empreinte ; WebAssembly permis pour décoder les modèles 3D (meshopt).
  Testée sur les 33 pages, ordinateur et téléphone : aucune violation, avis Google chargés.
- Build de production : `_headers` (Netlify, Cloudflare Pages) et `.htaccess` (Apache, OVH) avec
  CSP complète (frame-ancestors), HSTS, nosniff, X-Frame-Options, Referrer-Policy,
  Permissions-Policy, COOP ; cache d'un an pour les fichiers à empreinte, d'une semaine pour
  les médias ; compression. `/.well-known/security.txt`.
- Workflow GitHub : actions épinglées à un commit, identifiants non conservés, audit npm.
  Dependabot mensuel. Faille de `glob` / `minimatch` dans l'outil des modèles 3D corrigée
  (`overrides`) : `npm audit` à 0.
- Mentions légales : durée de conservation des demandes (référentiel CNIL).
- `docs/SECURITE.md` : ce que fait le site, ce qui reste à faire sur les comptes (2FA, domaine,
  DMARC, clé Google Maps, alias FormSubmit).

### Performance
- Film d'accueil : la version nette ne se télécharge qu'au premier défilement ; les téléphones
  s'arrêtent à la version 720p (11 Mo) sauf connexion rapide signalée par le navigateur.
  Accueil mobile sans défilement : 23,7 Mo → 2 Mo.
- Fond animé : rien n'est dessiné ni téléchargé avant le chargement de la page ; l'emblème est
  construit à ce moment-là (à ses vraies proportions, 256 × 308, version 512 px) ; son reflet et
  l'or des boutons sont animés par transform (le processeur graphique s'en charge, plus de
  repeinture à chaque image).
- Logos partenaires chargés à l'approche de leur bandeau (`content-visibility`), photo du
  simulateur de vitres en chargement différé.
- Accueil sur écrans peu hauts (portables 1280 × 720, tablettes à l'horizontale) : le texte
  d'ouverture ne passe plus sous la barre d'onglets du film.
- Apparition au défilement réservée à ce qui est encore sous l'écran : ce qui est visible au
  chargement n'est plus masqué puis réaffiché (plus de clignotement, image principale à
  l'heure). Première photo des pages Guides et Réalisations chargée en priorité.
- Navigation quasi instantanée sur Chrome et Edge : la page visée est préchargée dès le
  survol de son lien (règles de spéculation, autorisées par la CSP).

### Formulaire
- Contrôle du numéro de téléphone réparé : son motif perdait ses barres obliques dans le
  gabarit, Chrome le jugeait invalide et ne vérifiait rien (erreur dans la console). Testé
  sous la CSP de production : envoi simple (JSON) et avec photo (multipart) sans erreur, numéro
  invalide refusé avec le message sous le champ.

### Mesures (Lighthouse mobile, build de production servi comme GitHub Pages)
- Accessibilité 100, bonnes pratiques 100 et SEO 100 sur toutes les pages (sauf la page
  « merci », volontairement exclue de Google).
- Performance : accueil 97-98 (23,7 Mo → 2 Mo), pages de prestations 96-98, guides 96-98,
  pages locales 98-100, atelier 100 ; page Guides 90 (8 photos portrait dans la grille).
  Les mesures varient de quelques points d'un passage à l'autre.

### Référencement
- Pages locales : 8 communes (plus de 11 000 habitants) au lieu de 14, chacune avec son propre
  récit du trajet et deux réalisations de l'atelier ; La Riche, Fondettes, Rochecorbon,
  Vernou-sur-Brenne, Monnaie et Parçay-Meslay listés sur `/zones-intervention/` sans page.
  Texte commun entre deux pages locales : 44 % → 31 %. L'A10 est nommée comme telle.
- H1 de l'accueil : « SOLAR CAR 37 — Vitres teintées, detailing & covering près de Tours ».
- Description de la page covering ramenée sous 160 caractères.
- Données structurées : adresse Google Maps permanente de la fiche (CID) en `hasMap` et `sameAs`.
- Plan du site : chaque page liste les photos qu'elle affiche vraiment (131 images, dont les 31
  de la galerie).
- `docs/SEO-LOCAL.md` : la marche à suivre hors du site (Search Console, fiche Google, avis,
  annuaires, marques partenaires, suivi).

## V3 — refonte (sombre, moderne, moins de simulateurs)

### Pages de prestations complètes, contact, fond animé
- Pages longues (`content/sections/`) : forfaits, tableaux comparatifs, blocs, étapes, avec
  liens internes ; questions ajoutées à chaque FAQ (données structurées FAQPage).
  - Detailing : simulateur retiré (page, guides, code), quatre forfaits sur devis (Essentiel,
    Éclat, Correction, Signature céramique), ce que comprend chaque forfait, options, étapes,
    cire / scellant / céramique, rayures, fourchettes de prix constatées en France (une
    quinzaine d'ateliers, aucun nommé, distinctes de nos tarifs), entretien.
  - Ciel étoilé : fonctionnement, réglages, densité, véhicules compatibles, pose, usage, devis.
  - Vitres teintées : grille des 10 catégories, vitres concernées, teintes, loi, calcul vitre ×
    film, types de films, avantages, pose, entretien ; chiffres tirés de `pricing.js` et
    `regulation.js`.
  - Covering : marques de films (3M, Avery Dennison, TeckWrap, Oracal, APA, Ravoony…) et
    nuanciers à l'atelier sur rendez-vous, zones, finitions, choix de la teinte, tenue,
    covering / peinture / PPF, couleur et carte grise (à confirmer avant mise en ligne).
  - Nouvelle page Déchromage (`/dechromage/`), rattachée au savoir-faire covering.
- Simulateur photo des vitres teintées (`src/js/tint-simple.js`) : 10 catégories, vitres
  arrière / avant / toutes, teinte, vitres choisies assombries et entourées d'or, prix TTC,
  devis prérempli, simulateur 3D à un clic. S'active quand les photos des 10 véhicules sont
  fournies (`content/tint-photos.js`, `node scripts/tint-photos.mjs`).
- Accueil : grille « six savoir-faire » en 3 × 2 (2 × 3 sur tablette), plus de trou.
- Contact : champs obligatoires signalés en rouge sous chaque champ et dans un récapitulatif,
  objet « Nouvelle demande de devis », plus jamais d'ouverture de la messagerie (en cas
  d'échec : « Réessayer » et téléphone). Emplacement prêt pour la réservation en ligne
  (`business.bookingUrl`).
- Fond animé : le blason officiel en fine pièce d'or qui tourne lentement, reflet et
  étincelles (CSS seulement, discret, à l'arrêt si moins d'animations demandées).
- Audit des 40 pages : aucun lien ni ancre cassés, textes alternatifs, un H1 par page, titres
  et descriptions uniques et à la bonne longueur, plan du site complet.

### Vraies photos sur l'accueil et dans les guides
- « Un atelier, six savoir-faire » : chaque carte montre une photo de l'atelier au lieu d'un
  rendu 3D (Panamera, Cayenne aux feux foncés, BMW M2, McLaren 720S, BMW Série 2, Porsche 911).
- Guides pratiques : une photo réelle par guide (liste et en-tête de chaque guide), toutes
  différentes, avec une image de partage 1200×630 tirée de la photo.
- Nouvelles photos préparées (plaques recouvertes) : Porsche Cayenne et Peugeot 206 aux feux
  arrière foncés, Porsche 911 de face devant l'atelier.

### Photos de réalisations
- 15 réalisations réelles et 32 photos, triées parmi plus de 80 envoyées (seulement les plus
  belles et les plus parlantes) : vitres teintées (Panamera 4, Cayenne Coupé, A7 Sportback,
  C 63 Break, A 45), covering (McLaren 720S, BMW M2 violette, BMW or chromé, A6 Allroad kaki,
  Classe A), detailing (BMW M2, Porsche 911, Mazda 3), ciel étoilé (BMW Série 2, Audi S1).
- Toutes les plaques recouvertes du cache-plaque SOLAR CAR 37 (en perspective), plaques
  d'autres voitures pixelisées, enseignes et plaques « Even Parc » masquées (panneau repeint
  de sa propre couleur sombre), lettrages d'arrière-plan floutés, métadonnées supprimées.
- Légère retouche commune (contraste, couleurs, coins assombris) et débruitage : 7,9 Mo pour
  toutes les versions web (vignettes 320 px, cartes 960 px, plein écran téléphone 1280 px).
- En-têtes en vraies photos : Panamera (vitres teintées), BMW M2 (detailing), BMW Série 2
  (ciel étoilé), McLaren 720S (covering), avec une version écran large (voiture à droite,
  titre lisible à gauche) et une version téléphone ; la voiture est nommée dans la légende.
- Page covering : la McLaren 720S racontée en détail (de l'orange d'origine au noir satiné,
  photo pendant la pose), puis les autres réalisations covering.
- Galerie `/realisations/` avec filtre par prestation ; ailleurs, les cartes restent courtes
  (pas de texte répété d'une page à l'autre).

### Textes sans répétitions entre pages
- Analyse de toutes les pages indexables (phrases de 8 mots ou plus présentes sur plusieurs
  pages, similarité deux à deux) : 34 phrases répétées → 1 (un titre de guide repris dans ses
  liens, normal).
- Pages de communes : introduction et FAQ construites à partir du trajet réel de chaque commune,
  liste des prestations resserrée ; similarité maximale entre deux communes 0,64 → 0,44 (ce
  qui reste : la fin du trajet, commune à toutes, et les noms et prix des prestations).
- Liens croisés entre prestations : une courte accroche par prestation (`tagline`) au lieu de la
  même phrase partout ; appel à l'action des guides propre à chaque guide (`simPitch`).
- Index des guides : le résumé de chaque guide, plus la copie de son introduction ; encart
  « guide » des prestations sans recopie du texte du guide.

### Fiche Google reliée
- Lien de la fiche Google et lien « Laisser un avis » renseignés (`business.google`) : les
  boutons d'avis ouvrent directement la fiche, et la fiche est citée dans les données
  structurées (`sameAs`).
- Avis en direct (accueil et page Atelier) : note, nombre d'avis et les 5 avis que Google
  renvoie, chargés à chaque visite (clé Google Maps limitée aux adresses du site, plafond de
  requêtes par jour ; au-delà, les boutons restent). Les avis défilent en bandeau comme les
  marques partenaires : pause sous la souris, au clavier ou d'un toucher sur téléphone, à
  l'arrêt si moins d'animations demandées ; initiale de l'auteur si sa photo ne charge pas.

### Film d'accueil V4 : garage sombre premium
- Nouveau décor : un garage de 2,50 m sous plafond, sol en dalles PVC noires avec un cadre de
  dalles jaunes centré sur la voiture, murs gris anthracite, réglettes LED au mur et en
  corniche qui se reflètent sur la carrosserie, plafond entièrement étoilé (fibres qui
  scintillent). Plus lisible que le studio noir de la V3, tout en restant sombre.
- Porsche gris anthracite métallisé, qui se détache du fond ; bandeau de feux arrière allumé
  d'un bout à l'autre pendant tout le film.
- Detailing : le flanc est d'abord terne, avec de fines micro-rayures circulaires visibles
  dans les reflets ; derrière la ligne de polissage, la peinture devient brillante.
- Covering : le film carbone ne se pose que sur le capot (la pièce du modèle 3D), plus sur les
  ailes ni le pare-chocs.
- Rendu (`scripts/film/garage.js`, `scripts/film/scene.js`) : contours lissés en fin d'image
  (FXAA) en 4K au lieu du multi-échantillonnage, 11 s par image au lieu de 19 ; sol, murs et
  plafond découpés en carreaux de 0,8 m (une image au sol noir en 4K) ; à 16 s, la caméra
  tournait de 0,8° sur deux images en ralentissant : l'inclinaison s'estompe maintenant en
  douceur (aussi dans la visite 3D) ; sept reflets de LED présents sur une seule image
  remplacés par le mélange des images voisines.
- Même durée (47 s, 48 images/s) et mêmes chapitres. Encodage un cran plus compressé : le
  grain et les étoiles qui scintillent coûtent des octets sans gain visible. 1080p 25 Mo,
  1440p 31 Mo, 4K 47 Mo, mobile 21 Mo (V3 : 23, 28, 44 et 21 Mo).

### Logos officiels des partenaires, en doré
- Bandeau « Nos marques partenaires » : les logos officiels de Milwaukee, TeckWrap, RUPES,
  Solar Screen, TEGO, STEK, Protector, Koch-Chemie, Polytop, Avery Dennison, APA et Ravoony,
  pris sur le site de chaque marque, plus 3M ; tous peints dans l'or du site. Milwaukee et
  Koch-Chemie sans leur slogan ; APA en une couleur, le A découpé dans le pentagone. Oracal
  écrit en doré : Orafol ne publie pas le logo. Cover Styl retiré (films pour l'ameublement,
  sans rapport avec l'automobile).
- `scripts/partner-logos.mjs` fait de chaque logo une silhouette détourée (logo en couleurs,
  sur fond blanc ou coloré), et la page donne à chacun à peu près la même surface : un
  logotype long et fin pèse autant qu'un logo compact.
- RUPES ne publie qu'un logo de 150 px (son espace presse demande une inscription) : il est
  agrandi avant d'être tracé, une version vectorielle fournie par RUPES le remplacerait.
- Mentions légales : les marques et logos des fabricants cités appartiennent à leurs
  propriétaires.

### Film d'accueil V3 : plus fluide, covering carbone, ciel étoilé plus long
- Lecture image par image (`src/js/film-frames.js`, WebCodecs) au lieu de sauter dans la vidéo :
  un saut coûte au navigateur 40 ms en 1080p et plus de 100 ms en 4K, d'où une vingtaine
  d'images par seconde au défilement ; l'image suit maintenant le défilement au rythme de
  l'écran, dans les deux sens. Repli automatique sur la vidéo classique ailleurs.
- 48 images par seconde au lieu de 24 (images intermédiaires calculées en 4K, pas inventées
  par interpolation) et défilement un peu plus long (6,5 écrans au lieu de 4,6) : 1,8 fois
  plus d'images par centimètre de défilement.
- Vitres teintées : une lumière douce derrière la voiture se voit à travers les vitres ; la
  custode passe du clair au noir pendant que la vitre avant reste claire (70 % minimum à
  l'avant). La vitre de custode droite du modèle 3D, masquée par erreur, est rétablie.
- Ciel étoilé : entrée plus lente et longue pause sous le pavillon étoilé (4 s de plus), avec
  plus de défilement pour ce chapitre.
- Nouvelle étape Covering : un film effet carbone (sergé 2×2) se pose sur le capot, du
  pare-brise vers le nez, avec la ligne de pose ; onglet Covering et lien vers la page
  covering. Film de 47 s.

### Film d'accueil en 4K, net sur tous les écrans
- Film recalculé image par image en 3840×2160 (864 images, 24 images/s, anticrénelage
  multi-échantillons), dans un studio noir : sol éclairé en cercle qui se fond dans le noir,
  reflets en longues lignes sur le vernis, léger grain et vignettage. Scène, trajectoire et
  rendu dans le dépôt (`scripts/film/`), pour pouvoir le refaire ou le modifier.
- Caméra : entre par la vitre passager qui descend, passe entre les sièges sous le ciel étoilé
  (arceau masqué pour le voir en entier) et ressort par la même vitre, sans traverser la
  carrosserie ni le rétroviseur.
- Corrigé : éclairs blancs sur certaines images (cônes de lumière des phares), tache beige sur
  les vitres latérales (reflet d'une lampe du décor). Contrôle automatique image par image.
- Une version par écran, choisie selon la largeur affichée × la densité de pixels : 1080p,
  1440p ou 4K sur écran large ; sur téléphone et tablette en hauteur, le centre de l'image en
  9:16 sur toute la hauteur (720×1280 ou 1214×2160) au lieu d'une vidéo agrandie et floue.
  Une version légère répond au défilement en une seconde, la nette prend le relais en fondu ;
  économiseur de données ou 2G : la version légère seule. Poids : légère 1,0 Mo, 1080p
  14,5 Mo, 1440p 17,3 Mo, 4K 27,1 Mo ; téléphone 1,1 Mo puis 6,5 ou 13,4 Mo.
- Si un appareil ne lit pas la version choisie (décodeur, mémoire), la version juste en
  dessous prend le relais ; avec 2 Go de mémoire ou moins, jamais la plus lourde.
- Vérifié dans le navigateur sur 10 écrans (ordinateur 1440 px à 4K, Mac Retina, iPhone,
  Android, iPad debout, téléphone couché) : bonne version chargée, lecture, suivi du défilement.
- Images de chapitre (avant chargement de la vidéo, sans JavaScript) jusqu'à 2560 px, et en
  9:16 pour les téléphones.

### Film d'accueil V2 : un plan par prestation
- Nouveau film de 36 s (Porsche 911 GT3 RS dans le studio), un plan par prestation :
  phares jaunis qui redeviennent clairs, ligne de polissage sur le flanc, vitres arrière qui
  foncent (l'avant reste clair), feux arrière allumés puis fumés, ciel étoilé.
- Ciel étoilé : la vitre passager descend quand la caméra entre et remonte quand elle ressort
  (un léger voile sur la vitre la rend visible pendant qu'elle bouge).
- Feux arrière : bande lumineuse fine et nette, sans halo flottant à côté de la voiture ni
  effet néon (moins de flou et d'éclat sur ce plan).
- Légendes chiffrées calées sur l'image : « Optique : avant / après », « Lumière transmise à
  l'arrière : 70 % → 5 % ». Onglets : Phares, Detailing, Vitres teintées, Feux teintés, Ciel
  étoilé (le covering, sans plan dans le film, reste dans les prestations et le menu).
- Vidéos web : version légère 0,9 Mo puis 1080p 5,4 Mo sur écran large ; sur téléphone (écran
  en hauteur), le centre de l'image en 3:4 (1,0 Mo puis 810×1080, 2,9 Mo) au lieu d'une vidéo
  16:9 agrandie et floue ; images de chapitre en version portrait aussi.
- Correctif du site d'aperçu : les adresses des vidéos n'avaient pas le préfixe
  `/Site-Solar-Car/` (attributs `data-*` non réécrits par `scripts/rebase.mjs`), la vidéo ne se
  chargeait pas et seules les images fixes des chapitres s'affichaient.

### Vidéo d'accueil au défilement
- La visite 3D de l'accueil est remplacée par une vidéo que le défilement fait avancer et
  reculer (`src/js/film.js`, réglages dans `content/film.js`), gardée en mémoire après
  l'affichage de la page (avance et retour instantanés). Encodage dédié, sans images B.
- Chargement rapide : une version légère (360p, 0,9 Mo) répond au défilement en 1 à 2 s, la
  version nette (900p ordinateur 4,5 Mo, 720p téléphone 3,1 Mo, au lieu de 1080p 12 Mo) se
  télécharge derrière et prend le relais en fondu, au même instant du film.
- Textes des prestations et barre d'onglets (Phares, Detailing, Vitres teintées, Feux teintés,
  Covering, Ciel étoilé) calés sur la vidéo ; un onglet amène au bon moment du film.
- Rythme : chaque prestation a la même longueur de défilement, les passages entre deux
  prestations sont franchis vite (parcours total ≈ 5 écrans au lieu de 7,5).
- Sans JavaScript, avec mouvements réduits ou économiseur de données : les chapitres l'un sous
  l'autre sur leur image tirée de la vidéo (`public/img/film/`).
- `node scripts/film-assets.mjs <vidéo-1080p> [vidéo-720p]` prépare une nouvelle vidéo.
- La visite 3D reste disponible sur `/design/visite-3d/` (non indexée) ; `npm run stills` s'en sert.

### Fond animé plus vivant
- Le fond bouge dès que la page est chargée : fumée qui dérive et respire, poussière qui monte
  dans la lumière, néons qui respirent, balayage de lumière toutes les 9 s.

### Design « garage de nuit »
- Thème sombre sur tout le site (noir profond, cartes en verre fumé, or du blason pour les
  accents), logo en version claire pour l'en-tête et le pied de page.
- Polices : Geist (texte, titres serrés), Instrument Serif italique pour le mot fort des titres
  (`*mot*` dans `content/site.js`), Geist Mono pour surtitres, chiffres et prix.
- Fond animé commun (`src/js/ambient.js` + section « garage ambience » de `main.css`) : néons du
  plafond en perspective, sol mouillé, fumée dessinée sur place, balayage de lumière, grain.
  Pause pendant la visite 3D, immobile si l'utilisateur réduit les animations.

### SEO et contrôles
- Titres ramenés à 60 caractères et descriptions à 160 au plus (affichage complet dans Google),
  pages de communes comprises.
- Manifeste : l'icône `favicon.svg` (absente, erreur 404 dans la console) est retirée.
- Carte 3D : libellés à 12 px minimum (lisibilité mobile) ; surtitres à 12 px.
- Correctif : la carte de l'atelier débordait de l'écran sur ordinateur ; un bouton au libellé
  long dépassait sur les écrans de 360 px (les boutons peuvent maintenant passer à la ligne).
- Contrôle des 37 pages (animations figées) : aucune erreur, aucun lien cassé, aucune page
  orpheline, aucune violation d'accessibilité (axe, WCAG 2.2 AA), aucun débordement mobile.
  Lighthouse : SEO 100 et accessibilité 100 sur les pages mesurées.

### Vitesse (mesures Lighthouse mobile, conteneur sans carte graphique)
- Néons du plafond et reflets du sol dessinés une fois sur un canevas (au lieu de plans 3D en
  CSS, coûteux à peindre) ; la fumée et le balayage de lumière ne bougent qu'après le premier
  geste du visiteur (défilement, toucher, souris, clavier).
- Test de prise en charge de la 3D (contexte WebGL) fait au moment de lancer une scène, plus au
  chargement : plusieurs secondes gagnées sur les appareils sans carte graphique.
- Simulateurs sur ordinateur : la 3D démarre quand la vue est vraiment à l'écran ; carte 3D :
  près de l'écran et après un premier geste (image fixe avant).
- Contact 38 → 77, vitres teintées 58 → 93, page Tours 62 → 95 (même machine de mesure).

### Moins de simulateurs
- Simulateur covering retiré : la page `/covering-dechromage/` garde ses offres, le nuancier
  3M™ Série 2080 (tableau des références vérifiées), la préparation, la FAQ et le devis.
- Simulateur de rénovation de phares retiré : la page `/renovation-phares/` affiche un tableau de
  tarifs (rénovation des deux phares, option céramique) et les limites de la rénovation.
- Accueil : le point interactif covering de la visite 3D est retiré ; les chapitres covering et
  phares n'annoncent plus de simulateur. Le guide « phares jaunis » renvoie vers la prestation.
- Code et images supprimés : `src/js/sim/covering.js`, `src/js/sim/headlights.js`,
  `src/js/tour/covering-spot.js`, aperçus `sim-covering-*` et `sim-headlights-*`, zones covering
  du X6 et styles associés. Simulateurs conservés : vitres teintées, feux, detailing, ciel étoilé.

## V2 — en cours

### Phase 1 — Audit initial
- Audit complet : `docs/V2-AUDIT.md` (build, 32 pages, accessibilité, performance, conformité).
- Tableau de bord : `docs/V2-ROADMAP.md`.

### Phase 2 — Fiabilité commerciale et conformité
- `content/pricing.js` devient la source unique des prix : titres SEO, descriptions, FAQ, guides,
  gabarits et données structurées lisent `priceText` (plus aucun prix recopié en dur).
- Prix en attente de validation (`validated: false`) jamais affichés : PPF teinté, fourchettes
  ciel étoilé et detailing préparées mais remplacées par « sur devis ».
- `content/regulation.js` : seuil de 70 % (vitrage + film), sanctions, dérogations exactes (véhicules
  blindés homologués, 3 affections listées par l'arrêté du 18 octobre 2016), règle des feux.
- Simulateur de vitres : statut routier sous chaque zone (autorisé, conformité à vérifier, sous le
  seuil dans la plupart des cas, visualisation esthétique) ; plus de « film 70 % conforme » ; la case
  « j'en accepte la responsabilité » est retirée (l'accord du client ne remplace pas la règle) ;
  la demande de devis transmet le statut de chaque zone.
- Simulateur de feux : choix covering / PPF teinté, avec description factuelle de chaque matériau.
- Allégations retirées ou corrigées : « films homologués », « le film protège l'optique »,
  « protection céramique longue durée », dépose du film avant contrôle technique.
- Mentions légales : section tarifs (indicatifs), médiation de la consommation (à compléter),
  notice RGPD complète (finalité, base légale, destinataires et transfert hors UE, durée, droits, CNIL).

### Correctifs prioritaires (P0/P1 de l'audit)
- Accueil : titre, texte et boutons lisibles et cliquables dès l'ouverture, pendant le chargement
  de la 3D (ils attendaient auparavant le téléchargement de la voiture, ~5,8 Mo).
- En-tête mobile : bouton « Devis » et bouton d'appel toujours visibles, hors du menu (la barre
  d'actions du bas est masquée pendant la visite 3D).
- Indicateur de chargement de la 3D déplacé en haut sur mobile (il chevauchait un bouton).

### Phase 3 — Design premium (accueil, accessibilité)
- Accueil : « SOLAR CAR 37 » en grand (reflet doré lent), « Esthétique & personnalisation
  automobile », « Atelier à Vouvray — Tours (37) », deux actions (« Demander un devis »,
  « Découvrir l'expérience » qui fait entrer la caméra dans l'atelier), accès direct aux cinq
  prestations, indication « faites défiler » quand la 3D est active.
- « Passer la visite » devient « Aller aux prestations ».
- Débordement horizontal mobile de l'accueil corrigé.
- Accessibilité : contrastes des pastilles inactives conformes (4,5:1), `aside` imbriqués remplacés
  (axe-core : 0 violation sur les 32 pages).

### Phase 4 — Visite immersive
- Parcours raccourci : 6,3 écrans de défilement sur ordinateur (13,4 auparavant), 5,3 sur mobile
  (`mobileScale` 0,85), même trajectoire de caméra ; fondus des chapitres ajustés.
- « Découvrir l'expérience » fait voler la caméra jusqu'au premier chapitre ; repères cliquables
  sur la ligne de progression (un par chapitre, zone tactile 24 px).
- Rendu à la demande : pleine cadence pendant les mouvements, ~20 i/s quand seuls les étoiles ou
  le trafic extérieur bougent, aucun rendu quand tout est immobile (reprise au défilement).
  Mesure : 2 rendus en 3 s immobile au lieu d'environ 180.

### Phase 5 — Simulateurs
- Communs : bouton « Réinitialiser » ; réglages mémorisés 14 jours sur l'appareil et repris au
  retour (avec « Repartir de zéro ») ; sur téléphone et en économie de données, la 3D ne se
  télécharge qu'au toucher de « Lancer la vue 3D » (l'aperçu fixe reste affiché avant).
- Feux : bouton « Avant / après » (mêmes feux sans film, allumés ou au freinage).
- Ciel étoilé : réglage d'intensité, bouton « Éteindre / Allumer », note sur les options selon le kit.
- Rénovation de phares : six étapes pédagogiques le long du curseur et de la démonstration
  (optique ternie → préparation → polissage → transparence → protection → résultat) et limites
  de la rénovation affichées.
- Detailing : différence entre entretien, polissage, correction et protection céramique expliquée.

### Phase 6 — Conversion
- Pièces jointes : envoi classique multipart (méthode documentée par FormSubmit pour les fichiers)
  puis page de confirmation `/contact/merci/` (non indexée) ; sans fichier, l'envoi rapide (AJAX)
  est conservé. Testé avec un FormSubmit simulé ; le vrai service reste à tester après activation.
- Formulaire : rendez-vous souhaité facultatif (date, matin/après-midi), clairement présenté comme
  une demande et non une réservation ; consigne « inutile d'envoyer une carte grise complète ».
- Suivi de conversion sans traceur ni cookie ni donnée personnelle (`window.sc37Events`, événement
  `sc37:event`) : clics devis, appel, itinéraire, devis depuis un simulateur, 3D lancée, demande
  envoyée ou en erreur. Prêt pour un outil de mesure sans cookie s'il est choisi plus tard.
- Architecture de la future réservation en ligne : `docs/RESERVATION.md`.

### Phase 7 — Réalisations
- `content/realisations.js` : liste administrable des vraies réalisations (photos clients uniquement,
  jamais de rendu 3D présenté comme une réalisation). Vide pour l'instant : la galerie, son lien de
  menu, son entrée de sitemap et ses blocs ne sont pas générés tant qu'elle est vide.
- Dès la première réalisation : page `/realisations/` filtrable par prestation, bloc « dernières
  réalisations » sur l'accueil et sur chaque page de prestation, bouton « Demander une prestation
  similaire », comparateur avant/après accessible (clavier, toucher, souris).
- Testé avec des données temporaires (non publiées).

### Phase 8 — Performance, résilience
- Accueil sur téléphone : la 3D se charge après l'affichage de la page, quand le téléphone est
  disponible (LCP labo 38,4 s → 2,3 s ; ordinateur 7,5 s → 1,3 s).
- Connexion lente (2G/3G), économie de données ou mouvements réduits : accueil en image fixe, avec
  un bouton « Lancer la visite 3D » si l'appareil en est capable.
- Paramètre `?static` réparé (l'expression régulière était cassée par un échappement).
- Pages de simulateurs sur mobile : 312 Kio au lieu de 6,8 Mio avant interaction.
- Carte 3D : plus de tentative (ni d'erreur console) sans WebGL, l'image fixe reste.
- Constat : modèles 3D déjà compressés (meshopt, quantification, textures WebP).

### Phase 9 — SEO
- Sitemap : `lastmod` = date de la dernière modification réelle du contenu de chaque page
  (empreinte dans `content/lastmod.json`), plus la date du build.
- Trois guides factuels : prix des vitres teintées près de Tours (depuis la grille centrale), choix
  de la teinte (5 % à 70 %), film nano-céramique (principe, sans chiffres non sourcés).
- Chaque page de prestation renvoie vers tous ses guides.
- Plan de mise en production et de migration du domaine : `docs/MIGRATION-DOMAINE.md` (aucun DNS
  modifié).

### Phase 10 — Tests finaux
- Prix de la configuration par défaut écrits dans le HTML des simulateurs (visibles avant le script
  et sans JavaScript).
- `scripts/serve.mjs` : chemin servi normalisé (un chemin avec « .. » était refusé).
- Tests exécutés : audit des 36 pages (0 erreur, 0 lien cassé, 0 violation axe-core), 4 scénarios
  clients (citadine 5 %, phares, ciel étoilé, mobile sans GPU), aperçu GitHub Pages simulé en
  sous-dossier (visite, simulateur, formulaire avec photo, aucune ressource en erreur), lecture
  complète du detailing en 3D, Lighthouse avant/après.

### Modèles 3D : Volkswagen Crafter et cache-plaques
- Catégorie « utilitaire » du simulateur de vitres : Volkswagen Crafter fourni par l'atelier
  (`.usdz` converti, 84 Mo → 2,9 Mo), peinture, vitres (pare-brise, portes avant, vitres
  latérales, porte coulissante, portes arrière) et feux arrière nommés
  (`assets-src/models/crafter.prep.json`, `content/cars/crafter.js`). Plus de silhouette provisoire.
- Cache-plaque SOLAR CAR 37 posé sur la plaque d'origine de toutes les voitures 3D (A 45, A5,
  CLA, X6, Crafter, en plus de la Porsche), hauteur relevée par balayage de chaque modèle ;
  visible aussi sur les voitures garées en décor.
- Aperçus des simulateurs vitres et feux régénérés (cache-plaque visible).

### Photos de réalisations (chaîne prête, en attente des fichiers)
- `scripts/photos.mjs` : pose du cache-plaque SOLAR CAR 37 en perspective sur la plaque, plaques
  d'autres véhicules pixelisées, métadonnées retirées (position GPS des iPhone), versions web.
- Dessin du cache-plaque partagé entre la 3D et les photos (`src/js/plate-art.js`).
- Réalisations déclarées : Audi A5 Coupé S line (3 photos) et Volvo V60 ; elles s'affichent dès
  que leurs photos retouchées existent. La photo de trois quarts arrière de l'Audi devient l'en-tête
  de la page vitres teintées (avec la mention « Réalisation de l'atelier ») et son image de partage.
- Cartes de la galerie : vignettes pour passer d'une photo à l'autre.

### Formulaire : aucune demande perdue si l'envoi échoue
- Si le service d'envoi refuse la demande (formulaire pas encore activé, panne, réseau), le visiteur
  voit « Envoyer ma demande par e-mail » (sa messagerie s'ouvre avec toute la demande rédigée) et
  « Appeler l'atelier », au lieu d'un simple message d'erreur.

### Covering & déchromage
- Nouvelle prestation et page `/covering-dechromage/` (H1 « Covering et déchromage automobile près de
  Tours ») : trois offres (complet, partiel, déchromage) « Sur devis », simulateur, films, finitions et
  préparation, tableau des références, réalisations (bloc prêt, vide pour l'instant), FAQ, devis.
- Partout dans le site : menu « Nos prestations », cartes de l'accueil, accès direct, pied de page, cases
  du formulaire, prestations liées, données structurées, sitemap.
- Nuancier 3M™ Série 2080 : 29 références vérifiées sur 3M France (fiche et date pour chacune),
  recherche par nom ou code, filtres famille / finition / effet, pastilles accessibles au clavier (une
  seule tabulation, flèches), état choisi signalé par un anneau et une coche. 2080-HG61 et 2080-S327 :
  vues seulement sur le site américain, non intégrées.
- Simulateur sur le BMW X6 M déjà présent (pièces renommées, géométrie identique) : covering complet
  (17 pièces peintes), partiel (toit, capot, coques de rétroviseurs, becquet, une référence chacun),
  déchromage des vraies pièces chromées (calandre, ouïes d'ailes) en noir brillant, satiné ou mat,
  combinable. Vitrages, pneus, jantes, optiques, grilles et joints jamais modifiés.
- Vues 3/4 avant, profil, 3/4 arrière, toit ; « Voir l'origine » / « Voir ma configuration » ;
  « Réinitialiser » ; récapitulatif copiable ; lien partageable (identifiants seulement, validés) ;
  « Demander un devis pour cette configuration » préremplit le formulaire.
- Performance : code et catalogue chargés à l'approche du simulateur ; sur téléphone et en mouvements
  réduits, 3D au toucher de « Activer le simulateur 3D » ; un matériau par zone, aucun shader recréé au
  changement de film (40 changements mesurés) ; densité de pixels 1 (téléphone) / 1,5 ; pas de voitures
  garées ; relance contrôlée après perte du contexte 3D (tous les simulateurs).
- Accueil : chapitre « 04 — Covering & déchromage » dans la visite (6,9 écrans au lieu de 6,3, autres
  chapitres inchangés), point interactif sur la portière (clavier, toucher) : la caméra s'approche, un
  film 3M™ 2080-M21 se pose sur la carrosserie, la peinture d'origine revient en sortie. JS ajouté :
  1,6 Ko gzip ; aucun téléchargement covering à l'accueil.
- Formulaire : protection contre les doublons (double clic, renvoi de la même demande dans les 15 min).
- Détails, sources, mesures et procédure d'ajout d'une référence : `docs/COVERING.md`.

### Correctif : éléments de la visite qui disparaissaient après des allers-retours
- Cause : le régulateur de performance retirait des éléments dès que la médiane dépassait 30 ms
  entre deux images ; un écran à 60 Hz qui tourne à 30 images/s donne 33 ms, donc chaque série de
  mouvements retirait quelque chose (netteté, voitures garées, puis tous les reflets du sol).
- Désormais : deux fenêtres lentes consécutives sont nécessaires, les à-coups isolés (compilation,
  allers-retours rapides) sont ignorés, la netteté baisse d'abord (sous ~25 images/s), les voitures
  garées ne partent que sous ~18 images/s et les reflets sous ~15 images/s soutenues. Même règle
  pour les simulateurs.

### Correctif : textes de la visite invisibles après la perte de la 3D (téléphones)
- Cause : quand le navigateur retire la mémoire graphique de la page (deuxième scène 3D comme la
  carte, autre application, onglet en arrière-plan), la visite passait en version fixe sans remettre
  ses chapitres d'aplomb : titres, textes et boutons restaient invisibles.
- Désormais : la visite attend que le navigateur rende la 3D et reprend là où elle était ; sinon
  elle se relance une fois sur une nouvelle zone de dessin (modèle repris du cache) quand elle est à
  l'écran ; en dernier recours, version fixe avec tous les chapitres lisibles.
- Le régulateur de la visite ne retire plus jamais d'élément visible : seule la netteté baisse.
- Téléphone : sur l'accueil, la carte 3D démarre au toucher (« Afficher la carte 3D ») pour ne
  jamais avoir deux scènes 3D en même temps.
