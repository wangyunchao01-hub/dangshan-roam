"""A botanical street tree for the north approach. Branches, leaves and flowers share one local origin."""
import bpy,math,random,numpy as np
from math import sin,cos,pi
from mathutils import Vector
from pathlib import Path
base=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
random.seed(352)
R=random.random
def v(x,y,z):return Vector((x,y,z))
def radial(a,r,h):return v(r*cos(a),r*sin(a),h)
# A small transparent spray of young pear leaves and five-petalled flowers.
N=256
pix=np.zeros((N,N,4),dtype=np.float32)
def oval(x,y,r,w,theta,col):
 d=max(r,w)+1;l=max(0,int(x-d));b=max(0,int(y-d));a=min(N,int(x+d+1));t=min(N,int(y+d+1))
 if a<=l or t<=b:return
 Y,X=np.mgrid[b:t,l:a];X=X-x;Y=Y-y
 mask=((X*cos(theta)+Y*sin(theta))/r)**2+((Y*cos(theta)-X*sin(theta))/w)**2<=1
 pix[b:t,l:a,:][mask]=[*col,1]
buds=[]
for k in range(12):
 x,y=126,8;a=pi/2+random.uniform(-.96,.96);length=random.uniform(83,199)
 for j in range(12):
  x+=length/12*cos(a);y+=length/12*sin(a);a+=.036*(R()-.46)
  oval(x,y,length/19,1.47,a,(.27,.19,.12))
  leaf=a+(-1)**j*(.67+R()*.55);r=7+R()*13
  c=random.choice([(.31,.43,.19),(.42,.53,.18),(.51,.57,.24),(.29,.34,.08),(.45,.51,.25)])
  if j>1:oval(x+r*cos(leaf),y+r*sin(leaf),r,4+R()*4,leaf,c)
  if j>6 and R()>.61:buds.append((x+R()*19-9,y+R()*20))
for x,y in buds:
 z=R()*6;r=6+R()*6
 for k in range(5):
  a=z+k*2*pi/5
  c=R()*.23+.76
  oval(x+r*.58*cos(a),y+r*.58*sin(a),r*.58,r*.42,a,(c,c*.985,c*.94))
 oval(x,y,2.14,2.14,0,(.93,.73,.27))
im=bpy.data.images.new('Pear blossom',width=N,height=N,alpha=True)
im.pixels.foreach_set(pix.ravel());im.pack()
def material(name):
 m=bpy.data.materials.new(name);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Roughness'].default_value=.81
 if name=='Bloom':
  tex=m.node_tree.nodes.new('ShaderNodeTexImage');tex.image=im
  m.node_tree.links.new(tex.outputs['Color'],p.inputs[0]);m.node_tree.links.new(tex.outputs['Alpha'],p.inputs['Alpha'])
  m.diffuse_color=(.78,.81,.59,1);m.surface_render_method='DITHERED'
 else:
  p.inputs[0].default_value=(.118,.068,.035,1);m.diffuse_color=(.118,.068,.035,1)
 return m
wood=[];leaves=[]
def branch(p,q,r,s,n=5):
 t=(q-p).normalized();side=t.cross(v(0,1,0)).normalized();u=t.cross(side)
 ring=[side*cos(i*pi*2/n)+u*sin(i*pi*2/n) for i in range(n)]
 for j,k in enumerate(ring):
  w=ring[(j+1)%n];wood.append((p+r*k,p+r*w,q+s*w,q+s*k))
def spray(p,ang):
 for j in range(5):
  a=ang+j*2.39+R()*.44
  axis=radial(a,.4+R()*.79,R()*1.56-.42).normalized()
  side=axis.cross(radial(a+1.25,1,R()*.8-.45)).normalized()
  u=axis.cross(side);side=(side*cos(j*.81)+u*sin(j*.81))*(.33+R()*.26)
  b=p+axis*(.78+R()*.56)
  leaves.append((p-side,p+side,b+side,b-side))
p=v(0,0,-.09)
for i in range(7):
 q=v(.10*sin(i*.73),.10*sin(i*.87),.55*(i+1));branch(p,q,.255-i*.021,.234-i*.021,10);p=q
for i in range(13):
 a=i*2.399+R()*.28
 p=v(0,0,2.29+i*.111);R1=(1-i*.049)*(1.75+R()*.82)
 elbow=p+radial(a,R1*.58,.67+R()*.55)
 q=elbow+radial(a+.38,R1*.49,.36+i*.12+R()*.54)
 branch(p,elbow,.101,.066,7);branch(elbow,q,.071,.042,7)
 for j in range(5):
  t=a+j*2.39-.58
  root=q.lerp(elbow,R()*.67)
  tip=root+radial(t,.38+R()*.73,.24+R()*1.16)
  branch(root,tip,.032,.012)
  for k in range(3):
   x=tip+radial(t+k*2.39,.24+R()*.52,R()*.79-.14)
   branch(tip,x,.012,.004,3);spray(x,t)
for name,quads in [('Bark',wood),('Bloom',leaves)]:
 mesh=bpy.data.meshes.new(name)
 mesh.from_pydata([pt for f in quads for pt in f],[],[(4*i,4*i+1,4*i+2,4*i+3) for i in range(len(quads))])
 mesh.materials.append(material(name))
 if name=='Bloom':
  tex=mesh.uv_layers.new(name='UVMap')
  for i,item in enumerate(tex.data):item.uv=((0,0),(1,0),(1,1),(0,1))[i%4]
 obj=bpy.data.objects.new(name,mesh);scene.collection.objects.link(obj)
for area in bpy.context.screen.areas:
 if area.type=='VIEW_3D':
  v3=area.spaces.active;v3.overlay.show_overlays=False;v3.shading.color_type='TEXTURE'
  v3.region_3d.view_distance=12;v3.region_3d.view_location=(0,0,3.5)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(base/'Pear.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(base.parent/'src/pear-tree.glb'),export_format='GLB',export_image_format='AUTO',export_animations=False)
