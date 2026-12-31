"""
The ten cars of the window tint scene (src/templates/scenes/teinte.js), made from the simulator's own
illustrations (assets-src/vitres-detoure/): never a customer's car, never a photo of a real job.

    python3 scripts/teinte-voitures.py [shape ...]   ->  public/img/scenes/teinte-<shape>*.webp

For each shape, pictures that lie exactly on top of one another:
  teinte-<shape>          the car: clear windows one can see through, no maker's badge, a SOLAR CAR 37
                          plate, its shadow and its reflection on the lacquered floor;
  teinte-<shape>-film     the rear windows alone, black: the film. Its opacity on the page is the shade;
  teinte-<shape>-avant    the two front side windows under the only film the law accepts there, almost clear:
                          a golden edge and two glints say where it lies (« Votre prix »);
  teinte-<shape>-reflet   the hexagon ceiling mirrored in every window, above the film;
  teinte-<shape>-feux     the rear and reversing lights, once the workshop is dark.
Each exists twice: -p (phones, 1132 px wide) and -g (1536 px); the lights once, small.
Needs numpy, opencv and Pillow 11 or later, only to make the pictures again.
"""
import pathlib
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'assets-src/vitres-detoure'
OUT = ROOT / 'public/img/scenes'
W, H = 1536, 1024

# plate: its four corners (top left, top right, bottom right, bottom left); badges: boxes to erase; along:
# the same across a chrome bar or a fold (its slope last);
# caps: wheel centres whose emblem goes; lamps: the two reversing lamps; ground: bottom of the front left, rear left and rear right tyres
CARS = {
    'petite-citadine': dict(lamps=[(1075, 512), (1400, 500)], plate=[(1205, 502.5), (1330, 491.5), (1346, 539), (1224, 550)], badges=[(1217, 399, 1256, 441)], along=[(1250, 452, 1314, 488, -0.052)], caps=[(217, 703, 17), (924, 751, 21)], ground=[(212, 826), (936, 890), (1382, 808)]),
    'citadine': dict(lamps=[(1120, 520), (1412, 510)], plate=[(1229.5, 513.75), (1357, 509.5), (1364.5, 552), (1237, 560.5)], badges=[(1271, 457, 1332, 490), (1174, 545, 1212, 571)], caps=[(211, 684, 10), (903, 722, 12)], ground=[(222, 797), (905, 846), (1330, 800)]),
    'berline': dict(lamps=[(1155, 530), (1430, 532)], plate=[(1269, 532.5), (1381, 528.5), (1385, 569), (1276, 577.5)], badges=[(1328, 472, 1354, 514)], caps=[(199, 679, 10), (889, 716, 11)], ground=[(207, 787), (893, 838), (1335, 800)]),
    'cabriolet': dict(lamps=[(1165, 535), (1437, 525)], plate=[(1280, 530), (1397.5, 526), (1402.5, 574), (1286.5, 582.5)], badges=[(1314, 478, 1378, 516)], caps=[(222, 690, 11), (913, 723, 13)], ground=[(228, 804), (920, 848), (1352, 806)]),
    'coupe': dict(lamps=[(1122, 520), (1390, 518)], plate=[(1229, 524), (1346, 519), (1349, 559), (1237.5, 567)], badges=[(1282, 458, 1310, 502)], caps=[(221, 681, 9), (891, 709, 11)], ground=[(228, 791), (900, 834), (1300, 795)]),
    'break': dict(lamps=[(1130, 515), (1415, 510)], plate=[(1250, 525), (1374, 519), (1378.5, 557.5), (1255, 567.5)], badges=[(1295, 464, 1354, 496)], caps=[(202, 666, 11), (880, 707, 13)], ground=[(210, 787), (890, 843), (1340, 800)]),
    'monospace': dict(lamps=[(1120, 512), (1402, 512)], plate=[(1246.5, 560), (1360, 555), (1364, 593.5), (1252.5, 598.5)], badges=[(1297, 474, 1329, 530)], caps=[(226, 700, 9), (906, 736, 12)], ground=[(236, 803), (915, 853), (1335, 812)]),
    'suv': dict(lamps=[(1150, 505), (1420, 505)], plate=[(1263.5, 520), (1377.5, 516.5), (1381.5, 554), (1271.5, 558.5)], badges=[], along=[(1316, 446, 1358, 502, -0.03)], caps=[(213, 694, 10), (893, 732, 12)], ground=[(222, 806), (900, 857), (1345, 818)]),
    'tesla': dict(lamps=[(1165, 520), (1413, 510)], plate=[(1258, 537), (1376.5, 530), (1384, 577.5), (1267, 586.5)], badges=[(1311, 466, 1339, 503)], caps=[(190, 662, 11), (889, 709, 13)], ground=[(202, 777), (900, 839), (1330, 806)]),
    'utilitaire': dict(lamps=[(1121, 565), (1388, 567)], plate=[(1225, 555), (1326, 552), (1333.5, 592.5), (1231.5, 597)], badges=[(1271, 474, 1305, 526)], caps=[(261, 734, 12), (923, 768, 14)], ground=[(278, 857), (935, 901), (1345, 838)]),
}
# the camera the illustrations were drawn with, as near as their lines tell: pixels per metre at one
# metre, the horizon's row, the car turned 31 degrees away from the picture
F, CX, HORIZON, TURN = 3026.0, 768.0, 480.0, np.radians(31)


def lin(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def blur(i, sx, sy=0):
    return cv2.GaussianBlur(i.astype(np.float32), (0, 0), sx, sigmaY=sy or sx)


def load(car, angle='34'):
    """the car without its golden windows, and the masks of its rear and front windows"""
    im = {w: cv2.imread(str(SRC / f'{car}-{angle}-{w}.webp'), cv2.IMREAD_UNCHANGED).astype(np.float32)[..., [2, 1, 0, 3]] for w in ('arriere', 'avant')}
    gold = {w: blur((i[..., 0] - i[..., 2]) * (i[..., 3] > 200), 1) for w, i in im.items()}
    d = gold['arriere'] - gold['avant']

    def clean(m):
        m = cv2.morphologyEx(m.astype(np.uint8) * 255, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
        m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
        n, lab, st, _ = cv2.connectedComponentsWithStats(m)
        o = np.zeros_like(m)
        for k in range(1, n):
            if st[k, 4] > 500:
                o[lab == k] = 255
        c, _ = cv2.findContours(o, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
        cv2.drawContours(o, c, -1, 255, -1)
        return o

    rear, front = clean(d > 28), clean(d < -28)
    k = blur(cv2.dilate(rear, np.ones((9, 9), np.uint8)), 2)[..., None] / 255
    n = im['arriere'] * (1 - k) + im['avant'] * k
    return n / 255, rear, front


def fill(g, m, grain=0.004):
    """a badge goes: the paint around it flows over its place"""
    ys, xs = np.where(m)
    y0, y1, x0, x1 = ys.min() - 2, ys.max() + 3, xs.min() - 2, xs.max() + 3
    s, mm = g[y0:y1, x0:x1].copy(), m[y0:y1, x0:x1]
    s[mm] = s[~mm].mean(0)
    for _ in range(3000):
        v = (np.roll(s, 1, 0) + np.roll(s, -1, 0) + np.roll(s, 1, 1) + np.roll(s, -1, 1)) / 4
        s[mm] = v[mm]
    g[y0:y1, x0:x1] = s + np.random.default_rng(3).normal(0, grain, s.shape[:2])[..., None] * mm[..., None]


def fill_along(g, x0, y0, x1, y1, slope, grain=0.004):
    """the same where a line of the bodywork runs through (a chrome bar, a fold): from left to right along it"""
    yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
    def side(x):
        band = [cv2.remap(g.astype(np.float32), np.full_like(xx, x + k), yy + slope * (x + k - xx), cv2.INTER_LINEAR) for k in (-2, -1, 0, 1, 2)]
        return np.mean(band, 0)
    t = smooth(0, 1, (xx - x0) / (x1 - 1 - x0))[..., None]
    new = side(x0 - 3) * (1 - t) + side(x1 + 2) * t + np.random.default_rng(5).normal(0, grain, xx.shape)[..., None]
    edge = np.minimum(1, np.minimum(yy - y0, y1 - 1 - yy) / 4)[..., None]
    g[y0:y1, x0:x1] = g[y0:y1, x0:x1] * (1 - edge) + new * edge


def plate_picture():
    """SOLAR CAR 37, as on the plate the workshop puts on the finished cars"""
    w, h = 1040, 220
    p = Image.new('RGBA', (w, h), (9, 9, 11, 255))
    d = ImageDraw.Draw(p)
    d.rounded_rectangle((7, 7, w - 8, h - 8), 16, outline=(150, 140, 118, 255), width=4)
    e = Image.open(ROOT / 'public/img/brand/embleme-256.webp').convert('RGBA')
    k = 168 / e.height
    e = e.resize((round(e.width * k), 168), Image.LANCZOS)
    t = 'SOLAR CAR 37'
    f = ImageFont.truetype(str(FONT), 100)
    f = ImageFont.truetype(str(FONT), int(100 * (w - 330) / f.getlength(t)))
    tw = d.textlength(t, font=f)
    x = (w - (e.width + 26 + tw)) / 2
    p.alpha_composite(e, (round(x), (h - 168) // 2))
    d.text((x + e.width + 26, h / 2 + 2), t, font=f, fill=(243, 240, 234, 255), anchor='lm')
    return np.asarray(p).astype(np.float32) / 255


def put(g, pic, quad):
    """a flat picture laid on four corners"""
    h, w = pic.shape[:2]
    s = 4
    M = cv2.getPerspectiveTransform(np.float32([(0, 0), (w, 0), (w, h), (0, h)]), np.float32([(x * s, y * s) for x, y in quad]))
    x0, y0 = int(min(q[0] for q in quad)) - 4, int(min(q[1] for q in quad)) - 4
    x1, y1 = int(max(q[0] for q in quad)) + 5, int(max(q[1] for q in quad)) + 5
    M = np.float32([[1, 0, -x0 * s], [0, 1, -y0 * s], [0, 0, 1]]) @ M
    small = cv2.resize(pic, None, fx=0.6, fy=0.6, interpolation=cv2.INTER_AREA)
    M = M @ np.float32([[w / small.shape[1], 0, 0], [0, h / small.shape[0], 0], [0, 0, 1]])
    t = cv2.warpPerspective(small, M, ((x1 - x0) * s, (y1 - y0) * s), flags=cv2.INTER_AREA)
    t = cv2.resize(t, (x1 - x0, y1 - y0), interpolation=cv2.INTER_AREA)
    a = t[..., 3:] * 0.94
    g[y0:y1, x0:x1] = g[y0:y1, x0:x1] * (1 - a) + t[..., :3] * a


def hexagons(x, z, width):
    """the LED ceiling of the workshop, seen from below: white hexagons, a violet frame (metres)"""
    R = 0.76
    a, b = z, x
    sx, sy = np.sqrt(3) * R, 3 * R
    p = np.stack([np.mod(a + sx / 2, sx) - sx / 2, np.mod(b + sy / 2, sy) - sy / 2], -1)
    q = np.stack([np.mod(a, sx) - sx / 2, np.mod(b, sy) - sy / 2], -1)
    g = np.abs(np.where((p**2).sum(-1, keepdims=True) < (q**2).sum(-1, keepdims=True), p, q))
    e = 0.8660254 * R - np.maximum(g[..., 0], g[..., 0] * 0.5 + g[..., 1] * 0.8660254)
    box = np.maximum(np.abs(x) - 3.82, np.abs(z) - 2.45)
    inside = 1 - smooth(-width, width, box)
    white = np.exp(-((e / width) ** 2)) * inside
    violet = np.exp(-((box / (width * 1.3)) ** 2))
    return white, violet, inside


def mirrored(rear, front):
    """what the windows mirror: each pane is a slightly bulging plane, the ceiling is above the car"""
    d, r, up = np.array([np.sin(TURN), 0, np.cos(TURN)]), np.array([-np.cos(TURN), 0, np.sin(TURN)]), np.array([0, 1.0, 0])
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    v = d[None, None] + ((xx - CX) / F)[..., None] * r + (-(yy - HORIZON) / F)[..., None] * up
    v /= np.linalg.norm(v, axis=-1, keepdims=True)
    light = np.zeros((H, W, 3), np.float32)
    both = np.maximum(rear, front)
    n, lab, st, ce = cv2.connectedComponentsWithStats((both > 127).astype(np.uint8))
    parts = [k for k in range(1, n) if st[k, 4] > 500]
    tail = max(parts, key=lambda k: ce[k][0])
    wheel = np.array([-1.3, 0.32, -0.8])  # rear left wheel, 7.8 m from the eye
    eye = wheel - 7.8 * (d + (903 - CX) / F * r - (722 - HORIZON) / F * up)
    for k in parts:
        m = lab == k
        x0, y0, w, h = st[k, :4]
        u, t = (xx - (x0 + w / 2)) / max(w, 1), (yy - (y0 + h / 2)) / max(h, 1)
        if k == tail:
            lean = np.radians(42)
            nx, ny, nz = -np.cos(lean) * np.ones_like(u), np.sin(lean) - 0.34 * t, 0.62 * u - 0.36
            at = np.array([-1.75, 1.15, 0.0])
        else:
            lean = np.radians(27)
            nx, ny, nz = -0.05 - 0.34 * (xx - 700) / 700, np.sin(lean) + 0.02 - 0.20 * t, -np.cos(lean) * np.ones_like(u)
            at = np.array([0.0, 1.0, -0.82])
        N = np.stack([nx, ny, nz], -1)
        N /= np.linalg.norm(N, axis=-1, keepdims=True)
        n0 = N[m].mean(0)
        s = ((at - eye) @ n0) / (v @ n0)
        P = eye + v * s[..., None]
        c = (v * N).sum(-1, keepdims=True)
        o = v - 2 * c * N
        s2 = (3.0 - P[..., 1]) / np.maximum(o[..., 1], 0.05)
        X, Z = P[..., 0] + o[..., 0] * s2, P[..., 2] + o[..., 2] * s2
        if k == tail:
            Z = Z - 2.1
        white, violet, inside = hexagons(X, Z, 0.036)
        glow = hexagons(X, Z, 0.16)
        fres = 0.05 + 0.95 * (1 - np.abs(c[..., 0])) ** 5
        white, violet = white * 0.40 + glow[0] * 0.06 + inside * 0.018, violet * 0.42 + glow[1] * 0.10
        L = white[..., None] * np.array([0.93, 0.97, 1.0]) + violet[..., None] * np.array([0.42, 0.16, 1.0])
        light += np.where(m[..., None], L * np.clip(0.55 + fres * 3.2, 0, 1)[..., None], 0)
    edge = blur(cv2.erode((both > 127).astype(np.uint8), np.ones((3, 3), np.uint8)).astype(np.float32), 0.9)
    return blur(light, 0.7) * edge[..., None]


def clear(n, rear, front):
    """the light comes back inside: what the illustration drew behind dark glass can be seen"""
    m = blur(np.maximum(rear, front).astype(np.float32) / 255, 0.8)
    l = lin(n[..., :3])
    e = l**0.86 * 9.0
    e = e / (1 + e * 0.55) * np.array([0.97, 1.0, 1.03])
    # through the car: pale where nothing stands in the way, seats and pillars stay
    y = blur(srgb(e) @ np.array([0.3, 0.59, 0.11]), 1.6)
    see = np.zeros((H, W), np.float32)
    n2, lab, st, _ = cv2.connectedComponentsWithStats((m > 0.5).astype(np.uint8))
    for k in range(1, n2):
        if st[k, 4] < 500:
            continue
        z = lab == k
        a, b = np.percentile(y[z], (22, 72))
        see = np.where(z, 0.24 + 0.56 * smooth(a, max(b, a + 0.02), y), see)
    return l * (1 - m[..., None]) + e * m[..., None], blur(see, 1.0) * m


def lights(n, a, car, spots, line):
    """the same car once the workshop is dark: its red lights, the white of the reversing lamps, what they
    light of the bodywork and of the floor. Black all around: it is laid on a black page"""
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    r = n[..., 0] - np.maximum(n[..., 1], n[..., 2])
    red = smooth(0.10, 0.34, r) * (a > 0.9) * smooth(930, 980, xx)
    l = lin(n[..., :3]) * red[..., None]
    l = np.clip(l / np.percentile(l[..., 0][red > 0.5], 90), 0, 1.5) * np.array([1.0, 0.13, 0.09])
    white = np.zeros((H, W), np.float32)
    field = blur(l[..., 0], 60) * 0.5
    for (x, y), k in zip(spots, (1.0, 0.8)):
        d = (xx - x) ** 2 + ((yy - y) * 1.15) ** 2
        white += k * (np.exp(-d / 2 / 7.0**2) * 1.7 + np.exp(-d / 2 / 19**2) * 0.34 + np.exp(-d / 2 / 60**2) * 0.085 + np.exp(-d / 2 / 150**2) * 0.022)
        field += k * np.exp(-d / 2 / 130**2) * 0.55
    glow = l + blur(l, 4) * 0.55 + blur(l, 14) * 0.5 + blur(l, 44) * 0.42 + white[..., None] * np.array([1.0, 0.965, 0.90])
    out = car * a[..., None] * (0.030 + field)[..., None] + glow * (0.35 + 0.65 * a[..., None])
    # the floor: the lights stretched in the lacquer, a pale pool behind the car
    c = line[None, :]
    up = cv2.remap(glow.astype(np.float32), xx, (2 * c - yy).astype(np.float32), cv2.INTER_LINEAR)
    d = yy - c
    floor = smooth(-10, 26, d) * (1 - blur(a, 3))
    pool = np.exp(-(((xx - 1360) / 190) ** 2 + ((yy - 905) / 42) ** 2) / 2)
    out += (blur(up, 4, 17) * (0.40 * np.exp(-np.maximum(d, 0) / 120))[..., None] + (0.085 * pool)[..., None] * np.array([1.0, 0.96, 0.9])) * floor[..., None]
    edge = smooth(0, 70, yy - 190) * smooth(0, 80, 1010 - yy) * smooth(0, 90, W - 1 - xx) * smooth(0, 90, xx)
    return np.clip(out, 0, 1) * edge[..., None]


def ground(alpha, pts, width=W, height=H):
    """the line where the car meets the floor, column by column"""
    (x0, y0), (x1, y1), (x2, y2) = pts
    x = np.arange(width, dtype=np.float32)
    return np.where(x < x1, y0 + (y1 - y0) * (x - x0) / (x1 - x0), y1 + (y2 - y1) * (x - x1) / (x2 - x1))


def make(car):
    p = CARS[car]
    n, rear, front = load(car)
    g, a = n[..., :3].copy(), n[..., 3].copy()
    # the old shadow (a soft stain below the wheels) goes: only the car stays opaque
    low = smooth(560, 640, np.mgrid[0:H, 0:W][0].astype(np.float32))
    a = a * (1 - low) + smooth(0.72, 0.985, a) * low
    k, lab, st, _ = cv2.connectedComponentsWithStats((a > 0.5).astype(np.uint8))
    a *= cv2.dilate((lab == 1 + np.argmax(st[1:, 4])).astype(np.uint8), np.ones((3, 3), np.uint8))
    for x0, y0, x1, y1 in p['badges']:
        m = np.zeros((H, W), bool)
        m[y0:y1, x0:x1] = True
        fill(g, m)
    for box in p.get('along', []):
        fill_along(g, *box)
    for x, y, r in p['caps']:
        m = np.zeros((H, W), np.uint8)
        cv2.ellipse(m, (x, y), (round(r * 0.92), r), 0, 0, 360, 1, -1)
        fill(g, m > 0, 0.002)
    put(g, PLATE, p['plate'])
    l, see = clear(np.dstack([g, a]), rear, front)
    # the light of the workshop: cool above, darker towards the floor
    yy = np.mgrid[0:H, 0:W][0].astype(np.float32)
    l = l * (1.10 - 0.34 * smooth(520, 860, yy))[..., None] * np.array([0.965, 0.98, 1.05])
    glass = np.clip(a * (1 - see), 0, 1)
    # the floor: shadow under the car, then the car mirrored about the line of its tyres
    c = ground(a, p['ground'])
    d = yy - c[None, :]
    (x0, y0), (x1, y1), (x2, y2) = p['ground']
    s = np.zeros((H, W), np.float32)
    cv2.fillPoly(s, [np.int32([(x0 - 60, y0 - 6), (x1 + 20, y1 - 4), (x2 + 26, y2 - 6), (x2 - 60, y2 - 46), (x0 + 330, y0 - 52)])], 1)
    shade = np.clip(blur(s, 26, 9) * 0.95 + blur(s, 70, 26) * 0.55, 0, 0.97)
    mx = np.tile(np.arange(W, dtype=np.float32), (H, 1))
    my = 2 * c[None, :] - yy
    rl = cv2.remap((l * a[..., None]).astype(np.float32), mx, my.astype(np.float32), cv2.INTER_LINEAR)
    ra = cv2.remap(a.astype(np.float32), mx, my.astype(np.float32), cv2.INTER_LINEAR)
    k = smooth(0, 170, d)[..., None]
    rl = blur(rl, 1.2, 3) * (1 - k) + blur(rl, 7, 22) * k
    ra = blur(ra, 1.2, 3) * (1 - k[..., 0]) + blur(ra, 7, 22) * k[..., 0]
    fade = np.exp(-np.maximum(d, 0) / 92) * (d > -40) * (1 - smooth(900, 1006, yy))
    shade = shade * (1 - smooth(930, 1006, yy))
    under_a = np.clip(1 - (1 - shade) * (1 - 0.86 * ra * fade), 0, 1)
    under = rl * (0.42 * fade)[..., None]  # premultiplied light of the mirrored car
    out_a = glass + (1 - glass) * under_a * (1 - (a > 0.02) * (see > 0.02))
    keep = (glass + (1 - glass) * 0)[..., None]
    out = l * keep + under * (1 - np.clip(a, 0, 1))[..., None]
    out_a = np.where(see > 0.02, glass, a + (1 - a) * under_a)
    rgb = srgb(out / np.maximum(out_a, 1e-4)[..., None])
    film = blur((cv2.erode(rear, np.ones((2, 2), np.uint8)) > 127).astype(np.float32), 0.7)
    front = blur((cv2.erode(front, np.ones((2, 2), np.uint8)) > 127).astype(np.float32), 0.7)
    return dict(base=np.dstack([rgb, out_a]), film=film, avant=front, reflet=mirrored(rear, load(car)[2]), feux=lights(n, a, l, p['lamps'], c))


def clear_film(front):
    """a film one hardly sees: a very light veil, two slanting glints, a thin golden edge"""
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    big = cv2.resize(blur(front, 2.6), None, fx=3, fy=3, interpolation=cv2.INTER_CUBIC)  # a smooth line, drawn three times larger
    d = cv2.distanceTransform((big > 0.5).astype(np.uint8), cv2.DIST_L2, 5) / 3
    inside, body = [cv2.resize(smooth(p, p + 1.2, d), (W, H), interpolation=cv2.INTER_AREA) for p in (4.2, 0.4)]
    edge = np.clip(body - inside, 0, 1)
    k = np.mod(xx + yy * 0.62, 300)
    glint = (smooth(60, 62, k) * (1 - smooth(118, 120, k)) * 0.17 + smooth(140, 142, k) * (1 - smooth(162, 164, k)) * 0.09) * inside
    a = 1 - (1 - 0.10 * inside) * (1 - glint) * (1 - edge)
    rgb = ((glint * (1 - edge))[..., None] + edge[..., None] * np.array([0.95, 0.80, 0.49])) / np.maximum(a, 1e-3)[..., None]
    return np.dstack([rgb, a])


def glowing(light):
    """light alone, as a picture with transparency"""
    k = light.max(-1)
    return np.dstack([light / np.maximum(k, 1e-3)[..., None], k])


def save(car, m, out, only=None):
    top, bottom = 190, 1010
    black = np.zeros((H, W, 3))
    layers = {
        '': (m['base'], 62, 52),
        '-film': (np.dstack([black, m['film']]), 40, 0),
        '-avant': (clear_film(m['avant']), 55, 0),
        '-reflet': (glowing(m['reflet']), 50, 0),
    }
    # soft light on black: one small picture, without transparency, for every screen
    f = srgb(m['feux']) + np.random.default_rng(9).normal(0, 0.004, (H, W))[..., None]
    f = Image.fromarray((np.clip(f, 0, 1) * 255 + 0.5).astype(np.uint8)).crop((0, top, W, bottom))
    if only in (None, '-feux'):
        f.resize((896, 478), Image.LANCZOS).save(out / f'teinte-{car}-feux.webp', quality=58, method=6)
    for name, (im, webp, avif) in layers.items():
        if only not in (None, name):
            continue
        i = Image.fromarray((np.clip(im, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA').crop((0, top, W, bottom))
        for tag, size in (('p', 1132), ('g', W)):
            c = i if size == W else i.resize((size, round(size * i.height / i.width)), Image.LANCZOS)
            c.save(out / f'teinte-{car}{name}-{tag}.webp', quality=webp, alpha_quality=62 if avif else 50, method=6)
            if avif:
                c.save(out / f'teinte-{car}{name}-{tag}.avif', quality=avif, speed=2)


FONT = ROOT / 'src/fonts/archivo-titre.woff2'
ONLY = None  # « --only=-avant »: one layer, when the others have not changed
if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    for a in sys.argv[1:]:
        if a.startswith('--out='):
            OUT = pathlib.Path(a[6:])
        if a.startswith('--only='):
            ONLY = a[7:]
        if a.startswith('--font='):
            FONT = pathlib.Path(a[7:])
    PLATE = plate_picture()
    for car in args or CARS:
        save(car, make(car), OUT, ONLY)
        print(car, {f.name[7 + len(car) :]: f.stat().st_size for f in sorted(OUT.glob(f'teinte-{car}*'))}, flush=True)
