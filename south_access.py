"""第九轮。道北路一带的支路和步行接驳，沿用既有楼体及门位。"""
import json
from pathlib import Path
from shapely import LineString, Point, box, union_all, hausdorff_distance

data=json.loads(Path('data/before/access-IX.json').read_text())
patch={int(i):r for i,r in data['roads'].items()}
narrow={41:(13,26,3.1),53:(2,9,3.8)}
# Only the illustrative pitch north of Daobei Rd moves. Both fields are 59 x 29 m.
courts=[[-1100,246],[-129.5,708]]
reserve=[box(-1130,231,-1070,261),box(-159,693,-100,723)]
pitches=union_all([box(x-29.5,z-14.5,x+29.5,z+14.5) for x,z in courts])
notes={38:'西口在楼南横接东支，原北段保留为尽端，未贯穿两栋楼',
       40:'西支沿楼南接南口，西北口与南口之间只接步道',
       41:'东绕楼角，局部按单车通行推定，走向待核',
       53:'示意球场整体东移 2 米，保留球场尺寸，西侧单车通行'}

def geometry(j):
 parts=[LineString(patch[j]['p'])]
 if j==38:parts.append(LineString(data['north']))
 return union_all(parts)

def offset(j):
 return round(hausdorff_distance(geometry(j),LineString(patch[j]['old']),densify=.002),2)

def fit(safe,p,foot,water):
 for j,row in patch.items():
  r=safe[j]
  assert (r['name'],r['w'],r['p'])==(row['name'],row['w'],row['old']),j
  assert row['p'][-1]==r['p'][-1] and (j==40 or row['p'][0]==r['p'][0])
  assert LineString(row['p']).is_simple and offset(j)<{38:28.1,40:7,41:24,53:3.1}[j],j
  assert geometry(j).distance(water)>r['w']/2+1.03,j
  r.update(p=row['p'],source='按原描线和楼间净距推定，现场道路与车辆通行待核')
 # Preserve the upper cul-de-sac. The two approaches share one T node.
 assert data['north'][1:4]==patch[38]['old'][1:4]
 assert data['north'][-1]==safe[38]['p'][-2]
 # Compute the junction before rounding. Re-clipping a four-decimal end
 # can otherwise produce a second spur a fraction of a millimetre long.
 arm=LineString(safe[39]['p'][-2:]).difference(foot.buffer(safe[39]['w']/2+1.16,quad_segs=6))
 junction=list(arm.coords[0])
 assert [round(t,4) for t in junction]==safe[40]['p'][0]
 safe[40]['p']=[junction,*safe[40]['p'][1:]]
 assert reserve[1].distance(foot)>.3
 p['connections']=[*p['connections'],*data['walks']]
 # End the west school landing square to the touchline. Keep its two ends fixed.
 name,label,w,pts=p['connections'][4]
 assert pts==[[-1133.36,255.6469],[-1129.5,256.15]]
 p['connections'][4]=[name,label,w,[pts[0],[-1131.32,256.15],pts[1]]]
 for _,label,w,pts in data['walks']:
  line=LineString(pts)
  assert line.is_simple and line.distance(foot)>w/2+.25,label

def check(lanes,foot,table):
 from shapely import Polygon
 asphalt=union_all([Polygon(o,h) for o,*h in lanes['asphalt']])
 walk=union_all([Polygon(o,h) for o,*h in lanes['sidewalk']])
 axes=union_all([LineString(r['p']) for r in lanes['roads']])
 assert reserve[1].disjoint(asphalt.union(walk))
 assert pitches.intersection(asphalt.union(walk)).area==0
 for j in patch:
  assert geometry(j).difference(axes.buffer(.001)).length<.01,j
 rows=[]
 for k,(name,label,w,pts) in enumerate(data['walks']):
  line=LineString(pts)
  assert axes.distance(Point(pts[0]))<.001
  if k==0:assert axes.distance(Point(pts[-1]))<.001
  else:assert pts[-1]==data['prior'][16][2][-1]
  assert line.buffer(w/2-.002,cap_style='flat').difference(walk.union(asphalt)).area<.001
  assert axes.buffer(1).intersection(line).length<4
  rows.append([name,label,w,round(line.length,2),round(line.distance(foot)-w/2,2),'仅模型步行，未纳入车辆导航'])
 table('道北路楼间步行复核',['片区','位置','步行估宽m','长度m','步道边至楼体最小净距m','说明'],rows)
 print('道北路楼间步行复核',rows)
