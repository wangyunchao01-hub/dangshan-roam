"""Outer districts of Dangshan, all distances in local ground metres; run after prepare.py."""
from shapely import Point,Polygon,LineString,box,orient_polygons,union_all,get_parts,STRtree,prepare
from shapely.ops import substring
from shapely.affinity import rotate
from pathlib import Path
import numpy as np, math,json,random,csv
from collections import Counter,defaultdict
rng=random.Random(1224)
d=json.load(open('src/data.json'))
A=Path('data/district')
ways={i:[(round((x-116.34524)*91920,2),round((34.42676-y)*110930,2))for x,y in p]for i,t,p in json.load(open(A/'ways.json'))}
def points(q):return [[round(x,2),round(z,2)]for x,z in q]
def ring(s):return points(orient_polygons(s).exterior.coords[:-1])
def polys(s):return [p for p in get_parts(s) if p.geom_type=='Polygon' and p.area>0.5]
def faces(s):return [[ring(p)]+[points(h.coords[:-1]) for h in p.interiors] for p in polys(s)]
def segments(s):return [points(p.coords)for p in get_parts(s) if p.geom_type=='LineString' and p.length>.1]
def strip(line,width):return line.buffer(width,quad_segs=4)
def fp(x,z,w,l,a):return rotate(box(x-w/2,z-l/2,x+w/2,z+l/2),a,use_radians=True)
# The four bounding streets are centre lines: pairs of one-way ways are averaged and
# simplified, junctions retained. In particular the north side follows the curve.
north=[(-1218,-886),(-1179,-889),(-1051,-930),(-880,-1023),(-782,-1074),(-650,-1145),(-569,-1175),(-475,-1185),(-421,-1183),(-366,-1174),(124,-1076),(391,-1014),(561,-972),(934,-874),(1096,-831)]
east=[north[-1],(991,-241),(932,126),(929,138),(884,462),(877,508),(835,842),(830,896)]
south=[east[-1],(770,889),(22,794),(11,798),(-9,798),(-281,802),(-867,830),(-1406,856)]
west=[south[-1],(-1398,831),(-1279,708),(-1200,610),(-1193,526),(-1178,338),(-1163,171),(-1149,-19),(-1182,-422),(-1201,-645),north[0]]
outline=Polygon(north[:-1]+east[:-1]+south[:-1]+west[:-1])
bound=strip(outline,16.4);outer=Polygon(d['river']);inner=Polygon(d['land'])
new=[]
def add(n,w,p,k='road'):
 p=points(p)
 assert len(p)>1 and LineString(p).is_simple,(n,p)
 new.append(dict(name=n,w=w,p=p,kind=k))
for n,w,p in [('梨都路',24,north),('东升路',22,east),('道北路',19.6,south),('红山路',12,west)]:add(n,w,p,'limit')
add('人民西路',21,[(-561,0),(-739,0),(-777,-2),(-1073,-15),(-1149,-19)])
add('人民东路',21,[(537,10),(562,17),(758,81),(782,89),(814,93),(852,104),(932,126)])
add('芒砀北路',18.6,[(-26,-359),(-25,-550),(-25,-688),(-25,-699),(-19,-728),(-14,-749),(23,-876),(36,-906),(50,-934),(98,-1010),(111,-1035),(124,-1076)])
add('芒砀南路',18.6,[(14,380),(14,416),(13,475),(11,680),(10,733),(11,798)])
add('宴嬉路',13,[(-777,-2)]+ways[1076905750][::-1][:-1]+[(758,81)])
add('内环路',13,[(-777,-2),(-778,91),(-770,126)]+ways[503068726][5:-2]+[(11,680)])
add('健康路',11,[(-770,126),(-770,192),(-788,342),(-815,516),(-818,534),(-835,635),(-867,830)])
add('振兴路',9,[(-818,534),(-983,524),(-1193,526)])
add('振兴商业街',8.4,[(-835,635),(-961,611),(-1200,610)],'walk')
add('街巷',8,[(-1163,171)]+ways[503068741][1:-1]+[(-770,126)])
add('街巷',7,[(-1178,338),(-1093,346),(-992,353)])
# OSM ways 503068728–30, including embankment 503068730. The label is descriptive.
add('沿河街',10,[(13,475),(-68,477),(-114,477),(-155,469),(-198,454),(-226,445),(-261,433),(-341,412),(-415,401),(-499,394),(-556,395)])
add('街巷',9,[(-1182,-422),(-1145,-420),(-732,-327)])
add('街巷',8,[(-1201,-645)]+ways[1563676556][1:]+ways[1076905755][:-2]+[(23,-876)])
add('街巷',7,[(-421,-1183)]+ways[503075907][-4:])
add('街巷',7,[(-782,-1074),(-664,-876),(-592,-755),(-581,-737),(-490,-586)])
add('街巷',8,[(-880,-1023),(-757,-818),(-581,-525)])
add('街巷',9,[(-14,-749)]+ways[727876401][1:-1]+[(814,93)])
add('古黄路',10,[(561,-972)]+ways[503075939][8:]+[(566,-787)])
add('古黄路',8,ways[1076905757])
add('古黄路',9,[(538,-743)]+ways[1076905760]+[(480,-627)])
add('街巷',8,ways[1076905761][::-1]+[(493,-502),(472,-472),(463,-461)])
add('街巷',8,ways[1076905774][:-1]+[(934,-874)])
add('街巷',8,[(835,-257),(968,-244),(991,-241)])
# 东南内环路. The navigation view shows the carriageways split at the
# south canal and reunited on the east bend. Keep the greenway to the north.
add('东南内环路',10.2,[(12,578),(54,582),(93,581),(157,568),(228,543),(301,517),(407,490),(533,456),(588,439),(619,423),(641,399),(665,359),(689,311)],'review')
add('东南内环路',10.2,[(11.45,634),(56,638),(96,638),(164,617),(304,562),(409,532),(546,497),(594,473),(636,441),(657,412),(678,355),(689,311)],'review')
add('东南内环路',15,[(689,311),(713,253),(731,202),(746,146),(758,81)],'review')
add('东南内环路',10,[(533,456),(546,497)],'review')
# Two windings between the river, the market courtyards and the ring avenue, for
# exploration only: the street axes in this pedestrian area are approximate.
add('古城老街',7.8,[(-25,-616),(-117,-616),(-152,-609),(-186,-596),(-245,-582),(-301,-562),(-362,-540),(-425,-513)],'extra')
add('古城里巷',6.2,[(-193,-678),(-188,-640),(-186,-596),(-184,-586)],'extra')
add('古城里巷',6.4,[(-386,-630),(-339,-590),(-301,-562),(-296,-542)],'extra')
# Seam-free road surface shared by the preserved central scene and the four approaches.
roads=d['roads']+new
L=[LineString(r['p'])for r in roads]
def roadbuf(b):return union_all([strip(l,r['w']/2+b) for l,r in zip(L,roads)])
# The Beiguan gateway spans the west arm of the junction with Mangdang
# Road. Align the map POI to the actual street axis seen in the oblique
# photo (https://www.sohu.com/a/430709828_825374). The offset from the
# junction, pillar spacings and entrance widths are estimates in metres.
# Roof-to-junction offsets rechecked against both Google and Baidu aerial views.
gate=[-69.0,-686.963,-.03082]
# 西关牌坊楼, the roof across 西北内环路 just north of 人民西路.
# Estimate the station against the junction rather than the label:
# https://map.baidu.com/@12952039,4062528,19.8z/maptype%3DB_EARTH_MAP
avenue=LineString(new[8]['p'])
def facing_south(station):
 pt=avenue.interpolate(station)
 p=avenue.interpolate(station-.5);q=avenue.interpolate(station+.5)
 return [round(pt.x,3),round(pt.y,3),round(math.atan2(p.y-q.y,p.x-q.x),6)]
westStation=41
gateWest=facing_south(westStation)
def gate_xy(site,t,d):
 # The west approach bends just behind the arch. Tie its outer kerb
 # vertices to the centre line so all four tapers meet the road edges.
 if site is gateWest and abs(t)>4:
  site=facing_south(westStation-t)
  t=0
 x,z,a=site
 return x+t*math.cos(a)-d*math.sin(a),z+t*math.sin(a)+d*math.cos(a)
# Preserve both street axes. Open the 8.2 m central arches back out
# before the crosswalks and the west neighbourhood access lane.
gateAprons=[];gatePaint=[]
for site,back,front in [(gate,-24,12.5),(gateWest,-20,13)]:
 edgeWidths=[(back,6.5),(-4,4.1),(4,4.1),(front,6.5)]
 for s in (-1,1):
  gateAprons.append(Polygon([gate_xy(site,t,s*w) for t,w in edgeWidths]+
                            [gate_xy(site,t,s*7.2) for t in (front,back)]))
  gatePaint.append([0,points(gate_xy(site,t,s*(w-.24)) for t,w in edgeWidths)])
tar=roadbuf(0).difference(union_all(gateAprons));walk=roadbuf(2.8)
edge=strip(outline,14.95)
cuts=union_all([strip(l,r['w']/2+.9)for l,r in zip(L,roads)])
water=strip(LineString(ways[524188396]),8.25).intersection(bound.buffer(-1)).difference(outer.buffer(3))
water=water.union(strip(LineString(ways[1245790923]),4.1).difference(outer.buffer(3))).buffer(0)
water=union_all([p for p in polys(water)if p.area>50])
banks=segments(inner.exterior.intersection(outer.buffer(-.3)).difference(cuts))
far=segments(outer.exterior.difference(walk.buffer(.06)))
# Guard rails along external causeways. Never block the ends of a road.
extensions=union_all([strip(l,r['w']/2+2.8)for l,r in zip(L[len(d['roads']):],new)])
interior=union_all([strip(l,r['w']/2+2.8)for l,r in zip(L[:len(d['roads'])],d['roads'])])
far+=segments(extensions.boundary.intersection(outer).difference(interior))
far+=segments(walk.boundary.intersection(water))
creekwalls=segments(water.boundary.difference(walk.buffer(.5)))
field=Polygon(ways[1244568059])
paint=gatePaint;cross=[];trees=[];lights=[];lanterns=[]
for i,(l,r) in enumerate(zip(L,roads)):
 if i<len(d['roads']):continue
 widths=r['w'];split=[]
 for j,(m,other) in enumerate(zip(L,roads)):
  if j==i:continue
  for p in get_parts(l.intersection(m)):
   if p.geom_type=='Point':split.append((l.project(p),other['w']/2))
  for xy in [m.coords[0],m.coords[-1]]:
   p=Point(xy)
   if l.distance(p)<2.8:split.append((l.project(p),other['w']/2))
 split.sort()
 def at(k,s):
  k=min(l.length,max(k,0));p=l.interpolate(k);a0=l.interpolate(max(0,k-.25));a1=l.interpolate(min(l.length,k+.25))
  a=math.atan2(a1.y-a0.y,a1.x-a0.x)
  return [round(p.x-math.sin(a)*s,2),round(p.y+math.cos(a)*s,2),round(a,4)]
 def clear(k,pad):return all(abs(k-a)>b+pad for a,b in split)
 for start,end in zip([0]+[k+b+3 for k,b in split],[k-b-3 for k,b in split]+[l.length]):
  if end-start<5:continue
  if widths>=8.8:
   q=substring(l,start,end)
   paint.append([1,points(q.coords)])
   for off in ([-widths/4,widths/4] if widths>=16 else []):
    for part in get_parts(q.offset_curve(off)):
     for dist in np.arange(0,part.length-1,10.5):
      paint.append([0,points(substring(part,dist,min(dist+4.3,part.length)).coords)])
  for k in [start+1,end-1]:
   if widths>=11 and k>9 and k<l.length-9 and clear(k,2) and not any(Point(a[:2]).distance(l.interpolate(k))<6 for a in cross):cross.append(at(k,0)+[widths])
 if r['kind']=='extra':
  for s in (-1,1):
   for k in np.arange(11,l.length-6,19):
    if not clear(k,5):continue
    o=at(k,s*(widths*.5+1.45));pt=Point(o[:2])
    if walk.contains(pt) and tar.distance(pt)>1.15 and min(outer.distance(pt),water.distance(pt),field.distance(pt))>1.45:
     lanterns.append(o+[s])
 if r['kind'] in ('extra','walk'):continue
 for s in [-1,1]:
  for k in np.arange(9,l.length-4,14 if widths>11 else 19):
   if not clear(k,4):continue
   o=at(k,s*(widths*.5+1.35));pt=Point(o[:2])
   if tar.distance(pt)<.87 or not edge.contains(pt) or water.contains(pt)or outer.contains(pt):continue
   (lights if round((k-9)/(14 if widths>11 else 19))%3==0 else trees).append(o+[s])
# Area reserved for the pavilion rests on the existing waterfront platform.
px,pz=-75.4,-556.7
pad=Polygon([(px-17.4,pz-12.8),(px+10.8,pz-12.8),(px+10.8,pz+4.2),(px+10.8,pz+12.8),(px-17.4,pz+12.8)])
pad=pad.union(box(px+10.8,pz-4.2,px+17.4,pz+4.2))
print('platform/water',pad.intersection(outer).area,'bounds and roads',outline.area,sum(l.length for l in L),len(trees),len(lights))
# Geometry from regional building outlines, respecting the new road verges.
raster=np.load(A/'height.npy')
rgb=np.load(A/'sentinel'/'reference.npz')['rgb']
ndvi=np.load(A/'sentinel'/'reference.npz')['ndvi']
def pxAt(x,z):return round((z+1995)/10),round((x+2995)/10)
def height(x,z):return float(raster[pxAt(x,z)])
def color(x,z):
 r,g,b=map(float,rgb[pxAt(x,z)])
 return 'blue' if b>r+16 else 'rust' if r>b+38 else 'light' if r+g+b>532 else 'grey'
def footprint(p):
 rect=p.minimum_rotated_rectangle;cs=list(rect.exterior.coords)
 u,v=max(zip(cs,cs[1:]),key=lambda t:math.dist(*t));w=math.dist(u,v)
 return [round(rect.centroid.x,2),round(rect.centroid.y,2),round(w,2),round(rect.area/w,2),round(math.atan2(v[1]-u[1],v[0]-u[0]),5)]
avoid=union_all([walk.buffer(.52),outer.buffer(2),water.buffer(1.1),field.buffer(1.7),Point(557.5,-761.5).buffer(21.9)])
valid=outline.difference(avoid);prepare(valid)
B=[];index=defaultdict(list);polygons=[];details=[]
def cells(p,room=0):
 x,z,u,v=p.bounds
 for ix in range(math.floor((x-room)/70),math.floor((u+room)/70)+1):
  for iz in range(math.floor((z-room)/70),math.floor((v+room)/70)+1):yield ix,iz
def clashes(p,room=.55):
 return any(p.distance(polygons[n])<room for n in {i for k in cells(p,room)for i in index[k]})
def put(p,h,style,meta,source,ref=''):
 p=orient_polygons(p)
 q=Polygon(ring(p))
 if not q.is_valid or q.area<=15 or not (valid.covers(q) if style!='pavilion' else q.disjoint(outer)) or clashes(q,1.8 if style=='old' else .55):return False
 for k in cells(q):index[k].append(len(B))
 polygons.append(q);B.append([ring(q),int(h),style,meta]);details.append((source,ref))
 return True
assert put(pad,3,'pavilion',[px,pz,0],'专项地标','梨王阁')
# Place the traditional shop rows along the two winding streets.
oldroad=L[-3]
for s in (-1,1):
 pos=13
 while pos<oldroad.length-8:
  fit=False
  for w in [rng.uniform(28,39),23,18]:
   if fit:break
   for depth in (12.5,10.0,9.2):
    if pos+w>oldroad.length:continue
    a,b=oldroad.interpolate(pos),oldroad.interpolate(pos+w)
    angle=math.atan2(a.y-b.y,a.x-b.x)+(math.pi if s<0 else 0)
    x,z=oldroad.interpolate(pos+w/2).coords[0];off=9.4+depth/2
    x=round(x-math.sin(angle)*off,2);z=round(z+math.cos(angle)*off,2)
    w=round(w,2)
    if put(fp(x,z,w,depth,angle),rng.choice([2,2,3]),'old',[x,z,w,depth,round(angle,6)],'古城里巷示意'):
     pos+=w+4.8;fit=True;break
  if not fit:pos+=4
for x,z,w,h,a in [(-94,-664,29,13,-.031),(-127,-662,30,13,-.106),(-162,-658.5,30,13,-.106),(-219,-637,33,11,-.13),(-259,-630,29,10,-.21),(-300,-621,33,11,-.26),(-372,-582,32,11,-.37),(-419,-553,36,12,-.48),(-445,-533,18,10,-.43),(-107,-560,19,10,.05)]:
 put(fp(x,z,w,h,a),2,'old',[x,z,w,h,a],'古城里巷示意')
# In the aerial view the first gable is set back behind the forecourt.
# Retain the generated courtyard bays and their floor counts, fitting
# the two former roadside blocks into the gap along North Yanxi Road.
frontage=[i for i,(_,_,style,meta) in enumerate(B) if style=='old' and meta[0]>-100 and meta[1]>-645]
setbacks=[(-222,-652,32,11,-.175),(-102,-633,20,13,-.035),(-262,-645,33,11,-.19)]
for i,meta in zip(frontage,setbacks,strict=True):
 for k in cells(polygons[i]):index[k].remove(i)
 q=Polygon(ring(fp(*meta)))
 assert valid.covers(q) and not clashes(q,1.8),meta
 polygons[i]=q
 B[i]=[ring(q),B[i][1],'old',list(meta)]
 for k in cells(q):index[k].append(i)
forecourt=box(-78,-678,-37.1,-609)
assert all(p.disjoint(forecourt) for p in polygons)
print('old',len(B)-1)
places=[];private=box(-448,-686,-42,-505)
for f in json.load(open(A/'footprints.geojson'))['features']:
 coords=f['geometry']['coordinates'][0]
 x,z=coords[0][:2]
 if not 116.328<x<116.359 or not 34.417<z<34.439:continue
 p=Polygon([((x-116.34524)*91920,(34.42676-y)*110930)for x,y,*_ in coords])
 if not p.is_valid or p.area<23 or outer.covers(p) or not outline.intersects(p) or private.contains(p.centroid):continue
 a=p.area
 if not valid.covers(p):
  ps=polys(p.intersection(valid.buffer(-.03))) if p.area>40 else []
  if not ps:continue
  p=max(ps,key=lambda h:h.area)
  if p.area<a*.39:continue
 p=p.simplify(.54)
 if p.area<20 or p.buffer(-1.62).is_empty or (p.area>5000 and p.minimum_rotated_rectangle.area>1.8*p.area):continue
 places.append((p,f['properties']['id']))
roadIndex=STRtree(L)
def streetedge(q):
 cx,cz=q.centroid.coords[0]
 pt=Point(cx,cz)
 k=roadIndex.nearest(pt)
 if L[k].distance(pt)>48:return -1
 best=1.5;idx=-1
 for j,(a,b) in enumerate(zip(q.exterior.coords,list(q.exterior.coords)[1:])):
  l=math.dist(a,b)
  if l<4.2:continue
  x=(a[0]+b[0])/2;z=(a[1]+b[1])/2;pt=Point(x,z)
  m=roadIndex.nearest(pt);r=L[m];u,v=r.interpolate(r.project(pt)).coords[0]
  dist=math.hypot(u-x,v-z)
  if dist>roads[m]['w']/2+11 or dist<1:continue
  t=((u-x)*(b[1]-a[1])-(v-z)*(b[0]-a[0]))/(l*dist)
  if t>.69 and l*t>best:best=l*t;idx=j
 return idx
def ordinary(p,ref='',h=0):
 if clashes(p):return False
 x,z=p.centroid.coords[0]
 q=orient_polygons(p);a=q.area
 tone=color(x,z)
 data=[height(x,z)]+[height(x*.4+u*.6,z*.4+v*.6)for u,v in q.exterior.coords[:-1]]
 sample=[u for u in data if 2<u<85]
 if h==0:
  h=round(float(np.median(sample))/3.24)if sample else (rng.randint(3,6)if a>230 else 2)
  if a<104:h=min(h,3)
  if tone=='blue':h=min(h,3)
  if a>380 and x>530 and z<0 and h>=6:h+=2
 # The 2020 height raster predates the new northern estates. Use local
 # ranges from listings and auction descriptions for apartment blocks only.
 if a>=300 and (ref or h<=6):
  if -1157<x< -843 and -994<z< -663:h=17 if z< -786 else 11
  elif -857<x< -602 and -1145<z< -961:h=18 if z< -1020 else 11
  elif -419<x< -103 and -1153<z< -966:h=18 if z< -1047 else 11
  elif -619<x< -62 and -935<z< -782:h=9 if z< -829 else 7
  elif 52<x<535 and -1023<z< -739:h=11 if z< -897 else 9 if z< -795 else 7
 h=max(1,min(h,22))
 side=streetedge(q)
 roof=None
 if h<5 and (tone in ('rust','blue') or h<3) and a>.945*p.minimum_rotated_rectangle.area and a<780:
  roof=footprint(p)
 return put(q,h,'tower' if h>=8 else 'low' if h<=3 else 'base',[tone,side,roof], '公开轮廓' if ref else '按影像楼列推绘',ref)
for p,ref in sorted(places,key=lambda item:-item[0].area):ordinary(p,ref)
# Incomplete footprint coverage in new housing estates. Repeat parallel rows only
# within blocks that show construction in the local optical image or the height raster.
def built(x,z):
 r,c=pxAt(x,z)
 return ndvi[r,c]<.39 and rgb[r,c].mean()>57 or 6<height(x,z)<80
# Replace the generic housing grids with individually oriented rows.
from north_adjust import revise
start=len(B)
print('north',revise(ordinary,fp,valid,clashes))
def group(rows):
 for x,z,w,dep,t,h in rows:
  p=fp(x,z,w,dep,t)
  if valid.covers(p) and not clashes(p,2.1):ordinary(p,'',h)
# Hongshan Road. Keep the open western portion and the visible east rows.
group([(x,z,wide,14,.04,h)for x,wide,h in [(-939,42,7),(-883,46,9),(-826,41,8)]
 for z in [-250,-203,-155,-103,-52]])
group([(-961,-475,47,13,.015,0),(-903,-474,46,14,.015,0),(-851,-471,42,13,.03,0),
 (-888,-526,45,13,.02,0),(-840,-529,45,13,.04,0),(-843,-581,47,12,.04,0)])
# Eastern wedge between the drain and Dongsheng Road.
group([(x,z,w,13,.18,0)for x,z,w in [(743,-376,54),(732,-334,55),(795,-321,54),
 (730,-299,52),(794,-283,53),(783,-238,58),(768,-198,52),(780,-153,56),(780,-107,47),(778,-63,39)]])
group([(865,183,55,31,.29,4),(851,236,62,27,.27,3)])
# Narrow developed portion south of the canal. Do not extend the rows east
# across the large open site. Public polygons are retained where available.
group([(x-j*3,z+4*i,wide,15,.06,h) for i,(x,wide,h) in enumerate([(315,46,11),(380,51,13),(445,48,12)])
 for j,z in enumerate([594,648,702,756])])
group([(78,699,48,14,-.14,7),(83,754,46,14,.06,7),(148,682,45,14,-.25,7),
 (208,661,47,14,-.24,7),(250,636,41,14,-.25,7),(225,715,52,15,.11,7),
 (155,751,42,14,.11,7),(208,757,48,14,.11,7)])
for k in range(start,len(B)):details[k]=('多源影像校绘','')
# Avoid blank road edges in older low-rise blocks. Only fill if supported by imagery.
for i,line in enumerate(L[len(d['roads']):]):
 road=new[i]
 if road['kind'] in ('extra','review'):continue
 for s in (-1,1):
  for pos in np.arange(32,line.length-20,31):
   a,b=line.interpolate(pos-5),line.interpolate(pos+5)
   ang=math.atan2(b.y-a.y,b.x-a.x)
   offset=(road['w']/2+11.7)*s
   x,z=line.interpolate(pos).coords[0];x-=offset*math.sin(ang);z+=offset*math.cos(ang)
   if z< -579 or (x< -620 and z< -425) or (x< -790 and z< -19) or (x>26 and z>360) or (x>550 and z<280):continue
   if private.contains(Point(x,z)) or not built(x,z):continue
   p=fp(x,z,24,11,ang)
   if valid.covers(p)and not clashes(p,4):ordinary(p,'',rng.randint(2,5))
# Two independent aerial checks show open land east of the Daobei apartments,
# a forecourt at the west arch, and a court between the school buildings.
# Apply after the original build to keep unrelated sampled heights stable.
omit=[(-1145,-825),(-1099,-830),(-1108,-711),(-1069,-783),(-962,-816),(-973,-742),
      (-956,-723),(-761.6,-35.4),(-750,-60.5),(-137,697.5),(-126.7,779.8),
      (-1078.3,228.4),(-1118.1,226.3),(-1102.2,227.1)]
def revised(i):
 x,z=polygons[i].centroid.coords[0]
 if 277<x<505 and 570<z<795 and details[i][0]=='多源影像校绘':return False
 return not any(math.hypot(u-x,v-z)<1.7 for u,v in omit)
kept=[i for i in range(len(B)) if revised(i)]
print('aerial exclusions',len(B)-len(kept))
B,details,polygons=([a[i]for i in kept] for a in [B,details,polygons])
index.clear()
for i,q in enumerate(polygons):
 for k in cells(q):index[k].append(i)
for x,z,w,dep,t,h in [(-132.5,685.7,55,9,.075,4),(-129,779,8,5,0,1),
                        (-1099,225,66,9,.012,4)]:
 if put(fp(x,z,w,dep,t),h,'base',['light',-1,None],'多源影像校绘'):
  print('school frontage',x,z)
# Avoid planting trees or furniture inside structures, including the new riverside shops.
index2=STRtree(polygons)
def free(o):
 p=Point(o[:2])
 return polygons[index2.nearest(p)].distance(p)>1.32
trees=list(filter(free,trees));lights=list(filter(free,lights))
# Plant small groups away from roads only where Sentinel shows vegetation.
for x in range(-1390,1110,20):
 for z in range(-1180,886,20):
  pos=[x+rng.randrange(-7,8),z+rng.randrange(-7,8)]
  if ndvi[pxAt(*pos)]>.39 and valid.contains(Point(pos)) and free(pos):trees.append(pos+[0,1])
# The old procedural frontage occupied part of the park. These groups on
# both sides of the east bridge and inside the NE avenue are open on aerial
# imagery. Remove only inferred fill, after placing the other blocks.
def park_strip(i):
 if details[i][0]!='按影像楼列推绘':return False
 x,z=polygons[i].centroid.coords[0]
 return (150<x<560 and -640<z< -350 and z>(x-200)*.97-788 or
         540<x<748 and -110<z<114 or 26<x<41 and 456<z<555)
kept=[i for i in range(len(B)) if not park_strip(i)]
print('park strip corrections',len(B)-len(kept))
B,details,polygons=([a[i] for i in kept] for a in [B,details,polygons])
index2=STRtree(polygons)
print(Counter(b[2]for b in B),Counter(a for a,_ in details))
# Compact 10 m ground cover data for the canvas shader.
veg=np.uint8(np.clip((ndvi[80:300,150:420]-.135)*325,0,255))
# The stone promenade connects the historic-style courtyards, the viewing
# platform and the pavilion. Trim all pedestrian surfaces at the river edge.
plaza=Polygon([(-448,-473),(-464,-579),(-377,-582),(-317,-646),(-144,-673),(-39,-681),(-34,-535),(-95,-516)])
# Small stone landings at the west entrance. The riverside apron widens
# north of the gable, while the opposite side stops before the side lane.
westCourt=box(-795,-53,-768,-27).union(box(-774,-77,-737,-51))
plaza=plaza.union(forecourt).union(westCourt).difference(outer.buffer(.18)).difference(walk.buffer(.05)).difference(union_all(polygons).buffer(.12)).simplify(.026)
# Keep pillars and approaches visible. The first free-standing lanterns
# belong by the shops at the back of the square.
gateway=union_all([fp(x,z,26,22,a) for x,z,a in (gate,gateWest)])
trees=[o for o in trees if not gateway.covers(Point(o[:2]))]
lights=[o for o in lights if not gateway.covers(Point(o[:2]))]
lanterns=[o for o in lanterns if not forecourt.covers(Point(o[:2])) and free(o) and all(math.dist(o[:2],q[:2])>2 for q in trees+lights)]
out={'lanterns':lanterns,'plaza':faces(plaza),'roads':new,'bounds':ring(bound.simplify(.2)),'limit':ring(edge.simplify(.2)),'streetOutline':ring(outline),'banks':banks,'far':far,'canal':creekwalls,'creek':[ring(p)for p in polys(water)],'asphalt':faces(tar.simplify(.04)),'sidewalk':faces(walk.difference(tar).simplify(.04)),'bld':B,'field':ring(field),'paint':paint,'cross':cross,'trees':trees,'lights':lights,'green':veg.tolist(),'info':{'area':round(outline.area/1e6,4),'length':round(sum(l.length for l in L)/1000,3),'outer':len(B),'source':dict(Counter(a for a,_ in details)),'license':d['info']['license']}}
# Lanes.py cuts these four curb polygons out of the asphalt. Preserve
# millimetres here so the kerb never projects into the stone plinths.
out.update(gate=gate,gateWest=gateWest,gateAprons=[[[[round(x,3),round(z,3)] for x,z in
                                  orient_polygons(p).exterior.coords[:-1]]] for p in gateAprons])
Path('src/district.json').write_text(json.dumps(out,separators=(',',':'),ensure_ascii=False))
with open('data/district/建筑索引.csv','w',encoding='utf-8-sig')as f:
 w=csv.writer(f);w.writerow(['序号','来源','标识','x','z','模型层数','模型类型','面积㎡'])
 for i,((source,ref),p,b)in enumerate(zip(details,polygons,B)):w.writerow([i,source,ref,round(p.centroid.x,1),round(p.centroid.y,1),b[1],b[2],round(p.area,1)])
