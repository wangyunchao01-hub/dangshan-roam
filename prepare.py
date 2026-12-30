"""Derive local metric simulation geometry. Positive x east, z south, zero at Yuzikou."""
from shapely import *
from shapely.ops import substring
from shapely.affinity import rotate, translate
import numpy as np, json, os, random, math
random.seed(1818)
rand=random.random
ndvi=np.load('data/ndvi.npy')
def veg(x,z):
 return float(ndvi[max(0,min(1499,int(z+750))),max(0,min(1799,int(x+900)))])
from PIL import Image
sat=np.array(Image.open('data/sources/sentinel/summer.png'))[:,:,:3]
def roof(x,z):
 c=sat[max(0,min(149,int((z+750)/10))),max(0,min(179,int((x+900)/10)))].astype('f4')
 return 'blue' if c[2]>c[0]+17 else 'rust' if c[0]>c[2]+34 else 'light' if c.mean()>181 else 'grey'

def gps(x,y):return ((x-116.34524)*91920,(34.42676-y)*110930)
ways={i:(t,[gps(x,y) for x,y in p]) for i,t,p in json.load(open('data/ways.json'))}
def poly(i):return Polygon(ways[i][1])
def coords(p):return [[round(x,2),round(z,2)] for x,z in p]
def ring(g):return coords(g.exterior.coords[:-1])
def parts(g):
 if g.is_empty:return []
 if hasattr(g,'geoms'):return [s for h in g.geoms for s in parts(h)]
 return [g]
def shapeout(g):return [[ring(h)]+[coords(inn.coords[:-1]) for inn in h.interiors] for h in parts(g) if h.geom_type=='Polygon' and h.area>.2]
def lineout(g):return [coords(h.coords) for h in parts(g) if h.geom_type=='LineString' and h.length>.3]
def buff(g,w):return g.buffer(w,quad_segs=4,join_style=1)
def union(a):return union_all(list(a))
island=poly(503058849)
lake=poly(503058847)
islets=[poly(n) for n in [503058850,1026766917,1076905773]]
roads=[]
# Average the dual carriageways into a unified road. Bridge ends continue to the far-bank landing.
def rd(name,w,p,kind=''):
 roads.append(dict(name=name,w=w,p=coords(p),kind=kind))
rd('人民西路',21,[(-561,0),(-511,0),(-345,-2),(-136,0),(-60,-1),(0,0)])
rd('人民东路',21,[(0,0),(131,1),(312,5.5),(470,8),(537,10)])
rd('芒砀北路',18.6,[(0,0),(-2,-36),(-6,-101),(-11,-230),(-23,-302),(-26,-359)])
rd('芒砀南路',18.6,[(0,0),(4,70),(9,149),(12,220),(14,315),(14,380)])
for n in range(683,691):
 t,p=ways[503068000+n]
 rd(t['name'],9.8,LineString(p).simplify(.7).coords,'river')
for n in [691,692,693,694,696,697,698,699,700,701]:
 t,p=ways[503068000+n]
 name=t.get('name',{698:'街巷',699:'治安街',701:'街巷'}.get(n))
 if n==691:p=[(131,1),(127,-105)]
 if n==692:p=[(-6,-101)]+p[1:]
 if n==693:p=p[:-1]+[(312,5.5)]
 if n==694:p=[(9,149)]+p[2:]
 if n==696:p=[(-345,-2)]+p[2:]
 if n==697:p=p[:-1]+[(-345,-2)]
 rd(name,8.4 if n in [692,694,700,699] else 6.5,LineString(p).simplify(.45).coords,'walk' if n==692 else 'street')
# Secondary connections through the commercial compound are simulated.
rd('梨花里',7.2,[(173,2),(178,104),(180,193),(188,315)],'extra')
rd('梨花里',7.2,[(11,194),(180,193),(237,193),(244,52),(243,4)],'extra')
lines=[LineString(r['p']) for r in roads]
asphalt=union(buff(l,r['w']/2) for l,r in zip(lines,roads))
side=union(buff(l,r['w']/2+2.8) for l,r in zip(lines,roads))
# Keep a continuous quay even at the narrow south-eastern corner.
land=union([island,side.buffer(.6)])
barrier=land.buffer(-.35).exterior
pond=Polygon([(-442,166),(-415,162),(-397,185),(-395,231),(-405,255),(-437,265),(-451,240),(-454,195)]).buffer(7,quad_segs=4).buffer(-6)
field=box(-381,-284,-341,-222)
mall=Polygon([(28,66),(70,28),(157,30),(162,180),(34,181)])
exclusion=union([mall.buffer(8),box(12,10,157,180),pond.buffer(3),field.buffer(3)])
main=union(lines[:4])
# compute details from road centre-line chainage
paint=[]; objs=[]; crossings=[]; junctions=[]
for i,(l,r) in enumerate(zip(lines,roads)):
 w=r['w']
 def at(d,off=0):
  d=max(0,min(l.length,d));p=l.interpolate(d);a=l.interpolate(max(0,d-.12));b=l.interpolate(min(l.length,d+.12));ang=math.atan2(b.y-a.y,b.x-a.x)
  return [round(p.x-off*math.sin(ang),2),round(p.y+off*math.cos(ang),2),round(ang,5)]
 cuts=[]
 for j,n in enumerate(lines):
  if i==j:continue
  for k in parts(l.intersection(n)):
   if k.geom_type=='Point':cuts.append((l.project(k),roads[j]['w']/2,j))
  for q in [n.coords[0],n.coords[-1]]:
   q=Point(*q)
   if l.distance(q)<2:cuts.append((l.project(q),roads[j]['w']/2,j))
 for d,s,j in sorted(cuts):
  if d>3 and d<l.length-3 and i<4 and j>=4 and not any(math.dist(a[:2],at(d)[:2])<15 for a in junctions):junctions.append(at(d)+[roads[j]['name'],w])
 if i<12:
  def clear(d,g):return all(abs(d-k)>s+g for k,s,_ in cuts)
  for a,b in zip([0]+[min(l.length,d+s+2) for d,s,_ in sorted(cuts)],[max(0,d-s-2) for d,s,_ in sorted(cuts)]+[l.length]):
   if b-a<1:continue
   p=substring(l,a,b)
   for frac in ([-.16,.16] if i<4 else [0]):
    paint.extend([[1,q] for q in lineout(p.offset_curve(frac))])
   for sign in [-1,1]:
    paint.extend([[0,q] for q in lineout(p.offset_curve(sign*(w/2-.38)))])
    if i<4:
     for d in np.arange(a+2,b-3,7.5): paint.append([0,[at(d,sign*w*.235)[:2],at(d+3,sign*w*.235)[:2]]])
  for d,s,j in sorted(cuts):
   if i<4 or (i<12 and j<4):
    for sign in (-1,1):
     u=d+sign*(s+3)
     if u>3 and u<l.length-3 and all(math.dist(at(u)[:2],a[:2])>5 for a in crossings):crossings.append(at(u)+[w,sign])
 for sign in [-1,1]:
  for q,d in enumerate(np.arange(7,l.length-4,11.2 if i<12 else 18)):
   if any(abs(d-k)<s+5 for k,s,_ in cuts):continue
   x,z,a=at(d,sign*(w/2+1.05))
   if not island.buffer(-.4).contains(Point(x,z)) or asphalt.distance(Point(x,z))<.55:continue
   typ='light' if (q+sign)%4==0 else 'tree'
   if i>=12 and typ=='tree' and rand()<.34:continue
   if i in [12+1,9] and typ=='tree':typ='bloom'
   if i in [4,5,6,7,8,9,10,11] and island.boundary.distance(Point(x,z))<9 and typ=='tree':typ='willow' if rand()<.52 else 'bloom'
   objs.append([typ,x,z,a,sign])
# Clip roads first to avoid passing through or hiding doorways.
openland=island.buffer(-.8).difference(union([side.buffer(1.0),exclusion]))
raw=[Polygon([gps(*pt) for pt in f['geometry']['coordinates'][0]]) for f in json.load(open('data/footprints.geojson'))['features']]
bld=[];polys=[]; total=0
def place(p,kind,h=0):
 if p.area<20:return False
 p=p.simplify(.42)
 if len(p.exterior.coords)>42:p=p.simplify(1.1)
 x,z=p.centroid.coords[0];a=p.area
 if not h:
  h=random.choice([2,2,3,3,4,5]) if a>130 else random.choice([1,2,2,3])
  if kind!='outer':
   if a>325:h=random.choice([4,5,5,6,6,7])
   if x>0 and z< -104 and a>440:h=random.choice([6,7,9,11])
   if x>280 and z>32 and a>400:h=random.choice([9,12,15,16])
   if -390<x<-320 and -305<z<-266:h=4
   if a>1600:h=4
   if a<80:h=random.choice([1,1,2])
   if 10<x<250 and z>0:h=3
  elif a>600:h=random.choice([5,6,7,9])
 bld.append([kind,ring(orient_polygons(p)),h,roof(x,z)]);polys.append(p);return True
for b in raw:
 if not island.contains(b.centroid): continue
 total+=1
 p=max(parts(b.intersection(openland)),key=lambda x:x.area,default=None)
 if p is None or p.area<21:continue
 if p.area/p.minimum_rotated_rectangle.area<.35 or p.buffer(-1.6).is_empty:continue
 place(p,'base')
true=len(bld)
# Infer missing repeated rows from the August true-colour composite. These are deliberately tagged.
blocks=[]
def rows(xs,zs,w,d,h,ang=0):
 for x in xs:
  for z in zs:
   b=translate(rotate(box(-w/2,-d/2,w/2,d/2),ang),x,z)
   if not openland.contains(b):continue
   if any(g.intersection(b).area>b.area*.45 for g in polys):continue
   blocks.append(b)
   place(b,'inferred',h)
rows([340,381],[-247,-193,-114,-56],28,15,23,-5)
rows([429],[-237,-194,-136,-88,-39],26,14,7,85)
rows([283,334,430],[55,94,136,175,211,260],42,13,6,-2)
rows([283,359,440],[277],39,15,16,-2)
rows([280],[80,160,230],37,18,22)
rows([61,116,169],[271],39,20,20,1)
rows([65,122,204],[226],38,14,4)
rows([-280,-210,-165],[196,231,268],38,13,6)
rows([-267,-205],[54],48,12,4)
rows([55,99],[-50,-81],38,16,4)
rows([-57],[-248,-271],48,12,5)
rows([-181,-226,-284],[-271,-249],32,10,3)
rows([-469,-427],[-272,-236],35,10,3)
rows([53,124,203,258],[-269],47,14,11)
clear=union(blocks).buffer(1)
newb=[];newp=[]
for n,(b,p) in enumerate(zip(bld,polys)):
 if b[0]=='base' and clear.intersects(p):
  p=max(parts(p.difference(clear)),key=lambda p:p.area,default=None)
  if not p or p.area<25 or p.buffer(-1.6).is_empty:continue
  b[1]=ring(orient_polygons(p))
 newb.append(b);newp.append(p)
bld=newb;polys=newp
print('inferred',len(blocks),'retained',sum(b[0]=='base' for b in bld))
built=union(polys)
# Road-facing shops fill gaps in the imagery, leaving alley access and plazas.
lots=[]
for i,(l,r) in enumerate(zip(lines,roads)):
 for sign in (-1,1):
  d=9
  while d<l.length-7:
   W=random.uniform(9,21) if i<12 else random.uniform(8,16);D=random.uniform(7,14)
   d+=W/2+.55;pt=l.interpolate(d);s=l.interpolate(d-3);t=l.interpolate(d+3);a=math.atan2(t.y-s.y,t.x-s.x)
   b=r['w']/2+4.7+rand()*2.8
   if r['kind']=='river':b+=2.8
   x=pt.x-sign*math.sin(a)*(b+D/2);z=pt.y+sign*math.cos(a)*(b+D/2)
   d+=W/2+(.6 if rand()>.12 else 6.8)
   lot=translate(rotate(box(-W/2,-D/2,W/2,D/2),a,origin=(0,0),use_radians=True),x,z)
   if not openland.contains(lot) or built.distance(lot)<1.4 or any(lot.distance(g)<.9 for g in lots[-65:]):continue
   if veg(x,z)>.42 or (r['kind']=='river' and rand()<.38):continue
   if i>=12 and rand()<.22:continue
   if any(g.intersects(lot) for g in lots[:-65]):continue
   lots.append(lot)
   place(lot,'fill',random.choice([3,3,4,5,6] if i<4 else [2,2,2,3,3,4]))
# Render only shore silhouettes beyond the river. No external streets or building models.
outercount=0
# open space trees
occ=union(polys+[exclusion,side]);prepare(occ)
for i in range(5200):
 x=random.uniform(-780,780);z=random.uniform(-710,710);pt=Point(x,z)
 if abs(x)<32 or abs(z)<19:continue
 if not island.contains(pt) and (lake.contains(pt) or lake.distance(pt)>20):continue
 if occ.intersects(pt) or occ.distance(pt)<2.4:continue
 if rand()>min(.96,.14+max(0,veg(x,z)-.14)*2.05):continue
 if not island.contains(pt) and -510<x<0 and z<-400 and rand()<.54:continue
 objs.append(['park',round(x,1),round(z,1),0,0])
print('area',island.area, 'length',sum(l.length for l in lines),'road count',len(lines),'footprints',total,'used',true,'simulated',len(lots),'outer',outercount,'all',len(bld),'decor',len(objs))
print('junctions',junctions)
# Ground-colour field uses vegetation and soil classes. 10 m observation grid.
from PIL import ImageFilter
v=np.array(ndvi[5::10,5::10],dtype='f4')
f=np.clip((v-.17)/.36,0,1)[:,:,None]
mat=np.uint8(np.array([186,179,163])*(1-f)+np.array([119,152,79])*f)
Image.fromarray(mat).save('src/ground.png')
heights=np.load('data/height.npy')
cnt=0
for b,p in zip(bld,polys):
 x,z=p.centroid.coords[0]
 if b[0] not in ['base','outer'] or abs(x)>=895 or abs(z)>=745:continue
 vals=[heights[int((j+750)//10),int((i+900)//10)] for i,j in [(x,z)]+list(p.exterior.coords[:-1]) if abs(i)<900 and abs(j)<750]
 vals=[float(a) for a in vals if np.isfinite(a) and 1<a<110]
 if vals:
  target=np.median(vals)/3.2
  b[2]=max(1,round((.68*target+.32*b[2]) if p.area>=120 else min(3,b[2]*.65+.35*target)))
  if b[0]=='base':cnt+=1
def off(x,z):
 return (-515<x<-95 and -655<z<-440 and -90<z-(-528-.33*(x+290))<32) or (-48<x<-5 and -730<z<-351)
bld=[b for b,g in zip(bld,polys) if not off(*g.centroid.coords[0])]
objs=[o for o in objs if not off(o[1],o[2])]
print('CNBH',cnt)
# simplify narrow bank cuts that could catch a wheel
land=land.simplify(.11)

j=dict(info={'origin':[116.34524,34.42676],'scale':[91920,-110930],'license':'Contains modified Copernicus Sentinel data 2026. Height estimates derived from Wanben Wu 2023, CNBH 10m (2020) CC BY 4.0, doi:10.5281/zenodo.7827315. ODbL 1.0, © OpenStreetMap contributors, Overture Maps Foundation. East Asian Buildings by Qian Shi et al., CC BY 4.0. Local transformed geometry, simulated connections, heights and details.'},river=ring(lake),islets=[ring(h) for h in islets],land=ring(land),island=ring(island),pond=ring(pond),mall=ring(orient_polygons(mall)),roads=roads,asphalt=shapeout(asphalt),sidewalk=shapeout(side.difference(asphalt)),lines=paint,cross=crossings,signs=junctions,bld=bld,decor=objs)
from reconcile import reconcile,northwest
j=northwest(reconcile(j,raw,heights))
json.dump(j,open('src/data.json','w'),ensure_ascii=False,separators=(',',':'))
