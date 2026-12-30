"""第七轮楼位和支路。使用上一轮的独立描线与断段做里程对照。"""
import json
from pathlib import Path
from shapely import LineString, hausdorff_distance
data=json.loads(Path('data/before/links-VII.json').read_text())
patch={int(k):v for k,v in data['roads'].items()}
# Only the approaches between the indicated nodes are single-width pinch points.
narrow={16:(2,5,4.0),19:(3,8,3.9),43:(3,9,3.8),55:(1,4,4.1)}
def offset(j):
 q=patch[j]
 return round(hausdorff_distance(LineString(q['old']),LineString(q['p']),densify=.01),2)
def fit(safe,remap):
 for j,q in patch.items():
  r=safe[j]
  assert (r['name'],r['w'],r['p'])==(q['name'],q['w'],q['old']),j
  assert LineString(q['p']).is_simple and offset(j)<18,j
  r.update(p=q['p'],source='按原描线、公开轮廓及通行净距推定，需实景复核')
 p=lambda j:safe[j]['p']
 assert p(43)[2]==p(44)[0]
 assert p(88)[1:7]==p(74)[12:18]
 for j,k in [(191,5),(192,7),(193,8),(194,10),(195,12)]:
  assert p(187)[k] in p(j),j
 # Approach marker only. The mapped gates remain in place.
 remap['民族学校南侧']=[*p(55)[3],.18,-19.8]
def split(r):
 # Spring Garden already has this part of the ring. Only emit the two branches.
 yield {**r,'p':r['p'][:2]}
 yield {**r,'p':r['p'][6:]}
