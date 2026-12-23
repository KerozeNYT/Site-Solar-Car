# Atelier 3D : tout ce qui a servi à le fabriquer

Rien ici n'est publié avec le site. Voir docs/MONDE-3D.md et docs/FILM-V6.md.

| Dossier | Contenu | S'utilise |
|---|---|---|
| `scene/` | L'atelier (Blender en module Python, `bpy`) : `scene.py` décrit la pièce, `bake.py` calcule la lumière circuit par circuit, `pack.py` la débruite et l'écrit en images, `pano.py` fait les reflets, `export.py` la géométrie, `still.py` une image d'essai | `python bake.py 2048 1024 <échantillons> <circuits>`, puis `pack.py`, `pano.py`, `export.py 2048` |
| `film/` | Le film V6 : `timeline.js` (caméra, chapitres), `page.js` (effets), `render.mjs` (calcul des images), `atelier-2048/` (la lumière utilisée) | `LIGHT=atelier-2048 node render.mjs still 960 540 45.9`, ou `seq <dossier> 3840 2160 24 0 1107` |
| `maquette/` | Le premier moteur, celui qui a calculé le film. Le site a le sien, plus abouti : `src/js/monde/` | par `film/render.mjs` |
| `essais/` | Captures et contrôles automatiques (première ligne de chaque fichier = mode d'emploi). `vues.mjs` : les images fixes du site | `node essais/bas.mjs dist <sortie> 1366x650,1440x810 /vitres-teintees/` |
| `apercu/` | L'aperçu privé : `maquette.py` emballe le site entier (sans clé, sans mesure d'audience), `ecart.py` liste ce qui a changé, `essai.mjs` le parcourt | `python3 maquette.py <sortie>` |

Les chemins `/tmp/…/scratchpad` et `/home/user/…` en tête de certains fichiers sont ceux de la machine de
travail : à adapter. Il faut Chromium et Playwright, ffmpeg, et pour `scene/` les modules Python `bpy`,
`oidn`, `numpy` et `Pillow`.

**Ne jamais ajouter ici les photos de l'atelier** : des plaques de clients y sont lisibles.
