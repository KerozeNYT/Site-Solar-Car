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
  première visite, une fois le premier écran passé : le titre, le prix et les boutons ne sont jamais
  couverts à l'arrivée ; le choix est gardé 6 mois, modifiable par « Gérer les cookies » en pied de page ;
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
