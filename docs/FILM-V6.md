# Film d'accueil V6 : dans l'atelier

**État : maquette, sur la branche de travail. Pas en ligne tant que l'atelier ne l'a pas validée.**

Un seul plan de 46,125 s (24 images par seconde, 1 107 images) dans l'atelier de Vouvray reconstruit en 3D,
sous son plafond d'hexagones. Même chronologie que la V5 (`content/film.js`) : les textes et les onglets
n'ont pas bougé. Images calculées en 3840 × 2160 et, à part, en 1080 × 1920 pour les téléphones.

## Les fichiers

| Fichier (`public/video/`) | Pour | Poids |
|---|---|---|
| `accueil-v6-540p.mp4` | la version légère, qui répond au défilement tout de suite | 4,5 Mio |
| `accueil-v6-1080p.mp4` | ordinateurs modestes (4 Go et moins) | 47 Mio |
| `accueil-v6-1440p.mp4` | la plupart des ordinateurs | 59 Mio |
| `accueil-v6-2160p.mp4` | écrans 4K, machine rapide (8 Go, 8 cœurs) | 92 Mio |
| `accueil-v6-mobile-540.mp4`, `-720`, `-1080` | téléphones, image dédiée 9:16 | 5,5 / 21 / 38 Mio |

Chaque visiteur ne reçoit que la version légère et **une** version nette, lue au fil de l'eau : une image
nette s'affiche dès qu'elle est arrivée, sans attendre la fin (`openFrames({ have })`,
`src/js/film-frames.js`). Au build, les fichiers de plus de 20 Mio sont coupés (`scripts/media-parts.mjs`).

La version légère se lit elle aussi **pendant** son téléchargement (`viewOf` et `load` dans
`src/js/film.js`, `reach()` dans `film-frames.js`) : sur une 4G moyenne, le film suit le doigt une seconde
après l'arrivée au lieu de neuf. Un saut par les onglets au-delà de ce qui est arrivé montre l'image fixe
du chapitre, puis le film. Elle part 3 secondes après le chargement, ou au premier geste ; un carrousel qui
se place tout seul n'est pas un geste.

## Le passage à l'atelier en direct

La dernière image = plan `film` + lumière `film` de `src/js/monde` : même cadrage, même lumière. Si l'un des
trois change (fin du film, plan, lumière), refaire les deux autres.

## Sur téléphone

La voiture occupe le haut de l'écran, les mots le bas (`--lift`, fin de `src/styles/monde.css`). Les
dernières 2,6 s, l'image reprend tout l'écran pour rejoindre l'atelier en direct. Hauteurs à regarder :
390 × 664 (iPhone avec les barres de Safari) et 390 × 745 (sans).

## Refaire le film

Outils : `assets-src/atelier3d/film/` (chronologie et caméra dans `timeline.js`). Compter plusieurs heures de
calcul sans carte graphique. Puis :

```bash
node scripts/film-assets.mjs '<images>/f%04d.jpg' --tall=<master-1080x1920.mp4>
```

Un seul passage à refaire (un chapitre, une couleur) : ne recalculer que ses images, de A à B, deux multiples
de 12, puis les greffer dans les sept vidéos. Le reste du film n'est pas réencodé. Utilisé pour le ciel étoilé
(images 864 à 1031), avec les mêmes étoiles que dans l'atelier en direct :

```bash
LIGHT=atelier-2048 node render.mjs seq <dossier> 3840 2160 24 <A> <B>
python3 greffe.py '<larges>/f%04d.jpg' '<hautes>/f%04d.jpg' <A> <B> public/video <sortie>
```
