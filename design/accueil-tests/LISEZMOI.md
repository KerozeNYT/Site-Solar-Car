# Pages de test de l'accueil (6 décembre 2026)

Deux prototypes pour remplacer ou alléger le film d'accueil. Ils sont en ligne à une adresse
cachée, pour être essayés en conditions réelles sur téléphone et ordinateur :

- https://www.solarcar37.fr/design/accueil-tests/ (la liste des deux tests)
- https://www.solarcar37.fr/design/accueil-tests/v1/ et …/v2/

Rien n'y mène depuis le site, `robots.txt` interdit `/design/` et chaque page porte `noindex`.
Les visites de ces pages apparaissent dans les statistiques Cloudflare (script ajouté par Cloudflare). Les pages sont des fichiers statiques (`public/design/accueil-tests/`),
hors des gabarits du site : l'accueil en ligne n'est pas modifié. Pour les retirer : supprimer ce
dossier de `public/`.

## v1 — « Le chiffon magique » (`public/design/accueil-tests/v1/`)

La voiture poussiéreuse en plein écran ; le doigt ou la souris essuie la poussière et révèle la
voiture propre, un reflet suit le geste, les étiquettes des prestations apparaissent ; le
défilement termine le nettoyage. Deux images (environ 0,15 Mo sur téléphone, 0,2 Mo sur ordinateur).

- Image « après » : la dernière image du film (`assets-src/film/final-corrige.jpg`, et la dernière
  image de `public/video/accueil-v5-mobile-1080.mp4` pour les écrans verticaux).
- Image « avant » : fabriquée à partir de l'image « après » (illustration, pas un chantier) :
  `mask.py` (contour de la voiture, rembg) puis `dust.py` (voile de poussière, phares éteints).
  Sorties attendues dans `img/` : `avant-wide-1280|1920.webp`, `apres-wide-…`, `avant-tall-720|1080.webp`,
  `apres-tall-…`, et `logo.webp`.
- Pour le site : idéalement une vraie paire de photos avant / après prises au trépied.

## v2 — « Le film poids plume » (`public/design/accueil-tests/v2/`)

Le film actuel en 139 images WebP (une image sur 8) dessinées sur un canvas selon le défilement :
plus de vidéo à décoder. Environ 1 Mo à l'arrivée (une image sur 4), 4,1 Mo en large et 3,6 Mo en
vertical une fois tout chargé. Les images restent compressées en mémoire, seules celles autour de
l'image affichée sont décodées. Fondu entre deux images pendant le mouvement, image nette à l'arrêt.

Images (dans `f/`) :

    ffmpeg -i public/video/accueil-v5-1440p.mp4 -vf "select='not(mod(n\,8))',scale=1280:720:flags=lanczos" -vsync vfr -c:v libwebp -quality 52 -compression_level 6 -preset photo f/w-%03d.webp
    ffmpeg -i public/video/accueil-v5-mobile-1080.mp4 -vf "select='not(mod(n\,8))',scale=720:1280:flags=lanczos" -vsync vfr -c:v libwebp -quality 50 -compression_level 6 -preset photo f/t-%03d.webp
