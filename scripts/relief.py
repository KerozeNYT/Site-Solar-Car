#!/usr/bin/env python3
"""Relief of the real photos (src/js/relief.js): one small file per photo, made once, offline.

    python3 scripts/relief.py [--force] [--flat] [photo id ...]     by default, the photos without a file

Reads   public/img/realisations/<id>-1280.webp (and the page header crops -phone, -wide-1600)
Writes  public/img/relief/<id>.webp (about 10 KB), <id>-phone.webp, <id>-wide.webp

What the file holds, side by side:  what lies behind the car | its outline | its depth above the depth
of the background (half size). A photo without a car standing out (a close-up) only has the last one.
White is near, black is far; the car itself sits at mid-grey, so that it stays in place on screen while
what is behind and in front of it moves.

Needs numpy, opencv-python-headless, onnxruntime, and three models kept out of the repository
(RELIEF_MODELS=<folder>; all three free for commercial use, used here and never sent to visitors):
    birefnet-lite.onnx        outline of the car      (BiRefNet Lite 512, MIT; npm icun-pin-birefnet-lite)
    depth-anything-v2.onnx    depth                   (Depth Anything V2 Small, Apache-2.0; npm img-auto-parallax)
    lama.onnx                 fills behind the car    (LaMa, Apache-2.0; npm @fytbob/ai-models)
"""
import glob, json, os, re, sys, time
import cv2
import numpy as np
import onnxruntime as ort

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PHOTOS, OUT = os.path.join(ROOT, 'public/img/realisations'), os.path.join(ROOT, 'public/img/relief')
MODELS = os.environ.get('RELIEF_MODELS', os.path.join(ROOT, '.cache/relief'))
AREA = 440_000  # pixels of one tile (574 x 766 for a 3:4 photo)
QUALITY = 62
# montages with words and a dividing line drawn on them: a relief would bend the line
LEAVE_FLAT = re.compile(r'avant-apres')

ort.set_default_logger_severity(3)
_models = {}


def model(name):
    if name not in _models:
        o = ort.SessionOptions()
        o.intra_op_num_threads = int(os.environ.get('RELIEF_THREADS', 2))
        o.enable_cpu_mem_arena = o.enable_mem_pattern = False  # three times less memory
        _models[name] = ort.InferenceSession(os.path.join(MODELS, name + '.onnx'), o, providers=['CPUExecutionProvider'])
    return _models[name]


def tensor(im):
    x = im[..., ::-1].astype(np.float32) / 255
    return ((x - np.array([.485, .456, .406], np.float32)) / np.array([.229, .224, .225], np.float32)).transpose(2, 0, 1)[None]


def disc(r):
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))


def depth_of(im):
    h, w = im.shape[:2]
    k = 518 / min(w, h)
    size = round(w * k / 14) * 14, round(h * k / 14) * 14
    d = model('depth-anything-v2').run(None, {'pixel_values': tensor(cv2.resize(im, size, interpolation=cv2.INTER_AREA))})[0].squeeze().astype(np.float32)
    lo, hi = np.percentile(d, .5), np.percentile(d, 99.7)
    return np.clip((d - lo) / (hi - lo), 0, 1)


def outline_512(im):
    o = model('birefnet-lite').run(None, {'input_image': tensor(cv2.resize(im, (512, 512), interpolation=cv2.INTER_AREA))})[0].squeeze()
    if o.min() < -.5 or o.max() > 1.5:
        o = 1 / (1 + np.exp(-o))
    return cv2.resize(o.astype(np.float32), (im.shape[1], im.shape[0]), interpolation=cv2.INTER_LINEAR)


def follow_colours(im, p, r, eps):
    """guided filter: the outline is laid on the edges of the bodywork in the photo itself"""
    I = im.astype(np.float32) / 255
    box = lambda x: cv2.boxFilter(x, -1, (r, r))
    mean, mp = [box(I[..., c]) for c in range(3)], box(p)
    cov = np.stack([box(I[..., c] * p) - mean[c] * mp for c in range(3)], -1)
    var = np.empty(I.shape[:2] + (3, 3), np.float32)
    for i in range(3):
        for j in range(3):
            var[..., i, j] = box(I[..., i] * I[..., j]) - mean[i] * mean[j] + (eps if i == j else 0)
    a = np.linalg.solve(var, cov[..., None])[..., 0]
    b = mp - sum(a[..., c] * mean[c] for c in range(3))
    return np.clip(sum(box(a[..., c]) * I[..., c] for c in range(3)) + box(b), 0, 1)


def outline_of(im):
    a = outline_512(im)
    h, w = a.shape
    ys, xs = np.where(a > .5)
    if len(xs) < h * w * .02:
        return np.zeros_like(a)
    m = int(.06 * max(np.ptp(xs), np.ptp(ys)))  # a second look, closer to the car
    x0, y0, x1, y1 = max(0, xs.min() - m), max(0, ys.min() - m), min(w, xs.max() + m), min(h, ys.max() + m)
    full = np.zeros_like(a)
    full[y0:y1, x0:x1] = outline_512(im[y0:y1, x0:x1])
    return np.clip((follow_colours(im, full, 9, 1e-4) - .08) / .84, 0, 1)


def fill(v, known):
    """smooth surface through the known points, from coarse to fine"""
    levels = [(v * known, known.astype(np.float32))]
    while min(levels[-1][0].shape) > 12:
        a, k = levels[-1]
        size = (a.shape[1] + 1) // 2, (a.shape[0] + 1) // 2
        levels.append((cv2.resize(a, size, interpolation=cv2.INTER_AREA), cv2.resize(k, size, interpolation=cv2.INTER_AREA)))
    a, k = levels[-1]
    x = np.where(k > 1e-3, a / np.maximum(k, 1e-6), (a / np.maximum(k, 1e-6))[k > 1e-3].mean() if (k > 1e-3).any() else .5)
    for a, k in reversed(levels):
        x = cv2.resize(x, (a.shape[1], a.shape[0]), interpolation=cv2.INTER_LINEAR)
        target = a / np.maximum(k, 1e-6)
        for _ in range(40):
            x = np.where(k > .5, target, cv2.blur(x, (3, 3)))
    return x


def behind(base, a):
    """what surrounds the car, continued behind it (only a thin strip of it is ever seen)"""
    h, w = a.shape
    hole = cv2.dilate((a > .05).astype(np.uint8), disc(6))
    small = cv2.resize(base, (512, 512), interpolation=cv2.INTER_AREA)
    mask = (cv2.resize(hole * 255, (512, 512)) > 10).astype(np.float32)
    o = model('lama').run(None, {'image': (small[..., ::-1].astype(np.float32) / 255).transpose(2, 0, 1)[None], 'mask': mask[None, None]})[0][0].transpose(1, 2, 0)[..., ::-1]
    o = np.clip(o * 255 if o.max() < 2 else o, 0, 255).astype(np.uint8)
    soft = cv2.GaussianBlur(hole.astype(np.float32), (0, 0), 2)[..., None]
    plate = cv2.resize(o, (w, h), interpolation=cv2.INTER_CUBIC) * soft + base * (1 - soft)
    strip = (cv2.dilate((a > .05).astype(np.uint8), disc(8)) > 0) & (cv2.erode((a > .5).astype(np.uint8), disc(round(.07 * max(w, h)))) == 0)
    return np.stack([np.where(strip, plate[..., c], fill(plate[..., c].astype(np.float32), strip)) for c in range(3)], -1)


def relief(im, d, a, flat=False):
    """the file itself, from a photo, its depth and the outline of its car (`flat`: do not cut the car out)"""
    h, w = im.shape[:2]
    s = (AREA / (w * h)) ** .5
    w, h = 2 * round(w * s / 2), 2 * round(h * s / 2)
    base, a, d = cv2.resize(im, (w, h), interpolation=cv2.INTER_AREA), cv2.resize(a, (w, h), interpolation=cv2.INTER_AREA), cv2.resize(d, (w, h), interpolation=cv2.INTER_LINEAR)
    subject = not flat and .04 < (a > .5).mean() < .8
    if subject:
        front = fill(d, cv2.erode((a > .6).astype(np.uint8), disc(4)) > 0)
        back = fill(d, cv2.dilate((a > .08).astype(np.uint8), disc(5)) == 0)
        pivot = float(np.median(d[a > .8]))
    else:
        front, back, pivot = d, d, float(np.median(d))
    # an outline goes with what is in front: the stretching falls on what lies behind it (sky, field)
    back = cv2.GaussianBlur(cv2.dilate(back.astype(np.float32), disc(5)), (0, 0), 3.2)
    front = cv2.GaussianBlur(front.astype(np.float32), (0, 0), 1.5)
    k = .5 / max(pivot, 1 - pivot)
    grey = lambda x: np.repeat((np.clip(x, 0, 1) * 255 + .5).astype(np.uint8)[..., None], 3, -1)
    half = lambda x: grey(cv2.resize(.5 + (x - pivot) * k, (w // 2, h // 2), interpolation=cv2.INTER_AREA))
    if not subject:
        return half(back), False
    return np.hstack([np.clip(behind(base, a), 0, 255).astype(np.uint8), grey(a), np.vstack([half(front), half(back)])]), True


def header(im, d, a, box):
    """the wide header crop made by scripts/photos.mjs: a band of the photo on the right of a 16:9 frame,
    its left edge lost in the dark. The relief comes from the whole photo, not from the montage"""
    h, w = im.shape[:2]
    top, high = round(box['y'] * h), round(box['h'] * h)
    fw = round(w * 900 / high)
    def place(x, dark):
        band = cv2.resize(cv2.resize(x, (w, h), interpolation=cv2.INTER_LINEAR)[top:top + high], (fw, 900), interpolation=cv2.INTER_AREA)
        left = np.zeros((900, 1600 - fw), np.float32) if dark else np.repeat(band[:, :60].mean(1, keepdims=True), 1600 - fw, 1)
        return np.hstack([left, band])
    return place(d, False), place(a, True)


def main():
    flat = '--flat' in sys.argv
    force, ids = flat or '--force' in sys.argv, [x for x in sys.argv[1:] if not x.startswith('--')]
    if flat and not ids:
        sys.exit('--flat : donner au moins une photo')
    os.makedirs(OUT, exist_ok=True)
    wides = {j['id']: j['wide'] for j in json.load(open(os.path.join(ROOT, 'assets-src/photos/photos.json'))) if isinstance(j.get('wide'), dict)}
    for f in sorted(glob.glob(os.path.join(PHOTOS, '*-1280.webp'))):
        n = os.path.basename(f)[:-len('-1280.webp')]
        if (ids and n not in ids) or LEAVE_FLAT.search(n):
            continue
        jobs = [(n, f)] + [(n + v, os.path.join(PHOTOS, n + v + s)) for v, s in (('-phone', '.webp'), ('-wide', '-1600.webp'))]
        jobs = [(k, p) for k, p in jobs if os.path.exists(p) and (force or not os.path.exists(os.path.join(OUT, k + '.webp')))]
        whole = None
        for k, p in jobs:
            t, im = time.time(), cv2.imread(p)
            if k.endswith('-wide') and n in wides:
                photo = cv2.imread(f)
                whole = whole or (depth_of(photo), outline_of(photo))
                d, a = header(photo, *whole, wides[n])
            else:
                d, a = depth_of(im), outline_of(im)
                whole = (d, a) if p == f else whole
            out, subject = relief(im, d, a, flat)
            cv2.imwrite(os.path.join(OUT, k + '.webp'), out, [cv2.IMWRITE_WEBP_QUALITY, QUALITY])
            print(f"{k}: {'voiture' if subject else 'sans découpe'}, {os.path.getsize(os.path.join(OUT, k + '.webp')) / 1024:.1f} Ko, {time.time() - t:.0f} s", flush=True)


if __name__ == '__main__':
    main()
