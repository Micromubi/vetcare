# Debug: add a coloured marker sphere at every LANDMARK printed by stifle_soft.py (read from a JSON file) and hide soft tissue.
# usage: blender -b bones.blend --python show_landmarks.py -- landmarks.json
import bpy, sys, json, colorsys
argv = sys.argv[sys.argv.index('--') + 1:]
L = json.load(open(argv[0]))
for i, (k, p) in enumerate(sorted(L.items())):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.0028, location=p)
    o = bpy.context.active_object; o.name = 'LM_' + k
    m = bpy.data.materials.new('LMM_' + k); m.use_nodes = True
    r, g, b = colorsys.hsv_to_rgb(i / len(L), 0.9, 1.0)
    bsdf = m.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = (r, g, b, 1)
    bsdf.inputs['Emission Color'].default_value = (r, g, b, 1); bsdf.inputs['Emission Strength'].default_value = 2.0
    o.data.materials.append(m)
    print('MARKER', i, k, '#%02x%02x%02x' % (int(r * 255), int(g * 255), int(b * 255)))
