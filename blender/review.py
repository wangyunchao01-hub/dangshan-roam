"""Set a matching camera and daylight in the five individual Blender files."""
import bpy
from pathlib import Path
from mathutils import Vector
base=Path(__file__).resolve().parent
with bpy.data.libraries.load(str(base/'Dangshan.blend'),link=False) as (src,dst):
 dst.scenes=src.scenes[:1]
review=dst.scenes[0]
shots=[]
for i,key in enumerate(['Lihua','NorthGate','Liwang','Wanda','SouthStation']):
 review.frame_set(1+30*i)
 camera=review.camera
 anchor=next(o for o in review.objects if o.get('asset')==key)
 shots.append((key,camera.location-anchor.location,camera.rotation_euler.copy(),camera.data.lens))
for key,p,r,lens in shots:
 bpy.ops.wm.open_mainfile(filepath=str(base/(key+'.blend')),load_ui=True,use_scripts=False)
 bpy.context.preferences.filepaths.save_version=0
 s=bpy.context.scene
 s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
 s.view_settings.exposure=-1.38
 node=s.world.node_tree
 sky=next(n for n in node.nodes if n.type=='TEX_SKY')
 sky.sun_elevation=.64;sky.sun_rotation=-.33;sky.sun_size=.049
 node.nodes['Background'].inputs[1].default_value=.265
 c=s.camera
 if not c:
  c=bpy.data.objects.new('建筑机位',bpy.data.cameras.new(key));s.collection.objects.link(c)
  s.camera=c
 c.location=p;c.rotation_euler=r;c.data.lens=lens;c.data.clip_end=1500
 for area in bpy.context.screen.areas:
  if area.type=='VIEW_3D':
   v=area.spaces.active;v.overlay.show_overlays=False;v.clip_end=4500;v.shading.show_cavity=True
   v.region_3d.view_perspective='CAMERA'
 bpy.ops.wm.save_as_mainfile(filepath=str(base/(key+'.blend')),compress=True)
 print(key,lens,len(s.objects))
