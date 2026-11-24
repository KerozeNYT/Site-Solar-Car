# Publicité : pixel Meta et Google Ads

Le site sait prévenir Meta (Facebook / Instagram) et Google Ads quand une personne venue d'une
publicité **appelle, envoie une demande de devis, réserve ou achète une carte cadeau**. C'est ce
qui permet de savoir ce que rapporte chaque euro de pub, et aux algorithmes de montrer les pubs
aux bonnes personnes.

Tout est **éteint** tant que les identifiants de `content/site.js` (`ads`) valent `null` : pas de
bandeau, aucun script, et la page de confidentialité indique « aucun cookie publicitaire ».

## Activer

Dans `content/site.js` :

```js
ads: {
  metaPixelId: '123456789012345',          // Gestionnaire d'événements Meta → jeu de données
  googleAdsId: 'AW-123456789',             // Google Ads → Objectifs → Conversions
  googleAdsLabels: { devis: 'AbCd…', rdv: 'EfGh…', cadeau: 'IjKl…', appel: 'MnOp…' },
},
```

Puis `npm run build` et mise en ligne. Dès qu'un identifiant est renseigné :

- un **bandeau cookies** (Refuser / Accepter, aussi visibles l'un que l'autre) s'affiche à la
  première visite ; le choix est gardé 6 mois, modifiable par « Gérer les cookies » en pied de page ;
- les scripts Meta et Google ne se chargent **qu'après « Accepter »** ;
- la Content-Security-Policy autorise leurs domaines (`scripts/security.mjs`) ;
- la page Mentions légales décrit ces cookies.

## Événements envoyés (`src/js/ads.js`)

| Action sur le site | Meta | Google Ads (libellé) |
|---|---|---|
| Clic sur le téléphone | `Contact` | `appel` |
| Clic WhatsApp / Instagram | `Contact` | — |
| Demande de devis envoyée | `Lead` | `devis` |
| RDV en ligne confirmé (`/reservation/confirmee/`) | `Schedule` + montant | `rdv` + montant |
| Carte cadeau payée (`/carte-cadeau/merci/`) | `Purchase` + montant | `cadeau` + montant |
| Simulateur 3D utilisé | `Simulateur3D` (personnalisé) | — |
| Visite de `/carte-cadeau/` ou `/reservation/` | `ViewContent` | — |

Un RDV ou une carte n'est compté qu'une fois, même si la page de confirmation est rechargée.
Aucune coordonnée (nom, e-mail, téléphone) n'est envoyée.

## Étape suivante prévue : API Conversions (côté serveur)

Les achats et RDV portent déjà un identifiant d'événement (`cadeau-<session>`, `rdv-<session>`)
pour que le serveur (`booking/worker.js`, notification Stripe) puisse envoyer le même événement à
Meta sans doublon. Il faudra un jeton d'accès Meta, à enregistrer comme **secret du Worker**
Cloudflare (jamais dans le code).

## Stratégie publicitaire (décidée le 24-25/11/2026)

Pour reprendre dans une nouvelle session : lire cette partie, puis gérer les campagnes (connecteur
publicitaire, Metricool marque « Solar Car 37 » id 7498375). **Ne jamais lancer une campagne ni
changer un budget sans l'accord explicite de Nicolas dans le chat.**

### Profil
- Panier moyen 150–300 € ; coût acceptable par client : **15–30 €** ; peut absorber 20+ RDV/mois.
- Clients : jeunes passionnés, particuliers 30–55 ans, pros/flottes (secondaire, plutôt démarchage
  direct que pub).
- Zone : **Vouvray + 20–25 km** (Tours, Joué, Saint-Cyr, Chambray, Amboise).
- Atouts : **303 avis Google 5/5**, réponse aux prospects en moins d'1 h, qualité/finition,
  simulateurs 3D et RDV en ligne, **Instagram @solarcar37 : 31,7 K abonnés**, vidéos existantes,
  Nicolas accepte d'être face caméra. **Aucune remise** : on vend la qualité et la preuve.
- Concurrents : Sunglass Auto, AM Custom Car, L'atelier du detailing, Renaissance automobile, Shiftech.
- Légal : vitres avant limitées (70 % de transmission) → montrer surtout l'arrière dans les pubs.
- Contact accepté : RDV en ligne, téléphone, devis, Instagram/WhatsApp.

### Budget : 300 €/mois fixe, au moins 3 mois
| Période | Google Ads | Meta | Priorité |
|---|---|---|---|
| Décembre | 150 € | 150 € | Carte cadeau Noël + recherches vitres/phares |
| Janvier–février | 200 € | 100 € | Rénovation de phares, detailing/protection hiver (Meta : objectif Messages) |
| Mars–juin | 180 € | 120 € | Vitres teintées |

### Comptes
- Meta : portefeuille business « SOLAR CAR 37 », nouvelle page Facebook « SOLAR CAR 37 » (l'ancienne
  « Solar Car - Tours » n'est plus accessible), Instagram @solarcar37 relié, compte pub
  « SOLAR CAR 37 – Pubs » (EUR, Europe/Paris), pixel `1158194300124151` (en ligne, vérifié), domaine
  solarcar37.fr vérifié par TXT DNS (Cloudflare).
- Google Ads : compte **664-309-6254** (contact.solarcar37@gmail.com), vide au 25/11/2026 ;
  propriété et facturation à confirmer. Conversions à créer (devis, rdv, cadeau, appel) puis
  renseigner `googleAdsId` et `googleAdsLabels` dans `content/site.js`. Relier la fiche Google.

### Campagne Meta « Noël 2026 – Carte cadeau » (réglages donnés le 25/11/2026, lancement à confirmer)
- Objectif Ventes, événement Achat, 5 €/jour jusqu'au 24/12 23:59.
- Vouvray + 25 km, 25–65+, audience Advantage+ avec suggestion « Engagés Insta 365j »
  (audience personnalisée Instagram @solarcar37), placements Advantage+.
- 3 pubs, bouton Acheter, lien `/carte-cadeau/?utm_source=meta&utm_medium=paid&utm_campaign=noel-carte-cadeau&utm_content=<facecam|ciel|avant-apres>`.
- Pas de modification pendant 5–7 jours. **Point le 1er décembre** : couper une pub au-delà de
  ~45 € par résultat, augmenter de 20 % celle sous ~20 €.

### Campagne Google Ads prévue (Réseau de Recherche, décembre 150 €)
- Mode Expert, une campagne, rayon 20 km autour de Vouvray, extension d'appel, fiche Google reliée
  (étoiles et adresse dans les annonces).
- Groupes : Vitres teintées (« vitres teintées Tours », « teinter vitres voiture », « film solaire
  voiture 37 »…), Phares / detailing (« rénovation phares Tours », « detailing Tours »,
  « polissage voiture »…), Cadeau (décembre : « idée cadeau voiture », « carte cadeau detailing
  Tours »…).
- Mots-clés exclus : formation, emploi, kit, pas cher, tuto, DIY…
