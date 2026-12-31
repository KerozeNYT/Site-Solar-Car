"""
The workshop by day, behind the car of the window tint scene (src/templates/scenes/teinte.js): the owner's
hexagon ceiling with its violet frame, a long dark wall, a lacquered floor, nobody and no car in it.

    python scripts/teinte-salle.py jour-p.png 780 1120 130 f=2230 px=246 hz=714     (phones, upright)
    python scripts/teinte-salle.py jour-g.png 1920 1200 80 f=2194 px=1335 hz=806    (wide screens)
    python3 scripts/teinte-fonds.py <their folder>                                   (the web files)

Output, width, height, samples; then the lens: focal length, principal point and horizon, in pixels, so that
the floor and the vanishing lines are those of the pictures of the cars (scripts/teinte-voitures.py).
Runs in Blender's own Python, or with the module `bpy` 4.2 or later. A computed picture, never a photo.
Axes of the site: x = front of the car, y = up, z = its right side. Blender: (x, -z, y).
"""
import bpy, bmesh, math, os, random, sys, time
from mathutils import Vector, Matrix

random.seed(37)
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
OUT, RW, RH, SPP = args[0], int(args[1]), int(args[2]), int(args[3])
o = dict(a.split('=') for a in args[4:])
fl = lambda k, d: float(o.get(k, d))
FPX, PX, HZ = fl('f', 2230), fl('px', 246), fl('hz', 714)

# name: colour (sRGB), roughness, metal, group of lights
MATS = {
    'wall': ('#15161c', .62, 0, 0), 'foil': ('#0b0b0f', .22, 0, 0), 'joist': ('#0d0d11', .6, 0, 0), 'clip': ('#aeb4bd', .25, 0, 0),
    'black': ('#0b0c0f', .5, 0, 0), 'fblack': ('#121215', .5, 0, 0), 'eHex': ('#ffffff', .4, 0, 1), 'eVio': ('#ffffff', .4, 0, 2),
}
LIGHTS = {1: (.93, .97, 1.0), 2: (.30, .07, 1.0)}
def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c]

bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
mats = {}
for n, (c, r, m, g) in MATS.items():
    mt = bpy.data.materials.new(n); mt.use_nodes = True; b = mt.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*lin(c), 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = m
    if g: b.inputs['Base Color'].default_value = (.62, .63, .66, 1); b.inputs['Emission Color'].default_value = (*LIGHTS[g], 1); b.inputs['Emission Strength'].default_value = 0
    mats[n] = mt

P = lambda x, y, z: Vector((x, -z, y))                       # the site's axes -> Blender
SW = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0))).to_4x4()
def add(bm, mat, M, smooth=False):
    me = bpy.data.meshes.new('m'); bm.normal_update(); bm.to_mesh(me); bm.free(); me.transform(M); me.materials.append(mats[mat])
    for p in me.polygons: p.use_smooth = smooth
    S.collection.objects.link(bpy.data.objects.new(mat, me))
def box(mat, c, s, bev=.004):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=s, verts=bm.verts)
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bev, min(s) * .45), segments=2, affect='EDGES', profile=.6)
    add(bm, mat, SW @ Matrix.Translation(c), True)
def quad(mat, a, b, c, d, n=1, m=1):
    bm = bmesh.new(); a, b, c, d = [Vector(v) for v in (a, b, c, d)]
    g = [[bm.verts.new(a.lerp(b, i / n).lerp(d.lerp(c, i / n), j / m)) for i in range(n + 1)] for j in range(m + 1)]
    for j in range(m):
        for i in range(n): bm.faces.new((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
    add(bm, mat, SW)
def cyl(mat, a, b, r, seg=20, caps=True):
    a, b = Vector(a), Vector(b); d = b - a
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=caps, segments=seg, radius1=r, radius2=r, depth=d.length)
    add(bm, mat, SW @ Matrix.Translation((a + b) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4(), True)
def tube(light, a, b, r=.02):
    """a strip light: the diffuser, a clear connector at each end"""
    a, b = Vector(a), Vector(b); d = (b - a).normalized(); cyl(light, a + d * .02, b - d * .02, r, 8, False)
    for e, s in ((a, 1), (b, -1)): cyl('clip', e - d * .004 * s, e + d * .045 * s, r * 1.45, 8)

# ---- the ceiling, sizes read on the owner's photos (m): the black room, height of the strips, half sizes of the frame, side of a hexagon
X0, X1, Z, H = -4.35, 4.45, 3.05, 3.22
LY, FX, FZ, R = 3.0, 3.82, 2.45, .76
quad('foil', (X0, H + .16, -Z), (X1, H + .16, -Z), (X1, H + .16, Z), (X0, H + .16, Z), 44, 30)
for i in range(9): box('joist', (X0 + .25 + (X1 - X0 - .5) * i / 8, H + .06, 0), (.065, .2, 2 * Z))
for z in (-1.5, 0, 1.5): box('joist', (0, H + .14, z), (X1 - X0, .04, .09), .003)
sides = {}
for i in range(-6, 7):
    for j in range(-4, 5):
        for q in (0, .5):
            cx, cz = (j + q) * 3 * R, (i + q) * math.sqrt(3) * R
            V = [(cx + R * math.cos(math.pi / 3 * k), cz + R * math.sin(math.pi / 3 * k)) for k in range(6)]
            for k in range(6):
                a, b = V[k], V[(k + 1) % 6]
                sides[tuple(sorted(((round(a[0], 3), round(a[1], 3)), (round(b[0], 3), round(b[1], 3)))))] = (a, b)
kept = []
for a, b in sides.values():                                   # cut by the violet frame
    t0, t1, ok, dx, dz = 0, 1, True, b[0] - a[0], b[1] - a[1]
    for p, q in ((-dx, a[0] + FX), (dx, FX - a[0]), (-dz, a[1] + FZ), (dz, FZ - a[1])):
        if abs(p) < 1e-9: ok = ok and q >= 0
        elif p < 0: t0 = max(t0, q / p)
        else: t1 = min(t1, q / p)
    if ok and t1 - t0 > .06: kept.append(((a[0] + dx * t0, a[1] + dz * t0), (a[0] + dx * t1, a[1] + dz * t1)))
for a, b in kept:
    tube('eHex', (a[0], LY, a[1]), (b[0], LY, b[1])); m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    if random.random() < .5: cyl('black', (m[0], LY + .02, m[1]), (m[0], H + .1, m[1]), .003, 5)
def run(p, q):
    p, q = Vector(p), Vector(q); k = round((q - p).length / 1.18)
    for i in range(k): tube('eVio', p.lerp(q, i / k), p.lerp(q, (i + 1) / k))
y = LY - .012
run((-FX, y, -FZ), (FX, y, -FZ)); run((FX, y, -FZ), (FX, y, FZ)); run((FX, y, FZ), (-FX, y, FZ)); run((-FX, y, FZ), (-FX, y, -FZ))
box('wall', (X1 + .03, H + .1, 0), (.08, .36, 2 * Z + .1))

# ---- the side wall behind the car, the floor: longer than the real ones, the picture never shows their end
WZ = 3.35
quad('wall', (90, 0, WZ), (-14, 0, WZ), (-14, H + .4, WZ), (90, H + .4, WZ), 8, 4)
box('black', (38, .05, WZ - .012), (104, .1, .02), .003)
quad('foil', (-14, H + .17, -6), (90, H + .17, -6), (90, H + .17, WZ + .1), (-14, H + .17, WZ + .1), 200, 24)
quad('fblack', (-14, 0, 6), (90, 0, 6), (90, 0, -12), (-14, 0, -12))
def matter(mat, colour, scale, lo, hi, bump):
    nt = mats[mat].node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*colour, 1)
    tc = nt.nodes.new('ShaderNodeTexCoord'); n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 6
    r = nt.nodes.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = .3; r.inputs['From Max'].default_value = .7; r.inputs['To Min'].default_value = lo; r.inputs['To Max'].default_value = hi
    nt.links.new(tc.outputs['Object'], n.inputs['Vector']); nt.links.new(n.outputs['Fac'], r.inputs['Value']); nt.links.new(r.outputs['Result'], b.inputs['Roughness'])
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .02
    nt.links.new(n.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
matter('fblack', (.0065, .0066, .0082), 1.4, .10, .20, .03)
matter('wall', (.030, .031, .043), 26, .42, .62, .06)
matter('foil', (.010, .010, .014), 5, .16, .30, .55)
for n, k in (('eHex', fl('hexa', 17)), ('eVio', fl('vio', 36))): mats[n].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = k
# a warm and discreet light where the golden figure stands
l = bpy.data.lights.new('or', 'POINT'); l.energy = fl('or', 300); l.color = (1, .64, .26); l.shadow_soft_size = .5
ob = bpy.data.objects.new('or', l); S.collection.objects.link(ob); ob.location = P(.6, 1.8, 2.2); ob.visible_camera = False; ob.visible_glossy = False

# ---- the eye: 7.8 m from the rear left wheel, .94 m high, the car's axis turned 31 degrees
T = math.radians(31); d = Vector((math.sin(T), 0, math.cos(T))); r = Vector((-math.cos(T), 0, math.sin(T)))
eye = Vector((-1.3, 0, -.8)) - 7.8 * (d + (903 - 768) / 3026 * r); eye.y = .94
cd = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cd); S.collection.objects.link(co); S.camera = co
z = -(P(*d)); x = P(*r); M = Matrix((x, z.cross(x), z)).transposed().to_4x4(); M.translation = P(*eye); co.matrix_world = M
cd.sensor_fit = 'HORIZONTAL'; cd.sensor_width = 36; cd.lens = FPX / RW * 36; cd.shift_x = (RW / 2 - PX) / RW; cd.shift_y = -(RH / 2 - HZ) / RW; cd.clip_start = .05
S.world = bpy.data.worlds.new('w'); S.world.use_nodes = True; bg = S.world.node_tree.nodes['Background']; bg.inputs[0].default_value = (.02, .018, .035, 1); bg.inputs[1].default_value = .25
c = S.cycles; S.render.engine = 'CYCLES'; c.device = 'CPU'; c.samples = SPP; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'
c.max_bounces = 6; c.diffuse_bounces = 3; c.glossy_bounces = 4; c.sample_clamp_indirect = 6; c.use_adaptive_sampling = True; c.adaptive_threshold = .04
if 'th' in o: S.render.threads_mode = 'FIXED'; S.render.threads = int(o['th'])
S.render.resolution_x, S.render.resolution_y = RW, RH; S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'None'; S.view_settings.exposure = fl('ev', -.35)
S.render.image_settings.color_depth = '16'; S.render.filepath = os.path.abspath(OUT)
t = time.time(); bpy.ops.render.render(write_still=True); print('rendered in', round(time.time() - t, 1), 's')
