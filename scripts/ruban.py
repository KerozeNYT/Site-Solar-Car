"""
The golden masking tape that carries the names and prices of the drawn scenes
(src/styles/scenes/commun.css, .tape). It is drawn here once: crepe paper, torn at both ends.

    python3 scripts/ruban.py        ->  public/img/scenes/ruban.webp

One picture, cut in three by `border-image`: a torn end, a middle that repeats without a seam, the
other end. Needs numpy and Pillow, only to draw the tape again.
"""
import numpy as np
from PIL import Image

W, H, END = 1120, 112, 56  # twice the size on screen; END: a torn end
rng = np.random.default_rng(37)
mid = W - 2 * END


def ring(n, sigma):
    """a line of n values, smooth over sigma, whose end meets its beginning"""
    f = np.fft.rfft(rng.standard_normal(n))
    k = np.fft.rfftfreq(n) * n
    v = np.fft.irfft(f * np.exp(-0.5 * (k * sigma * 2 * np.pi / n) ** 2), n)
    return v / v.std()


def field(n, h, sx, sy):
    """the same over a surface: smooth over sx (joined ends) and sy"""
    f = np.fft.rfft2(rng.standard_normal((h * 2, n)))
    kx = np.fft.rfftfreq(n)[None, :]
    ky = np.fft.fftfreq(h * 2)[:, None]
    v = np.fft.irfft2(f * np.exp(-2 * np.pi**2 * ((kx * sx) ** 2 + (ky * sy) ** 2)), (h * 2, n))
    return (v / v.std())[:h]


# crepe: short folds across the tape, never from one edge to the other
fold = 0.62 * field(mid, H, 1.5, 9) + 0.5 * field(mid, H, 3.2, 20) + 0.34 * field(mid, H, 0.8, 3)
# the light comes from above: a fold is lit on its left side, dark on its right side
lit = np.roll(fold, 1, 1) - np.roll(fold, -1, 1)
cloud = field(mid, H, 60, 40)
tone = 1 + 0.028 * lit + 0.014 * fold + 0.012 * cloud
tone = np.concatenate([tone[:, -END:], tone, tone[:, :END]], 1)

y = (np.arange(H) + 0.5) / H
# the tape is a little rounded where it lies on the panel: lighter at the top edge, darker at the bottom
round_ = 1 + 0.055 * np.exp(-((y - 0.05) / 0.06) ** 2) - 0.12 * np.exp(-((y - 1.0) / 0.055) ** 2) + 0.02 * (0.5 - y)
gold = np.array([226, 182, 92], float)  # between --accent (#e3c27a) and the gold of the buttons
rgb = gold[None, None] * (tone * round_[:, None])[..., None]
rgb += rng.normal(0, 1.6, (H, W))[..., None]

# torn ends: a slow wander, a few teeth, and paper fibres lighter along the tear
x = np.arange(W)
alpha = np.ones((H, W))
for side in (0, 1):
    edge = 10 + 5.5 * ring(H * 2, 13)[:H] + 2.1 * ring(H * 2, 3.2)[:H] + 0.9 * ring(H * 2, 1)[:H]
    edge = np.clip(edge, 1.5, END - 14)
    d = (x[None, :] if side == 0 else (W - 1 - x)[None, :]) - edge[:, None]
    alpha *= np.clip(d + 0.5, 0, 1)
    pale = np.exp(-np.clip(d, 0, None) / 2.6) * (d > -1)
    rgb += (np.array([255, 240, 205])[None, None] - rgb) * (0.55 * pale)[..., None]

out = np.dstack([np.clip(rgb, 0, 255), alpha * 255]).astype(np.uint8)
Image.fromarray(out, 'RGBA').save('public/img/scenes/ruban.webp', quality=62, alpha_quality=80, method=6)
