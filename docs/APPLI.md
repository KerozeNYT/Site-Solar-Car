# Appli clients SOLAR CAR

L'appli des clients : `https://www.solarcar37.fr/appli/`. C'est une page du site qui s'installe
sur l'écran d'accueil du téléphone (« application web ») : pas d'App Store ni de Google Play, pas de
frais, les mises à jour arrivent d'elles-mêmes à chaque mise en ligne du site.

## Pour le client

1. Il scanne le QR code (affiche, comptoir, carte de visite) ou ouvre le lien.
2. **Créer mon compte** : prénom, nom, téléphone, e-mail, puis sa voiture (type, marque et modèle,
   plaque, teinte déjà posée ; tout est facultatif sauf le type si une voiture est ajoutée).
3. Il reçoit un **code à 6 chiffres** par e-mail (valable 15 minutes) et le tape : le compte est
   ouvert. Pas de mot de passe ; pour se reconnecter, un nouveau code.
4. L'appli lui montre comment l'**ajouter à l'écran d'accueil** (iPhone : bouton Partager, puis
   « Sur l'écran d'accueil » ; Android : « Installer »).
5. Au **premier lancement depuis l'écran d'accueil**, son **bon d'achat de 10 €** se débloque.

### Les écrans

- **Bienvenue et Accueil** : en haut, la **vitrine** des vraies réalisations de l'atelier (voir plus
  bas), puis son bon d'achat, ses prochains rendez-vous, les raccourcis.
- **Garage** : jusqu'à 6 voitures, chacune sur sa carte (peinture, nom, type, plaque, vitres), avec
  un simulateur de teinte : un échantillon de film posé sur une photo s'assombrit de « Origine » à
  5 % (glisser).
- **Réserver** : vitres teintées et feux, sur les créneaux libres de l'agenda. Le bon d'achat est
  déduit, l'acompte se paie par carte (Stripe). Les autres prestations (covering, detailing,
  rénovation de phares…) passent par une demande de devis.
- **Documents** : ses garanties en cours, puis chaque passage à l'atelier avec ses fichiers
  (certificats, état des lieux, facture) et ses photos avant / après (voir plus bas).
- **Premium** : les paliers et le bouton pour souscrire (paiement unique, pas de renouvellement
  automatique).
- **Profil** : ses coordonnées, ses notifications (voir plus bas), la déconnexion.

### La vitrine (16 décembre 2026, à la place de la voiture 3D)

Les voitures 3D qui tournaient (bienvenue, accueil, garage, inscription, réservation) sont retirées
de l'appli. En haut de la bienvenue et de l'accueil défilent 8 photos de **vraies réalisations**,
comme des stories : fondu, lent zoom, légende (prestation, voiture, finition) et bouton « Voir la
réalisation » qui ouvre sa page sur le site. Toucher à droite (ou glisser) : la suivante, à gauche :
la précédente ; un doigt posé met en pause. Avec « Réduire les animations », pas de défilement
automatique. Les photos et leur ordre : `SHOWCASE` dans `src/templates/appli.js` (une photo retirée
du site disparaît d'elle-même de la vitrine). Le site garde son film d'accueil et sa visite 3D.

## Mes documents (étape 2)

L'onglet **Documents** de l'appli est le coffre du client. Rien à faire de plus à l'atelier : ce
qui est déjà fait dans l'appli atelier y arrive tout seul.

| Ce que vous faites à l'atelier | Ce que le client voit dans l'appli |
| --- | --- |
| Certificat de pose vitres teintées enregistré | « Certificat de pose », garantie à vie (film et pose) |
| Certificat de garantie phares + PPF enregistré | « Certificat de garantie », garanti 10 ans, avec les années qui restent |
| Certificat de feux teintés enregistré, décharge acceptée | « Certificat de pose » (feux, sans garantie) |
| État des lieux (bon de dépôt) fait | « État des lieux », le bon de dépôt signé |
| Facture **validée** dans Abby (rendez-vous ou onglet Factures) | « Facture n° … », acquittée ou à régler |
| Photos avant / après ajoutées sur la fiche du rendez-vous | La comparaison avant / après sous le doigt |

Ce qui n'y apparaît jamais : un brouillon de facture, une facture annulée, un certificat de vitres
avant trop sombres tant que le client n'a pas accepté la décharge, un certificat de feux sans
décharge, un rendez-vous annulé (sauf sa facture), et rien d'un autre client. Les certificats faits
depuis la fiche client, sans rendez-vous, et les factures sans rendez-vous y sont aussi.

- **En haut** : le bouclier des **garanties actives** (vitres : à vie ; phares + PPF : jusqu'à la
  date de fin, puis elle disparaît).
- **Filtres** : tout, certificats, factures, photos.
- **Chaque passage** : le jour, la prestation, la voiture et la plaque, ses fichiers, ses photos
  (12 avant et 12 après au plus).
- **Un document touché** : sa fiche, puis **Ouvrir le PDF** (le lecteur du téléphone) ou
  **Enregistrer ou partager** (Fichiers, AirDrop, e-mail…).
- **Nouveau** : une pastille sur l'onglet Documents et sur l'accueil quand un document arrive ;
  elle part dès que le client a ouvert l'onglet.
- Sur l'accueil : la carte **Mes documents** (nombre de documents, garanties actives, le dernier).

## Notifications (étape 3)

Le client est prévenu sur son téléphone, même appli fermée, comme pour une appli du store.

| Notification | Quand | Réglage du client |
| --- | --- | --- |
| « Notifications activées » | Dès qu'il les active (montre que tout marche) | — |
| « Demain à 9 h : votre rendez-vous » | La veille, entre 18 h et 20 h (jour, heure, prestation, adresse) | Mes rendez-vous |
| « Votre véhicule est prêt » | Dès que vous passez le rendez-vous à **Prêt** dans Ma journée (avec l'e-mail), avec le reste à régler | Mes rendez-vous |
| « Votre bon d'achat expire bientôt » | 2 semaines avant la fin d'un bon ou d'une carte cadeau non utilisé, entre 10 h et 12 h | Mes rendez-vous |
| « Votre certificat est arrivé », « Votre facture est disponible » | 10 minutes après qu'un document arrive dans « Mes documents » (le temps de corriger) ; plusieurs à la fois : une seule notification | Mes documents |
| Votre message | Quand vous l'envoyez depuis l'atelier | Offres et nouveautés |

- **Côté client** : une carte « Activez les notifications » sur l'accueil de l'appli installée
  (avec un aperçu de notification), et la carte **Notifications** du profil : activer ou couper sur
  ce téléphone, puis les 3 choix (rendez-vous, documents, offres et nouveautés ; ce dernier vaut aussi
  pour les e-mails d'offres). Toucher une notification ouvre l'appli au bon écran.
- **iPhone** : les notifications n'existent que dans l'appli **ajoutée à l'écran d'accueil**
  (iOS 16.4 ou plus). Dans Safari, la carte du profil propose de l'installer. Android : partout.
- **La nuit** : rien entre 21 h et 8 h, sauf « véhicule prêt » et vos essais ; le reste part le
  matin.
- **Jamais deux fois** : chaque notification automatique a sa clé (le rendez-vous et son heure, le
  bon, le document). Un rendez-vous déplacé au lendemain redonne un rappel ; « Prêt » retiré puis
  remis, non.
- **Déconnexion** : le téléphone ne reçoit plus rien pour ce compte.

### Dans l'atelier

Onglet **Appli clients**, partie **Notifications sur leur téléphone** (le chiffre « avec les
notifications » y mène ; dans le tableau, la cloche « notifications » à côté de chaque client
concerné).

- **Automatiques** : les 4 ci-dessus, chacune activable ou non (toutes activées au départ).
- **Envoyer un message** : 4 modèles (Offre du mois, Créneaux libres, Nouveauté, Premium) à
  modifier, un titre (60 signes), un message (180), l'écran qui s'ouvre, et `{prénom}` remplacé par
  le prénom de chaque client. L'aperçu à droite montre l'écran verrouillé.
- **Envoyer l'essai** : sur le téléphone d'un client choisi (le vôtre si vous avez un compte dans
  l'appli), tout de suite, même la nuit.
- **Envoyer à N clients** : seulement ceux qui acceptent les offres, après avoir coché « Je confirme
  l'envoi ». Les 20 premiers partent tout de suite, les autres dans les minutes qui suivent (10 par
  minute). Le soir, tout part le lendemain à partir de 8 h.
- **Derniers envois** : chaque notification, combien de téléphones l'ont reçue, combien l'ont
  ouverte.

## Le bon d'achat de 10 €

- Un seul par client (par fiche client, pas par téléphone ni par adresse).
- Débloqué au premier lancement depuis l'écran d'accueil, pas dans le navigateur : c'est ce qui
  récompense l'installation.
- Valable **6 mois**, à son nom. C'est une carte cadeau de l'atelier (source « appli »), visible
  dans l'onglet Cartes cadeaux.
- Sur une réservation en ligne : déduit de l'acompte (s'il dépasse l'acompte, le reste est déduit
  du solde). À l'atelier : utilisable comme n'importe quelle carte cadeau.

## Pas de doublon dans les clients

À la création du compte, l'appli range le client sur une fiche existante :

1. la fiche qui a **la même adresse e-mail** ;
2. sinon, la fiche qui a **le même téléphone et les mêmes prénom et nom** (le téléphone seul ne
   suffit jamais : quelqu'un d'autre ne peut pas ouvrir la fiche d'un client avec son numéro) ;
3. sinon, une **fiche neuve** (origine « Appli SOLAR CAR »).

La fiche reprend le prénom, le nom, le téléphone et les voitures saisis dans l'appli.

## Dans l'atelier : onglet « Appli clients »

`atelier.solarcar37.fr/atelier/appli` (sur téléphone : menu **Plus**).

- Les chiffres : comptes, installées sur l'écran d'accueil, bons utilisés, clients qui ont réservé.
- Les filtres : installée, pas installée, bon utilisé, a réservé, nouveaux de la semaine.
- Le tableau : chaque client (lien vers sa fiche, « déjà client » s'il existait avant l'appli, ses
  voitures), son téléphone et son e-mail (sur ordinateur), l'appli (installée sur iPhone ou
  Android, le jour), le bon et les rendez-vous, la date d'inscription.
- Le **QR code** de l'appli et les liens vers l'affiche et le QR à imprimer.
- Sur la fiche d'un client : l'étiquette **« Appli installée »** ou **« Compte appli »**.

## À imprimer

- Affiche A4 : `https://www.solarcar37.fr/appli/affiche-appli.pdf`
- QR code seul (vectoriel, toutes tailles) : `https://www.solarcar37.fr/appli/qr.svg`
- Aperçu pour les réseaux sociaux : `https://www.solarcar37.fr/appli/og.jpg`

Pour les refaire après un changement de texte ou de design :
`npm run build && node scripts/appli-assets.mjs` (écrit `public/appli/` et
`booking/assets/appli-qr.js`).

## Sécurité

- Code de connexion : 15 minutes, 5 essais, 6 codes par heure et par adresse au plus. La page ne
  dit jamais si une adresse a déjà un compte.
- Le téléphone garde une clé de session ; la base n'en garde que l'empreinte (SHA-256). 8
  téléphones au plus par compte (les plus anciens sont déconnectés).
- Documents : chaque fichier passe par un **lien signé valable 6 heures**, propre au client. À
  chaque ouverture, le serveur vérifie la signature, l'heure et que le document est toujours à ce
  client (une facture annulée ou un certificat retiré ne s'ouvre plus). Un lien transféré à
  quelqu'un d'autre ne sert donc que quelques heures, et seulement pour ce document.
- Notifications : chiffrées pour chaque téléphone (Web Push, RFC 8291) et signées par la clé du
  serveur (VAPID, la même que pour les notifications de l'atelier) ; elles ne partent que vers les
  services de Google, Apple, Mozilla et Microsoft (jamais vers une autre adresse donnée par
  quelqu'un). Le numéro « ouverte » renvoyé par le téléphone est signé (HMAC) : impossible de gonfler
  les chiffres. Un téléphone qui ne répond plus (410) est oublié ; 6 téléphones au plus par compte.
- L'inclinaison du téléphone (bon holographique) est autorisée pour le site seulement
  (`Permissions-Policy`).

## Technique

- Page : `src/templates/appli.js`, `src/js/appli/` (`main.js` écrans, `book.js` réservation,
  `docs.js` documents, `vitrine.js` la vitrine des réalisations), `src/styles/appli.css`. Plus de
  three.js dans l'appli.
- Hors ligne : `public/appli/sw.js` (l'appli s'ouvre même sans réseau ; la réservation demande le
  réseau). Il affiche aussi les notifications (icône, petite icône blanche `badge-96.png`, pastille
  sur l'icône pour les documents), compte celles touchées et transmet la nouvelle adresse du
  téléphone si son service la change. Manifeste écrit par `scripts/render.mjs` (`dist/appli/manifest.webmanifest`).
- Serveur : `booking/appli.js` (adresses `/api/appli/…` ; documents : `docsOf` pour la liste,
  `/api/appli/doc` pour un fichier, qui refait le PDF du certificat ou demande celui de la facture
  à Abby), `booking/appli-store.js` (tables `app_users`, `app_sessions`, `app_codes` ; routes
  `app/docs`, `app/docs-seen`, `app/doc-owner`), e-mail `sendAppCode` dans `booking/mail.js`.
- Notifications : `src/js/appli/notifs.js` (abonnement, carte du profil, invitation de l'accueil),
  `booking/appli-push.js` (les automatiques, l'envoi par lots ; appelé par le cron de chaque minute
  de `booking/worker.js` et par « Prêt »), tables `app_push` (téléphones), `app_push_msgs`
  (messages), `app_push_out` (un envoi par téléphone : en attente, envoyé, perdu, ouvert) dans
  `booking/appli-store.js`, chiffrement dans `booking/push.js`. Réglages des automatiques : clé
  `appPush` des réglages.
- Tests : `booking/test/appli.test.mjs`, `booking/test/appli-docs.test.mjs` et
  `booking/test/appli-push.test.mjs` (dans `npm run test:booking`).
- Sur l'ordinateur : `node booking/dev-server.mjs`, un compte créé dans l'appli, puis
  `http://localhost:8787/dev/appli-docs?email=…` remplit ses documents d'exemples ;
  `http://localhost:8787/dev/pushes` liste les notifications « envoyées » (rien ne sort de
  l'ordinateur).

## Étapes suivantes

- Publication sur l'App Store et Google Play, si l'atelier le décide (compte développeur Apple
  99 $ par an, Google Play 25 $ une fois, puis quelques jours de validation par magasin).
