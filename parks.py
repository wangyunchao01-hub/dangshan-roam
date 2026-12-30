"""Park plan in local x east, z south metres. Build after lanes.py.
The imagery constrains open spaces and path character. Corners, paths, structures
and planting positions are game geometry, not surveyed coordinates.
"""
import math,random,json,subprocess
import numpy as np
from pathlib import Path
from shapely import Polygon,LineString,Point,box,union_all,get_parts,orient_polygons,prepare,set_precision,STRtree
from shapely.affinity import rotate
from shapely.ops import substring
from collections import Counter
from math import sin,cos,atan2,pi,dist
rng=random.Random(1229)
core,o,l=[json.load(open('src/'+f+'.json')) for f in ['data','district','lanes']]
islets=[Polygon(q)for q in core['islets']]
land,river,pond=[Polygon(core[k])for k in ('land','river','pond')]
canals=union_all([Polygon(q)for q in o['creek']])
water=river.difference(union_all([land]+islets)).union(pond).union(canals)
pitch=Polygon(o['field'])
def area(k,key):
 return union_all([Polygon(q[0],q[1:]) for q in k[key]])
streets=area(l,'asphalt')
verge=streets.union(area(l,'sidewalk'))
houses=union_all([Polygon(p)for p,*_ in o['bld']]+[Polygon(p)for _,p,*_ in core['bld']]+[Polygon(core['mall'])])
plaza=area(o,'plaza')
def pts(p,n=2):return [[round(x,n),round(z,n)]for x,z in p]
def surfaces(g):
 return [[pts(p.exterior.coords[:-1],3)]+[pts(h.coords[:-1],3)for h in p.interiors]for p in get_parts(orient_polygons(set_precision(g,.001))) if p.geom_type=='Polygon' and p.area>.08]
def pieces(g):
 return [q for q in get_parts(g) if q.geom_type=='LineString' and q.length>.15]
def smooth(p,k=2):
 for _ in range(k):
  p=[p[0]]+[(x*t+u*(1-t),z*t+v*(1-t)) for ((x,z),(u,v)) in zip(p,p[1:])for t in (.75,.25)]+[p[-1]]
 return p
def local(x,z,a,t,f):return (x+t*cos(a)-f*sin(a),z+t*sin(a)+f*cos(a))
def rect(x,z,w,d,a):return rotate(box(x-w/2,z-d/2,x+w/2,z+d/2),a,use_radians=True)
def along(line,t):
 p=line.interpolate(t);a=line.interpolate(max(0,t-.45));b=line.interpolate(min(line.length,t+.45))
 return p.x,p.y,atan2(b.y-a.y,b.x-a.x)
# East arc of the old moat. Reserve the broad open banks between the water
# and 宴嬉路 / the eastern drainage canal. The inner bank is much narrower.
NE=Polygon([(82,-530),(123,-650),(151,-667),(302,-591),(525,-400),(587,-305),(756,54),(708,79),(526,28),(495,-301),(207,-413)])
SE=Polygon([(29,362),(488,321),(503,35),(750,105),(651,441),(28,601)])
NW=Polygon([(-773,-24),(-764,-196),(-702,-381),(-557,-493),(-290,-540),(-491,-330),(-557,-23)])
zone=union_all([river.buffer(16).difference(river),NE,SE,NW,*islets,pond.buffer(7),land.difference(land.buffer(-11))])
# The southwestern islet includes old housing. Avoid treating the whole as a lawn.
zone=zone.difference(islets[0].buffer(-12))
zone=zone.difference(union_all([water,verge.buffer(.03),houses.buffer(1.1),pitch.buffer(.5),plaza,canals.buffer(2.8)])).buffer(-.65).buffer(.65).simplify(.16)
# Paths coded as red track, blue track, stone, timber walk over water, or fine gravel.
paths=[]
roi=box(-800,-700,800,651)
noPath=union_all([houses.intersection(roi).buffer(.45),pitch.buffer(.9),verge.intersection(roi).buffer(.08),water.buffer(.42)])
clearances={}
def path(kind,p,width=3,k=2):
 g=LineString(smooth(p,k)).simplify(.14)
 if kind==3:
  assert houses.distance(g)>width/2 and streets.distance(g)>width/2,(p[0],houses.distance(g),streets.distance(g))
  paths.append([kind,pts(g.coords),width]);return
 if width not in clearances:clearances[width]=noPath.buffer(width/2,quad_segs=2)
 for q in pieces(g.difference(clearances[width])):
  if q.length>5:paths.append([kind,pts(q.coords),width])
# North shore loop between the sports pitch, exercise plaza and curved overlook.
path(0,[(146,-585),(168,-576),(201,-564),(212,-590),(229,-604),(258,-580),(291,-582),(313,-556),(336,-531),(368,-528),(380,-492),(402,-470),(428,-441)])
path(0,[(178,-579),(185,-551),(220,-535),(255,-536),(280,-537),(291,-517),(329,-507),(346,-493),(360,-475),(378,-482),(378,-503)])
path(0,[(284,-537),(294,-560),(290,-598)],2.6)
path(2,[(259,-580),(243,-566),(239,-539)],2.5)
path(2,[(107,-543),(122,-566),(147,-565),(156,-579),(168,-625),(181,-652)])
path(2,[(37,-404),(79,-404),(62,-472),(85,-494),(114,-521),(110,-559),(138,-562),(159,-547)])
path(2,[(156,-515),(143,-493),(139,-464),(151,-440),(166,-437),(180,-471),(174,-498),(156,-515)],2.5)
path(3,[(156,-548),(157,-511)],3.15,0)
path(3,[(67,-425),(84,-425),(98,-451),(121,-451),(133,-433),(146,-433)],3.2,0)
# Steps, riverside trails and the square on the northeast bend.
path(2,[(380,-460),(404,-447),(439,-432),(450,-403),(441,-373),(460,-386),(485,-377),(504,-358),(536,-345),(564,-321),(564,-294),(590,-275),(603,-242),(604,-193),(643,-155),(652,-123),(680,-101),(705,-54),(714,-23),(739,10),(732,57)],3.3)
path(2,[(468,-432),(457,-399),(525,-380),(536,-345)],2.5)
path(2,[(552,-335),(563,-327),(587,-280),(612,-266),(621,-220),(659,-151),(680,-111),(696,-58),(695,-26),(713,-12),(732,-19)],2.3)
path(2,[(517,14),(533,-38),(593,-22),(653,-10),(674,-6),(708,-38)],2.8)
path(3,[(542,-327),(530,-312),(548,-286),(550,-263),(572,-248),(564,-227),(581,-214),(603,-214)],3,0)
# Blue track follows the path of the SE bank, with separate waterside spurs.
path(1,[(727,83),(711,129),(706,171),(671,231),(655,268),(649,311),(618,344),(556,373),(519,424),(481,422),(444,433),(390,475),(366,489),(319,499),(260,505),(212,532),(179,534),(122,561),(78,542),(58,514),(28,503)],3.7)
path(2,[(731,104),(698,104),(679,141),(650,181),(643,206),(675,232),(646,260)],2.5)
path(2,[(701,165),(681,184),(658,206),(663,226),(687,241),(700,281),(674,317),(648,309)],2.9)
path(2,[(645,321),(617,374),(584,389),(561,384),(569,411),(511,437),(461,451),(398,488),(355,498),(322,524),(249,537),(212,532)],2.6)
path(2,[(51,431),(56,487),(83,515),(128,539),(165,537),(205,527),(224,539)],2.5)
path(3,[(651,183),(623,205),(647,240),(658,262)],3,2)
path(3,[(201,482),(212,532)],4,0)
path(2,[(200,482),(186,492),(137,478),(120,455),(139,418),(197,416),(209,444),(200,482)],2.6)
# Northwestern promenade and the red trail close to the west-bank housing.
path(0,[(-743,-9),(-729,-39),(-716,-100),(-715,-158),(-708,-195),(-690,-246),(-667,-303),(-633,-350),(-614,-376),(-600,-400),(-535,-446),(-502,-480),(-457,-494),(-432,-501)],3.15)
path(2,[(-702,-190),(-726,-228),(-713,-286),(-691,-312),(-647,-373),(-620,-388)],2.6)
path(2,[(-448,-512),(-414,-505),(-382,-515),(-363,-521),(-333,-520),(-287,-534),(-244,-551),(-212,-571),(-181,-583),(-165,-600),(-154,-604),(-124,-608),(-97,-607)],2.7)
path(2,[(-44,-349),(-50,-441),(-59,-518),(-45,-563),(-51,-601),(-52,-615)],3.4)
path(3,[(-706,-191),(-659,-184)],3,0)
path(3,[(-666,-21),(-666,-36),(-647,-36),(-647,-30),(-608,-30),(-608,-38),(-595,-38),(-595,-21)],2.8,0)
path(3,[(-305,-534),(-273,-523),(-234,-514),(-198,-525),(-177,-558),(-155,-563),(-130,-545),(-103,-538),(-54,-538)],2.85,0)
# West/SW residential reaches. Only short embankment greens and walks where space permits.
path(2,[(-775,47),(-729,74),(-734,96),(-699,123),(-698,164),(-661,227),(-639,255),(-595,330),(-582,351),(-548,383),(-471,380),(-396,378),(-321,385),(-286,399)],2.5)
path(2,[(-274,402),(-261,410),(-249,424),(-227,435),(-201,442),(-165,473),(-131,465),(-80,463),(-52,458)],2.35)
path(2,[(-645,144),(-635,111),(-585,104),(-568,118),(-581,187),(-557,234),(-537,254),(-531,298),(-551,308),(-572,302),(-581,270)],2.25)
# Curved timber viewing walks along the south wall, the SE corner and east bank.
path(3,[(-249,323),(-219,331),(-182,343),(-136,342),(-98,330),(-54,336),(-32,325)],3.2)
path(3,[(73,325),(106,332),(141,326),(176,328),(210,339),(237,346),(266,342),(293,324)],3.15)
path(3,[(432,325),(452,337),(470,330),(495,337),(511,320),(510,279),(504,247),(503,236)],3.25)
path(3,[(495,137),(501,163),(502,203),(507,214),(503,236)],3.2)
# Inner shore: use the actual sliver of planting space between pavement and parapet.
# Most of the 3.18 km walk is on the riverside pavement itself.
for part in pieces(Polygon(core['island']).buffer(-2).boundary.difference(verge.buffer(.8)).difference(houses)):
 if part.length>10:paths.append([4,pts(part.simplify(.08).coords),1.45])
walks=[LineString(p).buffer(w/2,quad_segs=3)for k,p,w in paths]
timber=union_all([g for g,(k,p,w) in zip(walks,paths) if k==3])
trails=union_all(walks)
prepare(trails)
def opened(lines):
 return [pts(seg.coords)for p in lines for seg in pieces(LineString(p).difference(timber.buffer(.08)))]
# Low quays and semicircular plazas. Keep the open part of the fan towards the water.
squares=[Point(407,-384).buffer(56),Point(241,-599).buffer(24),Point(683,194).buffer(21),
 Point(623,-186).buffer(12),Point(-708,-193).buffer(9),Point(74,544).buffer(13),Point(550,396).buffer(12),
 Point(-663,-315).buffer(9),Point(160,-470).buffer(12),Point(-492,-481).buffer(11),Point(-751,61).buffer(8)]
plazas=union_all(squares).intersection(zone).difference(trails)
objects=[]; footprints=[]
dimensions={'lamp':(.45,.45),'bench':(1.92,.74),'deck':(9.6,4.4),'pergola':(10.8,3.8),'pavilion':(6.4,6.4),'fitness':(3.2,1.9),'rock':(3.8,2.45)}
hard=union_all([water,verge.buffer(.12),houses.buffer(.5),pitch.buffer(.55)])
prepare(hard)
def put(name,x,z,a=0,allow=False):
 x,z,a=round(x,2),round(z,2),round(a,5)
 foot=rect(x,z,*dimensions[name],a)
 if hard.intersects(foot) or not allow and trails.intersects(foot):return False
 if any(dist((x,z),(j,k))<14 and r.distance(foot)<1.5 for (_,j,k,_),r in zip(objects,footprints)):return False
 objects.append([name,x,z,a]);footprints.append(foot)
 return True
def around(name,x,z,a,d=6):
 for r in [0,2,4,6,9,12,16]:
  if r>d:break
  for j in range(8 if r else 1):
   if put(name,x+r*cos(j*pi/4),z+r*sin(j*pi/4),a):return
for x,z,a in [(411,-429,.58),(235,-598,.45),(160,-471,0),(621,-190,1.18),(540,398,2.52),(-666,-314,1.2),(-725,50,-.05)]:
 around('pavilion',x,z,a,12)
for x,z,a in [(242,-572,.32),(468,-400,.74),(682,208,1.91),(122,568,3.13),(396,492,2.54),(-694,-268,.61),(-428,375,3.12)]:
 around('pergola',x,z,a,12)
for x,z,a in [(307,-512,.31),(622,-145,.93),(646,192,1.88),(521,418,2.9),(118,541,3.38),(-703,-138,-1.53),(-574,-411,-.62),(-436,370,3.14),(-100,429,3.14)]:
 around('deck',x,z,a,9)
for x,z,a in [(215,-579,.4),(225,-580,.4),(258,-578,.4),(272,-577,.4),(683,194,.33),(690,197,.33),(698,200,.33),(-720,-239,1.94)]:
 around('fitness',x,z,a,6)
for x,z,a in [(312,-549,.6),(391,-444,.7),(635,-166,2.3),(702,278,1.3),(495,446,2.86),(91,539,2.3),(-673,-282,.3),(-337,-539,.3),(-422,380,0)]:
 around('rock',x,z,a)
for k,p,w in paths:
 if k in (3,4):continue
 line=LineString(p)
 for i,t in enumerate(np.arange(13,line.length-5,25.4)):
  x,z,a=along(line,t)
  side=1 if i%2 else -1
  for s in [side,-side]:
   if put('lamp',*local(x,z,a,0,s*(w/2+.92)),a):break
  if i%2==0 and t+6<line.length:
   for s in [side,-side]:
    if put('bench',*local(x,z,a,4.9,s*(w/2+1.07)),a+(pi if s>0 else 0)):break
fittings=union_all(footprints)
# Street trees in the residential model displaced by new paths are replanted away from them.
sweep=trails.buffer(.7).union(fittings.buffer(.95)).union(plazas).union(pitch.buffer(1.25))
prepare(sweep)
furn,signs=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""import {furniture,roadBoards} from './src/furniture.js';console.log(JSON.stringify([furniture,roadBoards]))"""]))
remove={}
keep=[Point(x,z)for x,z,*_ in signs]
for key,arr in [('trees',o['trees']),('lights',o['lights']),('furniture',[q[1:]for q in furn])]:
 remove[key]=[]
 for j,(x,z,*_) in enumerate(arr):
  if j in l['remove'][key]: continue
  if sweep.intersects(Point(x,z)) and (key!='furniture' or furn[j][0]=='park'):remove[key].append(j)
  else:keep.append(Point(x,z))
# Winding groves alternate with open views along the trail. Mask the old 2D tree cards.
existing=STRtree(keep)
plantable=zone.difference(sweep.buffer(.63)).difference(timber.buffer(3)).difference(plaza)
plantable=plantable.difference(union_all([Point(-78,-557).buffer(29),Point(149,-548).buffer(9),Point(196,-588).buffer(19),Point(690,203).buffer(12)]))
prepare(plantable)
trees=[];flowerbeds=[];bins={}
def plant(x,z,a):
 pt=Point(x,z)
 if not plantable.contains(pt) or len(existing.query(pt,predicate='dwithin',distance=5.4)):return
 key=(int((x+900)//8),int((z+800)//8))
 if any(dist((x,z),q)<5.7 for i in (-1,0,1)for j in (-1,0,1) for q in bins.get((key[0]+i,key[1]+j),[])):return
 bins.setdefault(key,[]).append((x,z))
 v=rng.random()
 kind='willow' if river.exterior.distance(pt)<7 and v<.78 else 'bloom' if v<.32 else 'park' if v<.78 else 'tree'
 trees.append([kind,round(x,2),round(z,2),round(a,3),1])
for j in range(0,round(river.length),9):
 x,z,a=along(river.exterior,j)
 plant(*local(x,z,a,0,-rng.uniform(2.6,5.5)),a)
for x in range(-771,752,8):
 for z in range(-655,592,8):
  if rng.random()<.26+.22*sin(x/30)*cos(z/32):continue
  plant(x+rng.uniform(-3,3),z+rng.uniform(-3,3),rng.random()*pi*2)
for i,(kind,x,z,a,_) in enumerate(trees):
 if i%3==0 and plantable.contains(Point(x,z).buffer(1.6)):flowerbeds.append([x,z,a])
# Lily rafts are visual details on sheltered water, with space left for open reflections.
lilies=[]
for x,z,r in [(-154,-459,30),(-350,-444,20),(-643,-247,27),(-602,-58,18),(248,-477,18),(547,-216,26),(583,310,24),(300,441,24),(66,444,13),(-425,235,12)]:
 for i in range(19):
  u,v=round(x+r*rng.uniform(-1,1),2),round(z+.55*r*rng.uniform(-1,1),2)
  p=Point(u,v).buffer(2.3)
  if water.covers(p)and p.disjoint(timber):lilies.append([u,v])
# Planted residential verges outside the park. Keep the accessible surfaces
# and a clear margin at walls, tracks and the actual waterline.
from court_adjust import grove,games
yards=union_all([grove]+[LineString(r['p']).buffer(15,quad_segs=3)for r in l['roads'] if r['name']!='老城社区支路'])
yards=yards.intersection(Polygon(o['streetOutline'])).difference(union_all([verge.buffer(.58),houses.buffer(2.6,quad_segs=2),zone,water.buffer(.75),sweep,plaza,pitch,land]))
yards=yards.buffer(-1.2,quad_segs=2).buffer(1.2,quad_segs=2).simplify(.28)
parkTreeCount=len(trees)
plantable=yards.buffer(-1.16,quad_segs=2)
prepare(plantable)
for r in l['roads']:
 if r['name']=='老城社区支路':continue
 seg=LineString(r['p'])
 for t in range(10,int(seg.length)-5,16):
  x,z,a=along(seg,t)
  for side in [-1,1]:
   if rng.random()<.42:continue
   plant(*local(x,z,a,rng.uniform(-3,3),side*rng.uniform(6.8,10)),a)
# Garden inside the arc and the planting strip along the new western plaza.
for x in range(696,733,7):
 for z in range(-723,-672,7):
  if grove.buffer(-2.2).covers(Point(x,z)):plant(x,z,rng.random()*pi*2)
print('yard trees',len(trees)-parkTreeCount)
# Boardwalk edge barriers stop at landings. Cut the old shore railing at the same openings.
rail=timber.boundary.intersection(water.buffer(-.35)).simplify(.05)
decks=surfaces(timber)
out=dict(grove=[pts(grove.buffer(-1.3).exterior.coords)],yards=surfaces(yards),parkTrees=parkTreeCount,lawn=surfaces(zone),paths=paths,plazas=surfaces(plazas),objects=objects,trees=trees,flowers=flowerbeds,lilies=lilies,remove=remove,deck=decks,
 rails=[pts(q.coords)for q in pieces(rail)],banks=opened(o['banks']),far=opened(o['far']),info={'area':round(zone.area),'length':[round(sum(LineString(p).length for j,p,w in paths if j==k))for k in range(5)],'counts':dict(Counter(q[0]for q in objects))})
Path('src/parks.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')))
print('park',out['info'],'trees',len(trees),'flowers',len(flowerbeds),'lilies',len(lilies),'removed',list(map(len,remove.values())))
