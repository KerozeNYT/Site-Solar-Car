# Le site dans l'atelier en 3D

**État : maquette, sur la branche de travail. Pas en ligne tant que l'atelier ne l'a pas validée.**

Derrière chaque page vit le même lieu : l'atelier de Vouvray reconstruit en 3D (plafond d'hexagones,
cadre violet, chevrons, dalles noires et jaunes, porte de hangar). Les textes, les prix, les adresses
et le référencement sont ceux du site : la 3D s'ajoute au HTML fini, elle ne le remplace pas.

## Ce que voit le visiteur

- **Accueil** : l'atelier s'allume (une fois par visite, 2,7 s, `opening()` dans `pages.js`), puis le film
  suit le défilement (docs/FILM-V6.md). Sa dernière image est exactement la première de l'atelier en
  direct : le passage ne se voit pas.
- **Prestations** : la voiture réagit aux choix. Teinte des vitres et type de voiture, films de covering
  du nuancier, feux fumés, phare avant/après, pare-brise irisé, étapes du detailing, ciel étoilé vu de
  l'intérieur avec le simulateur.
- **Partout** : la caméra voyage avec le défilement, les pages s'enchaînent sans coupure, un portique de
  lumière change la voiture, « Éclairage » commande les quatre circuits de l'atelier, « Explorer
  l'atelier » laisse tourner librement autour de la voiture et monter à bord.
- **Réalisations** : les vraies photos, en tirages posés sur le sol de l'atelier. Une voiture en 3D est
  toujours présentée comme une démonstration, jamais comme une photo de travail.

## Sans 3D, le site reste entier

Moins d'animations, économie de données, pas de WebGL, carte graphique absente : la classe `monde-off`
laisse les images fixes de l'atelier, les pages se lisent pareil. Sans JavaScript aussi.

« Carte graphique absente » comprend une carte coupée dans le navigateur et les machines de mesure de
Google : la 3D y serait dessinée par le processeur, à plusieurs secondes l'image (`webgl2.byProcessor`
dans `main.js`). `?q=high` dans l'adresse force la 3D, pour essayer.

Un appareil qui n'arrive pas à suivre même au plus léger (moins de 12 images par seconde, longtemps)
revient de lui-même aux images fixes, pour le reste de la visite (`adapt()` dans `engine.js`, `resign()`
dans `director.js`). Une cadence bloquée à 30 images par seconde (économie de batterie) n'est pas une
lenteur : la définition est rendue.

## Les fichiers

| Fichier | Rôle |
|---|---|
| `scripts/lib/monde.mjs` | Au build, habille les pages finies : fond fixe (image de la première scène, puis canvas), `data-scene` sur chaque partie, côté du texte, espaces insécables françaises, préchargement des images |
| `src/styles/monde.css` | Tout l'habillage, sous `.monde-on` (`index.css` = `main.css` + `monde.css`) |
| `src/js/monde/index.js` | Petit départ commun : feuilles, navigation, puis la 3D une fois la page chargée |
| `src/js/monde/scenes.js` | Ce que montre l'atelier derrière chaque partie de chaque page (**le fichier à modifier en premier**) |
| `src/js/monde/shots.js` | Les places de la caméra (écran large `w`, téléphone debout `t`) |
| `src/js/monde/lights.js` | Les ambiances de lumière |
| `src/js/monde/looks.js`, `consoles.js` | Films et finitions sur la voiture ; commandes posées devant elle |
| `src/js/monde/director.js` | La mise en scène : quelle scène, la caméra, quand dessiner |
| `src/js/monde/engine.js`, `workshop.js`, `world.js`, `cars.js`, `env.js`, `fx.js` | Le moteur, l'atelier, les voitures, les reflets, les effets |
| `src/js/monde/foam.js` | La mousse du lavage : une couche posée sur les pièces extérieures de la voiture, dessinée seulement quand il y en a. Étapes : `washAt()` et `washing()` dans `world.js` |
| `src/js/monde/router.js` | D'une page à l'autre sans quitter l'atelier. Adresses, titres et bouton retour sont ceux des vraies pages. Paiement, réservation, devis, Premium et textes légaux s'ouvrent normalement |
| `src/js/monde/hud.js`, `showroom.js`, `sheets.js` | Commandes (éclairage, visite libre), carrousel et liste des prestations, arrivée des feuilles |
| `public/monde/hd`, `sd` | L'atelier et sa lumière calculée (ordinateur, téléphone) |
| `public/monde/vues` | Les images fixes : une par scène d'ouverture, en AVIF (1920, 1280, 1080 et 720 debout) et WebP |

## La vitesse

- Rien de la 3D ne retarde la page : l'image fixe d'abord, la 3D ensuite, dessinée au même cadrage.
- En mouvement, la définition s'adapte à la cadence de l'appareil. Au repos, l'image est recalculée à la
  définition de l'écran, moyennée, puis **plus rien n'est calculé** (pas de batterie dépensée).
- Quatre niveaux, choisis seuls (`pickTier`, ou `?q=ultra|high|mobile|lite` pour essayer).
- À mesurer sur de vrais appareils avant la mise en ligne : la machine de travail n'a pas de carte graphique.

## Refaire les images fixes

À faire après tout changement d'une scène d'ouverture (`hero`), sinon l'image et la 3D ne se suivent plus :

```bash
npm run build
```

```bash
node assets-src/atelier3d/essais/vues.mjs dist /tmp/vues large 24
```

```bash
node assets-src/atelier3d/essais/vues.mjs dist /tmp/vues haut 24
```

```bash
node scripts/monde-images.mjs /tmp/vues
```

## Refaire l'atelier

`assets-src/atelier3d/` garde tout ce qui a servi (voir son `LISEZMOI.md`) : la scène Blender, le calcul de
la lumière circuit par circuit, le film, les essais, l'aperçu privé. **Les photos de l'atelier n'y sont
pas** : on y voit des plaques de clients.

## Modèles 3D

Les voitures sont celles du site (`content/vehicles.js`), avec leur licence. Leur crédit reste affiché là
où le modèle se voit : dans l'angle sur ordinateur, au pied de page et dans les mentions légales partout.

## Avant de mettre en ligne

1. Accord de l'atelier sur l'aperçu privé.
2. `git fetch` et fusion de la branche de production (d'autres sessions y travaillent).
3. `npm run build`, `npm run check`, puis l'accueil, une prestation, une réalisation et la réservation
   regardés à 390 × 664, 1440 × 810 et 1920 × 950.
4. Un essai sur un vrai téléphone et un vrai ordinateur (cadence, chaleur, batterie).
5. Les looks de saison (`data-saison`, docs/NOUVEL-AN-2027.md) se posent par-dessus : les revoir une fois.
