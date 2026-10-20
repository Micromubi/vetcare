# Assign anatomical materials by object-name prefix (book-style palette). Run inside Blender before export/render.
import bpy
PALETTE = {  # name prefix -> (base colour RGBA, roughness, subsurface, sheen)
    'bone':      ((0.86, 0.80, 0.66, 1), 0.55, 0.05),
    'femur':     ((0.86, 0.80, 0.66, 1), 0.55, 0.05),
    'tibia':     ((0.86, 0.80, 0.66, 1), 0.55, 0.05),
    'fibula':    ((0.86, 0.80, 0.66, 1), 0.55, 0.05),
    'patella':   ((0.86, 0.80, 0.66, 1), 0.55, 0.05),
    'fabella':   ((0.86, 0.80, 0.66, 1), 0.55, 0.05),
    'lig':       ((0.88, 0.89, 0.90, 1), 0.45, 0.10),   # ligaments: pearly white
    'tendon':    ((0.90, 0.90, 0.88, 1), 0.40, 0.10),
    'meniscus':  ((0.62, 0.58, 0.86, 1), 0.35, 0.15),   # menisci: lilac
    'cartilage': ((0.55, 0.80, 0.86, 1), 0.25, 0.20),   # articular cartilage: blue
    'muscle':    ((0.62, 0.20, 0.22, 1), 0.60, 0.20),
    'fat':       ((0.96, 0.86, 0.55, 1), 0.50, 0.25),
    'capsule':   ((0.80, 0.85, 0.88, 0.35), 0.30, 0.0),
}
def mat_for(key):
    name = 'M_' + key
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    col, rough, sss = PALETTE[key]
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = col
    b.inputs['Roughness'].default_value = rough
    if 'Subsurface Weight' in b.inputs: b.inputs['Subsurface Weight'].default_value = sss
    if col[3] < 1:
        b.inputs['Alpha'].default_value = col[3]
        try: m.surface_render_method = 'BLENDED'
        except Exception: pass
    return m
def apply():
    for o in bpy.data.objects:
        if o.type != 'MESH': continue
        key = next((k for k in PALETTE if o.name.lower().startswith(k)), None)
        if not key: continue
        o.data.materials.clear(); o.data.materials.append(mat_for(key))
        for p in o.data.polygons: p.use_smooth = True
if __name__ == '__main__':
    apply()
