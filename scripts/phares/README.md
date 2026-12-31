# The pictures of the headlight scene

How `public/img/scenes/phares-*` were made (31 December 2026), from the two real photos of the Volvo XC90
(`public/img/realisations/volvo-xc90-phares-avant|apres.webp`). Only needed to make them again.
Python 3 with `opencv-python`, `numpy` and `Pillow`; run from this folder, in this order:

1. `python3 contour.py`: the outline of the lens in each photo (`contour-avant.npy`, `contour-apres.npy`, kept here);
2. `python3 paire.py`: the « before » photo laid on the « after » one (`avant-tel.png`, `avant-pc.png`). One change of
   perspective for the whole photo, then the border of the plastic only: nothing is redrawn;
3. `python3 images.py photos`: the two photos in the two crops (phones, wide screens);
4. `python3 images.py road`: the wet road, which is drawn (`route.py`), and its light;
5. `python3 peinture2.py`: the worn road paint of the title (`paint*.webp`; `phares-peinture.webp` is the third one).

`zoom.py`, `recale*.py`, `homog.py` and `corrige_lib.py` are read by the others.
