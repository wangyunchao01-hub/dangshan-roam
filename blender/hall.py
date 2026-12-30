"""Build an editable Blender master, then export its render meshes in glTF Y-up."""
import bpy, math, json, sys
from math import cos,sin,pi,sqrt,atan2
from mathutils import Vector
from pathlib import Path
base=Path(__file__).resolve().parent
survey=json.loads((base/'footprint.json').read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
scene['east_m'],scene['south_m']=survey['flower']
scene['artist_note']='梨花广场 | 原点在玻璃中庭中心，+X 东，+Y 北。建筑形体参考航拍推绘。'
scene.render.engine='CYCLES'
scene.cycles.samples=16
scene.world=bpy.data.worlds.new('Sky')
scene.world.use_nodes=True
node=scene.world.node_tree
sky=node.nodes.new('ShaderNodeTexSky')
sky.sky_type='NISHITA'
sky.sun_elevation=.53;sky.sun_rotation=2.6
node.links.new(sky.outputs[0],node.nodes['Background'].inputs[0])
node.nodes['Background'].inputs[1].default_value=.36
materials={}
def mat(name,col,metal,rough):
 m=bpy.data.materials.new('LH_'+name)
 rgb=[((int(col[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4)]
 m.diffuse_color=(*rgb,1)
 m.metallic=metal;m.roughness=rough;m.use_nodes=True
 s=m.node_tree.nodes['Principled BSDF']
 for k,v in [('Base Color',(*rgb,1)),('Metallic',metal),('Roughness',rough)]:s.inputs[k].default_value=v
 materials[name]=m
for d in [
 ('Zinc','b2a496',.43,.31),('Cap','d9cbb6',.36,.31),('Pearl','e4dfd0',.32,.29),
 ('Brass','cba578',.54,.24),('Bronze','77634d',.57,.32),('Shadow','25343a',.36,.47),
 ('Reveal','535c60',.4,.46),('Wall','396272',.31,.16),('Skylight','516e77',.37,.18),
 ('Frame','34474c',.47,.32),('Joint','6f7373',.42,.47),('Blade','ada698',.5,.33),
 ('Stone','aaa194',.03,.58),('LED','f8daa3',.11,.27),('Timber','906746',.04,.48)
]:mat(*d)
parts={}
def group(name):
 global collection
 collection=bpy.data.collections.new(name);scene.collection.children.link(collection)
def part(name):
 key=(collection,name)
 if key not in parts:parts[key]=[[],[],[],[]]
 return parts[key]
def quad(m,p,q,r,s,smooth=False,uv=None):
 verts,faces,norms,uvs=part(m)
 n=len(verts)
 verts.extend((p,q,r,s));faces.append((n,n+1,n+2,n+3))
 norms.append(smooth);uvs.extend(uv or ((0,0),(1,0),(1,1),(0,1)))
def edge(m,A,B,smooth=True,repeats=1):
 # rings are CCW in Blender XY. Go up outside, then inward on roof.
 verts,faces,soft,uvs=part(m)
 n=len(A);offset=len(verts)
 for i in range(n+1):
  verts.extend((A[i%n],B[i%n]))
 for i in range(n):
  j=offset+i*2;faces.append((j,j+2,j+3,j+1))
  t=i/n*repeats;u=(i+1)/n*repeats
  soft.append(smooth);uvs.extend(((t,0),(u,0),(u,1),(t,1)))
def beam(m,a,b,width,height,cap=False):
 a=Vector(a);b=Vector(b);v=(b-a).normalized()
 w=v.cross(Vector((0,0,1)) if abs(v.z)<.99 else Vector((0,1,0))).normalized()
 h=v.cross(w)*height*.5;w*=width*.5
 corners=[w+h,-w+h,-w-h,w-h]
 for i,c in enumerate(corners):
  d=corners[(i+1)%4];quad(m,a+c,a+d,b+d,b+c)
 if cap:
  quad(m,*[a+c for c in reversed(corners)]);quad(m,*[b+c for c in corners])
def build():
 import bmesh
 for (coll,name),(vs,fs,ss,uvs) in parts.items():
  mesh=bpy.data.meshes.new(coll.name[:2]+'_'+name)
  mesh.from_pydata(vs,[],fs);mesh.materials.append(materials[name])
  tex=mesh.uv_layers.new(name='UVMap')
  for loop,uv in zip(tex.data,uvs):loop.uv=uv
  for face,s in zip(mesh.polygons,ss):face.use_smooth=s
  bm=bmesh.new();bm.from_mesh(mesh)
  bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.00008)
  for e in bm.edges:
   if e.is_manifold and e.calc_face_angle()>.49:e.smooth=False
  bm.to_mesh(mesh);bm.free();mesh.update()
  obj=bpy.data.objects.new(mesh.name,mesh)
  coll.objects.link(obj)
  obj['finish']=name
 parts.clear()
def wing(a,l,w,idx):
 group('%02d Petal  ·  花翼'%idx)
 # XY is East / North. Match the existing collision ring at balcony level.
 def local(x,y,z):return Vector((cos(a)*x+sin(a)*y,-sin(a)*x+cos(a)*y,z))
 def pt(t,r=1,h=0,shift=0):
  k=cos(t)
  return local(.549*l+.455*l*r*k+shift,w*r*sin(t)*(1+.22*k-.08*k*k),h)
 N=128
 def ring(r,h,shift=0,bow=0):
  return [pt(t,r,h+bow*(.65*cos(t)+.17*cos(2*t)-.12),shift) for t in (2*pi*i/N for i in range(N))]
 def skin(m,r,h,R,H,bow=0,bow2=None,shift=0,shift2=None,smooth=True):
  edge(m,ring(r,h,shift,bow),ring(R,H,shift if shift2==None else shift2,bow if bow2==None else bow2),smooth)
 skin('Stone',.947,-.32,.947,.37);skin('Cap',.947,.37,.917,.42)
 # Inset lower floor, upper gallery and real projecting shadowboxes.
 for level,(y,top,r) in enumerate([(.4,6.07,.917),(7.18,11.16,.938),(11.49,15.73,.941)]):
  edge('Wall',ring(r,y),ring(r,top),False,8)
  for offset,m,t in [(.05,'Frame',.13),(.28,'Bronze',.09),(top-y-.58,'Frame',.15),(top-y-.36,'Shadow',.34)]:
   skin(m,r+.003,y+offset,r+.003,y+offset+t)
  if level==0:skin('Shadow',r+.002,.43,r+.002,.88)
  for j in range(N):
   t=2*pi*j/N
   if cos(t)<-.825:continue
   p=pt(t,r+.003,y);q=pt(t,r+.003,top)
   # mullions have a dark return and a champagne-coloured outer edge
   beam('Frame',p,q,.105,.116)
   if j%2==0:
    k=pt(t,r+.012,y)
    beam('Blade',k,k+Vector((0,0,top-y)),.124,.143)
  if level==1:
   skin('Shadow',.95,11.13,.95,11.56)
   skin('Brass',.953,11.23,.953,11.32)
   skin('Reveal',.956,11.55,.928,11.56)
 for h,r in [(6.03,.974),(15.70,1.016)]:
  skin('Bronze',.908,h,r-.005,h+.18)
  skin('Shadow',r-.005,h+.18,r,h+.28)
  skin('Pearl',r,h+.28,r,h+.64)
  skin('Brass',r,h+.64,r-.003,h+.71)
  skin('LED',r-.003,h+.71,r-.003,h+.832)
  skin('Shadow',r-.003,h+.832,r-.009,h+1.12)
  skin('Cap',r-.009,h+1.12,.918,h+1.176)
  for j in range(N):
   t=2*pi*j/N
   if cos(t)<-.86:continue
   beam('Timber',pt(t,.913,h-.024),pt(t,r-.005,h+.155),.059,.066)
 # Rolled perimeter, standing-seam opaque roof and clerestory.
 arch=1.18+(idx%3)*.085
 skin('Bronze',.956,16.62,1.026,17.12,0,arch*.72)
 skin('Brass',1.026,17.12,1.023,17.37,arch*.72,arch)
 skin('Pearl',1.023,17.37,1.014,17.49,arch)
 skin('Cap',1.014,17.49,.991,17.57,arch)
 skin('Joint',.991,17.57,.988,17.59,arch)
 skin('Zinc',.988,17.59,.774,18.16,arch,arch*.91)
 skin('Brass',.774,18.16,.765,18.22,arch*.91)
 skin('Shadow',.765,18.22,.699,18.16,arch*.91,arch*.72)
 skin('Skylight',.699,18.16,.68,19.68,arch*.72,arch*.60)
 skin('LED',.682,19.58,.682,19.74,arch*.60)
 skin('Pearl',.688,19.72,.695,19.97,arch*.60)
 skin('Cap',.695,19.97,.671,20.23,arch*.60)
 for i in range(12):
  r=.671-i*.055
  def rise(k):return 20.23+1.12*(1-(k/.671)**2)
  skin('Cap',r,rise(r),r-.055,rise(r-.055),r*.895,(r-.055)*.895)
 edge('Cap',ring(.011,21.35),ring(.0003,21.35))
 for j in range(N):
  t=2*pi*j/N;factor=.65*cos(t)+.17*cos(2*t)-.12
  beam('Joint',pt(t,.985,17.616+arch*factor),pt(t,.778,18.176+arch*.91*factor),.049,.045)
  if j%2==0:
   beam('Blade',pt(t,.999,17.571+arch*factor),pt(t,.779,18.196+arch*.91*factor),.063,.053)
   beam('Bronze',pt(t,.707,18.177+arch*.91*factor),pt(t,.685,19.77+arch*.60*factor),.127,.14)
 # Curved daylights with a segmented blue-glass vault; each rib follows a leaf vein.
 def pane(u,v):
  X=.565*l+u*.241*l
  Y=w*.408*sqrt(max(0,1-u*u))*(1+.18*u)*v
  return local(X,Y,22.07+.31*u-.49*u*u-.49*v*v)
 for i in range(10):
  t=-.97+i*.194
  for j in range(8):
   v=-1+j*.25
   p,q,r,s=pane(t,v),pane(t+.194,v),pane(t+.194,v+.25),pane(t,v+.25)
   quad('Skylight',p,q,r,s)
   beam('Pearl',p,s,.52,.274)
   if i==9:beam('Pearl',q,r,.52,.274)
   if j in (0,7):
    b,c=(p,q) if j==0 else (r,s)
    dz=Vector((0,0,1.04))
    quad('Frame',b-dz,c-dz,c,b)
    beam('Brass',b,c,.218,.152)
   elif j%2==0:beam('Frame',p,q,.065,.071)
 for s in (-1,1):
  for j in range(8):
   v=s*(1-j*.25);p=pane(s*.97,v);q=pane(s*.97,v-s*.25);dz=Vector((0,0,1.04))
   quad('Reveal',p,q,q-dz,p-dz)
 build()
for idx,wing_data in enumerate(survey['petals'],1):wing(**wing_data,idx=idx)
group('06 Atrium  ·  中庭')
def circle(r,h,n=80,phase=0):return [Vector((r*cos(i*2*pi/n+phase),r*sin(i*2*pi/n+phase),h)) for i in range(n)]
edge('Stone',circle(17,-.15),circle(17,.45))
edge('Wall',circle(16.94,.44),circle(16.94,16.32),False,8)
for h in (5.86,10.9,15.81):
 edge('Pearl',circle(17.24,h),circle(17.24,h+.52))
 edge('LED',circle(17.25,h+.54),circle(17.25,h+.69))
for j in range(40):
 a=2*pi*j/40
 beam('Blade',(17*cos(a),17*sin(a),.12),(17*cos(a),17*sin(a),16.3),.2,.2)
def crown(i,j):
 a=j*pi/20+i*.016
 return Vector((17*cos(i*.123)*cos(a),17*cos(i*.123)*sin(a),16.11+6.12*sin(i*.123)))
for i in range(12):
 for j in range(40):
  p,q,r,s=crown(i,j),crown(i,j+1),crown(i+1,j+1),crown(i+1,j)
  quad('Skylight',p,q,r,s)
  beam('Pearl',p,s,.117,.104)
  if i%2==0:beam('Brass',p,q,.082,.087)
  if j%2==0 and i<9:beam('Blade',p,r,.062,.067)
edge('Brass',circle(1.75,22.17),circle(.01,22.48))
build()
group('07 Portico  ·  北入口')
# Portico is centred on the existing north path. The approach remains unobstructed.
def front(x,y,h):return Vector((x*.996+.088*y,y*.996-.088*x,h))
for k in (-1,1):
 for x in (7.32,9.7):
  p=front(x*k,22,.035)
  beam('Bronze',p,front(x*k,20,5.37),.259,.32,True)
  beam('Pearl',p,front((x+1.72)*k,24,5.37),.223,.245,True)
for i in range(18):
 l=-13.5+i*1.5;r=l+1.5
 def roof(x,d):return front(x,d,5.17+x*x*.0042+d*.014)
 p,q,r1,s=roof(l,11),roof(r,11),roof(r,25),roof(l,25)
 quad('Skylight',p,q,r1,s)
 beam('Frame',p,s,.18,.26)
 beam('Pearl',s,r1,.34,.46)
 beam('LED',s-Vector((0,0,.22)),r1-Vector((0,0,.22)),.38,.093)
for i in range(-4,5):
 p=front(i*1.8,16.89,.14)
 beam('Brass',p,front(i*1.8,16.89,5.26),.192,.22)
 if i<4:
  q=front((i+1)*1.8,16.89,.14)
  quad('Wall',q,p,p+Vector((0,0,5.1)),q+Vector((0,0,5.1)))
  beam('Frame',p+Vector((0,0,3.14)),q+Vector((0,0,3.14)),.23,.18)
  u=front(i*1.8+.23,17.04,.94)
  beam('Cap',u,u+Vector((0,0,.97)),.04,.04)
build()
# Keep a useful camera and soft light for the editable file; exclude them from the web asset.
group('08 Review  ·  检查机位')
def camera(name,p,target,lens):
 c=bpy.data.cameras.new(name);o=bpy.data.objects.new(name,c);collection.objects.link(o)
 c.lens=lens;c.clip_end=1400;o.location=p;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
 return o
scene.camera=camera('Aerial',(34,-197,112),(0,0,8),39)
camera('Portico',(6,73,4),(2,0,10),33)
sun=bpy.data.lights.new('Sun','SUN');sun.energy=2.25;sun.angle=.09
light=bpy.data.objects.new('Sun',sun);light.rotation_euler=(.43,.68,-.16);collection.objects.link(light)
for area in bpy.context.screen.areas:
 if area.type=='VIEW_3D':
  v=area.spaces.active;v.overlay.show_overlays=False;v.clip_end=3000
  v.shading.color_type='MATERIAL';v.shading.show_cavity=True
  v.region_3d.view_distance=214;v.region_3d.view_location=(0,0,8)
obj=[o for o in scene.objects if o.type=='MESH']
for o in obj:o.select_set(True)
bpy.context.view_layer.objects.active=obj[0]
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(base/'Lihua.blend'),compress=True)
exec((base/'export_hall.py').read_text(),{'__file__':str(base/'export_hall.py')})
