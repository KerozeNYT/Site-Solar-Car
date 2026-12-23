"""L'atelier SOLAR CAR 37 reconstruit d'après les photos de l'atelier (décembre 2026).
Repère du site : x = avant de la voiture, y = haut, z = côté droit. Blender : (x, -z, y)."""
import bpy, bmesh, math, random
from mathutils import Vector, Matrix
random.seed(37)

# nom : couleur (sRGB), rugosité, métal, motif, groupe lumineux
MATS = {
  'wall':   ('#15161c', .62, 0, 1, 0), 'foil': ('#0b0b0f', .22, 0, 2, 0), 'joist': ('#0d0d11', .6, 0, 3, 0),
  'tube':   ('#c9ccd2', .35, .2, 0, 0), 'clip': ('#aeb4bd', .25, 0, 0, 0), 'disc': ('#e8e9ec', .6, 0, 0, 0),
  'flood':  ('#101114', .45, .1, 0, 0), 'pvc': ('#e9eaee', .35, 0, 0, 0), 'shutter': ('#3a3d45', .5, 0, 7, 0),
  'shelf':  ('#0f1014', .55, 0, 0, 0), 'plaque': ('#0c0d10', .3, 0, 0, 0),
  'clad':   ('#c3c5c4', .5, .1, 4, 0), 'steel': ('#2a2f38', .5, .2, 0, 0), 'concrete': ('#8d8c88', .55, 0, 5, 0),
  'black':  ('#0b0c0f', .5, 0, 0, 0), 'rubber': ('#0d0d0e', .85, 0, 0, 0),
  'blue':   ('#215a86', .45, .1, 0, 0), 'hazard': ('#e2b21c', .5, 0, 6, 0), 'red': ('#b01a1c', .38, .1, 0, 0),
  'bin':    ('#7c8087', .55, 0, 0, 0), 'yellow': ('#e0a91f', .5, 0, 0, 0), 'bag': ('#1d5fb4', .8, 0, 0, 0), 'orange': ('#e0572a', .45, 0, 0, 0),
  'white':  ('#eceef0', .4, 0, 0, 0), 'silver': ('#b9bec6', .3, .8, 0, 0), 'labelO': ('#dd5a22', .5, 0, 0, 0), 'labelK': ('#17181b', .5, 0, 0, 0), 'labelR': ('#c0282a', .5, 0, 0, 0),
  'alu':    ('#b7bbc1', .32, .9, 0, 0), 'cloth': ('#d8a52a', .95, 0, 0, 0), 'cloth2': ('#4f6f96', .95, 0, 0, 0),
  'fblack': ('#121215', .5, 0, 10, 0), 'fyellow': ('#d8ab2c', .5, 0, 10, 0),
  'eHex':   ('#ffffff', .4, 0, 0, 1), 'eVio': ('#ffffff', .4, 0, 0, 2), 'eChev': ('#ffffff', .4, 0, 0, 3), 'eFlood': ('#ffffff', .4, 0, 0, 4), 'eDay': ('#ffffff', .4, 0, 9, 5),
}
GROUP_COL = {1: (.93, .97, 1.0), 2: (.30, .07, 1.0), 3: (.93, .97, 1.0), 4: (1.0, .97, .9), 5: (.80, .90, 1.0)}
def lin(h):
    c = [int(h[i:i+2], 16) / 255 for i in (1, 3, 5)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c]

bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
bm_mats = {}
for n, (c, r, m, p, g) in MATS.items():
    mt = bpy.data.materials.new(n); mt.use_nodes = True
    b = mt.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*lin(c), 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = m
    if g:
        b.inputs['Base Color'].default_value = (.62, .63, .66, 1) if g != 5 else (0, 0, 0, 1); b.inputs['Emission Color'].default_value = (*GROUP_COL[g], 1); b.inputs['Emission Strength'].default_value = 0
    bm_mats[n] = mt
MATNAMES = list(MATS)

P = lambda x, y, z: Vector((x, -z, y))      # repère du site -> Blender
chunks = {}
def add(chunk, me, mat, M=None, smooth=False):
    ob = bpy.data.objects.new(f'{chunk}_{mat}', me)
    S.collection.objects.link(ob)
    if M is not None: me.transform(M)
    me.materials.clear(); me.materials.append(bm_mats[mat])
    for p in me.polygons: p.use_smooth = smooth
    chunks.setdefault(chunk, []).append(ob)
    return ob
def from_bm(bm):
    me = bpy.data.meshes.new('m'); bm.normal_update(); bm.to_mesh(me); bm.free(); return me
SW = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0))).to_4x4()   # (x,y,z) site -> Blender

def box(chunk, mat, c, s, bev=0.004, R=None, seg=2):
    """boîte centrée c, dimensions s (repère du site)"""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=s, verts=bm.verts)
    if bev: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bev, min(s) * .45), segments=seg, affect='EDGES', profile=.6)
    M = SW @ Matrix.Translation(c) @ (R.to_4x4() if R else Matrix())
    return add(chunk, from_bm(bm), mat, M, smooth=bool(bev))
def quad(chunk, mat, a, b, c, d, n=1, m=1):
    """plan a-b-c-d (vu de face, sens direct) découpé en n x m"""
    bm = bmesh.new(); a, b, c, d = [Vector(v) for v in (a, b, c, d)]
    g = [[bm.verts.new(a.lerp(b, i / n).lerp(d.lerp(c, i / n), j / m)) for i in range(n + 1)] for j in range(m + 1)]
    for j in range(m):
        for i in range(n): bm.faces.new((g[j][i], g[j][i+1], g[j+1][i+1], g[j+1][i]))
    return add(chunk, from_bm(bm), mat, SW)
def cyl(chunk, mat, a, b, r, r2=None, seg=20, caps=True, bev=0):
    a, b = Vector(a), Vector(b); d = b - a
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=caps, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=d.length)
    if bev: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.calc_face_angle(0) > .9], offset=bev, segments=2, affect='EDGES')
    R = d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    return add(chunk, from_bm(bm), mat, SW @ Matrix.Translation((a + b) / 2) @ R, smooth=True)
def lathe(chunk, mat, c, prof, seg=18):
    bm = bmesh.new(); rings = []
    for r, y in prof: rings.append([bm.verts.new((r * math.cos(t), y, r * math.sin(t))) for t in [2 * math.pi * i / seg for i in range(seg)]])
    for k in range(len(rings) - 1):
        for i in range(seg): bm.faces.new((rings[k][i], rings[k+1][i], rings[k+1][(i+1) % seg], rings[k][(i+1) % seg]))
    bm.faces.new(rings[-1][::-1]); bm.faces.new(rings[0])
    return add(chunk, from_bm(bm), mat, SW @ Matrix.Translation(c), smooth=True)
def path(chunk, mat, pts, r, seg=8, res=8):
    cu = bpy.data.curves.new('c', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 2; cu.resolution_u = res
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts) - 1)
    for bp, p in zip(sp.bezier_points, pts): bp.co = p; bp.handle_left_type = bp.handle_right_type = 'AUTO'
    ob = bpy.data.objects.new('t', cu); S.collection.objects.link(ob); dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); bpy.data.objects.remove(ob)
    return add(chunk, me, mat, SW, smooth=True)

# --------------------------------------------------------------- dimensions (m), estimées d'après les photos
X0, X1, Z, H = -4.35, 4.45, 3.05, 3.22          # la pièce noire
HX, HZ0, HZ1, HH = 10.9, -3.45, 6.6, 5.2        # le hangar
LY = 3.0                                        # hauteur des LED
FX, FZ = 3.82, 2.45                             # le cadre violet (demi-dimensions)
R = 0.76                                        # côté des hexagones

def tube(chunk, emis, a, b, r=.0185, body=True):
    """réglette LED : diffuseur lumineux + dos en plastique, deux raccords transparents"""
    a, b = Vector(a), Vector(b); d = (b - a).normalized()
    cyl(chunk, emis, a + d * .02, b - d * .02, r, seg=8, caps=False)
    if body:
        for e, s in ((a, 1), (b, -1)): cyl(chunk, 'clip', e - d * .004 * s, e + d * .045 * s, r * 1.45, seg=8)

# ---- plafond : film noir froissé, solives, hexagones
def ceiling():
    c = 'ceil'
    quad(c, 'foil', (X0, H + .16, -Z), (X1, H + .16, -Z), (X1, H + .16, Z), (X0, H + .16, Z), 44, 30)
    n = 9
    for i in range(n):
        x = X0 + .25 + (X1 - X0 - .5) * i / (n - 1)
        box(c, 'joist', (x, H + .06, 0), (.065, .2, 2 * Z), .004)
    for z in (-1.5, 0, 1.5): box(c, 'joist', (0, H + .14, z), (X1 - X0, .04, .09), .003)
    # les hexagones : côtés parallèles à l'axe de la voiture, zigzags en travers (photos 2 et 3)
    sz, sx = math.sqrt(3) * R, 3 * R
    segs = {}
    for i in range(-6, 7):
        for j in range(-4, 5):
            for o in (0, .5):
                cx, cz = (j + o) * sx, (i + o) * sz
                V = [(cx + R * math.cos(math.pi / 3 * k), cz + R * math.sin(math.pi / 3 * k)) for k in range(6)]
                # sommets sur l'axe x : deux côtés parallèles à... (voir la rotation ci-dessous)
                for k in range(6):
                    a, b = V[k], V[(k + 1) % 6]
                    key = tuple(sorted(((round(a[0], 3), round(a[1], 3)), (round(b[0], 3), round(b[1], 3)))))
                    segs[key] = (a, b)
    out = []
    for a, b in segs.values():
        # découpe au cadre
        t0, t1 = 0, 1; ok = True
        dx, dz = b[0] - a[0], b[1] - a[1]
        for p, q in ((-dx, a[0] + FX), (dx, FX - a[0]), (-dz, a[1] + FZ), (dz, FZ - a[1])):
            if abs(p) < 1e-9:
                if q < 0: ok = False
            else:
                r = q / p
                if p < 0: t0 = max(t0, r)
                else: t1 = min(t1, r)
        if ok and t1 - t0 > .06: out.append(((a[0] + dx * t0, a[1] + dz * t0), (a[0] + dx * t1, a[1] + dz * t1)))
    for a, b in out:
        tube(c, 'eHex', (a[0], LY, a[1]), (b[0], LY, b[1]), .02)
        m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        if random.random() < .5: cyl(c, 'black', (m[0], LY + .02, m[1]), (m[0], H + .1, m[1]), .003, seg=5)
    # le cadre violet
    def run(p, q):
        p, q = Vector(p), Vector(q); L = (q - p).length; k = round(L / 1.18)
        for i in range(k): tube(c, 'eVio', p.lerp(q, i / k), p.lerp(q, (i + 1) / k), .02)
    y = LY - .012
    run((-FX, y, -FZ), (FX, y, -FZ)); run((FX, y, -FZ), (FX, y, FZ)); run((FX, y, FZ), (-FX, y, FZ)); run((-FX, y, FZ), (-FX, y, -FZ))
    box(c, 'wall', (X1 + .03, H + .1, 0), (.08, .36, 2 * Z + .1), .004)

CHX = [-3.55, -2.08, -.61, .86, 2.33]
def chevron(c, x, zw, s, d=1, top=2.62, elbow=1.42, bot=.22, w=.60, axis='x'):
    """chevron de réglettes : haut, coude vers l'avant, bas ; s = sens vers l'intérieur"""
    off = zw + s * .045
    pt = (lambda u, y: (x + d * u, y, off)) if axis == 'x' else (lambda u, y: (off, y, x + d * u))
    A, B, C = pt(0, top), pt(w, elbow), pt(0, bot)
    for a, b in ((A, B), (B, C)):
        a, b = Vector(a), Vector(b); m = a.lerp(b, .5)
        tube(c, 'eChev', a, m, .017); tube(c, 'eChev', m, b, .017)
        # dos de la réglette
        n = Vector((0, 0, -s)) if axis == 'x' else Vector((-s, 0, 0))
        cyl(c, 'tube', a + n * .018, b + n * .018, .017, seg=8)
    e = Vector(A) + Vector((-.05 * d, .06, -s * .038) if axis == 'x' else (-s * .038, .06, -.05 * d))
    nn = Vector((0, 0, s * .012)) if axis == 'x' else Vector((s * .012, 0, 0))
    cyl(c, 'disc', e, e + nn, .075, seg=24)
def flood(c, x, zw, s):
    y = 2.58
    box(c, 'flood', (x, y, zw + s * .10), (.22, .165, .035), .008, R=Matrix.Rotation(math.radians(-24 * s), 3, 'X').transposed())
    box(c, 'eFlood', (x, y - .008, zw + s * .12), (.17, .105, .006), 0, R=Matrix.Rotation(math.radians(-24 * s), 3, 'X').transposed())
    box(c, 'black', (x, y + .02, zw + s * .04), (.03, .05, .09), .003)
    cyl(c, 'disc', (x + .06, y + .12, zw + s * .004), (x + .06, y + .12, zw + s * .016), .07, seg=24)

def bottle(c, p, h=.26, r=.036, mat='white', lab='labelK', spray=False):
    x, y, z = p
    lathe(c, mat, p, [(r * .96, 0), (r, .008), (r, h * .72), (r * .82, h * .80), (r * .4, h * .86), (r * .4, h * .9)], 14)
    lathe(c, lab, (x, y + h * .2, z), [(r * 1.015, 0), (r * 1.015, h * .36)], 14)
    if spray:
        lathe(c, 'red' if lab == 'labelR' else 'black', (x, y + h * .9, z), [(r * .45, 0), (r * .45, .03)], 10)
        box(c, 'red' if lab == 'labelR' else 'black', (x + .012, y + h * .9 + .045, z), (.075, .03, .024), .006)
        box(c, 'black', (x + .032, y + h * .9 + .015, z), (.008, .045, .012), .002)
    else: lathe(c, 'black' if lab != 'labelK' else 'labelO', (x, y + h * .9, z), [(r * .5, 0), (r * .5, .028), (r * .3, .034)], 12)

def shelfbox(c, x, y, z, w=.46, h=.36, d=.13):
    t = .014
    for (cx, cy, sx, sy) in ((0, -h / 2, w, t), (0, h / 2, w, t), (-w / 2, 0, t, h), (w / 2, 0, t, h)):
        box(c, 'shelf', (x + d / 2, y + cy, z + cx), (d, sy, sx), .002)
    box(c, 'shelf', (x + .004, y, z), (.008, h, w), 0)

def walls():
    # murs latéraux (vus de l'intérieur seulement)
    quad('wR', 'wall', (X0, 0, Z), (X1, 0, Z), (X1, H + .2, Z), (X0, H + .2, Z), 8, 4) if False else None
    quad('wL', 'wall', (X0, 0, -Z), (X1, 0, -Z), (X1, H + .2, -Z), (X0, H + .2, -Z), 8, 4)
    quad('wR', 'wall', (X1, 0, Z), (X0, 0, Z), (X0, H + .2, Z), (X1, H + .2, Z), 8, 4)
    quad('wE', 'wall', (X0, 0, Z), (X0, 0, -Z), (X0, H + .2, -Z), (X0, H + .2, Z), 6, 4)
    for x in CHX:
        chevron('wL', x, -Z, 1); chevron('wR', x, Z, -1)
    for x in [-2.82, -1.35, .12, 1.59, 3.06]:
        flood('wL', x, -Z, 1); flood('wR', x, Z, -1)
    for w, z in (('wL', -Z + .012), ('wR', Z - .012)): box(w, 'black', ((X0 + X1) / 2, .04, z), (X1 - X0, .08, .02), .003)
    # mur du fond : fenêtre PVC, volet roulant, plaque, étagères, deux demi-chevrons en miroir
    c = 'wE'; x = X0; wz, wy, ww, wh = .05, 1.56, 1.26, 1.14
    for dz, dy, sz, sy in ((0, wh / 2, ww + .12, .07), (0, -wh / 2, ww + .12, .07), (-ww / 2, 0, .07, wh), (ww / 2, 0, .07, wh), (0, 0, .11, wh)):
        box(c, 'pvc', (x + .035, wy + dy, wz + dz), (.07, sy, sz), .006)
    for s in (-1, 1):
        cz = wz + s * ww / 4
        for dz, dy, sz, sy in ((0, wh / 2 - .07, ww / 2 - .08, .06), (0, -wh / 2 + .07, ww / 2 - .08, .06), (-(ww / 4 - .07), 0, .06, wh - .1), (ww / 4 - .07, 0, .06, wh - .1)):
            box(c, 'pvc', (x + .055, wy + dy, cz + dz), (.05, sy, sz), .008)
        quad(c, 'shutter', (x + .012, wy - wh / 2 + .28, cz + ww / 4 - .1), (x + .012, wy - wh / 2 + .28, cz - ww / 4 + .1), (x + .012, wy + wh / 2 - .1, cz - ww / 4 + .1), (x + .012, wy + wh / 2 - .1, cz + ww / 4 - .1))
        quad(c, 'eDay', (x + .010, wy - wh / 2 + .1, cz + ww / 4 - .1), (x + .010, wy - wh / 2 + .1, cz - ww / 4 + .1), (x + .010, wy - wh / 2 + .28, cz - ww / 4 + .1), (x + .010, wy - wh / 2 + .28, cz + ww / 4 - .1))
    box(c, 'pvc', (x + .1, wy + wh / 2 + .13, wz), (.2, .2, ww + .16), .012)          # coffre du volet
    cyl(c, 'white', (x + .1, wy + wh / 2 + .02, wz - ww / 2 - .05), (x + .1, .95, wz - ww / 2 - .06), .007, seg=8)
    box(c, 'alu', (x + .09, wy - .08, wz), (.02, .12, .02), .004)
    box(c, 'plaque', (x + .018, wy + wh / 2 + .40, wz + .02), (.02, .28, .42), .003)
    for s in (-1, 1): chevron(c, wz + s * .92, X0, 1, d=s, top=2.55, elbow=1.42, bot=.3, w=.52, axis='z')
    # étagères (photos 2 et 3)
    shelfbox(c, x, 1.68, 2.25); [bottle(c, (x + .07, 1.51, 2.12 + i * .12), .27, .043, 'silver', 'labelO') for i in range(3)]
    shelfbox(c, x, 1.28, 1.72 - .1); [bottle(c, (x + .07, 1.11, 1.46 + i * .1), .25, .037, 'white', 'labelR' if i < 2 else 'labelK') for i in range(4)]
    shelfbox(c, x, 1.66, -2.42, .4, .34); [box(c, m, (x + .07, 1.49 + h / 2 + .008, -2.55 + i * .065), (.06, h, .045), .004) for i, (m, h) in enumerate([('white', .13), ('black', .16), ('silver', .11), ('white', .15), ('black', .12)])]
    box(c, 'yellow', (x + .075, 1.66 + .17 + .075, -2.40), (.12, .13, .27), .004)
    box(c, 'black', (x + .1, 1.60, -1.72), (.18, .03, .62), .008); box(c, 'black', (x + .03, 1.42, -1.72), (.03, .4, .5), .006)
    cyl(c, 'black', (x + .13, 1.38, -1.98), (x + .13, 1.38, -1.46), .045); cyl(c, 'silver', (x + .13, 1.38, -2.02), (x + .13, 1.38, -1.42), .018)
    # enrouleur orange, polisseuses suspendues (mur droit, près de l'angle)
    c = 'wR'; z = Z
    box(c, 'orange', (-3.95, 2.02, z - .09), (.2, .34, .16), .035, seg=4); box(c, 'black', (-3.95, 2.13, z - .175), (.09, .05, .02), .006)
    path(c, 'black', [(-3.95, 1.86, z - .1), (-3.96, 1.6, z - .09), (-3.93, 1.3, z - .1), (-3.9, 1.12, z - .09)], .005)
    box(c, 'shelf', (-3.78, 1.38, z - .02), (.5, .06, .03), .004)
    for i, (m, dx) in enumerate((('blue', 0), ('white', .2))):
        px = -3.86 + dx
        cyl(c, m, (px, 1.34, z - .09), (px, 1.02, z - .09), .038, .032, seg=16, bev=.006); cyl(c, 'black', (px, 1.02, z - .09), (px, .93, z - .09), .045, .03, seg=16); cyl(c, 'black', (px - .0, .93, z - .09), (px, .91, z - .09), .075, seg=24); cyl(c, 'yellow', (px, .91, z - .09), (px, .885, z - .09), .078, seg=24)
        path(c, 'black', [(px, 1.34, z - .09), (px + .06, 1.47, z - .1), (px + .16, 1.3, z - .11), (px + .1, 1.1, z - .1), (px + .02, 1.25, z - .12)], .005)

def hangar():
    c = 'hang'
    a, b = X1 + .07, HX
    quad(c, 'clad', (a, 0, HZ0), (b, 0, HZ0), (b, HH, HZ0), (a, HH, HZ0), 6, 4)
    quad(c, 'clad', (b, 0, HZ1), (a, 0, HZ1), (a, HH, HZ1), (b, HH, HZ1), 6, 4)
    quad(c, 'clad', (a, HH, HZ0), (b, HH, HZ0), (b, HH, HZ1), (a, HH, HZ1), 6, 6)
    d0, d1, dh = -2.35, 2.25, 4.0                          # la porte sectionnelle, ouverte
    quad(c, 'clad', (b, 0, HZ0), (b, 0, d0), (b, HH, d0), (b, HH, HZ0), 1, 4); quad(c, 'clad', (b, 0, d1), (b, 0, HZ1), (b, HH, HZ1), (b, HH, d1), 4, 4); quad(c, 'clad', (b, dh, d0), (b, dh, d1), (b, HH, d1), (b, HH, d0), 4, 1)
    quad(c, 'wall', (a, 0, HZ1), (a, 0, Z + .08), (a, HH, Z + .08), (a, HH, HZ1), 3, 4); quad(c, 'wall', (a, H + .28, Z + .08), (a, H + .28, HZ0), (a, HH, HZ0), (a, HH, Z + .08), 5, 2)
    quad(c, 'wall', (a, 0, -Z), (a, 0, HZ0), (a, H + .28, HZ0), (a, H + .28, -Z))
    for z in (d0, d1): box(c, 'steel', (b - .06, dh / 2, z), (.12, dh, .14), .006)
    box(c, 'steel', (b - .06, dh + .05, (d0 + d1) / 2), (.12, .12, d1 - d0 + .14), .006)
    for i in range(4): box(c, 'bin', (b - .5 - i * .52, dh + .28, (d0 + d1) / 2), (.5, .045, d1 - d0 - .1), .01)
    # portique acier, lisses et croix de contreventement
    def ipe(x, z, h, s):
        box(c, 'steel', (x, h / 2, z), (.012, h, .2), .002); box(c, 'steel', (x, h / 2, z - .1), (.16, h, .014), .003); box(c, 'steel', (x, h / 2, z + .1), (.16, h, .014), .003)
    for x in (a + .35, 7.75, b - .2):
        ipe(x, HZ0 + .16, HH, 1); ipe(x, HZ1 - .16, HH, -1); box(c, 'steel', (x, HH - .16, (HZ0 + HZ1) / 2), (.16, .3, HZ1 - HZ0), .006)
    for s, z in ((1, HZ0 + .07), (-1, HZ1 - .07)):
        for y in (1.55, 3.05, 4.4): box(c, 'steel', ((a + b) / 2, y, z), (b - a, .1, .05), .004)
        for x0, x1 in ((a + .4, 7.7), (7.8, b - .25)):
            for q in ((x0, .05, x1, HH - .3), (x1, .05, x0, HH - .3)): cyl(c, 'steel', (q[0], q[1], z + s * .05), (q[2], q[3], z + s * .05), .018, seg=8)
    box(c, 'orange', (b - .1, 1.45, d0 - .3), (.09, .2, .13), .012); box(c, 'white', (b - .1, 2.1, d0 - .33), (.05, .3, .2), .01)
    # seaux jaunes, échelle télescopique
    for x, z, r, h in ((9.9, -2.75, .15, .36), (9.55, -2.9, .15, .36), (10.2, -2.95, .11, .24)):
        lathe(c, 'yellow', (x, 0, z), [(r * .86, 0), (r, h), (r * 1.06, h), (r * 1.06, h + .02)], 24)
    for s in (0, .4):
        cyl(c, 'alu', (8.35 + s, 0, -2.75), (8.2 + s, .95, -3.2), .028, seg=10)
    for i in range(8): t = .08 + i * .115; cyl(c, 'black', (8.35 - .15 * t, .95 * t, -2.75 - .45 * t), (8.75 - .15 * t, .95 * t, -2.75 - .45 * t), .02, seg=8)
    # dehors, jour gris-clair
    quad(c, 'eDay', (b + .6, -.2, d0 - 2.5), (b + .6, -.2, d1 + 2.5), (b + .6, dh + 1.2, d1 + 2.5), (b + .6, dh + 1.2, d0 - 2.5))

def floor():
    # dalles clipsées de 40 cm : fond noir, cadre jaune (2 dalles de large) autour de la voiture
    xs = [X0, -3.6, -2.8, 2.8, 3.6, X1 + .07]; zs = [-Z, -2.0, -1.2, 1.2, 2.0, Z]
    for i in range(5):
        for j in range(5):
            ring = (i in (1, 3) and 1 <= j <= 3) or (j in (1, 3) and 1 <= i <= 3)
            quad('floor', 'fyellow' if ring else 'fblack', (xs[i], 0, zs[j + 1]), (xs[i + 1], 0, zs[j + 1]), (xs[i + 1], 0, zs[j]), (xs[i], 0, zs[j]))
    quad('floor', 'concrete', (X1 + .07, -.0, HZ1), (HX + .6, -.0, HZ1), (HX + .6, -.0, HZ0), (X1 + .07, -.0, HZ0))

def props():
    c = 'props'
    # le pont ciseaux bleu, sous la voiture
    for s in (-1, 1):
        z = s * .66
        box(c, 'blue', (0, .075, z), (1.55, .085, .5), .01)
        for e in (-1, 1):
            bm = bmesh.new(); L = .42
            v = [bm.verts.new(p) for p in ((0, .117, -.25), (0, .117, .25), (e * L, .006, .25), (e * L, .006, -.25), (0, .03, -.25), (0, .03, .25), (e * L, 0, .25), (e * L, 0, -.25))]
            for f in ((0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (2, 6, 7, 3), (1, 5, 6, 2), (3, 7, 4, 0)): bm.faces.new([v[i] for i in (f if e > 0 else f[::-1])])
            add(c, from_bm(bm), 'blue', SW @ Matrix.Translation((e * .775, 0, z)))
        for e in (-1, 1): box(c, 'hazard', (e * .52, .078, z + s * .253), (.34, .05, .006), 0)
    # servante rouge à trois plateaux et pulvérisateurs (photo 4, arrière gauche)
    tx, tz = -3.45, -2.42
    for y in (.16, .52, .88):
        box(c, 'red', (tx, y, tz), (.72, .02, .40), .004)
        for dx, dz, sx, sz in ((0, .2, .72, .012), (0, -.2, .72, .012), (.36, 0, .012, .4), (-.36, 0, .012, .4)): box(c, 'red', (tx + dx, y + .035, tz + dz), (sx, .07, sz), .003)
    for dx in (-.34, .34):
        for dz in (-.18, .18): box(c, 'black', (tx + dx, .5, tz + dz), (.03, .84, .03), .003); lathe(c, 'rubber', (tx + dx, 0, tz + dz), [(.02, .0), (.045, .02), (.045, .07), (.02, .09)], 14)
    for i, (dx, dz, l) in enumerate(((-.24, .06, 'labelR'), (-.12, .1, 'labelK'), (0, .04, 'labelR'), (.13, .09, 'labelK'), (-.18, -.08, 'labelK'), (.02, -.1, 'labelR'), (.2, -.07, 'labelK'))): bottle(c, (tx + dx, .892, tz + dz), .25, .042, 'white', l, True)
    for i in range(4): box(c, 'cloth' if i % 2 else 'cloth2', (tx - .18, .545 + i * .026, tz), (.26, .024, .28), .011, seg=3)
    cyl(c, 'black', (tx + .1, .58, tz + .02), (tx + .3, .60, tz - .03), .035, bev=.006); cyl(c, 'black', (tx + .1, .575, tz + .02), (tx + .1, .535, tz + .02), .07); cyl(c, 'yellow', (tx + .1, .55, tz + .02), (tx + .1, .532, tz + .02), .072)
    # poubelle grise à couvercle jaune (photo 3)
    bx, bz = -4.08, 1.75
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: k = .5 if v.co.y > 0 else .42; v.co.x *= k * 2 * .30; v.co.z *= k * 2 * .40; v.co.y *= .56
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.025, segments=3, affect='EDGES'); add(c, from_bm(bm), 'bin', SW @ Matrix.Translation((bx, .29, bz)), True)
    box(c, 'yellow', (bx, .595, bz), (.33, .05, .43), .02, seg=3)
    # caisse à outils souple bleue (photo 2)
    gx, gz = 2.7, 2.6
    box(c, 'bag', (gx, .13, gz), (.46, .24, .25), .035, seg=3); box(c, 'black', (gx, .04, gz), (.47, .07, .26), .02); path(c, 'black', [(gx - .2, .25, gz), (gx - .14, .4, gz), (gx + .14, .4, gz), (gx + .2, .25, gz)], .013)
    for i, m in enumerate(('red', 'black', 'silver', 'black', 'yellow')): cyl(c, m, (gx - .14 + i * .07, .22, gz + (.03 if i % 2 else -.04)), (gx - .15 + i * .072, .36, gz + (.05 if i % 2 else -.06)), .013, seg=8)

    # tuyau d'alimentation du pont, posé au sol
    path(c, 'rubber', [(.35, .1, .95), (.5, .05, 1.25), (.25, .016, 1.7), (-.7, .016, 2.05), (-1.9, .016, 2.3), (-2.9, .016, 2.75), (-3.3, .05, 2.98)], .015, res=14)
    cyl(c, 'silver', (.33, .1, .9), (.37, .1, 1.0), .019)

ceiling(); walls(); hangar(); floor(); props()

# un objet par zone, les matières gardées par face
joined = {}
for c, obs in chunks.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = c; joined[c] = o
def power(hexa=0, vio=0, chev=0, flood=0, day=0):
    # puissances d'émission ajustées pour ressembler aux photos
    for n, k in (('eHex', hexa * 26), ('eVio', vio * 75), ('eChev', chev * 15), ('eFlood', flood * 42), ('eDay', day * 5)):
        bm_mats[n].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = k
print('objets', {k: len(o.data.polygons) for k, o in joined.items()})
