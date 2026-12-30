from pathlib import Path
from shapely import Polygon,Point,LineString,union_all,get_parts,orient_polygons,set_precision,STRtree
import json,math,csv
import south_plan,north_plan,east_plan,central_plan
from shapely.prepared import prep
root=Path('src'); base=Path('data/before')
read=lambda n:json.loads((base/(n+'.json')).read_text())
a,d,p=map(read,['data','district','parks'])
central_plan.adjust(a,d)
for m in [south_plan,central_plan]:
 for i,pts in m.edits.items():
  (d if m is south_plan else a)['roads'][i]['p']=pts
routes=[]
for m in [south_plan,north_plan,east_plan,central_plan]:
 for name,w,pts in m.roads:
  clean=[list(pt) for j,pt in enumerate(pts) if j==0 or math.dist(pt,pts[j-1])>.01]
  if len(clean)>1:routes.append(dict(name=name,w=w,p=clean,kind='estate',source='百度标准图目视估绘'))
import pilot
pilotTags,replaced=pilot.blocks(d)
# Shop 559. The diagonal's outward normal is (+1,-1), not tied to the local street bearing.
gold=next(b for b in a['bld'] if b[4]==559)
A,O,D,E=gold[1]
def frontage(P):
 t=(-37.15-(O[0]-O[1]))/((P[0]-O[0])-(P[1]-O[1]))
 x=round(O[0]+t*(P[0]-O[0]),3)
 return [x,round(x+37.15,3)]
B,C=frontage(A),frontage(D)
# User correction: both wings are mirror images. Estimate the common length from the frontal view.
wing=6.4
axis=round((sum(B)+sum(C))/2,3)
D=[round(C[0]-.107,3),round(C[1]+math.sqrt(wing**2-.107**2),3)]
F=[round(axis-D[1],3),round(axis-D[0],3)]
E=[E[0],round(D[1]-.35,3)]
gold[1]=[F,B,C,D,E,A]
assert abs(math.dist(F,B)-math.dist(C,D))<1e-6
gold[5]='gold'
# Existing hotel upper mass, set back from the two-storey shop. Keep inside C535.
gold[6]=[[-33.55,19.15],[-18.42,19.15],[-18.42,29.4],[-33.55,29.4]]
assert Polygon(gold[1]).covers(Polygon(gold[6]))
assert 10<math.dist(B,C)<11
print('C535',B,C,math.dist(B,C))
# Sample original CNBH cells whose centres are inside each updated footprint.
import numpy as np
from shapely import Point
raster=np.load('data/district/height.npy')
import riverside
estates=riverside.fit(a,raster)
volume=[];vol={}
for i,n in pilotTags.items():
 b=d['bld'][i];shape=Polygon(b[0]);x,z,X,Z=shape.bounds
 values=[float(raster[v,j])for v in range(round((z+1995)/10),round((Z+1995)/10)+1)for j in range(round((x+2995)/10),round((X+2995)/10)+1)if shape.contains(Point(j*10-2995,v*10-1995)) and np.isfinite(raster[v,j])]
 assert len(values)>=3
 med=float(np.median(values));f=max(1,round((med-1.1)/3.08));h=f*3.08+1.1
 b[1]=f
 if b[2]=='tower':b[2]='base'
 length=math.dist(*b[0][:2]);depth=shape.area/length
 az=math.degrees(math.atan2(b[0][1][1]-b[0][0][1],b[0][1][0]-b[0][0][0]))
 vol['D'+str(i)]=[round(a,2) for a in [length,depth,az,shape.area,len(values),min(values),med,max(values),f,h,h*shape.area,3.08*shape.area]]
 volume.append(['D'+str(i),n,*vol['D'+str(i)]])
extra=pilot.update(routes,d)
import ziwei
rawCenters={sid:Polygon(d["bld"][int(sid[1:])][0]).centroid for sid in ziwei.changed}
southLinks=ziwei.fit(d,routes)
main=a['roads']+d['roads']
def line(r):return LineString(r['p'])
alllines=[line(q) for q in routes]
# Dedicated detailed gateways and waters remain outside this first pass.
protected=[Polygon(a['river']).buffer(5).difference(Polygon(a['island']).buffer(-5)),Polygon(d['field']).buffer(5),Polygon(a['pond']).buffer(4)]
# Trim only crossing lane portions, do not manufacture bridges.
safe=[]
for r,l in zip(routes,alllines):
 # The east spur ends on the existing East River Road deck. The generic
 # 5m setback would cut the link a metre short of the kerb. Allow it only
 # when all pavement on water lies within the existing street footprint.
 if r['name']=='在水一方南区' and r['p'][0]==[404,134]:
  bank=Polygon(a['river']).difference(Polygon(a['island']))
  deck=line(a['roads'][8]).buffer(a['roads'][8]['w']/2)
  assert deck.covers(Point(r['p'][-1]))
  assert l.buffer(r['w']/2+1.03).intersection(bank).difference(deck).is_empty
  safe.append(r)
 elif any(l.intersects(v) for v in protected):
  seg=l.difference(union_all(protected))
  parts=[g for g in get_parts(seg) if g.geom_type=='LineString' and g.length>4]
  for part in parts:
   q=dict(r);q['p']=[[round(x,3),round(y,3)]for x,y in part.coords];safe.append(q)
 else:safe.append(r)
from shapely import prepare,GeometryCollection
from shapely.affinity import translate
from shapely.ops import nearest_points
from math import cos,sin,pi
def cover(rs,m=0):
 return union_all([line(r).buffer(r['w']/2+m,quad_segs=5) for r in rs])
def area(o,k):return union_all([Polygon(r[0],r[1:]) for r in o[k]])
def pieces(g):return [t for t in get_parts(g) if t.geom_type=='Polygon' and t.area>.04]
def faces(g):
 g=set_precision(g.buffer(0),.001)
 return [[[list(pt) for pt in ring.coords[:-1]]for ring in [t.exterior,*t.interiors]]for t in pieces(orient_polygons(g))]
def save(n,o): (root/(n+'.json')).write_text(json.dumps(o,ensure_ascii=False,separators=(',',':')))
def table(n,header,rows):
 with open(n+'.csv','w',encoding='utf-8-sig',newline='')as f:
  w=csv.writer(f);w.writerow(header);w.writerows(rows)
def pts(g):return [[round(x,3),round(z,3)]for x,z in list(g.exterior.coords)[:-1]]
basep=cover(main)
intent=cover(safe,1.18)
margin=basep.buffer(.36)
prepare(margin);prepare(intent)
# Keep buildings whole. Try small rigid translations; unresolved driveways are held out.
blocks=[];refs=[];changes=[];idx=[];info=[];park=read('parks')
for kind,rows,k in [('C',a['bld'],1),('D',d['bld'],0)]:
 for i,b in enumerate(rows):
  if kind=='D' and i in replaced:continue
  blocks.append(Polygon(b[k]));refs.append((kind,i,b,k))
tree=STRtree(blocks)
moved=[];movepolys=[]
water=union_all([Polygon(a['river']).difference(Polygon(a['island'])),Polygon(a['pond']),Polygon(a['mall']),Polygon(d['field']),*[Polygon(t) for t in d['creek']]])
prepare(water)
for j,(kind,i,b,k) in enumerate(refs):
 g=blocks[j];sid=kind+str(i);label=pilotTags.get(i,'') if kind=='D' else ''
 major=g.intersects(margin); hit=g.intersects(intent)
 fixed=(b[5] in {'juran','hanting','lihua','school','market','hao','north','tower'} if k else b[2] in {'pavilion','old'})
 state='东北向门面' if sid=='C535' else '按图重排' if label else '保留'
 if sid in ziwei.changed:
  c=rawCenters[sid]
  moved.append([sid,round(g.centroid.x-c.x,3),round(g.centroid.y-c.y,3),round(g.centroid.distance(c),2)])
  state='整栋平移' if i in ziwei.shifts else '整栋等面积校形'
  assert not major and not hit,sid
 elif sid in estates:
  state='整栋等面积校形'
  assert not major and not hit,sid
 elif (major or hit) and not fixed and not label:
  local=[blocks[int(t)] for t in tree.query(g.buffer(24)) if t!=j]+[t for t in movepolys if t.distance(g)<24]
  others=union_all(local).buffer(.42);prepare(others)
  v=nearest_points(g.centroid,(margin if major else intent).boundary)
  phi=math.atan2(v[1].y-v[0].y,v[1].x-v[0].x)
  def place():
   for allow in ([False,True]if major else [False]):
    for step in range(1,(40 if major else 17)+1):
     r=step/2
     for h in [0,8,1,-1,7,9,4,-4,2,-2,6,-6,3,-3,5,-5]:
      theta=phi+h*pi/8
      x,z=round(r*cos(theta),3),round(r*sin(theta),3)
      gg=translate(g,x,z)
      if margin.intersects(gg) or (not allow and intent.intersects(gg)) or others.intersects(gg) or water.intersects(gg):continue
      return x,z,gg
  u=place()
  if u:
   x,z,gg=u
   b[k]=pts(gg);state='整栋平移';movepolys.append(gg);blocks[j]=gg
   t=b[6] if k else b[3][2] if len(b)>3 and b[3] and len(b[3])>=3 else None
   if isinstance(t,list) and len(t) in (3,5):
    t[:2]=[round(t[0]+x,3),round(t[1]+z,3)]
   moved.append([sid,x,z,round(math.hypot(x,z),2)])
  else:state='原楼保留，复核邻路'
 if major and margin.intersects(blocks[j]):print('major',sid,round(blocks[j].intersection(basep).area,1))
 if hit and label:print('pilot edge',sid,label)
 idx.append(sid);info.append([sid,label,state])
# Phase II. Preserve area, floor count and orientation. The old 15 narrow
# margins need sub-metre corrections. C610 faces a dead end opposite 治安街.
# III: move C83 a further 1.6m south to keep the original cul-de-sac tip.
fine={'C83':(.6,1.6),'C88':(.287,.693),'C440':(-.212,-.212),'C536':(-.231,.096),
 'C597':(-.306,-.457),'C610':(-.024,.53),'D64':(-.125,-.083),'D233':(.54,-.361),
 'D402':(-.693,.287),'D800':(.495,-.495),'D1200':(.134,.323),'D1620':(.049,.245),
 'D1621':(.117,.588),'D1622':(.098,.49),'D1623':(.23,.554)}
narrow=[]
for sid,(x,z) in fine.items():
 j=idx.index(sid);_,i,b,k=refs[j]
 old=blocks[j];g=translate(old,x,z)
 assert abs(old.area-g.area)<.0001 and not g.intersects(water)
 assert g.distance(basep)>1.02,(sid,g.distance(basep))
 assert all(g.distance(blocks[int(t)])>.38 for t in tree.query(g.buffer(24)) if int(t)!=j),sid
 b[k]=pts(g);blocks[j]=g
 t=b[6] if k else b[3][2] if len(b)>3 and b[3] and len(b[3])>=3 else None
 if isinstance(t,list) and len(t) in (3,5):t[:2]=[round(t[0]+x,3),round(t[1]+z,3)]
 narrow.append([sid,round(basep.distance(old),2),x,z,round(math.hypot(x,z),3)])
 info[j][2]='整栋平移'
 prior=next((v for v in moved if v[0]==sid),None)
 if prior:
  x+=prior[1];z+=prior[2];moved.remove(prior)
 moved.append([sid,round(x,3),round(z,3),round(math.hypot(x,z),2)])
import streets,corridors,realign,links as phase7
streets.fit(safe,idx,blocks,refs,info,moved,water)
corridors.fit(safe,streets.remap)
realign.fit(safe,streets.remap)
phase7.fit(safe,streets.remap)
import shore,south_access
shore.fit(safe,p,water,union_all(blocks),faces,a['islets'])
d['bld']=[b for i,b in enumerate(d['bld']) if i not in replaced]
foot=union_all(blocks+[Polygon(a['mall'])])
from shapely import box
south_access.fit(safe,p,foot,water)
pathReserve=union_all([LineString(q).buffer(w/2+.22) for _,q,w in p['paths']]+[box(396,208,425,262),*south_access.reserve])
bankReserve=union_all([LineString(l).buffer(.35) for l in d['canal']+d['banks']+d['far']]+[Polygon(t) for t in d['creek']])
clipReserve=union_all([foot,pathReserve,bankReserve])
buffered={}; candidate=[]; held=[]
for r in corridors.spans(safe):
 w=r['w']
 if w not in buffered:buffered[w]=clipReserve.buffer(w/2+1.16,quad_segs=6)
 s=line(r);parts=[]
 for g in get_parts(s.difference(buffered[w])):
  if g.geom_type!='LineString' or g.length<5:continue
  if r["name"]=="紫薇公馆":g=ziwei.finish_bank(g)
  parts.append(g)
  candidate.append({**r,'p':[[round(x,4),round(z,4)]for x,z in g.coords]})
 if s.length-sum(g.length for g in parts)>.08:held.append([r['name'],round(s.length-sum(g.length for g in parts),1),'楼边冲突',list(s.coords)])
merged=main+candidate
lines=[line(r)for r in merged];tree=STRtree(lines);seen={0};todo=[0]
while todo:
 i=todo.pop()
 for j in tree.query(lines[i].buffer(2.89)):
  j=int(j)
  if j not in seen and lines[i].distance(lines[j])<2.89:seen.add(j);todo.append(j)
routes=[]
for i,q in enumerate(candidate,len(main)):
 if i in seen:routes.append(q)
 else:held.append([q['name'],round(line(q).length,1),'孤立片段',q['p']])
# Shared grid at 1 mm avoids a second simplification moving an edge back into asphalt.
def grid(g):return set_precision(g,.001)
aprons=area(d,'gateAprons')
surface=grid((cover(routes).union(basep)).difference(aprons))
trunk=surface.intersection(grid(basep.buffer(.04)))
residential=surface.difference(trunk)
walk=grid(cover(main,2.8).union(cover(routes,1.03))).difference(surface).difference(grid(foot.buffer(.08)))
lots,links=riverside.courts(a,estates,surface,foot)
zw,branch=ziwei.courts(refs,idx,surface,foot,water,raster)
links=links.union(branch).union(shore.landings(p,foot,water,surface))
walk=walk.union(grid(links).difference(surface).difference(grid(foot.buffer(.08))))
walk=walk.difference(grid(south_access.pitches))
sweep8=shore.finish(p,surface,walk,foot,water,table)
paved=surface.union(walk)
# Fresh verge in every residential block. Remove old road silhouettes completely.
plaza=grid(area(d,'plaza')).difference(paved);d['plaza']=faces(plaza)
for key in ['lawn','plazas']:
 p[key]=faces(grid(area(p,key)).difference(paved).difference(grid(foot)))
lands=area(p,'lawn');platform=area(p,'plazas')
from shapely import box
games=union_all([box(-1131,230,-1069,262),south_access.reserve[1].buffer(1.5),box(401,219,420,251)])
limit=Polygon(d['streetOutline']).difference(Polygon(a['river'])).difference(water)
blocked=union_all([foot.buffer(2.4,quad_segs=3),paved.buffer(.46),lands,platform,plaza,games,box(-464,-705,-34,-462),*[LineString(way).buffer(w/2+1)for _,way,w in p['paths']]])
yard=cover(routes,16).union(ziwei.courtyard).union(Polygon(p['grove'][0]).buffer(3)).intersection(limit).difference(blocked)
yard=grid(yard.buffer(-1.08,quad_segs=3).buffer(1.08,quad_segs=3).simplify(.16)).difference(paved)
beds,trees=riverside.plantings(lots,foot,paved,union_all([lands,platform,plaza,yard]),grid)
p['yards']=faces(yard.union(beds))
p['trees'].extend(trees)
p['trees'].extend(ziwei.planting(yard,foot,water,d,p))
# All render and collision exclusions use the same array indices.
barrier=union_all([paved.buffer(.18),foot.buffer(.55),sweep8,south_access.pitches.buffer(.8)]);prepare(barrier)
def clear(items,k=0):return [i for i,r in enumerate(items) if barrier.covers(Point(r[k:k+2]))]
import subprocess
save('data',a)
furn=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {furniture} from './src/furniture.js';console.log(JSON.stringify(furniture))"]))
remove=dict(trees=clear(d['trees']),lights=clear(d['lights']),furniture=clear(furn,1),yard=clear(p['trees'],1))
# Keep street lamps and ordinary street trees on the original pavement.
street=union_all([sweep8,surface.buffer(.65),south_access.pitches.buffer(.8),foot.buffer(.45),riverside.court.buffer(.4),links.buffer(.3)]);prepare(street)
barrier=street
d['lanterns']=[r for r in d['lanterns'] if not street.covers(Point(r[:2]))]
remove.update(trees=clear(d['trees']),lights=clear(d['lights']),furniture=clear(furn,1))
for obj,field in [(a,'lines'),(d,'paint')]:
 lining=trunk.buffer(.06);prepare(lining)
 obj[field]=[row for row in obj[field]if lining.covers(LineString(row[1]))]
 obj['cross']=[row for row in obj['cross']if trunk.covers(Point(row[:2]))]
lanes=dict(courts=south_access.courts,roads=routes,asphalt=faces(surface),trunk=faces(trunk),residential=faces(residential),sidewalk=faces(walk),paint=[],cross=[],remove=remove,info=dict(count=len(routes),length=round(sum(line(q).length for q in routes)/1000,3),source='导航图估绘，保留整栋楼，未确认片段待复核'))
# Split the ground on shared vertices before exporting, then re-read the
# exact rings sent to Three.js so sub-millimetre wedges cannot escape checks.
import ground_layers
surfaces=[(lanes,'asphalt'),(lanes,'trunk'),(lanes,'residential'),(lanes,'sidewalk'),
          (p,'plazas'),(d,'plaza'),(p,'lawn'),(p,'yards')]
layers=ground_layers.partition(*(area(obj,key) for obj,key in surfaces if key!='residential'))
for (obj,key),layer in zip(surfaces,layers,strict=True):obj[key]=faces(layer)
ground_layers.verify(*(area(obj,key) for obj,key in surfaces))
south_access.check(lanes,foot,table)
gates=[];marked=[];built=[];stops=[];unassigned=[]
for m in [south_plan,north_plan,east_plan,central_plan]:
 for name,x,z,dx,dz,k in list(m.gates)+(extra if m is east_plan else southLinks if m is central_plan else []):
  if name in streets.remap:
   assert k!='图标'
   x,z,dx,dz=streets.remap[name]
  a0=math.atan2(dz,dx);pt=Point(x,z)
  dist=min(line(r).distance(pt) for r in routes)
  if dist>3 and k!='图标':unassigned.append([name,x,z,round(dist,1)]);continue
  if '帝景水岸西' in name:print('gate',name,dist)
  gates.append([round(x,3),round(z,3),round(a0,5),5.2,0,name,0])
  marked.append(k=='图标');built.append(name in ('帝景水岸西门','帝景水岸西北门'))
  stops.append([name,len(gates)-1,round(x+cos(a0)*31,2),round(z+sin(a0)*31,2),138])
compounds=dict(gates=gates,marked=marked,built=built,stops=stops,walls=[],remove=dict(trees=[],lights=[],furniture=[],yard=[]),info=dict(source='地图门标与道路接入口分列',count=len(gates)))
for name,obj in [('district',d),('lanes',lanes),('compounds',compounds),('parks',p)]:save(name,obj)
ground_layers.verify_mesh(lanes,d,p)
print('moved',len(moved),'roads',lanes['info'],'held',len(held),'gates',len(gates),'unassigned',unassigned)
# Compare the serialized surfaces and the actual footprints supplied to the renderer.
preview=read('preview')
oldroads=area(preview,'residential')
oldgreen=area(park,'yards').union(area(park,'lawn')).union(area(park,'plazas')).union(area(read('district'),'plaza'))
neig=box(660,-935,920,-675)
asbuilt=area(lanes,'residential')
full=asbuilt.union(area(lanes,'trunk'))
green=union_all([area(p,'yards'),area(p,'lawn'),area(p,'plazas'),area(d,'plaza')])
def metrics(s,g):
 return [round(t,3)for t in [s.area,s.intersection(g).area,s.intersection(neig).area,s.intersection(neig).intersection(g).area]]
before=metrics(oldroads,oldgreen);after=metrics(asbuilt,green)
print('before/after',before,after)
print('road conflict m2',full.intersection(foot).area,full.intersection(pathReserve).area, 'sidewalk',area(lanes,'sidewalk').intersection(foot).area)
assert after[1]==0 and full.intersection(pathReserve).area==0
assert area(lanes,'sidewalk').intersection(foot).area==0
assert full.intersection(foot).area==0
bt=STRtree(blocks)
conflicts=[]
for i,g in enumerate(blocks):
 assert g.is_valid,idx[i]
 for j in bt.query(g,predicate='intersects'):
  if i>j and g.intersection(blocks[j]).area>.1:conflicts.append([idx[i],idx[j]])
assert not conflicts,conflicts
for sid in streets.ref['blocks']:
 j=idx.index(sid);g=blocks[j]
 assert g.disjoint(pathReserve),sid
 assert all(g.distance(blocks[t])>.38 for t in bt.query(g.buffer(1)) if t!=j),sid

# Measure unresolved lengths from the original centre lines separately from crossings.
active=union_all([line(r) for r in routes])
excluded=[];pending=[];reasons=[]
activeBuffer=active.buffer(.03,quad_segs=2)
for r in safe:
 missing=line(r).difference(activeBuffer)
 for piece in get_parts(missing):
  if piece.length>1:
   pad=r['w']/2+1.16
   reasons.append('、'.join(reason for reason,geom in [('楼体或楼边净距',foot),('河岸或水面',bankReserve),('园路或场地',pathReserve)] if piece.distance(geom)<pad-.01) or '短段或断开')
   if full.covers(piece):
    reasons[-1]='已有路面覆盖，独立中线待核（'+reasons[-1]+'）'
   excluded.append([r['name'],round(piece.length,1),[list(u)for u in piece.coords]])
for n,x,y,dist in unassigned: pending.append([n,x,y])
assert not any(LineString(path).intersects(neig) for n,s,path in excluded)
print('pending',len(excluded),'outside study box')
orig={reg+str(i):(act,float(x),float(y)) for reg,i,act,x,y in list(csv.reader((base/'道路冲突楼块处理.csv').open(encoding='utf-8-sig')))[1:]}
report=[];cases=[]
for pref,tag,raws,k in [('外围','D',read('district')['bld'],0),('中心','C',read('data')['bld'],1)]:
 for i,b in enumerate(raws):
  if pref+str(i) not in orig:continue
  row=orig[pref+str(i)];sid=tag+str(i)
  j=idx.index(sid);g=blocks[j];old=Polygon(b[k])
  if not info[j][1]:assert abs(g.area-old.area)<.05,sid
  report.append([sid,row[0],row[1],row[2],round(g.area,1),info[j][2],info[j][1]])
  cases.append([sid,pts(old)])
assert len(report)==439
table('楼体复核',['模型编号','预览版操作','初版底面积','预览版底面积','本版底面积','本版处置','对应图示'],report)
table('待核道路',['片区','未纳入行车的长度约米','估绘中心线','邻近障碍或原因'],[row+[reason] for row,reason in zip(excluded,reasons)])
table('整栋调整',['模型编号','向东米','向南米','位移米'],moved)
table('出入口复核',['名称','东向米','南向米','位置依据','模型处理'],[[g[5],g[0],g[1],'地图门标' if marked[i] else '仅道路接入','示意门柱' if built[i] else '沿用专用校门' if g[5].startswith('实验小学') else '通道定位']for i,g in enumerate(gates)]+[[n,x,y,'仅道路接入','待复核，暂不导航']for n,x,y in pending])
allVol=[];gap={}
roadEdges=STRtree([LineString([a,b]) for q in pieces(full) for ring in (q.exterior,*q.interiors) for a,b in zip(ring.coords,list(ring.coords)[1:])])
for (sid,label,state),g,(_,_,b,k) in zip(info,blocks,refs):
 sty=b[5] if k else b[2];f=b[2] if k else b[1]
 regular=sty not in {'gold','juran','hanting','school','market','hao','pavilion','old'}
 rect=list(g.minimum_rotated_rectangle.exterior.coords)
 length,width=sorted([math.dist(a,b) for a,b in zip(rect,rect[1:3])],reverse=True)
 h=3.08*f+1.1
 gap[sid]=round(g.distance(roadEdges.geometries[roadEdges.nearest(g)]),2)
 allVol.append([sid,label,state,round(length,2),round(width,2),round(g.area,2),f if regular else '', round(h,2) if regular else '',round(h*g.area,2) if regular else '',gap[sid],'遥感栅格估层' if label else '原模型层数' if regular else '专用模型不估体积'])
print('buildings',len(allVol),'pilot gap',min((gap[i],i) for i in vol),'all gap',min(gap.values()))
table('全城楼体尺寸',['模型号','图示楼号或位置','处置','最小外接矩形长m','最小外接矩形宽m','实际模型占地㎡','模型层数','主体高m','估算主体体积m³','楼体距车道最小净距m','高度依据'],allVol)
table('楼边净距不足一米',['模型号','图示楼号或位置','处置','最小外接矩形长m','最小外接矩形宽m','实际模型占地㎡','模型层数','主体高m','估算主体体积m³','楼体距车道最小净距m','高度依据'],sorted((r for r in allVol if r[9]<1),key=lambda r:r[9]))
table('十五栋楼边距复核',['模型编号','调整前距主路m','向东m','向南m','本轮位移m','调整后距最近车道m'],[r+[gap[r[0]]] for r in narrow])
assert min(gap.values())>=1.0
# Test the built projecting roofs, awnings and balconies using their own outline.
shop=gold[1]
assert abs((shop[1][1]-shop[2][1])-(shop[1][0]-shop[2][0]))<1e-7
def reflection(pt):return [axis-pt[1],axis-pt[0]]
assert math.dist(reflection(shop[0]),shop[3])<.00001
assert math.dist(reflection(shop[1]),shop[2])<.00001
over=LineString(shop[:4]).buffer(2.04,cap_style='square')
assert over.distance(full)>2
print('gold',round(math.dist(B,C),3),round(math.dist(F,B),3),round(math.dist(C,D),3),'roof reserve m',round(over.distance(full),3))
checks=[];ptsByID={}
for sid in vol:
 j=idx.index(sid);g=blocks[j];_,_,b,k=refs[j]
 style=b[3][1];extras=[];units=[];counts=[0,0,0]
 for edge in [0,2]:
  ln=LineString([b[0][edge],b[0][edge+1]])
  n=max(1,math.floor(ln.length/22+.5));width=ln.length/n
  (ax,az),(bx,bz)=ln.coords
  dx,dz=(bx-ax)/ln.length,(bz-az)/ln.length
  for i in range(n):
   mid=(i+.5)*width
   if edge==2:title,r,h='阳台',min(3.9,width*.24),.62
   elif style==0:title,r,h='沿街雨檐',width/2,.89
   else:title,r,h='单元雨篷',2.3,1.21
   def at(t,d):return [ax+dx*(mid+t)+dz*d,az+dz*(mid+t)-dx*d]
   proj=Polygon([at(-r,0),at(r,0),at(r,h),at(-r,h)])
   extras.append(proj)
   counts[['单元雨篷','阳台','沿街雨檐'].index(title)]+=1
   if title=='单元雨篷':units.append([round(n,3) for n in at(0,.23)])
 # The commercial frontage has more shop bays than units. The full strip is included above.
 footprint=union_all([g.buffer(.295),*extras])
 dist=footprint.distance(full)
 assert dist>.05,(sid,dist)
 ptsByID[sid]=dict(doors=units,gap=round(dist,2),balconies=counts[1])
 checks.append([sid,info[j][1],counts[0],counts[1],gap[sid],round(dist,2),'按开间推定，未实地核对'])
print('projected minimum',min(r[5] for r in checks))
table('帝景水岸外挑复核',['模型号','图示或位置','单元雨篷数','阳台列数','墙脚净距m','含檐口和阳台投影净距m','依据'],checks)
riverside.report(a,estates,gap,full,table,active)
assert not any('在水一方' in n for n,*_ in pending+excluded)
ziwei.report(zw,idx,blocks,gap,table,routes,excluded,water)
review=streets.report(idx,blocks,refs,gap,safe,routes,excluded,reasons,table)
corridors.crosscheck(a,idx,blocks,review,table)
review['heights']=streets.heights(blocks,allVol,raster,table)
save('survey',dict(streets=review,ziwei=dict(blocks=zw,history=ziwei.history),estates=estates,history=riverside.reference,info=info,gap=gap,features=ptsByID,excluded=excluded,pending=pending,cases=cases,before=before,after=after,
 vol=vol,old=faces(oldroads.intersection(oldgreen).intersection(neig)),pilot=[660,-935,920,-675]))

table('帝景水岸楼体尺寸与估算体积',['模型号','图示楼号或位置','长m','宽m','平面顺时针偏东角度','占地㎡','高度样本数','最低值m','中位值m','最高值m','估计层数','主体高m','主体包络体积m³','增减一层影响m³','楼体距车道最小净距m'],[r+[gap[r[0]]] for r in volume])
