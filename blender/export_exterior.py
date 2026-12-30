"""Publish a master from within the project. Canvas maps stay live in the application."""
from pathlib import Path
import bpy
base=Path(bpy.data.filepath).parent
scene=bpy.context.scene
site=scene['site']
assert site in ('NorthGate','Liwang','Wanda','SouthStation')
out=base.parent/'src'/(site.lower()+'.glb')
assert out.parent.is_dir()
bpy.ops.object.select_all(action='DESELECT')
for o in scene.objects:
 if o.type=='MESH' and not o.hide_render:
  if 'surface' not in o:o['surface']='build'
  o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',use_selection=True,
 export_normals=True,export_animations=False,export_extras=True,export_apply=True,
 export_texcoords=True,export_vertex_color='ACTIVE',export_materials='NONE')
print(site,len(bpy.context.selected_objects),out.stat().st_size,'bytes')
