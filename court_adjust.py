"""Refine two housing blocks from road junctions and roof openings.
Metre grid, north up. Never use overlaid street names as image anchors.
"""
from shapely import Polygon,LineString,box,union_all
west=box(-1000,-283,-780,-9)
# Pedestrian garden east of Guhuang Road, with a curving access on the west.
grove=Polygon([(695,-709),(705,-717),(720,-725),(729,-721),(733,-710),
               (730,-692),(720,-679),(707,-670),(699,-679),(693,-694)])
games=box(396,208,425,262)
def corrected(obstacles,through):
 # Preserve a side link to the cross street to the north. In the southern
 # half there is one central gate on Renmin Road and one on the east.
 traces=[
   [(-960,-379),(-964,-280),(-966,-232),(-968,-184),(-970,-134),(-970,-90),(-965,-80),(-919,-79),(-853,-76.6),(-807,-75)],
   [(-912,-7),(-912,-80)],
   [(-970,-134),(-853,-129),(-776,-124)],
   [(-966,-232),(-856,-228),(-803,-226)],
   [(-968,-184),(-853,-181),(-800,-179)],
   [(-851,-359),(-856,-228),(-853,-181),(-853,-129),(-853,-76.6)],
   [(-905,-370),(-909,-264)],
   [(-803,-226),(-800,-179),(-800,-136),(-800,-124.9)],
   [(736,-758),(725,-746),(714,-735),(699,-726),(689,-708),
    (686,-688),(690,-673),(699,-664),(700,-656),(695,-640)],
 ]
 keep=union_all(obstacles)
 out=[]
 for i,q in enumerate(traces):
  line=LineString(q)
  if line.distance(keep)<3.13:
   raise ValueError(('corridor clearance',i,round(line.distance(keep),2),min(obstacles,key=line.distance).bounds))
  out.append(line)
 return out
