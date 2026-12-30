"""Derive a separate hardscape layer without changing the source street survey.
Run from project root with Shapely 2.1+ after changing the street/park layers.
"""
import json
from pathlib import Path
from shapely import Polygon,Point,box,union_all,orient_polygons,get_parts,prepare
def load(k):return json.loads(Path('src',k+'.json').read_text())
d,p,l,city=[load(k) for k in ('district','parks','lanes','data')]
def merged(rings):return union_all([Polygon(r[0],r[1:]) for r in rings])
def parts(g):
 for q in get_parts(g):
  if q.geom_type=='Polygon' and q.area>.0001:yield orient_polygons(q)
  elif q.geom_type in ('MultiPolygon','GeometryCollection'):yield from parts(q)
def coords(r):return [[round(x,6),round(z,6)] for x,z in list(r.coords)[:-1]]
def rings(g):return [[coords(q.exterior)]+[coords(h) for h in q.interiors] for q in parts(g)]
# Esri World Imagery, local surveyed control grid [-175,-705]..[485,-151].
# Trace pavement. Exclude gardens, islands, the red track and the sports court.
def jt(*p):return Polygon([(-175+u*.5,-705+v*.5) for u,v in p])
def cut(*items):return union_all(items)
trace=cut(
 jt((250,30),(365,19),(489,43),(543,88),(552,344),(487,456),(483,566),(450,580),(301,582),(264,487)),
 jt((530,63),(624,90),(643,111),(628,258),(677,274),(668,298),(591,292),(578,321),(534,338)),
 jt((627,105),(702,128),(702,182),(628,175)),
 jt((543,265),(593,265),(589,339),(527,383),(479,453),(481,318)),
 jt((350,47),(399,44),(399,88),(353,88)),
 jt((171,61),(257,40),(249,168),(179,172)),
 jt((798,162),(910,213),(880,258),(848,274),(802,265),(782,243)),
 jt((1158,454),(1317,531),(1301,622),(1241,683),(1213,660),(1212,589),(1169,570),(1114,584),(1088,556)),
 jt((623,423),(722,422),(719,532),(705,548),(659,560),(620,511)),
 jt((1155,798),(1260,793),(1259,875),(1178,821))
)
# Preserve planting islands and deliberate trees between parking aisles.
keep=cut(jt((398,27),(465,36),(466,72),(403,70)),jt((647,180),(700,180),(694,257),(645,259)),
 *[jt((554,v),(623,v+3),(623,v+9),(554,v+6)) for v in (122,162,203,241)])
trace=trace.difference(keep)
dry=Polygon(d['bounds'],[city['river'],*d['creek']])
ground=dry.union(Polygon(city['land'],[city['pond']])).union(union_all([Polygon(a) for a in city['islets']]))
# The waterfront in the model deviates locally from the image. Always use
# the in-game water boundary and leave both bridge decks in their own layer.
protected=union_all([merged(l['asphalt']),merged(l['sidewalk']),merged(p['plazas']),merged(d['plaza']),merged(p['deck'])])
court=trace.intersection(ground.buffer(-.45)).difference(protected.buffer(.025))
court=court.simplify(.009)
# The old verge builder assumed all 15 m driveway buffers were planted.
# Reassess only low-index courtyards, requiring multiple interior samples
# and an adjacent building. Never infer this change inside a park.
buildings=union_all([Polygon(b[0]) for b in d['bld']]).buffer(13)
prepare(buildings)
def green(x,z):return d['green'][max(0,min(219,int((z+1200)/10)))][max(0,min(269,int((x+1500)/10)))]
def low(poly):
 if poly.area<25 or poly.area>1350 or not buildings.intersects(poly):return False
 x0,z0,x1,z1=poly.bounds
 samples=[green(x,z) for x in range(int(x0)+1,int(x1),4) for z in range(int(z0)+1,int(z1),4) if poly.contains(Point(x,z))]
 return len(samples)>=4 and sum(k<=23 for k in samples)/len(samples)>=.85 and max(samples)<49
result={'courts':rings(court),'yield':{},'remove':{}}
# Narrow structural joints in the two open pedestrian aprons. Clip to
# their kerbs, retaining access to the retail buildings and parking aisles.
front=cut(box(-15,-542,98,-485),box(-5,-649,99,-628)).intersection(court)
bands=cut(*[box(x,-651,x+.28,-481) for x in range(-9,99,9)],
          *[box(-15,z,99,z+.28) for z in range(-649,-484,9)])
result['joints']=rings(front.intersection(bands))
new=[]
for key in ['yards','lawn']:
 changes={}
 for i,item in enumerate(p[key]):
  poly=Polygon(item[0],item[1:])
  if key=='yards' and low(poly) and not poly.intersects(trace):
   new.append(poly);changes[i]=[];continue
  if poly.intersects(court):changes[i]=rings(poly.difference(court))
 result['yield'][key]=changes
result['paved']=rings(union_all(new))
newPaving=union_all([court,*new]);prepare(newPaving)
for k,items,n in [('yard',p['trees'],1),('flowers',p['flowers'],0),('trees',d['trees'],0),('furniture',city['decor'],1)]:
 removed=[]
 for i,t in enumerate(items):
  if k=='furniture' and t[0] not in ['tree','park','willow']:continue
  x,z=t[n:n+2]
  if newPaving.contains(Point(x,z)):removed.append([x,z])
 result['remove'][k]=removed
print('Jiatai',round(court.area),'m². Elsewhere',len(new),'yards',round(sum(x.area for x in new)),'m²')
print('Removed from paving:',{k:len(v)for k,v in result['remove'].items()})
for name,layer in [('drive',l['asphalt']),('walk',l['sidewalk']),('water',[])]:
 conflict=merged(result['courts']+result['paved']).intersection(merged(layer)).area if layer else newPaving.difference(ground).area
 print(name,conflict)
 assert conflict<.01
Path('src/civic-ground.json').write_text(json.dumps(result,separators=(',',':'))+'\n')
