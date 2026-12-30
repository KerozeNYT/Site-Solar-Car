# Espace atelier — le back-office de SOLAR CAR 37

Adresse : **https://atelier.solarcar37.fr** (depuis le 17 novembre 2026 ; l'ancienne
https://solarcar37-reservation.contact-solarcar37.workers.dev/atelier marche toujours ; on se
reconnecte une fois sur la nouvelle adresse)
(à mettre en favori, ou « Ajouter à l'écran d'accueil » sur le téléphone : il s'ouvre comme une
application).

## Connexion

Pas de mot de passe : « Recevoir mon code par e-mail » envoie un code à 6 chiffres à
contact.solarcar37@gmail.com (variable `ATELIER_EMAILS`, sinon `NOTIFY_TO`), valable 10 minutes.
On reste ensuite connecté **30 jours** sur l'appareil. « Se déconnecter » en haut à droite.
Sécurité : 5 essais par code, 6 codes par heure au plus, session signée (secret `ATELIER_SECRET`),
cookie `HttpOnly`, `Secure`, `SameSite=Strict`, formulaires acceptés seulement depuis l'espace
lui-même, aucune page indexée.

## Les onglets

| Onglet | Ce qu'on y fait |
|---|---|
| **Accueil** | Le RDV en cours (barre d'avancement, reste à encaisser) ou le prochain (compte à rebours), le suivi des devis en 5 cases (à répondre, réponse reçue, en attente, à relancer, validés du mois), « À traiter », le fil « En direct », les 7 prochains jours de l'agenda SOLAR CAR 37, le mois en chiffres, le bandeau |
| **Devis** | Les demandes de devis en discussions : répondre (montant, PDF, bouton « J'accepte »), statuts Nouveau / Devis envoyé / Réponse reçue / Validé / Sans suite, et « à relancer » (voir plus bas) |
| **Rendez-vous** | **Nouveau RDV** (un client au téléphone, voir plus bas), les liens de paiement envoyés, les RDV réservés : à venir (lus dans l'agenda, à l'heure où ils y sont), retirés de l'agenda (penser au remboursement Stripe), passés |
| **Clients** | Le fichier clients : recherche (nom, téléphone, e-mail, véhicule, immatriculation), fiche de chaque client (coordonnées, véhicules, notes, RDV, demandes de devis, code de parrainage), ajout à la main, suppression, **export pour Excel** |
| **Ma société** | L'argent qui reste vraiment, l'URSSAF, les seuils, les dépenses, les échéances, le stock, les clients à recontacter, l'objectif de l'année, le livre des recettes (voir « Ma société » plus bas) |
| **Codes et promos** | Le **bandeau** du site, les **codes promo**, le **parrainage** |
| **Campagnes e-mail** | Une offre à tout le fichier client : message, carte cadeau à leur nom, essai, lancement, suivi de l'envoi (voir plus bas) |
| **Cartes & Premium** | Les **cartes cadeaux** (solde, envoi, débiter, créer), les **membres SOLAR CAR Premium** (niveaux, cadeaux à remettre, ajouter), **écrire aux membres** (docs/CARTES.md) |
| **Statistiques** | La page de statistiques détaillée (docs/STATISTIQUES.md) |
| **Fiche Google** | Le robot qui publie une photo chaque mardi (docs/FICHE-GOOGLE-AUTO.md) |
| **Réglages** (« Plus » sur téléphone) | Les autres espaces, et les délais du suivi des devis (« à relancer », « sans suite ») |

## L'allure

Le garage de nuit du site sous chaque page (refonte du 17 novembre 2026) : néons du plafond en
perspective, reflets sur le sol mouillé, fumée lente, poussière dans la lumière, un balayage de
lumière ; les néons prennent les couleurs de l'habillage saisonnier du site (`content/themes.js` :
Néon, Noël). Par-dessus, des panneaux de verre fumé, noir, or et ivoire, polices Geist et
Instrument Serif, des chiffres qui défilent à l'ouverture.

- **Ordinateur** : une barre à gauche (Accueil, Devis, Rendez-vous, Clients ; Codes et promos,
  Statistiques, Fiche Google, Réglages), le bouton **+ Nouveau** (client, code promo, parrainage,
  export) et l'état « En direct ».
- **Téléphone** : une barre en bas (Accueil, Devis, RDV, Clients, Plus), le **+** en haut à droite.
  « Ajouter à l'écran d'accueil » (Safari : bouton Partager ; Chrome : menu ⋮) l'installe comme une
  application. Pas de flou derrière les panneaux (voir « Fluidité »).
- **Icône** (choisie le 17 novembre 2026) : le blason dans un engrenage noir sur fond or, pour la
  distinguer au premier coup d'œil des autres applications au blason sur fond noir (le CRM).
  Fabriquée par `node scripts/logo-atelier.mjs` (proposition B, `design/logo/atelier/`), copiée dans
  `booking/assets/icone-512.png` et `icone-180.png`. Après un changement d'icône, supprimer le
  raccourci de l'écran d'accueil et l'ajouter de nouveau (le téléphone garde l'ancienne).
- **En direct** : la page ouverte se met à jour toute seule toutes les 30 secondes (et dès qu'on
  revient dessus) : pastilles, accueil et liste des devis redessinés quand quelque chose change
  (jamais pendant qu'on écrit : un bouton « Du nouveau : actualiser » apparaît), et une
  notification en bas à droite pour une nouvelle demande, un message d'un client, un devis accepté,
  un RDV payé.
- Code : `booking/atelier-look.js` (la feuille de style et le script, servis à `/atelier/app.css`
  et `/atelier/app.js`), `booking/atelier.js` (les pages), `/atelier/live` (les nouvelles, en JSON).
  Toutes les pages marchent sans le script. Les images de marque viennent de `public/img/brand/`
  (copies dans `booking/assets/`).
- Essai avec des exemples : `DEMO=1 npm run booking:dev`, puis http://localhost:8787/atelier.

## Fluidité (26 novembre 2026)

- **Pages enchaînées** (`booking/atelier-look.js`, « pages without reloading ») : un lien ou un
  formulaire de l'espace ne charge plus un nouveau document. La page est demandée (dès que le doigt
  touche le lien), son `<main>` remplace celui affiché ; le cadre (rail, barre du haut, dock) et le
  garage ne bougent pas. Une page vue il y a moins de 4 minutes revient aussitôt, puis est mise à
  jour derrière (jamais une page où l'on écrit : devis, RDV, certificat). Retour arrière et position
  de défilement gérés. Tout ce qui sort de l'ordinaire retombe sur un chargement normal : fichier
  (PDF, CSV, photo), connexion, page des statistiques, nouvelle version de l'espace (empreinte de
  `app.css` / `app.js` différente), navigateur ancien.
- **Ce qu'une page installe** : dans le script, `onPage(fn)` (formulaires, cadres de signature,
  recherche…) est relancé à chaque page affichée ; `every(fn, ms)` est une horloge arrêtée quand la
  page part ; le reste (écoutes sur le document) n'est installé qu'une fois.
- **Transitions** : la page qui part est une copie dans un calque fixe (`.leaving`), déplacée en
  profondeur ; les blocs visibles de la nouvelle arrivent l'un après l'autre (`.nv`, rang dans
  `--i`). Sens dans `data-nv` : `in` (plus profond), `out` (retour), `left` / `right` (onglet du
  dock), `up` / `down` (onglet du rail), `same` (sur place). Uniquement `transform` et `opacity`.
  Coupées si le système demande moins d'animations.
- **Réglage par appareil** : Plus d'outils → « Affichage sur cet appareil » (ou
  `localStorage « sc-nav » = « off »`) : les pages se chargent une à une, comme avant.
- **Pas de flou derrière les panneaux** (tous écrans) : chacun recalculait le flou du garage animé à
  chaque image d'un défilement. Seuls la barre du haut, le dock, les menus et les toasts en gardent.
- **Base de données** : les lectures demandées ensemble (`Promise.all`) partent en un seul voyage
  (`db()` de `booking/store.js`, route `batch`).
- **L'agenda gardé dans la base** (`booking/calendar-cache.js`, 26 novembre 2026) : l'accueil, le
  tableau de bord, les rendez-vous et l'agenda lisent une copie de Google Agenda gardée dans la
  base (20 ms) au lieu de demander Google à chaque page (300 à 400 ms). La copie est refaite chaque
  minute par la base elle-même (la tâche de chaque minute la réveille : `cal/refresh`, la liste de
  Google lue et comparée là-bas, rien de lourd pour le serveur dont le temps est compté sur l'offre
  gratuite) : un changement fait directement dans Google Agenda apparaît en moins d'une minute, et
  les écrans ouverts se redessinent. Ce que l'espace écrit dans l'agenda (note, RDV, blocs,
  déplacement, suppression) est écrit dans la copie au même moment (`mirror` de
  `booking/google.js`) : visible tout de suite. Copie : 40 jours en arrière, 200 en avant ; un jour
  hors de la copie, ou une copie de plus de 5 minutes, et la page demande Google comme avant. Les
  créneaux libres (réservation en ligne, Nouveau RDV) sont toujours demandés à Google. Coupure :
  `CAL_CACHE = "off"`.
- **Où tourne la base** : à Francfort depuis le 26 novembre 2026 (instance « eu » : gardée dans
  l'Union européenne, 17 ms de Paris ; `ATELIER_BASE = "eu"` dans `booking/wrangler.toml`). La
  première instance, créée à Ashburn (États-Unis, 95 ms), est gardée telle quelle : elle répond
  « déplacée » (410) et ne sert plus. Cloudflare n'héberge pas ce type de base à Paris (mesuré :
  Francfort 17 ms, Londres 20 ms, Prague 26 ms).
- **Déplacer une base** (`booking/move.js`, utilisable de nouveau) : copie ligne à ligne vers une
  nouvelle instance, chaque morceau relu et comparé à l'arrivée, compteurs d'identifiants
  conservés ; pendant la copie (quelques secondes) les requêtes attendent à la porte, puis sont
  envoyées à la nouvelle. Une base en service ne reçoit jamais de copie. Étapes par
  `/api/deplacer` (clé `MOVE_KEY` donnée au seul déploiement qui déplace, adresse inexistante
  sinon) : `state`, `start`, `step` jusqu'à `done`, `finish`.

## Notifications sur le téléphone et l'ordinateur

**Réglages** (« Plus » sur téléphone) → **Notifications** → « Activer sur cet appareil » : une
notification arrive pour chaque **nouvelle demande de devis**, **message d'un client** (relais
e-mail ou lu dans Gmail), **devis accepté** et **RDV payé** (en ligne ou acompte d'un RDV pris par
téléphone), même l'espace fermé ; la toucher ouvre la bonne page de l'espace.

- **iPhone** (iOS 16.4 ou plus récent) : ouvrir l'espace dans Safari → Partager → « Sur l'écran
  d'accueil », l'ouvrir depuis son icône, puis « Activer » et accepter. Apple n'autorise les
  notifications qu'aux applications web posées sur l'écran d'accueil.
- **Ordinateur** : « Activer » et accepter dans le navigateur (Chrome, Edge, Firefox, Safari).
- **Journaux du serveur** (Workers Logs, `[observability]` dans `booking/wrangler.toml`) : chaque
  requête et chaque ligne d'erreur, gardées 3 jours sur Cloudflare, pour contrôler un parcours.
- « Envoyer un essai » vérifie ; « Désactiver ici » arrête sur cet appareil ; 10 appareils au plus.
- Technique : `booking/push.js` (Web Push : clés VAPID faites une fois et gardées dans la base,
  messages chiffrés pour chaque appareil, aucun service extérieur), service worker
  `/atelier/sw.js`, table `push_subs`. Tests : `booking/test/push.test.mjs`.

## Nouveau rendez-vous (au téléphone ou à l'atelier)

Un client appelle ou passe à l'atelier : **+ Nouveau → Nouveau rendez-vous** (ou Rendez-vous →
« Nouveau RDV », ou depuis sa fiche client, déjà remplie).

0. **Par téléphone** ou **À l'atelier** : comment le RDV a été pris ; c'est écrit dans l'e-mail
   « Nouveau RDV » (« pris par téléphone · acompte payé en ligne »), dans l'agenda (« Pris à
   l'atelier le … ») et dans la liste des RDV, et le message au client commence par « Merci pour
   votre appel ! » ou « Merci pour votre visite à l'atelier ! ». Les RDV du site restent « réservés
   en ligne ».
1. **Client** : prénom, nom, téléphone, e-mail (il faut l'e-mail pour le lien de paiement),
   véhicule, année, immatriculation. Un client déjà connu (même e-mail ou même téléphone) est
   retrouvé dans le fichier.
2. **Prestations**, prix déjà réglés :
   - vitres teintées : la catégorie du véhicule (petite citadine, citadine, berline, cabriolet,
     coupé, break, monospace, SUV, utilitaire) et la formule (3/4 arrière, complet, 2 vitres avant,
     2 vitres avant + custodes) ;
   - pare-brise (athermique, teinté 50 %, irisé et sa couleur), avec ou sans vitres ;
   - feux teintés vinyle (arrière, avant, les deux) ;
   - jusqu'à 3 autres lignes : rénovation de phares (79 €, + céramique 109 €), feux en PPF teinté,
     ciel étoilé, detailing (Essentiel, Éclat, Signature), covering, déchromage, ou une ligne libre.
     Prix et durée se remplissent et se modifient ; pour une prestation sur devis, taper le prix
     convenu. Les durées proposées sont une première estimation (`atelierExtras` dans
     `content/booking.js`).
   - Le récapitulatif (total, durée, acompte) se calcule à mesure.
3. **Créneau**, deux façons :
   - **Créneaux libres de l'agenda** (comme la page de réservation du site) : les jours du mois à
     venir avec leur nombre de créneaux libres dans vos trois agendas (SOLAR CAR, SOLAR HOME,
     perso ; sans le délai de 48 h du site), flèches pour le mois suivant ; un jour, puis l'heure
     (matin, après-midi).
   - **Date et heure au choix** : la date, l'heure tapée (les créneaux libres du jour s'affichent
     aussi). Un créneau qui chevauche l'agenda est refusé, sauf en cochant « Garder ce créneau
     quand même ».
4. **Paiement** :
   - **Le mot pour le client** se remplit tout seul d'après la page (prénom, date, voiture,
     prestations, total, acompte et reste à régler) tant que vous ne l'avez pas modifié ;
     « ↺ Message automatique » le refait. Il ouvre l'e-mail du client.
   - **Acompte 30 %** ou **Totalité** : le client reçoit aussitôt un e-mail (votre mot,
     récapitulatif, bouton « Régler … et confirmer ») ; le créneau est bloqué dans l'agenda (« ⏳
     Paiement en cours ») exactement pendant la durée du lien : 2 h, 6 h ou **24 h** (le maximum de
     Stripe).
     La page du lien permet aussi de l'envoyer **par SMS ou WhatsApp** et de l'**annuler** (le
     créneau se libère).
   - Dès que le client a payé : comme une réservation en ligne, le RDV est confirmé dans l'agenda,
     vous recevez l'e-mail « Nouveau RDV » (et la notification Stripe), le client sa confirmation,
     l'espace affiche « RDV réservé et payé ». Sans paiement à temps, le créneau se libère tout seul
     (« Lien expiré ») : refaire un RDV pour lui renvoyer un lien.
   - **Sur place** (sans paiement en ligne), ou un code qui couvre tout : le RDV est inscrit tout de
     suite dans l'agenda, le client reçoit sa confirmation s'il a donné son e-mail.
   - Un code promo ou de parrainage se tape comme en ligne.
   - **Remise (cas exceptionnel)** : en % ou en €, sans créer de code ; elle s'ajoute au code s'il y
     en a un (calculée sur ce qu'il laisse), jamais plus que le total. Elle figure sur sa ligne
     « Remise » dans le récapitulatif, l'e-mail, l'agenda et la confirmation ; à 100 %, le RDV est
     inscrit sans paiement.
5. Rendez-vous → « Pris à l'atelier » : les liens des deux dernières semaines et leur état
   (en attente, payé, expiré, annulé, sur place).

**Modifier un RDV confirmé** (une prestation demandée en plus) : Rendez-vous → la date du RDV (ou
sa fiche client, ou « Ouvrir le RDV » sur la page du lien) → **Ajouter une prestation** : libellé
(ou une prestation de la liste), prix, remise en % (le prix net s'affiche), durée, case « Allonger
le RDV dans l'agenda ». Le total et le **reste à régler à l'atelier** se recalculent (ce qui est payé
ne bouge pas), l'agenda reçoit un bloc « Ajouts à l'atelier » ; rien ne part au client. Une
prestation ajoutée par erreur se retire (la corbeille) ; celles réservées au départ ne se retirent
pas d'ici. Puis **Prévenir le client** : mot facultatif, case **« Demander un acompte en ligne »**
(30 % des ajouts proposés, modifiable, lien Stripe de 2 h à 24 h), **« M'envoyer un aperçu »** (à vous
seul, aucun paiement créé) et **« Envoyer la mise à jour au client »**. L'acompte payé s'ajoute au
« déjà réglé » (notification, agenda à jour). Les rappels de la veille reprennent les prestations
ajoutées et ce qui reste vraiment à régler (y compris pour les RDV réglés sur place).

Code : `booking/worker.js` (`atelierBooking`, `atelierSlots`, `atelierCancel`, `atelierBookingChange`), `booking/atelier.js`
(le formulaire, la page du lien), table `links` (`booking/store.js`), e-mail `sendPaymentLink`
(`booking/mail.js`). Tests : `booking/test/rdv.test.mjs`.

## Devis : les discussions

Onglet **Devis** (pastille = demandes nouvelles ou avec un message non lu) :

- Chaque demande de devis du site ouvre une **discussion** numérotée (n°12), avec les photos du
  client affichées. Filtres par statut : **Nouveau**, **Devis envoyé**, **Réponse reçue**,
  **Lien de paiement envoyé**, **Validé**, **Sans suite**.
- **Répondre** depuis la discussion : message, montant du devis (facultatif), pièces jointes (devis
  PDF, photos), case « bouton J'accepte ce devis » (cochée tant que le devis n'est pas validé).
  L'e-mail part de contact@solarcar37.fr, mis en page aux couleurs de l'atelier, avec un rappel de
  la demande ; une copie arrive dans le Gmail de l'atelier.
- **Ou depuis Gmail**, comme avant : répondre à l'e-mail « Demande de devis n°… » (ou à une
  notification « Message de … ») passe par le site, qui envoie au client un e-mail propre et range
  la réponse dans la discussion. Les réponses du client arrivent dans la discussion **et** dans
  Gmail (« Message de Prénom Nom »), dans la même conversation que votre réponse.
- **Statuts automatiques** :
  - **Nouveau** : la demande arrive, à répondre.
  - **Devis envoyé** : dès votre réponse (atelier ou Gmail) ; c'est au client de répondre.
  - **Réponse reçue** : le client a écrit après votre devis ; à lire et à répondre (votre
    réponse le repasse en « Devis envoyé »).
  - **Lien de paiement envoyé** : vous avez fixé le RDV avec **Nouveau RDV** (bouton « Envoyer un
    lien de paiement » de la discussion, ou Nouveau RDV pour ce client : son devis ouvert est
    retrouvé). La discussion le dit (« Lien de paiement envoyé : acompte de … pour le RDV du … »),
    le dernier message du client compte comme répondu, le montant du devis prend le prix convenu.
    Le lien expire ou est annulé : retour en « Devis envoyé » (note, bouton « Nouveau lien »).
  - **Validé** : le client paie le lien (note « Acompte de … payé en ligne : rendez-vous
    confirmé »), le RDV est fixé « sur place » depuis Nouveau RDV, il clique « J'accepte ce devis »
    (vous recevez « Devis n°… accepté » avec son téléphone) ou réserve et paie en ligne la même
    prestation (vitres, feux).
  - Un message du client lu dans Gmail mais écrit **avant** votre dernière réponse (ou avant le
    lien) ne remet pas la discussion en « à lire ».
  - **À relancer** (repère, pas un statut) : « Devis envoyé » sans nouvelles depuis **7 jours** ;
    la discussion affiche un message de relance prêt à envoyer.
  - **Sans suite** : sans nouvelles depuis **14 jours**, tout seul (une note le dit dans la
    discussion), ou à la main. Si le client écrit ensuite, la demande revient d'elle-même en
    « Réponse reçue ». Gmail continue d'être lu 30 jours pour ces demandes.
  - Délais réglables : **Réglages** (« Plus » sur téléphone) ; 0 = jamais « Sans suite ».
  - Corrections : à la main, encadré « Suivi » de la discussion.
- L'accueil montre le suivi en 5 cases (à répondre, réponse reçue, en attente — devis et liens de
  paiement envoyés —, à relancer, validés du mois avec leur montant) et « À traiter » : les clients qui ont écrit d'abord, puis les
  nouvelles demandes, puis les relances.
- Les réponses par Gmail passent par l'adresse `devis@reponse.solarcar37.fr` (réglage
  `QUOTE_REPLY`, docs/RESERVATION.md) ; tant qu'elle n'est pas en service, répondre depuis Gmail
  écrit directement au client (comme avant) et seule la réponse depuis l'atelier est suivie.

## Devis : le message écrit pour chaque client (26 novembre 2026)

Le message qui accompagne un devis est écrit par Claude (Anthropic, modèle `claude-opus-5-5`) pour
la demande du client : ses mots, sa voiture, ses questions, le moment qu'il préfère, s'il est déjà
venu ; puis les lignes du devis, leurs prix, le temps à l'atelier, l'acompte. Chaleureux, court
mais complet, les points importants en **gras** (`**…**` dans le champ, en gras dans l'e-mail), un
seul smiley, « Bien cordialement, » et la signature. Il n'invente rien : seuls les faits envoyés
(`devisFacts`, `booking/atelier.js`) servent, et il n'est jamais envoyé tout seul.

- **Une demande arrive du site** : le message est écrit pendant ce temps (quelques secondes) et
  gardé (`requests.draft`, avec l'empreinte des chiffres du devis). Le devis s'ouvre déjà rempli.
- **Pas encore prêt à l'ouverture** : le message « depuis les lignes » s'affiche, et
  « ✍️ Rédaction du message pour … » sous le champ ; il est remplacé dès qu'il arrive, sauf si vous
  avez commencé à écrire.
- **Les prestations changent** (prix, ligne, remise, acompte, temps, civilité) et le message n'a pas
  été touché : il est réécrit (un peu plus d'une seconde après la dernière frappe). Touché : gardé.
- **« Rédiger le message pour moi »** : un nouveau message, à chaque fois.
- **Une ligne sans prix** : rien n'est écrit par Claude tant que le prix manque.
- **Sécurité des prix** : un message écrit pour le client avant que les prix changent, et pas
  réécrit, n'est pas envoyé tel quel (« Envoyer » demande de le relire).
- **Sans clé, refusé ou en panne** : le message « depuis les lignes » d'avant (`devisMessage`).

Réglage : le secret `ANTHROPIC_API_KEY` du Worker `solarcar37-reservation` (Cloudflare, Workers &
Pages → solarcar37-reservation → Settings → Variables and Secrets → Add → type *Secret*). Une clé se
crée sur console.anthropic.com (API Keys), avec un peu de crédit. Coût : quelques centimes par
message. Les données envoyées : le prénom, le nom, la voiture, le message du client et le devis.

## Devis : deux chemins, et des rendez-vous proposés (27 novembre 2026)

Une demande sans devis envoyé s'ouvre sur deux choix, côte à côte :

- **« Il me manque des infos »** : un simple message, sans devis. Fourchette de prix facultative,
  et des cases pour ce qu'il faut demander (modèle exact et année, photos, vitres à teinter, teinte,
  état actuel, disponibilités) ; « Rédiger la réponse pour moi » écrit la réponse avec ces
  questions-là (Claude, sinon le modèle de l'atelier). Rien n'est chiffré sans fourchette.
- **« Je fais le devis »** : l'éditeur, prérempli.

Dans l'éditeur, la carte **« Rendez-vous proposés dans l'e-mail »** montre les prochains créneaux
libres pour le temps de travail du devis, avec les règles de la réservation en ligne (préavis,
journée entière à 8 h) : trois sont cochés d'avance (un par jour, matin et après-midi en
alternance), quatre au plus. Ils suivent les changements de prestations et de durée. À l'envoi,
ils sont vérifiés encore (un créneau pris entre-temps est retiré ; s'ils sont tous pris, les
premiers libres les remplacent). Décocher tout : aucun créneau proposé.

Dans l'e-mail, un bouton par créneau (« Mercredi 2 décembre · 8 h – 10 h »), puis « Choisir mon
créneau dans l'agenda » (la page du devis, calendrier ouvert, tout est déjà rempli) et « J'accepte ce devis, rappelez-moi ». Le bouton ouvre la page du devis sur
le site avec ce créneau déjà choisi (`&creneau=AAAA-MM-JJTHH:MM`) : le client coche les conditions
et paie l'acompte, le rendez-vous est réservé. Pris entre-temps : la page le dit et montre le
calendrier. La discussion note les créneaux proposés. La relance (J+7) propose les prochains
créneaux libres du moment.

## Devis : code promo et carte cadeau écrits sur le devis (30 novembre 2026)

Dans l'éditeur, sous la remise : **« Code promo »** (les codes en cours : NOEL…) et **« Carte cadeau »**
(les cartes du client encore valables : la sienne, celle de la campagne, son bon d'achat J+7 ; ou
« Une autre carte » à taper). Le total se calcule en direct : 420 € − 15 % (code NOEL) = 357 € ;
carte − 20 € : **reste à payer 337 €**. À l'enregistrement, le code est vérifié (valable ce jour-là)
et son montant est gardé sur le devis (le client le garde même après la fin de la promo) ; la
carte aussi (ce qu'il reste dessus, au plus le total). Un code et une carte au plus.

- Sur le devis (aperçu, PDF, Abby) : « Code NOEL (−15 %) », la remise, le TOTAL NET, puis
  « Carte cadeau … − 20 € » et « Reste à payer ». Avec Abby, la remise du code est dans la remise du
  devis (en euros) et la carte est écrite sous le devis.
- Sur la page du client : les mêmes lignes ; le code et la carte sont déjà remplis (pas à retaper,
  ni à changer). En réservant, la carte paie l'acompte d'abord (mise de côté pendant le paiement,
  **débitée une fois payé**) ; si elle couvre l'acompte, RDV confirmé sans paiement.
- RDV pris par l'atelier depuis le devis (« Nouveau RDV ») : la carte est déjà dans le champ
  « Carte cadeau » ; débitée avec le RDV (quand le lien est payé, ou tout de suite si rien ne se
  paie en ligne).

## Devis réservé en ligne : code promo et carte cadeau (30 novembre 2026)

Sur la page du devis, après « Choisir mon rendez-vous » : « Un code promo ou une carte cadeau ? ».
Le client tape le code (NOEL…) et / ou sa carte (ou son bon d'achat J+7), « Appliquer » : le total
(le code sur les lignes du devis, puis la remise du devis), l'acompte (son pourcentage du nouveau
total, ou son montant), la carte, ce qui reste à payer maintenant et à l'atelier. Un code et une
carte au plus. La carte se déduit de l'acompte (mise de côté pendant le paiement, dépensée une
fois payé) ; si elle le couvre, le rendez-vous est confirmé tout de suite, sans page de paiement.
Un lien vers la page avec `&code=NOEL` (ou `&cadeau=…`) les remplit d'avance.

## Vu par le client (29 novembre 2026)

Chaque e-mail de devis porte un bouton « Voir mon devis en ligne » (la page du devis sur le site).
Le message ne donne aucun prix : il remercie le client pour sa demande, chaleureusement, et
l'invite à toucher ce bouton pour découvrir son devis (le modèle de l'atelier comme Claude, qui ne
reçoit plus aucun montant). Le PDF n'est plus joint, sauf si « Joindre aussi le PDF à l'e-mail » est
coché : sur la page, le client le télécharge (« Télécharger le devis (PDF) », le PDF d'Abby quand il
y est numéroté) ou l'imprime, et il peut répondre simplement à l'e-mail. Les relances non plus ne
citent pas de montant (le PDF y est joint, puisqu'elles n'ont pas de bouton).
Quand le client l'ouvre (ou touche un autre bouton du devis) :

- une notification « 👀 Prénom Nom regarde son devis — c'est le moment d'appeler » ;
- une note dans la discussion « 👀 Devis consulté en ligne par … (iPhone) », une fois depuis votre
  dernier message (ou 12 h plus tard) ;
- « Devis consulté : 3 fois · dernière fois il y a 2 h (iPhone) » à côté de la discussion ;
- dans la liste des devis, le badge « 👀 Vu », et le filtre « Vus, sans réponse » : vus depuis
  votre dernier message, sans réponse du client (aussi rappelé sur l'accueil).

Ne compte jamais : votre propre copie de l'e-mail (envoyée à part, ses liens marqués
« atelier=1 »), ni les robots qui vérifient les liens. L'ouverture de l'e-mail lui-même n'est pas
suivie (pas d'image invisible : la CNIL demande le consentement du client pour ce suivi).
Un « devis seul » ouvert en ligne ne propose pas de rendez-vous.

## Code promo sur un devis ou un prix convenu (30 décembre 2026)

Un code de **toute sorte** peut être mis par l'atelier : promotion (NOEL…), code d'un professionnel
(`PRO-…`), code partenaire, parrainage, carte Premium. Trois endroits :

- **« Juste un message »** → « Prix convenu, code promo, créneau en ligne » : le montant **avant**
  le code, puis le code. Le calcul s'affiche en direct (320 € − 32 € = 288 €, acompte 86,40 €) et la
  case « J'accepte ce devis » se coche toute seule.
- **« Réservation en ligne »** (sans e-mail, pour un lien par SMS) : le même champ.
- **L'éditeur de devis** → « Code promo » : la liste, et « Un autre code (le taper)… ».

Les codes utiles sont proposés d'un doigt : celui écrit dans la demande, celui de la société du
client (reconnue dans « Pros » par son e-mail ou son nom), sa carte Premium, les promotions en cours.

- **Promotion terminée** : acceptée si elle était valable **le jour de la demande** du client ; un
  code déjà sur le devis y reste. Une demande faite après la fin : refusée.
- **Code pro** : il faut la convention signée et la formule « revente » (sinon, le message le dit).
- **Carte cadeau, bon d'achat** : ce n'est pas un code. Champ « Carte cadeau » du devis, ou le client
  la saisit en réservant.
- **Code refusé** : rien ne part, le message tapé est gardé.
- **Le rendez-vous porte le code** : il compte dans le mois du professionnel (−15 % à partir du
  volume), crédite le partenaire, et un parrainage est marqué utilisé. Avant le 30 décembre, un code
  mis par l'atelier n'était qu'une remise sans nom sur le rendez-vous.

Technique : `booking/codes.js` (nom et calcul), `store.js` (`quoteCode`, `quoteCodes`, `offerCode`,
routes `quote/code`, `quote/codes`), `atelier.js` (`priceFields`, `codeCheck`, `withOffers`),
`worker.js` (`atelierBooking`, `onQuote`). Tests : `booking/test/codes.test.mjs`.

## Une demande : quatre chemins, et les gros chantiers (28 novembre 2026)

Sur chaque demande sans devis envoyé, quatre boutons :

- **Juste un message** : pas de devis (une question, des photos, une fourchette de prix ; ou un prix
  convenu, avec un code promo et la réservation en ligne).
- **Devis seul** : rédigé ici (numéroté dans Abby), envoyé sans aucun bouton ; le devis passe en
  « Validé » (pas de relance). Pour un client qui a déjà accepté et dont le RDV est fixé.
- **Devis + son créneau** : le client choisit son créneau en ligne, selon le temps estimé, et règle
  l'acompte. Des créneaux précis ne sont proposés dans l'e-mail que si « Proposer des créneaux
  précis » est coché.
- **RDV + lien d'acompte** : « Nouveau RDV », prérempli d'après le devis.

Le devis prérempli ne met un prix que sur les vitres teintées, le pare-brise et les feux teintés
(prix fixes) ; les autres prestations ont leur ligne, sans prix : c'est vous qui rédigez. Le message
de l'e-mail est toujours le vôtre, à modifier.

**Caler le rendez-vous** (un devis validé) ou « RDV + lien d'acompte » ouvrent « Nouveau RDV »
prérempli : le client, le véhicule, les lignes du devis et leur prix, le temps estimé sur la
première ligne (les autres « Sans durée »), la remise. Durées jusqu'à 80 h.

- **Blocs au choix** (carte Créneau) : pour un gros chantier, vous ajoutez vos blocs (un jour,
  de … à …), « Ajouter un bloc » (l'après-midi, puis le jour ouvré suivant) ou « Ajouter une
  journée » ; le total placé s'affiche face au temps prévu. Chaque bloc s'inscrit dans l'agenda
  (« suite 2/5 »…), les trous restent libres pour d'autres clients. Ces blocs ne sont jamais
  recalculés tout seuls (ajouter une prestation ne les déplace pas) ; déplacer le RDV, lui, le
  replace d'un seul tenant à partir de la nouvelle date.
- **Acompte déjà reçu** (paiement) : le montant (plusieurs acomptes : le total) et le moyen (CB au
  TPE, virement, espèces, chèque), inscrits au livre des recettes avec ce moyen.
- **Acompte par chèque** (paiement, 17 décembre 2026) : le créneau est réservé tout de suite
  (« ⏳ Chèque attendu » dans l'agenda). Le client reçoit l'ordre (SOLAR CAR 37), l'adresse de
  l'atelier (ou dépôt sur place), une référence à noter au dos et la date limite : **10 jours
  ouvrés** après la prise du RDV (week-ends et jours fériés non comptés), jamais après la veille du
  RDV ; trop proche (moins d'un jour ouvré), ce mode est refusé. La veille du délai, une alerte
  (notification + e-mail). Sur la fiche du RDV : « **Chèque reçu : confirmer le RDV** » (livre des
  recettes, moyen chèque ; RDV confirmé ; e-mail au client) ou « **Repousser le délai** » (3 jours
  ouvrés de plus). **Pas reçu : le RDV s'annule tout seul** le lendemain du délai à 10 h (le soir
  même à 18 h si le RDV est le lendemain) : retiré de l'agenda, le client reçoit un e-mail
  d'annulation (sauf RDV enregistré sans envoi : à prévenir vous-même), vous êtes prévenu. Accueil :
  pastille et carte « Chèques attendus ». Code : `booking/cheque.js` (délais), `worker.js`
  (`atelierTransferBooking` avec `kind: 'cheque'`, `transferAlerts`, `atelierChequeDelay`),
  `mail.js` (`sendChequeAsk`).
- **Enregistrer sans envoyer** : le RDV dans l'agenda, rien au client.

## Campagnes e-mail (30 novembre 2026)

Onglet « Campagnes e-mail » (`/atelier/campagnes`, aussi dans « Plus d'outils ») : une offre
envoyée à tout le fichier client, chaque e-mail à une seule personne.

- **Noël 2026 est déjà prêt en brouillon** (content/campaigns.js) : −15 % avec le code **NOEL**
  (réservations et devis jusqu'au 25 décembre) et **en plus une carte cadeau de 20 € au nom de
  chaque client**, finition Noël, cumulable avec le code, valable jusqu'au 28 février 2027 (à changer
  dans la page). Rien ne part tout seul.
- **Le message** : objet, titre, texte avant la carte, fin du message ; `{prénom}` devient le
  prénom du client (« JEAN » s'écrit « Jean ») ; `**entre deux étoiles**` en gras. L'e-mail
  porte la carte cadeau dessinée à son nom, « Réserver en ligne » (le code et la carte déjà
  appliqués sur la page de réservation), « Demander un devis » (avec le code), « Voir ma carte en
  3D », les conditions, et le lien « Ne plus recevoir nos offres ». « Voir l'e-mail » montre
  l'e-mail exact, rien n'est envoyé.
- **Les destinataires** : les **clients** (un RDV, un devis validé, ou marqués client / fichier
  importé) avec un e-mail, chaque adresse une fois. **Jamais les prospects** (seulement une
  demande de devis) : la CNIL demande leur accord avant une offre par e-mail. Ni ceux qui ont cliqué
  « Ne plus recevoir nos offres », ni les pros (sauf case cochée). « Voir la liste » : chaque
  client, avec « Retirer » / « Remettre ».
- **Essai puis lancement** : « M'envoyer un essai » envoie l'e-mail à l'atelier (« Bonjour
  Nicolas », carte d'exemple). Obligatoire avant le lancement, et de nouveau après chaque
  modification du message. Puis la case « J'ai relu l'essai » et « Lancer la campagne ».
- **Le lot du jour, validé par vous** : lancer la campagne ne fait partir aucun e-mail. Chaque
  jour, la liste des prochains clients (autant que « E-mails par jour », 60 par défaut) est prête,
  et **une notification arrive à 7 h 30** (« le lot du jour est prêt »). Dans « Le lot du jour » :
  « Retirer » un client (**pour de bon** : ni cette campagne, ni les suivantes ; **le suivant de la
  liste prend sa place**, en bas ; la page ne bouge pas : la ligne s'efface sur place et un petit
  message confirme), puis **« Valider ces 60 envois »** d'un geste. Sur la fiche du client :
  « retiré par vous le … » et « remettre » ; « ne plus envoyer » l'écarte aussi. Rien ne part sans cette validation. Un
  client retiré par erreur : « Remettre » dans la liste « Retirés ».
- **L'envoi, ensuite tout seul, réparti sur toute la journée** : un passage toutes les 5 minutes
  de 9 h à 19 h (heure de Paris). À chaque passage, les e-mails validés qui restent sont répartis
  au hasard sur les passages qui restent dans la journée (environ leur part, plus ou moins, tirée au
  hasard) : 0, 1 ou 2 e-mails à la fois (3 au plus), le matin comme l'après-midi.
  Ce qui n'est pas parti à 19 h (un lot validé tard) part le lendemain, réparti avec le lot suivant.
  Ni rafale le matin, ni fin à midi. Jamais plus que « E-mails par jour » (Noël 2026 : **80**, depuis
  le 30 novembre). Avec Resend gratuit (100 e-mails par jour au total, devis et confirmations
  compris), 80 laisse une marge de 20 pour les devis et les confirmations. Pas de
  copie de chaque e-mail à l'atelier. La carte cadeau de chaque client est créée au moment où son
  e-mail part (une seule par client, même si un envoi est retenté).
- **Qui a reçu l'e-mail** (en direct, la page se met à jour seule) : Envoyés, Validés, À venir,
  Cartes utilisées, Erreurs, Désinscrits, Retirés, Tous ; une recherche par nom ou e-mail ; pour
  chacun, l'heure d'envoi et sa carte (utilisée ou non). Sur l'accueil : « 60 e-mails de campagne
  à valider », puis « Noël 2026 : 120/622 envoyés ».
- **Les clics** : chaque bouton de l'e-mail (« Réserver en ligne », « Demander un devis », « Voir
  ma carte en 3D ») passe par le serveur de l'atelier (`/api/clic`), qui note le clic pour ce client
  puis ouvre la page (l'adresse est calculée par le serveur, jamais lue dans le lien). Pas compté :
  un robot, un logiciel qui vérifie les liens (dans la minute qui suit l'envoi), une clé qui n'est
  pas celle du client. Sur la campagne : « ont cliqué » (et le % des envoyés), les listes « Ont
  cliqué » / « Pas encore cliqué », et pour chacun « a cliqué : Réserver, Voir ma carte… » avec
  l'heure. **L'ouverture seule n'est pas suivie** : pas de pixel espion (la CNIL demande l'accord
  du client), et les iPhone ouvrent tout seuls les e-mails (le chiffre serait faux). Une ligne en
  bas de l'e-mail le dit.
- **Contre les spams** : un e-mail par personne, depuis reservation@solarcar37.fr, une version
  texte en plus du HTML, « Répondre » vers l'atelier, l'en-tête List-Unsubscribe (désinscription
  en un clic dans Gmail et Apple Mail), un rythme lent et en journée.
- **Suivi** : envoyés, à venir (et la date de fin estimée), cartes utilisées (et le montant),
  désinscriptions, les derniers envois. « Mettre en pause », « Reprendre », « Arrêter » (ce qui
  n'est pas parti est annulé), « Renvoyer les erreurs ». Si Resend refuse 3 lots de suite (souvent
  la limite de 100 par jour), la campagne se met en pause toute seule et une notification arrive.
  Une notification aussi quand elle est terminée.
- **Désinscription** : le lien de l'e-mail ouvre une page qui demande de confirmer (un logiciel
  qui ouvre les liens pour les vérifier ne désinscrit personne) ; « Finalement, je veux les
  recevoir » pour revenir. Sur la fiche du client : « Campagnes e-mail : reçoit les offres /
  désinscrit le … » avec « ne plus envoyer » / « réinscrire ».
- **Le bon d'achat du Suivi J+7 est une carte cadeau** (30 novembre 2026) : la première fois que son
  code est saisi ou regardé, il devient une carte cadeau de même code (20 €, même date de fin,
  « Bon d'achat »). En ligne, il va dans la case « Carte cadeau » : **un code promo + une carte
  cadeau** se cumulent, jamais deux cartes. Il se dépense en une ou plusieurs fois.
- **Une seule carte cadeau par prestation** : une carte (de campagne, achetée ou offerte) ne se
  cumule pas avec une autre carte, ni avec un bon d'achat du Suivi J+7 ; elle se cumule avec un
  code promo (NOEL) ou la carte Premium. En ligne, la page de réservation le dit tout de suite ; à
  l'atelier, « Régler avec une carte cadeau » refuse une 2e carte sur le même RDV (la même carte
  peut servir à nouveau pour ce qu'il reste dessus).
- Les cartes des campagnes ne comptent pas dans « cartes cadeaux vendues » (page Cartes &
  Premium) : elles se suivent sur la page de leur campagne. Elles se règlent comme les autres (en
  ligne à l'étape du paiement, à l'atelier depuis la page du RDV).

## Dernier jour d'une remise (25 décembre 2026)

`/atelier/dernier-jour` (accueil, « Plus d'outils », recherche). Le jour où un code promo public se
termine, l'atelier prépare un e-mail par personne. **Aucun ne part sans « Envoyer ».**

- **Pour qui**, dans cet ordre : les devis envoyés sans rendez-vous (demande ou dernier message de
  moins de 120 jours) ; les clients qui ont touché un bouton de la campagne de ce code sans réserver
  depuis ; ceux qui ont écrit en dernier (leur message s'affiche au-dessus de l'e-mail) ; les devis
  classés sans suite sans réponse, dernier message de moins de 60 jours.
- **Le bouton** suit le devis : « agenda » (un devis chiffré : `/devis/?…&choix=1&code=NOEL`, le
  calendrier avec la remise), « réservation » (pas de devis en ligne, vitres ou feux :
  `/reservation/?code=NOEL`, et la carte cadeau de la campagne), « rappel » (les autres prestations,
  sans lignes ni durée : `/devis/?…&rappel=1`, son prix avec la remise ; il accepte, l'atelier
  l'appelle pour la date). Cette remise n'est montrée qu'après l'e-mail et jusqu'à l'heure de fin ;
  acceptée à temps, elle reste, et une note « Accepté le dernier jour avec la remise… » le dit dans
  la discussion (`lastDayOffer`).
- **Laissés de côté** : désinscrits des offres, rendez-vous pris depuis, une adresse déjà écrite pour
  ce code. Un devis où le code est **déjà écrit** garde sa remise après le dernier jour : il est
  montré à part, sans e-mail.
- **Prix** : avant et après la remise dans l'atelier seulement, jamais dans l'e-mail. Un devis qui a
  déjà une remise le dit en orange : les deux se cumulent.
- **Une page par e-mail** : l'e-mail tel qu'il arrivera, « Modifier le texte » (gardé), « Essayer le
  bouton », « Envoyer », « Passer » (se remet dans la liste). L'envoi est noté dans la discussion ou
  sur la fiche. Un e-mail refusé reste à envoyer. Après l'heure de fin, plus rien ne part.
- **L'atelier est prévenu** une fois, à partir de 9 h (`lastDayTick`), et une pastille reste à
  l'accueil tant qu'il en reste.

## Suivi J+7 : nouvelles, bon d'achat et avis Google (27 novembre 2026)

Une tuile « Suivi J+7 » sur l'accueil, à côté des devis, et la page `/atelier/suivi` : chaque
rendez-vous honoré y arrive une semaine après (jusqu'à un mois en arrière), avec un e-mail préparé.

- **Le message** : très chaleureux, à la première personne : la gratitude pour sa venue et sa
  confiance, si la prestation lui plaît, s'il y a quelque chose qui le chagrine (« on en parle, on
  reste des humains avant tout, je cherche constamment à m'améliorer »), le bon offert ; vous le
  relisez et l'ajustez (`**gras**` permis). Objet : « 🎁 Prénom, on vous offre un bon d'achat de 20 € ».
- **La carte cadeau** : dans l'e-mail, la carte dorée du site à son nom (« Pour Prénom Nom », 20 €,
  le code) ; « Voir ma carte en 3D » ouvre la carte 3D du site (`/carte-cadeau/voir/?bon=CODE`),
  à retourner, à imprimer. Une 3D animée ne peut pas tourner dans un e-mail (les messageries
  bloquent les scripts et les animations) : d'où le visuel dans l'e-mail et la 3D sur le site.
- **Le bon d'achat** : 20 €, pour le client ou un proche, une seule fois, valable 6 mois, en ligne
  (avec le code) ou à l'atelier. Un par rendez-vous, créé à l'ouverture (toujours le même ensuite) ;
  c'est un code du même système que le parrainage (`codes`, origine `bon:<rendez-vous>`), dit
  « Bon d'achat » quand il est tapé.
- **L'avis Google** : proposé d'office (« un petit avis serait juste magique pour moi »), sous la
  carte et à part du bon (il remercie de la visite : Google interdit de récompenser un avis).
- **« Voir l'e-mail »** montre l'e-mail exact (rien ne part) ; **« Envoyer »** l'envoie ;
  **« Écarter »** le retire de la liste (à remettre depuis la fiche du rendez-vous).
- La page liste aussi les suivis envoyés, avec l'état de chaque bon (utilisé, valable, expiré).

L'e-mail automatique « Tout se passe bien ? » d'une semaine après n'est plus envoyé : c'est ce
suivi, préparé et envoyé par l'atelier, qui le remplace. Le rappel de la veille du rendez-vous,
lui, part toujours tout seul.

## Gmail dans l'espace (onglet Devis)

« Connecter Gmail » (onglet Devis) relie le Gmail de l'atelier : les réponses écrites **depuis
Gmail** à un client dont le devis est ouvert, et les réponses du client, arrivent dans la
discussion du devis (« depuis Gmail »), et le statut passe à « Devis envoyé » à la première réponse.
Gmail est relu à chaque ouverture de l'onglet Devis ou de l'accueil (une fois par minute au plus),
avec « Actualiser », et chaque jour à 16 h UTC. Seuls les e-mails échangés avec l'adresse d'un client
dont la demande a moins de 90 jours et n'est pas « Sans suite » sont lus (`in:sent to:…` et
`from:…`, après la date de la demande) ; chaque e-mail une seule fois (son Message-ID).
« Déconnecter » oublie l'accès (le retirer aussi chez Google : myaccount.google.com → Sécurité →
Applications tierces). Code : `booking/gmail.js`, tests `booking/test/gmail.test.mjs`.

Mise en service (une fois) :
1. Projet Google Cloud de l'atelier (celui du compte de service des agendas) : activer **Gmail API** ;
   écran de consentement OAuth « Externe », **publié en production** (en mode Test, Google coupe
   l'accès tous les 7 jours), accès `https://www.googleapis.com/auth/gmail.readonly` (et
   `business.manage` pour le robot de la fiche Google) ; identifiant **ID client OAuth**,
   « Application Web », URI de redirection `https://atelier.solarcar37.fr/atelier/gmail/retour` et
   `https://solarcar37-reservation.contact-solarcar37.workers.dev/fiche-google/retour`.
2. Cloudflare → Workers → `solarcar37-reservation` → Paramètres → Variables et secrets : secrets
   `GOOGLE_OAUTH_CLIENT_ID` et `GOOGLE_OAUTH_CLIENT_SECRET` (les mêmes servent au robot de la fiche).
3. Espace atelier → Devis → « Connecter Gmail » → compte contact.solarcar37@gmail.com → Google
   affiche « application non validée » → « Paramètres avancés » → « Accéder à… » → autoriser.

Supprimer une demande : dans la discussion, colonne de droite, « Supprimer cette demande » (case
de confirmation) ; la demande, ses messages et ses photos sont effacés, la fiche client reste.

## Le fichier clients

- Sa fiche liste ses demandes de devis (avec leur statut, un clic ouvre la discussion).
- **Prospect** ou **Client confirmé** : un client devient « Client confirmé » tout seul à son
  premier rendez-vous (payé en ligne, par lien, ou fixé sur place) ou à son premier devis validé ;
  avant, c'est un « Prospect ». Le badge est sur la liste et sur la fiche (« Client confirmé depuis
  le … »), avec les filtres **Clients confirmés** / **Prospects**, et dans l'export Excel (colonnes
  « Statut » et « Client confirmé le »).
- Il se remplit **tout seul** : chaque réservation payée en ligne et chaque demande de devis envoyée
  depuis le site y ajoute le client (ou complète sa fiche : un même client est reconnu à son e-mail,
  sinon à son téléphone ; un nouveau véhicule s'ajoute à sa liste).
- Les clients venus par téléphone ou à l'atelier : « Ajouter un client ».
- **« Écrire »** (sur sa fiche, 21 décembre 2026) : ouvre « Écrire à … » **dans l'espace** (plus
  l'appli Mail du téléphone). Modèles : **Carte cadeau** (par défaut, bouton « Choisir ma carte
  cadeau » vers la page carte cadeau ; « Montant déjà choisi » facultatif, de 20 à 1 000 €, et le
  client arrive avec ce montant coché), **Prendre RDV en ligne**, **Demander un devis**, **L'appli**,
  **Message libre**. Objet et texte modifiables ; « Voir l'e-mail » (rien ne part), puis
  « Envoyer ». L'e-mail part de l'adresse de l'atelier (réponse du client sur contact@), une copie
  arrive à l'atelier, et la fiche note « E-mail « … » envoyé depuis l'atelier ».
  **Pièces jointes** : photos, PDF, vidéos, tout type sauf ceux que Gmail refuse (.exe, .bat, .js…),
  **25 Mo au total** (la limite de Gmail). On peut en ajouter en plusieurs fois, la liste montre le
  poids de chacune et le total, « × » en retire une ; au-delà de 25 Mo, rien ne part. « Voir
  l'e-mail » liste leurs noms (les fichiers ne partent qu'à l'envoi). La note de la fiche les nomme.
  Technique : le formulaire est lu par la base (`store.js`, `client/write`), pas par le worker de
  l'espace (ses quelques millisecondes de calcul) ; les fichiers sont encodés directement dans
  l'envoi (`mail.js`, `jsonWithFiles` : 25 Mo de fichiers font 35 Mo à envoyer, sous les 40 Mo du
  service d'envoi).
- **Télécharger pour Excel** : un fichier `.csv` (séparateur « ; », accents conservés) avec
  coordonnées, statut (prospect ou client confirmé), véhicules, source, nombre de RDV, montant payé en ligne, demandes, code de parrainage,
  dates de premier et dernier contact, notes. À importer aussi dans le logiciel de facturation.
- RGPD : une fiche sans contact depuis **3 ans** est effacée automatiquement (chaque nuit) ; un
  client qui le demande est supprimé depuis sa fiche (les RDV payés restent, sans son nom, pour la
  comptabilité). La politique de confidentialité du site le mentionne.

## Codes promo et bandeau

- **Code promo** : un nom libre (NOEL, PRINTEMPS27…), une remise en % ou en €, les prestations
  concernées (vitres et pare-brise, feux), le nombre d'utilisations (vide = illimité), les dates.
  « Mettre en pause » l'arrête tout de suite. Le client le tape à l'étape du paiement de la
  réservation (même champ que le parrainage, un seul code par réservation) ; l'acompte de 30 % porte
  sur le prix remisé.
- **Bandeaux** : une banderole **animée en haut de toutes les pages** du site, juste sous l'en-tête
  (elle descend de sous l'en-tête avec la page, son texte défile, le titre et le bouton bougent ;
  depuis le 7 décembre 2026 elle ne fait plus sauter la page : sa place est faite d'un coup, la
  page remonte ensuite doucement pour la montrer, et sur les pages suivantes de la visite elle est
  déjà là à l'ouverture), affichée toute
  seule entre ses deux dates ; on peut en programmer plusieurs (si deux se chevauchent, la plus
  récente passe devant). Chacun a un **style** : Classique (noir et or), **Noël** (rouge, or, neige
  qui tombe), **Néon** (coucher de soleil, palmiers, néons : un dessin original, sans image ni logo
  d'un jeu). Un titre court, un texte, un bouton qui ouvre la réservation avec le code déjà rempli.
  « Voir sur le site » montre un bandeau quelles que soient ses dates. Le visiteur peut le fermer
  (il ne revient pas pendant sa visite). Les mouvements s'arrêtent pour les visiteurs qui ont
  demandé à leur appareil de réduire les animations.
- **Sortie de GTA 6** (préparé dans `content/promos.js`) : code **GTA6**, −15 % sur les vitres
  teintées et les feux teintés, pour toute réservation en ligne **faite le jeudi 19 novembre 2026**
  (de 0 h à minuit) ; bandeau Néon du 17 au 19 novembre. Avant le 19, le code répond « valable le
  jeudi 19 novembre seulement ».
- **Noël 2026** (réglé le 17 novembre 2026) : code **NOEL**, **−15 % sur toutes les prestations**,
  utilisations illimitées, pour une réservation en ligne réglée ou une demande de devis envoyée **du
  1er décembre au 24 décembre à 23 h 59**, quelle que soit la date du rendez-vous (l'agenda en
  ligne va jusqu'à environ 6 mois). Vitres et feux teintés : code saisi au paiement ; autres
  prestations : code saisi dans la demande de devis, vérifié par le serveur le jour de la demande et
  noté en tête de la demande dans le fichier clients (et dans l'e-mail de la demande). Bandeau Noël du
  1er au 24 décembre. Tout se modifie dans l'espace.
- **Compte à rebours** (`src/js/countdown.js`) : le bandeau affiche « Jusqu'au 24 décembre à
  23 h 59 » et « Plus que 7 jours », puis le dernier jour « plus que 2 h 48 min 12 s » à la seconde
  (les dates du code du bandeau, sinon celles du bandeau) ; même chose sous le champ du code à la
  réservation et dans la demande de devis. À minuit, le bandeau s'en va et la remise disparaît de la
  page de réservation.
- **Changer une campagne déjà écrite dans la base** depuis `content/promos.js` : modifier la
  campagne et augmenter son `rev` ; au déploiement suivant, elle est réécrite une fois (une
  modification faite entre-temps dans l'espace est alors remplacée). NOEL est en `rev: 2` (passage
  du réglage « tout décembre, vitres et feux » au réglage ci-dessus).
- Les bandeaux et les codes servent sur le **nouveau site** : tant qu'il n'est pas sur
  www.solarcar37.fr, le partager par son lien (réseaux sociaux, SMS) pour que les clients en
  profitent.
- Annonce de réduction : le prix barré de référence doit être le prix le plus bas des 30 jours
  précédents (règle européenne « Omnibus ») ; les prix du site ne bougeant pas, c'est le cas.

## Parrainage

Voir docs/RESERVATION.md, section Parrainage : codes créés dans l'e-mail envoyé une semaine après le
RDV, ou depuis la fiche d'un client, ou dans « Codes et promos » ; utilisés en ligne ou marqués
« utilisés » à l'atelier.

## Ma société (22 décembre 2026)

Tout part du **livre des recettes** (ce qui est encaissé) et des **dépenses** notées. Rien n'est
déclaré ni payé à la place de l'atelier : ces pages calculent, préparent et rappellent.

- **Vue d'ensemble** (`/atelier/gestion`) : compte-tours de l'année, « Il vous reste » (encaissé −
  dépenses − cotisations), marge avant la TVA, conseils tirés des chiffres, mois par mois,
  rentabilité à l'heure par prestation (au temps **prévu** dans l'agenda), objectif de l'année
  traduit en voitures par semaine (celui de l'année suivante dès novembre), RDV passés sans solde.
- **Dépenses** (`/atelier/depenses`) : en une ligne (« 45,90 essence », la catégorie se devine), avec
  la photo du ticket (lue par Claude **au toucher seulement**, si la clé est posée), charges fixes qui
  s'écrivent seules, frais Stripe du mois en un bouton (et seuls le 1er), export Excel. Les
  cotisations URSSAF sont refusées ici : elles sont déjà comptées, sinon elles compteraient deux fois.
- **Prévisionnel** (`/atelier/previsionnel`, une année par page) : ce que l'atelier va encaisser (part
  de ventes et de prestations), dépenser, et ce que la SARL va verser → les cotisations de l'année au régime des **travailleurs
  indépendants**, le montant de chaque mois (le 5 ou le 20, ou par trimestre), les revenus à reporter
  sur urssaf.fr, la trésorerie mois par mois, l'ajustement à prévoir après la déclaration, et l'export
  Excel. Voir « Travailleur indépendant » plus bas.
- **URSSAF et seuils** (`/atelier/urssaf`) : le montant à déclarer pour chaque mois ou trimestre, la
  date limite, le montant à prévoir, « Marquer déclaré » (un chiffre qui change ensuite est signalé),
  les seuils de TVA (37 500 / 41 250 €) et le plafond micro (83 600 €). **À régler une fois** :
  déclaration au mois ou au trimestre, versement libératoire, ce qui a été encaissé hors de l'atelier.
- **Échéances** (`/atelier/echeances`) : URSSAF, CFE, relevés, facture électronique, et les siennes
  (assurance, contrôle…). Rien d'antérieur au 22 décembre 2026 n'est dit en retard (`START`).
- **Stock** (`/atelier/stock`) : films et produits, « − une voiture », « Reçu » (le prix peut aller
  dans les dépenses), alerte sous le minimum. Le stock **ne descend pas tout seul** à chaque RDV.
- **À recontacter** (`/atelier/relances`) : devis sans suite, vitres sans feux, feux sans vitres,
  venus il y a un an, pas revus. Jamais un client désinscrit, qui a un RDV à venir, ou contacté
  depuis moins de 90 jours. **Rien ne part tout seul** : « Écrire » ouvre un message à relire.
- **Briefing** (`/atelier/briefing`) : la journée en cinq écrans, à lire ou à écouter.
- **Le matin** (tâche de 7 h UTC, `gestionMorning`) : charges fixes écrites, une notification par
  échéance (7 jours avant, la veille et le jour même) et par produit bas ; résumé du matin sur option.

**Taux et seuils** : `DEFAULTS` et `LIMITS` dans `booking/gestion.js` (2026 : 21,2 % + 0,3 % CFP +
0,48 % taxe CMA). À revoir chaque janvier ; les taux se changent aussi dans la page, sans code.

Code : `booking/gestion.js` (calculs seuls), `gestion-store.js` (base), `gestion-page.js` (pages),
`gestion-jobs.js` (lecture du ticket, frais Stripe, matin). Tests : `booking/test/gestion.test.mjs`.

### Travailleur indépendant (depuis une date)

Réglage `regime` (`ti` ou `micro`, `micro` par défaut) et `tiFrom` (le jour du changement, même en
cours d'année), dans « URSSAF et seuils ». Avant ce jour, tout reste compté en micro-entreprise ;
après, plus aucune déclaration du mois n'est demandée (un rappel fait vérifier l'arrêt à l'URSSAF).

- **Calcul** (`booking/previsionnel.js`) : barème 2026 d'un artisan (Bpifrance Création, décrets
  2024-688 et 2025-1446) appliqué au plafond de la Sécurité sociale de l'année (2027 : 48 900 €). Les
  taux 2027 n'étaient pas publiés : à revoir dans `tnsDues` et `PASS` quand ils le seront.
- **Année du changement** (`startPlan`, `startPage`) : l'URSSAF demande un **forfait** (`flatDues` :
  19 % du plafond, au prorata des jours ; indemnités journalières et formation entières), sans rapport
  avec les encaissements. Le montant réclamé et sa date limite se notent (`owed[année]`), comptent dans
  « Il vous reste », et restent en rappel (accueil, échéances, notification chaque semaine une fois la
  date passée) jusqu'à « C'est payé ». Le complément (ou le trop-payé) à attendre après la déclaration
  est **dit, jamais ajouté** ; il faut pour cela les encaissements d'avant l'atelier (`ti[année].outside`).
- **Délai de paiement** (`debtOf`, `debtPays`, `splitDebt` dans `gestion.js` ; `gestion/debt` dans la
  base) : le montant dû passe par `du` → `demande` (« J'ai demandé un délai » : plus de « date passée »,
  mais un rappel chaque semaine pour regarder la réponse, `owed[année].asked`) → `accorde` (total, nombre
  de mensualités et première date recopiés : `owed[année].plan`, corrigeables une par une, cochées une par
  une) → `paye`. Un refus remet la somme à payer. L'année garde son montant dans « Il vous reste » ; les
  mensualités comptent dans la **trésorerie** des mois où elles partent, même l'année suivante. Rappel la
  veille, puis chaque semaine si elle n'est pas cochée.
- **Deuxième année** : de janvier à mai, le même forfait sur l'année entière ; puis, à partir de juin
  (`AFTER`), après la déclaration d'avril, ce qui reste de l'année se partage. **Ensuite**, le début
  d'année suit les revenus d'il y a deux ans. La formation professionnelle est en novembre. Un montant de
  l'URSSAF noté à partir d'un mois remplace l'estimation (`calls`).
- **Base** : au forfait, 50 % des prestations et 29 % des ventes de marchandises ; au réel, encaissé −
  dépenses, moins 26 %. La rémunération de la SARL a ses 26 % en moins ; les cotisations se partagent au
  prorata : seule la part de l'atelier compte dans « Il vous reste ».
- **Ventes et prestations** (`ti[année].goods`, de 0 à 1, par année) : change la base, les montants à
  déclarer en avril et les seuils (`LIMITS.all` : TVA 85 000 / 93 500 € et micro 203 100 € pour
  l'ensemble, les prestations gardant les leurs ; le plus proche est montré). La page rappelle que ce
  partage se constate sur les factures, et ce qu'il coûterait s'il était refusé.
- **Avril** : les chiffres à donner sont prêts à copier. **Ajustement** : dans l'année, l'atelier
  recalcule au rythme réel et montre l'écart avec ce qui est demandé (conseil au-delà de 100 €).
- **À confirmer avec l'URSSAF, les impôts ou un comptable** : l'arrêt des déclarations de
  micro-entreprise, le partage ventes / prestations du film posé (BOI-BIC-DECLA-10-10-20 cite le
  bâtiment), la façon dont l'URSSAF réunit deux revenus. Le calcul ne tient compte ni de l'impôt sur le
  revenu, ni de la TVA si la franchise est dépassée.
- **Des réglages privés sans les écrire ici** (dépôt public) : `GESTION_SEED`, un texte JSON
  `{ "id": "…", "set": { … } }` donné **une fois** au déploiement (`wrangler deploy --var`), écrit au
  démarrage de la base (`seedGestion`), jamais deux fois pour le même `id` ni sur un montant déjà payé.
  Redéployer ensuite sans la variable.

Tests : `booking/test/previsionnel.test.mjs`.

## Pour la gestion 2027

- **Facturation électronique** : les micro-entreprises doivent pouvoir **recevoir** des factures
  électroniques depuis le 1er septembre 2026, et au **1er septembre 2027** **émettre** leurs
  factures entre professionnels sous forme électronique et transmettre les données de leurs ventes
  aux particuliers (**e-reporting**), par une plateforme agréée. L'espace atelier ne fait pas de
  factures : choisir au premier semestre 2027 un logiciel de devis / facturation relié à une
  plateforme agréée (beaucoup sont gratuits ou peu chers pour une micro-entreprise), y importer le
  fichier clients (export Excel).
- **Mention TVA** : `vatNote` dans `content/pricing.js` (« TVA non applicable, art. 293 B du CGI »).
  La numérotation des articles du CGI sur la TVA est en cours de refonte : faire confirmer la
  mention exacte à jour par l'expert-comptable ou le service des impôts début 2027, et la changer à
  ce seul endroit.
- Une application à installer n'apporterait rien de plus : l'espace s'ajoute à l'écran d'accueil du
  téléphone et fonctionne comme une application, sans store ni mise à jour.

## Technique

- Serveur : `booking/atelier.js` (pages, connexion), `booking/store.js` (base : Durable Object
  `Atelier`, SQLite ; tables clients, bookings, requests, codes, promos, settings, logins),
  `content/promos.js` (promotions préparées), `content/booking.js` (`discountFor`, `withDiscount`).
- Site : `src/js/main.js` (bandeau, copie des demandes de devis vers `/api/demande`),
  `src/js/booking.js` (champ code), `src/templates/pages.js`.
- API publique : `GET /api/code?code=…`, `GET /api/promo`, `POST /api/demande` (origines du site
  seulement).
- Secret : `npx wrangler secret put ATELIER_SECRET` (une longue valeur aléatoire ; la changer
  déconnecte tous les appareils).
- Tests : `booking/test/atelier.test.mjs`, `booking/test/referral.test.mjs` (`npm run test:booking`).
- Essai sur cette machine : `npm run booking:dev`, puis http://localhost:8787/atelier (le code de
  connexion s'affiche dans la console).
