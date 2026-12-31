# Les scènes du site et « votre voiture »

Une **scène** est une partie dessinée d'une page, qui répond au doigt ou à la souris : le capot de l'accueil, les quatre forfaits du detailing, les six teintes… Ce guide dit où changer un texte, un prix, une voiture de la liste, et comment éteindre une scène. Rien n'est à coder. Vous pouvez aussi le demander à Claude en une phrase (« sur la page phares, remplace… ») : il ouvrira les mêmes fichiers.

## Où sont les textes

Un fichier par scène, dans `content/scenes/` :

| Page | Scène | Fichier |
|---|---|---|
| Accueil, après le film | le capot noir que le pouce polit | `capot.js` |
| Accueil | les six prestations, avec leurs prix | `bandes.js` |
| Accueil | un vrai phare, avant puis après, et trois vraies voitures | `vrais.js` |
| Accueil, tout en bas | le plafond de l'atelier qui s'éteint, avec le téléphone | `fin.js` |
| Vitres teintées et simulateur | les six teintes, de jour puis de nuit | `teinte.js` |
| Simulateur de vitres teintées | la teinte sur la photo du visiteur | `photo.js` |
| Detailing | les quatre forfaits, quatre reflets | `forfaits.js` |
| Phares | la vraie paire du Volvo XC90 | `phares.js` |
| Ciel étoilé | le vrai toit de l'Audi S1 | `ciel.js` |
| Covering | le film que la main soulève | `film.js` |

Dans un fichier, chaque phrase est entre apostrophes : `title: 'Quatre forfaits, quatre reflets.'`. On change ce qui est entre les deux apostrophes, rien d'autre. Dans une phrase, l'apostrophe s'écrit `’`. Un mot entre accolades, comme `{prix}`, est remplacé par le vrai prix : on le laisse.

## Changer un prix ou une durée

Les scènes n'écrivent aucun prix. Elles les lisent, comme le reste du site, la réservation et l'outil de l'atelier :

- les prix : `content/pricing.js` ;
- les durées et l'acompte : `content/booking.js`.

Un prix changé là change partout d'un coup, y compris dans la réservation. Le serveur de réservation lit les mêmes fichiers : il se remet en ligne en même temps que le site.

## Éteindre une scène

Dans son fichier, `on: true` devient `on: false`. La page garde ses textes et ses prix : la scène disparaît et ce qu'elle remplaçait revient (sur la page detailing, la liste des quatre forfaits). Pour la rallumer, `on: true`.

## Ce que dit chaque image

Une image dessinée ou calculée porte le mot « Simulation ». « Vraie photo » n'accompagne que de vraies photos de l'atelier. Si vous changez une image, changez aussi ce mot.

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

La page des statistiques dit combien de fois chaque scène est touchée, combien de visiteurs indiquent leur voiture (sans dire laquelle) et combien ouvrent une photo en grand. Une scène que personne ne touche peut être éteinte sans regret. Détail : `docs/STATISTIQUES.md`.

## Après un changement

`npm run build`, puis `npm run check`, puis regarder la page sur un téléphone avant de mettre en ligne.
