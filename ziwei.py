"""紫薇公馆片区 · 在保留整栋体量的约束下调整估绘内路。"""
import json,math
from pathlib import Path
import numpy as np
from shapely import Polygon,LineString,Point,union_all,box
from shapely.affinity import translate

history=json.loads(Path('data/before/ziwei-III.json').read_text())
original={k:Polygon(b[0]) for k,b in history['blocks'].items()}
shifts={1447:(7,-.1),1448:(-18.5,19.7),348:(9.4,2.5),1464:(5,13)}
reshaped={1455:(-168.5,-875.38,43,1.5),1465:(-277,-722.45,62,-13.5),1466:(-179,-739.65,61,-6.1)}
changed={'D'+str(i) for i in shifts.keys()|reshaped.keys()}

def fit(d,routes):
 for sid in sorted(changed):
  i=int(sid[1:]);g=original[sid]
  assert d['bld'][i][1:]==history['blocks'][sid][1:]
  if i in shifts:
   points=list(translate(g,*shifts[i]).exterior.coords)[:-1]
  else:
   x,z,w,theta=reshaped[i]
   a=math.radians(theta);h=g.area/w
   points=[(x+u*math.cos(a)-v*math.sin(a),z+u*math.sin(a)+v*math.cos(a))
           for u,v in [(-w/2,-h/2),(w/2,-h/2),(w/2,h/2),(-w/2,h/2)]]
  d['bld'][i][0]=[[round(x,6),round(z,6)] for x,z in points]

 # Keep the three original crossing alignments for the exclusion report.
 r=[q for q in routes if q['name'].startswith('紫薇')]
 assert len(r)==22 and r[5]['p'][13:15]==[[-88.964,-739.489],[-222.973,-725.225]]
 mid=[-223.6,-744.6];tip=[-96,-738.74]
 r[1]['p'][-2]=mid
 r[5]['p'].insert(14,tip)
 r[7]['p'][1:2]=[[-146,-864.22],[-169.67,-863.32]]
 r[14]['p'][1:1]=[[-471,-733.2],[-493,-746.5]]
 r[15]['p'][-1]=[-377.252,-752.6]
 r[20]['p']=[mid,[-301.802,-726.6]]
 r[21]['p']=[mid,[-145,-752.9],[-116.2,-753.7],[-107.2,-751.6],[-99,-742.6],tip]
 south=[]
 for i,name in [(5,'东'),(11,'西')]:
  l=LineString(r[i]['p'][::-1]);p=l.interpolate(14);q=l.interpolate(15)
  south.append(('紫薇公馆片区·利民河南岸'+name+'段（宴嬉路）',p.x,p.y,q.x-p.x,q.y-p.y,'接路'))
 return south

def courts(refs,idx,surface,foot,water,raster):
 # Match the visible unit bays to the nearest unobstructed pavement.
 extent=box(-695,-1020,30,-580)
 roads=surface.intersection(extent);barrier=foot.union(water).intersection(extent)
 fits={};links=[]
 for sid,old in original.items():
  _,_,b,_=refs[idx.index(sid)]
  pts=b[0];g=Polygon(pts);shift=g.centroid.distance(old.centroid)
  assert abs(old.area-g.area)<.001 and b[1:]==history['blocks'][sid][1:],sid
  assert sid in changed or g.equals_exact(old,.0001),sid
  assert g.exterior.is_ccw and g.distance(water)>0,sid
  start=max(range(4),key=lambda i:pts[(i+1)%4][0]-pts[i][0])
  p=pts[start:]+pts[:start];w=math.dist(*p[:2])
  def side(i):
   (x,z),(u,v)=p[i:i+2];d=math.hypot(u-x,v-z);dx,dz=(u-x)/d,(v-z)/d
   units=max(1,math.floor(d/22+.5));doors=[];paths=[];walks=[];total=0
   for j in range(units):
    t=(j+.5)*d/units;X=x+t*dx;Z=z+t*dz
    doors.append([round(X,3),round(Z,3)])
    ray=LineString([(X,Z),(X+dz*30,Z-dx*30)])
    hit=ray.intersection(roads)
    # Approach the two cul-de-sacs with a short landing and an angled path.
    if hit.is_empty:
     turn={('D1456',0):(-549.174,-800.676),('D1462',2):(-493.994,-665.541)}.get((sid,i))
     if turn:
      link=LineString([ray.interpolate(.085),ray.interpolate(3.2),turn])
      strip=link.buffer(1.05,cap_style='flat')
      if not strip.intersects(barrier):
       paths.append(strip);total+=link.length
       walks.append([ray.interpolate(.94).coords[0],ray.interpolate(3.2).coords[0],turn])
     continue
    length=Point(X,Z).distance(hit)
    strip=LineString([ray.interpolate(.085),ray.interpolate(length)]).buffer(1.05,cap_style='flat')
    if not strip.intersects(barrier):
     paths.append(strip);total+=length
     walks.append([ray.interpolate(.94).coords[0],ray.interpolate(length).coords[0]])
   return (-len(paths),total,i,doors,paths,walks)
  _,_,entry,doors,paths,walks=min(side(0),side(2))
  links.extend(paths)
  x,z,X,Z=g.bounds
  samples=[float(raster[v,j]) for v in range(round((z+1995)/10),round((Z+1995)/10)+1)
    for j in range(round((x+2995)/10),round((X+2995)/10)+1)
    if g.contains(Point(j*10-2995,v*10-1995)) and np.isfinite(raster[v,j])]
  reserve=g.distance(roads)-1.22
  assert reserve>0,(sid,reserve)
  fits[sid]=dict(zone='紫薇',start=start,entry=entry,front=-1,width=round(w,2),depth=round(g.area/w,2),
    shift=round(shift,2),source='轮廓参考后平移' if sid=='D348' else '估绘楼块',count=len(samples),
    median=round(float(np.median(samples)),1) if samples else None,doors=doors,paths=len(paths),walks=walks,
    reserve=round(reserve,2),check='推定单元口 '+str(len(doors))+' 处')
 return fits,union_all(links)

def report(fits,idx,blocks,gap,table,routes,excluded,water):
 rows=[]
 for sid,v in fits.items():
  g=blocks[idx.index(sid)];f=history['blocks'][sid][1];h=3.08*f+1.1
  assert all(not g.intersects(b) for i,b in enumerate(blocks) if idx[i]!=sid and g.distance(b)<1),sid
  rows.append([sid,v['source'],'等面积调形' if int(sid[1:]) in reshaped else '平移' if sid in changed else '原位',
    v['shift'],v['width'],v['depth'],round(g.area,2),f,round(h,2),round(g.area*h,1),v['count'],v['median'],
    gap[sid],v['reserve'],len(v['doors']),v['paths']])
 table('紫薇公馆楼体复核',['模型编号','平面依据','处置','中心位移m','长m','宽m','底面积㎡','原模型层数','模型高m','主体估算m³','CNBH样本数','栅格中位高m','主体距车道m','预留1.22m后余m','推定单元口','直连步道'],rows)
 roads=[r for r in routes if r['name'].startswith('紫薇')]
 pending=[r for r in excluded if r[0].startswith('紫薇')]
 assert len(pending)==3 and all(LineString(p).intersects(water) for _,_,p in pending),pending
 assert all(LineString(r['p']).distance(water)>r['w']/2 for r in roads)
 delta=sum(LineString(r['p']).length for r in roads)-2765.83479095873
 print('紫薇',len(rows),'净增',round(delta,1),'m, 待核',[r[1]for r in pending],
       'min gap',min(gap[i] for i in fits),'doors',sum(len(v['doors']) for v in fits.values()),'links',sum(v['paths'] for v in fits.values()))


 status=['中入口接通','跨河待核','西入口接通','北侧横路接通','跨河待核','微调横路接通','楼侧接通','南岸接通，跨河待核','沿岸调整接通','沿岸调整接通','支路接通','支路接通','沿岸调整接通','沿岸调整接通']
 table('紫薇公馆道路复核',['原段序号','上轮暂缓长度m','本轮处理','原段起点东向m','原段起点南向m','原段终点东向m','原段终点南向m','本轮仍待核m'],
    [[i,length,status[i-1],*[round(x,2) for x in (*p[0],*p[-1])],
      min(pending,key=lambda q:LineString(p).distance(LineString(q[2])))[1] if '待核' in status[i-1] else 0]
     for i,(_,length,p) in enumerate(history['missing'],1)])

# Limit extra planted areas to the spaces between the rows, off public streets.
courtyard=Polygon([(-631,-861),(-485,-918),(-390,-935),(-251,-935),(-59,-893),
                    (-42,-852),(-83,-732),(-262,-698),(-328,-718),(-371,-676),
                    (-421,-644),(-505,-662),(-585,-731)])
def planting(yard,foot,water,d,p):
 import random
 from shapely import prepare
 local=courtyard.buffer(10)
 valid=yard.intersection(courtyard).buffer(-1.25).difference(
    foot.intersection(local).buffer(3.65)).difference(water.intersection(local).buffer(3))
 prepare(valid)
 rng=random.Random(927)
 pts=[(x,z) for x,z,*_ in d['trees']]+[(x,z) for _,x,z,*_ in p['trees']]
 pts=[(x,z) for x,z in pts if -660<x<0 and -960<z<-620]
 result=[]
 for j in range(2900):
  x,z=round(rng.uniform(-628,-45),2),round(rng.uniform(-935,-649),2)
  if valid.contains(Point(x,z)) and all((x-u)**2+(z-v)**2>13**2 for u,v in pts):
   pts.append((x,z));result.append(['bloom' if j%7==0 else 'tree',x,z,0,1])
 print('紫薇庭院树',len(result))
 return result

def finish_bank(g):
 # A cut beyond a T-junction leaves a 1–4 m asphalt stub in front of the rail.
 pts=list(g.coords)
 if len(pts)>2 and pts[1] in [(-451.201,-730.856),(-96.,-738.74),(-223.6,-744.6)] and math.dist(*pts[:2])<4:
  return LineString(pts[1:])
 return g
