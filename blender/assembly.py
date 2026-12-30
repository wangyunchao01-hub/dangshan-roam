"""Collect the five local masters in a self-contained metric Blender scene.
A timeline marker selects each review camera. The ground is neutral and can
be hidden independently, since in-game terrain and traffic stay in Three.js.
"""
import bpy,math,sys
from pathlib import Path
from mathutils import Vector
base=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
scene.name='砀山 · 五处地标'
scene.unit_settings.system='METRIC'
scene.frame_start=1;scene.frame_end=150
scene['guide']='时间轴 1 梨花广场，31 北关牌楼，61 梨王阁，91 万达广场，121 砀山南站。独立楼体按漫游地图坐标布置，米制，北向为 +Y。'
scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=True
scene.render.resolution_x=1920;scene.render.resolution_y=1080;scene.render.resolution_percentage=100
scene.view_settings.exposure=-1.65
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast'
scene.world=bpy.data.worlds.new('Daylight');scene.world.use_nodes=True
nb=scene.world.node_tree
sky=nb.nodes.new('ShaderNodeTexSky');sky.sky_type='NISHITA';sky.sun_elevation=.64;sky.sun_rotation=-.33;sky.sun_size=.049
nb.links.new(sky.outputs[0],nb.nodes['Background'].inputs[0])
nb.nodes['Background'].inputs[1].default_value=.265
def new_group(name):
 coll=bpy.data.collections.new(name);scene.collection.children.link(coll)
 return coll
cameras=new_group('06 取景机位')
stages=new_group('07 中性地台 · 仅用于看模')
surface=bpy.data.materials.new('雾灰');surface.use_nodes=True
bs=surface.node_tree.nodes.get('Principled BSDF')
bs.inputs['Base Color'].default_value=(.185,.202,.219,1)
bs.inputs['Roughness'].default_value=.59
items=[
 ('Lihua','梨花广场',(43,-202,154),(0,0,4),34,445),
 ('NorthGate','北关牌楼',(25,3,3.4),(0,0,6.7),28,49),
 ('Liwang','梨王阁',(-58,18,12),(0,0,12.4),33,72),
 ('Wanda','万达广场',(-97,119,34),(20,-17,11),34,286),
 ('SouthStation','砀山南站',(110,89,23),(10,10,6.6),27,271)]
for i,(key,name,position,look,lens,size) in enumerate(items):
 with bpy.data.libraries.load(str(base/(key+'.blend')),link=False) as (src,dst):
  dst.scenes=src.scenes[:1]
 old=dst.scenes[0]
 anchor=Vector((old['east_m'],-old['south_m'],0))
 group=new_group('%02d '%(i+1)+name)
 pivot=bpy.data.objects.new(name,None);pivot.location=anchor;group.objects.link(pivot)
 pivot['asset']=key;pivot['origin_m']=anchor[:]
 for part in old.collection.children:
  geo=[obj for obj in part.objects if obj.type=='MESH']
  if not geo:continue
  child=bpy.data.collections.new(name+' · '+part.name);group.children.link(child)
  for obj in geo:
   child.objects.link(obj);obj.parent=pivot;obj['site']=key
   if obj.get('surface')=='paving':obj.hide_render=True
 bpy.data.scenes.remove(old)
 mesh=bpy.data.meshes.new(name+' · 台面')
 mesh.from_pydata([(-size,-size,-.083),(size,-size,-.083),(size,size,-.083),(-size,size,-.083)],[],[(0,1,2,3)])
 mesh.materials.append(surface)
 plane=bpy.data.objects.new(mesh.name,mesh);plane.location=anchor;stages.objects.link(plane)
 c=bpy.data.cameras.new(name);o=bpy.data.objects.new(name+' · 相机',c);cameras.objects.link(o)
 c.lens=lens;c.clip_start=.08;c.clip_end=size*2.12
 o.location=anchor+Vector(position)
 o.rotation_euler=(Vector(look)-Vector(position)).to_track_quat('-Z','Y').to_euler()
 marker=scene.timeline_markers.new(name,frame=i*30+1);marker.camera=o
 if i==0:scene.camera=o
scene.frame_set(1)
for a in bpy.context.screen.areas:
 if a.type=='VIEW_3D':
  v=a.spaces.active;v.overlay.show_overlays=False;v.clip_end=16000
  v.shading.color_type='MATERIAL';v.shading.show_cavity=True;v.shading.cavity_type='BOTH'
  v.region_3d.view_location=(1385,1434,8);v.region_3d.view_distance=208
  v.region_3d.view_perspective='CAMERA'
# Use the native object colour for the untextured Workbench preview.
for obj in scene.objects:
 if obj.type!='MESH' or not obj.data.color_attributes:continue
 attr=obj.data.color_attributes.get('Color')
 if not attr:continue
 col=attr.data[len(attr.data)//2].color
 obj.data.materials[0].diffuse_color=col
bpy.ops.file.pack_all()
assert not any(img.source=='FILE' and not img.packed_file and img.type=='IMAGE' for img in bpy.data.images)
print('Assembled',len(scene.objects),'objects',len(cameras.objects),'cameras',len(bpy.data.images),'images')
bpy.ops.wm.save_as_mainfile(filepath=str(base/'Dangshan.blend'),compress=True)
if '--preview' in sys.argv:
 scene.render.resolution_percentage=75;scene.cycles.samples=12
 scene.render.image_settings.file_format='JPEG';scene.render.image_settings.quality=94
 for i,(key,*_) in enumerate(items):
  scene.frame_set(1+30*i)
  scene.render.filepath=str(base.parent/'work/blendcheck'/('cycles-'+key+'.jpg'))
  bpy.ops.render.render(write_still=True)
