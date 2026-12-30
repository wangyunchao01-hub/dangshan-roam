import bpy
from pathlib import Path
base=Path(bpy.data.filepath).parent
assert (base.parent/'src').is_dir() and bpy.data.objects.get('Bloom')
bpy.ops.export_scene.gltf(filepath=str(base.parent/'src/pear-tree.glb'),export_format='GLB',export_image_format='AUTO',export_animations=False)
