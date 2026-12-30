"""手工量取百度地图 19 级北向标准图，图心 @12953859.785,4063437.07,19z。
像素来自同一视口，以北侧岔口、中心十字路口和西北门东侧的三岔口检查局部对齐。
宽度是模型估值，编号与楼层分开记录。"""
from math import hypot
from shapely import LineString,Point,Polygon
def xy(u,v):
 return [round(763.889+(u-2133)/5.33,3),round(-903.153+(v-385)/5.33,3)]
def rect(u,v,x,y,width):
 a,b=xy(u,v),xy(x,y)
 dx,dz=b[0]-a[0],b[1]-a[1]
 k=width/2/hypot(dx,dz)
 return [[round(p[0]-s*dz*k,3),round(p[1]+s*dx*k,3)] for p,s in [(a,-1),(b,-1),(b,1),(a,1)]]
# Explicitly replace the old composite blocks of this street only.
# Each row gives original model index, map label, two axis endpoints, depth and estimated floors.
rows=[
 (47,'沿街西段',1706,425,2096,525,12.8,8),
 (28,'沿街东段',2307,540,2739,649,14,8),
 (841,'74',1190,331,1555,416,11.8,6),
 (793,'73',1187,564,1551,659,12.2,5),
 (54,'66',1655,692,2006,784,12.4,5),
 (None,'沿街转角',2757,684,2960,744,12,6),
 (None,'北排东段',2169,702,2531,796,11.1,5),
 (86,'67',2160,816,2516,912,12,5),
 (121,'68',2615,953,2922,1033,12,5),
 (687,'38',1248,777,1571,865,12.8,5),
 (114,'37',1646,875,1972,963,12.8,5),
 (310,'40',1370,1008,1906,1147,13.0,4),
 (65,'35',2100,985,2448,1076,11.8,5),
 (62,'36',2555,1118,2889,1207,12,4),
 (87,'34',2040,1168,2370,1257,12.7,4),
 (112,'33',2494,1280,2863,1375,12.4,4),
 (123,'31',2053,1350,2409,1444,12,4),
 (75,'30',2114,1566,2326,1618,12,4),
 (255,'29',2516,1506,2832,1596,12.5,4),
 (180,'西北门北排',1268,1199,1738,1319,12.5,4),
 (100,'44',1452,1658,1658,1711,12.5,4),
]
def blocks(d):
 by_id={};omit={1339,653,975}
 for i,name,u,v,x,y,w,h in rows:
  b=[rect(u,v,x,y,w),h,'tower' if h>=7 else 'base',['grey',0 if name.startswith('沿街') else -1,None]]
  if i is None:i=len(d['bld']);d['bld'].append(b)
  else:d['bld'][i]=b
  by_id[i]=name
 return by_id,omit
def update(rs,d):
 # Re-estimate the fork at the north frontage. The west branch ends at the forecourt.
 for r in rs:
  if r['name']!='帝景水岸':continue
  pp=r['p']
  if abs(pp[0][0]-763.889)<.2 and len(pp)==2:pp[-1]=xy(2105,436)
  if abs(pp[0][0]-763.889)<.2 and len(pp)==3:pp[1:]=[xy(2219,486),xy(2207,602)]
  if abs(pp[0][0]-712.1)<1 and abs(pp[0][1]+855)<2:pp[0]=xy(1860,647)
  if abs(pp[0][0]-574)<6 and len(pp)==3 and pp[1]==[751.502,-808.183]:
   pp.insert(1,xy(1293,692))
  if abs(pp[-1][0]-688.438)<.1 and pp[0][0]<610:pp[1:-1]=[xy(1270,1290),xy(1440,1316),xy(1678,1416)]
 def add(points,idx=None):
  q=[xy(*p) for p in points]
  if idx is not None:
   s=LineString(d['roads'][idx]['p']);q[0]=list(s.interpolate(s.project(Point(q[0]))).coords[0])
  rs.append(dict(name='帝景水岸',w=4.1,p=q,kind='estate',source='百度标准图 19 级目视估绘'))
 add([(1690,246),(1616,500),(2125,641)],0)
 return [('帝景水岸西门',*xy(1293,692),1,.25,'图标'),('帝景水岸西北门',*xy(1678,1416),1,.31,'图标')]
