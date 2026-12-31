# Statistiques de visite

Le site compte lui-même ses visites et les actions des visiteurs, **sans cookie**, les affiche
sur une page réservée à l'atelier et envoie un bilan par e-mail le 1er de chaque mois. En service
depuis le 14 novembre 2026.

## Lire les statistiques

- Adresse : `https://solarcar37-reservation.contact-solarcar37.workers.dev/stats?cle=<clé>`.
  La clé est le secret `STATS_KEY` du serveur de réservation : elle n'est pas dans le dépôt.
  Garder le lien complet en favori (ou sur l'écran d'accueil du téléphone).
- Changer la clé (l'ancien lien cesse aussitôt de marcher) : `cd booking && npx wrangler secret put STATS_KEY`.
- Périodes : 7 jours, 30 jours, 3 mois (13 semaines), 12 mois. Chaque chiffre est comparé à la
  période précédente de même durée, dès qu'elle est entièrement comptée.
- **Site public** : les visiteurs de www.solarcar37.fr. **Aperçu** : l'adresse d'essai GitHub
  Pages, et les RDV payés en mode test Stripe. Les deux ne se mélangent jamais.
- En haut : une phrase de bilan (en hausse, en baisse ou stable, à ±5 % près) ; la courbe des
  visites avec la période précédente en gris (survol ou flèches du clavier pour lire chaque point) ;
  les chiffres clés avec leur petite tendance ; « Sur 100 visites » (simulateurs, clics vers un
  devis, contacts, demandes et RDV) ; les sources ; « Mois par mois » (12 derniers mois, évolution
  de chaque mois par rapport au précédent) ; appareils ; pages ; pages d'où partent les contacts.
- En bas de page : les moyennes par jour à côté de celles de l'ancien site local.fr
  (`content/stats.js`).
- Style « garage de nuit » du site (noir, or du blason, polices Geist et Instrument Serif servies
  par le serveur lui-même). Sans le petit script de la page, tous les chiffres restent lisibles ;
  chaque courbe a son tableau (« Voir les chiffres »).

## Bilan mensuel par e-mail

- Le 1er de chaque mois vers 8 h (heure de Paris), le serveur envoie à l'adresse `NOTIFY_TO`
  (contact.solarcar37@gmail.com) le bilan du mois écoulé : visites, pages vues, demandes, RDV et
  montant payé en ligne, appels, taux de contact, comparés au mois précédent et au même mois de
  l'année d'avant, avec les sources et les pages les plus vues, et un bouton vers le tableau de bord.
- Rien n'est envoyé tant que le site public n'a eu aucune visite (avant la mise en ligne sur
  solarcar37.fr) : le premier bilan arrive le 1er du mois qui suit la mise en ligne.
- Voir un bilan dans le navigateur : bouton « Bilan de … » du tableau de bord, ou
  `/stats/bilan?cle=…&mois=2026-11` (`&site=apercu` pour l'aperçu). Un `POST` sur la même adresse
  l'envoie tout de suite, marqué « [Essai] » (essai fait le 15 novembre 2026).
- Envoi par Resend, comme les e-mails de réservation (`booking/mail.js`). Tant que l'expéditeur
  est l'adresse d'essai de Resend, il ne peut écrire qu'à l'adresse du compte Resend.

## Ce qui est compté

| Chiffre | Ce qu'il mesure |
|---|---|
| Visites | Une page atteinte depuis l'extérieur : moteur de recherche, réseau social, autre site, application, adresse tapée. Un rechargement, une page suivante ou le retour depuis le paiement n'en sont pas. |
| Pages vues | Chaque page affichée. |
| Sources | **Moteurs de recherche** (Google, Bing, Qwant, DuckDuckGo, Ecosia…), **Publicité** (clic sur une annonce Google Ads ou TikTok, reconnu au `gclid` ou au `ttclid` ajouté à l'adresse, ou lien d'annonce terminé par `utm_medium=cpc`, à mettre dans les annonces Instagram et Facebook ; affichée dès la première), **Fiche Google** (voir plus bas), **Accès direct** (aucune provenance connue : adresse tapée, favori, lien ouvert depuis une messagerie, QR code), **Réseaux sociaux**, **Assistants IA** (un lien donné par ChatGPT, Perplexity, Gemini, Copilot, Claude, Le Chat… reconnu au site d'origine ou au `utm_source` que ChatGPT ajoute ; depuis le 25 décembre 2026), **Autres sites** (leur nom est affiché). Les réponses que Google écrit lui-même au-dessus de ses résultats comptent dans « Moteurs de recherche » : rien ne permet de les reconnaître. Seul le nom des identifiants de clic présents est transmis (« gclid », « ttclid »…), jamais l'identifiant lui-même. Depuis le 14 décembre 2026, chaque visite « Publicité » garde ce nom (ou le `utm_medium` du lien) et le site d'origine, affichés sous les sources (« Publicité : ce qui l'a signalé, et d'où ») : en novembre 2026, 35 % des visites étaient comptées en « Publicité » alors que l'atelier n'a jamais fait de publicité, et le compteur n'avait gardé ni l'un ni l'autre. |
| Demandes envoyées | Formulaire de contact envoyé avec succès (avec pièces jointes : au moment de l'envoi). |
| RDV réservés en ligne | Comptés par le serveur quand Stripe confirme le paiement, avec le montant payé. |
| Formulaires commencés | Première réponse donnée dans le formulaire de devis. Comparé aux demandes envoyées, il dit combien de personnes abandonnent en route. |
| Créneaux choisis, paiements ouverts | Les deux étapes avant un RDV payé en ligne : on voit à laquelle les gens s'arrêtent. |
| Appels, WhatsApp, e-mails | Clics sur le numéro de téléphone, sur un bouton WhatsApp, sur l'adresse e-mail. |
| Clics « devis », devis depuis un simulateur, simulateurs 3D, itinéraires | Les autres gestes qui mènent à un contact. |
| Scènes touchées | Une scène dessinée touchée pour la première fois sur une page (le capot de l'accueil, les quatre forfaits du detailing, les teintes…) : une fois par page vue, quel que soit le nombre de gestes. Le nom de la scène est gardé : on voit lesquelles servent. |
| Voitures indiquées | Un visiteur a écrit le nom de sa voiture pour voir ses prix. Seul le geste est compté : ni la marque, ni le modèle, ni la catégorie ne sont envoyés. |
| Photos ouvertes en grand | Une photo de l'atelier ouverte en plein écran (une fois par page vue). |
| Taux de contact | (demandes + RDV + appels + WhatsApp + e-mails) pour 100 visites. Les clics WhatsApp, les formulaires commencés et les étapes de la réservation ne sont comptés que depuis la mise à jour du serveur de janvier 2027 : le taux monte donc un peu à cette date, sans que rien d'autre ait changé. |
| Appareils | Écran de 760 px de large ou moins = téléphone. |
| Comment ils vous ont connus | Les cases cochées dans « Comment nous avez-vous connus ? » (formulaire de devis envoyé, RDV payé en ligne) : Recherche Internet, Assistant IA (depuis le 25 décembre 2026), Réseaux sociaux, Bouche-à-oreille, Déjà client, Autre (avec le texte saisi), ou « Sans réponse ». Plusieurs cases possibles ; triées de la plus fréquente à la moins fréquente, aussi dans le bilan mensuel. Comptées depuis le 16 novembre 2026. |

Ne sont pas comptés : les robots, les outils de test (Lighthouse, PageSpeed, navigateurs pilotés),
les appareils désactivés (`?stats=off`). Un bloqueur de publicité peut parfois arrêter l'envoi :
les chiffres sont un minimum.

## Ne pas compter ses propres visites

Ouvrir une fois `https://www.solarcar37.fr/?stats=off` sur chaque appareil et chaque navigateur
utilisé (avant la mise en ligne : `https://kerozenyt.github.io/Site-Solar-Car/?stats=off`).
`?stats=on` annule. Le même lien est proposé aux visiteurs dans les mentions légales.

## Visiteurs venus de la fiche Google

Dans la fiche Google Business Profile, mettre comme site web
`https://www.solarcar37.fr/?utm_source=fiche-google` : ces visiteurs apparaissent alors à part
(« Fiche Google ») au lieu d'être mêlés aux moteurs de recherche. L'adresse canonique des pages
reste sans ce paramètre : aucun effet sur le référencement.

## Vie privée

Pas de cookie, rien d'enregistré sur l'appareil du visiteur (sauf le choix `?stats=off`, fait par
la personne elle-même), ni adresse IP ni identifiant conservés, aucun suivi d'une personne de page
en page ; seulement des lignes « telle page, tel jour, venue de tel site, téléphone ou ordinateur ».
Effacement au bout de 25 mois. Les mentions légales (`/mentions-legales/#confidentialite`)
décrivent le comptage. C'est le cadre des mesures d'audience que la CNIL dispense de consentement ;
le faire relire en même temps que les autres mentions si besoin.

## Cloudflare Web Analytics (script en place depuis le 17 novembre 2026, aucune mesure reçue)

> **16 décembre 2026** : notre script est retiré (`cloudflareToken: null`) : le jeton n'enregistre
> rien et chaque visite finissait sur deux erreurs dans la console (mesure refusée par Cloudflare,
> CORS), relevées par l'audit Kerozia. Pour ne pas retomber sur l'erreur du 10 décembre, la
> Content-Security-Policy autorise toujours le script de Cloudflare (`cloudflareAllow: true`) : si
> son réseau ajoute le sien, il n'est pas bloqué. Contrôle après la mise en ligne : le code source
> de `https://www.solarcar37.fr/` ne contient plus `cloudflareinsights`. S'il en contient encore,
> la réparation se fait dans le tableau de bord (ci-dessous).

> **État constaté le 10 décembre 2026** (lecture par l'API Cloudflare) :
>
> - aucune mesure enregistrée pour `www.solarcar37.fr` depuis le 17 novembre (0 ligne, alors que
>   le compteur du site a vu plus de 1 000 visites) ; le compte ne liste qu'un site Web Analytics,
>   `solarhome37.fr` ; le réglage « rum » de la zone `solarcar37.fr` est sur `off`, sans site ;
> - le réseau de Cloudflare connaît pourtant encore le jeton : quand la page ne porte pas notre
>   script, il injecte le sien avec ce même jeton (vu depuis une adresse américaine). Retirer le
>   jeton de `content/site.js` sans rien changer chez Cloudflare fait donc bloquer ce script
>   injecté par la Content-Security-Policy (erreur dans la console du navigateur) : essayé puis
>   annulé le 10 décembre ;
> - le jeton d'API de l'atelier lit ces réglages mais ne peut pas créer un site Web Analytics
>   (« Authentication error ») ; la documentation Cloudflare n'était pas joignable ce jour-là
>   pour vérifier l'effet exact du réglage « rum » de la zone, il n'a pas été touché.
>
> **Pour réparer** (tableau de bord Cloudflare, compte contact.solarcar37@gmail.com) : Analytics &
> Logs → Web Analytics. Si `solarcar37.fr` y figure : ouvrir « Manage site » et noter le mode
> (« Enable », « Enable, excluding visitor data in the EU », « JS snippet », « Disable »). S'il
> n'y figure pas : « Add a site » → `www.solarcar37.fr`. Dans les deux cas, donner à Claude le
> mode choisi et, pour l'extrait manuel, la valeur `token` (publique) : le site s'y adapte
> (jeton dans `content/site.js`, ou injection automatique autorisée sans notre script).
> En attendant, la vitesse se suit par Lighthouse et par la Search Console (Signaux Web
> essentiels), les visites par le compteur du site ci-dessus.

En complément, pour la **vitesse réelle des pages** chez les visiteurs (Core Web Vitals), les pays
et les navigateurs. Gratuit, sans cookie. Les chiffres se lisent dans le tableau de bord
Cloudflare du compte contact.solarcar37@gmail.com (Analytics & Logs → Web Analytics, ou
Workers et Pages → `solarcar37` → Metrics).

- Le jeton du site est dans `content/site.js` → `business.stats.cloudflareToken` (c'est celui que
  l'installation automatique de Cloudflare mettait dans son propre script ; il est public par
  nature, il figure dans chaque page). Le build de production ajoute le script
  `beacon.min.js` dans chaque page (jamais à l'aperçu) et la Content-Security-Policy l'autorise
  d'elle-même (`static.cloudflareinsights.com`, `cloudflareinsights.com`).
- L'**installation automatique** de Cloudflare doit rester **coupée** : sinon Cloudflare ajoute
  un second script et les visites risquent d'être comptées deux fois. Elle se coupe dans le
  tableau de bord (le jeton Cloudflare utilisé ici ne le permet pas) : Analytics & Logs → Web
  Analytics → le site → Manage site → Advanced options → « JS Snippet injection » sur Off (ou
  « Disable » si c'est la seule option), ou Workers et Pages → `solarcar37` → Metrics → Web
  Analytics. Si ce réglage supprime le site et son jeton, recréer un site `www.solarcar37.fr`
  avec l'extrait JavaScript manuel et coller le nouveau jeton dans `content/site.js`.
- Contrôle : sur `https://www.solarcar37.fr/`, la console du navigateur ne montre aucune erreur
  Content-Security-Policy et le code source de la page ne contient qu'un seul script
  `cloudflareinsights`.
- Ne plus s'en servir : remettre `cloudflareToken: null` (le script et l'autorisation
  disparaissent au build suivant, la phrase des mentions légales aussi) et laisser
  l'installation automatique coupée.

## Technique

| Fichier | Rôle |
|---|---|
| `src/js/main.js` | Envoi depuis chaque page (`navigator.sendBeacon`, texte simple, sans requête préalable) |
| `booking/stats.js` | Contrôle de ce qui arrive (`/api/stats`), base SQLite d'un Durable Object (`Stats`), requêtes de la page |
| `booking/stats-page.js` | La page `/stats` : un seul script (autorisé par un nonce), CSP stricte, jamais indexée ni mise en cache |
| `booking/stats-report.js` | Le bilan mensuel : chiffres du mois, e-mail, adresse `/stats/bilan` |
| `booking/stats-fonts.js` | Les polices du site servies à `/stats/f/…` (modules binaires, règle `[[rules]]` de `wrangler.toml`) |
| `booking/worker.js` | Adresses `/api/stats` et `/stats` ; comptage du RDV à la confirmation du paiement |
| `booking/wrangler.toml` | Liaison `STATS`, migration `v1` (Durable Object SQLite, offre gratuite), envoi mensuel (`[triggers] crons`), `STATS_PREVIEW_ORIGINS`, `STATS_PAGE` (lien de l'e-mail) |
| `content/site.js` | `business.stats` : adresse d'envoi, jeton Cloudflare Web Analytics |
| `content/stats.js` | Chiffres de l'ancien site (local.fr) pour la comparaison |

- Seules les origines de `ALLOWED_ORIGINS` sont comptées ; celles de `STATS_PREVIEW_ORIGINS` vont
  dans « Aperçu ». Toute autre réponse est un 204 silencieux.
- Tests : `npm run test:booking` (base SQLite en mémoire, `booking/test/fake-stats.mjs`).
- Essai local : `npm run booking:dev`, puis `BOOKING_API=http://localhost:8787 npm run build` ;
  la page est sur `http://localhost:8787/stats?cle=dev`.
- À la bascule sur le domaine : rien à changer pour le comptage (www.solarcar37.fr est déjà
  autorisé). `SITE_URL` dans `booking/wrangler.toml` (déjà à changer pour les e-mails) sert aussi
  au lien « ne pas compter mes visites » de la page.
