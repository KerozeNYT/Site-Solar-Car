"""
The two places of the window tint scene (src/templates/scenes/teinte.js), from renders to web files:

    python3 scripts/teinte-fonds.py <folder of the renders>   ->  public/img/scenes/teinte-{salle,rue}-{p,g}.{avif,webp}
                                                                  public/img/scenes/teinte-hexagone.webp

  salle   the workshop by day, its hexagon ceiling, nobody in it (scripts/teinte-salle.py)
  rue     a village street at night through a rear window, reversing lights on (scripts/teinte-rue.py)
  -p      phones, upright (780 x 1120); -g wide screens (1920 x 1200)

Both are computed pictures of made-up places, said so on the page (« Simulation »). What is added here is
what a lens does: light spreads a little around the lamps. The hexagon is the one behind the six glasses.
Needs numpy, opencv and Pillow 11 or later, only to make the pictures again.
"""
import pathlib
import sys

import cv2
import numpy as np
from PIL import Image

OUT = pathlib.Path(__file__).resolve().parent.parent / 'public/img/scenes'


def lin(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)


def blur(i, s):
    return cv2.GaussianBlur(i.astype(np.float32), (0, 0), float(s), borderType=cv2.BORDER_REPLICATE)


def bloom(i, scale, over, layers):
    """light above `over` spreads: `layers` = (radius for a 780 px picture, strength)"""
    y = i @ np.array([0.2126, 0.7152, 0.0722])
    lamp = i * np.clip((y - over) / (1 - over), 0, 1)[..., None]
    out = i.copy()
    for radius, k in layers:
        out += blur(lamp, radius * scale) * k
    return out


def save(i, name, q, webp):
    grain = np.random.default_rng(37).normal(0, 0.0032, i.shape[:2])[..., None]  # dark gradients without steps
    im = Image.fromarray((np.clip(srgb(i) + grain, 0, 1) * 255 + 0.5).astype(np.uint8))
    im.save(OUT / f'{name}.avif', quality=q, speed=2, subsampling='4:2:0')
    im.save(OUT / f'{name}.webp', quality=webp, method=6)
    print(name, im.size, (OUT / f'{name}.avif').stat().st_size, (OUT / f'{name}.webp').stat().st_size, flush=True)
    return im


def read(f):
    return lin(cv2.imread(str(f), cv2.IMREAD_UNCHANGED)[..., 2::-1].astype(np.float32) / 65535)


def hexagon(w=192, h=204, r=62.0, tube=5.2):
    """one hexagon of the ceiling, lit: six tubes held at the corners, their light on the black behind"""
    s = 4
    y, x = np.mgrid[0 : h * s, 0 : w * s].astype(np.float32) / s
    x, y = x - w / 2 + 0.5, y - h / 2 + 0.5
    light = np.zeros((h * s, w * s), np.float32)
    core = np.zeros_like(light)
    a = np.radians(np.arange(6) * 60)  # a corner on each side, as above the cars
    p = np.stack([np.cos(a), np.sin(a)], -1) * r
    for i in range(6):
        u, v = p[i], p[(i + 1) % 6]
        d = (v - u) / np.linalg.norm(v - u)
        u, v = u + d * 5.5, v - d * 5.5  # the joint: a short dark gap
        t = np.clip(((x - u[0]) * d[0] + (y - u[1]) * d[1]), 0, np.linalg.norm(v - u))
        e = np.hypot(x - u[0] - d[0] * t, y - u[1] - d[1] * t)
        core = np.maximum(core, 1 - np.clip((e - tube / 2) * s / 2 + 0.5, 0, 1))
        light += 0.30 * np.exp(-e / 6.5) + 0.13 * np.exp(-e / 22)
    knots = sum(np.exp(-(((x - q[0]) ** 2 + (y - q[1]) ** 2) / 11.0)) for q in p)
    i = light[..., None] * np.array([0.52, 0.55, 0.86]) + knots[..., None] * np.array([0.05, 0.05, 0.07])
    i += np.array([0.012, 0.011, 0.022])
    i = i * (1 - core[..., None]) + core[..., None] * np.array([1.0, 1.0, 1.0])
    i = cv2.resize(i.astype(np.float32), (w, h), interpolation=cv2.INTER_AREA)
    im = Image.fromarray((srgb(i) * 255 + 0.5).astype(np.uint8))
    im.save(OUT / 'teinte-hexagone.webp', quality=78, method=6)
    print('teinte-hexagone', im.size, (OUT / 'teinte-hexagone.webp').stat().st_size)


if __name__ == '__main__':
    src = pathlib.Path(sys.argv[1])
    for a in sys.argv[2:]:
        if a.startswith('--out='):
            OUT = pathlib.Path(a[6:])
    hexagon()
    for tag, scale in (('p', 1.0), ('g', 1.35)):
        f = src / f'jour-{tag}.png'
        if f.exists():
            save(bloom(read(f), scale, 0.55, [(3, 0.10), (12, 0.10), (46, 0.13)]) * 1.04, f'teinte-salle-{tag}', 50, 62)
        f = src / f'rue-{tag}.png'
        if f.exists():
            save(bloom(read(f) * 1.18, scale, 0.42, [(2.4, 0.16), (11, 0.13), (48, 0.13)]), f'teinte-rue-{tag}', 54, 70)
