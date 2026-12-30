from shapely import *
from shapely.affinity import translate,rotate
import json,subprocess,math,csv
from pathlib import Path
d=json.load(open('src/data.json'))
cars,boards,props,cornerLight=json.loads(subprocess.check_output(["node","--input-type=module","-e","import {addParked} from './src/parked.js';import {roadBoards,furniture,cornerLight} from './src/furniture.js';console.log(JSON.stringify([addParked({add(){}}),roadBoards,furniture,cornerLight]))"]))
terrain=Polygon(d['island']).difference(Polygon(d['pond']))
campus=union_all([box(-381,-279,-347,-218),box(-347,-275,-330,-218)])
asphalt,sidewalk=[union_all([Polygon(a[0],a[1:]) for a in d[key]]) for key in ['asphalt','sidewalk']]
rows=d['bld']+[['landmark',d['mall'],None,'light','wanda','wanda',None]]
builds={uid:Polygon(p) for _,p,_,_,uid,*tail in rows}
allB=union_all(list(builds.values()))
# Physical checks are in the game's local metre grid. They do not establish survey accuracy.
def footprint(x,z,w,b,a=0):
 return translate(rotate(box(-w/2,-b/2,w/2,b/2),a,use_radians=True),x,z)
assert len(builds)==len(rows)
tree=STRtree(list(builds.values()))
sources={'base':'公开轮廓整理','fill':'模拟沿街补楼','inferred':'推绘轮廓','review':'对照影像调整','landmark':'专项地标建模'}
styles={'hao':'好又多购物中心','':'平顶','ridge':'双坡屋顶','tower':'高层住宅','north':'北段沿街楼','market':'香港商城','lihua':'梨花里商业坡顶','school':'实验小学教学楼','hanting':'沿河裙楼和两座塔楼','juran':'居然之家','wanda':'万达广场','flat':'平顶含机房'}
summary=[]
from collections import Counter
checks=Counter()
for index,(kind,outline,h,c,uid,style,meta) in enumerate(rows):
 p=builds[uid]
 assert p.is_valid and p.exterior.is_ccw and p.area>12,uid
 assert terrain.covers(p) and not p.intersects(campus),uid
 assert not p.intersects(asphalt) and not p.intersects(sidewalk),uid
 for j in tree.query(p):
  if j<=index:continue
  q=builds[rows[j][4]]
  assert p.intersection(q).area<1e-6,(uid,rows[j][4],p.intersection(q).area)
 if style=='flat':
  x,z,s=meta
  assert p.covers(footprint(x,z,s*4,s*3)),uid
 if style=='tower':
  x,z,w,b,a=meta
  for e in (-.23,.23):
   assert p.covers(footprint(x+e*w*math.cos(a),z+e*w*math.sin(a),6.62,5.6,a)),uid
 if style in ['ridge','lihua']:
  r=footprint(*meta)
  # Underlying gable rectangle follows the walls to within 60 cm. Eaves are separate.
  assert p.buffer(.6).covers(r) and r.buffer(.02).covers(p),uid
 checks[style]+=1
 notes={'hao':'隅子口西北角，外观参照历史商家照片，店招及尺寸为示意','juran':'据用户提供的现状定位于万达对面，立面参考高德商户展示图，楼层、入口为估计','hanting':'两层裙楼合计一个占地，西塔设置汉庭，两楼按约20层表现','wanda':'按公开照片和航拍制作，天窗、屋面设备和层高为估计'}.get(uid,'仅模型几何检查，非现场确权或测量')
 h={'hanting':'裙楼2，双塔约20','wanda':'商业体分段建模'}.get(uid,h)
 summary.append([uid,sources[kind],styles[style],round(p.centroid.x,1),round(p.centroid.y,1),round(p.area,1),h,'通过',notes])
towers=[]
for x,z,w,b,h in d['towers']:
 r=footprint(x,z,w,b)
 assert builds['hanting'].covers(r) and all(r.disjoint(q) for q in towers)
 towers.append(r)
assert len(towers)==2
assert all(asphalt.buffer(.01).covers(LineString(q)) for k,q in d['lines'])
assert all(asphalt.covers(Point(x,z)) for x,z,*_ in d['cross'])
used=[]
for kind,x,z,*_ in props:
 p=Point(x,z).buffer(.16 if kind=='light' else .21)
 assert p.disjoint(allB) and p.disjoint(asphalt),(kind,x,z)
 used.append(p)
for x,z,a,name in boards:
 p=Point(x,z).buffer(.08)
 assert p.disjoint(allB) and p.disjoint(asphalt),(name,x,z)
 used.append(p)
light=Point(*cornerLight).buffer(1.28)
assert all(light.disjoint(q) for q in [asphalt,sidewalk,allB]+used)
propsShape=union_all(used+[light])
openLand=Polygon(d['land']).difference(Polygon(d['pond']))
parked=[]
for i,(x,z,a,l,w) in enumerate(cars):
 p=footprint(x,z,l,w,a)
 assert openLand.covers(p) and all(p.disjoint(q) for q in [asphalt,sidewalk,campus,allB,propsShape]+parked),(i,x,z)
 parked.append(p)
print('基底',len(summary),'塔楼',len(towers),'类型',checks)
print('车辆',len(cars),'树木灯柱等',len(props),'路牌',len(boards),'标线',len(d['lines']),'过街点',len(d['cross']))
print('沿河道路长度',round(sum(LineString(r['p']).length for r in d['roads'] if r['kind']=='river'),2),'米')
Path('work').mkdir(exist_ok=True)
with open('work/建筑校对明细.csv','w',newline='',encoding='utf-8-sig') as f:
 w=csv.writer(f)
 w.writerow(['模型编号','轮廓依据','建筑类型','中心向东（米）','中心向南（米）','模型占地（平方米）','估计层数','范围及交叠检查','说明'])
 w.writerows(summary)
