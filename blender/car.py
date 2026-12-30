"""Rebuild the paint and glass of the player's car, retaining the original axle sockets."""
import bpy, json, math
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
from pathlib import Path
base=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
scene['wheelbase_m']=3.050;scene['body_length_m']=5.160
scene['key']='车头 +Y 方向，原点在轴间基准面。轮胎和车灯保留为装配参照，网页独立驱动。'
def group(name):
 c=bpy.data.collections.new(name);scene.collection.children.link(c);return c
shell=group('01  Body • 车身');running=group('02  Reference • 灯具与可动总成')
def xyz(p):return (p[0],-p[2],p[1])
def triples(a):return list(zip(a[::3],a[1::3],a[2::3]))
def attach(name,vs,faces,colors,normals=None,coll=None):
 mesh=bpy.data.meshes.new(name)
 mesh.from_pydata(vs,[],faces);mesh.update()
 for p in mesh.polygons:p.use_smooth=bool(normals)
 if normals:mesh.normals_split_custom_set_from_vertices(normals)
 cs=mesh.color_attributes.new(name='Color',domain='POINT',type='FLOAT_COLOR')
 for item,rgb in zip(cs.data,colors):item.color=(*rgb,1.)
 mesh.color_attributes.active_color=cs
 mat=bpy.data.materials.new('Finish_'+name);mat.use_nodes=True;nt=mat.node_tree
 attr=nt.nodes.new('ShaderNodeVertexColor');attr.layer_name='Color'
 bs=nt.nodes['Principled BSDF'];nt.links.new(attr.outputs[0],bs.inputs[0])
 bs.inputs['Metallic'].default_value=.49 if name in ('Paint','Alloy') else .17
 bs.inputs['Roughness'].default_value=.21 if name in ('Glass','Canopy','Windows','Paint') else .32
 if name=='Paint':bs.inputs['Coat Weight'].default_value=.52
 mat.diffuse_color=(*colors[0],1)
 mesh.materials.append(mat)
 obj=bpy.data.objects.new(name,mesh);(coll or shell).objects.link(obj)
 return obj
slots=['Paint','Trim','Alloy','Glass','Canopy','Windows']
for d in json.loads((base.parent/'work/blendcheck/car.json').read_text()):
 i=d['id'];M=Matrix([d['matrix'][k:k+4] for k in range(0,16,4)]).transposed()
 verts=[xyz(M@Vector(p)) for p in triples(d['p'])]
 faces=triples(d.get('i') or list(range(len(verts))))
 normals=[xyz(M.to_3x3()@Vector(n)) for n in triples(d['n'])]
 colors=triples(d['c']) if d.get('c') else [(.56,.028,.013) if i!=7 else (.75,.88,1)]*len(verts)
 if i==0:
  # Relax the deep lower door scallops in a masked area. Retain window
  # seals, wheel arches, sills, fuel door and shut lines.
  def shape(x,y,h):
   return (.023*math.exp(-((h-.46)/.193)**2)*math.exp(-((y-.07)/.923)**6)
      *max(0,min(1,(abs(x)-.81)/.08))*math.copysign(1,x))
 for j,(x,y,h) in enumerate(verts):
  if i>=6:break
  e=.0002;amount=shape(x,y,h)
  if abs(amount)>1e-6:
   verts[j]=(x+amount,y,h)
   n=Vector(normals[j])
   n.y-=n.x*(shape(x,y+e,h)-shape(x,y-e,h))/(2*e)
   n.z-=n.x*(shape(x,y,h+e)-shape(x,y,h-e))/(2*e)
   normals[j]=n.normalized()
 if i==0:
  # The body is a silver metallic finish, slightly cooler on downward-facing panels.
  colors=[(r*.94,g*.958,b*.988) for r,g,b in colors]
 name=slots[i] if i<6 else 'Assembly_%02d'%i
 obj=attach(name,verts,faces,colors,normals,shell if i<6 else running)
 if i==0:bvh=BVHTree.FromPolygons(verts,faces,all_triangles=True)
 if i<6:obj['slot']=i
# Build narrow, recessed side brake cooling ducts and high gloss lips using
# ray intersections with the actual bumper, following both swept corners.
vs=[];fs=[];cs=[]
def point(s,t,u,offset):
 X=.684+.114*t+.116*math.sin(t*1.93)+u*(.106-.071*t)
 Z=.325+.222*t+u*(.012-.042*(1-t)**2)
 p=bvh.ray_cast(Vector((s*X,3.1,Z)),Vector((0,-1,0)))[0]
 assert p and p.y>1.72
 return tuple(p+Vector((s*offset*.58,offset,0)))
def patch(s,t,T,u,U,d,color,n=16):
 for i in range(n):
  a=t+(T-t)*i/n;b=t+(T-t)*(i+1)/n;o=len(vs)
  vs.extend((point(s,a,u,d),point(s,b,u,d),point(s,b,U,d),point(s,a,U,d)))
  fs.append(tuple(o+j for j in ([0,1,2,3] if s>0 else [3,2,1,0])))
  cs.extend([color]*4)
for s in (-1,1):
 patch(s,.012,.98,.0,1,.006,(.022,.026,.031))
 patch(s,.07,.943,.1,.86,.008,(.003,.005,.007))
 patch(s,.037,.953,.0,.047,.009,(.17,.18,.18))
 for j in range(5):
  p=.124+.133*j;patch(s,p,p+.022,.125,.89,.01,(.058,.062,.066),2)
ducts=attach('AirGuide',vs,fs,cs);ducts['slot']=1
world=scene.world=bpy.data.worlds.new('Studio')
world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.32,.35,.38,1)
for k,loc in enumerate([(0,1,6),(-3,3,2.8),(3,-1,3)]):
 lamp=bpy.data.lights.new('Area','AREA');lamp.energy=[440,180,260][k];lamp.shape='RECTANGLE';lamp.size=5;lamp.size_y=1.5
 o=bpy.data.objects.new('Strip',lamp);running.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,0,.62))-o.location).to_track_quat('-Z','Y').to_euler()
for area in bpy.context.screen.areas:
 if area.type=='VIEW_3D':
  space=area.spaces.active;space.overlay.show_overlays=False
  space.shading.color_type='VERTEX';space.shading.show_cavity=True
  space.region_3d.view_rotation=Vector((-5,-6,-2.5)).to_track_quat('-Z','Y')
  space.region_3d.view_distance=7.15;space.region_3d.view_location=(0,0,.69)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(base/'Touring.blend'),compress=True)
exec((base/'export_car.py').read_text())
