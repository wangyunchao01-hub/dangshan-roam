"""Bake a single boat circuit in projected metres. Run from the project root
with Shapely 2 and numpy when the shoreline or any boardwalk changes."""
import heapq,json,math
from pathlib import Path
from shapely.geometry import Polygon, Point, LineString
from shapely.ops import unary_union
from shapely import contains_xy
import numpy as np
city,park=[json.load(open('src/'+n+'.json')) for n in ('data','parks')]
# Remove the four capped road ends from the inner embankment.
land=[city['land'][i] for i in [0,1,*range(11,19),*range(28,34),*range(43,51),*range(60,70)]]
water=Polygon(city['river']).difference(unary_union([Polygon(land),*[Polygon(p) for p in city['islets']],*[Polygon(p[0],p[1:]) for p in park['deck']]]))
bridges=[['北关桥',-24.26,-326,-3,-57,9.3,11.3,21],['东关桥',496,8.78,67,2,10.5,8.4,18],
         ['南关桥',14,344,0,65,9.3,14.5,23],['西关桥',-532,0,-50,0,10.5,8.4,20]]
grid=np.arange(-920,921,2)
cost=np.full((921,921),np.inf)
for d,c in [(4.65,2.4),(6,1.48),(8,1.15),(12,1.025),(17,1)]:
 cost[contains_xy(water.buffer(-d),grid[:,None],grid[None,:])]=c
lane=water.buffer(-4.45)
def path(start,stop):
 def idx(p):return tuple(round(t/2)+460 for t in p)
 src,dst=idx(start),idx(stop)
 seen=set()
 dist={src:0}
 prev={}
 heap=[(0,src)]
 while heap:
  _,p=heapq.heappop(heap)
  if p==dst:break
  if p in seen:continue
  seen.add(p)
  for u in [-1,0,1]:
   for v in [-1,0,1]:
    q=(p[0]+u,p[1]+v)
    cand=dist[p]+math.hypot(u,v)*cost[q]
    if cand<dist.get(q,np.inf):
     prev[q]=p
     dist[q]=cand
     heapq.heappush(heap,(cand+math.dist(q,dst),q))
 else:raise ValueError((start,stop))
 trace=[]
 while p!=src:
  trace.append(tuple((i-460)*2 for i in p));p=prev[p]
 result=list(LineString([start,*trace[::-1][1:],stop]).simplify(2.7).coords)
 return result
gates=[]
for name,x,z,dx,dz,_,span,_ in bridges:
 d=math.hypot(dx,dz)
 gates.append([(x-dz*i/d,z+dx*i/d) for i in (-20,0,20)])
course=[]
for i,(a,b,c) in enumerate(gates):
 leg=path(c,gates[(i+1)%4][0])
 course.extend([a,b,*leg[:-1]])
for _ in range(3):
 course=[(x*(1-t)+u*t,z*(1-t)+v*t) for (x,z),(u,v) in zip(course,course[1:]+course[:1]) for t in [.19,.81]]
track=LineString(course+[course[0]])
print('length',track.length,'clearance',track.distance(water.boundary))
assert track.is_simple and track.within(water) and track.distance(water.boundary)>2.35
course=[[round(x,3),round(z,3)] for x,z in course]
Path('src/river-course.json').write_text(json.dumps(dict(land=land,bridges=bridges,course=course),ensure_ascii=False,separators=(',',':')))
