# Render standard anatomical views of the stifle model (book-style: dark background).
# usage: blender -b file.blend --python render_views.py -- outdir [views=lateral,medial,cranial,caudal] [res=900]
import bpy, sys, math, os
from mathutils import Vector

argv = sys.argv[len(sys.argv) - sys.argv[::-1].index('--'):]  # args after the LAST '--' (scripts can be chained)
outdir = argv[0]
views = (argv[1] if len(argv) > 1 else 'lateral,medial,cranial,caudal').split(',')
res = int(argv[2]) if len(argv) > 2 else 900
zoom = float(argv[3]) if len(argv) > 3 else 0  # >0: frame a cube of this size (m) around the joint origin
os.makedirs(outdir, exist_ok=True)
scene = bpy.context.scene

# Framing: union of mesh bounds.
objs = [o for o in scene.objects if o.type == 'MESH' and not o.hide_render]
pts = [o.matrix_world @ Vector(c) for o in objs for c in o.bound_box]
mn = Vector([min(p[i] for p in pts) for i in range(3)])
mx = Vector([max(p[i] for p in pts) for i in range(3)])
c = (mn + mx) / 2
size = max(mx - mn)
if zoom:
    c = Vector((0, 0, 0)); size = zoom

scene.render.engine = 'BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items.keys() else 'BLENDER_EEVEE'
scene.render.resolution_x = res
scene.render.resolution_y = int(res * 1.25)
scene.render.film_transparent = False
world = scene.world or bpy.data.worlds.new('World')
scene.world = world
world.use_nodes = True
world.node_tree.nodes['Background'].inputs[0].default_value = (0.012, 0.014, 0.016, 1)
world.node_tree.nodes['Background'].inputs[1].default_value = 1.0
scene.view_settings.view_transform = "AgX" if "AgX" in [i.identifier for i in scene.view_settings.bl_rna.properties["view_transform"].enum_items] else "Filmic"

def light(name, loc, energy, size=0.5):
    if name in bpy.data.objects:
        return
    d = bpy.data.lights.new(name, 'AREA'); d.energy = energy; d.size = size
    o = bpy.data.objects.new(name, d); scene.collection.objects.link(o)
    o.location = loc; o.rotation_euler = (c - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()

r = max(size, 0.3) * 2.2
light("key", c + Vector((r, r, r)), 16)
light("fill", c + Vector((-r, -r * 0.6, r * 0.4)), 6)
light("rim", c + Vector((-r, r, -r * 0.3)), 5)
light("key2", c + Vector((r, -r, r * 0.6)), 8)

cam_d = bpy.data.cameras.new('cam'); cam_d.type = 'ORTHO'; cam_d.ortho_scale = size * 1.25
cam = bpy.data.objects.new('cam', cam_d); scene.collection.objects.link(cam); scene.camera = cam
DIRS = {  # camera position direction (frame: +X cranial, -Y lateral (right limb), +Z proximal)
    'lateral': Vector((0, -1, 0)), 'medial': Vector((0, 1, 0)), 'cranial': Vector((1, 0, 0)), 'caudal': Vector((-1, 0, 0)),
    'craniolateral': Vector((0.7, -0.7, 0.25)), 'caudomedial': Vector((-0.7, 0.7, 0.25)), 'proximal': Vector((0.001, 0, 1)),
}
for v in views:
    d = DIRS[v].normalized()
    cam.location = c + d * size * 3
    cam.rotation_euler = (c - cam.location).to_track_quat('-Z', 'X' if v == 'proximal' else 'Y').to_euler()
    scene.render.filepath = os.path.join(outdir, f'{v}.png')
    bpy.ops.render.render(write_still=True)
    print('RENDERED', v)
