"""Generate fitted residential access lanes after district.py. Coordinates in metres.

OSM here has through streets, but no usable mesh of private access roads.
The extra lanes are game-only inferences between model footprints. Never use
them as evidence for a public right of way, a real gate or an address.
"""
from pathlib import Path
from math import sin,cos,atan2
import json,subprocess,collections
from shapely import (Polygon,Point,LineString,box,union_all,get_parts,orient_polygons,
                     STRtree,set_precision,prepare)
from shapely.affinity import rotate
from shapely.ops import substring
import numpy as np

a,d=[json.load(open('src/'+n+'.json')) for n in ['data','district']]
city=Polygon(d['streetOutline'])
roads=a['roads']+d['roads']
main=[LineString(r['p']) for r in roads]
osm=[]
for i,t,p in json.load(open('data/district/ways.json')):
 if not t.get('highway'):continue
 q=LineString([((x-116.34524)*91920,(34.42676-z)*110930)for x,z in p])
 if q.intersects(city):osm.append(q)
osmRoad=union_all(osm)
node="""import {addParked} from './src/parked.js';import * as f from './src/furniture.js'
console.log(JSON.stringify([addParked({add(){}}),f.rawFurniture??f.furniture,f.roadBoards,f.cornerLight]))"""
cars,furn,boards,corner=json.loads(subprocess.check_output(['node','--input-type=module','-e',node]))
bld=[Polygon(p) for p,*_ in d['bld']]+[Polygon(p) for _,p,*_ in a['bld']]+[Polygon(a['mall'])]
avoid=bld+[Polygon(d['field']).buffer(26),Point(557.5,-761.5).buffer(24),box(-450,-695,-35,-465),
 box(-393,-302,-314,-211),box(-27,-80,171,210),box(-15,210,219,302),Point(*corner).buffer(3),
 Polygon(a['pond']).buffer(12)]
# Open grounds are intentionally excluded from road inference and planting.
from court_adjust import grove,games,west,corrected
courts=[grove,games,box(-1130,231,-1070,261),box(-161,693,-102,723)]
avoid.extend(courts+[box(282,589,469,791),box(-776,-86,-733,-17)])
avoid.extend(Polygon(q[0],q[1:]) for q in d['plaza'])
avoid.extend(Polygon(p).buffer(7)for p in d['creek'])
avoid.extend(rotate(box(x-l/2,z-w/2,x+l/2,z+w/2),theta,use_radians=True).buffer(.4) for x,z,theta,l,w in cars)
avoid.extend(Point(x,z).buffer(.33) for x,z,*_ in boards+d['lanterns'])
avoid.extend(Point(x,z).buffer(.5) for k,x,z,*_ in furn if k=='park')
# Preserve the outer shore and the inner park, including islands and school.
avoid.append(Polygon([(145,-732),(305,-672),(580,-401),(801,90),(735,568),(20,569),(20,361),(502,326),(516,-325),(146,-338)]))
avoid.append(Polygon(a['river']).buffer(15).difference(Polygon(a['island']).buffer(-5)))
# Use a narrower cartway for the old centre. Always preserve a full buffer
# between kerb geometry and the existing building envelopes.
inside=Polygon(a['island']).buffer(-3)
reserved=union_all(avoid)
reserved=reserved.buffer(4.55,quad_segs=6).difference(inside).union(reserved.buffer(3.54,quad_segs=6))
allow=city.buffer(.06).difference(reserved)
prepare(allow)
base=union_all(main)
trunks=STRtree(main)
blocks=STRtree(bld)
# Straight stretches are cut at walls and fitted between the rows.
cand=[]
def propose(x,z,u,v):
 ray=LineString([(x,z),(u,v)])
 for seg in get_parts(ray.intersection(allow)):
  if seg.geom_type!='LineString' or seg.length<29:continue
  xy=np.asarray(seg.coords)[[0,-1]]
  # Avoid long double tracks parallel to a through street.
  ang=atan2(v-z,u-x)
  if min([1.]+[abs(sin(ang-atan2(q[1]-p[1],q[0]-p[0]))) for j in trunks.query(seg.buffer(11)) for p,q in zip(main[j].coords,list(main[j].coords)[1:]) if LineString([p,q]).distance(seg)<10]) < .24:continue
  if not len(blocks.query(seg.buffer(29),predicate='intersects')):continue
  if seg.length>80 and len(blocks.query(seg.buffer(30),predicate='intersects'))<3:continue
  cand.append(LineString(xy))
def mesh(x,z,cols,rows,dx,dz,w,h,t,e=(60,60,58,58)):
 # Grid origin is the first roof centre. First and last cross aisles
 # reach the perimeter street, intermediate aisles run between buildings.
 def at(i,j):
  return (x+i*dx*cos(t)-j*dz*sin(t),z+i*dx*sin(t)+j*dz*cos(t))
 l,r,up,down=e
 for j in range(1,rows):
  propose(*at(-l/dx,j-.5),*at(cols-1+r/dx,j-.5))
 for i in range(cols+1):
  propose(*at(i-.5,-up/dz),*at(i-.5,rows-1+down/dz))
# Residential rows in the district model, including setbacks at the water.
# Approximate orientations of access paths in the navigation view. Clip
# each trace at roofs, fences, waterside paths, canals and existing streets.
for x,z,u,v in [
 (-1134,-865,-1110,-683),(-1153,-705,-969,-769),(-1109,-811,-973,-842),
 (-983,-775,-880,-831),(-938,-913,-879,-800),(-1020,-858,-952,-716),
 (-756,-1049,-674,-908),(-817,-1018,-636,-1092),(-754,-921,-547,-974),
 (-585,-907,-489,-680),(-619,-826,-311,-936),(-543,-796,-263,-902),
 (-300,-938,-272,-783),(-387,-819,-93,-882),(-223,-958,-191,-773),
 (-386,-1152,-412,-1006),(-370,-1080,-148,-1036),(-94,-1096,-147,-947),
 (53,-944,509,-840),(46,-866,459,-774),(18,-786,450,-693),
 (313,-1044,244,-744),(510,-969,428,-686),(160,-1020,101,-774),
 (527,-778,1026,-646),(552,-699,1036,-569),(492,-621,985,-479),
 (455,-561,1014,-416),(674,-970,641,-594),(775,-942,722,-504),
 (1008,-870,886,94), (801,-310,807,112),
 (-993,-511,-757,-503),(-867,-525,-890,-352),(-1041,-493,-1047,-390)]:
 propose(x,z,u,v)
mesh(-937,-258,3,5,55,51,45,14,.04,(62,95,128,99))
# Keep the field east of the southern apartments clear.
# Longitudinal and transverse alleys in the residential lots of the old city.
def rows(x1,x2,z1,z2,zs,xs,slope=0):
 for z in zs:propose(x1,z,x2,z+slope*(x2-x1))
 for x in xs:propose(x,z1,x-slope*(z2-z1),z2)
# Visual alignment with the east-bank and south-bank residential courts:
# longitudinal fire lanes, shorter central courts and transverse gateways.
rows(202,513,-10,319,[38,53,81,114,151,184,198,227,258,272],[254,266,314,365,399,420,443,474])
propose(252,5,260,281)
propose(263,114,465,112)
propose(275,148,396,148)
propose(409,190,494,185)
propose(427,224,427,322)
propose(430,184,430,257)
propose(257,185,405,190)
propose(251,256,364,271)
propose(230,-275,466,-248)
propose(402,-304,419,-27)
propose(399,-270,405,-162)
propose(373,-202,378,-96)
propose(347,-140,424,-165)
propose(419,-27,292,-29)
propose(320,-297,319,-151)
propose(177,-210,180,-110)
propose(245,-231,248,-110)
propose(5,-135,307,-139)
propose(31,-168,310,-169)
propose(56,-195,290,-200)
propose(126,-248,125,-130)
rows(290,494,-318,29,[-250,-218,-202,-155,-122,-84,-49],[332,386,414,444],-.055)
rows(-15,310,-322,12,[-238,-202,-162,-121,-92,-58,-32],[41,86,130,175,221,253],-.03)
rows(-528,-7,-323,-1,[-282,-247,-161,-116,-66,-42],[-477,-419,-371,-306,-237,-190,-101,-67],-.005)
rows(-520,24,-10,324,[43,85,118,174,209,250,280],[-471,-429,-392,-309,-253,-190,-103,-59],-.006)
# Smaller housing blocks at the eastern and southern edges. The ground is
# irregular, so long traces only survive where buildings leave a usable gap.
rows(784,1025,-879,150,[-802,-752,-704,-640,-604,-552,-493,-456,-395,-339,-280,-238,-182,-129,-81,-36,51],[925,979,1021],.17)
rows(637,944,117,452,[174,221,267,310,356,395],[787,818,867],.22)

# Leave the east side of the south bridge and its garden untouched.
# The southern housing rows are reached through their Daobei Road frontage.
propose(268,600,272,841)
propose(113,670,137,831)
propose(87,688,277,634)
propose(9,714,278,732)
rows(-1210,-733,-20,619,[66,99,172,211,259,300,369,426,459,481,568],[-1138,-1090,-1033,-968,-920,-857],.01)
rows(-1320,-806,591,869,[669,711,745,797],[-1223,-1169,-1107,-1060,-998,-945,-904],0)
# Established blocks on the west bank. Orient main alleys to the roof ridges.
rows(-1260,-741,119,514,[188,222,261,308,367,411,476],[-1121,-1066,-981,-891,-849],.03)
rows(-869,12,390,838,[483,544,601,662,735,759],[-771,-721,-685,-632,-598,-551,-493,-426,-366,-311,-267,-218,-177,-112,-68],-.02)
# Prioritise long corridors. Reject double routes between similar rows and
# acute crossings. All dead ends must be reached from a main street.
def compatible(q,l):
 if q.distance(l)>15:return True
 def angle(line):
  (x,z),(u,v)=line.coords[0],line.coords[-1]
  return atan2(v-z,u-x)
 return abs(sin(angle(q)-angle(l)))>.62
selected=[]
def score(q):
 x,z=q.centroid.coords[0]
 return q.length+len(trunks.query(q,predicate='intersects'))*43
# In older blocks find the longer continuous corridors through the short
# masonry rows. Only add a ray where it meets a street and at least four
# buildings sit alongside. Do not infer paths through the river park.
extra=[]
for left,right,top,bottom,tilt in [
 (-1250,-774,40,536,.022),(-1360,-805,526,879,-.018),
 (-832,-15,470,854,.046),(-516,-95,-180,312,-.005),
 (25,480,-298,310,-.01),(758,936,125,871,.11),
 (550,1050,-754,-42,.22),(-982,-765,-415,-30,.068),
 (-1180,-802,-963,-675,-.17),(-638,-30,-953,-735,-.19),(21,568,-1023,-709,.22)]:
 offset=len(cand)
 for z in range(top,bottom,5):propose(left,z,right,z+(right-left)*tilt)
 for x in range(left,right,5):propose(x,top,x-(bottom-top)*tilt,bottom)
 for q in cand[offset:]:
  if q.length<62 or not q.intersects(base):continue
  if len(blocks.query(q.buffer(23),predicate='intersects'))<4:continue
  extra.append(q)
 del cand[offset:]
# Follow the winding axes of the northern estates. A small search window
# allows the centreline to pass between neighbouring roof outlines. Keep
# one clear corridor around each mapped access and suppress double tracks.
preferred=[]
for x,z,u,v in [
 (47,-946,553,-840),(21,-914,551,-801),(20,-870,508,-755),
 (0,-828,480,-706),(5,-786,428,-673),(205,-1012,132,-706),
 (304,-1045,224,-674),(469,-999,386,-671),
 (548,-897,931,-798),(558,-850,935,-750),(543,-778,923,-679),
 (534,-733,918,-638),(501,-684,914,-581),(466,-642,892,-537),
 (465,-595,900,-479),(464,-547,886,-436),(809,-939,736,-444),
 (640,-970,618,-682),(682,-660,653,-431),(1013,-880,905,-244),
 (-1198,-838,-880,-900),(-1199,-753,-859,-837),(-1121,-927,-1098,-666),
 (-1038,-949,-987,-702),(-788,-987,-564,-1063),(-719,-1074,-633,-935),
 (-590,-872,-397,-930),(-555,-783,-157,-876),(-261,-945,-217,-765),
 (-414,-1081,-89,-1013),(-409,-1026,-128,-978),(-327,-1169,-346,-917),
 (-137,-1148,-202,-935)]:
 offset=len(cand)
 for t in [0,3,-3,6,-6,9,-9,12,-12,15,-15]:
  dx,dz=(t,0) if abs(u-x)<abs(v-z) else (0,t)
  propose(x+dx,z+dz,u+dx,v+dz)
 options=cand[offset:];del cand[offset:]
 for q in sorted(options,key=lambda line:-score(line)):
  if q.length>=54 and all(compatible(q,l) for l in preferred):preferred.append(q)
for q in sorted(preferred,key=lambda line:-score(line)):
 if all(compatible(q,l) for l in selected):selected.append(q)
for q in sorted(cand,key=lambda line:-score(line)):
 if all(compatible(q,l) for l in selected):selected.append(q)
for q in sorted(extra,key=lambda line:-score(line)):
 if all(q.distance(other)>29 or (compatible(q,other) and q.intersects(other)) for other in selected):
  selected.append(q)
def join(lines):
 T=STRtree(lines)
 roots=set(); graph=collections.defaultdict(set)
 hits=[[]for _ in lines]
 for i,q in enumerate(lines):
  for j in trunks.query(q,predicate='intersects'):
   for p in get_parts(q.intersection(main[j])):
    if p.geom_type=='Point':
     roots.add(i);hits[i].append(q.project(p))
  for j in T.query(q,predicate='intersects'):
   if i==j:continue
   p=q.intersection(lines[j])
   for match in get_parts(p):
    if match.geom_type=='Point':
     hits[i].append(q.project(match));graph[i].add(j)
 reach=set(roots);queue=sorted(roots)
 while queue:
  for j in graph[queue.pop()]:
   if j in reach:continue
   reach.add(j);queue.append(j)
 return reach,hits,roots
def shorten(lines):
 reach,hits,roots=join(lines)
 out=[]
 for i,q in enumerate(lines):
  if i not in reach:continue
  left,right=min(hits[i]),max(hits[i])
  def shorten_tail(pos,last):
   if abs(pos-last)<30:return last
   # Incomplete rows can have long empty setbacks. Stop near the last
   # group of roofs, and leave open fields and reserves untouched.
   st=substring(q,last,pos)
   near=blocks.query(st.buffer(24),predicate="intersects")
   if not len(near):return last
   extent=max(st.project(bld[n].centroid)for n in near)
   if extent<19:return last
   if extent+27>=st.length:return pos
   return last+(extent+7)*(1 if pos>last else -1)
  lo=shorten_tail(0,left)-.03
  hi=shorten_tail(q.length,right)+.03
  if hi-lo>=31:
   seg=substring(q,max(lo,0),min(hi,q.length))
   out.append(seg)
 return out
for _ in range(15):
 old=len(selected)
 selected=shorten(selected)
 if len(selected)==old:break
from infill import complete
from spring import plot,spring
selected=[l for l in selected if l.intersection(plot).length<6 and l.intersection(west).length<12]
previous=len(selected)
selected.extend(spring(avoid,main))
selected.extend(corrected(avoid,main))
# Additional short approaches fitted to the entrance gaps of the model.
# Surveyed street directions, inferred inner stops. Short stubs are open courts.
obstacles=union_all(avoid)
for name,p in [
 ('西关小学',[(-1172,246),(-1134,246)]),
 ('砀城中心医院',[(-327,1),(-327,-30)]),
 ('幼儿园',[(-133,128),(-118,128)]),
 ('保险院落',[(-841,654),(-819,654),(-805,654)]),
 ('道北校门',[(-119,802),(-119,756),(-139,756)]),
 ('健康路院落',[(-833,564),(-800,564)]),
 ('育新北',[(-349,-107),(-372,-107)])]:
 line=LineString(p)
 if base.intersects(line) and line.distance(obstacles)>3.13:
  selected.append(line)
  print('approach',name)
selected.extend(complete(city,avoid+[plot,west],bld,main,roads,selected))
# Sub-millimetre precision keeps junctions connected without artificial gaps.
def points(coords,n=3):return [[round(x,n),round(z,n)]for x,z in coords]
selected=[LineString(points(l.coords,4)) for l in selected]
reach,hits,roots=join(selected)
if len(reach)<len(selected):
 print('dropped unattached',len(selected)-len(reach))
 selected=[q for i,q in enumerate(selected) if i in reach]
 reach,hits,roots=join(selected)
assert len(reach)==len(selected)
print('candidate, active, street-facing, length',len(cand),len(selected),len(roots),round(sum(p.length for p in selected)))
lanes=[]
for n,line in enumerate(selected):
 mid=line.interpolate(.5,normalized=True)
 zone='老城' if Polygon(a['island']).covers(mid) else '城北' if mid.y< -555 else '城东' if mid.x>600 else '城西' if mid.x< -620 else '城南'
 lanes.append(dict(p=points(line.coords,4),name=zone+'社区支路',w=3.82 if n>=previous else 4.15 if inside.covers(mid) else 5.4 if line.length>130 else 4.8,kind='estate',source='推绘'))
# Fit turning pads behind the closed ends when a vehicle-width reserve
# exists. Narrow ends retain a simple rounded cap.
pads=[]
safe=city.difference(union_all(avoid))
prepare(safe)
for i,q in enumerate(selected):
 for p,t in [(0,min(hits[i])),(q.length,q.length-max(hits[i]))]:
  if t<23 or (i>=previous and t<42):continue
  sign=1 if p==0 else -1
  found=False
  for r in (6.5,5.5,4.6):
   for offset in (0,2,4,6):
    center=q.interpolate(p+sign*offset)
    if safe.covers(center.buffer(r+1.33)) and center.distance(base)>17 and all(center.distance(c)>15 for c,_ in pads):
     pads.append((center,r));found=True;break
   if found:break
def paving(extra):
 return union_all([l.buffer(r['w']/2+extra,quad_segs=4) for l,r in zip(selected,lanes)]+[p.buffer(r+extra,quad_segs=6) for p,r in pads])
lanepaving=paving(0);verge=paving(1.04)
def basepave(extra):
 return union_all([l.buffer(r['w']/2+extra,quad_segs=4) for l,r in zip(main,roads)])
asphalt=basepave(0).union(lanepaving)
# Reapply both gateways' local kerb tapers in the complete road mesh.
# A new neighbourhood connection must not cross the stone plinths.
aprons=union_all([Polygon(q[0],q[1:]) for q in d['gateAprons']])
assert aprons.disjoint(union_all(selected)), 'access lane across a gateway kerb'
asphalt=asphalt.difference(aprons)
walk=basepave(2.8).union(verge).difference(asphalt)
def faces(shape,*,prepared=False):
 g=shape if prepared else set_precision(shape.simplify(.025),.001)
 return [[points(q.exterior.coords[:-1])]+[points(r.coords[:-1]) for r in q.interiors if Polygon(r).area>.05] for q in get_parts(orient_polygons(g)) if q.area>.12]
# Main access points use pairs of short raised-strip markings outside
# the through-road footprint. The meshes stay flat for smooth driving.
paint=[]
entries=[]
for i in sorted(roots):
 l=selected[i]
 for j in sorted(trunks.query(l,predicate='intersects')):
  for p in get_parts(l.intersection(main[j])):
   if p.geom_type!='Point':continue
   if not any(p.distance(e)<1 for e in entries):entries.append(p)
   k=l.project(p)
   for sign in (-1,1):
    d0=k+sign*(roads[j]['w']/2+4.8)
    if not 3<d0<l.length-3:continue
    pt=l.interpolate(d0)
    left,right=l.interpolate(d0-1),l.interpolate(d0+1)
    t=atan2(right.y-left.y,right.x-left.x)
    if pt.distance(base)<roads[j]['w']/2+3.4:continue
    if any(abs(d0-m)<4 for m in hits[i]):continue
    w=lanes[i]['w']/2-.24
    for n,off in [(0,0),(1,.56),(0,1.12)]:
     m=l.interpolate(d0+sign*off)
     paint.append([n,points([(m.x-sin(t)*s,m.y+cos(t)*s) for s in (-w,w)])])
def clear(pos):
 barrier=union_all([verge.buffer(.48,quad_segs=4),*courts])
 prepare(barrier)
 return [i for i,(x,z,*_) in enumerate(pos)if barrier.covers(Point(x,z))]
remove=dict(trees=clear(d['trees']),lights=clear(d['lights']),furniture=clear([item[1:]for item in furn]))
assert verge.disjoint(union_all(avoid))
print('obstacles',[(k,len(v))for k,v in remove.items()])
# Split the geometry at the driveway mouths, so the smaller courtyards
# need no coplanar overlay. Localised triangulation also reduces load time.
# Round and simplify before the split. Both colours share the exact
# same vertices where the driveway meets the public carriageway.
surface=set_precision(asphalt.simplify(.025),.001)
mask=set_precision(basepave(0).buffer(.06).simplify(.02),.001)
trunk=surface.intersection(mask)
residential=surface.difference(mask)
result=dict(roads=lanes,asphalt=faces(asphalt),trunk=faces(trunk,prepared=True),residential=faces(residential,prepared=True),sidewalk=faces(walk),paint=paint,cross=[],remove=remove,
 info=dict(length=round(sum(l.length for l in selected)/1000,3),count=len(selected),streetFacing=len(roots),entries=len(entries),turningPads=len(pads),nearMap=sum(p.distance(osmRoad)<14 for p in entries),source='按楼列推绘的小区内部通道，出入口、车道宽度及通行权限未实测'))
print(result['info'],collections.Counter(q['name'] for q in lanes))
for k in ['asphalt','sidewalk']:
 for f in result[k]:
  p=Polygon(f[0],f[1:])
  assert p.is_valid
  assert all(not p.intersects(b)for b in bld)
Path('src/lanes.json').write_text(json.dumps(result,ensure_ascii=False,separators=(',',':')))
