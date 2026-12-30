"""用建筑索引核对楼位。调整支路，保留整栋及屋顶元数据。"""
import json,csv,math,links
from pathlib import Path
from shapely import LineString,Polygon,hausdorff_distance
data=json.loads(Path('data/before/realign-VI.json').read_text())
patch={int(k):v for k,v in data['roads'].items()}
restored=data['restore']+links.data['restore']
def fit(safe,remap):
 for j,row in patch.items():
  r=safe[j]
  assert r['name']==row['name'] and r['p']==row['old'],j
  r['p']=row['p']
  assert LineString(r['p']).is_simple,j
  r['source']='依据已有地图描线、楼廓和净距推定'
 # Road 6 shares a 14 m section with 5. The northern approaches of 6 and
 # 7 converge into one drive. At the south end road 10 connects both legs.
 assert safe[5]['p'][10:12]==safe[6]['p'][7:5:-1]
 assert safe[7]['p'][0]==safe[6]['p'][6] and safe[6]['p'][-1] in safe[10]['p']
 east=safe[65]['p']
 assert east[-2]==[894.443,271.945]
 # The gate sits on a bend. Use the bisector of the inbound and
 # outbound unit vectors, independent of the two segment lengths.
 def unit(a,b):
  return [(v-u)/math.dist(a,b) for u,v in zip(a,b)]
 dx,dz=[u+v for u,v in zip(unit(east[-1],east[-2]),unit(east[-2],east[-3]))]
 angle=math.atan2(dz,dx)
 remap['东升国际东口']=[*east[-2],math.cos(angle),math.sin(angle)]
def spans(r):
 # Exclude the shared leg from rendering, navigation and statistics.
 assert r['name']=='时代广场' and r['p']==patch[6]['p']
 yield {**r,'p':r['p'][:7]}
 yield {**r,'p':r['p'][7:]}

def offsets(j):
 row=patch[j];p=row['p'];prior=row['old']
 if j==7:p=patch[6]['p'][:6]+p
 if j==6:
  # Compare the whole driving path through the shared junction.
  cross=LineString(patch[7]['p']).intersection(LineString(patch[10]['p']))
  p=p+[cross.coords[0]]+patch[7]['p'][2:5]
 return round(hausdorff_distance(LineString(p),LineString(prior),densify=.01),2)
