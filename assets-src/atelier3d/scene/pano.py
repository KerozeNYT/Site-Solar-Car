import sys, time
exec(open('scene.py').read())
W_, SPP = int(sys.argv[1]), int(sys.argv[2])
for n in ('eHex', 'eVio', 'eChev', 'eFlood', 'eDay'): bm_mats[n].node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value = (1, 1, 1, 1)
G = {'hex': dict(hexa=1), 'vio': dict(vio=1), 'insp': dict(chev=1, flood=1), 'day': dict(day=1)}
# les tubes éclairent la pièce mais ne se voient pas : leurs reflets nets sont ajoutés par calcul dans le site
VAL = {}
for n in ('eHex', 'eVio', 'eChev', 'eFlood'):
    nt = bm_mats[n].node_tree; b = nt.nodes['Principled BSDF']; lp = nt.nodes.new('ShaderNodeLightPath'); m1 = nt.nodes.new('ShaderNodeMath'); m1.operation = 'SUBTRACT'; m1.inputs[0].default_value = 1
    m2 = nt.nodes.new('ShaderNodeMath'); m2.operation = 'MULTIPLY'; nt.links.new(lp.outputs['Is Camera Ray'], m1.inputs[1]); nt.links.new(m1.outputs[0], m2.inputs[0]); nt.links.new(m2.outputs[0], b.inputs['Emission Strength']); VAL[n] = m2.inputs[1]
_p = power
def power(**k):
    _p(**k)
    for n in VAL: VAL[n].default_value = bm_mats[n].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value
cd = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cd); S.collection.objects.link(co); S.camera = co
cd.type = 'PANO'
try: cd.panorama_type = 'EQUIRECTANGULAR'
except Exception: cd.cycles.panorama_type = 'EQUIRECTANGULAR'
co.location = P(0, .95, 0); co.rotation_euler = (math.radians(90), 0, 0)   # regarde vers +Y Blender = -z du site
S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = SPP; S.cycles.use_denoising = True; S.cycles.denoiser = 'OPENIMAGEDENOISE'; S.cycles.max_bounces = 6; S.cycles.diffuse_bounces = 4; S.cycles.sample_clamp_indirect = 6
S.render.resolution_x, S.render.resolution_y = W_, W_ // 2; S.render.image_settings.file_format = 'OPEN_EXR'; S.render.image_settings.color_depth = '16'; S.view_settings.view_transform = 'Raw'
for g, l in G.items():
    if len(sys.argv) > 3 and g not in sys.argv[3].split(','): continue
    t = time.time(); power(**l); S.render.filepath = f'pano_{g}.exr'; bpy.ops.render.render(write_still=True); print(g, round(time.time() - t, 1), 's', flush=True)
