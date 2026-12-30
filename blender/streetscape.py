# Runs in city.py. Draw local objects using frontage, outward depth, height.
# Mesh data live in Blender. The instance tables are shared by Geometry Nodes
# and the web renderer, including the variation for each facade.
from collections import defaultdict
library=collection('构件库 · 立面与市政')
library.hide_render=True;library.hide_viewport=True
models={};points=defaultdict(list)
def start():
 global ps,faces,cs
 ps=[];faces=[];cs=[]
def rgb(c):
 return [((c>>i&255)/255)**2.2 for i in (16,8,0)]
def box(x,d,h,w,r,t,c):
 j=len(ps);color=rgb(c)
 for z in [-1,1]:
  for a,b in [(-1,1),(1,1),(1,-1),(-1,-1)]:
   ps.append((x+a*w/2,-d-b*r/2,h+z*t/2))
   cs.append([q*(1 if z>0 else .82) for q in color])
 for a,b,k,l in [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]:
  faces.extend([(j+a,j+b,j+k),(j+a,j+k,j+l)])
def wheel(x,d,h,r,c,n=12,vertical=True):
 j=len(ps)
 for i in range(n):
  u=i*2*pi/n
  ps.append((x+r*cos(u),-d if vertical else -d+r*sin(u),h+r*sin(u) if vertical else h))
  cs.append(rgb(c))
 for i in range(2,n):faces.append((j,j+i-1,j+i))
def store(key,desc,radius):
 m=bpy.data.meshes.new(desc);verts(m,np.asarray(ps,'f'),np.asarray(faces,'i'))
 tint(m,np.asarray(cs,'f'));m.materials.append(material('街景构件'))
 obj=attach(m,library,desc)
 models[key]=(obj,radius)
def place(k,x,z,a,y=0,w=1,d=1,h=1):
 points[k].append([round(float(q),5) for q in (x,z,a,y,w,d,h)])
light=0xe1daca;stone=0xb5a795;ink=0x394347;steel=0x6b7979;brass=0xbb8c56
start()
box(0,.1,.02,1,.25,.125,light);box(0,.08,-.063,1,.165,.066,0x807d76)
store('cap','压顶 · 两层滴水线',194)
start()
box(0,.07,0,1,.17,.095,0xd9d1c0);box(0,.135,.11,1,.12,.19,0xa79987)
box(0,.13,.225,1,.185,.045,light)
store('parapet','屋面 · 女儿墙',265)
start()
box(0,.03,.13,1,.14,.26,0x887967);box(0,.077,.28,1,.09,.06,0xd1c9bb)
store('plinth','墙脚 · 勒脚',88)
start()
box(0,.27,.05,2.74,.56,.13,0xc3b4a0)
box(0,.54,.125,2.8,.09,.12,light)
box(0,.53,.93,2.75,.055,.06,ink)
box(0,.53,.33,2.75,.04,.04,steel)
for i in range(11):box((i-5)*.267,.525,.556,.031,.038,.757,ink)
for s in [-1,1]:box(1.341*s,.26,.925,.052,.52,.055,ink)
store('balcony','楼房 · 叠合板与金属护栏',96)
start()
box(0,.24,.28,.87,.39,.57,0xdad9cc);box(.29,.443,.3,.14,.02,.38,0x878987)
wheel(-.095,.445,.29,.219,ink,18);wheel(-.095,.451,.29,.072,steel)
for i in range(-3,4):box(-.095,.462,.29+i*.05,.41-.02*abs(i),.016,.013,0xc6c5b9)
for i in [-1,1]:box(.31*i,.23,-.048,.05,.49,.074,ink)
store('air','住宅 · 外机与托架',67)
start()
box(0,0,.14,2.48,1.59,.28,stone)
box(0,0,.71,2.27,1.44,.9,0xaeb6b5)
for s in [-1,1]:
 box(.57*s,0,1.18,1.08,1.28,.06,0x738086)
 wheel(.57*s,0,1.22,.46,0x303939,16,False);wheel(.57*s,0,1.235,.128,0x7e847f,8,False)
 for i in range(-2,3):box(.57*s+i*.15,0,1.25,.022,.78,.02,0xb7b9b0)
 for j in range(7):box(0,.738*s,.39+j*.1,2.17,.055,.045,0x697679)
store('plant','机房 · 屋面双风机组',232)
start()
for i in [-.485,-.3,-.099,.099,.3,.485]:
 box(i,.058,1.37,.012,.1,2.71,ink)
 box(i,.112,1.37,.006,.02,2.68,0x9da399)
box(0,.1,2.12,.98,.092,.062,steel)
box(0,.15,2.74,1,.33,.097,0x66574b)
for i in [-1,1]:
 box(.065*i,.125,1.03,.007,.068,.5,0xdbc190)
 box(.49*i,.021,1.97,.025,.155,3.94,stone)
store('shop','店面 · 玻璃门把与铜色包边',101)
for k,cloth in enumerate([0x24574f,0x914133,0x34475e]):
 start()
 for i in range(6):box(0,.12+i*.162,2.96-i*.051,.96,.177,.082,cloth)
 box(0,.984,2.614,.966,.063,.19,cloth)
 box(0,1.018,2.55,.97,.024,.026,light)
 for s in [-1,1]:box(.43*s,.431,2.62,.013,.866,.042,ink)
 store('canopy'+str(k),'商铺 · 布篷 '+str(k+1),133)
for k in range(2):
 start()
 cool=k==1
 frame=0x907659 if not cool else 0x405562
 for i in range(3):
  box((i-1)*1.04,.061,1.32,1.016,.125,2.63,[0x52656c,0x455e69,0x5a6b70][(i+k)%3])
  box((i-1)*1.04,.134,1.98,1.018,.021,.062,frame)
  box((i-1)*1.04,.139,2.31,1.006,.017,.52,0x81969b)
  box((i-1)*1.04,.135,.4,1.01,.02,.8,frame if not cool else 0x305062)
 for i in range(4):box((i-1.5)*1.04,.152,1.317,.074,.185,2.635,light if not cool else steel)
 box(0,.13,.067,3.14,.31,.128,stone)
 box(0,.235,2.621,3.15,.503,.162,light)
 for i in [-1,1]:box(i*1.22,.335,2.452,.05,.51,.191,frame)
 store('bay'+str(k),'教学与商业 · 深窗套 '+str(k+1),174)
start()
for s in [-1,1]:
 box(1.51*s,.211,1.83,.262,.429,3.67,light)
 box(1.515*s,.448,1.87,.052,.039,3.61,brass)
for i in range(4):
 x=(i-1.5)*.68
 box(x,.102,1.679,.647,.208,3.36,0x344e5d if i%2 else 0x48636d)
 box(x,.24,2.66,.67,.061,.087,brass)
 box(x+.264,.254,1.18,.041,.039,.829,light)
box(0,.676,3.48,3.32,1.47,.15,ink);box(0,1.409,3.53,3.34,.065,.083,brass)
for i in [-1,0,1]:box(i,.889,3.391,.065,.826,.032,0xf5e0ad)
store('arcade','嘉泰 · 金属雨棚与双扇门',235)
start()
box(0,.04,.79,.246,.19,1.58,0xb7aa98)
box(0,.148,.79,.132,.065,1.505,0x866346)
box(0,.195,.79,.025,.03,1.499,0xdcbf83)
store('fin','嘉泰 · 竖向格栅',190)
start()
for h,w,c in [(0,.32,0x51595b),(.11,.272,ink),(.22,.255,steel),(.32,.2,ink),(.41,.21,brass),(.51,.166,ink)]:
 box(0,0,h+.09,w,w,.129,c)
for s in [-1,1]:
 box(0,.101*s,.94,.13,.078,.53,0x42525c)
 for i in range(3):box(0,.146*s,1.02+i*.03,.086,.01,.012,0x9fa79c)
store('base','路灯 · 铸铁柱脚与检修口',72)
start()
box(0,0,0,.32,.316,.063,brass);box(0,0,.088,.237,.229,.129,light)
box(0,0,.175,.16,.158,.064,stone);box(0,0,.229,.087,.087,.055,brass)
store('capstone','桥梁 · 叠涩石柱帽',174)
start()
box(0,0,0,.72,.135,.72,0xc5bbab);box(0,.078,0,.584,.036,.59,0x675644)
wheel(0,.102,0,.249,brass,24)
for j in range(5):
 t=j*pi*2/5;wheel(.13*sin(t),.112,.13*cos(t),.09,light)
wheel(0,.123,0,.057,brass)
store('seal','桥梁 · 梨花铜饰',144)
# Fit every module to the audited outlines, never a building bounding box.
def edges(p):
 for i,(x,z) in enumerate(p):
  u,v=p[(i+1)%len(p)]
  a=atan2(v-z,u-x)+pi
  yield i,(u+x)/2,(v+z)/2,hypot(u-x,v-z),a
def onface(k,X,Z,a,t,y,w=1,d=1,h=1,b=0):
 place(k,X+t*cos(a)-b*sin(a),Z+t*sin(a)+b*cos(a),a,y,w,d,h)
def retail(x,z,a,l,b=0):
 place('shop',x-b*sin(a),z+b*cos(a),a,0,l)
city=json.loads((src/'data.json').read_text())['bld']
outer=json.loads((src/'district.json').read_text())['bld']
jt=[29,30,158,216,280,820]
for i,(p,f,style,params) in enumerate(outer+[(p,f,s,None) for _,p,f,_,_,s,_ in city]):
 if i in info['campusBlocks']:continue
 if style not in ('low','base','tower','flat','ridge','','lihua'):continue
 outerblock=i<len(outer)
 g=i in jt
 H=f*3.08+1.1
 front=params[1] if params and len(params)>1 else -1
 pitch=style in ('ridge','lihua') or (params and len(params)>2 and params[2] and f<=4)
 for j,x,z,l,a in edges(p):
  if l<3.2:continue
  row=lambda k,t,y,w=1,d=1,h=1,b=0:onface(k,x,z,a,t,y,w,d,h,b)
  row('cap',0,H-.17,l,1.33 if g else 1)
  if not pitch and f>1:row('parapet',0,H+.006,l,1.3 if f>7 else 1)
  if g:
   if i in (29,30,158,216) and l>9:
    n=round(l/3.47);unit=l/n
    for q in range(n):
     t=(q+.5)*unit-l/2
     row('arcade',t,.045,unit/3.315,.81)
     for floor in range(1,f):
      row('bay1',t,4.25+3.08*(floor-1),unit/3.146,1.02,1.052)
     if q%3==0:
      row('fin',t-unit*.45,3.75,1.31,1.12,(H-3.75)/1.58,.39)
    for y in [3.84,H-.29]:row('cap',0,y,l,3.66,2.3)
    continue
  street=front==j and l>=4.3 and outerblock
  if street:
   n=max(1,round(l/6.7))
   for q in range(n):
    t=(q+.5)*l/n-l/2
    row('shop',t,.02,l/n)
    if (i+q)%3==1:row('canopy'+str((q+2*i)%3),t,0,l/n)
  elif outerblock:row('plinth',0,.05,l)
  if l<8 or f<2:continue
  n=max(1,round(l/(3.45 if f>=9 else 3.93)))
  if j%2==0 and f>=5 and l>10:
   for floor in range(2,f,3):
    row('cap',0,1.1+floor*3.08,l,1.69)
  if l>=12:
   for q in range((i+j)%3,n,3):
    t=(q+.5)*l/n-l/2
    for floor in range(1,f):
     if floor>7 and floor%2:continue
     y=1.1+floor*3.08
     if cos(a)>.57 and f>2 and q%2:
      row('balcony',t,y+.37,min(1.14,l/n/3.15),1,1,.012)
     elif (i+q+floor)%3!=0:
      row('air',t+l/n*.302,y+.54,1,1,1,.024)
 if not pitch and len(p)==4 and f>=3 and min(q[3] for q in edges(p))>7:
  _,x,z,l,a=max(edges(p),key=lambda u:u[3])
  X,Z=np.mean(p,axis=0)
  onface('plant',X,Z,a,l*.278,H+.01,1.35 if g else .95)
# Central shop fronts use actual generated facade faces including variations
# in bay width and the pre-existing projection from the wall.
for row in info['meta']:
 if row['zone']!='city' or row['mat']!='shops':continue
 pos=np.frombuffer(binfile,'f',count=row['n']*3,offset=row['start']).reshape(-1,3)
 for i in range(0,len(pos)-3,4):
  x,y,z=pos[i];u,h,v=pos[i+1]
  if abs(y-.05)>.02:continue
  retail((x+u)/2,(z+v)/2,atan2(v-z,u-x),hypot(u-x,v-z),.024)
for key,bld,center in info['schools']:
 if key=='experimental':continue # Existing north passage is already fully modelled.
 old=key in ('old','secondOld','fifth')
 for i,(p,H,name) in enumerate(bld):
  if len(p)!=4 or H<4 or '连廊' in name or '石柱' in name:continue
  positive=sum(p[j-1][0]*z-p[j-1][1]*x for j,(x,z) in enumerate(p))>0
  for j,x,z,l,a in edges(p if positive else p[::-1]):
   if l<4:continue
   row=lambda k,t,y,w=1,d=1,h=1,b=0:onface(k,x,z,a,t,y,w,d,h,b)
   row('cap',0,H-.23,l,3.1,2)
   if H<8:
    row('cap',0,3.34,l,2.8,1.8);continue
   if l<22:
    for t in (-l*.24,l*.24):row('fin',t,1,1.5,1.45,(H-1.35)/1.58,.14)
    continue
   count=max(2,round(H/(3.82 if 'second' in key or key=='fourth' else 3.68)))
   for level in range(1,count):
    y=level*H/count
    row('cap',0,y,l,1.93,1.49)
    if '教学' in name or '宿舍' in name or '综合' in name:
     for q in range(1,6):
      row('air',l*(q-3)/5.46,y+.57,1.22,1,1,.18)
   if '教学' in name and cos(a)>.2:
    for t in [-.426*l,.426*l]:
     for q in range(3):row('fin',t+(q-1)*.34,3.75,1,1.52,(H-4)/1.58,.41)
   if '公寓' in name and old:
    for q in range(4):row('balcony',l*(q-1.5)*.231,4.04,1.026,1.23)
  if H>11 and not old:
   x,z=np.mean(p,axis=0)
   _,_,_,l,a=max(edges(p),key=lambda e:e[3])
   for side in [-1,1]:onface('plant',x,z,a,side*l*.292,H+.015,1.52,1.26,1)
for x,z,a,s in info['lights']:place('base',x,z,a,.09)
for _,x,z,u,v,lane,R,L in json.loads((src/'river-course.json').read_text())['bridges']:
 a=atan2(v,u);w=lane+3.4;N=2*math.ceil(L/1.85)
 for s in [-1,1]:
  for i in range(1,N):
   t=L*(i*2/N-1)
   onface('capstone',x,z,a,t,2.98*(1-(t/103)**2)**2+1.555,b=s*(w-.21))
  for k in [-1,1]:
   onface('seal',x,z,a+(pi if s<0 else 0),k*(R+L)*.5,1.346,b=w+.065)
# Reference a single copy of each part from the point cloud in Blender.
def instances(k,obj,pts):
 mesh=bpy.data.meshes.new(k+' points')
 locations=[(x,-z,y) for x,z,a,y,w,d,h in pts]
 mesh.from_pydata(locations,[],[])
 for name,v in [('angles',[(0,0,-a) for x,z,a,y,w,d,h in pts]),('sizes',[p[4:] for p in pts])]:
  att=mesh.attributes.new(name,'FLOAT_VECTOR','POINT')
  att.data.foreach_set('vector',np.asarray(v,'f').ravel())
 emitter=attach(mesh,distribution,obj.name+' · 布点')
 mod=emitter.modifiers.new('实例化','NODES')
 tree=mod.node_group=bpy.data.node_groups.new(k,'GeometryNodeTree')
 for direction in ('INPUT','OUTPUT'):tree.interface.new_socket(name='Geometry',in_out=direction,socket_type='NodeSocketGeometry')
 add=tree.nodes.new;link=tree.links.new
 ip=add('NodeGroupInput');op=add('NodeGroupOutput');ins=add('GeometryNodeInstanceOnPoints')
 ip.location=(-540,290);op.location=(290,0)
 ref=add('GeometryNodeObjectInfo');ref.inputs['Object'].default_value=obj;ref.location=(-540,30)
 link(ip.outputs[0],ins.inputs['Points']);link(ref.outputs['Geometry'],ins.inputs['Instance'])
 for j,(name,key) in enumerate([('angles','Rotation'),('sizes','Scale')]):
  attr=add('GeometryNodeInputNamedAttribute');attr.data_type='FLOAT_VECTOR'
  attr.inputs['Name'].default_value=name;attr.location=(-300,-250*j-140)
  link(attr.outputs['Attribute'],ins.inputs[key])
 link(ins.outputs['Instances'],op.inputs[0])
distribution=collection('全城 · 构件布点')
output={}
for k,(obj,rad) in models.items():
 m=obj.data
 if not points[k]:continue
 instances(k,obj,points[k])
 output[k]=dict(title=obj.name,r=rad,p=[[round(u,5) for u in (v.co.x,v.co.z,-v.co.y)] for v in m.vertices],c=[[round(u,5) for u in v.color[:3]] for v in m.color_attributes['Tint'].data],idx=[list(t.vertices) for t in m.polygons],at=points[k])
print('Modules',[(k,len(v['at'])) for k,v in output.items()],flush=True)
(src/'streets.dsm').write_text(json.dumps(output,ensure_ascii=False,separators=(',',':')))
# Place the five completed landmark collections at their existing anchors.
# Exclude the neutral studio floors and cameras from the earlier display file.
for key,name in [('Lihua','梨花广场'),('NorthGate','北关牌楼'),('Liwang','梨王阁'),('Wanda','万达广场'),('SouthStation','砀山南站')]:
 with bpy.data.libraries.load(str(base/(key+'.blend')),link=False) as (source,dest):
  dest.scenes=source.scenes[:1]
 oldscene=dest.scenes[0]
 pivot=attach(None,collection('地标 · '+name),name)
 pivot.location=(oldscene['east_m'],-oldscene['south_m'],0)
 for part in oldscene.collection.children:
  objects=[o for o in part.objects if o.type=='MESH' and o.get('surface')!='paving']
  if not objects:continue
  target=collection(name+' · '+part.name,pivot.users_collection[0])
  for o in objects:target.objects.link(o);o.parent=pivot
 bpy.data.scenes.remove(oldscene)
scene['说明']='网格以米计，北为 +Y。前两台相机查看嘉泰与北关桥，其余为各校。实时交通、水面和树丛在漫游里生成。'
sun=bpy.data.lights.new('日光','SUN');sun.energy=2.15;sun.angle=.09
o=attach(sun,scene.collection,'日光');o.rotation_euler=(.6,-.42,.64)
for i,(name,x,z) in enumerate([('嘉泰广场',55,-582),('北关桥',-24,-326)]+[(titles[k],*center) for k,b,center in info['schools']]+[('文化街小吃街',-135.7,41),('金悦城夜市',2730,-1093)]):
 camera=bpy.data.cameras.new(name);camera.clip_end=15000;cam=attach(camera,scene.collection,name)
 cam.location=(x+(-72 if i<2 else -196),-z-(97 if i<2 else 286),66 if i<2 else 183)
 if 2<=i<2+len(info['schools']):
  key=info['schools'][i-2][0]
  if key in ('experimental','westPrimary','sixth'):cam.location=(x-46,-z+(84 if key=='experimental' else -87),79)
  if key=='fuxiao':cam.location=(x-72,-z-355,294)
 target=5
 if name=='文化街小吃街':cam.location=(x-.79,-z+18,4.2);target=1.9
 if name=='金悦城夜市':cam.location=(x,-z-45,11);target=2.8
 cam.rotation_euler=(Vector((x,-z,target))-cam.location).to_track_quat('-Z','Y').to_euler()
 camera.lens=33
 scene.timeline_markers.new(name,frame=i*30+1).camera=cam
 if i==0:scene.camera=cam
scene.frame_end=len(scene.timeline_markers)*30
for screen in bpy.data.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':
   space=area.spaces.active;space.clip_end=19000;space.overlay.show_overlays=False
   space.shading.color_type='VERTEX';space.region_3d.view_perspective='CAMERA'
bpy.ops.wm.save_as_mainfile(filepath=str(base/'City.blend'),compress=True)

