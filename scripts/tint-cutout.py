"""
The window tint simulator's cars cut out of their studio background (26-28 November 2026): each
picture of assets-src/vitres/ becomes assets-src/vitres-detoure/<same name>.webp, the car alone on
a transparent background, with a soft shadow under it so that it stands on the page instead of
floating. scripts/tint-photos.mjs then makes the web files from these cut-out pictures.

    pip install "rembg[cpu]"          (once; the BiRefNet model, about 1 GB, downloads on first use)
    python3 scripts/tint-cutout.py    (all pictures; or name some: berline-34-arriere tesla-34-complet)
    node scripts/tint-photos.mjs

BiRefNet keeps the car whole (windows, mirrors, aerial) where lighter models kept bits of the
background crest; whatever is not connected to the car is dropped all the same.
"""
import subprocess
import sys
import time
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from rembg import new_session, remove
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'assets-src' / 'vitres'
OUT = ROOT / 'assets-src' / 'vitres-detoure'
OUT.mkdir(exist_ok=True)


def only_the_car(alpha):
    """the largest opaque shape (the car) and what touches it; stray specks dropped"""
    solid = alpha > 128
    labels, n = ndimage.label(solid)
    if n <= 1:
        return alpha
    sizes = ndimage.sum(solid, labels, range(1, n + 1))
    keep = labels == (int(np.argmax(sizes)) + 1)
    # the soft edge around the car stays (anti-aliasing): a few pixels around the kept shape
    near = ndimage.binary_dilation(keep, iterations=6)
    return np.where(near, alpha, 0).astype('uint8')


def shadow(alpha, size):
    """a soft shadow on the ground, under the car: a wide flat ellipse and a darker contact one"""
    w, h = size
    ys, xs = np.where(alpha > 128)
    x0, x1, y1 = xs.min(), xs.max(), ys.max()
    y0 = ys.min()
    cx, span, depth = (x0 + x1) / 2, (x1 - x0) * 0.98, max(14, (y1 - y0) * 0.07)
    wide = Image.new('L', (w, h), 0)
    ImageDraw.Draw(wide).ellipse([cx - span / 2, y1 - depth * 0.7, cx + span / 2, y1 + depth * 0.5], fill=170)
    wide = wide.filter(ImageFilter.GaussianBlur(18))
    contact = Image.new('L', (w, h), 0)
    ImageDraw.Draw(contact).ellipse([cx - span * 0.42, y1 - depth * 0.35, cx + span * 0.42, y1 + depth * 0.15], fill=200)
    contact = contact.filter(ImageFilter.GaussianBlur(8))
    return np.maximum(np.array(wide), np.array(contact)).astype('uint8')


def main():
    names = sys.argv[1:]
    files = sorted(p for p in SRC.iterdir() if p.suffix.lower() in ('.png', '.jpg', '.jpeg', '.webp') and (not names or p.stem in names))
    # (all of them: the ones already cut out are kept; name a picture to cut it out again)
    if not names:
        files = [p for p in files if not (OUT / f'{p.stem}.webp').exists()]
    # one picture takes about 9 GB at its peak and the memory is not given back between two:
    # several pictures, each in a process of its own
    if len(files) > 1:
        for i, src in enumerate(files, 1):
            t = time.time()
            subprocess.run([sys.executable, __file__, src.stem], check=True, stdout=subprocess.DEVNULL)
            print(f'{i}/{len(files)} {src.stem} {time.time() - t:.0f} s', flush=True)
        return
    session = new_session('birefnet-general')
    for i, src in enumerate(files, 1):
        t = time.time()
        picture = Image.open(src).convert('RGB')
        cut = remove(picture, session=session).convert('RGBA')
        rgba = np.array(cut)
        rgba[:, :, 3] = only_the_car(rgba[:, :, 3])
        car = Image.fromarray(rgba, 'RGBA')
        ground = Image.new('RGBA', car.size, (0, 0, 0, 0))
        ground.putalpha(Image.fromarray(shadow(rgba[:, :, 3], car.size)))
        out = Image.alpha_composite(ground, car)
        out.save(OUT / f'{src.stem}.webp', 'WEBP', quality=92, alpha_quality=100, method=6)
        print(f'{i}/{len(files)} {src.stem} {time.time() - t:.0f} s', flush=True)


if __name__ == '__main__':
    main()
