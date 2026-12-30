"""Schematic yards. Inputs are model footprints, navigation-view landmarks
and street envelopes. No gate or fence is a surveyed property boundary."""
from pathlib import Path
import json,subprocess,math,collections,csv
from shapely import (Polygon,LineString,Point,box,union_all,STRtree,get_parts,
                     prepare,intersection,distance)
from shapely.affinity import rotate
from math import sin,cos,atan2,hypot,dist
a,d,l,p=[json.load(open('src/'+n+'.json'))for n in ['data','district','lanes','parks']]
roads=a['roads']+d['roads']
def surfaces(obj,k):return union_all([Polygon(g[0],g[1:])for g in obj[k]])
def linework(rs,margin=0):
 return union_all([LineString(r['p']).buffer(r['w']/2+margin,quad_segs=3)for r in rs])
buildings=[Polygon(q) for q,*_ in d['bld']]+[Polygon(q)for k,q,*_ in a['bld']]+[Polygon(a['mall'])]
bld=STRtree(buildings)
node="""import {addParked} from './src/parked.js';import * as f from './src/furniture.js'
console.log(JSON.stringify([addParked({add(){}}),f.furniture,f.roadBoards,f.cornerLight]))"""
cars,furn,boards,corner=json.loads(subprocess.check_output(['node','--input-type=module','-e',node]))
water=Polygon(a['river']).buffer(16).difference(Polygon(a['island']))
canal=union_all([Polygon(r).buffer(6)for r in d['creek']])
main=linework(roads,5.7)
land=Polygon(d['streetOutline']).difference(main).difference(water).difference(canal)
sides=surfaces(l,'sidewalk')
asphalt=surfaces(l,'asphalt')
ls=[LineString(r['p'])for r in l['roads']]
lanes=STRtree(ls)
mainPave=linework(roads,3.1)
# Exclude mall and historic plazas, sports grounds, protected pedestrian
# paths, parked cars and the existing school entrance. Leave shopfronts open.
from court_adjust import grove,games
protected=union_all([grove,games,
 water,canal,Polygon(a['pond']).buffer(10),Polygon(d['field']).buffer(5),
 surfaces(d,'plaza').buffer(1),surfaces(p,'plazas'),Point(*corner).buffer(6),
 box(-462,-702,-38,-466),box(-32,-90,171,206),box(-12,195,205,303),
 box(-268,103,-166,156),box(-76,-54,18,90),box(-52,-712,-4,-649),
 Point(*d['gateWest'][:2]).buffer(24), Point(*d['gate'][:2]).buffer(25),
 *[LineString(q).buffer(w/2+1)for k,q,w in p['paths']],
 *[Point(x,z).buffer(6 if k in ['pavilion','pergola','deck'] else 1.6)for k,x,z,*_ in p['objects']],
 *[Point(x,z).buffer(1)for x,z,*_ in boards+d['lanterns']],
 *[rotate(box(x-u/2,z-v/2,x+u/2,z+v/2),t,use_radians=True).buffer(.75)for x,z,t,u,v in cars],
 *[b.buffer(.59,quad_segs=2)for b in buildings]])
prepare(protected);prepare(asphalt);prepare(mainPave)
# Separate individual public courtyards from the larger adjoining blocks.
# Units with open street-front shops are not treated as gated premises.
special=[
 ('西关小学',3,box(-1145,219,-1064,266),'西关小学',(-1145,246)),
 ('道北路校区',3,box(-166,675,-95,784),'',(-119,784)),
 ('县医院老院区',2,Polygon([(-789,424),(-640,445),(-652,543),(-804,520)]),'',(-754,428)),
 ('实验小学',3,box(-393,-298,-314,-204),'',None),
 ('育新街院落',2,box(-345,-62,-309,-15),'',(-329,-16)),
 ('民主西街幼儿园',3,box(-121,101,-82,137),'',(-121,128)),
 ('健康路大院',2,box(-824,636,-782,682),'',(-823,654)),
 ('育新路校区',3,box(-387,-148,-358,-119),'',None),
 ('西城社区院落',2,box(-1035,391,-994,431),'',None),
 ('古城幼儿园片区',3,box(-818,-425,-749,-355),'',None),
 ('沿河街园舍',3,box(-95,447,-69,469),'',None),
 ('北河西路园舍',3,box(-505,-240,-465,-210),'',None),
 ('东苑园舍',3,Polygon([(401,-724),(466,-708),(450,-675),(394,-690)]),'',None),
]
units=union_all([g for _,_,g,*_ in special])
# Street-enclosed blocks. A labelled gate needs a corroborating location.
# Generic markers are labelled only on the map, not on the gate itself.
names=[
 ('春天里',(-1028,-803),'春天里',(-1194,-830)),
 ('公园里',(-654,-1010),'公园里',(-679,-927)),
 ('幸福里',(-290,-1023),'幸福里',(-400,-1027)),
 ('紫薇公馆',(-319,-846),'紫薇公馆',(-124,-911)),
 ('帝景公馆',(245,-871),'帝景公馆',(19,-857)),
 ('古黄路东院',(744,-590),'',(577,-685)),
 ('东升路北段',(961,-500),'',None),
 ('城西小区',(-904,-193),'',(-798,-125)),
 ('老城东南院落',(353,158),'',(245,160)),
 ('道北路小区',(173,695),'',(135,795)),
 ('东升路南段',(833,307),'',None),
 ('老城东北院落',(412,-87),'',None),
 ('振兴街南院',(-1083,700),'',None),
 ('红山路东院',(-961,310),'',None),
 ('西北街坊',(-799,-528),'',None),
 ('沿河街南院',(-97,535),'',None),
 ('城南街坊',(-574,591),'',(-536,658))]
plots=list(special)
for g in sorted(get_parts(land),key=lambda g:-g.area):
 if g.area<1200 or len(bld.query(g,predicate='intersects'))<3:continue
 X,Y=g.centroid.coords[0]
 if -750<X<-40 and -690<Y<-455 and Y>-.38*X-726:continue
 if X>30 and -650<Y<300 and (g.area>160000 or X<175):continue
 if g.intersects(box(-450,-680,-85,-475)) and g.centroid.y> -700:continue
 # In broad parcels only enclose the inhabited portion. Leave the western
 # undeveloped strip and open banks intact rather than fencing empty land.
 if -1165<X<-770 and -395<Y<0:g=g.intersection(box(-991,-420,-748,-18))
 if -1190<X<-720 and -680<Y<-395:g=g.intersection(box(-1135,-646,-632,-355))
 if 30<X<675 and Y>460:
  left=g.intersection(box(22,592,283,875))
  right=g.intersection(box(688,468,910,880))
  if right.area>1500:plots.append(('东升路南院',1,right,'',None))
  g=left
 name,label,preferred='', '',None
 for key,loc,sign,approach in names:
  if g.covers(Point(loc)):
   name,label,preferred=key,sign,approach;break
 typ=0 if (Y< -680 or X>400 or (X>173 and Y>8)or (X< -780 and Y< -14)) else 1
 plots.append((name,typ,g.difference(units.buffer(1.15)),label,preferred))
def move(x,z,a,t,f):return (x+t*cos(a)-f*sin(a),z+t*sin(a)+f*cos(a))
def shape(x,z,a,left,right,u,v):return Polygon([move(x,z,a,t,f)for t,f in ((left,u),(right,u),(right,v),(left,v))])
def lines(g):
 for q in get_parts(g):
  if q.geom_type in ('LineString','LinearRing'):yield q
  elif q.geom_type in ('MultiLineString','GeometryCollection'):yield from lines(q)
def xy(p):return tuple(round(n,3)for n in p)
# Gate openings follow the driveway tangent rather than the nominal parcel
# normal. Test the entire centre track plus approach and swept bonnet.
gates=[];stops=[];cut=[];wings=[];gateid=[]
for key,typ,g,label,preferred in plots:
 if g.is_empty or key=='实验小学':continue
 options=[]
 for i in sorted(lanes.query(g.boundary,predicate='intersects')):
  line=ls[i];w=l['roads'][i]['w']+1.35
  for crossing in get_parts(line.intersection(g.boundary)):
   if crossing.geom_type!='Point':continue
   k=line.project(crossing)
   if min(k,line.length-k)<5.98:continue
   sign=1 if g.contains(line.interpolate(k+3)) else -1
   u,v=[line.interpolate(k+sign*t)for t in [-3,3]]
   a0=atan2(v.y-u.y,v.x-u.x)
   x,z=xy(crossing.coords[0])
   if any(dist((x,z),(a,b))<29 for a,b,*_ in gates):continue
   if not g.covers(Point(move(x,z,a0,5,0))) or g.contains(Point(move(x,z,a0,-5,0))):continue
   if any(line.distance(Point(move(x,z,a0,j,0)))>.52 for j in [-6,-3,3,6]):continue
   if not asphalt.covers(shape(x,z,a0,-6.03,6.03,-1.18,1.18)):continue
   if protected.intersects(shape(x,z,a0,-8.5,8.5,-1.13,1.13)):continue
   head=shape(x,z,a0,-1.12,1.12,-w/2-1.1,w/2+1.1)
   if protected.intersects(head) or mainPave.intersects(head):continue
   if any(asphalt.intersects(shape(x,z,a0,-1.5,1.5,s*(w/2-.14),s*(w/2+1.2)))for s in (-1,1)):continue
   # Do not span huge open lots or place a gateway parallel to the wall.
   if not len(bld.query(crossing,predicate='dwithin',distance=48)):continue
   if max(g.boundary.distance(Point(move(x,z,a0,0,s*(w/2+1))))for s in (-1,1))>2.75:continue
   side=0
   for s in [1,-1]:
    room=shape(x,z,a0,.01,3.62,s*(w/2+.83),s*(w/2+4.32))
    if not protected.intersects(room) and not asphalt.intersects(room) and not mainPave.intersects(room):
     side=s;break
   depth=min(65,line.length-k if sign>0 else k)
   score=depth+10*abs(side)+(w-5)*11-(dist((x,z),preferred)*.4 if preferred else 0)
   options.append((-score,x,z,a0,w,side,depth))
 first=True
 for _,x,z,a0,w,side,depth in sorted(options):
  if any(dist((x,z),(a,b))<(30 if typ>1 else 45) for a,b,*_ in gates):continue
  if first and key and depth>=9:
   x0,z0=move(x,z,a0,min(67,math.sqrt(g.area)*.29),0)
   stops.append([key,len(gates),round(x0,2),round(z0,2),min(220,max(76,round(math.sqrt(g.area)*.67)))])
  gates.append([x,z,round(a0,7),round(w,2),typ,label if first and key else '',side])
  gateid.append(key)
  first=False
  cut.append(shape(x,z,a0,-1.28,1.3,-w/2-.5,w/2+.5))
  for s in (-1,1):
   # Short return wall from the post to the local boundary, with a gap
   # around an optional guardhouse.
   start=move(x,z,a0,0,s*(w/2+.44))
   far=move(x,z,a0,0,s*(w/2+5.6))
   e=g.boundary.interpolate(g.boundary.project(Point(far)))
   b=LineString([start,e])
   if b.length<9:wings.append((b,typ))
  if side:cut.append(shape(x,z,a0,-.08,3.68,side*(w/2+.9),side*(w/2+4.11)))
# Avoid passages, sidewalk corners and the service driveway even between
# two houses. No fence should depend upon an invisible collider.
barrier=union_all([protected,asphalt.buffer(1.32,quad_segs=4),mainPave,*cut])
prepare(barrier)
tree=STRtree([barrier] if barrier.geom_type=='Polygon' else list(get_parts(barrier)))
occupied=union_all([q.buffer(48,quad_segs=2) for q in buildings])
walls=[]
def addwall(q,typ):
 for seg in lines(q):
  if seg.length<2.1:continue
  # Subtract only obstacles whose boxes touch this particular edge.
  for piece in lines(seg.difference(barrier)if barrier.intersects(seg) else seg):
   P=[xy(t) for t in piece.coords]
   for u,v in zip(P,P[1:]):
    if dist(u,v)>=2.06:walls.append([*u,*v,typ])
for key,t,g,*_ in plots:
 if g.is_empty:continue
 front=g.boundary.simplify(1.25).intersection(occupied)
 if t<2:front=front.difference(units.buffer(1.65))
 # Preserve the original facade and entrance at the experimental school.
 if key=='实验小学':front=front.difference(box(-387,-303,-319,-293))
 addwall(front,t)
for q,t in wings:
 if q.length>2 and q.distance(asphalt)>.67 and not protected.intersects(q):
  if not any(dist(q.coords[0],(x,z))<1.15 or dist(q.coords[0],(u,v))<1.15 for x,z,u,v,_ in walls):
   addwall(q,t)
# Clear vegetation once, identically for drawing and collisions.
solids=[games,box(-1130,231,-1070,261),box(-161,693,-102,723)]+[LineString([(x,z),(u,v)])for x,z,u,v,_ in walls]+cut
tree=STRtree(solids)
def clear(points,r):
 return [i for i,(x,z,*_) in enumerate(points) if len(tree.query(Point(x,z),predicate='dwithin',distance=r))]
remove=dict(trees=clear(d['trees'],1.6),lights=clear(d['lights'],.82),
 furniture=clear([q[1:]for q in furn],1.1),yard=clear([q[1:]for q in p['trees']],1.65))
priority=[q[0]for q in names]+[q[0]for q in special]+['东升路南院']
stops.sort(key=lambda j:priority.index(j[0]))
metrics=dict(count=len(gates),styles=dict(collections.Counter(g[4]for g in gates)),booths=sum(bool(g[-1])for g in gates),
 length=round(sum(hypot(x-u,z-v)for x,z,u,v,_ in walls)),parts=len(walls))
print('model',metrics,'remove',list(map(len,remove.values())))
print('map',[(s[:2],gates[s[1]][:2])for s in stops])
Path('src/compounds.json').write_text(json.dumps(dict(gates=gates,walls=walls,stops=stops,remove=remove,info=metrics),ensure_ascii=False,separators=(',',':')))
with open('院落出入口.csv','w',encoding='utf-8-sig',newline='')as f:
 w=csv.writer(f);w.writerow(['编号','街区或院落参考','样式','东向 X 米','南向 Z 米','净宽(米)','设岗亭','位置依据'])
 for i,(x,z,_,gap,t,_,s)in enumerate(gates):
  w.writerow([i+1,gateid[i],['住宅','街巷','单位','学校'][t],x,z,gap,'是'if s else '否','院落参照地图，开口按模型推绘'if gateid[i] else '楼距和道路推绘'])
