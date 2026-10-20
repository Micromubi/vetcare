# Export the region model to GLB with one named node per structure.
# usage: blender -b stifle.blend --python materials.py --python export_glb.py -- out.glb
import bpy, sys
argv = sys.argv[len(sys.argv) - sys.argv[::-1].index('--'):]
for o in list(bpy.data.objects):
    if o.type != 'MESH':
        bpy.data.objects.remove(o, do_unlink=True)
bpy.ops.export_scene.gltf(filepath=argv[0], export_format='GLB', export_yup=True, export_apply=True, export_normals=True,
                          export_texcoords=True, export_materials='EXPORT', export_animations=False, export_cameras=False, export_lights=False)
print('EXPORTED', argv[0], len(bpy.data.objects))
