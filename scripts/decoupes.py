#!/usr/bin/env python3
"""Cars cut out of the real photos, for the six services of the home page: made once, offline.

    RELIEF_MODELS=<folder> python3 scripts/decoupes.py [--force] [--see] [photo id ...]

Reads   public/img/realisations/<id>-1280.webp
Writes, in public/img/decoupes/, in AVIF and in WebP:
        <id>         what comes out of the frame, its soft shadow with it; <id>-tel: the same for a phone
        <id>-460     the whole photo, small (phones: behind the car)
        <id>-bande   the line of the photo that a closed band shows (phones)
        <id>-960     (the headlight only) the photo without its two labels, for behind the piece
        content/scenes/decoupes.js                     where each piece sits in its photo (fractions)
        and, in public/img/realisations/, <id>-640.avif: the three real jobs of the home page
        (content/scenes/vrais.js), whole, at the size of a phone (`--jobs`: these only)

The pixels are those of the photo: nothing is painted, moved or added. Four cars are cut out by the
outline model of scripts/relief.py (BiRefNet), looked at closer and closer; the headlight was traced by
hand on the photo; the starry roof has no outline of its own: its light simply fades away. `--see` writes
a proof sheet in .cache/decoupes/ : look at every edge there before keeping a new photo.
"""
import json, os, sys
import cv2
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import relief as R

OUT = os.path.join(R.ROOT, 'public/img/decoupes')
CACHE = os.path.join(R.ROOT, '.cache/decoupes')
PLACES = os.path.join(R.ROOT, 'content/scenes/decoupes.js')

# in pixels of the 1280 photo; `line`: what a closed band shows, in height of the photo
PIECES = {
    'porsche-panamera-vitres-teintees': {'line': .585},
    # (ready, not in use: the 206 below shows its lights better.) Its light roof is lost in the clouds:
    # the line of the roof was read on the photo
    'porsche-cayenne-feux-arriere-fonces': {'line': .6, 'roof': [(249, 732), (254, 720), (262.5, 707), (269, 698.5), (276, 693.5), (286, 689.5), (303, 684.8), (319, 681.4), (336, 679.2), (353, 678.6), (369, 678.6), (378, 678), (394, 676.6), (419, 674.1), (453, 671.5), (486, 669.8), (506, 668.2), (523, 667), (550, 666.3), (570, 665.1), (600, 663.7), (633, 662.7), (667, 662.4), (700, 663), (717, 664), (733, 663.6), (745, 663.1), (760, 662.6), (780, 662.2)]},
    # its left mirror, black on a dark wall, was traced by hand
    'bmw-covering-or-chrome': {'line': .561, 'add': [(987.5, 921), (988, 908), (990, 895), (990.5, 884), (992, 876.5), (996, 872.5), (1003, 870.8), (1010, 871), (1017, 872.6), (1022, 875.5), (1026, 879), (1030, 884), (1032.7, 890), (1034.8, 898), (1035.3, 906), (1036, 913), (1039, 917.5), (1040, 923), (1039, 930), (1037, 938), (1033, 943.5), (1027, 945.5), (1021, 945.5), (1010, 950), (985, 935)]},
    'porsche-911-detailing': {'line': .613},
    'peugeot-206-feux-arriere-fonces': {'line': .56},
    # the starry roof: full inside this shape, then its light fades; `near`: what a phone shows of it
    'bmw-serie-2-ciel-etoile': {'line': .335, 'near': [.14, .15, .7, .4], 'fade': [(230, 330), (430, 240), (640, 210), (735, 330), (800, 520), (770, 660), (600, 720), (360, 720), (250, 560)], 'over': 170},
    # the headlight, corner to corner, and the two labels above it (x, y, width, height); `near` starts
    # higher than the headlight: on a phone the labels stay under the band above
    'volvo-xc90-phares-avant-apres': {
        'line': .49, 'near': [.0781, .272, .907, .6423],
        'curves': [
            [(99, 1098), (107, 1064), (116, 1022), (127, 980), (141, 937), (151, 907), (163, 878), (176, 849), (188, 824), (202, 806), (220, 790), (241, 774), (265, 760), (290, 750), (315, 743), (340, 738), (365, 735), (392, 733), (432, 731), (490, 730), (545, 727), (592, 719), (640, 706), (678, 686), (720, 667), (763, 652), (808, 641), (860, 634), (910, 632), (958, 633), (1000, 638), (1027, 645), (1050, 655), (1071, 667), (1091, 682), (1109, 699), (1124, 718), (1137, 738), (1147, 758), (1155, 779), (1159, 801), (1160, 826), (1160, 852), (1157, 882), (1153, 920), (1148, 965), (1142, 1010), (1137, 1040), (1132, 1062)],
            [(1132, 1062), (1124, 1071), (1108, 1080), (1086, 1089), (1040, 1103), (985, 1117), (920, 1129), (850, 1137), (780, 1142), (710, 1143), (640, 1140), (560, 1135), (470, 1130), (370, 1124), (270, 1117), (180, 1109), (108, 1102), (99, 1098)],
        ],
        'labels': [(353, 512, 258, 84), (677, 512, 258, 84)],
        # the labels move with the headlight: the photo behind it does without them. What they hide is in
        # the two photos that the picture was made from (the same scale, left, top: measured)
        'under': [('volvo-xc90-phares-avant', 13 / 14, -26.47, 435.74), ('volvo-xc90-phares-apres', 13 / 14, -26.42, 435.76)],
    },
}
JOBS = ['bmw-m2-detailing-lustrage', 'mercedes-c63-break-vitres-teintees', 'audi-a6-allroad-covering-kaki']
SHADOW = {'down': 26, 'soft': 24, 'dark': .62}
MARGIN = 84  # room for the shadow around the piece
SMALL = 460  # width of the photo behind the car on a phone (the car itself is sharp)
PHONE = 800  # width of the car, and of the line of a closed band, on a phone
LINE = 150  # height of that line


def looks(im, name):
    """the outline seen three times: the whole car, then through windows closer and closer"""
    f = os.path.join(CACHE, name + '.npz')
    if os.path.exists(f) and '--force' not in sys.argv:
        return [np.load(f)[k].astype(np.float32) / 255 for k in ('a', 'b', 'c')]
    whole = R.outline_of(im)
    h, w = whole.shape
    ys, xs = np.where(whole > .5)
    m = 60
    x0, y0, x1, y1 = max(0, xs.min() - m), max(0, ys.min() - m), min(w, xs.max() + m), min(h, ys.max() + m)
    out = [whole]
    for win in (760, 520):
        total, weight = np.zeros_like(whole), np.zeros_like(whole)
        steps = lambda a, b: np.linspace(a, max(a, b - win), max(1, int(np.ceil((b - a - win) / (win * .45))) + 1)).round().astype(int)
        hill = np.outer(np.hanning(win + 2)[1:-1], np.hanning(win + 2)[1:-1]).astype(np.float32) + 1e-3
        for y in steps(y0, y1):
            for x in steps(x0, x1):
                o = R.outline_512(im[y:y + win, x:x + win])
                hh, ww = o.shape
                total[y:y + hh, x:x + ww] += o * hill[:hh, :ww]
                weight[y:y + hh, x:x + ww] += hill[:hh, :ww]
        out.append(np.where(weight > 0, total / np.maximum(weight, 1e-6), 0))
    os.makedirs(CACHE, exist_ok=True)
    np.savez_compressed(f, **{k: (v * 255 + .5).clip(0, 255).astype(np.uint8) for k, v in zip('abc', out)})
    return [v.astype(np.float32) for v in out]


def car(im, name, roof=None, add=None):
    whole, near, nearer = looks(im, name)
    a = np.median(np.stack([whole, near, nearer]), 0)
    solid = (whole > .5).astype(np.uint8)
    core, far = cv2.erode(solid, R.disc(16)), cv2.dilate(solid, R.disc(12))
    a = np.where(core > 0, 1, np.where(far == 0, 0, a)).astype(np.float32)
    n, lab, st, _ = cv2.connectedComponentsWithStats((a > .5).astype(np.uint8))  # one car, no crumbs
    a *= cv2.dilate((lab == 1 + np.argmax(st[1:, 4])).astype(np.uint8), R.disc(3))
    f = np.clip((R.follow_colours(im, a, 7, 2e-5) - .12) / .76, 0, 1)
    a = np.where(core > 0, 1, f * (cv2.dilate((a > .5).astype(np.uint8), R.disc(4)) > 0)).astype(np.float32)
    # one smooth line all around: the grain of the gravel must not be read on the tyres
    a = np.clip((cv2.GaussianBlur(a, (0, 0), 1.9) - .56) * 3.2 + .5, 0, 1)
    if roof:
        xs, ys = zip(*roof)
        X, Y = np.arange(a.shape[1], dtype=np.float32), np.arange(a.shape[0], dtype=np.float32)[:, None]
        line = np.interp(X, xs, ys)[None] + .6
        band = (X[None] >= xs[0]) & (X[None] <= xs[-1]) & (Y > line - 24) & (Y < line + 24)
        a = np.where(band, np.clip((Y - line) * .75 + .5, 0, 1), a).astype(np.float32)
    if add:
        a = np.maximum(a, np.clip((cv2.GaussianBlur(filled(a.shape, curve(add + add[:1])), (0, 0), 1.2) - .56) * 2.6 + .5, 0, 1))
    return a


def curve(p, n=24):
    """a smooth line through the points (Catmull-Rom)"""
    p = np.float64(p)
    q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    t = np.linspace(0, 1, n, endpoint=False)[:, None]
    return np.vstack([.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3) for a, b, c, d in zip(q, q[1:], q[2:], q[3:])] + [p[-1:]])


def filled(shape, pts):
    big = np.zeros((shape[0] * 4, shape[1] * 4), np.uint8)
    cv2.fillPoly(big, [np.round((np.float64(pts) + .5) * 64).astype(np.int32)], 255, cv2.LINE_AA, 4)
    return cv2.resize(big, (shape[1], shape[0]), interpolation=cv2.INTER_AREA).astype(np.float32) / 255


def traced(shape, curves, labels):
    a = filled(shape, np.vstack([curve(p) for p in curves]))
    a = np.clip((cv2.GaussianBlur(a, (0, 0), 1.2) - .62) * 2.4 + .5, 0, 1)  # a hair inside the line
    for x, y, w, h in labels:
        r, t = h / 2, np.linspace(-np.pi / 2, np.pi / 2, 40)
        right, left = np.stack([x + w - r + r * np.cos(t), y + r + r * np.sin(t)], 1), np.stack([x + r - r * np.cos(t), y + r - r * np.sin(t)], 1)
        a = np.maximum(a, filled(shape, np.vstack([right, left])))
    return a


def without_labels(im, labels, under):
    im = im.astype(np.float32)
    for (x, y, w, h), (name, k, left, top) in zip(labels, under):
        real = cv2.warpAffine(cv2.imread(os.path.join(R.PHOTOS, name + '.webp')), np.float32([[k, 0, left], [0, k, top]]), im.shape[1::-1], flags=cv2.INTER_CUBIC)
        a = np.zeros(im.shape[:2], np.float32)
        a[y - 7:y + h + 7, x - 7:x + w + 7] = 1
        a = cv2.GaussianBlur(a, (0, 0), 1.6)[..., None]
        im = im * (1 - a) + real * a
    return (im + .5).clip(0, 255).astype(np.uint8)


def fading(shape, pts, over):
    """1 inside the shape, then down to 0 `over` pixels further, and before the edge of the photo"""
    solid = filled(shape, np.vstack([curve(pts + pts[:1])]))
    d = cv2.distanceTransform((solid < .5).astype(np.uint8), cv2.DIST_L2, 5)
    a = np.clip(1 - d / over, 0, 1)
    a = a * a * (3 - 2 * a)
    x = np.minimum(1, np.arange(shape[1]) / 150)[None]
    return (a * x * x * (3 - 2 * x)).astype(np.float32)


def own_colours(im, a, rounds=6):
    """the colours of the piece alone along its edge, without the sky or the grass seen through it
    (multi-level foreground estimation, Germer et al. 2020)"""
    I = im.astype(np.float32) / 255
    h, w = a.shape
    F = cv2.resize(I, (2, 2), interpolation=cv2.INTER_AREA)
    B, levels = F.copy(), int(np.ceil(np.log2(max(h, w))))
    for l in range(1, levels + 1):
        s = max(2, round(w ** (l / levels))), max(2, round(h ** (l / levels)))
        i, al = cv2.resize(I, s, interpolation=cv2.INTER_AREA), cv2.resize(a, s, interpolation=cv2.INTER_AREA)
        F, B = cv2.resize(F, s, interpolation=cv2.INTER_NEAREST), cv2.resize(B, s, interpolation=cv2.INTER_NEAREST)
        for _ in range(12 if max(s) <= 32 else rounds):
            nf, nb, den = np.zeros_like(F), np.zeros_like(B), np.zeros_like(al)
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                move = lambda x: cv2.warpAffine(x, np.float32([[1, 0, dx], [0, 1, dy]]), s, borderMode=cv2.BORDER_REPLICATE)
                d = 1e-5 + np.abs(al - move(al))
                nf, nb, den = nf + d[..., None] * move(F), nb + d[..., None] * move(B), den + d
            p, q = al, 1 - al
            m11, m12, m22 = p * p + den, p * q, q * q + den
            det = (m11 * m22 - m12 * m12)[..., None]
            vf, vb = p[..., None] * i + nf, q[..., None] * i + nb
            F, B = np.clip((m22[..., None] * vf - m12[..., None] * vb) / det, 0, 1), np.clip((m11[..., None] * vb - m12[..., None] * vf) / det, 0, 1)
    return F * 255


def save(rgba, path, avif, webp):
    im = Image.fromarray(rgba, 'RGBA' if rgba.shape[2] == 4 else 'RGB')
    im.save(path + '.avif', quality=avif, speed=2)
    im.save(path + '.webp', quality=webp, method=6, alpha_quality=85)
    return ' '.join(f'{os.path.getsize(path + e) / 1024:.1f} Ko {e[1:]}' for e in ('.avif', '.webp'))


def jobs():
    for name in JOBS:
        im = Image.open(os.path.join(R.PHOTOS, name + '-1280.webp')).convert('RGB')
        path = os.path.join(R.PHOTOS, name + '-640.avif')
        im.resize((640, round(im.height * 640 / im.width)), Image.LANCZOS).save(path, quality=46, speed=2)
        print(f'{name}-640.avif: {os.path.getsize(path) / 1024:.1f} Ko')


def main():
    jobs()
    if '--jobs' in sys.argv:
        return
    asked = [x for x in sys.argv[1:] if not x.startswith('--')]
    os.makedirs(OUT, exist_ok=True)
    places = json.loads(open(PLACES).read().split('export default ')[1].rstrip(';\n ')) if os.path.exists(PLACES) else {}
    for name, p in PIECES.items():
        if name not in (asked or places or PIECES):  # by default, those in use
            continue
        im = cv2.imread(os.path.join(R.PHOTOS, name + '-1280.webp'))
        h, w = im.shape[:2]
        soft = 'fade' in p
        a = fading((h, w), p['fade'], p['over']) if soft else traced((h, w), p['curves'], p['labels']) if 'curves' in p else car(im, name, p.get('roof'), p.get('add'))
        F = im.astype(np.float32) if soft else own_colours(im, a)
        ys, xs = np.where(a > (.02 if soft else .5))
        box = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
        M = 4 if soft else MARGIN
        a, F = cv2.copyMakeBorder(a, M, M, M, M, cv2.BORDER_CONSTANT), cv2.copyMakeBorder(F, M, M, M, M, cv2.BORDER_REPLICATE)
        X0, Y0, X1, Y1 = box[0], box[1] + (0 if soft else M // 2), box[2] + 2 * M, box[3] + 2 * M  # in the picture with its margin
        if not soft:
            s = cv2.GaussianBlur(np.roll(a, SHADOW['down'], 0), (0, 0), SHADOW['soft']) * SHADOW['dark']
            hh, ww = a.shape
            edge = lambda v, lo, hi: np.clip(np.minimum(v - lo, hi - 1 - v) / 30, 0, 1)  # the shadow is gone before the edge of the file
            s *= edge(np.arange(ww, dtype=np.float32), X0, X1)[None] * edge(np.arange(hh, dtype=np.float32), Y0, Y1)[:, None]
            full = a + (1 - a) * s
            F, a = F * (a / np.maximum(full, 1e-4))[..., None], full
        rgba = np.dstack([F[..., ::-1].clip(0, 255), a * 255])[Y0:Y1, X0:X1]
        whole = lambda q: (q + .5).clip(0, 255).astype(np.uint8)
        path = os.path.join(OUT, name)
        size = {'car': save(whole(rgba), path, 56, 74)}
        # (resized with its transparency counted in: no dark line around it)
        al = rgba[..., 3:] / 255
        less = cv2.resize(np.dstack([rgba[..., :3] * al, al]), (PHONE, round((Y1 - Y0) * PHONE / (X1 - X0))), interpolation=cv2.INTER_AREA)
        size['tel'] = save(whole(np.dstack([less[..., :3] / np.maximum(less[..., 3:], 1e-4), less[..., 3:] * 255])), path + '-tel', 52, 70)
        if 'under' in p:
            im = without_labels(im, p['labels'], p['under'])
            size['960'] = save(cv2.resize(im, (960, round(h * 960 / w)), interpolation=cv2.INTER_AREA)[..., ::-1].copy(), path + '-960', 56, 74)
        small = cv2.resize(im, (SMALL, round(h * SMALL / w)), interpolation=cv2.INTER_AREA)
        size['fond'] = save(small[..., ::-1].copy(), f'{path}-{SMALL}', 48, 62)
        line = cv2.resize(im, (PHONE, round(h * PHONE / w)), interpolation=cv2.INTER_AREA)
        y = round(p['line'] * len(line) - LINE / 2)
        size['bande'] = save(line[y:y + LINE, :, ::-1].copy(), path + '-bande', 46, 60)
        f = lambda x, y: [round(float(x) / w, 4), round(float(y) / h, 4)]
        places[name] = {'size': [w, h], 'car': f(*box[:2]) + f(*box[2:]), 'file': f(X0 - M, Y0 - M) + f(X1 - M, Y1 - M), 'px': [int(X1 - X0), int(Y1 - Y0)], 'line': p['line'], **({'near': p['near']} if 'near' in p else {}), **({'soft': 1} if soft else {}), **({'own': 1} if 'under' in p else {})}
        print(f'{name}: {X1 - X0} x {Y1 - Y0}, ' + ' ; '.join(f'{k} {v}' for k, v in size.items()), flush=True)
        if '--see' in sys.argv:
            q = rgba.astype(np.float32)
            al = q[..., 3:] / 255
            sheet = [q[..., 2::-1] * al + np.float32(c) * (1 - al) for c in ((10, 10, 10), (125, 110, 95), (60, 60, 200))]
            os.makedirs(CACHE, exist_ok=True)
            cv2.imwrite(os.path.join(CACHE, name + '.jpg'), np.vstack(sheet).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 92])
    with open(PLACES, 'w') as f:
        f.write('// Where each cut-out sits in its photo, in fractions of the photo: written by scripts/decoupes.py\n// (`car`: the car itself; `file`: the file, shadow included; `size`: the photo; `px`: the file;\n// `line`: the height at which a closed band shows the photo; `near`: what a phone shows of it;\n// `own`: the photo behind it is here too, without its labels)\nexport default ' + json.dumps(places, indent=1).replace('[\n   ', '[').replace(',\n   ', ', ').replace('\n  ]', ']') + ';\n')


if __name__ == '__main__':
    main()
