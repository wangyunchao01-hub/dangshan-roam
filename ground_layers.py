"""Assign each square metre of the exported city ground to one surface."""
from shapely import polygonize,point_on_surface,contains,coverage_union_all,prepare,get_parts,union_all
from itertools import combinations

def partition(surface,trunk,walk,platform,plaza,lawn,yards):
 # Node all shared edges once. Separate clipping at 1 mm can otherwise put
 # the snap point on only one copy of a long boundary, leaving thin slivers.
 layers=(surface,trunk,walk,platform,plaza,lawn,yards)
 lines=union_all([g.boundary for g in layers],grid_size=.001)
 cells=get_parts(polygonize(get_parts(lines)))
 pts=point_on_surface(cells)
 for g in layers:prepare(g)
 drive,primary,*others=[contains(g,pts) for g in layers]
 # Match the existing drawing heights, with driveways taking precedence.
 masks=[drive,drive & primary,drive & ~primary]
 used=drive.copy()
 for mask in others:
  masks.append(mask & ~used)
  used|=mask
 return [coverage_union_all(cells[mask]) for mask in masks]

def verify(surface,trunk,residential,walk,platform,plaza,lawn,yards):
 layers=[trunk,residential,walk,platform,plaza,lawn,yards]
 for a,b in combinations(layers,2):
  assert a.intersection(b).area==0
 assert surface.equals(trunk.union(residential))
 print('主路、支路、人行道、两类广场铺装、草坪和院落绿地，21 组分层复核无面积重叠，主支路合并后与车道面一致')

def verify_mesh(lanes,district,parks):
 # Compare actual Three.js triangles with the source rings, also checking
 # local gaps and overshoot which could cancel in a total-area comparison.
 import subprocess,json,numpy as np
 from shapely import polygons,Polygon
 indices=json.loads(subprocess.check_output(['node','test-ground.mjs','--triangles']))
 count=0;error=0.
 for key,groups in indices.items():
  obj=next(x for x in (lanes,district,parks) if key in x)
  for rings,tris in zip(obj[key],groups,strict=True):
   points=np.concatenate(rings)
   target=Polygon(rings[0],rings[1:])
   actual=union_all(polygons(points[tris]))
   diff=target.symmetric_difference(actual).area
   assert diff<1e-6,(key,rings[0][0],diff)
   count+=len(tris);error+=diff
 print('三维地面',count,'个三角面，合并后与各地块对称差合计',round(error,6),'㎡')
