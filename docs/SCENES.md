# Les scènes du site

Demande de l'atelier, 30 décembre 2026 : « Améliore mon site x1000, fait quelque chose d'incroyable, fait quelque chose qui sort du commun ».

L'idée tient en une phrase : sur ce site, le visiteur fait les gestes du métier avec sa main. Il polit, il teinte, il décolle un film, il rallume un phare.

## Ce que voit le visiteur

| Page | Scène | Ce que fait la main | Ce qui est vrai, ce qui est dessiné |
|---|---|---|---|
| Accueil | `bandes` | elle ouvre une prestation, avec son prix | vraies photos de l'atelier |
| Accueil | `capot` | elle polit un capot noir | voiture 3D, marquée « Simulation » |
| Accueil | `vrais` | le phare s'éclaircit en défilant | deux vraies photos |
| Accueil | `fin` | elle éteint l'atelier | décor dessiné |
| Vitres teintées | `teinte` | elle choisit parmi six teintes, de jour puis de nuit | dessins du simulateur, marqués « Simulation » |
| Vitres teintées | `photo` | elle essaie la teinte sur la photo de sa voiture | la photo du visiteur, qui reste sur son téléphone |
| Detailing | `forfaits` | elle passe la lampe : quatre forfaits, quatre reflets | laque dessinée, marquée « Simulation » |
| Covering | `film` | elle décolle le film et retrouve la peinture | film dessiné, puis la vraie BMW M2 |
| Ciel étoilé | `ciel` | elle allume les étoiles | vraies photos, étoiles à leur place exacte |
| Phares | `phares` | elle éclaircit le phare, la route s'allume | deux vraies photos, route dessinée |

Rien n'oblige à toucher l'écran : en faisant défiler la page, tout se fait aussi. Ce qui est fait reste fait.

## Règles à garder

1. **Une vraie photo n'est jamais retouchée.** Un voile peut passer dessus, puis se lever. Ce qui est dessiné porte le mot « Simulation ».
2. **La loi d'abord.** Aucune scène ne montre un film foncé sur une vitre avant ou un pare-brise.
3. **Les prix viennent de `content/pricing.js`.** Aucune scène n'écrit un prix à la main.
4. **Tout le texte est dans la page.** Google et un navigateur sans JavaScript lisent les mêmes mots, les mêmes prix.
5. **Un appareil lent ne paie pas.** L'image se simplifie toute seule, puis devient fixe si elle ne suit plus.

## Éteindre une scène

Chaque scène a son interrupteur : `on: true` dans `content/scenes/<nom>.js`. Avec `on: false`, la scène disparaît et ce qu'elle remplaçait revient tout seul. `npm run build`, puis envoi, comme d'habitude.

## Changer un texte, un prix, une photo

- Les textes : `content/scenes/<nom>.js`.
- Les prix : `content/pricing.js`, une seule fois pour tout le site.
- Les photos et les images : `public/img/scenes/`. Chaque série a son script :

| Images | Script | Particularité |
|---|---|---|
| `teinte-<forme>-*` | `scripts/teinte-voitures.py` | les dix voitures, à partir de `assets-src/vitres-detoure/` |
| `teinte-salle-*`, `teinte-rue-*` | `scripts/teinte-salle.py`, `scripts/teinte-rue.py` | les deux décors |
| `phares-*` | `scripts/phares/` (mode d'emploi dans le dossier) | les deux photos recalées et la route |
| `ciel-*.json` | `scripts/etoiles.py` | la place de chaque étoile, lue sur la photo |
| `capot.bin` | `scripts/capot-voiture.mjs` | Audi A5 de Unn Tech, licence CC BY 4.0, à créditer |
| `ruban.webp` | `scripts/ruban.py` | le ruban doré des prix |
| `capot-*.webp`, `forfaits-*.webp` | `scripts/scenes-fixes.mjs` | les images fixes ; demande `sharp`, qui n'est pas dans le projet |

## Qui voit quoi

| Cas | Ce qui s'affiche |
|---|---|
| Carte graphique présente | la scène, qui suit la main |
| Sans carte graphique, ou appareil trop lent | l'image fixe de la scène, à moitié faite, avec tous les textes et les prix |
| « Réduire les animations » ou économiseur de données | l'image fixe ; les scènes que la main conduit restent utilisables, rien ne bouge tout seul |
| Sans JavaScript | l'image fixe, les textes, les prix et les boutons |

Pour essayer sans carte graphique : `?logiciel` à la fin de l'adresse.

## Pour le développeur

- `src/templates/scenes/<nom>.js` écrit la scène dans la page ; `src/templates/scenes/index.js` dit où elle va et quelle image part en premier (`firstOfScene`).
- `src/js/scenes/index.js` charge le module d'une scène quand elle est à deux écrans. `gl.js` : une seule carte graphique partagée par toutes les scènes (WebGL2). `stage.js` : la main et le défilement (`followHand`, `along`). `vernis.js` : la laque. `src/js/perf.js` (`createGovernor`) : allège l'image au-dessus de 24 ms, l'arrête au-dessus de 45 ms.
- Budget : 1 500 opérations par pixel à 0,6 million de pixels, 90 Ko d'images fixes au plus par téléphone.
- `src/styles/scenes/` : un fichier par scène, plus `commun.css` (titres, ruban, légendes) et `tete.css` (en-tête court au téléphone, la scène dès le premier écran).
- La voiture du visiteur est dite une fois (`src/js/voiture.js`, liste dans `content/voitures.js`) : toutes les scènes et tous les prix la reprennent.
- Chaque page ne porte que les styles qu'elle peut utiliser (`scripts/styles.mjs`). `STYLES=fichier npm run build` garde le fichier commun, utile pour une copie du site ailleurs.
- `scripts/polices-attente.py` calcule les polices d'attente (`src/styles/polices.css`) : à relancer si une police change.
