"""
The two places of the window tint scene (src/templates/scenes/teinte.js), from renders to web files:

    python3 scripts/teinte-fonds.py <folder of the renders>   ->  public/img/scenes/teinte-{salle,rue}-{p,g}.{avif,webp}
                                                                  public/img/scenes/teinte-lunette-{p,g}.webp
                                                                  public/img/scenes/teinte-filet.webp

  salle   the workshop by day, its hexagon ceiling, nobody in it (scripts/teinte-salle.py)
  rue     a village street at night through a rear window, reversing lights on (scripts/teinte-rue.py)
  lunette the film for that window: its exact opening, head rests taken out (the same recipe, « masque=1 »)
  -p      phones, upright (780 x 1120); -g wide screens (1920 x 1200)

Both are computed pictures of made-up places, said so on the page (« Simulation »). What is added here is
what a lens does: light spreads a little around the lamps. The net is the ceiling, lit, behind the six glasses.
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


def net(w=192, h=336, tube=13.5, joint=7.0, fade=40):
    """the ceiling behind the six glasses: one cell per glass, repeated sideways without a seam. The tubes
    are held at the corners; above and below, the light fades into the black of the page (#050506)"""
    s = 3
    y, x = np.mgrid[0 : h * s, 0 : w * s].astype(np.float32) / s
    x, y = x + 0.5 / s - w / 2, y + 0.5 / s - h / 2
    r = w / np.sqrt(3)
    a = np.radians(np.arange(6) * 60)  # a corner at the top, tubes between two glasses
    p = np.stack([np.sin(a), -np.cos(a)], -1) * r
    up = np.array([0, r])
    light = np.zeros_like(x)
    core = np.zeros_like(x)
    for u, v in [(p[i], p[(i + 1) % 6]) for i in range(5)] + [(p[5], p[0]), (p[0], p[0] - up), (p[3], p[3] + up)]:
        for k in range(-2, 3):  # the neighbours light this cell too
            d = (v - u) / np.linalg.norm(v - u)
            q = u + d * joint + [k * w, 0]
            t = np.clip((x - q[0]) * d[0] + (y - q[1]) * d[1], 0, np.linalg.norm(v - u) - 2 * joint)
            e = np.hypot(x - q[0] - d[0] * t, y - q[1] - d[1] * t)
            core = np.maximum(core, 1 - np.clip((e - tube / 2) * s / 2.4 + 0.5, 0, 1))
            e = np.maximum(e - tube / 2, 0)
            light += 0.37 * np.exp(-e / 7.5) + 0.05 * np.exp(-e / 30)
    i = light[..., None] * np.array([0.60, 0.62, 0.95])
    i = i * (1 - core[..., None]) + core[..., None]
    k = np.clip((h / 2 - np.abs(y)) / fade, 0, 1)
    i *= (k * k * (3 - 2 * k))[..., None]
    c = cv2.resize(srgb(i).astype(np.float32), (w, h), interpolation=cv2.INTER_AREA)
    page = np.array([5, 5, 6]) / 255
    im = Image.fromarray(((c + page * (1 - c)) * 255 + 0.5).astype(np.uint8))
    im.save(OUT / 'teinte-filet.webp', quality=72, method=6)
    print('teinte-filet', im.size, (OUT / 'teinte-filet.webp').stat().st_size)


def glass(f, name):
    """what is seen through the rear window (white in the mask), as a black film to lay over it"""
    m = cv2.imread(str(f), cv2.IMREAD_UNCHANGED)[..., 0].astype(np.float32) / 65535
    y, x = np.where(m > 0.5)
    m = m[y.min() : y.max() + 1, x.min() : x.max() + 1]
    m = cv2.resize(m, None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA)  # nothing but an outline
    im = Image.new('RGBA', m.shape[::-1])
    im.putalpha(Image.fromarray((m * 255 + 0.5).astype(np.uint8)))
    im.save(OUT / f'{name}.webp', quality=60, alpha_quality=90, method=6)
    print(name, im.size, 'at', (x.min(), y.min()), (OUT / f'{name}.webp').stat().st_size)


if __name__ == '__main__':
    src = pathlib.Path(sys.argv[1])
    for a in sys.argv[2:]:
        if a.startswith('--out='):
            OUT = pathlib.Path(a[6:])
    net()
    for tag, scale in (('p', 1.0), ('g', 1.35)):
        f = src / f'jour-{tag}.png'
        if f.exists():
            save(bloom(read(f), scale, 0.55, [(3, 0.10), (12, 0.10), (46, 0.13)]) * 1.04, f'teinte-salle-{tag}', 50, 62)
        f = src / f'rue-{tag}.png'
        if f.exists():
            glass(src / f'masque-{tag}.png', f'teinte-lunette-{tag}')
            save(bloom(read(f) * 1.18, scale, 0.42, [(2.4, 0.16), (11, 0.13), (48, 0.13)]), f'teinte-rue-{tag}', 54, 70)
