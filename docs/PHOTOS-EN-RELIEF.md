# Photos en relief et vue plein écran

Demande de l'atelier, 30 décembre 2026 : « toutes les photos du site peuvent avoir un effet 3D ? genre plus immersif aussi ? (pour les appareils avec carte graphique si besoin) ».

## Ce que voit le visiteur

- **Sur les pages** : la voiture se détache de son décor quand la page défile, quand la souris bouge ou quand le téléphone s'incline. Sur iPhone, l'inclinaison demande un accord : le bouton est dans la vue plein écran.
- **En plein écran** : un doigt sur une photo (ou sur son bouton) l'agrandit à la taille de l'écran. On glisse d'une photo à l'autre. « Un devis pour ma voiture » et « Voir ce travail » restent en bas. Échap, la croix et le retour du téléphone ferment la vue.
- **D'une carte à sa page** : la photo grandit jusqu'à l'en-tête de la page suivante.

Rien n'est inventé sur la voiture : la photo est la même. Seule la fine bande de décor qui apparaît le long de la carrosserie est remplie à partir de ce qui l'entoure.

## Qui le voit

| Cas | Ce qui s'affiche |
|---|---|
| Carte graphique présente (presque tous les téléphones et ordinateurs) | relief |
| Pas de carte graphique, navigateur ancien | la photo normale |
| « Réduire les animations », économiseur de données | la photo normale, la vue plein écran reste disponible |
| Appareil trop lent (plus de 40 ms par image) | le relief s'arrête tout seul, la photo normale reste |
| Google, réseaux sociaux | la photo normale, dans la page comme avant |

## Les fichiers

| Fichier | Rôle |
|---|---|
| `public/img/relief/<photo>.webp` | un petit fichier par photo (6 à 12 Ko, 1 Ko pour un gros plan sans voiture entière) : ce qu'il y a derrière la voiture, son contour, sa distance |
| `scripts/relief.py` | les fabrique, une fois pour toutes |
| `src/js/relief.js` | dessine le relief dans la page (environ 5 Ko, chargé après la page) |
| `src/js/galerie.js` | la vue plein écran (environ 3 Ko, chargée au premier appui) |

## Ajouter une photo

1. Faire ses versions web comme d'habitude (`node scripts/photos.mjs`, voir README).
2. `RELIEF_MODELS=<dossier> python3 scripts/relief.py` : ne calcule que les photos qui n'ont pas encore leur fichier (30 à 60 s par photo).
3. `npm run build`, puis regarder la photo sur `/realisations/`. Un contour raté se voit tout de suite : `python3 scripts/relief.py --flat <photo>` garde le mouvement sans découper la voiture. Sans fichier, la photo reste simplement normale.

Une photo à ne pas montrer en grand : `large: false` dans `content/realisations.js`.

## Les trois modèles (jamais envoyés aux visiteurs)

Ils ne servent qu'à fabriquer les fichiers, sur l'ordinateur qui prépare le site. Licences libres, usage commercial permis.

| Fichier attendu | Modèle | Licence | Où le trouver |
|---|---|---|---|
| `birefnet-lite.onnx` | BiRefNet Lite, 512 px (contour de la voiture) | MIT | npm `icun-pin-birefnet-lite` (morceaux à recoller) |
| `depth-anything-v2.onnx` | Depth Anything V2 Small (distance) | Apache 2.0 | npm `img-auto-parallax`, dossier `models` |
| `lama.onnx` | LaMa (décor derrière la voiture) | Apache 2.0 (paquet : MIT) | npm `@fytbob/ai-models` |

## Réglages

Dans `src/js/relief.js` : `STRENGTH` (force du relief sur les pages, 0.08), et dans `src/js/galerie.js` la force en plein écran (0.13). Au-delà de 0.15, le décor s'étire au bord des voitures.
