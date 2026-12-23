import sys, time; sys.argv = sys.argv[1:] if False else sys.argv
exec(open('scene.py').read())
name, W_, H_, spp = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]); cam = eval(sys.argv[5]); lights = eval(sys.argv[6]); withcar = len(sys.argv) > 7
if withcar:
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath='porsche.glb'); new = [o for o in bpy.data.objects if o not in before]
    hide = {'Object_188', 'Object_180', 'Object_185', 'Object_182', 'Object_190'}
    root = bpy.data.objects.new('car', None); S.collection.objects.link(root)
    for o in new:
        if o.parent is None: o.parent = root
        if o.name in hide or (o.parent and o.parent.name in hide): o.hide_render = True
    root.rotation_euler = (0, 0, math.radians(90)) ; bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in new if o.type == 'MESH' for c in o.bound_box]
    mn = [min(p[i] for p in pts) for i in range(3)]; mx = [max(p[i] for p in pts) for i in range(3)]; print('car', mn, mx)
    k = 4.57 / (mx[0] - mn[0]); root.scale = (k, k, k); root.location = (-(mn[0] + mx[0]) / 2 * k, -(mn[1] + mx[1]) / 2 * k, -mn[2] * k + .0)
    paint = {'Object_2', 'Object_77', 'Object_61', 'Object_103', 'Object_17'}
    for o in new:
        if o.type == 'MESH' and (o.name in paint or (o.parent and o.parent.name in paint) or any(m and m.name in paint for m in o.data.materials)):
            m = bpy.data.materials.get('paintB') or bpy.data.materials.new('paintB'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
            b.inputs['Base Color'].default_value = (.004, .005, .012, 1); b.inputs['Roughness'].default_value = .3; b.inputs['Metallic'].default_value = .4; b.inputs['Coat Weight'].default_value = 1; b.inputs['Coat Roughness'].default_value = .015
            o.data.materials.clear(); o.data.materials.append(m)
power(**lights)
cd = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cd); S.collection.objects.link(co); S.camera = co
co.location = P(*cam[0]); co.rotation_euler = (P(*cam[1]) - P(*cam[0])).to_track_quat('-Z', 'Y').to_euler(); cd.sensor_fit = 'VERTICAL'; cd.angle = math.radians(cam[2]); cd.clip_start = .05
S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = spp; S.cycles.use_denoising = True; S.cycles.denoiser = 'OPENIMAGEDENOISE'; S.cycles.max_bounces = 6; S.cycles.diffuse_bounces = 4; S.cycles.glossy_bounces = 4; S.cycles.sample_clamp_indirect = 6; S.cycles.use_adaptive_sampling = True; S.cycles.adaptive_threshold = .05
S.render.resolution_x, S.render.resolution_y = W_, H_; S.view_settings.view_transform = 'AgX'; S.view_settings.exposure = cam[3] if len(cam) > 3 else 0
S.render.filepath = f'{name}.png'; t = time.time(); bpy.ops.render.render(write_still=True); print('rendu', round(time.time() - t, 1), 's')
