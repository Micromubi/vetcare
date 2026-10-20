# Step 1 of the dog stifle pilot: extract and name the right stifle bones from the CC BY wolf skeleton.
# usage: blender -b --factory-startup --python stifle_bones.py -- wolf_skeleton.glb out.blend
#
# Frame after this script (Blender units = metres, Z up):
#   origin = centre of the stifle joint, +X = cranial, -X = caudal, +Z = proximal,
#   +Y = medial, -Y = lateral (right-handed frame: X cranial, Y to the animal's left, Z up; this is a RIGHT limb).
import bpy, sys
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index('--') + 1:]
src, out = argv[0], argv[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
for o in meshes:
    o.select_set(True)
bpy.context.view_layer.objects.active = meshes[0]
bpy.ops.object.join()
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.mesh.remove_doubles(threshold=1e-6)
bpy.ops.mesh.separate(type='LOOSE')
bpy.ops.object.mode_set(mode='OBJECT')

def bounds(o):
    vs = [o.matrix_world @ v.co for v in o.data.vertices]
    return Vector([min(v[i] for v in vs) for i in range(3)]), Vector([max(v[i] for v in vs) for i in range(3)])

# Identify bones by bounding box (source frame: head towards -Y, up +Z, animal's right side at -X).
WANT = {
    'femur':          lambda mn, mx: mx.x < -0.06 and 0.30 < mn.y < 0.32 and 0.45 < mn.z < 0.48 and mx.z > 0.75,
    'tibia':          lambda mn, mx: mx.x < -0.06 and 0.32 < mn.y < 0.34 and 0.19 < mn.z < 0.22 and 0.46 < mx.z < 0.48 and (mx.x - mn.x) > 0.05,
    'fibula':         lambda mn, mx: mx.x < -0.1 and 0.36 < mn.y < 0.38 and 0.19 < mn.z < 0.22 and (mx.x - mn.x) < 0.04,
    'patella':        lambda mn, mx: -0.13 < mn.x < -0.12 and 0.30 < mn.y < 0.31 and 0.47 < mn.z < 0.48,
    'fabella_medial': lambda mn, mx: -0.1 < mn.x < -0.09 and 0.35 < mn.y < 0.36 and 0.50 < mn.z < 0.51,
    'fabella_lateral':lambda mn, mx: -0.14 < mn.x < -0.13 and 0.34 < mn.y < 0.35 and 0.50 < mn.z < 0.51,
}
found = {}
for o in list(bpy.context.scene.objects):
    if o.type != 'MESH':
        continue
    mn, mx = bounds(o)
    for name, test in WANT.items():
        if name not in found and test(mn, mx):
            found[name] = o
            break
missing = [k for k in WANT if k not in found]
print('FOUND', sorted(found), 'MISSING', missing)
for o in list(bpy.context.scene.objects):
    if o not in found.values():
        bpy.data.objects.remove(o, do_unlink=True)
for name, o in found.items():
    o.name = name
    o.data.name = name

# Joint centre = midpoint between the distal femur and proximal tibia.
fmn, fmx = bounds(found['femur'])
tmn, tmx = bounds(found['tibia'])
centre = Vector(((fmn.x + fmx.x) / 2, (fmn.y + tmn.y) / 2 + 0.03, (fmn.z + tmx.z) / 2))
# Source: cranial = -Y, animal's right = -X, up = +Z  ->  target: cranial = +X, animal's left = +Y, up = +Z (pure rotation)
R = Matrix(((0, -1, 0), (1, 0, 0), (0, 0, 1))).to_4x4()
T = R @ Matrix.Translation(-centre)
for o in found.values():
    o.data.transform(T @ o.matrix_world)
    o.matrix_world = Matrix.Identity(4)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    o.select_set(False)
    mn, mx = bounds(o)
    print('BONE', o.name, len(o.data.polygons), 'min', [round(v, 3) for v in mn], 'max', [round(v, 3) for v in mx])
bpy.ops.wm.save_as_mainfile(filepath=out)
