# Les scènes du site et « votre voiture »

Une **scène** est une partie dessinée d'une page, qui répond au doigt ou à la souris : le capot de l'accueil, les quatre forfaits du detailing, les six teintes… Ce guide dit où changer un texte, un prix, une voiture de la liste, et comment éteindre une scène. Rien n'est à coder. Vous pouvez aussi le demander à Claude en une phrase (« sur la page phares, remplace… ») : il ouvrira les mêmes fichiers.

## Ce que fait la main

L'idée tient en une phrase : le visiteur fait les gestes du métier. Rien ne l'oblige à toucher l'écran, tout se fait aussi en faisant défiler la page. Ce qui est fait reste fait.

| Page | Scène | Ce que fait la main | Ce qui est vrai, ce qui est dessiné | Fichier |
|---|---|---|---|---|
| Accueil, après le film | les six prestations | elle ouvre une prestation, avec son prix | vraies photos de l'atelier | `bandes.js` |
| Accueil | le capot noir | elle le polit | voiture 3D, « Simulation » | `capot.js` |
| Accueil | « Celui-ci est vrai. » | le phare s'éclaircit en défilant | deux vraies photos | `vrais.js` |
| Accueil, tout en bas | la dernière image, avec le téléphone | elle éteint l'atelier | décor dessiné | `fin.js` |
| Vitres teintées et simulateur | les six teintes | elle choisit, de jour puis de nuit | dessins du simulateur, « Simulation » | `teinte.js` |
| Simulateur de vitres teintées | la photo du visiteur | elle essaie la teinte sur sa voiture | sa photo, qui reste sur son téléphone | `photo.js` |
| Detailing | quatre forfaits, quatre reflets | elle passe la lampe | laque dessinée, « Simulation » | `forfaits.js` |
| Covering | le film | elle le décolle et retrouve la peinture | film dessiné, puis la vraie BMW M2 | `film.js` |
| Ciel étoilé | le toit de l'Audi S1 | elle allume les étoiles | vraies photos, étoiles à leur place exacte | `ciel.js` |
| Phares | le Volvo XC90 | elle éclaircit le phare, la route s'allume | deux vraies photos, route dessinée | `phares.js` |

## Changer un texte

Chaque scène a son fichier, dans `content/scenes/`. Dans un fichier, chaque phrase est entre apostrophes : `title: 'Quatre forfaits, quatre reflets.'`. On change ce qui est entre les deux apostrophes, rien d'autre. Dans une phrase, l'apostrophe s'écrit `’`. Un mot entre accolades, comme `{prix}`, est remplacé par le vrai prix : on le laisse.

## Changer un prix ou une durée

Les scènes n'écrivent aucun prix. Elles les lisent, comme le reste du site, la réservation et l'outil de l'atelier :

- les prix : `content/pricing.js` ;
- les durées et l'acompte : `content/booking.js`.

Un prix changé là change partout d'un coup, y compris dans la réservation. Le serveur de réservation lit les mêmes fichiers : il se remet en ligne en même temps que le site.

## Éteindre une scène

Dans son fichier, `on: true` devient `on: false`. La page garde ses textes et ses prix : la scène disparaît et ce qu'elle remplaçait revient (sur la page detailing, la liste des quatre forfaits). Pour la rallumer, `on: true`.

## Ce qu'il faut garder

1. **Une vraie photo n'est jamais retouchée.** Un voile peut passer dessus, puis se lever. Ce qui est dessiné ou calculé porte le mot « Simulation », et « Vraie photo » n'accompagne que de vraies photos de l'atelier. Si vous changez une image, changez aussi ce mot.
2. **La loi d'abord.** Aucune scène ne montre un film foncé sur une vitre avant ou un pare-brise.
3. **Tout le texte est dans la page.** Google, les assistants comme ChatGPT et un navigateur sans JavaScript lisent les mêmes mots et les mêmes prix que le visiteur.

## Votre voiture : plus de 450 modèles avec leur prix

Le visiteur écrit « Golf » une fois. Ses prix de vitres teintées s'affichent dans les textes et les tableaux du site, sa voiture est déjà remplie dans la réservation et dans le devis, et son nom est écrit dans le message WhatsApp. Elle reste dans son navigateur 90 jours. « L'oublier » l'efface.

La liste est dans `content/voitures.js`, par catégorie puis par marque :

```js
citadine: {
  Volkswagen: 'Golf, ID.3, …',
```

- **Ajouter une voiture** : son modèle, après une virgule, sur la ligne de sa marque, dans la bonne catégorie.
- **Changer sa catégorie** : on l'enlève d'une ligne, on l'écrit dans l'autre. La même voiture à deux endroits arrête la fabrication du site, avec un message qui dit laquelle.
- **La mettre sur devis** : dans la dernière catégorie, `devis`.
- **`courantes`**, plus bas : les modèles proposés en premier quand plusieurs répondent (« 20 » donne la 208).

Cette liste sert à cinq endroits : la fenêtre « Votre voiture », le tableau « Dans quelle catégorie entre votre voiture ? » (page Tarifs et guide des prix), la réservation, le fichier `llms.txt` lu par les assistants comme ChatGPT, et **votre outil de l'atelier**, qui propose le prix d'un devis d'après la voiture. Le client et vous lisez donc le même prix.

### Les voitures à confirmer avec vous

Elles portent un « ? » dans la liste (il n'est jamais montré sur le site). Le prix est celui des vitres arrière.

| Voiture | Sur le site | La question |
|---|---|---|
| Mini Countryman, Aceman | citadine, 220 € | ou SUV, 300 € ? L'outil les comptait déjà en citadine |
| BMW Série 2 et Série 4 Gran Coupé, Série 4 Coupé | berline, 270 € | ou coupé, 210 € ? L'Audi A5 Coupé, elle, compte en berline |
| Audi A3 Berline, Mercedes Classe A Berline | berline, 270 € | ou citadine, 220 € ? |
| BMW Série 2 Active Tourer et Gran Tourer, Golf Sportsvan, Fiat 500L | monospace, 300 € | ou citadine, 220 € ? |
| Fiat 500X, Citroën C4 Cactus | SUV, 300 € | ou citadine, 220 € ? |
| Citroën C5 X, Peugeot 408 | SUV, 300 € ; berline, 270 € | la même forme : le même prix ? |
| Dacia Jogger | SUV, 300 € | ou break, 280 € ? |
| Grands SUV : Ford Edge, Mercedes ML et GLE, BMW X5, Audi Q7, Volvo XC90 | SUV, 300 € | L'ancienne liste de l'atelier citait Ford Edge et Mercedes ML avec les utilitaires, 320 € : un grand SUV est-il à 300 ou à 320 € ? |
| Berlingo, Partner, Rifter, Kangoo, Caddy, Combo, Doblo, Citan, Classe T, Tourneo Connect, Townstar, Proace City, Dokker | monospace, 300 € | ou utilitaire, 320 € ? |
| SpaceTourer, Traveller, Classe V, Viano, Multivan, Caravelle, California, Ulysse | utilitaire, 320 € | ou monospace, 300 € ? |
| Dacia Spring, BMW i3 | petite citadine, 220 € | |
| Volkswagen Coccinelle, Beetle | citadine, 220 € | ou coupé, 210 € ? |
| Volkswagen Scirocco, Renault Mégane Coupé | coupé, 210 € | ou citadine, 220 € ? |
| Kia Proceed | break, 280 € | |

Sur devis, à tort ou à raison : Tesla Model S, X et Y, Smart Fortwo, Ford Mustang, Alpine A110, Audi R8, Porsche 911, 718 Cayman et 718 Boxster, BMW Z4, Mazda MX-5, Mercedes SLC et SLK, McLaren 720S, Peugeot RCZ. Si vous avez un prix pour l'une d'elles, il suffit de la changer de catégorie.

### Mettre « votre voiture » dans un texte

Dans les textes de `content/` où les liens sont permis :

- `[votre voiture](/guides/prix-vitres-teintees-tours/#modeles)` ouvre le choix de la voiture, puis devient « votre Golf » ;
- `[dès 210 €](rear)` devient le prix de ses vitres arrière. `(front)` : les deux vitres avant. `(all)` : l'arrière et l'avant.

Écrire « Prix confirmé à l'atelier » une fois à côté.

## Ce qui est compté

La page des statistiques dit combien de fois chaque scène est touchée, combien de visiteurs indiquent leur voiture (sans dire laquelle) et combien ouvrent une photo en grand. Trois scènes de l’accueil n’ont rien à toucher (le capot noir, le phare rénové, la dernière image) : elles comptent les visiteurs qui descendent jusque-là, avec la mention « vu ». Une scène que personne ne touche peut être éteinte sans regret. Détail : `docs/STATISTIQUES.md`.

## Qui voit quoi

| Cas | Ce qui s'affiche |
|---|---|
| Carte graphique présente | la scène, qui suit la main |
| Sans carte graphique, ou appareil trop lent | l'image fixe de la scène, à moitié faite, avec tous les textes et les prix |
| « Réduire les animations » ou économiseur de données | l'image fixe ; les scènes que la main conduit restent utilisables, rien ne bouge tout seul |
| Sans JavaScript | l'image fixe, les textes, les prix et les boutons |

Pour essayer sans carte graphique : `?logiciel` à la fin de l'adresse.

## Refaire une image

| Images | Script | Particularité |
|---|---|---|
| `teinte-<forme>-*` | `scripts/teinte-voitures.py` | les dix voitures, à partir de `assets-src/vitres-detoure/` |
| `teinte-salle-*`, `teinte-rue-*` | `scripts/teinte-salle.py`, `scripts/teinte-rue.py` | les deux décors |
| `phares-*` | `scripts/phares/` (mode d'emploi dans le dossier) | les deux photos recalées et la route |
| `img/decoupes/*`, `img/realisations/*-640.avif` | `scripts/decoupes.py` | les voitures qui sortent de leur bande à l'accueil, et ses trois réalisations en petit |
| `ciel-*.json` | `scripts/etoiles.py` | la place de chaque étoile, lue sur la photo |
| `capot.bin` | `scripts/capot-voiture.mjs` | Audi A5 de Unn Tech, licence CC BY 4.0, à créditer |
| `ruban.webp` | `scripts/ruban.py` | le ruban doré des prix |
| `capot-*.webp`, `forfaits-*.webp` | `scripts/scenes-fixes.mjs` | les images fixes ; demande `sharp`, qui n'est pas dans le projet |

### Une image refaite garde le même nom

Les navigateurs gardent sept jours les fichiers de `public/img/`, `public/models/`, `public/video/` et `public/map/`. Si tu refais un fichier déjà en ligne sans changer son nom, un visiteur revenu dans la semaine revoit l'ancien. Pour une image de scène, ajoute `?v=2` à son adresse là où elle est écrite : `src/templates/scenes/`, la liste `FIRST` de `src/templates/scenes/index.js`, et `file` dans `src/js/scenes/carrosserie.js` pour le capot. Le film, lui, change de nom (`content/film.js`).

## Après un changement

`npm run build`, puis `npm run check`, puis regarder la page sur un téléphone avant de mettre en ligne.

## Pour le développeur

- `src/templates/scenes/<nom>.js` écrit la scène dans la page ; `src/templates/scenes/index.js` dit où elle va et quelle image part en premier (`firstOfScene`).
- `src/js/scenes/index.js` charge le module d'une scène quand elle est à deux écrans. `gl.js` : une seule carte graphique partagée par toutes les scènes (WebGL2). `stage.js` : la main et le défilement (`followHand`, `along`). `vernis.js` : la laque. `src/js/perf.js` (`createGovernor`) : allège l'image au-dessus de 24 ms, l'arrête au-dessus de 45 ms.
- Budget : 1 500 opérations par pixel à 0,6 million de pixels, 90 Ko d'images fixes au plus par téléphone.
- `src/styles/scenes/` : un fichier par scène, plus `commun.css` (titres, ruban, légendes) et `tete.css` (en-tête court au téléphone, la scène dès le premier écran).
- La voiture du visiteur est dite une fois (`src/js/voiture.js`, liste dans `content/voitures.js`) : toutes les scènes et tous les prix la reprennent.
- Chaque page ne porte que les styles qu'elle peut utiliser (`scripts/styles.mjs`). `STYLES=fichier npm run build` garde le fichier commun, utile pour une copie du site ailleurs.
- `scripts/polices-attente.py` calcule les polices d'attente (`src/styles/polices.css`) : à relancer si une police change.
