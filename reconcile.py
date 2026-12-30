"""Compare the draft with source geometry, then apply the hand-reviewed block plan.
All model coordinates are approximate local metres. Retain original IDs across edits."""
import math
from collections import Counter
import numpy as np
from shapely import (Polygon,Point,LineString,box,union_all,maximum_inscribed_circle,
                     orient_polygons,get_parts)
from shapely.affinity import rotate
from shapely.ops import substring

def ring(p):
 return [[round(x,2),round(z,2)] for x,z in list(orient_polygons(p).exterior.coords)[:-1]]
def rect(x,z,w,d,deg=0):
 return rotate(box(x-w/2,z-d/2,x+w/2,z+d/2),deg)
def parts(p):
 return [g for g in get_parts(p) if g.geom_type=='Polygon' and g.area>.25]
def rings(p):
 return [[ring(g)]+[[[round(x,2),round(z,2)] for x,z in h.coords[:-1]] for h in g.interiors] for g in parts(p)]
def nearest_source(p,raw):
 return max((q for q in raw if q.intersects(p)),key=lambda q:q.intersection(p).area,default=p)

def reconcile(d,raw,heights):
 assert len(d['bld'])==740 and d['bld'][509][0]=='inferred','Recheck source IDs after changing the draft'
 roads=d['roads']
 # Keep passages on the perimeter of their respective blocks. Move related props with them.
 changes={12:[[170,1.97],[167,-108]],22:[[201,2.74],[206,109],[208,193],[210,315.6]]}
 for index,pts in changes.items():
  r=roads[index];old=LineString(r['p']);new=LineString(pts)
  for item in d['decor']:
   kind,x,z,a,s=item
   if kind!='park' and old.distance(Point(x,z))<6 and abs(math.sin(a-1.56))<.09:
    pos=old.project(Point(x,z),normalized=True)
    src=old.interpolate(pos,normalized=True);dst=new.interpolate(pos,normalized=True)
    item[1]+=round(dst.x-src.x,2);item[2]+=round(dst.y-src.y,2)
  for item in d['signs']:
   if abs(item[0]-r['p'][0][0])<.3 and abs(item[1]-r['p'][0][1])<1:
    item[:2]=pts[0][:]
  r['p']=pts
 # Street crosses at the old branch locations are redrawn at the new intersections.
 for item in d['cross']:
  x,z,angle,w,sgn=item
  if abs(z)<8 and w==21 and (abs(x-131)<10 or abs(x-173)<10):
   item[0]=round(x+(39 if x<150 else 28),2);item[1]=round(1+(item[0]-131)*4.5/181,2)
  if abs(x-131)<4 and 8<z*-1<20:item[0]+=39
  if abs(x-173)<4 and 8<z<20:item[0]+=28
 # Re-cut markings on 人民东路 so an old road gap cannot survive a relocated intersection.
 east=LineString(roads[1]['p'])
 d['lines']=[a for a in d['lines'] if not(18<a[1][0][0]<460 and abs(a[1][0][1])<22 and abs(a[1][-1][1]-a[1][0][1])<11 and min(a[1][0][0],a[1][-1][0])>0)]
 d['lines']=[a for a in d['lines'] if not(0<a[1][0][0]<18 and a[1][-1][0]>30 and abs(a[1][0][1])<14)]
 def mark(t,line):
  d['lines'].append([t,[[round(x,2),round(z,2)] for x,z in line.coords]])
 for lo,hi in [(12,164),(176,195),(207,237),(249,306),(318,470)]:
  p=substring(east,lo,hi)
  for k in [-1,1]:
   mark(1,p.offset_curve(.16*k));mark(0,p.offset_curve(10.12*k))
   for start in np.arange(2,hi-lo-3,7.5):mark(0,substring(p,start,start+3).offset_curve(k*4.935))
 asphalt,side=[union_all([LineString(r['p']).buffer(r['w']/2+extra,quad_segs=4) for r in roads]) for extra in [0,2.8]]
 d['asphalt']=rings(asphalt);d['sidewalk']=rings(side.difference(asphalt))
 land=Polygon(d['island'])
 pond=Polygon(d['pond'])
 campus=union_all([box(-381,-279,-347,-218),box(-347,-275,-330,-218)])
 keepout=union_all([side.buffer(.75),pond.buffer(1),campus.buffer(.35),Polygon(d['mall']).buffer(3.6)])
 allowed=land.buffer(-1).difference(keepout)
 entries={}
 def put(uid,kind,p,h,c,style='',params=None):
  if uid in entries:raise ValueError(uid)
  p=Polygon(ring(p)); assert p.is_valid and not p.interiors and p.area>12,uid
  entries[uid]=[kind,p,h,c,style,params]
 def block(uid,x,z,w,depth,h,style='ridge',c='grey',angle=0):
  put(uid,'review',rect(x,z,w,depth,angle),h,c,style,[x,z,w,depth,round(math.radians(angle),6)])
 # Specific identifications from the user's site update and recent local aerial views.
 put('juran','landmark',Polygon([(17,-85),(155,-88),(157,-24),(39,-23),(15,-43)]),4,'light','juran')
 put('hanting','landmark',box(87,266,198,299),2,'light','hanting')
 d['towers']=[[114,286,39,18,66.3],[176,286,37,18,66.3]]
 # Courtyards and individual sloping roofs around the mall. No narrow simulated shops at tower bases.
 for i,(x,z,w,b,h,angle) in enumerate([
 (181,44,24,43,3,-1),(184,100,23,53,3,-1),(185,156,23,46,3,-1),
 (223,51,20,53,3,-1),(223.6,108,16,48,3,-1),(222.4,159,13.5,41,3,-1),
 (226,229,18,47,3,-2),(229,283,20,37,3,-2),
 (55,216,46,25,3,1),(106,214,51,23,3,1),(156,215,40,21,3,1),
 (59,269,37,54,3,1),(115,250,58,17,2,0),(170,247,35,21,2,22)]):
  block('lihua'+str(i),x,z,w,b,h,'lihua','grey',angle)
 # The aerial view is oblique. Towers are centred at street level, not on the displaced roofs.
 for i,(x,z,w,b,n) in enumerate([
 (203,-274,45,16,23),(268,-274,43,16,23),(332,-273,43,16,23),
 (345,-210,42,16,23),(346,-143,42,16,23),
 (289,55,37,16,22),(289,115,37,16,22),(290,174,37,16,22),(292,233,37,16,22),
 (301,289,40,15,17),(361,289,39,15,17),(447,290,40,15,17),
 (450,197,29,14,16),(451,254,29,14,16)]):
  block('east'+str(i),x,z,w,b,n,'tower','light',-1.4 if i<5 else .6)
 for i,(x,z,w,b,n,ang) in enumerate([
 (432,-223,78,15,6,86),(438,-139,45,15,6,86),(439,-76,65,16,6,86),
 (401,-117,53,14,6,86),(387,-211,32,11,6,86),(377,-273,26,11,5,0),
 (360,32,62,12,6,1),(345,99,55,12,6,0),(381,103,14,10,5,0),
 (337,164,42,12,6,-2),(385,179,50,12,6,-1),
 (341,210,49,12,6,0),(381,212,23,12,6,0),
 (380,246,21,13,6,1),(436,143,48,13,6,-1)]):
  block('row'+str(i),x,z,w,b,n,'ridge','rust' if i%3!=0 else 'grey',ang)
 # North-west school building. The original track exclusion had left a sliver instead of a wing.
 block(407,-362,-288.1,41,11.1,4,'school','light',1)
 # North end of 芒砀北路. Separate the parallel pale-roofed blocks instead of carving one into another.
 block(449,-70,-282,72,10.6,5,'north','light',1.5)
 block(450,-69,-263,66,12,5,'ridge','light',1.3)
 block(525,-70,-244,69,9.3,5,'ridge','light',.6)
 # Lower blocks west of the NE high-rise group. Old 11-storey placeholders had no corresponding towers.
 for i,(x,z,w,b,deg) in enumerate([(34,-253,38,11,-2),(87,-258,42,11,-1),(141,-262,44,11,1)]):
  block('north'+str(i),x,z,w,b,3,'ridge','rust',deg)
 static=union_all([v[1] for v in entries.values()])
 # Never let a simulated frontage override a known block or an open plaza.
 skip=set(range(42,58))|set(range(480,512))|set(range(521,527))|set(range(537,541))|{407,449,450,476,1,48,49}
 skip|={i for i,(k,q,h,c) in enumerate(d['bld']) if
  (lambda x,z:(16<x<248 and 14<z<310) or (0<x<167 and -99<z<0) or
  (k=='fill' and x>256 and (z>277 or z<-95)) or
  (k=='fill' and x>249 and z>38 and z<277) or
  (k=='fill' and -95<x<-28 and z< -231))(*Polygon(q).centroid.coords[0])}
 clean=allowed.difference(static.buffer(.85,join_style=2))
 # Keep the original, non-mutated source geometry when replacing a spurious notch is possible.
 keep_ids=[608,100,556,363]
 for i,(kind,q,h,c) in enumerate(d['bld']):
  if i in skip:continue
  p=Polygon(q)
  if kind=='base' and len(q)>10 and i not in keep_ids:
   p=nearest_source(p,raw)
  if i not in keep_ids:
   g=p.intersection(clean)
   candidates=parts(g)
   if not candidates:continue
   p=max(candidates,key=lambda q:q.area)
   if len(p.exterior.coords)>7:
    shrink=p.buffer(-.67,join_style=2).buffer(.67,join_style=2).intersection(p)
    if not parts(shrink):continue
    p=max(parts(shrink),key=lambda q:q.area).simplify(.19)
   if p.area<22 or p.buffer(-1.48).is_empty or p.interiors:continue
  if i==465:h=3
  if kind=='fill' and i not in keep_ids:h=min(h,3 if p.area<165 else 4)
  if i==363:style='market'
  else:style=''
  put(i,kind,p,h,c,style)
 # Priority order: reviewed landmark blocks, retained source footprints, estimates, infill.
 # An inferred block conflicting with any kept source outline cannot cut the source again.
 out=[];occupied=[];counts=Counter()
 for uid,(k,p,h,c,style,meta) in entries.items():
  if k in ('review','landmark') and not allowed.covers(p):
   print('outside',uid,p.difference(allowed).area)
  conflicts=[i for i,u in enumerate(occupied) if p.intersection(u).area>.01] if occupied and k not in ('fill','inferred') else []
  if conflicts:raise ValueError(('overlap',uid,[(out[k][4],round(p.intersection(occupied[k]).area,1)) for k in conflicts]))
  if k in ('inferred','fill') and any(p.intersects(u) for u in occupied):continue
  if k=='base':
   # Sample the interiors of the ten-metre raster cells. Corner samples can belong to the next street.
   samples=[]
   X,Z,U,V=p.bounds
   for x in range(5+math.floor((X-5)/10)*10,int(U+10),10):
    for z in range(5+math.floor((Z-5)/10)*10,int(V+10),10):
     value=heights[(z+750)//10,(x+900)//10]
     a=box(x-5,z-5,x+5,z+5).intersection(p).area
     if a>8 and 2<value<105:samples.append((float(value),a))
   if samples and sum(t[1] for t in samples)>p.area*.29 and uid not in [363,465,100,54]:
    med=sum(t[1] for t in samples)/2
    for v,a in sorted(samples):
     med-=a
     if med<=0:break
    h=max(1,round((.82 if p.area>=120 else .62)*(v/3.15)+( .18 if p.area>=120 else .38)*h))
    if p.area<100:h=min(3,h)
    counts['raster']+=1
  if not style and 1<=h<=7 and p.area>52 and (c in ['blue','rust'] or (h<=3 and k=='base')):
   rec=p.minimum_rotated_rectangle
   if p.area>.93*rec.area and p.buffer(.58).covers(rec) and c!='light' and uid not in [608,100,556]:
    q=list(rec.exterior.coords)
    u,v=max(zip(q,q[1:]),key=lambda pair:math.dist(*pair));w=math.dist(u,v);b=rec.area/w
    if b>=4 and w>1.22*b:
     a=math.atan2(v[1]-u[1],v[0]-u[0])
     meta=[round(rec.centroid.x,2),round(rec.centroid.y,2),round(w,2),round(b,2),round(a,6)]
     style='ridge'
  # Place the complete rooftop equipment inside a guaranteed inscribed disk, not the bounding-box centre.
  if not style:
   disk=maximum_inscribed_circle(p,tolerance=.08)
   x,z=disk.coords[0];r=disk.length
   if r>2.2 and h>=3 and p.area>=113:
    style='flat';meta=[round(x,3),round(z,3),min(1,round((r-.42)/2.52,3))]
  out.append([k,ring(p),int(h),c,uid,style,meta]);occupied.append(p);counts[k]+=1
 d['bld']=out
 treeAvoid=union_all(occupied+[campus,Polygon(d['mall'])]).buffer(.72)
 d['decor']=[o for o in d['decor'] if not treeAvoid.contains(Point(*o[1:3])) and not (o[0]=='park' and (side.distance(Point(*o[1:3]))<1.0 or (9<o[1]<245 and -100<o[2]<309)))]
 d['info']['review']='2026-12-23'
 d['info']['fields']=['source','outline','storeys','roof tone','stable id','model','parameters']
 d['info']['counts']=dict(counts)
 print('reviewed',len(out),counts,Counter(row[5] for row in out))
 return d

def northwest(d):
 """Use one six-storey store with a rounded corner for the four generic parcels."""
 if any(b[4]=='hao' for b in d['bld']):return d
 from math import sin,cos,pi
 old={107,108,110,111}
 curve=[[-72,-43.8],[-15,-43.8]]+[[round(-26+11*cos(j*pi/24),3),round(-26+11*sin(j*pi/24),3)]for j in range(13)]+[[-72,-15]]
 entries=d['bld']
 d['bld']=[b for b in entries if b[4]not in old]+[['landmark',curve,6,'light','hao','hao',None]]
 assert len(d['bld'])==len(entries)-3
 d['decor']=[a for a in d['decor'] if Polygon(curve).distance(Point(a[1:3]))>.75]
 d['info']['counts'].update(Counter(row[0]for row in d['bld']))
 d['info']['review']='2026-12-24'
 return d
