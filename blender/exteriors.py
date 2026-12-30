"""Four existing town models and their film-guided architectural details.
Run extract-facades.mjs first. This script regenerates the native masters.
To publish manual edits run export_exterior.py with one master open instead.
"""
import bpy,json,math,random,sys
from math import cos,sin,pi,hypot,sqrt
from mathutils import Vector,Quaternion
from pathlib import Path
import numpy as np
base=Path(__file__).resolve().parent
folder=base.parent/'work/blendcheck'
titles={'NorthGate':'北关牌楼','Liwang':'梨王阁','Wanda':'万达广场','SouthStation':'砀山南站'}
def material(key):
 if key in materials:return materials[key]
 m=bpy.data.materials.new(key);materials[key]=m;m.use_nodes=True
 tree=m.node_tree;nodes=tree.nodes;link=tree.links.new
 bs=nodes.get('Principled BSDF')
 col=nodes.new('ShaderNodeVertexColor');col.layer_name='Color';col.location=(-590,100)
 output=col.outputs['Color']
 path=folder/(key+'.png')
 if path.is_file():
  im=nodes.new('ShaderNodeTexImage');im.location=(-610,-150)
  im.image=bpy.data.images.load(str(path));im.image.pack()
  mix=nodes.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1
  mix.location=(-260,50);link(output,mix.inputs[1]);link(im.outputs[0],mix.inputs[2]);output=mix.outputs[0]
  if key in ('doorNo','redLetters','railText','pavilionWood'):
   link(im.outputs[1],bs.inputs['Alpha']);m.surface_render_method='DITHERED'
 link(output,bs.inputs['Base Color'])
 metal=key in ('foldedAlloy','zinc','aluminium')
 bs.inputs['Metallic'].default_value=.42 if metal else .015
 bs.inputs['Roughness'].default_value=.29 if metal or key in ('shopGlass','petalGlass','smoke') else .66
 if key in ('glow','rimLight','pavilionLight','frontGlow'):
  link(output,bs.inputs['Emission Color']);bs.inputs['Emission Strength'].default_value=1.15
 return m
def model(section,key,p,faces,colors,uv=None):
 mesh=bpy.data.meshes.new(section)
 mesh.from_pydata(p,[],faces);mesh.update()
 if uv is not None:
  layer=mesh.uv_layers.new(name='UVMap')
  indexes=np.empty(len(mesh.loops),dtype=np.int32);mesh.loops.foreach_get('vertex_index',indexes)
  layer.data.foreach_set('uv',np.array(uv,dtype='f').reshape(-1,2)[indexes].flatten())
 attr=mesh.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
 rgba=np.ones((len(p),4),dtype='f');rgba[:,:3]=np.array(colors).reshape(-1,3)
 attr.data.foreach_set('color',rgba.flatten())
 mesh.color_attributes.active_color=attr
 mesh.materials.append(material(key))
 o=bpy.data.objects.new(section+' · '+key,mesh);o['surface']=key
 if section not in collections:
  coll=bpy.data.collections.new(section);scene.collection.children.link(coll);collections[section]=coll
 collections[section].objects.link(o)
 return o
def lin(rgb):
 return tuple(((int(rgb[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4))
def frame(a):
 global A
 A=a
def pt(u,v,y):
 return Vector((cos(A)*u-sin(A)*v,-sin(A)*u-cos(A)*v,y))
def face(pts,key,c):
 p,f,colors=layers.setdefault((label,key),([],[],[]))
 f.append(tuple(range(len(p),len(p)+len(pts))))
 p.extend(pts);colors.extend([lin(c) if isinstance(c,str) else c]*len(pts))
def box(u,v,h,w,d,t,c,key='build'):
 corners=[pt(u+x*w*.5,v+y*d*.5,h+z*t*.5) for z in (-1,1) for x,y in [(-1,1),(1,1),(1,-1),(-1,-1)]]
 for ids in [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]:
  face([corners[i] for i in ids],key,c)
def rod(a,b,r,c,key='build',n=6,end=None):
 x,y=pt(*a),pt(*b);axis=(y-x).normalized()
 u=axis.orthogonal().normalized();v=axis.cross(u)
 loop=[u*cos(i*2*pi/n)+v*sin(i*2*pi/n) for i in range(n)]
 for i,j in zip(loop,loop[1:]+loop[:1]):
  face([x+i*r,x+j*r,y+j*(end or r),y+i*(end or r)],key,c)
def import_site():
 # Project metres, XYZ with Y up -> Blender local east, north, height.
 for g in raw['groups']:
  key=g['m']
  p=np.array(g['p'],dtype=float).reshape(-1,3)[:,[0,2,1]]
  p[:,0]-=ox;p[:,1]=oz-p[:,1]
  c=np.array(g['c'],dtype=float).reshape(-1,3)
  if site=='NorthGate':
   if key=='paifangGold':
    c[:]=lin('aaa9a3');c[p[:,2]<6]=lin('cf993c')
   if key=='glow':
    select=c[:,0]>c[:,1]*4
    c[select]=lin('aa1028')
   if key=='build':
    # Cool the soffits in the shadow of the projecting roofs.
    c[(p[:,2]>7.34)&(abs(p[:,0])<2.39)]*=.77
   if key=='paifangStone':c*=np.array([.73,.95,1.26])
   if key=='build':
    mask=(c[:,0]-c[:,2]<.27)&(c[:,0]>.13)
    c[mask]*=np.array([.76,.84,1.06])
  if site=='Liwang':
   if key=='pavilionTile':c[:]=lin('939eae')
   if key=='build':
    c[c[:,0]>c[:,2]*1.8]*=np.array([1.28,.94,.94])
  if site=='Wanda' and key=='metalTile':
   for q in p.reshape(-1,4,3):
    if q[2,2]>24:folds(q)
   # Recessed sign at the pavement edge retains its original cladding.
   ids=[i for i,q in enumerate(p.reshape(-1,4,3)) if q[2,2]<24]
   if not ids:continue
   p=p.reshape(-1,4,3)[ids].reshape(-1,3);c=c.reshape(-1,4,3)[ids].reshape(-1,3)
   g['uv']=np.array(g['uv']).reshape(-1,8)[ids]
   g['ind']=[k*4+i for k in range(len(ids)) for i in (0,1,2,0,2,3)]
  if site=='SouthStation' and key=='build':
   mask=(c[:,0]>.45)&(np.abs(c[:,0]-c[:,1])<.1)
   c[mask]=c[mask]*[.99,1.04,1.10]
  if site=='SouthStation' and key=='railText':
   p[:,2]+=.47
  model('01 原场景网格',key,p,np.array(g['ind']).reshape(-1,3),c,g['uv'])
def gate():
 global label
 frame(angle-pi/2)
 for s in (-1,1):
  label='02 回纹与透雕'
  for j in (-1,0,1):
   m=j*6.725;width=3.57 if j else 8.73
   lo,hi=(5.71,6.59) if j else (6.88,8.03)
   n=4 if j else 9
   for k in range(n):
    mid=m+((k+.5)/n-.5)*width
    for sign in (-1,1):
     # Two tapering stone spirals with a clear cut-through behind.
     for centre,offset,r,c in [((lo+hi)*.5,2.23,.042,'a4a5a2'),(lo-.51*(hi-lo),2.367,.036,'c4c3be')]:
      prev=None
      for i in range(14):
       t=i/13.;a=-2.1+t*6.37
       q=mid+sign*(.208+.285*(1-.86*t)*cos(a)),s*(offset+.028*sin(t*pi)),centre+(.485 if offset<2.3 else .24)*(1-.88*t)*sin(a)
       if prev:rod(prev,q,r*(1.12-.48*t),c,n=5)
       prev=q
   for h in (lo+.012,hi-.02):
    box(m,s*2.346,h,width-.06,.076,.057,'b4b2ab')
  label='03 斗拱与瓦当'
  for m,h,w,d,count in [(0,12.74,3.085,1.38,4),(-3.99,10.61,2.21,1.053,3),(3.99,10.61,2.21,1.053,3),(-7.67,8.95,2.69,1.145,3),(7.67,8.95,2.69,1.145,3)]:
   for i in range(count):
    u=m+w*.65*(2*i/(count-1)-1)
    for k in (-1,1):
     rod((u,s*2.35,h-.77),(u+k*.43,s*(2.05+d*.71),h-.31),.089,'999b98',n=4,end=.112)
    box(u,s*(2.05+.81*d),h-.27,.18,.46,.15,'bbbcb7')
    box(u,s*(2.05+.76*d),h-.41,.36,.28,.102,'858985')
   N=int(w*11)
   for i in range(N+1):
    t=2*i/N-1;x=m+t*w;z=h+.28*t**6
    rod((x,s*(2.05+d-.28),z+.036),(x,s*(2.05+d+.07),z-.007),.06,'404545',n=7)
    rod((x,s*(2.05+d+.062),z-.007),(x,s*(2.05+d+.084),z-.008),.06,'646761',n=7,end=.014)
def pavilion():
 global label
 C=cos(pi/8);S=sin(pi/8)
 for level,(b,c,r,outer,y,lift) in enumerate([(3.22,6.55,8.12,10.04,8.93,1.04),(10.92,5.51,6.83,8.24,15.53,.96),(17.48,4.53,5.02,6.84,21.45,1.16)]):
  label=['02 首层廊柱','03 二层绕廊','04 三层格窗'][level]
  for k in range(8):
   frame(angle+k*pi/4);w=c*S;v=c*C+.067
   for j in range(-6,7):
    t=w*j/6
    box(t,v,(b+y-.28)/2,.126 if j%3==0 else .045,.13,y-b-.42,'a44d35' if j%3==0 else '743423')
   for Y in (b+.98,y-.83,y-.47):
    box(0,v+.026,Y,2*w,.158,.101,'8b462c')
   for j in range(-2,3):
    u=j*r*S*.45
    box(u,r*C+.18,y-.235,.19,.52,.26,'713221')
    rod((u,r*C+.09,y-.39),(u,(r+.99)*C,y-.094),.103,'8e4831',n=4,end=.071)
   if level:
    for j in range(-4,5):
     box(j*r*S/4,(r+.234)*C,b+.46,.069,.127,.92,'94462c')
   for j in range(-10,10):
    u=outer*S*j/10;H=y+lift*(j/10)**4
    rod((u*.946,outer*C-.46,H+.048),(u,outer*C+.035,H-.041),.06,'2b3440',n=5)
   x=outer*S;v=outer*C
   rod((x*.94,v*.94,y+lift-.11),(x*1.012,v*1.012,y+lift+.19),.13,'252d37',n=7,end=.084)
   rod((x*1.012,v*1.012,y+lift+.19),(x*1.033,v*1.033,y+lift+.56),.086,'303949',n=7,end=.014)
 label='05 临水石台'
 for k in (0,1,2):
  frame(angle+k*pi/2)
  d=13.95 if k==1 else 12.66;w=25.28 if k==1 else 27.86
  for h in (.42,1.07,1.72,2.37,2.74):box(0,d,h,w,.063,.035,'636165')
  for j in range(13):
   box((j-6)*w/13,d+.05,1.38,1.19,.121,1.72,'49535c','smoke')
   box((j-6)*w/13,d+.10,2.285,1.44,.21,.104,'c5c4c2')
def folds(q):
 global label
 label='02 菱形折板'
 a,b,c,d=[Vector(t) for t in q]
 dv=c-d;length=dv.length
 if length<.001:return
 out=Vector((-dv.y,dv.x,0)).normalized()
 def at(x,t,f):
  p=d.lerp(c,x)
  p.z=25.2-t*(25.2-(a.z*(1-x)+b.z*x))
  return p+out*f
 # Creased rhombi inscribed in the original curved band. Return triangles
 # close each panel across the bends. Seams are independent of its UV atlas.
 rows=round((25.2-(a.z+b.z)*.5)/1.75)
 for i in range(rows):
  t=i/rows;l=(i+.5)/rows;h=(i+1)/rows
  offset=min(.296,length*.155)
  E,F,G,H=at(.5,t,0),at(1,l,0),at(.5,h,0),at(0,l,0)
  M=at(.5,l,offset)
  col=random.uniform(.88,1.04)
  for k,(u,v) in enumerate([(E,F),(F,G),(G,H),(H,E)]):
   tone=[1.09,.77,.66,.971][k]*col
   face([u,v,M],'foldedAlloy',(.79*tone,.84*tone,.894*tone))
  for k,(u,v,w) in enumerate([(at(0,t,-.004),E,H),(at(1,t,-.004),F,E),(at(1,h,-.004),G,F),(at(0,h,-.004),H,G)]):
   tone=[.69,1.08,1.05,.78][k]*col
   face([u,v,w],'foldedAlloy',(.73*tone,.78*tone,.81*tone))
def wanda():
 global label
 label='03 通高门厅'
 frame(math.atan2(-38,42))
 for k in range(-8,9):
  box(k*2.46,-.64,10.45,.059,.126,9.13,'b7c6c5','aluminium')
 for y in (5.18,10.11,14.93):
  box(0,-.59,y,39.7,.27,.096,'c3cdcc','aluminium')
 for k in range(-4,5):
  box(k*1.65,-5.04,2.37,.083,.141,4.32,'b2c1bc','aluminium')
 box(0,-5.04,4.57,13.42,.19,.172,'ced6d3','aluminium')
def station():
 global label
 frame(angle)
 label='02 四坡金属屋顶'
 box(0,0,14.40,96,40,.30,'d1d5df','aluminium')
 box(0,0,14.26,95.7,39.83,.117,'5e6572')
 for s in (-1,1):
  def slope(p):
   if s<0:p.reverse()
   face([pt(*q) for q in p],'zinc','485670')
  slope([(-48,s*20,14.54),(48,s*20,14.54),(40,s*6,17.56),(-40,s*6,17.56)])
  slope([(48*s,20,14.54),(48*s,-20,14.54),(40*s,-6,17.56),(40*s,6,17.56)])
  for i in range(-38,39):
   u=i*1.23;t=min(1,(48-abs(u))/8)
   rod((u,s*20,14.54),(u,s*(20-14*t),14.54+3.02*t),.044,'637089','zinc',4)
  for e in (-1,1):
   rod((e*48,s*20,14.54),(e*40,s*6,17.56),.129,'79879b','zinc')
  box(0,s*6,17.59,80,.17,.11,'6c798d','zinc')
 box(0,0,17.54,80,12,.07,'505e74','zinc')
 label='03 两翼窗洞与板缝'
 for s in (-1,1):
  for i in range(7):
   u=s*(42.5+2.53*i+(1.85 if i>=3 else 0))
   box(u,-18.094,7.48,1.304,.228,3.64,'96979c')
   box(u,-18.229,7.48,1.088,.064,3.4,'243545','smoke')
   box(u,-18.29,5.694,1.465,.275,.092,'d6d6d8')
   box(u,-18.282,8.125,1.157,.063,.068,'51626c')
   box(u,-18.24,4.88,1.85,.436,.191,'cbced2')
  for i in range(13):
   u=s*(40.22+i*2.482)
   box(u,-18.033,7.031,.036,.082,5.123,'8d9196')
  for h in (5.04,5.5,7.41,9.43):
   box(s*54.72,-18.032,h,31.48,.076,.032,'8a8c90')
  for i in range(13):
   box(s*(42.4+i*2.1),-18.36,2.32,.12,.266,4.36,'7a828e')
  for y in (2.48,4.48):
   box(s*55,-18.405,y,26,.24,.095,'bac0c7')
 for i in range(-28,29):
  box(i*2.47,-19.128,10.82,.036,.061,2.456,'888b93')
 for y in (9.62,10.78,11.88):
  box(0,-19.122,y,142,.068,.046,'888b93')
 label='04 雨棚和票厅'
 for s in (-1,1):
  for j in range(8):
   box(s*67.85,-22.6+.58*j,.118*j,5.15,.604,.246,'9b9ba2')
  for u in (65.3,70.4):
   rod((s*u,-23.07,.88),(s*u,-18.41,1.86),.056,'babbc0','aluminium')
   for j in range(4):
    box(s*u,-22.84+j*1.39,.498+j*.3,.094,.091,.929,'babbc0','aluminium')
 for i in range(-6,7):
  box(i*1.49,-7,17.85,.075,.077,1.83,'7c7379')

 for i in range(-18,19):
  box(i*2.11,-18.421,4.87,.083,.22,9.34,'667684')
  box(i*2.11,-18.44,13.22,.137,.25,1.89,'434c57')
 for y in (3.2,6.15,9.43):
  box(0,-18.45,y,78,.26,.104,'a3acb1')
 for i in (-1,1):
  box(i*9.74,-23.62,2.72,.32,.32,5.27,'b4b6bc','aluminium')
  box(i*9.74,-23.62,.42,.484,.484,.83,'84878a')
  box(i*9.84,-21.03,5.42,.355,6.2,.37,'d0d1d3','aluminium')
 for i in range(-6,7):
  box(i*1.57,-21.04,5.6,.09,6.02,.075,'b2b8bc','aluminium')
 box(0,-24.11,5.31,20.1,.187,.246,'a8b1ba','aluminium')
 box(0,-20.62,4.47,23.39,.28,.184,'c6ced3','aluminium')
def occlusion(site):
 # Bake a short contact shadow into the original colour channel. Use flat
 # normals for the cut stone and skip the openwork signs and light strips.
 from mathutils.bvhtree import BVHTree
 meshes=[o.data for o in scene.objects if o.type=='MESH' and o['surface'] in ('build','solid','roof','pavilionTile','paifangGold','aluminium','zinc')]
 p=[];f=[]
 for mesh in meshes:
  s=len(p);p.extend(v.co.copy() for v in mesh.vertices)
  f.extend(tuple(s+j for j in poly.vertices) for poly in mesh.polygons)
 tree=BVHTree.FromPolygons(p,f)
 rays=[Vector((cos(2.4*i)*sqrt(1-t*t),sin(2.4*i)*sqrt(1-t*t),t)) for i,t in enumerate([.15,.38,.63,.88,-.15,-.38,-.63,-.88])]
 for mesh in meshes:
  data=mesh.color_attributes['Color'].data
  for v in mesh.vertices:
   a=v.co;n=v.normal
   if a.z<.15:continue
   o=a+n*.034
   obstruction=0.
   for ray in rays:
    weight=ray.dot(n)
    if weight<.16:continue
    d=tree.ray_cast(o,ray,1.11)[3]
    if d is not None:obstruction+=weight*(1-d/1.11)
   if obstruction>0:
    k=1-min(.51,.256*obstruction)
    r,g,b,_=data[v.index].color;data[v.index].color=(r*k,g*k,b*k,1)
for site,title in titles.items():
 if '--' in sys.argv and site not in sys.argv[sys.argv.index('--')+1:]:continue
 bpy.ops.wm.read_factory_settings(use_empty=True)
 bpy.context.preferences.filepaths.save_version=0
 scene=bpy.context.scene;scene.unit_settings.system='METRIC'
 raw=json.loads((folder/(site+'.json')).read_text())
 ox,oz,angle=raw['origin'];materials={};collections={};layers={}
 scene['site']=site;scene['east_m']=ox;scene['south_m']=oz
 scene['artist_note']=title+' · 实拍推绘。保留原地图局部原点，X 东 Y 北 Z 向上，单位米。'
 random.seed(943)
 import_site()
 {'NorthGate':gate,'Liwang':pavilion,'SouthStation':station,'Wanda':wanda}[site]()
 for (part,key),(p,f,c) in layers.items():model(part,key,p,f,c)
 occlusion(site)
 scene.world=bpy.data.worlds.new('Day');scene.world.use_nodes=True
 node=scene.world.node_tree;sky=node.nodes.new('ShaderNodeTexSky');sky.sky_type='NISHITA'
 sky.sun_elevation=.62;sky.sun_rotation=2.24;node.links.new(sky.outputs[0],node.nodes.get('Background').inputs[0])
 scene.render.engine='CYCLES';scene.cycles.samples=12
 for area in bpy.context.screen.areas:
  if area.type=='VIEW_3D':
   v=area.spaces.active;v.overlay.show_overlays=False;v.shading.color_type='VERTEX'
   distance,height,az={'NorthGate':(31,6.8,pi/2+.19),'Liwang':(48,12,-1.8),'Wanda':(139,11,-2.29),'SouthStation':(178,8,-.74+pi)}[site]
   v.region_3d.view_distance=distance;v.region_3d.view_location=(0,0,height)
   v.region_3d.view_rotation=Quaternion((0,0,1),az)@Quaternion((1,0,0),1.38)
 bpy.ops.wm.save_as_mainfile(filepath=str(base/(site+'.blend')),compress=True)
 exec((base/'export_exterior.py').read_text(),{})
