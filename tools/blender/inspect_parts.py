# Blender headless: import a GLB, split into loose parts, report each part's size and bounds as JSON.
# usage: blender -b --factory-startup --python inspect_parts.py -- in.glb out.json
import bpy, sys, json, bmesh
from mathutils import Vector
argv = sys.argv[sys.argv.index('--') + 1:]
src, out = argv[0], argv[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
for o in meshes: o.select_set(True)
bpy.context.view_layer.objects.active = meshes[0]
bpy.ops.object.join()
obj = bpy.context.view_layer.objects.active
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.mesh.remove_doubles(threshold=1e-6)
bpy.ops.mesh.separate(type='LOOSE')
bpy.ops.object.mode_set(mode='OBJECT')
parts = []
for o in bpy.context.scene.objects:
    if o.type != 'MESH': continue
    vs = [o.matrix_world @ v.co for v in o.data.vertices]
    mn = Vector((min(v.x for v in vs), min(v.y for v in vs), min(v.z for v in vs)))
    mx = Vector((max(v.x for v in vs), max(v.y for v in vs), max(v.z for v in vs)))
    parts.append({'name': o.name, 'verts': len(vs), 'tris': sum(len(p.vertices) - 2 for p in o.data.polygons), 'min': list(mn), 'max': list(mx)})
parts.sort(key=lambda p: -p['tris'])
json.dump(parts, open(out, 'w'), indent=0)
print('PARTS', len(parts))
