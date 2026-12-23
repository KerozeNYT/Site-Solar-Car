import sys, time, os
exec(open('scene.py').read())
import numpy as np
SIZE, FS, SPP = int(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3]); ONLY = sys.argv[4].split(',')
S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = SPP; S.cycles.max_bounces = 5; S.cycles.diffuse_bounces = 4; S.cycles.sample_clamp_indirect = 8; S.cycles.use_denoising = False
for n in ('eHex', 'eVio', 'eChev', 'eFlood', 'eDay'): bm_mats[n].node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value = (1, 1, 1, 1)
UVF = f'uv{SIZE}.npz'
def unwrap(obs, margin):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs:
        o.select_set(True)
        while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
        o.data.uv_layers.new(name='lm')
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0, area_weight=0, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=margin, rotate=True)
    bpy.ops.object.mode_set(mode='OBJECT')
main = [o for k, o in joined.items() if k != 'floor']; fl = joined['floor']
if os.path.exists(UVF):
    d = np.load(UVF)
    for o in main:
        while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
        o.data.uv_layers.new(name='lm').data.foreach_set('uv', d[o.name])
else:
    t = time.time(); unwrap(main, 1.6 / SIZE)
    dd = {}
    for o in main: a = np.zeros(len(o.data.loops) * 2, 'f4'); o.data.uv_layers['lm'].data.foreach_get('uv', a); dd[o.name] = a
    np.savez(UVF, **dd); print('uv', round(time.time() - t, 1))
# le sol : projection directe, x et z -> u, v (0..1 sur tout le sol)
uvl = fl.data.uv_layers.new(name='lm') if not fl.data.uv_layers else fl.data.uv_layers[0]
FB = (X0, HX + .6, HZ0, HZ1)
for l in fl.data.loops:
    v = fl.data.vertices[l.vertex_index].co; uvl.data[l.index].uv = ((v.x - FB[0]) / (FB[1] - FB[0]), (-v.y - FB[2]) / (FB[3] - FB[2]))
imA = bpy.data.images.new('A', SIZE, SIZE, float_buffer=True, alpha=False); imF = bpy.data.images.new('F', FS, FS * 2 // 3, float_buffer=True, alpha=False)
for n, m in bm_mats.items():
    nd = m.node_tree.nodes.new('ShaderNodeTexImage'); nd.image = imF if n in ('fblack', 'fyellow', 'concrete') else imA; m.node_tree.nodes.active = nd
proxy = None
def proxy_car():
    obs = [box('car', 'black', (0, .47, 0), (4.5, .56, 1.84), .16), box('car', 'black', (-.25, .98, 0), (2.5, .55, 1.45), .2)]
    for x in (-1.3, 1.3):
        for z in (-.78, .78): obs.append(cyl('car', 'rubber', (x, .33, z - .13), (x, .33, z + .13), .33))
    return obs
G = {'hex': dict(hexa=1), 'vio': dict(vio=1), 'insp': dict(chev=1, flood=1), 'day': dict(day=1)}
for job in ONLY:
    t = time.time(); shadow = job.startswith('car-'); g = job[4:] if shadow else job
    if shadow and not proxy: proxy = proxy_car()
    power(**G[g])
    bpy.ops.object.select_all(action='DESELECT')
    for o in ([fl] if shadow else main + [fl]): o.select_set(True)
    bpy.context.view_layer.objects.active = fl
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=8, use_clear=True)
    for nm, im in ((('F', imF),) if shadow else (('A', imA), ('F', imF))):
        a = np.empty(im.size[0] * im.size[1] * 4, 'f4'); im.pixels.foreach_get(a); a = a.reshape(im.size[1], im.size[0], 4)[..., :3].mean(-1)
        np.save(f'lm_{job}_{nm}.npy', a); print(job, nm, 'moy', a.mean(), 'max', a.max(), 'p99', np.percentile(a, 99))
    print(job, round(time.time() - t, 1), 's', flush=True)
