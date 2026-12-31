"""
The real skies of the starlight page (src/js/scenes/ciel.js), read from the photos of the workshop.

    python3 scripts/etoiles.py [--view DIR]    ->  public/img/scenes/ciel-<sky>.json          the stars
                                                   public/img/scenes/ciel-<sky>-vignette.webp a piece of the photo

Each star of the photo is found where it is: its place, its size, its colour. The photos themselves are
not touched, and no picture without its stars is ever made: the page lays a dark veil over the photo, with
a dot on each star, and the hand opens it.

Needs numpy, Pillow and OpenCV, only to read the photos again. `--view DIR` draws what was found.
"""
import json
import os
import sys

import cv2
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PHOTOS = os.path.join(ROOT, 'public', 'img', 'realisations')
OUT = os.path.join(ROOT, 'public', 'img', 'scenes')
VIEW = sys.argv[sys.argv.index('--view') + 1] if '--view' in sys.argv else None

# roof: the starred cloth, in dots of the photo. hide: the lamp of the roof, not a star. least: the light of
# the faintest star. veil: how dark it is on the roof and on the seats (the BMW's cloth is blue because it is
# lit), the part of the height where one becomes the other, and how many times the page doubles the light of
# the cloth to average it (almost black: 2). thumb: x, y, width.
SKIES = {
    'multicolore': dict(
        photo='audi-s1-ciel-etoile', veil=(0.74, 0.66, 0.5, 0.66, 2), thumb=(430, 440, 220), least=42,
        roof=[(0, 0), (716, 0), (728, 42), (760, 95), (832, 116), (868, 134), (893, 190), (918, 225), (940, 285), (968, 345), (1000, 430), (1024, 505), (1024, 803), (1012, 799), (1004, 795), (995, 790), (984, 786), (964, 785), (944, 787), (924, 791), (904, 795), (884, 800), (864, 806), (844, 813), (822, 823), (804, 833), (788, 843), (770, 862), (756, 882), (748, 902), (743, 921), (741, 945), (740, 954), (700, 962), (640, 968), (560, 975), (480, 975), (425, 935), (380, 905), (330, 860), (270, 835), (205, 795), (155, 760), (100, 728), (50, 690), (0, 650)],
        hide=[[(584, 754), (600, 747), (613, 741), (640, 742), (655, 737), (668, 746), (677, 748), (690, 732), (701, 746), (680, 753), (650, 762), (626, 763), (606, 761), (597, 769), (586, 760)]],
    ),
    'violet': dict(
        photo='audi-s1-ciel-etoile-violet', veil=(0.76, 0.7, 0.5, 0.66, 2), thumb=(300, 230, 220), least=48,
        roof=[(0, 0), (738, 0), (750, 50), (790, 108), (860, 128), (900, 200), (935, 270), (975, 340), (1012, 405), (1024, 440), (1024, 806), (1018, 802), (1010, 795), (1000, 790), (984, 787), (964, 787), (944, 788), (924, 791), (904, 795), (884, 799), (864, 805), (844, 813), (824, 822), (804, 833), (792, 841), (782, 850), (772, 861), (765, 871), (759, 881), (754, 890), (750, 900), (747, 910), (746, 924), (746, 942), (700, 945), (640, 950), (560, 950), (500, 948), (445, 936), (380, 893), (320, 846), (262, 800), (190, 766), (120, 730), (60, 698), (0, 660)],
        hide=[[(566, 752), (580, 742), (592, 738), (606, 744), (625, 738), (650, 727), (664, 725), (678, 734), (690, 719), (701, 728), (680, 741), (650, 748), (630, 752), (607, 756), (590, 754), (578, 760)]],
    ),
    'bleu': dict(
        photo='bmw-serie-2-ciel-etoile-habitacle', veil=(0.84, 0.66, 0.35, 0.45, 0), thumb=(440, 236, 240), least=34,
        roof=[(425, 0), (575, 0), (800, 62), (1010, 128), (1155, 185), (1195, 235), (1222, 300), (1220, 326), (1236, 352), (1240, 372), (1246, 392), (1240, 440), (1236, 457), (1215, 455), (1190, 462), (1160, 477), (1143, 486), (1132, 461), (1122, 439), (1112, 417), (1100, 399), (1085, 377), (1072, 364), (1060, 351), (1050, 344), (1030, 333), (1022, 324), (1010, 317), (990, 317), (970, 324), (962, 324), (950, 329), (930, 342), (910, 356), (895, 369), (880, 384), (871, 408), (868, 440), (858, 455), (854, 480), (851, 510), (850, 540), (852, 570), (857, 589), (871, 604), (890, 617), (912, 624), (930, 622), (972, 632), (935, 647), (905, 657), (880, 669), (858, 682), (850, 690), (780, 668), (700, 648), (640, 642), (600, 634), (560, 600), (480, 590), (400, 565), (250, 556), (240, 500), (290, 420), (352, 335), (353, 280), (338, 278), (340, 255), (365, 130), (405, 40)],
        hide=[[(396, 40), (464, 48), (457, 84), (394, 88)]],
    ),
}
CODE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
TINTS = 8


def disc(n):
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))


for name, sky in SKIES.items():
    im = cv2.imread(os.path.join(PHOTOS, sky['photo'] + '-1280.webp'))
    h, w = im.shape[:2]
    f = im.astype(np.float32)
    roof = np.zeros((h, w), np.uint8)
    cv2.fillPoly(roof, [np.array(sky['roof'], np.int32)], 255)
    lit = roof.copy()
    lamp = np.zeros((h, w), np.uint8)
    for poly in sky['hide']:
        cv2.fillPoly(lamp, [np.array(poly, np.int32)], 255)
    lit[lamp > 0] = 0

    # a star: a peak well above the cloth around it
    cloth = np.dstack([cv2.medianBlur(im[..., c], 41) for c in range(3)]).astype(np.float32)
    over = np.clip(f - cloth, 0, None)
    top = over.max(2)
    peaks = cv2.GaussianBlur(top, (0, 0), 0.7)
    ys, xs = np.nonzero((peaks >= cv2.dilate(peaks, disc(5)) - 1e-4) & (lit > 0) & (peaks > sky['least']))
    order = np.argsort(-peaks[ys, xs])
    stars = []
    taken = np.zeros((h, w), bool)
    yy, xx = np.mgrid[-34:35, -34:35]
    rr = np.hypot(xx, yy)
    pad = cv2.copyMakeBorder(over, 34, 34, 34, 34, cv2.BORDER_CONSTANT)
    raw = cv2.copyMakeBorder(f, 34, 34, 34, 34, cv2.BORDER_CONSTANT)
    for i in order:
        x, y = int(xs[i]), int(ys[i])
        if taken[y, x]:
            continue
        cv2.circle(t := np.zeros((h, w), np.uint8), (x, y), 2, 1, -1)
        taken |= t > 0
        win = pad[y : y + 69, x : x + 69]
        full = raw[y : y + 69, x : x + 69].max(2)
        # its size: where its light falls under a tenth, whatever its neighbours do (median of each ring)
        ring = [np.median(win.max(2)[(rr >= r - 0.5) & (rr < r + 0.5)]) for r in range(30)]
        lim = max(7.0, 0.1 * ring[0])
        size = next((r for r in range(1, 30) if ring[r] < lim), 30)
        # the edge of a seat is bright along a line, a star is alone in its circle
        round_ = win.max(2)[(rr >= size + 1) & (rr < size + 4)]
        if np.quantile(round_, 0.78) > 0.3 * ring[0] or size > 26:
            continue
        # its colour: around the core, which is always white in a photo
        near = (rr <= size) & (full < 236) & (win.max(2) > 12)
        c = (win[near] * win.max(2)[near][:, None]).sum(0) if near.sum() > 2 else win[34, 34]
        # its place, finer than a dot
        core = np.where(rr <= max(1.6, size * 0.6), win.max(2), 0)
        fx, fy = (core * xx).sum() / core.sum(), (core * yy).sum() / core.sum()
        stars.append((x + fx, y + fy, size, *(c / max(c.max(), 1e-6))[::-1], float(ring[0])))
    S = np.array(stars)

    # few colours, the ones of this sky
    crit = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 60, 1e-4)
    cv2.setRNGSeed(37)
    _, lab, tints = cv2.kmeans(S[:, 3:6].astype(np.float32), TINTS, None, crit, 6, cv2.KMEANS_PP_CENTERS)
    lab = lab.ravel()

    # an order in which the first ones, however many, are spread over the whole roof: where the roof goes
    # away the stars are closer to each other, so distances are counted in local gaps
    P = S[:, :2]
    D = np.hypot(P[:, None, 0] - P[None, :, 0], P[:, None, 1] - P[None, :, 1])
    near = np.sort(D, 1)[:, 1:9].mean(1)
    gap = np.array([np.average(near, weights=np.exp(-((D[i] / 90) ** 2))) for i in range(len(P))])
    G = D / ((gap[:, None] + gap[None, :]) / 2)
    seq = [int(np.argmin(np.hypot(P[:, 0] - w * 0.5, P[:, 1] - h * 0.25)))]
    far = G[seq[0]].copy()
    for _ in range(len(P) - 1):
        far[seq[-1]] = -1
        seq.append(int(np.argmax(far)))
        far = np.minimum(far, np.where(far < 0, -1, G[seq[-1]]))
    S, lab = S[seq], lab[seq]

    # x and y in parts of the width (4096), then size (8 steps) and colour in one letter
    def place(x, y):
        return ''.join(CODE[v >> 6] + CODE[v & 63] for v in (min(4095, round(x / w * 4096)), min(4095, round(y / w * 4096))))

    text = ''
    for (x, y, size, *_), t in zip(S, lab):
        text += place(x, y) + CODE[min(7, int(np.searchsorted([2.5, 3.5, 4.5, 6.5, 8.5, 11.5, 16.5], size))) * 8 + int(t)]
    hexa = ['%02x%02x%02x' % tuple(int(round(v * 255)) for v in np.clip(t, 0, 1)) for t in tints]
    json.dump({'t': hexa, 'v': sky['veil'], 'r': ''.join(place(*p) for p in sky['roof']), 's': text}, open(os.path.join(OUT, f'ciel-{name}.json'), 'w'), separators=(',', ':'))

    x, y, n = sky['thumb']
    Image.fromarray(im[y : y + n * 4 // 5, x : x + n, ::-1]).resize((180, 144), Image.LANCZOS).save(os.path.join(OUT, f'ciel-{name}-vignette.webp'), quality=66, method=6)

    print(name, len(S), 'étoiles', 'tailles', np.bincount([CODE.index(text[i * 5 + 4]) // 8 for i in range(len(S))]).tolist(), hexa)
    if VIEW:
        v = im.copy()
        for x, y, size, *c in S:
            cv2.circle(v, (round(x), round(y)), int(size) + 2, (0, 255, 0), 1, cv2.LINE_AA)
        cv2.polylines(v, [np.array(sky['roof'], np.int32)], True, (0, 120, 255), 1)
        cv2.imwrite(os.path.join(VIEW, f'vu-{name}.png'), v)
