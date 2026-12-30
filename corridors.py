"""主城楼间改线。保留上轮路形及断点用于前后对比，楼廓保持原位。"""
from pathlib import Path
import json, math, realign, csv, links as phase7, shore, south_access
from shapely import LineString, Point, hausdorff_distance
data=json.loads(Path('data/before/corridors-V.json').read_text())
updates={int(k):v for k,v in data['roads'].items()}
# Only narrow the affected spans. The remaining approaches retain their width.
narrow={5:(0,5,3.8),24:(1,4,4.1),27:(0,11,4.2),30:(0,-1,3.5),46:(2,-1,4.1)}
narrow.update(phase7.narrow)
narrow.update(south_access.narrow)
def fit(safe,remap):
 for j,row in updates.items():
  r=safe[j]
  assert (r['name'],r['w'],r['p'])==(row['name'],row['w'],row['old']),j
  r['p']=row['p']
  g=LineString(r['p'])
  assert g.is_simple and g.hausdorff_distance(LineString(row['old']))<21,j
  r['source']='原描线结合固定楼廓和园路推定，需实景复核'
 # No changes to surveyed marker points. Estimate positions on recalibrated approaches.
 for j,title,reverse in [(27,'县医院老院区西北口',False),(30,'县医院老院区西侧',True)]:
  t=LineString(safe[j]['p'][::-1] if reverse else safe[j]['p'])
  pos=15 if reverse else 10.5
  q=t.interpolate(pos);u=t.interpolate(pos-4);v=t.interpolate(pos+4)
  remap[title]=[round(q.x,3),round(q.y,3),v.x-u.x,v.y-u.y]
def spans(safe):
 for j,r in enumerate(safe):
  if j==38:
   yield {**r,'p':south_access.data['north']}
  if j==88:
   yield from phase7.split(r)
   continue
  if j==6:
   yield from realign.spans(r)
   continue
  if j not in narrow:
   yield r
   continue
  a,b,w=narrow[j];p=r['p']
  if b<0:b+=len(p)
  assert 0<=a<b<len(p)
  if a:yield {**r,'p':p[:a+1]}
  yield {**r,'p':p[a:b+1],'w':w}
  if b<len(p)-1:yield {**r,'p':p[b:]}

def crosscheck(a,idx,blocks,review,table):
 # Compare area overlap to the same reference feature in both positions.
 from shapely import Polygon,STRtree
 fs=json.loads(Path('data/district/footprints.geojson').read_text())['features']
 x0,z0=a['info']['origin'];mx,mz=a['info']['scale']
 shell=[]
 for f in fs:
  rings=[[(mx*(x-x0),mz*(z-z0)) for x,z in r]for r in f['geometry']['coordinates']]
  shell.append(Polygon(rings[0],rings[1:]))
 ix=STRtree(shell);rows=[];flag={}
 with open('data/district/建筑索引.csv',encoding='utf-8-sig') as f:
  by_id={'D'+v['序号']:v['标识'] for v in csv.DictReader(f) if v['来源']=='公开轮廓'}
 for sid in dict.fromkeys(data['high']+realign.restored):
  item=review['changes'][sid]
  g=blocks[idx.index(sid)];old=Polygon(item['old'])
  def score(j,b):
   h=shell[j]
   return b.intersection(h).area/b.union(h).area
  hits=set(ix.query(old,predicate='intersects'))|set(ix.query(g,predicate='intersects'))
  ref=max(hits,key=lambda j:max(score(j,b) for b in (old,g)),default=None)
  prev,now=[round(score(ref,b)*100,1) if ref!=None else 0 for b in (old,g)]
  note='旧位置与公开轮廓吻合，先核路位' if prev>=70 and now<50 else '没有相交的公开轮廓' if ref==None else '重叠不足，无法确认楼位'
  label=fs[ref]['properties']['id'] if ref!=None else ''
  if sid in realign.restored:
   assert now>=98 and now>prev and ref is not None,(sid,prev,now)
   assert by_id[sid]==fs[ref]['properties']['id'],sid
   note='已按公开轮廓复位' if sid=='D353' else '已按公开轮廓复位，支路绕行'
  rows.append([sid,item['shift'],prev,now,note,label,round(g.centroid.x,2),round(g.centroid.y,2)])
  flag[sid]=dict(note=note,prev=prev,now=now,p=list(shell[ref].exterior.coords) if ref!=None else [])
 table('大位移楼体原图复核',['模型号','最近一次调整m','调整前与参考轮廓交并比%','现位置与参考轮廓交并比%','复核意见','同一参考轮廓ID','中心向东m','中心向南m'],rows)
 review['priority']=flag

def report(match,last,intervals,review,safe,routes,table,baseline,before7,before8,before9):
 for prior,axes in [(data['prior'],last),(realign.data['prior'],baseline),(phase7.data['prior'],before7),(shore.data['prior'],before8),(south_access.data['prior'],before9)]:
  matches=[]
  for i,(name,w,path) in enumerate(prior,1):
   j,u,v=match(name,path,axes)
   related=[str(n) for n,(k,a,b) in enumerate(intervals,1) if j==k and min(v,b)>max(u,a)]
   matches.append([i,name,w,'仍有待核段' if related else '模型已接通','、'.join(related)])
  assert {int(x) for m in matches for x in m[4].split('、') if x}==set(range(1,len(intervals)+1))
  table(f'本轮{len(prior)}段对照',[f'初始{len(prior)}段编号','片区','当时待核m','当前模型处理','现待核号'],matches)
 shifts=[];adjusted={}
 for j,row in south_access.patch.items():
  error=south_access.offset(j)
  name=row['name']
  adjusted[name]=max(error,adjusted.get(name,0))
  shifts.append([name,j,safe[j]['w'],narrow[j][2] if j in narrow else safe[j]['w'],error,south_access.notes[j]])
 table('本轮改线路段',['片区','描线索引','原宽m','最窄处估宽m','相对上轮描线最大偏差约m','提示'],shifts)
 prior=south_access.data['prior']
 for zone in review['zones']:
  name=zone['name']
  zone['last']=sum(n==name for n,w,p in prior)
  zone['delta']=round(sum(LineString(r['p']).length for r in routes if r['name']==name)-south_access.data['zones'][name],1) or 0
  zone['offset']=adjusted.get(name,0)
 review['prior']=prior
 review['previousAxes']=[q['old'] for q in realign.patch.values()]
 review['phase7Axes']=[q['old']for q in phase7.patch.values()]
 review['oldPaths']=[]
 review['oldAxes']=[q['old'] for q in south_access.patch.values()]
 review['edits']=[dict(name=q['name'],id=j,pts=([safe[39]['p'][-1]] if j==40 else [])+q['p'],width=narrow[j][2] if j in narrow else q['w'],note=south_access.notes[j],offset=south_access.offset(j)) for j,q in south_access.patch.items()]
 print('本轮待核',len(prior),'→',len(intervals),'旧段接通',sum(not q[4] for q in matches),'净增m',round(sum(LineString(r['p']).length for r in routes)-south_access.data['length'],1))
