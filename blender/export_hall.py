"""Run with the master open to publish edits to the Three.js source."""
from pathlib import Path
import bpy
base=Path(bpy.data.filepath).parent
scene=bpy.context.scene
out=base.parent/'src/lihualand.glb'
assert out.parent.is_dir() and scene.get('east_m')==1385, 'Use the master inside the unpacked source project.'
objects=[o for o in scene.objects if o.type=='MESH' and not o.hide_render]
assert len(objects)>=10 and all(o.data.materials for o in objects)
bpy.ops.object.select_all(action='DESELECT')
for o in objects:o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',use_selection=True,export_yup=True,export_texcoords=True,export_normals=True,export_animations=False,export_cameras=False,export_lights=False,export_materials='EXPORT',export_apply=True,export_extras=True)
print('Hall:',len(objects),sum(len(o.data.polygons) for o in objects),'faces',out.stat().st_size,'bytes')
