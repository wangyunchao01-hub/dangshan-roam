"""Open each saved file, including the assembled scene. No rendering or writes."""
from pathlib import Path
import bpy,math,sys
from mathutils import Vector
base=Path(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else Path(__file__).resolve().parent
def check(path):
 bpy.ops.wm.open_mainfile(filepath=str(path),load_ui=False,use_scripts=False)
 scene=bpy.context.scene
 assert not bpy.data.libraries
 for img in bpy.data.images:
  if img.source=='FILE' and img.type=='IMAGE':assert img.packed_file, img.name
 meshes=[o for o in scene.objects if o.type=='MESH']
 assert meshes and all(len(o.data.polygons) for o in meshes)
 print(path.name,len(meshes),len(bpy.data.images))
 return scene,meshes
names=['Lihua','NorthGate','Liwang','Wanda','SouthStation']
count={}
for key in names+['Pear','Touring']:
 scene,meshes=check(base/(key+'.blend'))
 if key not in names:continue
 assert scene.camera
 count[key]=(len(meshes),Vector((scene['east_m'],-scene['south_m'],0)))
scene,meshes=check(base/'Dangshan.blend')
assert len(scene.timeline_markers)==5
cameras=set()
for i,key in enumerate(names):
 scene.frame_set(1+30*i)
 cameras.add(scene.camera.name)
 n,p=count[key]
 assert sum(o.get('site')==key for o in meshes)==n
 pivot=next(o for o in scene.objects if o.get('asset')==key)
 assert (pivot.location-p).length<.001
 assert (scene.camera.location-p).length<300
assert len(cameras)==5
print('Pass: all five cameras, all model meshes, origins and packed images')
