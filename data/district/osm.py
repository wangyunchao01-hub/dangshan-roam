# Run from project root after downloading Geofabrik anhui-latest.osm.pbf to work/ext/anhui.pbf
import osmium,json
class City(osmium.SimpleHandler):
 def __init__(self):super().__init__();self.out=[]
 def way(self,w):
  if not w.nodes or not w.nodes[0].location.valid():return
  a=w.nodes[0].location
  if not 116.16 < a.lon <116.51 or not 34.22<a.lat<34.65:return
  if not any(116.31<n.lon<116.38 and 34.395<n.lat<34.45 for n in w.nodes):return
  if not any(k in w.tags for k in ('highway','waterway','natural','water','railway','leisure','landuse','place','tourism','building')):return
  self.out.append([w.id,dict(w.tags),[[n.lon,n.lat] for n in w.nodes]])
w=City();w.apply_file("work/ext/anhui.pbf",locations=True)
with open('data/district/ways.json','w')as f:json.dump(w.out,f,ensure_ascii=False,separators=(',',':'))
