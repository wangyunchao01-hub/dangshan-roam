"""在水一方。人民东路和沿河路作控制线。米制坐标，东、南为正。
此处是约束拟合，沿用 central_plan 的百度路网估绘。编号为场景 ID。
不要把推定的门位、体量和实测值混用。
"""
import json, math
from pathlib import Path
import numpy as np
from shapely import Polygon, Point, LineString, box, union_all
# Model index: centre E, S, width, clockwise degrees; solve depth by original area.
# Retain visible gaps between independent frontages, notably at x245 on Renmin Rd.
north={
 73:(265,-88,12,0),75:(288,-89,28,-1),
 82:(216,-64,46,1),74:(281,-63,40,0),
 91:(215,-33,46,1),72:(282,-48,39,-1),
 537:(191,-14,17.6,1.4),538:(211,-13.6,19.6,1.4),539:(228,-13.2,9.5,1.4),
 540:(263,-13,24.6,0),541:(264,-32,21,0),542:(287,-12.8,18,0)
}
south={
 553:(329.5,26,7,0),36:(364.7,28.9,60,-1.3),67:(375,40.6,36,-2),
 71:(337,42,6,0),68:(349,42,7,0),66:(438,35,52,-1.6),
 55:(351,66.2,79,-1.1),57:(439,65,59,-1),
 37:(341.5,95,54,-1),56:(380.5,94.4,20,-1),58:(441,94.7,53,-1),
 38:(380.5,114.3,16,-1),54:(366.5,124.8,32,-1),59:(436,122,65,-1),
 53:(328,145,39,-1.2),44:(437,145,48,-1),
 60:(420,166.5,21,0),61:(451,161,31,0),39:(337,164,42,-1),40:(383,165,47,-1),
 62:(342,191,39,-1),41:(341,205.5,49,-1),42:(385.3,212,18,0),43:(384.7,245,18,0),
 52:(336,252,47,3),28:(457,200,29,-.5),29:(469,244,28,1),
 26:(361,289,39,.5),27:(447,290,40,.5)
}
spec={**north,**south}
reference=json.loads(Path('data/before/riverside-II.json').read_text())
court=box(396,208,425,262)
def fit(a,raster):
 rows={}
 for i,(x,z,w,deg) in spec.items():
  b=a['bld'][i];sid=f'C{i}'
  previous=reference['blocks'][sid]
  assert previous[4]==b[4] and previous[2]==b[2]
  orig=Polygon(b[1]);old=Polygon(previous[1])
  h=orig.area/w
  t=math.radians(deg);c,s=math.cos(t),math.sin(t)
  def at(u,v):return [round(x+u*c-v*s,5),round(z+v*c+u*s,5)]
  b[1]=[at(u*w/2,v*h/2)for u,v in [(-1,-1),(1,-1),(1,1),(-1,1)]]
  shape=Polygon(b[1]);assert abs(shape.area-orig.area)<.001 and shape.distance(court)>.38,sid
  b[6]=[x,z,w,round(h,5),round(t,7)] if b[5] in ('ridge','tower') else [x,z,min(1,round(h/5,2))]
  samples=[]
  for j in range(int((z+1995-h)/10),int((z+1995+h)/10)+2):
   for k in range(int((x+2995-w)/10),int((x+2995+w)/10)+2):
    if shape.covers(Point(k*10-2995,j*10-1995)) and np.isfinite(raster[j,k]):samples.append(float(raster[j,k]))
  H=b[2]*3.08+1.1
  median=round(float(np.median(samples)),1) if samples else None
  front=2 if i in (537,538,539,540,542) else 0 if i in [36,66,553] else -1
  rows[sid]=dict(zone='北区' if i in north else '南区',width=w,depth=round(h,2),shift=round(old.centroid.distance(shape.centroid),2),
   source={'fill':'补绘','base':'轮廓提取','review':'旧版校绘'}[b[0]],original=round(orig.area,3),angle=deg,count=len(samples),median=median,
   entry=2 if i in (67,54,59,55,57,37,56,58,40,41,28,29,82,91,75,541,52) else 0,
   check='样本不足' if len(samples)<3 else '层数待核' if abs(H-median)>5 else '估算',front=front)
 return rows
def report(a,rows,gap,full,table,active):
 out=[];delta=[];details=[]
 for sid,item in rows.items():
  i=int(sid[1:]);b=a['bld'][i];p=Polygon(b[1])
  # Bound eaves, shop shades, stairs and balconies even at the corners.
  guard=p.buffer(1.22,join_style='mitre')
  assert guard.distance(full)>.04,(sid,guard.distance(full))
  item['reserve']=round(guard.distance(full),2)
  item['doors']=[]
  if item['front']==-1 and item['width']>=15:
   edge=item['entry'];q=LineString(b[1][edge:edge+2]);units=max(1,math.floor(q.length/22+.5))
   for j in range(units):
    pos=q.interpolate((j+.5)/units,normalized=True)
    item['doors'].append([round(pos.x,3),round(pos.y,3)])
  for edge in (0,2):
   if item['width']<15 or item['front']>=0:continue
   a0,a1=b[1][edge:edge+2];t=math.radians(item['angle']+edge*90)
   off=1.22 if edge==item['entry'] else .63
   face=Polygon([a0,a1,*[(u+off*math.sin(t),v-off*math.cos(t)) for u,v in (a1,a0)]])
   assert not any(face.intersects(Polygon(c[1])) for j,c in enumerate(a['bld']) if j!=i)
   assert all(not face.intersects(other) for other in details),sid
   details.append(face)
  f=b[2];H=f*3.08+1.1
  out.append([sid,item['zone'],item['source'],item['shift'],item['width'],item['depth'],item['angle'],item['original'],round(p.area,3),f,round(H,2),round(p.area*H,1),item['count'],item['median'],item['check'],gap[sid],item['reserve'],len(item['doors'])])
 for name,l,path in reference['missing']:
  left=LineString(path).difference(active.buffer(.03)).length
  delta.append([name,l,round(left,2),path])
 assert max(d[2] for d in delta)<.1
 table('在水一方楼体复核',['模型号','位置','轮廓来源','相对二期中心移动m','面宽m','进深m','偏角°','调整前㎡','调整后㎡','沿用层数','主体高度m','估算体积m³','栅格有效样本','栅格中位高度m','高度提示','距车道m','四周预留1.22m后净距m','推定单元口数'],out)
 table('在水一方道路复核',['位置','二期待核m','三期仍缺m','二期待核线段'],delta)
 print('在水一方',len(rows),'恢复',len(delta),round(sum(t[1] for t in delta),1),'m',min((r[-3],r[0])for r in out),'净距保守值',min(r[-2]for r in out))

# Local courtyard landscaping. Keep generated access paving in the same
# planar partition as carriageways. Do not reuse the old terrain's road mask.
def courts(a,rows,surface,foot):
 from shapely.ops import nearest_points
 lots=union_all([box(183,-106,305,-9),box(313,22,475,157),box(314,157,485,307)])
 local=surface.intersection(lots.buffer(16))
 houses=foot.intersection(lots.buffer(16))
 links=[]
 for sid,meta in rows.items():
  if meta['front']>=0 or meta['width']<15:continue
  i=int(sid[1:]);edge=meta['entry']
  face=LineString(a['bld'][i][1][edge:edge+2])
  n=max(1,math.floor(face.length/22+.5))
  angle=math.radians(meta['angle']+90*edge)
  for j in range(n):
   x,z=face.interpolate((j+.5)/n,normalized=True).coords[0]
   u=x+math.sin(angle)*.42;v=z-math.cos(angle)*.42
   ray=LineString([(u,v),(u+math.sin(angle)*22,v-math.cos(angle)*22)])
   pieces=ray.intersection(local)
   if pieces.is_empty:continue
   target=nearest_points(Point(u,v),pieces)[1]
   walkway=LineString([(x,z),target]).buffer(1.05,cap_style='flat')
   if walkway.intersection(houses).area>.002 or walkway.intersects(court):continue
   links.append(walkway)
 print('楼前接步道',len(links))
 return lots,union_all(links)
def plantings(lots,foot,paved,other,grid):
 import random
 from shapely import prepare
 rng=random.Random(481)
 # Skip the hard court, all through roads, turn radii and building edges.
 garden=lots.difference(union_all([foot.intersection(lots.buffer(5)).buffer(1.72,quad_segs=3),paved.intersection(lots.buffer(5)).buffer(.38),court,other]))
 garden=grid(garden.buffer(-1,quad_segs=3).buffer(1,quad_segs=3).simplify(.12)).difference(paved)
 valid=garden.buffer(-.87).difference(foot.intersection(lots.buffer(7)).buffer(3.25))
 prepare(valid)
 trees=[]
 for j in range(1800):
  x,z=(rng.uniform(184,305),rng.uniform(-107,-10)) if j%5==0 else (rng.uniform(316,483),rng.uniform(23,307))
  x,z=round(x,2),round(z,2)
  if not valid.contains(Point(x,z)) or any(math.hypot(x-u,z-v)<10.8 for _,u,v,_,_ in trees):continue
  trees.append(['bloom' if len(trees)%6==3 else 'tree',x,z,0,1])
 print('院落树木',len(trees))
 return garden,trees
