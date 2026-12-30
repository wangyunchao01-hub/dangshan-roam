"""Build from captured production geometry. Metres, Blender X east, Y north, Z up."""
from pathlib import Path
import math,json,struct,sys,os
import numpy as np
import bpy
from mathutils import Vector
from math import sin,cos,atan2,pi,hypot,sqrt
base=Path(__file__).resolve().parent
sys.path.insert(0,str(base))
src=base.parent/'src'
temp=base.parent/'work/refit'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
scene.name='砀山 · 建筑与桥梁'
scene.unit_settings.system='METRIC'
scene.world=bpy.data.worlds.new('Day')
scene.world.color=(.44,.54,.68)
scene.render.engine='CYCLES';scene.cycles.samples=12
def collection(name,parent=None):
 c=bpy.data.collections.new(name)
 (parent or scene.collection).children.link(c)
 return c
titles={'third':'三小 · 本部推绘','wenhua':'文化街小吃街','jinyue':'金悦城夜市','experimental':'实验小学 · 本部','westPrimary':'西关小学','sixth':'六中 · 民族学校','gucheng':'古城小学','fuxiao':'砀师附小 · 新校区','layout':'道路、地面和建筑底模','first':'一小 · 梨花校区','fourth':'四中 · 高中部','fifth':'五中 · 东关老校址','city':'街区','bridges':'护城河 · 四关桥','new':'砀山中学 · 新','old':'砀山中学 · 老','secondNew':'二中 · 新','secondOld':'二中 · 老','trees':'行道树 · 八种近景树冠'}
zones={k:collection(v) for k,v in titles.items()}
def coords(p):
 return np.column_stack([p[:,0],-p[:,2],p[:,1]]).astype('f')
def verts(mesh,P,F):
 mesh.vertices.add(len(P))
 mesh.vertices.foreach_set('co',P.ravel())
 mesh.loops.add(F.size)
 mesh.loops.foreach_set('vertex_index',F.ravel())
 mesh.polygons.add(len(F))
 mesh.polygons.foreach_set('loop_start',np.arange(0,F.size,3,dtype='i'))
 mesh.update()
mats={}
def material(k):
 if k in mats:return mats[k]
 m=mats[k]=bpy.data.materials.new(k);m.use_nodes=True
 n=m.node_tree.nodes;link=m.node_tree.links.new
 shader=n.get('Principled BSDF')
 tint=n.new('ShaderNodeVertexColor');tint.layer_name='Tint';tint.location=(-640,-70)
 color=tint.outputs[0]
 p=temp/(k+'.png')
 if p.exists():
  im=n.new('ShaderNodeTexImage');im.location=(-780,260)
  im.image=bpy.data.images.load(str(p));im.image.pack();im.image.filepath='//atlas/'+k+'.png'
  mix=n.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1;mix.location=(-320,120)
  link(color,mix.inputs[1]);link(im.outputs[0],mix.inputs[2]);color=mix.outputs[0]
  if k=='tree':link(im.outputs['Alpha'],shader.inputs['Alpha'])
 link(color,shader.inputs['Base Color'])
 if k in ('nightBoards','nightBulbs'):
  link(color,shader.inputs['Emission Color'])
  shader.inputs['Emission Strength'].default_value=1.4 if k=='nightBulbs' else .35
 shader.inputs['Roughness'].default_value=.24 if 'Glass' in k else .73
 return m
def tint(mesh,colors):
 col=mesh.color_attributes.new(name='Tint',type='FLOAT_COLOR',domain='POINT')
 col.data.foreach_set('color',np.column_stack([colors,np.ones(len(colors),'f')]).astype('f').ravel())
def attach(mesh,group,name):
 obj=bpy.data.objects.new(name,mesh);group.objects.link(obj)
 return obj
info=json.loads((temp/'mesh.json').read_text())
binfile=np.memmap(temp/'mesh.bin',mode='r',dtype='B')
meshlist=[]
for i,row in enumerate(info['meta']):
 zone,name,k,start,n,nf=(row[k] for k in ['zone','mat','key','start','n','nf'])
 def part(off,d,dtype='f'):
  return np.frombuffer(binfile,dtype,count=(nf if off==8 else n)*d,offset=start+n*4*off).reshape(-1,d)
 P=coords(part(0,3));C=part(3,3).copy();UV=part(6,2);F=part(8,3,'i')
 mesh=bpy.data.meshes.new(name)
 verts(mesh,P,F)
 if zone=='trees':
  kind=int(name.split(' · ')[-2].split()[-1])
  x,y,h=P.T
  bark=(UV[:,0]>.5)&(UV[:,0]<.75)&(UV[:,1]>.5)&(UV[:,1]<.75)
  r=np.hypot(x,y)
  swell=1+.34*np.exp(-np.maximum(h,0)*5)*bark
  x*=swell;y*=swell
  t=np.clip(h/max(h),0,1)
  x+=np.sin(y*1.17+kind)*t*.16
  y+=np.sin(x*.82-kind)*t*.13
  h-=np.maximum(0,r-.75)**1.5*(.041 if kind<6 else .065)*t
  C*=np.column_stack([.87+.16*t,.9+.11*t,.94-.04*t])
  mesh.vertices.foreach_set('co',P.ravel());mesh.update()
 elif k not in ('glow','goldScreen','paint','ao','road','paving','lawn','nhPond','archNames'):
  h=P[:,2]
  shade=np.clip(np.exp(-np.maximum(0,h)*.78),0,1)
  C*=np.column_stack([1-.23*shade,1-.195*shade,1-.135*shade])
  if k in ('roof','outer'):
   x,y=P[:,:2].T
   C*=(.968+.016*np.sin(.69*x+.38*y)+.012*np.sin(1.12*y-.3*x))[:,None]
  if k in ('build','solid') and zone=='bridges':
   C*=(1-.23*np.clip((.5-h)/1.6,0,1))[:,None]
  if k in ('nhGlass','schoolGlass','htGlass','shopGlass'):
   C*=np.array([.91,.968,1.025],'f')
 mesh.uv_layers.new(name='UVMap',do_init=False).data.foreach_set('uv',UV[F.ravel()].ravel())
 tint(mesh,C);mesh.materials.append(material(k))
 obj=attach(mesh,zones[zone],name)
 obj['batch']=i;obj['region']=zone;obj['surface']=name
 if zone=='trees':obj.location=(kind*11-42,1240,0)
 if zone!='layout':meshlist.append(obj)
 if not i%150:print('Imported',i,flush=True)
def save_shells():
 with (src/'districts.dsm').open('wb') as f:
  f.write(struct.pack('<II',0x44534d31,len(meshlist)))
  for obj in meshlist:
   mesh=obj.data
   n=len(mesh.vertices)
   p=np.empty((n,3),'f');mesh.vertices.foreach_get('co',p.ravel())
   c=np.empty((n,4),'f');mesh.color_attributes['Tint'].data.foreach_get('color',c.ravel())
   xyz=np.column_stack([p[:,0],p[:,2],-p[:,1]])
   f.write(struct.pack('<II',n,len(mesh.polygons)))
   f.write(xyz.astype('<f').tobytes())
   f.write(np.clip(np.rint(c[:,:3]*8192),0,65535).astype('<u2').tobytes())
   if n%2:f.write(bytes(2))
save_shells()
print('Returned',len(meshlist),flush=True)
if '--shells' in sys.argv:
 bpy.ops.wm.save_as_mainfile(filepath=str(temp/'shells.blend'),compress=True)
else:
 exec((base/'streetscape.py').read_text())

