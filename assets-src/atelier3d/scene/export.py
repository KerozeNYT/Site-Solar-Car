import sys, json
exec(open('scene.py').read())
import numpy as np
SIZE = int(sys.argv[1]); d = np.load(f'uv{SIZE}.npz')
MI = {n: i for i, n in enumerate(MATS)}
def srgb8(h): return [int(h[i:i+2], 16) for i in (1, 3, 5)]
SHOW = {'wall': '#2b2c36', 'eChev': '#b4b7bf', 'eFlood': '#2b2e35', 'eHex': '#9a9ca2', 'eVio': '#9a9ca2', 'disc': '#85878e', 'tube': '#8f929a'}
MATS = {k: (SHOW.get(k, v[0]), *v[1:]) for k, v in MATS.items()}
T = np.array([[*srgb8(c), 255 * r, 255 * m, p, g, i] for i, (c, r, m, p, g) in enumerate(MATS.values())]).round().astype('u1')
blob = b''; meta = {'objects': {}, 'scale': 12 / 32767}
for name, o in joined.items():
    if name == 'floor': continue
    me = o.data; nl = len(me.loops)
    co = np.empty(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    P3 = np.stack([co[:, 0], co[:, 2], -co[:, 1]], 1)
    slot = [MI[m.name] for m in me.materials]
    me.calc_loop_triangles()
    fn = [np.array(p.normal) for p in me.polygons]; ar = [p.area for p in me.polygons]; v2f = {}
    for p in me.polygons:
        for v in p.vertices: v2f.setdefault(v, []).append(p.index)
    uv = d[name].reshape(-1, 2); rows = []; idx = []
    mat_of = [slot[p.material_index] for p in me.polygons]; sm = [p.use_smooth for p in me.polygons]
    cache = {}
    for tr in me.loop_triangles:
        f = tr.polygon_index
        for li, vi in zip(tr.loops, tr.vertices):
            if sm[f]:
                n = sum((fn[g] * ar[g] for g in v2f[vi] if fn[g] @ fn[f] > .55 and sm[g]), np.zeros(3)); n = n / (np.linalg.norm(n) + 1e-12)
            else: n = fn[f]
            q = np.round(P3[vi] / meta['scale']).astype(int); nn = np.round(np.array([n[0], n[2], -n[1]]) * 127).astype(int); u = np.round(np.clip(uv[li], 0, 1) * 65535).astype(int)
            key = (*q, *nn, *u, mat_of[f])
            if key not in cache: cache[key] = len(rows); rows.append(key)
            idx.append(cache[key])
    a = np.array(rows)
    vb = np.zeros(len(a), dtype=[('p', '<i2', 4), ('n', 'i1', 4), ('u', '<u2', 2), ('c', 'u1', 4), ('m', 'u1', 4)])
    vb['p'][:, :3] = a[:, :3]; vb['n'][:, :3] = a[:, 3:6]; vb['u'] = a[:, 6:8]; vb['c'][:, :3] = T[a[:, 8], :3]; vb['c'][:, 3] = T[a[:, 8], 3]; vb['m'][:, 0] = T[a[:, 8], 4]; vb['m'][:, 1] = T[a[:, 8], 5]; vb['m'][:, 2] = T[a[:, 8], 6]; vb['m'][:, 3] = T[a[:, 8], 7]
    ib = np.array(idx, '<u4' if len(a) > 65535 else '<u2')
    m = {'v': len(blob), 'nv': len(a)}; blob += vb.tobytes(); m['i'] = len(blob); m['ni'] = len(ib); m['wide'] = len(a) > 65535; blob += ib.tobytes()
    if len(blob) % 4: blob += b'\0' * (4 - len(blob) % 4)
    meta['objects'][name] = m; print(name, len(a), len(ib) // 3)
meta['room'] = dict(X0=X0, X1=X1, Z=Z, H=H, LY=LY, FX=FX, FZ=FZ, R=R, HX=HX, HZ0=HZ0, HZ1=HZ1, HH=HH, CHX=CHX, FB=[X0, HX + .6, HZ0, HZ1])
open('atelier.bin', 'wb').write(blob); json.dump(meta, open('atelier.json', 'w')); print(len(blob))
