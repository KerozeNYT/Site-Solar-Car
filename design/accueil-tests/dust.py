# « Avant » pictures for the wipe test page: the film's final frame (the clean car) with a veil of
# dust on the car (dull, beige, heavier low, a few drip streaks), headlights off and hazy, the
# room a little flat. An illustration made from a render, not a customer's car.
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
out = sys.argv[1]
rng = np.random.default_rng(37)

def noise(h, w, sigma):
    n = gaussian_filter(rng.standard_normal((h, w)), sigma)
    return (n - n.min()) / (n.max() - n.min())

def make(name, src, W, heads, sizes):
    im = Image.open(src).convert('RGB')
    H = round(W * im.size[1] / im.size[0])
    a = np.asarray(im.resize((W, H), Image.LANCZOS), dtype=np.float32) / 255
    m = np.asarray(Image.open(f'{out}/mask-{name}.png').convert('L').resize((W, H), Image.BICUBIC), dtype=np.float32) / 255
    m = gaussian_filter(np.clip((m - 0.35) / 0.4, 0, 1), W / 700)
    ys = np.where(m.max(axis=1) > 0.5)[0]
    top, bot = ys.min(), ys.max()
    yy = np.clip((np.arange(H)[:, None] - top) / (bot - top), 0, 1) * np.ones((1, W))
    lum = a @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)

    # ---- the car: its reflections dulled, then the dust
    soft = gaussian_filter(a, (W / 500, W / 500, 0))
    car = soft * 0.3 + a * 0.7
    car = (car - 0.5) * 0.8 + 0.49             # flatter: softer blacks, no sharp highlights
    car = np.minimum(car, 0.86)
    d = 0.26 + 0.18 * noise(H, W, W / 28) + 0.08 * noise(H, W, W / 160) + 0.05 * (rng.random((H, W)) - 0.5)
    d += 0.22 * yy ** 1.4                        # dirtier low on the car
    # a few streaks where water ran down (cleaner lines), soft
    streaks = gaussian_filter((rng.random((1, W)) > 0.985).astype(np.float32) * np.ones((H, 1)), (H / 14, W / 900))
    streaks = streaks / (streaks.max() or 1) * noise(H, W, W / 40)
    d -= 0.22 * streaks
    # dark parts (wheels, carbon, glass) take the dust as a grey veil, lighter
    d = np.clip(d, 0.14, 0.7) * (0.5 + 0.5 * np.clip(lum * 1.6, 0, 1))
    tone = np.array([0.64, 0.59, 0.50], dtype=np.float32) * (0.92 + 0.16 * noise(H, W, W / 12))[..., None]
    dusty = car * (1 - d[..., None]) + tone * d[..., None]
    # mud specks low on the body
    specks = gaussian_filter((rng.random((H, W)) > 0.9988).astype(np.float32), W / 2200)
    specks = np.clip(specks / (specks.max() or 1) * 1.6, 0, 1) * np.clip((yy - 0.6) / 0.3, 0, 1)
    dusty = dusty * (1 - 0.4 * specks[..., None]) + np.array([0.36, 0.31, 0.25], dtype=np.float32) * 0.4 * specks[..., None]

    # ---- the room: a little flat and grey (the wipe also wakes it up)
    grey = lum[..., None]
    room = (a * 0.72 + grey * 0.28 - 0.5) * 0.86 + 0.5 + 0.012

    b = room * (1 - m[..., None]) + dusty * m[..., None]

    # ---- headlights off: their glow taken down, the lens hazy and yellowed
    Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
    for (hx, hy, r) in heads:
        cx, cy, R = hx * W, hy * H, r * W
        dist = np.sqrt((X - cx) ** 2 + ((Y - cy) * 1.25) ** 2)
        glow = np.clip(1 - dist / (R * 2.6), 0, 1) ** 1.4
        b = b * (1 - 0.5 * glow[..., None])
        lens = np.clip(1 - dist / (R * 0.8), 0, 1) ** 0.6
        haze = np.array([0.60, 0.55, 0.40], dtype=np.float32) * (0.85 + 0.3 * noise(H, W, W / 300))[..., None]
        b = b * (1 - 0.62 * lens[..., None]) + haze * 0.62 * lens[..., None]

    b = np.clip(b + (rng.random((H, W, 1)) - 0.5) * 0.012, 0, 1)
    before = Image.fromarray((b * 255).astype(np.uint8))
    after = Image.fromarray((a * 255).astype(np.uint8))
    for w in sizes:
        h = round(w * H / W)
        after.resize((w, h), Image.LANCZOS).save(f'{out}/apres-{name}-{w}.webp', quality=80, method=6)
        before.resize((w, h), Image.LANCZOS).save(f'{out}/avant-{name}-{w}.webp', quality=74, method=6)
    side = Image.new('RGB', (W * 2 // 2, H // 1))
    prev = Image.new('RGB', (2 * 640, round(640 * H / W)))
    prev.paste(before.resize((640, round(640 * H / W))), (0, 0)); prev.paste(after.resize((640, round(640 * H / W))), (640, 0))
    prev.save(f'{out}/pair-{name}.jpg', quality=88)
    print(name, W, H, 'car rows', top, bot)

# headlights: (x, y, radius) as fractions of the width / height (radius: of the width)
make('wide', 'assets-src/film/final-corrige.jpg', 2560, [(0.568, 0.462, 0.040), (0.762, 0.432, 0.024)], [1920, 1280])
make('tall', out + '/final-tall.png', 1080, [(0.572, 0.488, 0.050), (0.866, 0.478, 0.030)], [1080, 720])
