# Step 2 of the dog stifle pilot: soft tissues on the real bones.
# usage: blender -b bones.blend --python stifle_soft.py -- out.blend
#
# Frame (from stifle_bones.py): metres, origin = joint centre, +X cranial, +Y medial, -Y lateral, +Z proximal. RIGHT limb.
# Attachment points were measured on gridded orthographic renders of these exact bones (lateral, medial, cranial,
# caudal views) against standard canine anatomy references, then snapped to the bone surface here.
# Shapes are anatomically placed simplifications; a 3D artist can refine them in Blender (keep the object names).
import bpy, bmesh, sys, math
from mathutils import Vector
from mathutils.bvhtree import BVHTree

argv = sys.argv[sys.argv.index('--') + 1:]
out = argv[0]
BONES = ['femur', 'tibia', 'fibula', 'patella', 'fabella_lateral', 'fabella_medial']
HARD = ['femur', 'tibia', 'fibula', 'patella']
OB = {n: bpy.data.objects[n] for n in BONES}

def make_bvh(o):
    bm = bmesh.new(); bm.from_mesh(o.data); bm.transform(o.matrix_world)
    t = BVHTree.FromBMesh(bm); bm.free(); return t
TREE = {n: make_bvh(o) for n, o in OB.items()}
mm = lambda x, y, z: Vector((x / 1000, y / 1000, z / 1000))

def nearest(p, bones=BONES):
    best = None
    for b in bones:
        loc, nor, _, dist = TREE[b].find_nearest(p)
        if loc is not None and (best is None or dist < best[2]):
            best = (loc, nor, dist, b)
    return best
def snap(p, off, bones):
    loc, nor, _, _ = nearest(p, bones)
    return loc + nor * off

# ---------------- measured landmarks (mm) ----------------
LM = {
    'lat_epicondyle': mm(-5, -38, 18), 'med_epicondyle': mm(-8, 22, 22),
    'fib_head': mm(-32, -34, -14), 'tib_tuberosity': mm(11, -9, -25),
    'pat_apex': mm(30, -13, 6), 'pat_base': mm(42, -13, 44), 'pat_lat': mm(38, -25, 25), 'pat_med': mm(38, -2, 24),
    'fab_lat': mm(-5, -28, 47), 'fab_med': mm(-10, 14, 45),
    'ext_fossa': mm(12, -30, 2), 'ext_groove': mm(10, -28, -10),
    'pop_origin': mm(-10, -38, 6),
    'ccl_femur': mm(-14, -14, 8), 'ccl_tibia': mm(8, -6, -3),
    'cdl_femur': mm(0, -3, 7), 'cdl_tibia': mm(-30, -6, -8),
    'mcl_tibia': mm(-6, 20, -36),
}

# ---------------- band builder ----------------
def catmull(points, n):
    pts = [points[0]] + points + [points[-1]]; res = []
    segs = len(points) - 1
    for s in range(segs):
        p0, p1, p2, p3 = pts[s], pts[s + 1], pts[s + 2], pts[s + 3]
        steps = max(3, n // segs)
        for i in range(steps):
            t = i / steps
            res.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    res.append(points[-1].copy())
    return res

def band(name, ctrl, width, thick, out_dir, taper=None, n=48, ring=16, twist=0.0, round_=0.35, hug=HARD, end_fan=1.25):
    """Ligament / tendon / muscle: swept rounded cross-section. Flat side faces out_dir (e.g. lateral = (0,-1,0)).
    hug: bones whose surface the band follows (None = free path, e.g. cruciates inside the notch).
    end_fan: ligaments widen slightly where they insert on bone."""
    if name.startswith(("lig_", "tendon_")):
        thick = max(thick, width * 0.42); round_ = max(round_, 0.55)  # real ligaments are cords/bands, not paper
    base = taper or (lambda s: 1.0)
    taper = lambda s: base(s) * (1 + (end_fan - 1) * (max(0, 1 - s / 0.15) + max(0, 1 - (1 - s) / 0.15)))
    if hug:
        ctrl = [snap(c, thick / 2 + 0.0004, hug) for c in ctrl]
    path = catmull(ctrl, n)
    seg = [(path[i + 1] - path[i]).length for i in range(len(path) - 1)]
    total = sum(seg)
    bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap'); rings = []; s = 0
    for i, p in enumerate(path):
        if i: s += seg[i - 1]
        u = s / total
        tan = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
        nrm = (out_dir - tan * out_dir.dot(tan)).normalized()
        side = tan.cross(nrm).normalized()
        a = twist * u
        side, nrm = side * math.cos(a) + nrm * math.sin(a), -side * math.sin(a) + nrm * math.cos(a)
        k = taper(u); endk = min(1.0, 0.35 + 0.65 * min(u, 1 - u) / 0.06); w, t = width * k / 2 * (0.85 + 0.15 * endk), thick * endk / 2
        r = []
        for j in range(ring):
            ang = 2 * math.pi * j / ring; ca, sa = math.cos(ang), math.sin(ang)
            ca = math.copysign(abs(ca) ** round_, ca)  # flatten the sides
            r.append(bm.verts.new(p + side * ca * w + nrm * sa * t))
        rings.append((r, u))
    for i in range(len(rings) - 1):
        (a_, va), (b_, vb) = rings[i], rings[i + 1]
        for j in range(ring):
            f = bm.faces.new((a_[j], a_[(j + 1) % ring], b_[(j + 1) % ring], b_[j]))
            for lp, (uu, vv) in zip(f.loops, ((j / ring, va), ((j + 1) / ring, va), ((j + 1) / ring, vb), (j / ring, vb))):
                lp[uv].uv = (uu, vv * total * 30)
    bm.faces.new(list(reversed(rings[0][0]))); bm.faces.new(rings[-1][0])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    for poly in me.polygons: poly.use_smooth = True
    return o

def relax(o, bones, clearance, rounds=4):
    """Remove crinkles and bone penetration: alternate push-out and Laplacian smoothing."""
    for _ in range(rounds):
        push_out(o, bones, clearance)
        m = o.modifiers.new('sm', 'SMOOTH'); m.factor = 0.6; m.iterations = 4
        bpy.context.view_layer.objects.active = o; o.select_set(True)
        bpy.ops.object.modifier_apply(modifier='sm'); o.select_set(False)
    push_out(o, bones, clearance)

def push_out(o, bones, clearance):
    for v in o.data.vertices:
        p = o.matrix_world @ v.co
        loc, nor, dist, _ = nearest(p, bones)
        if (p - loc).dot(nor) < 0 or dist < clearance:
            v.co = o.matrix_world.inverted() @ (loc + nor * clearance)

LAT, MED, CRA, CAU, UP = Vector((0, -1, 0)), Vector((0, 1, 0)), Vector((1, 0, 0)), Vector((-1, 0, 0)), Vector((0, 0, 1))
on = lambda key, off=0.0012, bones=HARD: snap(LM[key], off, bones)

# ---------------- articular cartilage (contact surfaces only) ----------------
def cartilage(name, bone, partners, max_gap, extra=lambda c, n: True, thickness=0.0011, min_island=12):
    src = OB[bone]
    bm = bmesh.new(); bm.from_mesh(src.data); bm.transform(src.matrix_world); bm.normal_update()
    def close(c):
        return min(TREE[b].find_nearest(c)[3] for b in partners) < max_gap
    keep = set(f for f in bm.faces if close(f.calc_center_median()) and extra(f.calc_center_median(), f.normal))
    # smooth the boundary: add faces with >=2 kept neighbours, drop faces with <=1
    for _ in range(2):
        add = [f for f in bm.faces if f not in keep and sum(1 for e in f.edges for g in e.link_faces if g is not f and g in keep) >= 2]
        keep.update(add)
    for _ in range(1):
        rem = [f for f in keep if sum(1 for e in f.edges for g in e.link_faces if g is not f and g in keep) <= 1]
        keep.difference_update(rem)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f not in keep], context='FACES')
    # drop tiny islands
    seen = set()
    for f in list(bm.faces):
        if f in seen: continue
        stack, isl = [f], []
        while stack:
            g = stack.pop()
            if g in seen: continue
            seen.add(g); isl.append(g)
            stack.extend(h for e in g.edges for h in e.link_faces if h not in seen)
        if len(isl) < min_island:
            bmesh.ops.delete(bm, geom=isl, context='FACES')
    for v in bm.verts:  # lift slightly off the bone to avoid z-fighting
        v.co += v.normal * 0.0002
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    m = o.modifiers.new('solid', 'SOLIDIFY'); m.thickness = thickness; m.offset = 1.0
    sm = o.modifiers.new('smooth', 'SMOOTH'); sm.factor = 0.5; sm.iterations = 3
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.modifier_apply(modifier='solid'); bpy.ops.object.modifier_apply(modifier='smooth'); o.select_set(False)
    for poly in me.polygons: poly.use_smooth = True
    return o

T_ZMAX = max((OB['tibia'].matrix_world @ v.co).z for v in OB['tibia'].data.vertices)
cartilage('cartilage_femoral_condyles', 'femur', ['tibia'], 0.0065, lambda c, n: c.z < 0.02 and n.z < 0.2)
cartilage('cartilage_trochlea', 'femur', ['patella'], 0.0045)
cartilage('cartilage_patella', 'patella', ['femur'], 0.0035)
cartilage('cartilage_tibial_plateau', 'tibia', ['femur'], 0.0065, lambda c, n: c.z > T_ZMAX - 0.008 and n.z > 0.35)

# ---------------- menisci (C-shaped wedges on the tibial condyles) ----------------
def meniscus(name, cy, open_side):
    tib = [OB['tibia'].matrix_world @ v.co for v in OB['tibia'].data.vertices]
    sgn = 1 if open_side == 'medial' else -1  # direction towards the intercondylar area (axial)
    top = [p for p in tib if p.z > T_ZMAX - 0.006 and abs(p.y - cy) < 0.016]
    cx = (max(p.x for p in top) + min(p.x for p in top)) / 2 - 0.002
    rx = (max(p.x for p in top) - min(p.x for p in top)) / 2 * 0.86
    ry = 0.0125
    bm = bmesh.new(); rings = []; N = 40
    for i in range(N + 1):
        a = math.radians(-155 + 310 * i / N)            # 0 = abaxial, ±180 = axial (open)
        ox, oy = math.sin(a) * rx, -math.cos(a) * ry * sgn
        outer = Vector((cx + ox, cy + oy, 0)); inner = Vector((cx + ox * 0.5, cy + oy * 0.5, 0))
        def floor(v):
            h = TREE['tibia'].ray_cast(Vector((v.x, v.y, T_ZMAX + 0.04)), Vector((0, 0, -1)))
            return h[0].z if h[0] else T_ZMAX - 0.004
        def ceil(v):
            h = TREE['femur'].ray_cast(Vector((v.x, v.y, T_ZMAX - 0.02)), Vector((0, 0, 1)))
            return h[0].z if h[0] else floor(v) + 0.006
        zo, zi = floor(outer), floor(inner)
        horn = math.sin(math.pi * i / N) ** 0.4
        ho = min(0.006 * horn + 0.0015, max(0.0018, ceil(outer) - zo - 0.0003))
        ring = [bm.verts.new((outer.x, outer.y, zo + 0.0003)), bm.verts.new((outer.x, outer.y, zo + ho)),
                bm.verts.new((inner.x * 0.75 + outer.x * 0.25, inner.y * 0.75 + outer.y * 0.25, zi + 0.0012)),
                bm.verts.new((inner.x, inner.y, zi + 0.0004))]
        rings.append(ring)
    for i in range(N):
        a_, b_ = rings[i], rings[i + 1]
        for j in range(4):
            bm.faces.new((a_[j], a_[(j + 1) % 4], b_[(j + 1) % 4], b_[j]))
    bm.faces.new(list(reversed(rings[0]))); bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    mod = o.modifiers.new('sub', 'SUBSURF'); mod.levels = 2
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.modifier_apply(modifier='sub'); o.select_set(False)
    for poly in me.polygons: poly.use_smooth = True
    return o, Vector((cx, cy, T_ZMAX)), rx

men_l, cl, rxl = meniscus('meniscus_lateral', -0.024, 'medial')   # lateral condyle: open towards medial (axial)
men_m, cm, rxm = meniscus('meniscus_medial', 0.008, 'lateral')    # medial condyle: open towards lateral (axial)

# ---------------- ligaments ----------------
band('lig_patellar', [LM['pat_apex'] + Vector((0.0, 0, 0.006)), mm(27, -11, -6), mm(19, -10, -17), LM['tib_tuberosity'] + Vector((0.001, 0, 0))], 0.011, 0.0058, CRA, hug=['patella', 'tibia'], end_fan=1.2, round_=0.55)
band('lig_collateral_lateral', [LM['lat_epicondyle'] + Vector((0, 0, 0.003)), mm(-12, -40, 4), mm(-22, -38, -6), LM['fib_head'] + Vector((0, 0, -0.004))], 0.0095, 0.0035, LAT, hug=['femur', 'tibia', 'fibula'], end_fan=1.3)
band('lig_collateral_medial', [on('med_epicondyle', 0.0012, ['femur']), mm(-7, 25, -6), on('mcl_tibia', 0.0012, ['tibia'])], 0.0105, 0.003, MED)
band('lig_femoropatellar_lateral', [on('pat_lat', 0.001, ['patella']), mm(17, -37, 36), on('fab_lat', 0.001, ['fabella_lateral'])], 0.006, 0.0016, LAT)
band('lig_femoropatellar_medial', [on('pat_med', 0.001, ['patella']), mm(15, 22, 36), on('fab_med', 0.001, ['fabella_medial'])], 0.005, 0.0014, MED)
# cruciates cross in the intercondylar notch: cranial runs caudoproximal-lateral -> cranio-distal-medial
band('lig_cruciate_cranial', [LM['ccl_femur'], mm(-3, -10, 3), LM['ccl_tibia']], 0.0062, 0.0042, LAT, twist=1.4, round_=0.6, hug=None, end_fan=1.0)
band('lig_cruciate_caudal', [LM['cdl_femur'], mm(-15, -5, 2), LM['cdl_tibia']], 0.0068, 0.0044, MED, twist=-1.1, round_=0.6, hug=None, end_fan=1.0)
horn_lat_cr = cl + Vector((rxl * 0.9, 0.008, 0.0015))
band('lig_meniscotibial_cranial_lateral', [horn_lat_cr, (horn_lat_cr + LM['ccl_tibia']) / 2 + Vector((0.001, 0, 0.0004)), LM['ccl_tibia'] + Vector((0.003, -0.003, -0.0005))], 0.0035, 0.0018, UP, round_=0.6, hug=None, end_fan=1.0)
horn_lat_cd = cl + Vector((-rxl * 0.9, 0.008, 0.002))
band('lig_meniscofemoral', [horn_lat_cd, mm(-18, -8, 2), LM['cdl_femur'] + Vector((-0.004, 0.002, 0.001))], 0.0035, 0.0022, CAU, round_=0.6, hug=None, end_fan=1.0)

# ---------------- tendons & muscles ----------------
band('tendon_quadriceps', [LM['pat_base'] + Vector((-0.004, 0, -0.006)), mm(41, -13, 54), mm(37, -12, 75)], 0.018, 0.0055, CRA, hug=['patella', 'femur'], taper=lambda s: 0.9 + 0.4 * s, end_fan=1.0)
band('muscle_quadriceps', [mm(36, -12, 62), mm(36, -12, 100), mm(33, -11, 150)], 0.05, 0.024, CRA, hug=['femur'],
     taper=lambda s: 0.4 + 0.6 * math.sin(min(1.0, s * 1.5) * math.pi / 2), round_=0.85, end_fan=1.0)
band('tendon_long_digital_extensor', [on('ext_fossa', 0.0012, ['femur']), mm(13, -31, -4), on('ext_groove', 0.0018, ['tibia']), mm(8, -27, -40)], 0.0055, 0.0038, CRA, round_=0.7)
band('muscle_long_digital_extensor', [mm(9, -27, -30), mm(6, -25, -70), mm(0, -23, -110)], 0.017, 0.011, CRA, hug=['tibia'],
     taper=lambda s: max(0.25, math.sin(math.pi * min(1.0, s * 1.15))), round_=0.8, end_fan=1.0)
band('tendon_popliteus', [on('pop_origin', 0.0012, ['femur']), mm(-24, -36, -6), mm(-36, -18, -22)], 0.0055, 0.003, LAT, round_=0.7)

# ---------------- fat pad & parapatellar fibrocartilage ----------------
bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, location=mm(15, -10, -5))
fat = bpy.context.active_object; fat.name = 'fat_infrapatellar'; fat.data.name = fat.name
fat.scale = (0.0045, 0.0095, 0.0075); fat.rotation_euler = (0, math.radians(-25), 0)
bpy.ops.object.transform_apply(location=False, rotation=True, scale=True); bpy.ops.object.shade_smooth()
push_out(fat, ['femur', 'tibia', 'patella'], 0.0008)
band('cartilage_parapatellar_lateral', [mm(40, -27, 34), mm(37, -29, 24), mm(35, -27, 14)], 0.006, 0.0026, LAT, round_=0.7)

for o in list(bpy.data.objects):
    if o.type == 'MESH' and o.name.startswith(('lig_', 'tendon_', 'muscle_')):
        relax(o, HARD, 0.0005, rounds=2 if o.name.startswith('lig_cruciate') else 4)

print('STRUCTURES', len([o for o in bpy.data.objects if o.type == 'MESH']), sorted(o.name for o in bpy.data.objects if o.type == 'MESH'))
bpy.ops.wm.save_as_mainfile(filepath=out)
