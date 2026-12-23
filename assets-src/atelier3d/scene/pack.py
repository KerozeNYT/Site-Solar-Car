"""lumières calculées -> images légères (racine carrée, 8 bits), débruitées"""
import sys, os, json
import numpy as np
from PIL import Image
sys.path.insert(0, '.')
import ctypes, glob
ctypes.CDLL(glob.glob('../bpyenv/lib/python3*/site-packages/bpy/lib/libtbb.so.12')[0], mode=ctypes.RTLD_GLOBAL)
import oidn
import bpy
def denoise(a, hdr=True):
    a = np.ascontiguousarray(np.repeat(a[..., None], 3, -1).astype('f4')) if a.ndim == 2 else np.ascontiguousarray(a.astype('f4'))
    out = np.zeros_like(a); d = oidn.NewDevice(); oidn.CommitDevice(d); f = oidn.NewFilter(d, 'RTLightmap')
    oidn.SetSharedFilterImage(f, 'color', a, oidn.FORMAT_FLOAT3, a.shape[1], a.shape[0]); oidn.SetSharedFilterImage(f, 'output', out, oidn.FORMAT_FLOAT3, a.shape[1], a.shape[0])
    oidn.CommitFilter(f); oidn.ExecuteFilter(f); e = oidn.GetDeviceError(d); oidn.ReleaseFilter(f); oidn.ReleaseDevice(d)
    (e[0] if isinstance(e, tuple) else e) and print('oidn', e)
    return out
OUT = '../maquette/atelier'; os.makedirs(OUT, exist_ok=True)
Q = int(sys.argv[1]) if len(sys.argv) > 1 else 88
def enc(a, k): return (np.sqrt(np.clip(a / k, 0, 1)) * 255 + .5).astype('u1')
def save(rgb, name, q=Q): Image.fromarray(np.flipud(rgb)).save(f'{OUT}/{name}.webp', quality=q, method=6); print(name, rgb.shape, os.path.getsize(f'{OUT}/{name}.webp') // 1024, 'Ko')
def load(g, m): return denoise(np.load(f'lm_{g}_{m}.npy'))[..., 0]
meta = json.load(open('atelier.json'))
for m, key, n1, n2 in (('A', 'k', 'lm', 'lm-jour'), ('F', 'kf', 'sol', 'sol-jour')):
    L = [load(g, m) for g in ('hex', 'vio', 'insp', 'day')]
    k = [float(np.percentile(x, 99.7 if m == 'A' else 99.95)) for x in L]; print(key, k)
    save(np.stack([enc(L[i], k[i]) for i in range(3)], -1), n1); save(np.repeat(enc(L[3], k[3])[..., None], 3, -1), n2, 82); meta[key] = k
    if m == 'F': base = L
# ombre de la voiture : rapport avec / sans, sur 7,2 x 4,4 m autour de la voiture
x0, x1, z0, z1 = meta['room']['FB']; H, W = base[0].shape
def ratio(g, i):
    r = (load('car-' + g, 'F') + 1e-4) / (base[i] + 1e-4); r = np.clip(r, 0, 1)
    xs = (np.linspace(-3.6, 3.6, 384) - x0) / (x1 - x0) * W - .5; zs = (np.linspace(-2.2, 2.2, 240) - z0) / (z1 - z0) * H - .5
    from scipy.ndimage import map_coordinates, gaussian_filter
    X, Z = np.meshgrid(xs, zs); return gaussian_filter(map_coordinates(r, [Z, X], order=1), .8)
s1, s2 = ratio('hex', 0), ratio('insp', 2); save((np.stack([s1, s2, s2], -1) * 255 + .5).astype('u1'), 'ombre', 90)
kp = []
for g in ('hex', 'vio', 'insp', 'day'):
    im = bpy.data.images.load(os.path.abspath(f'pano_{g}.exr')); w, h = im.size; a = np.empty(w * h * 4, 'f4'); im.pixels.foreach_get(a); a = a.reshape(h, w, 4)[..., :3]
    k = float(min(40, np.percentile(a, 99.9))); kp.append(k)
    # Blender : le centre regarde -z ; ici u = atan(z, x)/2pi + .5  -> on recale
    u = (np.arange(w) + .5) / w; ang = (u - .5) * 2 * np.pi          # angle site : atan2(z, x)
    # direction site (cos, sin) = (x, z) ; dans Blender (x, -z) ; longitude Blender = 0 vers +Y, positive vers +X (image vers la droite)
    lon = np.arctan2(np.cos(ang), -np.sin(ang)); src = ((lon / (2 * np.pi) + .5) * w - .5).round().astype(int) % w
    save(enc(a[:, src], k), f'env-{g}', 86)
meta['kp'] = kp; print('kp', kp)
json.dump(meta, open(f'{OUT}/atelier.json', 'w')); open(f'{OUT}/atelier.bin', 'wb').write(open('atelier.bin', 'rb').read())
