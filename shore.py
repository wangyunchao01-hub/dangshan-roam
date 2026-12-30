"""Keep mapped streets separate from generated paths and waterfront amenities."""
import json
from pathlib import Path
from shapely import Polygon,LineString,Point,box,union_all,hausdorff_distance
from shapely.affinity import rotate
data=json.loads(Path('data/before/shore-VIII.json').read_text())
patch={int(i):v for i,v in data['roads'].items()}
def offset(i):
 q=patch[i]
 return round(hausdorff_distance(LineString(q['old']),LineString(q['p']),densify=.005),2)
def fit(safe,p,water,foot,faces,islets):
 # align.water conservatively reserves the entire river, including the islands.
 island=Polygon(islets[1])
 for i,r in patch.items():
  target=safe[i]
  assert (target['name'],target['w'],target['p'])==(r['name'],r['w'],r['old'])
  assert LineString(r['p']).is_simple and offset(i)<6,i
  assert LineString(r['p']).distance(water)>r['w']/2+1.03,i
  if r['p']!=r['old']:
   target.update(p=r['p'],source='百度描线结合楼间净距、步道宽度推定')
 for k,v in data['paths'].items():
  i=int(k)
  if v['old'] is None:
   assert i==len(p['paths'])
   p['paths'].append(v['new'])
  else:
   assert p['paths'][i]==v['old']
   p['paths'][i]=v['new']
  kind,l,w=v['new'];g=LineString(l)
  assert g.is_simple and g.distance(foot)>w/2,i
  if i==63:
   assert island.contains(g.buffer(w/2))
   assert l[0]==p['paths'][9][1][-1] and l[-1] in p['paths'][7][1]
  elif kind!=3:assert g.distance(water)>w/2,i
 # Shorten only the overland lead-in. Shore openings, posts and water span stay fixed.
 old=union_all([Polygon(r[0],r[1:]) for r in p['deck']])
 landing=p['paths'][9][1][0]
 assert landing in p['paths'][6][1] and landing==[73.5,-425]
 cut=box(64,-427,landing[0],-423)
 assert cut.disjoint(water) and old.intersection(cut).area>20
 p['deck']=faces(old.difference(cut))
 current=union_all([Polygon(r[0],r[1:]) for r in p['deck']])
 assert old.symmetric_difference(current).disjoint(water)
 for k,(src,dst) in data['props'].items():
  assert p['objects'][int(k)]==src and src[0]==dst[0]
  p['objects'][int(k)]=dst
 p['info']['length']=[round(sum(LineString(l).length for t,l,w in p['paths'] if t==n)) for n in range(5)]
 p['connections']=data['walks']
def landings(p,foot,water,surface):
 aprons=[]
 for name,label,w,l in p['connections']:
  g=LineString(l).buffer(w/2,cap_style='flat')
  assert g.disjoint(foot) and g.disjoint(water) and g.intersects(surface),label
  aprons.append(g)
 return union_all(aprons)
def finish(p,surface,walk,foot,water,table):
 # Check the actual pavement polygons. The three pedestrian crossings reuse asphalt.
 trails=union_all([LineString(l).buffer(w/2)for k,l,w in p['paths']])
 apron=surface.union(walk)
 for j,r in patch.items():
  assert surface.buffer(.005).covers(LineString(r['p'])),j
 rows=[]
 for name,label,w,l in p['connections']:
  g=LineString(l)
  assert g.difference(apron.buffer(.01)).length<.02,label
  rows.append([name,label,w,round(g.length,2),round(surface.intersection(g).length,2),*l[0],*l[-1],'模型步行接驳，现场待核'])
 table('河岸与场地步行接驳',['片区','位置','估宽m','步行长度m','利用原路面m','起点东m','起点南m','终点东m','终点南m','说明'],rows)
 for k in data['props']:
  kind,x,z,a=p['objects'][int(k)]
  dx,dz=(.96,.37) if kind=='bench' else (.225,.225)
  prop=rotate(box(x-dx,z-dz,x+dx,z+dz),a,use_radians=True)
  assert all(prop.disjoint(t)for t in (foot,water,apron,trails)),(k,kind)
 # Remove foliage only around affected runs. Tree indices are shared with physics.
 sweep=union_all([LineString(v['new'][1]).buffer(v['new'][2]/2+.45)for v in data['paths'].values()]+[Point(p['objects'][int(k)][1:3]).buffer(1.55)for k in data['props']])
 local=union_all([LineString(q['p']).buffer(7)for q in patch.values()]+[LineString(l).buffer(4) for _,_,_,l in p['connections']])
 foliage=union_all([sweep,local.intersection(apron)])
 p['flowers']=[v for v in p['flowers'] if foliage.distance(Point(v[:2]))>1.48]
 print('步行接驳',len(rows),'木栈道水上轮廓保持，迁移设施',len(data['props']),'原路位接通',sum(v['old']==v['p'] for v in patch.values()))
 return sweep
