# Re-export after editing Touring.blend. Web-only lamps and tyres stay live.
import bpy
from pathlib import Path
base=Path(bpy.data.filepath).parent
assert bpy.context.scene.get('wheelbase_m')==3.05
bpy.ops.object.select_all(action='DESELECT')
select=[o for o in bpy.context.scene.objects if o.type=='MESH' and 'slot' in o]
assert {o['slot'] for o in select}==set(range(6))
for o in select:o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(base.parent/'src'/'touring.glb'),export_format='GLB',use_selection=True,export_normals=True,export_animations=False,export_extras=True,export_apply=True,export_vertex_color='ACTIVE')
