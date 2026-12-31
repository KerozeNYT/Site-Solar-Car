"""
The night of the window tint scene (src/templates/scenes/teinte.js): a village street seen from the back
seat, through the rear window, reversing lights on. A stone house, a lantern, a lit window and its cat, a
bicycle leaning on the wall, wet cobbles; around it, the enamel, the heating wires, the head rests.

    python scripts/teinte-rue.py rue-p.png 780 1120 150 f=1120 hz=480               (phones, upright)
    python scripts/teinte-rue.py rue-g.png 1920 1200 90 f=1710 px=1267 hz=560        (wide screens)
    python scripts/teinte-rue.py masque-p.png 780 1120 24 f=1120 hz=480 masque=1     (the opening alone, in white:
    python scripts/teinte-rue.py masque-g.png 1920 1200 24 f=1710 px=1267 hz=560 masque=1       the film's exact shape)
    python3 scripts/teinte-fonds.py <their folder>                                   (the web files)

Output, width, height, samples; then the lens: focal length, principal point and horizon, in pixels; the other
words (`recul`, `lampW`, `ciel`...) set the lights. Runs in Blender's own Python, or with the module `bpy` 4.2
or later. A made-up street and a computed picture, said so on the page (« Simulation »).
"""
import bpy, bmesh, math, os, random, sys, time
from mathutils import Vector, Matrix

random.seed(37)
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
OUT, RW, RH, SPP = args[0], int(args[1]), int(args[2]), int(args[3])
o = dict(a.split('=') for a in args[4:])
fl = lambda k, d: float(o.get(k, d))
FPX, PX, HZ = fl('f', 1120), fl('px', RW / 2), fl('hz', RH * .5)
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
def mat(n, c, r=.5, metal=0, emit=None, k=0, coat=0):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = metal; b.inputs['Coat Weight'].default_value = coat
    if emit: b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = k
    return m
def link(m, scale, bump, dist, lo=None, hi=None, c0=None, c1=None, det=8, obj=True, stretch=(1, 1, 1), mix=None):
    """noise on a matter: relief, colour, roughness"""
    nt = m.node_tree; b = nt.nodes['Principled BSDF']; tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch
    nt.links.new(tc.outputs['Object' if obj else 'Generated'], mp.inputs['Vector'])
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = det; n.inputs['Roughness'].default_value = .62; nt.links.new(mp.outputs['Vector'], n.inputs['Vector'])
    if bump:
        bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = dist
        prev = b.inputs['Normal'].links[0].from_socket if b.inputs['Normal'].links else None
        if prev: nt.links.new(prev, bp.inputs['Normal'])
        nt.links.new(n.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    if lo is not None:
        r = nt.nodes.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = .35; r.inputs['From Max'].default_value = .65; r.inputs['To Min'].default_value = lo; r.inputs['To Max'].default_value = hi; nt.links.new(n.outputs['Fac'], r.inputs['Value']); nt.links.new(r.outputs['Result'], b.inputs['Roughness'])
    if c0:
        r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .32; r.color_ramp.elements[0].color = (*c0, 1); r.color_ramp.elements[1].position = .68; r.color_ramp.elements[1].color = (*c1, 1); nt.links.new(n.outputs['Fac'], r.inputs['Fac'])
        if mix:   # tint of each block, times the noise
            inf = nt.nodes.new('ShaderNodeObjectInfo'); q = nt.nodes.new('ShaderNodeValToRGB'); e = q.color_ramp.elements; e[0].color = (*mix[0], 1); e[1].color = (*mix[1], 1); nt.links.new(inf.outputs['Random'], q.inputs['Fac'])
            x = nt.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; nt.links.new(r.outputs['Color'], x.inputs[6]); nt.links.new(q.outputs['Color'], x.inputs[7]); nt.links.new(x.outputs[2], b.inputs['Base Color'])
        else: nt.links.new(r.outputs['Color'], b.inputs['Base Color'])
def obj(me, m, smooth=False, at=(0, 0, 0)):
    ob = bpy.data.objects.new('o', me); S.collection.objects.link(ob); ob.location = at; me.materials.append(m)
    for p in me.polygons: p.use_smooth = smooth
    return ob
def mesh(bm):
    me = bpy.data.meshes.new('m'); bm.normal_update(); bm.to_mesh(me); bm.free(); return me
def box(m, c, s, bev=.0, seg=3, smooth=None):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=s, verts=bm.verts)
    if bev: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bev, segments=seg, affect='EDGES', profile=.6)
    return obj(mesh(bm), m, bool(bev) if smooth is None else smooth, c)
def cyl(m, a, b, r, seg=32):
    a, b = Vector(a), Vector(b); bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=(b - a).length)
    ob = obj(mesh(bm), m, True); ob.matrix_world = Matrix.Translation((a + b) / 2) @ (b - a).to_track_quat('Z', 'Y').to_matrix().to_4x4(); return ob

# ---------------------------------------------------------------- outside: a village street
FY = fl('fy', 9.6)
stone = mat('tuffeau', (.6, .52, .4), .9)
link(stone, 5, .35, .02, c0=(.50, .44, .34), c1=(.78, .72, .60), mix=((.74, .70, .64), (1, .985, .955)))
link(stone, 55, .7, .006); link(stone, 1.8, .3, .04)
cut = mat('taille', (.70, .64, .53), .8); link(cut, 9, .22, .01, c0=(.58, .52, .42), c1=(.80, .75, .64)); link(cut, 80, .4, .004)
mortar = mat('joint', (.36, .32, .25), .95); link(mortar, 40, .6, .006)
base = mat('soubassement', (.30, .27, .23), .85); link(base, 12, .5, .02, c0=(.16, .145, .12), c1=(.40, .36, .30))
wood = mat('porte', (.018, .055, .045), .38, coat=.25); link(wood, 30, .10, .003, stretch=(1, 1, .12))
paint = mat('volet', (.16, .215, .235), .5); link(paint, 40, .15, .003, stretch=(1, 1, .2))
joinery = mat('menuiserie', (.62, .59, .52), .45)
iron = mat('fer', (.012, .012, .014), .42, .6); zinc = mat('zinc', (.30, .32, .34), .38, .85)
brass = mat('laiton', (.55, .36, .12), .28, 1)
DOOR, WIN = (-2.62, -1.50, 0, 2.42), (1.46, 2.62, 1.02, 2.58)
openings = [(DOOR[0] - .17, DOOR[1] + .17, -1, DOOR[3] + .26), (WIN[0] - .15, WIN[1] + .15, WIN[2] - .13, WIN[3] + .24)]
bh, bw = .335, .64
for j in range(1, 19):
    z0, z1 = .12 + j * bh, .12 + (j + 1) * bh
    gaps = sorted((p[0], p[1]) for p in openings if p[2] < z1 - .02 and p[3] > z0 + .02)
    spans, x = [], -7.0
    for g in gaps: spans.append((x, g[0])); x = g[1]
    spans.append((x, 7.0))
    for s0, s1 in spans:
        cuts = [s0] + [k * bw + (bw / 2 if j % 2 else 0) + random.uniform(-.09, .09) for k in range(-12, 13)] + [s1]; cuts = [q for q in cuts if s0 <= q <= s1]
        cuts = [q for i, q in enumerate(cuts) if i in (0, len(cuts) - 1) or (q - s0 > .16 and s1 - q > .16)]
        for u, v in zip(cuts, cuts[1:]):
            ob = box(stone, ((u + v) / 2, FY + .1 + random.uniform(-.004, .004), (z0 + z1) / 2), (v - u - .011, .2, bh - .011), .010, 2); ob.rotation_euler = (random.uniform(-.004, .004), 0, random.uniform(-.005, .005))
def pane(m, x0, x1, z0, z1, y, d): return box(m, ((x0 + x1) / 2, y, (z0 + z1) / 2), (x1 - x0, d, z1 - z0))
# behind the joints: mortar everywhere but in the openings
for x0, x1, z0, z1 in ((-7, DOOR[0] - .1, 0, 6.4), (DOOR[0] - .1, DOOR[1] + .1, DOOR[3] + .1, 6.4), (DOOR[1] + .1, WIN[0] - .1, 0, 6.4), (WIN[0] - .1, WIN[1] + .1, 0, WIN[2] - .05), (WIN[0] - .1, WIN[1] + .1, WIN[3] + .1, 6.4), (WIN[1] + .1, 7, 0, 6.4)): pane(mortar, x0, x1, z0, z1, FY + .112, .2)
for u, v in ((-7, DOOR[0] - .17), (DOOR[1] + .17, 7)):
    x = u
    while x < v - .05: w = min(random.uniform(.8, 1.1), v - x); box(base, (x + w / 2, FY + .06, .23), (w - .012, .2, .46), .014, 2); x += w
# door: dressed stone around it, a step, panels, a knob, the number of the house
for s, x in ((-1, DOOR[0]), (1, DOOR[1])):
    for k in range(4): w = .17 if k % 2 else .26; box(cut, (x + s * w / 2, FY + .075, .30 + k * .56 + .10), (w - .006, .24, .552), .010, 2)
box(cut, ((DOOR[0] + DOOR[1]) / 2, FY + .07, DOOR[3] + .10), (DOOR[1] - DOOR[0] + .50, .25, .33), .012, 2)
box(cut, ((DOOR[0] + DOOR[1]) / 2, FY - .12, .22), (DOOR[1] - DOOR[0] + .3, .42, .15), .02, 3)
dx = (DOOR[0] + DOOR[1]) / 2; dw = DOOR[1] - DOOR[0]
box(wood, (dx, FY + .20, 1.36), (dw, .05, 2.14), .004)
for z0, z1 in ((.42, 1.12), (1.24, 1.42), (1.54, 2.32)):
    for s in (-1, 1): box(wood, (dx + s * dw * .225, FY + .172, (z0 + z1) / 2), (dw * .34, .022, z1 - z0), .010, 3)
bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=12, radius=.034); obj(mesh(bm), brass, True, (dx + dw * .40, FY + .12, 1.30)); box(brass, (dx, FY + .155, 1.33), (.24, .012, .055), .004)
blue = mat('email', (.012, .040, .16), .18, coat=.8); white = mat('blanc', (.85, .86, .86), .3)
box(blue, (DOOR[0] - .42, FY - .012, 2.02), (.20, .014, .145), .005, 2)
cu = bpy.data.curves.new('no', 'FONT'); cu.body = '37'; cu.size = .125; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.extrude = .002; ob = bpy.data.objects.new('no', cu); S.collection.objects.link(ob); cu.materials.append(white); ob.location = (DOOR[0] - .42, FY - .021, 2.02); ob.rotation_euler = (math.radians(90), 0, 0)
# the lit window: warm curtains, small panes, someone's cat
wx, ww_, wz, wh_ = (WIN[0] + WIN[1]) / 2, WIN[1] - WIN[0], (WIN[2] + WIN[3]) / 2, WIN[3] - WIN[2]
glow = bpy.data.materials.new('rideau'); glow.use_nodes = True; nt = glow.node_tree; nt.nodes.clear(); out = nt.nodes.new('ShaderNodeOutputMaterial'); em = nt.nodes.new('ShaderNodeEmission'); tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 1, .06)
wv = nt.nodes.new('ShaderNodeTexWave'); wv.inputs['Scale'].default_value = 2.9; wv.inputs['Distortion'].default_value = 5.5; wv.inputs['Detail'].default_value = 2; sep = nt.nodes.new('ShaderNodeSeparateXYZ'); rp = nt.nodes.new('ShaderNodeValToRGB'); e = rp.color_ramp.elements
e[0].position = .05; e[0].color = (.62, .24, .055, 1); e[1].position = .95; e[1].color = (1, .60, .23, 1); mm = nt.nodes.new('ShaderNodeMath'); mm.operation = 'MULTIPLY_ADD'; mm.inputs[1].default_value = .55; ad = nt.nodes.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; ad.inputs[1].default_value = .28; ad.inputs[2].default_value = .20
nt.links.new(tc.outputs['Object'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], wv.inputs['Vector']); nt.links.new(tc.outputs['Object'], sep.inputs['Vector']); nt.links.new(sep.outputs['Z'], ad.inputs[0]); nt.links.new(wv.outputs['Fac'], mm.inputs[0]); nt.links.new(ad.outputs['Value'], mm.inputs[2]); nt.links.new(mm.outputs['Value'], rp.inputs['Fac']); nt.links.new(rp.outputs['Color'], em.inputs['Color']); em.inputs['Strength'].default_value = fl('fen', 2.3); nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
box(glow, (wx, FY + .40, wz), (ww_ + .2, .01, wh_ + .2))
for s in (-1, 1): box(cut, (wx + s * (ww_ / 2 + .075), FY + .08, wz), (.15, .25, wh_ + .02), .010, 2)
box(cut, (wx, FY + .07, WIN[3] + .12), (ww_ + .42, .26, .235), .012, 2); box(cut, (wx, FY - .03, WIN[2] - .06), (ww_ + .36, .42, .115), .02, 3)
for s in (-1, 1): box(joinery, (wx + s * (ww_ / 2 - .03), FY + .17, wz), (.06, .06, wh_), .006); box(joinery, (wx + s * .036, FY + .165, wz), (.062, .055, wh_), .006); box(joinery, (wx, FY + .17, wz + s * (wh_ / 2 - .035)), (ww_, .06, .07), .006)
for k in (-1, 1): box(joinery, (wx, FY + .17, wz + k * wh_ / 6), (ww_, .03, .030), .004)
cat = mat('chat', (.01, .008, .008), .9); cx, cz = wx + ww_ * .27, WIN[2] + .05
for (px_, pz_, a, b_) in ((0, .115, .082, .125), (.012, .275, .056, .052)):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=1); bmesh.ops.scale(bm, vec=(a, .05, b_), verts=bm.verts); obj(mesh(bm), cat, True, (cx + px_, FY + .30, cz + pz_))
for s in (-1, 1): bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=12, radius1=.022, radius2=.002, depth=.05); obj(mesh(bm), cat, True, (cx + .012 + s * .032, FY + .30, cz + .335))
def tube(m, pts, r, res=4):
    cu = bpy.data.curves.new('t', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = res; sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts) - 1); cu.resolution_u = 10
    for bp, p in zip(sp.bezier_points, pts): bp.co = p; bp.handle_left_type = bp.handle_right_type = 'AUTO'
    ob = bpy.data.objects.new('t', cu); S.collection.objects.link(ob); cu.materials.append(m); return ob
tube(cat, [(cx - .06, FY + .29, cz + .02), (cx - .14, FY + .29, cz + .035), (cx - .17, FY + .29, cz + .12)], .013)
# shutters folded back against the wall
for s in (-1, 1):
    vx = wx + s * (ww_ / 2 + .15 + .29)
    for q in (-1, 1): box(paint, (vx + q * .245, FY - .035, wz), (.07, .035, wh_ + .02), .005)
    for z in (-1, 0, 1): box(paint, (vx, FY - .035, wz + z * (wh_ / 2 - .03)), (.52, .034, .08), .005)
    for k in range(26):
        z = WIN[2] + .06 + k * (wh_ - .12) / 25; ob = box(paint, (vx, FY - .035, z), (.43, .008, .052)); ob.rotation_euler = (math.radians(38), 0, 0)
    for z in (-1, 1): box(iron, (vx - s * .16, FY - .058, wz + z * .52), (.34, .008, .028), .002)
# a pot of geraniums on the sill
pot = mat('pot', (.30, .10, .045), .8); leaf = mat('feuille', (.018, .055, .016), .7); petal = mat('fleur', (.52, .02, .03), .6)
gx, gy, gz = WIN[0] + .24, FY - .14, WIN[2]
bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=32, radius1=.062, radius2=.088, depth=.14); obj(mesh(bm), pot, True, (gx, gy, gz + .07))
for k in range(70):
    t_, u_ = random.uniform(0, 6.283), random.random() ** .5; bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=random.uniform(.020, .034)); bmesh.ops.scale(bm, vec=(1, .8, .5), verts=bm.verts); obj(mesh(bm), petal if k % 4 == 0 else leaf, True, (gx + .13 * u_ * math.cos(t_), gy + .09 * u_ * math.sin(t_), gz + .16 + .10 * random.random() + (.05 if k % 4 == 0 else 0)))
# the lantern
lx, lz = fl('lx', -.86), fl('lz', 2.66); ly = FY - .34
lampm = mat('verre', (0, 0, 0), .5, emit=(1, .62, .27), k=fl('lamp', 34))
box(lampm, (lx, ly, lz), (.10, .10, .17), .03, 3)
for a in (-1, 1):
    for b_ in (-1, 1): cyl(iron, (lx + a * .062, ly + b_ * .062, lz - .125), (lx + a * .092, ly + b_ * .092, lz + .125), .0065, 8)
box(iron, (lx, ly, lz - .135), (.145, .145, .02), .003); bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=4, radius1=.165, radius2=.03, depth=.12); ob = obj(mesh(bm), iron, False, (lx, ly, lz + .19)); ob.rotation_euler = (0, 0, math.radians(45))
tube(iron, [(lx, FY - .01, lz + .02), (lx, FY - .10, lz + .30), (lx, FY - .30, lz + .40), (lx, ly, lz + .25)], .010); box(iron, (lx, FY - .008, lz + .04), (.05, .016, .26), .003)
L = bpy.data.lights.new('l', 'POINT'); L.energy = fl('lampW', 330); L.color = (1, .66, .34); L.shadow_soft_size = .05; ob = bpy.data.objects.new('l', L); S.collection.objects.link(ob); ob.location = (lx, ly - .02, lz); ob.visible_camera = False
L = bpy.data.lights.new('f', 'AREA'); L.energy = fl('fenW', 34); L.color = (1, .60, .26); L.shape = 'RECTANGLE'; L.size, L.size_y = ww_, wh_; ob = bpy.data.objects.new('f', L); S.collection.objects.link(ob); ob.location = (wx, FY - .02, wz); ob.rotation_euler = (math.radians(-90), 0, 0); ob.visible_camera = False; ob.visible_glossy = False
# the bicycle, leaning: the film's edge will pass across it
rubber = mat('pneu', (.010, .010, .011), .75); chrome = mat('chrome', (.72, .73, .75), .18, 1); frame = mat('cadre', (.24, .012, .014), .25, .2, coat=.8); saddle = mat('selle', (.11, .045, .018), .5)
bike = bpy.data.objects.new('velo', None); S.collection.objects.link(bike); old = set(bpy.data.objects)
def tor(m, c, R_, r): bpy.ops.mesh.primitive_torus_add(major_segments=96, minor_segments=14, major_radius=R_, minor_radius=r, location=c, rotation=(math.radians(90), 0, 0)); ob = bpy.context.object; ob.data.materials.append(m); [setattr(p, 'use_smooth', True) for p in ob.data.polygons]
R0, F0, BB, ST, HT, HB = (0, 0, .345), (1.04, 0, .345), (.44, 0, .29), (.30, 0, .84), (.80, 0, .90), (.845, 0, .74)
for h in (R0, F0):
    tor(rubber, h, .335, .017); tor(chrome, h, .312, .010); cyl(chrome, (h[0], -.035, h[2]), (h[0], .035, h[2]), .018, 16)
    for k in range(28): a = 2 * math.pi * k / 28; cyl(chrome, (h[0], (.02 if k % 2 else -.02), h[2]), (h[0] + .31 * math.cos(a), 0, h[2] + .31 * math.sin(a)), .0011, 5)
    tube(frame, [(h[0] + .365 * math.cos(math.radians(d_)), 0, h[2] + .365 * math.sin(math.radians(d_))) for d_ in range(-10 if h is R0 else 20, 200 if h is R0 else 185, 25)], .009)
for a, b_, r in ((ST, (.31, 0, .80), .016), (ST, BB, .015), (ST, HT, .0135), (HB, BB, .0165), (HT, HB, .018)): cyl(frame, a, b_, r, 16)
for s in (-1, 1): cyl(frame, (R0[0], s * .05, R0[2]), (BB[0], s * .03, BB[2]), .009, 10); cyl(frame, (R0[0], s * .05, R0[2]), (ST[0], s * .02, ST[2] - .03), .0075, 10); tube(frame, [(HB[0], s * .03, HB[2]), (.93, s * .045, .50), (F0[0], s * .05, F0[2])], .010); cyl(iron, (BB[0], s * .02, BB[2]), (BB[0] + s * .10, s * .08, BB[2] + s * .13), .008, 8); box(iron, (BB[0] + s * .10, s * .12, BB[2] + s * .13), (.09, .08, .022), .006)
cyl(chrome, ST, (.283, 0, .94), .011, 12); cyl(chrome, HT, (.787, 0, 1.02), .011, 12); tor(chrome, (BB[0], -.045, BB[2]), .088, .005)
bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=1); [setattr(v.co, 'y', v.co.y * (.55 + .45 * max(0, min(1, (.4 - v.co.x) / 1.2)))) for v in bm.verts]; bmesh.ops.scale(bm, vec=(.135, .085, .035), verts=bm.verts); obj(mesh(bm), saddle, True, (.27, 0, .965))
tube(chrome, [(.62, -.27, 1.045), (.72, -.24, 1.05), (.785, -.10, 1.03), (.785, .10, 1.03), (.72, .24, 1.05), (.62, .27, 1.045)], .0105)
for s in (-1, 1): cyl(saddle, (.62, s * .27, 1.045), (.53, s * .28, 1.035), .016, 14)
bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=12, radius=.045); obj(mesh(bm), chrome, True, (.90, 0, .88))
wick = mat('osier', (.33, .20, .09), .8); link(wick, 90, .8, .01, stretch=(1, 1, 3))                    # a basket in front
for k in range(7): r = .115 + k * .006; tube(wick, [(.99 + r * 1.05 * math.cos(t_), r * 1.25 * math.sin(t_), .80 + k * .034) for t_ in [2 * math.pi * i / 8 for i in range(9)]], .0085, 2)
for k in range(22): t_ = 2 * math.pi * k / 22; cyl(wick, (.99 + .118 * math.cos(t_), .142 * math.sin(t_), .79), (.99 + .158 * math.cos(t_), .188 * math.sin(t_), 1.02), .0045, 6)
for ob in set(bpy.data.objects) - old: ob.parent = bike
bike.location = (fl('velo', -.44), FY - .40, .14); bike.rotation_euler = (math.radians(-7), 0, math.radians(2))
# pavement, kerb, wet cobbles
slab = mat('trottoir', (.09, .085, .078), .6); link(slab, 3, .15, .01, lo=.28, hi=.75, c0=(.050, .047, .043), c1=(.12, .112, .10)); link(slab, 90, .4, .004)
KY = FY - 1.55
for k in range(-6, 7): box(slab, (k * 1.02, (FY + KY) / 2 + .12, .065), (1.01, 1.33, .15), .008, 2)
granite = mat('granit', (.20, .195, .19), .5); link(granite, 60, .4, .004, lo=.25, hi=.6, c0=(.11, .108, .104), c1=(.27, .265, .255))
for k in range(-7, 8): ob = box(granite, (k * .98 + .3, KY + .02, .05), (.972, .20, .185), .020, 3); ob.rotation_euler = (0, random.uniform(-.003, .003), 0)
cob = mat('paves', (.05, .048, .046), .3); link(cob, 14, .28, .012, lo=.10, hi=.42, c0=(.022, .021, .021), c1=(.062, .058, .054)); link(cob, 70, .25, .003)
bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(.137, .098, .09), verts=bm.verts); bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.020, segments=3, affect='EDGES', profile=.55); pm = mesh(bm); pm.materials.append(cob); [setattr(p, 'use_smooth', True) for p in pm.polygons]
y, row = KY - .15, 0
while y > 3.6:
    for k in range(-27, 28):
        ob = bpy.data.objects.new('p', pm); S.collection.objects.link(ob); ob.location = (k * .147 + (.0735 if row % 2 else 0) + random.uniform(-.005, .005), y + random.uniform(-.004, .004), -.045 + random.uniform(-.007, .005)); ob.rotation_euler = (random.uniform(-.045, .045), random.uniform(-.04, .04), random.uniform(-.04, .04)); ob.scale = (random.uniform(.95, 1.02), random.uniform(.95, 1.02), 1)
    y -= .108; row += 1
water = mat('eau', (.006, .006, .007), .035); link(water, 6, .02, .004); bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=12); obj(mesh(bm), water, at=(0, 2, fl('eau', -.0050)))
post = mat('borne', (.012, .013, .016), .38); band = mat('bande', (.80, .81, .82), .35)
for px, py in ((fl('bx', 1.20), KY + .30), (-2.95, KY + .30)):
    cyl(post, (px, py, .1), (px, py, 1.02), .050); cyl(band, (px, py, .80), (px, py, .91), .0512); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=.062); obj(mesh(bm), post, True, (px, py, 1.05))
cyl(zinc, (3.42, FY - .07, .2), (3.42, FY - .07, 6.4), .042, 24)
# ---------------------------------------------------------------- the reversing lights
for s in (-1, 1):
    L = bpy.data.lights.new('recul', 'SPOT'); L.energy = fl('recul', 230); L.color = (1, .90, .77); L.spot_size = math.radians(fl('cone', 72)); L.spot_blend = 1; L.shadow_soft_size = .03
    ob = bpy.data.objects.new('recul', L); S.collection.objects.link(ob); ob.location = (s * .62, 3.1, .74); ob.rotation_euler = (math.radians(fl('pique', 76)), 0, math.radians(-5 * s))
# ---------------------------------------------------------------- inside
EZ = 1.5
trim = mat('garniture', (.022, .022, .025), .62); link(trim, 420, .12, .0015)
cloth = mat('ciel', (.060, .060, .066), .95); link(cloth, 300, .35, .002)
frit = mat('serigraphie', (.002, .002, .0025), .22)
leather = mat('cuir', (.026, .024, .025), .58); link(leather, 130, .22, .0016); link(leather, 5, .12, .01)
# the opening: a rounded trapeze, wider at the bottom, in a leaning tailgate
WW, WHH, CZ, YW, LEAN = fl('ww', 1.20), fl('whh', .90), fl('cz', 1.385), 1.9, .16
def outline(grow=0, n=14, rad=.13):
    hw, hh = WW / 2 + grow, WHH / 2 + grow; pts = []
    cs = [(hw * 1.02, -hh, 0), (hw * .90, hh, 1), (-hw * .90, hh, 2), (-hw * 1.02, -hh, 3)]
    r = [rad * 1.0 + grow * .6, rad * 1.25 + grow * .6] ; r = [r[0], r[1], r[1], r[0]]
    P2 = [Vector((c[0], c[1])) for c in cs]
    for k in range(4):
        p, a, b = P2[k], P2[k - 1], P2[(k + 1) % 4]; u, v = (a - p).normalized(), (b - p).normalized(); ang = u.angle(v); t = r[k] / math.tan(ang / 2); s, e = p + u * t, p + v * t
        c = p + (u + v).normalized() * (r[k] / math.sin(ang / 2)); a0 = math.atan2(*(s - c).yx); a1 = math.atan2(*(e - c).yx)
        while a1 < a0: a1 += 2 * math.pi
        if a1 - a0 > math.pi: a0 += 2 * math.pi
        pts += [c + Vector((math.cos(a0 + (a1 - a0) * i / n), math.sin(a0 + (a1 - a0) * i / n))) * r[k] for i in range(n + 1)]
    # a slight curve of the long edges
    return [Vector((q.x, q.y + (.022 * (1 - (q.x / hw) ** 2) if q.y > 0 else -.016 * (1 - (q.x / hw) ** 2)))) for q in dense(pts)]
def dense(p, step=.02):
    out = []
    for i, a in enumerate(p):
        b = p[(i + 1) % len(p)]; k = max(1, int((b - a).length / step)); out += [a.lerp(b, j / k) for j in range(k)]
    return out
S.view_settings.view_transform = 'AgX'
place = lambda q, dy=0: Vector((q.x, YW + dy - LEAN * q.y + .05 * (q.x / .6) ** 2 * -1, CZ + q.y))
def ring(a, b, m, da=0, db=0, smooth=True):
    bm = bmesh.new(); n = len(a); A = [bm.verts.new(place(p, da)) for p in a]; B = [bm.verts.new(place(p, db)) for p in b]
    for i in range(n): bm.faces.new((A[i], A[(i + 1) % n], B[(i + 1) % n], B[i]))
    return obj(mesh(bm), m, smooth)
def grown(p, g):
    """the outline pushed out by g along its normals"""
    n = len(p); out = []
    for i in range(n): t = (p[(i + 1) % n] - p[i - 1]).normalized(); out.append(p[i] + Vector((t.y, -t.x)) * g)
    return out
P0 = outline()
ring(P0, grown(P0, .030), frit, .004, .004)                                            # enamel
ring(grown(P0, .026), grown(P0, .040), trim, .004, -.030); ring(grown(P0, .040), grown(P0, .085), trim, -.030, -.040); ring(grown(P0, .085), grown(P0, .11), trim, -.040, -.075)
big = grown(P0, .11); far = [q * 4.2 for q in big]; ring(big, far, trim, -.075, -.30)
bm = bmesh.new()                                                                      # dots of the enamel, smaller and smaller
for row, (g, r) in enumerate(((-.006, .0030), (-.0135, .0023), (-.0205, .0016))):
    q = grown(P0, g); acc = 0; step = .0085
    for i in range(len(q)):
        a, b = q[i], q[(i + 1) % len(q)]; l = (b - a).length
        while acc < l:
            c = place(a.lerp(b, acc / l), .003); bmesh.ops.create_circle(bm, cap_ends=True, segments=10, radius=r, matrix=Matrix.Translation(c) @ Matrix.Rotation(math.radians(90), 4, 'X')); acc += step
        acc -= l
dots = obj(mesh(bm), frit)
wire = mat('degivrage', (.05, .028, .014), .6)                                        # heating wires
for k in range(13):
    y = -WHH * .40 + k * WHH * .80 / 12; hw = WW / 2 * (.96 - .06 * (y / WHH + .5))
    a = [place(Vector((x * hw / 12, y - .006 * (1 - (x / 12) ** 2))), .002) for x in range(-12, 13)]
    cu = bpy.data.curves.new('w', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .00038; sp = cu.splines.new('POLY'); sp.points.add(len(a) - 1)
    for p, c in zip(sp.points, a): p.co = (*c, 1)
    ob = bpy.data.objects.new('w', cu); S.collection.objects.link(ob); cu.materials.append(wire); ob.hide_render = 'masque' in o
box(cloth, (0, .9, CZ + WHH / 2 + .165), (3.2, 2.0, .05), .02)                          # headliner
shelf = CZ - WHH / 2 - .085
box(trim, (0, 1.62, shelf - .02), (2.4, .55, .05), .02)
def pillow(c, s, m, lean=0, e1=.42, e2=.50, taper=.10):
    """a cushion: superellipsoid, a little narrower at the top, a seam around it"""
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=96, v_segments=48, radius=1); pw = lambda v, e: math.copysign(abs(v) ** e, v)
    for v in bm.verts:
        z = max(-1, min(1, v.co.z)); ph = math.asin(z); th = math.atan2(v.co.y, v.co.x); cz = pw(math.cos(ph), e1)
        x, y, q = cz * pw(math.cos(th), e2), cz * pw(math.sin(th), e2 * 1.5), pw(math.sin(ph), e1)
        k = 1 - taper * (q * .5 + .5); seam = 1 - .035 * math.exp(-((abs(y) - .52) / .035) ** 2)
        v.co = Vector((x * k * s[0] / 2 * seam, y * s[1] / 2, q * s[2] / 2 * seam))
    ob = obj(mesh(bm), m, True, c); ob.rotation_euler = (lean, 0, 0); return ob
for x, w, h, dz in ((-.40, .30, .23, 0), (.40, .30, .23, 0), (0, .23, .13, -.045)):
    top = shelf + fl('tetes', .155) + dz
    pillow((x, 1.42, top), (w, .13, h), leather, math.radians(-8))
    for s in (-1, 1): cyl(mat('tige', (.5, .5, .52), .25, 1), (x + s * .06, 1.43, top - h / 2 - .08), (x + s * .06, 1.425, top - h / 2 + .03), .006, 12)
pillow((0, 1.40, shelf - .13), (1.42, .19, .34), leather, math.radians(-8))
# the light of the dashboard, very low, and the night sky
L = bpy.data.lights.new('bord', 'AREA'); L.energy = fl('bord', 24); L.color = (.62, .72, 1); L.size = 3.2; ob = bpy.data.objects.new('bord', L); S.collection.objects.link(ob); ob.location = (0, -1.1, 1.75); ob.rotation_euler = (math.radians(90), 0, 0)
S.world = bpy.data.worlds.new('w'); S.world.use_nodes = True; nt = S.world.node_tree; bg = nt.nodes['Background']; tc = nt.nodes.new('ShaderNodeTexCoord'); sx = nt.nodes.new('ShaderNodeSeparateXYZ'); rp = nt.nodes.new('ShaderNodeValToRGB')
rp.color_ramp.elements[0].position = 0; rp.color_ramp.elements[0].color = (.085, .105, .190, 1); rp.color_ramp.elements[1].position = .30; rp.color_ramp.elements[1].color = (.012, .020, .052, 1)
nt.links.new(tc.outputs['Generated'], sx.inputs['Vector']); nt.links.new(sx.outputs['Z'], rp.inputs['Fac']); nt.links.new(rp.outputs['Color'], bg.inputs['Color']); bg.inputs['Strength'].default_value = fl('ciel', .6)
# ---------------------------------------------------------------- the eye
cd = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cd); S.collection.objects.link(co); S.camera = co; co.location = (0, 0, EZ); co.rotation_euler = (math.radians(90), 0, 0)
cd.sensor_fit = 'HORIZONTAL'; cd.sensor_width = 36; cd.lens = FPX / RW * 36; cd.shift_x = (RW / 2 - PX) / RW; cd.shift_y = -(RH / 2 - HZ) / RW; cd.clip_start = .03
c = S.cycles; S.render.engine = 'CYCLES'; c.device = 'CPU'; c.samples = SPP; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 5; c.diffuse_bounces = 3; c.glossy_bounces = 3; c.sample_clamp_indirect = 5; c.use_adaptive_sampling = True; c.adaptive_threshold = .03
S.render.resolution_percentage = 100; S.render.resolution_x, S.render.resolution_y = RW, RH
S.view_settings.view_transform = 'AgX'; S.view_settings.exposure = fl('ev', 0); S.view_settings.look = o.get('look', 'None')
if 'masque' in o:   # what is seen through the glass in white, the inside of the car in black
    dots.hide_render = True
    for m in bpy.data.materials:
        m.node_tree.nodes.clear(); e = m.node_tree.nodes.new('ShaderNodeEmission'); u = m.node_tree.nodes.new('ShaderNodeOutputMaterial'); e.inputs['Strength'].default_value = 0; m.node_tree.links.new(e.outputs[0], u.inputs[0])
    w_ = mat('blanc pur', (0, 0, 0), emit=(1, 1, 1), k=1); box(w_, (0, 2.3, 1.5), (30, .01, 30))
    for l in [q for q in bpy.data.objects if q.type == 'LIGHT']: l.hide_render = True
    S.world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0
    c.samples = 24; c.use_adaptive_sampling = False; c.use_denoising = False; c.max_bounces = 0; S.view_settings.view_transform = 'Raw'
if 'th' in o: S.render.threads_mode = 'FIXED'; S.render.threads = int(o['th'])
S.render.image_settings.color_depth = '16'; S.render.filepath = os.path.abspath(OUT)
t = time.time(); bpy.ops.render.render(write_still=True); print('rendered in', round(time.time() - t, 1), 's')
