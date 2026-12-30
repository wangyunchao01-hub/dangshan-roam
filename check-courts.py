"""Validate the rendered precincts, using the same flat metre grid as lanes."""
import json, math
from pathlib import Path
from shapely import Polygon, LineString, STRtree, union_all, Point
from court_adjust import grove,games
a,d,l,c=[json.loads(Path('src',n+'.json').read_text()) for n in ('data','district','lanes','compounds')]
B=[Polygon(t[0])for t in d['bld']]+[Polygon(t[1])for t in a['bld']]+[Polygon(a['mall'])]
lanes=[LineString(r['p'])for r in l['roads']]
street=STRtree(lanes)
def surface(k):return union_all([Polygon(q[0],q[1:])for q in l[k]])
road=surface('asphalt')
actual=surface('residential').union(surface('trunk'))
assert actual.is_valid and actual.symmetric_difference(road).area<road.area*.0002
for r in lanes:assert actual.covers(r)
for space in [grove,games,Polygon([(-1130,231),(-1070,231),(-1070,261),(-1130,261)])]:
 assert space.disjoint(actual) and all(space.disjoint(q)for q in B)
walls=[LineString([(x,z),(u,v)]) for x,z,u,v,k in c['walls']]
w=union_all(walls)
assert w.distance(actual)>1.1
assert w.distance(union_all(B))>.35
assert len(c['stops'])==len(set(x[0]for x in c['stops']))
for x,z,a,width,k,label,side in c['gates']:
 assert w.distance(Point(x,z))>width/2-.2
near=sum(q.distance(lanes[street.nearest(q)])<=20 for q in B)
print('20 米内可找到社区支路的模型底座',near,'/',len(B),'，墙体中心离路面最近 %.2f m'%w.distance(actual))
