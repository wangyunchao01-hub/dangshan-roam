import json,osmium,sys
class Extract(osmium.SimpleHandler):
 def __init__(self):
  super().__init__();self.d=[]
 def way(self,w):
  if not w.nodes or not w.nodes[0].location.valid():return
  p=w.nodes[0].location
  if not 116.30 <p.lon<116.38 or not 34.39<p.lat<34.45:return
  if not any(116.334<n.lon<116.356 and 34.419<n.lat<34.434 for n in w.nodes):return
  self.d.append([w.id,dict(w.tags),[[n.lon,n.lat] for n in w.nodes]])
e=Extract()
e.apply_file("work/anhui.pbf",locations=True)
json.dump(e.d,open('work/ways.json','w'),ensure_ascii=False)
for id,tags,pts in e.d: print(id,tags.get('name',''),tags.get('highway',tags.get('natural',tags.get('waterway',''))),tags.get('oneway',''),len(pts),pts[0],pts[-1])
