"""街区校绘。模型米制。保留上轮楼廓、原始层数和手描道路作为对照。"""
import json,math,corridors,realign,links,shore,south_access
from pathlib import Path
from shapely import Polygon,LineString,Point,union_all,STRtree
from shapely.affinity import translate
ref=json.loads(Path('data/before/streets-IV.json').read_text())
remap=ref['gates']
reshaped={'D1489','D1573','D1575','C510'}
def fit(safe,idx,blocks,refs,info,moved,water):
 for key,r in ref['roads'].items():
  q=safe[int(key)]
  assert q['p']==r['old'] and q['name']==r['name'],key
  q['p']=r['p']
  assert line(q).is_simple and line(q).hausdorff_distance(LineString(r['old']))<12,(key,q['name'])
  q['source']='百度描线结合楼间距调整'
 for sid,row in ref['blocks'].items():
  j=idx.index(sid)
  _,_,b,k=refs[j]
  g=blocks[j];new=Polygon(row['p'])
  assert g.equals_exact(Polygon(row['old']),.00001),sid
  if sid in realign.restored:
   # The existing original mesh, including roof and floors, is still intact.
   info[j][2]='按公开轮廓复位'
   continue
  assert new.is_valid and new.exterior.is_ccw==g.exterior.is_ccw and not new.intersects(water),sid
  assert abs(new.area-g.area)<.001,sid
  x,z=[round(t-u,6) for t,u in zip(new.centroid.coords[0],g.centroid.coords[0])]
  if sid not in reshaped:assert translate(g,x,z).equals_exact(new,.00001),sid
  b[k]=row['p'];blocks[j]=new
  meta=b[6] if k else b[3] if b[2]=='old' else b[3][2]
  if isinstance(meta,list) and len(meta) in (3,5):
   if sid=='C510':meta[:2]=[-211.55,48.7]
   else:meta[:2]=[round(meta[0]+x,4),round(meta[1]+z,4)]
  prior=next((q for q in moved if q[0]==sid),None)
  if prior:
   x+=prior[1];z+=prior[2];moved.remove(prior)
  moved.append([sid,round(x,3),round(z,3),round(math.hypot(x,z),2)])
  info[j][2]='整栋等面积校形' if sid in reshaped else '整栋平移'
def line(q):return LineString(q['p'])


def report(idx,blocks,refs,gap,safe,routes,excluded,reasons,table):
 # Match stretches to their own digitised street and arclength, not a nearby parallel road.
 before9=[LineString(south_access.patch.get(j,{}).get('old',q['p'])) for j,q in enumerate(safe)]
 before8=[LineString(shore.patch[j]['old']) if j in shore.patch else before9[j] for j in range(len(safe))]
 before7=[LineString(links.patch[j]['old']) if j in links.patch else before8[j] for j in range(len(safe))]
 baseline=[LineString(realign.patch[j]['old']) if j in realign.patch else before7[j] for j in range(len(safe))]
 last=[LineString(corridors.updates[j]['old']) if j in corridors.updates else baseline[j] for j in range(len(safe))]
 previous=[LineString(ref['roads'][str(j)]['old']) if str(j) in ref['roads'] else last[j] for j in range(len(safe))]
 current=[line(r) for r in safe]
 def match(name,path,curves):
  shape=LineString(path)
  j=min((k for k,q in enumerate(safe) if q['name']==name),
        key=lambda k:shape.difference(curves[k].buffer(.002)).length)
  curve=curves[j]
  assert shape.difference(curve.buffer(.002)).length<.01,(name,j)
  m=curve.project(shape.interpolate(.5,normalized=True))
  return j,(m-shape.length/2)/curve.length,(m+shape.length/2)/curve.length
 tree=STRtree(blocks)
 held=[];intervals=[];details=[]
 for n,((name,w,path),why) in enumerate(zip(excluded,reasons),1):
  j,start,end=match(name,path,current);intervals.append((j,start,end))
  nearby=sorted([idx[t] for t in tree.query(LineString(path),predicate='dwithin',distance=safe[j]['w']/2+1.16)])
  proof='核对桥面或河岸通道' if '河岸' in why else '核对步行区边界及车辆通行' if '园路' in why else '需航拍或总平图确认楼间通道' if nearby else '需确认两端与相邻街巷连接'
  if why.startswith('已有路面'):proof='核对路口转向和通行关系，勿重复铺路'
  held.append([n,name,w,why,'、'.join(nearby),proof,*[round(t,2)for t in (*path[0],*path[-1])]])
  details.append([why,nearby,proof])
 table('全城待核定位',['待核号','片区','约长m','原因','邻近模型','复核依据需求','起点东m','起点南m','终点东m','终点南m'],held)
 records=[]
 for i,(name,w,path) in enumerate(ref['missing'],1):
  j,start,end=match(name,path,previous)
  related=[str(n) for n,(k,a,b) in enumerate(intervals,1) if j==k and min(end,b)>max(start,a)]
  records.append([i,name,w,'仍有待核段' if related else '已接通或改线接通','、'.join(related),*[round(t,2) for t in (*path[0],*path[-1])]])
 table('全城原路段逐段对照',['原序号','片区','原待核约长m','按同条道路相对里程对照','本轮待核号','起点东m','起点南m','终点东m','终点南m'],records)
 assert {int(i) for row in records for i in row[4].split('、') if i}==set(range(1,len(held)+1))
 zones=[];summary=[]
 for name,before in ref['oldLengths'].items():
  old=[LineString(p)for n,w,p in ref['missing'] if n==name]
  bound=union_all(old).bounds
  axes=[line(r) for r in routes if r['name']==name]
  placed=sum(q.length for q in axes)
  todo=[i for i,row in enumerate(excluded)if row[0]==name]
  heldlen=sum(excluded[t][1]for t in todo)
  summary.append([name,len(old),len(todo),round(heldlen,1),round(before,1),round(placed,1),round(placed-before,1) or 0])
  zones.append(dict(name=name,bounds=bound,added=round(placed-before,1) or 0,todo=todo,prior=len(old)))
 table('全城街区复核',['片区','初始待核段数','本轮待核段数','待核约长m','初始支路中心线m','现支路中心线m','累计净增m','上轮待核段数','本轮净增m'],
       [row+[sum(r[0]==row[0]for r in south_access.data['prior']),round(sum(line(q).length for q in routes if q['name']==row[0])-south_access.data['zones'][row[0]],1) or 0]for row in summary])
 buildings=[];changes={}
 for sid,row in ref['blocks'].items():
  j=idx.index(sid);g=blocks[j];old=Polygon(row['p'] if sid in realign.restored else row['old']);_,_,b,k=refs[j]
  f=b[2] if k else b[1]
  move=round(g.centroid.distance(old.centroid),2)
  src={'base':'公开轮廓','fill':'补绘','review':'校绘','inferred':'推绘'}.get(row['source'],row['source'])
  prior=Polygon(row['old'] if sid in shore.data['priorBuildings'] else row['p'])
  assert g.equals_exact(prior,.00001),sid
  changes[sid]=dict(old=list(old.exterior.coords)[:-1],shift=move,source=src,latest=False,phase7=sid in links.data['restore'],restored=sid in realign.restored)
 table('全城本轮楼体调整',['编号','来源','调整方式','相对上轮位移m','原占地㎡','现占地㎡','层数','墙脚距车道m','校核提示'],buildings)
 total=sum(line(r).length for r in routes)-sum(line(r).length for r in ref['oldRoutes'])
 print('街区',len(zones),'原待核',len(records),'仍待核',len(held),'净增m',round(total,1),'本轮复位楼体',len(buildings),'待核长度m',round(sum(q[2]for q in held),1))
 result=dict(zones=zones,changes=changes,missing=ref['missing'],details=details)
 corridors.report(match,last,intervals,result,safe,routes,table,baseline,before7,before8,before9)
 return result


def heights(blocks,allVol,raster,table):
 # Same local 10 m cell centres and 3-cell threshold as the sample areas.
 # This historical raster is a check, never a reason to change a floor count.
 from statistics import median
 rows=[];samples={}
 for g,(sid,_,_,_,_,area,f,h,vol,*_) in zip(blocks,allVol):
  if h=='':continue
  x,z,X,Z=g.bounds
  points=[float(raster[i,j]) for i in range(max(0,math.ceil((z+1995)/10)),min(len(raster),math.floor((Z+1995)/10)+1))
          for j in range(max(0,math.ceil((x+2995)/10)),min(raster.shape[1],math.floor((X+2995)/10)+1))
          if math.isfinite(raster[i,j]) and g.contains(Point(j*10-2995,i*10-1995))]
  mid=round(median(points),2) if points else None
  delta=round(h-mid,2) if points else None
  check='样本不足' if len(points)<3 else '层数待核' if abs(delta)>5 else '估算'
  rows.append([sid,area,f,h,vol,round(g.area*3.08,2),len(points),mid,delta,check,'是' if sid in ref['blocks'] else ''])
  samples[sid]=[len(points),mid,check]
 table('全城楼高与体积复核',['模型编号','占地㎡','层数','模型主体高m','估算主体体积m³','增减一层影响m³','2020年CNBH有效样本数','栅格中位高m','模型高减中位高m','提示','历史调整平面'],rows)
 for group in [rows,[row for row in rows if row[-1]]]:
  print('普通楼体高度比对',len(group),'样本不足',sum(row[-2]=='样本不足' for row in group),'层数待核',sum(row[-2]=='层数待核' for row in group))
 return samples
